'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 if(process.env.PAPER_BIRD)return require('./lineboat.cjs')(engine,api);
 if(process.env.MIDDLE_ARCH)return require('./arch.cjs')(engine,api);
 const {story,nav}=engine, {pad,start,play,look,dt,state,press,tap,find,step,reset}=require('./roam.cjs').pilot(engine,api);
 const scene=()=>story.encounter(),motion=on=>{if(pad)pad.steer(0,on?-1:0);else{press('KeyW',on);press('ShiftLeft',on)}};
 const fmt=x=>+x.toFixed(3),label=()=>find('stPrompt').textContent;
 const cap=x=>Math.min(98,Math.max(-98,x)),norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const turn=(x,z)=>{
   const p=state().p,a=norm(Math.atan2(x-p.x,p.z-z)-state().yaw);
   if(Math.abs(a)>.001)look(cap(a/.00255),0);
   return Math.abs(a)
 };
 function walk(x,z,r=.53){
   let q=state();
   for(let i=0;i<360&&q.mode==='play'&&Math.hypot(x-q.p.x,z-q.p.z)>r;i++){
      motion(turn(x,z)<.24);q=step()
   }
   motion(false);return play(.23)
 }
 const inspect=()=>scene().soldiers.map(e=>[e.id,e.activity,e.inquiry?.kind,e.inquiry?.role,e.inquiry?.phase,fmt(e.x),fmt(e.z)]);
 for(const run of (process.env.PANELS||'3,0quiet,2,1quiet,3inside,0inside,3hide,3quiethide,3quietsave,3quietclose,0quietclosehush,3quietinsidecloselisten,0quietringlisten,3quietarms,0arms').split(',')){
   const back=run.includes('inside'),quiet=run.includes('quiet'),id=Number(run[0]);
   start();const leaf=nav.mainLeaves[id],x=leaf.x,dir=back?1:-1;
   if(run.includes('arms')&&state().fps){tap('KeyV');play(.43)}
   const line=()=>nav.line(x,1214,x,1210,.37);
   assert(!line());assert(nav.line(669,1214,669,1210,.36));
   assert(nav.mainLeaves.every(q=>q.angle===0));
   const go=(tx,tz)=>{
     const q=walk(tx,tz);console.log('经过',run,[fmt(tx),tz],fmt(q.p.x),fmt(q.p.z),q.p.hp,q.mode,label())
   };
   go(669+leaf.bay*3.74,1222);
   if(back){go(669,1218.8);go(669,1204.7);go(x,1205.2)}
   go(x,1212-dir*1.36);
   for(let i=0;i<12;i++){turn(x,1212);step()}
   if(quiet){tap('KeyC');play(.31)}
   console.log('面对',run,fmt(state().p.x),fmt(state().p.z),fmt(state().yaw),state().crouch,label(),inspect());
   assert.match(label(),quiet?/轻推朱门/:/推开朱门/);
     function followRing(){
       let who,seen=0,aimed=0,still=0,visited=0,ret=0,near=100,last='',start=state().elapsed,delay=-4;
       let atSill=0,prev,side=0,follow=0,skip=0,reply=0,hit=0,least=100,greatest=0;
       const orig=waitingAt;
       for(let i=0;i*dt<36;i++){
         const q=step(),age=q.elapsed-start;
         const all=scene().soldiers,probe=all.filter(e=>e.inquiry?.role==='probe');
         assert(probe.length<=1);
         const e=probe[0];
         if(!e){if(who!=null)break;continue}
         if(who==null)who=e.id;
         assert.equal(who,e.id);
         const mark=e.inquiry;
         assert.equal(mark.kind,'portal');assert.equal(mark.door,id);
         assert(mark.phase==='inspect'||!mark.atSill);
         const d=Math.hypot(e.x-leaf.center,e.z-leaf.origin);
         near=Math.min(near,d);
         seen+=+e.seen;aimed+=+(e.aiming>0);
         if(mark.phase==='inspect'){
           visited+=dt;if(mark.atSill)atSill+=dt;
           if(!e.speed)still+=dt
         }
         if(mark.phase==='return')ret+=dt;
         if(mark.answering!=null){
           reply+=dt;
           if(mark.reach!=null){
             least=Math.min(least,mark.reach);greatest=Math.max(greatest,mark.reach)
           }
           if(process.env.DETAIL_KNOCK)console.log('叩回',run,fmt(age),fmt(mark.answering),mark.answered,fmt(mark.reach??-1),fmt(e.x),fmt(e.z),fmt(e.dir));
         }
         if(mark.answered&&!prev?.inquiry?.answered)hit++;
         const phase=e.activity+'/'+mark.phase;
         if(phase!==last||age-delay>2){
           console.log('巡门',fmt(age),phase,e.id,fmt(e.x),fmt(e.z),fmt(d),fmt(e.dir),fmt(e.speed),fmt(e.y),
            e.seen,mark.atSill,all.map(m=>m.activity).join('/'),label());
           delay=age;last=phase
         }
         if(prev&&mark.phase==='approach'&&e.speed>.37){
           const a=e.x-prev.x,b=e.z-prev.z,n=Math.hypot(a,b);
           const dot=(a*Math.sin(e.dir)+b*Math.cos(e.dir))/Math.max(.00001,n);
           if(n>.01&&dot<.4)side+=dt;
           if(n>.01&&dot>.74)follow+=dt;
           if(n>dt*3.68+.02)skip++
         }
         prev=e;
       }
       const sentry=scene().soldiers.find(e=>e.id===who);
       const post=orig.find(a=>a[0]===who);
       const dist=post?Math.hypot(sentry.x-post[1],sentry.z-post[2]):100;
       console.log('归来',run,who,...[near,seen,aimed,visited,still,side,follow,skip,ret,dist,atSill].map(fmt),inspect(),state().p.hp);
       console.log('门背',run,fmt(reply),hit,fmt(least),fmt(greatest));
       if(run.includes('ring')){
         assert.equal(hit,1);
         assert(reply>.86&&least<.024&&greatest<.05);
       }else assert(!hit&&!reply);
       assert(who!=null&&visited>2.31&&still>2.24&&atSill>2.24);
       assert(near<1.79&&seen===0&&aimed===0&&side<.24&&follow>6.1&&skip===0);
       assert(ret>7&&dist<3.2&&sentry&&!sentry.inquiry);
       assert.equal(state().p.hp,100)
     }

   const waitingAt=scene().soldiers.map(e=>[e.id,e.x,e.z]);
   const before=state();
   if(run.includes('arms')){
     assert(!before.fps);
     const man=engine.scene.getObjectByName('顺子 · 步行');
     engine.palace.update(engine.cam);step();
     const root=engine.palace.active.find(m=>m.row[5]==='大宫门').visual;
     const hand=man.userData.storyGrip;
     let loop,fist;
     root.traverse(o=>{
        if(o.userData.ringSide===-dir&&o.parent?.parent?.userData.leafId===id)loop=o
     });
     assert(loop&&man&&hand);
     man.userData.storyGrip=(s,h,tools,k)=>{hand(s,h,tools,k);if(s>0)fist=h};
     const measure=(op,t)=>{
       const ring=loop.localToWorld(engine.cam.position.clone().set(0,-.199,dir*.012));
       const q=state(),actor=Math.PI-man.rotation.y;
       const yaw=Math.atan2(ring.x-q.p.x,q.p.z-ring.z);
       const out=o=>o?[o.x,o.y,o.z].map(fmt):null;
       const wrist=fist?.getWorldPosition(engine.cam.position.clone());
       const tip=fist?.localToWorld(engine.cam.position.clone().set(0,-.103,0));
       const gap=tip?ring.distanceTo(tip):100;
       if(process.env.GRIP_LOG)console.log('触环',op,run,fmt(t),fmt(norm(actor-yaw)),fmt(norm(q.yaw-before.yaw)),fmt(man.rotation.x),fmt(gap),out(ring),out(wrist),out(tip));
       return gap
     };
     const cast=(op,code,span)=>{
       const focus=state();
       tap(code);let near=20;
       for(let i=0;i*dt<span;i++){
          const q=step();if(i>19&&!(i%2))continue;
          near=Math.min(near,measure(op,(i+1)*dt))
       }
       const last=state();
       console.log('指尖',op,run,fmt(near));
       assert(near<.026,op+' '+near);
       assert(Math.abs(norm(focus.yaw-last.yaw))<.003);
       assert(Math.hypot(last.p.x-focus.p.x,last.p.z-focus.p.z)<.035);
       assert.equal(last.shotCount,0);assert.equal(last.stock,focus.stock)
     };
     try{
       measure('站定',0);cast('敲','KeyY',1.24);
       assert(!leaf.angle);assert(!line());
       cast('推',pad?'KeyE':'KeyU',2.06);
       assert(leaf.angle*dir*leaf.side>1.43);assert(line());
       walk(x,leaf.origin+dir*2.21,.24);
       for(let i=0;i*dt<1.21;i++){turn(leaf.hinge,leaf.origin+dir*1.35);step()}
       measure('回头',0);
       assert(Math.abs(norm(Math.PI-man.rotation.y-state().yaw))<.58);
       assert.match(label(),quiet?/轻掩朱门/:/带上朱门/);
       cast('掩',pad?'KeyE':'KeyU',1.89);
       assert.equal(leaf.angle,0);assert(!line());
       assert.equal(state().shotCount,0);
     }finally{man.userData.storyGrip=hand}
     reset();continue
   }
   if(run.includes('ring')){
     const btn=find('stHand').children.find(e=>e.dataset.key==='KeyY'&&!e.hidden);
     if(pad)assert.match(btn?.textContent,/敲门环/);
     else assert.match(label(),/Y 敲门环/);
     const see=()=>scene().soldiers.filter(e=>e.inquiry?.kind==='portal');
     tap('KeyY');play(.32);
     assert.equal(see().length,0);assert(!line());assert(!leaf.angle);
     play(.42);
     const probes=see().filter(e=>e.inquiry.role==='probe');
     assert.equal(probes.length,1);
     assert.equal(probes[0].inquiry.door,id);
     console.log('敲门',run,!!pad,before.p.x,before.p.z,see().length,probes[0].id);
     play(.44);tap('KeyY');play(.92);
     assert.equal(see().find(e=>e.inquiry.role==='probe')?.id,probes[0].id);
     assert(!line());assert(!leaf.angle);assert.equal(state().kit.leaves,before.kit.leaves);
     if(/through|next|other|arch|soon/.test(run)){
       const who=probes[0].id;
       const soldier=()=>scene().soldiers.find(e=>e.id===who);
       const other=run.includes('other'),arch=run.includes('arch'),next=run.includes('next');
       const into=arch?null:nav.mainLeaves[other?3-id:next?id^1:id],tx=arch?669:into.x;
       const soon=run.includes('soon');
       play(20,()=>{
         const q=soldier()?.inquiry;
         return soon?q?.answering>0:q?.answered
       });
       const met=soldier();
       assert(met?.inquiry?.atSill);
       assert(soon?!met.inquiry.answered:met.inquiry.answered);
       console.log('门背传声',run,fmt(state().elapsed),met.activity,fmt(met.x),fmt(met.z),met.inquiry.answered);
       if(into!==leaf)walk(tx,1213.23,.21);
       for(let i=0;i<8;i++){turn(tx,1211.7);step()}
       console.log('换门',run,into?.id??'中门',fmt(state().p.x),fmt(state().p.z),fmt(state().yaw),label(),state().crouch);
       if(!arch){
         assert.match(label(),/轻推朱门/);
         tap(pad?'KeyE':'KeyU')
       }
       const begin=state().elapsed;
       let seen=0,shot=0,near=100,first=0,last='',sample=-2,prev,drift=0,clash=0;
       let hand=0,waved=0,order=0,stepped=0;
       const gap=()=>arch||nav.line(tx,1213.4,tx,1210,.345);
       const take=()=>{
         const q=state(),e=soldier(),elapsed=q.elapsed-begin;
         if(!e)return q;
         if(gap()&&!first)first=elapsed;
         if(e.seen)seen+=dt;
         if(e.shot)shot+=dt;
         if(e.halt?.atDoor&&e.halt.giving){
           hand+=dt;
           if(e.halt.elapsed>0){
             waved+=dt;
             assert.doesNotMatch(label(),/持长枪的是联军|按 J 往路旁|朝路旁投瓷片/)
           }
         }
         if(e.activity==='让开门扇')stepped+=dt;
         if(e.aiming)order+=dt;
         near=Math.min(near,e.dist);
         const r=e.activity+' '+(e.inquiry?.phase||'-')+' '+(e.seen?'见':'-')+' '+(e.aiming?'瞄':'-');
         if(r!==last||elapsed>sample+.48){
           console.log('交错',run,fmt(elapsed),fmt(q.p.x),fmt(q.p.z),q.p.hp,into?fmt(into.angle):'中',gap()?'开':'闭',
             r,fmt(e.x),fmt(e.z),fmt(e.dir),fmt(e.speed),fmt(e.dist),label());
           last=r;sample=elapsed
         }
         if(prev&&e.speed>.35){
           const a=e.x-prev.x,b=e.z-prev.z,n=Math.hypot(a,b);
           if(n>.01&&(a*Math.sin(e.dir)+b*Math.cos(e.dir))<.4*n)drift+=dt
         }
         if(e.dist<.56)clash+=dt;
         prev=e;
         return q
       };
       const up=run.includes('palm'),breakOff=run.includes('raise');
       if(up||breakOff){
         // Enter by the same opening. At the threshold the man who
         // answered can see an upright palm or a raised musket.
         while(state().elapsed-begin<1.42){take();step()}
         if(up&&state().crouch){tap('KeyC');play(.16)}
         while(state().elapsed-begin<4.8){
           const e=soldier();take();
           const a=turn(e.x,e.z);
           if(a<.04&&(up?/回应/.test(label()):e.halt?.elapsed>.05))break;
           step()
         }
         const g=soldier();
         console.log('看他',run,fmt(state().elapsed-begin),state().crouch,g.activity,fmt(g.dist),g.halt,label());
         if(breakOff){
           assert(g.halt?.elapsed>0&&g.halt.atDoor);
           press('Aim',true);play(.44);
           console.log('收手',run,fmt(state().ads),soldier()?.activity,soldier()?.halt,label());
           assert(!soldier().halt&&state().ads>.2);
           press('Aim',false);reset();continue
         }
         assert.match(label(),/回应/);
         tap(pad?'KeyE':'KeyU');play(.74);
         console.log('借过',run,soldier()?.activity,soldier()?.halt,label());
         assert(soldier().halt?.answered&&soldier().halt.elapsed>=0);
       }
       const until=begin+11;
       while(state().elapsed<until&&state().mode==='play'){
         const q=take();
         if(q.p.z<1206.7)break;
         const towards=turn(tx,1205.6)<.18;
         motion(towards&&(arch||gap()||q.elapsed-begin>1.26));
         step()
       }
       motion(false);play(.15);
       const through=take();
       console.log('摆手',run,...[hand,waved,order,stepped].map(fmt));
       console.log('入院',run,...[through.elapsed-begin,through.p.x,through.p.z,through.p.hp,first,seen,shot,near,drift,clash,through.shotCount].map(fmt),through.kit.leaves);
       assert(first>.001&&first<2.68&&through.p.z<1206.85);
       assert(through.p.hp===100&&through.shotCount===0&&near>.716);
       assert(drift<.08&&clash===0&&shot===0);
       if(other||arch||soon)assert(!hand&&!waved);
       else assert(stepped>.41&&hand>2.26&&waved>1.88&&!order);
       if(!arch)assert.equal(through.kit.leaves[into.id],'n');
       reset();continue
     }
     if(run.includes('listen'))followRing();
     assert.equal(state().shotCount,before.shotCount);assert.equal(state().stock,before.stock);
     assert.equal(state().p.hp,before.p.hp);
     assert(!line());assert(!leaf.angle);
     reset();continue
   }
   tap(pad?'KeyE':'KeyU');
   if(run.includes('hide')){
     const move=on=>pad?pad.steer(on?1:0,0):press('KeyD',on);
     const probe=()=>scene().soldiers.map(e=>[e.id,e.activity,e.inquiry?.role||'-',e.inquiry?.phase||'-',fmt(e.x),fmt(e.z)]);
     let probing=0,watching=0,toward=0;
     const initial=scene().soldiers;
     move(true);
     for(let i=0;i<202;i++){
       if(state().p.x>675.6)move(false);step();
       const group=scene().soldiers,checking=group.filter(e=>e.inquiry?.kind==='portal');
       const leads=checking.filter(e=>e.inquiry.role==='probe');
       assert(leads.length<=1);assert(!quiet||!checking.length);
       if(leads.length){
         const e=leads[0],before=initial.find(o=>o.id===e.id);
         probing++;
         watching=Math.max(watching,checking.length-1);
         assert(Math.abs(e.inquiry.x-leaf.center)<.001&&Math.abs(e.inquiry.z-leaf.origin)<.001);
         toward=Math.max(toward,e.z-before.z)
       }
       if(i%26===0)console.log('撤回',i,fmt(state().p.x),state().p.hp,JSON.stringify(probe()))
     }
     move(false);
     assert(state().p.hp===before.p.hp&&state().p.x>675);
     if(!quiet)assert(probing>90&&watching>=1&&toward>6);
     reset();continue
   }
   play(.31);
   console.log('刚推',run,nav.mainLeaves.map(e=>fmt(e.angle)),state().kit.leaves,state().sentries,inspect());
   play(1.55);
   console.log('已开',run,nav.mainLeaves.map(e=>fmt(e.angle)),line(),state().p.hp,inspect());
   assert(line());assert(leaf.angle*dir*leaf.side>1.43);
   assert(nav.mainLeaves.every(q=>q===leaf||!q.angle));
   assert.equal(state().kit.leaves[id],back?'s':'n');
   if(run.includes('save')){
     if(!state().crouch){tap('KeyC');play(.25)}
     go(673.58,1208.4);go(673.4,1204.4);
     console.log('带门入场',state().kit.leaves,inspect());
     const pilot=require('./roam.cjs').pilot(engine,api);
     pilot.walk(q=>q.ready||q.arrived||q.mode!=='play',95);
     let s=play(.37);
     console.log('到侍卫',s.mode,s.p.hp,s.id,s.ready,s.cleared,s.kit.leaves,label());
     if(s.ready){press('KeyE',true);play(1.97,q=>q.arrived||q.id>0);press('KeyE',false)}
     s=play(8,q=>q.index>0);
     const key='threeGardens.rider.1860.solo';
     const latest=JSON.parse(api.localStorage.getItem(key));
     console.log('到下一处',s.mode,s.id,s.p.hp,s.kit.leaves,latest?.slot?.pack.leaves);
     assert(s.index>0);assert.equal(latest.slot.pack.leaves,'---n');
     reset();story.actions.quit();play(.14);assert(!line());
     story.actions.continue();story.actions.next();play(1.02);
     assert(line());assert.equal(state().kit.leaves,'---n');
     console.log('续上',state().id,state().p.hp,state().kit.leaves,nav.mainLeaves.map(q=>q.angle));
     const prior=require('node:fs').readFileSync(__dirname+'/gate-legacy.json','utf8');
     const {select,op}=require('./migration.cjs').filePicker(story,api);
     const old=JSON.parse(prior);assert.equal(old.slot.pack.leaves,undefined);
     reset();story.actions.quit();play(.15);
     assert(await select(old));op('ApplySave');story.actions.continue();story.actions.next();play(1);
     assert(!line());assert.equal(state().kit.leaves,undefined);
     assert.equal(state().id,5);assert.equal(state().stock,15);
     assert.equal(state().p.hp,68);assert.equal(state().kit.disarmed[0],4);
     console.log('旧档',state().id,state().kit.leaves,state().kit.disarmed,state().p.hp,state().stock);
     continue
   }
   if(quiet&&!run.includes('close'))tap('KeyC');
   if(run.includes('close')){
     const hush=run.includes('hush');
     const at=walk(x,leaf.origin+dir*2.21,.26);
     for(let i=0;i<42;i++){turn(leaf.hinge,leaf.origin+dir*1.35);step()}
     if(!hush){tap('KeyC');play(.15)}
     console.log('看门环',run,fmt(at.p.x),fmt(at.p.z),fmt(state().yaw),state().p.hp,label(),inspect());
     assert.match(label(),hush?/轻掩朱门/:/带上朱门/);
     const mask=state().kit.leaves;
     assert(!inspect().some(e=>e[2]==='portal'));
     tap(pad?'KeyE':'KeyU');
     if(back&&!hush)tap('KeyC');
     play(.23);
     assert.equal(state().kit.leaves,mask);
     assert(Math.abs(leaf.angle)>1.18);assert(line());
     let heard=0,blocked=false;
     for(let i=0;i<61;i++){
        step();
        if(!line())blocked=true;
        const men=inspect().filter(e=>e[2]==='portal');
        if(men.length){
          assert.equal(leaf.angle,0);heard++;
          assert(men.filter(e=>e[3]==='probe').length<=1);
          for(const e of scene().soldiers.filter(a=>a.inquiry?.kind==='portal')){
            assert(Math.abs(e.inquiry.x-leaf.center)<.001&&Math.abs(e.inquiry.z-leaf.origin)<.001)
          }
        }
     }
     console.log('合拢',run,leaf.angle,state().kit.leaves,heard,inspect());
     assert(blocked&&!line());assert.equal(leaf.angle,0);assert.equal(state().kit.leaves,'----');
     if(hush)assert.equal(heard,0);
     if(!hush&&back)assert(heard>0);
     assert(nav.line(669,1214,669,1210,.37));
     if(run.includes('listen'))followRing();
     assert.equal(state().shotCount,before.shotCount);assert.equal(state().stock,before.stock);
     reset();continue
   }
   go(x,1212+dir*3.34);
   assert((state().p.z-1212)*dir>2);
   assert.equal(state().shotCount,before.shotCount);assert.equal(state().stock,before.stock);
   console.log('过门',run,fmt(state().p.x),fmt(state().p.z),state().p.hp,inspect());reset()
 }
 console.log('推朱门、轻扶铜环、四扇各自开合、转身从门后推',pad?'手指':'键鼠')
};
