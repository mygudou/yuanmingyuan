'use strict';
// Use normal input at game simulation speed, independently of wall-clock time.
// Never write to the position, progress index or saved state.
const nap=ms=>new Promise(r=>setTimeout(r,ms));
const send=obj=>console.log('@@'+JSON.stringify(obj));
for(let i=0;i<1800&&!window.expansion?.story;i++)await nap(100);
const world=window.expansion,story=world.story,act=world.handset||world.inputDevice||story.actions,state=()=>story.status();
if(state().mode!=='intro')throw Error('missing intro');
const request=window.requestAnimationFrame.bind(window);
window.requestAnimationFrame=fn=>fn.name==='Xt'?0:request(fn);
await nap(120);
const {dt,mode}=settings;
// Count frames before converting to seconds. Rounding 16 ms to 20 ms
// on every update inflates the subtitle time by a quarter.
let thoughtTicks=0;
// Player decisions for the one-off actions. This is also exercised by
// pace/moments.cjs at several frame rates against the same public prompts.
function playMoment(m,mode){
  // The last line can stay over the action after its controls disappear.
  if(m.done||m.phase==='done')return [];
  const {phase:a,part:i,age:t}=m,help=mode==='escort',quiet=mode==='stealth';
  if(m.kind==='musket')return a==='reach'?['KeyE']:[];
  if(m.kind==='teacup')return a==='reach'?['KeyE']:a==='paper'?['KeyD']:[];
  if(m.kind==='draft'){
    if(a==='hull')return ['KeyF'];
    if(a==='people')return [m.select?'Digit2':'Digit1'];
    return a==='bell'?['KeyE']:[]
  }
  if(m.kind==='cane'){
    if(a==='trail')return ['KeyW'];
    if(m.select===m.marks[m.chain])return ['KeyF'];
    return [(m.select+1)%3===m.marks[m.chain]?'KeyD':'KeyA']
  }
  if(m.kind==='lantern'){
    if(a==='under')return ['KeyH'];
    return !(m.seen&1)?['KeyA']:!(m.seen&2)?['KeyD']:['Digit3']
  }
  if(m.kind==='heel'){
    if(a==='nail')return ['KeyF'];
    const [x,z]=m.targets[m.hoof];
    return Math.abs(m.x-x)>.12?[m.x<x?'KeyD':'KeyA']:[m.z<z?'KeyW':'KeyS']
  }
  if(m.kind==='mirror'){
    if(a==='raise')return ['KeyF'];
    if(a==='tilt')return m.reflect<.121?['KeyD']:['KeyE'];
    return ['KeyD']
  }
  if(m.kind==='twelve')return m.count>=8?['KeyC']:['KeyW'];
  if(m.kind==='knock')return a==='cut'?['KeyE']:m.direction<.53?['KeyF','KeyD']:['KeyF'];
  if(m.kind==='reeds'){
    if(a==='knot')return [i===1?'KeyD':'KeyA'];
    return Math.abs(m.light)<.59?['KeyH']:['KeyW']
  }
  if(m.kind==='medicine'){
    if(a==='officer')return ['KeyE'];
    const keys=['KeyW'];
    if(m.z>2.72&&m.z<4.46||m.z>7.38&&m.z<9.01)keys.push('KeyC');
    if(m.lean>.19)keys.push('KeyA');else if(m.lean<-.19)keys.push('KeyD');
    return keys
  }
  if(m.kind==='courser'){
    if(a==='approach')return m.range>1.57?['KeyC','KeyW']:['KeyC'];
    return a==='bit'?['KeyE']:[]
  }
  if(m.kind==='porter'){
    if(a==='shoulderBox')return ['KeyE'];
    if(a!=='file')return ['KeyS'];
    if(m.hint.includes('松开 W'))return [];
    if(m.hint.includes('搭话')&&help)return ['KeyE'];
    if(!m.hint.includes('灯'))return ['KeyW','KeyF'];
    if(m.hint.includes('等灯')&&quiet)return [];
    return ['KeyW',quiet?'KeyF':'KeyA']
  }
  if(m.kind==='murmur'){
    if(a==='hush')return [];
    // Do not read head position or a solution angle. With the sound off,
    // wait for the same delayed, directional subtitle as the player.
    const keys=['KeyF'];
    if(m.hint.includes('往右'))keys.push('KeyD');
    if(m.hint.includes('往左'))keys.push('KeyA');
    return keys
  }
  if(m.kind==='flank'){
    if(a==='blocked')return ['KeyS','KeyD'];
    if(a==='touch')return ['KeyL'];
    return ['KeyL',m.side<0?'KeyA':'KeyD',...(m.duck?['KeyC']:[])]
  }
  if(m.kind==='folio')return a==='fly'?['KeyF']:a==='snatch'?['KeyS','KeyA']:a==='turn'?['KeyL']:[];
  if(m.kind==='hem'){
    if(a==='threads')return ['KeyF'];
    if(a==='relief')return m.changed?['KeyW']:[];
    if(a==='rip')return ['KeyA','KeyD'];
    return ['KeyE']
  }
  if(m.kind==='hoofback'){
    if(a==='pace')return ['KeyW'];
    if(a==='halt')return ['KeyS'];
    if(a==='retreat')return i?[]:['KeyS'];
    if(a==='bank')return ['Digit2'];
    return []
  }
  if(m.kind==='token'){
    if(a==='water')return ['KeyS'];
    if(a==='hesitate')return [];
    if(a==='weigh')return t>.93?[quiet?'KeyD':'KeyA']:[];
    return []
  }
  if(m.kind==='circle')return m.gap?['KeyW']:[];
  if(m.kind==='latch'){
    if(a==='call')return ['KeyN'];
    if(a==='part')return t>3?['KeyX']:[];
    if(a==='bolt'&&t<.69)return [];
    return ['KeyE']
  }
  if(m.kind==='yes'){
    if(a==='chain')return ['KeyW'];
    if(a==='question')return t>.72?[help?'Digit2':quiet?'Digit3':'Digit1']:[];
    return ['KeyD']
  }
  if(m.kind==='unclench'){
    if(a==='rein')return ['KeyL'];
    if(a==='pry')return ['KeyE'];
    if(a==='hundred')return ['KeyC'];
    return []
  }
  if(m.kind==='porcelain'){
    if(a==='ajar')return ['KeyE'];
    if(a==='find'){
      const sign=m.hint;
      if(sign.includes('绕回'))return ['KeyS'];
      if(sign.includes('右边'))return ['KeyD'];
      if(sign.includes('往左'))return ['KeyA'];
      return ['KeyW']
    }
    if(a==='knees')return ['KeyC'];
    if(a==='back')return ['KeyS'];
    if(a==='breathe')return [];
    if(a==='arm')return ['KeyL'];
    if(a==='offer')return help&&t>.75?['KeyZ']:[];
    if(a==='home')return ['KeyE']
  }
  return []
}
// End of player decisions.
const eventKeys=new Set();
function perform(buttons){
 const next=new Set(buttons);
 for(const k of eventKeys)if(!next.has(k)){press(k,false);eventKeys.delete(k)}
 for(const k of next){press(k,true);eventKeys.add(k)}
}
const explore=mode==='passage',tactics=['tactical','stealth','escort'].includes(mode)||explore;
const ride=['ride','sprint'].includes(mode),fast=mode==='sprint',manual=mode==='manual';
const defending=!['stealth','escort'].includes(mode);
let seed=settings.random;
// Repeatable stream for combat RNG after initialization.
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const press=(code,on)=>act.press(code,!!on),tap=code=>{press(code,true);press(code,false)};
const rounds=(x,dp=2)=>Math.round(x*10**dp)/10**dp;
const result={settings,opening:'opening' in state(),grooming:'handling' in (state().horse||{}),looters:'plunder' in state(),strangers:'stranger' in state(),plea:'plea' in state(),bank:'canRest' in state(),resumes:[],events:[],deaths:[],returns:[],chapters:[],warnings:[],cinema:[],stats:{}},t0=performance.now();
let ticks=0,playTicks=0,cutTicks=0,previous=-1,lastStep='',lastTask='',lastProgress=0,lowest=100,previousMode='',retries=0;
let openingKey=false;
let previousAmmo=1,shotTicks=0,stalled=0;
let lastHP=100,lastSafe=100,lastCloth=-1;
const costs=result.costs={wounds:[],dressings:0,passenger:0,hurt:0,noisy:0,close:0,lowSafe:100};
const firedAtGate=new Set(),witnesses=new Set();
let peakMen=0,parley=0,coverTests=new Set();
let record=null,lastPos=null,valid=false,why='',shotCount=0;
const wall=()=>rounds((performance.now()-t0)*.001);
const snapshot=s=>({index:s.index,leg:s.leg||0,step:s.step,position:s.p,yaw:s.yaw,pitch:s.pitch,alive:s.foes,objects:s.objects,mode:s.mode,
 escort:s.escort,moment:s.moment,horse:s.horse,target:s.target,ready:s.ready,near:s.near,aimed:s.aimed,dist:s.dist,ammo:s.ammo,stock:s.stock,cleared:s.cleared,wave:s.wave,kills:s.kills,elapsed:s.elapsed});
function stop(s,msg){
 result.warnings.push({msg,s:snapshot(s)});why=msg;send({kind:'warn',msg,s:snapshot(s)});
}
function balance(s){
 const k=s.kit;
 if(!k)return;
 return k.loadLong+k.loadShort+k.reserve+k.shots
}
function summarize(s){
 return {cloth:s.kit?.cloth,totalRounds:balance(s),refill:s.kit?.refill,salvaged:s.kit?.salvaged,recall:s.kit?.recall,moments:s.kit?.moments,tooth:s.kit?.tooth,royal:s.kit?.royal,safe:s.safe,horse:s.kit?.horse,ears:s.horse?.earCount,appeared:witnesses.size,peakMen,register:s.kit?.fallen?.length,pass:valid,why,mode:s.mode,chapter:s.chapter+1,index:s.index,leg:s.leg||0,kills:s.kills,elapsed:rounds(s.elapsed),play:rounds(playTicks*dt),cinema:rounds(cutTicks*dt),
   shots:s.shotCount??shotCount,hits:s.shotHits,clean:s.cleanShots,deaths:result.deaths.length,lowHP:lowest,ticks,stops:result.returns.length,events:result.events.length,wall:wall()}
}
function persist(s){result.end=summarize(s);send({kind:'progress',result})}
// Time between distinct things a player can act on. A turn, route pin,
 // target label, cough, repeated prompt, oar beat or a quiet spell spent
 // holding a key does not reset this clock. Track consecutive travel even
 // across a silent task change. Round only for output, not on every step.
function makeRoadClock(){
 const chapters=[];
 let row,seen,id='',silent=0,first=null;
 return {chapters,frame(s,kind,dt){
   const travelling=kind==='walking'||kind==='riding'||kind==='rowing';
   if(!travelling&&!['interact','firefight','arrival','ashoreTime','sequence'].includes(kind))return;
   if(!row||row.chapter!==s.chapter+1){
     row={chapter:s.chapter+1,travel:0,max:0,breaks:0,causes:{}};
     chapters.push(row);id='';silent=0;first=null
   }
   const key=s.index+':'+s.leg;
   if(key!==id){id=key;seen=new Set()}
   let reset=false;
   function once(reason,label=reason){
     if(seen.has(label))return;
     seen.add(label);reset=true;
     row.breaks++;row.causes[reason]=(row.causes[reason]||0)+1
   }
   if(!travelling){
     once(kind);
     silent=0;first=null;return
   }
   if(s.pathStart?.move)once('start');
   if(s.trailChoice)once('trial');
   if(s.clue)once('letter');
   if(s.stranger?.seen)once('stranger');
   if(s.plunder?.seen)once('looting');
   if(s.waysideVisit?.invited)once('halt');
   if(s.mayAnswer||s.canRest)once('talk');
   if(s.escort?.faint||s.escort?.kneeling||s.escort?.care)once('passenger');
   if(s.horse?.refusal||s.horse?.opportunity||s.horse?.scared)once('horse');
   if(s.combat||s.warning||s.melee)once('threat','threat'+s.wave);
   if(s.crossing){
     const q=s.crossing;
     if(q.turn)once('volley','volley'+q.guard);
     if(q.rolling)once('tooth');
     if(q.bail)once('bail','bail'+q.emptied)
   }
   if(reset){silent=0;first=null}
   if(!first)first=[s.index,s.leg,s.step];
   row.travel+=dt;silent+=dt;
   if(silent>row.max){row.max=silent;row.from=first;row.to=[s.index,s.leg,s.step]}
 }}
}
// End of road clock.
const gaps=makeRoadClock();
result.gaps=gaps.chapters;
function update(s,k,dt){
 gaps.frame(s,k,dt);
 record[k]=(record[k]||0)+dt;result.stats[k]=(result.stats[k]||0)+dt
}
send({kind:'boot',settings});
if(mode==='assist'||settings.difficulty!=null||settings.noInner||settings.toggle||settings.quietView||settings.low){
 // Use the existing accessibility controls in the temporary profile.
 const box=document.createElement('section');act.options(box);
 const option=rule=>{
   const find=el=>el.dataset.rule===rule?el:Array.from(el.children).map(find).find(Boolean);
   const opt=find(box);if(!opt)throw Error('missing accessibility control '+rule);
   return opt
 };
 if(settings.difficulty!=null){
   const level=option('difficulty');
   for(let clicks=(settings.difficulty+2)%3;clicks>0;clicks--)level.click();
   if(!level.textContent.includes(['低','标准','险境'][settings.difficulty]))throw Error('difficulty selection failed')
 }
 if(mode==='assist')option('assist').click();
 if(settings.low){
   const quality=option('vis');
   for(let n=0;n<3&&!quality.textContent.includes('低配');n++)quality.click();
   if(!quality.textContent.includes('低配')||world.quality!==0)throw Error('未切换低配')
 }
 if(settings.toggle){
   const toggle=option('toggle');toggle.click();
   if(!toggle.textContent.includes('点按切换'))throw Error('未启用点按切换')
 }
 if(settings.quietView){
   for(const key of ['bob','ring','flash','fx','subtitles','subtitles'])option(key).click();
   const d=document.body.dataset;
   if(d.riderType!=='2'||!d.riderDim||!d.riderSteady)throw Error('舒适选项未生效')
 }
 if(settings.noInner){
   const toggle=option('inner');toggle.click();
   if(!toggle.textContent.includes('关'))throw Error('未关闭心里话')
 }
}
// Count the actual two chapter pages, including the changing folio.
// Keep this separate from the clock. The controller reads in zero time.
// At the last chapter stop at the end card, not after reading its menu.
function reading(s){
 const field=id=>document.getElementById('st'+id);
 const length=node=>Array.from(node.textContent||'').length;
 const row=(result.reading??=[])[s.chapter]??={brief:0,clue:0,sheet:0};
 if(s.mode==='brief')row.brief=length(field('Synopsis'))+length(field('OrderText'));
 else{
   row.clue=length(field('Synopsis'));
   const sheet=field('Folio');
   if(!sheet.hidden)for(const line of sheet.lastChild.children)row.sheet+=length(line.lastChild)
 }
}
// For a separate route check, actually walk to the horse, save, reload,
// and make a decision at the paddock. Timings then start on the west road.
if(world.bridgeStart){
 result.firstRide=world.bridgeStart();
 previous=4; // this departure skips exactly positions 1–4 (including the barn post)
 result.departureElapsed=state().elapsed
}else act.start();
for(;ticks<1000000;){
 const s=state();
 act.context?.(s);
 if(s.mode==='cleared'||s.mode==='won'){
   if(s.sky!==undefined)(result.skies??=[]).push([s.sky,world.day.label]);
   if(s.twilight){
     const {setting,embers,east,fill}=s.twilight;
     const actual=world.top.sky.material.uniforms.riderGlow.value;
     const lit=world.scene.getObjectByName('檐口散光');
     if(!actual.equals(actual.clone().set(setting,embers,east,s.chapter===9?2:1))||fill!==(lit.visible?lit.intensity:0))throw Error('sky light');
     if(s.sky===4&&world.scene.fog.color.getHex()!==s.twilight.fog)throw Error('horizon colour');
     (result.dusk??=[]).push(s.twilight)
   }
   const sheet=document.getElementById('stFolio');
   if(sheet?.dataset?.chapter){
     if(sheet.hidden||+sheet.dataset.chapter!==s.chapter+1)throw Error('missing chapter record');
     (result.folios??=[]).push(+sheet.dataset.lines);
     (result.meetings??=[]).push(sheet.dataset.met)
   }
 }
 if(s.mode==='won'){valid=previous===s.last;break}
 if(!Number.isFinite(s.p.x+s.p.y+s.p.z+s.p.hp+s.safe+s.yaw+s.pitch+s.elapsed)){stop(s,'nonfinite');break}
 if(s.mode==='brief'||s.mode==='cleared'){
  reading(s);
  if(s.mode==='cleared'){
   const event={chapter:s.chapter+1,elapsed:rounds(s.elapsed),wall:wall(),kills:s.kills,shots:s.shotCount??shotCount};
   result.chapters.push(event);send({kind:'chapter',...event});persist(s)
  }
  act.next();lastStep='';previousMode=s.mode;lastPos=null;continue
 }
 if(s.mode==='lost'){
  lowest=Math.min(lowest,s.p.hp);
  const d={index:s.index,leg:s.leg||0,elapsed:rounds(s.elapsed),kills:s.kills,hp:s.p.hp,safe:s.safe};
  if(settings.exposed)d.reason=document.getElementById('stSynopsis').textContent;
  result.deaths.push(d);send({kind:'lost',...d});
  if(++retries>4){stop(s,'lost loop');break}
  firedAtGate.delete(s.index);
  act.retry();lastStep='';lastTask='';previousMode=s.mode;lastPos=null;continue
 }
 if(s.mode==='coda'){
   if(previousMode!=='coda')result.cinema.push([s.index,playTicks*dt,cutTicks*dt]);
   const end=s.epilogue;
   if(end){
     const roll=result.epilogue??={stages:[],captions:[],entries:end.entries,echoes:end.echoes};
     if(!roll.stages.includes(end.stage))roll.stages.push(end.stage);
     if(end.date&&end.stage==='history'&&!roll.captions.includes(end.date))roll.captions.push(end.date)
   }
   cutTicks++;previousMode='coda';story.advance(dt);ticks++;
   if(cutTicks*dt>650){stop(s,'cinema');break}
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
  // Pause, return to the menu and re-enter all happen between two
  // frames here. Lift the input device before leaving the field. The
  // game clears its keys on pause, even if context() hasn't seen it yet.
  act.release?.();
  tap('Escape');
  if(state().mode!=='pause'){stop(s,'pause not entered');break}
  act.quit();act.continue();act.next();
  world.auditReentry?.();
  const restored=state();
  const before=[s.index,s.leg,s.chapter,s.sky,JSON.stringify(s.twilight),s.elapsed,s.kills,s.taken,s.mode,s.task,s.marks,s.advantage,s.benefit,JSON.stringify(s.kit)].join('/');
  const after=[restored.index,restored.leg,restored.chapter,restored.sky,JSON.stringify(restored.twilight),restored.elapsed,restored.kills,restored.taken,restored.mode,restored.task,restored.marks,restored.advantage,restored.benefit,JSON.stringify(restored.kit)].join('/');
  if(before!==after){send({kind:'resume mismatch',before,after});stop(restored,'resume');break}
  result.resumes.push([s.index,s.leg]);
 }

 if(task!==lastTask){
  record={cloth:s.kit?.cloth,totalRounds:balance(s),refill:s.kit?.refill,salvaged:s.kit?.salvaged,index:s.index,leg:s.leg||0,chapter:s.chapter+1,location:s.task,order:s.objectiveMode,elapsed:rounds(s.elapsed),gameTime:rounds(playTicks*dt),kills:s.kills,
   shots:s.shotCount??shotCount,hits:s.shotHits,clean:s.cleanShots,foes:s.foes?.length||0,objects:s.objects?.length||0,ride:s.ride};
  result.events.push(record);
  lastTask=task;stalled=0;lastPos=null;
  if(result.events.length%12===1)send({kind:'at',...record,wall:wall()})
 }
 if(s.kit){
   const hp=s.p.hp,cloth=s.kit.cloth;
   if(hp<lastHP||s.safe<lastSafe){
     costs.wounds.push({chapter:s.chapter+1,index:s.index,task:s.id,location:s.task,hp:rounds(hp),loss:rounds(Math.max(0,lastHP-hp)),rear:rounds(Math.max(0,lastSafe-s.safe)),mounted:s.ride,noise:rounds(s.kit.noise)});
   }
   if(cloth<lastCloth&&hp>lastHP&&lastHP<70)costs.dressings++;
   if(cloth<lastCloth&&s.safe>lastSafe)costs.passenger++;
   if(hp<52)costs.hurt+=dt;
   if(s.hot)costs.noisy+=dt;
   if(s.escort?.faint||s.kit.royal.strength<.16)costs.close+=dt;
   costs.lowSafe=Math.min(costs.lowSafe,s.safe);
   lastHP=hp;lastSafe=s.safe;lastCloth=cloth
 }
 if(s.waysideVisit&&!s.transit){
   const v=s.waysideVisit;
   const g=record.gate??={at:v.at};
   if(v.invited)g.heard=true;
   if(v.available)g.chance=true;
   if(v.released)g.released=v.released;
   if(v.done)g.done=true;
   if(s.timer)g.timer=Math.max(s.timer,g.timer||0)
 }
 if(s.plunder&&!s.transit){
   const {kind,hits,breaks,seen,near,maxGap,told,partner}=s.plunder;
   const q=record.rummage??={kind,hits:0,breaks:0,near:0,maxGap:0,seen:false};
   q.told||=told;q.pair||=partner!==undefined;q.reply||=s.plunder.reply;
   q.hits=Math.max(q.hits,hits);q.breaks=Math.max(q.breaks,breaks);
   q.near=Math.max(q.near,near);q.maxGap=Math.max(q.maxGap,maxGap);q.seen||=seen;
   if(!Number.isFinite(maxGap)||maxGap>.024){stop(s,'looting without contact '+maxGap);break}
 }
 if(s.visibleMen&&!s.transit){
   peakMen=Math.max(peakMen,s.visibleMen.length);
   for(const id of s.visibleMen)if(!witnesses.has(id)){
     witnesses.add(id);(record.appeared??=[]).push(id)
   }
 }
 if(s.transit){
   // Evaluate the initial file before a checkpoint reload can replace it.
   // Use actual distances here. The cached distance starts at 999.
   if(!record.filmed&&s.foes.length){
     const file=s.foes.filter(e=>e[0]>0);
     if(file.some(e=>e[9]!=='posted')){stop(s,'displaced watch at end of cut');break}
     record.landing=file.map(e=>{
       const x=e[3]-s.p.x,z=e[4]-s.p.z;
       return [rounds(Math.hypot(x,z)),rounds(x*Math.sin(s.yaw)-z*Math.cos(s.yaw))]
     })
   }
   if(s.haze)record.haze=(record.haze||0)+1;
   record.filmed=s.transit;record.crossing=(record.crossing||0)+dt;
   if(previousMode!=='journey')result.cinema.push([s.index,playTicks*dt,cutTicks*dt,'journey']);
   previousMode='journey';lastPos=null;story.advance(dt);ticks++;cutTicks++;continue
 }
 if(s.auto&&(s.combat||s.road?.stealth||s.road?.post||s.road?.fire||s.road?.loud)){stop(s,'unsafe rein release');break}
 const tag=task+':'+s.step+':'+s.wave;
 if(tag!==lastStep){lastStep=tag;lastProgress=playTicks;stalled=0}
 if(s.crossing){
   const lm=Math.floor(s.crossing.distance/4);
   if(record.lakeMark!==lm){record.lakeMark=lm;lastProgress=playTicks}
 }
 if(s.moment){
   const progress=[s.moment.phase,s.moment.part,Math.floor(s.moment.progress*4)].join('/');
   if(record.progress!==progress){record.progress=progress;lastProgress=playTicks}
 }
 if(s.moment?.kind!=='bank'&&playTicks-lastProgress>=85/dt){
   if(stalled>=1){stop(s,'step timeout');break}
   result.returns.push(snapshot(s));send({kind:'backtrack',s:snapshot(s)});tap('KeyT');stalled++;lastProgress=playTicks
 }
 if((s.ammo===previousAmmo-1)&&previousMode==='play'){shotCount++;shotTicks=0}
 previousAmmo=s.ammo;shotTicks++;lowest=Math.min(lowest,s.p.hp);
 if(lastPos&&!s.boating)update(s,s.ride?'rideMeters':'footMeters',Math.hypot(s.p.x-lastPos[0],s.p.z-lastPos[1]));
 lastPos=s.boating?null:[s.p.x,s.p.z];
 if(mode==='mixed'&&!record.weapon&&!s.boating&&!s.arrived&&!s.moment){
   record.weapon=s.index%3?'rifle':'pistol';
   tap(record.weapon==='rifle'?'Digit1':'Digit2')
 }
 if(s.squeezed)record.squeeze=true;
 if(s.firstBeat)update(s,'slowShot',dt);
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
 if(s.moment&&'mind' in s.moment){
    const cues=result.thoughts??=[];
    const m=s.moment,block=document.getElementById('stThought');
    if(block.hidden!==!m.mind)throw Error('心里话显示状态不同步');
    if(m.thinking){thoughtTicks=0;cues.push({chapter:m.ch,kind:m.kind,words:m.thinking,seconds:0})}
    if(m.mind){
      const text=document.getElementById('stKind').textContent+'|'+document.getElementById('stMind').textContent;
      if(text!==m.mind||m.silent||settings.noInner||text!==cues.at(-1).words)throw Error('心里话与实际字幕有误');
      cues.at(-1).seconds=rounds(++thoughtTicks*dt,3)
    }
 }
 if(openingKey&&(s.pathStart?.move||!s.pathStart||s.moment)){press('KeyU',false);openingKey=false}
 if(!s.moment&&eventKeys.size)perform(null);
 if(world.inputPad&&!s.moment&&!s.crossing)world.inputPad.lift(s.horse?.opportunity?'Care':'');
 if(s.moment?.kind==='musket'){
   const m=s.moment;
   if(s.shotCount||s.p.speed||s.ride||balance(s)!==record.totalRounds){stop(s,'unexpected action in prologue');break}
   const receipt=record.opening??={phases:[],grasp:0,time:0};
   if(!receipt.phases.includes(m.phase))receipt.phases.push(m.phase);
   receipt.grasp=Math.max(receipt.grasp,m.grasp);receipt.time=rounds(m.time);
   const keys=world.rehearsal?.keys(m,playMoment(m,mode))??playMoment(m,mode);
   if(world.inputPad)world.inputPad.perform(m,keys);else perform(keys);
   update(s,'sequence',dt)
 }else if(s.moment?.kind==='bank'){
   const m=s.moment;
   if(s.ride||s.combat||s.warning||s.ready){stop(s,'unsafe rest');break}
   const still=[s.elapsed,s.kit.noise,s.p.hp,s.safe,s.index,s.shotCount,s.p.x,s.p.z].join('/');
   const b=record.ashore||={start:still};
   if(still!==b.start||s.visibleMen.length)throw Error('岸边没有停住');
   b.time=rounds(m.time);b.watered=!!(s.kit.horse.memories&16);b.cared=!!m.cared;
   if(m.palm===1)b.warmed=true;
   if(m.still)b.still=true;
   if(m.phase==='rise')b.stood=true;
   b.waves=m.laps;
   const watch=settings.bankTime||(world.rehearsal?68:9.1);
   let key=null;
   if(m.phase==='bank'&&m.age>.64)key=!b.stood||m.served?'KeyC':'KeyE';
   if(m.phase==='seated'&&m.sit===1){
     if(!b.stood&&m.age>1.84)key='KeyC';
     else if(b.stood&&!b.warmed&&m.age>1.12&&!m.offer)key='KeyE';
     else if(!b.recalled&&m.age>watch)key='KeyF';
     else if(b.recalled&&m.age>1.76)key=m.offer?'KeyE':m.palm===0?'KeyX':null
   }
   if(m.phase==='lake'&&m.age>3.8)key='KeyF';
   if(m.phase==='lake')b.recalled=true;
   if(world.inputPad)world.inputPad.perform(m,key?[key]:[]);else perform(key?[key]:[]);
   update(s,'ashoreTime',dt)
 }else if(s.moment){
   const m=s.moment;
   if(m.kind==='porter')record.porter={vouched:m.vouched,friend:m.friend,stopped:m.stopped,bumps:m.failures};
   record.moment=m.kind;record.moments=m.stages;record.inputTime=m.acted;
   const chosen=playMoment(m,mode);
   const keys=world.rehearsal?.keys(m,chosen)??chosen;
   if(world.inputPad)world.inputPad.perform(m,keys);else perform(keys);
   update(s,'sequence',dt);
   if(m.ch===15)update(s,'reunion',dt);
   if(m.silent){
     if(m.line||m.hint||m.keys.length){stop(s,'writing in silence');break}
     if(!record.sceneRender){story.after();record.sceneRender=true}
     update(s,'noWords',dt)
   }
 }else if(s.crossing){
   const q=s.crossing;
   const bail=!!(q.water>.50||q.bail>0)&&!q.turn;
   const pick=mode!=='tactical'&&!q.turn&&q.rolling&&q.age>1.7&&!bail;
   const chosen={bail,pick,row:!pick&&!bail&&(q.beat<1.08||q.beat>1.75),side:q.clear?0:-Math.sign(q.turn)};
   const paddle=world.rehearsal?.row(q,chosen)??chosen;
   if(world.inputPad)world.inputPad.row(paddle);
   else{
     press('KeyQ',false);press('KeyE',paddle.bail);press('KeyF',paddle.pick);press('ShiftLeft',false);
     press('KeyA',paddle.side<0);press('KeyD',paddle.side>0);
     press('KeyW',paddle.row);
   }
   record.lake={strokes:q.strokes,clean:q.clean,evaded:q.evaded,emptied:q.emptied,tooth:q.tooth,ghosts:q.missing};
   update(s,'rowing',dt)
 }else if(s.pathStart&&!s.pathStart.move){
   const r=s.pathStart,n=s.chapter+1;
   const [x,z]=s.route[0],theta=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw;
   const angle=Math.atan2(Math.sin(theta),Math.cos(theta));
   act.look(angle/(.00255*(1-s.ads*.63)),(.11-s.pitch)/(.00226*(1-s.ads*.63)));
   // Arriving from the stable and entering via chapter select need not
   // give us the same mount. The bell cannot be worked from the saddle.
   const getOff=n===7&&s.ride;
   const changing=['mounting','dismounting'].includes(s.horse.phase);
   if(getOff&&r.near&&!changing){tap('KeyX');record.atRope=true}
   const duck=n===16||n===7&&!s.kit.cloth;
   if(duck&&r.near&&!getOff&&!changing&&(!s.ride?!s.crouch:!s.shieldRest))tap('KeyC');
   const reply=r.near&&!getOff&&!changing&&!duck&&(n!==22||!r.lit);
   press('KeyU',reply);openingKey=reply;
   const walk=!changing&&(!r.near||!getOff&&(n===13||duck&&(s.ride||r.high)));
   press('KeyW',walk&&Math.abs(angle)<.46);
   press('ShiftLeft',false);
   update(s,walk?s.ride?'riding':'walking':'interact',dt)
 }else{
   const armed=s.foes.filter(f=>f[0]&&f[2]&&f[1]<29).sort((a,b)=>a[1]-b[1]);
   const atRisk=s.foes.some(f=>f[0]&&f[1]<60);
   const encounter=atRisk&&!s.arrived&&!s.cleared&&!s.boating;
   const hiding=!settings.exposed&&encounter&&!s.ride;
   const care=!settings.exposed&&s.canBind&&s.p.hp<=51&&!s.warning&&!encounter;
   const contender=armed[0];
   const fight=defending&&encounter&&s.ammo&&!s.reload&&!s.leg&&!s.ride&&contender&&
     ['hunt','hold'].includes(s.objectiveMode)&&!firedAtGate.has(s.index)&&!s.melee&&s.dist>6;
   const firing=fight&&s.target&&s.ads>.75;
   if(firing)firedAtGate.add(s.index);
   if(fight){
     const f=contender,cam=world.cam;
     const h=world.nav.floor(f[3],f[4])+1.23;
     const ndc=cam.position.clone().set(f[3],h,f[4]).project(cam);
     const half=Math.tan(cam.fov*Math.PI/360),turn=Math.atan2(f[3]-s.p.x,s.p.z-f[4])-s.yaw;
     const front=Math.cos(turn)>.35&&Number.isFinite(ndc.x+ndc.y);
     const dx=front?Math.atan(ndc.x*half*cam.aspect):Math.atan2(Math.sin(turn),Math.cos(turn));
     const dy=front?Math.atan(.1*half)-Math.atan(ndc.y*half):0;
     act.look(dx*.55/(.00255*(1-s.ads*.63)),dy*.55/(.00226*(1-s.ads*.63)));
     record.aiming=(record.aiming||0)+dt;
     if(record.aiming>(mode==='fixed'?3:1.5))firedAtGate.add(s.index);
   }
   if(hiding!==s.crouch&&!s.ride&&!s.boating&&!parley)tap('KeyC');
   if(!settings.exposed&&(s.warning||s.shotCount>record.shots)&&!s.smoke&&!s.arrived&&!s.boating){tap('KeyG');record.smoke=true}
   // Holding on to the passenger occupies both hands. Wait for
   // release before throwing, even if the move would be useful now.
   const freeHands=!(s.ride&&s.escort?.guarding);
   if(freeHands&&!settings.exposed&&encounter&&!s.watch&&s.foes.some(f=>f[0]&&f[1]<9)&&!record.lure&&!fight){

     if(!s.ride&&s.horse.owned&&s.horse.distance<25&&s.index%2){tap('KeyN');record.lure='horse'}
     else{tap('KeyJ');record.lure='china'}
   }
   if(!settings.exposed&&s.ride&&(s.warning||s.horse.scared)&&!s.shieldRest)tap('KeyC');
   if(s.warning)record.warned=true;
   if(s.hold>0)record.hold=rounds(s.hold);
   if(s.shield>0)record.shield=true;
   if(s.unseen)record.unseen=true;
   if(s.hot)record.hot=true;
   if(s.flanked)record.flank=true;
   if(s.signalCut)record.flag=true;
   if(s.broken)record.broken=true;
   if(freeHands&&!settings.exposed&&encounter&&s.combat&&!parley&&!fight&&s.canDive&&s.elapsed>(record.lastStone||-10)+5.1){tap('KeyJ');record.lastStone=s.elapsed}
   if(!settings.exposed&&!s.ride&&encounter&&s.combat&&!fight&&!parley&&!s.reload&&s.foes.some(f=>f[0]&&f[1]<4.4)){
     parley=.94;record.parley=(record.parley||0)+1;
   }
   if(!encounter&&!record.shelter&&!record.bowing)parley=0;
   if(mode==='stealth'&&!s.watch&&!coverTests.has('yield')&&!parley&&!s.boating&&!s.ride&&!s.ready&&!s.arrived&&
      !s.canDive&&!s.fallen&&!record.pleaded&&!record.shelter&&!s.reload&&!s.elevated&&encounter&&
      s.foes.some(f=>f[0]&&f[2]&&f[1]<11.5)){
     parley=2.83;record.bowing=true;record.pleaded={cash:s.kit.silver,ammunition:balance(s),roll:s.kills}
   }
   if(mode==='stealth'&&!s.watch&&!parley&&!s.ride&&!s.arrived&&!s.ready&&!s.boating&&!s.reload&&!s.combat&&!s.breath){
     const test=s.canDive?'water':s.fallen?'fallen':'';
     if(test&&!coverTests.has(test)){
       parley=test==='water'?9.87:2.45;
       record.shelter=test;record.testAt=s.elapsed;coverTests.add(test)
     }
   }
   if(s.concealed==='water'||s.concealed==='fallen'){
      record[s.concealed]=rounds((record[s.concealed]||0)+dt,3)
   }
   if(record.water&&s.breath>0)record.breathed=true;
   if(parley){
     if(record.bowing){
       if(parley<2.38)press('KeyH',true);
       if(s.plea){
         press('KeyC',true);
         if(s.plea.knee===1)record.pleaded.kneeling=true;
         if(s.plea.dip===1)record.pleaded.bowed=true;
         if(s.plea.response){
           record.pleaded.reply=s.plea.response;
           if(s.kit.silver!==record.pleaded.cash||balance(s)!==record.pleaded.ammunition||s.kills!==record.pleaded.roll){
             stop(s,'parley charged more than once');break
           }
           if(s.plea.yielded){record.pleaded.passed=true;coverTests.add('yield')}
         }
       }
     }else if(record.shelter?s.elapsed-record.testAt>.2:parley<.83){press('KeyH',true);if(s.concealed==='bow'&&parley<.45)tap('Digit2')}
     parley=Math.max(0,parley-dt)
   }
   const signs=s.watch?.choices||[];
   const response=signs.includes('给布')?(s.kit.cloth?'给布':''):
     signs.includes('比身高')?'比身高':signs.includes('指枣红')&&s.horse.distance<29?'指枣红':'';
   const deal=!!response&&!parley&&!fight&&s.watch?.ask&&!s.combat&&mode==='stealth'&&!s.ride&&s.dist<7;
   if(deal){
     press('KeyH',s.p.speed<.12);
     if(s.plea){
       record.ask=(record.ask||0)+dt;
       if(record.ask>.73&&!s.watch.reply)tap('Digit'+(signs.indexOf(response)+1));
       if(s.watch.reply)record.reply=s.watch.reply
     }
   }else if(!parley){
     if(record.bowing){press('KeyC',false);record.bowing=false}
     press('KeyH',false)
   }
   if(!settings.exposed&&encounter&&s.combat&&s.ride&&!record.recall){tap('KeyN');record.recall=true}
   const h=s.horse;
   const switching=h.phase==='mounting'||h.phase==='dismounting';
   if(s.watch&&s.ride&&!switching)tap('KeyX');
   const companion=!s.watch&&(mode==='escort'||ride)&&!s.taken&&!s.leg&&!s.boating&&!s.arrived&&!s.ready&&h.owned;
   const wish=companion&&([5,19].includes(s.id)||s.id===142&&s.kit.horse.wood)&&!record.patted;
   if(s.kit.horse.wood)record.sore=h.pace;
   if(record.sore&&!s.kit.horse.wood)record.soundAgain=h.pace;
   const waterHorse=settings.trial&&companion&&s.id===5&&s.canDive&&!s.ride&&(s.kit.horse.memories&1)&&!(s.kit.horse.memories&16);
   const help=h.refusal||wish||waterHorse;
   if(h.earBack)record.fireNotice=true;
   if(h.led)record.blind=true;
   if(h.buck)record.reared=true;
   if(help&&!switching&&!s.ride&&h.phase!=='coming'&&!h.canMount&&s.elapsed>(record.callAt||-10)+2.5){
      tap('KeyX');record.callAt=s.elapsed
   }
   if(help&&!switching&&s.ride){
     if(h.refusal||[19,142].includes(s.id))tap('KeyX');
     else record.patted=true
   }
   let resumedCare=false;
   if(h.care)record.caring=h.care;
   if(h.handling){
     if(h.handling!==h.care||s.ride||!h.visible||s.combat||h.stroke<=0||h.stroke>=1){stop(s,'unexpected horse care');break}
     record.strokes??={};record.strokes[h.handling]=Math.max(record.strokes[h.handling]||0,rounds(h.stroke,3));
     if(settings.trial&&!record.interrupted&&h.stroke>.46){
       const orig=s.kit.horse.memories;
       if(world.inputPad)world.inputPad.tend('');else press('KeyE',false);
       tap('Escape');
       const paused=state();
       if(paused.mode!=='pause'||paused.horse.handling||paused.horse.care||paused.kit.horse.memories!==orig){stop(s,'care interruption');break}
       record.interrupted=h.handling;act.resume();resumedCare=true
     }
   }
   if(record.caring&&!h.care&&!h.opportunity)record.patted=true;
   if(wish&&h.canMount&&!h.care&&!h.opportunity&&!switching&&!s.ride){
      record.patWait=(record.patWait||0)+dt;
      if(record.patWait>3)record.patted=true
   }
   if(companion&&!switching&&!s.ride&&!help&&!h.led&&s.id!==109&&s.id!==110&&s.id!==111&&s.id!==185&&
      (ride&&!h.led||[5,19,70,112,142].includes(s.id))&&!record.mounted){
     if(h.canMount){tap('KeyX');record.mounted=true}
     else if(h.phase!=='coming'&&s.elapsed>(record.callAt||-10)+2.5){tap('KeyX');record.callAt=s.elapsed}
   }
   let support=false,stopForHim=false;
   const passenger=s.escort;
   if(passenger){
     if(mode==='escort'&&s.mayAnswer&&passenger.question){
       tap(passenger.question.b==='我在。'?'Digit2':'Digit1')
     }
     const letSlip=mode==='escort'&&s.id===190&&!s.leg&&s.taken&&s.ride&&!s.arrived&&!s.ready&&!s.combat&&!s.kit.royal.slips;
     // Catch the passenger over a jolt. Release the reins to get away
     // afterwards. Holding all the way would also put the gun away.
     const catchHim=passenger.faint||s.airborne||h.buck>.16||s.warning&&!s.shield||h.scared&&s.shield>0;
     press('KeyL',s.taken&&s.ride&&!letSlip&&!!catchHim);
     if(letSlip&&!record.slipTest&&s.p.speed>1&&!switching){tap('Space');record.slipTest=true}
     if(letSlip&&s.airborne)record.jumped=true;
     if(s.taken&&record.slipTest&&s.kit.royal.slips)record.recovered=s.kit.royal.mounts;
     if(s.taken&&s.fps&&!switching&&(s.ride&&!record.sawHands||!s.ride&&passenger.supporting&&!record.sawArms)){
        story.after();record[s.ride?'sawHands':'sawArms']=true
     }
     if(passenger.guarding)update(s,'guarding',dt);
     if(passenger.kneeling&&!switching)update(s,'kneel',dt);
     if(passenger.faint)update(s,'faint',dt);
     if(passenger.supporting)update(s,'supporting',dt);
     if(s.taken&&!s.arrived&&!switching&&!passenger.kneeling){
       if(mode==='escort'&&s.canRest&&!record.ashore){
         tap('KeyU');stopForHim=true
       }
       const walk=mode==='escort'&&s.id===186&&!s.leg&&!record.rested;
       if(walk&&s.ride&&!record.gotOff){
         tap('KeyX');record.gotOff=true;stopForHim=true
       }
       if(!s.ride){
         if(walk&&!s.ready){
           record.helpTime=(record.helpTime||0)+dt;
           const wait=record.helpTime<3.1;
           press('KeyY',wait);
           if(passenger.care)update(s,'water',dt);
           stopForHim=wait||record.helpTime>=8;
           support=!stopForHim;
           if(support&&s.p.speed>1.461){stop(s,'walking too fast');break}
           if(record.helpTime>8.8)record.rested=true
         }else{
           if(h.canMount||h.phase!=='coming'&&s.elapsed>(record.callAt||-10)+3){
             tap('KeyX');record.callAt=s.elapsed
           }
           stopForHim=true
         }
       }
     }
   }
   let observe=false,watch=false;
   const person=s.stranger;
   if(person){
     const b=record.passer??={id:person.id,role:person.role,modes:[],heard:[]};
     if(!b.modes.includes(person.mode))b.modes.push(person.mode);
     if(person.heard&&!b.heard.includes(person.heard))b.heard.push(person.heard);
     for(const flag of ['seen','flared','spared','away'])if(person[flag])b[flag]=true;
     const range=Math.hypot(person.x-s.p.x,person.z-s.p.z);
     if((mode==='tactical'||mode==='stealth')&&!s.ready&&!s.arrived&&!s.combat&&!s.boating&&
        !care&&!parley&&!switching&&!fight&&!s.reload&&person.seen&&!person.away&&
        range<12.3&&(person.visible||b.time)&&!(b.time>2.75)){
       b.time=rounds((b.time||0)+dt,3);observe=true;watch=mode==='tactical'&&b.time<1.04;
       const d=Math.atan2(person.x-s.p.x,s.p.z-person.z)-s.yaw;
       const pitch=Math.atan2(person.role==='wounded'?(s.ride?1.86:1.08):s.ride?1.21:.52,range);
       act.look(Math.atan2(Math.sin(d),Math.cos(d))/(.00255*(1-s.ads*.63)),(pitch-s.pitch)/(.00226*(1-s.ads*.63)))
     }
     if(person.seen&&!b.before)b.before=[s.kit.shots,s.kills,s.kit.fallen.length];
     if(person.away&&!b.after)b.after=[s.kit.shots,s.kills,s.kit.fallen.length]
   }
   const tug=s.waysideVisit;
   if(tug){
     const tryRope=mode==='escort'&&tug.available&&!tug.done;
     // Let go after one pace. Recover the end before leaving the trough.
     press('KeyU',tryRope&&(tug.released||tug.draw<.31));
   }
   // The exposed trial walks up to an entrance and stops there. Circling
   // the marker would keep resetting the quiet interval at a sentry.
   const freeze=settings.exposed&&s.near&&encounter&&!s.leg||
      !!s.watch&&(s.near||deal||s.watch.reply||s.ride);
   if(s.watch?.reach&&!deal&&!s.watch.reply){
     const gate=record.post??={wait:0};
     gate.wait+=dt;
     if(s.watch.open)gate.open=(gate.open||0)+dt;
     else gate.open=0;
     if(gate.open>=.31)tap('KeyE')
   }
   const moving=!freeze&&!observe&&!passenger?.kneeling&&!stopForHim&&!help&&!switching&&!parley&&!care&&!fight&&!s.ready&&(!s.arrived||s.dressingStop);
   // Read the same ordered trail that the survey map draws. Turn with
   // real mouse deltas, then advance on W. No access to actor transforms.
   let forward=moving&&!s.waiting;
   if(forward&&!s.boating&&s.route.length){
     const [x,z]=s.route[0],turn=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw;
     const angle=Math.atan2(Math.sin(turn),Math.cos(turn));
     act.look(angle/(.00255*(1-s.ads*.63)),(.106-s.pitch)/(.00226*(1-s.ads*.63)));
     forward=Math.abs(angle)<.43
   }
   const reins=!!(companion&&s.id===5&&s.ride&&!s.road.post&&!switching&&!s.road.action&&moving&&!s.road.loud);
   press('KeyW',forward&&!reins);
   press('KeyQ',reins);
   if(s.auto)record.reins=(record.reins||0)+dt;
   press('ShiftLeft',fast&&forward&&!encounter&&!s.taken);
   press('Aim',watch||!!fight&&!parley);press('KeyF',!!fight&&!manual&&!parley);press('Fire',!!firing&&!parley);
   const interacting=s.ready&&!s.arrived;
   if(interacting)record.use=true;
   const tending=help&&h.opportunity&&!s.ride&&!switching&&!resumedCare;
   if(world.inputPad&&tending)world.inputPad.tend(h.opportunity);
   else press('KeyE',passenger?.kneeling||support||interacting||care||!!tending);
   if(!encounter&&!s.boating&&!s.arrived&&!care&&!s.ammo&&s.stock&&!s.reload)tap('KeyR');
   update(s,s.boating?'rowing':s.arrived?'arrival':interacting||care?'interact':fight?'firefight':s.ride?'riding':'walking',dt);
   if(explore){
     const hint=s.roadside||'';
     if(s.ride&&!s.shieldRest&&/现在 C|伏低护碗！/.test(hint))tap('KeyC');
     if(hint.includes('第九下')&&hint.includes('八')&&!record.blind){tap('KeyG');record.blind=true}
     if(hint.includes('现在跳')&&!s.airborne)tap('Space');
     if(hint.includes('丢旧牌')&&!record.smoke){tap('KeyG');record.smoke=true}
   }
 }
 if(s.reload)update(s,'loading',dt);
 world.top.clock.value=ticks*dt;story.advance(dt);ticks++;playTicks++;previousMode=s.mode;
 if(ticks%680===0){
  const drift=state().elapsed;await nap(0);
  if(Math.abs(state().elapsed-drift)>.001){stop(s,'concurrent frame');break}
 }
}
for(const key of ['noisy','hurt','close','lowSafe'])costs[key]=rounds(costs[key]);
for(const row of result.gaps){row.travel=rounds(row.travel,4);row.max=rounds(row.max,4)}
result.end=summarize(state());send({kind:'finish',...result.end});
return result;
