'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
  if(process.env.BLUE_JAR)return require('./bridgepot.cjs')(engine,api);
  if(process.env.SHUTTER)return require('./gunport.cjs')(engine,api);
  if(process.env.WALK_IN)return require('./turnback.cjs')(engine,api);
  require('./fall.cjs')(engine.slingTestKit);
  const {story}=engine;
  const {play,press,tap,walk,reset,state,select}=require('./roam.cjs').pilot(engine,api);
  const {events}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
  async function visit(id){
    reset();story.actions.quit();
    const index=events.findIndex(e=>e.id===id),{arc}=events[index];
    const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
    const data={game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot};
    assert.ok(await picker.select(data));picker.op('ApplySave');
    story.actions.continue();story.actions.next();
    let s=play(28,s=>s.mode==='play');assert.equal(s.id,id);
    return s
  }
  const saved=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot.pack;
  const rooms=[[31,'A','G'],[50,'B','B'],[105,'C','J'],[129,'D','H'],[153,'E','K'],
    [158,'F','E'],[203,'G','M'],[244,'H','P'],[61,'J'],[113,'K'],[154,'L']];
  const escort=q=>{if(q.taken&&!q.ride)press('KeyE',!q.ready)};
  let found='',distance=0;
  for(const [id,code,key] of rooms){
    await visit(id);play(2.47);
    const next=play(31,s=>s.plunder?.working&&!s.transit);
    assert.equal(next.plunder?.sheet?.code,code,'陈设 '+id);
    if(next.ride&&id===244&&!process.env.TOUCH){tap('KeyX');play(2.67)}
    if(!state().ride)tap('KeyC');
    play(.5);
    // Approach from the actual mission start, leaving both hands free.
    const site=story.actions.chartSites().find(s=>s.art);
    assert(site,'地名 '+id);
    const route=select(site.px,site.py,site.name);
    assert(route.gap<2.65,site.name+' '+route.gap);
    distance+=walk(q=>{escort(q);return !q.chart},65);
    const feet=state(),last=feet.plunder;
    if(last?.sheet?.landed){
      const distance=Math.hypot(feet.p.x-last.x,feet.p.z-last.z);
      console.log('收步',id,'离落点',distance.toFixed(2),'米');
      assert(distance<2.61,'走到实物附近 '+id)
    }
    const q=play(.65);
    assert.equal(q.mode,'play');assert.equal(q.id,id);assert.equal(q.shotCount,0);
    assert.equal(q.treasure,code,'可拾 '+id);
    assert(q.plunder.sheet.landed&&!q.plunder.sheet.claimed);
    const stock=saved().reserve;
    tap('KeyU');const bag=play(.45);
    assert.equal(bag.kit.album,code);assert.equal(saved().album,code);
    assert(!bag.treasure&&bag.plunder?.sheet?.claimed);
    assert(!story.actions.chartSites().some(s=>s.art),'不再指向空地 '+id);
    assert.equal(saved().reserve,stock);assert.equal(bag.kit.cloth,q.kit.cloth+(key?0:1));
    found+=code;
    const clue=story.actions.chartSites().find(q=>q.kind==='画中景');
    if(!key){assert(!clue);continue}
    assert(clue);
    if(state().crouch&&id!==31)tap('KeyC');play(.27);
    const place=select(clue.px,clue.py,clue.name);
    assert(place.gap<3,clue.name+' '+place.gap);
    // On the shortest route, retrace our steps and finish the chapter.
    // On a late escort, a queued reply must not prevent silent observation.
    if(id!==50&&(id!==203||process.env.TOUCH)&&!process.env.VISIT_ALL)continue;
    distance+=walk(q=>{
      escort(q);
      if(q.taken&&!q.ride&&!q.crouch&&!q.supporting&&q.p.speed<.02)tap('KeyC');
      return !q.chart
    },1060);
    const arrival=play(11);
    assert.equal(arrival.id,id);assert.equal(arrival.mode,'play');assert.equal(arrival.shotCount,0);
    assert(arrival.kit.ink?.includes(key),'对景 '+id+' '+arrival.kit.ink);
    assert.equal(saved().ink,arrival.kit.ink);assert.equal(saved().album,code);
    if(id===50){
      distance+=walk(q=>q.mode!=='play'||q.arrived||q.id!==id||q.ready,130);
      const end=play(5.3);
      assert.equal(end.mode,'cleared');assert.equal(end.shotCount,0);
      assert.equal(saved().album,code);assert.equal(saved().ink,arrival.kit.ink)
    }
  }
  assert.equal(found,'ABCDEFGHJKL');
  console.log(process.env.TOUCH?'触屏':'键鼠',found,'八处收画、三段拾绸，对景与折返，0 次开火，实走',Math.round(distance),'米')
};
