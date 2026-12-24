'use strict';
const assert=require('node:assert/strict');
// Start at the bell, play the approach and wait for a real surrender.
// No enemy, inventory or hit point overrides.
module.exports=function takegun(engine,api,mercy){
 const {story}=engine;
 for(const what of process.env.REACH_GUN.split(',')){
    const beforeRandom=Math.random;
    let n=Number(process.env.SEED||8321);
    Math.random=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
    try{run(what)}finally{Math.random=beforeRandom}
 }
 function run(what){
   return mercy(engine,api,null,({state,play,step,find,press,tap,gun,reset})=>{
    const cue=()=>find('stPrompt').textContent;
    play(.18);
    const {kit:{cloth},p:{hp}}=state();
    const hurt=hp<70&&cloth>0;
    const toggle=story.actions.toggle;
    const mark=label=>console.log(label,what,gun.id,state().p.hp,state().bandage,state().kit.cloth,state().kit.improved,cue());
    const left=()=>{
       assert(!state().kit.improved&&!state().shotCount);
       assert.equal(story.encounter().drops.length,1);
       assert.equal(state().kit.cloth,cloth)
    };
    const taken=used=>{
       const {kit,stock,ammo,shotCount,kills,bandage}=state();
       assert.deepEqual([kit.cloth,kit.improved,kit.salvaged,stock,ammo,shotCount,kills,bandage],[cloth-used,true,5,15,1,0,0,0]);
       assert.equal(story.encounter().drops.length,0)
    };
    left();mark('伸手前');
    assert.match(cue(),hurt?(toggle?/1 拾线膛枪/:/轻点 E 拾线膛枪/):/E 或 1 拾线膛枪/);
    if(what==='one'){
       tap('Digit1');play(.38);taken(0)
    }else if(what==='tend'||what==='prompt'||what==='moving'){
       assert(hurt);
       if(what==='moving')press('KeyW',true);
       if(what==='prompt')story.actions.press('KeyE',true);
       else press('KeyE',true);
       if(what==='moving'){
          play(.319);left();mark('还没停下');
          assert(state().p.speed>.08&&!state().bandage);press('KeyW',false)
       }
       // A running player coasts for a few frames. The three seconds
       // begin at the first stationary frame, just as at an empty gate.
       play(.72,q=>q.p.speed<.08);
       assert(state().p.speed<.08);left();mark('停稳');
       play(.41);left();mark('扎紧伤口');assert(state().bandage>=.4);
       play(2.6);
       if(what==='prompt')story.actions.press('KeyE',false);
       else press('KeyE',false);
       step();
       assert.equal(state().p.hp,100);
       assert(!state().kit.improved&&state().kit.cloth===cloth-1);
       mark('先照顾自己');
       tap('KeyE');play(.32);taken(1)
    }else if(['pause','aim','back','late','lost','fire'].includes(what)){
       assert(hurt&&!toggle);
       const reach=()=>Math.hypot(gun.x-state().p.x,gun.z-state().p.z);
       if(what==='back'){
          press('KeyS',true);play(.6,()=>reach()>=2.76);
          assert.equal(story.encounter().withinReach,gun.id);
          assert.match(cue(),/轻点 E 拾线膛枪/);
       }
       const first=reach();
       press('KeyE',true);step();left();
       if(what==='pause'){tap('Escape');assert.equal(state().mode,'pause')}
       if(what==='aim')press('Aim',true);
       if(what==='fire')tap('Fire');
       if(what==='back'){
          play(.109);
          console.log('松手前',first,reach(),story.encounter().withinReach);
          assert.equal(story.encounter().withinReach,null)
       }
       if(what==='late')play(.34);
       if(what==='lost')story.actions.press('KeyE',false,'cancel');
       press('KeyE',false);
       if(what==='pause')story.actions.resume();
       if(what==='aim')press('Aim',false);
       if(what==='back')press('KeyS',false);
       play(.26);mark('没有换枪');
       assert(!state().kit.improved&&!state().bandage&&state().kit.cloth===cloth);
       assert.equal(state().shotCount,what==='fire'?1:0)
    }else{
       if(what==='hurt')assert(hurt);
       press('KeyE',true);
       if(hurt)left();else taken(0);
       if(what!=='blink')play(.121);
       press('KeyE',false);play(.43);
       taken(0);assert.equal(state().p.hp,hp)
    }
    mark('取舍');reset()
   })
 }
};
