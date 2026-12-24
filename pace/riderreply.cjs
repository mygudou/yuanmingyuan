'use strict';
const assert=require('node:assert/strict');
module.exports=function reply(engine,api){
 const {story}=engine,{start,step,play,state,press,tap,find,pad,dt,look}=require('./roam.cjs').pilot(engine,api);
 const squad=()=>story.encounter().soldiers.filter(e=>e.visible);
 const carrier=()=>squad().find(e=>e.halt?.giving);
 const prompt=()=>find('stPrompt').textContent,answer=()=>tap(pad?'KeyE':'KeyU');
 const forward=on=>{if(pad)pad.steer(0,on?-1:0);else{press('KeyW',on);press('ShiftLeft',on)}};
 const tag=pad?'触屏':'键鼠',fmt=x=>+x.toFixed(3);
 const report=()=>[fmt(state().p.z),state().p.hp,fmt(state().p.speed),fmt(state().hold),
   squad().map(e=>e.id+e.activity+(e.seen?'+':'-')).join('/'),prompt()];
 for(const kind of (process.env.HANDS||'still,moving,aim,shoot,away').split(',')){
   start();forward(true);play(26,s=>s.p.z<1207&&/回应/.test(prompt())||s.p.z<1196);
   const moving=kind==='moving';
   if(!moving){forward(false);play(.18)}
   const man=carrier();
   console.log(tag,kind,'抬手',man?.id,...report());
   assert(man&&man.halt.giving&&man.seen);assert.match(prompt(),/回应/);
   if(kind==='away'){
      for(let i=0;i<11;i++){look(97,0);step()}
      console.log('转开',...report());assert.doesNotMatch(prompt(),/回应/);
      if(!pad)answer();
      play(.75);assert(!carrier()?.halt.answered);continue
   }
   answer();step();console.log('答话',...report());assert(carrier()?.halt.answered);
   assert(carrier().halt.elapsed<0&&!state().crouch);
   if(kind==='shoot'||kind==='aim'){
      const key=kind==='shoot'?'Fire':'Aim';
      press(key,true);play(.6);press(key,false);
      console.log('收手',key,...report());
      assert(!squad().some(e=>e.halt));assert.equal(state().shotCount,Number(key==='Fire'));
      continue
   }
   play(1.37,()=>carrier()?.halt.elapsed>=0);
   console.log('低枪',...report());
   assert.equal(carrier()?.id,man.id);assert(carrier().halt.elapsed>=0&&!state().combat);
   assert.match(prompt(),/放低/);assert(!state().crouch);
   forward(true);
   for(let i=0;i*dt<14&&!state().cleared;i++){
     step();if(i%Math.round(1/dt)===0)console.log('经过',...report())
   }
   forward(false);
   const s=state();console.log('到伤兵跟前',...report(),s.fallen,s.cleared);
   assert(s.fallen&&s.cleared&&s.hold<15.98&&s.hold>0);assert.equal(s.shotCount,0);
   assert.equal(s.p.hp,100);assert(!s.crouch);
 }
 console.log(tag,'举空手，原地、走近、转身与拔枪');
};
