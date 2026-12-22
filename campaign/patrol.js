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
    return mate!==e&&mate.hp>0&&!mate.alarm&&!mate.stun&&!mate.bash&&!mate.reload&&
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
 // Lower the barrel with the right hand, glance towards the other post,
 // then sweep the free arm from above the shoulder down the road.
 function gesture(e,now){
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
    if(!e.hp)return '倒地';
    if(e.approach==='waiting')return '待命';
    if(e.stun||e.pinUntil>time)return '躲避';
    if(e.retreat)return e.retreat.to?'找退路':'护住枪';
    if(e.doubt>=.14)return '犹豫';
    if(e.relief?.state)return ({look:'望向掩体',run:'奔向掩体',down:'掩后装填',out:'探出掩体'})[e.relief.state];
    if(e.bash)return '扑来';
    if(e.signal)return '打手势';
    if(e.attention?.until>time)return '回望';
    if(e.trace)return ({guard:'封住缺口',listen:'停步',round:'绕侧',look:'探看',back:'回防'})[e.trace.stage];
    if(e.bound)return e.bound.kind==='rush'?'逼近':'换位';
    if(e.street?.returning)return '退回掩体';
    if(e.inquiry)return ({look:'侧耳',watch:'留守',inspect:e.inquiry.close?'察看':'张望',approach:'探路',return:'归队'})[e.inquiry.phase];
    if(e.street?.moving&&!e.street.opened)return '出掩体';
    if(e.reload)return '装填';
    if(e.warning>0)return '瞄准';
    if(e.alarm&&e.clear)return '举枪';
    if(e.notice>.1)return '起疑';
    if(e.search&&e.searchTime>time)return e.heard==='signal'?'支援':'搜寻';
    if(e.atLoot||e.role==='looting')return '搜掠';
    if(e.street||!e.move)return '警戒';
    return '巡逻'
 }
 return {walk,face,stop,position,order,notice,point,attend,relay,gesture,activity}
})();
