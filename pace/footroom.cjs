'use strict';
// Put the pair across and alongside an open path. Try an entire circle of
// approaches so a blind turn at the last corner cannot pass just on the
// orientation used in one chapter.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=f=>fs.readFileSync(__dirname+'/../campaign/'+f+'.js','utf8');
const drill=vm.runInNewContext(src('patrol')+'\nGardenPatrol');
const pair=vm.runInNewContext(src('stealth')+'\nmakeFallenGuard');
const {abs,min,max,sin,cos,hypot,atan2,PI}=Math;
const nav={line:()=>true,clear:()=>true,floor:()=>0};
const streets={free:()=>true,reach:()=>99};
class Vector3{set(x,y,z){Object.assign(this,{x,y,z});return this}}
class Group{
  constructor(){
     this.position=new Vector3();this.rotation={set(){}};
     this.userData={}
  }
  add(g){this.group=g}
  rotateY(){}
}
const layer=new Group();
const pose=()=>({g:new Group(),pose(){}});
const journey={route:[[1,0],[1,30]],traveled:[0,30]};
const {set,near,footRoom}=pair({Vector3,Group},layer,nav,pose,journey,streets,()=>new Group());
const pile=layer.group;
const player={x:22,y:0,z:31};
function margin(X,Z){
 const {position:p,rotation:r}=pile;
 const u=abs((X-p.x)*cos(r.y)-(Z-p.z)*sin(r.y));
 const v=abs((X-p.x)*sin(r.y)+(Z-p.z)*cos(r.y));
 return hypot(max(u-.428,0),max(v-.745,0))
}
let passed=0,miss=0,worst=0,low=Infinity;
for(const [i,id] of [0,30,62,89,154,214].entries()){
 set({id,i:1},0);
 assert(pile.visible&&near(pile.position));
 const {x,z}=pile.position;
 const a=pile.rotation.y=i*.711;
 const top={x:x+1.8,z,y:0};
 assert(near(top)&&!footRoom(top,x,z));
 assert(footRoom({...top,y:2.1},x,z));
 assert(footRoom({x,y:0,z},x+.13,z));
 for(const dt of [.016,.04,.064,.078]){
    for(let j=0;j<24;j++){
       const theta=a+j*PI/12;
       const point=d=>({x:x+sin(theta)*d,z:z+cos(theta)*d});
       const e={...point(-5),hp:100,y:0,dir:theta,side:j%2?1:-1,blocked:0};
       const end=point(5);
       let go=false,error=0,wait=0;
       for(let t=0;t<11;t+=dt){
          const X=e.x,Z=e.z;
          go=drill.walk(e,end.x,end.z,2.17,dt,nav,streets,[e],player,.14,t,footRoom);
          const d=hypot(e.x-X,e.z-Z);
          if(d>1e-5){
             const u=atan2(e.x-X,e.z-Z)-e.dir;
             error=max(error,abs(atan2(sin(u),cos(u))));
             assert(d<2.18*dt&&e.strafe===0)
          }
          wait=max(wait,e.blocked);
          low=min(low,margin(e.x,e.z));
          if(go)break
       }
       if(go)passed++;else if(++miss===1)console.log('blocked',id,j,dt,e.x,e.z,e.dir,wait);
       worst=max(worst,error)
    }
 }
 set({id,i:1},1);assert(!near(pile.position)&&footRoom(top,x,z))
}
console.log('绕过倒地守卫',passed,'停住',miss,'最近',low.toFixed(3),'最大步向偏差',Math.ceil(worst*1800/PI)/10);
assert(miss===0&&low>=.564&&worst<.201)
