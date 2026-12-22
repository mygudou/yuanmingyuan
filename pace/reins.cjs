'use strict';
// Import actual checkpoints. No edit to player state or map coordinates.
const assert=require('node:assert/strict');
module.exports=async function reins({story},api){
 const {actions:a}=story,{press}=a;
 const {select,op}=require('./migration.cjs').filePicker(story,api);
 const {events}=require('./route.cjs').journey();
 const step=(n=1)=>{
   for(let i=0;i<n;i++){story.advance(.04);story.after()}
   return story.status()
 };
 const ui=id=>api.document.getElementById('st'+id);
 const tap=k=>{press(k,true);press(k,false)};
 const position=({p})=>[p.x,p.z];
 const menu=api.document.createElement('section');
 a.options(menu);
 const option=(key,target=menu)=>target.dataset.rule===key?target:
   target.children.map(child=>option(key,child)).find(Boolean);
 async function load(id,ride){
   if(story.mode==='play'){tap('Escape');a.quit()}
   const index=events.findIndex(t=>t.id===id),arc=events[index].arc;
   const slot={index,leg:0,found:0,elapsed:180,chapterTime:4,kills:0,saved:0,loot:0,safe:99,marks:0,ride,weapon:ride?'pistol':'rifle',streak:0,completed:false};
   assert.ok(await select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));
   op('ApplySave');a.continue();a.next();
   const s=step(3);
   assert.equal(s.id,id);assert.equal(s.mode,'play');assert.equal(s.ride,ride);
   assert(ui('RangeScore').hidden&&ui('RangeLeft').hidden);
   assert.equal(ui('Pips').children.length,1);
   assert.equal(s.auto,false);assert(!s.latched.includes('KeyQ'));
   return s
 }
 for(const toggle of [false,true]){
   if(toggle!==a.toggle)option('toggle').click();
   const start=()=>{press('KeyQ',true);if(toggle)press('KeyQ',false)};
   const stop=()=>{if(toggle)tap('KeyQ');else press('KeyQ',false)};
   const s=await load(23,true);
   assert.equal(s.road.access,false);assert(s.road.familiar);
   start();
   const moving=step(8);
   assert.ok(moving.auto,JSON.stringify(moving.road));
   assert.notDeepEqual(position(moving),position(s));
   stop();
   const still=step(10);
   assert.deepEqual(position(still),position(moving));assert.equal(still.p.speed,0);
   assert(!still.auto&&!still.latched.includes('KeyQ'));
   start();assert.ok(step().auto);
   press('KeyA',true);const turn=step();press('KeyA',false);
   assert(!turn.auto&&!turn.latched.includes('KeyQ'));assert(!step().auto);
   a.releaseTaps();press('KeyQ',false);
   start();assert(step().auto);tap('Escape');assert.equal(story.mode,'pause');
   assert(!story.status().auto);a.resume();assert(!step(3).auto);
   await load(23,false);start();
   assert(!step().auto);press('KeyQ',false);
   option('access').click();
   start();assert(step().auto);
   press('Aim',true);
   const aim=step();
   assert(!aim.auto&&!aim.latched.includes('KeyQ'));
   press('Aim',false);a.releaseTaps();press('KeyQ',false);
   const hiding=await load(50,true);
   assert(hiding.road.stealth,JSON.stringify(hiding.road));
   start();const blocked=step();
   assert(!blocked.auto&&!blocked.latched.includes('KeyQ'));
   assert.deepEqual(position(blocked),position(hiding));
   press('KeyQ',false);option('access').click();
   console.log(toggle?'点按':'按住','熟路交还、松手、转向、暂停、步行、代行、举枪、潜行均通过')
 }
};
