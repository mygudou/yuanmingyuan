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
       assert(node.classList.contains('passedGun'),'接短铳应留在原处');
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
     assert.match(button.textContent,/手势|提杨九|问老兵|报平安|接药包|拾药包|看刻痕/);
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
   // A player looking at the shard should see both movements of the fingers.
   // Keep this heading fixed as Yang replies.
   if(chip()?.visible){
      const at=chip().getWorldPosition(cam.position.clone()),here=p().p;
      face(Math.atan2(at.x-here.x,here.z-at.z))
   }
   const returning=['iron','voice'].includes(p().ramble.westWord);
   press('KeyH',true);play(19,q=>returning?q.ramble.westWord==='home':
        brief?q.ramble.palm:q.ramble.palmSign);
   play(.17);report('杨九');assert(p().ramble.palm);
   if(process.env.INTERRUPT_SIGN&&!returning){
      assert(!brief&&p().ramble.palmSign&&p().underPalm.available);
      play(.53,q=>q.underPalm.fingers>.65);
      const token=chip(),warm=token.parent.getObjectByName('杨九 · 捏着碎瓷回信');
      assert(token.visible&&warm?.visible&&p().underPalm.fingers>.65);
      const from=p().elapsed;
      tap('KeyJ');
      // The event queues the throw now. Check its first rendered pose.
      assert(p().underPalm.toss!=null);step();
      assert(!warm.visible&&p().underPalm.toss!=null&&!p().underPalm.fingers);
      assert(token.visible);
      play(.77,q=>!!q.underPalm.sent);
      const after=p();
      assert(!token.visible&&after.underPalm.state==='thrown'&&after.underPalm.sent);
      assert(after.elapsed-from<.64&&after.shotCount===0&&after.ramble.palmSign);
      play(2,q=>!!q.underPalm.landed);
      assert(!token.visible&&p().underPalm.landed);
      console.log('松手中途掷瓷',after.elapsed-from,'落地',p().underPalm.landed)
   }else if(brief&&!returning)assert(!p().underPalm.fingers&&!p().ramble.palmSign);
   else{
      const piece=chip(),empty=p().ramble.palm==='thrown',palm=piece.parent;
      let opens=0,first=false,span=0,relax=false;
      const name=empty?'杨九 · 空手回信':'杨九 · 捏着碎瓷回信';
      const points=[];
      for(let i=0;i*dt<2.4;i++){
         const q=step(),v=q.underPalm,signal=scene.getObjectByName(name);
         if(!v)throw Error('手势还没做完');
         const hand=signal?.parent,mesh=hand?.children.find(o=>o.userData?.baseHand);
         if(i===0)console.log('手势起',JSON.stringify([v.fingers,v.signAt,palm.children.map(o=>[o.name,!!o.userData?.baseHand,o.type]),q.elapsed]));
         assert.equal(piece.visible,!empty);
         if(v.fingers>.61){
            if(!first)opens++;
            first=true;
            assert(signal?.visible&&!mesh?.visible);
            assert.equal(palm,hand);
            assert(signal.morphTargetInfluences[1]>.41);
            assert(signal.morphTargetInfluences[0]<.32);
            assert(signal.geometry!==mesh.geometry);
            assert(signal.geometry.morphAttributes.position.length===2);
            const pos=signal.getWorldPosition(cam.position.clone());
            points.push(pos);
            if(!empty){
               for(const point of [pos.clone(),piece.getWorldPosition(cam.position.clone())]){
                  const {x,y,z}=point.project(cam);
                  assert(Math.abs(x)<1&&Math.abs(y)<1&&Math.abs(z)<1,
                     '杨九回信时手或碎瓷在画外 '+[x,y,z].map(v=>v.toFixed(3)))
               }
            }
            span+=dt
         }else first=false;
         if(opens===1&&v.fingers<.05&&v.signAt!=null)relax=true;
         if(v.signAt==null){
            assert(!signal?.visible&&mesh?.visible&&!v.fingers);break
         }
      }
      console.log('杨九松手',opens,span,relax,empty);
      assert(opens===2&&span>.47&&relax);
      assert(points.length>=7&&points.every(v=>Number.isFinite(v.x+v.y+v.z)))
   }
   press('KeyH',false);
   if(p().ramble.westWord!=='home'){
      assert.equal(!!p().ramble.palmSign,!brief);
      assert.equal(!!saved().palmSign,!brief)
   }
 }
 const path=process.env.MESSAGE||'voice',brief=!!process.env.NAME_ONLY;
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
 assert.equal(offer(),saddle&&path!=='ask'?'报平安':path==='voice'?brief?'说起杨九':'松两下手':path==='ask'?'问老兵':'给他看刻痕');
 engage();step();report('招呼');
 assert(bank().waiting);
 assert.equal(bank().proof,path==='voice'?brief?'name':'word':path==='iron'?'steel':'ask');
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
