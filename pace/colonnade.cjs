'use strict';
// Look back from the saddle only when the warning appears. Changing
// when the guard hears the first report puts him on either side of
// the post from the third-person camera, without moving his model.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story,cam,Vector3:V}=engine;
 const {begin,find,press,tap,play,step,pad,look,dt,leave}=require('./teapilot.cjs')(engine,api);
 const {abs,hypot,min,max,atan}=Math;
 const ppl=()=>story.encounter().soldiers.filter(e=>e.visible&&e.hp&&!e.disarmed&&!e.leaving);
 const aim=(q,e)=>{
    const a=new V(e.x,e.chest,e.z).project(cam),zoom=Math.tan(cam.fov*Math.PI/360);
    const dx=atan(a.x*zoom*cam.aspect),dy=atan(.1*zoom)-atan(a.y*zoom);
    const k=1-q.ads*.49,clip=d=>max(-119,min(119,d));
    look(clip(dx/k/.00255),clip(dy/k/.00226))
 };
 const waiting=!!process.env.WAIT_POST;
 const controls=api.document.createElement('div');story.actions.options(controls);
 const locate=q=>q.dataset.rule==='steadyAim'?q:q.children.map(locate).find(Boolean);
 const assist=locate(controls);
 assert(assist&&!assist.disabled);assert.match(assist.textContent,/推荐/);
 if(!waiting){assist.click();assert.match(assist.textContent,/仅按屏息时/)}
 let leaned=0,open=0,underFire=0,sleeve=0;
 for(const delay of [2.44,1.97,2.93,3.41,1.52]){
    let q=begin('bridge');
    if(q.fps)tap('KeyV');
    q=play(delay);
    for(let j=0;j<2;j++){
       tap('Fire');q=play(1.27);
       if(!q.reload)tap('KeyR');
       if(!j){play(6,z=>z.ammo&&!z.reload);play(.28)}
    }
    q=play(22,()=>!find('crossFire').hidden);
    assert.equal(q.mode,'play');assert(!find('crossFire').hidden);
    tap('KeyP');play(.66);play(5,z=>z.ammo&&!z.reload);
    press('Aim',true);q=play(.69);
    assert(q.ride&&!q.fps);
    for(let i=0;i<19;i++){
       const e=ppl().find(e=>e.id===4);
       assert(e&&q.p.hp>0&&q.mode==='play');
       aim(q,e);q=step()
    }
    const first=play(waiting?.18:.48),hint=find('stTrack').textContent;
    assert(first.ammo&&!first.reload&&!first.muzzleCovered);
    if(!waiting)assert.equal(first.postLean,0);
    if(!first.target&&!first.postSettled){
       assert(first.postReady,hint);
       assert(/探看|往[左右]一点/.test(hint),hint);
       if(first.sleeveHint)sleeve++;
    }
    if(!waiting)press('KeyF',true);
    let peak=0,clear=0,frames=0;
    for(let t=0;t<(waiting?1.18:.58);t+=dt){
       q=step();frames++;peak=max(peak,abs(q.postLean));
       assert(hypot(q.p.x-first.p.x,q.p.z-first.p.z)<.001);
       assert(abs(q.yaw-first.yaw)<.002&&abs(q.pitch-first.pitch)<.002);
       if(q.target)clear++
    }
    console.log('探看',delay,waiting,first.target,first.postLean,first.postReady,first.postSettled,peak,q.postSettled,clear,frames,hint);
    if(first.target&&!first.postSettled){assert.equal(peak,0);open++}
    else{assert(peak>.18&&peak<=.61);assert.equal(q.postSettled,waiting);leaned++}
    if(q.p.hp<first.p.hp)underFire++;
    console.log(delay,hint,peak.toFixed(3),clear,frames,q.p.hp);
    if(delay===2.44&&!waiting)assert.equal(clear,frames);
    assert(q.target&&clear>=(waiting?frames*.33:frames-3));
    tap('Fire');q=play(.27);
    assert.equal(q.shotHits,first.shotHits+1);
    assert.equal(q.shotCount,first.shotCount+1);
    assert.equal(q.ammo,0);
    if(!waiting)press('KeyF',false);q=play(.66);
    assert.equal(q.postLean,0);
    assert.equal(q.mode,'play');
    press('Aim',false);leave()
 }
 assert(leaned>=2&&open&&(waiting||sleeve));
 console.log('桥头',pad?'触屏':'键鼠','侧探',leaned,'原处',open,'见袖',sleeve,'受伤',underFire,'还击命中',leaned+open)
}
