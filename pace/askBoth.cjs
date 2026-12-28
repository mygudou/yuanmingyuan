'use strict';
const assert=require('node:assert/strict');
// Continue straight into the service yard with the captured rifle.
// Close the distance only after crossing the first courtyard on foot.
module.exports=(engine,P,check)=>{
 const {story,cam}=engine;
 const {state,step,dt,play,press,tap,look,pad,find,reset}=P;
 const who=id=>story.encounter().soldiers.find(e=>e.id===id);
 const cap=x=>Math.min(116,Math.max(-116,x)),n=x=>+x.toFixed(2);
 const late=process.env.ASK_BOTH==='steps';
 const snap={gun:0,run:0},direct=late||process.env.ASK_BOTH==='inside';
 function context(why){
    const q=state();
    const man=id=>{const g=who(id);return g?[id,g.activity,n(g.x),n(g.z),n(g.dist),n(g.reload||0),g.seen,g.disarmed]:null};
    console.log('过院',why,n(q.elapsed),[n(q.p.x),n(q.p.z),q.p.hp,n(q.p.speed)],JSON.stringify([man(6),man(8)]))
 }
 function tick(){
    const a=step();
    if(a.ramble.trial.east){
       const e=who(8);
       if(e.hp&&e.seen&&['戒备','举枪','绕柱','瞄准'].includes(e.activity)){
          snap.saw??=n(a.elapsed);snap.distance??=n(e.dist)
       }
       if(e.aiming>0)snap.warning??=n(a.elapsed);
       if(e.shot>0)snap.shot??=n(a.elapsed);
       if(e.hp&&(e.activity==='回望枪声'||e.activity==='听脚步')){
          const k=e.activity==='回望枪声'?'gun':'run';
          if(!snap[k]++){
             context(e.activity);
             if(k==='run'){snap.heard=n(a.elapsed);snap.gap=n(e.dist)}
          }
          assert(!e.aiming&&!e.shot&&e.speed<.01)
       }
    }
    if(a.mode!=='play'||a.p.hp<=0)context('倒下');
    assert(a.mode==='play'&&a.p.hp>0);return a
 }
 function run(on){
   if(pad)pad.steer(0,on?-1:0);
   else{press('KeyW',on);press('ShiftLeft',on)}
 }
 function align(x,z){
    const q=state(),a=Math.atan2(x-q.p.x,q.p.z-z)-q.yaw;
    const d=Math.atan2(Math.sin(a),Math.cos(a));
    look(cap(d/.00255),cap(-q.pitch/.00226));
    return Math.abs(d)
 }
 function go(x,z,r=.44){
   for(let i=0;i<30;i++){
      const a=align(x,z);tick();if(a<.019)break
   }
   let stuck=0,last=Infinity;
   run(true);
   for(let j=0;j*dt<12;j++){
     const q=tick();
     const d=Math.hypot(x-q.p.x,z-q.p.z);
     if(d<r)break;
     if(d>last-.004)stuck+=dt;else stuck=0;
     if(stuck>.44)break;
     if(j%8===0)align(x,z);
     if(j%23===0)context('路上');
     last=d
   }
   run(false);play(.31);context('站定')
 }
 function show(id){
   let e=who(id);
   for(let i=0;i<24;i++){
      const d=align(e.x,e.z);tick();e=who(id);if(d<.016)break
   }
   press('Aim',true);
   for(let j=0;j*dt<9.6;j++){
      const q=state(),a=who(id);
      if(j%23===0)context('看手');
      assert(a.hp&&q.ammo===1&&!q.reload);
      if(q.mayDisarm){
          assert.equal(story.encounter().underSight,id);
          assert(!pad||find('stHand').children.some(b=>!b.hidden&&b.dataset.key==='KeyU'));
          tap('KeyU');tick();press('Aim',false);play(.41);context('示意');
          assert(state().kit.disarmed.includes(id));
          return
      }
      const pt=cam.position.clone().set(a.x,a.chest+.024,a.z).project(cam);
      const m=cam.projectionMatrix.elements;
      const k=1-q.ads*(q.fps?.63:.49);
      look(cap(.82*Math.atan(pt.x/m[0])/(.00255*k)),
         cap(.82*(Math.atan(.1/m[5])-Math.atan(pt.y/m[5]))/(.00226*k)));
      tick()
   }
   context('没有回答');throw Error('等他打过这一枪后示意')
 }
 if(state().fps){tap('KeyV');play(.47)}
 go(687.55,1185.46);
 assert.equal(state().ramble.trial.east,'out');
 go(701.11,1188.67);
 show(6);
 assert.equal(state().ramble.trial.eastSpared,1);
 if(late)for(let i=0;i*dt<3.16;i++)tick();
 if(direct){
    go(697.23,1188.63);
    go(697.21,1179.63)
 }else{
    go(687.63,1185.83);
    go(687.52,1179.52)
 }
 show(8);play(.96);check();
 const q=state(),t=q.ramble.trial;
 assert.equal(t.east,'quiet');assert.equal(t.eastSpared,2);
 assert(!t.spared&&t.hits===3&&t.shots===3);
 assert(!t.eastShots&&!t.eastHits&&q.shotCount===3&&q.ammo===1&&q.stock===27);
 assert.equal(q.kills,3);
 assert.equal(story.encounter().drops.length,4);
 console.log('来声',JSON.stringify(snap),direct);
 assert(snap.gun>2);
 assert(snap.saw&&snap.warning&&snap.shot&&snap.shot-snap.warning>1.27);
 // A glance may be enough to see the runner on the next frame.
 // Count the bearing followed by recognition, not a minimum hold.
 if(direct)assert(snap.run||snap.distance>10.35);
 if(late){
    assert(snap.run>0&&snap.gap>6&&snap.gap<=10.36);
    assert(snap.heard<snap.saw&&snap.saw-snap.heard<1.35);
    assert(snap.distance<snap.gap)
 }
 console.log('PASS 东朝房两人都交了枪',pad?'触屏':'键鼠',q.p.hp,n(t.eastTime));
 reset()
};
