'use strict';
// Follow the empty-handed man from a normal shot. Keep one timeline
// through the pickup, the bandage, a pause and the east step save.
const assert=require('node:assert/strict');
module.exports=function gateVisit(id,engine,api,controls){
   const {step,press,tap,state,pad,play,look,dt,find}=controls,{story}=engine;
   const f=n=>+n.toFixed(3),gap=(p,x,z)=>Math.hypot(x-p.x,z-p.z);
   const save=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo'))?.slot;
   const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
   const dx=(s,x,z)=>wrap(Math.atan2(x-s.p.x,s.p.z-z)-s.yaw);
   const turn=(s,x,z)=>look(Math.max(-119,Math.min(119,dx(s,x,z)/.00255)),0);
   const move=on=>{if(pad)pad.steer(0,on?-1:0);else press('KeyW',on)};
   const tag=pad?'触屏':'键鼠';
   const stage=name=>{
      const s=state(),e=story.encounter().soldiers.find(r=>r.id===id);
      console.log(name,tag,s.id,s.mode,f(s.elapsed),s.p.hp,f(s.p.x),f(s.p.z),s.combat,s.cleared,
        e&&[e.visible,f(e.x),f(e.z),e.activity,e.toWatchman?.at],s.keeper&&[
          s.keeper.id,s.keeper.seen,s.keeper.nearby,s.keeper.work,s.watchman],find('stPrompt').textContent)
   };
   const gun=state();
   let heard=false,walked=0,peak=0,still=0,through=false,joint=0,last,steps=0,tally=0;
   function follow(){
      const s=state(),man=story.encounter().soldiers.filter(e=>e.id===id&&e.visible);
      assert(man.length+(s.keeper?.visible?1:0)<=1,'一张脸有两份');
      assert.equal(s.mode,'play');assert.equal(s.kills,0);
      const e=man[0];
      if(e){
         assert(e.disarmed&&!e.hp&&!e.aiming);
         if(e.toWatchman?.heard)heard=true;
         if(e.toWatchman?.at)through=true;
         if(last){
            const d=gap(last,e.x,e.z);
            assert(d<=3*dt+.001,'没有移到另一块石板');
            if(d>.0001){
               walked+=d;steps++;
               const delta=wrap(Math.atan2(e.x-last.x,e.z-last.z)-e.dir);
               peak=Math.max(Math.abs(delta),peak)
            }else still++
         }
         last=e
      }else if(s.keeper?.visible&&!joint){
         assert(last);joint=gap(last,...s.keeper.helper)+1e-8;
         assert(joint<.11&&id===s.keeper.id,'脚还在同一块石板上');
      }
      if(tally++%Math.floor(2/dt)===0)stage('跟过去')
   }
   follow();
   if(!gun.crouch)tap('KeyC');
   if(!gun.smoke)tap('KeyG');
   for(let i=0;i*dt<25;i++){
      const s=state();
      if(s.keeper&&s.cleared)break;
      step();follow()
   }
   stage('石板');
   console.log(tag,'路上',steps,f(walked),'最大偏角',f(peak),'停步',still,'接手',f(joint));
   assert(heard&&through&&joint>0&&walked>6&&peak<.203);
   assert(state().keeper&&state().cleared);
   if(state().crouch)tap('KeyC');play(.36);
   function go(x,z,until,limit){
      for(let n=0;n*dt<limit;n++){
         const s=state();
         if(until(s))break;
         turn(s,x,z);move(Math.abs(dx(s,x,z))<.26);
         step();if(state().id===0)follow()
      }
      move(false);play(.24);
      if(!until(state()))stage('过不去');
      assert(until(state()),[x,z].join(','))
   }
   const [x,z]=state().keeper.helper;
   go(672.72,1181.89,s=>gap(s.p,672.72,1181.89)<.64,9);
   go(x,z,s=>gap(s.p,x,z)<2.98,9);
   play(7,s=>s.keeper?.nearby);
   stage('停脚');
   assert(state().keeper.nearby&&state().keeper.seen);
   assert.equal(id,state().keeper.id);
   tap('KeyU');play(.49);assert.equal(state().keeper.work,'hands');
   tap('Escape');assert.equal(story.mode,'pause');const hold=state().keeper;
   play(.49);assert.deepEqual(state().keeper,hold);story.actions.resume();play(.28);
   press('Aim',true);play(.39);press('Aim',false);play(.69);
   assert(!state().watchman&&!state().keeper.work);
   tap('KeyU');play(4.39);stage('帮忙');
   assert.equal(state().watchman,'hands');
   assert(!save()?.pack?.watchman&&!save()?.pack?.salute,'本次放下的枪没有提前写回旧路标');
   assert.equal(state().stock,gun.stock);assert.equal(state().ammo,gun.ammo);
   assert(!story.encounter().drops.length);assert.equal(state().shotCount,1);
   if(process.env.IRON==='undo'){
      tap('Escape');story.actions.quit();story.actions.continue();story.actions.next();play(.24);
      const q=state();
      assert(!q.watchman&&!q.keeper&&!q.kit.disarmed);
      console.log('PASS 退出前院回到旧路标，不会提前认识冯六的帮手');return
   }
   for(let n=0;n*dt<22&&!state().index;n++){
      const s=state(),d=s.speaker||{x:s.route[0][0],z:s.route[0][1]};
      if(!s.ready&&!s.arrived)turn(s,d.x,d.z);
      move(!s.ready&&!s.arrived&&Math.abs(dx(s,d.x,d.z))<.39);
      press('KeyE',s.ready&&!s.arrived);step()
   }
   move(false);press('KeyE',false);
   stage('东阶');
   assert.equal(state().index,1);
   const key=s=>[s.index,s.kit.improved,s.stock,s.kit.salvaged,s.shotCount,s.kills,s.kit.disarmed,s.watchman,s.keeper?.id];
   assert.equal(save().pack.watchman,'hands');
   const before=key(state());
   tap('Escape');story.actions.quit();story.actions.continue();story.actions.next();play(.24);
   stage('重读');assert.deepEqual(key(state()),before);
   assert.equal(story.encounter().drops.length,0);
   console.log('PASS',tag,'从第一声枪响跟到灯下，弯腰按布、打断、重来、东阶读档',JSON.stringify(before))
};
