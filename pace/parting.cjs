'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=(file,ref)=>new Function(fs.readFileSync(__dirname+'/../campaign/'+file+'.js','utf8')+'\nreturn '+ref)();
const mercy=read('mercy','GardenMercy'),ramble=read('ramble','GardenRamble');
let looks=0,raised=0,responses=0,cases=0;
for(const dt of [.008,.016,.04,.064,.1])for(const sign of [-1,1])for(let a=0;a<16;a++){
 const dir=a*Math.PI/8,s=Math.sin(dir),c=Math.cos(dir);
 const man={x:672.4,z:1185,y:.184,side:-sign,dir,departure:12,disarmed:true};
 const gun=(x,y,z)=>({x:man.x+x*c+z*s,z:man.z-x*s+z*c,y:man.y+y});
 const landing=gun(.83*sign,.061,.37);
 const hit={...man,lostGun:landing};
 const previous={head:0,gaze:0};
 let peak=0;
 for(let t=0;t<1.91;t+=dt){
   const u=Math.min(1,t/.48);
   const down=gun((.08+.75*u)*sign,1.15-1.089*u*u,.57-.20*u);
   const reaction=mercy.gesture(hit,t+12,t>.50?null:down),old=mercy.gesture(man,t+12,down);
   assert(Math.abs(reaction.yaw-previous.head)<dt*6.8);
   assert(Math.abs(reaction.gaze-previous.gaze)<dt*4.5);
   previous.head=reaction.yaw;previous.gaze=reaction.gaze;
   if(t>.37&&t<.54){
      assert(reaction.yaw*sign>.42&&reaction.gaze>.41);
      peak++
   }
   if(t>1.01)assert(reaction.yaw===old.yaw&&reaction.gaze===old.gaze);
   for(const side of [-1,1]){
      const l={x:.31,y:1.1,z:.3},r={...l};
      reaction.hands(side,l);old.hands(side,r);
      assert(l.x===r.x&&l.y===r.y&&l.z===r.z&&reaction.palms===old.palms);
      if(reaction.palms>.95)raised++
   }
   looks++
 }
 assert(peak>0);
 for(const reason of ['watch','fire','risk','late']){
    const q={at:14};
    let seen=0;
    for(let t=0;t<3;t+=dt){
       if(reason==='late'&&t>.39&&t<1.55)continue;
       if(mercy.parting(q,14+t,reason==='fire'&&t>.54?14.54:14,reason==='risk'&&t>.32&&t<.71)){
          assert(t>1.09&&t<1.21);seen++
       }
    }
    assert.equal(seen,+(reason==='watch'));responses+=seen;cases++
 }
}
let results=0;
for(const n of [0,1,2])for(const shots of [0,1,3,8])for(const hits of [0,1,2,3]){
  if(hits>shots)continue;
  const trial={eastShots:shots,eastHits:hits,eastSpared:n,beganEast:18.3,eastTime:9.41};
  const before=JSON.stringify(trial);
  const result=gap=>ramble.eastResult(trial,trial.beganEast+trial.eastTime+gap);
  assert.equal(result(.3),'东朝房静了');assert.equal(result(1.57),'东朝房静了');
  assert.equal(result(2.2),(shots?'开枪 '+shots+' 发':'一枪没开')+'　·　'+(n?['','缴枪一支','缴枪两支'][n]:'命中 '+hits+' 发'));
  assert.equal(result(5.1),result(2.2));assert.equal(result(6.7),'东朝房静了　·　暂停看战果');
  assert.equal(before,JSON.stringify(trial));
  results++
}
console.log('枪落在两侧，垂眼、举手再转身',looks,'帧，举掌',raised,'次。时机',cases,'组，顺子开口',responses,'次。东朝房战果',results,'组');
