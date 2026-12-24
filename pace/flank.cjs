'use strict';
// Follow the second sentry as the first shot draws his fire. Use the
// exposed coat, metal or rope in the actual poses on the paving stones.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story,cam}=engine;
 const {start,state,look,step,press,tap,reset,play,pad,dt,find}=require('./roam.cjs').pilot(engine,api);
 const eye=cam.position.clone(),track=()=>find('stTrack').textContent;
 const scene=()=>story.encounter(),by=id=>scene().soldiers.find(e=>e.id===id);
 const clamp=d=>Math.min(127,Math.max(-127,d));
 const unit=q=>1-q.ads*(q.fps&&q.weapon==='rifle'?.63:.49);
 function steer(x,z){
    if(pad)return pad.steer(x,z);
    press('KeyW',z<0);press('ShiftLeft',z<0);
    press('KeyA',x<0);press('KeyD',x>0)
 }
 function offset(e){
    const v=eye.set(e.x,e.chest??e.y,e.z).project(cam),m=cam.projectionMatrix.elements;
    const x=Math.atan(v.x/m[0]),y=-Math.atan((v.y-.1)/m[5]);
    return {x,y,d:v.z>1?10:Math.hypot(x,y)}
 }
 function point(e){
    const {x,y}=offset(e),k=unit(state());
    look(clamp(x/(.00255*k)),clamp(y/(.00226*k)));return step()
 }
 function enter(third,z,bias){
   start();if(state().fps===third)tap('KeyV');
   assert.equal(state().fps,!third);
   play(.24);steer(0,-1);play(28,s=>s.p.z<=z);steer(0,0);play(.29);
   if(bias){
      steer(Math.sign(bias),0);play(1,s=>Math.abs(s.p.x-669)>=Math.abs(bias));steer(0,0);play(.22)
   }
   assert.equal(state().p.hp,100);press('Aim',true);play(.69);
   const nearest=scene().soldiers.filter(e=>e.visible&&!e.leaving&&!e.disarmed&&e.hp&&e.seen)
      .sort((a,b)=>offset(a).d-offset(b).d)[0];
   assert(nearest);
   let q;
   for(let i=0;i<22;i++){
      q=point(by(nearest.id));
      if(q.ads>.91&&q.target)break
   }
   assert(q.target);tap('Fire');q=step();assert.equal(q.shotHits,1);
   assert(q.follow&&!q.ammo);play(.53)
 }

 const roots=[];
 engine.scene.traverse(o=>{if(/^(英|法)军 · \d+$/.test(o.name))roots.push(o)});
 function muzzle(e,z=1.24){
    const man=roots.find(m=>m.visible&&Math.hypot(m.position.x-e.x,m.position.z-e.z)<.46);
    const gun=man?.getObjectByName('步枪');
    assert(gun?.visible);return gun.localToWorld(cam.position.clone().set(0,0,z))
 }
 const log=(...args)=>console.log(pad?'触屏':'键鼠',...args);
 const fmt=n=>+n.toFixed(3);
 function cover(option,third=false){
   const enemy=()=>by(2),cord=()=>scene().curtains[0];
   enter(third,1197,-1.5);
   const trail=[];
   let q,flank=false,obscured=0;
   for(let i=0;i*dt<10;i++){
     const e=enemy();
     assert(e&&e.visible&&e.hp===100&&!e.disarmed&&!e.leaving);
     q=point(e);
     if(e.activity==='装填'&&e.reload>2.1&&e.reload<6.67&&e.post&&!e.post.back){
       if(!flank){
         assert(q.target&&!q.muzzleCovered&&!scene().sight);
         flank=true;
         if(option==='smoke'){
            assert.equal(q.smoke,0);tap('KeyG');
         }
       }
     }
     if(!flank)continue;
     if(option==='smoke'){
         if(i&&q.smoke&&e.reload<5.71&&!e.seen){
            assert(!e.post.adjusting&&!e.post.studied&&!q.target);obscured++;
         }
         if(e.reload<4.52)break;
         continue;
     }
     trail.push(e);
     if(!e.post.adjusting&&!e.post.studied&&e.reload<4.57)break
   }
   assert(flank);
   const e=enemy();assert(e.hp===100&&!e.disarmed&&q.shotCount===1&&q.follow===(option!=='smoke'));
   if(option==='smoke'){
      log(option,obscured,fmt(e.x),fmt(e.reload),e.activity,fmt(q.smoke),e.seen);
      assert(obscured*dt>.91&&!e.post.adjusting&&!e.post.studied&&e.x<673.5);
      reset();return
   }
   const study=trail.findIndex(m=>m.post.studied>0),up=trail.findIndex(m=>m.post.adjusting==='up');
   const turn=trail.findIndex(m=>m.post.adjusting==='step');
   const walk=trail.findIndex((m,j)=>j>0&&m.x>trail[j-1].x+.0001);
   const sit=trail.findIndex((m,j)=>j>turn&&turn>0&&!m.post.adjusting);
   assert(study>0&&up>study&&turn>up&&walk>turn&&sit>walk);
   const waiting=trail[up].reload;
   let length=0,error=0;
   for(let n=up;n<=sit;n++){
      const m=trail[n],last=trail[n-1];
      assert.equal(m.reload,waiting,'起身和收步时不能继续填药');
      assert(!m.shot&&!m.aiming);
      const dx=m.x-last.x,dz=m.z-last.z,d=Math.hypot(dx,dz);
      if(d<.00001)continue;
      assert(m.knee<.06&&n>=walk&&Math.abs(dz)<.006&&dx>0);
      error=Math.max(error,Math.abs(Math.atan2(dx,dz)-m.dir));
      length+=d
   }
   assert(length>.73&&length<.87&&error<.24);
   assert(!q.target&&q.boardRead&&!e.post.adjusting&&e.knee>.96&&e.reload<waiting&&e.reload>2);
   log(option,third?'肩后':'第一人称',study,up,turn,walk,sit,fmt(length),fmt(error),fmt(waiting),fmt(e.reload),q.boardRead);
   const iron=option!=='cord',what=iron?'barrel':'cord',stock=q.stock;
   for(let i=0;i<24&&scene().sight!==what;i++){
     q=point(iron?muzzle(enemy()):cord());
     if(i%5===0)log('再瞄',i,track(),scene().sight,fmt(enemy().reload));
   }
   assert.equal(scene().sight,what);
   if(iron)assert.match(track(),/打落长枪/);
   else assert.match(track(),/红结/);
   tap('Fire');
   if(option==='turn'){
     const yaw=q.yaw;
     look(.061/(.00255*(1-q.ads*.49)),0);
     q=play(.63,s=>s.shotCount===2);
     const off=q.yaw-yaw;
     log('临时让枪',fmt(off),q.shotCount,q.shotHits,enemy().hp,enemy().disarmed);
     assert(off>.04&&off<.093&&!enemy().disarmed&&enemy().hp===100&&!cord().cut);
     assert.deepEqual([q.shotCount,q.shotHits,q.kills,q.ammo,q.stock],[2,1,1,0,stock]);
     reset();return
   }
   q=play(.68,s=>s.shotCount===2);
   press('Aim',false);q=play(.23);
   log('再响',q.shotCount,q.shotHits,q.kills,q.ammo,q.stock,q.kit.disarmed,cord().cut,enemy().hp,enemy().disarmed,scene().drops.map(g=>g.id));
   assert.deepEqual([q.shotCount,q.shotHits,q.kills,q.ammo,q.stock],[2,2,1,0,stock]);
   assert.equal(cord().cut,!iron);
   if(iron)assert(enemy().leaving&&q.kit.firstLoose);else assert.equal(enemy().hp,100);
   assert.equal(enemy().disarmed,iron);
   if(iron){
     assert(q.kit.disarmed.includes(2));
     const findGun=()=>scene().drops.find(o=>o.id===2);
     play(2.2,()=>findGun()?.landed);
     const weapon=findGun();
     assert(weapon?.landed);
     log('落点',fmt(weapon.x),fmt(weapon.z),fmt(q.p.x),fmt(q.p.z),q.p.hp);
     function go(x,z,max){
        const post={x,y:1.53,z};
        for(let j=0;j<25&&Math.abs(offset(post).x)>.012;j++)point(post);
        steer(0,-1);
        play(max,s=>scene().withinReach===2||Math.hypot(x-s.p.x,z-s.p.z)<1.06);
        steer(0,0);return play(.15)
     }
     const a=go(672.42,1184.4,4.6);
     log('走近',fmt(a.p.x),fmt(a.p.z),scene().withinReach,a.p.hp);
     if(scene().withinReach!==2)go(weapon.x,weapon.z,2.45);
     assert.equal(scene().withinReach,2);
     tap('Digit1');q=play(.62);
     log('拾枪',q.weapon,q.kit.improved,q.ammo,q.stock,q.kit.salvaged,scene().drops.map(g=>g.id));
     assert(q.kit.improved&&q.ammo===1&&q.kit.salvaged===5&&!findGun()&&q.stock===stock+4);
   }else{
     play(.68);assert(cord().height<.84&&!enemy().disarmed&&enemy().hp===100)
   }
   reset()
 }
 for(const key of (process.env.SIDES||'smoke cord turn iron').split(' '))cover(key,!!process.env.THIRD)
};
