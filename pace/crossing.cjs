'use strict';
const assert=require('node:assert/strict');
// Keep the camera in the forecourt, turn it away, or reach one of
// the bridges ahead of the file. Use only the normal player controls.
module.exports=function crossing(engine,api){
 const {story}=engine;
 const {start,play,press,tap,step,pad,dt,look,find}=require('./roam.cjs').pilot(engine,api);
 const {hypot,atan2,cos,sin,abs,min,max,PI}=Math;
 const wrap=a=>atan2(sin(a),cos(a));
 const gap=(p,q)=>hypot(p.x-q.x,p.z-q.z);
 const pan=a=>look(max(-123,min(123,a/.00255)),0);
 function run(go){
    if(pad)pad.steer(0,go?-1:0);
    else{press('ShiftLeft',go);press('KeyW',go)}
 }
 const tag=pad?'竖屏':'键鼠';
 for(const mode of (process.env.ARCHES||'still,left,right').split(',')){
    const stand=mode==='still'||mode==='aside',middle=mode==='middle';
    const x=669+(mode==='right'?6.62:mode==='left'?-6.62:0);
    start();run(true);play(20,q=>q.p.z<1196);
    if(mode==='north'){
       const q=play(12,s=>s.p.z<1152);
       run(false);
       assert(q.p.z<1152&&q.p.hp>0&&!q.cleared);
       let walked=0;
       const goal=()=>find('stGoal').textContent;
       for(let i=0;i<8/dt;i++){
          const a=step();
          assert(a.p.hp>0&&a.mode==='play');
          assert.doesNotMatch(goal(),/回到掩护位置/);
          if(/守军正在撤离/.test(goal()))walked++;
          if(a.cleared)break
       }
       const at=play(.39);
       assert(at.cleared&&walked>3);
       assert.equal(at.id,0);
       assert.match(goal(),/寻马/);
       tap('KeyX');const horse=play(.41);
       assert.equal(horse.fork?.id,4);assert.match(goal(),/东石桥/);
       tap('KeyX');const back=play(.31);
       assert(!back.fork&&back.cleared&&!back.ride&&back.id===0&&back.p.z<1152);
       assert.equal(back.shotCount,0);
       console.log('过北岸',tag,'掩护继续',walked,'帧，原地寻马再改主意',back.p.hp);
       continue
    }
    if(!stand){
       const path=middle?[[x,1162.41]]:[[669,1177.7],[x,1167.44],[x,1162.24]];
       let n=0;
       for(let i=0;i<18/dt&&n<path.length;i++){
          const q=step(),[u,v]=path[n];
          assert(q.p.hp>0&&q.mode==='play');
          if(hypot(u-q.p.x,v-q.p.z)<.64){n++;continue}
          const a=wrap(atan2(u-q.p.x,q.p.z-v)-q.yaw);
          pan(a);run(abs(a)<.6)
       }
       assert.equal(n,path.length)
    }
    run(false);
    if(!stand)for(let i=0;i<22;i++){
       const q=step(),a=wrap(atan2(669-q.p.x,q.p.z-1185)-q.yaw);
       if(abs(a)<.05)break;
       pan(a)
    }
    const at=play(20,()=>story.encounter().soldiers.some(e=>e.crossing));
    assert(at.p.hp>0&&at.mode==='play');
    if(!stand)assert(gap(at.p,{x,z:1162.4})<.87);
    const team=()=>story.encounter().soldiers.filter(e=>e.crossing);
    const first=team();
    assert.equal(first.length,3);
    let last=first,minStep=10,minP=70,furthest=0,turned=0,travel=0;
    const bridge=new Map(),inside=new Set();
    for(let i=0;i<29/dt;i++){
       const q=step(),age=q.elapsed-at.elapsed;
       assert(q.p.hp>0&&!q.shotCount&&q.mode==='play');
       if(mode==='aside'&&age>4&&age<7.5)pan(wrap(2.56-q.yaw));
       if(mode==='aside'&&age>=7.5&&age<11)pan(wrap(-q.yaw));
       const men=team();
       for(const e of men){
          const before=last.find(o=>o.id===e.id);
          assert(e.leaving&&!e.hp&&!e.shot&&!e.aiming&&before);
          const lane=e.crossing;
          if(e.z<1151)inside.add(e.id);
          if(lane.at<6)assert(e.visible,'vanished before reaching a doorway');
          if(!e.visible)continue;
          if(before.z>1162&&e.z<=1162){
             assert(abs(e.x-lane.arch)<1.46);
             bridge.set(e.id,e.x)
          }
          if(abs(lane.look)>.24)turned++;
          assert(abs(lane.look)<=.621);
          for(const o of men)if(e!==o&&o.visible)minStep=min(minStep,gap(o,e));
          minP=min(minP,gap(e,q.p));
          const d=gap(e,before);travel+=d;
          assert(d<=dt*2.98,'no extra step when changing orders');
          if(d>1e-5){
             const dir=atan2(e.x-before.x,e.z-before.z);
             furthest=max(furthest,abs(wrap(dir-e.dir)))
          }
       }
       last=men;
       if(inside.size===3&&men.every(e=>e.crossing.at===7||!e.visible))break
    }
    const arches=[...bridge.values()].sort((a,b)=>a-b);
    console.log('三桥',tag,mode,'过桥',arches.map(v=>+v.toFixed(2)),'到岸',inside.size,'间隔',minStep.toFixed(2),'离玩家',minP.toFixed(2),'米，脚步偏差',(furthest*180/PI).toFixed(1),'度，望向弯道',turned);
    assert.equal(inside.size,3);assert.equal(arches.length,3);
    assert(turned>0&&minStep>.84&&minP>1.08&&furthest<.204&&travel>129);
    if(stand||middle)assert(arches[0]<664&&arches[2]>674&&abs(arches[1]-669)<2.02);
    else assert(arches.every(v=>abs(v-x)>3.7),'walked onto occupied span')
 }
 console.log('PASS',tag,'望见桥口、换桥、入侧门')
};
