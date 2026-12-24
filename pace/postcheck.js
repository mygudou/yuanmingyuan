// End-to-end inspection of the player-facing journal and tour. Only use the
// controls after winning and a read-only comparison with the campaign slot.
const key='threeGardens.rider.1860.solo',saved=localStorage.getItem(key);
const {press}=story.actions;
const tap=code=>{press(code,true);press(code,false)};
const text=node=>node.textContent+node.children.map(text).join('');
const find=(node,name)=>{
   if(node.tagName==='BUTTON'&&node.textContent===name)return node;
   for(const child of node.children){const match=find(child,name);if(match)return match}
};
assert.equal(story.mode,'won');
assert.equal(world.day.id,4);assert.equal(world.scene.userData.night,1);
assert.ok(byId('stDay').hidden);
assert.equal(JSON.parse(saved).slot.completed,true);
const helped=out.firstRide?.helped;
const savedKit=JSON.parse(saved).slot.pack;
assert.deepEqual(savedKit.firstRide,out.firstRide);
// The ending is ordered by events that actually happened. A weapon
// struck out of someone's hands adds an echo before the tooth at Fuhai.
const firstNotes=[];
if(savedKit.reached?.length)firstNotes.push(savedKit.reached.some(q=>q[2])?'一卷布':'手背');
if(savedKit.disarmed?.length){
   const broken=savedKit.fallen.some(n=>(n&~1)===savedKit.disarmed[0]);
   const row=out.epilogue.echoes[firstNotes.length];
   firstNotes.push(savedKit.firstLoose?'枪管':'掌心');
   assert.equal(row[1].includes(savedKit.firstLoose?'后来那一声':'那一枪'),broken);
   assert.equal(row[1].includes(savedKit.firstLoose?'打转':'举着两只空手'),!broken)
}
if(['2','3'].includes(savedKit.moments?.[1]))firstNotes.push('手里那圈绳');
if(savedKit.willow==='call')firstNotes.push('前湖的口哨');
else if(savedKit.willow==='near')firstNotes.push('东柳底下');
else if(helped)firstNotes.push(savedKit.north?'一声钟':'官道东边');
if(savedKit.dial?.includes('/'))firstNotes.push(savedKit.dial.endsWith('/kept')?'点卯':'御河西桥');
assert.deepEqual(out.epilogue.echoes.slice(0,firstNotes.length).map(row=>row[0]),firstNotes);
const echoes=out.epilogue.echoes.slice(firstNotes.length);
assert.equal(out.end.recall,0xffffff);
assert.deepEqual(out.epilogue.stages,['embers','register','history','ruins']);
assert.equal(out.epilogue.entries,out.end.register);
assert.equal(out.epilogue.captions.length,6);
assert.equal(out.epilogue.echoes.at(-1)[1],['','有。','有……','回万岁爷，有。'][out.end.moments[22]]);
assert.equal(echoes[0][0],out.end.tooth===1?'衣襟里':'福海');
assert.equal(echoes[1][1].includes('沉了底'),out.end.moments[19]==='2');
assert.equal(echoes[2][1].includes('没敢'),out.end.royal.hand===2);
assert.equal(out.epilogue.echoes.some(row=>row[0]==='马背上'),out.end.royal.answers[out.end.royal.firstPerson]==='2');
assert.match(byId('stSaveNote').textContent,/虚构/);
assert.equal(byId('stWalk').hidden,false);
byId('stOpen').click();
byId('stTabs').children.find(b=>b.dataset.leaf==='history').click();
const page=byId('stPage');
// On the next campaign the journal can still be open on the relics page.
find(page,'顺子记得的事').click();
const memo=text(page);
assert.equal(memo.match(/翻看原章稿/g)?.length,24);
assert.ok(memo.includes('沿前湖西岸南行，拔掉岸上的远枪。'));
assert.ok(memo.includes('昨日在殿上')&&memo.includes('未曾发生的遭逢'));
if(out.folios){
  const entries=page.children.filter(n=>n.className==='oldLeaf');
  assert.equal(entries.length,24);
  assert.deepEqual(entries.reverse().map(n=>+n.children[1].dataset.lines),out.folios);
  assert.deepEqual(entries.map(n=>n.children[1].dataset.met),out.meetings);
  for(const item of entries){
     const lines=item.children[1].children[1].children;
     assert.ok(lines.length>=3&&lines.every(n=>text(n.children[1]).length>0))
  }
  assert.match(text(entries[19]),out.end.moments[19]==='2'?/腰牌没了/:/腰牌又/);
  assert.match(text(entries[9]),out.end.tooth===1?/衣襟里/:/留在了船板/);
  assert.match(text(entries[22]),/还有路吗/)
}
find(page,'擦肩的人').click();
const met=page.children.filter(n=>n.className==='passer record');
const latest=out.events.filter(e=>e.passer?.seen&&e.passer.away).map(e=>e.passer);
const pages=new Map(met.map(n=>[Number(n.dataset.id),n.dataset.meeting]));
if(helped){
  assert.equal(pages.get(3),out.firstRide.method);pages.delete(3)
}
assert.deepEqual([...pages.keys()],Array.from(new Set(latest.map(b=>b.id))));
for(const b of latest){
  const mode=b.modes.at(-1);
  assert.equal(pages.get(b.id),({lowered:'l',fled:'s',quiet:'q',pass:'p',fear:'f'})[mode],'路遇漏记 '+b.id);
}
const book=JSON.parse(saved).slot.pack.roadBook;
if(out.meetings)for(const [i,line] of out.meetings.entries()){
   const expected=out.events.filter(e=>e.chapter===i+1&&e.passer?.seen&&e.passer.away);
   const seen=new Set(expected.map(e=>e.passer.id+pages.get(e.passer.id)));
   const first=i===0&&helped?['3'+out.firstRide.method]:[];
   assert.equal(line,[...first,...seen].join(' '));
}
assert.equal(book.replaceAll('-',''),[...pages.values()].join(''));
assert.ok(!text(page).includes('undefined'));
out.roadBook=book;
const expectedTitle=JSON.parse(saved).slot.pack.fallen.some(n=>n&1)?'倒下的人':'亡者录';
const register=find(page,expectedTitle);
assert(register,'随行簿应保留「'+expectedTitle+'」入口');
register.click();
const names=page.children.filter(n=>n.className.startsWith('record')).map(text);
assert.equal(names.length,out.end.register);
const roll=byId('roll-call-cinema').children.find(n=>n.className==='scroll');
const rows=roll.firstChild.children.filter(n=>n.tagName==='P').map(text);
assert.deepEqual(rows,names.length?names:['这一页还是空的。']);
const witness=JSON.parse(saved).slot.pack.witness;
assert.equal(witness.length,names.length);assert(witness.every(Boolean));
assert(names.every((line,i)=>line.includes('「')===(witness[i].length===3)));
out.graves=names;
assert.ok(!/击退|击杀/.test(text(page)));
find(page,'失物录').click();
const cards=page.children.filter(n=>n.className==='absence').length;
assert.ok(cards>=10&&text(page).includes('正觉寺')&&text(page).includes('淳化阁帖'));
byId('stReturn').click();
story.actions.quit();
assert.match(byId('stSaveNote').textContent,/虚构/);
byId('stWalk').click();
assert.equal(story.mode,'tour');
assert.equal(world.top.sky.material.uniforms.riderGlow.value.w,0);
// The eave light stays in the scene so that materials keep one light layout.
// In daylight it has to be out, whether hidden or at zero.
{const lamp=world.scene.getObjectByName('檐口散光');assert.ok(!lamp.visible||lamp.intensity===0,'檐口散光未熄')}
assert.equal(world.scene.getObjectByName('换章 · 飘烟').visible,false);
const state=()=>story.status(),advance=n=>{while(n-->0)story.advance(.04)};
const seen=new Set();
for(let i=1;i<=6;i++){
   assert.ok(state().visit.menu);
   tap('Digit'+i);assert.equal(state().visit.section,i-1);
   if(i===1){
     tap('KeyH');assert.equal(state().visit.bare,true);advance(80);assert.equal(state().visit.elapsed,0);
     tap('Escape');assert.equal(state().visit.bare,false);
     tap('Space');advance(55);assert.equal(state().visit.elapsed,0);tap('Space');
     tap('ArrowRight');assert.equal(state().visit.stop,1);
     tap('ArrowLeft');assert.equal(state().visit.stop,0);
     tap('KeyP');assert.ok(state().photo);tap('KeyP');assert.ok(!state().photo)
   }
   for(let n=0;n<5;n++){
     advance(350);
     const s=state();
     assert.equal(s.visit.stop,n);assert.ok(!s.foes.length&&!s.visibleMen.length&&!s.combat);
     assert.ok(world.cam.matrixWorld.elements.every(Number.isFinite));
     assert.ok(Math.abs(world.cam.position.y)<600);
     seen.add(s.visit.title);
     advance(750);
     assert.notEqual(s.visit.article,state().visit.article);
     advance(400)
   }
   assert.equal(state().visit.menu,true);
}
tap('Escape');assert.equal(story.mode,'intro');
assert.equal(seen.size,30);
assert.equal(world.day.id,0);assert.equal(world.scene.userData.night,0);assert.ok(byId('stDay').hidden);
assert.ok(byId('stRuins').hidden&&byId('stRuins').width===1);
assert.equal(localStorage.getItem(key),saved);
return {stops:seen.size,seconds:1800,cards,journal:24,register:out.end.register,slotUnchanged:true};
