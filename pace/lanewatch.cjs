'use strict';
// A gate run with one shot. Watch each live pair in front of the player
// in world coordinates, not just the soldiers nearest the reticle.
const assert=require('node:assert/strict');
module.exports=function passageCheck(engine,api){
 const {story,cam}=engine,{start,state,look,step,press,tap,play,reset,pad,dt}=require('./roam.cjs').pilot(engine,api);
 const alert=api.document.getElementById('crossFire');
 const {abs,hypot,sin,cos,atan,min,max}=Math;
 const men=()=>story.encounter().soldiers.filter(e=>e.visible&&e.hp&&!e.leaving&&!e.disarmed);
 const ray=cam.position.clone();
 function approach(to,left){
    start();
    if(!state().fps)tap('KeyV');
    play(.24);
    if(pad)pad.steer(0,-1);
    else{press('ShiftLeft',true);press('KeyW',true)}
    play(19,q=>q.p.z<=to);
    if(pad)pad.steer(0,0);
    else{press('ShiftLeft',false);press('KeyW',false)}
    play(.225);assert(state().p.z<1200,state().p.z);
    if(left){
       if(pad)pad.steer(left<0?-1:1,0);
       else press(left<0?'KeyA':'KeyD',true);
       play(2,q=>left<0?q.p.x<=669+left:q.p.x>=669+left);
       if(pad)pad.steer(0,0);
       else press(left<0?'KeyA':'KeyD',false);
       play(.22)
    }
 }
 function aim(e){
    const q=state(),gain=1-q.ads*.63,m=cam.projectionMatrix.elements;
    ray.set(e.x,e.chest,e.z).project(cam);
    const clamp=d=>max(-126,min(126,d));
    look(clamp(atan(ray.x/m[0])/gain/.00255),clamp(-atan((ray.y-.1)/m[5])/gain/.00226));
    return step()
 }
 let seen=0,blocked=0,delay=0,peak=0,moving=0,raised=0,words=0;
 for(const [line,d,kill] of [[1194.4,-1.55,0],[1195.9,-1.55,0],[1198.5,-1.55,0],[1195,0,0],[1194.3,1.38,2],[1194.4,-1.55,null],[1194.8,1.6,null],[1197.5,0,null]]){
   approach(line,d);
   if(kill!==null){
      press('Aim',true);play(.42);
      for(let i=0;i<9;i++){
         const e=men().find(e=>e.id===kill);
         if(!e)break;
         const q=aim(e);if(q.target&&q.ads>.94&&i>=2)break
      }
      if(state().target){tap('Fire');step()}
   }
   const begin=state().elapsed,trace=[],frames=[],end=begin+6.5;
   const orders=new Map();
   let last='',prev=men(),hazard=0,near=0,drift=0,worst=0;
   while(state().elapsed<end&&state().mode==='play'&&state().p.hp>0){
      const q=step(),all=men();
      const crossing=[];
      for(const e of all){
         const prevMan=prev.find(o=>e.id===o.id);
         if(e.checkLane!=null){
            assert(!e.shot&&e.aiming>=.46);
            assert.equal(e.activity,'收枪让人');
            orders.set(e.id,q.elapsed);
            if(!alert.hidden&&!alert.dataset.close&&all.every(o=>!o.aiming||o.checkLane!=null)){
               assert.match(alert.firstChild.textContent,/等同伴让开/);
               assert(!alert.dataset.late);
               words++
            }
         }
         if(e.shot===1&&orders.has(e.id)){
            assert(q.elapsed-orders.get(e.id)>=.4,'刚走出枪口就响了');
            assert(prevMan.raised>.88,'没有重新举枪');
            raised++;orders.delete(e.id)
         }
         if(prevMan&&e.speed>.5){
            const x=e.x-prevMan.x,z=e.z-prevMan.z,len=hypot(x,z);
            if(len>.002){
               const a=abs(Math.atan2(x*cos(e.dir)-z*sin(e.dir),x*sin(e.dir)+z*cos(e.dir)));
               drift=max(drift,a);moving++
            }
         }
         if(!e.seen||e.dist<3)continue;
         const x=(q.p.x-e.x)/e.dist,z=(q.p.z-e.z)/e.dist;
         for(const o of all)if(o!==e){
           const along=(o.x-e.x)*x+(o.z-e.z)*z;
           const side=abs((o.x-e.x)*z-(o.z-e.z)*x);
           if(along<.46||along>e.dist-.38||side>.68)continue;
           const tag=[e.id,o.id,side.toFixed(2),e.activity,o.activity,(e.raised||0).toFixed(2),e.aiming.toFixed(2),e.checkLane??''];
           crossing.push(tag);near++;
           if(e.aiming&&side<.42){
              hazard++;
              if(o.speed>0&&along>1&&along<e.dist-1)assert.equal(e.checkLane,o.id)
           }
           if(e.checkLane!=null)delay++;
           if(e.shot===1&&side<.36&&o.speed>0)worst++;
         }
      }
      if(crossing.length)frames.push([+(q.elapsed-begin).toFixed(3),crossing]);
      const key=all.map(e=>e.id+' '+e.activity+(e.shot===1?'响':'')).join('/');
      if(key!==last){trace.push([(q.elapsed-begin).toFixed(2),key]);last=key}
      prev=all
   }
   const q=state();
   console.log('过线',line,d,kill,'实到',q.p.x.toFixed(2),q.p.z.toFixed(2),q.shotHits,q.p.hp,'过线/瞄/火',near,hazard,worst,'身向',+(drift*180/Math.PI).toFixed(2));
   assert.equal(worst,0,'枪响时同伴仍挡在前面');
   if(process.env.DETAIL_LINE)console.log('动作',JSON.stringify(trace));
   if(process.env.DETAIL_LINE)console.log('挡住',JSON.stringify(frames.filter((_,i)=>i%3===0)));
   reset();peak=max(peak,drift);seen+=near;blocked+=hazard;
 }
 console.log('宫门',pad?'触屏':'键鼠','交叉',seen,'重合',blocked,'让路提示',words,'重新抬枪',raised,'停手',delay,'足向',(peak*180/Math.PI).toFixed(2),moving);
 assert(moving>270&&peak<.24&&blocked>4&&delay>=blocked&&words>4&&raised>=2);
}
