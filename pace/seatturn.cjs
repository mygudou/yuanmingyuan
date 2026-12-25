'use strict';
// Measure the displayed wrists on the delivered skeleton. No custom
// pose is supplied to the actors, even for the shot during a turn.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {scene,Vector3:V}=engine;
 const {begin,state,press,tap,play,step,pad,look,leave}=require('./teapilot.cjs')(engine,api);
 const {abs,min,max,sin,cos,atan2,PI}=Math;
 const layer=scene.getObjectByName('最后一骑 · 行军');
 const gun=layer.getObjectByName('小太监 · 火器');
 const rider=layer.children.find(o=>o.userData.storyHold&&o.name!=='顺子 · 步行');
 const neck=rider.children.findIndex(o=>o.name.includes('椭圆颈部'));
 const head=rider.children[neck-1];
 const wrap=d=>atan2(sin(d),cos(d)),yaw=v=>atan2(v.x,v.z);
 const deg=x=>Math.round(x*180/PI);
 let visible=0,hidden=0,gap=0,angle=0;
 function measure(){
   const q=state();
   assert(q.ride&&!q.fps&&q.ads>.97&&q.mode==='play');
   if(!rider.visible){assert(!gun.visible);hidden++;return null}
   assert(gun.visible);visible++;
   const b=gun.children.find(o=>o.visible);
   const axis=b.getWorldDirection(new V()),face=head.getWorldDirection(new V());
   // Hands 3 and 7 double as anchors for the reins on mounting.
   const wrist=i=>b.worldToLocal(rider.children[i].getWorldPosition(new V()));
   const lock=wrist(3),support=wrist(7);
   const off=lock.distanceTo(new V(-.034,-.066,.183));
   const fore=q.weapon==='pistol'?0:support.distanceTo(new V(.027,-.078,min(.448,max(.327,support.z))));
   gap=max(gap,off,fore);
   angle=max(angle,abs(deg(wrap(yaw(face)-yaw(axis)))));
   assert(off<.003&&fore<.003,JSON.stringify({off,fore,yaw:q.yaw,dir:q.p.dir}));
   return wrap(yaw(axis)+q.p.dir-PI)
 }
 let q=begin('bridge');
 if(q.fps)tap('KeyV');
 q=play(.41);
 const pan=x=>look(max(-114,min(114,x/(1-q.ads*.49)/.00255)),0);
 function rotate(d){
   for(let j=0;j<36;j++){
      const diff=wrap(d+q.p.dir-q.yaw);if(abs(diff)<.002)break;
      pan(diff);q=step()
   }
 }
 function arc(list,hold){
   press('Aim',true);q=play(.88);
   for(const t of list){
     rotate(t*PI/180);q=play(hold);measure()
   }
   press('Aim',false);q=play(.96)
 }
 arc([0,35,62,90,118,137,157,174,179,-178,-170,-162,-152,-137,-102,-84,-55,-21,0],.61);
 press('KeyW',true);q=play(4,q=>q.p.x>727);
 press('KeyW',false);q=play(1.5);
 assert(q.p.x>725);
 const side=Array.from({length:37},(_,i)=>5*i);
 const old=visible;
 arc(side.concat(side.slice().reverse(),side.map(x=>-x)),.124);
 assert.equal(visible-old,111);
 // Cross the tail from the right. Pull the trigger while the breech
 // and both hands are still going across the chest.
 const count=q.shotCount;
 press('Aim',true);q=play(.92);
 rotate(2.42);q=play(.82);
 const seat=()=>rider.userData.pillion;
 for(let j=0;j<15;j++){
   pan(.122);q=step();measure();
   if(abs(seat().swing)>2.7)break
 }
 assert(abs(seat().swing)>2.7);
 for(let t=0;t<7&&abs(seat().twist)>.74;t++)q=step();
 assert(abs(seat().swing)>1.6);
 const before=measure();
 tap('Fire');q=step();
 const after=measure();
 assert(q.shotCount===count+1&&!q.ammo&&seat().swing===0);
 assert(abs(wrap(before+q.yaw-q.p.dir))>1);
 assert(abs(wrap(after+q.yaw-q.p.dir))<.11);
 assert(angle<35);
 press('Aim',false);play(.52);leave();
 console.log('换肩',pad?'触屏':'键鼠','量到',visible,'贴墙',hidden,'脱手至多',Math.round(gap*1000),'毫米，换肩中途开火一次')
}
