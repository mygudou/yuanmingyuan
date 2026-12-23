'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const lake=new Function(fs.readFileSync(require('node:path').join(__dirname,'../campaign/waters.js'),'utf8')+'\nreturn GardenWaters')();
module.exports=({nav,fairway:F})=>{
 const {piers}=lake;
 const c=lake.crossing(F,nav,{free:()=>true}),q=c.pos;
 let tests=0,probes=0;
 function row(dt,t=0,h=0,f=0){
   const z=c.row(dt,t,h,f);
   assert(F.clear(q.x,q.z,q.a),[...Object.values(q),z].join(' '));
   ++probes;
   return z
 }
 const stay=(p,r=.0002)=>assert(Math.hypot(q.x-p.u,q.z-p.v)<r,[p.name,p.u,p.v,JSON.stringify(q)]);
 function back(dt,p){
   assert(c.reverse(),'reverse '+p.name+' '+c.travel);
   let t=0;
   for(;t<245;t+=dt)if(row(dt)==='return')break;
   assert(t<245);stay(p);assert(c.berth(),p.name);
   ++tests
 }
 for(const dt of [.016,.04,.083,.148]){
   for(const p of piers.slice(0,2)){
     for(const dx of [-4,-2.4,0,2.4,4]){
       c.place({...p,u:p.u+dx});assert(c.lights());
       let t=0;
       for(;t<65;t+=dt)if(row(dt)==='arrived')break;
       assert(t<65,[p.name,dx,dt,'stall',JSON.stringify(q)].join(' '));
       const end=c.land();
       assert.equal(end.i,1-p.i);
       c.place(end);
       back(dt,{...p,u:p.u+dx});
       if(dx===0)console.log('灯路',p.name,dt,t.toFixed(2))
     }
     c.place(p);assert(c.lights());
     for(let t=0;t<62;t+=dt)if(row(dt)==='arrived')break;
     const q1=c.land();assert(q1);c.place(q1);assert(c.lights());
     for(let t=0;t<64;t+=dt)if(row(dt)==='arrived')break;
     assert.equal(c.land()?.i,p.i,'turn around '+dt)
   }
 }
 console.log(tests,probes,'灯路顺返');
 let free=0;
 for(const p of piers){
    for(let j=0;j<5;j++){
      let dt=[.016,.042,.09,.133,.155][j];
      c.place(p);
      for(let i=0;i<81;i+=dt){
        const a=i<8||i>55?0:Math.sin(i*.19+j);
        row(dt,i>27&&i<32?-1:1,a,1)
      }
      back(dt,p);
      c.place(p);
      for(let i=0;i<115;i+=dt)row(dt,1,0,1);
      for(let i=0;i<2;i+=dt)row(dt);
      if(c.berth())free++;
      back(dt,p)
    }
 }
 assert.equal(tests,100);
 assert(free>=25,'可上岸 '+free);
 console.log('PASS 灯路和转弯后循迹',tests,'每帧船身',probes,'横渡可登岸',free)
};
