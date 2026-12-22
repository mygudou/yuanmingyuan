'use strict';
// Same old save, same stretch of open road and identical input duration.
// Record travel independently of the tired or rested state of each save.
const assert=require('node:assert/strict');
module.exports=async function guard({story,inputDevice:keys},api){
 const {events}=require('./route.cjs').journey(),a=story.actions;
 const {select,op}=require('./migration.cjs').filePicker(story,api);
 const index=events.findIndex(e=>e.id===254);
 const slot={index,leg:0,found:0,elapsed:180,chapterTime:4,kills:0,saved:0,loot:0,safe:99,marks:0,ride:true,weapon:'pistol',streak:0,completed:false};
 const pad=process.env.TOUCH&&api.document.getElementById('stGuard');
 function press(code,on=true){
   if(!pad||code!=='KeyL')return keys.press(code,on);
   assert(!pad.hidden,'同骑时没有护住键');
   const type=on?'pointerdown':'pointerup';
   pad.fire({type,pointerId:2,pointerType:'touch',button:0,target:pad,currentTarget:pad,
      clientX:0,clientY:0,preventDefault(){},stopPropagation(){}})
 }
 const tap=k=>{press(k);press(k,false)};
 const step=(ticks=1)=>{while(ticks-->0)story.advance(.04);return story.status()};
 const outcomes=[];
 for(const grip of [0,22,100]){
   if(outcomes.length){tap('Escape');a.quit()}
   assert.ok(await select({game:'圆明三园·最后一骑',version:4,best:23,chapter:21,slot}));
   op('ApplySave');a.continue();a.next();
   let start=step(6);
   if(start.transit){tap('Space');start=step(6)}
   assert(!start.transit&&start.id===254);
   assert.ok(start.taken&&start.ride&&start.ammo);
   press('KeyW');press('ShiftLeft');
   if(grip){press('KeyL');step(grip);press('KeyL',false)}
   const finish=step(100-grip);
   press('KeyW',false);press('ShiftLeft',false);
   assert.equal(finish.mode,'play');
   outcomes.push(Math.hypot(finish.p.x-start.p.x,finish.p.z-start.p.z))
 }
 const [open,quick,long]=outcomes;
 assert(open>18&&Math.abs(open-quick)<.08&&long<open*.86,outcomes.join('/'));
 step(10);press('Aim');assert(step(15).ads>.7);
 press('KeyL');tap('Fire');tap('KeyB');
 let s=step(13);
 assert(s.escort.guarding&&s.ads<.01&&!s.bash&&s.ammo&&!s.shotCount);
 press('KeyA');assert.equal(step(6).escort.side,-1);press('KeyA',false);
 press('KeyD');assert.equal(step(6).escort.side,1);press('KeyD',false);
 press('Fire');press('KeyL',false);s=step(12);
 assert(!s.escort.guarding&&!s.shotCount&&s.ads<.01);
 press('Aim',false);press('Fire',false);tap('Fire');
 s=step(3);assert.equal(s.shotCount,1);assert.equal(s.ammo,0);
 const stock=s.stock;assert(stock>0);tap('KeyR');s=step(23);
 assert(s.reload>0&&s.escort.pose.sliding&&s.ride);
 if(pad)assert(pad.classList.contains('urgent'));
 press('KeyL');step(8);tap('KeyR');s=step(32);
 if(pad)assert(!pad.classList.contains('urgent'));
 assert(s.ride&&!s.escort.pose.sliding&&!s.reload&&!s.ammo&&s.stock===stock);
 press('KeyL',false);s=step(6);
 assert(!s.reload&&!s.ammo&&s.stock===stock);
 tap('KeyR');s=step(235);
 assert(s.ride&&!s.kit.royal.slips);assert.equal(s.stock,stock-1);assert.equal(s.ammo,1);
 console.log('四秒直路，自由、短护、久护',outcomes.map(x=>x.toFixed(2)).join(' / '),'米，左右转肩、瞄准卸下、松手无走火、惊马时中断装填抓人、余药通过')
};
