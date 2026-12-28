'use strict';
// The same models, wooden panels, posing, walking and ray test as the gate.
// Use the offline runner's DOM stand-in so there is no WebGL context.
const assert=require('node:assert/strict');
const {T,makeStoryActors,makeStreets,patrol,raw,file}=require('./soldierModel.cjs');
const mercy=new Function('GardenPatrol',file('campaign/mercy.js')+'\nreturn GardenMercy')(patrol);
let frames=0,maximum=1,brow=0,offered=0;
for(const light of [false,true]){
for(const dt of [.04,.064]){
const stage=new T.Group(),rig=makeStoryActors(T,stage,light?null:raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));
const nav={floor:()=>0,line:()=>true,clear:()=>true},world=makeStreets(T,stage,nav,[],{step:()=>true});
const bot=rig.soldier(0);assert.equal(bot.root.userData.tripo,!light);
const rig2=rig.soldier(1);
const rigHeight=new Map();
for(const man of [bot,rig2]){
 if(light){
    const parts=man.root.getObjectByName('步态').children;
    const sleeves=parts.filter(m=>/^下袖|^上袖/.test(m.name));
    assert.equal(sleeves.length,4);
    const lower=sleeves[3],head=parts.find(m=>m.name.startsWith('军帽与面部'));
    const palm=()=>new T.Vector3(0,.286,0).multiply(lower.scale).applyQuaternion(lower.quaternion).add(lower.position);
    const hat=()=>new T.Vector3(.074,.074,.158).applyQuaternion(head.quaternion).add(head.position);
    // Each baked sleeve spans .29 m, the animated limb is .294 m.
    // Compare against its ordinary unfolded length, not the mesh size.
    rigHeight.set(man,w=>{
       if(w?.shade>.999){
          const gap=palm().distanceTo(hat());
          assert(gap<.009,'手背离眉毛 '+gap);brow++
       }
       return sleeves.map(m=>m.scale.y*.29/.294)
    });
    continue
 }
 let joints;man.root.traverse(m=>{if(m.isSkinnedMesh&&m.skeleton.bones.length>15)joints=m.skeleton.bones});
 const lengths=()=>[5,6,8,9].map(i=>joints[i].position.distanceTo(joints[i+1].position));
 const normal=lengths();rigHeight.set(man,()=>lengths().map((v,i)=>v/normal[i]))
}
const fresh=(side,unit)=>{
 const x=669+side*4.41,z=1185,y=0,pattern=side>0?1.75:0;
 const screen={x:669+side*4.48,z:z+.98,y:.78,c:1,s:0,h:.81,w:.58,d:.41};
 if(side===-1)screen.rack={y:0,raised:true};
 const low={x:screen.x-.93*side,z:screen.z,y:.35,c:1,s:0,h:.38,w:.34,d:.38};
 world.place(screen);world.place(low);
 const q={x:screen.x,y:0,z:screen.z,s:0,c:1,parts:[screen,low],side,kind:side<0?3:0,px:669+side*3.5,pz:z,hide:{x,z}};
 const street={q,opened:false,hidden:0,range:22.5,shots:0,wait:.08};
 return {idx:+(side>0),number:side>0?2:0,side,unit,x,y,z,hp:100,street,dist:53.1,dir:0,pattern,
    clear:false,check:0,stun:0,fire:0,alarm:false,move:0,cover:1,bash:0,warning:0,reload:0,blocked:0,stun:0}
};
const team=[fresh(-1,bot),fresh(1,rig2)];

const call=dt===.04;
const settle=call?3.19:15,limit=17+settle,p={x:669,y:0,z:1238};
const scout={unit:rig.soldier(2),x:667.0864,y:0,z:1180.0782,hp:100,idx:2,number:4,dist:34.7,
   dir:.06,cover:0,clear:true,alarm:true},group=team.concat(scout);
let signalled=0;
const seen=(e,o)=>{
   const a=new T.Vector3(e.x,e.y+1.64-.2*e.cover,e.z);
   const b=new T.Vector3(o.x,o.y+1.56-.2*o.cover,o.z),d=a.distanceTo(b);
   return world.reach(a,b,d)>=d-.01
};
const stats={};
let watch=0,lock=0;
for(let n=0;n<limit/dt;n++){
 const now=3.56+n*dt;
 if(n*dt>settle){
    if(call&&!signalled){
       p.z=1214.7177;signalled=now;
       assert(patrol.point(scout,group,p,now,seen))
    }else if(!call||now-signalled>1.63)p.z=1200
 }
 if(call&&scout.signal){
    patrol.relay(group,now,seen,(eye,palm)=>{
       const a=new T.Vector3().copy(eye),d=a.distanceTo(palm);
       assert(palm.y>scout.y+1.2&&palm.z>scout.z+.25);
       return world.reach(a,palm,d)>=d-.01
    });
    const u=scout.unit,work=patrol.gesture(scout,now);
    u.root.position.set(scout.x,scout.y,scout.z);u.root.rotation.y=scout.dir;
    u.pose({who:scout,ground:nav,time:now,move:0,cover:0,work,pitch:-.34,reload:0,fire:0})
 }
 const walk=(e,x,z,v,h,r)=>patrol.walk(e,x,z,v,h,nav,world,team,p,r,now);
 for(const e of team){
    const index=e.idx,u=e.unit,f=e.street;
    if(!f)throw Error('丢岗');
    if(n*dt>settle&&(!call||f.opened))e.alarm=true;
    if(e.fire)e.fire=Math.max(0,e.fire-dt*3.95);
    if(!patrol.attend(e,now,dt)&&!world.update(e,dt,p,team,now,walk)){
      e.clear=true;
      if(!e.fire){
       patrol.stop(e);
       patrol.face(e,Math.atan2(p.x-e.x,p.z-e.z),dt,4.2);
       if(now-e.setFeet>1&&now-e.setFeet<2.49)e.warning=2.49-(now-e.setFeet);
       if(now-e.setFeet>=2.49&&f.shots===0){e.fired=now;e.warning=0;e.fire=1;e.reload=7.5}
      }
      e.cover+=(0-e.cover)*(1-Math.exp(-dt*6))
    }
    const pace=Math.min(1,(e.stepTime===now?e.stepPace/2.43:e.move)||0);
    e.gait=(e.gait||0)+(pace-(e.gait||0))*(1-Math.exp(-dt*15));
    const k=e.clear&&e.alarm&&!e.reload?patrol.fileLift(e,now):0;
    e.watchAim=(e.watchAim||0)+(k-(e.watchAim||0))*(1-Math.exp(-dt*9));
    const reload=e.reload>0?1-e.reload/7.5:0;
    u.root.position.set(e.x,e.y,e.z);u.root.rotation.y=e.dir;
    u.drill(e,reload,dt,null);
    const work=patrol.gesture(e,now)||patrol.look(e,null,now);
    if(work?.shade>.97)watch++;
    if(work?.lockCheck>.97)lock++;
    const pitch=Math.atan2(.2,e.dist)*e.watchAim-(1-e.watchAim)*(.38+.036*Math.sin(now*1.74+e.pattern));
    u.pose({who:e,ground:nav,time:now,move:e.gait,cover:e.cover,work,pitch,reload,fire:e.fire});
    const m=u.muzzle(),b=u.barrel.getWorldPosition(new T.Vector3());
    const d=b.distanceTo(m),clear=world.reach(b,m,d);
    if(!Number.isFinite(d))throw Error('bad pose '+[e.dir,pitch,now,e.cover,reload,e.watchAim]);
    const mode=f.returning?'retire':f.moving?'go':e.reload>0?'load':f.opened&&e.warning?'aim':f.opened?'prepare':'rest';
    const r=stats[mode]??={frames:0,hits:0};
    r.frames++;if(clear<d-.0001)r.hits++;
    r.stretch=Math.max(r.stretch||0,...rigHeight.get(u)(work));
    assert(d>1.3&&d<1.4,'实模长枪');
    if(e.warning||e.fire===1)assert(!e.postArms,'瞄准或出弹时已经离开枪架姿态');
    assert(clear>=d-.0001,[dt,mode,now,e.idx,clear,d].join('/'));
    frames++
 }
}
for(const name of ['rest','go','prepare','aim','retire','load']){
 const r=stats[name];assert(r?.frames&&r.hits===0,name);
 assert(r.stretch<1.001,JSON.stringify(r));
 maximum=Math.max(maximum,r.stretch)
}
if(call){
 assert(team.every(e=>e.signalledAt>signalled&&e.search[1]===1214.7177&&e.fired>e.answerAt));
 assert(team[0].answerAt<team[1].answerAt)
}else assert(watch>30&&lock>17);
assert(team.every(e=>e.fired&&e.street.shots===1&&e.reload===0));
 // At the first left-hand box a short pause can turn into a loop.
 // Sweep the challenge itself, including the frames before the palm
 // comes up. A clear resting pose on the far side is not a clear swing.
 function challenge(dt){
    const u=rig.soldier(0),gun=u.barrel;
    const eye=new T.Vector3(669,1.585,1190.56);
    const e={x:665.404,y:0,z:1185,dir:.574,hp:100,dist:6.62,knee:.369,reload:4.8,unit:u,
       alarm:true,fire:0,clear:true,number:0,side:-1,idx:0,cover:0,stun:0,bash:0,check:0,move:0};
    const person={x:eye.x,y:0,z:eye.z};
    let last;
    for(let i=0;i*dt<.5;i++){
       const now=9+i*dt;
       if(i)assert(mercy.tick(e,person,[e],nav,world,dt,now,true,null,null,0));
       u.root.position.set(e.x,e.y,e.z);u.root.rotation.y=e.dir;
       u.pose({who:e,ground:nav,time:now,work:mercy.gesture(e,now),pitch:-.344,cover:0,reload:1-e.reload/7.5});
       const at=d=>gun.localToWorld(new T.Vector3(0,0,d));
       const butt=at(-.035),end=at(1.38),mark=at(1.341);
       assert(world.reach(butt,end)>=butt.distanceTo(end)-.001,'举手时长枪穿过矮箱');
       assert(world.reach(eye,mark)>=eye.distanceTo(mark)-.001,'守兵收枪时枪管消失在木箱后');
       if(last)assert(last.distanceTo(mark)<dt*8,'枪管突然跳动');
       last=mark;offered++
    }
    assert(mercy.ready(e)&&mercy.lifted(e)===1)
 }
 challenge(dt);
 if(call)challenge(1/120);
}
}
assert(brow>30);
console.log('收枪让出木箱',offered,'帧，遮眉',brow,'帧，木障内外 · 英法军完整和轻量模型，站岗、出障、瞄准、开火、回身、装填',frames,'帧，枪管穿板 0，手臂最长比例',maximum.toFixed(4))
