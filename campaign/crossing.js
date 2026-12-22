// A stroke has a catch, a pull and a recovery. Long presses still work at a
// slower pace. Nothing, including a following wind, can row an idle boat.
const GardenCrossing=Object.freeze({
 create(length){
   const {min,max,exp,cos,sin,PI}=Math;
   let time=0,distance=0,water=.04,beat=0,strokes=0,clean=0,
       sweeping=false,grip=0,quality=0,weight=0,pace=0,bail=0,emptied=0,
       tooth=0,age=0,reach=0,seen=false,rolling=false,heel=0,impact=0;
   function damage(miss){
     water=min(1,water+(miss?.38:.12));impact=miss?1.2:.35
   }
   function sample(){
     return {time,distance,length,water,beat,strokes,clean,grip,pace,bail,emptied,tooth,age,reach,seen,rolling,heel,weight}
   }
   function step(dt,input){
     const event={};time+=dt;impact=max(0,impact-dt);
     const moving=input.row&&!input.bailing&&!input.search;
     if(moving&&!sweeping){
       if(beat<.24||beat>1.53||!strokes){
         if(!strokes)beat=0;
         quality=1;clean++;event.clean=true
       }else quality=.55;
       strokes++
     }
     sweeping=moving;
     beat=(beat+dt)%1.8;
     grip=moving?grip+dt:0;
     if(grip>1.41)quality=.75;
     if(!grip&&beat>1.52)quality=0;
     const power=moving?max(.69,quality):beat<1.68&&grip===0?quality*.84:0;
     weight+=(power-weight)*(1-exp(-dt*(power>weight?4.3:1.72)));
     if(input.bailing&&!moving&&water>.034){
       bail+=dt;
       if(bail>=1.36){
         water=max(.028,water-.46);bail=0;emptied++;event.empty=true
       }
     }else bail=0;
     if(!seen&&distance>=length*.202){seen=rolling=true;event.drop=true}
     if(rolling){
       age+=dt;
       if(age>=2.21&&!moving&&input.search){
         reach+=dt;
         if(reach>=1.93){tooth=1;rolling=false;event.taken=true}
       }else reach=0;
       if(distance>length*.76){rolling=false;tooth=2;event.lost=true}
     }
     // The flooded boat is recoverable. The leak affects the hull alone.
     const flow=(.982-.147*water+.044*cos(beat*PI/1.8*2))*(1-.245*impact)*(input.wake?1.08:1);
     pace=water>.91||weight<.012||input.bailing||input.search?0:
       length/123*min(1,weight*flow);
     distance=min(length,distance+pace*dt);
     heel+=(.085*sin(time*1.43)*water-heel)*(1-exp(-dt*3.62));
     return event
   }
   return {step,sample,damage}
 }
});

// Local deck coordinates. The tooth bounces from the lip to the board,
// slides with the roll of the hull, then stops in a real seam by the boot.
function makeFuhaiDetails(T,scene,boat,curve,waterline,posts,nav,glare,arms){
 const {sin,cos,PI,min,max}=Math;
 const plank=new T.Group();boat.add(plank);
 const ivory=new T.Group();ivory.name='一颗牙';plank.add(ivory);
 const enamel=new T.MeshStandardMaterial({color:0xfce5ad,emissive:0xd9be87,emissiveIntensity:.32,roughness:.32});
 // Squared enamel crown, narrower neck and two tapering roots.
 const crown=new T.SphereGeometry(1,22,16),points=crown.attributes.position;
 const rounded=x=>Math.sign(x)*Math.pow(Math.abs(x),.64);
 for(let i=0;i<points.count;i++){
   const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
   const k=.0158*(1-.205*y);
   points.setXYZ(i,k*rounded(x),.012*rounded(y)-.008+.0037*Math.exp(-8*(x*x+z*z)),k*.93*rounded(z))
 }
 crown.computeVertexNormals();ivory.add(new T.Mesh(crown,enamel));
 const dentine=new T.MeshStandardMaterial({color:0xe6c28a,roughness:.78});
 for(const d of [-1,1]){
   const root=new T.Mesh(new T.CylinderGeometry(.0016,.0086,d<0?.024:.027,12),dentine);
   root.position.set(d*.0081,.011,0);root.rotation.z=d*-.178;ivory.add(root);
 }
 const seam=new T.Mesh(new T.BoxGeometry(.013,.003,.95),new T.MeshStandardMaterial({color:0x2c1b10}));
 seam.position.set(-.079,.364,-1.98);plank.add(seam);
 const wake=new T.Mesh(new T.PlaneGeometry(1.25,3.42),new T.MeshStandardMaterial({
   color:0x638384,transparent:true,opacity:.37,roughness:.15,depthWrite:false
 }));
 wake.rotation.x=-PI/2;plank.add(wake);
 const bowl=new T.Mesh(new T.SphereGeometry(.166,16,8,0,2*PI,PI/2,PI/2),
     new T.MeshStandardMaterial({color:0xa4754b,side:T.DoubleSide,roughness:.85}));
 plank.add(bowl);
 const scoop=new T.Mesh(new T.SphereGeometry(.14,14,8),new T.MeshBasicMaterial({color:0x86bed0,transparent:true,opacity:.56,depthWrite:false}));
 plank.add(scoop);scoop.visible=false;
 const rivulet=new T.Mesh(new T.CylinderGeometry(.037,.068,1,7),scoop.material);
 plank.add(rivulet);rivulet.visible=false;
 const shore=new T.Group();scene.add(shore);shore.visible=false;
 // At a great distance these are only the echoes of people already
 // counted. A single instanced silhouette is used for all of them.
 let shadows=null;
 const shape=new T.Shape();
 shape.moveTo(-.15,0);
 for(const p of [[-.03,.77],[-.16,.44],[-.22,.45],[-.17,1.03],[-.055,1.16],[-.09,1.27],[0,1.36],[.094,1.28],[.06,1.16],[.18,1.04],[.245,.57],[.16,.5],[.05,.75],[.16,0],[.054,0],[0,.47],[-.061,0]])shape.lineTo(...p);
 shape.closePath();
 const fog=new T.MeshBasicMaterial({color:0x374349,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false});
 const figure=new T.ShapeGeometry(shape);
 const quay=makeQuay(T,nav,shore,posts,curve,glare,arms);
 const mat=new T.Object3D(),places=[];
 function reset(count=0){
    shore.visible=false;quay.clear();
    if(shadows){shore.remove(shadows);shadows.dispose();shadows=null}
    places.length=0;
    if(count){
      for(let i=0;i<count;i++){
        const u=.384+.464*(i+.5)/count,p=curve.getPointAt(u),v=curve.getTangentAt(u);
        const offset=(i%2?-1:1)*(7.6+2.47*(i%4));
        p.x+=v.z*offset;p.z-=v.x*offset;
        places.push(p)
      }
      shadows=new T.InstancedMesh(figure,fog,count);shadows.frustumCulled=false;shadows.name='雾中人影';
      shore.add(shadows)
    }
 }
 function pose(s,cam,guard,warning,flash,at,man){
   plank.visible=shore.visible=true;
   ivory.visible=s.rolling;
   if(ivory.visible){
     const h=max(0,s.age-1.30),k=min(1,h/.61),bounce=.14*Math.abs(sin(14*max(0,h-.61)))*Math.exp(-max(0,h-.61)*3.6);
     ivory.visible=h>0;
     ivory.position.set(-.079-.29*(1-k)+.06*sin(h*4.9)*Math.exp(-h*.72),
       .381+1.15*(1-k*k)+bounce+.064*s.reach,-2.26+.42*min(1,h/1.64)+.035*sin(h*2));
     ivory.rotation.set(min(h,1.92)*.93,0,min(h,1.95)*7+.07*sin(h*2))
   }
   const pour=sin(PI*s.bail/1.36);
   bowl.position.set(-.39,.517,-1.51);bowl.rotation.z=2.12*pour*pour;
   if(s.bail){
      const hand=man.rightHand.position;
      const x=scoop.position.copy(hand).applyMatrix4(man.g.matrix);
      x.x-=.129;x.y-=.074;
      bowl.position.lerp(x,min(1,4.5*pour))
   }
   scoop.visible=s.bail>0&&s.bail<.81;
   scoop.position.copy(bowl.position);scoop.position.y-=.052;
   scoop.scale.set(1,min(.48,s.bail),1);
   if((rivulet.visible=s.bail>.438&&s.bail<.953)){
     const a=sin((s.bail-.438)/.515*PI),h=a*(bowl.position.y+.05);
     rivulet.position.copy(bowl.position);rivulet.position.x-=.094+.064*a;
     rivulet.position.y+=.077-.5*h;rivulet.rotation.z=-.16;
     rivulet.scale.set(a,h,a)
   }
   wake.position.set(0,.365+.049*s.water,.05);wake.scale.set(1,.32+.68*s.water,1);
   wake.material.opacity=min(.58,max(.03,s.water*.71));
   quay.tick(s,warning,guard,flash,at);
   if(!shadows)return;
   fog.opacity=.37*min(1,max(0,(s.distance/s.length-.27)*9),max(0,(.88-s.distance/s.length)*8));
   shadows.visible=fog.opacity>0;
   if(!shadows.visible)return;
   for(let i=0;i<shadows.count;i++){
     mat.position.copy(places[i]);
     mat.position.y=waterline-.29+.052*sin(s.time+i);
     mat.rotation.y=Math.atan2(cam.position.x-mat.position.x,cam.position.z-mat.position.z);
     mat.scale.setScalar(1.23+.25*sin(i*.81));mat.updateMatrix();shadows.setMatrixAt(i,mat.matrix)
   }
   shadows.instanceMatrix.needsUpdate=true
 }
 return {pose,reset,quay,hide(){quay.clear();plank.visible=shore.visible=false}}
}

// Leaning ranks on the stone quay. The origin used for the shot, smoke and
// reflected burst comes from the same barrel. All ranks share their geometry.
function makeFuhaiArms(T){
 const PI=Math.PI,shore=new T.Group();
 const model=makeGardenModeler(T,new T.MeshStandardMaterial({vertexColors:true,roughness:.86}));
 const soldier=model(shore,({box,post,orb,add})=>{
   const boot=0x271a15,blue=0x242e40,coat=0x982820,gold=0xffce76,strap=0xe9dbc3;
   for(const a of [-1,1]){
     const step=.16*a;
     orb(boot,step,.074,step+.09,.095,.075,.172);
     post(blue,step,.408,step,.11,.082,.72);
     orb(coat,step*1.32,1.18,.21,.109,.16,.26);
     orb(0xb58660,.127*a,1.36,.39+.175*a,.07,.069,.08)
   }
   post(coat,0,.992,0,.22,.201,.734,.18);post(boot,0,.91,0,.22,.226,.094);
   box(strap,0,1.173,.215,.064,.58,.042,.63);box(boot,-.154,.91,.21,.18,.17,.105);
   orb(0xba896d,0,1.545,.134,.129,.172,.142);
   post(blue,0,1.77,.143,.144,.181,.224);post(boot,0,1.681,.185,.194,.176,.053);
   post(gold,0,1.761,.143,.157,.165,.028);orb(0xcfc3a0,.114,1.949,.14,.048,.113,.054);
   box(0x653723,.128,1.388,.542,.098,.091,1.15);
   post(0x4e545b,.128,1.454,.839,.038,.039,1.594,PI/2);
   post(gold,.128,1.454,1.56,.044,.044,.061,PI/2)
 });
 soldier.removeFromParent();
 const lamp=model(shore,({post,box})=>{
   post(0x472820,0,.912,0,.055,.084,1.86);
   post(0x402522,0,1.88,0,.305,.118,.29);
   for(let i=-1;i<2;i++)box(0x46231e,i*.19,2,0,.044,.53,.044,-.22*i)
 });
 lamp.removeFromParent();
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const c=canvas.getContext('2d'),halo=c.createRadialGradient(64,64,0,64,64,64);
 for(const [r,col] of [[0,'#ffffed'],[.086,'#fff6bc'],[.145,'#ffac44fc'],[.32,'#ff6719a0'],[.64,'#eb441537'],[1,'#ec440100']])halo.addColorStop(r,col);
 c.fillStyle=halo;c.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const flame=new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false});
 const glow=new T.Sprite(flame),pad=new T.Mesh(new T.PlaneGeometry(7,4),
     new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.44}));
 pad.rotation.x=-PI/2;
 return {soldier,lamp,flame,glow,pad}
}
function makeQuay(T,nav,shore,posts,curve,glare,arms){
 const {sin,cos,atan2,min,max}=Math;
 const {soldier,lamp,glow,pad}=arms;
 const turn=new T.Vector3();
 const ranks=posts.map(([m,x,z],i)=>{
   const base=new T.Group();shore.add(base);
   const point=curve.getPointAt(m/curve.getLength());
   function plant(o,offset){
     let col=x+offset,edge=z;
     while(edge>z-21&&nav.waterDistance(col,edge-.36)>0)edge-=.34;
     const q=o.clone();
     q.position.set(col,max(0,nav.floor(col,edge+.64)),edge+.64);
     q.rotation.y=atan2(point.x-col,point.z-q.position.z);base.add(q);return q
   }
   const gunners=[-2.13,0,2.13].map(off=>plant(soldier,off));
   const torches=[-3.83,3.83].map(off=>{
     const t=plant(lamp,off),flare=glow.clone(),disc=pad.clone();
     flare.position.y=2.28;t.add(flare);
     disc.position.y=.075;t.add(disc);
     return flare
   });
   return {base,gunners,torches,center:gunners[1].position,i,m}
 });
 function muzzle(index,j,at,out){
   const gun=ranks[index].gunners[j];
   gun.rotation.y=atan2(at.x-gun.position.x,at.z-gun.position.z);
   gun.updateMatrixWorld(true);
   return gun.localToWorld(out.set(.128,1.454,1.64))
 }
 function tick(s,warning,guard,flash,at){
   for(const {base,m,i,gunners,torches} of ranks){
     const active=i===guard-1&&warning;
     base.visible=active||s.distance<m+14&&s.distance>m-41;
     if(!base.visible)continue;
     torches.forEach((q,j)=>{
       const t=s.time*15+i*32+j*8,r=1+.076*sin(t)+.11*cos(1.42*t);
       q.scale.set(2.95*r,6.25*r,1);q.position.x=.079*sin(t*.74)
     });
     for(let j=0;j<3;j++){
       const q=gunners[j];
       const recoil=active&&warning.i===j+1?max(0,1-(warning.t-warning.fired)*2.2):0;
       q.rotation.x=-.064*recoil;
       if(!active)q.rotation.x=-.176+.043*sin(s.time*4.5+j)
     }
   }
   if(flash>.01)glare(at.x,at.z,flash);
   else {
     const q=(warning?ranks[guard-1]:ranks[min(guard,ranks.length-1)]).torches[0];
     q.getWorldPosition(turn);glare(turn.x,turn.z,.18+.038*sin(s.time*19))
   }
 }
 return {muzzle,tick,center:i=>ranks[i].center,clear(){glare(0,0,0)}}
}

// 蓬岛遥望。山岸、草木和楼阁仍用实景，只在原岛南沿摆一排枪。
// The lake and the bell share the same three barrels, smoke and ball impacts.
function makePengdaoWatch(T,scene,nav,arms,impacts,waterline){
 const {sin,cos,min,max,atan2}=Math;
 const root=new T.Group(),point=new T.Vector3(1443,4.95,598.45);
 root.name='蓬岛遥望 · 牵弦的黄旗';scene.add(root);
 const model=makeGardenModeler(T,new T.MeshBasicMaterial({vertexColors:true}));
 const standard=model(root,({post,orb})=>{
   post(0x603120,0,4.21,0,.071,.105,9);
   post(0xca8539,0,8.88,0,.01,.123,.46);orb(0xffd886,0,8.65,0,.117);
   for(const y of [1,1.21,5.07,8.26])post(0xd7ae5d,0,y,0,.119,.119,.098)
 });
 standard.position.set(1441,nav.floor(1441,598.45),598.45);
 const g=new T.PlaneGeometry(1,1,32,16),{position:v,uv}=g.attributes;
 const tint=new T.BufferAttribute(new Float32Array(v.count*3),3);
 g.setAttribute('color',tint);
 const yellow=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false});
 const cloth=new T.Mesh(g,yellow);standard.add(cloth);cloth.position.y=8.37;
 const line=new T.BufferGeometry(),ends=new T.BufferAttribute(new Float32Array(6),3);
 line.setAttribute('position',ends);
 const cord=new T.Line(line,new T.LineBasicMaterial({color:0xffdb8b,transparent:true,depthWrite:false,opacity:.56}));
 cord.frustumCulled=false;standard.add(cord);
 ends.setXYZ(1,20,-.45,8.5);
 const shooters=[1435,1450,1445.7].map(x=>{
   const man=arms.soldier.clone();root.add(man);
   man.position.set(x,nav.floor(x,598.77),598.77);
   return man
 });
 const ball=new T.Vector3(),muzzle=new T.Vector3(),shots=[1.57,1.833,2.107];
 let fired=0;
 function tick(dt,clock,age,x){
   // The lower hem is pulled taut in short jerks. A different wave
   // propagates through the upper edge once the cord is slack again.
   const tug=max(0,sin(clock*2.37))**3,alarm=min(1,max(0,age)*1.7);
   for(let j=0;j<v.count;j++){
     const u=uv.getX(j),w=1-uv.getY(j),a=clock*6.27-u*10+w*1.81;
     const z=(.5*sin(a)+.144*cos(1.8*a))*u;
     const up=u*(.278*sin(a*.63)-.71*tug*w-.22*alarm);
     const k=.76+.167*cos(a)+.064*cos(a*2+.46)-.098*w;
     v.setXYZ(j,.057+u*(4.89-.31*sin(a*.79)+tug*.35),-3.16*w+up,z);
     if(w>.96||w<.04||u>.963)tint.setXYZ(j,.167,.063,.024);
     else if(w>.91||w<.08||u>.93)tint.setXYZ(j,k,.227*k,.014);
     else tint.setXYZ(j,1.25*k,.743*k,.042*k)
   }
   const end=v.count-1;
   ends.setXYZ(0,v.getX(end),8.37+v.getY(end),v.getZ(end));
   ends.needsUpdate=v.needsUpdate=tint.needsUpdate=true;
   for(let j=0;j<3;j++){
     const man=shooters[j],a=age-shots[j],ready=min(1,max(0,(a+1.05)*1.62));
     man.rotation.x=-.43*(1-ready)-.143*(a>=0?max(0,1-2.7*a):0);
     man.rotation.y=atan2(x-man.position.x,218);
     if(j===fired&&a>=0){
       fired++;
       man.localToWorld(muzzle.set(.128,1.454,1.64));
       ball.set(x+[-1.36,1.73,.43][j],waterline+.066,[808,813,817][j]);
       impacts.fire(j,muzzle,ball,1.31+j*.125)
     }
   }
   if(fired)impacts.tick(dt)
 }
 return {point,tick,show(on){fired=0;root.visible=on}}
}
