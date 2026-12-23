'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=['patrol','mercy','memory','checkpoints'].map(name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8')).join('\n');
const {patrol,m,read,pack}=vm.runInNewContext(src+
  '\n;({patrol:GardenPatrol,m:GardenMercy,read:validGardenRecord,pack:gardenRecord})');
const {hypot,PI,sin,cos}=Math;
const clean=pack();
assert(read(clean));assert(!m.page(clean));
for(const ids of [null,[],{},'0',[0,0],[2,3],[1],[-2],[1.5],[128],[0,130],[NaN],[211*256]]){
  assert(!read({...clean,disarmed:ids}))
}
for(const id of [0,2,4,6,256,768]){
 const kit={...clean,disarmed:[id],salvaged:5,improved:true,reserve:15};
 assert(read(kit));assert(!read({...kit,salvaged:7}));
 assert.match(m.page(kit).words,/袖口|掌心/);
 const after={...kit,fallen:[id+1],witness:[null]};
 assert(read(after));assert(!read({...after,salvaged:7}),'一人不能提供两份补给');
 assert.match(m.page(after).words,/枪响/);
 assert(read({...after,fallen:[id+3],salvaged:11}))
}
const seen=()=>true;
const nav={clear:()=>true,floor:()=>0},streets={free:()=>true};
let cases=0,steps=0;
for(const dt of [1/15,1/25,1/60,1/120])for(let k=0;k<16;k++)for(const side of [-1,1]){
  const dir=k*PI/8,d=2.25;
  const p={x:d*sin(dir),z:d*cos(dir)};
  const man=()=>({hp:100,alarm:true,clear:true,dir,dist:d,side,x:0,y:0,z:0,
    fired:4,reload:5,fire:0,blocked:0,trigger:1.4,cover:0});
  const o={...man(),reload:0,x:1.44*cos(dir),z:-1.44*sin(dir)};
  const q=man();
  assert(m.exposed(q));assert(!m.exposed({...q,clear:false}));
  assert(m.cover(q,[q,o],p,seen));assert(!m.cover(q,[q,o],p,()=>false));
  for(const change of [{alarm:false},{reload:2},{hp:0},{stun:.3},{clear:false},{dir:dir+PI}]){
     assert(!m.cover(q,[q,{...o,...change}],p,seen))
  }
  for(const level of [0,1,2]){
    const b=man();b.doubt=.249;
    assert(!m.answering(b,level));
    b.doubt=.25;assert(m.answering(b,level));
    b.doubt+=.97;assert(m.answering(b,level));
    b.doubt=1.82;assert.equal(m.answering(b,level),level!==2);
    b.doubt=2.18;assert.equal(m.answering(b,level),level!==2);
    b.doubt=3.53;assert.equal(m.answering(b,level),level!==2);
    b.doubt=3.54;assert.equal(m.answering(b,level),!level);
    b.doubt=4.30;assert.equal(m.answering(b,level),!level);
    b.doubt=4.31;assert(!m.answering(b,level));
    m.cancel(b);assert(!m.answering(b,level))
  }
  const far={...o,x:4.2*cos(dir),z:-4.2*sin(dir)};
  assert(!m.cover(q,[q,far],p,seen));assert(m.cover(q,[q,{...far,warning:.54}],p,seen));
  assert.equal(m.corner(q,p,[q],nav,{free:()=>false}),null);
  assert.equal(m.corner(q,p,[q],{...nav,floor:()=>.55},streets),null);
  const squad=[q],walk=(e,x,z,v,t,a)=>patrol.walk(e,x,z,v,t,nav,streets,squad,p,a);
  const tick=(time,want=false)=>m.tick(q,p,squad,nav,streets,dt,time,want,walk);
  for(let i=0;i*dt<3;i++){
    const x=q.x,z=q.z;
    m.reload(q,dt);const moving=tick(5+i*dt);
    const dx=q.x-x,dz=q.z-z,len=hypot(dx,dz);
    if(len>1e-6){
       steps++;assert(moving&&len<=2.57*dt);
       assert((sin(q.dir)*dx+cos(q.dir)*dz)/len>.86)
    }
    if(!q.retreat&&i>3)break
  }
  assert(!q.retreat&&hypot(q.x,q.z)>2.65,'正常转身后离开');
  assert(!tick(8.12),'一次装填只有一次撤步');
  const a=man();
  a.dist=5;
  for(let i=0;i*dt<3.2;i++){
    m.reload(a,dt);
    m.tick(a,p,[a],nav,streets,dt,5+i*dt,i%9!==4,walk)
  }
  assert(a.reload<=2.81&&a.reload>2.2,'反复抬枪合计只能缓一秒');
  const r={...man(),departure:9,disarmed:true,hp:0};
  const hands=m.gesture(r,9.68);
  for(const side of [-1,1]){
    const wrist={x:0,y:1,z:0};hands.hands(side,wrist);
    assert(wrist.y>1.55&&wrist.y<1.77&&side*wrist.x>.3)
  }
  cases++
}
console.log('身边有枪、同伴隔墙、空枪受逼、举手、放行与存档有效，转身',cases,'次，走开',steps,'帧');
