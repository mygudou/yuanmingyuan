'use strict';
// Only events sent through the real keyboard hook. Read the same racks
// the player sees and move the reticle with physical arrow-key presses.
const assert=require('node:assert/strict');
module.exports=function keyboard(engine,api){
 const {story,scene,cam,inputDevice:keys}=engine;
 const {start,play,state,step,dt,reset,find}=require('./roam.cjs').pilot(engine,api);
 const {press}=keys,tap=code=>{press(code,true);press(code,false)};
 const aim='KeyI',fire='KeyO',arrows=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
 const rounds=api.localStorage.getItem('threeGardens.rider.1860.solo');
 let moves=0;
 function correct(k,error){
    const on=arrows[k+(error>0?1:0)],off=arrows[k+(error>0?0:1)];
    press(off,false);
    if(Math.abs(error)>.032){
       press(on,true)
    }else{
       press(on,false);
       const delta=k?.00106:.00124;
       if(Math.abs(error)>delta)tap(on)
    }
    moves++
 }
 story.actions.practise();play(.7);press(aim,true);
 const first=play(.79);
 assert.ok(first.keySight&&first.ads>.97);
 const ring=scene.getObjectByName('大宫门 · 演武场');
 assert(ring);
 const offset=n=>{
    const point=ring.children[n].position.clone();
    point.y+=1.574;
    point.project(cam);
    const t=Math.tan(cam.fov*Math.PI/360);
    return [Math.atan(point.x*t*cam.aspect),Math.atan(.10*t)-Math.atan(point.y*t)]
 };
 let shells=0,time=0,report=0,s=state();
 for(let i=0;i*dt<220&&s.mode==='play';i++){
   const r=s.practice;
   if(!s.ammo&&!s.reload&&r.total<15){tap('KeyR');shells++}
   if(r.total<3*(r.stage+1)&&r.total<15){
      const [dx,dy]=offset(r.total%3);
      const dist=Math.hypot(dx,dy);
      if(process.env.TRACE&&i%25===0)console.log('转',i,r.total,s.ads,dx,dy,s.keySight,s.target,s.ammo);
      if(s.ammo&&!s.reload&&s.ads>.99&&s.target&&dist<.008){
         for(const code of arrows)press(code,false);
         tap(fire);
      }else{
         correct(0,dx);correct(2,dy)
      }
   }
   s=step();time+=dt;
   if(s.practice.shots!==report){
      report=s.practice.shots;
      console.log('键盘靶',report,s.practice.total,s.practice.score,time.toFixed(2),moves);
      assert.equal(s.practice.total,report)
   }
 }
 assert.equal(s.mode,'score',JSON.stringify(s.practice));
 assert.equal(report,15);assert.equal(shells,14);
 assert(s.practice.score>=75);
 assert.equal(api.localStorage.getItem('threeGardens.rider.1860.solo'),rounds);
 reset();story.actions.quit();
 console.log('方向键演武场',dt,'15 靶全中',s.practice.score,'分',shells,'次装填，用时',time.toFixed(2))

 // Fire from the first court with no mouse motion. At this distance,
 // clearing the muzzle still matters, even on a keyboard.
 function seek(){
    const here=state().p;
    const pick=()=>story.encounter().soldiers.filter(m=>m.hp&&m.seen&&!m.leaving&&m.visible)
       .map(m=>{
         const o=cam.position.clone().set(m.x,m.chest,m.z).project(cam),t=Math.tan(cam.fov*Math.PI/360);
         return [Math.atan(o.x*t*cam.aspect),Math.atan(.1*t)-Math.atan(o.y*t),m]
       }).sort((a,b)=>Math.abs(a[0])-Math.abs(b[0]));
    for(let n=0;n*dt<4.4;n++){
       const [mark]=pick();
       if(mark){
          const [dx,dy]=mark;
          if(state().target&&Math.hypot(dx,dy)<.014){
             for(const code of arrows)press(code,false);
             return mark[2].id
          }
          correct(0,dx);correct(2,dy)
       }
       step()
    }
    throw Error('没能用方向键瞄准 '+JSON.stringify([here,pick().map(t=>t.slice(0,2)),state().keySight]))
 }
 start();press('KeyW',true);press('ShiftLeft',true);play(17,q=>q.p.z<1199.4);
 press('KeyW',false);press('ShiftLeft',false);play(.34);
 press(aim,true);play(.74);
 const firstMan=seek();
 assert(!find('stSightKeys').hidden);tap(fire);play(.67);
 assert.equal(state().shotHits,1);assert(state().follow);
 const secondMan=seek();tap(fire);play(.65);
 const final=state();
 assert.notEqual(firstMan,secondMan);
 assert.equal(final.shotCount,2);assert.equal(final.shotHits,2);assert.equal(final.ammo,0);
 assert.equal(final.weapon,'pistol');assert.equal(final.stock,10);
 console.log('键盘宫门',dt,firstMan,secondMan,final.p.hp,final.shotCount,final.shotHits);
 reset();story.actions.quit();

 // A quick tap is exactly one notch. Holding moves smoothly, releasing I
 // while an up arrow is down cannot turn the sight key into a walk key.
 start();press(aim,true);play(.77);
 const base=state();
 const still=()=>assert(Math.hypot(state().p.x-base.p.x,state().p.z-base.p.z)<.002,'调准星时移动');
 assert(base.keySight);
 tap('ArrowUp');const notch=step();
 assert(notch.pitch<base.pitch-.0007&&notch.pitch>base.pitch-.003);
 tap('ArrowDown');step();still();
 assert(Math.abs(state().pitch-base.pitch)<1e-5);
 press('ArrowUp',true);play(.42);
 const at=state();assert(at.pitch<base.pitch-.03);still();
 press(aim,false);play(.53);
 assert(!state().keySight);still();
 press(aim,true);play(.77);still();
 const low=state();assert(Math.abs(low.pitch-at.pitch)<.001);
 press('ArrowUp',false);press(aim,false);play(.4);still();
 press('ArrowUp',true);play(.59);press('ArrowUp',false);
 assert(Math.hypot(state().p.x-base.p.x,state().p.z-base.p.z)>.2,'收枪后上键可走');
 reset();story.actions.quit();
 for(const order of [false,true]){
    start();
    press(order?aim:'Aim',true);press(order?'Aim':aim,true);
    play(.61);press(order?aim:'Aim',false);play(.6);
    assert(state().ads>.94);
    press(order?fire:'Fire',true);press(order?'Fire':fire,true);play(.25);
    press(order?fire:'Fire',false);play(.58);press(order?'Fire':fire,false);
    assert.equal(state().shotCount,1);
    assert.equal(state().ammo,0);assert(!state().reload);
    press(order?'Aim':aim,false);play(.6);
    assert(!state().keySight&&state().ads<.06);
    reset();story.actions.quit()
 }
 start();press(aim,true);play(.5);press('ArrowRight',true);play(.35);
 tap('Escape');assert.equal(state().mode,'pause');reset();
 story.actions.resume();const paused=state();play(.78);
 assert.equal(state().yaw,paused.yaw);assert(!state().keySight);
 const root=api.document.createElement('section');story.actions.options(root);
 const get=n=>n.dataset.rule==='toggle'?n:n.children.map(get).find(Boolean);
 const once=get(root);assert(once);once.click();assert(story.actions.toggle);
 tap(aim);play(.69);assert(state().keySight);const before=state().yaw;
 tap('ArrowLeft');play(.51);
 assert(Math.abs(state().yaw-before)<.005&&state().yaw<before);
 assert(!story.actions.latched.includes('ArrowLeft'));
 tap(fire);play(.7);tap(aim);play(.7);
 assert.equal(state().shotCount,1);assert(!state().keySight);
 once.click();assert(!story.actions.toggle);
 reset();story.actions.quit();
 console.log('按键与鼠标重叠、松手、防走出掩体、暂停和点按通过',dt)

};
