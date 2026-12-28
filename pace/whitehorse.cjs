'use strict';
// Start from the same pre-bag save a returning player can open. The
// white horse is free to run, take every step and change its own heading.
// Never use a waypoint to put either horse in position.
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 const {story}=engine;
 const {play,press,tap,walk,reset,state,step,pad,look,find,dt}=require('./roam.cjs').pilot(engine,api);
 const {events}=require('./route.cjs').journey();
 const picker=require('./migration.cjs').filePicker(story,api);
 const id=142,index=events.findIndex(e=>e.id===id),{arc}=events[index];
 const gap=q=>Math.hypot(q.whiteHorse.x-q.p.x,q.whiteHorse.z-q.p.z);
 const note=q=>JSON.stringify([q.id,q.mode,q.ride,q.crouch,q.p,q.whiteHorse,q.roadside,q.trial,q.advantage,q.ready]);
 const phase=(s,expect)=>assert.equal(s.whiteHorse?.phase,expect,note(s));
 async function visit(ride){
   reset();story.actions.quit();
   const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride,weapon:'rifle',streak:0,completed:false};
   const data={game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot};
   assert.ok(await picker.select(data));picker.op('ApplySave');
   story.actions.continue();story.actions.next();
   let q=play(64,s=>s.mode==='play'&&!s.transit);
   assert.equal(q.id,id,note(q));q=play(.7);
   phase(q,'wait');assert.equal(q.ride,ride,note(q));assert.ok(!q.trial);
   assert(gap(q)>7&&gap(q)<17,note(q));
   return q
 }
 function face(){
   for(let i=0;i<16;i++){
     const q=state(),h=q.whiteHorse,a=Math.atan2(h.x-q.p.x,q.p.z-h.z)-q.yaw;
     const diff=Math.atan2(Math.sin(a),Math.cos(a));
     if(Math.abs(diff)<.029)return;
     look(Math.min(140,Math.max(-140,diff/.00255)),0);step()
   }
   throw Error('转不到白马 '+note(state()))
 }
 function approach(run,near){
    face();
    if(run&&pad)pad.steer(0,-1);
    else{if(run)press('ShiftLeft',true);press('KeyW',true)}
    const q=play(9,v=>gap(v)<=near||v.whiteHorse.phase!=='wait');
    reset();
    return q
 }
 if(pad){
   const panel=api.document.createElement('section');story.actions.options(panel);
   const setting=n=>n.dataset.rule==='handLayout'?n:n.children.map(setting).find(Boolean);
   const b=setting(panel);assert(b);
   for(let k=0;k<4&&story.actions.handLayout!==1;k++)b.click();
   assert.equal(story.actions.handLayout,1)
 }
 async function bridge(known,fromRoad){
   // On the second pass come back with just what the game wrote to disk.
   const stop=145,notes=()=>JSON.stringify([state().id,state().leg,state().ready,state().p,state().mode,state().moment?.phase,state().advantage]);
   const read=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
   function finishRoad(){
     const at=state().id;
     const here=s=>s.ready||s.arrived||s.moment||s.id!==at;
     if(!here(state()))walk(here,70,()=>false);
     if(state().id===at&&state().ready&&!state().moment&&!state().arrived){
       press('KeyE',true);play(5.5,s=>s.moment||s.arrived||s.id!==at);press('KeyE',false)
     }
     if(at!==stop)play(12,s=>s.id!==at&&s.mode==='play'&&!s.transit);
     return state()
   }
   if(fromRoad){
     for(let at=state().id;at<145;at++){
        assert(state().whiteHorse?.mark===at,notes());
        let q=finishRoad();
        assert.equal(q.id,at+1,notes());assert.equal(q.advantage,1,notes());
        assert.equal(read().advantage,1);
        console.log('带路存档',q.id,q.leg,read().advantage,JSON.stringify(q.whiteHorse));
        assert(q.whiteHorse?.mark===at+1,notes())
     }
   }
   reset();story.actions.quit();
   if(!fromRoad){
     const slot={index:events.findIndex(e=>e.id===stop),leg:0,found:1,elapsed:388,chapterTime:141,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
     if(known)slot.advantage=1;
     assert.ok(await picker.select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));picker.op('ApplySave')
   }
   story.actions.continue();story.actions.next();
   const there=play(64,s=>s.mode==='play'&&!s.transit);
   assert.equal(there.id,stop,notes());assert.equal(there.advantage,+known,notes());
   console.log('南桥读入',there.id,there.advantage,there.roadLeft,there.whiteHorse);
   assert.equal(!!there.whiteHorse,known,notes());
   let s=finishRoad();assert.equal(s.moment?.kind,'courser',notes());
   assert.equal(s.moment.knows,known);
   const hand=pad&&require('./tap.cjs')(find,api.innerWidth,api.innerHeight,story);
   const keys=wish=>{
     if(hand)hand.perform(state().moment,wish);
     else for(const key of ['KeyW','KeyE'])press(key,wish.includes(key))
   };
   let steps=0,unlock=0,shoulder=0,progress=0,min=9,knownAt=0,held=0;
   const p=engine.cam.position.clone(),ring=p.clone();
   let sleeve;
   function checkGrip(){
     sleeve??=engine.scene.getObjectByName('解衔铁 · 右袖');
     assert(sleeve,notes());
     const arm=sleeve.parent,bit=arm.parent.getObjectByName('衔铁');
     assert(arm.visible&&bit?.visible,notes());
     bit.localToWorld(ring.set(.132,.008,.034));
     arm.localToWorld(p.set(.012,-.083,.006));
     assert(p.distanceTo(ring)<.001,'解衔时手离开了铁环');
     engine.cam.updateMatrixWorld();
     ring.project(engine.cam);
     assert(Math.max(Math.abs(ring.x),Math.abs(ring.y),Math.abs(ring.z))<1,'手和铁环出了画面');
     // The open end at the elbow must leave the frame, even in portrait.
     const rim=sleeve.geometry.attributes.position;
     sleeve.updateWorldMatrix(true,false);
     for(let j=0;j<rim.count;j++)if(rim.getY(j)>0){
       p.fromBufferAttribute(rim,j).applyMatrix4(sleeve.matrixWorld).project(engine.cam);
       assert(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>1,'袖筒端面入镜')
     }
     held+=dt
   }
   for(let i=0;i<22/dt&&s.moment;i++){
     const m=s.moment;
     assert(!m.failures,notes());
     if(m.phase==='approach'){
       min=Math.min(m.range,min);
       if(known){assert.equal(m.range,1.51);knownAt=Math.max(knownAt,m.toWalk)}
       steps+=m.stride*dt;
     }
     if(m.phase==='bit'){
       unlock+=dt;progress=Math.max(progress,m.progress);
       if(m.progress>.21&&m.progress<.86)checkGrip()
     }
     if(m.phase==='shoulder')shoulder+=dt;
     keys(m.phase==='approach'&&!known?['KeyW']:m.phase==='bit'&&m.age>.81?['KeyE']:[]);
     s=step()
   }
   keys([]);reset();assert(!s.moment,notes());
   if(known)assert(steps>=2.29&&knownAt>=2.39,notes());else assert(!steps&&min<1.66,notes());
   assert(unlock>2.7&&progress>.89&&held>1.15&&shoulder>2.63,notes());
   if(s.id===stop)s=play(12,s=>s.id!==stop);
   if(s.id===646){
     assert.equal(s.advantage,+known,notes());s=finishRoad()
   }
   assert.equal(s.id,146,notes());
   assert.equal(!!s.benefit,known,notes());
   console.log('南桥',known?'认得':'初见',fromRoad?'北坡读档':'旧档',steps.toFixed(2),'米。解衔',unlock.toFixed(2),'倚肩',shoulder.toFixed(2),s.benefit)
 }
 if(process.env.SOUTH_ONLY){
   for(const k of process.env.SOUTH_ONLY.split(','))await bridge(k==='known',false);
   return
 }
 for(const way of (process.env.WHITE_WAY||'call,still,crouch,bolt').split(',')){
   let q=await visit(way==='call');
   const from=q.whiteHorse.at,origin=[q.p.x,q.p.z];
   console.log('北坡',way,origin,'相距',gap(q),q.roadside);
   if(way==='call'){
      if(pad){
        const b=find('stHand').children.find(b=>b.dataset.key==='KeyN'&&!b.hidden);
        assert(b&&!b.dataset.wait,note(q));
        assert.match(b.textContent,/唤白马/);
        assert.match(q.roadside,/唤白马/)
      }else assert.match(q.roadside,/N/);
      tap('KeyN');
   }else if(way==='still'){
      q=approach(false,4.48);phase(q,'wait');
      assert(!q.crouch&&gap(q)<5.2,note(q));
   }else if(way==='crouch'){
      tap('KeyC');q=step();assert(q.crouch,note(q));
      q=approach(false,5.88);phase(q,'wait');
   }else if(way==='bolt'){
      q=approach(true,2.65);phase(q,'bolt');assert(!q.trial,note(q));
      q=play(9,s=>s.whiteHorse.phase==='wait');phase(q,'wait');
      assert(q.whiteHorse.at>from+6&&!q.trial,note(q));
      walk(s=>gap(s)<5,18,()=>false);face()
   }else throw Error('未知接近方式 '+way);
   q=play(3.5,s=>s.whiteHorse.phase==='lead');
   phase(q,'lead');assert(q.trial&&q.advantage,note(q));
   const waiting=play(6,s=>s.whiteHorse.waiting);
   assert(waiting.whiteHorse.waiting,note(waiting));
   q=play(2.23);phase(q,'lead');
   assert.equal(q.whiteHorse.at,waiting.whiteHorse.at,note(q));
   assert(Math.abs(q.whiteHorse.eye)>.72,note(q));
   assert.equal(q.whiteHorse.speed,0,note(q));
   assert(gap(q)<15.5,note(q));
   if(q.crouch){tap('KeyC');step()}
   const back=q.whiteHorse.at;
   // On a pass-through marker the game can begin the next leg on
   // the very step that reached it. Observe travel before a new origin.
   let last=q.whiteHorse,peak=back,frames=0;
   const length=walk(s=>{
     if(s.id===id){
       assert(s.whiteHorse,note(s));
       const h=s.whiteHorse;
       const shift=Math.hypot(h.x-last.x,h.z-last.z);
       assert(shift<9.2*dt+.001,note(s));
       peak=Math.max(peak,h.at);frames++;last=h
     }
     return s.id!==id||s.ready||s.arrived
   },65,()=>false);
   q=state();
   console.log('北坡终点',q.id,q.leg,peak,last.phase,'帧数',frames,'下一路',note(q));
   assert(peak>back+11,note(q));
   assert.equal(q.shotCount,0);
   assert(q.ready||q.arrived||q.id===143,note(q));assert(q.trial||q.advantage,note(q));
   if(q.id===143)assert(q.whiteHorse?.mark===143,note(q));
   console.log('等人',back.toFixed(2),'跟上',length.toFixed(2),'米',last.phase,peak);
   const stats=reset();if(pad)assert.deepEqual(stats.unavailable,{});
   if(way==='call'&&process.env.SOUTH_BRIDGE)await bridge(true,true)
 }
};
