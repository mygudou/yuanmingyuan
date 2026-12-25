// A diversion is fixed at the sound, never at the thrower's new position.
// One man checks a noise. Others watch the approach from their own posts.
function makeGardenInquiry(nav,streets,answer){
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
   // The same horse twice, just across the road. Stop and listen
   // from here instead of walking the last stretch all over again.
   // A more distant noise still has to be approached.
   if(d<(q.again?9.24:1.86))return null;
   // A loud latch identifies a real opening and a side to check. Get
   // as far as the wood, on this side. The sound never tells a man
   // which way the player went, or even whether anyone is still there.
   if(q.door){
     const leaf=q.door;
     // A man hearing a knock from the far side can step up to
     // the loop. A closing leaf gives him no reason to take hold.
     for(const depth of q.answer?[.725,1.17,1.63,2.06]:[1.17,1.63,2.06]){
       const x=q.x+(depth<1?.25*leaf.side+q.face*.155:.23*leaf.side),z=q.z+q.face*depth;
       if(hypot(x-q.home[0],z-q.home[1])>34.5)break;
       // The guard starts on paving below the terrace. Check space
       // on the destination floor here. The guide and footwork still
       // test each step on the climb from the previous height.
       if(nav.clear(x,z,null,.41)&&streets.free(x,z,.4))return [x,z]
     }
   }
   // A second clink can change the direction, but not the post.
   // Do not walk the whole file across the garden with repeated throws.
   for(let r=min(12.5,d-1.42);r>1.05;r-=.54){
     const x=e.x+r*dx/d,z=e.z+r*dz/d;
     if(hypot(x-q.home[0],z-q.home[1])<13.6&&nav.clear(x,z,e.y,.41)&&streets.free(x,z,.4))return [x,z]
   }
   return null
 }
 function issue(list,kind,spot,now,fixed,visible,bearer){
   const people=[];
   for(const e of list){
     const old=e.inquiry;
     if(e.hp<=0||e.approach==='waiting'||e===fixed||e.bash||e.stun||e.reload||
        e.fire||e.signal||e.alarm||e.warning||e.inspectBody||e.role==='looting'&&kind!=='watchBlock')continue;
     const home=old?.home||[e.x,e.z];
     const post=old?.post||e.street;
     const door=kind==='portal'&&spot.shut!=null?nav.mainLeaves?.[spot.shut]:null;
     const distance=hypot(e.x-spot.x,e.z-spot.z);
     const exit=post&&!post.opened&&gap(e,home)<.4?[post.q.px,post.q.pz]:null;
     const cost=distance+(exit?gap(e,exit):0)+(e.order==='support'?1.5:0)+(e.role==='looting'?34:0);
     const q={start:now,x:spot.x,z:spot.z,home,post,exit,cost,kind,heard:e.search,
       from:old?.from??e.dir,phase:'look',time:0,lead:false,wasOut:old?.wasOut||false};
     if(door&&door.angle===0&&door.center===spot.x&&door.origin===spot.z){
       q.door=door;q.face=e.z<spot.z?-1:1;
       q.answer=spot.knocking===-q.face;
       if(old?.lead)q.cost-=36
     }
     // A second call from the same patch of ground is a reason
     // to listen a little longer. Only men who heard it remember it.
     if(kind==='horse'){
        const old=e.whinny;
        q.again=!!old&&now-old.at<19.6&&hypot(spot.x-old.x,spot.z-old.z)<7.15;
        e.whinny={x:spot.x,z:spot.z,at:now}
     }
     people.push({e,q})
   }
   if(!people.length)return;
   // The man whose lamp just broke recognises the next nearby
   // clink. Give him first refusal among men within a few paces
   // of one another. No knowledge of the thrower enters the order.
   const echo=kind==='china'&&people.find(({e,q})=>e.paneUntil>now&&
      !e.disarmed&&q.cost<14.5&&now-e.lampAt>1.36);
   if(echo)echo.e.paneUntil=0;
   const order=o=>o.q.cost-(o===echo?5.6:0);
   people.sort((a,b)=>order(a)-order(b)||a.e.idx-b.e.idx);
   const leader=people[0].e;
   for(const {e,q} of people){
     e.inquiry=q;q.lead=e===leader;
     if(q.lead)q.partner=people.slice(1).find(other=>visible(e,other.e))?.e;
     if(q.lead&&kind==='china'&&bearer?.(e))q.carrying=bearer;
     if(!q.lead&&kind==='china'&&bearer?.(e)&&!leader.disarmed&&visible(e,leader)&&
        hypot(e.x-leader.x,e.z-leader.z)<8.9){
       q.lamp={holder:e,mate:leader,on:bearer,visible,aim:false,asked:false,answered:false}
     }
     if(q.lead){q.wasOut=true;e.street=null}
     q.after=.32+min(.19,q.cost*.007);
     if(echo&&leader===echo.e){
        if(q.lead&&q.partner)q.echoCheck=visible;
        else if(!q.lead&&visible(e,leader))q.coverPair={scout:leader,visible}
     }
     q.holdFor=q.door?12.1:kind==='watchBlock'?11.75:kind==='horse'?5.9:4.7;
     drill.stop(e)
   }
 }
 function change(e,q,phase,now){
   drill.stop(e);q.phase=phase;q.time=now;
   if(phase!=='inspect')q.sill=false;
   e.blocked=0;q.guide=null
 }
 function inspect(e,q,now){
   q.close=q.kind==='china'&&hypot(e.x-q.x,e.z-q.z)<3.32;
   q.sill=q.door&&q.door.angle===0&&hypot(e.x-q.x,e.z-q.z)<2.28;
   change(e,q,'inspect',now);
   // A detour around the fallen can use up the walker's entire
   // search time. Only the man actually listening stays occupied.
   if(q.again&&e.drawnTo>=now)e.drawnTo=max(e.drawnTo,now+3.63)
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
   const back=q.phase==='return';
   const pace=q.door?(back?2.12:gap(e,q.target)>3?2.57:1.53):(back?1.83:2.17);
   walk(e,x,z,pace,dt,.0005);
   return gap(e,q.target)<.17
 }
 // Keep the light just ahead of the boots that actually moved. Neither
 // the rider's position nor his direction is used. Lose the trail on
 // occlusion, new orders, a rifle shot or a change of daylight.
 function lightFor(e,q,now,dt){
    const lamp=q.lamp;
    if(!lamp)return false;
    const mate=lamp.mate,m=mate.inquiry;
    if(!lamp.on(e)||!mate.hp||mate.stun||mate.alarm||mate.disarmed||!m?.lead||
       m.start!==q.start||m.kind!=='china'||m.phase==='return'||now-q.start>=6||
       !lamp.visible(e,mate)){
       q.lamp=null;return false
    }
    const d=hypot(q.x-mate.x,q.z-mate.z),k=min(1,1.04/max(.01,d));
    const x=mate.x+(q.x-mate.x)*k,z=mate.z+(q.z-mate.z)*k;
    const toward=atan2(x-e.x,z-e.z);
    drill.face(e,toward,dt,3.26);
    const lit=hypot(mate.x-e.x,mate.z-e.z)<7.3&&
       Math.abs(angle(atan2(mate.x-e.x,mate.z-e.z)-e.dir))<.47;
    lamp.aim=lit;lamp.near=lit&&m.phase==='inspect'&&m.close;
    return true
 }
 function checkBack(e,q){
   const mate=q.partner;
   return q.echoCheck&&mate?.hp&&!mate.alarm&&!mate.stun&&mate.inquiry?.start===q.start&&
      mate.inquiry.coverPair?.scout===e&&q.echoCheck(e,mate)
 }
 function tick(e,now,dt,walk){
   const q=e.inquiry;
   if(!q)return false;
   if(e.hp<=0||e.alarm||e.stun||e.reload||e.signal||e.warning||e.bash||q.heard!==e.search||now-q.start>(q.door?41:20)){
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
   const age=now-q.start-(q.paused||0),at=now-q.time,point=atan2(q.x-e.x,q.z-e.z);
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
     const follow=lightFor(e,q,now,dt);
     if(follow||q.reachLight){
       // First take the ring from the strap, then raise the lamp.
       // Put it back before taking hold of the stock again.
       q.reachLight=max(0,min(1,(q.reachLight||0)+(follow?dt/.85:-dt/.68)));
       if(follow||q.reachLight)return true
     }
     // See what the first man does, then check the original road.
     const a=angle(point-q.from),back=ease((at-(q.kind==='watchBlock'?8.35:1.15))/1.9);
     let heading=q.from+a*(1-back*.81)+.15*sin(e.pattern+at*1.9);
     if(q.coverPair){
       // Guard this end of the lane until a visible partner has
       // finished checking, then look once at him before setting out.
       const {scout,visible}=q.coverPair;
       const m=scout.inquiry;
       if(!scout.hp||scout.stun||scout.alarm||m?.start!==q.start||!m.lead||!visible(e,scout)){
         q.coverPair=null
       }else if(age<9.2&&m.phase!=='return'){
         q.holdFor=max(q.holdFor,age+.4+min(.54,q.cost*.035));
         // Only the man beside the sound acknowledges him. Across
         // the lane the last sentry keeps watching the original road.
         if(m.partner===e&&m.phase==='report'&&now-m.time>.17+.024*q.cost)
            heading=atan2(scout.x-e.x,scout.z-e.z)
       }else if(m.partner===e&&m.phase==='return'&&q.holdFor-age<.58){
         heading=atan2(scout.x-e.x,scout.z-e.z)
       }
     }
     drill.face(e,heading,dt,3.3);
     if(age>q.holdFor)home(e,q,now)
   }else if(q.phase==='inspect'){
     // Alone with a lantern, search the far side of the sound as
     // well, then look back before returning to the road. This uses
     // the original clink. A silhouette can still interrupt the search.
     const slow=q.carrying?.(e)&&q.close;
     if(q.close)e.stoop=.89*ease((at-.16)/.42)*(1-ease((at-(slow?2.56:1.18))/.53));
     // Pause with one ear towards the seam. When the boards part,
     // let the usual sight and recognition tests deal with the gap.
     if(q.sill&&q.door.angle!==0)q.sill=false;
     if(q.sill&&q.answer&&!q.tried&&at>.635){
       q.tried=true;q.tap=answer?.(e,q)
     }
     const hold=q.answer&&q.sill?ease((at-.23)/.47)*(1-ease((at-1.45)/.39)):0;
     const glance=q.sill?q.door.side*.63*ease(at/.54)*(1-ease((at-1.87)/.6)):.44*sin(3.3*at);
     // Hold the head to one side, look back to the hoofbeats once.
     const listen=q.again?e.side*(.38*ease(at/.82)-.63*ease((at-1.46)/.83)+.25*ease((at-2.89)/.72)):glance;
     const sweep=slow?.68*sin(1.9*at)*ease(at/.46)*(1-ease((at-3.3)/1.06)):listen;
     const direct=q.face===1?Math.PI:0;
     const angle=sweep*(1-hold)+hold*Math.atan2(sin(direct-point),cos(direct-point));
     drill.stop(e);drill.face(e,point+angle,dt,2.9);
     if(at>(q.sill?2.59:slow?4.38:q.again?3.63:1.75)){
       if(q.close&&checkBack(e,q))change(e,q,'report',now);
       else home(e,q,now)
     }
   }else if(q.phase==='report'){
     // Nothing here. Stand up, face a man who can see this reply,
     // and shake the head once. End it if his attention goes elsewhere.
     if(at>2.36||!checkBack(e,q))home(e,q,now);
     else{
       drill.stop(e);
       const mate=q.partner,toward=atan2(mate.x-e.x,mate.z-e.z);
       drill.face(e,toward,dt,3.36);
       if(Math.abs(angle(toward-e.dir))<.19)q.answerAt??=now;
       if(q.answerAt!=null&&now-q.answerAt>.97)home(e,q,now)
     }
   }else if(q.phase==='approach'){
     if(age>(q.door?16.8:7.85)||e.blocked>.51||q.delay>1.12||q.wait>.7)inspect(e,q,now);
     else if(move(e,q,dt,walk)){
       const next=q.target===q.exit?direction(e,q):null;
       if(next)approach(e,q,next);
       else inspect(e,q,now)
     }
   }else if(q.phase==='return'){
     if(move(e,q,dt,walk)||q.delay>1.19||q.wait>.8||at>(q.door?19:9.63)){
       drill.stop(e);cancel(e)
     }
   }
   return true
 }
 // Read the road, glance at a second man, then look for the cause at
 // ankle height. Keep a carrier hand on the fore-end while walking.
 function gesture(e,now,lamp){
   const q=e.inquiry;
   if(!q||!e.hp||e.alarm||e.bash||e.reload||e.stun)return null;
   const t=now-q.start-(q.paused||0),at=now-q.time;
   const looking=q.phase==='look'||q.phase==='watch';
   const crouch=e.stoop||0;
   const show=looking?ease(t/.23)*(1-ease((t-.47)/.27)):0;
   const pause=q.again&&q.phase==='inspect'?ease(at/.51)*(1-ease((at-2.56)/.88)):0;
   const listen=pause*(.22-.47*ease((at-1.09)/.69));
   const r=q.tap;
   const touch=!r||r.cancelled||r.age>.65?0:ease((r.age+.136)/.269)*(1-ease((r.age-.39)/.25));
   const job=barrel=>{
     if(lamp?.hand){
       const k=lamp.hand;
       barrel.position.x+=(-.263-barrel.position.x)*k;
       barrel.position.z+=(.062-barrel.position.z)*k;
       barrel.rotation.x+=(-1.14-barrel.rotation.x)*k;
       barrel.rotation.y+=(-.48-barrel.rotation.y)*k;
       barrel.rotation.z+=(-.08-barrel.rotation.z)*k
     }
     barrel.rotation.x+=.31*crouch+.13*show;
     if(pause){
        barrel.rotation.y+=.21*pause*e.side;
        barrel.rotation.x+=.15*pause;
        barrel.position.z-=.074*pause
     }
     barrel.position.y-=.044*crouch;
     barrel.rotation.z-=.12*crouch;
     if(touch){
       // Keep the muzzle and stock away from the wood. The left
       // hand carries the gun while the right reaches forward.
       barrel.position.x+=(-.28-barrel.position.x)*touch;
       barrel.position.z+=(.11-barrel.position.z)*touch;
       barrel.rotation.x+=(-1.24-barrel.rotation.x)*touch;
       barrel.rotation.y+=(-.56-barrel.rotation.y)*touch;
       barrel.rotation.z+=(-.12-barrel.rotation.z)*touch
     }
   };
   job.gaze=.35*crouch-.11*show+.143*pause;
   job.yaw=q.phase==='inspect'?(q.again?e.side*listen:(q.close?.31:.45)*sin(3*at)):0;
   if(q.phase==='report'&&q.answerAt!=null){
      const t=min(1,max(0,(now-q.answerAt)/.94));
      job.yaw=.42*sin(2*Math.PI*t)*sin(Math.PI*t);
      job.gaze=.075*sin(t*Math.PI)
   }
   if(q.phase==='inspect'&&q.sill){
     const lean=ease(at/.47)*(1-ease((at-1.83)/.59));
     job.yaw=lean*q.door.side*.35*(1-touch);job.gaze=.19*lean;
     if(touch&&e.unit?.localContact){
       const axis=r.axis??=e.unit.root.position.clone();
       const wrist=r.wrist??=axis.clone(),palm=r.palm??=axis.clone(),rim=r.rim??=axis.clone();
       const a=r.angle,f=r.side;
       rim.set(q.x+.25*q.door.side,2.037-.199*cos(a)-.012*sin(a),q.z+f*(.2505+.199*sin(a)-.012*cos(a)));
       job.reachSide=1;job.letGo=touch;job.axis=axis;
       job.hands=(side,hand)=>{
         wrist.copy(rim);wrist.z+=f*.08;wrist.y-=.009;
         e.unit.localContact(wrist);e.unit.localContact(palm.copy(rim));
         axis.subVectors(palm,wrist).normalize();
         hand.lerp(wrist,touch)
       };
       job.contact=(side,h,c)=>{
         if(side!==1||touch<.999||!c)return;
         q.gap=e.unit.worldContact(palm.copy(c)).distanceTo(rim)
       }
     }
   }
   if(lamp&&lamp.hand>0&&q.phase==='watch'&&e.unit){
      // Local hand targets and a world measurement from the actual
      // palm. The brass handle stays attached to the little cage.
      const draw=lamp.hand;
      const rig=q.lightHand??={};
      const axis=rig.axis??=e.unit.root.position.clone();
      const ring=rig.ring??=axis.clone(),palm=rig.palm??=axis.clone(),wrist=rig.wrist??=axis.clone();
      job.reachSide=1;job.letGo=draw;job.axis=axis;
      job.hands=(side,hand)=>{
        if(side!==1)return;
        ring.set(lamp.dx,lamp.dy,lamp.dz);
        e.unit.localContact(e.unit.root.localToWorld(ring));
        wrist.set(.019,.017,-.073).add(ring);
        axis.subVectors(ring,wrist).normalize();hand.lerp(wrist,draw)
      };
      job.contact=(side,h,c)=>{
        if(side!==1||draw<.995||!c)return;
        rig.gap=palm.copy(c).distanceTo(ring)
      };
      job.gaze+=.085*draw
   }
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
   if(scout.doorStep)return scout.doorStep.look!=null?'他回头看了看':'他转身让开了门';
   if(q.phase==='approach'){
     const watch=pack.some(e=>e!==scout&&e.hp&&e.inquiry?.phase==='watch'&&visible(e));
     if(watch)return '一个出来了　·　还有人留守';
     return q.kind==='portal'?'他朝门响的地方过来了':q.kind==='watchBlock'?'他往西墙找打梆子的人去了':q.kind==='horse'?'他循着马嘶声去了':'他往瓷响那边去了'
   }
   if(q.phase==='report')return q.answerAt==null?'他回头看同伴':'他朝同伴摇了摇头';
   if(q.phase==='inspect')return q.again?'他认出了刚才那声马嘶':q.sill?'他在门缝前听动静':q.kind==='portal'?'他在往门口看':q.close?'他正低头找碎瓷':'他在四下张望';
   return q.phase==='return'?'他要回去了':''
 }
 return {cancel,issue,tick,gesture,read,home}
}
