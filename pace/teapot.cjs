'use strict';
// Visit the three stands in every order. A drink needn't lead to an errand.
// Returning the chipped bowl is an ending in its own right.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const text=['raiders','memory','shoe','album','checkpoints','tinker','tea','answerboat','ramble'].map(k=>fs.readFileSync(__dirname+'/../campaign/'+k+'.js','utf8')).join('\n');
const {t,ride,valid,record}=vm.runInNewContext(text+'\n;({t:GardenTea,ride:GardenRamble,valid:validGardenRecord,record:gardenRecord})');
const key=q=>[q.visited,q.bowl].join('/');
const states=new Map(),figures=new Set(),names=new Set();
const queue=[t.blank()];
let turns=0;
while(queue.length){
  const now=queue.shift();
  if(states.has(key(now)))continue;
  states.set(key(now),now);assert(t.valid(now));
  const copy=JSON.stringify(now);
  for(const stop of t.stands){
    const site=t.site(stop,now);
    assert.equal(site.tea,stop.bit);assert(site.aliases.includes('弹药'));names.add(site.name);
    assert(Math.abs(Math.hypot(site.px-stop.x,site.py-stop.z)-2.49)<.001);
    assert.equal(t.offer(stop,now,false).act,'drink');
    const after=t.next(stop,now,'drink');
    assert.equal(after.bowl,now.bowl);assert(after.visited&stop.bit);
    assert(t.answer(stop,after).startsWith(stop.who+'|'));
    assert.equal(JSON.stringify(now),copy);queue.push(after);
    const offer=t.offer(stop,after,true);
    for(const action of ['talk','take','give','fix','repeat']){
       const next=t.next(stop,after,action);
       if(action!=='talk'&&action!==offer.act){assert.equal(next,null);continue}
       assert(t.valid(next));
       assert.equal(next.visited,after.visited);
       if(action==='talk')assert.equal(next.bowl,after.bowl);
       else assert(next.bowl>after.bowl);
       if(t.home(after))assert.equal(next.bowl,after.bowl);
       assert(t.reply(stop,next,action).startsWith(stop.who+'|'));
       turns++;queue.push(next)
    }
  }
  if(now.bowl){
    assert.equal(t.carry(now),!t.home(now));
    const image=t.bowlPrint(now,false),fish=t.bowlPrint(now,true);
    assert.notEqual(image,fish);figures.add(image);
    assert.equal(t.account(now,true).heading,'歪尾鱼');
    assert.equal(t.account(now,false).heading,t.mend(now)?'碗沿一颗铜钉':'豁口碗')
  }
}
assert.equal(names.size,3);assert.equal(states.size,17);assert(figures.size>=2);
assert(states.has('5/3')&&states.has('7/4')&&states.has('7/0'));
const bad=[null,0,'',[],{}, {...t.blank(),junk:1}, {...t.blank(),rounds:1},
 ...[-1,1.5,8,NaN].map(visited=>({...t.blank(),visited})),
 ...[[1,1],[4,2],[4,3],[5,4],[7,5],[7,-1],[7,1.2]].map(([visited,bowl])=>({visited,bowl,rounds:0})),
 ...[-1,1.25,10000001,NaN,Infinity].map(rounds=>({...t.blank(),visited:1,rounds}))];
for(const file of bad)assert(!t.valid(file));
let refills=0;
for(const [difficulty,min] of [20,16,12].entries()){
 for(const hp of [1,60,85,99,100])for(const stock of [0,8,min,min+4,49])for(const wraps of [0,2,4,9]){
    const q={visited:7,bowl:2,rounds:21},r=t.provision(q,difficulty,hp,stock,wraps);
    assert.equal(r.hp,Math.max(hp,difficulty===2?85:100));
    assert.equal(r.stock,Math.max(min,stock));assert.equal(r.cloth,Math.max(4-difficulty,wraps));
    assert.equal(r.rounds-q.rounds,r.stock-stock);
    const twice=t.provision({...q,rounds:r.rounds},difficulty,r.hp,r.stock,r.cloth);
    assert.equal(twice.rounds,r.rounds);assert.equal(twice.stock,r.stock);
    refills++
 }
}
// A ride with a lot of ammunition spent fits only in the separate slot.
// The old 4.4 shape lacks a tea field and is still a readable save.
const pack={...record(1),supplied:0,reserve:18};
const old={v:1,start:'bridge',elapsed:52,x:716,z:1163,ride:true,yaw:0,weapon:'rifle',pack};
assert(ride.valid(old));assert(valid(pack));
const long={...old,pack:{...pack,reserve:16,shots:66},tea:{visited:1,bowl:0,rounds:64}};
assert(ride.valid(long));assert(!valid(long.pack));assert(!ride.valid({...old,pack:long.pack}));
assert(!ride.valid({...long,tea:{...long.tea,rounds:23}}));
for(const tea of bad)if(tea!==null)assert(!ride.valid({...old,tea}));
console.log('茶担 ·',states.size,'种行程',turns,'次对话',refills,'种补给',bad.length,'份坏记录，旧散骑与战役分账通过');
