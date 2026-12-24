'use strict';
// Start at the courtyard. Rescue the other horse, come back to the
// bridge, take the north bank and play into the next chapter.
const assert=require('node:assert/strict');
module.exports=function willow(engine,api,quay=null){
 function help({tap,press,play,walk,state,note,select,mounted}){
   tap('KeyX');play(2.6);assert(state().ride);
   play(9,s=>s.paddock?.heard);assert(state().paddock.heard);
   tap('KeyU');play(.65);assert.equal(state().fork?.id,3);
   press('KeyQ',true);play(40,s=>s.paddock?.near);press('KeyQ',false);play(.25);
   note('拔销');assert(state().paddock.near);tap('KeyU');play(2);
   assert(state().kit.firstRide.helped);
   select(718,1156,'东石桥');walk(q=>!q.chart);note('绕回桥北');
   if(!mounted){tap('KeyX');play(2.6);assert(!state().ride)}
 }
 const quiet=!!quay&&!!process.env.NO_GROOM;
 const pilot=require('./north.cjs')(engine,api,quiet?undefined:help);
 const {play,press,look,walk,tap,note,step,pad,state,story,saved,label}=pilot;
 assert(saved().pack.north);assert.equal(!!saved().pack.firstRide?.helped,!quiet);
   note('前湖西岸');
   if(state().mode==='cleared')story.actions.next();
   if(state().mode==='brief')story.actions.next();
   play(4);note('下坡');
   if(state().crouch)tap('KeyC');
   walk(q=>q.combat||q.ready);
   note('发现远枪');
   const prior=state(),cam=engine.cam;
   assert.equal(prior.id,18);assert.equal(prior.ammo,1);
   press('Aim',true);
   for(let i=0;i<17;i++){
     const e=story.encounter().soldiers.find(o=>o.hp&&o.seen);
     assert(e,'看不见远枪');
     const pt=cam.position.clone().set(e.x,e.y+(e.chest||1.18),e.z);
     const screen=pt.project(cam),k=Math.tan(cam.fov*Math.PI/360);
     const dx=Math.atan(screen.x*k*cam.aspect),dy=Math.atan(.1*k)-Math.atan(screen.y*k);
     const q=1-state().ads*.63;
     look(dx/(q*.00255),dy/(q*.00226));step();
     if(state().target&&state().ads>.92&&i>=5)break
   }
   assert(state().target);
   tap('Fire');const hit=step();press('Aim',false);play(.22);
   note('中枪');assert.equal(hit.shotHits,prior.shotHits+1);assert.equal(hit.kills,prior.kills+1);
   walk(q=>q.ready||q.arrived||q.id!==18,31);note('水线');
   if(state().id===18){press('KeyE',true);play(7,q=>q.id===19||q.moment);press('KeyE',false)}play(.29);
   note('查船');assert.equal(state().id,19);
 play(15,q=>quiet?q.south?.ready&&q.p.x>=650:q.mayWhistle);play(.17);
 if(quay)return quay(pilot);
 const start=state(),by=!!process.env.WALK_BY,rifle=!!process.env.RIFLE;
 assert(start.willow.visible&&start.mayWhistle&&start.willow.d>44&&start.p.hp===100);
 assert.match(label(),/吹声哨/);
 assert.equal(start.id,19);
 const old=saved();
 const log=what=>{
    const q=state(),a=q.willow;
    console.log(what,q.elapsed.toFixed(3),'米',a.d.toFixed(2),a.beat,a.kept,a.greeted,'命中、实弹、余弹',q.shotHits,q.shotCount,q.stock)
 };
 if(!by){
   if(rifle){
      tap('KeyR');play(.41);assert(state().reload>0&&!state().mayWhistle);
      play(9,q=>q.ammo===1&&!q.reload);assert.equal(state().ammo,1);play(.32)
   }
   function answer(){
      assert(state().mayWhistle);tap('KeyY');play(.21);
      assert.equal(state().willow.beat,1);
      play(1.51,q=>q.willow.beat===2);log('第一声');
      assert.equal(state().willow.beat,2);assert(state().willow.mouth>.85);
      assert.deepEqual(old,saved());assert(!state().kit.willow);
   }
   answer();
   if(rifle){
      const shots=state().shotCount;
      press('Fire',true);play(.164);press('Fire',false);play(.62);log('鸣枪打断');
      const q=state();assert(!q.willow.beat&&q.willow.flinch>.91&&q.shotCount===shots+1);
      assert(!q.kit.willow);assert.deepEqual(old,saved());
      play(8,q=>q.mayWhistle);answer()
   }
   tap('Escape');assert.equal(state().mode,'pause');
   const froze=state().elapsed;play(2.5);
   assert.equal(state().elapsed,froze);assert.equal(state().willow.beat,2);
   assert.deepEqual(old,saved());
   story.actions.resume();play(1.2);log('第二声');
   assert.equal(state().kit.willow,'call');assert(state().willow.wrist>.85);
   old.pack.willow='call';assert.deepEqual(saved(),old);
   // A reload must not play the whistles again. The groom is still there.
   tap('Escape');story.actions.quit();story.actions.continue();story.actions.next();
   play(13,q=>q.willow?.visible);play(.46);
   assert(state().willow.visible&&!state().willow.beat&&!state().willow.greeted&&!state().mayWhistle);
   assert.equal(state().kit.willow,'call');assert.equal(state().stock,start.stock);
   assert.equal(state().shotCount,start.shotCount)
 }
 walk(q=>q.willow.greeted||q.ready||q.arrived||q.id!==19);
 log('柳树下');
 assert(state().willow.greeted);
 assert.equal(state().willow.kept,by?'near':'call');
 assert(state().willow.wrist>.67);
 assert(state().byTian);
 press('Aim',true);play(.296);assert(!state().byTian);
 press('Aim',false);play(.83);assert(state().byTian);
 old.pack.willow=by?'near':'call';
 assert.deepEqual(saved(),old);
 walk(q=>q.ready||q.arrived||q.id!==19,12);
 if(state().id===19){press('KeyE',true);play(5,q=>q.id!==19);press('KeyE',false)}
 log('船票');
 assert.equal(state().id,20);
 assert(state().willow.visible&&!state().willow.listen);
 assert.equal(saved().pack.willow,old.pack.willow);
 assert.equal(state().p.hp,100);assert.equal(state().kills,1);
 tap('Escape');
 const words=story.actions.recentWords().join(' ');
 assert.match(words,by?/认出他/:/漏风/);assert.equal(words.split('九洲').length,2);
 console.log('回你两声',pad?'触屏':'键鼠',by?'听到响鼻':rifle?'重新吹哨':'问一答二',words)
}
