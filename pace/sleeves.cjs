'use strict';
// Approach the same shoulder at six orientations including a narrow lane
// at a small angle to the grid. A longer frame cannot widen the arc.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const drill=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/patrol.js','utf8')+'\nGardenPatrol');
const {hypot,sin,cos,max,min,abs}=Math;
let crossed=0,held=0,close=Infinity,slow=0;
for(const a of [0,.41,1.5,2.1,3.14159,-1.77])
for(const width of [.75,.83,.961,1.08,0,.675])
for(const gap of [.2,.43,.61])
for(const len of [.009,.038,.064,.104])
for(const sign of [-1,1])
for(const shift of [-.17,0,.17]){
 const s=sin(a),c=cos(a);
 const e={x:20,z:54,y:0,hp:100,dir:a};
 const p={x:e.x+s*1.55+c*shift,z:e.z+c*1.55-s*shift,y:0};
 const list=[e];
 const up=()=>s*(p.x-e.x)+c*(p.z-e.z);
 const off=(x,z)=>sign*(c*(x-e.x)-s*(z-e.z));
 const room=(x,z)=>off(x,z)<=width+1e-7&&off(x,z)>=-gap-1e-7;
 if(!room(p.x,p.z))continue;
 const move=(x,z)=>{
    if(!room(x,z)||drill.shoulderAt(p,x,z,list))return false;
    assert(hypot(x-p.x,z-p.z)<len+.000001);
    p.x=x;p.z=z;
    const r=hypot(x-e.x,z-e.z);assert(r>=.734-1e-8);
    close=min(close,r);return true
 };
 let distance=0;
 for(;distance<5.1&&up()>-1.16;distance+=len){
    const x=p.x-s*len,z=p.z-c*len;
    if(!move(x,z)){
       const post=drill.shoulderAt(p,x,z,list);
       if(post&&drill.brushPast(p,e,-s*len,-c*len,move,room))continue;
       if(!move(x,p.z)&&!move(p.x,z))break
    }
 }
 if(width<.734){
    assert(up()>=-1e-5,'closed gap');
    assert(move(p.x+s*len,p.z+c*len),'back away');held++
 }else{
    assert(up()< -1,[a,width,gap,len,sign,shift]);
    crossed++;slow=max(slow,distance)
 }
}
assert.equal(crossed,1728);assert.equal(held,720);
assert(slow<3.4&&close>.73399);
let saw=0;
for(const side of [-1,1])for(const dt of [.016,.04,.064,.08]){
   const at={x:side*.58,z:-.5},man={x:0,z:0,dir:0,hp:100,dist:.78,blocked:.64,trigger:.83};
   drill.sleeve(man,at,2);
   const was=man.elbow;
   assert.equal(was.side,side);
   // The body stays planted. Touching the other arm during or after
   // the turn never extends it or gives a new angle.
   let end=2,peak=0;
   for(let t=2;t<3.2;t+=dt){
      drill.sleeve(man,{x:-side,z:1},t);
      assert.equal(man.elbow,was);
      const busy=drill.feel(man,t,dt);
      const tuck=drill.gesture(man,t);
      if(!busy){assert(!tuck);continue}
      assert.equal(drill.activity(man,t),'收枪让肩');
      const gun={position:{x:0,z:.16},rotation:{x:0,y:0}};
      tuck(gun);
      assert(tuck.yaw*side>=0&&gun.position.x*side<=0);
      assert(man.dir*side>=0&&man.dir*side<=.8901);
      assert.equal(man.move,0);assert.equal(man.strafe,0);
      assert.equal(man.trigger,.83);
      end=t;peak=max(peak,gun.rotation.x)
   }
   assert(end>=2.65&&end<2.75&&peak>.5);
   assert(abs(man.dir*side-.89)<.01);
   for(const held of ['warning','alarm','stun','bash','signal','street','trace','inquiry','buddy','duck','reload','sighted']){
      const o={...man,elbow:null,[held]:1};
      drill.sleeve(o,at,7);assert(!o.elbow);
      o[held]=null;drill.sleeve(o,at,8);
      assert(o.elbow);o[held]=1;
      assert(!drill.feel(o,8.03,dt));assert(o.elbow.over)
   }
   saw++
}
console.log('擦肩，空隙足够',crossed,'试次，窄处能退出',held,'试次，短步和转脸',saw,'次');
