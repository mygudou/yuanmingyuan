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
 let pair=null,after=0,count=0;
 function reset(){pair=null;after=count=0}
 function begin(e,team,p,now,sight,canAim){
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
    pair={e,mate,start:now,asked:0,answer:0,spot:{x:p.x,z:p.z},seen:now,holding:false};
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
 function tick(team,p,now,dt,sight,see,call){
    const q=pair;
    for(const e of team)if((!q||e!==q.mate&&e!==q.e)&&(e.callYaw||e.callNod||e.callJaw))ease(e,dt);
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
    }
    const look=between(t,.035,.24,.45,.87),listen=between(t,.18,.52,.74,1.21);
    const glance=(a,b)=>max(-.83,min(.83,turn(a,b)));
    const syllable=(u)=>between(u,0,.065,.18,.26)+.81*between(u,.24,.34,.4,.53);
    const ask=q.asked?syllable(now-q.asked):0,reply=q.answer?syllable(now-q.answer):0;
    ease(e,dt,glance(e,mate)*look,-.126*ask,ask);
    ease(mate,dt,glance(mate,e)*listen,
      -.1*listen+.19*between(t,.88,1.08,1.15,1.37),reply)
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
 return {begin,tick,hold,preferred,watcher,side,reset,status}
}
