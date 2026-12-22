'use strict';
// Trace the shooting line through actual visible geometry, including the
// passenger's clothes. Test the same point on screen as the bore in play.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {capture}=require('./lens.cjs');
function watch({scene,cam,Raycaster}){
 const horse=scene.getObjectByName('园中坐骑'),king=scene.getObjectByName('咸丰 · 明黄龙袍');
 assert.ok(horse&&king);
 const ray=new Raycaster(),hits=[];
 function check(actor){
   if(!actor.visible||!actor.parent.visible)return false;
   // The skinned horse updates bindMatrixInverse only in updateMatrixWorld,
   // the same path as rendering. Updating just object transforms lags a frame.
   actor.updateWorldMatrix(true,false);actor.updateMatrixWorld(true);
   hits.length=0;
   actor.traverseVisible(o=>{
     if(o.isMesh&&o.material?.visible!==false&&!hits.length)o.raycast(ray,hits)
   });
   return !!hits.length
 }
 return function blocked(){
   ray.setFromCamera({x:0,y:.1},cam);ray.near=cam.near;ray.far=25;
   return check(horse)?'horse':check(king)?'king':''
 }
}
function observe(engine){
 const {story}=engine,blocked=watch(engine),status=story.status;
 const counts={frames:0,foot:0,mounted:0,crouch:0,carrying:0,aim:0,horse:0,king:0,close:0,called:0,whinnies:0};
 const chapters=new Set(),sources=new Set(),examples=[];
 let last=-1,current='',asked=false;
 // Observe the driver the pilot actually uses. Window and touch handlers
 // call the game's internal key handler without going through actions.press.
 const actions=engine.handset||engine.inputDevice||story.actions,press=actions.press;
 actions.press=(key,on)=>{
   if(key==='KeyN'&&on){asked=true;counts.called++}
   // Pointing to the horse during a parley is another deliberate call.
   // Watch the selected option and its acceptance on this same keypress.
   const before=on&&/^Digit[123]$/.test(key)?status():null;
   const result=press(key,on);
   if(before?.plea&&!before.plea.response&&before.watch?.ask&&!before.watch.reply&&
      before.watch.choices?.[Number(key.at(-1))-1]==='指枣红'){
     const after=status();
     if(after.watch?.reply&&after.plea?.response===after.watch.reply&&
        after.sentries.some((e,i)=>e[1]==='horse'&&before.sentries[i]?.[1]!=='horse')){
       asked=true;counts.called++
     }
   }
   return result
 };
 story.status=()=>{
   const s=status();
   if(s.mode!=='play'||s.elapsed===last||s.moment||s.transit||s.boating||s.arrived||
      s.escort.kneeling||['mounting','dismounting'].includes(s.horse.phase))return s;
   last=s.elapsed;
   chapters.add(s.chapter);counts.frames++;
   if(s.ride)counts.mounted++;
   if(s.crouch)counts.crouch++;
   const entry=s.index+'/'+s.leg;
   if(current!==entry){asked=false;current=entry}
   for(const [,why] of s.sentries){
     if(why)sources.add(why);
     if(why==='horse'){
       assert.ok(asked,'非主动马鸣惊动了守兵 '+s.id);
       counts.whinnies++
     }
   }
   if(s.taken&&!s.ride)counts.carrying++;
   if(!s.ride&&s.horse.visible&&s.horse.owned){
     counts.foot++;
     if(s.horse.distance<.62)counts.close++
   }
   if(s.ads>.6){
     counts.aim++;
     const actor=blocked();
     if(actor){
       counts[actor]++;
       if(examples.length<6)examples.push([s.id,actor,s.ride,+s.horse.distance.toFixed(3)])
     }
   }
   return s
 };
 return ()=>{
   const rec={...counts,chapters:chapters.size,heard:[...sources],examples};
   console.log('同伴',JSON.stringify(rec));
   return rec
 }
}
// One imported real gate in each chapter. First point directly at the
// following horse. Do not keep tracking it once it starts giving way.
async function turns(engine,api){
 const {story}=engine,a=story.actions,blocked=watch(engine);
 const {select,op}=require('./migration.cjs').filePicker(story,api);
 const {events}=require('./route.cjs').journey(),tap=k=>{a.press(k,true);a.press(k,false)};
 const dt=Number(process.env.DT||.04),samples=[],folder=process.env.LENS_DIR;
 if(folder)fs.mkdirSync(folder,{recursive:true});
 const horse=engine.scene.getObjectByName('园中坐骑');
 const strips=['缰绳','御马 · 活缰'].map(name=>{
   const part=horse.getObjectByName(name);
   assert.ok(part,name);
   return {part,ref:part.geometry.clone(),seen:0}
 });
 let maxError=0,values=0;
 function checkReins(){
   for(const row of strips){
     const {part,ref}=row;
     if(!part.visible||!horse.visible)continue;
     const {position,normal}=part.geometry.attributes;
     assert.equal(part.geometry.computeVertexNormals.name,'reinNormals');
     ref.attributes.position.array.set(position.array);
     ref.computeVertexNormals();
     for(let i=0;i<normal.array.length;i++)maxError=Math.max(maxError,Math.abs(normal.array[i]-ref.attributes.normal.array[i]));
     values+=normal.array.length;row.seen++
   }
 }
 const behind=!!process.env.THIRD,stand=!!process.env.STAND,photos=[];
 function advance(){
   story.advance(dt);story.after();return story.status()
 }
 for(const ride of [false,true])for(let arc=0;arc<24;arc++){
   const index=events.findIndex(e=>e.arc===arc&&e.id>=5&&e.id!==111);
   const slot={index,leg:0,found:0,elapsed:180,chapterTime:4,kills:0,saved:0,loot:0,safe:99,marks:0,ride,weapon:ride?'pistol':'rifle',streak:0,completed:false};
   assert.ok(await select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));
   op('ApplySave');a.continue();a.next();
   let s=story.status();
   if(s.transit)tap('Space');
   for(let i=0;i<300&&s.transit;i++)s=advance();
   if(s.ride&&!ride){
     tap('KeyX');
     for(let i=0;i<240&&(s.ride||['mounting','dismounting'].includes(s.horse.phase)||i<4);i++)s=advance()
   }
   assert.equal(s.mode,'play');
   assert.equal(s.ride,ride,'ride '+s.id);
   if(s.fps===behind){tap('KeyV');s=advance()}
   assert.ok(s.fps!==behind&&!s.moment&&!s.boating&&s.horse.owned,'start '+s.id);
   if(!ride&&s.crouch===stand)tap('KeyC');
   for(let t=0;t<.5;t+=dt)s=advance();
   const aim=ride?s.p.dir:Math.atan2(s.horse.x-s.p.x,s.p.z-s.horse.z);
   const pitch=ride?.49:stand?.21:.105;
   for(let k=0;k*dt<.55;k++){
     const d=aim-s.yaw;
     a.look(Math.atan2(Math.sin(d),Math.cos(d))/.00255,(pitch-s.pitch)/.00226);
     s=advance()
   }
   a.press('Aim',true);
   const row={chapter:arc+1,ride,id:s.id,frames:0,horse:0,king:0,last:0,gap:s.horse.distance};
   let prior=s;
   for(let k=0;k<2/dt;k++){
     s=advance();
     assert.equal(s.mode,'play','aim '+s.id);
     assert.ok(!s.sentries.some(r=>r[1]==='horse'),'unexpected neigh');
     const delta=Math.hypot(s.horse.x-prior.horse.x,s.horse.z-prior.horse.z);
     assert.ok(delta<10*dt,'horse jump '+s.id+' '+delta);prior=s;
     if(folder&&[0,5,9,14,15,18,19,23].includes(arc)&&k===Math.round(.9/dt)){
       const label=(ride?'saddle-':'foot-')+(arc+1)+'.png';
       const target=engine.scene.getObjectByName('园中坐骑');
       photos.push(capture(engine.scene,engine.cam,path.join(folder,label),target))
     }
     if(k%5===0)checkReins();
     if(s.ads>.6){
       const who=blocked();row.frames++;
       if(who){row[who]++;row.last=+((k+1)*dt).toFixed(3)}
     }
   }
   a.press('Aim',false);samples.push(row);
   if(arc===23)console.log(ride?'同骑试完':'步行试完',samples.filter(r=>r.ride===ride&&r.horse+r.king).map(r=>[r.chapter,r.horse,r.king,r.last]));
   tap('Escape');a.quit()
 }
 console.log('缰绳法线',strips.map(s=>s.seen),values,'个分量，与通用算法最大误差',maxError);
 assert.ok(maxError<1e-6&&values>40000);
 for(const strip of strips)strip.ref.dispose();
 if(folder)fs.writeFileSync(path.join(folder,'company.json'),JSON.stringify({samples,photos}));
 for(const ride of [false,true]){
   const batch=samples.filter(r=>r.ride===ride);
   const sum=k=>batch.reduce((v,r)=>v+r[k],0);
   console.log(ride?'骑':'步',batch.length,'次',sum('frames'),'帧，马',sum('horse'),'人',sum('king'),'最后遮挡',Math.max(...batch.map(r=>r.last)));
   assert.equal(batch.length,24);
   for(const r of batch){
     assert.ok(r.frames*dt>1.6,'举枪不足 '+r.id);
     assert.equal(r.horse+r.king,0,'瞄线受挡 '+JSON.stringify(r))
   }
 }
}
module.exports={observe,turns};
