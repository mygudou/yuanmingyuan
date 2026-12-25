'use strict';
// Ride out from the real bridge. Fire into the sky and wait for the
// gate patrol to react. No teleport or synthetic warning.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {begin,find,state,press,tap,play,step,pad,look}=require('./teapilot.cjs')(engine,api);
 const tag=pad?'触屏':'键鼠',behavior=process.env.LOOK||'still';
 const here=()=>find('stHand').children.filter(b=>!b.hidden).map(b=>b.textContent);
 const go=a=>{
    if(pad)return pad.steer(0,a);
    press('KeyW',a<0);press('KeyS',a>0);press('ShiftLeft',a!==0)
 };
 begin('bridge');
 if(behavior==='foot'){
    tap('KeyX');play(3.3,q=>!q.ride&&q.horse.phase==='tethered');
    assert(!state().ride)
 }
 if(!pad){
    const yaw=state().yaw;
    tap('KeyP');play(.34);assert(Math.abs(state().yaw-yaw)<.001)
 }
 for(let i=0;i<7;i++){look(0,-90);step()}
 const a=find('crossFire'),text=()=>a.hidden?'--':a.firstChild?.textContent||a.textContent;
 const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const where=q=>q.foes.filter(f=>f[0]&&f[2]&&f[1]<70).map(f=>Math.atan2(f[3]-q.p.x,-(f[4]-q.p.z)));
 const info=(s,q)=>console.log(s,q.elapsed.toFixed(2),q.p.x.toFixed(2),q.p.z.toFixed(2),Math.round(q.yaw*57.296),Math.round(q.pitch*57.296),q.glancing,q.p.hp,q.ammo,q.reload,q.stock,text(),here().join('·'),find('stPrompt').hidden?'':find('stPrompt').textContent);
 let trigger=0,trial=0;
 for(let i=0;i<620;i++){
    let q=state();
    if(q.mode!=='play')break;
    if(q.elapsed>=trigger&&trial<6&&q.ammo){trial++;tap('Fire');trigger=q.elapsed+1.4}
    else if(!q.ammo&&q.elapsed>=trigger&&!q.reload)tap('KeyR');
    q=step();
    if(!a.hidden&&/后来枪/.test(text()))break
 }
 info('听见',state());
 assert.equal(a.hidden,false);
 if(behavior==='late'){play(2.18);info('停一下',state())}
 if(behavior==='run'){go(-1);play(.18)}
 const before=state();
 const dirs=where(before);
 assert(dirs.length);
 const call=pad?here().includes('回看'):find('stPrompt').textContent.includes('P 回看');
 assert(call);
 assert(!find('stPrompt').textContent.includes('拿炒豆')||find('stPrompt').hidden);
 tap('KeyP');step();info('起',state());
 assert(state().glancing);
 if(behavior==='cancel'){
    look(51,4);step();
    assert(!state().glancing);const x=state().yaw;play(.53);
    assert(Math.abs(state().yaw-x)<.005);assert(Math.abs(norm(state().yaw-before.yaw))<1.5);
    info('接手',state());console.log('PASS',tag,behavior);return
 }
 play(.52);const end=state();
 info('回头',end);console.log('差',dirs.map(a=>norm(a-end.yaw)));
 assert(!end.glancing);assert(Math.abs(end.pitch)<.15);
 assert(dirs.some(d=>Math.abs(norm(d-end.yaw))<=Math.PI/36+.06));
 assert.equal(end.shotCount,before.shotCount);
 assert.equal(end.ammo+end.stock,before.ammo+before.stock);
 if(process.env.CHECK_WINDOW){
    let risky=0,open=0;
    for(let i=0;i<920;i++){
       const q=step();
       assert.equal(q.mode,'play');
       const men=engine.story.encounter().soldiers.filter(e=>e.hp&&!e.disarmed&&!e.leaving);
       const danger=men.some(e=>e.aiming>0);
       if(danger&&men.some(e=>e.reload>0))risky++;
       const prompt=find('stPrompt');
       if(!prompt.hidden&&/对面正在装填|趁对面装填/.test(prompt.textContent)){
          assert(!danger&&a.hidden);
          assert(men.some(e=>e.visible&&e.seen&&e.reload>1.65));
          open++
       }
       if(q.elapsed>20.5)break
    }
    console.log('两枪轮换',risky,'空当',open);
    assert(risky>0&&open>0)
 }
 if(behavior==='run'){
   assert(end.p.x>before.p.x+1.21,JSON.stringify([before.p,end.p]));
   assert(Math.abs(end.p.z-before.p.z)<.2);go(0);play(.58);
   const x=state().p.x;
   go(-1);play(.74);go(0);info('再走',state());
   assert(state().p.x<x-1.3)
 }else{
    assert(Math.abs(end.p.x-before.p.x)<.1);
    if(end.reload){play(7,q=>!!q.ammo&&!q.reload);assert(state().ammo)}
 }
 assert.equal(state().shotCount,before.shotCount);
 info('完',state());console.log('PASS',tag,behavior)
};
