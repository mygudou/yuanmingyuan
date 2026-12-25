'use strict';
// Approach the same obstruction from every compass point. The scout
// has a sound, a patch of floor and no information about the rider.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const drill=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/patrol.js','utf8')+'\nGardenPatrol');
const {abs,atan2,cos,sin,min,max,PI,hypot}=Math;
let walked=0,planted=0,worst=0,late=0;
for(const dt of [.016,.04,.064,.078])
for(let j=0;j<12;j++)
for(const side of [-1,1])
for(const opening of [-1,1,0])
for(const worker of [true,false]){
   const a=j*PI/6,s=sin(a),c=cos(a);
   const e={x:7,z:11,y:0,dir:a,role:worker?'looting':'patrol',hp:100,
      blocked:.41,search:[7+s*5.3,11+c*5.3],order:'scout',side,
      searchTime:8,drawnTo:8,heard:worker?'china':'gun',pattern:.8};
   const depth=(x,z)=>(x-7)*s+(z-11)*c;
   const off=(x,z)=>(x-7)*c-(z-11)*s;
   // Rounded collision at the corner on the open end of the wall.
   function clear(x,z,y,r=.307){
      const distance=max(0,.34-depth(x,z),depth(x,z)-.76);
      return hypot(distance,max(0,off(x,z)*opening-.47))>r
   }
   const nav={clear,floor:()=>0};
   const free={free:()=>true};
   const p={x:100,z:100};
   let now=0,arc=0,travel=0,checking=0;
   function walk(w,x,z,pace,dt,arrive){
      return drill.walk(w,x,z,pace,dt,nav,free,[e],p,arrive,now)
   }
   while(now<e.searchTime&&now<8){
      const x=e.x,z=e.z,r=e.dir;
      e.onBeat=false;
      assert(drill.checkEdge(e,now,dt,walk,nav,free));
      assert(clear(e.x,e.z,e.y,.307));
      const len=hypot(e.x-x,e.z-z);
      if(len>.0001){
         const heading=atan2(e.x-x,e.z-z)-e.dir;
         worst=max(worst,abs(atan2(sin(heading),cos(heading))));
         travel+=len
      }
      if(e.onBeat)checking+=dt;
      arc+=abs(atan2(sin(e.dir-r),cos(e.dir-r)));
      now+=dt
   }
   assert(now<5.63&&checking>2);
   assert(!e.edgeCheck&&!e.strafe&&!e.blocked);
   if(opening){
      assert(off(e.x,e.z)*opening>.7,[opening,side,j,dt,travel,e.x,e.z].join('/'));
      assert(arc<5.7);walked++
   }else{
      assert(travel<.01&&arc<.96);planted++
   }
   late=max(late,now)
}
assert(worst<.21);
for(const field of ['alarm','warning','fire','bash','stun','reload','street','signal','inquiry','trace','inspectBody','disarmed']){
   const e={role:'patrol',search:[0,5],searchTime:6,blocked:.74,[field]:1};
   assert(!drill.checkEdge(e,3,.04,null,null,null),field)
}
console.log('绕障查探',walked,'次，原地侧听',planted,'次，最大偏角',+(worst*180/PI).toFixed(2),'度，最晚离开',+late.toFixed(2),'秒');
