'use strict';
// Load a file, let a man walk up, wait for the signal on screen,
// call the horse from the ground and leave on foot at walking pace.
const assert=require('node:assert/strict');
module.exports=async function lowCall(engine,api){
 const {story}=engine;
 const {play,press,tap,look,step,reset,dt,pad}=require('./roam.cjs').pilot(engine,api);
 const {events}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
 const {max,min,abs,hypot,sin,cos,atan2}=Math;
 const men=()=>story.encounter().soldiers.filter(e=>e.visible&&e.hp&&!e.leaving);
 const id=62,index=events.findIndex(e=>e.id===id),{arc}=events[index];
 const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
 const n=x=>Math.round(x*1000)/1000;
 const pile=engine.scene.getObjectByName('弃刀的守门人');
 const tip=()=>api.document.getElementById('stPrompt').textContent;
 const waiting=!!process.env.WAIT_AT_POST;
 const delayed=waiting&&!!process.env.BREATHING;
 const timings=delayed?[0,2,4].flatMap(delay=>[9.7,12,14,8.4,6.1].map(t=>[6,t,delay])):waiting?[8.4,9.7,12,14,18,7.7,10.1,6.1,5.2,11.4].map(t=>[6,t]):[[6,.22],[6,.65],[9,.22],[9,.65],[0,.23],[0,.63],[6,1.1],[6,1.6]];
 let witnesses=0,pairs=0;
 let falls=0;
 for(const [call,stay,delay=0] of timings){
   reset();story.actions.quit();
   assert(await picker.select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));picker.op('ApplySave');
   story.actions.continue();story.actions.next();
   let q=play(35,v=>v.mode==='play'&&!v.transit&&!v.moment);
   assert(q.id===id&&!q.ride);
   tap('KeyC');
   let hid=false,course,passed,heard=false,seen=false,signal,atRest=100;
   for(let t=0;t<25&&q.mode==='play'&&!q.cleared;t+=dt){
      const m=men().find(e=>e.id===index*256);
      if(!passed&&heard&&m&&m.dist<2.1&&(!course||m.dist>1.16)){
        const h=Math.max(.1,hypot(m.x-q.p.x,m.z-q.p.z));
        course=[m.x+2.9*(m.x-q.p.x)/h,m.z+2.9*(m.z-q.p.z)/h,t];
      }
      if(course&&t-course[2]>1.39){course=null;passed=true}
      const [x,z]=course||q.route[0]||[q.p.x,q.p.z];
      const a=atan2(x-q.p.x,q.p.z-z)-q.yaw,d=atan2(sin(a),cos(a));
      if(abs(d)>.003)look(max(-113,min(113,d/.00255)),0);
      press('KeyW',!q.waiting&&abs(d)<.28&&hypot(x-q.p.x,z-q.p.z)>.04);
      if(call&&!heard&&men().some(e=>e.dist<call)){
         tap('KeyN');heard=true
      }
      if(!hid&&pile.visible&&hypot(q.p.x-pile.position.x,q.p.z-pile.position.z)<1.92){
         press('KeyW',false);
         q=play(.34);
         atRest=q.p.hp;
         console.log('到石阶前',call,stay,n(q.p.x),n(q.p.z),q.p.hp,men().map(e=>e.activity+n(e.dist)).join('/'));
         press('KeyH',true);
         let arm,release,ping;
         for(let age=0;age<(waiting?stay+12:17);age+=dt){
            q=step();
            assert.equal(q.concealed,'fallen');
            if(q.p.hp!==atRest)console.log('伏地',n(age),q.p.hp,men().map(e=>e.activity+n(e.dist)).join('/'));
            assert.equal(q.p.hp,atRest);
            const msg=tip();
            assert.doesNotMatch(api.document.getElementById('stTrack').textContent,/换枪|装填|补射|空膛/);
            if(/他俯下身/.test(msg)){
               assert.equal(men().filter(e=>e.activity==='俯身察看').length,1);
               seen=true
            }
            if(waiting&&men().some(e=>e.activity==='回身守路'))pairs++;
            if((!waiting||age>=stay)&&arm==null&&/按 N|马嘶/.test(msg))arm=age;
            if(arm!=null&&ping==null&&age>arm+.44){
               tap('KeyN');ping=age
            }
            if(ping!=null&&release==null&&/脚步停了|脚步远了|他在听马嘶/.test(msg)){
               release=age+(waiting?.32:stay);signal=msg
            }
            if(release!=null&&age>=release)break;
            if(arm!=null&&age-arm>(waiting?10:6))break
         }
         assert(release&&ping,'起身时机 '+tip());
         press('KeyH',false);q=play(.27);
         if(delayed){
             const hints=new Set();
             for(let wait=0;wait<delay;wait+=dt){
                q=step();hints.add(tip())
             }
             console.log('停了',delay,[...hints],men().map(e=>e.activity+n(e.dist)).join('/'))
         }
         hid=passed=true;course=null;
         continue
      }
      q=step();
   }
   reset();
   console.log(pad?'触屏':'键鼠','伏地',call,stay,seen?'凑近':'没凑近',signal,q.p.hp,n(q.p.x),n(q.p.z));
   if(delayed){
      const ok=hid&&q.cleared&&q.p.hp===atRest&&!q.shotCount;
      console.log('缓行',call,stay,delay,q.p.hp,q.mode,q.cleared,ok?'过':'伤');
      if(!ok)falls++
   }else assert(hid&&q.cleared&&q.p.hp===atRest&&!q.shotCount);
   if(call)assert.equal(atRest,100);
   if(seen)witnesses++
 }
 if(delayed)assert.equal(falls,0);else assert(witnesses>0);
 if(waiting)console.log('PASS 石阶慢走',pad?'触屏':'键鼠',timings.length,'次，留守回身',pairs,'帧')
}
