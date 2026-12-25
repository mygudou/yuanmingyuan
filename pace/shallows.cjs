'use strict';
const assert=require('node:assert/strict');
module.exports=function shallows(engine,api){
 const {start,step,state,find,play,press,tap,pad,dt,look}=require('./roam.cjs').pilot(engine,api);
 const {hypot,abs,atan2,sin,cos,min,max}=Math;
 const text=k=>find('st'+k).textContent;
 function go(yes){
    if(pad)pad.steer(0,yes?-1:0);
    else{press('ShiftLeft',yes);press('KeyW',yes)}
 }
 function turn(x,z,pitch=.2){
   const q=state(),a=atan2(x-q.p.x,q.p.z-z)-q.yaw,d=atan2(sin(a),cos(a));
   const clip=a=>max(-120,min(120,a));
   look(clip(d/.00255),clip((pitch-q.pitch)/.00226));
   return abs(d)
 }
 function walk(x,z){
    for(let i=0;i<9/dt;i++){
       const q=state();
       assert(q.mode==='play'&&q.p.hp>0);
       if(q.navBlock>.9||hypot(x-q.p.x,z-q.p.z)<.45)break;
       go(turn(x,z)<.3);step()
    }
    go(false);play(.24);
    const q=state();assert(hypot(x-q.p.x,z-q.p.z)<.7)
 }
 start();if(process.env.THIRD){tap('KeyV');play(.31)}
 go(true);play(22,q=>q.p.z<1162.45);go(false);play(14,q=>q.cleared);
 play(1.5);
 const q=state();assert(q.p.hp&&q.cleared&&!q.canDive&&!q.shotCount);
 if(q.p.hp<70){press('KeyE',true);play(3.6);press('KeyE',false);play(.26)}
 for(const pt of [[669,1156.76],[665.42,1156.82],[665.42,1158.61]]){
     walk(...pt);assert(!state().canDive)
 }
 for(const pt of [[668.7,1155.6],[681.8,1154.55],[692.6,1153.08],[705.1,1152.72],[716.55,1152.61],[729.7,1152.61],[738.52,1153.63]])walk(...pt);
 for(let i=0;i<14;i++){turn(738.66,1180,.19);step()}
 const shore=state();assert(shore.canDive&&!shore.tied);
 press('KeyH',true);play(.74);
 const wet=state();assert.equal(wet.concealed,'water');
 assert(wet.surface&&wet.surface[3]===1&&wet.surface[1]===-.85);
 assert.match(text('Prompt'),/秒/);
 assert(!wet.shotCount&&wet.p.hp===shore.p.hp);
 if(process.env.THIRD){
   play(5.6);assert.match(text('Prompt'),/快上来/);
   play(2.84);assert(!state().concealed);
 }
 press('KeyH',false);play(.19);
 tap('Fire');play(.6);
 const up=state();
 assert(up.shotCount===1&&!up.concealed&&!up.surface);
 assert(hypot(up.p.x-shore.p.x,up.p.z-shore.p.z)<.15&&!up.fork);
 if(process.env.THIRD){
   assert(up.breath>1);
   tap('KeyR');play(.45);
   const load=state();assert(load.reload>0);
   tap('KeyH');play(.34);
   assert(state().reload>0&&!state().concealed);
   const done=play(7,q=>q.ammo&&!q.reload);
   assert(done.ammo&&done.stock===load.stock-1);
 }
 console.log('PASS',pad?'竖屏':'键鼠','桥上、栏板不潜水，越过白石栏到水边潜水、换气、上岸开火')
};
