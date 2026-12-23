'use strict';
// Replay fast inputs between two rendered frames. Use the same .044 s
// step limit as the garden. A new shot needs a new press, and only a
// completed reload can spend a cartridge. Check both sides of the chime.
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 const {state,pad,start,reset,play,look,press,tap,find,begin,leave}=require('./teapilot.cjs')(engine,api);
 const title=pad?'触屏':'键鼠';
 function advance(t){
   const n=Math.ceil(t/.044);
   for(let i=0;i<n;i++)engine.story.advance(t/n);
   const f=state();if(pad)pad.context(f);
   return f
 }
 function fresh(standing){
   const a=standing?start():begin('bridge');
   assert.deepEqual([a.shotCount,a.stock,a.ammo,a.weapon],[0,standing?10:18,1,'rifle']);
   assert.equal(!state().ride,standing);
   tap('Fire');play(1.3);assert.equal(state().shotCount,1);
   tap('KeyR');play(.48);assert(state().reload>.9)
 }
 const swap=()=>tap(pad?'SwapGun':state().weapon==='rifle'?'Digit2':'Digit1');
 const rows=[];
 for(const standing of [false,true]){
   for(const [name,dt,gap] of [
      ['same',.016,0],['mouse',.032,.039],['touch',.051,.065],
      ['slow',.11,0],['wait',.102,.12],['late',.113,.216],['after',.121,.278],
      ['cancel',.053,.043],['quit',.04,.1],['empty',.04,0],
      ['snap',.04,0],['late-chime',.04,.02],['chime',.04,.10],['early',.04,.35],
      ['loose',.04,.05],['pause',.04,.05],['other',.04,.05],
      ['snapaway',.04,.112],['shake',.04,.112],['lower',.04,.112],['double',.042,.122],
      ['over',.04,.16],['heavy',.191,.14],['dodge',.04,.09],['shoulder',.04,.11],
      // Waiting to leave after a shot saves a quick-ride inventory.
      // The last test deliberately puts the pistol away still loaded.
      ['still',.04,.01]]){
     if(!standing&&!['same','mouse','touch','slow','wait','late','after','still','late-chime','heavy'].includes(name))continue;
     fresh(standing);
     const b=state(),end=['late-chime','chime','early','loose','pause','other','snapaway','shake',
       'lower','double','over','heavy','dodge','shoulder'].includes(name);
     if(end){
       for(let i=0;i<180&&state().reload>gap+.024;i++)advance(Math.min(.073,(state().reload-gap)/1.15));
       assert(state().reload>0&&state().reload<gap+.025)
     }else if(name==='empty'){
       tap('KeyR');assert(!state().reload)
     }else{
       if(name==='snap')press('Fire',true);
       swap();assert.equal(state().weapon,'pistol');assert.equal(state().ammo,1);
       advance(gap)
     }
     const aim=['lower','shoulder'].includes(name);
     if(aim)press('Aim',true);
     const c=state();
     if(name==='snap')press('Fire',false);
     else if(name!=='still')tap('Fire');
     if(end)assert.equal(state().pendingFire,gap<=.15,name+' 输入时机');
     if(name==='lower')press('Aim',false);
     if(name==='dodge')tap('KeyZ');
     if(name==='snapaway'){look(113,10);look(-113,-10)}
     if(name==='shake')look(3,2);
     if(name==='double')tap('Fire');
     if(name==='quit'||name==='pause'){
       tap('Escape');assert.equal(state().mode,'pause');play(.41);engine.story.actions.resume()
     }else if(name==='cancel'||name==='other')swap();
     else if(name==='loose')tap('KeyR');
     let age=null;
     for(let i=0;i<1.1/dt;i++){
       const q=advance(dt);
       if(q.pendingFire){
          assert(q.reload>0&&q.ammo===0);
          assert.match(find('stTrack').textContent,/待发/)
       }
       if(q.shotCount>1&&age==null)age=+(q.elapsed-c.elapsed).toFixed(3)
     }
     const q=state();
     const fired=['same','mouse','touch','slow','wait','late','after',
        'late-chime','chime','shake','double','heavy','shoulder'].includes(name);
     assert.equal(q.shotCount-1,+fired,title+' '+name+' 开枪次数');
     assert(!q.pendingFire,name+' 没有留下未扣的扳机');
     const seated=end&&!['loose','other'].includes(name);
     assert.equal(q.stock,b.stock-Number(seated),name+' 弹袋');
     if(seated)assert.equal(q.ammo,Number(!fired),name+' 膛内');
     if(fired)assert(age<=(end?gap:.23)+dt+.001);
     if(aim)press('Aim',false);
     rows.push({standing,name,dt,gap,activity:c.loadStep,remaining:+c.reload.toFixed(4),
       shots:q.shotCount-1,age,stock:q.stock,ammo:q.ammo,weapon:q.weapon,reload:+q.reload.toFixed(3),hp:q.p.hp});
     if(process.env.TRACE)console.log(JSON.stringify(rows.at(-1)));
     if(!standing)leave();else{reset();engine.story.actions.quit()}
   }
 }
 console.log(title,'进场',rows.length,'次',rows.filter(q=>q.shots).map(q=>q.name).join(' '))
}
