'use strict';
// Exact heights are more important than speed. Independently scan each
// hall's old tread list, including coincident steps and diagonal corners.
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const path=__dirname+'/../garden/';
const html=fs.readFileSync(path+'garden.html.in','utf8');
const index=JSON.parse(zlib.inflateSync(fs.readFileSync(path+'assets/detail.zlib')));
function section(from,to){
 const a=html.indexOf(from),b=html.indexOf(to,a+from.length);
 assert(a>=0&&b>a&&b-a<3200,from);
 return html.slice(a,b)
}
const {insert,top,stairs}=new Function('let gardenTreads=null,bU=0,lU=0,TL=new Map();\n'+
 section('function gardenWalk(grid,step)','function gardenNear(')+'\n'+section('function dU(e,A,t=null)','function scA(')+
 '\nreturn {insert:gardenWalk,top:gardenTreadTop,stairs:dU}')();
for(const area of ['VL','TL','LL','BL','ZL']){
 assert(html.includes('return gardenTreadTop('+area+',e,A)'));
 assert.equal(html.split(area+'=new Map()').length,4)
}
// Retain the fixed staircase at the pavilion and the passage under it.
assert.equal(stairs(522,306.38),.96);
assert.equal(stairs(522,303.035),.96+18*.156);
assert.equal(stairs(516,304,3.23),3.768);
assert.equal(stairs(516,304,1.11),null);
function old(steps,x,z){
 let answer=null;
 for(let j=0;j<steps.length;j++){
   const r=steps[j];
   if(Math.abs(r[0]-x)>r[8]||Math.abs(r[1]-z)>r[8])continue;
   const [a,b,w,d,y,c,s,cut]=r;
   if(answer!==null&&y<=answer)continue;
   const u=Math.abs(c*(x-a)-s*(z-b)),v=Math.abs(s*(x-a)+c*(z-b));
   if(u<=w&&v<=d&&(!cut||u+v<=w*Math.SQRT2))answer=y
 }
 return answer
}
let probes=0,nearby=0,comparisons=0,shore=0;
function same(grid,steps,x,z,wide=false){
 const y=top(grid,x,z);
 assert.equal(y,old(steps,x,z));
 if(wide){
   comparisons+=steps.length;
   nearby+=grid.get(Math.floor(x/8)+1024*Math.floor(z/8))?.length||0
 }
 probes++
}
const all=new Map(),merged=[];
function visit(steps){
 const grid=new Map();
 for(const p of steps){insert(grid,p);insert(all,p);merged.push(p)}
 for(const [a,b,w,d,,c,s] of steps){
    same(grid,steps,a,b);
    for(const sign of [-1,1])for(const edge of [-1e-8,0,1e-8]){
       const u=sign*(w+edge),v=sign*(d+edge);
       same(grid,steps,a+c*u,b-s*u);
       same(grid,steps,a+s*v,b+c*v);
       same(grid,steps,a+c*u+s*v,b-s*u+c*v);
       same(grid,steps,a+c*u-s*v,b-s*u-c*v)
    }
    for(const k of [0,1]){
       const x=(Math.floor(a/8)+k)*8,z=(Math.floor(b/8)+k)*8;
       same(grid,steps,x,b);
       same(grid,steps,a,z);
       same(grid,steps,x,z)
    }
 }
}
for(const parcel of Object.values(index))visit(parcel[3]);
for(let i=0;i<20;i++){
 const angle=Math.PI*i/10,c=Math.cos(angle),s=Math.sin(angle);
 visit([[-8,-8,1,4,-5,c,s,false,5],[-8,-8,.4,.5,2,c,s,false,.9],
        [-8,-8,.7,.71,1,c,s,true,1.41],[0,0,8,1,0,c,s,false,9]])
}
for(let i=0;i<merged.length;i+=4){
 const [x,z]=merged[i];
 same(all,merged,x,z,true)
}
for(let i=0;i<640;i++){
 const x=1699+i*.125,z=456-i*.09;
 same(all,merged,x,z,true);shore++
}
assert(nearby*30<comparisons);
console.log('台阶、斜廊、门槛',merged.length-80,'处，逐点比对',probes,'次，含北坡',shore,'次。全表与分格候选',comparisons,nearby)
