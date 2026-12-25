'use strict';
// Look at the ground, ignore the map, walk around the end of the
// balustrade, and use the prompt. No waypoint or world-state writes.
const assert=require('node:assert/strict');
module.exports=function hoofprint(engine,api){
 const {nav}=engine;
 const {start,step,state,find,play,press,tap,pad,dt,look}=require('./roam.cjs').pilot(engine,api);
 const {hypot,abs,atan2,sin,cos,min,max}=Math;
 const text=k=>find('st'+k).textContent;
 function go(yes){
    if(pad)pad.steer(0,yes?-1:0);
    else{press('ShiftLeft',yes);press('KeyW',yes)}
 }
 function turn(x,z,pitch){
   const q=state(),a=atan2(x-q.p.x,q.p.z-z)-q.yaw,d=atan2(sin(a),cos(a));
   const clip=a=>max(-125,min(125,a));
   look(clip(d/.00255),pitch==null?0:clip((pitch-q.pitch)/.00226));
   return abs(d)
 }
 function face(z,pitch){
    for(let i=0;i<15;i++){turn(669,z,pitch);step()}
    return play(.38)
 }
 function walk(x,z){
    for(let i=0;i<7/dt;i++){
       const q=state();
       assert(q.mode==='play'&&q.navBlock<.91&&!q.fork&&!q.chart&&q.p.hp>0);
       if(q.tied||hypot(x-q.p.x,z-q.p.z)<.58)break;
       go(turn(x,z)<.36);step()
    }
    go(false);play(.21)
 }
 start();
 if(process.env.THIRD){tap('KeyV');play(.31)}
 go(true);play(22,q=>q.p.z<1158.16);go(false);
 play(11,q=>q.cleared);const north=play(1.37);
 assert(north.p.hp>0&&north.cleared&&!north.recognisedHorse&&!north.fork);
 const g=engine.scene.getObjectByName('御河北岸 · 右后掌').geometry.attributes.position;
 assert(g.count>10000);
 for(let i=0;i<g.count;i++){
    const x=g.getX(i),y=g.getY(i),z=g.getZ(i);
    const offset=y-nav.floor(x,z,y);
    assert(offset>.006&&offset<.022,'hoof '+[x,z,offset])
 }
 face(1166,.27);
 if(!state().crouch)tap('KeyC');
 const hidden=play(1.07);
 assert(hidden.crouch&&!hidden.recognisedHorse&&!hidden.hoofprint);
 assert.doesNotMatch(text('Goal'),/蹄印/);
 tap('KeyC');play(.5);
 const shown=face(1155,.47);
 assert(shown.hoofprint&&!shown.recognisedHorse);assert.match(text('Goal'),/蹄印/);
 tap('KeyC');const read=play(1.66);
 assert(read.recognisedHorse&&!read.fork&&!read.firstRide&&read.id===0);
 assert.match(text('Goal'),/往东/);assert.equal(text('Dist'),'');
 if(read.crouch)tap('KeyC');
 if(read.p.hp<70){press('KeyE',true);play(3.61);press('KeyE',false);play(.35)}
 const trail=[[673.6,1154.72],[681.6,1154.61],[688.6,1153.55],[694,1153.08],
    [704.1,1152.82],[713.6,1152.74],[716.98,1152.56],[717.68,1154]];
 for(const point of trail){
    walk(...point);
    if(state().tied)break
 }
 const tied=state();
 assert(tied.tied&&!tied.firstRide&&!tied.fork&&!tied.shotCount);
 assert.match(text('Goal'),/枣红/);
 assert.match(text('Prompt'),/解/);assert.equal(text('Dist'),'');
 tap('KeyE');const done=play(1.37);
 assert.equal(done.firstRide.from,0);assert(!done.firstRide.helped);
 assert(done.horse.owned&&!done.shotCount&&done.id===5&&!done.fork);
 const saved=JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
 assert.equal(saved.pack.firstRide.from,0);
 assert.equal(saved.pack.firstRide.helped,false);
 assert.doesNotMatch(JSON.stringify(saved),/shortPrint|foreprint|traceUntil/);
 console.log(pad?'竖屏':'键鼠','背向不触发，认出蹄印，绕过石栏解缰，未用地图、寻马或子弹。保存',saved.index)
};
