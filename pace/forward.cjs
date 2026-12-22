'use strict';
const assert=require('node:assert/strict');
const {journey}=require('./route.cjs');

// 按每米一次采样，统计距离旧路线不超过六米、且正反方向相反的路程。
// 跨过转角时用前后各一米求平均朝向，忽略急转弯本身。每米最多记一次。
// 用于检测关卡路线的退化，不代表玩家在战斗中实际走过的距离。
function backtracking({route,traveled,chapters,spans=[],survey=traveled}){
 const points=[],grid=new Map(),radius=6,skipped=new Set();
 for(const {from,to,meters} of spans){
   assert(Math.abs(survey[to]-survey[from]-meters)<1e-6);
   for(let j=from+1;j<=to;j++){
     assert(!skipped.has(j));skipped.add(j)
   }
 }
 let segment=0;
 const sections=Array.from(chapters,({name,i},n)=>({
   name,end:traveled[i],meters:traveled[i]-(n?traveled[chapters[n-1].i]:0),reverse:0
 }));
 for(let i=1;i<route.length;i++){
   const [x,z]=route[i-1],[u,v]=route[i],a=traveled[i-1],b=traveled[i];
   assert.ok(Math.abs(survey[i]-survey[i-1]-Math.hypot(u-x,v-z))<1e-6,'园路测量不连续 '+i);
   if(skipped.has(i)){assert.equal(a,b);segment++;continue}
   assert.ok(b>a&&Math.abs(b-a-Math.hypot(u-x,v-z))<1e-6,'路线距离不连续 '+i);
   for(let m=Math.ceil(a);m<b;m++){
     const t=(m-a)/(b-a);
     points.push({x:x+(u-x)*t,z:z+(v-z)*t,m,segment})
   }
 }
 let chapter=0;
 for(const p of points){
   while(p.m>=sections[chapter].end)chapter++;
   const prev=points[p.m-1]?.segment===p.segment?points[p.m-1]:p,next=points[p.m+1]?.segment===p.segment?points[p.m+1]:p;
   if(prev===next)continue;
   p.dx=(next.x-prev.x)/(next.m-prev.m);
   p.dz=(next.z-prev.z)/(next.m-prev.m);
   const x=Math.floor(p.x/radius),z=Math.floor(p.z/radius);
   search:for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
     for(const q of grid.get(i+','+j)||[]){
       if(p.m-q.m>radius*1.8&&p.dx*q.dx+p.dz*q.dz<-.6&&Math.hypot(p.x-q.x,p.z-q.z)<=radius){
         sections[chapter].reverse++;
         break search
       }
     }
   }
   const key=x+','+z;
   if(!grid.has(key))grid.set(key,[]);
   grid.get(key).push(p)
 }
 return sections
}
module.exports={backtracking};
if(require.main===module){
 const story=journey(),{route,events,traveled,meters}=story;
 const at=id=>events.find(e=>e.id===id).i;
 const sections=backtracking(story);
 if(story.spans){
   const filmed=story.spans.reduce((n,e)=>n+e.meters,0);
   assert(Math.abs(story.full-meters-filmed)<1e-6);
   assert(meters>=12000&&meters<=14000);
   console.log('园路实测',Math.round(story.full),'米，过渡镜头',story.spans.length,'段',Math.round(filmed),'米')
 }
 const reverse=sections.reduce((m,s)=>m+s.reverse,0);
 if(process.argv.includes('--all'))for(const s of sections)console.log(s.name,Math.round(s.meters),s.reverse);
 // 第一章的桥头马桩与第十章靠岸点是实体场景锚点。原先的折返曾把人引回前院和西岸。
 assert.deepEqual([...route[at(4)]],[718,1156]);
 assert.notDeepEqual([...route[at(6)]],[...route[at(0)]]);
 const landing=at(110)+2;
 assert.deepEqual([...route[landing]],[1317,830]);
 assert.ok(at(111)>landing&&traveled[at(111)]-traveled[landing]<12,'下船后应就近登陆');
 assert.ok(route.slice(landing,at(117)+1).every(([x])=>x>=1290),'靠岸后不应再渡回西岸');
 assert.ok(sections[0].reverse+sections[1].reverse<80,'宫门、前湖开场回跑过长');
 // 第 21 章的第二处火捻由 breakout.js 在本段前方约 65 米生成。
 // 保持这个位置在桥面上，给冲刺和落地留足距离。
 const wick=traveled[at(253)]+65;
 const edge=traveled.findIndex(d=>d>=wick);
 const [x,z]=route[edge-1],[u,v]=route[edge];
 const f=(wick-traveled[edge-1])/(traveled[edge]-traveled[edge-1]);
 assert.ok(Math.abs(x+(u-x)*f-1741)<1&&Math.abs(z+(v-z)*f-1306)<7,'西岛火线应落在引桥上');
 assert.ok(sections[20].reverse<140,'西岛不应绕回同一处渡口');
 assert.ok(reverse<meters*.10,'反向重走的路程占比过大');
 console.log('主线 '+Math.round(meters)+' 米，沿旧路反向行进约 '+reverse+' 米（'+(reverse/meters*100).toFixed(1)+'%）');
}
