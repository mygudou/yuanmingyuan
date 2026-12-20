const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const make=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/guide.js','utf8')+'\nmakeGardenGuide',{performance});
const show=(q,label)=>console.log(label, JSON.stringify(q));
const distance=(p,b)=>Math.hypot(b[0]-p.x,b[1]-p.z);
let completed=0;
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
   const scale=Math.min(1,dt*2.34/d);
   const X=p.x+(q[0]-p.x)*scale,Z=p.z+(q[1]-p.z)*scale;
   if(!nav.clear(X,Z,0,.4)||!streets.free(X,Z,.38)){blocked+=dt;continue}
   blocked=0;p.x=X;p.z=Z;
  }
  assert(distance(p,goal)<.06,JSON.stringify({label,p,dt}));
  const v=guide.info({x:6,z:0},Math.PI/2,1,{i:2},[],false,false);
  assert(v.cue.includes('右转')&&v.trail.length===2,JSON.stringify(v));
  completed++
 }
}
console.log(completed,'detours complete at three frame rates')
