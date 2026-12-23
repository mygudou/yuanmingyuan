'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
const {GardenEscort:E,GARDEN_CONVERSATIONS:lines,gardenRecord:record,validGardenRecord:valid}=
 vm.runInNewContext(['escort','memory','checkpoints'].map(read).join('\n')+
 '\n;({GardenEscort,GARDEN_CONVERSATIONS,gardenRecord,validGardenRecord})');
const base=record().royal,unit=patch=>E.create({...base,...patch});
for(const patch of [{hand:3},{mounts:-1},{strength:NaN},{trust:1.01},{answers:'---'},{firstPerson:12},{guarded:24},{wrong:true}]){
 assert(!valid({...record(),royal:{...base,...patch}}))
}
const armed=unit(),peaceful=unit();armed.meet(20);peaceful.meet(0);
assert(armed.snapshot().trust<peaceful.snapshot().trust&&armed.fear>peaceful.fear);
const leader=unit(),snap=leader.snapshot();
assert(!leader.seat(3.59,true));
const supported=leader.mountProgress;
assert(!leader.seat(2.5,false));
assert.equal(leader.mountProgress,supported);
assert(!leader.seat(0,false));
assert.equal(leader.mountProgress,0);
assert(leader.seat(3.6,true));leader.hand(true);leader.hand(false);leader.mounted();
assert.equal(leader.snapshot().hand,1);assert.equal(snap.hand,0);
assert(E.kneelTime(1)<3.6&&E.kneelTime(100)>=1.9);
assert(!leader.seat(3.25,true));assert(leader.seat(.02,true));
assert(E.reload(100,1)===6&&E.reload(46,.5)>E.reload(90,.9));
for(const side of [-1,1]){
 const match=E.cover({side,angle:side*2.65,hold:true});
 assert(match.turned&&match.rear&&match.protected);
 assert(!E.cover({side,angle:-side*2.65,hold:true}).protected);
 assert(!E.cover({side,angle:side*.3,hold:false}).rear);
 assert(E.cover({side,angle:-side*2.65,hold:false,shield:true}).protected)
}
const standing={yaw:0,chapter:16,speed:0,ride:false,hold:false,side:0,buck:0};
const advance=(u,patch,n=1)=>{
 const log={};for(let j=0;j<n;j++)Object.assign(log,u.tick(.04,{...standing,...patch}));return log
};
assert(!advance(leader,{support:true}).released);
assert(advance(leader,{}).released);assert(!advance(leader,{}).released);
const short=unit(),slow=unit();
advance(short,{ride:true,hold:true,speed:7.5},23);
assert.equal(short.pace(7.5),7.5);
advance(slow,{ride:true,hold:true,speed:7.5},75);
assert(slow.strain===1&&slow.pace(7.5)<3.4&&slow.pace(4.37)>3.1);
advance(slow,{ride:true,hold:false,speed:4},2);
assert(slow.pace(7.5)<3.55);
advance(slow,{ride:true,hold:true,speed:0},30);
assert.equal(slow.pace(7.5),7.5);
const fall=unit(),guard=unit();
assert(advance(fall,{ride:true,jump:true},10).sliding);
assert(!advance(fall,{ride:true},29).slip);
assert(advance(fall,{ride:true},19).slip);fall.fell();
for(const [difficulty,ticks] of [[0,77],[1,60],[2,33]]){
  for(const hold of [true,false]){
    const jolt=unit();
    assert(advance(jolt,{ride:true,buck:.93,difficulty},9).sliding);
    assert(!advance(jolt,{ride:true,difficulty},ticks).slip);
    const end=advance(jolt,{ride:true,difficulty,hold},22);
    if(hold)assert(end.caught&&!end.slip);
    else assert(end.slip&&!end.caught)
  }
}
for(const rescue of [{hold:true},{shield:true}]){
 const save=unit();
 assert(advance(save,{ride:true,buck:.88},12).sliding);
 assert(save.sliding);
 assert(advance(save,{ride:true,...rescue}).caught);
 assert(!save.sliding&&!advance(save,{ride:true},50).slip);
 assert.equal(save.snapshot().slips,0)
}
assert.equal(fall.snapshot().slips,1);
assert(!advance(guard,{ride:true,hold:true,buck:.9,jump:true},60).slip);
assert(guard.snapshot().trust>fall.snapshot().trust);
assert(!advance(guard,{danger:true,fire:true,ride:true,hold:true},160).slip);
assert(guard.fear>.7);assert(guard.pose().clasp>.8);
guard.pull();assert(guard.turn);guard.quiet();assert(!guard.turn);
const tired=unit({strength:.02});
assert(advance(tired,{ride:true,speed:7}).faint);assert(tired.tired&&tired.faint);
assert(!tired.rest(4,true,true,0,16));assert(!tired.rest(2.99,true,true,1,16));
assert(!tired.rest(.03,false,true,1,16));assert.equal(tired.care,0);
assert.equal(tired.rest(3,true,true,1,16),'bind');assert(!tired.faint);
assert.equal(tired.rest(2.45,true,false,0,16),'water');
const declines=tired.snapshot().trust;tired.loss();assert(tired.snapshot().trust<declines);
assert.equal(lines.length,9);assert(lines.every(ch=>ch.length>=2&&ch.length<=4));
for(const chapter of lines)for(const [,a,b] of chapter)assert.doesNotMatch(a+b,/我/);
for(const i of [14,15,16,17]){
 const late=unit({trust:.64,answers:'0'.repeat(i)+'-'.repeat(18-i)});
 const q=late.talk(50,15+(i>>1),true,0);
 assert.match(q.text,/^(顺子|你还在吗)？$/);
 assert.equal(q.a,'奴才在。');assert.equal(q.b,'我在。');
 assert.equal(late.answer(2),'我在。');assert.equal(late.snapshot().firstPerson,i);
 const next=unit(late.snapshot()).talk(50,15+((i+1)>>1),true,0);
 if(next)assert.notEqual(next.b,'我在。')
}
const held=unit({trust:.9,hand:1}).talk(20,15,true,0);
assert.match(held.text,/手/);assert.match(held.b,/手/);
const friend=unit({trust:.97,hand:1}),unfamiliar=unit({trust:0,hand:2}),silent=unit();
let first=0,spoken=0;
for(let chapter=15;chapter<=23;chapter++){
 for(let i=0;i<2;i++){
  for(const u of [friend,unfamiliar,silent]){
   assert(!u.talk(100,chapter,false,0));
   const q=u.talk(20,chapter,true,7);
   assert(q.text&&q.a&&q.b);assert(!u.talk(45,chapter,false,0));assert(u.question);
   if(q.b==='我在。'){first++;assert(chapter>=22&&u===friend)}
   if(u===friend){assert.equal(u.answer(2),q.b);spoken++}
   else assert(u.talk(8,chapter,true,0).silent)
  }
 }
 assert(!friend.talk(60,chapter,true,0));
}
assert.equal(first,1);assert.equal(spoken,18);
assert.equal(silent.snapshot().answers,'0'.repeat(18));
assert.equal(friend.snapshot().answers,'2'.repeat(18));
assert(valid({...record(),royal:friend.snapshot()}));
console.log('护驾状态、短接与久护收缰、跪稳停步和取消、搀扶松手、挡枪方向、滑落与昏厥、喂水包扎、18 段回答和沉默、末四处自称的问答与恢复通过');

// The rider has both sides of a bridge, one wall, or only a shoulder-
// width path. The companion is never the rider's navigation target.
let places=0;
for(const dir of [0,.1,.64,1.12,Math.PI/2,Math.PI,4.78,6.26])for(const arm of [-1,1]){
 const p={x:0,y:1,z:0,dir},along=Math.sin(dir),across=Math.cos(dir);
 const h={x:arm*across*1.24,z:arm*along*1.24,dir};
 const lateral=(x,z)=>x*across+z*along;
 const nav={line:(_,__,x,z)=>Math.abs(lateral(x,z))<.76};
 for(const walls of [false,true])for(const aim of [false,true]){
   const roads={free:(x,z)=>!walls||Math.abs(lateral(x,z))<.27};
   const q=E.beside(p,arm,h,nav,roads,aim);
   assert.ok(roads.free(q.x,q.z)&&Math.hypot(q.x,q.z)<.72);
   assert.ok(q.x*along-q.z*across<-.07);
   if(!walls)assert.equal(q.arm,-arm);
   else assert.ok(Math.abs(lateral(q.x,q.z))<.01);
   places++
 }
}
console.log('墙角、窄桥、搀扶换侧与避让马身',places,'种站位通过');

// The optional voice uses an installed speaker and must not speak over
// the original recorded scenes or cancel a later line from Shunzi.
{
 const spoken=[],reader={speaking:false,pending:false,cancels:0,
   getVoices:()=>[{name:'remote',lang:'zh-CN',localService:false},
     {name:'Grandpa',lang:'cmn',localService:true},{name:'Tingting',lang:'zh-CN',localService:true}],
   speak(u){spoken.push(u);this.speaking=true},
   cancel(){this.speaking=false;this.cancels++}};
 class SpeechSynthesisUtterance{constructor(text){this.text=text}}
 const factory=vm.runInNewContext(read('options')+'\nmakePreferences',{window:{speechSynthesis:reader,SpeechSynthesisUtterance},
   document:{hidden:false},localStorage:{getItem:()=>null},SpeechSynthesisUtterance});
 const p=factory('demo');
 p.ask('马听得懂你的话？');assert.equal(spoken.length,0);
 p.values.narration=1;p.read('咸丰|顺子！');assert.equal(spoken.length,0);
 p.ask('马听得懂你的话？');assert.equal(spoken[0].voice.name,'Grandpa');
 assert.equal(spoken[0].text,'马听得懂你的话？');
 p.quietQuestion();assert.equal(reader.cancels,1);
 p.ask('怎么了？');p.read('顺子|奴才在。');assert.equal(reader.cancels,2);
 p.quietQuestion();assert.equal(reader.cancels,2);assert.equal(spoken.at(-1).voice.name,'Tingting');
 p.stop();reader.getVoices=()=>[{name:'remote',localService:false,lang:'zh-CN'}];
 p.ask('马呢？');assert.equal(spoken.length,3);
 console.log('问话朗读分路、默认关闭、原声保留、收声与仅本机语音通过')
}
