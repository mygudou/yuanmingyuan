'use strict';
// The ride lives alongside a campaign. A malformed excursion, a full disk
// or another tab taking the next step must not abandon either record.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const text=['raiders','memory','shoe','album','checkpoints','tinker','tea','answerboat','ramble'].map(k=>fs.readFileSync(__dirname+'/../campaign/'+k+'.js','utf8')).join('\n');
const {events}=require('./route.cjs').journey();
const campaign='story',key='story.ramble',drive=new Map([[campaign,'留在原地']]);
let denied=false,full=false;
const localStorage={
  getItem(k){if(denied)throw Error();return drive.get(k)??null},
  setItem(k,v){if(full)throw Error();drive.set(k,v)}
};
const g=vm.runInNewContext(text+'\n;GardenRamble',{localStorage});
// New records may remember where an unloaded gun was put down.
{
  const {make,valid}=vm.runInNewContext(text+'\n;({make:gardenRecord,valid:validGardenRecord})');
  const old=make(),first={...old,loadLong:0,loadShort:0,reserve:1};
  assert(valid(old)&&valid(first));
  let cases=0;
  for(let long=0;long<=3;long++)for(let short=0;short<=3;short++){
    const partial=[long,short];
    for(const loadLong of [0,1])for(const loadShort of [0,1])for(const reserve of [0,1,13]){
      const ok=!!(reserve&&(long||short)&&!(long&&loadLong||short&&loadShort));
      assert.equal(valid({...first,reserve,loadLong,loadShort,partial}),ok);
      cases++
    }
  }
  for(const partial of [undefined,null,[],[3],[2,1,2],[-1,0],[0,4],[.4,0],['1',0],[3,NaN],{0:1,1:0},true]){
    assert(!valid({...first,partial}));cases++
  }
  const trial=JSON.parse(JSON.stringify(first));
  assert(valid(trial)&&!Object.hasOwn(trial,'partial'));
  console.log('两把枪的进度与弹药',cases,'种组合，原有存档无需补字段')
}
const blank=()=>{const ride=g.create(events,key);ride.open();return ride};
const pass=()=>true;
for(const [i,rounds] of [22,18,14].entries()){
  const a=blank();assert(!a.saved);assert(!a.begin(undefined,i,pass));
  for(const gate of g.gates){
    const now=a.begin(gate.key,i,pass);
    assert(now&&!now.resume&&a.active);
    assert.equal(now.pack.reserve,rounds);
    assert.equal(now.pack.loadLong+now.pack.loadShort,2);
    assert.equal(now.x,gate.x);assert.equal(now.z,gate.z);
    assert.equal(now.ride,gate.ride);
    a.stop();assert(!a.active)
  }
}
const save=(r,old,t=8)=>r.store(old,old.ride,old.yaw,t,old.weapon,old.pack,old.drops,old.moor||null,old);
const a=blank(),b=blank();
const walk=a.begin('bridge',1,pass),other=b.begin('gate',1,pass);
assert.equal(a.capacity,21);
assert(save(a,walk));
const raw=drive.get(key),sample=JSON.parse(raw);
assert(g.valid(sample));
{
  const prior={...sample};delete prior.oars;
  assert(g.valid(prior));drive.set(key,JSON.stringify(prior));
  const legacy=blank(),s=legacy.begin(undefined,1,pass);
  assert(s.resume);assert.equal(legacy.oars.voice.length,0);
  assert.equal(legacy.oars.visited,0);
  for(const oars of [[],{},1,{...sample.oars,voice:[0,54]}, {...sample.oars,heard:true},
     {...sample.oars,rain:-1},{...sample.oars,visited:19},{...sample.oars,voice:[0,204],shelter:1}]){
    assert(!g.valid({...sample,oars}))
  }
  drive.set(key,raw)
}
assert(save(b,other));
assert.equal(drive.get(key),raw);assert(b.warning.includes('另一页'));
assert.equal(b.begin(undefined,1,pass).x,other.x);
const c=blank(),resume=c.begin(undefined,1,pass);
assert(resume.resume&&resume.ride);
assert(c.begin(undefined,1,()=>false).returned);
const gate=c.nearby(g.station('gate'));assert.equal(gate.id,0);
c.enter(gate);c.sight(gate);
assert.equal(c.status().visits,1);
const arms={...sample,pack:{...sample.pack,disarmed:[0,2,4]},drops:[[2,669,1191,2,-1]]};
assert(g.valid(arms));
const step={...sample,ride:false,x:1443,z:601,moor:[1,1443,601,1443,609.14,Math.PI],bank:[1443,831,0]};
assert(g.valid(step));
{
   const some={...arms,pack:{...arms.pack,disarmed:[2],improved:true,reserve:2,loadLong:0,partial:[2,0]}};
   // No ride yet, a late return, a partially loaded captured gun, all
   // three guards gone, and a boat left at the far shore.
   for(const [prior,left] of [[null,3],[sample,3],[some,2],[arms,0],[step,3]]){
      if(prior){assert(g.valid(prior));drive.set(key,JSON.stringify(prior))}
      else drive.delete(key);
      const attempt=blank(),before=drive.get(key);
      assert.equal(attempt.status().gateLeft,left);
      for(let level=0;level<3;level++){
         const x=attempt.begin('again',level,pass);
         assert.equal(x.pack.loadLong+x.pack.loadShort,2);
         assert.equal(x.pack.reserve,24);
         assert.equal(x.pack.improved,false);
         assert(attempt.trial&&!x.moor&&!x.resume&&!x.drops.length);
         const g=attempt.enter(attempt.nearby(x));assert.equal(g.id,0);
         assert(!attempt.crossing({...x,hp:100},x.pack,1,0,0,false));
         x.pack.disarmed=level?[2]:[];
         assert(attempt.crossing({...x,hp:55,z:1171},x.pack,6,level,level,false));
         assert.equal(attempt.trial.spared,level?1:0);
         const result=JSON.stringify(attempt.trial);
         attempt.skim(8,21);attempt.oars.heard=true;
         assert(!save(attempt,x));
         assert(!attempt.crossing({...x,hp:100},x.pack,10,3,3,true));
         assert.equal(JSON.stringify(attempt.trial),result);
         assert.equal(drive.get(key),before);assert.equal(drive.get(campaign),'留在原地')
      }
      attempt.stop();assert(!attempt.trial&&!attempt.active);
      const r=attempt.begin(undefined,1,pass);
      if(!prior){assert(!r);continue}
      assert.equal(r.z,prior.z);assert.equal(r.x,prior.x);assert.equal(r.resume,true);
      assert.equal(JSON.stringify(r.drops),JSON.stringify(prior.drops));
      assert.equal(JSON.stringify(r.pack),JSON.stringify(prior.pack));
      assert.equal(attempt.status().gateLeft,left);
      assert(!attempt.status().skip)
   }
   drive.set(key,raw)
}
const shoe={id:43,kind:'stare',y:1,a:.24,point:[460,1,864],scale:[1,1,1],turn:[0,0,0,1]};
const art={...shoe,kind:'scroll',id:31},silk={...art,kind:'tug',id:61,hem:Array(252).fill(0)};
assert(g.valid({...sample,strays:[shoe,art,silk]}));
const cases=[null,{},[],{...sample,x:NaN},{...sample,start:'x'},{...sample,yaw:Infinity},{...sample,ride:0},
 {...sample,weapon:'gun'},{...sample,elapsed:-1},{...sample,pack:{...sample.pack,supplied:1}},
 {...sample,marks:[31,31]},{...sample,marks:[202]},{...sample,marks:0},{...sample,moor:false},
 {...step,ride:true},{...step,bank:null},{...step,moor:[1,1443,601,1443,610,0]},
 {...arms,drops:[[2,0,0,0,1],[2,1,1,0,1]]},{...arms,drops:[[6,0,0,0,1]]},
 {...arms,drops:[[2,0,0,4,1]]},{...arms,drops:[[2,200,400,0,2]]},
 ...[[shoe,shoe],[null],[{...art,id:0}],[{...silk,hem:[]}],[{...art,turn:[0,0,0,0]}],
   [{...shoe,point:[100,1999,50]}],[{...shoe,scale:[1,1,9]}],[{...art,id:43}]].map(strays=>({...sample,strays}))];
for(const item of cases)assert(!g.valid(item),'应拒绝 '+JSON.stringify(item));
for(const value of ['{','{}',JSON.stringify({...sample,pack:{...sample.pack,disarmed:[8]}})]){
   drive.set(key,value);
   const trip=blank();assert(!trip.saved);assert(trip.warning);
   assert(save(trip,trip.begin('gate',1,pass)));assert.equal(drive.get(key),value)
}
drive.set(key,raw);
denied=true;
const shut=blank();assert(!shut.saved&&shut.warning);assert(save(shut,shut.begin('lake',1,pass)));
denied=false;full=true;
const tight=blank();assert(tight.saved);assert(save(tight,tight.begin('gate',1,pass)));
assert(tight.warning.includes('本页'));assert.equal(drive.get(key),raw);
assert.equal(drive.get(campaign),'留在原地');
const man=()=>({hp:100,clear:true,dist:9,role:'patrol',cover:0});
for(const fps of [12,15,24,30,60,90,120]){
   const dt=1/fps;
   const step=(e,t,slow,safe=true)=>g.passage(e,t,dt,0,slow,false,1,safe);
   const wave=man();
   for(let j=0;j<fps*6;j++){
      const t=j/fps;
      const p=step(wave,t,t>=1);
      assert(p!==0);
      if(t<.95)assert(wave.palm.halt);
      if(t>1.2&&t<2.3)assert(wave.palm.passed&&!wave.palm.halt);
      if(t>3)assert(!wave.palm)
   }
   const rush=man();let alarm=0;
   for(let j=0;j<fps*4;j++)if(!step(rush,j/fps,false)){alarm=j/fps;break}
   assert(Math.abs(alarm-2.15)<dt+.001);
   assert.equal(step(rush,3,true),0);
   for(const prop of ['tarry','stun','alarm','signal','reload','fire','bash','warning']){
      const e=man();e[prop]=1;
      assert.equal(step(e,0,true),0);assert(!e.palm)
   }
   const threat=man();assert.equal(step(threat,.2,true,false),0);
   const wall=man();wall.clear=false;
   assert.equal(step(wall,0,true),1);assert(!wall.palm);
   const busy=man();busy.role='looting';busy.dist=11;
   assert.equal(step(busy,0,true),1);assert(!busy.palm)
}
console.log('散骑三处起点，21 个哨兵，'+cases.length+' 份异常输入，双页保护，七档帧率的招手与冲哨通过');
