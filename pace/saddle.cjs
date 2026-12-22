'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
module.exports=async function saddle(engine,api){
 const {story,inputDevice}=engine;
 const {document,innerWidth,innerHeight}=api,find=id=>document.getElementById(id);
 const {select,op}=require('./migration.cjs').filePicker(story,api);
 const {events}=require('./route.cjs').journey(),a=story.actions;
 const touch=!!process.env.TOUCH,hand=touch&&require('./handset.cjs')(find,innerWidth,innerHeight,story);
 const {press}=hand||inputDevice,dt=Number(process.env.DT||.04),tap=k=>{press(k,true);press(k,false)};
 const tick=sec=>{
   let q=story.status();
   for(let i=0;i*dt<sec-1e-6;i++){story.advance(dt);q=story.status();if(hand)hand.context(q)}
   return q
 };
 const pack=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/checkpoints.js','utf8')+'\ngardenRecord()');
 async function load(id,hp,cloth=2,weapon='pistol',improved=false){
   a.quit();
   const index=events.findIndex(t=>t.id===id);
   const chapter=events[index].arc+1,leg=0;
   const slot={index,leg,found:0,elapsed:180,chapterTime:4,kills:0,saved:0,loot:0,safe:99,marks:0,ride:true,weapon,streak:0,completed:false,
     pack:{...pack,hp,cloth,improved,reserve:10,supplied:chapter-1,smokeWait:17}};
   assert(await select({game:'圆明三园·最后一骑',version:6,chapter,best:23,slot}));
   op('ApplySave');a.continue();a.next();
   for(let i=0;i<300&&(i*dt<.64||story.status().transit);i++)tick(dt);
   const q=tick(.46);
   assert.equal(q.mode,'play');
   return q
 }
 const id=Number(process.env.STOP_AT||75);
 let q=await load(id,49);
 const arr=s=>[s.chapter,s.id,s.ride,s.combat,s.p.speed,s.ready,s.canBind,s.bandage,s.p.hp,s.kit.cloth,s.threat,s.warning,s.escort?.question,s.foes[0]?.[1],s.roadside,find('stPrompt').textContent];
 console.log('停下',arr(q));
 const stock=q.kit.cloth;
 assert.ok(q.ride&&q.canBind);
 assert.match(find('stPrompt').textContent,/包扎/);
 press('KeyE',true);q=tick(.93);
 assert(q.bandage>.8&&q.kit.cloth===stock);
 press('KeyW',true);q=tick(.28);press('KeyE',false);press('KeyW',false);
 assert.deepEqual([q.bandage,q.p.hp,q.kit.cloth],[0,49,stock]);assert.ok(q.p.speed>.08);
 q=tick(2);assert.ok(q.canBind,JSON.stringify(arr(q)));
 press('KeyE',true);q=tick(.9);assert.ok(q.bandage>.8);
 const shots=q.shotCount;
 tap('Fire');q=tick(.2);press('KeyE',false);
 assert.deepEqual([q.bandage,q.p.hp,q.kit.cloth,q.shotCount,q.ammo],[0,49,stock,shots+1,0]);
 console.log('走开和快速射击都可中断，第一枪有效，布未消耗');
 q=await load(id,68);
 const n=q.kit.cloth;
 assert.ok(q.ride&&q.canBind);
 assert.match(find('stPrompt').textContent,/包扎/);
 press('KeyE',true);q=tick(3.24);press('KeyE',false);
 assert.deepEqual([q.ride,q.p.hp,q.kit.cloth,q.bandage,q.canBind],[true,100,n-1,0,false]);
 console.log(touch?'触屏':'键鼠','停马包扎通过，未下马，耗布一条');
 await require('./sidefire.cjs')(engine,{load,press,tap,tick,dt,touch,find,
   look:(hand||inputDevice).look,release:()=>hand?hand.stats():inputDevice.release()});
};
