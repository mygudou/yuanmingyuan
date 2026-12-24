'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
  const {story}=engine;
  const {play,press,tap,walk,reset,state,step,pad,look}=require('./roam.cjs').pilot(engine,api);
  const {events}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
  async function visit(id,pack){
    reset();story.actions.quit();
    const index=events.findIndex(e=>e.id===id),{arc}=events[index];
    const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
    if(pack)slot.pack=pack;
    const data={game:'圆明三园·最后一骑',version:pack?6:4,chapter:arc+1,best:arc,slot};
    assert.ok(await picker.select(data));picker.op('ApplySave');
    story.actions.continue();story.actions.next();
    let s=play(64,s=>s.mode==='play'&&!s.transit);assert.equal(s.id,id);
    return s
  }

  const {scene,cam}=engine;
  const read=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo'))?.slot;
  async function fromDyke(){
    await visit(80);play(1.2);
    const {x,z}=state().p;
    walk(q=>Math.hypot(q.p.x-x,q.p.z-z)>5,30);
    const root=scene.getObjectByName('路旁 · 80');
    assert(root?.visible&&root.parent.visible,'苏堤春晓的木障');
    const [wall,barrel,flash,,shutter]=root.children;
    assert(wall&&barrel&&shutter);
    const pin=()=>flash.getWorldPosition(cam.position.clone());
    function line(){
      const q=state(),focus=pin(),r=focus.distanceTo(cam.position),v=focus.project(cam);
      const h=cam.projectionMatrix.elements[0],k=cam.projectionMatrix.elements[5],a=Math.atan(v.x/h),b=Math.atan(.1/k)-Math.atan(v.y/k);
      return {a,b,d:Math.hypot(v.x/h,(v.y-.1)/k)*r,q,r}
    }
    const aim=()=>{
      const {a,b,q}=line();
      const swing=(1-q.ads*.63)*(q.aimed?.72:1),limit=x=>Math.min(139,Math.max(-139,x));
      look(limit(a/(.00255*swing)),limit(b/(.00226*swing)));step()
    };
    assert(barrel.visible&&!shutter.visible);

    if(state().ride){tap('KeyX');play(2.7)}
    press('Aim',true);play(.5);
    for(let i=0;i<42&&line().d>.058;i++)aim();
    assert(line().d<.077);
    tap('Fire');step();press('Aim',false);play(.78);
    if(!state().ride)tap('KeyC');
    walk(q=>q.moment||!q.route.length||q.ready,70);
    let p=play(1.44);
    assert(p.moment?.shutter);tap('KeyE');play(.7);
    press('KeyW',true);p=play(12,q=>!q.moment);press('KeyW',false);
    assert.equal(p.kit.moments[6],'3');
    play(6.42);
    const pack=read().pack;assert.equal(pack.moments[6],'3');
    return pack
  }
  async function toBoat(saved,method){
    const withShard=method==='wave';
    await visit(110,saved.pack);play(.82);
    walk(q=>q.moment||!q.route.length||q.ready,85);
    if(state().ready)press('KeyE',true);
    const at=play(9,q=>q.moment);
    press('KeyE',false);
    console.log('到船边',method,at.moment?.kind,at.ready,at.id,at.p.x,at.p.z,at.combat);
    assert.equal(at.moment?.kind,'reeds');assert.equal(at.moment.shard,withShard);
    assert(Math.abs(at.moment.light)<=1&&Number.isFinite(at.moment.facing));
    play(.72);
    tap('KeyF');step();assert(state().moment.cast);
    play(3.72,q=>q.moment.search>.96);
    assert(state().moment.search>.96&&state().moment.cast.heard);
    assert(Math.abs(state().moment.light)>.96&&Math.abs(state().moment.facing)<.055);
    press('KeyW',true);play(9.72,q=>q.moment.phase==='knot');press('KeyW',false);
    const tied=state().moment;
    assert(tied.phase==='knot'&&!tied.failures);
    step();press('KeyA',true);play(2.7,q=>q.moment?.done);press('KeyA',false);
    const choice=withShard?'3':'2';
    assert.equal(state().kit.moments[8],choice);
    assert.equal(state().kit.moments[7],saved.pack.moments[7]);
    assert.equal(state().shotCount,saved.pack.shots);
    console.log('解缆',method,choice,state().p.hp,state().shotCount)
  }
  const earned=await fromDyke();

  for(const method of ['wave','shoot','both','late','ignore','alone']){
    const alone=method==='alone';
    const aimAtPot=method==='shoot'||method==='both';
    await visit(92,alone?null:earned);play(.76);
    const q=state(),base=scene.getObjectByName('桥头 · 副捻');
    assert.equal(q.id,92);assert.equal(q.shotCount,alone?0:1);
    assert.equal(!!q.waysideVisit?.helper,!alone);
    assert(base.visible&&base.parent.visible);
    const man=base.getObjectByName('传事人 · 过堤的旧相识');
    assert.equal(man.visible,!alone);
    const jar=base.children[1],front=base.localToWorld(cam.position.clone().set(0,1.391,0));
    assert(jar.visible);
    const distance=s=>Math.hypot(s.p.x-front.x,s.p.z-front.z);
    if(aimAtPot){tap('KeyR');const loaded=play(6.7,a=>a.ammo&&!a.reload);assert.equal(loaded.ammo,1)}
    walk(s=>distance(s)<19.2,35);
    if(method==='ignore'||alone){
       play(10.21);
       if(!alone)assert(state().waysideVisit.done&&!state().waysideVisit.available);
       assert(!state().trial&&jar.visible);tap('KeyU');play(.31);
       assert.equal(state().shotCount,+!alone);
       console.log('继续走',method,!!state().waysideVisit?.called);
       if(alone)continue
    }else{
       if(method!=='shoot'){
          if(method==='late')play(8.5,s=>s.waysideVisit.left<.42);
          const near=state().waysideVisit;assert(near.available);
          assert.equal(near.draw,0);
          tap('KeyU');step();
          assert(state().waysideVisit.called&&!state().waysideVisit.available,'回应手势');
       }
       if(aimAtPot){
          press('Aim',true);play(.32);
          function sight(){
             const v=front.clone().project(cam);
             const h=cam.projectionMatrix.elements[0],k=cam.projectionMatrix.elements[5];
             return {a:Math.atan(v.x/h),b:Math.atan(.1/k)-Math.atan(v.y/k)}
          }
          for(let i=0;i<18;i++){
             const {a,b}=sight();if(Math.hypot(a,b)<.0021)break;
             const q=state(),swing=(1-q.ads*.63)*(q.aimed?.72:1),limit=x=>Math.min(139,Math.max(-139,x));
             look(limit(a/(.00255*swing)),limit(b/(.00226*swing)));step()
          }
          assert(state().target);tap('Fire');step();press('Aim',false)
       }
       let a=play(3.74,s=>s.trial);
       assert(a.trial&&!jar.visible);const r=a.waysideVisit;
       assert(r.done&&!r.available);
       assert.equal(r.swing>=1,!aimAtPot);
       assert.equal(a.shotCount,aimAtPot?2:1);
       assert.equal(a.shotHits,a.shotCount);
       assert.equal(a.kills,0);assert.equal(a.p.hp,100);
       play(3.84);a=state();
       assert.equal(a.shotCount,aimAtPot?2:1);assert.equal(a.waysideVisit.draw,0);
       assert(!jar.visible);
       console.log(method,a.shotCount,a.shotHits,r.left,r.swing,Math.hypot(r.mx-front.x,r.mz-front.z));
       if(['late','both'].includes(method))continue
    }
    if(!state().ride&&!state().crouch)tap('KeyC');
    play(.41);assert(state().crouch);
    walk(q=>q.moment||!q.route.length||q.ready,70);
    console.log('桥脚',method,state().p.hp,state().crouch,state().combat,state().ready,state().action);
    if(state().combat){tap('KeyG');play(1.48,q=>q.moment)}
    if(state().ready)press('KeyE',true);
    let now=play(7.54,q=>q.moment);
    press('KeyE',false);
    console.log('到桥头',method,now.moment?.kind,now.ready,now.id,now.p.x,now.p.z,now.route.length);
    assert.equal(now.moment?.kind,'knock');
    const keys=['KeyE','KeyF','KeyD'];
    for(let i=0;i<410&&state().moment;i++){
       const m=state().moment,down=m.phase==='cut'?['KeyE']:m.direction<.53?['KeyF','KeyD']:['KeyF'];
       for(const k of keys)press(k,down.includes(k));
       step()
    }
    for(const k of keys)press(k,false);
    const expect=method==='wave'?'3':method==='shoot'?'2':'1';
    assert.equal(state().kit.moments[7],expect);
    play(6.54);
    const saved=read();
    assert.equal(saved.pack.moments[7],expect);assert.equal(saved.pack.moments[6],'3');
    assert.equal(saved.pack.shots,method==='shoot'?2:1);
    reset();story.actions.quit();story.actions.continue();
    if(state().mode==='brief')story.actions.next();
    const again=play(64,q=>q.mode==='play'&&!q.transit);
    assert.equal(again.kit.moments[7],expect);
    console.log('过桥重开',method,again.id,expect,again.p.hp,again.shotCount);
    if(method==='wave'||method==='ignore')await toBoat(saved,method)
  }
  console.log(pad?'触屏':'键鼠','手势、蓝缸、抢先开枪、迟到的口信、保留原路、读回第七章同伴和第八章桥下的选择通过')
}
