'use strict';
// Units are metres in the courtyard, then slopes, then normalized screen
// coordinates. The shot controller tests those coordinates with its own rays.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const make=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/support.js','utf8')+'\nmakeGardenSupport');
const {sin,cos,PI,abs,atan}=Math;
let n=0,seen=0,furthest=0;
for(const dt of [1/165,1/90,1/60,1/42,1/30,.04,.052,.064])
for(const easy of [false,true])for(const h of [.92,1.54,4.65])
for(const yaw of [0,.7,PI-1.4,-1.85])for(const side of [-1,1])
for(const range of [5.2,10,15.2,20,25,29.8]){
 const a=make(),e={x:664,z:1169};
 const reset=()=>{
   a.reset();e.x=664;e.z=1169;
   a.note(e,14,'rifle');assert(a.remembers(14.001,'rifle'));
 };
 const guy=(time,sign=side)=>{
    const travel=time*2.43;
    e.x=664+cos(yaw)*travel*sign;e.z=1169+sin(yaw)*travel*sign;
    return {actor:e,id:0,x:(.4+travel)*side/range,y:0,range}
 };
 const at=(dt,person=guy(dt))=>a.follow(person,yaw,14+dt,h,easy);
 reset();
 for(let j=1;j<=.32/dt;j++){
    const t=dt*j,pick=guy(t),v=at(t,pick),where=a.step(dt,h,2,false,pick,easy,v);
    if(t<.155){
       assert(v*side>0,'stopped tracking during the crossing');
       assert(abs(where.x-v*h)<.00001);assert.equal(where.y,0);seen++
    }
    assert(abs(where.x)<=.150001,'beyond screen arc');
    assert(atan(abs(v))<=PI/180*(easy?2.101:1.681));
    assert(abs(v)*range<=(easy?.4901:.3601),'outside shoulder width');
    if(t>=(easy?.2851:.2311))assert.equal(v,0);
    furthest=Math.max(furthest,abs(where.x))
 }
 for(const op of ['manual','shot','reset']){
    reset();
    const m=guy(dt);a.step(dt,h,2,false,m,easy,at(dt,m));
    a[op]();assert(!a.remembers(14.05,'rifle'));
    assert.equal(at(dt),0)
 }
 reset();assert.equal(at(dt,{...guy(dt),actor:{...e}}),0);
 reset();assert.equal(at(dt,null),0);assert.equal(at(dt),0);
 reset();assert.equal(at(dt,{...guy(dt),y:.72/range}),0);
 reset();assert.equal(at(dt,guy(dt,-side)),0);
 reset();assert.equal(at(.34),0);
 reset();assert(!a.remembers(14.012,'pistol'));
 reset();assert(!a.remembers(13.99,'rifle'));
 reset();a.note(null);assert.equal(at(dt),0);
 reset();assert.equal(at(.02,guy(.34)),0);
 n++
}
console.log('移动中的衣襟',n,'组，短暂跟随',seen,'帧，最大横移',furthest.toFixed(4),'主动移开、换人、换枪、暂停、遮挡立即取消');
