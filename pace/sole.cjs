'use strict';
// Inspect the speed of a returning heel just before contact. Testing
// pinned feet alone misses a short slide at the start and end of a run.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../campaign/footwork.js','utf8');
const make=vm.runInNewContext(source+'\nmakeGardenFootwork');
const {min,max,abs,hypot,sin,cos}=Math;
const nav={floor:()=>0};
let runs=0,frames=0,worst=0,widest=0,fastest=0,longest=0,swaps=0;
for(const speed of [1.42,1.83,2.28,2.48,2.68,2.91,3.22,3.45,3.92]){
   let slide=0,walk=0,near=[];
   for(const scale of [.98,1,1.024])for(const fps of [24,30,48,60,90,120,165,240]){
      const dt=1/fps,who={},p={x:0,z:0,y:0},a=.97;
      const feet=make();
      runs++;feet.step(who,p,a,0,scale,nav);
      let prev,contact=0,air=0;
      for(let i=1;i<fps*4;i++){
         const distance=min(speed,8.4*i*dt)*dt;
         p.x+=distance*sin(a);p.z+=distance*cos(a);
         const stride=feet.step(who,p,a,i*dt,scale,nav);
         if(!stride){prev=null;continue}
         const pair=stride.shoes.map(f=>({
            x:p.x+scale*(f.x*cos(a)+f.z*sin(a)),
            y:scale*f.y,z:p.z+scale*(f.z*cos(a)-f.x*sin(a)),
            own:f.z,fixed:f.pinned
         }));
         if(i>=fps&&prev){
            frames++;walk+=distance;
            const d=pair.map((f,k)=>hypot(f.x-prev[k].x,f.z-prev[k].z));
            const h=pair.map((f,k)=>max(f.y,prev[k].y));
            for(const [k,f] of pair.entries()){
               if(h[k]<.009)near.push(d[k]/dt);
               if(f.fixed&&prev[k].fixed)assert(d[k]<.00001,'落脚后漂移');
               widest=max(widest,abs(f.own));
               fastest=max(fastest,d[k]/dt);
               if(!prev[k].fixed&&f.fixed){swaps++;contact++}
            }
            // Attenuate the contribution of a boot as it leaves the
            // surface. Do not penalise both feet being high in the air.
            slide+=min(...d)*max(0,1-min(...h)/.016);
            if(min(...pair.map(f=>f.y))>.008)air++;
         }
         prev=pair
      }
      assert(contact>5,'没有走完三步');
      if(speed>2.54)assert(air>0,'奔跑失去腾空')
   }
   near.sort((a,b)=>a-b);
   const p95=near[Math.floor((near.length-1)*.95)];
   assert(near.length>2000,'近地样本不足');
   assert(p95<.2,'触地前后脚速过高 '+speed+' '+p95);
   assert(slide/walk<.008,'换脚时滑行 '+speed+' '+slide/walk);
   worst=max(worst,p95);longest=max(longest,slide/walk)
}
assert(widest<.39&&fastest<12,'跨步过远或脚尖跃迁 '+[widest,fastest]);
console.log('从巡逻到快跑',runs,'组',frames,'帧，落脚',swaps,'次，各组近地速度 P95 上限',worst.toFixed(3),'米/秒，每米滑移最多',Math.ceil(1000*longest),'毫米');

