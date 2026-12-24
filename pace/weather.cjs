'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 if(process.env.PALM_RUN)return require('./guardstone.cjs')(engine,api);
 if(process.env.LAMP_RUN)return require('./night.cjs')(engine,api);
 const {story,day,scene}=engine;
 const {pad,play,state,look,step,press,tap,find,reset}=require('./roam.cjs').pilot(engine,api);
 const saved=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo.ramble')||'null');
 const campaign=()=>api.localStorage.getItem('threeGardens.rider.1860.solo');
 const old=campaign();
 function begin(k){reset();story.actions.quit();story.actions.goOutside(k);return play(.48)}
 const canon=v=>JSON.stringify(v);
 function menu(n){
    tap('Escape');play(.19);let q=state();assert.equal(q.mode,'pause');
    const area=find('stPage').children.find(e=>e.id==='stSkies');
    assert(area);
    const keys=area.children.filter(e=>e.dataset.sky!=null);
    assert.equal(keys.length,6);
    const next=keys.find(e=>e.dataset.sky===String(n));
    assert(next&&!next.disabled);assert.equal(keys.filter(k=>k.disabled).length,1);
    return next
 }
 const unit=()=>story.encounter().soldiers.map(e=>[e.id,e.x,e.z,e.shot,e.aiming,e.inquiry?.kind,e.warning,e.checking,e.hp]);
 const bag=q=>canon([q.kit,q.elapsed,q.ammo,q.stock,q.weapon,q.shotCount,q.pool?.slot,q.pool?.fixed,q.p.x,q.p.z,q.p.hp,unit()]);
 function choose(n){
    const b=menu(n);
    assert(!story.actions.waitSky(8));assert(!story.actions.waitSky(String(n)));
    const before=bag(state());
    b.click();
    let q=state();assert.equal(q.mode,'play');assert.equal(day.id,n);
    assert.equal(bag(q),before);
    console.log('随身',day.id,day.label,scene.fog.color.getHex(),q.p.x,q.p.z,q.ride,q.elapsed,q.daylight,q.stock,unit().length);
    assert.equal(q.daylight.sky,n);
    assert(!story.actions.waitSky(n===1?0:1));
    assert.equal(campaign(),old);
    return play(.24)
 }
 let q=begin('lake');assert.equal(q.pier,'南岸灯渡');
 const sailing=()=>state().sailing;
 for(const there of [true,false]){
   q=choose(there?5:4);
   assert(!scene.userData.frozen);
   assert.equal(q.pier,there?'南岸灯渡':'蓬岛南阶');
   tap('KeyU');play(2);assert(sailing().active);
   tap('KeyE');play(4);assert(sailing().lit);
   console.log('水上',pad?'触屏':'键鼠',day.label,sailing().lit);
   if(!there){q=choose(5);assert(sailing().lit&&sailing().active)}
   play(56,q=>!q.sailing.lit);
   const deck=scene.getObjectByName('福海 · 灯船');
   assert(deck&&deck.visible&&deck.userData.noSnow);
   tap('KeyU');q=play(2);
   console.log('靠岸',day.label,q.pier,q.sailing.away,q.p.x,q.p.z);
   assert.equal(q.sailing.away,there);
   assert.equal(q.pier,there?'蓬岛南阶':'南岸灯渡');
   assert.equal(q.shotCount,0);assert.equal(campaign(),old);
   q=begin();assert.equal(q.sailing.away,there);
   assert.equal(q.daylight.sky,5);assert(!scene.userData.frozen)
 }
 console.log('PASS 两岸行船');
 q=begin('clock');q=choose(1);assert.equal(day.id,1);assert.equal(q.pool.id,6);
 tap('KeyU');q=play(.37);assert(q.pool.fixed);
 const seen={};
 for(const n of [2,3,0,4,5,1,5,4,1,0,2,4]){
   q=choose(n);
   assert(q.pool.fixed&&q.pool.slot===6&&story.showingWater);
   assert.equal(saved().sky??1,n);
   const hue=scene.fog.color.getHex();
   if(seen[n]!=null)assert.equal(hue,seen[n]);else seen[n]=hue
 }
 assert(Object.values(seen).length===6);
 tap('Escape');play(.15);q=begin();assert.equal(q.daylight.sky,4);assert.equal(day.id,4);
 q=begin('gate');assert.equal(day.id,4);assert.equal(unit().length,3);
 function face(target){
   for(let i=0;i<36;i++){
     const q=state(),delta=target-q.yaw,angle=Math.atan2(Math.sin(delta),Math.cos(delta));
     if(Math.abs(angle)<.014)break;
     look(Math.max(-93,Math.min(93,angle/.00255)),0);step()
   }
   return play(.26)
 }
 const front=q.yaw,back=Math.atan2(q.horse.x-q.p.x,q.p.z-q.horse.z);
 console.log('枣红在身旁',back,q.horse.canMount,q.horse.opportunity,find('stPrompt').textContent);
 assert(q.horse.canMount&&!q.horse.opportunity);
 assert(!find('stPrompt').textContent.includes('摸摸'));
 q=face(back);assert.equal(q.horse.opportunity,'neck');
 console.log('回头',q.yaw,q.horse.opportunity,find('stPrompt').textContent);
 press('KeyE',true);q=play(.49);press('KeyE',false);
 assert(q.horse.stroke>0&&q.horse.care==='neck');play(.25);
 q=face(front);
 assert(!q.horse.care&&!q.horse.opportunity&&q.horse.canMount);
 assert(!find('stPrompt').textContent.includes('摸摸'));
 press('Fire',true);q=play(.13);press('Fire',false);q=play(.42);
 assert.equal(q.shotCount,1);
 for(const n of [0,4,2,3,1])q=choose(n);
 assert.equal(q.shotCount,1);
 q=begin('again');assert(!q.daylight&&!story.actions.waitSky(4));assert.equal(day.id,1);
 tap('Escape');play(.17);assert(!find('stPage').children.some(e=>e.id==='stSkies'));assert(!story.actions.waitSky(0));
 story.actions.quit();assert.equal(day.id,0);assert.equal(campaign(),old);
 console.log('PASS 散骑天色',pad?'竖屏':'键鼠',JSON.stringify(seen),'水上来回、12 次水法、5 次宫门，开枪与续档通过')
}
