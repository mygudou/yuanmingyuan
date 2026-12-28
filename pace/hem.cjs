'use strict';
// Exercise the same selection order as play, with one known pose at
// the gate. The metal and the cord must keep their shot. A sight line
// from above a board cannot drag the muzzle through it.
const assert=require('node:assert/strict');
const {T,makeStoryActors,raw,file}=require('./soldierModel.cjs');
const actors=makeStoryActors(T,new T.Group(),raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));
const gun=new Function(file('campaign/musket.js')+';return GardenMusket')();
const campaign=file('campaign/campaign.js');
const start=campaign.indexOf(' let clothContact='),end=campaign.indexOf(' // A brass toggle',start);
assert(start>0&&end>start);
const pick=new Function('T','GardenMusket','cam','e','mode','touch',`
 'use strict';
 const {hypot,max}=Math,pt=(x,y,z)=>new T.Vector3(x,y,z),clock=7,queued=mode==='still'?0:7.13;
 const strike={object:true,device:mode,owner:e};
 const onPress=null,foes=[e],rearGuard=[],task={},west={targets:[]},keeper={},paddock={},passage={};
 const ads=.91,range={active:false},arrived=false,melee=false,risingShot=false,fps=mode!=='third',ride=false;
 const options={difficulty:mode==='strict'?2:1,assist:true},frontSight={help:mode==='assist'};
 const p=cam.position.clone(),eye=()=>p.y,triggerBlocked=()=>mode==='draw';
 const chosen=pt(),bore=pt(),crossing=pt(),offsetTo=pt(),sleeveEye=pt(),sleeveTip=pt(),screenedPoint=pt();
 const gunRest={},streets={seals:[]},shotOrigin=out=>out.copy(cam.position).addScaledVector(bore,.64);
 const clearShot=(a,b)=>!(mode==='column'&&a===sleeveTip||mode==='wall'&&a===cam.position||
    mode==='beam'&&b===sleeveTip||mode==='third'&&a===sleeveEye);
 const chest=e=>e.chest,standing=e=>e.hp>0,vfx={blocked:(a,b)=>mode==='smoke'||mode==='muzzleSmoke'&&a===sleeveTip};
 let lock=null,target=null,aimPoint,aimRatio,missed,blockedMark,screenedMan;
 function sightLamp(){if(mode==='lamp')target=strike}
 function sightIron(){if(mode==='barrel')target=strike}
 function coversCloth(){if(mode==='sleeve')target=e}
 ${campaign.slice(start,end)}
 traceSight(0,0);
 return {target,aimPoint,aimRatio,bore,clothContact}
`);
const u=actors.soldier(1),x=669,y=.871,z=1185;
const cam=new T.PerspectiveCamera(48,1.63,.08,50);
cam.position.set(x,y+1.61,z+6);
cam.projectionMatrix.elements[9]=-.10;
cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
const e={idx:1,dir:1.47,x,y,z,hp:100,move:0,dist:6,cover:1,pattern:1.75,alarm:true,stun:0,bash:0,fire:0,reload:0,unit:u};
u.root.position.set(x,y,z);u.root.rotation.y=e.dir;u.drill(e,0,.04,null);
u.pose({who:e,cover:1,move:0,time:20.28,pitch:-.38});
u.root.updateMatrixWorld(true);e.chest=y+u.chest(0,1,0,e.knee);
let calls=0;const real=u.uniformAt;u.uniformAt=(...args)=>{calls++;return real(...args)};
let n=0,hits=0;
for(const touch of [true,false])for(const shot of ['open','column','wall','beam','third','smoke','muzzleSmoke','draw','strict','still','barrel','lamp','sleeve','assist','empty','yield','cap','centre']){
 const before=calls;
 const dx=shot==='empty'?.738:shot==='centre'?0:.29;
 const dy=shot==='centre'?1.25:shot==='cap'?1.48:.43;
 cam.lookAt(x+dx,y+dy,z);cam.updateMatrixWorld(true);
 e.disarmed=shot==='yield';
 const q=pick(T,gun,cam,e,shot,touch);
 if(shot==='open'||shot==='cap'){
   assert(q.target===e,shot);assert(q.clothContact);assert.equal(calls,before+1);
   const miss=q.aimPoint.clone().sub(cam.position).normalize().distanceTo(q.bore);
   assert(miss<1e-8);hits++
 }else if(shot==='lamp'||shot==='barrel'){
   assert.equal(q.target?.device,shot);assert.equal(calls,before)
 }else if(shot==='centre'||shot==='sleeve'){
   assert(q.target===e&&!q.clothContact);assert.equal(calls,before)
 }else{
   assert(q.target===null&&!q.clothContact,shot);
   if(['still','draw','assist','yield','strict','beam'].includes(shot))assert.equal(calls,before)
 }
 n++
}
console.log('准星、肩后视线和枪口',n,'次，补上真实轮廓',hits,'次。枪管、灯、衣袖优先，抬枪、遮挡、空隙和缴械不加命中。')
