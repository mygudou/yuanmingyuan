'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {allowed,lane,create,job,words}=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/raiders.js','utf8')+'\nGardenPlunder');
const path=[[1,2],[2,2],[3,3],[5,3],[8,3]],task={x:5,z:3,i:3,approach:0};
assert(!lane(path,task,4,3));assert(!lane(path,task,7.5,2.9));assert(!lane(path,task,5,5));
assert(lane(path,task,5,6));assert(!lane(path,task,1.1,2.5));
const man={hp:1,atLoot:true,dir:1,x:1,z:2},point={dir:1,home:[1,2]};
assert.ok(allowed(man,3,point));
for(const [key,value] of Object.entries({hp:0,x:.51,z:2.23,atLoot:false,dir:1.39,alarm:true,alertUntil:4,searchTime:5,
   reload:.4,stun:.04,bash:.3,fire:1,warning:.04,move:.1,departure:2,pathIn:[[1,2]],approach:'waiting'}))
   assert(!allowed({...man,[key]:value},3,point),key);
for(const kind of ['bell','case'])for(const dt of [.016,.04,.078]){
  const controller=create(kind),s=controller.state;
  let hits=0,peak=0;
  const n=kind==='bell'?3.17:3.89;
  for(let t=0;t<12*n;t+=dt){
    if(controller.advance(dt,true))hits++;
    if(s.touch)assert(s.swing===1);
    peak=Math.max(peak,Math.abs(s.angle))
  }
  assert.equal(hits,12);assert.equal(s.hits,12);assert(peak>(kind==='bell'?.08:.43));
  for(let t=0;t<1.16;t+=dt)controller.advance(dt,true);
  for(let t=0;t<1;t+=dt)assert(!controller.advance(dt,false));
  assert.equal(s.breaks,1);assert(!s.touch&&!s.working&&s.swing===0&&Math.abs(s.angle)<.001)
}
console.log('砸钟与撬箱 · 撞点、停手、追声、路径留空和三档步长 72 次落击通过');


assert.equal(job(61,true),'tug');
assert.notEqual(job(61,false),'tug');
assert.equal(job(31,false),'scroll');assert.equal(job(43,false),'stare');
for(const dt of [.016,.04,.078])for(const [kind,span] of [['tug',3.8],['scroll',6.2],['stare',7.5]]){
  const controller=create(kind),s=controller.state;
  let changes=0,peak=0;
  for(let t=0;t<6*span;t+=dt){
    if(controller.advance(dt,true))changes++;
    assert.ok(s.bend>=0&&s.bend<1);
    peak=Math.max(peak,Math.abs(s.angle))
  }
  assert.equal(changes,6);assert.equal(s.hits,6);
  assert.ok(peak>.39&&words[kind].length>=2);
  for(let t=0;t<1;t+=dt)controller.advance(dt,true);
  assert.ok(s.touch);
  for(let t=0;t<2;t+=dt)assert.equal(controller.advance(dt,false),false);
  assert.ok(!s.working&&!s.touch&&s.breaks===1&&s.bend===0&&s.swing===0)
}
console.log('画轴、红绸与失神 · 三档步长 54 次换手与停下通过');
