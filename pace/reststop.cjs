'use strict';
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {begin,leave,record,find,state,press,tap,play,step,reset,pad,look}=require('./teapilot.cjs')(engine,api);
 const mode=process.env.CUP_TRIP;
 assert(['lost','hurt','stay','load','decline'].includes(mode));
 const tag=pad?'触屏':'键鼠';
 const here=()=>find('stHand').children.filter(b=>!b.hidden).map(b=>b.textContent);
 const guide=label=>{
    const q=state(),r=record();
    console.log(label,q.mode,q.elapsed.toFixed(1),q.p.x.toFixed(2),q.p.z.toFixed(2),q.p.hp,q.stock,q.ammo,q.ride,q.target,q.teaAction,q.tea?.served,here().join(','),find('stPrompt').textContent,r&&[r.start,r.z.toFixed(2),r.pack.hp,r.returnPlace?.z].join(' '));
 };
 const go=a=>{
    if(pad)return pad.steer(0,a);
    press('KeyW',a<0);press('KeyS',a>0);press('ShiftLeft',a!==0)
 };
 // Stay beyond the gate patrol's hearing for the ammunition run.
 const gate=mode==='load'?'clock':'gate';
 begin(gate);
 guide('出发');
 let old;
 if(mode==='load'){
    for(let i=0;i<7;i++){look(0,-90);step()}
    const before=state().stock;
    for(let i=0;i<13;i++){
       assert(state().ammo);tap('Fire');play(1.02);if(!state().reload)tap('KeyR');play(9,q=>q.ammo===1&&!q.reload);play(.32);
       assert.equal(state().shotCount,i+1);assert.equal(state().ammo,1)
    }
    assert.equal(state().stock,before-13);guide('装过十三次');
    play(4.05);leave();old=record();
    console.log('保存',old.pack.reserve,old.pack.hp,old.x,old.z,old.ride,old.pack.loadShort);assert.equal(old.pack.reserve,5);
 }else if(mode==='hurt'||mode==='stay'||mode==='decline'){
    go(-1);play(19,q=>q.p.z<1197.5);go(0);
    play(15,q=>q.p.hp<=36);guide('受伤');
    tap('KeyG');go(1);play(21,q=>q.p.z>1228||q.mode!=='play');go(0);play(.52);guide('撤回');
    assert.equal(state().mode,'play');
    assert(state().p.hp<=40);
    leave();old=record();guide('旧档');
 }else{
    go(-1);play(28,q=>q.p.z<1197.5||q.mode!=='play');
    if(state().mode==='play')go(0);
    play(95,q=>q.mode!=='play');
    guide('倒地');
    old=record();const b=find('stLift');
    assert(!b.hidden&&state().mode==='lost');
    reset();b.onclick()
 }
 if(state().mode==='intro'){
    find('stRamble').onclick();
    const b=find('stTeaStop');
    console.log('散骑提示',b.hidden,b.textContent);
    assert(!b.hidden&&record().start===gate);
    assert.match(b.textContent,mode==='load'?/备弹 5/:/体力/);
    b.onclick()
 }
 play(.66);guide('桥边');
 assert.equal(state().p.hp,old.pack.hp);
 assert.equal(state().stock,old.pack.reserve);
 assert.equal(state().teaAction,'喝茶');
 assert.equal(record().returnPlace.z,old.z);
 if(pad){assert(here().includes('喝茶')&&here().includes('回原处'))}
 if(mode==='hurt'){
    // The thumb on the dressing owns its own press, away from the cup.
    const cloth=state().kit.cloth;
    if(pad)assert(here().includes('长按裹伤'));
    assert(find('stPrompt').hidden||!pad);
    press('KeyE',true);play(.84);guide('裹伤中');
    assert(state().bandage>0);
    press('KeyE',false);play(.47);guide('松开');
    assert(!state().bandage&&!state().tea.served);
    assert.equal(state().kit.cloth,cloth);assert.equal(state().p.hp,old.pack.hp)
 }
 if(mode!=='decline'){
    tap('KeyU');play(.58);guide('倒茶');
    assert.equal(state().tea.doing,'drink');
    assert.equal(state().p.hp,old.pack.hp);
    if(!pad){
       tap('KeyL');press('KeyE',true);play(.38);assert(!state().bandage);press('KeyE',false)
    }
    if(pad)assert(!here().includes('长按裹伤'));
    play(2.12);guide('喝完');
    assert(state().tea.served);
    assert.equal(state().p.hp,100);
    assert.equal(state().stock,Math.max(16,old.pack.reserve));
    assert.equal(state().tea.rounds,old.tea.rounds+Math.max(16-old.pack.reserve,0))
 }
 if(mode==='stay'){
    go(1);play(5);go(0);play(1);guide('过桥');
    leave();assert(!record().returnPlace);
    begin();guide('桥边续上');assert(!here().includes('回原处'));assert.equal(record().start,'bridge');
    assert.equal(state().p.hp,100);
    leave();console.log('PASS',tag,mode,'从茶担直接出发');return
 }
 const ready=record();
 leave();begin();guide('重进');
 if(pad)assert(here().includes('回原处'));
 tap('KeyL');step();play(.32);guide('回程');
 const q=state(),again=record();
 assert(Math.hypot(q.p.x-old.x,q.p.z-old.z)<.02);
 assert(Math.abs(q.pitch-old.pitch)<.002);
 assert(Math.abs(q.yaw-old.yaw)<.002);
 assert.equal(again.start,old.start);assert(!again.returnPlace);
 for(const key of ['x','z','pitch','yaw'])assert(Math.abs(again[key]-old[key])<.00001,key);
 for(const key of ['hp','reserve','shots','hits','loadShort','loadLong','cloth'])assert.equal(again.pack[key],ready.pack[key],key);
 assert.equal(q.p.hp,mode==='decline'?old.pack.hp:100);
 assert.equal(q.stock,mode==='decline'?old.pack.reserve:Math.max(16,old.pack.reserve));
 leave();
 console.log('PASS',tag,mode,'柳荫茶担，离开、读档、回到来路，体力和弹药保存一次')
};
