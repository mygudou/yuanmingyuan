'use strict';
// Only story.advance is timed. Exclude inspection, test decisions, UI layout,
// page rendering, the graphics driver and audio hardware. Sample the entire
// process separately, outside the timed span, including shorter activities.
module.exports=function timings({story}){
 let last,frames=0;
 const runs=new Map(),original=story.advance,state=story.status,peaks={},slowest=[];
 const round=f=>+f.toFixed(4);
 function memory(){
   const m=process.memoryUsage();
   for(const k of ['rss','heapUsed','external','arrayBuffers'])peaks[k]=Math.max(peaks[k]||0,m[k]);
   return m
 }
 const mib=m=>Object.fromEntries(Object.keys(peaks).map(k=>[k,Math.round(m[k]/1048576)]));
 const first=memory();
 story.status=()=>last=state.call(story);
 story.advance=dt=>{
   const mode=last?.mode;
   const phase=mode==='tour'?'tour':mode==='coda'?'cinema':
     last?.crossing?'boat':last?.moment?.kind|| (last?.transit?'transition':last?.taken?'together':last?.combat?'danger':'seeking');
   if(!runs.has(phase))runs.set(phase,[]);
   const start=performance.now();original.call(story,dt);
   const t=performance.now()-start;runs.get(phase).push(t);
   if(slowest.length<8||t>slowest[7].ms){
     slowest.push({phase,chapter:last?.chapter,id:last?.id,frame:frames,ms:round(t)});
     slowest.sort((a,b)=>b.ms-a.ms);
     if(slowest.length>8)slowest.pop()
   }
   if(!(++frames%600)||t>16.67)memory()
 };
 function distribution(a){
    a.sort((x,y)=>x-y);
    const q=p=>round(a[Math.floor(a.length*p)]);
    return {samples:a.length,median:q(.5),p95:q(.95),p99:q(.99),max:round(a.at(-1)),
      ms:round(a.reduce((sum,n)=>sum+n,0)),over16ms:a.filter(n=>n>1000/60).length}
 }
 return ()=>{
   const lastMiB=mib(memory()),data={};
   for(const [key,a] of runs)data[key]=distribution(a);
   const all=distribution([...runs.values()].flat());
   const memoryMiB={start:mib(first),peak:mib(peaks),end:lastMiB};
   if(global.gc&&process.env.TIMING_GC){
     global.gc();
     memoryMiB.afterGC=mib(process.memoryUsage())
   }
   console.log('更新耗时，微秒中位数 / P95，不含硬件绘制与声音',
     Object.entries(data).sort((a,b)=>b[1].ms-a[1].ms).slice(0,7).map(([k,t])=>k+' '+Math.round(t.median*1000)+'/'+Math.round(t.p95*1000)).join('，'));
   console.log('每步中位 / P95 / P99 毫秒',all.median,all.p95,all.p99,'进程及堆峰值 MiB',memoryMiB.peak.rss,memoryMiB.peak.heapUsed);
   return {logicMs:data,all,slowest,memoryMiB,sampledPeakProcessMiB:memoryMiB.peak.rss}
 }
};
