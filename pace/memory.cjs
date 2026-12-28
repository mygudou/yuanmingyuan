'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=['raiders','ink','westbell','memory','encounters','gardenwalk','moments','checkpoints'].map(s=>fs.readFileSync(__dirname+'/../campaign/'+s+'.js','utf8')).join('\n');
const {west,ink,brief,mem,places,actions,visits,book,clean,valid,timeline,fiction}=
 vm.runInNewContext(src+'\n;({west:GardenWestBridge,ink:GardenInk,brief:GARDEN_BRIEFS,mem:GardenMemory,places:GARDEN_REMINDERS,actions:GARDEN_ACTIONS,visits:GARDEN_VISITS,book:GARDEN_RELICS,clean:gardenRecord,valid:validGardenRecord,timeline:GARDEN_HISTORY,fiction:GARDEN_FICTION})');
const letters='ABCDEFGHIJKLMNOPQRST',allInk=[...letters].map((l,i)=>l+i%3).join('');
const linesSeen=new Set();
assert.ok(valid({...clean(),ink:allInk}));
for(const bad of ['',null,{},1,'A','*1','A0x','A1A2','U0','A3',allInk+'Z0','B0\n',allInk+'A0'])
 assert.equal(valid({...clean(),ink:bad}),false,'手记损坏 '+bad);
const clockwork=ink.observer();
for(const key of letters)for(let mode=0;mode<=2;mode++){
 const page=ink.leaves(key+mode)[0];
 const pos={x:page.x,z:page.z,speed:.5},step=(quiet=true,book={})=>clockwork.tick(.1,pos,book,quiet,mode);
 assert.ok(page.words.length<=43);linesSeen.add(page.words);
 assert.equal(ink.nearby(pos),key);
 clockwork.reset();
 for(let i=0;i<18;i++)assert.equal(step(),undefined);
 pos.speed=.01;
 for(let i=0;i<12;i++)assert.equal(step(),undefined);
 step(false);
 for(let i=0;i<15;i++)assert.equal(step(),undefined);
 assert.deepEqual(step(),page);
 for(let i=0;i<150;i++)assert.equal(step(true,{ink:key+mode}),undefined);
 assert.ok(mem.echo({...clean(),ink:key+mode}).some(([topic,line])=>topic==='纸背'&&line.includes(page.place)))
}
assert.equal(linesSeen.size,60);
console.log('纸背 20 处、三种同行记忆，停留、中断、旧页与尾声通过');
const {events,chapters}=require('./route.cjs').journey();
const sizes=brief.map(parts=>Array.from(parts.join('')).length);
assert.equal(brief.length,24);assert.ok(brief.every(parts=>parts.length===2&&parts.every(Boolean)));
assert.ok(sizes.every(n=>n>8&&n<=60));assert.equal(places.length,24);
assert.equal(new Set(places.map(a=>a[1])).size,24);
assert.equal(new Set(places.map(a=>a[2])).size,24);
for(let i=0;i<24;i++){
 const [id,,,line,action]=places[i];
 assert.equal(events.find(e=>e.id===id)?.arc,i,'旁记位置 '+id);
 if(action)assert.equal(id,actions[i+1][0]);else assert.ok(line);
 const kit=clean();kit.recall=1<<i;assert.ok(mem.recalled(kit,i));assert.equal(mem.recalled(kit,(i+1)%24),false);
}
assert.ok(valid({...clean(),recall:0xffffff}));assert.ok(!valid({...clean(),recall:0x1000000}));
assert.equal(mem.gravestone(2,events).includes('蓝衣'),true);
assert.equal(mem.gravestone(1,events).includes('还有气'),true);
const expected=events.findIndex(e=>e.entry);
assert.ok(mem.gravestone(expected*256+128,events).startsWith(events[expected].entry.name));
// Old entries must never grow a new age, anecdote or line of dialogue.
const old=clean(),place=events.findIndex(e=>e.id===43);
delete old.witness;delete old.roadBook;delete old.smokeWait;
old.fallen=[place*256];
assert(valid(old));
assert.equal(mem.names(old,events)[0],events[place].name+'，红衣。');
const visible={...old};
mem.record(visible,{number:place*256+2,wounded:true,remembered:'stare',overheard:['stare',1]},false,false,4);
assert.equal(old.fallen.length,1);
assert.deepEqual(Array.from(visible.witness,v=>v&&Array.from(v)),[null,['stare','stare',1]]);
assert.ok(valid(visible));
assert.match(mem.names(visible,events)[1],/蓝衣。.*虎头鞋.*「这里头还塞着棉花。」倒下时还有气。$/);
for(const witness of [null,[],[null],['stare','stare'],[null,[]],[null,['__proto__']],[null,['case','滚']],[null,['tug','constructor',0]],
   [null,['scroll','scroll',3]],[null,['stare','stare',-1]],[null,['case','case',.1]]]){
  assert.equal(valid({...visible,witness}),false,JSON.stringify(witness))
}
// Add the action to what was already seen and heard. A nearby hand
// can only belong to a second soldier from that same file.
const joined={...visible},patient=place*256+2,second=patient+2;
mem.joined(joined,{number:patient},{number:second});
mem.joined(joined,{number:patient},{number:second});
assert.equal(joined.reached.length,1);assert(valid(joined));assert(!visible.reached);
assert.equal(mem.names(joined,events)[1],mem.names(visible,events)[1]+'一只红袖子伸过来，攥住了他的手。');
assert.equal(mem.names(joined,events)[0],mem.names(old,events)[0]);
const offered={...joined};
mem.joined(offered,{number:patient},{number:second},true);
assert(valid(offered));assert.equal(offered.reached.length,1);
assert.equal(joined.reached[0].length,2);
assert.equal(mem.names(offered,events)[1],mem.names(joined,events)[1]+'我扔过去的那卷布，他接住了。');
assert.equal(mem.heading(old),'亡者录');
assert.equal(mem.heading(joined),'倒下的人');
assert(mem.echo(joined).some(([name,text])=>name==='手背'&&text.includes('两只手')));
assert(mem.echo(offered).some(([name,text])=>name==='一卷布'&&text.includes('接着')));
assert(mem.echo({...offered,fallen:offered.fallen.concat(second)}).some(([name,text])=>name==='一卷布'&&text.includes('簿子')));
const read={...offered,moments:'1'.repeat(24)};
assert.equal(mem.leaf(read,events,events[place].arc).footnote,mem.names(read,events)[1]+'　这一页还有1人。');
for(const reached of [null,{},[false],[[1,0]],[[0,second]],[[1,patient]],[[1,second+1]],[[1,second+16]],
   [[2,second]],[[1,second],[1,second]],[[1,second,0]],[['1',second]],[[1,second+8]],[[1,-2]]]){
  assert(!valid({...visible,reached}),JSON.stringify(reached))
}
const one=structuredClone(visible);
mem.alone(one,{number:patient});mem.alone(one,{number:patient});
assert(valid(one));assert.equal(JSON.stringify(one.reached),'[[1,null,1]]');
assert(mem.echo(one).some(([name,text])=>name==='一卷布'&&text.includes('白线')));
assert.match(mem.names(one,events)[1],/自己按住了/);
assert.doesNotMatch(mem.names(one,events)[1],/袖子伸过来/);
assert(mem.leaf({...one,moments:read.moments},events,events[place].arc).footnote.includes('自己按住了'));
for(const reached of [[[1,null]],[[0,null,1]],[[1,null,0]],[[1,null,2]],[[1,null,1],[1,second]]]){
  assert(!valid({...one,reached}),JSON.stringify(reached))
}
const now=clean();now.moments='1'.repeat(24);
const probe=(state={},close=false)=>{
 const slot={...now};mem.record(slot,{number:place*256,wounded:false,dist:12,...state},close,false,10);
 assert(valid(slot));const line=mem.names(slot,events)[0];
 assert.equal(mem.leaf(slot,events,events[place].arc).footnote,line);
 return line
};
assert.doesNotMatch(probe({role:'looting'}),/虎头鞋|棉花|「/);
assert.match(probe({warning:.3,mate:0,volley:true}),/一道举枪/);
assert.match(probe({fired:7,reload:4.5}),/单膝跪/);
assert.match(probe({move:.9}),/跑/);
assert.match(probe({},true),/枪托/);
assert.equal(now.fallen.length+now.witness.length,0);
console.log('亡者录的所见、所闻、空白、章末互证与旧记录追加通过');
for(const [i,line] of [/靴子/,/坏钟/,/推车/].entries()){
 const kit=clean();
 kit.moments='-'.repeat(12)+(i+1)+'-'.repeat(11);
 assert(valid(kit));assert.match(mem.trace(kit,13),line)
}
const replies=new Set();
for(const tooth of [1,2])for(const hand of [1,2])for(const token of [1,2])for(const voice of [1,2,3]){
 const kit=clean();kit.tooth=tooth;kit.royal.hand=hand;
 const c=Array.from(kit.moments);
 c[9]=tooth;c[14]=hand;c[19]=token;c[22]=voice;kit.moments=c.join('');
 assert.ok(valid(kit));
 const lines=mem.echo(kit);
 assert.equal(mem.passage(chapters[19],19,kit).includes('揣了回去'),token===1);
 assert.equal(lines[0][0],tooth===1?'衣襟里':'福海');
 assert.equal(lines[1][1].includes('沉了底'),token===2);
 assert.equal(lines[2][1].includes('没敢'),hand===2);
 assert.equal(lines.at(-1)[1],['','有。','有……','回万岁爷，有。'][voice]);
 replies.add(JSON.stringify(lines))
}
assert.equal(replies.size,24);
const walked=clean();
assert.equal(mem.leaf(walked,events,0),null);
walked.moments='1'.repeat(24);walked.tooth=1;
walked.fallen=events.map((e,i)=>i*256+Number(i%2===0));
delete walked.roadBook;
assert.equal(mem.leaf(walked,events,0).met.length,0);
walked.roadBook='pqlfspqlfsp';
const pages=chapters.map((c,i)=>mem.leaf(walked,events,i));
for(const [i,page] of pages.entries()){
 for(const m of page.met){
   assert.equal(events.find(e=>e.id===m.id).arc,i);
   assert.ok(m.line&&m.entry.endsWith(m.line));
 }
 assert.equal(page.count,events.filter(e=>e.arc===i).length);
 assert.ok(page.traceText&&page.carried&&page.footnote);
 assert.ok(!/击退|杀敌|得分|评级/.test(page.footnote))
}
assert.equal(new Set(pages.map(leaf=>leaf.traceText)).size,24);
assert.match(pages[8].carried,/顺子一人登船/);
assert.match(pages[9].carried,/上岸/);
assert.match(pages[20].traceText,/掰开/);
assert.match(pages[23].carried,/枣红在门外/);
for(const item of pages)assert.doesNotMatch(item.carried,/我/);
assert.equal(pages.reduce((sum,p)=>sum+p.count,0),walked.fallen.length);
assert.equal(pages.reduce((sum,p)=>sum+p.wounded,0),walked.fallen.filter(n=>n&1).length);
assert.equal(pages.flatMap(p=>Array.from(p.relics)).join('|'),book.map(r=>r[1]).join('|'));
assert.equal(pages.flatMap(p=>Array.from(p.met,m=>m.code)).join(''),walked.roadBook);
console.log('随行簿 24 页，逐页核对 11 位行人、 211 个任务点的归属、伤者与 17 件失物');
for(const north of ['hoof','foot'])for(const method of ['hand','shot','unheard','ordinary']){
 const kit={...clean(),north};
 if(method!=='ordinary'){
   const helped=method!=='unheard';
   kit.firstRide=helped?{from:0,helped,method}:{from:0,helped};
   if(method==='shot'){kit.hits=kit.shots=1;kit.loadShort=0}
 }
 assert(valid(kit));
 assert.match(mem.bridgeBrief({id:12},kit)[1],/东夹道/);
 assert.doesNotMatch(mem.bridgeBrief({id:12},kit).join(' '),/回了两声/);
 assert.match(mem.trace(kit,1),kit.firstRide?.helped?/没去敲/:north==='hoof'?/轻/:/石板/);
 assert.doesNotMatch(mem.trace(kit,1),/回了两声/);
 for(const willow of ['near','call']){
    const linked={...kit,willow};
    assert.equal(valid(linked),!!kit.firstRide?.helped);
    if(!valid(linked))continue;
    assert(!valid({...linked,north:undefined}));
    assert.equal(mem.leaf(linked,events,1),null);
    linked.moments='11'+linked.moments.slice(2);
    const leaf=mem.leaf(linked,events,1);
    assert.equal(leaf.met[0].who,'马夫田叔');
    assert.match(leaf.met[0].line,willow==='call'?/两声/:/墨子/);
    assert.match(leaf.traceText,willow==='call'?/一高一低/:/响鼻/);
    const reply=mem.echo(linked).filter(p=>['前湖的口哨','东柳底下','一声钟','官道东边'].includes(p[0]));
    assert.equal(reply.length,1);assert.equal(reply[0][0],willow==='call'?'前湖的口哨':'东柳底下')
    for(const route of ['2','3']){
       const tie={...linked,moments:'1'+route+linked.moments.slice(2)};
       assert(valid(tie));
       const page=mem.leaf(tie,events,1);
       assert.match(page.traceText,route==='2'?/套住/:/船票/);
       assert.equal(page.met[0].who,'马夫田叔');
       assert.equal(page.met.at(-1).who,'南码头船工');
       assert.match(mem.echo(tie).flat().join(''),/手心/);
       assert(leaf.met.every(row=>row.code!=='line'));
       assert(!mem.echo(linked).flat().join('').includes('手里那圈绳'))
    }
 }
}
for(const method of ['hand','shot','west']){
 const helped=method!=='west';
 const kit={...clean(),firstRide:helped?{from:2,helped,method}:{from:0,helped}};
 if(method==='shot'){kit.hits=kit.shots=1;kit.loadShort=0}
 assert.ok(valid(kit));
 assert.equal(!!mem.groom(kit),helped);
 if(helped)assert.match(mem.trace(kit,1),/约好了/);
 kit.moments='1'+kit.moments.slice(1);
 const page=mem.leaf(kit,events,0);
 assert.equal(page.met.length,+helped);
 if(helped){
   assert.equal(page.met[0].code,method);
   assert.ok(page.met[0].entry.endsWith(page.met[0].line));
   assert.match(page.traceText,/回了两声/);
   assert.match(page.met[0].entry,method==='shot'?/手抖/:/托着/)
 }
 assert.equal(mem.echo(kit).some(r=>r[1].includes('两声短哨')),helped)
}
console.log('首章两种解困、独自西行的手记、随行簿与片尾回声通过');
assert.equal(west.page(undefined,true),null);
for(const person of ['cheng','luo']){
 const letter=west.page(person,true);
 assert(letter.mark.name.includes(person==='cheng'?'罗平':'成安'));
 assert.equal(west.page(person,false).mark,null);
 for(const how of ['word','hand','shot'])for(const kept of [true,false]){
   const dial=person+'/'+how+(kept?'/kept':'');
   const kit={...clean(),dial};
   assert(valid(kit));assert.equal(west.keeps(dial),kept);
   assert.match(west.page(dial,true).mark.name,/师徒/);
   assert.equal(west.page(dial,false).mark,null);
   const end=mem.echo(kit).map(v=>v.join('')).join(' ');
   assert.match(end,kept?/替成安拨回/:how==='word'?/传话/:/小灯/)
 }
}
console.log('御河西桥两个起点、三条路、借表与不借表的手记和尾声通过');
for(const n of [0,1,12]){const kit=clean();kit.fallen=Array(n).fill(0);replies.add(JSON.stringify(mem.echo(kit)))}
assert.equal(replies.size,27);
assert.ok(timeline.some(a=>a.join('').includes('待考')));
assert.match(fiction,/顺子.*虚构.*咸丰留园.*虚构/);
assert.equal(visits.length,6);assert.ok(visits.every(a=>a[2].length===5));
assert.equal(new Set(visits.flatMap(a=>a[2].map(p=>p[0]))).size,30);
assert.ok(book.length>=10&&book.every(item=>item.length===5&&item.every(Boolean)));
console.log('简报含标点',sizes.join('/'),'共',sizes.reduce((a,b)=>a+b),'字，最长',Math.max(...sizes),'字。物件 24 件，尾声 24 种组合，失物',book.length,'张，游园 6 段 30 景');
