'use strict';
const assert=require('node:assert/strict');
// From the south pier on foot. No travel by map, raw position, boat command,
// inventory editing, or injected words. Read the save only after landing.
module.exports=(engine,api)=>{
 const {story}=engine;
 const {state,find,play,step,tap,look,press,pad,reset}=require('./roam.cjs').pilot(engine,api);
 const storage=api.localStorage,key='threeGardens.rider.1860.solo',old=storage.getItem(key);
 const n=x=>+x.toFixed(3);
 const log=(name,q=state())=>console.log(name,n(q.elapsed),n(q.p.x),n(q.p.z),
   q.kite?.line,q.kite?.knot,q.sailing?.phase,q.sailing?.across?.knot,q.sailing?.across?.seen,
   q.sailing?.across?.line||'',find('stPrompt').textContent);
 const until=(name,t,cond)=>{
    const q=play(t,cond);
    log(name,q);
    assert(cond(q),name+' '+JSON.stringify(pad?pad.stats().unavailable:q.kiteAction));
    assert(q.mode==='play'&&!q.shotCount&&q.p.hp===100);
    return q
 };
 const turn=(a,pitch)=>{
    for(let i=0;i<63;i++){
       const q=state(),x=a-q.yaw;
       const dx=Math.atan2(Math.sin(x),Math.cos(x)),dy=pitch-q.pitch;
       if(Math.hypot(dx,dy)<.018)break;
       const cap=t=>Math.min(98,Math.max(-98,t));
       look(cap(dx/.00255),cap(dy/.00226));
       step()
    }
    play(.18)
 };
 const walk=(what,sign,cond)=>{
    if(pad)pad.steer(0,-sign);else press(sign>0?'KeyW':'KeyS',true);
    until(what,6,cond);
    if(pad)pad.steer(0,0);else press(sign>0?'KeyW':'KeyS',false);
    play(.49)
 };
 const board=()=>{
    tap('KeyU');until('上船',10,q=>q.sailing?.phase==='row');play(.83);
    return state().sailing.across
 };
 const tie=(button,verb)=>{
    const act=state().kiteAction;
    assert.equal(button==='KeyU'?act?.order:act?.other,verb);
    tap(button);play(.125)
 };
 const land=(knot,seen)=>{
    tap('KeyU');until('靠岸',10,q=>!q.sailing?.active);
    play(.71);
    const save=JSON.parse(storage.getItem(key+'.ramble'));
    console.log('岸边旧记',save?.oars?.kite);
    assert.deepEqual(save.oars.kite,{line:240,knot,seen});
    assert.equal(storage.getItem(key),old)
 };
 reset();story.actions.quit();story.actions.goOutside('lake');
 let q=play(.91);
 assert(q.ramble.active&&q.mode==='play'&&!q.kiteAction);
 log('南岸',q);
 if(process.env.SHOULDER){tap('KeyV');play(.46)}
 turn(1.56,.13);walk('到石堤',1,q=>q.p.x>=1448.04);
 q=state();
 const w=q.kite,dx=w.x-q.p.x,dz=q.p.z-w.z;
 turn(Math.atan2(dx,dz),Math.atan2(q.p.y+1.56-w.y,Math.hypot(dx,dz)));
 log('找到燕子');assert.equal(w.line,58);
 tie('KeyU','放高');until('升起来',8,q=>q.kite.line>102);
 tie('KeyU','系住');
 const pause=state().kite.line;
 assert(pause>102&&pause<190);
 assert.equal(play(.81).kite.line,pause);
 tie('KeyY','收线');until('收到尾巴',12,q=>q.kite.line===0);play(.54);
 tie('KeyY','取线头');assert.equal(state().kite.knot,1);
 play(1.64);tie('KeyY','放回线头');assert.equal(state().kite.knot,0);
 play(1.64);tie('KeyY','取线头');assert.equal(state().kite.knot,1);
 play(1.64);tie('KeyU','放高');until('满线',20,q=>q.kite.line===240);play(.61);
 tie('KeyU','牵一下');until('拉一下',2,q=>q.kite.pull>.29);play(1.81);
 turn(1.56,.13);walk('回船边',-1,q=>q.p.x<1444.03);log('回到岸上');
 assert(board().thread.ready);
 const send=()=>{
    tap('KeyY');
    return until('缆上',2,q=>q.sailing.across.thread.along>.22)
 };
 send();
 tap('KeyY');step();
 assert(state().sailing.across.thread.back);
 until('收回来',3,q=>q.sailing.across.thread.ready);play(.61);
 send();land(1,0);
 assert(board().thread.ready);
 send();until('大娘接住',4,q=>q.sailing.across.knot===2);land(2,0);
 reset();story.actions.quit();story.actions.goOutside();play(.72);log('读回来');
 assert.equal(state().kite.knot,2);
 assert(!board().thread.ready);
 const words=what=>until(what,8,q=>q.sailing.across.line.includes(what));
 assert(!words('我打了两回').sailing.knotView);
 words('小时候');assert(words('松手').sailing.across.seen&2);
 play(1.3);land(2,2);
 assert(!board().thread.ready);play(1.9);
 tap('KeyF');until('跟过去',4,q=>q.sailing.across.joined);
 const end=words('燕子');
 assert.equal(end.sailing.across.seen,3);
 assert(!end.sailing.wingView);
 const bird=()=>{
    tap('KeyY');
    until('望纸燕',.41,q=>q.sailing.wingView)
 };
 bird();
 const at=engine.cam.position.clone();
 for(let i=0;i<13;i++){
    const q=step(),k=q.kite;
    at.set(k.x,k.y,k.z).project(engine.cam);
    assert(at.z>0&&at.z<1&&Math.abs(at.x)<.012&&Math.abs(at.y-.26)<.055,JSON.stringify(at));
    assert(q.sailing.wingView&&q.sailing.across.joined&&k.knot===2);
    assert(q.sailing.travel>=end.sailing.travel)
 }
 tap('KeyY');assert(!step().sailing.wingView);
 bird();look(42,12);const moved=step();
 assert(!moved.sailing.wingView&&moved.sailing.across.joined);
 bird();press('KeyW',true);const rowing=play(.24);press('KeyW',false);step();
 assert(!rowing.sailing.wingView&&!rowing.sailing.across.joined);
 assert.equal(rowing.sailing.across.seen,3);
 assert.equal(storage.getItem(key),old);
 console.log('PASS 燕子过福海',pad?'触屏':'键鼠',n(pause),end.sailing.across.seen,end.shotCount,end.p.hp)
}
