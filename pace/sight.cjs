// Bring the rear sight up without touching the mouse again. The driver
// lines up the loose gun once. It never follows the zoom with a correction.
'use strict';
const assert=require('node:assert/strict');
module.exports=function sight({story,cam,scene,inputDevice:keys},{document}){
 const {press,look}=keys;
 const tap=k=>{press(k,true);press(k,false)};
 const step=(n=1)=>{for(let i=0;i<n;i++)story.advance(.04);return story.status()};
 const read=id=>document.getElementById('st'+id).textContent;
 const results=[];
 for(const gun of ['Digit1','Digit2']){
   story.actions.practise();tap(gun);step(18);
   const pt=scene.getObjectByName('大宫门 · 演武场').children[1].position.clone();
   pt.y+=1.574;
   const offset=()=>{
     const q=pt.clone().project(cam),k=Math.tan(cam.fov*Math.PI/360);
     return [Math.atan(q.x*k*cam.aspect),Math.atan(.10*k)-Math.atan(q.y*k)]
   };
   // A pen or finger can be followed by a loose mouse movement before
   // the first button event changes the visible control scheme.
   const mark=story.status();
   for(let sign of [-1,1]){
      story.actions.look(17*sign,6*sign,'touch');
      look(-sign*17*.004/.00255,-sign*6*.003/.00226);
      const again=step();
      assert(Math.abs(again.yaw-mark.yaw)<1e-6&&Math.abs(again.pitch-mark.pitch)<1e-6)
   }
   const [dx,dy]=offset();
   look(dx/.00255,dy/.00226);
   const loose=step();
   assert(loose.target&&loose.ammo&&!loose.locked);
   press('Aim',true);
   if(cam.aspect<.55){
     const free=step(24);
     assert(free.ads>.99&&Math.abs(cam.fov-56)<.1);
     assert(Math.hypot(...offset())*15<.128);
     assert(free.target);
   }
   press('KeyF',true);
   let drift=0;
   for(let i=0;i<20;i++){
     const s=step();
     drift=Math.max(drift,Math.hypot(...offset())*15);
     assert.equal(s.yaw,loose.yaw);
     assert.equal(s.pitch,loose.pitch);
     assert(s.target&&!s.locked,'举枪时靶心移出准星 '+gun+' '+drift);
   }
   if(cam.aspect<.55)assert(Math.abs(cam.fov-(gun==='Digit1'?34:50))<.1);
   assert(drift<.045,'举枪偏离 '+drift);
   tap('Fire');
   const shot=step();
   assert.equal(shot.practice.red,1);
   assert.equal(shot.practice.shots,1);
   assert.match(read('Callout'),/正中靶心/);
   assert.match(read('Track'),/换/);
   keys.release();
   tap('Fire');const reload=step(2);assert(reload.reload>0);
   tap('Fire');assert(step().reload<reload.reload&&story.status().reload>0);
   const loaded=step(115);
   assert.equal(loaded.practice.shots,1);
   assert(loaded.ammo&&!loaded.reload&&!read('Callout'));
   look(0,-135);step(3);tap('Fire');const miss=step();
   assert.equal(miss.practice.shots,2);assert.equal(miss.practice.total,1);
   assert.match(read('Callout'),/未命中|掩体|被挡/);
   results.push([gun,Math.round(drift*1000)+' mm']);
   tap('Escape');story.actions.quit();
 }
 console.log('15 米靶，鼠标不动，举枪全程最大偏移',results,'两枪十环、空膛补装、装填不走火、落空反馈通过')
};
