'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/../campaign/mercy.js','utf8');
const [make,mercy]=new Function(src+'\nreturn [makeGardenIntercession,GardenMercy]')();
const point=(x,y,z)=>({x,y,z});
const {PI,sin,cos,hypot}=Math;
function setup(k,side,dt,mode){
  const heading=k*PI/8;
  function guard(id,x,z){
     const a=point(x*cos(heading)+z*sin(heading),0,z*cos(heading)-x*sin(heading));
     return {...a,hp:100,alarm:true,clear:true,number:id,dir:heading,dist:6,
        unit:{french:false},reload:0,trigger:2,shot:0}
  }
  const a=guard(4,0,0),b=guard(0,side*4.6,1.9);
  b.dir-=side*.71;
  Object.assign(a,{doubt:.67,reload:6,fired:9,askingHand:{tip:point(a.x,1.46,a.z),shot:9,at:10}});
  const group=[a,b],calls=[];
  let reads=0,level=1;
  const engine=make(point,(eye,hand)=>{
     assert(hand===a.askingHand.tip);
     assert(Math.abs(eye.y-1.63)<.001);
     assert(hypot(eye.x-b.x,eye.z-b.z)<.001);
     reads++;
     return mode!=='screen'
  },(o,reply,mate)=>calls.push([o.number,reply,mate?.number]));
  switch(mode){
    case 'aimed': b.warning=.2;b.trigger=.2;b.sighted=point(3,1.4,5);break;
    case 'lock': b.warning=.23;b.trigger=.23;break;
    case 'look': b.warning=1.32;b.trigger=1.32;break;
    case 'rear': b.dir=Math.atan2(b.x-a.x,b.z-a.z);break;
    case 'far': b.x+=18;break;
    case 'low': a.askingHand.tip.y=1.16;break;
    case 'stale': a.askingHand.at=9;break;
    case 'old': a.askingHand.shot=8;break;
    case 'hard': level=2;break;
    case 'easy': level=0;break;
  }
  let nodded=0,stop=0,loud=0,held=0;
  const tick=(t,target=a,fire=-10,allow=true)=>{
     if(mode!=='stale')a.askingHand.at=10+t-.008;
     a.doubt=.67+t;
     engine.tick(group,target,level,10+t,dt,fire,allow);
     assert(Math.abs(b.peerYaw||0)<.981);
     if(b.checkFire){
        held++;if(!stop)stop=t;assert(reads>0)
     }
     if(b.peerNod>.13)nodded++;
     if(a.peerJaw>.62)loud++;
     return engine.report()
  };
  for(let i=0;i*dt<1.48;i++)tick(i*dt);
  const never=['aimed','lock','far','hard'].includes(mode);
  if(never){
     assert.equal(calls.length,0);assert(!held&&!reads);return
  }
  assert(loud);assert.equal(calls[0][1],false);
  if(['low','stale','old','rear','screen'].includes(mode)){
     assert(!held&&calls.length===1,mode);
     if(mode==='screen')assert(reads>0);
     return
  }
  assert(held>0&&stop>.17&&stop<.7&&nodded>0,mode);
  assert.deepEqual(calls,[[4,false,0],[0,true,4]]);
  assert.deepEqual([...engine.report().waiting],[0]);
  if(mode==='given'){
     a.hp=0;a.disarmed=true;a.departure=11.48;
     assert(tick(1.55,null));assert(b.checkFire);
     b.tarry={yielded:4};tick(1.62,null);assert(!b.checkFire)
  }else if(mode==='fire'){
     assert(!tick(1.49,a,11.49));assert(!b.checkFire)
  }else if(mode==='turn'){
     assert(!tick(1.5,b));assert(!b.checkFire);
     // It is still the same cartridge and the same raised hand.
     a.doubt=.69;engine.tick(group,a,level,19,dt,-10,true);
     assert(!b.checkFire&&calls.length===2)
  }else if(mode==='strike'){
     b.stun=.4;tick(1.5);assert(!b.checkFire)
  }else if(mode==='lost'){
     a.clear=false;assert(!tick(1.5));assert(!b.checkFire)
  }else if(mode==='change'){
     a.fired=11;assert(!tick(1.5));assert(!b.checkFire)
  }else if(mode==='clear'){
     engine.clear(group);
     assert(!a.truce);
     mercy.reload(a,.71);mercy.reload(a,.71);
     assert(a.reload<6);
  }else{
     const until=engine.report().until;
     assert(until>=(level===0?17.33:15.58)&&until<=(level===0?17.41:15.66));
     const before=a.reload;
     for(let t=1.48;t+10<until-.001;t+=dt){
        assert(tick(t));
        assert(b.checkFire);
        assert(mercy.answering(a,level)&&!mercy.answering(a,2));
        mercy.reload(a,dt);
        assert.equal(a.reload,before);
        assert.equal(calls.length,2)
     }
     assert(!tick(until-10+.0001));assert(!b.checkFire);
     assert(!a.truce&&!mercy.answering(a,level));
     mercy.reload(a,.691);mercy.reload(a,.691);
     assert(a.reload<before);
     a.doubt=.7;tick(until-10+.48);assert(!b.checkFire&&calls.length===2)
  }
  engine.clear(group);assert(!a.truce);
  assert(!engine.report()&&!b.peerYaw&&!b.peerNod&&!a.peerJaw)
}
const modes=['aimed','lock','look','rear','far','low','stale','old','hard','easy','screen',
             'given','fire','turn','strike','lost','change','through','clear'];
let count=0;
for(const k of Array.from({length:16},(_,i)=>i))for(const side of [-1,1]){
   for(const dt of [1/15,1/25,1/60,1/120])for(const mode of modes){
      setup(k,side,dt,mode);count++
   }
}
console.log('先别打',count,'组，看手、呼名、回话、瞄定、视线、易位、扣扳机、换装、答应后等待与收枪');
