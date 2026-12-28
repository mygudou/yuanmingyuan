'use strict';
// The ride lives alongside a campaign. A malformed excursion, a full disk
// or another tab taking the next step must not abandon either record.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const text=['raiders','memory','shoe','album','checkpoints','tinker','tea','answerboat','waters','ramble'].map(k=>fs.readFileSync(__dirname+'/../campaign/'+k+'.js','utf8')).join('\n');
const {events}=require('./route.cjs').journey();
const campaign='story',key='story.ramble',drive=new Map([[campaign,'留在原地']]);
let denied=false,full=false;
const localStorage={
  getItem(k){if(denied)throw Error();return drive.get(k)??null},
  setItem(k,v){if(full)throw Error();drive.set(k,v)}
};
const g=vm.runInNewContext(text+'\n;GardenRamble',{localStorage});
{
  assert.equal(g.aloneAtGate({}),null);
  for(const a of [0,2,4]){
     const person={fallen:[486,a+1],reached:[[1,null,1]]};
     const read=mod=>g.aloneAtGate({...person,...mod});
     assert.equal(read({}),a);
     const rifle={...person,improved:true,stockOwner:a};
     assert(g.onStock(rifle));
     assert(g.onStock(JSON.parse(JSON.stringify(rifle))));
     assert(g.onStock({...rifle,fallen:[486,a+1,9],reached:[[1,null,1],[2,null,1]]}));
     for(const change of [{improved:false},{stockOwner:(a+2)%6},{stockOwner:null},
          {stockOwner:undefined},{fallen:[486,a]},{fallen:[486,a+257]},
          {reached:[[1,null]]},{reached:[[1,(a+2)%6,1]]},{reached:[]},{reached:undefined}])
        assert(!g.onStock({...rifle,...change}));
     assert(g.onStock(rifle));
     assert.equal(read({fallen:[486,a+1,1,514],reached:[[1,null,1],[3,null,1]]}),a);
     for(const row of [[0,null,1],[1,null],[1,2,1],[1,4],[1,null,0]])
        assert.equal(read({reached:[row]}),null);
     assert.equal(read({fallen:[486,a]}),null);
     assert.equal(read({fallen:[486,a+257]}),null)
  }
  console.log('三支长枪与布角，查看旧档、接布的人、拿错枪和未认出枪主通过')
}
// The roll belongs to the hands that took it, not a coat colour.
{
  assert.equal(g.ribbon({fallen:[]}),null);
  for(const a of [0,2,4])for(const b of [0,2,4])if(a!==b){
     const other=6-a-b;
     const book={fallen:[a+1],reached:[[0,b,1]]};
     const loose=patch=>g.ribbon({...book,...patch});
     assert.equal(loose({}),b);
     assert.equal(loose({fallen:[a+1,256+b]}),b);
     assert.equal(loose({fallen:[other,a+1],reached:[[1,b,1]]}),b);
     for(const patch of [{fallen:[a]},{fallen:[a+1,b]},{fallen:[a+1,b+1]},
       {fallen:[a+1,other]},{disarmed:[b]},{reached:[[0,b]]},{reached:[[0,null,1]]},
       {reached:[[0,a,1]]},{fallen:[a+257],reached:[[0,b+256,1]]}])
       assert.equal(loose(patch),null);
     assert.equal(loose({}),b)
  }
  console.log('接布的那只手，六对衣袖、独自接布、旧档、后来受伤和缴械通过')
}
// Light follows a living patrolman. Losing the carrier does not
// promote one of the distant men or reattach it to a surrendered arm.
{
  const e={x:2,z:1,y:.34,hp:2,idx:2,dir:.11,clear:true,dist:12};
  assert(g.bearer(e,0));
  assert(!g.bearer(e,31)&&!g.bearer({...e,idx:0},0)&&g.bearer({...e,idx:0},31));
  for(const state of [{hp:0},{retired:true},{disarmed:true},{approach:'waiting'},{departure:0},{role:'looting'}])
    assert(!g.bearer({...e,...state},0));
  const night=g.skies[4][1],s=(lit,x={})=>g.nightSight({...e,...x},lit,false,night);
  assert(s(0)<night&&s(.11)>s(0)&&s(.11)<s(.28)&&s(.28)===s(1));
  for(const state of [{clear:false},{alarm:true},{dist:2}])assert.equal(s(1,state),night);
  assert.equal(g.nightSight(e,.72,true,night),night);
  const beam=x=>g.carried({...e,...x},1.72,2.63,12);
  const down=beam({}),glance=beam({onBeat:true,beatYaw:.55});
  assert.equal(down.turn,0);assert.equal(glance.turn,.55);
  assert.equal(beam({onBeat:true,beatYaw:.55,alarm:true}).turn,0);
  const ring=beam({inquiry:{reachLight:.4}}),lit=beam({inquiry:{reachLight:1}});
  assert(!down.hand&&ring.hand===1&&!ring.lift);
  assert.equal(ring.y,down.y);assert.equal(ring.x,down.x);assert.equal(ring.z,down.z);
  assert(lit.lift===1&&lit.y>ring.y+.31&&lit.span>ring.span&&lit.arc===ring.arc);
}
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
{
   const r=blank(),q=r.begin('gate',1,pass);
   assert.equal(r.brought(q.pack),'');
   assert(save(r,q));assert.equal(r.status().where,'大宫门');
   const came=patch=>r.brought({...q.pack,...patch});
   assert.equal(came({improved:true}),'线膛枪');
   assert.equal(came({reached:[[0,4]]}),'');
   assert.equal(came({reached:[[0,4,1]]}),'递出的布');
   assert.equal(came({reached:[[0,null,1]],improved:true}),'布条和枪');
   const read=blank();read.begin('again',1,pass);
   assert.equal(read.brought({improved:true,reached:[[0,4,1]]}),'');
   drive.delete(key);
}
const a=blank(),b=blank();
const walk=a.begin('bridge',1,pass),other=b.begin('gate',1,pass);
assert.equal(a.capacity,21);
assert(save(a,walk));
const raw=drive.get(key),sample=JSON.parse(raw);
assert(g.valid(sample));
{
  const served={...sample,tea:{...sample.tea,visited:1}};
  const withTie={...served,sleeve:{source:'tea'}};
  assert(g.valid(withTie));
  const bad=[null,{},[],1,{source:'tea',ammo:1},{source:'west'},
     {source:'tea',cuff:'spent'},{source:'tea',cuff:null},
     {source:'tea',cuff:'rifle'},{source:'tea',cuff:'pistol'}];
  for(const sleeve of bad)assert(!g.valid({...served,sleeve}));
  assert(!g.valid({...sample,sleeve:withTie.sleeve}));
  assert(!g.valid({...withTie,pack:{...sample.pack,reserve:0}}));
  for(const [cuff,slot] of [['rifle','loadLong'],['pistol','loadShort']]){
    const r=blank(),q=r.begin('bridge',1,pass);
    assert(!r.sleeve&&!r.tie('tea')&&!r.tie('west'));
    r.tea.visited=1;assert(r.tie('tea'));assert(!r.tie('tea'));
    q.pack[slot]=0;q.pack.shots++;r.sleeve.cuff=cuff;
    assert(save(r,q));
    const drill=blank();drill.begin('again',1,pass);
    assert(!drill.sleeve&&!drill.tie('tea'));
    const b=blank(),t=b.begin('lake',1,pass);
    assert.equal(b.sleeve.cuff,cuff);assert(!b.tie('tea'));
    b.sleeve.cuff='spent';t.pack[slot]=1;t.pack.reserve--;
    assert(save(b,t));assert(!JSON.parse(drive.get(key)).sleeve);
    assert(!b.sleeve&&b.tie('tea'));
    drive.set(key,raw)
  }
  console.log('红绳纸包，两把枪分开续装，换路、练手、消耗、再领，拦下',bad.length+2,'份错误记录')
}
// A broken lamp stays with one post when the rider stops for the
// night, goes back by another gate or tries a separate practice run.
{
  assert(!Object.hasOwn(sample,'shades'));
  const one=blank(),q=one.begin('gate',1,pass);
  const post=one.nearby(q);assert.equal(post.id,0);
  one.enter(post);assert(!one.shade&&!one.snuff(667,1180,.48));
  one.waitSky(4);
  for(const [x,z,yaw] of [[NaN,2,0],[1,1,1],[667,1180,Infinity],[667,'1180',0]])
     assert(!one.snuff(x,z,yaw));
  const mark=one.snuff(667,1180,3.8859);
  assert(mark&&mark.yaw<0&&one.shade===mark&&!one.snuff(668,1180,0));
  one.waitSky(2);one.enter(null);assert(!one.shade);
  assert(save(one,q));
  const broken=drive.get(key),d=JSON.parse(broken);
  assert.equal(d.shades.length,1);assert.equal(d.shades[0].x,667);
  const test=blank();test.begin('again',1,pass);test.enter(post);
  assert(!test.shade&&!test.snuff(668,1180,0));assert.equal(drive.get(key),broken);
  const back=blank();back.begin(null,1,pass);back.enter(post);
  assert.equal(back.shade.z,1180);assert.equal(back.sky,2);back.waitSky(4);
  assert.equal(back.shade.yaw,mark.yaw);
  const alt=events.find(v=>v.id===31);back.enter(alt);assert(!back.shade);
  assert(back.snuff(alt.x,alt.z,-2.64));
  assert(save(back,q));assert.equal(JSON.parse(drive.get(key)).shades.length,2);
  const bad=[{},'0',[[0,1,2]],[false],[{}],[null],[mark,mark],[{...mark,id:1122}],
    [{...mark,x:Infinity}],[{...mark,z:'1180'}],[{...mark,yaw:4}]];
  for(const shades of bad)assert(!g.valid({...sample,shades}));
  drive.set(key,JSON.stringify({...sample,shades:[{...mark,x:0}]}));
  assert(!blank().saved);assert.equal(drive.get(campaign),'留在原地');
  drive.set(key,raw);
  // Rotate the camera and strap as a pair. Only the body physically
  // between glass and observer should prevent an otherwise clear shot.
  for(let n=0;n<72;n++){
     const dir=n*Math.PI/36,c=Math.cos(dir),s=Math.sin(dir);
     const e={x:7,z:11,dir},at=(u,v)=>({x:e.x+u*c+v*s,z:e.z+v*c-u*s});
     const pane=at(.271,.045);
     assert(g.outsideCoat(e,at(0,20),pane));
     assert(g.outsideCoat(e,at(10,1),pane));
     assert(!g.outsideCoat(e,at(-12,0),pane));
     assert(!g.outsideCoat(e,at(-12,-2),pane))
  }
  console.log('风灯两地、入夜、重开、试跑、288 种方位，拦下',bad.length+1,'份错误记录')
}
// Carry a spoken answer all the way back or take the shore road first.
// The same six cartridges cannot be in the grass and in the pouch.
{
  const bad=[
    {westWord:'east'},{westWord:1},{westWord:'iron'},{westWord:'voice'},
    {palmSign:true},{palmSign:1,palm:'heard'},{palmSign:false,palm:'thrown'},
    {palmSign:'yes',palm:'heard'},{palmSign:true,palm:null},
    {westWord:'home'},{westGift:true},{westGift:1},{westGift:false},
    {westWord:'ask',westGift:true},{westDrop:[1669,743]},
    {westWord:'voice',palm:'heard',westDrop:[1669,743],westGift:true}
  ];
  for(const westDrop of ['1',{},[],[1670,741,0],[1670,'741'],[NaN,742],[1700,743],[0,0],null])
    bad.push({westDrop,palm:'thrown',westWord:'home'});
  for(const edit of bad)assert(!g.valid({...sample,...edit}),JSON.stringify(edit));
  const run=blank(),q=run.begin('lake',1,pass);
  assert(!run.message&&!run.offered&&!run.fallen);
  assert(!run.receive()&&!run.tellEast()&&!run.setDown(1669,743));
  run.tellWest(q.pack);
  assert.equal(run.message,'ask');assert(!run.offered&&!run.receive());
  assert(save(run,q));assert(!run.tellEast());
  assert(run.stoneWord('heard'));
  run.tellWest(q.pack);
  assert.equal(run.message,'voice');assert(run.offered);
  assert(!run.setDown(0,0));assert(run.setDown(1669,743));
  assert(!run.setDown(1670,741));assert(save(run,q));
  const fallen=drive.get(key);
  const drill=blank();drill.begin('again',1,pass);
  assert(!drill.offered&&!drill.message&&!drill.fallen&&!drill.receive());
  assert.equal(drive.get(key),fallen);
  const back=blank(),onRoad=back.begin(null,1,pass);
  assert.equal(String(back.fallen),'1669,743');assert(back.receive());
  assert(!back.receive()&&!back.fallen&&!back.offered);
  onRoad.pack.reserve+=6;
  assert(back.tie('west')&&!back.tie('west'));
  assert(save(back,onRoad));assert(back.tellEast()&&!back.tellEast());
  const end=blank(),s=end.begin('clock',1,pass);
  assert.equal(s.pack.reserve,q.pack.reserve+6);assert.equal(end.message,'home');
  assert.equal(end.sleeve.source,'west');assert(!end.tie('west'));
  assert(!end.receive()&&!end.setDown(1669,743));
  assert.equal(drive.get(campaign),'留在原地');
  drive.set(key,raw);
  console.log('西岸先问路、落包续骑、取回一次、把话带回，拦下',bad.length,'份错误记录')
}
{
  // A glance may be absent in an older record. Discard a malformed
  // angle alone. Choosing a new starting place always faces its landmark.
  assert.equal(blank().begin(undefined,1,pass).pitch,undefined);
  const r=blank(),now=r.begin(undefined,1,pass);
  for(const pitch of [-1.18,-.124,0,.418,1.28]){
    assert(r.store(now,now.ride,now.yaw,9,now.weapon,now.pack,now.drops,null,now,null,pitch));
    assert.equal(blank().begin(undefined,1,pass).pitch,pitch);
    assert.equal(blank().begin('gate',1,pass).pitch,undefined)
  }
  for(const crouch of [true,false,'true',1,null,{}]){
    drive.set(key,JSON.stringify({...sample,ride:false,moor:null,bank:null,crouch}));
    assert.equal(blank().begin(undefined,1,pass).crouch,crouch===true);
    assert.equal(blank().begin('gate',1,pass).crouch,false);
    assert.equal(blank().begin('again',1,pass).crouch,false);
    drive.set(key,JSON.stringify({...sample,ride:true,moor:null,bank:null,crouch}));
    assert.equal(blank().begin(undefined,1,pass).crouch,false)
  }
  for(const pitch of [null,'0',-2,1.29,{}]){
    drive.set(key,JSON.stringify({...sample,pitch}));
    const resume=blank().begin(undefined,1,pass);
    assert(resume.resume);assert.equal(resume.pitch,undefined)
  }
  drive.set(key,raw)
}
{
  const prior={...sample};delete prior.oars;
  assert(g.valid(prior));drive.set(key,JSON.stringify(prior));
  const legacy=blank(),s=legacy.begin(undefined,1,pass);
  assert(s.resume);assert.equal(legacy.oars.voice.length,0);
  assert.equal(legacy.oars.visited,0);
  assert(!legacy.oars.kite);
  const paper={line:240,knot:2,seen:3};
  for(const line of [0,1,58,239,240])for(const knot of [0,1,2]){
    for(const seen of knot===2?[0,1,2,3]:[0,1]){
       const kite={line,knot,seen},oars={...sample.oars,kite};
       assert(g.valid({...sample,oars}));
       drive.set(key,JSON.stringify({...sample,oars}));
       const again=blank(),entry=again.begin(undefined,1,pass);
       assert(entry.resume);
       assert.deepEqual(JSON.parse(JSON.stringify(again.oars.kite)),kite)
    }
  }
  for(const kite of [null,[],{},'燕子',{line:2},{...paper,line:241},{...paper,line:-1},
     {...paper,line:.21},{...paper,seen:4},{...paper,knot:3},{...paper,knot:0},{...paper,winding:true}]){
     assert(!g.valid({...sample,oars:{...sample.oars,kite}}))
  }
  for(const oars of [[],{},1,{...sample.oars,voice:[0,54]}, {...sample.oars,heard:true},
     {...sample.oars,rain:-1},{...sample.oars,visited:19},{...sample.oars,voice:[0,204],shelter:1}]){
    assert(!g.valid({...sample,oars}))
  }
  drive.set(key,raw)
}
// The water clock uses the same record as a walk. It never owns or
// rewrites a campaign slot. A trigger at the gate has no water controls.
{
  const p=g.station('clock'),mouth=[];
  const face={select:(id,snap)=>mouth.push({id,snap})};
  const f=g.waterMemory({westClock:face});
  const dry=g.waterMemory(null);
  dry.begin(p,true);dry.step(p,.04);assert(!dry.live&&!dry.inside);
  f.begin(p,true);
  assert(f.live&&f.inside);assert.equal(mouth[0].id,12);
  for(let i=0;i<13*125;i++)f.step(p,.05);
  assert.deepEqual(mouth.map(q=>q.id),[12,6,7,8,9,10,11,0,1,2,3,4,5,12]);
  assert(mouth[0].snap&&!mouth[1].snap);
  assert(!f.touch('Fire')&&!f.touch('KeyU'));
  const sampleNote={slot:6,live:true,fixed:true,time:0};
  for(const pool of [sampleNote,{...sampleNote,live:false,fixed:false},f.snapshot()]){
    assert(g.valid({...sample,pool}));
    const original=new Map(drive);
    drive.set(key,JSON.stringify({...sample,pool,x:p.x,z:p.z}));
    const trip=blank(),old=trip.begin(undefined,1,pass);
    assert(old.resume);
    f.begin(old,false,old.pool);
    assert.deepEqual(JSON.parse(JSON.stringify(f.snapshot())),JSON.parse(JSON.stringify(pool)));
    if(pool.fixed){
      for(let j=0;j<301;j++)f.step(p,.064);
      assert.equal(f.status().slot,6);assert(f.status().fixed)
    }
    f.step(g.station('bridge'),.04);
    assert(!f.live&&!f.inside&&!f.status().fixed);
    f.step(p,.04);assert(f.inside&&!f.live);
    drive.clear();for(const [k,v] of original)drive.set(k,v)
  }
  for(const unpleasant of [[],1,false,{},'时辰',...[
    {slot:13},{slot:1.2},{slot:null},{slot:NaN},{slot:-1},{slot:'6'},{live:false},
    {live:1},{fixed:1},{time:-1},{time:NaN},{time:1},{fixed:false,time:6.26}].map(o=>({...sampleNote,...o}))]){
      assert(!g.valid({...sample,pool:unpleasant}))
  }
  console.log('十二尊与正午轮转，尚未相遇、停水、定时和流转的记录，离开与无水景通过')
}
{
   drive.set(key,raw);
   for(const palm of [1,false,{},['heard'],'','gave'])assert(!g.valid({...sample,palm}));
   const first=blank(),old=first.begin('gate',1,pass);
   assert(!first.palm&&!first.stoneWord('thrown')&&!first.learnSign());
   assert(first.stoneWord('heard')&&!first.stoneWord('heard'));
   assert.deepEqual(JSON.parse(drive.get(key)),{...JSON.parse(raw),palm:'heard'});
   assert(save(first,old));
   const value=drive.get(key);
   const trial=blank();trial.begin('again',1,pass);
   assert(!trial.palm&&!trial.stoneWord('heard')&&!trial.palmSign&&!trial.learnSign());
   assert.equal(drive.get(key),value);
   const home=blank(),resume=home.begin(undefined,1,pass);
   assert.equal(home.palm,'heard');
   assert(home.stoneWord('thrown')&&!home.stoneWord('thrown')&&!home.stoneWord('heard'));
   assert.deepEqual(JSON.parse(drive.get(key)),{...JSON.parse(value),palm:'thrown'});
   assert(save(home,resume));
   const other=blank();other.begin('clock',1,pass);
   assert.equal(other.palm,'thrown');
   assert(!other.stoneWord('heard')&&!other.stoneWord('thrown'));
   assert(!other.palmSign);
   const before=JSON.parse(drive.get(key));
   assert(other.learnSign()&&!other.learnSign()&&other.palmSign);
   assert.deepEqual(JSON.parse(drive.get(key)),{...before,palmSign:true});
   const copy=blank(),again=copy.begin(null,1,pass);
   assert(copy.palmSign&&copy.palm==='thrown'&&copy.status().palmSign);
   assert(save(copy,again));
   const done=blank();done.begin('lake',1,pass);
   assert(done.palmSign);done.tellWest(again.pack);
   assert(done.tellEast()&&!done.learnSign());
   drive.set(key,raw);
   console.log('石板旁相识，散骑重来、只听、托他掷瓷、异地接着走与再闯通过')
}
{
   for(const shoulder of [1,{},[],{said:0,rode:true},{said:3,rode:false},{said:2},{said:'1',rode:true},{said:1,rode:1}])
      assert(!g.valid({...sample,shoulder}));
   for(const choice of [1,2]){
     drive.set(key,raw);
     const first=blank(),old=first.begin('clock',1,pass);
     assert(!first.shoulder);
     assert(!first.rememberHorse(0));
     assert(first.rememberHorse(choice));
     assert(!first.rememberHorse(3-choice));
     assert(save(first,old));
     const clean=drive.get(key);
     const next=blank();next.begin('again',1,pass);
     assert(!next.shoulder&&!next.inSaddle()&&!next.rememberHorse(1));
     assert.equal(drive.get(key),clean);
     const recall=next.begin('lake',1,pass);
     assert.equal(next.shoulder.said,choice);
     assert(!next.shoulder.rode);
     assert(next.inSaddle().includes(choice===1?'耳朵':'这么高'));
     assert(!next.inSaddle());
     assert(save(next,recall));
     const last=blank();last.begin(undefined,1,pass);
     assert(last.shoulder.rode&&last.shoulder.said===choice&&!last.inSaddle())
   }
   drive.set(key,raw);
   console.log('田叔的肩膀，回答两种，离开池边、练枪、下次上马只提一次')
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
// Only the address survives the ride back. Even an older save next to
// a boat keeps the current purse, gun chambers, tracks and tea ledger.
{
  const old=drive.get(key);
  const counter=(value)=>{
     drive.set(key,JSON.stringify(value));
     const a=blank(),q=a.begin('rest',1,pass);
     assert(!q.ride&&!q.moor&&a.canGoBack(q));
     assert(!a.canGoBack({x:q.x+18,z:q.z}));
     assert.equal(q.pack.hp,value.pack.hp);
     assert.equal(q.pack.reserve,value.pack.reserve);
     assert(save(a,q));
     return JSON.parse(drive.get(key))
  };
  const foot={...arms,start:'gate',ride:false,x:669,z:1227,yaw:-.138,pitch:.37,crouch:true,sky:4};
  for(const s of [sample,foot,step]){
     const p={...s,pack:{...s.pack,hp:4,reserve:5,shots:13}};
     assert(g.valid(p));
     const v=counter(p);
     assert(v.returnPlace&&v.returnPlace.start===s.start);
     for(const k of ['pack','drops','tea','sky','marks','returnPlace'])assert(!(k in v.returnPlace));
     assert(blank().status().atLu);
     assert.equal(blank().status().restNeed,'');
     // More travel in the same area must never nest addresses.
     const twice=counter(v);assert.deepEqual(twice.returnPlace,v.returnPlace);
     const help=blank(),cup=help.begin(undefined,1,pass);
     assert(cup.resume&&help.canGoBack(cup));
     help.tea.visited|=1;help.tea.rounds+=11;
     cup.pack.hp=100;cup.pack.reserve+=11;
     assert(save(help,cup));
     const full=JSON.parse(drive.get(key));
     const again=blank(),back=again.begin('backtrail',1,pass);
     assert(back.resume&&!again.canGoBack(back));
     for(const k of ['x','z','yaw','ride','pitch'])assert.equal(back[k],s[k],k);
     assert.equal(back.crouch,!!s.crouch);
     assert.equal(String(back.moor||''),String(s.moor||''));
     assert.equal(String(back.bank||''),String(s.bank||''));
     assert.equal(back.pack.hp,100);assert.equal(back.pack.reserve,16);
     assert.equal(back.pack.shots,13);assert.equal(again.tea.rounds,11);
     assert.equal(JSON.stringify(back.drops),JSON.stringify(s.drops));
     assert.equal(again.sky,s.sky??1);
     if(!s.moor){
        assert(save(again,back));
        assert(!JSON.parse(drive.get(key)).returnPlace);
        assert(!blank().begin('backtrail',1,pass))
     }
     for(const invalid of [false,'',{},null,{...v.returnPlace,x:1e8},{...v.returnPlace,start:'lost'},
         {...v.returnPlace,moor:[1],bank:[1,2,3]}]){
        drive.set(key,JSON.stringify({...full,returnPlace:invalid}));
        const a=blank();assert(!a.begin('backtrail',1,pass));
        const w=a.begin(undefined,1,pass);assert(w.resume&&!a.canGoBack(w));
        assert.equal(w.pack.hp,100);assert.equal(w.pack.reserve,16)
     }
     drive.set(key,JSON.stringify({...full,returnPlace:{...v.returnPlace,pack:p.pack,tea:p.tea,sky:1}}));
     const solo=blank(),end=solo.begin('backtrail',1,pass);
     assert.equal(end.pack.hp,100);assert.equal(solo.tea.rounds,11);assert.equal(solo.sky,s.sky??1);
     drive.set(key,JSON.stringify(full));
     const detour=blank(),free=detour.begin('clock',1,pass);
     assert(!detour.canGoBack(free));assert(save(detour,free));
     assert(!JSON.parse(drive.get(key)).returnPlace)
  }
  drive.set(key,old);
  assert.equal(drive.get(campaign),'留在原地');
  console.log('茶担来路，步行、骑乘和泊船，保留蹲姿和天色，重进不多给一次，旧伤不带回来')
}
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
{
 // Resume ordinary local storage after the quota-failure case.
 full=false;
 const sky=blank();
 assert.equal(sky.sky,1);assert(!sky.waitSky(3));
 const vigil=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/stealth.js','utf8')+'\n;GardenVigil');
 const sight=(light,d=34)=>vigil.sees({role:'patrol',d,angle:.45,clear:true,exposed:true,difficulty:1,light});
 const slow=(light,d,angle=0,noise=false)=>{
    const e=man();Object.assign(e,{dist:d,heard:noise?'step':'',searchTime:noise?2:0});
    return g.passage(e,.6,.04,angle,true,false,1,true,light)
 };
 drive.set(key,raw);
 let r=blank(),old=r.begin('clock',1,pass);
 for(const id of [-1,6,2.5,[],true,999,'2',NaN]){
    assert(!r.waitSky(id));assert(!g.valid({...sample,sky:id}))
 }
 const budgets=[];
 for(const id of [4,3,5,2,0,1]){
    assert(r.waitSky(id));assert(!r.waitSky(id));
    assert(save(r,old));
    const copy=blank();old=copy.begin(undefined,1,pass);
    assert.equal(copy.sky,id);assert.equal(copy.light,g.skies[id][1]);budgets[id]=copy.light;
    const same=drive.get(key);
    assert.equal(Object.hasOwn(JSON.parse(same),'sky'),id!==1);
    assert.equal(copy.begin('again',1,pass).ride,false);
    assert.equal(copy.sky,1);assert(!copy.waitSky(2));
    assert.equal(drive.get(key),same);
    r=blank();old=r.begin(undefined,1,pass);assert.equal(r.sky,id)
 }
 const [bright,sunset,mist,,moon]=budgets;
 assert(sight(bright)&&sight(sunset)&&!sight(mist)&&!sight(moon));
 assert.equal(slow(sunset,12),2);assert.equal(slow(mist,12),1);
 for(const light of budgets){
    assert(sight(light,3.2));assert.equal(slow(light,3.24,1.43),2);
    assert.equal(slow(light,5.96,1.72),1);assert.equal(slow(light,5.96,1.72,true),2)
 }
 drive.set(key,raw);
 console.log('六套天色，改动与旧档、近身招手、远处视认、听见脚步回身、再闯宫门与双页隔离通过')
}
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
console.log('散骑四处起点，21 个哨兵，'+cases.length+' 份异常输入，双页保护，七档帧率的招手与冲哨通过');
