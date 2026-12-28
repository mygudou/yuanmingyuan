'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const load=name=>fs.readFileSync(path.join(__dirname,'../campaign/'+name+'.js'),'utf8');
const {rules,prefs}=vm.runInNewContext(load('musket')+'\n'+load('options')+'\n;({rules:GardenMusket,prefs:makePreferences("test").values})',{window:{}});
assert.equal(prefs.assist,0);
for(const [w,h,r] of [[320,568,74],[844,390,74],[900,832,83.2],[1680,1140,108]]){
   for(const lift of [0,.5,1]){
      const painted=(2.26-.42*lift+1.45)*r/108;
      assert(Math.abs(rules.dot(lift,w,h)-painted)<1e-10)
   }
}
// Keep the sign relative to the screen. A low post, wall in front,
// rifle firing past the other side and a wide miss are all silent.
for(const angle of [0,.71,1.4,3.11,4.34]){
 const x=Math.cos(angle),z=Math.sin(angle);
 const spot=(right,depth,y=1.35)=>({x:34+x*right+z*depth,y,z:-19+z*right-x*depth});
 for(const side of [-1,1]){
    const eye=spot(0,0),end=spot(0,49),from=spot(.04*side,1),man=spot(side*1.48,28);
    assert.equal(rules.passedSide(eye,from,end,man),-side);
    assert.equal(rules.passedSide(eye,from,spot(0,27),man),0);
    assert.equal(rules.passedSide(eye,from,spot(0,29),man),0);
    assert.equal(rules.passedSide(eye,from,spot(0,49,3.62),man),0);
    assert.equal(rules.passedSide(eye,spot(side*5,2),end,man),0);
    assert.equal(rules.passedSide(eye,from,end,spot(side*1.07,28)),0);
    assert.equal(rules.passedSide(eye,from,end,spot(side*1.48,19)),0);
    assert.equal(rules.passedSide(eye,from,end,spot(side*2.27,44)),0);
    assert.equal(rules.passedSide(eye,from,eye,man),0)
 }
}
// The early part of the shot is still recoil. Reaching for the short
// gun can only remove time after that. A long wait cannot remove it all.
for(const t of [-2,0,.03,.16,.18])assert.equal(rules.reachForPistol(t),0);
for(const t of [.56,.6,1,10])assert.equal(rules.reachForPistol(t),1);
for(let i=1;i<=800;i++){
  const r=rules.reachForPistol(i/1000);
  assert(r>=rules.reachForPistol((i-1)/1000)&&r<=1)
}
for(const [data,expected] of [[{difficulty:0},1],[{difficulty:0,assist:0},0],[{difficulty:1},0],[{difficulty:2,assist:1},0]]){
 const p=vm.runInNewContext(load('options')+'\nmakePreferences("local").values',{window:{},localStorage:{getItem:()=>JSON.stringify(data)}});
 assert.equal(p.assist,expected);
 for(const k of ['line','mini','access'])assert.equal(p[k],0)
}
for(const [d,a,enabled,expected] of [[0,0,0,false],[29.999,3,1,true],[30,3.001,1,false],[30.001,0,1,false],[5,90,1,false],[30,3,1,true]]){
 assert.equal(rules.assists(d,a*Math.PI/180,{difficulty:1,assist:enabled}),expected);
 assert.equal(rules.assists(d,a*Math.PI/180,{difficulty:2,assist:enabled}),false);
}
for(const type of ['rifle','pistol'])for(const improved of [true,false])for(const difficulty of [0,1,2]){
 const seconds=rules.duration(type,improved,difficulty),steps=new Set();
 if(difficulty===2){
   if(type==='rifle')assert(seconds>=7&&seconds<=9);else assert.equal(seconds,6)
 }else{
   assert(seconds>=2.4&&seconds<=4.6);
   assert(seconds<rules.duration(type,improved,difficulty+1));
 }
 for(const dt of [.016,.04,.078])for(const still of [true,false]){
   let left=seconds,t=0;
   const cues=[];
   while(left>0&&t<15){
    const f=1-left/seconds,d=rules.cue(f);
    if(d>=0&&d!==cues.at(-1)){
       assert.equal(rules.stage(f,type,improved),["倒药","送弹","通条压实",improved&&type==="rifle"?"上火帽":"添引药"][d]);cues.push(d)
    }
    steps.add(rules.stage(f,type,improved));
    left=rules.advance(left,dt,still);t+=dt;
   }
   assert.deepEqual(cues,[0,1,2,3]);
   assert.equal(left,0);assert(Math.abs(t-seconds/(still?1.15:1))<dt+.00001);
 }
 assert.equal(steps.size,4);
}
for(const d of [4,15,30,44,69]){
 assert(rules.body(.285,.08,1.30,d,false,false,1));
 assert(rules.body(.155,.37,1.59,d,false,false,1));
 assert(!rules.body(.61,.08,1.30,d,false,true,1));
 assert(!rules.body(.07,.84,2.06,d,false,false,1));
 assert(!rules.body(0,-.9,-.02,d,false,false,1));
}
assert.equal(rules.wounded(100,0,true),81);
assert.equal(rules.wounded(100,2,true),51);
assert.equal(rules.wounded(51,2,true),2);
let health=100;
for(const expected of [68,36,4,0]){
 health=rules.wounded(health,1,true);assert.equal(health,expected);
 for(const difficulty of [1,2])assert.equal(rules.recover(health,120,difficulty,120),health)
}
let tested=0;
for(const ride of [false,true])for(const cloth of [0,1])for(const wait of [0,12]){
 for(const safe of [95,64])for(const rear of [false,true])for(const busy of [false,true]){
   const hint=rules.aid({ride,cloth,shieldRest:wait,smokeWait:wait,safe,rear,busy});
   assert.equal(hint.includes('按住 Y'),!!(rear&&safe<70&&cloth));
   assert.equal(hint.includes('按住 E'),!!(!rear&&!ride&&cloth&&!busy));
   if(!cloth)assert(!hint.includes('包扎'));
   if(wait)assert(!/放烟|按 C/.test(hint));
   if(ride&&hint.includes('包扎'))assert(hint.includes('下马'));
   tested++
 }
 for(const hp of [51,100])for(const [angle,direction] of [[0,'前头'],[-1.5,'左边'],[1.5,'右边'],[Math.PI,'身后'],[.78,'右前'],[-.78,'左前'],[-2.36,'左后'],[2.36,'右后']]){
   const args={name:'石桥',shot:true,angle,royal:false,ride,pack:{hp,cloth,smokeWait:wait}};
   const tip=rules.retry(args);
   assert(tip.includes(direction)&&tip.includes('石桥'));
   assert.equal(tip.includes('按住 E'),!!(!ride&&cloth&&hp<70));
   assert.equal(tip.includes('伏低'),ride);
   if(wait)assert(!tip.includes('放烟'));
   assert(rules.retry({...args,shot:false}).includes('格挡'));
   assert(rules.retry({...args,royal:true}).includes('护住'));
   tested+=3
 }
}
for(const wait of [0,15]){
  const foot={name:'南汀',shot:true,angle:0,pack:{hp:70,cloth:0,smokeWait:wait}};
  assert.match(rules.retry({...foot,smoke:8.94}),/烟还没散开/);
  assert.match(rules.retry({...foot,inside:true,smoke:6}),/挡不住/);
  assert.match(rules.retry({...foot,smoke:5}),/隔在/);
  assert.equal(rules.retry(foot).includes('G 放烟'),!wait)
}
console.log('受伤与路标提示',tested,'组，护身、来枪方向、无布和烟药未备通过');
assert(rules.downed(2)&&!rules.downed(51));
assert(rules.recover(51,30,0,10)>51);
assert.equal(rules.bind(2.95,.04,true).done,false);
assert.equal(rules.bind(2.98,.04,true).done,true);
assert.equal(rules.bind(2.95,.04,false).elapsed,0);
for(const difficulty of [0,1,2]){
  for(let reserve=0;reserve<=32;reserve++){
    const added=rules.topUp(reserve,difficulty);
    assert.equal(reserve+added,Math.max(reserve,[14,10,6][difficulty]));
    assert.equal(rules.topUp(reserve+added,difficulty),0);
    for(const improved of [false,true])for(const rifle of [0,1])for(const reloading of [false,true]){
      const grant=rules.salvage({improved,rifle,reserve,reloading,difficulty});
      assert.equal(grant.rifle+grant.reserve,reserve+rifle+grant.gain);
      assert.equal(grant.rifle,improved&&reloading?rifle:1);
      assert.ok(grant.gain>=0&&grant.gain<=6&&grant.reserve>=reserve);
      if(improved)assert.ok(grant.reserve<=Math.max(24,reserve))
    }
  }
}
const rounds=Array.from({length:24},(_,i)=>rules.ration(i));
assert(rounds.every(n=>n>=2&&n<=6));
const {events,chapters}=require('./route.cjs').journey();
const seen=new Set();
let opening=0,recovered=0,locks=0;
for(const [c,{first,limit}] of chapters.entries()){
   let total=rules.loose(c,first,1,events);
   assert(total===1||total===2);opening+=total;
   for(let i=first;i<limit;i++)for(const t of [events[i].entry,events[i]].filter(Boolean)){
     assert.equal(rules.loose(c,i,+(t===events[i].entry),events),total);
     const n=rules.packets[t.id]||0;
     if(t.device==='lock'){assert(n>0);locks++}
     if(n){assert(!seen.has(t.id));seen.add(t.id);recovered+=n;total+=n}
     const goal=[t.instruction||t.caption,t.gesture||t.interact,t.tip,t.guide].join(' ');
     assert(!/击退|杀出|打退|清掉|补满|拔掉|射退|清空|金区|快装|连击|余敌|自动循路|弹匣/.test(goal),goal)
   }
   assert.equal(total,rounds[c])
}
assert.equal(seen.size,Object.keys(rules.packets).length);
assert.equal(2+opening+recovered,60);
console.log('初装 2 发，分章带入',opening,'发，',seen.size,'处沿路拾取',recovered,'发，含铜锁',locks,'处');
console.log('四步装填、轻微吸附边界、标准三枪重伤／四枪失败、停步包扎、标准不回血通过，24 章补给共',rounds.reduce((a,b)=>a+b),'发');

for(const dt of [.016,1/60,.04,.078])for(const watch of [false,true])for(const level of [0,1,2]){
 const c=rules.concentration();let t=0,slow=0,field=0;
 for(;t<4;t+=dt){
   const delta=c.advance(dt,level,true,true,watch);
   assert(delta>0&&delta<=dt);
   field+=delta;if(delta<dt)slow+=dt;
   if(t>3.7)assert.equal(c.rate,1)
 }
 const duration=(watch?[3.5,2.75,0]:[3,2.25,0])[level];
 assert(Math.abs(slow-duration)<dt+.001);
 assert(Math.abs((t-field)-(level===2?0:(duration-.23)*(level===0?.63:.54)))<.006);
 assert.equal(c.left,level===2?1:0);
 if(level<2){
   c.advance(.3,level,true,false);assert.equal(c.left,0);
   c.advance(.4,level,false,false);const spare=c.left;
   assert(spare>0&&spare<.2);c.stop();assert.equal(c.left,spare);
   c.reset();assert.equal(c.left,1);assert.equal(c.rate,1)
 }
}
for(const held of [false,true])for(const touch of [false,true]){
 assert.equal(rules.slowAim(0,1,touch,held),false);
 assert.equal(rules.slowAim(1,1,touch,held),touch||held);
 assert.equal(rules.slowAim(1,0,touch,held),true);
 assert.equal(rules.slowAim(2,1,touch,held),held);
 assert.equal(rules.slowAim(3,1,touch,held),true);
 assert.equal(rules.slowAim(3,2,touch,held),false)
}
console.log('凝神 · 四种步长、三档难度、四种设置、耗尽和松手再举通过');

for(const width of [320,390,640,1024,1280,1920]){
 const edge=rules.incoming(.28,1.81,width),near=rules.incoming(-.28,-.95,width);
 assert(edge.center>.5&&edge.center<.89);assert.equal(edge.edge,'right');assert.equal(edge.where,'右前');
 assert(near.center<.5&&near.center>.11);assert.equal(near.edge,'');assert.equal(near.where,'左前');
 for(const a of [-2.81,2.81,-2,2]){
   const rear=rules.incoming(a,-Math.sin(a),width);
   assert((rear.center-.5)*a>0);assert.equal(rear.edge,a>0?'right':'left')
 }
 assert.equal(rules.incoming(Math.PI,NaN,width).center,.5);
 assert.equal(rules.incoming(.095,.34,width).where,'右前');
 assert.equal(rules.incoming(-.095,-.34,width).where,'左前');
 assert.equal(rules.incoming(-.023,-.14,width).where,'前头');
 for(let i=-99;i<=99;i++){
   const x=i/100;
   const note=rules.incoming(.3*x,x,width);
   assert.equal(note.edge,'');
   assert.equal(typeof note.pin,'number');
   assert(Math.abs(note.center*width+note.pin-(x+1)*width*.5)<1e-8);
   if(Math.abs(x)<.42)assert(Math.abs(note.pin)<1e-8);
   if(x>.35&&width>800&&x<.72)assert(Math.abs(note.center-(.5+x*.5))<1e-8)
 }
 for(const [a,x] of [[Math.PI,.01],[-2,.71],[2,-.74],[0,Infinity],[.5,1.2],[-.5,-1.03]])
    assert.equal(rules.incoming(a,x,width).pin,null)
}

// The sight moves independently of the scene lens. On a deliberate
// retarget, releasing the gun or losing the opening, recentre without
// snapping to another coat. The trigger cannot spend a second impulse.
const makeSupport=vm.runInNewContext(load('support')+'\nmakeGardenSupport');
let samples=0;
for(const fps of [20,24,30,60,90,144,240])for(const wide of [.42,.63,1,1.778,2.11]){
 const dt=1/fps,h=3.1/wide,v=3.1;
 for(const easy of [false,true])for(const angle of [-3.22,-2.68,1.76,2.93,3.25]){
    const a=makeSupport(),coat={id:0,x:Math.tan(angle*Math.PI/180),y:0,range:22};
    const legal=Math.abs(angle)<(easy?3.18:2.82);
    const offer=a.reach(coat,h,v,easy);
    assert.equal(offer>0,legal);
    assert(offer>=0&&offer<=1&&Math.abs(offer*coat.x*h)<=.1820001);
    assert.equal(a.reach(null,h,v,easy),0);
    assert.equal(a.reach({...coat,limit:0},h,v,easy),0);
    assert.equal(a.reach({...coat,x:0},h,v,easy),0);
    assert.equal(a.sight.x,0);
    const go=(active=true,m=coat)=>a.step(dt,h,v,active,m,easy);
    for(let tick=0;tick<fps*.66;tick++){
       const last=a.sight.x,now=go();
       assert(Math.abs(now.x-last)<=dt*h*.182);
       assert(Math.abs(now.x)<=.182001);
       assert.equal(now.y,0);
       if(!legal||tick===0)assert.equal(now.x,0)
    }
    if(legal){
       assert(Math.abs(a.sight.x)>.019&&Math.sign(a.sight.x)===Math.sign(angle));
       assert(Math.abs(a.sight.x-offer*coat.x*h)<.0002,'提示可达的落点与实际稳枪应一致');
       const current=a.sight.x;a.shot();
       for(let t=0;t<.123;t+=dt){go(false);assert.equal(a.sight.x,current)}
       for(let i=0;i<fps*.52;i++)go(false);
       assert.equal(a.sight.x,0)
    }
    a.reset();
    for(let i=0;i<fps*.73;i++){a.manual();go();assert.equal(a.sight.x,0)}
    for(let i=0;i<fps*.45;i++){go(false);assert.equal(a.sight.x,0)}
    for(let i=0;i<fps*.68;i++)go();
    for(let i=0;i<fps*.45;i++)go(true,null);
    assert(!a.sight.help&&a.sight.x===0);
    samples++
 }
}
console.log('稳枪',samples,'组，手动转向、边界、空处、打断、击发位置和回正通过');

// Saving the end of a breath while turning does not extend the quiet
// part. Only picking up a real target unlocks the rest. No oscillation,
// second intake on resuming, or refill from lowering a gun for one tick.
for(const dt of [1/144,1/60,.037,.061,.079])for(const level of [0,1,2]){
  const c=rules.concentration();
  let value=1,slow=0,cut=0,puffs=0;
  for(let t=0;t<5;t+=dt){
    const d=c.advance(dt,level,true,true,false,true,false);
    assert(c.left<=value&&c.left>=.372);value=c.left;
    if(d<dt)slow+=dt;
    assert(!c.catchBreath());assert(!c.answering)
  }
  if(level===2){assert.equal(c.left,1);assert.equal(slow,0)}
  else{assert.equal(c.left,.372);assert(Math.abs(slow-(level===0?3:2.25))<dt+.001)}
  for(let t=0;t<3;t+=dt){
    const d=c.advance(dt,level,true,true,false,false,true);
    assert(d>.22*dt&&d<=dt);
    if(c.catchBreath())puffs++;
    if(d<dt*.42)cut+=dt;
    assert(c.left<=value);value=c.left;
    if(t>.31&&t<.31+dt)c.stop()
  }
  if(level===2){assert.equal(puffs,0);assert.equal(c.rate,1);continue}
  assert(cut>1.06&&cut<2.21);
  assert.equal(puffs,1);assert.equal(c.left,0);
  for(let t=0;t<1.2;t+=dt)assert.equal(c.advance(dt,level,true,true,false,true,false),dt);
  assert.equal(c.left,0);
  for(let t=0;t<4;t+=dt)c.advance(dt,level,false,false);
  assert.equal(c.left,1);
  for(let t=0;t<1;t+=dt){
    c.advance(dt,level,true,true,false,false,true);
    if(c.catchBreath())puffs++
  }
  assert.equal(puffs,2)
}
console.log('留住一口气，五档步长、三档强度，移开目光、松手、暂停及恢复通过');

// The warning expires with simulation time. Neither a pan nor an old
// direction of travel carries over to another life.
{
 const make=vm.runInNewContext(load('musket')+'\n;makeGardenGlance');
 const norm=x=>Math.atan2(Math.sin(x),Math.cos(x)),r=Math.PI/180;
 let cases=0;
 for(const dt of [.008,.016,.033,.044,.064])for(const ride of [false,true])
 for(const start of [-8.7,-1.8,.1,5.3])for(const side of [-1,1]){
   const g=make();
   assert(!g.turn(0,start,0,1,0,ride));
   g.hear(4,start+side*2,true);assert(!g.offer(4.56,start));
   g.hear(6,start+.83,false);assert(!g.offer(6,start));
   // The same call off the side of a portrait view can be followed
   // during a reload. No click, no turn. Looking there by hand cancels it.
   for(const limit of [.23,.31,.49,.67]){
      const turn=.79*side;
      g.hear(6,start+turn,false,limit);
      assert(!g.turning&&Math.abs(g.offer(6.18,start)-turn)<1e-9);
      assert(!g.offer(6.19,start+turn-.17));
      assert(g.turn(6.2,start,.08,0,1,ride));
      let t=6.2,end;
      while(g.turning){
         g.hear(t,start-turn,false,.21);
         end=g.tick(dt);t+=dt;
         assert(!g.offer(t,start));
         assert.equal(g.travel(end[0],0,1),start)
      }
      assert(Math.abs(norm(end[0]-start-turn))<=5*r+1e-8);
      assert.equal(g.travel(end[0],0,0),end[0]);
      g.hear(7,start+.79,true,limit);assert(!g.offer(7,start));
      g.hear(7,start+.79,false,limit);assert(!g.offer(9.2,start));
      g.hear(7,start+.11,false,limit);assert(!g.offer(7.1,start));
      g.clear()
   }
   g.hear(8,start+side*2,false);assert(!g.offer(10.3,start));
   for(let i=70;i<=180;i++){
      const to=start+side*i*r,t=i*2;
      g.hear(t,to,false);
      assert(g.offer(t+.2,start));
      assert(g.turn(t+.25,start,-1.17,1,0,ride));
      let x=start,y=-1.17,n=0;
      while(g.turning){
        assert(++n<90);
        g.hear(t+n*dt,to-1,false);
        assert(!g.offer(t+n*dt,start));
        const [next,up]=g.tick(dt);
        assert(Math.abs(next-x)<.93&&up>=y);
        x=next;y=up;
        assert.equal(g.travel(x,1,0),start)
      }
      assert(Math.abs(norm(x-to))<=5*r+1e-8);
      assert(Math.abs(y)<.065);
      assert(g.holding&&!g.offer(t+.68,start));
      assert.equal(g.travel(x,1,-1),x);assert(!g.holding);
      assert.equal(g.travel(x,1,0),x);
      g.hear(t+.79,to,false);g.turn(t+.83,start,0,0,1,ride);
      g.tick(.075);g.cancel();assert(g.holding);assert.equal(g.tick(.15),null);
      g.hear(t+.97,to,false);g.clear();
      assert(!g.holding&&!g.turning&&!g.offer(t+1.04,start));cases++
   }
 }
 console.log('回看来处 · '+cases+' 种镜头、骑步和转角，方向误差不超五度，手动接管和撤出后不带入旧方向')
}

{
 const loading={hp:60,dist:29,alarm:true,clear:true,reload:4.2};
 const open=(men,shots=[],see=()=>true)=>rules.canMove(men,shots,see);
 assert(!open([]));assert(open([loading]));assert(open([loading,loading]));
 assert(!open([loading],[],()=>false));
 assert(!open([loading],[{stopped:false}]));
 assert(open([loading],[{stopped:true}]));
 for(const extra of [{reload:0},{reload:1.65},{warning:.8},{bash:.03},{dist:3},{clear:false,reload:0}]){
   const other={...loading,...extra};
   assert(!open([other,loading]));
   assert(!open([loading,other]));
   for(const gone of [{hp:0},{departure:4},{disarmed:1},{approach:'waiting'}])
      assert(open([loading,{...other,...gone}]))
 }
 for(const cover of [{alarm:false},{clear:false},{stun:.6},{fire:.18}])
   assert(!open([{...loading,...cover}]));
 console.log('换位置 · 看得见的装填手、身边的第二支枪、残余来弹、贴近、退场和遮挡通过')
}
