'use strict';
// Use the actual muzzle flash as the timing mark. No loading a fight
// mid-volley, no generated enemy round and no manual change to health.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 if(process.env.WATCH_LINE)return require('./lanewatch.cjs')(engine,api);
 const {cam,story}=engine;
 const {start,state,look,step,press,tap,reset,play,pad,dt,find}=require('./roam.cjs').pilot(engine,api);
 const v=cam.position.clone();
 const men=()=>story.encounter().soldiers.filter(e=>e.visible&&!e.leaving&&!e.disarmed&&e.hp>0);
 const project=(e,lift=0)=>v.set(e.x,e.chest+lift,e.z).project(cam);
 const clamp=x=>Math.min(127,Math.max(-127,x));
 const track=()=>find('stTrack').textContent;
 function forward(on){
   if(pad)pad.steer(0,on?-1:0);
   else{press('KeyW',on);press('ShiftLeft',on)}
 }
 function right(on){
   if(pad)pad.steer(on?1:0,0);
   else press('KeyD',on)
 }
 function enter(shoulder,z,late=0,x=0){
   start();if(state().fps===shoulder)tap('KeyV');
   assert.equal(state().fps,!shoulder);
   play(.24+late);forward(true);play(28,s=>s.p.z<=z);forward(false);
   if(x){right(true);play(2,s=>s.p.x>=x);right(false)}
   play(x?.22:.29);
   assert.equal(state().p.hp,100)
 }
 function follow(e,lift=0){
   const t=project(e,lift),m=cam.projectionMatrix.elements,q=state();
   const dx=Math.atan(t.x/m[0]),dy=-Math.atan((t.y-.1)/m[5]);
   const gain=(1-q.ads*(q.fps&&q.weapon==='rifle'?.63:.49))*(q.aimed?.72:1);
   look(clamp(dx/(.00255*gain)),clamp(dy/(.00226*gain)));
   return step()
 }
 function one(hit){
   const q=state();assert.equal(q.ammo,1);assert(!q.reload);
   tap('Fire');
   const at=step();
   assert.equal(at.shotCount-q.shotCount,1,'扳机被受伤或换枪吞掉');
   assert.equal(at.shotHits-q.shotHits,Number(hit));
   assert.equal(at.ammo,0);assert.equal(at.stock,q.stock);
   const later=play(.2);
   assert.equal(later.shotCount,at.shotCount);assert.equal(later.shotHits,at.shotHits);
   return at
 }
 const panel=api.document.createElement('section');story.actions.options(panel);
 const setting=n=>n.dataset.rule==='slowAim'?n:n.children.map(setting).find(Boolean);
 function focus(pattern){
   const b=setting(panel);assert(b);
   for(let i=0;i<4&&!pattern.test(b.textContent);i++)b.click();
   assert.match(b.textContent,pattern)
 }
 function trade(shoulder,pistol,n,normal=false){
   enter(shoulder,1196,2.62);
   const rank=e=>{
     const t=project(e);
     return (e.seen?0:6)+(t.z>1?12:0)+Math.hypot(t.x,t.y-.1)
   };
   const id=men().sort((a,b)=>rank(a)-rank(b))[0].id;
   const get=()=>men().find(e=>e.id===id);
   if(pistol)tap(pad?'SwapGun':'Digit2');
   assert.equal(state().weapon,pistol?'pistol':'rifle');
   press('Aim',true);
   let shot=null;
   for(let i=0;i*dt<=10;i++){
     const now=follow(get());
     shot=men().find(o=>o.shot===1);
     if(shot&&now.target&&now.ads>.95)break
   }
   assert(shot);assert.equal(state().p.hp,100);
   // The first enemy ball crosses the player's coat after about
   // 102 ms. Test one tick before, on and after contact at 25 Hz.
   const mark=state().elapsed;
   if(normal){
     // The recommended breath changes real time around the muzzle
     // flash. Count ball flight in simulation seconds in this case.
     for(let j=0;j<25&&state().elapsed-mark<n*dt-.00001;j++)follow(get());
     assert(state().elapsed-mark>=n*dt-.00001);
   }else{
     for(let j=0;j<n;j++)follow(get());
     assert.equal(state().focusRate,1)
   }
   const q=state();assert(q.target&&q.ads>.95);
   const end=one(true),hurt=end.p.hp<q.p.hp;
   console.log(normal?'屏息中还击':'抢在来弹前',shoulder?'肩后':'第一人称',q.weapon,n,q.p.hp,'→',end.p.hp,find('stCallout').textContent);
   reset();
   return hurt
 }
 // Keep the original 25 Hz same-frame collision test at full speed,
 // then exercise the same exchanges with recommended timing enabled.
 focus(/关/);
 // The flash is already on screen. At 40 ms contact is two ticks
 // away, while at 64 ms waiting two more would skip over the hit.
 const tick=Math.max(1,Math.ceil(.101/dt)-1);
 const together=[trade(true,true,tick),trade(true,false,tick),trade(false,true,tick),trade(false,false,tick)];
 if(!process.env.SEED)assert(together.some(Boolean),'没有测到同帧来弹');
 trade(true,true,1);trade(false,false,3);
 focus(/推荐/);
 trade(true,true,1,true);trade(true,false,2,true);
 trade(false,true,2,true);trade(false,false,3,true);
 function board(shoulder,raise){
   enter(shoulder,1199,0,672.26);
   press('Aim',true);
   const get=()=>men().find(e=>e.id===2);
   const hold=(amount,t)=>{
      for(let j=0;j*dt<t-.0001;j++)follow(get(),amount)
   };
   hold(0,1);play(.31);
   const name=track();
   assert(!state().target);
   assert.match(name,shoulder?/枪口被挡/:/抬高一点/);
   assert(!find('stTrack').classList.contains('kit'),'obstruction follows the muzzle');
   const before=state();
   if(raise){hold(.415,.41);play(.04)}
   if(!shoulder&&raise)assert(state().target&&!/抬高一点|枪口被挡/.test(track()));
   if(shoulder)assert.match(track(),/枪口被挡/);
   const after=track();
   const end=one(raise&&!shoulder);
   assert.equal(end.kills-before.kills,Number(raise&&!shoulder));
   assert(!/抬高一点/.test(track()));
   console.log('右障',name,'→',after||'空',find('stCallout').textContent,!!pad);
   reset()
 }
 board(false,false);board(false,true);board(true,true);
 function brace(shoulder,action){
   const clear=action==='open',short=action==='short';
   enter(shoulder,1199,0,clear?0:672.26);
   if(short)tap(pad?'SwapGun':'Digit2');
   press('Aim',true);
   const get=()=>men().find(o=>o.id===(clear?4:2));
   for(let i=0;i*dt<1-.0001;i++)follow(get());
   play(.31);
   const q=state(),hand=find('stFocus').lastElementChild;
   if(clear||short){
      assert(!/架枪/.test(track()));assert.equal(hand.textContent,'屏息');
      press('KeyF',true);const wait=play(.65);
      assert(!wait.rest.high&&wait.eye===q.eye&&wait.shotCount===q.shotCount);
      if(clear){
         // The sentry steps diagonally into the gap after his signal.
         // Breathing cannot bend a shot back to his old position.
         const dx=Math.abs(project(get()).x);
         if(dx>.145)assert(!wait.target,'准星没跟上，不能隔空咬住换位的守兵');
         const refocus=()=>{
           for(let i=0;i*dt<.43-.0001;i++)follow(get());
           return state()
         };
         const steady=refocus();
         assert(!steady.rest.high&&steady.eye===q.eye&&steady.shotCount===q.shotCount);
         assert(steady.target&&Math.abs(project(get()).x)<.057,'屏息跟至胸口，应仍能瞄准');
         one(true);
         console.log('换位跟枪',dx.toFixed(3),'重新瞄准，一发命中',!!pad)
      }
      console.log('屏息不抬高',action,q.weapon,q.eye-q.p.y);
      reset();return
   }
   assert(!q.crouch&&!q.target&&q.rest.near&&q.rest.edge>1.56);
   assert.match(track(),/架枪/);assert.equal(hand.textContent,'架枪');
   press('KeyF',true);
   if(action!=='hold')tap('Fire');
   const first=step();
   assert(first.rest.high&&first.rest.phase>0&&first.rest.phase<1);
   assert.equal(first.shotCount,q.shotCount);
   if(action==='release')press('KeyF',false);
   else if(action==='duck')tap('KeyC');
   else if(action==='walk')forward(true);
   else if(action==='aim')press('Aim',false);
   const top=play(.72);
   assert.equal(top.stock,q.stock);
   if(action==='hold'||action==='snap'){
      assert(top.rest.high&&top.rest.phase===1&&top.eye>q.eye+.08&&top.eye<=q.p.y+1.736);
      if(action==='hold'){
         assert.equal(top.shotCount,0);assert(top.target);
         assert(!/枪口被挡/.test(track()));
         one(true)
      }
      const fired=state();assert.equal(fired.shotCount,1);
      assert.equal(fired.shotHits,1);assert.equal(fired.ammo,0);
      press('KeyF',false);play(.58);
      const low=state();assert.equal(low.eye,q.eye);
      assert.equal(low.shotCount,1);assert(!low.rest.up)
   }else{
      if(action==='walk')forward(false);
      assert.equal(top.shotCount,0);assert.equal(top.ammo,q.ammo);assert(!top.rest.high);
      if(action==='duck')assert(top.crouch&&top.eye===top.p.y+1.04)
   }
   console.log('架枪',shoulder?'肩后':'第一人称',action,q.eye-q.p.y,top.eye-q.p.y,state().shotCount,state().shotHits);
   reset()
 }
 for(const mode of ['hold','snap','release','duck','walk','aim','open','short'])brace(true,mode);
 brace(false,'hold');
 function backOut(what){
   enter(true,1199,0,672.26);
   const toggled=what==='tap';
   const controls=api.document.createElement('section');story.actions.options(controls);
   const getButton=n=>n.dataset.rule==='toggle'?n:n.children.map(getButton).find(Boolean);
   const button=getButton(controls);
   if(toggled){
      button.click();assert(story.actions.toggle)
   }
   // In switch mode the input driver sends a tap on each transition.
   press('Aim',true);
   for(let i=0;i*dt<1-.0001;i++)follow(men().find(e=>e.id===2));
   play(.31);
   assert.match(track(),/架枪/);
   press('KeyF',true);
   tap('Fire');const first=step();assert(first.rest.high);assert.equal(first.shotCount,0);
   if(toggled){
      assert(story.actions.latched.includes('KeyF'));press('KeyF',false);
      assert(!story.actions.latched.includes('KeyF'))
   }else if(what==='pause'){
      tap('Escape');assert.equal(state().mode,'pause');
      if(pad)pad.resume();else tap('Escape')
   }else tap(pad?'SwapGun':'Digit2');
   const later=play(.71);
   assert.equal(later.weapon,what==='draw'?'pistol':'rifle');
   assert.equal(later.shotCount,0);assert.equal(later.ammo,1);
   assert(!later.rest.up);assert.equal(later.rest.phase,0);
   if(toggled){press('Aim',false);button.click();assert(!story.actions.toggle)}
   console.log('架枪中止',what,later.shotCount,later.ammo,later.weapon);
   reset()
 }
 for(const mode of ['pause','draw','tap'])backOut(mode);
 // Do not carry a line of fire through the obstacle on changing view.
 for(const shoulder of [false,true]){
    enter(shoulder,1199,0,672.26);
    press('Aim',true);
    for(let i=0;i*dt<.99;i++)follow(men().find(e=>e.id===2));
    play(.31);const a=state(),clue=track();
    assert(!a.target&&a.ads>.8);assert.match(clue,/抬高一点|枪口被挡/);
    tap('KeyV');step();const q=state();
    assert.notEqual(a.fps,q.fps);assert(!q.target);
    const result=one(false);
    assert.equal(result.kills,a.kills);
    console.log('隔着木障切视角',clue,find('stCallout').textContent,result.shotHits);
    reset()
 }
};
