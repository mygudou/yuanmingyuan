'use strict';
// Compare two controller recordings at different quality levels. Keep
// gameplay observations (including injuries) independent of the renderer.
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>JSON.parse(fs.readFileSync(name,'utf8'));
const args=process.argv.slice(2);
assert.equal(args.length,2,'node pace/quality.cjs auto.json low.json');
const [left,right]=args.map(read);
assert.ok(!left.settings.low&&right.settings.low);
assert.equal(left.hash,right.hash);
assert.ok(left.events.some(e=>e.haze));
assert.ok(!right.events.some(e=>e.haze));
for(const r of [left,right]){
 assert.equal(r.end.mode,'won');assert.equal(r.events.length,244);
 if(r.profile){
   const {all,logicMs,memoryMiB:{peak}}=r.profile;
   assert.equal(all.samples,Object.values(logicMs).reduce((n,t)=>n+t.samples,0));
   assert.ok(all.samples>=r.end.ticks&&peak.rss>0&&peak.heapUsed>0);
   assert.ok(all.median<=all.p95&&all.p95<=all.p99&&all.p99<=all.max);
   console.log(r.settings.low?'低配':'自动',all.samples,'次逻辑更新，中位 / P95 / P99',
     all.median,all.p95,all.p99,'毫秒，进程 / 堆峰值',peak.rss,peak.heapUsed,'MiB')
 }
 delete r.profile;delete r.settings.low;delete r.end.wall;
 for(const c of r.chapters)delete c.wall;
 for(const e of r.events)delete e.haze
}
for(const key of new Set([...Object.keys(left),...Object.keys(right)])){
 assert.deepEqual(left[key],right[key],key)
}
console.log('画面精度未改变 24 章、244 段输入的结果，伤势、手记、存档与片尾相同');
