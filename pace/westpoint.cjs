'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {hypot,sin,cos,PI,max,abs}=Math;
const code=fs.readFileSync(__dirname+'/../campaign/fieldkit.js','utf8');
const cue=new Function(code.slice(code.indexOf('function gardenWestPoint('),code.indexOf('function makeFieldKit('))+'return gardenWestPoint')();
const man={x:1668.5,z:742.5,dir:PI/2};
assert.equal(cue(man,null,7),null);
assert.equal(cue(man,[man.x,man.z],7),null);
let n=0,checks=0,worst=0,error=0,peak=0;
for(const rate of [12.5,15,20,24,30,40,60,90,120,144,180]){
 for(let i=0;i<72;i++){
   const a=i*PI/36,b=(i*23+7)*PI/36;
   const mark=[man.x+sin(b)*25,man.z+cos(b)*25];
   const signal=cue({...man,dir:a},mark,7);
   let last=null,both=0;
   assert.equal(signal.sample(6.99),null);assert.equal(signal.sample(9.87),null);
   for(let k=0;k/rate<2.82;k++){
     const w=signal.sample(7+k/rate);
     assert(w);checks++;
     if(w.reach>.93){
       const d=w.dir+w.arm;
       error=max(error,hypot(sin(d)-sin(b),cos(d)-cos(b)));
       assert(abs(w.arm)<1.73);
       both++
     }
     if(last){
       const angle=abs(w.dir-last.dir)*rate;
       peak=max(peak,angle);
       if(w.reach>.99)worst=max(worst,angle)
     }
     last=w
   }
   assert(both>=9);
   n++
 }
}
assert(error<1e-10&&worst<1.5&&peak>2&&peak<4);
console.log('西岸转身',n,'组',checks,'帧。手臂伸直时最大转速',worst,'手臂方向误差',error,'全程最大转速',peak)
