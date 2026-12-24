'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const file=n=>fs.readFileSync(__dirname+'/../campaign/'+n+'.js','utf8');
const [line,patrol]=vm.runInNewContext(file('patrol')+'\n'+file('ranks')+'\n[GardenRanks,GardenPatrol]');
const {sin,cos,abs,PI}=Math;
let rounds=0,samples=0,calls=0,late=0,waves=0,ears=0,stopped=0,nods=0;
for(const dt of [1/120,1/60,.04,.052,.064,.106]){
 for(let index=0;index<12;index++){
    const a=PI*index/6;
    for(const scene of ['pair','gather','one','near','hidden','silence','noise','answer','lift','interrupt','powder','spent','blocked']){
       const man=(number,x,z,d)=>
          ({number,x:x*cos(a)+z*sin(a),z:z*cos(a)-x*sin(a),dir:d+a,hp:1,trigger:.26,stun:0,move:1,strafe:.2,cover:index%2?.64:0});
       const leader=man(9,0,2,PI);leader.hp=0;
       const first=man(0,-1,.45,PI/2),other=man(1,3,1,-PI/2),lateMan=man(2,7,1,PI/2);
       const quiet=['hidden','silence','blocked'].includes(scene);
       const company=[leader,first,other,lateMan];
       if(scene==='one')company.length=1;
       if(scene==='pair'||scene==='near'||scene==='noise')company.length=2;
       if(scene==='spent')other.approach='waiting';
       if(scene==='powder')first.reload=other.reload=lateMan.reload=2;
       if(scene==='lift')first.signal={start:12};
       if(scene==='answer')lateMan.reload=.7;
       const visible=(e,f)=>!quiet&&scene!=='noise'&&
          !(scene==='answer'&&f===leader&&e!==first)&&
          !(scene==='near'&&f===leader)&&
          !(scene==='interrupt'&&e!==first);
       if(scene==='hidden'||scene==='silence')for(const e of [first,other,lateMan])e.x+=35;
       const position=company.map(e=>[e.x,e.z]);
       const command=!['silence','gather','blocked'].includes(scene);
       line.broken(company,leader,12,visible,command);
       let sounded=0,hands=0,heard=0,bend=0,turned=0,thud=0,last=-1;
       for(let n=1;n*dt<3.65;n++){
          const now=12+n*dt;
          if(scene==='interrupt'&&now>=12.21)first.stun=2.51;
          line.signal(company,now,visible,(e,seen)=>{
             assert(e.hp&&e.ranks.saw&&!e.stun&&e.approach!=='waiting');
             assert(now-e.ranks.start>=.42-1e-8);
             assert(!sounded);sounded=now;
             if(seen)assert(!e.ranks.solo)
          });
          for(const [i,e] of company.entries()){
             const old=e.dir;
             if(e.stoop)e.stoop=Math.max(0,e.stoop-dt*3.64);
             const held=line.turn(e,dt,now,patrol);
             const label=line.label(e,now),job=line.gesture(e,now);
             assert(e.x===position[i][0]&&e.z===position[i][1]);
             if(held){
                assert(!e.stun&&!e.strafe&&!e.move);
                assert(abs(old-e.dir)<=dt*3.721);
                if(abs(old-e.dir)>.002)turned++;
                assert(!command||e.trigger>=3.1);
                if(e.ranks.solo&&e.stoop>.35)bend++;
                if(label==='循声回头')thud++;
                if(e.ranks.heard&&e.ranks.attend){
                   assert(sounded&&now>=e.ranks.heard&&e.ranks.heard>sounded);
                   if(e.ranks.voice)ears++;
                   heard++
                }
             }else assert(!label&&!job);
             if(job){
                assert(abs(job.yaw)<=.62&&abs(job.gaze)<=.46);
                const barrel={rotation:{x:0,z:0},position:{z:0}};
                job(barrel);assert(Number.isFinite(barrel.rotation.x));
                if(job.nod>.45){
                   assert(e.ranks.heard&&e.ranks.attend&&!e.ranks.lead&&sounded<now);
                   assert(abs(e.ranks.glance)<.59);
                   nods++
                }
                if(job.point>.45){
                   assert(!e.reload&&e.ranks.lead&&!e.ranks.solo);
                   const wrist={x:.27,y:1.31,z:.27};job.hands(1,wrist);
                   assert(wrist.y<1.8&&wrist.y>1.15);
                   last=now;hands++
                }
             }
             samples++
          }
       }
       for(const e of company)assert(!e.ranks);
       if(['blocked','one','silence','hidden'].includes(scene))assert(!turned&&!sounded&&!thud&&!hands);
       if(['noise','near'].includes(scene)){assert(turned&&thud&&!sounded&&!hands);stopped++}
       if(scene==='pair')assert(sounded&&bend&&!hands);
       if(scene==='interrupt')assert(!sounded&&!hands);
       if(scene==='powder')assert(sounded&&!hands);
       if(scene==='answer'||scene==='gather'){
          assert(sounded&&heard&&hands&&last>sounded+.38);
          late++
       }
       if(scene==='spent')assert(!other.ranks&&other.dir===a-PI/2);
       waves+=Number(!!hands);calls+=Number(!!sounded);rounds++
    }
 }
}
assert(nods&&waves&&calls&&ears&&late&&stopped);
console.log('倒下以后',rounds,'组',samples,'帧次，出声',calls,'招手',waves,'应声回头',late,'背向听见',ears,'循声',stopped,'点头帧数',nods);
