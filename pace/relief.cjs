'use strict';
// Keep the player's position fixed. The two real approach chests can
// send the helper to opposite sides of the men on the paving stones.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const load=file=>fs.readFileSync(__dirname+'/../campaign/'+file+'.js','utf8');
const {streets,fallen}=vm.runInNewContext(['streets','stealth'].map(load).join('\n')+
  '\n;({streets:makeStreets,fallen:makeFallenGuard})');
class Vector3{
 set(x,y,z){Object.assign(this,{x,y,z});return this}
}
class Group{
 position=new Vector3();
 rotation=new Vector3();
 userData={};
 rotateY(){}
 add(){}
}
const T={Vector3,Group},nav={floor:()=>.045,line:()=>true,clear:()=>true};
const site=new Group(),lane=streets(T,site,nav,[],{step:()=>true});
const pair=fallen(T,site,nav,()=>({g:new Group(),pose(){}}),
  {route:[[669,1238],[669,1184]],traveled:[0,54]},lane,()=>new Group());
for(const side of [-1,1]){
   const x=669+side*3.3,z=side>0?1197:1202,f={x,z,c:1,s:0,player:true,side,parts:[]};
   lane.frames.push(f);
   for(const [u,w,d] of [[0,.58,.41],[-.93,.34,.38]]){
      const o={x:x+u*side,y:.84,z,w,d,h:.8,c:1,s:0};
      f.parts.push(o);lane.place(o)
   }
}
pair.set({id:0,i:1},0);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const player={x:669,z:1192.893,y:.045};
let n=0,failures=0,walked=0,peak=0,bends=0;
const fail=(...detail)=>{failures++;if(failures<4)console.log(...detail)};
function test(q){
 const a={...q},path=pair.route(q,player);
 n++;
 if(!path){fail('未找到路',q);return}
 const {steps}=path;
 assert(steps.length);
 assert(Math.abs(path.torso.x-670.758)<.025&&Math.abs(path.torso.z-1192.415)<.025);
 if(steps.length>1)bends++;
 // The live guard starts each turn with a little distance left to
 // the waypoint. Also test the earliest possible turn and the middle.
 for(const lead of [.0779,.052,.025,0]){
    let b={...a},total=0;
    for(let j=0;j<steps.length;j++){
       const g=steps[j],d=distance(b,g);
       if(d<1e-5)continue;
       const cut=j+1===steps.length?0:lead,run=Math.max(0,d-cut);
       for(let t=0;t<run+.017;t+=.016){
          const r=Math.min(1,t/run)*run/d,x=b.x+(g.x-b.x)*r,z=b.z+(g.z-b.z)*r;
          if(!lane.free(x,z,.29)){fail('撞到木障',a,{lead,x,z},steps);return}
       }
       b={x:b.x+(g.x-b.x)*run/d,z:b.z+(g.z-b.z)*run/d};total+=run
    }
    assert(distance(b,path.torso)<.921);
    peak=Math.max(peak,total);
    walked++
 }
}
test({x:672.0390145646387,z:1197.700465312532});
for(const b of lane.frames)for(const dz of [.7001,.725,.831,1.13,1.52])for(let u=-12;u<=6;u++){
   test({x:b.x+b.side*u/10,z:b.z+dz})
}
console.log('从木障后救人',n,walked,bends,peak.toFixed(2),failures);
assert.equal(failures,0);
assert.equal(walked,n*4);
assert(bends>100);
nav.clear=(x,z)=>Math.abs(z-1195)>.25;
assert(!pair.route({x:672.039,z:1197.704},player));
pair.set({id:0,i:1,roam:true},0);
assert(!pair.route({x:669,z:1193},player));
