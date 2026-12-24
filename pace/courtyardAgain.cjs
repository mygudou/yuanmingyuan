'use strict';
// Start with two real saves and use only normal movement, weapons,
// pause controls and map markers. The whole fight is disposable.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const P=require('./teapilot.cjs')(engine,api);
 const {play,press,tap,state,step,look,select,walk,reset,find,dt,pad,leave,begin}=P;
 const {story,cam,nav}=engine;
 const key='threeGardens.rider.1860.solo';
 const book=()=>['','.ramble'].map(k=>api.localStorage.getItem(key+k));
 const front=()=>story.encounter();
 const button=k=>find('st'+k).onclick();
 const n=k=>+k.toFixed(3);
 const log=word=>{
    const q=state();
    console.log(word,n(q.elapsed),n(q.p.x),n(q.p.z),n(q.p.hp),q.ammo,q.stock,q.shotCount,q.shotHits,q.kills,q.kit.improved,
       q.ramble.trial?.result,front().soldiers.map(e=>e.id+'/'+e.activity+(e.seen?'*':'')).join(' '),find('stPrompt').textContent)
 };
 const original=begin('bridge');
 leave();const saves=book();assert(saves.every(Boolean));
 function check(){assert.deepEqual(book(),saves)}
 function arrive(){
    const q=play(.61);log('门前');check();
    assert(q.mode==='play'&&q.ramble.trial&&!q.shotCount&&q.p.hp===100);
    assert.equal(q.stock,24);assert.equal(q.ammo,1);
    assert(!q.kit.improved&&q.p.z<1210);
    assert.equal(front().soldiers.filter(m=>m.hp>0).length,3);
    assert(q.target&&!q.combat);
    assert(!q.horse.canMount&&q.horse.distance<6.3)
 }
 function retry(){
    reset();tap('Escape');assert.equal(state().mode,'pause');check();
    assert(find('stRetry').textContent.includes('重来'));
    button('Retry');arrive()
 }
 button('Ramble');button('Again');arrive();
 // Measure the spot on the stone wall at a depth of 26 metres. No
 // soldier landmark is passed into the camera.
 const stone=cam.position.clone().set(667,nav.floor(667,1180)+1.21,1180);
 const point=()=>stone.clone().project(cam);
 const miss=()=>Math.hypot(point().x*cam.aspect,point().y-.1);
 let worst=miss();
 for(let j=0;j<13;j++){
   const first=state().fps;tap('KeyV');const q=step();
   assert.notEqual(q.fps,first);worst=Math.max(worst,miss());
   assert(q.target);check()
 }
 console.log('切换 13 次',worst,'马距',state().horse.distance);
 assert(worst<.006);
 tap('Fire');step();log('第一枪');
 assert.equal(state().shotHits,1);assert.equal(state().kills,1);
 assert.equal(state().ammo,0);check();
 retry();
 // Opening the game again with the last camera preference must work
 // just as well as switching cameras after stepping into the yard.
 assert(!state().fps);assert(miss()<.004);
 tap('Fire');step();assert.equal(state().shotHits,1);
 retry();tap('KeyV');play(.4);assert(state().fps);
 const forward=on=>{
    if(pad)pad.steer(0,on?-1:0);
    else {press('KeyW',on);press('ShiftLeft',on)}
 };
 forward(true);play(13,q=>q.p.z<1177.5||q.mode!=='play');forward(false);play(.27);
 log('穿院');check();
 assert(state().ramble.trial.result.includes('一枪没开')&&state().shotCount===0);
 retry();
 press('Aim',true);play(.84);assert(state().target);
 tap('Fire');step();press('Aim',false);
 log('照准');assert.equal(state().shotHits,1);
 const aimAt=e=>{
    const k=Math.tan(cam.fov*Math.PI/360),v=cam.position.clone().set(e.x,e.chest+.034,e.z).project(cam);
    const q=state(),d=(1-q.ads*(q.weapon==='pistol'?.49:.63))*(q.aimed?.72:1);
    look(Math.atan(v.x*k*cam.aspect)/(d*.00255),(Math.atan(.1*k)-Math.atan(v.y*k))/(d*.00226));
    return step()
 };
 function hit(){
   const ready=()=>front().soldiers.find(e=>e.hp&&e.seen&&e.visible&&!e.disarmed);
   play(10,ready);const who=ready();log('守兵');assert(who);
   press('Aim',true);
   for(let j=0;j*dt<3.24;j++){
      const e=front().soldiers.find(a=>a.id===who.id);
      const run=aimAt(e);
      if(run.ads>.94&&run.target&&j>=11)break
   }
   const q=state();
   assert(q.target&&q.ammo&&!q.reload);
   tap('Fire');step();press('Aim',false);
   log('打');assert.equal(state().kills,q.kills+1);assert.equal(state().shotHits,q.shotHits+1)
 }
 play(.72);tap('SwapGun');play(.54);hit();
 play(.63);tap('SwapGun');play(.45);tap('KeyR');play(6,q=>!q.reload&&q.ammo);
 hit();play(2.12);log('静');check();
 assert.equal(state().ramble.trial.shots,3);assert.equal(state().ramble.trial.hits,3);
 assert.equal(front().drops.length,3);
 const gun=front().drops[0],stock=state().stock;
 select(gun.x,gun.z,'落下的线膛枪');
 walk(q=>!q.chart,43);log('去捡');assert(front().withinReach!=null);
 tap('Digit1');play(1.05);log('捡起');assert(state().kit.improved&&state().stock>stock);check();
 retry();assert.equal(front().drops.length,0);
 // The defeat screen and pause screen have different buttons.
 forward(true);play(8,q=>q.p.z<1190||q.mode!=='play');forward(false);
 play(82,q=>q.mode!=='play');log('负伤');check();
 assert.equal(state().mode,'lost');
 reset();assert.equal(find('stMain').lastElementChild.textContent,'满弹重来');
 button('Main');arrive();
 tap('Fire');step();log('再战');check();assert.equal(state().kills,1);
 leave();check();
 const keep=begin();
 assert.equal(keep.ramble.key,'bridge');assert(!keep.ramble.trial);
 assert(keep.ride&&!keep.kit.improved&&keep.stock===original.stock);
 assert(Math.hypot(keep.p.x-original.p.x,keep.p.z-original.p.z)<.07);
 leave();
 console.log(pad?'触屏':'键鼠','再闯宫门，13 次切视角，两种首发，不开枪也能过，三发缴枪，满弹重来，两份原档如旧')
}
