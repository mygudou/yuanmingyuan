'use strict';
// Use only movement, aim and player actions, including a stick on touch.
// A real tall board at the east of the first courtyard breaks sightlines.
const assert=require('node:assert/strict');
module.exports=function corner(engine,api){
 const {story,nav}=engine;
 const {start,play,look,press,tap,step,state,dt,find,pad,reset}=require('./roam.cjs').pilot(engine,api);
 const team=()=>story.encounter().soldiers;
 const panel=api.document.createElement('section');
 story.actions.options(panel);
 const opt=(k,n=panel)=>n.dataset.rule===k?n:n.children.map(o=>opt(k,o)).find(Boolean);
 if(opt('captions').textContent.includes('关'))opt('captions').click();
 const noise=find('stNoise');
 function drive(x,y){
   if(pad){pad.steer(x,y);return}
   press('KeyW',y<0);press('KeyS',y>0);press('KeyA',x<0);press('KeyD',x>0);
   press('ShiftLeft',y<0)
 }
 function run(kind){
   start();drive(0,-1);play(15,s=>s.p.z<=1199);
   assert(state().p.z<=1199);assert.equal(state().p.hp,100);
   assert(team().some(a=>a.seen&&a.hp));
   drive(1,0);play(1.4,s=>s.p.x>=672.26);drive(0,0);
   play(.22);
   const at=state().p;
   assert(at.x>=672.26&&at.x<672.91&&at.z<1199);
   let lead=null,old=null,trace,steps=0,cover=0,seen,fire,aim,heard,caption=false;
   let report=false,fog=false,thrown=false,probe,returned,looked,closing;
   const draw=kind==='lure'||kind==='cover',noticed=new Map(),warned=new Map(),reports=[];
   let shielded=false;
   for(let j=0;j*dt<12.75;j++){
      const t=j*dt,s=state();
      if(t>.84&&!fog&&(kind==='fog'||kind==='move')){
        tap('KeyG');fog=true
      }
      if(kind==='move'&&t>1.59){
        drive(t<5.8&&s.p.x>665.83?-1:0,t<5.4&&s.p.z<1203.63?1:0)
      }
      if(draw&&t>.86&&!thrown){
        if(s.yaw>-.99)look(-Math.min(134,(1.04+s.yaw)/.00255),0);
        else{tap('KeyJ');thrown=true}
      }
      if(kind==='cover'&&thrown&&t>1.38){
        if(!shielded){tap('KeyC');shielded=true}
        if(s.yaw<-.04)look(Math.min(134,-s.yaw/.00255),0);
        else drive(s.p.x<672.82?1:0,0)
      }
      const v=step(),all=team();
      if(draw&&t<4)assert.equal(v.p.hp,100,'查响声时不得开火');
      const q=all.filter(a=>a.hunt&&a.hunt.stage!=='guard');
      assert(q.length<=1,'全部擅离岗位');
      const active=q[0];
      if(active){
        if(lead==null){
          lead=active.id;trace=active.hunt;old=active;
          assert.equal(active.hunt.stage,'listen');assert(!active.seen);
          assert(active.hunt.x<=at.x&&Math.abs(active.hunt.z-at.z)<.51)
        }
        assert.equal(active.id,lead);
        const h=active.hunt;
        assert.deepEqual([h.x,h.z],[trace.x,trace.z],'跟踪了未看见的移动');
        if(h.stage!=='back')assert.deepEqual(h.to,trace.to,'隔墙更新目标');
        const d=Math.hypot(active.x-old.x,active.z-old.z);
        assert(d<2.76*dt,'隔空换位');
        if(d>.008&&h.stage==='round'){
          const dot=Math.sin(active.dir)*(active.x-old.x)+Math.cos(active.dir)*(active.z-old.z);
          assert(dot>.86*d,'朝向与落脚方向不符');
          steps+=d
        }
        assert(nav.clear(active.x,active.z,active.y,.29));
        assert(!active.aiming&&!active.shot,'绕行时开火');
        old=active;
        if(h.stage==='back')returned??=t;
        if(h.stage==='look')looked??=t;
        if(h.heard)heard??=t;
        if(!noise.hidden&&noise.textContent.includes('靴声逼近'))caption=true;
        if(find('stPrompt').textContent.includes('换个位置'))closing=true
      }
      for(const a of all){
        if(a.hunt?.stage==='guard'){
          assert.equal(Math.round((a.speed||0)*1000),0);
          assert(!a.aiming&&!a.shot);
          cover++
        }
        if(a.inquiry?.role==='probe')probe=a.id;
        if(draw){
          if(a.seen){if(!noticed.has(a.id))noticed.set(a.id,t)}
          else{noticed.delete(a.id);warned.delete(a.id)}
          if(a.aiming>0&&!warned.has(a.id))warned.set(a.id,t);
          if(a.shot===1){
            const read=noticed.get(a.id),aim=warned.get(a.id);
            assert(a.seen&&!a.inquiry&&!a.hunt,'守兵看见目标并退出搜寻才允许开火');
            assert(t-read>1.85&&t-aim>1.2,JSON.stringify({t,aim,read,id:a.id}));
            reports.push([a.id,t,read,aim])
          }
        }
        if(a.id!==lead)continue;
        if(a.seen)seen??=t;
        if(a.aiming>0){assert(a.seen);aim??=t}
        if(a.shot===1){assert(a.seen);fire??=t}
      }
      if(v.smoke>0)report=true
   }
   drive(0,0);assert(lead!=null&&cover>0);
   const end=state();
   const fmt=v=>v==null?'—':v.toFixed(2);
   console.log('墙后',pad?'触屏':'键鼠',kind,'绕行',steps.toFixed(1),'靴声',fmt(heard),
     '看见',fmt(seen),'举枪',fmt(aim),'开火',fmt(fire),'探看',fmt(looked),'回防',fmt(returned),'血量',end.p.hp);
   assert(steps>1.3&&end.p.hp>0);
   if(kind==='stay'){
     assert(seen!=null&&aim>=seen&&fire-aim>1.2&&fire-seen>1.85);
     assert(heard!=null&&heard<seen&&caption&&closing);
     assert(end.p.hp>=68)
   }
   if(fog){
     assert(report&&end.smoke>0);
     assert.equal(fire,undefined);assert(looked!=null&&returned!=null);
     if(kind==='move')assert(end.p.x<668&&end.p.z>1202)
   }
   if(draw){
     // A probing soldier can round the other end of the plank. If the
     // player stays upright on the very edge, he may get a new sightline.
     // Every shot must follow a fresh visual contact and a full warning.
     assert(thrown&&probe!=null&&fire==null);
     console.log('瓷片',kind,'查探',probe,'绕行',lead,'新发现后开火',reports.length);
     assert(reports.length<=1&&reports.every(([id])=>id!==lead));
     assert(end.p.hp>=100-32*reports.length,'每次失血都必须有其他人实际开过枪');
     if(kind==='cover')assert(end.crouch&&end.p.hp===100&&reports.length===0)
   }
   if(pad)assert(!reset().missing)
 }
 for(const kind of ['stay','fog','move','lure','cover'])run(kind)
}
