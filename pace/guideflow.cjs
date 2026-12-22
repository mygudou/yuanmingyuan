'use strict';
// Focused geometry cases for Q after a manual flank, an overrun and a street
// barricade. The original guide.cjs remains the basic pathfinding matrix.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function load(file,name){
  return vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/'+file+'.js','utf8')+'\n'+name,{performance})
}
const make=load('guide','makeGardenGuide'),dial=load('compass','makeRouteDial');
const open=()=>true;
const clearNav={clear:open,floor:()=>0};
function plan(guide,p,i,limit,dt=.04){
  let t=0;
  do{
    i=guide.update(p,i,limit,dt,0,false);
    assert(++t<300,'non-terminating search')
  }while(guide.waiting);
  const info=guide.info(p,Math.PI/2,i,{i:limit},[]);
  return {i,...info}
}
const p={x:18,z:0,y:0},court=[[0,0],[12,0],[12,8],[24,8],[36,8]];
{
  const g=make(clearNav,{free:open},court);
  assert.equal(g.update(p,1,3,.04,0,true),1,'airborne progress');
  const v=plan(g,p,1,3);
  assert.equal(v.i,3);
  assert.equal(v.distance,10);
  assert.equal(v.cue,'右转');
  assert.equal(g.target(v.i),court[3]);
  // The same courtyard ending earlier must not bypass that checkpoint.
  g.reset();
  assert.equal(plan(g,p,1,2).i,2);
}
for(const type of ['terrain','street']){
  const passes=(x,z)=>x<19||z<2||z>6;
  const g=make({clear:type==='terrain'?passes:open,floor:()=>0},{free:type==='street'?passes:open},court);
  const v=plan(g,p,1,3);
  assert.equal(v.i,2,type+' cannot be crossed to join the later segment');
  assert.equal(g.target(2),court[2]);
}
{
  const gate=(x,z,y,r)=>z>-.55||z< -2.1||x-r>=-.41;
  const g=make({clear:gate,floor:()=>0},{free:open},[[0,0],[0,-2.5]]);
  const v=plan(g,{x:-.027,y:0,z:.04},1,1);
  assert(v.detour&&v.distance<2.56,'align before narrow gate rather than circling around');
  assert.equal(g.target(1)[0],0);
}
{
  // Game can switch from a clue to the next leg without moving the player.
  const path=[[0,0],[8,0],[16,0]],here={x:8,z:0,y:0};
  const blocked=(x,z,r)=>Math.abs(x-12)<.3+r&&Math.abs(z)<1.7+r;
  const g=make(clearNav,{free:(x,z,r)=>!blocked(x,z,r)},path);
  plan(g,here,1,1);g.reset();
  const first=plan(g,here,2,2);
  assert(first.detour,'re-evaluate stationary player when the objective changes');
  here.x=14;here.z=1;
  const second=plan(g,here,2,2);
  assert(!second.detour,'manual flank must discard a reachable but stale bend');
  assert.equal(g.target(2),path[2]);
}
const wall=(x,z,r)=>x>=84-r&&x<=112+r&&z>=2-r&&z<=5+r;
for(const dt of [.016,.04,.078]){
  const here={x:90,z:11,y:0},path=[[0,0],[120,0]];
  const g=make(clearNav,{free:(x,z,r)=>!wall(x,z,r)},path);
  const initial=plan(g,here,1,1,dt);
  assert(initial.detour&&initial.distance<35,JSON.stringify(initial));
  let meters=0;
  for(let n=0;n<2000;n++){
    g.update(here,1,1,dt,0,false);
    if(g.waiting)continue;
    const [x,z]=g.target(1),dx=x-here.x,dz=z-here.z,d=Math.hypot(dx,dz);
    if(d<.04)break;
    const travel=Math.min(d,dt*11);
    for(let j=1;j<=Math.ceil(travel/.1);j++){
      const q=Math.min(travel,j*.1)/d;
      assert(!wall(here.x+dx*q,here.z+dz*q,.38),'walk through wall');
    }
    here.x+=dx*travel/d;here.z+=dz*travel/d;meters+=travel;
    assert(here.x>=90,'walk back to the original route start');
  }
  assert(Math.hypot(here.x-120,here.z)<.05);
  assert(meters<35);
  console.log('wall',dt,'s/frame',meters.toFixed(1),'m')
}
{
  // A destination across the canal lies inside the dial. The actual bridge
  // is beyond the edge. Point at the bridge until the route is clear.
  const points=[];
  const c=new Proxy({translate:(x,y)=>points.push([x,y])},{get:(obj,key)=>obj[key]||(()=>{})});
  const view=dial({getContext:()=>c},{naturalWidth:0});
  const road={distance:162,contacts:[],trail:[[0,-78],[6,-78],[6,0]]};
  const hud={road,yaw:0,x:0,z:0,goal:'bridge'};
  view.paint({...hud,sightTime:1});
  assert.equal(points.length,1);
  assert(Math.abs(points[0][0])<.01&&Math.abs(points[0][1]+42)<.2);
  road.waiting=true;view.paint({...hud,sightTime:2});
  assert.equal(points.length,1,'suppress misleading marker while waiting');
  road.waiting=false;road.distance=6;road.trail=[[6,0]];
  view.paint({...hud,sightTime:3});
  assert(points[1][0]>0&&points[1][0]<42&&points[1][1]===0);
}
// At the west arcade in chapter 22 the turn is just in front of a
// narrow slit. Heading back to the perpendicular foot can set up an
// endless left/right correction as a heavy mount coasts past the bend.
let jambs=0;
for(const dt of [.016,.04,.078]){
 for(const sign of [-1,1])for(const dz of [-.32,-.25,.36,.44]){
   const through=(x,z)=>x*sign<1.8||x*sign>2.65||z>=.82&&z<=1.37;
   const route=[[0,0],[sign*5,2.5]];
   const g=make({clear:through,floor:()=>0},{free:open},route);
   const p={x:0,z:dz,y:0};
   const info=plan(g,p,1,1,dt),[x,z]=g.target(1);
   assert(info.detour&&!info.waiting,'missed jamb '+sign+' '+dz+' at '+dt);
   assert(x*sign>.7&&x*sign<5,'turn too close '+x+' '+z);
   assert(Math.abs(.5*x*sign-z)<.001,'point off the surveyed route');
   for(let i=0;i<=100;i++){
     assert(through(x*i/100,dz+(z-dz)*i/100));
     assert(through(x+(5*sign-x)*i/100,z+(2.5-z)*i/100))
   }
   jambs++
 }
}
console.log('gate approach and clear exit',jambs);
console.log('overrun, collision, checkpoint, rejoin and compass checks passed');
