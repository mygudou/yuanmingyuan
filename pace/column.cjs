'use strict';
// A guard's visible heading and the displacement of his boots must agree,
// even during a change of orders. Time in seconds, dimensions in metres.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {sin,cos,atan2,hypot,abs,max,min,PI}=Math;
const patrol=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/patrol.js','utf8')+'\nGardenPatrol');
const nav={floor:()=>0,clear:()=>true},player={x:-78,z:102};
const wrap=a=>atan2(sin(a),cos(a));
const man=(x,z,dir,v,X,Z,side)=>({x,z,y:0,dir,v,X,Z,side,hp:100,blocked:0,travel:0,turn:0});
let frames=0,steps=0,drills=0,skipped=0,nearest=10,slip=0;
function pass(title,dt,team,free,delay){
 const ground={free};
 for(let t=0;t<19;t+=dt){
   frames++;
   for(const e of team){
     if(!e.v||e.done)continue;
     if(delay?.(e,t)){
        patrol.stop(e);
        continue
     }
     const {x,z,dir}=e;
     e.done=patrol.walk(e,e.X,e.Z,e.v,dt,nav,ground,team,player,.13,t);
     const d=hypot(e.x-x,e.z-z),yaw=wrap(e.dir-dir);
     assert(abs(yaw)<=dt*5.11&&d<=e.v*dt+.00001,title);
     assert(!e.strafe&&free(e.x,e.z,.305)&&e.blocked<.64,title);
     e.turn+=abs(yaw);
     if(d>.0003){
       steps++;
       assert(e.stepTime===t&&abs(e.stepPace*dt-d)<.00001,'收脚前的步幅 '+title);
       e.travel+=d;
       const angle=abs(wrap(atan2(e.x-x,e.z-z)-e.dir));
       slip=max(slip,angle);
       assert(angle<=.201,title);
       for(const o of team)if(o!==e){
          nearest=min(nearest,hypot(o.x-e.x,o.z-e.z));
          assert(nearest>=.84999,title)
       }
     }else if(e.travel>.13&&!e.done&&!e.waitStep)skipped++
   }
   if(team.every(e=>!e.v||e.done)){
      for(const e of team)if(e.v){
        assert(hypot(e.X-e.x,e.Z-e.z)<.131&&e.turn<6.36,title);
        assert(!e.bypass,title)
      }
      drills++;
      return
   }
 }
 assert.fail(title+' 没能到达')
}
// Single obstacles are rotated independently of the line of travel.
for(const kind of ['lane','post','chest','box','guard'])
for(const dt of [.016,.04,.064,.078])for(const v of [1.22,1.85,2.83])
for(const side of [1,-1])for(const a of [0,.34,-.69,1.22])for(const u of [0,.4,.8,1.4]){
 const team=[man(u*side,0,side*(a+u*.82),v,0,8,side)];
 if(kind==='guard')team.push(man(0,3.64,0,0));
 const w=kind==='post'?.16:kind==='chest'?.46:.69;
 const depth=kind==='post'?.16:kind==='chest'?.32:.39;
 pass([kind,dt,v,side,a,u].join('/'),dt,team,(x,z,r=.305)=>kind==='guard'||kind==='lane'||
    abs(x*cos(a)-(z-3.64)*sin(a))>=w+r||abs(x*sin(a)+(z-3.64)*cos(a))>=depth+r)
}
assert(skipped<=6);
console.log('独行过障',drills,'组，额外收步',skipped,'次');
for(const kind of ['meet','hall','cross','pair','file','stalls','fences','arches'])
for(const dt of [.02,.04,.078])for(const v of [1.36,2.73])for(const side of [-1,1])
for(const ratio of (['stalls','fences','arches'].includes(kind)?[1]:[.72,1,1.16]))
for(const o of [-.63,.052,.92])for(const b of [0,.31,.68]){
 const team=[man(side*b,0,0,v,0,10,side)],boxes=[];
 const wall=kind==='hall'?1.35:100;
 if(kind==='meet'||kind==='hall'){
    team.push(man(0,10+o,PI,v*ratio,side*b,0,ratio>1?side:-side))
 }else if(kind==='cross'||kind==='pair'){
    team.push(man(-4*side,5+o,side*PI/2,v*ratio,6*side,5+o,1));
    if(kind==='pair')team.push(man(-5.63*side,5+o,side*PI/2,v*ratio,4.5*side,5+o,-1))
 }else if(kind==='file'){
    team.push(man(0,1.44,0,v*ratio,0,13+o,1));
    boxes.push([0,5,.17,.17])
 }else{
    const w=kind==='stalls'?.43:kind==='arches'?.19:.66;
    boxes.push([-side*.22,3.72,w,.27],[side*(.22+b),5.65+o,w,.38]);
    if(kind==='arches')boxes.push([side*(1.49+b),3.72,.17,.17],[-side*1.42,5.65+o,.17,.17])
 }
 pass([kind,dt,v,side,ratio,o,b].join('/'),dt,team,(x,z,r=.305)=>abs(x)+r<=wall&&
   !boxes.some(([cx,cz,w,h])=>abs(x-cx)<w+r&&abs(z-cz)<h+r))
}
console.log('会车、交叉、跟队和双排障碍',drills-1920,'组');
// The man in front waits to load. A follower should not pass, arrive
// first and leave the leader no way back into the column.
for(const dt of [.02,.04,.078])for(const v of [1.36,2.73])for(const side of [-1,1])
for(const offset of [1.16,1.74,2.3])for(const wait of [.46,1.31,2.76])for(const reverse of [true,false])
for(const width of [.88,1.27,4]){
 const lead=man(side*.23,offset,0,v*.85,.04,12.2,side);
 const team=[man(side*.03,0,0,v,0,9.2,side),lead,man(-side*.08,-1.66,0,v,-side*.05,7.38,side)];
 if(reverse)team.reverse();
 pass(['load',dt,v,side,offset,wait,reverse,width].join('/'),dt,team,(x,z,r=.305)=>abs(x)+r<=width,e=>{
   if(e!==lead||e.z<4.38)return false;
   if(e.down>=wait){e.reload=0;return false}
   e.down=(e.down||0)+dt;e.reload=1;return true
 })
}
console.log('队列过门装填',drills-3864,'组。共',frames,'帧，',steps,'步，最小间距',nearest.toFixed(3),'米，最大朝向差',(slip*180/PI).toFixed(1),'度');

// The approach to the pavilion rises more than a metre. Carry the
// height of the previous footstep on both the outward and return trip.
let hills=0;
for(const dt of [.016,.04,.064,.078])for(const v of [1.36,1.85,2.56,3.18])
for(const sign of [-1,1])for(const grade of [.18,.34,.54]){
 const floor=(x,z)=>grade*max(0,min(5,z-1))+.06*sin(.8*x);
 const bank={floor,clear:(x,z,y)=>abs(floor(x,z)-y)<.478};
 const post={free:()=>true};
 const e=man(0,sign>0?0:6,sign>0?0:PI,v,0,sign>0?6:0,sign);
 e.y=floor(e.x,e.z);
 const end=patrol.watchEnd(e.x,e.z,e.y,e.X,e.Z,bank,post);
 assert(end&&end[0]===e.X&&end[1]===e.Z);
 for(let t=0;t<8;t+=dt){
   e.done=patrol.walk(e,e.X,e.Z,v,dt,bank,post,[e],player,.13,t);
   assert(!e.bypass&&!e.blocked&&abs(e.x)<.0001,'坡道误判 '+[dt,v,grade,sign]);
   assert(abs(e.y-floor(e.x,e.z))<.00001);
   if(e.done)break
 }
 assert(e.done);hills++;
 const wall={clear:(x,z,y)=>bank.clear(x,z,y)&&(z<5.73||z>5.92),floor};
 const short=patrol.watchEnd(0,0,0,0,6,wall,post);
 assert(short&&short[1]<5.43&&short[1]>5.2);
 const h=man(0,0,0,v,0,6,sign);
 for(let t=0;t<7;t+=dt){
    patrol.walk(h,0,6,v,dt,wall,post,[h],player,.13,t);
    assert(h.z<5.74)
    if(h.blocked>.5)break
 }
 assert(h.blocked>.5)
}
const seeker={search:[0,10],side:1,x:0,z:0,dir:0,role:'patrol',lastStride:4.98,pace:1.83,searchTime:5};
for(let i=0;i<22;i++){
 const looking=patrol.lastLook(seeker,5+i*.04,.04);
 assert.equal(looking,i<16);assert(!seeker.move&&abs(seeker.dir)<.3)
}
assert(!patrol.lastLook({...seeker,alarm:true},5.16,.04));
console.log('坡道往返、墙角收步、失去目标先看再折回',hills,'组');
// Test both character rigs, including interrupted reloads with full
// cover and leaving low cover in the middle of the fastest rise.
const stance=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/actors.js','utf8')+'\ngardenGuardStance');
let lifts=0,biggest=0,fastest=0;
for(const imported of [false,true]){
   const {drill,chest,kneePhase}=stance(imported);
   for(const dt of [.016,.033,.04,.044,.052,.064,.073,.079,.093])
   for(const lower of [0,1])
   for(const wall of [0,.25,.65,.96])
   for(const edge of [wall,0,.96])
   for(let i=0;i<=80;i++){
      const e={hp:1,kneeDepth:i/80,knee:kneePhase(.233*i/80),reload:3,doubt:1};
      const before=chest(0,wall,0,e.knee);
      drill(e,.38,dt);
      assert(abs(e.knee-kneePhase(.233*i/80))<1e-10,'手举起后仍在下蹲');
      e.doubt=0;e.hp=0;e.departure=8.62;
      drill(e,lower?.4:0,dt);
      const cover=edge+(wall-edge)*Math.exp(-dt*8.7);
      const jump=abs(chest(0,cover,0,e.knee)-before);
      if(edge===wall)fastest=max(fastest,jump/dt);
      biggest=max(biggest,jump);
      assert(jump<.122,JSON.stringify({jump,dt,imported,lower,wall,edge,i}));
      lifts++
   }
}
console.log('掩体旁起身与俯下',lifts,'次，最高单帧变化',Math.round(biggest*1000),'毫米，原地峰值',fastest.toFixed(2),'米/秒');

// Leaving a search after hearing a diversion must afford time to duck.
// A sound through a plank alone must never grant a sightline.
{
 const create=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/inquiry.js','utf8')+
     '\nmakeGardenInquiry',{GardenPatrol:patrol});
 const search=create(nav);
 let checks=0;
 for(const phase of ['look','approach','inspect','watch','return'])
 for(const kind of ['china','horse','watchBlock'])
 for(const dt of [.016,.04,.044,.064,.078])
 for(const ready of [0,.7,1.53,3.33])
 for(const set of [0,7.96,9.07])
 for(const clear of [false,true]){
   const now=8.17;
   const e={...man(1,0,0,1,3,3,1),trigger:ready,setFeet:set,move:1,alarm:true,clear,
      inquiry:{phase,start:6.4,time:8,kind,lead:phase!=='watch'}};
   assert(!search.tick(e,now,dt,()=>{throw Error('收步时仍在寻路')}));
   assert(!e.inquiry&&e.clear===clear);
   if(clear){
      assert(!e.move&&e.trigger>=ready&&e.setFeet>=set);
      assert(e.trigger+e.setFeet-now>1.85+dt)
   }else assert(e.trigger===ready&&e.setFeet===set);
   checks++
 }
 console.log('查响声后停步',checks,'组，瓷片、马嘶、梆子，原先的停顿不缩短');
}
