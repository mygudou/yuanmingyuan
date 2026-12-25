'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
const {GardenDay:day,GardenRoad:road,GardenBridle:care,GARDEN_TRACKS:tracks,gardenRecord,validGardenRecord}=
 vm.runInNewContext(['roads','bridle','memory','checkpoints'].map(read).join('\n')+
 '\n;({GardenDay,GardenRoad,GardenBridle,GARDEN_TRACKS,gardenRecord,validGardenRecord})');
const journey=require('./route.cjs').journey(),{events,route,spans,meters,survey,traveled}=journey;
const stages=events.flatMap(e=>e.entry?[e.entry,e]:[e]);
let end=0,walked=0,filmed=0;
for(const t of stages){
 assert(t.approach>=end&&t.approach<t.i);
 if(t.crossing){
   const s=t.crossing;
   assert.equal(s.from,end);assert.equal(s.to,t.approach);
   assert.equal(survey[s.to]-survey[s.from],s.meters);
   assert.equal(traveled[s.from],traveled[s.to]);
   assert(!stages.some(e=>e.i>s.from&&e.i<=s.to));
   filmed+=s.meters
 }
 let length=0;
 for(let j=t.approach+1;j<=t.i;j++){
   const [x,z]=route[j],[a,b]=route[j-1];
   length+=Math.hypot(x-a,z-b);assert(traveled[j]>traveled[j-1])
 }
 assert(Math.abs(length-(traveled[t.i]-traveled[end]))<.00001);
 walked+=length;end=t.i
}
assert(Math.abs(walked-meters)<1e-6&&meters>=12000&&meters<=14000);
assert(Math.abs(journey.full-walked-filmed)<1e-6);
assert.equal(new Set(tracks.map(q=>q[1])).size,24);
assert.equal(tracks.length,24);
for(const flag of ['combat','stealth','armed','post','loud','panic','fire','action','air']){
 for(const access of [true,false])for(const ride of [true,false]){
   assert(!road.allowed({[flag]:true,ride,familiar:true,access}),flag)
 }
}
assert(!road.allowed({ride:true}));assert(!road.allowed({familiar:true}));
assert(road.allowed({ride:true,familiar:true}));assert(road.allowed({access:true}));
assert.deepEqual(Object.values(road.aids({difficulty:2,aid:1,line:1,mini:1})),[false,false,false]);
const record=gardenRecord(),b=care.create(record.horse);
for(const patch of [{trust:4},{panic:-1},{wood:3},{memories:128},{tired:NaN},{injury:'0'},{extra:true}]){
 assert(!validGardenRecord({...record,horse:{...record.horse,...patch}}));
}
for(const feature of ['stairs','bridge','water','pottery','fuse','lead'])assert(care.terrain({[feature]:true})<1);
assert(b.call({fire:true,distance:26})<0);
assert(b.call({fire:true,distance:26,urgent:true})===0);
assert(b.call({distance:19})>0);
const careOnce=k=>{
 assert(!b.tend(k,.5,true));assert(!b.tend(k,.02,false));
 const before=b.snapshot().trust;assert(b.tend(k,3.3,true));assert(b.snapshot().trust>before);
 const now=b.snapshot();assert(!b.tend(k,8,true));assert.deepEqual(b.snapshot(),now)
};
for(const k of ['neck','bean','blind','splinter','drink']){
  assert(care.grounded(k));
  for(const dt of [.016,.04,.078]){
    const g=care.create(record.horse);
    const n=Math.ceil(care.duration(k)/dt-1e-9);
    for(let i=0;i<n-1;i++){
      const before=g.progress;assert(!g.tend(k,dt,true));
      assert(g.progress>before&&g.progress<1);
    }
    assert(!g.tend(k,dt,false));assert.equal(g.progress,0);assert(!g.done(k));
    for(let i=0;i<=n;i++)g.tend(k,dt,true);
    assert(g.done(k));assert(!g.action);assert.equal(g.progress,0)
  }
}
assert(!care.grounded('quiet'));assert(!care.grounded(''));
careOnce('neck');careOnce('bean');
assert(b.fright(.94));assert(b.scared);b.tick(.32,{speed:8,ride:true});assert(b.buck>.1);
careOnce('quiet');careOnce('blind');assert.equal(b.call({distance:19}),0);
for(let i=0;i<50;i++)b.tick(.04,{speed:0,braced:true});assert(!b.scared);
b.tick(.04,{speed:3,splinters:true});const wounded=b.pace;assert(wounded<1);careOnce('splinter');assert(b.pace>wounded);
for(let i=0;i<1600;i++)b.tick(.04,{speed:8,ride:true});
assert(b.tired);careOnce('drink');assert(!b.tired);
b.tick(.04,{speed:3,last:1});assert(b.pace<.72&&b.pace>.3);
b.restore(record.horse);assert.equal(b.pace,1);assert(!b.done('neck'));
console.log('园路实走',Math.round(walked),'米，镜头',spans.length,'段，24 条现场线索，交战、潜行与火区禁代行，枣红四项状态和六次照料通过');

const skies=Array.from({length:24},(_,i)=>day.sky(i));
assert.deepEqual(skies,[...Array(4).fill(1),...Array(20).fill(4)]);
const grades=skies.map((_,i)=>day.grade(i));
assert.deepEqual([...new Set(grades.map(g=>g.mark))],['黄昏','暮色','月夜','烟起','火光','将明']);
assert.equal(new Set(grades.map(g=>JSON.stringify(g))).size,24);
assert.ok(grades[0].setting===1&&grades[17].embers===1&&grades[23].east===1);
for(let j=0;j<24;j++){
 const visible=day.light(j,false,false,0);
 if(j>=1&&j<=9)assert(visible<=day.light(j-1,false,false,0));
 if(j>=21)assert(visible>day.light(j-1,false,false,0));
 assert(visible>=.265&&visible<.75);
 assert.equal(day.light(j,true,false,0),.08);
 assert.equal(day.light(j,false,true,0),1);
 assert.equal(day.light(j,false,true,18),visible);
 assert(day.light(j,false,true,7)>visible)
}
console.log('天色 · 24 章顺序、明暗处与 18 米火光边界通过');

// Use the drawing surface and camera projection. A resized window, scope
// or portrait screen changes detail range without respawning the actor.
{
 const make=vm.runInNewContext(read('roads')+'\n;makeGardenStitches');
 const scene={},group={visible:true,parent:scene};
 const eye={isPerspectiveCamera:true,userData:{},projectionMatrix:{elements:[]},matrixWorldInverse:{elements:[0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,1]}};
 const pieces=['发丝 · 睫毛与眉毛','盘扣 · 纽袢与扣头','辫梢','眼瞳','袖口','手掌','火绳枪'].map(name=>({isMesh:true,name,visible:true}));
 const pos={x:0,y:0,z:-6};
 const figure={g:{visible:true,parent:group,traverse:fn=>pieces.forEach(fn),getWorldPosition:out=>Object.assign(out,pos)}};
 const thread=make({Vector3:class {}});
 assert.equal(thread.remember(figure),figure);
 thread.remember(figure);
 function view(d,p=2,h=720){
    pos.z=-d;eye.projectionMatrix.elements[5]=p;
    const skip=[];
    thread.trim(eye,scene,h,skip);
    assert(pieces.every(p=>p.visible||p===pieces[1]));
    return skip
 }
 const distant=pieces.slice(0,2);
 assert.deepEqual(view(6),[]);assert.deepEqual(view(7),[]);
 pos.x=6;assert.deepEqual(view(7),[]); // Near the edge, same detail
 assert.deepEqual(view(8),distant);
 assert.deepEqual(view(7),distant); // Don't flicker on a small change of view
 assert.deepEqual(view(6),[]);
 assert.deepEqual(view(9),distant);
 assert.deepEqual(view(9,4),[]);assert.deepEqual(view(9,2,1440),[]);
 assert.deepEqual(view(4.95,1,256),[]);
 pieces[1].visible=false;assert.deepEqual(view(22),[pieces[0]]);pieces[1].visible=true;
 group.visible=false;assert.deepEqual(view(18),[]);group.visible=true;
 group.parent=null;assert.deepEqual(view(18),[]);group.parent=scene;
 eye.userData.allSides=true;assert.deepEqual(view(18),[]);eye.userData.allSides=false;
 eye.matrixWorldInverse.elements[14]=16;assert.deepEqual(view(20),[]);
 assert.deepEqual(view(-6),[]);
 console.log('镜头 · 远近、画幅、举枪、临界呼吸、离场、隐藏部件和环视通过')
}
