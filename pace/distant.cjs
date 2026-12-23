'use strict';
// Shoot from the same patch of earth. The three men are part of the
// ordinary simulation. Neither sentry positions nor vision are scripted.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story,cam}=engine;
 const {step,state,play,find,tap,press,look,pad,dt,begin,leave}=require('./teapilot.cjs')(engine,api);
 const tag=pad?'触屏':'键鼠',team=()=>story.encounter().soldiers;
 const panel=api.document.createElement('section');story.actions.options(panel);
 const opt=(key,n=panel)=>n.dataset.rule===key?n:n.children.map(c=>opt(key,c)).find(Boolean);
 if(opt('captions').textContent.includes('关'))opt('captions').click();
 const directions=new Set(),limit=n=>Math.min(124,Math.max(-124,n));
 function aimAt(o){
   const s=state(),a=Math.atan2(o.x-s.p.x,s.p.z-o.z)-s.yaw;
   const d=Math.atan2(Math.sin(a),Math.cos(a));
   const m=cam.projectionMatrix.elements,gain=(1-s.ads*(s.fps?.63:.49))*(s.aimed?.72:1);
   const p=cam.position.clone().set(o.x,o.chest,o.z).project(cam);
   const fine=Math.abs(d)<.38;
   const dx=fine?Math.atan(p.x/m[0]):d,dy=fine?-Math.atan((p.y-.1)/m[5]):0;
   look(limit(dx/(.00255*gain)),limit(dy/(.00226*gain)))
 }
 function gesture(o,label){
   let body;
   engine.scene.traverse(node=>{
      if(!node.userData?.tripo||!node.visible||Math.hypot(node.position.x-o.x,node.position.z-o.z)>.017)return;
      node.traverse(m=>{if(m.isSkinnedMesh&&m.skeleton.bones.length>=17)body=m})
   });
   assert(body,'鸣哨步兵');
   body.updateWorldMatrix(true,true);body.updateMatrixWorld(true);
   const {position,skinIndex,skinWeight}=body.geometry.attributes;
   const xyz=(x,y,z)=>cam.position.clone().set(x,y,z);
   const pt=(x,y,z,k)=>xyz(x,y,z).applyMatrix4(body.skeleton.boneInverses[k])
        .applyMatrix4(body.skeleton.bones[k].matrixWorld).applyMatrix4(body.matrixWorld.clone().invert());
   const lip=pt(-.003,1.538,.099,4),brow=pt(-.002,1.625,.093,4);
   const left=body.skeleton.bones[7].position,right=body.skeleton.bones[10].position;
   let low=10,high=10,tip,shade,lo=10,hi=-10,points=0;
   for(let j=0;j<position.count;j++){
     let id=0;
     for(let k=0;k<4;k++)if(skinIndex.getComponent(j,k)===7&&skinWeight.getComponent(j,k)>.67)id=7;
     if(id!==7)continue;
     const vertex=xyz(0,0,0).fromBufferAttribute(position,j);
     body.applyBoneTransform(j,vertex);points++;
     if(vertex.distanceTo(lip)<low){low=vertex.distanceTo(lip);tip=vertex}
     if(vertex.distanceTo(brow)<high){high=vertex.distanceTo(brow);shade=vertex}
     lo=Math.min(lo,vertex.y);hi=Math.max(hi,vertex.y)
   }
   assert(points>100);
   if(label==='鸣哨')assert(low<.047,'指尖与嘴角相距过远 '+low);
   const f=p=>p?.toArray().map(v=>Math.round(v*1e3));
   console.log('手势',label,body.name,points,'嘴边',f(lip),f(tip),Math.round(low*1000),'眉边',f(brow),f(shade),Math.round(high*1000),'腕',f(left),f(right),'高',Math.round(lo*1000),Math.round(hi*1000))
 }
 const poses=new Set();
 function shot(kind){
   const origin=begin('bridge'),prior=origin.shotCount;
   if(!origin.ammo){tap('KeyR');play(6,s=>s.ammo)}
   assert.equal(state().ammo,1);
   assert.equal(team().length,3);
   if(kind==='foot'){tap('KeyX');play(2.22);assert(!state().ride)}
   if(kind==='hit'){
      for(let i=0;i<21;i++){aimAt(team()[2]);step()}
      press('Aim',true);
      for(let i=0;i<18;i++){aimAt(team()[2]);step()}
      const o=team()[2],point=cam.position.clone().set(o.x,o.chest,o.z).project(cam);
      console.log('准星',point.x.toFixed(4),point.y.toFixed(4),o.dist.toFixed(2),o.seen,state().target);
      assert(state().target)
   }
   tap('Fire');step();
   if(kind==='hit'){
      press('Aim',false);
      assert.equal(state().shotHits,origin.shotHits+1);
      assert(team().some(o=>o.hp<100)||team().length===2)
   }
   assert.equal(state().shotCount,prior+1);
   let alarmState='',first=0,alert=0,mark=false,hp=100,walking=0,travel=0,gap=0,heardAt=0,retired=0;
   let headings=0;
   const alarm=new Set(),calls=new Set(),walked=new Set();
   let before=team(),start=new Map(before.map(o=>[o.id,o.bearing]));
   const stop=kind==='foot'?17:kind==='reload'||kind==='flee'||kind==='smoke'?11:kind==='second'?10:4.1;
   for(let i=1;i*dt<stop;i++){
     if(i===Math.ceil(.43/dt)){
        if(kind==='flee')press('KeyW',true);
        if(kind==='smoke')tap('KeyG');
        if(kind==='aim')tap('Digit2');
        if(kind==='foot'||kind==='reload'||kind==='second')tap('KeyR')
     }
     if(kind==='aim'&&i*dt>.64){
        if(i===Math.ceil(1.25/dt))press('Aim',true);
        aimAt(team()[2])
     }
     if(kind==='second'&&i===Math.ceil(5.72/dt)){assert(state().ammo);tap('Fire')}
     const q=step(),now=team(),t=i*dt;
     if(now.some(e=>e.report))mark=true;
     else if(mark&&!retired)retired=t;
     hp=Math.min(hp,q.p.hp);
     const noise=find('stNoise');
     if(!noise.hidden&&noise.textContent.includes('一声长哨')){
        directions.add(noise.textContent);
        if(!heardAt)heardAt=t
     }
     for(const o of now){
        const old=before.find(e=>e.id===o.id);
        if(kind==='reload'&&o.id===4&&(o.whistled||t>1.5&&o.report==='search')){
           const key=o.whistled?'鸣哨':'遮阳';
           if(!poses.has(key)){gesture(o,key);poses.add(key)}
        }
        if(o.whistled){calls.add(o.id);if(!first)first=t}
        // The first alert now starts with the stock down. Both states
        // require a clear view and an alarm, but only the second means
        // a raised weapon. Track the first hostile reaction, not the
        // end of the grace period before the shot.
        const noticed=o.seen&&(o.activity==='戒备'||o.activity==='举枪');
        if(o.aiming||o.shot||o.reload||noticed||o.hp<100){
           alarm.add(o.id);
           if(!alert){alert=t;alarmState=o.activity}
        }
        if(o.report==='walk'&&old){
           walked.add(o.id);walking++;
           const dx=o.x-old.x,dz=o.z-old.z,d=Math.hypot(dx,dz);
           travel+=d;
           if(d>.001){
              headings++;
              const a=Math.atan2(dx,dz)-o.dir;
              gap=Math.max(gap,Math.abs(Math.atan2(Math.sin(a),Math.cos(a))))
           }
        }
        if((kind==='smoke'||kind==='flee')&&o.report)
           assert.deepEqual(o.bearing,start.get(o.id),'未看清就更新了人影的位置')
     }
     before=now
   }
   press('KeyW',false);press('Aim',false);
   console.log(tag,kind,JSON.stringify({first,heardAt,retired,hp,alert,alarmState,calls:[...calls],walked:[...walked],
      walking,headings,travel:+travel.toFixed(2),gap:+gap.toFixed(3),alarm:[...alarm],rounds:state().shotCount,ammo:state().ammo}));
   if(kind==='reload'||kind==='second'){
      assert.equal(calls.size,1);assert(first>1&&first<3.35);
      assert(heardAt&&Math.abs(heardAt-first)<.24);
      assert(!alert||alert>5.45)
   }
   if(kind==='foot'||kind==='reload'){
      assert.equal(state().ammo,1);assert.equal(state().shotCount,prior+1);
      assert(!alert&&hp===100&&!state().combat);assert(retired>4&&retired<10.25)
   }
   if(kind==='smoke'||kind==='flee'){
      assert(!first&&!heardAt&&!alert&&mark&&hp===100);
      assert.equal(walked.size,1);assert(travel>1.34&&travel<4.62&&gap<.53&&headings>8)
   }
   if(kind==='second'){assert(alert&&alert<9.9);assert.equal(state().shotCount,prior+2)}
   if(kind==='aim'){
      assert.equal(state().shotHits,origin.shotHits);
      assert(alert>1.25&&alert<3.82);tap('Digit1');play(.9)
   }
   if(kind==='hit')assert(!mark&&state().shotHits>origin.shotHits);
   if(!state().ammo&&kind!=='hit'){
      play(1);tap('KeyR');play(7,s=>s.ammo);
      play(8,s=>!s.combat)
   }
   leave()
 }
 for(const kind of ['reload','smoke','flee','foot','second','aim','hit'])shot(kind);
 console.log(tag,'东石桥',...directions,'听声、看清、放烟、骑走、再次开枪、举枪、正面命中')
};
