'use strict';
// Begin in the courtyard and walk on the ground. No position, ammunition,
// encounter or chapter changes are supplied by the pilot.
const assert=require('node:assert/strict');
function pilot({story,inputDevice},{document,innerWidth,innerHeight,localStorage}){
 const state=()=>story.status(),find=id=>document.getElementById(id);
 const touch=!!process.env.TOUCH,dt=Number(process.env.DT||.04);
 const pad=touch&&require('./handset.cjs')(find,innerWidth,innerHeight,story);
 const open=touch&&require('./tap.cjs')(find,innerWidth,innerHeight,story);
 const {press,look}=pad||inputDevice;
 const tap=k=>{press(k,true);press(k,false)};
 function step(){
   story.advance(dt);
   const q=state();if(pad)pad.context(q);
   return q
 }
 function play(t,done=()=>false){
   for(let j=0;j*dt<t-.00001&&!done(state());j++)step();
   return state()
 }
 const reset=()=>pad?pad.stats():inputDevice.release();
 const start=()=>{
   reset();story.actions.quit();story.actions.start();story.actions.next();
   play(28,s=>s.mode==='play');
   if(pad){
     for(let i=0;i<400&&state().moment;i++){
       const moment=state().moment;
       open.perform(moment,moment.phase==='reach'?['KeyE']:[]);step()
     }
     open.perform(null,[])
   }else{press('KeyE',true);play(9,s=>!s.moment);press('KeyE',false)}
   const s=play(.3);
   assert.equal(s.mode,'play');assert(!s.moment);
   assert.equal(s.id,0);
   assert.equal(s.horse.phase,'tethered');assert(!s.horse.owned&&!s.tied&&!s.firstRide&&!s.fork);
   assert.equal(s.shotCount,0);
   return s
 };
 const walk=(done,limit=Number(process.env.ROAM_LIMIT||1200),run=null)=>{
   let q=state(),still=0,meters=0;
   const describe=()=>JSON.stringify([q.id,q.mode,q.p,q.fork,q.chart,q.route.slice(0,3),q.waiting,q.navBlock,q.elapsed]);
   for(let tick=0;tick*dt<limit&&!done(q);tick++){
     assert.equal(q.mode,'play',describe());
     const [x,z]=q.route[0],a=Math.atan2(x-q.p.x,q.p.z-z)-q.yaw,angle=Math.atan2(Math.sin(a),Math.cos(a));
     if(!q.waiting&&Math.abs(angle)>.003)look(Math.min(143,Math.max(-143,angle/.00255)),0);
     const d=Math.hypot(x-q.p.x,z-q.p.z);
     const go=!q.waiting&&Math.abs(angle)<.225&&d>.021;
     const quick=!run||run(q);
     press('KeyW',go);if(!pad)press('ShiftLeft',go&&d>5&&quick);
     const v=step(),length=Math.hypot(v.p.x-q.p.x,v.p.z-q.p.z);
     assert(length<=dt*14.42,'jumped '+length);
     q=v;meters+=length;still=q.p.speed<.04?still+dt:0;
     if(still>5)throw Error('stopped '+describe())
   }
   reset();assert(done(q),'no arrival '+describe());play(.29);return meters
 };
 function select(x,z,name){
   reset();tap('Escape');const q=state();
   assert.equal(q.mode,'pause');
   let result;
   const job=story.actions.previewRoad(x,z,name);
   do{result=job.next()}while(!result.done);
   const r=result.value;
   assert(r,'no direction '+[x,z]);assert.deepEqual(state().chart,q.chart);
   assert.deepEqual(state().p,q.p);
   assert.equal(state().elapsed,q.elapsed);
   assert(story.actions.chooseRoad(true));
   const s=state();
   assert.equal(s.mode,'play');assert(s.chart);
   assert.deepEqual([s.id,s.at,s.stock,s.p.x,s.p.z,s.yaw],[q.id,q.at,q.stock,q.p.x,q.p.z,q.yaw]);
   return r
 }
 return {start,play,look,press,tap,walk,reset,state,select,step,dt,pad,find}
}
module.exports=function roam(engine,api){
 const {story}=engine,{localStorage}=api;
 const {start,play,press,tap,walk,reset,state,select,step,dt,pad,find}=pilot(engine,api);
 if(process.env.BRIDGE_CALL){
    const read=()=>story.encounter(),fixed=x=>+x.toFixed(3);
    const delta=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
    const forward=(on,sprint)=>{
       if(pad&&sprint)pad.steer(0,on?-1:0);
       else{press('KeyW',on);if(!pad)press('ShiftLeft',on&&sprint)}
    };
    function still(mode){
       const entered=start();tap('KeyX');step();
       const a=read().bridgeCall;
       assert.equal(state().fork?.id,4);
       assert(a&&!a.answered&&a.answerAt-a.from>.63);
       if(mode==='leave'){tap('KeyX');step();assert.notEqual(state().fork?.id,4)}
       if(mode==='shot'){tap('Fire');step();assert.equal(state().shotCount,1)}
       let look=0,turn=0,watch=0,first=null,last=null,home=0,meters=0,replied=0,after;
       let fired=false,lastTime=0;
       for(let k=0;k*dt<18.8;k++){
          if(mode==='break'&&!fired&&last?.bridgeEar==='walk'){
             tap('Fire');fired=true
          }
          const s=step(),q=read(),reply=q.bridgeCall;
          assert.equal(reply.from,a.from);
          if(!reply.answered)assert(!q.soldiers.some(e=>e.bridgeEar));
          else if(!replied)replied=s.elapsed;
          const all=q.soldiers.filter(e=>e.bridgeEar);
          assert(all.length<=1,'两边都放弃了岗位');
          const e=all[0];
          if(fired&&s.shotCount){assert(!e);break}
          if(mode==='shot'&&replied&&s.elapsed-replied>.88)break;
          if(e){
             assert(reply.answered&&reply.listener===e.id&&!e.aiming);
             // He keeps walking for the sound travel time. Measure
             // the pause from the moment he actually starts listening.
             if(e.bridgeEar==='wait')continue;
             if(!first){first=e;home=e.dir}
             assert.equal(first.id,e.id);
             if(e.bridgeEar==='ear'){assert.equal(e.dir,home);look=Math.max(look,Math.abs(e.bridgeTurn))}
             if(e.bridgeEar!=='back')turn=Math.max(turn,delta(e.dir,home));
             if(last){
                const dx=e.x-last.x,dz=e.z-last.z,d=Math.hypot(dx,dz);
                assert(d<1.74*(s.elapsed-lastTime)+.003);
                if(d>.0001)assert(delta(e.dir,Math.atan2(dx,dz))<.19);
                meters+=d
             }
             if(e.bridgeEar==='watch'){
                assert(delta(e.dir,Math.atan2(reply.x-e.x,reply.z-e.z))<.087);
                watch+=dt
             }
             last=e;lastTime=s.elapsed
          }else if(last){after=q.soldiers.find(e=>e.id===last.id);break}
       }
       assert(replied-entered.elapsed>=a.answerAt-a.from-.068);
       if(mode==='shot'){assert(!first);return}
       if(mode==='break'){assert(fired&&state().shotCount===1);return}
       assert(first&&after&&last);
       console.log('偏头、转身、距离、望桥',first.id,fixed(look),fixed(turn),fixed(meters),fixed(watch));
       assert(look>.34&&turn>.56&&watch>4.73&&meters>10&&meters<12.05);
       assert.equal(state().shotCount,0);assert.equal(state().p.hp,100);
       if(mode!=='leave')tap('KeyX');
       step();assert.notEqual(state().fork?.id,4);
       tap('KeyX');play(1.48);assert.equal(state().fork?.id,4);
       assert.equal(read().bridgeCall.from,a.from);
       assert(!read().soldiers.some(e=>e.bridgeEar))
    }
    function road(kind,sprint=!pad){
       start();
       if(kind==='call')tap('KeyX');
       forward(true,sprint);
       let here=0,person=-1,gate=0,aim=0,meters=0,reply=0;
       for(let i=0;i*dt<18.4;i++){
          const s=step(),q=read(),e=q.soldiers.find(o=>o.id===4);
          if(e?.bridgeEar==='walk')meters+=dt;
          if(q.bridgeCall?.answered)reply++;
          const lead=q.soldiers.find(o=>o.activity==='打手势'||o.activity==='示意停步');
          if(lead&&!here){here=s.p.z;person=lead.id}
          if(!gate&&q.soldiers.some(o=>o.activity==='示意停步'))gate=s.p.z;
          if(!aim&&q.soldiers.some(o=>o.aiming))aim=s.p.z;
          if(kind==='late'&&here&&!q.bridgeCall&&!s.fork)tap('KeyX');
          if(s.p.z<1185.5||s.mode!=='play')break
       }
       forward(false,sprint);
       console.log('进院',sprint?'冲刺':'步行',kind,person,fixed(here),fixed(gate),fixed(aim),fixed(meters),state().p.hp);
       if(kind==='late')assert(!meters&&here);
       if(kind==='call')assert(reply&&meters>2.2);
       return {here,gate,aim}
    }
    for(const mode of process.env.BRIDGE_CALL.split(',')){
      if(mode==='road'||mode==='walking'||mode==='run'){
         const sprint=mode==='road'?!pad:mode==='run';
         const a=road('alone',sprint),b=road('call',sprint);
         assert(a.here&&b.here&&a.here-b.here>6,'没争取到绕行的空当');
         if(mode==='road')road('late',sprint)
      }else if(mode==='ride'){
         start();tap('KeyX');play(.36);
         const d=walk(s=>s.tied,90);
         assert.equal(state().p.hp,100);assert.equal(state().shotCount,0);
         tap('KeyX');play(1.35);assert(state().firstRide&&state().horse.owned);
         console.log('应哨、过门、解缰',fixed(d))
      }else still(mode)
    }
    console.log('PASS 宫门短哨',pad?'触屏':'键鼠',process.env.BRIDGE_CALL);return
 }
 start();tap('KeyX');play(.5);assert.equal(state().fork?.id,4);
 const lake=select(1402,676,'福海');
 assert(lake.edge&&lake.gap>100&&lake.distance>600);assert.equal(state().fork?.id,4);
 tap('Escape');assert(story.actions.chooseRoad(false));assert.equal(state().chart,null);play(.51);
 assert.equal(state().fork?.id,4);
 const aim=process.env.MARK?process.env.MARK.split(',').map(Number):[806,1267];
 const saved=()=>JSON.parse(localStorage.getItem('threeGardens.rider.1860.solo')).slot;
 const priorSlot=saved(),field=select(...aim),d=walk(q=>!q.chart);
 const a=state();
 if(process.env.INTERRUPT){
   assert(a.homeward);
   tap('Escape');assert.equal(state().mode,'pause');
   const replacement=a.p.x>1750?story.actions.previewRoad(398,664,'万方安和'):
     story.actions.previewRoad(2469,308,'狮子林');
   assert(!replacement.next().done);
   story.actions.resume();play(.12);
   assert(!state().chart&&state().fork?.id===4&&state().homeward);
   console.log('返程中改选、取消，接着找桥')
 }
 assert(Math.hypot(a.p.x-field.x,a.p.z-field.z)<3.65);
 assert.equal(a.id,0);assert.equal(a.shotCount,0);assert.equal(a.stock,10);assert(!a.firstRide);
 assert.equal(a.fork?.id,4);
 console.log('去处',field.name,Math.round(d),'米，原地开始，保留东石桥和药袋');
 if(process.env.NOTE){
   const code=process.env.NOTE;
   assert.equal(a.kit.ink,undefined,'did not pause');
   play(.24);assert.equal(state().kit.ink,undefined);
   tap('Escape');play(2.5);assert.equal(state().kit.ink,undefined);
   story.actions.resume();play(12);
   const recorded=state();
   assert.equal(recorded.kit.ink,code,JSON.stringify([recorded.p,recorded.id,recorded.mode,recorded.fork,recorded.combat]));
   const next=saved();
   assert.deepEqual(next,{...priorSlot,pack:{...priorSlot.pack,ink:code}});
   console.log('停步入记，保留路标、时间和伤势',code)
 }
 const back=walk(s=>s.tied);
 const prior=state();assert.equal(prior.stock,10);assert(!prior.firstRide);
 tap('KeyX');play(1.15);const b=state();assert(b.firstRide&&b.horse.owned);
 if(process.env.NOTE){
   const ink=process.env.NOTE;
   assert.equal(b.kit.ink,ink);
   assert.equal(saved().pack.ink,ink);assert.equal(saved().pack.firstRide?.from,0);
   tap('Escape');story.actions.quit();story.actions.continue();story.actions.next();play(1);
   assert.equal(state().kit.ink,ink);assert.equal(state().firstRide?.from,0)
 }
 if(process.env.SADDLE){
   const goal=select(1172,1438);
   tap('KeyX');play(2.6);assert.equal(state().ride,true);
   assert.equal(state().chart?.x,goal.x,'mount lost mark');
   tap('KeyX');play(2.6);
   assert.equal(state().ride,false);assert.equal(state().chart?.x,goal.x,'dismount lost mark');
   console.log('上下马保留',state().chart.name);
   if(process.env.LONGRIDE){
     tap('KeyX');play(2.6);assert.equal(state().ride,true);
     const length=walk(v=>!v.chart);
     const there=play(12);
     assert.equal(there.ride,true);
     assert.ok(Math.hypot(there.p.x-goal.x,there.p.z-goal.z)<4.5);
     assert.equal(there.id,5);
     if(!process.env.NOTE)assert.equal(there.kit.ink,'R1');
     console.log('骑行',Math.round(length),'米，马背停步，保留西行和回哨',there.kit.ink)
   }
 }
 console.log('重回东石桥',Math.round(back),'米，解缰',b.firstRide,'剩余',b.stock,'药子，体力',b.p.hp)
};

module.exports.pilot=pilot;
