'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),{join}=require('node:path');
const get=(file,api)=>Function(readFileSync(join(__dirname,'../campaign',file+'.js'),'utf8')+';return '+api)();
const oars=get('answerboat','GardenOars'),piers=get('waters','GardenWaters.piers');
const skim=get('skipping','GardenSkipping');
let echoed=0,taps=0,miss=0,turns=0;
for(const pier of piers){
 const yaw=Math.atan2(pier.u-pier.x,pier.z-pier.v)+.43;
 for(const pitch of [.098,.21,.36,.07,-.23])for(const pull of [0,.38,.57,.94,1.21]){
   const start={x:pier.x+.39*Math.cos(yaw),y:1.07,z:pier.z+.39*Math.sin(yaw),a:yaw};
   const marks=skim.cast(start,pitch,pull,-.85,()=>true,()=>null).map(q=>q.end);
   const plan=oars.rippleKey(marks,pier);
   for(const dt of [.016,.033,.04,.064,.078]){
     const calls=[];
     let time=0,saved=null,stamp=0;
     const ear=oars.onBank((pan,n)=>calls.push({time,pan,n}));
     const began=ear.listen(marks,pier,pier,false);
     if(!plan){
       assert(!began);miss++;continue
     }
     assert(pier.i<3&&began&&oars.validRipple(plan.key));
     for(let i=0;i<650&&ear.status();i++){
        time+=dt;
        const token=ear.tick(dt,pier,yaw,pier,true,true);
        if(token){
           assert(!saved);saved=token;stamp=time;
           assert.equal(ear.status().taps,marks.length);
           assert(ear.status().heard)
        }
        if(time>stamp+.11&&saved)break
     }
     assert.equal(calls.length,marks.length);assert.deepEqual(saved,plan.key);
     let due=plan.delay;
     const path=q=>q.t+Math.hypot(q.x-plan.ear.x,q.z-plan.ear.z)/343;
     for(let i=0;i<calls.length;i++){
       const {time,n,pan}=calls[i];
       assert.equal(n,i);assert(Math.abs(pan)<=.92);
       if(i)assert.equal(saved[i],Math.round(1000*(path(marks[i])-path(marks[i-1]))));
       due+=saved[i]/1000;
       assert(time>=due-1e-9&&time<due+dt+1e-9);taps++;
     }
     assert(Math.abs(ear.crew().mother-(time-stamp))<1e-9);
     ear.tick(dt,pier,yaw,pier,false,true);
     assert(!ear.status()&&!ear.crew());
     ear.listen(marks,pier,pier,false);ear.tick(dt,{x:5,z:18},yaw,pier,true,true);
     assert(!ear.status());
     for(const sign of [1,-1]){
       const side=oars.onBank(pan=>{assert(pan*sign>.78);turns++});
       const h=Math.atan2(plan.ear.x-pier.x,pier.z-plan.ear.z)-sign*Math.PI/2;
       side.listen(marks,pier,pier,false);
       for(let j=0;j*dt<1;j++)side.tick(dt,pier,h,pier,true,true)
     }
     echoed++
   }
 }
}
assert(!oars.validRipple([0,1036])&&!oars.validRipple([0,-36])&&!oars.validRipple([0]));
assert(!oars.validRipple(['0',350])&&!oars.validRipple([0,244.22])&&!oars.validRipple([0,1]));
const point=oars.slip(0),pier=piers[0],beat=(t,offset=0)=>({...point,x:point.x+offset,t});
for(const group of [
 [],[beat(0)],Array.from({length:10},(_,n)=>beat(.2*n)),[beat(0),beat(.35,57.01)],
 [beat(.5),beat(.4)],[beat(0),beat(.091)],[beat(0),beat(.901)],
 [beat(0),{...beat(.23),stop:'hull'}],[beat(0),beat(Infinity)],[null,beat(1)]
])assert.equal(oars.rippleKey(group,pier),null);
const close=[beat(.12),beat(.44),beat(.65)];
assert(!oars.rippleKey(close,{}));
for(const mode of ['move','dock','noise'])for(const end of [.1,.62,.93]){
 let called=0;
 const e=oars.onBank(()=>called++);
 const away=beat(0,28.1);
 assert(!e.listen(close,pier,away,null));
 assert(e.listen(close,pier,point,null));
 for(let i=0;i<end*100;i++)assert(!e.tick(.01,point,0,pier,true,true));
 const before=called;
 assert(!e.tick(.01,mode==='move'?away:point,0,mode==='dock'?piers[1]:pier,mode!=='noise',true));
 assert(!e.status()&&!e.beats);
 for(let i=0;i<128;i++)assert(!e.tick(.04,point,0,pier,true,true));
 assert.equal(called,before);
 assert(e.listen(close,pier,point,null));
 for(let i=0;i<32;i++)e.tick(.04,point,0,pier,true,false);
 assert(e.status().heard&&called===before+3);
 assert(!e.words)
}
assert(echoed>189&&miss>=375&&taps>920&&turns>=echoed*2);
console.log('隔水应声',echoed,'次，竹筷',taps,'响，听不到',miss,'次，转身辨左右',turns,'次');
