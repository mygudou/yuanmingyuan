'use strict';
const assert=require('node:assert/strict');
module.exports=function westbell(engine,api){
 const {story,cam,nav}=engine;
 const {start,play,look,press,tap,walk,reset,state,select,step,dt,pad,find}=require('./roam.cjs').pilot(engine,api);
 const save=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
 const visit=name=>{
    const point=story.actions.chartSites().find(o=>o.name.includes(name)&&o.name.includes('西桥'));
    assert.ok(point,name+' 不在地名簿');
    const mark=select(point.px,point.py,point.name);
    assert.equal(mark.name,point.name);assert(mark.gap<1.45);
    assert(walk(s=>!s.chart)>0);
    assert.equal(state().id,0);assert.equal(state().p.hp,100);
    assert(state().bridge.active);
    return point
 };
 const face=(X,Y,Z,fire=false)=>{
   for(let i=0;i<35;i++){
     const s=state();
     const v=cam.position.clone().set(X,Y,Z);
     const aim=Math.atan2(X-s.p.x,s.p.z-Z)-s.yaw;
     const angle=Math.atan2(Math.sin(aim),Math.cos(aim));
     const o=v.project(cam),k=Math.tan(cam.fov*Math.PI/360),scale=1-s.ads*.63;
     const dx=Math.abs(angle)>1.21?angle:Math.atan(o.x*k*cam.aspect);
     const dy=Math.abs(angle)>1.21?0:Math.atan(.1*k)-Math.atan(o.y*k);
     const cap=v=>Math.max(-136,Math.min(136,v));
     look(cap(dx/(.00255*scale)),cap(dy/(.00226*scale)));step();
     if(Math.abs(dx)+Math.abs(dy)<.004&&i>=4&&(!fire||state().target))break
   }
   play(.18)
 };
 const use=verb=>{
   if(verb==='dial')assert(state().bridge.ring!=null);
   else assert.equal(state().bridge.action,verb);
   tap(verb==='dial'?'KeyY':'KeyU');play(.1);reset()
 };
 function reopen(){
   const before=save();reset();story.actions.quit();story.actions.continue();
   story.actions.next();play(26,s=>s.mode==='play');
   if(state().moment){
     assert(!pad);press('KeyE',true);play(9,s=>!s.moment);press('KeyE',false)
   }
   play(.26);assert.equal(state().dial,before.pack.dial);
   assert.equal(state().id,0);
   assert.deepEqual([state().p.hp,state().stock],[before.pack.hp,before.pack.reserve]);
 }
 function one(from,how){
   start();tap('KeyX');play(.55);assert.equal(state().fork.id,4);
   const first=from?'成安':'罗平',second=from?'罗平':'成安',prefix=from?'cheng':'luo';
   const initial=save();
   const middle=how==='bridge';
   if(middle){
     select(620,1156.96,'御河西桥');
     walk(s=>!s.chart);
     const v=state();
     assert(Math.abs(v.p.x-620)<1.1&&Math.abs(v.p.z-1157)<3.4,JSON.stringify(v.p))
   }else visit(first);
   play(.79);
   assert.equal(state().dial,undefined);assert.deepEqual(save(),initial);
   let q=state().bridge;
   if(how==='word'||how==='change'){
     face(...[q.cast[from][0],q.cast[from][1]+1.37,q.cast[from][2]]);
     use('listen');assert.equal(state().dial,prefix);
     assert.equal(save().pack.dial,prefix);
     if(how==='word'){
       if(!pad&&!from)reopen();
       visit(second);q=state().bridge;
       face(q.cast[1-from][0],1.37,q.cast[1-from][2]);
       use('deliver')
     }
   }
   if(how==='hand'||how==='change'){
     face(...q.pins[from].slice(0,3));use('dial')
   }
   if(how==='shot'||middle){
     press('Aim',true);play(.6);
     face(...q.pins[1-from].slice(0,3),true);
     assert(state().target,'铜片没入准星');
     tap('Fire');play(.21);press('Aim',false);reset();
     assert.equal(state().shotCount,1);assert.equal(state().shotHits,1);
     assert(state().bridge.flinch.some(v=>v>0),'近响没有反应');
     assert(state().bridge.pins[1-from][5]);assert(!state().bridge.pins[from][5])
   }
   const outcome=how==='shot'||middle?(from?'luo':'cheng')+'/shot':prefix+'/'+(how==='change'?'hand':how);
   const after=state();
   assert.equal(after.dial,outcome);
   assert(!after.bridge.reply);
   const recorded=save();assert.equal(recorded.pack.dial,outcome);delete recorded.pack.dial;
   assert.deepEqual(recorded,initial,'记下口信时改变了上一路标的伤量、补给或任务');
   let dist=0,last=after.bridge.cast[1],crossed=false;
   for(let j=0;j<23/dt;j++){
     let v=step();
     const at=v.bridge.cast[1],length=Math.hypot(at[0]-last[0],at[2]-last[2]);
     assert(length<=dt*3.37,'过桥时瞬移');
     assert(nav.clear(at[0],at[2],at[1],.31),'踏入水里');
     if(middle)assert(Math.hypot(v.p.x-at[0],v.p.z-at[2])>.65,'过桥穿过了人');
     if(at[2]>=1155&&at[2]<=1159){crossed=true;assert(Math.abs(at[0]-620)<.87)}
     dist+=length;last=at;
     if(v.bridge.settled)break
   }
   assert(crossed&&state().bridge.settled&&state().bridge.reply&&dist>30);
   assert(state().bridge.pins.every(q=>q[4]>.9&&q[3]===1));
   if(Math.hypot(state().p.x-604.3,state().p.z-1162.2)>3.8)visit('师徒');
   play(19);use('take');assert.equal(state().dial,outcome+'/kept');
   assert.equal(save().pack.dial,state().dial);
   play(.62);assert(!state().bridge.action);
   const kept=save();
   if(state().bridge.ring!=null){
     const i=state().bridge.ring;
     use('dial');assert(state().bridge.pins[i][6]>.42);
     assert.equal(state().dial,outcome+'/kept');assert.deepEqual(save(),kept)
   }
   if(!from&&how==='word'&&!pad)reopen();
   console.log('西桥',middle?'桥中央':first,how,'通过',state().dial);
   if(pad)assert(!reset().missing)
 }
 if(!pad)require('./bridgepass.cjs')(engine);
 const list=process.env.WEST_CASES||'0word,1word,0shot,1shot,0hand,1hand,0change,0bridge';
 for(const test of list.split(','))one(Number(test.charAt(0)),test.slice(1))
}
