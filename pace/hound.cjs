'use strict';
// The rendered route is exercised by yellow.cjs. On a flat stretch of
// bank, vary the player's stopping point, return visit and frame rate.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const load=name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
const source=load('bridgehound').replace('model=body(T,layer,nav)',
  'model={root:{},draw(){},nose(x){return x}}');
const {create,bank}=vm.runInNewContext(load('tea')+'\n'+source+'\nGardenBridgeDog');
const T={Vector3:class{},Quaternion:class{}};
const nav={floor:()=>0,clear:(x,z)=>z>1160.7,line:()=>true};
const world={free:()=>true};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let trips=0;
for(const dt of [1/60,.05,.064]){
 for(const ride of [false,true]){
   for(const bowl of [0,1,2]){
     for(const [x,z] of [[745.27,1166.63],[745,1166],[745,1165.38],[744,1166.52],[744.3,1165.6],[743.4,1164.27],[742.5,1163.5],[742.22,1164.62],[744,1167.69],[744.76,1167.34],[744.38,1167],[745,1167.73]]){
       const dog=create(T,{},nav,world),q={bowl},p={x:716,z:1163,speed:0};
       const frame={ride,quiet:true,yaw:Math.PI/2,hear:true};
       let elapsed=0;
       function run(seconds){
         for(let i=0;i*dt<seconds;i++){
           elapsed+=dt;
           const before=dog.status();
           dog.tick(p,elapsed,dt,q,frame);
           const d=dog.status();
           if(!before)continue;
           const traveled=distance(d,before);
           assert(traveled<=3.53*dt);
           if(traveled>.00001){
             assert(Math.abs(Math.sin(d.dir)*traveled-(d.x-before.x))<.00001);
             assert(Math.abs(Math.cos(d.dir)*traveled-(d.z-before.z))<.00001);
             assert(distance(d,p)>(ride?1.05:.68)||distance(d,p)>distance(before,p))
           }
         }
       }
       run(.54);p.x=719;run(6);
       assert(dog.status().led&&dog.status().state==='等人');
       // Simulate a rider passing on the other side and stopping on the path.
       p.x=x;p.z=z;run(18);
       const d=dog.status();
       assert.equal(d.state,'到家',JSON.stringify({dt,ride,bowl,x,z,d}));
       assert(distance(d,bank.at(-1))<2.11);
       assert.equal(q.bowl,bowl);
       dog.close();assert.equal(dog.status(),null);assert.equal(dog.cue,'');
       trips++
     }
   }
 }
 const p={x:743.2,z:1164,speed:0},q={bowl:4},dog=create(T,{},nav,world);
 let voice='';
 for(let i=0;i*dt<3;i++)voice=dog.tick(p,i*dt,dt,q,{quiet:true,yaw:2.5,hear:true})||voice;
 assert(voice.includes('小宁')&&voice.includes('那条鱼'));
 assert.equal(dog.status().state,'到家');
 p.x=1800;dog.tick(p,4,dt,q,{});assert.equal(dog.status(),null);
}
console.log('米粒 · 让过堵路的马和行人',trips,'次，认得送回来的碗，走远或退出后收起')
