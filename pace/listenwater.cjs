'use strict';
const assert=require('node:assert/strict');
// The rhythms should be heard with the same timing after disembarking.
// All actions in this check go through the live controls and storage.
module.exports=function(engine,api){
 const {story}=engine;
 const {state,play,step,press,tap,look,find,begin,leave,record,pad,dt}=require('./teapilot.cjs')(engine,api);
 const first=begin('lake'),yaw=first.yaw,voice=()=>record().oars.voice;
 const q=()=>state().shoreBeat,home=()=>find('stHeartwood').dataset.bank;
 const cast=(hold=0)=>{
   press('KeyJ',true);
   if(hold)play(hold);
   assert(state().skips.winding&&!q());
   press('KeyJ',false);
   assert(state().skips.flying);
   play(5,s=>!!s.shoreBeat);
   assert(q()&&!q().heard&&!q().taps);
   return state().skips.last.hops
 };
 const firstTap=()=>{
   play(2,s=>s.shoreBeat?.taps);
   assert.equal(q().taps,1);assert.equal(q().beats.who,'柳大娘');
   assert.equal(home(),'left');assert.equal(q().heard,false)
 };
 assert.equal(cast(),3);firstTap();
 assert(!record().reprise);
 press('Aim',true);play(.21);
 assert(!q());press('Aim',false);play(.5);
 assert(!record().reprise);
 assert.equal(cast(.52),4);firstTap();
 assert.equal(cast(),3);firstTap();
 assert(!record().reprise);
 tap('Escape');assert.equal(state().mode,'pause');
 const stopped=q();play(1.6);assert.deepEqual(q(),stopped);story.actions.resume();
 assert.equal(state().yaw,yaw);
 const notes=new Set(),trace=[];
 play(12,()=>{
    const a=q();if(!a)return true;
    if(a.beats&&a.taps>trace.length){
       trace.push(a.beats.beats.at(-1));assert.equal(a.taps,trace.length);
       if(a.taps<4)assert(!record().reprise)
    }
    if(a.words)notes.add(a.words);
    return false
 });
 const key=record().reprise;
 console.log('岸边',pad?'触屏':'键鼠',trace,key,[...notes]);
 assert.equal(trace.length,4);assert.deepEqual(trace,key);
 assert.equal(notes.size,2);
 assert.match([...notes][0],/三个漂/);assert.match([...notes][1],/末了/);
 assert.equal(state().yaw,yaw);assert(!q());assert.deepEqual(voice(),[]);
 assert.equal(cast(1.17),5);firstTap();
 for(let i=0;i<4;i++){look(-115,0);step()}
 console.log('转向',state().yaw,q()?.side,home());
 assert.equal(home(),'');assert(Math.abs(q().side)<.16);
 play(2,s=>s.shoreBeat?.heard);
 const full=record().reprise;
 assert.equal(full.length,6);
 assert.deepEqual(full,q().beats.beats);
 assert.deepEqual(voice(),[]);
 assert.equal(record().oars.shelter,false);
 leave();begin();
 const at=()=>state().sailing.across;
 assert.deepEqual(state().ramble.reprise,full);
 assert.deepEqual(voice(),[]);
 const sail=()=>{
    tap('KeyU');play(2.53);assert(state().sailing.active&&at().invite);
    tap('KeyF');play(1.33);assert(at().joined)
 };
 const hear=key=>{
    play(12,s=>{
       const a=s.sailing.across;
       assert(!a.line?.includes('敲几下船帮'),'a second invitation cut off the answer');
       return a.beats?.beats.length===key.length
    });
    assert.equal(at().beats?.who,'柳大娘');assert.deepEqual(at().beats.beats,key)
 };
 sail();hear(full);
 console.log('船上',at().line,at().beats);
 assert.deepEqual(at().call,[]);
 play(1.86,s=>s.sailing.across.line?.includes('还你一串'));
 assert.match(at().line,/还你一串/);
 play(.86);
 for(const n of [.32,.48,2.5]){tap('KeyF');play(n)}
 const tune=at().call;assert.equal(tune.length,3);
 assert.deepEqual(record().reprise,full);
 play(60,s=>!s.sailing.across.joined);assert(state().sailing.landing);
 tap('KeyU');play(2.4);assert(!state().sailing.active);
 leave();
 assert.deepEqual(voice(),tune);assert.deepEqual(record().reprise,full);
 begin('lake');sail();hear(tune);
 assert.deepEqual(at().call,tune);
 console.log('隔水应声通过',pad?'触屏':'键鼠','三跳四响、五跳六响',full,'船歌优先',tune)
}
