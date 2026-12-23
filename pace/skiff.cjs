'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 const {story}=engine;
 const {play,press,tap,walk,reset,state,select,step,dt,pad,find,look}=require('./roam.cjs').pilot(engine,api);
 const {events}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
 const report=(word)=>{
    const s=state(),f=s.sailing;
    console.log(word,s.id,s.mode,Math.round(s.p.x*100)/100,Math.round(s.p.z*100)/100,s.p.hp,s.stock,s.ride,s.taken,s.horse?.phase,
      s.transit,s.moment?.kind,s.pier||'-',s.chart?.name||'-',s.ready||false,s.combat||false,f.phase||'-',f.lit||f.landing||f.seat||'',find('stPrompt').textContent)
 };
 const ready=async(id,ride=false)=>{
   reset();story.actions.quit();
   const index=events.findIndex(e=>e.id===id),{arc}=events[index];
   const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride,weapon:'rifle',streak:0,completed:false};
   const data={game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot};
   assert.ok(await picker.select(data));picker.op('ApplySave');
   story.actions.continue();story.actions.next();
   const s=play(28,s=>s.mode==='play');assert.equal(s.id,id);
   play(2.38);play(45,s=>!s.transit&&!s.moment);play(.51);report('出发');return state()
 };
 const byTheArm=q=>{if(q.taken&&!q.ride)press('KeyE',!!q.chart&&!q.ready)};
 const navigate=(name,max=570)=>{
   const site=story.actions.chartSites().find(s=>s.name===name);assert(site,name);
   const route=select(site.px,site.py,site.name);
   console.log('舆图',name,route.gap.toFixed(1),route.distance.toFixed(1));
   assert(route.gap<2.8);
   const distance=walk(q=>{byTheArm(q);return !q.chart},max);
   play(.53);report('到岸');return distance
 };
 const pressOnce=code=>{tap(code);step()};
 const getOn=()=>{
   if(!state().pier){
     report('登船受阻');
     const q=state();console.log(JSON.stringify(Object.fromEntries(Object.entries(q).filter(([k,v])=>
       v!=null&&(typeof v!=='object'||/royal|question|king|company|offer|sailing/.test(k))&&v!==0&&v!==false&&v!==''))))
   }
   assert(state().pier);
   if(state().ride){
     tap('KeyX');play(2.99);report('下马');
     assert(!state().ride);
     if(!state().pier)navigate('南岸灯渡')
   }
   assert(state().pier);
   pressOnce('KeyU');assert.equal(state().sailing.phase,'board');
   play(1.8);report('上船');
   assert.equal(state().sailing.phase,'row');
   assert.equal(state().sailing.escort,state().taken)
 };
 const jumpOff=()=>{
   assert(state().sailing.landing,'landing');
   pressOnce('KeyU');assert.equal(state().sailing.phase,'land');
   play(1.82);report('上岸');assert(!state().sailing.active);
   const q=state();
   assert(engine.nav.clear(q.p.x,q.p.z,null,.32),'footing');
   assert(q.p.y>-.39)
 };
 const check=()=>[state().id,state().stock,state().shotCount,state().p.hp,state().at,state().taken];
 const lamp=async (id,first)=>{
   const toss=()=>{
     play(23,s=>s.sailing.canLight);step();
     report('浮子');assert(state().sailing.canLight);
     pressOnce('KeyU');assert(!state().sailing.canLight);
     assert.equal(state().kit.wick,first?'L':'QL');
     play(3.21);
     assert(!state().sailing.casting);assert(state().sailing.frame>0);
     assert(!state().sailing.canLight);report('送灯')
   };
   await ready(id,process.env.MOUNTED==='1');
   if(process.env.HUSH&&!state().ride){tap('KeyC');play(.45)}
   const d=navigate('南岸灯渡');
   getOn();
   const before=check(),memory=JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
   tap('KeyE');play(6);report('循灯');assert(state().sailing.lit);
   tap('Escape');const saved=state();assert.equal(saved.mode,'pause');
   play(6);assert.deepEqual(saved.sailing,state().sailing);tap('Escape');
   play(2);tap('KeyE');play(1);assert(!state().sailing.lit);report('收桨');
   tap('KeyE');if(first)toss();play(53,s=>!s.sailing.lit);report('到港');assert.equal(state().sailing.landing,'蓬岛南阶');
   jumpOff();assert(state().sailing.away);play(2.24);
   const horse={...state().horse};
   if(state().taken)press('KeyE',true);press('KeyW',true);play(3.6);press('KeyW',false);reset();play(.55);report('岛上');
   assert(!state().pier);
   const toMan=navigate('西北汀 · 柳四',116);
   report('见人');
   assert(state().lampman);
   play(4.3);tap('KeyU');play(.42);
   assert.equal(state().kit.wick,first?'LQ':'Q');
   assert(state().kit.ink?.includes('J'));
   play(2.11);tap('KeyU');play(.42);
   assert.equal(state().kit.wick,first?'LQ':'Q');
   console.log('柳四',state().kit.wick,Math.round(toMan));
   tap('KeyX');play(.51);report('找船');
   assert(state().chart);
   const detour=walk(q=>{byTheArm(q);return !q.chart},96);
   assert(Math.hypot(state().horse.x-horse.x,state().horse.z-horse.z)<.03);
   play(.7);getOn();
   tap('KeyX');if(!first)toss();play(42,s=>!s.sailing.back);
   report('回航');assert.equal(state().sailing.landing,'南岸灯渡');
   jumpOff();assert(!state().sailing.away);assert.deepEqual(check(),before);
   if(process.env.HUSH){assert(state().crouch);assert(!state().combat,'重回渡口惊动了守兵')}
   const after=JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
   assert.deepEqual([after.index,after.elapsed,after.pack.reserve],[memory.index,memory.elapsed,memory.pack.reserve]);
   assert.equal(after.pack.wick,first?'LQ':'QL');
   let recorded=after.pack.wick;
   if(!first&&id===129){
     // Return on a second trip, with no new lantern in the water.
     // Leave to the menu afloat and re-enter from the original slot.
     getOn();tap('KeyE');play(20);
     assert(!state().sailing.canLight);assert.equal(state().kit.wick,'QL');
     play(37,q=>!q.sailing.lit);jumpOff();
     navigate('西北汀 · 柳四',121);
     play(4.1);tap('KeyU');play(.5);
     assert.equal(state().kit.wick,'QLQ');recorded='QLQ';
     assert.deepEqual(check(),before);
     tap('KeyX');play(.5);walk(q=>!q.chart,75);play(.53);getOn();tap('KeyX');play(4.42);
     assert(state().sailing.back);tap('Escape');
     const again=JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
     assert.deepEqual([again.index,again.elapsed,again.pack.reserve,again.pack.wick],
       [memory.index,memory.elapsed,memory.pack.reserve,recorded])
   }
   reset();story.actions.quit();story.actions.continue();story.actions.next();
   play(31,s=>s.mode==='play'&&!s.transit);play(.4);
   assert(!state().sailing.active);
   assert.equal(state().kit.wick,recorded);
   assert.equal(state().stock,before[1]);
   console.log('PASS',recorded,id,Math.round(d),Math.round(detour),state().elapsed.toFixed(1),!!pad)
 };
 const skirt=async (id,plan)=>{
   await ready(id,process.env.MOUNTED!=='0');
   navigate('南岸灯渡');getOn();
   const before=check(),initial=state().horse;
   let inland=0,previous=initial;
   const footfall=()=>{
     const h=state().horse;
     const l=Math.hypot(h.x-previous.x,h.z-previous.z);
     assert(l<=dt*9.1+.001,'jump '+l);
     assert(h.y>=-.57,JSON.stringify(h));
     inland+=l;previous=h
   };
   const steer=(on,dir)=>{
     if(pad)pad.steer(dir,on?-1:0);
     else{
       press('KeyW',on);press('ShiftLeft',on);
       press('KeyA',dir<0);press('KeyD',dir>0)
     }
   };
   const seek=(x,z)=>{
     let i=0;
     while(i++*dt<155){
       const q=state().sailing;
       const a=Math.atan2(x-q.x,z-q.z)-q.a-q.rate*.183,angle=Math.atan2(Math.sin(a),Math.cos(a));
       const d=Math.hypot(q.x-x,q.z-z);
       if(d<1.42||d<2.2&&Math.abs(q.speed)<.67)break;
       const go=Math.abs(angle)<.28&&d>Math.max(1.1,q.speed*.98);
       steer(go,Math.abs(angle)>.047?(angle>0?-1:1):0);
       step();footfall()
     }
     steer(false,0);play(.81,()=>{footfall();return false});footfall();
     report('船首');
     assert(i*dt<155,'shoal '+JSON.stringify(state().sailing))
   };
   for(const mark of plan)seek(...mark);
   const v=state();
   assert(v.sailing.landing);
   console.log('行船中，马沿岸',inland.toFixed(1),'米');
   assert(inland>90);
   tap('KeyU');play(1.07);
   const beach=state();assert(!beach.sailing.active&&!beach.sailing.away);
   report('另一岸');console.log('等马',beach.horse.x,beach.horse.z,beach.horse.distance,beach.horse.bank);
   if(!beach.horse.canMount)tap('KeyX');
   let q=state(),time=0,d=0,worst=0,halt=0,last=q.horse;
   while(!q.horse.canMount&&time<185){
     q=step();time+=dt;
     const h=q.horse,stepLength=Math.hypot(h.x-last.x,h.z-last.z);
     assert(h.y>-.57,'游水 '+JSON.stringify(h));
     assert(stepLength<dt*10.8+.002,'jumped');
     halt=stepLength<.005?halt+dt:0;
     worst=Math.max(halt,worst);
     if(halt>12)break;
     d+=stepLength;last=h
   }
   console.log('枣红沿岸',time.toFixed(1),'秒',d.toFixed(1),'米','停顿最长',worst.toFixed(2),'秒',q.horse.x,q.horse.z,q.horse.distance,q.horse.bank);
   assert(q.horse.canMount,JSON.stringify(q.horse));
   assert(d>beach.horse.distance-3);assert.deepEqual(check(),before);
   tap('KeyX');play(4);report('再上马');assert(state().ride);console.log('PASS 走岸',id,Math.round(inland+d))
 };
 if(process.env.BANK_ROUTE){
   if(process.env.BANK_ROUTE==='both'){
     await skirt(129,[[1443,785],[1316,785],[1316,822]]);
     await skirt(129,[[1443,773],[1570,716],[1630,616],[1680,616]]);
     return
   }
   const plan=process.env.BANK_ROUTE==='west'?[[1443,785],[1316,785],[1316,822]]:[[1443,773],[1570,716],[1630,616],[1680,616]];
   await skirt(Number(process.env.FROM_SITE||129),plan);return
 }
 await lamp(Number(process.env.FROM_SITE||129),!pad)
}
