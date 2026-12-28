'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
const drill=vm.runInNewContext(source('patrol')+'\nGardenPatrol');
const streets={free:()=>true},nav={clear:()=>true,floor:()=>0,line:()=>true};
// Two steps towards the opening, in every orientation. A rifleman on
// the other side, a pillar, a water's edge or stairs can close the lane.
{
  let count=0;
  for(let j=0;j<64;j++)for(const side of [-1,1]){
     const y=j*Math.PI/32,s=Math.sin(y),c=Math.cos(y),p={x:710,z:1191,y:.08};
     const at=(right,forward)=>({x:p.x+right*c+forward*s,z:p.z+right*s-forward*c,hp:100,clear:true});
     const guest=at(-side*3.46,-.22),sentry=at(side*3.32,-2.46);
     const trySide=(others,ground=nav,wood=streets)=>drill.opening(p,y,guest,[guest,...others],ground,wood);
     assert.equal(trySide([sentry]),side);
     assert.equal(trySide([at(side*3.5,1.9)]),0);
     assert.equal(trySide([sentry],{...nav,clear:()=>false}),0);
     assert.equal(trySide([sentry],{...nav,floor:()=>3.5}),0);
     for(let i=0;i<7;i++){
        let test=0;
        assert.equal(trySide([sentry],nav,{free:()=>test++!==i}),0)
     }
     assert.equal(drill.opening(p,y,at(0,4),[],nav,streets),0);
     assert.equal(drill.opening(p,y,at(-side*6.8,-1),[],nav,streets),0);
     count++
  }
  console.log('绕过回头的守兵',count,'组，遇人、木箱、墙和高差不指路')
}
// A player walks into the file by hand. The same step used for
// forward travel checks both wall and shoulder on the way around.
{
   const e={hp:100,x:0,y:0,z:0};
   for(const x of [-.71,-.48,0,.24,.68])for(const dz of [.016,.04,.064,.104])for(const wall of [-1,1]){
      const p={x,z:1.4,y:0},team=[e,{...e,x:1.8*wall}];
      const move=(x,z)=>{
         if(Math.abs(x)>1.16||drill.shoulderAt(p,x,z,team))return false;
         assert(Math.hypot(p.x-x,p.z-z)<=dz+.0001);
         p.x=x;p.z=z;return true
      };
      let turned=0;
      for(let i=0;i<400&&p.z> -1;i++){
         const q=drill.shoulderAt(p,p.x,p.z-dz,team);
         if(q){
           assert(drill.brushPast(p,q,0,-dz,move));turned++
         }else assert(move(p.x,p.z-dz));
         assert(Math.hypot(p.x,p.z)>.7339)
      }
      assert(turned>0&&p.z<=-1);
      if(x)assert(p.x*x>0)
   }
   const p={x:0,z:.79,y:0};
   assert.equal(drill.shoulderAt(p,0,.699,[e]),e);
   for(const d of [{hp:0},{approach:'waiting'},{retired:true},{y:2.78},{object:true}]){
      assert(!drill.shoulderAt(p,0,.699,[{...e,...d}]))
   }
   p.z=.44;
   assert(!drill.shoulderAt(p,0,.49,[e])&&drill.shoulderAt(p,0,.43,[e]));
   assert(!drill.brushPast(p,e,0,-.1,()=>false));
   assert(drill.brushPast(p,e,0,-.1,x=>x<0))
}
const p={x:1,z:20};
for(const dt of [.016,.04,.078])for(const side of [-1,1]){
 const e={x:0,y:0,z:0,dir:Math.PI,home:[0,0],nextOrder:0,side,hp:100,blocked:0,dist:20,order:'flank'};
 const squad=[e,{x:5,z:5,hp:100,clear:true,alarm:true,warning:1}];
 assert.equal(drill.order(e,squad,1,false),'flank');
 assert.equal(drill.position(e,p,squad,nav,streets,()=>false,'flank'),null);
 const end=drill.position(e,p,squad,nav,streets,()=>true,'flank');
 assert(end&&end.z>0);
 for(const key of ['reload','bash','stun','warning','street']){
   e[key]=1;assert.equal(drill.order(e,squad,1,true),'');e[key]=0
 }
 e.movedUp=true;assert.equal(drill.order(e,squad,1,true),'');
 let turn=0,done=false;
 for(let i=0;i<400&&!done;i++){
   const {x,z}=e;
   done=drill.walk(e,end.x,end.z,end.speed,dt,nav,streets,squad,p);
   const dx=e.x-x,dz=e.z-z,len=Math.hypot(dx,dz);
   if(!len){turn++;continue}
   assert(len<=dt*end.speed+.0001);
   assert((dx*Math.sin(e.dir)+dz*Math.cos(e.dir))/len>.86);
   assert.equal(e.strafe,0)
 }
 assert(turn&&done);assert(Math.hypot(e.x-end.x,e.z-end.z)<.135);
 const {x,z}=e;
 for(let j=0;j<60;j++)drill.walk(e,1,15,3,dt,nav,{free:()=>false},squad,p);
 assert(e.blocked>.8);assert.deepEqual([e.x,e.z,e.move],[x,z,0]);
 e.dist=7;
 const see={visible:true,frontal:true,moving:true,difficulty:1,lit:.97,known:false,gate:true};
 assert(!drill.notice(e,dt,see));
 for(let i=0;i<1/dt;i++)drill.notice(e,dt,see);
 assert(e.notice>.3&&e.notice<.6);
 for(let i=0;i<2/dt;i++)drill.notice(e,dt,{...see,visible:false});
 assert.equal(e.notice,0);
 for(let i=0;i<3/dt;i++)drill.notice(e,dt,see);
 assert.equal(e.notice,1)
}
console.log('守兵先转身再前进，六组步长与方向均未横移。没有射界不换位，受阻不越墙，蹲行离开视线后解除戒备。');

// Losing a lantern slows recognition at medium range only. The other
// guard's proximity matters even when the player isn't moving.
for(const dt of [1/120,1/60,.033,.04,.064,.078]){
 const input={visible:true,frontal:true,moving:true,difficulty:1,lit:.265,known:false,gate:false};
 const watch=(dist,span,changes={})=>{
    const e={dist};
    for(let i=0;i*dt<span;i++)drill.notice(e,dt,{...input,...changes});
    return e
 };
 const dim=watch(5.1,2.12,{shade:1});
 assert.equal(watch(5.1,2.12).notice,1);
 assert(dim.notice>.4&&dim.notice<.58);
 assert.equal(watch(5.1,5.16,{shade:1}).notice,1);
 assert(dim.hadLook>0);
 for(let i=0;i*dt<1.89;i++)drill.notice(dim,dt,{...input,moving:false,shade:1});
 assert.equal(dim.notice,0);
 for(const x of [{known:true},{difficulty:2},{difficulty:0},{visible:false},{frontal:false}]){
    assert.equal(watch(5.1,.48,{...x,shade:1}).notice,watch(5.1,.48,x).notice)
 }
 const close=watch(3.43,1.1,{shade:1,moving:false});
 assert(close.nearGlance>0&&close.notice>.3);
 assert.equal(watch(3.43,.84,{shade:1}).notice,watch(3.43,.84).notice);
 close.dist=4.7;
 for(let i=0;i*dt<.61;i++)drill.notice(close,dt,{...input,shade:1});
 assert(close.nearGlance>0);
 for(let i=0;i*dt<.46;i++)drill.notice(close,dt,{...input,shade:1});
 assert.equal(close.nearGlance,0)
}
console.log('夜岗六种步长，灯下、灯灭后、迎面、背对、停步和让开近身的人。');

// Sight and sound must agree. A report cannot turn a blind corner, or
// move with the player after the signal. Firing interrupts the gesture.
for(const dt of [.016,.04,.078])for(const how of ['pass','shot','stunned','away','smoke','wall','distracted','alert']){
 const source={x:0,z:0,y:0,hp:100,dir:0,dist:31,clear:true,alarm:true,cover:0};
 const mate={x:0,z:8,y:0,hp:100,dir:0,idx:1};
 const rider={x:1,z:31},squad=[source,mate];
 let clear=true;
 const visible=()=>clear;
 assert(!drill.point(source,squad,rider,2,()=>false));
 assert(drill.point(source,squad,rider,2,visible));
 assert(!drill.point(source,squad,rider,2.1,visible));
 rider.x=17;
 const sample=drill.gesture(source,2.4),w={x:0,y:1.1,z:.4};
 sample.hands(1,w);assert(w.x>.25&&w.y>1.36&&w.y<1.8&&w.z>.19&&w.z<.56);
 for(let t=2;t<3.35;t+=dt){
   if(t>2.2){
     if(how==='shot')source.hp=0;
     if(how==='stunned')source.stun=.82;
     if(how==='smoke'||how==='wall')clear=false;
     if(how==='distracted')mate.drawnTo=6;
     if(how==='alert')mate.alarm=true
   }
   drill.relay(squad,t,visible);
   if(how!=='away')drill.attend(mate,t,dt);
   if(t<2.49)assert(!mate.search);
   assert(!mate.move)
 }
 assert.equal(source.signal,null);
 if(how==='pass'){
   assert.deepEqual(Array.from(mate.search),[1,31]);assert(!mate.alarm);
   assert(mate.answerAt>mate.signalledAt);
   assert(Math.cos(mate.dir)<-.7,'failed to face caller');
   assert.equal(drill.activity(mate,3),'支援')
 }else assert(!mate.search,how+' '+dt)
}
console.log('示警 · 听哨转身、传递旧位置、视线受阻、打断和诱离 24 组通过');

// A passing ball is heard by the closest exposed man, not by everyone
// on this street. A clipped shot may have a wall before or beside him.
for(const side of [-1,1]){
 const a={x:0,y:1.24,z:0},b={...a,z:38},e={x:.82*side,z:15,hp:100,dir:0};
 const far={...e,x:1.04*side,z:19};
 const test=(pack,end=b,clear=()=>true,t=9)=>drill.nearMiss(pack,a,end,t,()=>1.24,clear);
 assert.equal(test([e],{...b,z:14.996}),null);
 assert.equal(test([e],b,()=>false),null);
 assert.equal(test([e],{...b,y:5.2}),null);
 assert.equal(test([{...e,x:1.54*side}]),null);
 for(const key of ['giver','disarmed','bash','reload','signal','relief','trace','retreat','stun','fire']){
   assert.equal(test([{...e,[key]:1}]),null)
 }
 assert.equal(test([{...e,departure:0}]),null);
 assert.equal(test([{...e,approach:'waiting'}]),null);
 assert.equal(test([{...e,street:{opened:false}}]),null);
 for(const group of [[far,e],[e,far]]){
   const chosen=test(group);
   assert.equal(chosen.e,e);assert.equal(chosen.side,side);
   assert.equal(test(group,b,(x,y,z,o)=>o===far).e,far)
 }
 e.braveAt=12.46;
 assert.equal(test([e],b,()=>true,10.41),null);
 assert.equal(test([e],b,()=>true,12.47).e,e);
 for(const dt of [.016,.04,.078]){
   const q={...e,duck:{time:9,side},move:1,strafe:.6};
   let down=0;
   for(let t=9;t<=9.8;t+=dt){
     if(!drill.duck(q,t))continue;
     assert.equal(drill.activity(q,t),'低头避弹');
     assert(!q.move&&!q.strafe);
     const f=drill.gesture(q,t);
     assert(f.yaw*side>=0);
     down=Math.max(down,q.stoop)
   }
   assert(!q.duck&&q.hp===100&&down>.77)
 }
}
// Hold the direction of the swing in world space. A later turn of
// the player's camera cannot drag the strike across the road.
for(const heading of [-3.12,-1.56,0,1.6,3.06]){
 const S=Math.sin(heading),C=Math.cos(heading);
 const e={x:15,z:20,dir:heading,bash:.45,trigger:0};
 const at=(f,r)=>({x:e.x+f*S+r*C,z:e.z+f*C-r*S});
 drill.commit(e,at(1.92,0));
 assert(drill.connects(e,at(2.02,0),false));
 assert(!drill.connects(e,at(-.52,0),false));
 assert(!drill.connects(e,at(3.12,0),false));
 for(const side of [-1,1]){
   assert(!drill.connects(e,at(1.97,1.18*side),false));
   assert(drill.connects(e,at(1.97,1.18*side),true))
 }
 drill.recover(e,31,1,false);
 assert(!drill.connects(e,at(1.92,0),true));
 assert(!e.bash&&e.balanceAt>32.1&&e.trigger>2&&e.nextOrder>=e.balanceAt)
}
// A patrol glances down the lane while walking through the midpoint.
// The proper end post still has to look up and down the road.
for(const dt of [.016,.04,.078]){
 const home=[0,0],patrol=[[-3,0],home,[3,0],home];
 const e={x:0,z:0,y:0,watch:0,pattern:.84,sweep:.16,idx:0,order:'scout',
    hp:100,dir:Math.PI/2,direction:1,patrol,home,scan:0,blocked:0};
 const walk=(m,x,z,speed,dt)=>drill.walk(m,x,z,speed,dt,nav,streets,[m],p);
 let pass=0,look=0,rest=0;
 for(let j=0;j*dt<4;j++){
    const t=j*dt;drill.circuit(e,t,dt,walk,false);
    if(!j)assert(e.scan<=t&&e.direction===2);
    if(e.move&&e.x>0&&e.x<1.5){
      assert(Math.sin(e.dir)>.98&&e.strafe===0);
      if(Math.abs(e.beatYaw)>.34)look++;
      pass++
    }
    if(!e.move&&e.x>2.8)rest++
 }
 assert(pass>6&&look>4&&rest>4)
}
console.log('巡哨 · 过岗看路、擦身避弹、隔墙、回身、出手与收势通过');

// One man addresses the traveller. The order to point to a comrade,
// permission to approach and permission to fire cannot stand in for it.
let stops=0,replies=0,closeDoor=0;
for(const dt of [.008,.016,.04,.064,.078,.1])for(const side of [-1,1]){
 const start=()=>{
    const man=(n,x)=>({idx:n,number:n*2,hp:100,side:n?-side:side,x,z:0,y:.18,dir:0,dist:22,
       clear:true,alarm:true,cover:.05,trigger:4.7,raisedAt:1,firstSpan:4.7,pattern:1.7*n});
    const a=man(0,0),b=man(1,side*4.7),c=man(2,side*-4.7);
    const task={},team=[a,b,c],user={x:0,z:22};
    let time=1,calls=0;
    const talk=(t,more={})=>{
       for(let i=0;dt*i<t-1e-6;i++){
          drill.hail(task,team,time,dt,{p:user,quiet:true,still:true,low:false,
             see:e=>e!==c,visible:()=>true,call:e=>{calls++;assert.equal(e,a)},...more});
          time+=dt
       }
    };
    return {a,b,c,task,talk,team,user,get calls(){return calls},get t(){return time}}
 };
 {
    const q=start(),{talk,a,b,c,task}=q;
    talk(.61,{still:false,low:true,settling:true});
    assert(a.gateSign.waiting&&b.gateSign.waiting&&!c.gateSign);
    assert(!task.gateCall.wait&&!task.gateCall.pass);
    talk(.23,{still:false,low:false,settling:false});
    assert(!a.gateSign.waiting&&!b.gateSign.waiting);
    talk(.25,{still:true,low:true});
    assert(!task.gateCall.pass);
    a.sighted={x:0,y:.88,z:20};
    talk(.19,{still:false,low:true,settling:true});
    assert(task.gateCall.done&&!a.gateSign&&!b.gateSign)
 }
 for(const what of ['step','back','aim','rush','lure','dark','haze','hit','cock','fire','swivel']){
    const q=start(),{a,b,c,talk,user}=q;
    talk(.45);
    assert.equal(q.calls,1);
    assert(a.gateSign.giving&&!b.gateSign.giving&&!c.gateSign);
    assert.equal(drill.activity(a,q.t),'示意停步');
    assert.equal(drill.activity(b,q.t),'等手势');
    const work=drill.gesture(a,q.t);
    assert(work?.point>.9&&work.sweep<.05);
    const wrist={x:0,y:1,z:0};
    work.hands(1,wrist);assert(wrist.y>=1.65&&wrist.x>.35);
    assert(Math.sign(drill.gesture(b,q.t).yaw)===-side);
    assert(drill.fileLift(a,q.t)<.12);
    if(what==='step'||what==='back'){
       const back=what==='back';
       talk(.37,{low:!back});assert.equal(a.gateSign.elapsed,-1);
       if(back)user.z+=1.7;
       talk(.91,{low:!back});
       assert(a.gateSign.elapsed>.68&&a.gateSign.back===back);
       assert.equal(drill.activity(a,q.t),back?'示意退后':'示意靠边');
       assert(!c.gateSign);
       const point=drill.gesture(a,q.t),hand={x:0,y:1,z:0};
       point.hands(1,hand);
       assert(hand.y<1.5&&(back?hand.z>.44:hand.x>.54));
       talk(.43,{low:!back});assert(b.gateSign.low<.06);
       if(back)user.z-=1.3;
       talk(.21)
    }else{
       if(what==='rush'){talk(.73,{low:true,still:false});assert.equal(a.gateSign.elapsed,-1);user.z=7}
       if(what==='lure')a.drawnTo=13;
       if(what==='dark')a.clear=false;
       if(what==='hit')a.stun=.8;
       if(what==='cock')a.sighted={};
       if(what==='fire')b.fire=1;
       if(what==='swivel')a.dir=Math.PI;
       talk(.65,{low:true,quiet:what!=='aim',...(what==='haze'?{see:()=>false}:{})})
    }
    assert(q.task.gateCall.done&&!q.team.some(e=>e.gateSign),what);
    talk(1,{low:true});
    assert.equal(q.calls,1);stops++
 }
 // In the first file an upright traveller can show his left palm.
 // Ignore a late response to a man who cannot see it. A lost answer
 // never passes to the guard at the next opening in the wall.
 for(const choice of ['walk','end','turn','sight','smoke','ally','attack','close','wall']){
    const q=start(),{task,talk,a,b,c,user}=q;
    talk(choice==='end'?5.39:.52);
    assert(a.gateSign.giving);
    task.gateCall.offered=q.t;
    talk(.28,{still:false});
    assert(a.gateSign.answered&&a.gateSign.waiting&&a.gateSign.elapsed<0);
    if(choice==='walk'||choice==='end'){
       user.z-=1.05;talk(.56,{still:false});
       assert(task.gateCall.pass&&!task.gateCall.done&&!task.gateCall.back);
       assert(a.gateSign.elapsed>.18&&b.gateSign.elapsed>.18&&!c.gateSign);
       assert.equal(drill.activity(a,q.t),'示意靠边');
       assert(drill.gesture(a,q.t).gaze>.19);
       talk(1.83,{still:false});
       assert(a.gateSign.answered&&a.gateSign.elapsed>2&&!b.gateSign.waiting);
       talk(.3,{quiet:false})
    }else{
       if(choice==='turn')a.dir=Math.PI;
       if(choice==='sight')a.sighted={};
       if(choice==='ally')b.fire=.19;
       if(choice==='wall')a.clear=false;
       if(choice==='close')user.z=6;
       talk(.75,{still:false,quiet:choice!=='attack',...(choice==='smoke'?{see:()=>false}:{})});
       assert(!task.gateCall.pass)
    }
    assert(task.gateCall.done&&!q.team.some(e=>e.gateSign));
    assert.equal(q.calls,1);replies++
 }
 // A man at the jamb reacted to the bronze. A patrolman passing the
 // same spot, or a man behind another door, cannot give the signal.
 for(const choice of ['slow','answer','rush','blocked','past','away','behind','aim','warn','turn','down','gun','draw','low','lost','blind','touch','peer','wall','early']){
   const q=start(),{a,b,c,talk,task,user}=q;
   user.z=a.dist=3.2;user.speed=1.54;
   a.alarm=b.alarm=c.alarm=false;a.answeredDoor=4.2;
   b.z=c.z=-15;
   const show={still:false,low:true,visible:()=>choice!=='peer'};
   if(choice==='blocked')a.clear=false;
   if(choice==='past')a.answeredDoor=.95;
   if(choice==='away')a.dist=5.74;
   if(choice==='behind')a.dir=Math.PI;
   if(choice==='early')a.doorStep={};
   if(choice==='warn')b.warning=.76;
   if(choice==='draw')a.drawnTo=2;
   if(choice==='down')a.stun=.35;
   if(choice==='wall')show.see=e=>e!==a;
   talk(.31,{...show,low:choice!=='answer'});
   if(!['slow','answer','rush','aim','turn','gun','low','lost','blind','touch','peer'].includes(choice)){
     assert(!task.gateCall,choice);closeDoor++;continue
   }
   assert(a.gateSign?.atDoor&&a.gateSign.giving&&a.gateSign.elapsed<0,choice);
   if(choice==='answer'){
      task.gateCall.offered=q.t;show.low=false
   }
   if(choice==='rush')user.speed=3.41;
   if(choice==='aim')show.quiet=false;
   if(choice==='turn')a.dir=Math.PI;
   if(choice==='gun')a.sighted={};
   if(choice==='lost')a.clear=false;
   if(choice==='blind')show.see=()=>false;
   if(choice==='touch')user.z=a.dist=.71;
   talk(.67,show);
   if(['slow','answer','low','peer'].includes(choice)){
     assert(task.gateCall?.pass&&!task.gateCall.done,choice);
     assert(a.gateSign.elapsed>0&&drill.gesture(a,q.t));
     assert(!c.gateSign);assert.equal(!!b.gateSign,choice!=='peer');
     user.z=a.dist=1.13;talk(.43,show);assert(!task.gateCall.done);
     if(choice==='low')show.low=false;
     else show.quiet=false;
     talk(.23,show)
   }else{
     if(choice==='rush')talk(4,show);
     assert(!task.gateCall?.pass,choice)
   }
   assert(task.gateCall.done&&!q.team.some(e=>e.gateSign),choice);
   assert.equal(q.calls,1);closeDoor++
 }
 // Come back to the man who took the cloth. A second man may hear
 // his voice from beyond a wall, but cannot see the knot there.
 for(const test of ['walk','hidden','light','run','far','turned','gun','shot','lost',
     'smoke','blocked','other','back','fire','wait','retreat','gone','reload']){
    const {a,b,c,team,user}=start();
    const q={id:0};let calls=0,time=3;
    user.speed=2.19;
    b.z=1;
    if(test==='hidden')a.clear=false;
    if(test==='turned')a.dir=Math.PI;
    if(test==='run')user.speed=4;
    if(test==='far')a.dist=38;
    if(test==='gun')a.sighted={};
    if(test==='shot')b.sighted={};
    if(test==='other')b.warning=.38;
    if(test==='back')b.dir=Math.atan2(a.x-b.x,a.z-b.z)+Math.PI;
    if(test==='gone')a.departure=0;
    if(test==='reload')a.reload=.5;
    const cfg={p:user,quiet:true,light:test==='light'?.3:.735,
       see:e=>e!==c&&(e!==a||test!=='smoke'),visible:(e,o)=>e===b&&o===a&&test!=='blocked',
       call:e=>{assert.equal(e,a);calls++}};
    const tick=t=>{
       for(let j=0;j*dt<t-.00001;j++){
          drill.reunion(q,team,time,dt,cfg);time+=dt
       }
    };
    tick(.69);
    if(['hidden','light','run','far','turned','gun','smoke','gone','reload'].includes(test)){
       assert.equal(calls,0,test);assert(!team.some(e=>e.gateSign));continue
    }
    assert.equal(calls,1);assert(a.gateSign?.thread&&a.gateSign.giving&&!c.gateSign);
    assert.equal(drill.activity(a,time),'抬起布结');
    const hand={x:0,y:1,z:.2},first=drill.gesture(a,time);
    first.hands(1,hand);assert(first.offer&&hand.y>1.32&&hand.x<.31);
    tick(.98);
    assert.equal(!!b.gateSign,!['shot','blocked','other','back'].includes(test),test);
    assert.equal(drill.activity(a,time),'点头让行');
    const turn=drill.gesture(a,time);turn.hands(1,hand);assert(hand.x>.54);
    if(test==='lost'||test==='wait'){
       if(test==='lost'){
          a.clear=false;tick(1.3);
          assert(!a.gateSign&&b.gateSign);
          a.clear=true
       }
       tick(25);
       assert(!q.done&&a.gateSign&&b.gateSign);
       assert.equal(drill.activity(a,time),'守着门口');
       user.z=a.dist=4.83;a.dir=Math.PI;tick(.49);assert(q.near==null);
       a.dir=0;a.clear=false;tick(.48);assert(!a.gateSign);
       a.clear=true;tick(.91);
       const shown=q.near;
       assert.equal(drill.activity(a,time),'抚着布结');
       const again=drill.gesture(a,time);
       const wrist={x:0,y:0,z:0};again.hands(1,wrist);
       assert(again.point>.97&&again.gaze>.21&&wrist.y>1.21&&wrist.y<1.26&&wrist.z>.26&&again.overHeart>.97);
       assert.equal(drill.activity(b,time),'放低枪口');
       tick(1.59);user.z=a.dist=18;tick(.51);user.z=a.dist=4.3;tick(1.36);
       assert.equal(q.near,shown);assert.equal(drill.activity(a,time),'守着门口');
       cfg.quiet=false
    }
    else if(test==='retreat')user.speed=5;
    else cfg.quiet=false;
    tick(.26);
    assert(!team.some(e=>e.gateSign)&&q.done);
    cfg.quiet=true;user.speed=0;a.clear=true;tick(1);
    assert.equal(calls,1);assert(!a.gateSign)
 }
 const {a,b,task,talk}=start();
 a.signal={};b.alarm=false;
 talk(.36,{low:true});assert(!task.gateCall);
 a.signal=null;a.clear=false;
 talk(.81,{low:true});assert(!task.gateCall);
 a.clear=true;a.warning=1;
 talk(.48,{low:true});assert(!task.gateCall&&drill.fileLift(a,3)===1);
 a.warning=0;
 const depths=[];
 for(let t=0;t<=3;t+=dt){
   a.trigger=4.7-t;depths.push(drill.fileLift(a,t+1))
 }
 assert(depths[0]<.19&&depths.at(-1)>.59)
}
console.log('回敲后',closeDoor,'组，低头、举手、直冲、惊动、遮挡、转身与擦肩');
console.log('门内',stops,'组手势，拦路、放低枪、转身、烟和枪机已锁住时的反应通过');

console.log('举手',replies,'组，行走、迟答、遮挡、烟幕、失去视线与中断通过');

{
 // Hold the barrel for a living person on this segment. Turn the
 // whole scene to test the diagonal, not just a north-facing musket.
 let probes=0;
 const shifts=[0,.35,-.51,.59,-.65,.8,3.1];
 for(const n of [5,11,22,38])for(let i=0;i<24;i++){
    const a=Math.PI*i/12,s=Math.sin(a),c=Math.cos(a);
    const mark=(u,v,y=0)=>({x:1184.75+u*s+v*c,y,z:622.125+u*c-v*s});
    const e={...mark(0,0),number:2,hp:100,warning:1.4},p=mark(n,0);
    const body={...mark(n*.5,0),number:4,hp:100};
    const check=(q,yes,top=1.46)=>{
       const o={...body,...q};
       assert.equal(drill.crossingMan(e,[e,o],p,top),yes?o:null,[n,a,JSON.stringify(q)]);
       probes++
    };
    for(const d of shifts)check(mark(n*.62,d),Math.abs(d)<.563);
    for(const patch of [{hp:0},{retired:true},{approach:'waiting'},mark(-1,0),mark(n+1,0),mark(1.55,0,2.3),mark(1.55,0,-1.36)])
       check(patch,false);
    check(mark(n*.6,0,-.3),true);
    check(mark(n*.6,0,-.3),false,4.9);
    check(mark(n*.6,0,-.3),false,-2.1);
    check({knee:1,y:-.2},false);
    const other={...body,...mark(n*.28,0),number:0};
    assert.equal(drill.crossingMan(e,[e,body,other],p,1.44),other);
    assert.equal(drill.crossingMan(e,[other,e,body],p,1.44),other);
    assert.equal(drill.fileLift(e,0),1);
    e.checkLane={who:4};
    assert(drill.fileLift(e,1)<.12);
    for(const d of shifts)check(mark(n*.62,d),Math.abs(d)<.69);
    check({...mark(n*.3,.61),number:7},false);
    assert.equal(drill.activity(e,.5),'收枪让人')
 }
 console.log('枪路',probes,'例。横穿、身后、叠站、错层、蹲下、留肩与重新抬枪')
}

{
  const free={warning:1.09,clear:true,hp:100},crossed={...free,warning:.47,checkLane:{who:0}};
  for(const list of [[free,crossed],[crossed,free]]){
     assert.equal(drill.nextGun(list),free);
     for(const state of [{hp:0},{clear:false},{stun:1},{warning:0}]){
        const a={...free,...state};
        assert.equal(drill.nextGun([a,crossed]),crossed);
        assert.equal(drill.nextGun([crossed,a]),crossed)
     }
  }
  assert.equal(drill.nextGun([crossed]),crossed);
  assert.equal(drill.nextGun([]),null)
}

// Friendly gunfire is a direction, never a target. Check both sides,
// a recent report followed by running, a quiet crossing and a lure.
{
   const post=()=>({hp:100,east:true,dir:-1.57,move:1,strafe:.5,pace:2.5,x:690,z:1173,
      warning:0,alarm:false,approach:'screened'});
   const shot={...post(),x:691,z:1192};
   for(const dt of [.008,.016,.033,.04,.064,.09]){
      for(const side of [-1,1]){
         const man=post(),noise={...shot,x:man.x+9*side};
         const q={x:man.x-5*side,z:1180,speed:4.86};
         assert(!drill.rushPast(man,q,1));
         drill.reportAcross([noise,man],noise,1);
         assert(man.listenAcross&&!noise.listenAcross);
         assert(!drill.listenAcross(man,1.06,dt));
         const bearing=Math.atan2(noise.x-man.x,noise.z-man.z);
         noise.x+=18;noise.z-=22;
         for(let age=.34;age<1.44;age+=dt){
            const a=man.dir;
            assert(drill.listenAcross(man,1+age,dt));
            assert(Math.abs(man.dir-a)<=3.52*dt+.00001);
            assert(!man.alarm&&!man.warning&&!man.move&&!man.strafe&&!man.pace)
         }
         assert.equal(drill.activity(man,2.21),'回望枪声');
         assert(Math.cos(man.dir-bearing)>.997&&!drill.listenAcross(man,2.7,dt));
         assert(!drill.rushPast(man,{...q,speed:2.34},3));
         assert(!drill.rushPast(man,{...q,z:1185},3));
         assert(drill.rushPast(man,q,3));
         const to=Math.atan2(q.x-man.x,q.z-man.z);
         q.x=man.x; q.z=man.z-6;
         assert(!drill.rushPast(man,q,3.61));
         for(let time=3.14;time<4.45;time+=dt)assert(drill.listenAcross(man,time,dt));
         assert(Math.cos(man.dir-to)>.997&&!man.alarm&&!man.move);
         assert.equal(drill.activity(man,4.03),'听脚步');
         assert(!drill.listenAcross(man,4.51,dt));
         assert(!drill.rushPast(man,q,4.73));
         assert(!drill.rushPast(man,q,13));
         assert.equal(man.x,690);assert.equal(man.z,1173)
      }
   }
   for(const tag of [{alarm:true},{east:false},{z:1150},{hp:0},{reload:1},{departure:0},
       {drawnTo:8},{warning:.31},{signal:true},{trace:true},{alertUntil:18},{tarry:true}]){
      const guard={...post(),...tag};
      drill.reportAcross([shot,guard],shot,1);
      assert(!guard.listenAcross)
   }
   const guard=post();
   drill.reportAcross([shot,guard],shot,1);guard.alarm=true;
   assert(!drill.listenAcross(guard,1.8,.04));
   assert(!guard.listenAcross);
   console.log('东朝房听同伴开枪，再听近处急跑。左右两侧、六组时步、十二种有事在身，听声不认人。')
}

{
 // A pair in a narrow doorway. After abandoning one blocked aim the
 // sentry must not cock a second time between two passing shoulders.
 let rows=0,steps=0;
 for(let k=0;k<32;k++)for(const dt of [.008,.016,.027,.04,.064,.078]){
    const angle=k*Math.PI/16,s=Math.sin(angle),c=Math.cos(angle);
    const pos=(f,l)=>({x:514+f*s+l*c,z:318+f*c-l*s,y:0});
    const g={...pos(0,0),hp:100,number:4,clear:true,alarm:true,dist:16};
    const p=pos(16,0),a={...pos(2.41,.31),hp:100,number:0};
    const b={...pos(4.12,1.2),hp:100,number:2},all=[g,b,a];
    drill.shoulderArms(g,all,p,1.46,1.53,3);
    assert.equal(g.checkLane?.who,0);
    assert.equal(drill.activity(g,3),'收枪让人');
    assert.equal(drill.fileLift(g,3),.08);
    g.waitForLane={who:g.checkLane.who,open:null};
    g.checkLane=null;g.warning=0;g.trigger=1.35;
    let now=4.3;
    const beat=()=>{
       g.trigger-=dt;now+=dt;
       drill.waitForLane(g,all,p,1.46,now);
       if(g.waitForLane){
          assert.equal(g.warning,0);
          assert(g.trigger>=1.35);
          assert.equal(drill.nextGun(all),null);
          assert.equal(drill.activity(g,now),'收枪让人');
          assert.equal(drill.fileLift(g,now),.08)
       }
       steps++
    };
    for(let t=0;t<1.8;t+=dt){
       Object.assign(a,pos(2.41,.60+.075*Math.sin(39*t)));
       beat();assert.equal(g.waitForLane?.who,0)
    }
    Object.assign(a,pos(2.41,.99));
    beat();assert(g.waitForLane?.open);
    Object.assign(b,pos(4.12,.33));beat();
    assert.equal(g.waitForLane?.who,2);
    assert.equal(g.waitForLane.open,null);
    const removed=[{hp:0},{retired:true},pos(-1.25,0),pos(5,.9)];
    Object.assign(b,removed[k%removed.length]);
    beat();
    const clear=now;
    while(g.waitForLane&&now-clear<1)beat();
    assert(now-clear>=.22&&now-clear<.22+dt+1e-8);
    drill.shoulderArms(g,all,p,1.46,1.53,now);
    assert(!g.checkLane&&g.warning===1.53&&g.trigger===1.53);
    assert.equal(drill.activity(g,now),'瞄准');
    for(const patch of [{alarm:false},{clear:false},{dist:2.99},{hp:0},{retired:true},{disarmed:true},{reload:1},{stun:1},{departure:0}]){
       const x={...g,...patch,waitForLane:{who:0,open:null}};
       drill.waitForLane(x,all,p,1.46,now);
       assert.equal(x.waitForLane,null)
    }
    rows++
 }
 console.log('门内两人相继走过，首帧收枪、留肩、稳住后再抬枪',rows,'组',steps,'帧')
}

// The raised hand and the point under watch are both in view. Glance
// once, earlier than the warning, with no simulated footwork or shot.
{
 let cases=0,steps=0;
 for(const dt of [.008,.016,.04,.064,.078,.1])for(const side of [-1,1])
 for(const why of ['wait','both','gate','wall','edge','palm','smoke','advance','step','knee','shot','fire','warning','close','lost','door','rescue','mount']){
    const man=(number,x,z,dir)=>({number,idx:number/2,dir,x:x*side,z,side:side*(number?-1:1),hp:100,
       dist:Math.hypot(x,26.7-z),clear:true,alarm:true,trigger:4.7,firstSpan:4.7,pattern:.32,raisedAt:1});
    const a=man(0,-3.6,0,.134*side),b=man(2,3.6,0,-.134*side),c=man(4,1.2,-4.7,0);
    b.order='support';
    const team=[a,b,c],task={},p={x:0,z:26.7};
    const doors=[-21,21].map(x=>({approach:[[x,22],[x,17.7]]}));
    if(why==='edge')for(const g of doors)g.approach[1][1]=-18;
    if(why==='door'){p.z=3.3;a.dist=4.89;a.answeredDoor=9}
    if(why==='rescue')b.buddy={};
    if(why==='mount')b.move=1;
    const before=team.map(e=>[e.x,e.z,e.dir,e.trigger]);
    let calls=0,most=0,looks=0,times=0,top=0;
    for(let now=1;now<7;now+=dt){
       const started=now>=3.33;
       if(started){
          if(why==='palm'&&task.gateCall.offered==null)task.gateCall.offered=now;
          if(why==='warning')b.warning=1;
          if(why==='step')b.gait=1;
          if(why==='shot')a.sighted={};
          if(why==='fire')b.fire=1;
          if(why==='close')b.dist=5;
       }
       const see=e=>e!==c||why==='both',seen=(e,lead)=>lead===a&&why!=='wall'&&!(started&&why==='lost');
       const clear=(e,gate)=>Math.sign(gate.x)===side&&why!=='gate'&&!(started&&why==='smoke');
       drill.hail(task,team,now,dt,{p,quiet:true,low:started&&why==='knee',still:!(started&&why==='advance'),
          see,visible:seen,call:lead=>{assert.equal(lead,a);calls++}});
       const prev=Math.abs(b.guardDoor||0);
       drill.watchDoor(task,team,now,dt,doors,seen,clear);
       const yaw=b.guardDoor||0;
       assert(!a.guardDoor&&!c.guardDoor,why);
       if(yaw&&!prev)times++;
       if(yaw){
          assert(now>2.23&&now<4.65&&yaw*side>0&&yaw*side<=.92,why);
          assert.equal(task.gateCall.keeper.id,2);
          const job=drill.gesture(b,now);
          assert.equal(job.sentry,yaw);
          const gun={position:{x:0,y:0},rotation:{x:0,y:0}};
          job(gun);
          assert(gun.rotation.y*side>0&&gun.position.y<0);
          if(Math.abs(yaw)>.17&&b.gateSign?.waiting){
             assert.equal(drill.activity(b,now),'看守小门');
             assert.equal(drill.fileLift(b,now),.22)
          }
          if(Math.abs(yaw)>.8){assert(job.yaw*side>.49);top++}
          if(started)looks++;
          most=Math.max(most,Math.abs(yaw))
       }
       if(started&&['warning','fire','step','close'].includes(why))assert.equal(yaw,0);
       if(why==='wait'||why==='both')assert(Math.abs(Math.abs(yaw)-prev)<=dt*3.241);
       if(now>3.91&&why!=='both'&&why!=='wait')assert.equal(yaw,0,why);
       assert(team.every((e,i)=>e.x===before[i][0]&&e.z===before[i][1]&&e.dir===before[i][2]&&e.trigger===before[i][3]));
       steps++
    }
    assert.equal(calls,1);
    if(['gate','wall','edge','door','mount','rescue'].includes(why))assert.equal(most,0,why);
    else {assert(most>.83&&top&&times===1,why);if(why==='wait'||why==='both')assert(looks>4)}
    cases++
 }
 console.log('宫门看守 · 两侧、交接、举手、抬枪、墙与烟',cases,'组',steps,'帧，脚不挪位，出手时间不变')
}

// Exact post layout at the gate. Use the same slab projection as a shot.
{
 const factory=vm.runInNewContext(source('streets')+'\nmakeStreets');
 let total=0;
 for(const side of [-1,1])for(const view of ['clear','inside','outside','timber','down','blind','covered']){
    const court=factory({Group:class{}},{add(){}});
    const z=side===1?1197:1202;
    const post={player:true,x:669+side*3.3,z,c:1,s:0,side,fell:view==='down'};
    const sign=giving=>({giving,waiting:true,age:1.97,elapsed:-1,reply:0});
    const man=(n,x)=>({number:n,x,z:1185,dir:n?-.1336*side:.1336*side,hp:100,alarm:true,dist:27,
       clear:true,gateSign:sign(!n),idx:n/2,side:n?-side:side});
    const a=man(0,669-3.5965*side),b=man(2,669+3.5965*side);
    const task={gateCall:{from:0}};
    if(['timber','down','blind','covered'].includes(view)){
       court.place({x:669+side*4.48,y:.78,z:1185.98,c:1,s:0,w:view==='covered'?.98:.58,h:.81,d:.41})
    }
    court.place({x:post.x,y:.78,z,c:1,s:0,w:.58,h:.81,d:.41});
    const clear=(e,g)=>{
       if(view==='blind'||(view==='inside'||view==='outside')&&g.x!==669+side*(view==='inside'?19.93:22.07))return false;
       const d=Math.hypot(e.x-g.x,e.z-g.z,1.43-1.2);
       return court.reach({x:e.x,z:e.z,y:1.43},{...g,y:1.2},d)>=d-.045
    };
    for(let i=0;i<55;i++)drill.watchDoor(task,[a,b],i*.04,.04,[{approach:[[669+side*21,1202.7]]}],()=>true,clear,[post]);
    if(['blind','down','covered'].includes(view))assert(!b.guardDoor&&task.gateCall.keeper==null,view);
    else{
       assert(b.guardDoor*side>.19&&task.gateCall.keeper.id===b.number,view+' '+side);
       assert.equal(drill.activity(b,2.16),view==='timber'?'守着缺口':'看守小门');
       assert(clear(b,task.gateCall.keeper.gate));
       assert.equal(!!b.guardPost,view==='timber')
    }
    total++
 }
 console.log('大宫门原位 · 望门、望门边、木障遮住小门就守缺口、无视野不接应',total,'组')
}
