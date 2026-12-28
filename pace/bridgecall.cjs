'use strict';
// No camera or route cursor. A single sentry follows the direction of
// the mare, on real patrol feet. Check a stopped patrol and interruptions.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
const listen=vm.runInNewContext(source('steed')+'\nGardenBridgeCall');
const drill=vm.runInNewContext(source('patrol')+'\nGardenPatrol');
const {PI,hypot,sin,cos,atan2,abs,min,max}=Math;
const error=(x,y)=>abs(atan2(sin(x-y),cos(x-y)));
const fp={x:0,y:0,z:0},mare={x:47,y:0,z:-30},man={number:4,hp:100,x:0,y:0,z:0,dir:.75,unit:true,
   scan:0,direction:0,patrol:[[4,0],[0,0]],dist:41,twistRate:0,pace:0,blocked:0};
for(const d of [0,17,17.99,18,19,78,111,114,114.1,900])assert.equal(!!listen.start(8,fp,{x:d,z:0}),d>=18&&d<=114);
assert(listen.start(4,fp,mare,7.1).answerAt>5.8);
for(const reason of ['alarm','warning','stun','disarmed','attention','gateSign','signal','listenAcross',
   'reload','approach','ranks','pathIn','passing','bound','buddy','holdFire','street','notice','tarry','inquiry',
   'searchTime','trace','thread','alertUntil','hp','departure','relief','exam','lookBack','off']){
   const q=listen.start(2,fp,mare),m={...man,[reason]:({approach:'waiting',pathIn:[[5,1]],hp:0,departure:0})[reason]??18};
   assert(!listen.answer(q,[m],q.answerAt-.01,true));
   assert(listen.answer(q,[m],q.answerAt,reason!=='off'));
   assert.equal(q.listener,null,reason);
   assert(!m.bridgeEar&&!listen.answer(q,[man],q.answerAt+2,true))
}
let runs=0,checks=0,walking=0,atRail=0,cancelled=0,latest=0,turnFast=0;
const nav={clear:()=>true,floor:()=>0,line:()=>true},streets={free:()=>true};
for(const dt of [1/90,1/60,1/30,.04,.064,.082])for(let j=0;j<12;j++){
 const heading=j*PI/6,dx=sin(heading),dz=cos(heading),sound={x:56*dx,z:56*dz};
 const player={x:34*dz,z:-34*dx,y:0},baseDir=heading+(j%2?1.26:-1.57);
 for(const mode of ['road','span','closed','posted','late','alarm','hand','buddy','solid','oncoming']){
   const q=listen.start(0,player,sound),e={...man,dir:baseDir},other={...man,number:0,x:-4*dx,z:-4*dz};
   if(mode==='posted')e.patrol=[[4,1]];
   const men=[other,e];
   assert(listen.answer(q,men,q.answerAt,true));
   assert(q.listener===4&&e.bridgeEar&&!other.bridgeEar);
   let peek=0,steps=0,march=0,seen=0,planted=0,once=0,request=0,stop=false,near=false;
   const span=mode==='span'?11.86:4.93;
   const post=()=>{request++;return mode==='closed'?null:{x:dx*span,z:dz*span}};
   let left=0,right=0;
   const walk=(m,x,z,velocity,h,finish)=>{
      if(mode==='solid'){m.blocked+=h;return false}
      return drill.walk(m,x,z,velocity,h,nav,streets,men,player,finish,now)
   };
   let now=q.answerAt;
   for(;now<19&&e.bridgeEar;now+=dt){
      checks++;
      const age=now-e.bridgeEar.start;
      if(mode==='alarm'&&age>1.55)e.alarm=true;
      if(mode==='hand'&&age>.94)e.attention={};
      if(mode==='buddy'&&age>4.41)e.buddy={};
      if(mode==='late'&&age>1.79)e.stun=1;
      if(mode==='oncoming'&&age>1.48){e.dist=4.1;near=true}
      const dir=e.dir,x=e.x,z=e.z,had=!!(e.alarm||e.attention||e.buddy||e.stun||near);
      const doing=listen.listen(e,now,dt,drill,post,walk);
      if(had){
         assert(!doing&&!e.bridgeEar&&x===e.x&&e.z===z);
         stop=true;cancelled++
      }
      if(age<0){assert(!doing&&e.bridgeEar.phase==='wait'&&e.dir===baseDir);continue}
      once++;
      if(!doing)break;
      if(e.bridgeEar.phase==='ear'){
         assert.equal(baseDir,e.dir);peek=max(peek,abs(e.bridgeTurn));
      }
      const delta=error(e.dir,dir);
      turnFast=max(turnFast,delta/dt);assert(delta<=4.36*dt);
      const moved=hypot(e.x-x,e.z-z);
      if(moved>.00001){
         const step=atan2(e.x-x,e.z-z);
         assert(error(step,e.dir)<.135&&error(heading,e.dir)<.125,'sideways');
         assert(moved<=1.712*dt);steps++;march+=moved
      }
      if(e.bridgeEar.phase==='watch'){
         atRail++;assert(!e.pace&&error(e.dir,heading)<.085);seen+=dt;
         left=min(left,e.bridgeTurn);right=max(right,e.bridgeTurn)
      }
      if(e.bridgeEar.phase==='turn'&&error(e.dir,heading)<.06)planted+=dt
   }
   assert(once>1&&peek>.55&&!e.bridgeEar&&request===(mode==='posted'?0:1),mode);
   for(let i=0;i*dt<.82;i++)listen.look(e,0,dt);
   assert.equal(e.bridgeTurn,0);
   if(mode==='road'||mode==='span'){
      assert(march>span-.14&&march<span+.05&&steps>25&&seen>4.84);
      assert(left<-.37&&right>.37);walking++
   }
   if(['posted','closed'].includes(mode))assert(!steps&&planted>1.8);
   if(mode==='solid')assert(!steps);
   assert.equal(stop,['alarm','hand','buddy','late','oncoming'].includes(mode));
   assert(!listen.answer(q,men,now+2,true));
   runs++;latest=max(now-q.answerAt,latest)
 }
}
console.log('东石桥应哨',runs,'次',checks,'帧，走向桥头',walking,'次，观察',atRail,'帧，打断',cancelled,'次，最久',latest.toFixed(2),'转身',turnFast.toFixed(2));

// There is time to read the bearing in silence. A busy or interrupted
// rider never talks over a new order, even after the way is clear.
{
 let trials=0,responses=0,mutes=0;
 for(const dt of [.008,.016,.04,.064,.1,.135])for(const d of [18,47,94.2,114])
 for(const mode of ['stay','otherLine','slow','full','turn','noise','gate','attack','early','many']){
    const q=listen.start(11,{x:0,z:0},{x:d,z:0},mode==='slow'?13.1:0);
    let calls=0,talk=0,states=[],age=0;
    for(let now=11;now<20;now+=dt){
       if(mode==='early'&&now>11.31)q.heldBack=true;
       if(listen.answer(q,[],now,true))calls++;
       const gap=now-(q.heardAt??now);
       const busy=mode==='full'||mode==='otherLine'&&gap<2.29;
       const able=!(mode==='turn'&&gap>=1.1&&gap<1.37||mode==='noise'&&gap<.12||
          mode==='attack'&&gap>1.77||mode==='gate'&&gap>1.32);
       if(listen.rider(q,now,able,busy)){
          assert(gap>=1.96&&gap<2.68&&able&&!busy);
          assert.equal(++talk,1)
       }
       if(mode==='many')assert(!listen.rider(q,now,true,false));
       const what=listen.echo(q,now);
       if(what!==states.at(-1))states.push(what);
       if(what==='direction')age+=dt;
       if(q.spokeAt!=null&&now-q.spokeAt<2.83)assert.equal(what,'voice')
    }
    const quiet=['stay','otherLine','slow','many'].includes(mode);
    assert.equal(calls,1);assert.equal(talk,+quiet,mode);
    assert(age>=1.9&&age<2.86);
    assert.deepEqual(states,['whistle','direction',...(quiet?['voice']:[]),'']);
    if(quiet)responses++;else mutes++;
    trials++
 }
 console.log('短哨、先辨方向、顺子晚一步说话',trials,'组。接话',responses,'次，换路、交火、有人说话时让开',mutes,'次')
}
