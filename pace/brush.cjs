'use strict';
// Come in on foot from the previous checkpoint, call the horse,
// then keep walking through the space a watchman is closing.
const assert=require('node:assert/strict');
module.exports=async function brush(engine,api){
 const {story}=engine;
 const {play,press,tap,look,step,reset,dt,pad}=require('./roam.cjs').pilot(engine,api);
 const {events}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
 const {max,min,abs,hypot,sin,cos,atan2}=Math;
 const men=()=>story.encounter().soldiers.filter(e=>e.visible&&e.hp&&!e.leaving);
 const id=62,index=events.findIndex(e=>e.id===id),{arc}=events[index];
 const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
 const n=x=>Math.round(x*1000)/1000;
 const pile=engine.scene.getObjectByName('弃刀的守门人');
 const angle=a=>atan2(sin(a),cos(a));
 // Distance from the rounded centre of the two men on the ground.
 // Sitting right beside them is still possible for Shunzi.
 function margin(x,z){
   const {position:p,rotation:r}=pile,c=cos(r.y),s=sin(r.y);
   const u=abs((x-p.x)*c-(z-p.z)*s),v=abs((x-p.x)*s+(z-p.z)*c);
   return hypot(max(0,u-.428),max(0,v-.745))
 }
 let visits=0;
 for(const call of [6,9]){
   reset();story.actions.quit();
   assert(await picker.select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));picker.op('ApplySave');
   story.actions.continue();story.actions.next();
   let q=play(35,v=>v.mode==='play'&&!v.transit&&!v.moment);
   assert(q.id===id&&!q.ride);
   tap('KeyC');
   // A clean pass can leave more space beside the fallen. In that
   // case require proof that the player actually had the option to
   // lie down. Keep measuring the boots and shoulders separately.
   let cover=false;
   let course,passed,resumed,heard=false,near=999,turn=0,first=null,touch=0,wait=0,error=9,boots=999,close=999;
   for(let t=0;t<25&&q.mode==='play'&&!q.cleared;t+=dt){
      const m=men().find(e=>e.id===index*256);
      // Once we reach him, keep the same heading through the gap.
      // Retargeting the departing guard behind the player produces
      // two full turns, following him back towards the horse.
      if(course&&m&&m.dist<=1.16)passed=true;
      if(!passed&&heard&&m&&m.dist<2.1&&(!course||m.dist>1.16)){
        const h=Math.max(.1,hypot(m.x-q.p.x,m.z-q.p.z));
        course=[m.x+2.9*(m.x-q.p.x)/h,m.z+2.9*(m.z-q.p.z)/h,t];
      }
      if(course&&t-course[2]>1.39){course=null;passed=true}
      const [x,z]=course||q.route[0]||[q.p.x,q.p.z];
      const a=atan2(x-q.p.x,q.p.z-z)-q.yaw,d=atan2(sin(a),cos(a));
      if(abs(d)>.003)look(max(-113,min(113,d/.00255)),0);
      press('KeyW',!q.waiting&&abs(d)<.28&&hypot(x-q.p.x,z-q.p.z)>.04);
      if(!heard&&men().some(e=>e.dist<call)){
         tap('KeyN');heard=true
      }
      const here=q;q=step();
      wait=max(wait,q.navBlock||0);
      if(pile.visible){
         close=min(close,margin(q.p.x,q.p.z));
         const feet=pile.position;
         if(hypot(q.p.x-feet.x,q.p.z-feet.z)<2.3&&abs(q.p.y-feet.y)<.66){
            cover||=api.document.getElementById('stHand').children.some(
               b=>!b.hidden&&b.dataset.key==='KeyH'&&b.textContent==='装死')||
               /装死/.test(api.document.getElementById('stPrompt').textContent)
         }
      }
      for(const e of men()){
         const gap=hypot(e.x-q.p.x,e.z-q.p.z);
         near=min(near,gap);
         if(pile.visible){
            boots=min(boots,margin(e.x,e.z));
            assert(boots>.56398,'stepped on a guard '+boots)
         }
         assert(gap>.73398,'shoulder '+gap);
         if(e.activity==='收枪让肩'){
            const aim=atan2(q.p.x-e.x,q.p.z-e.z);
            const look=e.dir+max(-.89,min(.89,angle(aim-e.dir)));
            first??={id:e.id,dir:e.dir,p:here.p.x,look};touch+=dt;
            turn=max(turn,abs(angle(e.dir-first.dir)));
            error=abs(angle(e.dir-first.look));
            assert(!e.aiming&&!e.shot)
         }else if(first&&first.id===e.id&&e.inquiry?.phase==='approach'&&e.speed>1)resumed=true
      }
   }
   reset();
   // When two sleeves actually touch he should glance back
   // towards that first contact. Passing a hand's breadth further
   // away should not interrupt his approach.
   assert(q.cleared,'未过石阶 '+[call,q.p.x,q.p.z,q.p.hp]);
   assert.equal(q.p.hp,100);
   assert.equal(q.shotCount,0);
   assert(wait<.46,'停住 '+[call,wait]);
   if(!first){
      assert(near>.73401);
      console.log(pad?'触屏':'键鼠','未碰到，最近',n(near),'米，未打断脚步');
      continue
   }
   assert(near<.73401&&touch>.56&&touch<.81&&q.p.x<first.p-2);
   console.log(pad?'触屏':'键鼠','擦肩',n(near),'米，收枪',n(touch),'秒，转过',n(turn),'弧度，回看误差',n(error),'避让',n(boots),'伏处',n(close),'继续探路',!!resumed,'体力',q.p.hp);
   assert(error<.16&&turn<=.89+.01&&resumed);
   assert(close<1.06||cover,'不在守卫身边 '+n(close));
   visits++
 }
 assert(visits>0,'no brush');
}
