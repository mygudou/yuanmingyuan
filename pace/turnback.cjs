'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
  const {story}=engine;
  const {play,press,tap,walk,reset,state,select,step,dt,pad,look}=require('./roam.cjs').pilot(engine,api);
  const {events}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
  async function visit(id){
    reset();story.actions.quit();
    const index=events.findIndex(e=>e.id===id),{arc}=events[index];
    const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
    const data={game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot};
    assert.ok(await picker.select(data));picker.op('ApplySave');
    story.actions.continue();story.actions.next();
    let s=play(28,s=>s.mode==='play');assert.equal(s.id,id);
    return s
  }

  const n=v=>+v.toFixed(3);
  for(const method of ['low','stand','stop','move']){
    const id=69;
    await visit(id);
    const q=play(11,s=>s.plunder?.working&&!s.transit),w=q.plunder;
    assert.equal(w.kind,'bell');
    const who=()=>story.encounter().soldiers.find(e=>e.id%16===w.idx*2);
    const a=who();assert(a);
    if(q.ride){tap('KeyX');play(2.78)}
    if(!state().ride)tap('KeyC');
    play(.5);
    select(a.x,a.z,q.task);
    walk(p=>!p.chart||who().dist<9.85||p.combat,65);
    console.log('靠近',method,n(who().dist),state().p.hp,state().combat,state().crouch,who().seen,state().plunder.kind);
    const idle=play(8.4,q=>q.plunder?.looking<-1.22);
    if(method!=='low')tap('KeyC');
    let t0=idle.elapsed,count=0,seen=0,stopped=0,max=0,bare=0;
    for(let f=0;f*dt<2.13;f++){
       const last=state();
       const go=(method==='stop'&&!stopped||method==='move'||method==='low')&&last.elapsed-t0<.78;
       if(pad)pad.steer(0,go?-1:0);else press('KeyW',go);
       const s=step(),e=who(),g=s.plunder?.looking||0;
       const a=Math.atan2(s.p.x-e.x,s.p.z-e.z)-e.dir-g;
       if(Math.abs(g)>max)max=Math.abs(g);
       if(Math.abs(a)<.52)bare++;
       if(g)count++;
       if(e.activity==='瞥见动静'){seen++;if(method==='stop')stopped++}
       if(e.aiming||e.shot)break
    }
    reset();assert.equal(state().p.hp,100);
    assert.equal(state().combat,method==='move');
    assert.equal(state().plunder.working,method!=='move');
    assert(!state().kills&&!state().shotCount&&count>0&&bare>0&&max>=2);
    if(method==='stop'||method==='move')assert(seen>0);
    else assert.equal(seen,0);
    console.log('离开',method,n(max),count,bare,seen,state().combat,state().p.hp,n(who().dist),state().plunder?.working);
  }
  // Deliberately walk close enough to draw him away from his bell.
  await visit(69);
  const at=play(15,s=>s.plunder?.working&&!s.transit);
  const bellman=()=>story.encounter().soldiers.find(e=>e.id%16===at.plunder.idx*2);
  if(at.ride){tap('KeyX');play(2.78)}
  if(!state().ride)tap('KeyC');
  play(.5);const home=bellman();select(home.x,home.z,at.task);
  walk(p=>!p.chart||bellman().dist<3.12||p.combat,65);
  const before=state().plunder.hits;
  let turns=0,away=0,back=0,done=false;
  for(let t=0;t<17;t+=dt){
     const q=step(),a=bellman();
     const d=Math.hypot(a.x-home.x,a.z-home.z);
     if(a.activity==='返回原处')back++;
     away=Math.max(away,d);
     if(q.plunder.working&&q.plunder.hits>before&&Math.abs(q.plunder.looking)>1.9){
        assert(d<=.215);turns++
     }
     assert(!q.shotCount&&!q.kills&&!q.combat&&q.p.hp===100);
     if(turns>=3){done=true;break}
  }
  assert(done);if(away>.23)assert(back);
  console.log('查完动静再敲钟',pad?'触屏':'键鼠',n(away),back,turns);
}
