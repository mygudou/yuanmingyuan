'use strict';
// Exercise the same collision boxes, footsteps, barrel gesture and cover
// decision as the live courtyard. No compass direction is privileged.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=['streets','patrol','mercy','relief'].map(k=>fs.readFileSync(__dirname+'/../campaign/'+k+'.js','utf8')).join('\n');
const {street,patrol,mercy,relief}=vm.runInNewContext(src+'\n;({street:makeStreets,patrol:GardenPatrol,mercy:GardenMercy,relief:makeGardenRelief})');
const {hypot,cos,sin,atan2,abs,PI}=Math;
const T={Group:class{clear(){}}};
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const angle=x=>atan2(sin(x),cos(x));
let total=0,steps=0,hidden=0,maxTurn=0;
for(let j=0;j<16;j++)for(const side of [1,-1])for(const y of [0,2.83])for(const dt of [1/60,.04,.05]){
 const yaw=PI*j/8,c=cos(yaw),s=sin(yaw);
 const at=(u,v)=>({x:18.43+u*c*side+v*s,z:-56.25-u*s*side+v*c,y});
 const nav={line:()=>true,floor:()=>y,clear:()=>true};
 const world=street(T,{add(){}},nav),post=at(4.48,0);
 const beam={...post,y:y+.8,h:.815,w:.58,d:.41,s,c};
 const crate={...at(3.55,0),y:y+.35,h:.38,w:.34,d:.38,s,c};
 const frame={...post,s,c,parts:[beam,crate],hide:at(4.42,-.98),px:at(3.6,-.98).x,pz:at(3.6,-.98).z};
 world.place(beam);world.place(crate);world.frames.push(frame);
 const line=(a,x,y,z)=>{
    const d=hypot(a.x-x,a.y-y,a.z-z);
    return world.reach(a,{x,y,z},d)>=d-.045
 };
 const a=relief(nav,world,line);
 const mark={...at(0,9),y:y+1.7};
 const e={...at(1.17,-3.11),hp:1,dist:12,side,reload:7.5,dir:yaw,blocked:0,
    alarm:true,cover:0,trigger:1,fired:0,idx:2};
 const mate={...frame.hide,hp:1,street:{q:frame}};
 const team=[e,mate],p={...mark};
 assert(line(mark,e.x,e.y+1.33,e.z));
 assert(a.plan(e,team,mark),'empty far end');
 frame.player=true;assert(!a.plan(e,team,mark));frame.player=false;
 nav.line=()=>false;assert(!a.plan(e,team,mark));nav.line=()=>true;
 assert(!relief(nav,world,()=>true).plan(e,team,mark),'no protection');
 assert(!relief(nav,world,()=>false).plan(e,team,mark),'no way to step out');
 const taken={hp:1,...at(4.5,-2.4),relief:{state:'down'}};
 assert(!a.plan(e,[...team,taken],mark));
 const rifle={...at(3,-4.5),hp:1,warning:1,sighted:at(3,3)};
 assert(!a.plan(e,[...team,rifle],mark),'would cross a live lane');
 const block={...at(3,-2.53),hp:1};
 assert(!a.plan(e,[...team,block],mark),'another man in the passage');
 const walk=(e,x,z,v,t,r)=>patrol.walk(e,x,z,v,t,nav,world,team,p,r);
 a.remember(e,0,mark.x,mark.y,mark.z);
 const states=new Set();
 let target,shown=false,load=0,covered=0;
 for(let n=1;e.relief&&n*dt<14;n++){
   const now=n*dt,last={...e};
   if(!a.moving(e))mercy.reload(e,dt);
   a.tick(e,team,now,dt,walk);
   const q=a.report(e);
   if(!q)continue;
   assert(gap(mark,q.mark)<1e-8&&mark.y===q.mark.y);
   if(target)assert(gap(q.hide,target)<1e-9);else target=q.hide;
   states.add(q.state);
   if(q.state==='look'){
     const job=a.gesture(e,now);
     if(job?.point>.72){
       const w={x:0,y:1,z:0};
       job.hands(1,w);
       assert(w.y>1.04&&w.y<1.25&&w.z>.26&&abs(job.yaw)>.6);
       assert.equal(job.indicate,Math.sign(job.yaw));
       assert((w.x-.235*job.point)*job.indicate>0);
       const stock={x:.19,y:1.13,z:.24};job.hands(-1,stock);
       assert.deepEqual(stock,{x:.19,y:1.13,z:.24});
       shown=true
     }
   }
   if(gap(e,last)>1e-7){
     assert(!e.strafe&&gap(e,last)<2.84*dt);
     const d=abs(angle(atan2(e.x-last.x,e.z-last.z)-e.dir));
     assert(d<.511,'sideways step');maxTurn=Math.max(maxTurn,d);
     assert(gap(mate,e)>.91&&world.free(e.x,e.z,.305));
     if(q.state==='run')assert.equal(e.reload,last.reload);
     steps++
   }
   if(q.state==='down'){
     // The old mark stays fixed when the player changes sides.
     Object.assign(p,at(12,-7));
     assert(!line(mark,e.x,y+1.22,e.z));
     if(e.cover>.85)covered++;
     hidden++;
     if(e.reload<last.reload)load++
   }
 }
 assert.deepEqual([...states],['look','run','down','out']);
 assert(!e.relief&&shown&&covered*dt>4.9&&load*dt>5.2);
 assert.equal(e.reload,0);assert(e.trigger>=1.6&&e.setFeet>10);
 assert(line(mark,e.x,y+1.22,e.z));
 total++
}
console.log('借障',total,'组，前进',steps,'帧，藏肩',hidden,'帧，步向与身体最大夹角',Math.round(maxTurn*180/PI),'度。伙伴、射线、墙体、藏身和回身通过');
let sent=0,recalledSteps=0,closest=100;
for(let j=0;j<16;j++)for(const y of [0,3.15])for(const dt of [1/60,.04,.05]){
 const yaw=j*PI/8,c=cos(yaw),s=sin(yaw);
 const at=(u,v)=>({x:17+u*c+v*s,z:26-u*s+v*c,y});
 const nav={line:()=>true,floor:()=>y,clear:()=>true};
 const world=street(T,{add(){}},nav);
 const rail={...at(2,-3.7),y:y+.77,h:.786,w:.58,d:.44,s,c};
 world.place(rail);
 const a=relief(nav,world,()=>true);
 const group=[[-2.6,-1],[0,-2],[2,-1]].map(([x,z],i)=>({
    ...at(x,z),hp:1,alarm:false,clear:true,watch:yaw,dir:yaw,dist:10+i,
    cover:0,blocked:0,fire:0,stun:0,die:0,side:i%2?-1:1
 }));
 const p=at(1,10);
 assert.equal(a.recall(group,10),null,'a quiet detour should not sound a call');
 group[1].alerted=true;group[0].stun=1;
 const lead=a.recall(group,10);
 assert(lead&&lead!==group[0]);assert.equal(group.filter(e=>e.muster?.call).length,1);
 const go=group.map(e=>e.muster.leave);
 assert.equal(new Set(go).size,group.length);
 const walk=(e,x,z,v,t,r)=>patrol.walk(e,x,z,v,t,nav,world,group,p,r);
 for(const o of group){o.hp=0;o.departure=10}
 const job=a.gesture(lead,10.32);assert(job.point>.9);
 const w={x:0,y:1,z:0};job.hands(1,w);assert(w.y>1.75);
 for(let n=1;n*dt<2.96;n++){
   const t=n*dt;
   for(let j=0;j<group.length;j++){
      const o=group[j],last={...o};
      if(!o.muster)continue;
      a.leave(o,10+t,dt,walk,-1);
      if(t<go[j]-.001)assert(gap(o,last)<1e-8);
      assert(world.free(o.x,o.z,.302));
      if(gap(o,last)>.000001){
         const h=atan2(o.x-last.x,o.z-last.z);
         assert(abs(angle(h-o.dir))<.52);
         recalledSteps++
      }
      for(const other of group)if(other!==o)closest=Math.min(closest,gap(other,o))
   }
 }
 for(const o of group)assert(gap(p,o)>13);
 assert(closest>.84);
 sent++;
}
console.log('收队',sent,'组，绕障撤离',recalledSteps,'帧，最近',closest.toFixed(2),'米，一人手势、错步离开，绕行无号声')
