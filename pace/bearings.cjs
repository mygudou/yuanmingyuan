'use strict';
// Follow the words on screen. No path nodes, coordinates or yaw corrections
// from the simulation inform the decisions to turn, stop or walk.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
module.exports=async function bearings({story,inputDevice:keys,scene,cam},api){
 const {actions:a}=story;
 const {select,op}=require('./migration.cjs').filePicker(story,api);
 const {events}=require('./route.cjs').journey();
 const stops=[5,23,25,44,57,68,77,90,107,114,132,144,157,170,183,194,201,214,232,236,254,267,273,287];
 const step=(n=1)=>{for(let t=0;t<n;t++)story.advance(.04);return story.status()};
 const ui=id=>api.document.getElementById('st'+id);
 const touch=!!process.env.TOUCH;
 const tap=k=>{keys.press(k,true);keys.press(k,false)};
 const read=()=>touch?ui('ReadRoad').click():tap('KeyK');
 const state=({p,yaw})=>[p.x,p.z,yaw];
 const rotate=rad=>{
   let dx=rad/(touch?.004:.00255);
   while(Math.abs(dx)>.01){
     const d=Math.max(-165,Math.min(165,dx));dx-=d;
     if(touch)a.look(d,0,'touch');else keys.look(d,0)
   }
 };
 const word=()=>ui('Trail').textContent.split('　')[0];
 const angles={'正前方':0,'偏左一点':-.23,'偏右一点':.23,'左前方':-.74,'右前方':.74,
   '往左':-1.50,'往右':1.50,'左后方':-2.31,'右后方':2.31,'回过身':Math.PI};
 const captures=[],first=[],kinds=new Set(),out=process.env.LENS_DIR;
 if(out)fs.mkdirSync(out,{recursive:true});
 let total=0,checks=0,turns=0,drift=0;
 for(const [arc,id] of stops.entries()){
   if(arc){tap('Escape');a.quit()}
   const index=events.findIndex(e=>e.id===id),ride=arc>=15;
   assert.equal(events[index].arc,arc);
   const slot={index,leg:0,found:0,elapsed:180,chapterTime:4,kills:0,saved:0,loot:0,safe:99,marks:0,ride,weapon:ride?'pistol':'rifle',streak:0,completed:false};
   assert.ok(await select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));
   op('ApplySave');a.continue();a.next();
   let s=step(4);
   if(s.transit){tap('Space');s=step(4)}
   assert.equal(s.id,id);assert.equal(s.mode,'play');assert.equal(s.ride,ride);
   assert.equal(ui('ReadRoad').hidden,false,String(id));
   const origin=s;
   assert.ok(ui('Trail').hidden);
   read();s=step(3);
   assert.deepEqual(state(s),state(origin));assert(!s.auto);
   assert.equal(ui('ReadRoad').getAttribute('aria-pressed'),'true');
   const line=ui('Trail').textContent;
   const mark=line.match(/[顺逆]着(.+)走/);
   assert.ok(mark,line);kinds.add(mark[1]);
   assert.equal(line.includes('逆着'),arc===0);
   assert.ok(scene.getObjectByName('园路 · '+mark[1]),line);
   if(out){
     const filename=path.join(out,'trail-'+(arc+1)+'.png');
     const root=scene.getObjectByName('园路遗迹');
     first.push({line,...require('./lens.cjs').capture(scene,cam,filename,root)})
   }
   for(let i=0;i<4;i++){
     assert.ok(word() in angles,id+' '+ui('Trail').textContent);checks++;
     rotate(Math.PI/2);s=step(3)
   }
   assert.equal(ui('Trail').textContent,line);
   read();s=step(3);assert.ok(ui('Trail').hidden);
   assert.equal(ui('ReadRoad').getAttribute('aria-pressed'),'false');
   if(arc===0||arc===3||arc===10){
     rotate(2.96);s=step(4);const start=state(s);
     keys.press('KeyK',true);s=step(31);keys.press('KeyK',false);
     assert.deepEqual(state(s).slice(0,2),start.slice(0,2));
     assert(!s.auto&&word()==='正前方','long-press must turn only once without moving');
     assert(scene.getObjectByName('辨路 · 一阵秋风').visible);
     rotate(-.44);s=step(4);assert.equal(word(),'右前方');
     rotate(.44);step(3);read();s=step(3);assert.ok(ui('Trail').hidden)
   }
   if(arc===1){
     read();step(165);assert(!ui('Trail').hidden);step(15);assert(ui('Trail').hidden);
     read();step(3);tap('Escape');a.resume();step(4);assert(ui('Trail').hidden)
   }
   if(arc%2===0){
     keys.press('KeyD',true);step(17);keys.press('KeyD',false);s=step(10);
     if(Math.hypot(s.p.x-origin.p.x,s.p.z-origin.p.z)>1)drift++
   }
   rotate(Math.PI+(arc%3-1)*.56);read();s=step(3);
   let snapped=false;
   for(let i=0;i<90;i++){
     if(ui('Trail').hidden){
       if(ui('ReadRoad').hidden)break;
       read();s=step(3)
     }
     if(/扶药架|裹铃|推车|报马号/.test(ui('Prompt').textContent)&&!ui('Prompt').textContent.includes('靠近')){
       keys.press('KeyW',true);keys.press('KeyU',true);s=step(60);keys.press('KeyU',false);
       continue
     }
     const way=word();
     if(way==='正前方'){
       if(!snapped&&out){
         const signs=scene.getObjectByName('园路遗迹');
         const name='bearing-'+(arc+1)+'.png';
         captures.push({line:ui('Trail').textContent,...require('./lens.cjs').capture(scene,cam,path.join(out,name),signs)});
         snapped=true
       }
       keys.press('KeyW',true);s=step(3);
     }else{
       keys.press('KeyW',false);
       if(way in angles){rotate(angles[way]);turns++}
       s=step(3)
     }
     if(Math.hypot(s.p.x-origin.p.x,s.p.z-origin.p.z)>=8)break
   }
   keys.press('KeyW',false);
   const moved=Math.hypot(s.p.x-origin.p.x,s.p.z-origin.p.z);
   console.log(arc+1,id,line,moved.toFixed(2),s.step,origin.step,ui('Trail').textContent);
   assert(moved>=6&&s.id===id&&s.mode==='play'&&!s.auto,'short road '+id);
   assert(s.dist<origin.dist||s.step>origin.step,'wrong way '+id);
   total+=moved
 }
 if(out){
   fs.writeFileSync(path.join(out,'bearings.json'),JSON.stringify(captures,null,2));
   fs.writeFileSync(path.join(out,'trail.json'),JSON.stringify(first,null,2));
   assert.equal(captures.length,24);
   for(const pic of first)assert(pic.visiblePixels>=24,pic.file+' '+pic.visiblePixels);
   for(const pic of captures)if(pic.line.includes('着'))assert(pic.visiblePixels,pic.file+' '+pic.line);
   console.log('路中正视',first.map(c=>c.visiblePixels));
   console.log('路迹入镜',captures.filter(c=>c.visiblePixels>0).length)
 }
 // The turn after the three tassels has two narrow pillars in a row.
 // Repeat a human-sized press, then look again. A test that positions the
 // player exactly on every corner cannot catch the left-right oscillation.
 if(!touch){
   const index=events.findIndex(e=>e.id===43);
   for(const [dt,late] of [[.04,0],[.04,40],[.04,90],[.016,110],[.078,8],[.016,24],[.078,70],[.04,120]]){
     tap('Escape');a.quit();
     const slot={index,leg:0,found:0,elapsed:180,chapterTime:4,kills:0,saved:0,loot:0,safe:99,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
     assert.ok(await select({game:'圆明三园·最后一骑',version:4,chapter:4,best:23,slot}));
     op('ApplySave');a.continue();a.next();
     const wait=ms=>{for(let i=0;i<Math.round(ms/(dt*1000));i++)story.advance(dt)};
     const hold=(ms,...buttons)=>{
       for(const k of buttons)keys.press(k,true);
       wait(ms);
       for(const k of buttons)keys.press(k,false)
     };
     const dist=()=>parseInt(ui('Dist').textContent,10);
     wait(350);hold(2570,'KeyW');hold(780,'KeyA','KeyW');
     const trace=[dist()];
     assert(dist()>70);
     for(let j=0;j<19&&dist()>9;j++){
       hold(1090,'KeyK');
       const words=ui('Trail').textContent;
       const bend=words.includes('半步')?.37:Number(words.match(/(\d+) 米后/)?.[1]||45);
       const d=Math.min(dist()-1,bend+.22,17);
       if(d<4.4)hold(Math.max(415,d*397+late),'KeyW');
       else hold(d*208+late,'KeyW','ShiftLeft');
       wait(155);trace.push(dist())
     }
     assert.ok(dist()<=9&&story.status().id===43&&!story.status().auto,'鱼池 '+trace.join('→'))
   }
   console.log('鱼池过桥，八组辨路、步行与松手时机均过折角')
   // A human doesn't release forward on the exact frame the guide
   // changes its mind. One long look should carry us between the posts,
   // announce the next turn, briefly check a stride, then give back control.
   for(const [chapter,delay,side] of [[4,6670,'左'],[20,5830,'右']]){
     const ride=chapter===20,index=events.findIndex(e=>e.arc===chapter-1);
     for(const dt of [.016,.04,.078]){
       tap('Escape');a.quit();
       const slot={index,leg:0,found:0,elapsed:180,chapterTime:4,kills:0,saved:0,loot:0,safe:99,marks:0,ride,weapon:ride?'pistol':'rifle',streak:0,completed:false};
       assert.ok(await select({game:'圆明三园·最后一骑',version:4,chapter,best:23,slot}));
       op('ApplySave');a.continue();a.next();
       const tick=()=>story.advance(dt),wait=sec=>{for(let i=0;i<Math.round(sec/dt);i++)tick()};
       const dist=()=>parseInt(ui('Dist').textContent,10),line=()=>ui('Trail').textContent;
       wait(.48);if(story.status().transit)tap('Space');wait(.96);
       keys.press('KeyW',true);wait(delay/1000);
       const from=dist(),label='第'+chapter+'章 '+dt+'s';
       keys.press('KeyK',true);
       wait(1.23);keys.press('KeyK',false);
       assert.ok(word()==='正前方'&&line().includes('米后'+side+'转'),label+line());
       for(let i=0;i<3.4/dt&&!line().includes('拐角到了');i++)tick();
       assert.ok(line().includes('向'+side+'看')&&from-dist()>=7,label+' '+from+'→'+dist()+' '+line());
       wait(.09);
       const end=state(story.status());
       wait(.21);assert.deepEqual(state(story.status()),end,label+' 拐角应收步');
       keys.press('KeyW',false);wait(.19);
       rotate(.48);wait(.21);
       const free=story.status();
       assert.deepEqual(state(free).slice(0,2),end.slice(0,2));
       assert.ok(!free.auto&&Math.abs(free.yaw-end[2])>.44&&!line().includes('拐角到了'),label+' 松开后转头');
     }
   }
   console.log('鱼池步行、春泽斋骑行，三种帧间隔均能边走边看，弯口短停，可立即接手')
 }
 assert.equal(kinds.size,18);assert.ok(turns>=24&&drift>=6);console.log(drift,'次主动偏离超过一米');
 console.log(touch?'辨路按钮':'K',checks,'处方向',turns,'次转身',total.toFixed(1),'米',Array.from(kinds).join('、'))
};
