'use strict';
// Real trigger presses with both hands, no changes to the weapon table,
// ammo, player position or clock. The first court and the bridge ride
// have different stocks and do not share a checkpoint.
const assert=require('node:assert/strict');
module.exports=function follow(engine,api){
 if(process.env.HALL)return require('./hall.cjs')(engine,api);
 const {story}=engine;
 const {state,start,play,look,press,tap,pad,reset,find,begin,leave,step,dt}=require('./teapilot.cjs')(engine,api);
 const tag=pad?'触屏':'键鼠';
 const change=()=>tap(pad?'SwapGun':state().weapon==='rifle'?'Digit2':'Digit1');
 const option=(key)=>{
    const root=api.document.createElement('section');
    story.actions.options(root);
    const get=b=>b.dataset.rule===key?b:b.children.map(get).find(Boolean);
    const btn=get(root);assert(btn);return btn
 };
 const set=(key,text)=>{
    const btn=option(key);assert(!btn.disabled,key);
    for(let i=0;i<4&&!text.test(btn.textContent);i++)btn.click();
    assert.match(btn.textContent,text)
 };
 let rounds=0,kept=0;
 for(const ride of [false,true]){
   const cases=ride?['pair','short','hold','away','lower']:['pair','short','hold','repeat','wait','two','lateAway','lateLower','lateStep','latePause','long',
      'pause','away','shake','lower','before','fresh','step','manual','off','easy','hard','toggle'];
   for(const name of cases){
      const s=ride?begin('bridge'):start();
      assert.equal(s.ride,ride);
      if(ride){
         // A completed reload or a quiet pause can save the last
         // ride. Inspect both chambers, paying for each round we use.
         for(const gun of ['pistol','rifle']){
            if(state().weapon!==gun){change();play(.61)}
            assert.equal(state().weapon,gun);
            if(!state().ammo){
               const before=state().stock;
               tap('KeyR');play(8,v=>v.ammo===1);
               assert.equal(state().ammo,1);assert.equal(state().stock,before-1)
            }
         }
      }
      assert.equal(state().weapon,'rifle');
      const stock=state().stock,previous=state().shotCount;
      if(!ride)assert.equal(previous,0);
      assert.match(option('gunHints').textContent,/留出视野/);
      if(name==='hold')set('gunHints',/准星下方/);
      if(name==='off')set('followShot',/原枪/);
      if(name==='hard'){
        set('difficulty',/险境/);
        assert(option('followShot').disabled)
      }
      if(name==='easy')set('difficulty',/低/);
      if(name==='toggle')set('toggle',/点按/);
      if(name==='short'||name==='long'){change();play(.76)}
      const one=state().weapon,two=one==='rifle'?'pistol':'rifle';
      press('Aim',true);play(.73);
      assert(state().ads>.91);
      if(name==='hold'){
         press('Fire',true);play(1.96);
         assert.equal(state().shotCount-previous,1);press('Fire',false)
      }else{
         tap('Fire');play(name==='wait'?4.6:name.startsWith('late')||name==='long'?.89:.25)
      }
      const a=state();
      assert.equal(a.shotCount-previous,1,name);assert.equal(a.ammo,0);
      assert.equal(a.follow,!['off','hard'].includes(name),name);
      if(a.follow){
         const note=find('stTrack');
         const spare=two==='pistol'?'短铳':'长枪';
         const key=pad?'再点射击':'再扣扳机';
         assert.equal(note.textContent,(a.target?key+' · ':'可用')+spare+'补射',name);
         assert.equal(note.classList.contains('kit'),name!=='hold',tag+' '+name)
      }
      if(name==='before')press('Aim',false);
      if(name==='fresh'){press('Aim',false);play(.34);press('Aim',true);play(.33)}
      if(name==='manual')tap('KeyR');else tap('Fire');
      if(['off','hard','before','fresh','manual'].includes(name)){
         const load=play(.36);
         assert(load.reload>0&&!load.follow&&!load.drawingSecond,name);
         assert.equal(load.weapon,one);
         assert.equal(load.stock,stock);
         assert.equal(load.shotCount-previous,1)
      }else{
         const b=state();
         assert.equal(b.weapon,two,name);
         assert.equal(b.ammo,1);
         assert(b.drawingSecond&&!b.follow&&!b.reload,name);
         if(name==='repeat')tap('Fire');
         if(name==='wait'||name==='long'){
            // Check each physical frame of the draw, including through
            // the slow motion that can start on a phone after the switch.
            const ready=name==='wait'?.117:.23;
            const frames=Math.ceil(ready/dt);
            for(let i=1;i<frames;i++){
              const q=step();assert.equal(q.shotCount-previous,1,name);
              assert(q.drawingSecond&&q.ammo===1)
            }
            const sent=step();
            assert.equal(sent.shotCount-previous,2,name);
            assert(!sent.ammo&&!sent.drawingSecond)
         }else play(name.startsWith('late')?.031:.069);
         if(name==='shake')look(3,2);
         if(name==='lower'||name==='lateLower')press('Aim',false);
         if(name==='away'||name==='lateAway'){look(-132,68);look(132,-68)}
         if(name==='step'||name==='lateStep')tap('Space');
         if(name==='pause'||name==='latePause'){
           tap('Escape');play(.4);assert.equal(state().mode,'pause');
           story.actions.resume()
         }
         const q=play(1.6);
         const sent=!name.startsWith('late')&&!['lower','away','step','pause'].includes(name);
         assert.equal(q.shotCount-previous,sent?2:1,name);
         assert(!q.drawingSecond&&!q.follow&&!q.pendingFire&&!q.reload,name);
         assert.equal(q.stock,stock);assert.equal(q.ammo,+!sent,name);
         if(name==='two'){
            tap('Fire');play(.77);assert(state().reload>0);
            assert.equal(state().shotCount-previous,2)
         }
         if(!sent)kept++
      }
      rounds++;
      if(process.env.TRACE)console.log(tag,ride,name,one,state().shotCount,state().ammo,state().stock);
      press('Aim',false);
      if(name==='hold')set('gunHints',/留出视野/);
      if(name==='off')set('followShot',/补射/);
      if(name==='hard'||name==='easy')set('difficulty',/标准/);
      if(name==='toggle')set('toggle',/按住/);
      if(ride)leave();else{reset();story.actions.quit()}
   }
 }
 console.log('补射',tag,rounds,'组，取消时保留膛内弹药',kept,'次，原枪装填、切换瞄准、长短枪、骑乘通过')
}
