// Run the delivery bundle without a display. Only the browser shell, pixel
// output, sound output and the free-roam engine's scenery updates are omitted.
// The garden builds its own meshes, height field, buildings and nav cells.
// Movement, opponents, cut scenes and saves use the campaign controller.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const target=path.join(__dirname,'../public/game.html');
const mode=process.argv[2]||'tactical',output=process.argv[3];
const scenario=mode.startsWith('horse-')?mode.slice(6):null;
const read=name=>fs.readFileSync(path.join(__dirname,name+'.js'),'utf8');
const noop=()=>{},nodes=new Map(),storage=new Map();
if(mode==='comfortcheck'||mode==='talkcheck')process.env.TOUCH='1';
const [innerWidth,innerHeight]=scenario==='portrait'||process.env.PORTRAIT?[390,844]:[1152,704];
const blank=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)});
function element(tag='div'){
 const handlers=new Map(),tokens=new Set(),attrs=new Map();
 const child=(k)=>el[k]??=element();
 const el={tagName:tag.toUpperCase(),get id(){return this._id},set id(v){this._id=v;nodes.set(v,this)},children:[],style:{setProperty(k,v){this[k]=v},getPropertyValue(k){return this[k]},removeProperty(k){delete this[k]}},dataset:{},className:'',textContent:'',scrollTop:0,
  width:300,height:150,clientWidth:innerWidth,clientHeight:innerHeight,
  getBoundingClientRect:()=>({width:innerWidth,height:innerHeight,top:0,left:0,x:0,y:0}),
  getAnimations:()=>[],animate:()=>({cancel:noop,finished:Promise.resolve()}),scrollIntoView:noop,insertBefore:noop,insertAdjacentHTML:noop,setPointerCapture:noop,releasePointerCapture:noop,
  addEventListener(name,fn){if(!handlers.has(name))handlers.set(name,new Set());handlers.get(name).add(fn)},
  removeEventListener(name,fn){handlers.get(name)?.delete(fn)},
  fire(e){for(const f of handlers.get(e.type)||[])f(e)},
  click(){this.onclick?.({stopPropagation:noop})},setAttribute(k,v){attrs.set(k,String(v))},getAttribute:k=>attrs.get(k)??null,removeAttribute:k=>attrs.delete(k),focus:noop,blur:noop,
  append(...args){for(const e of args)if(e&&typeof e==="object")e.parentNode=this;this.children.push(...args)},appendChild(e){this.append(e);return e},prepend:noop,replaceChildren(...args){this.children=args},
  remove:noop,contains:()=>true,querySelector:k=>child('$'+k),querySelectorAll:()=>[],closest:()=>null,
  set innerHTML(value){
    this.html=value;this.children=[];
    const stack=[this];
    for(const [raw,close,name] of value.matchAll(/<(\/?)(\w+)[^>]*>/g)){
      if(close){if(stack.length>1)stack.pop();continue}
      const n=element(name);stack.at(-1).append(n);n.hidden=/\shidden(?:\s|>)/.test(raw);
      for(const [_,key,value] of raw.matchAll(/data-([a-z]+)="([^"]+)"/g))n.dataset[key]=value;
      const id=raw.match(/\bid="([^"]+)"/)?.[1];if(id)n.id=id;
      if(!raw.endsWith('/>')&&!['br','img','input','hr'].includes(name))stack.push(n)
    }
  },
  get innerHTML(){return this.html||''},
  get firstChild(){return this.children[0]||child('$first')},get lastChild(){return this.children.at(-1)||child('$last')},
  get firstElementChild(){return this.firstChild},get lastElementChild(){return this.lastChild},
  classList:{add:(...s)=>s.forEach(a=>tokens.add(a)),remove:(...s)=>s.forEach(a=>tokens.delete(a)),
    toggle(k,on=!tokens.has(k)){if(on)tokens.add(k);else tokens.delete(k);return on},contains:k=>tokens.has(k)},
  getContext(){return this.ctx??=new Proxy({canvas:this,createImageData:blank,getImageData:(x,y,w,h)=>blank(w,h),
    measureText:t=>({width:t.length*14}),createPattern:()=>({setTransform:noop}),
    createLinearGradient:gradient,createRadialGradient:gradient,createConicGradient:gradient},
    {get:(a,k)=>k in a?a[k]:noop})},
  cloneNode:()=>element(tag),pause:noop,play:async()=>{},load:noop,decode:async()=>{}
 };
 function gradient(){return {addColorStop:noop}}
 return el
}
function byId(k){if(!nodes.has(k))nodes.set(k,element());return nodes.get(k)}
const document={activeElement:element(),body:element(),head:element(),documentElement:element(),createElement:element,createElementNS:(_,t)=>element(t),
 getElementById:byId,querySelector:byId,querySelectorAll:()=>[],addEventListener:noop,removeEventListener:noop,fonts:{ready:Promise.resolve(),add:noop,load:async()=>[]}};
const saves=[];
const localStorage={getItem:k=>storage.get(k)??null,setItem(k,v){
 storage.set(k,String(v));if(k==='threeGardens.rider.1860.solo')saves.push(String(v))
},removeItem:k=>storage.delete(k)};
const started=Date.now(),stamp=()=>((Date.now()-started)/1000).toFixed(1)+'s';
let failed=false;
const logger={...console,log:(...xs)=>{
 const msg=xs[0];
 if(typeof msg==='string'&&msg.startsWith('@@{')){
   const event=JSON.parse(msg.slice(2));
   if(event.kind==='progress'){if(output)fs.writeFileSync(output+'.partial.json',JSON.stringify({hash,...event.result}));return}
   if(event.kind==='at'&&!process.env.VERBOSE)return;
 }
 console.log(stamp(),...xs)
},error:(...xs)=>{failed=true;console.error(...xs)}};
const api={getComputedStyle:e=>e.style,document,innerWidth,innerHeight,console:logger,localStorage,
 location:{hash:'#open=1',href:'file:///game.html#open=1'},devicePixelRatio:1,
 matchMedia:q=>({matches:!!(process.env.TOUCH&&q.includes('coarse')||process.env.REDUCE&&q.includes('prefers-reduced-motion')),addEventListener:noop}),addEventListener:noop,removeEventListener:noop,
 requestAnimationFrame:noop,cancelAnimationFrame:noop,Image:function(){return element('img')},Audio:function(){return element('audio')},
 ResizeObserver:class{observe(){} disconnect(){}},Path2D:class{constructor(){return new Proxy({},{get:()=>noop})}},HTMLCanvasElement:class{},ImageData:class{}};
api.self=api.window=api;api.testHorseMesh=!!process.env.HORSE_SKIN;
const html=fs.readFileSync(target,'utf8');
const hash=crypto.createHash('sha256').update(html).digest('hex');
const start=html.indexOf('<script>(()=>{'),end=html.indexOf('async function jKA()',start);
if(start<0||end<0)throw Error('Unknown garden template');
// Mirror the non-executable asset nodes in the standalone document.
for(const [_,id,value] of html.matchAll(/<script type="application\/octet-stream" id="(rider-[\w.-]+)">([A-Za-z0-9+/=]+)<\/script>/g)){
  const holder=byId(id);
  holder.textContent=value;holder.remove=()=>nodes.delete(id);
}
// Supply a second view model only to the framing test. The running
// campaign is left intact. Both use the same bundled hand mesh.
const viewParts=mode==='loadcheck'?['knocker','fps'].map(name=>fs.readFileSync(path.join(__dirname,'../campaign/'+name+'.js'),'utf8')):[];
const viewSource=viewParts.join('\n');
if(viewParts.some(part=>!html.includes(part)))throw Error('先重新构建持枪视图');
const checkViews=mode==='detailcheck'&&require('./details.cjs')(api,html,output);
const checkStone=mode==='stonecheck'&&require('./stone.cjs')(api);
const boot=String.raw`
return (async()=>{
 ${checkStone?`
 const fast=gardenSmooth;
 window.verifyStone(d1,on=>{
   gardenSmooth=on?(...args)=>{
     const ok=fast(...args);if(!ok)window.referenceStone();
     return ok
   }:()=>false
 });
 `:''}
 ${checkViews?'gardenHouse=window.attachHouse(gardenHouse);gardenNear=window.attachNear(gardenNear);':''}
 const [e,A]=await Promise.all([q6(YaA),q6(FaA)]);
 const scene=new z5,cam=new W8(48,innerWidth/innerHeight,.08,7500);
 scene.fog=new wl(15068391,.00146);
 XAA(MeA,BeA,GeA);feA(veA);DtA(e);
 const top=ZfA(e,scene),palace=await HzA(Db,scene,top.land),court=GuA(scene,Db,top.land);
 ${checkStone?'palace.views.all();':''}
 Q1A(palace.western);
 palace.gateTrunks=YeA(scene).trunks;
 const nav=JaA(Db,palace,top,court,new Uint16Array(A.buffer));
 console.log('garden',nav.cells.size,'cells');
 const renderer={domElement:document.getElementById('world'),shadowMap:{},extensions:{has:()=>false},
   getPixelRatio:()=>1,getSize:v=>v.set(innerWidth,innerHeight),getDrawingBufferSize:v=>v.set(innerWidth,innerHeight),render(){},clear(){},clearDepth(){},getRenderTarget(){return this.buffer??null},setRenderTarget(value){this.buffer=value}};
 const engine=window.expansion={Group:d1.Group,Vector3:d1.Vector3,Triangle:d1.Triangle,Raycaster:d1.Raycaster,scene,cam,nav,renderer,palace,court,top,plan:Db,field:e,quality:1,change(n){this.quality=n},house:{hero:{}},ui:{life:{quiet(){}}},
  pool:{reset(){}},render(){}};
 const sun=new d1.DirectionalLight(0xfff4ab,5),hemi=new d1.HemisphereLight(0xf2f6ff,0x776651,1);
 scene.add(hemi,sun,sun.target);
 engine.day=B1A(sun,hemi,top.sky,scene,top.clock,renderer);
 // Optional mesh check after successful texture loading. Only dimensions
 // are consumed here. There is no texture sampling in the CPU renderer.
 if(window.testHorseMesh){
   for(const map of [yw.map,yw.normalMap])map.image={width:1,height:1};
 }
 engine.story=createEscortEpisode(engine);
 ${mode==='skiffcheck'&&!process.env.TOUCH?'engine.fairway=J8A(top,nav,Db.kuoran.canal);':''}
 ${['snagcheck','paintcheck'].includes(mode)?'engine.slingTestKit=d1;':''}
 ${viewSource?'engine.makeGunView=()=>{'+viewSource+'\nreturn makeEscortFPS(d1)};':''}
 return engine;
})();
})();`;
const settings={mode,trial:!!process.env.REHEARSAL,dt:Number(process.env.DT||.04),stop:process.env.UNTIL?Number(process.env.UNTIL):null,random:Number(process.env.SEED||8321),runtime:'node-garden'};
if(process.env.BANK_SECONDS){
 const sec=Number(process.env.BANK_SECONDS);
 if(!Number.isFinite(sec)||sec<9.1||sec>3600)throw Error('歇脚时长须在 9.1 到 3600 秒之间');
 settings.bankTime=sec
}
if(process.env.EXPOSED)settings.exposed=true;
if(process.env.TOGGLE)settings.toggle=true;
if(process.env.LOW)settings.low=true;
if(process.env.QUIET_VIEW)settings.quietView=true;
if(process.env.NO_INNER)settings.noInner=true;
if(process.env.REDUCE)settings.reduce=true;
if(process.env.LEVEL!=null){
 if(!/^[012]$/.test(process.env.LEVEL))throw Error('LEVEL must be 0, 1 or 2');
 settings.difficulty=Number(process.env.LEVEL)
}
async function run(){
 const inputs=(process.env.INPUTS||["replycheck","countercheck","echocheck","drycheck","gatecheck","whitecheck","ninthcheck","followcheck","paircheck","skipcheck","callcheck","northcheck","willowcheck","linecheck","watercheck","keyboardcheck","quickcheck","teacheck","teareservecheck","kincheck","ramblecheck","comradecheck","bridgewordcheck","stonetradecheck","exchangecheck","rearmcheck","flankcheck","clothcheck","firelanecheck","shoecheck","lanescheck","skiffcheck","inputcheck","bearingcheck","guardcheck","targetcheck","sightcheck","fightcheck","courtcheck","forkcheck","roamcheck","saddlecheck","listencheck","westcheck","cornercheck","restcheck","mercycheck","showcheck","rideshotcheck","reliefcheck","snagcheck","answercheck","finecheck","parcelcheck","paintcheck","edgecheck","againcheck","dogcheck","barrelcheck","cordcheck","doorcheck","glancecheck","brushcheck","seatturncheck","columncheck","signcheck","pitcheck","railcheck","sheetcheck","lowcallcheck","shoalcheck","hoofcheck","crossingcheck","poolcheck","skycheck"].includes(mode))&&require("./inputs.cjs")(api,html);
 // A previous campaign unlocks chapter replay. Exercise the normal menu,
 // never write to live game state or feed the pilot a fabricated position.
 if(mode==='tourcheck')storage.set('threeGardens.rider.1860.solo.tour','1');
 if(mode==='opencheck')storage.set('threeGardens.rider.1860.solo',JSON.stringify({
   version:4,best:23,slot:{index:0,leg:0,elapsed:0}
 }));
 const archive=mode==='archivecheck'&&require('./archive.cjs')(api,storage);
 const engine=await new Function(...Object.keys(api),'return '+html.slice(start+8,end)+boot)(...Object.values(api));
 if(checkViews)return checkViews(engine);
 if(checkStone)return checkStone();
 if(mode==='mapcheck')return require('./cartography.cjs')(engine);
 if(mode==='survey')return require('../tools/survey.cjs')(engine,output);
 if(process.env.LENS_DIR)require('./lens.cjs').prepare(engine);
 if(inputs)engine.inputDevice=inputs(engine);
 if(mode==='displaycheck'){
   require('./display.cjs')(engine,api);
   if(failed)process.exitCode=1;
   return
 }
 if(mode==='comfortcheck'){
   require('./comfort.cjs')(engine,api);
   if(failed)process.exitCode=1;
   return
 }
 if(archive){
   await archive(engine);
   if(failed)process.exitCode=1;
   return
 }
 if(mode==='talkcheck'){
   await require('./conversations.cjs')(engine,api);
   if(failed)process.exitCode=1;
   return
 }
 if(mode==='bearingcheck'||mode==='guardcheck'){
   const check=mode==='guardcheck'?require('./guard.cjs'):require('./bearings.cjs');
   await check(engine,api);
   if(failed)process.exitCode=1;
   return
 }
 if(mode==='reincheck'){
   await require('./reins.cjs')(engine,api);
   if(failed)process.exitCode=1;
   return
 }
 if(mode==='companycheck'){
   await require('./companions.cjs').turns(engine,api);
   if(failed)process.exitCode=1;
   return
 }
 if(mode==='loadcheck'){
   require('./loading.cjs')(engine,api);
   if(failed)process.exitCode=1;
   return
 }
 if(mode==='tourcheck'){
   require('./tour.cjs')(engine,api);
   if(failed)process.exitCode=1;
   return
 }
 if(mode==='roadcheck'){
   await require('./roadfire.cjs')(engine,api);
   if(failed)process.exitCode=1;
   return
 }
 if(mode==='skiffcheck'){
   if(engine.fairway&&!process.env.BANK_ROUTE)require('./waters.cjs')(engine);
   await require('./skiff.cjs')(engine,api);
   if(failed)process.exitCode=1;
   return
 }
 if(mode==='opencheck'){
   await require('./firstminute.cjs')(engine,api);
   if(failed)process.exitCode=1;
   return
 }
 if(['inputcheck','targetcheck','sightcheck','fightcheck','courtcheck','forkcheck','roamcheck','saddlecheck','listencheck','westcheck','cornercheck','restcheck','mercycheck','showcheck','rideshotcheck','reliefcheck','snagcheck','answercheck','finecheck','parcelcheck','paintcheck','edgecheck','againcheck','dogcheck','barrelcheck','cordcheck','doorcheck','glancecheck','brushcheck','seatturncheck','columncheck','signcheck','pitcheck','railcheck','sheetcheck','lowcallcheck','shoalcheck','hoofcheck','crossingcheck','poolcheck','skycheck','lanescheck','shoecheck','bridgewordcheck','stonetradecheck','exchangecheck','rearmcheck','flankcheck','clothcheck','firelanecheck','comradecheck','countercheck','echocheck','drycheck','gatecheck','replycheck','whitecheck','ninthcheck','followcheck','paircheck','skipcheck','callcheck','northcheck','willowcheck','linecheck','watercheck','keyboardcheck','quickcheck','teacheck','teareservecheck','kincheck','ramblecheck'].includes(mode)){
   const test={inputcheck:'practice',targetcheck:'targetslip',sightcheck:'sight',fightcheck:'fight',courtcheck:'courtyard',forkcheck:'fork',roamcheck:'roam',saddlecheck:'saddle',listencheck:'listen',westcheck:'westbell',cornercheck:'corner',restcheck:'rest',mercycheck:'mercy',showcheck:'show',rideshotcheck:'ridingshot',reliefcheck:'exchange',snagcheck:'snag',answercheck:'answer',finecheck:'fineaim',parcelcheck:'parcel',paintcheck:'paint',edgecheck:'chips',againcheck:'courtyardAgain',dogcheck:'yellow',barrelcheck:'barrel',cordcheck:'cord',doorcheck:'mainDoor',glancecheck:'glance',brushcheck:'brush',seatturncheck:'seatturn',columncheck:'colonnade',signcheck:'signpost',pitcheck:'pitwalk',railcheck:'rails',sheetcheck:'sheet',lowcallcheck:'lowcall',shoalcheck:'shallows',hoofcheck:'hoofprint',crossingcheck:'crossing',poolcheck:'pool',skycheck:'weather',lanescheck:'lanes',shoecheck:'cobbler',bridgewordcheck:'westWord',stonetradecheck:'stoneTrade',exchangecheck:'notches',rearmcheck:'rearm',flankcheck:'flank',clothcheck:'cloth',firelanecheck:'firelane',comradecheck:'comrade',teacheck:'teawalk',countercheck:'crossshot',echocheck:'distant',drycheck:'dryhand',gatecheck:'gatehands',replycheck:'riderreply',whitecheck:'whitehorse',ninthcheck:'ninth',followcheck:'second',paircheck:'paired',skipcheck:'shore',callcheck:'sentries',northcheck:'north',willowcheck:'willow',linecheck:'landing',watercheck:'listenwater',keyboardcheck:'keyfire',quickcheck:'quickdraw',teareservecheck:'teareserve',kincheck:'alongside',ramblecheck:'ramble'}[mode];
   // The player can pause before lifting the second weapon. Fix the
   // sequence of enemy volleys so a change to the rules can be compared
   // against the same inputs. Use SEED to test a different sequence.
   const ordinary=Math.random;
   let seed=settings.random;
   if(mode==='fightcheck'||mode==='courtcheck'||mode==='forkcheck'||mode==='roamcheck'||mode==='listencheck'||mode==='westcheck'||mode==='cornercheck'||mode==='restcheck'||mode==='mercycheck'||mode==='showcheck'||mode==='rideshotcheck'||mode==='reliefcheck'||mode==='snagcheck'||mode==='answercheck'||mode==='finecheck'||mode==='parcelcheck'||mode==='paintcheck'||mode==='edgecheck'||mode==='againcheck'||mode==='dogcheck'||mode==='barrelcheck'||mode==='cordcheck'||mode==='doorcheck'||mode==='glancecheck'||mode==='brushcheck'||mode==='seatturncheck'||mode==='columncheck'||mode==='signcheck'||mode==='pitcheck'||mode==='railcheck'||mode==='sheetcheck'||mode==='lowcallcheck'||mode==='shoalcheck'||mode==='hoofcheck'||mode==='crossingcheck'||mode==='poolcheck'||mode==='skycheck'||mode==='lanescheck'||mode==='shoecheck'||mode==='bridgewordcheck'||mode==='stonetradecheck'||mode==='exchangecheck'||mode==='rearmcheck'||mode==='flankcheck'||mode==='clothcheck'||mode==='firelanecheck'||mode==='comradecheck'||mode==='teacheck'||mode==='countercheck'||mode==='echocheck'||mode==='drycheck'||mode==='gatecheck'||mode==='whitecheck'||mode==='ninthcheck'||mode==='followcheck'||mode==='paircheck'||mode==='skipcheck'||mode==='callcheck'||mode==='northcheck'||mode==='willowcheck'||mode==='linecheck'||mode==='watercheck'||mode==='keyboardcheck'||mode==='quickcheck'||mode==='teareservecheck'||mode==='kincheck'||mode==='ramblecheck')Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
   const shoes=process.env.BOOT_TEST&&require('./footing.cjs')(engine);
   const advance=engine.story.advance;
   if(shoes)engine.story.advance=(dt)=>{advance(dt);shoes.sample()};
   // A partial encounter may never have reached a turn. Report the
   // original failed input before asking for a full walk sample.
   try{
     await require('./'+test+'.cjs')(engine,api);
     if(shoes)shoes.done()
   }finally{
     if(shoes)engine.story.advance=advance;
     Math.random=ordinary
   }
   if(failed)process.exitCode=1;
   return
 }
 const hearing=process.env.SOUND_TEXT&&require('./hearing.cjs')(engine,api);
 const profile=process.env.PROFILE&&require('./timing.cjs')(engine);
 if(settings.trial)engine.rehearsal=require('./rehearsal.cjs')(engine.story,byId);
 if(process.env.TOUCH)engine.inputPad=require('./tap.cjs')(byId,innerWidth,innerHeight,engine.story);
 if(process.env.HANDSET){
   if(!process.env.TOUCH||inputs)throw Error('HANDSET=1 requires TOUCH=1 without INPUTS');
   engine.handset=require('./handset.cjs')(byId,innerWidth,innerHeight,engine.story)
 }
 if(mode==='savecheck'){
   await require('./migration.cjs')(engine.story,api);
   if(failed)process.exitCode=1;
   return
 }
 if(process.env.LENS_DIR)require('./lens.cjs').monitor(engine,process.env.LENS_DIR);
 if(mode==='fieldcheck'){
   const check=new Function('story','world','assert','document',read('fieldcheck'));
   check(engine.story,engine,require('node:assert/strict'),document);
   if(hearing)console.log(hearing());
   if(failed)process.exitCode=1;
   return
 }
 const company=process.env.COMPANY&&require('./companions.cjs').observe(engine);
 if(process.env.BRIDGE){
   if(!inputs||scenario||process.env.TOUCH)throw Error('BRIDGE needs a keyboard campaign with INPUTS=1');
   engine.bridgeStart=()=>require('./fork.cjs')(engine,api,process.env.BRIDGE)
 }
 const feet=process.env.GAIT&&require('./walkaudit.cjs')(engine);
 const ranks=process.env.RANKS&&require('./watchranks.cjs')(engine.story);
 const pilot=read('pilot');
 const expr=scenario?'('+read('horse')+')(async(settings,window)=>{'+pilot+'},'+JSON.stringify(scenario)+')':
  '(async(settings)=>{'+pilot+'})('+JSON.stringify(settings)+')';
 const out=await new Function(...Object.keys(api),'return '+expr)(...Object.values(api));
 if(ranks)ranks();
 if(feet)feet();
 if(inputs){engine.inputDevice.release();out.inputs=engine.inputDevice.stats();console.log('键鼠控制器及绘制回调',out.inputs)}
 if(engine.inputPad){engine.inputPad.lift();out.touch=engine.inputPad.stats();if(engine.handset)out.touch.road=engine.handset.stats()}
 if(out.end?.mode==='won'&&!scenario){
   out.saves=require('./migration.cjs').roundtrip(saves,out.firstRide);
   if(engine.rehearsal)out.trial=engine.rehearsal.finish();
   const check=new Function('story','world','assert','byId','localStorage','out',read('postcheck'));
   out.post=check(engine.story,engine,require('node:assert/strict'),byId,localStorage,out);
 }
 if(company)out.company=company();
 if(hearing)out.hearing=hearing();
 if(profile)out.profile=profile();
 // Opening every file is a separate pass. Keep it out of play timings.
 if(process.env.RESTORE_ALL&&out.saves)out.restored=await require('./migration.cjs').reopen(engine,api,saves,out.firstRide);
 if(output){
   const surface={width:innerWidth,height:innerHeight,horse:api.testHorseMesh?'mesh':'base'};
   fs.writeFileSync(output+'.json',JSON.stringify({hash,surface,...out}))
 }
 if(scenario)logger.log(out);
 if(failed||(!scenario&&!out.end.pass&&out.end.why!=='subset'))process.exitCode=1;
}
run().catch(e=>{console.error(e.stack?.slice(-1600)||e);process.exitCode=2});
