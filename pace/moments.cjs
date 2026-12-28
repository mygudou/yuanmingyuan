'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const source=read('pilot.js');
const move=vm.runInNewContext(source.slice(source.indexOf('function playMoment('),source.indexOf('// End of player decisions.'))+'\nplayMoment');
const {GARDEN_ACTIONS:book,GardenMoments:M}=
 vm.runInNewContext(read('../campaign/moments.js')+'\n;({GARDEN_ACTIONS,GardenMoments})');
const events=require('./route.cjs').journey().events;
const holds=vm.runInNewContext(read('../campaign/options.js')+'\n;makeGardenHolds');
function attempt(ch,mode='escort',dt=.04,adapt=()=>null,ctx={}){
 const a=M.create(ch,{cloth:3,safe:100,ride:ch>15,...ctx});
 const m=a.state;
 let held=new Set();const heard=[];a.tick(0,()=>false);
 for(let i=0;i<220/dt&&!m.done;i++){
   const next=new Set(adapt(m,dt)||move(m,mode));
   for(const k of next)if(!held.has(k))a.press(k);
   held=next;
   a.tick(dt,k=>held.has(k),(...v)=>heard.push(v));
   const hint=M.touchHint(m);
   assert(!/[A-Za-z]/.test(hint),'触控提示残留按键 '+m.ch+' '+hint);
   if(m.kind==='draft'&&m.phase==='landing'){
     assert.equal(m.keys.length,0,'举桨时不能再答题或拉绳');
     assert(!m.hint&&!m.line&&!hint)
   }
   if(m.kind==='murmur'&&m.keys.length)assert.equal(m.keys[(m.keys.length-1)/2][0],'KeyF','贴耳不应在松手一刻跳走');
   if(m.cuePhase==='question'&&m.kind==='yes'){
     assert.deepEqual(Array.from(m.keys,e=>e[1]),['有。','有……','回万岁爷，有。']);
     for(const [,line] of m.keys)assert(m.hint.includes(line));
     assert.equal(hint,'点选一种回答')
   }
   if(m.silent)assert.equal(hint,'');
   assert(Number.isFinite(m.time+m.x+m.z+m.progress)&&m.progress>=0&&m.progress<=1)
 }
 assert(m.done&&m.choice>=1&&m.choice<=3,'chapter '+ch+' stuck at '+JSON.stringify(m));
 return {...m,heard}
}
assert.deepEqual(Object.keys(book).map(Number),Array.from({length:24},(_,i)=>i+1));
for(let j=0;j<3;j++)assert.equal(new Set(Object.values(book).map(e=>e[j])).size,24);
assert.equal(book[10][1],'oar');
for(const dt of [.016,.04,.078]){
 const scene=M.create(1,{opening:true}),m=scene.state;
 const sounds=[],step=(on=false)=>scene.tick(dt,k=>k==='KeyE'&&on,x=>sounds.push(x));
 scene.tick(0,()=>false);
 for(let i=0;i<3/dt&&m.phase!=='reach';i++)step(true);
 assert.equal(m.phase,'reach');assert(m.grasp<.1);
 const before=m.time;
 for(let i=0;i<.48/dt;i++)step(true);
 assert(m.grasp>.34);for(let i=0;i<2/dt;i++)step();
 assert.equal(m.grasp,0);
 assert.equal(sounds.filter(k=>k==='mindRule').length,1);
 assert.ok(m.mind.startsWith('规矩|'));
 for(let i=0;i<30/dt;i++)step();
 assert(!m.done&&m.time>before+32);
 assert.equal(m.mind,'');
 for(const [chapter,code] of [[1,'mindRule'],[5,'mindHorse'],[18,'mindPain']]){
   const trial=inner=>attempt(chapter,'escort',dt,()=>null,{opening:chapter===1,inner:()=>inner});
   const on=trial(true),off=trial(false);
   assert.deepEqual(on.heard.filter(e=>e[0].startsWith('mind')).map(e=>e[0]),[code]);
   assert.ok(!off.heard.some(e=>e[0].startsWith('mind')));
   assert.equal(on.time,off.time);assert.equal(on.choice,off.choice);
   assert(!on.mind&&!off.mind)
 }
 let shots=0;
 const fire=()=>{shots++;return true};
 const hem=attempt(18,'escort',dt,m=>m.phase==='relief'&&m.age>1.35&&!m.spent?['Fire']:null,{loaded:true,fire});
 assert.equal(hem.heard.filter(e=>e[0]==='mindPain').length,1);
 assert.equal(hem.failures,1);assert.equal(shots,1);
 for(const loaded of [false,true]){
   let pressed=false;
   const ignored=attempt(18,'escort',dt,m=>{
     if(m.phase!=='relief'||pressed||loaded&&!m.changed)return;
     pressed=true;return ['Fire']
   },{loaded,fire});
   assert(pressed&&!ignored.spent&&!ignored.failures&&shots===1)
 }
 let heldSeam=null;
 const bare=attempt(18,'escort',dt,m=>{
   if(m.phase!=='rip'||m.progress<.36)return;
   heldSeam??={time:m.age,gap:m.progress};
   if(m.age-heldSeam.time<1){
     assert.equal(m.progress,heldSeam.gap,'a torn seam must not heal on release');
     return ['KeyA']
   }
 },{cloth:0});
 assert.ok(heldSeam&&bare.bare&&bare.done);
 assert.equal(bare.heard.filter(e=>e[0]==='rip').length,3);
 const v=attempt(1,'escort',dt,()=>null,{opening:true});
 assert(v.heard.filter(e=>e[0]==='impact').length===1&&v.acted>=1.26-1e-6);
 assert.deepEqual(Array.from(v.stages,x=>x[0]),['start','carry','flight','settle','reach','stand'])
}
console.log('宫门拾枪 · 三档步长等候、松手与起身通过，三句心里话开关、停顿与开枪重试通过');
const tested=[];
for(const [chapter,[id,action]] of Object.entries(book)){
 const ch=+chapter,e=events.find(t=>t.id===id);
 assert(e&&e.arc===ch-1,'wrong arc for '+ch);
 if(action==='oar')continue; // separate boat physics and controller checks
 const times=[];
 for(const dt of [.016,.04,.078]){
   const m=attempt(ch,'escort',dt),silent=attempt(ch,'stealth',dt),gun=attempt(ch,'tactical',dt);
   times.push(m.time);
   if(ch===1){
     assert.equal(m.touch,1);
     assert.deepEqual(m.heard.map(v=>v[0]),['lid','command','slap','sting','lid']);
     const cup=M.create(1);cup.tick(0,()=>false);
     let struck;
     while(cup.state.time<10&&!struck)cup.tick(dt,()=>true,name=>{
       if(name==='slap')struck=cup.state.age
     });
     assert(struck>=1.254&&struck<1.254+dt+1e-6,'掌嘴应与巴掌落下同步')
   }
   if(ch===2){
     const wrong=attempt(ch,'stealth',dt,m=>m.phase==='people'&&!m.failures?['Digit3']:null);
     assert.equal(wrong.checked,3);assert.equal(wrong.failures,1);assert(wrong.time>m.time);
     // Count the skiff first. Look back at it once before counting the barge.
     let beats=0;
     const rang=attempt(2,'tactical',dt,q=>{
       if(q.phase!=='hull')return;
       if(!q.checked&&!q.select)return ['KeyD'];
       if(q.checked===2&&beats++<2)return [q.select?'KeyA':'KeyD']
     },{rung:true});
     assert.equal(rang.checked,3);assert(!rang.failures&&rang.count===0);
     assert(!rang.stages.some(([name])=>name==='bell'));
     assert(m.stages.some(([name])=>name==='bell'));
     for(const scene of [m,rang]){
       const sounds=scene.heard.map(e=>e[0]);
       assert.equal(sounds.filter(name=>name==='bell').length,Number(scene===m));
       assert.equal(sounds.filter(name=>name==='oar').length,1);
       assert(sounds.includes('enemy'))
     }
   }
   if(ch===3){
     const wrong=attempt(ch,'stealth',dt,m=>m.phase==='mud'&&!m.failures?['KeyF']:null);
     assert.equal(wrong.chain,3);assert.equal(wrong.failures,1);
     // A long, mistaken press costs one look. A change of row starts
     // fresh. Slow walkers can pause between the same pair of footprints.
     let waiting=0,stopped;
     const slow=attempt(3,'escort',dt,q=>{
       if(!q.failures||q.wrong&&(waiting+=dt)<3)return ['KeyF'];
       if(q.phase==='mud'&&!q.wrong)assert(!q.line.includes('一排眼'));
       if(q.phase==='trail'&&q.chain===1&&q.progress>.37){
         stopped??={age:q.age,step:q.progress};
         if(q.age-stopped.age<2){
           assert.equal(q.progress,stopped.step);
           return []
         }
       }
     });
     assert(stopped&&waiting>=3&&slow.failures===1&&slow.chain===3)
   }
   if(ch===4){
     const wrong=attempt(ch,'stealth',dt,m=>m.seen===3&&!m.failures?['Digit2']:null);
     assert.equal(wrong.failures,1);assert.equal(m.heard.filter(e=>e[0]==='plank').length,15);
     const white=attempt(ch,'escort',dt,a=>a.phase==='watch'?['Digit3']:null,{solved:true});
     const breath=attempt(ch,'stealth',dt,a=>a.hiding?[]:null);
     assert(!m.faltered&&breath.faltered&&breath.time>m.time+.8&&breath.time<m.time+1.2);
     assert.equal(white.seen,0);assert(white.time<m.time);
     assert.equal(breath.heard.filter(e=>e[0]==='drip').length,2)
   }
   if(ch===5){
     const fast=attempt(ch,'stealth',dt,m=>!m.failures?['KeyW','ShiftLeft']:null);
     assert(fast.hoof===2&&fast.failures===1);
     assert.equal(attempt(ch,'escort',dt,()=>null,{solved:true}).hoof,2)
   }
   if(ch===6){
     const west=attempt(ch,'stealth',dt,m=>m.phase==='way'&&!m.failures?['KeyA']:null);
     assert.equal(west.failures,1);assert(Math.abs(m.reflect-.16)<.14)
   }
   if(ch===7){
     const exposed=attempt(ch,'tactical',dt,m=>!m.failures?['KeyW']:null);
     assert(m.steps===12&&m.count<9&&m.heard.filter(s=>s[0]==='enemy').length>=2);
     const dodge=attempt(ch,'stealth',dt,()=>null,{solved:true});
     assert.equal(dodge.choice,1);assert(dodge.heard.some(s=>s[0]==='enemy'));
     for(const invite of [-1,0,11]){
       const walk=attempt(ch,'escort',dt,x=>x.z>=invite&&invite>=0&&!x.withMe?['KeyE']:['KeyW'],{solved:true,shutter:true});
       assert.equal(walk.choice,invite<0?2:3);
       assert.equal(walk.steps,12);assert.equal(walk.failures,0);
       assert(!walk.heard.some(q=>q[0]==='enemy'));
       if(invite>=0)assert(walk.crossed>=8.14)
     }
     assert.equal(exposed.failures,1)
   }
   if(ch===8){
     assert(m.hit===2&&m.heard.filter(e=>e[0]==='bamboo').length>=2);
     const listen=M.create(ch),state=listen.state,taps=holds({toggle:1},()=>{}),hits=[];
     const step=()=>{listen.tick(dt,k=>taps.has(k),(name,pan)=>hits.push([name,pan]));taps.scene(state)};
     const touch=k=>{if(taps.has(k))taps.drop(k);else taps.down(k,state)};
     step();touch('KeyF');step();assert(!state.line.includes('耳'));
     touch('KeyF');
     for(let i=0;i<2.79/dt;i++)step();
     assert.equal(state.hit,0);assert.equal(state.strikes,2);
     assert(hits.some(([name,x])=>name==='bamboo'&&x>.66));
     touch('KeyF');touch('KeyA');step();touch('KeyD');step();
     assert(!taps.has('KeyA')&&taps.has('KeyD'));
     for(let n=0;n<5.6/dt&&state.phase==='ear';n++)step();
     assert.equal(state.phase,'cut');step();assert.equal(taps.keys.length,0);
     assert.equal(state.hit,2);
     assert.equal(hits.filter(([name,x])=>name==='bamboo'&&Math.abs(x)<.135).length,2);
     touch('KeyE');for(let n=0;n<.64/dt;n++)step();
     touch('KeyE');for(let n=0;n<.9/dt;n++)step();assert.equal(state.progress,0);
     assert(!hits.some(([name])=>name==='nippers'));
     touch('KeyE');for(let n=0;n<3/dt&&!state.done;n++)step();
     assert.deepEqual(hits.map(p=>p[0]).filter(n=>n==='nippers'||n==='douse'),['nippers','douse']);
     assert(state.done)
   }
   if(ch===9){
     for(const shard of [false,true]){
       for(const when of [.039,1.81,3.24,4.98]){
         let returned=false,faced=false,lit=false;
         const walk=attempt(ch,'stealth',dt,s=>{
           if(s.phase==='knot')return ['KeyA'];
           if(s.age<when)return ['KeyH'];
           if(!s.cast)return ['KeyF'];
           if(s.search>.96){lit=true;assert(!s.threat);assert(Math.abs(s.light)>.97)}
           if(s.cast.heard&&s.cast.age>s.cast.returnAt+1.62)returned=true;
           if(s.cast.heard&&s.search<.01&&s.cast.age<.96)faced=true;
           if(!returned)return ['KeyH'];
           return null;
         },{shard});
         assert(walk.done&&lit&&returned&&faced);
         assert.equal(walk.heard.filter(e=>e[0]==='splash').length,1);
         assert.equal(walk.choice,shard?3:2)
       }
       const slip=attempt(ch,'escort',dt,s=>s.phase==='knot'?['KeyA']:
         s.cast?s.search>.65||s.z>0?['KeyW']:[]:['KeyF'],{shard});
       assert(!slip.failures&&slip.choice===(shard?3:2)&&slip.done);
     }
     const exposed=attempt(ch,'tactical',dt,m=>!m.failures?['KeyW']:null);
     assert(!m.failures&&exposed.failures&&m.z>=8);
     const tight=attempt(ch,'stealth',dt,m=>m.phase==='knot'&&m.age<1?['KeyD']:null);
     assert(tight.time>m.time+.82&&tight.heard.some(v=>v[0]==='clasp'))
   }
   if(ch===11){
     const spill=attempt(ch,'tactical',dt,m=>m.phase==='balance'&&!m.failures?['ShiftLeft','KeyW','KeyA']:null);
     assert(spill.splashed&&m.water>.75&&m.flags===3);
   }
   if(ch===12){
     const scared=attempt(ch,'escort',dt,m=>!m.failures?['ShiftLeft','KeyW']:null);
     assert(scared.failures===1&&scared.range<=1.65&&scared.fear<=.17);
     const walk=attempt(ch,'escort',dt,m=>m.phase==='approach'?['KeyW']:null);
     assert.equal(walk.failures,0);assert.equal(walk.range,1.51);
     let last=1.51,remain=2.47,station=0,steps=0;
     const wait=attempt(ch,'escort',dt,m=>{
       assert.equal(m.range,last);
       assert(m.toWalk<=remain&&remain-m.toWalk<=dt*1.47);
       if(m.toWalk<remain)steps++;
       remain=m.toWalk;
       if(m.phase==='approach')return [];
       if(m.phase==='bit'&&m.age<3){station++;return []}
     },{knowsCourser:true});
     assert(wait.knows&&steps&&station>1/dt);
     assert(!remain&&!wait.failures);
     assert(wait.heard.some(([k])=>k==='hoof'));
     let held=false;
     const spooked=attempt(ch,'escort',dt,m=>{
       if(m.phase!=='approach')return;
       if(!held&&m.toWalk<.5){held=true;return ['Fire']}
       assert.equal(m.range,1.51);
       return []
     },{knowsCourser:true});
     assert.equal(spooked.failures,1);
     assert.equal(spooked.toWalk,0)
   }
   if(ch===13){
     const seen=attempt(ch,'tactical',dt,m=>m.phase==='file'&&!m.failures?['KeyW','ShiftLeft']:null,{kills:12});
     assert.equal(seen.failures,1);assert.equal(seen.choice,2);
     // Holding the same chord into a halt knocks the boxes together.
     // Waiting or raising the box must work without a favour.
     for(const key of ['KeyA','KeyF']){
       const box=M.create(13),q=box.state;
       for(let j=0;j<12/dt;j++)box.tick(dt,k=>k==='KeyE'||k==='KeyW'||k===key);
       assert(q.signal&&q.knock&&!q.done&&q.z>=3.59&&q.z<=3.61)
     }
     const assist=attempt(ch,'escort',dt,()=>null,{helped:true,seen:true});
     const marked=attempt(ch,'tactical',dt,()=>null,{seen:true});
     const patient=attempt(ch,'stealth',dt,()=>null,{seen:true});
     const stubborn=attempt(ch,'stealth',dt,m=>m.phase==='file'&&!m.check&&m.stopped&&!m.failures?['KeyF','KeyW']:null,{seen:true});
     assert.equal(assist.choice,3);assert(assist.friend&&!assist.failures);
     assert(stubborn.check===false&&stubborn.failures===1&&stubborn.choice===2);
     assert([patient,marked].every(q=>q.stopped&&q.choice===1&&!q.failures));
     assert(patient.time>assist.time+1&&patient.time>marked.time);
     assert.equal(assist.z,11.73);assert(assist.heard.some(v=>v[0]==='rustle'))
   }
   if(ch===14){
     assert(m.fragment===4&&m.words.includes('西洋楼')&&m.settled===4&&!m.missed);
     let wrong=false,broke=false;
     const replay=attempt(ch,'stealth',dt,v=>{
       if(v.time<2){wrong||=v.hint.includes('往右');return ['KeyF','KeyA']}
       if(!broke&&v.speaking&&v.fragment===2&&v.utter>.52){
         assert.equal(v.words,'末一拨……侍卫……');broke=true;return []
       }
       if(v.missed&&v.fragment===2)assert.equal(v.words,'末一拨……侍卫……');
       return null
     },{sign:true});
     assert(wrong&&broke);assert.equal(replay.missed,1);
     assert.equal(replay.settled,5);assert.equal(m.words,replay.words);
     assert.equal(replay.heard.filter(q=>q[0]==='teabreak').length,1);
     // No solution coordinates. One can play without the delayed hints
     // using the stereo side, then stop at the middle of each breath.
     const bySound=attempt(ch,'tactical',dt,q=>{
       if(q.phase==='hush')return [];
       const side=q.drift||0;
       return ['KeyF',...(Math.abs(side)<.14?[]:[side>0?'KeyD':'KeyA'])]
     });
     assert.equal(bySound.words,m.words);assert(!bySound.missed&&bySound.time<m.time);
     const ear=M.create(14,{sign:true}),state=ear.state;
     const taps=holds({toggle:1},()=>{});
     const tick=()=>{ear.tick(dt,k=>taps.has(k));taps.scene(state)};
     const touch=k=>{if(taps.has(k)){taps.drop(k);return}taps.down(k,state);ear.press(k)};
     ear.tick(0,()=>false);touch('KeyF');touch('KeyA');tick();
     assert(taps.has('KeyA')&&state.hint.includes('往右'));
     touch('KeyD');assert(!taps.has('KeyA')&&taps.has('KeyD'));
     for(let j=0;j<5.3/dt&&!state.hint.includes('往左');j++)tick();
     assert(!taps.has('KeyD')&&state.hint.includes('往左'));
     touch('KeyA');
     for(let j=0;j<6.2/dt&&state.phase!=='hush';j++)tick();
     assert(!taps.has('KeyA')&&state.hint.includes('松开'));
     touch('KeyF');for(let j=0;j<2/dt;j++)tick();
     assert(state.done&&!state.missed&&state.words===m.words)
   }
   if(ch===16){
     const miss=attempt(ch,'escort',dt,m=>m.phase==='protect'&&!m.failures?['KeyD']:null);
     const touch=attempt(ch,'escort',dt,m=>m.phase==='protect'&&m.duck?['KeyE','KeyD']:null);
     assert(miss.guarded===2&&miss.failures===1&&miss.time>m.time+2);
     assert.equal(touch.choice,1)
     const lifted=attempt(ch,'escort',dt,m=>m.braced?[]:null);
     assert.equal(lifted.choice,1);
     assert.deepEqual(lifted.heard.filter(q=>q[0]==='enemy').map(q=>Math.sign(q[1])),[-1,1]);
     const late=attempt(ch,'escort',dt,m=>m.phase==='protect'&&m.failures<2?
       m.duck?['KeyL','KeyD']:!m.failures?['KeyL']:null:null);
     assert.equal(late.failures,2);assert.equal(late.guarded,2);assert(late.hitWood);
     const bridge=M.create(16),scene=bridge.state,taps=holds({toggle:1},()=>{});
     const tick=()=>{bridge.tick(dt,k=>taps.has(k));taps.scene(scene)};
     const tap=(...codes)=>codes.forEach(c=>{assert(!taps.has(c));taps.down(c,scene);bridge.press(c)});
     const until=check=>{for(let j=0;j<5/dt&&!check();j++)tick();assert(check());tick()};
     tick();tap('KeyL');until(()=>scene.phase==='protect');
     tap('KeyA','KeyL');until(()=>scene.braced);assert.equal(taps.keys.length,0);
     until(()=>scene.duck);tap('KeyE','KeyD');until(()=>scene.phase==='blocked');
     assert.equal(taps.keys.length,0);tap('KeyS','KeyD');until(()=>scene.done);
     assert.equal(scene.choice,1);assert.equal(scene.guarded,2)
   }
   if(ch===17){
     const miss=attempt(ch,'escort',dt,m=>m.phase==='snatch'&&!m.failures?['KeyS']:null);
     assert(miss.pierced&&miss.failures===1&&miss.time>m.time+2)
   }
   if(ch===18){
     let n=0;
     const loud=attempt(ch,'tactical',dt,m=>m.phase==='relief'&&m.age>2.65&&!m.spent?['Fire']:null,{loaded:true,cloth:0,fire(){n++;return true}});
     assert(loud.spent&&loud.bare&&n===1);
     assert(m.changed&&!m.spent&&loud.time>m.time+2)
   }
   if(ch===19){
     const wrong=attempt(ch,'escort',dt,m=>m.phase==='bank'&&!m.failures?['Digit1']:null);
     assert(m.back===2&&m.echo===4&&wrong.failures===1);
     assert.deepEqual(m.heard.filter(v=>v[0].startsWith('shoe')).map(v=>v[0]),
       [...Array(4).fill(['shoe','shoeFar']).flat(),'shoe','shoe','shoeFar']);
     assert(m.heard.filter(v=>v[0]==='shoeFar').every(v=>v[1]>.82));
     assert(m.heard.filter(v=>v[0]==='shoe').every(v=>v[1]<-.32))
   }
   if(ch===20){
     const late=attempt(ch,'stealth',dt,m=>m.phase==='weigh'&&m.age<120?[]:null);
     assert(late.time>120&&late.choice===2&&m.choice===1&&silent.choice===2);
     for(const run of [m,late,silent]){
       const events=run.heard.filter(v=>['cough','tagPocket','tagFalls','splash'].includes(v[0]));
       assert.deepEqual(events.map(v=>v[0]),['cough',run.choice===1?'tagPocket':'tagFalls']);
       assert.equal(events[0][2],1,'cough must come from behind the rider')
     }
     const drag=M.create(20);drag.tick(0,()=>false);
     drag.look(0,103);drag.tick(dt,code=>code==='Fire');assert(drag.state.weight>.5&&drag.state.weight<.7);
     drag.look(0,87);drag.tick(dt,code=>code==='Fire');
     for(let i=0;i<4/dt;i++)drag.tick(dt,code=>code==='Fire');
     assert.equal(drag.state.phase,'hesitate');assert(!drag.state.done)
   }
   if(ch===22){
     const brash=attempt(ch,'escort',dt,m=>m.round===0?['KeyW']:null);
     const late=attempt(ch,'escort',dt,m=>m.round===0&&m.age<6.5?[]:null);
     assert(brash.failures>0&&brash.round>=1&&late.failures===1);
     assert.equal(new Set(m.heard.filter(v=>v[0]==='horn').map(v=>v[1])).size,4);
     assert.equal(m.choice,1)
   }
   if(ch===24){
      assert(m.stumble===0&&m.close===1&&m.bolt===1&&m.quietTime>23);
      assert(m.stages.some(v=>v[0]==='kneel')&&m.heard.some(v=>v[0]==='whistle'));
      const late=attempt(24,'escort',dt,m=>{
         if(m.silent)assert(!m.line&&!m.hint&&!m.keys.length);
         if(m.phase==='door'&&m.age<2.8)return [];
         if(m.phase==='bolt'&&m.age<2.4)return ['KeyE'];
         if(m.phase==='bolt'&&m.age<3)return []
      },{ride:false});
      assert(late.time>m.time+1);
      assert(m.stages.some(s=>s[0]==='alight'));
      assert(!late.stages.some(s=>s[0]==='alight'));
      for(const scene of [m,late]){
         const heard=scene.heard.map(e=>e[0]);
         assert.equal(heard.filter(e=>e==='horseBreath').length,2);
         assert(heard.indexOf('following')>heard.indexOf('horseBreath'));
         assert.equal(heard.filter(e=>e==='hinge').length,2);
         assert.equal(heard.filter(e=>e==='gateSlide').length,9);
         assert(heard.lastIndexOf('gateSlide')<heard.indexOf('gateStop')&&heard.indexOf('gateStop')<heard.indexOf('beyondDoor'))
      }
      const holds={muzzle:'progress',guide:'z',kneel:'progress',lift:'z',door:'close',bolt:'bolt'};
      const from={guide:-8.9,lift:-3};
      const rests=new Map();
      const paused=attempt(24,'escort',dt,q=>{
         const key=holds[q.phase];
         if(!key||q[key]<(from[q.phase]??.367))return null;
         if(!rests.has(q.phase))rests.set(q.phase,[q.time,q[key]]);
         const [start,value]=rests.get(q.phase);
         if(q.time-start<1.34){
           assert.equal(q[key],value,'松开时不应倒退或自动前进 '+q.phase);
           return []
         }
      });
      assert.equal(rests.size,6);
      assert(paused.time>=m.time+7.95&&paused.bolt===1&&paused.failures===0)
   }
   if(ch===23)assert.deepEqual([gun.choice,m.choice,silent.choice],[1,2,3]);
   if(ch===21){
      assert.equal(m.fingers,5);assert.equal(m.count,100);
      assert.deepEqual(Array.from(m.stages,q=>q[0]),['start','rein','pry','hundred','rise']);
      assert.equal(m.open,1);
      assert.equal(m.heard.filter(([name])=>name==='leather').length,6);
      assert(m.heard.some(([name,side])=>name==='knuckle'&&side<0));
      let last=0,at,rest,pause=0;
      const shared=attempt(21,'escort',dt,q=>{
        if(q.phase==='pry'&&q.fingers===2&&pause<1.6){
          rest??=q.palm;assert.equal(q.palm,rest);
          pause+=dt;return []
        }
        if(q.phase!=='hundred')return null;
        assert(q.count>=last);last=q.count;
        if(q.count>=28&&q.count<88){at??=q.count;return []}
      });
      assert.equal(at,28);assert.equal(shared.failures,0);
      assert(shared.heard.some(([name,side])=>name==='knuckle'&&side>0));
      assert(shared.time-m.time>=1.6-.001&&shared.time-m.time<1.7);
      const one=attempt(21,'escort',dt,q=>q.phase==='hundred'&&q.rhythm>=0?[]:null);
      assert.equal(one.failures,0);assert.equal(one.count,100);assert.equal(one.open,1);
      assert.equal(one.heard.filter(([name,side])=>name==='knuckle'&&side>0).length,12);
      assert.equal(m.time,one.time);
      const held=attempt(21,'escort',dt,q=>{
        if(q.phase==='rise'&&q.age<3){assert.equal(q.open,0);return ['KeyC']}
      });
      assert(held.time>m.time+2&&held.open===1)
   }
   if(ch===15){
      assert(m.acted>0&&m.time>m.acted+6);
      assert.equal(m.hand,1);assert.equal(silent.hand,2);assert.equal(gun.hand,2);
      assert.equal(m.noticed,0);
      assert.equal(m.breath,3);
      assert(m.heard.some(e=>e[0]==='porcelain')&&m.heard.some(e=>e[0]==='breath'));
      const stops=new Map();
      const pause=attempt(15,'escort',dt,q=>{
        if(q.phase==='find'&&q.close&&!q.noticed)return ['KeyF'];
        if(!['ajar','knees','back','arm','home'].includes(q.phase)||q.progress<.38)return null;
        if(!stops.has(q.phase))stops.set(q.phase,{start:q.age,at:q.progress});
        const hold=stops.get(q.phase);
        if(q.age-hold.start<2){
          assert.equal(q.progress,hold.at,q.phase+' lost ground');
          return []
        }
        return null
      });
      assert.equal(stops.size,5);assert(pause.noticed>0);
      assert(pause.time>m.time+9.9&&pause.hand===1&&!pause.failures)
   }
 }
 tested.push(ch+'·'+action+' '+Math.min(...times).toFixed(2)+'s')
}
console.log('逐章操作，三档步长 × 三条路线',tested.join('，'));

// The open-ended rest is outside the action registry. Test both omissions,
// repeated input and long periods without movement. Never award a chapter.
const stop=tooth=>{
 const a=M.create(19,{ashore:true,tooth}),m=a.state;
 const advance=(key='',seconds=.04)=>{
   if(key)a.press('Key'+key);
   for(let k=0;k<seconds-.001;k+=.04)a.tick(.04,()=>false);
   assert.doesNotMatch(M.touchHint(m),/[A-Za-z]/)
 };
 advance();return {a,m,advance}
};
for(const tooth of [0,1,2]){
 const {a,m,advance}=stop(tooth);
 a.press('KeyX');a.clear();advance('F',10);
 assert.equal(m.phase,'bank');
 advance('E',1.87);assert.equal(m.drink,1);
 advance('E',3);assert(m.served);assert.equal(m.drink,0);
 advance('E');assert.equal(m.phase,'bank');
 advance('C',180);assert(!m.done);assert.equal(m.sit,1);
 advance('F');assert.equal(m.phase,'lake');
 assert.equal(m.line.includes('牙还在'),tooth===1);assert.equal(m.line.includes('留在了船板缝里'),tooth===2);
 assert.equal(m.line.includes('牙'),tooth!==0);
 advance('F');assert.equal(m.phase,'seated');advance('X');assert(m.done);assert.equal(m.choice,0)
}
for(const keys of ['', 'E', 'C','CF','CE','CC']){
 const {m,advance}=stop(1);
 for(const k of keys)advance(k,1.1);
 advance('X');assert(m.done);assert.equal(m.choice,0)
}
{
 const {m,advance}=stop(1);
 advance('C',2);advance('E',60);assert.equal(m.palm,1);assert(m.still);
 advance('E',1);assert.equal(m.palm,0);assert(!m.still);
 advance('C',2);assert.equal(m.phase,'bank');assert.equal(m.sit,0);
 advance('E',6);assert(m.served);
 for(let i=0;i<100;i++){advance('C',2);advance('C',2)}
 assert(m.stages.length<=10&&!m.done&&m.laps>60);
 advance('X');assert(m.done)
}
console.log('东湖门岸 · 静坐 180 秒、3 种回望、6 处随时离开、先坐后饮与 100 次起坐通过');
