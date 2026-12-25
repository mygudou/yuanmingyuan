'use strict';
// The same enemy can hear a horse and yet be unable to see its rider.
const assert=require('node:assert/strict');
module.exports=async function signpost(engine,api){
 const {story}=engine;
 const {play,press,tap,look,step,reset,dt,pad}=require('./roam.cjs').pilot(engine,api);
 const {events}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
 const {max,min,abs,hypot,sin,cos,atan2}=Math;
 const id=56,index=events.findIndex(e=>e.id===id),{arc}=events[index];
 const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
 const n=x=>Number.isFinite(x)?Math.round(x*1000)/1000:'-';
 const slotKey='threeGardens.rider.1860.solo';
 const saved=()=>JSON.parse(api.localStorage.getItem(slotKey)).slot;
 const first=()=>story.encounter().soldiers.find(e=>e.hp&&e.visible&&!e.leaving);
 let memory;
 for(const [end,wait,back,pit] of [[491,.92,472,false],[495,1.46,466,false],[497,.73,459,false],[497,.73,459,true],[501.2,.63,459,true],[490,.43,462,true]]){
   reset();story.actions.quit();
   const old=pit?{game:'圆明三园·最后一骑',version:6,best:arc,chapter:arc+1,slot:{...memory,pack:{...memory.pack,apricot:'pit'}}}:
      {game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot};
   assert(await picker.select(old));picker.op('ApplySave');
   story.actions.continue();story.actions.next();
   let q=play(35,v=>v.mode==='play'&&!v.transit&&!v.moment);
   assert(q.id===id&&!q.ride);
   memory??=saved();tap('KeyC');
   if(end===491){
      tap('Digit5');q=play(.31);assert(q.horse.stationed);
      tap('Digit5');q=play(.31);assert(!q.horse.stationed)
   }
   const stock=q.stock;
   function road(sign,stop){
     for(let t=0;t<46&&q.mode==='play';t+=dt){
       const {x,z}=q.p;
       if(sign*(x-stop)>=0)break;
       const [X,Z]=sign===1?(x<477?[478,705]:[506.85,707.52]):(x>479?[476,705]:[457,705.1]);
       const h=atan2(X-x,z-Z)-q.yaw,d=atan2(sin(h),cos(h));
       if(abs(d)>.003)look(max(-113,min(113,d/.00255)),0);
       press('KeyW',abs(d)<.35);
       q=step()
     }
     press('KeyW',false);q=play(.33);reset()
   }
   road(1,end);q=play(wait);tap('Digit5');q=play(.26);
   const at=q.horse;
   assert(at.stationed&&q.p.hp===100);
   console.log('留马',pad?'屏':'鼠',end,back,pit,q.p.hp,n(q.p.x),at.stationed,n(at.x),n(at.z));
   road(-1,back);
   const from=q.horse,e=first(),origin=n(e.x),dist=()=>hypot(first().x-at.x,first().z-at.z);
   const before=dist();
   tap('KeyN');q=play(.34);
   const heard=first().inquiry;
   const far=q.horse.distance>=32,expected=pit||!far;
   assert(from.stationed&&from.distance>=12);
   assert(hypot(at.x-from.x,at.z-from.z)<1.7);
   assert.equal(!!heard,expected);
   if(expected){
      assert.equal(heard.kind,'horse');assert.equal(heard.role,'probe');
      assert(hypot(from.x-heard.x,from.z-heard.z)<.08)
   }
   assert.equal(q.kit?.apricot,pit?(far?'echo':'pit'):undefined);
   console.log('回身',n(q.p.x),n(q.p.z),n(from.x),n(from.z),n(from.distance),n(before),q.kit?.apricot,heard?.kind,heard?.role,n(heard?.x),n(heard?.z));
   let close=before,walked=0;
   for(let t=0;t<6.2;t+=dt){q=step();close=min(close,dist());walked=max(walked,abs(first().x-origin))}
   console.log('去看',n(close),n(walked),first().activity,n(first().x),q.p.hp,q.horse.stationed,n(q.horse.x),n(q.horse.z));
   assert(q.horse.stationed);
   assert(hypot(q.horse.x-from.x,q.horse.z-from.z)<.08);
   if(expected)assert(before-close>3.65&&walked>3.6);
   tap('KeyX');q=play(19,v=>v.horse.canMount);q=play(.14);
   console.log('归来',q.horse.phase,n(q.horse.distance),q.horse.canMount,q.kit?.apricot,q.p.hp);
   assert(!q.horse.stationed&&q.horse.canMount);
   assert.equal(q.p.hp,100);assert.equal(q.shotCount,0);assert.equal(q.stock,stock);
   assert.equal(saved().pack.apricot,pit?(far?'echo':'home'):undefined)
 }
}
