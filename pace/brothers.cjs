'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api,memories)=>{
  const {story}=engine;
  const {play,press,tap,walk,reset,state,step,pad,look}=require('./roam.cjs').pilot(engine,api);
  const {events,route}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
  async function visit(id,pack,bad=false){
    reset();story.actions.quit();
    const index=events.findIndex(e=>e.id===id),{arc}=events[index];
    const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
    if(pack)slot.pack=pack;
    const data={game:'圆明三园·最后一骑',version:pack?6:4,chapter:arc+1,best:arc,slot};
    if(bad){assert.equal(await picker.select(data),false);return}
    assert.ok(await picker.select(data));picker.op('ApplySave');
    story.actions.continue();story.actions.next();
    let s=play(64,s=>s.mode==='play'&&!s.transit);assert.equal(s.id,id);
    return s
  }

  const {scene,cam}=engine;
  const read=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo'))?.slot;

  const [first,hush,third]=memories;
  const tag=pad?'触屏':'键鼠';
  const fail=(s=state())=>JSON.stringify([s.id,s.mode,s.p,s.speaker?.action,s.speaker?.fear,s.combat,s.showSign,s.waveBack,s.watch]);
  assert.equal(first.ninth,'hand');
  assert.equal(hush.ninth,'word');
  assert.equal(third.ninth,'road');
  // Preview a damaged branch and an impossible timestamp at the file
  // picker. Neither preview should alter the player's actual record.
  for(const value of [false,'hand',null,true])
     await visit(134,{...first,ninthSign:value},true);
  const {ninth,ninthWalk, ...without}=first;
  if(ninthWalk)await visit(135,{...without,ninthWalk},true);
  await visit(135,{...without,ninthSign:true},true);
  await visit(132);
  assert.equal(state().speaker?.name,'散兵');
  assert(!state().showSign);
  for(const pack of [first,hush]){
    const at=await visit(132,pack);
    assert.equal(at.speaker.name,'杨九');
    walk(q=>q.ready,80);
    press('KeyE',true);play(2,q=>q.arrived);press('KeyE',false);
    assert(state().arrived,fail());
    let loose=0,up=false,span=0;
    for(let i=0;i<118&&state().id===132;i++){
       const q=step().speaker;
       if(!q)break;
       if(q.palm>.68&&q.spread>.83&&!up){loose++;up=true}
       if(q.spread<.23)up=false;
       if(q.palm>.5)span++
    }
    console.log(tag,'杨九',at.kit.ninth,loose,span);
    assert.equal(loose,2);
    assert(span>12);assert.equal(state().id,133);
    assert.equal(read().pack.ninth,pack.ninth)
  }
  const dt=Number(process.env.DT||.04);
  // Read the final joint positions from the skinned actor after the pose.
  // Walking straight past the gesture is covered by the second play.
  function watchRoad(){
    const body=scene.getObjectByName('行迹 · 老兵')?.children.find(o=>o.userData.storyFoot);
    assert(body);
    const joints=[],foot=body.userData.storyFoot;
    let frame=null,observed=0,aligned=0,height=0,drift=0,angle=0,sole=0,bearing=0;
    body.userData.storyFoot=(side,leg,pole)=>{
       foot(side,leg,pole);joints[+(side>0)]=leg
    };
    try{
      const path=route[events.find(e=>e.id===134).i+1];
      const place=v=>body.localToWorld(v.clone());
      for(let t=0;t<2.44;t+=dt){
        const q=step(),g=q.speaker,w=g.way;
        assert(w&&q.returned&&q.id===134&&q.cleared);
        assert.equal(q.shotCount,0);assert.equal(q.kills,0);
        assert(g.velocity<.015&&Math.abs(g.dir-w.dir)<1e-6);
        const [left,right]=joints;
        if(!left||!right)continue;
        const feet=joints.map(o=>[place(o.foot),o.yaw+body.rotation.y,o.plant]);
        height=Math.max(height,...joints.map(o=>o.lift||0));
        observed++;
        if(frame)for(let j=0;j<2;j++){
          const [a,yaw]=feet[j],[b,prev]=frame[j];
          if(feet[j][2]&&frame[j][2]){
             bearing++;
             drift=Math.max(drift,Math.hypot(a.x-b.x,a.z-b.z));
             sole=Math.max(sole,Math.abs(yaw-prev))
          }
        }
        frame=feet;
        if(w.reach>.999){
           const limb=w.side<0?left:right;
           const dir=place(limb.wrist).sub(place(limb.shoulder));
           const heading=Math.atan2(path[0]-g.x,path[1]-g.z);
           const offset=Math.atan2(dir.x,dir.z)-heading;
           angle=Math.max(angle,Math.abs(Math.atan2(Math.sin(offset),Math.cos(offset))));
           assert(Math.abs(dir.y)<.18&&Math.hypot(dir.x,dir.z)>.39);
           aligned++
        }
      }
    }finally{body.userData.storyFoot=foot}
    console.log(tag,'西岸鞋底与手肘',observed,aligned,drift,sole,angle,height,bearing);
    assert(observed>20&&bearing>10&&aligned>6&&angle<.087&&drift<.021&&sole<.043)
  }
  async function bank(pack){
    await visit(134,pack);
    tap('KeyC');play(.46);assert(state().crouch,fail());
    walk(q=>q.showSign||q.ready||q.watch?.reach||q.p.hp<100,90,()=>false);
    play(.22);
    assert.equal(state().p.hp,100,fail());
    if(pack){
       // Stop at the first appearance of the sign. Reading the message
       // for an extra second must not let an idle patrol walk it away.
       const m=state().speaker;
       for(let i=0;i<1.31;i+=dt){
          const s=step();assert(s.showSign,fail());
          assert(Math.hypot(s.speaker.x-m.x,s.speaker.z-m.z)<.14,fail())
       }
    }
  }
  await bank();
  assert(!state().showSign&&!state().waveBack);
  for(const [i,pack] of [first,hush].entries()){
     await bank(pack);
     const s=state();
     assert(s.showSign&&!s.returned,fail());
     const shots=s.shotCount;
     tap('KeyU');play(.29);assert(state().waveBack>.24,fail());
     if(i===0){
       press('Aim',true);step();assert.equal(state().waveBack,null,fail());
       press('Aim',false)
     }else{
       for(let j=0;j<9;j++){look(128,0);step()}
       assert.equal(state().waveBack,null,fail());
     }
     play(.56);
     assert(!state().returned&&!state().kit.ninthSign&&state().shotCount===shots,fail());
     await bank(pack);assert(state().showSign,fail());
     tap('KeyU');let up=false,loose=0,age=0;
     for(let t=0;t<3&&!state().returned;t+=dt){
        const q=step(),w=q.speaker;
        if(w.palm>.7&&w.spread>.78&&!up){loose++;up=true}
        if(w.spread<.27)up=false;
        age=Math.max(age,q.waveBack||0);
        assert.equal(q.shotCount,0);assert.equal(q.kills,0);
     }
     console.log(tag,'西岸',pack.ninth,loose,age,fail());
     assert.equal(loose,2);
     assert(state().returned&&state().cleared&&age>1.74&&age<2.81,fail());
     assert.equal(state().p.hp,100);assert(!state().kit.ninthSign);
     if(!i)watchRoad();
     walk(q=>q.ready,38,()=>false);
     press('KeyE',true);play(2.11,q=>q.arrived);press('KeyE',false);play(4,q=>q.id!==134);
     assert.equal(state().id,135,fail());assert.equal(read().pack.ninthSign,true);
     const kept=read().pack;
     await visit(135,kept);
     assert(state().kit.ninthSign);assert.equal(state().kit.ninth,pack.ninth);
     tap('Escape');assert.equal(story.mode,'pause');
     // Read the actual history sheet after importing the new save.
    const find=id=>api.document.getElementById(id);
    find('stTabs').children.find(b=>b.dataset.leaf==='history').click();
    const rows=find('stPage').children.filter(el=>el.className==='paper-note');
    const content=el=>[el.textContent,...el.children.map(content)].join(' ');
    const words=rows.map(content).join(' ');
    assert.match(words,/杨家兄弟/);
    assert.match(words,/宫门前/);
    assert.match(words,/他没出声/);
     story.actions.resume()
  }
  console.log('PASS',tag,'山房再见杨九、西岸手势与旧版普通散兵，核对回手、转身、举枪与新旧存档')
};
