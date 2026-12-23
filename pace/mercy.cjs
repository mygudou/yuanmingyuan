'use strict';
// The first courtyard, live shots and a live weapon. Neither a scene
// selector nor a saved inventory is used to put the player in position.
const assert=require('node:assert/strict');
module.exports=function mercy(engine,api,onAcquire,onGround){
 const {story,cam}=engine;
 const {start,step,play,state,press,tap,find,look,pad,reset,dt,walk}=require('./roam.cjs').pilot(engine,api);
 const front=()=>story.encounter(),team=()=>front().soldiers,by=id=>team().find(e=>e.id===id);
 const tag=pad?'触屏':'键鼠';
 const move=go=>{if(pad)pad.steer(0,go?-1:0);else{press('KeyW',go);press('ShiftLeft',go)}};
 const turn=(x,z)=>{
    const s=state(),a=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw;
    return Math.atan2(Math.sin(a),Math.cos(a))
 };
 const cut=n=>Math.min(135,Math.max(-135,n));
 function face(o,fine=false){
   const gain=1-state().ads*.63;
   let dy=0;
   if(fine){
      const pt=cam.position.clone().set(o.x,o.chest,o.z).project(cam);
      const k=Math.tan(cam.fov*Math.PI/360);
      dy=(Math.atan(.1*k)-Math.atan(pt.y*k))/(.00226*gain)
   }
   look(cut(turn(o.x,o.z)/(.00255*gain)),cut(dy))
 }
 function approach(){
    start();move(true);play(17,s=>s.p.z<=1190);move(false);
    const spent=()=>team().find(o=>o.hp&&o.reload>6.5);
    play(10,s=>spent()||s.id||s.mode!=='play');
    assert(spent(),'近身前守兵已开第一枪');
    return spent().id
 }
 function level(id){
   play(.25);press('Aim',true);
   for(let i=0;i<54&&!state().mayDisarm;i++){
     face(by(id),true);step()
   }
   assert(state().mayDisarm,'瞄住装填中的士兵时可示意放下');
   assert(by(id).hesitation>=.25);assert.equal(state().shotCount,0);
   assert.match(find('stPrompt').textContent,/犹豫/);
   if(pad)assert(find('stHand').children.some(b=>!b.hidden&&b.dataset.key==='KeyU'&&b.textContent==='缴械'));
   assert.equal(front().drops.length,0)
 }
 function take(){
   const id=approach();level(id);
   if(!onAcquire&&!onGround){
     const stance=by(id).knee,dir=state().yaw;
     play(1.86);
     assert.equal(by(id).knee,stance,'等玩家读完决定时保持膝盖高度');
     assert.equal(state().yaw,dir,'不跟着士兵转动镜头');
     assert(state().mayDisarm&&!by(id).disarmed,'出现提示后容许停下来读字');
     if(pad)assert(find('stHand').children.some(b=>!b.hidden&&b.dataset.key==='KeyU'&&b.textContent==='缴械'))
   }
   const here=state().p,span=o=>Math.hypot(here.x-o.x,here.z-o.z);
   const beforePass=span(by(id));
   tap('KeyU');step();
   assert.equal(by(id).activity,'举手');assert(by(id).disarmed&&by(id).leaving);
   assert(!state().mayDisarm);
   assert.doesNotMatch(find('stPrompt').textContent,/左键开火|点「射击」/);
   assert.deepEqual(state().kit.disarmed,[id]);
   assert.equal(front().drops.length,1);assert.equal(front().drops[0].id,id);
   assert(!front().drops[0].landed&&!state().kit.improved);
   assert.equal(state().kills,0);assert.equal(state().kit.fallen.length,0);
   press('Aim',false);
   play(1.4,s=>front().drops[0].landed);assert(front().drops[0].landed);
   if(!onGround&&!onAcquire){
     const reach=beforePass-span(front().drops[0]);
     assert(reach>=1&&reach<=3.31,'空地上向玩家推枪，留出走去接枪的距离');
     console.log(tag,'保持姿势，枪向前送了',reach.toFixed(2),'米');
     play(.82,()=>by(id).answered>0);
     assert(by(id).answered>0&&team().some(o=>o.replying&&!o.shot),'同伴看见手势，收住枪口');
   }
   const gun=front().drops[0];assert.equal(front().withinReach,null);
   for(let i=0;i<18;i++){
     const x=turn(gun.x,gun.z);
     if(Math.abs(x)<.04)break;
     face(gun);step()
   }
   move(true);
   for(let i=0;i<90&&front().withinReach!==id;i++){face(gun);step()}
   move(false);assert.equal(front().withinReach,id,'落枪可以走近');
   if(onGround)return onGround({step,play,state,press,tap,find,look,pad,reset,walk,gun,face,by});
   if(!onAcquire){
     step();
     const message=find('stPrompt').textContent;
     if(pad)assert(find('stHand').children.some(b=>!b.hidden&&b.dataset.key==='Digit1'&&b.textContent==='拾枪'));
     else assert.match(message,/拾线膛枪/);
     console.log('接枪',tag,state().p.hp,message,team().filter(o=>o.replying).length,'人压枪')
   }
   tap('Digit1');play(.4);
   const q=state();
   assert.deepEqual([q.kit.improved,q.ammo,q.stock,q.kit.salvaged,q.kit.loadShort,q.kills,q.shotCount],[true,1,15,5,1,0,0]);
   assert.equal(front().drops.length,0);
   if(!pad)tap('Digit1');step();assert.equal(state().stock,15);
   console.log('缴械',tag,'守兵',id,'放枪、举手、离开，捡到线膛枪，备弹',q.stock,'未开枪，未击倒');
   if(onAcquire)return onAcquire({step,play,state,press,tap,find,look,pad,reset,walk});
   if(pad)return;
   if(!state().crouch)tap('KeyC');
   if(!state().smoke)tap('KeyG');
   play(20,s=>s.cleared||s.mode!=='play');
   assert(state().cleared&&state().mode==='play');
   for(let i=0;i<440&&!state().index;i++){
     const s=state(),d=s.speaker||{x:s.route[0][0],z:s.route[0][1]};
     if(!s.ready&&!s.arrived)look(turn(d.x,d.z)/.00255,0);
     press('KeyW',!s.ready&&!s.arrived);
     press('KeyE',s.ready&&!s.arrived);step()
   }
   press('KeyW',false);press('KeyE',false);
   const inventory=s=>[s.index,s.kit.improved,s.ammo,s.stock,s.kit.salvaged,s.shotCount,s.kills,s.kit.disarmed,s.kit.fallen];
   const before=inventory(state());assert.equal(state().index,1);
   tap('Escape');story.actions.quit();story.actions.continue();story.actions.next();play(.22);
   assert.deepEqual(inventory(state()),before);
   assert.equal(front().drops.length,0);
   console.log('缴械',tag,'从下一个路标继续，火器、备弹和放行手记一致，地上没有重复的枪')
 }
 function leave(){
    const id=approach();level(id);
    play(.15);assert(!by(id).disarmed,'长按瞄准不能代替玩家做决定');
    press('Aim',false);play(.37);
    assert(!state().mayDisarm&&!by(id).hesitation);
    assert(!state().kit.disarmed);assert.equal(front().drops.length,0);
    console.log('缴械',tag,'收枪不改变双方物品')
 }
 function close(){
   const id=approach();move(true);
   let from,span=0,frames=0;
   for(let i=0;i<165;i++){
     const e=by(id);
     if(!from){
       if(e.dist<2.55){move(false);from=e}
       else face(e)
     }
     step();
     const next=by(id);
     if(next.activity==='找退路'||e.activity==='找退路'){
       const x=next.x-e.x,z=next.z-e.z,d=Math.hypot(x,z);
       if(d>.0001){
         assert((Math.sin(next.dir)*x+Math.cos(next.dir)*z)/d>.864,'退开时横移');
         assert(d<dt*2.6);span+=d;frames++
       }
       assert(!next.aiming&&!next.shot);
     }
     if(frames&&next.activity==='装填')break
   }
   assert(from&&frames>=6&&span>1.2&&by(id).dist>from.dist+.6,JSON.stringify({from:from?.dist,span,frames,end:by(id)?.dist}));
   assert(!state().kit.disarmed);assert.equal(front().drops.length,0);
   console.log('让路',tag,'守兵',id,'转身走开',span.toFixed(2),'米，移动',frames,'帧，没有横移、开枪或掉落')
 }
 function returnFire(){
   const id=approach();level(id);tap('KeyU');step();press('Aim',false);
   play(1.12,()=>team().some(o=>o.replying));
   assert(team().some(o=>o.replying));
   // A shot aimed into the sky breaks the pause even if it hits nobody.
   for(let i=0;i<5;i++){look(0,-128);step()}
   tap('Fire');step();play(.36);
   assert.equal(state().shotCount,1);assert.equal(state().kills,0);
   assert(!team().some(o=>o.replying)&&by(id).disarmed&&front().drops.length===1);
   console.log('停火',tag,'玩家鸣枪，旁观者重新戒备，放下的枪还在')
 }
 if(onAcquire||onGround)return take();
 require('./palms.cjs')(engine);
 take();reset();leave();reset();close();reset();returnFire();reset()
};
