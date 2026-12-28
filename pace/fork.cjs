'use strict';
// An actual walk and ride. The controller only reads the indicated route
// and visible positions, then sends keyboard/mouse or touch events.
const assert=require('node:assert/strict');
module.exports=function exercise({story,cam,inputDevice,scene,Group,Vector3},{document,innerWidth,innerHeight},departure=''){
 if(!departure||departure==='close')require('./impact.cjs')({Group,Vector3});
 const state=()=>story.status(),find=id=>document.getElementById(id);
 const touch=!!process.env.TOUCH,dt=Number(process.env.DT||.04);
 const pad=touch&&require('./handset.cjs')(find,innerWidth,innerHeight,story);
 const open=touch&&require('./tap.cjs')(find,innerWidth,innerHeight,story);
 const {press,look}=pad||inputDevice;
 const tap=k=>{press(k,true);press(k,false)};
 let maxEarTurn=0,atEar=0;
 function step(){
   story.advance(dt);
   const q=state();if(pad)pad.context(q);
   if(q.horse?.phase==='tethered'&&Math.abs(q.horse.attentive)>maxEarTurn){
     maxEarTurn=Math.abs(q.horse.attentive);atEar=q.horse.distance;
     if(process.env.HORSE_SKIN){
       const left=scene.getObjectByName('枣红 · 左耳'),right=scene.getObjectByName('枣红 · 右耳');
       const [still,alert]=q.horse.attentive>0?[left,right]:[right,left];
       assert(still&&alert&&still.parent===alert.parent);
       assert(still.rotation.x===0);assert(Math.abs(alert.rotation.x+.54*maxEarTurn)<1e-7)
     }
   }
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
     const wait=!waypoint&&(q.fork?q.fork.waiting:q.waiting);
     if(!wait&&Math.abs(angle)>.005)look(Math.min(125,Math.max(-125,angle/.00255)),0);
     const go=!wait&&Math.abs(angle)<.32&&Math.hypot(x-q.p.x,z-q.p.z)>.024;
     press('KeyW',go);if(!pad)press('ShiftLeft',go&&Math.hypot(x-q.p.x,z-q.p.z)>4);
     q=step();still=q.p.speed<.04?still+dt:0;
     assert(still<7,'stalled '+JSON.stringify([q.p,q.id,q.fork,q.route[0],q.paddock]))
   }
   reset();assert(done(q),'no arrival');return play(.28)
 };
 // Come down the side of the east room, not just down the
 // recommended centre line. The first sliver of grass is out of reach.
 function behindPillar(){
   const d=(x,z)=>q=>Math.hypot(q.p.x-x,q.p.z-z);
   function aim(){
     for(let i=0;i<20;i++){
       const q=state(),t=Math.atan2(780.67-q.p.x,q.p.z-1182.15)-q.yaw;
       const h=Math.atan2(Math.sin(t),Math.cos(t));
       if(Math.abs(h)<.007)break;
       look(Math.max(-94,Math.min(94,h/.00255)),0);step()
     }
     press('Aim',true);play(.71);
     for(let j=0;j<22;j++){
       const q=state(),v=cam.position.clone().set(...q.paddock.pin).project(cam);
       const k=Math.tan(cam.fov*Math.PI/360),scale=1-q.ads*.63;
       look(Math.atan(v.x*k*cam.aspect)/(.00255*scale),(Math.atan(.1*k)-Math.atan(v.y*k))/(.00226*scale));
       step()
     }
     return find('stPrompt').textContent
   }
   walk(s=>d(780.67,1182.15)(s)<14);
   walk(s=>d(769.87,1180.82)(s)<.19,[769.87,1180.82]);
   walk(s=>d(769.87,1179.59)(s)<.19,[769.87,1179.59]);
   const start=aim();
   const q=state();
   assert(!q.target&&q.ads>.91&&q.shotCount===0,JSON.stringify([q.p,q.yaw,q.ads,start]));
   assert.match(start,/红布被挡.*往右挪/,'廊角 '+start+JSON.stringify(q.p));
   press('Aim',false);play(.55);
   const x=q.p.x+1.54*Math.cos(q.yaw),z=q.p.z+1.54*Math.sin(q.yaw);
   walk(s=>d(x,z)(s)<.24,[x,z]);
   const clear=aim();
   const s=state();
   assert(s.target&&s.shotCount===0&&s.firstRide&&!s.firstRide.helped,
      '沿提示绕柱 '+clear+JSON.stringify(s.p));
   assert.match(clear,/打落.*闸销/);
   console.log('廊角',touch?'触屏':'键鼠',start,'→',d(q.p.x,q.p.z)(s).toFixed(2),'米',clear);
   press('Aim',false);play(.55);
   // Return to the centre of the path without holding the reins for the game.
   walk(s=>d(771.6,1182.15)(s)<.36,[771.6,1182.15])
 }
 function stopAtPost(){
   // Keep the original input held after the horse reaches the red pin.
   // Let go only after the view has settled, and do not recenter it.
   walk(s=>Math.hypot(s.p.x-780.67,s.p.z-1182.15)<9);
   const face=()=>{
     const q=state(),t=Math.atan2(781-q.p.x,q.p.z-1182.15)-q.yaw;
     const a=Math.atan2(Math.sin(t),Math.cos(t));
     look(Math.max(-120,Math.min(120,a/.00255)),0)
   };
   play(.53);assert(state().paddock.signal>.35,'田叔腾出一只手指路');
   for(let j=0;j<7;j++){face();step()}
   press('KeyW',true);if(!pad)press('ShiftLeft',true);
   const d=q=>Math.hypot(q.p.x-781,q.p.z-1182.15);
   const first=play(5,q=>q.paddock.braking);
   assert(first.paddock.braking&&first.paddock.near,'正对马桩收步 '+JSON.stringify(first.p));
   const stop=play(1.4);
   assert(stop.paddock.near&&stop.ride);
   assert(d(stop)>1.65&&d(stop)<2.3,'桩前停稳');
   assert(Math.abs(stop.yaw-first.yaw)<.001);
   assert(Math.abs(d(stop)-d(first))<.03&&stop.navBlock<.2);
   assert.match(find('stPrompt').textContent,/拔销/);
   assert(stop.paddock.signal<.08);
   reset();play(.32);
   const still=state();
   assert.equal(still.shotCount,0);
   console.log('马桩',touch?'触屏':'键鼠','停了',d(stop).toFixed(3),'米，视角不变，可以徒手或开枪')
 }
 const aimPin=(close=false)=>{
   press('Aim',true);play(.63);
   for(let i=0;i<20;i++){
     const s=state(),o=cam.position.clone().set(...s.paddock.pin).project(cam);
     const k=Math.tan(cam.fov*Math.PI/360),scale=1-s.ads*.49;
     look(Math.atan(o.x*k*cam.aspect)/(.00255*scale),(Math.atan(.1*k)-Math.atan(o.y*k))/(.00226*scale));
     const q=step();if(q.target&&i>=6)break
   }
   assert(state().target,'red pin not sighted');
   tap('Fire');play(.14);press('Aim',false);
   if(close){
     const hit=state();
     assert.equal(hit.shotHits,1,'骑马贴近准星仍对着红布');
     assert.equal(find('stCallout').textContent,'击落闸销');
     // The very first shot slows the simulation. Observe the actual
     // raise within 0.2 seconds of scene time on either side of a step.
     const q=play(.54,x=>x.paddock.flinch>.73);
     assert(q.paddock.flinch>.73&&q.elapsed-hit.elapsed<.2,
       '枪响后田叔抬手掩面 '+JSON.stringify(q.paddock))
   }
   play(1.17)
 };
 const resume=()=>{
   reset();story.actions.quit();story.actions.continue();
   assert.match(find('stOrderText').textContent,/西配房撞钟/);
   assert.doesNotMatch(find('stOrderText').textContent,/先去东石桥/);
   story.actions.next();return play(1.1)
 };
 function ride(choice,close=false){
   maxEarTurn=atEar=0;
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
   console.log('桥栏前',choice,'转耳',maxEarTurn.toFixed(2),'离马',atEar.toFixed(2));
   assert(maxEarTurn>.83&&atEar<6.26&&atEar>2.5);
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
     if(close){
       behindPillar();
       stopAtPost();
       if(!pad){tap('KeyV');play(.51);assert(!state().fps)}
     }
     else if(choice==='hand'){
       press('KeyQ',true);play(.33);assert(state().auto);
       play(40,s=>s.paddock?.near);press('KeyQ',false);play(.25);
       assert(state().paddock.near&&!state().auto)
     }else walk(s=>Math.hypot(s.p.x-780.67,s.p.z-1182.15)<14);
     const before=state();assert(before.paddock.found);
     assert(scene.getObjectByName('挂着红布的闸销'));
     if(choice==='shot')aimPin(close);else{assert(before.paddock.near);tap('KeyU');play(.36)}
     const after=state();assert(!after.fork&&after.firstRide.helped);
     assert.equal(after.paddock.freed,choice);assert.equal(after.firstRide.method,choice);
     assert.match(find('rideSub').lastChild.textContent,/回你两下/);
     assert.deepEqual([after.shotCount,after.shotHits],[+ (choice==='shot'),+ (choice==='shot')]);
     play(1.92);assert(state().paddock.horse[0]>before.paddock.horse[0]+3);
     assert.equal(state().paddock.flinch,0);
     if(close){
       tap(pad?'SwapGun':'Digit2');play(.42);
       assert.equal(state().weapon,'pistol');
       press('Aim',true);play(.52);
       const mark=cam.position.clone();
       let error=1;
       for(let j=0;j<34;j++){
          const t=mark.set(780.82,1.82,1182.15).project(cam),q=state();
          const k=Math.tan(cam.fov*Math.PI/360),scale=1-q.ads*.49;
          const x=Math.atan(t.x*k*cam.aspect),y=Math.atan(.1*k)-Math.atan(t.y*k);
          error=Math.hypot(x,y);
          if(error<.007)break;
          look(x/(.00255*scale),y/(.00226*scale));step()
       }
       assert(error<.037,'短铳对着木桩 '+error);
       tap('Fire');step();
       const q=state();
       assert.equal(q.shotCount,2);assert.equal(q.shotHits,1);
       assert.equal(find('stCallout').textContent,'打中木桩');
       assert.deepEqual(q.firstRide,after.firstRide);
       console.log(touch?'触屏':'键鼠','枪响掩面、闸销解绳、再射木桩，不重复计算');
       if(!pad){tap('KeyV');play(.5);assert(state().fps)}
       reset();return after.firstRide
     }
     if(choice==='shot'){
       const again=resume();assert(again.firstRide.helped&&!again.paddock&&!again.fork);
       assert.equal(again.shotHits,1);assert.equal(again.ammo,0)
     }
   }
   if(departure){
     assert.equal(state().id,5);
     reset();return {...state().firstRide}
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
   tap('Escape');assert.equal(story.mode,'pause');
   const heard=story.actions.recentWords().join(' ');
   if(choice!=='west'){
     assert.match(heard,/田叔，听得见吗/);
     assert.match(heard,/两下。田叔跑出去了/)
   }else assert.doesNotMatch(heard,/听得见吗|田叔跑出去了/);
   find('stTabs').children.find(b=>b.dataset.leaf==='history').click();
   const button=(el,name)=>el.tagName==='BUTTON'&&el.textContent===name?el:el.children.map(b=>button(b,name)).find(Boolean);
   button(find('stPage'),'擦肩的人').click();
   const ppl=find('stPage').children.filter(e=>e.className==='passer record');
   const expected=choice==='west'?[]:['3/'+choice];
   if(last.kit.roadBook[0]!=='-')expected.push('5/'+last.kit.roadBook[0]);
   assert.deepEqual(ppl.map(row=>row.dataset.id+'/'+row.dataset.meeting),expected);
   story.actions.resume();
   if(pad){const stats=pad.stats();assert(!stats.missing,JSON.stringify(stats.missing))}
   console.log(choice,Math.round(bridge.elapsed)+'s 到桥头',last.shotHits+'/'+last.shotCount,'HP',last.p.hp,'断援',last.signalCut)
 }
 // Start at the gate and choose the horse after walking part of the usual
 // route. Hints and visits to an earlier post are not prerequisites.
 function halfway(id){
   start();
   for(const point of [[690.84,1211.12],[690,1208.6],[691.68,1205.24],[691.68,1198]]){
     walk(s=>Math.hypot(s.p.x-point[0],s.p.z-point[1])<.32,point)
   }
   assert(state().flanked&&state().cleared&&!state().fork);
   for(let j=0;j<4&&state().id!==id;j++){
     const q=state(),t=q.id;
     if(t===3){
       if(!q.crouch)tap('KeyC');
       walk(s=>s.dist<15||s.id!==t);
       tap('KeyG');play(.21)
     }
     if(state().id===t)walk(s=>s.ready||s.arrived||s.id!==t);
     if(state().ready&&!state().arrived&&state().id===t){
       press('KeyE',true);play(1.6,s=>s.id!==t);press('KeyE',false)
     }
     play(7,s=>s.id!==t);const m=state();assert.notEqual(m.id,t,JSON.stringify([t,m.ready,m.arrived,m.p,m.dist,m.speaker,m.moment?.kind,m.interact,m.action,m.route[0]]))
   }
   const q=state();assert.equal(q.id,id);assert(!q.firstRide);
   tap('KeyX');play(.77);assert.equal(state().fork?.id,4);
   walk(s=>s.tied);
   const bridge=state();assert.equal(bridge.id,id);assert(!bridge.horse.owned);
   tap('KeyX');play(.72);
   const a=state();assert.equal(a.id,5);assert.equal(a.firstRide.from,id);
   const earned=o=>[o.kills,o.marks,o.stock,o.kit.improved,o.kit.salvaged,o.found];
   assert.deepEqual(earned(a),earned(q));
   const again=resume();assert.deepEqual(again.firstRide,a.firstRide);assert.deepEqual(earned(again),earned(a));
   assert.equal(!!again.paddock,id!==504);
   console.log(q.task,'转道 ·',Math.round(bridge.elapsed-q.elapsed)+'s 到桥头，保留线索',q.marks,'备弹',q.stock)
 }
 if(departure==='close')return ride('shot',true);
 if(departure){
   assert(['hand','shot','west'].includes(departure));
   return ride(departure)
 }
 for(const choice of ['hand','shot','west'])ride(choice);
 ride('shot',true);
 if(!pad)for(const id of [1,2,3,504])halfway(id);
 console.log(touch?'触屏':'键鼠','提前解缰、撤销辨路、手动拔销、马上打销、独自西行和读档通过')
}
