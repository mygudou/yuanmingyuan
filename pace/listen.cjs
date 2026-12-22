'use strict';
// A sound beside the first road. Use the physical throw, no enemy overrides.
// The pilot projects a guard's chest to the sights; movement, AI, ballistics
// and pose transitions all run in the game. No target is injected.
const assert=require('node:assert/strict');
module.exports=function listen({story,inputDevice:keys,cam},{document,innerWidth,innerHeight}){
 const state=()=>story.status(),front=()=>story.encounter();
 const find=id=>document.getElementById(id);
 const touch=!!process.env.TOUCH;
 const pad=touch&&require('./handset.cjs')(find,innerWidth,innerHeight,story);
 const opening=touch&&require('./tap.cjs')(find,innerWidth,innerHeight,story);
 const {press,look}=pad||keys;
 const tap=code=>{
   press(code,true);press(code,false)
 };
 const step=()=>{story.advance(.04);const s=state();if(pad)pad.context(s);return s};
 const run=(seconds,until=()=>false)=>{
   for(let i=0;i<seconds/.04-1e-7&&!until();i++)step();
   return state()
 };
 function start(){
   if(pad)pad.stats();else keys.release();
   story.actions.start();story.actions.next();run(20,()=>state().mode==='play');
   if(pad){
     for(let i=0;i<185&&state().moment;i++){
       const m=state().moment;opening.perform(m,m.phase==='reach'?['KeyE']:[]);step()
     }
     opening.perform(null,[])
   }else{press('KeyE',true);run(7,()=>!state().moment);press('KeyE',false)}
   run(.2);
   const s=state();
   assert.equal(s.index,0);assert(!s.moment);
   assert.deepEqual([s.stock,s.kit.loadLong,s.kit.loadShort,s.kit.improved],[10,1,1,false]);
   assert.equal(front().drops.length,0);
 }
 const rotate=angle=>{
   const n=Math.ceil(Math.abs(angle)/.36);
   for(let i=0;i<n;i++)look(angle/(n*.00255),0)
 };
 const train=e=>{
   const q=cam.position.clone().set(e.x,e.chest,e.z).project(cam),u=Math.tan(cam.fov*Math.PI/360);
   rotate(Math.atan(q.x*u*cam.aspect));
   look(0,(Math.atan(.1*u)-Math.atan(q.y*u))/.00226)
 };
 const dist=(e,o)=>Math.hypot(e.x-o.x,e.z-o.z);
 for(const [spin,interrupt] of [[-.5,false],[.7,false],[0,false],[.24,true],[0,'down'],[0,'up']]){
   if(state().mode==='play'){tap('Escape');story.actions.quit()}
   start();
   press('KeyW',true);run(1.7);tap('KeyC');
   run(24,()=>state().dist<24.75);press('KeyW',false);run(.22);
   rotate(spin);run(.28);
   const s=state();
   assert(s.crouch);assert(s.dist<25);
   tap('KeyJ');
   const at=state().elapsed;
   const actors=()=>front().soldiers.filter(e=>e.visible&&e.hp);
   let leader=null,sound=null,home=null,prev=null,ordered=null;
   let closest=Infinity,farthest=0,tookCover=false,heard=false,turned=0;
   const phases=new Set();
   let live=actors();
   // Move away while they investigate. Outside the fighting line the
   // palace evacuation timer pauses. Nobody should track this new point.
   let bent=false,fired=false;
   for(let i=0;i<510;i++){
     if(!interrupt&&i===38){rotate(Math.PI-spin);press('KeyW',true)}
     if(!interrupt&&i===128)press('KeyW',false);
     if(i===78&&interrupt===true){look(0,-174);step();press('Fire',true);step();press('Fire',false)}
     step();
     const elapsed=state().elapsed-at;
     const men=actors(),moving=men.filter(e=>e.inquiry?.role==='probe');
     assert(moving.length<=1,'所有人都来查一声响');
     if(elapsed<.72)assert(!men.some(e=>e.inquiry),'碎瓷还没落地');
     if(interrupt===true&&i>82){
       assert.equal(state().shotCount,1);
       assert(!men.some(e=>e.inquiry),'响枪后仍在查看瓷片');
       if(men.some(e=>e.signal||e.aiming||e.activity==='举枪'||e.activity==='支援')){heard=true;break}
     }
     if(moving.length){
       const e=moving[0];
       if(typeof interrupt==='string'&&e.inquiry.phase==='inspect'){
         assert(e.inquiry.close&&dist(e,e.inquiry)<3.32);
         assert(e.chest>e.y+.56&&e.chest<e.y+1.4);
         train(e);
         if(e.stoop>.83)bent=true;
         if((interrupt==='down'?e.stoop>.81:bent&&e.stoop<.47&&e.stoop>.1)&&state().target){
           assert(e.seen);
           press('Fire',true);const before=state();step();press('Fire',false);run(.28);
           const after=state();console.log(interrupt,'俯身',e.stoop.toFixed(2),'目标高度',(e.chest-e.y).toFixed(2),before.shotHits,'→',after.shotHits);
           assert.equal(after.shotCount,1);assert.equal(after.shotHits,1);
           assert(front().soldiers.find(o=>o.id===leader)?.hp===0,'打中的是别的人');
           fired=true;break
         }
       }
       if(leader==null){
         leader=e.id;sound=e.inquiry;home=live.find(o=>o.id===leader);
         ordered=men.filter(o=>o.inquiry&&o!==e);
         assert(home&&ordered.length,'只有一个人听见碎瓷');
         assert.equal(sound.kind,'china')
       }
       assert.equal(e.id,leader);assert.equal(dist(sound,e.inquiry),0,'落点跟着人走了');
       assert(!e.aiming&&!e.shot);
       phases.add(e.inquiry.phase);
       closest=Math.min(closest,dist(e,sound));farthest=Math.max(farthest,dist(home,e));
       for(const post of ordered){
         const mate=men.find(o=>o.id===post.id);
         if(!mate?.inquiry)continue;
         assert.equal(mate.inquiry.role,'hold');
         tookCover||=mate.inquiry.phase==='watch';
         assert(dist(mate,post)<.018,'接应的人也跑出了掩体');
         turned=Math.max(turned,Math.abs(Math.sin((mate.dir-post.dir)*.5))*2)
       }
       if(prev){
         const d=dist(e,prev);
         assert(d<=.04*2.17+.0001,'每帧最多走完本步，超出当前速度 '+d);
         if(d>.008)assert(Math.abs((e.x-prev.x)*Math.cos(e.dir)-(e.z-prev.z)*Math.sin(e.dir))<d*.51)
       }
       prev=e
     }else if(leader!=null&&!interrupt)break;
     live=men
   }
   assert(leader!=null&&tookCover,'没有分头察看和接应');
   if(typeof interrupt==='string'){assert(fired,interrupt+' 没瞄到俯身的人');continue}
   const last=actors().find(o=>o.id===leader);
   console.log(touch?'手指':'键鼠',spin,leader,'离岗',farthest.toFixed(1),'距落点',closest.toFixed(1),'归位',last?dist(last,home).toFixed(2):'-',
      '留守回望',turned.toFixed(2),Array.from(phases).join('/'),interrupt&&heard?'听到枪声':'');
   if(interrupt){assert(heard);continue}
   assert(state().dist>27,'没有走回警戒线外 '+state().dist);
   assert(last,'担任斥候的人在归队前撤离');assert(!last.inquiry,'超过时限没有归队');assert(dist(last,home)<.34);

   assert(turned>.2);assert(closest<dist(home,sound)-3.1);
   assert.deepEqual([...phases],['look','approach','inspect','return']);
   assert.equal(state().shotCount,0);assert.equal(state().p.hp,100);assert.equal(state().stock,10)
 }
}
