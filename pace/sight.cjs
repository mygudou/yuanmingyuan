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
     for(const shift of ['ShiftLeft','ShiftRight']){
        press(shift,true);
        // A fast movement can skip the entire strip at the edge.
        outside(0);assert(!tip.hidden);assert.match(tip.textContent,/到边/);
        press('AltLeft',true);assert.match(tip.textContent,/松开/);
        tap('Fire');press('AltLeft',false);assert(tip.hidden);
        checkMouse(113,-24,2,false);checkMouse(14,-9,2,true);checkMouse(-14,9,2,true);
        press('AltRight',true);checkMouse(-87,13,2,false);press('AltRight',false);
        checkMouse(98,12,2,true);checkMouse(-98,-12,2,true);
        // A normal drag, without a lift, still works across the border.
        outside(0);checkMouse(-98,12,2,true);checkMouse(98,-12,2,true);
        press(shift,false);
        const before=story.status(),q=step();
        assert.equal(q.shotCount,before.shotCount);assert.equal(q.ammo,before.ammo)
     }
     console.log('移回鼠标',gun,'左右 Alt、奔跑、先松手、拖动、没有走火')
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
 assert(one.follow&&one.fps&&one.weapon==='rifle');
 let far=0;
 for(const direction of [-1,1]){
   for(const cuts of [1,2,7,16]){
     const origin=story.status(),sign=direction;
     point('Touch',27,'down',187,335);
     point('Touch',27,'move',187+28*sign,338);
     const near=story.status(),unit=1-origin.ads*.63;
     assert(Math.abs(near.yaw-origin.yaw-28*sign*.004*unit)<.00002);
     for(let i=1;i<=cuts;i++)point('Touch',27,'move',187+(28+128*i/cuts)*sign,338+i*6/cuts);
     const tip=story.status(),turn=sign*(tip.yaw-origin.yaw);
     assert(Math.abs(tip.pitch-origin.pitch-9*.003*unit)<.00002);
     assert(Math.abs(turn-(far||turn))<.00001);
     assert(Math.abs(turn-156*.004*unit)<.0001,turn);
     far=turn;
     // Correct from the far side while the first finger is still down.
     // These reversals used to be amplified enough to skip a whole coat.
     for(const shift of [-2,-9,-41,-57,-21,-2,0]){
        point('Touch',27,'move',187+(156+shift)*sign,344);
        const q=story.status();
        assert(Math.abs(q.yaw-tip.yaw-shift*sign*.004*unit)<.00002);
        assert(Math.abs(q.pitch-tip.pitch)<.00002)
     }
     point('Touch',27,'move',187,335);point('Touch',27,'up',187,335);
     assert(Math.abs(story.status().yaw-origin.yaw)<1e-5);
     assert(Math.abs(story.status().pitch-origin.pitch)<1e-5)
   }
 }
 console.log('补射划 156',far*180/Math.PI,'度。左右、细调、上下、原路回手与 4 种采样都通过');
 // The right thumb never leaves Aim. Check the last few pixels can
 // be used for corrections while the left hand stays on the trigger.
 if(cam.aspect<.55){
    const a=story.status(),stepAngle=.004*(1-a.ads*.63);
    let last=0;
    const trail=[];
    for(let x=250;x<=388;x++){
       point('Aim',24,'move',x,606);
       const q=story.status(),gap=q.yaw-a.yaw;
       if(x<254)assert.equal(gap,0,'忽略起手的细颤');
       else assert(gap>last&&gap-last<=stepAngle*5.01,[x,gap,last,stepAngle]);
       if(x===360)assert(gap>.52&&gap<.55,gap);
       if(x>342&&x<=368||x>386)assert(Math.abs(gap-last-stepAngle)<1e-6);
       trail[x]=gap;
       assert.equal(q.pitch,a.pitch);
       last=gap
    }
    assert(last>.65&&last<.67);
    for(const x of [360,352,363,345,377,386,382,342,359]){
       point('Aim',24,'move',x,606);
       assert(Math.abs(story.status().yaw-a.yaw-trail[x])<1e-6)
    }
    point('Aim',24,'move',249,606);
    assert(Math.abs(story.status().yaw-a.yaw)<1e-6);
    assert.equal(story.status().practice.shots,1);
    console.log('从瞄准键往右',last*180/Math.PI,'度，落点前后 26 像素可单步微调，无跳变或走火');
    point('Aim',24,'move',388,606);
    const stay=story.status();
    assert.equal(step(14).yaw,stay.yaw,'没有松开左手时不能继续转向');
    point('LeftFire',25,'up');
    const t=step(2);
    assert.equal(t.yaw,stay.yaw,'只划过边缘时不能继续转向');
    const continued=step(11);
    assert(continued.yaw-stay.yaw>.04&&continued.yaw-stay.yaw<.25,continued.yaw-stay.yaw);
    point('Aim',24,'move',386,606);
    const stopped=story.status();
    assert(Math.abs(continued.yaw-stopped.yaw-2*stepAngle)<1e-6);
    assert.equal(step(18).yaw,stopped.yaw,'回手两像素就停，等多久也不再转');
    point('Aim',24,'move',373,606);
    assert(Math.abs(continued.yaw-story.status().yaw-15*stepAngle)<1e-6);
    point('Aim',24,'move',383,606);
    const stop=story.status();
    assert.equal(step(12).yaw,stop.yaw,'回手即停');
    assert.equal(stop.practice.shots,1);
    point('Aim',24,'move',3,606);
    const left=story.status();
    assert(step(13).yaw<left.yaw-.04);
    point('Aim',24,'cancel');
    const release=story.status();
    assert.equal(step(8).yaw,release.yaw);
    console.log('压住屏边、移回、反向、松手，枪口只跟拇指走，仍只打一发')
 }
 point('Aim',24,'up');step(3);point('LeftFire',25,'up');
 assert(el('LeftFire').hidden);
 assert.equal(step(22).practice.shots,1);
 assert.equal(el('LeftFire').dataset.finger,undefined);
 if(cam.aspect<.55){
    tap('Escape');assert.equal(story.status().mode,'pause');
    story.actions.practise();step(22);
    const x0=256.5;
    point('Aim',41,'down',x0);step(55);
    point('LeftFire',42,'down');step(4);point('LeftFire',42,'up');
    const ready=step(9);
    assert(ready.follow&&ready.ads>.99,JSON.stringify([ready.mode,ready.weapon,ready.ads,ready.follow,ready.practice.shots]));
    const unit=.004*(1-ready.ads*.63);
    const move=x=>{point('Aim',41,'move',x);return story.status().yaw};
    // Two measured misses. On the first, a correction across 19 px
    // of glass used to send the muzzle past both sides of the coat.
    for(const [x,retreat] of [[379,37],[388,70],[360,32],[111,46]]){
       const sign=Math.sign(x-x0),initial=story.status().yaw;
       move(x0+sign*64);const peak=move(x);
       step();
       for(const back of [retreat,4,15,27,2,retreat]){
          const error=peak-move(x-sign*back)-sign*unit*back;
          assert(Math.abs(error)<.00003,['回手',x,back,error])
       }
       assert(Math.abs(move(x0)-initial)<.00003,'拖回按下位置');
       assert.equal(story.status().practice.shots,1)
    }
    const restore=story.status().yaw;
    for(const cuts of [1,2,6,15]){
       for(let i=1;i<=cuts;i++)move(x0+(388-x0)*i/cuts);
       const tip=step();
       assert(tip.yaw-restore>.64);
       for(let i=1;i<=cuts;i++)move(388-70*i/cuts);
       assert(Math.abs(tip.yaw-story.status().yaw-70*unit)<.00003);
       for(let i=1;i<=cuts;i++)move(318-(318-x0)*i/cuts);
       assert(Math.abs(story.status().yaw-restore)<.00003)
    }
    point('Aim',41,'cancel');step(5);
    assert.equal(story.status().practice.shots,1);
    console.log('收手 2 到 70 像素，左右往返、4 种采样，枪口回正')
 }
 tap('Escape');story.actions.quit();
 console.log('瞄准键上滑动、忽略指颤、取消、幽灵点击、双键只打一枪，松手顺序互换通过')
};
