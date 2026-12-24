'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 const {story,nav}=engine, {pad,start,play,look,state,press,tap,find,step,reset}=require('./roam.cjs').pilot(engine,api);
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
 for(const run of (process.env.PANELS||'3,0quiet,2,1quiet,3inside,0inside,3hide,3quiethide,3quietsave').split(',')){
   const back=run.includes('inside'),quiet=run.includes('quiet'),id=Number(run[0]);
   start();const leaf=nav.mainLeaves[id],x=leaf.x,dir=back?1:-1;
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
   const before=state();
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
   if(quiet)tap('KeyC');
   go(x,1212+dir*3.34);
   assert((state().p.z-1212)*dir>2);
   assert.equal(state().shotCount,before.shotCount);assert.equal(state().stock,before.stock);
   console.log('过门',run,fmt(state().p.x),fmt(state().p.z),state().p.hp,inspect());reset()
 }
 console.log('推朱门、轻扶铜环、四扇各自开合、转身从门后推',pad?'手指':'键鼠')
};
