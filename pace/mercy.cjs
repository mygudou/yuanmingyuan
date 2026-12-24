'use strict';
// The first courtyard, live shots and a live weapon. Neither a scene
// selector nor a saved inventory is used to put the player in position.
const assert=require('node:assert/strict');
module.exports=function mercy(engine,api,onAcquire,onGround){
 const well=process.env.REACH_GUN==='well';
 if(process.env.REACH_GUN&&!well&&!onGround)return require('./takegun.cjs')(engine,api,mercy);
 const {story,cam}=engine;
 const {start,step,play,state,press,tap,find,look,pad,reset,dt,walk}=require('./roam.cjs').pilot(engine,api);
 const front=()=>story.encounter(),team=()=>front().soldiers,by=id=>team().find(e=>e.id===id);
 const tag=pad?'触屏':'键鼠';
 const move=go=>{if(pad)pad.steer(0,go?-1:0);else{press('KeyW',go);press('ShiftLeft',go)}};
 const turn=(x,z)=>{
    const s=state(),a=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw;
    return Math.atan2(Math.sin(a),Math.cos(a))
 };
 const cut=n=>Math.min(135,Math.max(-135,n));
 function face(o,fine=false){
   const gain=1-state().ads*.63;
   let dy=0;
   if(fine){
      const pt=cam.position.clone().set(o.x,o.chest,o.z).project(cam);
      const k=Math.tan(cam.fov*Math.PI/360);
      dy=(Math.atan(.1*k)-Math.atan(pt.y*k))/(.00226*gain)
   }
   look(cut(turn(o.x,o.z)/(.00255*gain)),cut(dy))
 }
 function approach(){
    start();move(true);play(17,s=>s.p.z<=1190);move(false);
    const spent=()=>team().find(o=>o.hp&&(process.env.BESIDE?o.id===0&&o.reload>5.4:o.reload>6.5));
    const firstShot=()=>spent()||state().id||state().mode!=='play';
    play(1.21,firstShot);
    if(process.env.ANSWER_TIME&&process.env.LEVEL==='0'&&!firstShot()){
       // Low intensity guards may let a stationary player pass. Showing
       // the gun is a regular input and makes this a firefight.
       press('Aim',true);play(8.79,firstShot);press('Aim',false)
    }else play(8.79,firstShot);
    if(!spent())console.log('开场',tag,state().elapsed,state().p,state().id,
       state().mode,team().map(o=>[o.id,o.activity,o.reload,o.dist]));
    assert(spent(),'近身前守兵已开第一枪');
    return spent().id
 }
 function level(id){
   play(.25);press('Aim',true);
   for(let i=0;i<54&&!state().mayDisarm;i++){
     face(by(id),true);step()
   }
   assert(state().mayDisarm,'瞄住装填中的士兵时可示意放下');
   assert(by(id).hesitation>=.25);assert.equal(state().shotCount,0);
   assert.match(find('stPrompt').textContent,/犹豫/);
   if(pad)assert(find('stHand').children.some(b=>!b.hidden&&b.dataset.key==='KeyU'&&b.textContent==='缴械'));
   assert.equal(front().drops.length,0)
 }
 function thumb(btn,type,id=919,dx=0){
    btn.fire({type,pointerType:'touch',pointerId:id,button:0,clientX:184+dx,clientY:450,
       target:btn,currentTarget:btn,preventDefault(){},stopPropagation(){}})
 }
 function tryCancel(node){
    assert(!node.hidden&&node.getAttribute('aria-disabled')!=='true');
    thumb(node,'pointerdown');thumb(node,'pointercancel');thumb(node,'pointerup');
    thumb(node,'pointerdown');thumb(node,'lostpointercapture');thumb(node,'pointerup');
    thumb(node,'pointerdown');thumb(node,'pointermove',919,44);thumb(node,'pointerup',919,0);
    thumb(node,'pointerdown');thumb(node,'pointerup',919,32)
 }
 function touchNear(node){
    thumb(node,'pointerdown');thumb(node,'pointerdown',946);
    thumb(node,'pointerup',946);
    assert(!state().kit.improved&&front().drops.length<=1);
    thumb(node,'pointerup',919,4);thumb(node,'lostpointercapture')
 }
 function take(){
   const id=approach();level(id);
   const atOffer=state().p.hp;
   if(!onAcquire&&!onGround||onAcquire&&process.env.NAMES&&process.env.NAMES!=='quiet'){
     const stance=by(id).knee,dir=state().yaw;
     if(process.env.BESIDE){
       const first=by(id);
       const guards=[];
       engine.scene.traverse(o=>{if(/^(英|法)军 · \d+$/.test(o.name))guards.push(o)});
       const guard=guards.find(m=>m.visible&&Math.hypot(m.position.x-first.x,m.position.z-first.z)<.51);
       const stock=guard?.getObjectByName('步枪');
       let rig;
       guard.traverse(o=>{if(o.skeleton?.bones.length>=17)rig=o.skeleton});
       assert(stock&&rig);
       const bones=rig.bones,rest=k=>cam.position.clone().setFromMatrixPosition(rig.boneInverses[k].clone().invert());
       const length=rest(8).distanceTo(rest(9))+rest(9).distanceTo(rest(10));
       let gap=10,low=10,palm=0,arm=0;
       for(let j=0;j*dt<1.86;j++){
          const target=by(id);
          for(let i=-1;i<=15;i++){
             const point=stock.localToWorld(cam.position.clone().set(0,0,i*.096));
             low=Math.min(low,point.y-target.y);
             for(const [x,w,z,r] of [[664.52,.58,1185.98,.41],[665.45,.34,1185.98,.38]]){
                gap=Math.min(gap,Math.hypot(Math.max(0,Math.abs(point.x-x)-w),Math.max(0,Math.abs(point.z-z)-r)))
             }
          }
          const wrist=bones[10].getWorldPosition(cam.position.clone());
          const shoulder=bones[8].getWorldPosition(cam.position.clone());
          const centre=stock.localToWorld(cam.position.clone().set(0,0,.315));
          palm=Math.max(palm,wrist.distanceTo(centre));
          arm=Math.max(arm,wrist.distanceTo(shoulder)/length);
          step()
       }
       console.log('贴箱',first.id,'木板间距',gap,'离地',low,'枪托到腕',palm,'肩腕 / 臂长',arm);
       assert(gap>.114&&low>.061&&palm<.19&&arm<=1.01);
     }else if(!process.env.READ_GRIP)play(1.86);
     else{
        let first=0,heard=0,answered=0,saw=0;
        const before=state().p.hp;
        play(1.86,q=>{
           const t=front(),w=t.waitCall;
           if(!w)return false;
           assert.equal(w.speaker,id);
           if(!first&&t.fileCall&&!t.fileCall.reply){
              assert.match(t.fileCall.say,/先别打/);first=q.elapsed
           }
           if(!heard&&w.looking.length)heard=q.elapsed;
           if(!saw&&w.waiting.length===2)saw=q.elapsed;
           if(!answered&&w.reply!=null&&t.fileCall?.reply){
              assert.equal(w.called,w.reply);
              assert(w.waiting.includes(w.reply));assert.match(t.fileCall.say,/退回来/);
              answered=q.elapsed
           }
           return false
        });
        assert(first&&heard>first&&saw>heard&&answered>saw,JSON.stringify({first,heard,saw,answered}));
        assert.equal(state().p.hp,before);
        assert.equal(team().filter(e=>e.checking).length,2);
        console.log(tag,'先别打，转头、看清、应声、体力',first,heard,saw,answered,before)
     }
     assert.equal(by(id).knee,stance,'等玩家读完决定时保持膝盖高度');
     assert.equal(state().yaw,dir,'不跟着士兵转动镜头');
     assert(state().mayDisarm&&!by(id).disarmed,'出现提示后容许停下来读字');
     if(pad)assert(find('stHand').children.some(b=>!b.hidden&&b.dataset.key==='KeyU'&&b.textContent==='缴械'))
   }
   const here=state().p,span=o=>Math.hypot(here.x-o.x,here.z-o.z);
   const beforePass=span(by(id));
   const testThumb=pad&&process.env.READ_GRIP,cloth=state().kit.cloth;
   if(testThumb){
      const node=find('stPrompt');
      assert.match(node.textContent,/这里缴械/);
      tryCancel(node);
      assert(state().mayDisarm&&!state().kit.disarmed&&!state().shotCount&&!state().wordFor);
      if(process.env.READ_GRIP==='cancel'){
         thumb(node,'pointerdown');press('Aim',false);play(.34);
         thumb(node,'pointerup');play(.14);assert(!state().mayDisarm&&!state().shotCount&&!state().kit.disarmed);
         console.log('失去目标，指尖没有放行他人，也没有开枪');return
      }
      touchNear(node)
   }else tap('KeyU');
   step();
   assert.equal(by(id).activity,'举手');assert(by(id).disarmed&&by(id).leaving);
   assert(!state().mayDisarm);
   assert.doesNotMatch(find('stPrompt').textContent,/左键开火|点「射击」/);
   assert.deepEqual(state().kit.disarmed,[id]);
   assert.equal(front().drops.length,1);assert.equal(front().drops[0].id,id);
   assert(!front().drops[0].landed&&!state().kit.improved);
   assert.equal(state().kills,0);assert.equal(state().kit.fallen.length,0);
   press('Aim',false);
   play(1.4,s=>front().drops[0].landed);assert(front().drops[0].landed);
   if(!onGround&&!onAcquire){
     const reach=beforePass-span(front().drops[0]);
     if(process.env.BESIDE)assert(id===0&&reach>1.4&&span(front().drops[0])<4.12,'离开左侧矮箱');
     assert(reach>=1&&reach<=3.31,'空地上向玩家推枪，留出走去接枪的距离');
     console.log(tag,'保持姿势，枪向前送了',reach.toFixed(2),'米');
     play(.82,()=>by(id).answered>0);
     assert(by(id).answered>0&&team().some(o=>o.replying&&!o.shot),'同伴看见手势，收住枪口');
   }
   const gun=front().drops[0];assert.equal(front().withinReach,null);
   const read=process.env.READ_GRIP;
   const audit=label=>console.log(label,state().elapsed.toFixed(3),state().p.hp,state().stock,
      team().map(o=>[o.id,o.activity,o.replying,Math.round(o.room*100)/100,o.received]),find('stPrompt').textContent);
   const hp=state().p.hp;
   if(read){
     assert.equal(hp,atOffer);audit('同伴看见');play(2.83);audit('慢走前');
     assert.equal(state().p.hp,hp);assert.equal(team().filter(e=>e.room>2.3).length,2);
     if(read==='aim'){
        const id=team().find(e=>e.room).id;press('Aim',true);
        for(let i=0;i<34&&by(id).replying;i++){face(by(id),true);step()}
        audit('翻脸');
        assert(!by(id).replying&&!team().some(e=>e.room>0));
        assert.equal(state().shotCount,0);assert.equal(front().drops.length,1);
        press('Aim',false);return
     }
   }
   for(let i=0;i<18;i++){
     const x=turn(gun.x,gun.z);
     if(Math.abs(x)<.04)break;
     face(gun);step()
   }
   move(true);
   for(let i=0;i<90&&front().withinReach!==id;i++){face(gun);step()}
   move(false);assert.equal(front().withinReach,id,'落枪可以走近');
   if(read){
      audit('走近了');play(read==='wrap'?.19:2.2);audit('读完提示');
      assert.equal(state().p.hp,hp);assert.equal(team().filter(e=>e.room>0).length,2)
   }
   if(onGround)return onGround({step,play,state,press,tap,find,look,pad,reset,walk,gun,face,by});
   if(!onAcquire){
     step();
     const message=find('stPrompt').textContent;
     if(pad)assert(find('stHand').children.some(b=>!b.hidden&&b.dataset.key==='Digit1'&&b.textContent==='拾枪'));
     else assert.match(message,/拾线膛枪/);
     console.log('接枪',tag,state().p.hp,message,team().filter(o=>o.replying).length,'人压枪')
   }
   if(testThumb){
      const twin=find('stPickNear'),node=twin.hidden?find('stPrompt'):twin;
      if(hp<70&&state().kit.cloth){
         assert(!twin.hidden&&state().canBind);
         assert.match(find('stPrompt').textContent,/包扎/);
         // The headless button tree only copies tag names and ids from
         // innerHTML. Check the static caption and operate that real node.
         assert.equal(node,twin);assert.equal(node.tagName,'BUTTON');
         const markup=require('node:fs').readFileSync(__dirname+'/../campaign/campaign_ui.js','utf8');
         assert.equal(markup.match(/<button id="stPickNear"[^>]*>([^<]+)/)?.[1],'拾枪')
      }
      tryCancel(node);
      assert(!state().kit.improved&&!state().bandage&&!state().shotCount);
      if(read==='wrap'||read==='turn'||read==='ask'){
         const waiting=read!=='wrap';
         if(waiting){
            // Reach the end of the watch without moving the guard.
            // He approaches a stationary player during the long press.
            move(true);play(.12);move(false);play(6,q=>q.cleared);
            assert(!state().near&&state().cleared&&front().withinReach===id)
         }
         const spare=state().kit.cloth;
         thumb(find('stPrompt'),'pointerdown');
         play(.29);assert(state().bandage>0);assert(!state().kit.improved);
         let greeted=false;
         play(3.34,q=>{
            if(waiting&&q.near&&q.bandage){
               assert(!q.ready&&!q.arrived);
               if(!greeted)console.log('侍卫走到身边，包扎',q.bandage.toFixed(2),'秒');
               greeted=true
            }
            return q.kit.cloth<spare
         });
         if(waiting)assert(greeted,'问路的侍卫确实到了身边');
         thumb(find('stPrompt'),'pointerup');
         assert.equal(state().kit.cloth,spare-1);assert.equal(state().p.hp,100);
         assert(!state().kit.improved&&!state().shotCount&&front().drops.length===1);
         console.log('身边有枪，包扎只消耗一块布，生命',hp,'→',state().p.hp,'枪仍在原地');
         if(waiting){
            play(7.38);
            const local=state();
            console.log('扎好后',local.id,local.ready,local.arrived,local.near,local.elapsed.toFixed(3),front().withinReach,find('stPrompt').textContent);
            assert(!local.arrived&&local.near&&local.id===0);
            assert.match(find('stPrompt').textContent,/问路/);
            if(read==='ask'){
               const ask=find('stHand').children.find(b=>!b.hidden&&b.dataset.key==='KeyU'&&b.textContent==='问路');
               assert(ask,'问路按钮');
               tap('KeyU');play(4,q=>q.id===1);
               assert.equal(state().id,1);
               assert(!state().kit.improved&&!state().shotCount&&state().kit.cloth===spare-1);
               console.log('选择问路，没有替玩家拿走枪');return
            }
         }
         step();const now=find('stPrompt');
         assert.match(now.textContent,/这里拾枪/);
         touchNear(now);step();
         assert.equal(front().drops.length,0);assert.equal(state().shotCount,0);
         assert.deepEqual([state().kit.cloth,state().kit.improved,state().ammo,state().stock],[spare-1,true,1,15]);
         console.log('包扎后接起同一把枪，未多花布，膛内一发，备弹',state().stock);
         if(waiting){
            play(4,q=>q.id===1);assert.equal(state().id,1);
            assert(state().kit.improved&&!state().shotCount&&state().p.hp===100);
            console.log('听完回话，去找马夫')
         }
         return
      }
      if(read==='exit'){
         thumb(node,'pointerdown');pad.steer(0,1);play(.76);pad.steer(0,0);
         assert.equal(front().withinReach,null);
         thumb(node,'pointerup');step();
         assert(!state().kit.improved&&!state().shotCount&&front().drops.length===1);
         console.log('临时退开，抬指不拾远处的枪');return
      }
      touchNear(node)
   }else if(well){
      assert.equal(state().p.hp,100);
      assert.match(find('stPrompt').textContent,/E 或 1 拾线膛枪/);
      press('KeyE',true);assert(state().kit.improved);press('KeyE',false);
      console.log('开场没受伤，按下 E 直接拾枪')
   }else tap('Digit1');
   play(.4);
   const q=state();
   assert.deepEqual([q.kit.improved,q.ammo,q.stock,q.kit.salvaged,q.kit.loadShort,q.kills,q.shotCount],[true,1,15,5,1,0,0]);
   assert.equal(front().drops.length,0);
   if(!pad)tap('Digit1');step();assert.equal(state().stock,15);
   console.log('缴械',tag,'守兵',id,'放枪、举手、离开，捡到线膛枪，备弹',q.stock,'未开枪，未击倒');
   if(read){
      play(.91);audit('拾枪后');
      assert.equal(state().kit.cloth,cloth);
      assert.equal(state().p.hp,hp);assert.equal(team().filter(e=>e.room>0&&e.received).length,2);
      play(4,()=>!team().some(e=>e.replying));audit('退路已过');
      assert(!team().some(e=>e.replying));assert.equal(state().shotCount,0);
      return
   }
   if(onAcquire)return onAcquire({step,play,state,press,tap,find,look,pad,reset,walk});
   if(pad)return;
   if(!state().crouch)tap('KeyC');
   if(!state().smoke)tap('KeyG');
   play(20,s=>s.cleared||s.mode!=='play');
   assert(state().cleared&&state().mode==='play');
   for(let i=0;i<440&&!state().index;i++){
     const s=state(),d=s.speaker||{x:s.route[0][0],z:s.route[0][1]};
     if(!s.ready&&!s.arrived)look(turn(d.x,d.z)/.00255,0);
     press('KeyW',!s.ready&&!s.arrived);
     press('KeyE',s.ready&&!s.arrived);step()
   }
   press('KeyW',false);press('KeyE',false);
   const inventory=s=>[s.index,s.kit.improved,s.ammo,s.stock,s.kit.salvaged,s.shotCount,s.kills,s.kit.disarmed,s.kit.fallen];
   const before=inventory(state());assert.equal(state().index,1);
   tap('Escape');story.actions.quit();story.actions.continue();story.actions.next();play(.22);
   assert.deepEqual(inventory(state()),before);
   assert.equal(front().drops.length,0);
   console.log('缴械',tag,'从下一个路标继续，火器、备弹和放行手记一致，地上没有重复的枪')
 }
 function leave(){
    const id=approach();level(id);
    play(.15);assert(!by(id).disarmed,'长按瞄准不能代替玩家做决定');
    press('Aim',false);play(.37);
    assert(!state().mayDisarm&&!by(id).hesitation);
    assert(!state().kit.disarmed);assert.equal(front().drops.length,0);
    console.log('缴械',tag,'收枪不改变双方物品')
 }
 function close(){
   const id=approach();move(true);
   let from,span=0,frames=0;
   for(let i=0;i<165;i++){
     const e=by(id);
     if(!from){
       if(e.dist<2.55){move(false);from=e}
       else face(e)
     }
     step();
     const next=by(id);
     if(next.activity==='找退路'||e.activity==='找退路'){
       const x=next.x-e.x,z=next.z-e.z,d=Math.hypot(x,z);
       if(d>.0001){
         assert((Math.sin(next.dir)*x+Math.cos(next.dir)*z)/d>.864,'退开时横移');
         assert(d<dt*2.6);span+=d;frames++
       }
       assert(!next.aiming&&!next.shot);
     }
     if(frames&&next.activity==='装填')break
   }
   assert(from&&frames>=6&&span>1.2&&by(id).dist>from.dist+.6,JSON.stringify({from:from?.dist,span,frames,end:by(id)?.dist}));
   assert(!state().kit.disarmed);assert.equal(front().drops.length,0);
   console.log('让路',tag,'守兵',id,'转身走开',span.toFixed(2),'米，移动',frames,'帧，没有横移、开枪或掉落')
 }
 function returnFire(){
   const id=approach();level(id);tap('KeyU');step();press('Aim',false);
   play(1.12,()=>team().some(o=>o.replying));
   assert(team().some(o=>o.replying));
   // A shot aimed into the sky breaks the pause even if it hits nobody.
   for(let i=0;i<5;i++){look(0,-128);step()}
   tap('Fire');step();play(.36);
   assert.equal(state().shotCount,1);assert.equal(state().kills,0);
   assert(!team().some(o=>o.replying)&&by(id).disarmed&&front().drops.length===1);
   console.log('停火',tag,'玩家鸣枪，旁观者重新戒备，放下的枪还在')
 }
 function beforePalm(change){
    const id=approach();play(.25);press('Aim',true);
    for(let i=0;i<48&&!state().earlyCall;i++){
       face(by(id),true);step()
    }
    const early=state(),watch=by(id);
    console.log(tag,change,'听见喝令前',early.elapsed.toFixed(2),watch.activity,watch.hesitation,watch.dist.toFixed(2),
       early.earlyCall,early.mayDisarm,find('stPrompt').textContent);
    assert(early.earlyCall&&!early.mayDisarm);
    if(pad)assert(find('stHand').children.some(b=>!b.hidden&&b.dataset.key==='KeyU'&&b.textContent==='缴械'));
    assert.match(find('stPrompt').textContent,/缴械/);
    assert.equal(early.shotCount,0);assert.equal(front().drops.length,0);
    tap('KeyU');assert.equal(state().wordFor,id);
    assert.equal(!!by(id).disarmed,false);assert.equal(front().drops.length,0);
    if(change==='hold'){
       play(.86,s=>s.kit.disarmed);
       const done=state();assert.deepEqual(done.kit.disarmed,[id]);
       assert.equal(front().drops.length,1);assert.equal(front().drops[0].id,id);
       assert.equal(done.wordFor,null);
       assert.equal(done.shotCount,0);assert.equal(done.kills,0);
       const gap=done.elapsed-early.elapsed;
       assert(gap>.068&&gap<=.764);
       console.log(tag,'提前开口',gap.toFixed(3),'秒，枪一把，没有开火');
       return
    }
    if(change==='release'){press('Aim',false);press('Aim',true)}
    if(change==='pause'){tap('Escape');assert.equal(state().mode,'pause');story.actions.resume()}
    if(change==='turn'){for(let i=0;i<4;i++){look(129,-78);step()}}
    if(change==='fire'){tap('Fire');step();press('Aim',false)}
    play(1.34);
    assert.equal(state().wordFor,null);
    assert(!state().kit.disarmed&&!by(id).disarmed);
    assert.equal(state().shotCount,change==='fire'?1:0);
    if(change!=='fire')assert.equal(front().drops.length,0);
    console.log(tag,'打断',change,'没有滞后缴械')
 }
 function watch(){
    let blocked=0,markers=0;
    for(const range of [1193,1196,1192,1191,1193,1192,1191,1192,1191,1192]){
       start();move(true);play(18,s=>s.p.z<range);move(false);
       let runT=0,id=null,last='',began=false;
       for(let i=0;i<18/dt;i++){
          const q=state();
          if(q.mode!=='play'||q.cleared)break;
          if(id==null){
             const e=team().find(o=>o.seen&&o.shelter?.state==='look');
             if(e)id=e.id
          }
          const a=id==null?null:by(id);
          if(a?.seen&&a?.shelter){
             face(a,true);
             if(a.shelter.state==='run'&&(runT+=dt)>.337&&!began){press('Aim',true);began=true}
          }
          const s=step(),e=id==null?null:by(id);
          if(!e)continue;
          const log=[e.activity,e.seen,s.target,s.earlyCall,s.mayDisarm,s.behindBoard].join(' ');
          if(log!==last){
              console.log(range,id,s.elapsed.toFixed(3),e.dist.toFixed(2),log,find('stTrack').textContent);
              last=log
          }
          if(s.behindBoard){
             assert(!s.mayDisarm&&!s.earlyCall&&!s.target&&!e.seen);
             assert.match(find('stTrack').textContent,/掩体/);
             markers++;
             if(!pad)tap('KeyU');
             play(.36);
             assert(!state().kit.disarmed);
             press('Aim',false);step();
             assert(!state().behindBoard);break
          }
          if(e.shelter?.state==='down'){
             blocked++;assert(!s.mayDisarm);break
          }
          if(!e.shelter||!e.hp)break
       }
       reset();
       if(markers>0)break
    }
    console.log('退路',tag,blocked,markers);assert(markers>0)
 }
 function answer(action){
   const id=approach();level(id);
   const initial=state(),start=initial.elapsed,word=()=>front().waitCall;
   const living=()=>team().filter(m=>m.hp&&m.id!==id);
   play(7,q=>word()?.reply!=null||!q.mayDisarm);
   assert.notEqual(word()?.reply,undefined);
   const when=state().elapsed,from=by(id).reload,stamp=word().until,n=word().waiting.length;
   assert(when>start+.69&&from>0&&n===2);
   assert.match(front().fileCall.say,/退回来/);
   const budget=process.env.LEVEL==='0'?6.4:4.65;
   let opening=false,last=false,finished=0;
   const expect=state=>{
      const q=word();
      if(state.hold>=state.holdFor&&!state.cleared)finished++;
      assert.equal(state.mode,'play');
      assert(state.mayDisarm&&q&&q.until===stamp&&q.waiting.length===n,
         JSON.stringify([state.elapsed-when,state.mayDisarm,q,stamp,n,by(id)?.reload]));
      assert.equal(state.p.hp,initial.p.hp);
      assert.equal(state.shotCount,0);
      assert.equal(state.yaw,initial.yaw);
      assert.equal(by(id).reload,from);
      assert(living().every(e=>e.checking&&!e.aiming));
      const prompt=find('stPrompt').textContent;
      opening||=prompt.includes('等你开口');last||=prompt.includes('趁现在');
      return state.elapsed-when>=budget-.355
   };
   assert(play(24,expect).elapsed>=when+budget-.37);
   console.log('等他',action,tag,id,(when-start).toFixed(3),(state().elapsed-when).toFixed(3),
      '装填还剩',from.toFixed(2),'秒，守军已过',finished,'帧',find('stPrompt').textContent);
   assert(opening&&last);
   if(action==='accept'){
      if(pad)touchNear(find('stPrompt'));else tap('KeyU');
      step();
      assert(by(id).disarmed);
      assert.equal(front().drops.length,1);assert.equal(front().drops[0].id,id);
      assert.equal(state().kills,0);assert.equal(state().shotCount,0);
      assert.equal(state().p.hp,initial.p.hp);
      press('Aim',false);play(1.2);
      assert(!word()&&!living().some(e=>e.checking))
   }else{
      if(action==='turn')press('Aim',false);
      else if(action==='fire')tap('Fire');
      else assert.equal(action,'expire');
      const done=play(3,q=>!word());
      assert(!word()&&!living().some(e=>e.checking));
      assert(!by(id).disarmed);
      assert.equal(done.shotCount,action==='fire'?1:0);
      if(action==='fire'){press('Aim',false);assert.equal(done.shotHits,1)}
      if(action==='expire'){
         assert(done.elapsed-when>=budget-.002&&done.elapsed-when<budget+.22);
         press('Aim',false)
      }
      if(action!=='fire'){
         play(1.34);assert(!word()&&by(id).reload<from-.1);
         if(finished)assert(state().cleared);
         assert(!state().kit.disarmed&&!state().shotHits)
      }
   }
   console.log(tag,action,'握住这一发，是否开枪、放行、离开由输入决定',state().shotCount,state().kills)
 }
 if(process.env.ANSWER_TIME){
   // These scenarios use the actual buttons. The campaign pilot's
   // difficulty flag alone does not change the opening menu.
   if(process.env.LEVEL==='0'){
      const controls=api.document.createElement('div');story.actions.options(controls);
      const rule=n=>n.dataset.rule==='difficulty'?n:n.children.map(rule).find(Boolean);
      const key=rule(controls);
      assert(key);key.click();key.click();
      assert.equal(JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo.options')).difficulty,0)
   }
   for(const action of process.env.ANSWER_TIME.split(',')){answer(action);reset()}
   return
 }
 if(process.env.BREAK_LINE)return require('./breakline.cjs')({
   scene:engine.scene,cam,approach,team,face,state,front,tag,play,press,tap,step,by,dt
 });
 if(process.env.READ_GRIP||process.env.BESIDE)return take();
 if(process.env.HIDE_LANE)return watch();
 if(process.env.PICK_AT_GATE){
   onGround=({gun})=>{
      const when=process.env.PICK_AT_GATE;
      const buttons=()=>find('stHand').children.filter(b=>!b.hidden).map(b=>b.dataset.key+':'+b.textContent);
      const report=(step,s)=>console.log(step,tag,when,JSON.stringify([s.id,s.p.x,s.p.z,s.p.hp,s.ready,s.arrived,
        s.interact,s.gunBusy,s.shotCount,s.stock,s.ammo,!!s.kit.improved,front().withinReach,front().drops.length,find('stPrompt').textContent,pad&&buttons()]));
      if(when==='last')tap('KeyV');
      let s=play(25,q=>q.interact>0||q.arrived||q.id||q.mode!=='play');
      report('刚听见',s);
      assert(s.id===0&&s.interact>0&&!s.gunBusy&&front().drops.length===1);
      if(when==='last'){
        s=play(2,q=>q.arrived);
        for(let i=1;i*dt<.68-1e-5;i++)s=step();
        report('收尾',s);assert(s.arrived&&s.id===0&&!s.gunBusy)
      }
      assert(!s.kit.improved);const cloth=s.kit.cloth;
      if(pad)assert(buttons().includes('Digit1:拾枪'));
      else assert.match(find('stPrompt').textContent,/1 拾线膛枪/);
      tap('Digit1');s=step();report('接枪',s);
      assert(s.kit.improved&&front().drops.length===0);
      assert.deepEqual([s.stock,s.ammo,s.kit.salvaged,s.shotCount,s.kills,s.kit.cloth],[15,1,5,0,0,cloth]);
      s=play(7,q=>q.id===1);assert.equal(s.id,1);
      tap('Digit1');s=play(.45);assert.deepEqual([s.stock,s.ammo,s.kit.salvaged,s.shotCount],[15,1,5,0]);
      console.log('PASS',tag,when,'听话和说完的当下都能取枪，没走火，没有多领一份弹药')
   };
   return take()
 }
 if(process.env.ROAD_SHOT){
   // Get a real surrender and a loaded rifle. The gate greets the
   // player after the other two coats move off. The first press must
   // break the shot even if a whole click falls between frames.
   onAcquire=()=>{
     const which=process.env.ROAD_SHOT;
     if(!['early','sight','read'].includes(which))tap('KeyV');
     const describe=q=>JSON.stringify([q.id,q.p.x,q.p.z,q.mode,q.p.hp,
       q.ready,q.arrived,q.interact,q.gunBusy,q.shotCount,q.weapon,q.ammo,find('stPrompt').textContent]);
     // Stand by the dropped rifle. Running back to the stone instead
     // starts a different conversation which waits for a deliberate tap.
     let q=play(22,s=>s.interact>0||s.arrived||s.id||s.mode!=='play');
     if(!q.interact)console.log('访客',q.speaker,q.near,q.cleared,q.id,q.p);
     console.log(tag,which,'答话中',describe(q));
     assert(q.id===0&&q.interact>0&&!q.gunBusy,describe(q));
     if(which!=='early'){
       q=play(2,s=>s.arrived);
       console.log('回话',describe(q));assert(q.arrived&&!q.gunBusy);
       if(['sight','shoulder','read','pause'].includes(which)){
          const start=q;
          // Leave the player's hands at rest long enough to read the
          // first words. Unwanted framing had already moved the muzzle.
          const delay=which==='read'?.25:which==='pause'?.32:0;
          let i=1;
          for(;i*dt<=delay+.0001;i++){
             q=step();
             assert(Math.abs(q.yaw-start.yaw)<.001&&Math.abs(q.pitch-start.pitch)<.001,
                '回话时没动视角，镜头先转了')
          }
          press('Aim',true);
          for(;i*dt<.68-1e-5;i++)q=step();
          const drift=Math.hypot(q.pitch-start.pitch,Math.atan2(Math.sin(q.yaw-start.yaw),Math.cos(q.yaw-start.yaw)));
          console.log(tag,which,'举枪',start.yaw,start.pitch,'出枪前',q.yaw,q.pitch,'视角偏转',drift*180/Math.PI,'度',q.ads);
          assert(q.ads>.92&&drift<.001,'自动交谈不能把枪口从目标身上转开')
       }else if(which==='last')for(let i=1;i*dt<.68-1e-5;i++)q=step();
       assert(q.id===0&&q.arrived,describe(q))
     }
     assert(!q.shotCount&&q.ammo===1,describe(q));tap('Fire');q=step();
     console.log('开火',describe(q));
     assert.deepEqual([q.id,q.shotCount,q.ammo,q.stock],[0,1,0,15],describe(q));
     press('Aim',false);const after=play(8,s=>s.id===1);assert.equal(after.id,1,describe(after));
     assert.equal(after.shotCount,1);assert(!after.ammo&&after.stock===15);
     play(.56);assert.equal(state().shotCount,1);
     console.log('PASS',tag,which,'答话时能开枪，过路标不重复开火，没扣备弹')
   };
   return take()
 }
 if(onAcquire||onGround)return take();
 require('./palms.cjs')(engine);
 take();reset();
 if(well)return;
 leave();reset();close();reset();returnFire();reset();
 for(const change of ['hold','release','pause','turn','fire']){beforePalm(change);reset()}
};
