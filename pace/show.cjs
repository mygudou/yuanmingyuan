'use strict';
// Real foot contacts from the rescue campaign, including the first
// horse detour and the return trip. No setter for position or puppet time.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function pace(){
 const {play,bridle}=vm.runInNewContext(['bridle','shadowplay'].map(s=>fs.readFileSync(__dirname+'/../campaign/'+s+'.js','utf8')).join('\n')+
   '\n;({play:GardenShadowPlay,bridle:GardenBridle})');
 const watch={near:true,watching:true},delta=[];
 for(const dt of [1/120,1/60,.04,.066,.077]){
   for(const route of ['skiff','fly','ride']){
     const show=play.scene();
     let landed=0,done=0,previous=0;
     const advance=(t,more={})=>{
       for(let j=0;j*dt<t;j++){
         const q=show.tick(dt,{...watch,...more});
         if(q.done){done++;assert.equal(q.done,route)}
         if(q.land)landed++;
         const pos=show.pose(j*dt);
         assert(Object.values(pos).every(Number.isFinite));
         assert(pos.x+1e-6>=previous&&pos.x<701);
         previous=pos.x
       }
     };
     advance(1);
     for(let j=0;j<17;j++)advance(dt,{step:true,watching:false});
     advance(1);
     advance(dt,{shot:true,jump:true,step:true});advance(.84,{step:true});
     assert.equal(show.status().beats,0);
     advance(.62);advance(.35);
     advance(dt,{step:true});advance(.45);advance(dt,{step:true});advance(14);
     assert.equal(show.status().beats,2);assert.equal(show.stage,'bank');
     if(route==='skiff')for(let j=0;j<3;j++){advance(dt,{step:true});advance(.19)}
     else advance(dt,{jump:route==='fly',hoof:route==='ride',step:true});
     advance(7,{watching:false});assert.equal(done,0);
     assert.equal(landed,1);assert.equal(show.stage,'greet');
     advance(12);assert.equal(done,1);
     assert.equal(show.stage,'done');show.begin();assert.equal(show.stage,'bank')
   }
   const relax=(learned,speed=0,braced=false,air=false)=>{
     const h=bridle.create({tired:.4,panic:.91,trust:.16,injury:0,memories:0});
     for(let j=0;j*dt<1;j++)h.tick(dt,{ride:true,speed,braced,air,theatre:learned});
     return h.snapshot().panic
   };
   const bonus=relax(false)-relax(true);
   assert(bonus>=.095&&bonus<.107);delta.push(+bonus.toFixed(3));
   assert.equal(relax(false,6),relax(true,6));assert.equal(relax(false,1,true,true),relax(true,1,true,true));
   assert(relax(false,6,true)>relax(true,6,true))
 }
 console.log('灯影戏 · 五种帧率，等人、枪惊、收杆、三种过河，停骑一秒额外安定',delta);
}
module.exports=function show(engine,api){
 pace();
 const {story}=engine,tag=process.env.TOUCH?'触屏':'键鼠';
 const {start,play,press,tap,walk,step,look,state,reset,pad,select}=require('./roam.cjs').pilot(engine,api);
 const saved=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
 const move=go=>{if(pad)pad.steer(0,go?-1:0);else{press('KeyW',go);press('ShiftLeft',go)}};
 const cut=n=>Math.min(135,Math.max(-135,n));
 const face=()=>{
    for(let i=0;i<10;i++){
      const q=state(),d=Math.atan2(655.12-q.p.x,q.p.z-1218.24)-q.yaw;
      const v=Math.atan2(Math.sin(d),Math.cos(d));
      if(Math.abs(v)<.003)break;
      look(cut(v/.00255),0);step()
    }
    play(.37)
 };
 const find=()=>story.actions.chartSites().find(s=>s.aliases?.includes('关九'));
 function arrive(){
   const place=find();assert(place);
   select(place.px,place.py,place.name);
   walk(q=>!q.chart,50);
   face();assert(state().stagePlay.watching,JSON.stringify(state().stagePlay));
 }
 function finish(code){
   if(state().stagePlay.stage==='bank'){
     move(true);play(3,s=>s.stagePlay.stage!=='bank'||s.stagePlay.gap<1.9);move(false)
   }
   const q=play(16,s=>s.stagePlay.cue===3);
   assert.equal(q.stagePlay.stage,'done',JSON.stringify(q.stagePlay));
   assert.equal(q.stagePlay.cue,3);
   assert.equal(q.theatre,code);assert.equal(saved().pack.theatre,code);
   assert.equal(q.kills,0);assert.equal(q.p.hp,100);
   console.log('纸马',tag,code,q.stagePlay.beats,'拍，距幕',+q.stagePlay.gap.toFixed(1),'米')
 }
 start();const first=saved();arrive();const at=play(12);
 assert.equal(at.stagePlay.stage,'bank');assert(at.stagePlay.beats>0);
 assert.deepEqual(saved(),first);tap('Space');
 finish('fly');
 assert.deepEqual(saved(),{...first,pack:{...first.pack,theatre:'fly'}});
 tap('Escape');story.actions.quit();story.actions.continue();story.actions.next();
 const from=play(1);assert.equal(from.theatre,'fly');assert.equal(from.id,0);assert(!from.ride);
 assert.equal(from.stock,10);
 console.log('纸马',tag,'续玩只留手记，路标和枪弹不变');
 start();const before=saved();face();move(true);
 play(12,q=>q.stagePlay.gap<3.63);move(false);finish('skiff');
 assert.deepEqual(saved(),{...before,pack:{...before.pack,theatre:'skiff'}});
 assert(state().stagePlay.gift&&!state().stagePlay.silk);
 tap('KeyU');play(.42);
 assert(state().stagePlay.silk&&!state().stagePlay.gift);assert.equal(state().theatre,'skiff/silk');
 assert.deepEqual(saved(),{...before,pack:{...before.pack,theatre:'skiff/silk'}});
 const flower=()=>engine.scene.getObjectByName('蓝布 · 蒙眼').parent.getObjectByName('关九的五瓣绒花');
 assert(flower().visible);tap('KeyU');play(.32);assert.equal(state().theatre,'skiff/silk');
 // A proper return on the real horse. Preserve the method recorded on foot.
 reset();tap('KeyX');play(.51);assert.equal(state().fork?.id,4);
 walk(s=>s.tied,48);tap('KeyX');play(1.15);
 const site=find();select(site.px,site.py,site.name);
 tap('KeyX');play(2.6);assert(state().ride);
 const saddle=saved();
 walk(q=>!q.chart,57);face();finish('skiff/ride/silk');
 assert.deepEqual(saved(),{...saddle,pack:{...saddle.pack,theatre:'skiff/ride/silk'}});
 assert(state().ride&&state().horse.owned);assert.equal(state().id,5);
 assert.equal(state().shotCount,0);assert.equal(state().stock,10);
 assert(flower().visible);
 console.log('纸马',tag,'骑回宫门，保留第一次的船和真正的枣红，绒花只有一朵');
 reset();start();assert(!state().stagePlay.silk&&!flower().visible);
 console.log('纸马',tag,'另开一局，绒花未留在马身上')
};
