'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const source=name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
const {GardenWaters:lake,GardenOars:oars,makeAnswerBoat:crew}=new Function(
 source('waters')+'\n'+source('answerboat')+'\nreturn {GardenWaters,GardenOars,makeAnswerBoat}')();
const {hypot,sin,cos,abs,min,max}=Math;
const span=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const rails=o=>[-2,-1,0,1,2].map(i=>({x:o.x+sin(o.a)*1.27*i,z:o.z+cos(o.a)*1.27*i}));
const clearance=(p,q)=>Math.min(...rails(p).flatMap(a=>rails(q).map(b=>span(a,b))));
let hulls=0,journeys=0,voices=0;
const makeLake=i=>{
  // Obstacle-free fixture for the navigator. The island and the shoals
  // themselves are exercised through the actual hull in kincheck.
  let input=[0,0],stop=false;
  const pos={},flow={pos,place(x,z,a,speed=0){
     Object.assign(pos,{x,z,a,speed,rate:0,lean:0});input=[0,0]
  },input(v){input=v},step(dt){
     pos.a-=input[1]*dt;
     pos.speed=input[0]*5.7;pos.x+=sin(pos.a)*pos.speed*dt;pos.z+=cos(pos.a)*pos.speed*dt
  },clear:()=>!stop};
  const route=lake.crossing(flow,{floor:()=>0,clear:()=>true},{free:()=>true});
  const pier=lake.piers[i];route.place(pier);
  const notes=[],book=oars.blank(),boat=crew(book,route,flow,pier,{play:(...a)=>notes.push(a)});
  const frame=(dt,t=0,h=0)=>{
    const v=boat.move(dt,1,t,h,false);
    boat.tick(dt,false,false,false);
    return v
  };
  return {route,notes,book,boat,frame,pier,pos,block:x=>{stop=x}}
};
for(const dt of [.016,.048,.09,.144]){
 for(const [from,to] of [[0,2],[2,0],[1,2],[2,1]]){
   const {boat,frame,book,pier,pos,route}=makeLake(from),q=boat.q;
   assert(boat.status().invite);
   assert(boat.press(to===0?'KeyE':'KeyF'));
   let forks=0;
   for(let t=0;t<90;t+=dt){
     const p={...pos},w={...q};
     const info=frame(dt);
     assert(clearance(pos,q)>2.775);
     assert(span(q,w)<7.63*dt,'boat speed '+span(q,w)/dt);
     assert(span(p,pos)<6.2*dt,'speed');
     hulls++;
     if(info==='arrived')break;
     assert(boat.joining);
     if(forks===2||boat.status().progress<(forks?.65:.21))continue;
     const mark={...pos},other={...q},s=route.travel;
     if(!forks)boat.press('KeyE');
     for(let n=0;n<1.77;n+=dt)frame(dt,1,n<.42?1:0);
     assert(boat.waiting&&!boat.joining);
     assert.equal(span(other,q),0);
     assert(span(pos,mark)>3);
     const keys=[];boat.prompt(keys,true,false,null,0,true);
     assert.equal(keys.filter(x=>x[0]==='KeyE').length,1);
     assert(keys.some(x=>x[1]==='跟上'));
     boat.press('KeyE');frame(dt);
     assert(boat.catching);
     if(!forks){boat.press('KeyE');frame(dt)}
     else frame(dt,-1,1);
     assert(!boat.catching&&boat.waiting);
     boat.press('KeyE');
     for(let n=0;n<12&&!boat.joining;n+=dt)frame(dt);
     assert(boat.joining&&!boat.waiting);
     assert(span(pos,mark)<.00001);assert.equal(route.travel,s);
     assert.equal(span(other,q),0);forks++
   }
   assert.equal(forks,2);
   assert.equal(boat.status().port,to);assert.equal(book.visited,1<<to);
   assert.equal(route.berth()?.i,to);
   boat.press('KeyX');assert(route.reverse());
   for(let n=0;n<120&&route.back;n+=dt)frame(dt);
   assert.equal(route.berth()?.i,from);
   assert(abs(pos.x-pier.u)<.0001&&abs(pos.z-pier.v)<.0001);
   journeys++
 }
 const {boat:q,route,frame,block}=makeLake(0);
 q.press('KeyF');
 for(let n=0;n<8;n+=dt)frame(dt);
 q.press('KeyE');q.press('KeyX');assert(route.reverse());
 assert(!q.waiting&&!q.joining);
 block(true);
 const anchor={...q.q};
 for(let n=0;n<4;n+=dt)frame(dt);
 assert.equal(span(q.q,anchor),0);
 block(false);frame(dt);
 assert(span(q.q,anchor)<dt*7.63);
 const c=makeLake(2);c.boat.press('KeyE');
 for(let n=0;n<11;n+=dt)c.frame(dt);
 for(let n=0;n<18;n+=dt)c.frame(dt,-1,0);
 assert(!c.boat.status().near&&!c.boat.waiting&&!c.boat.joining);
 for(let count=1;count<=9;count++){
    const log=[],book=oars.blank(),song=oars.rhythm(book,(yes,n)=>log.push([yes,n]));
    const taps=[0,112,753,201,303,114,470,202,900].slice(0,count);
    let t=0;
    for(const ms of taps){
       t+=ms/1000;
       assert(song.knock(t));assert(!song.knock(t+.045));
       assert(!song.recall(t,[0,180]));
    }
    let phrase='';
    for(let i=0;i<8;i+=dt){
      const v=song.tick(t+i,true);if(v)phrase=v
    }
    assert.equal(phrase,count===9?'nine':'first');
    assert(oars.valid(book));
    assert.deepEqual(book.voice,taps);
    assert.equal(book.shelter,count===9);
    assert.deepEqual(log.filter(([y])=>y).map(a=>a[1]),log.filter(([y])=>!y).map(a=>a[1]));
    assert(song.recall(t+10));song.tick(t+10,true);
    assert(song.knock(t+10.12));
    song.tick(t+10.9,false);
    assert.equal(song.signs(t+11),null);assert(!song.busy);
    assert.deepEqual(book.voice,taps);
    voices++
 }
}
for(const patch of [{visited:8},{visited:-1},{heard:true},{shelter:true},{rain:3},{who:1},
 {voice:[3]},{voice:[0,91]},{voice:[0,901]},{voice:[0,330.2]},{voice:[0,...Array(9).fill(130)]}]){
    assert(!oars.valid({...oars.blank(),...patch}))
}
console.log('PASS 并舟与原路返航',journeys,'次，离队重聚',journeys*2,'次，实测船距',hulls,'帧，复敲',voices,'段');
