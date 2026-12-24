'use strict';
// The journey may be watched, followed, resumed or allowed to finish
// off screen. The real figures, ground and inputs run in teawalk.cjs.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const load=file=>fs.readFileSync(__dirname+'/../campaign/'+file+'.js','utf8');
const text=load('tinker').replace('walker=equip()',
  'walker={root:{visible:false,rotation:{},position:{set(){}}},man:{head:{rotation:{x:0}},size:1,pose(){}},tap(){}}');
const {road,t}=vm.runInNewContext(text+'\n'+load('tea')+'\n;({road:GardenTinker,t:GardenTea})');
const {ready,length,back,done,at,point,valid,away,here,settled,started,home,advance,passage,location,create}=road;
const [lu,lake,bend]=t.stands;
const blank={visited:5,bowl:3,rounds:13};
assert(t.valid(blank)&&!started(blank));
const promise=t.next(lake,blank,'drink');
assert(valid(promise)&&promise.visit===ready);assert(!away(promise));assert.match(t.answer(lake,promise),/收摊/);
assert.equal(t.next(lake,promise,'talk').visit,ready);
for(const q of [t.blank(),{visited:4,bowl:1,rounds:0},{visited:7,bowl:2,rounds:0},
     {visited:7,bowl:4,rounds:16}])assert(!started(t.next(lake,q,'drink')));
const future=[NaN,Infinity,null,undefined,'1',ready-.001,done+.01,[],{},true,-1e12];
for(const visit of future)assert(!t.valid({...promise,visit}),'invalid visit accepted');
for(const changes of [{extra:1},{bowl:4},{bowl:2},{bowl:1},{bowl:0},{visited:5},{rounds:-1}])
   assert(!t.valid({...promise,...changes}));
const frame={ride:false,quiet:true,hear:true,shot:false,aim:false,yaw:0};
const level={floor:()=>0,clear:()=>true,line:()=>true};
const streets={free:()=>true};
const d=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const actor=()=>create({},null,level,streets,null);
const restore=q=>{const s=JSON.parse(JSON.stringify(q));assert(t.valid(s));return s};
let tickCount=0,visits=0;
const around={x:745.8,z:1163.99};
for(const dt of [1/90,.025,1/30,.04,.053,.064,.08,.1]){
  for(const keep of [false,true]){
    const reader=actor();
    let q=restore(promise),time=0;
    const follow=(p,onHorse=false)=>{
       const a=point(at(q));
       reader.tick(p,time,dt,q,onHorse?{...frame,ride:true}:frame,null,null);
       time+=dt;tickCount++;
       const b=point(at(q)),gap=d(a,b);
       assert(gap<=dt*1.761+.0001,'nearby walking speed '+gap);
       if(gap>.001){
          const heading=Math.atan2(b.x-a.x,b.z-a.z);
          assert(Math.cos(heading-reader.status(q).dir)>.39,'walking sideways '+at(q))
       }
       if(tickCount%337===0)q=restore(q)
    };
    while(!here(q)&&time<740){
       const a=point(at(q));
       if(length-at(q)<30)follow(around,true);
       else follow({x:a.x+7,z:a.z+2})
    }
    assert(here(q)&&settled(q)&&away(q),'arrive '+q.visit);
    assert.equal(t.offer(lu,q,true,keep).act,keep?'turn':'patch');
    assert.equal(t.offer(lake,q,false).order,'自斟');
    assert.match(t.offer(lake,q,true).order,/字条/);
    follow(around,true);assert(here(q));
    q=restore(t.next(lu,q,keep?'turn':'patch'));
    assert.equal(q.bowl,keep?3:4);
    assert.equal(t.next(lu,q,'patch'),null);
    assert.equal(t.next(lu,q,'turn'),null);
    assert.match(t.account(q,false).line,keep?/笑了/:/锔/);
    assert.equal(t.next(lake,q,'drink').visit,q.visit);
    while(!home(q)&&time<1450){
       const b=point(at(q));
       if(length-at(q)<28)follow(around,true);
       else follow({x:b.x-8,z:b.z+2})
    }
    assert(home(q)&&!away(q)&&!location(q),'return '+q.visit);visits++;
    assert.equal(t.next(lake,q,'drink').visit,done);
    assert(t.valid(restore(q)))
  }
}
const q=restore(promise);
passage(q,lake,{x:lake.x-50,z:lake.z});assert.equal(q.visit,ready);
passage(q,lake,lu);assert(here(q));passage(q,lu,lake);assert(here(q));
const no=restore(t.next(lu,q,'turn'));passage(no,lu,lake);assert(home(no));
const obstacle={...promise,visit:34};
const there=point(34.8),m=actor();let calls=0;
for(let j=0;j<80;j++)if(m.tick(there,j/20,.05,obstacle,frame,null,null))calls++;
assert.equal(obstacle.visit,34);assert.equal(calls,1);
const hereNow=point(34);hereNow.x+=3;
m.tick(hereNow,4,.05,obstacle,{...frame,shot:true},null,null);
assert.equal(obstacle.visit,34);assert(m.status(obstacle).alarm>0);
for(let j=0;j<42;j++)m.tick(hereNow,j/10+4,.1,obstacle,frame,null,null);
assert(obstacle.visit>34);m.close();
const lost=restore(promise);
for(let j=0;j<2100;j++){
 m.tick({x:100,z:80},j*.1,.1,lost,frame,null,null);
 assert(!m.status(lost).visible)
}
assert(here(lost));
console.log('铜匠',visits,'次往返',tickCount,'帧，前往、返程、停步借道、惊惧、两种碗、换起点和旧档均通过');
