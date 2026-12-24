'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 const {story,scene,day,cam}=engine;
 const {pad,play,state,step,press,tap,find,reset,dt,walk,select,look,start}=require('./roam.cjs').pilot(engine,api);
 const key='threeGardens.rider.1860.solo';
 const original=api.localStorage.getItem(key),saved=()=>JSON.parse(api.localStorage.getItem(key+'.ramble'));
 const front=()=>story.encounter();
 const chip=()=>scene.getObjectByName('杨九 · 掌心的碎瓷');
 const p=state;
 function show(word){
   const q=state(),c=front(),w=c.sidearm;
   console.log(word,q.p.x.toFixed(2),q.p.z.toFixed(2),q.p.hp,q.shotCount,q.ammo,q.stock,
      +!!c.canTrade,w?[w.x,w.z,w.lift].map(v=>v.toFixed(2)).join('/'):'-',chip()?.visible,
      q.ramble.palm,q.kit.exchanged,q.mode,q.underPalm?.near,find('stPrompt').textContent);
   if(w)assert(!chip()?.visible)
 }
 function face(y){
   for(let i=0;i<22;i++){
     const a=y-state().yaw,b=Math.atan2(Math.sin(a),Math.cos(a));
     if(Math.abs(b)<.036)break;
     look(Math.max(-119,Math.min(119,b/.00255)),0);step()
   }
 }
 function go(key){
   reset();story.actions.quit();story.actions.goOutside(key);play(.56);
   assert.equal(state().mode,'play');assert.equal(state().ramble.active,true)
 }
 function follow(z){
   face(0);
   if(pad)pad.steer(0,-1);
   else{press('KeyW',true);press('ShiftLeft',true)}
   play(42,q=>q.p.z<=z||q.mode!=='play');
   if(pad)pad.steer(0,0);
   else{press('KeyW',false);press('ShiftLeft',false)}
   play(.28);show('近')
 }
    function take(probe=false){
       if(!pad){tap('Digit2');return}
       const node=find('stPrompt');
       if(!node.classList.contains('passedGun')){
          assert.match(node.textContent,/包扎/);
          tap('CatchPistol');return
       }
       assert(!node.hidden&&node.getAttribute('aria-disabled')!=='true');
       const pulse=(type,x=178)=>node.fire({type,pointerType:'touch',pointerId:963,button:0,
          clientX:x,clientY:264,target:node,currentTarget:node,preventDefault(){},stopPropagation(){}});
       if(probe){
          pulse('pointerdown');pulse('pointermove',213);pulse('pointerup',213);
          pulse('pointerdown');pulse('pointercancel');pulse('pointerup');
          assert(front().canTrade&&!state().kit.exchanged&&state().stock===18&&!state().ammo)
       }
       pulse('pointerdown');pulse('pointerup')
    }

 function swap(){
    press('Aim',true);play(.61);tap('Fire');play(.56);show('一');
    assert(!front().canTrade&&!front().sidearm);
    tap('Fire');play(.64);show('二');
    assert(!front().canTrade);
    press('Aim',false);play(.42);show('靠近');
    const a=front().sidearm;
    assert(a&&!chip().visible);face(Math.atan2(a.x-p().p.x,p().p.z-a.z));play(.18);show('手');
    assert(front().canTrade);take(true);play(.68);show('换枪');
    assert(!front().canTrade&&!front().sidearm&&p().kit.exchanged);
    assert.equal(p().shotCount,2);assert.equal(p().stock,17);assert.equal(p().ammo,1);
 }
 function keyLine(){
   const q=p();return [q.shotCount,q.kit.exchanged,q.weapon,q.ammo,q.stock,q.p.hp]
 }
 function saveLine(){
   const s=saved(),r=s.pack;
   return [r.shots,r.exchanged,s.weapon,r[s.weapon==='pistol'?'loadShort':'loadLong'],r.reserve,r.hp]
 }
 function clear(){
   press('KeyH',false);play(.31);tap('KeyG');play(.42);face(Math.PI);
   if(pad)pad.steer(0,-1);
   else{press('KeyW',true);press('ShiftLeft',true)}
   play(22,q=>q.p.z>1244||q.mode!=='play');reset();
   if(pad)pad.steer(0,0);
   play(13,q=>saved()?.pack.exchanged);
   show('撤走');
   console.log('手里',keyLine(),'散骑',saveLine(),saved().z);
 }
 go('gate');follow(1193.17);swap();
 const before=saved();assert(!before.pack.exchanged);
 press('KeyH',true);play(6.9,q=>q.underPalm?.available);show('趴');
 assert(p().underPalm?.available&&chip().visible&&!front().sidearm);
 tap('KeyJ');play(4.2);show('扔');assert.equal(p().ramble.palm,'thrown');
 assert.deepEqual(saved(),{...before,palm:'thrown'});
 clear();assert.deepEqual(saveLine(),keyLine());assert(saved().pack.exchanged);
 const spot=keyLine();reset();story.actions.quit();const last=saved();
 go('again');assert(!p().kit.exchanged&&p().stock===24&&p().ramble.trial);
 assert.deepEqual(saved(),last);assert(!front().sidearm);
 go();show('回来');assert.deepEqual(spot,keyLine());
 const site=story.actions.chartSites().find(x=>x.name.includes('杨九'));
 console.log('舆图',site?.name,site?.invitation);assert(site);
 go('bridge');assert(p().ride&&p().kit.exchanged&&p().stock===17);
 go('gate');follow(1193.17);assert(!front().canTrade&&!front().sidearm&&!chip()?.visible);
 assert.equal(api.localStorage.getItem(key),original);
 console.log('PASS',pad?'触屏':'键鼠','接枪、伏低、投瓷片、撤走、续骑、重返宫门')
}
