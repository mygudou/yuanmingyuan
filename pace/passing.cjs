'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=f=>fs.readFileSync(__dirname+'/../campaign/'+f+'.js','utf8');
const drill=vm.runInNewContext(src('patrol')+'\nGardenPatrol');
const make=vm.runInNewContext(src('horsepass')+'\nmakeGardenHorsePass',{GardenPatrol:drill});
const {max,min,sin,cos,hypot,abs,PI,atan2}=Math;
function faceDiff(a,b){return abs(atan2(sin(a-b),cos(a-b)))}
let count=0,low=Infinity,worst=0;
for(const speed of [2.06,3.68,4.36,5.5,7.5,9.48,11.72])
for(const dt of [.016,.04,.064,.078])
for(const side of [0,.19,-.19,.47,-.47,.74,-.74])
for(const dir of [PI,0,1.53,-1.55,2.82,-2.78]){
 const nav={clear:()=>true,floor:()=>0};
 const streets={free:()=>true};
 const p={x:0,z:-16,y:0,speed};
 const e={x:side,z:0,y:0,side:1,role:'patrol',dir,hp:100,clear:true,blocked:0};
 const order=e.inquiry={kind:'china',phase:'approach'};
 const others=[e];
 let gap=999,travel=0,angle=0,swing=0,started=0,time=0;
 const watch=make();
 const walk=(e,x,z,v,dt,r)=>drill.walk(e,x,z,v,dt,nav,streets,others,p,r,time);
 for(;p.z<10&&time<14;time+=dt){
    const x=p.x,z=p.z;
    p.z+=speed*dt;
    watch.track(p,x,z,time,dt);
    e.dist=hypot(e.x-p.x,e.z-p.z);
    const [a,b,d]=[e.x,e.z,e.dir];
    const active=watch.tick(e,p,others,time,dt,walk,nav,streets,true);
    const turn=faceDiff(d,e.dir);
    swing+=turn;
    const step=hypot(e.x-a,e.z-b);
    if(active){
       started++;
       assert(e.passing);
       assert(e.inquiry===order&&!e.alarm&&!e.warning);
       const job=watch.gesture(e,time);assert(job);
       const gun={position:{z:.14},rotation:{x:0,y:0,z:0}};job(gun);
       assert(gun.rotation.x>=0&&gun.position.z<=.14);
       if(step){
         angle=max(angle,faceDiff(atan2(e.x-a,e.z-b),e.dir));travel+=step;
         assert(step<=3.451*dt);assert.equal(e.strafe,0)
       }
    }
    const near=hypot(e.x-p.x,e.z-p.z);
    gap=min(gap,near);
 }
 assert(started&&travel>.2&&!e.passing,[speed,dt,side,dir,started,travel,!!e.passing,time].join(' / '));
 assert(gap>.984&&swing<PI+.01&&angle<.201,[speed,dt,side,dir,gap,swing,angle].join(' / '));
 low=min(low,gap);worst=max(worst,angle);count++
}
// The turn is a reaction to the last visible hoofbeats. No guard in
// cover, on another floor or committed to a different order should
// learn the rider's new position or abandon a task.
function testPass(extra={},wall=()=>true,party=[]){
 const watch=make(),nav={clear:wall,floor:()=>0},streets={free:()=>true};
 const e={hp:100,role:'patrol',x:0,y:0,z:0,dir:PI,clear:true,blocked:0,...extra};
 const p={x:0,y:0,z:-5,speed:7.5},dt=.04,team=[e,...party];
 let now=2;
 const walk=(e,x,z,v,dt,r)=>drill.walk(e,x,z,v,dt,nav,streets,team,p,r,now);
 function tick(dx=0,dz=.3,mounted=true){
    const x=p.x,z=p.z;
    p.x+=dx;p.z+=dz;p.speed=hypot(dx,dz)/dt;now+=dt;
    e.dist=hypot(e.x-p.x,e.z-p.z);
    watch.track(p,x,z,now,dt);
    return watch.tick(e,p,team,now,dt,walk,nav,streets,mounted)
 }
 return {tick,e,p}
}
for(const key of ['alarm','warning','buddy','reload','bash','fire','stun','street','doorStep',
          'tarry','gateSign','signal','bound','duck','trace','disarmed','ranks','inspectBody','echo']){
   const t=testPass({[key]:true});
   assert(!t.tick()&&!t.e.passing,key)
}
for(const values of [{clear:false},{hp:0},{role:'looter'},{y:2.1},{pathIn:[[1,2]]},
        {inquiry:{lamp:true}},{inquiry:{door:true}},{inquiry:{coverPair:true}},{x:2.34}]){
   const t=testPass(values);
   assert(!t.tick()&&!t.e.passing)
}
{
 const t=testPass();
 assert(!t.tick(0,0)&&!t.tick(0,.3,false));
 assert(!t.tick(.07,0))
}
for(const key of ['halt','swerve','lost','alarm','dismount']){
 const t=testPass();
 assert(t.tick());const q=t.e.passing;
 if(key==='alarm')t.e.alarm=true;
 if(key==='lost')t.e.clear=false;
 let over=false;
 for(let i=0;i<17;i++){
    const act=t.tick(key==='swerve'?.3:0,0,key!=='dismount');
    if(key==='dismount'||key==='alarm')assert(!act);
    if(!act){over=true;break}
    assert.equal(t.e.passing,q)
 }
 assert(over&&!t.e.passing,key);
 assert(hypot(t.e.x,t.e.z)<.76);
 assert(!t.tick(),'cannot keep dodging by tapping the reins')
}
{
 const w=testPass({},x=>x<=0);
 assert(w.tick()&&w.e.passing.x<-1);
 const a=testPass({},()=>true,[{x:1.01,z:.32,hp:1}]);
 assert(a.tick()&&a.e.passing.x<-1);
 const r=testPass({},x=>abs(x)<.3);
 assert(r.tick()&&r.e.passing.stop);
 for(let i=0;i<36;i++)r.tick();
 assert(!r.e.passing&&r.e.x===0&&r.e.z===0)
}
console.log('通过',count,'次迎面相遇，最近',low.toFixed(3),'米，最大步向偏差',Math.ceil(worst*1800/PI)/10,'度。停步、转弯、失去视线、同伴和窄道通过。')
