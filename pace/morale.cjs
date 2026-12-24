'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=['patrol','mercy','memory','checkpoints'].map(name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8')).join('\n');
const {patrol,m,read,pack}=vm.runInNewContext(src+
  '\n;({patrol:GardenPatrol,m:GardenMercy,read:validGardenRecord,pack:gardenRecord})');
const {hypot,PI,sin,cos}=Math;
const clean=pack();
assert(read(clean));assert(!m.page(clean));
for(const ids of [null,[],{},'0',[0,0],[2,3],[1],[-2],[1.5],[128],[0,130],[NaN],[211*256]]){
  assert(!read({...clean,disarmed:ids}))
}
for(const id of [0,2,4,6,256,768]){
 const kit={...clean,disarmed:[id],salvaged:5,improved:true,reserve:15};
 assert(read(kit));assert(!read({...kit,salvaged:7}));
 assert.match(m.page(kit).words,/袖口|掌心/);
 const after={...kit,fallen:[id+1],witness:[null]};
 assert(read(after));assert(!read({...after,salvaged:7}),'一人不能提供两份补给');
 assert.match(m.page(after).words,/枪响/);
 assert(read({...after,fallen:[id+3],salvaged:11}))
}
const seen=()=>true;
const nav={clear:()=>true,floor:()=>0},streets={free:()=>true};
let cases=0,steps=0,turns=0,poses=0;
for(const dt of [1/15,1/25,1/60,1/120])for(let k=0;k<16;k++)for(const side of [-1,1]){
  const dir=k*PI/8,d=2.25;
  const p={x:d*sin(dir),z:d*cos(dir)};
  const man=()=>({hp:100,alarm:true,clear:true,dir,dist:d,side,x:0,y:0,z:0,
    fired:4,reload:5,fire:0,blocked:0,trigger:1.4,cover:0});
  for(const level of [0,1,2]){
    const prior=[4.6,3.57,1.26][level];
    const ground={id:0,number:14,landed:true,x:p.x+.81*side*cos(dir),z:p.z-.81*side*sin(dir)};
    const witness=(extra={})=>({...man(),tarry:{from:5,yielded:0,wait:prior,signalman:true,side},...extra});
    const observe=(e,drop=ground,who=p,quiet=true)=>{
       for(let i=1;i<=Math.floor(2/dt);i++)m.waitForGrip(e,who,drop,dt,5+i*dt,level,quiet);
       return e
    };
    const respond=observe(witness()),t=respond.tarry;
    if(level===2){
       assert.equal(t.wait,prior);assert.equal(m.grace(t,7),0);continue
    }
    assert.equal(t.weapon,ground.number);
    assert(m.grace(t,7)>5);assert(t.granted>=6.32&&t.granted<=6.32+dt+1e-7);
    const when=t.granted+.74;
    assert.equal(patrol.activity(respond,when),'示意快走');
    const pose=m.gesture(respond,when),left={x:.11,y:1,z:.33},right={x:-.11,y:1,z:.42};
    assert(pose.stay&&pose.point>.96);
    pose.hands(1,left);pose.hands(-1,right);
    assert(left.x>.23&&left.y<1.25&&left.z>.44);
    assert.deepEqual(right,{x:-.11,y:1,z:.42});
    const until=t.from+t.wait;
    assert.equal(patrol.activity({...respond,reload:0},until-1.1),'准备抬枪');
    assert.equal(m.grace(t,until),0);
    for(const extra of [{clear:false},{dir:dir+PI},{tarry:{from:5,wait:prior}},
          {tarry:{from:5,wait:prior,yielded:6}},{tarry:null}]){
       const w=observe(witness(extra));assert.equal(m.grace(w.tarry,7),0)
    }
    for(const drop of [{...ground,id:9},{...ground,landed:false},{...ground,z:p.z+11},null]){
       assert.equal(m.grace(observe(witness(),drop).tarry,7),0)
    }
    assert.equal(m.grace(observe(witness(),ground,p,false).tarry,7),0);
    m.broughtAway([respond],{...ground,number:12},until-.2);
    assert.equal(t.received,undefined);assert.equal(t.from+t.wait,until);
    m.broughtAway([respond],ground,until-.2);
    assert.equal(t.received,until-.2);
    assert(Math.abs(m.grace(t,until-.2)-2.18)<1e-7);
    m.broughtAway([respond],ground,until+.9);
    assert.equal(t.received,until-.2);
    m.waitForGrip(respond,p,null,dt,until+.99,level,false);
    assert(t.ended);assert.equal(m.grace(t,until+.99),0);
    m.waitForGrip(respond,p,ground,dt,until+1,level,true);
    assert.equal(t.wait,prior);
    const next=observe(witness());next.tarry.signalman=false;next.tarry.second=true;
    const spot=until-.52;
    m.withinReach(next,p,{...ground,number:0},spot,level);
    assert.equal(next.tarry.readAt,undefined);
    m.withinReach(next,p,ground,spot,level);
    assert(m.grace(next.tarry,spot)>4.74);
    assert.equal(next.tarry.readAt,spot);assert(next.tarry.stillUp>.65);
    m.withinReach(next,p,ground,spot+1,level);
    assert.equal(next.tarry.readAt,spot);
    assert(m.gesture(next,spot+.61).stay);
    assert.equal(patrol.activity(next,spot+.51),'示意快走');
    const gone=next.tarry.from+next.tarry.wait;
    m.broughtAway([next],ground,gone+.01);
    assert.equal(next.tarry.received,undefined);
    const unseen=observe(witness());
    unseen.dir+=PI;
    m.withinReach(unseen,p,ground,spot,level);
    assert.equal(unseen.tarry.readAt,undefined);
    m.waitForGrip(unseen,p,ground,dt,spot,level,false);
    assert(!unseen.tarry.ended);
    const other=observe(witness());other.clear=false;
    m.broughtAway([other],ground,until-.2);
    assert.equal(other.tarry.received,undefined)
  }
  const o={...man(),reload:0,x:1.44*cos(dir),z:-1.44*sin(dir)};
  const q=man();
  assert(m.exposed(q));assert(!m.exposed({...q,clear:false}));
  assert(m.cover(q,[q,o],p,seen));assert(!m.cover(q,[q,o],p,()=>false));
  for(const change of [{alarm:false},{reload:2},{hp:0},{stun:.3},{clear:false},{dir:dir+PI}]){
     assert(!m.cover(q,[q,{...o,...change}],p,seen))
  }
  for(const level of [0,1,2]){
    const b=man();b.doubt=.249;
    assert(!m.answering(b,level));
    b.doubt=.25;assert(m.answering(b,level));
    const boundary={...b,helpLook:{delay:.19},doubt:0};
    for(let j=0;j<11;j++)boundary.doubt+=.04;
    assert(m.ready(boundary)&&m.answering(boundary,level));
    assert.equal(m.lifted(boundary),1);
    assert.equal(patrol.activity(boundary,10),'犹豫');
    b.doubt+=.97;assert(m.answering(b,level));
    b.doubt=1.82;assert.equal(m.answering(b,level),level!==2);
    b.doubt=2.18;assert.equal(m.answering(b,level),level!==2);
    b.doubt=3.53;assert.equal(m.answering(b,level),level!==2);
    b.doubt=3.54;assert.equal(m.answering(b,level),!level);
    b.doubt=4.30;assert.equal(m.answering(b,level),!level);
    b.doubt=4.31;assert(!m.answering(b,level));
    m.cancel(b);assert(!m.answering(b,level))
  }
  // Moving slightly across the old 3.2 m border must never turn a
  // guaranteed answer into silence. Watch the right hand and the eyes.
  for(const level of [0,1,2]){
    const near=g=>({...o,number:5,x:side*g*cos(dir),z:-side*g*sin(dir)});
    const ask=(g,extra={},line=seen)=>m.glance(q,[q,{...near(g),...extra}],p,line,level);
    for(const change of [{hp:0},{reload:.1},{tarry:{}},{duck:true},{alarm:false},{clear:false},
       {dir:dir+PI},{departure:0},{holdFire:true},{approach:'waiting'}]){
       assert.equal(ask(1.68,change),null)
    }
    assert.equal(ask(1.68,{},()=>false),null);
    const team=[q,near(2)];
    if(level===2){
       assert.equal(ask(2),null);assert(!m.willing(q,team,p,seen,level));
       assert(m.willing(q,team,p,()=>false,level));continue
    }
    const a=ask(3.194),b=ask(3.206);
    assert(a&&b&&a.id===5&&side*a.turn>.56&&a.delay>=b.delay&&a.delay-b.delay<.003);
    assert.equal(ask(6),null);assert(ask(6,{warning:.3})?.delay>0);
    const allied={...man(),dist:6,fired:5,knee:side>0?1:0};
    const squad=[allied,near(1.6)];
    const allow=()=>m.willing(allied,squad,p,seen,level);
    const tick=now=>m.tick(allied,p,squad,nav,streets,dt,now,allow(),()=>assert.fail('wait'),seen,level);
    let hold=false,stopped=false;
    for(let i=0;i*dt<4.95;i++){
       tick(i*dt);
       if(stopped){assert(!allied.doubt&&!allow());continue}
       if(!allied.doubt){assert(hold);stopped=true;continue}
       const offer=m.gesture(allied,i*dt);
       if(allied.doubt>.15&&allied.doubt<.29){assert(offer.yaw*side>.5);turns++}
       if(!m.ready(allied)){
          assert(!hold);assert((offer.point||0)<1);
          if(allied.doubt<=allied.helpLook.delay+.068)assert(!offer.point);
          continue
       }
       assert(allied.helpLook.id===5&&offer.point>.99);
       const stock={x:-.2,y:1,z:.3},open={...stock};
       offer.hands(-1,stock);offer.hands(1,open);
       assert(open.y>1&&open.x>.38&&open.z>.3);
       assert.deepEqual(stock,{x:-.2,y:1,z:.3});
       const raised=m.gesture({...allied,disarmed:true,departure:2,fingers:m.lifted(allied)},2);
       const next={...stock};raised.hands(1,next);assert.deepEqual(open,next);
       hold=true;poses++
    }
    assert(hold&&stopped);
    squad[1].reload=2;assert(allow());
    squad[1].reload=0;allied.fired++;assert(allow())
  }
  const far={...o,x:4.2*cos(dir),z:-4.2*sin(dir)};
  assert(!m.cover(q,[q,far],p,seen));assert(m.cover(q,[q,{...far,warning:.54}],p,seen));
  assert.equal(m.corner(q,p,[q],nav,{free:()=>false}),null);
  assert.equal(m.corner(q,p,[q],{...nav,floor:()=>.55},streets),null);
  const squad=[q],walk=(e,x,z,v,t,a)=>patrol.walk(e,x,z,v,t,nav,streets,squad,p,a);
  const tick=(time,want=false)=>m.tick(q,p,squad,nav,streets,dt,time,want,walk);
  for(let i=0;i*dt<3;i++){
    const x=q.x,z=q.z;
    m.reload(q,dt);const moving=tick(5+i*dt);
    const dx=q.x-x,dz=q.z-z,len=hypot(dx,dz);
    if(len>1e-6){
       steps++;assert(moving&&len<=2.57*dt);
       assert((sin(q.dir)*dx+cos(q.dir)*dz)/len>.86)
    }
    if(!q.retreat&&i>3)break
  }
  assert(!q.retreat&&hypot(q.x,q.z)>2.65,'正常转身后离开');
  assert(!tick(8.12),'一次装填只有一次撤步');
  const a=man();
  a.dist=5;
  for(let i=0;i*dt<3.2;i++){
    m.reload(a,dt);
    m.tick(a,p,[a],nav,streets,dt,5+i*dt,i%9!==4,walk)
  }
  assert(a.reload<=2.81&&a.reload>2.2,'反复抬枪合计只能缓一秒');
  const r={...man(),departure:9,disarmed:true,hp:0};
  const hands=m.gesture(r,9.68);
  for(const side of [-1,1]){
    const wrist={x:0,y:1,z:0};hands.hands(side,wrist);
    assert(wrist.y>1.55&&wrist.y<1.77&&side*wrist.x>.3)
  }
  cases++
}
console.log('回望',turns,'帧，空手抬起、持枪手留在枪托与接续举手',poses,'帧');
console.log('身边有枪、同伴隔墙、空枪受逼、举手、放行与存档有效，转身',cases,'次，走开',steps,'帧');
