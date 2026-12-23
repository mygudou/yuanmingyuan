'use strict';
// Observe the very actors already at the stone. All movement including
// obstruction comes from the player's normal keyboard or touch inputs.
const assert=require('node:assert/strict');
module.exports=function exitCourt(engine,pilot,route){
 const {story,scene,nav}=engine;
 const {state,press,tap,look,step,play,dt,pad}=pilot;
 const pile=scene.getObjectByName('弃刀的守门人');
 const guard=scene.getObjectByName('行军 · 侍卫');
 const man=pile.children.filter(g=>g.userData.storyFoot)[1];
 const board=scene.getObjectByName('墙下 · 巷战');
 const print=()=>scene.getObjectByName('石上湿痕 · 一只鞋拖着走');
 const before=state();
 assert.equal(board.children.length,4);
 assert.equal(print(),undefined);
 assert(pile.visible&&guard&&man);
 const project=g=>g.localToWorld(g.position.clone().set(0,.921,0));
 let p=project(man),q=project(guard),last=0,marched=0,age=0,sawWait=0,near=Infinity;
 let peak=0,crowd=Infinity,afterPause=false,previous,brim=0,words=0;
 const tag=pad?'触屏':'键鼠',cross=route===1204,full=route!==1209;
 const detail=process.env.BONES?[]:null;
 const joints=[];
 function observe(g,i){
    const plant=g.userData.storyFoot;
    g.userData.storyFoot=(s,l,pole)=>{
      plant(s,l,pole);joints[i*2+(s>0?1:0)]=l
    }
 }
 function frame(){
    const v=step(),c=v.carryingNinth;
    assert.equal(v.id,1);
    if(!c){
       assert(!age);
       return v
    }
    assert(c.age>age);
    if(!age){observe(man,0);observe(guard,1)}
    age=c.age;
    const a=project(man),b=project(guard),gap=a.distanceTo(b);
    near=Math.min(near,gap);
    crowd=Math.min(crowd,...[a,b].map(u=>Math.hypot(u.x-v.p.x,u.z-v.p.z)));
    peak=Math.max(peak,a.distanceTo(p)/dt,b.distanceTo(q)/dt);
    if(c.raise===1)assert(gap>.53&&gap<.59,'双肩散开 '+gap);
    const foot=print(),visible=foot.geometry.drawRange.count;
    assert(visible>=marched);
    assert(c.d>=last&&c.d-last<dt*1.09);
    if(c.word>words){
       words=c.word;console.log(tag,'帽子',route,age,words)
    }
    brim=Math.max(brim,c.brim);
    if(c.waiting){
       assert.equal(visible,marched);
       assert.equal(last,c.d);sawWait+=dt
    }
    if(joints.length===4){
       const t=joints.map((l,i)=>(i<2?man:guard).localToWorld(l.foot.clone()));
       if(previous&&c.raise===1){
          for(const i of [0,2]){
            const slide=Math.min(t[i].distanceTo(previous[i]),t[i+1].distanceTo(previous[i+1]));
            assert(slide<.003,'鞋底滑动 '+slide);
            for(const u of [t[i],t[i+1]]){
               assert(nav.clear(u.x,u.z,u.y-.088,.16),'脚踏出路面')
            }
          }
       }
       previous=t;
       if(detail){
          const limbs=joints.map((l,i)=>['hip','knee','foot','shoulder','elbow','wrist'].map(k=>
             (i<2?man:guard).localToWorld(l[k].clone()).toArray()));
          detail.push([age,c.d,c.waiting,limbs])
       }
    }
    p=a;q=b;last=c.d;marched=visible;
    return v
 }
 function moveTo(x,z){
   let s=state();
   for(let t=0;t<6;t+=dt){
      const a=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw;
      const d=Math.hypot(x-s.p.x,z-s.p.z);
      if(d<.14)break;
      const turn=Math.atan2(Math.sin(a),Math.cos(a));
      if(Math.abs(turn)>.004)look(Math.min(114,Math.max(-114,turn/.00255)),0);
      press('KeyW',Math.abs(turn)<.24);
      s=frame()
   }
   press('KeyW',false);
   for(let i=0;i<4;i++)frame();
   const at=state().p;
   assert(Math.hypot(at.x-x,at.z-z)<.35,'让路点')
 }
 if(cross)moveTo(672.46,1189.47);
 let free=false,end;
 for(let t=0;t<77;t+=dt){
    const c=frame().carryingNinth;
    if(!c)continue;
    if(!afterPause&&c.d>1.28){
       afterPause=true;
       tap('Escape');play(.72);
       assert.equal(story.mode,'pause');
       assert.equal(state().carryingNinth.d,last);
       assert.equal(print().geometry.drawRange.count,marched);
       story.actions.resume()
    }
    if(cross&&sawWait>1.5&&!free){
      moveTo(672.46,1192.2);free=true
    }
    end=c;
    if(c.rest||!full&&c.d>5.65)break
 }
 if(detail)require('node:fs').writeFileSync(process.env.BONES+route+'.json',JSON.stringify(detail));
 console.log(tag,'并肩',route,'走过',last,'停步',sawWait.toFixed(2),'两人最近',near.toFixed(3),
   '离顺子',crowd.toFixed(3),'最高速度',peak.toFixed(3),'足迹',marched/18,'用时',age.toFixed(2));
 console.log(tag,'帽檐',route,words,brim);
 assert.equal(words,cross?0:2);
 assert.equal(brim,cross?0:1);
 assert(cross===free&&afterPause);
 assert(peak<2.15&&near>.423);
 assert(crowd>.51);
 if(full){
    assert(end.rest&&last>30&&last===end.end);
    assert.equal(marched,print().geometry.index.count)
 }
 const done=state();
 assert.equal(done.p.hp,100);
 assert.equal(done.stock,before.stock);
 assert.equal(done.kit.cloth,before.kit.cloth);
 assert.equal(done.shotCount,before.shotCount);
 assert.equal(done.kit.ninth,before.kit.ninth);
};
