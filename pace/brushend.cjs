'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const build=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/streets.js','utf8')+'\nmakeStreets');
const {sin,cos,hypot,PI}=Math;
const T={Group:class{clear(){}}},layer={add(){}};
let steps=0,runs=0;
for(let j=0;j<24;j++)for(const along of [true,false])for(const sign of [-1,1])for(const side of [-1,1])for(const stride of [.024,.044,.065,.092,.104]){
 const theta=j*PI/12,c=cos(theta),s=sin(theta);
 const o={x:673.46,z:1185.98,c,s,w:.58,d:.41};
 const world=build(T,layer,{floor:()=>0,clear:()=>true},[]);
 const frame={parts:[o]};
 world.place(o);world.frames.push(frame);
 const u=along?c:s,v=along?-s:c;
 const point=(a,b)=>({x:o.x+sign*a*u-side*b*v,z:o.z+sign*a*v+side*b*u});
 const extent=along?o.w:o.d,edge=along?o.d:o.w;
 const space=(x,z)=>world.free(x,z,.38);
 const dx=sign*u*stride,dz=sign*v*stride;
 const p=point(-extent-.381,edge+.074);
 const move=(x,z)=>{
    if(!space(x,z))return false;
    assert(hypot(p.x-x,p.z-z)<=stride+1e-8);
    p.x=x;p.z=z;return true
 };
 const dot=()=>sign*((p.x-o.x)*u+(p.z-o.z)*v);
 let shifts=0;
 for(let i=0;i<260&&dot()<extent+.43;i++){
    if(!move(p.x+dx,p.z+dz)){
       assert(world.roundEnd(p,dx,dz,space,move),JSON.stringify([j,sign,side,along,stride,p]));
       steps++;shifts++
    }
    assert(space(p.x,p.z))
 }
 assert(shifts>0&&dot()>=extent+.43);
 const block=()=>{throw Error('这一步应该停下')};
 assert(!world.roundEnd(point(-extent-.38,0),dx,dz,space,block));
 assert(!world.roundEnd(point(-extent-.38,edge),dx,dz,()=>false,block));
 frame.player=true;
 assert(!world.roundEnd(point(-extent-.38,edge),dx,dz,space,block));
 runs++
}
console.log('木障',runs,'次，沿边',steps,'步。正面、身后没空位、自己的掩体，都没有自行让步。')
