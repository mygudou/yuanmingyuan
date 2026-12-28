// Care is remembered as events, never as a farmable meter. This state is
// separate from steed.js (the position of the unique horse in the garden).
const GardenBridle=Object.freeze({
 events:{neck:1,bean:2,quiet:4,blind:8,drink:16,splinter:32,farewell:64},
 words:{
   neck:'摸摸枣红的脖子',bean:'喂枣红一把豆',quiet:'伏住，慢慢收缰',
   blind:'蒙住马眼，牵过火门',drink:'让枣红饮水',splinter:'拔掉蹄缝里的木刺',farewell:'最后摸一摸枣红'
 },
 duration:k=>k==='splinter'?2.45:k==='farewell'?3.25:k==='quiet'?.82:1.64,
 grounded:k=>['neck','bean','blind','splinter','drink'].includes(k),
 terrain({stairs,bridge,water,pottery,fuse,lead}){
   return lead?.45:fuse?.61:pottery?.65:stairs?.71:bridge?.77:water?.84:1
 },
 call({distance,fire,urgent,trust,panic}){
   if(urgent)return 0;
   if((fire&&distance>15||distance>36+trust*60)&&trust<.63)return -1;
   return distance>8+trust*31||fire||panic>.6?.85+1.42*(1-trust):0
 },
 create(initial){
   const {sin,min,max,PI}=Math,bits=GardenBridle.events;
   const rim=x=>min(1,max(0,x));
   let r={...initial},startle=0,still=0,action='',age=0,effort=0,breathing=0;
   const done=k=>!!(r.memories&bits[k]);
   function restore(saved){r={...saved};startle=still=age=effort=breathing=0;action=''}
   function remember(k){
     if(done(k))return false;
     r.memories|=bits[k];r.trust=rim(r.trust+(k==='drink'?.06:.145));
     r.panic*=.34;
     if(k==='drink')r.tired*=.45;
     if(k==='splinter'){r.wood=false;r.injury*=.46}
     return true
   }
   function roasted(){
     // A gift remembered by the inventory, separate from the ordinary
     // chance to tend the horse at the second chapter's water stop.
     r.trust=rim(r.trust+.33);r.tired*=.38;r.panic*=.18;startle=0
   }
   function fright(amount,immediate=true){
     r.panic=rim(r.panic+amount);
     if(immediate&&startle<=0&&r.panic>.55){startle=1.28;return true}
     return false
   }
   function tick(dt,{speed,ride,braced,danger,rest,last,air,splinters,theatre}){
     const lowering=speed<1.1||braced;
     still=lowering?still+dt:0;
     const beat=theatre&&ride&&lowering&&!air?.096:0;
     r.panic=rim(r.panic+dt*((danger?.096:0)-(lowering?.32:.072)*(1+.93*r.trust)-beat));
     r.tired=rim(r.tired+dt*(ride&&speed>5?.018:rest||speed<.2?-.027:speed<4?-.006:.00045));
     startle=max(0,startle-dt*(1+(lowering?.5:0)+r.trust*.52));
     if(air)r.tired=rim(r.tired+dt*.046);
     if(splinters&&!r.wood&&!done('splinter')){r.wood=true;r.injury=rim(r.injury+.24)}
     if(last){r.injury=max(r.injury,last*.64);r.tired=max(r.tired,last*.76)}
     effort+=dt*speed;
     breathing-=dt;
     if(breathing<=0&&(r.panic>.48||r.tired>.45||last>.42)){
       breathing=1.1+.83*(1-max(r.tired,r.panic));return true
     }
     return false
   }
   function tend(k,dt,hold){
     if(!k||!hold||done(k)){action='';age=0;return false}
     if(action!==k){age=0;action=k}
     age+=dt;
     if(age>=GardenBridle.duration(k)){
        age=0;action='';return remember(k)
     }
     return false
   }
   return {restore,done,fright,tick,tend,roasted,snapshot:()=>({...r}),
     call:ctx=>GardenBridle.call({...ctx,trust:r.trust,panic:r.panic}),
     get scared(){return r.panic>.53||startle>0},
     get tired(){return r.tired>.68},
     get splinter(){return r.wood},
     get buck(){return startle?sin(PI*(1-startle/1.28))**2:0},
     get action(){return action},get progress(){return action?age/GardenBridle.duration(action):0},
     get bob(){return r.injury*.047*sin(effort*2.34)},
     get pace(){return max(.42,(1-.29*r.injury-.27*r.tired)*(1-.09*r.injury*sin(effort*2.34)))}
   }
 }
});

// The directions are physical clues. They are planted along the garden's
// measured edges. Nothing here turns the view, walks the player or floats
// over an obstacle as a screen-space marker.
const GARDEN_TRACKS=[
 ['boot','逆着脚印，穿过宫门。','脚印'],['rag','看水边。篙头系着块蓝布。','蓝布条'],['cane','泥里一深一浅，是拄杖的人。','杖印'],
 ['glow','看檐下的暖光，水里也该有一盏。','灯笼'],['hoof','缺口朝前，是白马走的方向。','蹄印'],['paint','门板沾上的朱漆，沿路又蹭下来。','朱漆'],
 ['boot','挑脚印挨得密的那条埂。','脚印'],['cane','听杖尖落在哪边。','杖印'],['rag','找苇子里的系船带。','系船带'],
 ['paper','散开的琴谱，怕是从水榭吹来的。','琴谱'],['paint','石头上滴着药汤。','药渍'],['hoof','松林里掉了一块蹄铁。','蹄印'],
 ['boot','靴印旁有拖箱子的沟。','拖痕'],['glow','水道边留了一点灯。','灯笼'],['china','碎瓷越密，离行殿越近。','碎瓷'],
 ['rag','往挂着断缰的树下走。','断缰'],['paper','纸上有藏书的朱印。','书页'],['paint','墙根有金漆，是换岗的记号。','金漆'],
 ['hoof','石上有两行蹄印。','蹄印'],['cane','看青砖上那道拖痕。','拖痕'],['glow','沿路插着一排火把。','火把'],
 ['rag','沿着撤下来的号旗走。','号旗'],['boot','靴印都去了宫门。','靴印'],['china','碗碴儿那头还有间屋。','碗碴']
];
// A line of drying hoofprints follows the bend of the north bank.
// One mesh for the whole trail. It never starts a journey or acts
// as a marker. A player's gaze is checked against the placed hoof.
function makeRiversidePrints(T,nav){
 const {abs,cos,sin,hypot}=Math;
 const marks=[],points=[],tones=[];
 const path=[[657.7,1154.68],[662.8,1155.66],[667.96,1155.28],[673.3,1154.72],
    [681.63,1154.61],[688.6,1153.55],[693.76,1153.08],[704.14,1152.82],[713.6,1152.74],
    [716.79,1152.56],[717.38,1152.81],[717.68,1153.4],[717.72,1154.16]];
 function triangle(a,b,c,l){
    points.push(...a,...b,...c);
    for(const f of [l,l*.82,l*.91])tones.push(.186*f,.078*f,.026*f)
 }
 function place(x,z,u,v,right,n){
    const y=nav.floor(x,z);
    if(!Number.isFinite(y)||!nav.clear(x,z,y,.23))return;
    const east=nav.floor(x+.14,z,y)-nav.floor(x-.14,z,y);
    const south=nav.floor(x,z+.14,y)-nav.floor(x,z-.14,y);
    if(!(hypot(east,south)<.065))return;
    const base=.94+.25*cos(n*7.32)+.12*sin(n*1.33),start=points.length;
    let uneven=false;
    const point=(f,s)=>{
       const i=f*u-s*v,j=v*f+s*u;
       // A slab edge or the lip of a rut is rarely a single plane.
       // Sample each contact point; omit prints that cross a step.
       const h=nav.floor(x+i,z+j,y);
       if(!(abs(h-y-(i*east+j*south)/.28)<.036))uneven=true;
       return [x+i,h+.012,z+j]
    };
    // At a walk the hind hoof settles just past the front print.
    // The shortened branch of the right hind shoe leaves its own
    // gap in the mud, at every second stride.
    for(let hind=0;hind<2;hind++){
       const drop=hind?.062+.026*sin(n*1.47):-.053,reach=hind&&right?1.63:2.41;
       const off=hind?(right?-.023:.023)+.012*cos(n*2.37):0;
       const edge=(k,r)=>{
          const a=-2.42+(reach+2.42)*k/15+.086*sin(n*.63+hind*2);
          const h=r+.0045*sin(k*13.96+n)+.005*sin(k*3.24+n*5.191+r*94);
          return point(drop+1.11*h*cos(a),off+h*sin(a))
       };
       let a=edge(0,.099),b=edge(0,.071);
       for(let k=0;k<15;k++){
          const fade=base*(hind?.52:.88)*(1+.32*cos(51*k+n));
          const c=edge(k+1,.071),d=edge(k+1,.099);
          // Dry patches break up where the heel came off the stone.
          if(k>3&&k<12||sin(k*3.82+n*5.12+hind)>.04)triangle(a,b,c,fade);
          if(k>2&&k<13||sin(k*3.97+n*2.36-hind)>-.26)triangle(a,c,d,fade);
          if(cos(n*5.589+k*1.931)>.57)triangle(a,d,edge(k+.4,.129),fade*1.47);
          a=d;b=c
       }
       const wedge=(f,s)=>point(drop+f,off+s);
       if(sin(n+1.89*hind)>-.31){
          const nose=wedge(.03,.004);
          for(const side of [-1,1])triangle(nose,wedge(-.062,.018*side),wedge(-.038,.031*side),base*1.19)
       }
    }
    for(let j=0;j<4;j++){
       const s=.092*cos(12.92*j+3.56*n),f=.146+.041*j+.031*sin(n*7.62+j*1.65);
       const w=.013-.0022*j+.004*sin(n*11.35+j);
       const a=point(f-w,s-w),b=point(f+w*1.6,s+w*.4);
       triangle(a,point(f-w*1.3,s+w*.73),b,base*.81);
       triangle(a,b,point(f+w*.61,s-w*.75),base*.55)
    }
    if(uneven){points.length=tones.length=start;return}
    marks.push({x,y,z,right});
 }
 let next=.23,n=0;
 for(let j=1;j<path.length;j++){
    const [x,z]=path[j-1],[X,Z]=path[j],d=hypot(X-x,Z-z),u=(X-x)/d,v=(Z-z)/d;
    while(next<d){
       const right=!!(n%2),s=(right?1:-1)*(.146+.019*cos(n*3.82)),a=.129*sin(1.61*n);
       place(x+u*next-v*s,z+v*next+u*s,u*cos(a)-v*sin(a),v*cos(a)+u*sin(a),right,n);
       next+=.705+.052*sin(n*2.59);n++
    }
    next-=d
 }
 const shape=new T.BufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute(points,3));
 shape.setAttribute('color',new T.Float32BufferAttribute(tones,3));
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.77,
   polygonOffset:true,polygonOffsetFactor:-.74,polygonOffsetUnits:-1,depthWrite:false});
 mat.forceSinglePass=true;
 const mesh=new T.Mesh(shape,mat);mesh.name='御河北岸 · 右后掌';
 function visible(p,canSee){
    if(p.x<652||p.x>722||p.z<1147||p.z>1162)return;
    let result,near=5.42;
    for(const o of marks){
       if(!o.right||abs(p.x-o.x)>near)continue;
       const d=hypot(p.x-o.x,p.z-o.z);
       if(d<near&&abs(o.y-p.y)<.56&&canSee(o,d)){near=d;result=o}
    }
    return result
 }
 return {mesh,visible}
}
// One ear picks up a familiar footfall. Keep the other free to track
// the road. The elapsed time belongs to the scene, so pausing the game
// holds the pose and inspecting the same frame never advances it.
function makeGardenPrick(){
 let start=-10,side=1,last=0,met=false;
 function clear(){start=-10;side=1;last=0;met=false}
 function listen(time,across){
   if(time<start+1.84)return;
   start=time;
   side=Math.abs(across)>.08?Math.sign(across):-side
 }
 function tick(time,across,near,far,alarmed){
   if(far)met=false;
   if(alarmed){start=-10;last=0;return 0}
   if(near&&!met){met=true;listen(time,across)}
   const t=time-start;
   if(t<.075||t>=1.58)return last=0;
   function ease(x){
     const k=Math.min(1,Math.max(0,x));
     return k*k*(3-2*k)
   }
   const settle=1-.14*ease((t-.35)/.21)+.09*ease((t-.73)/.13);
   return last=side*ease((t-.075)/.24)*settle*(1-ease((t-1.05)/.53))
 }
 return {listen,tick,clear,get turn(){return last}}
}
// The textured bay shares its mesh with the other horses. Only its own
// skin weights need a copy. Parent the two new joints to the head before
// the passenger saddle is fitted, so both sets of tack follow the ears.
function rigGardenEars(T,horse,name='枣红'){
 const mesh=horse.tripo?.mesh,skeleton=mesh?.skeleton,geometry=mesh?.geometry;
 if(!skeleton||!geometry||skeleton.bones[3]!==horse.head)return null;
 const {position,skinIndex,skinWeight,hide154}=geometry.attributes;
 if(!hide154||position.count!==37121)return null;
 const bones=skeleton.bones.slice(),inverses=skeleton.boneInverses.slice();
 const n=bones.length,indices=skinIndex.clone(),weights=skinWeight.clone();
 let left=0,right=0;
 for(let i=0;i<position.count;i++){
   // Exclude the forelock, noseband and metal brow ornament.
   const x=position.getX(i)-.008,y=position.getY(i),z=position.getZ(i);
   if(!hide154.getX(i)||y<=2.066||z<1.13||Math.abs(x)<.046)continue;
   if(skinIndex.getW(i)!==3||skinWeight.getW(i)!==1)return null;
   if(x<0)left++;else right++;
   const t=Math.min(1,(y-2.066)/.054),w=t*t*(3-2*t);
   indices.setXYZW(i,3,x>0?n+1:n,0,0);
   weights.setXYZW(i,1-w,w,0,0)
 }
 if(left<180||right<180)return null;
 for(const side of [-1,1]){
   const joint=new T.Bone();
   joint.name=name+(side<0?' · 左耳':' · 右耳');
   joint.position.set(.008+side*.092,2.081,1.185).applyMatrix4(inverses[3]);
   horse.head.add(joint);bones.push(joint);
   const {x,y,z}=joint.position;
   inverses.push(new T.Matrix4().makeTranslation(-x,-y,-z).multiply(inverses[3]))
 }
 const g=new T.BufferGeometry();
 g.index=geometry.index;
 g.attributes={...geometry.attributes,skinIndex:indices,skinWeight:weights};
 g.boundingBox=geometry.boundingBox;g.boundingSphere=geometry.boundingSphere;
 mesh.geometry=g;
 mesh.bind(new T.Skeleton(bones,inverses),mesh.bindMatrix);
 let last=0;
 return bend=>{
   if(last===bend)return;
   last=bend;
   for(let i=0;i<2;i++){
     const side=i*2-1,k=Math.max(0,side*bend);
     bones[n+i].rotation.set(-.54*k,side*.79*k,-side*.145*k,'YXZ')
   }
 }
}
// The splash of yellow the old trooper points out. The blanket rides
// the same saddle bone with either horse model. Only its lower hem and
// exposed batting lift in a canter. The torn corner faces the follower.
function rigGardenYellowQuilt(T,horse){
 const {sin,cos,PI,pow,min,max,abs,hypot,exp}=Math;
 const pos=[],color=[],index=[],wind=[],paint=new T.Color();
 const along=32,around=28;
 function clip(x){return max(0,min(1,x))}
 function fabric(side,u,t){
    const flare=clip((t-.19)/.48),hem=t*t*t;
    const z=-.607+.297*u+.412*u*flare*flare*(3-2*flare)+.016*sin(t*3.5);
    const roll=.119*exp(-pow((z+.313)*6.36,2));
    const x=.391*sin(PI*.5*min(1,1.59*t))+.012*hem+
      (.005+.006*hem)*sin(24.7*u+2*t)*t;
    const y=1.717+roll*(1-t)-.60*pow(t,1.53)+.086*t*u+.014*sin(u*PI)+
      .019*t*hem*cos(13*u+side);
    return [side*x,y,z]
 }
 function add(x,y,z,hex,light,side,t,u,fray=0){
   const i=pos.length/3;
   pos.push(x,y,z);paint.setHex(hex).multiplyScalar(light);
   color.push(paint.r,paint.g,paint.b);
   const lift=pow(t,3)*(.41+.59*pow(1-u,2))+fray;
   wind.push(side*.047*lift,.039*lift,-.042*lift);
   return i
 }
 function rent(u,t){
   return hypot((u-.19)*1.13,(t-.761)*1.33)+.014*sin(88*u+16*t)
 }
 for(const side of [-1,1]){
   const base=pos.length/3;
   for(let j=0;j<=around;j++)for(let i=0;i<=along;i++){
     const t=j/around,u=i/along,edge=min(i,along-i,around-j);
     const hole=side<0?rent(u,t):2;
     const col=hole<.134?(hole<.092?0x5f3520:0xab6120):
       edge===0?0x98431b:edge===1||edge===3?0xffca5a:edge===2?0xbb6521:0xe9a42c;
     const light=.94+.042*sin(5.2*i+3*j)+.039*cos(1.6*j)+.055*cos(39*u+4*t);
     add(...fabric(side,u,t),col,light,side,t,u)
   }
   for(let j=0;j<around;j++)for(let i=0;i<along;i++){
     if(side<0&&rent((i+.5)/along,(j+.5)/around)<.088)continue;
     const k=base+j*(along+1)+i,l=k+along+1;
     if(side>0)index.push(k,k+1,l,l,k+1,l+1);
     else index.push(k,l,k+1,l,l+1,k+1)
   }
 }
 // Tiny overlapping tufts are part of the same draw as the two flaps.
 for(let k=0;k<11;k++){
   const a=2*PI*k/11,u=.19+.071*cos(a),t=.761+.059*sin(a);
   const [x,y,z]=fabric(-1,u,t),start=pos.length/3,r=.012+.004*(1+sin(k*2.41));
   for(let h=0;h<=4;h++)for(let j=0;j<=6;j++){
     const f=j*PI/3,p=h*PI/4;
     add(x-.012+cos(p)*r,y+sin(f)*sin(p)*r*1.44,z+cos(f)*sin(p)*r,
       k%3===1?0xcfa76b:0xfff0c7,.85+.12*sin(p+f),-1,t,u,.09)
   }
   for(let h=0;h<4;h++)for(let j=0;j<6;j++){
     const i=start+7*h+j;
     index.push(i,i+1,i+7,i+7,i+1,i+8)
   }
 }
 const geo=new T.BufferGeometry();
 geo.setIndex(index);
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
 geo.morphAttributes.position=[new T.Float32BufferAttribute(wind,3)];
 geo.morphTargetsRelative=true;
 geo.computeVertexNormals();
 const pad=new T.Mesh(geo,new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.94,metalness:0
 }));
 pad.name='空鞍 · 露絮的黄褥子';pad.castShadow=pad.receiveShadow=true;
 horse.body.add(pad);
 let flutter=0;
 return (dt,speed,time)=>{
   const step=min(1,abs(speed)/5.7);
   flutter+=(step-flutter)*(1-exp(-min(.12,dt)*6.8));
   pad.morphTargetInfluences[0]=flutter*(.68+.24*sin(time*11.35)+.08*sin(time*5.44))
 }
}

function makeGardenTracks(T,layer,nav,horse,hill,listenEars){
 const pinna=makeGardenPrick();
 const {sin,cos,hypot,min,max,PI,atan2}=Math;
 // The built-in horse has two 12 × 18 pinnae under the head bone.
 // Read the original meshes, so no duplicate ears show on a replacement model.
 const ears=horse.head.children.filter(o=>o.geometry?.attributes?.position?.count===13*18);
 const roots=new T.Group();roots.name='园路遗迹';layer.add(roots);
 const coat=new T.MeshLambertMaterial({color:0x562d19}),clay=new T.MeshLambertMaterial({color:0x533c2d});
 const flat=new T.CylinderGeometry(.09,.079,.014,10),slab=new T.BoxGeometry(1,1,1);
 const paper=new T.MeshLambertMaterial({color:0xc8b492}),dust=new T.MeshLambertMaterial({color:0xb74324});
 const fragment=new T.MeshLambertMaterial({color:0xb8d3ce}),blue=new T.MeshLambertMaterial({color:0x244e68});
 const gilding=new T.MeshLambertMaterial({color:0xe7ac4d});
 const wick=new T.MeshBasicMaterial({color:0xffb95e}),ash=new T.MeshLambertMaterial({color:0x342b25});
 const shoe=new T.TorusGeometry(.103,.019,5,11,PI*1.49);
 let task,source=null,flame=false,embers=[],bank;
 function printAhead(p,canSee){
   if(!task||task.roam||task.arc!==0||task.id<0||task.id>4||
       p.x<620||p.x>763||p.z<1106||p.z>1198)return null;
   if(!bank)bank=makeRiversidePrints(T,nav);
   if(bank.mesh.parent!==roots)roots.add(bank.mesh);
   return canSee&&bank.visible(p,canSee)
 }
 const signs=[],lanterns=[];
 // A squat paper road light with a dark cap. The three tall, tasselled
 // lanterns by the water have a different silhouette, even without colour.
 let light,torch;
 const flames=[];
 function torchTop(){
   if(!torch){
     torch=new T.Group();
     const paper=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
     makeGardenModeler(T,paper)(torch,({add})=>{
       add(new T.CylinderGeometry(.033,.107,.152,8),0xc34c1b,0,.07,0);
       add(new T.ConeGeometry(.091,.32,8),0xf79429,.021,.21,0,0,0,-.18);
       add(new T.ConeGeometry(.075,.248,7),0xffe886,-.028,.164,.016,0,0,.26)
     })
   }
   const f=torch.clone();flames.push(f);return f
 }
 function roadLight(){
   if(!light){
     light=new T.Group();
     const paper=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
     makeGardenModeler(T,paper)(light,({add,box,post})=>{
       const wood=0x4a291c,trim=0xb37339;
       const taper=(c,h,r,R,d)=>add(new T.CylinderGeometry(r,R,d,8),c,0,h,0);
       post(wood,0,.31,0,.036,.046,.78);
       taper(0x574038,.043,.09,.135,.12);
       taper(trim,.64,.06,.055,.033);taper(wood,.695,.174,.066,.083);
       taper(trim,.741,.167,.176,.017);
       taper(0xe89237,.77,.16,.114,.051);
       taper(0xffcd72,.81,.178,.16,.03);
       taper(0xffe293,.899,.178,.178,.15);
       taper(0xffc769,1.001,.144,.178,.054);
       taper(wood,1.058,.104,.212,.066);taper(0x301f19,1.10,.051,.116,.048);
       taper(trim,1.142,.025,.044,.048);
       for(let i=0;i<8;i++){
         const a=i*PI/4;
         box(0xbd642b,.176*sin(a),.90,.176*cos(a),.009,.21,.009)
       }
       for(const h of [.825,.975])taper(0xd58b40,h,.18,.18,.005)
     })
   }
   return light.clone()
 }
 const imported=horse.g.getObjectByName('御马 · Tripo');
 const blind=new T.Group();
 blind.name='蓝布 · 蒙眼';horse.head.add(blind);blind.visible=false;
 // The two eye centres sit at +/- .113, -.190, .284 on the head bone.
 blind.position.set(0,-.163,.227);
 for(const y of [0,-.092,.092]){
   const r=.161-.102*y;
   const strip=new T.CylinderGeometry(r-(y?0:.012),r+(y?.001:.003),y?.01:.194,33,1,true,-2.22,4.44);
   const m=new T.Mesh(strip,new T.MeshLambertMaterial({color:y?0x788f93:0x284864,side:T.DoubleSide}));
   m.position.y=y;blind.add(m)
 }
 function box(g,m,x,y,z,w,h,d){
   const o=new T.Mesh(slab,m);o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o
 }
 function fires(g){
   for(let i=0;i<7;i++){
     const p=box(g,i%2?wick:dust,.18*i-.55,.4,.18*sin(i),.09,.8,.1);
     p.rotation.z=.27*sin(i);embers.push(p)
   }
 }
 // Each print lands on its own patch of earth. Work in the local axes of
 // the trail group so a tilted paint chip can keep its own rotation.
 const up=new T.Vector3(0,1,0),normal=new T.Vector3(),tilt=new T.Quaternion();
 // At the west slope the separate moss mesh stands above the walking
 // surface. Sample only this stretch, once when the footprints are placed.
 let moss;
 function rock(X,Z,y){
   if(!hill||task.id!==77)return;
   if(!moss){
     const meshes=[];
     hill.traverse(o=>{
       if(o.isMesh&&o.name==='山麓 · 青苔与坡草'){
         o.updateWorldMatrix(true,false);meshes.push(o)
       }
     });
     moss={meshes,ray:new T.Raycaster(),matrix:new T.Matrix3(),out:new T.Vector3()}
   }
   const {ray,meshes,matrix,out}=moss;
   ray.ray.origin.set(X,y+.44,Z);ray.ray.direction.set(0,-1,0);ray.far=.44;
   const hit=ray.intersectObjects(meshes,false)[0];
   if(hit&&hit.face){
     out.copy(hit.face.normal).applyNormalMatrix(matrix.getNormalMatrix(hit.object.matrixWorld));
     if(out.y>.62)return {y:hit.point.y,n:out}
   }
 }
 function settle(g,u,v){
   const base=g.position;
   for(const o of g.children){
     const {x,z}=o.position,X=base.x+v*x+u*z,Z=base.z-u*x+v*z;
     const floor=nav.floor(X,Z,base.y);
     if(!Number.isFinite(floor)||Math.abs(floor-base.y)>.84){o.visible=false;continue}
     const turf=rock(X,Z,floor);
     if(turf){
       const {n}=turf;
       normal.set(v*n.x-u*n.z,n.y,u*n.x+v*n.z);
       o.quaternion.premultiply(tilt.setFromUnitVectors(up,normal));
       o.position.y+=turf.y-base.y;
       continue
     }
     const east=nav.floor(X+.1,Z,floor)-nav.floor(X-.1,Z,floor);
     const south=nav.floor(X,Z+.1,floor)-nav.floor(X,Z-.1,floor);
     // The walking mesh joins consecutive treads. A flat heel cast
     // across the joint would hang out over the riser.
     if(hypot(east,south)>.092){o.visible=false;continue}
     normal.set(u*south-v*east,.2,-u*east-v*south).normalize();
     o.quaternion.premultiply(tilt.setFromUnitVectors(up,normal))
     o.position.y+=floor-base.y+.01
   }
 }
 // A shoe can be longer than a tread. If the whole cluster would
 // straddle several risers, lay it on the nearest landing on this
 // same stretch of the path. Leave curved and level stretches alone.
 function landing(a,b,l,u,v,at){
   const flatAt=d=>{
     const x=a+u*d,z=b+v*d,y=nav.floor(x,z);
     for(let k of [-.91,-.46,.46,.91]){
       if(Math.abs(nav.floor(x+k*u,z+k*v,y)-y)>.127)return false
     }
     return true
   };
   if(l<2.8||flatAt(at))return at;
   for(let dr=.38;dr<3.2;dr+=.38){
     for(let d of [at-dr,at+dr]){
       if(d>1&&d<l-1&&flatAt(d))return d
     }
   }
   return at
 }
 // These assets share all geometries and materials between stretches.
 function plant(next,route){
   task=next;source=null;flame=false;embers.length=0;flames.length=0;signs.length=lanterns.length=0;roots.clear();
   const [type,,kind]=GARDEN_TRACKS[task.arc];
   const positions=[];
   for(let i=task.approach+1;i<=task.i;i++){
     const [a,b]=route[i-1],[x,z]=route[i],l=hypot(x-a,z-b),u=(x-a)/l,v=(z-b)/l;
     const spacing=task.arc===6?6.3:9;
     const n=max(1,Math.round(l/spacing));
     for(let j=0;j<n;j++){
       const along=l*(j+.54)/n;
       const d=type==='boot'||type==='cane'||type==='hoof'?landing(a,b,l,u,v,along):along;
       positions.push([a+u*d,b+v*d,u,v,i])
     }
   }
   for(const [j,[x,z,u,v,i]] of positions.entries()){
     const y=nav.floor(x,z),g=new T.Group();g.position.set(x,y+.014,z);g.rotation.y=atan2(u,v);roots.add(g);
     if(!source)source={x,y,z};
     // Point to the safe pavement by the marker, not to the pole itself.
     g.name='园路 · '+kind;
     if(type==='rag'||type==='glow'){
       const side=j%2?1:-1;
       const edge=kind==='灯笼'?side*([1.49,1.08,.81].find(r=>
         nav.clear(x+r*v*side,z-r*u*side,y,.26)&&Math.abs(nav.floor(x+r*v*side,z-r*u*side,y)-y)<.24)??.61):
         nav.clear(x+v*side,z-u*side,y,.28)?side*1.08:side*.6;
       const base=nav.floor(x+edge*v,z-edge*u,y);
       if(Number.isFinite(base)&&Math.abs(base-y)<.85)g.position.y=base;
       if(kind!=='灯笼')box(g,coat,edge,.56,0,.042,1.2,.042);
       if(kind==='火把'){
         box(g,ash,edge,1.13,0,.19,.19,.19);
         const fire=torchTop();fire.position.set(edge,1.2,0);g.add(fire)
       }else if(type==='glow'){
         const lamp=roadLight();lamp.position.x=edge;g.add(lamp);
         lanterns.push({lamp,x:x+edge*v,y:g.position.y+.898,z:z-edge*u})
       }else if(kind==='断缰'){
         for(let k=0;k<2;k++)box(g,coat,edge+.04,.84,.118*k,.044,.66-.2*k,.071).rotation.x=.32*k
       }else for(let k=0;k<4;k++){
         const flag=kind==='号旗';
         box(g,flag&&k===0?gilding:blue,edge+.03*sin(k),flag?.95:1.06-.009*k,.117*k,.037,flag?.4-.035*k:.17,.137).rotation.x=-.12*k
       }
     }else if(type==='hoof'){
       for(const k of [-1,1]){
         const o=new T.Mesh(shoe,j%2?dust:clay);
         o.position.set(k*.183,.026,k*.27);o.rotation.set(PI/2,0,-PI*.25);g.add(o)
       }
     }else if(kind==='药渍'){
       for(let k=0;k<4;k++){
         const o=new T.Mesh(flat,coat);
         o.position.set(.14*sin(5*k),.008,k*.24-.31);
         o.scale.set(1.28-.21*k,.64,1.75-.22*k);g.add(o)
       }
     }else if(type==='china'||type==='paper'||type==='paint'){
       for(let k=0;k<3;k++){
         const size=type==='paper'?.28:.098+.033*k;
         const tile=box(g,type==='china'?fragment:type==='paper'?paper:kind==='金漆'?gilding:dust,.26*sin(k*5),.017,k*.35-.38,size,.018,size*1.31);
         tile.rotation.y=1.64*k+j*1.53;
         if(kind==='琴谱'){
           for(let l=0;l<3;l++)box(tile,coat,.19*l-.19,.51,0,.056,.084,.53)
         }else if(type==='paper')box(tile,dust,.2,.51,.22,.24,.084,.2)
       }
     }else{
       for(let k=0;k<4;k++){
         const o=new T.Mesh(flat,clay),s=k%2?1:-1;
         o.position.set(s*.14,.016,k*.47-.72);o.scale.set(.84,1,1.5);g.add(o);
         box(g,clay,s*.14,.018,o.position.z+(task.arc===0?.165:-.165),.115,.012,.071);
         if(kind==='拖痕')box(g,clay,-.45,.008,o.position.z,.074,.009,.46);
         else if(type==='cane'&&s===1)box(g,clay,-.43,.019,o.position.z,.07,.014,.07)
       }
     }
     if(type!=='rag'&&type!=='glow')settle(g,u,v);
     if(g.children.some(o=>o.visible))signs.push({i,kind,at:[x,z]});
     if(task.id===68&&j===positions.length-2){
       const door=new T.Group();door.position.set(1.83,.06,0);g.add(door);
       box(door,ash,0,1.4,0,.27,2.8,.29).rotation.z=.38;
       box(door,ash,.22,.18,0,2.24,.25,.33);fires(door);flame=true
     }
   }
 }
 function across(who){
   if(!who)return 0;
   const {position:q,rotation:r}=horse.g;
   return (who.x-q.x)*cos(r.y)-(who.z-q.z)*sin(r.y)
 }
 function listen(time,who){pinna.listen(time,across(who))}
 function quiet(){pinna.clear();listenEars?.(0)}
 function pose(time,dt,bond,dir,masked,warn,drink,who,near=false){
   for(let k=0;k<flames.length;k++){
     const f=flames[k],t=8.2*time+13.3*k;
     f.scale.y=.9+.16*sin(t)+.12*cos(t*1.91);
     f.rotation.z=.2+.16*cos(t*.76)
   }
   for(const [k,o] of embers.entries()){
     o.scale.y=.61+.36*sin(9*time+k*2.7);o.position.y=o.scale.y*.5+.32
   }
   if(!horse.head)return;
   const far=!who||hypot(horse.g.position.x-who.x,horse.g.position.z-who.z)>12;
   const bend=pinna.tick(time,across(who),near,far,warn||bond.scared||drink);
   listenEars?.(bend);
   // Move the neck under the original bridle, preserving the gait animation.
   horse.head.rotation.y+=max(-.29,min(.29,-dir*.46));
   if(ears.length===2)for(const ear of ears){
     const side=Math.sign(ear.position.x);
     ear.rotation.x-=warn||bond.scared?.95:.062;
     ear.rotation.y+=max(-.84,min(.84,-dir*.89));
     ear.rotation.z+=warn?-.33*side:max(-.17,min(.17,dir*.27));
     const k=max(0,side*bend);
     if(k){
       ear.rotation.x+=(-.54-ear.rotation.x)*k;
       ear.rotation.y+=(side*1.21-ear.rotation.y)*k;
       ear.rotation.z+=(-side*.45-ear.rotation.z)*k
     }
   }
   horse.head.rotation.x+=drink?.4:warn?-.28:bond.scared?-.19:bond.tired?.12:0;
   horse.neck.rotation.x+=drink?.76:warn?-.18:bond.bob;
   // The textured horse's brow is higher and its nose bridge deeper.
   const detailed=!!imported?.visible;
   blind.position.set(0,detailed?-.159:-.163,detailed?.249:.227);
   blind.rotation.x=detailed?-.23:-.155;
   blind.scale.set(detailed?1.08:1,1,detailed?1.34:1.13);
   blind.visible=masked
 }
 // These paper waylights mark the verge but don't block movement.
 // Cull the closest one before a ducking eye can enter its paper shade.
 function clearance(eye){
   for(const l of lanterns){
     const r=(eye.x-l.x)**2+(eye.z-l.z)**2;
     l.lamp.visible=r>(l.lamp.visible?.39:.52)**2||eye.y-l.y>.57
   }
 }
 return {plant,pose,listen,quiet,clearance,blind,signs,printAhead,earCount:ears.length,
   get attentive(){return pinna.turn},get fire(){return flame},get source(){return source}}
}
