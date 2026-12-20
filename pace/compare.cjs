// Compare controller inputs. The prior pilot held E at each ready site.
// New runs also have automatic listening and looking, so use the input log.
'use strict';
const assert=require('node:assert/strict'),{steps}=require('./route.cjs').summarize();
const runs=[require('./tactical.json'),require('./stride.json'),require('./passage.json')];
const label=['突围战役','分章玩法','尝试沿途机会'];
const rows=[];
for(const [i,r] of runs.entries()){
  assert(r.end.pass&&r.end.mode==='won');
  assert.equal(r.resumes.length,66);
  assert.deepEqual(r.events.map(t=>[t.index,t.leg]),steps.map(t=>[t.seq,t.leg]));
  for(const [lo,hi] of [[1,24],[4,15],[16,24]]){
     const events=r.events.filter(e=>e.chapter>=lo&&e.chapter<=hi);
     const travel=e=>(e.walking||0)+(e.riding||0);
     const add=f=>events.reduce((n,t)=>n+f(t),0);
     rows.push({版本:label[i],章节:lo+'–'+hi,移动秒数:Math.round(add(travel)),移动超一分钟的路段:events.filter(e=>travel(e)>60).length,
       交互键地点:events.filter(e=>i?e.use:e.interact).length,长按地点:events.filter(e=>i?e.use&&['cut','mount','work'].includes(e.action):e.interact).length,
       到达后停留秒数:Math.round(add(e=>e.arrival||0))});
  }
  const lane=r.events[steps.findIndex(e=>e.id===154)];
  console.log(label[i],'湖西夹道移动秒数',Math.round((lane.walking||0)+(lane.riding||0)),'后续变化',r.events.filter(t=>t.benefit).map(t=>t.location).join('、'));
}
assert.equal(runs[1].hash,runs[2].hash);
console.table(rows);
