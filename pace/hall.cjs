'use strict';
const assert=require('node:assert/strict');
// The middle sentry is just outside our arc as the first ball goes past.
// Run into his file without stopping time or changing the player's kit.
module.exports=(engine,api)=>{
 const {story,cam}=engine;
 const {start,pad,press,tap,play,state,look,step,find,reset}=require('./roam.cjs').pilot(engine,api);
 function run(held){
   if(pad)return pad.steer(0,held?-1:0);
   press('KeyW',held);press('ShiftLeft',held)
 }
 const cut=n=>Math.min(125,Math.max(-125,n));
 const nearest=()=>story.encounter().soldiers.filter(e=>e.hp&&e.visible&&!e.disarmed&&!e.leaving).sort((a,b)=>a.dist-b.dist)[0];
 function turn(e){
    const q=state(),a=Math.atan2(e.x-q.p.x,q.p.z-e.z)-q.yaw;
    const pt=cam.position.clone().set(e.x,e.chest,e.z).project(cam);
    const k=Math.tan(cam.fov*Math.PI/360);
    look(cut(Math.atan2(Math.sin(a),Math.cos(a))/.00255),cut((Math.atan(.1*k)-Math.atan(pt.y*k))/.00226))
 }
 const trace=label=>{
   const q=state(),m=nearest();
   console.log(label,q.p.z.toFixed(2),q.yaw.toFixed(2),q.pitch.toFixed(2),q.p.hp,m?.id,m?.dist.toFixed(2),q.melee,q.parry.toFixed(3),q.target,q.follow,q.drawingSecond,q.shotCount,q.shotHits,q.weapon,q.ammo,q.reload.toFixed(2),find('stTrack').textContent)
 };
 const stock=()=>find('stPrompt').textContent;
 const track=()=>find('stTrack').textContent;
 const check=()=>{const q=state();return [q.shotCount,q.shotHits,q.weapon,q.ammo,!!q.reload,!!q.drawingSecond]};
 const rounds=['press','block','butt','late','caught','turn'];
 for(const mode of rounds){
   start();run(true);
   play(18,q=>q.p.z<(mode==='late'?1185.3:1186.72));
   trace(mode);
   const initial=state();
   if(mode==='late')assert(initial.melee);else assert(!initial.melee);
   tap('Fire');step();trace('第一枪');
   play(.65,q=>q.melee||q.p.z<1184.6);
   run(false);step();trace('靠近');
   assert(state().melee&&state().follow&&!state().target);
   assert.equal(track(),'可用短铳补射');
   if(mode==='turn'){
      for(let n=0;n<7;n++){look(-116,0);step()}
      trace('转开');console.log('方位',stock());
      assert(state().melee&&state().follow);
      assert.match(stock(),/右后|身后/);assert.doesNotMatch(stock(),/枪托/);
      assert.equal(state().shotCount,1);
      reset();continue
   }
   for(let n=0;n<3;n++){turn(nearest());step()}
   trace('近身');
   assert(state().melee&&state().follow&&state().target);
   assert.match(track(),pad?/再点射击/:/再扣扳机/);
   assert.match(stock(),/枪托/);
   if(mode==='block'){
      press('Aim',true);play(.26);trace('格挡');
      assert(state().parry>.4&&!state().follow);
      press('Aim',false);play(.47);trace('还手');
      assert.equal(state().parry,0);assert(!state().follow)
   }else if(mode==='butt'){
      tap('KeyB');step();trace('砸');
      assert(state().bash&&!state().follow);
      play(.52);trace('空隙')
   }else{
      tap('Fire');step();trace('再扣');
      assert.deepEqual(check(),[1,0,'pistol',1,false,true]);
      if(mode==='caught')press('Aim',true);
      play(.48);trace('响');
      if(mode==='caught'){press('Aim',false);play(.62);trace('守完')}
   }
   if(mode==='caught')assert.deepEqual(check(),[1,0,'pistol',1,false,false]);
   else if(mode==='butt'||mode==='block')assert.deepEqual(check(),[1,0,'rifle',0,false,false]);
   else assert.deepEqual(check(),[2,1,'pistol',0,false,false]);
   assert.equal(state().stock,initial.stock);
   reset()
 }
 console.log('PASS',pad?'触屏':'键鼠','贴近六种走法，开火两次命中，转身辨位，格挡和挥击可收手')
};
