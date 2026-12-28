'use strict';
// Walk to the first courtyard with real key, mouse and touch listeners.
// The simulation is never told which man to hit or where to put the rider.
const assert=require('node:assert/strict');
module.exports=function fight({story,cam,inputDevice:keys,scene,renderer},{document,innerWidth,innerHeight}){
 const state=()=>story.status(),front=()=>story.encounter();
 const find=id=>document.getElementById(id),by=id=>find('st'+id);
 const touch=!!process.env.TOUCH;
 const pad=touch&&require('./handset.cjs')(find,innerWidth,innerHeight,story);
 const opening=touch&&require('./tap.cjs')(find,innerWidth,innerHeight,story);
 const {press,look}=pad||keys;
 const tap=code=>{
   if(pad&&code==='Digit2'){by('Switch').click();return}
   press(code,true);press(code,false)
 };
 let active=false,previous,steps=0,returning=0,changes=0,planted=0,noticed=0,returnedFire=0;
 let bearings=0;
 let warningFrames=0,points=0,received=0,turningBack=0;
 const step=()=>{
   story.advance(.04);
   const s=state();if(pad)pad.context(s);if(!active)return s;
   const now=front().soldiers;
   for(const o of now){
     const a=previous?.find(p=>p.id===o.id);
     if(!o.hp||!o.visible||!a?.visible||a.leaving!==o.leaving)continue;
     const dx=o.x-a.x,dz=o.z-a.z,d=Math.hypot(dx,dz);
     if(o.shot===1&&a.shot!==1)returnedFire++;
     if(o.signal){
       assert(!o.aiming&&!o.shot&&o.activity==='打手势','pointing while firing');
       points++
     }
     if(o.activity==='回望')turningBack++;
     if(o.responding&&!a.responding){
       const officer=now.find(other=>other.signal);
       assert(officer&&points&&turningBack,'a hand signal arrived without a sender');
       const angle=Math.atan2(officer.x-o.x,officer.z-o.z)-o.dir;
       assert(Math.cos(angle)>.22,'signal received with back turned');received++
     }
     if(o.aiming||o.shot===1){
       assert(d<.0001,'firing on the move');planted++
     }
     if(o.notice>.15)noticed++;
     if(d<.0001)continue;
     assert(d<.156,'instant change of position '+d);
     assert((Math.sin(o.dir)*dx+Math.cos(o.dir)*dz)/d>.864,'walking sideways');
     if(o.activity==='退回掩体')returning++;
     if(o.activity==='出掩体')changes++;
     steps++
   }
   const threat=now.filter(o=>o.aiming&&o.seen&&o.hp).sort((a,b)=>Number(a.checkLane!=null)-Number(b.checkLane!=null)||a.aiming-b.aiming)[0];
   const alert=find('crossFire');
   if(threat&&!alert.hidden&&!alert.dataset.close&&s.index===0){
     const value=Number(alert.lastChild.style.transform.slice(7,-1));
     assert(Math.abs(value-threat.aiming/1.53)<1e-6,'warning clock '+value+' vs '+threat.aiming);
     assert.equal(!!alert.dataset.wait,threat.checkLane!=null,'indicate the passing man while he blocks the gun');
     assert.equal(!!alert.dataset.late,threat.checkLane==null&&threat.aiming<=.6,'critical warning follows the real trigger');
     if(alert.dataset.pin){
       assert(!alert.dataset.edge&&threat.checkLane==null,'只标出正举枪、看得见的守兵');
       const x=cam.position.clone().set(threat.x,threat.chest,threat.z).project(cam);
       assert(x.z>0&&x.z<1&&Math.abs(x.x)<=1&&Math.abs(x.y)<1);
       const label=parseFloat(alert.style.left)/100*innerWidth;
       const offset=parseFloat(alert.style.getPropertyValue('--barrel'));
       const gap=Math.abs(label+offset-(1+x.x)*.5*innerWidth);
       assert(gap<innerWidth*.00051+.06,'来枪预警与枪手错位 '+gap);
       bearings++
     }
     warningFrames++
   }
   previous=now;return s
 };
 const run=(seconds,until=()=>false)=>{
   for(let i=0;i<seconds/.04-1e-7&&!until();i++)step();
   return state()
 };
 function start(){
   if(pad)pad.stats();else keys.release();active=false;previous=null;
   story.actions.start();story.actions.next();run(20,()=>state().mode==='play');
   if(pad){
     for(let i=0;i<185&&state().moment;i++){
       const m=state().moment;opening.perform(m,m.phase==='reach'?['KeyE']:[]);step()
     }
     opening.perform(null,[])
   }else{press('KeyE',true);run(7,()=>!state().moment);press('KeyE',false)}
   run(.2);
   const s=state();
   assert.equal(s.index,0);assert(!s.moment);
   assert.deepEqual([s.stock,s.kit.loadLong,s.kit.loadShort,s.kit.improved],[10,1,1,false]);
   assert.equal(front().drops.length,0);
   active=true
 }
 function mark(wrist,packet){
   // Inspect the scene actually offered to the renderer. This also
   // catches an interruption replaying the previous gun's paper.
   const draw=renderer.render,seen=[];
   renderer.render=function(model,...args){
     const eye=args[0];eye.updateMatrixWorld(true);model.updateMatrixWorld(true);
     model.traverseVisible(o=>{
       if(!o.name?.includes('两股红绳'))return;
       seen.push(o.name);
       const p=o.localToWorld(eye.position.clone().set(...(packet?[-.011,.009,-.017]:[0,.07,-.302]))).project(eye);
       console.log('看见',o.name,state().loadProgress.toFixed(3),p.x.toFixed(3),p.y.toFixed(3));
       assert(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1)
     });
     return draw.call(this,model,...args)
   };
   try{story.after()}finally{renderer.render=draw}
   assert.equal(seen.length,Number(wrist)+Number(packet));
   assert.equal(seen.includes('袖口 · 两股红绳'),wrist);
   assert.equal(seen.includes('快装 · 两股红绳'),packet)
 }
 const arrive=()=>{
   press('KeyW',true);run(1.7);tap('KeyC');run(6,()=>state().dist<42);tap('KeyC');
   run(9,()=>state().dist<28);press('KeyW',false);
   assert(state().dist<28&&state().p.hp>0)
 };
 function shoot(short=false){
   const o=front().soldiers.find(x=>x.hp&&x.visible&&x.seen);
   assert(o,'no enemy in sight');
   // The closest guard can be behind the player after crossing
   // the screens. Turn at walking speed before looking down the sights.
   for(let i=0;i<18;i++){
     const e=front().soldiers.find(x=>x.id===o.id),s=state();
     const a=Math.atan2(e.x-s.p.x,s.p.z-e.z)-s.yaw;
     const angle=Math.atan2(Math.sin(a),Math.cos(a));
     if(Math.abs(angle)<.48)break;
     look(Math.max(-130,Math.min(130,angle/.00255)),0);step()
   }
   const before=state();
   assert.equal(before.ammo,1);
   press('Aim',true);
   for(let i=0;i<18;i++){
     const e=front().soldiers.find(x=>x.id===o.id);
     const pt=cam.position.clone().set(e.x,e.y+(e.reload?.98:1.19),e.z);
     const screen=pt.project(cam),k=Math.tan(cam.fov*Math.PI/360);
     const dx=Math.atan(screen.x*k*cam.aspect),dy=Math.atan(.1*k)-Math.atan(screen.y*k);
     const q=1-state().ads*(short?.49:.63);
     look(dx/(q*.00255),dy/(q*.00226));step();
     if(state().target&&state().ads>.95&&i>=10)break
   }
   assert(state().target);
   assert.match(by('Track').textContent,/英军|法军/);
   tap('Fire');const fired=step();press('Aim',false);
   assert.equal(fired.shotCount,before.shotCount+1);
   assert.equal(fired.shotHits,before.shotHits+1);
   assert.equal(fired.kills,before.kills+1);
   assert.equal(fired.ammo,0);
   assert.equal(front().drops.length,before.kills+1-(before.kit.improved?1:0));
   return fired
 }
 function cross(d,until){
   press('KeyW',true);
   for(let i=0;i<400&&state().mode==='play'&&!until();i++){
     const s=state(),angle=Math.atan2(d.x-s.p.x,s.p.z-d.z)-s.yaw;
     if(s.navBlock>.6){
       const hint=by('Prompt').textContent;
       console.log('受阻',s.p.x,s.p.z,s.yaw,hint);
       if(/跳跃/.test(hint)&&!s.elevated){tap('Space');step();continue}
       if(/向右|向左/.test(hint)){
         const side=hint.includes('右')?1:-1,key=side>0?'KeyD':'KeyA';
         if(pad)pad.steer(side,0);else{press('KeyW',false);press(key,true)}
         run(.51);
         if(pad)pad.steer(0,-1);else{press(key,false);press('KeyW',true)}
         continue
       }
     }
     look(Math.atan2(Math.sin(angle),Math.cos(angle))/.00255,0);step()
   }
   press('KeyW',false);assert.equal(state().mode,'play');
   assert(until(),'could not reach the dropped weapon')
 }
 start();arrive();
 if(process.env.OPEN_PACK)mark(true,false);
 shoot();run(.85);
 assert(!front().drops[0].landed||front().withinReach===null);
 if(!pad)tap('Digit1');else assert(!by('Hand').children.some(b=>!b.hidden&&b.dataset.key==='Digit1'));
 run(.2);assert(!state().kit.improved);
 tap('Digit2');run(.52);
 // Men can withdraw on the signal when their leader falls. Watch the
 // real line of fire, including their response, before trying to aim.
 const startLook=state().elapsed,seen=()=>front().soldiers.some(e=>e.hp&&e.visible&&e.seen);
 const activity=()=>front().soldiers.filter(e=>e.hp&&e.visible).map(e=>e.id+e.activity+(e.seen?'+':'-')).join(' ');
 const firstLook=activity();
 run(3.25,seen);
 console.log('补射视野',firstLook,'到',activity(),(state().elapsed-startLook).toFixed(3),'秒');
 assert(seen(),'second volley stayed out of sight');
 shoot(true);run(.9);
 if(process.env.OPEN_PACK){
   assert.equal(by('LoadVerb').textContent,'快装');
   tap(pad?'SwapGun':'Digit1');run(.39);assert.equal(state().weapon,'rifle');
   tap('KeyR');run(.28);
   for(let j=0;j<4;j++){mark(false,true);step()}
   run(.4);const q=state();
   mark(false,false);
   assert(q.reload>0&&q.reload<1.76&&q.stock===10);
   tap('KeyR');run(.3);assert.equal(state().reload,0);
   assert.match(by('Track').textContent,/续装/);mark(false,false);
   console.log('鸟枪倒过药',q.weapon,q.stock,q.reload,q.loadStep)
 }
 const first=front().drops[0];
 assert(first.landed);assert.equal(front().withinReach,null);
 const gun=scene.getObjectByName('遗落的线膛枪');
 assert(gun.visible&&gun.getObjectByName('皮盒与纸包弹').visible);
 cross(first,()=>front().withinReach===first.id);
 assert.match(by('Prompt').textContent,/拾.*枪/);
 if(process.env.TOUCH){
   const action=by('Hand').children.find(x=>x.dataset.key==='Digit1'&&!x.hidden);
   assert(action&&action.textContent==='拾枪');
   for(const type of ['pointerdown','pointerup']){
     action.fire({type,pointerId:34,pointerType:'touch',button:0,clientX:50,clientY:80,currentTarget:action,target:action,stopPropagation(){},preventDefault(){}})
   }
 }else tap('Digit1');
 run(.45);
 const taken=state();
 assert.deepEqual([taken.kit.improved,taken.ammo,taken.stock,taken.kit.salvaged],[true,1,14,5]);
 assert(!gun.visible);assert(!front().drops.some(d=>d.id===first.id));
 if(!pad)tap('Digit1');run(.55);assert.equal(state().kit.salvaged,5);
 shoot();run(.92);
 if(process.env.OPEN_PACK){
    assert.equal(by('LoadVerb').textContent,'装填');
    assert(!state().reload&&state().stock===14);mark(false,false);
    console.log('PASS',pad?'触屏':'键鼠','缴枪后没有继承鸟枪的快装和余药');
    return
 }
 const other=front().drops[0];
 cross(other,()=>!front().drops.some(o=>o.id===other.id));
 const found=state();
 assert.deepEqual([found.ammo,found.stock,found.kit.salvaged],[1,17,9]);
 assert.equal(found.kit.shots+found.kit.loadLong+found.kit.loadShort+found.stock,12+9);
 assert(changes&&planted&&steps>35);
 console.log('宫门实战 · 鸟枪、短铳、缴来的线膛枪各命中一次，换枪后备弹',taken.stock,'，经过第二只弹包后膛内',found.ammo,'备弹',found.stock,'，体力',found.p.hp);
 console.log('卫兵移动',steps,'帧，出掩体',changes,'帧，举枪或开火时站稳',planted,'帧，未见横移');
 // Keep the captured gun when the player continues from a checkpoint.
 if(!pad){
   if(!state().crouch)tap('KeyC');
   if(!state().smoke)tap('KeyG');
   run(20,()=>state().cleared||state().mode!=='play');
   assert(state().cleared&&state().mode==='play');
   for(let i=0;i<360&&!state().index;i++){
     const s=state(),dest=s.speaker||{x:s.route[0][0],z:s.route[0][1]};
     if(!s.ready&&!s.arrived){
       const dir=Math.atan2(dest.x-s.p.x,s.p.z-dest.z)-s.yaw;
       look(Math.atan2(Math.sin(dir),Math.cos(dir))/.00255,0)
     }
     press('KeyW',!s.ready&&!s.arrived);
     press('KeyE',s.ready&&!s.arrived);step()
   }
   press('KeyW',false);press('KeyE',false);
   const later=state();
   assert.equal(later.index,1,JSON.stringify([later.mode,later.dist,later.p,later.speaker]));
   const inventory=s=>[s.index,s.kit.improved,s.ammo,s.stock,s.kit.salvaged,s.kit.shots,s.kills];
   assert(later.kit.improved&&later.kit.salvaged>=9);
   tap('Escape');story.actions.quit();active=false;
   story.actions.continue();story.actions.next();run(.16);
   assert.deepEqual(inventory(state()),inventory(later));
   assert.equal(front().drops.length,0);
   console.log('缴枪后交接侍卫，再读东朝房路标，线膛枪、枪膛、备弹与击倒记录均保留')
 }
 tap('Escape');story.actions.quit();start();arrive();
 // Count fire and cover on the new run only. Outgoing volleys are
 // staggered in the first courtyard. A miss is still a real discharge.
 returning=0;returnedFire=0;
 const before=state().p.hp;
 run(55,()=>returnedFire>=2&&state().p.hp<before&&returning>10);
 assert(returnedFire>=2,'sentries did not return fire');
 assert(returning>8,'sentry never took cover');
 assert.equal(front().drops.length,0);
 assert(!state().kit.improved);
 assert(state().p.hp<before&&state().p.hp>0,JSON.stringify({before,hp:state().p.hp,returnedFire,returning,dist:state().dist,cleared:state().cleared}));
 if(pad){
    const stats=pad.stats();assert.equal(stats.down,stats.up);assert.deepEqual(stats.unavailable,{});
    console.log('触屏实战 · 手势',stats.down,'次，瞄准',stats.eyes,'次')
 }
 console.log('重新开局恢复配给，敌军开火',returnedFire,'次，退回木障',returning,'帧，未凭空掉落物品');
 assert(warningFrames>18,'missing warning');
 console.log('来枪预警与举枪人同向',bearings,'帧');
 assert(points>8&&turningBack>10&&received>=1,'missing handoff '+[points,turningBack,received]);
 console.log('手势',points,'帧，听哨回望',turningBack,'帧，实际看见',received,'人次');
 // The player still turns and fires. No target snap, time dilation from
 // pointing at an empty wall, or continuing to run after lowering the gun.
 active=false;tap('Escape');story.actions.quit();start();arrive();run(.36);
 press('Aim',true);run(.4);
 if(!pad){assert.equal(state().focusRate,1);press('KeyF',true)}
 const r=state();
 run(.6);
 const focus=state();
 assert(Math.abs(focus.focusRate-.46)<.002,'no slowdown '+JSON.stringify([focus.focusRate,focus.ads,focus.p]));
 assert(focus.focusLeft<.84&&focus.focusLeft>.46);
 assert.match(by('Track').textContent,/凝神/);
 assert(focus.elapsed-r.elapsed<.39&&focus.elapsed-r.elapsed>.24);
 assert.equal(r.yaw,focus.yaw);assert(!focus.locked);
 press('Aim',false);
 if(!pad)press('KeyF',false);
 const clear=step();
 assert.equal(clear.focusRate,1);assert(clear.focusLeft>=focus.focusLeft);
 run(1.8);
 assert.equal(state().focusLeft,1);
 assert.doesNotMatch(by('Track').textContent,/凝神/);
 console.log('预警计时',warningFrames,'帧，',pad?'触控停步自动':'键鼠按 F','凝神 0.6 秒，战场经过',(focus.elapsed-r.elapsed).toFixed(2),'秒，放下枪恢复')
 // Aiming while walking diagonally into the high gate leaves a loaded
 // gun. The view and the movement prompt both explain the obstruction.
 active=false;tap('Escape');story.actions.quit();start();
 press('KeyW',true);run(5,()=>state().dist<49);tap('KeyC');run(6,()=>state().dist<41);tap('KeyC');
 look(.459/.00255,-.32/.00226);step();press('Aim',true);
 run(42,()=>state().navBlock>.8||state().mode!=='play');
 const stuck=state(),hint=by('Prompt').textContent;
 assert(stuck.navBlock>.6&&stuck.ads>.8,'collision fixture missed gate '+JSON.stringify([stuck.p,stuck.yaw,stuck.pitch,stuck.mode,stuck.navBlock,hint]));
 assert.match(by('Track').textContent,/枪口被挡/);
 assert.doesNotMatch(hint,/跳跃/);
 assert.match(hint,/转身|挪/);
 assert.equal(stuck.focusRate,1);
 assert.deepEqual([stuck.stock,stuck.ammo,stuck.shotCount],[10,1,0]);
 press('KeyW',false);press('Aim',false);run(.45);
 if(pad){
   assert.doesNotMatch(hint,/[ASDT]/);
   look(Math.PI/.00255,0);step();press('KeyW',true)
 }else press('KeyS',true);
 run(.95);press(pad?'KeyW':'KeyS',false);
 const out=state();
 assert(Math.hypot(stuck.p.x-out.p.x,stuck.p.z-out.p.z)>.95);
 assert.equal(out.navBlock,0);assert.doesNotMatch(by('Track').textContent,/枪口被挡/);
 console.log('撞墙',hint,'，退回后可走，子弹未消耗');

}
