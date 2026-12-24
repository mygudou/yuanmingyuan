// A heaving line, not a collision barrier. Its two ends and the point
// at the bottom of the loop move independently with the hand and cleat.
function makeGardenLine(T,root){
 const {cos,sin,PI}=Math,N=34,W=7;
 const g=new T.BufferGeometry(),f=[],p=new T.BufferAttribute(new Float32Array(3*(N+1)*W),3);
 const color=[],tint=new T.Color();
 for(let i=0;i<=N;i++)for(let j=0;j<W;j++){
    const k=i*W+j,l=i*W+(j+1)%W;
    if(i<N)f.push(k,l,k+W,k+W,l,l+W);
    tint.set(i<2||i>N-3?0x96381b:0xe4bc7c).multiplyScalar(.91+.123*sin(i*1.72+j*2*PI/W));
    color.push(tint.r,tint.g,tint.b)
 }
 g.setIndex(f);g.setAttribute('position',p);g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.87,side:T.DoubleSide}));
 root.add(m);m.frustumCulled=false;m.name='南码头 · 接缆';
 const axis=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),sky=new T.Vector3(0,1,0);
 const pts=Array.from({length:N+1},()=>new T.Vector3());
 return function drape(from,to,sag,spin){
   for(let i=0;i<=N;i++){
     const t=i/N,q=pts[i].copy(from).lerp(to,t);
     q.y-=sag*4*t*(1-t);q.x+=sin(t*PI*2)*spin
   }
   for(let i=0;i<=N;i++){
     axis.subVectors(pts[Math.min(N,i+1)],pts[Math.max(0,i-1)]).normalize();
     right.crossVectors(sky,axis).normalize();
     if(right.lengthSq()<.5)right.set(1,0,0);
     up.crossVectors(axis,right);
     for(let j=0;j<W;j++){
       const a=2*PI*j/W+i*.134,k=.0226*cos(a),h=.0226*sin(a),q=pts[i];
       p.setXYZ(i*W+j,q.x+right.x*k+up.x*h,q.y+right.y*k+up.y*h,q.z+right.z*k+up.z*h)
     }
   }
   p.needsUpdate=true;g.computeVertexNormals()
 }
}
// The blue strip is visible in silhouette over the canopy even before
// the edge of the terrace comes into view.
function makeShorePennant(T,rod){
 const g=new T.BufferGeometry(),W=6,N=17,index=[],hues=[],tint=new T.Color();
 const pos=new T.BufferAttribute(new Float32Array((N+1)*W*3),3);
 for(let i=0;i<=N;i++)for(let j=0;j<W;j++){
    const k=i*W+j;
    if(i<N&&j+1<W)index.push(k,k+1,k+W,k+W,k+1,k+W+1);
    tint.set(i===N-2||i===N-4?0xfad798:!j||j===W-1?0x4895ca:0x177ad0)
         .multiplyScalar(.934+.081*Math.cos(18*i+1.48*j));hues.push(tint.r,tint.g,tint.b)
 }
 g.setAttribute('position',pos);g.setIndex(index);g.setAttribute('color',new T.Float32BufferAttribute(hues,3));
 const m=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.89}));
 m.name='篙头一片蓝';m.position.y=3.41;rod.add(m);
 const {sin,cos}=Math;
 let before=-1;
 function wave(t){
    if(before<=t&&t-before<.031)return;
    before=t;
    for(let i=0;i<=N;i++){
       const x=i/N,s=3.15*t-6.76*x;
       for(let j=0;j<W;j++){
          const y=j/(W-1);
          pos.setXYZ(i*W+j,x*(.83+.19*cos(t*1.62))+.013*sin(7*y+s),
            -.282*y-.57*x*x+x*(.092*sin(s)+.038*sin(2*s+y))-.047*Math.abs(y-.5)*x,
            x*(.176*sin(s+.4*y)+.171*cos(t*.94)+.031*sin(s*2.51)))
       }
    }
    pos.needsUpdate=true;g.computeVertexNormals()
 }
 wave(0);g.boundingSphere=new T.Sphere(new T.Vector3(),1.8);
 return wave
}
// In the garden the landing owns the hull, its simulation time and
// its oarsman. Borrow their pose while the visitor is at the southern
// steps. No docking, steering, player or map coordinates are changed.
function makeSouthLine(T,layer,nav,streets,sound){
 const {abs,hypot,max,min,atan2,sin,cos,PI,exp}=Math;
 const cap=v=>max(0,min(1,v)),smooth=v=>cap(v)**2*(3-2*cap(v));
 const pt=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const root=new T.Group(),cord=new T.Group(),banks=new T.Group();
 root.name='九洲南口 · 蓝布篙';root.add(cord,banks);layer.add(root);root.visible=false;
 const post={x:664.42,z:1011.54,name:'系缆桩'},foot=nav.floor(post.x,post.z);
 const eye=pt(post.x,foot+.742,post.z),end=pt(),base=pt(),cast=pt();
 const pos=pt(),grip=pt(),tug=pt(),loop=pt(),knuckle=pt(),offset=pt();
 let handOnPole,castHand;
 const dist=p=>hypot(p.x-post.x,p.z-post.z);
 const port=typeof QP==='undefined'?null:QP.find(d=>d.bx===666&&abs(d.bz-1016.6)<.1);
 let hull,crew,own,rot,original,priorVisibility,pennant,drape,hoop,pole,bag;
 let enabled=false,id=0,phase='',age=0,fright=0,hello=false,chimed=false,hailed=false,closest=0;
 let slack=0,ready=false,lift=0,rest=0,watch=0,palm=0,draw=0,lean=0;
 function build(){
   const model=makeGardenModeler(T,new T.MeshStandardMaterial({vertexColors:true,roughness:.73}));
   const lash=0xc49455,iron=0x3b3933,cap=0x685344;
   const cleat=model(banks,({post,box,add,orb})=>{
      box(0x9c9385,0,.052,0,.491,.106,.433);
      post(0x85412a,0,.423,0,.132,.155,.747);
      post(iron,0,.108,0,.176,.173,.083);post(iron,0,.733,0,.156,.156,.056);
      post(cap,0,.796,0,.146,.151,.027);
      for(const k of [-1,1])for(let i=0;i<7;i++){
         const a=i*.616+.21,x=sin(a)*.151,z=cos(a)*.151;
         box(i%2?0xb65c38:0x713120,k*x,.452,k*z,.008,.372+.143*sin(8*a),.009)
      }
      for(let i=0;i<4;i++)add(new T.TorusGeometry(.163,.019,6,29),lash,0,.447+i*.034,0,PI/2,i*.71,.083);
      for(const k of [-1,1])orb(0xcda054,k*.155,.729,0,.014)
   });
   cleat.name='石阶上的系缆桩';cleat.position.set(post.x,foot,post.z);
   pole=model(root,({post})=>{
      post(0xae7d3e,0,1.71,0,.014,.031,3.53);
      for(let i=0;i<10;i++)post(i%2?0xd6ab6b:0xbf9959,0,.31+i*.322,0,.036-.0015*i,.037-.0015*i,.024);
      post(0x875329,0,.035,0,.034,.033,.227);
      for(const y of [3.13,3.4])post(0x285691,0,y,0,.025,.025,.119)
   });
   pole.name='竹篙';pennant=makeShorePennant(T,pole);
   bag=model(root,({post,add,orb})=>{
      // One lidded stoneware jar, with a knotted cloth to keep the lid on.
      post(0x834730,0,.071,0,.164,.127,.113);orb(0x884133,0,.184,0,.213,.155,.209);
      post(0x453328,0,.307,0,.114,.13,.12);post(0xbf692f,0,.341,0,.153,.163,.047);
      post(0x442f23,0,.347,0,.149,.152,.018);orb(0x683129,0,.389,0,.053,.045,.053);
      for(const y of [.107,.137,.216,.236])add(new T.TorusGeometry(y<.2?.19:.209,.013,6,28),lash,0,y,0,PI/2);
      for(const side of [-1,1])add(new T.TorusGeometry(.227,.017,6,30),0xcd9355,0,.211,side*.069,0,.131,0)
   });
   bag.name='药罐 · 草绳压着盖';drape=makeGardenLine(T,cord);
   hoop=model(cord,({add})=>{
      for(let i=0;i<3;i++)add(new T.TorusGeometry(.212+i*.017,.018,7,41),i===0?0xa97442:0xd4ac76,0,i*.021,0,PI/2,.037*i,.032*i)
   });
   hoop.name='活扣'
 }
 function dropCrew(){
    if(!hull)return;
    if(original===undefined)delete crew.g.userData.storyHold;
    else crew.g.userData.storyHold=original;
    crew.g.rotation.copy(rot);crew.g.visible=priorVisibility;
    if(own?.ship===hull)hull.visible=false;else crew.carry('row');
    hull=crew=null
 }
 function board(){
    const visitor=port?.boat;
    if(hull&&hull===(visitor||own)?.ship)return;
    dropCrew();
    if(!visitor&&!own){
       // A standalone simulation without the tour fleet uses the
       // same model and deck. Retire this copy if the fleet wakes.
       const seed=905+(port?QP.indexOf(port):1),ship=iz(T,{seed,level:1});
       const sailor=za({seed,role:'boatman',level:1,job:'empty',age:38+seed%12});
       sailor.g.position.set(...ship.userData.deck.boatman);ship.add(sailor.g);
       ship.position.set(666,AgA,1016.6);ship.rotation.y=PI/2;
       root.add(ship);own={crew:sailor,ship}
    }
    const set=visitor||own;
    hull=set.ship;crew=set.crew;priorVisibility=crew.g.visible;
    if(set===own)hull.visible=true;else crew.carry('empty');
    original=crew.g.userData.storyHold;rot=crew.g.rotation.clone();
    crew.g.userData.storyHold=(s,arm)=>{
       const w=arm.wrist,h=arm.shoulder.y;
       if(s<0){
          w.lerp(grip.set(-.261,h-.134,.388),.93);
          w.lerp(grip.set(-.252,h+.161,.298),rest);
          handOnPole=arm
       }else{
          w.lerp(grip.set(.338+.066*watch,h+.286+palm*.14,.171+.147*palm),watch);
          w.lerp(grip.set(.238,h+.29*lift-.17*draw,.26+.192*lift),max(lift,draw));
          w.lerp(grip.set(.161,h+.107,.237),rest);
          castHand=arm
       }
    }
 }
 function reset(task){
    dropCrew();root.visible=false;
    id=task;enabled=id===19||id===20;phase=enabled?'adrift':'';
    age=fright=slack=lift=rest=watch=palm=draw=lean=0;
    ready=hello=chimed=hailed=false;cord.visible=false
 }
 function place(){
    if(enabled)streets.place({x:post.x,z:post.z,y:foot+.412,w:.152,d:.15,h:.412,c:1,s:0})
 }
 function beside(p){
    return enabled&&root.visible&&p.z>1003.8&&dist(p)<11.8
 }
 function step(p){
    const reach=dist(p);
    return reach<4.03&&abs(p.y-foot)<.97&&nav.line(p.x,p.z,post.x,post.z,.197,p.y)
 }
 function call(p,yaw,name,variation){
    const a=atan2(base.x-p.x,p.z-base.z)-yaw;
    sound.play(name,sin(a)*.81,{distance:hypot(base.x-p.x,base.z-p.z),back:-cos(a),...variation})
 }
 function order(p,ride){
    if(!beside(p)||fright>.001||!ready)return '';
    if(phase==='adrift')return '招船';
    if(phase==='caught'&&step(p))return ride?'下马系缆':'系缆';
    return ''
 }
 function act(p,yaw,ride,say){
    const action=order(p,ride);
    if(!action)return false;
    if(phase==='adrift'){
       phase='cast';age=0;
       say('顺子|小船！往这边来。',2.17);
       call(p,yaw,'oar');return true
    }
    if(ride)return false;
    phase='pull';closest=dist(p);age=0;sound.play('plank',.14);
    return true
 }
 function cue(p,mobile){
    if(!beside(p))return '';
    if(fright>0)return '等船工缓口气';
    if(phase==='cast')return step(p)?'绳圈落到桩上就能系':'看着缆绳　·　往石阶走';
    if(phase==='pull')return '扣紧缆绳　·　后退松手';
    if(phase==='caught')return step(p)?
      (mobile?'':'U ')+'系缆接船　·　'+(id===19?'也能去东柳':'也能过东桥'):'船工抛了绳　·　走到系缆桩边';
    if(phase==='adrift')return mobile?'篙头有蓝布　·　能招船靠岸':'篙头有蓝布　·　U 招船靠岸';
    return ''
 }
 function body(dt,p,t,d){
    if(hull===own?.ship)hull.position.y=AgA+.021*sin(t*1.68);
    const hand=crew.g;hand.visible=true;
    hand.getWorldPosition(pos);
    const y=atan2(p.x-pos.x,p.z-pos.z)-hull.rotation.y;
    const a=y-hand.rotation.y;
    hand.rotation.y+=atan2(sin(a),cos(a))*(1-exp(-dt*3.15));
    rest+=((fright>0?1:0)-rest)*(1-exp(-dt*7.84));
    watch+=((phase==='adrift'&&fright<=0&&d<21?1:0)-watch)*(1-exp(-dt*7.9));
    palm=sin(t*5.6);
    lift=phase==='cast'?smooth((age-.08)/.309)*(1-smooth((age-.51)/.5)):0;
    draw=phase==='cast'?smooth((age-.39)/.28)*(1-smooth((age-.76)/.64)):phase==='pull'?sin(cap(age/.95)*PI):0;
    lean=rest*.39+lift*.23+.068*draw;
    crew.pose({time:t,dt,phase:t,speed:0,look:-.09*watch,lower:lean});
    // The actor has now solved his elbows. Put the bamboo through the
    // middle of his closed palm, a few centimetres beyond the wrist.
    palmPoint(hand,handOnPole,knuckle);
    pole.rotation.set(-.096+.042*sin(t*1.71),.33,-.117+sin(t*.94)*.076);
    offset.set(0,.941,0).applyQuaternion(pole.quaternion);
    pole.position.copy(knuckle).sub(offset);
    pennant(t);
    hull.localToWorld(bag.position.set(.596,.369,-2.039));
    bag.rotation.y=hull.rotation.y+.25;
    hull.localToWorld(base.set(.771,.62,-2.74));
    palmPoint(hand,castHand,tug)
 }
 function palmPoint(g,arm,out){
    out.subVectors(arm.wrist,arm.elbow).setLength(.067).add(arm.wrist);
    return g.localToWorld(out)
 }
 function throwLine(p,yaw,t){
    const flight=.969;
    cord.visible=true;
    if(phase==='cast'&&age<.405)cast.copy(tug);
    let v=phase==='cast'?cap((age-.405)/flight):1;
    if(v===0)end.copy(tug);
    else{
       end.lerpVectors(cast,eye,v);
       end.y+=.5*9.81*flight*flight*v*(1-v);
       end.x+=.306*sin(PI*v);
       end.z+=.126*sin(PI*v)
    }
    if(v>=1&&phase==='cast'){
       phase='caught';age=0;call(p,yaw,'plank')
    }
    const tight=phase==='tied'?1:phase==='pull'?smooth(age/.936):0;
    const drop=phase==='cast'?0:smooth(age/.38);
    end.y+=.147*sin(PI*v)-.17*drop;
    if(tight>0)end.y-=.108*tight;
    hoop.position.copy(end);
    hoop.rotation.set(.16*(1-drop)+.56*sin(v*PI),v*PI*2,.44*(1-drop)+.8*sin(PI*v)+.034*tight);
    loop.copy(end);loop.x-=.074*drop;loop.z+=.196*drop;
    slack=(.144+.396*v-.391*tight)*(1+.085*sin(t*3.91));
    drape(base,loop,slack,.093*sin(PI*v)+.043*(1-tight)*sin(t*2.47))
 }
 function tick(dt,t,p,yaw,flags,say){
    if(!enabled)return;
    const d=dist(p);
    if(d>105){
       if(root.visible){dropCrew();root.visible=false}
       phase='adrift';age=0;ready=false;return
    }
    if(!drape)build();
    board();root.visible=true;ready=false;
    age+=dt;fright=max(0,fright-dt);
    if(flags.shot||flags.danger){
       fright=2.1;
       if(phase==='cast'||phase==='pull'){
          phase='adrift';age=0
       }
    }
    body(dt,p,t,d);
    if(!chimed&&d<17.93&&!flags.busy&&fright<=0){
       call(p,yaw,'oar');chimed=true
    }
    if(phase==='adrift'&&id===19&&d<11.64&&!hailed&&!flags.busy&&!flags.talking&&fright<=0&&
         nav.line(p.x,p.z,post.x,post.z,.136,p.y)){
       hailed=true;
       say('船工|岸上那位！朝南看，蓝布这边！',2.72)
    }
    // Closing the distance while reaching for the loop is fine.
    // Backing away more than half a metre deliberately lets it go.
    if(phase==='pull')closest=min(closest,d);
    if(phase==='pull'&&(!step(p)||flags.busy||d>closest+.56)){
       phase='caught';age=.49
    }
    if(phase==='pull'&&age>=.936){
       phase='tied';age=0;sound.play('clasp',.06);throwLine(p,yaw,t);return true
    }
    if(phase!=='adrift')throwLine(p,yaw,t);
    else cord.visible=false;
    if(phase==='caught'&&!flags.talking&&!hello&&d<12&&fright<=0&&age>.36){
       hello=true;
       say('船工|接住喽！别磕了药罐。',2.99)
    }
    ready=!flags.busy&&!flags.danger&&fright<=0;
    return false
 }
 return {reset,place,tick,order,act,cue,beside,step,post,get hand(){return tug},
    status(p){return enabled?{phase,d:dist(p),hailed,cast:age,post:[post.x,foot,post.z],step:step(p),ready,fright,
       held:!!crew&&offset.set(0,.941,0).applyQuaternion(pole.quaternion).add(pole.position).distanceTo(knuckle)<.002,
       fleet:!!hull&&hull!==own?.ship,crew:!!crew?.g.visible,shown:root.visible,rope:cord.visible,slack,from:base.toArray(),to:end.toArray()}:null}
 }
}
