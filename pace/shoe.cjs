'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=['raiders','memory','shoe','checkpoints'].map(k=>fs.readFileSync(__dirname+'/../campaign/'+k+'.js','utf8')).join('\n');
const {shoe,valid,fresh}=vm.runInNewContext(code+'\n;({shoe:GardenSole,valid:validGardenRecord,fresh:gardenRecord})');
const key=q=>[q.where,q.known,q.steps].join('-');
const states=new Set(),trips=[],queue=[null];
while(queue.length){
  const q=queue.shift();
  const add=r=>{
    assert(r&&shoe.valid(r),JSON.stringify([q,r]));
    assert(valid({...fresh(),shoe:r}));
    assert(shoe.page(r,true).words.length>9);
    const f=key(r);
    if(states.has(f))return;
    states.add(f);queue.push(r)
  };
  for(const who of ['fish','runner','father']){
    const prior=JSON.stringify(q);
    const a=shoe.order(who,q),reply=shoe.talk(who,q);
    assert.equal(!!a,!!reply);
    if(!reply)continue;
    assert.equal(JSON.stringify(q),prior);
    assert(reply.line.match(/^(毛豆|周五|顺子)\|/));
    assert(!reply.line.includes('undefined'));
    const r=reply.next;
    if(q)assert.equal(q.steps,r.steps);
    if(q?.where>=3)assert.equal(r.where,q.where);
    if(who==='runner'&&q?.where===2)assert(r.where===1&&(r.known&8));
    if(r.where===1)assert.equal(shoe.order('fish',r),'');
    if(who==='father'&&a==='报平安'&&!q.where){assert(!r.where&&(r.known&4));trips.push('报平安')}
    if(who==='father'&&a==='递鞋'){assert.equal(r.where,3);trips.push('自己送')}
    if(who==='runner'&&a==='托带'){assert.equal(r.where,2);trips.push('托带')}
    add(r)
  }
  if(q?.where===2){
     for(const s of [6,173,shoe.end-11])if(q.steps<s)add({...q,steps:s});
     add({...q,where:4,steps:shoe.end})
  }
}
assert.equal(new Set(trips).size,3);
const p=shoe.point(0),q=shoe.point(shoe.meters);
assert.equal(p.x,shoe.landing.px);assert.equal(p.z,shoe.landing.py);
assert.equal(q.x,shoe.father.px);assert.equal(q.z,shoe.father.py);
for(let j=1;j<shoe.end;j++){
 const a=shoe.point(j*.1),b=shoe.point((j-1)*.1);
 assert(Math.hypot(a.x-b.x,a.z-b.z)<=.100001);assert(a.i>=b.i);
 assert(Number.isFinite(a.dir))
}
for(const bad of [null,[0,2,4],'10',1,{where:2,steps:7,known:2,more:0},...[[-1,0,0],[0,8,0],[2,0,0],[4,6,94],[1,1,100],[3,2,0],[3,7,.5],[2,3,shoe.end],[4,11,shoe.end+1],[1,8,0],[0,4,0],[1,'5',0]].map(([where,known,steps])=>({where,known,steps}))]){
 assert(!shoe.valid(bad),JSON.stringify(bad));
 assert(!valid({...fresh(),shoe:bad}))
}
console.log('捎个平安 · '+states.size+' 种取鞋、报信、托带、途中接回与重逢状态，'+shoe.end+' 段路程连续');
