'use strict';
// Feed simulated file-selection events to the actual saves panel. This
// exercises the same preview, cancel, read, continue and backup code as a
// local file. The "disk" is the isolated in-memory profile of offline.cjs.
const assert=require('node:assert/strict');
function filePicker(story,{document}){
 const get=id=>document.getElementById('st'+id);
 async function select(data){
   assert.equal(story.mode,'intro');
   const pane=document.createElement('section');
   story.actions.options(pane);
   const input=get('ChooseSave'),text=typeof data==='string'?data:JSON.stringify(data);
   input.files=[{size:Buffer.byteLength(text),text:async()=>text}];
   input.fire({type:'change'});
   await new Promise(setImmediate);
   return !get('SavePreview').hidden
 }
 return {select,op:target=>get(target).fire({type:'click'})}
}
module.exports=async function imports(story,api){
 const {localStorage}=api,key='threeGardens.rider.1860.solo';
 const act=story.actions;
 const saved=()=>JSON.parse(localStorage.getItem(key));
 const {events}=require('./route.cjs').journey();
 const base={found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
 const {select,op}=filePicker(story,api);
 const tests=[[2,9,0,12],[3,4,1,4],[4,108,0,185],[4,109,0,186]];
 for(const [version,index,leg,id] of tests){
   const at=events.findIndex(e=>e.id===id),ch=events[at].arc;
   const slot={...base,index,...(version===2?{}:{leg})};
   const data={game:'圆明三园·最后一骑',version,best:ch,chapter:ch+1,slot};
   const before=saved();
   assert.equal(await select(data),true);
   op('CancelSave');assert.deepEqual(saved(),before);
   assert.equal(await select(data),true);op('ApplySave');
   const current=saved();
   assert.equal(current.version,6);assert.equal(current.slot.index,at);
   if(before)assert.deepEqual(current.backup,before.slot);
   act.continue();assert.equal(story.mode,'brief');act.next();
   const s=story.status();
   assert.equal(s.mode,'play');assert.equal(s.index,at);
   assert.equal(s.chapter,ch);assert.equal(s.leg,leg);
   assert.equal(s.elapsed,base.elapsed);assert.equal(s.safe,81);
   assert.equal(s.taken,id>185);assert.equal(s.ride,id>185);
   assert.equal(s.kit.hp,100);assert.equal(s.kit.shots,0);
   assert.equal(s.kit.loadLong,1);assert.equal(s.kit.loadShort,1);
   assert.equal(s.kit.supplied,ch);assert.equal(s.stock,10);
   assert.equal(s.kit.recall,0);assert.equal(s.kit.moments,'-'.repeat(24));
   console.log('旧版进度',version,index,'→ 第',ch+1,'章',s.task,'前哨',leg,'备弹',s.stock);
   act.press('Escape',true);act.press('Escape',false);act.quit()
 }
 const good=saved(),profile={...good.slot,weapon:'pistol',pack:{...good.slot.pack,hp:51,cloth:1,loadShort:0,shots:1,reserve:2,supplied:15}};
 delete profile.pack.refill;delete profile.pack.salvaged;
 const record={game:'圆明三园·最后一骑',version:5,best:15,chapter:16,slot:profile};
 assert.equal(await select({...record,slot:{...profile,pack:{...profile.pack,loadLong:8}}}),false);
 assert.deepEqual(saved(),good);
 profile.kills=1;profile.pack.fallen=[events.findIndex(e=>e.id===43)*256];
 profile.pack.witness=[['stare','stare',1]];
 const pack={...profile.pack};delete pack.roadBook;delete pack.smokeWait;delete pack.witness;
 for(const witness of [[['stare','stare',3]],[],[['a']],{x:1}]){
   assert.equal(await select({...record,slot:{...profile,pack:{...pack,witness}}}),false)
 }
 for(const reached of [false,[[0,profile.pack.fallen[0]]],[[0,4]],[[1,8]]]){
   assert.equal(await select({...record,slot:{...profile,pack:{...pack,reached}}}),false)
 }
 for(const roadBook of ['not-a-page!','qlp-','-----------x',null]){
   assert.equal(await select({...record,slot:{...profile,pack:{...pack,roadBook}}}),false)
 }
 for(const smokeWait of [39.01,-.04,'2',null]){
   assert.equal(await select({...record,slot:{...profile,pack:{...pack,smokeWait}}}),false)
 }
 const early={...record,slot:{...profile,pack}};
 // The old test implicitly relied on forcing every rider onto a pistol.
 // A v5 rider can have either weapon drawn, and either chamber empty.
 for(const [weapon,loadLong,loadShort,expected] of [
   ['rifle',1,0,1],['rifle',0,1,0],['pistol',0,1,1],['pistol',1,0,0]
 ]){
   const mixed={...early,slot:{...early.slot,weapon,pack:{...pack,loadLong,loadShort}}};
   assert.equal(await select(mixed),true);op('ApplySave');
   act.continue();act.next();
   const r=story.status();
   assert.deepEqual([r.ride,r.weapon,r.ammo,r.kit.loadLong,r.kit.loadShort,r.stock,r.shotCount],
      [true,weapon,expected,loadLong,loadShort,2,1]);
   act.press('Escape',true);act.press('Escape',false);act.quit()
 }
 console.log('v5 同骑手持长枪或短铳，两把枪的空膛和余弹均不互换');
 assert.equal(await select(early),true);op('ApplySave');
 act.continue();act.next();
 let older=story.status();
 assert.deepEqual([older.p.hp,older.ammo,older.stock,older.kit.cloth,older.shotCount],[51,0,2,1,1]);
 act.press('Escape',true);act.press('Escape',false);act.quit();
 assert.equal(older.smoke,0);assert.deepEqual(older.kit.fallen,pack.fallen);
 profile.pack.roadBook='lqsp-f-----';profile.pack.smokeWait=13.14;
 assert.equal(await select(record),true);op('ApplySave');
 act.continue();act.next();
 const next=story.status();assert.equal(next.p.hp,51);assert.equal(next.ammo,0);assert.equal(next.stock,2);
 assert.equal(next.kit.roadBook,profile.pack.roadBook);assert.equal(next.smoke,13.14);
 assert.deepEqual(next.kit.fallen,pack.fallen);assert.deepEqual(next.kit.witness,profile.pack.witness);
 assert.equal(next.kit.cloth,1);assert.equal(next.shotCount,1);
 console.log('取消、备份、拒绝损坏文件、新旧 v5 受伤、空铳、烟药等待、所见所闻与路遇页读档通过');
 act.press('Escape',true);act.press('Escape',false);act.quit();
 // Version 6 already shipped before the optional bridge diversion. A
 // missing page, a decision and the method must each survive a round trip.
 const kept=saved(),current=kept.slot;
 function file(firstRide,index=current.index,edit={}){
   const pack={...current.pack,...edit};
   if(firstRide!==undefined)pack.firstRide=firstRide;
   const chapter=events[index].arc+1;
   if(chapter===1)pack.supplied=0;
   return {game:record.game,version:6,best:15,chapter,slot:{...current,index,leg:0,pack}}
 }
 for(const a of [null,{},[],{from:-1,helped:false},{from:3,helped:'yes'},
   {from:4,helped:false},{from:504,helped:true,method:'hand'},{from:0,helped:true},
   {from:0,helped:true,method:'shot'},{from:1,helped:false,method:'hand'},
   {from:3,helped:true,method:'horse'},{from:0,helped:true,method:'hand',gift:1}]){
   assert(!await select(file(a)),JSON.stringify(a))
 }
 for(const apricot of [null,{},[],0,'','home ','PIT','echo/pit','哨']){
   assert(!await select(file(undefined,current.index,{apricot})),JSON.stringify(apricot))
 }
 for(const apricot of ['pit','home','echo']){
   assert(await select(file(undefined,current.index,{apricot})),apricot);
   op('CancelSave')
 }
 for(const ink of [null,[1,2],'U0','A2A1','K0x','V2','B0C9','D0E0D1','A1B1\n']){
   assert(!await select(file(undefined,current.index,{ink})),JSON.stringify(ink))
 }
 for(const disarmed of [null,{},'0',[],[0,0],[1],[-2],[0,.6],[128],[(current.index+1)*256]]){
   assert(!await select(file(undefined,current.index,{disarmed})),JSON.stringify(disarmed))
 }
 for(const parcel of [null,{},[],{first:1,held:1},{first:4,held:3,used:0},{first:3,held:7,used:2},
   {first:0,held:0,used:0},{first:0,held:5,used:2},{first:1,held:1,used:1},{first:0,held:8,used:0},
   {first:0,held:7,used:4,extra:1},{first:2,held:7,used:'2'}]){
   assert(!await select(file(undefined,current.index,{parcel})),JSON.stringify(parcel))
 }
 for(const ninth of [null,{},[],0,'','hand ','HAND','hush/hush','<b>','杨九','word\\n']){
   assert(!await select(file(undefined,current.index,{ninth})),JSON.stringify(ninth))
 }
 for(const ninth of ['hand','hush','road','word']){
   assert(!await select(file(undefined,0,{ninth})));
   const delivered=['word','road'].includes(ninth);
   assert(!await select(file(undefined,delivered?2:current.index,{ninth})));
   if(delivered)assert(!await select(file({from:3,helped:false},current.index,{ninth})))
 }
 for(const watchman of [null,{},42,'','hands/road','road ','help','手','hands\\n']){
   assert(!await select(file(undefined,current.index,{disarmed:[2],watchman})),JSON.stringify(watchman))
 }
 // Preview each visiting man's name without committing the imported
 // file. Neither the caller nor the person called must be truth-tested.
 for(const extra of [
    {disarmed:[4],heardName:0},{disarmed:[4],watchman:'hands'},
    {disarmed:[4,0],heardName:0,watchman:'road',salute:4},
    {disarmed:[0],heardName:4,watchman:'hands',salute:0},
    {disarmed:[2],watchman:'road',salute:2}
 ]){
    assert(await select(file(undefined,current.index,extra)),JSON.stringify(extra));
    op('CancelSave');assert.deepEqual(saved(),kept)
 }
 for(const extra of [
    {heardName:0},{disarmed:[0],heardName:0},{disarmed:[2],heardName:4},
    {disarmed:[4],heardName:'0'},{disarmed:[4],heardName:null},{disarmed:[4],salute:4},
    {disarmed:[4],watchman:'road',salute:0},{disarmed:[4,0],watchman:'hands',salute:0},
    {disarmed:[0],watchman:'hands',salute:'威尔'},{watchman:'hands',salute:2}
 ])assert(!await select(file(undefined,current.index,extra)),JSON.stringify(extra));
 assert(!await select(file(undefined,current.index,{watchman:'hands'})));
 assert(!await select(file(undefined,current.index,{disarmed:[256],watchman:'road'})));
 for(const index of [0,1,2,3,4])for(const watchman of ['hands','road']){
    const early={game:record.game,version:6,best:0,chapter:1,slot:{
       ...base,index,leg:0,pack:{...good.slot.pack,supplied:0,disarmed:[2],watchman,salute:2}
    }};
    assert.equal(await select(early),index>0,'灯下相遇 '+index+' '+watchman);
    if(index)op('CancelSave');
    assert.deepEqual(saved(),kept)
 }
 for(const dial of [null,{},[],42,'','chen','luo/','luo/kept','cheng/hand/drop','luo/shot/kept/kept','cheng/word\n']){
   assert(!await select(file(undefined,current.index,{dial})),JSON.stringify(dial))
 }
 for(const album of [null,{},[],13,'','a','Ff','EAL','AAB','ABJCKDLME','ABJCKDLMFG','H','JAZ','BA','A1','A\n','A汉','m']){
   assert(!await select(file(undefined,current.index,{album})),JSON.stringify(album))
 }
 assert(!await select(file(undefined,current.index,{album:'BAb',ink:'B2'})));
 assert(!await select(file(undefined,current.index,{album:'ALFf',ink:'E2'})));
 assert(!await select(file(undefined,4,{album:'A'})));
 for(const theatre of [null,{},[],13,'','fly/','swim','ride/ride','skiff/fly','/ride','silk','silk/ride','fly/silk/silk','skiff/silk/ride','fly/ride/fly','ride\n']){
   assert(!await select(file(undefined,current.index,{theatre})),JSON.stringify(theatre))
 }
 const bridge=events.findIndex(t=>t.id===4);
 assert(!await select(file({from:0,helped:false},bridge)));
 assert.deepEqual(saved(),kept);
 // The bandage costs one cloth at launch. A later chapter must
 // carry forward exactly the same witness, helper, and cloth count.
 const number=pack.fallen[0],helper=number+4;
 for(const wrong of [[[0,helper,0]],[[0,helper,2]],[[0,helper,1,1]],[[0,helper],[0,helper,1]],
     [[0,number,1]],[[0,helper+16]],[[0,helper+1]],[[0,number+12]],[[0,helper+.5]]]){
   assert(!await select(file(undefined,current.index,{fallen:[number+1],reached:wrong})),JSON.stringify(wrong))
 }
 assert.deepEqual(saved(),kept);
 for(const reached of [[[0,helper]],[[0,helper,1]]]){
   const offer=file(undefined,current.index,{fallen:[number+1],reached});
   assert(await select(offer));op('ApplySave');act.continue();act.next();
   for(const r of [story.status().kit,saved().slot.pack]){
      assert.deepEqual(r.reached,reached);assert.equal(r.cloth,1);
      assert.deepEqual(r.fallen,[number+1]);assert.deepEqual(r.witness,profile.pack.witness)
   }
   act.press('Escape',true);act.press('Escape',false);act.quit()
 }
 console.log('握手或抛布后换章，地上的人、来人、余布和原有见闻都随档保存');
 for(const a of [undefined,{from:2,helped:false},{from:504,helped:false},
   {from:0,helped:true,method:'hand'},{from:1,helped:true,method:'shot'}]){
   const ink=a?.helped?'P0E1H2':undefined;
   const album=a?.helped?(a.method==='shot'?'ABJCKdELf':'BJKD'):a?.from===2?'AJ':undefined;
   const dial=a?.helped?(a.method==='hand'?'luo/word':'cheng/shot/kept'):a?.from===2?'cheng':undefined;
   const watchman=a?.from===2?'hands':a?.method==='shot'?'road':undefined;
   const hands=watchman?{disarmed:[2],salvaged:5,improved:true,watchman}:{};
   const theatre=a?.helped?(a.method==='hand'?'fly/ride':'skiff/ride/silk'):a?.from===2?'ride/silk':a?'skiff':undefined;
   const parcel=a?.helped?{first:a.method==='hand'?1:4,held:7,used:a.method==='shot'?6:4}:
     a?.from===2?{first:2,held:2,used:2}:undefined;
   const ninth=a?.from===2?'hush':a?.from===0?'hand':a?.from===504?'word':undefined;
   const f=file(a,current.index,{...hands,...(ninth?{ninth}:{}),...(album?{album}:{}),...(parcel?{parcel}:{}),...(theatre?{theatre}:{}),hits:Number(a?.method==='shot'),...(ink?{ink}:{}),...(dial?{dial}:{})});
   assert(await select(f));op('ApplySave');act.continue();act.next();
   const s=story.status();
   if(parcel){
     const testPlate=()=>assert.equal(api.document.getElementById('stHeart').classList.contains('plated'),
       !!(parcel.held&2)&&!(parcel.used&2),JSON.stringify([story.mode,parcel]));
     testPlate();story.advance(.04);testPlate();
   }
   assert.equal(s.kit.album,album);assert.equal(saved().slot.pack.album,album);
   assert.deepEqual(s.kit.parcel,parcel);assert.deepEqual(saved().slot.pack.parcel,parcel);
   assert.equal(s.theatre,theatre);assert.equal(saved().slot.pack.theatre,theatre);
   assert.equal(s.kit.ninth,ninth);assert.equal(saved().slot.pack.ninth,ninth);
   assert.equal(s.watchman,watchman);assert.equal(saved().slot.pack.watchman,watchman);
   assert.equal(s.dial,dial);assert.equal(saved().slot.pack.dial,dial);
   assert.deepEqual(s.kit.disarmed,hands.disarmed);assert.deepEqual(saved().slot.pack.disarmed,hands.disarmed);
   if(hands.disarmed){assert.equal(s.kit.salvaged,5);assert(s.kit.improved)}
   assert.deepEqual(s.firstRide,a);assert.equal(s.kit.ink,ink);assert.equal(saved().slot.pack.ink,ink);
   assert.deepEqual([s.p.hp,s.ammo,s.stock,s.shotHits,s.shotCount,s.kit.cloth],[51,0,2,f.slot.pack.hits,1,1]);
   act.press('Escape',true);act.press('Escape',false);act.quit();
 }
 console.log('v6 原档、解缰前后、拔销、打销、西桥捎话、怀表、缴械、临行一物、收画前后、红绸、门班的两种帮法及损坏记录的文件导入通过');
 // The chamber on the horse has a donor, but never consumes another
 // cartridge at draw time. Test the original and armoury paths via
 // the real file picker, also when the short gun was in hand on entry.
 {
   const ready={improved:true,loadLong:0,saddleGun:true};
   const battlefield={...ready,salvaged:9,disarmed:[2],stockOwner:2};
   const armoury={...ready,salvaged:1,reserve:24};
   const bag=changes=>file(undefined,current.index,changes);
   const original=saved();
   for(const bad of [{...battlefield,saddleGun:1},{...battlefield,improved:false},
      {...armoury,salvaged:0},{...armoury,supplied:11},{...armoury,stockOwner:2},
      {...armoury,reserve:60},{...armoury,fallen:[],witness:[]}]){
      assert(!await select(bag(bad)),JSON.stringify(bad));
      assert.deepEqual(saved(),original)
   }
   for(const prize of [battlefield,armoury]){
     const f=bag(prize),stock=f.slot.pack.reserve;
     assert(await select(f),JSON.stringify(f));op('ApplySave');act.continue();act.next();
     for(let i=0;i<22;i++)story.advance(.04);
     // This particular legacy checkpoint opens with a fly-over of the
     // 45 m path. It intentionally accepts only the skip control.
     const fly=story.status().transit;
     if(fly){
        act.press('Digit4',true);act.press('Digit4',false);story.advance(.04);
        assert(story.status().kit.saddleGun);
        act.press('Space',true);act.press('Space',false);story.advance(.04);
        for(let i=0;i<12;i++)story.advance(.04)
     }
     const r=story.status();assert(!r.transit);
     console.log('鞍侧',prize.salvaged,'过场',fly,r.id,r.weapon,r.stock);
     assert.equal(r.weapon,'pistol');assert(r.ride&&r.kit.saddleGun);assert(!r.kit.loadLong);
     assert.equal(r.stock,stock);assert.equal(saved().slot.pack.saddleGun,true);
     act.press('Digit4',true);act.press('Digit4',false);
     for(let i=0;i<18;i++)story.advance(.04);
     const after=story.status();
     assert(!after.kit.saddleGun);
     assert.deepEqual([after.weapon,after.ammo,after.stock,after.shotCount],['rifle',1,stock,1]);
     act.press('Digit4',true);act.press('Digit4',false);story.advance(.04);
     assert.equal(story.status().stock,stock);
     act.press('Escape',true);act.press('Escape',false);act.quit()
   }
   console.log('v6 宫门挂枪和后半程补给换枪，满弹包、抽枪、重复点按和七种无效记录通过')
 }
 // Go through the same panel for every old position, not just the codec.
 // The fixtures are constructed locally. Version 2 has no outpost flag.
 const {royal}=require('./route.cjs').journey();
 const unique=new Set(),count=[0,0,0];
 async function enter(version,index,leg,completed=false){
   const at=completed?events.length-1:version===4?index:events.findIndex(e=>e.id>=index);
   const {arc,id,entry}=events[at],post=!!(entry&&!completed&&(version===2||leg||version===3&&id!==index));
   const point=post?entry.id:id;
   const slot={...base,index,completed,...(version!==2?{leg}:{})};
   const key=[version,index,leg,completed].join('/');
   const f={game:'圆明三园·最后一骑',version,chapter:arc+1,best:arc,slot};
   assert.ok(await select(f),'preview '+key);op('ApplySave');
   act.continue();
   if(completed){
     assert.equal(story.mode,'coda',key)
   }else{
     assert.equal(story.mode,'brief',key);act.next();
     const s=story.status();
     assert.deepEqual([s.mode,s.chapter,s.index,s.leg,s.id,s.taken,s.ride,s.elapsed,s.safe],
       ['play',arc,at,+post,point,at>royal,at>royal,base.elapsed,base.safe],key);
     assert.deepEqual([s.kit.supplied,s.kit.hp,s.kit.loadLong,s.kit.loadShort,s.kit.shots,s.kit.recall],
       [arc,100,1,1,0,0],key);
     assert.equal(s.stock,10,key);
     assert.equal(s.kit.moments,'-'.repeat(24),key);
     assert.equal(s.kit.royal.answers,'-'.repeat(18),key);
     story.advance(.04);story.after();assert.equal(story.mode,'play',key);
     count[version-2]++;unique.add(point);
     act.press('Escape',true);act.press('Escape',false)
   }
   act.quit();assert.equal(story.mode,'intro',key)
 }
 for(let i=0;i<=282;i++){
   await enter(2,i,0);await enter(3,i,0);await enter(3,i,1)
 }
 for(const [i,e] of events.entries()){
   await enter(4,i,0);if(e.entry)await enter(4,i,1)
 }
 for(const version of [2,3,4])await enter(version,version===4?events.length-1:282,0,true);
 assert.deepEqual(count,[283,566,244]);assert.equal(unique.size,244);
 console.log('进度面板逐个进入旧版位置',count,'组，主目标或前哨',unique.size,'处，三份通关档均到尾声')
};

function transferCodec(){
 const fs=require('node:fs'),vm=require('node:vm');
 const src=['raiders','memory','shoe','checkpoints'].map(k=>fs.readFileSync(__dirname+'/../campaign/'+k+'.js','utf8')).join('\n');
 return vm.runInNewContext(src+'\nmakeCampaignTransfer')
}

// The script-level tests exercise plausible slots. Re-export every real
// save written during the run too, without touching the active profile.
module.exports.filePicker=filePicker;
module.exports.transferCodec=transferCodec;
module.exports.roundtrip=function roundtrip(entries,departure){
 const make=transferCodec();
 const {events,chapters}=require('./route.cjs').journey();
 let data,peak=0;
 const unique=new Set();
 const check=make({events,chapters,read:()=>data,accept:()=>assert.fail('observer attempted a write')});
 for(const line of entries){
   data=JSON.parse(line);assert.equal(data.version,6);
   const s=data.slot;if(!s)continue;
   const text=check.encode(),restored=check.decode(text);
   const local=check.local(data,'slot',1);
   assert.deepEqual(JSON.parse(JSON.stringify(local)),JSON.parse(JSON.stringify(restored)));
   if(data.backup)assert.ok(check.local(data,'backup',1));
   const expected={...s};if(expected.advantage!==1)delete expected.advantage;
   assert.deepEqual(JSON.parse(JSON.stringify(restored.slot)),expected);
   assert.equal(restored.best,data.best);
   if(departure){
     assert.equal(departure.from,0);
     assert.ok(s.index===0||s.index>=5);
     if(s.index>5)assert.deepEqual(s.pack.firstRide,departure)
   }else assert.equal(s.pack.firstRide,undefined);
   peak=Math.max(peak,Buffer.byteLength(text));
   unique.add([s.index,s.leg,s.completed].join('/'))
 }
 assert.equal(unique.size,departure?240:245);assert.ok(peak<131072);
 return {writes:entries.length,unique:unique.size,maxBytes:peak}
};

// Go past validation of the JSON. Mount every distinct real checkpoint
// through the file picker, then start the scene and advance the engine.
module.exports.reopen=async function reopen(world,api,entries,departure){
 const {story,cam}=world,{actions:act}=story;
 const {select,op}=filePicker(story,api);
 const make=transferCodec();
 const {events,chapters,royal}=require('./route.cjs').journey();
 const unique=new Set();
 const sample=entries.map(s=>JSON.parse(s));
 const starts=new Set();
 let data,posts=0,mounted=0,completed=0,visits=0;
 const check=make({events,chapters,read:()=>data,accept:()=>assert.fail('unexpected import')});
 for(const [i,current] of sample.entries()){
   data=current;
   const s=data.slot;
   if(!s)continue;
   const key=[s.index,s.leg,s.completed].join('/');
   assert.ok(await select(check.encode()),'preview '+key);
   op('ApplySave');act.continue();
   if(s.completed){
     assert.equal(story.mode,'coda');
     completed++
   }else{
     assert.equal(story.mode,'brief');
     act.next();assert.equal(story.mode,'play');
     const f=story.status(),task=s.leg?events[s.index].entry:events[s.index];
     assert.equal(f.id,task.id,key);
     for(const name of ['index','leg','elapsed','kills','marks','found','safe','ride']){
       assert.equal(f[name],s[name],key+' '+name)
     }
     assert.equal(f.chapter,task.arc,key);
     assert.equal(f.taken,s.index>royal,key);
     // A chapter boundary has two independent saves: the chapter-end
     // page before issuing rations, then the next brief after issue.
     // The restored scene must be identical from either side.
     let kit=s.pack;
     if(kit.supplied<task.arc){
       assert.equal(kit.supplied,task.arc-1,key);
       const after=sample[i+1].slot;
       assert.equal(after.index,s.index,key);assert.equal(after.leg,s.leg,key);
       assert.equal(after.pack.supplied,task.arc,key);
       assert.equal(after.elapsed,s.elapsed,key);
       const refill=after.pack.refill-kit.refill;
       assert.ok(refill>=0&&refill<=10&&after.pack.reserve>=10,key);
       const portion=after.pack.reserve-kit.reserve-refill;
       assert.ok(portion>=1&&portion<=3,key);
       assert.equal(refill,Math.max(0,10-kit.reserve-portion),key);
       assert.ok(after.pack.cloth>=kit.cloth&&after.pack.cloth<=kit.cloth+1,key);
       kit={...kit,supplied:task.arc,reserve:after.pack.reserve,cloth:after.pack.cloth,refill:kit.refill+refill};
       assert.deepEqual(kit,after.pack,key+' chapter');
       starts.add(task.arc)
     }
     assert.deepEqual(f.kit,kit,key+' kit');
     assert.equal(f.p.hp,s.pack.hp,key);
     assert.equal(f.stock,kit.reserve,key);
     assert.equal(f.ammo,s.weapon==='pistol'?s.pack.loadShort:s.pack.loadLong,key);
     if(!unique.has(key)){posts+=s.leg;mounted+=Number(f.ride)}
   }
   visits++;unique.add(key);
   story.advance(.04);story.after();
   assert(cam.matrixWorld.elements.every(Number.isFinite)&&cam.projectionMatrix.elements.every(Number.isFinite),key);
   if(!s.completed){
     assert.equal(story.mode,'play',key);
     act.press('Escape',true);act.press('Escape',false);
     assert.equal(story.mode,'pause',key)
   }
   act.quit();assert.equal(story.mode,'intro')
 }
 assert.equal(posts,departure?32:33);assert.equal(unique.size,departure?240:245);assert.ok(completed);
 assert.equal(starts.size,23);assert.equal(visits,sample.length);
 const result={visits,stops:unique.size,posts,mounted,completed,starts:starts.size};
 console.log('逐份从进度面板进入新场景',result);
 return result
};
