'use strict';
// Walk in from the title with two live guns. Only use the pouches
// issued in the world. Leave a separate campaign on disk throughout.
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 const {state,pad,dt,play,press,tap,find,step,begin,leave,record}=require('./teapilot.cjs')(engine,api);
 const tag=pad?'触屏':'键鼠',other=()=>state().weapon==='rifle'?'pistol':'rifle';
 const stages=['倒药','送弹','通条压实','添引药'];
 function check(long,short){
    const q=state();
    if(long||short)assert.deepEqual([...(q.kit.partial||[])],[long,short]);
    else assert.equal(q.kit.partial,undefined);
    assert.equal(q.shotCount+q.stock+q.kit.loadLong+q.kit.loadShort,20);
    assert.equal(q.kills,0);
    return q
 }
 function exchange(){
   const which=other();
   tap(pad?'SwapGun':which==='rifle'?'Digit1':'Digit2');play(.52);
   assert.equal(state().weapon,which);assert(!state().reload);
 }
 function fire(){
   const q=state();
   assert(q.ammo===1&&!q.reload&&q.mode==='play');
   tap('Fire');play(1.46);
   assert.equal(state().ammo,0);assert.equal(state().shotCount,q.shotCount+1);
   assert.equal(state().stock,q.stock)
 }
 function set(pct){
   tap('KeyR');play(8,q=>q.loadProgress>=pct);
   assert(state().reload&&state().loadProgress>=pct);
   assert.equal(state().ammo,0)
 }
 function finish(from){
   const before=state(),weapon=before.weapon;
   if(from){
      assert.equal(before.nextGrip,stages[from]);
      if(pad)assert.equal(find('stReload').lastElementChild.textContent,'续装');
      assert(find('stAmmo').classList.contains('stowed'))
   }
   tap('KeyR');
   let after=step(),time=dt,heard=[],words=[];
   do {
     assert.equal(after.ammo,0);
     assert.equal(after.loadFrom,from);
     assert.equal(after.stock,before.stock);
     if(after.loadCue>=0&&after.loadCue!==heard.at(-1))heard.push(after.loadCue);
     if(after.loadStep!==words.at(-1))words.push(after.loadStep);
     after=step();time+=dt
   }while(after.reload&&time<9);
   assert.equal(after.ammo,1);
   assert.equal(after.shotCount,before.shotCount);assert.equal(after.stock,before.stock-1);
   assert.deepEqual(heard,[0,1,2,3].slice(from));
   assert.deepEqual(words,stages.slice(from));
   assert(!after.nextGrip&&!after.loadFrom&&!after.raiseLeft);
   assert(!find('stAmmo').classList.contains('stowed'));
   play(.34);
   if(from)console.log(tag,weapon,'从',words[0],'接手',time.toFixed(2),'秒，已完成的动作没再响');
   return time
 }
 begin('bridge');check(0,0);
 // A shot right at the bridge is audible at the main gate.
 // Leave the outpost behind before testing quiet save points.
 press('KeyW',true);play(21,q=>q.p.x>768);press('KeyW',false);play(1.55);
 console.log(tag,'去河堤',state().p.x,state().p.z,state().ramble.place);
 assert(!state().ramble.place);
 fire();set(.627);exchange();
 assert.match(find('stOther').textContent,/已送弹/);check(2,0);
 fire();set(.866);tap('KeyR');play(.19);
 check(2,3);assert.match(find('stTrack').textContent,/装填中断/);
 assert.equal(state().nextGrip,'添引药');
 leave();assert.deepEqual(record().pack.partial,[2,3]);begin();check(2,3);
 assert.equal(state().weapon,'pistol');
 for(let j=0;j<4;j++){
   tap('KeyR');step();tap('KeyR');step();check(2,3);
   assert.equal(state().reload,0);assert.equal(state().ammo,0)
 }
 // Pausing in the middle of a hand lift must not finish the movement.
 tap('KeyR');step();
 const held=state().raiseLeft;assert(held>0);
 tap('Escape');play(.76);assert.equal(state().raiseLeft,held);
 engine.story.actions.resume();tap('KeyR');play(.39);
 check(2,3);
 const shortTime=finish(3);assert(shortTime<1.27);
 check(2,0);exchange();
 const longTime=finish(2);assert(longTime<2.69);
 check(0,0);assert.equal(state().stock,16);
 // Quit mid-motion. Only the last complete movement goes into the ledger.
 fire();set(.326);leave();assert.deepEqual(record().pack.partial,[1,0]);
 begin();check(1,0);const poured=finish(1);assert(poured<3.8);
 check(0,0);
 tap('KeyX');play(2.21);assert(!state().ride);
 let whole=0;
 while(state().stock>1){
    fire();whole=finish(0);check(0,0);
    assert(whole>=3.96&&whole<4.4);
 }
 fire();set(.66);exchange();fire();set(.841);tap('KeyR');step();
 check(2,3);assert.equal(state().stock,1);
 if(pad)exchange();
 const picked=state().weapon;
 finish(pad?2:3);check(0,0);
 assert.equal(state().stock,0);exchange();
 assert.equal(state().ammo,0);assert(!state().nextGrip);
 tap('KeyR');tap('Fire');play(1.4);
 assert(!state().reload&&!state().ammo);check(0,0);
 leave();assert(!record().pack.partial);
 begin();check(0,0);assert.equal(state().stock,0);assert.equal(state().ammo,0);
 exchange();assert.equal(state().weapon,picked);assert.equal(state().ammo,1);
 leave();
 console.log('续装',tag,'完整',whole.toFixed(2),'秒，最后一发只装进',picked,'，途中收手、换枪、暂停和读档都不多扣一发')
}
