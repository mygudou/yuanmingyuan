'use strict';
// Walk in through the front gate, then steer by one seam at most. The
// board, knot and both coats are the same objects the live camera sees.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story,cam}=engine;
 const {start,state,look,step,press,tap,reset,play,pad,dt,find}=require('./roam.cjs').pilot(engine,api);
 const eye=cam.position.clone(),track=()=>find('stTrack').textContent;
 const scene=()=>story.encounter(),by=id=>scene().soldiers.find(e=>e.id===id);
 const clamp=d=>Math.min(127,Math.max(-127,d));
 const unit=q=>1-q.ads*(q.fps&&q.weapon==='rifle'?.63:.49);
 function steer(x,z){
    if(pad)return pad.steer(x,z);
    press('KeyW',z<0);press('ShiftLeft',z<0);
    press('KeyA',x<0);press('KeyD',x>0)
 }
 function offset(e){
    const v=eye.set(e.x,e.chest??e.y,e.z).project(cam),m=cam.projectionMatrix.elements;
    const x=Math.atan(v.x/m[0]),y=-Math.atan((v.y-.1)/m[5]);
    return {x,y,d:v.z>1?10:Math.hypot(x,y)}
 }
 function point(e){
    const {x,y}=offset(e),k=unit(state());
    look(clamp(x/(.00255*k)),clamp(y/(.00226*k)));return step()
 }
 if(process.env.POWDER_POST){
    reset();story.actions.quit();find('stRamble').onclick();find('stFromgate').onclick();
    play(.82);
    steer(0,-1);play(19,s=>s.p.z<1201.12);steer(0,0);play(.15);
    const warning=()=>scene().soldiers.find(e=>e.aiming>.61);
    const before=play(9,()=>warning());
    assert(warning()&&before.p.hp===100&&!before.smoke);
    tap('KeyG');const cloud=state().smoke;
    assert(cloud>20);
    let first='',ask=0,answer=0,covered=0,guard=0,flank=0,ready=0,given=0,fire=0;
    for(let i=0;i<Math.ceil(16/dt);i++){
       const q=step(),r=scene(),t=cloud-q.smoke;
       const row=r.soldiers.filter(e=>e.hp&&e.visible&&e.id<6);
       const word=r.fileCall?.say||'';
       if(t>=.19+dt+.001&&t<7.9){
          assert(!row.some(e=>e.aiming||e.shot||e.seen),'烟幕中虚报瞄准 '+t);
          assert.equal(q.p.hp,100);assert.equal(q.shotCount,0);covered++
       }
       if(word&&word!==first){
          if(word.includes('烟太厚')){
             assert(!ask&&row.filter(e=>e.hunt?.stage==='guard').length===2);ask=t
          }else if(word.includes('我绕过去')){
             assert(ask&&t-ask>1.2&&!answer&&row.some(e=>e.hunt?.stage==='round'&&e.speed>.12));
             answer=t
          }
       }
       first=word;
       if(row.some(e=>e.hunt?.stage==='guard'))guard+=dt;
       if(row.some(e=>e.hunt?.stage==='round'&&e.speed>.12))flank+=dt;
       if(t>7&&row.some(e=>e.aiming)&&!ready){
          ready=t;given=Math.max(...row.map(e=>e.aiming))
       }
       if(row.some(e=>e.shot)){fire=t;break}
    }
    console.log('烟挡视线',covered,'帧，喊话',ask,answer,'守住和绕行',guard,flank,'重新举枪',ready,given,fire);
    assert(covered>80&&ask&&answer&&guard>5&&flank>1.2);
    assert(ready>7.9&&given>1.31&&fire-ready>1.32);
    console.log('PASS 烟里喊话，烟散再举枪',pad?'触屏':'键鼠');
    reset();return
 }
 if(process.env.SMOKE_WRAP){
    const prompt=()=>find('stPrompt').textContent;
    let id=940;
    function finger(name,slide=false){
       const node=find('st'+name);
       assert(!node.hidden&&!node.disabled,name);
       const pointerId=++id;
       const act=(type,x)=>node.fire({type,pointerId,pointerType:'touch',button:0,clientX:x,
         clientY:40,target:node,currentTarget:node,preventDefault(){},stopPropagation(){}});
       act('pointerdown',50);
       if(slide){act('pointermove',10);act('pointermove',50)}
       act('pointerup',50);
       if(node.onclick)node.onclick({detail:1,pointerType:'touch',sourceCapabilities:{firesTouchEvents:true}})
    }
    reset();story.actions.quit();find('stRamble').onclick();find('stFromgate').onclick();
    play(.83);assert(state().ramble.active&&state().mode==='play');
    if(pad){
       for(const [code,node] of [['Aim','Pause'],['KeyW','FreeMap']]){
          press(code,true);play(.55);
          finger(node,true);step();assert.equal(state().mode,'play');
          const at=state();
          if(code==='Aim')assert(at.ads>.93);
          else assert(at.p.speed>0||at.p.z<1237.7);
          finger(node);assert.equal(state().mode,'pause');
          press(code,false);play(.57);
          const stop=state();
          assert.equal(stop.mode,'pause');assert.equal(stop.elapsed,at.elapsed);
          story.actions.resume();play(.64);
          const free=state();
          assert(free.mode==='play'&&free.ads<.06&&!free.shotCount&&free.ammo===1);
          const still=play(.4);
          assert(Math.abs(still.p.z-free.p.z)<.08)
       }
       console.log('PASS 一指按住，另一指暂停或翻舆图，回来不跑不射');
       press('Aim',true);play(.52);
       finger('Switch',true);finger('Smoke',true);step();
       assert(state().weapon==='rifle'&&state().ammo===1&&!state().smoke);
       for(const next of ['pistol','rifle']){
          finger('Switch');play(.62);assert.equal(state().weapon,next);
          assert.equal(state().ammo,1);assert(state().ads>.83)
       }
       const view=state().fps;
       finger('View');play(.48);assert.notEqual(state().fps,view);
       finger('View');play(.48);assert.equal(state().fps,view);
       press('Aim',false);play(.51)
    }
    steer(0,-1);play(19,s=>s.p.z<1201.02);steer(0,0);play(.18);
    press('Aim',true);play(.5);
    const low=play(49,q=>q.p.hp<=36||q.mode!=='play');
    const lit=()=>find('stSmoke').classList.contains('care');
    console.log('受伤',low.p.hp,low.elapsed,low.p.z,low.ads,low.mode,low.smoke,low.kit.cloth,lit(),prompt());
    assert(low.mode==='play'&&low.p.hp<=36&&low.p.hp>0&&!low.smoke&&lit());
    if(pad){
       finger('Smoke');play(.82);
       console.log('保持瞄准放烟',state().smoke,prompt(),find('stToast').textContent);
       assert.match(prompt(),/松开瞄准/);
       assert(state().ads>.88);
       press('Aim',false)
    }else{
       press('Aim',false);play(.24);
       assert.match(prompt(),/放烟|包扎/);
       tap('KeyG')
    }
    const hidden=play(.85);
    console.log('烟里',hidden.p.hp,hidden.combat,hidden.smoke,prompt(),find('stToast').textContent);
    assert(!lit()&&hidden.smoke>18);
    assert(!/换位置/.test(find('stToast').textContent));
    assert(!story.actions.takeWord('smoke-care'));
    assert.match(prompt(),/包扎/);
    press('KeyE',true);const begin=play(.69);press('KeyE',false);step();
    assert(begin.bandage>.49&&state().kit.cloth===low.kit.cloth&&!state().bandage);
    press('KeyE',true);
    const end=play(3.5,q=>q.p.hp===100);
    press('KeyE',false);
    assert(end.p.hp===100&&end.kit.cloth===low.kit.cloth-1&&end.shotCount===0&&end.ammo===1);
    assert(!lit()&&!story.actions.takeWord('smoke-care'));
    console.log('PASS 烟幕和裹伤，按到一半放手，重新包扎',pad?'触屏':'键鼠');
    reset();return
 }
 if(process.env.CLOSE_COAT){
    const note=()=>find('stPrompt').textContent;
    const promise=/瞄近了|等准星变金|手腕稳住/;
    for(const third of [false,true]){
       start();
       if(third){tap('KeyV');play(.42)}
       steer(0,-1);play(18,s=>s.p.z<1203.55);steer(0,0);play(.21);
       press('Aim',true);play(.54);
       for(let i=0;i<4;i++){look(0,-116);step()}
       const high=play(.24);
       console.log('望天',pad?'触屏':'键鼠',third,high.pitch,note(),track());
       assert(!high.target&&!promise.test(note())&&!/放大/.test(note()),'空处不能叫人稳枪');
       let close=false;
       for(let i=0;i<32;i++){
          const {x,y}=offset(by(0)),k=unit(state());
          look(clamp((x+.038)/(.00255*k)),clamp(y/(.00226*k)));
          step();
          if(Math.abs(x+.038)+Math.abs(y)<.006)break
       }
       const begin=state();
       console.log('离开衣襟一点',third,begin.p.z,begin.elapsed,offset(by(0)),note(),track(),begin.target);
       assert(!begin.target&&!promise.test(note()),'只扫过一下不弹教程');
       if(!pad){
          for(let i=0;i<12;i++){
             close=promise.test(note());if(close||state().target)break;
             step()
          }
          assert(close&&!state().target,'准星旁能看清衣襟')
       }
       const before=state(),msg=note();
       if(!pad){press('KeyF',true);step()}
       play(1.27,q=>{
          assert(!promise.test(note()),'稳枪已经开始，只留准星提示');
          return q.target
       });
       const q=state();
       console.log('收住枪口',third,msg,note(),track(),q.steadySight,q.target,q.elapsed-before.elapsed);
       assert(q.target&&q.shotCount===0&&before.ammo===q.ammo);
       assert(Math.abs(q.steadySight[0])>.022,'枪托确实移过来');
       assert(Math.abs(q.yaw-before.yaw)+Math.abs(q.pitch-before.pitch)<.002,'不能代转视角');
       tap('Fire');const landed=step();
       assert(landed.shotHits===1&&landed.shotCount===1);
       if(!pad)press('KeyF',false);
       press('Aim',false);reset()
    }
    console.log('PASS 望天不提示、稳住衣襟后手动扣扳机',pad?'触屏':'键鼠');
    return
 }
 if(process.env.FIRST_BOARD){
   const prompt=()=>find('stPrompt').textContent;
   for(const third of [false,true]){
      start();if(state().fps===third)tap('KeyV');play(.31);
      steer(0,-1);play(25,s=>s.p.z<1197);steer(0,0);play(.34);
      steer(-1,0);play(1,s=>s.p.x<667.54);steer(0,0);play(.27);
      press('Aim',true);play(.59);
      let before=0,covered=0,timber=0,after=0,spoken=false;
      const choice=new Set();
      for(let age=0;age<12;age+=dt){
         let a=by(0);
         if(!a?.hp||state().p.hp<15||state().mode!=='play')break;
         const q=point(a);
         assert(!q.shotCount);
         const label=track(),hint=prompt();
         if(q.sleeveHint||q.muzzleCovered||q.behindBoard||q.boardRead||q.raiseHint){
            if(q.boardRead)timber++;
            if(!spoken)console.log('木障前',third,q.p.x,q.p.z,q.p.hp,a.activity,label,hint);
            spoken=true;
            choice.add(label);
            covered++;
            assert.doesNotMatch(hint,/瞄近了|等准星变金|稳住准星|近处看两边|按住 F 放大|按「屏息」放大|瞄准了/);
            if(q.boardRead)assert.match(label,/木障挡弹/)
         }else if(q.target){
            if(covered)after++;
            else before++
         }
         if(timber>4&&after>3)break
      }
      press('Aim',false);
      console.log('被挡',third,before,covered,timber,after,[...choice]);
      assert(covered>3&&timber>1);
      assert(before||after)
   }
   console.log('PASS 第一枪先看木障',pad?'触屏':'键鼠');
   return
 }
 function enter(third,z,bias){
   start();if(state().fps===third)tap('KeyV');
   assert.equal(state().fps,!third);
   play(.24);steer(0,-1);play(28,s=>s.p.z<=z);steer(0,0);play(.29);
   if(bias){
      steer(Math.sign(bias),0);play(1,s=>Math.abs(s.p.x-669)>=Math.abs(bias));steer(0,0);play(.22)
   }
   assert.equal(state().p.hp,100);press('Aim',true);play(.69);
   const nearest=scene().soldiers.filter(e=>e.visible&&!e.leaving&&!e.disarmed&&e.hp&&e.seen)
      .sort((a,b)=>offset(a).d-offset(b).d)[0];
   assert(nearest);
   let q;
   for(let i=0;i<22;i++){
      q=point(by(nearest.id));
      if(q.ads>.91&&q.target)break
   }
   assert(q.target);tap('Fire');q=step();assert.equal(q.shotHits,1);
   console.log('枪响',third,z,bias,q.p.x,q.p.z,nearest.id,scene().soldiers.map(m=>[m.id,m.hp,!!m.visible,m.activity]).join('/'));
   assert(q.follow&&!q.ammo);play(.53)
 }
 // A fresh run starts on the same approach to the gate. Don't give
 // this test a direct line to damage, inventory, the AI or the reticle.
 function volley(action){
   const panel=api.document.createElement('section');story.actions.options(panel);
   const findRule=(n,key)=>n.dataset.rule===key?n:n.children.map(k=>findRule(k,key)).find(Boolean);
   function off(key){
      const node=findRule(panel,key);
      for(let i=0;i<4&&!/关/.test(node.textContent);i++)node.click();
      assert.match(node.textContent,/关/)
   }
   off('slowAim');
   if(action==='manual')off('steadyAim');
   const third=action!=='iron',gap=action==='air'?1.72:.31;
   enter(third,1197,-1.5);
   const next=()=>by(2);
   let flash;
   for(let i=0;i*dt<10;i++){
      const e=next(),q=point({...e,chest:e.chest+gap});
      if(scene().soldiers.some(s=>s.shot===1)){
         flash=q;break
      }
   }
   assert(flash&&flash.follow&&flash.ads>.97&&flash.p.hp===100&&flash.shotHits===1);
   assert.equal(!!flash.target,action!=='air');
   const v=offset(next()),first=state();
   if(action==='late'){
     const bruised=play(.29,s=>s.p.hp<100);
     assert.equal(bruised.p.hp,68);
     assert(offset(next()).y-v.y>.015,'先受伤也消掉了抬头')
   }
   tap('Fire');assert(state().drawingSecond);
   if(action==='lower')press('Aim',false);
   if(action==='turn')look(115,0);
   if(action==='correct')look(53,0);
   const stopped=action==='turn'||action==='lower',manual=action==='manual';
   let r,mark,change=0;
   for(let i=0;i*dt<.52;i++){
      r=step();
      const delta=offset(next()).y-v.y;
      change=Math.max(change,delta);
      if(!mark&&r.p.hp===68)mark=r.elapsed;
      if(r.shotCount===2)break
   }
   assert(mark&&r.p.hp===68,[r.p.hp,r.elapsed]);
   assert.equal(r.shotCount,stopped?1:2);
   assert.equal(r.stock,first.stock);assert.equal(r.ammo,stopped?1:0);
   assert.equal(r.weapon,'pistol');assert(!r.drawingSecond&&!r.follow);
   if(action==='shoulder'||action==='iron'){
      assert(change<.006,'按下到开火之间的镜头抬升 '+change);
      assert.equal(r.shotHits,2);assert.equal(next().hp,0)
   }else if(manual)assert(change>.014,'关掉稳枪后仍推迟了震动');
   else if(action!=='late'){
      assert.equal(r.shotHits,1);assert.equal(next().hp,100)
   }
   const end=play(.46);assert.equal(end.shotCount,r.shotCount);
   console.log(pad?'触屏':'键鼠',action,first.elapsed.toFixed(3),mark.toFixed(3),r.elapsed.toFixed(3),
       first.p.hp,r.p.hp,r.shotCount,r.shotHits,'抬升',change.toFixed(4),'备弹',r.stock);
   reset()
 }
 // Keep the real roll, movement, damage and breakable board in play.
 // Given a shot in the shoulder, pull the second trigger on the first
 // frame that shows the lost health. No simulation of an incoming ball.
 if(process.env.FALL_RED){
    const manual=process.env.FALL_RED==='manual';
    if(manual){
       const panel=api.document.createElement('section');story.actions.options(panel);
       const findRule=n=>n.dataset.rule==='steadyAim'?n:n.children.map(findRule).find(Boolean);
       const node=findRule(panel);
       for(let i=0;i<4&&!/关/.test(node.textContent);i++)node.click();
       assert.match(node.textContent,/关/)
    }
    let hurt=0;
    for(const [z,bias] of [[1194.85,0],[1196.6,0],[1199.2,0],[1195,.85],[1195,-.6]]){
       enter(false,z,bias);
       const red=()=>scene().curtains[0];
       for(let i=0;i<24&&offset(red()).d>.001;i++)point(red());
       assert.equal(scene().sight,'cord');
       let before,alreadyAiming;
       for(let i=0;i*dt<19;i++){
          before=offset(red());alreadyAiming=scene().sight;
          const f=step();
          if(f.p.hp<100||!f.follow||f.mode!=='play')break
       }
       const q=state(),sight=scene().sight;
       if(q.p.hp<100){
          assert.equal(alreadyAiming,'cord');assert.equal(q.p.hp,68);
          assert.equal(q.shotCount,1);assert.equal(q.shotHits,1);
          const lift=offset(red()).y-before.y;
          assert(lift>0&&(manual?lift>.017:lift<.011),String(lift));
          assert.equal(sight==='cord',!manual);
          // With the stabiliser off, the pistol samples the live sight
          // at release. Preserve only a fixed world coordinate for the
          // test calculation, before the plank starts descending.
          const {x,y,z:depth}=red(),peg={x,y,z:depth};
          const down=offset(peg);
          tap('Fire');const end=play(.71,s=>s.shotCount===2);
          const up=offset(peg);
          console.log('扣下与出弹',down.x,down.y,up.x,up.y,end.elapsed-q.elapsed,red().cut);
          if(manual)assert(Math.abs(up.y)<Math.abs(down.y)*.66);
          assert.equal(end.weapon,'pistol');assert.equal(end.ammo,0);
          assert.equal(end.stock,q.stock);assert.equal(end.p.hp,68);
          assert.equal(end.kills,1);assert.equal(end.shotCount,2);
          assert(red().cut);assert.equal(end.shotHits,2);
          console.log('挨枪后',z,bias,q.elapsed,lift.toFixed(4),end.p.hp,end.shotHits,find('stCallout').textContent);
          hurt++
       }
       reset()
    }
    assert(hurt>=3,'没有三个站位实测中弹');
    console.log('PASS 木障前中弹',hurt,pad?'触屏':'键鼠',manual?'关闭稳枪':'稳枪');
    return
 }
 if(process.env.PRESS_AT_FLASH)return volley(process.env.PRESS_AT_FLASH);
 function duck(){
    enter(false,1199.2,0);
    const first=state().elapsed;
    let shot=false,guard;
    for(let j=0;j*dt<3;j++){
       const pin=scene().curtains[0];
       const q=point({x:pin.x+.404,y:pin.y,z:pin.z-.19});
       if(!shot&&q.boardRead&&q.elapsed-first>.46){
          guard=by(2);tap('Fire');shot=true;
       }
       if(q.shotCount===2)break
    }
    const q=state(),at=q.elapsed,sentry=by(2);
    assert(shot&&q.shotHits===1&&!scene().curtains[0].cut);
    assert(guard.lineBreak&&sentry.hp===100&&sentry.post.back&&sentry.post.hit&&sentry.post.recover>.15);
    tap('KeyR');press('Aim',false);
    let moved=0,returned=0,across=0,aim=0,fired=0,previous=sentry;
    for(let i=0;i*dt<8;i++){
       const w=step(),age=w.elapsed-at,b=by(2);
       const dx=b.x-previous.x,dz=b.z-previous.z,d=Math.hypot(dx,dz);
       if(d>.008){
          assert((dx*Math.sin(b.dir)+dz*Math.cos(b.dir))/d>.96,'逆身挪步');
          moved||=age
       }
       if(!b.post?.back)returned||=age;
       if(b.post?.checking)across||=age;
       if(b.aiming>0)aim||=age;
       if(b.shot===1){fired=age;break}
       previous=b
    }
    console.log(pad?'触屏':'键鼠','缩手、退进木障、探另一边、举枪、再发',...[moved,returned,across,aim,fired].map(n=>n.toFixed(3)));
    assert(moved>.2&&moved<1.27&&returned>moved&&returned<1.7);
    assert(across>returned+.3&&aim>across&&fired>aim+1.23&&fired>5.66&&fired<6.35);
    reset()
 }
 if(process.env.LOWER_HAND)return duck();
 function second(what){
   const mirrored=what==='mirror',board=mirrored||what==='board';
   const right=what==='right',third=right||what==='third',plain=what==='cord'||board;
   const direct=what==='open'||what==='third';
   const id=right?0:2,sign=right?1:-1;
   enter(third,direct?1197:1199.2,direct?-1.5:0);
   let q,read=false;
   for(let n=0;n*dt<13.3;n++){
      const e=by(id);
      assert(e.hp&&e.visible&&!e.disarmed,what+' '+[n,e.id,e.hp,e.visible,e.activity,state().p.hp]);
      const pin=scene().curtains[0];
      // Deliberately sight either half of the board, beyond the
      // radius of the knot. Never aim through the hidden chest.
      q=point(plain?{x:pin.x+(mirrored?-.392:.404),y:pin.y,z:pin.z-.19}:e);
      if(direct&&e.activity==='装填'&&e.reload>2.1&&e.reload<6.67&&e.post&&!e.post.back){
        assert(q.target&&!q.sleeveHint&&!q.boardRead&&!q.muzzleCovered&&!scene().sight,
          '薄板后空出来的角度被整只底箱挡住了');
        read=true;break
      }
      if(q.sleeveHint){
        assert(!q.target&&!q.boardRead&&!q.muzzleCovered&&!q.raiseHint&&q.follow,what);
        assert.match(track(),q.sleeveHint<0?/往左一点/:/往右一点/)
      }
      if(q.boardRead){
        assert(!q.target&&!q.sleeveHint&&!q.muzzleCovered&&!q.raiseHint&&q.follow,what);
        assert.match(track(),/木障挡弹/);
        if(right){
           assert(!/红结/.test(track()),'另一块木障没有红结');
           assert.equal(q.knotTurn,null)
        }
        if(plain&&/红结/.test(q.boardRead)){
           const v=eye.set(pin.x,pin.y,pin.z).project(cam);
           const [fx,fy]=q.steadySight;
           const x=(v.x-fx)*api.innerWidth*.5,y=(.1+fy-v.y)*api.innerHeight*.5;
           const d=Math.hypot(x,y);
           if(d>28.5){
              assert(Number.isFinite(q.knotTurn));
              assert((x*Math.cos(q.knotTurn)+y*Math.sin(q.knotTurn))/d>.996)
           }else if(d<27.5)assert.equal(q.knotTurn,null);
           console.log('红结指向',what,Math.round(x),Math.round(y),track(),q.knotTurn)
        }
      }
      if(!direct&&(plain?/红结/.test(q.boardRead):q.sleeveHint===sign)){read=true;break}
      if(q.p.hp<10||q.mode!=='play')break
   }
   assert(read,JSON.stringify([what,q.elapsed,q.p.hp,q.p.x,q.p.z,track()]));
   const before=q,stock=q.stock,leader=by(id),cord=()=>scene().curtains[0];
   assert(!cord().cut&&before.shotCount===1&&before.kills===1);
   if(what==='cord'){
     for(let i=0;i<15&&scene().sight!=='cord';i++)q=point(cord());
     assert.equal(scene().sight,'cord');assert.match(track(),/射红结/);assert.equal(q.knotTurn,null);
   }else if(!plain){
     for(let i=0;!direct&&i<17&&!q.target;i++){
        look(sign*.042/leader.dist/(.00255*unit(q)),0);
        q=step()
     }
     assert(q.target&&!scene().sight&&!q.muzzleCovered&&!q.sleeveHint);
     if(!direct)assert((q.yaw-before.yaw)*sign>0&&Math.abs(q.yaw-before.yaw)<.048);
     if(!right){
        const at=by(id);
        for(let i=0;i<.36/dt;i++){
           const w=step(),t=by(id);
           if(Math.hypot(t.x-at.x,t.z-at.z)>.002||w.p.hp!==q.p.hp)break;
           assert(w.target&&!w.muzzleCovered,what+' 站稳后枪口自行滑回木板')
        }
     }
   }else assert(!q.target);
   tap('Fire');q=play(.73,s=>s.shotCount>=2);
   assert.equal(q.weapon,'pistol');assert(!q.ammo&&!q.drawingSecond&&!q.follow);
   assert.equal(q.shotCount,2);assert.equal(q.stock,stock);assert.equal(q.knotTurn,null);
   assert.equal(q.shotHits,board?1:2,what);assert.equal(q.kills,plain?1:2);
   assert.equal(by(id).hp,plain?leader.hp:0,what);
   assert.equal(cord().cut,what==='cord');
   const call=find('stCallout'),warning=find('stToast').textContent,advice=find('stPrompt').textContent;
   if(warning.startsWith('枪声引来追兵'))assert.doesNotMatch(advice,/动静招来了追兵|追兵来了/);
   if(board){
      console.log('木板',JSON.stringify(call.textContent),warning,advice);
      assert.match(call.textContent,/掩体/);
      assert(call.classList.contains('knot'));
      const at=cord().strikes;console.log('划痕',at);
      assert.equal(at.length,1);assert.equal(at[0].slat,3);
      assert(Math.hypot(at[0].x-cord().x,at[0].z-cord().z)<.58);
      assert(Math.abs(at[0].y-cord().y)<.056);
      assert(!/左右移步避枪|稳手|横移避枪|放烟避枪/.test(advice),advice);
      assert.match(call.textContent,mirrored?/瞄右边的红结/:/瞄左边的红结/);
   }else{
     assert(!call.classList.contains('knot'));
     assert(!cord().strikes.length,'重开宫门时还留着旧划痕')
   }
   press('Aim',false);q=play(.54);assert(!q.boardRead&&!q.sleeveHint&&q.shotCount===2);
   if(board){
      assert.match(call.textContent,/红结/);play(1.56);assert.equal(call.textContent,'')
   }
   if(mirrored){
      const a=cord().strikes[0];
      tap('KeyR');q=play(6.5,s=>s.ammo||s.mode!=='play');
      assert.equal(q.ammo,1);assert.equal(q.stock,stock-1);
      press('Aim',true);play(.44);
      for(let i=0;i<17&&scene().sight!=='cord';i++)point(cord());
      assert.equal(scene().sight,'cord');
      tap('Fire');q=play(.81,s=>s.shotCount>=3);
      assert.equal(q.shotHits,2);assert.equal(q.kills,1);assert(cord().cut);
      assert(!call.classList.contains('knot'));
      press('Aim',false);play(.57);
      const b=cord().strikes[0];
      assert.equal(a.slat,b.slat);assert(a.y-b.y>.54);
      assert(Math.hypot(a.x-b.x,a.z-b.z)<.17);
      console.log('弹痕随板落下',a.slat,a.y,b.y)
   }
   if(what==='cord')assert(cord().height<.83&&!by(id).disarmed&&by(id).hp===100);
   console.log(pad?'触屏':'键鼠',what,before.p.x.toFixed(2),before.p.z.toFixed(2),before.boardRead||before.sleeveHint,q.shotHits,by(id).hp);
   reset()
 }
 for(const x of process.env.TIE_ONLY?['board','mirror','cord']:process.env.MIRROR_ONLY?['mirror']:['open','left','cord','board','right','third','mirror'])second(x)
};
