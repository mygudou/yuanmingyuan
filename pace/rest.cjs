'use strict';
// Actually walk up to the two different boards in the first courtyard.
// Every shot uses only joystick / WASD, aim, look and the trigger.
const assert=require('node:assert/strict');
module.exports=function rest(engine,api){
 const {story,cam}=engine;
 const {state,pad,dt,start,press,tap,step,play,reset,look,find}=require('./roam.cjs').pilot(engine,api);
 const tag=pad?'触屏':'键鼠';
 const team=()=>story.encounter().soldiers;
 const panel=api.document.createElement('section');
 story.actions.options(panel);
 const button=(k,n=panel)=>n.dataset.rule===k?n:n.children.map(o=>button(k,o)).find(Boolean);
 const toggle=()=>button('toggle').click();
 function move(x,z){
   if(pad){pad.steer(x,z);return}
   press('KeyW',z<0);press('KeyS',z>0);press('KeyA',x<0);press('KeyD',x>0);press('ShiftLeft',z<0)
 }
 function go(left=false,offset=672.26){
   start();move(0,-1);play(17,s=>s.p.z<=(left?1204:1199));
   move(left?-1:1,0);play(1.2,s=>left?s.p.x<=665.73:s.p.x>=offset);
   move(0,0);play(.22);
   assert.equal(state().p.hp,100)
 }
 function low(){
   tap('KeyC');play(.48);
   const s=state();assert(s.rest.near&&!s.rest.up&&s.crouch);
   assert(Math.abs(s.eye-s.p.y-1.04)<1e-4);
   return s
 }
 function point(){
   const project=e=>cam.position.clone().set(e.x,e.chest,e.z).project(cam);
   const x=e=>Math.abs(project(e).x);
   const e=team().filter(e=>e.hp>0&&project(e).z<=1&&x(e)<1.05)
     .sort((a,b)=>+b.seen-(+a.seen)||x(a)-x(b))[0];
   assert(e,'抬头后能看到守兵');
   for(let i=0;i<12;i++){
     const v=team().find(a=>a.id===e.id);
     const p=project(v),k=Math.tan(cam.fov*Math.PI/360),gain=1-state().ads*.63,clamp=a=>Math.min(132,Math.max(-132,a));
     const dx=Math.atan(p.x*k*cam.aspect),dy=Math.atan(.1*k)-Math.atan(p.y*k);
     if(state().target&&Math.abs(dx)+Math.abs(dy)<.008)break;
     look(clamp(dx/(.00255*gain)),clamp(dy/(.00226*gain)));step()
   }
   assert(state().target,'准星落在士兵身上');
   assert(!find('stTrack').textContent.includes('枪口被挡'))
 }
 for(const kind of ['右障','左障','肩后']){
   go(kind==='左障',kind==='肩后'?672.47:672.26);
   if(kind==='肩后')tap('KeyV');
   const under=low();
   if(kind==='右障'){
     assert.match(find('stPrompt').textContent,/探身/);
     assert(!team().some(a=>a.hp&&a.seen),'蹲下藏住');
   }
   press('Aim',true);
   let last=under.eye;
   for(let i=0;i*dt<.66;i++){
     const s=step();
     assert(s.crouch&&s.rest.up&&s.eye>=last-.005);last=s.eye
   }
   const s=play(.4,a=>a.rest.phase===1);
   assert.equal(s.rest.phase,1);assert(s.eye>s.p.y+s.rest.edge+.04&&s.eye<=s.p.y+1.736);
   assert(team().some(a=>a.seen&&a.hp),'露头后也在对方视野内');
   point();
   if(kind==='肩后'){
     // Sweep the sight across the coat. The projected chest was clear
     // while the actual barrel still clipped the far edge of the board.
     let samples=0;
     for(let i=0;i<14;i++){
       look(0,i===0?28:-5);step();
       if(state().target){
         assert.doesNotMatch(find('stTrack').textContent,/枪口被挡/,'可见的衣襟应在枪线上');
         samples++
       }
     }
     assert(samples>=4,'角度覆盖不足 '+samples);point()
   }
   tap('Fire');play(.12);
   assert.equal(state().shotCount,1);
   assert.equal(state().shotHits,1,kind+' 枪线能越过横木');
   press('Aim',false);play(.64);
   assert(state().crouch&&!state().rest.up&&state().rest.phase===0);
   assert(Math.abs(state().eye-under.eye)<.02);
   if(kind==='肩后')tap('KeyV');
   console.log('探身',tag,kind,'木障高',s.rest.edge.toFixed(2),'视点',(s.eye-s.p.y).toFixed(2),'命中后缩回');
   reset()
 }
 go();
 const safe=(label)=>{
   play(.52);
   const s=state();
   assert.equal(s.ammo,1,label);assert.equal(s.shotCount,0,label);
   assert(s.crouch&&!s.rest.up&&s.rest.phase===0,label)
 };
 press('Aim',true);play(.5);low();press('Aim',false);safe('先瞄准再蹲下能躲住');
 press('Aim',true);tap('Fire');step();press('Aim',false);safe('中途放开');
 press('Aim',true);tap('Fire');play(.08);tap('KeyC');press('Aim',false);safe('急蹲');
 press('Aim',true);tap('Fire');step();tap('Escape');
 assert.equal(state().mode,'pause');press('Aim',false);
 if(pad)pad.resume();else tap('Escape');safe('暂停再继续');
 press('Aim',true);tap('Fire');move(-1,0);play(.32);move(0,0);press('Aim',false);safe('走开');
 console.log('探身',tag,'直接下蹲、松手、急蹲、暂停、移开均未误射');
 reset();go();
 tap('KeyC');press('Aim',true);tap('Fire');
 let age=0;
 for(let i=0;i*dt<1.6&&!state().shotCount;i++){
   age=step().rest.phase
 }
 assert.equal(age,1);assert.equal(state().shotCount,1);assert.equal(state().ammo,0);
 press('Aim',false);play(.6);assert(state().crouch&&!state().rest.up);
 console.log('探身',tag,'同帧蹲伏、举枪、叩扳机，起身完成才开火');
 reset();go();low();toggle();
 assert(story.actions.toggle);press('Aim',true);play(.86);
 assert(story.actions.latched.includes('Aim')&&state().rest.up);
 press('Aim',false);safe('点按切换收回');
 press('Aim',true);tap('Fire');step();tap('KeyC');press('Aim',false);
 assert(!story.actions.latched.includes('Aim'));safe('点按切换急蹲');toggle();
 assert(!story.actions.toggle);
 reset();console.log('探身',tag,'切换模式可再按瞄准或蹲下终止');
 go();low();press('Aim',true);tap('Fire');step();
 tap(pad?'SwapGun':'Digit2');play(.7);
 assert.equal(state().shotCount,0,'换枪取消上一次举枪时的点击');
 assert.equal(find('stLoad').textContent,'短铳');
 press('Aim',false);play(.54);press('Aim',true);play(1.12);
 for(let i=0;i<3;i++){look(0,126);step()}
 assert.match(find('stTrack').textContent,/枪口被挡/);
 assert(!state().target);
 const hp=team().map(a=>a.hp);
 tap('Fire');play(.21);
 assert.equal(state().shotCount,1);assert.equal(state().shotHits,0);
 assert.deepEqual(team().map(a=>a.hp),hp,'子弹不能穿木障');
 press('Aim',false);reset();
 console.log('探身',tag,'换枪没有走火，瞄木头能看见遮挡，近距离实弹不穿板')
};
