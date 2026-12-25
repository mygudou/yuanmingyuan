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
   // Move from a menu, then make a fine adjustment and a deliberate turn.
   const {mousePacket:move,mouseOutside:outside}=keys;
   function checkMouse(dx,dy,buttons,expect){
     const a=story.status();
     move(dx,dy,buttons);
     const b=story.status();
     const err=Math.hypot(b.yaw-a.yaw-(expect?dx*.00255:0),b.pitch-a.pitch-(expect?dy*.00226:0));
     assert(err<.000001,JSON.stringify([dx,dy,buttons,expect,err]))
   }
   checkMouse(529,-139,0,false);
   checkMouse(19,-8,0,true);checkMouse(-19,8,0,true);
   checkMouse(-100,60,0,true);checkMouse(100,-60,0,true);
   outside();checkMouse(-16,-5,0,true);checkMouse(16,5,0,true);
   outside();checkMouse(-112,46,0,false);checkMouse(112,-46,0,true);checkMouse(-112,46,0,true);
   outside();checkMouse(90,35,2,true);checkMouse(-90,-35,2,true);
   outside();checkMouse(90,-30,1,true);checkMouse(-90,30,1,true);
   if(!process.env.TOUCH){
     const tip=document.getElementById('stMouseRoom');
     for(const alt of ['AltLeft','AltRight']){
        const a=story.status();
        press(alt,true);assert(!tip.hidden);assert.match(tip.textContent,/松开/);
        checkMouse(115,19,0,false);checkMouse(-48,-122,2,false);
        tap('Fire');press(alt,false);assert(tip.hidden);
        const b=step();
        assert.equal(a.shotCount,b.shotCount);assert.equal(a.ammo,b.ammo);
        checkMouse(38,-13,0,true);checkMouse(-38,13,0,true)
     }
     console.log('移回鼠标',gun,'左右 Alt、拖动、收手、没有走火')
   }
   console.log('回到画面、跟手、窗口边缘、两键拖动',gun,'通过');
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
   assert(shot.follow);
   assert.match(read('Track'),gun==='Digit1'?/短铳补射/:/长枪补射/);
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
 console.log('15 米靶，鼠标不动，举枪全程最大偏移',results,'两枪十环、空膛补装、装填不走火、落空反馈通过');
 if(!process.env.TOUCH)return;
 const el=k=>document.getElementById('st'+k);
 function point(name,id,b,x=249,y=606){
    keys.touchButton(el(name),id,b,x,y)
 }
 story.actions.practise();step(22);
 assert(el('LeftFire').hidden);
 point('Aim',21,'down');const start=step(34);
 console.log('练靶换手',start.ads,el('Auto').hidden,el('LeftFire').hidden,el('Aim').dataset.finger,document.getElementById('storyUI').classList.contains('touch'));
 assert(start.ads>.97&&!el('LeftFire').hidden);
 point('Aim',21,'move',251,608);
 point('Aim',22,'move',144,624);
 const still=step();
 assert.deepEqual([still.yaw,still.pitch],[start.yaw,start.pitch]);
 point('Aim',21,'move',313,614);
 const pan=step();
 assert(pan.yaw-start.yaw>.09&&pan.pitch-start.pitch>.007);
 point('Aim',21,'move',249,606);
 const back=step();
 assert(Math.abs(back.yaw-start.yaw)<.001);
 point('Aim',21,'cancel');point('Aim',21,'move',110,432);
 const off=step(27);
 assert(!off.practice.shots&&off.ads<.05&&el('LeftFire').hidden);
 assert.equal(off.yaw,back.yaw);
 point('LeftFire',23,'down');point('LeftFire',23,'up');
 assert.equal(step().practice.shots,0);
 point('Aim',24,'down');step(35);
 point('LeftFire',25,'down');point('Shoot',26,'down');point('Shoot',26,'up');
 const one=step(8);
 assert.equal(one.practice.shots,1);
 point('Aim',24,'up');step(3);point('LeftFire',25,'up');
 assert(el('LeftFire').hidden);
 assert.equal(step(22).practice.shots,1);
 assert.equal(el('LeftFire').dataset.finger,undefined);
 tap('Escape');story.actions.quit();
 console.log('瞄准键上滑动、忽略指颤、取消、幽灵点击、双键只打一枪，松手顺序互换通过')
};
