'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
function journey(directory=path.resolve(__dirname,fs.existsSync(path.join(__dirname,'../campaign/chronicle.js'))?'../campaign':'../yuanmingyuan/campaign')){
 const source=['chronicle','voices','threads9','threads17','campaign_routes','extended_routes','outposts','director'].map(name=>{
  const file=path.join(directory,name+'.js');
  return name==='outposts'&&!fs.existsSync(file)?'':fs.readFileSync(file,'utf8')
 }).join('\n');
 return vm.runInNewContext(source+'\nplanJourney(CAMPAIGN_LOOPS)',Object.create(null),{timeout:3000})
}
function group(events,tag,fn=()=>1){return events.reduce((r,e)=>{const k=tag(e);r[k]=Math.round(((r[k]||0)+fn(e))*1e5)/1e5;return r},{})}
function summarize(dir){
 const {route,events,chapters,traveled,meters,royal,full,spans=[]}=journey(dir);
 // onFoot now controls pace on approach. Riding is a choice from the
 // bridge until the release at 109, then from the far bank to the reunion.
 const hitch=events.findIndex(t=>t.id===4);
 const groundOnly=(n,e)=>n<=hitch||e.id===110||e.id===111;
 let prev=0,steps=[];
 // seq 是任务点在 events 中的下标（存档进度），与运行时的 index 一致；台本编号见 e.id。
 for(const [n,e] of events.entries())for(const t of [e.entry,e].filter(Boolean)){
   assert.ok(t.i>prev&&t.i<route.length);
   assert.deepEqual([...route[t.i]],[t.x,t.z]);
   steps.push({...t,seq:n,leg:+(t===e.entry),meters:traveled[t.i]-traveled[prev],foes:Math.min(t.count,t.enemies.length)*t.waves,
    group:n>royal?'escort':groundOnly(n,e)?'foot':'choice'});
   prev=t.i;
 }
 const story=id=>events.find(e=>e.id===id);
 const ford=traveled[story(110).i+2]-traveled[story(110).i];
 const follow=steps.reduce((s,e)=>s+e.meters/(e.group==='escort'?4.37:2.34),0)-ford/2.34;
 const ride=steps.reduce((s,e)=>s+e.meters/(e.group==='foot'?2.34:4.37),0)-ford/2.34;
 const byKind=group(steps.filter(e=>e.device),e=>e.device);
 const planned=steps.reduce((n,s)=>n+s.foes,0);
 // One possible off-camera reinforcement per chapter. The previous file
 // can still be visible during a crossing, including its retiring members.
 const peak=2*(1+Math.max(...steps.map(t=>t.count)));
 const stats={surveyMeters:full,filmed:spans.reduce((s,e)=>s+e.meters,0),transfers:spans.length,planned,peak,ceiling:planned+chapters.length,route:route.length,meters,ford,stages:steps.length,chapters:chapters.length,events:events.length,royal,travel:group(steps,e=>e.group,e=>e.meters),
   foes:group(steps,e=>e.group,e=>e.foes),waves:group(steps,e=>e.group,e=>e.waves),encounters:steps.filter(e=>e.foes).length,stations:byKind,
   nominal:{walkThenRide:Math.round(follow),rideWhenPossible:Math.round(ride)}};
 return {stats,steps,chapters}
}
module.exports={journey,summarize};
if(require.main===module)console.log(summarize(process.argv[2]).stats);
