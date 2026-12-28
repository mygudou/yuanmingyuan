// Temporary objects live at the task's own coordinates. Keep the world,
// sun, materials, character rigs and camera of the continuous garden scene.
function makeGardenStage(T,layer,cam,nav,path,cast){
 const {throne,king,pillion,horse,rider,foot}=cast;
 const {min,max,sin,cos,PI,atan2}=Math;
 const f=(v,a=0,b=1)=>min(1,max(0,(v-a)/(b-a))),smooth=v=>f(v)**2*(3-2*f(v)),lerp=(a,b,t)=>a+(b-a)*t;
 const V=(...xyz)=>new T.Vector3(...xyz);
 let root=null,prev=[],render=null,task=null,exit=null,study=null;
 // A token above a very shallow bank and the memory of another corridor
 // need their own near view. Keep them out of the terrain's depth buffer.
 function isolate(water){
   study=new T.Scene();
   study.background=new T.Color(water?0x36423f:0xc3bba9);
   study.fog=new T.FogExp2(water?0x667879:0xc3bba9,water?.18:.084);
   study.add(root,new T.HemisphereLight(0xfff1cf,0x7c8f9d,1.22));
   const sun=new T.DirectionalLight(0xffd9a3,2.09);
   sun.position.set(-.5,1.39,.84);study.add(sun)
 }
 // A point light on a nearby object would change the shader of every
 // lit roof, tree, character and wall in the garden. Composite the local
 // props with their own lights over the garden's existing depth buffer.
 function localLights(sky=false){
   study=new T.Scene();
   study.add(root,new T.HemisphereLight(0xc2d8d9,0x6d7882,.62));
   if(sky){
     const moon=new T.DirectionalLight(0x9fb9e9,.459);
     moon.position.set(-.76,1.24,-.81);study.add(moon)
   }
 }
 function closeup(renderer){
   if(!study)return;
   const prior=renderer.autoClear;
   renderer.setRenderTarget(null);renderer.autoClear=!!study.background;
   try{renderer.render(study,cam)}finally{renderer.autoClear=prior}
 }
 const pool=new Set(),inks=new Map(),use=t=>{pool.add(t);return t};
 // The native actor owns skin buffers, its rig and its head texture.
 // Dispose only the short-lived cast, never the recurring principals.
 const guest=(...args)=>use(cast.personFactory(...args));
 const eye=V(),target=V(),back=V(),rot=new T.Quaternion();
 function group(name,x=0,y=0,z=0,parent=root){
   const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o
 }
 function ink(col){
   if(typeof col==='object')return col;
   if(!inks.has(col))inks.set(col,use(new T.MeshStandardMaterial({color:col,roughness:.79})));
   return inks.get(col)
 }
 function mesh(parent,geometry,color,x=0,y=0,z=0){
   const o=new T.Mesh(use(geometry),ink(color));parent.add(o);
   o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o
 }
 const box=(p,c,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
 const rod=(p,c,x,y,z,r,h,r2=r,n=18)=>mesh(p,new T.CylinderGeometry(r,r2,h,n),c,x,y,z);
 function oval(p,c,x,y,z,w,h=w,d=w){
   const o=mesh(p,new T.SphereGeometry(1,20,13),c,x,y,z);o.scale.set(w,h,d);return o
 }
 function line(p,c,points,r=.01){
   const track=new T.CatmullRomCurve3(points.map(q=>V(...q)));
   return mesh(p,new T.TubeGeometry(track,max(8,points.length*4),r,7,false),c)
 }
 function local(x,y,z,out=V()){return out.set(x,y,z).applyMatrix4(root.matrixWorld)}
 function place(o,x,y,z,a=0){
   local(x,y,z,o.position);o.rotation.set(0,root.rotation.y+a,0,'YXZ');o.visible=true
 }
 function view(m,origin,focus,fov=47,free=1,roll=0){
   local(...origin,eye);local(...focus,target);
   cam.position.copy(eye);cam.lookAt(target);cam.rotateY(-m.pan*free);cam.rotateX(-m.tilt*free);if(cast.options?.bob!==0)cam.rotateZ(roll);
   const factor=min(1,max(.61,cam.aspect));
   cam.userData.lens=cam.fov=360/PI*Math.atan(Math.tan(fov*PI/360)/factor);
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 }
 function canvas(w,h,draw){
   const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
   const t=use(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 function card(p,map,x,y,z,w,h){
   return mesh(p,new T.PlaneGeometry(w,h),use(new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false})),x,y,z)
 }
 // Thin lattice leaves, pegged rails, paper windows and a ring handle.
 function door(width,height,z,span=0){
   return [-1,1].map(d=>{
     const g=group('榫接门扇',d*(width+span),0,z),x=-d*width/2;
     box(g,0x481e11,x,height*.23,0,width,.46*height,.079);
     box(g,0xbeb089,x,height*.714,0,width,.509*height,.026);
     for(const j of [0,1])box(g,0x713721,-d*(.047+j*(width-.094)),height/2,0,.094,height,.132);
     for(let j=1;j<8;j++)box(g,0x663120,-d*j*width/8,height*.716,0,.03,height*.5,.082);
     for(let j=0;j<8;j++)box(g,0x672e1c,x,height*(.47+j*.071),0,width,j%7?.038:.119,.112);
     for(const j of [1,-1]){
       const ring=mesh(g,new T.TorusGeometry(.089,.013,7,20),0x98703b,-d*(width-.156),height*.405,.089*j);
       ring.rotation.x=.17*j;oval(g,0xb78338,-d*(width-.156),height*.442,.08*j,.035)
     }
     return g
   })
 }
 // The front runner carries this gun by the stock until his stumble.
 // Sample the hand in the original rig so the released gun starts there.
 function musket(){
   const barrel=cast.gun.root.getObjectByName('宫中鸟枪').clone();
   const stock=group('宫门 · 溃兵丢下的鸟枪');
   stock.add(barrel);barrel.visible=true;barrel.position.set(0,.023,-.58);barrel.rotation.set(0,0,0);
   const throwFrom=V(-.83,1.02,-3.04),letGo=new T.Quaternion(),wrist=V(),here=V(),d=V(),aim=V();
   const left=hand(root,true),right=hand(root,false),inside=V(),thumb=V(),basis=new T.Matrix4();
   const arms=[left,right];
   for(const arm of arms)rod(arm.arm,0x283936,0,.561,0,.105,.806,.063);
   let age=0,carrying=true;
   exit=cast.rout.carryGun((runner,o)=>{
     if(!carrying)return;
     const reach=smooth(f(age,.14,.36)),b=o.shoulder;
     d.set(.107+.235*reach,-.385+.169*reach,.24+.062*reach).clampLength(0,.535);
     wrist.copy(o.wrist.copy(b).add(d));
     runner.localToWorld(here.copy(wrist));
     root.worldToLocal(throwFrom.copy(here));
     throwFrom.y-=.042;throwFrom.z+=.051
   });
   const slim=f((1.18-cam.aspect)/.69);
   const direction=-1.845-.664*slim,landing=V(.064,.061,-.812);
   const rest=new T.Quaternion().setFromEuler(new T.Euler(-.013,direction,PI/2,'YXZ'));
   const shoulder=new T.Quaternion().setFromEuler(new T.Euler(-.04,-2.758,-.17,'YXZ'));
   const raised=V(.129,1.209,-.603),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   return (m,t,p,dt)=>{
     age=m.time;
     // Keep the crowd moving while the player looks down. In a pause
     // neither the crowd nor the flight advances.
     cast.rout.tick(dt*(carrying?1:.38),p);
     const stoop=smooth(m.grasp),rise=smooth(m.lift);
     const landingNow=m.phase==='settle',inAir=m.phase==='flight';
     if(carrying){
       letGo.setFromEuler(new T.Euler(.287-.35*f(age/.36),.239-.391*f(age/.36),.12+.7*f(age/.36),'YXZ'));
       if(m.phase!=='carry')carrying=false
     }
     if(carrying||inAir){
       const u=inAir?m.age/m.air:0;
       stock.position.lerpVectors(throwFrom,landing,u);
       stock.position.y+=4.905*m.age*(m.air-m.age)*(inAir?1:0);
       stock.quaternion.slerpQuaternions(letGo,rest,smooth(u))
     }else{
       stock.position.lerpVectors(landing,raised,rise);
       stock.position.z+=.15*sin(PI*rise);
       stock.quaternion.slerpQuaternions(rest,shoulder,rise);
       if(landingNow){
         const u=f(m.age/.17);
         stock.position.y+=4.905*m.age*(.17-m.age);
         stock.rotateZ(.158*sin(PI*u))
       }
     }
     stock.updateMatrixWorld(true);
     const follow=smooth(f(age,.08,.951));
     eye.set(.029*stoop,1.607-.934*stoop+.934*rise,-.121*stoop+.121*rise);
     aim.set(-.952,1.418,-4.1).lerp(landing,follow);
     aim.y+=.053*follow+.92*rise-.11*sin(PI*rise);
     aim.z-=1.32*rise;
     if(reduced){eye.y+=.28*stoop*(1-rise);aim.x*=.53}
     const reach=smooth(f(m.grasp,.26,.975)),pin=smooth(f(m.grasp,.76,1));
     for(const [i,arm] of arms.entries()){
       const s=i?1:-1;
       const a=arm.arm;a.visible=reach>.004;
       if(!a.visible)continue;
       here.set(0,0,i?-.282:.198).applyQuaternion(stock.quaternion).add(stock.position);
       d.set(-s*.183,-.198+.49*rise,-.906).normalize();
       inside.set(0,-s,0);thumb.crossVectors(d,inside).normalize();inside.crossVectors(thumb,d);
       a.position.copy(here).addScaledVector(d,-.091);
       a.position.y+=.061-.013*pin;
       a.quaternion.setFromRotationMatrix(basis.makeBasis(inside,d.negate(),thumb));
       a.position.x+=s*.222*(1-reach);
       a.position.z+=.48*(1-reach);
       a.position.y+=.063*(1-reach);
       arm.grip(.118+.741*pin)
     }
     // Match the normal first-person eye, lens and compass direction
     // during the rise, including the narrower vertical field on a phone.
     const align=smooth(f(m.lift,.55,.984));
     eye.x*=1-align;eye.y+=.023*align;
     aim.x*=1-align;aim.y=lerp(aim.y,1.63+aim.z*Math.tan(.098),align);
     const lens=cam.aspect<1?360/PI*Math.atan(Math.tan(71*PI/360)*max(.61,cam.aspect)):57;
     view(m,eye.toArray(),aim.toArray(),lerp(57+8*follow-5*rise,lens,align),.22*(1-align),reduced?0:.017*sin(PI*stoop))
   }
 }
 // Light the hall without adding two point lights to every outdoor
 // surface on the way in or dropping them when the riders leave it.
 let room=null;
 function litHall(){
   if(!room){
     room=new T.Scene();room.background=new T.Color(0x282631);
     room.add(throne.lamps,new T.HemisphereLight(0xcde4ff,0x7b8097,.68));
     const sky=new T.DirectionalLight(0xb2ceeb,.571);sky.position.set(-.16,.8,1.27);room.add(sky)
   }
   return room
 }
 function borrowHall(){
   const home=king.root.parent,base=throne.hall.parent;
   study=litHall();study.add(king.root,throne.hall);
   return ()=>{home.add(king.root);base.add(throne.hall);study=null}
 }
 // 褪色的旧漆和铺首只在行殿的近景露面。推门时的五金件随门扇走。
 function screenLeaves(){
   const width=1.57,height=2.84;
   const doors=door(width,height,3.94);
   const face=canvas(768,640,(g,w,h)=>{
     const wash=g.createLinearGradient(0,0,0,h);
     for(const [k,color] of [[0,'#531d12'],[.126,'#90371f'],[.262,'#812d1e'],[.758,'#722618'],[1,'#301813']])wash.addColorStop(k,color);
     g.fillStyle=wash;g.fillRect(0,0,w,h);
     for(let x=0;x<w;x++){
       g.beginPath();g.moveTo(x,0);g.strokeStyle=x%4?'#4c180c29':'#e99e6221';
       for(let y=0;y<=h;y+=32)g.lineTo(x+sin(x*.13+.032*y)+3*sin(.007*y+cos(.066*x)),y);
       g.stroke()
     }
     g.save();g.translate(0,98);
     for(const pad of [57,63,74,82,89]){
       g.lineWidth=pad===74?16:3;g.strokeStyle=pad===74?'#40140b':pad===57?'#c38a4d':'#a65732';
       g.strokeRect(pad,pad,w-pad*2,h-107-pad*2)
     }
     for(let i=0;i<4;i++){
       g.save();g.translate(i&1?w:0,i&2?h-107:0);g.scale(i&1?-1:1,i&2?-1:1);
       strokes(g,'#b57843',2.7,'M99 178 V99 H169 V113 H154 V99 M99 142 H117 V157 H99 M99 122 H143 V140 H128 V132 M119 179 V155 H143 M160 152 H185 V136 H171 V122 H157 V140 H145');
       g.restore()
     }
     g.restore();
     for(let i=0;i<8000;i++){
       const x=(i*143+27*cos(i*13))%w,y=(i*77+61*sin(i*7))%h;
       g.fillStyle=i%3?'#32131730':'#f3b0683a';g.fillRect(x,y,1.23,i%7+1)
     }
   });
   const red=use(new T.MeshStandardMaterial({map:face,emissive:0x200801,roughness:.6}));
   const brass=use(new T.MeshStandardMaterial({color:0xdeae61,roughness:.33,metalness:.26,emissive:0x281604}));
   for(let i=0;i<2;i++){
     const d=i?1:-1,leaf=doors[i],x=-d*(width-.156),y=height*.442;
     const front=mesh(leaf,new T.PlaneGeometry(width,.46*height),red,-d*width/2,height*.23,.04);
     front.receiveShadow=false;
     box(leaf,0x6d2f20,-d*width/2,height*.361,.056,width,.042,.033);
     box(leaf,0xa65b32,-d*width/2,height*.361+.02,.07,width,.007,.011);
     const rose=rod(leaf,0x602f19,x,y,.054,.082,.025,.082,10);rose.rotation.x=PI/2;
     mesh(leaf,new T.TorusGeometry(.062,.007,8,10),brass,x,y,.068);
     for(let i=0;i<10;i++)oval(leaf,brass,x+.048*sin(i*.2*PI),y+.048*cos(i*.2*PI),.071,.012,.012,.007);
     for(const o of leaf.children)if(o.geometry?.type==='TorusGeometry')o.material=brass
   }
   return doors
 }
 function porcelain(m){
   const returnHall=borrowHall();study.add(root);
   root.position.copy(throne.hall.position);root.rotation.copy(throne.hall.rotation);root.updateMatrixWorld(true);
   const doors=screenLeaves();
   // The foot-ring has rolled off the rug. Keep the court and the
   // first chapter on their own carpet, with their original dimensions.
   const rug=throne.hall.getObjectByName('行殿 · 朱毯'),width=rug.scale.x;
   rug.scale.x=.412;
   const tile=canvas(1152,1152,(g,w,h)=>{
     const wash=g.createLinearGradient(0,0,w,h);
     wash.addColorStop(0,'#413334');wash.addColorStop(.61,'#53413c');wash.addColorStop(1,'#302e2f');
     g.fillStyle=wash;g.fillRect(0,0,w,h);
     let seed=185;
     const noise=()=>((seed=seed*1664525+1013904223>>>0)/4294967296);
     for(let i=0;i<41201;i++){
       const x=noise()*w,y=noise()*h;
       g.fillStyle=i%2?'#d8c29e11':'#3a1f161c';g.fillRect(x,y,1+noise()*4,1.75)
     }
     for(let j=-1;j<12;j++)for(let i=-1;i<7;i++){
       const x=(i+(j%2)*.5+.25)*194,y=j*104;
       g.strokeStyle='#372b2a';g.lineWidth=2;g.strokeRect(x,y,194,104);
       g.strokeStyle='#7f665474';g.lineWidth=1.4;g.strokeRect(x+2,y+2,190,100)
     }
   });
   const floor=mesh(root,new T.PlaneGeometry(7,7),use(new T.MeshBasicMaterial({map:tile})),0,.014,1);
   floor.rotation.x=-PI/2;
   box(root,0x642a13,0,.058,3.461,3.154,.109,.083);
   box(root,0xc2934d,0,.109,3.433,3.154,.015,.028);
   box(root,0x976c36,0,.109,3.49,3.154,.015,.027);

   const body=king.root.children[0],reach=body.userData.storyHold,wrist=V();
   const palm=hand(root,false),approach=V(),direction=V(0,1,0);
   palm.palm.material.color.setHex(0xa56e54);
   palm.palm.material.emissive.setHex(0x381704);
   // Keep the elbow out of the lens. A broad cuff and a short forearm
   // come up from the lower right instead of a rod along the viewing ray.
   rod(palm.arm,0x1b3839,0,.312,0,.099,.342,.064,36);
   const sleeve=rod(palm.arm,0x1b3839,0,.709,0,.124,.527,.096,28);
   rod(palm.arm,0x173539,0,.117,0,.074,.113,.069,36);
   for(const y of [.071,.084,.151])rod(palm.arm,0xb18547,0,y,0,.075,.005,.075,36);
   // Use the offered wrist itself as the moving point of contact.
   body.userData.storyHold=(side,arm,pole)=>{
     reach?.(side,arm,pole);
     if(side===1){
       if(m.phase==='home'&&m.hand===1)wrist.copy(arm.wrist);
       if(m.phase==='arm'||m.phase==='offer')joint=arm
     }
   };
   exit=()=>{
     body.userData.storyHold=reach;
     rug.scale.x=width;
     returnHall()
   };
   const {piece}=palacePorcelain(T,use);
   const clues=GardenMoments.pieces.map(([x,z],i)=>{
     const g=group('青花残片',x,.016,z);
     if(i===2){
       g.position.y=.041;
       line(g,0xd19b34,[[-.37,.008,.092],[-.17,.014,.192],[.11,.015,.14],[.27,.038,-.228],[.3,.162,-.328],[.39,.165,-.402],[.47,.163,-.415]],.013);
       line(g,0xffc655,[[-.37,.01,.082],[-.17,.021,.174],[.11,.015,.122],[.257,.044,-.223],[.292,.164,-.333],[.38,.168,-.421],[.469,.167,-.424]],.008);
       for(let j=-4;j<=4;j++){
         const edge=j*.009;
         line(g,0xc78523,[[-.37,.012,.084],[-.426,.009,.07+edge*.38],[-.58+Math.abs(edge),.007,.071+edge]],.004)
       }
       oval(g,0xe5bd57,-.38,.015,.083,.029,.018,.018)
     }else if(i===0){
       piece(g,.146,0,0,1.79,.28,.772,1.64)
     }else if(i===1){
       piece(g,.171,0,0,3.39,0,-.173,-1.514);
       piece(g,.15,.087,.186,.69,.217,.81,1.51)
     }else if(i===3){
       g.position.y=.019;
       piece(g,.16,-.056,0,5.06,0,2.85,-1.39);
       piece(g,.157,.136,.085,1.44,.291,.706,.51);
       piece(g,.14,.235,-.128,.91,.36,.773,-.77)
     }else{
       piece(g,.144,0,.126,1.25,.388,.81,.28);
       piece(g,.164,.13,.218,.772,.38,.849,1.48)
     }
     return g
   });
   // Paint a soft contact shadow onto the same tiles. The centre of a
   // circular sector can be well outside the broken piece itself.
   const shade=tile.image.getContext('2d');
   const point=V(),factor=tile.image.width/7;
   for(const i of [0,1,3,4])for(const shard of clues[i].children){
     const pos=shard.geometry.attributes.position;
     shade.fillStyle='#170d1018';shade.beginPath();shard.updateMatrix();
     for(let j=0;j<pos.count;j+=2){
       point.fromBufferAttribute(pos,j).applyMatrix4(shard.matrix).add(clues[i].position);
       const x=(point.x+3.5)*factor,y=(point.z+2.5)*factor;
       shade.moveTo(x+7,y);shade.arc(x,y,7,0,2*PI)
     }
     shade.fill();
     for(let j=0;j<pos.count;j++){
       point.fromBufferAttribute(pos,j).applyMatrix4(shard.matrix).add(clues[i].position);
       if(point.y>.097)continue;
       const x=(point.x+3.5)*factor,y=(point.z+2.5)*factor;
       const d=point.y*71+1;
       shade.beginPath();shade.fillStyle=point.y<.034?'#120b0f18':'#180d1010';
       shade.arc(x,y,d,0,2*PI);shade.fill()
     }
   }
   // Catch light only on a sharp edge. Changing the light count here
   // used to recompile every tree and roof visible outside the doors.
   const glint=lampAura(root,.213);
   const crook=V(),palmNormal=V(),across=V(),basis=new T.Matrix4();
   let joint=null;
   // Wrist points back into the sleeve along +Y, while the fingers
   // curl into +X. Keep these independent of the lens-to-hand axis.
   function brace(x,y,z,nx,ny,nz){
     approach.set(x,y,z).normalize();palmNormal.set(nx,ny,nz);
     across.crossVectors(palmNormal,approach).normalize();
     palmNormal.crossVectors(approach,across);
     palm.arm.quaternion.setFromRotationMatrix(basis.makeBasis(palmNormal,approach,across))
   }
   return function draw(m,t,p){
     const a=m.phase,k=m.progress,touch=a==='find'?smooth(m.detail):0;
     const atRest=a==='home'&&m.rest>0,effort=a==='home'&&m.steps>0&&!atRest;
     const sway=cast.options?.bob===0?0:.018*sin(m.pace*7.02);
     const awake=a==='arm'||a==='offer'||a==='home';
     palm.arm.visible=a==='home'&&(m.hand===1||m.age<2.09);
     sleeve.visible=a==='ajar'||a==='arm'||a==='offer';
     throne.update(task,false,t,m.rise,p);
     throne.react(awake?1:a==='breathe'?.29+.71*smooth(m.relief||0):a==='back'?.29*k:0);
     const offered=a==='offer'?smooth(m.age*1.84):a!=='home'?0:m.hand===1?1:1-smooth((m.age-.44)/1.24);
     pillion.respond(offered?{offered}:null);
     king.root.visible=a!=='ajar';
     if(king.root.visible)throne.pose();
     for(const d of [-1,1])doors[(d+1)/2].rotation.y=-d*1.46*(a==='ajar'?.09+.91*smooth(k):1);
     glint.visible=a==='find';
     if(glint.visible){
       const g=clues[m.focus]||clues[m.z>1.66?1:3],quiet=cast.options?.flash===0;
       const tick=m.age%3.58,peal=m.z<1.55&&m.x>.4?0:1-smooth(tick/.54);
       clues[3].rotation.z=.098*peal*sin(tick*34);
       glint.position.copy(g.position);
       glint.position.y+=g===clues[1]?.123:g===clues[3]?.064:.037;
       glint.material.opacity=(1-touch)*(quiet?.16:.062+.46*(g===clues[3]?peal:Math.pow(max(0,sin(t*3)),12)))
     }
     if(a==='ajar'){
       const press=smooth(f(k,.025,.19)),drop=smooth(f(k,.58,.864)),open=smooth(k);
       const x=.19*open,z=4.746-.953*open;
       view(m,[x,1.526,z],[.046,.932,3.61-1.64*open],68,.27);
       palm.arm.visible=k>.025&&k<.864;
       if(palm.arm.visible){
         const d=1-press+drop;
         palm.arm.position.set(-1.238,1.131-.496*d,.147+.246*d);
         doors[1].localToWorld(palm.arm.position);root.worldToLocal(palm.arm.position);
         const angle=doors[1].rotation.y;
         brace(.27,-.87,.545,-sin(angle),0,-cos(angle));palm.grip(.196*d,false,.941)
       }
     }
     else if(a==='find'){
       const clue=clues[m.focus];
       const aimX=m.x>1.14?-.38:0,low=clue?touch:0;
       const toX=lerp(m.x+aimX,clue?.position.x||0,low),toZ=lerp(m.z-1.84,clue?.position.z||0,low);
       view(m,[m.x,1.56-.65*low+sway,m.z+.215],[toX,.387-.34*low,toZ],68,.74)
     }else if(a==='knees'){
       const h=smooth(k);
       view(m,[1.68+.355*h,1.53-.74*h,-.27+.64*h],[.83,1.09-.242*h,-.836],55-19*h,.28)
     }else if(a==='back'){
       view(m,[2.03+.31*k,.79+.08*k,.37+.18*k],[.83,.85,-.844],36,.25)
     }else if(a==='breathe'){
       throne.view(cam,.12+.73*(m.relief||0),'tears')
     }else if(a==='arm'||a==='offer'){
       const h=smooth(a==='arm'?k:1),inward=smooth(f(k,0,.149));
       const down=a==='offer'?smooth(f(m.age,.029,.605)):1-inward;
       const up=smooth(f(h,.06,1));
       const near=a==='offer'?smooth(m.age/.826):0;
       const x=1.961-.313*up+.456*near,y=.923+.504*h,z=.013+.46*up+.702*near;
       view(m,[x,y,z],[.962,.86+.382*h,-.764+.034*up+.178*near],54-13*near,.21);
       if(joint&&down<1){
         // The IK solver finishes after storyHold. Read its solved elbow
         // in the king's own frame, even when the lift has paused.
         crook.copy(joint.elbow).lerp(joint.wrist,.22);
         body.localToWorld(crook);root.worldToLocal(crook);
         palm.arm.visible=true;
         palm.arm.position.copy(crook);
         palm.arm.position.y-=.069+.49*down;
         palm.arm.position.x+=.117+.319*down;
         palm.arm.position.z+=.098+.29*down;
         brace(.807,-.619,.394,0,.8,-.54);palm.grip(.442-.218*down,false,.58)
       }
     }
     else{
       const z=.33+3.69*k,dip=.054*smooth(m.rest*2);
       view(m,[1.76-1.09*smooth(k*2),1.42+sway,z+1.04],[1.08-.22*k,1.218-dip,z-.83],55,.24);
       local(1.14-.32*k,.03,z-.59,king.root.position);
       king.root.rotation.y=root.rotation.y+.24-.36*k;
       king.pose({time:t,move:effort?.44:0,mount:0,down:.06+dip});
       if(palm.arm.visible&&m.hand===2){
         // The hand falters and goes behind the back. No press is required
         // to decline the gesture. Keep the gap visible between their hands.
         const shy=smooth((m.age-.47)/1.57);
         approach.set(.65,-.6,.54).normalize();
         palm.arm.position.set(1.74+.46*shy,1.215-.51*shy,z+.385+.17*shy);
         palm.arm.quaternion.setFromUnitVectors(direction,approach);
         palm.arm.rotateY(-.59-1.04*shy);palm.grip(.21+.62*shy);
       }else if(palm.arm.visible){
         body.localToWorld(wrist);root.worldToLocal(wrist);
         approach.set(.66,-.56,.48).normalize();
         const life=sin(t*21)*.003;
         palm.arm.position.copy(wrist).addScaledVector(approach,.073+.24*(1-smooth(m.age*1.53))+life);
         palm.arm.position.y+=.038;
         palm.arm.quaternion.setFromUnitVectors(direction,approach);
         palm.arm.rotateY(-1.64);
         palm.grip(.146+.535*smooth(m.age*1.47))
       }
     }
   }
 }
 // Split the original rig's rein grip along the five rays of the palm.
 // The wrist stays in place as each set of knuckles extends. Only our
 // clone is changed, the shared shooting and riding hands stay intact.
 function hand(parent,left,cloth=0x2d3939){
   const arm=group('袖口与掌心',0,0,0,parent);
   const source=BDA(left?1:0),g=source.clone(),a=g.attributes.position;
   const rest=source.attributes.position,closed=source.morphAttributes.position[4];
   const restNormals=source.attributes.normal,bentNormals=source.morphAttributes.normal[4],normal=g.attributes.normal;
   const rank=new Float32Array(rest.count);
   for(let i=0;i<rank.length;i++){
     const x=rest.getZ(i),h=-rest.getY(i);
     rank[i]=x>.035&&h<.117?4:Math.round(f(x,-.031,.028)*3)
   }
   g.morphAttributes={};
   const skin=use(new T.MeshStandardMaterial({color:0xd4a07b,vertexColors:true,roughness:.78}));
   const palm=mesh(arm,g,skin);
   rod(arm,cloth,0,.098,0,.067,.18,.05);
   rod(arm,0xd3bf93,0,.016,0,.048,.019,.044);
   rod(arm,0xaa773b,0,.027,0,.055,.006,.054);
   let previous=-1;
   // The stock hand is somewhat curled even at rest. Let the distal
   // joints straighten beyond that pose or lift just the index finger.
   function grip(v,pry=false,spread=0,knock=0){
     const index=Math.round(v*160)+Math.round(spread*120)*256+Math.round(knock*90)*32768+(pry?4194304:0);
     if(index===previous)return;previous=index;
     for(let i=0;i<rank.length;i++){
       const k=pry?smooth(1-((1-v)*5-rank[i])):v;
       for(let j=i*3;j<i*3+3;j++){
         a.array[j]=lerp(rest.array[j],closed.array[j],k);
         normal.array[j]=lerp(restNormals.array[j],bentNormals.array[j],k)
       }
       if(!(spread||knock))continue;
       const h=-rest.getY(i);
       // Unfold the thumb out of the hollow of the palm.
       const thumb=spread*(1-k)*smooth(f(rest.getZ(i),.025,.044))*smooth(f(h,.027,.083))*smooth(f(h,.115,.092));
       if(thumb){
         const side=left?1:-1,c=cos(thumb*.88),s=sin(thumb*.88);
         const x=side*a.getX(i)+.021,z=a.getZ(i)-.018;
         a.setX(i,side*(x*c+z*s-.021));a.setZ(i,.018+z*c-x*s+.008*thumb)
       }
       if(rank[i]===4)continue;
       if(h<=.07)continue;
       const joint=smooth(f(h,.07,.105))*(1-k);
       const bend=(left?1:-1)*joint*(spread*(rank[i]===0?.41:.57)+(rank[i]===3?knock*.53:0));
       const c=cos(bend),s=sin(bend),knuckle=left?-.017:.017;
       const x=a.getX(i)-knuckle,y=a.getY(i)+.077,nx=normal.getX(i),ny=normal.getY(i);
       a.setX(i,knuckle+x*c-y*s);a.setY(i,-.077+x*s+y*c);
       normal.setX(i,nx*c-ny*s);normal.setY(i,nx*s+ny*c)
     }
     a.needsUpdate=normal.needsUpdate=true
   }
   return {arm,grip,palm}
 }
 function colonnade(offset=-1.47){
   const g=group('回廊',offset,0,.24);
   for(let i=0;i<10;i++){
     const z=-i*2.07;
     rod(g,0x651f11,0,1.58,z,.102,3.18,.122);
     rod(g,0x6d6656,0,.125,z,.184,.21,.227);
     box(g,0x3d3930,-1.17,3.05,z,2.95,.173,.211);
     box(g,0x8b7354,-2.8,1.62,z,.1,3.24,2.071);
     for(let j=0;j<9;j++)box(g,0x493024,-2.73,1.85,z-.92+.229*j,.085,1.82,.047)
   }
   box(g,0x30291f,-1.18,3.22,-9.18,3.86,.16,20.25);
   box(g,0x706353,-1.12,.016,-9.14,3.61,.071,20.92);
   return g
 }
 // Same fingers, many years earlier. A knee and a patched left cuff
 // just inside the next flagstone are all we see of the other boy.
 function oldCourtyard(hall){
   const floor=canvas(1024,1024,(ctx,w,h)=>{
     const light=ctx.createLinearGradient(145,540,763,461);
     light.addColorStop(0,'#545462');light.addColorStop(.46,'#948a7b');light.addColorStop(1,'#e0c79b');
     ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
     for(let i=0;i<8400;i++){
       ctx.fillStyle=i%3?'#4028151f':'#f4ebe42f';
       ctx.fillRect(w*fraction(7.31*i),h*fraction(3.17*i),.5+i%5,.8+i%3)
     }
     function fraction(v){return Math.abs((sin(v)*37654.61)%1)}
     for(let j=-1;j<6;j++){
       const x=w/2+(j-2)*235;
       for(let n=-1;n<9;n++){
         const y=h-301-n*154;
         ctx.strokeStyle='#392b23af';ctx.lineWidth=3;ctx.strokeRect(x,y,235,154);
         ctx.strokeStyle='#ffefd76a';ctx.lineWidth=2;ctx.strokeRect(x+3,y+3,228,147);
         for(let i=0;i<17;i++){
           ctx.fillStyle='#352c2a49';ctx.fillRect(x+1+fraction(i+9)*232,y+1,5*fraction(i),2.3*fraction(i*3))
         }
       }
     }
     // The shadow of a lattice on the stone.
     ctx.save();ctx.transform(.9,-.33,.38,1,-120,210);ctx.fillStyle='#1a192d78';
     ctx.fillRect(-50,-80,1630,220);
     for(let i=0;i<4;i++){
       ctx.fillRect(0,132+119*i,1400,i===3?34:12);
       for(let j=-1;j<12&&i<3;j++)ctx.fillRect(45+j*130,134+i*119,13,112);
     }
     ctx.fillRect(0,785,1400,96);ctx.fillRect(0,881,1400,180);
     ctx.restore()
   });
   const ground=mesh(hall,new T.PlaneGeometry(2.04,2.04),use(new T.MeshStandardMaterial({map:floor,roughness:1})),0,0,-.48);
   ground.rotation.x=-PI/2;
   box(hall,0x75685d,0,-.083,-2.3,6,.145,6);
   for(let i=0;i<3;i++)box(hall,0x776a5c,0,.047+i*.104,-1.01-i*.292,5,.093,.32);
   for(const side of [-1,1]){
     rod(hall,0x932c15,side*.69,1.34,-.68,.108,2.6);
     for(const [y,r,mat] of [[.042,.161,0x6b625c],[.087,.147,0x93836b],[.111,.124,0x47392c],[.148,.115,0xad813e]])
       rod(hall,mat,side*.69,y,-.68,r,.044);
     box(hall,0x692b1d,side*.451,.91,-1.818,.893,1.3,.12);
     for(let i=0;i<4;i++)box(hall,0x964533,side*(.121+.217*i),.695,-1.723,.189,.619,.063);
     box(hall,0x472c24,side*.45,.362,-1.709,.92,.14,.32)
   }
   const shadow=canvas(128,128,g=>{
     const a=g.createRadialGradient(64,64,0,64,64,64);
     a.addColorStop(0,'#1b1222d6');a.addColorStop(.57,'#1d171d76');a.addColorStop(1,'#15141c00');
     g.fillStyle=a;g.fillRect(0,0,128,128)
   });
   const shade=(x,z,w,d)=>{const q=card(hall,shadow,x,.001,z,w,d);q.rotation.x=-PI/2;return q};
   function child(d,cloth){
     const own=d<0,palm=hand(hall,!own,cloth);
     const {arm}=palm;
     arm.scale.setScalar(own?.98:.85);
     arm.position.set(d*.151,.048,own?.018:-.032);
     arm.rotation.set(1.31,d*.654,d*1.462,'YZX');
     rod(arm,cloth,0,.259,0,.096,.231,.064);
     for(let i=0;i<2;i++)rod(arm,0x222d32,0,.067+.051*i,0,.064+i*.005,.011,.063+i*.005);
     const knee=oval(hall,cloth,d*.316,.019,.138-(own?0:.097),.108,.09,.176);
     knee.rotation.x=.233;shade(d*.215,.092,.327,.449);
     if(!own){
       const patch=canvas(190,146,(ctx,w,h)=>{
         ctx.fillStyle='#646a66';ctx.fillRect(3,3,w-6,h-6);
         for(let i=4;i<w;i+=3){
           ctx.fillStyle=i%2?'#27140549':'#faf3db38';ctx.fillRect(i,5,1,h-11);
           ctx.fillRect(5,i,w-10,1)
         }
         ctx.strokeStyle='#d7bd90';ctx.lineWidth=3.4;ctx.setLineDash([9,7]);
         ctx.strokeRect(11,10,w-22,h-20);
         for(let i=0;i<8;i++){
           ctx.beginPath();ctx.moveTo(37+.644*i,54+7*i);ctx.lineTo(69+1.3*i,49+7*i);ctx.stroke()
         }
       });
       const m=use(new T.MeshStandardMaterial({map:patch,transparent:true,roughness:1}));
       mesh(arm,new T.CylinderGeometry(.071,.065,.062,12,1,true,.96,1.17),m,0,.156,0)
     }
     shade(.125*d,own?-.074:-.112,.145,.26);
     const tip=shade(.104*d,own?-.135:-.159,.054,.074);
     return (lift,rest)=>{
       arm.position.y=.055+.008*lift+(own?rest*.009:0);
       arm.rotation.x=1.31+lift*.064;
       palm.grip(.045*rest,false,1,lift*.81);
       tip.material.opacity=.97-.72*lift
     }
   }
   const mine=child(-1,0x2c4246),his=child(1,0x626244);
   const leaf=canvas(192,192,g=>{
     for(let i=-22;i<=22;i++){
       const angle=i*.048,r=135-19*Math.abs(sin(i*.32))+i*.45;
       g.beginPath();g.moveTo(92,157);g.lineTo(94+sin(angle)*r*.79,160-cos(angle)*r);
       g.lineWidth=5.2;g.strokeStyle=i%3?'#d9a136':'#ffc257';g.stroke()
     }
     g.fillStyle='#905822';g.fillRect(93,155,4,36)
   });
   const leaves=Array.from({length:10},(_,i)=>{
     const l=card(hall,leaf,.61*cos(5.7*i),.002,-.35-.24*sin(i)+.07*cos(i),.061,.061);
     l.rotation.set(-PI/2,0,2.06*i);return l
   });
   const light=new T.PointLight(0xffd8a2,.47,1.6,2);
   light.position.set(.363,.467,-.28);hall.add(light);
   const drop=shade(0,0,.086,.089);
   return m=>{
     // The hand lifts between taps. It hits the ground on the sound.
     const flex=(at,own)=>{
       const next=m.rhythm<0?m.age<1.8?1.08-m.age:2.33-m.age:m.before;
       const lift=(own===m.join?1:0)*smooth(f(next,.37,.099))*smooth(f(next,0,.094));
       const after=m.time-at;
       return max(lift,.27*sin(PI*f(after,.034,.461)))
     };
     const look=smooth(m.aside);
     mine(flex(m.myTap,true),look);his(flex(m.hisTap,false),1-look);
     const a=m.age,k=smooth(f(a,.22,2.47)),glide=smooth(f(m.rhythm,3.15,9.8)),beat=1-smooth(f(m.rhythm,7,13));
     const vane=leaves[0],fly=smooth(f(m.rhythm,.17,4.8)),drift=sin(PI*fly);
     vane.position.set(.376-.37*fly+.097*sin(10*fly)*drift,.226*(1-fly)+.003,-.36+.287*fly);
     vane.rotation.set(-PI/2+drift*cos(14*fly)*.84,1.15*drift,-2.8+fly*5.51+glide*.32);
     drop.position.set(vane.position.x,.001,vane.position.z);drop.material.opacity=.48*fly;
     const compact=f(1.36-cam.aspect,0,.65),extra=f(.61/cam.aspect-1,0,.38);
     const room=.088*compact+.171*extra;
     const focus=(.131*look-.061)*k*beat*(1-.69*compact);
     view(m,[(-.051+.127*look)*(1-.66*compact),.458-.129*k+.007*sin(a*2)+room,.336-.082*k+room*.64],
       [focus,.094-.077*k,-.663+.581*k],48-6*k+3*glide,.077,.009*sin(1.8*a))
   }
 }
 function unclench(){
   const riding=group('天心石桥 · 缰绳勒住的手');
   const left=hand(riding,true),right=hand(riding,false);
   for(const {arm} of [left,right]){
     rod(arm,0x233137,0,.292,0,.089,.232,.063);
     for(const y of [.039,.126])rod(arm,0x947241,0,y,0,.052+y*.112,.004);
   }
   // Keep the far end fixed to the moving cheekpiece. The other end
   // crosses the same palm space as the closing fingers. A loose loop
   // transfers to the right hand, without moving the bit.
   const reins=['御马 · 活缰','缰绳'].map(name=>horse.body.getObjectByName(name)).filter(Boolean);
   const hidden=reins.map(o=>o.visible);
   exit=()=>reins.forEach((o,i)=>o.visible=hidden[i]);
   const curves=[-1,1].map(side=>{
     const path=new T.CatmullRomCurve3(Array.from({length:10},()=>V()));
     const p=path.points;
     const slices=34,segments=7;
     const g=new T.TubeGeometry(new T.LineCurve3(V(),V(.11,0,0)),slices,.0056,segments);
     const band=mesh(riding,g,0x734025);
     band.frustumCulled=false;
     const point=V(),front=V(),prev=V(),rise=V(0,1,0),out=V(),up=V();
     const {position,normal}=g.attributes;
     return (q,pull,lift)=>{
       const x=left.arm.position.x,open=pull*pull;
       p[0].set(-.096*side,-.432,.4);
       riding.worldToLocal(horse.head.localToWorld(p[0]));
       p[1].copy(p[0]).lerp(p[2].set(.193*side,.021,-.447),.49);
       p[1].x+=.085*side;
       p[3].set(.171*side+.025*pull,.016-open*.029,-.194);
       const height=.078+side*.0058-.009*q-.055*open+.008*lift,z=-.024+.023*lift+.016*q+.032*open;
       const grab=.048-.037*q+.076*pull;
       p[4].set(.114*side+.044*pull,height-.041,z-.075);
       for(let i=0;i<5;i++){
         const along=1-i*.5;
         p[5+i].set(lerp(x+side*.058*along,grab+side*.021*along,pull),
           height-.007*along*along-.049*pull,z+.007*pull*along-.008*along*along-.032*pull)
       }
       // Follow the changing centre line. Keep the rounded edges and
       // radius, even when the loose end sags below the wrist.
       for(let i=0;i<=slices;i++){
         path.getPoint(i/slices,point);
         path.getPoint(min(1,(i+.4)/slices),front);
         path.getPoint(max(0,(i-.4)/slices),prev);
         front.sub(prev).normalize();out.crossVectors(front,rise).normalize();up.crossVectors(out,front);
         for(let j=0;j<=segments;j++){
           const th=2*PI*j/segments,k=i*(segments+1)+j;
           prev.copy(out).multiplyScalar(cos(th)).addScaledVector(up,sin(th));
           normal.setXYZ(k,prev.x,prev.y,prev.z);
           prev.multiplyScalar(.0056).add(point);
           position.setXYZ(k,prev.x,prev.y,prev.z)
         }
       }
       position.needsUpdate=normal.needsUpdate=true
     }
   });
   const glow=new T.PointLight(0xffd59a,.35,.99,2);
   glow.position.set(.091,.356,.16);riding.add(glow);
   const memory=group('罚跪');
   let atCourt=false;
   const remember=oldCourtyard(memory);
   memory.visible=false;
   return (m,t,p,dt)=>{
     const a=m.done?'rise':m.phase,rest=a==='hundred',open=smooth(m.open);
     if(rest!==atCourt){
       atCourt=rest;
       if(rest)isolate(false);
       else{layer.add(root);study=null}
       memory.visible=rest;riding.visible=horse.g.visible=!rest
     }
     if(rest){remember(m);return}
     place(horse.g,0,0,0,PI);horse.pose(dt,.02,t,{ride:true,rest:false,floor:()=>0});
     const handT=m.time,q=a==='pry'?m.progress:a==='rise'?1:0,n=q*5;
     const shudder=a==='rein'?m.sway*.037:(1-open)*.0026*sin(handT*24);
     const bob=cast.options?.bob===0?0:shudder;
     const flex=a==='pry'?Math.abs(sin(PI*n)):0;
     const tip=smooth(f(n,3.69,5));
     riding.position.set(-.021+bob,horse.saddleY+.321+.005*sin(handT*3),-.346);
     left.arm.position.set(-.044-.048*open,.014+.025*open,.021+.018*open);
     left.arm.rotation.set(2.05+.071*open,-PI/2+.117*open,.078+bob);
     left.grip(a==='rise'?.29*(1-open):m.palm,a==='pry',a==='rise'?.96*open:.38);
     right.arm.visible=a!=='rein';
     right.arm.position.set(.091-.037*q+.105*open,.132+.028*flex-.052*tip-.122*open,.015+.019*flex+.037*open);
     right.arm.rotation.set(.217,1.091,-1.48+.259*flex,'ZXY');
     right.grip(.254+.27*flex+.16*open);
     for(const r of reins)r.visible=false;
     for(const curve of curves)curve(q,open,flex);
     const gaze=smooth(f(m.time,0,1.22));
     const slim=f(.88-cam.aspect,0,.475),extra=f(.61/cam.aspect-1,0,.38);
     view(m,[.015+bob,horse.saddleY+.61+.083*open+.055*slim,.021+extra*.049],
       [-.046+.028*open-.021*slim*open,horse.saddleY+.389+.11*(1-gaze)+.038*open,-.378],
       46-10*gaze+7*open+5*extra+1.33*slim,.066,bob)
   }
 }
 function yes(){
   // Move the shot from the powder barrels to the existing central bay.
   // The next chapter sees these very columns from the other side.
   root.position.z+=5.14;
   root.position.y=nav.floor(root.position.x,root.position.z);
   root.rotation.y=PI;root.updateMatrixWorld(true);
   const floor=nav.floor(task.x,task.z)-root.position.y;
   const side=group('两侧门扇'),painted=0x762618,iron=0x392a21;
   const bronze=use(new T.MeshStandardMaterial({color:0xcd9a51,roughness:.45,metalness:.34,emissive:0x231205}));
   const dark=use(new T.MeshStandardMaterial({color:0x584330,metalness:.39,roughness:.56,emissive:0x130e08}));
   const timber=canvas(384,768,(c,w,h)=>{
     c.fillStyle='#963423';c.fillRect(0,0,w,h);
     let seed=275;
     const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
     for(let i=0;i<4896;i++){
       c.fillStyle=i%2?'#ffc4990d':'#30100f16';
       c.fillRect(w*rnd(),h*rnd()-42,.45+1.56*rnd(),7+86*rnd())
     }
     for(let i=1;i<7;i++){
       const x=i*w/7;
       c.fillStyle='#ffb26940';c.fillRect(x-1,0,1,h);
       c.fillStyle='#42120880';c.fillRect(x,0,1.15,h)
     }
   });
   const wood=use(new T.MeshStandardMaterial({map:timber,emissive:0x270801,roughness:.78}));
   const fittings=use(new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.21,emissive:0x1e0f04}));
   const build=(p,draw)=>use(makeGardenModeler(T,fittings)(p,draw).geometry);
   build(side,({box,orb})=>{
     for(const d of [-1,1]){
       box(painted,d*4.024,1.98,-.31,3.79,4.18,.242);
       box(iron,d*4.024,1.94,-.18,.041,4.05,.036);
       for(let i=0;i<7;i++)for(let j=0;j<7;j++)orb(0xb67c39,d*(2.41+i*.54),.46+j*.477,-.172,.05,.05,.039)
     }
   });
   const leaves=[-1,1].map(d=>{
     const plank=group('绮春园 · 铜钉门扇',d*2.018,0,0);
     const panel=group('漆面',-d,0,0,plank);
     box(panel,wood,0,2.14,0,1.976,4.46,.16);
     const x=d*.405;
     build(panel,({orb,box,post,add})=>{
       const stud=0xd4a056;
       for(let i=-3;i<=3;i++)for(let j=0;j<9;j++){
         const y=.287+j*.463;
         if(Math.abs(i*.283+x)<.259&&Math.abs(y-1.32)<.365||i===-3*d&&j===2)continue;
         post(0x815224,i*.283,y,.081,.049,.048,.007,PI/2);
         orb(stud,i*.283,y,.084,.042,.042,.032)
       }
       for(const h of [.11,3.93])box(iron,0,h,.086,1.984,.058,.021);
       box(0x512213,-d*.974,2.1,.087,.022,4.27,.013);
       for(const y of [.76,1.58,2.4])box(iron,-.71*d,y,-.117,.55,.085,.09);
       // The ring passes through the muzzle of a cast door boss.
       for(let i=0;i<12;i++){
         const k=i*PI/6;
         post(i%2?0x91612b:0xb27d37,-x+.126*cos(k),1.32+.126*sin(k),.101,.049,.064,.042,PI/2);
         orb(stud,-x+.143*cos(k),1.32+.143*sin(k),.124,.014)
       }
       post(0x6a431b,-x,1.32,.124,.123,.146,.06,PI/2);
       add(new T.TorusGeometry(.119,.008,7,28),stud,-x,1.32,.156);
       orb(0xb7833a,-x,1.32,.166,.105,.11,.051);
       for(const sign of [-1,1]){
         orb(0xcf9748,-x+.059*sign,1.339,.201,.041,.026,.026);
         orb(0x512814,-x+.06*sign,1.337,.224,.01,.013,.005);
         box(0xd5a456,-x+.058*sign,1.369,.209,.084,.013,.026,.34*sign)
       }
       orb(0xd99f56,-x,1.297,.221,.038,.054,.053);
       add(new T.TorusGeometry(.049,.019,9,20),0xb88641,-x,1.271,.221,0,PI/2)
     });
     const ring=group('门环',-x,1.262,.239,panel);
     mesh(ring,new T.TorusGeometry(.125,.016,9,36),bronze,0,-.125,0);
     const wrist=hand(plank,d<0);
     // The open palm lies against the timber. Bend the cuff at the
     // wrist so that the forearm comes back toward the viewer.
     const cuff=group('挽袖',0,0,0,wrist.arm);
     for(const o of [...wrist.arm.children])if(o!==wrist.palm&&o!==cuff)cuff.add(o);
     rod(cuff,0x233135,0,.454,0,.123,.57,.066);
     const v=V(d*.087,-.923,.376).normalize(),n=V(0,0,-d);
     const z=V().crossVectors(n,v).normalize();n.crossVectors(v,z);
     wrist.arm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(n,v,z));
     cuff.quaternion.setFromUnitVectors(V(0,1,0),V(.366*d,-.594,.737).normalize().applyQuaternion(wrist.arm.quaternion.clone().invert()));
     wrist.palm.material.emissive.setHex(0x331502);
     return {d,plank,panel,ring,wrist}
   });
   const lock=group('外头在拖铁链',0,1.353,-.282);
   build(lock,({add})=>{
     for(let i=-6;i<=6;i++){
       const link=new T.TorusGeometry(.043,.009,7,16).scale(1.5,.84,1);
       add(link,i%2?0xa48657:0x776452,i*.091,.238*(i/6)**2,0,(i&1)?1.09:.05)
     }
   });
   const rods=Array.from({length:12},(_,i)=>{
     const stick=group('待抽的通条',.006*sin(i*12.5),.856+.096*i+.037*sin(i*4.65),-.43);
     stick.rotation.x=.135*cos(i*13.5);
     rod(stick,dark,0,0,0,.006,.713).rotation.x=PI/2;
     rod(stick,bronze,0,0,.337,.009,.048).rotation.x=PI/2;
     return stick
   });
   const through=use(new T.MeshBasicMaterial({color:0xffe7a4}));
   const holes=Array.from({length:12},(_,i)=>{
     const d=i%2?1:-1;
     const hit=group('门板透亮',d*(.257+1.427*f(.5+.5*sin(i*4.45))),.51+1.989*f(.5+.5*cos(i*1.715)),.093);
     const chip=oval(hit,0xd59552,0,0,0,.051,.069,.008);
     chip.rotation.z=sin(i*3.16);
     oval(hit,0x331a10,0,0,.007,.043,.055,.007);
     oval(hit,through,0,0,.017,.027,.031,.006);
     return hit
   });
   const flash=lampAura(root,2.62);
   const splinters=Array.from({length:8},(_,i)=>box(root,i%2?0xb97843:0xdeac6d,0,0,0,.015,.023+.07*f(.5+sin(i)),.011));
   const other=group('倒在青石上的门闩',-1.2,.081,.54);
   other.rotation.y=-.221;
   box(other,0x613318,0,0,0,2.085,.14,.131);
   for(const d of [-1,1])box(other,iron,d*.893,0,0,.111,.154,.142);
   let past=0,report=-30,wave=0,lastTurn=0;
   const grip=V(),wrist=V(),pairOnFoot=[foot.g,king.root.children[0]];
   function linkHands(){
     const hooks=pairOnFoot.map(o=>o.userData.storyHold);
     for(const [i,o] of pairOnFoot.entries())o.userData.storyHold=(s,arm,pole)=>{
       hooks[i]?.(s,arm,pole);
       if(s===(i?-1:1))arm.wrist.copy(o.worldToLocal(wrist.copy(grip)))
     };
     exit=()=>pairOnFoot.forEach((o,i)=>o.userData.storyHold=hooks[i])
   }
   return (m,t,p,dt)=>{
     const now=m.time;
     if(m.done)past+=dt;
     const chain=m.chain||0,air=m.turn||0,answer=m.phase==='answer',push=m.phase==='chain';
     const light=cast.options?.flash!==0,move=cast.options?.bob!==0;
     const strain=sin(now*18.14)*chain,portrait=f(1-cam.aspect,0,.53);
     const pressure=push?smooth(f(chain,0,.43)):0;
     lock.position.y=1.317+.126*chain+.043*sin(now*14)*Math.exp(-now*1.64);
     lock.rotation.z=.038*strain;
     const release=m.phase==='question'?smooth(f(m.age,0,.51)):push?0:1;
     for(const {d,plank,wrist,ring} of leaves){
       plank.rotation.y=-d*(.049*chain+.0034*strain);
       ring.rotation.x=-.193*strain-.047*sin(now*4.6);
       const weight=push?smooth(f(m.age,.09+d*.08,.82))+pressure:0;
       const reach=push?smooth(f(m.age+.64*pressure,.09+d*.056,.68)):1-release;
       const drop=1-reach;
       wrist.arm.visible=reach>.003&&air<.031;
       wrist.arm.position.set(-1.832*d+.007*strain,1.31+.037*d+.013*strain-.425*drop,.146+.137*drop);
       wrist.grip(.026+.152*drop,false,.95+.075*weight)
     }
     for(const [i,o] of rods.entries()){
       const coming=smooth(f(m.phase==='answer'?m.age:0,0,.167+.18*(i%3)));
       o.position.z=-.361+.155*coming+.048*cos(i*8.44)-.46*smooth(f(air,.018+i*.006,.111+.174*((i*7)%12)/12));
       o.visible=air<.317
     }
     if(m.round>wave){wave=m.round;report=now}
     const age=now-report+past;
     for(const [i,o] of holes.entries())o.visible=i<wave*3;
     const spark=holes[max(0,3*wave-2)];
     flash.visible=light&&age<.163;
     flash.material.opacity=.96*Math.exp(-16.2*age);
     flash.position.copy(spark.position);flash.position.z=.21;
     for(const [i,o] of splinters.entries()){
       if(!(o.visible=age<.56))continue;
       o.position.copy(spark.position);o.position.z+=.09+age*(1.39+.347*i);
       o.position.y+=age*(1.13+sin(i*4.321)*1.65-6.4*age);
       o.position.x+=age*cos(i*2.911)*1.62;o.rotation.set(13*age,i+19*age,8*age)
     }
     if(air<.298){
       horse.g.visible=false;
       const voice=answer?(m.voice===2?.021*sin(21*m.age)*f(m.age,1.27,.12):m.voice===3?-.11:0):0;
       const close=.096*chain,near=smooth(f(m.age,0,.72));
       view(m,[.018+.065*air,1.563+voice+.014*strain,1.028+portrait*.094-close+.146*release+.16*air],
         [.013,1.354+voice*1.24+.035*chain,.025],51+.46*near+8*release,.26,move?.008*strain:0);
       return
     }
     const start=smooth(f(air,.298,.78)),away=smooth(f(air,.54,1)),lean=sin(PI*start);
     const distance=2.058*away+.878*smooth(f(past,0,1.53));
     const x=.494-distance,z=2.832-.27*lean+.04*distance;
     const a=.23+1.451*start;
     const gait=m.done?.39*f(past,1.71,0):air>lastTurn?.717:0;
     lastTurn=air;
     if(m.mounted)pair(t,dt,x,floor,z,a,gait,{guard:false,clasp:1,side:-.56,duck:.32+.507*start});
     else{
       place(horse.g,x,floor,z,PI+a);horse.pose(dt,gait,t,{ride:false,rest:false,floor:()=>0});
       if(!exit)linkHands();
       local(x-.776,floor+1.14+.02*sin(PI*9*air),z+.92,grip);
       const facing=PI+1.365+.361*start;
       place(foot.g,x-.863,floor,z+.641,facing);foot.pose({time:t,dt,speed:2*gait,phase:(air*3+past*.45)%1,look:.315,duck:.13});
       place(king.root,x-.187,floor,z+1.124,facing);king.pose({time:t,move:.44*gait,ride:false,down:.22})
     }
     const shake=move?.023*sin(age*31)*Math.exp(-age*8):0;
     const center=x-(m.mounted?0:.437),narrow=portrait/.53;
     view(m,[m.mounted?lerp(-1.32-.72*away,center-.87,narrow):center-2.487-.515*start,1.162+.293*start+shake,7.14+.78*narrow],
       [center-.062*narrow,1.19-.157*away,m.mounted?2.667:3.391],47+4*portrait+.49*lean,.119,shake)
   }
 }
 // Door fittings remain attached to their own leaf even while moving.
 // The upright pull on the bolt has a clear run between the two shoes.
 function barDoor(H){
   const bronze=0xb17d44,iron=0x4e3b31;
   const planks=H.leaves.map((leaf,i)=>{
     const side=i?1:-1;
     const panel=group('值房 · 门里',0,0,0),x=-side*.636;
     box(panel,0x602f23,0,1.576,.068,1.522,.249,.089);
     for(const sign of [-1,1]){
       box(panel,0x392018,sign*.69,2.237,.069,.082,1.756,.092);
       box(panel,iron,x,1.616+sign*.128,.139,.124,.096,.063);
       rod(panel,bronze,x,1.616+sign*.117,.184,.024,.095).rotation.x=PI/2;
       for(const dx of [-1,1])oval(panel,bronze,x+dx*.047,1.616+sign*.146,.169,.011)
     }
     rod(panel,bronze,x,1.616,.218,.018,.26);
     const handPull=hand(root,side>0,side<0?0x27403d:0xa6701c);
     return {leaf,panel,side,x,handPull}
   });
   const sliding=group('门闩 · 枣木',0,1.196,.187,planks[1].panel);
   const size=.756;
   box(sliding,0x76402a,0,0,0,2*size,.129,.113);
   for(const side of [-1,1]){
     box(sliding,iron,side*(size-.043),0,0,.074,.135,.12);
     box(sliding,bronze,side*(size-.091),0,0,.009,.134,.119)
   }
   for(let i=0;i<9;i++)box(sliding,i%2?0x965735:0x64351e,.125*sin(i*1.61),.013*i-.055,.057,.892+.15*cos(i*1.37),.0015,.0019);
   for(const x of [-.466,.681,.917]){
     const panel=x<0?planks[0].panel:planks[1].panel;
     const band=group('闩鼻',x-.825*Math.sign(x),1.196,.096,panel);
     box(band,iron,0,0,.178,.079,.235,.043);
     for(const s of [-1,1]){
       box(band,iron,0,.095*s,.081,.081,.045,.179);
       box(band,iron,0,.117*s,0,.109,.131,.066);
       oval(band,bronze,0,.15*s,.036,.013);
       oval(band,bronze,0,.067*s,.199,.013)
     }
   }
   const knob=group('闩木 · 黄铜握柄',-.365,0,.158,sliding);
   box(knob,iron,0,0,-.096,.131,.131,.016);
   for(const sign of [-1,1]){
     box(knob,bronze,sign*.05,0,-.083,.006,.113,.008);
     rod(knob,bronze,0,sign*.059,-.039,.014,.102).rotation.x=PI/2;
     oval(knob,bronze,0,sign*.063,0,.021,.019,.024)
   }
   rod(knob,bronze,0,0,0,.016,.127);
   const grip=hand(root,true),hands=[grip,...planks.map(q=>q.handPull)];
   const hyp=V(),along=V(),across=V(),thumb=V(),knuckle=V(),matrix=new T.Matrix4();
   const inverse=new T.Quaternion(),up=V(0,1,0);
   for(const [i,arm] of hands.entries()){
     const cloth=i===2?0xaf791e:0x253333;
     const cuff=arm.cuff=group('袖筒',0,0,0,arm.arm);
     for(const item of [...arm.arm.children])if(item!==arm.palm&&item!==cuff)cuff.add(item);
     rod(cuff,cloth,0,.497,0,.122,.664,.066);
     rod(cuff,i===2?0x732c16:0x172429,0,.133,0,.078,.074,.067);
     for(const h of [.102,.121,.158])rod(cuff,i===2?0xf5b838:0xaf7e4a,0,h,0,.057+.146*h,.005);
     arm.palm.material.emissive.setHex(0x301608)
   }
   // The handle goes through the fingers. Thumb up, wrist behind the
   // palm, forearm bent separately at the wrist.
   function close(hand,sign,strength){
     const arm=hand.arm;
     along.set(.835*sign,-.055,.549).normalize();
     thumb.set(0,1,0);across.crossVectors(along,thumb).normalize();
     thumb.crossVectors(across,along);
     arm.quaternion.setFromRotationMatrix(matrix.makeBasis(across,along,thumb));
     arm.position.copy(knuckle).addScaledVector(along,.077).addScaledVector(across,sign*.023);
     arm.position.z+=.016;arm.position.y+=.008;
     const loose=1-strength;
     arm.position.y-=loose*.17;
     arm.position.z+=loose*.34;
     arm.rotateX(-.27*loose);arm.rotateY(.194*sign*loose);
     hyp.set((hand===grip?.48:.237)*sign,-.435,.826).normalize().applyQuaternion(inverse.copy(arm.quaternion).invert());
     hand.cuff.quaternion.setFromUnitVectors(up,hyp);
     hand.grip(.072+.712*strength,false,.414*loose)
   }
   return (m,portrait)=>{
     const a=m.phase,door=a==='door',bar=a==='bolt'||a==='listen';
     const u=m.close,shut=smooth(f(u,.144,1));
     H.seal(shut);
     sliding.position.x=-.021-.615*smooth(m.bolt);
     grip.arm.visible=bar;
     for(const {leaf,panel,side,x,handPull} of planks){
       panel.position.copy(leaf.position);panel.quaternion.copy(leaf.quaternion);
       handPull.arm.visible=door;
       if(door){
         root.worldToLocal(panel.localToWorld(knuckle.set(x,1.616,.218)));
         close(handPull,side,smooth(f(u,.018,.149)))
       }
     }
     if(bar){
       const listen=a==='listen',release=listen?smooth(f(m.age,.182,.942)):0;
       // If the player keeps holding after the doors meet, show the
       // fingers briefly flexing on the pull. The bolt stays still.
       const flex=!listen&&!m.free&&!m.bolt&&m.age>2.1?
         smooth(1-Math.abs((m.age-2.1)%3.8-.451)/.451):0;
       const draw=listen?1:smooth(f(m.age,.002,.386))-.061*flex;
       root.worldToLocal(knob.getWorldPosition(knuckle));
       close(grip,1,draw*(1-.94*release));
       grip.arm.position.y-=release*.206;
       const x=.424-.615*smooth(m.bolt);
       const stop=listen?.009*sin(m.age*24)*Math.exp(-8*m.age):0;
       view(m,[x*.55+.247,1.404+stop,-1.966+.124*portrait+.149*release],[x*.78,1.207+stop+.071*release,-2.825],
         39+14*portrait+3*release,.09,stop)
     }else if(door){
       const step=.619*shut+.381*shut*shut;
       view(m,[.028,1.589+.016*sin(PI*shut),.778-2.624*step+.428*portrait],[0,1.514,-5.16],51-6*shut+portrait*17,.163)
     }
   }
 }
 function latch(m){
   const H=cast.houseNight;
   H.open(false);
   root.position.set(H.X,H.Y,H.Z);root.rotation.set(0,0,0);root.updateMatrixWorld(true);
   const warm=new T.PointLight(0xffcc94,5.21,8,1.85);root.add(warm);
   const close=barDoor(H);
   // Direction of travel is +Z, from the horse to the threshold.
   const hx=-.507,hz=-11.614,heading=.184;
   const body=king.root.children[0],crown=king.root.getObjectByName('夏朝冠 · 朱纬金顶')?.parent;
   const hands=[foot.g,body],old=hands.map(({userData:u})=>[u.storyHold,u.storyGrip,u.storyFoot]);
   const finger=V(),joint=V(),at=V(),reach=V(),pole=V(),down=V(0,-1,0);
   const roll=new T.Quaternion(),q=new T.Quaternion();
   const contact=[0,0];
   let bow=0,prop=0,descent=0;
   // Hands meet palm-to-palm, not wrist-to-wrist. When the grip
   // breaks, Xianfeng offers his hand before Shunzi raises his own.
   for(const [i,o] of hands.entries()){
     const side=i?-1:1,[hold,grip,boot]=old[i];
     o.userData.storyHold=(s,arm,bend)=>{
       hold?.(s,arm,bend);
       if(s===side&&contact[i]){
         const u=contact[i];
         reach.set(-s*.049,i?.048:-.041,i?-.018:-.034);
         o.worldToLocal(reach.add(joint));
         arm.wrist.lerp(reach,u);
         bend.lerp(pole.set(.521*s,-.785,-.179),u)
       }else if(bow&&!i&&s<0){
         // The outside palm goes out to arrest the fall.
         arm.wrist.lerp(reach.set(-.364,.712,.262),bow);
         bend.lerp(pole.set(-.573,-.109,-.653),bow)
       }
     };
     o.userData.storyGrip=(s,palm,support,index)=>{
       grip?.(s,palm,support,index);
       if(!i&&s<0&&bow){
         q.setFromUnitVectors(down,finger.set(-.093,-.553,.83).normalize());
         palm.quaternion.slerp(q,bow)
       }
       if(s!==side||!contact[i])return;
       finger.set(.81*s,i?-.598:.536,.239).normalize();
       q.setFromUnitVectors(down,finger);o.getWorldQuaternion(roll).invert();
       palm.quaternion.slerp(roll.multiply(q),contact[i]);
       const fingers=support.tools?.[index]?.mesh?.morphTargetInfluences;
       if(fingers){
         fingers[3]*=1-contact[i];
         fingers[4]=.041+.79*contact[0]*contact[1]
       }else palm.userData.grasp?.(contact[0]*contact[1]>.5?2:0)
     };
     o.userData.storyFoot=(s,leg,bend)=>{
       boot?.(s,leg,bend);
       if(i){
         // His left boot drops first. The right knee remains folded as
         // he pivots on the edge of the saddle and accepts the arm.
         if(descent>.468&&descent<.861){
           const far=s<0;
           const lift=1-smooth(f(descent,far?.658:.554,far?.836:.78));
           leg.foot.lerp(at.set(.292*s,.218,.204+(far?.074:-.061)),lift);
           leg.roll-=.399*lift;
           bend.lerp(at.set(s*.723,.091,1),lift)
         }
         return
       }
       if(descent>0&&descent<.404){
         const outer=s===-1;
         const free=smooth(f(descent,outer?.002:.096,outer?.163:.222));
         const step=smooth(f(descent,outer?.117:.213,outer?.309:.364));
         const landing=outer?1.02:.79;
         const y=lerp(horse.saddleY-.63,.078,step);
         local(hx+lerp(.396,landing,free),y+(outer?.216:.028)*sin(PI*free),
               hz+lerp(.048,outer?.381:.19,free)+.117*sin(PI*step),at);
         o.worldToLocal(at);
         const weight=1-smooth(f(descent,.321,.396));
         leg.foot.lerp(at.sub(leg.hip).clampLength(.15,.833).add(leg.hip),weight);
         leg.roll=weight*(.12+.32*sin(PI*free));
         leg.yaw=.09*s*weight;
         bend.lerp(at.set(s*.38,.11,1),weight);
         return
       }
       if(!bow)return;
       const back=s<0;
       leg.foot.lerp(at.set(s*.157,.083,back?-.512:.224),bow);
       leg.foot.y+=prop;
       bend.lerp(at.set(s*.38,back?-.96:.672,.91),bow);
       if(back)leg.roll+=1.251*bow
     }
   }
   const touch=hand(root,false);
   rod(touch.arm,0x293738,0,.492,0,.111,.676,.066);
   touch.palm.material.emissive.setHex(0x341103);
   const shade=canvas(96,96,g=>{
     const k=g.createRadialGradient(48,48,2,48,48,47);
     k.addColorStop(0,'#090307cf');k.addColorStop(.41,'#0c040665');k.addColorStop(1,'#16070100');
     g.fillStyle=k;g.fillRect(0,0,96,96)
   });
   function pool(x,z,w,d){
     const pad=card(root,shade,x,.012,z,w,d);
     pad.rotation.x=-PI/2;pad.material.depthWrite=false;
     return pad
   }
   pool(hx,hz,1.94,3.42).rotation.z=-heading;
   const heels=[pool(0,0,1.26,.83),pool(0,0,1.26,.83)];
   exit=()=>{
     H.off();
     for(const [i,o] of hands.entries()){
       [o.userData.storyHold,o.userData.storyGrip,o.userData.storyFoot]=old[i]
     }
     pillion.load(false,false);horse.g.rotation.x=0
   };
   let last=m.z;
   function shunzi(t,dt,x,y,z,a,move=0,duck=0){
     place(foot.g,x,y,z,a);
     foot.pose({time:t,dt:dt||.016,phase:m.pace%1,speed:move,look:0,lower:bow*.118,duck});
     heels[0].visible=y<.176;heels[0].position.set(x,.011,z)
   }
   function emperor(t,x,y,z,a,move=0,lean=.033){
     place(king.root,x,y,z,a);
     king.pose({time:t,move:move/2.27,down:lean,ride:false,look:-.12});
     heels[1].visible=y<.176;heels[1].position.set(x,.01,z)
   }
   function horseAtRest(t,dt,u,lower){
     place(horse.g,hx,0,hz,heading);
     horse.pose(dt||.016,0,t,{ride:false,rest:true,floor:()=>0});
     horse.neck.rotation.x=.101+.123*lower+.019*sin(2.21*t);
     horse.neck.rotation.y=.156*u;
     horse.neck2.rotation.x=.067*lower;
     horse.head.rotation.y=.209*u+.039*sin(1.96*t);
     horse.head.rotation.x=.112-.16*lower+.028*sin(2.53*t)
   }
   function alight(m,t,dt,narrow){
     const u=m.ground,one=smooth(f(u,.032,.376)),two=smooth(f(u,.468,.806));
     const brace=smooth(f(u,.337,.517)),walk=smooth(f(u,.79,1));
     pair(t,dt,hx,0,hz,heading-PI,0,{side:.084,clasp:1,duck:.278-.152*one});
     horse.head.rotation.x+=.13+.036*sin(t*2.37);
     if(!m.silent){
       view(m,[2.19+.46*narrow,1.759,-10.57+1.114*narrow],[-.436,1.65,-11.354],53+7*narrow,.134);
       return
     }
     // First his boots, then the weight of the other man. Cut across
     // the stirrup at the changeover so their feet never land together.
     descent=u;
     if(one>0){
       rider.g.visible=false;
       const slide=smooth(f(u,.033,.227)),drop=smooth(f(u,.13,.342));
       const x=hx+.915*slide+.151*two-.329*walk,z=hz+.096+.257*one+.695*walk;
       local(.144+.146*two,1.594-.312*two,hz+.05+.83*walk,joint);
       contact[0]=brace*(1-walk);
       shunzi(t,dt,x,(horse.saddleY-.98)*(1-drop)-.057*sin(PI*drop),z,-1.96*slide+.508*walk,0,.185+.369*sin(PI*one));
       if(two>0){
         const across=smooth(f(u,.449,.696)),land=smooth(f(u,.503,.788));
         pillion.load(false,false);pillion.respond(null);
         contact[1]=1-walk;
         const weight=sin(land*PI);
         emperor(t,hx+.938*across+.475*walk,(horse.saddleY-.899)*(1-land)-.057*weight,
           hz-.401+.101*two+.815*walk,.298*across-.553*walk,walk*(1-walk),.127+.086*weight)
         if(crown)crown.rotation.x+=.201*(1-walk)
       }
     }
     if(u<.429)view(m,[1.71+.241*narrow,.472,hz-.638],[.233,.488-.071*one+.111*narrow,hz+.218],44-6*narrow,.058);
     else view(m,[2.188+.46*narrow,1.89,hz+.887],[.24,1.878-.574*two,hz+.127],45+9*narrow,.063)
   }
   function farewell(m,t,dt,narrow){
     const u=m.progress,offer=smooth(f(u,0,.26)),away=smooth(f(u,.773,1)),press=offer-away;
     const sweep=smooth(f(u,.15,.728));
     horseAtRest(t,dt,.67+.33*press,.43+.57*sweep);
     // Follow the real cheek and its moving headstall in head space.
     const head=horse.head;
     root.worldToLocal(head.localToWorld(at.set(.156-.023*sweep,-.119-.171*sweep,.206+.138*sweep)));
     touch.arm.visible=true;
     finger.set(-.494,.317,.816).normalize();
     touch.arm.position.copy(at).addScaledVector(finger,-.094);
     touch.arm.position.x+=.19*(1-press);touch.arm.position.y-=.232*(1-press);
     touch.arm.quaternion.setFromUnitVectors(down,finger);touch.arm.rotateY(-.11);
     touch.grip(.146+.153*sweep,false,.329);
     root.worldToLocal(head.localToWorld(at.set(.044,-.194-.126*sweep,.231)));
     view(m,[at.x+1.079+.134*narrow,at.y+.151,at.z+.226+.22*narrow],
       [at.x,at.y+.028+.048*sweep,at.z-.021],46+8*narrow,.097)
   }
   function support(m,t,dt,speed,narrow){
     const z=m.z,kneel=m.phase==='kneel',u=m.progress;
     const offered=kneel?smooth(f(m.offer,.117,.86)):0;
     const dropped=kneel?smooth(f(m.age,.002,.588)):0;
     const rise=kneel?smooth(u):0;
     bow=smooth(m.stumble);prop=.505*bow;
     const turn=dropped*(1-rise);
     contact[0]=kneel?1-dropped+smooth(f(u,.005,.239)):1;
     contact[1]=kneel?1-dropped+offered:1;
     const pull=sin(PI*rise);
     const reached=m.phase==='guide'?smooth(f(z,-10.4,-9.57)):1;
     const both=1-reached;
     const sx=-.324-.127*turn+.636*both,kx=.366+.083*turn+.553*both;
     const x=(sx+kx)*.5-.036*turn;
     local(x,1.104+.033*sin(m.pace*6.9)-.188*bow+.139*pull,z+.339-.139*turn,joint);
     shunzi(t,dt,sx,-prop,z,.049+.696*turn,speed,.092+.44*bow);
     emperor(t,kx,0,z+.064+.251*turn-.069*pull,-.105-.784*turn,speed,.032+.036*turn+.047*pull);
     if(crown){crown.rotation.x+=.49*turn;crown.rotation.y-=.21*turn}
     foot.head.rotation.y+=.147*turn;
     foot.head.rotation.x+=.245*bow-.34*offered*(1-rise);
     if(kneel){
       const a=smooth(f(m.age,.667,1.548))*(1-smooth(f(u,.57,1)));
       view(m,[-.103-.423*a,1.389-.42*bow+.032*a,z+2.396+.67*narrow-.772*a],
         [.011+.145*a,1.01+.043*rise+.261*a,z+.063],51+8*narrow-6*a,.074,-.029*bow)
     }else if(z<-7.42){
       const r=smooth(f(z,-10.4,-7.42));
       view(m,[1.93+.26*narrow-.251*r,1.273,z+2.17+.33*narrow],[.16+.14*both,1.167,z+.181],48+3*narrow,.152)
     }else{
       const passage=smooth(f(z,-4.74,-1.24));
       view(m,[-.063,1.44+.026*sin(m.pace*6.98),z-2.469-.486*narrow-.324*passage],[.03,1.07,z+.692],54+5*narrow,.221)
     }
   }
   return (m,t,p,dt)=>{
     const a=m.phase,z=m.z,narrow=1-f(cam.aspect,.46,.93);
     const speed=dt?max(0,(z-last)/dt):0;last=z;
     H.light(t);
     warm.position.set(.61,2.28,min(-2.1,z));warm.intensity=6.62*(1-.35*m.close);
     contact.fill(0);
     rider.g.visible=foot.g.visible=king.root.visible=touch.arm.visible=false;
     for(const h of heels)h.visible=false;
     close(m,narrow);
     if(!m.silent||a==='alight'){
       if(m.mounted)alight(m,t,dt,narrow);
       else{
         pillion.load(false,false);pillion.respond(null);
         horseAtRest(t,dt,.67,.41);
         shunzi(t,dt,.319,0,-10.56,-1.14);
         emperor(t,.874,0,-11.021,-.813);
         view(m,[1.91+.42*narrow,1.532,-8.158+.211*narrow],[.016,1.359,-10.964],46+6*narrow,.218)
       }
       return
     }
     pillion.load(false,false);pillion.respond(null);
     if(a==='muzzle'){farewell(m,t,dt,narrow);return}
     horseAtRest(t,dt,.223+.267*sin(.836*t),.83+.112*sin(.958*t));
     if(a==='guide'||a==='lift'||a==='kneel')support(m,t,dt,speed,narrow)
   }
 }
 function teacup(){
   const court={...task,obj:'royal'};
   // Keep the cropped table out of the garden's midday shadow map.
   // The near light silhouettes the steam on the lacquer.
   isolate(false);
   const room=study,table=group('御案 · 昨日的湿帖',0,.81,.33);
   const backWall=canvas(512,256,(g,w,h)=>{
     const grad=g.createLinearGradient(0,0,0,h);
     grad.addColorStop(0,'#523022');grad.addColorStop(.48,'#341d18');grad.addColorStop(1,'#1d110e');
     g.fillStyle=grad;g.fillRect(0,0,w,h);g.shadowColor='#1e0602';g.shadowBlur=11;
     for(let j=0;j<5;j++){
       g.fillStyle=j%2?'#2c1612':'#612a1b';g.fillRect(j*128-13,0,26,h);
       g.strokeStyle='#945b2d85';g.lineWidth=2;g.strokeRect(j*128+24,13,80,142)
     }
     g.fillStyle='#421b10';g.fillRect(0,153,w,11)
   });
   room.background.setHex(0x241614);
   const bg=mesh(table,new T.PlaneGeometry(4,2.67),use(new T.MeshBasicMaterial({map:backWall})),0,-.273,-.99);
   bg.castShadow=false;
   const wood=canvas(1024,512,(g,w,h)=>{
     const color=g.createLinearGradient(w*.1,0,w*.747,h);
     color.addColorStop(0,'#351616');color.addColorStop(.43,'#63291e');color.addColorStop(.9,'#3c1714');
     g.fillStyle=color;g.fillRect(0,0,w,h);
     for(let j=0;j<512;j++){
       g.strokeStyle=j%7?'#ff874810':'#27120544';
       g.beginPath();g.moveTo(0,j);
       for(let x=0;x<=w;x+=32)g.lineTo(x,j+4*sin(.012*x+.095*j)+.77*sin(.016*x+j*54));
       g.stroke()
     }
     for(const d of [9,16,38]){
       g.strokeStyle=d===38?'#b38953':'#7f5231';g.lineWidth=d===16?3:1.41;g.strokeRect(d,d,w-2*d,h-2*d)
     }
   });
   const top=use(new T.MeshStandardMaterial({map:wood,roughness:.53}));
   box(table,top,0,-.055,0,1.48,.112,.95);
   const note=canvas(800,500,wetOrder);
   const letter=mesh(table,new T.PlaneGeometry(.426,.263),use(new T.MeshBasicMaterial({map:note})),.014,.002,.032);
   letter.rotation.set(-PI/2,0,.032);
   const {set:cup,lid,fog}=palacePorcelain(T,use).covered(table,.091);
   const shade=canvas(192,192,(g,w,h)=>{
     const fall=g.createRadialGradient(96,96,0,96,96,96);
     fall.addColorStop(0,'#160903fd');fall.addColorStop(.41,'#1e0e09ef');
     fall.addColorStop(.65,'#1b0b05ad');fall.addColorStop(1,'#230b0600');
     g.fillStyle=fall;g.fillRect(0,0,w,h)
   });
   const drop=card(table,shade,0,.0026,0,.322,.311);drop.rotation.x=-PI/2;
   const fingers=hand(table,false),inside=V(),back=V(),thumb=V(),basis=new T.Matrix4(),axis=V(0,1,0);
   // Keep the two longest fingertips on the flared wall, little finger
   // on the saucer. The tilt also lets the thumb clear the tilted lid.
   const pinch=new T.Quaternion().setFromEuler(new T.Euler(-.274,0,-.369,'ZXY'));
   fingers.palm.material.color.setHex(0xb7896c);
   rod(fingers.arm,0x1b3839,0,.283,0,.085,.214,.064,32);
   let returnHall,end;
   function recall(){
     if(!returnHall)return;
     throne.court(null);throne.update(task,false,0,0,task);king.root.visible=false;
     returnHall();study=room;returnHall=null
   }
   exit=recall;
   return (m,t,p)=>{
     root.visible=m.phase!=='sting';
     if(!root.visible){
       const u=f(m.age,0,2.46);
       returnHall??=borrowHall();
       throne.update(court,false,t,0,p);throne.court(u);king.root.visible=true;
       throne.view(cam,u,'court');
       const hit=max(0,m.age-1.254);
       if(cast.options?.bob!==0)cam.rotateZ(.055*sin(hit*31)*Math.exp(-hit*10));
       return
     }
     recall();
     if(m.done)end??=t;
     const out=m.done?smooth(f(t-end,.097,.693)):0;
     const reach=m.phase==='reach'?smooth(f(m.touch,0,.857)):m.done?1-out:1;
     const draw=m.done?1:m.phase==='paper'?m.progress:0,lift=smooth(f(draw,.041,.949));
     const up=sin(PI*lift),away=1-reach;
     cup.position.set(-.003+lift*.285,.003+.0014*up,.032+.009*up);
     lid.rotation.z=-.145+.022*up+.014*sin((m.touch-.89)*52)*sin(f(m.touch,.86,.999)*PI);
     fog(t,.75*up);
     drop.position.set(cup.position.x+.01*up,.0026,cup.position.z-.014);
     drop.material.opacity=.78-.089*up;
     // Turn the hand about the centre of the saucer. Twisting about
     // the wrist instead put one finger through the tea at half travel.
     const turn=-.404+.183*lift;
     fingers.arm.position.set(.177+away*.109,.076+.072*away,.141+.318*away);
     fingers.arm.position.applyAxisAngle(axis,turn).add(cup.position);
     back.set(.337,.132+.143*away,.948).normalize();
     inside.set(-1,-.176,0);thumb.crossVectors(inside,back).normalize();inside.crossVectors(back,thumb);
     fingers.arm.quaternion.setFromRotationMatrix(basis.makeBasis(inside,back,thumb));
     fingers.arm.quaternion.premultiply(pinch);
     fingers.arm.rotateOnWorldAxis(axis,turn);
     fingers.grip(.21-.137*reach,false,.64);
     const narrow=f(1-cam.aspect,0,.59);
     view(m,[.031,1.24+.109*lift+.055*narrow,.827-.117*lift+.066*narrow],[.021+.011*lift,.893-.058*lift,.359],44+8*narrow-6*lift,.13)
   }
 }
 // In these close views the surface carries the clue. Use the same
 // water for a reflected flame and a pressure wave, with their actual times.
 function nearWater(place,viewer,flames){
   const bridge=place==='bridge',bank=place==='bank',willow=place==='willow',reeds=place==='reeds';
   const time={value:0},one={value:V(0,0,50)},two={value:V(0,0,50)};
   const mat=use(new T.ShaderMaterial({transparent:reeds,depthWrite:!reeds,uniforms:bridge||bank||willow||reeds?{time,one,two}:{time,one,two,viewer,flames},toneMapped:false,
     defines:{ON_BRIDGE:bridge?1:0,ON_BANK:bank?1:0,ON_WILLOW:willow?1:0,ON_REEDS:reeds?1:0},
     vertexShader:`
       varying vec2 lake;
       void main(){lake=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
     `,
     fragmentShader:`
       varying vec2 lake;
       uniform float time;
       uniform vec3 one,two;
       #if !ON_BRIDGE && !ON_BANK && !ON_WILLOW && !ON_REEDS
         uniform vec3 viewer,flames[3];
       #endif
       float wake(vec3 beat,float chop){
         float age=beat.z;
         float d=length(lake-beat.xy)+.021*chop;
         float front=d-1.45*age;
         float lines=1.-smoothstep(.019,.047,min(abs(front),min(abs(front+.20),abs(front+.39))));
         float inner=(1.-smoothstep(.0,.32,d))*(1.-smoothstep(.0,.21,age));
         return (lines+inner)*(1.-smoothstep(.28,1.09,age));
       }
       void main(){
         float x=lake.x,z=lake.y;
         float wash=sin(z*16.+x*3.+time*1.5)+.47*sin(z*8.-x*2.-time*.74);
         float wave=sin(z*61.+time*2.+1.2*wash+.71*sin(x*6.+z*3.))+.59*sin(z*36.+x*7.1-.71*time);
         float a=x+.078*wash+.055*wave;
         float sheen=smoothstep(1.62,2.53,wash*.76+wave);
         vec3 col=mix(vec3(.060,.116,.146),vec3(.235,.353,.4),.525+.074*wave-.066*wash);
         #if ON_WILLOW
           // Looking down at the last twilight. The far bank, willow
           // branches and the reflection of the actual tag break together.
           float d=length(lake-one.xy)+.005*wave;
           float age=one.z;
           float front=d-.63*age;
           float rings=sin(72.*front+.43*wave)*smoothstep(-.32,-.072,front)*(1.-smoothstep(.0,.05,front));
           rings*=(1.-smoothstep(.07,1.89,age));
           float froth=(1.-smoothstep(.018,.136,d))*(1.-smoothstep(.01,.48,age));
           float r=.035*wave+.046*rings+.047*wash;
           float xw=x+r,zw=z+.36*r;
           float sun=1.-smoothstep(.07,.92,abs(xw+.22+.16*wash));
           float afterglow=1.-smoothstep(-2.86,-.21,zw);
           col=mix(vec3(.066,.122,.155),vec3(.295,.254,.29),afterglow);
           col+=sun*(vec3(.169,.086,.041)*(.51+.24*wave)+sheen*vec3(.427,.306,.227));
           float leaves=.5+.29*sin(6.3*xw+4.3*zw)+.21*sin(11.3*xw-7.3*zw);
           float side=smoothstep(.34,.9,abs(xw));
           float twig=abs(sin(xw*18.+zw*1.4+leaves));
           float tips=step(twig,.18+.13*leaves)*smoothstep(-1.65,.29,zw+leaves);
           col=mix(col,vec3(.035,.076,.069)+leaves*.033,side*(.36+.46*tips+.11*wash));
           vec2 stamp=abs(vec2(x+.31*r,z+.45*r)-two.xy);
           float pass=(1.-smoothstep(.011,.051,stamp.x))*(1.-smoothstep(.019,.095,stamp.y));
           col=mix(col,vec3(.92,.611,.362),pass*two.z);
           col+=vec3(.61,.53,.41)*(.67*froth+max(.0,rings)*(.53+.17*wave));
           col*=1.+min(.0,rings)*.51;
         #elif ON_REEDS
           // The lamp and the eye are both in deck coordinates. Intersect
           // the ray from the virtual image with the lake. Small ripples
           // split the light, so it follows the hand as the pole lowers.
           vec2 toEye=two.xz-one.xz;
           vec2 along=toEye/max(.001,length(toEye));
           vec2 p=lake-one.xz-toEye*(one.y-.032)/max(.01,two.y+one.y-.064);
           float dx=dot(p,vec2(along.y,-along.x))+.046*wave+.036*wash;
           float dz=dot(p,along)+.102*wave+.049*wash;
           float gold=1.-smoothstep(.015,.235,abs(dx));
           float edge=1.-smoothstep(.026,.27,abs(dz));
           float glitter=.09+.91*smoothstep(.18,1.68,wash+wave);
           float tip=1.-smoothstep(.04,1.06,length(vec2(dx,dz*.75)));
           float band=smoothstep(.14,.76,abs(sin(a*1.19)));
           float shade=.56+.44*smoothstep(.29,1.62,abs(z-1.5+.12*wave));
           col=mix(vec3(.063,.091,.105),vec3(.173,.247,.298),
              .48+.18*band+.089*wave+.061*wash);
           col=(col+(.045+.035*band)*sheen)*shade;
           col+=vec3(1.,.61,.24)*(tip*.195+gold*glitter*(.31+.58*edge)+gold*edge*.24);
         #elif ON_BANK
           float shore=-z-5.51+.022*wash+.008*wave+.104*sin(x*4.);
           if(shore<0.)discard;
           float willow=.42+.58*sin(5.*a+.9*wave+.42*wash);
           float light=smoothstep(-.7,.52,willow+.18*wave)*smoothstep(.0,.66,shore);
           col=mix(vec3(.20,.282,.27),vec3(.34,.48,.52),light);
           col+=vec3(.22,.18,.14)*smoothstep(.65,1.8,shore);
           col+=vec3(.40,.31,.23)*sheen+.27*wake(one,wave);
           col+=vec3(.46,.35,.23)*(1.-smoothstep(.001,.019,shore));
         #elif ON_BRIDGE
           if(z< -7.37)discard;
           float moon=1.-smoothstep(.81,2.72,abs(a+.68*wave-4.8));
           float shadows=.44+.56*smoothstep(1.33,2.8,abs(a));
           float dusk=1.-smoothstep(1.8,4.7,abs(a+.43*wave));
           col=mix(col,vec3(.48,.283,.265),dusk*.65);
           col+=moon*(vec3(.063,.078,.088)+vec3(.37,.391,.42)*sheen);
           float keel=smoothstep(2.93,3.22,a)*smoothstep(-7.02,-6.55,-a);
           float stem=.5+.5*sin(51.*a+wave+wash);
           float boat=1.-smoothstep(-5.3,-3.42,z-.18*wave);
           float reed=1.-smoothstep(-4.73,-3.55+stem*1.22,z);
           col=mix(col,vec3(.085,.091,.081),keel*max(boat,reed*stem)*.84);
           col*=shadows*(.66+.34*smoothstep(-7.4,-3.83-.52*wave,z));
           col+=vec3(.83,.63,.32)*wake(one,wave);
           col+=vec3(.64,.86,1.)*wake(two,wave);
         #else
           float shadow=abs(sin(a*1.23));
           col*=.62+.19*shadow;
           col+=vec3(.16,.19,.16)*sheen*shadow;
           col*=.32+.68*smoothstep(-.32,2.3,z+.12*wave);
           // Reflect each flame in the water plane; two are decoys
           // whose light slips sideways as the viewer changes banks.
           for(int j=0;j<3;j++){
             vec3 lamp=flames[j];
             float q=(z-.12)/(viewer.z-.12);
             float slope=j==2?0.:viewer.x*.88;
             float dx=x-mix(lamp.x+slope,viewer.x,q)+.045*wave+.026*wash;
             float dy=lamp.y-.056-(viewer.y-.056)*q/max(.01,1.-q)+.074*wave;
             float halo=1.-smoothstep(.046,.31,abs(dx));
             float rim=1.-smoothstep(.058,.125,abs(dx));
             float core=1.-smoothstep(.22,.408,abs(dy));
             float path=smoothstep(-1.55,.42,dy);
             float shimmer=.26+.56*smoothstep(-.78,1.45,wave);
             vec3 flame=vec3(1.,.635,.225);
             vec3 streak=flame*core*rim*(.86+.13*wave)+vec3(.22,.25,.24)*core*rim*sheen;
             streak+=flame*(halo*shimmer+sheen*rim*.44)*path*.74;
             streak+=flame*.14*(1.-smoothstep(.02,.63,abs(dx)))*path;
             col+=lamp.z*streak;
           }
           col+=vec3(.61,.74,.75)*(wake(one,wave)+wake(two,wave));
         #endif
         #if ON_WILLOW
           // Rendered directly in the isolated close view.
           gl_FragColor=vec4(col,1.);
         #elif ON_REEDS
           float blend=1.-smoothstep(4.82,10.8,length(lake-vec2(0.,1.8))+.13*wash);
           // This view is rendered to the screen. Keep the dusk reflected
           // between the bright streaks, even on a dim phone display.
           vec3 ink=max(vec3(0.),col);
           gl_FragColor=vec4(mix(ink,pow(ink,vec3(2.14)),.31),blend);
         #else
           gl_FragColor=vec4(pow(max(vec3(0.),col),vec3(2.14)),1.);
         #endif
       
       }`
   }));
   const water=new T.PlaneGeometry(reeds?23:34,reeds?24:28,1,willow?14:1).rotateX(-PI/2);
   if(willow){
     // At the widest portrait angle the top ray can graze the horizon.
     // Continue the reflection into the distance beyond the last leaf.
     const pos=water.attributes.position;
     for(let i=0;i<pos.count;i++)pos.setY(i,.49*max(0,-pos.getZ(i)-4))
   }
   const surface=mesh(root,water,mat,0,reeds?.032:bank?.016:.056,0);
   if(reeds)surface.renderOrder=-2;
   surface.receiveShadow=surface.castShadow=false;
   return (t,x1,z1,t1,x2,z2,t2)=>{
     time.value=t%1000;one.value.set(x1,z1,t1);two.value.set(x2,z2,t2)
   }
 }
 // Merge static clusters so that leaves do not cost a draw call apiece.
 function fringe(parent,build){
   const material=use(new T.MeshBasicMaterial({vertexColors:true}));
   const foliage=makeGardenModeler(T,material)(parent,build);
   use(foliage.geometry);return foliage
 }
 function channel(){
   const patch=mesh(root,new T.PlaneGeometry(21,17),use(new T.MeshStandardMaterial({color:0x354e50,roughness:.39})),0,.056,-.7);
   patch.rotation.x=-PI/2;
   const bars=group('水面');
   for(let i=0;i<55;i++)oval(bars,i%2?0x637772:0x485d5b,9*cos(i*8),.068,-6+12*((i*11.97)%1),.66+.19*cos(i),.005,.026);
   return bars
 }
 // A shallow reach at the landing. Cast the reflected sight line back
 // to each moving hull. A single sheet avoids a second garden render.
 function landingWater(ships){
   const viewer={value:V()},time={value:0},keels={value:ships.map(()=>V())},splash={value:V(0,0,8)};
   const mat=use(new T.ShaderMaterial({
     uniforms:{time,viewer,keels,splash},toneMapped:false,
     vertexShader:`
       varying vec2 reach;
       void main(){
         reach=position.xz;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }
     `,
     transparent:true,
     fragmentShader:`
       varying vec2 reach;
       uniform vec3 viewer,keels[2],splash;
       uniform float time;
       void main(){
         float x=reach.x,z=reach.y;
         float wind=sin(z*4.-time+x*6.)+.64*sin(x*8.51+z*6.1+time*.7);
         float lap=sin(z*8.4+time*1.5+x*1.8+wind)+.52*sin(z*16.-time*2.3-x*4.+wind);
         float ripple=sin(z*49.+time*3.+x*4.+lap*2.+wind)+.55*sin(z*37.-time*2.-x*12.+wind);
         float chop=sin(x*28.+.46*wind+time*.8+z*61.)*sin(z*48.+x*11.-time);
         float wash=.065*lap+.038*ripple;
         float sky=smoothstep(-.58,1.16,sin(x*1.72+wash*3.)+.28*lap+.13*chop);
         vec3 col=mix(vec3(.166,.292,.275),vec3(.516,.446,.427),sky*.5);
         col=mix(col,vec3(.59,.48,.405),.16*smoothstep(-.13,1.62,lap+ripple+chop));
         for(int i=0;i<2;i++){
           vec3 hull=keels[i];
           float k=hull.z;
           vec2 along=i==0?vec2(.992,.130):vec2(.982,-.189);
           vec2 outwards=vec2(-along.y,along.x);
           vec2 p=reach-hull.xy;
           vec2 ray=reach-viewer.xz;
           float run=dot(p,along)/k;
           float side=dot(p,outwards)/k;
           float beam=1.02-.064*run*run;
           float line=side-beam+wash*.56;
           float t=(line+.18)*k/max(.01,-dot(ray,outwards));
           float u=run+(dot(ray,along)*t+wash*1.6)/k;
           float v=t*(viewer.y-.056)/k+wash*2.;
           float wood=1.-smoothstep(.57,.68,v+.035*u*u);
           float canopy=smoothstep(1.69,1.87,v)*(1.-smoothstep(2.1,2.54,v));
           float rail=step(.39,cos(4.35*u+.17));
           float wall=1.-smoothstep(1.29,1.54,abs(u));
           vec3 tint=mix(vec3(.47,.282,.133),vec3(.095,.135,.152),canopy);
           col=mix(col,tint,.42*wall*max(rail,canopy)*(1.-smoothstep(2.1,2.57,v))*step(.0,side));
           float nearHull=1.-smoothstep(3.31,3.72,abs(run));
           col=mix(col,vec3(.157,.113,.103)+.036*(ripple+chop),wood*nearHull*step(.0,side)*.68);
           col*=1.-nearHull*.33*(1.-smoothstep(.05,.52,abs(line)));
           float seam=abs(line-.014-.04*sin(6.*run+time*2.));
           col+=vec3(.51,.375,.232)*nearHull*(1.-smoothstep(.0,.047,seam))*(.63+.28*lap);
         }
         float ring=length(reach-splash.xy)+wash*.26-splash.z*1.4;
         float white=1.-smoothstep(.02,.062,min(abs(ring),abs(ring+.19)));
         col+=vec3(.47,.48,.43)*(.72+.27*lap)*white*(1.-smoothstep(.09,.93,splash.z));
         col+=vec3(.51,.48,.46)*smoothstep(1.63,2.52,ripple+.76*lap+chop);
         float edge=1.-smoothstep(1.8,6.8,-z+wash*1.5);
         edge*=1.-smoothstep(5.95,8.2,abs(x)+wash*1.2);
         gl_FragColor=vec4(pow(max(vec3(0.),col),vec3(2.14)),edge);
       }`
   }));
   const water=mesh(root,new T.PlaneGeometry(21,17).rotateX(-PI/2),mat,0,.056,0);
   water.castShadow=water.receiveShadow=false;
   return (t,age,blade)=>{
     time.value=t%1000;root.worldToLocal(viewer.value.copy(cam.position));
     for(const [i,g] of ships.entries())keels.value[i].set(g.position.x,g.position.z,g.scale.x);
     if(age<.07)splash.value.set(blade.x,blade.z,age);
     else splash.value.z=age
   }
 }
 function draft(){
   // The gunwale must clear the low stone balustrade at the old landing.
   root.position.y+=.77;root.updateMatrixWorld(true);
   const ships=[iz(T,{seed:117,level:2}),iz(T,{seed:118,level:1})];
   const water=landingWater(ships);
   const man=guest(55,{role:'boatman',job:'row'});ships[1].add(man.g);
   man.g.position.set(...ships[1].userData.deck.boatman);
   for(let i=0;i<2;i++){
     const g=ships[i];root.add(g);
     g.rotation.y=PI*.5+(i?.19:-.13);
     g.position.set(i?3.59:-2.43,.12,i?.83:-.58);
     g.scale.setScalar(i?.57:.93)
   }
   const g=ships[0];
   for(const x of [-1,1]){
     rod(g,0xb68a38,x*.87,1.06,0,.029,1.71);
     box(g,0xc59129,x*.87,1.66,.227,.018,.353,.467)
   }
   // Pull the rope only if the bell was not rung from the road.
   const bell=group('靠岸钟',-1.49,1.86,4.11),shell=group('钟身',0,0,0,bell);
   const bronze=use(new T.MeshStandardMaterial({color:0xa67739,roughness:.38,metalness:.18}));
   box(bell,0x563421,-.52,.122,0,1.45,.084,.088);
   box(bell,0x53301e,-.744,-.71,0,.114,1.72,.12);
   rod(shell,bronze,0,.013,0,.052,.185);
   rod(shell,bronze,0,-.222,0,.143,.318,.227,34);
   for(const [y,w] of [[-.081,.156],[-.137,.169],[-.305,.215],[-.36,.228],[-.394,.246]])
     rod(shell,y===-.36?0x472e18:bronze,0,y,0,w,.029,w+.006,34);
   for(let j=0;j<16;j++)oval(shell,bronze,sin(j*PI/8)*.188,-.228,cos(j*PI/8)*.188,.016);
   rod(shell,0x432b1a,0,-.417,0,.05,.125);
   const cord=group('响绳',0,-.45,0,shell);
   rod(cord,0x9b7545,0,-.28,0,.013,.61);
   rod(cord,0x88281e,0,-.462,0,.029,.12);
   oval(cord,bronze,0,-.523,0,.043);
   const palm=hand(cord,true);
   const gripDir=V();
   rod(palm.arm,0x2d3939,0,.572,0,.133,.806,.067);
   const pole=man.gear,up=V(0,1,0),axis=V(),blade=V();
   const body=man.g.userData.pillion={twist:0,lean:0,lower:0,bank:0};
   // The rower's blade and both wrists share one moving shaft. The
   // blade end is local -Y. Turn it up behind him, clear of the awning.
   let crouch=0,lift=0;
   pole.pose=t=>{
     const beat=sin(t*1.74),turn=lerp(.31*beat,2.36,lift);
     axis.set(.36-.16*lift,cos(turn),sin(turn)).normalize();
     const o=pole.group;
     o.position.set(-.31+.089*lift,1.13+.115*cos(t*1.74)*(1-lift)+.14*lift-.198*crouch,.29+.142*beat*(1-lift));
     o.quaternion.setFromUnitVectors(up,axis);o.rotateY(1.28*lift)
   };
   pole.hand=(s,p)=>{
     p.copy(pole.group.position).addScaledVector(axis,s>0?-.221:.1);
     p.x+=s*.07;p.z-=.054
   };
   return (m,t,p,dt)=>{
     const answer=m.phase==='landing',land=answer?smooth(m.age/2.38):0;
     const pull=m.phase==='bell'?smooth(m.progress):0;
     const age=m.time-m.report;
     crouch=smooth((age-.082)/.26)*(1-smooth((age-.73)/.48))*(1-land);
     lift=answer?smooth((m.age-.28)/.96):0;
     bell.visible=m.phase==='bell';
     shell.rotation.z=.029*sin(2*t)+pull*.173;
     cord.rotation.x=-pull*.29;
     palm.arm.position.set(-.052,-.309-pull*.155,.072);
     palm.arm.quaternion.setFromUnitVectors(up,gripDir.set(-.58,-.64,.76).normalize());
     palm.arm.rotateY(1.13);
     palm.grip(.25+.72*smooth(m.progress*3));
     ships[1].position.z=.83+land*.81;
     for(let j=0;j<2;j++){
       ships[j].rotation.z=.016*sin(t*1.72+j)+(j?.038+.066*crouch:0);
       ships[j].position.y=.101+.016*cos(t*1.8+j)
     }
     body.lean=.63*crouch-.1*lift;body.lower=.27*crouch-.19*lift;
     body.twist=.24*lift;body.bank=-.074*crouch;
     man.pose({time:t,dt,phase:0,speed:0,look:.18+.53*lift});
     const narrow=1-f(cam.aspect,.46,1.14);
     const focus=m.phase==='people'?1:m.phase==='hull'?smooth(m.progress):0;
     const x=m.select?3.59-.65*narrow:-2.38;
     if(answer){
       // Look at the reply even when the last boat counted was empty.
       const z=ships[1].position.z;
       view(m,[.87,1.42,z+3.42+1.72*narrow],[2.47-.22*narrow,.79+.47*lift,z+.51],45+4*narrow,.18)
     }else if(m.phase==='bell'){
       view(m,[-1.565,1.58,5.65+1.18*narrow],[.74-.39*narrow,.98,1.07],62,.16)
     }else view(m,[x,1.94+.12*narrow,5.13+1.37*narrow],[x,.765,m.select?.52:-.59],58-15*focus+4*narrow,.44);
     blade.set(0,-1.89,0);root.worldToLocal(pole.group.localToWorld(blade));
     water(t,answer&&m.age>.37?m.age-.37:age,blade)
   }
 }
 // The prints are depressions in one continuous bank. Near the end
 // the real steps cut through the previous close-up. Keep the garden
 // intact and render this insert in the same way as the hand at the lake.
 function cane(state){
   isolate(false);
   const paths=group('泥上的脚窝'),w=640,h=1280,scale=160;
   const sink=new Float32Array(w*h),rise=new Float32Array(w*h);
   let seed=37;
   const grain=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
   // Coordinates on the sheet, from x=-2 to x=2 and z=-6.5 to z=1.5.
   // stamp returns a brush in the local frame of a single step.
   function stamp(x,z,yaw){
     const dx=cos(yaw),dz=sin(yaw);
     return (u,v,rx,rz,depth)=>{
       const cx=(2+x+u*dx-v*dz)*scale,cz=(6.5+z+u*dz+v*dx)*scale;
       const r=Math.ceil(max(rx,rz)*scale*1.3);
       for(let j=Math.floor(cz)-r;j<=cz+r;j++)for(let i=Math.floor(cx)-r;i<=cx+r;i++){
         const a=((i-cx)*dx+(j-cz)*dz)/(scale*rx),b=((j-cz)*dx-(i-cx)*dz)/(scale*rz);
         const d=a*a+b*b+.07*(grain()-.5),k=j*w+i;
         if(d>1.56)continue;
         sink[k]=max(sink[k],depth*smooth((1.05-d)*1.54));
         rise[k]=max(rise[k],max(0,1-Math.abs(d-1.06)*2.54)*.0045)
       }
     }
   }
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){
     const x=(j-1)*.71,z=.33-i*1.91,soft=j===state.marks[i];
     for(let n=0;n<4;n++){
       const side=n%2?1:-1;
       // At the crossing the bare steps turn to leave the line of boots.
       const neighbour=state.marks[n===0?i-1:i+1]??j;
       const drift=soft?neighbour-j:neighbour===j?state.marks[i]-j:0;
       const turn=drift*(n===0?-.24:n===3?.28:0);
       const press=stamp(x+side*(.089+grain()*.023)+.39*Math.abs(turn)*Math.sign(drift),
         z-n*.387+.047*(grain()-.5),side*(.1+.15*grain())+turn);
       if(soft){
         // More weight on the heel beside the staff. A narrow arch
         // separates it from the ball and five uneven toe impressions.
         press(side*.008,.087,.045,.053,.023);
         press(side*.033,.026,.024,.067,.009);
         press(0,-.033,.065,.059,.016);
         for(let toe=0;toe<5;toe++){
           const r=.0165-.0019*toe;
           press(side*(-.043+toe*.023),-.121+.0021*toe*toe,r,r+.005,.024-.0016*toe)
         }
       }else{
         press(0,.114,.06,.046,.017);
         press(side*.008,.015,.052,.064,.006);
         press(0,-.05,.076,.104,.016);
         for(const sign of [-1,1])for(let k=0;k<4;k++)
           press(sign*(k<3?.049:.037),k*.073-.109,.014,.015,.037)
       }
     }
     if(soft){
       const stick=stamp(x+.265,z-.413,.08);
       stick(0,0,.055,.06,.027);stick(0,0,.037,.041,.066)
     }
   }
   const relief=new Float32Array(w*h);
   const mud=canvas(w,h,(c,W,H)=>{
     const image=c.createImageData(W,H),data=image.data;
     for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
       const wash=sin(i*.052+j*.031+2*sin(j*.057))+cos(j*.037+i*.013)+.6*sin(.21*i-.22*j);
       const pressure=sink[k],rim=pressure<.001?rise[k]:0;
       const speck=grain()-.5;
       const margin=smooth((Math.abs(i-w/2)/scale-1.06)*2.7),damp=smooth((110-j+13*wash)/124);
       relief[k]=.003*wash+.0026*speck+rim-pressure+.035*margin*(.4+.54*wash)-.054*damp;
       const v=1+.065*wash+.39*speck-.16*margin-.38*damp-.31*smooth(pressure/.017)-.51*smooth((pressure-.017)/.018)+29*rim;
       data[k*4]=114*v;data[k*4+1]=95*v;data[k*4+2]=83*v+9*damp;data[k*4+3]=255
     }
     c.putImageData(image,0,0);
     // Straw and grit, caught between the ridges rather than on the sole.
     for(let i=0;i<1750;i++){
       const x=grain()*W,y=grain()*H;
       if(sink[Math.floor(y)*w+Math.floor(x)]>0)continue;
       const angle=grain()*PI,r=.24+grain()*1.4;
       c.fillStyle=i%3?'#3d33287c':'#c6b29a97';
       c.beginPath();c.ellipse(x,y,r,i%23?r*1.52:r*9,angle,0,2*PI);c.fill()
     }
   });
   // Fold the unmarked margins back over the bank. Stretching one
   // texel here left a straight seam on a phone or an ultra-wide screen.
   const field=new T.PlaneGeometry(10,10,320,320).rotateX(-PI/2);
   const {position:a,uv}=field.attributes;
   const fold=(u,b)=>u<b?u:b+.34*sin((u-b)/.34);
   for(let i=0;i<a.count;i++){
     const u=a.getX(i),v=a.getZ(i);
     const x=2+Math.sign(u)*fold(Math.abs(u),1.65),z=max(0,4+fold(v,3.65));
     uv.setXY(i,x/4,1-z/8);
     a.setY(i,relief[Math.round(x*scale)+Math.round(z*scale)*w]);
     if(Math.abs(u)>3.8)a.setX(i,u+Math.sign(u)*(Math.abs(u)-3.8)*3);
   }
   field.computeVertexNormals();
   const clay=use(new T.MeshStandardMaterial({map:mud,bumpMap:mud,bumpScale:.006,roughness:.76}));
   mesh(paths,field,clay,0,0,-2.5);
   const stone=use(new T.MeshStandardMaterial({vertexColors:true,roughness:.75}));
   const scatter=makeGardenModeler(T,stone)(paths,({add})=>{
     for(let i=0;i<127;i++){
       const side=i%2?1:-1,x=side*(1.12+grain()*.95),z=1-grain()*6.68;
       const r=.021+grain()**3*.131;
       add(new T.DodecahedronGeometry(r).scale(1,.48,1.55),i%3?0x534a3d:0x686456,x,-.005,z,.09,grain()*6);
       if(i%5===0)for(let n=0;n<8;n++)
         add(new T.ConeGeometry(.009,.213+.152*grain(),4),n%2?0x716835:0x999746,x,.057,z,grain()-.5,0,1.29*grain()-.65)
     }
     // The sudden gust left a few leaves at the edge of the water.
     for(let i=0;i<36;i++){
       const x=(i%2?1:-1)*(.48+grain()*1.15),z=1-grain()*6.66;
       if(state.marks.some((j,k)=>Math.abs(x-((j-1)*.71+.265))<.196&&Math.abs(z+.083+k*1.91)<.184))continue;
       const shape=new T.Shape();
       shape.moveTo(0,0);shape.bezierCurveTo(-.054,.046,-.019,.091,0,.12);
       shape.bezierCurveTo(.018,.093,.061,.044,0,0);
       add(new T.ShapeGeometry(shape,5),i%3?0x9e671e:0x9c4715,x,.013,z,-PI*.5,grain()*6)
     }
   });
   use(scatter.geometry);
   const edge=nearWater('bank');
   const candle=new T.PointLight(0xffd995,.77,1.32);root.add(candle);
   let aim=(state.select-1)*.71,focus=0,wakeAt;
   return (m,t,p,dt)=>{
     const follow=m.phase==='trail',travel=follow?smooth(m.progress):0;
     const z=.17-(m.chain-(follow?1-travel:0))*1.91+(m.chain===3?.23*travel:0);
     const narrow=1-f(cam.aspect,.52,1.17);
     aim=lerp(aim,(m.select-1)*.71,1-Math.exp(-19*dt));
     focus=lerp(focus,follow?0:smooth(m.progress),1-Math.exp(-15*dt));
     candle.position.set(aim+.084*cos(t*1.31),.47,z-.16);
     if(m.chain===3&&travel>.73)wakeAt??=t;
     edge(t,.21,-5.94,wakeAt==null?50:t-wakeAt,0,0,50);
     view(m,[aim*.82,1.14+.17*narrow+.1*sin(PI*travel),z+.54],[aim,0,z-.311],56-12*focus-7*narrow,.21)
   }
 }
 function paperLamp(parent,x,y,z,col=0xf9ae54){
   const body=group('灯笼',x,y,z,parent);
   oval(body,use(new T.MeshBasicMaterial({color:col})),0,0,0,.184,.263,.174);
   for(const s of [-1,1])rod(body,0x733c18,0,s*.226,0,.13,.063);
   line(body,0x473125,[[-.072,.26,0],[0,.41,0],[.072,.26,0]],.013);
   return body
 }
 function lantern(){
   const viewer={value:V()},flames={value:[V(),V(),V()]},water=nearWater('lantern',viewer,flames);
   const eaves=group('水廊'),deck=group('桥底');
   fringe(eaves,({box,post})=>{
     for(const y of [2.27,2.42])box(y>2.3?0x213430:0x59281d,0,y,0,9,.124,.32);
     box(0xb07331,0,2.328,.163,9,.013,.021);
     for(const s of [-1,1]){
       post(0x451b13,s*2.94,1.19,.078,.103,.122,2.38);
       for(const y of [.25,2.01,2.056])post(0xae763e,s*2.94,y,.078,.123,.123,.044);
       box(0x5a3229,s*2.7,1.99,.078,.10,.72,.11,s*-.83)
     }
   });
   const lights=[-1,0,1].map((s,j)=>{
     const pivot=group('提梁',s*1.61,2.25,.12);
     const lamp=paperLamp(pivot,0,-.73,0,0xffc66d);
     fringe(lamp,({box,post,add})=>{
       post(0x876234,0,.559,0,.012,.012,.35);
       for(let n=0;n<7;n++)add(new T.TorusGeometry(.181,.0055,5,28).scale(1,1.46,1),0x963e17,0,0,0,0,n*PI/7);
       for(const y of [-.222,.222])post(0xc48b45,0,y,0,.136,.136,.024);
       post(0xb04b1f,0,-.29,0,.02,.036,.075);
       for(let i=-4;i<=4;i++)box(j===2?0xfff3cc:0x9a3319,i*.011,-.457,.012*sin(i),.013,.28+.052*cos(i*4),.028,.041*i);
       post(0xcd8d34,0,-.328,0,.042,.039,.034)
     });
     const glow=lampAura(lamp,1.62);glow.material.opacity=.42;
     return {pivot,body:lamp.children[0]}
   });
   // The feet cross the split between two boards. Keep the small
   // highlights on the hobnails visible against the bright courtyard.
   fringe(deck,({box,post})=>{
     for(let i=0;i<7;i++){
       const z=1.734+i*.336+(i>=3?.595:0);
       box(i%2?0x37231b:0x3e281d,0,.96,z,7.2,.107,.326);
       for(let k=0;k<14;k++)box(k%3?0x301e17:0x472e1c,1.7*sin(k*22+i),.905,z+.154*cos(81*k+i),.21+1.44*(1+cos(37*k)),.004,.003+.008*(1+sin(k+i)));
     }
     for(let k=-8;k<=7;k++){
       box(k%2?0x452a1b:0x35221c,(k+.5)*.457-.093,.974,2.878,Math.abs(k+.5)>2?.44:.088,.08,.607)
     }
     for(const s of [-1,1]){
       post(0x271d16,s*1.39,.53,2.61,.099,.11,1.06);
       box(0x271b14,s*1.39,.836,2.84,.16,.17,2.21);
       box(0x432a1b,s*1.22,.614,2.61,.075,.62,.087,-s*.65);
       for(let n=0;n<33;n++){
         const length=.016+.041*(1+sin(n*1.87));
         box(n%2?0x744936:0x533726,1.19*sin(n*33),.933,2.874+s*(.30-length*.5),.014,.02,length)
       }
     }
   });
   const boots=Array.from({length:4},(_,i)=>{
     const leg=group('钉靴',0,0,0,deck);
     fringe(leg,({box,orb,post})=>{
       box(0x42291c,-.091,.029,0,.102,.049,.149);
       orb(0x191313,.038,.054,0,.201,.024,.091);
       orb(0x34231a,.046,.109,0,.192,.077,.089);
       post(0x251b19,-.065,.261,0,.112,.082,.42);
       post(0x634332,-.065,.406,0,.11,.11,.032);
       post(i<2?0x423835:0x383942,-.065,.75,0,.183,.107,.61);
       for(const s of [-1,1])for(let j=0;j<6;j++){
          const y=j<2?.005:.033,z=s*(j===5?.032:.055),x=-.117+.061*j;
          post(0x493727,x,y,z,.013,.014,.009);
          post(0xbf9869,x,y-.006,z,.008,.009,.007)
       }
     });
     return leg
   });
   const drip=oval(deck,use(new T.MeshBasicMaterial({color:0xffdaa0})),0,0,0,.009,.028,.01);
   return (m,t)=>{
     const under=m.phase==='under',breath=.074*m.duck;
     deck.visible=under;eaves.visible=!under;
     const eyeX=under?0:m.x,eyeY=under?.33-breath+.011*cos(t*3.3):1.67;
     const eyeZ=under?3.629:5.83+.59*(1-f(cam.aspect,.57,1.17));
     viewer.value.set(eyeX,eyeY,eyeZ);
     lights.forEach(({pivot,body},j)=>{
       pivot.visible=!under||j===2;
       const sway=.071*sin(t*2.23+j)+.016*sin(t*3.47);
       let intensity=1;
       if(!under&&m.faded===j&&m.last>m.age)intensity=.2+.8*smooth(f(m.age,m.last-.77,m.last));
       body.material.color.setHex(0xffc66d).multiplyScalar(intensity);
       const fall=under?smooth(f(m.age,0,.7)):0;
       const angle=lerp(sway,-1.62+.039*sin(3*t),fall);
       pivot.rotation.z=angle;
       pivot.position.y=lerp(2.25,.246+.016*sin(t*4.4),fall);
       flames.value[j].set(pivot.position.x+.73*sin(angle),pivot.position.y-.73*cos(angle),pivot.visible?intensity:0)
     });
     const age=m.time-m.drop;
     water(t,.14,2.895,age<.295?50:age-.295,-.18,3.42,under&&m.hiding?m.time-m.hiding:50);
     if(!under){
       const wide=f(cam.aspect,.46,.91);
       view(m,[eyeX,eyeY,eyeZ],[eyeX*lerp(.33,.81,wide),-.10,.15],58,.06+.11*wide);return
     }
     drip.visible=age<.295;
     drip.position.set(.14,.92-9.68*age*age,2.895);
     boots.forEach((o,i)=>{
       const beat=m.boots[i>>1]-(i%2);
       const step=Math.floor(beat*.5)*2,part=f(beat-step,1,2),lift=sin(PI*part);
       o.position.set((step+2*smooth(part)+i%2-3.5)*.457,1.018+.128*lift,2.79+(i%2?.081:-.081));
       o.rotation.z=lift*(part-.54)*1.54
     });
     view(m,[eyeX,eyeY,eyeZ],[0,.79,2.62],71,.35)
   }
 }
 function heel(m){
   const path=group('潮泥',0,.11,-2.21);
   box(path,0x79614a,0,-.05,0,4.4,.081,11.83);
   const rust=0xb04423;
   for(let i=0;i<2;i++){
     const [x,z]=m.targets[i];
     for(let n=-2;n<=2;n++){
       const right=n===(x>0?1:-1);
       const plate=group('左前掌',n*.779,0,3.78-z+(right?0:.28*sin(4*n+i)),path);
       plate.rotation.y=.337*n;
       const arc=[];
       for(let j=0;j<12;j++){
         const a=2.29*(j/5.5-1);
         arc.push([.138*sin(a),.021,-.168*cos(a)]);
         if(j%2===1&&(!right||j!==7))rod(plate,0xb8914e,.139*sin(a),.038,-.168*cos(a),.015,.024)
       }
       line(plate,right?rust:0x392c21,arc,.032)
     }
   }
   return (m,t,p,dt)=>{
     const x=m.x,z=1.57-m.z;
     horse.g.visible=m.phase==='prints'||!m.mounted;
     if(m.phase==='prints'){
       place(horse.g,x-.23,.123,z+.747,PI);
       horse.pose(dt,.623,t,{ride:m.mounted,rest:false,floor:()=>0});
       // A rider looks past the lowered neck. A walker leads on a short rein.
       view(m,[x+(m.mounted?.461:.97),m.mounted?2.49:1.79,z+.22],[x,.217,z-1.19],68,.43)
     }else view(m,[.916,.719,-4.42],[.78,.128,-4.87],41,.27)
   }
 }
 function mirror(){
   const panels=door(1.59,2.96,0);
   const glass=group('铜镜',0,1.26,.481);
   const brass=use(new T.MeshStandardMaterial({color:0xc8a564,metalness:.67,roughness:.36}));
   rod(glass,brass,0,0,0,.427,.069,.427,48).rotation.x=PI/2;
   const polish=use(new T.MeshStandardMaterial({color:0xe1ca8f,metalness:.22,roughness:.12}));
   rod(glass,polish,0,0,.044,.388,.022,.388,52).rotation.x=PI/2;
   rod(glass,brass,0,-.617,0,.032,.461);
   function arrow(q,x,y,z,sign){
     const g=group('朱漆印',x,y,z,q);
     box(g,0xa6351b,0,0,0,.473,.046,.012);
     for(const j of [-1,1])box(g,0xa6351b,.16*sign,j*.059,0,.21,.049,.013).rotation.z=-sign*j*.711;
     return g
   }
   arrow(panels[0],1.01,1.39,.074,-1);
   const reflection=arrow(glass,0,0,.063,1),arr=reflection.children[0];
   return (m,t)=>{
     glass.position.y=1.353-.693*(m.phase==='raise'?1-m.progress:0);
     glass.rotation.y=m.reflect*.81;
     const off=m.reflect-.16;
     arr.position.y=off*.133;arr.rotation.z=off*.41;
     reflection.visible=Math.abs(off)<.92;
     const narrow=1-f(cam.aspect,.46,.91);
     view(m,[-.082,1.43,1.911+.529*narrow],[-.08-.09*narrow,1.31,.24],49+4*narrow,.11)
   }
 }
 function twelve(){
   // A flat strip on the water side of the colonnade. Keep the live
   // stone piers outside both walking lines and the final camera stop.
   root.translateX(3.19);root.translateZ(-1.25);root.updateMatrixWorld(true);
   localLights(true);
   const base=group('两段矮墙');
   const stone=use(new T.MeshStandardMaterial({vertexColors:true,roughness:.92}));
   const sculpt=makeGardenModeler(T,stone);
   const blocks=sculpt(base,({box,post})=>{
     const warm=[0x867961,0x988972,0x897e6a,0x746e63,0x716856];
     for(let i=0;i<=16;i++){
       const z=1.94-i*.71;
       box(warm[(3*i)%5],-.57,.046,z,1.18,.107,.692);
       box(warm[(i+2)%5],.621,.046,z,1.18,.107,.692);
       box(0x676256,1.07,.397,z,.326,.61,.704);
       box(0x958468,1.07,.702,z,.347,.096,.705);
       box(0xa69579,1.07,.789,z,.40,.101,.699);
       box(0x524e42,1.07,.195,z,.39,.16,.70);
       if(i>0&&(i-1)%4===0){
          box(0x716956,-.81,.64,z,.747,1.139,.418);
          box(warm[(i+2)%5],-.81,1.185,z,.831,.117,.496);
          box(0xab997c,-.81,1.274,z,.765,.075,.429);
          box(0x696052,-.81,.22,z,.812,.23,.489)
       }
       if(i===5||i===12){
          post(0x635a4c,1.065,.823,z,.144,.177,.153);
          post(0x44362a,1.065,.912,z,.164,.153,.064);
          post(0x44362a,1.065,1.196,z,.153,.16,.05);
          post(0x35271d,1.065,1.269,z,.076,.209,.11);
          for(let j=0;j<6;j++){
            const x=j*1.0472;
            post(0x48301e,1.065+.142*cos(x),1.066,z+.142*sin(x),.011,.011,.29)
          }
       }
     }
   });
   use(blocks.geometry);
   const paper=use(new T.MeshBasicMaterial({color:0xffc57e}));
   for(const z of [-1.61,-6.58]){
      rod(base,paper,1.065,1.061,z,.136,.254,.142);
      const fire=new T.PointLight(0xffb762,3.61,5.85,1.71);
      fire.position.set(.856,1.082,z);base.add(fire)
   }
   const bounce=new T.DirectionalLight(0xf2c6a1,1.36);
   bounce.position.set(.37,.419,.68);study.add(bounce);
   const wall=group('堤上枪眼',-2.46,.01,-5.41);
   for(const i of [-1,1])box(wall,0x625545,i*.841,1.1,0,1.41,2.29,.94);
   box(wall,0x625545,0,.732,0,.322,1.49,.94);
   box(wall,0x625545,0,2.02,0,.322,.461,.94);
   const tube=rod(wall,0x32302c,0,1.66,.35,.054,1.17);tube.rotation.x=PI/2;
   const casing=sculpt(wall,({box,orb})=>{
      for(const sign of [-1,1]){
         box(0x422414,.267*sign,1.664,.492,.14,.762,.059);
         box(0xad8a54,.267*sign,1.66,.536,.102,.236,.033);
         for(const k of [-1,1])orb(0x26201e,.267*sign,1.657+.079*k,.556,.014);
         box(0x463128,sign,1.09,.492,.155,2.21,.099);
         box(0x624838,sign,1.77,.56,.112,.258,.055);
      }
      box(0x725031,0,1.897,.505,.827,.091,.07);
      box(0x3d2a1c,0,1.41,.51,.822,.112,.083);
      box(0x443226,0,2.255,0,3.32,.139,1.138)
   });
   use(casing.geometry);
   const muzzle=new T.PointLight(0xffa862,0,6,2);muzzle.position.set(0,1.66,1.13);wall.add(muzzle);
   const plank=box(wall,0x6c462c,0,1.655,.492,.54,.332,.068);
   const bolt=box(wall,0x362920,-.11,1.624,.539,.38,.069,.038);
   const wave=hand(root,true);
   rod(wave.arm,0x2d3939,0,.343,0,.099,.352,.064);
   rod(wave.arm,0x243031,0,.203,0,.072,.022,.071);
   const foot=oval(root,use(new T.MeshBasicMaterial({
     color:0x291f18,transparent:true,opacity:.34,depthWrite:false
   })),.55,.107,-7.29,.31,.003,.196);
   foot.castShadow=foot.receiveShadow=false;
   const courier=guest(7,{role:'attendant',job:'empty'});root.add(courier.g);
   courier.g.position.set(.55,.1,-7.29);courier.g.rotation.y=-.47;
   return (m,t,p,dt)=>{
     wave.arm.visible=false;
     plank.visible=bolt.visible=!!m.shutter;tube.visible=!m.shutter;
     if(m.shutter){
        muzzle.intensity=0;
        const d=m.crossed,turn=m.rise,arrive=min(1,max(0,(d-7.15)/.99));
        const pace=d<8.14?turn:0;
        courier.g.position.set(.565-.21*turn+.194*arrive,.1,-3.11-.71*d);
        courier.g.rotation.y=-.31-(PI-.31)*turn+2.75*arrive;
        foot.position.set(courier.g.position.x,.107,courier.g.position.z);
        foot.rotation.y=courier.g.rotation.y;
        courier.pose({time:t,dt:dt||.016,phase:(d*.51)%1,speed:pace,
          duck:.75*(1-turn)+.26*arrive,look:-.47*(1-turn)-.32*arrive,greet:arrive*.63});
        const z=2.09-.71*m.z;
        const look=min(1,max(0,(-courier.g.position.z+z-.5)/2));
        const age=m.age-m.chosenAt;
        if(m.withMe&&age>=0&&age<1.13){
           const signal=smooth(age/.265)*(1-smooth((age-.79)/.34));
           const curl=smooth((age-.31)/.17)*(1-smooth((age-.61)/.23));
           wave.arm.visible=signal>0;
           wave.arm.position.set(-.354+.145*signal,1.068-.74*m.low+.466*signal,z-.437+.021*curl);
           wave.arm.rotation.set(2.58+.297*curl,.14,-.14+.22*signal,'YXZ');
           wave.palm.rotation.y=-1.29+.16*curl;
           wave.grip(.027+.66*curl,false,.75*(1-curl))
        }
        view(m,[-.16,1.665-.74*m.low+.023*sin(PI*m.z),z],
             [-.19+.45*look,1.11+.19*turn,z-3.36],65,.65);
        return
     }
     const firing=m.count===9;
     courier.pose({time:t,dt:dt||.016,phase:0,speed:0,duck:firing?.89:.46,look:-.7});
     tube.position.z=firing?.31:.15+.03*m.count;
     muzzle.intensity=cast.options?.flash===0?0:firing?12*Math.exp(-12*(m.age%4.32-3.84)):0;
     muzzle.position.x=sin(t*.9)*.037;
     const z=2.09-.71*m.z;
     view(m,[.046,1.76-.83*m.low+.035*sin(PI*m.z),z],[m.foe?-.72:-.24,1.16,z-3.33],65,.65)
   }
 }
 function knock(){
   localLights();
   const deck=group('饮练长虹 · 桥脚'),current={value:0},heat={value:0},fall={value:0};
   // One patch of water at the foot of the piles. Project the warm
   // glint, blue opening and the shadows of the piles through the chop.
   const water=mesh(root,new T.PlaneGeometry(19,13).rotateX(-PI/2),use(new T.ShaderMaterial({
     uniforms:{current,heat,fall},toneMapped:false,
     vertexShader:`varying vec2 p;
       void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec2 p;uniform float current,heat,fall;
       void main(){
         float t=current;
         vec2 h=vec2(p.x+sin(p.y*13.+t)*.07,p.y+sin(p.x*9.+t*1.74)*.048);
         float waves=sin(h.y*36.+t*3.)+.57*sin(h.y*69.-t*4.+2.*sin(6.*h.x-t));
         float r=length(p-vec2(.61,.233));
         float surge=waves+.54*sin(23.*h.y+17.*h.x+t*5.7);
         surge+=1.42*sin(104.*(r-fall))*exp(-30.*abs(r-fall))*step(.002,fall);
         float x=p.x+.092*surge;
         float stack=1.-smoothstep(.12,.205,abs(abs(x)-1.52));
         float sky=(1.-smoothstep(-4.,1.,p.y+.54*surge))*(1.-stack);
         float beam=(1.-smoothstep(.01,.96,abs(x-.58)+.07*waves))*exp(-1.9*abs(p.y-.372));
         vec3 tint=mix(vec3(.005,.014,.019),vec3(.081,.128,.161),sky);
         tint*=.65+.35*max(surge,0.);
         tint+=vec3(1.,.38,.065)*heat*beam*(.068+.32*smoothstep(.95,2.08,surge));
         tint+=vec3(.17,.28,.35)*smoothstep(1.83,2.3,surge);
         gl_FragColor=vec4(tint,1.);
         #include <colorspace_fragment>
       }`
   })),0,.06,0);
   water.castShadow=water.receiveShadow=false;
   // Damp boards absorb most of the light from the opening. The
   // close rim light for the hands must not burn out the low ceiling.
   const grain=canvas(512,95,(c,w,h)=>{
     c.fillStyle='#372b23';c.fillRect(0,0,w,h);
     for(let i=0;i<83;i++){
       c.strokeStyle=i%3?'#844b272e':'#110f0f58';c.beginPath();
       for(let j=0;j<=32;j++)c.lineTo(w*j/32,i*1.17+sin(j*.43+sin(i*.28))*2.72+cos(3.72*i+j*.133));
       c.stroke()
     }
   });
   const boards=use(new T.MeshBasicMaterial({map:grain,color:0xd1cdde}));
   for(let i=-8;i<=8;i++)box(deck,boards,0,1.36,i*.315,4.7,.164,.297);
   for(const d of [-1,1]){
     box(deck,0x34251d,d*1.52,1.17,0,.38,.39,5.2);
     for(let j=0;j<5;j++){
       const z=1.75-j*.83;
       rod(deck,0x60442c,d*1.52,.61,z,.136,1.45,.156);
       rod(deck,0x262a24,d*1.52,.088,z,.154,.17,.16);
       for(let k=0;k<3;k++)rod(deck,0xb39761,d*1.52,.823+k*.032,z,.148,.029)
     }
   }
   // A short board runs from pile to pile. The thin end is caught
   // under the hawser. The fat ferrule hits the board as the swell rises.
   box(deck,0x886046,1.15,.52,-.76,.97,.134,.31);
   box(deck,0x49331f,1.366,.689,-.76,.132,.71,.196);
   const pole=group('卡在船缆底下的竹杖',.877,.083,1.24);
   rod(pole,0xcea452,0,0,-.967,.026,2.15,.021).rotation.x=-PI/2;
   for(let i=0;i<6;i++)for(let j=0;j<2;j++)
     rod(pole,j?0x72572c:0xe7bc67,0,0,-.087-i*.354+j*.011,.025+i*.001,.012).rotation.x=-PI/2;
   rod(pole,0x946938,0,0,-2.004,.033,.108).rotation.x=-PI/2;
   oval(pole,0xe4bd77,0,0,-2.054,.034,.032,.03);
   line(deck,0xba9261,[[1.52,.49,.91],[1.27,.36,1.04],[.877,.137,1.21],[.68,.049,1.31],[.49,-.19,1.59]],.032);
   for(let i=0;i<3;i++)rod(deck,0xb08d5c,1.52,.41+i*.046,.92,.17,.044);
   const upper=group('桥板下面的主捻',.605,.51,.234);
   line(upper,0xe6c697,[[0,0,0],[.004,.153,0],[.069,.307,-.054],[.345,.43,-.114],[.895,.645,-.111]],.012);
   for(let i=0;i<3;i++)rod(upper,i?0xbe5834:0x673c2b,.001,.056+i*.008,.001,.014,.007);
   // Tie the main strand to the beam. The loose end, not the knot,
   // springs back when the weight of the burning tip is released.
   for(let i=-1;i<=1;i++)
     line(deck,0xab7847,[[1.264,.986,.096+i*.015],[1.328,.997,.096+i*.015],
       [1.297,1.069,.119+i*.015],[1.328,1.174,.141+i*.015],[1.376,1.202,.139+i*.015]],.009);
   const end=group('断头',.605,.51,.234);
   line(end,0xd4a56b,[[0,.004,0],[0,-.049,0],[-.046,-.108,.011],[-.088,-.136,.012]],.012);
   const ash=group('火星',-.088,-.136,.012,end);
   const ember=use(new T.MeshBasicMaterial({color:0xffcd51}));
   oval(ash,ember,0,0,0,.017);
   const halo=lampAura(ash,.174);
   const sparks=Array.from({length:10},()=>oval(ash,ember,0,0,0,.0018,.009,.0018));
   const light=new T.PointLight(0xff983e,.66,1.77);
   const rim=new T.PointLight(0xc4e1f4,2.82,2.98);rim.position.set(.33,1.07,1.042);
   deck.add(rim,light);
   const shears=makeGardenNippers(T,deck,use),tool=shears.frame;
   const wrists=[hand(tool,true),hand(tool,false)],up=V(0,1,0),dir=V();
   for(const h of wrists){
     // The forearm goes back to the player, not along the hinge axis.
     tool.add(h.palm);rod(h.arm,0x293738,0,.417,0,.098,.48,.065)
   }
   return (m,t)=>{
     const cut=m.phase!=='ear',drop=m.phase==='drop'?m.age:m.done?.82+m.age:0;
     current.value=m.time;fall.value=max(0,drop-.29)*.89;
     heat.value=1-smooth(f(drop,.26,.34));
     const wave=cos(2*PI*m.tide/m.lap)*.5+.5;
     pole.rotation.x=.029+.136*wave**1.4;
     // The wick goes slack only after the two edges meet. It falls
     // under gravity until it hits the water and the light dies on it.
     upper.rotation.z=drop?-.086*sin(drop*11)*Math.exp(-drop*3.4):0;
     const a=upper.rotation.z;
     upper.position.set(.605+.709*(1-cos(a))+.555*sin(a),.51+.555*(1-cos(a))-.709*sin(a),.234);
     end.position.y=.51-min(.645,4.9*drop**2);
     end.position.x=.605-.17*drop;end.rotation.z=-1.93*drop;
     end.visible=drop<.39;ash.visible=heat.value>.01;
     light.position.copy(end.position).add(ash.position);
     light.position.y-=.033;light.position.z+=.055;
     light.intensity=(cast.options?.flash===0?.22:.237+.032*sin(m.time*35))*heat.value;
     halo.material.opacity=.73*heat.value;
     for(let j=0;j<sparks.length;j++){
       const a=j*4.25,q=(t*3.8+j*.13)%1;
       const o=sparks[j];o.position.set(q*.11*cos(a),q*(.144-.15*q),q*.11*sin(a));
       o.scale.y=.008*(1.1-q);o.rotation.z=-cos(a)*(1+q)
     }
     tool.visible=cut&&drop<1.06;
     if(drop>=.802){
       const q=smooth(f(drop,.802,1.51));
       view(m,[.43-.27*q,1.057-.59*q,1.048+.476*q],
         [.611+.298*q,.273+.102*q,.37-1.027*q],42+5*q,.045);return
     }
     if(!cut){
       view(m,[.037,.618,2.18],[m.direction*1.56,.42,-.87],64,.048);return
     }
     const k=drop?1:m.progress,reach=smooth(f(k,0,.42)),withdraw=smooth(f(drop,.09,.74));
     const close=smooth(f(k,.36,1))**1.44-.257*withdraw;
     shears.pose(close);
     tool.position.set(.605+.047*(1-reach)+.147*withdraw,.51-.12*(1-reach)-.163*withdraw,
       .336+.118*(1-reach)+.144*withdraw);
     tool.rotation.set(-.123*(1-reach),.21*(1-reach),.056*sin(PI*k));
     for(let i=0;i<2;i++){
       const d=i?1:-1,h=wrists[i];
       const arm=h.arm;shears.grasp(h.palm,d);
       arm.position.copy(h.palm.position);
       dir.set(.874*d,-.348,.797).normalize();
       arm.quaternion.setFromUnitVectors(up,dir);h.grip(.841+.088*close)
     }
     view(m,[.43,1.057,1.048],[.611,.415-.142*withdraw,.37],42,.065)
   }
 }
 function gripCentre(palm,support,index,centre){
   centre.set(0,-.081,.006).applyQuaternion(palm.quaternion).add(palm.position);
   const pose=support.tools[index]?.mesh?.morphTargetInfluences;
   if(pose){pose.fill(0);pose[4]=.86}
   else palm.userData.grasp?.(2)
 }
 function lampAura(parent,radius){
   const halo=thresholdHalo(T,parent);
   use(halo.material.map);use(halo.material);
   halo.scale.setScalar(radius);halo.material.opacity=.63;return halo
 }
 // One reusable skinned patrolman. A stage visit never borrows a
 // soldier's rifle, route, damage or pose from the live encounter.
 let lampGuard=null;
 function* reeds(){
   localLights(true);
   // Look out over Fuhai from the actual mooring. Keep the hillside and
   // the stone embankment behind the camera rather than under the boat.
   let moored=false;
   const rush=group('苇丛'),deck=group('南岸跳板',0,0,1.65);
   const ripples=nearWater('reeds'),watcher=V();
   fringe(rush,({orb,add})=>{
     for(let n=0;n<88;n++){
       const side=n%2?1:-1,h=.94+.44*cos(9*n)+.094*sin(n*1.82);
       // Break the bank into clumps. Keep two open patches of water
       // where a stone can land and the searcher can see its rings.
       const a0=(n*.3123)%1,edge=n<34;
       const z=edge?2.253+.307*a0:n<60?3.756+.52*a0:2.31+1.37*a0;
       const x=side*(edge?1.047+.21*sin(n*33.02):
         n<60?1.4+.48*sin(n*33.02):3.264+.282*sin(n*33.02));
       const a=.31*cos(7.19*n);
       add(new T.CylinderGeometry(.009,.019,h,5),n%2?0x697045:0x485431,x,h*.5,z,0,0,a);
       if(n%3===0)orb(n%4?0x998765:0x796944,x-a*h*.5,h,z,.021,.089,.021);
       for(const j of [-1,1]){
         const c=(n%2?0x464735:0x34351c)+(n%4)*0x050501;
         add(new T.ConeGeometry(.043,.67+.45*cos(11*n+j),5),c,x+.118*j,h*.49,z,.32*cos(n*5),0,-j*.42)
       }
       if(n%3===1)orb(0x374634,x,.037,z,.17,.016,.12)
     }
   });
   fringe(deck,({box,post})=>{
     for(let j=-14;j<=14;j++)box(j%2?0x533725:0x402b22,j*.24,.202,0,.229,.09,.81);
     for(const j of [-3,-1,1,3]){
       post(0x412615,j,.04,0,.104,.11,.8);
       post(0x846642,j,.304,0,.113,.115,.083)
     }
   });
   yield;
   const sentry=lampGuard??=cast.actors.soldier(1);
   const guard=sentry.root;
   guard.name='南岸巡灯（虚构）';
   guard.position.set(0,.247,1.66);guard.visible=true;root.add(guard);
   const boards={floor:()=>.247},bearing={};
   yield;
   const staff=group('挑灯'),tip=group('提灯的绳扣',-.015,-.058,1.093,staff);
   rod(staff,0x87562d,-.015,-.057,.584,.018,1.11,.026).rotation.x=PI/2;
   for(const z of [.074,.221,.367,.88,1.061])
      rod(staff,0xb59051,-.015,-.057,z,.024,.038,.026).rotation.x=PI/2;
   const lamp=paperLamp(tip,0,-.408,0,0xffd17b),glow=lampAura(lamp,2.44);
   let gaze=0,sway=0;
   // The stock IK already gives both hands a firm grip. Keep that
   // contact under the pole, hide the long gun and let the lantern
   // hang vertically, independent of the slope of the bamboo.
   function carry(handle){
      handle.visible=false;
      handle.position.x=-.052;
      handle.position.y-=.126+.056*gaze;
      handle.rotation.set(-.12+.29*gaze+.025*sway,.13+.044*sway,0,'YXZ')
   }
   // Park the source in the local scene so hiding the sentry on
   // the knot does not trigger a second round of shader compilation.
   const halo=new T.PointLight(0xffad52,4.27,4.89);root.add(halo);
   const stain=mesh(root,new T.PlaneGeometry(3.93,5.27),use(new T.MeshBasicMaterial({
     map:glow.material.map,blending:T.AdditiveBlending,transparent:true,depthWrite:false})),0,.047,3.9);
   stain.rotation.x=-PI/2;stain.castShadow=stain.receiveShadow=false;
   rod(root,0x7e4428,0,.439,2.23,.096,.95,.121);
   rod(root,0xd69943,0,.878,2.23,.102,.041);
   // The bight settles over a bitt on the actual rocking deck.
   // Its other end turns round the rail (0.739 from the centre line).
   const tackle=group('缆桩与船帮'),square=new T.Quaternion().setFromAxisAngle(V(0,1,0),-PI/2);
   const ring=group('系缆',.815,.748,.808,tackle);
   box(ring,0x4f2918,-.128,-.185,.115,.377,.066,.28);
   for(const [x,z] of [[-.265,.116],[0,.022]]){
     rod(ring,0x683422,x,-.163,z,.055,.415);
     rod(ring,0xc28e4d,x,.029,z,.061,.038)
   }
   for(let j=0;j<3;j++)rod(ring,0xbf8a42,0,-.025-j*.024,.022,.072,.02);
   const bag=group('舷边的蓝布药囊',-.522,.562,1.41,tackle);
   oval(bag,0x25417d,0,0,0,.204,.204,.144);
   rod(bag,0x2d5493,0,.202,0,.151,.11,.081);
   for(let j=-1;j<=1;j++)rod(bag,0xe9b75e,0,.137+j*.015,0,.129,.014);
   line(bag,0xdeb869,[[.11,.141,.052],[.041,.418,-.68],[-.124,.12,.015]],.012);
   rod(bag,0xd5ad66,.041,.385,-.68,.049,.125);
   mesh(bag,new T.TorusGeometry(.062,.012,7,16),0xe2bd77,0,0,.144);
   const knot=group('缆绳上的琴弦',0,.74,2.23);
   for(const j of [0,1]){
     const loop=mesh(knot,new T.TorusGeometry(.138,.019,7,42),0xc69147,0,.043*j,0);
     loop.rotation.x=PI/2
   }
   // The standing part follows the loop off the post, and the loose
   // end stays gripped between thumb and forefinger.
   const tether=group('登船缆',0,0,0);
   const run=Array.from({length:11},()=>rod(tether,0xd1aa66,0,0,0,.022,1));
   const anchor=V(),seat=V(),heel=V(),joint=V(),up=V(0,1,0),dir=V(),pin=V();
   const standing=V(),loose=V();
   const end=group('松绳',-.139,.043,.027,knot);
   line(end,0xdab264,[[.011,0,0],[-.061,-.065,.103],[-.145,-.064,.139],[-.184,-.158,.16]],.02);
   line(end,0xf2f0cd,[[.034,.004,.014],[-.12,-.027,.157],[-.198,-.185,.16]],.005);
   rod(end,0xb42f1d,-.181,-.167,.162,.026,.106,.034);
   const hands=[hand(root,true),hand(root,false)];
   for(const h of hands){
     h.arm.scale.setScalar(1.23);
     rod(h.arm,0x2d3939,0,.69,0,.146,1.051,.064)
   }
   // No second lamp when the patrol has left. Light the rope with the
   // last cold skylight and keep it readable on a small screen.
   const rim=new T.PointLight(0xffd594,1.51,2.14);
   rim.position.set(-.34,1.33,2.77);root.add(rim);
   // Both objects follow the same throw. The pale broken edge catches
   // the lantern. Rings and drops stay on the water as the viewer moves.
   const missile=group('从袖里飞出去的一小片'),splash=group('落水处');
   const stone=oval(missile,0x958575,0,0,0,.038,.023,.027);
   const shard=group('蓝缸碎片',0,0,0,missile);
   box(shard,0xdaccac,0,0,0,.075,.019,.062);
   box(shard,0x294a88,0,.011,0,.076,.006,.061);
   box(shard,0x476d97,.004,.01,.029,.055,.011,.019).rotation.x=.23;
   const pulse=Array.from({length:3},()=>{
      const rim=mesh(splash,new T.TorusGeometry(1,.026,6,42),
        use(new T.MeshBasicMaterial({color:0xf7d7a7,transparent:true,depthWrite:false})));
      rim.rotation.x=PI/2;rim.castShadow=rim.receiveShadow=false;
      return rim
   });
   const glint=use(new T.MeshBasicMaterial({color:0xffe4b0}));
   const rain=Array.from({length:14},()=>oval(splash,glint,0,0,0,.011,.032,.011));
   function castStone(m,k){
     missile.visible=splash.visible=false;
     const c=m.cast;
     if(!c||k||c.age>1.8)return;
     const time=c.age,rise=smooth(time/.114),flight=f(time,.114,.485),fall=time-.485;
     const x=-.61+.63*c.z/8.32,head=c.low?.45:1.26,near=3.74-.91*c.z/8.32;
     const bank=c.side*2.57;
     missile.visible=fall<0;stone.visible=!m.shard;shard.visible=!!m.shard;
     missile.position.set(lerp(x+c.side*.21,bank,flight),
        lerp(head-.3+.23*rise,.035,flight)+.702*flight*(1-flight),
        lerp(near-.29-.19*rise,2.44,flight));
     missile.rotation.set(time*16,.62+time*17.4,.47-time*14);
     if(time<.48){
        const h=hands[+(c.side>0)],arm=h.arm,push=smooth(f(time,.11,.48));
        arm.visible=true;
        arm.position.set(x+c.side*(.261+.298*push),head-.314+.214*rise-.74*push,near-.234-.159*rise+.217*push);
        arm.quaternion.setFromUnitVectors(up,dir.set(c.side*.29,-.59,.93).normalize());
        arm.rotateY(-.85*c.side);h.grip(.77*(1-smooth(f(time,.073,.153))))
     }
     if(fall<0)return;
     splash.visible=true;splash.position.set(bank,.059,2.44);
     pulse.forEach((ring,i)=>{
        const u=f(fall-i*.114,0,1.07);
        ring.visible=u>0&&u<1;ring.scale.setScalar(.041+.94*u);
        ring.material.opacity=.9*(1-u)**2
     });
     rain.forEach((drop,i)=>{
        const speed=1.18+.28*(i%5),a=i*2.4;
        const y=fall*(speed-4.9*fall);
        drop.visible=y>0;
        drop.position.set(fall*cos(a)*.93,y,fall*sin(a)*.93);
        drop.rotation.z=-cos(a)*.53
     })
   }
   let last=null,phase=0,depth=0,slipped=0;
   return (m,t,p,dt)=>{
     const k=m.phase==='knot'||m.done,z=3.74-.91*m.z/8.32;
     if(m.done)slipped+=dt;
     const lay=smooth(f(slipped,.08,.89)),drop=smooth(f(slipped,.45,1.11));
     const letGo=smooth(f(slipped,.26,.62));
     const berth=cast.ford.moor(t);
     if(!moored){
       moored=true;
       root.position.copy(berth);root.rotation.y=0;root.updateMatrixWorld(true);
       exit=()=>cast.ford.echo(false)
     }
     tackle.quaternion.copy(cast.ford.ship.quaternion).multiply(square);
     anchor.set(.807,.705,.892).applyQuaternion(tackle.quaternion);
     seat.set(.55,.607,.924).applyQuaternion(tackle.quaternion);
     rush.rotation.z=.031*sin(1.93*t);
     const x=m.light*2.65;
     const dx=last===null?0:x-last,v=dx/(dt||1);last=x;
     phase+=Math.abs(dx)/1.42;
     guard.position.x=x;guard.rotation.y=m.facing*PI/2;
     guard.visible=stain.visible=!k;
     staff.visible=!k;
     if(!k){
        gaze=m.search;sway=sin(phase*PI*2);
        carry.gaze=.074+.48*gaze;
        carry.yaw=gaze?.17*sin(t*1.73):-.31*m.facing-.28*m.light;
        sentry.pose({time:t,move:min(1,Math.abs(v)/2.83),ground:boards,
           who:bearing,cover:.36*gaze,stoop:.34*gaze,work:carry});
        const gun=sentry.barrel;
        gun.getWorldPosition(staff.position);root.worldToLocal(staff.position);
        gun.getWorldQuaternion(staff.quaternion);
        tip.quaternion.copy(staff.quaternion).invert();
        tip.rotateZ(.084*sway+.023*sin(1.71*t))
     }
     lamp.getWorldPosition(halo.position);root.worldToLocal(halo.position);
     halo.intensity=k?0:4.27;
     lamp.rotation.z=.027*sin(phase*PI*2);
     stain.position.set(x,.071,lerp(z-.52,2.45,m.search));
     stain.scale.setScalar(1-.43*m.search);
     glow.material.opacity=.624+.189*(1-Math.abs(m.light));
     stain.material.opacity=m.threat?.48:.25;
     rim.intensity=k?.91-.36*lay:.26;
     const u=m.done?1:smooth(m.progress),tug=m.tension;
     if(k){
       knot.position.set(lerp(-.161*smooth((u-.66)*3),seat.x,lay),
         lerp(.738+.339*smooth(u*1.32),seat.y,drop)+.089*sin(PI*lay),lerp(2.23+.054*u,seat.z,lay));
       knot.rotation.y=.128*u-.34*tug+.56*lay;
       end.rotation.z=-.358*u+.34*tug;
       pin.set(.113,.027,.051).applyQuaternion(knot.quaternion).add(knot.position);
       loose.set(-.18,-.165,.162).applyQuaternion(end.quaternion).add(end.position)
         .applyQuaternion(knot.quaternion).add(knot.position);
       // Follow the moving bight. Do not stretch the rope through the
       // bollard while the player's hands are still below the cap.
     }else pin.set(.115,.735,2.233);
     heel.copy(pin);
     for(let i=0;i<run.length;i++){
       const piece=run[i],s=(i+1)/run.length,c=1-s;
       joint.lerpVectors(pin,anchor,s);
       joint.x+=c*s*((.33+.53*tug)*(1-lay));
       joint.y+=c*s*(-.29+.38*tug-.32*u+.42*lay);
       joint.z+=c*s*(.74+.32*tug-.716*lay);
       dir.subVectors(joint,heel);
       piece.position.lerpVectors(joint,heel,.5);piece.scale.y=dir.length()+.008;
       piece.quaternion.setFromUnitVectors(up,dir.normalize());
       if(i===2)standing.copy(joint);
       heel.copy(joint)
     }
     for(const [i,h] of hands.entries()){
       h.arm.visible=k;if(!k)continue;
       const reach=smooth((i?tug:u)*7.8)*(1-letGo),side=i?1:-1;
       dir.set(.84*side,-.48,1).normalize();
       h.arm.position.copy(i?standing:loose).addScaledVector(dir,.065);
       h.arm.position.y+=.022;
       h.arm.position.y-=.164*(1-reach);
       // Throw the loop, then draw both arms down and back while
       // it travels across the gap. Neither elbow follows it to the rail.
       const laid=h.arm.position;
       laid.lerp(heel.set(.67*side,.61,3.045),letGo);
       h.arm.visible=letGo<.999;
       h.arm.quaternion.setFromUnitVectors(up,dir);
       h.arm.rotateY(i?-.63:.69);h.grip(.19+.594*reach)
     }
     castStone(m,k);
     if(k)view(m,[.058,1.138+.222*u+.12*lay,3.18],[-.027-.22*lay,.72+.26*u-.16*drop,2.202-.56*lay],53+11*lay,.23);
     else{
       depth+=(+m.low-depth)*(1-Math.exp(-12*dt));
       const c=m.cast,seen=(c?.reach||0)+1.12;
       const glance=c&&cast.options?.bob!==0?
         smooth(f(c.age,.072,.537))*(1-smooth(f(c.age,seen,seen+1.24)))*
         (1-smooth(f(m.z-c.z,0,.96))):0;
       view(m,[-.61+.63*m.z/8.32,1.26-.81*depth,z],
         [glance*(c?.side||0)*2.38,1.02+.39*depth-.398*glance,.61+glance*1.33],75,.38)
     }
     root.worldToLocal(watcher.copy(cam.position));
     const lit=halo.position;
     ripples(t,k?40:lit.x,lit.y,lit.z,watcher.x,watcher.y,watcher.z)
   }
 }
 function hill(color=0x736752){
   const steps=group('山房西阶');
   // Sunken joints, a worn edge on each tread and scattered leaf
   // shadows. One map, different stones all the way up the hill.
   const stone=canvas(456,1664,(ctx,w,h)=>{
     ctx.fillStyle='#ede9e2';ctx.fillRect(0,0,w,h);
     let seed=51247;
     const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
     for(let j=0;j<26;j++){
       const y=j*64;
       ctx.fillStyle='#332c2c54';ctx.fillRect(0,y,w,7);
       ctx.fillStyle='#fffbf1';ctx.fillRect(0,y+60,w,4);
       for(let x=28+rand()*121;x<w;x+=124+84*rand()){
         ctx.fillStyle='#3b342f78';ctx.fillRect(x,y,1.75,64);
         ctx.fillStyle='#fffaf1';ctx.fillRect(x+1.75,y+5,1.5,56)
       }
     }
     ctx.fillStyle='#55494035';
     for(let i=0;i<33000;i++)ctx.fillRect(w*rand(),h*rand(),.5+4*rand(),.55+1.5*rand());
     ctx.fillStyle='#16203932';
     for(let j=0;j<107;j++){
       const x=w*rand(),y=h*rand();
       ctx.beginPath();
       for(let i=0;i<23;i++){
         const a=x+rand()*137-68,b=y+rand()*72-36;
         ctx.moveTo(a,b);ctx.ellipse(a,b,2.1+rand()*8,3+rand()*21,rand()*2.1,0,PI*2)
       }
       ctx.fill()
     }
   });
   const surface=[color,0x797264].map(c=>use(new T.MeshStandardMaterial({map:stone,color:c,roughness:.93})));
   for(let j=0;j<26;j++){
     const slab=box(steps,surface[j%2],0,.091*j,2-j*.645,3.72,.18,.67);
     const u=slab.geometry.attributes.uv;
     for(let k=0;k<u.count;k++)u.setY(k,(j+u.getY(k))/26);
     for(const s of [-1,1])if(!(j%2))rod(steps,0x55402a,s*1.56,.473+.091*j,2-j*.645,.058,1.01)
   }
   for(const s of [-1,1])box(steps,0x56331f,s*1.56,2.064,-6.1,.075,.087,16.6).rotation.x=.14;
   return steps
 }
 function medicine(){
   hill();
   for(const [z,s] of [[3.72,-1],[8.26,1]]){
     const pole=group('蓝旗',1.25*s,.35+.14*z,-z);
     rod(pole,0x4d3925,0,1.12,0,.035,2.26);
     box(pole,0x223f73,-s*.27,1.058,0,.57,.69,.039);
     for(const j of [-1,1])box(pole,0xd9bd6d,-s*.27,1.059+j*.327,.024,.569,.019,.013)
   }
   const cup=group('缺口的药碗');
   const glaze=use(new T.MeshStandardMaterial({color:0xded8bc,roughness:.47,side:T.DoubleSide}));
   mesh(cup,new T.CylinderGeometry(.135,.059,.103,46,1,true,.421,PI*2-.17),glaze);
   rod(cup,0x345673,0,-.058,0,.064,.014);
   const tea=rod(cup,0x623119,0,.03,0,.123,.008,.119,36),daub=group('洒出的水');
   const hands=[hand(root,true),hand(root,false)];
   for(let j=0;j<9;j++)oval(daub,0x7f532e,.045*sin(j*9.61),.024*j,.034*cos(j*3.15),.009,.013,.009);
   const officer=guest(29);root.add(officer.g);
   officer.g.position.set(-.716,2.012,-11.78);officer.g.rotation.y=.31;
   return (m,t,p,dt)=>{
     const z=-m.z,y=1.03+.141*m.z-(m.low?.42:0),set=m.phase==='officer'?m.progress:0;
     officer.pose({time:t,dt:dt||.016,phase:0,speed:0,look:-.69,greet:.43});
     cup.position.set(.061+.052*sin(m.pace*3),y+.035*sin(m.pace*6)-.61*set,z-.22);
     cup.rotation.z=.61*m.lean;
     tea.position.y=-.026+.059*m.water;tea.scale.x=tea.scale.z=.61+.39*m.water;
     tea.rotation.z=-.52*m.lean;
     daub.visible=m.drop>0;
     daub.position.copy(cup.position);daub.position.x+=.16*Math.sign(-m.lean);
     daub.position.y-=3.46*(.53-m.drop)**2;
     for(let i=0;i<2;i++){
       const g=hands[i],s=i?1:-1;g.arm.position.copy(cup.position);g.arm.position.x+=s*.129;
       g.arm.position.z+=.091;g.arm.position.y-=.053-s*m.lean*.07;
       g.arm.rotation.set(1.52,.64*s,-.53*s);g.grip(.52)
     }
     const near=m.phase==='officer'?smooth(m.age/.74):0;
     view(m,[0,y+.36+.37*near,z+.29+.25*near],
       [lerp(.031,-.52,near),lerp(y+.047,3.15,near),z-.452-.82*near],64,.13,.039*m.lean)
   }
 }
 function courser(){
   const white=cast.courser(),animal=white.g;
   const origin=animal.parent,before=animal.position.clone(),rotation=animal.quaternion.clone(),was=animal.visible;
   root.add(animal);animal.visible=true;animal.position.set(.05,.08,-1.28);animal.rotation.set(0,-.63,0);
   const bit=group('衔铁'),h=hand(root,false,0x183539);
   // With the camera down at the horse's jaw, the cuff alone ends in view.
   // Carry the sleeve down to the rider's right, keeping the grip on the ring.
   const sleeve=rod(h.arm,0x1b3839,0,.584,0,.119,.89,.066,32);
   sleeve.name='解衔铁 · 右袖';
   rod(h.arm,0x142f34,0,.104,0,.072,.113,.061,32);
   for(const y of [.061,.073,.144])rod(h.arm,0xb1864d,0,y,0,.061+y*.09,.004,.061+y*.09,32);
   for(const side of [-1,1])mesh(bit,new T.TorusGeometry(.052,.008,9,28),0x9a7943,side*.132,0,0).rotation.y=PI*.5;
   box(bit,0x5a4b36,0,0,0,.266,.018,.012);
   const neck=V(),mouth=V(),aim=V(),palm=V(),inverse=new T.Quaternion();
   exit=()=>{
     root.remove(animal);if(origin)origin.add(animal);
     animal.position.copy(before);animal.quaternion.copy(rotation);animal.visible=was
   };
   return (m,t,p,dt)=>{
     const calm=m.phase==='shoulder'||m.phase==='done',take=m.phase==='bit';
     const k=calm?1:take?smooth((m.progress-.21)/.79):0;
     const walk=m.toWalk||0;
     animal.position.set(.05+sin(.63)*walk,.08,-1.28-cos(.63)*walk);
     white.pose(dt,m.stride||0,t,{ride:false,rest:false,floor:()=>0});
     const raise=calm?smooth(m.phase==='done'?1:m.progress):0;
     const nod=smooth(m.nod||0),startle=m.phase==='approach'?smooth((m.last-m.age)/1.34):0;
     white.head.rotation.x+=.28*(1-m.fear)+.13*nod-.276*raise+.04*sin(t*2.97)-.16*startle;
     white.head.rotation.y+=.14-.34*m.fear+.024*sin(t*2.47);
     // Follow the jaw until the steel comes clear. The horse steps
     // toward the player, so the camera does not stand in for a hoof.
     white.head.getWorldPosition(neck);root.worldToLocal(neck);
     white.head.localToWorld(mouth.set(0,-.442,.376));root.worldToLocal(mouth);
     bit.position.copy(mouth);bit.position.y-=.318*k;bit.position.z+=.194*k;
     root.getWorldQuaternion(inverse).invert();
     white.head.getWorldQuaternion(bit.quaternion).premultiply(inverse);
     bit.rotateX(.44*k);
     const reach=take?smooth(m.age/.38):0;
     h.arm.rotation.set(2.53-.112*k,-.91-.14*k,-.183-.087*k);
     h.grip(.14+.57*reach);
     palm.set(.132,.008,.034).applyQuaternion(bit.quaternion).add(bit.position);
     h.arm.position.copy(palm).sub(aim.set(.012,-.083,.006).applyQuaternion(h.arm.quaternion));
     h.arm.position.y-=.269*(1-reach);h.arm.position.z+=.226*(1-reach);
     h.arm.visible=take;
     bit.visible=!calm;
     const down=smooth(m.duck||0),near=smooth((3.4-m.range-walk)/1.89);
     aim.copy(neck).lerp(mouth,.33+.53*down);
     view(m,[-.92,1.56-.56*down,m.range-.76],aim.toArray(),52+5*near,.18)
   }
 }
 function boxLid(parent,scale=1){
   const crate=group('漆木匣',0,0,0,parent);
   box(crate,0x5a321e,0,0,0,.654,.389,.474);
   box(crate,0x673222,0,.22,0,.683,.08,.485);
   for(const i of [-1,1])box(crate,0x91723c,i*.234,0,0,.036,.523,.501);
   box(crate,0xbc8e42,0,.093,.253,.077,.104,.019);
   crate.scale.setScalar(scale);return crate
 }
 // Assemble one carrier at a time. The stage is not attached to the
 // live camera, so the player can still move during preparation.
 function* porter(){
   localLights(true);
   hill(0x787560);
   yield;
   // Follow actual treads, easing the camera independently of footfalls.
   const floor=d=>.09+.091*min(25,Math.round((d+2)/.645)),ranks=[];
   const level=floor(16);
   const top=group('堤上的卸货台',0,level,-17.6);
   box(top,0x62503d,0,-.142,0,3.71,.285,6.34);
   for(const s of [-1,1]){
     for(let j=-3;j<4;j++)rod(top,0x56351d,s*1.56,.47,j,.067,1.01);
     box(top,0x6f4628,s*1.56,.915,0,.087,.092,6.9);
     for(let j=0;j<3;j++)boxLid(top,.91).position.set(s*1.081,.19+.42*(j%2),.2+Math.floor(j/2)*.58);
   }
   let halt=0,liftLamp=0,front=0,head=0;
   const step=V(),sole=canvas(64,64,g=>{
     const a=g.createRadialGradient(32,32,0,32,32,32);
     a.addColorStop(0,'#100806f7');a.addColorStop(.51,'#110703a3');a.addColorStop(1,'#0e060500');
     g.fillStyle=a;g.fillRect(0,0,64,64)
   });
   function fitFeet(g){
     const boots=[-1,1].map(()=>card(root,sole,0,0,0,.36,.474));
     g.userData.storyFoot=(s,leg)=>{
       step.copy(leg.foot);step.z+=.06;
       step.multiply(g.scale).applyQuaternion(g.quaternion);
       const boot=boots[s>0?1:0],d=-g.position.z-step.z,y=floor(d);
       leg.foot.y=max(.082,leg.foot.y)+(y-g.position.y)/g.scale.y;
       boot.position.set(g.position.x+step.x,y+.004,-d);
       boot.rotation.set(-PI/2,g.rotation.y,0,'YXZ');
       boot.material.opacity=.92-.69*f(leg.foot.y-(y-g.position.y)/g.scale.y,.098,.211)
     }
   }
   for(let i=0;i<3;i++){
     const o=guest(i?31+i:1297+13*13,{role:i?'attendant':'gardener',age:i?29:42,job:'empty'});
     const crate=boxLid(root,.9);
     root.add(o.g);fitFeet(o.g);ranks.push({o,crate});
     // One arm wraps round the lower edge. The other warns the carrier
     // behind him, while the shins and feet finish the current step.
     o.g.userData.storyHold=(s,w,pole)=>{
       if(s>0){
         w.wrist.set(.46,1.288,.225);pole?.set(.39,-.59,.35)
       }else if(!i&&halt){
         w.wrist.lerp(signal,halt);tie.position.copy(w.wrist);pole?.set(-.64,-.37,-.1)
       }
     };
     yield
   }
   const signal=V(-.48,1.26,-.36);
   // Faded cloth tied to the wrist remains visible in the dark.
   const tie=group('脚夫的布结',0,0,0,ranks[0].o.g);
   rod(tie,0xd5b679,0,0,0,.064,.093);
   for(let i=0;i<2;i++)box(tie,i?0xe0c498:0xad6331,i*.032,-.12,0,.052,.19,.018).rotation.z=i*.44;
   const carried=boxLid(root),hands=hand(carried,true);
   hands.arm.position.set(.364,-.161,.222);hands.arm.rotation.set(1.922,-.29,.174);hands.grip(.5);
   rod(hands.arm,0x2d3939,0,.511,0,.113,.677,.064);
   // The broken clock shows through a gap in the side. The loose
   // pendulum strikes the brass stop if the boxes touch.
   const dial=group('打坏的钟壳',.338,.024,-.013,carried);dial.rotation.y=PI/2;
   box(dial,0x361f14,0,.011,-.014,.232,.261,.021);
   box(dial,0xb08343,0,.164,-.008,.247,.011,.013);
   const rim=rod(dial,0xb68741,0,0,0,.09,.027,.098,25);rim.rotation.x=PI/2;
   rod(dial,0xe3c996,0,0,.017,.074,.009,.075,22).rotation.x=PI/2;
   for(let j=0;j<12;j++){
     const a=PI*j/6;
     box(dial,0x322721,.06*sin(a),.06*cos(a),.024,.004,j%3?.01:.018,.005).rotation.z=-a
   }
   line(dial,0x3c271e,[[-.061,.039,.028],[-.025,.014,.029],[-.038,-.011,.029],[-.017,-.063,.029]],.003);
   box(dial,0x30261c,.016,.017,.032,.007,.056,.006).rotation.z=-.81;
   const pendulum=group('歪针',0,-.055,.029,dial);
   rod(pendulum,0xd29942,0,-.064,0,.006,.126);
   oval(pendulum,0xd4a543,0,-.124,0,.029,.035,.01);
   yield;
   // A hand lamp lights both the man's face and the tread being checked.
   const guard=guest(13,{role:'duty',job:'empty'}),g=guard.g;
   root.add(g);g.position.set(1.18,floor(6.39),-6.39);fitFeet(g);
   const lamp=paperLamp(g,0,0,0,0xffd47e),handle=V();
   lamp.scale.setScalar(.79);lampAura(lamp,1.53);
   const clasp=V();
   for(let i=0;i<8;i++){
     const seam=mesh(lamp,new T.TorusGeometry(.184,.003,4,22),0xbb7635);
     seam.rotation.y=i*PI/8;seam.scale.y=1.43
   }
   g.userData.storyGrip=(side,palm,support,index)=>{
     if(side<0)return;
     palm.rotation.set(-1.43,.42,-.21);
     gripCentre(palm,support,index,clasp)
   };
   const glow=new T.PointLight(0xffad59,3.2,4.78,1.64);
   lamp.add(glow);
   g.userData.storyHold=(s,w,pole)=>{
     if(s>0){w.wrist.copy(handle);pole?.set(.58,-.54,.11)}
     else w.wrist.set(-.173,1.03,.24)
   };
   const fill=new T.PointLight(0xffdcab,1.88,5.38,1.78);
   root.add(fill);
   let landed=0;
   return (m,t,p,dt)=>{
     if(m.done)landed+=dt;
     const over=m.phase==='setDown'||m.done,lift=m.done?0:m.phase==='file'?1:over?1-smooth(m.progress):smooth(m.progress);
     const z=-m.z,y=.37+.141*m.z,soft=cast.options?.bob===0;
     const k=soft?0:sin(6.98*m.pace);
     const stop=m.signal||m.check;
     halt=lerp(halt,stop?1:0,1-Math.exp(-dt*12));
     liftLamp=lerp(liftLamp,stop?1:m.light,1-Math.exp(-dt*8));
     front=lerp(front,stop?1:0,1-Math.exp(-dt*5));
     for(const [i,{o,crate}] of ranks.entries()){
       const d=m.z+2.48-.47*front+.38*m.gap+i*2.49;
       o.g.position.set(i%2?-.29:-.082,floor(d),-d);o.g.rotation.y=PI-(!i?halt*.34:0);
       o.pose({time:t,dt:dt||.016,phase:(d*.71+i*.31)%1,speed:m.walking?1.01:0,look:i?0:-halt*.72});
       crate.position.set(.357,1.491+.018*k,-.038).applyQuaternion(o.g.quaternion).add(o.g.position);
       crate.rotation.y=i?0:-halt*.34;
       crate.rotation.z=.062+.019*k
     }
     tie.visible=halt>.19;
     g.rotation.y=-2.72+liftLamp*1.91;
     handle.set(.227+.043*liftLamp,1.07+.392*liftLamp,.394+.05*liftLamp);
     lamp.rotation.z=.056*sin(2.82*t)+.139*(m.light-liftLamp);
     clasp.copy(handle);
     guard.pose({time:t,dt:dt||.016,phase:0,speed:0,look:-.15+.24*liftLamp});
     lamp.position.copy(clasp);lamp.position.y-=.324*cos(lamp.rotation.z);
     lamp.position.x+=.324*sin(lamp.rotation.z);
     glow.intensity=2.73+.26*sin(t*8)+.81*liftLamp;
     fill.position.set(.07,y+2.51,z-.83);
     const since=m.time-(m.hitAt??-4);
     const jolt=soft?0:.027*sin(since*26)*Math.exp(-4.8*since);
     const down=over?1-lift:0,slide=smooth(f(landed,.08,.62));
     carried.position.set(-.536+.151*m.mask+.082*down,y+.365+1.012*lift+.025*k+jolt,z-.689-.217*down);
     if(over)carried.position.y=lerp(carried.position.y,floor(m.z+.9)+.263,down);
     carried.rotation.z=(-.114+.385*m.mask)*(1-down);
     hands.arm.position.z=.222+.65*slide;
     hands.arm.position.y=-.161-.253*slide;
     hands.arm.visible=slide<.99;hands.grip(.5*(1-slide));
     pendulum.rotation.z=m.done?.53*sin(14*landed)*Math.exp(-3.9*landed):.24*k+13*jolt;
     head=lerp(head,over?.28+.46*down:m.low?.196:0,1-Math.exp(-dt*11));
     view(m,[.083,y+1.647-head+.03*k,z],[.105,y+1.086-1.66*head+.27*halt,z-2.77],64,.44,k*.016)
   }
 }
 function murmur(){
   localLights(true);
   const {human,portray}=cast.field.patient;
   const {g,head,rightHand}=human;
   colonnade(1.43);
   const reach=hand(root,false,0x35403e),wrist=V(),face=V(),up=V(0,1,0),dir=V();
   rod(reach.arm,0x35403e,0,.359,0,.091,.38,.064);
   const cold=new T.PointLight(0xd4dbe8,1.48,3.86,1.55);
   cold.position.set(.39,1.912,.56);root.add(cold);
   const side=new T.PointLight(0xffb463,1.17,3.9,1.69);
   side.position.set(-.79,1.37,-.124);root.add(side);
   let lift=0,drop=0;
   return (m,t,p,dt)=>{
     if(!exit){
       const parent=g.parent,was=g.position.clone(),yaw=g.rotation.y;
       root.add(g);g.rotation.y=.117;
       exit=()=>{parent.add(g);g.position.copy(was);g.rotation.y=yaw}
     }
     const near=smooth(m.near),sag=smooth(m.sink),rest=m.done?1:m.loose?smooth(m.free/1.34):0;
     const time=m.time,voice=m.speaking?m.lip:.064+.032*sin(time*3.53);
     lift=lerp(lift,m.loose?0:.91,1-Math.exp(-dt*4.41));
     drop=lerp(drop,m.loose?1:sag*.78,1-Math.exp(-dt*5.6));
     const lower=portray(time,dt||.016,lift,drop,voice,rest);
     g.position.set(-.064,.056-lower,-.57);
     head.getWorldPosition(face);root.worldToLocal(face);
     rightHand.getWorldPosition(wrist);root.worldToLocal(wrist);
     // Shunzi catches the other man's cuff. He releases the cloth at the
     // end of the last breath, never on a missed word.
     const meet=smooth(f(time,.08,1.01))*(1-rest);
     reach.arm.visible=meet>0;
     reach.arm.position.copy(wrist);
     reach.arm.position.x+=.091+.183*(1-meet);
     reach.arm.position.y-=.068+.194*(1-meet);
     reach.arm.position.z+=.105+.174*(1-meet);
     reach.arm.quaternion.setFromUnitVectors(up,dir.set(.437,-.34,.74).normalize());
     reach.grip(.76*meet,false,.18);
     const portrait=1-smooth(f(cam.aspect,.54,1.31));
     const tilt=m.turn*.22,viewX=.293+.14*near+tilt;
     const y=lerp(1.42,face.y+.064,near);
     const aim=face.x-.033+.059*portrait-(.18-.10*portrait)*m.drift;
     view(m,[viewX,y,.765-(.723-.081*portrait)*near],[aim,face.y-.236+.17*near,face.z+.069],
       52-6*near,.028,-.034*m.turn*near)
   }
 }
 // Keep the same stirrups and saddle contacts as the open path. The
 // passenger's grips and the driver's shoulders move with the input.
 function pair(t,dt,x,y,z,a,v,{guard=false,side=0,clasp=.6,duck=0,reach=0,belt,bridging}={}){
   place(horse.g,x,y,z,PI+a);
   horse.pose(dt,v,t,{ride:true,floor:()=>0,rest:false});
   pillion.load(false,true);
   pillion.respond({guard,side,clasp,belt,bridging,bend:duck,slack:reach*.22,weak:false,reaching:reach>.32,reload:0,
     tremor:.004*sin(t*24)*clasp,strength:.71,cough:0,point:0});
   place(rider.g,x,y+horse.saddleY-.98,z,PI+a);
   rider.pose({time:t,dt:dt||.016,speed:0,phase:0,ride:true,seated:true,look:.22*side,duck});
   place(king.root,x,y+horse.saddleY+.027,z,PI+a);
   king.pose({time:t,move:0,ride:true,mount:1,duck:duck+.58*reach,down:.074*reach});
   if(bridging&&duck>0)king.root.rotateX(.358*duck)
 }
 function causeway(wakes=false){
   const bars=wakes?null:channel(),rock=0x989480;
   box(root,0x737564,0,.086,-.71,2.72,.19,16);
   for(let j=-6;j<=6;j++){
     const z=j*1.16-.71;
     box(root,j%3===0?0x878772:0x908f79,0,.176,z,2.64,.034,1.138);
     for(const d of [-1,1]){
       const x=d*1.286;
       box(root,rock,x,.511,z,.159,.71,.157);
       oval(root,0xa3a289,x,.904,z,.103,.129,.098)
     }
   }
   for(const d of [-1,1]){
     for(const y of [.351,.752])box(root,rock,d*1.286,y,-.71,.104,.134,14.2)
   }
   return bars
 }
 function flank(){
   root.position.y+=.19;root.updateMatrixWorld(true);
   const bar=group('断桥',0,.17,-3.62);
   // This is the same wooden crossing just seen from the saddle.
   // Keep the real sky and water on either side of the parapet.
   const solid=use(new T.MeshStandardMaterial({vertexColors:true,roughness:.87}));
   function timber(parent,build){use(makeGardenModeler(T,solid)(parent,build).geometry)}
   timber(root,({box,post})=>{
     box(0x694931,0,.061,-.24,2.68,.177,13.52);
     for(let i=-20;i<21;i++){
       box(i%5===0?0x85543c:i%2?0x96725b:0x895f4b,0,.172,i*.323-.24,2.66,.046,.316);
       for(const d of [-1,1]){
         if(i%4===0){
           post(0x66301d,d*1.31,.606,i*.323-.24,.062,.073,.945);
           post(0x926839,d*1.31,1.05,i*.323-.24,.085,.078,.04)
         }else box(0x85402a,d*1.31,.579,i*.323-.24,.037,.513,.052)
       }
     }
     for(const d of [-1,1]){
       for(const y of [.317,.78,.926])box(0x6c3722,d*1.31,y,-.24,.114,.088,13.04);
       for(let i=0;i<8;i++){
         const z=-2.2+i*.375;
         box(i%2?0x745033:0x62452f,d*3.287,.129,z,2.533,.245,.37);
         if(i===0)box(0x543820,d*3.287,-.22,-.896,2.477,.452,2.965)
       }
       for(const x of [2.31,4.31])for(const z of [-2.04,.284]){
         post(0x664931,d*x,.345,z,.08,.091,.86);
         for(let j=0;j<3;j++)post(0xc79a5f,d*x,.553+j*.051,z,.094,.098,.041)
       }
       for(const z of [-1.94,.312])box(0x56321f,d*3.27,.29,z,2.54,.134,.123);
       box(0x53331c,2.188*d,.632,-.811,.085,.73,2.191);
       box(0x99582b,2.188*d,1,-.811,.116,.095,2.251);
       for(const z of [-1.567,-.155])box(0xad7840,2.122*d,.609,z,.049,.675,.143)
     }
   });
   timber(bar,({box,post})=>{
     for(const d of [-1,1]){
       box(0x4d2b17,d*1.17,1.43,0,.147,2.88,.166);
       box(0x932f1b,0,1.14,.135*d,3.41,.227,.127,.62*d);
       box(0x5b3523,d*1.17,2.883,.324,.094,.091,.97);
       for(const y of [.37,1.95,2.709])post(0x8c693e,d*1.17,y,0,.121,.121,.227)
     }
     box(0x682b20,0,.624,.263,3.368,.218,.113)
   });
   const lanes=[-1,1].map((d,i)=>{
     const lamp=paperLamp(bar,d*1.17,2.478,.681,0xffc263);lampAura(lamp,1.76).material.opacity=.48;
     fringe(lamp,({post,add})=>{
       for(let n=0;n<7;n++)add(new T.TorusGeometry(.182,.0045,5,25).scale(1,1.461,1),0x963e17,0,0,0,0,n*PI/7);
       for(const y of [-.222,.222])post(0xa56431,0,y,0,.136,.136,.024);
       post(0xae351a,0,-.398,0,.014,.05,.32);
       post(0xe3ad65,0,-.303,0,.036,.037,.038)
     });
     return {d,man:cast.crowd[i*2],last:-30,lamp}
   });
   const beam=group('桥栏 · 坠下的横木',1.32,2.828,-1.024);
   timber(beam,({box,post})=>{
     box(0xb8632f,-1.277,0,0,2.975,.168,.205);
     box(0x69452a,-1.386,-.042,.103,2.716,.021,.014);
     for(const x of [-.18,-.264,-2.38,-2.464])box(0x9b2618,x,0,0,.065,.197,.229);
     post(0xca984d,0,0,.064,.064,.061,.234,PI/2)
   });
   box(root,0x5e351e,1.32,1.457,-1.158,.141,2.98,.123);
   const tail=group('散开的红布',-2.4,0,.104,beam);
   fringe(tail,({box})=>{
     for(let j=-1;j<=1;j++)box(j?0xba3616:0x93281a,.047*j,-.19,0,.041,.48+.09*j,.024,.082*j)
   });
   const chips=Array.from({length:11},(_,i)=>box(root,i%2?0xe3af69:0x98522b,0,0,0,.028,i%2?.112:.072,.014));
   const {actors}=cast,here=V();
   let away=0,direction=-1;
   return (m,t,p,dt)=>{
     const touch=m.phase==='touch',turning=m.phase==='blocked'||m.done;
     const u=m.done?1:turning?smooth(m.progress):0;
     if(m.done)away+=dt;
     const since=m.time-m.shotAt+away;
     const side=m.sway,shot=m.shotSide||-1;
     const rideOn=smooth(away/2.74);
     const z=.42-.637*(turning?1:smooth(m.part?1:.61*m.age/2.69)*(touch?0:1))+1.47*rideOn;
     const duck=m.bend,stagger=sin(f(since/.57)*PI);
     pair(t,dt,.204*sin(PI*u),.198,z,-3.056*u,turning?.72:0,
       {bridging:true,belt:touch?m.progress:null,guard:!touch,side:side-.221*stagger*shot,clasp:m.clasp,duck:1.27*duck+.19*stagger});
     actors.tick(dt);actors.effects.visible=!touch;
     for(const q of lanes){
       const {d,man,lamp}=q;
       lamp.rotation.z=.063*sin(t*2.746+d);
       if(touch){man.root.visible=false;continue}
       const firing=d===shot&&q.last!==m.shotAt&&since<.34;
       if(firing)q.last=m.shotAt;
       const past=m.time+away-q.last,load=f((past-.24)/2.41);
       const near=(d===m.side?smooth(m.age/.79):0);
       place(man.root,3.193*d,.246,-.93,atan2(-3.193*d,.918+z));
       man.pose({time:t,move:0,pitch:.261-.41*(1-near)*smooth(past/.51),
          fire:sin(PI*f(past/.37)),reload:load,cover:.49*(1-near)*(1-stagger)});
       if(firing){
         const from=man.muzzle();
         if(m.hitWood)local(.414,2.663,-1.024,here);
         else local(.22*d,2.334,z+.031,here);
         actors.shot(from,here,false);
         if(m.hitWood)actors.hit(here,false,d)
       }
     }
     const drop=turning?1:m.part?smooth(m.age/2.53):0;
     beam.rotation.z=-1.174+1.255*drop+(m.hitWood?.082*sin(37*since)*Math.exp(-since*4):0);
     tail.rotation.z=-beam.rotation.z+.46*sin(14*drop);
     for(const [i,chip] of chips.entries()){
       if(!(chip.visible=m.hitWood&&since<.71))continue;
       chip.position.set(.452+(.381+1.22*cos(i*4.57))*since,2.68+(.61+i*.11)*since-5.11*since**2,-.97+(.37+i*.305)*since);
       chip.rotation.set(13*since+i,5*i,18*since)
     }
     const small=f((1.44-cam.aspect)/.72);
     if(touch){
       const y=horse.saddleY+.198;
       view(m,[1.003+.136*small,y+.255,.594],[.274,y+.117,.331],41,.21)
     }else{
       direction+=((turning?0:m.side)-direction)*(1-Math.exp(-dt*5.4));
       const sideView=(.87+.425*small)*direction;
       view(m,[.046*direction+1.77*u,2.652+.29*u+.119*duck,z+3.638+.558*u+1.172*small],
         [sideView,1.73+.144*duck-.21*u,-.633+1.26*rideOn],54+5*small,.26,.024*side-.042*stagger*shot)
     }
   }
 }
 function folio(){
   root.position.y+=1.03;root.updateMatrixWorld(true);
   box(root,0x776e5e,0,-.146,-.51,9.37,.341,8.81);
   for(let i=0;i<8;i++)box(root,i%2?0x868075:0x787366,0,.031,-4.14+i*1.11,9.32,.019,1.094);
   const page=canvas(256,341,(ctx,w,h)=>{
     ctx.fillStyle='#ead6a1';ctx.fillRect(0,0,w,h);
     ctx.strokeStyle='#b67c55';ctx.lineWidth=2;
     for(let j=0;j<8;j++)ctx.strokeRect(12+j*29,16,29,h-32);
     ctx.fillStyle='#472819';ctx.font='bold 83px serif';
     for(let i=0;i<2;i++)ctx.fillText('太平'[i],88,142+i*96);
     for(const x of [21,51,196,223])for(let j=0;j<46;j++)ctx.fillRect(x,25+6.5*j,11+4*sin(j*2.7+x),2);
     ctx.strokeStyle='#ae2b18';ctx.lineWidth=5;ctx.strokeRect(153,244,48,53)
   });
   const paper=group('靴上的书页');
   card(paper,page,0,0,0,.237,.328);
   const hole=oval(paper,0x402e1b,-.018,.012,.002,.017,.013,.003);
   const pale=use(new T.MeshStandardMaterial({color:0xd2be8e,side:T.DoubleSide}));
   const planes=use(new T.PlaneGeometry(.263,.326));
   for(let j=0;j<76;j++){
     const x=3.46*sin(j*17.2),z=2.56*cos(j*2.33)-1.51;
     const q=j%4?mesh(root,planes,pale,x,.046+.003*(j%7),z):card(root,page,x,.062,z,.24,.34);
     q.rotation.set(-PI/2,0,j*1.67)
   }
   box(root,0x713320,.97,1.64,-1.83,.32,3.66,.32);
   box(root,0x472517,0,3.35,-1.83,4.75,.371,.366);
   const burn=oval(root,0x251b14,.953,1.39,-1.662,.029,.034,.016);
   const mark=line(root,0xdbc07f,[[2.73,1.08,1.94],[1.86,1.21,.178],[.956,1.39,-1.652]],.009);
   return (m,t,p,dt)=>{
     const q=smooth(m.turn),past=m.phase==='turn',drop=past?f(m.age,0,1.26):0;
     const x=.36-.87*q,z=.42-.427*q;
     pair(t,dt,x,.066,z,1.46*q,q>0&&q<1?.67:0,{reach:m.reach,guard:past,side:1});
     paper.position.set(.928+.024*sin(t*7)+.11*q,.947+.028*sin(t*4)+.22*q-1.098*drop,.59-.42*q-.95*drop);
     paper.rotation.set(-.26+.13*cos(t*4)-1.31*drop,.88+.91*drop,.23*sin(t*4)+drop*4.82);
     hole.visible=burn.visible=past;mark.visible=past&&m.age<.128;
     if(m.phase==='fly'){
       const a=smooth(m.progress);
       view(m,[1.832-.423*a,1.382-.153*a,1.39-.425*a],[.928,.96,.59],47-10*a,.17)
     }else view(m,[2.63,1.71+.495*q,2.23],[.046,1.23,.057],54,.27,.06*sin(PI*q))
   }
 }
 function hem(){
   const wall=group('南墙');
   box(wall,0x8a422e,-1.99,1.97,0,.41,4.31,11);
   box(wall,0x625d4e,-1.876,.21,0,.4,.461,11);
   const head=king.root.getObjectByName('夏朝冠 · 朱纬金顶').parent;
   const ribbon=group('金纹旗',-.896,1.95,-2.29,wall);
   rod(ribbon,0x542f24,0,-.41,0,.047,3.41);
   oval(ribbon,0xc69039,0,1.33,0,.085,.163,.085);
   const pattern=canvas(384,470,(ctx,w,h)=>{
     ctx.fillStyle='#26354a';ctx.fillRect(0,0,w,h);
     ctx.strokeStyle='#d9ad58';ctx.lineWidth=13;ctx.strokeRect(12,12,w-24,h-24);
     ctx.lineWidth=5;ctx.strokeRect(28,28,w-56,h-56);
     for(let j=0;j<10;j++){
       ctx.beginPath();ctx.arc(w/2+72*cos(j*PI/5),h/2+72*sin(j*PI/5),48,0,2*PI);ctx.stroke()
     }
   });
   card(ribbon,pattern,.484,.54,0,.91,1.128);
   // The same two redcoats and their weapons as at the gate. These
   // are stage poses only. Leave their combat records alone.
   const patrol=[cast.crowd[0],cast.crowd[2]];
   const glance=barrel=>{barrel.rotation.z-=.14};glance.gaze=.046;
   const a=hand(root,true),b=hand(root,false),palms=[a,b];
   const weave=canvas(192,182,(ctx,w,h)=>{
     ctx.fillStyle='#fff2d7';ctx.fillRect(0,0,w,h);
     ctx.fillStyle='#78452521';
     for(let i=0;i<w;i+=3){ctx.fillRect(i,0,1,h);ctx.fillRect(0,i,w,1)}
     ctx.fillStyle='#704c2f7d';ctx.fillRect(0,11,w,2);
     for(let i=0;i<w;i+=7)ctx.fillRect(i,7,4,1)
   });
   const linen=use(new T.MeshStandardMaterial({map:weave,side:T.DoubleSide,roughness:1}));
   // Start as a continuous hem. Each row stays joined until the rip
   // reaches it. Bunch the free end across the palm on the way up.
   function shred(d){
     const g=group('里衣'),o=mesh(g,new T.PlaneGeometry(1,1,14,26),linen);
     o.frustumCulled=false;
     const geo=o.geometry,attr=geo.attributes.position,uv=geo.attributes.uv;
     g.fold=(pull,press)=>{
       for(let i=0;i<attr.count;i++){
         const u=uv.getX(i),v=uv.getY(i);
         const tear=smooth((pull-v*.76)/.24);
         const fray=.005*sin(v*157)*tear;
         const x=.164*u+(1-u)*(tear*(.123*pull+fray)-.123*pull)-.082;
         const y=.141*(.61-v)-.034*sin(u*PI)*(1-pull)-.062*v*tear*(1-u);
         const z=.009*sin(17*u+.9*v)*(1+press)+.026*(1-u)*v*(1-.5*press);
         attr.setXYZ(i,d*x,y,z)
       }
       attr.needsUpdate=true;geo.computeVertexNormals()
     };
     return g
   }
   for(const h of palms)rod(h.arm,0x2d3939,0,.45,0,.109,.635,.059);
   const rags=[shred(-1),shred(1)];
   const stain=oval(rags[1],0x854838,-.031,.024,.016,.017,.006,.001);
   const cheek=V(),lips=V();
   pillion.respond(null);
   return (m,t,p,dt)=>{
     const a=m.phase,inspect=a==='threads',wipe=a==='wipe',hold=m.progress;
     ribbon.rotation.y=.12+.21*sin(t*2.17);
     const passing=a==='relief',age=m.age+m.beforeShot;
     const check=m.spent?smooth(m.age/.49)*(1-smooth((m.age-1.92)/.62)):0;
     for(let i=0;i<patrol.length;i++){
       const man=patrol[i],x=m.march*(4.85+1.39*i)-.29-1.09*i;
       if(!inspect&&(!passing||m.changed)){man.root.visible=false;continue}
       const turn=atan2(-.39-x,3.47+i*.44);
       place(man.root,x,0,-2.22-.77*i+smooth(f(m.march,.48,.98))*1.12,lerp(1.49,turn,check));
       glance.yaw=-.42*(1-check)*sin(m.march*PI);
       man.pose({time:t*.72,move:inspect?0:lerp(.49,.079,check),pitch:lerp(-.29,-.07,check),work:glance})
     }
     if(inspect||a==='relief'){
       king.root.visible=false;
       for(let i=0;i<2;i++)rags[i].visible=palms[i].arm.visible=false;
       const focus=inspect?smooth(hold):1-smooth(age/1.21);
       const step=inspect?0:smooth(hold),lean=inspect?0:smooth(age/1.42)*(1-step);
       view(m,[-.13-.61*step,1.61+.28*focus-.49*lean,1.27-1.58*focus-step*1.14],
         [-.42+1.07*lean,1.53+.897*focus-.414*lean,-2.21],51-15*focus,.36);
       return
     }
     const see=wipe?smooth(m.age/.91):0,k=wipe?1:smooth(hold);
     const press=wipe?smooth(hold/.51)*(1-smooth((hold-.78)/.22)):0;
     place(king.root,.081,0,-.46,-.23);
     const rest=smooth(f(hold,.28,.51))*(1-smooth(f(hold,.64,.93)));
     const wince=wipe?rest:0,voice=1-smooth(f(m.age,.57,1.52));
     king.pose({time:t,down:.063+.033*press+.011*sin(t*4.37),look:-.034-.11*(1-see)});
     head.userData.sculpt?.act({t,worry:.48,open:.037+.032*sin(t*4.4)+voice*(.13+.083*sin(m.age*17)),
       blink:max(.22+.093*sin(t*4),wince),tight:.37,grief:.16,heat:.37,look:.18-.51*(1-see),up:-.41+.33*see});
     head.getWorldPosition(cheek);root.worldToLocal(cheek);
     head.localToWorld(lips.set(.028+.012*sin(hold*PI*4),-.089,.125));root.worldToLocal(lips);
     for(let i=0;i<2;i++){
       const d=i*2-1,o=rags[i],h=palms[i];
       h.arm.visible=o.visible=!wipe||i===1||see<1;
       if(!o.visible)continue;
       o.fold(k,press);
       const lowering=i?0:see;
       o.position.set(lerp(d*(.082+.123*k),lips.x,press),
         lerp(1.187+.009*sin(t*7)*k-.34*lowering,lips.y,press),lerp(.378,lips.z,press));
       o.rotation.set(-.11,.17*d*press,-d*.21*press);
       o.scale.set(1-.36*press,1-.38*press,1);
       h.arm.position.copy(o.position);h.arm.position.x+=d*(.086-.032*press);
       h.arm.position.y-=.047;h.arm.position.z+=.046;
       h.arm.rotation.set(2.14,1.16*d,-d*.48);h.grip(.72+.14*k)
     }
     stain.visible=hold>.72&&wipe;
     view(m,[-.038,lerp(1.436,cheek.y+.023,see),lerp(.96,cheek.z+.802,see)],
       [cheek.x*see,lerp(1.23,cheek.y-.048,see),lerp(.354,cheek.z,see)],54-13*see,.15)
   }
 }
 function hoofback(){
   const surface=nearWater('bridge');
   causeway(true);
   // The second ripple starts in the dark gap between two stands of
   // reeds. The right bank has an actual edge; no horizon on the grass.
   fringe(root,({orb,box,post,add})=>{
     for(let i=-21;i<=21;i++){
       if(Math.abs(i)<=2)continue;
       const x=i*.69,z=-7.23+.34*cos(i*7.49);
       orb(i%2?0x354043:0x283a39,x,.084,z,.76,.276+.114*sin(i*4),.62);
       orb(0x596144,x+.37,.39,z,.53,.14,.36);
       for(let j=0;j<8;j++){
         const a=i*8+j,h=.43+.39*cos(8*a);
         add(new T.ConeGeometry(.036,h,4),j%2?0x606044:0x85815f,
           x+.41*sin(a*3),.27+h*.36,z+.33*sin(6*a),0,0,.56*cos(a*3.81))
       }
     }
     for(let i=0;i<12;i++){
       const x=3.23+i*.35,z=-5.68+.087*sin(3*i);
       orb(0x272e31,x,.116,z,.43,.165,.44)
     }
     // The keel of the boat Shunzi saw overturned at the landing.
     orb(0x4c3529,4.99,.063,-5.34,1.96,.64,.57);
     box(0x73563a,4.99,.689,-5.34,2.041,.057,.13);
     for(let i=-3;i<=3;i++){
       const q=Math.sqrt(1-(i*.26)**2);
       box(0x241f1a,4.99+i*.51,.061,-5.34,.066,q*1.147,q*1.142)
     }
     for(const x of [-3.6,-1.68,1.67,3.56,7.6]){
       post(0x2a261f,x,.616,-6.32,.062,.087,1.38);
       post(0x645640,x,1.13,-6.32,.096,.098,.15)
     }
   });
   const reeds=group('背风的芦花',4.81,.042,-4.92);
   fringe(reeds,({post,add,orb})=>{
     for(let j=0;j<86;j++){
       const side=j%2?1:-1,x=side*(.6+.73*(1+cos(j*2.4))),z=sin(j*3.67)*.41;
       const y=.56+.42*(1+cos(j*2.21))+.18*Math.abs(x);
       const a=.27*sin(j*16),col=j%3?0x78754b:0x373e28;
       add(new T.CylinderGeometry(.009,.023,y,5),col,x,y/2,z,0,0,a);
       if(j%3)orb(j%4?0xc0ad7e:0x94825a,x-a*y*.55,y,z,.025,.131,.033);
       for(let i=0;i<2;i++){
         const w=.31+.38*sin(j+i*.51),l=Math.abs(w)+.46;
         add(new T.ConeGeometry(.044,l,5),i?0x767039:0x435131,x-w*.14,y*.36,z-.12*i,.18,0,w*(i?1:-1))
       }
     }
   });
   const rushes=group('近岸',2.48,.09,4);
   fringe(rushes,({orb})=>{
     for(let j=0;j<20;j++)orb(j%2?0x425049:0x637142,sin(j*3)*.77,0,.85*cos(j*1.11),.16,.011,.165)
   });
   return (m,t,p,dt)=>{
     const z=3.78-m.z,age=m.time-m.acrossAt,localAge=m.time-m.stepAt;
     const listening=smooth((m.time-1)/3.36);
     pair(t,dt,0,.197,z,0,m.pace,{side:.66*listening});
     surface(t,3.05,1.65-m.stepZ,localAge,4.86,-3.88,age);
     reeds.rotation.z=.012*sin(t*1.71)+.073*sin(age*15)*Math.exp(-age*2.95);
     rushes.position.y=.095+.008*cos(t*3);
     const portrait=1-f(cam.aspect,.58,1.44);
     const focus=1.52+listening*.57;
     // Keep our parapet at the left edge. Both wakes stay in frame
     // during the comparison, even if the player pauses between steps.
     view(m,[1.12+.155*listening,3.23+.78*portrait,z+2.58+portrait],
       [focus+.22*portrait,1.05,-1.72],62,.42)
   }
 }
 function token(){
   const shimmer=nearWater('willow'),palm=hand(root,false),other=hand(root,true);
   const pivot=group('小指上的绳圈'),pass=group('顺子的腰牌',0,-.177,0,pivot);
   // Two scrapes of light, from the same low sky as the western pond.
   // Willow leaves float on the surface. No collision with the hand.
   const leaves=[];
   for(let i=0;i<11;i++){
     const side=i%2?1:-1,z=-1.87+i*.203;
     const leaf=group('落叶',side*(.273+.42*(1+cos(7.73*i))),.061,z);
     const length=.061+.052*(1+sin(8*i));
     const mat=use(new T.MeshStandardMaterial({side:T.DoubleSide,color:[0x94864d,0x86844d,0x736932][i%3]}));
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute([
       0,.002,-length, .009,.001,0, 0,.005,.015,
       0,.005,.015, .009,.001,0, -.014,.01,.047,
       0,.002,-length, 0,.005,.015, -.017,0,-.009,
       0,.005,.015, -.014,.01,.047, -.017,0,-.009],3));
     g.computeVertexNormals();mesh(leaf,g,mat);
     line(leaf,0xd1ae73,[[0,.003,-length],[0,.006,.015],[-.02,.012,.053]],.00096);
     leaves.push(leaf)
   }
   // The part of the coat the left hand lifts. Curve the opening
   // around the waist so the tag really slips behind the edging.
   for(const h of [palm,other]){
     const sleeve=h.arm;
     rod(sleeve,0x2c3736,0,.342,0,.102,.33,.066);
     rod(sleeve,0x252e30,0,.184,0,.068,.012,.068);
     rod(sleeve,0x283333,0,.62,0,.139,.25,.098);
     rod(sleeve,0x4a5348,0,.166,0,.065,.003,.065)
   }
   const coat=group('袍襟'),lapel=group('滚边',0,0,0,coat);
   const rim=[[-.527,-.092,.014],[-.22,.018,.074],[-.092,.044,.084],[.017,.023,.102],[.175,.013,.052],[.56,-.071,.012]];
   const seam=new T.CatmullRomCurve3(rim.map(x=>V(...x)));
   const edge=new T.PlaneGeometry(1,1,32,6),a=edge.attributes.position;
   for(let i=0;i<=32;i++){
     const q=seam.getPoint(i/32);
     for(let j=0;j<=6;j++)a.setXYZ(j*33+i,q.x,q.y-.081*j-.15*max(j-3,0),q.z-.0026*j*j+.003*sin(2.45*i)*j)
   }
   edge.computeVertexNormals();
   const silk=canvas(768,360,(c,w,h)=>{
     c.fillStyle='#334247';c.fillRect(0,0,w,h);
     for(let j=0;j<h;j+=2){
       c.fillStyle=j%4?'#999d9517':'#0207121e';c.fillRect(0,j,w,1)
     }
     for(let i=0;i<w;i+=3){
       c.fillStyle=i%6?'#1415162b':'#c5c6b117';c.fillRect(i,0,1,h)
     }
     const shadow=c.createLinearGradient(0,0,0,h);
     shadow.addColorStop(0,'#160e0ac3');shadow.addColorStop(.125,'#160e0a14');
     shadow.addColorStop(.58,'#10212772');shadow.addColorStop(1,'#1c1613c9');c.fillStyle=shadow;c.fillRect(0,0,w,h)
   });
   mesh(lapel,edge,use(new T.MeshStandardMaterial({map:silk,side:T.DoubleSide})));
   for(const [dy,r,col] of [[0,.009,0x212928],[-.005,.003,0xb78947],[-.016,.005,0x5c674e],[-.025,.003,0x151f20]]){
     mesh(lapel,new T.TubeGeometry(seam,36,r,9,false),col,0,dy,dy?-.28*dy:0)
   }
   for(let i=0;i<3;i++){
     const g=group('盘扣',.079-i*.058,-.05-.088*i,.095-.007*i,lapel);
     line(g,0x181d1c,[[-.052,-.025,0],[-.004,.016,.006],[.008,0,.007],[-.035,-.01,0]],.005);
     oval(g,0xaf7740,.006,0,0,.013,.012,.014)
   }
   oval(coat,0x263532,0,-.138,-.155,.57,.29,.128);
   line(coat,0x303933,[[-.343,.009,-.061],[-.24,.04,-.029],[.069,.123,-.101],[.312,.074,-.079]],.013);
   const token=canvas(174,324,(ctx,w,h)=>gardenPass(ctx,w,h,'順 子'));
   box(pass,0x654628,0,0,0,.083,.144,.011);
   card(pass,token,0,0,.0058,.082,.144);
   mesh(pass,new T.TorusGeometry(.012,.003,6,18),0xbc8a46,0,.071,0);
   const cord=0xac3d21;
   // Anchor the loop on the little finger, rather than relying on the
   // portrait on the tag and a separate fist coinciding in projection.
   line(pivot,cord,[[-.009,-.071,.001],[-.014,.003,.003],[-.011,.014,0],[0,.02,-.003],[.011,.017,0],[.012,.007,.014],[.006,-.038,.014],[0,-.1,0]],.0022);
   line(pivot,0x812018,[[-.009,-.071,.001],[.003,-.095,-.002],[.004,-.098,.003],[-.005,-.099,.004],[0,-.092,0]],.0025);
   for(let j=0;j<4;j++)line(pass,j%2?cord:0x85281c,[[0,.075,.002],[.004,.059,.008],[-.01+j*.004,.045,.012]],.00127);
   const spray=group('落水'),beads=[];
   for(let i=0;i<26;i++)beads.push(oval(spray,i%3?0xbbcaca:0x719193,0,0,0,.004,.013,.004));
   function wrist(x,y){
     const z=V().crossVectors(x,y).normalize();y.normalize();x.crossVectors(y,z);
     return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
   }
   const right=wrist(V(-.34,.17,.93),V(.77,-.41,.49));
   const left=wrist(V(-.4,.09,-.92),V(-.76,-.55,.37));
   const roll=new T.Quaternion(),point=V(),axis=V(1,0,0),loop=V(),spot=V(),off=V();
   return (m,t)=>{
     const k=smooth(m.weight),a=m.phase==='release'?m.age:0;
     const toss=m.toss===2?a:0,stash=m.toss===1?a:0;
     const drop=toss?m.fall:0,impact=toss-.828;
     const flick=smooth(f(toss,.03,.39)),open=smooth(f(toss,.245,.55)),back=smooth(f(toss,.725,2.52));
     const lift=smooth(f(stash,.025,.873)),draw=smooth(f(stash,.47,1.277));
     const slip=smooth(f(stash,1.037,1.734)),pat=smooth(f(stash,1.718,2.461));
     const cover=pat*.89+.09*sin(6.1*stash)*pat;
     const shock=m.phase==='hesitate'?sin(21.2*m.age)*Math.exp(-2.6*m.age):0;
     const dy=.0023*sin(4.5*t)+.012*shock;
     const pitch=-.54-.199*k-.544*draw;
     const x=.038-.062*k-.055*flick+.002*sin(3.1*t),y=1.394-.406*k+dy+.064*flick;
     const z=.179-.386*k-.056*flick;
     roll.setFromAxisAngle(axis,pitch);
     // Withdraw to a point over the lap, then lower the wrist under the
     // welt. The thumb comes back out to smooth the folded cloth.
     coat.visible=other.arm.visible=stash>.09;
     coat.quaternion.copy(roll);coat.position.set(.018,.942,.468+.568*(1-draw));
     lapel.position.y=.027*pat-.021*slip;
     lapel.position.z=-.041*pat;
     other.arm.quaternion.copy(left);
     other.arm.rotateOnWorldAxis(off.set(0,0,1),-.57+.137*pat);
     other.arm.quaternion.premultiply(roll);
     point.set(-.211+.061*pat,.014-.014*pat,.122-.044*pat).applyQuaternion(roll);
     other.arm.position.copy(coat.position).add(point);
     other.grip(.32+.36*slip-.28*pat);
     point.set(-.009+.02*slip,.281-.229*slip,.043-.027*slip).applyQuaternion(roll).add(coat.position);
     loop.set(x,y+lift*.11,z+.095*lift).lerp(point,draw);
     pivot.position.copy(loop);
     palm.arm.quaternion.copy(roll).multiply(right);
     palm.arm.rotateY(.16-.334*k-.55*open+.41*pat);
     off.set(.026-.012*open,-.088-.018*open,-.036).applyQuaternion(palm.arm.quaternion);
     palm.arm.position.copy(loop).sub(off);
     const out=smooth(f(stash,1.633,1.934)),press=smooth(f(stash,1.931,2.46));
     point.set(.033*cover,.09*out-.144*press,.123*press).applyQuaternion(roll);
     palm.arm.position.add(point);
     palm.arm.position.x+=.174*drop-.138*back;
     palm.arm.position.z+=.167*drop+.237*back;
     palm.arm.position.y+=.104*drop-.485*back;
     palm.grip(.424+.084*k+.106*lift-.442*open+.21*back-.382*pat,false,.41+.46*open);
     pivot.visible=impact<.149&&stash<1.69;
     pivot.rotation.set(pitch+.074-.83*drop, .14*sin(t*1.54)+.052+drop*3.89,
       -.087+.064*sin(t*2.77)+.074*lift-.143*flick-1.68*drop);
     // The free flight begins only once the finger has opened. Keep
     // the eyelet and both ends of the string on the tumbling wood.
     if(drop){
       // Rotate about the centre of mass, not the knot. The reflected
       // centre and the spray meet at the same point when it hits.
       point.set(0,-.177,0).applyQuaternion(pivot.quaternion);
       off.set(0,-.177,0).applyQuaternion(roll);
       pivot.position.add(off);
       pivot.position.x=lerp(pivot.position.x,-.221,drop);
       pivot.position.z=lerp(pivot.position.z,-.512,drop);
       pivot.position.y=lerp(pivot.position.y,.083,drop*drop)-max(impact,0)*3.77;
       pivot.position.sub(point)
     }
     const follow=smooth(f(toss,.37,1.07));
     const eyeY=1.618-.09*k+.028*lift,eyeZ=.681-.127*k+.111*draw;
     const focusX=lerp(x,-.221,follow)+.026*draw;
     const focusY=lerp(lerp(y-.093,.925,draw),.083,follow);
     const focusZ=lerp(lerp(z+.063,.414,draw),-.519,follow);
     view(m,[.005,eyeY,eyeZ],[focusX,focusY,focusZ],48-8.74*k+7.65*draw-4*follow,.074);
     spot.set(0,-.177,0).applyQuaternion(pivot.quaternion).add(pivot.position);
     const mirror=f((eyeY-.056)/(eyeY-.112+max(spot.y,.056)));
     shimmer(t,-.221,-.512,impact<0?10:impact,lerp(.005,spot.x,mirror),lerp(eyeZ,spot.z,mirror),
       (1-follow*.43)*(1-draw)*(impact<0?.51:0));
     spray.visible=impact>0&&impact<.616;
     if(spray.visible)for(let i=0;i<beads.length;i++){
       const d=impact-.01*(i%5),h=(1.184+.96*cos(2.891*i))*d-4.36*d*d;
       const r=.034+.76*d*(.87+.46*cos(i*5.3));
       const o=beads[i];o.visible=h>0;
       o.position.set(-.221+r*sin(i*2.4),.062+h,-.512+r*cos(i*2.4));
       o.rotation.z=-.69*sin(i*2.4)*(1-5*d)
     }
     for(let i=0;i<leaves.length;i++){
       const q=leaves[i],u=impact-Math.hypot(q.position.x+.221,q.position.z+.512)/.63;
       const bob=u>0?sin(31*u)*Math.exp(-3.7*u):0;
       q.rotation.set(.086*bob,i*2.819+.184*sin(t*.48+i),.05+.25*bob);
       q.position.y=.061+.007*bob
     }
   }
 }
 function circle(){
   // Face down the open strip beside the east wall. The bearing of the
   // last approach cuts straight into the plaster at the next corner.
   root.rotation.y=0;
   root.position.x-=2.62;
   root.position.y=nav.floor(root.position.x,root.position.z)+.046;
   root.updateMatrixWorld(true);
   const lamps=[],lit=use(new T.MeshBasicMaterial({color:0xffcb71})),out=ink(0x592319);
   const timber=0x703423,beam=0x8d492a,edge=0x3b2823,brass=0xb48748;
   // Pots of light are painted only on the planks and screen. Four
   // changing scene lights used to recompile the materials of the garden.
   const pool=canvas(96,96,(ctx,w,h)=>{
     const glow=ctx.createRadialGradient(48,48,0,48,48,48);
     glow.addColorStop(0,'#ffb75c');glow.addColorStop(.3,'#f79444b3');glow.addColorStop(.76,'#d752142b');glow.addColorStop(1,'#d7511100');
     ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)
   });
   function spill(w,h,x,y,z){
     const m=use(new T.MeshBasicMaterial({map:pool,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
     const o=mesh(root,new T.PlaneGeometry(w,h),m,x,y,z);o.castShadow=o.receiveShadow=false;
     return o
   }
   const wash=spill(4.04,3.89,-1.312,2.16,-3.71);wash.rotation.y=PI/2;
   const deck=spill(4,5.31,.66,.029,-3.78);deck.rotation.x=-PI/2;
   fringe(root,({box,post})=>{
     box(0x696455,.651,-.38,-3.14,4.45,.76,15.8);
     for(let i=0;i<14;i++)box(i%2?0x8a8277:0x81776e,.651,0,3.9-i*1.098,4.45,.038,1.068);
     box(0x813c24,-1.46,1.93,-3,.262,3.86,15.8);
     box(edge,-1.43,3.88,-3,.42,.12,15.8);
     box(0x524e44,-1.38,.217,-3,.367,.564,15.8);
     for(let j=0;j<6;j++){
       const z=3.93-j*2.55;
       box(timber,-1.344,1.94,z,.181,3.85,.16);
       post(timber,2.63,.474,z,.091,.091,1.02);
       post(brass,2.63,.91,z,.094,.094,.052);
       post(beam,2.63,1.02,z,.069,.099,.137)
     }
     for(const y of [.196,.758])box(beam,2.63,y,-2.42,.123,.093,12.9);
     box(edge,.151,3.43,-3.83,4.43,.11,.386);
     box(beam,.15,3.34,-3.83,4.32,.13,.211);
     box(brass,.15,3.35,-3.715,4.27,.021,.017);
     for(const d of [-1.11,1.96]){
       post(timber,d,1.61,-3.83,.111,.13,3.417);
       post(edge,d,.16,-3.83,.182,.209,.36);
       for(const y of [.34,2.98,3.104])post(brass,d,y,-3.83,.144,.144,.044)
     }
   });
   for(let i=0;i<4;i++){
     const lamp=paperLamp(root,-.643+.651*i,2.81,-3.831);
     const aura=lampAura(lamp,1.72);aura.position.z=.023;
     lamps.push({lamp,globe:lamp.children[0],aura});
     rod(lamp,brass,0,-.266,0,.073,.034);
     rod(lamp,0xbd3a1a,0,-.386,0,.028,.203,.052);
     rod(lamp,brass,0,-.309,0,.039,.022);
     rod(lamp,0x31221d,0,.44,0,.01,.18);
     for(const y of [-.157,.159]){
       const hoop=mesh(lamp,new T.TorusGeometry(.146,.006,5,24),brass,0,y,0);
       hoop.rotation.x=PI/2
     }
   }
   const man=cast.crowd[0],{actors}=cast;
   let last=-36;
   const target=V();
   return (m,t,p,dt)=>{
     const count=m.gap?0:m.count+1;
     for(const [i,o] of lamps.entries()){
       const on=i<count;
       o.globe.material=on?lit:out;
       o.lamp.rotation.z=.046*sin(2.9*t+i*.91);
       o.aura.visible=on;o.aura.material.opacity=.63+.076*sin(6.9*t+i)
     }
     wash.material.opacity=count?.48+.071*count:0;deck.material.opacity=.099*count;
     const u=smooth(f(m.z,0,4)),ride=m.mounted,breath=sin(t*2.844);
     const z=2.64-m.z,h=(ride?2.37:1.58)+.017*breath;
     const duck=u*(1-f(m.z,6,8)),firing=m.firedAt!=null&&last!==m.firedAt;
     const step=.059*sin(m.z*4.4),shift=.083*sin(m.z*2.73);
     if(ride){
       place(horse.g,.065+shift,.027,z-.21,PI);
       horse.pose(dt,m.moving?.644:.02,t,{ride:true,rest:false,floor:()=>0});
       horse.head.rotation.y+=.167-.088*duck;
       horse.neck.rotation.x+=.028+.219*duck
     }else horse.g.visible=false;
     // A false start draws one shot across the path. The cost is
     // lost time and pursuit, never an invisible wound.
     if(firing)last=m.firedAt;
     const elapsed=m.time-last,stagger=sin(PI*f(elapsed/.43));
     actors.tick(dt);actors.effects.visible=true;
     place(man.root,3.53,-.046,-6.31,atan2(-3.27,6.31+z)+1.02*smooth(f(elapsed,1.1,1.74))*smooth(f(m.age,3.47,4.38)));
     man.pose({time:t,move:0,pitch:.063-.416*smooth(f(elapsed,.32,.77)),
       fire:sin(PI*f(elapsed/.36)),reload:f((elapsed-.36)/2.7),cover:.172});
     if(firing){
       local(-1.3,1.87,-2.16,target);
       actors.shot(man.muzzle(),target,false);actors.hit(target,false,1)
     }
     const recoil=cast.options?.bob===0?0:stagger;
     view(m,[.246+shift,h-.278*duck+step-.069*recoil,z],
       [.41,h+(ride?.245:.619)*(1-u)-.33*u,z-4.19],59+9*u,.32,.023*sin(m.z*3.83)-.017*recoil)
   }
 }
 function bank(m){
   // The dry ledge southeast of the original ford. The party remains on
   // the established route even while the camera remembers the crossing.
   root.position.set(2050.03,.146,967.68);
   root.rotation.y=-.78;root.updateMatrixWorld(true);
   const dock=group('趸板',-.24,-.081,.05);
   for(let i=-5;i<=5;i++)box(dock,i%2?0x73583d:0x805e40,.043*cos(i),0,i*.286,4.23,.149,.281);
   for(const d of [-1.93,1.89])for(const z of [-1.19,1.19]){
     rod(dock,0x503a2e,d,-.65,z,.143,1.65,.131,12);
     rod(dock,0x82614c,d,.179,z,.145,.025,.145,12)
   }
   const slab=group('旧石条',.64,0,-.16);
   box(slab,0x706c5d,0,.18,0,1.93,.36,.56);
   box(slab,0x868371,0,.399,0,1.97,.087,.61);
   for(const d of [-.8,-.26,.33,.87])box(slab,0x61634f,d,.398,.312,.026,.091,.01);
   const bucket=group('取水木桶',-1.134,0,.865);
   rod(bucket,0x735038,0,.221,0,.302,.44,.242,14);
   for(const h of [.084,.363])rod(bucket,0x353835,0,h,0,.258+.14*h,.038,.258+.14*h,14);
   const water=rod(bucket,0x81a09b,0,.443,0,.271,.009,.27,26);
   const drop=mesh(bucket,new T.TorusGeometry(.11,.008,4,24),0xb3c8c1,0,.455,0);
   drop.rotation.x=PI/2;
   const legTarget=V(),bodies=[foot.g,king.root.children[0]];
   const hooks=bodies.map(o=>o.userData.storyFoot);
   const grip=bodies.map(o=>o.userData.storyHold),wrist=V(),join=V();
   let reach=0,answer=0,breathing=0;
   for(const [i,o] of bodies.entries())o.userData.storyHold=(s,arm,pole)=>{
     grip[i]?.(s,arm,pole);
     // Elbows near the ribs, folded sleeves resting on the upper leg.
     arm.wrist.lerp(wrist.set(s*.189,1.037+breathing,.335),sit);
     if(s!==(i?-1:1))return;
     const weight=i?answer:reach;
     if(weight>0){
       local(.659+(i?.033:-.033),.642+(i?.023:-.015)+breathing,.39,join);
       arm.wrist.lerp(o.worldToLocal(wrist.copy(join)),weight);
     }
   };
   let sit=0;
   for(const [i,o] of bodies.entries())o.userData.storyFoot=(s,leg,pole)=>{
     hooks[i]?.(s,leg,pole);
     leg.foot.lerp(legTarget.set(s*.17,.588,.46+s*.075),sit);
     pole.lerp(legTarget.set(.156*s,.821,.62),sit)
   };
   exit=()=>{
     cast.ford.echo(false);
     for(const [i,o] of bodies.entries()){
       o.userData.storyFoot=hooks[i];o.userData.storyHold=grip[i]
     }
   };
   return (m,t,p,dt)=>{
     const recollect=m.phase==='lake';
     cast.ford.echo(recollect,m.time);
     if(recollect){
       root.visible=horse.g.visible=king.root.visible=foot.g.visible=false;
       const narrow=f((.89-cam.aspect)/.44);
       cam.position.set(1310.61-3.52*narrow,1.23+.04*sin(t*1.2),810.76+2.88*narrow);
       cam.lookAt(1316.28+.17*narrow,-.19,805.76+.245*narrow);cam.rotateY(-m.pan*.77);cam.rotateX(-m.tilt*.71);
       cam.userData.lens=cam.fov=48+32*narrow;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);return
     }
     root.visible=true;
     const sip=smooth(m.drink),small=f((1.27-cam.aspect)/.81);
     sit=smooth(m.sit);
     breathing=.006*sin(t*1.31);
     reach=smooth(m.palm*1.44)*sit;answer=smooth((m.palm-.33)*1.5)*sit;
     place(horse.g,-1.24,0,-.24,.10);
     horse.pose(dt,0,t,{ride:false,rest:false,floor:()=>0});
     // Reaching the bucket overrides the autonomous grazing animation.
     horse.neck.rotation.x=lerp(horse.neck.rotation.x,1.104+.012*sin(4*t),sip);
     horse.neck2.rotation.x=lerp(horse.neck2.rotation.x,.29,sip);
     horse.head.rotation.x=lerp(horse.head.rotation.x+.046*sin(t*2.3),-.34,sip);
     water.position.y=.443+sin(t*9)*.005*sip;
     drop.visible=sip>.94;drop.scale.setScalar(.16+2.13*(t*1.5%1));
     place(foot.g,.23,-.50*sit,.24-.21*sit,.15+.11*sit);
     foot.pose({time:t,dt:dt||.016,phase:0,speed:0,look:-.21+.55*reach,duck:.16*sit,lower:.015});
     place(king.root,1.02,-.49*sit,.26-.22*sit,-.1);
     pillion.respond(null);king.pose({mount:0,ride:false,time:t,down:.025+.012*sin(t)+.076*answer,look:answer?-.43*answer:undefined});
     const drift=smooth(f((m.age-1.7)/3.2))*answer*(.39-.26*small);
     view(m,[2.24-.14*sip-.54*drift,1.38-.48*sit+.018*sin(t),3.36+1.4*small-.8*drift],
       [-.18-.26*sip+.67*drift,1.02-.13*sit-.18*sip,.03+.17*drift],46+4*small,.47)
   }
 }
 // Brief first-person gestures, anchored to the same live bridle and hoof
 // that the player approached. No cut-scene state and no clock advance.
 let care=null;
 function tending(kind){
   root=group('枣红 · '+GardenBridle.words[kind],0,0,0,layer);
   const right=hand(root,false),left=hand(root,true);
   const forearms=[right,left],beans=[];
   for(const a of forearms){
     rod(a.arm,0x2f3c3b,0,.57,0,.095,.839,.063);
     rod(a.arm,0x414741,0,.159,0,.07,.014,.069)
   }
   let splinter=null,shoe=null,wrap=null,water=null,pinch=-1;
   if(kind==='bean')for(let i=0;i<12;i++){
     const x=i%4-1.5,z=Math.floor(i/4)-1;
     const seed=oval(right.arm,[0xd9b966,0x906530,0xd6b25f][i%3],x*.014,.008,z*.012,.007,.0043,.005);
     seed.material.emissive.setHex(i%3===1?0x442509:0x845218);
     beans.push(seed)
   }
   if(kind==='bean'||kind==='drink'){
     for(const h of forearms)h.palm.material.emissive.setHex(0x452911)
   }
   if(kind==='splinter'){
     splinter=group('蹄缝的木刺');
     const other=layer.getObjectByName('空鞍 · 失散的白马');
     if(other&&other.visible){
       other.visible=false;exit=()=>{other.visible=true}
     }
     box(splinter,0x996037,.013,0,0,.091,.019,.014).rotation.z=-.14;
     box(splinter,0xc18443,.039,.006,0,.047,.008,.009).rotation.z=.36;
     horse.body.traverse(o=>{
       if(o.name==='马蹄'&&o.parent.parent.parent.position.x>0&&o.parent.parent.parent.position.z>0)shoe=o
     })
   }
   if(kind==='blind'){
     wrap=cast.tracks.blind.clone();wrap.name='深蓝衣襟';
     wrap.visible=true;root.add(wrap)
   }
   if(kind==='drink'){
     water=group('掌中的水');
     oval(water,0x88a89d,0,0,0,.088,.012,.065);
     for(const sign of [-1,1])oval(water,0xd6e1c1,.045*sign,.008,0,.022,.002,.007)
   }
   const down=V(0,-1,0),focus=V(),pos=V(),axis=V(),anchor=V(),mouth=V(),probe=V(),worldTarget=V();
   function point(o,x,y,z,out=anchor){
     o.localToWorld(out.set(x,y,z));return root.worldToLocal(out)
   }
   function move(a,on,x,y,z,roll,grip,length=.104){
     a.arm.visible=true;
     axis.set(x,y,z).normalize();
     a.arm.position.copy(on).addScaledVector(axis,-length);
     a.arm.quaternion.setFromUnitVectors(down,axis);a.arm.rotateY(roll);a.grip(grip)
   }
   const up=V(),across=V(),basis=new T.Matrix4();
   function cup(wrist,side){
     up.set(0,side,0);across.crossVectors(axis,up).normalize();up.crossVectors(across,axis);
     wrist.quaternion.setFromRotationMatrix(basis.makeBasis(up,axis.negate(),across))
   }
   function frame(bond,t){
     const u=bond.progress,near=smooth(f(u,0,.29)),press=smooth(f(u,.31,.69)),late=smooth(f(u,.78,1));
     const bob=sin(u*PI*2),backoff=(1-near)+late*.92;
     root.position.copy(horse.g.position);root.quaternion.copy(horse.g.quaternion);
     root.updateMatrixWorld(true);
     foot.g.visible=cast.gun.root.visible=false;
     left.arm.visible=right.arm.visible=false;
     const feeding=kind==='drink'||kind==='bean';
     horse.neck.rotation.x=feeding?.22+.283*press+.022*bob:.071+.049*bob;
     horse.neck2.rotation.x=feeding?.07:.024;
     horse.head.rotation.x=feeding?-.222+.032*sin(u*29)*press:.043+.035*bob;
     horse.head.rotation.y=kind==='neck'?.23*press:kind==='drink'?-.215*near:.041*sin(u*PI*2);
     point(horse.head,0,-.432,.4,mouth);
     let width=43;
     if(kind==='neck'){
       // The two sweeps end on the withers, behind the leather strap.
       const sweep=.5+.5*sin(PI*3*u);
       point(horse.neck,.234+.041*(1-sweep),.149+.174*sweep,.202+.109*sweep);
       pos.copy(anchor);pos.x+=.29*backoff;pos.y-=.17*backoff;
       move(right,pos,-.36,.426,.62,.15,.119+.108*sweep);
       focus.set(.124,1.738,.811);eye.set(1.146,1.79,1.16);
       width=55
     }else if(feeding){
       const food=kind==='bean',v=food?.135:.109;
       pos.copy(mouth);pos.x+=(food?1:-1)*(.028+.272*backoff);pos.y-=v+(food?.106:.169)*(1-press)+.103*backoff;pos.z+=.046+.118*backoff;
       if(food){
         move(right,pos,-.804,.04,-.598,0,.235,.088);
         const wrist=right.arm,armature=right.palm.geometry.attributes.position;
         cup(wrist,1);
         // Seat the seeds on the actual curved palm, not on a flat plane.
         for(const [i,o] of beans.entries()){
           const gone=u>=.62+i*.019;
           // Three split skins stay on the outstretched palm.
           o.visible=!gone||i===0||i===6||i===9;
           if(gone)o.scale.set(.006,.0014,.0034);
           if(o.userData.seated)continue;
           const y=-.078+(i%4-1.5)*.015,w=(Math.floor(i/4)-1)*.016;
           let skin=-1;
           for(let n=0;n<armature.count;n++)if(Math.abs(y-armature.getY(n))<.011&&Math.abs(w-armature.getZ(n))<.011)skin=max(skin,armature.getX(n));
           o.position.set(skin===-1?.02:skin+.0034,y,w);
           o.userData.seated=true
         }
       }else{
         for(const [i,h] of forearms.entries()){
           const s=i?-1:1;
           pos.z+=s*.039;move(h,pos,.93,.059,-.23*s,0,.284,.086);pos.z-=s*.039;
           cup(h.arm,s);h.arm.rotateX(-s*.16)
         }
         water.position.copy(pos);water.position.y+=.023;water.scale.setScalar(1-.91*smooth(f(u,.61,.86)))
       }
       focus.copy(mouth);focus.y+=.032;focus.z+=.041;
       // Approach from the free side of the bridge hitch.
       if(food)eye.set(.994,1.46,1.39);
       else{eye.set(-1.029,1.48,1.73);focus.y-=.045+.092*(1-press)}
       width=food?53:58
     }else if(kind==='blind'){
       const k=smooth(f(u,.05,.73)),sides=.162+.08*(1-k);
       const cloth=cast.tracks.blind;
       point(cloth,0,0,0);
       wrap.position.copy(anchor);wrap.position.z+=.43*(1-k);wrap.position.y-=.31*(1-k);
       cloth.getWorldQuaternion(wrap.quaternion);
       wrap.quaternion.premultiply(rot.copy(root.quaternion).invert());
       wrap.scale.copy(cloth.scale);wrap.scale.x*=sides/.162;
       for(const [i,h] of forearms.entries()){
         const s=i?1:-1;pos.copy(wrap.position);pos.x+=s*(sides*cloth.scale.x+.009);
         pos.z+=.186*late;pos.y-=.032+.141*late;
         move(h,pos,-.3*s,.43,-.83,-s*.51,.71)
       }
       focus.set(0,1.836,1.336);eye.set(-.424,1.775,2.276);width=50
     }else if(shoe){
       // Bend the left foreleg at the knee, keeping the pastern joined
       // to the same bones as the loaded horse and its fallback mesh.
       const lift=smooth(f(u,.02,.29))*(1-smooth(f(u,.83,.99)));
       shoe.parent.parent.parent.rotation.x-=.28*lift;
       shoe.parent.parent.rotation.x+=1.113*lift;shoe.parent.rotation.x+=.34*lift;
       point(shoe,.054,.044,-.016);
       const pull=smooth(f(u,.59,.769));
       pos.copy(anchor);pos.x+=.182*pull;pos.z-=.065*pull;pos.y+=.081*pull;
       splinter.position.copy(pos);splinter.rotation.z=-.23+.63*pull;
       point(splinter,.053,.007,0,pos);pos.x+=.241*(1-near);
       move(right,pos,-.93,-.03,.4,.09,.32+.559*press,.092);
       // Select the nearest fingertip after the hand curls. Preserve that
       // contact throughout the pull, even as the splinter rolls in the grip.
       if(near===1){
         const samples=right.palm.geometry.attributes.position;
         if(pinch<0){
           const goal=axis.set(0,-.092,0);
           let best=Infinity;
           for(let i=0;i<samples.count;i++){
             const d=probe.fromBufferAttribute(samples,i).distanceToSquared(goal);
             if(d<best){best=d;pinch=i}
           }
         }
         probe.fromBufferAttribute(samples,pinch).applyQuaternion(right.arm.quaternion);
         right.arm.position.copy(pos).sub(probe)
       }
       point(shoe,.05,.124,-.054,pos);pos.z+=.076;pos.x+=.158*backoff;
       move(left,pos,-.86,.015,-.51,.33,.47);
       focus.set(.314,.26,.348);eye.set(.609,.495,.897);width=44
     }
     // Keep the subject in frame even on the wall side of the animal.
     local(focus.x,focus.y,focus.z,worldTarget);
     local(eye.x,eye.y,eye.z,probe);
     const range=worldTarget.distanceTo(probe);
     const clear=min(range,max(.35,nav.cameraReach(worldTarget,probe)-.061));
     cam.position.copy(worldTarget).lerp(probe,clear/range);
     cam.lookAt(worldTarget);
     const factor=min(1,max(shoe ? .5 : .623,cam.aspect))*clear/range;
     cam.userData.lens=cam.fov=min(98,360/PI*Math.atan(Math.tan(width*PI/360)/factor));
     // A thumb is still holding the action at 56% on a phone. Place the
     // muzzle and cupped hand above that, independent of the lens angle.
     if(feeding)cam.rotateX(-Math.atan(Math.tan(cam.fov*PI/360)*(cam.aspect<1?.4:.31)));
     cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
   }
   return {kind,frame}
 }
 function stopCare(){if(care)clear()}
 function handleHorse(bond,time){
   const kind=bond?.action;
   if(!GardenBridle.grounded(kind)){stopCare();return}
   if(care?.kind!==kind){clear();care=tending(kind)}
   care.frame(bond,time)
 }
 const builders={musket,bank,hem,hoofback,token,circle,flank,folio,medicine,courser,porter,murmur,teacup,draft,cane,lantern,heel,mirror,twelve,knock,reeds,porcelain,unclench,yes,latch};
 // The near scene shares neither lights nor depth clearing with the
 // path. Queue only its shaders as the player approaches, in browsers
 // that can compile in parallel. Nobody changes scene or pose until
 // the first live frame. A horse-care shot can reclaim the stage.
 let prepared=false,assembly=null;
 function build(kind,m,p){
   const scene=builders[kind](m,p);
   if(typeof scene==='function')render=scene;
   else assembly=scene
 }
 function piece(){
   const next=assembly.next();
   if(next.done){render=next.value;assembly=null}
 }
 function discard(){
   finishApproach();
   if(prepared)clear()
 }
 // The stairway bends back toward the western façades. Compile a
 // material per frame while climbing instead of paying for the entire
 // row of windows when the camera turns. No draw or scene mutation.
 let approach=null;
 function finishApproach(){
   approach?.target?.dispose();approach=null
 }
 function approachHall(renderer){
   if(!approach){
     const west=layer.parent?.getObjectByName('长春园 · 西洋楼');
     const room=litHall();
     renderer.compile(king.root,cam,room);renderer.compile(throne.hall,cam,room);
     if(!west||!T.WebGLRenderTarget||!renderer.getRenderTarget)return true;
     const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),seen=new Set(),queue=[];
     for(const item of [west,king.root,throne.hall])item.traverse(o=>{
       if(o.isMesh&&!seen.has(o.material)){seen.add(o.material);queue.push(o)}
     });
     approach={target,queue}
   }
   const {target,queue}=approach;
   // Match the linear render pass the garden uses before tone mapping.
   const prev=renderer.getRenderTarget();
   try{
     renderer.setRenderTarget(target);
     const part=queue.shift();if(part)renderer.compile(part,cam,layer.parent)
   }finally{renderer.setRenderTarget(prev)}
   if(queue.length)return false;
   finishApproach();return true
 }
 // The opening and the memory share the same hall. Keep a separate
 // preparation cursor so a skipped film or a new checkpoint can resume
 // the work, without borrowing the cast or advancing a scene.
 let courtMaps=null;
 function prepareCourt(renderer){
   if(!throne.seatNext())return false;
   if(!renderer.compile||!renderer.extensions?.has('KHR_parallel_shader_compile'))return true;
   if(!courtMaps){
     const room=litHall(),textures=new Set();
     renderer.compile(king.root,cam,room);
     renderer.compile(throne.hall,cam,room);
     if(renderer.initTexture)throne.hall.traverse(o=>{
       const map=o.material?.map;
       if(map?.isCanvasTexture)textures.add(map)
     });
     courtMaps=[...textures];return false
   }
   if(courtMaps.length){
     renderer.initTexture(courtMaps.pop());return false
   }
   return true
 }
 function prepare(event,action,renderer){
   const [,kind,title]=action;
   if(kind==='teacup'&&!prepareCourt(renderer))return false;
   if(kind==='porcelain'){
     if(!renderer.compile||!renderer.extensions?.has('KHR_parallel_shader_compile'))return true;
     return approachHall(renderer)
   }
   if(!prepared){
     if(root||!['knock','reeds','porter','murmur','teacup','token'].includes(kind)||
        !renderer.compile||!renderer.extensions?.has('KHR_parallel_shader_compile'))return true;
     task=event;createRoot(title);prepared=true;
     if(kind==='token')isolate(true);
     build(kind)
   }
   if(assembly){piece();return false}
   renderer.compile(study,cam);
   if(kind==='murmur')renderer.compile(cast.field.patient.human.g,cam,study);
   return true
 }
 function clear(){
   finishApproach();
   if(!root)return;
   exit?.();exit=null;render=null;care=null;assembly=null;
   for(const [o,visible] of prev)o.visible=visible;
   prev=[];
   if(!prepared){throne.react(null);pillion.respond(null)}
   prepared=false;
   root.removeFromParent();study=root=null;
   for(const resource of pool)resource.dispose();
   pool.clear();inks.clear();task=null
 }
 function createRoot(title,from){
   const [x,z]=path[task.i-1]||[task.x,task.z];
   root=from?group('顺子 · '+title,from.x,from.y,from.z,layer):group('顺子 · '+title,task.x,nav.floor(task.x,task.z),task.z,layer);
   root.rotation.y=from?-from.dir:atan2(x-task.x,z-task.z);root.updateMatrixWorld(true)
 }
 function begin(m,event,p){
   const start=m.kind==='musket';
   if(prepared&&task===event)prepared=false;
   else{
     clear();task=event;createRoot(m.title,start?p:null)
   }
   // A routed soldier or the remnants of a prior ambush may still be
   // standing at this station. Do not project them through the door.
   const actors=king.root.parent;
   for(const o of new Set([...layer.children,...actors.children])){
     if(o===root||o===actors||start&&o===cast.rout.scatter||o.isHemisphereLight||o===throne.hall&&[1,15].includes(m.ch))continue;
     prev.push([o,o.visible]);if(o!==horse.g||m.mounted||[4,9,15,24].includes(m.ch))o.visible=false
   }
   if(m.ch===20&&!study)isolate(true);
   if(!render&&!assembly)build(m.kind,m,p);
   // Arrival during preparation and browsers without parallel compile
   // finish the very same scene before posing anyone.
   while(assembly)piece()
 }
 return {begin,prepare,prepareCourt,discard,clear,closeup,handleHorse,stopCare,get care(){return care?.kind||''},get separate(){return !prepared&&!!study?.background},frame(m,t,p,dt){render?.(m,t,p,dt)}}
}
