'use strict';
// A rider who did not see Shunzi's drawing can still find his whistle.
const assert=require('node:assert/strict');
module.exports=async function pitwalk(engine,api){
 const {story}=engine;
 const {play,press,tap,look,step,reset,dt,pad}=require('./roam.cjs').pilot(engine,api);
 const {events}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
 const {max,min,abs,hypot,sin,cos,atan2}=Math;
 const id=56,index=events.findIndex(e=>e.id===id),{arc}=events[index];
 const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
 const n=x=>Math.round(x*1000)/1000;
 const tip=()=>api.document.getElementById('stPrompt').textContent;
 const slotKey='threeGardens.rider.1860.solo';
 const saved=()=>JSON.parse(api.localStorage.getItem(slotKey)).slot;
 for(const [end,sit,wait,pick] of [[501.7,true,3.6,true],[502.34,true,.12,true],[503.88,true,1.2,false],[504.34,true,1.75,true],[501.9,false,.52,true],[503.02,false,.1,true]]){
   reset();story.actions.quit();
   assert(await picker.select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));picker.op('ApplySave');
   story.actions.continue();story.actions.next();
   let q=play(35,v=>v.mode==='play'&&!v.transit&&!v.moment);
   assert(q.id===id&&!q.ride);
   const before=saved(),original=before.pack;
   if(sit)tap('KeyC');
   let first;
   for(let t=0;t<49&&q.mode==='play';t+=dt){
     const {x,z}=q.p;
     if(q.apricot)first??=x;
     if(x>end)break;
     const [X,Z]=x<477?[478,705]:[506.85,707.52];
     const h=atan2(X-x,z-Z)-q.yaw,d=atan2(sin(h),cos(h));
     if(abs(d)>.003)look(max(-113,min(113,d/.00255)),0);
     press('KeyW',abs(d)<.35);
     q=step()
   }
   press('KeyW',false);q=play(wait);reset();
   console.log(pad?'触屏':'键鼠',sit?'蹲':'走',first&&n(first),n(q.p.x),n(q.p.z),q.p.hp,q.apricot,tip(),q.combat,q.threat,q.horse.phase,q.horse.distance);
   const hp=q.p.hp,was=q.stock,seen=!!q.apricot;
   if(pick)tap('KeyU');
   q=play(.23);
   const after=saved();
   console.log('拾取',pick,after.index,after.pack.apricot,q.apricot,q.kit?.apricot,q.p.hp,!!q.kit?.album,original.reserve,original.hp,was,q.stock,seen);
   assert(seen);assert.notEqual(!!q.apricot,pick);
   assert.equal(q.kit?.apricot,pick?'pit':undefined);
   assert.equal(after.pack.apricot,q.kit?.apricot);
   assert.equal(q.stock,was);assert.equal(q.p.hp,hp);
   assert.equal(q.shotCount,0);
   assert(!q.kit?.album);
   assert.equal(after.index,before.index);
   for(const key of ['shots','reserve','hp','loadShort','loadLong','cloth'])
      assert.equal(after.pack[key],original[key],key);
   if(sit)assert.equal(hp,100);
   else assert(hp>0&&hp<100);
   if(pick&&sit){
      tap('KeyX');q=play(7,v=>v.horse.canMount);
      q=play(.13);
      console.log('接到',q.horse.phase,q.kit?.apricot,q.horse.distance,q.p.hp,saved().pack.apricot);
      assert.equal(q.kit.apricot,'home');
      assert.equal(saved().pack.apricot,'home');
      assert(q.horse.canMount&&q.p.hp===100&&q.stock===was)
   }
 }
}
