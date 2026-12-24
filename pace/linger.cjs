'use strict';
// Let a soldier cross the rim of the reticle in the actual practice encounter.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const P=require('./teapilot.cjs')(engine,api);
 const {play,press,tap,state,step,look,reset,find,dt,pad,leave,begin}=P;
 const {story,cam}=engine;
 const key='threeGardens.rider.1860.solo';
 const book=()=>['','.ramble'].map(k=>api.localStorage.getItem(key+k));
 const front=()=>story.encounter();
 const button=k=>find('st'+k).onclick();
 begin('bridge');
 leave();const saves=book();assert(saves.every(Boolean));
 function check(){assert.deepEqual(book(),saves)}
 function arrive(){
    const q=play(.61);check();
    assert(q.mode==='play'&&q.ramble.trial&&!q.shotCount&&q.p.hp===100);
    assert.equal(q.stock,24);assert.equal(q.ammo,1);
    assert(!q.kit.improved&&q.p.z<1210);
    assert.equal(front().soldiers.filter(m=>m.hp>0).length,3);
    assert(q.target&&!q.combat);
    assert(!q.horse.canMount&&q.horse.distance<6.3)
 }

 button('Ramble');button('Again');arrive();
 const aimAt=e=>{
    const k=Math.tan(cam.fov*Math.PI/360),v=cam.position.clone().set(e.x,e.chest+.034,e.z).project(cam);
    const q=state(),d=(1-q.ads*(q.weapon==='pistol'?.49:.63))*(q.aimed?.72:1);
    look(Math.atan(v.x*k*cam.aspect)/(d*.00255),(Math.atan(.1*k)-Math.atan(v.y*k))/(d*.00226));
    return step()
 };
 const who=id=>front().soldiers.find(e=>e.id===id);
 const drive=on=>{if(pad)pad.steer(0,on?-1:0);else{press('KeyW',on);press('ShiftLeft',on)}};
 drive(true);play(3.2,q=>q.p.z<1198.6);drive(false);
 play(.13);
 const target={x:664.13,z:1186.39,chest:.928};
 aimAt(target);aimAt(target);tap('Fire');step();
 tap('KeyR');play(.39);if(pad)button('Switch');else tap('Digit2');
 press('Aim',true);play(.31);
 const targetMan=()=>who(4);
 const sample=q=>{
   const e=targetMan(),src=cam.position.clone().set(e.x,e.chest,e.z),r=src.distanceTo(cam.position);
   const v=src.project(cam),h=cam.projectionMatrix.elements[0],k=cam.projectionMatrix.elements[5];
   const raw=r*v.x/h,hand=r*q.steadySight[0]/h;
   return {e,q,r,raw,hand,v,h,k}
 };
 for(let i=0;i<5;i++){
   const {q,r,v,h,k}=sample(state()),s=(1-q.ads*.49)*(q.aimed?.72:1);
   look(Math.atan(v.x/h-.303/r)/(.00255*s),(Math.atan(.1/k)-Math.atan(v.y/k))/(.00226*s));step()
 }
 const first=sample(state());
 assert(first.q.target&&first.e.hp>0&&first.q.shotHits===0&&first.q.shotCount===1);
 let seen=0;
 for(let i=0;i*dt<.42;i++){
   const f=sample(step());
   assert.equal(f.q.yaw,first.q.yaw);assert.equal(f.q.pitch,first.q.pitch);
   assert(f.q.target&&f.q.shotCount===1);
   if(f.hand>.021)seen++;
   if(f.raw>.482)break
 }
 tap('Fire');const after=play(.35);
 assert(seen>0);
 assert(after.shotCount===2&&after.shotHits===1&&after.kills===1&&targetMan().hp<=0);
 assert.equal(after.weapon,'pistol');
 reset();check();
 console.log('门前试枪，木片未中人，换位时命中，镜头不动',seen,'帧，保留两份存档');
 // A second trigger is a real draw. At rest the idle breath should
 // neither knock the shot off a sleeve nor carry a miss back onto it.
 for(const how of ['sleeve','outside','turn']){
   leave();button('Ramble');button('Again');arrive();
   drive(true);play(3.2,q=>q.p.z<1198.6);drive(false);
   play(.13);press('Aim',true);play(.51);
   for(let i=0;i<5;i++)aimAt(target);
   tap('Fire');step();play(.27);
   const off=(pad?.438:.399)+(how==='outside'?.081:0);
   for(let i=0;i<5;i++){
     const {q,r,v,h,k}=sample(state()),s=(1-q.ads*.63)*(q.aimed?.72:1);
     look(Math.atan(v.x/h-off/r)/(.00255*s),(Math.atan(.1/k)-Math.atan(v.y/k))/(.00226*s));step()
   }
   const pressed=sample(state());
   assert(pressed.q.follow&&pressed.e.hp>0&&pressed.q.shotHits===0);
   assert.equal(pressed.q.target,how!=='outside',how+' '+pressed.raw);
   tap('Fire');assert(step().drawingSecond);
   if(how==='turn')look(-18,0);
   const shot=sample(play(.52,q=>q.shotCount===2));
   assert.equal(shot.q.shotCount,2);assert.equal(shot.q.weapon,'pistol');
   assert.equal(shot.q.shotHits,+(how==='sleeve'),how+' '+shot.raw);
   assert.equal(shot.q.stock,pressed.q.stock);
   const moved=Math.abs((shot.raw-shot.hand)-(pressed.raw-pressed.hand));
   assert(how==='turn'?moved>.2:moved<.003,how+' '+moved);
   reset();check()
 }
 console.log('补枪，压袖、留白、转向，镜头和弹道逐次核对。两份存档都保留。');
}
