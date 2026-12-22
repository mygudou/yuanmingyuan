'use strict';
// In the normal routes the player lowers the gun, listens or moves on.
// Here we deliberately fire after recognising someone. The startled
// traveller must be remembered and must never enter the death register.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
// Sample the posed mesh, including hats, hands and boot tips. A free
// centre line alone does not tell us which side of the door the head is on.
function checkResting(root,nav,id){
 assert(root?.visible,'缺少倒地守卫 '+id);
 root.updateWorldMatrix(true,true);
 root.updateMatrixWorld(true);
 const men=root.children.filter(e=>e.isGroup);
 assert.equal(men.length,2);
 const pt=root.position.clone();
 for(const man of men){
   let seen=0,low=Infinity,high=-Infinity;
   man.traverseVisible(g=>{
     if(!g.isMesh)return;
     if(g.isSkinnedMesh)g.skeleton.update();
     for(let i=0;i<g.geometry.attributes.position.count;i+=3){
       g.getVertexPosition(i,pt).applyMatrix4(g.matrixWorld);
       const {x,y,z}=pt,h=nav.floor(x,z,y);
       assert(nav.clear(x,z,h,.005),'穿墙 '+id+' '+man.name);
       low=Math.min(low,y-h);high=Math.max(high,y-h);seen++
     }
   });
   assert(seen&&low>-.06&&low<.04&&high<.59,'身子与地面错位 '+id+' '+[low,high]);
 }
}
// A real posed garment, both boots and the cap. Feet may leave the
// ground mid-stride. Measure settled poses after the input has stopped.
function extent(actor,nav){
 const pt=actor.position.clone();
 actor.updateWorldMatrix(true,false);actor.updateMatrixWorld(true);
 let n=0,lo=Infinity,hi=-Infinity;
 actor.traverseVisible(o=>{
   if(!o.isMesh||o.material?.visible===false)return;
   if(o.isSkinnedMesh)o.skeleton.update();
   for(let i=0;i<o.geometry.attributes.position.count;i+=5){
     o.getVertexPosition(i,pt).applyMatrix4(o.matrixWorld);
     const h=pt.y-nav.floor(pt.x,pt.z,actor.position.y);
     lo=Math.min(lo,h);hi=Math.max(hi,h);n++
   }
 });
 return [n,+lo.toFixed(3),+hi.toFixed(3)]
}
function groundPosture(scene,nav,story,id){
 const a=story.actions,tap=k=>{a.press(k,true);a.press(k,false)};
 const step=(n=1)=>{for(let i=0;i<n;i++)story.advance(.04);return story.status()};
 const foot=scene.getObjectByName('顺子 · 步行'),king=scene.getObjectByName('咸丰 · 明黄龙袍');
 step(5);
 if(story.status().ride){tap('KeyX');step(70)}
 if(!foot.visible){tap('KeyV');step(2)}
 const pair=story.status().taken;
 const bodies=pair?[foot,king]:[foot];
 if(!story.status().crouch)tap('KeyC');
 assert(step(12).crouch,'不能蹲下 '+[id,story.status().mode,story.status().ride,story.status().transit]);
 function inspect(low,high){
   for(const actor of bodies){
     const [n,base,top]=extent(actor,nav);
     assert(n&&base>-.058&&base<.06&&top>low&&top<high,'站姿或落地 '+[id,actor.name,n,base,top])
   }
 }
 inspect(1.03,1.52);
 // Exercise an actual approach on foot with and without the passenger.
 // Other checks cover the poses of the two guards at all six stops.
 if(id!==0&&id!==214)return;
 const place=scene.getObjectByName('弃刀的守门人').position;
 if(pair){tap('KeyC');a.press('KeyE',true)}
 a.press('KeyW',true);a.press('ShiftLeft',true);
 for(let i=0;i<1400;i++){
   const s=story.status();
   const d=Math.hypot(place.x-s.p.x,place.z-s.p.z);
   if(d<2.12)break;
   const [x,z]=d<5?[place.x,place.z]:s.route[0];
   const turn=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw;
   a.look(Math.atan2(Math.sin(turn),Math.cos(turn))/.00255,0);
   story.advance(.04)
 }
 for(const code of ['KeyE','KeyW','ShiftLeft'])a.press(code,false);
 step(9);a.press('KeyH',true);
 assert.equal(step(18).concealed,'fallen');
 inspect(.28,.58);
 a.press('KeyH',false);
 assert(!step(13).concealed);
}
module.exports=async function check(world,api){
 const {story}=world,a=story.actions,dt=Number(process.env.DT||.04);
 const {events}=require('./route.cjs').journey();
 const sites=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/encounters.js','utf8')+'\nGardenEncounters.ids');
 const {select,op}=require('./migration.cjs').filePicker(story,api);
 const button=(el,name)=>el.tagName==='BUTTON'&&el.textContent===name?el:el.children.map(b=>button(b,name)).find(Boolean);
 const get=k=>api.document.getElementById('st'+k);
 if(process.env.LENS_DIR)require('./lens.cjs').monitor(world,process.env.LENS_DIR);
 for(const [i,id] of sites.entries()){
   const index=events.findIndex(e=>e.id===id),arc=events[index].arc;
   const slot={index,leg:0,found:0,elapsed:180,chapterTime:4,kills:0,saved:0,loot:0,safe:99,marks:0,ride:!!process.env.SADDLE&&id!==107,weapon:'rifle',streak:0,completed:false};
   assert.ok(await select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));
   op('ApplySave');a.continue();a.next();
   let took=0,s,held=0;
   for(let n=0;n*dt<100;n++){
     s=story.status();assert.equal(s.mode,'play');assert.equal(s.id,id);
     if(!s.transit){
       const q=s.stranger;assert.ok(q,'missing '+id);
       if(q.away&&q.mode==='fled'){if(++took>4)break}
       const d=Math.hypot(q.x-s.p.x,q.z-s.p.z),ready=q.visible&&q.seen&&d<13;
       const [x,z]=ready?[q.x,q.z]:s.route[0],angle=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw;
       const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
       const pitch=ready?Math.atan2(s.p.y+(s.ride?2.32:1.57)-world.nav.floor(x,z)-q.height,d):.101;
       a.look(turn/(.00255*(1-s.ads*.63)),(pitch-s.pitch)/(.00226*(1-s.ads*.63)));
       if(ready)held+=dt;
       // Lend a hand at an occupied threshold before raising the gun.
       const help=s.pathStart?.near&&!s.pathStart.move;
       a.press('KeyU',!!help);
       a.press('KeyW',!help&&!held&&Math.abs(turn)<.44);a.press('Aim',!!held);
       a.press('Fire',held>1.1&&q.mode==='fear'&&s.ammo===1);
       if(s.ride&&s.shotCount)a.press('KeyL',true)
     }
     story.advance(dt)
   }
   assert.ok(took>4,'没有惊动 '+id+' '+JSON.stringify(s.stranger));
   assert.deepEqual([s.kit.roadBook[i],s.shotCount,s.ammo,s.kills,s.kit.fallen.length],['s',1,0,0,0]);
   for(const code of ['KeyL','Fire','Aim','KeyW','KeyU'])a.press(code,false);
   a.press('Escape',true);a.press('Escape',false);assert.equal(story.mode,'pause');
   get('Tabs').children.find(b=>b.dataset.leaf==='history').click();
   button(get('Page'),'擦肩的人').click();
   const rows=get('Page').children.filter(e=>e.className==='passer record');
   assert.equal(rows.length,1);assert.equal(rows[0].dataset.id,String(id));
   assert.equal(rows[0].dataset.meeting,'s');assert.ok(rows[0].children[1].textContent.length>8);
   a.quit();
   console.log(id,s.task,s.ride?'马上':'步行','举枪后开火，路遇一行，亡者零行')
 }
 // Controls can reach a checkpoint even when a prop failed to find a
 // footing. Exercise placement through the original save loader as well.
 // One cloth must still be there for the bell after an interrupted
 // dressing and a second complete attempt. Check the real armature too.
 {
   const pack=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/checkpoints.js','utf8')+'\ngardenRecord()');
   Object.assign(pack,{hp:1,cloth:2,supplied:6,smokeWait:17});
   const index=events.findIndex(t=>t.id===75);
   const slot={index,leg:0,found:0,elapsed:180,chapterTime:4,kills:0,saved:0,loot:0,safe:99,marks:0,ride:false,weapon:'pistol',streak:0,completed:false,pack};
   assert.ok(await select({game:'圆明三园·最后一骑',version:6,chapter:7,best:23,slot}));
   op('ApplySave');a.continue();a.next();
   const tick=n=>{while(n-->0)story.advance(.04);return story.status()};
   const tap=k=>{a.press(k,true);a.press(k,false)};
   for(let i=0;i<215&&(i<16||story.status().transit);i++)tick(1);
   tick(9);
   const body=world.scene.getObjectByName('顺子 · 步行'),gun=world.scene.getObjectByName('小太监 · 火器');
   if(!body.visible){tap('KeyV');tick(3)}
   function check(hp,cloth,wrapped,armed){
     const s=story.status();
     assert.deepEqual([s.kit.hp,s.kit.cloth,!!s.bandage],[hp,cloth,wrapped]);
     assert.equal(!!body.getObjectByName('顺子 · 缠在袖口的布条')?.visible,wrapped);
     assert.equal(gun.visible,armed)
   }
   check(1,2,false,true);
   assert(story.status().canBind,JSON.stringify([story.mode,story.status().id,story.status().ready,story.status().transit,story.status().latched,story.status().p]));
   a.press('KeyE',true);tick(42);check(1,2,true,false);
   a.press('KeyE',false);tick(8);check(1,2,false,true);
   tap('KeyC');tick(11);a.press('KeyE',true);tick(43);check(1,2,true,false);
   tick(42);a.press('KeyE',false);tick(5);check(100,1,false,false);
   tap('KeyC');tick(16);check(100,1,false,true);
   tap('Escape');a.quit();
   console.log('裹伤站姿中断、蹲姿扎紧后起身，布条、火器和余布通过')
 }
 // The clean strip comes from the chest once, regardless of how it is
 // used. Check the next real portable checkpoint as well as the live HUD.
 for(const [id,ride,dress] of [[133,true,true],[183,false,true],[255,true,false],[255,true,true]]){
   const index=events.findIndex(t=>t.id===id),chapter=events[index].arc;
   const pack=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/checkpoints.js','utf8')+'\ngardenRecord()');
   Object.assign(pack,{hp:21,cloth:0,supplied:chapter});
   const slot={index,leg:0,found:0,elapsed:180,chapterTime:4,kills:0,saved:0,loot:0,safe:99,marks:0,ride,weapon:'pistol',streak:0,completed:false,pack};
   assert.ok(await select({game:'圆明三园·最后一骑',version:6,chapter:chapter+1,best:23,slot}));
   op('ApplySave');a.continue();a.next();
   const tick=n=>{while(n-->0)story.advance(.04);return story.status()};
   const state=()=>[story.status().kit.hp,story.status().kit.cloth,story.status().ride];
   for(let i=0;i<1270;i++){
     const s=story.status();
     if(s.dressingStop)break;
     assert.equal(s.id,id);
     if(!s.transit&&s.route.length){
       const [x,z]=s.route[0],aim=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw,turn=Math.atan2(Math.sin(aim),Math.cos(aim));
       a.look(turn/.00255,0);
       a.press('KeyW',Math.abs(turn)<.47)
     }
     tick(1)
   }
   a.press('KeyW',false);
   assert.ok(tick(34).dressingStop,'未能在药箱旁停步 '+id);
   assert.deepEqual(state(),[21,1,ride]);
   a.press('KeyE',true);
   assert(tick(43).bandage>1.4);
   a.press('KeyE',false);
   assert.equal(tick(37).bandage,0);
   assert.deepEqual(state(),[21,1,ride]);
   const code=dress?'KeyE':'KeyW';
   a.press(code,true);tick(dress?80:27);a.press(code,false);tick(10);
   assert.equal(story.status().index,index+1);
   const result=dress?[100,0,ride]:[21,1,ride];
   assert.deepEqual(state(),result);
   const saved=JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
   assert.equal(saved.index,index+1);
   assert.deepEqual([saved.pack.hp,saved.pack.cloth,saved.ride],result);
   a.press('Escape',true);a.press('Escape',false);a.quit();
   a.continue();a.next();tick(3);
   assert.deepEqual(state(),result);
   a.press('Escape',true);a.press('Escape',false);a.quit()
 }
 console.log('观澜堂、转湘帆、西南湖角取布，停手、骑行、带走、裹好与读档通过');
 const missing=[];
 for(const [group,stops] of [
   ['弃刀的守门人',[0,30,62,89,154,214]],
   ['追马 · 从鱼池到长虹',[43,57,69,80,92,166]],
   ['福海寻驾',[107,130,142,154,167,179]],
   ['同骑突围',[186,189,198,204,210,216,225,228,240,246,254,258,267,273,274]]
 ]){
   for(const id of stops){
     const index=events.findIndex(t=>t.id===id),arc=events[index].arc;
     const slot={index,leg:0,found:0,elapsed:180,chapterTime:4,kills:0,saved:0,loot:0,safe:99,marks:0,ride:arc>=15,weapon:'rifle',streak:0,completed:false};
     assert.ok(await select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));
     op('ApplySave');a.continue();a.next();
     for(let i=0;i<200&&(i===0||story.status().transit);i++)story.advance(dt);
     assert.equal(story.status().id,id);
     const root=world.scene.getObjectByName(group);
     if(group==='弃刀的守门人'){
       checkResting(root,world.nav,id);
       groundPosture(world.scene,world.nav,story,id)
     }
     const visible=root?.visible&&root.children.some(o=>o.visible);
     const need=[198,204].includes(id)?3:[107,210,216].includes(id)?2:1;
     if(!visible||root.children.filter(o=>o.visible).length<need)missing.push(id);
     if(process.env.GROUND)console.log(id,root.visible,root.children.filter(o=>o.visible).map(o=>[o.position.x.toFixed(1),o.position.z.toFixed(1)]).slice(0,4));
     a.press('Escape',true);a.press('Escape',false);a.quit()
   }
 }
 assert.deepEqual(missing,[],'现场道具未能放置 '+missing);
 console.log('27 处实景道具与 6 处倒地守卫的墙体、地面读档检查通过')
}
