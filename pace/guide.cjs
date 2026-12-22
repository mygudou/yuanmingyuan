const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const make=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/guide.js','utf8')+'\nmakeGardenGuide',{performance});
const show=(q,label)=>console.log(label, JSON.stringify(q));
const distance=(p,b)=>Math.hypot(b[0]-p.x,b[1]-p.z);
let completed=0,readings=0;
for(const dt of [.016,.04,.078]){
 for(const [label,source,block] of [
   ['wall',[1,2],(x,z,r)=>Math.abs(x-7)<.4+r&&Math.abs(z)<4+r],
   ['water',[0,0],(x,z,r)=>x>2&&x<12&&z<4&&z>-4],
   ['gate',[2,-3],(x,z,r)=>Math.abs(x-7)<1+r&&(z<3+r||z>5-r)],
   ['barrels',[1,0],(x,z,r)=>Math.abs(x-5)<.6+r&&Math.abs(z)<1.1+r||Math.abs(x-10)<.6+r&&Math.abs(z-2)<2.5+r],
   ['offtrack',[2,13],(x,z,r)=>Math.abs(z-6)<.7+r&&x>-1-r&&x<12+r],
   ['court',[8,1],(x,z,r)=>((Math.abs(x-6)<.23+r||Math.abs(x-10)<.23+r)&&z<6.5+r&&z>-2-r)||(Math.abs(z+2)<.3+r&&x>6-r&&x<10+r)]
 ]){
  const path=[[0,0],[16,0],[16,12]],goal=path[1],p={x:source[0],z:source[1],y:0};
  const nav={clear:(x,z,y,r)=>label==='barrels'||!block(x,z,r),floor:()=>0};
  const streets={free:(x,z,r)=>label!=='barrels'||!block(x,z,r)};
  const guide=make(nav,streets,path);
  let blocked=0;
  for(let t=0;t<2800&&distance(p,goal)>.05;t++){
   assert.equal(guide.update(p,1,1,dt,blocked,false),1);
   if(guide.waiting)continue;
   const q=guide.target(1),d=distance(p,q);
   if(d>.08&&t%13===0){
     const angle=Math.atan2(q[0]-p.x,p.z-q[1]);
     const read=shift=>guide.readGround(p,angle+shift,1,{i:2},[]).split('　')[0];
     if(read(0).includes('过不去')){
       assert.ok(Array.from({length:800},(_,k)=>(k+1)*Math.min(1,4/d)/800)
         .some(f=>block(p.x+f*(q[0]-p.x),p.z+f*(q[1]-p.z),label==='barrels'?.38:.4)),label);
     }else{
       assert.equal(read(0),'正前方',label);
       assert.equal(read(-1.5),'往右');assert.equal(read(1.5),'往左');
       assert.equal(read(Math.PI),'回过身');readings+=4
     }
   }
   const scale=Math.min(1,dt*2.34/d);
   const X=p.x+(q[0]-p.x)*scale,Z=p.z+(q[1]-p.z)*scale;
   if(!nav.clear(X,Z,0,.4)||!streets.free(X,Z,.38)){blocked+=dt;continue}
   blocked=0;p.x=X;p.z=Z;
  }
  assert(distance(p,goal)<.06,JSON.stringify({label,p,dt}));
  const v=guide.info({x:6,z:0},Math.PI/2,1,{i:2},[]);
  assert(v.cue.includes('右转')&&v.trail.length===2,JSON.stringify(v));
  completed++
 }
}
console.log(completed,'detours complete at three frame rates')

// A turn of less than 8.5 cm can be required to clear a pillar.
// The first movement is shorter than the navigation sampling interval.
for(const dt of [.016,.04,.078]){
 const p={x:11.9462,z:-4.0156,y:0},path=[[0,0],[16,0]];
 const clear=(x,z)=>x>=12||z<=-4;
 const g=make({clear,floor:()=>0},{free:()=>true},path);
 let blocked=.27;
 for(let i=0;i<500&&distance(p,path[1])>.04;i++){
   g.update(p,1,1,dt,blocked,false);
   if(g.waiting)continue;
   const q=g.target(1),step=Math.min(1,dt*2.34/distance(p,q));
   const x=p.x+(q[0]-p.x)*step,z=p.z+(q[1]-p.z)*step;
   if(!clear(x,z)){blocked+=dt;continue}
   blocked=0;p.x=x;p.z=z
 }
 assert.ok(distance(p,path[1])<=.04,'blocked at a tight turn '+dt)
}
console.log('门柱前短步、转弯三档通过')

{
 const p={x:0,z:0,y:0},path=[[0,0],[0,-8]];
 const g=make({clear:(x,z)=>x<.2&&z>-6,floor:()=>0},{free:()=>true},path);
 const cue=signs=>g.readGround(p,0,1,{i:1},signs);
 const sign=(x,z,i=1)=>({i,at:[x,z],kind:'蹄印'});
 assert.match(cue([sign(0,-5)]),/顺着蹄印/);
 for(const x of [sign(.3,-4),sign(0,2),sign(0,-8),sign(0,-5,2)])assert.doesNotMatch(cue([x]),/蹄印/);
 assert.match(g.readGround({...p,z:-5},0,1,{i:1},[]),/过不去/);
 console.log(readings,'组方向提示，墙后、身后、异段和过不去的蹄印均排除')
}
