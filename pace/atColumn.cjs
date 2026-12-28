'use strict';
const assert=require('node:assert/strict');
module.exports=(engine,P,check)=>{
 const {story,cam}=engine;
 const {play,step,state,tap,look,press,dt,pad,reset}=P;
 const who=id=>story.encounter().soldiers.find(e=>e.id===id);
 const clip=n=>Math.max(-118,Math.min(118,n)),round=x=>+x.toFixed(3);
 const again=()=>assert(state().mode==='play'&&state().p.hp>0);
 const x=Number(process.env.CORNER_X||687.55),z=Number(process.env.CORNER_Z||1185.46);
 // Measure the actual feet on the ground, independently of the
 // name that the patrol gives its current action.
 let last=null,steps=0,distance=0,behind=false,clearAgain=false,stopped=false;
 function tick(){
    const q=step();
    if(!q.ramble?.trial?.east)return q;
    const e=who(8);
    if(!e?.hp)return q;
    if(e.leavingColumn){
       assert(last&&e.activity==='绕柱');
       assert(!e.aiming&&!e.shot);
       assert(e.speed<3.2);
       const dx=e.x-last.x,dz=e.z-last.z;
       const along=dx*Math.sin(e.dir)+dz*Math.cos(e.dir);
       const across=dx*Math.cos(e.dir)-dz*Math.sin(e.dir);
       assert(along>0&&Math.abs(across)<.06*along);
       if(!e.seen)behind=true;
       else if(behind)clearAgain=true;
       distance+=along;steps++
    }else if(steps&&e.speed<.1&&e.seen){
       stopped=true
    }
    last=e;
    return q
 }
 function go(on){
   if(pad)pad.steer(0,on?-.86:0);
   else press('KeyW',on)
 }
 function face(x,z){
   for(let i=0;i<22;i++){
      const a=state(),angle=Math.atan2(x-a.p.x,a.p.z-z)-a.yaw;
      const dx=Math.atan2(Math.sin(angle),Math.cos(angle));
      if(Math.abs(dx)<.009)return;
      look(clip(dx/.00255),clip(-a.pitch/.00226));tick()
   }
 }
 const move=(x,z)=>{
    face(x,z);go(true);
    let last=Infinity;
    for(let j=0;j*dt<13;j++){
      const q=tick();again();
      const gap=Math.hypot(x-q.p.x,z-q.p.z);
      if(gap<.29||gap>last+.021)break;
      last=gap
    }
    go(false);for(let i=0;i*dt<.21;i++)tick();
 };
 function approach(){
    const start=state();console.log('起点',start.p.x,start.p.z,start.fps);
    if(start.fps&&!process.env.FIRST){tap('KeyV');play(.51)}
    move(x,z);
    const out=state();
    console.log('石阶',out.p.x,out.p.z,out.fps,out.p.hp);
    assert(out.ramble.trial.east==='out'&&out.kit.improved&&out.ammo===1)
 }
 function aim(id){
    const ready=()=>who(id)?.seen&&who(id).hp&&who(id).visible;
    for(let i=0;i*dt<14&&!ready();i++)tick();
    const e=who(id);assert(ready());
    face(e.x,e.z);
    press('Aim',true);let steady=0;
    for(let j=0;j*dt<6.8;j++){
       const m=who(id),q=state(),k=cam.projectionMatrix.elements;
       const v=cam.position.clone().set(m.x,m.chest+.035,m.z).project(cam);
       const dx=Math.atan(v.x/k[0]),dy=Math.atan(.1/k[5])-Math.atan(v.y/k[5]);
       const gain=1-q.ads*(q.fps?.63:.49);
       const trueShot=q.ads>.94&&!q.muzzleCovered&&story.encounter().underSight===id;
       if(trueShot&&Math.hypot(dx,dy)<.009&&m.speed<.1){
          if(++steady*dt>.146)break
       }else{
          steady=0;
          look(clip(Math.round(.8*dx/(.00255*gain))),clip(Math.round(.8*dy/(.00226*gain))))
       }
       tick();again()
    }
    const q=state();console.log('开枪',id,q.p.hp,round(q.elapsed),story.encounter().underSight,q.muzzleCovered);
    assert.equal(story.encounter().underSight,id);
    tap('Fire');tick();press('Aim',false);
    assert.equal(state().shotHits,q.shotHits+1);assert(!who(id).hp);
 }
 approach();aim(6);
 for(let j=0;j*dt<.58;j++)tick();
 tap('KeyR');
 for(let j=0;j*dt<7&&(!state().ammo||state().reload);j++)tick();
 assert.equal(state().stock,26);aim(8);play(1.57);check();
 const report=state().ramble.trial;
 assert.equal(report.east,'quiet');assert.equal(report.eastHits,2);
 assert.equal(state().kills,5);assert.equal(story.encounter().drops.length,4);
 assert(steps>=8&&distance>1.45&&distance<3.23&&behind&&clearAgain&&stopped,
    JSON.stringify({steps,distance,behind,clearAgain,stopped}));
 console.log('再过一柱',steps,round(distance));
 console.log('PASS 东朝房从正面走近',state().p.hp,report.eastTime,report.eastShots,pad?'触屏':'键鼠');
 reset()
};