// A diversion is fixed at the sound, never at the thrower's new position.
// One man checks a noise. Others watch the approach from their own posts.
function makeGardenInquiry(nav,streets){
 const {hypot,sin,cos,atan2,min,max}=Math;
 const drill=GardenPatrol;
 const gap=(e,p)=>hypot(e.x-p[0],e.z-p[1]);
 const angle=x=>atan2(sin(x),cos(x));
 const ease=t=>{t=max(0,min(1,t));return t*t*(3-2*t)};
 function cancel(e){
   const q=e.inquiry;
   if(!q)return;
   e.inquiry=null;
   if(q.post&&!e.alarm&&gap(e,q.home)<.28&&!e.street)e.street=q.post;
   if(q.heard===e.search)e.search=null;
   e.blocked=e.check=0
 }
 function approach(e,q,target){
    const path=[[e.x,e.z],target];
    q.guide=makeGardenGuide(nav,streets,path);
    q.target=target;q.wait=q.delay=0;e.blocked=0;
    q.last=[e.x,e.z]
 }
 function direction(e,q){
   const dx=q.x-e.x,dz=q.z-e.z,d=hypot(dx,dz);
   if(d<1.86)return null;
   // A second clink can change the direction, but not the post.
   // Do not walk the whole file across the garden with repeated throws.
   for(let r=min(12.5,d-1.42);r>1.05;r-=.54){
     const x=e.x+r*dx/d,z=e.z+r*dz/d;
     if(hypot(x-q.home[0],z-q.home[1])<13.6&&nav.clear(x,z,e.y,.41)&&streets.free(x,z,.4))return [x,z]
   }
   return null
 }
 function issue(list,kind,spot,now,fixed,visible){
   const people=[];
   for(const e of list){
     const old=e.inquiry;
     if(e.hp<=0||e.approach==='waiting'||e===fixed||e.bash||e.stun||e.reload||
        e.fire||e.signal||e.alarm||e.warning||e.inspectBody||e.role==='looting'&&kind!=='watchBlock')continue;
     const home=old?.home||[e.x,e.z];
     const post=old?.post||e.street;
     const distance=hypot(e.x-spot.x,e.z-spot.z);
     const exit=post&&!post.opened&&gap(e,home)<.4?[post.q.px,post.q.pz]:null;
     const cost=distance+(exit?gap(e,exit):0)+(e.order==='support'?1.5:0)+(e.role==='looting'?34:0);
     const q={start:now,x:spot.x,z:spot.z,home,post,exit,cost,kind,heard:e.search,
       from:old?.from??e.dir,phase:'look',time:0,lead:false,wasOut:old?.wasOut||false};
     people.push({e,q})
   }
   if(!people.length)return;
   people.sort((a,b)=>a.q.cost-b.q.cost||a.e.idx-b.e.idx);
   const leader=people[0].e;
   for(const {e,q} of people){
     e.inquiry=q;q.lead=e===leader;
     if(q.lead)q.partner=people.slice(1).find(other=>visible(e,other.e))?.e;
     if(q.lead){q.wasOut=true;e.street=null}
     q.after=.32+min(.19,q.cost*.007);
     q.holdFor=kind==='watchBlock'?11.75:kind==='horse'?5.9:4.7;
     drill.stop(e)
   }
 }
 function change(e,q,phase,now){
   drill.stop(e);q.phase=phase;q.time=now;
   e.blocked=0;q.guide=null
 }
 function inspect(e,q,now){
   q.close=q.kind==='china'&&hypot(e.x-q.x,e.z-q.z)<3.32;
   change(e,q,'inspect',now)
 }
 function home(e,q,now){
   if(gap(e,q.home)<.19||!q.wasOut){cancel(e);return}
   change(e,q,'return',now);approach(e,q,q.home)
 }
 function move(e,q,dt,walk){
   // The same short-distance door and corner search that keeps the horse
   // out of the wall. Re-evaluate on blockage, without moving a body by fiat.
   if(gap(e,q.target)<.17)return true;
   const g=q.guide;
   g.update(e,1,1,dt,e.blocked,false);
   if(g.waiting){q.wait+=dt;drill.stop(e);return false}
   if(gap(e,q.last)>.19){q.last=[e.x,e.z];q.delay=0}
   else q.delay+=dt;
   const [x,z]=g.target(1);
   // This is a corner inside a longer route. A combat post can stop
   // short, but the last few centimetres at a jamb may be essential.
   walk(e,x,z,q.phase==='return'?1.83:2.17,dt,.0005);
   return gap(e,q.target)<.17
 }
 function tick(e,now,dt,walk){
   const q=e.inquiry;
   if(!q)return false;
   if(e.hp<=0||e.alarm||e.stun||e.reload||e.signal||e.warning||e.bash||q.heard!==e.search||now-q.start>20){
     cancel(e);
     if(e.hp>0&&e.alarm&&e.clear){
       // He looked at the sound, not at a target. Like a sentry
       // rounding the plank, he has to stop, face the newly visible
       // rider and shoulder the gun before starting his warning.
       drill.stop(e);
       e.setFeet=max(e.setFeet||0,now+.28);
       e.trigger=max(e.trigger,1.78)
     }
     return false
   }
   const age=now-q.start,at=now-q.time,point=atan2(q.x-e.x,q.z-e.z);
   e.cover+=((q.phase==='inspect'&&q.close?.86:q.post&&!q.wasOut?.48:.08)-e.cover)*(1-Math.exp(-dt*5));
   if(q.phase==='look'){
     drill.stop(e);drill.face(e,point,dt,4.8);
     if(age<q.after)return true;
     if(!q.lead)change(e,q,'watch',now);
     else{
       const target=q.exit&&gap(e,q.exit)>.19?q.exit:direction(e,q);
       if(!target)inspect(e,q,now);
       else{change(e,q,'approach',now);approach(e,q,target)}
     }
   }else if(q.phase==='watch'){
     drill.stop(e);
     // See what the first man does, then check the original road.
     const a=angle(point-q.from),back=ease((at-(q.kind==='watchBlock'?8.35:1.15))/1.9);
     drill.face(e,q.from+a*(1-back*.81)+.15*sin(e.pattern+at*1.9),dt,3.3);
     if(age>q.holdFor)home(e,q,now)
   }else if(q.phase==='inspect'){
     if(q.close)e.stoop=.89*ease((at-.16)/.42)*(1-ease((at-1.18)/.53));
     drill.stop(e);drill.face(e,point+.44*sin(3.3*at),dt,2.9);
     if(at>1.75)home(e,q,now)
   }else if(q.phase==='approach'){
     if(age>7.85||e.blocked>.51||q.delay>1.12||q.wait>.7)inspect(e,q,now);
     else if(move(e,q,dt,walk)){
       const next=q.target===q.exit?direction(e,q):null;
       if(next)approach(e,q,next);
       else inspect(e,q,now)
     }
   }else if(q.phase==='return'){
     if(move(e,q,dt,walk)||q.delay>1.19||q.wait>.8||at>9.63){
       drill.stop(e);cancel(e)
     }
   }
   return true
 }
 // Read the road, glance at a second man, then look for the cause at
 // ankle height. Keep a carrier hand on the fore-end while walking.
 function gesture(e,now){
   const q=e.inquiry;
   if(!q||!e.hp||e.alarm||e.bash||e.reload||e.stun)return null;
   const t=now-q.start,at=now-q.time;
   const looking=q.phase==='look'||q.phase==='watch';
   const crouch=e.stoop||0;
   const show=looking?ease(t/.23)*(1-ease((t-.47)/.27)):0;
   const job=barrel=>{
     barrel.rotation.x+=.31*crouch+.13*show;
     barrel.position.y-=.044*crouch;
     barrel.rotation.z-=.12*crouch
   };
   job.gaze=.35*crouch-.11*show;
   job.yaw=q.phase==='inspect'?(q.close?.31:.45)*sin(3*at):0;
   if(looking)job.yaw+=show*max(-.64,min(.64,angle(atan2(q.x-e.x,q.z-e.z)-e.dir)));
   if(q.lead&&q.partner?.hp&&show>.005){
     job.point=show;job.sweep=.23;
     job.hands=(side,wrist)=>{
       wrist.x+=(.46-wrist.x)*show;
       wrist.y+=(1.4-.16*e.cover-wrist.y)*show;
       wrist.z+=(.24-wrist.z)*show
     }
   }
   return job
 }
 function read(pack,visible){
   const scout=pack.find(e=>e.hp&&e.inquiry?.lead&&!e.alarm&&visible(e));
   if(!scout)return '';
   const q=scout.inquiry;
   if(q.phase==='approach'){
     const watch=pack.some(e=>e!==scout&&e.hp&&e.inquiry?.phase==='watch'&&visible(e));
     if(watch)return '一个出来了　·　还有人留守';
     return q.kind==='portal'?'他朝开门的地方过来了':q.kind==='watchBlock'?'他往西墙找打梆子的人去了':q.kind==='horse'?'他循着马嘶声去了':'他往瓷响那边去了'
   }
   if(q.phase==='inspect')return q.kind==='portal'?'他在看门缝':q.close?'他正低头找碎瓷':'他在四下张望';
   return q.phase==='return'?'他要回去了':''
 }
 return {cancel,issue,tick,gesture,read}
}
