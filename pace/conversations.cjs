'use strict';
// Enter through the save preview in every escort chapter. Use the actual
// dialogue controls, including one whose pointer is lifted after a pause.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
module.exports=async function conversations({story,scene,cam},api){
 const {actions:a}=story;
 const {select,op}=require('./migration.cjs').filePicker(story,api);
 const {events}=require('./route.cjs').journey();
 const get=id=>api.document.getElementById(id),ui=id=>get('st'+id);
 const panel=ui('Whisper'),choices=ui('Replies');
 const tap=code=>{a.press(code,true);a.press(code,false)};
 function step(n=1){
   for(let i=0;i<n;i++){story.advance(.04);story.after()}
   return story.status()
 }
 const menu=api.document.createElement('section');
 a.options(menu);
 const opt=(key,node=menu)=>node.dataset.rule===key?node:node.children.map(o=>opt(key,o)).find(Boolean);
 const out=process.env.LENS_DIR;
 if(out)fs.mkdirSync(out,{recursive:true});
 const stops=[194,201,214,232,236,254,267,273,287];
 let said=0,silent=0,off=0,stale=0;
 async function load(id,ride=true){
   if(story.mode==='play'){tap('Escape');a.quit()}
   const index=events.findIndex(t=>t.id===id),arc=events[index].arc;
   const slot={index,leg:0,found:0,elapsed:180,chapterTime:4,kills:0,saved:0,loot:0,safe:99,marks:0,ride,weapon:ride?'pistol':'rifle',streak:0,completed:false};
   assert.ok(await select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));
   op('ApplySave');a.continue();a.next();
   let s=step(3);
   // Dismount after the camera has given the reins back. Inputs during
   // a crossing (including X) are intentionally ignored.
   for(let j=0;s.transit&&j<160;j++)s=step();
   assert.equal(!!s.transit,false);
   if(!ride&&s.ride){tap('KeyX');s=step(65)}
   assert.equal(s.id,id);assert.equal(s.ride,ride);assert(s.taken);
 }
 // A fresh import at the last bend starts beyond sight of the door.
 function approach(metres=null){
   let s=step();
   for(let i=0;i<2550&&(metres==null||s.dist>metres)&&!s.ready;i++){
     const [x,z]=s.route[0],turn=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw;
     const angle=Math.atan2(Math.sin(turn),Math.cos(turn));
     a.look(Math.max(-210,Math.min(210,angle/.00255)),0);
     a.press('KeyW',Math.abs(angle)<.48);
     s=step()
   }
   a.press('KeyW',false);
   assert(metres==null?s.ready:s.dist<=metres,'could not get to the lit window '+s.dist);
   return s
 }
 function wait(i){
   let s=step();
   for(let t=0;t<1100&&!s.mayAnswer;t++)s=step();
   assert.ok(s.mayAnswer&&!panel.hidden,'no question '+s.id+' '+s.mode);
   const q=s.escort.question;
   assert.equal(q.i,i);assert.equal(ui('Ask').textContent,'咸丰　'+q.text);
   assert.equal(choices.children.length,2);
   for(const [index,b] of choices.children.entries()){
     assert.equal(b.dataset.key,'Digit'+(index+1));
     assert.equal(b.lastChild.textContent,index?q.b:q.a);
     assert.equal(b.getAttribute('aria-keyshortcuts'),String(index+1))
   }
   assert(!ui('Hand').children.some(b=>!b.hidden&&/^答[一二]$/.test(b.textContent)));
   return s
 }
 function reject(b){
   const before=story.status();b.click();stale++;
   const after=story.status();
   assert.equal(after.shotCount,before.shotCount);assert.equal(after.ammo,before.ammo);
   assert.deepEqual(after.kit,before.kit);assert.equal(after.escort.question,before.escort.question)
 }
 function recollect(){
   assert.equal(story.mode,'pause');
   const toggle=ui('Recent'),lines=ui('Recalled');
   assert(ui('Page').children.includes(toggle)&&lines.hidden);
   assert.equal(toggle.getAttribute('aria-controls'),lines.id);
   toggle.click();assert(!lines.hidden);assert.equal(toggle.getAttribute('aria-expanded'),'true');
   assert(lines.children.length<=12);
   const words=lines.children.map(n=>n.textContent);
   toggle.click();assert(lines.hidden);
   const before=story.status();
   step(300);assert.equal(story.status().elapsed,before.elapsed);
   return words
 }
 function speak(s,choice){
   const q=s.escort.question,buttons=choices.children.slice();
   buttons[choice-1].click();
   assert.ok(panel.hidden);
   assert.equal(story.status().kit.royal.answers[q.i],String(choice));
   assert.equal(get('rideSub').lastChild.textContent,choice===1?q.a:q.b);
   reject(buttons[2-choice]);said++
 }
 function blocked(s,q){
   assert(!s.mayAnswer&&panel.hidden);assert.equal(s.escort.question,q);
   assert.equal(s.kit.royal.answers[q.i],'-');off++
 }
 let previous='';
 const size=opt('subtitles');
 for(const [j,id] of stops.entries()){
   const base=j*2;
   await load(id);
   let first=wait(base),q=first.escort.question;
   if(out)require('./lens.cjs').capture(scene,cam,path.join(out,'question-'+(16+j)+'.png'));
   const old=choices.firstChild;
   assert.equal(ui('Switch').hidden,false);
   // A holster tap swaps the actual weapon even on horseback. The two
   // reply buttons have separate meanings and must remain unanswered.
   ui('Switch').click();
   const changed=story.status();
   assert.notEqual(changed.weapon,first.weapon);
   assert.equal(changed.shotCount,first.shotCount);
   assert.equal(changed.stock,first.stock);
   assert.equal(changed.escort.question,q);
   assert.equal(story.status().kit.royal.answers[q.i],'-');
   tap('Escape');assert.equal(story.mode,'pause');reject(old);
   const before=recollect();
   assert.equal(before.at(-1),'咸丰　'+q.text);
   assert(!before.includes('顺子　'+q.a)&&!before.includes('顺子　'+q.b));
   if(j)assert(!before.includes(previous));
   a.resume();first=wait(base);assert.equal(first.escort.question,q);reject(old);
   const early=choices.lastChild;
   a.press('Aim',true);blocked(step(278),q);reject(early);
   a.press('Aim',false);first=wait(base);reject(early);
   speak(first,1);
   if(id===287){
     const outside=step(570);
     assert(outside.dist>60&&!outside.escort.question,'do not ask about an unseen house');
     approach(13)
   }
   const second=wait(base+1);reject(old);speak(second,2);
   assert.equal(story.status().kit.royal.answers.slice(base,base+2),'12');
   step();tap('Escape');
   const read=recollect(),q2=second.escort.question;
   previous='顺子　'+q2.b;
   const expected=['咸丰　'+q.text,'顺子　'+q.a,'咸丰　'+q2.text,previous];
   assert.deepEqual(read.filter(line=>expected.includes(line)),expected);
   assert(!read.includes('顺子　'+q.b)&&!read.includes('顺子　'+q2.a));
   ui('Return').click();assert.equal(story.mode,'play');
   console.log(16+j,q.text,second.escort.question.text,'旧按钮、暂停、举枪、两句回话通过')
 }
 for(let sz=0;sz<3;sz++){
   if(sz){tap('Escape');a.quit();size.click()}
   await load(194,false);
   const s=wait(0),q=s.escort.question;
   assert(!s.ride&&!ui('Switch').hidden);
   const gun=ui('Load').textContent;
   ui('Switch').click();step();
   assert.notEqual(ui('Load').textContent,gun);
   assert.equal(story.status().escort.question,q);
   assert.equal(story.status().kit.royal.answers[q.i],'-');
   ui('Switch').click();step();assert.equal(ui('Load').textContent,gun);
   tap('KeyC');blocked(step(280),q);tap('KeyC');wait(0);
   a.press('KeyY',true);blocked(step(36),q);a.press('KeyY',false);
   wait(0);tap('KeyX');let kneel=step(2);
   if(!kneel.escort.kneeling){step(100);tap('KeyX');kneel=step(2)}
   assert(kneel.escort.kneeling);blocked(kneel,q);tap('KeyX');wait(0);
   const seconds=7.5+1.5*sz;
   assert.equal(step(Math.floor((seconds-.54)/.04)).escort.question,q);
   const after=step(20);assert.equal(after.kit.royal.answers[0],'0');
   assert(!after.mayAnswer&&panel.hidden);silent++;
   console.log(seconds,'秒，停下照料、蹲伏、跪下不计为沉默')
 }
 // A touch on the hand row must leave the question open, and
 // releasing that hand must not erase the player's answer mid-sentence.
 for(const latched of [false,true]){
   if(a.toggle!==latched)opt('toggle').click();
   await load(194,false);
   const s=wait(0),q=s.escort.question;
   const grip=ui('Hand').children.find(b=>b.dataset.key==='KeyE'&&!b.hidden);
   assert.equal(grip?.textContent,'搀扶');
   const touch=type=>grip.fire({type,pointerType:'touch',pointerId:41,button:0,
     target:grip,currentTarget:grip,preventDefault(){},stopPropagation(){}});
   touch('pointerdown');
   assert(step(5).escort.supporting);
   touch('pointerup');
   assert.equal(step(2).escort.supporting,latched);
   assert.equal(story.status().escort.question,q);
   assert(story.status().mayAnswer&&!panel.hidden);
   if(!latched){touch('pointerdown');assert(step(2).escort.supporting)}
   ui('Switch').click();step();
   assert.equal(story.status().kit.royal.answers[0],'-');
   choices.lastChild.click();step();
   if(latched)ui('Free').click();else touch('pointerup');
   assert.equal(step(5).escort.supporting,false);
   assert.equal(get('rideSub').lastChild.textContent,q.b);
   assert.equal(story.status().kit.royal.answers[0],'2');
   assert(grip.hidden);
   console.log(latched?'点按':'按住','松手、换枪与搀扶不中断问话和回答')
 }
 // A continuous grip is walking, not a tap to start the last scene.
 if(a.toggle)opt('toggle').click();
 await load(287,false);
 a.press('KeyE',true);
 approach();
 let s=step(16);
 assert(s.escort.supporting&&s.ready&&!s.moment);
 a.press('KeyE',false);s=step(10);assert(s.ready&&!s.moment);
 tap('KeyE');s=step(8);assert.equal(s.moment?.kind,'latch');
 console.log('临门才问去处，扶到门口须重新按键');
 console.log('暂停回看前后各九次，无未选回复，无重进残留');
 console.log('回话',said,'沉默',silent,'暂搁',off,'丢弃过期点击',stale)
};
