'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const campaign=path.resolve(__dirname,fs.existsSync(path.join(__dirname,'../campaign/chronicle.js'))?'../campaign':'../yuanmingyuan/campaign');
const read=k=>fs.readFileSync(path.join(campaign,k+'.js'),'utf8');
const chapters=vm.runInNewContext(read('chronicle')+'\nCHRONICLE',Object.create(null));
const objectives=require('./route.cjs').journey().events.length;
const total=(arr,select)=>arr.reduce((value,e,i)=>value+select(e,i),0);
const stamp=t=>[Math.floor((t+.5)/3600),Math.floor((t+.5)/60)%60,Math.floor(t+.5)%60].map(x=>String(x).padStart(2,'0')).join(':');
const states=['walking','riding','rowing','firefight','interact','arrival','sequence','ashoreTime'];
const sum=(stats,k)=>Math.round((stats[k]||0)*100)/100;
const tactics=fs.existsSync(path.join(campaign,'passage.js'))?
 vm.runInNewContext(read('passage')+'\nGARDEN_TACTICS',Object.create(null)):null;
const brief=vm.runInNewContext(read('memory')+'\nGARDEN_BRIEFS');
const parse=file=>{
 const run=JSON.parse(fs.readFileSync(file,'utf8'));
 const {settings,hash,end,events,stats,warnings,deaths,cinema,returns}=run;
 const briefing=events.some(t=>t.action)?tactics:null;
 const lengths=chapters.map((c,i)=>end.recall!==undefined?Array.from(brief[i].join('')).length:c[2].length+(briefing?.[i]||c[3]).length);
 // Older recordings did not include the extra lines on each folio.
 const lines=run.reading?run.reading.map(({brief,clue,sheet},i)=>{
    assert.equal(brief,lengths[i],'简报正文不符 '+(i+1));
    if(i===23)assert.equal(clue+sheet,0,'不应计入通关后的菜单');
    else assert(clue>0&&sheet>0,'章末少了线索或随行簿 '+(i+1));
    return brief+clue+sheet
 }):lengths.map((n,i)=>n+(i<chapters.length-1?chapters[i][4].length:0));
 assert.equal(lines.length,24);
 const chars=total(lines,n=>n),cps=6.4;
 assert.equal(end.pass,true,'no valid finish for '+file);
 assert.equal(end.mode,'won');assert.equal(warnings.length,0);
 assert.deepEqual(Array.from(new Set(events.map(e=>e.index))),Array.from({length:objectives},(_,i)=>i));
 assert.deepEqual(Array.from(new Set(events.map(e=>e.chapter))),Array.from({length:24},(_,i)=>i+1));
 const distinct=Array.from(new Set(events.map(e=>e.index+':'+e.leg)));
 if(events.some(e=>e.leg)){
   const {steps}=require('./route.cjs').summarize();
   assert.deepEqual(distinct,steps.map(t=>t.seq+':'+t.leg),'前哨与主目标顺序不符');
   assert.deepEqual(events.filter(e=>e.arrived).map(e=>e.index+':'+e.leg),distinct,'有目标未经互动即推进');
   assert.equal(events.filter(e=>e.arrived&&e.leg&&e.intact).length,0,'存在未完成的机关');
   if(['resume','tactical','passage','stealth','escort'].includes(settings.mode))assert.equal(run.resumes.length,steps.filter(e=>e.leg).length*2);
 }
 const activeSeconds=total(states,k=>stats[k]||0);assert(Math.abs(activeSeconds-end.play)<.1,'未分类或重复计时 '+(activeSeconds-end.play).toFixed(2)+' 秒');
 const segments=Array.from({length:24},(_,i)=>{
   const chapter=i+1,list=events.filter(e=>e.chapter===chapter);
   const legs=new Set(list.filter(e=>e.leg>0).map(e=>e.index+':'+e.leg));
   const sumOf=k=>total(list,e=>e[k]||0);
   const play=total(states,k=>sumOf(k));
   const cutTime=total(cinema,([id,,ct],j)=>list.some(e=>e.index===id)?(cinema[j+1]?.[2]??end.cinema)-ct:0);
   return {chapter,name:chapters[i][0],play,cutTime,read:lines[i]/cps,
    movement:Math.round(sumOf('footMeters')+sumOf('rideMeters')),foes:sumOf('foes'),
    legs:legs.size,fire:sumOf('firefight'),objects:sumOf('objects')};
 });
 if(run.company){
   const c=run.company;
   console.log('同伴',c.chapters,'章',c.frames,'有效帧，步行有马',c.foot,'同骑',c.mounted,'瞄准',c.aim,'遮挡',c.horse+c.king,'近身',c.close,'主动马嘶',c.called);
   assert.equal(c.chapters,24);
   assert.ok(c.foot>0&&c.crouch>0&&c.mounted>0);
   if(settings.mode==='tactical')assert.ok(c.aim>0);
   assert.deepEqual([c.horse,c.king,c.close],[0,0,0],JSON.stringify(c.examples))
 }
 if(run.gaps){
   assert.equal(run.gaps.length,segments.length);
   const measured=total(run.gaps,e=>e.travel);
   assert(Math.abs(measured-total(['walking','riding','rowing'],k=>stats[k]||0))<.01,'行路计时与整线不符');
   for(const [i,row] of run.gaps.entries()){
     assert.equal(row.chapter,i+1);
     assert(row.max>0&&row.max<=row.travel&&row.travel<=segments[i].play+.001);
     assert.equal(row.breaks,total(Object.values(row.causes),n=>n));
     segments[i].quietSec=row.max;
     segments[i].pins=row.from[2]+'–'+row.to[2]
   }
   const gate=events.find(q=>q.gate)?.gate;
   if(['tactical','stealth','escort'].includes(settings.mode)){
     assert.ok(gate,'长路上缺少水房匠人');
     assert.ok(gate.heard&&gate.chance,'未经过水法匠');
     assert.equal(!!gate.done,settings.mode==='escort');
     if(gate.done)assert.ok(gate.released&&gate.timer>75,'拉闸未延缓主捻');
     else assert.ok(gate.timer<=64&&gate.timer>63,'未拉闸时主捻时长不对');
     console.log('水房闸绳',gate.done?'松手再拉':'经过','主捻',gate.timer,'秒')
   }
   const slow=run.gaps.filter(e=>e.max>60);
   console.log('连续行路最长',Math.max(...run.gaps.map(e=>e.max)),'秒，超过一分钟',slow.length,'章。');
   for(const r of slow)console.log('空段',r.chapter,segments[r.chapter-1].name,r.max,'秒，起讫任务、前哨、路点',r.from,r.to);
   assert.equal(slow.length,0,'仍有连续超过一分钟的空段')
 }
 const playing=end.play+end.cinema;
 console.log(file,hash,'\n',settings.mode,'dt',settings.dt,settings.random,'任务顺序检查 ✓');
 console.log('抵达终局',end.mode,'章节',segments.length,'基本目标',objectives,'中间行动',total(segments,s=>s.legs),
   '装置遭遇次数',total(segments,s=>s.objects),'击倒',end.kills,'死亡重试',deaths.length,'回路标',returns.length);
 if(Number.isFinite(end.appeared)){
   const people=events.flatMap(e=>e.appeared||[]);
   assert.equal(new Set(people).size,end.appeared);assert.equal(people.length,end.appeared);
   assert(end.appeared>0&&end.appeared<=250&&end.peakMen>0&&end.peakMen<=8);
   if(settings.mode==='stealth')assert(end.kills<=15);
   if(settings.mode==='tactical')assert(end.kills<=60);
   assert.equal(end.register,end.kills);
   console.log('场景中出现的不同士兵',end.appeared,'同场峰值',end.peakMen,'开枪',end.shots,'记录',end.register,'次，投物或马鸣',events.filter(e=>e.lure).length,'处')
 }
 if(Number.isInteger(end.totalRounds)){
   const rules=vm.runInNewContext(read('musket')+'\nGardenMusket');
   const {steps}=require('./route.cjs').summarize(),{events:route}=require('./route.cjs').journey();
   let issued=2,previous=-1;
   const balances=new Map();
   for(const t of steps){
     if(t.arc!==previous){
       issued+=rules.loose(t.arc,t.seq,t.leg,route);previous=t.arc
     }
     balances.set(t.seq+':'+t.leg,issued);
     issued+=rules.packets[t.id]||0
   }
   assert.equal(issued,60);
   let refill=0,salvaged=0,chapter=0;
   for(const e of events){
     const base=balances.get(e.index+':'+e.leg);
     if(e.refill!=null){
       // Both weapons' chamber flags are carried in the checkpoint. This
       // independent bound catches a second issue on the same segment.
       if(e.chapter!==chapter){
         const minimum=rules.topUp(0,settings.difficulty??1);
         const available=base+refill+salvaged-e.shots;
         const added=e.refill-refill;
         assert.ok(added>=Math.max(0,minimum-available)&&added<=Math.max(0,minimum+2-available),e.location+' 换章补给');
         chapter=e.chapter
       }else assert.equal(e.refill,refill,e.location+' 重复补给');
       assert.ok(e.salvaged>=salvaged&&e.salvaged<=6*e.kills);
       refill=e.refill;salvaged=e.salvaged
     }
     assert.equal(e.totalRounds,base+refill+salvaged,e.location+' 药子有出入')
   }
   assert.equal(end.refill??0,refill);
   assert.ok((end.salvaged??0)>=salvaged&&(end.salvaged??0)<=6*end.kills);
   assert.equal(end.totalRounds,issued+refill+(end.salvaged??0));
   console.log('各补给点弹药核对通过，全程',end.totalRounds,'发，余',end.totalRounds-end.shots,'发（含膛内）')
 }
 if(run.hearing){
   const {frames,quiet,counts,directions}=run.hearing;
   assert(frames>0&&quiet>0);
   assert(counts['靴声']&&counts['靴底一转']);
   if(!counts['马嘶']){
     const calls=events.filter(e=>e.lure==='horse'||e.recall);
     const replies=run.hearing.reactions;
     assert(calls.length&&replies?.length===calls.length,'马嘶字幕缺失，未逐次查到守兵反应');
     for(const [i,r] of replies.entries()){
       assert.equal(r.index,calls[i].index);assert.equal(r.leg,calls[i].leg);
       assert(r.change>0&&['钟声','木箱响','靴底一转','一声尖哨','枪机一响','枪响'].includes(r.prior));
       assert(r.next===r.prior||['靴底一转','一声尖哨','枪机一响','枪响'].includes(r.next));
       console.log('马嘶同时有优先字幕',calls[i].location,r.prior,'→',r.next,'听见的守兵',r.change)
     }
   }
   assert(Object.keys(directions).length>=5);
   console.log('静音声音字幕',frames,'帧，靴底转身',counts['靴底一转'],'次，方向',Object.keys(directions).length,'种，无字段落',quiet,'帧未出现')
 }
 if(run.saves){
   assert.equal(run.saves.unique,245);
   console.log('实存实读',run.saves.writes,'份，阶段',run.saves.unique,'处，最大',run.saves.maxBytes,'字节')
 }
 if(run.restored){
   const {visits,stops,posts,mounted,completed,starts}=run.restored;
   assert.equal(visits,run.saves.writes);assert.equal(stops,run.saves.unique);
   assert.equal(posts,33);assert.equal(starts,23);
   assert.ok(mounted>0&&mounted<stops&&completed===1);
   console.log('逐份进场',visits,'次，前哨',posts,'处，骑乘',mounted,'处，章末与补给后核对',starts,'处，终局',completed,'次')
 }
 if(run.thoughts){
   const voices=run.thoughts.map(q=>[q.kind,q.words.split('|')[0]]);
   assert.deepEqual(voices,settings.noInner?[]:[['musket','规矩'],['heel','马'],['hem','疼']]);
   assert.ok(run.thoughts.every(q=>q.seconds>=1.75&&q.seconds<=3.36));
   console.log('顺子心里话',run.thoughts.map(q=>q.words.split('|')[0]+' '+q.seconds+' 秒').join('，')||'已关')
 }
 if(run.folios){
   assert.equal(run.folios.length,24);
   assert.ok(run.folios.every(n=>Number.isInteger(n)&&n>=0));
   assert.equal(total(run.folios,n=>n),end.register);
   console.log('章末随行簿',run.folios.length,'页，按章记入亡者录',run.folios.join('/'))
 }
 if(run.opening){
   const beat=events[0].opening;
   assert.deepEqual(beat?.phases,['carry','flight','settle','reach','stand']);
   assert.equal(beat.grasp,1);assert(beat.time>3.3);
   assert.equal(events.filter(e=>e.opening).length,1);
   console.log('宫门拾枪',beat.time,'秒，落地、伸手与起身均通过')
 }
 if(run.looters&&['tactical','stealth','escort'].includes(settings.mode)){
   const work=events.map(e=>e.rummage).filter(Boolean);
   assert.ok(work.every(q=>Number.isFinite(q.maxGap)&&q.maxGap<.024));
   const contacts=kind=>work.filter(p=>p.kind===kind&&p.hits);
   const bells=contacts('bell'),chests=contacts('case');
   if(run.roadBook){
     const types=['bell','case','scroll','tug','stare'];
     for(const kind of types){
       const groups=contacts(kind);
       assert.ok(groups.length,'全程没动过 '+kind);
       if(kind==='tug')assert(groups.every(g=>g.pair),'争抢应有两人');
       assert(groups.every(g=>g.maxGap<.001),'手、枪与物件脱开 '+kind)
     }
     assert(work.some(g=>g.told),'无人出声');
     console.log('钟 / 箱 / 画 / 绸 / 鞋 从事动作',types.map(t=>contacts(t).length).join('/'),
       '视野内',types.map(t=>contacts(t).filter(g=>g.seen).length).join('/'),
       '字幕',total(work,q=>+!!q.told+ +!!q.reply),'句')
   }
   assert.ok(bells.length&&chests.length&&work.some(p=>p.near)&&work.some(p=>p.breaks));
   console.log('砸钟',bells.length,'处，撬箱',chests.length,'处，取景内',work.filter(q=>q.seen).length,'处，近处敲击',total(work,q=>q.near),
     '次，中断',total(work,q=>q.breaks),'次，落点最大误差',Math.max(...work.map(q=>q.maxGap)).toFixed(4),'米')
 }
 if(run.strangers&&['tactical','stealth','escort'].includes(settings.mode)){
   const sites=vm.runInNewContext(read('encounters')+'\nGardenEncounters.sites');
   const seen=events.map(t=>t.passer).filter(Boolean);
   assert.deepEqual([...new Set(seen.map(b=>b.id))],Object.keys(sites).map(Number),'路遇没有完整出现');
   if(run.roadBook){
     assert.equal(run.roadBook.length,Object.keys(sites).length);
     for(const [i,b] of Object.entries(seen)){
       assert.equal(run.roadBook[Number(i)],({pass:'p',lowered:'l',quiet:'q',fear:'f',fled:'s'})[b.modes.at(-1)])
     }
   }
   const way={tactical:'lowered',stealth:'quiet',escort:'pass'}[settings.mode];
   for(const b of seen){
     assert.equal(b.role,sites[b.id][0]);
     assert.ok(b.seen&&b.away,'未能看清路人或安全错身 '+b.id);
     assert.deepEqual(b.before,b.after,'路人被计作敌人 '+b.role)
   }
   const reached=seen.filter(b=>b.modes.includes(way));
   assert.ok(reached.length,'没有试到对应的路遇反应');
   if(way!=='pass')assert.ok(reached.some(b=>b.heard.includes(way)),'没有看到路遇对白');
   console.log('路遇',seen.length,'处，'+({lowered:'收枪',quiet:'停步',pass:'经过'}[way]),reached.length,'次，听到',total(seen,b=>b.heard.length),'句')
 }
 if(run.plea&&settings.mode==='stealth'){
   const knelt=events.filter(t=>t.pleaded?.kneeling),bowed=knelt.filter(t=>t.pleaded.bowed);
   const yielded=bowed.filter(t=>t.pleaded.passed);
   assert.ok(yielded.length,'潜行未完成交涉');
   console.log('低头跪下',knelt.length,'处，叩头',bowed.length,'处，让路',yielded.map(e=>e.location).join('、'))
 }
 if(run.skies){
   if(run.dusk){
     assert.deepEqual(run.skies,[...Array(4).fill([1,'斜阳']),...Array(20).fill([4,'月夜'])]);
     const labels=['黄昏','暮色','月夜','烟起','火光','将明'];
     assert.deepEqual(run.dusk.map(d=>d.mark),labels.flatMap(t=>Array(4).fill(t)));
     assert.ok(run.dusk[17].embers===1&&run.dusk[23].east===1);
     assert.ok(new Set(run.dusk.slice(4).map(d=>d.fog)).size>=18);
     const shots=events.filter(e=>e.haze).map(e=>e.chapter);
     const turns=events.filter((e,i)=>e.filmed&&events[i-1]?.chapter!==e.chapter).map(e=>e.chapter);
     const reduced=run.inputs?.reduce||settings.reduce||settings.low;
     assert.deepEqual(Array.from(new Set(shots)),reduced?[]:Array.from(new Set(turns)));
     console.log('整线天色',run.skies.length,'章',labels.join(' / '),'穿烟',shots.length,'处')
   }else{
     const skies=[[0,'晴昼'],[3,'雨霁'],[1,'斜阳'],[1,'斜阳'],[4,'月夜'],[4,'月夜']];
     assert.deepEqual(run.skies,skies.flatMap(row=>Array(4).fill(row)))
   }
 }
 if(run.inputs){
   if(run.inputs.turns!==undefined){
     const {turns,frames,reduce}=run.inputs;
     assert.equal(turns,23);assert.equal(frames,reduce?0:turns);
     console.log('交章',turns,'次，留景',frames,'次，减弱动态',reduce?'开启':'关闭')
   }
   const {keys,clicks,updates,scenes,pans,shots}=run.inputs;
   assert.ok(keys>0&&pans>0&&clicks>=shots&&updates===end.ticks&&scenes>0);
   console.log('按键',keys,'次，鼠标按下',clicks,'次，转向',pans,'次，逐步绘制回调',updates,'次，独立场景',scenes,'次')
 }
 if(end.cloth!==undefined){
   const level=settings.difficulty??1;
   assert.ok([0,1,2].includes(level));
   assert.equal(events[0].cloth,[5,3,2][level]);
   assert.ok(events.concat(end).every(e=>Number.isInteger(e.cloth)&&e.cloth>=0&&e.cloth<=6));
   console.log('难度',['低','标准','险境'][level],'全程最低生命',end.lowHP,'起步布条',events[0].cloth,'余布',end.cloth)
 }
 if(run.costs){
   const {wounds,dressings,passenger,noisy,hurt,close,lowSafe}=run.costs;
   for(const w of wounds){
     assert.ok(w.chapter>=1&&w.chapter<=24&&Number.isInteger(w.index));
     assert.ok(w.hp>=0&&w.hp<=100&&w.noise>=0&&w.noise<=100&&w.loss>=0&&w.rear>=0)
   }
   assert.ok([dressings,passenger].every(n=>Number.isInteger(n)&&n>=0));
   assert.ok([hurt,noisy,close].every(n=>n>=0&&n<=end.play+.01));
   assert.ok(lowSafe>=0&&lowSafe<=100);
   console.log('受伤',wounds.length,'次，生命低于 52 共',hurt,'秒，顺子与主子包扎',dressings,'/',passenger,
     '次，追兵警戒',noisy,'秒，主子体力将尽',close,'秒，护驾最低',lowSafe)
 }
 if(run.touch){
   assert.equal(run.touch.down,run.touch.up);
   assert.equal(run.touch.chapters,24);
   assert.ok(run.touch.moves&&run.touch.peak<=2);
   if(run.touch.road){
     const {used,down,up,peak,eyes,chapters,unavailable}=run.touch.road;
     assert.equal(chapters,24);assert.equal(down,up);
     assert.ok(eyes>100&&used.Stick>100&&used.Prompt>50);
     assert.equal(used.Pause+(used.TransitPause||0),used.Quit);
     if(settings.toggle)assert.ok(peak<=2,'点按切换仍需三指');
     assert.deepEqual(unavailable,{},'指令没有可见按钮 '+JSON.stringify(run.touch.road.missing||unavailable));
     if(settings.mode==='escort'&&used.dialogue!=null)assert.equal(used.dialogue,18);
     console.log('行走与战斗触屏',down,'次按下与松开，摇杆',used.Stick,'次，暂停',used.Quit,'次，最多',peak,'指')
   }
   console.log('触屏事件',run.touch.down,'次按下及松开，移动',run.touch.moves,'次，最多',run.touch.peak,'指')
 }
 if(end.moments){
   const lake=events.find(e=>e.lake)?.lake;
   assert(lake&&sum(stats,'rowing')>=120&&lake.clean>0&&lake.emptied>0);
   assert.equal(lake.tooth,end.tooth);
   const meeting=events.find(e=>e.moment==='porcelain');
   assert(meeting&&meeting.reunion>meeting.inputTime&&meeting.inputTime>0);
   for(const phase of ['ajar','find','knees','back','breathe','arm','offer']){
     assert(meeting.moments.some(([p])=>p===phase),'重逢漏掉 '+phase)
   }
   const registry=vm.runInNewContext(read('moments')+'\nGARDEN_ACTIONS',Object.create(null));
   const actual=events.filter(e=>e.moment);
   assert.deepEqual(actual.map(e=>e.moment),Object.values(registry).map(e=>e[1]).filter(s=>s!=='oar'));
   assert.match(end.moments,/^[123]{24}$/);
   assert.equal(end.royal.hand,+end.moments[14]);assert.equal(end.tooth,+end.moments[9]);
   assert(sum(stats,'noWords')>23);assert.equal(lake.ghosts,events.find(e=>e.lake).kills);
   console.log('逐章操作',actual.length+1,'次，选择',end.moments,'，下马至门闩静默',sum(stats,'noWords'),'秒');
   console.log('福海',sum(stats,'rowing'),'秒',lake.strokes,'桨，舀水',lake.emptied,'次，躲过',lake.evaded,'轮，雾中人影',lake.ghosts,'重逢可操作',sum(stats,'reunion'),'秒，持续输入',sum(meeting,'inputTime'),'秒')
 }
 if(end.royal){
   const r=end.royal;
   assert(r.mounts>=1&&r.hand!==0&&end.safe>0&&sum(stats,'kneel')>=3.55);
   if(settings.mode==='escort'){
     if(run.grooming){
       const kinds=['neck','bean','blind','splinter'];
       for(const k of kinds)assert.ok(events.some(e=>e.strokes?.[k]>.86),'缺少照料动作 '+k);
       assert.equal(end.horse.memories&63,63);
       if(settings.trial)for(const k of kinds)assert.ok(events.some(e=>e.interrupted===k),'未能中途暂停再照料 '+k);
       if(settings.trial&&events.some(e=>e.strokes?.drink)){
         assert.ok(events.some(e=>e.strokes?.drink>.86),'捧水没有交到嘴边');
         if(run.touch)assert.ok(run.touch.care.includes('drink'))
       }
       if(run.touch)for(const k of kinds)assert.ok(run.touch.care.includes(k),'未用触屏照料 '+k);
       console.log('枣红',new Set(events.flatMap(e=>Object.keys(e.strokes||{}))).size,'种下马照料，六次记忆齐全，中断后重来',events.filter(e=>e.interrupted).length,'次')
     }
     assert(r.mounts>=3&&r.slips>=1&&sum(stats,'supporting')>=2&&sum(stats,'water')>2);
     assert(events.some(e=>e.jumped&&e.recovered>=3));
     assert(r.hand===1&&r.firstPerson>=14&&/^[12]{18}$/.test(r.answers))
   }
   if(run.bank){
     const stops=events.filter(e=>e.ashore);
     assert.equal(stops.length,settings.mode==='escort'?1:0);
     if(stops.length){
       const {time,watered,cared,recalled}=stops[0].ashore;
       assert(watered&&cared&&recalled&&time>=15&&r.mounts>=4);
       if(stops[0].ashore.start){
         const {warmed,still,stood,waves}=stops[0].ashore;
         assert.ok(warmed&&still&&stood&&waves>=3);
         assert.ok(time>=(settings.bankTime||9));
         console.log('坐下、起身、再坐、递手、收手与静候，战役钟相同，水拍岸',waves,'次')
       }
       console.log('东湖门岸',time,'秒，饮马、歇脚、回望福海、扶驾上马通过')
     }
   }
   console.log('跪稳上马',r.mounts,'次，滑落',r.slips,'次，护住',sum(stats,'guarding'),'秒，搀扶',sum(stats,'supporting'),'秒，答话',r.answers.replace(/[^12]/g,'').length,'沉默',r.answers.replace(/[^0]/g,'').length)
 }
 const porter=events.find(e=>e.porter)?.porter;
 if(porter){
   assert.ok(porter.stopped,'没有按脚夫手势停下');
   assert(!porter.friend||porter.vouched,'不认识的脚夫替人作保');
   if(['stealth','escort','tactical'].includes(settings.mode)&&!settings.exposed){
     assert.ok(porter.vouched,'帮忙推车后脚夫没有认人');
     assert.equal(porter.friend,settings.mode==='escort','请脚夫搭话');
   }
   console.log('湖西夹道',porter.vouched?'认人':'陌生',porter.friend?'作保':'自己避灯',porter.bumps,'次碰响')
 }
 if(events.some(e=>e.filmed)){
   const spans=require('./route.cjs').journey().spans;
   const crossed=events.filter(e=>e.filmed);
   assert.deepEqual(crossed.map(e=>e.filmed),Array.from(spans,e=>e.meters));
   if(crossed.some(e=>e.landing)){
     const guards=crossed.filter(e=>e.foes);
     const men=guards.flatMap(e=>{
       assert.equal(e.landing?.length,e.foes,e.location+' 过场末尾少了守兵');
       return e.landing
     });
     for(const [r,ahead] of men)assert(r>=15&&ahead>0,'过场落地背后或近处有哨兵 '+r+'/'+ahead);
     console.log('转场后',guards.length,'处',men.length,'名守兵均在前方，最近',Math.min(...men.map(q=>q[0])),'米')
   }
   console.log('过渡镜头',crossed.length,'段，覆盖',Math.round(total(crossed,e=>e.filmed)),'米，',stamp(total(crossed,e=>e.crossing)))
 }
 if(end.recall!==undefined){
   const found=end.recall.toString(2).replaceAll('0','').length;
   console.log('简报合计',total(lengths,n=>n),'字，最长',Math.max(...lengths),'字；触发旁记',found,'篇，尾声',run.epilogue?.stages.join(' / '),'史实与说明',run.epilogue?.captions.length);
   assert.ok(Math.max(...lengths)<=60);
   assert.equal(run.epilogue.entries,end.register);
   assert.equal(run.epilogue.captions.length,6);
   assert.equal(run.epilogue.stages.at(-1),'ruins');
   if(run.post)console.log('复看章稿',run.post.journal,'篇，失物',run.post.cards,'张，游园',run.post.stops,'景，用时',run.post.seconds,'秒，存档未变',run.post.slotUnchanged)
 }
 console.log('纯推进',stamp(end.elapsed),'游戏操作（含重试）',stamp(end.play),'过场',stamp(end.cinema),'合计',stamp(playing),
  run.reading?'另计简报、过章及随行簿正文':'另计简报及过章阅读假设',chars,'字，',cps,'字/秒',stamp(chars/cps),'含阅读',stamp(playing+chars/cps));
 console.log('步行',sum(stats,'footMeters'),'m','骑马',sum(stats,'rideMeters'),'m','划船',stamp(sum(stats,'rowing')),
  '交火含火线移动',stamp(sum(stats,'firefight')),'装填（含行进中）',stamp(sum(stats,'loading')));
 if(events.some(e=>e.action)){
   console.log('发送交互键的阶段',events.filter(e=>e.use).length,'其中长按',events.filter(e=>e.use&&['work','mount','cut'].includes(e.action)).length,
     '沿途行动影响',events.filter(e=>e.benefit).map(e=>e.location).join('、')||'无');
 }
 if(events.some(e=>e.device)){
   const devices=events.filter(e=>e.leg&&e.device&&e.arrived),fired=devices.filter(e=>e.device.fromFire);
   console.log('经验证的前哨',devices.length,'远射或近射',fired.length,'靠近操作',devices.length-fired.length,'本轮恢复进度',run.resumes?.length??0,
    '发现射界受阻后前移次数',total(events,e=>e.reposition||0));
 }
 if(settings.mode==='mixed'){
   const patterns={};
   for(const [i,e] of events.entries()){
     const after=events[i+1]||end;
     if(!e.weapon)continue;
     const group=patterns[e.weapon]??={shots:0,hits:0};
     group.shots+=after.shots-e.shots;
     group.hits+=after.hits-e.hits;
   }
   console.log('武器阶段统计',patterns);
 }
 console.table(segments.map(r=>({...r,play:stamp(r.play),fire:stamp(r.fire),cutTime:stamp(r.cutTime),read:stamp(r.read)})));
 for(let i=0;i<segments.length;i+=4){
  let block=segments.slice(i,i+4);
  console.log('卷'+(i/4+1),'游戏和过场',stamp(total(block,e=>e.play+e.cutTime)),'另含阅读',stamp(total(block,e=>e.play+e.cutTime+e.read)));
 }
 return {file,segments,settings,hash,end,playing};
};
const reports=process.argv.slice(2).map(parse);
