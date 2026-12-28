'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=['knocker','memory','checkpoints','shoulder'].map(n=>fs.readFileSync(__dirname+'/../campaign/'+n+'.js','utf8')).join('\n');
const {path,record,valid,read}=vm.runInNewContext(src+'\n;({path:gardenEastWalk,record:gardenRecord,valid:validGardenSoles,read:validGardenRecord})');
const fresh=record(),book={...fresh,ninth:'hand'},nav={floor:()=>.42,clear:()=>true},street={free:()=>true};
assert(read(fresh)&&read(book));
let routes=0,steps=0,refused=0;
for(const side of [1.34,-1.34,.93,-.93,1.85,-1.85])for(const from of [4,8,14,28])
for(const y of [.11,1.39,-.63])for(let bend=0;bend<5;bend++){
 const stone={position:{x:669+side,y:.42,z:1184+from},rotation:{y}};
 const walk=path(nav,street,stone,bend);
 assert(walk);routes++;
 const a=walk.stamp(walk.count);
 assert(valid(a));assert(!read({...fresh,ninthWalk:a}));
 assert(read({...book,ninthWalk:a}));
 const [u,d,t,k,n]=a;
 const next=path(nav,street,{position:{x:669+u/100,y:.42,z:1184+d},rotation:{y:t/100}},k);
 assert.equal(walk.count,n);
 for(let i=1;i<=n;i++){
    const length=i*walk.stride;
    const p=walk.at(length,-.1,{}),q=next.at(length,-.1,{});
    assert(Math.hypot(p.x-q.x,p.z-q.z,p.dir-q.dir)<1e-8);
    steps++
 }
 assert.equal(path(nav,{free:()=>false},stone,bend),null)
}
const good=[134,8,11,1,5];
for(const bad of [null,{},4,'5',[],new Array(5),good.concat(3),[...good.slice(0,3),NaN,1]]){
 assert(!read({...book,ninthWalk:bad}));refused++
}
for(const [i,x] of [[0,123],[1,27],[2,16],[3,5],[4,0],[4,109]]){
 for(const value of [x,String(x),null,false,Infinity,{},[],.5]){
   const c=good.slice();c[i]=value;
   assert(!read({...book,ninthWalk:c}));refused++
 }
}
console.log('同一弯道上的实际落脚点',routes,steps,'不可用的鞋印记录',refused);
