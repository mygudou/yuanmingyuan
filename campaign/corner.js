// 一个人去看墙后，剩下的人守住缺口。每人只有自己看见的两处脚步。
// A trace is made on a positive, fresh visibility test. Neither the planner
// nor the search animation can read a concealed player's current position.
function makeCornerWatch(nav,streets,visible){
 const {hypot,atan2,sin,cos,abs,min,max,exp}=Math,drill=GardenPatrol;
 const gap=(e,a)=>hypot(e.x-a[0],e.z-a[1]);
 const angle=v=>atan2(sin(v),cos(v));
 function remember(e,p,eye,time){
   const prev=e.sighting;
   const d=prev?time-prev.t:8;
   let vx=0,vz=0;
   if(d>.001&&d<.45){
     const k=min(1,5.4*d/(hypot(p.x-prev.x,p.z-prev.z)||.001));
     vx=prev.vx*.42+(p.x-prev.x)*k*.58/d;
     vz=prev.vz*.42+(p.z-prev.z)*k*.58/d
   }
   e.sighting={x:p.x,z:p.z,y:p.y,height:eye-p.y,vx,vz,t:time,ref:e.search}
 }
 function guess(e,last){
   // A high screen is an actual landmark. When a visible run ends at
   // one edge, check the far face of the timber instead of extrapolating
   // the runner all the way past the other edge.
   for(const f of streets.frames){
     const a=(last.x-f.x)*f.c-(last.z-f.z)*f.s;
     const b=(last.x-f.x)*f.s+(last.z-f.z)*f.c;
     const before=(e.x-f.x)*f.s+(e.z-f.z)*f.c;
     if(b<.41||b>3.5||abs(a)>2.35||before>-.7)continue;
     const across=last.vx*f.c-last.vz*f.s;
     const side=abs(across)>.52?Math.sign(across):f.side;
     const u=.16*side,w=max(1.12,min(2.36,b));
     const x=f.x+u*f.c+w*f.s,z=f.z-u*f.s+w*f.c;
     if(!nav.clear(x,z,last.y,.34)||!streets.free(x,z,.32))continue;
     return {x,z,y:nav.floor(x,z,last.y),height:last.height,screen:true}
   }
   const x=last.x+last.vx*.33,z=last.z+last.vz*.33;
   if(!nav.line(last.x,last.z,x,z,.32,last.y)||!streets.free(x,z,.34))return last;
   return {x,z,y:nav.floor(x,z,last.y),height:last.height}
 }
 // Find an oblique view of the last step, allowing a short continuation
 // only in the direction that was seen. A post cannot fire from here on
 // the strength of this estimate. Normal hearing and sight remain in use.
 function flank(e,group,last,level){
   const aim=guess(e,last);
   const D=hypot(aim.x-e.x,aim.z-e.z);
   if(D<5.1||D>26.2)return;
   const nx=(aim.x-e.x)/D,nz=(aim.z-e.z)/D;
   const lateral=last.vx*nz-last.vz*nx;
   const side=abs(lateral)>.34?Math.sign(lateral):e.side;
   const reach=min(D-4.35,[7.6,10.68,12.42][level]);
   let best;
   for(const scale of [1,.74,.48])for(const s of [side,-side])for(const width of [4.42,5.86,2.88,7.22,8.62]){
     const u=reach*scale,r=s*width;
     const x=e.x+nx*u+nz*r,z=e.z+nz*u-nx*r;
     if(hypot(x-e.home[0],z-e.home[1])>18||!nav.clear(x,z,e.y,.41)||!streets.free(x,z,.4))continue;
     const y=nav.floor(x,z,e.y);
     if(abs(y-e.y)>1.32||group.some(o=>o!==e&&o.hp&&hypot(x-o.x,z-o.z)<2.05))continue;
     // Prefer a direct walk; a nearby corner may require the route planner.
     let open=nav.line(e.x,e.z,x,z,.354,e.y);
     const n=Math.ceil(hypot(u,r)/.31);
     for(let i=1;open&&i<=n;i++)open=streets.free(e.x+(x-e.x)*i/n,e.z+(z-e.z)*i/n,.33);
     const price=(open?0:2.72)+abs(width-4.5)*.23+(s===side?0:.89)+(1-scale)*2.4;
     if(best&&price>=best.price)continue;
     if(!visible(x,y+1.29,z,aim.x,aim.y+min(1.44,aim.height),aim.z))continue;
     best={price,s,target:[x,z],aim}
   }
   return best
 }
 function available(e,now){
   return e.hp&&!e.buddy&&!e.tarry&&e.approach!=='waiting'&&!e.departure&&!e.forward&&!e.bound&&!e.pathIn?.length&&
     !e.stun&&!e.reload&&!e.bash&&!e.warning&&!e.fire&&!e.inquiry&&!e.signal&&!e.relief&&
     e.role!=='looting'&&!(e.drawnTo>now)&&!(e.traceAfter>now)
 }
 function plan(group,now,level,posted=null){
   if(group.some(e=>e.hp&&(e.trace||e.bound||e.traceAfter>now)))return;
   const exposed=group.some(e=>e.hp&&e.alarm&&e.clear);
   const sighted=[];
   for(const e of group){
     const l=e.sighting;
     if(!l||l.ref!==e.search||now-l.t>1.52||!available(e,now)||e.clear)continue;
     if(now-l.t<.39)return;
     if(e.street&&!e.street.opened)continue;
     sighted.push(e)
   }
   // The far file may still see a shoulder beyond the board. One clear
   // angle does not suppress a search by the two men who lost it.
   if(!sighted.length||exposed&&sighted.length<2)return;
   // The unencumbered file moves first. Keep a man already posted at
   // a screen behind it if there is another pair of eyes available.
   const cost=e=>(e.street?4:0)+(e.order==='support'||e.rifle?2.7:0)+gap(e,[e.sighting.x,e.sighting.z])*.19;
   sighted.sort((a,b)=>cost(a)-cost(b)||a.idx-b.idx);
   let leader,way;
   for(const e of sighted){
     const l=e.sighting;
     // A man who just answered his file mate keeps that doorway.
     // Let the other file take the walk around the wall.
     if(e===posted||l.closed||exposed&&l.covered)continue;
     way=flank(e,group,l,level);
     // A sealed corner will not open merely because another animation
     // frame elapsed. Retry only after a fresh observation.
     if(!way)l.closed=true;
     else if(exposed&&!way.aim.screen)l.covered=true;
     if(way&&(!exposed||way.aim.screen)){leader=e;break}
   }
   if(!leader)return;
   for(const e of sighted){
     const lead=e===leader,l=e.sighting,at=[e.x,e.z];
     e.trace={stage:lead?'listen':'guard',at,start:now,time:now,mark:l,
       target:lead?way.target:at,aim:lead?way.aim:l,side:lead?way.s:e.side,
       hold:level===0?5.4:7.5,level,post:e.street,seen:e.search};
     e.traceAfter=now+13;
     e.alarm=false;e.hidden=e.blocked=e.notice=e.check=0;
     e.alertUntil=max(e.alertUntil||0,now+e.trace.hold);e.searchTime=now+e.trace.hold;
     if(lead)e.street=null;
     drill.stop(e)
   }
   return leader
 }
 function cancel(e){
   const q=e.trace;if(!q)return;
   if(q.post&&!e.street&&!e.inquiry&&gap(e,q.at)<.31&&!e.alarm)e.street=q.post;
   if(q.seen===e.search){e.search=null;e.searchTime=0}
   e.trace=null;e.check=e.blocked=0;drill.stop(e)
 }
 function change(e,q,phase,now){
   drill.stop(e);q.time=now;q.stage=phase;e.blocked=q.idle=0;
   q.guide=null;q.last=[e.x,e.z]
 }
 function travel(e,q,dt,walk){
   if(gap(e,q.target)<.23)return true;
   if(!q.guide)q.guide=makeGardenGuide(nav,streets,[[e.x,e.z],q.target]);
   q.guide.update(e,1,1,dt,e.blocked,false);
   if(gap(e,q.last)>.21){q.last=[e.x,e.z];q.idle=0}
   else q.idle+=dt;
   if(q.guide.waiting){drill.stop(e);return false}
   const [x,z]=q.guide.target(1);
   walk(e,x,z,q.stage==='back'?1.81:[1.98,2.46,2.68][q.level],dt,.002);
   return gap(e,q.target)<.23
 }
 function tick(e,now,dt,walk){
   const q=e.trace;
   if(!q)return false;
   if(!e.hp||e.alarm||e.stun||e.reload||e.signal||e.bash||e.inquiry||q.seen!==e.search||now-q.start>17){
     cancel(e);
     if(e.alarm){
       // Plant both boots after reacquisition. Leave a real window to
       // duck or retreat, even if the shot before the turn was due.
       e.trigger=max(e.trigger,1.78);e.setFeet=now+.28;
       // Do not accept a second flank order on the very step that
       // opened this lane. That turns one move into a sideways zigzag.
       if(q.stage!=='guard'){
         e.nextOrder=max(e.nextOrder||0,now+3.4);e.movedUp=true
       }
     }
     return false
   }
   const age=now-q.start,t=now-q.time;
   const bearing=atan2(q.aim.x-e.x,q.aim.z-e.z);
   const stop=q.stage==='listen'||q.stage==='guard'||q.stage==='look';
   e.cover+=((q.stage==='guard'?.56:stop?.32:.04)-e.cover)*(1-exp(-dt*4.7));
   if(q.stage==='listen'){
     drill.stop(e);drill.face(e,bearing,dt,3.7);
     if(t>.37)change(e,q,'round',now)
   }else if(q.stage==='guard'){
     drill.stop(e);
     drill.face(e,bearing+.18*sin(t*1.66+e.pattern),dt,3.6);
     if(age>q.hold)cancel(e)
   }else if(q.stage==='round'){
     if(travel(e,q,dt,walk)||t>5.97||q.idle>1.02)change(e,q,'look',now)
   }else if(q.stage==='look'){
     drill.stop(e);
     drill.face(e,bearing+q.side*.52*sin(t*2.12),dt,4.8);
     if(t>2.98){change(e,q,'back',now);q.target=q.at}
   }else if(q.stage==='back'){
     if(travel(e,q,dt,walk)||t>8.88||q.idle>1.23)cancel(e)
   }
   return true
 }
 // Only a contacting boot can give the warning. Compare two places
 // with the listener in the same position, so running towards a sentry
 // does not make him sound as though he is rushing the player.
 function foot(e,p,now){
   const q=e.trace;
   if(!q||q.stage!=='round'||!e.move)return false;
   const d=hypot(p.x-e.x,p.z-e.z);
   const near=d<18.5&&gap(p,q.at)>d+1.17&&cos(atan2(p.x-e.x,p.z-e.z)-e.dir)>.17;
   if(!near||q.cue!=null)return false;
   q.cue=now;return true
 }
 function heard(group,now){
   return group.some(e=>e.hp&&e.trace?.cue!=null&&now-e.trace.cue<2.6)
 }
 function gesture(e,now){
    const q=e.trace;
    if(!q||e.alarm||!e.hp||e.stun||e.bash||e.reload)return null;
    // The head looks ahead of the turn. The weight and the rifle follow
    // the boots. Never sweep a loaded muzzle around to face the camera.
    const t=now-q.time,look=q.stage==='look',post=q.stage==='guard';
    const offset=angle(atan2(q.aim.x-e.x,q.aim.z-e.z)-e.dir);
    const job=barrel=>{barrel.rotation.x-=post?.18:look?.12:.065};
    job.gaze=-.06;
    job.yaw=post?.19*sin(t*1.66+e.pattern+.63):look?.34*q.side*cos(t*2.12):
      q.stage==='back'?0:max(-.5,min(.5,offset*.74));
    return job
 }
 return {remember,plan,cancel,tick,gesture,foot,heard}
}
