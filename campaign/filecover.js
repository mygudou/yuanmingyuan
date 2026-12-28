// One loaded neighbour can answer while the other man reaches for a
// cartridge. They recognise one another before exchanging the watch.
// Losing sight of the rider leaves a place to watch, never a live target.
function makeFileCover(){
 const {abs,atan2,min,max,hypot,sin,cos,exp}=Math;
 const turn=(a,b)=>{const k=atan2(b.x-a.x,b.z-a.z)-a.dir;return atan2(sin(k),cos(k))};
 const ramp=t=>{t=max(0,min(1,t));return t*t*(3-2*t)};
 const between=(t,begin,crest,hold,end)=>ramp((t-begin)/(crest-begin))*(1-ramp((t-hold)/(end-hold)));
 const busy=e=>!e.hp||e.stun||e.disarmed||e.duck||e.bash||e.tarry||e.buddy||e.signal||
    e.gateSign||e.muster||e.inquiry||e.approach==='waiting'||e.departure!=null;
 const ready=e=>!busy(e)&&!e.reload&&!e.bound&&!e.holdFire&&!e.relief&&(!e.street?.moving||e.street.opened);
 const free=e=>ready(e)&&!e.trace&&e.alarm;
 let pair=null,haze=null,after=0,count=0;
 function reset(){haze=pair=null;after=count=0}
 function begin(e,team,p,now,sight,canAim,opening=false){
    if(pair||now<after||busy(e)||e.trace||!e.reload||e.dist<7.4||e.dist>32||!e.clear||!e.alarm)return;
    let mate=null,best=Infinity;
    for(const o of team){
       if(o===e||!free(o)||o.warning||!canAim(o)||o.dist<6.1||o.dist>32||
          abs(turn(e,o))>1.97||abs(turn(o,e))>2.03)continue;
       const d=hypot(o.x-e.x,o.z-e.z);
       if(d<1.18||d>13.4||!sight(e,o))continue;
       const cost=d*.084+max(-.17,o.trigger)+(o.order==='support'?-1.17:0);
       if(cost<best){mate=o;best=cost}
    }
    if(!mate)return;
    pair={e,mate,start:now,opening,asked:0,answer:0,spot:{x:p.x,z:p.z},seen:now,holding:false};
    after=now+12
 }
 function ease(e,dt,yaw,nod,mouth){
    const k=1-exp(-dt*14);
    e.callYaw=(e.callYaw||0)+((yaw||0)-(e.callYaw||0))*k;
    e.callNod=(e.callNod||0)+((nod||0)-(e.callNod||0))*k;
    e.callJaw=mouth||0;
    if(abs(e.callYaw)<.001&&!yaw)e.callYaw=0;
    if(abs(e.callNod)<.001&&!nod)e.callNod=0
 }
 // A third man can hear the answer over the first gun. He checks
 // the speaker once, then brings his cheek back to his own stock.
 // Keep the bearing where the voice was heard. No extra firing turn.
 function atPost(o,now){
    return free(o)&&o.clear&&!o.warning&&!o.waitForLane&&!o.fire&&!o.checkFire&&!o.ranks&&
       !o.passing&&!o.bounding&&!o.hailYaw&&!o.peerYaw&&!o.threadLook&&
       !(o.balanceAt>now)&&!(o.setFeet>now)&&!(o.move>.05)&&o.dist>6.5&&o.dist<32
 }
 function acknowledge(team,q,now,sight){
    const speaker=q.mate;
    let closest=null,range=14;
    for(const o of team){
       if(o===q.e||o===speaker||o.regard||!atPost(o,now))continue;
       const span=hypot(speaker.x-o.x,speaker.z-o.z);
       if(span<1.45||span>=range)continue;
       const yaw=turn(o,speaker);
       if(abs(yaw)<.34||abs(yaw)>1.97||!sight(o,speaker))continue;
       closest={o,yaw:max(-.68,min(.68,yaw))};range=span
    }
    if(!closest)return;
    const {o,yaw}=closest;
    o.regard={when:now,dir:o.dir,yaw}
 }
 function glanceBack(o,now,dt){
    const mark=o.regard,t=now-mark.when;
    const a=o.dir-mark.dir;
    if(t<0||t>1.21||!atPost(o,now)||abs(atan2(sin(a),cos(a)))>.26){
       o.regard=null;ease(o,dt);return
    }
    const look=between(t,.116,.365,.73,1.135);
    const nod=.137*between(t,.437,.582,.636,.855)-.063*look;
    ease(o,dt,mark.yaw*look,nod)
 }
 function tick(team,p,now,dt,sight,see,call){
    const q=pair;
    for(const e of team){
       if(q&&(e===q.mate||e===q.e)){e.regard=null;continue}
       if(e.regard)glanceBack(e,now,dt);
       else if(e.callYaw||e.callNod||e.callJaw)ease(e,dt)
    }
    if(!q)return;
    const {e,mate}=q,t=now-q.start;
    if(q.holding&&(now-q.seen>1.68||mate.clear))q.holding=false;
    const posted=watcher(now)===mate&&!mate.clear;
    if(!team.includes(e)||!team.includes(mate)||busy(e)||e.trace||!e.reload||!posted&&!free(mate)||
      mate.clear&&mate.dist<4.1||t>4.32||!q.answer&&(mate.warning||!mate.clear||!sight(e,mate))){
       ease(e,dt);ease(mate,dt);pair=null;return
    }
    if(posted&&mate.trace?.stage==='guard')q.holding=true;
    if(mate.clear&&see(mate)){
       q.spot.x=p.x;q.spot.z=p.z;q.seen=now;q.holding=false
    }
    if(!q.asked&&t>=.13){
       q.asked=now;count++;call(e,false)
    }
    if(!q.answer&&t>=.91){
       if(abs(turn(mate,e))>2.34){ease(e,dt);ease(mate,dt);pair=null;return}
       q.answer=now;call(mate,true);
       if(q.opening)acknowledge(team,q,now,sight);
    }
    const look=between(t,.035,.24,.45,.87),listen=between(t,.18,.52,.74,1.21);
    const glance=(a,b)=>max(-.83,min(.83,turn(a,b)));
    const syllable=(u)=>between(u,0,.065,.18,.26)+.81*between(u,.24,.34,.4,.53);
    const ask=q.asked?syllable(now-q.asked):0,reply=q.answer?syllable(now-q.answer):0;
    ease(e,dt,glance(e,mate)*look,-.126*ask,ask);
    ease(mate,dt,glance(mate,e)*listen,
      -.1*listen+.19*between(t,.88,1.08,1.15,1.37),reply)
 }
 // A guard sees smoke cut off a position he once saw. Pick one
 // moving partner from that same search. Do not steer the men, consult
 // the hidden rider's position or invent a second man at a lone post.
 function powder(lead,team,now,blocked,sight){
    if(pair||haze||!ready(lead)||lead.trace?.stage!=='listen'||
       !blocked(lead,lead.trace.mark))return;
    let guard=null,best=15;
    for(const e of team){
       if(e===lead||!ready(e)||e.trace?.stage!=='guard'||e.trace.start!==lead.trace.start)continue;
       const d=hypot(e.x-lead.x,e.z-lead.z);
       if(d<1.07||d>=best||!blocked(e,e.trace.mark)||!sight(e,lead))continue;
       guard=e;best=d
    }
    if(guard)haze={guard,lead,at:guard.trace,way:lead.trace,start:now}
 }
 function overSmoke(team,now,dt,heard,call){
    if(!haze)return;
    const {guard,lead,at,way,start}=haze,t=now-start;
    if(pair||t>2.82||!team.includes(guard)||!team.includes(lead)||
       !ready(guard)||!ready(lead)||guard.trace!==at||lead.trace!==way||
       guard.alarm||lead.alarm||guard.clear||lead.clear||guard.dist>32||lead.dist>32||
       at.stage!=='guard'||!['listen','round'].includes(way.stage)){
       haze=null;return
    }
    if(!haze.asked){
       if(t>.51){haze=null;return}
       if(t<.11||heard())return;
       haze.asked=now;call(guard,false,at)
    }
    const a=now-haze.asked;
    // The reply waits for an actual step, including on a crowded path.
    if(a>1.29&&!haze.reply&&way.stage==='round'&&lead.stepTime===now&&lead.stepPace>.33&&!heard()){
       haze.reply=now;call(lead,true,way)
    }
    const voice=u=>between(u,0,.06,.15,.27)+.74*between(u,.26,.32,.39,.49)+
       .93*between(u,.49,.58,.63,.81);
    const b=haze.reply?now-haze.reply:-1;
    const glance=between(b,0,.24,.48,.88);
    // Keep the guard's feet at the gap. The walker answers in stride.
    guard.regard=lead.regard=null;
    ease(guard,dt,max(-.63,min(.63,turn(guard,lead)))*glance,-.082*voice(a),voice(a));
    if(b>=0)ease(lead,dt,0,.074*between(b,.03,.16,.22,.42),voice(b))
 }
 function watcher(now){
    const q=pair,e=q?.mate;
    if(!q?.answer||!q.e.hp||!q.e.reload||!ready(e)||e.pathIn?.length||
       e.trace&&e.trace.stage!=='guard'||now-q.seen>1.68||now-q.start>4.32)return null;
    return e
 }
 function hold(e,now,dt){
    const q=pair;
    if(watcher(now)!==e||e.clear||e.warning||e.trace||(e.drawnTo>now))return false;
    q.holding=true;GardenPatrol.stop(e);
    GardenPatrol.face(e,atan2(q.spot.x-e.x,q.spot.z-e.z),dt,3.67);
    e.hidden=(e.hidden||0)+dt;
    return true
 }
 function preferred(e,now){
    return !!(pair?.answer&&e===pair.mate&&free(e)&&pair.e.hp&&now-pair.start<4.32)
 }
 // In the narrow gate both voices can be well inside the ordinary
 // "ahead" sector. Resolve a visible gap between the two shoulders.
 function side(a,coarse){
    const x=sin(a);
    if(abs(x)<.052||abs(x)>=.38)return coarse;
    return (x<0?'左':'右')+(cos(a)<0?'后':'前')
 }
 function status(now){
    if(!pair)return null;
    const {e,mate,asked,answer,holding,spot,start}=pair;
    return {caller:e.number,reply:mate.number,age:now-start,asked:!!asked,accepted:!!answer,
       holding,spot:{...spot},look:e.callYaw||0,glance:mate.callYaw||0,nod:mate.callNod||0,
       callerJaw:e.callJaw||0,replyJaw:mate.callJaw||0,count}
 }
 return {begin,tick,hold,preferred,watcher,side,powder,overSmoke,reset,status}
}
