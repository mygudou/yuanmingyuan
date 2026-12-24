'use strict';
// Throw with live J or the real shore button. Keep an existing campaign
// in its slot while visiting two shores and restoring the voyage.
const assert=require('node:assert/strict');
module.exports=function(engine,api){
 const {story}=engine;
 const {state,play,step,tap,look,press,find,begin,leave,record,pad}=require('./teapilot.cjs')(engine,api);
 const label=pad?'触屏':'键鼠';
 const inventory=q=>[q.p.hp,q.ammo,q.stock,q.shotCount,q.shotHits,q.kills];
 const gate=begin('lake'),start=inventory(gate);
 assert.equal(gate.pier,'南岸灯渡');assert(!gate.ramble.skip&&!record().skip);
 const cast=(held,pause=false)=>{
    const p=state().p;
    press('KeyJ',true);play(held);
    assert(state().skips.winding);
    press('KeyJ',false);
    assert(state().skips.flying&&!state().skips.winding);
    if(pause){
      play(.31);tap('Escape');
      const q=state();assert.equal(q.mode,'pause');
      play(.89);assert.deepEqual(state().skips,q.skips);story.actions.resume()
    }
    const q=play(7,s=>!s.skips.flying),a=q.skips.trail;
    assert(a.length>0&&!q.skips.flying);
    for(let i=0;i<a.length;i++){
      const r=a[i];
      assert(r.t>(a[i-1]?.t||0)&&r.travel>(a[i-1]?.travel||0));
      assert.equal(r.hops,Math.min(i+1,a.length-1));
      assert.equal(r.bounce,i<a.length-1);
      if(!r.stop)assert(Math.abs(r.y+.85)<1e-5);
      if(r.bounce)assert(!r.stop&&engine.top.land(r.x,r.z)<-.87);
      if(!i)assert(Math.abs(Math.hypot(r.x-p.x,r.z-p.z)-r.travel)<.41)
    }
    assert.deepEqual(inventory(q),start);
    console.log('掠水',q.pier,q.pitch.toFixed(3),held,a.map(r=>r.travel.toFixed(2)).join(' '),a.at(-1).stop||'沉');
    return a.at(-1)
 };
 press('KeyJ',true);play(.57);find('stPause').onclick();
 assert.equal(state().mode,'pause');
 press('KeyJ',false);story.actions.resume();play(.25);
 assert(!state().skips.winding&&!state().skips.flying&&!state().skips.trail.length);
 const a=cast(0),b=cast(.52,true),c=cast(1.17);
 assert.equal(a.hops,3);assert.equal(b.hops,4);assert.equal(c.hops,5);
 assert(c.travel>b.travel+8&&b.travel>a.travel+5);
 const high=[5,Math.round(c.travel*10)];
 assert.deepEqual(state().ramble.skip,high);
 const d=cast(.02);assert.equal(d.hops,3);
 assert.deepEqual(state().ramble.skip,high);
 look(0,151);step();look(0,151);step();play(.23);
 const sink=cast(.01);
 assert(!sink.bounce&&!sink.hops);
 assert.deepEqual(state().ramble.skip,high);
 leave();assert.deepEqual(record().skip,high);
 const back=begin();assert.deepEqual(back.ramble.skip,high);
 // An available boat always has priority. A cancelled swing cannot
 // leave a delayed chip in the skiff, even with the other finger down.
 press('KeyJ',true);play(.3);tap('KeyU');press('KeyJ',false);play(2.75);
 assert(state().sailing.active&&!state().skips.flying);
 tap('KeyE');play(4);assert(state().sailing.lit);
 play(58,q=>!q.sailing.lit);tap('KeyU');play(1.94);
 assert.equal(state().pier,'蓬岛南阶');
 assert.deepEqual(state().ramble.skip,high);
 console.log('岛',state().p,state().yaw,state().pitch);
 const east=Math.PI-.51;
 for(let i=0;i<18;i++){
    const delta=east-state().yaw,turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    if(Math.abs(turn)<.008)break;
    look(Math.max(-141,Math.min(141,turn/.00255)),0);step()
 }
 play(.28);
 const island=cast(.48);assert(island.hops>=2);
 leave();
 console.log(label,'两岸掷瓷，暂停、登船打断、复原、保留战役，通过',c.hops,c.travel.toFixed(2))
}
