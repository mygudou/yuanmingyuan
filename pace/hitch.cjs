'use strict';
// Integrate the same projected stride constraint under several headings
// and frame intervals. Neither the facing nor the incoming velocity is
// allowed to change sign. No retreat or glancing pass may be stopped.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const brake=vm.runInNewContext(fs.readFileSync(require.resolve('../campaign/fork.js'),'utf8')+'\nshortOfHitch');
let stops=0,glances=0,near=Infinity,far=0;
const post={x:781,z:1182.15};
for(const ride of [true,false])for(const dt of [.008,.016,.025,.041,.064,.11,.19]){
 for(let i=0;i<32;i++){
   const a=i*Math.PI/16,s=Math.sin(a),c=Math.cos(a);
   const spot=(d,lateral)=>({x:post.x-s*d+c*lateral,z:post.z+c*d+s*lateral});
   const radius=ride?.746:.531;
   for(const side of [0,-.24,.24,radius-.013,.02-radius])for(const v of [3.5,7,15.85]){
     let left=11.5,last=v;
     for(let j=0;j<4500&&last>0;j++){
       const here=spot(left,side);
       const step=brake(here,a,post,ride,v,dt);
       assert(step>=0&&step<=last+1e-8);
       last=step;left-=step*dt;
       assert(left>=(ride?1.415:.605)-.001);
       assert.equal(brake(here,a+Math.PI,post,ride,v,dt),v)
     }
     assert.equal(last,0);
     const span=Math.hypot(left,side);
     if(ride){near=Math.min(near,span);far=Math.max(far,span)}
     assert(span<=(ride?2.163:1.14));
     stops++
   }
   for(const side of [-1,.83,radius+.0001,-radius-.0001]){
     for(let d=9;d>=-.12;d-=.052)assert.equal(brake(spot(d,side),a,post,ride,14,dt),14);
     glances++
   }
   assert.equal(brake(spot(.27,0),a+Math.PI,post,ride,6,dt),6)
 }
}
console.log('木桩前',stops,'次收步',glances,'次绕过，马背距桩',near.toFixed(2),'至',far.toFixed(2),'米。贴桩旧位置允许后退');

// Test the navigable story walk, not film transitions. A pillar that
// stops a bullet must not make the automatic guide run in place.
const porch=vm.runInNewContext(fs.readFileSync(require.resolve('../campaign/fork.js'),'utf8')+'\neastVeranda()');
const {route,spans}=require('./route.cjs').journey();
let legs=0;
for(let i=1;i<route.length;i++){
 const [a,b]=route[i-1],[x,z]=route[i];
 if(Math.min(a,x)>796||Math.max(a,x)<766||Math.min(b,z)>1184||
    Math.max(b,z)<1173||spans.some(t=>t.from<i&&t.to>=i))continue;
 assert(porch.path({x:a,z:b},x,z),'值房转弯处有柱挡路 '+i);
 legs++
}
assert(legs>=3);
assert(!porch.path({x:778,z:1182},769.5,1179));
assert(porch.step({x:769.32,z:1179.57},769.32,1179.66));
assert(!porch.step({x:769.32,z:1179.66},769.32,1179.57));
console.log('值房前主路',legs,'段，旧转弯点已绕开，旧档从柱心脱困');
