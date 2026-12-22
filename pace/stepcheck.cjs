'use strict';
// Independent of the renderer. Replay guard, escort, stair, pursuit and
// stop/turn/reload at many simulation rates, including difficult hitch frames.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const make=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/footwork.js','utf8')+'\nmakeGardenFootwork');
const {sin,cos,min,max,abs,hypot,atan2}=Math;
function project(p,angle,foot,scale){
 const {x,y,z,turn,pitch}=foot;
 return {x:p.x+scale*(x*cos(angle)+z*sin(angle)),y:p.y+scale*y,
     z:p.z+scale*(z*cos(angle)-x*sin(angle)),dir:angle+turn,pitch,pinned:foot.pinned}
}
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const quant=(a,p=.5)=>+(a.sort((x,y)=>x-y)[Math.floor((a.length-1)*p)]||0).toFixed(3);
const sectors={
 patrol:[[3,1.44,0],[.49,0,0]],
 slope:[[4,1.22,0],[.35,0,0]],
 sprint:[[3,3.22,0],[.54,0,0]],
 pivot:[[.55,0,5.6],[.5,0,0],[.62,0,-5],[.5,0,0]],
 break:[[.7,1.44,0],[.39,0,-6.8],[.93,2.45,0],[.43,0,0],[.45,0,6.8],[.64,1.25,0],[.6,0,0]],
 turn:[[.92,1.55,0],[.57,1.62,2.2],[.76,1.47,0],[.12,1.55,4.85],[.91,1.55,0],[.36,0,0]]
};
for(const [name,seq] of Object.entries(sectors)){
 const nav={floor:(x,z)=>name==='slope'?.16*z+.04*x:0};
 const v=[],gt=[],separation=[],wide=[],angular=[],slip=[],plant=[],high=[],base=[];
 for(const fps of [15,20,25,30,48,60,90,120,144,165,240])for(const size of [.92,1,1.05]){
   const {step,clear}=make(),who={},p={x:0,y:0,z:0},dt=1/fps;
   let t=0,a=0,prev=null,b=null,pace=0;
   assert.equal(step(who,p,a,t,size,nav),null);
   for(const [seconds,speed,w] of seq)for(let n=0;n<Math.round(seconds*fps);n++){
     t+=dt;a+=w*dt;pace=min(pace+8.4*dt,speed);
     p.x+=sin(a)*pace*dt;p.z+=cos(a)*pace*dt;p.y=nav.floor(p.x,p.z);
     b=step(who,p,a,t,size,nav);
     if(!b){prev=null;continue}
     const pair=b.shoes.map(f=>project(p,a,f,size));
     for(const f of b.shoes)assert.ok([f.x,f.y,f.z,f.turn,f.pitch].every(Number.isFinite));
     separation.push(dist(...pair));wide.push(max(...b.shoes.map(f=>abs(f.z))));
     if(prev){
       const d=pair.map((f,k)=>dist(f,prev[k]));
       v.push(max(...d)/dt);
       angular.push(max(...pair.map((f,k)=>{const turn=f.dir-prev[k].dir;return abs(atan2(sin(turn),cos(turn)))/dt})));
       const rise=pair.map((f,k)=>(f.y-prev[k].y)/dt);
       gt.push(max(...rise.map(abs)));
       high.push(max(...b.shoes.map(f=>f.y)));
       base.push(min(...pair.map(f=>f.y-nav.floor(f.x,f.z))));
       if(speed>0&&speed<1.8&&n>3){
         slip.push(min(...d)/(pace*dt));
         for(const [k,f] of pair.entries())if(f.pinned&&prev[k].pinned)plant.push(d[k]/dt);
       }
     }
     prev=pair
   }
   assert.ok(!b,'停步后没有归还射击站姿');
   p.x+=3.4;assert.equal(step(who,p,a,t+dt,size,nav),null);
   p.z+=.02;assert.ok(step(who,p,a,t+dt*2,size,nav));
   assert.equal(step({},p,a,t+dt*3,size,nav),null);
   assert.equal(step(who,p,a,t-.1,size,nav),null);
   clear();
   assert.equal(step(who,p,a,t,size,nav),null)
 }
 assert(quant(separation,0)>.117,name+' 两靴交错');
 assert(quant(angular,1)<22,name+' 鞋尖跳转');
 assert(quant(wide,1)<.39,name+' 步幅超出关节范围');
 assert(quant(high,1)<.19&&quant(base,0)>-.042,name+' 落地高度异常');
 assert(quant(gt,1)<4.6&&quant(v,1)<12,name+' 换脚瞬移');
 if(name==='patrol'||name==='slope')assert(quant(plant,1)<.002,name+' 支撑脚滑动');
 if(slip.length)assert(quant(slip,.98)<.01,name+' 两脚同时滑动');
}
console.log('6 种步态、11 档帧率、3 种身量，原地转身、坡路、追逐与换脚通过');
