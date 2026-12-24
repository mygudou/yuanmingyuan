'use strict';
// Walk up to the real sentries. Capture the answer, the reply shot and
// both timings for a smoke bomb with no injected positions or wounds.
const assert=require('node:assert/strict');
module.exports=function sentries(engine,api){
 const {story}=engine;
 const {start,step,play,state,press,look,tap,find,pad,dt}=require('./roam.cjs').pilot(engine,api);
 const team=()=>story.encounter();
 const go=(x,z)=>{if(pad)pad.steer(x,-z);else{
    press('KeyW',z>0);press('KeyS',z<0);press('KeyD',x>0);press('KeyA',x<0);press('ShiftLeft',z>0)
 }};
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const {abs,max}=Math;
 for(const trial of ['front','smoke','after']){
   start();go(0,1);play(10,s=>s.p.z<=1212.4);go(0,0);play(.31);
   assert(!team().guardCall);
   const mark=state().elapsed;
   let asked=0,reply=0,hidden=0,until=0,aim=0,shot=0,first=0,marking=false,flank=false;
   let angle=0,seen=0,nod=0,a=0,b=0,post,last,unseen=0;
   for(let i=0;i*dt<13&&state().mode==='play';i++){
     const s=step(),q=team(),g=q.guardCall,t=s.elapsed-mark;
     const other=id=>q.soldiers.find(e=>e.id===id);
     const soldier=other(2);
     if(!first&&other(0).shot>0)first=t;
     if(soldier.aiming&&!aim)aim=t;
     if(soldier.shot>0&&!shot)shot=t;
     if(!g){
        if(asked&&(reply||trial==='smoke'&&t>asked+1.86))break;
        continue
     }
     assert.deepEqual([g.caller,g.reply],[0,2]);assert.notEqual(g.caller,g.reply);
     angle=max(angle,abs(g.look));seen=max(seen,abs(g.glance));nod=max(nod,g.nod);
     a=max(a,g.callerJaw);b=max(b,g.replyJaw);
     function words(answer){
       assert(!find('stFileCall').hidden);
       assert.equal(q.fileCall.reply,answer);
       assert.match(find('stCaller').textContent,answer?/右前.*法兵/:/左前.*英兵/);
       assert.equal(find('stCallWords').textContent,answer?'门口我盯着！':'看住门口！');
     }
     if(g.asked&&!asked){
       asked=t;words(false);
       if(trial==='smoke')tap('KeyG');
       if(trial==='front'){
          tap('Escape');assert.equal(state().mode,'pause');play(1.4);
          assert.equal(state().elapsed,s.elapsed);assert.deepEqual(team().guardCall,g);
          story.actions.resume();assert.equal(state().mode,'play')
       }
     }
     if(g.accepted&&!reply){
       reply=t;words(true);
       if(trial==='after')tap('KeyG')
     }
     if(trial==='front'&&reply&&t-reply<dt*1.5){
       if(t===reply)look(120,0);
       else{
          assert.match(find('stCaller').textContent,/左前.*法兵/);
          look(-120,0)
       }
     }
     if(g.holding){
       if(!hidden){hidden=t;post=soldier;last=g.spot;go(-1,-1)}
       assert.equal(trial,'after');until=t;
       assert(!soldier.seen&&!soldier.shot&&!soldier.aiming);
       assert.deepEqual(g.spot,last);assert(gap(post,soldier)<.05);
       unseen=max(unseen,gap(last,s.p));marking||=soldier.hunt?.stage==='guard';
       flank||=other(4).hunt?.stage==='round';
     }else if(hidden)go(0,0)
   }
   go(0,0);
   console.log(pad?'触屏':'键鼠',trial,'首枪、问、答、瞄、回击、守住、走开',
      [first,asked,reply,aim,shot,until-hidden,unseen].map(n=>n.toFixed(2)).join(' '),marking,flank);
   assert.equal(state().shotCount,0);
   assert(first>0&&asked>first&&asked-first<.23);
   if(trial==='smoke'){
     assert(!reply&&!shot&&!b&&!hidden);
   }else{
     assert(reply-asked>.68&&reply-asked<.87);
     assert(angle>.62&&seen>.62&&nod>.09&&a>.85&&b>.85);
     if(trial==='front'){
        assert(aim>reply&&shot-aim>=1.47&&shot-first>3&&shot-first<3.47);
        assert(!hidden)
     }else{
        assert(hidden>reply&&until-hidden>1.22&&unseen>1);
        assert(!shot&&marking&&flank)
     }
   }
 }
}
