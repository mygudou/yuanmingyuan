'use strict';
const assert=require('node:assert/strict');
const source=['patrol','filecover'].map(k=>require('node:fs').readFileSync(__dirname+'/../campaign/'+k+'.js','utf8')).join('\n');
const cover=Function(source+';return makeFileCover')();
const {PI,sin,cos,abs,max,hypot}=Math;
let exchange=0,missing=0,broken=0,held=0;
function setup(k,side){
 const h=k*PI/16,c=cos(h),s=sin(h);
 const pos=(x,z)=>({x:700+x*c+z*s,z:300-x*s+z*c});
 const p=pos(0,17);
 const guard=(x,id)=>({...pos(x,0),dir:h,hp:100,number:id,trigger:-.1,dist:17,alarm:true,clear:true,
    street:{moving:true,opened:true}});
 const first=guard(-3.5*side,0),next=guard(3.5*side,2),third=guard(1.2*side,4);
 first.reload=7.5;next.order='support';third.order='flank';
 const group=[first,next,third];
 const engine=cover(),lines=[];
 const say=(e,answer)=>lines.push([e.number,answer]);
 let open=true,see=true;
 const sight=()=>open;
 const begin=()=>engine.begin(first,group,p,10,sight,e=>e.clear);
 const tick=(sec,dt)=>engine.tick(group,p,10+sec,dt,sight,()=>see,say);
 return {first,next,third,p,h,group,engine,lines,begin,tick,occlude:()=>open=false,hide:()=>{see=false;next.clear=false}}
}
for(let k=0;k<32;k++)for(const side of [1,-1])for(const dt of [.016,.032,.04,.064,.078]){
  const {engine,group,first,next,third,p,h,tick,begin,hide,lines}=setup(k,side);
  const initial={...p};
  begin();assert(engine.status(10));
  let a=0,b=0,nod=0,mouth=0,reply=0,answered=0;
  for(let i=1;i*dt<1.32;i++){
    const t=i*dt;tick(t,dt);const q=engine.status(10+t);
    a=max(a,q.look*side);b=max(b,-q.glance*side);nod=max(nod,q.nod);
    mouth=max(mouth,q.callerJaw);reply=max(reply,q.replyJaw);
    if(q.accepted&&!answered)answered=t;
    assert.equal(next.dir,h);assert.equal(first.dir,h);assert(!engine.preferred(third,10+t));
    assert.equal(engine.preferred(next,10+t),q.accepted)
  }
  assert(a>.63&&b>.63&&nod>.081&&mouth>.87&&reply>.86);
  assert(answered>=.91-1e-8&&answered<.91+dt+1e-6);
  assert.deepEqual(lines,[[0,false],[2,true]]);exchange++;
  hide();p.x+=38;p.z-=24;
  const x=next.x,z=next.z;
  for(let i=1;i*dt<1.41;i++){
    const t=1.32+i*dt;
    tick(t,dt);assert(engine.hold(next,10+t,dt));
    const q=engine.status(10+t);
    assert.deepEqual(q.spot,initial);
    assert(!engine.hold(third,10+t,dt));
    assert.equal(next.x,x);assert.equal(next.z,z);
    assert(!next.move&&!next.strafe);held++
  }
  assert(!engine.hold(next,13.2,dt));
  assert(abs(Math.sin(next.dir-Math.atan2(initial.x-x,initial.z-z)))<.01);
  engine.reset();assert.equal(engine.status(20),null);
  for(const stop of ['wall','fall','reloading','duck','buddy','crowd','stun','vanish','flag','charge']){
    for(const stage of [0,1]){
       const a=setup(k,side);a.group.pop();
       if(stage){a.begin();a.tick(.21,dt);assert.equal(a.lines.length,1)}
       switch(stop){
         case 'wall':a.occlude();break;
         case 'fall':a.first.hp=0;break;
         case 'reloading':a.next.reload=5;break;
         case 'duck':a.next.duck={};break;
         case 'buddy':a.first.buddy={};break;
         case 'crowd':a.next.dist=2.8;break;
         case 'stun':a.next.stun=.48;break;
         case 'vanish':a.group.pop();break;
         case 'flag':a.next.signal={};break;
         case 'charge':a.next.bash=.03;break;
       }
       if(!stage)a.begin();
       a.tick(.22,dt);a.tick(1,dt);
       assert.equal(a.engine.status(11),null,stop);assert.equal(a.lines.length,stage,stop);
       if(stage)broken++;else missing++
    }
  }
}
for(let k=-5;k<=5;k++)for(const d of [1,-1]){
  const a=k*2*PI;
  const side=d<0?'左':'右';
  const stage=cover();
  assert.equal(stage.side(a+d*.115,'前头'),side+'前');
  assert.equal(stage.side(a+PI-d*.15,'身后'),side+'后');
  assert.equal(stage.side(a+d*.035,'前头'),'前头');
  assert.equal(stage.side(a+d*PI/2,side+'边'),side+'边')
}
console.log('换手',exchange,'次，保持原处',held,'帧，不开口',missing,'次，没接上',broken,'次')
