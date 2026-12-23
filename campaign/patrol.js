// Foot drill for the patrols. Angles here follow the soldiers' local +Z.
// Each order has a destination in the courtyard, never a velocity tied to
// the player's camera. Lift a musket only after planting both feet.
const GardenPatrol=(()=>{
 const {abs,atan2,sin,cos,min,max,hypot,exp,PI}=Math;
 const angle=a=>atan2(sin(a),cos(a));
 function face(e,toward,dt,rate=5.6){
    const d=angle(toward-e.dir);
    e.dir+=max(-rate*dt,min(rate*dt,d*(1-exp(-dt*15))));
    return abs(angle(toward-e.dir))
 }
 function stop(e){
    e.move=e.strafe=e.pace=0
 }
 function walk(e,x,z,speed,dt,nav,streets,others,p,arrival=.13){
    const d=hypot(x-e.x,z-e.z);
    if(d<arrival){stop(e);return true}
    const desired=atan2(x-e.x,z-e.z);
    // Try an angled step only if the unobstructed line really is closed.
    // Remember the side around a post instead of flipping on every tick.
    const side=e.detour||e.side;
    const stride=dt*min(speed,(e.pace||0)+dt*8.4,.65+3.7*d);
    const length=min(stride,d);
    const towardPlayer=hypot(p.x-e.x,p.z-e.z);
    for(const shift of [0,.53*side,-.53*side,1.08*side,-1.08*side]){
       const heading=desired+shift,X=e.x+sin(heading)*length,Z=e.z+cos(heading)*length;
       if(!nav.clear(X,Z,e.y,.31)||!streets.free(X,Z,.305))continue;
       if(towardPlayer<1.12&&hypot(p.x-X,p.z-Z)<towardPlayer)continue;
       if(others.some(o=>o!==e&&(o.hp||e.muster&&o.muster&&o.die<1)&&o.approach!=='waiting'&&
         hypot(o.x-X,o.z-Z)<.85&&hypot(o.x-X,o.z-Z)<hypot(o.x-e.x,o.z-e.z)))continue;
       if(shift)e.detour=Math.sign(shift);
       const gap=face(e,heading,dt,speed>2?7:5.6);
       if(gap>.51){stop(e);e.turnTime=(e.turnTime||0)+dt;if(e.turnTime>.78)e.blocked+=dt;return false}
       e.turnTime=0;e.stride=heading;e.x=X;e.z=Z;e.y=nav.floor(X,Z,e.y);
       e.pace=length/dt;e.move=min(1,e.pace/2.43);e.strafe=0;e.blocked=0;
       return hypot(X-x,Z-z)<arrival
    }
    face(e,desired,dt);e.blocked+=dt;stop(e);return false
 }
 // A beat has two ends and a path past the gate. The returning
 // patrol can look up the lane without stopping and pivoting twice.
 // The destination and the lane are assigned before the player comes
 // into view. Detection uses the same glance that the player sees.
 const clamp=(q,l)=>max(-l,min(l,q));
 function circuit(e,now,dt,walk,water){
   const {watch,pattern,sweep,patrol}=e;
   const [x,z]=patrol[e.direction];
   const out=atan2(x-e.x,z-e.z);
   const far=water&&e.direction%2===1;
   const post=far?watch+PI:watch+sweep*.41;
   const walking=now>=e.scan;
   let glance=0,tilt=0;
   if(walking){
     const move=e.order==='scout'?1.67:1.22+.11*(e.idx%3);
     if(walk(e,x,z,move,dt)||e.blocked>.64){
       const n=patrol.length,blocked=e.blocked>.64;
       e.direction=(e.direction+1)%n;e.blocked=0;
       const atHome=patrol[(e.direction+n-1)%n]===e.home;
       const [a,b]=patrol[e.direction];
       const onward=atan2(a-e.x,b-e.z);
       const cross=atHome&&!water&&!blocked&&n>=4&&abs(angle(onward-e.dir))<1.21;
       // Check both approaches from the ends. A small watch post
       // has room for a single guard, who looks up instead of pacing.
       const hold=n===1?5.31:water?2.15:(2.45+.82*(1+sin(now*.73+pattern)))*(e.rifle?1.32:1);
       e.scan=now+(cross?0:blocked?1.28:hold);
       e.lookAcross=cross?now+.94:0;
       e.stance=null;
       if(!cross)stop(e)
     }
     if(e.lookAcross>now)glance=clamp(angle(post-e.dir),.76);
     else if(e.move&&hypot(x-e.x,z-e.z)<1.05)glance=clamp(angle(post-e.dir),.51)
   }else{
     const left=e.scan-now;
     if(!e.stance){
       const a=angle(post-e.dir),b=angle(out-post);
       // Let the head lead the shoulders for the last part of a turn.
       const bias=far?0:clamp((b-a)*.25,.52);
       e.stance={at:now,facing:post+bias}
     }
     const phase=now-e.stance.at;
     const to=e.stance.facing;
     stop(e);face(e,to,dt,3.17);
     const point=phase<.38||far?post:post+.29*sin(pattern+phase*1.37);
     const watchYaw=clamp(angle(point-e.dir),.79);
     const ahead=patrol.length===1?0:min(1,max(0,(.56-left)/.41));
     glance=watchYaw+(clamp(angle(out-e.dir),.78)-watchYaw)*ahead;
     tilt=.055*sin(phase*1.84+pattern)
   }
   const f=1-exp(-dt*8.5);
   e.beatYaw=(e.beatYaw||0)+clamp((glance-(e.beatYaw||0))*f,3.86*dt);
   e.beatNod=tilt;e.onBeat=true
 }
 // Once the shoulder commits, the stock has a finite sweep. The
 // player can beat it by moving, even without a dodge or a parry.
 function commit(e,p){
   const dir=atan2(p.x-e.x,p.z-e.z);
   e.swing={angle:dir,sin:sin(dir),cos:cos(dir)}
 }
 function connects(e,p,mounted){
   if(!e.swing)return false;
   const dx=p.x-e.x,dz=p.z-e.z;
   const along=dx*e.swing.sin+dz*e.swing.cos;
   const off=abs(dx*e.swing.cos-dz*e.swing.sin);
   return along>-.045&&along<2.96&&off<min(.98,.46+.24*max(.4,along))+(mounted?.28:0)
 }
 function recover(e,t,difficulty,deflected){
   e.bash=0;e.swing=null;
   const rest=deflected?1.01:[1.61,1.29,.79][difficulty];
   e.balanceAt=t+rest;
   // No transition directly from the downswing into another windup.
   // A sidestep, block, or a miss leaves a moment to counter.
   e.trigger=max(e.trigger,1.19+rest);
   e.nextOrder=max(e.nextOrder||0,e.balanceAt);
   e.check=0
 }
 function look(e,guard){
   if(!e.onBeat||!e.hp||e.signal||e.alarm||e.warning||e.stun||e.reload||e.bash)return guard;
   let w=e.glancing;
   if(!w){
     w=e.glancing=barrel=>w.guard?.(barrel)
   }
   w.guard=guard;
   w.yaw=e.beatYaw||0;w.gaze=e.beatNod;
   return w
 }
 // Only one man crosses into a different firing lane. A wingman can close
 // in on a reload, or unblock a shot, without the whole file orbiting.
 function position(e,p,others,nav,streets,clear,kind){
    const d=hypot(p.x-e.x,p.z-e.z),dx=(p.x-e.x)/d,dz=(p.z-e.z)/d;
    const push=kind==='rush',short=kind==='reform';
    const forward=push?min(d-1.55,7.5):short?.4:min(4.5,d-5);
    if(forward<.35)return null;
    const lateral=push?.35:short?1.65:3.3;
    for(const side of [e.side,-e.side])for(const fraction of [1,.68]){
       const a=forward*fraction,b=lateral*side*fraction;
       const x=e.x+dx*a+dz*b,z=e.z+dz*a-dx*b;
       if(hypot(x-e.home[0],z-e.home[1])>(push?17:10))continue;
       if(others.some(o=>o!==e&&o.hp&&hypot(o.x-x,o.z-z)<2.3))continue;
       if(!nav.line(e.x,e.z,x,z,.34,e.y))continue;
       const y=nav.floor(x,z,e.y);
       if(abs(y-e.y)>1.05)continue;
       let room=true;
       const n=Math.ceil(hypot(a,b)/.32);
       for(let i=1;i<=n&&room;i++)room=streets.free(e.x+(x-e.x)*i/n,e.z+(z-e.z)*i/n,.33);
       if(room&&clear(x,y,z))return {x,z,kind,speed:push?3.12:short?1.94:2.68}
    }
    return null
 }
 function order(e,others,now,reloading){
    if(e.warning||e.bash||e.reload||e.stun||e.street||e.relief||e.dist<2.35)return '';
    if(e.reform>now)return 'reform';
    if(e.nextOrder>now||e.dist>32||others.some(o=>o!==e&&o.hp&&o.bound))return '';
    const covered=others.some(o=>o!==e&&o.hp&&o.clear&&o.alarm&&(o.warning>0||o.fire>.35));
    if(e.stalker&&e.dist<13&&(reloading||covered||e.dist<6.5))return 'rush';
    if(e.order!=='flank'&&e.order!=='scout')return '';
    if(!e.movedUp&&e.dist>9&&(covered||reloading&&e.dist<20))return 'flank';
    return ''
 }
 // Low posture buys time, rather than erasing a plainly moving silhouette.
 // Waiting out of sight, water, a feint or a noise diversion all interrupt
 // recognition. The post's own negotiation takes precedence.
 function notice(e,dt,{visible,frontal,moving,difficulty,lit,known,gate}){
    const distance=(known?23:gate?19:8.8)*(.68+.44*lit)*(difficulty===2?1.2:1);
    const sees=visible&&frontal&&e.dist<distance&&difficulty>0;
    const duration=(known?.64:gate?2.3:2.05)*(difficulty===2?.74:1);
    const delta=sees?(moving||known?1:e.dist<4?.66:-.25)/duration:-1.45;
    e.notice=max(0,min(1,(e.notice||0)+dt*delta));
    return e.notice>=1
 }
 // The whistle gets attention, the arm gives direction. Only the first
 // observer leads it, and a scout repeats the point he actually saw.
 function responder(e,mate,now){
    return mate!==e&&mate.hp>0&&!mate.buddy&&!mate.tarry&&!mate.alarm&&!mate.stun&&!mate.bash&&!mate.reload&&
      mate.approach!=='waiting'&&!(mate.alertUntil>now||mate.drawnTo>now)&&
      hypot(mate.x-e.x,mate.z-e.z)<22
 }
 function point(e,pack,p,now,visible){
    if(!e.hp||e.stun||!e.alarm||!e.clear||e.bash||e.warning||e.fire||e.reload||
       e.pathIn?.length||e.bound||e.dist<5||e.dist>42||pack.some(o=>o.signal||o.calledUntil>now))return false;
    const mates=pack.filter(o=>responder(e,o,now)&&visible(e,o));
    if(!mates.length)return false;
    const side=sin(atan2(mates[0].x-e.x,mates[0].z-e.z)-e.dir);
    e.signal={start:now,x:p.x,z:p.z,side:side<0?-1:1,mates,sent:false};
    for(const mate of mates)mate.attention={x:e.x,z:e.z,until:now+.56};
    e.calledUntil=now+4.5;stop(e);return true
 }
 function attend(e,now,dt){
    const cue=e.attention;
    if(!cue)return false;
    if(now>=cue.until||!e.hp||e.alarm||e.bash||e.reload||e.stun||e.alertUntil>now||e.drawnTo>now){
      e.attention=null;return false
    }
    stop(e);face(e,atan2(cue.x-e.x,cue.z-e.z),dt,5.7);
    return true
 }
 function relay(pack,now,visible){
    for(const e of pack){
      const note=e.signal;
      if(!note)continue;
      const age=now-note.start;
      if(!e.hp||!e.alarm||e.stun||e.reload||e.bash||e.dist<3.65||age>=.87){
        e.signal=null;continue
      }
      if(age<.49||note.sent)continue;
      note.sent=true;
      for(const mate of note.mates){
        if(!pack.includes(mate)||!responder(e,mate,now)||!visible(e,mate))continue;
        if(abs(angle(atan2(e.x-mate.x,e.z-mate.z)-mate.dir))>1.12)continue;
        mate.attention=null;
        mate.alertUntil=now+4.8;mate.search=[note.x,note.z];mate.searchTime=now+3.6;
        mate.answerAt=now+.11+.39*mate.idx;
        mate.signalledAt=now;mate.heard='signal';mate.inspectBody=false
      }
    }
 }
 // Measure the audible pass at the chest using the muzzle segment
 // already shortened by the first solid surface. A man beyond an end
 // wall or on its far side mustn't hear the ball zip past his ear.
 function nearMiss(pack,from,end,when,chest,clear){
    const vx=end.x-from.x,vz=end.z-from.z,vv=vx*vx+vz*vz;
    if(vv<16)return null;
    let best=null;
    for(const e of pack){
       if(!e.hp||e.giver||e.disarmed||e.departure!=null||e.approach==='waiting'||
          e.bash||e.stun||e.fire||e.reload||e.signal||e.relief||e.trace||e.retreat||
          e.balanceAt>when||e.pinUntil>when||e.braveAt>when||e.street&&!e.street.opened)continue;
       const t=((e.x-from.x)*vx+(e.z-from.z)*vz)/vv;
       if(t<=0||t>1||vv*t*t<16)continue;
       const x=from.x+t*vx,z=from.z+t*vz,dx=x-e.x,dz=z-e.z;
       if(dx*dx+dz*dz>1.21)continue;
       const y=from.y+t*(end.y-from.y),h=chest(e);
       const d=hypot(dx,dz,1.4*max(0,y-h-.43,h-y-.39));
       if(d>1.1||best&&d>=best.d||!clear(x,y,z,e,h))continue;
       best={e,d,side:dx*cos(e.dir)-dz*sin(e.dir)<0?1:-1}
    }
    return best
 }
 function duck(e,time){
    if(!e.duck)return false;
    const t=time-e.duck.time;
    if(t>=.71||e.stun||!e.hp||e.reload||e.giver||e.bash){e.duck=null;return false}
    const a=min(1,t/.186,(.71-t)/.318);
    e.stoop=.83*a*a*(3-2*a);
    stop(e);return true
 }
 // Lower the barrel with the right hand, glance towards the other post,
 // then sweep the free arm from above the shoulder down the road.
 // At the palace gate the first man in the open checks the traveller.
 // He can only judge a deliberate halt or a step back along his own
 // sight line. No time is added to the firing order for running past.
 function hail(task,men,now,dt,{p,quiet,low,still,see,visible,call}){
    for(const e of men)e.gateSign=null;
    let q=task.gateCall;
    if(q?.done)return;
    const end=()=>{if(q)q.done=true};
    if(!quiet||men.some(e=>e.fire||e.fired!=null||e.sighted||e.bash||!e.hp||e.reload))return end();
    const possible=e=>e.hp&&e.clear&&e.dist>2.65&&e.dist<43&&!e.signal&&!e.stun&&!e.pathIn?.length&&
       !(e.attention?.until>now||e.drawnTo>now||e.bound||e.balanceAt>now||e.buddy||e.inquiry||e.duck||e.trace)&&
       !e.move&&abs(angle(atan2(p.x-e.x,p.z-e.z)-e.dir))<1.12;
    if(!q){
       const man=men.find(e=>possible(e)&&e.alarm&&e.dist<=31&&e.dist>8.2&&e.trigger>2.39&&
          !e.warning&&see(e));
       if(!man||men.some(e=>e.warning))return;
       q=task.gateCall={lead:man.number,from:now,closest:hypot(p.x-man.x,p.z-man.z),wait:0}
    }
    const lead=men.find(e=>e.number===q.lead);
    if(!lead||!possible(lead)||!see(lead))return end();
    const range=hypot(p.x-lead.x,p.z-lead.z);
    const age=now-q.from;
    if(!q.pass){
       if(!lead.alarm||range<=7.7||age>5.55)return end();
       q.closest=min(q.closest,range);
       if(!q.called&&age>=.19){q.called=true;call(lead)}
       q.wait=low&&still?q.wait+dt:0;
       const back=range-q.closest;
       if(age>.36&&(q.wait>=.42||back>1.34)){
         q.pass=now;q.back=back>1.34&&q.wait<.42;q.line=q.closest
       }
    }
    if(q.pass){
       if(!low&&(!q.back||range<q.line+.78))return end();
       if(men.some(e=>e.hp&&e.dist<=2.65))return end()
    }
    for(const e of men){
       const giving=e===lead;
       if(!giving&&(!possible(e)||!see(e)))continue;
       const elapsed=q.pass?now-q.pass:-1;
       // The guard at the other barricade looks at the raised palm,
       // checks his own lane, then comes back to the traveller.
       const reply=giving||age>2.61&&elapsed<0||!visible(e,lead)?0:
          clamp(angle(atan2(lead.x-e.x,lead.z-e.z)-e.dir),.68);
       const t=elapsed-.11-(e.idx%3)*.102;
       const lower=giving?0:.055*max(0,sin(t*1.22+e.pattern))+.34*min(1,max(0,1-t*3.1));
       e.gateSign={giving,age,elapsed,back:q.back,reply,low:lower,
          insist:q.pass?1:min(1,max(0,(lead.trigger-1.53)/.48))}
    }
 }
 // The two hands that cradle the stock cannot also be signalling.
 // Hold it low in the left hand. The right comes up palm out, drops
 // toward the ground, and opens to the side only after a real response.
 function checkHand(e){
    const note=e.gateSign;
    if(!note||!e.hp||e.stun||e.signal||e.bash||e.reload||e.warning||e.fire)return null;
    const {giving,age,elapsed,back,reply}=note;
    const curve=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
    if(!giving){
       const t=(elapsed<0?age:elapsed)-.145*(e.idx%2);
       const look=curve((t-.12)/.36)*(1-curve((t-.79)/.66));
       const check=curve((t-1.92)/.64)*(1-curve((t-2.92)/1.03));
       const job=()=>{};
       job.yaw=reply*look+e.side*.305*check;
       job.gaze=.09*look-.084*check;
       return job
    }
    const wave=curve((elapsed-.08)/.64);
    const high=curve(age/.28)*(1-curve((elapsed-1.04)/.48))*curve(note.insist);
    if(high<=0){
       if(elapsed<0)return null;
       const study=curve((elapsed-1.67)/.56)*(1-curve((elapsed-2.74)/1.18));
       const job=()=>{};
       job.gaze=study*.15-.041*sin(elapsed*1.58);
       job.yaw=-.31*study-.112*sin(elapsed*1.35);
       return job
    }
    const insist=(1-wave)*curve((age-.48)/.28)*(1-curve((age-.87)/.53));
    const job=gun=>{
       gun.rotation.x+=.38*high;
       gun.rotation.y-=.21*high;
       gun.position.z-=.041*high
    };
    job.gaze=(.078*insist+.093*wave)*high;
    job.yaw=(back?-.21:.29)*wave*high;job.point=high;job.sweep=.34*insist+.68*wave;
    job.hands=(side,q)=>{
       if(side<0)return;
       q.x+=(.426+(back?-.14:.178)*wave-.032*insist-q.x)*high;
       q.y+=(1.708-.248*insist-.303*wave-.19*e.cover-q.y)*high;
       q.z+=(.291+(back?.213:-.105)*wave+.117*insist-q.z)*high
    };
    return job
 }
 function fileLift(e,now){
    if(e.warning||e.fire)return 1;
    if(e.gateSign?.giving)return .06+.5*(1-e.gateSign.insist);
    if(!e.firstSpan||e.fired!=null||!e.alarm)return .45;
    // Lower the stock to watch the signal, shoulder it as the order
    // approaches. Keep the last rise distinct from the cock of the lock.
    const u=min(1,max(0,(e.firstSpan-e.trigger)/max(.5,e.firstSpan-1.53)));
    const stock=.13+.52*(u*u*(3-2*u));
    return stock+.038*sin((now-e.raisedAt)*2.21+e.pattern)
 }
 function gesture(e,now){
    if(e.gateSign)return checkHand(e)
    if(e.duck&&e.hp&&!e.stun){
       const k=e.stoop||0,away=e.duck.side*k;
       const job=barrel=>{
         barrel.rotation.x+=.41*k;barrel.rotation.z-=.31*away;
         barrel.rotation.y+=.22*away
       };
       job.yaw=.57*away;job.gaze=.22*k;
       return job
    }
    if(!e.signal||!e.hp||e.stun)return null;
    const u=now-e.signal.start;
    const ease=t=>{t=max(0,min(1,t));return t*t*(3-2*t)};
    const k=ease(u/.19)*(1-ease((u-.59)/.27)),sweep=ease((u-.2)/.37);
    const job=barrel=>{
      barrel.position.z-=.045*k;
      barrel.rotation.x+=.37*k;
      barrel.rotation.y-=.22*k
    };
    job.gaze=(-.05+.08*sweep)*k;job.yaw=.63*e.signal.side*k*(1-sweep);
    job.point=k;job.sweep=sweep;
    job.hands=(side,wrist)=>{
      if(side<0)return;
      wrist.x+=(.46-.18*sweep-wrist.x)*k;
      wrist.y+=(1.79-.41*sweep-.2*e.cover-wrist.y)*k;
      wrist.z+=(.19+.33*sweep-wrist.z)*k
    };
    return job
 }
 function activity(e,time){
    if(e.giver)return e.raised>.35?'举手':'已缴械';
    if(e.departure!=null&&e.disarmed)return time-e.departure<1.09?'举手':'空手撤走';
    if(e.departure!=null&&e.muster&&time-e.muster.start<e.muster.leave)return e.muster.call?'招手收队':'回看同伴';
    if(e.departure!=null)return e.quiet?'警戒':'撤走';
    if(!e.hp)return e.wounded&&e.fellow?.buddy?.clasp>.65?'有人照看':e.wounded&&e.die>1&&e.die<3.82&&e.restSince==null?'招手':'倒地';
    if(e.tarry)return '放低枪口';
    if(e.echo&&!e.alarm&&!e.stun&&!e.duck&&(!e.street?.moving||e.street.opened))
       return ({hear:'侧耳',walk:'循声探路',search:'循声张望',warn:'鸣哨示警',watch:'看住来人',lost:'找人影'})[e.echo.state];
    if(e.palm)return e.palm.halt?'示意慢行':'让行';
    if(e.buddy?.accepted&&e.buddy.wave>.45)return '示意停火';
    if(e.buddy?.accepted&&e.buddy.phase==='hand')return '照看同伴';
    if(e.buddy)return ({look:'回头看',go:'赶去救人',turn:'俯身',kneel:'俯身',hand:'握住同伴',up:'起身'})[e.buddy.phase];
    if(e.approach==='waiting')return '待命';
    if(e.duck)return '低头避弹';
    if(e.stun||e.pinUntil>time)return '躲避';
    if(e.retreat)return e.retreat.to?'找退路':'护住枪';
    if(e.doubt&&e.helpLook&&e.doubt<.25+e.helpLook.delay)return '回望同伴';
    if(e.doubt>=.14)return '犹豫';
    if(e.relief?.state)return ({look:'望向掩体',run:'奔向掩体',down:'掩后装填',out:'探出掩体'})[e.relief.state];
    if(e.bash)return '扑来';
    if(e.balanceAt>time)return '收势';
    if(e.signal)return '打手势';
    if(e.attention?.until>time)return '回望';
    if(e.trace)return ({guard:'封住缺口',listen:'停步',round:'绕侧',look:'探看',back:'回防'})[e.trace.stage];
    if(e.bound)return e.bound.kind==='rush'?'逼近':'换位';
    if(e.street?.returning)return '退回掩体';
    if(e.inquiry)return ({look:'侧耳',watch:'留守',inspect:e.inquiry.close?'察看':'张望',approach:'探路',return:'归队'})[e.inquiry.phase];
    if(e.street?.moving&&!e.street.opened)return '出掩体';
    if(e.reload)return '装填';
    if(e.holdFire)return '等同伴让开';
    if(e.warning>0)return '瞄准';
    if(e.gateSign?.elapsed>=0){
       if(!e.gateSign.giving)return '放低枪口';
       return e.gateSign.elapsed<1.44?(e.gateSign.back?'示意退后':'示意靠边'):'看着来人'
    }
    if(e.gateSign?.giving)return '示意停步';
    if(e.firstSpan&&e.fired==null&&e.alarm&&e.clear&&e.trigger>2.1)return '戒备';
    if(e.alarm&&e.clear)return '举枪';
    if(e.notice>.1)return '起疑';
    if(e.search&&e.searchTime>time)return e.heard==='signal'?'支援':'搜寻';
    if(e.atLoot||e.role==='looting')return '搜掠';
    if(e.street||!e.move)return '警戒';
    return '巡逻'
 }
 return {hail,fileLift,walk,face,stop,nearMiss,duck,commit,connects,recover,circuit,look,position,order,notice,point,attend,relay,gesture,activity}
})();
