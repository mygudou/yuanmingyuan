// World-space foot contacts for the two uniform rigs. Only the patrol
// controller moves the actor. This solver reads the path that was actually
// walked, including short steps, turns around cover and stops at a signal.
function makeGardenFootwork(){
 const {abs,atan2,cos,exp,hypot,min,max,PI,sin}=Math;
 const angle=a=>atan2(sin(a),cos(a));
 const ease=x=>x*x*(3-2*x);
 const shoe=(sign)=>({sign,x:sign*.151,y:0,z:sign*.154,turn:0,pitch:0,
   pinned:false,px:0,pz:0,dir:0,py:0,age:0});
 const shoes=[shoe(1),shoe(-1)];
 const gait={shoes,phase:0,weight:0,contact:null};
 let owner=null,lx=0,lz=0,ly=0,last=0,head=0,pace=0,cycle=0;
 let moving=false,finish=0;
 function clear(){
   owner=null;pace=cycle=finish=0;moving=false;gait.weight=0;gait.contact=null;
   for(const f of shoes){f.pinned=false;f.age=0}
 }
 function step(who,p,yaw,t,scale,nav){
   const dx=p.x-lx,dz=p.z-lz,dt=t-last,turn=angle(yaw-head);
   const travel=hypot(dx,dz)/scale;
   const reset=owner!==who||dt<0||dt>.15||travel>.73||abs(p.y-ly)>.45;
   lx=p.x;lz=p.z;ly=p.y;head=yaw;last=t;
   if(reset){
     clear();owner=who;
     return null
   }
   if(dt<=.000001)return gait.weight?gait:null;
   gait.contact=null;
   const speed=travel/dt,twist=abs(turn)/dt;
   const walking=speed>(moving?.009:.12),turning=twist>.7;
   if(!walking&&!turning&&!moving&&!finish)return null;
   const c=cos(yaw),s=sin(yaw);
   function ground(x,z){
     const y=nav.floor(x,z,p.y)-p.y;
     return abs(y)<.26?y/scale:0
   }
   // A planted ankle is a place, not a parameter of a sine wave. Store
   // the heading too: otherwise the toe describes an arc during a turn.
   function plant(f,x,z){
     f.px=p.x+(x*c+z*s)*scale;
     f.pz=p.z+(z*c-x*s)*scale;
     f.py=p.y+ground(f.px,f.pz)*scale;
     f.dir=yaw;f.pinned=true;
   }
   function hold(f){
     const x=(f.px-p.x)/scale,z=(f.pz-p.z)/scale;
     f.x=x*c-z*s;f.z=x*s+z*c;
     f.y=max(-.17,min(.18,(f.py-p.y)/scale));
     f.turn=min(.79,max(-.79,angle(f.dir-yaw)));f.pitch=0;
     f.x=f.sign*max(.046,min(.29,f.sign*f.x))
   }
   // A last short footfall settles the leading boot. Stop the clock once
   // the firing stance has been reached. A kneel can then take over.
   if(!walking&&!turning){
     if(moving){
       moving=false;finish=.22;
       for(const f of shoes){
         f.sx=f.x;f.sy=f.y;f.sz=f.z;f.angle=f.turn;f.tilt=f.pitch;
         f.first=shoes[0].y>shoes[1].y?f.sign===1:f.sign===-1
       }
     }
     finish=max(0,finish-dt);
     gait.weight=finish/.22;
     for(const f of shoes){
       const u=min(1,max(0,(.22-finish-(f.first?0:.082))/.138)),a=ease(u);
       f.x=f.sx+(.151*f.sign-f.sx)*a;
       f.z=f.sz+(.154*f.sign-f.sz)*a;
       f.y=f.sy*(1-a)+.042*sin(u*PI);f.pitch=f.tilt*(1-a);f.turn=f.angle*(1-a);
       f.pinned=false
     }
     if(!finish){pace=0;return null}
     return gait
   }
   if(!moving){
     moving=true;cycle=!walking&&turn>0?.5:0;pace=speed;
     if(!finish)for(const f of shoes){
       f.x=.151*f.sign;f.z=.154*f.sign;f.y=f.pitch=f.turn=0
     }
     for(const f of shoes){plant(f,f.x,f.z);f.age=0;f.prev=(cycle+(f.sign===1?0:.5))%1}
   }
   finish=0;
   pace+=(speed-pace)*(1-exp(-dt*16));
   const walk=ease(min(1,pace/.96));
   // In a walk the next heel reaches the ground before the old toe
   // lifts. Only a real run can have an aerial portion of its stride.
   const length=min(.83,max(.29,pace<1.8?.294+.093*pace:.4614+(pace-1.8)*.242));
   const stroke=min(.518,length*1.18),duty=.566+(stroke/(2*length)-.566)*walk;
   const stepBy=max(travel/(2*length),min(dt*3,abs(turn)/2.12));
   cycle=(cycle+stepBy)%1;
   gait.phase=(cycle*2+.5)*PI;gait.weight=1;
   for(const f of shoes){
     const sign=f.sign,u=(cycle+(sign===1?0:.5))%1;
     const crossed=u<f.prev;
     f.prev=u;
     const width=.166-.055*walk;
     if(crossed||f.pinned&&u<duty){
       if(!f.pinned){
         const z=.067*sign*(1-walk)+(.5*stroke-u*2*length)*walk;
         plant(f,width*sign,z);
         if(walk>.55)gait.contact=f
       }
       hold(f);
       // A pivot turns the heel a little but never replaces the planted
       // shoe with a fresh one in the middle of its supporting step.
       continue;
     }
     const w=max(0,(u-duty)/(1-duty)),arc=sin(PI*w);
     if(f.pinned){
       hold(f);f.pinned=false;f.age=0;
       f.sx=f.x;f.sy=f.y;f.sz=f.z;f.angle=f.turn
     }
     f.age+=dt;
     const blend=ease(min(1,f.age/.11+w*w*.32));
     const z=.067*sign*(1-walk)+(stroke*(ease(w)-.5)-.035*sin(PI*2*w))*walk;
     const x=sign*(width+.019*arc);
     f.x=f.sx+(x-f.sx)*blend;
     f.z=f.sz+(z-f.sz)*blend;
     f.turn=f.angle*(1-blend);
     const lift=min(.17,.062+pace*.039);
     const y=ground(p.x+(x*c+z*s)*scale,p.z+(z*c-x*s)*scale);
     f.y=f.sy+(y-f.sy)*blend+arc*arc*lift;
     f.pitch=arc*(.08+walk*(.11+.14*cos(PI*w)))
   }
   return gait
 }
 return {step,clear}
}

