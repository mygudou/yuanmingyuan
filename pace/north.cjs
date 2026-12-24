'use strict';
// From the gate to the actual chapter break. No resets of position,
// equipment, alarm, health or story flags. Walk the fork both ways.
const assert=require('node:assert/strict');
module.exports=function north(engine,api,atBridge){
 const {story}=engine;
 const pilot=require('./roam.cjs').pilot(engine,api);
 const {start,walk,play,press,tap,state,step,select,pad,find}=pilot;
 const saved=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
 const fingers=pad&&require('./tap.cjs')(find,api.innerWidth,api.innerHeight,story);
 const doorstep=process.env.ATLAS==='south'?[669,1146.48]:process.env.ATLAS==='west'?[665,1142.8]:null;
 const mounted=process.env.MOUNT==null?!!pad:process.env.MOUNT==='1';
 const label=()=>pad?find('stHand').children.filter(b=>!b.hidden&&b.dataset.key==='KeyY').map(b=>b.textContent).join(' '):
    find('stGoal').textContent;
 const note=k=>{let s=state();console.log(k,s.id,s.elapsed.toFixed(2),s.p.x.toFixed(2),s.p.z.toFixed(2),s.p.hp,!!s.ride,s.fork?.id,s.kit?.north,s.combat,label())};
 const resume=(until=Infinity)=>{
   tap('Escape');assert.equal(state().mode,'pause');
   story.actions.quit();story.actions.continue();story.actions.next();play(1,q=>q.elapsed+.002>=until);
   return state()
 };
 function take(){
   start();tap('KeyX');play(.5);walk(q=>q.tied);tap('KeyX');play(1.14);
   assert(state().horse.owned&&state().id===5);
   if(atBridge)atBridge({...pilot,note,mounted});
   else if(mounted){tap('KeyX');play(2.6);assert(state().ride)}
   note('桥北');
   const before=saved();
   assert.match(label(),/走北岸/);
   tap('KeyY');play(.23);assert.equal(state().fork?.id,12);note('先探路');
   assert.match(label(),/回西路/);
   tap('KeyY');play(.31);note('回西路');assert.equal(state().fork,null);
   assert.deepEqual(before,saved());assert.equal(state().kit.north,undefined);
   if(process.env.ATLAS){
      select(...(doorstep||[669,1134]),'正大光明');
      walk(q=>!q.chart);note('自己走到殿前');assert.equal(state().id,5);
      assert.deepEqual(before,saved());assert.match(label(),/不敲钟入门/);
   }
   const f=state();
   tap('KeyY');assert(Math.hypot(f.p.x-state().p.x,f.p.z-state().p.z)<.001);
   play(.34);
   walk(q=>q.id===12,28);
   note('过弯');
   const r=state();
   assert.equal(r.kit.north,(mounted?'hoof':'foot')+(process.env.ATLAS&&!doorstep?'/desk':''));
   assert.deepEqual([r.ammo,r.stock,r.kills,r.shotCount,r.signalCut],[1,10,0,0,false]);
   assert(r.horse.owned&&r.ride===mounted&&!r.fork&&!r.chart);
   assert.equal(saved().pack.north,r.kit.north);assert.equal(saved().index,7);
   if(doorstep){
      const watch=()=>story.encounter().soldiers.filter(e=>e.hp&&e.id>=1792);
      const open=watch();
      assert.equal(open.length,2);
      assert(open.every(e=>e.dist>9));
      assert.equal(state().p.hp,100);
      assert(!r.combat&&!r.cleared);
      assert.deepEqual([...saved().pack.porch],[Math.round(f.p.x*100),Math.round(f.p.z*100)]);
      // Walk() includes settling frames. Compare the two guards
      // after exactly as many live frames on either entrance.
      const back=resume(r.elapsed);
      console.log('同刻',r.elapsed.toFixed(3),back.elapsed.toFixed(3));
      assert(Math.abs(back.elapsed-r.elapsed)<.004);
      const drift=Math.hypot(back.p.x-f.p.x,back.p.z-f.p.z);
      assert.equal(back.id,12);
      assert(drift<.02&&!back.cleared&&back.p.hp===100);
      assert.equal(watch().length,2);
      assert(watch().every(e=>e.dist>9));
      for(const e of watch()){
         const was=open.find(o=>o.id===e.id);
         assert(was&&Math.hypot(was.x-e.x,was.z-e.z)<.04,'守兵不应因镜头换岗 '+JSON.stringify([was?.x,was?.z,e.x,e.z]))
      }
      console.log(process.env.ATLAS,'守兵距离',open.map(e=>e.dist.toFixed(2)),watch().map(e=>e.dist.toFixed(2)),'原地续玩，偏差',Math.round(drift*1000),'毫米');
      return
   }
   if(process.env.ATLAS){
      assert(!r.combat&&r.cleared);
      assert.equal(story.encounter().soldiers.filter(e=>e.hp&&e.id>=1792).length,0)
   }else{
      assert(Math.hypot(r.p.x-696,r.p.z-1152)<3.4);
      assert.equal(story.encounter().soldiers.filter(e=>e.id>=1792&&e.hp).length,2)
   }
   const loaded=resume();note('续玩');
   assert.equal(loaded.id,12);assert.equal(loaded.kit.north,r.kit.north);
   assert(!loaded.fork&&!loaded.chart);assert(loaded.ride===mounted);
   if(process.env.ATLAS){
      assert(!loaded.combat&&loaded.cleared);
      assert(Math.hypot(loaded.p.x-f.p.x,loaded.p.z-f.p.z)<3.2)
   }else assert(Math.hypot(loaded.p.x-696,loaded.p.z-1152)<.15);
   if(mounted){tap('KeyX');play(3);assert(!state().ride)}
   if(process.env.ALARM){
      press('Fire',true);play(.2);press('Fire',false);play(.24);
      assert.equal(state().shotCount,1);
      assert(story.status().sentries.some(e=>e[1]==='gun'||e[0]==='alert'));
      console.log('枪响守兵转身',JSON.stringify(state().sentries));return
   }
   if(!process.env.ATLAS){
      if(!state().crouch)tap('KeyC');
      play(.34);assert(state().crouch);note('进东夹道')
   }
   let nearest=100;
   walk(q=>{
      const watch=story.encounter().soldiers.find(e=>e.hp&&e.id===1794);
      if(watch)nearest=Math.min(nearest,watch.dist);
      assert(!q.combat,'暴露 '+JSON.stringify([q.p,watch]));
      return q.ready||q.moment
   },49,()=>false);
   note('案前');
   if(!state().moment){press('KeyE',true);play(4,q=>q.moment);press('KeyE',false);play(.12)}
   assert.equal(state().moment?.kind,'teacup');
   for(let i=0;i<390&&state().moment;i++){
      const m=state().moment;
      const held=m.phase==='reach'?['KeyE']:m.phase==='paper'?['KeyD']:[];
      if(fingers)fingers.perform(m,held);
      else for(const key of ['KeyE','KeyD'])press(key,held.includes(key));
      step()
   }
   if(fingers)fingers.perform(null,[]);else{press('KeyE',false);press('KeyD',false)}
   play(8,s=>s.mode==='cleared');
   const end=state();
   console.log(pad?'触屏':'键鼠',end.mode,end.kit.north,nearest===100?'从御案入门':'最近 '+nearest.toFixed(2)+' 米','弹药、开火、生命、击倒',end.stock,end.shotCount,end.p.hp,end.kills);
   assert.equal(end.mode,'cleared');assert.equal(saved().index,8);
   assert.equal(saved().pack.north,r.kit.north);
   assert.deepEqual([end.shotCount,end.kills,end.p.hp],[0,0,100]);
   assert.doesNotMatch(story.actions.recentWords().join(' '),/田叔跑出去了|还在！他叫我往东走|我撞了一声钟/)
 }
 take();
 return {...pilot,story,note,saved,resume,label}
}
