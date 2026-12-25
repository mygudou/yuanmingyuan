'use strict';
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story}=engine;
 const {state,start,press,tap,play,step,pad,dt,find}=require('./roam.cjs').pilot(engine,api);
 const men=()=>story.encounter().soldiers;
 const f=q=>+q.toFixed(3);
 const cross=find('crossFire');
 const tiles=new Map();
 let warn=0,pass=0,total=0;
 for(const stop of [1202.45,1200.48,1198.79,1197.36]){
  for(const after of [.24,.74,1.14]){
   start();if(state().fps===(after===.74))tap('KeyV');
   play(.35);
   if(pad)pad.steer(0,-1);else{press('KeyW',true);press('ShiftLeft',true)}
   play(17,q=>q.p.z<stop);
   if(pad)pad.steer(0,0);else{press('KeyW',false);press('ShiftLeft',false)}
   play(.51);
   press('Aim',true);play(.25);press('Aim',false);
   let line;
   for(let t=0;t<12;t+=dt){
      line=men().find(o=>o.hp&&o.aiming&&o.checkLane==null);
      if(line&&!cross.hidden)break;
      step()
   }
   if(!line)throw Error('宫门没有来枪 '+stop);
   const left=line.aiming;
   play(Math.max(dt,after-(1.53-left)));
   const then=men().find(o=>o.id===line.id);
   const msg=cross.firstChild.textContent,pre=state();
   const shown=!cross.hidden&&/闪避/.test(msg);
   if(shown)warn++;
   assert(Math.abs(pre.p.z-stop)<.88,'走过了 '+[stop,f(pre.p.z)]);
   const prior=tiles.get(stop);
   if(prior===undefined)tiles.set(stop,pre.p.z);
   else assert(Math.abs(prior-pre.p.z)<.37);
   const t=pre.elapsed;
   let catchAt=null,fireAt=null,began=null,loadAt=null;
   const record=()=>{
      const q=state(),gun=men().find(o=>o.id===line.id),age=f(q.elapsed-t);
      if(gun?.activity==='收枪转身')catchAt??=age;
      if(gun?.shot)fireAt??=age;
      if(gun?.reload)loadAt??=age;
      if(Math.hypot(q.p.x-pre.p.x,q.p.z-pre.p.z)>.075)began??=age;
      return false
   };
   tap('KeyZ');play(.41,record);
   const mid=state(),dx=mid.p.x-pre.p.x,dz=mid.p.z-pre.p.z;
   const x=line.x-pre.p.x,z=line.z-pre.p.z;
   const lateral=Math.abs(dx*z-dz*x)/Math.hypot(x,z);
   const end=play(Math.max(.75,1.93-after),record);
   const gun=men().find(o=>o.id===line.id);
   console.log('侧身',stop,after,pre.fps?'一':'三',f(pre.p.z),line.id,shown?msg:'已收',f(left),f(then.aiming||0),f(then.shot||0),f(dx),f(dz),f(lateral),
     pre.p.hp,end.p.hp,gun?.activity,'起步',began,'收枪',catchAt,'出膛',fireAt,'装填',loadAt);
   if(after<.5&&catchAt!=null)assert(fireAt===null&&loadAt===null);
   if(after>1&&fireAt!=null)assert(fireAt<.62);
   assert(began!=null&&began<.19);
   if(end.p.hp===100&&pre.p.hp===100&&lateral>1.11)pass++;
   assert.equal(end.shotCount,0);
   total++
  }
 }
 console.log('闪开',pad?'触屏':'键鼠',pass,'/',total,'提示',warn);
 assert.equal(tiles.size,4);
 let prev;
 for(const z of tiles.values()){if(prev)assert(prev-z>.78);prev=z}
 // Release at the foot of the red gate. A raised hand should be
 // readable while the traveller slows. Only a real answer opens the way.
 for(const stop of [1197.59,1197.36]){
   start();play(.35);
   if(pad)pad.steer(0,-1);else{press('KeyW',true);press('ShiftLeft',true)}
   play(17,q=>q.p.z<stop);
   if(pad)pad.steer(0,0);else{press('KeyW',false);press('ShiftLeft',false)}
   let wait=0,armed=0,note;
   for(let t=0;t<.91;t+=dt){
      const q=step();
      const giving=men().find(e=>e.halt?.giving);
      if(!cross.hidden)armed++;
      if(giving?.halt.waiting)wait++;
      if(!note&&giving?.halt.waiting)note=find('stPrompt').textContent;
      assert(!giving?.halt||giving.halt.elapsed<0);
      assert(!q.shotCount&&q.p.hp===100)
   }
   console.log('停步',stop,f(state().p.z),wait,armed,note);
   assert(wait*dt>.67);
   assert.equal(armed,0);
   tap('KeyC');play(.89);
   assert(men().some(e=>e.halt?.giving&&e.halt.elapsed>=0));
   assert(cross.hidden);
   assert.equal(state().p.hp,100)
 }
 assert.equal(warn,total);
 assert.equal(pass,total)
}
