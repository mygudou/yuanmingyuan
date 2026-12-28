'use strict';
// Start with two real saves and use only normal movement, weapons,
// pause controls and map markers. The whole fight is disposable.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const P=require('./teapilot.cjs')(engine,api);
 const {play,press,tap,state,step,look,select,walk,reset,find,dt,pad,leave,begin}=P;
 const {story,cam,nav}=engine;
 const key='threeGardens.rider.1860.solo';
 const book=()=>['','.ramble'].map(k=>api.localStorage.getItem(key+k));
 const front=()=>story.encounter();
 const button=k=>find('st'+k).onclick();
 const n=k=>+k.toFixed(3);
 const log=word=>{
    const q=state();
    console.log(word,n(q.elapsed),n(q.p.x),n(q.p.z),n(q.p.hp),q.ammo,q.stock,q.shotCount,q.shotHits,q.kills,q.kit.improved,
       q.ramble.trial?.result,front().soldiers.map(e=>e.id+'/'+e.activity+(e.seen?'*':'')).join(' '),find('stPrompt').textContent)
 };
 if(process.env.FRONT_LEAF){
    const visible=k=>!find('st'+k).hidden;
    const turn=()=>{
       const before=book();
       assert(visible('FreshRoads')&&!visible('Reels'));
       button('OldScenes');assert(!visible('FreshRoads')&&visible('Reels'));
       button('SetOff');assert(visible('FreshRoads')&&!visible('Reels'));
       assert.deepEqual(book(),before)
    };
    turn();
    assert(visible('GetHorse')&&visible('CatchBoat')&&!visible('ReturnRun'));
    button(pad?'CatchBoat':'GetHorse');
    const first=play(1.02);assert(first.ramble.active&&!first.ramble.trial);
    assert.equal(first.ramble.key,pad?'lake':'bridge');
    leave();
    turn();assert(!visible('GetHorse')&&!visible('CatchBoat')&&visible('ReturnRun'));
    const ink=find('stOldPath').textContent;
    assert.equal(ink,pad?'南岸灯渡':'东石桥');
    assert.equal(find('stOldVignette').dataset.view,first.ramble.key);
    const was=book();
    button('FightNow');const shot=play(.68);
    assert.equal(shot.stock,24);assert(shot.target&&shot.ramble.trial);
    tap('Fire');play(.63);assert.equal(state().shotHits,1);
    leave();turn();assert.deepEqual(book(),was);
    button('ReturnRun');const again=play(.87);
    const gap=Math.hypot(again.p.x-first.p.x,again.p.z-first.p.z);
    assert(gap<1.61);assert.equal(again.stock,first.stock);
    assert.equal(again.ramble.key,first.ramble.key);
    assert.equal(again.shotCount,first.shotCount);assert(!again.ramble.trial);
    leave();
    console.log(pad?'触屏':'键鼠',ink,'从首页出发、练枪、回来',n(gap),'米，原档未动')
 }
 const original=begin('bridge');
 leave();const saves=book();assert(saves.every(Boolean));
 function check(){assert.deepEqual(book(),saves)}
 function arrive(){
    const q=play(.61);log('门前');check();
    assert(q.mode==='play'&&q.ramble.trial&&!q.shotCount&&q.p.hp===100);
    assert.equal(q.stock,24);assert.equal(q.ammo,1);
    assert(!q.kit.improved&&q.p.z<1210);
    assert.equal(front().soldiers.filter(m=>m.hp>0).length,3);
    assert(q.target&&!q.combat);
    assert(!q.horse.canMount&&q.horse.distance<6.3)
 }
 function retry(){
    reset();tap('Escape');assert.equal(state().mode,'pause');check();
    assert(find('stRetry').textContent.includes('重来'));
    button('Retry');arrive()
 }
 button('Ramble');button('Again');arrive();
 // Measure the spot on the stone wall at a depth of 26 metres. No
 // soldier landmark is passed into the camera.
 const stone=cam.position.clone().set(667,nav.floor(667,1180)+1.21,1180);
 const point=()=>stone.clone().project(cam);
 const miss=()=>Math.hypot(point().x*cam.aspect,point().y-.1);
 let worst=miss();
 for(let j=0;j<13;j++){
   const first=state().fps;tap('KeyV');const q=step();
   assert.notEqual(q.fps,first);worst=Math.max(worst,miss());
   assert(q.target);check()
 }
 console.log('切换 13 次',worst,'马距',state().horse.distance);
 assert(worst<.006);
 tap('Fire');step();log('第一枪');
 assert.equal(state().shotHits,1);assert.equal(state().kills,1);
 assert.equal(state().ammo,0);check();
 retry();
 // Opening the game again with the last camera preference must work
 // just as well as switching cameras after stepping into the yard.
 assert(!state().fps);assert(miss()<.004);
 tap('Fire');step();assert.equal(state().shotHits,1);
 retry();tap('KeyV');play(.4);assert(state().fps);
 const forward=on=>{
    if(pad)pad.steer(0,on?-1:0);
    else {press('KeyW',on);press('ShiftLeft',on)}
 };
 forward(true);play(13,q=>q.p.z<1177.5||q.mode!=='play');forward(false);play(.27);
 log('穿院');check();
 assert(state().ramble.trial.result.includes('一枪没开')&&state().shotCount===0);
 retry();
 if(process.env.PACKET)return packets();
 function packets(){
    function empty(){
       // Deliberately miss. An extra attempt belongs to the player who
       // needs one too. No target is supplied to the fire controller.
       for(let i=0;i<4;i++){look(0,-108);step()}
       tap('Fire');play(.57);tap('SwapGun');play(.54);tap('Fire');play(.35);
       const q=state();
       log('打空');
       assert.equal(q.shotCount,2);assert.equal(q.shotHits,0);
       assert(!q.ammo&&!q.reload&&!q.ramble.trial.cuff&&q.stock===24);
       assert.equal(find('stLoadVerb').textContent,'快装');
       assert(!find('stToast').textContent.includes('枪声引来追兵'));
       const line=find('rideSub');
       assert(line.hidden||!line.lastChild.textContent.includes('先打哪一个'))
    }
    empty();
    tap('KeyR');play(1.13);tap('KeyR');play(.18);
    const st=state();
    assert(!st.reload&&st.ramble.trial.cuff==='pistol'&&st.stock===24);
    tap('SwapGun');play(.38);assert.equal(state().weapon,'rifle');
    assert.equal(find('stLoadVerb').textContent,'装填');
    tap('KeyR');play(1.46);
    console.log('回到鸟枪',state().reload,state().loadStep,state().ramble.trial.cuff);
    assert(state().reload>2.68&&state().reload<3.19);
    tap('SwapGun');play(.38);
    assert.equal(state().weapon,'pistol');
    assert.match(find('stTrack').textContent,/续装/);
    tap('KeyR');play(1.54,q=>q.ammo);
    let q=state();
    log('续装');assert.equal(q.stock,23);assert.equal(q.ammo,1);assert.equal(q.ramble.trial.cuff,'spent');
    assert.equal(q.shotCount,2);check();
    retry();empty();
    press('KeyR',true);play(.57);press('KeyR',false);play(2.5,q=>q.ramble.trial.cuff==='spent');
    play(.54);
    q=state();log('两把');
    assert(q.stock===23&&q.shotCount===2&&q.reload>0&&q.weapon==='rifle'&&q.loadPlan==='spare');
    assert.equal(q.ramble.trial.cuff,'spent');assert(!q.ammo);
    tap('KeyR');play(.45);q=state();
    assert.equal(q.weapon,'pistol');assert(q.ammo&&!q.reload&&q.stock===23&&q.shotCount===2);
    retry();assert(!state().ramble.trial.cuff);
    check();
    console.log('袖包',pad?'触屏':'键鼠','两次打空、换枪、续装、连装、收手和重来，战役、散骑都没改动')
 }
 press('Aim',true);play(.84);assert(state().target);
 tap('Fire');step();press('Aim',false);
 log('照准');assert.equal(state().shotHits,1);
 const aimAt=e=>{
    const k=Math.tan(cam.fov*Math.PI/360),v=cam.position.clone().set(e.x,e.chest+.034,e.z).project(cam);
    const q=state(),d=(1-q.ads*(q.weapon==='pistol'?.49:.63))*(q.aimed?.72:1);
    look(Math.atan(v.x*k*cam.aspect)/(d*.00255),(Math.atan(.1*k)-Math.atan(v.y*k))/(d*.00226));
    return step()
 };
 function hit(){
   const ready=()=>front().soldiers.find(e=>e.hp&&e.seen&&e.visible&&!e.disarmed);
   play(10,ready);const who=ready();log('守兵');assert(who);
   press('Aim',true);
   for(let j=0;j*dt<3.24;j++){
      const e=front().soldiers.find(a=>a.id===who.id);
      const run=aimAt(e);
      if(run.ads>.94&&run.target&&j>=11)break
   }
   const q=state();
   assert(q.target&&q.ammo&&!q.reload);
   tap('Fire');step();press('Aim',false);
   log('打');assert.equal(state().kills,q.kills+1);assert.equal(state().shotHits,q.shotHits+1)
 }
 play(.72);tap('SwapGun');play(.54);hit();
 play(.63);tap('SwapGun');play(.45);tap('KeyR');play(6,q=>!q.reload&&q.ammo);
 hit();play(2.12);log('静');check();
 assert.equal(state().ramble.trial.shots,3);assert.equal(state().ramble.trial.hits,3);
 assert.equal(front().drops.length,3);
 // Compare what the page offers against the gain from the next actual
 // pickup. Both trial saves must stay untouched, even with the map open.
 function indexArms(){
    const prev=state(),ammo=prev.kit.improved,count=ammo?2:3;
    reset();tap('Escape');assert.equal(state().mode,'pause');check();
    const drops=story.actions.chartSites().filter(s=>s.drop!=null);
    assert.equal(drops.length,count);
    const near=find('stPage').children.find(e=>e.className==='rambleTalk');
    const cards=near.children.map(t=>t.children.map(c=>c.textContent));
    const arms=cards.filter(t=>/最近的(线膛枪|弹包)/.test(t[0]));
    assert.equal(arms.length,1);
    const [name,dist,words]=arms[0];
    const n=Math.min(...drops.map(q=>Math.hypot(q.px-prev.p.x,q.py-prev.p.z)));
    assert(n<1?dist==='脚边':dist.endsWith(' '+Math.round(n)+' 米'));
    assert(words.includes('全部 '+count+' 处'));
    assert(cards.some(t=>t[0]==='东朝房 · 石阶'),JSON.stringify(cards));
    if(ammo){
       assert.equal(name,'最近的弹包');assert.match(words,/备弹够了/)
    }else{
       assert.equal(name,'最近的线膛枪');assert.equal(cards[0],arms[0]);
       assert.match(words,/备弹添 4 发/)
    }
    console.log('就近',...arms[0]);
    button('Return');assert.equal(state().mode,'play');
    assert.equal(state().stock,prev.stock);assert.equal(state().ammo,prev.ammo)
 }
 indexArms();
 const gun=front().drops[0],stock=state().stock;
 select(gun.x,gun.z,'落下的线膛枪');
 walk(q=>!q.chart,43);log('去捡');assert(front().withinReach!=null);
 tap('Digit1');play(1.05);log('捡起');assert(state().kit.improved&&state().stock>stock);check();
 assert.equal(state().stock,stock+4);indexArms();
 if(process.env.ASK_BOTH)return require('./askBoth.cjs')(engine,P,check);
 if(process.env.PAST_POST)return require('./atColumn.cjs')(engine,P,check);
 if(process.env.EAST){
    // Leave the usual gate clear. Come back from the other side and
    // actually choose the eastern yard on the map.
    const site='东朝房 · 石阶',moment=state().ramble.trial;
    assert(moment.showEast&&!moment.east);
    assert(story.actions.chartSites().some(q=>q.name===site));
    select(668.9,1170.2,'');walk(q=>!q.chart,33);play(1);
    log('过门');
    assert(!state().ramble.trial.east&&front().soldiers.length===3);
    const road=select(681,1184,site);
    assert.equal(road.name,site);
    walk(q=>!q.chart,43);log('东朝房');check();
    assert.equal(state().ramble.trial.east,'out');
    assert.equal(front().soldiers.filter(e=>e.hp).length,2);
    assert(front().soldiers.filter(e=>e.hp).every(e=>e.x>693));
    hit();play(.62);log('四发');
    tap('KeyR');play(6,q=>q.ammo&&!q.reload);
    if(process.env.BARREL_REST)return require('./stockrest.cjs')(engine,P,check);
    hit();play(2.14);log('第五发');
    const end=state(),trial=end.ramble.trial;
    console.log('前院、东阶',trial.shots,trial.hits,n(trial.elapsed),trial.eastShots,trial.eastHits,n(trial.eastTime),end.stock);
    assert.equal(trial.east,'quiet');assert.equal(trial.shots,3);assert.equal(trial.hits,3);
    assert.equal(end.kills,5);assert.equal(trial.eastHits,2);assert.equal(trial.eastShots,2);
    assert.equal(end.stock,26);assert.equal(front().drops.length,4);
    assert(!story.actions.chartSites().some(q=>q.name===site));
    check()
 }
 retry();assert.equal(front().drops.length,0);assert(!state().ramble.trial.east);
 // The defeat screen and pause screen have different buttons.
 forward(true);play(8,q=>q.p.z<1190||q.mode!=='play');forward(false);
 play(82,q=>q.mode!=='play');log('负伤');check();
 // A bad wound can leave the player crouching in plain view.
 // Stop waiting for someone to execute a quiet casualty. Test the
 // loss path after an actual fresh threat, keeping both saves intact.
 if(state().mode==='play'){
    assert(state().crouch&&state().p.hp<=36);
    assert.equal(state().shotCount,0);
    press('Aim',true);play(1.17,q=>q.mode!=='play');
    if(state().mode==='play')tap('Fire');
    play(35,q=>q.mode!=='play');press('Aim',false);
    log('重新举枪');check()
 }
 assert.equal(state().mode,'lost');
 reset();assert.equal(find('stMain').lastElementChild.textContent,'满弹重来');
 button('Main');arrive();
 tap('Fire');step();log('再战');check();assert.equal(state().kills,1);
 leave();check();
 const keep=begin();
 assert.equal(keep.ramble.key,'bridge');assert(!keep.ramble.trial);
 assert(keep.ride&&!keep.kit.improved&&keep.stock===original.stock);
 assert(Math.hypot(keep.p.x-original.p.x,keep.p.z-original.p.z)<.07);
 leave();
 console.log(pad?'触屏':'键鼠','再闯宫门，13 次切视角，两种首发，不开枪也能过，三发缴枪，满弹重来，两份原档如旧')
}
