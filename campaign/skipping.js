// 掠水。Solve each crossing of the surface in seconds, not display frames.
// A quiet toss costs no supplies. J on dry land is still the diversion.
const GardenSkipping=(()=>{
 const {sin,cos,hypot,sqrt,abs,min,max,ceil}=Math;
 const cap=n=>max(0,min(1,n));
 const g=9.81;
 function footing(x,z,wet,p,yaw){
   // A bank, not a waypoint. Look out along the player's line of sight.
   if(!wet(x+sin(yaw)*8,z-cos(yaw)*8))return false;
   return [2.8,4.5,6].some(d=>wet(x+sin(yaw)*d,z-cos(yaw)*d))&&p.y<2.5
 }
 function aboard(x,z,ship){
   if(!ship)return false;
   const u=x-ship.x,v=z-ship.z;
   if(u*u+v*v>16)return false;
   const c=cos(ship.a),s=sin(ship.a);
   return abs(u*c-v*s)<1.07&&abs(u*s+v*c)<3.61
 }
 function course(p,yaw,boat,other){
   // Right hand comes around the hip. Choose a narrow line beside a
   // moored bow if looking dead ahead. Never home in on a landing.
   const hand={x:p.x+.39*cos(yaw),z:p.z+.39*sin(yaw)};
   function clear(a){
     for(let i=1;i<=60;i++){
       const d=i*.32,x=hand.x+sin(a)*d,z=hand.z-cos(a)*d;
       if(aboard(x,z,boat)||aboard(x,z,other))return false
     }
     return true
   }
   for(const v of [0,.055,-.055,.11,-.11,.17,-.17,.23,-.23,.3,-.3,.375,-.375]){
     if(clear(yaw+v))return {...hand,a:yaw+v}
   }
   return {...hand,a:yaw}
 }
 function where(arc,t){
   const u=max(0,min(arc.span,t-arc.t));
   return {x:arc.x+arc.vx*u,y:arc.y+arc.vy*u-g*u*u*.5,z:arc.z+arc.vz*u}
 }
 function cast(start,pitch,held,water,wet,obstacle){
   const pull=cap((held-.12)/.89);
   const speed=14.7+9.6*pull,tilt=max(-.723,min(.38,.01-.77*pitch));
   let drift=speed*cos(tilt),rise=speed*sin(tilt),spin=.79+.21*pull;
   let {x,y,z,a}=start,t=0,hops=0,travel=0;
   const arcs=[];
   while(hops<=12){
     const span=(rise+sqrt(rise*rise+2*g*max(0,y-water)))/g;
     const arc={t,x,y,z,vx:drift*sin(a),vy:rise,vz:-drift*cos(a),span};
     arcs.push(arc);
     // Bound the gap between the ballistic path and each collision
     // chord even on a slow display. Check the last short hop as well.
     const steps=max(1,ceil(span*max(12,drift/1.23)));
     let from=start,stop='';
     for(let i=1;i<=steps;i++){
       const last=t+span*(i-1)/steps,end=t+span*i/steps;
       const next=where(arc,end),block=obstacle(from,next);
       if(block){
         stop=block.kind;
         arc.span=last-t+span/steps*cap(block.fraction);
         break
       }
       from=next
     }
     t+=arc.span;
     const at=where(arc,t);
     x=at.x;y=at.y;z=at.z;travel+=arc.span*drift;
     if(!stop&&!wet(x,z))stop='bank';
     const impact=g*arc.span-rise,angle=impact/drift;
     const clean=cap(1-2.38*max(0,angle-.27)-.94*max(0,.138-angle));
     const kick=min(impact*.711,2.34+drift*.052)*spin*(.61+.39*clean);
     drift*=.746+.105*spin*clean;
     spin*=.953;
     const bounce=!stop&&angle<.645&&kick>.49&&drift>4.65&&hops<12;
     arc.end={x,y,z,t,travel,stop,bounce,hops:hops+Number(bounce)};
     if(!bounce)break;
     y=water;rise=kick;hops++;
     a+=.007+(.97-spin)*.016;
     start=at
   }
   return arcs
 }
 return {footing,aboard,course,cast,where}
})();

// Cached water contact while the player and camera are at rest. Boatmen
// are on the water, outside the garden's static bullet collision tree.
function makeSkipper(T,root,nav,top,reach,sound){
 const {cos,sin,min,max,hypot,abs}=Math;
 const {course,footing,aboard,cast,where}=GardenSkipping;
 const water=AgA,lo=new T.Vector3(),hi=new T.Vector3();
 let check=null,boat=null,kin=null;
 function wet(x,z){
   return top.land(x,z)<water-.026&&nav.floor(x,z,water)<water-.035
 }
 function offered(p,yaw){
   if(!top?.land||p.y<water-.08||p.y>2.5||nav.waterDistance(p.x,p.z)>7)return false;
   if(!check||check.x!==p.x||check.z!==p.z||check.y!==p.y||check.yaw!==yaw)
     check={x:p.x,y:p.y,z:p.z,yaw,ready:footing(p.x,p.z,wet,p,yaw)};
   return check.ready
 }
 function barrier(a,b){
   lo.set(a.x,a.y,a.z);hi.set(b.x,b.y,b.z);
   const d=lo.distanceTo(hi),len=reach(lo,hi);
   for(let i=1,n=Math.ceil(d/.13);(boat||kin)&&i<=n&&i*d/n<=len;i++){
     const k=i/n,x=a.x+(b.x-a.x)*k,z=a.z+(b.z-a.z)*k;
     if(aboard(x,z,boat)||aboard(x,z,kin))return {kind:'hull',fraction:(i-1)/n};
     if(!boat)continue;
     const dx=boat.bank.x-boat.x,dz=boat.bank.z-boat.z,span=hypot(dx,dz)||1;
     const along=((x-boat.x)*dx+(z-boat.z)*dz)/span;
     if(along>2.8&&along<span+.25&&abs((x-boat.x)*dz-(z-boat.z)*dx)<.5*span){
       const h=(along-3.09)/max(.001,span-3.09);
       const y=water+.454+(boat.y+.071-water-.454)*h;
       if(a.y+(b.y-a.y)*k<y+.145)return {kind:'plank',fraction:(i-1)/n}
     }
   }
   return len<d-1e-6?{kind:'bank',fraction:len/d}:null
 }
 let winding=false,held=0,flight=null,age=0,trail=[],last=null;
 let caption='',left=0;
 function announce(text){caption=text;left=2.72}
 const glaze=gardenChip(T);glaze.name='福海 · 水上漂';root.add(glaze);
 const mist=makeSkipRings(T,root,water);
 const tiny=glaze.clone();tiny.name='指间的白瓷';
 const bend=new T.Quaternion(),down=new T.Vector3(0,-1,0),wrist=new T.Vector3(),turn=new T.Vector3();
 const ease=t=>(t=max(0,min(1,t)),t*t*(3-2*t));
 function motion(){
   if(!winding&&(!flight||age>=.355))return null;
   const t=winding?-.111:age;
   const snap=ease((t+.111)/.171),curl=ease((t+.048)/.112),fade=ease((t-.08)/.275);
   const wind=ease((winding?held:flight.held)/.88);
   const lift=winding?ease(held/.193):1;
   return {job:'skip',wind,lift,snap,curl,fade,piece:t<0,copy:()=>glaze.clone()}
 }
 function swingArm(avatar,gesture,low,pose){
   const {wind,lift,snap,curl,fade,piece}=gesture,k=lift*(1-fade);
   const u=avatar.g.userData,hold=u.storyHold,grip=u.storyGrip;
   u.storyHold=(s,arm,pole)=>{
     hold?.(s,arm,pole);
     const h=low?.375:0;
     if(s<0)wrist.set(-.46-.104*wind+.22*snap,1.091-h+.123*wind+.065*snap,.213-.288*wind+.347*snap);
     else wrist.set(.269+.084*wind,1.125-h-.142*snap,.313-.245*snap);
     wrist.sub(arm.shoulder).clampLength(0,.568).add(arm.shoulder);
     arm.wrist.lerp(wrist,k);pole.lerp(turn.set(.86*s,-.56,-.37),k)
   };
   u.storyGrip=(s,hand,rig,index)=>{
     grip?.(s,hand,rig,index);
     if(s>0)return;
     bend.setFromUnitVectors(down,turn.set(-.21+.92*snap,.09-.15*curl,.85).normalize());
     hand.quaternion.slerp(bend,k);
     const fingers=rig.tools[index]?.mesh?.morphTargetInfluences;
     if(fingers)fingers[4]+=(.693-.62*curl-fingers[4])*k;
     if(tiny.parent!==hand)hand.add(tiny);
     tiny.position.set(.048,-.084,.007);
     tiny.rotation.set(.21,.06,1.58);tiny.scale.setScalar(.84);tiny.visible=piece
   };
   try{pose()}finally{u.storyHold=hold;u.storyGrip=grip}
 }
 function cancel(){winding=false;held=0}
 function reset(){
   cancel();left=0;tiny.visible=glaze.visible=false;flight=null;last=null;age=0;
   mist.reset();trail=[]
 }
 function start(){
   if(flight||winding)return;
   left=0;winding=true;held=0
 }
 function release(p,yaw,pitch,eye,pier){
   if(!winding)return;
   boat=pier?{x:pier.u,z:pier.v,a:pier.a,bank:pier,y:nav.floor(pier.x,pier.z)}:null;
   kin=pier&&pier.i>=0&&pier.i<=2?GardenOars.slip(pier.i):null;
   const launch=course(p,yaw,boat,kin);
   launch.y=eye-.51;
   const segments=cast(launch,pitch,held,water,wet,barrier);
   flight={arcs:segments,index:0,angle:launch.a,held,side:launch.a-yaw};
   sound.play('castChip',.16);
   glaze.visible=false;glaze.position.set(launch.x,launch.y,launch.z);
   last=null;trail=[];age=-.111;cancel()
 }
 function tick(dt,p,yaw){
   tiny.visible=false;left=max(0,left-dt);
   if(winding)held=min(1.2,held+dt);
   mist.tick(dt);
   if(!flight)return;
   age+=dt;
   if(age<0)return;
   glaze.visible=true;
   const {arcs,angle}=flight;
   while(flight.index<arcs.length){
     const arc=arcs[flight.index];
     if(age<arc.end.t){
       const q=where(arc,age);
       glaze.position.set(q.x,q.y,q.z);
       glaze.rotation.set(.17+sin(age*11)*.11,age*(34+10*flight.held)-angle,.09,'YXZ');
       return
     }
     const mark=arc.end,{x,z,stop,bounce,hops}=mark;
     const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz);
     const pan=(dx*cos(yaw)+dz*sin(yaw))/max(.1,d);
     if(!stop){
       mist.show(x,z,angle,age-mark.t,bounce,hops);
       sound.play('waterChip',pan,{bounce,hops,d})
     }else sound.play(stop==='bank'?'stone':'step',pan);
     trail.push(mark);flight.index++
   }
   last=trail[trail.length-1];
   glaze.visible=false;flight=null;
   return last
 }
 function hint(){
   if(winding)return (held>=1?'攒足了劲':held>.48?'加把劲':'轻掷')+'　·　松手打水漂';
   if(flight)return trail.length?trail.length+' 跳':'掠水';
   return left?caption:''
 }
 function status(){
   return {held,winding,flying:!!flight,age,side:flight?.side,trail:[...trail],last}
 }
 return {motion,swingArm,offered,reset,start,release,tick,cancel,status,hint,announce,get showing(){return left>0},get winding(){return winding},get flying(){return !!flight}}
}

// Two short wave trains and a fan of ballistic beads share one mesh.
function makeSkipRings(T,root,water,quiet=false){
 const {sin,cos,max,min,PI}=Math;
 const total=quiet?4:14,n=quiet?54:32,drops=13,size=total*(n*12+drops*6)*3;
 const pos=new T.BufferAttribute(new Float32Array(size),3);
 const color=new T.BufferAttribute(new Float32Array(size),3);
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',pos);geom.setAttribute('color',color);
 const spray=new T.Mesh(geom,new T.MeshBasicMaterial({transparent:true,vertexColors:true,opacity:quiet?.56:.93,
    depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
 spray.name=quiet?'换气 · 水纹':'碎瓷 · 水花';spray.visible=false;spray.frustumCulled=false;root.add(spray);
 const waves=[];
 let i=0;
 function point(x,y,z,c){
   pos.setXYZ(i,x,y,z);
   color.setXYZ(i,c*.81,c*.962,c);i++
 }
 function ring(q,t,k){
   if(t<=0||t>=2.36)return;
   const d=(.1+1.14*t-.164*t*t)*q.force;
   const w=(quiet?.024+.016*t:.079+.043*t)*(.94-.27*k);
   const c=(.77-.21*k)*(1-t/2.36)**2;
   let X,Z,A,B,C;
   for(let j=0;j<=n;j++){
     const a=j*2*PI/n,u=sin(a),v=cos(a);
     const r=d+.016*cos(4*a+t*5)+.024*sin(a*7-t*2);
     const x=q.x+r*u,z=q.z+r*v,b=x+w*u,f=z+w*v;
     const g=c*(quiet?.48+.29*sin(5*a+t*.7)+.23*cos(9*a-t*.92):.75+.25*sin(5*a+t*.7));
     const h=water+(quiet?.025:.048);
     if(j){
       point(X,h,Z,C);point(x,h,z,g);point(b,h,f,g*.1);
       point(X,h,Z,C);point(b,h,f,g*.1);point(A,h,B,C*.1)
     }
     X=x;Z=z;A=b;B=f;C=g
   }
 }
 function tick(dt){
   if(!waves.length&&!spray.visible)return;
   i=0;
   for(let j=waves.length-1;j>=0;j--){
     const q=waves[j],t=q.t+=dt;
     if(t>2.58){waves.splice(j,1);continue}
     ring(q,t,0);ring(q,t-.184,1);
     if(t>.69)continue;
     const u=sin(q.a),v=cos(q.a);
     for(let k=0;k<drops;k++){
       const a=q.a+2.4*k,w=q.force*(1.16+1.89*(k%5)/4);
       const h=w*t-4.905*t*t;
       if(h<.002)continue;
       const speed=(.51+.063*k)*q.force;
       const x=q.x+(sin(a)*speed+u*q.forward)*t;
       const y=water+h+.038,z=q.z-(cos(a)*speed+v*q.forward)*t;
       const b=.017+.019*q.force,r=.043+.054*max(.03,1-t*3);
       for(let m=0;m<2;m++){
          const dx=m?0:b,dz=m?b:0;
          point(x+dx,y,z+dz,.82);point(x,y+r,z,.98);point(x-dx,y-r,z-dz,.48)
       }
     }
   }
   geom.setDrawRange(0,i);pos.needsUpdate=color.needsUpdate=true;spray.visible=i>0
 }
 function show(x,z,a,t,bounce,hops){
   if(waves.length===total)waves.shift();
   const force=max(.54,1.12-.061*hops);
   waves.push({x,z,t,a,force,forward:bounce?1.33*force:.29});tick(0)
 }
 return {show,tick,reset(){waves.length=0;spray.visible=false}}
}

// A little plum branch under a double line. This is the same curved
// fragment at arm's length and in flight. Keep its broken edges unglazed.
function gardenChip(T){
 const {sin,cos,PI}=Math,xyz=[],rgb=[];
 const ivory=[.78,.843,.80],clay=[.53,.49,.375],ink=[.022,.083,.232],blue=[.083,.205,.378];
 function at(u,v,h=0){
   const d=u-.5;
   return [-.088+.169*u+.023*v+.0018*cos(13*v)*cos(10*u),
     d*d*.046+.006*v+.005*(v-.5)**2+h,
     (-.064+.12*v)*(1-.74*u)+.026*u+.0016*sin(15*u)*v]
 }
 function tri(a,b,c,color){
   xyz.push(...a,...b,...c);rgb.push(...color,...color,...color)
 }
 function quad(a,b,c,d,color){tri(a,b,c,color);tri(a,c,d,color)}
 const n=23,strips=[0,.08,.115,.16,.231,.30,.48,.64,.85,1];
 for(let j=1;j<strips.length;j++){
   const v=strips[j-1],w=strips[j];
   for(let i=0;i<n;i++){
     const a=i/n,b=(i+1)/n;
     const base=(u,v)=>at(u,v,-.0058-.0007*sin(n*u*7)-.001*v);
     const A=at(a,v),B=at(a,w),C=at(b,w),D=at(b,v);
     const e=base(a,v),f=base(a,w),g=base(b,w),k=base(b,v);
     quad(A,B,C,D,j===4?ink:j===2?blue:ivory);quad(e,k,g,f,ivory);
     if(!i)quad(A,e,f,B,clay);
     if(i===n-1)quad(C,g,k,D,clay);
     if(j===1)quad(A,D,k,e,blue);
     if(j===strips.length-1)quad(B,f,g,C,clay)
   }
 }
 const height=.00048;
 function brush(a,b,c,d,r,w,color){
   for(let j=0;j<8;j++){
     const t=j/8,s=(j+1)/8;
     const point=(q,k)=>at(a+(c-a)*q,b+(d-b)*q+.023*sin(q*PI)+k*(r+(w-r)*q),height);
     quad(point(t,1),point(t,-1),point(s,-1),point(s,1),color)
   }
 }
 brush(.2,.58,.56,.81,.009,.027,ink);
 brush(.36,.664,.54,.433,.017,.004,ink);
 brush(.49,.808,.69,.94,.022,.039,blue);
 function daub(x,z,a,b,angle,color){
   const token=(t)=>at(x+a*sin(t)*cos(angle)+b*cos(t)*sin(angle),
     z+(b*cos(t)*cos(angle)-a*sin(t)*sin(angle))*1.75,height*2);
   for(let i=0;i<14;i++)tri(at(x,z,height*2),token(i*PI/7),token((i+1)*PI/7),color)
 }
 for(let j=0;j<5;j++){
    const a=.24+j*PI*.4;
    daub(.232+.052*sin(a),.593+.09*cos(a),.028,.036,a,j%2?blue:ink)
 }
 daub(.233,.594,.014,.014,0,blue);
 daub(.399,.775,.022,.057,.47,blue);
 daub(.437,.57,.019,.052,-.52,ink);
 daub(.553,.448,.027,.037,-.41,blue);
 daub(.538,.885,.017,.037,.43,ink);
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geom.computeVertexNormals();
 const chip=new T.Mesh(geom,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 chip.visible=false;return chip
}
