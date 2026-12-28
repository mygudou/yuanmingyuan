'use strict';
// Start every shot from the real courtyard. Stop moving the mouse a
// measured distance from an exposed coat. Leave the view alone before
// clicking, even if the intended man runs or slips behind a parapet.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 if(process.env.OPEN_SHOT)return require('./openingAim.cjs')(engine,api);
 if(process.env.LONG_AIM)return require('./far.cjs')(engine,api);
 if(process.env.CARRY_SIGHT)return require('./linger.cjs')(engine,api);
 const {story,cam}=engine;
 const {pad,start,play,look,state,press,tap,find,step,reset}=require('./roam.cjs').pilot(engine,api);
 const men=()=>story.encounter().soldiers;
 const pos=e=>cam.position.clone().set(e.x,e.chest,e.z).project(cam);
 const error=e=>{
    const a=pos(e),m=cam.projectionMatrix.elements;
    return [Math.atan(a.x/m[0]),Math.atan((a.y-.1)/m[5])]
 };
 const rad=Math.PI/180,limit=x=>Math.min(100,Math.max(-100,x));
 let hits=0,total=0,helped=0,other=0,exact=0;
 const controls=api.document.createElement('div');story.actions.options(controls);
 const button=(key,el=controls)=>el.dataset.rule===key?el:el.children.map(c=>button(key,c)).find(Boolean);
 const change=key=>{const b=button(key);assert(b&&!b.disabled);b.click();return b.textContent};
 function trial(yards,angle,up,short=false,task=''){
    start();
    const go=on=>{if(pad)pad.steer(0,on?-1:0);else{press('KeyW',on);press('ShiftLeft',on)}};
    go(true);play(16,q=>q.p.z<=1184+yards);go(false);
    if(short){if(pad)find('stSwitch').click();else tap('Digit2')}
    play(.61);
    const man=men().find(e=>e.seen&&e.hp&&e.visible&&Math.abs(pos(e).x)<1&&pos(e).z<1);
    if(!man)throw Error('No coat '+JSON.stringify([state().p,men().map(e=>[e.x,e.z,e.seen])]));
    assert.equal(state().weapon,short?'pistol':'rifle');
    const get=()=>men().find(e=>e.id===man.id);
    press('Aim',true);if(!pad&&task!=='manual')press('KeyF',true);
    for(let i=0;i<16;i++){
       const a=error(get()),q=state();
       const gain=(1-q.ads*(q.fps&&!short?.63:.49))*(q.aimed?.72:1);
       look(limit((a[0]-angle*rad)/(.00255*gain)),limit((up*rad-a[1])/(.00226*gain)));step()
    }
    const before=state(),a=error(get());
    let peak=0;
    for(let i=0;i<16;i++){
       const q=step();
       if(q.steadySight)peak=Math.max(peak,Math.hypot(...q.steadySight));
       assert.equal(q.yaw,before.yaw);
       assert.equal(q.pitch,before.pitch)
    }
    const q=state(),e=get(),b=error(e);
    if(q.steadySight){
       const [x,y]=q.steadySight;
       const css=find('stReticle').style;
       assert(Math.abs((parseFloat(css.left)||50)-50-50*x)<.0001);
       assert(Math.abs((parseFloat(css.top)||45)-45+50*y)<.0001);
       if(!angle&&!up)assert.equal(peak,0);
       if(task==='manual'||task==='outside'||task==='disabled'||task==='hard'){
          assert.equal(peak,0,task+' had aim support');
          assert(!q.target);reset();tap('Escape');return
       }
       if(task==='interrupt'){
          assert(peak>.02);look(-124,-45);play(.53);assert.deepEqual(state().steadySight,[0,0]);
          assert(state().yaw!==q.yaw&&state().pitch!==q.pitch);
          assert(!state().shotCount&&!state().shotHits);reset();tap('Escape');return
       }
       if(task==='cancel'){
          assert(peak>.02);press('Aim',false);play(.52);assert.deepEqual(state().steadySight,[0,0]);
          assert(!state().shotCount&&state().ammo===1);reset();tap('Escape');return
       }
       if(task==='pause'){
          assert(peak>.02);tap('Escape');assert.deepEqual(state().steadySight,[0,0]);
          assert(!state().shotCount&&state().ammo===1);reset();return
       }
    }
    tap('Fire');step();press('Aim',false);if(!pad)press('KeyF',false);play(.21);
    const r=state(),struck=get().hp<e.hp;
    assert.equal(r.shotCount,1);
    if(struck)hits++;else if(r.shotHits)other++;
    if(peak>0)helped++;
    console.log('准星',total++,e.dist.toFixed(1),short?'短':'长',...a.map(v=>(v/rad).toFixed(2)),...b.map(v=>(v/rad).toFixed(2)),e.activity,Number(e.seen),peak.toFixed(4),struck?'中':r.shotHits?'旁人':'空',find('stCallout').textContent);
    if(!angle&&!up&&struck)exact++;
    reset();tap('Escape')
 }
 if(process.env.AIM_CONTROLS){
    trial(18,1.86,.13,false,'interrupt');
    trial(18,-2.13,.12,false,'cancel');
    trial(18,2.03,.08,false,'pause');
    trial(18,-4.87,.15,false,'outside');
    if(!pad)trial(18,2.13,.07,false,'manual');
    assert.match(change('steadyAim'),/仅按屏息时/);
    assert.match(change('steadyAim'),/每次举枪/);
    assert.match(change('steadyAim'),/关/);
    trial(18,2.13,.07,false,'disabled');
    assert.match(change('steadyAim'),/推荐/);assert.match(change('difficulty'),/险境/);
    assert(button('steadyAim').disabled);assert.match(button('steadyAim').textContent,/关/);
    trial(18,-2.29,.07,false,'hard');
    assert.match(change('difficulty'),/低/);assert(!button('steadyAim').disabled);
    assert.match(button('steadyAim').textContent,/推荐/);
    console.log('稳枪收手，放下枪、手动转开、暂停、远离、关闭和险境均未拉动镜头或走火');
    return
 }
 for(const dist of process.env.BRIEF_AIM?[18]:[18,24]){
   for(const angle of [0,1.85,-1.85,2.56,-2.56]){
     trial(dist,angle,angle?.21:0)
   }
   trial(dist,-1.78,1.43,true);
   trial(dist,2.08,-.74,true)
 }
 if(!process.env.AIM_BASELINE){
    assert.equal(other,0,'误中旁人');
    assert.equal(exact,total/7,'原已对准的枪不该打偏');
    assert(hits>=Math.ceil(.78*total),'边缘扶枪命中 '+hits+'/'+total);
    assert(helped>0&&helped<=total-exact)
 }
 console.log('停手',hits,total,other,'扶枪',helped,'正中',exact,'触屏',!!pad)
};
