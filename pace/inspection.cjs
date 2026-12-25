'use strict';
// Verify actual approach, gaze, resumption of a sound order and
// interruption. No second guard is given directions by lying down.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
const {look,drill}=vm.runInNewContext(source('patrol')+'\n'+source('inspection')+'\n({look:GardenInspection,drill:GardenPatrol})');
const {min,max,sin,cos,atan2,abs,hypot,PI}=Math;
const nav={clear:()=>true,floor:()=>0},streets={free:()=>true};
const mk=(x=0,z=-1.6)=>({role:'patrol',hp:100,x,z,y:0,dir:0,clear:true,side:-1,blocked:0,move:0});
const p={x:0,z:0,y:0};
const begin=(a,b)=>look.begin([a,b],p,2);
let looks=0;
for(const add of [{role:'looting'},{hp:0},{clear:false},{y:1.63},{dir:PI},{approach:'waiting'},
         {signal:true},{buddy:true},{alarm:true},{fire:.4},{warning:.7},{retired:true},{stun:1},
         {reload:1},{disarmed:true},{pathIn:[[8,19]]},{inspectBody:true},{trace:true},
         {inquiry:{phase:'watch',kind:'horse',coverPair:{}}},{bound:true},{gateSign:true}]){
   const e={...mk(),...add};
   const b=mk(.25,-6);
   assert.equal(begin(e,b),b);
   assert(!e.exam)
}
for(const dt of [.016,.04,.064,.078]){
   for(const first of [1,1.44,2.1,2.67,3.5,4.9,6.7,8.9,10]){
     for(const yaw of [0,.47,-.79,1.19,-2.71,PI]){
        const k=-first,e=mk(sin(yaw)*k,cos(yaw)*k),players=[e];e.dir=yaw;
        const hard=mk(3,1);hard.clear=false;
        const chosen=begin(e,hard);
        if(first>9.1){assert(!chosen);continue}
        assert.equal(chosen,e);
        let low=0,dwell=0,cross=100;
        for(let t=2;t<11;t+=dt){
           const prior={x:e.x,z:e.z};
           if(!look.check(e,t,dt,(man,x,z,s,h,r)=>drill.walk(man,x,z,s,h,nav,streets,players,p,r,t)))break;
           assert(!e.alarm&&!e.fire&&!e.bash&&e.exam.x===0&&e.exam.z===0);
           const g=look.gesture(e,t),step=hypot(e.x-prior.x,e.z-prior.z);
           cross=min(cross,hypot(e.x,e.z));
           assert(step<=dt*1.87&&e.strafe===0);
           if(g){
             const gun={position:{x:.08,z:.4},rotation:{x:.2,y:0}};
             g(gun);assert(gun.position.z<=.4);
             assert(!e.move&&step===0);
             low=max(low,g.gaze);
             dwell+=dt
           }
        }
        assert(!e.exam&&low>.42&&dwell>=2.37&&cross>=min(.998,first));
        assert(!look.begin([e],p,9));
        looks++
     }
   }
}
for(const kind of ['horse','china']){
 const e=mk(0,-.83),point=[-1,8];
 let resets=0;
 const q=e.inquiry={kind,start:1,time:1.31,phase:'approach',guide:{reset(){resets++}},x:-1,z:8};
 e.dir=PI;e.search=point;e.searchTime=7.8;
 assert(!look.begin([e],p,2));
 e.elbow={at:1.26};
 assert.equal(look.begin([e],p,2),e);
 const walk=()=>assert.fail('already close');
 for(let t=2;t<8;t+=.04)if(!look.check(e,t,.04,walk))break;
 assert(!e.exam&&q.paused>2.5&&q.start===1&&q.time>3.8);
 assert.equal(resets,1);assert(e.search===point&&e.inquiry===q);
 assert(e.searchTime>10.3);
}
for(const key of ['alarm','signal','stun','fire','reload','trace','retired','search']){
 const e=mk();
 assert(look.begin([e],p,2));
 e[key]=key==='search'?[1,2]:true;
 assert(!look.check(e,2.1,.04,()=>assert.fail()));
 assert(!e.exam&&e[key])
}
console.log('检查',looks,'次。身后、遮挡、惊动、原来的口令和新声音已核对。')
// The moving shoulder and the swept area between it and the crouch
// have room on the way up. The compass is not aligned to either street.
let checked=0;
for(let i=0;i<24;i++){
   const a=i*PI/12,man={x:1.13*sin(a),z:1.13*cos(a),yaw:a+1.16};
   const plan={first:man};
   look.footprint(p,plan,a+.32);
   const e=mk(4.2,4.2);
   for(let j=0;j<=10;j++){
      const k=j*.1;
      for(let f=-.73;f<=.73;f+=.073){
         const x=k*(man.x+f*sin(man.yaw)),z=k*(man.z+f*cos(man.yaw));
         assert(!look.ground(e,plan,x,z,0));checked++
      }
   }
   assert(look.ground(e,plan,e.x,e.z,0));
   const step=mk(0,0);
   assert(look.ground(step,plan,.16,.15,.04))
}
{
   const listener=mk(0,5),mate=mk(1,0),t=12;
   const cue=(list,when=10,available=false)=>look.atFeet(list,p,t,when,available,4);
   const q=listener.inquiry={kind:'horse',lead:true,phase:'approach',start:10,time:10,x:0,z:7};
   assert.equal(cue([listener]),'听');
   listener.pace=1.7;
   assert.equal(cue([listener]),'走');
   assert.equal(cue([listener,mate]),'等');
   listener.dir=PI;
   assert.equal(cue([listener]),'听');
   q.phase='return';
   assert.equal(cue([listener]),'回');
   q.phase='inspect';
   listener.dir=0;listener.z=1.52;
   assert.equal(cue([listener]),'偏');
   assert.equal(cue([listener],8),'等');
   listener.z=.61;assert.equal(cue([listener]),'偏');
   listener.z=5;listener.clear=false;listener.dir=PI;q.z=2;
   listener.bootAt=9.99;assert.equal(cue([listener]),'听');
   listener.bootAt=11.9;assert.equal(cue([listener]),'听');
   listener.bootAt=11.3;assert.equal(cue([listener]),'停');
   q.start=4.9;listener.drawnTo=15;
   assert.equal(cue([listener],4.9),'停');
   listener.drawnTo=12.91;assert.notEqual(cue([listener],4.9),'停');
   q.start=10;listener.drawnTo=18;
   assert.equal(cue([listener,mate]),'等');
   mate.exam={phase:'look'};assert.equal(cue([mate],null,true),'近');
   assert.equal(cue([],null,true),'唤')
}
console.log('伏地到起身',checked,'处，近旁、远处与不同声音提示已核对。')


{
 const p={y:.44};
 const duck=(age,pose='fallen',ride=false,dy=0,tilt=0)=>look.underStock({y:p.y+dy},p,{age,pose},ride,{h:p.y,tilt});
 for(const t of [.01,.08,.11,.128,.147])assert(!duck(t));
 for(const t of [.192,.219,.256,.31,.52,.84,7]){
    assert(duck(t));
    assert(!duck(t,'bow')&&!duck(t,'water')&&!duck(t,'')&&!duck(t,'fallen',true));
 }
 assert(!duck(.192,'fallen',false,-.42));
 assert(duck(.202,'fallen',false,.16));
 for(const dt of [1/128,1/60,.04,.064,1/15]){
   for(const z of [-.23,0,.23])for(const tilt of [-.08,0,.08]){
      let over=false;
      for(let t=0;t<.65;t+=dt){
         const hit=duck(t,'fallen',false,z,tilt);
         assert(!over||hit);over=hit
      }
      assert(over)
   }
 }
 console.log('挥下的枪托和帽沿，站立、作揖、马上及五种帧长的坡道核对')
}
