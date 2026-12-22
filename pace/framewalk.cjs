'use strict';
// Runs on an unmodified game.html. Only the quality switch and the chapter
// selector are used to set up each run. Rendering metrics never drive play.
// node pace/framewalk.cjs [auto|low|both] [all|water|1,2,10,...] [run-name]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {open}=require('./chrome.cjs');
const dir=path.resolve(__dirname,'../.redesign-run/r2');
const width=1512,height=945,deviceScaleFactor=2;
const all=Array.from({length:24},(_,i)=>i+1);
const capture=async(b,label)=>b.shot('8-'+label,{x:0,y:0,width,height,scale:.253});
function measure(duration,control){
 const surface=document.getElementById('world'),info=window.expansion.renderer.info;
 const rows=[];
 return new Promise(resolve=>{
   function tick(t){
     rows.push([t,info.render.frame,surface.width,surface.height]);
     if(control?.done||t-rows[0][0]>=duration)resolve(rows);
     else requestAnimationFrame(tick)
   }
   requestAnimationFrame(tick)
 })
}
function stats(rows){
 const bins=[],timings=[],sizes=new Set();
 let gaps=0;
 for(let i=1;i<rows.length;i++){
   const [t,frame,x,y]=rows[i];
   sizes.add(x+'×'+y);
   const bin=Math.ceil((t-rows[0][0])/1000)-1;
   bins[bin]=(bins[bin]||0)+1;
   timings.push(t-rows[i-1][0]);
   if(frame===rows[i-1][1])gaps++
 }
 const elapsed=rows.at(-1)[0]-rows[0][0],frames=timings.length-gaps;
 timings.sort((a,b)=>a-b);
 const q=p=>+timings[Math.min(timings.length-1,Math.floor(p*timings.length))].toFixed(2);
 return {frames,ms:+elapsed.toFixed(1),fps:+(frames*1000/elapsed).toFixed(2),gaps,
   p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),long:timings.filter(t=>t>50.05).length,
   sizes:Array.from(sizes),perSecond:bins.slice(0,Math.floor(elapsed/1000))}
}
async function setup(mode,label){
 const b=await open({width,height,deviceScaleFactor});
 try{
   await b.hit('#stOpen');await b.pause(270);await b.hit('设置');await b.pause(240);
   const current=async()=>b.js("document.querySelector('[data-rule=vis]').getAttribute('aria-label')");
   const low=mode==='low',quality=low?'低配':'自动';
   for(let i=0;i<3&&!(await current()).includes(quality);i++){
     await b.js("document.querySelector('[data-rule=vis]').scrollIntoView({block:'center'})");
     await b.pause(360);await b.hit(await b.js("document.querySelector('[data-rule=vis]').innerText.trim()"));
     await b.pause(420)
   }
   assert((await current()).includes(quality),'画质切换失败 '+await current());
   await b.js("document.querySelector('[data-rule=vis]').scrollIntoView({block:'center'})");
   await b.pause(340);await capture(b,label+'-menu');
   await b.hit('#stReturn');await b.pause(510);
   if(low)await b.load();
   const screen=await b.js('[innerWidth,innerHeight,devicePixelRatio,window.expansion.quality]');
   assert.deepEqual(screen,[width,height,deviceScaleFactor,low?0:1]);
   console.log(b.version,mode,screen);
   return b
 }catch(e){
   console.error((await b.status()).slice(-158));
   await capture(b,label+'-failed');await b.close();throw e
 }
}
async function enter(b,n){
 await b.chapter(n);
 await b.hit('#stMain');
 await b.until(async()=>new RegExp('第'+n+'章.*?[0-9]+ / [0-9]+').test(await b.status()),25000,140);
 await b.pause(860)
}
async function test(b,n,name){
 await enter(b,n);
 const before=await b.status(),ms=n===10?19600:8600;
 // Move first, look across the path and turn back. Leave the optional
 // opening obstacles to the player. No screen grabs inside the interval.
 const trial=b.js('('+measure+')('+ms+')');
 try{
   await b.down('w');
   if(n===10)await b.pause(ms);
   else{
     await b.pause(1800);
     for(const dir of [1,-1,-1,1]){
       for(let j=0;j<7;j++){
         await b.look(dir*16,0);await b.pause(136)
       }
     }
     await b.hold('k',1140);await b.pause(480)
   }
   const rows=await trial,summary=stats(rows);
   const after=await b.status();
   await capture(b,name+'-'+n);
   assert(!b.errors.length,b.errors.join(' '));
   assert(summary.gaps<.03*rows.length,'未连续绘制 '+JSON.stringify(summary)+' '+after.slice(0,120));
   console.log(n,summary.fps,summary.p95,summary.max,summary.long,summary.sizes.join('/'),after.slice(0,56));
   return {n,summary,before,after,rows}
 }finally{await b.release()}
}
// Drive a whole crossing using only the text actually shown to the player.
// Record timestamps on the page so it need not stream frames to the driver.
// CDP's reply timeout is shorter than one crossing.
async function water(b,name){
 await enter(b,10);
 const before=await b.status(),log=[];
 await b.js('window.frameSample={};window.frameSample.ready=('+measure+')(270000,window.frameSample);void 0');
 let after=before,picked=false;
 const started=Date.now();
 const note=(label,text)=>{log.push([Date.now()-started,label,text]);console.log(name,label,text.slice(0,116))};
 try{
   await b.down('w');
   while(after.includes('摇橹')&&Date.now()-started<265000){
     if(/左舷落弹|右舷落弹/.test(after)){
       note('压舵',after);await b.pause(520);
       await b.hold(after.includes('左舷落弹')?'d':'a',1590);
       await b.pause(2110);note('回舵',await b.status())
     }else if(!picked&&/\d\d:\d\d \| 摇橹/.test(after)){
       picked=true;note('低头',after);
       await b.pause(2860);await b.up('w');await b.hold('f',2310);await b.down('w')
     }else if(/舀水/.test(after)){
       note('舀水',after);await b.up('w');await b.hold('e',1740);await b.down('w')
     }
     await b.pause(174);after=await b.status()
   }
   const rows=await b.js('window.frameSample.done=true;window.frameSample.ready');
   await b.js('delete window.frameSample');
   const summary=stats(rows);
   await capture(b,name+'-land');
   note('登岸',after);console.log(name,summary.fps,summary.frames,summary.ms,summary.p95,summary.max,summary.long);
   assert(!b.errors.length,b.errors.join(' '));
   assert(after.includes('柳岸登岸')&&picked&&log.filter(x=>x[1]==='压舵').length===4,'没有完整经历四轮来枪和掉牙');
   return {n:10,summary,before,after,rows,log}
 }finally{await b.release()}
}
async function run(mode,list,runName){
 const name=runName+'-'+mode;
 fs.mkdirSync(dir,{recursive:true});
 const b=await setup(mode,name),out={version:b.version,width,height,deviceScaleFactor,mode,results:[]};
 const write=()=>fs.writeFileSync(path.join(dir,'8-'+name+'.json'),JSON.stringify({...out,errors:b.errors,warnings:b.warnings}));
 try{
   for(const n of list){out.results.push(await (n==='water'?water(b,name):test(b,n,name)));write()}
 }finally{write();await b.close()}
}
module.exports={run,runTest:test,setup,enter,stats,measure,capture};
if(require.main===module)(async()=>{
 const [mode='both',chapters='all',runName='walk-'+Date.now()]=process.argv.slice(2);
 assert(['both','auto','low'].includes(mode)&&/^[a-z0-9-]+$/i.test(runName));
 const list=chapters==='all'?all:chapters==='water'?['water']:chapters.split(',').map(Number);
 assert(list.length&&list.every(n=>n==='water'||all.includes(n)));
 for(const key of mode==='both'?['auto','low']:[mode])await run(key,list,runName)
})().catch(e=>{console.error(e);process.exitCode=1});
