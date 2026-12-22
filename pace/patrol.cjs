'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
const drill=vm.runInNewContext(source('patrol')+'\nGardenPatrol');
const streets={free:()=>true},nav={clear:()=>true,floor:()=>0,line:()=>true};
const p={x:1,z:20};
for(const dt of [.016,.04,.078])for(const side of [-1,1]){
 const e={x:0,y:0,z:0,dir:Math.PI,home:[0,0],nextOrder:0,side,hp:100,blocked:0,dist:20,order:'flank'};
 const squad=[e,{x:5,z:5,hp:100,clear:true,alarm:true,warning:1}];
 assert.equal(drill.order(e,squad,1,false),'flank');
 assert.equal(drill.position(e,p,squad,nav,streets,()=>false,'flank'),null);
 const end=drill.position(e,p,squad,nav,streets,()=>true,'flank');
 assert(end&&end.z>0);
 for(const key of ['reload','bash','stun','warning','street']){
   e[key]=1;assert.equal(drill.order(e,squad,1,true),'');e[key]=0
 }
 e.movedUp=true;assert.equal(drill.order(e,squad,1,true),'');
 let turn=0,done=false;
 for(let i=0;i<400&&!done;i++){
   const {x,z}=e;
   done=drill.walk(e,end.x,end.z,end.speed,dt,nav,streets,squad,p);
   const dx=e.x-x,dz=e.z-z,len=Math.hypot(dx,dz);
   if(!len){turn++;continue}
   assert(len<=dt*end.speed+.0001);
   assert((dx*Math.sin(e.dir)+dz*Math.cos(e.dir))/len>.86);
   assert.equal(e.strafe,0)
 }
 assert(turn&&done);assert(Math.hypot(e.x-end.x,e.z-end.z)<.135);
 const {x,z}=e;
 for(let j=0;j<60;j++)drill.walk(e,1,15,3,dt,nav,{free:()=>false},squad,p);
 assert(e.blocked>.8);assert.deepEqual([e.x,e.z,e.move],[x,z,0]);
 e.dist=7;
 const see={visible:true,frontal:true,moving:true,difficulty:1,lit:.97,known:false,gate:true};
 assert(!drill.notice(e,dt,see));
 for(let i=0;i<1/dt;i++)drill.notice(e,dt,see);
 assert(e.notice>.3&&e.notice<.6);
 for(let i=0;i<2/dt;i++)drill.notice(e,dt,{...see,visible:false});
 assert.equal(e.notice,0);
 for(let i=0;i<3/dt;i++)drill.notice(e,dt,see);
 assert.equal(e.notice,1)
}
console.log('守兵先转身再前进，六组步长与方向均未横移。没有射界不换位，受阻不越墙，蹲行离开视线后解除戒备。');

// Sight and sound must agree. A report cannot turn a blind corner, or
// move with the player after the signal. Firing interrupts the gesture.
for(const dt of [.016,.04,.078])for(const how of ['pass','shot','stunned','away','smoke','wall','distracted','alert']){
 const source={x:0,z:0,y:0,hp:100,dir:0,dist:31,clear:true,alarm:true,cover:0};
 const mate={x:0,z:8,y:0,hp:100,dir:0,idx:1};
 const rider={x:1,z:31},squad=[source,mate];
 let clear=true;
 const visible=()=>clear;
 assert(!drill.point(source,squad,rider,2,()=>false));
 assert(drill.point(source,squad,rider,2,visible));
 assert(!drill.point(source,squad,rider,2.1,visible));
 rider.x=17;
 const sample=drill.gesture(source,2.4),w={x:0,y:1.1,z:.4};
 sample.hands(1,w);assert(w.x>.25&&w.y>1.36&&w.y<1.8&&w.z>.19&&w.z<.56);
 for(let t=2;t<3.35;t+=dt){
   if(t>2.2){
     if(how==='shot')source.hp=0;
     if(how==='stunned')source.stun=.82;
     if(how==='smoke'||how==='wall')clear=false;
     if(how==='distracted')mate.drawnTo=6;
     if(how==='alert')mate.alarm=true
   }
   drill.relay(squad,t,visible);
   if(how!=='away')drill.attend(mate,t,dt);
   if(t<2.49)assert(!mate.search);
   assert(!mate.move)
 }
 assert.equal(source.signal,null);
 if(how==='pass'){
   assert.deepEqual(Array.from(mate.search),[1,31]);assert(!mate.alarm);
   assert(mate.answerAt>mate.signalledAt);
   assert(Math.cos(mate.dir)<-.7,'failed to face caller');
   assert.equal(drill.activity(mate,3),'支援')
 }else assert(!mate.search,how+' '+dt)
}
console.log('示警 · 听哨转身、传递旧位置、视线受阻、打断和诱离 24 组通过');
