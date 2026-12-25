'use strict';
const assert=require('node:assert/strict');
// Leave a real weapon on the paving. Ride back from the bridge without
// reloading the checkpoint, then collect it with the spare line.
module.exports=(engine,api)=>require('./mercy.cjs')(engine,api,null,({play,state,press,tap,pad,find,step,walk,gun,face,by,look})=>{
 const {story}=engine;
 require('./saddlegear.cjs')(engine.slingTestKit);
 const {select}=require('./roam.cjs').pilot(engine,api);
 const tag=pad?'触屏':'键鼠';
 const battle=()=>story.encounter();
 const show=title=>{
   const q=state(),b=battle();
   console.log(title,q.p.x.toFixed(2),q.p.z.toFixed(2),q.p.speed.toFixed(2),q.ride,q.kit.improved,q.stock,q.mode,b.drops.length,b.saddleReach,b.line?.t,find('stPrompt').textContent);
 };
 const near=s=>Math.hypot(s.p.x-gun.x,s.p.z-gun.z);
 // Use the pistol against another armed man so that there is a
 // second, different pouch waiting when we return.
 const rival=battle().soldiers.filter(e=>e.hp&&e.seen&&e.visible&&!e.disarmed).sort((a,b)=>a.dist-b.dist)[0];
 assert(rival,'no second opponent');
 tap(pad?'SwapGun':'Digit2');play(.44);assert.equal(state().weapon,'pistol');
 press('Aim',true);
 for(let i=0;i<48;i++){
   face(by(rival.id),true);step();
   if(i>=10&&state().ads>.974&&state().target)break
 }
 tap('Fire');step();press('Aim',false);play(.86);
 assert.equal(state().shotHits,1);assert.equal(state().kills,1);
 play(1.2,()=>battle().drops.filter(d=>d.landed).length>=2);
 let second=battle().drops.find(d=>d.id!==gun.id);
 assert(second?.landed);
 const reserve=state().stock;
 const route=process.env.SWEEP_LOAD;
 if(route){
    const held=route==='hold',busy=route==='busy',back=route==='cancel';
    const time=+state().elapsed;
    tap('Digit1');play(.49);
    assert(state().kit.improved&&state().ammo===1&&state().stock===reserve+5);
    // Clear the chamber up into the empty sky. Put the empty pistol
    // in the hand. Neither gun has a shot to offer for the next step.
    for(let i=0;i<4;i++){look(0,-112);step()}
    if(held)press('Fire',true);else tap('Fire');
    play(.55);tap(pad?'SwapGun':'Digit2');play(.51);
    if(busy){tap('KeyR');play(.52)}
    assert.equal(state().shotCount,2);
    assert(!state().ammo&&!state().follow&&state().weapon==='pistol');
    const go=run=>{
       if(pad)pad.steer(0,run?-1:0);
       else{press('KeyW',run);press('ShiftLeft',run)}
    };
    for(let i=0;i<11;i++){face(second);step()}
    go(true);
    for(let i=0;i<112&&state().kit.salvaged===5;i++){face(second);step()}
    go(false);step();
    const full=state(),track=()=>find('stTrack').textContent;
    console.log(tag,route,'收包',full.p.hp,full.ammo,full.shotCount,full.stock,full.kit.salvaged,full.reload,track());
    assert.equal(full.kit.salvaged,9);
    assert.equal(battle().drops.length,0);
    assert(full.weapon==='pistol'&&!full.ammo&&full.shotCount===2);
    if(busy){
       assert(!full.follow&&full.stock===reserve+9&&full.reload>0);
       const r=play(1);
       assert(r.reload<full.reload&&r.shotCount===2&&!r.follow);
       assert.equal(r.stock+r.ammo,reserve+9);
       console.log('PASS',tag,route,'正在装填，收包不换枪、不重来');return
    }
    assert(full.follow&&full.stock===reserve+8&&!full.reload);
    assert.match(track(),/长枪补射/);
    // Pause at the pouch as a human player looking for the next
    // threat might do. Neither time nor a held button can fire.
    if(route==='wait'||route==='past'||route==='raise'||route==='owner'){
       const q=play(route==='past'?6.32:route==='raise'?4.78:3.3);
       assert.deepEqual([q.weapon,q.shotCount,q.ammo,q.stock,!!q.reload],['pistol',2,0,full.stock,false]);
       if(route==='past'){
          assert(!q.follow);assert.doesNotMatch(track(),/补射/);
          tap('Fire');const r=play(.34);
          assert.equal(r.shotCount,2);assert(r.reload>0&&r.weapon==='pistol'&&!r.follow);
          console.log('PASS',tag,route,'金线收完，装短铳');return
       }
       assert(q.follow);assert.match(track(),/长枪补射/);
       if(route==='raise'){
          press('Aim',true);play(1.65);
          assert(state().follow)
       }
       if(route==='owner'){
          tap('KeyR');const r=play(.41);
          assert(r.reload>0&&r.weapon==='pistol'&&!r.follow&&r.shotCount===2);
          console.log('PASS',tag,route,'看清再装短铳');return
       }
    }
    if(route==='near'){
       // Catch up to the last sentry before he gets his load home.
       const last=battle().soldiers.filter(e=>e.hp&&e.visible&&!e.disarmed&&!e.leaving)
         .sort((a,b)=>a.dist-b.dist)[0];
       assert(last);
       go(true);
       for(let i=0;i<111&&!state().melee;i++){face(by(last.id),true);step()}
       go(false);
       for(let i=0;i<3;i++){face(by(last.id),true);step()}
       play(.12);
       const q=state(),dist=by(last.id).dist;
       assert(q.melee&&dist<2.9&&q.follow&&q.target&&!q.parry&&!q.reload);
       assert.match(track(),pad?/再点射击 · 长枪补射/:/再扣扳机 · 长枪补射/);
       tap('Fire');step();
       assert(state().drawingSecond&&state().ammo&&state().weapon==='rifle');
       const end=play(.52);
       assert.equal(end.stock,full.stock);
       assert.deepEqual([end.shotCount,end.shotHits,end.ammo,!!end.reload],[3,2,0,false]);
       console.log('PASS',tag,'边走边捡，贴近后补射命中',dist.toFixed(2),'米');return
    }
    play(.31);
    if(held)press('Fire',false);
    if(back)press('Aim',true);
    if(route==='switch')tap(pad?'SwapGun':'Digit1');
    play(.36);
    assert.equal(state().shotCount,2);
    if(route==='reload'){
       tap('KeyR');play(.36);
       assert(state().reload>0&&!state().follow&&state().weapon==='pistol');
       assert.equal(state().shotCount,2);assert.equal(state().stock,full.stock);
       console.log('PASS',tag,route,'主动装短铳');return
    }
    if(route!=='switch')assert(state().follow&&!state().ammo);
    tap('Fire');
    if(back)press('Aim',false);
    const end=play(.61);
    assert.equal(end.weapon,'rifle');
    assert.equal(end.shotCount,back?2:3);
    assert.equal(end.ammo,back?1:0);
    assert.equal(end.stock,full.stock);
    assert(!end.drawingSecond&&!end.follow&&!end.reload);
    console.log('PASS',tag,route,(end.elapsed-time).toFixed(2),'枪响',end.shotCount,'手里',end.ammo,'备弹',end.stock);
    return
 }
 tap('KeyX');play(.46);assert(state().fork);
 walk(q=>q.tied,43);assert(state().tied);
 tap(pad?'SwapGun':'Digit1');play(.41);
 tap('KeyX');play(1.15);tap('KeyX');play(2.44);show('桥头');
 assert(state().ride&&!state().kit.improved&&battle().drops.some(d=>d.id===gun.id));
 assert.equal(battle().saddleReach,null);
 const mapGuns=()=>story.actions.chartSites().filter(a=>a.drop!=null);
 assert.equal(mapGuns().length,2);
 const onMap=d=>mapGuns().find(a=>a.px===d.x&&a.py===d.z);
 assert.equal(onMap(gun)?.lantern,'落枪');
 const back=select(gun.x,gun.z,onMap(gun).name);
 assert.equal(back.name,'落下的线膛枪');assert.equal(back.drop,onMap(gun).drop);
 const length=walk(q=>near(q)<2.93,39);
 play(.61);show('回到宫门');
 assert(near(state())<=3.16);
 if(battle().saddleReach===second.id){[gun,second]=[second,gun]}
 assert.equal(battle().saddleReach,gun.id);
 assert.equal(battle().withinReach,null);
 assert.match(find('stPrompt').textContent,/挑枪/);
 const take=()=>tap('Digit3');
 const onPad=()=>find('stHand').children.filter(o=>!o.hidden).map(o=>o.dataset.key+' '+o.textContent);
 if(pad)assert(onPad().includes('Digit3 挑枪'),onPad().join(' / '));
 const unspent=()=>{
   const q=state(),b=battle();
   assert(q.ride&&!q.kit.improved&&q.stock===reserve&&q.shotCount===1&&!q.kit.salvaged);
   assert.equal(b.drops.length,2);
   assert(b.drops.some(d=>d.id===gun.id));assert.equal(b.line,null)
 };
 // No action, aim or weapon button may accidentally collect the gun.
 tap(pad?'SwapGun':'Digit2');play(.39);unspent();assert.equal(state().weapon,'pistol');
 take();play(.17);assert(battle().line);
 press('Aim',true);play(.33);press('Aim',false);play(.53);
 unspent();
 tap('KeyV');play(.46);assert(!state().fps);take();play(.4);
 const cast=battle().line;assert(cast?.hooked);
 tap('Escape');assert.equal(state().mode,'pause');play(2);
 assert.deepEqual(battle().line,cast);story.actions.resume();step();
 tap(pad?'SwapGun':'Digit1');play(.39);unspent();
 assert.equal(state().weapon,'rifle');
 take();play(.41);assert(!state().kit.improved&&battle().line.hooked);
 play(.53);show('收到鞍前');
 const q=state(),b=battle();
 assert(!b.line&&b.drops.length===1&&b.drops[0].id===second.id);
 assert.deepEqual([q.ride,q.kit.improved,q.ammo,q.stock,q.kit.salvaged,q.shotCount,q.kills],[true,true,1,reserve+5,5,1,1]);
 assert.equal(mapGuns().length,1);assert.equal(onMap(second).lantern,'弹包');
 assert(!onMap(gun));
 const distance=s=>Math.hypot(s.p.x-second.x,s.p.z-second.z);
 if(distance(q)>2.97){
   select(second.x,second.z,onMap(second).name);
   walk(s=>distance(s)<2.73,23)
 }
 play(.58);show('再收弹包');
 assert.equal(battle().saddleReach,second.id);
 tap(pad?'SwapGun':'Digit2');play(.56);
 assert.equal(state().weapon,'pistol');
 if(pad)assert(onPad().includes('Digit3 收弹包'),onPad().join(' / '));
 else assert.match(find('stPrompt').textContent,/收弹包/);
 if(process.env.SADDLE_LONG){
   const spare=()=>tap('Digit4');
   assert.equal(battle().canStow,second.id);
   if(pad)assert(onPad().includes('Digit4 挂枪'),onPad().join(' / '));
   const stillHere=()=>{
      assert(!battle().line&&battle().drops.some(o=>o.id===second.id));
      assert(!state().kit.saddleGun&&state().stock===reserve+5)
   };
   spare();play(.21);assert(battle().line.stow);
   press('Aim',true);play(.32);press('Aim',false);play(.61);stillHere();
   spare();play(.41);assert(battle().line?.hooked);
   tap(pad?'SwapGun':'Digit1');play(.54);stillHere();
   spare();play(.43);const held=battle().line;
   assert(held.stow&&held.hooked);tap('Escape');assert.equal(story.mode,'pause');
   play(1.4);assert.deepEqual(battle().line,held);
   story.actions.resume();play(.61);show('挂好');
   const root=()=>engine.scene.getObjectByName('枣红 · 鞍侧备枪');
   const expected=reserve+8;
   assert.equal(state().stock,expected);assert.equal(state().kit.salvaged,9);
   assert(state().kit.saddleGun&&state().ammo===1&&root()?.visible);
   assert(!battle().drops.length&&!battle().bySling);
   assert(!mapGuns().length);
   if(!pad){spare();play(.47);assert(state().kit.saddleGun)}
   const before=state().shotCount;
   const test=process.env.SADDLE_LONG;
   if(['trio','lower','off','reload'].includes(test)){
      const three=test==='trio';
      if(three){
         tap(pad?'SwapGun':'Digit2');play(.49);assert.equal(state().weapon,'pistol');
         tap('KeyR');play(4.42);
         assert.equal(state().ammo,1);
         tap(pad?'SwapGun':'Digit1');play(.51);
         assert.equal(state().weapon,'rifle')
      }
      if(test==='off'){
         tap('Escape');const pane=api.document.createElement('section');
         story.actions.options(pane);
         const button=e=>e.dataset.rule==='followShot'?e:e.children.map(button).find(Boolean);
         const b=button(pane);b.click();assert.match(b.textContent,/原枪/);story.actions.resume();step()
      }
      const stock=expected-Number(three);
      press('Aim',true);play(.67);
      const trace=step=>console.log(step,JSON.stringify([state().weapon,state().ammo,state().stock,
        state().shotCount,state().follow,state().slingNext,!!state().kit.saddleGun,find('stTrack').textContent]));
      press('Fire',true);play(.56);trace('扣住第一枪');
      assert.equal(state().shotCount,before+1);assert.equal(state().stock,stock);
      press('Fire',false);play(.17);trace('松开扳机');
      if(three){
         assert(state().follow&&!state().slingNext);assert.match(find('stTrack').textContent,/短铳补射/);
         press('Fire',true);play(.95);trace('第二枪');
         assert.equal(state().shotCount,before+2);
         assert(state().kit.saddleGun);assert.equal(state().weapon,'pistol');
         press('Fire',false);play(.12)
      }
      const q=state(),count=before+(three?2:1);
      assert.equal(q.shotCount,count);assert(!q.ammo&&q.kit.saddleGun&&root().visible);
      assert.equal(q.follow,test!=='off');assert.equal(q.slingNext,q.follow);
      if(q.slingNext)assert.match(find('stTrack').textContent,/鞍边补射/);
      if(test==='off'||test==='reload'){
         tap(test==='off'?'Fire':'KeyR');play(.54);trace('装原来的枪');
         assert(state().reload>0&&state().kit.saddleGun&&root().visible);
         assert.equal(state().shotCount,count);
         assert.equal(state().stock,stock);press('Aim',false);
         console.log('PASS',tag,'照旧装填',test);return
      }
      tap('Fire');play(.15);trace('抽枪中');
      assert.equal(state().weapon,'rifle');assert(!root().visible);
      assert(!state().kit.saddleGun&&state().drawingSecond);
      assert.equal(state().shotCount,count);
      if(!three)press('Aim',false);
      play(1.16);trace('收手或补射');
      assert.equal(state().shotCount,count+Number(three));
      assert.equal(state().ammo,Number(!three));assert.equal(state().stock,stock);
      assert(!state().drawingSecond&&!state().reload&&!state().follow);
      if(!three){tap('Fire');play(.93);assert.equal(state().shotCount,count+1)}
      else press('Aim',false);
      assert.equal(state().ammo,0);
      console.log('PASS',tag,test,'鞍边一发，第三次扣下才响，松开瞄准保留膛内一发');
      return
   }
   tap('Fire');play(.63);show('第一枪');
   assert.equal(state().shotCount,before+1);
   assert(!state().ammo&&battle().bySling);
   tap('KeyR');play(.83);assert(state().reload>0);
   if(pad)assert(onPad().includes('Digit4 抽枪'),onPad().join(' / '));
   spare();step();show('抽枪');
   assert(!state().kit.saddleGun&&!state().reload&&!root()?.visible);
   assert.equal(state().ammo,1);assert.equal(state().stock,expected);
   assert.equal(state().shotCount,before+1);
   play(.58);tap('Fire');play(.51);
   assert.equal(state().shotCount,before+2);
   assert(!state().ammo&&!battle().bySling);
   tap('KeyR');play(4.58);show('重新装填');
   assert.equal(state().stock,expected-1);assert.equal(state().ammo,1);
   console.log('PASS',tag,'挂枪和抽枪，一发留在鞍边，照常装填，套绳能停');
   return
 }
 take();play(.54);assert.equal(state().stock,reserve+5);
 play(.57);show('收好');
 assert.deepEqual([state().weapon,state().stock,state().kit.salvaged,battle().drops.length],['pistol',reserve+9,9,0]);
 assert(!mapGuns().length);
 if(!pad){take();play(.45);assert.equal(state().stock,reserve+9)}
 console.log('套绳',tag,'骑回',Math.round(length),'米，瞄准和换枪能中断，暂停绳圈不动，收绳后只结算一次')
});
