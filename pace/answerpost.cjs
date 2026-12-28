'use strict';
// The third guard hears the reply. The player still gets every frame
// of the original warning. This is a gesture, never a second order.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=['patrol','filecover'].map(k=>fs.readFileSync(__dirname+'/../campaign/'+k+'.js','utf8')).join('\n');
const {make,patrol}=Function(source+';return {make:makeFileCover,patrol:GardenPatrol}')();
const {PI,abs,cos,sin,max,min}=Math;
let heard=0,refused=0,broken=0,frames=0;
const blockers=[
 {stun:.1},{warning:1.3},{fire:.4},{alarm:false},{clear:false},{hp:0},
 {disarmed:true},{move:.16},{holdFire:true},{setFeet:11.5},
 {signal:true},{bash:1},{ranks:{}},{tarry:{}},{reload:2},{buddy:{}},
 {dist:3},{dist:33},{relief:{}},{approach:'waiting'},{trace:{}},{duck:{}},
 {balanceAt:12},{bound:true},{bounding:true},{checkFire:true},{departure:0},
 {passing:{}},{waitForLane:{}},{peerYaw:.13},{threadLook:.33},{hailYaw:.32},{muster:{}}
];
for(let k=0;k<24;k++)for(const side of [-1,1])for(const dt of [1/120,.025,.04,.064,.078]){
 const heading=k*PI/12,x=cos(heading),z=sin(heading);
 const at=(i,j)=>({x:669+i*side*x+j*z,z:1185-i*side*z+j*x});
 const actor=(i,n)=>({...at(i,0),dir:heading,hp:100,alarm:true,number:n,clear:true,dist:17,trigger:1.74,move:0,street:{opened:true}});
 function scene(opening=true,blind=false){
    const a=actor(-3.75,0),b=actor(0,2),c=actor(3.75,4),d=actor(5.91,6);
    a.reload=7.5;b.order='support';
    const team=[a,b,c,d],voice=[],p=at(0,17),q=make();
    const sight=(o,m)=>!blind||o!==c&&o!==d;
    q.begin(a,team,p,10,sight,o=>o.clear,opening);
    const step=t=>q.tick(team,p,10+t,dt,sight,()=>true,o=>voice.push(o.number));
    return {a,b,c,d,voice,step,q}
 }
 const {b,c,d,voice,step,q}=scene();
 let yaw=0,lower=0,raise=0,read=0,first=null;
 const base=[c.x,c.z,c.dir,c.trigger];
 for(let t=dt;t<2.65;t+=dt){
    step(t);frames++;
    const a=-(c.callYaw||0)*side;
    const nod=c.callNod||0;
    assert(a>=-1e-8&&a<=.68001);
    if(a>.19){
       first??=t;
       assert.equal(patrol.activity(c,10+t),'回看同伴');
       assert(q.preferred(b,10+t)&&!q.preferred(c,10+t));read+=dt
    }
    if(voice.length<2)assert.equal(abs(a),0);
    assert(!d.callYaw&&!d.regard&&!c.callJaw&&!c.warning);
    assert.deepEqual([c.x,c.z,c.dir,c.trigger],base);
    yaw=max(yaw,a);lower=min(lower,nod);raise=max(raise,nod)
 }
 assert.deepEqual(voice,[0,2]);
 assert(first>1&&first<1.46&&read>.52&&read<1.1);
 assert(yaw>.61&&lower<-.041&&raise>.035&&!c.callYaw&&!c.regard);
 heard++;
 for(const reason of [null,'blind',...blockers]){
    const sample=scene(reason!==null,reason==='blind');
    if(reason&&typeof reason==='object')Object.assign(sample.c,reason);
    for(let t=dt;t<2.43;t+=dt){
       sample.step(t);
       assert(!sample.c.callYaw&&!sample.c.regard,JSON.stringify(reason))
    }
    refused++
 }
 for(const why of [...blockers,{dir:heading+.52}]){
    const part=scene();
    for(let t=dt;t<1.48;t+=dt)part.step(t);
    assert(part.c.regard);
    Object.assign(part.c,why);
    part.step(1.49);
    assert(!part.c.regard);
    for(let t=1.49+dt;t<2.46;t+=dt)part.step(t);
    assert(!part.c.callYaw&&!part.c.callNod);broken++
 }
}
console.log('听到回话',heard,'次，检查',frames,'帧，缺席或遮挡',refused,'次，中途变故',broken,'次');
