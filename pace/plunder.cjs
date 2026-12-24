'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {allowed,lane,create,job,words,lookout,glimpse}=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/raiders.js','utf8')+'\nGardenPlunder');
const path=[[1,2],[2,2],[3,3],[5,3],[8,3]],task={x:5,z:3,i:3,approach:0};
assert(!lane(path,task,4,3));assert(!lane(path,task,7.5,2.9));assert(!lane(path,task,5,5));
assert(lane(path,task,5,6));assert(!lane(path,task,1.1,2.5));
const man={hp:1,atLoot:true,dir:1,x:1,z:2},point={dir:1,home:[1,2]};
assert.ok(allowed(man,3,point));
for(const [key,value] of Object.entries({hp:0,x:.51,z:2.23,atLoot:false,dir:1.39,alarm:true,alertUntil:4,searchTime:5,
   reload:.4,stun:.04,bash:.3,fire:1,warning:.04,move:.1,departure:2,pathIn:[[1,2]],approach:'waiting'}))
   assert(!allowed({...man,[key]:value},3,point),key);
for(const kind of ['bell','case'])for(const dt of [.016,.04,.078]){
  const controller=create(kind),s=controller.state;
  let hits=0,peak=0;
  const n=kind==='bell'?3.17:3.89;
  for(let t=0;t<12*n;t+=dt){
    if(controller.advance(dt,true))hits++;
    if(s.touch)assert(s.swing===1);
    peak=Math.max(peak,Math.abs(s.angle))
  }
  assert.equal(hits,12);assert.equal(s.hits,12);assert(peak>(kind==='bell'?.08:.43));
  for(let t=0;t<1.16;t+=dt)controller.advance(dt,true);
  for(let t=0;t<1;t+=dt)assert(!controller.advance(dt,false));
  assert.equal(s.breaks,1);assert(!s.touch&&!s.working&&s.swing===0&&Math.abs(s.angle)<.001)
}
console.log('砸钟与撬箱 · 撞点、停手、追声、路径留空和三档步长 72 次落击通过');


assert.equal(job(61,true),'tug');
assert.notEqual(job(61,false),'tug');
assert.equal(job(31,false),'scroll');assert.equal(job(43,false),'stare');
for(const dt of [.016,.04,.078])for(const [kind,span] of [['tug',3.8],['scroll',6.2],['stare',7.5]]){
  const controller=create(kind),s=controller.state;
  let changes=0,peak=0;
  for(let t=0;t<6*span;t+=dt){
    if(controller.advance(dt,true))changes++;
    assert.ok(s.bend>=0&&s.bend<1);
    peak=Math.max(peak,Math.abs(s.angle))
  }
  assert.equal(changes,6);assert.equal(s.hits,6);
  assert.ok(peak>.39&&words[kind].length>=2);
  for(let t=0;t<1;t+=dt)controller.advance(dt,true);
  assert.ok(s.touch);
  for(let t=0;t<2;t+=dt)assert.equal(controller.advance(dt,false),false);
  assert.ok(!s.working&&!s.touch&&s.breaks===1&&s.bend===0&&s.swing===0)
}
console.log('画轴、红绸与失神 · 三档步长 54 次换手与停下通过');

// He can only look up after bringing both hands clear of the object.
const vision=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/stealth.js','utf8')+'\nGardenVigil');
let turns=0,events=0;
for(const dt of [.007,.0167,.034,.052,.064,.093,.109])for(const kind of ['case','bell','scroll','stare','tug']){
 for(let idx=0;idx<3;idx++){
    const q=create(kind),e={...man,idx,role:'looting',watch:2.39,dist:9};
    const w={q,kind,e,actors:kind==='tug'?[e,{}]:[e]};
    let active=false,swings=0,last=-1,count=0,age=0;
    for(let t=0;t<38;t+=dt){
       const tick=lookout(w,dt,true);
       assert(tick>=0&&tick<dt+1e-9);
       const hit=q.advance(tick,true),m=q.state,a=e.lookBack;
       if(hit){swings++;events++}
       assert.equal(swings,m.hits);
       if(a){
          assert(!hit&&!m.touch&&m.swing<.02);
          assert.equal(tick,0);assert(w.pause===a);
          if(!active){
             assert(m.hits>0&&last!==m.hits);
             turns++;count++;last=m.hits;age=m.age;
             assert(Math.sign(a.reach)===(m.hits%3===2?-1:1));
          }
          assert.equal(age,m.age);
          assert(Math.abs(a.yaw)<=2.081&&Math.abs(a.face)<=1.021&&Math.abs(a.body)<=1.061&&a.rise>=0&&a.rise<=1);
          assert.equal(lookout(w,0,true),0);
       }
       active=!!a;
    }
    if(kind==='tug')assert.equal(count,0);
    else assert(count>=3&&Math.abs(count-swings)<=1,[dt,kind,idx,count,swings].join('.'));
    for(let t=0;t<9.5&&!e.lookBack;t+=dt)q.advance(lookout(w,dt,true),true);
    if(kind!=='tug')assert(e.lookBack);
    e.alarm=true;q.advance(lookout(w,dt,allowed(e,45,point)),false);
    assert(!e.lookBack&&!w.pause&&!q.state.touch&&!q.state.working);
 }
}
for(const dt of [.016,.034,.052,.064])for(let level=0;level<3;level++){
 for(const action of ['walk','halt','cover','hide','crouch','far','side']){
    const q=create('case'),e={...man,idx:1,watch:2.19,role:'looting',dist:action==='far'?15:9};
    const w={q,kind:'case',e};
    let fired=false;
    for(let t=0;t<4.6;t+=dt){
       q.advance(lookout(w,dt,true),true);
       const a=e.lookBack;
       if(!a)continue;
       const moving=action!=='halt'||a.time<.33;
       const dir=action==='side'?-1.14:1.14;
       const sees=vision.sees({d:e.dist,role:e.role,angle:dir-a.yaw,clear:action!=='cover'||a.time<.33,
          light:1,difficulty:level,exposed:action!=='crouch',hidden:action==='hide'});
       if(glimpse(e,dt,dir,sees,level,moving?1.5:0)){
          assert(a.time>=[.46,.36,.24][level]);fired=true;break
       }
    }
    assert.equal(fired,action==='walk',[dt,level,action].join(' '));
 }
 const g={dist:9,role:'looting',lookBack:{yaw:.63,rise:1}};
 assert(glimpse(g,dt,.16,true,level,0));
 assert(!glimpse(g,dt,.16,false,level,2));
 assert(glimpse({...g,dist:1},dt,1.7,true,level,0));
 assert(!glimpse({...g,dist:1},dt,1.7,false,level,0));
}
console.log('搜掠时抬头',turns,'次，手与物件接触',events,'次，七档步长，三档难度，走过、止步、退到廊后和低身均通过');

const drill=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/patrol.js','utf8')+'\nGardenPatrol');
const {back}=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/raiders.js','utf8')+'\nGardenPlunder',{GardenPatrol:drill});
for(const dt of [.011,.023,.048,.052,.071,.096])for(const side of [-1,1])for(const blocked of [0,4.2]){
   const e={x:.3,y:0,z:1.84,dir:0,role:'looting',home:[0,0],side,hp:100,blocked:0,dist:7,search:[.1,5],searchTime:0};
   let at=0,idle=0,watch=0;
   const nav={floor:()=>0,clear:()=>true,line:()=>true},streets={free:()=>at>=blocked};
   const p={x:0,z:7};
   function move(a,x,z,v,t,margin){return drill.walk(a,x,z,v,t,nav,streets,[a],p,margin,at)}
   for(;at<12;at+=dt){
     const {x,z}=e;
     if(!back(e,dt,at,move))break;
     const label=drill.activity(e,at);
     if(label==='张望'){watch++;assert.equal(e.move,0)}else assert.equal(label,'返回原处');
     const dx=e.x-x,dz=e.z-z,d=Math.hypot(dx,dz);
     if(!d){idle++;continue}
     assert(at>=blocked);
     assert(d<dt*1.741);
     assert((dx*Math.sin(e.dir)+dz*Math.cos(e.dir))/d>.85);
     assert.equal(e.strafe,0)
   }
   assert(idle>0&&at<12);assert.equal(!!watch,!!blocked);
   assert(Math.hypot(e.x,e.z)<=.155&&!e.returnToLoot);
   e.atLoot=true;assert.equal(drill.activity(e,at),'搜掠');
}
console.log('查过声响再走回原物，堵路时停步张望，六种步长、两侧共 24 次');
