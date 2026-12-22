'use strict';
// Verify the tutorial is still playable with single-shot weapons. Observe
// real target meshes and use keyboard, mouse and blur/visibility listeners.
const assert=require('node:assert/strict');
module.exports=function range(engine,{document,localStorage}){
 const {story,cam,scene,inputDevice:keys}=engine,{press,look}=keys;
 const slot='threeGardens.rider.1860.solo',before=localStorage.getItem(slot);
 const step=()=>{story.advance(.04);return story.status()};
 const tap=code=>{press(code,true);press(code,false)};
 document.getElementById('stDrill').click();
 let s=step();
 assert.ok(s.practice);assert.equal(s.mode,'play');
 const ui=name=>document.getElementById('st'+name);
 assert(!ui('RangeScore').hidden&&!ui('RangeLeft').hidden);
 const racks=scene.getObjectByName('大宫门 · 演武场');
 assert.equal(racks.children.length,3);
 for(const blur of [true,false]){
   press('Aim',true);press('KeyF',true);
   for(let i=0;i<8;i++)s=step();
   assert.ok(s.ads>.9);keys.pause(blur);
   for(let i=0;i<16;i++)s=step();
   assert.ok(s.ads<.01);assert.equal(s.practice.shots,0)
 }
 let reloads=0,prev=0;
 for(let i=0;i<6400&&s.mode==='play';i++){
   const t=s.practice;
   if(t.total<15){
     if(!s.ammo&&!s.reload){tap('KeyR');reloads++}
     if(t.total<3*(t.stage+1)){
       const centre=racks.children[t.total%3].position.clone();
       centre.y+=1.574;
       const offset=centre.project(cam),fov=Math.tan(cam.fov*Math.PI/360);
       const dx=Math.atan(offset.x*fov*cam.aspect),dy=Math.atan(.10*fov)-Math.atan(offset.y*fov);
       const zoom=1-.63*s.ads;
       look(dx*.9/(zoom*.00255),dy*.9/(zoom*.00226));
       press('Aim',true);press('KeyF',true);
       if(s.ammo&&!s.reload&&s.ads>.99&&s.target&&Math.abs(dx)+Math.abs(dy)<.015){
         tap('Fire')
       }
     }
   }
   s=step();
   if(s.practice.shots!==prev){
     assert.equal(s.practice.total,++prev,'靶位 '+prev);
     assert.ok(!s.practice.used);
     assert.equal(+ui('Rings').textContent,s.practice.score);
     assert.equal(+ui('Targets').textContent,15-s.practice.total)
   }
 }
 keys.release();
 const r=s.practice;
 assert.equal(s.mode,'score',JSON.stringify(r));
 assert.equal(r.total,15);assert.equal(r.shots,15);assert.equal(reloads,14);
 assert.ok(r.score>=75&&r.record===r.score);
 assert.equal(Number(localStorage.getItem('threeGardens.rider.practice.1')),r.record);
 tap('Enter');s=step();assert.equal(s.mode,'play');assert.equal(s.practice.total,0);
 assert.equal(s.practice.record,r.record);
 tap('Escape');assert.equal(story.mode,'pause');
 document.getElementById('stQuit').click();
 assert.equal(story.mode,'intro');
 assert(ui('RangeScore').hidden&&ui('RangeLeft').hidden);
 assert.equal(localStorage.getItem(slot),before);
 console.log('演武场按键及鼠标验证',r,'装填',reloads,'次。切出、切回、计分、重开与战役进度隔离通过',keys.stats())
};
