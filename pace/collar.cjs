'use strict';
// A regular first-person follow-up on the very edge of a kneeling
// man's coat. The point is fixed in space. The guard does not wait.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
const [tools,model]=vm.runInNewContext(read('musket')+'\n'+read('actors')+'\n;[GardenMusket,gardenGuardStance]');
const {tan,sin,cos,min,max,abs,hypot}=Math;
const d=13.662222651106992,xAngle=.018683424548809516,yAngle=.019681521211673467;
const side=d*sin(xAngle),range=d*cos(xAngle),point=.8385874169424065+range*tan(yAngle);
let poses=0,profiles=0,moving=0,above=0;
for(const sideOfLane of [-1,1])for(const dt of [.016,.03,.04,.064,.099,.15]){
  const knee=.9383386733674721;
  let lo=0,hi=1;
  for(let j=0;j<32;j++){
      const m=(lo+hi)/2;
      if(m*m*(3-2*m)<knee)lo=m;else hi=m
  }
  const man={hp:100,kneeDepth:lo,knee,reload:1};
  const stance=model(true),base=.8385874169424065-stance.chest(.35,0,0,knee);
  const chest=()=>base+stance.chest(.35,0,0,man.knee);
  assert(nearlyOnCoat());
  function nearlyOnCoat(){return point-chest()<.285&&point-chest()>.265}
  const z=sideOfLane*side,off=abs(z);
  for(let t=0;t<.29;t+=dt){
     stance.drill(man,.35,t===0?0:dt);
     const a=chest(),dy=point-a;
     assert(tools.body(off,dy,point,range,false,false,1),'装填时袖口落空 '+JSON.stringify({dt,t,a,dy,off}));
     poses++;
     if(dy>.285)above++
  }
}
assert(above>20);
const prior=(x,y,rim)=>y<=.285?x<=.348+rim:(x/(.196+rim))**2+((y-.435)/(.238+rim))**2<=1;
for(const mobile of [true,false])for(const difficulty of [0,1,2])
for(const assist of [false,true])for(const range of [1,4,8,14,28,49,80]){
   const rim=(difficulty===2?0:min(mobile?.16:.09,range*(mobile?.006:.0038)))+(assist?.185:0);
   const hit=(x,y)=>tools.body(x,y,1+y,range,assist,mobile,difficulty);
   for(let j=0;j<=240;j++){
      const y=.251+j*.001;
      for(let k=0;k<=153;k++){
         const x=k*.005,old=prior(x,y,rim),ok=hit(x,y);
         if(old)assert(ok);
         if(difficulty===2||y<=.285||y>=.405||x>.348+rim)assert.equal(ok,old);
         if(ok!==old)moving++;
         profiles++
      }
   }
   if(difficulty!==2)for(const y of [.285,.405]){
      const margin=v=>{
         let lo=0,hi=1;
         for(let j=0;j<28;j++){const x=(hi+lo)*.5;if(hit(x,v))lo=x;else hi=x}
         return lo
      };
      assert(abs(margin(y-.00001)-margin(y+.00001))<.00001);
   }
}
assert(moving>0);
console.log('短铳与衣领',poses,'帧，过肩线',above,'次，剖面',profiles,'笔，连接处',moving,'笔，严格瞄准、帽沿、既有命中与远处空隙未变')
