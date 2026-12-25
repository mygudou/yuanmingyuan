// Borrow the far end of a barricade. A man gets one decision per shot.
// His plan knows where the threat WAS, and which pieces of the street
// are occupied. It never takes a live target to update the destination.
function makeGardenRelief(nav,streets,clear){
 const {abs,atan2,hypot,min,max,cos,sin,exp}=Math;
 const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const ramp=u=>{u=min(1,max(0,u));return u*u*(3-2*u)};
 const {shared,across}=GardenPatrol;
 function plan(e,team,m){
   if(team.some(o=>o!==e&&o.hp&&o.relief&&!o.relief.wait))return;
   const room=(x,z)=>!shared(e,team,x,z,1.25);
   let pick,best=Infinity;
   for(const frame of streets.frames){
     if(frame.player||frame.fell||gap(frame,e)>7.9)continue;
     const post=frame.parts.find(o=>o.h>.65);
     if(!post)continue;
     const span=gap(m,post);
     if(span<4.8)continue;
     const dx=(post.x-m.x)/span,dz=(post.z-m.z)/span;
     for(const away of [1.14,1.78,2.43,3.17,4.12])for(const side of [0,-.24,.24]){
       const x=post.x+dx*away+dz*side,z=post.z+dz*away-dx*side;
       const d=hypot(x-e.x,z-e.z);
       if(d<1.18||d>5.89||d>=best||span+away+1.05<gap(m,e)||!room(x,z)||across(e,team,x,z,m))continue;
       const y=nav.floor(x,z,e.y);
       if(!Number.isFinite(y)||abs(y-e.y)>.34||!streets.free(x,z,.39)||!nav.line(e.x,e.z,x,z,.35,e.y))continue;
       // Both shoulder and chest must actually disappear. A painted
       // shadow on the paving or a low basket is not protection.
       if(clear(m,x,y+1.31,z)||clear(m,x,y+.91,z))continue;
       const ux=(e.x-x)/d,uz=(e.z-z)/d;
       let out,blocked=false;
       for(let u=.14;u<d;u+=.16){
         const a=x+ux*u,b=z+uz*u;
         if(!streets.free(a,b,.345)||shared(e,team,a,b,.96)||across(e,team,a,b,m)){blocked=true;break}
         if(!out&&u>.87&&u<2.74&&room(a,b)){
           const h=nav.floor(a,b,e.y);
           if(clear(m,a,h+1.27,b)&&clear(m,a,h+1.04,b))out={x:a,z:b}
         }
       }
       if(blocked||!out)continue;
       const hide={x,y,z},cost=d+.26*gap(hide,out)+.83*abs(side)+.09*away;
       if(cost<best){best=cost;pick={hide,out,mark:m,post:frame}}
     }
   }
   return pick
 }
 function remember(e,now,x,y,z){
   if(e.hp&&!e.street&&!e.signal&&!e.trace&&!e.inquiry&&e.role!=='looting'&&
      e.dist>=7.1&&e.dist<26)e.relief={wait:true,start:now,mark:{x,y,z}}
 }
 function moving(e){
   const q=e.relief;
   return !!(q&&(q.state==='run'||q.state==='out'))
 }
 function finish(e,now){
   const q=e.relief;e.relief=null;
   if(!q||q.wait)return;
   e.check=0;e.blocked=0;e.setFeet=now+.32;e.trigger=max(e.trigger,1.63);
   GardenPatrol.stop(e)
 }
 function tick(e,team,now,dt,walk){
   let q=e.relief;
   if(!q)return false;
   if(q.wait){
     if(now-q.start<.62)return false;
     const route=plan(e,team,q.mark);
     if(!route||!e.reload||now-q.start>1.5){e.relief=null;return false}
     const bearing=atan2(route.hide.x-e.x,route.hide.z-e.z)-e.dir;
     q=e.relief={...route,start:q.start,at:now,state:'look',side:sin(bearing)<0?-1:1};
     e.blocked=0;e.bound=null;e.pathIn=null
   }
   const t=now-q.at;
   if(q.state==='look'){
     GardenPatrol.stop(e);
     if(t>.73){q.state='run';q.at=now}
   }else if(q.state==='down'){
     GardenPatrol.stop(e);
     GardenPatrol.face(e,atan2(q.mark.x-e.x,q.mark.z-e.z),dt,5.6);
     if(!e.reload){q.state='out';q.at=now}
   }else{
     const leaving=q.state==='out',to=leaving?q.out:q.hide;
     // A companion may have raised his gun after the plan was made.
     const k=min(1,.51/max(.01,gap(e,to)));
     if(across(e,team,e.x+(to.x-e.x)*k,e.z+(to.z-e.z)*k,q.mark)){
       GardenPatrol.stop(e);e.blocked+=dt;
       if(e.blocked>.54||t>3.32)finish(e,now);
       return true
     }
     if(t>3.32||e.blocked>.38||shared(e,team,to.x,to.z,.88)){
       finish(e,now);return false
     }
     if(walk(e,to.x,to.z,leaving?1.84:2.83,dt,.078)){
       if(leaving){finish(e,now);return true}
       q.at=now;q.state='down';e.check=0
     }
   }
   e.cover+=((q.state==='down'?.96:0)-e.cover)*(1-exp(-dt*8.7));
   return true
 }
 // Once the road is held, nobody shoots any longer. In an observed
 // fight one man calls the others back. A quiet bypass has no such call.
 function recall(team,now){
   const group=team.filter(e=>e.hp&&e.approach!=='waiting'&&!e.disarmed);
   if(group.length<2||!group.some(e=>e.alerted||e.alarm||e.fired!=null))return null;
   const rank=e=>(e.clear?25:0)+(e.fired!=null?4:0)-(e.dist||0)*.14-(e.reload?1:0);
   const lead=group.filter(e=>!e.stun&&!e.bash&&e.fire<.25).sort((a,b)=>rank(b)-rank(a))[0];
   if(!lead)return null;
   const back=lead.watch+Math.PI;
   const center=group.reduce((p,o)=>({x:p.x+o.x-lead.x,z:p.z+o.z-lead.z}),{x:0,z:0});
   const lateral=e=>(e.x-lead.x)*cos(back)-(e.z-lead.z)*sin(back);
   group.sort((a,b)=>lateral(a)-lateral(b));
   const lines=[];
   let wait=.54;
   for(let i=0;i<group.length;i++){
     const e=group[i],call=e===lead;
     const side=i*2<group.length-1?-1:1;
     const heading=back+(i-(group.length-1)*.5)*.19;
     const file=e.muster={call,start:now,leave:call?1.17:wait,at:call?atan2(center.x,center.z):atan2(lead.x-e.x,lead.z-e.z)};
     if(!call)wait+=.165;
     // Test short playable lanes, not camera directions. Prefer a clean
     // straight exit, leave other men's places and return lanes open.
     let best=1.26;
     for(const angle of [0,.41,-.41,.87,-.87,1.34,-1.34,1.94,-1.94]){
       const a=heading+side*angle,dx=sin(a),dz=cos(a);
       let d=0;
       for(let k=1;k<=30;k++){
         const u=.3*k,x=e.x+dx*u,z=e.z+dz*u;
         if(!streets.free(x,z,.37)||group.some(o=>o!==e&&hypot(x-o.x,z-o.z)<.98)||
            lines.some(r=>r.some(b=>hypot(x-b.x,z-b.z)<1.04)))break;
         d=u
       }
       const score=d-1.28*abs(angle);
       if(score<=best)continue;
       const x=e.x+dx*d,z=e.z+dz*d;
       if(!nav.line(e.x,e.z,x,z,.37,e.y))continue;
       file.path={x,z,a};best=score;
       if(d>=9)break
     }
     if(file.path){
        const t=file.path,d=gap(e,t),trace=[];
        for(let u=0;u<=d;u+=.44)trace.push({x:e.x+sin(t.a)*u,z:e.z+cos(t.a)*u});
        lines.push(trace)
     }
   }
   return lead
 }
 function leave(e,now,dt,walk,firedAt){
    const q=e.muster;
    if(!q)return false;
    const t=now-q.start;
    // An incoming shot breaks the gesture immediately.
    if(firedAt>q.start)q.leave=min(t,q.leave);
    if(t<q.leave){
      GardenPatrol.stop(e);
      GardenPatrol.face(e,q.at,dt,q.call?3.5:4.1);
      return true
    }
    if(q.path)e.retireDir=q.path.a;
    if(!q.path||t>5.6||e.blocked>.42||walk(e,q.path.x,q.path.z,2.83,dt,.12)){
      e.muster=null;e.blocked=0;return false
    }
    return true
 }
 // The south forecourt has three bridges. A straight line behind a
 // man's original post almost always ends at the stone balustrade.
 // Assign the file once, in its left-to-right order after the signal.
 function river(team){
    const group=team.filter(e=>e.departure!=null&&!e.disarmed&&!e.quiet&&e.die<1&&
      e.z>1170&&e.z<1200&&abs(e.x-669)<25);
    const end=e=>e.muster?.path||e;
    group.sort((a,b)=>end(a).x-end(b).x);
    const n=group.length;
    for(let i=0;i<n;i++){
       const e=group[i],a=end(e),k=i*2-n+1;
       const wing=k<0||!k&&a.x<669?-1:1;
       const main=n>=3&&i>0&&i<n-1;
       const span=main?1.12:6.62;
       const bridge=669+wing*span,door=669+wing*19.5;
       const points=[
         [bridge,1167.47],[bridge,1157.42],
         [bridge+wing*1.9,1155.13],[door-wing*1.48,1153.67],
         [door,1153.33],[door,1148.65],
         [door+wing*(main?-2.1:2.16),1148.58]
       ];
       e.backRoad={points,at:0,wing,bridge,main};
    }
 }
 // A stopped rider can fill a side bridge or the passage through a
 // wing. Check the narrow stretch, not the player's camera. Once a man
 // has committed to the alternative, clearing the way won't turn him back.
 function newWay(e,q,p,dt){
    const door=669+q.wing*19.5;
    const bridge=q.at<2&&!q.changed;
    const arch=q.at>=3&&q.at<=5&&!q.outside;
    if(!bridge&&!arch)return;
    const near=gap(e,p)<6.14&&abs(e.y-p.y)<1.3;
    const jam=near&&(bridge?
       !q.main&&p.z<e.z&&p.z>1158&&p.z<1168&&abs(p.x-q.bridge)<1.08:
       p.z<1153.33&&p.z>1147.8&&abs(p.x-door)<1.1)&&
       nav.line(e.x,e.z,p.x,p.z,.18,e.y);
    q.check=jam?(q.check||0)+dt:0;
    if(q.check<.35&&e.blocked<.32)return;
    const side=q.wing;
    if(bridge){
       if(e.z<1166.51)q.back=[q.bridge,1167.31];
       const x=669+side*(q.main?6.62:1.12);
       q.at=0;q.changed=true;q.bridge=x;
       q.points[0]=[x,1167.47];q.points[1]=[x,1157.42];
       q.points[2]=[x+side*1.9,1155.13]
    }else{
       if(e.z<1152.89)q.back=[door,1153.39];
       q.at=4;q.outside=true;
       q.points[4]=[door+side*3.64,1153.51];
       q.points[5]=[669+side*31.72,1152.86];
       q.points[6]=[669+side*(q.main?36:39),1150.47]
    }
    e.blocked=e.waited=q.check=0;
    e.probe=e.bypass=e.march=null;
    GardenPatrol.stop(e)
 }
 // Read the next corner before turning the feet. Use the same path
 // the man has, including a blocked bridge, and ease out after he turns.
 function readCorner(e,q,dt){
    const target=q.back||q.points[q.at];
    const next=!q.back&&q.points[q.at+1];
    let yaw=0;
    if(target){
       let x=target[0]-e.x,z=target[1]-e.z;
       const d=hypot(x,z);
       if(next&&d<2.68){
          const u=next[0]-target[0],v=next[1]-target[1],lead=2.24*ramp((2.68-d)/2.31)/hypot(u,v);
          x+=u*lead;z+=v*lead
       }
       const angle=atan2(x,z)-e.dir;
       yaw=max(-.62,min(.62,atan2(sin(angle),cos(angle))))
    }
    q.look=(q.look||0)+(yaw-(q.look||0))*(1-exp(-dt*7.9))
 }
 function cross(e,dt,walk,p){
    const q=e.backRoad;
    if(!q.back)newWay(e,q,p,dt);
    readCorner(e,q,dt);
    if(q.back){
       if(walk(e,q.back[0],q.back[1],2.42,dt,.13))q.back=null;
       return
    }
    const point=q.points[q.at];
    if(!point){
       GardenPatrol.stop(e);
       // Face the opening on the side we just used, even if the
       // rider reaches the other bank before the camera cuts away.
       const door=669+q.wing*19.5;
       GardenPatrol.face(e,atan2(door-e.x,1151.2-e.z),dt,2.81);
       return
    }
    const [x,z]=point;
    if(walk(e,x,z,q.at>4?2.34:2.97,dt,.131))q.at++
 }
 function command(e,now){
    const q=e.muster;
    if(!q||!q.call||e.departure==null||now-q.start>=q.leave||e.die>1)return null;
    const t=now-q.start;
    const hand=ramp((t-.08)/.25)*(1-ramp((t-.78)/.39)),sweep=ramp((t-.62)/.48);
    const job=gun=>{
       gun.rotation.x+=.41*hand;gun.rotation.y-=.14*hand;
       gun.position.y-=.059*hand
    };
    job.point=hand;job.sweep=sweep;
    job.yaw=.19*hand;job.gaze=-.083*hand;
    job.hands=(side,w)=>{
      if(side<0)return;
      w.x+=(.31+.23*sweep-w.x)*hand;
      w.y+=(1.98-.54*sweep-w.y)*hand;
      w.z+=(.14-.39*sweep-w.z)*hand
    };
    return job
 }
 function gesture(e,now){
   if(e.muster)return command(e,now);
   if(e.backRoad&&abs(e.backRoad.look)>.012){
      const job=()=>{};
      job.yaw=e.backRoad.look;
      return job
   }
   const q=e.relief;
   if(!q||q.wait||!e.hp||q.state==='down'||q.state==='out')return null;
   const t=now-q.at,sign=q.side;
   const lift=q.state==='look'?ramp(t/.21)*(1-ramp((t-.45)/.28)):0;
   const amount=q.state==='look'?ramp(t/.24):1;
   const job=barrel=>{
     barrel.position.y-=.1*amount;barrel.rotation.x+=.33*amount
   };
   // A low cut towards the shelter, fingers pointing sideways. Never
   // show the high palm used to accept a challenge on this beat.
   job.yaw=sign*.93*lift;job.gaze=-.078*amount;
   if(lift){
     job.point=lift;job.sweep=.24;job.indicate=sign;
     job.hands=(i,w)=>{
       if(i<0)return;
       const cut=ramp((t-.079)/.37);
       w.x+=(.235+sign*(.119+.152*cut)-w.x)*lift;
       w.y+=(1.231-.149*cut-w.y)*lift;w.z+=(.369+.062*cut-w.z)*lift
     }
   }
   return job
 }
 function report(e){
   const q=e.relief;
   if(!q||q.wait||!e.hp)return null;
   return {state:q.state,hide:{...q.hide},out:{...q.out},mark:{...q.mark}}
 }
 return {plan,remember,moving,finish,tick,gesture,report,recall,leave,river,cross}
}
