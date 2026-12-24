'use strict';
// Play from the south lions, including a surrender and the decision to
// ride early. Neither the fallen nor the visitor is inserted by this test.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>require('./mercy.cjs')(engine,api,({play,press,tap,pad,walk,state,step,look,reset,find})=>{
 const {story,nav}=engine,{select}=require('./roam.cjs').pilot(engine,api);
 const where=()=>story.actions.chartSites().find(t=>t.aliases?.includes('冯六'));
 const key='threeGardens.rider.1860.solo';
 const record=()=>JSON.parse(api.localStorage.getItem(key)).slot;
 const show=k=>{
   const q=state();
   console.log(k,q.id,q.p.x.toFixed(2),q.p.z.toFixed(2),q.ride,q.stock,q.kills,q.shotCount,q.mode,
     JSON.stringify(q.keeper),find('stPrompt').textContent,q.chart?.name)
 };
 assert(!where());
 const owner=state().kit.disarmed[0];
 assert([0,2,4].includes(owner));
 assert.equal(state().kit.stockOwner,owner);
 tap('KeyX');play(.47);walk(q=>q.tied,46);tap('KeyX');play(1.14);show('解缰');
 const site=where();
 assert(site&&state().keeper);
 const d=q=>Math.hypot(q.p.x-site.px,q.p.z-site.py);
 assert.equal(state().keeper.id,state().kit.disarmed[0]);
 assert(state().keeper.visible);
 if(pad||process.env.MOUNTED){tap('KeyX');play(2.4);assert(state().ride)}
 const mounted=state().ride,choice=mounted||process.env.WATCH?'road':'hands';
 const a=select(site.px,site.py,site.name);
 console.log('标记',a.name,a.distance.toFixed(1),a.gap);
 walk(q=>!q.chart,40);assert(d(state())<3.13);
 play(.63);show('路旁');
 const point=(x,z,up=1.34)=>{
   const q=state(),c=engine.cam,zup=nav.floor(x,z);
   const da=Math.atan2(x-q.p.x,q.p.z-z)-q.yaw;
   const aim=Math.atan2(c.position.y-zup-up,Math.hypot(x-c.position.x,c.position.z-z))+Math.atan(.1*Math.tan(c.fov*Math.PI/360));
   const unit=1-q.ads*.63;
   const clip=v=>Math.max(-130,Math.min(130,v));
   look(clip(Math.atan2(Math.sin(da),Math.cos(da))/(unit*.00255)),clip((aim-q.pitch)/(unit*.00226)))
 };
 const [sx,sz]=state().keeper.helper;
 for(let i=0;i<20;i++){point(sx,sz);step()}
 play(.42);show('停步');
 assert(!state().visibleMen.includes(state().keeper.id),'宫门放下枪的人不能同时出现在两处');
 assert(state().keeper.seen);assert(state().keeper.nearby);
 press('Aim',true);
 for(let i=0;i<24;i++){point(sx,sz);step()}
 show('两手');
 assert(state().keeper.raised>.81&&!state().watchman);
 if(process.env.STANDOFF){
    const n=state().keeper.id;
    console.log('瞄住',n,state().locked,state().ammo);
    tap('Fire');step();press('Aim',false);play(1.63);show('收手');
    console.log('已放下',state().kit.disarmed,state().kit.fallen,story.encounter().drops.length,state().shotHits);
    assert(state().keeper.dead&&!state().keeper.work&&!where());
    assert(state().kit.fallen.some(v=>(v&~1)===n));
    assert.equal(state().kills,1);assert.equal(state().shotCount,1);assert.equal(state().shotHits,1);
    assert.equal(story.encounter().drops.length,0);assert.equal(state().stock,15);
    walk(q=>q.ready||q.arrived||q.id!==5,68);
    if(state().ready){press('KeyE',true);play(2.38);press('KeyE',false)}
    play(6,q=>q.id===6);
    assert.equal(state().id,6);assert(!state().keeper&&!where()&&!state().watchman);
    assert(record().pack.fallen.some(v=>(v&~1)===n));
    console.log('放下枪的人无法再来，地上没有第二支枪');return
 }
 press('Aim',false);play(1.31);assert(state().keeper.raised<.08);
 assert(state().keeper.nearby);
 const stock=state().stock;
 tap('KeyU');play(.63);show('搭手');
 assert.equal(state().keeper.work,mounted?'road':'hands');
 press('Aim',true);play(.4);press('Aim',false);play(.78);
 assert(!state().keeper.work&&!state().watchman);
 if(process.env.WATCH){
    const p=state().p;
    for(let i=0;i<26;i++){point(2*p.x-sx,2*p.z-sz);step()}
    press('Aim',true);play(.71);assert.equal(state().keeper.work,'road');
    press('Aim',false);play(.58);assert(!state().keeper.work&&!state().watchman);
    press('Aim',true);play(.92);assert.equal(state().keeper.work,'road')
 }else{tap('KeyU');play(.71)}
 tap('Escape');const t=state().keeper;
 if(process.env.WATCH)press('Aim',false);
 play(2);assert.deepEqual(state().keeper,t);
 story.actions.resume();
 if(process.env.WATCH){press('Aim',true);play(.4);console.log('重新举枪',state().ads,state().keeper.work,state().yaw)}
 play(4.21);press('Aim',false);show('扎紧');
 assert.equal(state().watchman,choice);
 assert.equal(state().stock,stock);assert(!state().kills&&!state().shotCount);
 assert(!where());assert.equal(record().pack.watchman,choice);
 assert.equal(state().kit.disarmed.length,1);
 console.log('值更人',choice,state().p.x,state().p.z,record().pack.watchman,record().index)
 const kind=process.env.NAMES;
 if(kind){
    const visitor=state().keeper.id,known=record().pack.heardName;
    const who=visitor===4?'汤姆':visitor===2?'埃米尔':'威尔';
    const heard=known===0?'威尔':known===4?'汤姆':'';
    console.log('宫门那句',visitor,known,heard,record().pack.salute,state().keeper.offer);
    if(kind!=='quiet')assert(heard&&known!==visitor);
    assert.equal(state().keeper.called,known);
    assert(!Object.hasOwn(record().pack,'salute'));
    const face=()=>{for(let i=0;i<22;i++){point(sx,sz);step()}};
    face();play(8,q=>q.keeper.offer);show('相识');
    assert.equal(state().keeper.offer,heard?'喊'+heard:'道谢');
    const savedBefore=record();
    const opening=()=>{
       tap('KeyU');play(.51);
       const q=state();
       assert.equal(q.keeper.beat,heard?'wrong':'hello');
       assert(!q.keeper.offer&&!q.keeper.work&&!q.keeper.dead);
       assert(!Object.hasOwn(record().pack,'salute'))
    };
    opening();
    if(kind==='aim'||kind==='walk'){
       play(1.93);assert.equal(state().keeper.beat,'chest');
       if(kind==='aim'){press('Aim',true);play(.72);press('Aim',false)}
       else{
          if(pad)pad.steer(0,1);else press('KeyS',true);
          play(1.76);
          if(pad)pad.steer(0,0);else press('KeyS',false);
       }
       show('没说完');
       assert(!state().keeper.beat&&!state().keeper.offer);
       assert(!Object.hasOwn(record().pack,'salute'));
       if(kind==='walk'){
          play(.46);face();press('KeyW',true);play(4,q=>d(q)<3.41);press('KeyW',false);play(.44);face()
       }
       play(7,q=>q.keeper.offer);assert(state().keeper.offer);
       opening()
    }
    tap('Escape');const snapshot=state().keeper;
    play(2.13);assert.deepEqual(state().keeper,snapshot);
    story.actions.resume();
    const beats=new Set();let shake=0,hand=0;
    play(21,q=>{
       const {beat,thank,shake:side}=q.keeper;
       if(beat)beats.add(beat);
       shake=Math.max(shake,Math.abs(side));hand=Math.max(hand,thank);
       if(beat&&beat!=='feng')assert(!Object.hasOwn(record().pack,'salute'));
       return q.keeper.learned===visitor&&!beat
    });
    show('记下');tap('Escape');assert.equal(story.mode,'pause');
    const words=story.actions.recentWords();
    story.actions.resume();step();
    console.log('回话',words.slice(-10),hand,shake,[...beats]);
    assert(hand>.9&&(!heard||shake>.21)&&beats.has('yes')&&beats.has('feng'));
    assert.equal(record().pack.salute,visitor);assert.equal(state().kit.salute,visitor);
    assert(!state().keeper.offer);
    assert.equal(record().pack.heardName,known);
    const edited=record();delete edited.pack.salute;
    assert.deepEqual(edited,savedBefore,'名字不记录这一程损耗、位置、推进或击杀');
    const said=words.join(' ');
    assert(said.includes('笋')&&said.includes(who)&&said.includes('顺着走')&&said.includes('劳你'));
    if(heard)assert(said.includes(heard+'？'));
    console.log('互报姓名',choice,pad?'触屏':'键鼠',heard||'初见',who,state().stock,state().p.hp)
 }
 const score=[state().stock,state().kills,state().shotCount];
 // Reload the actual post at the bridge. The record has to stand alone.
 tap('Escape');reset();story.actions.quit();story.actions.continue();story.actions.next();
 play(1.24);assert.equal(state().id,5);assert.equal(state().watchman,choice);
 assert(!where()&&!state().keeper.nearby);
 assert.equal(record().pack.stockOwner,owner);assert.equal(state().kit.stockOwner,owner);
 console.log('从前院到西配房，退出重进保留枪上的刻字',owner);
 if(kind){
    assert.equal(state().keeper.learned,state().keeper.id);
    assert.equal(state().kit.salute,state().keeper.id);
    assert(!state().keeper.offer&&!state().keeper.beat)
 }
 assert.deepEqual([state().stock,state().kills,state().shotCount],score);
 const q0=state();
 console.log('读档',q0.id,q0.ride,q0.watchman,q0.p.x,q0.p.z);
 if(process.env.BOTH){
    play(12,s=>s.paddock?.heard);tap('KeyU');play(.6);assert.equal(state().fork?.id,3);
    press('KeyQ',true);play(57,q=>q.paddock?.near);press('KeyQ',false);
    play(.2);assert(state().paddock.near);tap('KeyU');play(1.03);assert(state().firstRide.helped)
 }
 for(const id of [5,6]){
    assert.equal(state().id,id);
    walk(s=>s.ready||s.arrived||s.id!==id,94);
    if(state().id===id){
       if(state().ready&&!state().arrived){press('KeyE',true);play(2.15);press('KeyE',false)}
       play(8,s=>s.id!==id)
    }
    show('过桥')
 }
 assert.equal(state().id,12);assert.equal(state().watchman,choice);assert(!state().keeper);
 if(!state().ride&&!state().crouch)tap('KeyC');
 play(2.2,q=>q.westAnswer);
 const q1=state();console.log('闻声',JSON.stringify(q1.sentries),JSON.stringify(story.encounter().soldiers.map(d=>[d.id,d.x,d.z,d.activity,d.inquiry])));tap('Escape');assert.equal(story.mode,'pause');
 console.log('敲三声',q1.id,q1.westAnswer,q1.ride,q1.p.x,q1.p.z,story.actions.recentWords().slice(-3));
 assert(q1.westAnswer);assert(q1.sentries.some(e=>e[1]==='watchBlock'));
 const heard=story.actions.recentWords().join(' ');
 assert.match(heard,/三下|门班还在/);
 if(process.env.BOTH)assert.match(heard,/东边两下/);
 story.actions.resume();step();
 const men=()=>story.encounter().soldiers.filter(a=>a.hp);
 const reveal=!!process.env.REVEAL;
 if(reveal&&state().crouch)tap('KeyC');
 let search=0,stand=0,blocked=0,shots=0,visible=0;
 for(let i=0;i<1100&&!state().cleared&&state().mode==='play';i++){
    const q=state(),[x,z]=q.route[0];
    if(reveal){
       if(q.combat){
          console.log('举枪',q.combat,q.p.x,q.p.z,men().map(e=>[e.activity,e.seen,e.aiming]));
          assert(men().some(e=>e.seen));assert(!q.cleared);
          reset();console.log('梆子没有让守兵失明');return
       }
       if(q.dist<19)press('Aim',true)
    }
    const t=Math.atan2(x-q.p.x,q.p.z-z)-q.yaw,delta=Math.atan2(Math.sin(t),Math.cos(t));
    if(Math.abs(delta)>.008)look(Math.min(128,Math.max(-128,delta/(.00255*(1-q.ads*.63)))),0);
    const go=!q.waiting&&Math.abs(delta)<.19&&Math.hypot(x-q.p.x,z-q.p.z)>.02;
    if(pad)pad.steer(0,go?-.58:0);else press('KeyW',go);
    step();
    if(!reveal)assert.doesNotMatch(find('stPrompt').textContent,/打落旗扣/);
    blocked+=Number(q.p.speed<.06);
    for(const a of men()){
       if(a.inquiry?.role==='probe')search++;
       if(a.inquiry?.role==='hold')stand++;
       if(a.shot)shots++;
       if(a.seen)visible++
    }
    if(i%120===0)console.log('东侧',i,q.dist,q.p.hp,q.combat,q.p.speed,q.p.x,q.p.z,men().map(o=>o.activity+','+o.seen).join('/'))
 }
 assert(!reveal,'持枪穿过岗哨，须查明是否在两人视野里');reset();show('进门');
 console.log('引开',search,stand,blocked,shots,visible,'未动枪',state().shotCount,'血量',q1.p.hp,state().p.hp);
 assert(state().cleared&&!state().shotCount&&!state().kills);
 assert(search>0&&stand>0&&shots===0&&visible>0);assert.equal(state().p.hp,q1.p.hp);
 console.log('门班还在',pad?'触屏':'键鼠',choice,'过桥答应，枪没响')
});
