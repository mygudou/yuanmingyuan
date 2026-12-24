// 只读检查台本、路线、寻驾与存档。运行方式见 README.md。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = ['chronicle','voices','threads9','threads17','campaign_routes','extended_routes','outposts','director','raiders','memory','checkpoints']
  .map(name => fs.readFileSync(path.join(__dirname,name+'.js'),'utf8')).join('\n');
const {route,events,chapters,meters,traveled,royal,transfer,record} = vm.runInNewContext(
  source+'\n;({...planJourney(CAMPAIGN_LOOPS),transfer:makeCampaignTransfer,record:gardenRecord})',
  Object.create(null), {timeout: 5000});
assert.ok(route.length>events.length && route.length===traveled.length);
assert.equal(chapters.length,24);
// 寻驾段（前 15 章）每章只走一条支线，接驾后保留全部任务点。
assert.equal(events.length,211);
assert.ok(!events.some(e=>['rescue','guard','loot','exit'].includes(e.obj)));
assert.equal(royal,108);
assert.equal(events[royal].id,185);
assert.equal(events.filter(e=>e.entry).length,33);
for(const [i,c] of chapters.entries())assert.equal(events.slice(c.first,c.limit).filter(e=>e.entry).length,i<15?1:2);
// 场景按台本编号查找：福海划船、靠岸与终局的任务点必须保留。
for(const id of [4,109,110,111,185,262,270,275,281,282,286,287])assert.ok(events.some(e=>e.id===id),'台本 '+id);
assert.equal(events.filter(e=>e.obj==='royal').length,1);
assert.equal(events[royal].arc,14);
const script=id=>events.find(e=>e.id===id);
const tactics=new Set(['pass','hold','raid','hunt','slip','sign','push','gallop','device']);
for(const [i,t] of events.entries()){
  assert(tactics.has(t.siegeMode),'缺少分场 '+t.id);
  assert(t.count<=t.enemies.length,'出场点不足 '+t.id);
  if(t.entry)assert.equal(t.entry.siegeMode,'device');
  if(t.device)assert(t.device==='flag'&&t.waves>1);
  if(t.siegeMode==='gallop')assert(!t.onFoot&&t.waves===1);
  if(t.siegeMode==='slip')assert.equal(t.kind,'sneak');
  if(t.picket)assert(t.picket<=t.count&&!t.entry?.picket);
  if(t.obj==='fuse'||t.obj==='royal')assert(!['pass','gallop','push'].includes(t.siegeMode));
  if(i>royal)assert(!t.onFoot);
}
assert.equal(script(0).siegeMode,'hold');
assert.equal(script(4).siegeMode,'slip');
assert.equal(script(12).device,'flag');
assert.equal(script(20).siegeMode,'push');
assert.equal(script(24).siegeMode,'hold');
assert.equal(script(27).siegeMode,'slip');
for(const id of [282,283,285,286])assert.equal(script(id).siegeMode,'gallop');
for(const c of chapters)assert.equal(c.stops,events.slice(c.first,c.limit).filter(t=>t.entry).length);
assert.equal(events.at(-1).obj,'dispatch');
assert.equal(events.at(-1).id,287);
assert.equal(chapters[0].first,0);
for(let i=0;i<chapters.length;i++){
  const c=chapters[i];
  assert.ok(c.name&&c.clue&&c.orders&&c.place);
  assert.equal(c.limit,chapters[i+1]?.first??events.length);
  assert.ok(c.limit>c.first && events.slice(c.first,c.limit).every(e=>e.arc===i));
}
for(let i=0;i<route.length;i++){
  assert.ok(route[i].slice(0,2).every(Number.isFinite));
  if(i)assert.ok(traveled[i]>=traveled[i-1]);
}
assert.ok(Number.isFinite(meters) && traveled.at(-1)===meters);
const slot={pack:record(),leg:0,index:0,found:0,elapsed:0,kills:0,saved:0,loot:0,safe:100,marks:0,ride:false,weapon:'rifle',streak:0,chapterTime:0,completed:false};
let best=0,checks=0,previous=0;
const check=transfer({events,chapters,read:()=>({slot,best}),accept:()=>assert.fail('unexpected write')});
function verifySave(){
  const decoded=check.decode(check.encode());
  assert.equal(decoded.best,best);
  assert.deepEqual({...decoded.slot},slot);
  checks++;
}
for(const [id,e] of events.entries()){
  assert.ok(id===0||e.id>events[id-1].id,'台本编号递增 '+id);
  assert.ok(e.i>previous&&e.i<route.length,'节点顺序 '+id);
  const [x,z]=route[e.i];
  assert.ok(Math.hypot(e.x-x,e.z-z)<.01,'坐标 '+id);
  assert.ok(e.caption&&e.interact&&e.name&&/^[^|]+\|[^|]+$/u.test(e.line),'对白 '+id);
  if(e.obj==='fuse')assert.ok(e.afterFuse,'断火后动作 '+id);
  if(e.count)assert.ok(e.waves>0&&e.enemies.length>0&&e.count<=6,'出场点 '+id);
  slot.index=id;best=e.arc;slot.ride=id>royal;
  if(e.id===0||e.id===4||e.id===5||e.id===6||e.id===12){
    // Both branches still use their original checkpoint number.
    for(const north of ['foot','hoof','foot/desk','hoof/desk',0,'yes','foot/desk/hoof',null,[],{x:695}]){
      const raw=JSON.parse(check.encode());
      raw.slot.pack.north=north;
      if(e.id===12&&['foot','hoof','foot/desk','hoof/desk'].includes(north))
        assert.equal(check.decode(JSON.stringify(raw)).slot.pack.north,north);
      else assert.throws(()=>check.decode(JSON.stringify(raw)));
    }
  }
  if([12,18,19,20,24].includes(e.id)){
    for(const [code,helped,north,valid] of [
      ['call',true,'hoof',true],['near',true,'foot/desk',true],
      ['near',false,'hoof'],['call',true],['near',null,'foot'],['!',true,'foot'],
      [0,true,'hoof'],['',true,'hoof'],['call/near',true,'hoof'],[['call'],true,'hoof']
    ]){
      const raw=JSON.parse(check.encode()),k=raw.slot.pack;
      if(north)k.north=north;
      if(helped!=null)k.firstRide=helped?{from:0,helped,method:'hand'}:{from:0,helped};
      k.willow=code;
      if(valid&&e.id>=19)assert.equal(check.decode(JSON.stringify(raw)).slot.pack.willow,code);
      else assert.throws(()=>check.decode(JSON.stringify(raw)))
    }
  }
  if(e.id===12){
    for(const [north,porch,valid] of [
      ['hoof',[66980,114812],true],['foot/desk',[66932,113250],true],
      ['hoof/desk',[66820,114612]],['foot',[0,113450]],['foot',[66425,115900]],
      ['foot',[66666.5,114300]],['hoof','abc'],['foot',null],['foot',[66280,113325,0]],
      [null,[66980,114812]]
    ]){
      const raw=JSON.parse(check.encode());
      raw.slot.pack.porch=porch;
      if(north)raw.slot.pack.north=north;
      if(valid)assert.deepEqual([...check.decode(JSON.stringify(raw)).slot.pack.porch],porch);
      else assert.throws(()=>check.decode(JSON.stringify(raw)))
    }
  }
  if(e.entry){
    assert.ok(e.entry.i>events[id-1].i&&e.entry.i<e.i);
    assert.deepEqual([...route[e.entry.i]],[e.entry.x,e.entry.z]);
    assert.ok(e.entry.enemies.length>=e.entry.count);
    slot.leg=1;verifySave();slot.leg=0;slot.kills+=e.entry.count;
  }
  if(chapters[best].first===id)slot.chapterTime=0;
  verifySave();
  const dt=Math.ceil((traveled[e.i]-traveled[previous])/3+e.count*2+1);
  slot.chapterTime+=dt;slot.elapsed+=dt;previous=e.i;
  if(e.obj==='trace'||e.obj==='dispatch')slot.marks++;
  if(e.count)slot.kills+=Math.min(e.count,e.enemies.length)*e.waves;
}
slot.completed=true;verifySave();
assert.equal(slot.saved,0);
assert.equal(JSON.parse(check.encode()).version,6);
function legacySlot(){const {pack,...old}=slot;return old}
const example=JSON.parse(check.encode());
for(const patch of [{leg:1},{leg:-1},{found:64},{index:-1},{elapsed:-1},{safe:101},{saved:9999},{kills:1e9},{weapon:'invalid'},{unknown:1}]){
  assert.throws(()=>check.decode(JSON.stringify({...example,slot:{...example.slot,...patch}})));
}
assert.throws(()=>check.decode(JSON.stringify({...example,version:-1})));
assert.throws(()=>check.decode('{'));
for(const found of [0,1,3,7,15,31,63]){
  const f=JSON.parse(JSON.stringify(example));f.slot.found=found;
  assert.equal(check.decode(JSON.stringify(f)).slot.found,found)
}
// Earlier 4.x saves may have defeated all enemies at a gate now crossed on horseback.
const oldEnd=JSON.parse(JSON.stringify(example));oldEnd.slot.kills=1069;
assert.equal(check.decode(JSON.stringify(oldEnd)).slot.kills,1069);
const legacy=JSON.parse(JSON.stringify(example));legacy.version=2;delete legacy.slot.leg;delete legacy.slot.pack;
assert.equal(check.decode(JSON.stringify(legacy)).slot.leg,0);
// 第 3 版（283 个任务点）的存档：停在已省去的支线里，就移到本站；击退数按新上限截取。
const v3=(index,leg,kills)=>JSON.stringify({game:example.game,version:3,chapter:1,best:0,
  slot:{...legacySlot(),index,leg,kills,streak:kills,marks:0,elapsed:60,chapterTime:60,completed:false}});
let moved=check.decode(v3(9,1,999)).slot;
assert.equal(events[moved.index].id,12);assert.equal(moved.leg,0);assert.ok(moved.kills<999&&moved.streak===moved.kills);
moved=check.decode(v3(4,1,3)).slot;
assert.equal(events[moved.index].id,4);assert.equal(moved.leg,1);assert.equal(moved.kills,3);
assert.throws(()=>check.decode(v3(283,0,0)));
console.log('另含 '+events.filter(e=>e.entry).length+' 处前哨，旧存档迁移检查通过');
console.log('检查通过　'+chapters.length+' 章　'+events.length+' 个任务点　'+Math.round(meters)+' 米　'+checks+' 次存档往返');

// Road opportunities must survive an interrupted trip. A missed opportunity
// retains the original route. A success changes the specified later objective.
const gameRules=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'passage.js'),'utf8')+
 '\n;({gardenAction,gardenConsequence,GARDEN_TACTICS,ROAD_STAKES})',Object.create(null));
const {gardenAction,gardenConsequence,GARDEN_TACTICS,ROAD_STAKES}=gameRules;
assert.equal(GARDEN_TACTICS.length,chapters.length);
assert.equal(new Set(GARDEN_TACTICS).size,chapters.length);
assert.equal(ROAD_STAKES.length,chapters.length);
const payoffs=[24,50,62,74,86,109,113,135,146,154,159,172,185,197,209,221,229,244,251,268,275];
assert.deepEqual([...events].filter(t=>gardenConsequence({...t},true)).map(t=>t.id),payoffs);
for(const id of payoffs){
  const t={...script(id)},before=JSON.stringify(t);
  assert.equal(gardenConsequence(t,false),undefined);
  assert.equal(JSON.stringify(t),before);
  assert.ok(gardenConsequence(t,true));
  assert.notEqual(JSON.stringify(t),before);
  assert.ok(t.count>0&&t.count<=script(id).count&&t.waves>0&&t.waves<=script(id).waves);
}
for(const {entry} of events.filter(t=>t.entry)){
  assert.equal(gardenAction(entry,1,true),'work');
  assert.equal(gardenAction(entry,1,false),'pass')
}
for(const [id,kind] of [[18,'pass'],[19,'pass'],[4,'tap'],[23,'tap'],[26,'look'],[24,'listen'],[89,'cut'],[185,'mount'],[287,'tap']])
 assert.equal(gardenAction(script(id),0,false),kind);
assert.equal(gardenAction({...script(23),rung:true},0,false),'pass');
assert.equal(gardenAction({...script(89),extinguished:true},0,false),'pass');
assert.equal(gardenAction({...script(92),wet:true},0,false),'tap');
const bank={...example,slot:{...example.slot,advantage:1}};
assert.equal(check.decode(JSON.stringify(bank)).slot.advantage,1);
for(const bad of [2,-1,'1',true])assert.throws(()=>check.decode(JSON.stringify({...bank,slot:{...bank.slot,advantage:bad}})));
console.log('分章打法、交互与奖励检查通过　'+payoffs.length+' 处后续关口');

const v4={...example,version:4,slot:legacySlot()};
const migrated=check.decode(JSON.stringify(v4)).slot;
assert.equal(migrated.index,210);assert.equal(migrated.completed,true);
assert.deepEqual(migrated.pack,record());
const oldKit={...slot.pack};delete oldKit.refill;delete oldKit.salvaged;
const oldFile={...example,version:5,slot:{...slot,pack:oldKit}};
assert.deepEqual(check.decode(JSON.stringify(oldFile)).slot.pack,slot.pack);
assert.throws(()=>check.decode(JSON.stringify({...oldFile,slot:{...slot,pack:{...oldKit,salvaged:100}}})));
for(const patch of [{refill:-1},{refill:337},{refill:2.5},{salvaged:1},{salvaged:-1},{smokeWait:40},{smokeWait:-.1},{smokeWait:null},{recall:-1},{recall:16777216},{reserve:100},{loadLong:2},{loadShort:-1},{cloth:99},{hp:-2},{shots:1,hits:2},{supplied:99},{unknown:1},{fallen:[-1]},{fallen:['1']},{fallen:[0],witness:[['not-found']]},{fallen:[0],witness:[['scroll','tug',2]]},{silver:-1},{noise:101},{reinforced:24}]){
 assert.throws(()=>check.decode(JSON.stringify({...example,slot:{...slot,pack:{...slot.pack,...patch}}})));
}
// Visit every historical index. Both branches of every remaining v4
// checkpoint must survive, including the continue-after-landing boundary.
let migratedCount=0;
function importOld(version,index,leg,expected){
 const sample={...legacySlot(),index,leg,completed:false,kills:0,marks:0,streak:0,elapsed:127,chapterTime:12};
 if(version===2)delete sample.leg;
 const c=events[expected].arc;
 const copy=check.decode(JSON.stringify({...example,chapter:c+1,best:c,slot:sample,version}));
 assert.equal(copy.slot.index,expected);
 const n=events[expected];
 const waiting=n.entry&&(version===2||leg||version===3&&n.id!==index);
 assert.equal(copy.slot.leg,+!!waiting);
 assert.equal(copy.best,c);assert.equal(copy.slot.elapsed,127);assert.deepEqual(copy.slot.pack,record());
 migratedCount++;
}
for(let i=0;i<=282;i++){
 const expected=events.findIndex(e=>e.id>=i);
 importOld(2,i,1,expected);importOld(3,i,0,expected);importOld(3,i,1,expected)
}
for(let i=0;i<events.length;i++){
 importOld(4,i,0,i);if(events[i].entry)importOld(4,i,1,i)
}
console.log('第 6 版存档兼容第 2、3、4、5 版，保留第 5 版物品，共',migratedCount,'组旧版位置');
require('../pace/musket.cjs');
require('../pace/patrol.cjs');
require('../pace/cornerpost.cjs');
require('../pace/restpost.cjs');
require('../pace/morale.cjs');

require('../pace/stealth.cjs');
require('../pace/encounters.cjs');
require('../pace/plunder.cjs');
require('../pace/roads.cjs');
require('../pace/quiet.cjs');
require('../pace/escort.cjs');
require('../pace/crossing.cjs');
require('../pace/moments.cjs');
require('../pace/memory.cjs');
require('../pace/sound.cjs');
