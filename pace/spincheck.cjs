'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const make=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/footwork.js','utf8')+'\nmakeGardenFootwork');
const {sin,cos,min,max,abs,hypot,atan2,PI}=Math;
const yaw=x=>atan2(sin(x),cos(x));
const flat={floor:()=>0},contact=(s)=>({sign:s,x:s*.151,y:0,z:s*.154,turn:0,pitch:0});
const fallback=[contact(1),contact(-1)];
function project(a,f){
 const {x,y,z,turn,pitch}=f,t=a+turn+.12*f.sign-.078;
 return {x:x*cos(a)+z*sin(a),y,z:z*cos(a)-x*sin(a),t,pitch};
}
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const quant=(a,p=.5)=>+(a.sort((x,y)=>x-y)[Math.floor((a.length-1)*p)]||0).toFixed(4);
function check(rate,fps,sign,amount){
 const {step}=make(),who={},p={x:0,y:0,z:0},dt=1/fps;
 let a=0,t=0,d=0,ankle=0,toe=0,jump=0,high=0,both=0,air=0;
 let prev;
 const mark=(frames,dir)=>{
   for(let n=0;n<frames;n++){
     const da=dir===0?0:sign*dir*min(abs(sign*amount*max(dir,0)-a),rate*dt);
     t+=dt;a+=da;
     const u=step(who,p,a,t,1,flat);
     const pair=(u?u.shoes:fallback).map(f=>project(a,f));
     if(prev){
        const m=pair.map((f,k)=>dist(f,prev[k]));
        const r=pair.map((f,k)=>abs(yaw(f.t-prev[k].t)));
        const q=pair.map((f,k)=>max(f.y,prev[k].y));
        if(da||u){
          d+=abs(da);ankle+=min(...m);
          toe+=min(...m.map((x,k)=>x+.13*r[k]));
          high=max(high,min(...q));
          if(min(...q)>.018)air+=dt;
          if(m.every(v=>v>dt*.03))both+=dt
        }
        jump=max(jump,max(...m)/dt)
     }
     prev=pair;
   }
 };
 const sec=amount/rate;mark(2,0);mark(Math.ceil(sec*fps),1);
 mark(Math.ceil(.54*fps),0);mark(Math.ceil(sec*fps),-1);mark(Math.ceil(.54*fps),0);
 return {rate,fps,sign,angle:+amount.toFixed(3),ankle:ankle/d,toe:toe/d,jump,high,both:both*.5/sec,air};
}
const all=[];
for(const rate of [.13,.33,.67,.765,1.48,2.53,4.35,5.6,6.8]){
  const set=[];
  for(const fps of [15,20,25,30,48,60,90,120,144,240])for(const sign of [-1,1]){
    for(const a of [min(rate*.81,.37),min(rate*2.1,1.65),min(rate*4.1,3.131)]){
      const v=check(rate,fps,sign,a);all.push(v);set.push(v)
    }
  }
  const q=(key,p)=>quant(set.map(t=>t[key]),p);
  assert(set.every(t=>Number.isFinite(t.ankle+t.toe+t.jump+t.high)));
  assert(q('ankle',.95)<(rate<=2.53?.002:.028),'both heels travelled through a turn');
  assert(q('toe',.95)<(rate<=2.53?.002:.038),'toe slipped with the support foot');
  assert(q('high',1)<.01,'both shoes left the ground in place');
  assert(q('jump',1)<6.3,'shoe jumped between supports');
  console.log('转',rate,'滑/弧度',q('ankle'),q('ankle',.95),'鞋尖',q('toe',.95),'双移',q('both',.95),'跃动',q('jump',1),'悬空',q('high',1));
}
console.log('9 档转速、10 档帧率、正反两向各 3 种角度共',all.length,'次，转身换脚通过');
