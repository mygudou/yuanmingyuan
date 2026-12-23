'use strict';
const assert=require('node:assert/strict');
// Take a real surrendered rifle from the first gate to the east bridge.
// Nothing here teleports the rider, unlocks a weapon or modifies a save.
module.exports=(engine,api)=>require('./mercy.cjs')(engine,api,({play,state,press,tap,pad,find,step,look,reset,walk})=>{
 const {story,cam}=engine;
 const tag=pad?'触屏':'键鼠';
 const saved=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
 function loadout(expected,rifle=1,pistol=1,reserve=15,partial=false){
   const {ride,kit,weapon,ammo,stock}=state();
   assert(ride&&kit.improved);
   assert.deepEqual([weapon,kit.loadLong,kit.loadShort,ammo,stock],
     [expected,rifle,pistol,expected==='pistol'?pistol:rifle,reserve]);
   const other=expected==='rifle'?pistol:rifle;
   const text=(expected==='rifle'?'短铳':'线膛枪')+(other?' · 已装好':partial?' · 已倒药':' · 空膛');
   if(partial)assert.deepEqual([...kit.partial],[1,0]);
   assert.equal(find('stOther').textContent,text);
   assert.equal(find('stSwitch').classList.contains('charged'),!!other);
   assert.equal(find('stSwitch').getAttribute('aria-label'),'换枪，'+(partial?'线膛枪 · 空膛，已倒药':text));
   if(pad)assert(!find('stSwitch').hidden,'独骑时可换枪')
 }
 function swap(expected){
   tap(pad?'SwapGun':expected==='pistol'?'Digit2':'Digit1');play(.58)
 }
 function resume(expected){
   assert.equal(saved().weapon,expected);
   assert(saved().ride);reset();tap('Escape');
   story.actions.quit();story.actions.continue();story.actions.next();play(1.23);
   loadout(expected)
 }
 tap('KeyX');play(.46);assert(state().fork);
 walk(q=>q.tied,43);assert(state().tied);
 tap('KeyX');play(1.15);tap('KeyX');play(2.44);
 loadout('rifle');
 tap(pad?'SwapGun':'Digit2');tap('Fire');step();swap('rifle');
 assert.equal(state().shotCount,0,'换回长枪不能让原来那一枪走火');loadout('rifle');
 tap(pad?'SwapGun':'Digit2');tap('Fire');step();tap('Escape');
 assert.equal(state().mode,'pause');story.actions.resume();play(.51);
 assert.equal(state().shotCount,0,'暂停解除换枪时的点射');loadout('pistol');resume('pistol');
 swap('rifle');loadout('rifle');resume('rifle');
 play(9,q=>q.paddock?.heard);tap('KeyU');play(.75);assert(state().fork);
 walk(q=>Math.hypot(q.p.x-780.67,q.p.z-1182.15)<14,49);
 loadout('rifle');
 press('Aim',true);play(.65);
 for(let i=0;i<18;i++){
    const q=state(),pt=cam.position.clone().set(...q.paddock.pin).project(cam);
    const k=Math.tan(cam.fov*Math.PI/360),scale=1-q.ads*.49;
    look(Math.atan(pt.x*k*cam.aspect)/(.00255*scale),(Math.atan(.1*k)-Math.atan(pt.y*k))/(.00226*scale));
    const v=step();if(v.target&&i>=6)break
 }
 tap('Fire');play(.18);press('Aim',false);play(1.15);
 assert.equal(state().firstRide?.method,'shot');
 assert.deepEqual([state().shotCount,state().shotHits],[1,1]);loadout('rifle',0);
 tap('KeyR');play(.8);assert(state().reload>0);
 // Two very quick presses cannot be lost on the draw or spend a
 // second round. A reload was interrupted with the old gun still empty.
 tap(pad?'SwapGun':'Digit2');tap('Fire');tap('Fire');
 play(.08);assert.equal(state().reload,0);loadout('pistol',0,1,15,true);assert.equal(state().shotCount,1);
 play(.34);loadout('pistol',0,0,15,true);assert.equal(state().shotCount,2);
 swap('rifle');assert.equal(state().nextGrip,'送弹');
 tap('KeyR');step();assert.equal(state().loadFrom,1);
 play(4);loadout('rifle',1,0,14);assert.equal(state().kit.partial,undefined);
 // The salvaged rifle is loaded already. The same long press should
 // take only one more cartridge, returning it to hand on horseback.
 press('KeyR',true);play(.55);press('KeyR',false);
 assert.equal(state().loadPlan,'spare');
 assert.equal(state().weapon,'pistol');assert.equal(state().kit.loadLong,1);
 assert.equal(state().stock,14);
 play(5);loadout('rifle',1,1,13);
 assert.equal(state().shotCount,2);assert.equal(saved().weapon,'rifle');
 // Discharge both chambers, then use the loaded pistol halfway through
 // priming the captured long gun. No extra shot should cross a switch.
 tap('Fire');play(.76);loadout('rifle',0,1,13);
 swap('pistol');tap('Fire');play(.75);loadout('pistol',0,0,13);
 press('KeyR',true);play(.57);press('KeyR',false);
 assert.equal(state().loadPlan,'both');
 const back=play(9,s=>s.loadPlan==='spare'&&s.loadProgress>.282);
 assert.equal(back.loadPlan,'spare');assert.equal(back.stock,12);
 assert.equal(back.kit.loadShort,1);assert.equal(back.weapon,'rifle');
 assert.match(find('stTrack').textContent,/短铳可还击/);
 tap('Fire');play(.86);
 loadout('pistol',0,0,12,true);
 assert.equal(state().shotCount,5);assert.equal(saved().weapon,'pistol');
 assert.match(find('stTrack').textContent,/线膛枪.+已倒药.+可续装/);
 console.log('马上长按',tag,'换回缴枪，短铳还击，5 响、备弹 12，线膛枪留在已倒药')
 console.log('马上换枪',tag,'缴枪、牵马、两次读档、长枪打断闸销、中断装填改射短枪，装回长枪只花一发备弹')
});
