async function exerciseHorse(runPilot,scenario){
'use strict';
// Renderer for horse.cjs. Observe the tactical pilot's control port and
// insert real input sequences while it is safe to stop near the bridge.
const legacy=scenario==='baseline',dt=.04;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
for(let i=0;i<1800&&!window.expansion?.story;i++)await delay(100);
const world=window.expansion,story=world.story,act=story.actions,state=()=>story.status();
const press=(code,on)=>act.press(code,on),tap=code=>{press(code,true);press(code,false)};
const log=(...xs)=>console.log('@@horse '+xs.join(' '));
const short=s=>[s.index,s.leg,s.task,s.mode,s.ride?'骑':'步',s.horse?.phase,s.horse?.distance?.toFixed(1),s.elapsed.toFixed(2)].join('/');
const assert=(value,message,s=state())=>{
 if(!value)throw Error(message+' '+short(s)+' '+JSON.stringify(s.horse))
};
let post=false,seen=false,released=false,cycles=0,resumed=false,boated=false,landed=false,sent=false;
let lastRide=false,changes=0,maxDelta=0,track=null,recalls=0,expectedRide=false;
let maxGap=0,gapAt='',offLead=0,longestLag=0,turnFrames=0,shoreInput=false;
const project=h=>world.cam.position.clone().set(h.x,h.y+1.3,h.z).project(world.cam);
const inFrame=v=>Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1;
const transitioning=h=>['mounting','dismounting'].includes(h.phase);
let atLantern=null;
function inspect(v){
 if(v.mode!=='play'||v.transit){track=null;return}
 if(v.ride!==lastRide){
  log('change',short(v));changes++;lastRide=v.ride;
 }
 if(legacy)return;
 const h=v.horse;
 assert(h,'status().horse unavailable',v);
 if(v.boating)assert(!v.ride,'mounted in boat',v);
 // The lantern close-up hides the roaming actors. The horse must stay
 // put throughout that shot and return with the first playable view.
 const lantern=v.moment?.kind==='lantern';
 if(atLantern&&!lantern){
   assert(!v.ride&&h.owned&&h.visible,'horse did not return after lantern',v);
   log('after lantern',short(v));atLantern=null
 }
 if(!v.ride&&h.owned&&h.phase!=='away'&&!v.boating){
   if(lantern){
     if(!atLantern){assert(track?.horse.visible,'horse missing before lantern',v);atLantern=h}
     assert(!h.visible&&h.x===atLantern.x&&h.z===atLantern.z,'horse moved or visible in lantern close-up',v)
   }else assert(h.visible,'horse missing on foot',v);
   if(h.phase==='follow'||h.phase==='coming'){
    if(h.distance>maxGap){maxGap=h.distance;gapAt=short(v)}
    offLead=h.distance>15?offLead+dt:0;longestLag=Math.max(longestLag,offLead);
   }
 }
 if(track&&!v.ride&&!track.ride&&(track.horse.visible||track.moment?.kind==='lantern')&&(h.visible||lantern)){
   const d=Math.hypot(h.x-track.horse.x,h.z-track.horse.z);
   maxDelta=Math.max(d,maxDelta);
   assert(d<1,'horse moved too far in 40ms',v);
 }
 track=v;
}
function advance(){
 story.advance(dt);const v=state();inspect(v);return v
}
function stop(){
 for(const key of ['KeyW','KeyQ','KeyE','KeyF','ShiftLeft','Aim','Fire','KeyA','KeyD'])press(key,false);

}
function moveUntil(done,seconds,reason,check){
 let v=state();
 for(let i=0;!done(v)&&i<Math.ceil(seconds/dt);i++){
   v=advance();
   assert(v.mode==='play',reason+' interrupted',v);
   if(check)check(v)
 }
 assert(done(v),reason,v);
 return v
}
function waitBesideHorse(){
 return moveUntil(s=>s.horse.canMount&&s.horse.visible,5,'horse did not approach',
   s=>assert(!s.ride&&!transitioning(s.horse),'call should never mount automatically',s));
}
function switchSeat(on){
 const before=state();
 assert(before.ride!==on&&before.horse.visible,'horse must be present before change',before);
 if(on)assert(before.horse.canMount&&before.horse.distance<4,'mount accepted from afar',before);
 tap('KeyX');
 const start=state();
 assert(transitioning(start.horse),'missing change animation',start);
 // A repeated tap during the animation must not cancel or duplicate the action.
 tap('KeyX');
 const after=moveUntil(s=>!transitioning(s.horse),3,'unfinished change animation',s=>{
  if(transitioning(s.horse))assert(s.horse.visible&&inFrame(project(s.horse)),'horse out of shot during X',s)
 });
 assert(after.elapsed-before.elapsed>.24,'instant change',after);
 assert(after.ride===on&&after.horse.visible,'wrong stance after X',after);
 log('manual',short(after));cycles++;
}
function bridgeCheck(){
 stop();advance();
 if(!state().horse.canMount)tap('KeyX');
 waitBesideHorse();
 switchSeat(true);
 tap('Space');
 const jump=advance();assert(jump.airborne,'mounted jump unavailable',jump);
 tap('KeyX');moveUntil(s=>!s.elevated,3,'jump did not end',
  s=>assert(s.ride&&!transitioning(s.horse),'dismounted during jump',s));
 switchSeat(false);
 // Move away on foot before calling. No direct movement or save writes.
 const v=state(),[x,z]=v.route[0],dir=Math.atan2(x-v.p.x,v.p.z-z)-v.yaw;
 let angle=Math.atan2(Math.sin(dir),Math.cos(dir));
 while(Math.abs(angle)>.01){
    const a=Math.sign(angle)*Math.min(.42,Math.abs(angle));act.look(a/.00255,0);angle-=a
 }
 press('ShiftLeft',true);press('KeyW',true);
 const far=moveUntil(s=>s.horse.distance>=4&&!s.horse.canMount,3.6,'could not move away',
  s=>assert(!s.ride,'W mounted without consent',s));
 stop();tap('KeyX');
 const recalled=waitBesideHorse();recalls++;
 log('called',far.horse.distance.toFixed(2),'to',recalled.horse.distance.toFixed(2));
 if(scenario!=='foot')switchSeat(true);
 expectedRide=scenario!=='foot';
}
function resumeCheck(s){
 tap('Escape');assert(state().mode==='pause','pause failed');
 act.quit();act.continue();act.next();
 const restored=state();track=null;
 assert(restored.index===s.index&&restored.leg===s.leg&&restored.ride===s.ride&&restored.horse.owned,'lost mount state on continue',restored);
 log('resumed',short(restored));resumed=true
}
function beforeFrame(s){
 if(s.mode!=='play')return;
 if(!post&&s.index===4&&s.leg){
  post=true;tap('KeyX');const v=state();log('before unlock',short(v));
  if(legacy&&v.ride)tap('KeyX');
  else if(!legacy)assert(!v.ride&&!v.horse.owned&&!v.horse.canMount,'mounted without reins',v);
 }
 if(!seen&&s.task==='东石桥'&&!s.leg&&s.ready&&!s.arrived){
  seen=true;log('before E',short(s));
  if(!legacy){
   const h=s.horse;
   assert(h.visible&&!h.owned&&!s.ride,'horse absent or unlocked at bridge',s);
   const projected=project(h);
   if(scenario==='portrait')assert(world.cam.aspect<.6,'portrait viewport not active',s);
   log('horse screen',...[projected.x,projected.y,projected.z].map(x=>x.toFixed(3)));
   if(scenario!=='portrait')assert(inFrame(projected),'horse outside camera before E',s)
  }
 }
 if(!released&&s.index===5){
  released=true;log('after E',short(s));
  if(!legacy){
   assert(!s.ride&&s.horse.owned&&s.horse.visible,'E should release without mounting',s);
   // The pilot may have begun its next manual step. Isolate the Q-only test.
   stop();press('KeyQ',true);
   for(let tick=0;tick<8;tick++){const v=advance();assert(!v.auto,'Q moved player on foot',v)}
   const paused=state();log('after Q',project(paused.horse).x.toFixed(3),project(paused.horse).y.toFixed(3));
   assert(paused.horse.canMount&&inFrame(project(paused.horse)),'held Q left saddle before choice',paused);
   bridgeCheck();
  }
 }
 if(!legacy&&s.index===6&&!resumed)resumeCheck(s);
 if(scenario==='ferry'){
  if(s.horse.phase==='leaving'&&!sent){sent=true;log('around shore',short(s))}
  if(s.boating&&!boated){boated=true;tap('KeyX');assert(!state().ride,'mounted at sea')}
  if(boated&&!landed&&!s.boating){
   landed=true;log('far bank',short(s));
   assert(s.horse.visible&&s.horse.owned&&!s.ride,'wrong stance at far bank',s);
   stop();tap('KeyX');waitBesideHorse();recalls++;
  }
 }
}
// Observe the just-completed frame before the pilot can turn to the next
// waypoint. Otherwise the Q-only check includes the pilot's mouse swipe.
let seatOrder=null;
const port={...story,status(){beforeFrame(state());return state()},actions:{...act,
  press(code,down){
   const before=code==='KeyX'&&down&&!legacy?state():null;
   if(code==='KeyE'&&down&&!legacy){
     const s=state();
     if(s.index===64&&!s.leg&&s.ready){shoreInput=true}
     if(scenario==='portrait'&&s.index===4&&!s.leg&&s.ready&&!s.arrived&&!inFrame(project(s.horse))){
       // Let the camera settle after approaching, as on the touch controls.
       assert(++turnFrames<=8,'horse outside camera before E',s);return
     }
   }
   press(code,down)
   // Only an X that actually started a seat change authorizes one.
   // Calling from a distance or tapping during travel grants no later change.
   if(before&&!transitioning(before.horse)){
     const after=state();
     if(transitioning(after.horse)){
       const phase=before.ride?'dismounting':'mounting';
       assert(!seatOrder&&before.ride===expectedRide&&before.horse.visible,'unexpected stance before X',before);
       if(!before.ride)assert(before.horse.canMount&&before.horse.distance<4,'pilot mounted from afar',before);
       assert(after.ride===before.ride&&after.horse.phase===phase,'wrong start after X',after);
       seatOrder={phase,from:before.ride,at:before.elapsed};
       log('pilot X',short(before),phase)
     }
   }
  },
  next(){track=null;act.next()},
  retry(){track=null;act.retry()}
 },advance(){
 const v=advance();
 if(legacy||v.mode!=='play')return;
 if(seatOrder){
   const elapsed=v.elapsed-seatOrder.at;
   assert(elapsed<3&&v.horse.visible,'unfinished pilot X',v);
   if(transitioning(v.horse))assert(v.horse.phase===seatOrder.phase&&v.ride===seatOrder.from,'interrupted pilot X',v);
   else{
     assert(elapsed>.24&&v.ride===!seatOrder.from,'wrong stance after pilot X',v);
     expectedRide=v.ride;seatOrder=null
   }
 }
 if(v.index<64||v.index===64&&!shoreInput)assert(v.ride===expectedRide&&(!transitioning(v.horse)||seatOrder),'unexpected automatic change',v);
 if(v.index>64)assert(!v.ride,'mounted without consent on shore',v);
}};
const pilotWindow={expansion:{...world,story:port},
 get requestAnimationFrame(){return window.requestAnimationFrame.bind(window)},
 set requestAnimationFrame(fn){window.requestAnimationFrame=fn}};
const stopAt=scenario==='ferry'?69:18;
const result=await runPilot({mode:'tactical',dt,stop:stopAt,random:8321},pilotWindow);
assert(result.end.index===stopAt&&result.end.why==='subset','pilot stopped early');
assert(!seatOrder,'unfinished pilot X at stop');
assert(!atLantern,'missing exit from lantern');
assert(post&&seen&&released,'missed bridge');
if(!legacy)assert(cycles===(scenario==='foot'?2:3)&&resumed&&recalls,'missing mount coverage');
if(scenario==='ferry')assert(shoreInput&&sent&&boated&&landed,'missing crossing');
return {scenario,post,seen,released,cycles,resumed,shoreInput,sent,boated,landed,recalls,turnFrames,maxDelta,maxGap,gapAt,longestLag,changes,elapsed:result.end.elapsed};
}
