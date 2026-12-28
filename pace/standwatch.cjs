'use strict';
// No alarm, no shared player target. The high barricade is solid even
// when both sentries are facing exactly down their own lanes.
const fs=require('node:fs'),assert=require('node:assert/strict');
const text=name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
const [build,patrol]=new Function(text('patrol')+'\n'+text('streets')+
 '\nreturn [makeStreets,GardenPatrol]')();
let tests=0,frames=0,looked=0,checked=0;
for(const [k,dt] of [.016,.04,.064,.091].entries())for(let i=0;i<6;i++)
for(const why of ['watch','backwards','blind','away','wall','smoke','single','open','call']){
  const theta=i*Math.PI/3+k*.173;
  const [s,c]=[Math.sin(theta),Math.cos(theta)];
  const spot=(u,v,y=0)=>({x:669+c*u+s*v,z:1185-s*u+c*v,y});
  const world=build({Group:class{}},{add(){}},{floor:()=>0},[],{});
  const team=[-1,1].map((side,id)=>{
     const high={...spot(4.48*side,.98,.78),w:.58,d:.41,h:.81,s,c};
     const low={...spot(3.55*side,.98,.35),w:.34,d:.38,h:.38,s,c};
     world.place(high);world.place(low);
     const pos=spot(4.41*side,0);
     const q={s,c,idx:id,kind:id?1:3,parts:[high,low],side,hide:pos,px:pos.x,pz:pos.z,fell:why==='open'&&!id};
     return {...pos,idx:id,number:id*2,hp:100,dir:theta,cover:1,pattern:1.75*id,
       alertUntil:0,searchTime:0,street:{q,shots:0,opened:false,range:22,wait:.08}}
  });
  if(why==='single')team.pop();
  const old=team.map(e=>[e.x,e.y,e.z]);
  const prev=team.map(()=>({arm:0,lock:0,yaw:0,phase:''}));
  const masks=team.map(()=>({arm:0,lock:0}));
  const block=()=>{throw Error('尚未接警不应走出掩体')};
  for(let t=0;t<(why==='watch'||why==='backwards'?18:7);t+=dt){
    const now=17+t,open=(a,b)=>{
       const across=Math.hypot(a.x-b.x,a.z-b.z)>3;
       if(why==='wall'&&across||why==='blind'&&!across||why==='smoke'&&t>3.32)return false;
       return true
    };
    const p=spot(7*Math.sin(t),why==='backwards'?-48:49);
    if(why==='away'&&t>3.47)team[0].hp=0;
    if(why==='call'&&t>3.47)team[0].alertUntil=48;
    const order=i%2?team.slice().reverse():team;
    for(const e of order){
       if(!e.hp)continue;
       const j=e.idx;
       assert(world.update(e,dt,p,team,now,block,null,open));
       const note=patrol.look(e,null,now);
       const arm=note?.shade||0,yaw=note?.yaw||0,lock=note?.lockCheck||0;
       assert(Math.abs(arm-prev[j].arm)<=5.03*dt+.000001);
       assert(Math.abs(lock-prev[j].lock)<=5.03*dt+.000001);
       assert(Math.abs(yaw-prev[j].yaw)<=4.5*dt+.000001);
       assert(arm>=0&&lock>=0&&arm<=1&&lock<=1&&!e.signal);
       assert(e.x===old[j][0]&&e.y===old[j][1]&&e.z===old[j][2]&&Math.abs(e.dir-theta)<1e-10);
       if(arm>.9){
          assert(yaw*e.street.q.side<-.69);
          if(why==='watch')assert.equal(patrol.activity(e,now),'望着缺口');
          masks[j].arm++;looked++
       }
       if(lock>.9){
          assert(!arm&&yaw<-.32);
          assert(!['wall','blind','single','open'].includes(why));
          if(why==='watch'||why==='backwards'){
             const other=team[1-j].street.duty;
             assert(other.look>.56&&other.lock===0);
             assert.equal(patrol.activity(e,now),'查看枪机')
          }
          masks[j].lock++;checked++
       }
       if(why==='blind')assert(!arm&&!lock);
       if(t>4.24&&['away','call','smoke'].includes(why))assert(!lock);
       if(t>4.24&&why==='smoke')assert(!arm);
       Object.assign(prev[j],{arm,lock,yaw});frames++
    }
  }
  if(['watch','backwards'].includes(why))for(const m of masks)assert(m.arm&&m.lock);
  for(const e of team)assert(!patrol.look(e,null,99));
  tests++
}
console.log('轮流守岗',tests,'组，观察',frames,'帧，抬手',looked,'帧，查看枪机',checked,'帧。看不到守岗同伴不低头。')
