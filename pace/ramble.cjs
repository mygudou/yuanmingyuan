'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 if(process.env.CUP_TRIP)return require('./reststop.cjs')(engine,api);
 const {story,nav}=engine,{localStorage}=api;
 const {play,press,tap,walk,reset,state,select,step,dt,pad,find,look}=require('./roam.cjs').pilot(engine,api);
 const button=k=>find('st'+k).onclick();
 const report=word=>{
   const s=state(),r=s.ramble;
   console.log(word,s.mode,Math.round(s.elapsed*100)/100,s.id,s.p.x.toFixed(2),s.p.z.toFixed(2),s.ride,s.p.hp,s.ammo,s.stock,s.pier||'-',s.chart?.name||'-',
     s.route.length,r.key,r.place,r.warning||'-',s.sailing.phase||'-',s.sailing.away,s.sailing.seat)
 };
 const book='threeGardens.rider.1860.solo';
 const record=()=>JSON.parse(localStorage.getItem(book+'.ramble'));
 const {start}=require('./roam.cjs').pilot(engine,api);
 const previous=()=>{
   reset();story.actions.quit();start();play(.4);story.actions.quit();
   const text=localStorage.getItem(book);assert(text);return text
 };
 const last=previous();
 const check=()=>assert.equal(localStorage.getItem(book),last);
 function leave(){
   reset();tap('Escape');assert.equal(state().mode,'pause');button('Quit');
   assert.equal(state().mode,'intro');check()
 }
 function begin(k){
   reset();button('Ramble');button(k?'From'+k:'ReturnTo');
   const q=play(.7);report('散骑');assert(q.ramble.active);assert.equal(q.mode,'play');assert(!q.moment&&!q.chart&&!q.fork&&!q.ready);
   assert.equal(q.route.length,0);check();return q
 }
 if(process.env.BRASS_PIN){
    const first=begin('bridge');assert(first.ride);assert(record());
    const set=()=>story.encounter(),post=()=>set().curtains[0];
    const word=()=>find('stPrompt').textContent,opening=post();
    const view=(what)=>{
       const q=state();
       console.log(what,q.elapsed.toFixed(3),q.p.x.toFixed(3),q.p.z.toFixed(3),
          q.yaw.toFixed(3),q.pitch.toFixed(3),q.p.hp,q.ride,word(),post()?.cut,JSON.stringify(set().line))
    };
    assert(opening&&!opening.cut);assert(!set().line);view('刚上桥');
    if(!pad){tap('KeyB');play(.83);assert(!set().line&&!post().cut)}
    const to=[674.4,1190.4],range=q=>Math.hypot(q.p.x-to[0],q.p.z-to[1]);
    select(...to,'大宫门 · 木障');console.log('从桥上绕来',JSON.stringify(state().route));
    walk(q=>!q.chart||range(q)<1.4,34);play(.53);view('停在马背');
    const pin=post();
    assert(pin&&!pin.cut);
    const turn=()=>{
       for(let i=0;i<18;i++){
          const q=state(),a=Math.atan2(pin.x-q.p.x,q.p.z-pin.z)-q.yaw;
          const cut=x=>Math.max(-126,Math.min(126,x));
          look(cut(Math.atan2(Math.sin(a),Math.cos(a))/.00255),cut((.213-q.pitch)/.00226));
          step()
       }
    };
    turn();view('面向铜销');
    assert.match(word(),/套红结/);
    if(pad)assert(!find('stButt').hidden&&find('stButt').textContent==='套红结');
    const inventory=()=>{
       const q=state();
       return [q.shotCount,q.shotHits,q.kills,q.stock,q.ammo,q.weapon,q.kit.improved,q.kit.saddleGun,q.kit.salvaged]
    };
    const before=inventory();assert(before[0]===0);
    tap('KeyB');play(.4);view('搭上去');
    assert(set().line?.hooked&&set().line?.pin&&!set().line?.pulled&&!post().cut);
    press('Aim',true);play(.24);press('Aim',false);play(.37);
    view('举枪撤回');assert(!post().cut&&!set().line);assert.deepEqual(inventory(),before);
    turn();view('再一次');assert.match(word(),/套红结/);
    tap('KeyB');let held=0,pulled=0,startled=0;
    for(let i=0;i*dt<1.54;i++){
       step();
       const l=set().line;
       if(l){
          assert(l.pin);
          startled=Math.max(startled,state().horse.buck);
          if(l.hooked)held++;
          if(l.pulled){
             pulled++;
             if(pulled===1)assert.match(find('stToast').textContent,pad?/跳跃/:/空格/);
          }
          assert.equal(post().cut,!!l.pulled)
       }
    }
    view('铜销脱落');console.log('甩头幅度',startled);
    assert(held>2&&pulled>0&&post().cut&&!set().line&&post().height<.84);
    assert.doesNotMatch(word(),/套红结/);
    assert.deepEqual(inventory(),before);
    assert(state().ride&&state().p.hp>0);
    const launch=state().p,hero={x:launch.x,y:launch.y,z:launch.z};
    let lost=0,peak=0,board=0,close=9,saw=false,length=0,down=0;
    const inspect=()=>{
       const q=state(),p=q.p;
       length=Math.hypot(p.x-hero.x,p.z-hero.z);
       peak=Math.max(peak,p.y-hero.y);
       const over=Math.hypot(p.x-opening.x,p.z-opening.z);
       if(over<.43)board=Math.max(board,p.y-hero.y);
       const near=set().soldiers.filter(e=>e.visible&&e.hp&&Math.hypot(e.x-p.x,e.z-p.z)<7);
       for(const e of near){
         close=Math.min(close,Math.hypot(e.x-p.x,e.z-p.z));
         if(e.passing||e.activity?.includes('让路'))saw=true
       }
       if(q.airborne)lost++;
       if(lost&&!q.airborne&&!q.elevated)down++
    };
    press('KeyW',true);play(.094);tap('Space');
    for(let n=0;n*dt<2.7&&length<6.08;n++){step();inspect()}
    press('KeyW',false);play(.47);inspect();
    view('走到木障后');
    console.log('落处',length.toFixed(3),peak.toFixed(3),close.toFixed(3),board.toFixed(3),lost,down,saw);
    assert(saw&&close>.94&&board>1.1,'让路不穿人，越过倒下的木障');
    assert(length>4.44&&lost>7&&down&&peak>1.2&&!state().elevated&&state().p.z<opening.z-.76);
    assert(state().ride&&state().p.hp>0);
    assert.deepEqual(inventory(),before);
    check();console.log('PASS 马背拉红结',pad?'触屏':'键鼠',held,pulled,post().height,JSON.stringify(before));
    return
 }
 const first=begin('bridge');assert(first.ride);assert(record());
 const delta=q=>Math.hypot(q.p.x-first.p.x,q.p.z-first.p.z);
 tap('KeyQ');tap('KeyK');play(.45);assert(!state().chart);
 if(!pad){
   tap('KeyT');play(.47);assert(delta(state())<.001);
   select(701,1189,'御河鞋摊');assert(state().chart);
   tap('KeyT');play(.5);assert(!state().chart);assert.equal(state().route.length,0);
   assert(delta(state())<.001)
 }
 press('KeyW',true);play(6);press('KeyW',false);play(.6);report('直进');console.log('跑出',delta(state()));assert(delta(state())>22);
 const p=state().p;
 leave();
 const back=begin();assert(Math.hypot(back.p.x-p.x,back.p.z-p.z)<.01);
 const r=select(701,1189,'御河鞋摊');console.log(r.name,r.distance);
 console.log('鞋摊',walk(q=>!q.chart,64));report('抵达');
 leave();
 const lake=begin('lake');assert.equal(lake.pier,'南岸灯渡');
 tap('KeyU');play(2);report('登船');assert(state().sailing.active);
 tap('KeyE');play(4);assert(state().sailing.lit);play(56,q=>!q.sailing.lit);report('到岛');
 tap('KeyU');play(2);report('下船');
 assert(state().sailing.away);const ashore=state().p;
 leave();const here=begin();assert(here.sailing.away&&here.pier==='蓬岛南阶');
 assert(Math.hypot(here.p.x-ashore.x,here.p.z-ashore.z)<.01);
 tap('KeyU');play(1.81);tap('KeyE');play(4);assert(state().sailing.lit);play(56,q=>!q.sailing.lit);tap('KeyU');play(1.87);
 report('回渡');assert.equal(state().pier,'南岸灯渡');assert(!state().sailing.away);
 leave();
 const {cam}=engine;
 const front=()=>story.encounter();
 function shoot(){
   play(4.69,()=>front().soldiers.some(e=>e.seen&&e.hp&&e.visible&&!e.disarmed));
   const target=front().soldiers.find(e=>e.hp&&e.seen&&e.visible&&!e.disarmed);
   assert(target,'nobody at the gate');
   press('Aim',true);
   for(let j=0;j<25;j++){
      const e=front().soldiers.find(e=>e.id===target.id);
      const k=Math.tan(cam.fov*Math.PI/360),p=cam.position.clone().set(e.x,e.chest+.034,e.z).project(cam);
      const d=1-state().ads*(state().weapon==='pistol'?.49:.63);
      // The painted iron sight sits at 45% of screen height, just as
      // in fight.cjs. At the wider portrait FOV the centre misses high.
      const elevation=Math.atan(.1*k)-Math.atan(p.y*k);
      look(Math.atan(p.x*k*cam.aspect)/(d*.00255),elevation/(d*.00226));
      const run=step();
      if(run.ads>.95&&run.target&&j>=12)break;
   }
   const q=state();assert(q.target);tap('Fire');step();press('Aim',false);
   const hit=state();console.log('开枪',target.id,hit.weapon,hit.shotHits,hit.kills,hit.p.hp);
   assert.equal(hit.kills,q.kills+1);assert.equal(hit.shotHits,q.shotHits+1)
 }
 function forward(){
   press('KeyW',true);if(!pad)press('ShiftLeft',true);
   play(22,q=>q.p.z<(pad?1201:1205));reset();play(.21);report('大门');assert.equal(state().mode,'play')
 }
 begin('gate');forward();assert.equal(state().p.hp,100,'进门前已受伤');
 shoot();play(.64);tap('SwapGun');play(.54);shoot();play(.63);tap('SwapGun');play(.45);tap('KeyR');play(6,q=>!q.reload&&q.ammo&&front().soldiers.some(e=>e.visible&&e.hp&&e.seen&&!e.reload));
 report('装弹');console.log('情况',state().mode,state().kit.hp,state().reload,state().loadStep,JSON.stringify(front().soldiers.map(e=>[e.id,e.activity,e.seen,e.visible,e.hp])));
 play(6,()=>front().soldiers.some(e=>e.visible&&e.hp&&e.seen&&!e.reload));shoot();play(2.1);report('枪落地');
 const list=front().drops;
 assert.equal(list.length,3);
 console.log('落枪',JSON.stringify(list));
 const stock=state().stock,kills=state().kills;
 const visit=select(769,1163,'');
 console.log('离开',visit.distance,walk(q=>!q.chart,129));report('桥外');
 assert(!front().soldiers.some(e=>e.hp));assert.equal(front().drops.length,3);
 leave();let again=begin();
 console.log('回读',again.kills,again.kit.fallen,JSON.stringify(front().drops));
 assert.equal(again.kills,kills);assert.equal(front().drops.length,3);
 assert.equal(again.stock,stock);
 const d=front().drops[0];
 const aim=select(d.x,d.z,'落下的线膛枪');
 console.log('回到原处',aim.distance,walk(q=>!q.chart,140));report('枪旁');
 assert(!front().soldiers.some(e=>e.hp));assert(front().withinReach!=null);
 tap('Digit1');play(.8);report('捡枪');
 assert(state().kit.improved);assert(state().stock>stock);
 const left=front().drops.length;
 assert(left<3);
 const ammo=state().stock;
 leave();again=begin();assert(again.kit.improved);assert.equal(again.kills,kills);assert.equal(again.stock,ammo);
 assert.equal(front().drops.length,left);
 assert(!front().soldiers.some(e=>e.hp));leave();check();
 console.log('未拾的枪留下，已拾的不再出现，人没有复活。');
 // Gallop along a clear stretch, reduce to a walk at a post. Leave the
 // article in the garden and go far enough to unload that courtyard.
 const dest=pad?43:61;
 const {events}=require('./route.cjs').journey();
 const goal=events.find(o=>o.id===dest);
 const activities=new Set();
 function gather(s){
   if(s.id===dest)for(const q of front().soldiers)activities.add(q.activity);
   return !s.foes.some(e=>e[0]&&e[1]<42)
 }
 const departure=begin('bridge'),life=departure.p.hp;
 const range=q=>Math.hypot(q.p.x-goal.x,q.p.z-goal.z);
 const sites=()=>story.actions.chartSites();
 const object=()=>sites().find(o=>o.art||dest===43&&o.shoe==='fish');
 select(goal.x,goal.z,goal.name);
 let meters=walk(q=>q.id===dest&&range(q)<27||!q.chart,475,gather);
 assert.equal(state().id,dest);
 if(state().ride){tap('KeyX');play(3.6)}
 const wish=object();assert(wish);
 const approach=site=>{
   select(site.px,site.py,site.name);meters+=walk(q=>!q.chart,145,gather);play(.9)
 };
 approach(wish);if(!state().treasure&&object())approach(object());
 const item=state().treasure;assert(item);assert(!state().combat);
 const rest=sites().find(o=>o.shoe==='father');
 select(rest.px,rest.py,rest.name);
 meters+=walk(q=>range(q)>101||!q.chart,110,gather);play(3.3);
 assert(range(state())>99);
 leave();assert(record().strays.some(q=>q.id===dest));
 begin();approach(wish);assert.equal(state().treasure,item);
 tap('KeyU');play(.7);const rescued=state();
 assert(!rescued.treasure&&!rescued.combat);assert.equal(rescued.p.hp,life);
 assert(activities.has('让行'),JSON.stringify([...activities]));
 assert(pad?rescued.kit.shoe?.where:rescued.kit.album?.includes(item));
 leave();assert(!record().strays.some(q=>q.id===dest));
 begin();assert(!state().treasure);assert.equal(state().p.hp,life);leave();check();
 console.log('散骑慢行，离开再拾',goal.name,Math.round(meters),'米',item,life,'体力，战役原样保留');
}
