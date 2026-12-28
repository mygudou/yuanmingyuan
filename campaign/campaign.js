// 独立战役。读取园路、地形和原始人物资产，不读写游园存档。
function createCampaign(T,engine,modelBytes,map){
 const {scene,cam,nav:outside,renderer,house,ui}=engine,world=renderer.domElement;
 let nav=outside;
 const {sin,cos,atan2,abs,PI,min,max,hypot,exp}=Math;
 // Scene objects (and Three.js UUIDs) consume random numbers too. Keep
 // rendering choices, replays and quality changes out of the firing roll.
 let volleySeed;
 function seedVolley(){volleySeed=Math.floor(Math.random()*4294967296)}
 function random(){
    if(volleySeed==null)seedVolley();
    volleySeed=(Math.imul(1664525,volleySeed)+1013904223)>>>0;
    return volleySeed/4294967296
 }
 const pt=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>max(a,min(b,x)),ease=(v,k,dt)=>v*(1-exp(-k*dt));
 const norm=a=>atan2(sin(a),cos(a)),turn=(a,b,w)=>a+norm(b-a)*min(1,w),bearing=(x,z)=>atan2(x,-z),dist=(p,x,z)=>hypot(p.x-x,p.z-z);
 const journey=planJourney(CAMPAIGN_LOOPS),{route:path,events,chapters}=journey;
 chapters.forEach((c,i)=>{c.tactic=GARDEN_TACTICS[i];c.brief=GARDEN_BRIEFS[i]});
 const KEY='threeGardens.rider.1860.solo',prefs=KEY+'.view',LAYOUT='route-'+events.length;
 const preferences=makePreferences(KEY+'.options'),options=preferences.values;
 const switches=makeGardenHolds(options,lift),keySight=makeGardenKeySight();
 const config={options,map,route:path,events,chapters,enemy:'英法联军',royal:'咸丰',era:'咸丰十年 · 1860',synopsis:PROLOGUE,ending:FINALE};
 // A dusting on the garden. The ferry, stone-skipping and water clock
 // still need moving water. Riders do not grow a snow cap when walking.
 scene.userData.riderSnow=true;
 const layer=new T.Group(),props=new T.Group();layer.name='最后一骑 · 行军';layer.add(props);scene.add(layer);
 const fileCover=makeFileCover();
 const intercession=makeGardenIntercession(pt,(a,b)=>!vfx.blocked(a,b)&&clearShot(a,b),waitWord);
 let soldiersCall=null;
 let passingShot=null;
 const dustAfter=GardenFlyby.queue((point,from,wood)=>{
    vfx?.graze(point,wood?from:null);
    const dx=point.x-p.x,dz=point.z-p.z,d=hypot(dx,dz,point.y-eye());
    if(d<=19){
      const a=bearing(dx,dz)-yaw;
      sound.play(wood?'splinter':'stone',sin(a),{distance:d,back:-cos(a)})
    }
    if(passingShot?.point===point)passingShot.landed=clock
 });
 const rounds=[];let flinch=0,flinchSight=1,jolt=0,hands=0;
 // Keep the shot on the simulation clock. A slow frame or paused game must
 // not skip the kick, the return to aim, or confirmation of a real hit.
 let firedAt=-10,confirm=0,settle=0,ironAt=-10,watchAt=-10;
 const sound=makeStorySound(),ear=makeGardenEar(sound,options),pressed=new Set(),held=c=>pressed.has(c);
 const horse=X8A(0),rider=za({...rV(1,2),level:2}),foot=za({...rV(1,2),level:2});layer.add(horse.g,rider.g,foot.g);
 const actors=makeStoryActors(T,layer,modelBytes(),config),gun=actors.gun(),king=actors.emperor();
 layer.userData.noSnow=horse.g.userData.noSnow=true;
 horse.g.traverse(actors.fitBay);
 foot.g.name='顺子 · 步行';
 const royalHead=king.root.getObjectByName('夏朝冠 · 朱纬金顶').parent;
 const playerFaces=[foot,rider].map(n=>fitPlayer(T,n.head,'s'));
 fitPlayer(T,royalHead,'k');
 function onDuty(){
   if(royalHead.userData.onDuty)return;
   const cap=royalHead.getObjectByName('夏朝冠 · 朱纬金顶');
   if(!cap)return;
   imperialCap(T,cap);regaliaFinish(T,royalHead);textile2(T,royalHead);
   royalHead.userData.onDuty=true;
 }
 const reminders=makeGardenRemembrance(T,layer,nav,path,cam);
 const raiders=makeRaiderProps(T,layer,nav);
 gun.bind?.(foot.g,rider.g);
 const earJoints=rigGardenEars(T,horse);
 const pillion=createPillionMount(T,nav,horse,rider,king,sound),seatTurn=makeSaddleTurn(rider);
 const crowd=Array.from({length:6},(_,i)=>actors.soldier(i)),fpsGun=makeEscortFPS(T,layer,options),fx=makeEscortFX(T,props,nav,options);
 const stitches=makeGardenStitches(T);
 const personFactory=(seed,look={})=>stitches.remember(za({...rV(seed%19+1,2),age:24+seed%32,seed:1290+seed*37,level:2,...look}));
 const signals=makeSignals(T,props,nav),range=makeRiderRange(T,props,nav);
 let previousView=true;
 let leg=0,queued=-1,braced=0,impactOffset=0,aimPoint=null,stance=0,shotCount=0,shotHits=0,cleanShots=0;
 const field=makeFieldKit(T,props,nav,personFactory,options);
 const surfaces=new Map(),houseNight=makeWatchhouse(T,layer,null,cam,surfaces);
 const veranda=eastVeranda();
 const streets=makeStreets(T,layer,nav,path,veranda);
 const gunRest=makeGardenRest(T,shotReach);
 let risingShot=false,stockRequest=-1;
 let finishingPress=null,wrapAfter=-1;
 let returningMouse=true,liftedOutside=false,mouseRest='',mouseTip=0,tipTo=0;
 function mouseHint(stage){
    if(mouseTip===stage)return;
    mouseTip=stage;storyUI.mouseRoom(stage)
 }
 function restMouse(on=''){
    if(on)liftedOutside=returningMouse;
    mouseRest=on;mouseHint(on?2:0)
 }
 function canRestMouse(){
    return mode==='play'&&!touch&&!document.pointerLockElement&&!moment&&!cut&&!panShot.active&&!ferry.active
 }
 function mouseEdge(){
    tipTo=clock+3.8;mouseHint(1)
 }
 // An embedded window may refuse capture. Lifting the mouse should
 // cost neither the aim nor a shot. Locked input remains relative.
 function nearWindow(e){
    if(!canRestMouse()||e.pointerType!=='mouse'||mouseRest)return;
    const x=e.clientX,y=e.clientY;
    if(x>83&&x<innerWidth-83&&y>62&&y<innerHeight-62){
       if(mouseTip===1)mouseHint(0);
       return
    }
    if(x<55&&e.movementX<-2||x>innerWidth-55&&e.movementX>2||
       y<29&&e.movementY<-2||y>innerHeight-29&&e.movementY>2){
       mouseEdge()
    }
 }
 let secondGun=false,secondPress=null,breathZoom=0,secondLook=false,loweredUntil=-1,hipUntil=-1;
 const salvage=makeGardenSalvage(T,actors,nav,streets);
 const saddleLine=makeGardenPickupLine(T,layer);
 const steed=makeStorySteed(T,nav,streets,horse,rider,cam,sound);
 const bond=GardenBridle.create(gardenRecord().horse),tracks=makeGardenTracks(T,layer,nav,horse,engine.court?.houhu||engine.palace?.houhu,earJoints);
 let led=false,refusal=false,earBack=false,careHint='',careCooldown=0,callAgain=0,firstNudge=0;
 const chased=()=>activeCombat||pursuit>=55||task.rush||foes.some(e=>e.hp&&e.alarm&&e.dist<38);
 const stable=events.findIndex(t=>t.id===4);
 // A passage by the north bank. Picking an atlas pin never consents
 // to leaving the bell behind. The rider has to choose on site.
 const bankBend={x:696,z:1152,id:12,name:'二宫门东夹道'};
 const tableSide=[671.15,1135.62],bankPost=[bankBend.x,bankBend.z];
 const byTable=()=>byHall()&&dist(p,669,1134)<6.8&&nav.line(p.x,p.z,669,1134,.24,p.y);
 // An unmarked approach can be a courtyard away from the bend.
 // Admit only a footprint on the garden's connected ground. Round
 // to centimetres, bounded independently by the portable reader.
 function bankStart(kit){
    if(kit.porch){
       const [x,z]=kit.porch.map(n=>n/100),y=nav.floor(x,z);
       if(Number.isFinite(y)&&nav.clear(x,z,y,.28)&&guide.mainland({x,y,z}))return [x,z]
    }
    return kit.north.endsWith('/desk')?tableSide:bankPost
 }
 // After dismounting a stride farther south, the shortest road
 // leads right back across the guarded opening. Point out the
 // entrance to the east arcade while it is still ahead. Only the
 // guide follows it. The rider can also take the front steps.
 const eastArcade={x:680.16,approach:[
   [680.34,1152.94],[679.5,1150.46],[679.86,1145.3],[680.4,1142.76]
 ]};
 function bankDoor(){
   return task.bankWatch&&!wave&&!task.exposed&&!activeCombat&&
     p.x>678.15&&p.x<703&&p.z>1143.2&&p.z<1159&&eastArcade
 }
 const atBend=()=>guide.goal?.id===12;
 const onNorth=()=>p.x>=649&&p.x<=725&&p.z<=1159.6&&p.z>=1123;
 const byHall=()=>onNorth()&&p.x<=698&&p.z<=1158;
 function bankKey(){
    if(ramble.active||!task||task.id!==5||task.rung||leg||arrived||ready||pickup||!onNorth()&&!atBend()||
       !['play','pause'].includes(mode)||activeCombat||threat||melee||rounds.length||held('Aim')||held('Fire')||
       veil.pose||steed.motion||saddleLine.active||leap.active||evade||reload||bandage||bash||
       ferry.active||canMeet(true)||keeper.work||moment||clock-firedAt<.54)return '';
    return atBend()?'回西路':byHall()?'不敲钟入门':'走北岸'
 }
 function takeBank(){
    const action=bankKey();if(!action)return false;
    switches.drop('KeyY');takeReins();roadWind.hide();manualPan=0;
    if(atBend()){
       guide.select(null);
       storyUI.toast(pack.firstRide?.helped?'回西配房，给田叔传个信':'回西配房，敲钟唤门班');
    }else if(byHall()){
       enterBank()
    }else{
       guide.select(bankBend);
       if(!captionTime)say(pack.firstRide?.helped?'顺子|进了夹道，田叔可就听不见钟了。':'顺子|走背阴的这边。枣红，轻着些。',3.52);
       storyUI.toast(storyUI.touching?'入夹道前还能点「回西路」':'入夹道前，Y 回西路')
    }
    return true
 }
 function enterBank(){
    guide.select(null);chartPreview=null;roadWind.hide();takeReins();
    // Keep the same p, camera, mounts, partial reloads and inventory.
    // Neither bell rang. Do not award their actions or the flag reward.
    // A rider following his own pin can be looking straight at the
    // desk. Do not create an ambush on top of him or send his save
    // back a courtyard to a turn he already negotiated.
    const inside=byTable();
    pack.north=(ride?'hoof':'foot')+(inside?'/desk':'');
    if(dist(p,...(inside?tableSide:bankPost))>3)
       pack.porch=[Math.round(p.x*100),Math.round(p.z*100)];
    index=events.findIndex(t=>t.id===12);leg=0;at=checkpoint();step=at+1;
    beginTask();save();
    say(pack.firstRide?.helped?'顺子|田叔，欠您一声钟。':
        pack.watchman?'顺子|冯六，别敲梆子了。我走东头。':
        ride?'顺子|小声点。你这四只蹄子，比我嘴还响。':'顺子|我头一天当差，送草料就走这条路。',3.9);
    storyUI.toast(inside?'到御案了　·　看茶盏底下':'过了夹道　·　守兵还看着南桥')
 }
 function bankOrders(){
    if(pack.north&&task.id===12){
       if(pack.north.endsWith('/desk')){
          task.siegeMode='pass';task.count=0;task.waves=1;task.device=null;cleared=true;silent=false;
          task.caption='御案上有盏茶，看看底下';task.tip='';
          return
       }
       task.siegeMode='slip';silent=true;
       task.caption='从夹道入正殿，查茶盏下的湿帖';
       task.tip=ride?'枣红慢走，尽量别叫守兵回头。':'贴着墙蹲下，绕到御案边。';
       task.bankWatch=true
    }
 }
 let horseHint=0,reinPause=0;
 const wayside=makeWayside(T,props,nav,path,streets);
 const leap=createGardenJump(nav,streets,sound);
 const west=GardenWestBridge.create(T,layer,nav,streets,field,sound,ear,writeWatch);
 // The first meeting can happen before the courtyard checkpoint.
 // Keep the knot and the name with this man's surrender on a retry.
 function keepWord(bits){
    const id=GardenKnocker.number(pack);
    if(id==null||!retryStats?.pack?.disarmed?.includes(id))Object.assign(pack,bits);
    else margin(bits)
 }
 const keeper=GardenKnocker.create(T,layer,nav,streets,actors,field,ear,sound,watchman=>{
    keepWord({watchman});ordersForBell();
    storyUI.toast('门班还在　·　御桥上听三下梆子')
 },salute=>keepWord({salute}));
 const bundles=GardenParcel.create(T,layer,nav);
 const theatre=GardenShadowPlay.create(T,layer,nav,streets,field,ear,horse,theatre=>margin({theatre}));
 const southLine=makeSouthLine(T,layer,nav,streets,sound);
 let lookAcross=null;
 function glanceAtSailor(dt,walking){
   const a=lookAcross;
   if(!a)return;
   if(walking||manualPan||lineBusy()||!options.bob||!southLine.beside(p)||abs(p.speed)>.73||held('KeyV')){
       lookAcross=null;return
   }
   const f=min(1,(a.time+=dt)/a.duration),t=f*f*(3-2*f);
   yaw=turn(a.yaw,a.target,t);pitch=a.pitch+(a.down-a.pitch)*t;
   if(f===1)lookAcross=null
 }
 function lineBusy(){
   return mode!=='play'||ramble.active||leg||panShot.active||arrived||ready||pickup||activeCombat||threat||
     held('Aim')||held('Fire')||ads>.22||melee||queued>=clock||!!rounds.length||clock-firedAt<.62||
     steed.motion||saddleLine.active||leap.active||evade||reload||bandage||bash||bond.action||
     veil.pose||moment||keeper.work||ferry.active||!!guide.goal
 }
 function lineAction(){
    return southLine.beside(p)&&!lineBusy()?southLine.order(p,ride):''
 }
 function askBoatman(){
   const cmd=lineAction();if(!cmd)return false;
   switches.drop('KeyU');takeReins();manualPan=0;
   if(cmd==='下马系缆'){
       if(!changeSeat(false))storyUI.toast('退两步，到平处下马');
       return true
   }
   if(!southLine.act(p,yaw,ride,say))return false;
   // The player asked for the skiff. Bring the blue pennant and the
   // thrower's hand into frame. Movement or a glance cancels the turn.
   if(cmd==='招船'&&options.bob&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
       const aim=southLine.hand,dx=aim.x-p.x,dz=aim.z-p.z;
       const target=bearing(dx,dz),angle=abs(norm(target-yaw));
       const down=clamp(atan2(eye()-aim.y+.36,max(hypot(dx,dz),2)),.087,.45);
       if(angle>.095||abs(pitch-down)>.114)
         lookAcross={yaw,pitch,target,down,time:0,duration:clamp(.263+.233*angle,.388,.893)}
   }
   return true
 }
 // Finish here with the witness, without awarding supplies, a
 // bell shot, the box or a defence the player never attempted.
 function earlyLanding(){
   takeReins();guide.select(null);roadWind.hide();interrupt();
   task.moored=task.id===19?2:3;
   task.inStride=false;task.name='九洲南码头';task.caption='听船工说话';
   ready=false;arrived=true;delay=5.24;interact=1;timer=null;p.speed=0;
   target=lock=null;
   say('船工|药让个小公公端走了。我一瞧，他光着脚就往台阶上跑。',5.06)
 }
 const willow=makeShoreCall(T,layer,nav,streets,personFactory,sound,margin);
 function mayWhistle(){
    return willow.invite(p,clock)&&!southLine.beside(p)&&mode==='play'&&!ramble.active&&!arrived&&!ready&&!pickup&&
       !panShot.active&&!threat&&!activeCombat&&!rounds.length&&!melee&&!guide.goal&&
       !veil.pose&&!steed.motion&&!saddleLine.active&&!leap.active&&!evade&&!reload&&!bandage&&!bash&&
       !ferry.active&&!canMeet(true)&&!keeper.work&&!moment&&!held('Aim')&&!held('Fire')&&clock-firedAt>1.2
 }
 const paddock=makeEastPaddock(T,layer,nav,streets,personFactory,sound,veranda);
 const gateLeaves=makeGardenLeaves(outside,engine.palace);
 const guide=makeGardenTrail(nav,streets,path,engine.plan),panShot=makeGardenCrossing(T,journey,cam,nav,scene);
 const passage=makePassage({T,props,nav,path,streets,cam,sound,options,personFactory},journey);
 let hoofAt=-1;
 let seatEye=0,seatDelta=0,roadside='',slacken=false,bullet=null,buttHit=false,tapped=-1,gait=0,advantage=0;
 const handling=()=>{
    const op=gardenAction(task,leg,signals.aim?.hp);
    // Don't let the automatic half-second greeting consume the
    // choice beside the wounded guard. E is still immediate.
    if(op==='listen'&&task.id===0&&!leg&&cleared&&!ramble.active&&
       (task.byStone||task.ninth||shelter.near(p)))return 'tap';
    return task.detouring&&['pass','listen','look'].includes(op)?'tap':op
 };
 const gliding=()=>!task.evidence&&(task.flow||task.inStride);
 const observing=()=>['listen','look'].includes(handling());
 // Hearing an answer or noticing tracks does not occupy either hand.
 // Other interactions (including actual work, inspecting a prop or a
 // chapter ending) still own the trigger. Sample at press AND discharge.
 function workInHand(){
    if(!arrived&&!interact)return false;
    if(!task||leg||cut||moment||panShot.active||ferry.active||ford.active||
       task.evidence||task.lockRead||task.facingLake!=null||task.reading!=null)return true;
    return arrived?!task.canShoot:!observing()
 }
 // Reply without dragging the sight onto the speaker. A brief trigger
 // press may already have ended by the time we update the camera.
 function keepSight(){
    return (ready||arrived||interact>0)&&!workInHand()&&(arrived?task.canShoot:observing())&&
       (held('Aim')||ads>.09||held('Fire')||queued>=clock||!!secondPress||!!finishingPress||clock-firedAt<.79)
 }
 const inputLabel=()=>['tap','look','listen'].includes(handling())?'按 E　':'长按 E　';
 // One explicitly held rein. Releasing it (or losing permission) stops
 // motion until the next press. The oar uses Q independently on the lake.
 let looseRein=false;
 function takeReins(){
   if(looseRein)p.speed=0;
   looseRein=false;
   if(!ford.active)switches.drop('KeyQ')
 }
 function checkReins(){
   if(!looseRein)return;
   if(wandering()){takeReins();return}
   const info=roadState();
   if(!held('KeyQ')||!GardenRoad.allowed(info)){
     takeReins();storyUI.toast(GardenRoad.reason(info))
   }
 }
 // Collectibles update just their own pocket on the last checkpoint.
 // Neither a pickup nor changing a pre-departure choice saves a newer
 // injury, restores a shot, or changes the checkpoint position.
 function stash(bit,fromHome=false){
   const got=GardenParcel.add(pack.parcel,bit,fromHome);
   if(!got)return false;
   pack.parcel=got;
   if(bit===1)stock+=6;
   bundles.reset(chapter<2&&!range.active,got);
   const grant=before=>{
      const parcel=GardenParcel.add(before.parcel,bit,fromHome);
      return parcel?{...before,parcel,reserve:before.reserve+(bit===1?6:0)}:before
   };
   if(retryStats)retryStats.pack=grant(retryStats.pack);
   if(!fromHome&&!replay&&slot&&!slot.completed&&slot.index===index&&slot.leg===leg){
      slot={...slot,pack:grant(slot.pack)};writeSlot()
   }
   return true
 }
 function reachParcel(){
   if(mode!=='play'||chapter>1||range.active||abs(p.speed)>(ride?4.85:4.25)||saddleLine.active||
      kneeling||melee||moment||arrived||reload||steed.motion||leap.active||evade||veil.pose||
      bandage||pickup||bash||ready||held('Aim')||held('Fire')||bond.action||handsFull()||
      keeper.key||keeper.work||theatre.gift||crossingWatch.action||passage.visit?.available||
      canRest()||canMeet()||canMeet(true)||guide.waiting&&guide.goal&&!guide.mark)return null;
   return bundles.nearby(p,ride?3.03:2.82)
 }
 function takeParcel(){
   const item=reachParcel();
   if(!item||!stash(item.bit))return false;
   if(guide.mark?.name===item.name)guide.cancel(p,step);
   takeReins();switches.drop('KeyU');sound.play('rustle');
   storyUI.toast(item.bit===1?'纸药包　·　备弹多了六发':item.bit===2?'系上护心镜　·　能抵一枪':'袖里有炒豆　·　带给枣红');
   if(!activeCombat&&!threat)say('顺子|'+item.line,3.4);
   return true
 }
 // Collect from the actual ground contact. A main E / tap prompt may
 // coexist with the optional U action, even at a clue or a doorway.
 function reachWork(){
   if(mode!=='play'||range.active||arrived&&!task.partingItem||ready&&task.releaseSupport||saddleLine.active||kneeling||parry||
      moment||reload||steed.motion||leap.active||evade||veil.pose||bandage||pickup||bash||handsFull()||
      held('Aim')||held('Fire')||bond.action||keeper.key||keeper.work||crossingWatch.action||
      passage.visit?.available||abs(p.speed)>(ride?4.7:4.4))return null;
   const row=raiders.retrieve(p,ride?3.45:3.21);
   return arrived&&row!==task.partingItem?null:row
 }
 function meetShoe(){
   if(mode!=='play'||range.active||ford.active||ferry.active||ferry.ashore||
     arrived||ready&&task.releaseSupport||saddleLine.active||kneeling||parry||
     moment||reload||steed.motion||leap.active||evade||veil.pose||bandage||pickup||bash||handsFull()||
     held('Aim')||held('Fire')||bond.action||keeper.key||keeper.work||crossingWatch.action||
     royal.question||theatre.gift||passage.visit?.available)return null;
   return errand.offer(p,pack.shoe,!activeCombat&&!threat&&!melee&&!mayDisarm(),abs(p.speed)>(ride?5.7:4.8))
 }
 function tellShoe(who){
   const reply=errand.talk(who,pack.shoe);
   if(!reply)return false;
   if(reply.next)margin({shoe:reply.next});
   if(guide.mark?.shoe===who)guide.cancel(p,step);
   takeReins();switches.drop('KeyU');
   if(reply.cue)storyUI.toast(reply.cue);
   if(!activeCombat&&!threat&&!royal.question)say(reply.line,who==='hail'?2.6:5.76,true);
   return true
 }
 function calmTea(){
   return ramble.active&&mode==='play'&&!ferry.active&&!ferry.ashore&&!activeCombat&&!melee&&!threat&&!rounds.length&&
      !steed.motion&&!leap.active&&!evade&&!veil.pose&&!bandage&&!pickup&&!handsFull()&&!parry&&
      !bond.action&&!saddleLine.active&&!held('Aim')&&!held('Fire')&&!bash&&!reload&&ads<.15&&
      queued<clock&&clock-firedAt>3&&clock-lastVolley>2.42
 }
 function westQuiet(){
    return calmTea()&&!draw&&!kettle.busy&&!keeper.work&&!eaves.working&&!dressingCue&&
       !cut&&!moment&&!range.active&&!interact&&!held('KeyE')&&abs(p.speed)<(ride?4.43:3.47)
 }
 function westPrompt(){
    if(!ramble.active||ramble.trial||!elder.near(p,8.46)||!westQuiet())return '';
    return elder.prompt(p,yaw,ride,ramble,pack)
 }
 function freeWest(order){
    return order&&['松两下手','说起杨九','接纸药包','拾纸药包','报平安','问老兵','给他看刻痕'].includes(order)
 }
 function oldReply(action){
    if(!action)return;
    if(action.gift){
       stock+=6;
       const tied=options.difficulty!==2&&ramble.tie('west');
       storyUI.toast(tied?'备弹 +6　·　袖里备好一包快装':'接过纸药包　·　备弹 +6')
    }
    if(action.fell)storyUI.toast('纸药包落在草上　·　走近可以捡');
    if(action.line)say(action.line,action.gift?3.17:2.63);
    quietBank(true)
 }
 // If the other hand can dress a wound or stroke the horse's neck,
 // leave its hold action in place and let U carry the message.
 function paperCue(){
    const order=westPrompt();
    if(!freeWest(order))return '';
    return order==='说起杨九'?'提杨九':order==='给他看刻痕'?'看刻痕':order==='松两下手'?'手势':order==='接纸药包'?'接药包':order==='拾纸药包'?'拾药包':order
 }
 function paperBeside(){
    return offerBandage()||careHint||ready||carrying()
 }
 function signalWest(){
    const order=westPrompt();
    if(!freeWest(order))return false;
    const act=elder.start(clock,ride,ramble,pack,p,yaw,eye());
    if(!act)return false;
    takeReins();switches.drop('KeyU');
    if(guide.mark?.name===GardenRamble.bank.name)guide.cancel(p,step);
    oldReply(act);return true
 }
 function waitWest(dt){
    if(!dt||!ramble.active||ramble.trial||mode!=='play')return;
    const near=elder.near(p,52);
    const danger=near&&(clock-firedAt<2.72||clock-lastVolley<1.77||
      threat||activeCombat||melee||held('Aim')&&elder.near(p,11));
    oldReply(elder.tick(dt,clock,p,yaw,ride,ramble,pack,near&&westQuiet(),danger,!captionTime&&!guide.waiting,eye()))
 }
 function kiteByHand(){
    if(!ramble.active||ramble.trial||ride||!calmTea()||abs(p.speed)>3.15||
       skipping?.flying||kettle.busy||held('KeyJ')||keeper.work)return null;
    return swallow.offer(p,ramble.oars)
 }
 function holdThread(code){
    if(!kiteByHand())return false;
    const got=swallow.act(p,ramble.oars,code);
    if(!got)return true;
    switches.drop(code);takeReins();manualPan=0;
    if(guide.mark?.name===swallow.site.name)guide.cancel(p,step);
    quietBank(true);
    if(got.line)say(got.line,3.63,true);
    if(options.bob&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
       teaLook={kite:true,age:0,knots:got.verb.endsWith('线头'),yaw,pitch};
    return true
 }
 function reachUmbrella(){
    if(!calmTea()||ride||abs(p.speed)>3)return null;
    return eaves.offer(p,ramble.oars)
 }
 function lendShade(){
    if(!reachUmbrella()||!eaves.begin(p,ramble.oars))return false;
    takeReins();switches.drop('KeyU');
    if(guide.mark?.name===eaves.site.name)guide.cancel(p,step);
    return true
 }
 function seeEaves(dt){
    if(!ramble.active)return;
    const before=ramble.oars.rain,quiet=calmTea()&&!ride;
    const line=eaves.tick(p,clock,dt,ramble.oars,quiet,!captionTime);
    if(before!==ramble.oars.rain)quietBank(true);
    if(line&&quiet)say(line,4.41,true)
 }
 function meetTea(){
    if(!calmTea()||abs(p.speed)>(ride?4.71:3.1))return null;
    return kettle.ask(p,ride,ramble.tea,crouch)
 }
 // A first drink or a map stop deliberately chosen at the umbrellas
 // can invite a glance. No camera change on simply passing the pavilion.
 // Animate the normal angles, so a hand on the mouse takes over at once.
 let teaLook=null;
 function faceShade(){
   if(ride||!calmTea()||!eaves.offer(p,ramble.oars)||!options.bob||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   const o=eaves.view(),d=dist(p,o.x,o.z),offset=fps?0:min(.34,atan2(.71,d));
   const heading=bearing(o.x-p.x,o.z-p.z)-offset;
   const to=clamp(atan2(eye()-o.y+(fps?0:.18),max(1.55,d)),-.23,.52);
   const angle=abs(norm(heading-yaw));
   if(angle>.066||abs(to-pitch)>.06)
      teaLook={shade:true,wait:.32,yaw,pitch,heading,to,age:0,span:clamp(.25+.29*angle,.32,.8)}
 }
 function settleAtCounter(dt){
    if(!teaLook)return;
    if(teaLook.shade&&teaLook.wait>0){
       teaLook.wait-=dt;
       if(!calmTea()||ride||guide.mark){teaLook=null;return}
       if(abs(p.speed)>.68)return;
       teaLook.wait=0
    }
    if(teaLook.kite){
       const f=teaLook;
       if(!options.bob||manualPan||!kiteByHand()||abs(p.speed)>.71||
          held('ArrowLeft')||held('ArrowRight')||held('KeyA')||held('KeyD')||
          held('KeyW')||held('KeyS')||held('ArrowUp')||held('ArrowDown')||held('KeyV')){
          teaLook=null;return
       }
       f.age+=dt;
       const o=swallow.view(),near=1-clamp((o.y-nav.floor(p.x,p.z)-1.84)*1.3,0,1);
       if(near>0){
          const fwd=near*(f.knots?.887:cam.aspect<.9?.18:.53);
          o.x+=(GardenSwallow.X-.426-o.x)*fwd;
          o.z+=(GardenSwallow.Z+.046-o.z)*fwd;
          o.y+=(nav.floor(p.x,p.z)+(f.knots?1.031:1.273)-o.y)*fwd
       }
       const d=dist(p,o.x,o.z);
       const a=bearing(o.x-p.x,o.z-p.z),v=clamp(atan2(eye()-o.y+(fps?0:.45),d+(fps?0:1.74)),-.93,.51);
       const angle=abs(norm(a-yaw));
       const gain=min(1,f.age*3.7);
       yaw+=clamp(norm(a-yaw),-.32,.32)*gain*(1-exp(-dt*6.42));
       pitch+=(v-pitch)*gain*(1-exp(-dt*4.87));
       if(f.age>7.69||!swallow.moving()&&f.age>1.7&&angle<.1)teaLook=null;
       return
    }
    const leave=teaLook.shade?ride||!!guide.mark||!eaves.moving&&!reachUmbrella():!kettle.busy||manualPan;
    if(leave||!options.bob||!calmTea()||Math.abs(p.speed)>.71||
       held('ArrowLeft')||held('ArrowRight')||held('KeyA')||held('KeyD')||
       held('KeyW')||held('KeyS')||held('ArrowUp')||held('ArrowDown')||held('KeyV')){
       teaLook=null;return
    }
    const v=teaLook;
    v.age+=dt;
    const f=min(1,v.age/v.span),w=f*f*(3-2*f);
    yaw=turn(v.yaw,v.heading,w);pitch=v.pitch+(v.to-v.pitch)*w;
    if(f===1)teaLook=null
 }
 function counterView(o){
    const d=dist(p,o.x,o.z),offset=fps?0:min(.39,atan2(.71,d));
    return {heading:bearing(o.x-p.x,o.z-p.z)-offset,
      to:clamp(atan2(eye()-nav.floor(o.x,o.z)-1.21+(fps?0:.18),max(d,1.62)),-.17,.6)}
 }
 function taste(){
    if(held('KeyE')&&canBind())return false;
    const choice=meetTea();
    if(!choice||!kettle.start(p,ride,ramble.tea,crouch))return false;
    takeReins();switches.drop('KeyU');
    if(guide.mark?.tea===choice.bit)guide.cancel(p,step);
    teaLook=null;
    if(choice.act==='drink'&&options.bob&&!manualPan){
       const o=GardenTea.stands.find(s=>s.bit===choice.bit);
       const {heading,to}=counterView(o);
       const angle=abs(norm(heading-yaw));
       if(angle>.205||abs(to-pitch)>.184)
          teaLook={yaw,pitch,heading,to,age:0,span:clamp(.3+.255*angle,.37,.91)}
    }
    return true
 }
 // Let the player crouch eight metres away and wait. Lower the eyes
 // just once as the hand goes out. Work in the player's own angles, so
 // a look gesture can take over without jumping back to the horizon.
 let noseLook=null;
 function dipToRice(dt){
    const hand=greetingDog(),paused=!fps||manualPan||!options.bob||!calmTea()||ride||teaLook||
      held('ArrowUp')||held('ArrowDown')||held('ArrowRight')||held('ArrowLeft');
    if(!noseLook){
       if(!hand)return;
       if(paused||pitch<-.22||matchMedia('(prefers-reduced-motion: reduce)').matches){
          noseLook={skip:true};return
       }
       const q=hand.grip,x=q.x-p.x,z=q.z-p.z;
       const to=clamp(atan2(eye()-q.y,hypot(x,z))-.045,.02,1.04);
       const side=clamp(norm(bearing(x,z)-yaw),-.29,.29);
       noseLook={time:0,pitch,yaw,to,side}
    }
    const f=noseLook;
    if(paused||f.skip){
       noseLook=hand?{skip:true}:null;
       return
    }
    if(!hand&&f.time<=0){noseLook=null;return}
    f.time=clamp(f.time+dt*(hand?1.46:-1.99),0,1);
    const w=f.time*f.time*(3-2*f.time);
    pitch=f.pitch+(f.to-f.pitch)*w;yaw=norm(f.yaw+f.side*w);
    if(!f.time)noseLook=null
 }
 function meetRice(dt){
   if(!ramble.active||ferry.active||ferry.ashore)return;
   const voice=rice.tick(p,clock,dt,ramble.tea,{
      ride,crouch,yaw,quiet:calmTea(),work:kettle.busy||steed.motion||bond.action,
      aim:held('Aim')||held('Fire'),shot:clock-firedAt<.72||clock-lastVolley<1.12,
      hear:!captionTime&&!royal.question&&!kettle.speaking
   });
   dipToRice(dt);
   if(voice)say(voice,3.71)
 }
 function serveTea(dt){
   if(!ramble.active)return;
   const q=ramble.tea;
   const result=kettle.tick(p,clock,dt,q,{
      ride,yaw,aim:held('Aim')||held('Fire'),quiet:!ferry.active&&calmTea(),
      hear:!ferry.active&&!captionTime&&!royal.question&&!kettle.speaking,shot:clock-firedAt<1.64||clock-lastVolley<1.57
   });
   settleAtCounter(dt);
   if(!result)return;
   const {line,act,value}=result;
   if(result.cue&&!activeCombat&&!threat&&!held('Aim')&&!held('Fire'))storyUI.toast(result.cue);
   if(value){
      Object.assign(q,value);
      if(act==='drink'){
         const gift=GardenTea.provision(q,options.difficulty,p.hp,stock,pack.cloth);
         p.hp=gift.hp;stock=gift.stock;pack.cloth=gift.cloth;q.rounds=gift.rounds;
         const tied=options.difficulty!==2&&ramble.tie('tea');
         stamina=1;storyUI.toast(gift.tip+(tied?'　·　快装一包':''))
      }
      if(act==='take')storyUI.toast('怀里揣着豁口碗　·　渡口能锔，东石桥能还');
      if(act==='fix')storyUI.toast('缺口碗　·　添了一枚铜钉');
      if(act==='give')storyUI.toast('碗回到了柳荫下');
      if(q.visit===GardenTinker.ready)storyUI.toast('铜匠收摊了　·　舆图可寻他');
      if(act==='patch'||act==='turn')storyUI.toast(act==='patch'?'封住了裂纹，留着豁口':'把圆的一面留给小宁');
      quietBank(true)
   }
   if(line)say(line,act?5.45:3.57,true)
 }
 function passShoe(){
   const item=meetShoe();
   return item&&tellShoe(item.who)
 }
 function sendShoe(dt){
   if(range.active||ford.active)return;
   const show=!ferry.active&&!ferry.ashore;
   const canHear=show&&!captionTime&&!royal.question&&!activeCombat&&!threat&&!melee&&!steed.motion&&!veil.pose;
   const result=errand.tick(p,clock,dt,pack.shoe,{show,canHear,yaw,aim:held('Aim')||held('Fire'),report:clock-firedAt<1.6||clock-lastVolley<1.44});
   if(result.next){
      if(result.write)margin({shoe:result.next});
      else pack.shoe=result.next
   }
   if(result.line)say(result.line,result.delivered?5.1:3.53);
   if(result.delivered&&canHear)storyUI.toast('毛豆到了　·　鞋挂在御河的摊前了')
 }
 function takeWork(){
   const row=reachWork();
   if(row?.kind==='stare')return !!raiders.releaseTo(p,ride?3.45:3.21)&&tellShoe('fish');
   const extra=row&&GardenAlbum.grant(pack,row);
   if(!extra)return false;
   const fold=!!row.key,full=!fold&&pack.cloth>=10;
   if(!raiders.releaseTo(p,ride?3.45:3.21))return false;
   takeReins();switches.drop('KeyU');
   if(guide.mark?.art===row.code)guide.cancel(p,step);
   Object.assign(pack,extra);
   const add=prior=>({...prior,...GardenAlbum.grant(prior,row)});
   if(retryStats)retryStats.pack=add(retryStats.pack);
   if(!replay&&slot&&!slot.completed&&slot.index===index&&slot.leg===leg){
      slot={...slot,pack:add(slot.pack)};writeSlot()
   }
   sound.play('rustle');
   storyUI.toast(fold?'《'+row.title+'》　·　手记里能展卷':full?'金边红绸　·　布袋已经满了':'金边红绸　·　多了一条裹伤布');
   // The line about the next place is still playing on arrival.
   // The book keeps the remark about the drawing for later.
   if(!arrived&&!activeCombat&&!threat&&!royal.question){
     if(fold)say('顺子|'+row.hint,4.35,true);
     else if(!full)say('顺子|这么好的绸子，撕开还能救个人。',3.25,true)
   }
   return true
 }
 function pictureSites(){return raiders.site().concat(GardenAlbum.book(pack).map(GardenAlbum.target),errand.sites(pack.shoe),GardenApricot.site(pack))}
 function shareFeed(){
   if(kettle.busy||kettle.speaking&&kettle.near(p,ride))return;
   if(!GardenParcel.ready(pack.parcel,4)||(!ride&&!steed.near(p))||steed.motion||activeCombat||threat||
      abs(p.speed)>1.1||held('Aim')||held('Fire')||reload||moment||ready||arrived||bond.action||captionTime>0)return;
   pack.parcel=GardenParcel.draw(pack.parcel,4);
   bond.roasted();sound.play('snort');
   storyUI.toast('枣红认出豆香　·　更愿意应哨了');
   say('顺子|慢点儿吃，袖口也给你啃下来了。',3.65)
 }
 function margin(extra){
   Object.assign(pack,extra);
   if(retryStats)retryStats.pack={...retryStats.pack,...extra};
   if(!replay&&slot&&!slot.completed&&slot.index===index&&slot.leg===leg){
     slot={...slot,pack:{...slot.pack,...extra}};writeSlot()
   }
 }
 function writeWatch(dial){
   margin({dial});
   if(GardenWestBridge.keeps(dial)){
     watchAt=clock;storyUI.toast(options.difficulty===2?'慢一刻的表　·　收进怀里':'跟上表声　·　屏息多半秒');
   }else if(!dial.includes('/'))
     storyUI.toast('西桥'+(dial==='luo'?'北岸 · 成安':'南岸 · 罗平')+'　·　手记里可找路')
 }
 const paper=GardenInk.observer();
 const pit=makeGardenApricot(T,layer,nav);
 let listeningForHooves=0;
 function offerPit(){
   if(pack.apricot||!canReadRoad()||ride||melee||reload||bash||
      keeper.work||keeper.key||crossingWatch.action||passage.visit?.available||royal.question||
      bandage||parry||evade||handsFull()||bond.action||held('Aim')||held('Fire')||p.speed>6.4||
      !pit.near(p,2.78)||mayDisarm()||mayCallEarly()||canCallGuard()||canShowSign())return null;
   return GardenApricot.title
 }
 function takePit(){
   if(!offerPit())return false;
   takeReins();switches.drop('KeyU');
   margin({apricot:'pit'});
   if(guide.mark?.pit)guide.cancel(p,step);
   pit.tick(p,true,true);
   sound.play('rustle');
   storyUI.toast(storyUI.touching?'杏核哨　·　叫马时用，手记里能翻看':'杏核哨　·　X 唤马，N 马嘶');
   if(options.inner&&!captionTime&&!activeCombat&&!threat)
      say(pack.willow==='call'?'顺子|还漏风。田叔一听就知道是我。':
          '顺子|磨了一个夏天才通的。枣红那会儿才这么高。',4.52,true);
   return true
 }
 function mindPit(){
   pit.tick(p,pack.apricot,!range.active&&!ford.active&&!ferry.active&&!ferry.ashore);
   if(listeningForHooves){
      if(pack.apricot!=='pit'||clock>listeningForHooves||steed.away||ride)listeningForHooves=0;
      else if(steed.near(p)){
         listeningForHooves=0;margin({apricot:'home'});
         if(options.inner&&!captionTime&&!royal.question&&!activeCombat)
            say('顺子|这儿呢，枣红。别啃那根绳。',3.15,true)
      }
   }
   if(!canReadRoad()||pack.apricot||ride||captionTime||timer!==null||royal.question||
      threat||melee||activeCombat||reload||bond.action||holdsPitBack()||offerPit())return;
   const hint=pit.hint(p,pack);
   if(hint&&options.inner)storyUI.toast(hint)
 }
 function holdsPitBack(){return held('Aim')||held('Fire')||held('KeyE')||clock-firedAt<3}
 // Writing in the margin must not bank ammunition, restore health,
 // advance a checkpoint, change its mount or overwrite a rehearsal.
 function noticeGarden(dt){
   const quiet=canReadRoad()&&timer===null&&!activeCombat&&!threat&&!melee&&!reload&&!bandage&&
      !aimed&&!held('Aim')&&!held('Fire')&&(!held('KeyE')||supporting())&&!ads&&!task.busy&&
      !bond.action&&!bond.scared&&!royal.faint&&!royal.sliding&&!royal.care&&
      !guarding()&&!looseRein&&!leap.active&&!evade&&clock-firedAt>3&&p.hp>0;
   const beside=ride||steed.phase==='follow'&&dist(p,steed.horse.x,steed.horse.z)<7;
   // A crouching escort can have a question queued until he stands
   // again. Recognise the view quietly, without stealing his reply.
   const silent=!!(captionTime||royal.question);
   const note=paper.tick(dt,p,pack,quiet,taken?2:beside?1:0);
   if(!note)return;
   const ink=(pack.ink||'')+note.key+note.mode;
   margin({ink});
   if(options.inner){
     const match=GardenAlbum.book(pack).find(q=>q.key===note.key);
     if(match){
       storyUI.toast('跟画里一样　·　《'+match.title+'》');
       if(!silent)say('顺子|'+match.after,6.8,true);
       return
     }
     if(!silent)say('顺子|'+note.words,5.6,true);
     storyUI.toast(note.place+'　·　记在手记的纸背上')
   }
 }
 const roadWind=makeRoadWind(T,layer,nav,sound,options);
 function canReadRoad(){
   return mode==='play'&&!cut&&!moment&&!panShot.active&&!ford.active&&!range.active&&
     !arrived&&!pickup&&!kneeling&&!steed.motion&&!leap.air&&!ready&&!veil.pose
 }
 function roadReading(road){
   if(wandering()||!canReadRoad()){roadWind.hide();return null}
   if(roadWind.until<=clock){roadWind.hideFrame();return ''}
   roadWind.paint(clock,p,road,ride,ads);
   if(roadWind.turningPoint)return '拐角到了　·　向'+roadWind.turningPoint+'看';
   const words=guide.readGround(p,yaw,step,task,tracks.signs);
   if(!words.includes('　'))return words;
   // First turn to face the track. Two opposite directions in one
   // sentence are particularly hard to use in a narrow doorway.
   const tip=abs(road.arrow)>.34?!threat&&!roadWind.turning?'长按辨路转身':'':road.bend;
   return tip?words+'  ·  '+tip:words
 }
 function roadState(){
   return {ride,familiar:ramble.active?!!guide.mark:task.familiar,access:!!options.access,combat:activeCombat||threat||rounds.length>0,
     stealth:!cleared&&(silent||task.siegeMode==='slip')||crouch||!!veil.pose,
     armed:held('Aim')||held('Fire')||!!(reload||bash),air:leap.active,
     fire:task.obj==='fuse'&&!task.extinguished||!!task.breakaway||earBack,panic:bond.scared,
     loud:clock-firedAt<6||clock-lastVolley<6||pursuit>=55,
     post:crossingWatch.gate||!cleared&&foes.some(e=>e.hp&&(e.alarm||dist(p,e.x,e.z)<64)),
     action:!!(kneeling||arrived||ready||pickup||interact||bandage||steed.motion||ford.active||range.active||panShot.active)
   }
 }
 const furnish=makeHallFittings(T,options);
 const throne=createThrone(T,layer,nav,king,path,furnish,true);
 const rout=makeRout(T,layer,nav,personFactory,path,{cam,streets,sound,actors,clearShot});
 const ford=makeFuhai(T,scene,cam,nav,sound,options,(x,z,power)=>dusk.glare(x,z,power),actors.gun);
 const ferry=makeGardenFerry(T,engine,nav,streets,sound,options,king,wick=>margin({wick}),()=>swallow.status());
 const lamplighter=GardenLampman.create(T,layer,nav,field,sound);
 const errand=makeShoeErrand(T,layer,nav,streets,field,raiders,sound);
 const kettle=GardenTea.create(T,layer,nav,streets,field,sound);
 const elder=GardenRamble.oldSoldier(T,layer,field,nav,streets);
 const rice=GardenBridgeDog.create(T,layer,nav,streets);
 const eaves=makeGardenEaves(T,scene,nav,sound);
 const swallow=makeGardenSwallow(T,scene,nav);
 const crossingWatch=makeGardenStart(T,scene,nav,sound,personFactory);
 const stagecraft=makeGardenStage(T,layer,cam,nav,path,{options,actors,field,king,rout,throne,pillion,rider,horse,foot,ford,gun,tracks,props,crowd,personFactory,sound,houseNight,courser:passage.courser});
 let moment=null,firstBeat=0;
 function markMoment(ch,v){
   const k=ch-1;
   pack.moments=pack.moments.slice(0,k)+v+pack.moments.slice(k+1);
   if(GARDEN_REMINDERS[k][4]&&task.id===GARDEN_REMINDERS[k][0])recall()
 }
 function clearMoment(){
   if(!moment)return;
   if(moment.state.kind==='murmur')sound.whisper(null);
   stagecraft.clear();moment=null;resetInput();storyUI.moment(null);
   markerLayer.hidden=mode!=='play';vfx.reset();pitch=.124;manualPan=0;
   queued=tapped=-1;interact=0
 }
 function canRest(){
   return task.id===225&&!leg&&taken&&!task.ashore&&!moment&&!activeCombat&&!threat&&!rounds.length&&!ready&&!arrived&&
     !steed.motion&&!leap.active&&!kneeling&&!veil.pose&&!royal.faint&&!panShot.active&&!bandage&&!royal.care&&
     !reload&&clock-firedAt>4&&(ride||steed.near(p))&&dist(p,2046,966)<13.6
 }
 function stopByWater(){
   const settle=()=>startMoment(19,'bank');
   if(!ride)settle();
   else if(!changeSeat(false,settle))storyUI.toast('再走两步，到平处下马')
 }
 function startMoment(ch,scene=''){
   endApproach();
   moment=GardenMoments.create(ch,{inner:()=>!!options.inner,ashore:scene==='bank',opening:scene==='musket',tooth:pack.tooth,ride,loaded:clip[weapon]>0,fire:()=>discharge('wall'),hp:p.hp,cloth:pack.cloth,safe,kills,helped:task.helped,seen:!!task.exposed||pack.shots>(retryStats?.pack?.shots??pack.shots),
     knowsCourser:ch===12&&task.id===145&&advantage===1,
     hand:royal.snapshot().hand,rung:task.rung,solved:task.wonTrial,shutter:task.closedSlot,jar:task.jar,
     shard:ch===9&&['2','3'].includes(pack.moments?.[7]),get sign(){return options.captions||!options.sound}});
   // Leave room for the two banks, and for the boots above the water.
   moment.state.listening=['hoofback','lantern','knock','reeds','porcelain','unclench','murmur','token','yes'].includes(moment.state.kind);
   if(moment.state.listening)sound.hush?.();
   ear.clear();roadWind.hide();interrupt();takeReins();p.speed=0;resetInput();target=lock=null;ready=false;
   pendingCaption='';captionTime=0;caption.hidden=true;markerLayer.hidden=alert.hidden=true;signals.tag(cam,false);
   ads=flash=0;vfx.reset();preferences.stop();
   moment.tick(0,held);
   stagecraft.begin(moment.state,task,p);
   stagecraft.frame(moment.state,clock,p,0);
   storyUI.moment(moment.state);sceneWords(moment.state);
   if(moment.state.line)preferences.read(moment.state.line)
 }
 function momentFrame(dt){
   const m=moment.state;
   if(m.kind==='latch'&&parallel&&coda&&!m.prepared){
     lastRide??=prepareLastRide(T,engine,{coda});
     m.prepared=lastRide.next().done
   }
   if(m.kind==='teacup'&&m.phase==='reach'&&!task.staged)
     task.staged=stagecraft.prepare(task,GARDEN_ACTIONS[1],renderer);
   if(m.done&&arrived){
     if(m.ch!==24&&(delay-=dt)>0){
       if(m.kind==='knock')moment.tick(dt,held,(name,x,z)=>sound.play(name,x,{back:z}));
       stagecraft.frame(m,clock,p,dt);return
     }
     // The chapter leaf borrows this last frame. Keep both riders and
     // the barricade until prepare() retires them on leaving the leaf.
     if((m.kind==='flank'||m.kind==='yes')&&index+1===chapters[chapter].limit)storyUI.moment(null);
     else clearMoment();
     nextTask();return
   }
   moment.tick(dt,held,(name,x,z)=>sound.play(name,x,{back:z}));
   if(m.kind==='murmur')sound.whisper(m);
   if(options.toggle)switches.scene(m);
   if(m.kind==='musket'&&m.done){
     clearMoment();pitch=.098;
     pose(.016);camera(.016,true);announce();updateHud();return
   }
   if(m.kind==='bank'){
     // No pursuit, combat, errands or new rewards on the bank.
     bond.tick(dt,{speed:0,ride:false,rest:true});
     bond.tend('drink',dt,m.drink>.72&&!m.done);
     if(!m.cared&&royal.rest(dt,!m.done&&m.sit===1,false,0,chapter))m.cared=true;
     if(m.done){
       clearMoment();task.ashore=true;
       camera(.016,true);pose(.016);updateHud();return
     }
   }
   if(!m.done){
     stagecraft.frame(m,clock+(m.kind==='bank'?m.time:0),p,dt);
     if(m.silent&&m.spoken)preferences.stop();
     if(m.spoken&&m.line&&!m.silent)preferences.read(m.line);
     if(m.thinking)preferences.read(m.thinking,true);
     storyUI.moment(m);sceneWords(m);
     if(!m.silent&&!m.listening&&m.kind!=='bank')sound.tick(dt,false);
     renderer.shadowMap.needsUpdate=true;return
   }
   markMoment(m.ch,m.choice);task.performed=true;
   if([2,4].includes(m.ch))task.rung=true;
   if(m.ch===15){
      royal.hand(m.choice===1);
      // A sentry left on patrol at the threshold has had the whole
      // reunion to pass. Keep actual casualties where they fell.
      for(const team of [foes,rearGuard])for(const e of team){
        if(e.departure!=null)e.retired=true
      }
   }
   if(m.ch===16)royal.protectedOnce(chapter);
   if(m.ch===17&&m.failures)royal.pull();
   if(m.ch===18){
     if(pack.cloth>0)pack.cloth--;
     royal.quiet()
   }
   if(m.ch===19){pursuit=max(0,pursuit-16);advantage=1}
   if(m.kind==='porter'){
     // The lock was inspected before joining the file. Do not cut
     // back through it now that the box has reached the landing.
     finishTask();delay=.88;
     m.line=m.hint=m.handHint='';m.keys=[];storyUI.moment(m);return
   }
   if(['unclench','murmur','knock','reeds','flank','teacup','yes'].includes(m.kind)){
     // Keep the hand in view for the existing last line. The field
     // caption layer (and all of its markers) stays behind this shot.
     finishTask();
     caption.hidden=true;captionTime=0;
     if(m.kind==='flank')delay=Math.max(delay,2.78);
     if(m.kind==='knock'||m.kind==='teacup'){
       delay=2.43
     }
     if(m.kind==='reeds'){
       delay=2.53
     }
     if(m.kind==='murmur'){
       sound.whisper(null);
       // This last line is already presented in the close shot.
       delay=max(delay,3.25)
     }
     m.line=task.line.replace('|','　');m.hint='';m.keys=[];m.handHint='';
     storyUI.moment(m);remember(task.line);pendingCaption='';
     return
   }
   if(m.ch===22&&m.failures)pursuit=min(100,pursuit+16);
   if(m.ch===24){
     arrived=true;ride=false;marks++;weapon='pistol';return
   }
   if(m.kind==='circle'){
     // Once through the temporary screen, the route doubles back along
     // the palace wall. Face the path out, not the old approach bearing.
     const [x,z]=path[task.i+1];
     yaw=p.dir=bearing(x-p.x,z-p.z);manualPan=0
   }
   clearMoment();camera(.01,true);pose(.01);finishTask();
   if(mode==='play'&&!moment&&!panShot.active&&!ford.active)updateHud()
 }
 function waitingMoment(){
   const ch=chapter+1,entry=GARDEN_ACTIONS[ch];
   return !leg&&!arrived&&!task.performed&&entry&&entry[0]===task.id&&entry[1]!=='oar'
 }
 let reveal=0,lastStand=false;
 const oldSoles=makeGardenOldSoles(T,nav,streets,layer);
 const shelter=makeFallenGuard(T,layer,nav,personFactory,journey,streets,field.shadow,actors.shortArm);
 const veil=GardenVigil.veil(),shard=makeDistraction(T,layer,nav,streets);
 const dressing=makeGardenDressing(T,layer,nav,streets,clearShot,(a,b)=>vfx.blocked(a,b));
 const appeal=makeAppeal(T,foot,veil);
 const braceShade=new T.Group();layer.add(braceShade);braceShade.visible=false;
 field.shadow(braceShade,0,0,.91,1.18);
 const palmShade=[-1,1].map(s=>field.shadow(braceShade,.247*s,.592,.27,.39));
 const lowStep=makeLowStance(T,foot,nav),lowSeat=makeLowStance(T,king,nav,true);
 const woundedArm=makeWoundedArm(T,foot,field.linen(foot.g));
 let saddleWrap;
 let resting=null,low=0,settled=0,underHoof=null;
 let throwAt=0,neighAt=0,stepsAt=0;
 let skipping=null;
 const shoreBeat=GardenOars.onBank((pan,beat)=>sound.play('woodReply',pan,{beat}));
 function hearWater(dt){
   const quiet=ramble.active&&!ride&&!activeCombat&&!threat&&!melee&&!ferry.active&&
     !kettle.busy&&!eaves.working&&!veil.pose&&!keeper.work&&!reload&&
     !held('Fire')&&!held('Aim')&&clock-firedAt>1.2&&!skipping?.winding;
   const heard=shoreBeat.tick(dt,p,yaw,ferry.berth,quiet,captionTime<=0);
   if(heard&&ramble.rememberRipple(heard))quietBank(true)
 }
 function canSkip(){
   if(!ramble.active||ride||activeCombat||melee||threat||rounds.length||
      mode!=='play'||ferry.active||arrived||moment||cut||kneeling||keeper.work||kettle.busy||
      eaves.working||steed.motion||leap.active||evade||veil.pose||bandage||pickup||handsFull()||
      parry||bond.action||saddleLine.active||held('Aim')||held('Fire')||bash||reload||
      ads>.15||clock-firedAt<1.12||p.hp<=0||outside.waterDistance(p.x,p.z)>7)return false;
   skipping??=makeSkipper(T,layer,outside,engine.top,shotReach,sound);
   return skipping.offered(p,yaw)
 }
 function chipFrame(dt){
   if(!skipping)return;
   if(skipping.winding&&!canSkip())skipping.cancel();
   const result=skipping.tick(dt,p,yaw);
   if(!result)return;
   const {stop,hops,travel}=result;
   if(stop)callOut('china',result);
   const record=ramble.skim(hops,travel);
   if(record)quietBank(true);
   if(activeCombat||threat||held('Aim')||held('Fire'))return;
   if(!hops){
     skipping.announce(stop?'碰到'+(stop==='hull'?'船舷':stop==='plank'?'跳板':'岸边')+'了　·　换个方向':'沉了　·　视线抬高些');
     return
   }
   if(!stop)shoreBeat.listen(skipping.status().trail,ferry.berth,p,ramble.reprise);
   skipping.announce(hops+' 跳　·　'+travel.toFixed(1)+' 米'+(record?'　·　新纪录':''))
 }
 const vfx=typeof makeBattleEffects==='function'?makeBattleEffects(T,scene,nav,cam,sound,options):null;
 const coda=typeof makeCoda==='function'?makeCoda(T,engine,sound,options):null;
 let intel=false,pursuit=0,shield=0,shieldRest=0,shieldPose=0,bandage=0,loadTotal=0,loadCue=-1,loadStop='',loadUntil=0,pack=gardenRecord();
 let fresh=false,replay=false,backup=null;
 const ledger=makeCampaignStorage(KEY,LAYOUT);
 let lean=0,found=0,deferredLoad=false,revealing=0,retryStats=null,healFx=0;
 let mode='intro',best=0,slot=null,storyUI,task,chapter=0,index=0,p={},at=0,step=1,wave=0,foes=[],elapsed=0,clock=0,
     target=null,lock=null,activeCombat=false,cleared=false,flash=0,taken=false,notice='',pickup=0,
     yaw=0,pitch=.092,boom=4,hStep=0,manualPan=0,pressLock=false,touch=false,aimed=false,navBlock=0,
     fps=true,ride=false,crouch=false,ads=0,reload=0,gunTime=0,damage=-9,weapon='rifle',clip={},stock=0,
     dodge=0,evade=0,rollDir=0,interact=0,contact=0,ready=false,near=false,delay=0,timer=null,
     kills=0,saved=0,loot=0,threat=false,melee=false,bash=0,parry=0,perfect=0,draw=0,
     angel=0,captionTime=0,viewDt=0,stamina=1,chapterTime=0,arrived=false,silent=false,safe=100,
     marks=0,casts=0,aimRatio=0,retaliate=0,answerSpan=1,checkedBlow=null,answerBlow=null,cordBlow=null;
 const royal=GardenEscort.create(pack.royal);
 const print=makeAlbumen(world);
 const walk=makeGardenWalk(engine,quit,()=>{const on=preferences.togglePhoto();print(on);return on});
 let unlocked=false;
 print(options.photo);
 function unlockTour(){
   unlocked=true;
   try{localStorage.setItem(KEY+'.tour','1')}catch{}
 }
 function visit(section){
   if(!unlocked||!['intro','won'].includes(mode))return;
   setMode('tour');layer.visible=false;vfx.reset();sound.stop();
   walk.begin(section,options.photo)
 }
 let kneeling=false,atFlank=null,slipped=false,whisperAt=0,corner=false,answeredAt=0,armSide=1,justTended=false;
 const carrying=()=>taken&&!ride&&!steed.motion;
 const supporting=()=>carrying()&&held('KeyE')&&!held('KeyY')&&!bandage;
 const guarding=()=>taken&&held('KeyL');
 const handsFull=()=>guarding()&&ride&&!steed.motion&&!kneeling&&!pickup;
 function freeHand(){
   return storyUI.touching?(options.toggle?'再点「护住」':'松开「护住」'):options.toggle?'再按 L':'松开 L'
 }
 function takeHold(){
   interrupt('护驾');bash=parry=perfect=retaliate=0;
   // Anything queued before a catch must require a new input afterwards.
   for(const code of ['Aim','Fire','KeyF','KeyB']){
     switches.drop(code);pressed.delete(code)
   }
 }
 const level=()=>GardenVigil.levels[options.difficulty];
 const concentration=GardenMusket.concentration();
 const support=makeGardenSupport(),frontSight=support.sight;
 // The free ride has no chapter number. At the main gate give riders
 // the same audible warning and turn-taking as the first story patrol.
 const firstFile=()=>options.difficulty!==2&&(!index||ramble.active&&task?.id===0);
 const warningTime=()=>GardenMusket.warningTime(firstFile()?0:index,options.difficulty,level().warning);
 // The same visible cue must buy the same time to turn, whether
 // the second barrel was loaded earlier or scooped up on the run.
 const drawTime=.23,hipSpan=6,raiseSpan=3;
 // One paper packet at the opening gate, or on a practice run.
 // Once opened it stays with its own chamber through interruptions.
 // Keep this on the encounter, never the shared chapter definition.
 function packet(){
    if(ramble.active)return ramble.trial||ramble.sleeve;
    return !index&&!leg&&!range.active&&task?.id===0?task:null
 }
 function finishPacket(which){
    const t=packet();
    if(t?.cuff===which)t.cuff='spent'
 }
 function spendRound(){
    stock--;
    if(!stock){
       stored.rifle=stored.pistol=0;
       if(ramble.sleeve)ramble.sleeve.cuff='spent'
    }
 }
 function packetSign(){
    const t=packet();
    if(!t||options.difficulty===2||!stock||t.cuff==='spent')return 0;
    if(!t.cuff)return 1;
    if(t.cuff!==weapon||retained(weapon))return 0;
    return reload&&progress()>.084?2:1
 }
 function cuff(){
    const t=packet();
    if(!t||options.difficulty===2||!stock||clip[weapon]||t.cuff==='spent')return false;
    if(t.cuff)return t.cuff===weapon;
    // A packet the rider actually prepared at a roadside stop can
    // go into the first empty gun. No need to waste a second shot.
    if(ramble.active&&!ramble.trial)return !retained(weapon);
    return !clip.rifle&&!clip.pistol&&shotCount>=2&&!retained(weapon)
 }
 const aidedLoad=()=>taken&&ride&&weapon==='pistol';
 const duration=()=>aidedLoad()?GardenEscort.reload(safe,royal.strength):GardenMusket.duration(weapon,pack.improved,options.difficulty);
 const progress=()=>reload>0?1-reload/loadTotal:0;
 // A gun can be set down after the paper, the ball or the rammer.
 // The two grips remember separate stages but share one inventory.
 const stored={rifle:0,pistol:0};
 let loadFrom=0,raiseLeft=0,raiseDuration=0;
 let twoLoads=null;
 const retained=which=>!stock||clip[which]?0:max(stored[which],
   reload&&which===weapon?GardenMusket.secured(progress()):0);
 const loadStep=()=>reload?GardenMusket.stage(progress(),weapon,pack.improved,loadFrom):'';
 const nextGrip=()=>!reload&&retained(weapon)?GardenMusket.stage(0,weapon,pack.improved,retained(weapon)):'';
 const spareGrip=()=>retained(weapon==='rifle'?'pistol':'rifle');
 const gripWeight=()=>{
   if(!raiseLeft)return 1;
   const r=1-raiseLeft/raiseDuration;
   return r*r*(3-2*r)
 };
 const hurtBadly=()=>GardenMusket.downed(p.hp);
 const canSprint=()=>!crouch&&!reload&&!hurtBadly()&&!(taken&&(royal.tired||royal.faint||!ride))&&stamina>.07;
 function carry(){
   const partial=[retained('rifle'),retained('pistol')];
   return {...pack,...(partial[0]||partial[1]?{partial}:{}),royal:royal.snapshot(),horse:bond.snapshot(),noise:pursuit,hp:p.hp,loadLong:clip.rifle,loadShort:clip.pistol,reserve:stock,shots:shotCount,hits:shotHits,clean:cleanShots}
 }
 function resupply(){
   if(pack.supplied>=chapter||range.active)return;
   pack.supplied=chapter;
   stock+=GardenMusket.loose(chapter,index,leg,events);
   const relief=GardenMusket.topUp(stock,options.difficulty);
   pack.refill+=relief;stock+=relief;
   if(chapter>0&&chapter%level().cloth===0)pack.cloth=min(6,pack.cloth+1)
 }
 function interrupt(why=''){
   twoLoads=null;forgetSecond();
   finishingPress=null;
   if(reload){
     stored[weapon]=retained(weapon);
     hushLoad();sound.play('cancelReload');
     loadCue=-1;loadStop=why||'手松了';loadUntil=clock+2.4
   }
   reload=loadFrom=raiseLeft=0;deferredLoad=false;queued=stockRequest=-1;risingShot=false;bandage=0
 }
 // Clean linen at the wayside. Passing a chest only supplies the cloth.
 // A stopped rider can bind here before the next patrol takes over.
 const besideChest=()=>!!(task.linen&&arrived&&goalDist()<5.8&&p.hp<70&&pack.cloth&&!handsFull()&&
      !royal.sliding&&!shield&&!activeCombat&&!threat&&!melee&&!rounds.length);
 // An ordinary strip can be used without dismounting. Only a still,
 // unhindered rider has a free hand. Check movement before consuming a
 // final tick of the strip, including on a low frame rate phone.
 const saddleBind=()=>ride&&p.speed<.08&&!ready&&!arrived&&!steed.motion&&!bond.action&&!shield&&!looseRein&&
    !activeCombat&&!threat&&!melee&&!rounds.length&&!royal.faint&&!royal.sliding&&!royal.care&&
    !handsFull()&&!royal.question&&!held('KeyU')&&!held('KeyL')&&!interact&&timer===null&&pursuit<55&&
    !held('KeyW')&&!held('KeyA')&&!held('KeyS')&&!held('KeyD')&&!held('ArrowUp')&&!held('ArrowDown')&&
    !held('KeyQ')&&!foes.some(e=>e.hp&&e.dist<18&&e.approach!=='waiting');
 const canBind=(afterLowering=false)=>!(task.watch?.reach&&!cleared)&&!kneeling&&!held('KeyY')&&(!taken||!held('KeyW')&&!held('ArrowUp'))&&!refusal&&!led&&!range.active&&(!ride&&!ready&&!arrived||besideChest()||p.hp<70&&pack.cloth>0&&saddleBind())&&!leap.active&&!steed.motion&&!ford.active&&
   !pickup&&!bash&&!kettle.busy&&(afterLowering||!held('Aim')&&!held('Fire'))&&p.hp<70&&pack.cloth>0;
 // Smoke only hides the rider once the cloud has actually spread. A
 // strip, the time to tie it and a free hand are still required.
 function smokeCare(){
    return options.difficulty!==2&&p.hp>0&&p.hp<70&&pack.cloth>0&&!ride&&!taken&&!arrived&&
       !task.rush&&!task.cutAndRun&&!veil.pose&&!keeper.chatting&&!keeper.key&&!interact&&
       !bandage&&!melee&&!threat&&!backFromTea()&&canBind(true)
 }
 function needSmoke(){
    // The last firer can duck behind the post before his round hits.
    // Keep the powder visible through that gap, while leaving a safe
    // direct bandage under the player's hand.
    return p.hp<=36&&!pack.smokeWait&&!cleared&&smokeCare()&&
       (activeCombat||elapsed-damage<4&&foes.some(e=>e.hp&&e.alarm&&!e.disarmed&&e.departure==null&&e.dist<35))
 }
 function offerSmoke(){
    return needSmoke()&&!offerBandage()&&!held('Aim')&&!held('Fire')&&!held('KeyE')&&!reload&&!draw&&ads<.24&&
       !availableGun()&&!canTakeSidearm()&&!dressingCue&&!steed.motion&&!bond.action&&!evade
 }
 // Wounds can be dressed at the player's own risk, but crossing an
 // exposed bridge is a particularly bad time to suggest stopping.
 // A released sight can put the optional bandage button directly
 // underneath an unlocked mouse. On drawing a live gun, let the next
 // click reach the field. Holding E still starts a real dressing.
 function focusDraw(){
   if(!clip[weapon]||storyUI.touching)return;
   const covered=offerBandage();
   wrapAfter=clock+.53;
   // Mouse-down can precede the very next frame.
   if(covered&&!held('KeyE'))updateHud()
 }
 function offerBandage(){
   // In this conversation the central button means addressing the man.
   // A separate dressing remains available, including on the saddle.
   if((keeper.key||keeper.chatting||backFromTea())&&!bandage)return false;
   if(!storyUI.touching&&clock<wrapAfter&&!bandage&&!held('KeyE'))return false;
   return canBind()&&(bandage>0||!activeCombat&&!melee&&!threat&&!rounds.length&&
     (!task.rush||cleared||p.speed<.08))
 }
 function tend(dt){
    if(reachPress){
       // Time spent standing still counts from the original key-down.
       // While moving, a hold may settle into a dressing but cannot
       // become a request to open a door or lead a horse instead.
       const a=reachPress;
       if(!sameRifle(a.gun)||!canBind())reachPress=null;
       else{
          a.still=p.speed<.08?a.still+dt:0;
          if(a.still&&clock-a.start>=pickWindow){
             pressed.add('KeyE');reachPress=null;dt=a.still
          }
       }
    }
    const next=GardenMusket.bind(bandage,dt,canBind()&&held('KeyE')&&p.speed<.08);
    if(next.elapsed&&reload)interrupt('先裹伤');
    if(next.elapsed>0){
       for(const at of [.22,.973,1.773,2.608]){
         if(bandage<at&&next.elapsed>=at)sound.play('linen',at>2?-.17:.13,{tuck:at>2})
       }
    }
    bandage=next.elapsed;
    if(next.done){
       switches.drop('KeyE');bandage=0;pack.cloth--;p.hp=options.difficulty===2?70:100;healFx=1;sound.play('ready');
       // A guard may walk up while the hand is occupied. Leave time
       // to reach the same piece before his automatic greeting.
       pressed.delete('KeyE');tapped=-1;
       const here=!ride&&availableGun();
       if(here){
          task.wrappedAt=clock;
          if(task.id===0&&!leg&&!ramble.active)task.keptRifle=here.number
       }
       storyUI.toast('扎紧了　·　余下布条 '+pack.cloth)
    }
 }
 const speed=()=>ride?7.5:4.86,eye=()=>p.y+(ride?2.32:veil.pose==='water'?.19:veil.pose==='fallen'?.24:veil.pose==='bow'?1.23-.28*veil.knee-.66*veil.dip:crouch?1.04+gunRest.lift:1.63+gunRest.standLift);
 const goalDist=()=>dist(p,task.x,task.z),checkpoint=()=>currentEvent(index,leg).approach;
 const entryAt=(n,v)=>!!(events[n]?.entry&&(v??1));
 const currentEvent=(n,v)=>entryAt(n,v)?events[n].entry:events[n];
 const details=()=>{
   const menu=mode==='intro'&&slot;
   const n=menu?slot.index:mode==='cleared'?index-1:index;
   const entry=menu?slot.leg:mode==='cleared'?0:leg;
   const e=currentEvent(n,entry),waypoint=menu?(!entryAt(n,entry)&&events[n].entry?events[n].entry.i:n?events[n-1].i:0):at;
   const goal=menu&&menu.completed?e.i:waypoint;
   const [x,z]=menu?e.id===12&&slot.pack.north?bankStart(slot.pack):path[goal]:[p.x,p.z];
   const trail=mode==='pause'?(guide.mark||guide.goal):null;
   const book=menu?slot.pack:pack;
   const localBrief=e.arc===0?GardenMemory.bridgeBrief(e,book):null;
   const detour=!menu&&['play','pause'].includes(mode)&&(guide.mark||guide.goal);
   const progress=detour?(detour.id==='pin'?'探路':detour.id===4?'寻马':detour.id===12?'北岸':'回哨'):
     book?.firstRide&&e.arc===0?(e.id===5?'西行':e.id===6?'入门':'寻驾'):progressText(n,entry);
   const roaming=ramble.active;
   return {unlocked,book,roaming,pausedHere:mode==='pause'&&roaming&&pausedHere,difficulty:options.difficulty,where:roaming?ramble.loc(p):'',ramble:mode==='play'?null:ramble.status(),tea:roaming?ramble.tea:null,oars:roaming?ramble.oars:null,localBrief,liveRoute:mode==='pause'&&!range.active&&!ford.active&&!ferry.active&&!guide.waiting?guide.points(step,task.i):null,leg:entry,practice:range.active?range.result():null,chapter:menu?e.arc:chapter,best,time:menu?slot.elapsed:elapsed,
     x,z,yaw,waypoint:goal,hasSave:!!slot,progress:roaming?'':progress,allies:roaming?'散骑':n<=journey.royal?'寻驾':'突围',reserve:stock,
     longShot:clip.rifle,loadingNow:!!reload,onHorse:!!ride,
     waitingAt:mode==='pause'&&steed.stationed?[steed.horse.x,steed.horse.z]:null,
     canChart:canChart(),isle:!!ferry.ashore,seatMark:mode==='pause'&&!!steed.motion,westOpen:chapter<2,marked:guide.mark,urgent:timer!==null,
     returnTo:guide.mark&&!roaming?(guide.goal||{x:task.x,z:task.z,name:task.name}):null,
     trail,objective:roaming?walkOn():trail?forkOrder():mode==='pause'&&task?.id===e.id?task.caption:localBrief?.[1]||e.instruction||e.caption,region:roaming?ramble.loc(p):e.region,guide:roaming?'散骑自记脚步。折回首页，战役照旧。':trail?forkStory():localBrief?'':e.guide,party:'',loot:menu?slot.loot:loot,marks:menu?slot.marks:marks,loc:trail?.name||(roaming?ramble.loc(p):e.name),done:menu?.completed?events.length:index,
     taskIndex:e.i,found:menu?(slot.found||0):found,backup:!!backup,packing:fresh,fresh:fresh&&!!(slot?.index||slot?.elapsed||slot?.pack?.parcel),replay,completedRun:!!slot?.completed};
 };
 const progressText=(n,v=leg)=>{
   const c=chapters[events[n].arc];let count=n-c.first+1;
   for(let j=c.first;j<n;j++)if(events[j].entry)count++;
   if(events[n].entry&&!entryAt(n,v))count++;
   return count+' / '+(c.limit-c.first+c.stops)
 };
 function storageNotice(){
    storyUI?.storageNotice();
    if(mode==='play')storyUI.toast('进度只在本页　·　暂停后到设置里导出')
 }
 function writeSlot(){
   if(ramble.active)return false;
   const before=ledger.issue;
   const ok=ledger.write(slot,best,backup);
   if(ledger.issue!==before){
     if(ok)storyUI?.storageNotice();else storageNotice()
   }
   return ok
 }
 function save(completed=false){
   if(replay||ramble.active)return;
   // Keep the required legacy field in the portable slot only.
   slot={pack:carry(),index,leg,found,advantage:!completed&&!arrived?retryStats?.advantage??0:advantage,elapsed,kills,saved,loot,safe,marks,ride,weapon,streak:0,chapterTime,completed};
   best=max(best,chapter);writeSlot()
 }
 function restore(){
    const file=ledger.open();
    // A damaged backup need not make a healthy current run unplayable.
    for(const name of ['slot','backup']){
      if(!file?.[name])continue;
      try{
        const loaded=transfer.local(file,name,options.difficulty);
        if(name==='slot')slot=loaded.slot;else backup=loaded.slot;
        best=max(best,loaded.best)
      }catch{ledger.protect()}
    }
    unlocked=!!(slot?.completed||backup?.completed);
    try{
      unlocked=unlocked||localStorage.getItem(KEY+'.tour')==='1';
      fps=localStorage.getItem(prefs)!=='third'
    }catch{}
 }
 window.addEventListener('storage',e=>{
    if((e.key===KEY||e.key===null)&&!ledger.unchanged())storageNotice()
 });
 function recover(){
    if(mode!=='intro'||!backup)return;
    [slot,backup]=[backup,slot];writeSlot();quit()
 }
  const V=()=>new T.Vector3(),markerLayer=document.createElement('div');
  markerLayer.id='gate-indicators';
 const css=document.createElement('style');
  css.textContent=`
  body.yuan-mission #hud,body.yuan-mission #paused,body.yuan-mission #converse,
  body.yuan-mission #map,body.yuan-mission #panel,body.yuan-mission #mount118-tip{display:none!important}
  body.yuan-mission #world{cursor:crosshair;touch-action:none}
  #gate-indicators{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:5;user-select:none}
  #gate-indicators i{position:absolute;top:0;left:0;display:block;will-change:transform;pointer-events:none;
    color:#fff1c1;text-shadow:0 1px 3px #170a00;font:600 13px/1.5 YuanSong,STSong,serif;letter-spacing:.11em;white-space:nowrap}
  #gate-indicators i em{display:block;width:12px;height:12px;margin:5px auto 0;background:#ffcd70;
    transform:rotate(45deg);box-shadow:0 0 0 1px #3a2818,0 0 12px #ffcc62;border:2px solid #fff6ca}
  #gate-indicators i b{background:#232017df;border:1px solid #eeb962b0;border-radius:3px;padding:4px 9px}
  #gate-indicators .droppedArm b{color:#ffe5ae;font:600 13px/1.5 system-ui,sans-serif;background:#231f18cc;border:1px solid #ceab66a1;letter-spacing:.06em}
  #gate-indicators .droppedArm em{width:7px;height:7px;margin-top:8px;background:#efc97f;border-width:1px}
  #gate-indicators .droppedArm[data-side] em{margin:0}
  #gate-indicators .droppedArm[data-side] b{position:absolute;bottom:9px;line-height:16px}
  #gate-indicators .droppedArm[data-side]::before{content:"";position:absolute;height:1px;bottom:4px;width:34px;
    background:#f2d090d9;box-shadow:0 1px 2px #301c0f;transform-origin:left}
  #gate-indicators .droppedArm[data-side=left] b{right:36px}
  #gate-indicators .droppedArm[data-side=right] b{left:36px}
  #gate-indicators .droppedArm[data-side=left]::before{left:-1px;transform:rotate(-151deg)}
  #gate-indicators .droppedArm[data-side=right]::before{left:100%;transform:rotate(-29deg)}
  #gate-indicators .droppedArm[data-side=below] b{left:50%;transform:translateX(-50%);bottom:auto;top:22px}
  #gate-indicators .droppedArm[data-side=below]::before{left:50%;width:19px;transform:rotate(90deg)}
  #gate-indicators .opponent{display:flex;flex-direction:column;align-items:center;gap:3px;filter:drop-shadow(0 1px 2px #1a1009)}
  #gate-indicators .opponent span{width:28px;height:4px;background:#331716a8;border:1px solid #381f17;border-radius:2px;overflow:hidden}
  #gate-indicators .opponent u{display:block;height:100%;background:#ff7750;transform-origin:left}
  #gate-indicators .opponent small{height:0;width:0;border-top:7px solid #ff593a;border-left:5px solid transparent;border-right:5px solid transparent}
  #gate-indicators .opponent.ready small{border-top-color:#fff400;filter:drop-shadow(0 0 4px #fb5312)}
  #gate-indicators .opponent.ready u{background:#fff0ab}
  #gate-indicators .opponent.locked span{border-color:#fff8cb}
  `;
  document.head.append(css);document.body.append(markerLayer);
  const label=document.createElement('i');label.innerHTML='<b></b><em></em>';markerLayer.append(label);
  const alert=document.createElement('div');alert.id='crossFire';alert.hidden=true;
  alert.innerHTML='<strong></strong><i></i>';markerLayer.append(alert);
  const blue=document.createElement('i');blue.className='blueSlip';blue.innerHTML='<b></b><em></em>';markerLayer.append(blue);
  const dropped=document.createElement('i');dropped.className='droppedArm';dropped.innerHTML='<b></b><em></em>';
  dropped.style.display='none';markerLayer.append(dropped);
  const signs=Array.from({length:6},()=>{let el=document.createElement('i');el.className='opponent';el.innerHTML='<span><u></u></span><small></small>';markerLayer.append(el);return el});
  markerLayer.hidden=true;
 const caption=document.createElement('div');caption.id='rideSub';caption.innerHTML='<strong></strong><span></span>';markerLayer.append(caption);
 css.textContent+=`
 #rideSub{position:absolute;bottom:15.5%;left:50%;transform:translateX(-50%);width:max-content;max-width:min(76%,770px);color:white;padding:7px 22px 9px;
 background:linear-gradient(90deg,transparent,#0b1214cc 8%,#0a1113cf 92%,transparent);text-shadow:1px 1px 3px black;
 text-align:center;font:500 clamp(14px,1.36vw,22px)/1.56 var(--ui)}
 #rideSub strong{display:inline-block;color:#ffda82;font-weight:700;letter-spacing:.1em;margin-right:.8em}
 @media(max-width:900px),(max-height:520px){#rideSub{max-width:63%;bottom:18%;font-size:13px;padding:4px 10px}}
 @media(orientation:landscape) and (max-height:520px){
  #rideSub{bottom:6%;max-width:max(160px,min(65%,calc(100% - 354px)));font-size:clamp(11px,3.3vh,14px);line-height:1.38;padding:5px 7px;text-wrap:pretty}
 }
 @media(orientation:portrait){#rideSub{max-width:88%;bottom:max(31%,calc(211px + env(safe-area-inset-bottom)));line-height:1.4}}
 #gate-indicators .opponent{filter:none}
 #gate-indicators .blueSlip b{background:#0b2531df;border-color:#a9d9ec;color:#dcf8ff}
 #gate-indicators .blueSlip em{width:8px;height:8px;background:#8edafa;box-shadow:0 0 9px #80c9fa}
 #gate-indicators .opponent.leader small{border-top:11px solid #ffcf53;filter:drop-shadow(0 0 4px #60200d)}
 #gate-indicators .opponent.leader span{border:1px solid #ffda6b}
 #gate-indicators .opponent.ready small{border-top-color:#fff8ac;filter:drop-shadow(0 0 4px #f40)}
 #crossFire{position:absolute;left:50%;top:33%;transform:translate(-50%,-50%);text-align:center;
 font:600 clamp(12px,1.06vw,18px)/1.65 var(--ui);letter-spacing:.13em;color:#ffeac2;padding:2px 18px;
 background:linear-gradient(90deg,transparent,#422908df 16%,#422908df 84%,transparent);text-shadow:0 1px 2px #2b0802}
 #crossFire{width:max-content;max-width:96vw;white-space:nowrap;font-variant-numeric:tabular-nums}
 #crossFire[data-edge]::after{position:absolute;content:'';top:47%;width:8px;height:8px;border:solid #ffce79;border-width:2px 2px 0 0;filter:drop-shadow(0 1px 2px #000)}
 #crossFire[data-edge=left]::after{left:3px;transform:translateY(-50%) rotate(-135deg)}
 #crossFire[data-edge=right]::after{right:3px;transform:translateY(-50%) rotate(45deg)}
 #crossFire[data-late]{background:linear-gradient(90deg,transparent,#6d2112f5 13%,#762513f5 87%,transparent);color:#fff7e9}
 #gate-indicators #crossFire[data-late] i{background:#fff2bf;height:3px}
 #gate-indicators #crossFire i{position:relative;display:block;height:2px;background:#ffb244;transform-origin:left}
 @media(max-height:510px),(orientation:portrait){#crossFire{top:36%;font-size:11px}}
 #crossFire.looking{top:28.8%}
 #crossFire[data-pin]::before{
   position:absolute;content:'';top:calc(100% + 2px);left:calc(50% + var(--barrel,0px));
   width:0;height:0;border:5px solid transparent;border-top:6px solid #ffcb77;
   transform:translateX(-50%);filter:drop-shadow(0 1px 1px #260e06)
 }
 #crossFire[data-pin][data-late]::before{border-top-color:#fff2bf}
 #crossFire[data-wait]{color:#f4e8c2;background:linear-gradient(90deg,transparent,#192625dd 18%,#192625dd 82%,transparent)}
 #gate-indicators #crossFire[data-wait] i{background:#c6cdb4}
 @media(orientation:portrait) and (max-height:644px){#crossFire.looking{top:29.9%;padding-block:2px}}
 
 #rideSub.across{bottom:max(8%,calc(18px + env(safe-area-inset-bottom)));max-width:min(92%,770px);text-wrap:balance}
 @media(orientation:landscape) and (max-height:520px){
  body:has(#storyUI.touch #stHand button:not([hidden],.retiring)) #rideSub:not(.across){
    bottom:calc(52px + 2.1vh + env(safe-area-inset-bottom));max-width:max(160px,calc(100% - 420px))
  }
 }
 #rideSub.muse span{font-style:italic;color:#f4e2bd;letter-spacing:.04em}
 #gate-indicators .opponent.stab small{border-top:15px solid #ffba32;filter:drop-shadow(0 0 4px red)}
 #gate-indicators .opponent.stab span{background:#ff5321}
 `;
 // 旁记只在物旁解开。站在原地可读完，离开后可翻手记。
 function recall(){
   if(GardenMemory.recalled(pack,chapter))return;
   pack.recall|=1<<chapter;
   if(!GARDEN_REMINDERS[chapter][4])preferences.read('顺子|'+chapters[chapter].history)
 }
 // The pause leaf only keeps lines actually shown during this visit.
 // Never read ahead from the script, reply buttons or a previous attempt.
 const recent=[];
 let pendingCaption='',pendingVoice=null,lastQuestion=null,pistolCaller=null;
 let loadThought=false,loadHeard=false,thinking=false;
 function hushLoad(){
    if(!loadThought)return;
    loadThought=thinking=false;captionTime=0;caption.hidden=true;pendingCaption='';pendingVoice=null
 }
 function remember(line,inner=false){
   if(!line||/^\d+$/.test(line)||line.startsWith('瓷片声　·　'))return;
   const text=line.replace('|','　');
   if(recent.at(-1)?.text===text)return;
   recent.push({text,inner});
   if(recent.length>12)recent.shift()
 }
 function sceneWords(m){
   if(m.silent)return;
   if(m.spoken)remember(m.line);
   if(m.thinking)remember(m.thinking,true)
 }
 function recentWords(){
   if(mode!=='pause'||range.active||moment?.state.silent)return [];
   return recent.filter(v=>!v.inner||options.inner).map(v=>v.text)
 }
 function say(str,sec=5,muse=false,voice=null){
   if(!str)return;
   const inner=muse&&str.startsWith('顺子|');
   if(inner&&!options.inner)return;
   if(!muse&&mode==='play'&&str.startsWith('顺子|')&&str.includes('枣红，')&&
      (ride||horse.g.visible&&dist(p,steed.horse.x,steed.horse.z)<9))
      tracks.listen(clock,ride?null:p);
   thinking=inner;loadThought=false;pistolCaller=null;
   if(!muse)preferences.read(str);pendingCaption=str;pendingVoice=voice;
   const [a,b]=str.split('|');caption.firstChild.textContent=b?a:'';caption.lastChild.textContent=b||a;captionTime=max(sec,(b||a).length/6.4);caption.hidden=false;
   caption.classList.remove('bySalvage');
   caption.classList.toggle('muse',muse);caption.classList.toggle('across',task?.facingLake!=null);
 }
 function setMode(m,reason=''){
   if(m==='pause')keepSoles();
   if(m==='intro'||m==='tour'){
     dusk.clear();
     if(engine.day.id!==0){engine.day.set(0);engine.pool.reset()}
   }else if(m==='coda'){
     if(!cut?.complete)dusk.clear()
   }else if(ramble.active&&!ramble.trial)dusk.outside(ramble.sky);
   else dusk.set(chapter);
   if(m!=='play'&&m!=='pause'){saddleLine.cancel();crossingWatch.hide();shard.reset();skipping?.reset();shoreBeat.clear();dressing.reset();dressingCue=null;chartPreview=null}
   if(m!=='play'){teaLook=null;support.reset();concentration.stop();ear.clear();roadWind.hide();moment?.clear();stagecraft.stopCare();bond.tend('',0,false);preferences.stop();signals.tag(cam,false);queued=-1;}takeReins();mode=m;markerLayer.hidden=m!=='play';alert.hidden=true;resetInput();target=lock=null;auto=false;
   if(m!=='play'&&document.pointerLockElement===world)document.exitPointerLock();
   ahead?.return();ahead=null;packed=false;
   storyUI.show(m==='coda'||m==='tour'?'idle':m,{...details(),reason});
   if(m==='play'){
     audio();grab();
     if(moment)storyUI.moment(moment.state);
     else if(ferry.active)sailingHud();
     else if(!ford.active&&!panShot.active)updateHud()
   }
 }
 const dusk=makeGardenDusk(T,engine),detailRange=makeGardenDetailRange(T,scene);
 function trimDetail(hidden){
   const fieldView=(mode==='play'||mode==='pause')&&!cut&&!panShot.active&&!moment;
   dusk.arm(fieldView&&!fps&&!steed.motion&&!pickup&&!ferry.active&&!ford.active?boom:0);
   if(fieldView||mode==='intro')stitches.trim(cam,scene,world.height,hidden);
   if(fieldView)detailRange(cam,hidden)
 }
 function prepare(id,data={}){
   oldSoles.clear();dusty=false;tracks.quiet();
   checkedBlow=answerBlow=cordBlow=null;
   if(ferry.active){layer.visible=true;markerLayer.hidden=false}
   backOnLand();lieLow=false;ferry.close();lamplighter.close();errand.close();kettle.close();elder.close();rice.close();eaves.close();swallow.close();teaLook=noseLook=null;
   endApproach();seatTurn(0,0,0);
   recent.length=0;pendingCaption='';lastQuestion=null;
   clearMoment();leap.reset();saddleLine.cancel();salvage.reset();dropped.style.display='none';firstBeat=0;support.reset();concentration.reset();ironAt=watchAt=-10;fpsGun.clearSmoke();
   if(cut)leaveShot(true);
   advantage=data.advantage===1?1:0;intel=false;pursuit=0;shield=shieldRest=shieldPose=bandage=0;firedAt=-10;confirm=settle=0;
   index=clamp(id,0,events.length-1);leg=+entryAt(index,data.leg);queued=-1;braced=impactOffset=stance=0;aimPoint=null;chapter=events[index].arc;elapsed=data.elapsed||0;chapterTime=data.chapterTime||0;
   found=(data.found|0)&63;kills=data.kills||0;saved=data.saved||0;loot=data.loot||0;marks=data.marks||0;safe=data.safe||100;
   taken=index>journey.royal;
   const shore=[110,111].includes(events[index].id);
   ride=taken&&(!data.pack?.royal?.mounts||data.ride!==false)||index>stable&&!shore&&data.ride===true;weapon=data.weapon==='rifle'||!ride&&data.weapon!=='pistol'?'rifle':'pistol';
   lean=yaw=0;melee=threat=aimed=deferredLoad=false;flinch=jolt=hands=0;flinchSight=1;horseHint=reinPause=0;pitch=.098;boom=4.4;dodge=evade=parry=perfect=retaliate=bash=flash=reload=ads=manualPan=pickup=navBlock=hStep=0;
   resting=null;underHoof=null;low=settled=0;veil.stop();dip.clear();shard.reset();skipping?.reset();shoreBeat.clear();dressing.reset();dressingCue=null;throwAt=neighAt=stepsAt=0;
   thinking=loadThought=loadHeard=false;loadUntil=0;loadCue=-1;damage=elapsed-10;stamina=1;gunTime=draw=0;pack=gardenInventory(data.pack,data.roaming?ramble.tea.rounds:0)?{smokeWait:0,...data.pack}:gardenRecord(options.difficulty);pursuit=pack.noise;bond.restore(pack.horse);royal.restore(pack.royal);kneeling=slipped=corner=justTended=false;whisperAt=answeredAt=0;armSide=1;callAgain=careCooldown=0;
   gateLeaves.restore(pack.leaves);
   clip={rifle:pack.loadLong,pistol:pack.loadShort};stock=pack.reserve;
   stored.rifle=pack.partial?.[0]||0;stored.pistol=pack.partial?.[1]||0;
   delete pack.partial;loadFrom=raiseLeft=0;
   shotCount=pack.shots;shotHits=pack.hits;cleanShots=pack.clean;
   resupply();
   at=checkpoint();step=at+1;
   const place=data.roaming;
   const [x,z]=place?[place.x,place.z]:pack.north&&events[index]?.id===12?bankStart(pack):path[at],b=path[step];
   p={x,z,y:nav.floor(x,z),dir:yaw=place?place.yaw:bearing(b[0]-x,b[1]-z),hp:pack.hp,speed:0};
   steed.restore(p,ride?'mounted':index<=stable?'absent':shore?'away':'follow',!!ramble.trial);
   crouch=false;caption.hidden=true;captionTime=0;delay=0;vfx?.reset();fx.reset();sound.chapter?.(chapter);beginTask(true);pose(.016);camera(.016,true);
   renderer.shadowMap.needsUpdate=true;
 }
 // The chapter ledger and its backup are never opened for writing here.
 // Leave papers and memories with the same character on each excursion.
 const ramble=GardenRamble.create(events,KEY+'.ramble');
 const waterClock=GardenRamble.waterMemory(engine.palace.western?.userData);
 const littlePage=makePoolPaper(T,layer,cam,sound,field,nav);
 function paperReach(){
    return ramble.active&&!ramble.trial&&!ride&&!childhood&&!kneeling&&
       !keeper.work&&!kettle.busy&&!eaves.working&&!draw&&!skipping?.motion()&&
       abs(p.speed)<2.28&&calmTea()
 }
 function readDayOff(){
    if(!ramble.active||ramble.trial)return null;
    const offer=littlePage.choice(p,ramble.halfDay);
    if(offer&&ramble.halfDay==='asked'&&(!waterClock.inside||
       waterClock.live&&waterClock.status().slot===12))return null;
    return offer&&paperReach()&&!backFromTea()?offer:null
 }
 function rememberHeng(next){
    if(!ramble.halfLeave(next))return false;
    quietBank(true);return true
 }
 function askHeng(){
    if(!readDayOff())return false;
    // Noon comes round only once in 81 seconds. They can recall it
    // together without waiting or interrupting the dial on arrival.
    if(ramble.halfDay==='asked'){
       if(!waterClock.noon())return false;
       switches.drop('KeyL');
       say('顺子|阿衡，快看。',1.62,true);return true
    }
    const line=littlePage.answer(p,ramble.halfDay,rememberHeng);
    if(!line)return false;
    switches.drop('KeyL');
    say(line,4.11,true);return true
 }
 function pageInHand(){
    return paperReach()?littlePage.offer(p):null
 }
 // A memory on foot. The same two keys answer only after an
 // explicit invitation. A step, a shot or looking away ends it.
 let childhood=null,rememberSeat=false;
 function byPool(){
    if(!ramble.active||ramble.trial||!waterClock.inside||abs(p.speed)>=1.9||
       !calmTea()||kneeling||keeper.work||held('KeyE')||held('KeyJ')||held('KeyL'))return;
    const q=waterClock.locate(p,cam);
    if(!q)return;
    const quiet=q.horse&&(q.middle||q.id===6)&&!ride&&!crouch&&abs(p.speed)<.19&&!guide.mark&&
       !canBind()&&!careHint&&!availableGun()&&!held('KeyW')&&!held('KeyS')&&!held('KeyA')&&!held('KeyD');
    if(childhood?.asking&&quiet)return {...q,...q.horse,question:true,label:'看见啦',other:'还没呢'};
    if(childhood&&!childhood.asking&&quiet)return {...q,...q.horse,watching:true};
    if(quiet&&!childhood&&!ramble.shoulder&&!captionTime)return {...q,...q.horse,story:true};
    return q
 }
 function askTian(){
    if(!byPool()?.story)return false;
    childhood={asking:true,age:0};
    say('田叔 · 从前|顺儿，看见那匹铜马没有？',4.16,true);
    return true
 }
 function rememberPool(code){
    const at=byPool();
    if(!at)return false;
    if(at.question){
       if(ramble.rememberHorse(code==='KeyU'?1:2)){
          childhood={asking:false,age:0};
          say(ramble.shoulder.said===1?'田叔 · 从前|指错了吧？耳朵会动的那匹，是咱们家的。':
            '田叔 · 从前|还不够高？抓住喽。',3.42,true);
          quietBank(true)
       }
    }else if(!at.watching&&!waterClock.touch(code))return false;
    switches.drop(code);return true
 }
 function oldDay(dt){
   if(childhood){
     const q=byPool();
     if(!q?.question&&!q?.watching){
        childhood=null
     }else{
        const before=childhood.age;
        childhood.age+=dt;
        if(!childhood.asking){
           if(before<3.83&&childhood.age>=3.83&&!captionTime){
              say(ramble.shoulder.said===1?'顺子|我没指错。我就想叫他瞧瞧，咱们家的多精神。':
                '顺子|头一回我就看见了。我舍不得下来。',3.64,true)
           }
           if(childhood.age>7.84)childhood=null
        }
     }
   }
   if(!childhood)waterClock.step(p,dt);
   const free=paperReach();
   const atNet=littlePage.update(p,dt,waterClock,free,held('KeyJ'),{
      yaw,armed:held('Aim')||ads>.43,shot:clock-firedAt<2.44,
      free,busy:!!captionTime||!!guide.mark,
      horse:steed.horse,book:ramble.halfDay,commit:rememberHeng,
      wet:waterClock.live,twelve:waterClock.live&&waterClock.status().slot===12
   });
   if(atNet)say(atNet,3.3,true);
   if(rememberSeat&&ride&&!captionTime&&calmTea()&&!guide.mark){
      rememberSeat=false;
      const word=ramble.inSaddle();
      if(word)say('顺子|'+word,3.5,true)
   }
 }
 function backOnHisShoulders(){
   if(!childhood||childhood.asking||ramble.shoulder?.said!==2||!options.bob||mode!=='play'||
      matchMedia('(prefers-reduced-motion: reduce)').matches||
      held('Fire')||held('Aim')||ads>.02||ride||leap.air||steed.motion||evade)return 0;
   const u=clamp((childhood.age-.82)/.886,0,1)*clamp((7.6-childhood.age)/1.34,0,1);
   return u*u*(3-2*u)
 }
 ramble.open();
 function wandering(){return ramble.active&&!guide.mark}
 function freeLane(){
    return [p.x+24*sin(yaw),p.z-24*cos(yaw)]
 }
 let lastRest=null,pausedHere=false;
 function quietBank(force=false){
   // Pausing or returning to the title can release H before quit()
   // runs. Keep the previous safe spot for this encounter until the
   // player has stood up again and moved away from the guards.
   if(task?.stone?.sheltered&&task.roam&&ramble.active&&shelter.near(p,2.6)&&
      foes.some(e=>e.hp&&!e.disarmed&&!e.retired&&e.dist<13))return;
   if(!ramble.active||ramble.trial||!['play','pause'].includes(mode)||p.hp<=0||activeCombat||threat||melee||rounds.length||
      clock-firedAt<1.24||saddleLine.active||steed.motion||leap.active||veil.pose||
      kneeling||keeper.work||bandage||reload&&!force||ferry.active)return;
   const gift=ramble.brought(pack);
   if(!force&&!gift&&elapsed-ramble.when<7)return;
   if(!nav.clear(p.x,p.z,p.y,.28)||!streets.free(p.x,p.z,.275))return;
   ramble.keep(raiders.left());
   const notice=ramble.warning;
   const kept=ramble.store(p,ride,yaw,elapsed,weapon,carry(),salvage.snapshot(),ferry.mooring(),steed.horse,waterClock.snapshot(),pitch,crouch);
   if(ramble.warning&&ramble.warning!==notice)storyUI.toast(ramble.warning);
   if(kept&&gift&&mode==='play')lastRest={gift,until:elapsed+3.68};
   return kept
 }
 function backFromTea(){
    return ramble.active&&ramble.canGoBack(p)&&calmTea()&&!kettle.busy&&!eaves.working&&
      !draw&&!bond.action&&!keeper.work&&!kneeling&&!veil.pose&&!saddleLine.active&&abs(p.speed)<.6
 }
 const threeAtGate='三个。先打哪一个？……要不，贴着墙过？';
 function goOutside(key){
    if(key==='rest'){
       if(mode==='intro'){
          if(!ramble.restNeed())return
       }else if(mode!=='lost'||!ramble.active||ramble.trial||!ramble.saved)return
    }else if(key==='backtrail'){
       if(!backFromTea()||!quietBank(true))return
    }else if(mode!=='intro'&&!(ramble.active&&['pause','lost'].includes(mode)))return;
    if(mode==='pause')quietBank(true);
    const hurtRide=mode==='lost';
    const old=ramble.begin(key,options.difficulty,q=>{
       const ground=nav.floor(q.x,q.z);
       return Number.isFinite(ground)&&nav.clear(q.x,q.z,ground,.28)&&(q.moor?!guide.mainland({...q,y:ground}):guide.mainland({...q,y:ground}))
    });
    if(!old)return;
    lastRest=null;pausedHere=false;
    // The two farthest mouths are 23 metres apart. Give a tall
    // display enough distance for both of them without forcing a zoom.
    if(!old.resume&&ramble.from.key==='clock'&&cam.aspect<.82){
       const x=max(1982,1999-40*(.82-cam.aspect)),y=nav.floor(x,old.z);
       if(nav.clear(x,old.z,y,.43)&&streets.free(x,old.z,.42))old.x=x
    }
    const toCounter=kettle.clearFooting(old);
    seedVolley();fresh=false;replay=true;audio();
    // Keep all regular riding controls, without borrowing a story objective.
    guide.free(true);prepare(stable+2,{...old,leg:0,roaming:old});
    if(old.moor){
       if(ferry.recall(old.moor,p)){
          const [x,z,dir]=old.bank;
          steed.restore({x,z,dir,y:nav.floor(x,z)},'follow');
          ferry.watch(p,clock,true,pack.wick,ramble.oars)
       }else{
          old.returned=true;old.resume=false;
          Object.assign(old,ramble.from);
          prepare(stable+2,{...old,leg:0,roaming:old})
       }
    }
    salvage.place(old.drops,p,clock);
    const where=ramble.from;
    childhood=null;rememberSeat=false;
    littlePage.reset();
    if(ramble.trial)waterClock.leave();
    else waterClock.begin(p,!old.resume&&where.key==='clock',old.resume&&old.pool);
    setMode('play');
    if(ramble.trial){
       // Face the same stone in both views, even on a tall phone.
       camera(0,true);
       keepSightOn(pt(667,nav.floor(667,1180)+1.21,1180));
       p.dir=yaw;
       say('顺子|'+threeAtGate,3.6,true);
       storyUI.toast('再闯宫门　·　随时重来，本局不存档');
       return
    }
    if(!old.resume&&where.key==='gate'){
       // Face the archway, regardless of patrol positions and screen
       // shape. Returning on foot keeps the saved view.
       camera(0,true);
       keepSightOn(pt(669,nav.floor(669,1183)+1.22,1183));
       p.dir=yaw
    }
    if(!old.resume&&where.key==='clock'){
       pitch=-atan2(3.65,2024-p.x);
       camera(0,true)
    }
    if(old.resume&&(old.pitch!==undefined||old.crouch)){
       if(old.pitch!==undefined)pitch=old.pitch;
       if(!ride&&old.crouch)crouch=true;
       camera(0,true)
    }
    if(key==='rest'){
       // No health changes on the way here. The player still chooses
       // whether to take the cup, take the trail back or explore.
       const {heading,to}=counterView(GardenTea.stands[0]);
       p.dir=yaw=heading;pitch=to+(fps?.076:.025);
       camera(0,true);
       quietBank(true);
       say(hurtRide?'陆叔|枣红咬着我袖口，领我去找你。':
          '陆叔|桶里的给枣红。碗里的给你。',3.38,true);
       storyUI.toast(ramble.warning||'');
       return
    }
    quietBank(true);
    if(key==='backtrail'&&old.resume){
       say('顺子|是这儿。枣红，认路的是你。',3.37,true);
       storyUI.toast(ramble.warning||'回到上次歇脚处');
       return
    }
    if(!old.resume)say('顺子|'+where.aside,4.2,true);
    storyUI.toast(ramble.warning||(toCounter?'茶桌摆在了脚边，往前让了一步':old.returned?'上回歇脚的地方过不去，回到'+where.name:
       '散骑　·　'+(old.resume?'接着走':where.name)+'　　'+(storyUI.touching?'点舆图选个去处':'M 打开舆图')))
 }
 function meadow(q){
   const visit=ramble.enter(q);
   if(visit?.id===0&&!ramble.trial){
      const id=GardenRamble.ribbon(pack);
      if(id!=null)visit.thread={id,shots:shotCount};
      else{
         const missing=GardenRamble.aloneAtGate(pack);
         if(missing!=null)visit.fray={id:missing,shots:shotCount}
      }
   }
   return visit||{id:-8,arc:0,seq:-1,i:step,approach:at,kind:'walk',name:'散骑',
     x:p.x,z:p.z,region:'三园',caption:'散骑',obj:'roam',count:0,waves:1,performed:true,noReinforce:true,roam:true}
 }
 // An optional second encounter, confined to this unsaved outing.
 // The two men look back along their own paths, never at a target
 // acquired by the other file before they came round the building.
 function eastDoor(){
    const t=ramble.trial;
    if(!t||!t.result||!t.shots||task.id!==0||t.east==='quiet')return;
    if(cleared)t.showEast=true;
    if(t.east==='out'){
       if(foes.some(e=>e.east)){
          t.eastShots=shotCount-t.atShots;t.eastHits=shotHits-t.atHits;
          // Count the two specific weapons even after one of the men
          // has left this yard. Picking up his ammunition is not a surrender.
          const laid=pack.disarmed;
          t.eastSpared=laid?Number(laid.includes(6))+Number(laid.includes(8)):0;
          if(!foes.some(e=>e.hp&&e.east)){
             t.east='quiet';t.eastTime=elapsed-t.beganEast;
          }
          return
       }
    }
    if(!cleared||!GardenRamble.eastern(t,p)||foes.length>3||clock<(task.eastCheck||0))return;
    task.eastCheck=clock+.32;
    const entries=[];
    for(const [j,route] of GardenRamble.eastWays.entries()){
       if(!ramble.occupied(task,pack,3+j))continue;
       const [x,z]=route[0],y=nav.floor(x,z);
       // A wide shot, or a camera on the other side of a column,
       // must never see a guard materialise against the sky.
       if(dist(p,x,z)<17)return;
       for(const h of [.36,1.19,1.87]){
          const b=pt(x,y+h,z);
          if(clearShot(cam.position,b)&&!underCover(x,z,y))return
       }
       entries.push({j,route,x,y,z})
    }
    if(!entries.length)return;
    if(!t.east){
       t.east='out';t.atShots=shotCount;t.atHits=shotHits;t.beganEast=elapsed;
       t.eastShots=t.eastHits=t.eastSpared=0
    }else{
       t.atShots=shotCount-t.eastShots;
       t.atHits=shotHits-t.eastHits
    }
    for(const {j,route,x,y,z} of entries){
       const e=soldier(3+j,route[0],true);
       post(e);e.east=true;e.home=route.at(-1);e.patrol=[e.home];
       e.pathIn=route.slice(1);e.approach='screened';e.reserve=j?.7:.08;
       e.dir=atan2(route[1][0]-x,route[1][1]-z);e.dist=dist(p,x,z);
       e.watch=atan2(669-e.home[0],1184-e.home[1]);e.sweep=0;e.direction=0;
       e.order=j?'support':'scout';e.stalker=false;
       e.alertUntil=0;e.alarm=false;e.search=null;e.setFeet=0
    }
    task.count=foes.length;cleared=false;
    storyUI.toast(entries.length===2?'东朝房　·　两头都有脚步':'东朝房　·　还有一人');
    if(entries.length===2&&!captionTime)say('顺子|门口没人应。他们找来了。',2.48,true)
 }
 function neighbors(){
   if(!ramble.active||activeCombat||threat||melee||rounds.length||saddleLine.active||clock-firedAt<1.2||
      foes.some(e=>e.hp&&e.dist<43))return;
   const next=ramble.nearby(p);
   if(next===ramble.here)return;
   ramble.keep(raiders.left());
   task=meadow(next);cleared=!task.count;wave=0;contact=revealing=0;
   spawn(true);cleared=!foes.length
 }
 function walkOn(){
   if(ramble.active&&!ramble.trial&&elder.near(p,14)&&!guide.mark&&!activeCombat&&!threat){
      if(ramble.fallen)return '草里有一截红绳';
      if(ramble.offered)return ride?'药包装好了 · 马上也能接':'老兵手里有东西';
      if(ramble.message==='home')return '他听见了';
      if(ramble.message&&ramble.message!=='ask')return '两下手势 · 捎回宫门';
      if(ramble.palm||pack.exchanged)return '老兵朝你看过来';
      return ramble.message?'石灯下找杨九':'老兵向南张望'
   }
   const paving=stoneBeside();
   if(paving&&veil.pose==='fallen'){
      if(task.stone?.landed&&clock-task.stone.landed<5.8){
         const at=task.stone.hit;
         return GardenMusket.direction(bearing(at.x-p.x,at.z-p.z)-yaw)+' · 碎瓷落地了'
      }
      if(task.stone?.toss!=null&&!task.stone.landed)return '他把手伸出去了';
      if(ramble.palm==='thrown')return '杨九 · 手心空了';
      if(ramble.palm==='heard')return '杨九 · 手里有片碎瓷';
      return '他睁着眼睛'
   }
   // While the wounded man's directions are still useful, leave
   // his other invitation off the objective. H still works in place.
   const pane=task.fallenLight;
   if(pane?.side&&!veil.pose&&crouch&&!activeCombat&&!melee&&!ride&&!guide.mark&&!threat&&
      nightRound()&&handsClear()&&firedAt<pane.at&&p.z>1181&&p.z<1202&&abs(p.x-669)<9&&
      abs(norm(yaw))<1.37&&clock-(pane.pitch??pane.at)<(pane.pitch==null?11.1:9.5)){
      if(pane.landed){
         const watch=foes.filter(e=>e.hp&&e.clear&&e.inquiry?.start===pane.landed&&
            !e.inquiry.lead&&e.inquiry.phase==='watch');
         if(watch.length)return watch.length===2?'两人守着路口':'路口还有人'
      }
      return '宫门前 · 风灯灭了'
   }
   if(paving&&!veil.pose&&crouch&&!activeCombat&&!threat&&!reload&&handsClear()&&p.speed<.72&&
      !melee&&!canDive()&&!guide.mark&&!warningTo){
      return ramble.palm==='thrown'?'杨九还在这儿':storyUI.touching?'有人动了 · 按住「装死」':'有人动了 · 按住 H 伏下'
   }
   if(foes.some(e=>e.hp&&e.palm?.halt))return storyUI.touching?'巡兵在招手 · 轻推摇杆慢走':'巡兵在招手 · 松开 Shift 慢走';
   if(foes.some(e=>e.hp&&e.palm?.passed))return '他让路了 · 慢慢过去';
   if(guide.mark)return forkOrder();
   const pool=byPool();
   if(pool?.question)return '田叔 · 看见铜马了吗？';
   if(pool)return pool.live?'旧景 · '+pool.name:'海晏堂 · 水力钟';
   if(kettle.near(p,ride)&&calmTea())return kettle.name;
   if(ferry.ashore)return storyUI.touching?'随处看看　·　点找船回岸':'随处看看　·　X 找船回岸';
   if(behind.holding)return storyUI.touching?'松开摇杆再转向':'松开再走就能转向';
   if(activeCombat||threat||melee){
      if(ride&&behind.offer(clock,yaw)&&canLookBack())return '不用勒马，也能回头还击';
      return ramble.trial?'交火中 · 随时可以撤走':'交火中 · 脱险后记下进度'
   }
   if(!ramble.trial&&lastRest&&lastRest.until>elapsed&&mode==='play')
      return (ramble.warning?'本页记下了':'已记下')+' · '+lastRest.gift;
   if(ramble.trial&&task.id===0){
     const t=ramble.trial;
     if(t.east==='quiet')return GardenRamble.eastResult(t,elapsed);
     if(t.east==='out')return '东朝房　·　随时可以撤走';
     if(t.showEast&&abs(p.x-669)<16&&p.z>1168&&p.z<1210){
        const a=norm(bearing(694-p.x,1184-p.z)-yaw);
        return '东朝房在'+(abs(a)>2.65?'身后':abs(a)<.48?'前面':a>0?'右边':'左边')+'　·　也能径直过门'
     }
     if(t.result)return t.result+' · 本局不存档';
     return '穿过前院　·　也能绕行'
   }
   if(mode==='play'&&task.id===0&&nightRound()&&!ride&&!shotCount&&!reload&&
       !veil.pose&&ads<.19&&handsClear()&&!handsFull()&&!task.gateCall?.pass){
      const lamp=foes.find(e=>carriesLight(e)&&e.clear&&e.dist<34&&
         abs(norm(bearing(e.x-p.x,e.z-p.z)-yaw))<.68);
      if(lamp){
         if(lamp.inquiry?.lamp?.aim&&lamp.inquiry.lamp.mate.clear&&
            actors.lightAt(lamp.unit,lamp.inquiry.lamp.mate)>.055)return '他在给同伴照路';
         if(lamp.inquiry?.kind==='china'){
            if(lamp.inquiry.phase==='return')return '提灯的人要回来了';
            if(lamp.inquiry.lead&&lamp.inquiry.phase!=='look')return '灯移开了 · 贴另一边走';
            return '有人听见瓷片响了'
         }
         if(!crouch)return storyUI.touching?'蹲伏 · 等灯转开':'C 蹲下 · 等灯转开';
         if(clock>=throwAt&&lamp.dist>7.5){
            if(lamp.dist>16)return '蹲着靠近 · 先留着瓷片';
            return storyUI.touching?'往路旁投瓷片':'J 往路旁投瓷片'
         }
         return '沿着暗处走'
      }
   }
   if(task.fray?.near&&!task.fray.checked&&!task.fray.done&&clock-task.fray.near<6&&
      !ride&&handsClear()&&!activeCombat&&!threat&&goalDist()<35)
      return crouch?'枪还在 · 贴着门往里看':storyUI.touching?'枪还在 · 点「蹲伏」靠近':'枪还在 · C 蹲下靠近';
   if(task.fray?.read){
      const m=task.fray.scout;
      if(m.hp&&m.inquiry?.kind==='cloth'&&m.clear&&inViewOf(m)&&!activeCombat){
         if(m.inquiry.phase==='return')return '他回箱子后头去了';
         if(m.stoop>.37)return '他低下了头';
         return foes.some(e=>e!==m&&e.hp&&e.clear&&inViewOf(e))?'他往枪边去了 · 还有人留守':'他在看那一截布'
      }
   }
   if(task.thread?.read&&!task.thread.done){
      if(foes.some(e=>e.gateSign?.thread&&e.gateSign.giving&&inViewOf(e)))return '接过布的那个人';
      if(foes.every(e=>!e.hp||e.disarmed||e.gateSign?.thread||task.thread.others?.has(e.number)||e.number===task.thread.id)&&
         foes.some(e=>e.hp&&e.dist<29))return p.z<1179?'门里静下来了':'慢慢走，他认得你'
   }
   if(ramble.here&&foes.some(e=>e.hp&&e.dist<29))return task.id===43?'那人手里拿着什么？':'前头有脚步';
   if(rice.cue&&calmTea())return rice.cue==='蹲下让它闻闻'?
      (storyUI.touching?'点「蹲伏」让它闻闻':'C 蹲下让它闻闻'):rice.cue;
   const dock=ferry.here(p,4.45);
   if(dock)return dock.name;
   const where=ramble.loc(p);
   if(where==='东石桥'&&!pack.shoe?.where)return '桥西南有人摆鞋摊';
   if(task.id===0&&foes.some(e=>e.hp)){
      // Use the route line only while looking through the main arch.
      // A call, a hand offered in truce and a selected route take priority.
      if(mode==='play'&&options.gunHints&&!shotCount&&!ride&&ads>.8&&held('Aim')&&
         p.z>1224&&abs(p.x-669)<13&&abs(norm(yaw-bearing(669-p.x,1183-p.z)))<.26&&
         !task.gateCall?.pass&&!target?.object&&!target?.disarmed&&!target?.tarry&&
         weapon==='rifle'&&!triggerBlocked()){
         if(boreObstructed)return '枪口被挡 · 挪开一步';
         if(target?.unit)return storyUI.touching?'准星亮了 · 点「射击」':'准星亮了 · 左键开火';
         if(abs(p.speed)>.58)return '停步 · 瞄住衣襟';
         if(options.difficulty!==2&&options.steadyAim&&
            !GardenMusket.slowAim(options.steadyAim,options.difficulty,storyUI.touching,held('KeyF')))
           return storyUI.touching?'按住「屏息」稳枪':'按住 F 稳枪 · 等准星亮';
         if(storyUI.touching&&cam.aspect<.69&&options.wideSight&&!held('KeyF'))
           return '瞄住衣襟 · 按「屏息」放大';
         return '瞄住衣襟 · 等准星亮'
      }
      return '两侧角门也通'
   }
   return '随处走走'
 }
 function practise(){
    if(mode!=='intro'&&mode!=='score'&&!(mode==='pause'&&range.active))return;
    if(!range.active)previousView=fps;
    fresh=false;replay=true;audio();range.stop();prepare(0);
    fps=true;at=0;step=1;ride=false;cleared=false;foes=[];rounds.length=0;dustAfter.clear();passingShot=null;fileCover.reset();intercession.clear();soldiersCall=null;
    for(const q of crowd)q.root.visible=false;
    task={...task,id:-5,obj:'drill',name:'大宫门',kind:'range',count:0,lead:false,caption:'演武场'};
    steed.restore(p,'absent');
    field.hide();streets.clear();raiders.reset();rout.reset(task,p,true);
    bundles.reset(false);keeper.reset(null,{},true);west.reset(false,null,true);theatre.reset(false,null,true);crossingWatch.reset();range.begin();stock=60;p.speed=0;
    setMode('play');pose(.016);camera(.016,true);sound.play('signal');
 }
 function start(){if(mode!=='intro')return;seedVolley();fresh=true;replay=false;audio();prepare(0);setMode('brief')}
 function choose(n){if(n<0||n>best||!chapters[n])return;seedVolley();fresh=false;replay=!!slot;audio();prepare(chapters[n].first);setMode('brief')}
 function onward(){
   if(mode==='cleared'){prepare(index,{pack:carry(),elapsed,advantage,found,kills,saved,loot,marks,safe,ride,weapon});save();setMode('brief');return}
   if(mode!=='brief')return;
   if(fresh){
     if(slot?.index||slot?.elapsed||slot?.pack?.parcel)backup=slot;
     const chosen=window.RiderParcel?.choice;
     if(chosen)stash(chosen,true);
     window.RiderParcel?.clear();
     fresh=false;save();
     runShot('prologue',()=>{
        setMode('play');camera(.016,true);sound.play('signal');startMoment(1,'musket')
     });
     return
   }
   setMode('play');sound.play('signal');if(ford.active){say('顺子|没一个船夫了。好在我跟着摇过几回。');return}announce();
 }
 function follow(){
   if(!slot){start();return}
   if(volleySeed==null)seedVolley();
   fresh=replay=false;audio();prepare(slot.index,slot);
   if(slot.completed){dusk.set(chapter);playCoda();return}
   setMode('brief')
 }
 function audio(){if(options.sound){sound.ringing(options.ring);sound.unlock();sound.pause(false)}}
 function announce(){
   if(leg)say(task.name+'|'+task.guide,5);
   else if(!index){
     say('溃兵|皇上早往热河去啦！快跑！',5.4);
     task.neighWhen=clock+2.6
   }
   else if(index===journey.royal+1)say('顺子|万岁爷，您攥紧了。',4.6);
   else if(task.gain)say('顺子|'+task.gain,4.1);
   else if(index===chapters[chapter].first)say('顺子|'+GARDEN_TRACKS[chapter][1],4.4,true);
   else say(task.name+'|'+task.caption,3.8)
 }
 function retry(){
    if(!['lost','pause'].includes(mode))return;
    if(ramble.active){goOutside(ramble.trial?'again':undefined);return}
    if(range.active){practise();return}
    const data=retryStats;
    prepare(index,data);setMode('play');sound.play('signal')
 }
 function lose(reason){if(mode==='play'){sound.play('lose');setMode('lost',reason)}}
 function pause(){
   if(mode==='play'){
     pausedHere=!!quietBank(true);
     if(pack.shoe?.where===2)margin({shoe:pack.shoe});
     setMode('pause');sound.pause(true)
   }
 }
 function resume(){if(mode==='pause')setMode('play')}
 function waitSky(i){
    if(mode!=='pause'||!ramble.waitSky(i))return false;
    // Keep both hands, both magazines and every alert as they were.
    // This changes daylight, never a checkpoint or an enemy's memory.
    resume();renderer.shadowMap.needsUpdate=true;
    quietBank(true);
    const [name,,line]=GardenRamble.skies[i];
    if(!activeCombat&&!threat&&!rounds.length&&!melee&&!childhood)
       storyUI.toast(name+'　·　'+line);
    return true
 }
 function quit(){
   keepSoles();
   if(ramble.active){quietBank(true);childhood=null;littlePage.reset();waterClock.leave();ramble.stop();kettle.close();elder.close();rice.close();eaves.close();swallow.close();guide.free(false)}
   if(mode==='tour')walk.close();
   if(range.active){range.stop();fps=previousView}
   if(cut)leaveShot(true);
   if(mode==='coda'){coda?.stop();layer.visible=true}
   ford.reset(-1);layer.visible=true;
   sound.stop();mode='intro';fresh=replay=false;prepare(0);
   
   setMode('intro');camera(.05,true)
 }
 function grab(){
   if(mode!=='play'||touch||document.pointerLockElement||!world.requestPointerLock||matchMedia('(pointer:coarse)').matches)return;
   try{pressLock=true;world.requestPointerLock()?.catch(()=>{pressLock=false})}catch{pressLock=false}
 }
 // In-play orders stay on the event copy. A retry never inherits a broken flag,
 // the previous approach direction, or a timer already ticking at the checkpoint.
 const ridingOut=()=>task.siegeMode==='gallop'||task.siegeMode==='push';
 const retreat=(quiet=false)=>{
   for(const e of foes)if(e.hp)standDown(e,quiet);
   activeCombat=melee=threat=false;target=lock=null;cleared=true;delay=0
 };
 function setOrders(){
   task.started=clock;task.holdTime=0;task.underWay=false;task.flanked=false;task.gateCall=null;task.ninth=null;task.askedForCartridge=false;task.quietWord=task.raisedHand=task.byStone=false;
   task.siegeMode??='sign';
   task.gain=gardenConsequence(task,advantage);
   if(task.gain){
      task.caption=task.gain;task.tip=null;advantage=0;
      if(task.shadow){silent=task.dark=true;task.darkAt=clock}
   }
   if(task.id===281)task.tip='门还在，准能出去。';
   if(task.id===185&&(found&4)){task.waves=max(1,task.waves-1);task.tip='药签上写的就是这儿。后窗有条路。'}
   task.rush=ridingOut();task.flow=task.rush||task.siegeMode==='pass';
   if(task.siegeMode==='hold')task.holdFor??=task.id===0?(options.difficulty===2?20:16):task.id===24?26:task.id===281?23:18;
   if(task.siegeMode==='hunt')task.command=true;
   if(task.siegeMode==='slip')silent=true;
   if(task.id===3)task.tip='马厩那班人认蓝穗，沿路留心点儿。';
   if(!leg&&pack.ninth){
     if(task.id===1)task.line='顺子|两排脚印，夹着一道鞋尖拖的。……马蹄印呢？';
     // The encounter on the hillside grows out of the actual rescue.
     // No extra checkpoint, errand or question at the river is required.
     if(task.id===132){
       task.interact='认一认他';task.caption='山房北坡　·　是杨九';
       task.line=['hush','word'].includes(pack.ninth)?
          '杨九|手还会松么？这回松两下。西岸那是我哥，他认得。':
          '杨九|顺子，是我！见了西岸的老兵，手松两下。他是我哥。'
     }
     if(task.id===133)task.line='顺子|石板上，杨九那只手才抬得起半寸。';
     if(task.id===134)task.tip='蹲低些，隔几步朝老兵松两下手。';
     if(task.id===135&&pack.ninthSign)task.line='顺子|枣红，往他指的那边去。白马在那里。';
     if(task.id===3)task.line=pack.ninth==='hush'?
       '马夫|杨九说你装得还成。御驾往热河去了，东哨还有马叫！':
       '马夫|杨九叫人架出去了，帽子还戴着。御驾往热河去了，东哨还有马叫！'
   }
   if(!leg&&pack.exchanged){
     if(task.id===1)task.line='顺子|这铳柄上怎么有两道刻痕？正硌着大拇指。';
     if(task.id===132&&pack.ninth)task.line='杨九|那两道是我哥刻的。西岸那个老兵。冲他松两下手，他认得。';
     if(task.id===133&&pack.ninth)task.line='顺子|拇指一摸，两道。手一松，两下。'
   }
   if(task.id===24&&(found&2))task.tip=pack.firstRide?.helped&&!pack.north?'东头有人牵着追兵。趁这会儿，把船叫过来。':'岸边还没人举旗，船工能靠过来。';
   if(!task.gain&&taken&&task.siegeMode==='slip'&&pursuit>=55)task.tip='刚才那几枪把人引过来了，先绕开。';
   if(task.id===12&&(found&1))task.tip='侍卫指的那面旗。打断旗绳，别让援兵过门。';
   if(pack.firstRide?.helped){
     if(task.id===5){task.line='顺子|田叔，听得见吗？';task.caption='到西配房撞钟，给田叔传信'}
     if(task.id===6){
       task.caption='上御桥，听东边的回钟';
       task.line='顺子|两下。田叔跑出去了。……追兵也跟着他走了。'
     }
     if(task.id===12&&!pack.north){
       task.waves=1;task.device=null;task.noReinforce=true;
       task.tip='东路的蹄声远了。守门的两个没走。'
     }
   }

   if(pack.north&&task.id===12)bankOrders();
   else ordersForBell()
 }
 function ordersForBell(){
   if(!pack.watchman)return;
   if(task.id===6){
      const double=pack.firstRide?.helped;
      task.caption=double?'上御桥，听回钟和梆子':'上御桥，听门班的梆子';
      task.line=double?'顺子|东边两下，是田叔。西边……三下！冯六还在！':'顺子|一、二……三。门班还在！他叫我往东走。'
   }
   if(task.id===12){
      task.tip='梆子响了，西墙有人引哨。走右手边，放慢马步，或下马伏低。';
      task.siegeMode='slip';silent=true;task.gateAnswer=true
   }
 }
 const nightRound=()=>ramble.active&&!ramble.trial&&ramble.sky===4&&!task?.dark;
 const carriesLight=e=>nightRound()&&!ramble.shade&&GardenRamble.bearer(e,task.id);
 const outsidePost=()=>ramble.active&&task?.id!==0&&options.difficulty!==2;
 const handsClear=()=>!held('Aim')&&!held('Fire')&&queued<clock&&!bash&&!reload&&clock-firedAt>3;
 function unarmed(){
   return kneeling||supporting()||taken&&royal.faint||handsClear()&&
       (crouch||openHand()||task?.palmAt!=null||veil.hidden||ride&&p.speed<4.7||outsidePost()&&!ride&&p.speed<3.25||vfx.inside(p)||
         options.difficulty===0&&!ride&&(p.speed<.3||p.hp<=36))
 }
 // The rear party is withdrawing south. Drawing the picket all
 // the way to the river buys them time too. A retreat back out of
 // the main gate, or an unrelated defence, retains its old limits.
 const northOfGate=()=>task.id===0&&!leg&&task.underWay&&p.z<1165.5;
 function course(dt,d){
   const type=task.siegeMode;
   lineNoise(dt);
   if(!cleared&&task.picket){
     for(const e of foes)if(e.forward&&e.hp&&d<12&&e.dist>15)standDown(e,true);
     if(task.roadOnly&&d<(ride?5.2:4)&&nav.line(p.x,p.z,task.x,task.z,.28,p.y))retreat(true)
   }
   if(!index&&!task.flanked&&p.z<1206&&abs(p.x-669)>15&&p.z>1199){
     task.flanked=true;
     // Both side arches let a low, silent rider pass behind the firing line.
     if(!shotCount&&!held('Aim'))retreat(true);
     else for(const e of foes)if(e.hp){e.trigger=max(3.05,e.trigger);e.stun=max(e.stun,1.12)}
     storyUI.toast('侧门切入　·　守军替你牵住了正面')
   }
   if(type==='hold'&&!cleared){
     if(d<=(task.id===0?27:24)||northOfGate()||task.id===0&&task.holdTime>=task.holdFor){
       if(!task.underWay){
         task.underWay=true;sound.play('signal');
         if(task.id===0&&activeCombat&&!captionTime)say('侍卫|把人往南撤！你先找个木障，别站在路心！',3.5)
       }
       task.holdTime+=dt;
       // Walking to the two on the stones completes a peaceful
       // crossing early. Waiting by the barricade remains possible.
       const halt=task.id===0&&task.gateCall;
       const byMen=halt?.pass&&!halt.done&&(crouch||openHand())&&!ride&&handsClear()&&!activeCombat&&
           clock-halt.pass>.86&&shelter.near(p)&&foes.some(e=>e.hp&&e.gateSign?.giving&&e.clear);
       if(!byMen&&task.id===0&&task.holdTime>=task.holdFor){
         // The escort made it through. Don't take back a spoken offer
         // in mid-sentence when the file gets the order to withdraw.
         // Hold only that agreement. Turning away ends the encounter.
         const e=manUnderSight();
         if(e?.truce?.accepted&&clock<e.truce.until&&mayDisarm()){
            task.holdTime=task.holdFor;
            return
         }
       }
       if(byMen||task.holdTime>=task.holdFor){
         const lead=relief.recall(foes,clock);
         if(lead)ear.play('fallIn',lead,p,yaw,clock);
         retreat();
         if(task.id===0&&!leg&&!byMen)relief.river(foes);
         const gate=byMen?'守军过去了　·　两个人还在石板上':lead?'守军已脱身　·　趁联军收队进园':'守军撤下来了　·　趁现在走';
         storyUI.toast(task.id===24?'船已靠岸　·　去见船工':task.id===0?gate:task.id===281?'追兵退开　·　快去开门':'守住了　·　趁空当行动')
       }
     }
   }
   if(task.command&&!cleared){
     // A unit that could not enter through a gate is never an invisible VIP.
     let leader=foes.find(e=>e.idx===(task.leader??0));
     if(!leader||(!leader.hp&&leader.traumaAt==null)||leader.approach==='waiting'){
       leader=foes.find(e=>e.hp&&e.approach!=='waiting');if(leader)task.leader=leader.idx
     }
     if(leader&&!leader.hp&&leader.traumaAt!=null){
       task.command=false;task.waves=wave+1;
       GardenRanks.broken(foes,leader,clock,canReadHand);
       for(const e of foes)if(e.hp)lowerGun(e);
       task.broken=true;
       const left=foes.some(e=>e.hp&&e.approach!=='waiting');
       storyUI.toast(left?'领队倒下　·　越过余兵，直取目标':
         task.id===3?'追兵倒了　·　去找马夫':task.id===18?'岸边静了　·　装满弹袋':'路通了　·　'+task.interact)
     }
   }
   if(type==='slip'&&activeCombat&&!task.exposed){
     task.exposed=true;storyUI.toast(pack.smokeWait?'行踪暴露　·　找掩护或迎战':'行踪暴露　·　放烟脱身或迎战')
   }
   // Passing through only counts on the correct side of a wall.
   if((task.rush||task.broken)&&!cleared&&d<(ride?5.7:4.2)&&nav.line(p.x,p.z,task.x,task.z,.28,p.y)){
     retreat();
     if(type==='push')storyUI.toast(task.name+'　·　已越过封锁')
   }
   if(!task.called&&!task.slipRead&&task.id>0&&!leg&&!captionTime&&!activeCombat&&clock-task.started>2&&d>36&&task.tip){
     task.called=true;say('顺子|'+task.tip,3.8)
   }
 }
 // What the player needs to do now, not the static text on the chapter page.
 function liveOrder(stage){
   if(task.obj==='royal'&&task.performed&&!arrived)return '扶他上马　·　让他踩着你的背';
   if(arrived)return task.name+'　·　'+(task.rush?'冲过封锁':'已抵达');
   if(!leg&&task.gain&&!task.underWay&&!cleared)return task.gain;
   if(leg&&task.device==='lock'&&cleared)return signals.aim.hp?task.caption:'走近查看'+task.name;
   if(leg&&!signals.aim.hp)return task.dark&&!activeCombat?'潜过暗哨，查验脚印':cleared?'穿过'+task.name:'设法绕过守兵 · '+task.name;
   if(task.rung&&cleared)return '钟声已传开　·　穿过'+task.name;
   if(task.extinguished)return cleared?task.interact:'避开余兵'+stage;
   if(task.broken)return '穿过缺口，'+task.interact;
   if(task.id===0&&!cleared&&task.gateCall?.pass&&!task.gateCall.done&&(crouch||openHand()))
      return '去石板上那两人身边';
   if(!cleared&&task.holdFor&&task.underWay){
      if(task.id===0&&task.holdTime>=task.holdFor)return '守军已过　·　他在等你';
      const act=northOfGate()?'守军正在撤离':goalDist()>(task.id===0?27:24)?'回到掩护位置':task.id===0?'掩护撤离':task.id===24?'掩护靠岸':task.id===281?'守住料门':'压住追兵';
      return act+'　'+Math.ceil(task.holdFor-task.holdTime)+' 秒';
   }
   if(!cleared&&task.siegeMode==='slip'&&task.exposed&&activeCombat)return '甩开哨兵　·　'+task.name;
   if(cleared&&northOfGate()&&canSeekHorse()&&!steed.tied(p))
      return storyUI.touching?'回前院问人，或点「寻马」':'回前院问人，或按 X 寻马';
   if(cleared&&task.count&&!task.rush)return task.name+'　·　'+task.interact;
   if(!leg&&task.device==='flag'&&task.noReinforce)return '旗已落　·　避开守兵';
   return task.caption+(!task.rush&&!task.command&&!task.holdFor?stage:'')
 }
 function showWatch(taking=false){
   return watchAt>=0&&clock-watchAt<3.16&&mode==='play'&&fps&&!ride&&!taking&&!held('Fire')&&
       !held('Aim')&&!ads&&!reload&&!bash&&!parry&&!bandage&&!bond.action&&!steed.motion&&!handsFull()&&
       !threat&&!activeCombat&&!pickup&&!evade&&!leap.active&&!veil.pose&&p.speed<1.2;
 }
 // A thumb can choose the offer below the sight. Capture a real
 // man and reload, or a single visible piece of brass. Never replay
 // the same press on a different action when the player moves.
 // Answer the actual guard, not the prompt that happened to be on
 // screen when the thumb went down. A call can be heard behind us,
 // but seeing the sign requires a view of the man, past the lintel.
 function givingGuard(){
   if(task.id!==0||cleared||arrived||!task.gateCall||task.gateCall.done||ride||
      !handsClear()||leap.active||evade||threat||melee||bandage||veil.pose||
      shotCount||ads>.2||foes.some(e=>e.warning))return;
   const e=foes.find(e=>e.gateSign?.giving&&e.hp&&e.clear);
   if(e&&e.gateSign.age>.22&&!e.stun&&!e.fire&&canSee(e))return e
 }
 const gateLook=pt();
 function seeHelper(e){
    if(!inViewOf(e))return false;
    gateLook.set(e.x,e.y+1.08,e.z);
    return !vfx.blocked(cam.position,gateLook)&&clearShot(cam.position,gateLook)
 }
 function inViewOf(e){
    gateLook.set(e.x,chest(e)+.28,e.z).project(cam);
    return gateLook.z>0&&gateLook.z<1&&abs(gateLook.x)<.984&&abs(gateLook.y)<.975
 }
 function openHand(){
   const q=task?.gateCall;
   return task?.id===0&&q?.offered!=null&&!q.done&&!cleared&&!arrived&&!ride&&
      handsClear()&&!evade&&!leap.active&&!veil.pose&&!bandage&&!threat&&!melee
 }
 // A hand signal is a line-of-sight exchange. Both men can change
 // their minds until the second opening of the old soldier's palm.
 function canShowSign(){
    if(task?.id!==134||!pack.ninth||leg||!task.watch||cleared||arrived||!field.speaker||
       cut||moment||ride||steed.motion||evade||leap.active||veil.pose||bandage||pickup||melee||
       threat||activeCombat||draw||ads>.18||!handsClear()||task.watch.scare)return false;
    const man=field.speaker,e=task.watch.actor;
    if(!e||e.alarm||e.fire||e.bash||man.fear>.38||p.speed>3.3)return false;
    const d=dist(p,man.x,man.z);
    if(d>7.3||d<.22||!nav.line(p.x,p.z,man.x,man.z,.16,p.y))return false;
    const angle=bearing(man.x-p.x,man.z-p.z)-yaw;
    return cos(angle)>(task.palmAt!=null?.13:.49);
 }
 function showSign(){
    if(task?.palmAt!=null||!canShowSign())return false;
    takeReins();switches.drop('KeyU');
    task.palmAt=clock;
    return true
 }
 function exchangeSign(){
    if(task.palmAt==null)return false;
    if(!canShowSign()||held('KeyE')){
       task.palmAt=null;
       return false
    }
    if(clock-task.palmAt>2.82){task.palmAt=null;return false}
    if(clock-task.palmAt>1.79&&field.speaker.returned){
       task.palmAt=null;task.signed=true;task.unseen=!task.exposed;
       const lane=path[task.i+1];
       if(lane){
         task.pointAt=clock;
         ear.play('neigh',{x:lane[0],z:lane[1]},p,yaw,clock,{across:true,distant:true})
       }
       task.interact='看老兵指的地方';
       task.line='顺子|那团黄的……是个人？枣红，走，凑近瞧瞧。';
       retreat(true);tapped=-1;
       storyUI.toast('他也松了两下手　·　看他指哪儿')
    }
    return true
 }
 function answerKey(e){
   return 'empty-'+e.number+'-'+task.gateCall.from
 }
 function answerGuard(key){
   if(task?.id!==0||!task.gateCall||task.gateCall.pass||task.gateCall.offered!=null||
      crouch||ready||gateLeaves.pushing||nearbyLeaf()||cut||moment)return false;
   const e=givingGuard();
   if(!e||!inViewOf(e)||key&&key!==answerKey(e))return false;
   takeReins();switches.drop('KeyU');
   task.gateCall.offered=clock;
   sound.play('rustle');
   say(task.gateCall.atDoor?'顺子|门是我敲的。借过。':'顺子|我……我去瞧瞧地上那俩人！',2.36);
   return true
 }
 // A traveller who kept his head down gets a chance to read the
 // man who turned. Never suggest waiting out a committed shot.
 const lastLook={who:null,at:-1,x:0,z:0};
 function eyesAtGate(mobile){
    if(!ramble.active||ramble.trial||!crouch||!firstFile()||!handsClear()||p.hp<=36||
       task.gateCall?.done||task.flanked||shard.flying||veil.pose||evade||leap.active||
       foes.some(e=>e.warning||e.fire||e.fired!=null||e.bash||e.sighted))return '';
    let guard,near;
    for(const e of foes){
       if(!e.hp||!e.clear||e.reload||e.stun||e.disarmed||e.drawnTo>clock)continue;
       if(activeCombat){
          if(e.alarm&&e.dist<31&&e.trigger>2.39&&(!guard||e.raisedAt<guard.raisedAt))guard=e
       }else if(!e.alarm){
          // Don't tell the traveller to stop while a second man can
          // recognise him even at rest. Let him get clear first.
          if(e.nearGlance>0&&e.dist<5.62&&e.notice>.085&&(!near||e.notice>near.notice))near=e;
          if(e.notice>(p.speed>.42?.19:.082)&&(!guard||e.notice>guard.notice))guard=e
       }
    }
    if(near)guard=near;
    if(!guard){
       if(activeCombat||p.speed>.42)return '';
       const turned=foes.find(e=>e.hadLook>0&&e.notice<.081&&e.hp&&e.clear&&
          !e.alarm&&!e.stun&&!e.reload&&!e.disarmed&&abs(norm(atan2(p.x-e.x,p.z-e.z)-e.dir))>.92);
       // On the first quiet beat, an actual turn can be read from
       // the coat. When it is hidden, describe only the paving, on
       // the evidence of the last visible man. Never track him unseen.
       const recent=clock>=lastLook.at&&clock-lastLook.at<1.56&&foes.includes(lastLook.who);
       const who=turned||(recent&&(lastLook.who.clear?lastLook.who:lastLook));
       const step=!who||options.difficulty===2?0:GardenPatrol.opening(p,yaw,who,foes,nav,streets);
       const path=step?(step>0?'右':'左')+'前方有空':'';
       if(turned)return '他转开了'+(path?'　·　'+path:'');
       return path?path+'　·　蹲着走':''
    }
    const a=norm(bearing(guard.x-p.x,guard.z-p.z)-yaw);
    const side=abs(a)>2.68?'身后':abs(a)<.42?'前面':(a>0?'右':'左')+(abs(a)>1.56?'后方':'边');
    if(activeCombat)return side+'有人发现你　·　低身拉开些';
    if(p.speed<=.42&&options.difficulty!==2){
       lastLook.who=guard;lastLook.at=clock;lastLook.x=guard.x;lastLook.z=guard.z
    }
    if(near){
       const step=options.difficulty===2?0:GardenPatrol.opening(p,yaw,near,foes,nav,streets);
       if(step)return side+'太近了　·　往'+(step>0?'右':'左')+'前让一步';
       return side+'太近了　·　'+(clock<throwAt?'先离远些':mobile?'投瓷片引开':'按 J 引开')
    }
    return side+'有人看过来　·　'+(p.speed>.42?'先停一步':'先别动')
 }
 function gateHint(mobile,thumb){
    const e=givingGuard();
    if(!e)return '';
    const note=e.gateSign;
    if(note.atDoor&&note.elapsed>=0&&!note.back)
       return note.elapsed>2.18?'':openHand()?'他点了头　·　慢慢走':'他让开了　·　慢些走';
    if(openHand())return note.elapsed<0?'举起空手　·　等他点头':
      note.elapsed<1.42?'他放低了枪　·　慢慢走':'去石板上那两人身边';
    if(note.elapsed>=0){
      if(note.back&&!crouch)return mobile?'他放低了枪　·　蹲伏后再往前':'他放低了枪　·　按 C 蹲下再往前';
      return '他放低了枪　·　蹲着往前走'
    }
    if(crouch)return note.atDoor?'他抬手了　·　慢些走':'停住　·　等他放低枪口';
    if(!inViewOf(e)){
       if(note.age>2.34)return '';
       const a=norm(bearing(e.x-p.x,e.z-p.z)-yaw);
       const dir=abs(a)>2.47?'身后':abs(a)<.19?'前面':a>0?'右边':'左边';
       return dir+'有人喊停　·　停步看看'
    }
    if(mobile)thumb.key=answerKey(e);
    const who=e.unit.french?'蓝衣兵':'红衣兵';
    return who+'抬手　·　'+(mobile?'停步，点此回应':'停步，U 回应或 C 蹲下')
 }
 // The gun stays down in the right hand. The open left hand rises at
 // the edge of the view and returns towards the shoulder on the nod.
 const raisedPalm={job:'reply',grip:pt(),open:1};
 function answerPose(){
    const at=task?.palmAt??elder.sign,passing=at!=null;
    if(!passing&&!openHand())return;
    const a=raisedPalm,t=clock-(passing?at:task.gateCall.offered);
    const u=clamp((t-.086)/.344,0,1),v=clamp((t-1.03)/.67,0,1);
    const low=crouch?.41:0,s=sin(yaw),c=cos(yaw);
    a.lift=u*u*(3-2*u);a.settle=v*v*(3-2*v);
    a.age=t;a.weight=clamp(t/.29,0,1);a.open=.31+.69*a.lift;
    if(passing){
       const beat=sin(PI*clamp((t-.28)/.86,0,1)*2)**2;
       a.open=.18+.82*beat;
       a.lift*=.75+.25*beat;
       a.settle=clamp((t-1.14)/.43,0,1);
       a.weight*=1-clamp((t-1.26)/.46,0,1)
    }
    const across=.31+.048*a.lift-.046*a.settle,forward=.335+.094*a.lift;
    a.grip.set(p.x-c*across+s*forward,p.y+1.04+.82*a.lift-.31*a.settle-low,
        p.z-s*across-c*forward);
    return a
 }
 function nearbyLeaf(){
   if(nav!==outside||abs(p.z-1212)>3.04||ride||arrived||range.active||moment||cut||kneeling||
       held('Aim')||held('Fire')||ads>.16||melee||threat||ready||leap.active||evade||handsFull()||
       bash||reload||bandage||pickup||steed.motion||veil.pose||royal.question||
       pitch<-.58||pitch>.92)return;
   return gateLeaves.near(p,yaw)
 }
 function openLeaf(){
   const q=nearbyLeaf();if(!q)return false;
   takeReins();switches.drop('KeyU');
   pack.leaves=gateLeaves.push(q,p,crouch,pack.leaves);
   if(!q.angle)hearDoor(q,crouch);
   return true
 }
 function hearDoor(q,quiet,shut=false,knocking=0){
   const at={x:q.center,z:q.origin,shut:shut?q.id:null,knocking};
   ear.play(quiet?'softGate':'portal',at,p,yaw,clock);
   // A second tap on the same board can still be heard. The man
   // already on his way need not stop to start the same walk again.
   const coming=shut&&foes.some(e=>e.hp&&e.inquiry?.lead&&e.inquiry.door===q&&e.inquiry.phase!=='return');
   if(!quiet&&!coming)callOut('portal',at)
 }
 function ringHere(q){
   return q&&!q.angle&&!taken&&!canMeet(true)&&!keeper.work&&!keeper.chatting
 }
 function ringGate(){
   const q=nearbyLeaf();
   if(!ringHere(q)||!gateLeaves.knock(q,p))return false;
   switches.drop('KeyY');takeReins();
   return true
 }
 function ringFalls(q,side,reply,man){
   // A reply is a local sound. It mustn't issue a second order or
   // give a soldier the rider's present position.
   if(reply){
     man.ringReply={bay:q.bay,side,until:clock+6.58};
     const same=side*(p.z-q.origin)>0;
     const at={x:q.center+.25*q.side,z:q.origin+.23*side};
     ear.play('portal',at,p,yaw,clock,{reply:true,same});
     if(!same&&!options.captions&&dist(at,p.x,p.z)<10.5&&!threat&&!melee&&!activeCombat)
       storyUI.toast('门那边也敲了一下')
   }else hearDoor(q,false,true,side)
 }
 function shutDoor(q,quiet){
   pack.leaves=gateLeaves.latch(q,pack.leaves);
   hearDoor(q,quiet,true)
 }
 function wordKey(e){return 'palm-'+e.number+'-'+e.fired}
 function pickKey(gun){return 'gun-'+gun.number}
 const pickWindow=.24;
 let offeredRifle=null,reachPress=null;
 function freeForPickup(){
    return !storyUI.touching&&!ready&&!careHint&&!carrying()&&!keeper.work&&!royal.care&&
       !melee&&!threat&&!panShot.active&&!saddleLine.active&&!ferry.active&&!evade&&
       !held('Aim')&&!held('Fire')&&!handsFull()&&!reload&&
       !(task.watch?.reach&&!cleared)&&!(canSeekHorse()&&steed.tied(p))&&
       !(paddock.near&&canAnswerWhistle())&&!(options.toggle&&canBind())
 }
 function sameRifle(gun){
    return gun&&gun===offeredRifle&&freeForPickup()&&availableGun()===gun
 }
 function takeWord(key){
    if(!storyUI.touching||mode!=='play'||cut||moment||arrived||threat||melee||held('Fire')||
       bandage||range.active||handsFull()||veil.pose||royal.question)return false;
    if(key==='smoke-care'){
       if(!offerSmoke()||held('KeyU'))return false;
       press('KeyG',true);press('KeyG',false);return pack.smokeWait>0
    }
    if(key==='shore-word'&&!held('KeyU'))return signalWest();
    if(key==='sidearm'){
       if(!canTakeSidearm()||held('KeyE')||held('KeyU'))return false;
       takeSidearm();return true
    }
    if(key&&key.startsWith('empty-')&&!held('KeyU'))return answerGuard(key);
    if(key&&key===gateLeaves.key(nearbyLeaf())&&!held('KeyU'))return openLeaf();
    if(key&&key===keeper.word&&!held('Aim')&&!held('KeyU')&&!ready){
       press('KeyU',true);press('KeyU',false);return true
    }
    if(ride)return false;
    const current=target&&!warningTo&&(mayDisarm()||mayCallEarly())&&wordKey(manUnderSight())===key;
    const ground=!current&&!ready&&availableGun();
    if(!current&&(!ground||pickKey(ground)!==key))return false;
    const chosen=current?'KeyU':'Digit1';
    if(held(chosen))return false;
    press(chosen,true);press(chosen,false);
    return true
 }
 function openingToMove(){
    if(threat||melee||reload||held('Aim')||held('Fire')||ads>.18||bandage||shield||pickup||canAnswerBlow())return false;
    return GardenMusket.canMove(foes,rounds,e=>{
       if(!e.unit.root.visible)return false;
       const at=pt(e.x,chest(e),e.z).project(cam);
       return at.z>0&&at.z<1&&abs(at.x)<.93&&abs(at.y)<.92
    })
 }
 function incomingWarning(){
   const aimed=foes.filter(e=>e.hp&&e.warning&&e.clear&&!e.stun).sort((a,b)=>a.warning-b.warning)[0];
   if(aimed){
      const incoming=norm(bearing(aimed.x-p.x,aimed.z-p.z)-yaw);
      const from=abs(incoming)>2.51?'身后':abs(incoming)<.183?'前面':incoming>0?'右边':'左边';
      return from+'还有人瞄着你'
   }
   return rounds.some(r=>!r.stopped)?'还有来枪　·　先避开':''
 }
 function actionTip(fallback,pickGun,saddleDrop,thumb){
   if(showWatch())return '';
   const call=keeper.hint(storyUI.touching);
   if(call&&!melee&&!threat){
     if(keeper.word&&storyUI.touching)thumb.key=keeper.word;
     return call
   }
   if(keeper.chatting&&!melee&&!threat)return '';
   if(task.thread?.read&&!task.thread.done&&!pickGun&&!threat&&!melee&&!bandage){
      const hand=foes.find(e=>e.gateSign?.thread&&e.gateSign.giving);
      if(hand&&hand.gateSign.age<4.36&&inViewOf(hand)){
         const danger=incomingWarning();
         if(danger)return danger;
         if(hand.gateSign.age<.89)return '他抬起手腕　·　有一截白布';
         return foes.some(e=>e.hp&&e.clear&&!e.gateSign&&!e.disarmed)?
           '他点了头　·　旁边的人还端着枪':'他让路了　·　慢慢走'
      }
   }
   const mobile=storyUI.touching;
   if(gateLeaves.pushing&&!ready&&!melee&&!threat&&!held('Aim')&&!held('Fire')&&
       !foes.some(e=>e.hp&&e.warning))return '';
   const leaf=nearbyLeaf();
   if(leaf){
      if(mobile)thumb.key=gateLeaves.key(leaf);
      if(leaf.angle)return (mobile?'点此':'U ')+(crouch?'轻掩朱门　·　托着门环':'带上朱门');
      if(!mobile&&ringHere(leaf))
         return (crouch?'U 轻推朱门':'U 推开朱门　·　蹲下能轻推')+'　·　Y 敲门环';
      return (mobile?'点此':'U ')+(crouch?'轻推朱门　·　托着门环':'推开朱门　·　蹲下能轻推')
   }
   if(ferry.ashore&&lamplighter.near(p)&&(held('Aim')||held('Fire')||ads>.18))
     return mobile?'松开瞄准，再问灯':'松开右键，再按 U 问灯';
   if(mayVisitLight())return lamplighter.speaking||mobile?'':'U 问灯　·　柳四';
   const leafBoat=pageInHand(),netTalk=readDayOff();
   if(netTalk){
      const ask=mobile?'点「'+netTalk+'」':'L '+netTalk;
      return leafBoat?.basket?ask+'　·　'+(mobile?'也能放回水里':'J 放回水里'):ask
   }
   if(leafBoat){
      const move=mobile?'点「'+leafBoat.order+'」':'J '+leafBoat.order;
      if(leafBoat.order==='放纸船')return move+(leafBoat.low?'　·　低头看池沿':'　·　朱印还在船头');
      if(leafBoat.basket)return leafBoat.wait?'':move+'　·　让阿衡松手';
      if(leafBoat.far)return (mobile?'按住「往回拨」':'按住 J')+'　·　带回岸边';
      if(leafBoat.wait)return '';
      return move+(leafBoat.order==='拨水'?'　·　朝水上的金点去':'　·　看向水面能改道')
   }
   const landing=pier();
   const kite=kiteByHand();
   if(kite){
      if(swallow.reading())return '';
      const title=kite.other?'　·　'+(mobile?'点「'+kite.other+'」':'Y '+kite.other):'　·　'+kite.title;
      return (mobile?'点「'+kite.order+'」':'U '+kite.order)+title+(!mobile&&canSkip()?'　·　J 打水漂':'')
   }
   const skipTip=skipping?.hint();
   if(skipTip&&!threat&&!activeCombat&&!held('Aim')&&!held('Fire')&&
      (!skipping.showing||canSkip()&&!meetTea()&&!reachUmbrella()))return skipTip;
   const shore=canSkip()&&clock>=throwAt&&!skipping.flying;
   if(shore&&!mobile&&!landing&&!meetTea()&&!reachUmbrella()&&!mayVisitLight())
     return 'J 打水漂　·　长按掷远些';
   if(landing&&steed.banking&&steed.phase==='coming')return '枣红绕岸　·　还有约 '+Math.ceil(dist(p,steed.horse.x,steed.horse.z))+' 米';
   if(carrying()&&!melee&&!threat&&!held('Aim')&&!activeCombat&&
        (ferry.ashore||landing||supporting()&&ferry.here(p,4.16))){
     const care=mobile?'按住「搀扶」推摇杆':'按住 E 和 W 搀扶';
     if(supporting())return !ferry.here(p,3.34)?'搀扶同行':mobile?'松手可登船':'松开 E，再按 U 登船';
     if(landing)return (mobile?'点「登船」':'U 登船')+'　·　'+care;
     if(ferry.ashore)return care
   }
   if(landing)return ride?(mobile?'先下马，再登船':'X 下马　·　'+landing.name):
     (mobile?'点「登船」':'U 登船')+'　·　'+(shore&&!mobile?'J 打水漂':landing.name);
   if(ferry.ashore&&!threat&&!melee&&!ads)
     return guide.mark?'':(mobile?'打开舆图找添灯人':'M 搜「添灯人」');
   if(ride&&saddleToggle())return mobile?'点「套红结」　·　拉下木障':'B 套红结　·　拉下木障';
   if(!bash&&!threat&&!canAnswerBlow()&&!reload&&!bandage&&looseToggle()){
     thumb.pin=true;
     // A brass pin and a surrendered gun can line up. Preserve both
     // actions, including the touch prompt and the separate stock button.
     if(!melee&&!ready&&pickGun&&!canBind()&&!askBesideRifle(pickGun)){
        if(mobile)thumb.key=pickKey(pickGun);
        else if(freeForPickup())thumb.rifle=pickGun;
        return mobile?'点这里拾枪　·　也可砸红结':(thumb.rifle?'E 或 ':'')+'1 拾线膛枪　·　B 砸红结'
     }
     if(!pickGun){
        const way=!melee&&!ready&&aroundDrop();
        if(way)return way+(mobile?'　·　砸红结':'　·　B 砸红结');
        return mobile?'点「砸红结」　·　用枪托砸松木障':'B 用枪托砸红结　·　木障会落下'
     }
   }
   if(chipLamp&&!threat){
      const key=mobile?'点「砸灯」':'J 投瓷片砸灯';
      return stillLamp(chipLamp)?'灯稳了　·　'+key:'等灯停住　·　'+key
   }
   if(shard.lobbed&&!threat)return '';
   const slip=roadInDark(mobile);
   if(slip)return slip;
   if(target?.device==='shade'&&!boreObstructed&&!triggerBlocked()&&!threat)
     return '能打灭风灯　·　枪声会惊动他们';
   if(target?.device==='barrel'&&!boreObstructed&&!triggerBlocked()){
     if(warningTo)return '先稳着　·　看他的手';
     if(mayDisarm()||mayCallEarly()){
       if(mobile)thumb.key=wordKey(target.owner);
       return mobile?'点此缴械　·　射击打落长枪':'U 喝令缴械　·　开火打落长枪'
     }
     return mobile?'瞄着枪管　·　点「射击」打落长枪':'瞄着枪管　·　开火打落长枪'
   }
   if(!threat&&!melee&&target?.device==='cord'&&ads>.43&&!reload&&(clip[weapon]||mayDrawSecond())){
     if(!boreObstructed&&ads>.63&&mayDrawSecond()&&otherLoaded())return '';
     return boreObstructed?'枪口被挡　·　挪一步':mobile?'点「射击」打断红结，木障会落下':'红结拴着木障　·　左键打断';
   }
   if(!melee&&!pickGun&&!ready&&!bandage&&!reload&&clock-firedAt<2.85&&
      (!target||target.disarmed)&&foes.some(e=>e.disarmed&&e.shedAt===firedAt&&e.departure===firedAt)){
      const risk=incomingWarning();
      if(risk)return risk;
      if(foes.some(e=>e.hp&&e.alarm&&e.clear&&!e.stun&&!e.reload))return '还有枪口朝这儿　·　先找掩护';
      if(clock-firedAt<1.18)return ''
   }
   if(!threat&&!melee&&!pickGun&&!ready&&!held('Fire')&&!bandage){
      const recent=foes.find(e=>e.disarmed&&e.appeal&&(clock-e.departure<4.7||
         foes.some(o=>o.hp&&o.tarry?.yielded===e.number&&GardenMercy.grace(o.tarry,clock)))&&firedAt<e.departure&&salvage.droppedBy(e.number)?.landed);
      if(recent&&(!target||target===recent)&&abs(norm(bearing(recent.x-p.x,recent.z-p.z)-yaw))<1.18){
         const risk=incomingWarning();
         if(risk)return risk;
         if(recent.appeal.seen>0){
            const waiting=foes.filter(e=>e.hp&&e.tarry?.yielded===recent.number);
            if(waiting.length){
               if(foes.some(e=>e.hp&&e.alarm&&e.clear&&!e.tarry&&!e.reload))return '还有人端着枪';
               const motion=waiting.find(e=>e.clear&&e.tarry.signalman&&GardenMercy.grace(e.tarry,clock)>1.43);
               if(motion){
                  const spot=pt(motion.x,chest(motion),motion.z).project(cam);
                  const nod=abs(spot.x)<.88&&abs(spot.y)<1&&abs(spot.z)<1&&clock-motion.tarry.granted<1.36;
                  return (nod?'他摆手示意':'枪口压下了')+(pack.improved?'　·　取弹包':'　·　走近拾枪')
               }
               return '枪口压下了　·　走近拾枪'
            }
         }
      }
      if(!held('Aim')&&foes.some(e=>e.hp&&e.clear&&e.tarry?.received!=null&&GardenMercy.grace(e.tarry,clock))&&
         !rounds.some(r=>!r.stopped)&&!foes.some(e=>e.hp&&e.alarm&&e.clear&&!e.tarry&&!e.reload)){
         if(foes.some(e=>e.hp&&e.clear&&e.tarry?.received!=null&&GardenMercy.grace(e.tarry,clock)<1.43&&!e.reload))
            return '他要抬枪了　·　快走';
         return '拿到了　·　趁现在退开'
      }
      if(target?.disarmed&&!target.giver)return '他已经举手了'
   }
   if(kettle.busy&&!threat&&!activeCombat)return kettle.title;
   if(ramble.active&&!ramble.trial&&elder.near(p,11)&&!threat&&!activeCombat){
      if(elder.from!=null)return !ramble.palmSign&&!pack.exchanged?'听他把话说完':'等他回个手势';
      const label=westPrompt();
      if(label){
        if(!freeWest(label))return label;
        if(mobile&&paperBeside()){
           const beside=offerBandage()?'长按包扎':careHint?'长按照料枣红':'长按交互';
           return beside+'　·　点「'+paperCue()+'」'
        }
        if(mobile)thumb.key='shore-word';
        return (mobile?'轻触':'U ')+label
      }
   }
   if(warningTo)return '先稳着　·　看他的手';
   if(mayCallEarly()){
      if(mobile)thumb.key=wordKey(manUnderSight());
      return mobile?'瞄稳了　·　点这里缴械':'瞄稳了　·　U 喝令缴械'
   }
   if(mayDisarm()){
      if(mobile)thumb.key=wordKey(manUnderSight());
      const word=manUnderSight()?.truce;
      const cue=word?.accepted?word.until-clock<1.24?'趁现在':'他在等你开口':'他犹豫了';
      return cue+(mobile?'　·　点这里缴械':'　·　U 让他放下枪')
   }
   if(canTakeSidearm()){
      // On a keyboard there is no tap target. A shot across the lane
      // must not hide the only hint for 2 while his arm is still out.
      thumb.sidearm=true;
      if(mobile){
         thumb.key='sidearm';
         return '接短铳 · 留 1 发备弹'
      }
      const other=pickGun?'　·　1 拾长枪':canCallGuard()?'　·　U 救人':'';
      return '2 接短铳　·　留 1 发备弹'+other
   }
   if(canCallGuard()){
      if(pickGun)return mobile?'点「拾枪」或「救人」':'1 拾线膛枪　·　U 救人';
      return (mobile?'点「救人」':'U 救人')+'　·　招呼侍卫'
   }
   if(task.ninth&&!task.ninth.answered&&field.speaker?.returning&&shelter.near(p,6.35)&&!held('Aim')&&!reload&&!ready&&!veil.pose)
     return '侍卫在赶来　·　也可以迎上去';
   if(dressingCue==='take')return mobile?'点「拾布」取回':'U 拾回裹伤布';
   if(dressingCue==='alone')return (mobile?'点「抛布」':'U 抛布')+'　·　他在伸手，余 '+pack.cloth+' 条';
   if(dressingCue==='palm')return (mobile?'点「抛布」':'U 抛布')+'　·　给伤兵，余 '+pack.cloth+' 条';
   if(dressingCue==='give')return (mobile?'点「抛布」':'U 抛布')+'　·　用一条，现有 '+pack.cloth+' 条';
   const parcel=reachParcel();
   const treasure=reachWork()||meetShoe()||meetTea()||reachUmbrella()||offerPit();
   if(backFromTea()){
      if(!mobile)return (treasure?'U '+treasure.order+'　·　':'')+(canBind()?'按住 E 裹伤　·　':'')+'L 回原处';
      if(treasure?.act==='drink')return ''
   }
   if(treasure)return (mobile?'点「'+treasure.order+'」':'U '+treasure.order)+'　·　'+treasure.title;
   // Leave the food within reach. Don't call out a handful of beans
   // over the gunner's warning or a shot we are trying to answer.
   if(parcel&&!(parcel.bit===4&&(activeCombat||rounds.length||clock-lastVolley<7.5)))
     return (mobile?'点「'+parcel.order+'」':'U '+parcel.order)+'　·　田叔留的';
   if(ramble.active&&eaves.working&&calmTea())return '';
   if(!range.active&&!ferry.active&&!ferry.ashore&&!ford.active&&!ready&&!arrived&&!melee){
      const who=errand.near(p,pack.shoe);
      if(who&&who!=='fish'&&!errand.status().wait){
         if(held('Aim')||held('Fire')||ads>.16)return who==='father'?'周五躲开了　·　先放下枪':'毛豆在躲　·　先放下枪';
         if(activeCombat||threat)return '有人在开枪　·　先避一避';
         if(who==='hail'&&errand.status().held>0)return ride?'毛豆停下了　·　勒住马，靠近接鞋':'毛豆在等你　·　走近些接鞋'
      }
   }
   if(kneeling)return steed.motion?'翻身上马':steed.near(p)?'按住 E 跪稳　·　让他踩着背上马'+(taken?'　·　X 停下':''):'等枣红靠近';
   if(steed.motion)return ride?'翻身下马':'踩镫上马';
   if(!threat&&!passage.visit?.available&&!crossingWatch.action&&!reload&&!bandage&&!bond.action&&!evade){
     if(theatre.lowered&&!activeCombat&&!held('Aim')&&!held('Fire'))return theatre.hint(mobile);
     const hint=west.hint(mobile,target,!!clip[weapon]);
     if(hint)return hint
   }
   if(paddock.pin&&!threat){
     const pin=paddock.pin;
     if(target===pin&&ads>.22&&!boreObstructed&&!triggerBlocked())
        return mobile?'点「射击」打落闸销':'左键打落红布下的闸销';
     if(paddock.near)return mobile?'点「拔销」解开驮马':
        !reload&&clip[weapon]&&pin.dist>1.4?'E 拔销　·　也能瞄红布':'E 拔销　·　解开驮马';
     if(pin.dist<20){
        if(ads>.42&&abs(norm(bearing(pin.x-p.x,pin.z-p.z)-yaw))<.65){
          const lane=pinOpening(pin);
          if(lane)return lane
        }
        if(!clip[weapon]||reload)return '走近红布　·　可以徒手拔销';
        if(!ads)return '走近拔销　·　或瞄准红布开枪'
     }
   }
   if(!saddleDrop&&!saddleLine.active&&canAnswerWhistle()&&!guide.mark&&!guide.goal&&paddock.prompt&&clock>horseHint&&!held('Aim')&&!held('Fire'))
     return mobile?'西行撞钟　·　也能点「回哨」找田叔':'西行撞钟　·　或按 U 回哨找田叔';
   if(canSeekHorse()&&steed.tied(p)&&!threat)return mobile?'点「解缰」带走枣红':'E 或 X 解下枣红　·　可先骑马进园';
   if(taken&&ride&&royal.sliding)return mobile?'点「护住」接住他':'按 L 接住他';
   if(taken&&royal.faint)return handsFull()?'托住他，慢慢走':'按住 L 反手抓紧，慢慢走';
   if(veil.pose==='water'){
      const release=switches.has('KeyH')?(mobile?'点「换气」':'再按 H 换气'):mobile?'松手换气':'松开 H 换气';
      return (veil.age<6?'屏气　':'快上来　')+Math.ceil(9-veil.age)+' 秒　·　'+release
   }
   if(veil.pose==='fallen'&&stoneBeside()){
      const rise=switches.has('KeyH')?(mobile?'点「起身」':'H 起身'):mobile?'松手起身':'松开 H 起身';
      if(maySignalStone())return mobile?'点「让他扔」　·　也能等一等':'J 让他扔　·　也能等一等';
      if(task.stone?.landed){
        if(stoneSearch(task.stone))return '趁他在查，'+rise
      }
      return rise
   }
   if(veil.pose==='fallen'){
      const rise=switches.has('KeyH')?(mobile?'点「起身」':'再按 H 起身'):mobile?'松手起身':'松开 H 起身';
      if(quietStones()&&!cleared&&!arrived){
         const can=index>stable&&clock>=neighAt&&horseHears();
         const hint=GardenInspection.atFeet(foes,p,clock,underHoof,can,veil.age);
         if(hint==='近')return '他俯下身了　·　别动';
         if(hint==='唤')return mobile?'引开他　·　点「马嘶」':'引开他　·　按 N 让枣红出声';
         if(hint==='听')return '枣红叫了　·　听脚步';
         if(hint==='走')return '脚步远了　·　'+rise;
         if(hint==='停')return '脚步停了　·　'+rise;
         if(hint==='偏')return '他在听马嘶　·　'+rise;
         if(hint==='回')return '他回来了　·　别动';
         if(hint==='等')return '脚步就在身边　·　别动';
         if(index>stable&&horseHears()&&clock<neighAt&&neighAt-clock<5.43)return '听清脚步　·　等一等'
      }
      if(veil.age<1.6||foes.some(e=>e.hp&&e.clear&&e.dist<3.28)){
         return taken?'一起伏下了　·　别动':'装死　·　别动'
      }
      return '留意脚步　·　'+rise
   }
   if(bandage)return '扎紧伤口　·　'+Math.ceil(3-bandage)+' 秒';
   if(bySling()&&!threat&&!melee&&!ready&&!held('Aim'))
      return mobile?'点「抽枪」取鞍边的线膛枪':'4 抽枪　·　鞍边还挂着一支';
   if(ride&&saddleLoot(true)&&!threat&&!melee){
      if(!saddleDrop)return mobile?'弹包已满　·　点「挂枪」':'弹包已满　·　4 挂枪';
      return mobile?'收弹包，或把枪挂在鞍边':'3 收弹包　·　4 挂枪留一发'
   }
   if(saddleDrop&&!threat&&!melee){
      const key=pack.improved?'收弹包':'挑枪';
      const action=mobile?'点「'+key+'」':(useThird()?'3 ':'U ')+key;
      return action+'　·　'+(offerBandage()?(mobile?'长按包扎':'按住 E 包扎'):'不用下马')
   }
   if(pickGun&&!threat&&(interact>0||arrived)&&!workInHand()){
      // The separate touch control keeps its own target through the
      // last syllable. Another tap on the speaker never claims this gun.
      if(mobile)return fallback;
      return '1 拾线膛枪　·　已装好'
   }
   if(pickGun&&!threat&&!ready){
      if(mobile)thumb.key=pickKey(pickGun);
      else if(freeForPickup()){
         thumb.rifle=pickGun;
         if(askBesideRifle(pickGun))return 'E 或 1 拾线膛枪　·　U 问路';
         return canBind()?'轻点 E 拾线膛枪　·　按住 E 包扎':'E 或 1 拾线膛枪　·　已装好'
      }
      if(offerBandage()){
         if(mobile)thumb.pair=true;
         return mobile?'长按包扎':'1 拾线膛枪　·　按住 E 包扎'
      }
      if(mobile&&askBesideRifle(pickGun))return '点这里拾枪　·　也可点「问路」';
      return mobile?'点这里拾枪　·　已装好':'按 1 拾线膛枪　·　已装好'
   }
   if(besideChest()&&canBind())return mobile?'停步长按包手　·　推杆带走':'按住 E 包手　·　直走带上布';
   if(ride&&offerBandage())return (mobile?'勒停了　·　长按包扎':'马背上按住 E 包扎')+'　·　布条 '+pack.cloth;
   if(task.linen&&!arrived&&p.hp<70&&goalDist()<14&&cleared&&!activeCombat&&!threat)
     return '箱里有布　·　停步可包手';
   if(task.watch&&!cleared&&!activeCombat&&!threat&&!reload&&!ads&&!bandage&&!steed.motion&&!leap.air){
     if(task.watch.nearby&&!veil.pose&&clock-firedAt<=3&&task.watch.actor)return '枪声还没过去　·　先躲开他的视线';
     if(task.palmAt!=null)return '他看见了，等他还个手势';
     if(canShowSign()){
        if(task.watch.reach&&task.watch.open)return mobile?'点「手势」或「行动」':'U 打手势　·　E 趁现在问话';
        return mobile?'点「手势」　·　也能等马嘶':'U 打手势　·　也能等马嘶'
     }
     const hint=task.watch.hint({ride,mobile,duck:crouch,smokeWait:pack.smokeWait,silver:pack.silver,cloth:pack.cloth,bow:veil.pose==='bow',answer:veil.answer});
     if(hint||task.watch.choice)return hint
   }
   if(task.watch?.pursuitOnly&&near&&!cleared&&!threat&&!melee&&!reload&&!ads&&!veil.pose){
     if(task.passTime)return '追兵移开了枪口　·　再等一息';
     if(crouch)return pack.smokeWait>0?'收枪蹲稳，等追兵移开枪口':mobile?'蹲住别开枪　·　可放烟':'蹲住别开枪　·　或 G 放烟';
     return mobile?'收枪蹲下　·　等追兵走开':'收枪按 C 蹲下　·　等追兵走开'
   }
   if(cleared&&task.watch?.site.inspect&&!ready)return arrived?'':'到灯下'+task.interact;
   if(veil.pose==='bow')return veil.answer||(veil.knee?(veil.knee===1?'慢慢俯下身，别松手':'双膝着地'):
     mobile?'别松「低头」，可以长按「跪叩」':'低头不动　·　按住 C 跪叩　1 递钱　2 指路　3 装哑');
   if(crossingWatch.gate&&!steed.motion&&!melee&&!threat&&!reload&&!ads){
     if(hurtBadly()&&offerBandage()&&p.speed<.12&&!held('KeyU')&&!crossingWatch.assisting)
       return (mobile?'先长按包扎':'先停步按住 E 包扎')+'　·　余布 '+pack.cloth;
     if(guide.mark&&!activeCombat&&!ready&&!near&&!crossingWatch.assisting&&goalDist()>30)return '';
     if(!index&&task.id===0&&!ramble.active&&!leg&&!arrived&&!cleared&&!guide.mark&&
        !activeCombat&&!shotCount&&!crouch&&!crossingWatch.assisting&&!task.gateCall){
       if(!task.bridgeCall&&!guide.goal&&p.z>1233&&abs(p.x-669)<3.4&&p.speed<.32)
         return mobile?'直走进门　·　点「寻马」吹哨':'直走进门　·　X 吹哨找马';
       const heard=task.bridgeCall;
       if(heard&&guide.goal?.id===4&&p.z>1216){
          const beat=GardenBridgeCall.echo(heard,clock);
          if(beat==='whistle')return '吹一声短哨……';
          if(beat==='direction')
            return GardenMusket.direction(bearing(heard.x-p.x,heard.z-p.z)-yaw)+'传来马嘶　·　东石桥';
          if(beat==='voice')return ''
       }
     }
     if(guide.goal?.id===4&&!index&&(abs(p.x-669)>3.4||p.z>1234))
       return p.z>1216?'小门能进　·　不必惊动门班':'';
     return crossingWatch.hint(mobile,ride)
   }
   if(refusal)return ride?'枣红怕火　·　X 下马，走到它颈边':steed.near(p)?'按住 E 蒙住马眼　·　再牵它过门':'X 唤枣红到身边';
   if(led)return '蒙住眼了　·　步行牵它越过火门';
   if(taken&&royal.care)return safe<70&&pack.cloth?'给他扎紧伤口　·　别松 Y':'喂他喝口水　·　别松 Y';
   if(canRest())return mobile?'东湖门岸　·　点「歇脚」下马':'东湖门岸　·　U 下马歇脚';
   if(carrying()&&!ready&&!arrived&&!activeCombat&&!threat&&!reload&&!held('Aim')){
     const walk=mobile?'按住 E 搀扶，推摇杆走':'按住 E 搀扶，同时按 W 走';
     if(!supporting()||p.speed<.12){
       if(canBind())return mobile?'停步按住 E 包扎　·　推摇杆再搀扶':'停步按住 E 包扎　·　W + E 搀扶';
       return walk+(mobile?'':canFeign()?'　·　按住 H 装死':'　·　X 上马　Y '+(safe<70&&pack.cloth?'替他包扎':'喂水'))
     }
     if(canFeign())return mobile?'停步长按「装死」一起伏地':'松开 E　·　按住 H 一起装死';
     return mobile?'按住 E 搀扶':'搀扶中　·　松开 E 停步'
   }
   if((task.id===246||task.id===254)&&task.busy&&roadside&&!activeCombat&&!melee&&!threat)return roadside;
   if(handsFull()&&!arrived&&!ready){
     const arm=royal.side<0?'左肩':royal.side>0?'右肩':'后背';
     if(shield>0)return '伏低了　·　护着'+arm;
     if(bond.scared&&shieldRest<=0)return '枣红受惊　·　C 伏低';
     if(royal.strain>.28)return bond.scared||activeCombat||threat?'收缰护住'+arm+'　·　'+freeHand()+' 腾手':'缰绳收紧了　·　'+freeHand()+' 提速';
     return '护着'+arm+'　·　'+(activeCombat||threat||leap.active?'A / D 转肩':freeHand()+' 腾手')
   }
   if(task.id===257&&task.bolted&&ride&&!arrived&&!ready){
     if(shield>0)return '伏低了　·　冲过桥头';
     return shieldRest>0?'喘口气　·　按住 L 抓牢':'按住 L 抓牢，C 伏低冲过桥头'
   }
   if(aidedLoad()&&reload)return '他在身后替你装药　·　放缓些';
   if(taken&&ride&&royal.tired&&!activeCombat)return '勒马歇一歇　·　或下马，按住 Y 喂水';
   if(taken&&ride&&(activeCombat||threat||leap.active))return '按住 L 护紧　·　A / D 转肩'+(shieldRest>0?'':'　·　C 伏低');
   if(bond.scared&&ride){
      if(!alert.hidden||shield>0||held('Aim')||ads>.18)return '';
      return shieldRest>0?'枣红受惊了　·　慢些走':'枣红受惊了　·　C 伏低安抚'
   }
   if(careHint&&!activeCombat&&!ready&&!arrived)return (careHint==='quiet'?'':'按住 E ')+GardenBridle.words[careHint];
   if(passage.visit?.available){
     const {pulling,draw,helper}=passage.visit;
     if(helper)return roadside;
     if(pulling)return (mobile?'带绳往前走':'按住 U 带绳往前走')+'　·　还差 '+(Math.ceil((1-draw)*31.2)/10)+' 米';
     return (mobile?'按住「拉绳」':'按住 U ')+'往前走，'+(draw?'接着拉':'帮他落闸')
   }
   if(task.id===92&&!arrived&&!ready&&!cleared&&!aimed&&!held('Aim')&&!reload&&
      !melee&&!bandage&&!guide.mark&&!guide.goal&&(task.wet||task.extinguished)){
      if(near&&vfx.inside(p))return '藏在烟里　·　等他们失去踪迹';
      if(activeCombat&&goalDist()<11)return pack.smokeWait?'沿河边退开　·　甩开追兵':mobile?'点「烟幕」　·　掩护下桥':'G 放烟　·　掩护下桥';
      if(!activeCombat&&!roadside){
         if(near&&unarmed())return '别出声　·　听他们走远';
         if(ride)return mobile?'轻推摇杆　·　沿河去桥脚':'松开 Shift　·　沿河去桥脚';
         if(crouch)return '沿河低身走　·　到桥脚停一停';
         return mobile?'点「蹲伏」　·　沿河去桥脚':'按 C 蹲伏　·　沿河去桥脚'
      }
   }
   if(!pickGun&&!threat&&!melee){
     const help=aroundDrop();
     if(help){thumb.around=true;return help}
   }
   if(offerSmoke()){
      if(mobile)thumb.key='smoke-care';
      return mobile?'点这里放烟　·　再包扎':'G 放烟　·　再停步包扎'
   }
   if(vfx.smoke>0&&smokeCare()){
      if(vfx.inside(p)&&!activeCombat&&!rounds.length&&held('Aim'))
         return '松开瞄准　·　烟里能包扎';
      if(vfx.smoke>8.48&&!vfx.inside(p)&&!bandage)return ''
   }
   if(offerBandage())return (vfx.inside(p)&&p.speed<.08?'烟里按住 E 包扎':'停步按住 E 包扎')+
     (canFeign()?'　·　按住 H 装死':'　·　布条 '+pack.cloth);
   if(task.obj!=='royal'&&chapter>=12&&canGather()&&!pack.improved&&near&&!activeCombat&&!ready)return '按 1 换用缴来的线膛枪';
   if(arrived||ready||threat||melee||navBlock>.55)return fallback;
   if(steed.phase==='coming')return '枣红正在赶来　·　靠近后再上马';
   if(horseHint>clock&&!ride&&!steed.away&&!activeCombat){
     // Tie this instruction to the actual interaction. A timed banner
     // could still say "mount" after the rider had already taken the seat.
     if(index===stable+1&&steed.near(p))return mobile?'点「上马」或步行让枣红跟随':'X 上马　·　步行时枣红会跟随';
     return steed.near(p)?(mobile?'枣红在身边　·　点「上马」':'枣红在身边　·　X 上马'):(mobile?'点「唤马」叫回枣红':'X 唤马　·　不必回头找马');
   }
   if((guide.mark||guide.goal)&&!activeCombat&&!threat&&!melee&&!bandage&&!aimed&&!reload)return '';
   if(passage.mark?.hp&&!melee&&!threat&&ads>.56){
      if((blockedMark&&!target)||(target===passage.mark&&boreObstructed))return '枪路被挡　·　往前或向侧面挪几步';
      if(target?.device==='jar'&&!reload&&clip[weapon])return '击碎蓝缸　·　水能浇灭副捻';
      if(target?.device==='slit'&&!reload&&clip[weapon])return '枪管露在外面　·　打它，掩护传事人'
   }
   if(roadside)return roadside;
   if(ramble.trial&&!shotCount&&!activeCombat&&!guide.mark&&!threat&&!melee&&!ride&&!crouch&&!ads&&
       elapsed<6&&p.speed<.18&&target&&!target.object&&target.hp&&!target.disarmed&&
       !boreObstructed&&!triggerBlocked()&&handsClear())
     return mobile?'准星亮了 · 点「射击」':'准星亮了 · 左键开火';
   // A traveller can answer the same guard during an unscripted
   // ride. Once he waves you by, do not teach shooting at his coat.
   if(task.id===0&&!cleared&&!shotCount&&!ride&&!held('Aim')&&!held('Fire')&&ads<.2&&!reload){
      const words=gateHint(mobile,thumb);
      if(words||task.gateCall?.pass&&!task.gateCall.done&&!activeCombat&&!melee&&!threat)return words;
      const wary=eyesAtGate(mobile);
      if(wary)return wary
   }
   if(ramble.active&&!activeCombat&&!melee&&!threat&&!guide.mark)
     return ride&&elapsed<8?(mobile?'点下马就能走小路':'X 下马　·　Shift 策马'):'';
   if(task.cutAndRun&&!task.extinguished)return '冲到火捻旁　·　灭火就能撤走';
   if(task.shadow&&!activeCombat&&!cleared)return '背阴处可潜行　·　别开枪';
   if(task.rung&&cleared)return '钟已响　·　继续前行';
   if(shield>0)return '已伏低　·　趁现在冲过去';
   if(task.rush&&!cleared&&!canSprint()){
     if(hurtBadly())return ride?'拉住缰，避开枪口再下马':'贴地挪到掩护后面';
     if(reload)return '装好再冲　·　也可以先收手';
     if(crouch)return mobile?'蹲着绕开　·　再点蹲伏起身':'蹲着绕开　·　C 起身';
     return '慢些走，缓一口气'
   }
   if(task.rush&&!cleared&&ride&&shieldRest>0)return mobile?'推满摇杆加速':'Shift 加速';
   if(task.rush&&!cleared){
     if(ride){
       if(!foes.some(e=>e.hp&&e.clear&&e.dist<47))return mobile?'看清转弯再推满摇杆':'看清转弯再按 Shift 加速';
       return mobile?'推满摇杆加速　·　排枪前点伏低':'Shift 加速　·　排枪前按 C 伏低'
     }
     return GardenVigil.rush({inside:vfx.inside(p),casting:vfx.smoke>8.55,wait:pack.smokeWait,
       bridge:task.id===20,far:passage.remaining>29,active:activeCombat,mobile})
   }
   if(underHoof!=null&&!veil.pose&&clock-underHoof<13.2&&quietStones()&&
      !cleared&&!ride&&!reload&&!ads&&!held('Fire')&&!held('Aim')&&!activeCombat&&!threat){
      const note=GardenInspection.onRising(foes,p,clock,underHoof,crouch);
      if(note)return note
   }
   // Let a player who stops beside the men discover the same
   // option as the touch button. A warning, an actual outstretched
   // hand or the choice to aim still has precedence.
   if(task.id&&!ride&&!cleared&&!veil.pose&&p.speed<.39&&!reload&&!held('Fire')&&
      !held('Aim')&&ads<.18&&!bash&&!pickup&&!leap.active&&shelter.near(p)&&canFeign()){
      const risk=incomingWarning();
      if(risk)return risk;
      if(options.toggle)return mobile?'靠着他们　·　点「装死」':'靠着他们　·　按 H 装死';
      return mobile?'靠着他们　·　长按「装死」':'靠着他们　·　按住 H 装死'
   }
   if(!task.slipRead&&!activeCombat&&!ads){
     const sign=wayside.clue(cam);
     if(sign)return sign.side+'蓝穗　·　靠近取烟药和'+((task.id===3||task.id===186)&&pack.cloth<6?'裹布':'巡路图')
   }
   if(task.id===0&&!task.flanked&&gardenSideDoor(p))return roadWind.until>clock?'':'小门也能进前院　·　对准门心走';
   if(crouch&&gunRest.available&&!reload&&!bash&&!threat&&!melee&&!bandage&&!ride&&!arrived&&clip[weapon]){
     if(gunRest.active){
       if(gunRest.waiting)return '';
       if(raiseHint)return '';
       if(boreObstructed)return '略抬枪口，或往侧面挪一步';
       return options.toggle?(mobile?'再点瞄准缩回':'再按右键缩回'):(mobile?'松开瞄准缩回':'松开右键缩回')
     }
     if(!held('Aim')&&ads<.25&&!cornerWatch.heard(foes,clock))
       return mobile?(options.toggle?'点「瞄准」探身':'按住「瞄准」探身'):options.toggle?'右键探身　·　再按缩回':'按住右键探身　·　松开缩回'
   }
   if(!activeCombat&&crouch&&!veil.pose&&!ready&&foes.some(e=>e.hp&&e.notice>.23&&e.clear&&!e.alarm))
     return clock<throwAt?'他看过来了　·　先停一停':mobile?'他看过来了　·　停步或投瓷片':'他看过来了　·　停步或按 J 引开';
   if(!activeCombat&&!threat&&!cleared&&ads<.18&&!held('Aim')&&!ready&&!reload&&(ride||crouch)){
     const note=inquiry.read(foes,e=>e.clear&&e.dist<32&&abs(norm(bearing(e.x-p.x,e.z-p.z)-yaw))<.74);
     if(note)return note
   }
   if(!task.id&&!activeCombat&&!threat&&!ready&&!cleared&&!reload&&ads<.21&&!held('Aim')&&cornerWatch.heard(foes,clock)){
     const word=options.captions?'':'靴声近了　·　';
     if(crouch&&clock>=throwAt)return word+(mobile?'投瓷片引开':'按 J 掷瓷引开');
     return word+(pack.smokeWait?'留意木障两边':mobile?'放烟换个位置':'G 放烟换个位置')
   }
   if(!task.id&&!ride&&!cleared&&!threat&&!melee&&!crouch&&!reload&&ads<.2&&!held('Aim')&&streets.atBoard(p,yaw)){
      return mobile?'木障上会露头　·　点「蹲伏」':'木障上会露头　·　C 蹲下'
   }
   if(task.id===0&&!task.flanked&&p.z>1224)return '中门突入　·　左右小门可绕行';
   if(!task.id&&!shotCount&&!pack.disarmed?.length&&p.z<=1224&&!cleared&&!melee&&!threat&&!target?.object){
     if(ads>.55){
       if(raiseHint||gunRest.waiting||canSetStock())return '';
       if(boreObstructed)return '略抬枪口，或往侧面挪一步';
       // The stock, exposed sleeve or knot already has a precise
       // label. Steadying on solid wood does not open a shot.
       if(!target&&(boardRead||sleeveHint||occlusionNote))return '';
       if(target?.unit)return mobile?'瞄准了　·　点「射击」':'瞄准了　·　左键开火';
       if(!canSteadyHere&&cam.aspect<.69&&options.wideSight&&!held('KeyF')&&!frontSight.help){
         // Reserve the zoom hint for a real, distant line of sight.
         // A close opponent may just have stepped out of the lens.
         let distant=false;
         for(const e of foes){
            if(!e.hp||e.disarmed||!e.clear||!e.unit.root.visible)continue;
            const ahead=abs(norm(bearing(e.x-p.x,e.z-p.z)-yaw))<.68;
            if(e.dist<14){
               if(e.alarm||e.warning||ahead)return '近处看两边　·　瞄准衣襟'
            }else if(ahead&&!distant&&!(e.masked>clock)&&standing(e)){
               // In portrait, facing the post can still mean that the
               // coat is above or below the screen, or behind a board.
               const end=supportPoint.set(e.x,chest(e),e.z).project(cam);
               if(end.z<=-1||end.z>=1||abs(end.x)>.9||abs(end.y-.1)>.68)continue;
               end.set(e.x,chest(e),e.z);
               distant=clearShot(cam.position,end)&&!vfx.blocked(cam.position,end)
            }
         }
         if(distant)return mobile?'远处看不清　·　按「屏息」放大':'远处看不清　·　按住 F 放大'
       }
       if(options.difficulty!==2&&options.steadyAim){
         // The arms are already settling when auto support is on.
         // Let the bead and the steady indicator carry this short beat.
         if(!canSteadyHere||coatPause<.14||
            GardenMusket.slowAim(options.steadyAim,options.difficulty,mobile,held('KeyF')))return '';
         return mobile?'瞄近了，按「屏息」稳枪':'瞄近了，按住 F 稳枪'
       }
       if(concentration.rate<.999)return '稳住准星　·　瞄准衣襟';
       if(concentration.left>.4&&options.difficulty!==2&&options.slowAim&&
          !GardenMusket.slowAim(options.slowAim,options.difficulty,mobile,false))
         return mobile?'停步，按「屏息」可放慢':'停步按住 F 放慢　·　瞄准衣襟';
       return '对准联军衣襟'
     }
     if(crouch&&!activeCombat){
       if(shard.flying||clock<throwAt)return '压低身子　·　留意守兵的动静';
       return mobile?'朝路旁投瓷片　·　趁他转身绕过':'按 J 往路旁掷碎瓷　·　趁他转身绕过'
     }
     if(ramble.active&&!ramble.trial&&crouch&&activeCombat&&!shotCount&&!held('Aim')&&!held('Fire')&&
        foes.some(e=>e.hp&&e.alarm&&e.fired!=null))return '他们开火了　·　先找遮挡';
     if(firstFile()){
        if(foes.some(e=>e.hp&&e.warning&&e.clear&&!e.checkLane))return '';
        if(foes.some(e=>e.hp&&e.clear&&e.checkStep>clock))
           return '他收了枪　·　快找遮挡'
     }
     return mobile?'持长枪的是联军　·　瞄准或蹲伏绕过':'持长枪的是联军　·　右键瞄准，左键开火'
   }
   if(!task.id&&!ride&&!pack.improved&&!ready&&!threat&&!melee&&!reload&&ads<.24&&
      !foes.some(e=>e.warning>0&&e.hp)&&salvage.nearest(p,43,false)){
     return mobile?'地上有线膛枪　·　靠近点「拾枪」':
       freeForPickup()?'地上有线膛枪　·　走近轻点 E 或按 1':'地上有线膛枪　·　靠近按 1 缴枪'
   }
   if(task.id===0&&activeCombat&&task.holdTime<6){
      if(threat||melee||canAnswerBlow())return fallback;
      if(!alert.hidden||rounds.some(r=>!r.stopped)||held('Aim')||ads>.18)return '';
      if(openingToMove())return '对面正在装填　·　可以换个位置';
      return pack.smokeWait?'先找掩护':mobile?'左右移步避枪　·　可借烟幕脱身':'G 放烟掩护'
   }
   if(pursuit>=55&&!activeCombat)return pack.smokeWait?'追兵来了　·　别停留':'动静招来了追兵　·　快走或放烟';
   if(task.bankWatch&&!cleared&&!task.exposed&&!activeCombat&&!ready&&!wave&&!held('Aim'))
     return ride?'沿东墙缓行，绕过南桥的岗哨':'贴东墙蹲下，从守兵背后过去';
   if(task.gateAnswer&&!cleared&&!task.exposed&&!activeCombat&&!ready&&!wave&&clock-firedAt>1.35&&!held('Aim')){
     if(task.knock)return ride?'避开西墙　·　收枪慢骑，别催马':'避开西墙　·　收枪伏低，贴右走';
     return '过御桥　·　听冯六敲三下梆子'
   }
   if(!leg&&task.device==='flag'&&signals.aim?.hp&&signals.aim.dist<62&&signals.aim.clear&&!wave&&!cleared&&!ready&&!task.noReinforce)return '打落旗扣，截断增援';
   if(task.picket&&!cleared&&foes.some(e=>e.forward&&e.hp&&e.alarm&&e.clear))return pack.smokeWait?'前哨拦路　·　横移避枪':mobile?'前哨拦路　·　烟幕或射击':'前哨拦路　·　G 放烟或开枪还击';
   if(!ride&&!task.watch?.parley&&(!cleared&&crouch||cleared&&!mobile&&p.speed<.11&&clock-firedAt>2.7&&
      !ready&&!held('Fire')&&!held('Aim')&&!ferry.ashore&&!pier()&&!canSkip())&&canDive()){
      if(veil.wind>0)return '换气　·　'+Math.ceil(veil.wind)+' 秒';
      if(options.toggle)return mobile?'点「潜水」藏身　·　再点换气':'H 入水藏身　·　再按换气';
      return mobile?'长按「潜水」藏身　·　松手换气':'按住 H 入水藏身　·　松开换气'
   }
   if(!cleared&&canFeign()){
      const risk=incomingWarning();
      if(risk)return risk;
      if(!held('Aim')&&ads<.24&&!reload)
         return mobile?'靠着倒地的人长按「装死」':'靠着倒地的人按住 H 装死'
   }
   if(!cleared&&!ride&&crouch&&clock<throwAt)return '压低身子　·　留意守兵的动静';
   if(!cleared&&!ride&&crouch&&steed.near(p)&&clock>=neighAt&&horseHears())return 'N 让枣红嘶鸣　·　J 远掷瓷片';
   if(!cleared&&!ride&&crouch)return 'J 向别处投瓷片　·　停下按住 H 低头应对';
   if(activeCombat&&!aimed)return fallback;
   if(!cleared&&!task.rush&&!task.holdFor&&!activeCombat)return ride?'放缓步子，收枪过哨':'C 低头收枪　·　不惊动守兵也能过';

   if(task.holdFor&&!cleared&&!task.underWay)return task.id===0?
     (shotCount?openingToMove()?'趁对面装填，去木障后':'前院有木障　·　贴墙也能绕过去':'靠近前院　·　贴墙可绕侧门'):'靠近阵地　·　低头等待换岗';
   if(task.obj==='bell'&&!task.rung&&!task.flow&&goalDist()<39&&!activeCombat&&!ready)
      return '瞄准铜钟开火　·　也可近前敲响';
   if(task.id===4&&cleared)return '靠近马桩，解下枣红';
   if(task.id===6)return '过桥进二宫门';
   return fallback
 }
 function beginTask(reset=false){
   paper.reset();pit.reset();listeningForHooves=0;
   if(reset||guide.goal?.id===4&&(index>stable||index===stable&&!leg)||
       (guide.goal?.id===3||atBend())&&index!==stable+1)guide.select(null);
   guide.reset();takeReins();stagecraft.discard();
   task=ramble.active?meadow(ramble.nearby(p)):{...currentEvent(index,leg)};
   if(task.id===92&&!leg)task.courier=pack.moments?.[6]==='3';
   task.watch=leg||ramble.active?null:makeGardenPost(task);
   // At a checkpoint a posted guard may already be looking down a
   // straight lane. Let him identify a distant, stationary figure.
   task.recognise=reset&&index&&!leg&&options.difficulty!==2?(options.difficulty===0?3.64:2.69):0;
   task.linen=!leg&&gardenDressing(task.id);
   if(task.linen)task.caption=task.name+'　·　'+(p.hp<70?'包手或带走裹布':'取布备用');
   task.caption=task.instruction||task.caption;
   task.interact=task.gesture||task.interact;
   ear.clear();roadWind.hide();tracks.plant(task,path);reminders.plant(task,chapter,leg,task.id===19&&pack.north&&pack.firstRide?.helped);
   led=refusal=earBack=false;careHint='';firstNudge=clock+2;bond.tend('',0,false);
   rounds.length=0;dustAfter.clear();passingShot=null;fileCover.reset();intercession.clear();soldiersCall=null;wave=0;revealing=0;
   const turn=index===chapters[chapter].first&&!leg&&options.vis!==0&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
   panShot.begin(task.crossing,turn?chapter:0);storyUI?.transition(panShot.active);
   if(panShot.active){
     // Each post is laid out from the far side, where control will resume.
     at=task.approach;step=at+1;
     const [x,z]=path[at],[a,b]=path[step];
     Object.assign(p,{x,z,y:nav.floor(x,z),dir:yaw=bearing(a-x,b-z),speed:0});
     resetInput();interrupt();guide.reset();manualPan=0;pose(.001);camera(.001,true);
     layer.visible=false;markerLayer.hidden=true;alert.hidden=true;vfx.reset()
   }
   retryStats={pack:carry(),elapsed,leg,advantage,found,kills,saved,loot,marks,safe,ride,weapon,chapterTime};
   roadside='';slacken=false;bullet=null;buttHit=false;tapped=-1;gait=0;
   // Search areas affect pace and stealth, never the player's mount.
   if(index<=stable)steed.tether(events[stable]);
   if(task.obj==='royal')task.interact='推开半掩的殿门';
   if(task.id===257&&!leg)task.interact='让枣红慢下来';
   if(task.id===92&&!leg)task.interact='挑开护板，往桥下探';
   if(task.id===109)task.interact=ride?'下马，放枣红绕岸':'放枣红绕岸';
   arrived=false;activeCombat=false;contact=delay=interact=0;timer=null;
   ready=near=false;pickup=0;pillion.reset();target=lock=null;cleared=!task.count;silent=task.kind==='sneak';setOrders();
   if(intel&&!leg&&task.waves>=2&&task.siegeMode==='raid'){
     task.waves--;intel=false;
     if(task.waves===1){task.device=null;task.tip=null}
     if(!reset)storyUI.toast('照着蓝穗上的记号绕开了一队增援')
   }
   const b=path[task.i-1];
   field.hide(reset);
   if(!leg&&task.device){
     // Point the flag towards the approach. Keep the dispatch table clear.
     const ground=nav.floor(task.x,task.z),dx=b[0]-task.x,dz=b[1]-task.z,len=hypot(dx,dz)||1;
     let flag=null;
     for(const step of [2.5,-2.5,1.8,-1.8,3.8,-3.8]){
       const x=task.x+dz*step/len,z=task.z-dx*step/len;
       if(nav.line(task.x,task.z,x,z,.43,ground)&&nav.clear(x,z,ground,.62)){flag={...task,x,z};break}
     }
     signals.set(flag||{...task,device:null},path,reset);
     if(!flag){task.device=null;task.tip=null}
   }else signals.set(task,path,reset);
   // At the bridge the actual horse is tied to the stone rail.
   if(!ramble.active&&!leg&&task.id!==4&&task.obj!=='royal')field.place({x:task.x,z:task.z,yaw:atan2(b[0]-task.x,b[1]-task.z),type:task.obj,id:task.id,chapter,station:task.station,lead:task.obj==='rally'&&task.lead,voice:task.line?.split('|')[0],next:path[task.i+1],streets});
   rout.reset(task,p,reset);reveal=0;
   ford.reset(task.id,pack.fallen.length);layer.visible=!ford.active&&!panShot.active;
   crossingWatch.reset(path,!leg&&index===chapters[chapter].first?task.approach:null,chapter,ford.active?ford:null);
   if(ford.active){switches.clear();steed.restore(p,'away');ride=false;crouch=false;p.speed=0;ford.paint(0,clock,p)}
   fx.setSites([[task.x+3,task.z-2],[task.x-70,task.z+38],[task.x+100,task.z+9]]);
   if(task.id===30&&(found&4)){task.waves=1;task.tip='西汀没响枪。夹道的后队还没赶到。'}
   if(task.id===283||task.id===282||task.id===285||task.id===286)task.breakaway=true;
   if(task.id===242&&!leg)task.interact='握住腰牌';
   west.reset(chapter<2,pack.dial,!!reset);
   keeper.reset(leg||ramble.trial?null:task,pack,!!reset);
   theatre.reset(chapter<2,pack.theatre,!!reset);bundles.reset(chapter<2,pack.parcel);
   lookAcross=null;
   southLine.reset(leg||ramble.active||range.active?0:task.id);
   willow.reset(leg||ramble.active||range.active?0:task.id,pack,reset);
   spawn(reset);
   paddock.reset(!!(task.id===5&&pack.firstRide&&!pack.firstRide.helped&&pack.firstRide.from!==504));
   shelter.set(task,leg,field.tending&&!reset,ramble.active&&!ramble.trial);passage.reset(task,checkpoint(),p,advantage===1,reset);blue.style.display="none";wayside.reset(task,checkpoint(),p);
 }
 // One squad remains in the world as the next crosses into the scene.
 // No second copy of the mesh or its materials is made here.
 const platoons=[crowd,[]];let section=0,rearGuard=[],lastVolley=-100;
 function roadsideAction(dt){
   task.busy=task.listening=false;
   if(arrived||pickup||!passage.active){roadside='';slacken=false;return}
   const note=passage.tick(dt,{task,p,clock,d:goalDist(),combat:activeCombat,cleared,ride,crouch,ads,held,
     bayVoice:task.bayVoice,canNeigh:ride&&clock>=neighAt&&horseHears(),firing:held('Fire')||held('Aim'),
     first:fps,yaw,busy:!!(reload||bash||bandage||evade||ads>.02||bond.action||veil.pose||leap.air),
     hoof:hoofAt===clock,advantage,shot:shotCount,bullet,bash:buttHit,dodge:evade>0,duck:shield>0,air:leap.air,speed:p.speed,
     mobile:storyUI.touching,smoke:vfx.inside(p),obscured:vfx.blocked,smokeWait:pack.smokeWait,casting:vfx.smoke>8.55});
   if(task.id===142){
     task.waitingWhite=!!note?.respond;
     if(note?.reply){
       ear.play('neigh',note.reply,p,yaw,clock,{across:true});
       callOut('horse',note.reply)
     }
   }
   roadside=note?.hint||'';slacken=!!note?.slow;
   task.busy=!!(note?.busy||note?.folio);task.listening=!!note?.listening;
   if(note?.folio)task.folio={...note.folio,at:clock};
   if(note?.watching)task.observe=clock;
   if(!note)return;
   if(note.gate)task.diverted=true;
   if(note.wick){
     if(task.id===254)task.caption='沿岸赶往南堤桥口';
     if(note.wick==='caught')frighten(ride&&shield>0?.58:.9)
   }
   if(note.raised){advantage=0;pursuit=max(pursuit,64)}
   if(note.blast){
      frighten(.96);
      const here=note.where;
      p.hp=max(1,p.hp-note.blast);if(taken)royal.alarm(.22);damage=elapsed;
      vfx.impact(here,2.6);vfx.warn(bearing(here.x-p.x,here.z-p.z),true);
      flinch=flinchSight=1;hands=.79;storyUI.hurt();storyUI.toast('炮火擦伤　·　离开落点')
   }
   if(note.cover>0)for(const e of foes)if(e.hp){
     e.stun=max(e.stun,note.cover);e.trigger=max(e.trigger,note.cover+.75);e.bash=e.warning=0
   }
   if(note.hp>0&&options.difficulty===0)p.hp=min(100,p.hp+note.hp);
   if(note.reward&&!task.wonTrial){
      // The western bridge is past the main fuse. It can steady the
      // passenger but must not grant the next chapter's bugle reward.
      task.wonTrial=true;if(task.id!==92&&task.id!==254)advantage=1;
      if(task.id===92){
         task.wet=true;task.jar=note.helper?3:2
      }
      if(taken){royal.quiet();pursuit=max(0,pursuit-34)}

      sound.play('ready')
   }
   if(note.line)say(note.line,3.4);
   if(note.toast)storyUI.toast(note.toast)
 }
 function underCover(x,z,y){
   const dx=x-cam.position.x,dz=z-cam.position.z;
   const a=pt(x,y+1,z).project(cam);
   if(a.z>1||a.z<0||abs(a.x)>1.24||abs(a.y)>1.49)return 'offscreen';
   const len=hypot(dx,dz)||1;
   // Skip the new portable street props: they weren't in the previous frame.
   for(const side of [-.46,0,.46]){
     const b=pt(x+dz/len*side,y+1.92,z-dx/len*side);
     const top=cam.position.distanceTo(b);
     if(nav.cameraReach(cam.position,b)+.68>=top)return '';
     b.y=y+.39;if(nav.cameraReach(cam.position,b)+.65>=cam.position.distanceTo(b))return ''
   }
   return 'screened'
 }
 function post(e){
   const [x,z]=e.home,H=nav.floor(x,z),[u,v]=path[task.i-1];
   const theta=atan2(u-task.x,v-task.z),side=(e.idx%2===0?1:-1);
   e.watch=theta;e.side=side;
   e.order=e.rifle?'watch':e.stalker?'vanguard':e.idx===0?'scout':e.idx%2?'support':'flank';
   e.issue=clock;e.direction=0;e.scan=0;e.stance=null;e.beatYaw=0;e.onBeat=false;e.headed=0;e.hesitate=0;e.patrol=[];
   e.sweep=sin(task.id*1.7+e.pattern)*.67;
   const d=e.order==='scout'?5.9:e.order==='flank'?4.4:e.order==='support'?3.5:2.15;
   // With both files behind the luggage the centre sentry has to
   // keep the mouth of the gate in view, even at the end of his round.
   // This is a fixed landmark, never a look-up of the player's position.
   const mouth=!task.id&&!wave&&!e.street?pt(669,nav.floor(669,1216)+1.4,1216):null;
   // His walk guards a passage between two screens. At both ends he
   // should be able to reach the arch on foot, with room to carry his
   // musket past the woodwork. Sight of the arch alone isn't enough.
   const passageOpen=(X,Z)=>{
     if(!mouth)return true;
     if(!clearShot(pt(X,nav.floor(X,Z,H)+1.24,Z),mouth))return false;
     const n=Math.ceil(hypot(mouth.x-X,mouth.z-Z)/.35);
     for(let i=0;i<=n;i++)
       if(!streets.free(X+(mouth.x-X)*i/n,Z+(mouth.z-Z)*i/n,.81))return false;
     return true
   };
   // Each man gets a trip out and back. Keep the known firing point in
   // the loop, for bridges, alleys and narrow gates with only one exit.
   for(const j of [0,1]){
     for(const k of [0,.68,-.71,1.49,-1.57,2.9]){
       const dir=theta+side*(j?-1.56:e.order==='scout'?.29:1.07)+k+e.sweep;
       const r=d*(j?.79:1)*(abs(k)>1.4?.60:1);
       const X=x+sin(dir)*r,Z=z+cos(dir)*r;
       if(mouth&&!passageOpen(X,Z))continue;
       if(nav.line(x,z,X,Z,.35,H)&&streets.free(X,Z,.33)&&!foes.some(o=>o!==e&&dist({x:X,z:Z},...o.home)<1)){
         const end=GardenPatrol.watchEnd(x,z,H,X,Z,nav,streets);
         if(!end||mouth&&!passageOpen(...end))continue;
         e.patrol.push(end,e.home);break
       }
     }
   }
   if(!e.patrol.length)e.patrol=[e.home];
   e.direction=(task.id+e.idx*2+wave)%e.patrol.length;
   e.scan=clock+(!e.idx?.09:e.idx*.55);e.dir=theta+e.sweep;e.notice=0;e.nextOrder=clock+.5;
   e.role=e.reserveMan?'patrol':e.looting||task.role==='looting'&&!e.idx?'looting':'patrol';
   e.returnToLoot=e.outbound=null;e.walkTime=clock;e.search=null;e.searchTime=0;e.hidden=0;e.blocked=0;
 }
 function entryLine(e,reset){
   const u=e.x,v=e.z,h=e.y;
   if(reset||lastStand||ford.active){e.approach='posted';return}
   const clearAt=(X,Z)=>!foes.some(o=>o!==e&&dist(o,X,Z)<1.35)&&streets.free(X,Z,.33);
   // During a restart the camera can still point out of the menu.
   // Trace back to the same footprint in the doorway in both cases.
   // Walk a file in from behind masonry, never from the screen edge.
   const bank=task.bankWatch&&!wave&&pack.porch;
   const [bx,bz]=bank?[bank[0]/100,bank[1]/100]:[p.x,p.z];
   const view=bank?pt(bx,nav.floor(bx,bz)+(ride?2.32:1.63),bz):null;
   const site=(X,Z,H)=>{
     if(!bank)return underCover(X,Z,H);
     const d=hypot(X-bx,Z-bz);
     if(d<9.5)return '';
     const b=pt(X,H+1.44,Z);
     if(clearShot(b,view))return d>42?'distant':'';
     // A low rail is not a place to hide a standing man.
     b.y=H+1.87;
     if(nav.cameraReach(view,b)+.38>=view.distanceTo(b))return d>35?'distant':'';
     return 'screened'
   };
   const relocate=(X,Z,where,aim)=>{
     e.x=X;e.z=Z;e.y=nav.floor(X,Z,h);e.dir=atan2(aim[0]-X,aim[1]-Z);
     e.pathIn=[aim];e.approach=where;e.dist=dist(p,X,Z);e.reserve=.30+e.idx*.18;
     e.street=null;e.cover=0;e.trigger=max(e.trigger,2.15+e.idx*.29);
     return true
   };
   const d=dist(p,u,v);
   // A sentry behind an existing structure is already in place.
   if(!wave&&d>11){
     const k=site(u,v,h);
     if(k){e.approach=k;return}
   }
   // Try lateral lanes, preferably beyond the goal, then the far corners.
   // There is no 'hidden for N frames' flag. A visible man is always hittable.
   const [x,z]=e.home,y=nav.floor(x,z),away=atan2(x-bx,z-bz);
   const candidates=[1.21,1.65,.44,1.94,2.50,2.97,0];
   for(const length of [12+e.idx*1.6,24+e.idx*1.37,7.8,39+e.idx*2,61]){
      for(const t of candidates)for(const side of [e.side,-e.side]){
        const dir=away+t*side+e.sweep*.26,X=x+sin(dir)*length,Z=z+cos(dir)*length;
        if(dist(p,X,Z)<(length<10?10:14)||!clearAt(X,Z)||!nav.clear(X,Z,y,.37))continue;
        const type=site(X,Z,nav.floor(X,Z,y));if(!type)continue;
        if(!nav.line(x,z,X,Z,.32,y))continue;
        const A=pt(x,y+.31,z),B=pt(X,nav.floor(X,Z,y)+.31,Z);
        if(streets.reach(A,B)<A.distanceTo(B)-.02)continue;
        return relocate(X,Z,type,e.home)
      }
   }
   // A walled courtyard may have no clear radial lane. Trace the actual
   // garden paths, using the route in either direction to reach the gate.
   for(const sign of [1,-1]){
     const hops=[[task.x,task.z]];
     let X=task.x,Z=task.z,D=0;
     for(let j=task.i+sign;path[j]&&D<82;j+=sign){
       const [a,b]=path[j],n=max(1,Math.ceil(hypot(a-X,b-Z)/6)),dx=(a-X)/n,dz=(b-Z)/n;
       for(let i=0;i<n;i++){
         X+=dx;Z+=dz;D+=hypot(dx,dz);
         if(D>9&&dist(p,X,Z)>13&&clearAt(X,Z)&&nav.clear(X,Z,nav.floor(X,Z),.33)){
           const type=site(X,Z,nav.floor(X,Z));
           if(type){
             relocate(X,Z,type,hops[0]);e.pathIn=hops;return
           }
         }
         hops.unshift([X,Z])
       }
     }
   }
   // An improvised cordon can still be approaching from the player's flanks.
   for(const r of [16,12,9])for(let j=0;j<16;j++){
      const a=yaw+e.side*(1.54+.19*j),X=p.x+sin(a)*r,Z=p.z-cos(a)*r;
      if(site(X,Z,nav.floor(X,Z))&&clearAt(X,Z)&&nav.line(p.x,p.z,X,Z,.33,p.y)){
        relocate(X,Z,'side',[p.x,p.z]);return
      }
   }
   // Never materialise in a sealed room. Wait for the first free sightline.
   e.approach='waiting';e.nextEntry=clock+.48;
 }
 function reserveSwap(reset){
    if(reset){
       for(const team of platoons)for(const q of team)q.root.visible=false;
       section=0;rearGuard=[];lastVolley=-100;return
    }
    if(!foes.length)return;
    for(const e of rearGuard)e.unit.root.visible=false;
    rearGuard=foes;section^=1;
    if(!platoons[section].length){
      for(let k=0;k<6;k++){
        const man=actors.soldier(k);man.root.visible=false;platoons[section].push(man)
      }
    }
 }
 // The patrol walks a section of the surveyed path. Avoid the easy-to-see
 // approach, and do not force a player who has slipped past it to turn back.
 function forwardPosts(){
   if(!task.picket||wave||leg||!foes.length)return;
   const start=checkpoint(),from=journey.traveled[start],length=journey.traveled[task.i]-from;
   if(length<67)return;
   for(let k=0;k<min(task.picket,foes.length);k++){
     const e=foes[foes.length-1-k];
     // Keep the water-house picket seven metres beyond the rope. He is
     // already at his post when the opening shot cuts back to the road.
     const sluice=task.id===166;
     const offsets=sluice?[length-63.4,length-61,length-59]:[.39,.55,.69,.78].map(f=>f*length);
     for(const offset of offsets){
       const goal=from+offset+k*6;
       if(goal>from+length-20)continue;
       let j=start+1;
       while(j<task.i&&journey.traveled[j]<goal)j++;
       const [a,b]=path[j-1],[x,z]=path[j],n=hypot(x-a,z-b)||1;
       const X=a+(x-a)*(goal-journey.traveled[j-1])/n,Z=b+(z-b)*(goal-journey.traveled[j-1])/n,H=nav.floor(X,Z);
       if(dist(p,X,Z)<(sluice?23:33)||dist(task,X,Z)<16||!nav.clear(X,Z,H,.41)||
         (!sluice&&!underCover(X,Z,H)&&dist(p,X,Z)<67)||foes.some(o=>o!==e&&dist(o,X,Z)<2.6))continue;
       let px=X,pz=Z;
       for(const side of [k?-1:1,k?1:-1]){
         const ax=X+side*3.45*(z-b)/n,az=Z-side*3.45*(x-a)/n;
         if(!nav.clear(ax,az,H,.4)||!nav.line(X,Z,ax,az,.41,H))continue;
         if(!sluice&&!underCover(ax,az,nav.floor(ax,az,H))&&dist(p,ax,az)<67)continue;
         px=ax;pz=az;break
       }
       e.x=e.x0=px;e.z=e.z0=pz;e.y=nav.floor(px,pz,H);e.home=[px,pz];e.forward=true;
       e.lane=atan2(a-X,b-Z);break
     }
   }
 }
 function soldier(i,pos,reserveMan=false){
      let [x,z]=pos;const home=[x,z],unit=platoons[section][i],stalker=task.kind==='duel'||task.kind==='rush'||(index>1&&(i+index*3+wave)%5===1),rifle=task.kind==='marks'||i===4;
      if(!leg&&(wave>0||task.kind==='marks'||task.kind==='ambush')){
        const a=bearing(x-task.x,z-task.z);
        for(let r=1;r<(wave?12:7);r++){
          const X=home[0]+sin(a)*r,Z=home[1]-cos(a)*r;
          if(!nav.line(home[0],home[1],X,Z,.38,nav.floor(...home))||!nav.line(task.x,task.z,X,Z,.36,nav.floor(task.x,task.z)))break;
          x=X;z=Z
        }
      }
      unit.root.visible=true;unit.barrel.visible=true;
      foes.push({unit,idx:i,reserveMan,thread:task.thread?.id===2*i,number:(task.roam?task.seq:index)*256+leg*128+wave*16+i*2,x,z,y:nav.floor(x,z),x0:x,z0:z,hp:100,die:0,dir:atan2(p.x-x,p.z-z),fire:0,move:0,trigger:1.63+i*.49+(wave?.8:0),stalker,rifle,
        clear:false,dist:999,check:0,mark:signs[i],stun:0,strafe:0,cover:0,bash:0,reload:0,spent:0,alarm:false,hidden:0,flank:0,
        home,walkTime:0,pattern:i*1.75+wave*.97,phase:0});
    return foes[foes.length-1]
 }
 function listen(e,kind,source){
   if(!e.hp||e.approach==='waiting')return false;
   if(kind==='step'&&source===p&&e.east&&!ride&&!crouch&&GardenPatrol.rushPast(e,p,clock)){
      ear.notice(e,kind,clock);return true
   }
   const quiet=kind==='step'&&source===p&&!ride&&crouch&&nightRound()&&
      !e.alarm&&options.difficulty!==2&&handsClear();
   if(!GardenVigil.hears(kind,dist(e,source.x,source.z),quiet?p.speed:null))return false;
   const lure=kind==='china'||kind==='horse'||kind==='watchBlock';
   if(kind==='step'&&(e.drawnTo>clock||e.alertUntil>clock||
      source===p&&!ride&&!ramble.active&&options.difficulty!==2&&crouch&&handsClear()&&
      p.speed<2.25&&(inquiry.returning(e,clock)||
          inquiry.atWork(e,clock,norm(atan2(p.x-e.x,p.z-e.z)-e.dir)))))return false;
   if(kind==='timber'&&(e.alarm&&e.clear||e.warning||e.bash||e.disarmed||e.departure!=null))return false;
   if(kind==='portal'&&(e.alarm||e.warning||e.bash||e.disarmed||e.departure!=null||e.signal||e.reload||e.stun))return false;
   if(lure&&e.alarm&&e.clear&&!unarmed())return false;
   if(lure)GardenPlunder.leaveLane(e);
   if(lure){e.notice=0;e.bound=null;e.identifyUntil=0;e.alarm=false;e.warning=e.bash=0;e.pathIn=null;e.drawnTo=clock+(kind==='watchBlock'?12.47:kind==='horse'?8:6)}
   if(kind==='gun'){inquiry.cancel(e);e.alertUntil=clock+9;e.drawnTo=0;e.answerAt=clock+.28+.33*e.idx}
   e.blocked=0;e.search=[source.x,source.z];e.searchTime=clock+(kind==='watchBlock'?12.47:lure?8:kind==='gun'?9:kind==='timber'?4.2:kind==='portal'?8:1.6);
   ear.notice(e,kind,clock);e.inspectBody=false;e.heard=kind;return true
 }
 const horseHears=()=>!steed.away&&steed.phase!=='absent'&&
    (ride||GardenApricot.hears(pack,dist(p,steed.horse.x,steed.horse.z)));
 function neigh(){
   const source=ride?p:steed.horse;
   ear.play('neigh',source,p,yaw,clock);callOut('horse',source);neighAt=clock+10;
   if(pack.apricot==='pit'&&!ride&&dist(p,source.x,source.z)>=32){
      margin({apricot:'echo'});
      if(!veil.pose&&!activeCombat&&!threat&&!melee)storyUI.toast('隔这么远，枣红也听见了')
   }
   if(task.id===142&&ride)task.bayVoice=clock;
   if(task.id===134&&task.watch)task.watch.whinny()
 }
 const comrade=makeGardenComrade(T,nav,streets,
   (a,b)=>!vfx.blocked(a,b)&&clearShot(a,b),
   (kind,e)=>ear.play(kind,e,p,yaw,clock),
   (e,f)=>{
     const point=e.buddy.joint;
     const dot=point.clone().project(cam);
     if(abs(dot.x)>.94||abs(dot.y)>.89||abs(dot.z)>1||dist(p,f.x,f.z)>24||
        vfx.blocked(cam.position,point)||!clearShot(cam.position,point))return;
     GardenMemory.joined(pack,f,e);
     e.remembered='held';
     say('那只手在半空里悬了好一会儿。有人攥住了。',3.11,true);
     return true
   });
 // The same optional U used to pick something up can send one real
 // dressing across the lane. The man must be visible, within throwing
 // distance, and still there to take it. No new inventory is created.
 let dressingCue=null,dressingFor=null;
 // A quiet hand in the first courtyard. A dropped roll and a man's
 // surrender always keep their own control. No medicine is spent.
 // He offers his own loaded pistol for the spent one and a single
 // paper cartridge. Reload, walk past him or call for a stretcher
 // without making the exchange. Taking it is always a separate press.
 function canOfferSidearm(){
   return task.id===0&&!leg&&(!ramble.active||task.roam&&!ramble.trial)&&!range.active&&!task.ninth&&!shelter.called&&
     !pack.exchanged&&shotCount>=2&&!clip.rifle&&!clip.pistol&&stock>Number(!!retained('rifle'))&&
     !arrived&&!ride&&!taken&&!moment&&!cut&&!veil.pose&&!reload&&!pickup&&
     clock-firedAt>.26&&shelter.near(p,6.45)
 }
 function canTakeSidearm(){
   return canOfferSidearm()&&freeToLoad()&&canGather()&&
     !held('Aim')&&!held('Fire')&&ads<.3&&!interact&&abs(p.speed)<2.56&&
     !ready&&!draw&&!dressingCue&&!threat&&shelter.canReach(p,yaw)
 }
 function takeSidearm(){
   interrupt();finishPacket('pistol');stored.pistol=0;clip.pistol=1;spendRound();
   pack.exchanged=true;weapon='pistol';onPress=null;
   settle=confirm=flash=loadUntil=0;gunTime=elapsed+drawTime;draw=drawTime;focusDraw();
   sound.play('ready');
   storyUI.toast('接过短铳　·　已装好　·　留下 1 发备弹');
   if(ramble.active)quietBank(true)
 }
 function canCallGuard(){
   return task.id===0&&!leg&&!ramble.active&&mode==='play'&&cleared&&field.speaker&&
     !task.ninth&&!shelter.called&&!arrived&&!ride&&!taken&&!range.active&&!cut&&!moment&&
     !leap.active&&!evade&&!veil.pose&&!pickup&&!bandage&&!reload&&!bash&&!melee&&
     !handsFull()&&!activeCombat&&!threat&&!interact&&!held('Aim')&&!held('Fire')&&
     ads<.2&&p.speed<2.35&&clock-firedAt>.42&&!dressingCue&&!crossingWatch.action&&
     !passage.visit?.available&&!keeper.key&&!keeper.work&&shelter.near(p,task.byStone?6.35:2.3)
 }
 function askBesideRifle(gun){
   return task.askAtRifle&&gun&&gun.number===task.keptRifle&&field.speaker&&
     !dressingCue&&!canCallGuard()&&!held('Aim')&&!held('Fire')&&!careHint&&
     !keeper.key&&!keeper.chatting&&!keeper.work&&!bandage&&!threat&&!melee&&!activeCombat&&
     !crossingWatch.action&&!passage.visit?.available&&!canAnswerWhistle()&&!arrived
 }
 function callGuard(){
   const plan=shelter.route(field.speaker,p);
   if(!plan||!field.returnFor(plan)){
      storyUI.toast('隔着木障　·　走近侍卫问路');return
   }
   switches.drop('KeyU');takeReins();shelter.signal(plan);
   task.ninth={answered:false,from:clock};
   task.line='侍卫|杨九！这就来。顺子，你去河边问马夫！';
   task.interact='问侍卫';task.caption='留在石板边，或迎上侍卫';
   sound.play('rustle');say(dist(p,field.speaker.x,field.speaker.z)<3.35?
     '顺子|他动了！大哥，搭把手！':'顺子|这儿还有个活的！劳驾，搭把手！',2.73)
 }
 function stoneBeside(){
   return task?.roam&&task.id===0&&!leg&&ramble.active&&!ramble.trial&&!ride&&shelter.near(p)
 }
 function maySignalStone(){
   return veil.pose==='fallen'&&stoneBeside()&&ramble.palm==='heard'&&task.stone?.listening&&
      task.stone.toss==null&&!shard.flying&&clock>=throwAt&&foes.some(e=>e.hp&&!e.disarmed&&!e.retired)
 }
 function stoneSearch(v){
   return foes.some(e=>e.hp&&e.inquiry?.lead&&e.inquiry.start===v.landed&&
      ['approach','inspect'].includes(e.inquiry.phase))
 }
 // He only sees this opening if the rider brought the lamp down with
 // a piece of china nearby. Never aim the next throw for the player.
 function whisperByStone(q,crouching){
   if(!q||q.side||q.pitch!=null||!crouching||captionTime||currentCall()||!nightRound()||
      firedAt>=q.at||clock-q.at<1.16||clock-q.at>6.2||p.z<1189||abs(norm(yaw))>.69||
      p.z<=q.z+4||p.z>q.where+.72||!q.man.hp||q.man.disarmed||!foes.includes(q.man)||!q.man.clear||
      q.man.dist>18||!foes.some(e=>e!==q.man&&e.hp&&!e.disarmed&&e.inquiry?.start===q.at))return;
   const right=q.x>669;
   q.side=right?'右':'左';
   const name=ramble.palm?'杨九':'伤兵';
   say(name+(right?'|再扔一片。往右扔，你走左边。':'|再扔一片。往左扔，你走右边。'),3.08)
 }
 function roadInDark(mobile){
   const q=task.fallenLight;
   if(!q?.side||!nightRound()||firedAt>=q.at||threat||activeCombat||melee||ride||!crouch||
      held('Aim')||held('Fire')||ads>.16||pickup||veil.pose||reload||bandage||!handsClear()||
      !q.man.hp||q.man.disarmed||cleared||arrived||p.z<1182||p.z>1202||abs(p.x-669)>9||
      abs(norm(yaw))>1.37||captionTime)return '';
   if(q.pitch==null){
      if(clock<throwAt||clock-q.at>11.1)return '';
      const side=q.side+'边空地';
      return side+(mobile?'　·　点「投瓷片」':'　·　J 投瓷片')
   }
   if(!q.landed)return '';
   // He can point out an opening, never guarantee it. Read a boot
   // already off the road, not the angle the player meant to throw.
   const scout=foes.find(e=>e.hp&&e.inquiry?.lead&&e.inquiry.start===q.landed);
   if(!scout?.clear||scout.alarm)return '';
   const {phase,x}=scout.inquiry,side=x-669;
   // Tell a late reader about the return on this side of the
   // crossing only. Do not tell someone already across to stop.
   const back=phase==='report'||phase==='return';
   if(back||clock-q.landed>4.18){
      if(p.z<1187.2||!back&&phase!=='inspect')return '';
      const word=phase==='inspect'?'他快查完了':phase==='report'?'他回头了':'他正往回走';
      return clock<throwAt?word:word+(mobile?'　·　再扔一片':'　·　J 再扔一片')
   }
   if(phase!=='approach'&&phase!=='inspect')return '';
   if(abs(side)<3.7||abs(x-p.x)<2.8)return '响在近处　·　先别过';
   if((scout.x-669)*Math.sign(side)<2.08)return '';
   const lane=669-1.35*Math.sign(side);
   if(foes.some(e=>e!==scout&&e.hp&&e.clear&&!e.disarmed&&e.z<p.z&&e.z>1179&&abs(e.x-lane)<1.52))
      return '路上还有人　·　先别过';
   return side>0?'他过去看了　·　蹲着走左边':'他过去看了　·　蹲着走右边'
 }
 function underPalm(dt){
   const near=stoneBeside(),low=near&&veil.pose==='fallen';
   const v=task.stone??={};
   if(low)v.sheltered=true;
   else if(v.sheltered&&!shelter.near(p,2.6))v.sheltered=false;
   const safe=handsClear()&&!threat&&!melee&&!activeCombat&&!rounds.length&&!pickup&&!steed.motion;
   const crouching=safe&&crouch&&!ride&&!veil.pose&&shelter.near(p,6.4);
   const pane=task.fallenLight;
   if(pane&&(!nightRound()||firedAt>=pane.at||p.z<1179||p.z>1206||
       clock-(pane.pitch??pane.at)>(pane.pitch==null?11.7:9.5)))task.fallenLight=null;
   whisperByStone(task.fallenLight,crouching);
   const held=low&&veil.age>=.59;
   if(held&&!v.listening&&!captionTime){
      v.listening=true;
      const stranger=!ramble.palm;
      if(stranger)ramble.stoneWord('heard');
      if(ramble.tellEast()){
         v.told=true;v.signAt=clock;
         say('杨九|他也松了两下？……我哥那只手，冷天里头，能松开就好。',4.31)
      }else if(stranger){
         if(ramble.message==='ask'){
            say('杨九|我哥问的？回去松两下手。他就知道我还攥得住。',3.66);
            if(ramble.learnSign())v.signAt=clock
         }else say('杨九|我叫杨九。……你也没死啊。',2.87)
      }else if(ramble.palm==='thrown'){
         if(!v.late){v.late=true;say('杨九|你一走，我又攥了半天。忘了手里没东西了。',3.62)}
      }else if(!v.reminded){
         v.reminded=true;say('杨九|攥得手心都疼了。',2.24)
      }
   }
   if(held&&v.listening&&!v.shown&&!captionTime&&maySignalStone()){
      say('杨九|一响，你瞧谁没回头。躲着他。',3.1);v.shown=true
   }
   if(held&&v.listening&&!ramble.palmSign&&(!ramble.message||ramble.message==='ask')&&!v.west&&!captionTime&&
      (v.toss==null||v.farewell)&&!activeCombat&&!threat){
      v.west=true;
      say('杨九|替我松两下手。西岸我哥一看，就知道我还活着。',4.52);
      if(ramble.learnSign())v.signAt=clock
   }
   if(!low)v.listening=false;
   if(v.signAt!=null&&(!held||clock-v.signAt>=2.28||v.toss!=null&&clock-v.toss<1.15))
      v.signAt=null;
   const time=v.toss==null?null:clock-v.toss;
   const casting=time!=null&&time<1.15;
   const lend=!casting&&canOfferSidearm();
   const mark=shelter.cover(p,dt,shard,crouching,held,casting?time:null,
     ramble.palm==='thrown',()=>ramble.stoneWord('thrown'),lend,pack.exchanged,
     v.signAt==null?null:clock-v.signAt);
   if(lend)askCartridge(ramble.palm?'杨九':'伤兵');
   if(mark)v.sent={...mark,at:clock};
   if(v.landed&&clock-v.landed>1.23&&clock-v.landed<5.6&&!v.farewell&&near&&!captionTime&&safe){
      const moving=stoneSearch(v);
      if(!moving&&clock-v.landed<2.1)return;
      v.farewell=true;
      say(moving?'杨九|脚轻点儿。……慢走。':'杨九|嘘，还在那儿呢。',2.3)
   }
 }
 function askCartridge(who){
   if(!task.askedForCartridge&&!captionTime&&!threat&&!melee&&clock-firedAt>1.28&&
      !held('Aim')&&!held('Fire')&&!bandage&&shelter.offer?.lift>.58){
      task.askedForCartridge=true;
      say(who+'|短铳拿去！空的给我，再留颗药子。',3.18);
      pistolCaller={who,sector:null}
   }
 }
 // Give a moving listener the direction of the offered grip. Leave
 // the words in the journal and the voice itself free of stage directions.
 function callingFrom(){
   if(!pistolCaller||!captionTime)return false;
   const c=pistolCaller,grip=canOfferSidearm()&&shelter.offer;
   const offering=grip&&grip.lift>.58&&!threat&&!melee&&!bandage;
   let label=c.who;
   if(offering&&dist(p,grip.x,grip.z)>.69){
      const angle=norm(bearing(grip.x-p.x,grip.z-p.z)-yaw);
      // Do not chatter between two directions at a sector boundary.
      if(c.sector==null||abs(norm(angle-c.sector))>PI/8+.067)
         c.sector=Math.round(angle*4/PI)*PI/4;
      label+=' · '+GardenMusket.direction(c.sector)
   }else c.sector=null;
   if(caption.firstChild.textContent!==label)caption.firstChild.textContent=label;
   return !!offering
 }
 // A step can finish while the next instruction is already up. Keep
 // it with this save, without refilling either gun or rewinding a fight.
 let dusty=false;
 function keepSoles(){
    if(!dusty||!pack.ninthWalk||ramble.active)return;
    dusty=false;
    margin({ninthWalk:pack.ninthWalk})
 }
 function footprints(dt){
    if(chapter||ramble.active||!index||!pack.ninth){oldSoles.show(null);return}
    const pair=shelter.called?.journey;
    const q=pair?.stamp;
    if(q&&q!==pack.ninthWalk&&validGardenSoles(q)){
       pack.ninthWalk=q;dusty=true;
       if(q[4]===1)keepSoles()
    }
    if(pair&&!pair.gone){
       oldSoles.show(null);
       if(dusty&&pair.settled)keepSoles();
       return
    }
    keepSoles();oldSoles.show(pack.ninthWalk);
    if(!oldSoles.steps||oldSoles.read)return;
    const quiet=!threat&&!activeCombat&&!rounds.length&&!melee&&!cut&&!moment&&!range.active&&
        !captionTime&&!panShot.active&&!steed.motion&&!bond.action&&!bandage&&!reload&&
        !arrived&&!ready&&!interact&&!guide.mark&&!held('Aim')&&!held('Fire')&&
        !looseRein&&Math.abs(p.speed)<1.32&&clock-firedAt>1.62;
    if(oldSoles.returning(p,cam,dt,quiet,at=>clearShot(cam.position,at)&&!vfx?.blocked(cam.position,at))){
       say(ride?'顺子|枣红，脚抬抬。……这道是杨九的鞋尖。':'顺子|一只脚还拖着。……好歹，站起来了。',3.6)
    }
 }
 function guardReply(dt){
   if(!dt)return;
   if(task?.roam&&task.id===0&&!leg&&ramble.active&&!ramble.trial){underPalm(dt);return}
   const calling=task.id===0&&!leg&&!ramble.active;
   const quiet=calling&&cleared&&!arrived&&!activeCombat&&!threat&&!held('Aim')&&!held('Fire');
   const lend=calling&&canOfferSidearm();
   shelter.wave(p,dt,quiet,veil.pose||clock-firedAt<.6,field.tending,lend,pack.exchanged);
   if(lend)askCartridge('伤兵');
   if(task.id===1&&!leg&&shelter.called?.journey){
      const line=shelter.called.journey.beside(p,yaw,
         !arrived&&!ready&&!interact&&!captionTime&&!moment&&!cut&&!range.active&&!ride&&
         !activeCombat&&!threat&&clock-firedAt>2.15&&!reload&&!pickup&&!bandage&&
         !held('Aim')&&!held('Fire')&&!veil.pose&&!ramble.active);
      if(line)say(line,1.95)
   }
   if(!calling||!quiet||moment||cut||range.active||ride)return;
   // Once the player has seen the offer, walking two steps too far
   // must not let the witness automatically answer and turn the camera.
   // Calling carries further than lying down beside the man.
   if(!task.byStone&&shelter.near(p)&&(crouch||p.speed<.65||shelter.arm>.53)){
      task.byStone=true;
      if(!held('KeyE'))interact=0
   }
   const note=task.ninth;
   if(note){
      if(!note.answered&&shelter.called?.held){
         note.answered=true;task.caption='在石板边问路';
         task.line='侍卫|杨九交给我。顺子，你去河边问马夫！';
         if(shelter.near(p,6.35))storyUI.toast('侍卫在伤兵身旁蹲下了')
      }
      if(note.answered&&!note.spoken&&clock-note.from>1.91&&shelter.near(p,6.35)&&!veil.pose){
         note.spoken=true;say('侍卫|杨九，攥我的手。……好，还有劲儿。',3.05)
      }
      return
   }
   if(captionTime||!shelter.near(p))return;
   if(veil.pose==='fallen'&&!task.quietWord){
       task.quietWord=true;say('伤兵|别绷着……手指头松开。',2.92)
   }else if(!veil.pose&&shelter.arm>.53&&!task.raisedHand){
       task.raisedHand=true;say('伤兵|小兄弟……帮我喊一声。',3.13)
   }
 }
 function rollOffer(){
   if(mode!=='play'||ride||taken||cut||moment||arrived||range.active||veil.pose||
      pickup||reload||bandage||interact||leap.active||evade||bash||kneeling||melee||
      handsFull()||held('Aim')||held('Fire')||ads>.21||p.speed>1.27||keeper.key||keeper.work||
      passage.visit?.available||crossingWatch.action||mayDisarm())return null;
   const e=foes.find(o=>o.buddy?.met||o.buddy&&options.difficulty!==2);
   if(e||dressing.loose){
      const first=dressing.plan(e,p,yaw,eye(),cam,pack.cloth);
      if(first)return first
   }
   if(options.difficulty===2||!pack.cloth)return null;
   // Give the nearby file one beat to hear the cry. If nobody
   // comes, the visible hand can still take one of our rolls.
   const alone=[];
   for(const f of foes){
      if(!f.wounded||f.die<2.04)continue;
      const hand=comrade.alone(f);
      if(hand)alone.push(hand)
   }
   if(alone.length>1)alone.sort((a,b)=>dist(p,a.joint.x,a.joint.z)-dist(p,b.joint.x,b.joint.z));
   for(const a of alone){
      const other=dressing.plan(a.f,p,yaw,eye(),cam,pack.cloth,a);
      if(other)return other
   }
   return null
 }
 function greetingDog(){
   return ramble.active&&crouch&&calmTea()&&!skipping?.motion()&&!pickup&&!draw&&
      !bond.action&&!kettle.busy&&!steed.motion&&!leap.active&&!ride&&!keeper.work&&rice.hand
 }
 function skipPose(){
   return skipping&&ramble.active&&!ride&&!steed.motion&&!activeCombat&&!threat&&!held('Aim')&&
     !held('Fire')&&!evade&&!veil.pose&&!bash&&!leap.active&&!bandage&&!reload&&
     !pickup&&!bond.action&&!keeper.work&&!eaves.working&&!kettle.busy&&skipping.motion()
 }
 function tossPose(){
   if(ramble.active&&!ramble.trial&&!bandage&&!bash&&!reload&&!evade&&!held('Aim')&&
      !held('Fire')&&ads<.25&&!leap.active&&!draw&&!steed.motion){
      const receive=elder.catching(cam);
      if(receive)return receive
   }
   return !ride&&!bandage&&!bash&&!reload&&!held('Aim')&&!held('Fire')&&ads<.25&&
     !leap.active&&!draw&&(dressing.motion(cam)||!evade&&(gateLeaves.reach(p,cam)||answerPose()))
 }
 function passRoll(){
   const q=rollOffer();
   if(!q||(q.kind==='take')!==(dressingCue==='take')||
      q.kind!=='take'&&dressingFor!==q.a.f)return false;
   const result=dressing.act(q,pack,clock);
   if(!result)return false;
   takeReins();switches.drop('KeyU');sound.play('rustle');dressingCue=null;
   if(result==='give')say('顺子|接着！',1.34,true);
   storyUI.toast((result==='give'?'抛出一卷布':'拾回裹伤布')+'　·　余布 '+pack.cloth);
   return true
 }
 // Someone who can see the roll in the wounded man's hand looks
 // his way. A muzzle flash that has already left the gun still counts.
 function tookCloth(e,f,roll,when){
   ear.play('grasp',f,p,yaw,clock);
   if(e===f){
      GardenMemory.alone(pack,f);
      say('他接住了。自己把布按在了胸口。',2.24,true);
      if(firedAt>when)return
   }else say('他攥住了布，仍把那只手举着。',2.24,true);
   for(const o of foes){
      if(o===e||!comrade.seeRoll(o,chest(o)+.309,roll))continue;
      o.tarry={x:roll.x,z:roll.z,from:clock,wait:3.94,watched:e.number};
      lowerGun(o);GardenPatrol.stop(o);o.trigger=max(o.trigger,1.27)
   }
 }
 function takeRoll(e,f){
   const a=e.buddy;
   GardenMemory.joined(pack,f,e,true);
   e.remembered='received';
   ear.play('grasp',e,p,yaw,clock);
   say('他接住了，朝旁边抬起一只空手。',2.78,true);
   a.called=false
 }
 function seePalm(o,dt){
    const roll=dressing.flight;
    if(!o.listeningFor&&!o.hailYaw&&!roll)return;
    const e=comrade.glance(o,clock,dt,chest(o)+.309,roll);
    if(!e)return;
    if(e.disarmed){
       const call=e.appeal;
       if(!call||firedAt>call.accepted||o.dist<1.96)return;
       const mate=(o.idx%3===1)===(e.idx%3===1);
       o.tarry={x:e.x,z:e.z,from:clock,yielded:e.number,
          wait:[4.6,3.57,1.26][options.difficulty]+(mate?.32:0),
          signalman:!call.seen,second:call.seen===1,lift:!o.reload&&!call.seen,side:Math.sign(sin(atan2(e.x-o.x,e.z-o.z)-o.dir))||1};
       lowerGun(o);GardenPatrol.stop(o);o.trigger=max(1.76,o.trigger);
       o.bound=null;
       call.seen++;
       return
    }
    if(firedAt>e.buddy.accepted)return;
    o.tarry={x:e.x,z:e.z,from:clock};
    lowerGun(o);GardenPatrol.stop(o);o.trigger=max(1.94,o.trigger);
    if(!e.buddy.answered){
       e.buddy.answered=true;
       storyUI.toast('有人放低了枪　·　趁现在走')
    }
 }
 function hesitate(e,dt){
    const q=e.tarry,t=clock-q.from;
    e.dist=dist(p,e.x,e.z);e.clear=canSee(e);e.check=0;
    const b=atan2(p.x-e.x,p.z-e.z);
    const threatens=e.clear&&cos(b-e.dir)>.13&&(e.dist<(q.yielded!=null?1.46:q.helped?1.66:3.52)||held('Aim')&&ads>.52&&target===e&&!boreObstructed||bash);
    if(q.yielded!=null){
       const gun=salvage.droppedBy(q.yielded);
       const quiet=!ride&&!held('Aim')&&!held('Fire')&&ads<.24&&queued<clock&&!bash&&!leap.air&&!evade;
       GardenMercy.waitForGrip(e,p,gun,dt,clock,options.difficulty,quiet);
       if(q.granted!=null&&q.readAt==null&&quiet&&!pack.improved&&gun&&availableGun()===gun)
         GardenMercy.withinReach(e,p,gun,clock,options.difficulty)
    }
    if(t>=(q.wait??(q.helped?12:4.22))||firedAt>q.from||e.stun||e.bash||e.departure!=null||threatens){
       e.tarry=null;e.trigger=max(1.26,e.trigger);return false
    }
    GardenPatrol.stop(e);e.trigger=max(1.56,e.trigger);
    const under=e.relief?.state==='down';
    e.cover+=ease((under?.96:.22)-e.cover,4.2,dt);
    if(e.reload)GardenMercy.reload(e,dt);
    if(q.yielded!=null&&t<1.82){
       const other=foes.find(o=>o.number===q.yielded&&o.disarmed&&o.die<1);
       if(other&&canReadHand(e,other)){q.x=other.x;q.z=other.z}
    }
    const glance=atan2(q.x-e.x,q.z-e.z);
    // The one who was kneeling guards his fallen companion. Give
    // him a chance to face the lane without tracking a hidden rider.
    if(!under)GardenPatrol.face(e,q.helped&&t<6.28||t<(q.yielded!=null?(q.lift?1.24:1.68):.94)||!e.clear?glance:b,dt,3.4);
    return true
 }

 const inquiry=makeGardenInquiry(nav,streets,gateLeaves.answer);
 const horsePass=makeGardenHorsePass(shelter.footRoom);
 const relief=makeGardenRelief(nav,streets,(m,x,y,z)=>clearShot(pt(m.x,m.y,m.z),pt(x,y,z)));
 const cornerWatch=makeCornerWatch(nav,streets,(x,y,z,a,b,c)=>clearShot(pt(x,y,z),pt(a,b,c)));
 function callOut(kind,source){
   if(kind==='china'||kind==='horse'||kind==='watchBlock'||kind==='portal'){
      const heard=foes.filter(e=>listen(e,kind,source));
      inquiry.issue(heard,kind,source,clock,task.watch?.actor,canReadHand,
         kind==='china'&&nightRound()?carriesLight:null);
      return
   }
   for(const e of foes)listen(e,kind,source)
 }
 function respondToWatch(result){
   if(!result)return;
   const {move,ch}=result;
   let {reply}=result;
   if(ch){
     if(move==='gun'||move==='rush'||ch===22&&move==='wide'||ch===13&&move==='lure'){
       pursuit=max(pursuit,64);
       if(move!=='gun')callOut('gun',result);
       if(taken)royal.alarm(.21)
     }
     if(move==='talk'){
       if(ch===1)task.holdFor=max(1,task.holdFor-6);
       if(ch===3){
         if(pack.cloth<10)pack.cloth++;
         else reply='药保住了　·　布已装不下了'
       }
       if(ch===7)pack.cloth=max(0,pack.cloth-1);
       if(ch===13){
         // The next checkpoint consumes this promise before the axle
         // choice can earn the following one at the far gate.
         advantage=1;
         const watch=foes.find(e=>e.hp);
         if(watch)standDown(watch,true);
         task.noReinforce=true
       }
       if(ch===16){
         bond.fright(.49,false);royal.alarm(.09);sound.play('neigh');takeReins()
       }
       if(ch===22){royal.quiet();pursuit=0;intel=true}
     }
     if(ch===16){
       if(move==='shield'){p.hp=max(1,p.hp-12);damage=elapsed;storyUI.hurt();sound.play('impact')}
       if(move==='soft'){royal.quiet();royal.protectedOnce(chapter)}
       if(move==='lure'||move==='wide'){frighten(.54);pursuit=max(pursuit,47)}
     }
     if(ch===7&&(move==='talk'||move==='soft')){
       task.dark=true;task.darkAt=clock;
       for(const e of foes)if(e.hp){e.stun=max(e.stun,5);e.alarm=false;e.alertUntil=0}
     }
     if(move==='lure'&&ch!==13){
       for(const e of foes)if(e.hp&&e.dist<48&&!e.alarm){
          e.search=[result.x,result.z];e.searchTime=clock+4.36;e.heard='china'
       }
     }
     if(move==='gun')for(const e of foes)if(e.hp)e.stun=max(e.stun,1.25);
     storyUI.toast(reply);
     return
   }
   if(move==='gun'){
     // The nearest watch flinches but the whole post hears the shot.
     for(const e of foes)if(e.hp&&e.approach!=='waiting'&&dist(e,p.x,p.z)<33&&!e.alarm)e.stun=max(e.stun,1.25)
   }else if(move==='rush'){
     callOut('hooves',result)
   }else{
     pursuit=max(0,pursuit-(move==='soft'?12:5))
   }
   // Keep critical warnings, including the first reload, on top.
   if(!firstBeat&&!threat&&!activeCombat&&!(move==='rush'&&chapter))storyUI.toast(reply)
 }
 // This is the one break of the sear. The three scenes determine
 // *when* the gun can go off and show the results in their own camera.
 // The range borrows a clip, but never writes the campaign ledger.
 function discharge(scene){
   if(!clip[weapon])return false;
   const land=scene==='field',water=scene==='boat',rifle=weapon==='rifle';
   queued=-1;stored[weapon]=0;clip[weapon]--;casts++;firedAt=clock;
   // An unaimed first shot can open the same draw at close quarters.
   // Save only a deadline. A tap in a quiet garden still reloads.
   hipUntil=land&&!held('Aim')&&ads<.24&&!ride&&!range.active&&options.followShot===3&&
      options.difficulty!==2&&otherLoaded()&&freeToLoad(true)&&foes.some(e=>
         e.hp>0&&!e.disarmed&&e.departure==null&&e.dist<36&&
         (e===target||target?.device==='shade'&&target.owner===e||
          activeCombat&&e.alarm&&e.clear))?clock+hipSpan:-1;
   secondGun=land&&(otherLoaded()||slingFollow())&&canFollow();
   // At the gate a player may lower the sights to look for cover.
   // Carry permission for one more raise. Nothing about the opponent
   // or the direction of fire survives lowering the gun.
   loweredUntil=-1;
   secondLook=!!(secondGun&&held('Aim')&&options.followShot>=2&&otherLoaded()&&!ride&&!range.active&&
     (target||activeCombat&&foes.some(e=>e.hp&&e.alarm&&e.clear&&e.dist<36)));
   gunTime=elapsed+(rifle?.86:.374);confirm=settle=0;
   if(range.active)range.shot(!!lock);
   else{
     if(ramble.trial&&!shotCount&&thinking&&caption.lastChild.textContent===threeAtGate){
       captionTime=0;caption.hidden=true;thinking=false;pendingCaption='';pendingVoice=null
     }
     shotCount++;
     if(land&&task?.bridgeCall)for(const e of foes)if(e.bridgeEar)GardenBridgeCall.clear(e);
     if(taken)royal.shot();
     if(land||water)respondToWatch(crossingWatch.fire(p));
     if(!water){
       callOut('gun',p);
       frighten(ride?.94:.66)
     }
     const prior=pursuit;
     // Free rides send the sound to actual listeners above. They never
     // run the campaign chase timer that calls in and dismisses a file.
     if(!ramble.active)pursuit=GardenVigil.shot(prior,weapon,options.difficulty);
     if(land&&prior<55&&pursuit>=55)storyUI.toast(pack.smokeWait?'枪声引来追兵　·　贴墙绕开':
       storyUI.touching?'枪声引来追兵　·　点烟幕脱身':'枪声引来追兵　·　按 G 放烟')
   }
   const space=water?'water':!land?'lane':
     /湖|溪|海|桥|河|池|岸|湾|水|汀|船|渡/.test(task.name)?'water':
     /巷|墙|栅|房|门|堂|殿|楼|廊|阁|院/.test(task.name)?'lane':'open';
   if(scene==='wall'){
     const aim=pt(.51,.58,.5).unproject(cam);
     const from=aim.clone().sub(cam.position).setLength(rifle?1:.57).add(cam.position);
     fpsGun.discharge(from,from.clone().add(aim.sub(cam.position)),!rifle,clock)
   }
   sound.play(rifle?'shot':'pistol',0,{space});
   return true
 }
 function byBody(){
   return !ride&&(shelter.near(p)||[foes,rearGuard].some(team=>team.some(e=>!e.hp&&e.traumaAt!=null&&!e.retired&&
     dist(e,p.x,p.z)<2.8&&nav.line(p.x,p.z,e.x,e.z,.14,p.y))))
 }
 function quietStones(){
    return task.id&&!leg&&!task.watch&&!ramble.active&&!lastStand&&shelter.near(p)
 }
 function canFeign(){
   return !ride&&(cleared||!task.watch?.parley)&&byBody()&&!canDive()
 }
 const wetEdge=GardenVigil.waterEdge(engine.top,outside,AgA),dip=makeGardenDip(T,layer,AgA);
 function canDive(){
   return !ride&&nav===outside&&!!wetEdge(p)
 }
 function conceal(dt){
   const before=veil.pose;
   const lower=held('KeyC')||held('ControlLeft')||held('ControlRight');
   // Release W and lift the hands in the same beat. Residual stride
   // speed during that first step is not a request to cancel the gesture.
   const stopping=(before==='bow'||before==='fallen')&&veil.age<.26&&!['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(held);
   const bowed=veil.tick(dt,p.speed>.12&&!stopping,held('Aim')||held('Fire')||!!(reload||ride||bash||leap.air)||before==='water'&&!canDive(),lower);
   if(bowed&&held('KeyH')&&(!task.watch||task.watch.pursuitOnly||cleared)){
     const witness=!task.acquiesced&&foes.filter(e=>e.approach!=='waiting'&&GardenVigil.mayYield({
       hp:e.hp,dist:e.dist,clear:e.clear,angle:norm(atan2(p.x-e.x,p.z-e.z)-e.dir),
       armed:e.alertUntil>clock||e.bash>0||!!(task.command&&task.leader===e.idx)
     })).sort((a,b)=>a.dist-b.dist)[0];
     sound.play('step');
     if(witness){
       standDown(witness,false);task.acquiesced=true;veil.respond('他收起枪，让开了。')
     }else veil.respond('没有人应声。')
   }
   if(!held('KeyH')&&veil.pose)veil.stop();
   dip.tick(dt,veil.pose==='water'&&wetEdge(p),yaw,
      held('Aim')||held('Fire')||queued>clock||ride||leap.air||!!evade||!!reload||!!bash);
   if(before==='water'&&!veil.pose){sound.play('dodge');if(veil.wind>6)callOut('china',p)}
   dressing.tick(dt,clock,takeRoll,tookCloth,p,eye(),yaw);
   chipFrame(dt);
   const fragment=shard.tick(dt);
   if(fragment){
     ear.play('stone',fragment,p,yaw,clock);
     callOut('china',fragment);
     const q=task.fallenLight;
     if(q?.pitch!=null&&!q.landed&&clock-q.pitch<1.18)q.landed=clock;
     if(task.stone?.sent&&!task.stone.landed&&clock-task.stone.sent.at<1.1){
        task.stone.landed=clock;task.stone.hit={x:fragment.x,z:fragment.z,y:fragment.y}
     }
   }
   respondToWatch(crossingWatch.tick(dt,p,ride?shield>0:crouch,fragment,{
     ride,air:leap.active,guard:guarding(),ask:held('KeyU'),push:held('KeyW')||held('ArrowUp'),
     cloth:pack.cloth,speak:say,yaw,aiming:held('Aim')||held('Fire')||!!reload
   }));
   if(p.speed>.32&&clock>=stepsAt&&!veil.pose){
      callOut(ride&&p.speed>4.65?'hooves':'step',p);stepsAt=clock+(ride?.36:.57)
   }
 }
 function lineNoise(dt){
   if(pickup||arrived)return;
   const prior=pursuit;
   pursuit=GardenVigil.pressure(pursuit,dt,options.difficulty,activeCombat,p.speed,unarmed());
   if(prior>=55&&pursuit<55&&!activeCombat)storyUI.toast('追声渐远');
   if(pursuit<55||cleared||task.noReinforce||!task.count||foes.length>=4||pack.reinforced===chapter)return;
   const e=soldier(foes.length,task.enemies[0]||[task.x,task.z],true);
   post(e);
   // The runner has to reach the gate. If the courtyard has fallen by
   // then he withdraws instead of holding an empty objective hostage.
   const approach=options.difficulty===2?0:index===0?8.4:3.4;
   if(approach){
     e.approach='waiting';e.issue=e.nextEntry=clock+approach;e.inbound=true;e.search=[p.x,p.z]
   }else entryLine(e,false);
   e.unit.root.visible=false;
   if(e.approach==='posted'){e.approach='waiting';e.nextEntry=clock+.5}
   if(e.approach!=='waiting')listen(e,'gun',p);
   pack.reinforced=chapter
 }
 function spawn(reset=false){
    gunRest.reset();risingShot=false;
    reserveSwap(reset);
    streets.clear(!reset&&!leg&&!task.roam&&!task.count&&task.id===1);
    west.place();southLine.place();willow.place();theatre.place();keeper.place();errand.place();raiders.reset();
    if(ramble.active)kettle.place();
    lock=target=null;for(const a of platoons[section])a.root.visible=false;for(const a of signs)a.style.display='none';
    foes=[];if(!task.count)return;
    const positions=task.enemies.slice();
    if(task.bankWatch&&!wave){
       // No bell. One man searches the table, the other stays at the
       // south opening. The eastern service lane passes behind him.
       const x=668.62,z=1146.48,h=nav.floor(x,z);
       if(dist(p,x,z)>4&&nav.clear(x,z,h,.41)&&streets.free(x,z,.41)&&
          clearShot(pt(x,h+1.4,z),pt(669,nav.floor(669,1165)+1.17,1165)))
          positions[1]=[x,z]
    }
    if(wave>0)positions.sort((a,b)=>dist(p,...b)-dist(p,...a));
    for(let i=0;i<min(task.count,positions.length);i++){
      if(!task.roam||ramble.occupied(task,pack,i))soldier(i,positions[i]);
    }
    if(!task.roam)forwardPosts();
    if(task.roam&&!foes.length){
       cleared=true;raiders.install(task,foes,path,streets,p,pack);return
    }
    if(!lastStand){raiders.spawn(foes,task,wave);streets.set(task,foes,wave,p)}
    if(leg)for(const e of foes){
       if(task.device==='flag'){e.rifle=true;e.stalker=false}
       if(task.device==='gong'){e.stalker=false;e.trigger+=.62}
    }
    for(const e of foes){
      // During a cut the layer is hidden. Post the first watch where
      // the checkpoint places it, not behind the landing camera. Later
      // waves and walk-in encounters still need a real approach lane.
      post(e);
      if(task.bankWatch&&!wave&&e.home[1]>1146){
        e.watch=atan2(669-e.x,1165-e.z);e.dir=e.watch;e.sweep=0;
        e.patrol=[e.home];e.direction=0;e.scan=clock+3.84
      }
      // A restart at the south doorway is just as close to the
      // guard as walking in. Keep both men on a real approach.
      const nearBank=task.bankWatch&&!wave&&pack.porch;
      entryLine(e,!nearBank&&(reset||panShot.active||task.bankWatch&&!wave));
      if(e.forward){
        e.watch=e.dir=e.lane;e.street=null;e.cover=0;
        if(silent){
          // Search the bank, leaving a window between a patrol and the wall.
          const back=[e.x+sin(e.lane)*2.9,e.z+cos(e.lane)*2.9];
          e.patrol=nav.line(e.x,e.z,...back,.4,e.y)?[e.home,back]:[e.home];e.direction=0
        }
      }
    }
    if(!lastStand)raiders.install(task,foes,path,streets,p,pack);
 }
 function changeSeat(mount,after){
   const started=steed.start(p,mount,seated=>{
     ride=seated;gait=shield=shieldPose=seatDelta=lean=0;seatEye=eye()-p.y;
     yaw=p.dir;pitch=.156;manualPan=0;guide.reseat();navBlock=0;
     if(!seated){pillion.reset();horseHint=clock+3.4}
     rememberSeat=!!(seated&&ramble.active&&ramble.shoulder&&!ramble.shoulder.rode);
     if(task.id===109)task.interact=ride?'下马，放枣红绕岸':'放枣红绕岸';
     if(!kneeling&&!replay&&retryStats&&slot&&slot.index===index&&slot.leg===leg){
       // A seat and the selected hand are preferences. The cartridges,
       // current reload, pursuit and clock still belong to the checkpoint.
       retryStats.ride=slot.ride=ride;retryStats.weapon=slot.weapon=weapon;writeSlot()
     }
     after?.()
   },mount&&kneeling?atFlank:null);
   if(started){
     // A voluntary seat change and a slip both land at a known point.
     // Only authored hand-offs replace the task at the end of the move.
     steed.motion.chartFrom=!after||slipped?(mount?steed.horse:steed.motion.end):null;
     interrupt(mount?'上马':'下马');
     stagecraft.stopCare();bond.tend('',0,false);careHint='';
     takeReins();target=lock=null;crouch=false;ready=near=false;
     switches.clear();
     shield=shieldPose=ads=interact=gait=0;queued=tapped=-1;horseHint=reinPause=0;
     return true
   }
   return false
 }
 function callHorse(){
    takeReins();
    const pause=bond.call({distance:dist(p,steed.horse.x,steed.horse.z),fire:earBack,
       urgent:chased()||task.obj==='royal'||callAgain>clock||steed.banking&&!earBack});
    const wait=GardenApricot.wait(pack,pause);
    if(steed.phase!=='coming'&&pack.apricot==='pit'&&!steed.near(p)&&!steed.away)
       listeningForHooves=clock+46;
    if(steed.phase!=='coming'&&dist(p,steed.horse.x,steed.horse.z)<38)tracks.listen(clock,p);
    if(steed.phase!=='coming'&&!steed.call(wait,p,guide)){
      callAgain=clock+7;storyUI.toast('枣红缩在墙后　·　靠近些，或再吹一次哨')
    }else if(steed.banking){
      storyUI.toast('听见了　·　枣红正绕岸过来')
    }else if(pause<0&&wait>0)storyUI.toast('它认得杏哨　·　枣红过来了');
    horseHint=clock+8
 }
 function frighten(force){
    if(taken)royal.alarm(force*.18);
    if(!ride&&(steed.away||index<=stable||dist(p,steed.horse.x,steed.horse.z)>28))return;
    if(bond.fright(force)){
      takeReins();
      if(ride)sound.play('neigh');
      else ear.play('neigh',steed.horse,p,yaw,clock,{fright:true});
      // On a solo ride the live prompt already follows the horse's
      // state. While escorting, the passenger has that space instead.
      if(ride&&taken)storyUI.toast('枣红受惊了')
    }
 }
 function careOpportunity(){
   if(kneeling||taken&&!ride||clock<careCooldown||steed.away||steed.motion||index<=stable||arrived||pickup||ready||held('Aim')||held('Fire')||leap.active)return '';
   if(ride)return shield>0&&p.speed<4.65&&!bond.done('quiet')&&(bond.scared||bond.action==='quiet'||clock-firedAt<5||clock-lastVolley<5)?'quiet':'';
   if(!steed.near(p)||bandage||p.speed>.17||activeCombat||threat||rounds.length||veil.pose||reload||
      ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(held))return '';
   if(!earBack&&canBind())return '';
   if(tracks.fire&&earBack&&!led&&!bond.done('blind'))return 'blind';
   if(bond.splinter)return 'splinter';
   if(chapter===0&&!bond.done('neck')){
     // In free riding the horse often waits behind a point of interest.
     // Look back to offer a hand. Don't interrupt an ongoing stroke.
     if(ramble.active&&!bond.action){
       const away=abs(norm(bearing(steed.horse.x-p.x,steed.horse.z-p.z)-yaw));
       if(away>(careHint==='neck'?1.14:.93))return ''
     }
     return 'neck'
   }
   if(chapter===1&&!bond.done('bean'))return 'bean';
   if(canDive()&&!bond.done('drink'))return 'drink';
   return ''
 }
 function horseTime(dt){
   if(index<=stable||ford.active||steed.away||steed.motion||pickup)return;
   const fire=tracks.fire&&passage.remaining<35&&passage.remaining>4;
   if(fire&&!earBack&&!task.warned){task.warned=true;sound.play('snort');bond.fright(.39,false)}
   earBack=fire||task.obj==='fuse'&&!task.extinguished&&goalDist()<18;
   if(earBack&&task.obj==='fuse'&&!task.fright&&goalDist()<10){frighten(.69);task.fright=true}
   refusal=!!(fire&&!led&&passage.remaining<23&&!chased()&&!bond.done('blind'));
   if(led&&passage.remaining<4){led=false;storyUI.toast('过了，解开蒙眼布')}
   const last=chapter===23?clamp((index-chapters[chapter].first-3)/6,0,1):0;
   if(task.id===257&&!leg&&!task.bolted&&ride&&passage.remaining<32){
     task.bolted=true;frighten(.93);royal.pull();sound.play('impact',.16);
     say('咸丰|顺子！',1.76)
   }
   const splinters=task.id===142&&passage.remaining<27&&ride&&!bond.splinter;
   if(splinters&&!bond.done('splinter'))storyUI.toast('枣红左蹄一缩　·　下马看看');
   if(bond.tick(dt,{speed:p.speed,ride,braced:!!shield,danger:earBack,rest:!activeCombat,air:leap.air,splinters,last,theatre:pack.theatre}))sound.play('snort');
   careHint=careOpportunity();
   if(bond.tend(careHint,dt,careHint==='quiet'?shield>0:held('KeyE'))){
     if(careHint==='blind'){led=true;refusal=false}
     storyUI.toast(({neck:'它用鼻头回蹭了一下',bean:'掌心只剩下几片豆皮',quiet:'耳朵慢慢竖了起来',blind:'它把头靠过来了',drink:'渴了这么久',splinter:'一小截木刺，扎进蹄缝里了'})[careHint]);
     switches.drop('KeyE');sound.play('snort');careHint='';careCooldown=clock+2;tapped=-1
   }
 }
 function travelSurface(){
   if(!ride)return led?.59:1;
   const slope=abs(nav.floor(p.x+.54*sin(p.dir),p.z-.54*cos(p.dir),p.y)-p.y);
   const bridge=/桥|堤/.test(task.name);
   const terrain=GardenBridle.terrain({bridge,stairs:slope>.11||/阶/.test(task.name),
     pottery:tracks.source&&GARDEN_TRACKS[chapter][0]==='china'&&goalDist()<21,
     water:/汀|湖|水/.test(task.name)&&p.y<1.1,fuse:earBack,lead:false});
   return terrain*bond.pace*(1-(task.id===257&&guarding()?.26:.76)*bond.buck)
 }
 function routeWhisper(){
   if(task.neighWhen&&clock>=task.neighWhen){
     task.neighWhen=0;
     if(!guide.goal&&!activeCombat&&clock>=neighAt&&!held('Aim')&&!shotCount){
       ear.play('neigh',steed.horse,p,yaw,clock,{across:true,distant:true});
       neighAt=clock+3.1
     }
   }
   if(leg||ford.active||arrived||captionTime||activeCombat||clock<firstNudge||ready||index!==chapters[chapter].first+1)return;
   const cue=GARDEN_TRACKS[chapter][1];firstNudge=Infinity;
   if(!chapter||[9,15].includes(chapter))say('顺子|'+cue,4.6,true);
   if([7,18,21].includes(chapter))sound.play('bell',sin(bearing(task.x-p.x,task.z-p.z)-yaw))
 }
 function startKneel(){
    atFlank=null;kneeling=true;interrupt('先扶稳');takeReins();p.speed=0;ready=false;interact=0;
    queued=tapped=-1;shield=0;ads=0;crouch=false;royal.seat(0,false);
    if(!steed.near(p)&&steed.phase!=='coming')callHorse()
 }
 function kneelFrame(dt){
    p.speed=0;
    const near=steed.near(p);
    if(!taken&&!manualPan&&near){
       const h=steed.horse;
       yaw=turn(yaw,bearing(h.x-p.x,h.z-p.z),1-exp(-dt*5));pitch+=ease(.161-pitch,4,dt)
    }
    if(!near){if(steed.phase!=='coming')callHorse();steed.follow(dt,p,false,true)}
    if(near&&!atFlank)atFlank=steed.alongside(p);
    if(!royal.seat(dt,held('KeyE')&&near))return;
    if(!changeSeat(true,()=>{
      royal.mounted();kneeling=false;pillion.load(false,true);
      if(!taken){task.boarded=true;finishTask()}
      else if(waitingMoment()&&task.together){task.together=false;finishTask()}
    })){
       task.together=false;kneeling=false;royal.seat(0,false);
       storyUI.toast('马旁太挤　·　扶他走到空处，再按 X')
    }
 }
 // The same safe interval governs speaking, showing the words and
 // counting silence. A press released over a different question is stale.
 function roomToSpeak(){
    // The bell code and the checkpoint take precedence over optional
    // dialogue. Keep the words for the first quiet stretch after them.
    return taken&&mode==='play'&&!cut&&!moment&&!panShot.active&&!steed.motion&&!kneeling&&!pickup&&
      !crossingWatch.gate&&(!task.watch?.nearby||cleared)&&
      !leap.air&&!arrived&&!ready&&!activeCombat&&!threat&&!rounds.length&&!earBack&&!veil.pose&&
      !task.busy&&(!ride||!bond.scared)&&!captionTime&&!crouch&&!royal.faint&&!royal.sliding&&!royal.care&&!bond.action&&!(held('KeyY')&&!ride)&&
      !bandage&&!reload&&!held('Aim')&&!held('Fire')&&clock-firedAt>4&&clock>answeredAt
 }
 const offered=()=>royal.question&&roomToSpeak()?royal.question:null;
 function reply(q,choice){
    if(!q||q!==offered()||(choice!==1&&choice!==2))return false;
    const line=royal.answer(choice);answeredAt=clock+2.3;
    say('顺子|'+line,2.3);
    return true
 }
 function escortFrame(dt){
    const side=+held('KeyD')-+held('KeyA');
    const [x,z]=wandering()?freeLane():guide.target(step)||path[task.i],a=norm(bearing(x-p.x,z-p.z)-p.dir);
    const quiet=!activeCombat&&!threat&&!rounds.length&&!arrived&&!ready&&!earBack&&!veil.pose&&clock-firedAt>4;
    const state=royal.tick(dt,{chapter,speed:p.speed,ride,yaw:p.dir,danger:activeCombat||threat,
      hold:guarding(),side,shield:shield>0,fire:earBack,pursued:pursuit>55,
      jump:leap.air,buck:bond.buck,difficulty:options.difficulty,support:supporting(),point:ride&&quiet&&abs(a)>.42?Math.sign(a):0});
    if(state.sliding){
      sound.play('step',-.36);takeReins();
      storyUI.toast('他的手松了')
    }
    if(state.caught)storyUI.toast(shield>0?'伏低接住了他':loadStop==='护驾'&&loadUntil>clock?'抓住了　·　药子没丢':'抓住了');
    if(state.slip)slipped=true;
    if(slipped&&!leap.active&&ride&&!arrived){
      p.speed=0;
      if(changeSeat(false,()=>{
        royal.fell();say('咸丰|顺子……',2.6);
        storyUI.toast('X 到马侧，按住 E 跪稳')
      })){
        storyUI.toast('他滑下来了')
      }
      slipped=false;return
    }
    const need=safe<70&&pack.cloth>0;
    const action=royal.rest(dt,!justTended&&held('KeyY')&&!ride&&quiet&&p.speed<.12,need,pack.cloth,chapter);
    if(action){
      if(action==='bind'){pack.cloth--;safe=70;sound.play('ready')}
      else sound.play('step');
      storyUI.toast(action==='bind'?'绑紧了　·　还剩 '+pack.cloth+' 条布':'喂了两口水。他坐直了些。');justTended=true;switches.drop('KeyY')
    }
    if(state.faint){interrupt('他晕了');storyUI.toast('身后一沉　·　按住 L 抓紧他')}
    // Let the question (or the player's spoken answer) finish. Merely
    // changing grip must not wipe the choices or cover the chosen line.
    // A frightened call on letting go still matters. Don't repeat it
    // at each small turn, or talk over an answer or a new task.
    if(state.released&&!veil.pose&&!arrived&&!near&&!royal.question&&!captionTime&&clock>=whisperAt&&
       (!task.calledBack||activeCombat||threat||earBack)){
       say('咸丰|顺子！',1.6);whisperAt=clock+12;task.calledBack=true
    }
    if(state.cough){if(!captionTime)say('咸丰|咳……',1.3);sound.play('cough',ride?-.21:armSide*.65,{back:ride?1:.23})}
    if(!ride&&guarding()&&crouch){
       const wall=[-1,1].some(v=>!nav.line(p.x,p.z,p.x+cos(yaw)*v*1.06,p.z+sin(yaw)*v*1.06,.38,p.y));
       if(wall&&!corner){corner=true;royal.protectedOnce(chapter);say('咸丰|朕不出声。',2)}
    }else corner=false;
    if(crouch&&!ride&&!veil.hidden&&!captionTime&&clock>=whisperAt){
      const e=foes.find(e=>e.hp>0&&e.clear&&e.dist<22&&cos(bearing(e.x-p.x,e.z-p.z)-yaw)>.74);
      if(e){say('咸丰|'+(sin(bearing(e.x-p.x,e.z-p.z)-yaw)<0?'左边……':'右边……'),1.8);whisperAt=clock+12}
    }
    if(action)answeredAt=clock+1.4;
    const atHouse=task.id===287&&goalDist()<22&&nav.line(p.x,p.z,task.x,task.z,.16,p.y);
    const q=royal.talk(dt,chapter,roomToSpeak(),kills,options.subtitles,atHouse);
    if(q?.text){preferences.ask(q.text);sound.play('breath',-.28,{back:1})}
 }
 // The rider can raise the gun again in the same frame as the trigger.
 // Only a relaxed shoulder is animated. Never lower an outgoing ball.
 let restAtWillow=0;
 function wavedThrough(){
    if(!task?.thread?.read||task.thread.done||ride||melee||leap.active||steed.motion||
       threat||activeCombat||!foes.some(e=>e.hp&&e.clear&&e.gateSign?.thread&&e.dist<26))
       return false;
    // The man beside him may have missed the sign. Only lower
    // the stock when everybody who can see us has stood down.
    return foes.every(e=>!e.hp||e.disarmed||!e.clear||e.gateSign?.thread)
 }
 function easyShoulder(){
    return (willow.near(p)||southLine.beside(p)||wavedThrough())&&!threat&&!activeCombat&&ads<.052&&!held('Aim')&&!held('Fire')&&
      queued<clock&&clock-firedAt>1.2&&!reload&&!bash&&!bandage&&!evade&&!leap.active&&!gunRest.active
 }
 function lowerAtGathering(){
   if(easyShoulder())return true;
   return fps&&!ride&&!threat&&!activeCombat&&!ads&&!held('Aim')&&!held('Fire')&&!reload&&!bash&&
     !bandage&&!evade&&clock-firedAt>1.2&&(theatre.lowered||west.beside(p,yaw)||errand.beside(p)||ramble.active&&kettle.near(p,ride)||ferry.ashore&&!threat||!!pier())
 }
 function canTakeSilk(){
   return theatre.gift&&!held('Aim')&&!held('Fire')&&!threat&&!activeCombat&&!arrived&&!pickup&&!moment&&!ready&&
     !steed.motion&&!leap.active&&!evade&&!bash&&!veil.pose&&!crossingWatch.action&&!bond.action&&!bandage&&!reload
 }
 function canMeet(bell=false){
   return !!(bell?west.bell:west.order)&&!threat&&!arrived&&!ready&&!moment&&!pickup&&!steed.motion&&!leap.active&&!evade&&
     !bash&&!veil.pose&&!passage.visit?.available&&!crossingWatch.action&&!bond.action&&!bandage&&!reload
 }
 function canAnswerWhistle(){
   return !atBend()&&!canMeet()&&!canMeet(true)&&paddock.active&&!arrived&&!ready&&!crossingWatch.gate&&!passage.visit?.available&&
     (paddock.heard||paddock.near||!!guide.goal)
 }
 function loosePin(shot){
   if(!shot){
     if(!paddock.near)return;
     if(leap.active||evade||bash||held('Aim')||held('Fire')||veil.pose||threat){storyUI.toast('站稳，腾出手来拔销');return}
     interrupt('拔销')
   }
   if(!paddock.release(shot?'shot':'hand'))return;
   if(shot){shotHits++;confirm=1;storyUI.objectHit('击落闸销',clock);vfx.impact(aimPoint,.34)}
   guide.select(null);roadWind.hide();takeReins();
   target=lock=null;pack.firstRide={...pack.firstRide,helped:true,method:shot?'shot':'hand'};
   retryStats={...retryStats,pack:carry(),ride,weapon,elapsed,chapterTime};save();
   task.line='顺子|田叔，听得见吗？';task.caption='到西配房撞钟，给田叔传信';
   say(shot?'田叔|好枪法！你去西边撞钟。我跟墨子要是出去了，就回你两下。':'田叔|这手劲儿，没白养马！你去西边撞钟，我们出去了就回你两下。',5.8);
   storyUI.toast('缰绳松了　·　等东边的回钟')
 }
 function answerWhistle(){
   if(paddock.near){loosePin(false);return}
   takeReins();roadWind.hide();
   if(guide.goal&&!guide.mark){guide.select(null);storyUI.toast('回西配房　·　先去撞钟')}
   else{
     guide.select(paddock.mark);
     sound.play('whistle');say('顺子|田叔，等我！',2.7);
     storyUI.toast(storyUI.touching?'沿御河往东　·　点「西行」可回原路':'沿御河往东　·　U 可回原路')
   }
 }
 // The atlas only gives directions. No change of task, checkpoint,
 // inventory, time, facing or player position happens on choosing a pin.
 // An invitation on the bank belongs to the open map. The crossing
 // under fire, a memory, a timed fuse and an ongoing fight retain control.
 function mayVisitLight(){
   return !!(mode==='play'&&ferry.ashore&&!ferry.active&&!moment&&!veil.pose&&!held('Aim')&&
     !held('Fire')&&!reload&&!activeCombat&&!kneeling&&!leap.active&&!evade&&lamplighter.near(p))
 }
 function askKeeper(){
   if(!mayVisitLight())return false;
   if(lamplighter.talking)return true;
   const reply=lamplighter.meet(pack.wick,ramble.oars);
   if(reply.code!==pack.wick){
     margin({wick:reply.code});
     storyUI.toast(reply.code==='Q'?'第七盏　·　记在纸背了':'柳四给的灯捻儿　·　船尾又亮了')
   }
   takeReins();switches.drop('KeyU');
   say(reply.text,reply.duration);return true
 }
 function waterSites(){
   const list=ferry.sites(p);
   if(ramble.active&&!ferry.ashore)list.push(eaves.site,swallow.site);
   if(ferry.ashore&&GardenWaters.island(p.x,p.z))list.push(GardenLampman.site);
   return list
 }
 function pier(){
   if(mode!=='play'||ferry.active||range.active||ford.active||panShot.active||cut||moment||
      arrived||kneeling||bond.action||evade||steed.motion||leap.active||pickup||timer!==null||
      activeCombat||threat||melee||bash||bandage||aimed||held('Aim')||held('Fire')||reload||
      veil.pose||keeper.work||royal.care||royal.sliding||royal.faint||saddleLine.active||
      crossingWatch.action||passage.visit?.available||royal.question||supporting()||p.hp<=0)return null;
   return ferry.here(p,ride?4.45:3.34)
 }
 let riderless=null,lieLow=false;
 function backOnLand(){
   if(!riderless)return;
   layer.add(horse.g);riderless=null
 }
 function alongBank(dt){
   if(!riderless)return;
   const r=riderless,next=ferry.heading();
   if(!next||next!==r.next){
     r.next=next;r.age=0
   }else if(next.i>=0){
     r.age+=dt;
     if(r.age>1.48&&r.next!==r.to){
       if(next.i!==1){
         r.to=next;steed.circle(next,guide)
       }else if(r.to!==r.from){
         r.to=r.from;steed.circle(r.from,guide)
       }
     }
   }
   if(r.to)steed.follow(dt,r.to,false,false,false,bond.pace);
   if(dist(steed.horse,p.x,p.z)<102){
     steed.draw(dt,clock);
     if(hypot(steed.horse.x-cam.position.x,steed.horse.z-cam.position.z)<2.2)horse.g.visible=false
   }else horse.g.visible=false
 }
 function sailOut(){
   const q=pier();
   if(!q)return false;
   if(ride){storyUI.toast(storyUI.touching?'先下马，枣红会等你':'X 下马　·　枣红会等你');return true}
   const offShore=!!ferry.ashore;
   quietBank(true);
   if(!ferry.begin(p,q,taken,ramble.oars,ramble.reprise))return false;
   if(steed.stationed)steed.join();
   skipping?.reset();shoreBeat.clear();
   // Walking around the island should not undo a stealthy arrival
   // on the guarded bank. The player can stand as soon as they land.
   lieLow=crouch||offShore&&lieLow;
   guide.reset();
   if(steed.phase==='follow'||steed.phase==='coming'){
     scene.add(horse.g);
     riderless={from:{...steed.horse},to:null,next:null,age:0}
   }
   resetInput();takeReins();interrupt();support.reset();gunRest.reset();
   captionTime=manualPan=ads=low=settled=p.speed=interact=0;
   crouch=aimed=false;ready=near=false;target=lock=null;firstBeat=0;ironAt=watchAt=-10;ear.clear();
   layer.visible=false;markerLayer.hidden=true;alert.hidden=true;dropped.style.display='none';
   // Stow the muzzle. Do not round a checkpoint, spend shot, refill
   // medicine or change the player's preferred perspective.
   ferryFrame(0);
   return true
 }
 function sailingHud(){
   storyUI.update({...details(),ride:false,crouch:false,weapon,fps:false,hp:p.hp,ammo:clip[weapon],
     reload:0,escort:false,boating:true,aim:false,use:false,focus:false,ads:0,dodge:0,timer:null,
     melee:false,parry:false,smoke:0,near:false,hiddenShot:true,interaction:'',interactionProgress:0,
     ...ferry.hud(storyUI.touching,held('KeyQ'))})
 }
 function ferryFrame(dt){
   const {info,landing}=ferry.row(dt,clock,p,held);
   yaw=p.dir;
   if(landing){
     backOnLand();layer.visible=true;markerLayer.hidden=false;
     resetInput();p.speed=0;p.x=landing.x;p.z=landing.z;p.y=nav.floor(p.x,p.z);
     p.dir=yaw=bearing(p.x-landing.u,p.z-landing.v);pitch=.086;
     navBlock=0;manualPan=0;
     ferry.survey(guide,p);
     crouch=lieLow&&!ferry.ashore;
     guide.rejoin(p,step,ferry.ashore);
     if(!ferry.ashore)steed.circle(p,guide);
     quietBank(true);
     task.detouring=true;
     pose(.016);camera(.016,true);updateHud();
     sound.play('step');
     const text=ferry.ashore?storyUI.touching?'点「找船」回来':'X 找船，U 登船':ramble.active?'到了岸上，随处走走':'沿陆路回到行程';
     storyUI.toast(landing.name+'　·　'+text);
     if(landing.i===1&&!captionTime&&!pack.wick?.includes('Q'))
       say(pack.wick==='L'?'顺子|第七盏补上了。西北角还有个人，灯下站着呢。':
         '顺子|风这么大，谁挨盏来添的油？',3.5)
   }else{
     alongBank(dt);
     if(info==='arrived'||info==='return')storyUI.toast(storyUI.touching?'船停稳了，点「上岸」':'船停稳了　·　U 上岸');
     if(info==='neighbour')storyUI.toast(storyUI.touching?'让一让　·　倒桨或返航':'船帮挨上了　·　S 倒桨，X 返航');
     if(info==='shallow')storyUI.toast(storyUI.touching?'搁浅了，向后拨或点返航':'水浅　·　S 倒桨，X 返航');
     sailingHud();
   }
   sound.tick(dt,false);viewDt=0;renderer.shadowMap.needsUpdate=true
 }
 function seekBoat(){
   const q=ferry.ashore;
   if(!q)return;
   if(ferry.here(p)){storyUI.toast(storyUI.touching?'点「登船」':'U 登船　·　原船在这儿');return}
   takeReins();roadWind.hide();manualPan=0;
   guide.rejoin(p,step,q);
   storyUI.toast(q.name+'　·　'+(storyUI.touching?'点辨路':'K 辨路'))
 }
 function canChart(){
   return mode==='pause'&&!cut&&!moment&&!panShot.active&&!ford.active&&!ferry.active&&!range.active&&
     !arrived&&!pickup&&!kneeling&&(!steed.motion||!!steed.motion.chartFrom)&&!leap.air&&!lastStand
 }
 function droppedSites(){
   return salvage.sites(!!pack?.improved,guide.sites)
 }
 let chartPreview=null;
 function* previewRoad(x,z,name){
   chartPreview=null;
   if(!canChart())return null;
   const site=west.sites.concat(theatre.sites,keeper.site(),bundles.sites(),pictureSites(),droppedSites(),waterSites(),ramble.teaSites(),ramble.hearsay(pack)).find(q=>q.name===name&&
     (q.drop==null||hypot(q.px-x,q.py-z)<.02));
   const result=yield* guide.preview(steed.motion?.chartFrom||p,x,z,name,site);
   if(result&&site?.drop!=null)result.drop=site.drop;
   if(result&&site?.art)result.art=site.art;
   if(result&&site?.shoe)result.shoe=site.shoe;
   if(result&&site?.pit)result.pit=true;
   if(result&&site?.tea)result.tea=site.tea;
   if(result&&site?.umbrella)result.umbrella=true;
   if(result&&site?.lampman)result.lampman=true;
   if(result&&site?.u!=null&&site?.v!=null)result.pier=true;
   if(canChart())chartPreview=result;
   return chartPreview
 }
 function chooseRoad(usePin){
   if(!canChart()||usePin&&!chartPreview)return false;
   if(usePin)guide.start(chartPreview);
   else if(ferry.ashore&&!ramble.active)guide.rejoin(p,step,ferry.ashore);
   else guide.cancel(p,step);
   task.detouring=false;
   chartPreview=null;roadWind.hide();takeReins();manualPan=0;
   resume();
   const name=guide.mark?.name||guide.goal?.name||task.name;
   if(ramble.active&&!usePin){storyUI.toast('标记已撤下');return true}
   storyUI.toast((usePin?'已标记 ':'回到行程 · ')+name+(storyUI.touching?'　·　点辨路':'　·　K 辨路'));
   return true
 }
 function forkOrder(){
   if(guide.mark)return (guide.mark.edge?'走到近处 · ':'去往 ')+guide.mark.name;
   if(atBend())return '沿北岸进东夹道　·　西边的钟不响';
   return guide.goal?.id===4?'循马嘶到东石桥解缰':'沿河往东，找吹哨的马夫'
 }
 function forkStory(){
   if(guide.mark)return '顺着图上这条路，先去看看。撤下标记，还能接着走原来的路。';
   if(atBend())return '绕过钟楼，从送草料那条夹道进去。过夹道以前，都能回去敲钟。';
   return guide.goal?.id===4?'我养大的马，隔两道门也认得它。先带它走，还是沿路问人？':
     '两声短哨。是赶马的人在叫我。往西去敲钟，或沿御河回去找他。'
 }
 // Picking a direction is safe while the last line of a conversation
 // plays. Touching the reins still needs free hands and a live task.
 function canMarkHorse(){
   return !range.active&&(index<stable||index===stable&&leg&&!arrived)
 }
 function canSeekHorse(){return !arrived&&canMarkHorse()}
 function ownHorse(){
   steed.own();crouch=false;takeReins();horseHint=clock+9;
   // A held Q must not pull the rider past the saddle.
   reinPause=clock+.9;manualPan=0
 }
 // Record the call when leaving. Walking straight to the horse
 // leaves the answer at the river unheard. The ordinary route and
 // earlier records have no additional fields.
 function rememberNinth(){
   if(task.id===0&&task.ninth)pack.ninth=task.quietWord?'hush':'hand';
 }
 // Shunzi can identify his own work. Reading the print never aims
 // the camera, spends an input or chooses the route for him.
 function watchHoof(dt){
   if(chapter||index>=stable||ride||leg||ramble.active||task.roam)return;
   const quiet=mode==='play'&&!cut&&!panShot.active&&!arrived&&!moment&&!threat&&!melee&&!rounds.length&&
     !activeCombat&&!guide.mark&&!guide.goal&&!held('Aim')&&!held('Fire')&&!reload&&!bandage&&!bash&&!pickup&&
     !leap.active&&!evade&&!veil.pose&&clock-firedAt>1.46&&!steed.tied(p);
   // Near the bank the last walking step can take the print below
   // the screen, especially with a narrow phone or the camera lowered.
   // Let him stoop to inspect the stone directly in front of his boots.
   if(!quiet||clock>task.traceAt+1.81)task.lastTrace=null;
   let boot=null,reach=2.04;
   const mark=tracks.printAhead(p,quiet&&!task.shortPrint&&((o,d)=>{
      const tip=pt(o.x,o.y+.027,o.z),len=cam.position.distanceTo(tip);
      const at=tip.clone().project(cam);
      const framed=at.z>0&&at.z<1&&abs(at.x)<.92&&abs(at.y)<.94;
      if(!framed){
         if(d>=reach||d>1.72&&o!==task.lastTrace||d<.11||pitch<.034||abs(o.y-p.y)>.16||
            (o.x-p.x)*sin(yaw)-(o.z-p.z)*cos(yaw)<d*.62)return false;
         if(!nav.line(p.x,p.z,o.x,o.z,.15,p.y)||vfx.blocked(cam.position,tip)||
            nav.cameraReach(cam.position,tip)+.08<len)return false;
         boot=o;reach=d;return false
      }
      return nav.line(p.x,p.z,o.x,o.z,.15,p.y)&&!vfx.blocked(cam.position,tip)&&
         nav.cameraReach(cam.position,tip)+.21>=len
   }));
   if(mark){task.lastTrace=mark;task.traceAt=clock}
   const near=mark||boot;
   task.foreprint=mark||null;
   task.toePrint=mark?null:boot;
   if(near)task.traceUntil=clock+.38;
   else if(!quiet)task.traceUntil=0;
   if(near&&crouch&&!hurtBadly()&&abs(p.speed)<.23&&
      (mark?dist(p,mark.x,mark.z)<3.9:pitch>=.185)){
      task.checkPrint=(task.checkPrint||0)+dt;
      if(task.checkPrint>.48&&!captionTime){
         task.shortPrint=true;
         say('顺子|右后掌，短一截。昨儿我给锉的。枣红！',4.22,true)
      }
   }else task.checkPrint=0
 }
 function readHoof(){
   if(!cleared||ready||melee||threat||leg||arrived||activeCombat||hurtBadly()||
      guide.mark||guide.goal||looseRein||roadWind.until>clock||steed.tied(p))return '';
   if(!task.shortPrint&&task.traceUntil>clock){
      if(task.toePrint){
         if(crouch)return task.checkPrint?'靴尖前的泥印':'低头，看看靴尖前的印子';
         return storyUI.touching?'脚边有蹄印　·　点「蹲伏」':'脚边有蹄印　·　C 蹲下看'
      }
      if(crouch)return task.checkPrint?'石板上的泥蹄印':'走近，停下看蹄印';
      return storyUI.touching?'蹄印　·　点「蹲伏」细看':'石板上有蹄印　·　C 蹲下看'
   }
   if(task.shortPrint&&p.x>652&&p.x<718&&p.z>1147&&p.z<1162){
      if(p.x>708)return '蹄印拐进了白石栏';
      return storyUI.touching?'蹄印往东　·　也能点「寻马」':'蹄印往东　·　也能按 X 寻马'
   }
   return ''
 }
 function freeEarly(){
   if(!canSeekHorse()||!steed.tied(p))return;
   if(leap.active||evade||bash||held('Aim')||held('Fire')||veil.pose||threat){
      storyUI.toast('站稳，腾出手来解缰');return
   }
   interrupt('解缰');switches.drop('KeyE');tapped=-1;
   rememberNinth();
   const byPrint=task.shortPrint;
   pack.firstRide={from:task.id,helped:false};
   ownHorse();
   // Do not synthesize any earlier completions, loot, intel or kills.
   // The player is already at the bridge. Never move him to a pin.
   at=events[stable].i;step=at+1;index=stable+1;leg=+entryAt(index);
   beginTask();save();
   sound.play('ready');say(byPrint?'顺子|这回我先认出你了。哎，松嘴，袖子！':'顺子|别咬我袖子。……你还记得我哪。',3.9);
   storyUI.toast(storyUI.touching?'缰绳解开了　·　点「上马」或带它走':'缰绳解开了　·　X 上马，也能牵着走')
 }
 // The hand sign is given within sight, before stepping out alone.
 // It never replaces a call for help, or either of the rider's guns.
 function quietSignal(){
    if(ride||led||taken||index<=stable||steed.phase!=='follow'||arrived||mode!=='play'||
       cut||moment||panShot.active||ferry.active||ferry.ashore||ford.active||range.active||
       veil.pose||keeper.work||keeper.key||kneeling||pickup||bond.action||royal.question||
       handsFull()||saddleLine.active||leap.active||evade||melee||threat||activeCombat||
       held('Fire')||held('Aim')||held('KeyE')||interact||reload||bandage||bash||looseRein||
       refusal||timer!==null||p.speed>3.27||!steed.standBy(p))return '';
    return steed.stationed?'跟上':'留马'
 }
 function leaveHere(){
    if(!quietSignal())return;
    if(steed.stationed){
       steed.join();storyUI.toast('枣红跟上来了');return
    }
    if(!steed.signal(p))return;
    listeningForHooves=0;
    storyUI.toast(storyUI.touching?'枣红在这儿等　·　走远了点「唤马」':'枣红在这儿等　·　走远了按 X 唤回，N 马嘶');
 }
 function horseKey(){
    if(led&&!ride){storyUI.toast('再走几步，先牵过门');return}
    if(kneeling)return;
    if(canMarkHorse()){
       if(!arrived&&steed.tied(p)){freeEarly();return}
       const leaving=!!guide.goal&&!guide.mark;
       takeReins();roadWind.hide();guide.select(leaving?null:events[stable]);
       if(leaving){
          if(task.bridgeCall)task.bridgeCall.heldBack=true;
          storyUI.toast(arrived?'循原路　·　不去东石桥':'循原路　·　'+task.name)
       }
       else{
          if(!task.bridgeCall&&task.id===0&&!index&&!ramble.active&&!arrived&&!cleared&&
             !shotCount&&!activeCombat&&!threat&&!melee&&!held('Aim')&&!reload&&!leg&&
             steed.phase==='tethered'){
             const call=GardenBridgeCall.start(clock,p,steed.horse,neighAt);
             if(call){
                task.bridgeCall=call;task.neighWhen=0;neighAt=call.answerAt+4;
                sound.play('whistle',0,{rider:true})
             }
          }
          if(!task.bridgeCall||task.bridgeCall.answered&&clock>=neighAt){
             if(clock>=neighAt){ear.play('neigh',steed.horse,p,yaw,clock,{across:goalDist()>40,distant:true});neighAt=clock+4}
             if(!arrived&&!activeCombat)say('顺子|这声儿我认得。枣红在东石桥！',3.2);
          }
          if(!task.bridgeCall||!GardenBridgeCall.echo(task.bridgeCall,clock))
             storyUI.toast(storyUI.touching?'找枣红　·　点「辨路」看走向':'先找枣红　·　K 辨路，X 回原路')
       }
       return
    }
    if(index<=stable){
       if(ready&&steed.tied(p))finishTask();
       else storyUI.toast('收枪靠近桥栏　·　解下枣红');
       return
    }
    if(steed.away){storyUI.toast('枣红正绕岸去柳荫下等你');return}
    if(leap.active||evade||bash){storyUI.toast('站稳后再上下马');return}
    if(!ride&&!steed.near(p)){callHorse();return}
    if(!ride&&taken){startKneel();return}
    if(!ride&&refusal){storyUI.toast('它不肯走。按住 E 蒙住它的眼睛。');return}
    if(!changeSeat(!ride))storyUI.toast('马侧没有落脚处　·　往开阔处移几步')
 }
 function finishTask(){
   if(!arrived&&task.id===109&&ride){
     if(!changeSeat(false,finishTask))storyUI.toast('马侧太窄　·　往旁边走两步再放缰');
     return
   }
   if(!arrived&&task.obj==='royal'&&!task.boarded){
     if(ride){
       if(!changeSeat(false,finishTask))storyUI.toast('马侧太窄　·　往旁边移两步');
       return
     }
     if(waitingMoment()){startMoment(15);return}
     startKneel();return
   }
   if(arrived)return;
   if(waitingMoment()){
     if(task.id===154&&!task.lockRead){
       task.lockRead=true;task.reading=clock;arrived=true;interact=1;delay=2.14;
       manualPan=0;say(task.line,2.14);sound.play('clasp',-.16);
       return
     }
     if(!ride&&taken&&[16,17,19,21].includes(chapter+1)){
       task.together=true;startKneel();storyUI.toast('这段路得两人同骑　·　等枣红到身边，按住 E 跪稳');
       return
     }
     if(chapter===23&&!task.westSeen&&ride&&allowCut()){
       task.westSeen=true;
       runShot('west',()=>{setMode('play');startMoment(24)})
     }else startMoment(chapter+1);
     return
   }
   if(task.id===4)ownHorse();
   if(task.id===109){
     steed.release(p,path,task.i);
     storyUI.toast('枣红沿岸先行　·　柳岸会合')
   }
   if(!leg)rememberNinth();
   if(!leg&&task.id===134&&task.signed)pack.ninthSign=true;
   if(!leg&&task.id===3&&pack.ninth)pack.ninth=pack.ninth==='hush'?'word':'road';
   if(task.id===0&&task.flanked)found|=1;
   if(task.id===283&&(task.covered||shield>0))found|=16;
   if(task.id===12&&task.noReinforce)found|=2;
   if(task.id===27&&task.unseen)found|=4;
   if(task.id===24&&task.holdTime>=task.holdFor)found|=8;
   if(!leg&&task.id===1&&pack.ninth&&!shelter.called?.journey?.pastSteps)
     task.line=pack.exchanged?'顺子|那两个还在后头。这铳柄上……谁刻的两道？':
       '顺子|那两个还在后头。……马蹄印呢？';
   arrived=true;delay=task.line?max(task.lead?4.05:2.05,task.line.length*(task.lead?.142:.095)):.86;timer=null;
   const retrieving=task.id===87||task.id===273;
   if(retrieving)ironAt=clock;
   if(leg&&task.device==='lock')signals.collect(task.byHand);
   const pouch=GardenMusket.packets[task.id]||0;
   if(pouch){
     stock+=pouch;
     const item={569:'收好匠人的镜片',646:'取下拆鞍的锥子',684:'取下辔头',692:'收起急报',744:'收起一块旧腰牌',771:'没有大门钥匙'}[task.id];
     storyUI.toast((item||(retrieving?'收好铁钳':task.device==='lock'?'收好油纸包':'捡起油纸包'))+'　·　药子 '+pouch+' 发')
   }
   if(task.linen){
     const full=pack.cloth>=6;
     if(!full)pack.cloth++;
     storyUI.toast(full?'裹布已够':'取到干净的裹布　·　余布 '+pack.cloth)
   }
   if(task.obj==='trace'||task.obj==='dispatch')marks++;
   if(task.obj==='royal'){
     interrupt();taken=ride=true;crouch=false;safe=100;
     pickup=0;delay=max(delay,2.65);royal.meet(kills);pillion.load(false,true);
     sound.play('escort')
   }
   else if(task.lockRead)sound.play('setBox',-.53);
   else if(retrieving)sound.play('hinge',.13);
   else if(task.cutAt==null&&!task.rung&&!moment?.state.listening){
     if(task.id===6&&pack.firstRide?.helped){
       const a=bearing(paddock.mark.x-p.x,paddock.mark.z-p.z)-yaw;
       sound.play('eastBell',sin(a)*.84,{back:-cos(a)});
     }else if(task.obj==='bell')sound.play('bell',0,{windup:.18,crack:task.id===269});
     else sound.play(task.lead?'signal':'ready')
   }
   if(task.id===273)sound.play('chainDrag',.32,{back:-.67});
   if(task.id===123){
     task.probe??=clock;task.facingLake=clock;resetInput();
     task.quickCut=matchMedia('(prefers-reduced-motion: reduce)').matches;
     if(clock-task.probe<1.57)task.hear=true;
     else say(task.line,5.45)
   }else if(task.line&&!task.lockRead)say(task.line,task.lead?5.45:4.72);
   // Keep the last line of a chapter and the two-person mount intact.
   const closing=!leg&&index+1===chapters[chapter].limit;
   task.inStride=!closing&&task.obj!=='royal'&&task.obj!=='rally'&&task.obj!=='trace'&&!task.flow;
   const evidence=field.evidence||(leg&&task.byHand&&signals.evidence);
   if(evidence&&!closing){
     // Leave the clue where it lay, under the road lighting. The picture
     // follows a player looking down, but does not take over free aim.
     task.evidence=evidence;task.reading=clock;delay=evidence.case?1.56:1.94;
     task.quickCut=matchMedia('(prefers-reduced-motion: reduce)').matches
   }else if(task.watch?.site.inspect){
     task.inStride=false;delay=1.32;task.reading=clock
   }else if(closing&&task.obj!=='royal')delay=max(2.5,delay);
   else if(gliding())delay=task.cutAt!=null&&clock-task.cutAt<.1?.48:.12;
   else if(task.obj==='rally'||task.obj==='trace'){
      task.canShoot=observing();
      delay=.68
   }
   if(task.id===132&&!leg&&pack.ninth){
      // Let the player walk on while the lesson finishes. Keep the
      // camera and the conversation with Yang if they stay to watch.
      task.learnSign=true;task.inStride=true;delay=1.91
   }
   if(task.linen&&p.hp<70){
      delay=.93;ready=false;
      task.inStride=true
   }
   if(task.id===281&&task.holdTime>=task.holdFor)found|=32;
   // A silent crossing can end a chapter on the very step which
   // brings a drawing into reach. Keep that specific physical item
   // available during the last line, without making it compulsory.
   if(closing&&task.obj!=='royal'&&task.facingLake==null&&!task.moored){
      const row=raiders.retrieve(p,ride?3.45:3.21);
      if(row&&(row.kind==='scroll'||row.kind==='tug')){
         task.partingItem=row;delay=max(delay,3.85)
      }
   }
   interact=1;
 }
 function playCoda(){watchForFire()}
 function beginFire(){
   endApproach();
   setMode('coda');vfx.reset();layer.visible=false;field.hide();sound.play('coda');
   if(coda)coda.start({pack:carry(),events,skip:closeCoda});else closeCoda()
 }
 function nextTask(){
   dressing.reset();dressingCue=null;
   if(royal.question&&index+1>=chapters[chapter].limit)royal.answer(0);
   if(index===events.length-1){if(!replay)unlockTour();save(true);playCoda();return}
   if(task.moored){
      markMoment(2,task.moored);
      index=chapters[chapter].limit-1;leg=0
   }
   at=task.moored?events[index].i:task.i;step=at+1;
   if(leg){leg=0;beginTask();save();return}
   index++;leg=+entryAt(index);
   if(index>=chapters[chapter].limit){
      advantage=0;if(!replay)best=max(best,events[index].arc);setMode('cleared');
      save();return;
   }
   beginTask();save()
 }
 function closeCoda(){coda?.stop();layer.visible=true;sound.stop();setMode('won')}
 // Replays borrow the coda render loop and never enter mission save/restore.
 const featurePane=document.createElement('section');
 featurePane.id='gardenScene';featurePane.hidden=true;featurePane.setAttribute('role','dialog');
 featurePane.setAttribute('aria-modal','true');featurePane.dataset.storyControl='';
 featurePane.innerHTML='<div class="veil"></div><div class="reelText" aria-live="polite"><small></small><span></span></div><div class="reelExit"><time></time><button type="button"></button></div><i><b></b></i>';
 document.body.append(featurePane);
 const part=q=>featurePane.querySelector(q),cancelShot=part('button');
 const dialogue={
   prologue:[[.33,1.89,'咸丰','朕问你话呢。'],[1.965,3.63,'咸丰','掌嘴。'],[4.86,7.74,'顺子','奴才谢万岁爷赏。']],
   audience:[[.38,1.74,'顺子','万岁爷？'],[2.05,3.75,'咸丰','别杀朕……'],[5.1,6.51,'咸丰','顺子？'],[6.92,8.42,'顺子','奴才在。'],[10.2,12.86,'咸丰','你可算来啦……'],[13.15,14.94,'咸丰','别丢下朕。']],
   west:[[.06,1.39,'咸丰','还有路吗？'],[1.47,3.15,'顺子','万岁爷，伏低了！'],[3.26,5.54,'顺子','出园的路，都堵死了。'],[5.7,7.87,'顺子','先躲进西边的值房！']],
   counter:[],
   boarding:[[.633,2.266,'顺子','万岁爷，抓紧奴才！']],
   watch:[[.23,2.44,'咸丰','顺子，磨墨。'],[2.62,4.4,'咸丰','朕死，'],[4.5,7.19,'','无面目见祖宗于地下，'],[7.31,9.05,'','自去冠冕，'],[9.2,11.54,'','以发覆面，'],[11.68,15.46,'','任贼分裂朕尸，'],[16,19.58,'','勿伤百姓一人。']]
 };
 const reelName={prologue:'前一日 · 行殿',audience:'龙椅重逢',west:'西夹道',boarding:'扶驾上马',counter:'水榭反击',watch:'一纸遗言'};
 let cut=null;const shows={};
 const allowCut=()=>true;
 const cutAudio=new Audio();cutAudio.preload='none';
 function strike(){
  const withLens=options.vis>0&&renderer.extensions.has("EXT_color_buffer_float");
  const shot=makeCounterDuel(T,engine,{foot,actors,layer,crowd,options});
  return {start(){
   cam.near=.028;cam.far=7500;shot.seek(0);
   if(options.sound){if(!cutAudio.getAttribute('src'))cutAudio.src='data:audio/mp4;base64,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';cutAudio.currentTime=0;cutAudio.play().catch(()=>{})}
   return shot.duration
  },tick(dt,t){if(t>=shot.duration)return true;shot.seek(t);
    if(options.sound&&cutAudio.readyState&&!document.hidden&&Math.abs(cutAudio.currentTime-t)>.14){
      cutAudio.currentTime=t;if(cutAudio.paused)cutAudio.play().catch(()=>{})
    }return false},
  render(){if(withLens)shot.render()},stop(){cutAudio.pause();shot.dispose()}}
 }
function wardrobe(king,rider){
 const cap=king.root.getObjectByName('夏朝冠 · 朱纬金顶');
 if(cap){imperialCap(T,cap);regaliaFinish(T,cap.parent);textile2(T,cap.parent);fitPlayer(T,cap.parent,'k').act({t:17,worry:.86,open:.173,up:-.14,heat:.36})}
 fitPlayer(T,rider.head,'s').act({t:17,worry:.66,open:.156,heat:.31})
}

 function replayMount(cast){
   const scene=makeBoarding(T,engine,{...cast,sound:{play(){},hoof(){}}});
   let audio;
   const sync=(t,atStart=false)=>{
     if(!audio||document.hidden||!options.sound)return;
     if(atStart||Math.abs(audio.currentTime-t)>.171)audio.currentTime=t;
     if(audio.paused&&t<6.96)audio.play().catch(()=>{})
   };
   document.addEventListener('visibilitychange',()=>{if(audio&&document.hidden)audio.pause()});
   return {
    start(){
      const duration=scene.start();
      if(options.sound){if(!audio){audio=new Audio(window.rideSound);audio.volume=.85}sync(0,true)}
      return duration
    },
    tick(dt,t){sync(t);return scene.tick(dt)},
    render(){scene.render()},
    stop(){audio?.pause();scene.stop()}
   }
 }
 function getShow(id){
   if(id==='counter')return strike();
   const cast={actors,layer,sound,wardrobe,options,furnish,enabled:()=>!!options.sound};
   if(id==='prologue')return shows.prologue||(shows.prologue=makePrologue(T,engine,cast));
   if(id==='boarding')return shows.boarding||(shows.boarding=replayMount(cast));
   return shows[id]||(shows[id]=id==='audience'?makeAudience(T,engine,cast):id==='west'?makeWestGate(T,engine,cast):makeLastWatch(T,engine,actors,sound,surfaces))
 }
 let lastRide=null;
 function endApproach(){
   lastRide?.return();lastRide=null
 }
 const parallel=renderer.compile&&renderer.getRenderTarget&&renderer.extensions?.has('KHR_parallel_shader_compile');
 function nearHouse(){
   if(!parallel)return true;
   if(!lastRide){
     const cuts=allowCut();
     lastRide=prepareLastRide(T,engine,{west:cuts&&getShow('west'),room:houseNight,watch:cuts&&getShow('watch'),cast:[horse.g,foot.g,rider.g,king.root],surfaces})
   }
   return lastRide.next().done
 }
 function runShot(id,complete=null){
   if(cut||!Object.prototype.hasOwnProperty.call(dialogue,id)||(!complete&&mode!=='intro'))return;
   const rec=cut={id,time:0,total:0,complete,prior:mode,focus:document.activeElement,
    scroll:document.getElementById('stScene').scrollTop,eye:cam.position.clone(),angle:cam.quaternion.clone(),
    fov:cam.fov,zoom:cam.zoom,near:cam.near,far:cam.far,lens:cam.userData.lens,visible:layer.visible,day:engine.day.id};
   setMode('coda');audio();layer.visible=false;viewDt=0;
   featurePane.hidden=false;featurePane.dataset.reel=id;featurePane.setAttribute('aria-label',reelName[id]);
   cancelShot.textContent=complete?'跳过  〉':'返回  〉';cancelShot.title='Esc';cancelShot.focus({preventScroll:true});
   try{
     rec.act=getShow(id);rec.total=rec.act.start();paintShot()
   }catch(e){console.error('演出未能启动',id,e.stack||e);leaveShot()}
 }
 function finishRender(rec){
   try{rec.act?.stop()}catch(e){console.error(e)}
   if(engine.day.id!==rec.day){engine.day.set(rec.day);engine.pool.reset()}
   cam.position.copy(rec.eye);cam.quaternion.copy(rec.angle);cam.near=rec.near;cam.far=rec.far;cam.zoom=rec.zoom;cam.fov=rec.fov;
   if(rec.lens===undefined)delete cam.userData.lens;else cam.userData.lens=rec.lens;
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true);renderer.shadowMap.needsUpdate=true;
   layer.visible=rec.visible;featurePane.hidden=true;delete featurePane.dataset.reel;
   part('small').textContent=part('span').textContent='';part('.veil').style.opacity='1';
 }
 function leaveShot(abandon=false){
   if(!cut)return;
   const rec=cut;cut=null;finishRender(rec);
   if(abandon)return;
   if(rec.complete){rec.complete();return}
   sound.stop();setMode(rec.prior);
   document.getElementById('stScene').scrollTop=rec.scroll;
   if(rec.focus?.isConnected&&rec.focus!==document.body)rec.focus.focus({preventScroll:true})
 }
 function paintShot(){
   const {id,time:t,total:d}=cut;
   const line=dialogue[id].find(q=>q[0]<=t&&t<q[1]);
   if(line!==cut.line){
     cut.line=line;part('small').textContent=line?.[2]||'';part('span').textContent=line?.[3]||''
   }
   const a=line?clamp(min(t-line[0],line[1]-t)/.13,0,1):0;
   part('.reelText').style.opacity=a;
   part('i b').style.transform='scaleX('+clamp(t/d,0,1)+')';
   const stamp=v=>'0:'+String(Math.floor(v)).padStart(2,'0');
   const label=stamp(t)+' / '+stamp(d)+(d%1?'.5':'');
   if(label!==cut.label)part('time').textContent=cut.label=label;
   part('.veil').style.opacity=1-clamp(min(t/.18,(d-t)/.24),0,1)
 }
 // Anything that would make the picture stand still during play is done
 // while the chapter card is being read, one piece per displayed frame:
 // the size of the picture, gun reports, and the buildings, murals and
 // paint this chapter's road will meet. Leaving the card early is fine.
 // What has not been reached is prepared on approach, as it always was.
 let courtReady=false,ahead=null,packed=false;
 function roadAhead(){
   let last=index;
   while(events[last+1]?.arc===chapter)last++;
   const out=[];
   for(let j=at;j<events[last].i;j++){
     const [a,b]=path[j],[x,z]=path[j+1],n=Math.ceil(hypot(x-a,z-b)/8);
     for(let k=0;k<n;k++)out.push({x:a+(x-a)*k/n,y:2,z:b+(z-b)*k/n})
   }
   return out
 }
 // Large painted surfaces take tens of milliseconds to reach the graphics
 // memory. Only those standing beside the road are worth it.
 function largePictures(road){
   const found=new Map(),spot=new T.Vector3();
   scene.traverse(o=>{
     if(!o.isMesh||!o.geometry)return;
     for(const m of Array.isArray(o.material)?o.material:[o.material]){
       const map=m?.map,image=map?.image;
       if(!image||found.has(map)||!(image.width*image.height>=1500000)||image.complete===false)continue;
       if(renderer.properties.get(map).__version===map.version)continue;
       if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
       const ball=o.geometry.boundingSphere;
       spot.copy(ball.center).applyMatrix4(o.matrixWorld);
       const reach=55+Math.min(60,ball.radius);
       if(road.some(q=>hypot(q.x-spot.x,q.z-spot.z)<reach))found.set(map,o)
     }
   });
   return found.keys()
 }
 function* readyChapter(){
   yield;
   // 海晏堂 with its fountain stairs is by far the most detailed view.
   engine.sizeView?.(chapter===14);yield;
   if(engine.quality!==0){engine.lensFX?.prepareNear?.();yield}
   // People and props of this chapter that are still out of sight.
   if(parallel){engine.lensFX?.prepare?.(layer);yield}
   if(!chapter&&parallel)while(!courtReady){courtReady=stagecraft.prepareCourt(renderer);yield}
   for(const report of sound.rehearse?.()||[])yield report;
   const road=roadAhead();
   for(const building of engine.palace.prepareRoad?.(road)||[]){
     engine.lensFX?.prepareObject?.(building);yield
   }
   // Walls that stop a shot or the camera are sorted into 16 m squares the
   // first time a line crosses them. Draw those lines along the road now.
   for(let j=0;j<road.length;j+=2){
     const q=road[j],to=road[min(road.length-1,j+3)],h=nav.floor(q.x,q.z)+1.6;
     nav.cameraReach({x:q.x,y:h,z:q.z},{x:to.x,y:h,z:to.z});
     if(j%4===2)yield
   }
   if(engine.quality!==0&&engine.rehearse){
     const walk=road.map((q,j)=>({...q,u:(road[j+2]||road.at(-1)).x,v:(road[j+2]||road.at(-1)).z+.001}));
     yield* engine.rehearse(walk.filter((q,j)=>j<12||j%2===0))
   }
   for(const map of largePictures(road)){renderer.initTexture(map);yield}
   engine.releaseCanvases?.(layer)
 }
 function prepareView(){
   if(mode==='brief'){
     if(!ahead)ahead=readyChapter();
     try{packed=ahead.next().done}
     catch(err){packed=true;console.error('章节预备中断',err.stack||err)}
     return
   }
   if(!courtReady&&parallel&&!chapter&&cut?.id==='prologue'&&cut.complete)
     courtReady=stagecraft.prepareCourt(renderer)
 }
 function shotTick(dt){
   const rec=cut;
   try{
     rec.time=min(rec.total,rec.time+dt);
     if(rec.act.tick(dt,rec.time)||rec.time>=rec.total-1e-7){leaveShot();return}
     paintShot()
   }catch(err){console.error('演出中断',rec.id,err.stack||err);leaveShot()}
 }
 function watchForFire(){
   if(!allowCut()){beginFire();return}
   runShot('watch',beginFire)
 }
 cancelShot.addEventListener('click',ev=>{ev.stopPropagation();leaveShot()});
 featurePane.addEventListener('keydown',ev=>{if(ev.key==='Tab'){ev.preventDefault();cancelShot.focus({preventScroll:true})}});
 document.addEventListener('visibilitychange',()=>{
  if(!cut||cut.id!=='counter'||!options.sound)return;
  if(document.hidden)cutAudio.pause();else cutAudio.play().catch(()=>{})
 });

 // Holding R commits only to the extra *work*. Starting the second
 // weapon is reversible, and no shot or powder is reserved in advance.
 // The same two chamber bits and one pouch are used by saves and drops.
 // Proximity only offers the stock and guard. A guard behind the
 // player entering reach cannot cancel a visible hip shot or a draw.
 // Actual blocks and blows still occupy the hands.
 function freeToLoad(hip=false){
    return mode==='play'&&!moment&&!cut&&!ford.active&&!ferry.active&&
       !workInHand()&&!pickup&&!bandage&&!bash&&!steed.motion&&!kneeling&&
       !supporting()&&!handsFull()&&!royal.faint&&!evade&&!leap.active&&!shield&&
       !veil.pose&&!saddleLine.active&&!gunRest.active&&!gunRest.preparing&&!gunRest.waiting&&
       (!melee||hip&&!held('Aim'))&&!parry
 }
 function canFillBoth(){
    return !otherLoaded()&&stock>=(clip[weapon]?1:2)&&freeToLoad()
 }
 function reloadPlan(){
    if(twoLoads?.phase==='spare'&&!freeToLoad())return '';
    if(twoLoads)return twoLoads.phase;
    return !reload&&!clip[weapon]&&canFillBoth()?'offer':''
 }
 function fillSpare(){
    const first=weapon;
    twoLoads=null;
    if(!clip[first]||!canFillBoth())return;
    switchGun(first==='rifle'?'pistol':'rifle');
    if(weapon===first)return;
    load();
    if(reload){
       // Finish the reach before opening the next paper cartridge.
       raiseLeft=raiseDuration=drawTime;
       twoLoads={first,phase:'spare'}
    }
 }
 function prepareBoth(dt){
    if(!twoLoads)return;
    if(twoLoads.phase==='spare'){
       if(!otherLoaded()||!reload)twoLoads=null;
       return
    }
    if(!canFillBoth()||twoLoads.first!==weapon||!reload&&!clip[weapon]){
       twoLoads=null;return
    }
    if(twoLoads.phase!=='hold')return;
    if(!held('KeyR')){
       if(clip[weapon]&&!captionTime)storyUI.toast(touch?'长按「装填」装另一把':'长按 R 装另一把');
       twoLoads=null;return
    }
    twoLoads.wait-=dt;
    if(twoLoads.wait>0)return;
    if(clip[weapon])fillSpare();
    else twoLoads.phase='both'
 }
 function load(){
    if(taken&&(royal.faint||supporting())||kneeling||handsFull())return;
    if(clip[weapon]||reload>0||pickup>0||bash>0||!stock)return;
    forgetSecond();
    if(parry>.15||held('Aim')&&melee){deferredLoad=true;return}
    deferredLoad=false;
    loadFrom=retained(weapon);
    loadTotal=duration();
    if(cuff()){
       packet().cuff=weapon;
       loadTotal=min(loadTotal,(weapon==='pistol'?2.08:pack.improved?2.24:2.46)*(options.difficulty===0?.84:1))
    }
    reload=loadTotal*(1-GardenMusket.takeup(loadFrom));
    raiseLeft=raiseDuration=loadFrom?(weapon==='pistol'?.15:.202):0;
    queued=-1;risingShot=false;loadUntil=0;loadCue=-1;
    sound.play('wrap',-.12);
    // Only when the hands actually begin a reload. A switch to the
    // second gun leaves the conversation in the courtyard intact.
    if(!loadFrom&&!loadHeard&&!chapter&&shotCount>0&&shotCount<=2&&!range.active&&!taken&&
       !captionTime&&options.inner&&!paddock.answered){
      const last=GardenMusket.stage(1,weapon,pack.improved);
      say('顺子|倒药。送弹。压实。'+last+'。',min(3.6,loadTotal/1.15),true);
      loadHeard=loadThought=true
    }
 }
 // Taking up the last bit of slack on the trigger stores one press,
 // never a target or a shot. It is valid only on the frame that seats
 // this cartridge. A change of intent must not set the gun off later.
 function mayFinish(){
    return options.difficulty!==2&&mode==='play'&&!moment&&!workInHand()&&
      !pickup&&!bandage&&!bash&&!melee&&!steed.motion&&!kneeling&&!supporting()&&
      !handsFull()&&!royal.faint&&!evade&&!leap.active&&!shield&&!veil.pose&&
      !gunRest.waiting&&!gunRest.preparing&&!ford.active&&!ferry.active&&
      !(range.active&&range.wait)&&elapsed>=gunTime
 }
 function steadyPress(){
    const q=finishingPress;
    return q&&q.weapon===weapon&&clock-q.at<=.21&&(!q.aim||held('Aim'))&&
       Math.hypot(norm(yaw-q.yaw),pitch-q.pitch)<.075
 }
 function advanceLoad(dt){
    // Only the pose changes during the short reach. Carry unused frame
    // time across the join, even if one slow frame spans the whole lift.
    if(raiseLeft){
       const reach=min(dt,raiseLeft);
       raiseLeft-=reach;dt-=reach;
       if(!dt)return
    }
    if(finishingPress&&(!steadyPress()||!mayFinish()))finishingPress=null;
    reload=GardenMusket.advance(reload,dt,p.speed<.08||crouch);
    if(!reload){
       finishPacket(weapon);
       hushLoad();spendRound();clip[weapon]=1;stored[weapon]=loadFrom=0;
       loadCue=-1;sound.play('ready');
       const plan=twoLoads;
       twoLoads=null;
       if(!finishingPress&&plan?.phase==='both'){fillSpare();return}
       if(!finishingPress&&plan?.phase==='spare'&&freeToLoad()){
          switchGun(plan.first);
          storyUI.toast('长短枪都装好了');
          return
       }
       if(finishingPress){
         finishingPress=null;
         // selectTarget, fire and muzzle obstruction still run this tick.
         if(!triggerBlocked()){queued=clock;readyPress=-1;onPress=null;risingShot=false}
       }
       return
    }
    const cue=GardenMusket.cue(progress());
    if(cue>=loadFrom&&cue>loadCue){
      loadCue=cue;
      sound.play('reload',0,{stage:cue,weapon,capped:weapon==='rifle'&&pack.improved,helper:aidedLoad()})
    }
 }
 // Digit 1 is already the long-gun hand. Use it to accept the first
 // musket explicitly. Once equipped, a loose pouch never changes weapons
 // or interrupts a reload. A question or an act of surrender takes priority.
 // Listening does not consume an explicit pickup. Keep the shared E
 // key on its current job, and leave auto-stocking for after the reply.
 function canGather(direct=false){
    return mode==='play'&&!ride&&(!arrived&&!interact||direct&&!workInHand())&&
      !range.active&&!cut&&!moment&&!ford.active&&
      !veil.pose&&!steed.motion&&!kneeling&&!leap.air&&!bandage&&!pickup&&!bash&&
      !supporting()&&!royal.faint&&!royal.question
 }
 // Walking up to a second musket with both chambers empty puts a
 // fresh ball in the long gun. Keep the empty pistol in the hand.
 // Only a new press can reach across for the other gun.
 function dryPistol(){
    return pack.improved&&!ride&&weapon==='pistol'&&!clip.pistol&&!reload&&!twoLoads&&
       !deferredLoad&&!secondPress&&!draw&&!held('KeyR')&&options.difficulty!==2&&
       (held('Aim')?options.followShot>0:options.followShot===3)&&freeToLoad(true)
 }
 function pocketShot(){
    if(!dryPistol()||!otherLoaded())return;
    loweredUntil=-1;
    // The pickup can happen behind the player while looking for a
    // target. Give the new round its own window. Never queue a shot.
    hipUntil=held('Aim')?-1:clock+hipSpan;
    secondGun=canFollow();secondLook=secondGun&&held('Aim')&&options.followShot>=2
 }
 function collect(drop,stow=false){
    if(!drop)return false;
    const first=!pack.improved,wasEmpty=!clip.rifle,before=stock;
    if(stow&&(first||!ride||pack.saddleGun))return false;
    // A rifle tied to the saddle takes the chamber share. Leave the
    // carried chamber and any partial load exactly where they were.
    const give=GardenMusket.salvage({improved:pack.improved,rifle:stow?0:clip.rifle,
      reserve:stock,reloading:!stow&&!!reload,difficulty:options.difficulty});
    if(!give.gain||!salvage.remove(drop))return false;
    GardenMercy.broughtAway(foes,drop,clock);
    if(guide.mark?.drop===drop.number)guide.cancel(p,step);
    stock=give.reserve;pack.salvaged+=give.gain;
    if(stow){
      pack.saddleGun=true;sound.play('clasp',-.08);
      storyUI.toast('鞍边挂好一枪　·　'+(storyUI.touching?'长枪空时点「抽枪」':'长枪空时按 4 抽枪'));
      return true
    }
    clip.rifle=give.rifle;
    if(clip.rifle){
      finishPacket('rifle');
      stored.rifle=0
    }
    if(first){
      interrupt();pack.improved=true;weapon='rifle';onPress=null;
      if(drop.id===0||drop.id===2||drop.id===4)pack.stockOwner=drop.id;
      settle=confirm=flash=loadUntil=0;gunTime=elapsed+drawTime;draw=drawTime;focusDraw();
      sound.play('ready');
      storyUI.toast('缴获线膛枪　·　已装好　·　备弹 +'+(stock-before))
    }else{
      const stocked=wasEmpty&&clip.rifle;
      if(stocked)pocketShot();
      sound.play(stocked?'ready':'wrap',-.1);
      storyUI.toast((stocked?'长枪已装好':'拾取弹包')+(stock>before?'　·　备弹 +'+(stock-before):''))
    }
    return true
 }
 function availableGun(){
    if(!canGather(true)||pack.improved)return null;
    return salvage.nearest(p,2.95,true)
 }
 // A flinch keeps the hand on the reins. Once the loop is in the
 // air it can still close, even while the horse tosses her head.
 function handFree(cast=false){
   return mode==='play'&&ride&&!arrived&&!range.active&&!cut&&!moment&&!ford.active&&
     !veil.pose&&!leap.active&&!steed.motion&&!evade&&!shield&&!pickup&&!kneeling&&
     !reload&&!bandage&&!interact&&!bash&&!handsFull()&&!royal.faint&&!royal.sliding&&
     (cast||!bond.buck)&&!bond.action&&!held('Aim')&&!held('Fire')&&ads<.25&&queued<clock
 }
 function saddleLoot(stow=false){
    if(saddleLine.active||keeper.work||!handFree()||royal.question||abs(p.speed)>4.85||
       (stow?(!pack.improved||pack.saddleGun):pack.improved&&stock>=24&&clip.rifle))return null;
    return salvage.nearest(p,3.16,true)
 }
 // Preserve the original U prompt for people, bridges and quests.
 // 3 is always a direct pickup on horseback. The touch action has
 // its own key so a stale tap can never answer a question.
 function useThird(){
   return keeper.key||mayDisarm()||canTakeSilk()||canMeet()||canAnswerWhistle()||
     crossingWatch.gate||crossingWatch.action||passage.visit?.available||canRest()
 }
 function snag(stow=false){
    const d=saddleLoot(stow);
    if(!d||!saddleLine.cast(d,p,stow))return false;
    takeReins();sound.play('rustle');return true
 }
 // There is one ready shot on the off side of the horse. A switch
 // never fires that shot. Normal reload and sidearm controls keep
 // their meaning even with a loaded spare.
 function bySling(trigger=false){
    return !!(pack.saddleGun&&!clip.rifle&&freeToLoad()&&!range.active&&!panShot.active&&
      // The sling moves with the rider through a startle. A shot must
      // not disable the very next control. On foot wait for stillness.
      (ride||steed.near(p)&&!bond.buck)&&!bond.action&&!royal.question&&!royal.sliding&&
      (trigger||!held('Fire'))&&!saddleLine.active&&!draw&&!secondPress&&!keeper.work)
 }
 // Both carried chambers always take priority. Reach for the saddle
 // only when astride. A passer-by on foot must explicitly take the gun.
 function slingFollow(){
    return ride&&pack.saddleGun&&!clip.rifle&&!clip.pistol&&bySling(true)
 }
 const slingTime=.446;
 function fromSling(trigger=false){
    if(!bySling(trigger))return false;
    interrupt('抽枪');
    if(weapon!=='rifle')switchGun('rifle',slingTime);
    else {draw=slingTime;gunTime=elapsed+draw;focusDraw();sound.play('ready')}
    delete pack.saddleGun;finishPacket('rifle');clip.rifle=1;stored.rifle=0;
    settle=confirm=flash=loadUntil=0;onPress=null;
    if(!trigger)storyUI.toast('抽出鞍边的线膛枪　·　已装好');
    return true
 }
 // A new trigger press is required, even at arm's length.
 function forgetSecond(){
    secondGun=secondLook=false;secondPress=null;loweredUntil=hipUntil=-1
 }
 function readyAgain(){
    return loweredUntil>=clock&&options.followShot>=2&&options.difficulty!==2&&
      !ride&&!range.active&&!clip[weapon]&&otherLoaded()&&freeToLoad()
 }
 function lowerSights(){
    const keep=secondLook&&secondGun&&!secondPress&&mayDrawSecond()&&otherLoaded()&&
       !ride&&!range.active&&freeToLoad();
    forgetSecond();
    if(keep)loweredUntil=clock+raiseSpan
 }
 function raiseAgain(){
    // Raising in time hands control to the ordinary held aim.
    hipUntil=-1;
    if(loweredUntil<0)return;
    const keep=readyAgain()&&canFollow();
    loweredUntil=-1;
    if(keep)secondGun=true
 }
 function canFollow(){
    if(secondPress?.urgent)return !reload&&freeToLoad()&&(!secondPress.aim||held('Aim'));
    if(!held('Aim')){
       return options.followShot===3&&options.difficulty!==2&&!ride&&!range.active&&!reload&&
         (secondPress?.hip||hipUntil>=clock&&otherLoaded())&&freeToLoad(true)
    }
    return options.followShot&&options.difficulty!==2&&mode==='play'&&
      !moment&&!workInHand()&&!pickup&&!bandage&&!bash&&!melee&&!steed.motion&&
      !kneeling&&!supporting()&&!handsFull()&&!royal.faint&&!evade&&!leap.active&&!shield&&
      !veil.pose&&!saddleLine.active&&!gunRest.active&&!gunRest.preparing&&!gunRest.waiting&&
      !ford.active&&!ferry.active&&!(range.active&&range.wait)&&!reload
 }
 // A player who turns towards a shot on a phone may need two swipes.
 // Let the first rammer beat end the reply, even if he spent part
 // of that time taking cover. Never remember a target or sight line.
 // Slowing time still uses the shorter instant of an incoming shot.
 const rammerBeat=3.75;
 function returningFire(e){
    if(e.warning>0)return e.clear;
    // His post marks him blind while he reloads behind timber. Our
    // view from a flank may still have a shot. traceSight has checked
    // the visible point. Test the two segments from our own hand too.
    if(!(e.reload>rammerBeat)||e.fired==null||!aimPoint||!e.unit.root.visible||
       e.masked>clock||e.tarry||e.doubt||e.yieldTime||
       e.truce?.accepted&&e.truce.shot===e.fired)return false;
    const src=wallEye.set(p.x,eye(),p.z),tip=shotOrigin(wallFrom);
    return !vfx.blocked(tip,aimPoint)&&shotReach(src,tip)>=src.distanceTo(tip)-.018&&clearShot(tip,aimPoint)
 }
 // Aimed, lowered, then a fresh trigger on the man returning fire.
 // Use only the current sight. A passer-by, a surrendered man or
 // timber under the dot must never turn an empty click into a shot.
 function atGunpoint(){
    const e=target;
    return !!(options.followShot===3&&options.difficulty!==2&&!ride&&!range.active&&
      !held('Aim')&&ads<.24&&!clip[weapon]&&otherLoaded()&&!draw&&!reload&&!twoLoads&&
      !deferredLoad&&!secondPress&&!held('KeyR')&&!boreObstructed&&e?.unit&&e.hp>0&&
      !e.disarmed&&e.departure==null&&!e.buddy&&!e.holdFire&&!e.stun&&e.dist<26&&
      e.alarm&&freeToLoad()&&returningFire(e))
 }
 function mayDrawSecond(){
    return !!(secondGun&&!clip[weapon]&&(otherLoaded()||slingFollow())&&canFollow())||atGunpoint()
 }
 function drawGrace(){
    if(!secondGun&&atGunpoint()){
       // The thin line follows his hands. It stops while he ducks away
       // from a shot, and goes away when the rammer reaches the ball.
       return target.warning>0?0:clamp((target.reload-rammerBeat)/rammerBeat,0,1)
    }
    if(hipUntil>clock&&mayDrawSecond())return (hipUntil-clock)/hipSpan;
    return readyAgain()?(loweredUntil-clock)/raiseSpan:0
 }
 function shortDraw(){
    return weapon==='rifle'&&otherLoaded()&&mayDrawSecond()?GardenMusket.reachForPistol(clock-firedAt):0
 }
 function changedSight(){
    return secondPress&&Math.hypot(norm(yaw-secondPress.yaw),pitch-secondPress.pitch)>.093
 }
 // A round that arrives after a steady trigger takes health now.
 // Let the camera react just after release, as for a ready musket.
 // Only a still sight can defer this kick. No man or range is stored.
 function drawingSteady(){
    const r=secondPress;
    return r?.steady&&r.damage===damage&&r.pitch===pitch&&r.yaw===yaw&&
      ads>.814&&abs(p.speed)<.58&&!ride&&clock<=r.until&&clip[weapon]&&canFollow()
 }
 function followThrough(){
    if(secondGun&&!mayDrawSecond()){
       secondGun=secondLook=false;hipUntil=-1
    }
    if(loweredUntil>=0&&!readyAgain())loweredUntil=-1;
    if(!secondPress)return;
    if(!canFollow()||changedSight()||clock>secondPress.until||!clip[weapon]){
       forgetSecond();return
    }
    if(elapsed<gunTime)return;
    // Sample this frame's actual sight and cover. Neither the first
    // victim nor the point clicked before the draw travels with the gun.
    secondPress=null;
    if(!triggerBlocked()){queued=clock;readyPress=-1;onPress=null;risingShot=false}
 }
 function switchGun(which,duration=drawTime){
    if(weapon===which||pickup>0||handsFull())return;
    if(loadStop==='换回')loadUntil=0;
    interrupt(twoLoads?.phase==='spare'&&twoLoads.first===which?'换回':'换枪');
    weapon=which;onPress=null;flash=0;
    gunTime=elapsed+duration;draw=duration;focusDraw();sound.play('ready');
    settle=confirm=0;
    if(ride&&!replay&&slot&&retryStats&&slot.index===index&&slot.leg===leg&&slot.ride&&!slot.completed){
      retryStats.weapon=slot.weapon=weapon;writeSlot()
    }
 }
 function returnRoad(){
    if(mode!=='play'||pickup>0||arrived||range.active||ford.active||ferry.active)return;
    if(ramble.active){
      if(guide.mark){
        guide.cancel(p,step);chartPreview=null;task.detouring=false;
        takeReins();roadWind.hide();storyUI.toast('标记已撤下')
      }else if(ferry.ashore)seekBoat();
      else storyUI.toast(storyUI.touching?'打开舆图，点一处想去的地方':'M 打开舆图，点一处想去的地方');
      return
    }
    if(ferry.ashore){seekBoat();return}
    leap.reset();
    const a=pack.north&&task.id===12?bankStart(pack):path[at],b=path[step];p.x=a[0];p.z=a[1];p.y=nav.floor(p.x,p.z);yaw=p.dir=bearing(b[0]-a[0],b[1]-a[1]);
    guide.reset();takeReins();pitch=.105;p.speed=0;navBlock=0;storyUI.toast('已回到上一个路标');camera(0,true)
 }
 function leaveRest(){
    stockRequest=-1;gunRest.lower();
    if(risingShot){risingShot=false;queued=-1;onPress=null}
 }
 function lift(code){
    if(code==='KeyJ'&&skipping?.winding){
       if(canSkip())skipping.release(p,yaw,pitch,eye(),ferry.berth);
       else skipping.cancel()
    }
    if(code==='KeyR'&&twoLoads?.phase==='hold')twoLoads=null;
    if(code==='Aim'){keySight.drop();lowerSights();warningTo=watchedCover=occlusionNote=null}
    if(code==='Aim'&&finishingPress?.aim)finishingPress=null;
    if(code==='Aim'||code==='KeyF'&&gunRest.standing)leaveRest();
    if(code==='KeyK')roadWind.release();
    if(code==='KeyH')veil.stop();
    if(code==='KeyY')justTended=false;
    if(code==='KeyQ')takeReins();
    pressed.delete(code)
 }
 const behind=makeGardenGlance();
 const forwardInput=()=>+(held('KeyW')||held('ArrowUp'))-+(held('KeyS')||held('ArrowDown'));
 const sideInput=()=>guarding()?0:+held('KeyD')-+held('KeyA');
 function canLookBack(){
   return mode==='play'&&!ferry.active&&!ford.active&&!steed.motion&&!range.active&&!panShot.active&&
     !moment&&!cut&&!arrived&&!kneeling&&!pickup&&!bandage&&!leap.active&&!evade&&!bash&&!veil.pose&&
     !saddleLine.active&&!skipping?.winding&&!guarding()&&!ready&&!handsFull()&&!lookAcross&&
     !held('Aim')&&!held('Fire')&&ads<.28&&!held('ArrowLeft')&&!held('ArrowRight')&&
     !finishingPress&&!secondPress
 }
 function overShoulder(){
   if(!canLookBack()||!behind.turn(clock,yaw,pitch,forwardInput(),sideInput(),ride))return;
   support.manual();roadWind.cancel();takeReins();manualPan=1.06;settle=0;
   if(task.watch?.reach)task.watch.framed=true
 }
 function glanceFrame(dt){
   if(!behind.turning)return;
   if(!canLookBack()){behind.cancel();return}
   [yaw,pitch]=behind.tick(dt);
   manualPan=1.06
 }
 function resetInput(){
    behind.clear();
    reachPress=offeredRifle=null;
    restMouse();liftedOutside=false;returningMouse=true;
    warningTo=watchedCover=occlusionNote=null;
    skipping?.cancel();
    if(!reload||twoLoads?.phase!=='spare')twoLoads=null;
    forgetSecond();breathZoom=0;
    finishingPress=null;wrapAfter=-1;
    leaveRest();gunRest.reset();
    roadWind.hide();switches.clear();pressed.clear();keySight.clear();lastTurn=turnHeld=0
 }
 function sightReady(){
    return mode==='play'&&held('Aim')&&!moment&&!cut&&!ferry.active&&!ford.active&&
       !steed.motion&&!pickup&&!panShot.active&&!kneeling&&!(arrived&&task.facingLake!=null)
 }
 function press(code,down,device){
    const key=code==='KeyI'||code==='KeyO';
    if(key)code=code==='KeyI'?'Aim':'Fire';
    if((code==='Aim'||code==='Fire')&&(mode==='play'||!down)){
       if(!keySight.button(code,down,key))return
    }else if(code.startsWith('Arrow')&&keySight.steer(code,down,
       !held(code)&&!switches.has(code)&&sightReady(),look))return;
    if(reachPress){
       if(code==='KeyE'){
          const {gun,start}=reachPress;reachPress=null;
          if(!down&&device==='key'&&clock-start<pickWindow&&sameRifle(gun)){
             collect(gun);return
          }
       }else if(down&&!['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(code))reachPress=null
    }
    if(!down){
       if(device==='cancel'){
          switches.drop(code);
          if(code==='KeyJ')skipping?.cancel();
          if(code==='KeyR'&&twoLoads?.phase!=='spare')twoLoads=null;
          if(code==='Fire'||code==='Aim'){finishingPress=null;forgetSecond()}
       }
       if(!switches.has(code))lift(code);
       return
    }
    if(cut){if(code==='Escape'||code==='Enter'||code==='Space')leaveShot();return}
    if(mode==='tour'){walk.key(code);return}
    if(mode==='coda'){
      if(code==='Escape'||code==='Enter')closeCoda();
      else if(code==='Space')coda?.toggleReading();
      return
    }
    if(code==='Escape'||code==='KeyM'){
      if(storyUI.closeAtlas())return;
      if(mode==='pause')resume();else if(mode==='play')pause();else if(mode!=='intro')quit();return;
    }
    if(code==='Enter'&&mode==='score'){practise();return}
    if(code==='Enter'&&mode!=='play'){if(mode==='pause')resume();else if(mode==='intro')follow();else if(mode==='lost')retry();else if(mode==='won')quit();else onward();return}
    if(mode!=='play')return;
    if(arrived&&task.facingLake!=null)return;
    if(switches.has(code)){switches.drop(code);return}
    if(held(code)||steed.motion)return;
    if(code==='Digit5'){leaveHere();return}
    if(code==='KeyP'){overShoulder();return}
    if(behind.turning&&['Aim','Fire','KeyK','KeyB','KeyV','KeyC','KeyX','Space','KeyH','KeyE'].includes(code))behind.cancel();
    if(skipping?.winding&&!['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyC','ControlLeft','ControlRight'].includes(code))
       skipping.cancel();
    if(panShot.active){if(code==='Space'||code==='Enter')panShot.skip();return}
    if(ferry.active){
      if(options.toggle&&code==='KeyQ')switches.down(code,null,false,false,false);
      pressed.add(code);
      if(code==='KeyU'||code==='KeyE'||code==='KeyX'||code==='KeyF'||code==='KeyV'||code==='KeyY'){
        switches.drop('KeyQ');
        const hint=ferry.press(code,clock);
        if(hint)storyUI.toast(hint)
      }
      return
    }
    if(!moment&&!ford.active&&handsFull()&&['Fire','Aim','KeyF','KeyR','KeyB','KeyJ','KeyG'].includes(code)){
       storyUI.toast('手正护着他，腾不开');return
    }
    // A button labelled 包扎 always means exactly that, even while
    // the physical E can be tapped for the weapon or held for cloth.
    if(code==='KeyE'&&waterClock.inside&&!moment&&!cut&&askTian())return;
    if(code==='KeyE'&&device==='key'&&sameRifle(offeredRifle)){
       tapped=-1;
       if(canBind())reachPress={gun:offeredRifle,start:clock,still:0};
       else collect(offeredRifle);
       return
    }
    if(options.toggle){
      const immediate=!moment&&!ford.active&&(
         code==='KeyE'&&!kneeling&&!carrying()&&!canBind()&&!careHint&&(!ready||['tap','listen','look'].includes(handling()))||
         code==='KeyU'&&(!passage.visit?.available&&!crossingWatch.action||crossingWatch.action==='回号')||code==='KeyY'&&(!taken||ride)||code==='KeyL'&&!taken||
         code==='KeyH'&&(ride||arrived||pickup||leap.air));
      switches.down(code,moment?.state,veil.pose==='bow',device==='stick',immediate)
    }
    pressed.add(code);
    if(key&&code==='Aim')keySight.raise();
    if(code==='KeyK'){
      if(wandering()){storyUI.toast(storyUI.touching?'点舆图，先选个去处':'先按 M 在舆图上选个去处');return}
      if(canReadRoad())roadWind.press(clock,p,yaw,guide.waiting?null:guide.target(step));
      return
    }
    if(moment){moment.press(code);return}
    if((finishingPress||secondGun||secondPress||loweredUntil>=0)&&['KeyE','KeyU','KeyC','ControlLeft','ControlRight','KeyV','KeyT','KeyG',
         'Space','KeyZ','KeyX','KeyH','KeyL','KeyY','KeyB','KeyQ','KeyR','SwapGun','Digit1','Digit2'].includes(code)){
       finishingPress=null;forgetSecond()
    }
    if(code==='Digit4'){
       if(!saddleLine.active&&(fromSling()||ride&&snag(true)))switches.drop(code);
       return
    }
    if(saddleLine.active&&(code==='KeyU'||code==='Digit3'))return;
    if(saddleLine.active&&['Fire','Aim','SwapGun','Digit1','Digit2','KeyX','KeyL','KeyR','KeyJ','KeyG','KeyH','KeyC','Space','KeyB','KeyY','KeyQ','KeyE'].includes(code))saddleLine.cancel();
    if(code==='KeyL'&&backFromTea()){goOutside('backtrail');return}
    if(code==='KeyL'&&askHeng())return;
    if(code==='KeyL'&&handsFull())takeHold();
    // A quick tap can start and end between two frames. The traveller
    // only answers a new signal given while his hand is up.
    if(code==='KeyU'&&passage.visit?.helper&&passage.visit.available&&!arrived&&!mayDisarm()){
       passage.visit.requested=true;switches.drop(code);return
    }
    if(code==='KeyU'&&mayDisarm()){
       warningTo=null;switches.drop(code);disarm(manUnderSight());return
    }
    if(code==='KeyU'&&mayCallEarly()){
       switches.drop(code);
       const man=manUnderSight();
       if(!warningTo)warningTo={man,shot:man.fired,until:clock+.764};
       return
    }
    if(code==='KeyU'&&(keeper.work||keeper.help())){
       switches.drop(code);takeReins();return
    }
    if(code==='KeyU'&&(openLeaf()||answerGuard()))return;
    if((code==='KeyU'||code==='KeyY')&&holdThread(code))return;
    if(code==='KeyY'&&ringGate())return;
    if((code==='KeyU'||code==='KeyY')&&rememberPool(code))return;
    if(code==='KeyU'&&askBoatman())return;
    if(code==='KeyU'&&(askKeeper()||takeWork()||takeParcel()||passShoe()||taste()||lendShade()||takePit()||sailOut()))return;
    if(code==='KeyX'&&ferry.ashore){seekBoat();return}
    if(code==='KeyU'&&canTakeSilk()){
       takeReins();switches.drop(code);
       if(theatre.take()){
         sound.play('rustle');storyUI.toast(ride?'花别在枣红耳边了':'给枣红的绒花　·　下次见它，别在耳边')
       }
       return
    }
    if(code==='KeyU'&&canMeet()||code==='KeyY'&&canMeet(true)){
       if(held('Aim')||held('Fire')){storyUI.toast('先把枪放下');return}
       takeReins();switches.drop(code);
       const source=west.bell;
       if(west.act(p,yaw,clock,say,code==='KeyY')&&code==='KeyY')callOut('china',source);
       return
    }
    if(code==='KeyY'&&takeBank())return;
    if(code==='KeyY'&&mayWhistle()&&willow.call(p,clock)){
       switches.drop(code);return
    }
    if(code==='KeyU'&&crossingWatch.gate){
       takeReins();
       if(!leap.active&&!held('Aim')&&!held('Fire')&&!reload)respondToWatch(crossingWatch.answer(say));
       return
    }
    if(code==='KeyU'&&dressingCue&&passRoll())return;
    if(code==='KeyU'&&canCallGuard()){callGuard();return}
    if(code==='KeyU'&&(signalWest()||showSign()))return;
    if(code==='KeyU'&&task.askAtRifle&&askBesideRifle(availableGun())){
       switches.drop(code);takeReins();
       task.askAtRifle=false;task.keptRifle=task.wrappedAt=null;
       tapped=clock+.22;task.releaseSupport=false;return
    }
    if(code==='KeyU'&&canRest()){stopByWater();return}
    if(code==='KeyU'&&canAnswerWhistle()){answerWhistle();return}
    if(ride&&(code==='Digit3'||code==='KeyU'&&!useThird())&&snag()){
      switches.drop(code);return
    }
    if(kneeling&&code!=='KeyV'){
      if(taken&&code==='KeyX'){task.together=false;royal.seat(0,false);pillion.reset();kneeling=false;storyUI.toast('先扶他走')}
      return
    }
    if((code==='Digit1'||code==='Digit2')&&reply(royal.question,code==='Digit1'?1:2))return;
    if(code==='KeyQ'){
       if(wandering()){takeReins();storyUI.toast(storyUI.touching?'舆图选好路，再点松缰':'先按 M 选路，再按 Q 松缰');return}
       if(!ford.active){
         const info=roadState();
         if(GardenRoad.allowed(info)){looseRein=true;reinPause=0}
         else{takeReins();storyUI.toast(GardenRoad.reason(info))}
       }
    }else if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Fire','Aim','KeyZ','KeyB','KeyF','KeyE'].includes(code))takeReins();
    if(taken&&(royal.faint||supporting())&&['KeyB','Fire','KeyR','Space'].includes(code))return;
    if(ford.active){
      if(code==='Fire'&&crossingWatch.waiting){
        if(clip[weapon])ford.raise(weapon);
        else storyUI.toast('枪里没药了　·　松桨滑过去')
      }
      return
    }
    // A touch on the holster has no numeric meaning. In particular it
    // must never select a reply, spend silver, or pick up a different gun.
    if(code==='SwapGun'){
      if(!veil.pose&&!handsFull())switchGun(weapon==='rifle'?'pistol':'rifle');
      return
    }
    if(range.active&&!['Digit1','Digit2','KeyR','KeyC','ControlLeft','ControlRight','Fire','Aim','KeyF'].includes(code))return;
    if(code==='KeyE'&&canSeekHorse()&&steed.tied(p)){freeEarly();return}
    if(code==='KeyE'&&paddock.near&&canAnswerWhistle()){switches.drop('KeyE');loosePin(false);return}
    if(code==='KeyE'){tapped=clock+.22;task.releaseSupport=false}
    if(code==='KeyJ'&&littlePage.act(pageInHand()))return;
    if(code==='KeyJ'&&maySignalStone()){
      task.stone.toss=clock;throwAt=clock+5;return
    }
    if(code==='KeyJ'&&!arrived&&!pickup&&!veil.pose&&clock>=throwAt){
      if(canSkip()){
        if(!skipping.flying){
          interrupt('腾手');shoreBeat.clear();skipping.start()
        }
        return
      }
      const mark=chipLamp&&findChinaLamp();
      interrupt('腾手');shoreBeat.clear();
      if(mark)shard.lob(p,yaw,eye(),stonePane,shotReach,meetPane);
      else{
        const q=task.fallenLight;
        if(q?.side&&p.z>=1182&&p.z<1202&&abs(p.x-669)<9&&(q.pitch==null||q.landed)){
           q.pitch=clock;q.landed=null
        }
        shard.cast(p,yaw,eye())
      }
      throwAt=clock+5;return
    }
    if(code==='KeyN'&&!arrived&&steed.stationed&&!horseHears()){
       if(!threat&&!melee&&!veil.pose)
         storyUI.toast(storyUI.touching?'马太远　·　点「唤马」叫它过来':'马太远　·　按 X 叫它过来');
       return
    }
    if(code==='KeyN'&&!arrived&&horseHears()&&clock>=neighAt){
       if(veil.pose==='fallen'&&quietStones())underHoof=clock;
       neigh();return
    }
    if(code==='KeyH'&&!ride&&!arrived&&!pickup&&!leap.air){
      const ask=task.watch?.parley&&!cleared;
      if(!ask&&veil.wind>0&&canDive()){
         storyUI.toast('再喘口气　·　'+Math.ceil(veil.wind)+' 秒');return
      }
      interrupt('收枪');takeReins();crouch=true;
      if(!veil.start(ask?'bow':GardenVigil.conceal({ride,water:canDive(),fallen:byBody()})))storyUI.toast('缓口气，再下水');
      else if(veil.pose==='fallen'){
        underHoof=null;
        const nearMen=quietStones();
        resting=shelter.lie(p,taken?armSide:0,steed.away?null:steed.horse,nearMen?foes:null);
        if(nearMen){
           GardenInspection.begin(foes,p,clock);
           return
        }
        const stroll=ramble.active&&!ramble.trial;
        const watcher=stroll&&GardenVigil.witness(foes,p,clock);
        for(const e of foes){
          if(stroll?e!==watcher:!e.hp||e.dist>=12||e.alarm)continue;
          e.search=[p.x,p.z];e.searchTime=clock+6.5;e.inspectBody=true
        }
      }
      return
    }
    if(veil.pose==='bow'&&['ControlLeft','ControlRight','KeyC'].includes(code))return;
    if(veil.pose==='bow'&&['Digit1','Digit2','Digit3'].includes(code)){
      if(!veil.answer){
        const choice=+code.slice(-1);
        if(task.watch?.parley&&!cleared){
          const g=task.watch,answer=g.offer(choice,pack,horseHears());
          if(g.choice){
            veil.respond(g.reply);sound.play('step');
            if(task.id===60&&g.choice===2)neigh()
          }
          else if(answer)storyUI.toast(answer);
          return
        }
        if(choice===1&&pack.silver<1){storyUI.toast('囊里已空');return}
        if(choice===1)pack.silver--;
        veil.respond(['','银钱落地，等他低头再走','他顺着手指望去','顺子张嘴，没出声'][choice]);
        for(const e of foes)if(e.hp&&e.dist<14){
          listen(e,'china',{x:p.x+sin(yaw)*9,z:p.z-cos(yaw)*9});e.stun=max(e.stun,[0,5,2,1.2][choice])
        }
      }
      return
    }
    // Firing is a deliberate interruption. Accept this very click even
    // when it starts and ends before the next animation frame.
    if(bandage&&(code==='Fire'||code==='Aim')){
      bandage=0;switches.drop('KeyE');pressed.delete('KeyE')
    }
    if(code==='Digit1'&&collect(availableGun()))return;
    if(code==='Digit1'&&canGather()&&!pack.improved&&chapter>=12&&near&&!activeCombat&&!ready&&task.obj!=='royal'){
      pack.improved=true;interrupt('换枪');stored.rifle=0;storyUI.toast('换下鸟枪　·　缴来的线膛枪装火帽');weapon='rifle';return
    }
    if(code==='Fire'){
      if(secondPress)return;
      if(twoLoads?.phase==='hold')twoLoads=null;
      if(twoLoads?.phase==='spare'&&otherLoaded()&&freeToLoad()){
         // Commit to one trigger, not a person. Looking away, giving up
         // the aim or entering a conversation will still lower this gun.
         switchGun(twoLoads.first);
         secondPress={urgent:true,aim:held('Aim'),yaw,pitch,until:clock+drawTime+.095};
         return
      }
      if(mayDrawSecond()){
        if(!otherLoaded()){
           // The fresh down event, never a held button, commits the
           // draw. A cancelled shot leaves the round in the new rifle.
           if(slingFollow()&&fromSling(true)){
              secondPress={yaw,pitch,sling:true,damage,until:clock+slingTime+.095}
           }
           return
        }
        const hip=!held('Aim'),ready=shortDraw(),duration=drawTime-.113*ready;
        // He already has a hand on the pistol. A quick second tap on
        // a clear coat buys one short beat, not an aim lock. Only a
        // boolean crosses the draw. A fresh ray must still find a body.
        const beltBeat=!!(hip&&ready>.98&&options.slowAim===1&&options.difficulty!==2&&
          !ride&&!range.active&&ads<.24&&p.speed<.58&&!boreObstructed&&!gunRest.waiting&&
          target?.unit&&target.hp>0&&!target.disarmed&&target.departure==null&&target.dist<26);
        // Hold the direction under the visible dot, even on empty ground.
        // A change of lens or the next idle breath must not acquire a man.
        const steady=!ride&&ads>.814&&abs(p.speed)<.58&&
          (options.steadyAim===1||GardenMusket.slowAim(options.steadyAim,options.difficulty,storyUI.touching,aimed));
        const ray=fps&&steady?pt(frontSight.x,.1+frontSight.y,.5).unproject(cam).sub(cam.position).normalize():null;
        switchGun(weapon==='rifle'?'pistol':'rifle',duration);
        secondPress={yaw,pitch,ray,damage,hip,steady,beltBeat,kick:false,until:clock+duration+.095};
        return
      }
      if(!reload&&clip[weapon]&&!workInHand()&&!bandage&&!pickup&&!bash&&shield<=0){
        // Remember the rendered frame. A quick click can start AND finish
        // between two paints, including while the target takes its next step.
        // A quick second press during the rise belongs to this peek.
        // Letting go, moving or lowering the gun cancels that press.
        // A press in the first frames of a draw belongs to the new gun.
        // Keep one trigger, never a target. Recheck the sight and any
        // intervening timber once the weapon is actually in position.
        risingShot=held('Aim')&&gunRest.preparing;
        queued=clock+(risingShot?.39:max(.18,draw+.095));
        readyPress=!risingShot&&!triggerBlocked()?clock:-1;
        onPress=target&&aimPoint&&elapsed>=gunTime?
          {subject:target,point:aimPoint.clone(),time:clock,ratio:aimRatio,assisted:!!lock}:null
      }else if(reload>0&&reload<=.15&&!raiseLeft&&stock>0&&!clip[weapon]&&mayFinish()){
        finishingPress={weapon,at:clock,yaw,pitch,aim:held('Aim')}
      }else if(!reload&&!clip[weapon]&&!workInHand()&&!pickup&&!bandage&&!bash&&shield<=0){
        sound.play('empty');
        if(stock)load();
        else storyUI.toast(otherLoaded()?swapHint():'药子用尽　·　用枪托或找掩护')
      }
    }
    if(code==='KeyR'){
      if(reload){
         if(twoLoads?.phase==='spare'&&otherLoaded()&&freeToLoad()){
            switchGun(twoLoads.first);
            storyUI.toast('先用装好的那把');
            return
         }
         interrupt('收手');
         // The weapon row already shows the next grip. Leave the
         // shooting lane clear for a warning, a hand or a dropped gun.
         if(!nextGrip()&&!cuff())
           storyUI.toast(touch?'药子没丢　·　再点装填':'药子没丢　·　按 R 重新装填')
      }
      else if(!bandage){
        if(!clip[weapon])load();
        if((reload||clip[weapon])&&canFillBoth())
           twoLoads={first:weapon,phase:'hold',wait:.39}
      }
    }
    if(code==='KeyG'&&!arrived){
       if(!pack.smokeWait&&vfx?.deploy(p,yaw)){
         pack.smokeWait=level().veil;pursuit=max(0,pursuit-level().escape);
         if(!task.rush)storyUI.toast(smokeCare()||bandage?'烟药落在身前':'烟药落在身前　·　趁烟换位置')
       }
       else storyUI.toast('再等 '+Math.ceil(pack.smokeWait)+' 秒能放烟')
    }
    if(code==='KeyT')returnRoad();
    if(code==='Digit1')switchGun('rifle');
    if(code==='Digit2'&&canTakeSidearm()){takeSidearm();return}
    if(code==='Digit2')switchGun('pistol');
    if(code==='KeyX'&&!pickup){
       if(arrived&&task.id===4)nextTask();
       if(!arrived||canMarkHorse())horseKey();
       return
    }
    if(code==='KeyV'){
       const stone=beforeViewChange();
       fps=!fps;try{localStorage.setItem(prefs,fps?'first':'third')}catch{}
       camera(0,true);
       if(stone)keepSightOn(stone)
    }
    if((code==='ControlLeft'||code==='ControlRight'||code==='KeyC')&&!leap.air){
      if(ride){
        if(shieldRest<=0&&!pickup&&!arrived){shield=1.65;shieldRest=4.6;sound.play('dodge')}
      }else if(!crouch&&gunRest.standing){
        leaveRest();gunRest.reset();crouch=true
      }else if(gunRest.active||gunRest.preparing||gunRest.moving){
        leaveRest();switches.drop('Aim');pressed.delete('Aim')
      }else crouch=!crouch
    }
    // A new press asks for one lift. A player may press both keys
    // together before there is a sight picture. Don't repeat a cancelled
    // lift on the far side of a step or at the next wall.
    if((code==='KeyF'||code==='Aim')&&held('Aim')&&held('KeyF')&&!crouch&&!ride&&
       !melee&&!reload&&!bash&&!range.active&&weapon==='rifle'&&p.speed<=.68){
       stockRequest=clock+.44;
       if(canSetStock()){gunRest.ask(p,yaw,true);stockRequest=-1}
    }
    if(code==='Aim'){
      raiseAgain();perfect=.52;
      if(crouch&&!ride&&!reload&&!bash&&!melee&&!range.active)gunRest.ask(p,yaw)
    }
    if(code==='Space'&&!hurtBadly()&&!pickup&&!arrived&&!evade&&!interact){
       if(leap.takeoff(p,ride)){crouch=false;navBlock=0;ready=near=false}
    }
    if(code==='KeyZ'&&!hurtBadly()&&!dodge&&!pickup&&!leap.air){
       rollDir=yaw+(held('KeyA')?-PI/2:held('KeyD')?PI/2:forwardInput()>0?0:PI);
       if(firstFile())dodgeLine();
       evade=.35;dodge=2.55;sound.play('dodge')
    }
    if(code==='KeyB'&&ride){
      const pin=saddleToggle();
      if(pin&&saddleLine.catchPin(pin,p)){takeReins();sound.play('rustle');return}
    }
    if(code==='KeyB'&&!bash&&!pickup&&!arrived){
      // Reserve the counter on the press. Contact comes a fifth of a
      // second later and still needs a real target within arm's reach.
      answerBlow=canAnswerBlow()?checkedBlow:null;
      cordBlow=answerBlow||threat?null:looseToggle();
      retaliate=0;interrupt('挥枪');bash=.001;gunTime=elapsed+.58;sound.play('swing')
    }
 }
 // Turn in place even when a site cannot capture the pointer. A short
 // press is suitable for aiming. Holding an arrow reaches full speed.
 let turnHeld=0,lastTurn=0,edgeHint=-46;
 function turnKeys(dt){
    if(mouseTip&&(!canRestMouse()||mouseTip===1&&clock>tipTo))restMouse();
    keySight.tick(dt,sightReady(),look);
    const side=Number(held('ArrowRight'))-Number(held('ArrowLeft'));
    if(!side||ford.active||steed.motion||pickup||arrived&&task.facingLake!=null||kneeling){
       turnHeld=lastTurn=0;return
    }
    if(side!==lastTurn){turnHeld=0;lastTurn=side}
    turnHeld+=dt;
    const fast=clamp((turnHeld-.10)/.31,0,1);
    const pace=.75+2.73*fast*fast*(3-2*fast);
    const factor=[.76,1,1.22][options.sensitivity]*(1-ads*(fps&&weapon==='rifle'?.79:.68))*(aimed?.62:1);
    support.manual();yaw+=side*dt*pace*factor;manualPan=1.06;settle=0;
    roadWind.cancel();if(task.watch?.reach)task.watch.framed=true
 }
 function look(dx,dy,source){
    if(source==='touch')touch=true;
    if(mode==='play'&&moment){moment.look(dx,dy);return}
    if(mode==='play'&&ferry.active){ferry.glance(dx,dy);return}
    if(mode!=='play'||pickup>0||ford.active||steed.motion||panShot.active||arrived&&task.facingLake!=null)return;
    const scale=[.68,1,1.38][options.sensitivity]*(1-ads*(fps&&weapon==='rifle'?.63:.49))*(aimed?.72:1);
    if(abs(dx)+abs(dy)>.45){
      behind.cancel();support.manual();if(teaLook?.shade)teaLook=null
    }
    // Use the source of this movement. On a convertible, the first
    // mouse movement often comes before the first button changes the HUD.
    const swipe=source==='touch'||source==null&&touch;
    yaw+=scale*clamp(dx,-180,180)*(swipe?.004:.00255);
    pitch=clamp(pitch+scale*clamp(dy,-160,160)*(swipe?.003:.00226),-1.18,1.28);
    if(Math.abs(dx)+Math.abs(dy)>2){
      settle=0;roadWind.cancel();
      if(task.watch?.reach)task.watch.framed=true
    }
    if(finishingPress&&!steadyPress())finishingPress=null;
    if(changedSight())forgetSecond();
    manualPan=1.06
 }
 window.rideInput=ev=>{
    if((ev.code==='AltLeft'||ev.code==='AltRight')&&
        (ev.type==='keyup'?ev.code===mouseRest:canRestMouse()&&!ev.metaKey&&!ev.ctrlKey&&
        (!ev.shiftKey||held('ShiftLeft')||held('ShiftRight')))){
       if(ev.type==='keyup')restMouse();
       else if(!ev.repeat&&!mouseRest)restMouse(ev.code);
       ev.preventDefault();ev.stopImmediatePropagation();return
    }
    if(mouseRest&&ev.type==='keyup'&&held(ev.code)){
       press(ev.code,false,'key');return
    }
    if(mode==='intro'&&ev.target.closest?.('#stForay')&&
       ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(ev.code))return;
    if(ev.target.closest?.('#stGallery')&&['ArrowLeft','ArrowRight'].includes(ev.code))return;
    if(mode==='pause'&&ev.target.closest?.('#stPlaceBook'))return;
    if(mode==='pause'&&ev.target.id==='stChart'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Space'].includes(ev.code))return;
    if(ev.ctrlKey&&ev.code==='KeyP')return;
    if(ev.metaKey||ev.altKey||ev.code==='Tab'||ev.ctrlKey&&['KeyR','KeyL','KeyW','KeyT','KeyP'].includes(ev.code)&&mode!=='play')return;
    if((mode!=='play'||ev.target.closest?.('#stWhisper button'))&&ev.target.closest?.('button')&&['Space','Enter'].includes(ev.code))return;
    ev.preventDefault();ev.stopImmediatePropagation();if(ev.type==='keyup'||!ev.repeat)press(ev.code,ev.type==='keydown','key')
 };
 const mouseCode=b=>b===2?'Aim':b===1?'KeyB':'Fire';
 const control=e=>storyUI.isControl(e);
 window.addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch'){useTouch(true);return}
   if(e.pointerType==='pen'&&mode==='play'&&!control(e)){press(mouseCode(e.button),true);e.preventDefault()}
 },true);
 window.addEventListener('pointerup',e=>{if(e.pointerType==='pen')press(mouseCode(e.button),false)},true);
 // Pointer events report the first and last button only. Mouse events preserve simultaneous ADS and fire.
 window.addEventListener('mousedown',e=>{
    if(e.sourceCapabilities?.firesTouchEvents||e.button>2)return;
    storyUI.setTouch(false);
    if(mode!=='play'||control(e))return;
    if(mouseRest){e.preventDefault();e.stopImmediatePropagation();return}
    e.preventDefault();e.stopImmediatePropagation();touch=false;returningMouse=false;grab();press(mouseCode(e.button),true)
 },true);
 window.addEventListener('mouseup',e=>{
    if(mode!=='play'||e.sourceCapabilities?.firesTouchEvents||e.button>2)return;
    press(mouseCode(e.button),false);if(!control(e))e.stopImmediatePropagation()
 },true);
 window.addEventListener('pointercancel',e=>{
    if(e.pointerType!=='touch')for(const c of ['Fire','Aim','KeyB'])press(c,false,'cancel')
 },true);
 // Without pointer lock, the first canvas packet can include the
 // distance from the menu button (or another window). A drag, a small
 // first adjustment and all relative input must still work immediately.
 window.addEventListener('pointerout',e=>{
    if(e.relatedTarget||e.pointerType!=='mouse')return;
    returningMouse=true;
    if(mouseRest)liftedOutside=true;
    else if(e.target===world&&canRestMouse()&&Number.isFinite(e.clientX))mouseEdge()
 },true);
 window.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||control(e)){returningMouse=true;return}
    if(mode==='play'&&(document.pointerLockElement===world||e.buttons||e.target===world)){
      if(mouseRest){
         // The Alt key may come up before the pointer gets back inside.
         // Preserve the sight even with the right button still down.
         if(e.clientX>=0&&e.clientX<innerWidth&&e.clientY>=0&&e.clientY<innerHeight)
            returningMouse=liftedOutside=false;
         e.stopImmediatePropagation();return
      }
      nearWindow(e);
      const arriving=returningMouse,lifted=liftedOutside;
      returningMouse=liftedOutside=false;
      if(arriving&&e.pointerType==='mouse'&&!document.pointerLockElement&&
        (lifted||!e.buttons&&!held('Aim')&&!held('Fire'))&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)&&
        hypot(e.movementX||0,e.movementY||0)>72){
        e.stopImmediatePropagation();return
      }
      look(e.movementX||0,e.movementY||0,'mouse');
      if(range.active&&!document.pointerLockElement&&!touch&&!moment&&!cut&&!activeCombat&&!panShot.active&&
        !held('Aim')&&!held('Fire')&&clock-edgeHint>42&&
        (e.clientX<10&&e.movementX<-2||e.clientX>innerWidth-10&&e.movementX>2)){
        edgeHint=clock;storyUI.toast('I 举枪　·　方向键微调　·　O 射击')
      }
    }
    if(mode==='play')e.stopImmediatePropagation()
 },true);
 for(const name of ['wheel','contextmenu','dblclick'])window.addEventListener(name,e=>{
    if(mode==='play'&&!control(e)){e.preventDefault();e.stopImmediatePropagation()}
 },{capture:true,passive:false});
 let hadLock=false;
 function useTouch(on){
   if(on&&mouseTip)restMouse();
   if(on!==touch){liftedOutside=false;returningMouse=true}
   touch=on;
   // A convertible may still have pointer lock from the previous mouse
   // click. Release only our own canvas. This isn't an Escape pause.
   if(on&&document.pointerLockElement===world){
     hadLock=false;document.exitPointerLock()
   }
 }
 document.addEventListener('pointerlockchange',()=>{
    liftedOutside=false;returningMouse=true;
    const locked=document.pointerLockElement===world;
    if(locked&&mouseTip){restMouse();returningMouse=true}
    if(locked&&touch){useTouch(true);return}
    if(hadLock&&!locked&&mode==='play')pause();hadLock=locked&&mode==='play';pressLock=false;
 });
 window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 // At these five posts an unarmed approach buys time, not passage.
 // Take only a fresh tap in the guard's blind interval. The scene keeps
 // running during retries, including smoke, reloads and real diversions.
 function inspectPost(dt,d){
   const g=task.watch;
   const result=g.tick(dt,{p,d,near,clock,foes,work:raiders.workState(),ride,
     bow:veil.pose==='bow',armed:!unarmed(),busy:!!(activeCombat||steed.motion||bandage||leap.active||threat),
     hidden:foes.every(e=>!e.hp||vfx.blocked(p,e)),
     canCall:task.id===134&&clock>=neighAt&&horseHears(),
     call:()=>ear.play('neigh',{x:p.x-19,z:p.z+7},p,yaw,clock,{across:true})});
   const e=g.actor;
   if(!near){g.framed=false;g.midway=null}
   if(exchangeSign())return;
   if(result==='accord'){
     task.unseen=!task.exposed;task.acquiesced=true;
     retreat(true);
     if(task.id===60&&g.choice===2){
       const h=steed.horse;
       e.quiet=false;e.retireDir=atan2(h.x-e.x,h.z-e.z)
     }
     storyUI.toast(g.reply);tapped=-1;switches.drop('KeyE');
     return
   }
   if(!g.reach||clock>tapped||g.choice)return;
   if(g.open){
     task.unseen=!task.exposed;retreat(true);
     return
   }
   tapped=-1;switches.drop('KeyE');
   if(!e||g.scare)return;
   g.scare=1.8;g.misses++;
   e.drawnTo=0;e.search=[p.x,p.z];e.searchTime=clock+1.48;
   ear.play('scrape',e,p,yaw,clock)
 }
 function navigate(dt){
    if(arrived){
      if(task.learnSign&&p.speed>.15)delay=min(.18,delay);
      // A press on the very last frame belongs here. Don't carry it
      // through the next save, across a camera move or into a new squad.
      if(task.canShoot&&!workInHand()&&(queued>=clock||secondPress||finishingPress))return;
      if(task.hear&&clock-task.probe>=1.57){task.hear=false;say(task.line,5.45)}
      // The chest is a safe stopping place, not a compulsory wait. A
      // movement key always takes the cloth on to the next objective.
      if(besideChest()&&(bandage||p.speed<.08))delay=max(delay,.31);
      if(task.linen&&p.hp>=70)delay=min(.18,delay);
      if((delay-=dt)<=0){
        if(task.lockRead&&!task.performed){arrived=false;startMoment(chapter+1)}
        else nextTask()
      }
      return
    }
    if(task.id===5&&atBend()){
       if(task.rung)guide.select(null);
       else if(!guide.mark&&byHall()&&bankKey()){enterBank();return}
    }
    const limit=ramble.active?step:task.i;
    while(step<limit){
      const b=path[step],c=path[step+1],d=dist(p,...b);
      if(d>.075 && !(d<2.3&&nav.line(p.x,p.z,...c,.43,p.y)) &&
         !(d<6&&dist(p,...c)<hypot(b[0]-c[0],b[1]-c[1])&&nav.line(p.x,p.z,...c,.42,p.y)))break;
      at=step;step++;
    }
    const carrier=guide.mark?.shoe==='runner'&&pack.shoe?.where>=2?errand.status():null;
    if(carrier)guide.follow(p,step,carrier.x,carrier.z,pack.shoe.where===4);
    const roll=guide.mark?.art&&raiders.groundItem(guide.mark.art);
    const next=guide.update(p,step,limit,dt,navBlock,leap.active,index?bankDoor():gardenSideDoor(p),carrier?.carrying?carrier:null,roll);
    const marked=guide.reached();
    if(marked){
      takeReins();roadWind.hide();
      if(marked.lampman){
        storyUI.toast('灯下有个搓棉捻的　·　'+(storyUI.touching?'点「问灯」':'U 问灯'))
      }else if(marked.pier){
        if(activeCombat||threat||melee)storyUI.toast('守兵看着渡口　·　先甩开他们再登船');
        else if(!ferry.here(p,ride?4.45:3.34))storyUI.toast(marked.name+'　·　再向水边走几步');
        else if(ride)storyUI.toast(storyUI.touching?'先下马，枣红会等你':'X 下马，再按 U 登船');
        else if(royal.question)storyUI.toast('身旁人正等你回话');
        else if(marked.site==='南岸灯渡')storyUI.toast('看水面　·　两排风灯一直通到岛上')
      }else if(marked.umbrella){
        if(ride)storyUI.toast(storyUI.touching?'先下马，看看檐边那把伞':'X 下马，看看檐边那把伞');
        else faceShade()
      }else if(marked.pit){
        storyUI.toast(pack.apricot?'两只脚窝还在。':ride?'下马看一眼　·　墙根的红线':'看看石沿底下的红线')
      }else if(marked.shoe){
        if(marked.shoe==='runner')errand.catchUp(p);
        // The rider can still be braking here. Let the hand prompt update
        // as soon as he stops instead of pinning a stale instruction.
        if(marked.shoe==='fish'&&raiders.hasShoe&&raiders.site().some(q=>q.kind==='有人拿着'))
          storyUI.toast('看他手里　·　投瓷片把人引开')
      }else if(marked.art){
        const item=reachWork();
        storyUI.toast(item?(storyUI.touching?'点「'+item.order+'」':'U '+item.order)+'　·　'+item.title:roll?marked.name+'就在脚下　·　站稳再拾':'看他手里　·　投瓷片把人引开')
      }else if(marked.drop!=null){
        const full=pack.improved&&stock>=24&&clip.rifle;
        const spare=ride&&pack.improved&&!pack.saddleGun;
        const help=spare?'放慢马步，收弹包或挂枪':ride?(pack.improved?'放慢马步收弹包':'放慢马步挑枪'):pack.improved?'走近补弹':storyUI.touching?'走近点「拾枪」':
          freeForPickup()?'走近轻点 E 或按 1 拾枪':'走近按 1 拾枪';
        storyUI.toast(full?(spare?'弹袋已满　·　还能挂枪':'弹袋已满　·　留在原处'):marked.name+'就在脚下　·　'+help)
      }else if(ramble.active)storyUI.toast('到了 · '+marked.name);
      else storyUI.toast('到了 · '+marked.name+'　　接着去'+(guide.goal?.name||task.name))
    }
    if(ramble.active){
      if(!cleared&&!foes.some(e=>e.hp)){cleared=true;activeCombat=false;target=lock=null}
      if(!leap.air){
         const line=ramble.crossing(p,pack,elapsed,shotCount,shotHits,cleared);
         if(line)storyUI.toast(line+'　·　暂停可重来');
         eastDoor();neighbors();ramble.sight(p)
      }
      return
    }
    if(!leap.air){
      const slip=wayside.tick(dt,clock,p);
      if(slip){
         task.slipRead=true;intel=true;
         pack.smokeWait=0;
         if(taken){royal.quiet();pursuit=max(0,pursuit-40)}
         sound.play('signal');say(slip.line,5);
         const wrap=(task.id===3||task.id===186)&&pack.cloth<6;
         if(wrap)pack.cloth++;
         storyUI.toast(slip.title+(wrap?'　·　烟药和裹布一条':'　·　已取烟药，查明巡路'))
      }
      course(dt,goalDist());watchHoof(dt)
    }
    if(next>step){at=next-1;step=next}
    passage.locate(p,step);
    if(!cleared&&foes.length&&foes.every(e=>!e.hp||e.inbound)){
      for(const e of foes)if(e.inbound){e.hp=0;e.die=3;e.inbound=false}
       activeCombat=false;lock=target=null;
       if(wave+1<task.waves){
         if(!delay){
           if(!leg&&task.device==='flag'&&signals.aim?.hp)signals.aim.hp=0;
           delay=1.82;storyUI.toast('还有脚步声　·　当心追兵')}
         delay=max(0,delay-dt);
         if(!delay){wave++;spawn()}
       }else{
         cleared=true;
         if(!index)say('顺子|皇上坐什么走的？');
       }
    }
    const d=goalDist();
    if(d<18&&!contact){contact=elapsed;if(task.obj==='fuse'&&!task.extinguished){timer=task.diverted?76:64;storyUI.toast(task.diverted?'水漫过来，捻子慢了　·　趁现在掐断':'火捻将尽　·　赶快灭火')}}
    if(timer!==null&&(timer-=dt)<=0){lose('火捻烧到了尽头。趁烟还没散，冲到桶边掐断它。');return}
    if(leap.air){ready=near=false;interact=0;return}
    // An intentional trip through a checkpoint must not close the
    // chapter by proximity. E still works without cancelling the pin.
    if(!guide.mark&&d>10)task.detouring=false;
    if(guide.homeward&&d>65)task.onReturn=true;
    if(task.onReturn&&d<41&&!guide.mark){
      task.onReturn=false;
      if(!cleared&&!activeCombat&&!captionTime&&!moment&&!threat&&foes.some(e=>e.hp&&e.approach!=='waiting')){
        const low=ride?(storyUI.touching?'轻推摇杆，缓行':'松开 Shift，慢走'):crouch?'保持蹲伏，先看他往哪儿走':
          storyUI.touching?'收枪，点「蹲伏」':'收枪，按 C 蹲伏';
        storyUI.toast('前面是岗哨　·　'+low)
      }
    }
    const pin=guide.mark||marked;
    if(pin&&d<10&&(pin.art||dist(pin,task.x,task.z)>1.75))task.detouring=true;
    const witness=field.speaker;
    near=witness?dist(p,witness.x,witness.z)<(ride?3.85:2.95)&&nav.line(p.x,p.z,witness.x,witness.z,.16,p.y)
      :d<(ride?3.85:2.95)&&nav.line(p.x,p.z,task.x,task.z,.16,p.y);
    // If the guard knelt at the head, the player may be at the
    // other man's feet. They can still talk across this same pair.
    if(!near&&task.id===0&&witness&&shelter.called?.held&&shelter.near(p,2.42)&&
       dist(p,witness.x,witness.z)<4.02&&nav.line(p.x,p.z,witness.x,witness.z,.16,p.y)){
       const a=pt(p.x,p.y+.84,p.z),b=pt(witness.x,witness.y+.82,witness.z);
       near=streets.reach(a,b)>=a.distanceTo(b)-.02
    }
    if(task.obj==='royal'&&!task.performed&&d<4.62&&nav.line(p.x,p.z,task.x,task.z,.16,p.y))near=true;
    if(task.id===4)near=near&&d<2.17&&dist(p,steed.horse.x,steed.horse.z)<2.83;
    if(!near&&task.flow&&d<(ride?4.45:3.35)&&nav.line(p.x,p.z,task.x,task.z,.26,p.y))near=true;
    if(cleared&&task.palmAt!=null)task.palmAt=null;
    if(task.watch&&!cleared)inspectPost(dt,d);
    else if(task.watch)task.watch.show=max(0,task.watch.show-dt*2.25);
    if(!task.watch&&near&&silent&&(!leg||!signals.aim.hp)&&!activeCombat&&!cleared&&(task.dark||crouch||vfx.inside(p)||ride&&p.speed<4.6)){task.unseen=!task.exposed;cleared=true;for(const e of foes)if(e.hp)standDown(e,true);if(!witness&&!task.dark)storyUI.toast('过了。没人拦我。')}
    // No ammunition is required to pass. Lower the gun, break contact,
    // and give the patrol a moment to look away at the actual doorway.
    if((!task.watch||task.watch.pursuitOnly)&&near&&!cleared&&!activeCombat&&unarmed()&&!task.holdFor){
      task.passTime=(task.passTime||0)+dt;
      if(task.passTime>.85){
        task.unseen=!task.exposed;retreat(true);
        // Their face and their first line are the confirmation here.
        if(!witness&&!leg&&!task.dark)storyUI.toast('能过去了。')
      }
    }else task.passTime=0;
    const approached=!ready;
    ready=near&&(cleared||leg&&signals.aim.hp&&!activeCombat||task.obj==='fuse'&&!delay&&!task.extinguished);
    // A clear doorway can start listening automatically. Finish the
    // strip already in Shunzi’s hands before offering a second use of E.
    // Movement, release and a raised weapon still interrupt the dressing.
    // Let a stationary player finish choosing after the bandage.
    // Moving, losing this particular gun, taking it or asking the
    // guard directly returns his usual greeting immediately.
    if(task.keptRifle!=null&&(p.speed>=.08||ride||availableGun()?.number!==task.keptRifle)){
       task.keptRifle=task.wrappedAt=null
    }
    task.askAtRifle=ready&&task.keptRifle!=null&&!arrived&&cleared&&!!field.speaker;
    if(ready&&!ride&&(bandage||task.askAtRifle||task.wrappedAt!=null&&clock-task.wrappedAt<1.48&&
       p.speed<.08&&!held('KeyE')&&tapped<clock&&availableGun()))ready=false;
    // Holding E supports the passenger when on foot. Passing an
    // unrelated doorway on the way to a pin cannot take his arm away.
    if(ready&&task.detouring&&carrying()&&(guide.mark||supporting()&&p.speed>.1))ready=false;
    if(ready&&task.obj==='royal'&&waitingMoment()&&!pickup&&!bandage&&!steed.motion){
       // The hand pushes the actual door once. Meet the horse on the way
       // out, rather than waiting for it before seeing who's in the hall.
       if(!ride&&!steed.near(p)&&steed.phase!=='coming')callHorse();
       if(ride){
          if(!changeSeat(false,()=>startMoment(15)))storyUI.toast('门口太窄，往旁边移两步')
       }else startMoment(15);
       return
    }
    // E can already be down when we reach a door on foot. It belongs
    // to the walk, even if a tap would normally be enough to enter.
    if(!ready||!supporting())task.releaseSupport=false;
    else if(approached&&!observing()&&handling()!=='pass'){
       switches.drop('KeyE');tapped=-1;
       task.releaseSupport=held('KeyE')
    }
    if(task.releaseSupport)return;
   if(ready&&pickup<=0&&!bandage){
       const op=handling();
       if(op==='pass'){ready=false;finishTask();return}
       const tap=clock<=tapped||held('KeyE');
       let complete=false;
       if(op==='listen'||op==='look'){
          const a=witness||task,distTo=dist(p,a.x,a.z);
          const focused=abs(norm(bearing(a.x-p.x,a.z-p.z)-yaw))<(op==='look'?.42:1.18);
          // People come within earshot. Clues can also be inspected through
          // the sights, or taken with one tap if the player is looking away.
          if(op==='listen'||focused||distTo<1.55)interact+=dt/(op==='listen'?.47:ads>.48?.24:.58);
          else interact=max(0,interact-2*dt);
          complete=tap||interact>=1
       }else if(op==='tap')complete=tap;
       else if(held('KeyE')){
          const before=interact;
          interact+=dt/(op==='cut'?1.5:op==='mount'?1.18:.74);
          if((field.keg||task.id===92)&&before<.42&&interact>=.42)sound.play('hinge',.09);
          complete=interact>=1
       }else interact=max(0,interact-dt*1.7);
       if(complete){
          switches.drop('KeyE');tapped=-1;
          if(leg&&signals.aim.hp){
            strikeObject(false);if(!cleared){interact=0;ready=false;return}
          }
          if(field.keg&&!task.extinguished){task.cutAt=clock;sound.play('nippers',.13)}
          if(task.cutAndRun&&!cleared)retreat();
          if(!cleared){
            const board=task.id===92;
            timer=null;task.extinguished=true;task.interact=board?'沿绳下桥':task.afterFuse||'检查余火';
            interact=0;ready=false;storyUI.toast(board?'护板挑开了　·　甩开余兵再下桥':'已断火　·　避开余兵');return
          }
          finishTask();return
       }
    }else interact=max(0,interact-dt*1.7)
 }
 function roadFree(x,z,y,ride,low,guard,step=true){
    return field.free(x,z,ride)&&passage.free(x,z,ride)&&crossingWatch.free(x,z,y,ride,low,guard,step)
 }
 // These probes are read-only. Do not call crossingWatch.free here:
 // probing a doorway must never trip its string or pass a sentry.
 const wallEye=pt(),wallEnd=pt(),wallFrom=pt();
 let boreObstructed=false;
 function shotOrigin(out){
   if(!fps&&boom>.82)return out.copy(gun.muzzle());
   const lift=ads*ads*(3-2*ads);
   return out.set(frontSight.x+.15*(1-lift),frontSight.y-.12+.22*lift,.5).unproject(cam).sub(cam.position).setLength(.64).add(cam.position)
 }
 // A rider can see the paddock through a colonnade but lose the
 // actual ring behind a pillar. Check the shot, not a movement ray.
 // Suggest a side only if the player can get there and see the pin.
 function pinOpening(pin){
    const centre=pt(pin.x,pin.y,pin.z),from=pt(p.x,eye(),p.z);
    if(vfx.blocked(from,centre))return '烟里看不清红布';
    if(clearShot(from,centre)&&clearShot(cam.position,centre)&&!boreObstructed)return '';
    const sideX=cos(yaw),sideZ=sin(yaw),height=from.y-p.y;
    for(const gap of [.76,1.44,2.28])for(const k of [1,-1]){
       const x=p.x+sideX*gap*k,z=p.z+sideZ*gap*k;
       if(!nav.line(p.x,p.z,x,z,.42,p.y)||!streets.free(x,z,.41)||!veranda.path(p,x,z))continue;
       const y=nav.floor(x,z,p.y);
       if(!Number.isFinite(y)||abs(y-p.y)>.44)continue;
       from.set(x,y+height,z);
       if(!vfx.blocked(from,centre)&&clearShot(from,centre))return k>0?'红布被挡　·　往右挪':'红布被挡　·　往左挪'
    }
    return '红布被挡　·　绕到木桩前'
 }
 // The moving gun already points at a soldier or a red knot. Give
 // nearby timber the same pose. Only test the small set of props here,
 // reserving the full garden cast (including terrain) for the shot.
 function sightMark(){
   if(target&&aimPoint)return aimPoint;
   const dir=wallEnd.set(frontSight.x,.1+frontSight.y,.5).unproject(cam).sub(cam.position).normalize();
   const end=wallFrom.copy(cam.position).addScaledVector(dir,82);
   GardenMusket.surface(cam.position,gun.root.position,dir,end,streets.reach);
   return end
 }
 function muzzleCovered(){
   if(ads<.5||(!clip[weapon]&&!mayDrawSecond())||reload||bash||leap.air||pickup||arrived||handsFull()||gunRest.waiting)return false;
   if(fps&&!gunRest.active&&!target){
     wallEye.set(p.x,eye(),p.z);
     wallEnd.set(frontSight.x,.1+frontSight.y,.5).unproject(cam).sub(cam.position).setLength(1.02).add(wallEye);
     return !clearShot(wallEye,wallEnd)
   }
   // A shoulder camera or a raised eye can clear a board while the muzzle
   // cannot. Test both parts of the path, just as fire() does.
   wallEye.set(p.x,eye(),p.z);shotOrigin(wallFrom);
   if(shotReach(wallEye,wallFrom)<wallFrom.distanceTo(wallEye)-.018)return true;
   if(target&&aimPoint)return !clearShot(wallFrom,aimPoint);
   wallEnd.set(frontSight.x,.1+frontSight.y,.5).unproject(cam).sub(cam.position).setLength(82).add(cam.position);
   wallEnd.sub(wallFrom).setLength(gunRest.active?3.62:1.06).add(wallFrom);
   return !clearShot(wallFrom,wallEnd)
 }
 // Aiming into the bottom of a firing slit looks much like aiming
 // into thin air. If part of this same coat is exposed *directly above*
 // the dot, show a hint. No marker on the man, no new shot direction.
 let blockedMark=false,screenedMan=null,hintSubject=null,raiseHint=false,heldLowAt=-1;
 const screenedPoint=pt(),lowerCloth=pt(),upperCloth=pt(),screenCloth=pt();
 function visibleAbove(e,point){
   if(!e?.unit||e.object||e.disarmed||e.departure!=null||!e.hp||!e.unit.root.visible||
      e.dist<4.8||e.dist>34||e.masked>clock||!point)return false;
   const base=chest(e),o=cam.position,off=hypot(point.x-e.x,point.z-e.z);
   const d=o.distanceTo(point);
   if(off>.306||point.y>base+.307||point.y<base-.84||d<4)return false;
   const atEye=wallEye.set(p.x,eye(),p.z),atTip=shotOrigin(wallFrom);
   if(shotReach(atEye,atTip)<atEye.distanceTo(atTip)-.018)return false;
   // Work in metres at the actual crossing point. Never propose a
   // sleeve or a hat brim admitted only by the accessibility margin.
   for(const rise of [0,.188,.403]){
      const y=base+rise;
      if(y<point.y+.08||y-point.y>.056*d||
         !GardenMusket.body(off+.038,rise,y-e.y,d,false,false,2))continue;
      const at=upperCloth.set(point.x,y,point.z);
      const pixel=screenCloth.copy(at).project(cam);
      if(pixel.z<=-1||pixel.z>=1||abs(pixel.x)>.95||pixel.y>.9||
         pixel.y<.106+frontSight.y)continue;
      if(vfx.blocked(o,at)||vfx.blocked(atTip,at)||!clearShot(o,at)||
         !clearShot(atEye,at)||!clearShot(atTip,at))continue;
      // With only the very edge of a cap in sight, stay quiet.
      const below=lowerCloth.copy(at);below.y-=.057;
      if(clearShot(o,below)&&clearShot(atEye,below)&&clearShot(atTip,below))return true
   }
   return false
 }
 function canSetStock(){
   return gunRest.standing&&gunRest.available&&!gunRest.active&&!gunRest.preparing&&
      !crouch&&held('Aim')&&weapon==='rifle'&&ads>.68&&!melee&&!triggerBlocked()&&
      (boreObstructed||raiseHint)&&p.speed<=.68
 }
 function checkLowAim(){
    const who=target?(boreObstructed?target:null):screenedMan;
    const waiting=who&&held('Aim')&&options.difficulty!==2&&options.steadyAim&&
      ads>.72&&!melee&&!range.active&&(!triggerBlocked()||mayDrawSecond())&&!gunRest.waiting&&
      !leap.active&&!evade&&abs(p.speed)<1.6&&visibleAbove(who,target?aimPoint:screenedPoint);
    if(!waiting||hintSubject!==who){
       heldLowAt=clock;hintSubject=waiting?who:null
    }
    return !!waiting&&clock-heldLowAt>.094
 }
 // An exposed sleeve at the side of a board. Only offer a direction
 // across the wood when we can see actual cloth and a shot from here,
 // at this height, could clear the edge. Never change a target or an aim.
 const seamView=pt(),seamRay=pt(),seamCloth=pt(),seamLip=pt();
 let seamOwner=null,seamSince=-1,sleeveHint=0;
 // Between shots, a coat can slip off the bead while the player
 // is still holding the first gun. Use the same little notch as
 // for a sleeve. Never point into cover or remember a hidden man.
 let crossingCoat=null;
 function readCrossing(){
   const was=crossingCoat;
   crossingCoat=null;
   if(!mayDrawSecond()||!held('Aim')||held('Fire')||ads<.88||clock-firedAt<.42||
      !options.steadyAim||options.difficulty===2||abs(p.speed)>.56||leap.active||
      ride||melee||range.active||gunRest.waiting||boreObstructed||raiseHint||
      mode!=='play'||evade||queued>=clock||arrived||screenedMan||occlusionNote)return 0;
   const e=target||missed?.e;
   if(!e?.unit||!e.hp||e.object||e.disarmed||e.departure!=null||e.tarry||e.giver||
      e.dist<5.1||e.dist>26||!e.unit.root.visible||e.masked>clock)return 0;
   const still=was&&yaw===was.yaw&&pitch===was.pitch&&was.shot===firedAt&&
      clock>=was.seen&&clock-was.seen<.56;
   if(target){
      // A man can run between the player and the coat they chose.
      // Wait for a single clear reading, not the last coat to cross.
      if(!still||was.e!==e){
         crossingCoat={e,seen:clock,x:e.x,z:e.z,yaw,pitch,shot:firedAt,quiet:clock+(still?.52:.09)}
      }else{
         const lag=1-exp(-4*(clock-was.seen));
         was.x+=(e.x-was.x)*lag;was.z+=(e.z-was.z)*lag;
         was.seen=clock;crossingCoat=was
      }
      return 0
   }
   if(!still||was.e!==e||was.seen<was.quiet||missed.separation>.069||!canSee(e))return 0;
   const centre=seamCloth.set(e.x,chest(e),e.z),o=cam.position,tip=shotOrigin(wallFrom);
   const pixel=seamView.copy(centre).project(cam);
   if(pixel.z<=0||pixel.z>=1||abs(pixel.x)>.42||abs(pixel.y-.1)>.13||
      !clearShot(o,centre)||!clearShot(tip,centre)||vfx.blocked(o,centre)||vfx.blocked(tip,centre))return 0;
   const side=pixel.x-frontSight.x;
   const moved=(e.x-was.x)*cos(yaw)+(e.z-was.z)*sin(yaw);
   if(side*moved<=0||abs(moved)<.08||abs(side)<.017)return 0;
   crossingCoat=was;
   return side<0?-1:1
 }
 function readSeam(){
   const e=screenedMan,o=cam.position,post=ride&&!fps&&saddleSight.ready;
   if(!e||target||!e.hp||e.disarmed||e.departure!=null||e.masked>clock||!e.unit?.root.visible||
      !e.unit.sleeves||e.tarry||e.doubt||e.dist<5.1||(post?e.dist>58:e.dist>31||!e.street)||
      !held('Aim')||held('Fire')||queued>=clock||!options.steadyAim||options.difficulty===2||
      ads<.85||melee||reload||range.active||ride&&!post||boreObstructed||raiseHint||gunRest.waiting||
      leap.active||evade||abs(p.speed)>.75||triggerBlocked()&&!mayDrawSecond()||clock-firedAt<.42){
     seamOwner=null;return 0
   }
   if(seamOwner!==e){seamOwner=e;seamSince=clock;return 0}
   if(clock-seamSince<.117)return 0;
   const span=o.distanceTo(screenedPoint),lip=span-streets.reach(o,screenedPoint,span);
   if(post){
     const cut=shotReach(o,screenedPoint);
     if(cut>13.33||cut<4.9||span-cut<1.1)return 0
   }else if(lip<.11||lip>3.45)return 0;
   const src=wallEye.set(p.x,eye(),p.z),tip=shotOrigin(wallFrom);
   if(!clearShot(src,tip))return 0;
   const cloth=e.unit.sleeves();
   if(!cloth)return 0;
   const xscale=span/cam.projectionMatrix.elements[0],yscale=span/cam.projectionMatrix.elements[5];
   let left=0,right=0;
   for(const point of cloth){
     const pix=seamView.copy(point).project(cam);
     const dx=(pix.x-frontSight.x)*xscale,dy=(pix.y-.1-frontSight.y)*yscale;
     if(abs(dx)<.041||abs(dx)>.442||abs(dy)>.106||abs(pix.x)>.88||abs(pix.y)>.83||pix.z>=1||
        !clearShot(o,point)||vfx.blocked(o,point))continue;
     // Use the same x-z projection as traceSight. Require a little
     // room inside both the wooden edge and the unassisted hit shape.
     const d=seamRay.set(pix.x,.1+frontSight.y,.5).unproject(cam).sub(o).normalize();
     const reach=((e.x-o.x)*d.x+(e.z-o.z)*d.z)/(d.x*d.x+d.z*d.z);
     const at=seamCloth.copy(o).addScaledVector(d,reach);
     const off=hypot(at.x-e.x,at.z-e.z);
     if(!GardenMusket.body(off+.027,at.y-chest(e),at.y-e.y,reach,false,false,2)||
       !clearShot(o,at)||!clearShot(src,at)||!clearShot(tip,at)||
       vfx.blocked(o,at)||vfx.blocked(tip,at))continue;
     const inner=seamLip.copy(at).lerp(screenedPoint,.115);
     if(!clearShot(o,inner)||!clearShot(src,inner)||!clearShot(tip,inner))continue;
     if(dx<0)left++;else right++;
   }
   return left>=2&&!right?-1:right>=2&&!left?1:0
 }
 // Timber is visible even at an empty post. Read the actual surface
 // under the dot, independent of any guard or his line of sight.
 let boardRead='',boardSince=-1,readFrame=null,knotTurn=null;
 const boardTip=pt(),panelPoint=pt(),boardEnd=pt(),saddleScreen=pt();
 let nextPostRead=0,lastPost=null;
 const postRay=pt(),postOrigin=pt();
 function readColumn(){
    readFrame=null;
    if(sleeveHint||occlusionNote||ride||evade||mode!=='play'||arrived||reload||
       abs(p.speed)>.57){lastPost=null;return ''}
    // The rear camera and the muzzle can be on opposite sides of a post.
    // Use the actual unassisted path, including its sampling distance.
    // Wait for a short dwell. Never keep a sign after a change of sight.
    const o=cam.position;
    if(clock<nextPostRead&&clock>nextPostRead-.12){
       if(postRay.distanceToSquared(bore)>.000001||postOrigin.distanceToSquared(o)>.00008)lastPost=null;
       return lastPost&&clock-boardSince>=.18?'木柱挡弹':''
    }
    postOrigin.copy(o);postRay.copy(bore);nextPostRead=clock+.09;
    const tip=shotOrigin(boardTip),src=wallEye.set(p.x,eye(),p.z);
    const {aim,blocked}=GardenMusket.shotPath(o,src,tip,bore,null,shotReach);
    const d=o.distanceTo(aim);
    const post=blocked&&d>=3.5&&d<39&&GardenFlyby.column(nav,aim);
    if(!post||vfx.blocked(o,aim)||vfx.blocked(tip,aim)||!clearShot(o,aim)){
       lastPost=null;return ''
    }
    if(lastPost!==post){lastPost=post;boardSince=clock;return ''}
    return clock-boardSince>=.18?'木柱挡弹':''
 }
 function readPanel(){
    knotTurn=null;
    const o=cam.position;
    if(target||boreObstructed||gunRest.waiting||raiseHint||!held('Aim')||held('Fire')||
       ads<.83||clock-firedAt<.4||abs(p.speed)>1.04||queued>=clock||leap.air||
       melee||range.active||options.difficulty===2||!options.steadyAim||
       triggerBlocked()&&!mayDrawSecond()){
      readFrame=lastPost=null;nextPostRead=0;return ''
    }
    const d=streets.reach(o,boardEnd.copy(o).addScaledVector(bore,39),39);
    if(d<3.5||d>=38.99)return readColumn()
    const here=panelPoint.copy(o).addScaledVector(bore,d);
    const frame=streets.frameAt(here);
    if(!frame||frame.player||frame.fell||vfx.blocked(o,here)||!clearShot(o,here)){
      return readColumn()
    }
    lastPost=null;
    if(readFrame!==frame){readFrame=frame;boardSince=clock;return ''}
    if(clock-boardSince<.18||sleeveHint)return '';
    const spot=visibleKnot(frame,bore);
    if(!spot)return '木障挡弹';
    if(!options.gunHints||ride)return '木障挡弹　·　可瞄红结';
    return '木障挡弹　·　'+knotWord(spot,true)
 }
 // The same test before and after the shot. A rope behind a screen,
 // off the edge, in smoke or on another crate cannot be suggested.
 function visibleKnot(frame,ray){
    const knot=streets.lashing(frame),o=cam.position;
    if(!knot?.hp||knot.masked>clock||ray.x*knot.s+ray.z*knot.c>=-.31)return;
    const point=boardEnd.set(knot.x,knot.y,knot.z),screen=panelPoint.copy(point).project(cam);
    if(abs(screen.x)>=.88||abs(screen.y)>=.82||screen.z>=1||screen.z<=0)return;
    const eyeAt=wallEye.set(p.x,eye(),p.z),tip=shotOrigin(boardTip);
    if(clearShot(eyeAt,tip)&&clearShot(eyeAt,point)&&clearShot(o,point)&&clearShot(tip,point)&&
       !vfx.blocked(o,point)&&!vfx.blocked(tip,point))return screen
 }
 function afterBoard(at,ray){
    if(!options.gunHints||options.difficulty===2||range.active||ride||!held('Aim')||ads<.8||
       cam.position.distanceTo(at)>39)return '';
    const board=streets.frameAt(at);
    if(!board||board.player||board.fell)return '';
    const spot=visibleKnot(board,ray);
    return spot?knotWord(spot,false):''
 }
 function knotWord(spot,guide){
    const dx=(spot.x-frontSight.x)*cam.aspect,dy=spot.y-.1-frontSight.y;
    // Use physical screen angles, including the raised line and
    // shifted shoulder. Do not draw a chevron on the knot itself.
    if(guide){
       const radius=.5*hypot(dx,dy)*innerHeight;
       if(radius>28)knotTurn=atan2(-dy,dx)
    }
    const where=max(abs(dx),abs(dy))<.029?'':abs(dx)>abs(dy)?
       dx>0?'右边':'左边':dy>0?'上面':'下面';
    return where?'瞄'+where+'的红结':'瞄红结'
 }
 // This cue lasts only while pushing at the obstacle. Stop pushing
 // and the dressing or feint prompt is back on the very next step.
 let atFoot=null;
 function aroundDrop(near=''){
   if(!(navBlock>.39)||ready||held('Aim')||held('Fire')||reload||evade||guarding()||
      !canGather()||pack.improved&&stock>=24&&clip.rifle)return '';
   const canSeek=!near&&!pack.improved&&options.difficulty!==2;
   const d=salvage.nearest(p,canSeek?6.9:3.6,false);
   if(!d||vfx.inside(p))return '';
   const witnessed=canSeek&&(guide.mark?.drop===d.number||
      clock>=d.at&&clock-d.at<32&&foes.some(e=>e.disarmed&&e.number===d.id&&e.shedAt===d.at));
   if(!witnessed&&dist(p,d.x,d.z)>3.6)return '';
   const radius=pack.improved?2.45:2.95;
   if(atFoot?.d!==d||atFoot.witnessed!==witnessed||atFoot.radius!==radius||atFoot.near!==!!near||atFoot.time>clock||clock-atFoot.time>(near?.107:.21)||
        hypot(atFoot.x-p.x,atFoot.z-p.z)>.09||abs(norm(yaw-atFoot.a))>.08){
      const terrain=(x,z,y)=>roadFree(x,z,y,false,crouch,false,false)&&!(lastStand&&z<houseNight.Z-2.26);
      const clear=(x,z,y)=>terrain(x,z,y)&&!GardenPatrol.shoulderAt(p,x,z,foes,.734);
      const side=salvage.around(p,d,yaw,radius,clear,witnessed);
      // If the route works on bare paving but not with the people
      // present, give the reason to wait. Never direct a step into a man.
      const blocked=!!(near&&!side&&salvage.around(p,d,yaw,radius,terrain));
      atFoot={d,x:p.x,z:p.z,a:yaw,time:clock,radius,side,near:!!near,blocked,witnessed}
   }
   if(!atFoot.side)return near&&atFoot.blocked?near+'有人　·　先避开再'+(pack.improved?'补弹':'拾枪'):'';
   const left=atFoot.side<0,key=storyUI.touching?'':left?'按 A ':'按 D ';
   const item=pack.improved?'补弹':'拾枪',back=abs(atFoot.side)===2;
   const round=left?'往左绕':'往右绕',from=(left?'从左边':'从右边')+item;
   // Keep the warning first. A man who just passed a shoulder should
   // not erase the way to the musket. Never suggest going through him.
   if(near)return near+'有人　·　'+(back?'退半步'+from:item+'要'+round);
   return back?'先退半步　·　'+from:item+'　·　'+key+round
 }
 function obstructionTip(road){
   const toward=sin(yaw),forward=-cos(yaw);
   const lane=(side,back=0)=>{
     const dx=(side*-forward-back*toward)*.16,dz=(side*toward-back*forward)*.16;
     let x=p.x,z=p.z,h=p.y;
     for(let i=0;i<6;i++){
       x+=dx;z+=dz;
       if(!nav.clear(x,z,h,.4)||!streets.free(x,z,.38)||(lastStand&&z<houseNight.Z-2.26)||
         !field.free(x,z,ride)||!passage.free(x,z,ride))return false;
       h=nav.floor(x,z,h)
     }
     return true
   };
   const timber=streets.hurdle(p,yaw);
   if(timber>0&&timber<.92&&ride&&!leap.active&&!evade&&!hurtBadly()&&
      !held('Aim')&&!held('Fire')&&!saddleLine.active&&navBlock<2.1)
     return storyUI.touching?'矮箱　·　前推点「跳跃」':'矮箱　·　按住 W 再按空格跃过';
   if(timber>0&&!guarding()&&!ride&&!held('Aim')&&!evade&&!hurtBadly()&&navBlock<4.5){
     if(timber<.92&&!crouch&&navBlock<2.1)
       return storyUI.touching?'矮箱　·　前推并点「跳跃」':'矮箱　·　按住 W 再按空格跳跃';
     // Probe lateral steps, including the component slide used in
     // steer(). The camera may face the board at a slight angle.
     const space=(x,z)=>streets.free(x,z,.38)&&nav.clear(x,z,p.y,.4)&&field.free(x,z,false)&&passage.free(x,z,false);
     const edge=side=>{
       let x=p.x,z=p.z;
       for(let i=1;i<=17;i++){
         const X=x-forward*side*.14,Z=z+toward*side*.14;
         if(space(X,Z)){x=X;z=Z}
         else if(abs(X-x)>.046&&space(X,z))x=X;
         else if(abs(Z-z)>.046&&space(x,Z))z=Z;
         else break;
         let open=true;
         for(let j=1;j<=8;j++)if(!space(x+toward*.16*j,z+forward*.16*j)){open=false;break}
         if(open)return i
       }
       return 100
     };
     const leftSteps=edge(-1),rightSteps=edge(1);
     if(min(leftSteps,rightSteps)<100){
       const left=leftSteps<rightSteps||leftSteps===rightSteps&&road.arrow<=0;
       return '绕过木障　·　'+(left?(storyUI.touching?'向左挪':'按 A 向左挪'):(storyUI.touching?'向右挪':'按 D 向右挪'))
     }
   }
   const left=!guarding()&&lane(-1),right=!guarding()&&lane(1);
   let step='';
   if(left||right){
     const goLeft=left&&(!right||road.arrow<=0);
     step=goLeft?(storyUI.touching?'向左挪':'按 A 向左挪'):(storyUI.touching?'向右挪':'按 D 向右挪')
   }else if(lane(0,1))step=storyUI.touching?'退两步再转身':'按 S 后退再转身';
   if(ramble.active&&(!step||navBlock>4.5))
      return step?'从边上绕过去　·　'+step:storyUI.touching?'往回走　·　舆图上另找路':'退开几步　·　M 打开舆图找路';
   if(!step||navBlock>4.5)return storyUI.touching?'往回走　·　暂停可回到路标':'转身绕行　·　T 回到路标';
   wallEye.set(p.x,eye(),p.z);wallEnd.set(p.x+toward*1.18,eye(),p.z+forward*1.18);
   const high=!clearShot(wallEye,wallEnd);
   return (high||timber>.92?'前面过不去':ride||crouch?'脚下受阻':'空格跳跃')+'　·　'+step
 }
 function steer(dt){
    const fwd=forwardInput(),right=sideInput();
    const travelYaw=behind.travel(yaw,fwd,right);
    if(lookAcross)glanceAtSailor(dt,right||fwd);
    if(right||fwd||ready||arrived)takeReins();
    if(refusal&&fwd>=0){takeReins();p.speed=0;return}
    checkReins();
    let [x,z]=wandering()?freeLane():guide.target(step),d=dist(p,x,z),heading=p.dir,velocity=0;
    const sprint=canSprint()&&!openHand()&&(held('ShiftLeft')||held('ShiftRight')),walking=crouch?1.54:ride?4.37:!ads&&(goalDist()>32&&!activeCombat||activeCombat&&options.difficulty!==2)?2.93:2.34;
    if(pickup>0){
      pickup=delay;yaw=turn(yaw,p.dir,1-exp(-dt*8));pitch+=ease(.19-pitch,3,dt);
      p.speed=0;pillion.step(p,pickup,dt);return
    }
    if(right||fwd||held('Aim')||held('Fire')||leap.active||evade)reinPause=0;
    if((ready&&task.id===4||clock<reinPause)&&!activeCombat&&!manualPan&&!held('Aim')&&!right&&!fwd&&!leap.active&&!evade){
       const h=steed.horse;yaw=turn(yaw,bearing(h.x-p.x,h.z-p.z),1-exp(-dt*7));
       pitch+=ease(.144-pitch,6,dt);p.speed=0;return
    }
    // On first stopping by the clue, leave both it and the sentry in
    // view. A manual look owns the framing until we leave this post.
    const post=task.watch;
    if(post?.reach&&!post.framed&&!cleared&&!manualPan&&!right&&!fwd&&!post.show&&!held('Aim')&&!held('Fire')){
      const e=post.actor,subject=field.speaker||task;
      if(e?.clear&&e.dist<13&&!(e.drawnTo>clock)){
        const aim=bearing(subject.x-p.x,subject.z-p.z),side=norm(bearing(e.x-p.x,e.z-p.z)-aim);
        if(abs(norm(yaw-aim))<1.12&&abs(side)<1.81){
          // Frame once. Tracking the whole patrol would leave the old
          // soldier outside the image between two calls across the lake.
          const up=field.speaker?-.074:.01;
          post.midway??=aim+(field.speaker?clamp(side*.29,-.19,.19):side*(cam.aspect<1?.74:.44));
          yaw=turn(yaw,post.midway,1-exp(-dt*5));
          pitch+=ease(up-pitch,5,dt);
          if(abs(norm(yaw-post.midway))<.017&&abs(pitch-up)<.015)post.framed=true
        }
      }
    }
    if(arrived&&!gliding()||ready&&held('KeyE')){
      // An automatic reply is only .68 s. Let the player read
      // it, then shoulder a gun, without borrowing their camera
      // for even a single frame before the aim press arrives.
      const freeLook=arrived?task.canShoot:observing();
      if(!task.evidence&&!manualPan&&!freeLook&&!keepSight()&&goalDist()>.22&&!pickup&&task.obj!=='royal'){
          const subject=field.speaker||task;
          yaw=turn(yaw,bearing(subject.x-p.x,subject.z-p.z),1-exp(-dt*4));
          pitch+=ease(atan2(eye()-nav.floor(subject.x,subject.z)-(field.speaker?.eye??field.focusY??1.03),max(1.2,dist(p,subject.x,subject.z)))-pitch,4,dt)
      }
      p.speed=0;return
    }
    // Ease into a ground-covering pace on clear roads only. The player
    // always has walking speed on the stick and the usual gait near sentries.
    const fast=!(taken&&(royal.tired||royal.faint||!ride))&&!reload&&!hurtBadly()&&(looseRein||sprint&&fwd>0&&!right)&&!slacken&&!crouch&&!ads&&!activeCombat&&!near&&!ready&&
       !leap.active&&!melee&&!guide.waiting&&navBlock<.15&&!(silent&&passage.remaining<49)&&
       !foes.some(e=>e.hp&&e.dist<(ride?65:silent?52:30));
    const pace=fast?ramble.active?1:clamp((passage.remaining-(task.onFoot?29:9))/22,0,1):0;
    gait+=ease(pace-gait,pace>gait?1.58:6.5,dt);
    const ground=sprint?speed():walking;
    if(ride&&looseRein&&!fast)gait=0;
    const travel=hurtBadly()?(options.difficulty===2?.56:1.39):reload?min(walking,ride?3.6:options.difficulty===2?1.65:2.15):crouch?walking:max(ground,walking+(ride?6.65:2.15)*gait);
    if(looseRein){
      if(!guide.waiting&&d>.04){
        heading=bearing(x-p.x,z-p.z);
        velocity=min(travel,d/dt)
      }
      if(!manualPan){
        yaw=turn(yaw,heading,1-exp(-dt*5.8));pitch+=ease(.103-pitch,4,dt)
      }
    }else if(right||fwd){heading=travelYaw+atan2(right,fwd);velocity=travel}
    if(ride&&velocity>0&&!looseRein&&!evade&&fwd>0){
       // Rein direction remains the player's. Sidestep a rail only when the
       // intended hoof placement is blocked and a nearby step is clear.
       const canStep=h=>nav.line(p.x,p.z,p.x+.83*sin(h),p.z-.83*cos(h),.41,p.y)&&streets.free(p.x+.83*sin(h),p.z-.83*cos(h),.4);
       if(!canStep(heading)&&d>1.2){
         const sign=norm(bearing(x-p.x,z-p.z)-heading)>0?1:-1;
         for(const turn of [.29,-.29,.54,-.54])if(canStep(heading+sign*turn)){heading+=sign*turn;break}
       }
    }
    if(carrying()){
      velocity=supporting()?min(velocity,crouch?1.08:1.46):0;evade=0;
      if(!velocity&&!supporting())p.speed=0
    }else if(taken&&royal.faint)velocity=min(velocity,guarding()?2.65:.93);
    else if(taken&&royal.tired)velocity=min(velocity,3.68);
    if(!chapter&&task.id<2&&velocity>0){
      const pressure=rout.pressure(p);
      velocity*=1-pressure*(crouch?.23:.66);
      if(pressure>.24)task.squeezed=true
    }
    if(handsFull()&&!royal.faint)velocity=royal.pace(velocity);
    if(openHand())velocity=min(velocity,2.34);
    velocity*=travelSurface();
    if(evade>0){heading=rollDir;velocity=ride?9.48:7.3}
    else velocity*=1-.55*ads;
    stamina=clamp(stamina+dt*(sprint&&velocity>walking+.1&&gait<.3?-.05:.095),0,1);
    p.dir=turn(p.dir,heading,1-exp(-dt*10));
    if(!ride&&!velocity&&mode==='play'&&(held('Aim')||held('KeyF')||held('Fire')||skipping?.winding)&&abs(norm(p.dir-yaw))>.44)
       p.dir=turn(p.dir,yaw,1-exp(-dt*7));
    // A stationary boy can face a hand he is looking at without
    // moving the camera. Walking, shooting or looking away wins.
    if(!ride&&!velocity&&mode==='play'&&task.id===0&&!leg&&!ramble.trial&&
       !held('Aim')&&!held('Fire')&&!leap.active&&!reload&&!evade&&!bash&&!melee&&
       !veil.pose&&!bandage&&!pickup&&!cut&&!moment){
       const palm=shelter.offer;
       const person=palm?.lift>.17?palm:shelter.called?.arrived?field.speaker:null;
       if(person&&dist(p,person.x,person.z)<(person===palm?2.62:4.02)){
          const facing=bearing(person.x-p.x,person.z-p.z);
          if(abs(norm(yaw-facing))<.73)
             p.dir+=clamp(norm(facing-p.dir)*(1-exp(-dt*11)),-6.7*dt,6.7*dt)
       }
    }
    if(!ride&&!velocity&&mode==='play'&&abs(p.z-1212)<3.1&&abs(p.x-669)<6.5&&
       !held('Aim')&&!held('Fire')&&!leap.active&&!reload&&!evade&&!bash&&!melee&&!threat&&
       !veil.pose&&!bandage&&!pickup&&!cut&&!moment&&!draw&&nav===outside){
       const facing=gateLeaves.face(nearbyLeaf(),p);
       if(facing!=null){
         const gap=norm(facing-p.dir);
         p.dir+=clamp(gap*(1-exp(-dt*12)),-6.7*dt,6.7*dt)
       }
    }
    if(leap.active){
      const fromX=p.x,fromZ=p.z;
      leap.step(p,dt,heading,velocity,ride,lastStand?houseNight.Z-2.26:-Infinity,roadFree);
      if(ride)horsePass.track(p,fromX,fromZ,clock,dt,leap.air)
      navBlock=0;return
    }
    // A sub-nanometre step can round up to one full coordinate
    // increment forever when speed is reconstructed from displacement.
    const stopped=!velocity&&p.speed<1e-7;
    const stride=looseRein||evade||stopped?velocity:p.speed+ease(velocity-p.speed,13,dt);
    // Clip a long frame at a corner only when the player is already pointing
    // down that segment. This never starts movement or changes its direction.
    const follows=fwd>0&&!right&&abs(norm(heading-bearing(x-p.x,z-p.z)))<.012&&d>.001;
    const wanted=follows&&!evade?min(stride,d/dt):stride,a=p.x,b=p.z;
    const desired=roadWind.checkStride(clock,dt,p,heading,wanted,fwd>0,
       right||fwd<0||sprint||activeCombat||rounds.length||evade||looseRein||leap.active||!!reload||guarding());
    const actual=paddock.settle(p,heading,desired,dt,ride,clock);
    const clearance=foes.length?(ride?.89:.734):0;
    const move=(x,z)=>{
      if(clearance&&GardenPatrol.shoulderAt(p,x,z,foes,clearance))return false;
      if(shelter.called?.journey&&!shelter.called.journey.admits(p,x,z,ride))return false;
      if(!roadFree(x,z,p.y,ride,ride?shield>0:crouch,guarding())||!nav.clear(x,z,p.y,.4)||!streets.free(x,z,.38,p)||(lastStand&&z<houseNight.Z-2.26))return false;
      p.x=x;p.z=z;p.y=nav.floor(x,z,p.y);return true
    };
    const length=actual*dt,n=max(1,Math.ceil(length/.105));
    for(let i=0;i<n;i++){
       let X=p.x+length/n*sin(heading),Z=p.z-length/n*cos(heading);
       if(!right&&!crossingWatch.free(X,Z,p.y,ride,ride?shield>0:crouch,guarding()))break;
       if(!right&&fwd>0&&crouch&&!ride&&!ramble.active&&options.difficulty!==2&&
          !evade&&!leap.active&&!threat&&!melee&&!activeCombat&&handsClear()&&
          inquiry.edge(p,X,Z,foes,clock,move))continue;
       if(!move(X,Z)){
         if(clearance){
            const post=GardenPatrol.shoulderAt(p,X,Z,foes,clearance);
            // Read only the masonry and the file, never trip a gate
            // or advance the crossing until the real step.
            const room=(x,z)=>nav.clear(x,z,p.y,.4)&&streets.free(x,z,.38)&&
              !GardenPatrol.shoulderAt(p,x,z,foes,clearance);
            if(post&&GardenPatrol.brushPast(p,post,X-p.x,Z-p.z,move,room,clearance)){
              if(!ride)GardenPatrol.sleeve(post,p,clock);
              continue
            }
         }
         if(!right&&fwd>0&&!ride&&!evade&&!looseRein&&gateLeaves.slide(p,heading,length/n,move))continue;
         if(nav===outside&&abs(p.z-1212)<5.2&&sprint&&fwd>0&&!right&&!ride&&!evade&&!looseRein&&
            !crouch&&!guarding()&&!melee&&!reload&&!bash&&!held('Aim')&&ads<.12&&!held('Fire')&&
            !nav.clear(X,Z,p.y,.4)&&gateLeaves.middle(p,heading,length/n,move))continue;
         if(!right&&fwd>0&&passage.slide&&!passage.free(X,Z,ride)&&passage.slide(p,heading,length/n,move))continue;
         if(!right&&fwd>0&&!ride&&!evade&&!looseRein&&!leap.active&&!guarding()&&
            !nav.clear(X,Z,p.y,.4)){
            // Branches, door triggers and people keep their own collision
            // response. Only a real step gets to activate a crossing.
            const room=(x,z)=>nav.clear(x,z,p.y,.4)&&streets.free(x,z,.38)&&
              (!clearance||!GardenPatrol.shoulderAt(p,x,z,foes,clearance));
            if(alongGardenEdge(p,X-p.x,Z-p.z,room,move))continue
         }
         if(!right&&fwd>0&&ramble.active&&cleared&&!ride&&!evade&&!guarding()&&!leap.active&&
            !looseRein&&!activeCombat&&!threat&&!melee&&!rounds.length&&!held('Aim')&&!held('Fire')&&
            !streets.free(X,Z,.38)){
            const space=(x,z)=>nav.clear(x,z,p.y,.4)&&streets.free(x,z,.38)&&
              field.free(x,z,false)&&passage.free(x,z,false)&&
              (!clearance||!GardenPatrol.shoulderAt(p,x,z,foes,clearance));
            if(streets.roundEnd(p,X-p.x,Z-p.z,space,move))continue
         }
         if(!move(X,p.z)&&!move(p.x,Z))break
       }
    }
    const v=hypot(p.x-a,p.z-b)/dt;p.speed=min(max(travel,speed()),v);
    if(ride)horsePass.track(p,a,b,clock,dt);
    // Sliding a few centimetres along the side of a chest can keep
    // speed nonzero while making no progress in the intended direction.
    const advance=((p.x-a)*sin(heading)-(p.z-b)*cos(heading))/dt;
    const stuck=fwd>0&&!right&&advance<.16*velocity&&v<.47*velocity&&
      !streets.free(p.x+.14*sin(heading),p.z-.14*cos(heading),.38);
    if(velocity>.28&&!paddock.braking&&(v<.11||stuck)&&!roadWind.turningPoint&&!crossingWatch.waitingForSpace)navBlock+=dt;else navBlock=0;
    // A blocked path is replanned. Only T deliberately returns to the last marker.
 }
 // The garden ray cast reserves 30 cm of camera clearance. A ball stops at
 // the surface itself. Sample elevations independently for paths over bridges.
 function gardenReach(a,b,limit,d){
    if(limit<.14)return limit;
    const n=Math.ceil(limit/.19),amount=limit/d/n;
    for(let i=1;i<n;i++){
       const t=i*amount;
       if(nav.blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,a.y+(b.y-a.y)*t-.325,.046,.354))return (i-.5)*limit/n
    }
    return limit
 }
 function shotReach(a,b){
    const len=a.distanceTo(b);
    if(len<.04)return len;
    let range=min(len,nav.cameraReach(a,b)+.30,streets.reach(a,b,len));
    range=veranda.reach(a,b,range,len);
    range=gardenReach(a,b,range,len);
    const n=Math.ceil(range/.53);
    for(let i=1;i<=n;i++){
      const t=i*range/n/len,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t;
      if(nav.floor(x,z,y)>y-.02){
         let lo=(i-1)*range/n/len,hi=t;
         for(let k=0;k<5;k++){
           const q=(lo+hi)*.5,yy=a.y+(b.y-a.y)*q;
           if(nav.floor(a.x+(b.x-a.x)*q,a.z+(b.z-a.z)*q,yy)>yy-.02)hi=q;else lo=q
         }
         return lo*len
      }
    }
    return range
 }
 const progressOf=e=>e.reload&&!e.buddy&&!e.street?.shelter&&!relief.moving(e)?1-e.reload/7.5:0;
 const chest=e=>e.object?e.y:e.y+(e.unit.chest?.(progressOf(e),e.cover,e.stoop,e.knee)??1.22-e.cover*.39);
 function clearShot(a,b){
    return shotReach(a,b)>=a.distanceTo(b)-.045
 }
 const handAtLock=pt(),muzzleRoom=pt();
 function roomToLoad(e,s,c){
    const y=chest(e)+.13;
    handAtLock.set(e.x,y,e.z);
    // Sweep the end of the barrel up from its ordinary rest. Include
    // the fore-end and the space under the lintel at the top of the arc.
    for(const rise of [.27,.73,1.21]){
       const x=.68-.29*rise,z=1.58-.75*rise;
       muzzleRoom.set(e.x+c*x+s*z,y+rise,e.z-s*x+c*z);
       if(!clearShot(handAtLock,muzzleRoom))return false
    }
    return true
 }
 function canSee(e){
    if(e.dist>(e.object?64:e.rifle?69:58))return false;
    const a=pt(p.x,eye(),p.z),b=pt(e.x,chest(e)+.08,e.z);
    if(vfx?.blocked(a,b)||!clearShot(a,b))return false;
    b.y-=.06;
    if(!clearShot(a,b))return false;
    if(e.masked&&clock<e.masked)return false;
    if(abs(a.y-b.y)>1.10){
      // A look over the crest of a staircase is sometimes clear at the eyes,
      // yet obstructed at the shoulder. Use the more restrictive sight line.
      a.y-=.19;b.y-=.08;
      if(shotReach(a,b)<a.distanceTo(b)-.048)return false
    }
    return true;
 }
 function overChest(a,b){
    return !vfx.blocked(a,b)&&clearShot(pt(a.x,a.y,a.z),pt(b.x,b.y,b.z))
 }
 function fromPost(e){
    return !veil.hidden&&!veil.pose&&!silent&&!e.disarmed&&!e.buddy&&!e.ranks&&
      !e.tarry&&!e.giver&&!e.yieldTime&&e.departure==null&&canSee(e)?eye():null
 }
 function shoulder(e){
    const angle=norm(bearing(e.x-p.x,e.z-p.z)-p.dir);
    return GardenEscort.cover({angle,side:royal.side,hold:guarding(),shield:ride&&shield>0})
 }
 // Input was sampled on the frame the player could still see. Do
 // not cancel a ready trigger because an incoming ball steps across
 // the rider in this very tick. A draw, a peek, a blocked action and
 // the hardest setting keep their usual interruptions.
 function simultaneousShot(){
    return options.difficulty!==2&&clock<=queued&&clock-readyPress<=.10&&
      !risingShot&&!triggerBlocked()
 }
 function hurt(e,loss,shot=false){
    if(evade>.055||elapsed-damage<level().mercy||arrived)return;
    const cover=taken&&shot?shoulder(e):null;
    if(cover?.protected){
       royal.protectedOnce(chapter);task.covered=true;
       if(cover.turned){storyUI.toast('用肩膀挡住了来弹');sound.play('step',royal.side*.68)}
    }
    if(ride&&shield>0&&(shot||e.dist>3.25)){
      if(!task.covered)storyUI.toast(taken?'伏低护驾　·　避开来弹':'伏低　·　避开来弹');
      task.covered=true;return
    }
    vfx?.warn(bearing(e.x-p.x,e.z-p.z),true);
    if(shot&&drawingSteady()){
      secondPress.kick=true;
      secondPress.damage=elapsed
    }
    // Capture the brace on impact. Releasing F a frame later shouldn't
    // throw the camera up again. Keep the roll and damage untouched.
    // Behind the sights an incoming hit could move the painted dot a
    // whole knot in one frame. Ease only the angular kick for a settled
    // first-person stance. Never inspect or remember what is in front.
    const heldBreath=aimed&&held('KeyF');
    const shouldered=fps&&!ride&&held('Aim')&&ads>.91&&!melee&&!leap.air&&
       (clip[weapon]||mayDrawSecond())&&!reload&&!draw&&
       (options.steadyAim===1||options.steadyAim===3);
    flinchSight=shot&&(heldBreath||shouldered)&&abs(p.speed)<.4&&options.difficulty!==2?
       1-(heldBreath?.84:.76)*clamp((braced-.42)/.49,0,1):1;
    flinch=1;jolt=sin(bearing(e.x-p.x,e.z-p.z)-yaw);damage=elapsed;
    // In the normal campaign a hit jolts the hands, without erasing
    // several seconds of work. Difficulty 2 retains the original stop.
    const spent=shot&&GardenParcel.draw(pack.parcel,2);
    if(spent){
      pack.parcel=spent;flinch=.56;
      sound.play('breastplate',jolt);
      storyUI.toast('护心镜瘪了　·　替你挡了一枪')
    }else{
      // The free hand has already reached for a loaded gun. A hit
      // can spoil the aim, but shouldn't eat the second trigger when
      // the player is still holding it steady.
      const follow=mayDrawSecond()||secondPress&&canFollow()&&!changedSight()&&clock<=secondPress.until;
      if(options.difficulty===2||!reload&&!simultaneousShot()&&!follow){
         // A flinch still cancels the current action. Preserve only
         // permission to raise a spare, never a target, trigger or time.
         const until=readyAgain()?loweredUntil:-1;
         interrupt('负伤');
         loweredUntil=until
      }
      p.hp=GardenMusket.wounded(p.hp,options.difficulty,shot);
      if(hurtBadly())crouch=!ride;
      storyUI.hurt();sound.play('hurt',jolt)
    }
    const rear=cover?.rear&&!cover.protected;
    if(rear){safe=max(0,safe-loss*.55);royal.alarm(.43)}
    if(!safe||!p.hp){
      const angle=norm(bearing(e.x-p.x,e.z-p.z)-yaw);
      lose(GardenMusket.retry({name:task.name,shot,angle,royal:!safe,ride:retryStats.ride,pack:retryStats.pack,
        smoke:vfx?.smoke||0,inside:vfx?.inside(p)}))
    }else if(!rear&&needSmoke()&&(held('Aim')||held('Fire'))){
      storyUI.toast('G 放烟　·　烟里能包扎')
    }else if(rear||hurtBadly()||options.difficulty===0&&!ride&&p.hp<=36){
      storyUI.toast(GardenMusket.aid({rear,safe,ride,cloth:pack.cloth,shieldRest,smokeWait:pack.smokeWait,
         busy:activeCombat||rounds.length||ready||refusal||led||kneeling||steed.motion||leap.active||pickup}))
    }
 }
 function hit(e,loss,point,close=false,playerShot=false,surface=false){
    if(!e?.hp)return;
    const high=point.y-chest(e)>.28;
    e.hp=max(0,e.hp-loss);if(close)hands=1;
    const side=playerShot&&Math.abs(e.strafe)>.05?Math.sign(e.strafe):(e.idx+index+wave)%2?-1:1;
    e.traumaAt=clock;e.handed=side;e.high=high;e.close=close;
    const contactPoint=playerShot&&!surface?point.clone().addScaledVector(cam.position.clone().sub(point).normalize(),high?.133:.183):point;
    actors.hit(contactPoint,close,side,high);
    if(playerShot){
      confirm=e.hp?1:2;
      // A result belongs to the shot. Reproject the point it struck,
      // never the living man who may now be crossing the sights.
      const struck=point.clone(),atShot=point.clone().project(cam),where=pt();
      storyUI.impact(e.hp?'击伤':high?'命中头部':'击倒',clock,!e.hp,()=>{
         if(behind.turning)return 0;
         where.copy(struck).project(cam);
         if(where.z<=0||where.z>=1)return 0;
         const drift=hypot((where.x-atShot.x)*cam.aspect,where.y-atShot.y);
         return clamp((.285-drift)/.152,0,1)
      });
      if(!e.hp&&fps&&ads>.6&&aimed&&!melee)settle=weapon==='rifle'?.455:.155;
      shotHits++;if(high)cleanShots++
    }
    sound.play(close?'impact':'hit',0,{distance:e.dist,down:!e.hp,high});
    if(!e.hp){
      kills++;if(taken)royal.loss();e.die=0;
      e.wounded=!high&&(close||(index+wave+e.idx)%3===0);
      if(task.id===0&&firstFile()&&playerShot&&!e.wounded&&!task.fallenCall&&
         !cleared&&!arrived&&!range.active&&foes.includes(e)){
          // A wounded man's neighbour may instead go to his aid.
          task.fallenCall=true;
          GardenRanks.broken(foes,e,clock,canReadHand,false);
          for(const mate of foes)if(mate.ranks)lowerGun(mate)
      }
      GardenMemory.record(pack,e,close,ride,clock,p);
      salvage.spill(e,clock,p,guide.mark?.drop,ramble.active?ramble.capacity:undefined);
      comrade.end(e,clock);e.tarry=null;e.listeningFor=null;e.hailYaw=0;
      if(lock===e)lock=null;if(target===e)target=null}
    e.alarm=true;e.search=[p.x,p.z];e.searchTime=clock+4;e.stun=close?.86:.23;e.bash=0;e.trigger=max(e.trigger,.91)
 }
 // Outgoing fire responds immediately. Incoming rounds use the projectile's
 // travel time and test the moving player at the moment the shot passes.
 // During the change of watch the retiring file can still cross the
 // new line. Count only its visible, living men, never a pooled actor.
 function acrossTheLine(){
    const helper=keeper.target;
    const team=rearGuard.some(GardenPatrol.withdrawing)?
        foes.concat(rearGuard.filter(GardenPatrol.withdrawing)):foes;
    return helper?team.concat(helper):team
 }
 function launch(e,from,to){
    const len=from.distanceTo(to),dir=to.clone().sub(from).normalize();
    if(len<.1)return false;
    const reach=shotReach(from,to),d=min(len,reach),end=from.clone().addScaledVector(dir,d);
    // The muzzle can already protrude on the other side of a pier.
    const stock=pt(e.x,chest(e)+.15,e.z);
    if(!clearShot(stock,from))return false;
    // Withhold fire when a file mate crosses the musket's sight line.
    for(const other of acrossTheLine())if(other!==e&&GardenPatrol.onFoot(other)){
      const dx=other.x-from.x,dz=other.z-from.z,along=dx*dir.x+dz*dir.z;
      if(along>.12&&along<d&&abs(dx*dir.z-dz*dir.x)<.34&&abs(other.y+1.07-from.y-dir.y*along)<1.04)return false
    }
    actors.shot(from,end,false);
    rounds.push({from,dir,d,end,stopped:d<len-.045,age:0,duration:min(.19,max(.072,d/140)),
      source:{x:e.x,z:e.z},loss:index<2?8:e.rifle?16:11});
    return true
 }
 function surfaceMark(from,at){
   const fixed=!!paddock.woodAt(at)||streets.woodAt(at);
   const point=fixed?at:GardenFlyby.face(nav,at,from);
   const wood=fixed||GardenFlyby.wooden(nav,point);
   return {point,wood}
 }
 function beyond(b,late){
   const tail=GardenFlyby.backstop(b,shotReach);
   const {point,wood}=tail?surfaceMark(b.end,tail.point):{};
   const delay=tail?.delay;
   const by=GardenFlyby.pass(b.by,yaw);
   if(by){
      vfx?.warn(bearing(b.from.x-p.x,b.from.z-p.z),false);
      sound.play('pass',by.pan,{level:by.level,above:by.where==='头顶'});
      ear.graze(by.where,clock)
   }
   passingShot={at:clock,from:b.source,atEye:b.end,by,point,wood,delay,landed:0};
   if(point){
      actors.passing(b.end,point,delay-late);
      dustAfter.add(point,b.from,delay-late,wood)
   }
 }
 function incoming(dt){
   dustAfter.tick(dt);
   if(passingShot&&clock>passingShot.at+1.36)passingShot=null;
   for(let i=rounds.length-1;i>=0;i--){
     const b=rounds[i],lo=b.d*b.age/b.duration;
     const late=max(0,b.age+dt-b.duration);
     b.age=min(b.duration,b.age+dt);
     const hi=b.d*b.age/b.duration;
     const dx=p.x-b.from.x,dz=p.z-b.from.z;
     const t=clamp((dx*b.dir.x+dz*b.dir.z)/max(.0001,1-b.dir.y*b.dir.y),lo,hi);
     const side=dx-b.dir.x*t,along=dz-b.dir.z*t,h=b.from.y+b.dir.y*t,away=hypot(side,along);
     const impact=away<(ride?.49:.345)&&h>p.y+(ride?.93:.11)&&h<eye()+.145&&evade<=.055;
     if(impact&&!b.stopped){
       hurt(b.source,b.loss,true);rounds.splice(i,1);continue
     }
     if(!b.stopped)GardenFlyby.sweep(b,-side,-along,h,eye());
     if(b.age<b.duration)continue;
     rounds.splice(i,1);
     if(!b.stopped){beyond(b,late);continue}
     const {point,wood}=surfaceMark(b.from,b.end);
     const a=point.x-p.x,c=point.z-p.z;
     vfx?.impact(point,.65,wood?b.from:null);
     if(hypot(a,c)<7.2){
       const side=bearing(a,c)-yaw;
       sound.play(wood?'splinter':'stone',sin(side),{distance:hypot(a,c),back:-cos(side)})
     }
   }
 }
 function infantryStep(e,X,Z,speed,dt,arrival){
   const around=e.sleeveRoad&&rearGuard.includes(e)?foes.concat(rearGuard):
     e.backRoad&&rearGuard.includes(e)?rearGuard:foes;
   const lying=resting?.beside&&settled>.73?resting:null;
   return GardenPatrol.walk(e,X,Z,speed,dt,nav,streets,around,p,arrival,clock,shelter.footRoom,lying)
 }
 // In the east court the first sliver of daylight is often only
 // wide enough for one eye. Walk along the incoming path until
 // there is room on both shoulders. Never use camera or aim input.
 function leaveColumn(e){
    if(!e.east||!e.pathIn?.length||e.dist<5.2||!e.clear||e.strideOut||
       e.stun||e.bash||e.warning||e.fire||e.reload||e.doubt||e.signal||
       !e.pace||clock-e.lastStride>.14)return;
    const [x,z]=e.pathIn[0],gap=hypot(x-e.x,z-e.z);
    if(gap<.36||abs(norm(atan2(x-e.x,z-e.z)-e.dir))>.3)return;
    const stride=min(gap,.93,e.pace*.37);
    if(stride<.28)return;
    // The next post can hide a second strip of the courtyard. Take
    // one look from the current lane, then commit. Losing sight mid-step
    // cannot tell him where the rider slipped away.
    const u=(x-e.x)/gap,v=(z-e.z)/gap,source=pt(p.x,eye()-.11,p.z);
    const end=pt(),shoulder=pt(),limit=min(gap,3.21);
    let span=stride;
    for(let t=stride;t<=limit+.0001;t=min(t+.32,limit)){
       const X=e.x+u*t,Z=e.z+v*t,y=nav.floor(X,Z,e.y);
       if(!Number.isFinite(y)||abs(y-e.y)>.28||!nav.clear(X,Z,y,.34)||!streets.free(X,Z,.33))break;
       const dx=X-p.x,dz=Z-p.z,d=hypot(dx,dz);
       if(d<4)break;
       end.set(X,y+1.22,Z);
       const open=sign=>clearShot(source,shoulder.set(X+sign*.46*dz/d,y+1.18,Z-sign*.46*dx/d));
       if(clearShot(source,end)&&open(1)&&open(-1)&&!vfx.blocked(source,end)){
          span=t;break
       }
       if(t>=limit)break
    }
    e.strideOut={x:e.x+u*span,z:e.z+v*span,until:clock+.48+span/2.34}
 }
 function plantAtColumn(e,dt){
    const a=e.strideOut;
    if(!a)return false;
    if(clock>=a.until||!e.alarm||e.dist<4.5||e.stun||e.warning||e.bash||e.fire||
       e.disarmed||e.retreat||e.doubt||e.signal||e.reload||e.buddy||e.relief||
       e.duck||e.tarry||e.trace||e.ranks||e.bound||e.passing){
       e.strideOut=null;return false
    }
    lowerGun(e);
    const planted=infantryStep(e,a.x,a.z,2.49,dt,.069);
    if(planted||e.blocked>0||e.waitStep)e.strideOut=null;
    e.setFeet=max(e.setFeet||0,clock+.27);
    e.dist=dist(p,e.x,e.z);e.check=0;e.clear=canSee(e);
    if(e.clear)activeCombat=true;
    return true
 }
 function yieldAtDoor(e,dt){
   let out=e.doorStep;
   if(e.stun||e.reload||e.warning||e.bash||e.signal||e.fire||e.retreat||e.disarmed||e.street||e.trace){
      e.doorStep=null;return false
   }
   if(!out){
      out=gateLeaves.onHinge(e,clock);
      if(!out)return false;
      e.doorStep=out;out.until=clock+2.4;
      e.blocked=e.waited=0;e.bypass=e.probe=null;
      if(e.inquiry){
        e.inquiry.sill=false;
        e.inquiry.tried=true
      }
   }
   if(clock>out.until||e.blocked>.82){
      e.doorStep=null;return false
   }
   // At the end of the step check the opening, even if the rider
   // has not made a footfall. Face fixed wood, never follow a body
   // which might be waiting behind a different leaf.
   const gone=out.look!=null||infantryStep(e,out.x,out.z,2.51,dt,.105);
   e.check=0;e.trigger=max(e.trigger,1.46);e.setFeet=max(e.setFeet||0,clock+.23);
   e.dist=dist(p,e.x,e.z);e.clear=canSee(e);
   if(gone){
      if(!e.alarm&&e.ringReply?.until>clock&&out.q.bay===e.ringReply.bay){
        if(out.look==null){
           const q=out.q;
           out.look=atan2(q.center+.57*q.side-e.x,q.origin-e.z);
           out.until=clock+1.32
        }
        GardenPatrol.stop(e);
        if(GardenPatrol.face(e,out.look,dt,4.42)>.41)return true;
        e.answeredDoor=min(e.ringReply.until,clock+3.48)
      }
      e.doorStep=null;
      if(e.inquiry?.phase==='inspect'){
         if(e.clear)inquiry.cancel(e);
         else inquiry.home(e,e.inquiry,clock)
      }
   }
   return true
 }
 function moveToPost(e,dt){
   if(e.reload||e.bash||e.warning||e.stun||e.dist<2.25||e.street){
     e.bound=null;return false
   }
   if(!e.bound){
     const order=GardenPatrol.order(e,foes,clock,!!reload);
     if(!order)return false;
     e.reform=0;e.nextOrder=clock+2.8;
     const lane=GardenPatrol.position(e,p,foes,nav,streets,
       (x,y,z)=>clearShot(pt(x,y+1.35,z),pt(p.x,eye(),p.z)),order);
     if(!lane)return false;
     e.bound=lane;lane.until=clock+(order==='rush'?3.7:3);
     e.movedUp=true;e.nextOrder=clock+6.4;e.blocked=0
   }
   const b=e.bound;
   e.bounding=true;
   if(clock>=b.until||e.blocked>.38||infantryStep(e,b.x,b.z,b.speed,dt)){
     e.bound=null;e.blocked=0;e.check=0;e.setFeet=clock+.25;
     e.trigger=max(e.trigger,b.kind==='rush'?.85:1.19)
   }
   return true
 }
 function standDown(e,quiet){
   comrade.end(e,clock);e.tarry=null;e.listeningFor=null;e.hailYaw=0;
   GardenMercy.cancel(e);relief.finish(e,clock);
   if(e.inquiry)inquiry.cancel(e);
   if(e.trace)cornerWatch.cancel(e);
   // Slipping past a reader shouldn't put a rifle in his hands.
   e.gateSign=null;e.bound=null;e.search=null;e.warning=0;e.keepWorking=quiet&&task.watch?.actor===e&&!!(raiders.workState()?.working||task.id===169&&task.watch.still);
   e.withdrewWith=e.hp;
   e.hp=0;e.clear=e.alarm=false;e.bash=e.reload=e.strafe=0;
   e.leaving=quiet?0:2.42;e.quiet=quiet;e.departure=clock;
   e.retireDir=atan2(e.x-p.x,e.z-p.z)+.71*e.side;
   e.die=0;
   if(e.approach==='waiting')e.die=3
 }
 function wander(e,dt){
   e.move=e.strafe=0;
   GardenPatrol.circuit(e,clock,dt,infantryStep,task.id===60&&!cleared)
 }
 function shunts(e,dt){
   if(e.die>2)return;
   e.move=e.strafe=0;
   if(e.disarmed&&clock-e.departure<1.09&&firedAt<=e.departure)return;
   if(e.sleeveRoad&&keeper.tending(e,dt,infantryStep,p))return;
   if(e.keepWorking&&task.watch?.actor===e&&firedAt<=e.departure)return;
   // A narrow field of view used to dismiss the entire file at 1s,
   // before the leader finished his 1.17s wave. Simulate the actual
   // exit while they are turning or marching, even behind the rider.
   if(!e.muster&&(!e.backRoad||e.backRoad.at>5)&&clock-e.departure>1&&underCover(e.x,e.z,e.y)){e.die=3;return}
   if(!e.keepWorking)e.cover+=ease(-e.cover,6.5,dt);
   if(e.muster&&relief.leave(e,clock,dt,infantryStep,firedAt))return;
   if(e.backRoad){
      if(e.stepTime!==clock)relief.cross(e,dt,infantryStep,p);
      return
   }
   if(e.quiet&&clock-firedAt<.55&&firedAt>e.departure){
      e.quiet=false;e.keepWorking=false;e.retireDir=atan2(e.x-p.x,e.z-p.z)+e.side*.39
   }
   if(e.quiet&&clock-e.departure<1.6){
     GardenPatrol.face(e,e.watch+e.side*1.94,dt,3.5);return
   }
   if(e.blocked>.25){e.retireDir+=e.side*1.23;e.blocked=0}
   infantryStep(e,e.x+4*sin(e.retireDir),e.z+4*cos(e.retireDir),e.quiet?1.55:2.95,dt)
 }
 // Telegraph the line before the men commit. Two nearby guns can fire in
 // succession, leaving both occupied with a reload. Other files hold fire.
 function lowerGun(e){
   e.warning=0;e.volley=false;e.mate=null;e.sighted=e.checkLane=e.acrossSight=null
 }
 function inLine(e){
   return e.hp&&e.alarm&&e.clear&&!e.waitForLane&&!e.passing&&!e.ranks&&!e.checkFire&&!e.tarry&&!e.buddy&&!e.holdFire&&!e.duck&&!(e.balanceAt>clock)&&!e.signal&&!e.bash&&!e.relief&&!e.reload&&!e.stun&&e.dist>2.1&&!e.bound&&!e.bounding&&!(e.setFeet>clock)&&e.move<.05&&
     abs(norm(atan2((e.sighted||p).x-e.x,(e.sighted||p).z-e.z)-e.dir))<.36
 }
 // The short interval between the click and the shot is visible on
 // the same gun that supplies the direction cue. A man who lowers
 // his gun for a friend is not offering a moving target.
 function firstThreat(e){
    return e&&e.hp&&e.clear&&e.warning>0&&!e.checkLane&&!e.bash&&!e.stun&&
       firstFile()&&!ride&&!steed.motion&&!taken&&!arrived&&!range.active&&
       !hurtBadly()&&!dodge&&!pickup&&!leap.air&&!leg&&!moment&&!threat
 }
 function dodgeLine(){
    const gun=GardenPatrol.nextGun(foes);
    if(!firstThreat(gun))return;
    // Once the dodge starts he pulls on the sight picture he had.
    // Keep the live muzzle, friendly fire and timber checks.
    if(!gun.sighted){
       gun.sighted=sightPicture(gun);
       gun.acrossSight=GardenEvasion.crossing(gun,p,clock)
    }
    if(forwardInput()||sideInput())return;
    const foot=(x,z,y)=>{
       // No trigger volumes or movement as a side effect of looking.
       if(!field.free(x,z,false)||!passage.free(x,z,false)||
          !nav.clear(x,z,y,.41)||!streets.free(x,z,.39,p)||
          GardenPatrol.shoulderAt(p,x,z,foes,.78))return;
       return nav.floor(x,z,y)
    };
    const sight=pt(gun.x,chest(gun)+.08,gun.z);
    const height=eye()-p.y;
    const cover=(x,z,h)=>!clearShot(sight,pt(x,h+height,z));
    const step=GardenEvasion.step(p,yaw,gun,foes,foot,cover);
    if(step)rollDir=step.dir
 }
 function waitWord(e,reply,mate){
   const dx=e.x-p.x,dz=e.z-p.z,d=hypot(dx,dz);
   if(d>27||!e.hp)return;
   const a=norm(bearing(dx,dz)-yaw),kind=e.unit.french?'法兵':'英兵';
   const name=mate?GardenKnocker.given(mate.number)||(mate.unit.french?'路易':'威尔'):'';
   if(!reply&&mate&&firstFile()&&e.number<=4&&mate.number<=4&&
      e.number!==mate.number&&e.number+mate.number===4)e.heardName=mate.number;
   const say=reply?'把枪放下，退回来！':name?name+'，先别打！':'先别打！';
   sound.play(reply?'fileReply':'palmCall',sin(a),{distance:d,back:-cos(a)});
   soldiersCall={unit:e,x:e.x,z:e.z,kind,say,reply,until:clock+(reply?1.83:1.32)}
 }
 function changeCommand(e,seen){
    const dx=e.x-p.x,dz=e.z-p.z,d=hypot(dx,dz);
    if(d>32||!e.hp)return;
    const a=norm(bearing(dx,dz)-yaw);
    const kind=e.unit.french?'法兵':'英兵';
    sound.play('fileCall',sin(a),{distance:d,back:-cos(a)});
    const man=e.ranks.command?'领队':GardenKnocker.given(e.ranks.fallen)||'他';
    const say=e.ranks.solo?'喂，听得见我吗？':man+'倒了！'+(seen?'守住！':'');
    soldiersCall={unit:e,x:e.x,z:e.z,kind,say,reply:false,until:clock+1.79}
 }
 // The men at the two ends of the beam. Only the man who was
 // borrowing the light has any reason to ask after the bearer.
 function answerInDark(){
    const q=task.brokenLight,{holder,mate}=q,age=clock-q.at;
    if(!nightRound()||firedAt>q.at||age>3.45||cleared||arrived||
       [holder,mate].some(e=>!e.hp||!foes.includes(e)||e.disarmed||e.departure!=null||e.dist>32)||
       dist(mate,holder.x,holder.z)>9||!canReadHand(holder,mate)){
       if(soldiersCall?.shards===q)soldiersCall=null;
       task.brokenLight=null;return
    }
    const answer=q.ask!=null;
    if(q.done||age<(answer?1.52:.23)||answer&&clock-q.ask<1.23||currentCall())return;
    const man=answer?holder:mate;
    if(age>(answer?2.03:.77)||man.warning||man.stun||man.fire||man.bash||man.doubt)return;
    if(answer)q.done=true;else q.ask=clock;
    soldiersCall={unit:man,x:man.x,z:man.z,kind:man.unit.french?'法兵':'英兵',
       say:answer?'是灯！我没事！':'打着你了？',reply:answer,until:clock+(answer?1.38:1.18),shards:q}
 }
 function mindLight(e){
   const q=e.inquiry,w=q?.lamp;
   if(!w||q.phase!=='watch'||w.answered||!nightRound()||activeCombat||threat||
       clock-q.start<.39||e.dist>32||w.mate.dist>32||soldiersCall?.until>clock||
       (!e.clear&&!w.mate.clear))return;
   const ask=!w.asked;
   if(ask&&clock-q.start>1.2||!ask&&(!w.aim||actors.lightAt(e.unit,w.mate)<.055))return;
   const man=ask?w.mate:e;
   const say=ask?'借个亮，照照脚底。':w.near?'在你靴子边。':'看得见吗？';
   if(ask)w.asked=true;else w.answered=true;
   soldiersCall={unit:man,x:man.x,z:man.z,kind:man.unit.french?'法兵':'英兵',
       say,reply:!ask,until:clock+(ask?1.34:1.48),lamp:w}
 }
 function coverWord(e,reply,powder=null){
   const dx=e.x-p.x,dz=e.z-p.z,d=hypot(dx,dz);
   if(d>32||!e.hp)return;
   const a=norm(bearing(dx,dz)-yaw);
   const kind=e.unit.french?'法兵':'英兵';
   const voice=reply?'fileReply':'fileCall';
   sound.play(voice,sin(a),{distance:d,back:-cos(a)});
   const say=powder?(reply?'我绕过去！':'烟太厚，看不见了！'):task.id===0?(reply?'门口我盯着！':'看住门口！'):
     e.order==='support'?(reply?'我来！':'换我装药！'):(reply?'看着呢！':'帮我看着！');
   soldiersCall={unit:e,x:e.x,z:e.z,kind,say,reply,powder,until:clock+(reply?1.8:1.24)}
 }
 function currentCall(){
   const line=soldiersCall;
   if(!line||line.until<=clock||!line.unit.hp||line.unit.stun||!foes.includes(line.unit)||arrived||cleared)return null;
   if(line.powder&&line.unit.trace!==line.powder)return null;
   if(line.lamp&&(line.lamp.holder.inquiry?.lamp!==line.lamp||!nightRound()||activeCombat||threat))return null;
   // Leave the sound where it was made. A caption that follows a
   // retreat through smoke would disclose the speaker's new position.
   const a=bearing(line.x-p.x,line.z-p.z)-yaw;
   return {where:fileCover.side(a,GardenMusket.direction(a)),kind:line.kind,say:line.say,reply:line.reply}
 }
 function dressLine(){
   // The first file takes turns. A new player should have time to
   // register the cock of the lock, find the shooter and return fire.
   const opening=firstFile();
   if(arrived||clock-lastVolley<(opening?1.56:.45)||foes.some(e=>e.hp&&e.warning>0))return;
   if(opening&&foes.some(e=>e.hp&&e.alarm&&e.checkStep>clock))return;
   const span=warningTime();
   let lead=null;
   for(const e of foes)if(inLine(e)&&e.trigger<=span&&(!lead||e.trigger<lead.trigger))lead=e;
   if(!lead)return;
   // Prefer an acknowledged watch only among men who could already
   // fire next. Never shorten an aim, a reload or a warning.
   const watch=foes.find(e=>e.trigger<=span&&inLine(e)&&fileCover.preferred(e,clock));
   if(watch)lead=watch;
   GardenPatrol.shoulderArms(lead,acrossTheLine(),p,eye()-.20,span,clock);
   ear.play('cock',lead,p,yaw,clock);
   if(opening||lead.dist<7||lead.stalker&&lead.dist<12)return;
   // Don't shortcut the stun/pause earned by shooting a lamp, banner or gong.
   const mate=foes.find(e=>e!==lead&&e.dist>=7&&e.trigger<span+1.07&&
     !e.bounding&&!(e.stalker&&e.dist<12)&&inLine(e)&&dist(lead,e.x,e.z)<21);
   if(mate){
     lead.volley=mate.volley=true;lead.mate=mate.idx;mate.mate=lead.idx;
     GardenPatrol.shoulderArms(mate,acrossTheLine(),p,eye()-.20,span+.19,clock)
   }
 }
 // A musket cannot keep tracking through the last fraction of the trigger
 // pull. A change of direction, duck or dodge can physically beat this shot.
 function sightPicture(e){
   const lead=ride?.235:e.rifle?.14:.075;
   const to=pt(p.x+sin(p.dir)*p.speed*lead,eye()-.20,p.z-cos(p.dir)*p.speed*lead);
   const base=e.rifle?.71:e.dist>23?.44:.61;
   const brace=crouch?.57+.43*gunRest.straight:p.speed>3?.67:1;
   const accuracy=base*brace*[.76,1,1.21][options.difficulty]*(firstFile()&&e.dist>12?.75:1);
   if(random()>accuracy){
     const miss=(random()<.5?-1:1)*(.80+random()*.68);
     to.x+=cos(e.dir)*miss;to.z-=sin(e.dir)*miss;to.y+=random()*.87
   }
   return to
 }
 function fireLine(){
   for(const e of foes){
     if(!(e.warning>0)){
       e.checkLane=null;
       if(e.waitForLane)GardenPatrol.waitForLane(e,acrossTheLine(),p,eye()-.20,clock);
       continue
     }
     if(!inLine(e)||e.trigger>e.warning+.05||vfx?.blocked(p,e)){
       lowerGun(e);e.trigger=max(.7,e.trigger);continue
     }
     // A file mate has run in front of this gun. Dip the barrel
     // before he reaches it and give him time to finish the stride.
     // Don't change his destination, or bank a shot for his departure.
     const crossing=GardenPatrol.crossingMan(e,acrossTheLine(),e.sighted||p,e.sighted?.y??eye()-.20);
     if(crossing){
       GardenPatrol.holdFor(e,crossing,clock,options.difficulty);
       if(clock-e.checkLane.start>1.23){
          // A stationary obstruction: drop this warning and try
          // one normal, ground-checked move to find another angle.
          lowerGun(e);e.check=0;e.trigger=max(1.35,e.trigger);
          e.waitForLane={who:crossing.number,open:null};
          if(!e.street&&!e.relief)e.reform=clock+.51
       }
       continue
     }
     e.checkLane=null;
     if(GardenEvasion.escaped(e.acrossSight,p,clock,e.trigger)){
       // He saw the sidestep in time. Lower, turn after the
       // traveller and wait for a new aim. Do not spend a round.
       lowerGun(e);e.checkStep=clock+1.31;
       e.trigger=max(e.trigger,2.89);e.setFeet=clock+.34;
       e.nextOrder=max(e.nextOrder||0,clock+.73);
       continue
     }
     e.warning=max(.001,e.trigger);
     if(e.trigger<=.23&&!e.sighted)e.sighted=sightPicture(e);
     if(e.trigger>0)continue;
     const volley=e.volley;
     const gap=volley&&foes[e.mate]?.fired===lastVolley ? .15 : .36;
     if(clock-lastVolley<gap)continue;
     // Refresh the collision query at discharge. If the muzzle is blocked
     // the gun stays loaded and the shooter steps aside before taking aim.
     const fired=canSee(e)&&launch(e,e.unit.muzzle(),e.sighted);
     lowerGun(e);
     if(!fired){
       e.check=0;e.trigger=1.35;e.reform=clock+.51;
       e.side*=-1;continue
     }
     lastVolley=e.fired=clock;if(e.dist<23)frighten(.69);e.fire=1;e.reload=7.5;
     if(e.east)GardenPatrol.reportAcross(foes,e,clock);
     relief.remember(e,clock,p.x,eye(),p.z);
     if(!volley&&!melee&&!task.watch&&!task.dark&&!ride&&!leg&&!lastStand&&!arrived)
       fileCover.begin(e,foes,p,clock,canReadHand,inLine,firstFile());
     e.trigger=(e.rifle?1.28:.89)+random()*.57;
     ear.play('enemy',e,p,yaw,clock,{weapon:e.rifle?'rifle':'pistol'})
   }
   dressLine()
 }
 // A close shot next to a file buys one brief pause. Never suppress the
 // whole squad merely because the player pulled the trigger somewhere.
 function passingBall(from,to){
   const near=GardenPatrol.nearMiss(foes,from,to,clock,chest,(x,y,z,e,h)=>
     clearShot(pt(x,y,z),pt(e.x,h,e.z)));
   if(!near)return;
   const {e,side}=near;
   lowerGun(e);e.bound=e.attention=null;e.onBeat=false;
   e.duck={time:clock,side};e.braveAt=clock+3.46;
   GardenPatrol.stop(e)
 }
 function pinned(e){
   if(!e.street&&!e.bash&&!e.reload&&e.dist>5&&e.pinTime!==firedAt&&
      clock-firedAt<.105&&clock>(e.braveAt||0)){
     e.pinTime=firedAt;
     const fallen=foes.some(o=>o!==e&&o.traumaAt===firedAt&&dist(o,e.x,e.z)<3.8);
     if(fallen){
       lowerGun(e);e.braveAt=clock+2.48;e.pinUntil=clock+.39;
       e.trigger=max(e.trigger,1.25)
     }
   }
   return e.pinUntil>clock
 }
 function distantCall(e){
    ear.play('caution',e,p,yaw,clock);
    if(!options.captions&&!threat&&!melee){
      const from=GardenMusket.direction(norm(bearing(e.x-p.x,e.z-p.z)-yaw));
      storyUI.toast(from+'一声长哨　·　先别再开枪')
    }
 }
 // The recipient must see the raised hand, even on the frame when the
 // message is delivered. Gunfire, a whinny or a thrown shard use listen().
 function seesClothHand(e,lead){
    const to=lead.threadPalm;
    if(!to||clock-task.thread.from-lead.shownAt>.16)return false;
    const from=pt(e.x,e.y+1.64-.2*e.cover,e.z);
    return !vfx.blocked(from,to)&&clearShot(from,to)
 }
 function canReadHand(e,mate){
    return !vfx.blocked(e,mate)&&clearShot(pt(e.x,e.y+1.64-.2*e.cover,e.z),pt(mate.x,mate.y+1.56-.2*mate.cover,mate.z))
 }
 function challenge(e){
    // His eyes cannot tell which inch of the weapon we have in view.
    // Keep the same response while the player looks from coat to barrel.
    return e===manUnderSight()&&held('Aim')&&ads>.53&&!melee&&!boreObstructed&&!triggerBlocked()&&
      !held('Fire')&&queued<clock&&!veil.pose&&!taken&&!ride&&!leap.air&&!evade&&
      !gunRest.waiting&&p.speed<1.2&&!pack.disarmed?.includes(e.number)&&
      cos(e.dir-atan2(p.x-e.x,p.z-e.z))>.47&&
      GardenMercy.willing(e,foes,p,canReadHand,options.difficulty)
 }
 // Pressing U is the decision. A guard looking at his mate may take
 // another half-second to show a palm. Bind the word to this man,
 // this discharge and this uninterrupted sight line.
 let warningTo=null,watchedCover=null,occlusionNote=null;
 function underGuard(e){
    if(challenge(e)){e.watchedUntil=clock+.42;return true}
    // A forearm can move the weapon out from under the sight as soon as
    // its owner starts to yield. Give him a moment to notice a real
    // change of aim. The word and the trigger still require a clear mark.
    if(!e.doubt||!(e.watchedUntil>clock)||target||!held('Aim')||ads<.53||
       melee||ride||boreObstructed||triggerBlocked()||held('Fire')||queued>=clock||
       veil.pose||taken||leap.air||evade||gunRest.waiting||p.speed>=1.2)return false;
    const a=pt(e.x,chest(e),e.z).sub(cam.position);
    const reach=a.dot(bore);
    return reach>0&&a.lengthSq()-reach*reach<1.41*1.41&&canSee(e)
 }
 function manUnderSight(){
    return target?.device==='barrel'?target.owner:target
 }
 function mayCallEarly(){
    const e=manUnderSight();
    return !!(e&&options.difficulty!==2&&mode==='play'&&!range.active&&
      !arrived&&!cleared&&!lastStand&&!ride&&!leg&&!task.watch&&!task.dark&&!silent&&!task.command&&
      !['gallop','push','slip'].includes(task.siegeMode)&&!e.tarry&&!e.buddy&&!e.duck&&!e.holdFire&&
      !GardenMercy.ready(e)&&GardenMercy.exposed(e)&&challenge(e)&&canSee(e))
 }
 function readHands(){
    if(warningTo){
       const {man,shot,until}=warningTo;
       if(manUnderSight()!==man||man.fired!==shot||clock>until||(!mayDisarm()&&!mayCallEarly()))warningTo=null;
       else if(GardenMercy.ready(man)){
           warningTo=null;disarm(man);return
       }
    }
    if(!held('Aim')||ads<.53||held('Fire')||options.difficulty===2||range.active||melee||arrived){
        watchedCover=occlusionNote=null;return
    }
    const seen=watchedCover;
    watchedCover=null;
    const man=manUnderSight();
    if(man){
       occlusionNote=null;
       if(!man.unit||man.disarmed||!man.hp)return;
       if(GardenMercy.ready(man)&&man.slung!==man.fired&&mayDisarm()){
          man.slung=man.fired;
          sound.play('sling',sin(bearing(man.x-p.x,man.z-p.z)-yaw),{distance:man.dist})
       }
       // 'clear' belongs to the sentry. A man who turns back to his
       // post loses his firing lane before he leaves the player's sight.
       if(man.dist<=26&&man.unit.root.visible&&aimPoint&&!boreObstructed&&
          (man.relief?.state==='run'||man.street?.returning||man.retreat?.to))
          watchedCover={man,yaw,pitch,x:p.x,z:p.z,ex:man.x,ez:man.z,time:clock};
       return
    }
    // Describe only the disappearance we just saw. Do not follow a
    // hidden guard, or mark his new position or re-aim the camera.
    if(seen&&!boreObstructed&&GardenPatrol.lostAtPost(seen,clock,p,yaw,pitch)){
       const e=seen.man,a=pt(p.x,eye(),p.z),b=pt(e.x,chest(e)+.06,e.z);
       // Only a solid surface that actually took the coat out of both
       // views counts. Smoke, a pan or a new target end the observation.
       if(!vfx.blocked(a,b)&&!vfx.blocked(cam.position,b)){
          if(!clearShot(a,b)&&!clearShot(cam.position,b))
             occlusionNote={yaw:seen.yaw,pitch:seen.pitch,x:seen.x,z:seen.z,until:clock+1.32};
          else watchedCover=seen
       }
    }
    if(occlusionNote&&(clock>occlusionNote.until||abs(norm(occlusionNote.yaw-yaw))>.178||
       abs(occlusionNote.pitch-pitch)>.16||dist(p,occlusionNote.x,occlusionNote.z)>1.6))occlusionNote=null
 }
 function mayDisarm(){
    const e=manUnderSight();
    return !!(e&&GardenMercy.ready(e)&&mode==='play'&&!arrived&&!cleared&&
      GardenMercy.exposed(e)&&challenge(e)&&canSee(e))
 }
 function disarm(e,shot=false){
    e.handed=e.side||1;
    const passed=salvage.spill(e,clock,p,guide.mark?.drop,ramble.active?ramble.capacity:undefined,shot?null:foes);
    if(e.shedAt==null)return;
    // The card, ammunition and weapon travel through the next checkpoint
    // together. Retrying before then must not duplicate his packet.
    // Carry the call only with the first visiting soldier. It cannot
    // precede his surrender in a retry or create a disarm on its own.
    if(e.heardName!=null&&!pack.disarmed?.some(n=>n<=4))pack.heardName=e.heardName;
    if(shot&&!pack.disarmed?.length)pack.firstLoose=true;
    pack.disarmed=[...(pack.disarmed||[]),e.number];
    e.fingers=GardenMercy.lifted(e);e.disarmed=true;standDown(e,false);
    if(task.id===0&&!leg&&!ramble.trial)keeper.send(e,pack);
    if(!shot)comrade.appeal(e,foes,clock);
    target=lock=onPress=null;aimPoint=null;
    concentration.stop();
    if(shot){
       shotHits++;confirm=1;
       storyUI.objectHit('长枪脱手',clock);
       const drop=salvage.droppedBy(e.number);
       if(drop)e.lostGun={x:drop.x,z:drop.z,y:drop.y+.061};
       task.parting={at:clock,id:e.number};
       sound.play('block');
       return
    }
    say('顺子|搁下。你走吧。',2.48);
    sound.play('setDown',sin(bearing(e.x-p.x,e.z-p.z)-yaw),passed||{})
 }
 // A white end has caught on the sling of the gun left behind.
 // Somebody can notice it on a later visit. He looks along his
 // own line of sight and has no information about the player.
 function spareThread(q,dt){
    const strip=salvage.fray(q.id,clock);
    const calm=!q.done&&firstFile()&&shotCount===q.shots&&!ride&&!foes.some(e=>e.hp&&e.alarm);
    if(calm&&!q.checked&&goalDist()<22.35)inquiry.rounds(q,foes,clock);
    if(!strip){
       q.near=null;q.who=null;q.watch=0;
       if(q.scout?.inquiry?.kind==='cloth'&&q.scout.inquiry.phase!=='return')
          inquiry.home(q.scout,q.scout.inquiry,clock);
       return
    }
    const d=dist(p,strip.x,strip.z);
    if(!calm||d>36||d<4.3){q.who=null;q.watch=0;return}
    if(!q.checked&&options.gunHints&&!q.near&&d<34&&handsClear()&&
       abs(norm(bearing(strip.x-p.x,strip.z-p.z)-yaw))<.37&&
       clearShot(pt(p.x,eye(),p.z),strip)&&!vfx.blocked(cam.position,strip))
       q.near=clock;
    const scout=inquiry.flutter(q,foes,strip,clock,dt,ramble.light,(e,tip)=>{
       const eyes=pt(e.x,chest(e)+.298,e.z);
       return !vfx.blocked(eyes,tip)&&clearShot(eyes,tip)
    });
    if(scout){
       q.scout=scout;q.done=true;
       if(inViewOf(scout)&&canSee(scout)&&
          clearShot(pt(p.x,eye(),p.z),strip)&&!vfx.blocked(cam.position,strip)){
          q.read=true;
          say('顺子|那边……有一截布，挂在枪带上。',2.83,true)
       }
    }
 }
 function bridgePost(e,q){
   const d=hypot(q.x-e.x,q.z-e.z);
   if(d<12)return null;
   const end=pt(q.x,nav.floor(q.x,q.z)+1.68,q.z);
   for(const span of [11.86,10.18,8.42,6.55,4.93,3.84,2.93]){
       const x=e.x+(q.x-e.x)*span/d,z=e.z+(q.z-e.z)*span/d,y=nav.floor(x,z,e.y);
       if(!Number.isFinite(y)||abs(y-e.y)>.34||!nav.line(e.x,e.z,x,z,.39,e.y)||
          !nav.clear(x,z,y,.39)||!streets.free(x,z,.4))continue;
       const a=pt(x,y+1.54,z);
       if(!vfx?.blocked(a,end)&&clearShot(a,end))return {x,z}
   }
   return null
 }
 function hearBridge(){
    const q=task.bridgeCall;
    if(!q||q.heldBack&&q.answered||q.spokeAt!=null||steed.phase!=='tethered'||index||ramble.active||arrived)return;
    const calm=!shotCount&&!melee&&!threat&&!activeCombat&&!held('Aim')&&!held('Fire')&&
      !cleared&&!shard.flying&&!veil.pose&&!task.gateCall&&!ride&&!reload;
    if(GardenBridgeCall.answer(q,foes,clock,calm))
       ear.play('neigh',q,p,yaw,clock,{across:true,distant:true});
    const listening=calm&&guide.goal?.id===4&&!guide.mark&&ads<.15&&!evade&&
      !foes.some(e=>e.hp&&(e.warning||e.signal||e.alarm||e.inquiry));
    if(GardenBridgeCall.rider(q,clock,listening,captionTime>0))
       say('顺子|一声就应了。枣红，等我。',2.83)
 }
 function ai(dt){
    hearBridge();
    streets.tick(dt,fallenBoard);
    activeCombat=melee=threat=false;
    if(task.gateAnswer&&!task.knock&&!arrived&&!cleared&&goalDist()<=40){
       // The watch answers once from the west flank. Only the men who
       // actually hear it turn away. Raising a loaded gun is still visible.
       task.blockDelay=(task.blockDelay||0)+dt;
       if(task.blockDelay>(pack.firstRide?.helped?1.73:.62)){
         task.knock=clock;
         ear.play('watchBlock',GardenKnocker.source,p,yaw,clock);
         callOut('watchBlock',GardenKnocker.source);
         storyUI.toast('三下梆子　·　贴右边，慢走进门')
       }
    }
    GardenPatrol.relay(foes,clock,canReadHand,overChest);
    if(task.brokenLight)answerInDark();
    if(task.broken||task.fallenCall)GardenRanks.signal(foes,clock,canReadHand,changeCommand);
    if(task.fray&&!cleared&&!arrived)spareThread(task.fray,dt);
    if(task.thread&&!cleared&&!arrived){
      const q=task.thread;
      GardenPatrol.reunion(q,foes,clock,dt,{
         p,light:ramble.light,see:canSee,visible:seesClothHand,
         quiet:firstFile()&&!ride&&q.shots===shotCount&&handsClear()&&!leap.active&&!evade&&!veil.pose&&
            !shard.flying&&!task.flanked&&!pickup&&p.hp>0&&ads<.22,
         call:e=>ear.play('palmCall',e,p,yaw,clock)
      });
      const known=foes.find(e=>e.gateSign?.thread&&e.gateSign.giving);
      if(known&&!q.read&&known.gateSign.age>.26&&known.gateSign.age<2.42&&inViewOf(known)){
         q.read=true;
         say('顺子|那块布……是他伸手接的。',2.64,true)
      }
    }else if(task.id===0&&!cleared&&!arrived&&(firstFile()||task.gateCall)){
      GardenPatrol.hail(task,foes,clock,dt,{
        p,quiet:firstFile()&&!ride&&!shotCount&&handsClear()&&!leap.active&&!evade&&!veil.pose&&
          !bandage&&!shard.flying&&p.hp>36&&!task.flanked,
        low:crouch,still:p.speed<.27,
        settling:!looseRein&&!forwardInput()&&!sideInput(),
        see:canSee,visible:canReadHand,
        call:e=>ear.play('halt',e,p,yaw,clock)
      })
    }
    if(task.id===0&&task.gateCall){
       GardenPatrol.watchDoor(task,foes,clock,dt,GardenSideDoors,canReadHand,(e,gate)=>{
          const a=pt(e.x,e.y+1.56-.2*e.cover,e.z),b=pt(gate.x,nav.floor(gate.x,gate.z,e.y)+1.2,gate.z);
          return !vfx.blocked(a,b)&&clearShot(a,b)
       },streets.frames)
    }
    const running=task.siegeMode==='gallop'||task.siegeMode==='push';
    const slipping=task.siegeMode==='slip';
    const scout=!arrived&&!cleared&&!lastStand&&!ride&&!leg&&!task.watch&&!task.dark&&!silent&&!running&&!slipping&&!task.command;
    comrade.plan(foes,clock,scout,firedAt);
    if(scout){
       const moving=cornerWatch.plan(foes,clock,options.difficulty,fileCover.watcher(clock));
       if(moving&&vfx?.smoke>0)fileCover.powder(moving,foes,clock,vfx.blocked,canReadHand)
    }
    const loud=clock-firedAt<1.35&&(!task.dark||firedAt>task.darkAt);
    if(task.recognise>0){
      task.recognise=loud||held('Aim')||held('Fire')||p.speed>1.72||bash||evade||
        leap.active||crouch||veil.pose||task.watch||running||slipping||lastStand||timer!=null?
        0:max(0,task.recognise-dt)
    }
    for(let e of foes){
       const scanning=e.onBeat&&e.hp&&!e.alarm&&!e.stun&&!e.street;
       const checking=e.atLoot&&e.hp&&!e.alarm&&!e.stun&&!e.street&&e.lookBack;
       const eyeTurn=e.bridgeTurn||(scanning?e.beatYaw||0:checking?.yaw||0);
       if(!e.bridgeEar&&e.bridgeTurn)GardenBridgeCall.look(e,0,dt);
       if(!scanning)e.beatYaw=0;
       e.onBeat=false;e.bounding=false;e.atLoot=false;e.palm=null;
       // Use the pose on the last rendered frame for hearing and
       // sight. While tracing a print the knees are still bent. A
       // long frame must not briefly stand him up before his turn.
       if(e.stoop&&!(e.inquiry?.trail&&e.inquiry.phase==='inspect'))
          e.stoop=max(0,e.stoop-dt*3.64);
       e.fire=max(0,e.fire-dt*3.95);e.stun=max(0,e.stun-dt);
       if(e.bridgeEar&&(!e.hp||shotCount||e.alarm||e.stun||e.inquiry||e.gateSign||e.attention||
          task.gateCall||e.ranks||e.buddy||e.tarry||e.street||e.reload||e.bash))
          GardenBridgeCall.clear(e);
       if(!e.hp){
          e.relief=null;
          if(e.departure!=null)shunts(e,dt);
          else{
            e.die+=dt;
            if(e.wounded)comrade.slide(e,clock,dt);
          }
          continue
       }
       seePalm(e,dt);
       if(e.tarry&&hesitate(e,dt))continue;
       if(e.ranks&&GardenRanks.turn(e,dt,clock,GardenPatrol)){
          e.dist=dist(p,e.x,e.z);e.clear=canSee(e);e.check=0;
          if(e.reload)GardenMercy.reload(e,dt);
          else e.trigger=max(1.36,e.trigger-dt);
          if(e.alarm&&e.clear)activeCombat=true;
          continue
       }
       if(e.buddy){
          e.dist=dist(p,e.x,e.z);e.clear=canSee(e);e.check=0;
          const covered=target===e&&held('Aim')&&ads>.54&&!boreObstructed;
          if(comrade.tick(e,p,clock,dt,infantryStep,covered)){
            comrade.call(e,foes,clock);
            if(e.alarm&&e.clear)activeCombat=true;
            continue
          }
       }
       if(GardenPatrol.duck(e,clock)){
          e.dist=dist(p,e.x,e.z);e.check=0;
          e.trigger=max(e.trigger,warningTime()+.34);
          continue
       }
       if(e.approach==='waiting'){
         if(clock>=e.nextEntry){
           if(clock-e.issue>4.25){e.hp=0;e.die=3;continue}
           entryLine(e,false);
           if(e.inbound&&e.approach!=='waiting'){
              e.inbound=false;
              const report=e.search||[p.x,p.z];
              listen(e,'gun',{x:report[0],z:report[1]})
           }
         }
         if(e.approach==='waiting')continue
       }
       if(GardenPatrol.attend(e,clock,dt)){
          e.dist=dist(p,e.x,e.z);e.clear=canSee(e);e.check=0;continue
       }
       if(e.relief&&(!scout||e.stun||e.bash||e.signal||e.inquiry||e.trace||e.street||e.retreat))relief.finish(e,clock);
       // Posts and free patrolmen both load, but their hands advance
       // on different branches. Emit this beat once per actual discharge.
       if(e.reload>0&&e.reload<=rammerBeat&&e.rammed!==e.fired){
         e.rammed=e.fired;ear.play('rammer',e,p,yaw,clock)
       }
       if(!scout&&e.trace)cornerWatch.cancel(e);
       if((e.doubt||e.retreat)&&(!scout||e.stun||!e.reload))GardenMercy.cancel(e);
       if(yieldAtDoor(e,dt))continue;
       if(!e.inquiry&&!e.trace&&streets.update(e,dt,p,foes,clock,infantryStep,fromPost,overChest))continue;
       e.dist=dist(p,e.x,e.z);
       const checked=(e.check-=dt)<=0;
       if(checked){e.clear=canSee(e);e.check=e.dist<25?.086:.22}
       // A cloud expands across a whole file between two expensive
       // scenery checks. Retire a clear line immediately, before the
       // next man in the file can inherit a false firing warning.
       else if(e.clear&&vfx?.smoke>0&&vfx.blocked(p,e)){e.clear=false;e.check=0}
       if(e.flank>0){
          e.flank=max(0,e.flank-dt);e.clear=false;e.check=0;
          if(e.dist<4.2)e.flank=0
       }
       const dark=task.dark||silent,torch=task.device==='lamp'&&signals.aim?.hp||task.obj==='fuse'&&!task.extinguished;
       let light=ramble.active&&!ramble.trial&&!dark?ramble.light:
          GardenDay.light(chapter,dark,torch,torch?goalDist():0);
       const facing=norm(atan2(p.x-e.x,p.z-e.z)-e.dir-eyeTurn);
       let watching=e.alarm||e.alertUntil>clock;
       if(nightRound()&&GardenRamble.bearer(e,task.id))
          light=GardenRamble.nightSight(e,actors.lightAt(e.unit,p),watching,light);
       // Close patrols in hard mode notice a moving silhouette in
       // direct light. Turning aside or holding still is enough to pass.
       const crossingLamp=options.difficulty===2&&!ride&&crouch&&p.speed>1.2&&e.dist<5.7&&
         light>.31&&abs(facing)<.63&&e.role!=='looting'&&!(e.drawnTo>clock)&&!vfx.blocked(p,e);
       const cautious=unarmed()&&!loud&&!crossingLamp;
       if(task.id===169&&task.watch?.listens(e,dt,{
         safe:cautious&&!ride&&crouch&&(!veil.pose||veil.pose==='bow')&&!(e.drawnTo>clock),
         bow:veil.pose==='bow',still:p.speed<.21
       })){
         e.alarm=false;e.alertUntil=e.searchTime=e.identifyUntil=0;
         e.move=e.strafe=0;e.bound=e.search=null;e.notice=0;
         lowerGun(e);
         const g=task.watch;
         GardenPatrol.face(e,atan2(p.x-e.x,p.z-e.z)+(1-g.show)*.43,dt,3.8);
         e.cover=.67*g.wrap*(1-g.show);
         continue
       }
       if(e.echo){
          const toward=held('Aim')&&ads>.45&&abs(norm(bearing(e.x-p.x,e.z-p.z)-yaw))<.245&&
             abs(pitch-atan2(eye()-chest(e),max(e.dist,1)))<.248;
          if(GardenLookout.watch(e,p,clock,dt,facing,handsClear(),toward,canSee,distantCall)){
             const q=e.echo;
             lowerGun(e);e.notice=0;
             if(GardenLookout.approach(e,foes,nav,streets,clock,dt,infantryStep))continue;
             GardenPatrol.stop(e);
             if(clock>=q.from)GardenPatrol.face(e,q.look,dt,q.state==='search'?2.38:3.08);
             e.cover+=ease((e.street&&!e.street.opened?.66:.06)-e.cover,5.6,dt);
             continue
          }
          watching=e.alarm||e.alertUntil>clock
       }
       const pass=outsidePost()?GardenRamble.passage(e,clock,dt,facing,cautious,ride,options.difficulty,
           handsClear()&&clock-firedAt>8&&!veil.pose&&!veil.hidden&&!evade&&!leap.active,light):0;
       if(pass===2){
         GardenPatrol.stop(e);lowerGun(e);e.notice=0;
         GardenPatrol.face(e,atan2(p.x-e.x,p.z-e.z),dt,3.25);
         e.cover+=ease(-e.cover,5.6,dt);continue
       }
       // A file that sees him stop should allow the rest of the
       // gesture. The call itself expires. Moving on, raising a weapon,
       // and a shot already committed all retain their ordinary response.
       if(e.gateSign?.waiting&&e.clear&&!e.sighted){
         lowerGun(e);e.trigger=max(e.trigger,2.07);
         if(e.gateSign.atDoor){
            GardenPatrol.stop(e);
            GardenPatrol.face(e,atan2(p.x-e.x,p.z-e.z),dt,3.57);
            continue
         }
       }
       if(e.gateSign?.elapsed>=0&&e.clear){
         // Honour the pause while the man can see the lowered weapon.
         // In particular this does not stop a ball already in flight.
         const sign=e.gateSign;
         GardenPatrol.stop(e);lowerGun(e);
         e.alarm=false;e.alertUntil=e.identifyUntil=e.notice=0;
         e.search=null;e.trigger=max(1.94,e.trigger);
         const turn=sign.giving?min(.46,sign.elapsed*.094)*(sign.back?-.5:1):
           e.side*.56*min(1,sign.elapsed*.68);
         // After the wave, go back to watching the arch, not the
         // traveller's back. The gate remains open while he walks.
         const arch=sign.thread&&sign.age>2.8;
         const door=atan2(669-e.x,1215-e.z)+e.side*.18;
         const toYou=atan2(p.x-e.x,p.z-e.z);
         // A small turn as the rider passes, without following him
         // through a half turn or leaving the post unguarded.
         const glance=sign.near==null?0:clamp(norm(toYou-door),-.68,.68)*
            min(1,sign.near/.42,(2.25-sign.near)/.62);
         GardenPatrol.face(e,arch?door+glance:toYou+turn,dt,arch?1.62:3.6);
         e.cover+=ease((sign.giving?.06:.38)-e.cover,5.3,dt);
         continue
       }
       const reveal=!cautious||watching;
       // A clink is no cover for physically brushing past the listener.
       const passingBoots=inquiry.behind(e,clock,facing,cautious&&crouch&&!ride&&
          p.speed>.27&&p.speed<2.25&&!ramble.active&&options.difficulty!==2);
       const followingTrail=cautious&&crouch&&!ride&&!ramble.active&&options.difficulty!==2&&
          !held('Fire')&&!held('Aim')&&p.speed<2.25&&inquiry.atWork(e,clock,facing);
       const turning=followingTrail||e.drawnTo>clock&&cautious&&(!ramble.active||ramble.trial||e.dist>1.33);
       const pane=cautious&&!watching&&nightRound()&&ramble.shade;
       const shade=pane&&e.dist<10?clamp((11-dist(p,pane.x,pane.z))/3.5,0,1):0;
       const suspicious=GardenPatrol.notice(e,dt,{
         visible:!pass&&cautious&&!ride&&e.clear&&!veil.pose&&!turning&&!task.watch&&e.role!=='looting'&&!task.dark&&
           !e.reload&&!e.stun,
         frontal:abs(facing)<(watching?.87:.59),moving:p.speed>.42,
         difficulty:options.difficulty,lit:light,known:watching,shade,gate:!index&&abs(p.x-669)<3.15
       });
       const recognised=e.alarm&&e.clear&&e.identifyUntil>clock&&abs(facing)<1.47&&!veil.pose&&!turning;
       const sees=GardenVigil.sees({role:e.role,d:e.dist,angle:facing,clear:e.clear,light,
         exposed:!cautious,difficulty:options.difficulty,hidden:!!pass||veil.hidden||turning||passingBoots,alert:watching});
       const detected=suspicious||recognised||(!checking||watching?sees:
          GardenPlunder.glimpse(e,dt,norm(facing+eyeTurn),sees,options.difficulty,p.speed));
       e.move=e.strafe=0;
       if(e.dist>145||arrived){relief.finish(e,clock);e.alarm=e.clear=false;e.bash=0;continue}
       if(e.bash>0&&(!e.clear||e.dist>3.25))GardenPatrol.recover(e,clock,options.difficulty,false);
       // Moving with loose powder takes both hands off the ramrod. A
       // hesitation costs at most one second, even during a long aim.
       if(!relief.moving(e))GardenMercy.reload(e,dt);
       if(veil.hidden&&e.dist<2.4&&!quietStones()&&veil.kick()){
         sound.play('impact');flinchSight=1;flinch=.7;e.stun=1.4;storyUI.toast('忍住，别动')
       }
       // A borrowed barricade blocks information in both directions.
       // A player lowering the weapon out of sight cannot cancel a plan.
       if(cautious&&!detected&&(!e.relief||e.clear&&abs(facing)<1.41)){
         e.yieldTime=(e.yieldTime||0)+dt;
         if(e.yieldTime>.72||veil.hidden||turning||!e.clear){e.alarm=false;e.warning=e.bash=0}
       }else e.yieldTime=0;
       // Some men are preoccupied. A lowered weapon and a bowed head give
       // them an excuse to look away. A patrol at arm's length still reacts.
       // An eye above a board can be spotted while the muzzle is still
       // buried in the wood. Finish the flanking step before firing.
       if(task.recognise&&detected&&!cautious&&!watching&&!e.alerted&&!e.inquiry&&
          !e.pathIn?.length&&!e.trace&&!e.reload&&!e.stun&&e.dist>13&&e.role==='patrol'){
         e.inspectFor=(e.inspectFor||0)+dt;
         e.notice=max(e.notice,min(.55,e.inspectFor*.28));
         GardenPatrol.stop(e);
         GardenPatrol.face(e,atan2(p.x-e.x,p.z-e.z),dt,2.64);
         continue
       }
       const glimpse=detected&&e.trace?.stage==='round'&&e.dist>4.6&&
         !clearShot(pt(e.x,e.y+1.33,e.z),pt(p.x,eye()-.21,p.z));
       if(detected&&!glimpse&&(recognised||suspicious||!cautious||e.role!=='looting'&&(task.id+e.idx)%7!==3)){
         if(!e.alarm){
           // Accept the foot he already moved when he turned for a look.
           // Going back to the box first would make him face away twice.
           if(checking){
              e.dir=norm(e.dir+checking.body);e.backStep=0;
              e.turnTail={face:checking.face,rise:checking.rise};e.lookBack=null
           }
           const posted=!e.pathIn?.length&&!wave&&index>0;
           const firstWarning=firstFile()&&!e.alerted;
           const approach=ramble.active&&storyUI.touching?5.85:4.85;
           // The two sentries behind the duty room do not belong to
           // the first rank at the gate. Once one heard his own side fire,
           // skip the extra time to dress that rank. Keep the entire
           // cocking warning and the time to answer before the shot.
           const ready=e.east&&e.earOpen>clock;
           const delay=ready?(storyUI.touching?4.82:4.07):(loud?3.35:approach)+e.idx*.41;
           const raise=(firstWarning?delay:posted?(running?1.06:1.26)+.13*e.idx:1.52+.19*e.idx)+
             (options.difficulty===0?.53:0);
           if(!e.alerted&&posted&&!e.reload&&!e.stun&&(!leg||signals.aim?.hp)&&!task.dark)e.trigger=raise;
           else e.trigger=max(e.trigger,raise);
           e.alarm=e.alerted=true;
           e.raisedAt=clock;e.firstSpan=firstWarning?e.trigger:0;
           if(!task.watch&&GardenPatrol.point(e,foes,p,clock,canReadHand))ear.play('rally',e,p,yaw,clock);
         }
         if(!cautious||suspicious)e.identifyUntil=clock+3.15;
         if(!scout||checked||!e.search)e.search=[p.x,p.z];
         if(scout&&checked)cornerWatch.remember(e,p,eye(),clock);
         leaveColumn(e);
         e.searchTime=clock+5.3;e.hidden=0;e.pathIn=null
       }
       if(e.bridgeEar&&GardenBridgeCall.listen(e,clock,dt,GardenPatrol,bridgePost,infantryStep))continue;
       if(e.listenAcross&&GardenPatrol.listenAcross(e,clock,dt))continue;
       if(e.strideOut&&plantAtColumn(e,dt))continue;
       if(e.trace&&cornerWatch.tick(e,clock,dt,infantryStep))continue;
       if(e.inspectBody&&ramble.active&&!ramble.trial&&clock>=e.searchTime)e.inspectBody=false;
       if(e.exam&&GardenInspection.check(e,clock,dt,infantryStep))continue;
       if((ride||e.passing)&&horsePass.tick(e,p,foes,clock,dt,infantryStep,nav,streets,
          ride&&!lastStand&&!arrived&&!task.watch&&!steed.motion)){
          if(e.alarm){
             e.trigger=max(e.trigger,1.34);
             if(e.clear)activeCombat=true
          }
          continue
       }
       if(GardenPatrol.feel(e,clock,dt))continue;
       if(e.inquiry&&inquiry.tick(e,clock,dt,infantryStep)){
          if(e.inquiry?.lamp)mindLight(e);
          if(e.turnSound)ear.moved(e,p,yaw,clock);
          continue
       }
       if(e.stun){
          // A held block must not suddenly zoom the gun when the
          // opponent staggers. The player can still turn away.
          if(e===checkedBlow&&retaliate&&canReachStock(e))activeCombat=melee=true;
          e.bash=0;e.bound=null;continue
       }
       if(e.alarm&&e.clear){activeCombat=true;melee||=e.dist<(ride?3.53:2.90)}
       if(scout&&e.reload&&GardenMercy.tick(e,p,foes,nav,streets,dt,clock,
          GardenMercy.exposed(e)&&underGuard(e),infantryStep,canReadHand,options.difficulty)){
         relief.finish(e,clock);continue
       }
       if(e.relief){
         if(!e.alarm||e.clear&&e.dist<3.65)relief.finish(e,clock);
         else if(relief.tick(e,foes,clock,dt,infantryStep))continue
       }
       if(e.signal){
          GardenPatrol.stop(e);
          GardenPatrol.face(e,atan2(e.signal.x-e.x,e.signal.z-e.z),dt,4);
          e.cover+=ease(-e.cover,7,dt);continue
       }
       if(!e.alarm||!e.clear){
          if(fileCover.hold(e,clock,dt))continue;
          if(e.bound){
            if(e.alarm&&e.dist>3.25&&clock<e.bound.until&&moveToPost(e,dt))continue;
            e.bound=null
          }
          if(e.reload)continue;
          if(e.notice>.12&&cautious&&!turning&&e.clear&&!veil.pose){
            GardenPatrol.face(e,atan2(p.x-e.x,p.z-e.z),dt,3.2);continue
          }
          if(e.alarm&&!e.clear){e.hidden+=dt;if(e.hidden>2.7)e.alarm=false}
          if(scout&&!e.clear&&e.sighting&&e.sighting.ref===e.search&&clock-e.sighting.t<.52&&!(e.traceAfter>clock)){
            GardenPatrol.stop(e);continue
          }
          if(!e.clear&&!vfx.blocked(p,e)&&goalDist()<9){
            // Cut off the exit. Stay in the scene when the player slips by.
            e.watchGate=(e.watchGate||0)+dt;
            if(e.watchGate>13&&near&&!running){standDown(e,false);continue}
            if(e.dist<25&&reveal&&e.watchGate>.55){
              const aim=dist(e,task.x,task.z)<1.66&&e.searchTime>clock&&e.search?e.search:[task.x,task.z];
              if(e.blocked>1.1){e.blocked=0;e.side*=-1;e.pathIn=null}
              infantryStep(e,...aim,1.94,dt);continue
            }
          }else e.watchGate=0;
          if(e.pathIn?.length){
            e.reserve-=dt;
            if(e.reserve<=0){
              if(infantryStep(e,...e.pathIn[0],wave?3.22:2.56,dt)||e.blocked>1.27){
                e.pathIn.shift();e.blocked=0
              }
            }
            continue
          }
          if(task.watch?.actor===e&&task.watch.still&&!watching){
            const g=task.watch;
            e.dir=turn(e.dir,atan2(p.x-e.x,p.z-e.z)+(1-g.show)*.67,1-exp(-dt*4.7));
            e.cover=.67*g.wrap*(1-g.show);
            continue
          }
          if(e.search&&clock<e.searchTime){
            if(GardenPatrol.checkEdge(e,clock,dt,infantryStep,nav,streets,shelter.footRoom)){
               if(e.turnSound)ear.moved(e,p,yaw,clock);
               continue
            }
            if(dist(e,...e.search)>(e.inspectBody?1.89:3.05)&&e.blocked<.72&&
               (e.order!=='watch'&&e.order!=='support'||e.inspectBody||e.drawnTo>clock)){
              infantryStep(e,...e.search,1.85,dt)
            }else GardenPatrol.face(e,atan2(e.search[0]-e.x,e.search[1]-e.z)+sin(e.pattern+clock*1.65)*.38,dt,3.8);
            if(e.turnSound)ear.moved(e,p,yaw,clock);
            continue
          }
          if(GardenPatrol.lastLook(e,clock,dt))continue;
          if(e.role==='looting'){
            if(!watching&&GardenPlunder.rejoin(e,clock,dt,infantryStep,nav,streets))continue;
            if(raiders.checkPost(e,dt,clock,infantryStep))continue;
            if(e.role!=='looting'){wander(e,dt);continue}
            if(!watching&&GardenPlunder.back(e,dt,clock,infantryStep))continue;
            e.atLoot=!watching;
            e.cover=.53+.31*sin(clock*1.95+e.pattern);
            e.dir=turn(e.dir,e.caseDir??e.watch+1.88,1-exp(-dt*2.6));
          }else if(e.street){
            // After stepping out of cover, turn back to the approach.
            // Otherwise the two sentries end up staring at each other.
            const {s,c}=e.street.q;
            GardenPatrol.face(e,atan2(s,c)+.26*sin(clock*1.1+e.pattern),dt,3.8)
          }else wander(e,dt);
          continue
       }
       // Keep the stock on the chosen line once the trigger is committed.
       const watch=e.sighted||p;
       if(e.balanceAt>clock){
         e.cover+=ease(.29-e.cover,5,dt);
         GardenPatrol.face(e,atan2(watch.x-e.x,watch.z-e.z),dt,2.48);
         e.trigger=max(1.19,1.19+e.balanceAt-clock);
         continue
       }
       if(pinned(e)){
         e.cover+=ease(.95-e.cover,9,dt);e.bound=null;continue
       }
       if(moveToPost(e,dt))continue;
       const towards=e.bash&&e.swing?e.swing.angle:atan2(watch.x-e.x,watch.z-e.z);
       GardenPatrol.face(e,towards,dt,e.reload?1.65:5.8);
       e.hidden=0;
       if(!e.reload&&!(e.setFeet>clock))e.trigger-=dt;
       if(e.bash>0){
         const before=e.bash;e.bash+=dt/1.25;threat=true;e.move=0;
         if(before<.34&&e.bash>=.34)GardenPatrol.commit(e,p);
         if(before<.74&&e.bash>=.74&&e.dist<2.9&&GardenPatrol.connects(e,p,ride)&&
            !GardenInspection.underStock(e,p,veil,ride,resting?.first)&&canSee(e)){
           const faces=abs(norm(bearing(e.x-p.x,e.z-p.z)-yaw))<1.16;
           if(faces&&parry>.4){
             e.remembered??='parry';retaliate=answerSpan=perfect>0?1.72:1.11;checkedBlow=e;e.stun=retaliate;
             GardenPatrol.recover(e,clock,options.difficulty,true);
             hands=-1;sound.play('block')
           }else hurt(e,23);
         }
         if(e.bash>=1)GardenPatrol.recover(e,clock,options.difficulty,false);
         continue
       }
       if(e.dist<2.18&&e.trigger<1.18&&!e.reload){
          if(foes.some(o=>o!==e&&o.hp&&o.bash>0&&o.bash<.87)){
             e.trigger=1.51;continue
          }
          e.swing=null;e.bash=.001;e.trigger=2.83;threat=true;continue
       }
       const brace=!e.warning&&!e.reload&&!e.bound&&(e.order==='support'||e.rifle)&&e.trigger>.65;
       e.cover+=ease((brace?.65:0)-e.cover,6,dt)
    }
    for(const e of foes){
      const loading=progressOf(e);
      e.unit.drill(e,loading,dt,e.buddy?comrade.drill(e):null);
      gardenLoadRest(e,loading,dt,foes,roomToLoad);
      // A man in the middle of a swing can step across a musket's
      // sight before it fires. His file mate holds fire and covers
      // the approach until the pair have broken apart.
      const held=e.hp&&e.alarm&&e.clear&&e.dist>3.24&&foes.some(o=>
        o!==e&&o.hp&&o.dist<2.92&&(o.bash||o.balanceAt>clock)&&
        (o.dist<1.9||abs((o.x-p.x)*(p.z-e.z)-(o.z-p.z)*(p.x-e.x))<1.22*e.dist));
      if(held){
        if(!e.holdFire)lowerGun(e);
        e.trigger=max(e.trigger,1.29);
        e.holdFire=true
      }else e.holdFire=false
    }
    for(const e of rearGuard)if(e.departure!=null)e.unit.drill(e,0,dt);
    fileCover.tick(foes,p,clock,dt,canReadHand,canSee,coverWord);
    fileCover.overSmoke(foes,clock,dt,currentCall,coverWord);
    const asking=target&&held('Aim')&&ads>.53&&queued<clock&&!held('Fire')&&
       !boreObstructed&&!evade&&!leap.air&&!melee&&!bash&&p.speed<1.2?manUnderSight():null;
    intercession.tick(foes,asking,options.difficulty,clock,dt,firedAt,
       firstFile()&&!cleared&&!arrived&&!lastStand&&!ride&&!leg&&!task.dark&&!task.watch&&!range.active&&!silent);
    for(const e of foes)if(e.checkFire){
       if(e.warning)lowerGun(e);
       e.trigger=max(e.trigger,1.07)
    }
    fireLine();
 }
 function acquire(dt){
    // F steadies hands. It has no authority over the direction of view.
    lock=null;
    const obj=signals.aim;
    if(obj?.hp){
       obj.dist=dist(p,obj.x,obj.z);
       obj.clear=!(obj.masked>clock)&&obj.dist<64&&obj.dist>.53&&!vfx.blocked(p,obj)&&clearShot(pt(p.x,eye(),p.z),pt(obj.x,obj.y,obj.z));
    }
    const parrying=held('Aim')&&melee&&!bash&&!handsFull()&&clock>queued;
    parry+=ease(+parrying-parry,18,dt);
    if(!parrying&&parry<.001)parry=0;
    if(parrying&&reload)interrupt('格挡');
    if(deferredLoad&&!parrying&&parry<.15&&!bash){deferredLoad=false;load()}
    const raising=held('Aim')&&!melee&&!reload&&!bash&&shield<=0&&!handsFull();
    ads+=ease(+raising-ads,raising?10.8:14,dt);
    if(!raising&&ads<.001)ads=0;
    const steady=raising&&!leap.air&&p.speed<.4&&clock-firedAt>.42;
    braced+=ease(+steady-braced,steady?3.6:13,dt);
    stance+=ease((crouch?.59:ride?1.2:1)-stance,9.2,dt);
    aimed=raising&&held('KeyF');
    if(!ads||!options.wideSight||cam.aspect>=.76)breathZoom=0;
    else{
      breathZoom+=ease(+aimed-breathZoom,12.4,dt/max(.45,concentration.rate));
      if(abs(+aimed-breathZoom)<.002)breathZoom=+aimed
    }
 }
 const inspecting=()=>mode==='play'&&!activeCombat&&(
   (ready||arrived&&!gliding())&&task.obj!=='royal'&&!pickup);
 function atKeg(){
    if(mode!=='play'||!fps||!field.keg||held('Aim')||held('Fire')||ads||reload||
       bash||bandage||parry||steed.motion||leap.air||evade||bond.action)return 0;
    const k=task.cutAt!=null?clamp((.456-clock+task.cutAt)/.327,0,1):clamp(interact/.34,0,1);
    return k*k*(3-2*k)
 }
 let bankLook=0;
 const saddleSight=makeSaddleSight(T,shotReach);
 const ridingEye=pt(),ridingMuzzle=pt();
 function camera(dt,snap=false){
    actors.clearCoat();
    if(snap||fps||!ride||steed.motion||mode!=='play'||kneeling||arrived||pickup)saddleSight.clear();
    if(steed.motion){steed.view();return}
    if(kneeling&&atFlank&&mode==='play'){
      pillion.kneel(cam,steed.horse,atFlank,royal.mountProgress,+!fps,!options.bob);
      return
    }
    // Let the eye settle when leaving the saddle to inspect an alley. During
    // aiming use the exact shooting origin, including crouch and horse cover.
    const h=eye()-p.y;
    if(snap||mode!=='play'||gunRest.moving||ads>.04||held('Fire')||leap.air||pickup)seatDelta=0;
    else seatDelta=clamp(seatDelta+seatEye-h,-.76,.76)*exp(-dt*7.6);
    seatEye=h;
    let theta=yaw,tilt=pitch,arm=4.65,off=.82,pivot=pt(p.x,eye()+seatDelta+.22,p.z);
    if(mode==='intro'){theta=-.31+sin(clock*.22)*.12;tilt=.062;arm=6.8;off=-.9}
    if(mode==='won'){theta=0;tilt=.11;arm=7.3;off=0}
    if(mode==='lost'){tilt=.38;arm=5.9}
    if(pickup>0&&mode!=='lost'){pillion.view(cam,p,pickup);return}
    const first=fps&&mode==='play'&&!pickup;
    let castView=0;
    if(!first&&mode==='play'&&saddleLine.active&&options.bob&&!held('Fire')&&!held('Aim')){
       if(saddleLine.pin){
          // A little parallax lets us see both ends of the line. The
          // existing boom sweep still owns clearance from posts and roofs.
          const t=saddleLine.age;
          const ramp=u=>(u=clamp(u,0,1),u*u*(3-2*u));
          if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
             const across=abs(norm(yaw-bearing(saddleLine.pin.x-p.x,saddleLine.pin.z-p.z)));
             castView=ramp(t/.326)*ramp((.77-t)/.262)*ramp((.57-across)/.3);
             const narrow=cam.aspect<.81;
             pivot.y+=.136*castView;
             tilt+=clamp(.456-tilt,-.115,.248)*castView;
             arm-=(narrow?.84:1.41)*castView;
             off+=(narrow?.64:1.61)*castView
          }
       }else{
          // Dip the shoulder view just enough to keep the slung stock in
          // frame. This changes neither yaw nor the player's chosen pitch.
          const reach=saddleLine.swing();
          pivot.y-=.34*reach;tilt+=clamp(.36-tilt,0,.217)*reach;
          off+=(saddleLine.side*.91-off)*reach*.32
       }
    }
    const shotAge=clock-firedAt,rifle=weapon==='rifle';
    const recoil=shotAge<.42?sin(shotAge*(rifle?19:23))*exp(-shotAge*10.8):0;
    const kick=options.bob*(options.fx?1:.25)*recoil*(.6+.4*stance)*(1-.24*ads);
    if(first&&ads>.1&&!lock&&options.bob&&!melee){
       // At a thin edge the last centimetres matter. A planted player
       // with steady aim can settle the whole rifle. Apply this even on
       // empty ground. No target, range or visibility information here.
       const supported=!ride&&options.difficulty!==2&&(options.steadyAim===1||
         GardenMusket.slowAim(options.steadyAim,options.difficulty,storyUI.touching,aimed));
       const planted=supported?clamp((braced-.46)/.418,0,1):0;
       const sway=(1-planted*planted*(3-2*planted))*(aimed?.24:1)*(1-.55*braced)*
         ads*(.0055+min(.007,p.speed*.0012))*(crouch?.56:1);
       theta+=sin(clock*1.79)*sway;tilt+=sin(clock*2.86)*sway*.76
    }
    // Keep a low shoulder camera above both bodies. The shooting view
    // is free as soon as the player lifts their head or draws a weapon.
    if(!first&&mode==='play'&&veil.pose==='fallen'&&!held('Fire')&&!held('Aim')){
      tilt=max(.184,tilt);pivot.y=max(pivot.y,p.y+.612)
    }
    // His hand can tug at the rider's coat, but a shiver or a cough
    // must not divert a shot the player has lined up.
    if(taken&&options.bob)theta+=(held('Aim')||held('Fire')?0:royal.turn)+(guarding()?.19*royal.side:0);
    if(veil.pose==='bow'&&first)tilt+=.14+.15*veil.knee+.84*veil.dip;
    if(ride&&options.bob){tilt-=.146*bond.buck+bond.bob;theta+=.035*bond.buck}
    tilt-=kick*(rifle?.055:.043);
    theta+=kick*(rifle?.006:.003)*impactOffset;
    const framingDog=!first&&ramble.active&&mode==='play'&&!ride&&!activeCombat&&!held('Aim')&&!held('Fire')&&
      !threat&&!evade&&!leap.active&&options.bob&&!ferry.active;
    const palm=framingDog&&greetingDog();
    if(!framingDog||snap)bankLook=0;
    else if(palm||bankLook){
      const weight=palm&&!matchMedia('(prefers-reduced-motion: reduce)').matches?palm.weight:0;
      bankLook+=ease(weight-bankLook,weight>bankLook?5.9:7.3,dt);
      if(bankLook<.003&&!weight)bankLook=0
    }
    if(bankLook){
      // Look around Shunzi's shoulder only while his palm is open.
      // Continue using the normal boom limits for trees and walls.
      pivot.x+=sin(theta)*.412*bankLook;pivot.z-=cos(theta)*.412*bankLook;
      pivot.y-=.481*bankLook;arm-=2.81*bankLook;off+=.994*bankLook;
      tilt=tilt*(1-.65*bankLook)+.142*bankLook
    }
    if(first){
      const bob=options.bob*((leap.air?0:.022*sin(hStep*2)*min(1,p.speed*.3))-.104*leap.bend-.064*leap.fold);
      const height=eye()-(hurtBadly()?.36:0)+seatDelta+bob-evade*.39-shieldPose*.29;
      cam.position.set(p.x,max(p.y+.15,height),p.z);tilt+=shieldPose*.052;boom=0;
      if(dip.depth){
         if(veil.pose==='water')cam.position.y=p.y+1.06;
         dip.place(cam.position,.124)
      }
      // Peer past the horse's neck while inspecting a clue or reaching down.
      // Return to the shooting line for any combat or freely aimed shot.
      // While passing a dressing chest, let the gaze dip to the strip
      // over its clasp. Never steer the horse, or turn a free shot.
      const supply=task.linen&&field.bandages;
      const inspect=!!supply&&!manualPan&&!held('Aim')&&!held('Fire')&&!ads&&!reload&&!leap.air&&!activeCombat;
      if(inspect){
        const d=dist(p,supply.x,supply.z),a=bearing(supply.x-p.x,supply.z-p.z);
        const k=clamp((10-d)*.21,0,1)*clamp((d-1.4)*1.15,0,1)*clamp((.77-abs(norm(a-theta)))*2.31,0,1);
        theta=turn(theta,a-.072,k);
        tilt+=(atan2(cam.position.y-supply.y,d)-.028-tilt)*k
      }
      const closeLook=ride&&(inspecting()||inspect&&goalDist()<8.8)&&!held('Aim')&&!held('Fire')&&!melee;
      if(ride&&!closeLook){
        // Offset the eye towards the firing shoulder. Use the original point
        // of aim, keeping the sight and the actual shot on the same ray.
        // When looking down a steep bank the horse's ears come up
        // inside the sight. Lean over its neck, keeping the same aim.
        const down=clamp((tilt-.12)*3,0,1);
        const forward=clamp((1.35-abs(norm(theta-p.dir)))/.65,0,1)*(1-.62*ads*(1-down));
        const depth=clamp(lock?.dist||45,1.8,65);
        const aim=cam.position.clone().add(pt(sin(theta)*depth,-Math.tan(tilt)*depth,-cos(theta)*depth));
        const off=pt(cos(theta)*(.27+ads*.17+shieldPose*.24),.172+ads*.065+down*.082,sin(theta)*(.27+ads*.17+shieldPose*.24)).multiplyScalar(forward);
        if(off.length()>.001){
          const reach=max(0,nav.cameraReach(cam.position,cam.position.clone().add(off))-.03);
          off.setLength(min(off.length(),reach));
          // A clear line from the centre of the saddle is not necessarily
          // clear at shoulder height beside a window or a tree trunk.
          if(lock){
             const end=pt(lock.x,chest(lock)+.015,lock.z);
             if(!clearShot(cam.position.clone().add(off),end))off.setScalar(0)
          }
          cam.position.add(off);
          aim.sub(cam.position);theta=bearing(aim.x,aim.z);tilt=atan2(-aim.y,hypot(aim.x,aim.z))
        }
      }
      lean+=ease(+closeLook-lean,closeLook?7.2:16,dt);
      if(lean>.01&&!activeCombat&&!held('Fire')){
        const d=clamp(goalDist(),1.45,4);
        const aim=cam.position.clone().add(pt(sin(theta)*d,-Math.tan(tilt)*d,-cos(theta)*d));
        const off=pt(.69*cos(theta),.22,.69*sin(theta)).multiplyScalar(lean);
        const allowed=nav.cameraReach(cam.position,cam.position.clone().add(off));
        cam.position.add(off.setLength(min(off.length(),allowed)));
        aim.sub(cam.position);theta=bearing(aim.x,aim.z);tilt=atan2(-aim.y,hypot(aim.x,aim.z))
      }
    }else{
      if(dip.depth){
         if(veil.pose==='water')pivot.y=p.y+1.31;
         dip.place(pivot,.42);tilt=max(tilt,.784*dip.depth);
         off-=.49*dip.depth;arm-=1.23*dip.depth
      }
      const fwd=pt(sin(theta)*cos(tilt),-sin(tilt),-cos(theta)*cos(tilt));
      const ray=fwd.clone().multiplyScalar(-arm).add(pt(cos(theta)*off,0,sin(theta)*off));
      const desire=ray.length();ray.normalize();
      // Avoid lifting the shoulder camera through low hanging eaves. Raised
      // terraces are the main case where the enemy is far below the player.
      const overhead=mode==='play'&&p.y>2&&ray.y>.11&&!pickup?max(.92,(ride?.71:.68)/ray.y):desire;
      const limit=min(overhead,nav.cameraLimit(pivot,ray.clone().negate(),desire));
      const collision=ride||mode!=='play'?limit:steed.cameraLimit(pivot,ray,limit);
      boom=snap||!boom?collision:min(collision,boom+ease(collision-boom,7,dt));
      cam.position.copy(pivot).addScaledVector(ray,boom);
      if(castView){
         // Keep the eyelet close to its original place on screen as
         // we move out over the shoulder. Do not alter the player's yaw.
         theta-=(cam.aspect<.81?.203:.394)*castView
      }
      if(bankLook){
         const delta=pivot.clone().sub(cam.position);
         theta=turn(theta,bearing(delta.x,delta.z),bankLook);
         tilt+=(atan2(-delta.y,hypot(delta.x,delta.z))-tilt)*bankLook
      }
    }
    const viewObject=mode==='play'&&(first||task.evidence)&&arrived&&task.reading!=null&&!held('Fire')&&!held('Aim')&&!manualPan&&
        dist(p,task.x,task.z)>1.05;
    const sight=viewObject?clamp(min(clock-task.reading,delay)*(task.evidence?2.79:3.75),0,1):0;
    const inspected=task.evidence?(task.quickCut?+!!sight:sight*sight*(3-2*sight)):sight;
    const eyeContact=mode==='play'&&first&&task.watch?.show&&!held('Fire')&&!held('Aim')?task.watch.show:0;
    let conversation=0;
    if(eyeContact){
      const e=task.watch.actor,span=hypot(e.x-p.x,e.z-p.z);
      theta=turn(theta,bearing(e.x-p.x,e.z-p.z),eyeContact);
      tilt+=(atan2(cam.position.y-e.y-1.23,span)-tilt)*eyeContact;
      conversation=clamp(atan2(cam.aspect<1?1.13:.825,span)*360/PI,12,55)
    }
    if(inspected&&task.evidence){
      const {eye,centre}=task.evidence;
      cam.position.lerp(eye,inspected);
      theta=turn(theta,bearing(centre.x-cam.position.x,centre.z-cam.position.z),inspected);
      tilt+=(atan2(cam.position.y-centre.y,dist(cam.position,centre.x,centre.z))-tilt)*inspected;
      conversation=cam.aspect<.76?78:cam.aspect<1?64:54
    }else if(inspected){
      const span=dist(p,task.x,task.z);
      theta=turn(theta,bearing(task.x-p.x,task.z-p.z),inspected);
      tilt+=(atan2(cam.position.y-nav.floor(task.x,task.z)-(task.lockRead?.766:.912),span)-tilt)*inspected;
      conversation=clamp(atan2(cam.aspect<1?1.12:.46,span)*360/PI,14,57)
    }
    const tie=first&&!ride&&!held('Fire')&&!held('Aim')&&!reload&&crossingWatch.assisting;
    const binding=tie?.job==='bell'?tie.reach:0;
    const lift=tie?.job==='shelf'?tie.reach:0;
    if(lift){
      // Duck down to the near edge, keeping the door at the top of
      // the frame. This does not move the walking or shooting origin.
      cam.position.lerp(tie.eye,lift);
      const d=dist(cam.position,tie.centre.x,tie.centre.z);
      theta=turn(theta,bearing(tie.centre.x-cam.position.x,tie.centre.z-cam.position.z),lift);
      tilt+=(atan2(cam.position.y-tie.centre.y,d)-.16-tilt)*lift;
      conversation=cam.aspect<1?76:63
    }
    const lantern=signals.lamp;
    const pinch=lantern.attend(ready&&task.device==='lamp'?interact:0,
      first&&!ride&&!reload&&!held('Aim')&&!held('Fire')&&ads<.04&&!bandage&&!bash&&!evade&&!steed.motion&&!bond.action);
    if(pinch){
      cam.position.lerp(lantern.eye,pinch);
      const point=lantern.centre,span=dist(cam.position,point.x,point.z);
      theta=turn(theta,bearing(point.x-cam.position.x,point.z-cam.position.z),pinch);
      tilt+=(atan2(cam.position.y-point.y,span)-tilt)*pinch;
      conversation=cam.aspect<.74?78:cam.aspect<1?69:57
    }
    const clipping=atKeg();
    if(clipping){
      const {eye,centre}=cam.aspect<.82?field.keg.narrow:field.keg.wide;
      cam.position.lerp(eye,clipping);
      const span=dist(cam.position,centre.x,centre.z);
      theta=turn(theta,bearing(centre.x-cam.position.x,centre.z-cam.position.z),clipping);
      tilt+=(atan2(cam.position.y-centre.y,span)-tilt)*clipping;
      conversation=cam.aspect<.82?69:cam.aspect<1?63:47
    }
    if(binding){
      const span=dist(p,tie.x,tie.z),level=atan2(cam.position.y-tie.y,span);
      theta=turn(theta,bearing(tie.x-p.x,tie.z-p.z),binding);
      tilt+=(level+.024-tilt)*binding;
      conversation=clamp(atan2(cam.aspect<1?.56:.39,hypot(span,cam.position.y-tie.y))*360/PI,15,59)
    }
    let lake=0;
    if(mode==='play'&&arrived&&task.facingLake!=null&&ford.island&&!held('Aim')&&!held('Fire')&&ads<.05){
      // The bell stays on the path. Look across the real lake, just
      // past the strike, then widen enough to see the water kick up.
      const t=clock-task.facingLake,point=ford.island.point;
      const fade=u=>(u=clamp(u,0,1),u*u*(3-2*u));
      const turnTo=task.quickCut?+(t>.731):fade((t-.385)/.867);
      const widen=task.quickCut?0:fade((t-2.23)/.79);
      const d=dist(cam.position,point.x,point.z);
      theta=turn(theta,bearing(point.x-cam.position.x,point.z-cam.position.z),turnTo);
      tilt+=(atan2(cam.position.y-point.y,d)+.036*widen-tilt)*turnTo;
      lake=task.quickCut?turnTo:fade((t-.879)/.583);
      conversation=(task.quickCut?14.6:7.86+16.25*widen)*max(1,.922/cam.aspect)
    }
    // A child's higher viewpoint lasts for this answer alone. It never
    // changes the actor, the position of a shot, or the stored direction.
    const high=backOnHisShoulders();
    if(high)cam.position.y+=high*(first?.72:1.14);
    const respond=mode==='play'&&options.bob&&options.fx;
    // The kick starts after this shot. Keep the actual fire path,
    // including any intervening timber, and don't move a miss onto a man.
    const heldKick=secondPress?.kick&&drawingSteady();
    const joltNow=heldKick||elapsed===damage&&simultaneousShot()?0:flinch;
    const aimKick=joltNow*flinchSight;
    const tiltOnStone=veil.pose==='fallen'&&stoneBeside();
    // Stay low enough to see the boots without putting the paving
    // on a diagonal across the entire screen. Honour reduced motion.
    const lowRoll=first&&veil.pose==='fallen'&&options.bob?
       (tiltOnStone?.18:cam.aspect<.9?.21:.31)*min(veil.age*3.1,1):0;
    const roll=lowRoll+(first&&options.bob?evade*.125:0)+respond*(joltNow*jolt*.047+hands*.038-.017*recoil);
    const baseLens=cam.aspect<1?71:first?57:51;
    const zoom=first?ads*ads*(3-2*ads):ads;
    const magnification=zoom*GardenMusket.liftLens(baseLens,first,rifle,cam.aspect,options.wideSight,breathZoom);
    const lens=baseLens+(conversation-baseLens)*max(inspected,eyeContact,binding,lift,clipping,lake,pinch)-magnification+kick*1.45;
    if(zoom>0)tilt+=GardenMusket.sightElevation(baseLens-magnification)-GardenMusket.sightElevation(baseLens);
    cam.rotation.set(-tilt+respond*(aimKick*.029-hands*.019),-theta+respond*(aimKick*jolt*.011+hands*.008),roll,'YXZ');
    cam.userData.lens=lens;
    if(abs(cam.fov-lens)>.025){cam.fov=lens;cam.updateProjectionMatrix()}
    cam.updateMatrixWorld(true);
    if(mode==='play'&&!first&&!taken&&!pickup&&!kneeling&&!moment)actors.clearCoat(cam,p,eye(),!ride&&!steed.motion&&!saddleLine.active);
    if(mode==='play'&&!first&&ride&&!taken&&!snap&&boom>3&&held('Aim')&&ads>.77&&
       !melee&&!leap.active&&!evade&&p.speed<.91&&!steed.motion&&!behind.turning&&
       !kneeling&&!arrived&&!shield&&!saddleLine.active&&!pickup&&!bond.action&&!bash&&
       !reload&&!bandage&&!cut&&!moment&&!panShot.active&&!frontSight.x&&!frontSight.y){
      saddleSight.set(dt/max(.38,concentration.rate),cam,ridingEye.set(p.x,eye(),p.z),
         shotOrigin(ridingMuzzle),held('KeyF'),!options.bob||matchMedia('(prefers-reduced-motion: reduce)').matches,
         options.difficulty!==2&&(options.steadyAim===1||options.steadyAim===3)&&
         !target&&!held('Fire')&&queued<clock&&p.speed<.18&&ads>.94&&!!clip[weapon]&&!draw&&!boreObstructed)
    }else saddleSight.clear()
 }
 // Parallax at the shoulder is large enough to miss a man at twenty
 // metres. Retain only the point under the sight at the instant of the
 // switch. Never follow a unit, move the ball, or remember a target id.
 function beforeViewChange(){
    if(mode!=='play'||ride||melee||threat||arrived||ready||steed.motion||ford.active||ferry.active||
       gunRest.moving||leap.active||evade||saddleLine.active||kneeling||veil.pose||pickup||moment||
       bond.action||bandage||held('Fire')||queued>=clock||triggerBlocked()||abs(p.speed)>.41||
       firstBeat>0||greetingDog()||frontSight.x||frontSight.y)return null;
    const scope=held('Aim')&&ads>.42;
    const depth=target&&aimPoint?cam.position.distanceTo(aimPoint):0;
    if(!scope&&(!depth||depth>36))return null;
    const ray=pt(0,.1,.5).unproject(cam).sub(cam.position).normalize();
    const far=depth||74;
    const end=cam.position.clone().addScaledVector(ray,far);
    const length=shotReach(cam.position,end);
    if(length<5.8||depth&&length<far-.1||!depth&&length>=far-.05)return null;
    return depth?end:cam.position.clone().addScaledVector(ray,length)
 }
 function keepSightOn(point){
    const aim=pt(),sight=pt();
    const elevation=v=>atan2(-v.y,hypot(v.x,v.z));
    // Rotating the camera also moves its shoulder pivot. Resolve against
    // the actual boom length each pass, including under the gate eaves.
    for(let i=0;i<5;i++){
       aim.subVectors(point,cam.position);
       sight.set(0,.1,.5).unproject(cam).sub(cam.position);
       const x=norm(bearing(aim.x,aim.z)-bearing(sight.x,sight.z));
       const y=elevation(aim)-elevation(sight);
       if(abs(x)+abs(y)<.00004||abs(x)>.31||abs(y)>.29)break;
       yaw=norm(yaw+x);pitch=clamp(pitch+y,-1.18,1.28);
       camera(0,true)
    }
 }
 // A single reticle ray for hip fire, ADS and the shoulder camera. Test depth
 // before screen proximity, so a distant target cannot steal a nearer hit.
 const bore=pt(),offsetTo=pt(),crossing=pt(),chosen=pt();
 let onPress=null,missed=null,readyPress=-1;
 const otherLoaded=()=>clip[weapon==='rifle'?'pistol':'rifle']>0;
 function swapHint(){
    const name=weapon==='rifle'?'短铳':'长枪';
    if(readyAgain()&&!atGunpoint())return '再举枪 · '+name+'补射';
    if(mayDrawSecond()){
       // Carrying another loaded gun does not mean a man is in the
       // sights. In particular let the trigger offer die with the view.
       if(!target||target.disarmed||boreObstructed||gunRest.waiting)return '可用'+name+'补射';
       return (storyUI.touching?'再点射击':'再扣扳机')+' · '+name+'补射'
    }
    return storyUI.touching?'点「换枪」用'+name:(weapon==='rifle'?'2':'1')+' 换'+name
 }
 // A disengaging sentry no longer holds the objective. He remains
 // physical until he gets out of sight, including across a checkpoint.
 const standing=e=>e&&e.approach!=='waiting'&&!e.retired&&!(e.phase>0)&&
    (e.hp>0||e.departure!=null&&e.die<1&&e.unit.root.visible);
 const supportPoint=pt(),supportEye=pt(),supportTip=pt();
 function settleCoat(h,v){
    // No aim hint through a gap the barrel cannot use, into smoke, or
    // towards a second man when two coats line up.
    const eyePoint=supportEye.set(p.x,eye(),p.z);
    const tip=shotOrigin(supportTip);
    if(!clearShot(eyePoint,tip))return null;
    let candidate=null;
    for(const e of foes){
       // A step backwards ends the guard's view of the rider. His coat
       // can still be visible. Use the player's own eye and muzzle below.
       if(!e.hp||e.disarmed||e.departure!=null||!standing(e)||!e.unit.root.visible||
          e.dist<5.1||e.dist>(weapon==='pistol'?26:60)||e.masked>clock)continue;
       const end=supportPoint.set(e.x,chest(e),e.z);
       end.project(cam);
       if(end.z<=-1||end.z>=1||abs(end.x)>.945||abs(end.y)>.94)continue;
       const x=end.x/h,y=(end.y-.1)/v;
       if(x*x+y*y>.0031)continue;
       end.set(e.x,chest(e),e.z);
       const span=cam.position.distanceTo(end);
       // Past the near court, a fixed angular cone would reach several
       // men. Close it to a single shoulder either side of the bead. A
       // distant hand offered in truce must never draw the player's gun.
       let limit=Infinity;
       if(e.dist>32){
          if(ride||e.tarry)continue;
          const near=clamp((41-e.dist)/9,0,1);
          const a=x*span/(.93+.89*near),b=y*span/(.66+1.16*near);
          if(a*a+b*b>1)continue;
          limit=(.55+.78*near)/span
       }
       if(!clearShot(cam.position,end)||!clearShot(eyePoint,end)||!clearShot(tip,end)||
          vfx.blocked(cam.position,end)||vfx.blocked(tip,end))continue;
       if(candidate)return null;
       candidate={actor:e,id:e.number,x,y,range:span,limit}
    }
    return candidate
 }
 const drawnDot=pt();
 let canSteadyHere=false,coatHelp=null,coatPause=0;
 function selectTarget(dt){
    const previousHelp=coatHelp;
    canSteadyHere=false;coatHelp=null;
    const request=secondPress;
    followThrough();
    if(request?.ray){
       // Reproject on the new lens each frame, including release. Keep
       // using traceSight and the live muzzle. Never retain the victim.
       if((secondPress||queued>=clock)&&fps&&!ride&&request.damage===damage&&
          request.yaw===yaw&&request.pitch===pitch&&ads>.814&&abs(p.speed)<.58){
          drawnDot.copy(cam.position).add(request.ray).project(cam);
          if(abs(drawnDot.x)<.2&&abs(drawnDot.y-.1)<.225){
             support.present(drawnDot.x,drawnDot.y-.1,cam.projectionMatrix.elements);
             traceSight(frontSight.x,frontSight.y,true);return
          }
       }
       request.ray=null;support.reset()
    }
    // The mouse-down uses the last visible sight. A correction must
    // never turn a click at empty air into a hit on the following tick.
    if(queued>=clock&&!risingShot){traceSight(frontSight.x,frontSight.y);return}
    const steady=held('Aim')&&ads>.814&&(!!clip[weapon]||mayDrawSecond())&&!reload&&!range.active&&!melee&&!guarding()&&
       !bash&&!evade&&!leap.active&&!steed.motion&&!gunRest.waiting&&!arrived&&!handsFull()&&
       !bandage&&!pickup&&!saddleLine.active&&abs(p.speed)<.58&&clock-firedAt>.41;
    const enabled=steady&&GardenMusket.slowAim(options.steadyAim,options.difficulty,storyUI.touching,held('KeyF'));
    const returning=enabled||steady&&options.difficulty!==2&&options.steadyAim===1;
    // A clean shot always wins. Test the original line before the
    // forearms start to move, including when an object is under the dot.
    traceSight(0,0);
    const h=cam.projectionMatrix.elements[0],v=cam.projectionMatrix.elements[5];
    const manual=target,easy=options.difficulty===0;
    if(manual&&(manual.disarmed||manual.object))support.reset();
    if(!returning||ride)support.note(null);
    else if(manual)support.note(!manual.object&&!manual.disarmed&&manual.hp&&!manual.tarry&&
       manual.departure==null&&abs(aimRatio)<.37?manual:null,clock,weapon);
    const tracking=!manual&&support.remembers(clock,weapon);
    // A hint may query a coat before the player holds their breath.
    // Don't feed that additional query into aiming or tracking.
    const teach=steady&&task.id===0&&!shotCount&&!cleared&&p.z<=1224&&
       options.difficulty!==2&&options.steadyAim&&!pack.disarmed?.length;
    const offer=!manual&&(enabled||tracking||teach)?settleCoat(h,v):null;
    const candidate=enabled||tracking?offer:null;
    if(teach&&offer&&!offer.actor.tarry&&!offer.actor.giver&&!offer.actor.doubt){
       const amount=support.reach(offer,h,v,easy);
       const span=offer.range*(1-amount),dy=-offer.y*span;
       canSteadyHere=amount>0&&GardenMusket.body(abs(offer.x)*span,dy,
          chest(offer.actor)-offer.actor.y+dy,offer.range,false,touch,options.difficulty);
       if(canSteadyHere){
          coatHelp=offer.actor;
          coatPause=(previousHelp===coatHelp?coatPause:0)+min(dt,.067)
       }
    }
    const drift=tracking?support.follow(candidate,yaw,clock,h,easy):0;
    support.step(dt/max(.34,concentration.rate),h,v,enabled,candidate,easy,drift);
    if(frontSight.x||frontSight.y){
       traceSight(frontSight.x,frontSight.y);
       // Preserve a shot the player has already lined up, including
       // one on the edge of another silhouette during recovery.
       if(manual&&manual!==target||target&&(
          target.disarmed||target.object||frontSight.help&&target.number!==candidate?.id)){
          support.reset();traceSight(0,0)
       }
    }
 }
 // The exposed metal is a last choice. A tunic, a knot or any of the
 // original objects keeps the entire hit area it already had. Test the
 // actual barrel in the last painted pose, including a kneeling loader.
 const ironRay=new T.Ray(),ironA=pt(),ironB=pt(),ironPoint=pt(),ironCross=pt();
 let readingIron=null;
 function followsIron(e){
   return readingIron?.owner===e&&e.doubt>.17&&p.speed<.26&&
     readingIron.fired===e.fired&&clock>=readingIron.stamp&&clock-readingIron.stamp<.15&&
     abs(norm(yaw-readingIron.yaw))<.0004&&abs(pitch-readingIron.pitch)<.0004
 }
 function carriesRifle(e){
   return !!(e.hp&&standing(e)&&e.unit.root.visible&&e.unit.barrel?.visible&&
     e.shedAt==null&&!e.disarmed&&e.departure==null&&!e.giver&&
     !(e.number&129)&&e.number<211*256&&e.dist>1.6&&e.dist<44&&
     !pack.disarmed?.includes(e.number)&&!pack.fallen.some(n=>(n&~1)===e.number))
 }
 function sightIron(){
   if(range.active||!held('Aim')||ads<.54||reload||(!clip[weapon]&&!mayDrawSecond())||
      arrived||melee||bash||supporting()||handsFull()||gunRest.waiting)return;
   const eyeLine=offsetTo.set(p.x,eye(),p.z),o=cam.position;
   const assist=options.difficulty!==2&&options.assist;
   const pad=options.difficulty===2?.043:storyUI.touching?.112:.076;
   ironRay.set(o,bore);
   let best=Infinity,owner=null;
   for(const e of foes){
      if(!carriesRifle(e))continue;
      const dx=e.x-o.x,dz=e.z-o.z;
      if(bore.x*dx+bore.z*dz<.55||abs(dx*bore.z-dz*bore.x)>2.2)continue;
      const gun=e.unit.barrel;
      gun.updateWorldMatrix(true,false);
      ironA.set(0,0,.732).applyMatrix4(gun.matrixWorld);
      ironB.set(0,0,1.366).applyMatrix4(gun.matrixWorld);
      // A stationary player can take a breath to read the offer. Only
      // allow for that breath on metal he actually lined up. A new
      // sight line or a different target gets the normal width.
      const breath=options.difficulty!==2&&followsIron(e)?min(.068,e.dist*.0087):0;
      const radius=pad+max(breath,assist?min(.103,e.dist*.0064):0);
      if(ironRay.distanceSqToSegment(ironA,ironB,ironCross,ironPoint)>radius*radius)continue;
      const d=o.distanceToSquared(ironPoint);
      if(d>=best||d<.25||!clearShot(o,ironPoint)||!clearShot(eyeLine,ironPoint)||
         vfx.blocked(o,ironPoint)||vfx.blocked(eyeLine,ironPoint))continue;
      best=d;owner=e;chosen.copy(ironPoint)
   }
   if(!owner)return;
   const {x,y,z}=chosen;
   target={object:true,device:'barrel',owner,x,y,z,hp:1,dist:dist(p,x,z)};
   aimPoint=chosen;lock=null
 }
 // Take a sight on the swinging cage, including when a sentry has
 // lifted it to light a companion. Never seek the lamp from a coat.
 const glassPoint=pt(),paneDelta=pt(),paneTip=pt(),paneEye=pt();
 // The chip is aimed with the eyes, even with an empty gun. Only
 // recognise a clear view of the glass. The throw itself has a live
 // arc, which can strike a rail, miss a turning man or reach the lamp.
 const stonePane=pt(),stoneRay=pt(),sideward=pt(),arcRay=pt(),arcSpot=pt();
 let chipLamp=null;
 function stillLamp(man){
    // The sentry glances down his next route before stepping off.
    // Read his pause, but do not delay the walk or bend the throw.
    const span=shard.span(man.dist);
    return man.onBeat&&man.stance&&abs(norm(man.stance.facing-man.dir))<.116&&
       abs(man.twistRate||0)<.49&&man.scan-clock>span+.29&&
       !man.alarm&&!man.stun&&!man.inquiry&&!man.bound&&man.gait<.17
 }
 function findChinaLamp(){
    if(!nightRound()||ramble.shade||clock<throwAt||shard.flying||arrived||cleared||ferry.ashore||
       pickup||veil.pose||steed.motion||leap.air||handsFull()||kneeling||supporting()||
       bash||bandage||held('Fire')||queued>=clock||canSkip()||pier())return null;
    const man=foes.find(carriesLight);
    if(!man||man.dist>18||!actors.windowAt(man.unit,stonePane))return null;
    const o=cam.position,ray=stoneRay.set(frontSight.x,.1+frontSight.y,.5).unproject(cam).sub(o).normalize();
    const v=sideward.subVectors(stonePane,o),length=ray.dot(v);
    const r=options.difficulty===2?.161:storyUI.touching?.303:.262;
    if(length<=.36||v.addScaledVector(ray,-length).lengthSq()>r*r)return null;
    const at=paneEye.set(p.x,eye(),p.z);
    if(!GardenRamble.outsideCoat(man,o,stonePane)||!GardenRamble.outsideCoat(man,at,stonePane)||
       vfx.blocked(o,stonePane)||vfx.blocked(at,stonePane)||!clearShot(o,stonePane)||!clearShot(at,stonePane))return null;
    return man
 }
 function meetPane(a,b,limit){
    const man=nightRound()&&!ramble.shade&&foes.find(carriesLight);
    if(!man||!actors.windowAt(man.unit,stonePane))return false;
    const d=arcRay.subVectors(b,a),len=d.length();
    if(!len)return false;
    const along=clamp(arcSpot.subVectors(stonePane,a).dot(d)/len,0,len);
    if(along>limit||arcSpot.copy(a).addScaledVector(d,along/len).distanceToSquared(stonePane)>.199**2||
       !GardenRamble.outsideCoat(man,a,stonePane)||!clearShot(a,stonePane))return false;
    b.copy(arcSpot);
    hitLamp(man,stonePane,man.litFor,true);
    return true
 }
 function sightLamp(){
    if(!nightRound()||ramble.shade||reload||(!clip[weapon]&&!mayDrawSecond())||
       arrived||melee||bash||supporting()||handsFull()||gunRest.waiting)return;
    const guard=foes.find(carriesLight);
    if(!guard||guard.dist>40||!actors.windowAt(guard.unit,glassPoint))return;
    const o=cam.position,end=glassPoint,ray=paneDelta.subVectors(end,o);
    const length=ray.dot(bore);
    if(length<.48)return;
    if(target&&target!==guard&&aimPoint&&o.distanceTo(aimPoint)<length+.09)return;
    const aimed=ads>.54&&held('Aim');
    const r=options.difficulty===2?.098:aimed?(storyUI.touching?.147:.125):storyUI.touching?.119:.103;
    ray.addScaledVector(bore,-length);
    if(ray.lengthSq()>r*r)return;
    const tip=shotOrigin(paneTip),at=paneEye.set(p.x,eye(),p.z);
    if(!GardenRamble.outsideCoat(guard,o,end)||!GardenRamble.outsideCoat(guard,tip,end)||
       !clearShot(o,end)||!clearShot(at,end)||!clearShot(tip,end)||!clearShot(at,tip)||
       vfx.blocked(o,end)||vfx.blocked(tip,end))return;
    const {x,y,z}=end;
    // The shot is taken against the frame the player saw. The patrol
    // may already have ended its search while processing this click.
    const mate=guard.litFor;
    target={object:true,device:'shade',owner:guard,mate,x,y,z,hp:1,dist:dist(p,x,z)};
    aimPoint=chosen.copy(end);lock=null
 }
 function showIron(){
   if(nightRound()&&queued<clock&&!frontSight.x&&!frontSight.y){
      if(target?.device==='shade')traceSight(0,0);
      else sightLamp()
   }
   if(queued>=clock||frontSight.x||frontSight.y||target&&target.device!=='barrel'){
     readingIron=null;return
   }
   // Arm IK runs in pose(). Refresh the device label from that exact
   // frame without changing an already queued shot or a lined-up coat.
   if(target){target=null;aimPoint=null}
   sightIron();
   if(target?.device==='barrel'&&target.owner.doubt>.17&&p.speed<.26&&!boreObstructed){
     const owner=target.owner;
     if(followsIron(owner))readingIron.stamp=clock;
     else readingIron={owner,fired:owner.fired,stamp:clock,yaw,pitch}
   }else readingIron=null
 }
 // At a distance the painted edge of the bead can already be over
 // a moving sleeve while its centre still falls outside the chest.
 // Do this last, after real bodies, a knot, a lamp and an exposed gun.
 const sleeveDot=pt(),sleeveEye=pt(),sleeveTip=pt(),sleeveLine=pt();
 function coversCloth(){
    if(!missed||screenedMan||options.difficulty===2||range.active||melee||
       (!clip[weapon]&&!mayDrawSecond())||reload||handsFull()||gunRest.waiting)return;
    const {e,off,dy,along}=missed;
    if(off<.34||off>.61||abs(dy)>.39||along<8||along>47||e.disarmed||e.giver||
       !e.hp||!e.unit?.root.visible||e.departure!=null||e.tarry||e.doubt||e.masked>clock||
       !e.unit.sleeves)return;
    const o=cam.position,eyeAt=sleeveEye.set(p.x,eye(),p.z),tip=shotOrigin(sleeveTip);
    if(!clearShot(eyeAt,tip))return;
    const points=e.unit.sleeves();
    if(!points)return;
    const radius=GardenMusket.dot(ads,innerWidth,innerHeight);
    const y=chest(e);
    let closest=null,nearest=Infinity,touches=0;
    for(const point of points){
       if(point.y-y>.277||point.y-y<-.49)continue;
       const v=sleeveDot.copy(point).project(cam);
       const px=v.x*innerWidth*.5,py=(v.y-.1)*innerHeight*.5;
       const size=px*px+py*py;
       if(size>radius*radius||v.z>=1||v.z<=0)continue;
       const span=bore.dot(v.copy(point).sub(o));
       const onLine=sleeveLine.copy(o).addScaledVector(bore,span);
       if(point.distanceToSquared(onLine)>.16*.16)continue;
       if(touches>=2&&size>=nearest)continue;
       if(!clearShot(o,onLine)||!clearShot(eyeAt,onLine)||!clearShot(tip,onLine)||
          !clearShot(o,point)||!clearShot(eyeAt,point)||!clearShot(tip,point)||
          vfx.blocked(o,point)||vfx.blocked(eyeAt,point)||vfx.blocked(tip,point))continue;
       touches++;
       if(size<nearest){closest=point;nearest=size}
    }
    if(touches<2)return;
    target=e;aimPoint=chosen.copy(closest);aimRatio=closest.y-y;lock=null
 }
 // Only a shot the ordinary sight would miss can reach this check.
 // Use the last visible sleeve, shako or bent knee under the exact ray.
 // It cannot attract the sight or take a shot away from a barrel or rope.
 let clothContact=false;
 const clothAt=pt();
 function hitUniformEdge(){
    if(clock>queued||triggerBlocked()||risingShot||options.difficulty===2||range.active||
       !missed||screenedMan||blockedMark||melee||arrived||gunRest.waiting||frontSight.help)return;
    const {e,off,dy,along}=missed;
    if(off>.79||dy>.92||along<1.6||along>48||!e.hp||!e.unit?.root.visible||
       !e.unit.uniformAt||e.disarmed||e.tarry||e.buddy||e.giver||e.doubt||e.departure!=null||
       e.masked>clock||e.dist>48||e.dist<1.6)return;
    const o=cam.position,src=sleeveEye.set(p.x,eye(),p.z),tip=shotOrigin(sleeveTip);
    if(!clearShot(src,tip)||!e.unit.uniformAt(o,bore,clothAt))return;
    if(clothAt.y<e.y+.028||!clearShot(o,clothAt)||!clearShot(src,clothAt)||!clearShot(tip,clothAt)||
       vfx.blocked(o,clothAt)||vfx.blocked(src,clothAt)||vfx.blocked(tip,clothAt))return;
    target=e;aimPoint=chosen.copy(clothAt);aimRatio=clothAt.y-chest(e);lock=null;clothContact=true
 }
 function traceSight(dx,dy,reprojected=false){
    clothContact=false;
    lock=target=null;aimPoint=null;aimRatio=0;missed=screenedMan=null;blockedMark=false;
    bore.set(dx,.10+dy,.5).unproject(cam).sub(cam.position).normalize();
    const flat=max(.001,bore.x*bore.x+bore.z*bore.z);
    let front=Infinity,low=Infinity,margin=false;
    function test(e){
      if(!standing(e))return;
      if(e.departure!=null)e.dist=dist(p,e.x,e.z);
      const cord=e.device==='cord';
      if(cord||e===passage.mark)e.dist=dist(p,e.x,e.z);
      if(e.dist>(e.object?64:80)||e.dist<.28)return;
      const body=chest(e),o=cam.position;
      const normal=cord?bore.x*e.s+bore.z*e.c:0;
      if(cord&&normal>-.24)return;
      const along=cord?((e.x-o.x)*e.s+(e.z-o.z)*e.c)/normal:
        ((e.x-o.x)*bore.x+(e.z-o.z)*bore.z)/flat;
      // One finger can cover two coats. Do not let the added width
      // around a closer sleeve hide a clear shot at a second coat.
      // A body on the ray still stops the shot at the first row.
      const pair=!!(target?.unit&&e.unit&&!e.object&&!target.object);
      if(along<.08||along>=front&&!(margin&&pair))return;
      crossing.copy(o).addScaledVector(bore,along);
      const dx=crossing.x-e.x,dz=crossing.z-e.z,off=hypot(dx,dz),dy=crossing.y-body;
      const separation=Math.atan2(hypot(off,dy),along);
      const assisted=!e.disarmed&&GardenMusket.assists(hypot(e.x-o.x,body-o.y,e.z-o.z),separation,options);
      const aid=assisted?.14:0;
      if(e.object){
        if((off/(e.w+aid))**2+(dy/(e.h+aid))**2>1)return
      }else if(!GardenMusket.body(off,dy,crossing.y-e.y,along,assisted,touch,options.difficulty)){
        // Keep a single near miss. Decide whether it was a wall or a
        // bad lead only after resolving the real muzzle path on firing.
        if(off<1.16&&dy<1.28&&dy> -1.64&&(!missed||separation<missed.separation)){
          const side=bore.x*dz-bore.z*dx;
          missed={e,off,dy,along,separation,label:dy>.61&&off<.54?'偏高':crossing.y<e.y+.04&&off<.42?'偏低':side<0?'偏左':'偏右'}
        }
        return
      }
      const extra=!e.object&&options.difficulty!==2&&
         !GardenMusket.body(off,dy,crossing.y-e.y,0,false,false,options.difficulty);
      if(extra&&pair&&(!margin||along>=front))return;
      // A visible crown above a parapet can be struck even when the
      // soldier's chest is hidden. Test the actual point, from both cameras.
      if(vfx.blocked(o,crossing))return;
      if(!clearShot(o,crossing)||(!fps||ride)&&!clearShot(offsetTo.set(p.x,eye(),p.z),crossing)){
         if(ads>.55&&e===passage.mark&&nav.cameraReach(o,crossing)+.33>=along&&
            streets.reach(o,crossing,along)+.02>=along)blockedMark=true;
         if(ads>.66&&along<low&&!e.object){
            screenedMan=e;low=along;screenedPoint.copy(crossing)
         }
         return
      }
      target=e;lock=assisted?e:null;aimRatio=dy;aimPoint=chosen.copy(crossing);front=along;margin=extra
    }
    for(const e of foes)test(e);
    if(!range.active)for(const e of rearGuard)if(e.departure!=null)test(e);
    if(task.device)test(signals.aim);
    if(!range.active&&!target)for(const seal of streets.seals)test(seal);
    if(!arrived&&!range.active&&passage.mark)test(passage.mark);
    if(paddock.pin)test(paddock.pin);
    if(keeper.target)test(keeper.target);
    for(const t of west.targets)test(t);
    if(range.active)for(const e of range.targets)test(e);
    // Honour the exposed muzzle shown at the click, even if its owner
    // steps into the old sight line before input reaches the next frame.
    if(clock<=queued&&onPress&&clock-onPress.time<=.10&&
       (!target||onPress.subject.device==='barrel'&&onPress.subject.owner===target)){
      const {subject:e,point}=onPress;
      const heldIron=e.device==='barrel'&&foes.includes(e.owner)&&carriesRifle(e.owner);
      if(standing(e)&&(heldIron||foes.includes(e)||rearGuard.includes(e)||e===signals.aim||e===paddock.pin||e===passage.mark||e===keeper.target||streets.seals.includes(e)||west.targets.includes(e)||range.targets.includes(e))&&
         !vfx.blocked(cam.position,point)&&clearShot(cam.position,point)&&
         (fps&&!ride||clearShot(offsetTo.set(p.x,eye(),p.z),point))){
        target=e;aimPoint=point;aimRatio=onPress.ratio;lock=onPress.assisted?e:null
      }
    }
    // A follow-up holds the player's direction. The replacement lens
    // moves its pixel off centre, even for a perfectly still mouse.
    // Test the actual metal on that ray, never an assisted turn to a coat.
    if(reprojected||!dx&&!dy){
       sightLamp();
       if(!target)sightIron();
       if(!target&&!reprojected&&!dx&&!dy)coversCloth();
       if(!target)hitUniformEdge()
    }
 }
 // A brass toggle protrudes from the front of the lashing. Reserve
 // that particular knot at wind-up, then test it again when the stock
 // arrives. Never strike a man instead if the player turns away.
 function looseToggle(){
    if(pitch<-.36||pitch>1.09||ride||arrived||range.active||kneeling||leap.active||evade||handsFull()||
       steed.motion||veil.pose||pickup||moment||ford.active||ferry.active||parry>.12)return null;
    for(const knot of streets.seals){
       if(!knot.hp)continue;
       const x=knot.x-p.x,z=knot.z-p.z,d=hypot(x,z);
       if(d>1.68||d<.16||x*knot.s+z*knot.c>-.28*d||
          x*sin(yaw)-z*cos(yaw)<.84*d||abs(knot.y-p.y-1.12)>.66)continue;
       const hand=pt(p.x,p.y+1.13,p.z),end=pt(knot.x,knot.y,knot.z);
       if(!clearShot(hand,end)||foes.some(e=>canReachStock(e)&&e.dist<d+.35))continue;
       return knot
    }
    return null
 }
 // The rider catches the head of the brass pin, on the face of the
 // boards. The loop cannot pass round a corner or through a friend.
 // Look at the post to start. The hand keeps its side until the pull.
 function saddleToggle(caught=null){
   if(!handFree(!!caught)||keeper.work||royal.question||range.active||threat||melee||
      (!caught&&(saddleLine.active||canAnswerBlow()||abs(p.speed)>4.85||pitch<-.23||pitch>.91)))return null;
   const c=cos(p.dir),s=sin(p.dir);
   for(const pin of streets.seals){
      if(!pin.hp||caught&&caught!==pin)continue;
      const x=pin.x-p.x,z=pin.z-p.z,d=hypot(x,z);
      // The camera turns farther than the horse. Let the rider cast
      // over a hip when the brass ring is in sight, never over the tail.
      if(d<(caught?1.34:1.7)||d>(caught?6.36:5.35)||
         x*pin.s+z*pin.c>-.32*d||x*s-z*c<(caught?-.76:-.66)*d||
         !caught&&x*sin(yaw)-z*cos(yaw)<.876*d)continue;
      if(!caught){
         const view=saddleScreen.set(pin.x,pin.y,pin.z).project(cam);
         if(view.z<0||view.z>=1||abs(view.x)>1||abs(view.y)>1)continue
      }
      const side=caught?saddleLine.side:x*c+z*s<0?-1:1;
      const a=pt(p.x+side*.48*c+s*.36,p.y+horse.saddleY+.26,p.z+side*.48*s-c*.36);
      const b=pt(pin.x+pin.s*.05,pin.y,pin.z+pin.c*.05);
      if(vfx.blocked(a,b)||!clearShot(a,b)||!clearShot(pt(p.x,eye(),p.z),b))continue;
      const dx=b.x-a.x,dz=b.z-a.z,dd=dx*dx+dz*dz;
      if(foes.some(e=>{
         if(!e.hp||e.departure!=null||!e.unit?.root.visible)return false;
         const t=clamp(((e.x-a.x)*dx+(e.z-a.z)*dz)/dd,0,1);
         return hypot(a.x+t*dx-e.x,a.z+t*dz-e.z)<.44&&a.y+t*(b.y-a.y)<chest(e)+.59
      }))continue;
      return pin
   }
   return null
 }
 function shootCord(cord,point,byHand=false){
    const post=streets.cut(cord);target=lock=null;
    if(!post)return;
    if(!byHand)shotHits++;
    confirm=1;
    storyUI.objectHit(byHand?'铜销脱了':'绳断了',clock);
    sound.play(byHand?'splinter':'nippers',sin(bearing(post.x-p.x,post.z-p.z)-yaw),byHand?{distance:1.1}:undefined);
    if(byHand)callOut('timber',post);
    vfx.impact(point,.36);
    let scattered=0;
    for(const e of foes){
       if(!e.hp||e.approach==='waiting')continue;
       const here=e.street?.q===post;
       if(!here&&e.relief?.post!==post)continue;
       e.street=null;relief.finish(e,clock);
       e.check=e.blocked=0;e.searchTime=max(e.searchTime||0,clock+1);
       // An officer merely heading for this shelter need not flinch.
       // He can look for another one with the same remembered sightline.
       if(dist(e,post.x,post.z)>2.49)continue;
       if(e.signal)e.signal=null;
       lowerGun(e);e.bound=null;e.bash=0;GardenPatrol.stop(e);
       e.stun=max(e.stun,1.23);e.trigger=max(e.trigger,2.45);
       e.stoop=.47;e.reform=clock+2.26;e.cover=.82;
       if(e.reload>1.16)e.brokenPost={x:post.x+post.s*8,z:post.z+post.c*8,
          until:clock+2.25,round:e.fired};
       scattered++
    }
    if(byHand&&ride){
       const low=scattered?'他没站稳':'木障倒了';
       storyUI.toast(low+(storyUI.touching?'　·　前推点「跳跃」':'　·　W ＋ 空格跃过'))
    }else storyUI.toast(scattered?'木障散了　·　他还没站稳':'木障散了　·　能从箱顶看过去')
 }
 function hitLamp(e,aim,mate,china=false){
    target=lock=null;
    if(!carriesLight(e))return;
    const direction=bearing(aim.x-p.x,aim.z-p.z);
    let x=aim.x,z=aim.z;
    const y=nav.floor(x,z,e.y);
    for(let j=1;j<=5;j++){
       const a=aim.x+j*.084*sin(direction),b=aim.z-j*.084*cos(direction);
       const ground=nav.floor(a,b,y);
       if(!Number.isFinite(ground)||abs(ground-y)>.165||!streets.free(a,b,.136)||!nav.clear(a,b,ground,.136))break;
       x=a;z=b
    }
    const mark=ramble.snuff(x,z,direction+.55);
    if(!mark)return;
    actors.unhook(clock,mark,nav,aim);
    if(china){
       storyUI.toast('瓷片砸灭了风灯');
       if(task.id===0&&!mate&&shelter.sawPane(aim,(a,b)=>clearShot(a,b)&&!vfx.blocked(a,b)))
          task.fallenLight={at:clock,x,z,man:e,where:p.z}
    }
    else{
       shotHits++;confirm=1;
       storyUI.objectHit('风灯灭了',clock);
       vfx.impact(aim,.26)
    }
    // A lob only makes the sound of falling porcelain. A rifle shot
    // still reaches everyone. Lower only the lamp bearer's weapon.
    lowerGun(e);inquiry.cancel(e);GardenPatrol.stop(e);e.bound=e.ranks=null;
    e.trigger=max(e.trigger,2.06);e.stun=max(e.stun,1.36);e.stoop=.76;
    e.check=e.bash=0;e.lampAt=clock;
    if(china)e.paneUntil=clock+12.6;
    if(mate&&mate.hp&&canReadHand(e,mate))task.brokenLight={holder:e,mate,at:clock}
 }
 function fallenBoard(post){
    ear.play('slats',post,p,yaw,clock);
    vfx.impact(pt(post.x+.33*post.s,post.y+.4,post.z+.33*post.c),.57)
 }
 function strikeObject(shot){
    const a=signals.aim;
    if(!a?.hp)return;
    a.hp=0;target=lock=null;
    if(shot){
       shotHits++;confirm=1;storyUI.objectHit(signals.label,clock);
       vfx.impact(pt(a.x,a.y,a.z),a.device==='lamp'?.58:.34)
    }
    task.byHand=!shot;
    const gong=a.device==='gong',flag=a.device==='flag',lamp=a.device==='lamp';
    const effect=gong?'gong':lamp?(shot?'breakLamp':'wick'):shot?'block':flag?'liftCord':'hinge';
    sound.play(effect,sin(bearing(a.x-p.x,a.z-p.z)-yaw));
    if(lamp){
       signals.lamp.extinguish(shot);task.darkAt=clock;
       // Losing the lamp opens a window for a quiet approach, even on horseback.
       silent=true;task.dark=true;
       for(const e of foes)if(e.hp){e.alarm=false;e.trigger=max(e.trigger,3.6);e.stun=max(e.stun,1.88);e.bash=0}
       storyUI.toast(shot?'灯灭　·　收枪靠近，可避开巡兵':'灯芯熄了　·　趁暗过去')
    }else if(gong){
       for(const e of foes)if(e.hp){
         e.street=null;e.alarm=true;e.trigger=max(e.trigger,3.34);e.stalker=true;
         e.home=[a.x,a.z];e.cover=0;e.stun=.62
       }
       storyUI.toast('锣响　·　伏兵离开了掩体')
    }else if(flag){
       if(!leg&&!wave&&!cleared){
         task.waves=1;task.noReinforce=true;delay=0;
         for(const e of foes)if(e.hp)e.trigger=max(e.trigger,2.9);
         storyUI.toast('旗落　·　增援已截断');return
       }
       // Only the rear guard withdraws and only before the alarm is raised.
       const rear=foes.filter(e=>e.hp&&!e.alarm).sort((l,r)=>r.dist-l.dist)[0];
       if(rear&&foes.filter(e=>e.hp).length>1){
         standDown(rear,false);rear.leaving=2.42
       }
       for(const e of foes)if(e.hp)e.trigger=max(e.trigger,3.44);
       storyUI.toast(rear?.leaving?'号旗落下　·　后哨退走':'传令已断　·　趁机突进')
    }else{
       storyUI.toast(shot?'铜锁已开　·　靠近查看箱里':'铜锁已开')
    }
 }
 // The HUD samples the same trigger interlocks as fire(), before any input
 // is queued. A live cartridge alone doesn't mean we can take a shot.
 function triggerBlocked(){
    return !!(kneeling||supporting()||handsFull()||taken&&royal.faint||bash>0||
      ride&&shield>0||elapsed<gunTime||reload||
      pickup||!clip[weapon]||workInHand()||bandage||range.active&&range.wait)
 }
 function canReachStock(e){
   return !!(e&&e.hp>0&&e.clear&&e.dist<(ride?3.53:2.9)&&abs(norm(bearing(e.x-p.x,e.z-p.z)-yaw))<1.16)
 }
 // A man within reach may be just outside a portrait screen, or
 // already past our shoulder. Offer a blow only in the contact arc.
 function nearHands(rushing){
   if(handsFull())return rushing?'策马离开，或松手格挡':'策马离开';
   if(!rushing&&canAnswerBlow())return storyUI.touching?'点「反击」':'B 反击';
   if(bash)return '';
   let front=null,near=null;
   if(!rushing)for(const e of foes){
      if(!e.hp||!e.clear||!e.alarm||e.disarmed||e.stun||e.departure!=null||
         e.dist>=(ride?3.53:2.9))continue;
      if(!near||e.dist<near.dist)near=e;
      if(canReachStock(e)&&(!front||e.dist<front.dist))front=e
   }
   const e=rushing||front||near;
   if(!e)return '';
   const angle=norm(bearing(e.x-p.x,e.z-p.z)-yaw);
   const side=GardenMusket.direction(angle);
   if(!canReachStock(e)){
      if(rushing)return side+(ride?'　·　策马离开':'　·　转身格挡');
      // 'rushing' ends on contact. 'threat' also includes the recovery.
      // During that backswing a real opening at the box can matter.
      const hint=aroundDrop(side);
      if(hint)return hint
      return side+'　·　'+(e.retreat?.to?'有人退开':e.reload?'有人装弹':'有人在近处')
   }
   if(rushing)return '按住右键格挡　·　B 反击';
   const spot=pt(e.x,chest(e),e.z).project(cam);
   return (abs(spot.x)>1||spot.z>1?side+'　·　':'')+'B 枪托挥击'
 }
 function canAnswerBlow(){
   return !!(retaliate>0&&!bash&&canReachStock(checkedBlow)&&foes.includes(checkedBlow))
 }
 // A courtyard wall well beyond a man did not save him. Read the
 // finished shot, without changing the near-miss state used by Aim.
 function passedCoat(from,end){
   const o=cam.position,eyePoint=pt(p.x,eye(),p.z);
   let side=0,gap=0,pair=false;
   for(const e of foes){
      if(!standing(e)||e.disarmed||e.departure!=null||e.masked>clock||!e.unit.root.visible)continue;
      const coat=pt(e.x,chest(e),e.z),which=GardenMusket.passedSide(o,from,end,coat);
      if(!which)continue;
      const view=coat.clone().project(cam);
      if(abs(view.x)>.88||abs(view.y)>.83||view.z<=0||view.z>=1||
         !clearShot(o,coat)||!clearShot(eyePoint,coat)||!clearShot(from,coat)||
         vfx.blocked(o,coat)||vfx.blocked(eyePoint,coat)||vfx.blocked(from,coat))continue;
      if(pair)return '';
      const span=o.distanceTo(coat);
      if(side){
         if(side===which||abs(span-gap)>5.6)return '';
         pair=true
      }else{side=which;gap=span}
   }
   return pair?'两人之间':side<0?'偏左':side>0?'偏右':''
 }
 function fire(dt){
    if(kneeling||supporting()||handsFull()||taken&&royal.faint){queued=-1;return}
    if(bash>0){
       let old=bash;bash+=dt/.54;
       if(old<.37&&bash>=.37){
         buttHit=true;
         const answer=canReachStock(answerBlow)&&foes.includes(answerBlow);
         const e=answer?answerBlow:foes.filter(canReachStock).sort((a,b)=>a.dist-b.dist)[0];
         if(cordBlow){
           if(looseToggle()===cordBlow)shootCord(cordBlow,pt(cordBlow.x,cordBlow.y,cordBlow.z),true);
         }else if(e&&canSee(e))hit(e,answer?145:78,pt(e.x,chest(e),e.z),true);
         answerBlow=cordBlow=null
       }
       if(bash>=1)bash=0;return
    }
    if(ride&&shield>0)return;
    if(risingShot){
      if(clock>queued||!gunRest.active||melee||!held('Aim')){leaveRest();return}
      if(gunRest.waiting)return;
      risingShot=false
    }
    if(clock>queued||elapsed<gunTime||reload||pickup||!clip[weapon]||workInHand()||bandage)return;
    const rifle=weapon==='rifle';
    if(range.active&&range.wait)return;
    if(!range.active&&!shotCount&&!chapter){
      firstBeat=.64
    }
    impactOffset=sin(casts*2.399+.72);
    if(!discharge('field'))return;
    support.shot();concentration.stop();
    onPress=null;parry=perfect=0;
    flash=1;
    const dir=pt(frontSight.x,.1+frontSight.y,.5).unproject(cam).sub(cam.position).normalize();
    const {from,aim,blocked}=GardenMusket.shotPath(cam.position,pt(p.x,eye(),p.z),
      shotOrigin(pt()),dir,target?aimPoint:null,shotReach);
    const timber=blocked&&(paddock.woodAt(aim)||
       from.distanceTo(aim)>=3&&GardenFlyby.column(nav,aim)&&'木柱');
    if(blocked&&target&&target.object){target.masked=clock+1.15;lock=null}
    if(blocked&&target&&!target.object&&target.dist>4.2){
       // The first hit on a parapet gives away the position. The soldier
       // climbs to regain a clear shot. Never fire through the obstruction.
       target.masked=clock+1.56;target.flank=1.58;target.hidden=.54;target.clear=false;target.check=0;lock=null;
       storyUI.toast('枪口被挡　·　侧移寻找射界')
    }
    // Use the actual muzzle segment, already clipped against walls, soldiers
    // and cover. Ringing the bell is optional and never bypasses the guards.
    if(task.obj==='bell'&&!task.flow&&!task.rung&&!range.active){
       const centre=pt(task.x,nav.floor(task.x,task.z)+1.254,task.z);
       const closest=new T.Line3(from,aim).closestPointToPoint(centre,true,pt());
       if(closest.distanceTo(centre)<.41){
          task.rung=true;sound.play('bell',0,{crack:task.id===269});
          if(task.id===123)task.probe=clock;
          vfx.impact(closest,.5);
          if(!target||blocked){shotHits++;confirm=1;storyUI.objectHit('铜钟',clock)}
          if(task.id===23&&goalDist()>8){
            advantage=1;storyUI.toast('船工听见了　·　南码头少一队追兵')
          }else{
            for(const e of foes)if(e.hp){e.stun=max(e.stun,1.4);e.trigger=max(e.trigger,2.7)}
            storyUI.toast('钟声惊动哨兵　·　趁机穿过去')
          }
       }
    }
    west.startle(from,aim);
    bullet={from:from.clone(),to:aim.clone()};
    // Use the same clipped muzzle segment even when a near miss never
    // lit the dot, e.g. firing from the shoulder as the barrel protrudes.
    const mark=passage.mark;
    if(!arrived&&mark?.hp&&(!target||target===mark)){
       const jar=mark.device==='jar',centre=pt(mark.x,mark.y,mark.z);
       const spot=new T.Line3(from,aim).closestPointToPoint(centre,true,pt());
       if(target===mark&&!blocked||spot.distanceTo(centre)<(jar?.512:.31)&&clearShot(from,centre)){
          bullet.mark=mark;shotHits++;confirm=1;
          if(!jar)task.closedSlot=true;
          storyUI.objectHit(jar?'击破蓝缸':'枪管缩回',clock);vfx.impact(spot,.45);target=lock=null
       }
    }
    keeper.fire();fpsGun.discharge(from,aim,!rifle,clock);
    actors.shot(from,aim,true,fps,true);
    if(target&&!blocked){
       if(target.practice){
          const title=range.hit(target,aim);sound.play('block');vfx.impact(aim,.38);
          confirm=1;storyUI.objectHit(title,clock,true);target=lock=null;
       }
       else if(target===paddock.pin)loosePin(true);
       else if(west.strike(target,p,yaw,clock,say)){
          shotHits++;confirm=1;storyUI.objectHit('报时铜片',clock);vfx.impact(aim,.34);target=lock=null
       }
       else if(target.device==='barrel'){
          vfx.impact(aim,.33);disarm(target.owner,true)
       }
       else if(target.device==='shade')hitLamp(target.owner,aim,target.mate);
       else if(target.device==='cord')shootCord(target,aim);
       else if(target.object)strikeObject(true);
       else{
         const leaving=target.departure!=null;
         if(leaving){
           target.hp=target.withdrewWith;target.departure=target.muster=target.backRoad=null;
           target.keepWorking=false;target.leaving=target.die=target.move=target.strafe=0
         }
         const giver=target.giver;
         hit(target,aimRatio<-.51&&!leaving?74:105,aim,false,true,clothContact);
         if(giver)say(keeper.attacked(),4.1)
       }
    }else if(blocked&&!bullet.mark){
       const {point,wood}=surfaceMark(from,aim);
       if(wood){
          streets.gouge(point,from);
          GardenRanks.splinter(streets.rattle(point,foes),clock);
          vfx?.impact(point,.8,from);
          sound.play('splinter',sin(bearing(point.x-p.x,point.z-p.z)-yaw),{distance:from.distanceTo(point)})
       }else{vfx?.impact(point);sound.play('stone',0,{distance:from.distanceTo(point)})}
    }
    if(!confirm){
       if(!range.active)passingBall(from,aim);
       const nearWall=blocked&&from.distanceTo(aim)<3;
       const wall=blocked&&aim.y>nav.floor(aim.x,aim.z,aim.y)+.16;
       let label=timber?'打中'+timber:nearWall?'枪口被挡':wall?'打中掩体':'未命中';
       if(!timber&&missed&&!nearWall&&options.difficulty!==2&&(!blocked||cam.position.distanceTo(aim)>missed.along-.42||missed.label==='偏低')){
         const e=missed.e,body=pt(e.x,chest(e),e.z);
         if(e.unit.root.visible&&clearShot(cam.position,body)&&!vfx.blocked(cam.position,body))label='未中 · '+missed.label
       }
       if(!range.active&&!missed&&!target&&!screenedMan&&!timber&&!nearWall&&options.difficulty!==2&&
          (!blocked||!streets.woodAt(aim))){
         const side=passedCoat(from,aim);
         if(side)label='未中 · '+side
       }
       if(range.active){
         const place=range.miss(from,aim);
         if(place)label='未中 · '+place
       }
       const tip=label==='打中掩体'?afterBoard(aim,dir):'';
       storyUI.miss(label,clock,tip)
    }
    if(ramble.active)GardenLookout.report(foes,p,from,aim,clock,options.difficulty,canSee);
    pitch=clamp(pitch-(rifle?.009:.014)*(1-.46*braced)*(crouch?.7:1),-1.18,1.28);
    yaw+=impactOffset*(rifle?.0018:.0036)*(1-.5*ads);
    if(range.active)stock=60;
    if(!stock)storyUI.toast(otherLoaded()?swapHint():slingFollow()||bySling()?
         '鞍边还挂着一枪':'药子用尽　·　用枪托或收枪潜行');
 }
 // Lift the long barrel before solving both arms if the guard faces
 // a solid screen. Do this only at rest. A shot, a reload, a moment with
 // a prop or an inspection keeps the action's actual muzzle and grip.
 const buttOfGun=pt(),tipOfGun=pt();
 function nearScreen(gun){
   gun.updateWorldMatrix(true,false);
   buttOfGun.setFromMatrixPosition(gun.matrixWorld);
   tipOfGun.set(0,0,1.366).applyMatrix4(gun.matrixWorld);
   const dx=tipOfGun.x-buttOfGun.x,dy=tipOfGun.y-buttOfGun.y,dz=tipOfGun.z-buttOfGun.z;
   for(let i=1;i<=8;i++){
     const u=i/8;
     if(!nav.blocked(buttOfGun.x+dx*u,buttOfGun.z+dz*u,buttOfGun.y+dy*u-.32,.05,.36))continue;
     gun.rotation.set(-1.43,.03,-.15,'YXZ');
     gun.position.z=min(.04,gun.position.z);
     break
   }
 }
 let gathered=null,scabbard=null;
 function pose(dt){
    gathered=null;
    if(pack.saddleGun&&!scabbard)scabbard=actors.saddleArm(horse);
    if(scabbard)scabbard.visible=!!pack.saddleGun;
    const mount=steed.motion,feel=royal.pose();
    if(easyShoulder())restAtWillow+=ease(1-restAtWillow,7.6,dt);
    else if(held('Fire')||queued>=clock||held('Aim')||reload||bash||!willow.near(p)&&!southLine.beside(p)&&!wavedThrough())restAtWillow=0;
    else restAtWillow+=ease(-restAtWillow,15,dt);
    woundedArm.hide();saddleWrap?.hide();
    const lying=veil.pose==='fallen',free=!ride&&!mount&&!kneeling&&!pickup&&!leap.active&&!crossingWatch.assisting;
    const stoop=free&&(!veil.pose||lying);
    low=stoop?clamp(low+(crouch?dt:-dt)*6,0,1):0;
    settled=stoop?clamp(settled+(lying?dt:-dt)*GardenInspection.fallRate,0,1):0;
    if(!settled&&!lying)resting=null;
    const bent=max(low*(1-gunRest.straight),settled);
    const stool=kneeling&&!mount&&atFlank;
    braceShade.visible=!!stool;
    if(stool){
      const {edge}=stool;
      braceShade.position.set(edge.x,edge.y,edge.z);
      braceShade.rotation.y=PI-steed.horse.dir;
      for(const q of palmShade)q.visible=royal.mountProgress>.29&&royal.mountProgress<.84
    }
    pillion.respond(taken?{...feel,support:supporting(),armSide,guard:guarding(),reload:aidedLoad()?progress()*gripWeight():0,corner}:null);
    const angle=PI-p.dir,side=cos(p.dir),front=sin(p.dir),show=!!stool||!!mount||mode!=='play'||!fps&&boom>.82||pickup>0;
    const tuck=leap.fold,settling=leap.bend,arc=leap.tilt;
    const floor=(x,z)=>leap.active?tuck*(z>0?.212:.147)+arc*(z>0?.074:-.057):clamp(nav.floor(p.x-side*x+front*z,p.z-front*x-side*z,p.y)-p.y,-.14,.16);
    const prev=hStep;if(!leap.air)hStep+=dt*p.speed*(ride?1.48:3.72);
    horse.g.visible=ride&&(show||fps&&mode==='play'&&abs(norm(yaw-p.dir))<1.78);rider.g.visible=show&&ride;foot.g.visible=show&&!ride;gun.root.visible=show&&!(pickup>0)&&!handsFull()&&!unarmed()&&!crossingWatch.assisting&&!passage.visit?.pulling;
    let seat=p.y+(ride?horse.saddleY:.98)-(crouch?.42*(1-gunRest.straight):0);
    if(!ride||mount)steed.draw(dt,clock);
    if(mount){
      foot.g.visible=gun.root.visible=false;rider.g.visible=true;
      rider.g.position.set(p.x,p.y+mount.shift,p.z);rider.g.rotation.y=angle;
      rider.pose({time:clock,dt:dt||.016,phase:(mount.elapsed*1.83)%1,speed:mount.walkSpeed,
        seated:mount.rise>.51,ride:mount.rise>.51,look:0,duck:0});
    }else if(ride){
      horse.g.position.set(p.x+.18*arc*front,p.y-.054*settling,p.z-.18*arc*side);
      horse.g.rotation.set(-.106*arc-.315*bond.buck,angle,0,'YXZ');horse.g.position.y+=.15*bond.buck;
      if(horse.g.visible)horse.pose(dt,p.speed*(1-.86*tuck),clock,{ride:true,floor,rest:false});
      if(task.id===287&&mode==='play'&&fps&&unarmed()&&horse.g.visible&&!pickup&&!royal.faint&&
          !guarding()&&!royal.sliding&&!bond.action&&!leap.active&&!held('Fire')&&!held('Aim')&&
          !reload&&ads<.05&&abs(norm(yaw-p.dir))<.62&&abs(pitch-.18)<.47){
        gathered=fpsGun.gather(horse,cam,clock)
      }
      pillion.load(pickup>0,taken);
      seat=p.y+horse.saddleY-.054*settling
    }
    if(!mount&&horse.g.visible){
      const [x,z]=wandering()?freeLane():guide.target(step)||path[task.i];
      const dir=norm(bearing(x-p.x,z-p.z)-p.dir);
      const hear=mode==='play'&&!ride&&!threat&&!melee&&!reload&&!held('Fire')&&steed.approach(p);
      tracks.pose(clock,dt,bond,dir,led,earBack,bond.action==='drink',ride?null:p,hear)
    }
    if(mode==='play'&&Math.floor(hStep/PI)!==Math.floor(prev/PI)){
      theatre.step();
      if(ride){hoofAt=clock;sound.hoof(p.speed>5?1:.77)}else sound.play('step',sin(hStep*.5)*.23)
    }
    if(show&&!mount){
      const shift=taken&&ride?pillion.riderShift:0;
      const stand=pt(p.x+front*shift,seat-.98,p.z-side*shift);
      const touchGate=!ride&&gateLeaves.pushing&&gateLeaves.brace(tossPose(),p,bent);
      if(touchGate){
         stand.x+=touchGate.step*touchGate.stride.x;
         stand.z+=touchGate.step*touchGate.stride.z
      }
      const avatar=ride?rider:foot;avatar.g.position.copy(stand);avatar.g.rotation.set(0,angle,0,'YXZ');
      if(lying||bandage||settled>.12||saddleLine.active||keeper.work?.method==='hands')gun.root.visible=false;
      if(dip.depth)gun.root.visible=false;
      if(veil.pose==='bow'){appeal.bend(p,angle);gun.root.visible=false}
      const twist=clamp(norm(yaw-p.dir),-1.35,1.35);
      const shoulder=seat+.414,weight=gunRest.weight;
      let gunPitch=target?atan2(chest(target)-shoulder,target.dist):-.035;
      if(openHand())gunPitch=-.7;
      if(touchGate)gunPitch+=(-.792-gunPitch)*touchGate.press;
      gun.root.rotation.y=angle-twist;
      // At full extension put the bore on the sight line. The barrel
      // itself sways by 6 mm. Allow for that motion and the small angle
      // from the shoulder, even when aiming down at the man's coat.
      const setHigh=ride?0:weight*clamp((eye()-p.y-1.619)/.096,0,1);
      // Keep the comb at the cheek on the way up. A lower stock can
      // clear the near lip yet drive the ball into the far plank when
      // aiming down at a kneeling guard.
      const cheek=eye()-.055+.068*ads-.002*setHigh,across=.195-.074*weight+.047*setHigh;
      gun.root.position.set(stand.x+side*across,shoulder+(cheek-shoulder)*weight,stand.z+front*across);
      if(!ride&&(frontSight.x||frontSight.y)&&gun.root.visible){
        const mark=sightMark();
        const o=gun.root.position,dx=mark.x-o.x,dz=mark.z-o.z;
        gunPitch=atan2(mark.y-o.y,max(.1,hypot(dx,dz)));
        gun.root.rotation.y=PI-bearing(dx,dz)
      }else if(weight>0){
        // The visible gun and the outgoing round share a muzzle. Raise
        // the butt with the cheek before lining up over the timber.
        const mark=sightMark();
        const o=gun.root.position,dx=mark.x-o.x,dz=mark.z-o.z;
        gunPitch+=weight*(atan2(mark.y-o.y,max(.1,hypot(dx,dz)))-gunPitch);
        gun.root.rotation.y-=weight*clamp(norm(bearing(dx,dz)-yaw),-.33,.33)
      }
      // The camera is free to look back even with a passenger. Limiting
      // the *gun* to the neck's rotation used to leave its muzzle at the
      // horse's flank while the ball went out towards the tail.
      const raising=ride&&!reload&&!bash&&!bandage&&!handsFull()&&!pickup&&!stool?
        (held('Fire')||queued>=clock||clock-firedAt<.26?1:min(1,ads*1.35)):0;
      const mark=raising?sightMark():null;
      const aimSeat=seatTurn(mark?norm(bearing(mark.x-stand.x,mark.z-stand.z)-p.dir):0,dt,raising,taken,held('Fire')||queued>=clock);
      if(aimSeat){
        const o=gun.root.position,a=aimSeat.right,b=aimSeat.back;
        o.x+=(stand.x+side*a-front*b-o.x)*raising;
        o.z+=(stand.z+front*a+side*b-o.z)*raising;
        o.y+=raising*.118;
        const dx=mark.x-o.x,dz=mark.z-o.z;
        gun.root.rotation.y+=raising*norm(PI-bearing(dx,dz)+aimSeat.swing-gun.root.rotation.y);
        gunPitch+=raising*(atan2(mark.y-o.y,max(.01,hypot(dx,dz)))-gunPitch);
        aimSeat.pitch=gunPitch
      }
      if(ride)gun.root.position.y-=shieldPose*.22;
      if(restAtWillow&&!raising){
        gunPitch+=(-.589-gunPitch)*restAtWillow;
        gun.root.position.y-=.172*restAtWillow
      }
      gun.pose({time:clock,fray:GardenRamble.onStock(pack),exchanged:pack.exchanged,fire:flash,rest:setHigh,reach:shortDraw(),bore:raising===1?mark:null,improved:pack.improved,pitch:gunPitch,move:p.speed/speed(),reload:progress()*gripWeight(),weapon,bash,parry});
      const spring=tuck*.58+settling*.42;
      if(ride&&!taken)rider.g.userData.pillion=aimSeat||(shieldPose>.01?{lean:.48*shieldPose,twist:0,bank:.04*shieldPose}:null);
      const bodyPose={time:clock,dt:dt||.016,phase:ride?0:leap.air?.674+.061*arc:(hStep/(2*PI))%1,
        speed:ride?0:leap.air?min(2.62,p.speed*.49+1.13*tuck):p.speed,seated:ride,ride,aimSeat,look:aimSeat?aimSeat.look:-twist,duck:shieldPose,
        greet:ride?0:spring,lower:0,ground:spring&&!ride?(x,z)=>tuck*(x>0?.142:.211):undefined};
      const onFoot=()=>lowStep(bodyPose,touchGate?stand.x:p.x,p.y,touchGate?stand.z:p.z,angle,
         resting?.first,settled,touchGate?max(bent,.48*touchGate.press):bent,gun.root.visible);
      if(stool){
        pillion.prop(steed.horse,atFlank,royal.mountProgress,appeal,()=>avatar.pose({...bodyPose,look:0}))
      }else if(saddleLine.active&&ride){
        const restore=saddleLine.bend(rider.g,taken);
        try{avatar.pose(bodyPose)}finally{restore()}
      }else if(skipPose()){
        gun.root.visible=false;bodyPose.binding=true;
        skipping.swingArm(avatar,skipPose(),bent,()=>bent?onFoot():avatar.pose(bodyPose))
      }else if(greetingDog()){
        gun.root.visible=false;bodyPose.binding=true;
        rice.lend(avatar,()=>bent?onFoot():avatar.pose(bodyPose))
      }else if(tossPose()){
        const reach=tossPose();
        if(reach.job==='gate')bodyPose.binding=true;
        if(touchGate)bodyPose.plant=touchGate.step;
        dressing.lend(avatar,()=>bent||touchGate?onFoot():avatar.pose(bodyPose),reach)
      }else if(!ride&&keeper.work?.method==='hands'){
        bodyPose.binding=true;
        keeper.lend(avatar,()=>bent?onFoot():avatar.pose(bodyPose))
      }else if(bandage&&ride){
        saddleWrap??=makeWoundedArm(T,rider,field.linen(rider.g));
        bodyPose.binding=true;
        saddleWrap.draw(bandage,()=>avatar.pose(bodyPose))
      }else if(bandage){
        bodyPose.lower=.484;bodyPose.binding=true;
        woundedArm.draw(bandage,()=>bent?onFoot():avatar.pose(bodyPose))
      }else if(!ride&&crossingWatch.assisting)crossingWatch.assist(avatar,bodyPose);
      else if(passage.visit?.pulling){
        bodyPose.binding=true;
        passage.haul(avatar,()=>bent?onFoot():avatar.pose(bodyPose))
      }else if(bent)onFoot();
      else if(setHigh&&gun.root.visible&&!ride){
         // The coat and braid rise with him. Both feet pivot at the
         // front of the shoe, and the heel follows the standing leg.
         const rig=avatar.g.userData,old=rig.storyFoot;
         // The shoe has a curved sole. At .58 radians the contact
         // rolls from the ball of the foot to the tip. The vertical
         // profile is fitted to the sole vertices (within .3 mm).
         const t=setHigh;
         const lift=t*(.0472+t*(.0976-t*(.0602+t*(.0313-.0263*t))));
         const forward=t*(.0505+t*(.0137+.009*t));
         avatar.g.position.y+=lift;
         rig.storyFoot=(sign,leg,pole)=>{
            old?.(sign,leg,pole);
            leg.foot.x+=sin(leg.yaw)*forward;leg.foot.z+=cos(leg.yaw)*forward;
            leg.roll+=.58*t
         };
         bodyPose.lower=.041*setHigh;
         try{avatar.pose(bodyPose)}finally{rig.storyFoot=old}
         avatar.head.position.x-=.027*setHigh;
         avatar.head.position.y+=.024*setHigh;
         avatar.head.rotation.z+=.12*setHigh
      }else avatar.pose(bodyPose)
      if(dip.depth)dip.place(avatar.g.position,-1.58);
      if(veil.pose==='bow')appeal.drape()
    }
    if(saddleLine.active&&ride){
       if(mode==='play'&&fps)gathered=fpsGun.haul(cam,saddleLine.age,saddleLine.side);
       saddleLine.draw(p,seat,show?rider.g:null,gathered?.job==='haul'?gathered.world:null)
    }
    if(show){
     const blink=Math.exp(-Math.pow(Math.sin(1.02*clock+.69)*12,2));
     playerFaces[ride||mount?1:0].act({t:clock,worry:.34,open:.08+.041*sin(clock*4.6),blink,heat:.24,look:.249*sin(clock*.74)});

    }
    if(taken||task.obj==='royal')onDuty();
    throne.update(task,taken,clock,interact,p);
    king.root.visible=mode!=='won'&&(taken?show||!ride&&veil.pose!=='water':task.obj==='royal'&&task.performed);
    if(king.root.visible){
      if(pickup>0)pillion.pose(p,seat,clock);
      else if(stool)pillion.footstool(steed.horse,atFlank,royal.mountProgress,clock);
      else if(kneeling||taken&&(!ride||mount)){
        // Stay within arm's reach, on a tested patch of the player's own
        // walkable surface. There is no second route that can go astray.
        const h=steed.horse;
        const stepUp=mount?mount.mount?1:mount.rise:0;
        const lift=stepUp*stepUp*(3-2*stepUp);
        const place=GardenEscort.beside(p,armSide,h,nav,streets,held('Aim'));
        const {x,z}=place;armSide=place.arm;
        const y=nav.floor(x,z,p.y);
        king.root.position.set(x+(h.x+sin(h.dir)*pillion.passengerShift-x)*lift,
            y+(h.y+horse.saddleY-y)*lift+.115*sin(PI*lift)-(crouch?.23:0),
            z+(h.z-cos(h.dir)*pillion.passengerShift-z)*lift);
        king.root.rotation.y=turn(angle,PI-h.dir,lift);
        const followLow=veil.pose==='bow'?1:bent;
        if(followLow)lowSeat({time:clock,move:p.speed/2.27,speed:p.speed,phase:hStep/(2*PI)},x,y,z,angle,resting?.other,settled,followLow,false);
        else king.pose({mount:lift,ride:lift>.94,time:clock,move:p.speed/2.27,down:lift>.94?0:crouch?.32:supporting()?.087:.038})
      }
      else if(!taken&&task.obj==='royal'){
        throne.pose();
        if(!mount&&(ready)&&mode==='play'){
          reveal+=dt;
          throne.view(cam,Math.min(1,reveal/3),'reveal')
        }
      }
      else{
        if(!taken){
          king.root.position.set(task.x,nav.floor(task.x,task.z),task.z);
          king.root.rotation.y=atan2(p.x-task.x,p.z-task.z)
        }else{
          king.root.position.set(p.x+front*pillion.passengerShift,seat+.027,p.z-side*pillion.passengerShift);
          king.root.rotation.y=angle
        }
        king.pose({mount:taken?1:0,ride:taken,time:clock,duck:shieldPose})
      }
      if(taken){
        const strength=pickup>0?(pillion.timing?.clasp||0):feel.clasp;
        royalHead.userData.sculpt.act({t:clock,worry:.18+.65*strength,open:.116+.061*sin(clock*3.82)+.09*strength,
          blink:feel.weak?1:Math.exp(-Math.pow(Math.sin(.93*clock+.13)*12,2)),heat:.62,up:-.22+.44*strength,look:-.12+.17*sin(clock*.92)});
      }
    }
    keeper.draw(mode==='play'?dt:0,clock);
    const landed=raiders.begin(mode==='play'?dt:0,clock);
    if(landed&&dist(p,landed.x,landed.z)<20){
       const roll=landed.sheet.key,shoe=landed.sheet.kind==='stare';
       sound.play(shoe?'shoeBell':roll?'setDown':'rustle',sin(bearing(landed.x-p.x,landed.z-p.z)-yaw));
       if(!moment&&!arrived&&!royal.question&&!melee&&!threat){
          storyUI.toast((shoe?'虎头鞋落地':roll?'画轴落地':'红绸落地')+'　·　'+(storyUI.touching?'靠近点「'+landed.sheet.order+'」':'靠近按 U '+landed.sheet.order))
       }
    }
    if(task.watch)task.watch.dress=raiders.dress;
    const atNight=nightRound()&&!ramble.shade;
    let warden=null,carrying=null;
    for(const team of [foes,rearGuard])for(const e of team){
      const a=e.unit,departed=e.departure!=null;
      if(team===rearGuard&&mode==='play'){
        if(departed)shunts(e,dt);else e.die+=dt
      }
      const proximity=dist(e,p.x,p.z);
      if(!departed&&e.die>=1.4&&!e.retired&&(proximity>55||(!e.wounded||!e.fellow&&e.die>6.5)&&underCover(e.x,e.z,e.y)))e.retired=true;
      a.root.visible=!e.retired&&proximity<158&&e.approach!=='waiting'&&(!departed||e.die<1);
      if(!a.root.visible)continue;
      if(atNight&&team===foes&&GardenRamble.bearer(e,task.id))warden=e;
      a.root.position.set(e.x,e.y,e.z);a.root.rotation.y=e.dir;
      const pace=clamp(e.stepTime===clock?e.stepPace/2.43:e.move,0,1);
      e.gait=(e.gait||0)+ease(pace-(e.gait||0),15,dt);
      e.slide=(e.slide||0)+ease(e.strafe-(e.slide||0),17,dt);
      const readyGun=e.hp&&e.alarm&&e.clear&&!e.ranks&&!e.checkFire&&!e.tarry&&!e.buddy&&!e.holdFire&&!e.duck&&!(e.balanceAt>clock)&&!e.signal&&!e.relief&&!e.reload&&!e.bound&&!e.bounding;
      const raise=readyGun?GardenPatrol.fileLift(e,clock):e.gateSign?.elapsed>=0?
        e.gateSign.low:e.hp&&e.notice>.25?.23:0;
      e.watchAim=(e.watchAim||0)+ease(raise-(e.watchAim||0),9,dt);
      if(!e.fellow&&e.die>(e.wounded?6.5:1.7)&&!(clock-e.restSince<.64))continue;
      const work=task.watch?.actor===e&&(e.hp||e.keepWorking)&&task.watch.still&&!e.alarm&&!e.fire&&!e.stun&&!e.reload?
        task.watch.posture:raiders.compose(e,mode==='play'?dt:0,clock);
      const rest=e.hp>0&&proximity<48&&!e.clear&&!e.fire&&!e.reload&&!e.bash&&!e.stun;
      if(e.turnTail){
         const k=exp(-8.5*(mode==='play'?dt:0));
         e.turnTail.face*=k;e.turnTail.rise*=k;
         if(e.turnTail.rise<.015||!e.hp||e.stun||e.lookBack)e.turnTail=null
      }
      if(e.lookBack||e.backStep){
         e.backStep=e.lookBack?.body??e.backStep*exp(-10*(mode==='play'?dt:0));
         if(abs(e.backStep)<.001)e.backStep=0;
         a.root.rotation.y+=e.backStep
      }
      if(warden===e)carrying=GardenRamble.carried(e,chest(e),clock,e.dist);
      a.pose({time:clock,ground:nav,who:e,stoop:e.stoop,work:GardenRamble.blink(e,clock)||comrade.gesture(e,clock)||GardenRanks.gesture(e,clock)||GardenMercy.gesture(e,clock,e.lostGun&&clock-e.departure<.96?salvage.droppedBy(e.number)?.prop?.root.position:null)||relief.gesture(e,clock)||horsePass.gesture(e,clock)||GardenInspection.gesture(e,clock)||GardenPatrol.gesture(e,clock)||GardenLookout.gesture(e,clock)||GardenRamble.palm(e)||inquiry.gesture(e,clock,warden===e?carrying:null)||cornerWatch.gesture(e,clock)||work||GardenPatrol.look(e,rest?nearScreen:null,clock),fire:e.fire,move:e.gait,down:min(1,e.die/(e.close?.67:e.high?.69:.78)),
        wounded:e.wounded,trauma:clock-(e.traumaAt??-10),handed:e.handed,high:e.high,close:e.close,
        pitch:atan2((e.sighted?.y??eye())-e.y-1.41,max(2,e.dist))*e.watchAim-(1-e.watchAim)*(.38+.036*sin(clock*1.74+e.pattern)),
        bash:e.bash,stun:min(1,e.stun*2.5),cover:e.cover,strafe:e.slide,reload:progressOf(e)});
      // Strike on the contact frame. Keep the spare low-detail actors
      // audible if the articulated uniforms failed to load.
      const onEdge=e.street?.other&&e.street.moving;
      if(!departed&&e.hp&&proximity<(onEdge?24:e.trace?18.8:11.4)&&mode==='play'&&dt>0&&clock>(e.nextBoot||0)){
        const foot=a.footfall;
        if(foot||!a.hasSoles&&e.gait>.54){
          const spot=foot?{x:foot.px,z:foot.pz}:e;
          const near=dist(spot,p.x,p.z)<18.5&&cornerWatch.foot(e,p,clock);
          const gate=e.inquiry?.door&&e.inquiry.lead&&dist(spot,p.x,p.z)<10&&
             dist(spot,e.inquiry.x,e.inquiry.z)<9;
          const stepAt=gate&&e.stepPace>.6?{gate:true,
            closer:(p.x-spot.x)*sin(e.dir)+(p.z-spot.z)*cos(e.dir)>0}:onEdge?{post:true}:undefined;
          if(ear.play(near?'closingBoot':'boot',spot,p,yaw,clock,stepAt))e.bootAt=clock;
          e.nextBoot=clock+(foot?.11:.28+.115*(1-e.gait)+.025*(e.idx%3))
        }
      }
      if(e.shedAt!=null)a.barrel.visible=false
    }
    rout.tick(mode==='play'?dt:0,p,foes,{yaw,pitch,eye:eye(),aim:held('Aim'),shot:clock-firedAt<.17,
      remember(m){if(mode==='play')pack.roadBook=GardenEncounters.mark(pack.roadBook,m)},
      speak(line,seconds){
        if(captionTime||activeCombat||royal.question||ready||arrived||moment)return false;
        say(line,seconds);return true
      }
    });
    raiders.tick(dt,clock,foes,cam);
    const seen=task.watch?.actor;
    if(mode==='play'&&seen?.hp&&!seen.remembered&&seen.clear&&seen.unit.root.visible&&task.watch.wrap>.63&&task.watch.still&&task.id===169){
      const q=pt(seen.x,seen.y+1.21,seen.z).project(cam);
      if(abs(q.x)<1&&abs(q.y)<1&&abs(q.z)<1)seen.remembered='wrap'
    }
    const knock=raiders.check(cam);
    if(knock&&mode==='play'){
      const at=raiders.workState(),theta=bearing(at.x-p.x,at.z-p.z)-yaw;
      if(knock==='stare')sound.play('breath',sin(theta),{back:-cos(theta),distance:dist(p,at.x,at.z)});
      else ear.play(knock==='bell'?'bronze':knock==='tug'||knock==='scroll'?'rustle':'clasp',at,p,yaw,clock)
    }
    if(mode==='play'&&!captionTime&&!activeCombat&&!royal.question&&!ready&&!arrived&&!moment&&!panShot.active){
      const voice=raiders.speak(cam,task.id);if(voice)say(voice.line,2.55,false,voice)
    }
    tracks.clearance(cam.position);
    signals.tick(dt,clock,p);
    if(task.id===123&&mode==='play'&&ford.island){
      const age=task.probe==null?-1:clock-task.probe;
      ford.island.tick(dt,clock,age,p.x);
      if(!arrived&&!task.echo&&age>2.1){
        const q=ford.island.point;
        task.echo=true;
        storyUI.toast(GardenMusket.direction(bearing(q.x-p.x,q.z-p.z)-yaw)+'　·　湖上三声回枪')
      }
    }
    const reach=atKeg();
    field.tick(dt,{time:clock,shot:task.rung,diverted:task.diverted,attending:reach>.001?{reach,camera:cam}:null,known:task.id===134&&!cleared&&!!pack.ninth,palm:task.palmAt!=null?clock-task.palmAt:null,pointAt:task.id===134&&task.signed?task.pointAt:null,signal:task.id===134&&!cleared?task.watch?.open:undefined,done:arrived||!!task.rung||!!task.extinguished,progress:interact,underFire:activeCombat,x:p.x,z:p.z,view:yaw,aim:ads>.4||held('Aim'),foes,cleared,ride,discharge:clock-firedAt<.24});
    if(mode==='play'){guardReply(dt);waitWest(dt);footprints(dt)}
    actors.lantern(warden?.unit,clock,carrying,shotReach,nav,p,ramble.shade);
    if(warden){
       const lamp=warden.inquiry?.lamp;
       warden.litFor=lamp&&carrying?.lift>.56&&(lamp.aim||lamp.asked)?lamp.mate:null
    }
    actors.tick(dt);
    stagecraft.handleHorse(mode==='play'&&!ride&&!mount&&!taken&&!activeCombat&&!arrived&&!ready&&!panShot.active?bond:null,clock)
 }
  const sightStack=[];
  function project(el,v,visible){
    if(visible)v.project(cam);
    if(!visible||v.z>1||v.z<-1||abs(v.x)>.99||abs(v.y)>1){
      el.style.display='none';return false;
    }
    el.style.display='';
    const x=(1+v.x)*innerWidth/2;
    let y=(1-v.y)*innerHeight/2;
    if(el!==label){
      // The icon's anchor is the bottom tip. Keep it above the firing
      // line at long range and stack nearby health bars clear of it.
      const px=clamp(min(innerWidth,innerHeight)*.1,74,108)/108;
      const pad=(ads>.4?32:40)*px, sy=innerHeight*.45;
      const dx=abs(x-innerWidth*.5);
      if(dx<pad+14&&y>sy-pad&&y<sy+17)
        y-=min(1,(pad+14-dx)/10)*(y-sy+pad);
      for(let i=0;i<sightStack.length;i++){
        const other=sightStack.find(p=>abs(p.x-x)<30&&abs(p.y-y)<18);
        if(!other)break;
        y=other.y-18;
      }
      sightStack.push({x,y});
    }
    el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)';
    return true;
  }
 function interactionWords(gun){
   if(keeper.work&&!threat)return keeper.work.method==='road'?'守住路口　·　等他系好':'替冯六抻平布头';
   if(saddleLine.pin&&!threat)return saddleLine.pulled?'木障落下':'收绳　·　套红结';
   if(saddleLine.active&&!threat)return saddleLine.status()?.stow?'收绳　·　把枪挂上鞍':pack.improved?'收绳　·　弹包':'收绳　·　线膛枪';
   if(kneeling){
     if(steed.motion)return '';
     if(!steed.near(p))return '等枣红到身边';
     return royal.mountProgress>0&&!held('KeyE')?'等他站稳　·　按住 E 再扶':'跪稳　·　按住 E'
   }
   if(royal.care)return '扶住肩膀';
   if(!ready||arrived)return '';
   if(canCallGuard())return storyUI.touching?'按 E　问路':'U 招呼侍卫救人　·　E 问路';
   if(task.obj==='royal'&&!ride&&steed.phase==='coming')return '枣红正在赶来';
   const action=leg&&signals.aim.hp?signals.byHand:task.id===287&&!ride?'扶他进去':task.interact;
   if(task.releaseSupport)return (storyUI.touching?'松手再点':'松开 E 再按')+'　·　'+action;
   if(gun&&!storyUI.touching&&!threat&&observing()&&!workInHand())
      return '1 拾线膛枪　·　E '+action;
   const hint=observing()?(handling()==='listen'?'靠近听取':'面向线索')+'　·　按 E　':inputLabel();
   return hint+action
 }
 function updateHud(){
   chipLamp=mode==='play'?findChinaLamp():null;
   if(options.toggle&&!moment&&!ford.active){
     // A hidden button must not keep invoking a different action.
     if(!veil.pose){
       for(const c of ['KeyH','KeyC','ControlLeft','ControlRight'])switches.drop(c)
     }
     if(!passage.visit?.available&&!crossingWatch.action)switches.drop('KeyU');
     if(!ready&&!kneeling&&!carrying()&&!canBind()&&!careHint)switches.drop('KeyE');
     if(ready||arrived||kneeling)for(const k of ['KeyW','ArrowUp','ShiftLeft','ShiftRight'])switches.drop(k)
   }
   boreObstructed=muzzleCovered();raiseHint=checkLowAim();sleeveHint=readSeam();
   const movingEdge=readCrossing();
   if(!sleeveHint)sleeveHint=movingEdge;
   boardRead=readPanel();
   const aimedAt=GardenPatrol.nextGun(foes);
   vfx.shine(aimedAt&&!arrived&&!range.active&&mode==='play'?foes:null,warningTime(),task.dark,clearShot);
   const rushing=threat&&foes.filter(e=>e.hp&&e.bash>0&&e.bash<.74&&e.dist<3.02&&e.clear&&!e.stun)
     .sort((a,b)=>b.bash-a.bash)[0];
   const close=rushing&&(!aimedAt||aimedAt.checkLane||shield>0||(.74-rushing.bash)*1.25<=aimedAt.warning);
   const danger=close?rushing:aimedAt;
   alert.hidden=!danger||range.active||arrived||!close&&shield>0;
   const sidestep=!alert.hidden&&!close&&firstThreat(aimedAt);
   document.getElementById('stDodge')?.classList.toggle('evade-shot',!!sidestep);
   if(!alert.hidden){
     alert.classList.toggle('looking',ads>.63&&!close);
     const dir=norm(bearing(danger.x-p.x,danger.z-p.z)-yaw);
     const source=pt(danger.x,chest(danger),danger.z),screen=source.clone().project(cam);
     const signal=GardenMusket.incoming(dir,screen.x,innerWidth);
     const outside=!close&&signal.edge&&!danger.checkLane&&options.difficulty!==2&&
        !held('Aim')&&ads<.22&&abs(screen.x)>1.018;
     const edge=outside?.90*atan2(1,cam.projectionMatrix.elements[0]):1.15;
     behind.hear(clock,yaw+dir,close,edge);
     if(soldiersCall?.unit===danger&&soldiersCall.until>clock)
       signal.where=fileCover.side(dir,signal.where);
     if(signal.edge)alert.dataset.edge=signal.edge;else delete alert.dataset.edge;
     if(close)alert.dataset.close='1';else delete alert.dataset.close;
     const leftTime=close?(.74-danger.bash)*1.25:danger.warning;
     const passing=!close&&!!danger.checkLane;
     if(passing)alert.dataset.wait='1';else delete alert.dataset.wait;
     if(!passing&&leftTime<=.6)alert.dataset.late='1';else delete alert.dataset.late;
     const left=(signal.center*100).toFixed(1)+'%';
     if(alert.style.left!==left)alert.style.left=left;
     // Match the horizontal bearing without a second floating nameplate.
     // Rear, offscreen, obstructed and waiting guns keep their text cue.
     if(!close&&!passing&&signal.pin!=null&&screen.z>0&&screen.z<1&&abs(screen.y)<1&&
        options.difficulty!==2&&danger.unit.root.visible&&
        !vfx.blocked(cam.position,source)&&clearShot(cam.position,source)){
        if(!alert.dataset.pin)alert.dataset.pin='1';
        const dx=signal.pin.toFixed(1)+'px';
        if(alert.style.getPropertyValue('--barrel')!==dx)alert.style.setProperty('--barrel',dx)
     }else delete alert.dataset.pin;
     let evade=ride&&shieldRest<=0?(storyUI.touching?'伏低':'C 伏低'):leftTime<=.6?'快闪开':'找掩护';
     if(sidestep)evade=storyUI.touching?'点闪避':'Z 闪避';
     if(close){
       const face=abs(dir)<1.16;
       evade=face&&parry>.4?'继续按住':ride&&(handsFull()||!face)?'策马离开':
         !face?'转身格挡':storyUI.touching?'按住格挡':'右键格挡'
     }else if(guarding()&&shieldRest>0){
       const cover=shoulder(aimedAt);
       // A shoulder keeps the passenger safe. The rider still takes the hit.
       if(cover.rear)evade=cover.protected?'已护住他':storyUI.touching?'摇杆回中':'松开左右键';
       else evade='松手横移'
     }
     const lined=!close&&!guarding()&&held('Aim')&&ads>.55&&target?.unit&&
         target.hp&&target.departure==null&&!target.disarmed&&!boreObstructed&&!triggerBlocked();
     // Do not order the rider to step out of a clean shot. Distinguish
     // a duel from a different soldier firing across the player's line.
     const msg=passing?signal.where+(danger.checkLane.care?'　他放低枪，避开包扎的人':danger.checkLane.empty?'　他收枪让人撤走':'　他在等同伴让开'):lined?target!==danger?signal.where+(danger.volley?'还有两杆枪':'还有一杆枪'):
        danger.volley?'两杆枪瞄着你':leftTime<=.6?'他要开枪了':'他也在瞄你':
        signal.where+(close?'近身':danger.volley?'排枪':'来枪')+'　'+evade;
     if(alert.firstChild.textContent!==msg)alert.firstChild.textContent=msg;
     alert.lastChild.style.transform='scaleX('+clamp(close?1-danger.bash/.74:danger.warning/warningTime(),0,1)+')'
   }
   dropped.style.display='none';
   if(range.active){
      const r=range.result(),tip=r.stage===0?(storyUI.touching?'按住瞄准　·　点射击':'右键举枪　·　左键射击　或用 I / O'):r.stage===1?'跟随靶心，等它转向时开枪':r.stage===2?'门洞远靶　·　停步稳住准星':r.stage===3?(storyUI.touching?'跟着靶心移动，再点射击':'随靶转动，试试短铳'):'远近交替　·　装填时可换枪';
      const nearest=range.targets.filter(e=>e.hp).sort((a,b)=>a.dist-b.dist)[0];
      storyUI.update({...details(),ride:false,crouch,weapon,fps,sightTime:clock,sightShot:firedAt,blocked:triggerBlocked(),sightSpeed:0,braced,aimRange:target?.dist||0,
        keySight:keySight.active&&held('Aim'),hp:100,ammo:clip[weapon],reserve:-1,reload:progress(),loadFrom,nextGrip:nextGrip(),partial:retained(weapon),spareGrip:spareGrip(),loadStop:loadUntil>clock?loadStop:'',loadStep:loadStep(),pendingFire:!!finishingPress,escort:false,objective:r.caption,
        swap:otherLoaded()?swapHint():'',follow:!!mayDrawSecond(),drawingSecond:!!secondPress,drawLeft:draw,
        loadPlan:reloadPlan(),reachingLoad:!!(reload&&raiseLeft),
        prompt:range.wait||reload||mayDrawSecond()||secondPress?'':keySight.active&&r.stage===0&&held('Aim')?
           '方向键微调　·　O 射击':ads>.22?'':tip,distance:nearest?.dist||0,angle:nearest?norm(bearing(nearest.x-p.x,nearest.z-p.z)-yaw):0,
        auto:false,aim:!!target,use:false,focus:aimed,ads,dodge:0,timer:null,melee:false,parry:false,smoke:0,goal:'演武场',near:false,
        interaction:'',interactionProgress:0,allies:'试射',progress:(r.stage+1)+' / 5',time:r.time});
      return
   }
   const aids=GardenRoad.aids(options),allowMarks=aids.markers;
   const road=wandering()?{arrow:0,trail:[],distance:0,cue:'',bend:'',waiting:false,
      contacts:allowMarks?foes.filter(e=>e.hp&&e.clear&&e.alarm&&e.dist<48).map(e=>[e.x,e.z]):[]}:
      guide.info(p,yaw,step,task,allowMarks?foes:[]);
   road.fast=gait>.67;
   if(!ride&&!steed.motion&&!steed.away&&(index>=stable||guide.goal?.id===4||steed.tied(p)))
      road.horse=[steed.horse.x,steed.horse.z];
   if(arrived){road.cue='已抵达';road.arrow=0}
   else if(ready&&field.speaker)road.arrow=norm(bearing(field.speaker.x-p.x,field.speaker.z-p.z)-yaw);
   const destination=!ready&&!arrived?(guide.mark||guide.goal):null;
   const hitch=southLine.beside(p)&&(task.moored||!lineBusy())?southLine.post:null;
   // The local cue describes the post. The actual itinerary still leads
   // to the willow and comes straight back when the rider walks on.
   if(hitch){
      road.arrow=norm(bearing(hitch.x-p.x,hitch.z-p.z)-yaw);road.distance=dist(p,hitch.x,hitch.z);
      road.cue='系缆桩';road.trail=[[hitch.x,hitch.z]];road.bend='';road.detour=road.waiting=false
   }
   const subject=hitch||destination||field.speaker||task,x=subject.x,z=subject.z;
   const distance=ready?dist(p,x,z):road.distance,angle=road.arrow;
   const final=!wandering()&&(destination||step===task.i)&&!road.waiting&&!road.detour;
   const text=destination?.name||(field.speaker&&distance<18?subject.name+' · '+subject.action:task.name);
   if(label.firstChild.textContent!==text)label.firstChild.textContent=text;
   sightStack.length=0;
   signals.tag(cam,!!allowMarks&&!arrived);
   const fallenGun=availableGun(),saddleDrop=ride?saddleLoot():null;
   // An old rifle can lie in line with the hand. Allow a moment to
   // see that face, even before the first words. Keep pickup, loading
   // and any warning from a second barrel immediately available.
   const showing=task.thread&&!task.thread.done&&!held('Aim')&&ads<.22&&
      foes.some(e=>e.gateSign?.thread&&e.gateSign.giving&&e.gateSign.age<4.36&&inViewOf(e));
   const useRound=!clip.rifle&&dryPistol();
   if(!arrived&&!veil.pose&&ads<.32&&!fallenGun&&!saddleLine.active&&(!pack.improved||stock<8||useRound||ride&&(stock<24||!pack.saddleGun))){
     const d=salvage.nearest(p,pack.improved?12:24,false);
     if(d&&(!showing||dist(p,d.x,d.z)<6.32)){
       const at=pt(d.x,d.y+.25,d.z);
       if(clearShot(cam.position,at)&&!vfx.blocked(cam.position,at)){
         let text=(useRound?'走近补一枪':ride&&pack.improved&&!pack.saddleGun?(stock>=24&&clip.rifle?'可挂枪':'枪和弹包'):pack.improved?'弹包':'线膛枪')+' · '+Math.ceil(dist(p,d.x,d.z))+' 米';
         if(ride&&dist(p,d.x,d.z)<5.4){
            if(saddleLoot(true)&&!storyUI.touching)text+=saddleDrop?'　3 收弹包　4 挂枪':'　4 挂枪';
            else if(saddleDrop&&!storyUI.touching)text+=(useThird()?'　3':'　U')+(pack.improved?' 收弹包':' 挑枪');
            else if(abs(p.speed)>4.85)text+='　放慢马步'
         }
         if(dropped.firstChild.textContent!==text)dropped.firstChild.textContent=text;
         // Keep the pin on the rifle. If two men are reaching above
         // it, move just the words into the open side of the frame.
         const casualty=!ride&&foes.find(e=>e.number===d.id&&e.wounded&&
           (e.fellow||e.selfCare||e.die<3.24||clock-e.restSince<.63));
         // On a return visit the man stooping over this gun may
         // come from either flank. Leave his face and hands clear.
         const man=d.white&&task.fray?.read&&task.fray.scout;
         const bending=man?.hp&&man.inquiry?.kind==='cloth'&&man.clear&&inViewOf(man);
         if(!casualty&&!bending)delete dropped.dataset.side;
         if(project(dropped,at,true)&&(casualty||bending)){
           const px=(1+at.x)*innerWidth*.5;
           const old=dropped.dataset.side;
           const left=px>157&&(px>innerWidth-157||px<innerWidth*.5+(old==='left'?22:-22));
           let side=left?'left':'right';
           if(bending){
              const edge=(pt(man.x,chest(man),man.z).project(cam).x-at.x)*innerWidth*.5;
              if(abs(edge)>12)side=edge>0?'left':'right';
              else if(old&&old!=='below')side=old;
              // In portrait the gun can be one palm from the edge.
              // Hang the caption from the pin instead of the man's hand.
              if((side==='left'?px:innerWidth-px)<157)
                 side=min(px,innerWidth-px)>74&&at.y>-.56?'below':left?'left':'right'
           }
           if(old!==side)dropped.dataset.side=side
         }
       }
     }
   }
   const clue=wayside.clue(cam);
   if(clue&&allowMarks&&!arrived&&!activeCombat&&ads<.24){
     const words=clue.title+'　'+Math.ceil(dist(p,clue.x,clue.z))+' 米';
     if(blue.firstChild.textContent!==words)blue.firstChild.textContent=words;
     project(blue,pt(clue.x,clue.y,clue.z),true)
   }else blue.style.display='none';
   const mark=pt(x,(subject.y??nav.floor(x,z))+(field.speaker?2.12:2.44)+sin(clock*3)*.045,z);
   const show=!hitch&&aids.line&&final&&!arrived&&!ready&&ads<.24&&!activeCombat&&!interact&&distance>2.8&&distance<82&&!(signals.aim?.hp&&signals.aim.clear&&allowMarks);
   project(label,mark,show&&nav.cameraReach(cam.position,mark)+.58>=cam.position.distanceTo(mark));
   for(const e of foes){
     if(project(e.mark,pt(e.x,chest(e)+.92,e.z),allowMarks&&(e.clear||revealing>0)&&e.approach!=='waiting'&&e.hp>0&&e.dist<50)){
       e.mark.firstChild.firstChild.style.transform='scaleX('+e.hp/100+')';
       e.mark.classList.toggle('leader',!!task.command&&e.idx===(task.leader??0));
       e.mark.classList.toggle('ready',!!e.warning);e.mark.classList.toggle('stab',!!e.bash);e.mark.classList.toggle('locked',e===target)
     }
   }
   const prompt=arrived?'':threat||melee||canAnswerBlow()?nearHands(rushing):navBlock>.55?obstructionTip(road):
     leg&&task.dark&&!activeCombat?'收枪靠近　·　借暗处潜行':
     leg&&signals.aim.hp&&signals.aim.dist<52?(activeCombat?
        (ads?'瞄准'+signals.label:(pack.smokeWait?'横移避枪':storyUI.touching?'横移或放烟':'横移或 G 放烟')+'　·　脱身后再'+signals.byHand):
        '瞄准'+signals.label+'射击　·　也可上前'+signals.byHand):
     activeCombat&&!aimed?(pack.smokeWait?'横移避枪　·　找掩护':ads?clip[weapon]&&!reload&&!draw?'F 屏息稳手':'':'G 放烟避枪　·　横移找掩护'):silent&&!cleared&&!activeCombat?(ride?'缓行过哨　·　收起兵器':'C 蹲伏潜行，避开哨兵'):!looseRein&&!activeCombat&&!ads&&elapsed<16?'W 前行　·　看印子，听脚步':'';
   const stage=activeCombat&&task.waves>1?'　'+(wave+1)+'/'+task.waves:'';
   const stakes=task.id===254?'看火星，护住后座过引桥':ROAD_STAKES[chapter];
   const north=bankKey();
   const bankOrder=north&&!guide.mark&&(atBend()||!guide.goal||byHall())?
     (atBend()?'贴北岸进东夹道':byHall()?'西边的钟还没响':pack.firstRide?.helped?'西去给田叔敲钟':'西配房敲钟')+
       (storyUI.touching?(atBend()?'':'　·　也能直入东夹道'):'　·　Y '+north):'';
   const call=mayWhistle();
   const reply=!activeCombat&&!threat&&!ready&&!arrived&&!held('Aim')&&!held('Fire')&&
       !destination&&!pickup&&(willow.order(clock)||(call?(storyUI.touching?'去柳下查船票　·　也能吹声哨':'去柳下查船票　·　Y 吹声哨试试'):''));
   const boatKey=lineAction();
   const quayOrder=southLine.beside(p)&&!lineBusy()?southLine.cue(p,storyUI.touching):'';
   // Local knowledge isn't a waypoint. Leave K and the atlas on the
   // chosen route; don't print its distance beside an unrelated clue.
   const reins=canSeekHorse()&&steed.tied(p)&&!threat&&!melee;
   const byHorse=reins&&!guide.mark&&roadWind.until<=clock;
   const local=byHorse?'东石桥　·　枣红就在这儿':
      !ramble.active&&index<stable&&(task.traceUntil||task.shortPrint)?readHoof():'';
   const goal=bankOrder||quayOrder||reply||local|| (ramble.active?walkOn():ferry.ashore&&!destination?(storyUI.touching?'随处看看　·　点找船回岸':'随处看看　·　X 找船回岸'):destination?forkOrder():roadside&&!ready&&!arrived&&!threat&&!melee&&navBlock<=.55?stakes||liveOrder(stage):liveOrder(stage));
   const mountKey=ferry.ashore?'找船':canMarkHorse()?(!arrived&&steed.tied(p)?'解缰':guide.goal&&!guide.mark?'原路':'寻马'):
     index===stable&&ready&&!arrived&&steed.tied(p)?'解缰':index<=stable||steed.away||kneeling&&!taken?'':kneeling?'停下':steed.motion?'候':ride?'下马':steed.near(p)?'上马':steed.phase==='coming'?'赶来':'唤马';
   const question=offered();
   if(!question)preferences.quietQuestion();
   else if(mode==='play'&&question!==lastQuestion){
     remember('咸丰　'+question.text);lastQuestion=question
   }
   const offer=task.watch?.parley&&!cleared;
   const atDock=!!pier(),shore=canSkip()&&clock>=throwAt;
   const concealKey=atDock&&crouch?'起身':atDock||ferry.ashore&&!canDive()||ride||arrived||pickup||leap.air||leg&&ready&&!activeCombat||signals.lamp.reach?''
     :offer?'示意':canDive()?'潜水':byBody()?'装死':!index&&crossingWatch.gate?'示弱':
       !cleared&&!ready||foes.some(e=>e.hp>0&&e.approach!=='waiting'&&e.dist<19)?'低头':'';
   const disarmable=mayDisarm()||mayCallEarly(),kite=kiteByHand(),parcel=kite||reachWork()||reachParcel()||meetShoe()||meetTea()||reachUmbrella()||offerPit();
   const offerRoll=parcel||atDock||mayVisitLight()||canMeet()||canTakeSilk()?null:rollOffer();
   dressingCue=offerRoll?.kind;
   dressingFor=offerRoll?.a?.f;
   const clockKey=byPool(),pageKey=pageInHand(),leaveKey=readDayOff();
   const waiting=until=>until>clock?Math.ceil(until-clock)+' 秒':'';
   const paper=ramble.active&&!ramble.trial&&elder.near(p,8.44)&&paperBeside()&&paperCue();
   const fromSide=behind.offer(clock,yaw);
   const turnFrom=fromSide&&canLookBack()?fromSide:0;
   const glanceWord=turnFrom&&abs(turnFrom)<=1.15?(turnFrom<0?'向左看':'向右看'):'回看';
   const byYang=veil.pose==='fallen'&&stoneBeside();
   const hisThrow=byYang&&task.stone?.toss!=null;
   const hand=kneeling||saddleLine.active?[]:veil.pose==='bow'?[...(switches.has('KeyH')?[['KeyH','起身']]:[]),...(offer?task.watch.site.hands.map((label,i)=>['Digit'+(i+1),label]):[['KeyC','跪叩'],['Digit1','递钱'],['Digit2','指路'],['Digit3','装哑']])]:[
     ...(turnFrom?[['KeyP',glanceWord]]:[]),
     ...(disarmable?[['KeyU','缴械']]:crossingWatch.action?[['KeyU',crossingWatch.action]]:passage.visit?.available?[['KeyU',passage.visit.helper?'招手':'拉绳']]:[]),
     ...(dressingCue?[['KeyU',dressingCue==='take'?'拾布':'抛布']]:[]),
     ...(boatKey?[['KeyU',boatKey]]:[]),
     ...(paper?[['KeyU',paper]]:[]),
     ...(canCallGuard()?[['KeyU','救人']]:task?.palmAt==null&&canShowSign()?[['KeyU','手势']]:askBesideRifle(fallenGun)?[['KeyU','问路']]:[]),
     ...(!disarmable&&parcel?[['KeyU',parcel.order]]:[]),
     ...(kite?.other?[['KeyY',kite.other]]:[]),
     ...(leaveKey?[['KeyL',leaveKey]]:backFromTea()?[['KeyL','回原处']]:[]),
     ...(!parcel&&!ride&&atDock?[['KeyU','登船']]:mayVisitLight()?[['KeyU','问灯']]:[]),
     ...(!disarmable&&!parcel&&canRest()?[['KeyU','歇脚']]:[]),
     ...(!disarmable&&canTakeSilk()?[['KeyU','取绒花']]:[]),
     ...(!disarmable&&canMeet()?[['KeyU',west.order]]:[]),
     ...(clockKey?.story?[['KeyE','想起田叔']]:[]),
     ...(clockKey&&!clockKey.watching?[['KeyU',clockKey.label],['KeyY',clockKey.other]]:[]),
     ...(ringHere(nearbyLeaf())?[['KeyY','敲门环']]:canMeet(true)?[['KeyY','敲铜片']]:north?[['KeyY',north]]:call?[['KeyY','吹声哨']]:[]),
     ...(keeper.key?[['KeyU',keeper.key]]:[]),
     ...(!dressingCue&&!keeper.key&&!keeper.work&&!keeper.chatting&&!disarmable&&!parcel&&canAnswerWhistle()?[['KeyU',paddock.near?'拔销':guide.goal&&!guide.mark?'西行':'回哨']]:[]),
     ...(taken&&!ride?[['KeyL','护住']]:[]),
     ...(question&&carrying()?[['KeyE',canBind()?'裹伤':'搀扶']]:
       // A wound between seeing the offered grip and touching it
       // must not exchange the roles of these two controls.
       canBind()&&(!offerBandage()||canTakeSidearm())&&p.speed<.08?[['KeyE',backFromTea()||canTakeSidearm()?'长按裹伤':'裹伤']]:[]),
     ...(taken&&!ride?[['KeyY',safe<70&&pack.cloth?'包扎':'喂水']]:[]),
     ...(concealKey?[['KeyH',veil.pose==='water'&&switches.has('KeyH')?'换气':
       veil.pose==='fallen'&&switches.has('KeyH')?'起身':concealKey,
       concealKey==='潜水'&&veil.wind>0?Math.ceil(veil.wind)+'秒':'']]:[]),
     ...(saddleDrop?[['Digit3',pack.improved?'收弹包':'挑枪']]:[]),
     ...(bySling()?[['Digit4','抽枪']]:ride&&saddleLoot(true)?[['Digit4','挂枪']]:[]),
     ...(fallenGun||task.obj!=='royal'&&chapter>=12&&canGather()&&!pack.improved&&near&&!activeCombat&&!ready?[['Digit1','拾枪']]:[]),
     ...(pageKey?[['KeyJ',pageKey.order]]:
       maySignalStone()?[['KeyJ','让他扔']]:
       hisThrow?[['KeyJ','掷碎瓷',task.stone.landed?'已落地':task.stone.sent?'掷出了':'抬手了']]:
       shore?[['KeyJ','打水漂']]:
       !veil.pose&&!atDock&&!ferry.ashore&&(!cleared||crossingWatch.waiting)&&!arrived&&!handsFull()?[['KeyJ',chipLamp?'砸灯':'投瓷片',waiting(throwAt)]]:[]),
     ...(!atDock&&!ferry.ashore&&index>stable&&!steed.away&&(!cleared||(steed.stationed||task.waitingWhite)&&!arrived)?[['KeyN',task.waitingWhite?'唤白马':'马嘶',!horseHears()?'马太远':waiting(neighAt)]]:[])
   ];
   const sign=quietSignal();
   if(sign&&hand.length<=3&&hand.every(([k])=>['KeyH','KeyN','KeyJ'].includes(k)))hand.push(['Digit5',sign]);
   const thumb={};
   const standard=actionTip(prompt,fallenGun,saddleDrop,thumb);
   const inspect=turnFrom&&!veil.pose&&!reins&&!threat&&!melee&&!canAnswerBlow()&&!fallenGun&&!saddleDrop&&
     !disarmable&&!thumb.key&&!thumb.rifle&&!thumb.sidearm&&!thumb.pin&&!thumb.around&&
     !keeper.key&&!dressingCue&&(!parcel||parcel.bit===4);
   // Leave the control for looking back available. Don't rename a
   // stock strike at the pin or hide the route around a blocked gun.
   const cue=!inspect||storyUI.touching&&offerBandage()?standard:storyUI.touching?'':alert.hidden&&glanceWord==='回看'?
      'P 回看'+GardenMusket.direction(turnFrom):'P '+glanceWord;
   offeredRifle=thumb.rifle||null;
   if(reachPress&&reachPress.gun!==offeredRifle)reachPress=null;
   // Keep one sentence on the same baseline as hands change from a
   // dressing to a gun. The next speaker may use the usual space again.
   if(!caption.hidden&&storyUI.touching&&(thumb.key&&thumb.key!=='sidearm'||fallenGun&&bandage))
      caption.classList.add('bySalvage');
   storyUI.update({...details(),ride,crouch,weapon,fps,mountKey,hand,sign,
     waitingMare:steed.stationed?Math.round(dist(p,steed.horse.x,steed.horse.z)):0,question,clockKey,watchingLake:arrived&&task.facingLake!=null,
     braced,exchange:concentration.answering,concentration:concentration.rate<.999?concentration.left:0,
     peeking:crouch&&gunRest.active,settingStock:gunRest.waiting&&!crouch,canSetStock:canSetStock(),
     atLu:backFromTea()||!!bandage&&ramble.canGoBack(p),atJar:task.id===92&&!!roadside&&!activeCombat,
     onBoard:gunRest.active&&!crouch,raiseHint,sleeveHint,
     peekPost:options.gunHints&&saddleSight.ready&&!target&&!boreObstructed&&!raiseHint&&!triggerBlocked(),boardRead,knotTurn,muzzleCovered:boreObstructed,aimRange:target&&!boreObstructed?target.dist:0,aimDevice:boreObstructed?'':target?.device==='shade'?'射灭风灯':target?.device==='barrel'?'击落长枪':target?.device==='cord'?'射红结 · 落木障':target?.device==='jar'?'蓝缸':target?.device==='slit'?'木障枪眼':target?.device==='pin'?'红布闸销':target?.device==='dial'?'报时铜片':target?.object?signals.label:'',
     keySight:keySight.active&&held('Aim'),frontSight,follow:!!mayDrawSecond(),drawingSecond:!!secondPress,drawLeft:draw,surrendered:!!target?.disarmed,
     coveredWord:!!occlusionNote,steadyTarget:!!(target?.unit&&target.hp&&!target.disarmed&&!boreObstructed&&!gunRest.waiting&&(!triggerBlocked()||mayDrawSecond())),sightName:target?.unit&&options.difficulty!==2?(target.idx%3===1?'法军':'英军')+' · '+GardenPatrol.activity(target,clock):'',sightTime:clock,sightShot:firedAt,blocked:triggerBlocked(),sightSpeed:p.speed/speed(),
     retracing:!!ramble.trial,onShore:!!ramble.active,heardFrom:shoreBeat.side(cam.aspect),shoreline:shoreBeat.words,knocking:shoreBeat.beats,
     atShore:!!(ramble.active&&!ramble.trial&&elder.near(p,10)&&!threat&&!melee&&!activeCombat),
     byYang,byPup:!!(ramble.active&&crouch&&careHint==='neck'&&(rice.cue||bond.action==='neck')),
     skimming:!!(ramble.active&&!activeCombat&&!held('Aim')&&!held('Fire')&&
       (shore&&atDock&&!parcel||skipping?.winding||skipping?.flying||shore&&!parcel&&skipping?.showing)),
     binding:!!bandage||crossingWatch.assisting?.job==='shelf',feeding:bond.action==='bean'||bond.action==='drink',catching:ride&&taken&&royal.sliding,guarding:handsFull(),atKeeper:!!keeper.key||keeper.chatting||keeper.beside,helping:!!keeper.work,serving:kettle.busy||ramble.active&&eaves.working&&calmTea(),hauling:saddleLine.active,holstered:!!greetingDog()||kettle.near(p,ride)&&calmTea()||keeper.chatting||keeper.work?.method==='hands'||saddleLine.active||watchAt>=0&&clock-watchAt<3.16||lowerAtGathering()||!!passage.visit?.pulling||handsFull()||!!bond.action||!!steed.motion||pickup>0||!keepSight()&&(!gliding()&&(arrived||interact>0)||inspecting()&&!held('Fire')&&!held('Aim')||ready&&['rally','royal'].includes(task.obj)),
     quietHands:easyShoulder()||!!task.parting&&!activeCombat&&!melee&&!threat&&!target&&!reload&&!held('Fire')||
       showing&&!reload&&!threat&&!melee&&!atGunpoint()||!ride&&!atGunpoint()&&ads<.22&&!held('Fire')&&!reload&&abs(p.speed)<.34&&
       (!!dressingCue||foes.some(e=>e.buddy?.noticed||e.buddy?.accepted)),
     loadPlan:reloadPlan(),cuff:cuff(),reachingLoad:!!(reload&&raiseLeft),
     nearby:foes.some(e=>e.hp>0&&e.approach!=='waiting'),hp:p.hp,ammo:clip[weapon],reload:progress(),loadFrom,nextGrip:nextGrip(),partial:retained(weapon),spareGrip:spareGrip(),loadStop:loadUntil>clock?loadStop:'',escort:taken,
     lampTarget:target?.device==='shade'&&!boreObstructed&&(!triggerBlocked()||mayDrawSecond()),
     // Offering cloth takes the central prompt. Only mark a reply
     // on the spare gun when looking at another armed combatant.
     clothShot:!!(dressingCue&&dressingCue!=='take'&&target?.unit&&target.alarm&&!target.buddy&&
        !target.tarry&&!target.disarmed&&!target.holdFire&&!target.stun&&target.departure==null),
     hipTarget:options.difficulty!==2&&!ride&&!held('Aim')&&ads<.24&&target?.dist<36,
     onPalm:showWatch(),drawGrace:drawGrace(),slingNext:!!(mayDrawSecond()&&!otherLoaded()),swap:otherLoaded()?swapHint():'',canTake:!!fallenGun&&!threat&&!ready,
     objective:goal,onTrail:!!local&&local===goal,reading:roadReading(road),noise:ear.read(clock),fileCall:currentCall(),mini:aids.mini,line:aids.line,access:!!options.access,conceal:veil.pose,breath:veil.age,prompt:cue,thumb,lending:callingFrom(),loadStep:loadStep(),pendingFire:!!finishingPress,improved:pack.improved,cloth:pack.cloth,shield,shieldRest,distance,angle,road,auto:looseRein,aim:!!target&&!target.disarmed&&!boreObstructed&&!gunRest.waiting,use:reins||!!(task.watch?.reach&&!cleared)||kneeling||carrying()||ready&&!arrived||offerBandage()||!!careHint&&!parcel,focus:aimed,ads,dodge,timer,melee,counter:canAnswerBlow()?retaliate/answerSpan:0,parry:parry>.42,smoke:pack.smokeWait,plume:vfx?.read(p,yaw),drift:vfx?.smoke||0,smokeCare:needSmoke(),goal:byHorse?'枣红':destination?.name||task.name,near,hiddenShot:!options.aid,
     stool:kneeling&&!!atFlank,interaction:reins&&storyUI.touching?'轻触解缰　·　带枣红走':interactionWords(fallenGun),interactionProgress:keeper.work?keeper.work.progress:saddleLine.active?saddleLine.progress:kneeling?royal.mountProgress:royal.care?royal.care/(safe<70&&pack.cloth?3:2.45):bond.action?bond.progress:bandage?bandage/3:interact,
     allies:ramble.active?'':taken?(pursuit>=55?'追兵迫近 · ':'')+(royal.faint?'接住他':safe<70?'衣背带伤':ride?'同骑':'搀扶'):task.obj==='royal'&&task.performed?'接驾':'寻驾'})
 }
 function advance(dt){
   const handFrame=dt;
   if(mode==='tour'){walk.tick(dt);return}
   if(cut){shotTick(dt);return}
   if(mode==='play'&&panShot.active){
     markerLayer.hidden=true;alert.hidden=true;caption.hidden=true;
     if(panShot.tick(dt,p)){
       layer.visible=true;markerLayer.hidden=false;storyUI.transition(false);
       at=checkpoint();step=at+1;
       const [x,z]=path[at],b=path[step];p.x=x;p.z=z;p.y=nav.floor(x,z);p.dir=yaw=bearing(b[0]-x,b[1]-z);
       steed.restore(p,ride?'mounted':steed.away?'away':index<=stable?'absent':'follow');
       if(index<=stable)steed.tether(events[stable]);
       guide.reset();pitch=.129;manualPan=0;pose(.016);camera(.016,true);updateHud()
     }
     renderer.shadowMap.needsUpdate=true;return
   }
   if(mode==='pause'||mode==='cleared'&&moment||mode==='won'&&storyUI.hasStill)return;
   if(mode==='play'&&!moment&&!range.active&&!ford.active&&!ferry.active){
     const raised=held('Aim')&&!!clip[weapon]&&!reload&&!bash&&shield<=0;
     const normal=options.slowAim===1&&options.difficulty!==2;
     const clear=!!(target?.unit&&target.hp&&target.departure==null&&!target.disarmed&&
        !boreObstructed&&!triggerBlocked()&&target.dist<55);
     const exchange=clear&&target.alarm&&(target.warning>0&&target.warning<=.65||
        clock-target.fired<.51);
     const ready=raised&&ads>.8&&!firstBeat&&!steed.motion&&!leap.active&&!arrived&&
       !melee&&!handsFull()&&p.speed<.65&&
       (normal&&exchange||GardenMusket.slowAim(options.slowAim,options.difficulty,storyUI.touching,held('KeyF')))&&
       foes.some(e=>e.hp&&(e.clear||e===target&&!boreObstructed)&&e.dist<60&&
         e.approach!=='waiting'&&e.departure==null);
     const watch=GardenWestBridge.keeps(pack.dial),before=concentration.left;
     const saveBreath=normal&&!exchange&&(!clear||target.alarm&&!target.reload);
     dt=concentration.advance(dt,options.difficulty,raised,ready,watch,saveBreath,normal&&exchange);
     if(concentration.catchBreath())sound.play('catchBreath');
     if(watch&&concentration.rate<1){
       const beats=options.difficulty===0?7:5.5;
       if(before===1||Math.floor((1-before)*beats)!==Math.floor((1-concentration.left)*beats))
         sound.play('watchTick')
     }
   }else concentration.stop();
   if(firstBeat>0&&mode==='play'){
     firstBeat=max(0,firstBeat-dt);dt*=.34+.66*(1-clamp(firstBeat/.29,0,1))
   }
   // Draw and fire in real time. The brief beat ends with the wrist,
   // including on a slow display. Looking away and movement stay live.
   if(mode==='play'&&secondPress?.beltBeat&&draw>0&&!changedSight()&&
      !forwardInput()&&!sideInput()&&!held('Aim')&&!evade&&!leap.active&&canFollow()){
      dt=min(dt,min(handFrame,draw)*.24)
   }
   // Only the people, the boat in memory and the water move here.
   // Leave pursuit, mission time and field cooldowns where they were.
   if(mode==='play'&&moment?.state.kind==='bank'){momentFrame(dt);return}
   clock+=dt;viewDt=min(.15,viewDt+dt);
   if(mode==='coda'){if(coda.tick(dt))closeCoda();return}
   if(mode==='play'){
     gateLeaves.tick(dt,p,steed.away||steed.phase==='absent'?null:steed.horse,foes,shutDoor,ringFalls);
     fpsGun.driftSmoke(clock);
     if(pack.smokeWait>0)pack.smokeWait=max(0,pack.smokeWait-dt);
     elapsed+=dt;chapterTime+=dt;manualPan=max(0,manualPan-dt);captionTime=max(0,captionTime-dt);caption.hidden=!captionTime;
     if(moment){momentFrame(dt);return}
     sendShoe(dt);serveTea(dt);meetRice(dt);seeEaves(dt);mindPit();
     if(ramble.active&&!ramble.trial)
        swallow.tick(ferry.active?cam.position:p,clock,dt,ramble.oars,!options.bob||matchMedia('(prefers-reduced-motion: reduce)').matches);
     if(ferry.active){ferryFrame(dt);return}
     if(ramble.active)hearWater(dt);
     ferry.watch(p,clock,!range.active&&!ford.active,pack.wick,ramble.oars,shoreBeat.crew(),dt);
     const greeting=lamplighter.tick(p,clock,dt,!!ferry.ashore,pack.wick,!captionTime&&!royal.question,
       yaw,held('Aim')||held('Fire'),clock-firedAt<1.6,ramble.oars);
     if(greeting)say(greeting,3.25);
     storyUI.rimTurn(handFrame,!held('Fire')&&!held('KeyF')&&held('Aim')&&queued<clock&&
        !secondPress&&!reload&&!draw&&!clip[weapon]&&mayDrawSecond()&&fps);
     turnKeys(dt);glanceFrame(dt);
     if(!range.active&&!ford.active&&!leg&&!arrived&&!steed.motion&&!activeCombat&&!task.performed){
       // The same checkpoint and timer drive both entering on foot
       // and loading a save. Do not advance an encounter or play cues.
       const action=GARDEN_ACTIONS[chapter+1],approach=elapsed-retryStats.elapsed;
       if(action?.[0]===task.id&&approach>.78&&!task.staged){
         task.staged=task.id===287?nearHouse():stagecraft.prepare(task,action,renderer)
       }
       if(task.id===110&&approach>2.34&&!task.berth){ford.prepare(renderer);task.berth=true}
     }
     if(!ramble.active&&!range.active&&!ford.active){
       reminders.walk(p,dt,recall,chapters[chapter].history);
     }
     shield=ride?max(0,shield-dt):0;shieldRest=max(0,shieldRest-dt);shieldPose+=ease(+(shield>0)-shieldPose,10,dt);
     leap.tick(dt);dodge=max(0,dodge-dt);evade=max(0,evade-dt);perfect=max(0,perfect-dt);retaliate=max(0,retaliate-dt);
     if(twoLoads)prepareBoth(dt);
     if(reload>0)advanceLoad(dt);
     // The guard and the scenery can slow when a shot comes in. The
     // second trigger has already been pressed. Keep that hand and its
     // release on the same real-time stroke, through either slowdown.
     if(draw&&secondPress&&!secondPress.urgent){
        draw=max(0,draw-handFrame);
        gunTime=elapsed+draw
     }else draw=max(0,draw-dt);
     flash=max(0,flash-dt*3.1);settle=max(0,settle-dt);
     if(clock-firedAt>.29)confirm=0;
     if(range.active){
       if(range.tick(dt,p)){setMode('score');sound.play('win');vfx.reset();return}
       acquire(dt);camera(dt);selectTarget(dt);pose(dt);fire(dt);updateHud();sound.tick(dt,false);
       if(stock<60)stock=60;
       vfx.tick(dt,p,clock,yaw,true);renderer.shadowMap.needsUpdate=true;return
     }
     if(ford.active){
       const done=ford.row(dt,clock,p,held,crossingWatch.waiting);
       if(ford.atTrigger&&crossingWatch.waiting&&discharge('boat'))ford.report();
       const drift=!(held('KeyW')||held('ArrowUp')||held('KeyQ'));
       respondToWatch(crossingWatch.tick(dt,p,drift));
       if(done){
         switches.clear();pack.tooth=ford.status().tooth;
         markMoment(10,pack.tooth===1?1:2);
         if(ford.evaded>=3){advantage=1;task.dry=true}
         at=events.find(e=>e.id===110).i+2;step=at+1;const [x,z]=path[at],b=path[step];
         p.x=x;p.z=z;p.y=nav.floor(x,z);p.dir=yaw=bearing(b[0]-x,b[1]-z);p.speed=0;
         steed.onShore(p,path,at);horseHint=clock+9;
         layer.visible=true;pitch=.105;pose(.016);camera(.016,true);
         storyUI.toast(task.dry?'避开岸枪　·　干药保住了，水榭后哨撤了':'石堤靠岸　·　沿柳岸搜寻');updateHud()
       }else{
         storyUI.update({...details(),ride:false,crouch:false,weapon,fps:false,hp:p.hp,ammo:clip[weapon],reload:0,escort:false,
           boating:true,hand:[...(ford.status().water>.30?[['KeyE','舀水']]:[]),...(ford.status().rolling&&ford.status().age>2.2?[['KeyF','捡牙']]:[])],waterFire:ford.warning,objective:'摇橹过福海，靠近东边柳岸',prompt:storyUI.touching?ford.touchHint:ford.hint,distance:ford.left,angle:0,auto:held('KeyQ'),
           aim:false,use:false,focus:false,ads:0,dodge:0,timer:null,melee:false,parry:false,smoke:0,goal:'柳岸',near:false,hiddenShot:true,
           interaction:'',interactionProgress:0,allies:ford.status().water>.48?'船底积水':'独舟'});
         sound.tick(dt,false)
       }
       return
     }
     if(kneeling&&!steed.motion){
       kneelFrame(dt);
       if(!steed.motion){camera(dt);pose(dt);updateHud();sound.tick(dt,false);return}
     }
     routeWhisper();horseTime(dt);tend(dt);
     const previousTask=task;
     if(!steed.motion)navigate(dt);
     if(mode!=='play'||cut||moment||panShot.active)return;
     if(wandering()||!canReadRoad()||held('Aim')||held('Fire')||ads>.16||evade||threat||looseRein||guide.waiting)roadWind.cancel();
     else if(held('KeyK')||roadWind.turning){
       const see=roadWind.glance(clock,p,yaw,pitch,guide.target(step),ride,guide.beyond(step,task.i),
         !activeCombat&&(held('KeyW')||held('ArrowUp')));
       if(see){[yaw,pitch]=see;manualPan=.33}
     }
     const changing=!!steed.motion;
     if(changing)steed.animate(dt,p);else if(!kneeling)steer(dt);
     if(taken&&task===previousTask&&!changing&&!kneeling)escortFrame(dt);
     if(mode!=='play'||cut||moment||panShot.active)return;
     if(!steed.motion&&!ferry.ashore)steed.follow(dt,p,leap.active,crouch||silent&&!cleared,led,bond.pace,{
       aim:held('Aim')||held('Fire'),yaw,
       shoulder:fps?0:clamp((cam.position.x-p.x)*cos(yaw)+(cam.position.z-p.z)*sin(yaw),0,.82),
       busy:kneeling||!!bond.action||held('KeyE')||refusal||arrived||!!pickup
     });
     if(!secondPress?.kick||!drawingSteady())flinch*=exp(-dt*12);
     hands*=exp(-dt*16);
     // From a stand, F rests the long gun over a reachable board.
     // Survey only on a held sight. Do not raise a clean shot, or
     // disturb crouch-to-peek when the player is already behind it.
     const high=!crouch&&weapon==='rifle'&&(held('Aim')&&ads>.5||gunRest.moving);
     const canPeek=(crouch||high)&&!ride&&!changing&&!leap.active&&!kneeling&&!pickup&&!arrived&&!taken&&
       !veil.pose&&!evade&&!bash&&!bandage&&!hurtBadly()&&!bond.action&&!crossingWatch.assisting&&!range.active;
     if(clock<=stockRequest){
       if(!held('KeyF')||!held('Aim')||crouch||melee||reload||p.speed>.68)stockRequest=-1;
       else if(high&&canPeek&&canSetStock()){gunRest.ask(p,yaw,true);stockRequest=-1}
     }
     const lifting=gunRest.preparing;
     gunRest.tick(p,yaw,dt,canPeek,held('Aim')&&!melee&&!reload&&(!high||held('KeyF')),high);
     if(lifting&&gunRest.active&&!gunRest.waiting)sound.play('shoulder',.12);
     if(risingShot&&!gunRest.active)leaveRest();
     conceal(dt);incoming(dt);if(mode!=='play')return;
     ai(dt);if(mode!=='play')return;
     if(southLine.tick(dt,clock,p,yaw,{
       shot:clock-firedAt<1.14,danger:!!(activeCombat||threat),talking:captionTime>0||!!willow.order(clock),busy:!!lineBusy()
     },say))earlyLanding();
     willow.tick(dt,p,yaw,clock,{
       shot:clock-firedAt<1.19,danger:!!(activeCombat||threat),done:!!(arrived||pickup),
       talking:captionTime>0,busy:!!(moment||reload||held('Aim')||steed.motion||bandage||evade)
     },say,remember);
     paddock.tick(dt,p,yaw,clock,captionTime>0||!!steed.motion||arrived||activeCombat,say);
     west.tick(dt,p,yaw,clock,captionTime>0||!!steed.motion||arrived||activeCombat||reload||threat||ads>.24||!!bond.action,say,ride);
     theatre.tick(dt,p,yaw,clock,{air:leap.air,ride,shot:firedAt===clock,talking:captionTime>0,
       busy:!!(activeCombat||threat||moment||pickup||steed.motion||arrived||reload||ads>.24||bandage||bond.action||veil.pose)},say);
     keeper.tick(dt,p,yaw,clock,{sight:seeHelper,
       aim:held('Aim')||ads>.46,shot:held('Fire')||clock-firedAt<.94,
       talking:captionTime>0,busy:!!(activeCombat||arrived||ready||threat||moment||steed.motion||bandage||evade||
          leap.active||bond.action||paddock.near||saddleLine.active||reload||veil.pose),
       ride,speed:abs(p.speed),visible:n=>rearGuard.some(e=>e.number===n&&e.disarmed&&e.die<1&&e.unit.root.visible)
     },say);
     if(!changing){
       if(ramble.active&&!ramble.trial)oldDay(dt);
       noticeGarden(dt);shareFeed();quietBank()
     }
     salvage.tick(clock,p,!!options.flash);
     if(task.parting){
        const q=task.parting;
        const alarm=threat||melee||!!bandage||!!reload||!!evade||steed.motion||arrived||
           foes.some(e=>e.hp&&(e.bash||e.warning));
        if(GardenMercy.parting(q,clock,firedAt,alarm)){
           const leaving=foes.find(e=>e.number===q.id&&e.disarmed);
           if(!captionTime&&leaving&&leaving.die<1&&inViewOf(leaving)&&
              !pickup&&!availableGun()&&!vfx.blocked(cam.position,leaving)&&
              clearShot(cam.position,pt(leaving.x,chest(leaving)+.28,leaving.z)))
              say('顺子|走，别回头！',2.29)
        }
        if(q.finished)task.parting=null
     }
     if(saddleLine.active){
       const pin=saddleLine.pin;
       const valid=pin?(saddleLine.pulled||saddleToggle(pin)===pin):
          handFree()&&salvage.within(p,saddleLine.item,5.6);
       saddleLine.tick(dt,valid,()=>sound.play('clasp',-.14),collect,
          key=>shootCord(key,pt(key.x,key.y,key.z),true))
     }
     if(pack.improved&&canGather()&&(stock<24||!clip.rifle&&!reload))collect(salvage.nearest(p,2.45,true));
     // A new checkpoint already captured this tick. Keep the same health
     // as a player who pressed Continue at the post, including fractions.
     if(task===previousTask&&options.difficulty===0)
       p.hp=GardenMusket.recover(p.hp,elapsed-damage,options.difficulty,dt);
     checkReins()
     revealing=max(0,revealing-dt);healFx=max(0,healFx-dt);
     bullet=null;buttHit=false;
     if(changing){camera(dt);pose(dt);updateHud()}
     else{acquire(dt);camera(dt);selectTarget(dt);readHands();pose(dt);showIron();fire(dt);roadsideAction(dt);updateHud()}
     if(sound.battle)sound.battle(dt,{index,chapter,mode:task.siegeMode,combat:activeCombat,ride,taken,
       danger:threat||foes.some(e=>e.hp&&e.warning)?1:activeCombat?.6:task.rush?.34:0,dist:goalDist(),hp:p.hp,listening:task.listening,dialogue:captionTime>0});
     else sound.tick(dt,activeCombat)
   }else if(ford.active){ford.paint(0,clock,p)}else{camera(dt);pose(dt)}
   const showLine=mode==='play'&&!wandering()&&GardenRoad.aids(options).line&&!range.active&&!guide.waiting&&!arrived&&!ready&&ads<.2&&!pickup;
   fx.update(p,0,showLine?guide.points(step,task.i):null,clock,dt,showLine,activeCombat);vfx?.tick(dt,p,clock,yaw,mode==='play');
   renderer.shadowMap.needsUpdate=true
 }
 function after(){
    if(mode==='tour')return;
    if(mode==='cleared'){storyUI.lastView(world);viewDt=0;return}
    if(mode==='coda'&&coda?.separate){
      if(coda.render())storyUI.lastView(world,true);
      return
    }
    if(cut){try{cut.act.render?.()}catch(e){console.error('演出渲染失败',cut.id,e);leaveShot()}return}
    if(moment){
      const m=moment.state;
      if(m.ch===24)houseNight.render(renderer);
      else stagecraft.closeup(renderer);
      if(m.kind==='hem'&&m.phase==='relief'&&(m.spent||clip[weapon])){
        const wall=1-(m.lowerGun??1);
        if(wall>0)fpsGun.render(renderer,{dt:viewDt,time:clock,weapon,stockOwner:pack.stockOwner,fray:GardenRamble.onStock(pack),exchanged:pack.exchanged,improved:pack.improved,elapsedShot:clock-firedAt,wall})
      }
      viewDt=0;return
    }
    if(ferry.active){viewDt=0;return}
    if(mode==='play'&&pendingCaption&&!markerLayer.hidden&&!caption.hidden){
      // Only a subtitle that survived until presentation can enter the ledger.
      if(pendingVoice)pendingVoice.actor.overheard=pendingVoice.quote;
      remember(pendingCaption,thinking);pendingCaption='';pendingVoice=null
    }
    const taking=clock-ironAt<1.26&&mode==='play'&&fps&&!held('Fire')&&!held('Aim')&&!ads&&!reload&&
       !bash&&!parry&&!bandage&&!bond.action&&!steed.motion&&!handsFull()&&!threat&&!pickup&&!supporting()&&!evade;
    if(!taking)ironAt=-10;
    const receiving=showWatch(taking);
    if(!receiving)watchAt=-10;
    const steady=keeper.work?.method==='hands'&&!held('Aim')&&!held('Fire')&&!reload;
    const handAtGate=!held('Aim')&&!held('Fire')&&!bash&&!reload&&!ride&&!leap.active&&!evade&&
      gateLeaves.reach(p,cam);
    const braidInHand=ramble.active&&swallow.palm(fps&&abs(p.speed)<.8&&!!kiteByHand());
    const beg=(handAtGate&&unarmed()?handAtGate:null)||braidInHand||answerPose()||skipPose()||greetingDog()||(steady?{job:'sleeve',work:keeper.work.progress||0}:gathered?.job==='haul'?gathered:receiving?{job:'watch',age:clock-watchAt}:taking?{job:'iron',age:clock-ironAt}:bandage?{job:'bind',work:bandage/3}:handsFull()?{job:'guard',side:royal.side,strain:royal.strain}:veil.pose==='bow'?{knee:veil.knee,dip:veil.dip,sign:task.watch?.choice,band:task.id===169,age:task.watch?.wait}:ride?gathered:!reload&&!ads&&!held('Fire')&&crossingWatch.assisting);
    if(beg?.job==='shelf'||beg?.job==='sniff')beg.camera=cam;
    const holster=!!beg||dip.depth>0||saddleLine.active||passage.visit?.pulling||signals.lamp.reach>0||atKeg()>.001||unarmed()||!keepSight()&&(inspecting()&&!held('Fire')&&!held('Aim')||arrived&&task.lead&&!gliding()||ready&&['rally','royal'].includes(task.obj));
    const escort=taken&&!kneeling&&veil.pose!=='water'?{...royal.pose(),guard:guarding(),support:supporting(),armSide,corner}:null;
    if(!(arrived&&task.evidence&&!held('Aim')&&!held('Fire')&&!manualPan)&&!bond.action&&!panShot.active&&!kneeling&&!steed.motion&&!ford.active&&(!holster||escort||beg)&&mode==='play'&&fps&&pickup<=0)
      fpsGun.render(renderer,{escort,beg,packetSign:packetSign(),stockOwner:pack.stockOwner,fray:GardenRamble.onStock(pack),exchanged:pack.exchanged,belt:shortDraw(),toss:!beg&&tossPose(),holster,frontSight,lowered:lowerAtGathering()||!!(keeper.key||keeper.chatting)&&!held('Aim')&&!held('Fire'),folio:task.folio,peekIron:mode==='play'&&target?.device==='barrel'&&target.owner?.stockRest>.52&&!boreObstructed&&
          !gunRest.waiting&&!raiseHint&&ads>.92&&!held('Fire')&&options.bob&&
          !matchMedia('(prefers-reduced-motion: reduce)').matches,
          watching:!threat&&!held('Fire')&&task.observe!=null&&clock-task.observe<.9,improved:pack.improved,dt:viewDt,time:clock,move:p.speed/speed(),ride,duck:shieldPose,weapon,pitch,aim:ads,fire:flash,reload:progress(),raise:gripWeight(),dodge:evade/.35+(.21*leap.fold+.45*leap.bend)*(1-ads),bash,parry,elapsedShot:clock-firedAt,confirm,present:1-draw/drawTime});
    viewDt=0
 }
 const transfer=makeCampaignTransfer({events,chapters,
   read:()=>({slot,best,issue:ledger.issue,retry:ledger.retry?writeSlot:null}),
   accept:(progress,temporary)=>{
     if(mode!=='intro')return false;
     const next=progress.slot,newBest=max(best,progress.best);
     const old=slot&&(slot.index||slot.elapsed)?slot:backup;
     if(temporary)ledger.protect('进度只在本页。');
     else if(!ledger.write(next,newBest,old)){storageNotice();return false}
     slot=next;if(slot.completed&&!temporary)unlockTour();best=newBest;backup=old;quit();return true
   }
 });
 function applyComfort(){
   const d=document.body.dataset;
   if(options.subtitles)d.riderType=String(options.subtitles);else delete d.riderType;
   if(!options.bob)d.riderSteady='1';else delete d.riderSteady;
   if(!options.flash)d.riderDim='1';else delete d.riderDim;
 }
 applyComfort();
 const actions={takeWord,goOutside,waitSky,previewRoad,chooseRoad,chartSites:()=>ferry.ashore?waterSites():guide.sites.concat(west.sites,theatre.sites,keeper.site(),bundles.sites(),pictureSites(),droppedSites(),waterSites(),ramble.teaSites(),ramble.hearsay(pack)),reply,recentWords,useTouch,saveIssue:()=>ledger.issue,get latched(){return switches.keys},get toggle(){return !!options.toggle},get gunHints(){return !!options.gunHints},
   get difficulty(){return options.difficulty},aimFor:preferences.aimFor,
   get handLayout(){return options.handLayout},
   chooseDifficulty:n=>mode==='intro'&&preferences.chooseDifficulty(n),
   releaseTaps:()=>switches.clear(),practise,showLine:()=>GardenRoad.aids(options).line,tour:visit,replayShot:id=>{if(mode==='intro'&&id!=='watch')runShot(id)},recover,options:parent=>{
   transfer.mount(parent,mode==='intro');
   preferences.options(parent,(key,n)=>{
    applyComfort();
    if(key==='toggle')resetInput();
    if(key==='captions')ear.clear();
    if(key==='vis')engine.change(n);
    if(key==='photo')print(n);
    if(key==='sound'&&!n)sound.stop();
    if(key==='ring')sound.ringing(n);
    if(key==='inner'&&!n&&thinking){
      pendingCaption='';pendingVoice=null;captionTime=0;caption.hidden=true;thinking=loadThought=false
    }
    if(key==='inner'&&!n&&moment){moment.state.mind='';storyUI.moment(moment.state);preferences.stop()}
 })},start,chapter:choose,next:onward,continue:follow,retry,resume,quit,press,look};
 storyUI=makeStoryUI(actions,config);
 for(const obj of [house.root,house.hero.g,scene.getObjectByName('自由坐骑')])if(obj)obj.visible=false;
 ui.life.quiet();ui.storyKeys?.clear();restore();quit();if(engine.quality!==options.vis)engine.change(options.vis);
 if(renderer.compile){
   fpsGun.prepare(renderer);
   // Prepare the title, the actor rigs and the weapons that can enter
   // the first encounter. Distant courtyards don't all share shaders.
   // The renderer already picks up the lights from the original scene.
   engine.lensFX?.prepare?.({
     traverse(fn){
       scene.traverseVisible(fn);
       layer.traverse(fn)
     },
     traverseVisible(){}
   })
 }
 return {modeName:'campaign',trimDetail,prepareView,roadAhead,get showingWater(){return ramble.active&&!ramble.trial&&waterClock.live},
   get nearWater(){return ramble.active&&!ramble.trial&&waterClock.inside},
   get detachedShot(){return mode==='won'&&storyUI.hasStill||mode==='coda'&&coda?.separate||stagecraft.separate||moment?.state.ch===24||cut?.id==='prologue'||cut?.id==='audience'||cut?.id==='watch'},get active(){return true},get mode(){return mode},actions,advance,after,
   encounter(){
     const sentry=e=>({id:e.number,
       passing:e.passing?{x:e.passing.x,z:e.passing.z,stop:e.passing.stop,vault:e.passing.vault}:null,
       checking:!!e.checkFire,turnTo:e.peerYaw||0,bridgeTurn:e.bridgeTurn||0,bridgeEar:e.bridgeEar?.phase,activity:e.hp&&e.stun&&clock-e.lampAt<1.31?(clock-e.lampAt<.54?'抬手护眼':'低头找灯'):GardenRanks.label(e,clock)||GardenPatrol.activity(e,clock),x:e.x,y:e.y,z:e.z,dir:e.dir,raised:e.watchAim,
       lineBreak:e.ranks&&{noise:!!e.ranks.noise,solo:!!e.ranks.solo,start:e.ranks.start,until:e.ranks.until,saw:e.ranks.saw,lead:!!e.ranks.lead,
         called:e.ranks.called||null,heard:e.ranks.heard||null,mate:e.ranks.mate,attend:!!e.ranks.attend,voice:!!e.ranks.voice,nod:e.ranks.nod||null},
       beacon:carriesLight(e)?GardenRamble.carried(e,chest(e),clock,e.dist):null,
       hp:e.hp,aiming:e.warning,checkLane:e.checkLane?.who??null,dist:e.dist,seen:e.clear,halt:e.gateSign&&{...e.gateSign},shot:e.fire,reload:e.reload,visible:e.unit.root.visible,
       post:e.street?{id:e.street.q.idx,
         studied:e.street.study||0,adjusting:e.street.shelter?.walking?'step':e.street.shelter?'up':'',
         aim:e.street.shelter?{...e.street.shelter.to}:null,hit:!!e.street.chip,checking:!!e.street.lookAcross,other:!!e.street.other,recover:e.street.collect||0,
         moving:!!e.street.moving&&!e.street.opened,open:e.street.opened,back:!!e.street.returning,look:e.street.peekYaw||0}:null,
       hunt:e.trace?{stage:e.trace.stage,x:e.trace.mark.x,z:e.trace.mark.z,side:e.trace.side,to:e.trace.target.slice(),heard:e.trace.cue!=null}:null,
       wounded:!!e.wounded,aid:comrade.report(e),holding:!!e.tarry,room:GardenMercy.grace(e.tarry,clock),received:e.tarry?.received!=null,glance:e.hailYaw||0,shelter:relief.report(e),regroup:e.muster&&e.die<1?{call:e.muster.call,delay:e.muster.leave,age:clock-e.muster.start}:null,
       disarmed:!!e.disarmed,report:e.echo?.state,bearing:e.echo&&e.echo.mark.slice(),whistled:!!e.echo?.sounded,replying:e.tarry?.yielded!=null,answered:e.appeal?.seen||0,hesitation:e.doubt||0,looksTo:e.doubt&&!GardenMercy.ready(e)?e.helpLook?.id:null,retreat:e.retreat?.to||null,
       stoop:e.stoop||0,knee:e.knee||0,stockRest:e.stockRest||0,chest:chest(e),inquiry:e.inquiry?{role:e.inquiry.lead?'probe':'hold',phase:e.inquiry.phase,
         x:e.inquiry.x,z:e.inquiry.z,close:!!e.inquiry.close,kind:e.inquiry.kind,door:e.inquiry.door?.id,atSill:!!e.inquiry.sill,
         wash:e.inquiry.lamp?actors.lightAt(e.unit,e.inquiry.lamp.mate):0,
         handle:e.inquiry.lightHand?.gap,lighting:e.inquiry.lamp?.aim?e.inquiry.lamp.mate.number:null,
         answering:e.inquiry.tap&&!e.inquiry.tap.cancelled&&e.inquiry.tap.age<.899?e.inquiry.tap.age:null,
         answered:!!e.inquiry.tap?.sounded,reach:e.inquiry.gap}:null,
       toWatchman:e.sleeveRoad&&{at:e.sleeveRoad.at,look:e.sleeveRoad.look,heard:e.sleeveRoad.asked,blocked:e.blocked},
       crossing:e.backRoad?{arch:e.backRoad.bridge,at:e.backRoad.at,look:e.backRoad.look||0,blocked:e.blocked}:null,
       leavingColumn:!!e.strideOut,speed:e.stepTime===clock?e.stepPace:0,notice:e.notice||0,signal:!!e.signal,responding:e.signalledAt!=null&&clock-e.signalledAt<3.6,leaving:e.departure!=null});
     return {bridgeCall:task?.bridgeCall&&{...task.bridgeCall},westSoldier:elder.mark,westOffer:westPrompt(),sidearm:shelter.offer,canTrade:canTakeSidearm(),guardCall:fileCover.status(clock),waitCall:intercession.report(),fileCall:currentCall(),passingShot:passingShot&&{...passingShot},soldiers:foes.concat(rearGuard).map(sentry),curtains:streets.report(),shade:ramble.shade&&{...ramble.shade},chipLamp:chipLamp?.number,sight:target?.device,underSight:target?.unit?target.number:null,drops:salvage.report(),saddleReach:ride?saddleLoot()?.id??null:null,canStow:ride?saddleLoot(true)?.id??null:null,bySling:bySling(),line:saddleLine.status(),withinReach:availableGun()?.id??null}
   },
   status(){
     if(mode==='tour')return {mode,visit:walk.status(),photo:!!options.photo,foes:[],visibleMen:[],combat:false};
     const fork=guide.goal&&{name:guide.goal.name,id:guide.goal.id,target:guide.target(step).slice(),waiting:guide.waiting};
     const pin=guide.mark;
     const chart=pin?{name:pin.name,x:pin.x,z:pin.z,site:pin.site,gap:pin.gap,waiting:guide.waiting}:null;
     return {chart,daylight:ramble.active&&!ramble.trial&&{sky:ramble.sky,light:ramble.light},pool:ramble.active&&!ramble.trial&&{...waterClock.status(),asking:!!childhood?.asking,history:ramble.shoulder,high:backOnHisShoulders()},skiff:ramble.active&&!ramble.trial?littlePage.status():null,skiffAction:pageInHand()?.order,waterLetter:ramble.halfDay,letterAction:readDayOff(),south:southLine.status(p),boatKey:lineAction(),willow:willow.status(p),byTian:easyShoulder()&&!wavedThrough(),mayWhistle:!!mayWhistle(),shoreBeat:shoreBeat.status(),skips:ramble.active&&skipping?.status(),ramble:ramble.status(),tea:ramble.active?kettle.status(ramble.tea):null,teaAction:meetTea()?.order,dog:ramble.active?rice.status():null,dressing:dressing.report(),dressingCue,errand:errand.status(),shoeAction:meetShoe()?.order,sailing:ferry.status(),lampman:mayVisitLight(),lampTaps:lamplighter.taps,kite:swallow.status(),kiteAction:kiteByHand(),umbrella:ramble.active?{...eaves.status(),rain:ramble.oars.rain,choice:reachUmbrella()?.order}:null,pier:pier()?.name||'',treasure:reachWork()?.code,apricot:offerPit()?.order,parcel:reachParcel()?.bit||0,keeper:keeper.status(),watchman:pack.watchman,westAnswer:task.knock!=null,homeward:guide.homeward,fork,bridge:west.status(),dial:pack.dial,stagePlay:theatre.status(),theatre:pack.theatre,paddock:paddock.status(),firstRide:pack.firstRide&&{...pack.firstRide},tied:canSeekHorse()&&steed.tied(p),latched:switches.keys,dressingStop:besideChest(),id:task.id,waysideVisit:passage.visit&&{...passage.visit},trailChoice:!!roadside&&!ready&&!arrived&&!threat&&!melee&&navBlock<=.55,
      hoofprint:task.foreprint&&[task.foreprint.x,task.foreprint.z],toePrint:task.toePrint&&[task.toePrint.x,task.toePrint.z],recognisedHorse:!!task.shortPrint,
      mayAnswer:!!offered(),
      waveBack:task.palmAt!=null?clock-task.palmAt:null,showSign:task.palmAt==null&&canShowSign(),returned:!!task.signed,
      watch:task.watch&&!cleared&&task.watch.nearby?{reach:task.watch.reach,open:task.watch.open,ask:task.watch.parley,choices:task.watch.site.hands,reply:task.watch.reply}:null,
      pathStart:crossingWatch.status(),holdFor:task.holdFor,opening:moment?.state.kind==='musket',plunder:raiders.workState(),stranger:rout.encounter(),sky:engine.day.id,twilight:dusk.status,haze:panShot.haze,canRest:canRest(),epilogue:mode==='coda'?coda?.status():null,memory:reminders.object,firstBeat,squeezed:!!task.squeezed,moment:moment?{...moment.state}:null,crossing:ford.active?ford.status():null,kit:carry(),escort:{kneeling,progress:royal.mountProgress,question:royal.question,care:royal.care,
      supporting:royal.support,guarding:guarding(),faint:royal.faint,side:royal.side,corner,pose:royal.pose()},concealed:veil.pose,surface:dip.contact,plea:veil.pose==='bow'?{knee:veil.knee,dip:veil.dip,response:veil.answer,yielded:!!task.acquiesced}:null,breath:veil.wind,canDive:canDive(),fallen:byBody(),
      transit:panShot.distance,packed,road:roadState(),combat:activeCombat,visibleMen:foes.concat(rearGuard).filter(e=>e.unit.root.visible&&e.approach!=='waiting').map(e=>e.number),
      sentries:foes.map(e=>[e.alarm||e.alertUntil>clock?'alert':e.role,e.heard||'',e.searchTime>clock&&e.search?e.search.slice():null,e.reserveMan]),
      keySight:keySight.active&&held('Aim'),loadPlan:reloadPlan(),reachingLoad:!!(reload&&raiseLeft),
      bandage,loadStep:loadStep(),gunBusy:workInHand(),pendingFire:!!finishingPress,follow:!!mayDrawSecond(),slingNext:!!(mayDrawSecond()&&!otherLoaded()),drawingSecond:!!secondPress,drawLeft:draw,loadCue,loadFrom,raiseLeft,loadProgress:progress(),nextGrip:nextGrip(),loadStop:loadUntil>clock?loadStop:'',canBind:canBind(),smoke:pack.smokeWait,whiteHorse:task.id>=142&&task.id<=145?passage.white:null,horse:{...steed.status(p),earCount:tracks.earCount,attentive:tracks.attentive,opportunity:careHint,care:bond.action,handling:stagecraft.care,stroke:bond.progress,led,refusal,earBack,scared:bond.scared,buck:bond.buck,pace:bond.pace},action:handling(),roadside,advantage,benefit:task.gain,roadLeft:passage.remaining,trial:!!task.wonTrial,gait,objectiveMode:task.siegeMode,flanked:task.flanked,unseen:task.unseen,hold:task.holdTime,shield,shieldRest,
      underPalm:task?.stone?{...task.stone,fingers:shelter.fingers,near:!!stoneBeside(),state:ramble.palm,available:!!maySignalStone()}:null,
     carryingNinth:shelter.called?.journey?.report()||null,
     oldCourt:oldSoles.steps?{steps:oldSoles.steps,read:oldSoles.read}:null,
      steadySight:[frontSight.x,frontSight.y],relaxed:restAtWillow,mayDisarm:mayDisarm(),earlyCall:mayCallEarly(),wordFor:warningTo?.man.number??null,behindBoard:!!occlusionNote,sleeveHint,postLean:saddleSight.drift,postSettled:saddleSight.leaning,postReady:saddleSight.ready,boardRead,knotTurn,raiseHint,muzzleCovered:boreObstructed,rest:gunRest.status(),eye:eye(),crouch,intel,clue:wayside.clue(cam),hot:pursuit>=55,locked:!!lock,leader:task.command?task.leader??0:-1,broken:task.broken,signalCut:!!task.noReinforce,warning:foes.filter(e=>e.hp&&e.warning).length,last:events.length-1,waiting:guide.waiting,route:guide.points(step,task.i),speaker:field.speaker?{...field.speaker}:null,ninth:task?.id===0?{hand:shelter.arm,call:!!canCallGuard(),called:!!task.ninth,byStone:!!task.byStone,heard:!!task.quietWord,arrived:!!shelter.called?.arrived,held:!!shelter.called?.held,behind:!!shelter.called?.behind}:null,airborne:leap.air,elevated:leap.active,mode,chapter,index,step,at,kills,boating:ford.active,elapsed,weapon,ammo:clip[weapon],stock,reload,yaw,pitch,cleared,taken,auto:looseRein,p:{...p},fps,ride,ads,bash,parry,navBlock,ready,near,arrived,interact,task:task.name,kind:task.kind,obj:task.obj,wave,meters:journey.traveled[at],dist:goalDist(),target:!!target,melee,aimed,timer,saved,found,loot,marks,safe,stamina,tripo:actors.tripoReady,
    leg,practice:range.active?range.result():null,shotCount,shotHits,cleanShots,braced,focusLeft:concentration.left,focusRate:concentration.rate,exchange:concentration.answering,objects:signals.aim?[[!!signals.aim.hp,signals.aim.dist,signals.aim.clear]]:[],
    confirm,settle,glancing:behind.turning,foes:foes.map(e=>[e.hp,e.dist,e.clear,e.x,e.z,e.alarm,e.trigger,e.bash,e.order,e.approach,e.move,e.pathIn?.length||0,e.street?.opened||false])}},
   
 };
}
