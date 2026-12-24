'use strict';
// A patrol crosses the open arch. Observe the actual projected sight,
// take the shot with player input, and measure damage to all three men.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story,cam}=engine;
 const {state,play,press,tap,step,look,reset,pad,find}=require('./roam.cjs').pilot(engine,api);
 const old=api.localStorage.getItem('threeGardens.rider.1860.solo');
 const men=()=>story.encounter().soldiers,who=id=>men().find(e=>e.id===id);
 const cap=x=>Math.max(-90,Math.min(90,x));
 const f=x=>+x.toFixed(3);
 const controls=api.document.createElement('div');story.actions.options(controls);
 const button=(key,el=controls)=>el.dataset.rule===key?el:el.children.map(c=>button(key,c)).find(Boolean);
 const change=key=>{const b=button(key);assert(b&&!b.disabled);b.click();return b.textContent};
 function position(e){
    const p=cam.position.clone().set(e.x,e.chest,e.z),r=p.distanceTo(cam.position);
    p.project(cam);
    const {elements:m}=cam.projectionMatrix;
    return {r,x:p.x*r/m[0],y:(p.y-.1)*r/m[5],h:m[0],v:m[5]}
 }
 function start(third){
    reset();story.actions.quit();story.actions.goOutside('gate');
    let q=play(.74);
    assert(q.ramble.active);assert.equal(q.p.z,1238);
    if(q.fps===third){tap('KeyV');q=play(.25)}
    assert.equal(!q.fps,third);
    return q
 }
 function aim(id,side,up){
    for(let j=0;j<22;j++){
       const q=state(),a=position(who(id));
       const k=(1-q.ads*(q.fps&&q.weapon==='rifle'?.63:.49))*(q.aimed?.72:1);
       const x=Math.atan((a.x-side)/a.r),y=Math.atan((up-a.y)/a.r);
       if(q.ads>.99&&Math.abs(x)+Math.abs(y)<.00014)break;
       look(cap(x/(.00255*k)),cap(y/(.00226*k)));step()
    }
 }
 let shots=0,hits=0,assisted=0;
 function trial(side,expect,mode='edge',id=4){
    start(mode==='third');
    play(3.85);
    const short=mode==='short';
    if(short){if(pad)find('stSwitch').click();else tap('Digit2');play(.61)}
    const focus=mode!=='manual'&&(!pad||mode==='disabled'||mode==='hard');
    press('Aim',true);if(focus)press('KeyF',true);
    play(.72);aim(id,side,side?.09:0);
    const begin=state(),q=play(.54),e=who(id),a=position(e);
    const hand=q.steadySight.map((v,i)=>v*a.r/(i?a.v:a.h));
    assert.equal(begin.yaw,q.yaw);assert.equal(begin.pitch,q.pitch);
    assert.equal(q.weapon,short?'pistol':'rifle');
    assert(a.r>51&&a.r<62);
    const travel=Math.hypot(...hand),help=expect&&!!side;
    if(help){
       assert(travel>.1&&travel<=.551,JSON.stringify([mode,a,hand]));
       assert(side*hand[0]>0);
       const style=find('stReticle').style;
       assert(Math.abs(parseFloat(style.left)-50-50*q.steadySight[0])<.0001);
       assert(Math.abs(parseFloat(style.top)-45+50*q.steadySight[1])<.0001)
    }else assert.equal(travel,0,mode);
    assert.equal(!!q.target,expect,JSON.stringify([mode,a,hand]));
    if(['pause','turn','lower'].includes(mode)){
       if(mode==='pause')tap('Escape');
       if(mode==='turn'){look(-131,72);play(.5)}
       if(mode==='lower'){press('Aim',false);play(.5)}
       assert.deepEqual(state().steadySight,[0,0]);
       assert.equal(state().shotCount,0);assert.equal(state().ammo,1);
       if(focus)press('KeyF',false);press('Aim',false);return
    }
    if(mode==='manual')assert.match(find('stGoal').textContent,/按住 F/);
    if(mode==='centre')assert.match(find('stGoal').textContent,/准星亮了/);
    const before=men();
    tap('Fire');step();press('Aim',false);if(focus)press('KeyF',false);play(.18);
    const end=state();
    assert.equal(end.shotCount,1);assert.equal(end.shotHits,+expect);
    for(const m of before){
       const next=who(m.id);
       assert.equal(!next||next.hp<m.hp,expect&&m.id===id,'过门 '+m.id)
    }
    shots++;if(expect)hits++;if(help)assisted++;
    assert.equal(api.localStorage.getItem('threeGardens.rider.1860.solo'),old);
    console.log('门里',id,mode,f(a.r),f(a.x),f(a.y),hand.map(f),end.shotHits,find('stCallout').textContent)
 }
 // Leave the camera on the stone. Do not turn or move the mouse as
 // the sentry walks by, then take a shot using the displayed sight.
 for(const third of [false,true]){
    start(third);
    const on=state();
    look(67,-76);const tilt=play(.24);assert(Math.abs(tilt.pitch-on.pitch)>.08);
    reset();story.actions.quit();story.actions.goOutside();
    const back=play(.3);
    assert.equal(back.p.x,on.p.x);assert.equal(back.p.z,on.p.z);
    assert(Math.abs(back.pitch-tilt.pitch)<.0002);
    assert(Math.abs(back.yaw-tilt.yaw)<.0002);
    const q=start(third);
    assert(Math.abs(q.pitch-tilt.pitch)>.08);
    press('Aim',true);if(!pad)press('KeyF',true);
    let ready=0,first=0;
    for(let n=0;n<182;n++){
       const now=step();
       assert.equal(now.yaw,q.yaw);assert.equal(now.pitch,q.pitch);
       if(now.target&&now.ads>.95&&!now.shotCount){
          if(!ready)first=now.elapsed;
          ready++;
          if(now.elapsed-first>.158)break
       }else ready=0;
       if(now.elapsed-q.elapsed>5)break
    }
    assert(ready>=3,'巡兵没有从准星经过');
    const before=who(4);assert(before.hp>0);
    tap('Fire');step();const end=play(.19);
    assert.equal(end.shotCount,1);assert.equal(end.shotHits,1);
    assert(!who(4)||who(4).hp<before.hp);
    assert.equal(api.localStorage.getItem('threeGardens.rider.1860.solo'),old);
    press('Aim',false);if(!pad)press('KeyF',false);
    console.log('抬眼重开',third?'肩后':'第一人称',f(tilt.pitch),f(back.pitch),
       '门中经过',f(first-q.elapsed),ready,'帧，镜头没动，一枪命中')
 }
 trial(0,true,'centre');
 trial(.63,true);trial(-.64,true);trial(.81,true);
 trial(-.65,true,'third');
 trial(1.45,false,'air');
 trial(0,false,'pier',0);trial(0,false,'pier',2);
 trial(-.67,false,'short');
 if(!pad)trial(.66,false,'manual');
 for(const mode of ['pause','turn','lower'])trial(.62,true,mode);
 reset();story.actions.quit();
 assert.match(change('steadyAim'),/仅按屏息时/);
 assert.match(change('steadyAim'),/每次举枪/);
 assert.match(change('steadyAim'),/关/);
 trial(.62,false,'disabled');
 reset();story.actions.quit();
 assert.match(change('steadyAim'),/推荐/);assert.match(change('difficulty'),/险境/);
 trial(-.66,false,'hard');
 reset();
 console.log(pad?'触屏':'键鼠','远处衣襟',shots,'枪',hits,'命中',assisted,'微调，放下、转开、暂停收手，墙后、瞄空和险境不带枪')
};
