'use strict';
// A hand at the first post. Come in from the road, listen, return,
// then ask him to throw once. No inventory or positions are injected.
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 const {story,day,scene,cam}=engine;
 const {pad,play,state,step,press,tap,find,reset,dt}=require('./roam.cjs').pilot(engine,api);
 const key='threeGardens.rider.1860.solo';
 const original=api.localStorage.getItem(key),saved=()=>JSON.parse(api.localStorage.getItem(key+'.ramble'));
 const soldiers=()=>story.encounter().soldiers;
 const labels=()=>find('stHand').children.filter(e=>!e.hidden).map(e=>e.textContent);
 const control=()=>find('stHand').children.find(e=>e.dataset.key==='KeyJ'&&!e.hidden);
 const gem=()=>scene.getObjectByName('杨九 · 掌心的碎瓷');
 const flying=()=>scene.getObjectByName('引路 · 青花碎瓷');
 function go(where='gate'){
    reset();story.actions.quit();story.actions.goOutside(where);play(.25);
    if(where==='again')return;
    if(day.id!==4){
      tap('Escape');play(.19);assert.equal(state().mode,'pause');
      const area=find('stPage').children.find(e=>e.id==='stSkies');
      area.children.find(e=>e.dataset.sky==='4').click();
      play(.15);assert.equal(day.id,4)
    }
    if(!state().crouch)tap('KeyC');play(.27);
    const move=on=>pad?pad.steer(0,on?-1:0):press('KeyW',on);
    move(true);play(38,q=>q.p.z<=1192.79);move(false);play(.32);
    const q=state();assert(q.underPalm?.near&&q.p.hp===100&&q.crouch);
    assert.equal(q.shotCount,0)
 }
 go();
 assert(!state().underPalm.state&&gem().visible);
 const meet=saved();
 press('KeyH',true);play(.2);assert(!state().underPalm.listening&&!state().underPalm.available);
 press('KeyH',false);play(.18);assert(!state().underPalm.state);
 press('KeyH',true);play(2.4,q=>q.underPalm?.available);
 assert(state().underPalm.available&&state().underPalm.state==='heard');
 if(pad)assert(labels().includes('让他扔'));
 const heard=saved();
 assert.deepEqual([heard.x,heard.z,heard.palm],[meet.x,meet.z,'heard']);
 assert(gem().visible&&!flying().visible);
 tap('Escape');play(.16);assert.equal(state().mode,'pause');
 reset();go('again');assert(!state().underPalm&&!gem().visible);
 assert.deepEqual(saved(),heard);
 reset();story.actions.quit();story.actions.goOutside();play(.14);
 assert(state().crouch);
 assert(Math.hypot(state().p.x-heard.x,state().p.z-heard.z)<.08);
 go();
 assert(state().underPalm.state==='heard'&&gem().visible);
 const second=saved();
 press('KeyH',true);play(2.8,q=>q.underPalm?.available);assert(state().underPalm.available);
 assert(soldiers().filter(e=>e.activity==='搜寻').length<=1,'身边所有人都赶来找动静');
 const kit=()=>{const q=state();return [q.ammo,q.stock,q.pistol,q.shotCount,q.kills,q.kit.cloth]};
 const held=kit();tap('KeyJ');
 let result,open=0,air=0,d=0,peak=0,seen=0;
 for(let j=0;j*dt<6.6;j++){
    const q=step(),g=q.underPalm,chip=gem(),ball=flying(),a=soldiers();
    assert(!g.available);
    if(!g.sent){assert(chip.visible&&!ball.visible);open++}
    if(g.sent&&!g.landed){
       assert(!chip.visible&&ball.visible);
       if(!air){
         d=chip.getWorldPosition(cam.position.clone()).distanceTo(ball.position);
         assert(d<.004,'从掌心离手');
         const spin=chip.getWorldQuaternion(ball.quaternion.clone());
         const size=chip.getWorldScale(ball.scale.clone());
         assert(spin.angleTo(ball.quaternion)<.006,'离手时的方向');
         assert(size.distanceTo(ball.scale)<.002,'离手时的大小');
         assert(g.sent.at-g.toss>.36&&g.sent.at-g.toss<.56)
       }
       peak=Math.max(peak,ball.position.y);air++
    }
    if(!g.landed)assert(!a.some(e=>e.inquiry?.kind==='china'),'没落地就听见');
    else{
      result=g;
      const reacting=a.filter(e=>e.inquiry?.kind==='china');
      for(const e of reacting)assert(Math.hypot(e.inquiry.x-g.hit.x,e.inquiry.z-g.hit.z)<.001);
      assert(reacting.filter(e=>e.inquiry.role==='probe').length<=1);
      if(reacting.some(e=>e.inquiry.role==='probe'))seen++
    }
 }
 assert(open>1&&air>3&&seen*dt>1&&result&&result.state==='thrown');
 assert(result.landed-result.sent.at>.5&&result.landed-result.sent.at<.84);
 assert(Math.hypot(result.hit.x-result.sent.x,result.hit.z-result.sent.z)>5.6);
 assert(peak>result.sent.y+.21&&peak<1.3);
 const done=saved();
 assert.deepEqual([done.x,done.z,done.palm],[second.x,second.z,'thrown']);
 assert.deepEqual(kit(),held);
 if(pad){
   assert(!labels().includes('让他扔'));
   assert.equal(control()?.dataset.wait,'已落地');
   tap('KeyJ');play(.14);assert(state().underPalm.listening);
   assert(!flying().visible)
 }
 press('KeyH',false);play(.43);
 if(pad)assert(!control()?.dataset.wait);
 go();press('KeyH',true);play(1.76);
 assert(state().underPalm.listening&&!state().underPalm.available&&!gem().visible&&!flying().visible);
 assert.equal(state().underPalm.state,'thrown');
 assert.equal(api.localStorage.getItem(key),original);reset();
 console.log(pad?'竖屏':'键鼠','杨九，两次进园再来相认。伏下、收手、让他扔、等落地、留岗与续档通过',open,air,seen,'离手间隙',d)
}
