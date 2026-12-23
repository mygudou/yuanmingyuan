'use strict';
// Rotate the encounter, not just the camera. The screen is raised after
// a positive ID. A shooter can then leave the point the men remember.
const assert=require('node:assert/strict'),fs=require('node:fs');
const ask=new Function(fs.readFileSync(__dirname+'/../campaign/lookout.js','utf8')+';return GardenLookout')();
const {cos,sin,PI,atan2,hypot}=Math;
let tested=0;
for(const dt of [.016,.037,.067,.079])for(let k=0;k<48;k++){
 const a=k*PI/24;
 const at=(d,w=0,y=1.29)=>({x:d*sin(a)+w*cos(a),y,z:d*cos(a)-w*sin(a)});
 const p=at(45),end=at(88),turn=o=>atan2(p.x-o.x,p.z-o.z);
 const man=(idx=0,w=0)=>({...at(0,w,0),idx,hp:100,dist:hypot(45,w),number:2*idx,
    order:'flank',heard:'gun',searchTime:100,alertUntil:11,dir:a+PI,clear:true,cover:0});
 const see=e=>e.clear;
 const sound=(team,t=0,L=k%2,goal=end)=>ask.report(team,p,p,goal,t,L,see);
 const clear=man(),near=man(1,8),hidden=man(2,-8),team=[clear,near,hidden];
 // Sorting never grants one man his neighbour's target.
 if(k%3===0)team.reverse();
 sound(team);
 assert(team.every(e=>e.echo));
 const original=hidden.search.slice(),onScreen=[];
 const look=(e,t,toward=false,j=p,visible=see)=>{
   const facing=atan2(j.x-e.x,j.z-e.z)-e.dir;
   return ask.watch(e,j,t,dt,atan2(sin(facing),cos(facing)),false,toward,visible,o=>onScreen.push(o))
 };
 for(const e of team)for(let i=1;i*dt<.28;i++)assert(look(e,i*dt)&&!e.echo.scan);
 clear.dir=turn(clear);near.dir=turn(near);hidden.dir=turn(hidden);
 hidden.clear=false;
 for(let i=1;i*dt<2.82;i++)for(const e of team){
    const t=.28+i*dt;
    assert(look(e,t));
    const gesture=ask.gesture(e,t);
    assert(gesture.shade>=0&&gesture.shade<=1&&gesture.call>=0&&gesture.call<=1)
 }
 assert.equal(onScreen.length,1);assert.notEqual(onScreen[0],hidden);
 assert.deepEqual(clear.search,[p.x,p.z]);assert.deepEqual(hidden.search,original);
 for(let i=1;i*dt<1.13;i++){
   assert(look(clear,3.1+i*dt,true,at(39,9),()=>false),'刚升起的烟遮住了瞄准的人');
   assert.deepEqual(clear.search,[p.x,p.z])
 }
 assert.equal(clear.echo.state,'lost');assert(!look(near,4.23,true));
 assert(!near.echo);
 sound([clear,hidden],4.24);
 assert(!clear.echo&&hidden.echo);
 assert(!look(hidden,18));assert.equal(hidden.search,null);
 // A ball intercepted long before reaching the guard is not a near miss.
 const post=man();sound([post],0,1,at(24));assert(post.echo);
 for(const y of [.98,1.66,2.04]){
   const e=man(),buddy=man(1,9),other=man(2,27);
   sound([e,buddy,other],0,1,at(-4,1.37,y));
   assert(!e.echo&&!buddy.echo&&other.echo)
 }
 for(const what of ['alarm','fire','stun','reload','inquiry','tarry','signal','duck','buddy','retreat','relief','trace']){
   const m=man();m[what]=true;sound([m]);assert(!m.echo)
 }
 const hard=man();sound([hard],0,2);assert(!hard.echo);
 const close=man();Object.assign(close,at(24,0,0));sound([close]);assert(!close.echo);
 const halt=man();sound([halt]);halt.heard='china';halt.search=[32,1];
 assert(!look(halt,.14));assert.deepEqual(halt.search,[32,1]);
 tested++
}
console.log('枪声、遮挡、转身、威胁和第二次闪火',tested,'种角度和步长通过');
