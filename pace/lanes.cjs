'use strict';
const assert=require('node:assert/strict');
async function volley(engine,api){
 const {story,cam}=engine;
 const {start,play,press,tap,look,step,state,reset,dt,pad,find}=require('./roam.cjs').pilot(engine,api);
 const team=()=>story.encounter().soldiers.filter(e=>e.visible&&e.hp&&!e.leaving);
 const project=e=>cam.position.clone().set(e.x,e.chest,e.z).project(cam);
 const bounded=x=>Math.max(-108,Math.min(108,x));
 const cm=x=>Math.round(100*x);
 const total=(e,k)=>e.reduce((a,b)=>a+b[k],0);
 const controls=api.document.createElement('div');story.actions.options(controls);
 const mode=n=>n.dataset.rule==='steadyAim'?n:n.children.map(mode).find(Boolean);
 // Shoot intentionally wide without the touch sight closing the gap.
 const steady=mode(controls);
 if(pad){steady.click();assert.match(steady.textContent,/仅按屏息时/)}
 // A change in the approach order can put a screen between the
 // muzzle and the first man to aim. Try the open shoulder and the
 // sheltered side of BOTH files. A ray stopped by wood never passes
 // the soldier, even when its extension would graze his ear.
 for(const [id,a,wood=false] of [[0,.91,true],[0,-.91],[2,.91],[2,-.91,true],[0,2.63],[0,0]]){
    start();
    const go=on=>{if(pad)pad.steer(0,on?-1:0);else{press('KeyW',on);press('ShiftLeft',on)}};
    go(true);play(16,q=>q.p.z<=1201);go(false);
    play(.65);
    press('Aim',true);
    play(7,()=>team().some(e=>e.id===id&&e.seen&&e.aiming>1.28));
    const man=team().find(e=>e.id===id&&e.seen&&e.aiming>1.28);assert(man);
    const get=()=>team().find(e=>e.id===man.id);
    for(let i=0;i<9;i++){
       const e=get(),m=cam.projectionMatrix.elements,v=project(e),q=state(),gain=(1-q.ads*(q.fps?.63:.49))*(q.aimed?.72:1);
       const dx=Math.atan(v.x/m[0])-Math.atan(a/e.dist);
       const dy=-Math.atan((v.y-.1)/m[5]);
       look(bounded(dx/(.00255*gain)),bounded(dy/(.00226*gain)));step()
    }
    const before=state(),from=get();
    if(process.env.TRACE)console.log('对准',a,man.id,from.activity,from.aiming.toFixed(2),from.dist.toFixed(2),before.target,before.steadySight);
    const hp=total(team(),'hp');
    tap('Fire');step();press('Aim',false);
    const result=find('stCallout').textContent;
    if(wood)assert.match(result,/打中掩体/);
    if(!wood&&Math.abs(a)===.91)assert.match(result,a>0?/偏左/:/偏右/);
    let down=0,duck=0,lost=0,shot=0,stoop=0,went=false;
    const obs=[];
    for(let i=0;i*dt<3.48;i++){
       const me=get();
       if(!me)break;
       if(!i||obs.at(-1)[1]!==me.activity)obs.push([Math.round(100*dt*i),me.activity,me.aiming.toFixed(2)]);
       if(me.shot&&!shot)shot=i*dt;
       if(me.activity!=='低头避弹'&&down)went=true;
       if(me.activity==='低头避弹'){
          assert(!went&&!me.aiming&&!me.shot,'recovering guard fired or ducked twice');
          down++;
          stoop=Math.max(stoop,me.stoop);
          lost=Math.max(lost,from.chest-me.chest)
       }
       duck=Math.max(duck,team().filter(e=>e.activity==='低头避弹').length);
       if(shot)break;
       step()
    }
    const after=state();
    const passed=!wood&&a!==0&&Math.abs(a)<1.1;
    assert.equal(after.shotCount-before.shotCount,1);
    assert.equal(after.shotHits-before.shotHits,a===0?1:0);
    assert.equal(total(team(),'hp'),hp-(a===0?100:0));
    assert.equal(duck,passed?1:0,'duck count at '+a+' m '+JSON.stringify(obs));
    if(passed)assert(lost>.15&&stoop>=.78&&down>8&&went&&!get().stoop);
    if(wood||Math.abs(a)>2)assert(shot>0&&shot<2.85);
    console.log(wood?'挡下':'过耳',a,man.id,result,hp-total(team(),'hp'),'命中',after.shotHits-before.shotHits,cm(stoop),cm(lost),cm(down*dt),duck,shot,JSON.stringify(obs));
    reset();tap('Escape');story.actions.quit()
 }
 if(pad)for(let j=0;j<3;j++)steady.click()
}

async function clash(engine,api){
 const {story}=engine;
 const {play,press,tap,look,step,state,reset,dt,pad,find}=require('./roam.cjs').pilot(engine,api);
 const {events}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
 const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const team=()=>story.encounter().soldiers.filter(e=>e.visible&&e.hp&&!e.leaving);
 async function enter(id){
   reset();story.actions.quit();
   const index=events.findIndex(e=>e.id===id),{arc}=events[index];
   const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
   assert(await picker.select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));picker.op('ApplySave');
   story.actions.continue();story.actions.next();
   return play(35,s=>s.mode==='play'&&!s.transit&&!s.moment)
 }
 const face=(s,e)=>{
   const a=norm(Math.atan2(e.x-s.p.x,s.p.z-e.z)-s.yaw);
   if(Math.abs(a)>.008)look(Math.max(-120,Math.min(120,a/.00255)),0);
   return a
 };
 const button=()=>find('stButt').textContent;
 const results=[];
 const ordinary=Math.random;
 function repeat(){
   let seed=581;
   Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 }
 repeat();
 await enter(62);
 let firstAim,firstShot;
 for(let k=0;k*dt<6.5;k++){
    const men=team();
    if(firstAim==null&&men.some(e=>e.aiming))firstAim=k*dt;
    if(men.some(e=>e.shot)){firstShot=k*dt;break}
    step()
 }
 assert(firstAim>2.6&&firstShot>4.1&&firstShot<6.5);
 console.log('读档辨认、举枪、射击',firstAim.toFixed(2),firstShot.toFixed(2));
 Math.random=ordinary;
 for(const mode of ['stop','block','late','slip']){
   repeat();
   let s=await enter(62);
   tap('KeyC');
   const stationary=mode==='stop',block=mode==='block'||mode==='late',slip=mode==='slip';
   let at=-1,enemy=-1,answered=-1,pressed=false,delivered=false,baseline=0,origin,last=0,side=false;
   const start=s;
   let lastAct='',fraction=1.01;
   for(let n=0;n*dt<34&&s.mode==='play';n++){
     const t=n*dt;
     if(at<0){
       const o=team().find(e=>e.activity==='扑来');
       if(o){
         enemy=o.id;baseline=s.p.hp;origin={...s.p};
         at=t;press('KeyW',false);console.log('近身',mode,at,enemy,o.dist.toFixed(2),s.p.hp,o.dir.toFixed(3),s.yaw.toFixed(3));
       }else{
         const [x,z]=s.route[0]||[s.p.x,s.p.z],a=face(s,{x,z});
         press('KeyW',!s.waiting&&Math.abs(a)<.27&&Math.hypot(x-s.p.x,z-s.p.z)>.04);
         s=step();continue
       }
     }
     const o=team().find(e=>e.id===enemy);
     const age=t-at;
     if(o&&o.activity!==lastAct){
       if(process.env.TRACE)console.log('对手',o.activity,age.toFixed(2),o.dist.toFixed(2),s.p.hp,button());
       lastAct=o.activity
     }
     if(slip){
        if(age<.31&&o)face(s,o);
        if(!side&&age>=.43){
           side=true;if(s.crouch)tap('KeyC');if(pad)pad.steer(.95,0);else press('KeyD',true)
        }
        if(age>1.28){if(pad)pad.steer(0,0);else press('KeyD',false);break}
     }
     if(stationary&&age>1.45)break;
     if(block){
        if(!pressed&&age>=(mode==='late'?.62:.21)){
          pressed=true;press('Aim',true)
        }
        if(o&&!delivered)face(s,o);
        if(button()==='反击'){
          const track=find('stTrack');
          const now=Number(track.style.getPropertyValue('--stockTime'));
          assert(track.textContent.includes('反击')&&track.classList.contains('counter'));
          assert(!find('stPrompt').textContent.includes('反击'),'duplicate reaction cue');
          assert.equal(find('stStockKey').textContent,'反击');
          if(mode==='late')assert(s.ads<.1&&s.melee);
          assert(now>0&&now<fraction,'reaction time display stalled '+[now,fraction]);
          fraction=now
        }
        if(button()==='反击'&&answered<0){
          answered=t;console.log('反击可用',mode,age.toFixed(2),s.p.hp);
          if(mode==='block')press('Aim',false)
        }
        if(answered>=0&&!delivered&&t-answered>=(mode==='late'?1.63:1.02)){
          console.log('按下',mode,(t-answered).toFixed(2),s.p.hp,button());
          assert.equal(button(),'反击');assert(fraction<.16);tap('KeyB');delivered=true
        }
        if(delivered&&!o||age>3.25)break
     }
     last=age;
     s=step()
   }
   reset();
   const victim=story.encounter().soldiers.find(e=>e.id===enemy);
   const end=[mode,at,last.toFixed(2),baseline,s.p.hp,victim?.hp,Math.hypot(s.p.x-(origin?.x||0),s.p.z-(origin?.z||0)).toFixed(2),s.kills,s.shotCount];
   const ok=at>=0&&(block?delivered&&s.p.hp===baseline&&victim?.hp<=0&&s.kills===start.kills+1:
     slip?s.p.hp===baseline&&!!victim?.hp:stationary?s.p.hp<baseline:true);
   assert.equal(s.shotCount,0);
   assert(!find('stTrack').classList.contains('counter'));
   console.log(ok?'过':'查',...end);results.push(ok);
   Math.random=ordinary
 }
 assert(results.every(v=>v));
 console.log('上下天光',pad?'触屏':'键鼠','挨打、早挡反击、晚挡反击、侧身各一次')
}

// No movement assistance here. Read the instruction actually shown,
// then use a jump at the low half and a lateral step at the tall half.
async function obstacles(engine,api){
 const {start,play,press,tap,look,step,find,reset,dt,pad}=require('./roam.cjs').pilot(engine,api);
 for(const high of [true,false]){
    let s=start();
    const goal=high?665.64:666.92;
    const forward=go=>{if(pad)pad.steer(0,go?-1:0);else press('KeyW',go)};
    // Clear the two stone pillars of the outer gateway first.
    forward(true);s=play(18,q=>q.p.z<1205.66);
    if(pad)pad.steer(-1,0);else{forward(false);press('KeyA',true)}
    s=play(3,q=>q.p.x<=goal+.02);
    if(!pad)press('KeyA',false);
    forward(true);
    s=play(7,q=>q.navBlock>.61);
    const clue=find('stPrompt').textContent;
    console.log('遇障',high?'高板':'矮箱',s.p.x.toFixed(2),s.p.z.toFixed(2),s.navBlock.toFixed(2),clue);
    assert(Math.abs(s.p.z-1202.8)<.23&&s.navBlock>.58);
    if(high){
       assert(!clue.includes('跳跃'));assert.match(clue,/向左|向右/);
       const side=clue.includes('向右')?1:-1,key=side>0?'KeyD':'KeyA';
       if(pad)pad.steer(side,0);else{forward(false);press(key,true)}
       const at=s.p.x;s=play(1,q=>(q.p.x-at)*side>1.27);
       if(!pad)press(key,false);
       look(-s.yaw/.00255,0);forward(true)
    }else{
       assert.match(clue,/跳跃/);look(-s.yaw/.00255,0);tap('Space');s=step();
       assert(s.airborne)
    }
    const landed=play(3,q=>q.p.z<1200.73&&!q.elevated);
    console.log('过障',landed.p.x.toFixed(2),landed.p.z.toFixed(2),landed.p.y.toFixed(2));
    assert(landed.p.z<1200.8&&!landed.elevated&&landed.p.hp>0&&!landed.shotCount);
    forward(false);reset();tap('Escape');engine.story.actions.quit()
 }
}

module.exports=async (engine,api)=>{
 await obstacles(engine,api);
 await volley(engine,api);
 await clash(engine,api)
};
