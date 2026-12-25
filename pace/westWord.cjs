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

 const tag=pad?'触屏':'键鼠',where='lake';
 const methods=()=>story.actions.chartSites();
 const site=()=>methods().find(q=>q.name.includes('西岸 · 老兵'));
 const legend=()=>find('stPrompt').textContent;
 const bank=()=>front().westSoldier;
 const offer=()=>front().westOffer;
 function report(tag){
   const q=p();const g=bank();
   console.log(tag,q.p.x.toFixed(2),q.p.z.toFixed(2),q.p.hp,q.shotCount,q.ammo,q.stock,q.ride,q.ramble.palm,q.ramble.westWord,
      q.ramble.westGift,offer(),legend(),g&&[g.dir,g.hand,g.lift,g.spread].map(x=>x.toFixed(3)))
 }
 function engage(){
   if(!pad)return tap('KeyU');
   const node=find('stPrompt');
   const button=find('stHand').children.find(e=>!e.hidden&&e.dataset.key==='KeyU');
   console.log('手上',node.textContent,node.classList.contains('tapChoice'),button?.textContent);
   if(button){
     assert.match(button.textContent,/手势|问老兵|报平安|接药包|拾药包|看刻痕/);
     tap('KeyU');return
   }
   assert(!node.hidden&&node.classList.contains('tapChoice')&&node.getAttribute('aria-disabled')!=='true');
   for(const type of ['pointerdown','pointerup'])
      node.fire({type,pointerType:'touch',pointerId:572,button:0,clientX:174,clientY:165,
        target:node,currentTarget:node,preventDefault(){},stopPropagation(){}})
 }
 function takeRoad(){
   go(where);assert(site());console.log('舆图',site().invitation);
   const proof=select(site().px,site().py,site().name);
   if(!p().ride){tap('KeyX');play(2.74)}
   const dist=walk(q=>!q.chart,347);
   console.log('到岸',Math.round(dist),proof.gap);report('马上');
   assert(bank());
   if(p().ride&&!saddle){tap('KeyX');play(1.58)}
   face(Math.atan2(bank().x-p().p.x,p().p.z-bank().z));
   play(.41);report('西岸')
 }
 function listen(){
   go('gate');
   if(day.id!==4){
     tap('Escape');play(.16);assert.equal(p().mode,'pause');
     const area=find('stPage').children.find(e=>e.id==='stSkies');
     area.children.find(e=>e.dataset.sky==='4').click();
     play(.2);assert.equal(day.id,4)
   }
   if(!p().crouch)tap('KeyC');play(.27);
   const move=on=>pad?pad.steer(0,on?-1:0):press('KeyW',on);
   move(true);play(38,q=>q.p.z<=1192.79);move(false);play(.32);
   show('伏低');assert(p().underPalm?.near);
   press('KeyH',true);play(7,q=>q.underPalm?.available||q.ramble.westWord==='home');
   play(.17);report('杨九');assert(p().ramble.palm);press('KeyH',false)
 }
 const path=process.env.MESSAGE||'voice';
 const saddle=!!process.env.MOUNT_LETTER;
 const drop=!!process.env.MISS_LETTER;
 if(path==='voice')listen();
 if(path==='iron'){
   go('gate');follow(1193.17);swap();
   press('KeyH',true);play(.22);clear();
   assert.deepEqual(saveLine(),keyLine());assert(saved().pack.exchanged&&!saved().palm)
 }
 takeRoad();
 const stock=p().stock;
 assert.equal(offer(),saddle&&path!=='ask'?'报平安':path==='voice'?'松两下手':path==='ask'?'问老兵':'给他看刻痕');
 engage();step();report('招呼');
 assert(bank().waiting);
 let length=0,n=0,peaks=0,last=false;
 for(let sec=0;sec<4.6;sec+=dt){
    const q=step(),s=bank();
    if(s.lift>.55&&s.spread>.63&&!last)peaks++;
    last=s.lift>.55&&s.spread>.63;
    if(s.lift>.23)length+=dt;
    if(n++%10===0)report('交谈');
 }
 assert.equal(p().ramble.westWord,path);assert.equal(saved().westWord,path);
 assert.equal(p().stock,stock);
 if(path!=='ask'){
   assert.equal(peaks,2);assert(length>1);
   report('老人');console.log('手势',peaks,length);
   if(offer()==='走近接药子'){
     if(pad)pad.steer(0,-1);else press('KeyW',true);
     play(4,q=>Math.hypot(q.p.x-bank().x,q.p.z-bank().z)<2.29);reset();
     if(pad)pad.steer(0,0);play(.35)
   }
   report('药包');assert.equal(offer(),'接纸药包');
   engage();
   const initial=bank().package;
   assert(initial&&bank().flight&&!p().ramble.westGift);
   assert.equal(p().stock,stock);assert.equal(saved().pack.reserve,stock);
   const frames=[];
   for(let i=0;i*dt<1.45&&bank().flight;i++){
      if(i===1&&drop)press('Aim',true);
      const q=step(),b=bank();
      if(!b.flight)break;
      const [t,d,miss]=b.flight;
      if(t<d){
        assert(!q.ramble.westGift);assert.equal(q.stock,stock);
        assert(b.package&&!b.shown);
        frames.push([t,...b.package])
      }
   }
   const err=frames.slice(2).map((row,i)=>((row[2]-2*frames[i+1][2]+frames[i][2])/(dt*dt)+9.81));
   console.log('离手',saddle?'骑马':'步行',initial,frames.length,Math.max(...err.map(Math.abs)));
   assert(frames.length>=4);assert(err.every(v=>Math.abs(v)<.04));
   if(drop){
      press('Aim',false);play(.85);
      const down=p().ramble.westDrop;
      report('落地');console.log('找到药包',down,bank().package,offer());
      assert(!p().ramble.westGift&&down&&p().stock===stock);
      assert.equal(offer(),'拾纸药包');
      go();play(.71);
      assert.deepEqual(p().ramble.westDrop,down);assert(bank().package&&!bank().shown);
      assert.equal(offer(),'拾纸药包');
      engage();play(.4);
   }
   report('收下');
   assert(p().ramble.westGift&&saved().westGift);assert.equal(p().stock,stock+6);
   assert.equal(p().ramble.sleeve?.source,'west');assert.equal(saved().sleeve?.source,'west');
   assert(!bank().shown);tap('KeyU');play(.87);assert.equal(p().stock,stock+6);
   const health=p().p.hp;
   go();report('回来');assert(!p().ramble.westDrop&&p().ride===saddle);
   assert(p().ramble.westGift&&p().stock===stock+6&&p().p.hp===health);
   assert.equal(p().ramble.sleeve.source,'west');
   listen();assert.equal(p().ramble.westWord,'home');assert.equal(saved().westWord,'home')
 }else{
   assert.equal(peaks,0);listen();takeRoad();assert.equal(offer(),saddle?'报平安':'松两下手');engage();play(4.7);
   report('还信');assert.equal(p().ramble.westWord,'voice')
 }
 assert.equal(api.localStorage.getItem(key),original);
 console.log('PASS',tag,path,'西岸相认、话与弹药分开，战役未动')
}
