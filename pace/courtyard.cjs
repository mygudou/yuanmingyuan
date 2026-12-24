'use strict';
// A pressure test, not a model of human aim. While the player walks in
// the open the soldiers react normally. The camera follows a visible
// man for a fixed time; if he has taken cover we fire anyway. No retries,
// teleport, damage injection, steering around obstacles or infinite ammo.
const assert=require('node:assert/strict');
module.exports=function courtyard({story,inputDevice,cam},api){
 const {press,look}=inputDevice;
 const focus=process.env.BREATH==='1';
 const disabled=process.env.BREATH==='0';
 if(disabled){
   const panel=api.document.createElement('section');story.actions.options(panel);
   const setting=n=>n.dataset.rule==='slowAim'?n:n.children.map(setting).find(Boolean);
   const b=setting(panel);assert(b);
   for(let i=0;i<4&&!/关/.test(b.textContent);i++)b.click();
   assert.match(b.textContent,/关/)
 }
 let secondsInFocus=0,exchangeTime=0;
 const state=()=>story.status(),field=()=>story.encounter(),dt=.04;
 const tap=key=>{press(key,true);press(key,false)};
 const play=()=>story.mode==='play';
 function run(seconds,until=()=>false){
   for(let i=0;i<seconds/dt-1e-6&&!until();i++)story.advance(dt)
 }
 const stay=seconds=>run(seconds,()=>!play());
 function approach(close,waitAtGate=0){
   inputDevice.release();story.actions.quit();
   story.actions.start();story.actions.next();
   run(20,play);
   press('KeyE',true);run(6,()=>!state().moment);press('KeyE',false);stay(.2);
   assert.equal(state().index,0);
   assert.equal(state().ammo,1);
   assert(!state().kit.improved);
   stay(waitAtGate);press('KeyW',true);stay(1.7);tap('KeyC');
   run(6,()=>state().dist<42);tap('KeyC');
   run(10,()=>state().dist<close);press('KeyW',false);
   assert(play()&&state().dist<close,'Did not reach courtyard')
 }
 function shoot(seconds,pistol){
   if(!play())return;
   // seen reports an open line of sight, including behind the camera.
   // Only begin the timed aim at a real silhouette in the viewport.
   const man=field().soldiers.find(o=>{
     if(!o.hp||!o.visible||!o.seen||o.leaving)return false;
     const a=cam.position.clone().set(o.x,o.chest,o.z).project(cam);
     return a.z>=-1&&a.z<1&&Math.abs(a.x)<=1&&Math.abs(a.y)<=1
   });
   if(!man)return;
   press('Aim',true);if(focus)press('KeyF',true);
   for(let i=0;i<seconds/dt-1e-6&&play();i++){
     const e=field().soldiers.find(o=>o.id===man.id);
     if(!e)break;
     const screen=cam.position.clone().set(e.x,e.y+(e.reload?.98:1.19),e.z).project(cam);
     if(screen.z>1||screen.z< -1){press('Aim',false);if(focus)press('KeyF',false);return}
     const k=Math.tan(cam.fov*Math.PI/360),s=state();
     const scale=(1-s.ads*(pistol?.49:.63))*(s.aimed?.72:1);
     if(s.focusRate<.999)secondsInFocus+=dt;
     if(s.exchange)exchangeTime+=dt;
     const bounded=x=>Math.min(85,Math.max(-85,x));
     look(bounded(Math.atan(screen.x*k*cam.aspect)/(.00255*scale)),
          bounded((Math.atan(.1*k)-Math.atan(screen.y*k))/(.00226*scale)));
     story.advance(dt)
   }
   if(play()){tap('Fire');stay(dt)}
   press('Aim',false);if(focus)press('KeyF',false)
 }
 function cross(d){
   press('KeyW',true);
   for(let i=0;i<375&&play()&&field().withinReach==null;i++){
     const s=state(),yaw=Math.atan2(d.x-s.p.x,s.p.z-d.z)-s.yaw;
     look(Math.atan2(Math.sin(yaw),Math.cos(yaw))/.00255,0);
     story.advance(dt)
   }
   press('KeyW',false)
 }
 function test(delay,close,wait){
   approach(close);
   stay(wait);shoot(delay,false);stay(.67);
   if(play()){tap('Digit2');stay(.51);shoot(delay,true);stay(1.15)}
   const drop=field().drops[0];
   if(drop&&play()){
     cross(drop);stay(Math.min(delay,.9));
     if(play()){tap('Digit1');stay(.5);shoot(Math.min(1.65,delay),false);stay(1.2)}
   }
   const {p,kit,shotCount,shotHits}=state();
   assert(shotHits<=shotCount);
   return {shots:shotCount,hits:shotHits,gun:+kit.improved,down:+!p.hp,low:+(p.hp<=4),hp:p.hp}
 }
 // Repeat an identical six-stop walk from a fresh game, including
 // different outcomes on the same approach. Count actual discharges
 // and wounds independently. The player never shoots or dodges.
 if(process.env.EXPOSED==='1'){
   const results=[],sides=new Set();
   const panel=api.document.createElement('section');story.actions.options(panel);
   const setting=n=>n.dataset.rule==='captions'?n:n.children.map(setting).find(Boolean);
   const subtitle=setting(panel);assert(subtitle);
   if(/关/.test(subtitle.textContent))subtitle.click();
   assert.match(subtitle.textContent,/开/);
   const ring=api.document.getElementById('rideBearing'),noise=api.document.getElementById('stNoise');
   let passed=0,marked=0,landed=0,wood=0;
   for(const d of [24,26,22,28,30,19]){
     approach(d);
     const start=state().elapsed;
     let hp=state().p.hp,hits=0,shots=0;
     const active=new Set();
     let observed=-1,heard=-1;
     assert.equal(hp,100);
     run(24+dt,()=>{
       const q=state(),f=field(),m=f.passingShot;
       if(m&&m.at!==observed){
         observed=m.at;
         if(m.by){
           assert.equal(q.p.hp,hp,'a passing ball should not hurt');
           assert(ring.classList.contains('graze')&&ring.style.opacity>.25);
           assert(!noise.hidden&&noise.textContent.includes(m.by.where)&&noise.textContent.includes('掠过'),noise.textContent);
           passed++;sides.add(m.by.where)
         }
         if(m.point){marked++;if(m.wood)wood++}
       }
       if(m?.landed&&heard!==m.at){
         heard=m.at;landed++;
         assert(m.point&&Math.abs(m.landed-m.at-m.delay)<dt+.001);
         assert(m.point.distanceTo(m.atEye)<=25.1)
       }
       for(const e of f.soldiers){
         if(e.shot>0){if(!active.has(e.id))shots++;active.add(e.id)}
         else active.delete(e.id)
       }
       if(q.p.hp<hp){
          assert(!ring.classList.contains('graze')&&ring.style.opacity>.33);
          hits++;hp=q.p.hp
       }
       return !play()||hits>=2
     });
     const t=state().elapsed-start;
     assert.equal(state().shotCount,0);
     assert(t>4&&shots>=2&&shots>=hits,'sentries failed to get two rounds away at '+d);
     results.push({d,shots,hits,hp,t:+t.toFixed(2)});
     console.log('站定',d,'米，来弹',shots,'中弹',hits,'余血',hp,'观察',t.toFixed(2))
   }
   console.log('擦身',passed,[...sides],'次，落点',landed,'其中木障或立柱',wood);
   assert.equal(landed,marked);
   assert(passed>3&&sides.has('左侧')&&sides.has('右侧')&&wood>0);
   const repeated=results.filter(v=>v.hits>=2&&v.hp<=36);
   assert(repeated.length>=4,'insufficient pressure '+JSON.stringify(results));
   console.log('六处原地观察',results.reduce((s,v)=>s+v.shots,0),'枪，两次受伤',repeated.length,'处');
   return
 }
 const data=[];
 for(const delay of [.5,.85,1.2,1.6,2,2.6,3.2]){
   const rows=[];
   for(const [close,wait] of [[28,0],[28,1],[25,2],[24,3],[32,1],[31,3]]){
     const row=test(delay,close,wait);rows.push(row);data.push(row)
   }
   console.log(delay,'秒瞄准',rows.map(r=>r.hits+'/'+r.shots+' '+(r.gun?'缴获':'未取')+' HP'+r.hp).join(' | '))
 }
 const sum=(key,rows=data)=>rows.reduce((n,r)=>n+r[key],0);
 const slow=data.slice(24),hp=data.map(r=>r.hp).sort((a,b)=>a-b);
 console.log('宫门直行',data.length,'次，开枪',sum('shots'),'命中',sum('hits'),'缴枪',sum('gun'),
   '倒下',sum('down'),'末段体力中位数',(hp[20]+hp[21])/2,
   '慢瞄试跑',slow.length,'次，重伤或倒下',sum('low',slow),'次');
 // The very slow group gets time to learn even without using smoke.
 // Standing in the open under fire should still be dangerous.
 console.log('停步屏息',secondsInFocus.toFixed(2),'秒');
 if(focus)assert(secondsInFocus>38);
 else if(disabled){assert.equal(secondsInFocus,0);assert.equal(exchangeTime,0)}
 else {
   // The default now provides a short breath when the soldier in
   // the sights is about to fire or has only just fired. No F key.
   console.log('未按屏息键，还击窗口',exchangeTime.toFixed(2),'秒');
   assert(exchangeTime>4&&exchangeTime<=secondsInFocus);
   assert(secondsInFocus<38)
 }
 assert.equal(data.length,42);
 assert(sum('gun')>=32&&sum('gun',slow)>=11,'too few chances to take a rifle');
 assert(sum('low',slow)<=6&&sum('down')<=4,'new player under excessive fire');
 const hurt=data.filter(r=>r.hp<100).length;
 console.log('交火中受击',hurt,'/',data.length);
 if(!focus)assert(hurt>=14,'sentries are too passive in an exchange');
 // An unhurried player used to arrive with only the retreating friendly
 // visible, both sentries covered and the scout behind another screen.
 const arrivals=[0,1,2,3,3.5,4,5,6,7,8,9,10,12,14,20,32];
 for(const delay of arrivals){
   approach(28,delay);
   assert(field().soldiers.some(e=>e.hp&&e.visible&&e.seen&&!e.leaving),'blind gate after '+delay+'s');
   assert.equal(state().p.hp,100,'shot before reaching the first cover')
 }
 console.log('前院',arrivals.length,'种进门时机均能看见放哨者，抵达时未受伤')
};
