'use strict';
// Fire and load both actual chambers. An ordinary R must continue to
// mean the gun in hand. Neither a press nor a pause reserves powder.
const assert=require('node:assert/strict');
module.exports=function paired(engine,api){
 const {story}=engine;
 const {state,start,play,press,tap,pad,reset,find}=require('./roam.cjs').pilot(engine,api);
 const tag=pad?'触屏':'键鼠';
 const track=()=>find('stTrack').textContent;
 const swap=()=>{
   const wanted=state().weapon==='rifle'?'pistol':'rifle';
   tap(pad?'SwapGun':wanted==='pistol'?'Digit2':'Digit1');
   play(.67);assert.equal(state().weapon,wanted)
 };
 function hold(seconds=.54){
    press('KeyR',true);const value=play(seconds);press('KeyR',false);return value
 }
 function fire(){
    const q=state();
    assert.equal(q.ammo,1,q.weapon);
    tap('Fire');play(.63);
    assert.equal(state().shotCount,q.shotCount+1);
    assert.equal(state().ammo,0);assert.equal(state().stock,q.stock)
 }
 function single(){
    const q=state();
    tap('KeyR');play(8,v=>v.ammo);
    assert.equal(state().stock,q.stock-1);
    assert.equal(state().ammo,1);assert.equal(state().weapon,q.weapon)
 }
 const trials=['both','urgent','release','cancel','tap','midway','interrupt','pause','stored','short','aim','buffer','last'];
 for(const test of trials){
    start();
    if(test==='short'||test==='urgent')swap();
    fire();swap();
    if(test!=='stored')fire();
    const q=state(),one=q.weapon,two=one==='pistol'?'rifle':'pistol';
    if(test==='last'){
       while(state().stock>1){single();fire()}
       assert.equal(state().stock,1);
       hold();const r=play(7);
       assert.equal(r.stock,0);assert.equal(r.ammo,1);assert.equal(r.weapon,one);
       swap();assert.equal(state().ammo,0)
    }else if(test==='tap'){
       hold(.14);const r=play(7);
       assert.equal(r.weapon,one);assert.equal(r.stock,q.stock-1);
       assert.equal(r.ammo,1);swap();assert.equal(state().ammo,0)
    }else if(test==='interrupt'){
       hold(.55);play(.91);tap('KeyR');play(1.43);
       assert(!state().loadPlan||state().loadPlan==='offer');
       assert(!state().reload&&!state().ammo&&state().nextGrip);
       assert.equal(state().stock,q.stock);
       single();assert.equal(state().stock,q.stock-1)
    }else if(test==='pause'){
       hold();tap('Escape');play(.72);assert.equal(state().mode,'pause');
       story.actions.resume();const r=play(7);
       assert.equal(r.stock,q.stock-1);assert.equal(r.weapon,one);
       assert.equal(r.ammo,1);swap();assert.equal(state().ammo,0)
    }else{
       const carry=test==='stored';
       const first=hold();
       if(!carry){
          assert.equal(first.loadPlan,'both',test);
          assert.match(track(),/两把/);
          assert(first.reload>0&&first.stock===q.stock)
       }
       if(test==='buffer'){
          play(8,s=>s.reload>0&&s.reload<.132);
          tap('Fire');const s=play(3);
          assert.equal(s.shotCount,q.shotCount+1);
          assert.equal(s.stock,q.stock-1);assert.equal(s.weapon,one);
          assert(!s.reload&&!s.ammo)
       }else{
          const reach=play(7,s=>s.loadPlan==='spare');
          assert(reach.reachingLoad,test);assert.match(track(),/取枪.+可还击/);
          assert.equal(find('stLoadVerb').textContent,'换回');
          const next=play(7,s=>s.loadPlan==='spare'&&s.loadProgress>.344);
          assert.equal(next.weapon,two,test);assert.equal(next.loadPlan,'spare');
          assert.match(track(),/还击/);
          assert.equal(next.stock,q.stock-(carry?0:1));
          assert.equal(next.ammo,0);
          if(['urgent','aim','release'].includes(test)){
             if(test!=='urgent'){press('Aim',true);play(.14)}
             tap('Fire');assert(state().drawingSecond);assert.equal(state().weapon,one);
             if(test==='release')press('Aim',false);
             const sent=test!=='release';
             const s=play(1.32);
             assert.equal(s.shotCount,q.shotCount+(sent?1:0));
             assert.equal(s.ammo,+!sent);
             assert.equal(s.stock,next.stock);assert(!s.reload&&!s.drawingSecond);
             assert.match(track(),/已(倒药|送弹|压实).+可续装/);
             press('Aim',false);
             swap();assert(state().nextGrip);single()
          }else if(test==='cancel'||test==='midway'){
             if(test==='cancel')tap('KeyR');else swap();
             const s=play(.8);
             assert.equal(s.weapon,one);assert.equal(s.stock,next.stock);
             assert(s.ammo&&!s.reload);assert.equal(s.shotCount,q.shotCount);
             assert.match(track(),/已(倒药|送弹|压实).+可续装/);
             swap();assert(state().nextGrip&&!state().ammo);
             single()
          }else{
             const r=play(8);
             assert.equal(r.stock,q.stock-(carry?1:2));
             assert.equal(r.weapon,one);assert.equal(r.shotCount,q.shotCount);
             assert(!r.reload&&r.ammo&&!r.loadPlan);
             swap();assert.equal(state().ammo,1)
          }
       }
    }
    console.log(tag,'装两把',test,state().weapon,state().shotCount,state().stock,state().ammo);
    reset();story.actions.quit()
 }
 console.log(tag,'装两把',trials.length,'组通过')
};
