// Only input through the controller. Deliberately stand in the open and
// raise the musket in the first encounter. Includes first-person poses.
const state=()=>story.status(),{press,look}=story.actions,tap=k=>{press(k,true);press(k,false)};
const dt=.04,step=()=>{story.advance(dt);if(state().mode==='play')story.after();return state()};
let seed=335;
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
story.actions.start();story.actions.next();
for(let i=0;i<500&&state().mode==='coda';i++)step();
assert.equal(state().mode,'play');
assert.equal(state().moment.kind,'musket');
const initial=state();
for(let i=0;i<100&&state().moment.phase!=='reach';i++)step();
assert.equal(state().moment.phase,'reach');
tap('Fire');step();assert.equal(state().shotCount,0);
press('KeyE',true);for(let i=0;i<14;i++)step();
const held=state().moment.grasp;assert(held>.4&&held<.5);
tap('Escape');assert.equal(state().mode,'pause');
const lines=document.getElementById('stRecalled');
assert(lines.hidden);document.getElementById('stRecent').click();
assert(!lines.hidden&&lines.children.some(p=>p.textContent==='一支鸟枪，落在脚边。'));
for(let i=0;i<50;i++)step();
assert.equal(state().moment.grasp,held);
press('KeyE',false);story.actions.resume();
for(let i=0;i<15;i++)step();assert.equal(state().moment.grasp,0);
press('KeyE',true);for(let i=0;i<100&&state().moment;i++)step();press('KeyE',false);
assert(!state().moment);assert.equal(state().p.hp,100);
assert.deepEqual(state().kit,initial.kit);
console.log('宫门拾枪 · 空手不能开枪，暂停与收手后重新握紧，药子和进度不变');
const a=state();
press('KeyQ',true);press('KeyF',true);press('Aim',true);
for(let i=0;i<16;i++)step();
assert.equal(state().auto,false);assert.equal(state().p.x,a.p.x);assert.equal(state().p.z,a.p.z);
press('KeyQ',false);
assert.equal(state().yaw,a.yaw);assert.equal(state().pitch,a.pitch);assert.equal(state().locked,false);
tap('Fire');step();press('KeyF',false);press('Aim',false);
assert.equal(state().ammo,0);
assert(state().sentries.some(e=>e[0]==='alert'&&e[1]==='gun'&&e[2]));
const origin=state().sentries.find(e=>e[1]==='gun')[2];
assert.deepEqual(origin,[a.p.x,a.p.z]);const smokeAt=state().elapsed;tap('KeyG');assert.equal(state().smoke,26);tap('KeyR');
for(let i=0;i<10;i++)step();
const cloud=state().smoke,smokeButton=document.getElementById('stSmoke');
assert(Math.abs(cloud+state().elapsed-smokeAt-26)<.001,cloud);
assert.equal(smokeButton.textContent,'26秒');
tap('KeyG');assert.equal(state().smoke,cloud);
tap('KeyR');assert.equal(state().reload,0);assert.equal(state().stock,a.stock);
tap('KeyR');const steps=new Set();
for(let i=0;i<230&&state().reload;i++){steps.add(state().loadStep);step()}
assert.equal(state().ammo,1,JSON.stringify([state().p.hp,state().reload,[...steps]]));assert.equal(state().stock,a.stock-1);assert.equal(steps.size,4);
assert.equal(smokeButton.textContent,Math.ceil(state().smoke)+'秒');
console.log('烟药等待同步到界面，未备好时再按不提前放烟');
// Even a player who selected automatic travel in the options menu
// cannot use it to cross the first gate under fire.
const group=document.createElement('section');story.actions.options(group);
const pick=(el,k)=>el.dataset.rule===k?el:el.children.map(b=>pick(b,k)).find(Boolean);
const option=pick(group,'access');
assert.equal(state().road.access,false);
option.click();assert.equal(state().road.access,true);
assert.equal(story.actions.showLine(),false);
pick(group,'line').click();assert.equal(story.actions.showLine(),true);
pick(group,'difficulty').click();assert.equal(story.actions.showLine(),false);
pick(group,'difficulty').click();pick(group,'difficulty').click();
assert.equal(story.actions.showLine(),false);
// Two reports outside the palace, long before the emperor is mounted.
tap('Fire');step();step();
if(!state().hot){
  tap('Digit2');for(let i=0;i<12;i++)step();tap('Fire');step();step()
}
assert(!state().taken&&state().hot&&state().kit.reinforced===0);
assert(state().sentries.some(e=>e[3]));
assert(state().visibleMen.length<=4);
tap('KeyC');press('KeyH',true);for(let i=0;i<12;i++)step();
assert.equal(state().concealed,'bow');tap('Digit1');assert.equal(state().kit.silver,2);
tap('Digit1');assert.equal(state().kit.silver,2);
press('KeyH',false);step();tap('KeyC');
console.log('枪声留下坐标，接驾前的连续枪声引来一名增援，低头交涉只交一次银钱');
const hits=[];let prev=state().p.hp,blocked=0,lowEye=Infinity;
for(let i=0;i<2400&&state().mode==='play';i++){
 const s=state(),seen=s.foes.find(f=>f[0]&&f[2]&&f[1]<32);
 press('KeyW',!seen);press('Aim',!!seen);
 if(!seen&&s.route.length){
   const [x,z]=s.route[0],d=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw;
   look(Math.atan2(Math.sin(d),Math.cos(d))/.00255,0);
 }
 if(seen){
   press('KeyQ',false);press('KeyQ',true)
 }
 const v=step();
 if(v.combat&&seen){
   assert(v.road.access);assert(!v.latched.includes('KeyQ'));assert.equal(v.auto,false);blocked++
 }
 if(v.p.hp===4&&v.p.hp!==prev){
   press('Aim',false);press('KeyW',false);press('KeyQ',false);
   press('KeyH',true);press('KeyC',true);
   for(let n=0;n<54;n++){
     const crouched=step();
     assert.equal(crouched.p.hp,4);
     lowEye=Math.min(lowEye,world.cam.position.y-crouched.p.y)
   }
   assert.equal(state().plea?.dip,1);assert(lowEye>=.149);
   press('KeyC',false);press('KeyH',false);tap('KeyC');
   console.log('重伤时伏地，最低眼位',lowEye.toFixed(3),'米')
 }
 if(v.combat&&v.canBind&&!v.bandage)assert(!document.getElementById('stPrompt').textContent.includes('包扎'));
 if(v.p.hp!==prev){hits.push([Math.round(v.elapsed*100)/100,v.p.hp]);prev=v.p.hp}
}
assert.equal(state().mode,'lost',JSON.stringify({hits,step:state().step,dist:state().dist}));
const failed=document.getElementById('stSynopsis').textContent;
assert.match(failed,/最后一枪从(前头|身后|[左右][前边后])来。|面向他/);
assert(!failed.includes('包扎'));
if(document.getElementById('storyUI').classList.contains('touch'))assert(!/[A-Z]|右键/.test(failed));
console.log('重试前',failed);
assert(blocked>10);console.log('开启安全路段代行后，交火拒绝 Q 共',blocked,'帧');
option.click();assert.equal(state().road.access,false);
story.actions.retry();assert.equal(state().p.hp,100);assert.equal(state().ammo,1);
console.log('宫门控制器 · F 不转镜头、四步手势、中断、火线失败与重试通过',hits);
// The second attempt takes cover as soon as the first hit lands.
for(let i=0;i<1200&&state().p.hp===100;i++){
 const s=state(),seen=s.foes.some(f=>f[0]&&f[2]&&f[1]<32);
 const call=s.pathStart?.near&&!s.pathStart.move;
 press('KeyU',!!call);
 press('KeyW',!seen&&!call);press('Aim',seen&&!call);
 if(!seen&&s.route.length){
   const [x,z]=s.route[0],d=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw;
   look(Math.atan2(Math.sin(d),Math.cos(d))/.00255,0);
 }
 step()
}
press('KeyU',false);press('KeyW',false);press('Aim',false);tap('KeyG');tap('KeyC');
for(let i=0;i<14;i++)step();
const before=state(),cloth=before.kit.cloth;
assert(before.p.hp<70&&before.canBind);
const dressing=document.getElementById('stPrompt');
assert.match(dressing.textContent,/烟里.*包扎/);
press('KeyE',true);for(let i=0;i<36;i++)step();press('KeyE',false);step();
assert.equal(state().kit.cloth,cloth);assert.equal(state().bandage,0);
press('KeyE',true);for(let i=0;i<76;i++)step();press('KeyE',false);
assert.equal(state().p.hp,100);assert.equal(state().kit.cloth,cloth-1);
for(let i=0;i<260;i++)step();
assert.equal(state().p.hp,100);
console.log('控制器 · 中断不耗布，完整包扎后十秒仍为 100，余布',state().kit.cloth);

// From the last safe position, make sure changing perspective cannot
// skip the gesture or spend silver a second time.
press('KeyH',true);step();assert.equal(state().concealed,'bow');
const wallet=state().kit.silver,spent=state().kit.shots;
for(const first of [true,false]){
 if(state().fps!==first)tap('KeyV');
 press('KeyC',true);
 for(let i=0;i<16;i++)step();
 assert.equal(state().plea?.knee,1);assert.equal(state().plea?.dip,0);
 for(let i=0;i<35;i++)step();
 assert.equal(state().plea?.dip,1);assert.ok(state().plea.response);
 tap('Digit1');assert.equal(state().kit.silver,wallet);
 assert.equal(state().kit.shots,spent);
 press('KeyC',false);press('KeyH',false);step();
 assert.equal(state().plea,null);assert.equal(state().crouch,true);
 if(first){press('KeyH',true);step()}
}
press('KeyH',true);press('KeyC',true);
for(let i=0;i<18;i++)step();
press('Aim',true);step();assert.equal(state().plea,null);
press('KeyC',false);press('KeyH',false);press('Aim',false);
console.log('控制器 · 第一及第三人称跪叩、松手站起、举枪打断通过');
