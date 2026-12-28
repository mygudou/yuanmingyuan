'use strict';
// Compare the same sightlines on foot, on the ground and over a low box.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
const drill=vm.runInNewContext(source('patrol')+'\nGardenPatrol');
const make=vm.runInNewContext(source('horsepass')+'\nmakeGardenHorsePass',{GardenPatrol:drill});
const {sin,cos,hypot,abs,atan2,PI,max,min}=Math;
const angle=(a,b)=>abs(atan2(sin(a-b),cos(a-b)));
const nav={clear:()=>true,floor:()=>0},streets={free:()=>true};
const first=e=>Object.assign({role:'patrol',y:0,hp:100,dir:PI,alarm:true,clear:true,x:0,z:0,blocked:0},e);
let least=99,worst=0,met=0,narrow=0,missed=0,under=0,closest=null;
function ride(speed,h,side,dir,turn=0,extra={},height=1,delay=.97){
 const watch=make(),p={x:0,y:0,z:-delay*speed,speed},e=first({x:side,dir,...extra}),team=[e];
 let t=0,started=false,gap=99,fall=false,stepLength=0,stopped=false,rev=0,turns=0;
 const walk=(e,x,z,v,dt,r)=>drill.walk(e,x,z,v,dt,nav,streets,team,p,r,t);
 for(;t<2.95;t+=h){
   const [x,z]=[p.x,p.z],s=t<.21?0:turn;
   p.x+=h*speed*sin(s);p.z+=h*speed*cos(s);
   p.y=height*max(0,(t+h)*(6.14-7.25*(t+h)));
   const [u,v,heading]=[e.x,e.z,e.dir];
   watch.track(p,x,z,t,h,p.y>.003);
   e.dist=hypot(e.x-p.x,e.z-p.z);
   const active=watch.tick(e,p,team,t,h,walk,nav,streets,true);
   if(active){
      if(!started){started=true;assert(e.passing.vault&&p.y>.001)}
      assert(e.alarm&&!e.warning&&!e.bash&&e.hp===100);
      assert(watch.gesture(e,t));assert(!stopped);
      const d=hypot(u-e.x,v-e.z);
      turns+=angle(e.dir,heading);
      if(d>.00001){
         assert.equal(e.strafe,0);
         const error=angle(atan2(e.x-u,e.z-v),e.dir);
         assert(error<=.201,[t,speed,d,error,e.dir,h]);
         worst=max(worst,error);stepLength+=d;
         assert(d<3.451*h);
         const sign=Math.sign(e.x-u);
         if(sign&&rev&&sign!==rev)fall=true;
         if(sign)rev=sign
      }
   }else if(started)stopped=true;
   gap=min(gap,hypot(e.x-p.x,e.z-p.z))
 }
 assert(!e.passing&&e.hp===100&&e.warning===extra.warning&&e.bash===extra.bash&&e.alarm);
 return {started,gap,stepLength,fall,turns,stopped}
}
for(const speed of [4.6,5.1,6.3,7.5,9.4])
for(const dt of [.016,.04,.064,.078])
for(const s of [0,.18,-.18,.35,-.35,.73,-.73])
for(const dir of [0,1.56,-1.59,PI,2.76,-2.72]){
 const a=ride(speed,dt,s,dir);
 met++;if(!a.started)missed++;
 if(a.gap<.95)narrow++;
 if(a.gap<.67)under++;
 if(a.gap<least){least=a.gap;closest=[speed,dt,s,dir,a]}
}
assert(met===840&&missed===0&&narrow===0&&under===0&&least>.95,JSON.stringify({met,narrow,missed,under,least,closest}));
console.log('马跃时让路',met,'次，最近',least.toFixed(3),'米，最大步向偏差',Math.ceil(worst*1800/PI)/10,'度');
for(const k of ['stun','fire','warning','reload','disarmed','ranks','street','signal','bash','buddy','duck','tarry','bound','trace','doorStep','gateSign','echo','inspectBody']){
 const v=ride(5.1,.04,.25,3,0,{[k]:true});
 assert(!v.started,k)
}
for(const e of [{clear:false},{y:3.4},{inquiry:{lamp:true}},{role:'looting'}]){
 const g=ride(5.1,.04,.2,PI,0,e);
 assert(!g.started)
}
assert(!ride(5.1,.04,0,PI,0,{},0).started);
assert(!ride(5.1,.04,1.9,PI).started);
assert(!ride(5.1,.04,.2,PI,.97).fall);
// A hand raised across the yard must never rob the sentry of the
// time he spent already turning. Another free mate can still answer.
{
 const watch=make(),p={x:0,y:0,z:-4.6,speed:5.1};
 const e=first({alarm:false}),team=[e],h=.04;
 const lead=first({x:8,z:2,dist:10}),mate=first({x:-4,z:2,alarm:false});
 const tick=(t,jump)=>{
   const z=p.z;p.z+=p.speed*h;p.y=jump?.3:0;
   e.dist=hypot(e.x-p.x,e.z-p.z);watch.track(p,0,z,t,h,jump);
   return watch.tick(e,p,team,t,h,(o,x,z,v,h,r)=>drill.walk(o,x,z,v,h,nav,streets,team,p,r,t),nav,streets,true)
 };
 assert(tick(1,false));const firstStep=e.passing;
 assert(firstStep&&!firstStep.vault&&!firstStep.stop);
 assert(drill.point(lead,[lead,mate,e],p,1.01,()=>true));
 assert(mate.attention&&!e.attention);
 e.attention=mate.attention;
 assert(!drill.attend(e,1.02,h));assert(!e.attention);
 assert(drill.attend(mate,1.02,h));
 e.alarm=true;
 assert(tick(1.04,true));
 assert.equal(firstStep,e.passing);assert(firstStep.vault);
 assert(!e.yieldedToHorse);
 for(let t=1.08;t<1.8;t+=h)tick(t,true);
 assert(Math.abs(e.x)>.77&&!e.warning)
}
console.log('失去视线、错层、远处、转向和同伴示警通过');
