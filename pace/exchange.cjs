'use strict';
// Stand in the open with an unfired musket. The sequence of three
// sentries can vary, so sample several natural ways into the forecourt.
const assert=require('node:assert/strict');
module.exports=function exchange(engine,api){
 const {start,play,press,step,state,pad,dt}=require('./roam.cjs').pilot(engine,api);
 const move=go=>{if(pad)pad.steer(0,go?-1:0);else{press('ShiftLeft',go);press('KeyW',go)}};
 const team=()=>engine.story.encounter().soldiers;
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const title=pad?'触屏':'键鼠';
 const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t));
 let seen=0,clean=0,withdraw=0,down=0,runs=0,nearest=Infinity,orders=0,maxLift=0;
 for(const range of [1192,1193,1196,1192,1192,1192,1192,1191,1193,1191]){
   start();runs++;
   move(true);play(21,q=>q.p.z<range);move(false);
   const marked=new Map(),lastShot=new Map(),shots=new Set();
   let last=team(),completed=false;
   for(let frame=0;frame<24/dt;frame++){
     const q=step(),now=team(),plans=now.filter(a=>a.shelter);
     assert.equal(q.shotCount,0);
     assert(plans.length<=1,'one free lane, one guest');
     for(const a of now){
       const before=last.find(o=>o.id===a.id);
       if(!before)continue;
       maxLift=Math.max(maxLift,Math.abs(a.chest-before.chest));
       assert(Math.abs(a.knee-before.knee)<=4.39*dt+.0001,'smooth change in knee bend');
       if(a.shot>.7&&!shots.has(a.id)){shots.add(a.id);lastShot.set(a.id,{...q.p})}
       const order=a.shelter;
       if(!order){
         if(before.shelter){
           if(a.leaving||!a.hp||q.cleared)withdraw++;
           else if(before.shelter.state==='out'){
             assert(a.reload<.01&&!a.shot&&!a.aiming);
             completed=true;clean++
           }
         }
         continue
       }
       const {mark,hide,state:phase}=order;
       assert(!a.aiming&&!a.shot&&a.hp>0&&lastShot.has(a.id));
       if(!marked.has(a.id)){
         assert.equal(phase,'look');
         assert(gap(lastShot.get(a.id),mark)<.38,'mark must come from an actual sighting');
         marked.set(a.id,order);seen++
       }
       assert.deepEqual(mark,marked.get(a.id).mark);
       assert.deepEqual(hide,marked.get(a.id).hide);
       for(const mate of now)if(mate.id!==a.id&&mate.hp>0&&!mate.leaving){
         nearest=Math.min(nearest,gap(mate,a));assert(gap(mate,a)>.845)
       }
       if(gap(a,before)>.00001){
         const heading=Math.atan2(a.x-before.x,a.z-before.z);
         assert(Math.abs(wrap(heading-a.dir))<.53);
         assert(gap(a,before)<=2.84*dt,'no teleport')
       }
       if(phase==='run'&&before.shelter?.state==='run')assert.equal(a.reload,before.reload);
       if(phase==='down'&&before.shelter?.state==='down'){
         assert(gap(a,hide)<.081&&!a.seen);
         assert(a.reload<before.reload,'finish the charge behind the board');down++
       }
     }
     last=now;
     if(q.cleared||q.mode!=='play')break
   }
   assert(state().p.hp>0&&state().mode==='play','idle through the opening warning');
   if(state().cleared){
     const formed=team().filter(a=>a.regroup);
     assert(formed.length>=2);
     assert.equal(formed.filter(a=>a.regroup.call).length,1,'one man recalls the file');
     assert.equal(new Set(formed.map(a=>a.regroup.delay)).size,formed.length);
     assert(formed.every(a=>a.leaving&&!a.hp&&!a.aiming));
     orders++;
     const watch=formed.find(a=>a.regroup.call),walked=new Set();
     for(let t=0;t<2.2;t+=dt){
       const before=team();step();
       const now=team();
       for(const a of now){
         const prev=before.find(b=>b.id===a.id);
         if(t+dt<1.17&&formed.some(o=>o.id===a.id))
            assert(a.visible,'keep the file present until the leader has given his signal');
         if(!prev||!a.regroup||!a.visible)continue;
         maxLift=Math.max(maxLift,Math.abs(a.chest-prev.chest));
         assert(Math.abs(a.knee-prev.knee)<=4.39*dt+.0001,'do not pop upright on withdrawal');
         assert(!a.aiming&&!a.shot,'cease fire');
         if(a.id===watch.id&&t<.53)assert(gap(a,watch)<.001);
         if(gap(a,prev)>.00001){
            assert(Math.abs(wrap(Math.atan2(a.x-prev.x,a.z-prev.z)-a.dir))<.53);
            walked.add(a.id)
         }
         for(const o of now)if(o.id!==a.id&&o.visible&&o.regroup)assert(gap(o,a)>.84)
       }
     }
     assert(walked.size>=2,'wait for the leader and withdraw');
   }
   if(completed&&seen>=2)break
 }
 assert(seen>=2&&clean&&orders&&down>3/dt,'see a complete trip into cover and out');
 console.log('借障',title,runs,'次入门，',orders,'次收队，借位',seen,'次，装完走出',clean,'次，中途撤离',withdraw,'次，隐蔽装填',down,'帧，最近间距',nearest.toFixed(2),'米，最大单帧胸口升降',Math.round(1000*maxLift),'毫米');
 assert(maxLift<.122,'no jump on a level stone road')
};
