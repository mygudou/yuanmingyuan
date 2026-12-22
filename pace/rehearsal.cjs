'use strict';
// Insert ordinary hesitations, a wrong turn and recoverable mistakes on
// the way to the ending. Never edit the controller's state or save slot.
const assert=require('node:assert/strict');
module.exports=function rehearsal(story,byId){
 const seen=new Set(),log={};
 const round=x=>+x.toFixed(2);
 const snap=(k,v)=>{if(!seen.has(k)){seen.add(k);log[k]=v}};
 function row(q,input){
   if(q.time<3.2){
     assert.equal(q.distance,0);
     return {row:false,pick:false,bail:false,side:0}
   }
   snap('boatStill',round(q.time));
   if(q.guard===1&&q.turn){
     snap('wrongSide',q.turn);
     return {...input,side:Math.sign(q.turn)}
   }
   if(q.rolling&&q.reach>.63&&!seen.has('dropTooth')){
     snap('dropTooth',round(q.reach));return {...input,pick:false,row:false}
   }
   if(seen.has('dropTooth')&&q.rolling)snap('reachReset',q.reach);
   if(q.tooth===1)snap('retrieved',true);
   if(q.emptied)snap('bailed',true);
   return input
 }
 function keys(m,buttons){
   const {phase:a,age:t}=m;
   if(m.kind==='musket'&&a==='reach'){
     if(m.grasp>.42&&!seen.has('grip'))snap('grip',round(m.grasp));
     if(seen.has('grip')&&!seen.has('lowered')){
       if(m.grasp>0)return [];
       snap('lowered',round(m.grasp))
     }
   }
   if(m.kind==='porcelain'){
     if(a==='find'&&!m.part&&t<2.36)return ['KeyD'];
     if(a==='find'&&!m.part)snap('turnedBackAt',round(m.x));
     if(a==='knees'&&m.progress>.44&&!seen.has('paused')){
       const press=story.actions.press;
       press('Escape',true);press('Escape',false);
       assert.equal(story.mode,'pause');
       for(let j=0;j<30;j++)story.advance(.04);
       assert.equal(story.status().moment.progress,m.progress);
       story.actions.resume();assert.equal(story.mode,'play');
       snap('paused',round(m.progress));
       // A pause releases the held action. Lift before making fresh contact.
       return []
     }
     if(a==='breathe'&&m.breath===2)snap('recognised',m.acted);
     if(a==='home'&&t<1.4)return ['KeyS'];
     if(a==='home')snap('withoutElbow',m.progress)
   }
   if(m.kind==='token'&&a==='weigh'){
     if(t<10.24){assert.equal(m.toss,0);return []}
     snap('heldToken',round(t));return ['KeyD']
   }
   if(m.kind==='unclench'&&a==='hundred'){
     if(m.count>=28&&!seen.has('interruptedAt')){snap('interruptedAt',m.count);return []}
     if(seen.has('interruptedAt')){
       if(m.count<46)return [];
       snap('continuedAt',m.count)
     }
   }
   if(m.kind==='unclench'&&a==='rise')snap('finishedAt',m.count);
   if(m.kind==='yes'&&a==='question'){
     if(t<6){assert.ok(!m.voice);return []}
     snap('answerAfter',round(t));return ['Digit3']
   }
   if(m.kind==='latch'&&m.silent){
     const ui=byId('storyUI');
     assert.equal(ui.dataset.quiet,'1');
     for(const id of ['stVerse','stGesture'])assert.equal(byId(id).textContent,'');
     assert.equal(m.keys.length,0);
     if(a==='guide'&&t<4.6){assert.equal(m.z,-10.4);return []}
     if(a==='guide')snap('stoodFor',round(t));
     if(a==='bolt'){
       if(t<2.3){assert.equal(m.bolt,0);return ['KeyE']}
       if(t<3.2){assert.equal(m.bolt,0);return []}
       snap('releasedFor',round(m.free))
     }
     if(a==='listen')snap('bolted',m.bolt)
   }
   return buttons
 }
 function finish(){
   assert(log.grip>.4&&log.lowered===0);
   assert(log.boatStill>=3.2&&log.wrongSide&&log.dropTooth&&log.retrieved&&log.bailed);
   assert.equal(log.reachReset,0);
   assert(log.turnedBackAt>.9&&log.paused&&log.recognised>0);
   assert.equal(log.withoutElbow,0);
   assert(log.heldToken>=10&&log.interruptedAt>=28&&log.answerAfter>=6);
   assert(log.continuedAt>log.interruptedAt);assert.equal(log.finishedAt,100);
   assert(log.stoodFor>=4.6&&log.releasedFor>=.8&&log.bolted===1);
   console.log('关键章中断与恢复',log);
   return log
 }
 return {keys,row,finish}
};
