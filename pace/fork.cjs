'use strict';
// An actual walk and ride. The controller only reads the indicated route
// and visible positions, then sends keyboard/mouse or touch events.
const assert=require('node:assert/strict');
module.exports=function exercise({story,cam,inputDevice,scene},{document,innerWidth,innerHeight}){
 const state=()=>story.status(),find=id=>document.getElementById(id);
 const touch=!!process.env.TOUCH,dt=Number(process.env.DT||.04);
 const pad=touch&&require('./handset.cjs')(find,innerWidth,innerHeight,story);
 const open=touch&&require('./tap.cjs')(find,innerWidth,innerHeight,story);
 const {press,look}=pad||inputDevice;
 const tap=k=>{press(k,true);press(k,false)};
 function step(){
   story.advance(dt);
   const q=state();if(pad)pad.context(q);
   return q
 }
 function play(t,done=()=>false){
   for(let j=0;j*dt<t-.00001&&!done(state());j++)step();
   return state()
 }
 const reset=()=>pad?pad.stats():inputDevice.release();
 const start=()=>{
   reset();story.actions.quit();story.actions.start();story.actions.next();
   play(28,s=>s.mode==='play');
   if(pad){
     for(let i=0;i<400&&state().moment;i++){
       const moment=state().moment;
       open.perform(moment,moment.phase==='reach'?['KeyE']:[]);step()
     }
     open.perform(null,[])
   }else{press('KeyE',true);play(9,s=>!s.moment);press('KeyE',false)}
   const s=play(.3);
   assert.equal(s.mode,'play');assert(!s.moment);
   assert.equal(s.id,0);
   assert.equal(s.horse.phase,'tethered');assert(!s.horse.owned&&!s.tied&&!s.firstRide&&!s.fork);
   assert.equal(s.shotCount,0);
   return s
 };
 const walk=(done,waypoint=null)=>{
   let q=state(),e=q.elapsed,still=0;
   while(!done(q)&&q.elapsed-e<155){
     assert.equal(q.mode,'play');
     const [x,z]=waypoint||q.fork?.target||q.route[0];
     const a=Math.atan2(x-q.p.x,q.p.z-z)-q.yaw,angle=Math.atan2(Math.sin(a),Math.cos(a));
     const wait=!waypoint&&q.fork?.waiting;
     if(!wait&&Math.abs(angle)>.005)look(Math.min(125,Math.max(-125,angle/.00255)),0);
     const go=!wait&&Math.abs(angle)<.32&&Math.hypot(x-q.p.x,z-q.p.z)>.024;
     press('KeyW',go);if(!pad)press('ShiftLeft',go&&Math.hypot(x-q.p.x,z-q.p.z)>4);
     q=step();still=q.p.speed<.04?still+dt:0;
     assert(still<7,'stalled '+JSON.stringify([q.p,q.id,q.fork,q.route[0],q.paddock]))
   }
   reset();assert(done(q),'no arrival');return play(.28)
 };
 const aimPin=()=>{
   press('Aim',true);play(.63);
   for(let i=0;i<20;i++){
     const s=state(),o=cam.position.clone().set(...s.paddock.pin).project(cam);
     const k=Math.tan(cam.fov*Math.PI/360),scale=1-s.ads*.49;
     look(Math.atan(o.x*k*cam.aspect)/(.00255*scale),(Math.atan(.1*k)-Math.atan(o.y*k))/(.00226*scale));
     const q=step();if(q.target&&i>=6)break
   }
   assert(state().target,'red pin not sighted');
   tap('Fire');play(.14);press('Aim',false);play(1.17)
 };
 const resume=()=>{
   reset();story.actions.quit();story.actions.continue();story.actions.next();return play(1.1)
 };
 function ride(choice){
   const beginning=start();
   if(!pad){
     // Turning on an unlocked mouse must be possible without taking a step.
     press('ArrowRight',true);play(1.33);press('ArrowRight',false);const q=step();
     assert(Math.abs(q.yaw-beginning.yaw)>3);
     assert(Math.hypot(q.p.x-beginning.p.x,q.p.z-beginning.p.z)<.01);
     press('ArrowLeft',true);play(1.33);press('ArrowLeft',false);step()
   }
   tap('KeyX');play(.7);
   assert.equal(state().fork?.id,4);assert.equal(state().id,0);
   tap('KeyX');play(.31);assert(!state().fork&&!state().horse.owned);
   tap('KeyX');play(.7);
   walk(s=>s.p.z<1199);
   assert(state().p.x>683&&state().id===0);
   if(choice==='west'){
     // Stop asking for directions and find the bridge by landmarks alone.
     tap('KeyX');play(.24);assert(!state().fork);
     for(const point of [[708.5,1185.4],[711,1163.5],[716.84,1160.3],[718,1156]]){
       walk(s=>s.tied||Math.hypot(s.p.x-point[0],s.p.z-point[1])<.24,point)
     }
   }else walk(s=>s.tied);
   const bridge=state();
   assert(bridge.tied);assert.equal(bridge.shotCount,0);assert.equal(bridge.p.hp,100);
   assert.equal(bridge.kills,0);assert.equal(bridge.horse.owned,false);
   if(pad)assert.equal(find('stMount').lastElementChild.textContent,'解缰');
   tap(pad||choice!=='shot'?'KeyX':'KeyE');play(.54);
   const free=state();
   assert.equal(free.id,5);assert(free.horse.owned&&!free.ride&&!free.fork);assert.equal(free.firstRide.from,0);
   assert.deepEqual([free.stock,free.ammo,free.kills,free.kit.improved],[10,1,0,false]);
   assert(Math.hypot(bridge.p.x-free.p.x,bridge.p.z-free.p.z)<.08,'horse shortcut moved the player');
   tap('KeyX');play(2.6);assert(state().ride&&state().horse.phase==='mounted');
   const loaded=resume();assert(loaded.ride&&loaded.firstRide&&!loaded.firstRide.helped);
   play(9,s=>s.paddock?.heard);assert(state().paddock.heard);
   tap('KeyU');play(.65);assert.equal(state().fork?.id,3);
   if(choice==='west'){
     tap('KeyU');play(.55);assert(!state().fork&&!state().firstRide.helped)
   }else{
     walk(s=>choice==='shot'?Math.hypot(s.p.x-780.67,s.p.z-1182.15)<14:s.paddock?.near);
     const before=state();assert(before.paddock.found);
     assert(scene.getObjectByName('挂着红布的闸销'));
     if(choice==='shot')aimPin();else{assert(before.paddock.near);tap('KeyU');play(.36)}
     const after=state();assert(!after.fork&&after.firstRide.helped);
     assert.equal(after.paddock.freed,choice);
     assert.deepEqual([after.shotCount,after.shotHits],[+ (choice==='shot'),+ (choice==='shot')]);
     play(1.92);assert(state().paddock.horse[0]>before.paddock.horse[0]+3);
     if(choice==='shot'){
       const again=resume();assert(again.firstRide.helped&&!again.paddock&&!again.fork);
       assert.equal(again.shotHits,1);assert.equal(again.ammo,0)
     }
   }
   for(let i=0;i<2&&state().id!==12;i++){
     const task=state().id;
     walk(s=>s.ready||s.arrived||s.id!==task);
     if(state().id===task){
       if(state().ready&&!state().arrived){press('KeyE',true);play(2.15);press('KeyE',false)}
       play(8,s=>s.id!==task)
     }
   }
   const last=state();assert.equal(last.id,12);assert.equal(last.signalCut,choice!=='west');
   assert.equal(last.firstRide.helped,choice!=='west');
   assert.equal(last.shotCount,+(choice==='shot'));
   assert.equal(last.kills,0);
   if(pad){const stats=pad.stats();assert(!stats.missing,JSON.stringify(stats.missing))}
   console.log(choice,Math.round(bridge.elapsed)+'s 到桥头',last.shotHits+'/'+last.shotCount,'HP',last.p.hp,'断援',last.signalCut)
 }
 for(const choice of ['hand','shot','west'])ride(choice);
 console.log(touch?'触屏':'键鼠','提前解缰、撤销辨路、手动拔销、马上打销、独自西行和读档通过')
}
