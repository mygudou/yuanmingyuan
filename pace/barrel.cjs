'use strict';
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story,cam}=engine;
 const {pad,start,play,look,state,press,tap,find,step,reset,dt}=require('./roam.cjs').pilot(engine,api);
 const scene=()=>story.encounter(),team=()=>scene().soldiers;
 const findGuard=id=>team().find(o=>o.id===id);
 const vector=()=>cam.position.clone();
 const roots=[];
 engine.scene.traverse(o=>{if(/^(英|法)军 · \d+$/.test(o.name))roots.push(o)});
 function barrel(o){
    const guard=roots.find(m=>m.visible&&Math.hypot(m.position.x-o.x,m.position.z-o.z)<.51);
    return guard?.getObjectByName('步枪')
 }
 function tip(o,d=1.29){
    return barrel(o).localToWorld(vector().set(0,0,d))
 }
 function err(o){
    const a=o.clone().project(cam),m=cam.projectionMatrix.elements;
    return [Math.atan(a.x/m[0]),Math.atan((a.y-.1)/m[5])]
 }
 const limit=x=>Math.min(95,Math.max(-95,x)),fmt=n=>+(n||0).toFixed(3);
 const go=on=>{if(pad)pad.steer(0,on?-1:0);else{press('KeyW',on);press('ShiftLeft',on)}};
 function aim(o){
   const a=err(o),s=state();
   const gain=(1-s.ads*(s.fps&&s.weapon==='rifle'?.63:.49))*(s.aimed?.72:1);
   look(limit(a[0]/(.00255*gain)),limit(-a[1]/(.00226*gain)))
 }
 const front=()=>team().filter(o=>o.visible&&o.hp&&o.dist<38);
 const title=pad?'触屏':'键鼠';
 function sceneStart(){
   start();go(true);play(17,s=>s.p.z<=1191);go(false);
   const reloading=()=>front().find(o=>o.reload>6.6);
   play(12,()=>reloading()||state().mode!=='play');
   const id=reloading()?.id;
   assert(Number.isInteger(id),'等首排放完第一枪');
   play(['still','away'].includes(process.env.IRON)?.14:.6);press('Aim',true);
   return id
 }

 function revisit(id){
    const {walk,select}=require('./roam.cjs').pilot(engine,api);
    assert(state().kit.firstLoose);
    if(state().crouch)tap('KeyC');
    tap('KeyX');play(.47);
    walk(s=>s.tied,50);tap('KeyX');play(1.24);
    const site=story.actions.chartSites().find(t=>t.aliases?.includes('冯六'));
    console.log(title,'宫门后',state().id,site?.name,state().keeper?.id);
    assert(site&&state().keeper?.id===id);
    select(site.px,site.py,site.name);
    walk(q=>!q.chart,42);
    play(.6);
    const [x,z]=state().keeper.helper;
    for(let i=0;i<16;i++){
       const q=state(),a=Math.atan2(x-q.p.x,q.p.z-z)-q.yaw;
       look(limit(Math.atan2(Math.sin(a),Math.cos(a))/.00255),0);step()
    }
    play(.53);
    assert(state().keeper.seen&&state().keeper.nearby);
    tap('Escape');assert.equal(story.mode,'pause');
    const recent=story.actions.recentWords().join(' ');
    story.actions.resume();step();
    console.log(title,'见到旧人',recent.slice(-123));
    assert(recent.includes('我打掉了他的枪'));
    tap('KeyU');play(2.63);
    assert.equal(state().watchman,'hands');
    const saved=JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
    assert(saved.pack.firstLoose&&saved.pack.watchman==='hands');
    assert.equal(state().shotCount,1);
    assert.equal(state().kills,0);
    assert.equal(state().stock,14);
    console.log(title,'认出守兵，帮冯六扎紧袖口')
 }
 function withoutShot(){
   const id=sceneStart();
   let offered=false;
   for(let n=0;n<105&&!offered;n++){
      aim(tip(findGuard(id),1.332));step();
      offered=state().mayDisarm&&scene().sight==='barrel'
   }
   assert(offered,'枪管已经举在身外，原有缴械选择仍可用');
   assert.match(find('stPrompt').textContent,/缴械/);
   tap('KeyU');step();press('Aim',false);
   play(2.7,()=>scene().drops.some(o=>o.landed));
   const q=state();
   assert.deepEqual(q.kit.disarmed,[id]);
   assert(!q.kit.firstLoose&&!q.kills&&!q.shotCount);
   assert.equal(scene().drops.length,1);assert(scene().drops[0].landed);
   console.log(title,'同样瞄准长枪，选择让他放下，未开一枪')
 }
 if(process.env.IRON==='word')return withoutShot();
 const id=sceneStart();
 let count=0;
 for(let n=0;n<96;n++){
   const e=findGuard(id);
   const pt=tip(e,1.341);
   aim(pt);step();
   const s=state(),h=scene().sight;
   const a=err(pt);
   count=h==='barrel'?count+1:0;
   if(n%6===0||count===2)console.log(title,'手里',id,n,fmt(e.reload),e.activity,fmt(s.ads),s.target,h,a.map(fmt),fmt(pt.y-e.y),find('stPrompt').textContent);
   if(count>=3)break
 }
 assert(count>=3,'枪口在身外时能连着瞄住');
 if(['still','away'].includes(process.env.IRON)){
   let good=0;
   for(let n=0;n*dt<1.45;n++){
     step();
     const e=findGuard(id);
     const pt=tip(e,1.337),a=err(pt);
     if(scene().sight==='barrel')good++;
     if(n%3===0)console.log(title,'等他',n,e.activity,fmt(e.hesitation),fmt(e.knee),fmt(e.reload),scene().sight,a.map(fmt),fmt(pt.y-e.y))
   }
   assert(good>1.32/dt&&scene().sight==='barrel','读完缴械提示时，枪管仍留在眼前')
 }
 assert(!state().shotCount&&!state().kit.disarmed);
 if(process.env.IRON==='away'){
   for(let n=0;n<4;n++)look(0,-142);
   step();assert.notEqual(scene().sight,'barrel');
   tap('Fire');step();press('Aim',false);play(.19);
   const s=state();
   assert.deepEqual([s.shotCount,s.shotHits,s.kills],[1,0,0]);
   assert(!s.kit.firstLoose&&!s.kit.disarmed&&!scene().drops.length);
   assert.equal(findGuard(id).hp,100);
   console.log(title,'转开瞄准再射，守兵的枪还在手里');
   return
 }
 tap('Fire');step();press('Aim',false);play(.16);
 const q=state(),after=findGuard(id);
 console.log(title,'开火',q.shotCount,q.shotHits,q.kills,q.p.hp,after?.activity,q.kit.disarmed,q.kit.firstLoose,find('stPrompt').textContent);
 assert.deepEqual([q.shotCount,q.shotHits,q.kills],[1,1,0]);
 assert(after.disarmed&&after.leaving&&q.kit.firstLoose);
 assert.deepEqual(q.kit.disarmed,[id]);assert.deepEqual(scene().drops.map(d=>d.id),[id]);
 play(2.6,()=>scene().drops[0]?.landed);
 assert(scene().drops[0]?.landed);
 const point=scene().drops[0];
 for(let n=0;n<23;n++){aim(vector().set(point.x,q.p.y+1.41,point.z));step();if(Math.abs(err(vector().set(point.x,1,point.z))[0])<.044)break}
 go(true);play(3,()=>scene().withinReach===id);go(false);
 assert.equal(scene().withinReach,id);
 tap('Digit1');play(.42);
 const won=state();
 console.log(title,'拾枪',won.kit.improved,won.stock,won.kit.salvaged,won.p.hp,scene().drops);
 assert(won.kit.improved&&won.ammo===1&&won.kit.salvaged>0);
 assert.equal(scene().drops.length,0);
 assert.equal(won.stock,14);
 if(['clapper','undo'].includes(process.env.IRON))
    return require('./firstvisit.cjs')(id,engine,api,{step,press,tap,state,pad,play,look,dt,find});
 if(!pad||process.env.IRON==='meet'){
   if(!won.crouch)tap('KeyC');
   if(!won.smoke)tap('KeyG');
   play(20,s=>s.cleared||s.mode!=='play');
   assert(state().cleared&&state().mode==='play');
   for(let i=0;i<440&&!state().index;i++){
     const s=state(),d=s.speaker||{x:s.route[0][0],z:s.route[0][1]};
     const a=Math.atan2(d.x-s.p.x,s.p.z-d.z)-s.yaw;
     if(!s.ready&&!s.arrived)look(Math.atan2(Math.sin(a),Math.cos(a))/.00255,0);
     press('KeyW',!s.ready&&!s.arrived);
     press('KeyE',s.ready&&!s.arrived);step()
   }
   press('KeyW',false);press('KeyE',false);
   const inventory=s=>[s.index,s.kit.improved,s.ammo,s.stock,s.kit.salvaged,s.shotCount,s.shotHits,s.kills,s.kit.disarmed,s.kit.fallen,s.kit.firstLoose];
   const before=inventory(state());console.log('存档',JSON.stringify(before));assert.equal(state().index,1);
   tap('Escape');story.actions.quit();story.actions.continue();story.actions.next();play(.22);
   assert.deepEqual(inventory(state()),before);
   assert.equal(scene().drops.length,0);
   if(process.env.IRON==='meet')revisit(id)
 }
 console.log(title,'击落长枪、保全守兵、捡一次枪，原有弹药和拾取数一致');
};
