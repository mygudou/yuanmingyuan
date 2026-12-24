'use strict';
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {begin,leave,pad,play,state,look,tap,press,step,dt,record}=require('./teapilot.cjs')(engine,api);
 const {nav,story}=engine;
 const events=[],outer=story.advance;
 let before;
 story.advance=function(time){
   const result=outer.call(story,time),s=story.status(),d=s.dog;
   if(!s.ramble.active)assert.equal(d,null);
   if(s.mode==='play'&&d){
      assert(Number.isFinite(d.x+d.y+d.z+d.dir+d.path));
      assert(nav.clear(d.x,d.z,d.y,.18)&&Math.abs(d.y-nav.floor(d.x,d.z,d.y))<.02,'每一步仍在岸上');
      if(before&&d.path>=before.path){
         const walked=Math.hypot(d.x-before.x,d.z-before.z);
         assert(walked<time*3.6+.002&&Math.abs((d.path-before.path)-walked)<.002,'不横滑或瞬移');
      }
      if(d.state!==events.at(-1))events.push(d.state);
      before=d
   }else before=null;
   return result
 };
 const fmt=n=>+n.toFixed(2);
 const log=text=>{
   const s=state(),d=s.dog;
   console.log(text,fmt(s.elapsed),s.ride?'马上':'步下',fmt(s.p.x),fmt(s.p.z),fmt(s.yaw),d?.state,
      ...[d.x,d.z,d.dir,d.path].map(fmt),d.led,d.shared,s.teaAction)
 };
 const go=on=>{if(pad)pad.steer(0,on?-.83:0);else press('KeyW',on)};
 const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const face=(x,z)=>{
    const {p,yaw}=state(),a=norm(Math.atan2(x-p.x,p.z-z)-yaw);
    look(Math.min(112,Math.max(-112,a/.00255)),0);return a
 };
 let distance=0;
 function to(x,z,range=.56){
   for(let j=0;j*dt<17;j++){
     const {p}=state();
     if(Math.hypot(p.x-x,p.z-z)<range)break;
     go(Math.abs(face(x,z))<.26);
     const q=step();distance+=Math.hypot(p.x-q.p.x,p.z-q.p.z)
   }
   go(false);play(.64);log('停步')
 }
 const b=begin('bridge');log('出发');assert(b.ride&&b.dog&&!b.dog.led);
 play(4);log('等');assert.equal(state().dog.path,0);
 to(719,1163);play(6.5);log('留意');
 const held=state().dog;assert(held.led&&held.state==='等人'&&held.path>2);
 play(3);assert.equal(state().dog.path,held.path);
 to(728,1162.8);play(3);log('再等');assert(state().dog.path>held.path+3);
 tap('KeyX');play(2.71);log('下来');assert(!state().ride);
 const pup=state().dog;
 if(process.env.COME){
   const {p}=state();assert(Math.hypot(p.x-pup.x,p.z-pup.z)>6);
   for(let i=0;i<10;i++){if(Math.abs(face(pup.x,pup.z))<.02)break;step()}
 }else to(pup.x,pup.z,2.15);
 tap('KeyC');play(process.env.COME?9.4:4.8);log('蹲下');
 assert(state().dog.shared&&state().dog.state==='闻一闻'&&state().dog.reach>.91);
 if(process.env.COME){
    const d=state().dog,c=engine.cam;
    const at=()=>c.position.clone().set(d.x,d.y+.565,d.z).project(c);
    const seen=at();
    console.log('自由低头',seen.x,seen.y);
    assert(Math.abs(seen.x)<.36&&Math.abs(seen.y)<.38);
    look(0,-67);play(.54);const manual=at();
    assert(Math.abs(manual.y-seen.y)>.11);
    play(1.78);assert(Math.abs(at().y-manual.y)<.01,'不抢回视角')
 }
 tap('KeyC');play(.87);assert.equal(state().dog.reach,0);
 to(737,1162.5);play(1.5);log('途中');
 to(743,1163.4);play(2);log('到了');
 to(745.8,1164.2);play(5);log('认出');
 assert(state().dog.state==='到家'&&state().teaAction==='喝茶');
 tap('KeyU');play(4);log('喝茶');
 assert.equal(record().tea.visited,1);assert(state().p.hp===b.p.hp&&state().stock===b.stock);
 assert.deepEqual(story.actions.chartSites().filter(s=>s.aliases?.includes('米粒')).map(o=>o.name),['柳荫茶担']);
 console.log('走过',fmt(distance),record().tea,events);
 leave();assert.equal(state().dog,null);
 begin();play(1);log('重来');
 assert(state().dog.state==='到家'&&state().tea.visited===1);
 leave();begin('lake');assert.equal(state().dog,null);leave();
 begin('bridge');assert(state().dog&&!state().dog.led);play(3.71);
 tap('Fire');play(.65);
 assert.equal(state().shotCount,1);assert(state().dog.alarm>1&&state().dog.state==='避让');
 play(7.2);assert(!state().dog.alarm&&state().dog.state!=='避让');
 console.log(pad?'触屏':'键鼠','米粒在桥边张望、等人、闻掌心、带到茶担、再见、在枪声后避开')
};
