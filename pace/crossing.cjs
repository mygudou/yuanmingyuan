'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ford=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/crossing.js','utf8')+'\nGardenCrossing');
const idle=ford.create(130);for(let n=0;n<1200;n++)idle.step(.062,{});
assert.equal(idle.sample().distance,0);
for(const dt of [.016,.04,.078]){
 function test(steady,pick,allMiss=false){
   const boat=ford.create(130);let posts=0,s;
   for(let t=0;t<260;t+=dt){
     s=boat.sample();
     if(posts<4&&s.distance>=[11,37,64,89][posts]){boat.damage(allMiss);posts++}
     const bailing=s.bail>0||s.water>.5,search=pick&&s.rolling&&s.age>1.7;
     const row=!search&&!bailing&&(steady||s.beat<1.08||s.beat>1.75);
     boat.step(dt,{row,search,bailing,wake:true});
     if(s.distance>=s.length)break
   }
   assert.equal(s.tooth,pick?1:2);assert.equal(posts,4);
   assert(s.emptied>=1&&s.time>120&&s.distance>=s.length);
   assert(!s.rolling);assert(s.water>=0&&s.water<=1);
   if(!steady)assert(s.clean>50);
   return s.time
 }
 const quick=test(false,false),save=test(false,true),steady=test(true,false,true);
 assert(quick<save&&save<steady&&save<180);
 console.log('渡湖',dt,'秒每帧，借势划桨 / 停桨捡牙 / 连续按住四次中弹',...[quick,save,steady].map(v=>v.toFixed(2)+' 秒'))
}
const leak=ford.create(130);
for(let i=0;i<3;i++)leak.damage(true);
leak.step(2,{row:true});assert.equal(leak.sample().distance,0);
leak.step(1.34,{bailing:true});leak.step(.05,{row:true});assert.equal(leak.sample().emptied,0);
leak.step(1.38,{bailing:true});leak.step(.8,{row:true});assert(leak.sample().distance>0);
