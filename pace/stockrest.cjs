'use strict';
// At the far steps the last sentry has a free elbow. His musket must
// come into view at a real point on the model for an unhurried shot.
const assert=require('node:assert/strict');
module.exports=(engine,P,check)=>{
 const {story,cam}=engine,{state,play,press,tap,step,dt,look,pad,find}=P;
 const sight=()=>story.encounter(),guard=()=>sight().soldiers.find(e=>e.id===8);
 const t=guard();
 assert(t?.hp&&state().ammo&&state().kit.improved&&state().kills===4);
 const guards=[];
 engine.scene.traverse(o=>{if(/^(英|法)军 · \d+$/.test(o.name))guards.push(o)});
 const man=guards.find(m=>m.visible&&Math.hypot(m.position.x-t.x,m.position.z-t.z)<.51);
 const gun=man?.getObjectByName('步枪');let rig;
 man?.traverse(o=>{if(o.skeleton?.bones.length>=17)rig=o.skeleton});
 assert(gun&&rig);
 const vector=()=>cam.position.clone();
 const pt=d=>gun.localToWorld(vector().set(0,0,d));
 const rest=i=>vector().setFromMatrixPosition(rig.boneInverses[i].clone().invert());
 const arm=i=>rest(i).distanceTo(rest(i+1))+rest(i+1).distanceTo(rest(i+2));
 const left=arm(5),right=arm(8),bone=i=>rig.bones[i].getWorldPosition(vector());
 const num=x=>+(x||0).toFixed(3);
 let reach=0,hand=0,low=10,seen=0,reading=0,best=0,peak=0;
 const coat=process.env.BARREL_REST==='coat',top=()=>coat?vector().set(guard().x,guard().chest,guard().z):pt(1.304);
 const move=x=>Math.max(-103,Math.min(103,x));
 function line(){
   const s=state(),q=top().project(cam),m=cam.projectionMatrix.elements;
   const gain=(1-s.ads*(s.fps?.63:.49))*(s.aimed?.72:1);
   look(move(Math.atan(q.x/m[0])/(gain*.00255)),move(-Math.atan((q.y-.1)/m[5])/(gain*.00226)))
 }
 press('Aim',true);
 for(let i=0;i*dt<23&&state().mode==='play'&&state().p.hp>0;i++){
    if(!reading)line();
    step();
    const e=guard(),q=state(),h=sight();
    if(!e?.hp)break;
    peak=Math.max(peak,e.stockRest);
    if(i%Math.round(.72/dt)===0)console.log('托枪',num(q.elapsed),num(q.p.hp),e.activity,e.seen,num(e.reload),num(e.knee),num(e.stockRest),h.sight,h.underSight,q.p.x,q.p.z);
    if(e.stockRest<.99){reading=0;continue}
    seen+=dt;
    for(const base of [5,8])reach=Math.max(reach,bone(base).distanceTo(bone(base+2))/(base===5?left:right));
    hand=Math.max(hand,bone(10).distanceTo(pt(.31)),bone(7).distanceTo(pt(.482)));
    for(let k=-1;k<=14;k++){
       const p=pt(k*.1);low=Math.min(low,p.y-e.y);
    }
    const yes=coat?h.underSight===8:h.sight==='barrel';
    reading=yes?reading+dt:0;
    best=Math.max(best,reading);
    if(reading>=.72)break
 }
 console.log('停住',pad?'触屏':'键鼠',num(peak),num(seen),num(best),'手臂',num(reach),'握距',num(hand),'离地',num(low),find('stPrompt').textContent);
 assert(best>=.72);assert(reach<1.015&&hand<.21&&low>.12);
 tap('Fire');step();press('Aim',false);play(2.18);
 const q=state(),trial=q.ramble.trial;
 assert.equal(q.p.hp>0,true);assert.equal(trial.east,'quiet');assert.equal(trial.eastShots,2);assert.equal(trial.eastHits,2);
 assert.deepEqual([q.shotCount,q.shotHits,q.kills,q.stock],[5,5,coat?5:4,26]);
 assert.equal(!!guard()?.disarmed,!coat);
 assert.equal(sight().drops.length,4);check();
 console.log('PASS 东朝房停手看清再射',coat?'衣襟':'钢管',pad?'触屏':'键鼠',num(q.p.hp),num(best))
};
