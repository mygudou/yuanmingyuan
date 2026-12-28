'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const drill=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/patrol.js','utf8')+'\nGardenPatrol');
const {sin,cos,min,max,abs,PI}=Math;
let n=0;
for(const side of [-1,1])for(let j=0;j<24;j++)for(const dt of [1/120,1/60,.024,.039,.05,.064,1/12,.1]){
  const dir=PI*j/12,hide={x:13+.91*side*cos(dir),z:8-.91*side*sin(dir)};
  const e={hp:100,alarm:true,clear:true,fire:1,fired:1,dir,x:13,z:8,
    street:{q:{hide},opened:true},dist:13,warning:0,reload:7.5};
  const f=e.street;
  assert.equal(drill.activity(e,1),'退回掩体');
  for(const changes of [{dist:6.79},{dist:64.01},{flank:1},{stun:.2},{bash:1}]){
    assert.notEqual(drill.activity({...e,...changes},1),'退回掩体')
  }
  assert.equal(drill.activity({...e,dist:6.8},1),'退回掩体');
  assert.equal(drill.activity({...e,street:null},1),'装填');
  let peak=0;
  for(let i=0;i*dt<.91;i++){
    const t=1+i*dt;e.fire=max(0,1-i*dt*3.95);
    if(e.fire<.51){f.returning=true;f.opened=false}
    const old=f.peekYaw||0,glance=drill.shelterLook(e,t,0);
    f.peekYaw=old+max(-3.18*dt,min(3.18*dt,(glance-old)*(1-Math.exp(-dt*12))));
    assert.equal(drill.activity(e,t),'退回掩体');
    const head=drill.look(e,null);
    const a=head?.yaw||0;
    if(t<1.024)assert.equal(a,0);
    if(t>1.82)assert(abs(a)<.012);
    peak=max(peak,a*side);
    assert(a*side>=0&&abs(a)<=.54);
    assert.equal(drill.shelterLook(e,1.61,.21),.21);
    assert.equal(e.reload,7.5);assert.equal(e.dir,dir)
  }
  assert(peak>.373,'turn to the correct side');
  f.returning=false;
  assert.equal(drill.activity(e,2),'装填');
  f.moving=true;e.clear=false;
  assert.equal(drill.activity(e,8),'出掩体');
  e.reload=0;f.moving=false;f.opened=true;e.setFeet=9.22;
  assert.equal(drill.activity(e,9),'出掩体');
  f.other=hide;assert.equal(drill.activity(e,9.12),'换边出掩体');
  e.clear=true;assert.equal(drill.activity(e,9.16),'举枪');
  e.warning=.4;assert.equal(drill.activity(e,9.17),'瞄准');
  e.holdFire=1;assert.equal(drill.activity(e,9.2),'等同伴让开');
  n++
}
console.log('木障两侧，开火、回头、装填、再出掩体和让开同伴',n,'组');
// Remember seeing the turn, never an enemy behind a wall.
let escapes=0;
for(const dir of [0,Math.PI-.011,-Math.PI+.013,7.88,-14.87]){
  const p={x:658.5,z:1188.2},e={x:668.2,z:1184.12,hp:100};
  const yaw=dir,pitch=.164,seen={...p,ex:e.x,ez:e.z,man:e,time:4,yaw,pitch};
  for(const dt of [1/144,1/90,1/60,.04,1/20,.064,.097,.14,.29,.305]){
    const test=(t,who=e,player=p,a=yaw,b=pitch)=>drill.lostAtPost({...seen,man:who},4+t,player,a,b);
    assert(test(dt));
    assert(test(dt,{...e,x:e.x-.35,z:e.z-.29},p,Math.atan2(Math.sin(yaw+.02),Math.cos(yaw+.02))));
    assert(!test(-.1));assert(!test(.311));
    for(const change of [{hp:0},{retired:true},{disarmed:true},{departure:0},{masked:5},{approach:'waiting'},
       {x:e.x-.942},{z:e.z+1.6}])assert(!test(dt,{...e,...change}));
    assert(!test(dt,e,{...p,x:p.x+.56}));
    assert(!test(dt,e,p,yaw+.07));assert(!test(dt,e,p,yaw,pitch-.06));
    assert.equal(e.hp,100);assert.equal(e.x,668.2);
    escapes++
  }
}
console.log('回掩途中，离开准星、移开视线、换人、退走与过时',escapes,'组')
