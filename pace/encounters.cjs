'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=fs.readFileSync(__dirname+'/../campaign/encounters.js','utf8');
const {create,sites,mark,leaves,ids}=vm.runInNewContext(read+'\nGardenEncounters');
const {events,route}=require('./route.cjs').journey();
assert.equal(Object.keys(sites).length,11);
assert.equal(new Set(Object.values(sites).map(s=>s[0])).size,11);
assert.deepEqual(Array.from(ids),Object.keys(sites).map(Number));
for(const [id,[role]] of Object.entries(sites)){
 const e=events.find(t=>t.id===+id);
 assert(e&&!e.entry&&!e.count&&!e.dark);
 let longest=0;
 for(let i=e.approach;i<e.i;i++){
   const [x,z]=route[i],[a,b]=route[i+1];
   longest=Math.max(longest,Math.hypot(a-x,b-z))
 }
 assert(longest>=28);
 for(const dt of [.016,.04,.078]){
   const sight={visible:true,far:11};
   const a=create(+id);
   const wait=(q,t,s)=>{for(let j=0;j<t;j+=dt)q.tick(dt,s)};
   wait(a,2,{...sight,visible:false,aim:true});
   assert(!a.state.seen);assert.equal(a.state.mode,'waiting');
   wait(a,1,{...sight,aim:true});
   assert.equal(a.state.mode,'fear');assert(a.state.flared);
   wait(a,2,sight);
   assert(a.state.spared);assert(a.state.away);
   const b=create(+id);wait(b,.7,{...sight,aim:true});
   b.tick(dt,{...sight,shot:true});assert.equal(b.state.mode,'fled');
   const c=create(+id);wait(c,3,{...sight,still:true});
   assert(c.state.away&&!c.state.flared);assert.equal(c.state.mode,'quiet');
   const d=create(+id);d.tick(dt,{...sight,far:4});
   assert(d.state.away);assert.equal(d.state.mode,'pass');
   for(const [n,t] of [a,b,c,d].entries()){
     const book=mark(undefined,t.state);
     const entries=leaves(book);
     assert.equal(entries.length,1);
     assert.equal(entries[0].code,'lsqp'[n]);
     assert.equal(entries[0].id,+id);
     assert.equal(mark(book,t.state),book);
     assert.notEqual(entries[0].entry.includes('undefined'),true)
   }
   const e=create(+id);wait(e,.9,{...sight,shot:true,visible:false});
   assert.equal(mark(undefined,e.state),undefined);
   const f=create(+id);wait(f,8,{...sight,aim:true});
   assert.equal(leaves(mark(undefined,f.state))[0].code,'f');
   assert.deepEqual([a,b,c,d].map(t=>t.state.role),Array(4).fill(role))
 }
}
console.log('十一处路遇 · 举枪、收枪、枪响、停留、路过、无视线和退路通过');
