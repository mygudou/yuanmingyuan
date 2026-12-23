'use strict';
// Start at the actual first scene. The only inputs are the same feet,
// look and action controls used by the player. A successful crossing
// must end at the fallen guards, with time still on the old defence.
const assert=require('node:assert/strict');
module.exports=function gatehands(engine,api){
 const {story}=engine;
 const {start,step,play,state,press,tap,find,pad,dt,reset}=require('./roam.cjs').pilot(engine,api);
 const squad=()=>story.encounter().soldiers.filter(e=>e.visible);
 const carrier=()=>squad().find(e=>e.halt?.giving);
 const prompt=()=>find('stPrompt').textContent;
 const tag=pad?'触屏':'键鼠';
 const go=(n,run=true)=>{if(pad)pad.steer(0,n*(run?-1:-.6));else{
    press('KeyW',n>0);press('KeyS',n<0);press('ShiftLeft',run&&!!n)
 }};
 const report=()=>[state().p.z.toFixed(2),state().p.hp,!!state().crouch,!!state().fallen,
    Math.round(state().hold*10)/10,squad().map(e=>e.id+e.activity+(e.seen?'+':'-')).join('/'),prompt()];
 const level=Number(process.env.LEVEL||1);
 if(level!==1){
    const box=api.document.createElement('section');story.actions.options(box);
    const locate=u=>u.dataset.rule==='difficulty'?u:u.children.map(locate).find(Boolean);
    const button=locate(box);assert(button);
    for(let i=0;i<(level+2)%3;i++)button.click();
    assert(button.textContent.includes(['低','标准','险境'][level]));
    console.log(tag,'交战强度',button.textContent)
 }
 function approach(at,wait=0,run=true){
    reset();start();assert.equal(state().stock,[14,10,6][level]);
    play(wait);go(1,run);
    let wave=0,called,here=false;
    // Different step lengths can put the road patrol facing the far
    // arch. Read the man first. Only a man who sees us can call out.
    for(let i=0;i<31/dt&&state().p.z>1196;i++){
       const s=step(),men=squad(),lead=men.filter(o=>o.halt?.giving);
       assert(lead.length<=1);
       if(lead.length){
          const e=lead[0];assert(e.seen);
          if(e.activity==='示意停步'){
            assert(!e.aiming&&!e.shot);
            wave+=dt;called??=e.id;
            assert.equal(called,e.id);
            if(/停步/.test(prompt()))here=true
          }
       }
       if(s.mode!=='play'||s.p.z<=at&&(level===2||here&&wave>.56))break
    }
    go(0);
    console.log(tag,'门内',at,Math.round(1000*wave),...report());
    if(level===2){assert(!here&&!wave);return}
    assert(here&&wave>.56,'没有看到停步手势');
    assert.equal(state().p.hp,100);assert(carrier())
 }
 function lower(){
    tap('KeyC');
    play(1.64,()=>carrier()?.halt.elapsed>=0);
    console.log('压枪',...report());
    assert(state().crouch&&carrier()?.halt.elapsed>=0);
    assert(!state().combat&&squad().every(e=>!e.aiming&&!e.reload));
    assert.equal(state().p.hp,100);
    assert.match(prompt(),/放低/)
 }
 if(level===2){
    approach(1204);play(4);
    assert(squad().some(e=>e.aiming||e.reload||e.shot));
    console.log(tag,'险境没有放行');return
 }
 for(const [z,delay,fast] of [[1204,0,true],[1207,.44,true],[1209,.86,false]]){
    approach(z,delay,fast);lower();play(.76);
    const awake=state();assert(!awake.cleared&&!awake.fallen);
    const allies=squad().filter(e=>e.seen&&e.halt&&!e.halt.giving);
    assert(allies.length>=1&&allies.every(e=>e.raised<.145));
    go(1);play(18,s=>s.cleared||s.p.hp<100||s.mode!=='play');go(0);
    const at=state();
    console.log('到人身旁',...report());
    assert(at.fallen&&at.cleared&&at.hold<15.98&&at.hold>0);
    assert(!at.combat&&at.crouch&&!at.shotCount&&!at.kills&&at.p.hp===100);
    assert.equal(at.stock,level===0?14:10);
    assert(squad().every(e=>!e.halt))
 }
 // The hand must leave time to read it. Once the traveller stops,
 // finish the gesture before raising any gun that is still listening.
 for(const running of [true,false]){
    approach(1205,.08,running);
    const start=carrier().halt.age;
    const duration=Math.min(2.7,4.98-start);
    assert(duration>1.46);
    for(let j=0;j*dt<duration;j++){
       const s=step();
       assert.equal(s.p.hp,100);
       if(j*dt>.34){
         assert(carrier()?.halt.waiting);
         assert(squad().every(o=>!o.aiming&&!o.shot&&!o.reload))
       }
    }
    lower();
    play(.63);assert.equal(state().p.hp,100);
    console.log('等手势',running?'跑':'走',duration.toFixed(2),'秒',...report())
 }
 if(level===1){
    approach(1205,.08);
    play(8.3,()=>squad().some(o=>o.aiming||o.shot||o.reload));
    assert(!carrier()&&squad().some(o=>o.aiming||o.shot||o.reload),'等候不会无限续期')
 }
 approach(1204);
 go(-1);play(1.32);go(0);
 assert(carrier()?.halt.back&&carrier().halt.elapsed>=0);play(2.14);
 assert(!state().combat&&!state().cleared&&state().p.hp===100);
 console.log('退回',...report());
 go(1);play(4,s=>s.combat);go(0);
 assert(state().combat&&!carrier(),'站立向前，守兵重新警戒');
 for(const how of ['rise','aim','fire']){
    approach(1206,.17);lower();play(.45);
    if(how==='rise')tap('KeyC');
    else if(how==='aim')press('Aim',true);
    else tap('Fire');
    play(.55);
    console.log('放行后',how,...report());
    assert(!carrier());assert(!state().cleared);
    if(how==='aim')press('Aim',false);
    assert.equal(state().shotCount,+(how==='fire'));
    // Gentle: standing still unarmed is safe too. Move into the open.
    if(!level&&how==='rise'){go(1);play(1.04);go(0)}
    play(3.43,()=>squad().some(o=>o.aiming||o.shot||o.reload));
    assert(squad().some(o=>o.aiming||o.shot||o.reload),'威胁恢复后没有人还击')
 }
 console.log('PASS',tag,'三次走近伤兵、退后再向前、起身、瞄准和开枪')
}
