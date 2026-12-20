'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const campaign=path.resolve(__dirname,fs.existsSync(path.join(__dirname,'../campaign/chronicle.js'))?'../campaign':'../yuanmingyuan/campaign');
const read=k=>fs.readFileSync(path.join(campaign,k+'.js'),'utf8');
const chapters=vm.runInNewContext(read('chronicle')+'\nCHRONICLE',Object.create(null));
const objectives=require('./route.cjs').journey().events.length;
const total=(arr,select)=>arr.reduce((value,e,i)=>value+select(e,i),0);
const stamp=t=>[Math.floor((t+.5)/3600),Math.floor((t+.5)/60)%60,Math.floor(t+.5)%60].map(x=>String(x).padStart(2,'0')).join(':');
const states=['walking','riding','rowing','firefight','interact','arrival'];
const sum=(stats,k)=>Math.round((stats[k]||0)*100)/100;
const tactics=fs.existsSync(path.join(campaign,'passage.js'))?
 vm.runInNewContext(read('passage')+'\nGARDEN_TACTICS',Object.create(null)):null;
const parse=file=>{
 const run=JSON.parse(fs.readFileSync(file,'utf8'));
 const {settings,hash,end,events,stats,warnings,deaths,cinema,returns}=run;
 const briefing=events.some(t=>t.action)?tactics:null;
 const lines=chapters.map((c,i)=>c[2].length+(briefing?.[i]||c[3]).length+(i<chapters.length-1?c[4].length:0));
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
   if(['resume','tactical','passage'].includes(settings.mode))assert.equal(run.resumes.length,steps.filter(e=>e.leg).length*2);
 }
 const activeSeconds=total(states,k=>stats[k]||0);assert(Math.abs(activeSeconds-end.play)<.1,'double counted');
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
 const playing=end.play+end.cinema;
 console.log(file,hash,'\n',settings.mode,'dt',settings.dt,settings.random,'任务顺序检查 ✓');
 console.log('抵达终局',end.mode,'章节',segments.length,'基本目标',objectives,'中间行动',total(segments,s=>s.legs),
   '装置遭遇次数',total(segments,s=>s.objects),'击倒',end.kills,'死亡重试',deaths.length,'回路标',returns.length);
 console.log('纯推进',stamp(end.elapsed),'游戏操作（含重试）',stamp(end.play),'过场',stamp(end.cinema),'合计',stamp(playing),
  '另计简报阅读假设',chars,'字，',cps,'字/秒',stamp(chars/cps),'含阅读',stamp(playing+chars/cps));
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
