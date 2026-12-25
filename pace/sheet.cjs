'use strict';
// Steal a drawing or leave it there. A quiet crossing of the last bridge
// should not cost the player the chance to reach the roll.
const assert=require('node:assert/strict');
module.exports=async function sheet(engine,api){
 const {story}=engine;
 const {play,press,tap,look,step,reset,dt,pad}=require('./roam.cjs').pilot(engine,api);
 const {events}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
 const {max,min,abs,hypot,sin,cos,atan2}=Math;
 const men=()=>story.encounter().soldiers.filter(e=>e.visible&&e.hp&&!e.leaving);
 const id=50,index=events.findIndex(e=>e.id===id),{arc}=events[index];
 const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
 const n=x=>Math.round(x*1000)/1000;
 const tip=()=>api.document.getElementById('stPrompt').textContent;
 const cases=[[685.74,4.094,2.73,430.12],[689.26,4.098,2.04,430.12],[690.55,4.15,1.85,430.08],[687.66,4.01,1.6,429.95],[686.33,4.04,1.94,430.05],[688.3,4.02,1.8,430.15],[689.57,4.13,1.39,430.08],[691.97,4.19,.76,430.12],
    [689.26,4.098,2.04,430.12,2.51],[689.26,4.098,2.04,430.12,-1]];
 for(const [cast,bearing,wait,xEnd,pause=.62] of cases){
   reset();story.actions.quit();
   assert(await picker.select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));picker.op('ApplySave');
   story.actions.continue();story.actions.next();
   let q=play(35,v=>v.mode==='play'&&!v.transit&&!v.moment);
   assert(q.id===id&&!q.ride);
   tap('KeyC');
   const reserve=q.stock;
   let at,seen,leg=0,away=0,stuck=0,lost=0;
   const marks=[[419.1,681.965],[419.225,682.957],[431.47,682.889],[431.46,684.565],[429.655,685.916],[429.8,693.27],[xEnd,702]];
   for(let t=0;t<55&&q.mode==='play';t+=dt){
     const {x,z}=q.p;
     const m=men().find(e=>e.id===index*256);
     if(m)away=max(away,hypot(m.x-430.16,m.z-702.25));
     stuck=max(stuck,q.navBlock);
     if(q.treasure==='B'&&q.cleared){
       press('KeyW',false);q=play(pause<0?1.8:pause);seen=q.treasure;
       console.log('收画前',q.treasure,n(q.p.x),n(q.p.z),q.p.hp,tip());
       assert.equal(seen,'B');
       assert.match(tip(),/收画.*裂口杏/);
       if(pause>=0)tap('KeyU');
       q=play(.13);lost=+!!q.plunder?.sheet?.claimed;
       assert.equal(lost,+(pause>=0));
       break
     }
     if(!leg&&x>=418.935)leg++;
     if(leg===1&&z>=682.81)leg++;
     if(leg===2&&x>=431.245)leg++;
     if(leg===3&&z>=684.428)leg++;
     if(leg===4&&z>=685.762)leg++;
     const [X,Z]=marks[leg];
     const castNow=!at&&leg>=5&&z>=cast;
     const h=(castNow?bearing:atan2(X-x,z-Z))-q.yaw,d=atan2(sin(h),cos(h));
     if(abs(d)>.003)look(max(-113,min(113,d/.00255)),0);
     press('KeyW',!castNow&&abs(d)<(leg===1||leg===3?.132:.298)&&(!at||t-at>wait));
     if(castNow&&abs(d)<.014&&q.p.speed<.15){
       at=t;leg=6;tap('KeyJ');
       console.log('瓷片',n(x),n(z),n(q.yaw),n(t))
     }
     q=step()
   }
   reset();
   console.log(pad?'触屏':'键鼠','过桥',cast,bearing,wait,leg,n(away),n(stuck),n(q.p.x),n(q.p.z),seen,lost,q.p.hp,q.cleared,q.shotCount,q.mode);
   assert.equal(leg,6);
   assert(seen&&at&&q.cleared&&away>4.9&&!q.shotCount&&q.p.hp===100&&stuck<.08);
   const last=play(8,v=>v.mode==='cleared');
   const saved=JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
   console.log('存入',saved.index,saved.pack.hp,saved.pack.shots,saved.pack.reserve,saved.pack.album,last.mode);
   assert.equal(last.mode,'cleared');
   assert.equal(saved.index,index+1);
   assert.equal(saved.pack.hp,100);assert.equal(saved.pack.shots,0);
   assert.equal(saved.pack.reserve,reserve);
   assert.equal(!!saved.pack.album?.toUpperCase().includes('B'),pause>=0)
 }
}
