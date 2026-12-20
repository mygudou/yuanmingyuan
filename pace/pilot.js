'use strict';
// Use normal input at game simulation speed, independently of wall-clock time.
// Never write to the position, progress index or saved state.
const nap=ms=>new Promise(r=>setTimeout(r,ms));
const send=obj=>console.log('@@'+JSON.stringify(obj));
for(let i=0;i<1800&&!window.expansion?.story;i++)await nap(100);
const world=window.expansion,story=world.story,act=story.actions,state=()=>story.status();
if(state().mode!=='intro')throw Error('missing intro');
const request=window.requestAnimationFrame.bind(window);
window.requestAnimationFrame=fn=>fn.name==='Xt'?0:request(fn);
await nap(120);
const {dt,mode}=settings;
const explore=mode==='passage',tactics=mode==='tactical'||explore,raw=mode==='assist',ride=['ride','sprint'].includes(mode),fast=mode==='sprint',manual=mode==='manual';
let seed=settings.random;
// Repeatable stream for combat RNG after initialization.
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const press=(code,on)=>act.press(code,!!on),tap=code=>{press(code,true);press(code,false)};
const rounds=(x,dp=2)=>Math.round(x*10**dp)/10**dp;
const result={settings,resumes:[],events:[],deaths:[],returns:[],chapters:[],warnings:[],cinema:[],stats:{}},t0=performance.now();
let ticks=0,playTicks=0,cutTicks=0,previous=-1,lastStep='',lastTask='',lastProgress=0,lowest=100,previousMode='',retries=0;
let blockedAim=0,apart=0,sidestep=1;
let previousAmmo=5,shotTicks=0,contactAge=0,aimAge=0,stalled=0;
let record=null,lastPos=null,valid=false,why='',shotCount=0,lastCount=0,lastHits=0,dry=0,moveAfterMiss=0;
const wall=()=>rounds((performance.now()-t0)*.001);
const snapshot=s=>({index:s.index,leg:s.leg||0,step:s.step,position:s.p,yaw:s.yaw,pitch:s.pitch,alive:s.foes,objects:s.objects,mode:s.mode,
 target:s.target,ready:s.ready,near:s.near,aimed:s.aimed,dist:s.dist,ammo:s.ammo,stock:s.stock,cleared:s.cleared,wave:s.wave,kills:s.kills,elapsed:s.elapsed});
function stop(s,msg){
 result.warnings.push({msg,s:snapshot(s)});why=msg;send({kind:'warn',msg,s:snapshot(s)});
}
function summarize(s){
 return {pass:valid,why,mode:s.mode,chapter:s.chapter+1,index:s.index,leg:s.leg||0,kills:s.kills,elapsed:rounds(s.elapsed),play:rounds(playTicks*dt),cinema:rounds(cutTicks*dt),
   shots:s.shotCount??shotCount,hits:s.shotHits,clean:s.cleanShots,deaths:result.deaths.length,lowHP:lowest,ticks,stops:result.returns.length,events:result.events.length,wall:wall()}
}
function persist(s){result.end=summarize(s);send({kind:'progress',result})}
function update(s,k,dt){
 record[k]=(record[k]||0)+dt;result.stats[k]=(result.stats[k]||0)+dt
}
send({kind:'boot',settings});
act.start();
for(;ticks<1000000;){
 const s=state();
 if(s.mode==='won'){valid=previous===s.last;break}
 if(!Number.isFinite(s.p.x+s.p.y+s.p.z+s.p.hp+s.safe+s.yaw+s.pitch+s.elapsed)){stop(s,'nonfinite');break}
 if(s.mode==='brief'||s.mode==='cleared'){
  if(s.mode==='cleared'){
   const event={chapter:s.chapter+1,elapsed:rounds(s.elapsed),wall:wall(),kills:s.kills,shots:s.shotCount??shotCount};
   result.chapters.push(event);send({kind:'chapter',...event});persist(s)
  }
  act.next();lastStep='';previousMode=s.mode;lastPos=null;continue
 }
 if(s.mode==='lost'){
  const d={index:s.index,leg:s.leg||0,elapsed:rounds(s.elapsed),kills:s.kills};
  result.deaths.push(d);send({kind:'lost',...d});
  if(++retries>4){stop(s,'lost loop');break}
  act.retry();lastStep='';lastTask='';previousMode=s.mode;lastPos=null;continue
 }
 if(s.mode==='coda'){
   if(previousMode!=='coda')result.cinema.push([s.index,playTicks*dt,cutTicks*dt]);
   cutTicks++;previousMode='coda';story.advance(dt);ticks++;
   if(cutTicks*dt>450){stop(s,'cinema');break}
   if(ticks%1024===0)await nap(1);
   continue
 }
 if(s.mode!=='play'){stop(s,'unknown mode');break}
 if(s.index!==previous){
   if(s.index!==previous+1){stop(s,'nonconsecutive');break}
   if(settings.stop!==null&&s.index>=settings.stop){why='subset';break}
   previous=s.index;retries=0;
 }
 const task=s.index+':'+(s.leg||0);
 if((mode==='resume'||tactics)&&task!==lastTask&&(s.leg||lastTask===s.index+':1')){
  tap('Escape');
  if(state().mode!=='pause'){stop(s,'pause not entered');break}
  act.quit();act.continue();act.next();
  const restored=state();
  const before=[s.index,s.leg,s.chapter,s.elapsed,s.kills,s.taken,s.mode,s.task,s.marks,s.advantage,s.benefit].join('/');
  const after=[restored.index,restored.leg,restored.chapter,restored.elapsed,restored.kills,restored.taken,restored.mode,restored.task,restored.marks,restored.advantage,restored.benefit].join('/');
  if(before!==after){send({kind:'resume mismatch',before,after});stop(restored,'resume');break}
  result.resumes.push([s.index,s.leg]);
 }

 if(task!==lastTask){
  record={index:s.index,leg:s.leg||0,chapter:s.chapter+1,location:s.task,order:s.objectiveMode,elapsed:rounds(s.elapsed),gameTime:rounds(playTicks*dt),kills:s.kills,
   shots:s.shotCount??shotCount,hits:s.shotHits,clean:s.cleanShots,foes:s.foes?.length||0,objects:s.objects?.length||0,ride:s.ride};
  result.events.push(record);
  lastTask=task;apart=blockedAim=0;contactAge=aimAge=stalled=0;lastPos=null;
  if(result.events.length%12===1)send({kind:'at',...record,wall:wall()})
 }
 const tag=task+':'+s.step+':'+s.wave;
 if(tag!==lastStep){lastStep=tag;lastProgress=playTicks;stalled=0}
 if(playTicks-lastProgress>=85/dt){
   if(stalled>=1){stop(s,'step timeout');break}
   result.returns.push(snapshot(s));send({kind:'backtrack',s:snapshot(s)});tap('KeyT');stalled++;lastProgress=playTicks
 }
 if((s.ammo===previousAmmo-1)&&previousMode==='play'){shotCount++;shotTicks=0}
 if(s.shotCount>lastCount){
   dry=s.shotHits>lastHits?0:dry+1;
   if(dry>=2&&mode!=='fixed'){moveAfterMiss=1.6;dry=0;record.reposition=(record.reposition||0)+1}
   lastCount=s.shotCount;lastHits=s.shotHits;
 }
 previousAmmo=s.ammo;shotTicks++;lowest=Math.min(lowest,s.p.hp);
 if(lastPos&&!s.boating)update(s,s.ride?'rideMeters':'footMeters',Math.hypot(s.p.x-lastPos[0],s.p.z-lastPos[1]));
 lastPos=s.boating?null:[s.p.x,s.p.z];
 const active=s.foes.filter(f=>f[0]&&f[2]&&f[1]<55.5&&(f[5]||f[1]<23));
 const hard=!manual&&(s.objects||[]).some(o=>o[0]&&o[2]&&o[1]<42);
 const target=(active.length>0||hard)&&!s.arrived&&!s.boating;
 if(mode==='mixed'&&!record.weapon&&!s.boating&&!s.arrived){
   record.weapon=s.index%3?'rifle':'pistol';
   tap(record.weapon==='rifle'?'Digit1':'Digit2')
 }
 contactAge=target?contactAge+dt:0;
 const close=s.melee;
 if(s.near)record.near=true;
 if(s.cleared)record.clear=true;
 if(s.ready)record.ready=true;
 if(s.ready&&!s.arrived&&s.action)record.action=s.action;
 if(s.roadside&&!s.arrived)record.prompted=true;
 if(s.gait>.7)record.canters=true;
 if(s.trial)record.trial=true;
 if(s.benefit)record.benefit=s.benefit;
 if(s.advantage)record.banked=true;
 if(s.arrived)record.arrived=true;
 if(s.objects?.length){
   const intact=s.objects.filter(o=>o[0]).length;
   if((record.intact??1)>intact&&!record.device){
     record.device={distance:rounds(s.objects[0][1]),fromFire:!s.ready&&s.dist>4||shotTicks<4}
   }
   record.intact=intact;
 }
 const grasp=s.foes.some(f=>f[0]&&f[2]&&f[1]<2.8);
 moveAfterMiss=Math.max(0,moveAfterMiss-dt);
 const flight=tactics&&(s.broken||['push','gallop'].includes(s.objectiveMode));
 const quiet=tactics&&s.objectiveMode==='slip'&&s.dist<37&&!s.leg&&!s.cleared&&!s.foes.some(f=>f[0]&&f[5]);
 if(tactics){
   if(s.warning)record.warned=true;
   if(s.warning&&s.p.hp<40&&!s.ride&&!flight&&!quiet&&!s.bash&&!record.smoke){tap('KeyG');record.smoke=true}
   if(s.hot)record.hot=true;
   if(s.flanked)record.flank=true;
   if(s.hold>0)record.hold=rounds(s.hold);
   if(s.signalCut)record.flag=true;
   if(s.unseen)record.unseen=true;
   if(s.broken)record.broken=true;
   if(s.shield>0)record.shield=true;
   if(s.crouch!==undefined&&!s.ride&&!s.boating&&s.crouch!==quiet)tap('KeyC');
   if(flight&&s.ride&&s.warning&&s.shieldRest<=0)tap('KeyC');
   if(flight&&!s.ride&&s.warning&&!record.smoke){tap('KeyG');record.smoke=true}
   if(s.reload>0&&s.reload<1.08&&s.reload>.86&&!s.bash)tap('KeyR');
   if(!flight&&!quiet&&!s.target&&!s.locked&&active.length&&!hard&&!s.bash){
     const closeBy=active.slice().sort((a,b)=>a[1]-b[1])[0];
     const da=Math.atan2(closeBy[3]-s.p.x,s.p.z-closeBy[4])-s.yaw;
     act.look(Math.atan2(Math.sin(da),Math.cos(da))*.37/(.00255*(1-s.ads*.63)),0)
   }
 }
 const engaged=!quiet&&!flight&&target&&(raw||contactAge>.22||close)&&(!moveAfterMiss||close);
 const stopToFire=engaged&&!raw&&!close&&(s.ammo>0||s.stock>0)&&(shotTicks*dt<5||contactAge<5);
 press('KeyQ',!stopToFire);
 press('ShiftLeft',(fast||flight)&&!stopToFire);
 if(ride&&!s.ride&&!s.arrived&&!s.boating&&!record.tried){tap('KeyX');record.tried=true}
 press('KeyF',engaged&&!manual);
 press('Aim',engaged&&!close);
 if(manual){
   // The sight may be clear of a column at the eye but blocked at the
   // muzzle. Take a short step instead of waiting indefinitely for a shot.
   blockedAim=engaged&&!s.target&&!s.reload&&!s.bash&&s.ads>.8&&!apart?blockedAim+dt:0;
   if(blockedAim>1.25){
      apart=.38;sidestep*=-1;blockedAim=0;
      record.sidestep=(record.sidestep||0)+1;
   }
   press('KeyA',apart>0&&sidestep<0);
   press('KeyD',apart>0&&sidestep>0);
   apart=Math.max(0,apart-dt)
 }
 if(manual&&engaged&&active.length){
   const f=active.sort((x,y)=>x[1]-y[1])[0],cam=world.cam;
   // On horseback the eye is above the right shoulder. Aim by what is
   // on screen, not an imaginary ray starting at the horse's centre.
   const height=world.nav.floor(f[3],f[4])+1.23;
   const ndc=cam.position.clone().set(f[3],height,f[4]).project(cam);
   const half=Math.tan(cam.fov*Math.PI/360),turn=Math.atan2(f[3]-s.p.x,s.p.z-f[4])-s.yaw;
   const front=Math.cos(turn)>.35&&Number.isFinite(ndc.x+ndc.y);
   const dx=front?Math.atan(ndc.x*half*cam.aspect):Math.atan2(Math.sin(turn),Math.cos(turn));
   const dy=front?Math.atan(.1*half)-Math.atan(ndc.y*half):0;
   act.look(dx*.42/(.00255*(1-s.ads*.63)),dy*.42/(.00226*(1-s.ads*.63)));
 }
 aimAge=engaged&&(s.target||hard)?aimAge+dt:0;
 press('Fire',engaged&&(s.target||hard)&&(raw||aimAge>.15||close)&&(s.ads>.69||close)&&!s.bash&&!grasp);
 // Follow only the instructions the player receives. Deliberately keep
 // the ordinary route as the control, including encounters the rider misses.
 if(explore){
   const hint=s.roadside||'';
   if(s.boating){
      const text=document.getElementById('stPrompt')?.textContent||'';
      press('KeyA',text.includes('向左'));press('KeyD',text.includes('向右'))
   }else{
      press('KeyA',false);press('KeyD',false)
   }
   if(s.ride&&!s.shieldRest&&/现在 C|伏低护碗！/.test(hint))tap('KeyC');
   if(hint.includes('第九下')&&hint.includes('八')&&!record.blind){tap('KeyG');record.blind=true}
   if(hint.includes('现在跳')&&!s.airborne)tap('Space');
   if(hint.includes('丢旧牌')&&!record.smoke){tap('KeyG');record.smoke=true}
 }
 const interact=s.ready&&!s.arrived&&!['listen','look'].includes(s.action);
 if(interact)record.use=true;
 press('KeyE',interact);
 if(engaged&&(grasp||tactics&&close)&&!s.bash)tap('KeyB');
 if(!s.ammo&&s.stock>0&&!s.reload&&!s.bash)tap('KeyR');
 update(s,s.boating?'rowing':s.arrived?'arrival':s.ready?'interact':engaged?'firefight':s.ride?'riding':'walking',dt);
 if(engaged&&s.p.speed>.08)update(s,'movingFirefight',dt);
 if(s.reload)update(s,'loading',dt);
 const t=s.elapsed;
 world.top.clock.value=ticks*dt;story.advance(dt);ticks++;playTicks++;previousMode=s.mode;
 if(ticks%680===0){
  const drift=state().elapsed;await nap(0);
  if(Math.abs(state().elapsed-drift)>.001){stop(s,'concurrent frame');break}
 }
}
result.end=summarize(state());send({kind:'finish',...result.end});
return result;
