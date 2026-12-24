'use strict';
// Sample the whole walk against the live elevation map, in both
// directions, including the steps out of the tent and into the tea stall.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const text=fs.readFileSync(__dirname+'/../campaign/tinker.js','utf8');
const {point,length}=vm.runInNewContext(text+'\n;GardenTinker');
module.exports=function check(nav){
 let samples=0,largest=0,clearance=1e8;
 for(const dir of [1,-1]){
    let y;
    for(let j=0;j<=Math.ceil(length*30);j++){
       const now=Math.min(length,j/30),at=dir>0?now:length-now;
       const {x,z}=point(at);
       if(y==null)y=nav.floor(x,z);
       assert(nav.clear(x,z,y,.32),'铜匠遇阻 '+[x,z,y,dir,at]);
       const h=nav.floor(x,z,y);
       largest=Math.max(largest,Math.abs(h-y));
       y=h;samples++;
       if(at>length-23)clearance=Math.min(clearance,Math.hypot(x-745.8,z-1163.99))
    }
 }
 console.log('桥上往返',samples,'点，最大台阶',largest,'与停在舆图落点的马相距',clearance);
 assert(largest<=.46);
 assert(clearance>1.25)
}
