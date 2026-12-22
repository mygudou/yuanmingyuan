'use strict';
// Cast against the same boards as a ball. Rotate and lift the entire
// scene so the test has no knowledge of the campaign's compass or ground.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=['streets','rest'].map(k=>fs.readFileSync(__dirname+'/../campaign/'+k+'.js','utf8')).join('\n');
const {streets,rest}=vm.runInNewContext(src+'\n;({streets:makeStreets,rest:makeGardenRest})');
const {hypot,sin,cos,abs,PI}=Math;
class Vector3{
  set(x,y,z){Object.assign(this,{x,y,z});return this}
  distanceTo(v){return hypot(this.x-v.x,this.y-v.y,this.z-v.z)}
}
const T={Group:class{clear(){}},Vector3},world=streets(T,{add(){}},{});
let tested=0,valid=0,queries=0;
const restGun=rest(T,(a,b)=>{queries++;return world.reach(a,b)});
for(let k=0;k<16;k++)for(const y of [0,3.22])for(const d of [.16,.37,1.72,2.52,2.81])
for(const [h,w,roof] of [[1.59,.63],[1.26,.8],[1.65,.55],[.96,.6],[1.75,.8],[3,.8],[1.58,.055],[1.51,.74,true]]){
   const yaw=PI*k/8,c=cos(yaw),s=sin(yaw);
   const p={x:72.31,z:-54.17,speed:0,y};
   world.clear();
   world.place({x:p.x+(d+.28)*s,y:y+h*.5,z:p.z-(d+.28)*c,w,h:h*.5,d:.28,c,s:-s});
   if(roof)world.place({x:p.x,y:y+1.59,z:p.z,w:.25,h:.07,d:.24,c,s:-s});
   tested++;
   const expect=d>.27&&d<2.6&&h>1.04&&h<1.67&&w>.12&&!roof;
   const r=restGun;
   r.reset();r.tick(p,yaw,.04,true,false);
   assert.equal(r.available,expect,[y,k,d,w,h,roof].join('/'));
   const before=queries;
   for(let i=0;i<40;i++)r.tick(p,yaw,.04,true,true);
   assert.equal(queries,before,'不动时复用之前的测量');
   assert(!r.active&&!r.moving,'已经瞄准，再蹲下不能露头');
   r.ask(p,yaw);assert.equal(r.preparing,expect);
   for(let i=0;i<10;i++)r.tick(p,yaw,.04,true,true);
   assert.equal(r.active,expect);
   if(!expect){assert.equal(r.lift,0);continue}
   valid++;
   const sure=r.status();
   assert(abs(sure.near-d)<.02&&sure.edge>=h&&sure.edge-h<.014);
   assert(sure.eye>h+.08&&sure.eye<=1.736);
   r.tick(p,yaw+.37,.04,true,true);assert.equal(r.status().eye,sure.eye);
   r.tick(p,yaw+1.07,.04,true,true);assert(!r.active&&r.moving);
   r.tick(p,yaw,.23,true,true);assert(!r.moving&&!r.active);
   for(const hz of [15,30,60,120,144]){
      r.reset();r.ask(p,yaw);
      const dt=1/hz;
      let last=0;
      for(let i=1;i<hz*.36+1;i++){
         r.tick(p,yaw,dt,true,true);
         assert(r.lift>=last);last=r.lift;
         if(i/hz<.3-1e-6)assert(r.waiting);
         if(i/hz>.3+1e-6)assert(!r.waiting)
      }
      r.lower();
      for(let i=0;i<hz*.23;i++){
        r.tick(p,yaw,dt,true,false);
        assert(r.lift<=last);last=r.lift
      }
      assert.equal(r.lift,0);
      r.ask(p,yaw);r.tick(p,yaw,dt,true,true);r.tick({...p,speed:2},yaw,dt,true,true);
      assert(!r.active&&!r.preparing);
      r.ask(p,yaw);r.tick(p,yaw,dt,false,true);assert(!r.active&&!r.moving&&!r.available)
   }
}
console.log('探身测量',tested,'组，可越过',valid,'组，挡板、屋檐、细柱、脚下高差和 5 档帧率通过');

// Stand just inside each end and just clear of it. Rotate the ground
// frame as well. A thin post with a second object behind it still fails.
let corners=0;
for(let k=0;k<16;k++)for(const side of [-1,1])for(const edge of [-.05,-.012,.004,.03,.1,.124,.17]){
   const yaw=PI*k/8,s=sin(yaw),c=cos(yaw);
   const p={x:71,z:-26,y:.04,speed:0};
   const place=(o,d,w)=>world.place({x:p.x+d*s+o*c,y:p.y+.794,z:p.z-d*c+o*s,w,h:.794,d:.25,c,s:-s});
   const r=restGun;
   world.clear();place(side*(.58-edge),1.63,.58);
   r.reset();r.tick(p,yaw,.04,true,false);
   assert.equal(r.available,edge>0,[k,side,edge].join('/'));
   world.clear();place(.06*side,1.63,.079);place(.24*side,2.31,.104);
   r.reset();r.tick(p,yaw,.04,true,false);assert(!r.available);
   corners++
}
console.log('两端与错位立柱',corners,'组，准星仍得对着横木')
