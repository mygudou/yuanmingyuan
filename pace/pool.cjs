'use strict';
const assert=require('node:assert/strict');
// Walk and turn through the controls. The only information borrowed
// from a statue is its actual mouth in the rendered scene.
module.exports=async(engine,api)=>{
 if(process.env.PAPER_BOAT)return require('./poolpage.cjs')(engine,api);
 const {story,palace,cam}=engine;
 const {pad,play,look,dt,state,press,tap,find,step,reset}=require('./roam.cjs').pilot(engine,api);
 const d=palace.western.userData,c=d.westClock;
 const fmt=x=>+x.toFixed(3),norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const key=k=>tap(k);
 function lookAt(id){
   const m=id===12?{x:2021.88,y:2.74,z:204}:d.jetEmitters.find(v=>v[4]===id+1)[0];
   for(let j=0;j<21;j++){
     const x=cam.position.x,z=cam.position.z,y=cam.position.y,q=state();
     const r=Math.hypot(m.x-x,m.z-z),yaw=Math.atan2(m.x-x,z-m.z);
     const a=norm(yaw-q.yaw);
     const h=Math.atan2(y-m.y,r)-q.pitch;
     if(Math.abs(a)<.001&&Math.abs(h)<.003)break;
     const cap=t=>Math.min(91,Math.max(-91,t));
     look(cap(a/.00255),cap(h/.00226));
     step()
   }
   return play(.13)
 }
 const report=tag=>{
   const q=state();
   console.log(tag,q.mode,fmt(q.elapsed),fmt(q.p.x),fmt(q.p.z),q.fps,fmt(q.yaw),fmt(q.pitch),q.pool,c.selected,c.name,story.showingWater,find('stWaterHour').firstElementChild.textContent,find('stGoal').textContent,find('stPrompt').textContent);
   return q
 };
 const saved=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo.ramble')||'null');
 const slot=()=>api.localStorage.getItem('threeGardens.rider.1860.solo');
 const old=slot();
 if(process.env.QUIET_VIEW){
    const panel=api.document.createElement('section');story.actions.options(panel);
    const check=n=>n.dataset.rule==='bob'?n:n.children.map(check).find(Boolean);
    const option=check(panel);assert(option);
    if(!option.textContent.includes('关'))option.click();
    assert.match(option.textContent,/关/)
 }
 reset();story.actions.quit();story.actions.goOutside('clock');
 let q=play(.36);report('始');
 assert.equal(q.mode,'play');assert(q.pool.live);assert(story.showingWater);assert(!q.ride);assert.equal(q.pool.slot,12);assert.equal(q.pool.id,6);
 assert(!find('stPrompt').textContent.includes('摸摸'));assert(saved()?.pool?.live);
 if(process.env.OLD_DAY){
    const expected=Number(process.env.OLD_DAY);
    const said=()=>[find('rideSub').firstChild.textContent,find('rideSub').lastChild.textContent].join('|');
    if(process.env.OVER_SHOULDER){key('KeyV');play(.83)}
    key('KeyU');play(4.65);report('铜马');
    assert.equal(c.selected,6);
    const read=()=>[find('stWaterHour').firstElementChild.textContent,said(),find('stPrompt').textContent,...find('stHand').children.filter(b=>!b.hidden).map(b=>b.textContent)];
    console.log('可选',read());assert(read().join('').includes('想起田叔'));
    key('KeyE');q=play(.72);console.log('问过',read());
    assert(q.pool.asking&&!q.pool.history);
    // Look or shoot without accidentally recording either answer.
    press('Aim',true);play(.49);assert(!state().pool.asking&&!state().pool.history);
    press('Aim',false);play(4.58);assert(!state().pool.asking&&!state().pool.history);
    console.log('重来',read());key('KeyE');q=play(.58);
    assert(q.pool.asking);assert(read().join('').includes('还没呢'));
    play(5);assert(state().pool.asking);
    const h0=cam.position.y;
    key(expected===1?'KeyU':'KeyY');q=play(.12);console.log('答了',read(),q.pool);
    assert(!q.pool.asking&&q.pool.history?.said===expected);
    assert.equal(saved().shoulder.said,expected);
    q=play(2.56);const h1=cam.position.y;
    console.log('坐高',h0,h1,q.pool.high);
    assert((process.env.REDUCE||process.env.QUIET_VIEW||expected===1)?Math.abs(h0-h1)<.13:h1-h0>.68);
    q=play(1.44);console.log('回忆',read(),q.pool);
    assert(said().includes(expected===1?'精神':'舍不得'));
    if(process.env.CUT_SHORT){
      press('Fire',true);q=play(.09);press('Fire',false);play(.26);
      assert.equal(state().shotCount,1);assert.equal(state().pool.high,0);
      assert(Math.abs(h0-cam.position.y)<.26);play(4.59)
    }else play(4.66);
    assert(!state().pool.high);
    key('Escape');play(.23);assert.equal(state().mode,'pause');story.actions.quit();play(.2);
    story.actions.goOutside('bridge');q=play(.5);
    assert(q.ride&&q.pool.history?.said===expected&&!story.showingWater&&!q.pool.inside);
    assert(!q.pool.history.rode);
    assert.equal(slot(),old);console.log('在马背上',q.pool.history,read());
    key('Escape');play(.21);story.actions.quit();play(.18);
    story.actions.goOutside('clock');q=play(.26);
    assert(q.pool.history?.said===expected&&q.pool.live&&q.pool.slot===12);
    key('KeyU');play(4.58);
    assert(!read().join('').includes('想起田叔'));
    console.log('马边',state().horse.phase,said(),read());
    key('KeyX');q=play(4.2,a=>a.ride&&a.pool.history?.rode);
    if(!q.ride){play(.6);key('KeyX');q=play(4.2,a=>a.ride&&a.pool.history?.rode)}
    q=play(.24);
    console.log('骑上',q.ride,q.pool.history,said());
    assert(q.ride&&q.pool.history.said===expected&&q.pool.history.rode);
    assert(said().includes(expected===1?'耳朵':'这么高'));
    key('Escape');play(.17);assert.equal(state().mode,'pause');
    const next=saved();console.log('重读',next.shoulder,next.ride,next.pool);
    assert(next.ride&&next.shoulder.rode);
    story.actions.quit();play(.21);story.actions.goOutside();q=play(.34);assert(q.ride&&q.pool.history.rode);
    assert.equal(slot(),old);
    console.log('PASS 旧时',expected,!!pad,!!process.env.CUT_SHORT,!!process.env.OVER_SHOULDER)
   return
 }
 key('KeyU');play(.42);q=report('定');
 assert.equal(c.selected,6);assert(q.pool.fixed);
 play(6.73);assert.equal(c.selected,6);
 key('KeyU');play(1.68);q=report('转');assert.equal(c.selected,7);assert(!q.pool.fixed);
 key('KeyY');play(.23);q=report('停');assert(!q.pool.live);assert(!story.showingWater);
 key('KeyY');play(.38);q=report('启');assert.equal(c.selected,12);assert(story.showingWater);
 for(const wide of [false,true]){
   if(wide){key('KeyV');play(.85)}
   for(let i=0;i<13;i++){
     q=lookAt(i);report('看'+i);
     assert.equal(q.pool.id,i)
     if(q.pool.fixed&&c.selected===i)continue;
     key('KeyU');play(.12);assert.equal(c.selected,i);
     assert(state().pool.fixed)
   }
 }
 function again(label){
   key('Escape');play(.25);assert.equal(state().mode,'pause');
   const note=saved();assert(note?.pool);
   story.actions.quit();play(.1);assert(!story.showingWater);
   story.actions.goOutside();q=play(.27);
   console.log('续档',label,note.pool,q.pool,saved().pool);
   assert.equal(saved().pool.slot,note.pool.slot);assert.equal(q.pool.slot,note.pool.slot);
   assert.equal(q.pool.fixed,note.pool.fixed);assert.equal(q.pool.live,note.pool.live);
   assert.equal(story.showingWater,note.pool.live);
   assert(Math.hypot(q.p.x-note.x,q.p.z-note.z)<.14);
   assert.equal(q.shotCount,0);assert.equal(slot(),old)
 }
 again('齐喷');assert(q.pool.fixed&&q.pool.slot===12);
 lookAt(8);key('KeyU');play(.34);assert.equal(state().pool.slot,8);
 again('申猴');assert.equal(c.selected,8);
 key('KeyY');play(.37);assert(!state().pool.live);
 again('歇水');assert(!q.pool.live);
 key('KeyY');play(.36);q=report('再见水');
 press('Aim',true);play(.39);assert(find('stWaterHour').hidden);
 const count=state().shotCount;press('Fire',true);play(.19);press('Fire',false);press('Aim',false);q=play(.16);
 assert.equal(q.shotCount,count+1);assert(story.showingWater);
 assert(!q.pool.fixed);assert.equal(q.p.hp,100);
 assert.equal(slot(),old);
 key('Escape');play(.25);assert.equal(state().mode,'pause');
 story.actions.quit();play(.1);assert(!story.showingWater);
 story.actions.goOutside('again');play(.3);assert(!story.showingWater&&!state().pool);
 console.log('PASS 海晏堂 十二尊和齐喷 × 两种视角，续档、开枪、再闯宫门',pad?'触屏':'键鼠',dt);
}
