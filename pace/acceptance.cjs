'use strict';
// Audit the saved plays, or make a separate set using only the local bundle.
// The original recordings, the built game and the player's saves are read-only.
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const replay=process.argv[2]==='--replay';
assert(process.argv.length===(replay?3:2),'node pace/acceptance.cjs [--replay]');
const directory=replay?fs.mkdtempSync(path.join(os.tmpdir(),'yuanmingyuan-replay-')):path.join(__dirname,'redesign');
console.log(replay?'本次复测写到':'核对目录',directory);
const base={...process.env};
for(const name of ['OLD_DAY','OVER_SHOULDER','CUT_SHORT','PICK_AT_GATE','ROAD_SHOT','SADDLE_LONG','ANSWER_TIME','BREAK_LINE','RANKS','REACH_GUN','HOMECALL','COME','IRON','PANELS','TOGGLE_PIN','NAMES','READ_GRIP','HIDE_LANE','NO_GROOM','RETURN','CUT','RIFLE','WALK_BY','MOUNT','ALARM','ATLAS','BANK_ROUTE','HUSH','FROM_SITE','MOUNTED','GATE_RUNS','VISIT_ALL','BREATH','BRIDGE','SOUND_TEXT','ARCHIVE_CASE','TIMING_GC','LOW','TOGGLE','QUIET_VIEW','HANDSET','COMPANY','THIRD','STAND','SADDLE','STARTS','LEVEL','RESTORE_ALL','PROFILE','PORTRAIT','HORSE_SKIN','DT','INPUTS','REDUCE','EXPOSED','BANK_SECONDS','NO_INNER','SEED','REHEARSAL','TOUCH','UNTIL','LENS_DIR','LENS_DELAY','LENS_MATCH','MARK','NOTE','ROAM_LIMIT','SADDLE','LONGRIDE','STOP_AT','FROM_SITE','INTERRUPT','SURVEY_ERRORS','LANDINGS','BOOT_TEST','DUMP_BOOTS','BOOT_IMAGES','WEST_CASES','LONG_AIM','LAMP_RUN','PALM_RUN','AIM_CONTROLS','AIM_BASELINE','BRIEF_AIM','CARRY_SIGHT','WALK_IN','BLUE_JAR','SHUTTER'])delete base[name];
function run(file,args,flags={}){
 try{
   return execFileSync(file,args,{cwd:root,env:{...base,...flags},encoding:'utf8',stdio:['ignore','pipe','pipe']})
 }catch(err){
   process.stderr.write((err.stdout||'').slice(-1400)+(err.stderr||'').slice(-1800));
   throw new Error([file,...args].join(' ')+' 失败')
 }
}
const node=(script,...args)=>run(process.execPath,[script,...args]);
const routes=['tactical','stealth','escort'];
const campaigns=[
 ...routes.map(m=>[m,m,{PROFILE:'1',RESTORE_ALL:'1',COMPANY:'1'}]),
 ...routes.map(m=>['input-'+m,m,{INPUTS:'1',...(m==='stealth'?{SOUND_TEXT:'1'}:{})}]),
 ['portrait','tactical',{TOUCH:'1',PORTRAIT:'1',HANDSET:'1',TOGGLE:'1'}],
 ['rehearsal','escort',{DT:'.078',REHEARSAL:'1'}],
 ['rate','stealth',{DT:'.016',SEED:'91617'}]
];
const horses=['foot','mounted','portrait','ferry'].map(k=>['horse-'+k,'horse-'+k,{}]);
const records=[...campaigns,...horses];
const filename=name=>path.join(directory,name+'.json');
const game=run('python3',['campaign/rebuild.py','--check']).trim();
console.log(game);
for(const [file,...args] of [['tools/loader_test.cjs'],['tools/inscriptions_test.cjs'],['pace/title.cjs'],['pace/westpoint.cjs'],['pace/whitepath.cjs'], ['pace/bankslope.cjs'],['pace/treadmap.cjs'],['pace/bridgecall.cjs'],['pace/oldsoles.cjs'],['pace/parting.cjs'],['pace/standwatch.cjs'],['pace/whistleturn.cjs'],['pace/cease.cjs'],['pace/clapper.cjs'],['pace/portarms.cjs'],['pace/garment.cjs'],['pace/hem.cjs'],['campaign/verify.cjs'],['pace/forward.cjs','--all'],['pace/guideflow.cjs'],['pace/horsepath.cjs'],['pace/hitch.cjs'],['pace/skipcurve.cjs'],['pace/soundtravel.cjs'],['pace/guide.cjs'],['pace/jump.cjs'],['pace/patrol.cjs'],['pace/ranks.cjs'],['pace/ownership.cjs'],['pace/intercession.cjs'],['pace/column.cjs'],['pace/aftershot.cjs'],['pace/covercall.cjs'],['pace/behindboard.cjs'],['pace/edge.cjs'],['pace/woodshot.cjs'],['pace/sideview.cjs'],['pace/relief.cjs'],['pace/inquiry.cjs'],['pace/stepcheck.cjs'],['pace/spincheck.cjs'],['pace/stealth.cjs'],['pace/hinges.cjs'],['pace/musket.cjs'],['pace/roads.cjs'],['pace/catchup.cjs'],['pace/memory.cjs'],['pace/shoe.cjs'],['pace/waterkin.cjs'],['pace/ramblebook.cjs'],['pace/teapot.cjs'],['pace/hound.cjs'],['pace/tinker.cjs'],['pace/lookout.cjs']]){
 const report=node(file,...args).trim();
 console.log(file,report.split('\n').filter(s=>/检查通过　24|存档读取|不回血|福海可操作/.test(s)).join('\n')||report.split('\n').at(-1))
}
if(replay){
 for(const flags of [{DT:'.04'},{TOUCH:'1',PORTRAIT:'1',DT:'.064'}]){
   for(const day of [{},{OLD_DAY:flags.TOUCH?'1':'2',...(flags.TOUCH?{}:{OVER_SHOULDER:'1',CUT_SHORT:'1'})},
                     {OLD_DAY:'2',...(flags.TOUCH?{REDUCE:'1'}:{QUIET_VIEW:'1'})}])
     console.log(run(process.execPath,['pace/offline.cjs','poolcheck'],{...flags,...day}).trim().split('\n').at(-1))
 }
 for(const flags of [{DT:'.04'},{TOUCH:'1',PORTRAIT:'1',DT:'.064'}]){
    console.log(run(process.execPath,['pace/offline.cjs','skycheck'],flags).trim().split('\n').at(-1));
    console.log(run(process.execPath,['pace/offline.cjs','skycheck'],{...flags,LAMP_RUN:'1'}).trim().split('\n').at(-1));
    console.log(run(process.execPath,['pace/offline.cjs','skycheck'],{...flags,PALM_RUN:'1',DT:'.064'}).trim().split('\n').at(-1));
 }
 for(const flags of [{},{TOUCH:'1',PORTRAIT:'1'}])
   console.log(run(process.execPath,['pace/offline.cjs','paintcheck'],{...flags,BLUE_JAR:'1',DT:'.052'}).trim().split('\n').at(-1));
 for(const flags of [{},{TOUCH:'1',PORTRAIT:'1'}])
   console.log(run(process.execPath,['pace/offline.cjs','paintcheck'],{...flags,SHUTTER:'1',DT:'.052'}).trim().split('\n').at(-1));
 for(const flags of [{},{TOUCH:'1',PORTRAIT:'1'}])
   console.log(run(process.execPath,['pace/offline.cjs','paintcheck'],{...flags,WALK_IN:'1',DT:'.052'}).trim().split('\n').at(-1));
 for(const flags of [{},{TOUCH:'1',PORTRAIT:'1'}]){
   console.log(run(process.execPath,['pace/offline.cjs','finecheck'],{...flags,CARRY_SIGHT:'1',DT:'.04'}).trim().split('\n').at(-1));
   console.log(run(process.execPath,['pace/offline.cjs','finecheck'],{...flags,LONG_AIM:'1',DT:flags.TOUCH?'.064':'.04'}).trim().split('\n').at(-1))
 }
 for(const flags of [{DT:'.064'},{TOUCH:'1',HANDSET:'1',PORTRAIT:'1',DT:'.064'},
                   {LEVEL:'0',DT:'.04'},{LEVEL:'0',TOUCH:'1',PORTRAIT:'1',DT:'.064'}]){
    const ANSWER_TIME=flags.LEVEL&&!flags.TOUCH?'accept,expire':'accept,turn,expire,fire';
    console.log(run(process.execPath,['pace/offline.cjs','mercycheck'],{...flags,ANSWER_TIME}).trim().split('\n').at(-1))
 }
 for(const flags of [{BREAK_LINE:'4',DT:'.064'},{BREAK_LINE:'2',DT:'.04'},
                         {BREAK_LINE:'4',TOUCH:'1',PORTRAIT:'1',HANDSET:'1',DT:'.064'}])
    console.log(run(process.execPath,['pace/offline.cjs','mercycheck'],flags).trim().split('\n').at(-1));
 for(const flags of [{DT:'.05'},{TOUCH:'1',PORTRAIT:'1',DT:'.064'}]){
   console.log(run(process.execPath,['pace/offline.cjs','mercycheck'],{...flags,BESIDE:'1'}).trim().split('\n').at(-1));
   for(const mode of ['againcheck','edgecheck'])
     console.log(run(process.execPath,['pace/offline.cjs',mode],flags).trim().split('\n').at(-1));
   console.log(run(process.execPath,['pace/offline.cjs','dogcheck'],{...flags,COME:flags.TOUCH||''}).trim().split('\n').at(-1));
   for(const IRON of ['meet','word','still','clapper','undo',...(flags.TOUCH?['fire']:['away'])])
     console.log(run(process.execPath,['pace/offline.cjs','barrelcheck'],{...flags,IRON}).trim().split('\n').at(-1))
 }
 for(const flags of [{},{TOUCH:'1',PORTRAIT:'1'}]){
   console.log(run(process.execPath,['pace/offline.cjs','doorcheck'],{...flags,DT:'.04'}).trim().split('\n').at(-1));
   const PANELS=flags.TOUCH?'0quietringthroughpalm,0quietringnextraise,0quietringnext,1quietringsoon,3quietringother,3quietringarch':
     '3quietringthroughpalm,3quietringnextraise,3quietringnext,2quietringsoon,0quietringother,0quietringarch';
   console.log(run(process.execPath,['pace/offline.cjs','doorcheck'],{...flags,PANELS,DT:flags.TOUCH?'.064':'.04'}).trim().split('\n').filter(x=>/^(入院|摆手|收手)/.test(x)).join('\n'))
 }
 for(const flags of [{},{TOUCH:'1',PORTRAIT:'1'}])
   console.log(run(process.execPath,['pace/offline.cjs','cordcheck'],{...flags,DT:'.04',TOGGLE_PIN:'stock,away,third,sky,low'}).trim().split('\n').at(-1));
 for(const flags of [{DT:'.04'},{TOUCH:'1',PORTRAIT:'1',DT:'.064'}]){
   console.log(run(process.execPath,['pace/offline.cjs','clothcheck'],{...flags,PRESS_AT_FLASH:'',MIRROR_ONLY:''}).trim().split('\n').filter(v=>/^(触屏|键鼠|木板|弹痕)/.test(v)).join('\n'));
   for(const PRESS_AT_FLASH of ['shoulder','iron','correct','air','turn','lower','manual','late'])
      console.log(run(process.execPath,['pace/offline.cjs','clothcheck'],{...flags,PRESS_AT_FLASH}).trim().split('\n').at(-1));
   console.log(run(process.execPath,['pace/offline.cjs','flankcheck'],flags).trim().split('\n').slice(-6).join('\n'));
   console.log(run(process.execPath,['pace/offline.cjs','exchangecheck'],{...flags,EXCHANGE:''}).trim().split('\n').slice(-4).join('\n'));
   console.log(run(process.execPath,['pace/offline.cjs','stonetradecheck'],flags).trim().split('\n').at(-1));
   for(const prefs of [{MESSAGE:'ask'},{MESSAGE:'voice'},{MESSAGE:'iron'},{MESSAGE:'voice',MOUNT_LETTER:'1'},{MESSAGE:'voice',MISS_LETTER:'1'}])
     console.log(run(process.execPath,['pace/offline.cjs','bridgewordcheck'],{...flags,MOUNT_LETTER:'',MISS_LETTER:'',...prefs}).trim().split('\n').slice(-3).join('\n'));
   // Start both exposures from the same state. The second patrol
   // in a session can choose a different gunman and miss entirely.
   for(const CASES of ['','graze','linger'])
     console.log(run(process.execPath,['pace/offline.cjs','rearmcheck'],{...flags,CASES}).trim().split('\n').slice(-3).join('\n'));
 }
 console.log(node('pace/offline.cjs','displaycheck').trim());
 console.log(run(process.execPath,['pace/offline.cjs','displaycheck'],{LOW:'1'}).trim());
 for(const mode of ['stonecheck','detailcheck','opencheck','roadcheck','inputcheck','targetcheck','sightcheck','listencheck','forkcheck','westcheck','cornercheck','restcheck','mercycheck','showcheck','rideshotcheck','reliefcheck','snagcheck','answercheck','finecheck','parcelcheck','paintcheck','cordcheck','skiffcheck','lanescheck','shoecheck','firelanecheck','comradecheck','kincheck','ramblecheck','teacheck','courtcheck','loadcheck','comfortcheck','companycheck','talkcheck','bearingcheck','guardcheck','reincheck','fieldcheck','savecheck','archivecheck','tourcheck','mapcheck','saddlecheck'])console.log(node('pace/offline.cjs',mode).trim());
 console.log(run(process.execPath,['pace/offline.cjs','courtcheck'],{EXPOSED:'1'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','countercheck'],{DT:'.052'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','mercycheck'],{DT:'.04',HIDE_LANE:'1'}).trim());
 for(const flags of [{NAMES:'listen'},{NAMES:'aim',TOUCH:'1',PORTRAIT:'1'},{NAMES:'walk'},{NAMES:'quiet'}])
    console.log(run(process.execPath,['pace/offline.cjs','answercheck'],{DT:'.04',...flags}).trim());
 for(const flags of [
    {REACH_GUN:'well',DT:'.04'},
    {REACH_GUN:'hurt,tend,moving,one,prompt,back,pause,fire,aim,lost,blink,late',BESIDE:'1',DT:'.064'},
    {REACH_GUN:'tend,one',BESIDE:'1',TOGGLE:'1',DT:'.064'}
 ])
    console.log(run(process.execPath,['pace/offline.cjs','mercycheck'],flags).trim().split('\n').at(-1));
 for(const flags of [{READ_GRIP:'slow'},{READ_GRIP:'aim'},
       ...['slow','cancel','exit','wrap','turn','ask'].map(READ_GRIP=>({READ_GRIP,TOUCH:'1'}))])
    console.log(run(process.execPath,['pace/offline.cjs','mercycheck'],{DT:'.04',...flags}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','countercheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.052'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','echocheck'],{DT:'.064'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','echocheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.043'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','drycheck'],{DT:'.067'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','drycheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.043'}).trim());
 console.log(node('pace/offline.cjs','quickcheck').trim());
 console.log(run(process.execPath,['pace/offline.cjs','quickcheck'],{TOUCH:'1',PORTRAIT:'1'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','sightcheck'],{TOUCH:'1',PORTRAIT:'1'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','targetcheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.064'}).trim().split('\n').at(-1));
 console.log(run(process.execPath,['pace/offline.cjs','followcheck'],{DT:'.04'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','followcheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.064'}).trim());
 for(const DT of ['.04','.064'])
   console.log(run(process.execPath,['pace/offline.cjs','keyboardcheck'],{DT}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','callcheck'],{DT:'.04'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','callcheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.064'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','northcheck'],{DT:'.04'}).trim());
 for(const flags of [{DT:'.04'},{DT:'.048',RIFLE:'1'},{TOUCH:'1',PORTRAIT:'1',DT:'.064',WALK_BY:'1'}])
   console.log(run(process.execPath,['pace/offline.cjs','willowcheck'],flags).trim());
 for(const flags of [{DT:'.04'},{DT:'.048',CUT:'1'},{DT:'.052',NO_GROOM:'1'},{TOUCH:'1',PORTRAIT:'1',DT:'.064',RETURN:'1'}])
   console.log(run(process.execPath,['pace/offline.cjs','linecheck'],flags).trim());
 console.log(run(process.execPath,['pace/offline.cjs','northcheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.064'}).trim());
 for(const flags of [{ALARM:'1',DT:'.04'},{ATLAS:'desk',DT:'.04'},{ATLAS:'south',DT:'.052'},
    {ATLAS:'west',DT:'.064',TOUCH:'1',PORTRAIT:'1',MOUNT:'0'}])
   console.log(run(process.execPath,['pace/offline.cjs','northcheck'],flags).trim());
 console.log(run(process.execPath,['pace/offline.cjs','watercheck'],{DT:'.04'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','watercheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.064'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','skipcheck'],{DT:'.04'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','skipcheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.064'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','paircheck'],{DT:'.04'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','paircheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.064'}).trim());
 for(const flags of [{},{TOUCH:'1',PORTRAIT:'1'}])
   console.log(run(process.execPath,['pace/offline.cjs','snagcheck'],{...flags,SADDLE_LONG:'1'}).trim().split('\n').at(-1));
 for(const flags of [{SADDLE_LONG:'trio'},{SADDLE_LONG:'lower',TOUCH:'1',PORTRAIT:'1'}])
   console.log(run(process.execPath,['pace/offline.cjs','snagcheck'],{...flags,DT:'.04'}).trim().split('\n').at(-1));
 for(const flags of [{PICK_AT_GATE:'early'},{PICK_AT_GATE:'last',TOUCH:'1',PORTRAIT:'1'}])
   console.log(run(process.execPath,['pace/offline.cjs','mercycheck'],{DT:'.064',...flags}).trim().split('\n').at(-1));
 for(const flags of [{ROAD_SHOT:'early',DT:'.064'},{ROAD_SHOT:'last',DT:'.064',TOUCH:'1',PORTRAIT:'1'},
                     {ROAD_SHOT:'sight',DT:'.064'},{ROAD_SHOT:'shoulder',DT:'.064',TOUCH:'1',PORTRAIT:'1'},
                     {ROAD_SHOT:'pause',DT:'.064'},{ROAD_SHOT:'read',DT:'.064',TOUCH:'1',PORTRAIT:'1'}])
   console.log(run(process.execPath,['pace/offline.cjs','mercycheck'],flags).trim().split('\n').at(-1));
 console.log(run(process.execPath,['pace/offline.cjs','ninthcheck'],{DT:'.04'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','ninthcheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.064'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','replycheck'],{DT:'.04'}).trim().split('\n').at(-1));
 console.log(run(process.execPath,['pace/offline.cjs','replycheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.064'}).trim().split('\n').at(-1));
 console.log(run(process.execPath,['pace/offline.cjs','gatecheck'],{DT:'.04'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','gatecheck'],{TOUCH:'1',PORTRAIT:'1',DT:'.064'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','teareservecheck'],{DT:'.073'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','roamcheck'],{SADDLE:'1',LONGRIDE:'1'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','roamcheck'],{TOUCH:'1',PORTRAIT:'1',MARK:'1172,1438',NOTE:'R0',INTERRUPT:'1'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','fightcheck'],{BOOT_TEST:'1'}).trim());
 console.log(run(process.execPath,['pace/offline.cjs','westcheck'],{TOUCH:'1',PORTRAIT:'1',WEST_CASES:'0word,1shot,1hand,0shot,0bridge'}).trim());
 for(const check of ['fightcheck','listencheck','cornercheck','restcheck','mercycheck','showcheck','rideshotcheck','reliefcheck','snagcheck','answercheck','finecheck','parcelcheck','paintcheck','cordcheck','skiffcheck','lanescheck','shoecheck','firelanecheck','comradecheck','kincheck','ramblecheck','teacheck','forkcheck','saddlecheck']){
   console.log(run(process.execPath,['pace/offline.cjs',check],{TOUCH:'1',PORTRAIT:'1',...(check==='fightcheck'?{BOOT_TEST:'1'}:{})}).trim())
 }
 for(const flags of [{},{TOUCH:'1',PORTRAIT:'1'}])
   console.log(run(process.execPath,['pace/offline.cjs','teacheck'],{...flags,HOMECALL:'1',DT:'.064'}).trim());
 for(const [name,mode,flags] of records){
   console.log('复跑',name);
   const summary=run(process.execPath,['pace/offline.cjs',mode,path.join(directory,name)],flags);
   fs.writeFileSync(path.join(directory,name+'.log'),summary)
 }
 // Only completed recordings are part of the deliverable. Partial updates
 // are left alongside these local logs to help diagnose a failed run.
}
console.log(run('python3',['tools/check_offline.py',...records.map(([name])=>filename(name))]).trim());
const read=k=>JSON.parse(fs.readFileSync(filename(k),'utf8'));
const rows=[];
// A wayside stop has two save stages. A filmed road section may precede
// either stage or any other objective. These used to coincide in count.
// journey() builds its arrays in a separate VM. Run flatMap on a local
// array so strict comparisons with JSON records also share Array.prototype.
const itinerary=Array.from(require('./route.cjs').journey().events);
const stations=itinerary.flatMap((e,i)=>e.entry?[[i,1],[i,0]]:[]);
const crossings=itinerary.flatMap((e,i)=>[
 ...(e.entry?.crossing?[[i,1]]:[]),...(e.crossing?[[i,0]]:[])
]);
assert.equal(stations.length,66);assert.equal(crossings.length,85);
for(const [name,mode,opts] of campaigns){
 const r=read(name),{settings:s,end,stats,post,surface}=r;
 if(opts.SOUND_TEXT){
   assert.ok(r.hearing?.frames>0&&r.hearing.counts['马嘶']>0,'键鼠潜行未显示马嘶字幕');
   assert.ok(r.hearing.counts['一声尖哨']>0,'键鼠潜行未显示哨兵示警字幕')
 }
 assert.equal(s.mode,mode);
 assert.equal(s.runtime,'node-garden');assert.equal(s.difficulty??1,1);
 assert.equal(s.dt,Number(opts.DT||.04));assert.equal(s.random,Number(opts.SEED||8321));
 assert.equal(!!r.touch,!!opts.TOUCH);assert.equal(!!r.inputs,!!opts.INPUTS);
 assert.equal(!!r.touch?.road,!!opts.HANDSET);assert.equal(!!s.toggle,!!opts.TOGGLE);
 assert.equal(!!r.trial,!!opts.REHEARSAL);assert.equal(!!r.profile,!!opts.PROFILE);
 assert.equal(!!r.company,!!opts.COMPANY);
 assert.equal(!!s.low,!!opts.LOW);
 if(opts.PROFILE){
   const {all,logicMs,memoryMiB}=r.profile;
   assert.equal(all.samples,Object.values(logicMs).reduce((n,b)=>n+b.samples,0));
   assert.ok(all.samples>=end.ticks&&all.p99>=all.p95&&all.p95>=all.median);
   // Compressed or paged-out heap memory need not still be resident.
   assert.ok(memoryMiB.peak.rss>0&&memoryMiB.peak.heapUsed>0)
 }
 assert.equal(!!r.restored,!!opts.RESTORE_ALL);
 assert.deepEqual([surface.width,surface.height],opts.PORTRAIT?[390,844]:[1152,704]);
 assert.ok(r.opening&&r.grooming&&r.looters&&r.strangers&&r.plea&&r.bank);
 assert.equal(end.chapter,24);assert.equal(end.recall,0xffffff);
 assert.equal(r.deaths.length,0);assert.equal(r.returns.length,0);
 assert.equal(r.folios.length,24);assert.equal(r.saves.unique,245);
 // In portrait the field of view changes where shots are possible.
 // Compare each chapter against this play's own cumulative counters.
 assert.equal(r.chapters.length,23);
 const chapters=[...r.chapters,end];
 assert.deepEqual(r.folios,chapters.map((e,i)=>e.kills-(chapters[i-1]?.kills||0)),name);
 assert.deepEqual([post.stops,post.seconds,post.cards,post.journal,post.register,post.slotUnchanged],
                  [30,1800,17,24,end.register,true]);
 if(opts.REHEARSAL)assert(r.trial.grip>.4&&r.trial.lowered===0&&r.trial.finishedAt===100);
 assert.equal(r.skies.length,24);
 assert.deepEqual(r.resumes,stations,name+' 恢复进度顺序有误');
 assert.equal(end.totalRounds,60+end.refill+end.salvaged);
 assert.deepEqual(r.events.filter(e=>e.filmed).map(e=>[e.index,e.leg]),crossings,name+' 过路镜头与交接点不符');
 if(opts.INPUTS||opts.TOUCH){
   // Key/mouse delivery and pointer delivery can take different numbers
   // of frames. They must tell the same story as the matching controller.
   const other=read(mode);
   assert.equal(end.moments,other.end.moments,name);
   assert.equal(end.royal.answers,other.end.royal.answers,name);
   if(opts.INPUTS)assert.deepEqual(r.folios,other.folios,name);
   // Portrait aim can clip a barrel where the wide view hits the man.
   // postcheck.js checks the first disarm, the man's fate and the order
   // against this run's own completed save, before writing the replay.
   // In the tactical run we fire only at men. Require a matching extra
   // hit in the event ledger before allowing a different barrel memory.
   const rolls=[r,other].map(record=>record.epilogue.echoes);
   if(opts.PORTRAIT&&mode==='tactical'){
      const encounters=[r,other].map((record,i)=>{
         const shots=rolls[i].filter(([place])=>place==='枪管');
         const extra=record.end.hits-record.end.kills;
         assert.equal(shots.length,extra>0?1:0,name+' 脱手');
         if(shots.length){
           assert.equal(rolls[i][0],shots[0],name+' 掉枪先后');
           assert.match(shots[0][1],/^(那杆长枪还在石板上打转。人跑了，挺好。|枪早掉了，后来那一声是我开的。)$/);
           let spare=0;
           for(const event of record.events){
              assert.ok(event.hits-event.kills>=spare,name+' 枪与人');
              spare=event.hits-event.kills
           }
           assert.equal(spare,extra,name+' 枪数')
         }
         return shots.length
      });
      if(encounters[0]!==encounters[1]){
         assert.notDeepEqual(r.folios,other.folios,name+' 击倒人数');
         for(const i of [0,1])rolls[i]=rolls[i].slice(encounters[i])
      }
   }
   assert.deepEqual(rolls[0],rolls[1],name)
 }
 const details=node('pace/report.cjs',filename(name));
 if(replay)fs.writeFileSync(path.join(directory,name+'.txt'),details);
 rows.push({记录:name,步数:end.ticks,士兵:end.appeared,峰值:end.peakMen,开枪:end.shots,击倒:end.kills,最低生命:end.lowHP,
   福海:+stats.rowing.toFixed(2),重逢:+stats.reunion.toFixed(2),总秒数:+(end.play+end.cinema).toFixed(2)})
}
const baseRuns=routes.map(read);
for(const index of [9,14,19,22]){
 const outcomes=new Set(baseRuns.map(r=>r.end.moments[index]));
 assert.equal(outcomes.size,index===22?3:2,'未覆盖第 '+(index+1)+' 章的不同选择')
}
assert.equal(new Set(baseRuns.map(r=>r.epilogue.echoes.at(-1)[1])).size,3);
assert.equal(new Set(baseRuns.map(r=>r.epilogue.echoes.find(v=>v[0]==='门外')[1])).size,2);
console.log('每章记下的人数与本轮实数一致。键鼠和触屏复现了各自的选择与片尾。福海、伸手和腰牌分别两种结果，宫门三种回答。');
console.table(rows);
for(const [name] of horses){
 const r=read(name);
 assert.equal(name,'horse-'+r.scenario);
 assert.ok(r.post&&r.seen&&r.released&&r.resumed&&r.recalls>=1&&r.maxDelta<1);
 assert.equal(r.cycles,r.scenario==='foot'?2:3);
 if(r.scenario==='ferry')assert.ok(r.shoreInput&&r.sent&&r.boated&&r.landed);
 if(r.scenario==='portrait')assert.deepEqual([r.surface.width,r.surface.height],[390,844])
}
console.log('同一游戏包，9 次完整通关和 4 次马匹专项通过。');
