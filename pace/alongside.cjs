'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 const {story,nav}=engine,{localStorage}=api;
 const {play,press,tap,walk,reset,state,select,step,dt,pad,find,look}=require('./roam.cjs').pilot(engine,api);
 const button=k=>find('st'+k).onclick();
 const report=word=>{
   const s=state(),r=s.ramble;
   console.log(word,s.mode,Math.round(s.elapsed*100)/100,s.id,s.p.x.toFixed(2),s.p.z.toFixed(2),s.ride,s.p.hp,s.ammo,s.stock,s.pier||'-',s.chart?.name||'-',
     s.route.length,r.key,r.place,r.warning||'-',s.sailing.phase||'-',s.sailing.away,s.sailing.seat)
 };
 const book='threeGardens.rider.1860.solo';
 const record=()=>JSON.parse(localStorage.getItem(book+'.ramble'));
 const {start}=require('./roam.cjs').pilot(engine,api);
 const previous=()=>{
   reset();story.actions.quit();start();play(.4);story.actions.quit();
   const text=localStorage.getItem(book);assert(text);return text
 };
 const last=previous();
 const check=()=>assert.equal(localStorage.getItem(book),last);
 function leave(){
   reset();tap('Escape');assert.equal(state().mode,'pause');button('Quit');
   assert.equal(state().mode,'intro');check()
 }
 function begin(k){
   reset();button('Ramble');button(k?'From'+k:'ReturnTo');
   const q=play(.7);report('散骑');assert(q.ramble.active);assert.equal(q.mode,'play');assert(!q.moment&&!q.chart&&!q.fork&&!q.ready);
   assert.equal(q.route.length,0);check();return q
 }

 function to(name){
    const o=story.actions.chartSites().find(o=>o.name===name);
    assert(o,name);
    const path=select(o.px,o.py,o.name);assert(path.gap<3);
    walk(q=>!q.chart,129);
    play(.92);report(name)
 }
 const dock=begin('lake');assert.equal(dock.pier,'南岸灯渡');
 const v=()=>state().sailing,h=()=>v().across;
 const show=(verb)=>{
   const a=h();console.log(verb,v().from||state().pier,v().x?.toFixed(2),v().z?.toFixed(2),v().landing,
    a?.to,a?.line,a?.call?.join('-'),find('stPrompt').textContent,a?.gap?.toFixed(1))
 };
 const board=()=>{tap('KeyU');play(2.53);assert(v().active);show('登船');assert(h()?.invite)};
 const go=(k='KeyF')=>{tap(k);play(1.33);show('出发');assert(h()?.joined)};
 const coast=()=>{play(60,q=>!q.sailing.across.joined);show('停船');assert(v().landing)};
 const land=()=>{tap('KeyU');play(2.3);show('上岸');assert(!v().active)};
 board();go();
 const trace=[];
 const wait=n=>{for(let t=0;t<n;t+=dt){
   step();const q=h().beats;
   const stamp=q?[q.who,...q.beats].join('/'):'';
   if(trace.at(-1)?.id!==stamp)trace.push({t:state().elapsed,id:stamp})
 }};
 wait(3.22);tap('KeyV');wait(.49);assert(v().faces);
 for(const n of [.19,.58,.23,.32,.18,.19,.26,.18,6]){
   tap('KeyF');wait(n)
 }
 console.log('九次敲舷',h().call);
 assert(h().call.length===9);const tune=h().call;
 assert.deepEqual(trace.filter(v=>v.id.startsWith('柳大娘/')).map(v=>v.id.slice(3)),trace.filter(v=>v.id.startsWith('顺子/')).map(v=>v.id.slice(2)));
 tap('KeyV');play(.76);assert(!v().faces);
 // A bend is a particularly bad place to jump back to the guide.
 const place={...v()},beside={...h()};
 press('KeyW',true);play(1.68);press('KeyW',false);play(.53);show('自己接桨');
 assert(h().waiting&&!h().joined);
 assert(Math.hypot(v().x-place.x,v().z-place.z)>2);
 assert.equal(h().x,beside.x);assert.equal(h().z,beside.z);
 tap('KeyE');play(.46);assert(h().catching);
 tap('KeyE');play(.22);assert(h().waiting&&!h().catching);
 tap('KeyE');play(9,q=>q.sailing.across.joined);show('跟上');
 assert(h().joined);assert(Math.hypot(v().x-place.x,v().z-place.z)<.02);
 assert.deepEqual(h().call,tune);
 coast();assert.equal(v().landing,'石堤柳渡');land();leave();
 console.log('柳渡手记',record().oars);
 assert.equal(record().oars.visited,4);
 assert.equal(record().oars.shelter,true);
 begin();to('一碧万顷 · 借伞处');
 function paper(){
   const cloth=engine.scene.getObjectByName('第九把 · 绛色纸伞'),point=engine.cam.position.clone();
   cloth.getWorldPosition(point);point.y-=.45;point.project(engine.cam);
   assert(Math.abs(point.x)<.94&&Math.abs(point.y)<.84&&point.z<1,'伞应在视野内 '+point.toArray());
   assert(!v().active&&!state().pier);
   console.log('檐下',state().umbrella.choice,point.x.toFixed(2),point.y.toFixed(2))
 }
 assert.equal(state().umbrella.choice,'收进来');paper();
 tap('KeyU');play(.55);assert(state().umbrella.moving);
 if(!pad)tap('KeyU');
 play(1.8);paper();assert.equal(state().umbrella.choice,'放出去');assert.equal(state().umbrella.rain,1);
 leave();assert.equal(record().oars.rain,1);
 begin();assert.equal(state().umbrella.rain,1);
 to('石堤柳渡');board();go();play(4);show('再会');assert.deepEqual(h().call,tune);
 play(40,q=>q.sailing.canLight);show('补灯');assert(v().canLight);
 tap('KeyU');play(4.51);assert(v().wick==='L');assert(h().joined);
 coast();assert.equal(v().landing,'蓬岛南阶');land();leave();
 begin();to('西北汀 · 柳四');assert(state().lampman);
 tap('KeyU');play(8.51);assert.equal(state().lampTaps,9);
 assert.equal(state().kit.wick,'LQ');leave();
 console.log('灯棚听见',record().oars);assert.equal(record().oars.heard,true);
 begin();to('蓬岛南阶');board();go();coast();land();leave();
 begin();to('一碧万顷 · 借伞处');assert.equal(state().umbrella.choice,'放出去');
 tap('KeyU');play(2.84);assert.equal(state().umbrella.rain,2);
 to('石堤柳渡');leave();
 begin();board();go('KeyE');coast();land();leave();
 assert.equal(record().oars.visited,7);assert.equal(record().oars.rain,2);assert(record().oars.heard);check();
 console.log('PASS',pad?'触控':'键鼠','离队重聚，九下回声，借伞、补灯、柳四、还伞，三处往返且战役档未变')
};
