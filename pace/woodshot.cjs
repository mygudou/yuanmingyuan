'use strict';
// A side look past the hanging boards. Use the actual placement, drop,
// cut, material and ray routines. Supply only the six prop transforms
// that a rendered curtain would have, so this needs no WebGL context.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const file=fs.readFileSync(__dirname+'/../campaign/streets.js','utf8');
const {sin,cos,abs,hypot,PI}=Math;
const make=vm.runInNewContext(file+'\nstreetModels=T=>T.models; makeStreets');
const axis=()=>({x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}});
const model=()=>({rotation:axis(),position:axis(),scale:axis()});
class Group{
  constructor(){this.children=[]}
  add(o){this.children.push(o)}
  clear(){this.children=[]}
}
const T={Group,models:[null,null,null,{clone:()=>({...model(),children:Array.from({length:6},model)})}]};
let fired=0,open=0,crossed=0,fall=0,visible=0;
for(const side of [-1,1])for(let j=0;j<12;j++)for(const H of [0,1.31])for(const dt of [1/60,.04,.064]){
 const yaw=PI*j/6,c=cos(yaw),s=sin(yaw);
 const spot=(x,z)=>[45+x*c+z*s,17+z*c-x*s];
 const path=[spot(0,16),spot(0,0)],task={x:45,z:17,i:1,id:1,name:'门'};
 const nav={floor:()=>H,clear:()=>true,line:()=>true};
 const world=make(T,new Group(),nav,path);
 const [x,z]=spot(0,15),man={home:spot(2.6*side,0),idx:0};
 world.set(task,[man],0,{x,y:H,z});
 const q=world.frames[0];assert(q&&q.kind===3&&q.side===side);
 const at=(u,y,v)=>({x:q.x+u*side*q.c+v*q.s,z:q.z+v*q.c-u*side*q.s,y:y+H});
 const cast=(a,b,hit)=>{
    const len=hypot(a.x-b.x,a.z-b.z,a.y-b.y);
    for(const [m,n] of [[a,b],[b,a]]){
       const d=world.reach(m,n,len);
       assert.equal(d<len-1e-6,hit,JSON.stringify({j,H,side,a,b,d,len}));
       if(hit){
          const k=d/len;
          const point={x:m.x+(n.x-m.x)*k,y:m.y+(n.y-m.y)*k,z:m.z+(n.z-m.z)*k};
          assert(world.woodAt(point));assert.equal(world.frameAt(point),q);fired++
       }else open++
    }
 };
 const behind=at(.05,1.06,-.35);
 assert(!world.woodAt(behind));assert(!world.free(behind.x,behind.z,.08));
 for(const side of [-1,1]){
   const x=v=>side*(.045+.48*(v+1));
   // The same ray passes the thin upper sheet but strikes the
   // lower chest. A direct shot still stops at the front surface.
   cast(at(x(12),1.68,12),at(x(-1),.94,-1),false);
   cast(at(x(12),.59,12),at(x(-1),.59,-1),true);
   for(const y of [.74,.748,.756,.962,1.17,1.38,1.572]){
     cast(at(side*.536,y,12),at(side*.536,y,-1),true)
   }
   cast(at(side*.574,1.31,12),at(side*.574,1.31,-1),false);
   cast(at(side*.34,1.65,12),at(side*.34,1.65,-1),false)
 }
 const knot=world.seals[0];assert(knot.hp);
 cast(at(0,1.239,9),knot,false);
 assert.equal(world.cut(knot),q);assert(!world.cut(knot));assert(!knot.hp);
 let landed=0;
 const mesh=world.root.children[0];
 for(let k=0;k*dt<1.05;k++){
   world.tick(dt,frame=>{assert.equal(frame,q);landed++});
   const r=world.report()[0];
   for(const panel of mesh.children.slice(1,5)){
      // Sample the front and back corners in rendered coordinates.
      const a=panel.rotation.x,b=panel.rotation.z;
      for(const u of [-.552,.552])for(const w of [-.1,.1])for(const z of [-.047,.047]){
         const h=u*sin(b)+w*cos(b);
         const localY=panel.position.y+h*cos(a)-z*sin(a);
         const localZ=panel.position.z+h*sin(a)+z*cos(a);
         assert(world.woodAt(at(u*cos(b)-w*sin(b),localY,localZ)));
         visible++
      }
   }
   if(r.height<1.201){
     cast(at(0,1.239,14),at(0,1.239,-1),false);crossed++
   }else if(r.height>1.49){
     const top=mesh.children[4].position.y;
     cast(at(0,top,14),at(0,top,-1),true);fall++
   }
 }
 assert.equal(landed,1);assert(world.report()[0].height<.8);
 cast(at(0,1.05,10),at(0,1.05,-1),false);
 cast(at(0,.59,10),at(0,.59,-1),true);
}
assert(visible>1e5&&crossed>0&&fall>0);
console.log('木障双向实射',fired,'挡住',open,'通过，四板翻落',visible,'处角点，落途中',fall,'次拦下',crossed,'次已露空')
