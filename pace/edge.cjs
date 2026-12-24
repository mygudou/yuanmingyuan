'use strict';
// Rotate a real guard and both lowered and intact barricades. A post
// has one alternative, even with two impacts before the guard moves.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=['streets','patrol','ranks'].map(f=>fs.readFileSync(__dirname+'/../campaign/'+f+'.js','utf8')).join('\n');
const {street,drill,ranks}=vm.runInNewContext(src+'\n;({street:makeStreets,drill:GardenPatrol,ranks:GardenRanks})');
const {hypot,abs,cos,sin,atan2,PI}=Math;
const T={Group:class{}};
const configs=['open','reload','busy','block','cross','steps','post','veranda','fallen','player','other','late','off','away','running','atStep','ready'];
let count=0,moved=0,turns=0,retreats=0,maxYaw=0;
for(const side of [1,-1])for(let j=0;j<8;j++)for(const dt of [1/60,.04,.064])for(const why of configs){
 const yaw=j*PI/4,s=sin(yaw),c=cos(yaw),Y=1.82;
 const at=(u,v,y=0)=>({x:47+u*c*side+v*s,z:31-u*s*side+v*c,y:Y+y});
 const halt=at(1.32,-.98),p=at(-2,13);
 const nav={line:()=>why!=='block',floor:()=>why==='steps'?Y+.28:Y,clear:()=>true,
   cameraReach:(a,b)=>why==='post'?2:hypot(b.x-a.x,b.z-a.z)};
 const world=street(T,{add(){}},nav,[],{step:()=>true,reach:(a,b,len)=>why==='veranda'?3:len});
 const board={...at(0,0,.8),h:.815,w:.58,d:.41,s,c};
 const crate={...at(-.93,0,.35),h:.38,w:.34,d:.38,s,c};
 const home=at(-.98,-.98);
 const q={...at(0,0),side,s,c,parts:[board,crate],hide:at(-.07,-.98),px:home.x,pz:home.z,py:Y,
   fell:why==='fallen',player:why==='player'};
 world.place(board);world.place(crate);world.frames.push(q);
 const post={q,wait:.08,opened:false,range:17,shots:0,hidden:0};
 const e={...q.hide,street:post,hp:1,idx:0,pattern:1,dir:yaw,reload:0,fire:0,blocked:0,cover:1};
 const foes=[e];
 if(why==='busy')foes.push({...halt,hp:1});
 if(why==='away')foes.push({...at(4,-3),hp:1,bound:halt});
 if(why==='cross')foes.push({...at(1,-6),hp:1,warning:1,sighted:at(1,7)});
 if(why==='reload')Object.assign(e,{...home,reload:2.4,clear:true}),post.opened=true;
 if(why==='running')post.moving=true;
 if(why==='atStep'||why==='ready'){
   Object.assign(e,home,{clear:true,warning:why==='ready'?.23:0});
   post.opened=true
 }
 const chip=why==='other'?at(4,1):why==='off'?at(.78,.38,1.14):at(.38,.41,1.14);
 assert.equal(world.woodAt(chip),!['other','off'].includes(why));
 world.rattle(chip,foes);
 const hit=!['fallen','other','off','player'].includes(why);
 assert.equal(!!post.chip,hit);
 if(why==='ready'){
    assert(post.opened&&!post.flushed&&e.warning>.2);
    count++;continue
 }
 if(why==='atStep')assert(!post.opened&&post.flushed&&post.returning&&!e.clear);
 let clock=0,watch=0,strafe=0;
 const walk=(e,x,z,v,t,r)=>drill.walk(e,x,z,v,t,nav,world,foes,p,r,clock);
 for(let n=0;n*dt<8;n++){
    clock+=dt;
    const a={...e};
    assert(world.update(e,dt,p,foes,clock,walk),why);
    assert(e.street,'unexpected abandonment '+why);
    if(post.lookAcross){
       watch+=dt;
       assert(hypot(e.x-a.x,e.z-a.z)<1e-8);
       if(why==='late'&&watch>.26&&foes.length===1)foes.push({...halt,hp:1})
    }
    if(hit)world.rattle(chip,foes);
    const d=hypot(e.x-a.x,e.z-a.z);
    if(d>1e-7){
      const theta=atan2(e.x-a.x,e.z-a.z)-e.dir;
      const off=abs(atan2(sin(theta),cos(theta)));
      assert(off<.201&&d<dt*2.05,why+' '+off);
      maxYaw=Math.max(maxYaw,off);moved++;
      assert.equal(e.strafe,0);
      if(post.returning)retreats++;
      if(e.move>.1)strafe+=d
    }
    if(post.opened)break
 }
 assert(post.opened&&strafe>.74,why);
 const crossed=['open','reload','running','atStep'].includes(why);
 assert.equal(!!post.other,crossed,why);
 const dest=crossed?halt:home;
 assert(hypot(e.x-dest.x,e.z-dest.z)<.14);
 if(crossed||why==='late'){assert(watch>=.42&&watch<.55);turns++}
 else assert(!watch);
 count++
}
console.log('换边',count,'组，先转身',turns,'次，迈步',moved,'帧，退回',retreats,'帧，步向和身体最大夹角',+(maxYaw*180/PI).toFixed(1),'度')


// Real event order: the signal is issued during the AI tick. A hit
// reaches the panel only after that tick. A spoken warning can reach
// the other man, but an unfinished one cannot be heard retrospectively.
let saved=0,late=0,lowest=10,latest=0;
for(const step of [1/90,1/60,.0333,.04,.052,.064,.106])for(let j=0;j<12;j++)for(const side of [1,-1]){
  const yaw=j*PI/6,s=sin(yaw),c=cos(yaw),Y=1.82;
  const at=(u,v,y=0)=>({x:47+u*c*side+v*s,z:31-u*s*side+v*c,y:Y+y});
  const nav={line:()=>true,floor:()=>Y,clear:()=>true,cameraReach:(a,b)=>hypot(b.x-a.x,b.z-a.z)};
  for(const stamp of [.32,.65,1.04,1.42]){
    const world=street(T,{add(){}},nav,[],{step:()=>true,reach:(a,b,len)=>len});
    const wood={...at(0,0,.8),h:.815,w:.58,d:.41,s,c};
    const block={...at(-.93,0,.35),h:.38,w:.34,d:.38,s,c};
    const from=at(-.98,-.98),home=at(-.07,-.98),p=at(-2,13);
    const q={...at(0,0),side,s,c,parts:[wood,block],hide:home,px:from.x,pz:from.z,py:Y};
    const f={q,wait:0,opened:true,range:22,shots:0,hidden:0};
    world.place(wood);world.place(block);world.frames.push(q);
    const man=(number,t,d)=>({...t,dir:d,number,hp:100,trigger:1.45,pattern:1,cover:0,reload:0,fire:0,blocked:0});
    const e=man(1,from,yaw);e.street=f;
    const mate=man(2,at(-6.7,-1.2),yaw+side*PI/2);
    const lost=man(0,at(-1.4,.75),yaw);lost.hp=0;
    const team=[lost,e,mate],hit=at(.32,.41,1.32);
    ranks.broken(team,lost,0,()=>true,false);
    const end=e.ranks.until;
    let now=0,called=0,atHit,behind=0,launch=0,down=0,bent=0;
    const walk=(h,x,z,v,t,r)=>drill.walk(h,x,z,v,t,nav,world,team,p,r,now);
    for(;now<8;now+=step){
      ranks.signal(team,now,()=>true,o=>{called++;assert.equal(o,e)});
      const before={x:e.x,z:e.z,dir:e.dir},paused=ranks.turn(e,step,now,drill);
      ranks.turn(mate,step,now,drill);
      if(!paused&&atHit!=null)assert(world.update(e,step,p,team,now,walk));
      if(atHit==null&&now>=stamp){
        const shaken=world.rattle(hit,team);assert.equal(shaken,e);
        ranks.splinter(shaken,now);atHit=now;
        assert(f.flushed&&f.returning&&f.collect>0);
        assert.equal(e.ranks.dipped,now);
        assert(!f.brake&&abs(f.collect+e.ranks.until-end-.45)<1e-7);
        if(called)late++;else saved++
      }else if(atHit!=null){
        assert.equal(world.rattle(hit,team),undefined);
        if(paused){
          const job=ranks.gesture(e,now);
          assert.equal(ranks.label(e,now),'低头收手');
          assert(abs(job.yaw)<=.62&&abs(job.gaze)<=.65);
          assert(now-atHit<=.311);down++;if(e.stoop>.41)bent++
        }
        if(!behind&&!f.returning){
          behind=now;assert(hypot(e.x-home.x,e.z-home.z)<.142)
        }
        if(!launch&&f.moving){
          launch=now;assert(behind&&launch>=end&&f.other&&!f.collect)
        }
        const d=hypot(e.x-before.x,e.z-before.z);
        if(d>.0001){
          const a=atan2(e.x-before.x,e.z-before.z)-e.dir;
          assert(abs(atan2(sin(a),cos(a)))<.202&&d<=step*2.05);
          assert(!paused&&!e.strafe)
        }
        if(f.opened)break
      }
    }
    assert(f.opened&&behind&&launch&&bent&&down);
    assert.equal(called,Number(stamp>.42));
    assert.equal(e.hp,100);assert.equal(mate.hp,100);
    lowest=Math.min(lowest,launch-atHit);latest=Math.max(latest,behind-atHit)
  }
}
console.log('近板飞屑',saved+late,'次，未喊出',saved,'传出后收手',late,'最慢进掩体',latest.toFixed(3),'再次出掩体至少等',lowest.toFixed(3));
