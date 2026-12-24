'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
  const {story}=engine;
  const {play,press,tap,walk,reset,state,step,pad,look}=require('./roam.cjs').pilot(engine,api);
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

  const {scene,cam}=engine;
  const read=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo'))?.slot;
  for(const dist of [0,5,14,20]){
    await visit(80);play(1.2);
    const {x,z}=state().p;
    if(dist)walk(q=>Math.hypot(q.p.x-x,q.p.z-z)>dist,30);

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
    const hint=api.document.getElementById('stPrompt').textContent;
    assert.match(hint,dist?/枪管露在外面/:/枪路被挡/);
    assert.equal(state().target,!!dist);
    tap('Fire');step();
    press('Aim',false);play(.78);
    const shot=state();
    assert.equal(shot.shotCount,1);assert.equal(shot.kills,0);
    assert.equal(shot.shotHits,+!!dist);assert.equal(shutter.visible,!!dist);
    if(dist===5||dist===14){
      if(!state().ride)tap('KeyC');
      walk(q=>q.moment||!q.route.length||q.ready,70);
      let p=play(4.53);
      assert(p.moment?.shutter&&!p.moment.count&&!p.moment.failures);
      if(dist===5){tap('KeyE');play(.7)}
      press('KeyW',true);p=play(12,q=>!q.moment);press('KeyW',false);
      assert.equal(p.p.hp,100);
      assert.equal(p.kit.moments[6],dist===5?'3':'2');
      play(6.42);
      const pack=read();
      assert.equal(pack.pack.moments[6],p.kit.moments[6]);assert.equal(pack.pack.shots,1);
      reset();story.actions.quit();story.actions.continue();
      if(state().mode==='brief')story.actions.next();
      const resume=play(28,q=>q.mode==='play'&&!q.transit);
      assert.equal(resume.id,86);assert.equal(resume.mode,'play');
      assert.equal(resume.kit.moments[6],p.kit.moments[6]);assert.equal(resume.shotCount,1);
    }
  }
  console.log(pad?'竖屏':'键鼠','射线有遮挡，敌人开枪前后两次还手机会，走到矮墙招手或独行，随后保存再继续均通过');
}
