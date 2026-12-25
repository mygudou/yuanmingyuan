'use strict';
// An open strip on one side and water in front. The man has already
// been shown the bridge. Two calls can interrupt the same approach.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=f=>fs.readFileSync(__dirname+'/../campaign/'+f+'.js','utf8');
const drill=vm.runInNewContext(src('patrol')+'\nGardenPatrol');
const guide=vm.runInNewContext(src('guide')+'\nmakeGardenGuide',{performance});
const worker=vm.runInNewContext(src('raiders')+'\nGardenPlunder',{GardenPatrol:drill,makeGardenGuide:guide});
const {abs,sin,cos,min,max,hypot,PI,atan2}=Math;
let count=0,walks=0,worst=0,latest=0,closest=9;
for(const dt of [.016,.04,.064,.078])
for(let j=0;j<8;j++)
for(const side of [-1,1])
for(const extra of [false,true])
for(const reach of [.26,.63]){
   const angle=j*PI/4,s=sin(angle),c=cos(angle);
   function xy(u,v){return [5+u*c*side+v*s,3-u*s*side+v*c]}
   function bank(x,z){return [(c*(x-5)-s*(z-3))*side,s*(x-5)+c*(z-3)]}
   function clear(x,z,y,r){
      const [u,v]=bank(x,z);
      return v<1.2-r||v>4.75+r||abs(u-4.2)<1.03-r
   }
   const nav={clear,floor:()=>0};
   const streets={free:()=>true};
   const home=xy(.8,6.4),line=[xy(3.99,0),xy(4.2,5.9),home];
   const e={x:5,y:0,z:3,hp:100,dir:angle,blocked:0,role:'looting',order:'scout',
     side,home,pathIn:line.slice(),searchTime:0};
   worker.leaveLane(e);
   e.pathIn=null;
   let now=0,interrupted=false,crossed=0;
   const go=(e,x,z,pace,dt,arrival)=>drill.walk(e,x,z,pace,dt,nav,streets,[e],{x:50,z:50},arrival,now);
   // Take two steps towards the sound, keeping the original lane.
   for(;now<reach;now+=dt)go(e,...xy(0,1.7),1.65,dt,.05);
   for(;now<22;now+=dt){
      const [u,v]=bank(e.x,e.z);
      if(extra&&u>2.4&&!interrupted){
         e.search=[3.1,7];e.searchTime=now+.89;
         worker.leaveLane(e);e.pathIn=null;
         interrupted=true
      }
      if(e.search&&now<e.searchTime){
         assert(!worker.rejoin(e,now,dt,go,nav,streets));
         drill.stop(e);continue
      }
      const {x,z}=e;
      const lane=e.pathIn?.length;
      if(lane){
         if(go(e,...e.pathIn[0],2.56,dt,.13))e.pathIn.shift()
      }else if(!worker.rejoin(e,now,dt,go,nav,streets))break;
      if(1.2<v&&v<4.75){crossed++;closest=min(closest,1.03-abs(u-4.2))}
      const d=hypot(e.x-x,e.z-z);
      assert(d<(lane?2.561:1.961)*dt);
      if(d>.0001){
         const a=atan2(e.x-x,e.z-z)-e.dir;
         worst=max(worst,abs(atan2(sin(a),cos(a))));
         walks++
      }
      assert(clear(e.x,e.z,0,.31))
   }
   assert(crossed&&hypot(e.x-home[0],e.z-home[1])<=.18,[dt,j,side,extra,now,bank(e.x,e.z),e.pathIn].join('/'));
   assert.equal(interrupted,extra);
   assert(!e.outbound);latest=max(now,latest);count++
}
assert(worst<.21);
let e={x:1,z:2,pathIn:[[2,3]],home:[7,8],role:'patrol'};
worker.leaveLane(e);assert(!e.outbound);
e.role='looting';worker.leaveLane(e);assert(e.outbound);
e.pathIn=null;e.home=[1,1];
assert(!worker.rejoin(e,2,.04));assert(!e.outbound);
console.log(count,'次过桥，挪步',walks,'次，距边最少',closest.toFixed(2),'米，方向偏差最大',(worst*180/PI).toFixed(1),'度，用时不超过',latest.toFixed(2),'秒');
