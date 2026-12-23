'use strict';
// Only real input to the campaign. The scene supplies the location of
// the lashing, the men and the relative heights after the shot.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story,cam}=engine;
 const {pad,start,play,look,state,press,tap,find,step,reset}=require('./roam.cjs').pilot(engine,api);
 const scene=()=>story.encounter(),screen=()=>scene().curtains[0];
 const pos=e=>cam.position.clone().set(e.x,e.y,e.z).project(cam);
 const error=e=>{
   const a=pos(e),m=cam.projectionMatrix.elements;
   return [Math.atan(a.x/m[0]),Math.atan((a.y-.1)/m[5])]
 };
 const limit=x=>Math.min(100,Math.max(-100,x)),fmt=n=>+(n||0).toFixed(3);
 const go=on=>{if(pad)pad.steer(0,on?-1:0);else{press('KeyW',on);press('ShiftLeft',on)}};
 function train(e,n){
   for(let i=0;i<n;i++){
     const a=error(typeof e==='function'?e():e),q=state();
     const gain=(1-q.ads*(q.fps&&q.weapon==='rifle'?.63:.49))*(q.aimed?.72:1);
     look(limit(a[0]/(.00255*gain)),limit(-a[1]/(.00226*gain)));step()
   }
 }
 const layer=engine.scene.getObjectByName('最后一骑 · 行军');
 const haze=layer.getObjectByName('铳口 · 白烟');
 const sign=x=>Math.atan2(Math.sin(x),Math.cos(x));
 let steps=0,cloud=0,passed=0;
 const station=z=>{
   start();go(true);play(18,q=>q.p.z<=z);go(false);play(.37);
   const b=screen();assert(b&&!b.cut&&b.height>1.58);
   press('Aim',true);train(b,18);play(.17);
   return b
 };
 const pressShot=()=>{tap('Fire');step();press('Aim',false)};
 if(process.env.GATE_RUNS)return checkGuard();
 station(1223);
 assert.notEqual(scene().sight,'cord');pressShot();play(.94);
 assert(!screen().cut);assert.equal(state().shotCount,1);assert.equal(state().shotHits,0);
 reset();
 for(const z of [1209,1203,1199,1196]){
   const b=station(z),sentry=()=>scene().soldiers[b.idx];
   const hp=sentry().hp;
   assert.equal(scene().sight,'cord','红结 '+z);
   const stock=state().stock;
   pressShot();assert(screen().cut&&sentry().hp===hp);
   assert.equal(state().shotHits,1);assert.equal(state().shotCount,1);assert.equal(state().kills,0);
   assert.equal(state().ammo,0);assert.equal(state().stock,stock);
   let last=screen().height,sawRoll=false;
   for(let frame=0;frame<15;frame++){
     const a=screen();
     assert(a.height<=last+.005&&a.height>.743&&a.height<1.6);last=a.height;
     assert(a.boards[3]>=a.boards[0]+.31);
     if(a.age>.077&&a.age<.34)sawRoll=true;
     if(z===1209&&frame===8){
       const was=screen();tap('Escape');assert.equal(state().mode,'pause');
       play(.78);assert.deepEqual(was,screen());tap('Escape');assert.equal(state().mode,'play');
     }
     step()
   }
   assert(sawRoll,'分段下落');
   assert.equal(sentry().activity,'躲避');
   if(pad)find('stSwitch').click();else tap('Digit2');
   play(.28);
   assert.equal(state().weapon,'pistol');assert.equal(state().shotCount,1);
   assert(screen().height<.78);assert.equal(scene().sight,undefined);
   const lit=haze.children.filter(p=>p.visible);
   assert(lit.length>=5);
   // A conservative alpha bound independent of texture, angle or aspect.
   const alpha=1-lit.reduce((v,p)=>v*(1-p.material.opacity),1);
   cloud=Math.max(cloud,alpha);assert(alpha>0&&alpha<.72,'硝烟叠加 '+alpha);
   press('Aim',true);train(()=>({...sentry(),y:sentry().chest}),13);
   pressShot();play(.18);
   assert.equal(state().shotCount,2);assert.equal(state().shotHits,2);
   assert.equal(sentry().hp,0);assert.equal(state().stock,stock);
   passed++;reset()
 }
 // Interrupt an actual reload behind the screen. It cannot be completed
 // while running and there is no teleport to the next firing position.
 const c=station(1197),actor=()=>scene().soldiers[c.idx];
 let waited=0;
 for(;waited<480;waited++){
   const e=actor();
   if(e.hp&&e.reload>1.8&&e.reload<6.3&&!e.seen&&scene().sight==='cord')break;
   if(!e.hp||state().mode!=='play')break;
   train(c,1)
 }
 assert(waited<480&&actor().reload&&actor().hp,'装填时机 '+waited);
 const post=actor();pressShot();assert(screen().cut);
 let room=false,away=0,ready=0;
 for(let frame=0;frame<140;frame++){
   const a=actor();step();const e=actor();
   if(!e?.hp||state().mode!=='play')break;
   if(e.retreat){
      room=true;assert(e.reload>0&&!e.shot&&!e.aiming);
      const dx=e.x-a.x,dz=e.z-a.z,d=Math.hypot(dx,dz);
      if(d>.001){
        assert(d<.11);assert(Math.abs(sign(Math.atan2(dx,dz)-e.dir))<.55);
        assert.equal(e.reload,a.reload);steps++;
      }
   }else if(room&&e.reload<a.reload)ready++;
   away=Math.max(away,Math.hypot(e.x-post.x,e.z-post.z));
 }
 assert(room&&steps>8&&away>1.21&&ready>1);
 console.log(pad?'触屏':'键鼠','木障挡弹，绳断未伤人，落板后换枪',passed,'次，烟团叠加上界',fmt(cloud),'装填中撤开',fmt(away),'米，转身步行',steps,'帧')
 function checkGuard(){
  const lines=[1203,1199,1206,1210,1203,1196];
  let total=0,count=0,pass=0,clip=0;
  for(const [i,z] of lines.entries()){
    start();
    const actor=layer?.getObjectByName('行军 · 侍卫');assert(actor);
    go(true);play(19,q=>q.p.z<=z);go(false);play(.25);press('Aim',true);
    const b=screen();if(i!==4)train(b,17);
    let best=20,blocked=0,nearest=100,walked=0,prev;
    const pos=()=>actor.position;
    const v=cam.position.clone(),vec=cam.position.clone();
    for(let k=0;k<179;k++){
      const p=pos(),x=p.x,y=p.y,zz=p.z;
      vec.set(0,.1,.5).unproject(cam).sub(cam.position).normalize();
      v.set(x,y,zz).sub(cam.position);const forward=v.x*vec.x+v.z*vec.z;
      const lateral=Math.abs(vec.x*v.z-vec.z*v.x),h=vec.y*forward-v.y;
      if(forward>.13&&forward<14&&h>0&&h<1.83){
         best=Math.min(best,lateral);
         if(lateral<.32)blocked++
      }
      nearest=Math.min(nearest,Math.hypot(x-state().p.x,zz-state().p.z));
      if(prev){
        const moved=Math.hypot(x-prev.x,zz-prev.z);if(moved>.18)clip++;
        walked+=moved
      }
      prev={x,z:zz};
      if(i===5&&k===19){tap('Fire');step()}
      else step()
    }
    press('Aim',false);
    total+=blocked;count+=179;if(!blocked)pass++;
    console.log('让枪',z,fmt(best),blocked,fmt(nearest),fmt(walked),fmt(pos().x),fmt(pos().z),state().p.hp);
    reset()
  }
  assert.equal(clip,0);assert.equal(total,0);
  console.log('侍卫撤退',pass,'段，枪线内',total,'帧，共',count,'帧')
 }
};
