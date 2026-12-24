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
const hall={row:[669,1212,0,0,0,'大宫门'],visual:{traverse:f=>f(panel)}};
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
for(const invalid of ['--','----n','---z',1,null,['n','s','-','-']]){
  const edit=JSON.parse(old);edit.slot.pack.leaves=invalid;
  assert.throws(()=>codec.decode(JSON.stringify(edit)))
}
console.log('大宫门，门扇遇人停下、让路后继续，门轴与遮挡一致。新旧存档方向往返、异常数据 6 项通过');
