'use strict';
// Walkers, rendered leaf frames and cover must use the same angle.
// Also exercise the strict slot reader with and without the new entry.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=['raiders','memory','checkpoints','doorway'].map(n=>fs.readFileSync(__dirname+'/../campaign/'+n+'.js','utf8')).join('\n');
const {makeGardenLeaves,gardenRecord,makeCampaignTransfer}=vm.runInNewContext(source+'\n;({makeGardenLeaves,gardenRecord,makeCampaignTransfer})');
const {events,chapters}=require('./route.cjs').journey();
const slot={index:0,leg:0,found:0,elapsed:12,chapterTime:12,kills:0,saved:0,loot:0,safe:100,marks:0,ride:false,weapon:'rifle',streak:0,completed:false,pack:gardenRecord()};
const codec=makeCampaignTransfer({events,chapters,read:()=>({slot,best:0}),accept:()=>assert.fail()});
const old=codec.encode();
const panel={userData:{leafId:0},rotation:{y:0},updateMatrix(){}};
const loops=[-1,1].map(ringSide=>({userData:{ringSide},parent:{parent:panel},rotation:{x:0},updateMatrix(){}}));
const hall={row:[669,1212,0,0,0,'大宫门'],visual:{traverse:f=>{f(panel);loops.forEach(f)}}};
const leaf={id:0,side:-1,w:.802,d:.18,hinge:663.618,origin:1212.0475};
const gate=makeGardenLeaves({mainLeaves:[leaf]},{active:[hall]});
gate.restore(codec.decode(old).slot.pack.leaves);
const p={x:leaf.x,z:1213.42,y:.64},closed=leaf.x;
assert.equal(gate.near(p,0),leaf);
assert(!gate.near(p,Math.PI));assert(!gate.near({...p,z:1218},0));
for(const quiet of [false,true]){
 for(const dir of [-1,1]){
   gate.restore();
   const actor={...p,z:leaf.origin-dir*1.4};
   const who=gate.near(actor,dir===-1?0:Math.PI);
   slot.pack.leaves=gate.push(who,actor,quiet);
   const word=codec.decode(codec.encode()).slot.pack.leaves;
   assert.equal(word,dir<0?'n---':'s---');
   const man={x:closed+.22,z:leaf.origin+dir*1.1,hp:100};
   gate.tick(2.6,actor,null,[man]);
   const first=leaf.angle;
   assert(Math.abs(first)<1.49);
   gate.tick(.7,actor,null,[man]);assert.equal(leaf.angle,first);
   for(let i=0;i<36;i++){
     gate.tick(.06,actor,null,[]);
     assert.equal(leaf.angle,panel.rotation.y);
     assert(Math.abs(Math.hypot(leaf.x-leaf.hinge,leaf.z-leaf.origin)-leaf.w)<1e-9)
   }
   assert(Math.abs(leaf.angle)>1.56);
   assert(dir*(leaf.z-leaf.origin)>.79);
   assert(!gate.near(actor,dir<0?0:Math.PI));
   const end=leaf.angle;
   gate.restore();assert.equal(leaf.x,closed);assert.equal(Math.abs(leaf.angle),0);
   gate.restore(word);assert.equal(leaf.angle,end);
 }
}
// The far side of a swung leaf can be drawn back. Keep the other
// panels, the guard's position, the horse and the saved door mark intact
// until the latch actually arrives in its socket.
let closures=0;
for(const side of [-1,1])for(const dir of [-1,1])for(const quiet of [false,true]){
 for(const actor of ['guard','horse','self'])for(const dt of [.016,.04,.064,.102]){
    leaf.side=side;
    let code=(dir<0?'n':'s')+'s-n';gate.restore(code);
    const out={x:leaf.hinge-side*.77,z:leaf.origin+dir*2.28,y:.64};
    const a=Math.atan2(leaf.hinge-out.x,out.z-leaf.origin-dir*1.35);
    assert.equal(gate.key(gate.near(out,a)),'shut-0');
    assert.equal(gate.near(out,a+Math.PI),undefined);
    assert.equal(gate.near({...out,z:leaf.origin+dir*.75},a),undefined);
    assert.equal(gate.near({...out,x:leaf.hinge+side*.26},a),undefined);
    const before=leaf.angle,was=code;
    code=gate.push(leaf,out,quiet,code);
    let clicks=0;
    const land=(q,low)=>{assert.equal(low,quiet);assert.equal(q,leaf);code=gate.latch(q,code);clicks++};
    const obstacle={x:leaf.hinge-side*1.13,z:leaf.origin+dir*.79,hp:100};
    const close=()=>gate.tick(dt,actor==='self'?obstacle:out,actor==='horse'?obstacle:null,actor==='guard'?[obstacle]:[],land);
    for(let i=0;i*dt<2.74;i++)close();
    assert.equal(clicks,0);assert.equal(code,was);assert(Math.abs(leaf.angle)>.16);
    assert.equal(gate.near(out,a),undefined);
    const blocked=leaf.angle;
    assert(Math.abs(blocked)<Math.abs(before));
    for(let i=0;i<7;i++)close();
    assert.equal(leaf.angle,blocked);assert.equal(panel.rotation.y,blocked);
    for(let i=0;i*dt<2.4;i++){
       const old=Math.abs(leaf.angle);gate.tick(dt,out,null,[],land);
       assert(Math.abs(leaf.angle)<=old);assert.equal(panel.rotation.y,leaf.angle)
    }
    assert.equal(code,'-s-n');assert.equal(clicks,1);assert.equal(Math.abs(leaf.angle),0);
    slot.pack.leaves=code;const saved=codec.decode(codec.encode());
    assert.equal(saved.slot.pack.leaves,code);
    gate.restore(was);assert.equal(leaf.angle,before);
    gate.restore(code);assert.equal(Math.abs(leaf.angle),0);
    const other={x:leaf.hinge-side*leaf.w,z:leaf.origin+dir*1.31,y:.64};
    assert.equal(gate.key(gate.near(other,dir<0?Math.PI:0)),'gate-0');
    closures++
 }
}
// The rings project forward from their doors. At arm's length a ray
// through the correct ring can meet the opposite leaf a hand behind.
const doors=[-1,1].map((side,id)=>({...leaf,side,id,center:664.8,hinge:664.8+side*leaf.w*2}));
const pair=makeGardenLeaves({mainLeaves:doors},{active:[]});
pair.restore();
let pickedRing=0;
for(const t of doors)for(const face of [-1,1]){
  for(const d of [.511,.582,.73,1.18,1.54])for(const at of [.18,.57,.815,.941]){
    const p={x:t.center+t.side*at,z:t.origin+face*d,y:.64};
    const ax=t.center+t.side*.25-p.x,az=face*(d-.239);
    const found=pair.near(p,Math.atan2(ax,az));
    assert.equal(found?.id,t.id,[at,face,d,t.id]);
    assert(!pair.near(p,Math.atan2(-ax,-az)));
    pickedRing++
  }
}
console.log('近看铜环',pickedRing,'里外两面各两扇，指哪只环提哪只');
let taps=0;
for(const side of [-1,1])for(const dt of [.016,.04,.064,.102]){
   gate.restore();
   const at={x:leaf.x,z:leaf.origin+side*1.16,y:.64};
   assert(gate.knock(leaf,at));assert(!gate.knock(leaf,at));
   const picked=loops.find(m=>m.userData.ringSide===side);
   const fixed=loops.find(m=>m!==picked);
   let t=0,falls=0,peak=0;
   for(let i=0;t<1.265;i++){
      t+=dt;
      gate.tick(dt,at,null,[],()=>assert.fail('敲门不能改变存档'),q=>{
         assert.equal(q,leaf);assert(t>=.638-1e-6&&t<=.638+dt);falls++
      });
      assert.equal(Math.abs(leaf.angle),0);assert.equal(fixed.rotation.x,0);
      assert(picked.rotation.x*side<=0);peak=Math.max(peak,Math.abs(picked.rotation.x))
   }
   assert.equal(falls,1);assert(peak>1.16);
   assert.equal(picked.rotation.x,0);
   assert(gate.knock(leaf,at));gate.tick(.31,at,null,[]);
   gate.restore('s-n-');assert.equal(picked.rotation.x,0);
   assert(!gate.knock(leaf,at));gate.tick(.81,at,null,[],null,()=>assert.fail());
   taps++
}
console.log('门环',taps,'两侧独立，触板一次，未改门扇，重开消除余响');
let exchanges=0;
for(const side of [-1,1])for(const dt of [.016,.04,.064,.102]){
 for(const action of ['wait','double','walk','open','shot','stop','pose','load','away','dead','bayonet','alarm']){
   gate.restore();
   leaf.center=leaf.hinge-2*leaf.side*leaf.w;
   const at={x:leaf.center+leaf.side*.25,z:leaf.origin-side*1.03,y:.64};
   const door={door:leaf,sill:true,face:side};
   const man={x:at.x+side*.155,z:leaf.origin+side*.87,y:.64,inquiry:door,hp:100};
   assert(!gate.answer({...man,z:at.z},door));
   assert(!gate.answer({...man,x:at.x-2},door));
   const ring=gate.answer(man,door);
   assert(ring);assert(!gate.answer(man,door));
   const struck=loops.find(m=>m.userData.ringSide===side);
   const other=loops.find(m=>m!==struck);
   const hits=[];
   const strike=(q,f,echo)=>{assert.equal(q,leaf);hits.push([f,echo])};
   const tick=()=>gate.tick(dt,at,null,[man],()=>assert.fail('回敲不能自行关门'),strike);
   while(ring.age<.31)tick();
   assert(Math.abs(struck.rotation.x)>.84&&other.rotation.x===0);
   if(action==='double')assert(gate.knock(leaf,at));
   if(action==='walk')at.x+=17;
   if(action==='open')assert.match(gate.push(leaf,at,true),/^[ns]---$/);
   if(action==='shot')man.stun=.8;
   if(action==='stop')man.warning=1;
   if(action==='pose')door.sill=false;
   if(action==='load')gate.restore();
   if(action==='away')man.inquiry=null;
   if(action==='dead')man.hp=0;
   if(action==='bayonet')man.bash=1;
   if(action==='alarm')man.alarm=true;
   for(let i=0;i*dt<1.8;i++)tick();
   assert.equal(struck.rotation.x,0);assert.equal(other.rotation.x,0);
   assert.deepEqual(hits,action==='double'?[[side,true],[-side,false]]:
      action==='wait'||action==='walk'?[[side,true]]:[],action);
   if(action!=='open')assert.equal(Math.abs(leaf.angle),0);
   else{
     assert(Math.abs(leaf.angle)<1.64);
     for(let i=0;i*dt<2;i++)gate.tick(dt,at,null,[],null,()=>assert.fail());
     assert(Math.abs(leaf.angle)>1.64)
   }
   exchanges++
 }
}
console.log('门背回敲',exchanges,'两面各自落环。推开、惊动、读档能打断，绕路不打断。');
assert.equal(closures,96);console.log('回身带门',closures,'次，脚步、马、人、门环、首尾帧与存档一致');
for(const invalid of ['--','----n','---z',1,null,['n','s','-','-']]){
  const edit=JSON.parse(old);edit.slot.pack.leaves=invalid;
  assert.throws(()=>codec.decode(JSON.stringify(edit)))
}
console.log('大宫门，门扇遇人停下、让路后继续，门轴与遮挡一致。新旧存档方向往返、异常数据 6 项通过');
