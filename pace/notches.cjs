'use strict';
// Fire both guns, then turn toward the palm on the stone. The same
// person can exchange a weapon, stay behind or ask the guard for help.
const assert=require('node:assert/strict');
module.exports=async (engine,api)=>{
 const {story}=engine;
 const {start,state,look,step,press,tap,walk,reset,play,pad,dt,find}=require('./roam.cjs').pilot(engine,api);
 const scene=()=>story.encounter();
 const saved=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
 const clamp=d=>Math.min(127,Math.max(-127,d));
 const line=(label,q=state())=>console.log(pad?'触屏':'键鼠',label,q.p.z.toFixed(2),q.p.hp,
   q.weapon,q.shotCount,q.ammo,q.stock,q.kit.exchanged||false,find('stPrompt').textContent);
 function steer(x,z){
    if(pad)return pad.steer(x,z);
    press('KeyW',z<0);press('ShiftLeft',z<0);
    press('KeyA',x<0);press('KeyD',x>0)
 }
 const gallery=[];
 async function once(choice){
    start();
    const listen=choice.startsWith('turn');
    const end=listen?1196.3:choice==='feet'?1191.55:1193.3;
    steer(0,-1);play(22,s=>s.p.z<=end);steer(0,0);play(.31);
    const startAmmo=state().stock;
    line('近');press('Aim',true);play(.62);
    tap('Fire');play(.59);line('一');
    assert(!scene().sidearm&&!scene().canTrade);
    tap('Fire');play(.61);line('向前');
    assert(!scene().canTrade);
    press('Aim',false);play(.38);
    let q=state();const e=scene().sidearm;
    assert(e&&q.shotCount===2&&!q.ammo&&q.stock===startAmmo);
    const face=y=>{
       for(let i=0;i<22;i++){
          let z=y-state().yaw;
          z=Math.atan2(Math.sin(z),Math.cos(z));
          if(Math.abs(z)<.053)break;
          look(clamp(z/.00255),0);step()
       }
    };
    const toward=Math.atan2(e.x-q.p.x,q.p.z-e.z);
    if(listen){
       // Turn with the speaker out of frame, leave time to read,
       // then approach and use the prompt, with no aim assist input.
       const pause=Number(choice.slice(4));
       assert(Number.isFinite(pause));
       const side=Math.sign(pause)||1,sub=find('rideSub');
       const where=()=>sub.hidden?'':sub.firstChild.textContent;
       face(toward-side*1.05);
       play(2.45,q=>q.mode!=='play'||where().includes(' · '));
       const found=where();
       assert.equal(found,'伤兵 · '+(side<0?'左前':'右前'));
       assert.doesNotMatch(find('stToast').textContent,/枪声引来追兵/);
       assert.doesNotMatch(find('stPrompt').textContent,/地上有线膛枪/);
       assert(!scene().canTrade);
       play(Math.abs(pause)*.54);
       face(toward);play(.23);
       if(Math.abs(pause)<2)assert.equal(where(),'伤兵 · 前头');
       const forward=on=>pad?pad.steer(0,on?-.64:0):press('KeyW',on);
       forward(true);play(2.5,q=>Math.hypot(q.p.x-e.x,q.p.z-e.z)<1.9);
       forward(false);play(.18);play(Math.abs(pause)*.46);
       assert(scene().canTrade);
       line(found);
       if(pad){
          const node=find('stPrompt');
          assert(node.classList.contains('passedGun')&&!node.hidden);
          for(const type of ['pointerdown','pointerup'])node.fire({type,pointerType:'touch',pointerId:1296,button:0,
             clientX:177,clientY:270,target:node,currentTarget:node,preventDefault(){},stopPropagation(){}})
       }else tap('Digit2');
       step();
       assert.equal(state().stock,startAmmo-1);
       assert(state().kit.exchanged&&state().ammo===1&&!state().reload);
       assert(!where().includes(' · '));
       play(.63);line('接住');
       assert(state().mode==='play'&&state().p.hp>0);
       assert.equal(state().shotCount,2);
       reset();return
    }
    face(toward);play(.21);line('近手');
    if(choice==='wait'){
       face(toward-2.33);play(.17);
       assert(!scene().canTrade);
       if(pad)assert(!story.actions.takeWord('sidearm'));
       face(toward);play(.22)
    }
    assert(scene().canTrade);
    assert.match(find('stPrompt').textContent,/接短铳/);
    function take(){
       if(!pad){tap('Digit2');return}
       const node=find('stPrompt');
       assert(node.classList.contains('passedGun'),'接短铳应留在原处');
       assert(!node.hidden&&node.getAttribute('aria-disabled')!=='true');
       const pulse=(type,x=178)=>node.fire({type,pointerType:'touch',pointerId:963,button:0,
          clientX:x,clientY:264,target:node,currentTarget:node,preventDefault(){},stopPropagation(){}});
       if(choice==='wait'){
          pulse('pointerdown');pulse('pointermove',213);pulse('pointerup',213);
          pulse('pointerdown');pulse('pointercancel');pulse('pointerup');
          assert(scene().canTrade&&!state().kit.exchanged&&state().stock===startAmmo&&!state().ammo)
       }
       pulse('pointerdown');pulse('pointerup')
    }
    if(choice==='hold'||choice==='wrap'){
       assert(pad);
       const start=state(),node=find('stPrompt');
       const touch=(button,type)=>button.fire({type,pointerType:'touch',pointerId:1334,button:0,
         clientX:177,clientY:275,target:button,currentTarget:button,preventDefault(){},stopPropagation(){}});
       assert(node.classList.contains('passedGun'));
       if(choice==='hold')touch(node,'pointerdown');
       const wounded=play(7.6,q=>q.p.hp<Math.min(start.p.hp,70)||q.mode!=='play');
       line('枪响');
       const hand=find('stHand').children.find(b=>b.dataset.key==='KeyE'&&!b.hidden);
       assert(wounded.p.hp>0&&wounded.p.hp<70&&scene().canTrade);
       assert(hand&&hand.textContent==='长按裹伤');
       assert(node.classList.contains('passedGun')&&!node.hidden);
       assert.equal(state().stock,startAmmo);assert(!state().ammo&&!state().kit.exchanged);
       if(choice==='hold'){
          assert(wounded.p.hp<start.p.hp);
          assert(node.classList.contains('accepting'));
          touch(node,'pointerup');step();
          assert(state().kit.exchanged&&state().ammo===1&&state().stock===startAmmo-1);
          assert(!state().bandage)
       }else{
          touch(hand,'pointerdown');play(.39);line('裹伤');
          assert(state().bandage>0);
          touch(hand,'pointerup');play(.27);line('收手');
          assert(!state().bandage&&!state().ammo&&!state().kit.exchanged);
          assert.equal(state().stock,startAmmo);
          assert(node.classList.contains('passedGun')&&scene().canTrade)
       }
       reset();return
    }
    if(choice==='knot'){
       // Open the fast packet, then stop and take the injured man's
       // loaded pistol. The old chamber and its paper are gone.
       assert.equal(state().weapon,'pistol');
       assert.equal(find('stLoadVerb').textContent,'快装');
       tap('KeyR');play(.85);q=state();
       assert(q.stock===startAmmo&&q.reload>0&&q.reload<1.44);
       tap('KeyR');play(.82);line('收手');
       assert(!state().reload&&state().stock===startAmmo);
       // His offer owns the middle of the screen. The reload button
       // stays available if we decide to keep our own pistol.
       assert.equal(find('stLoadVerb').textContent,'续装');
       assert(scene().canTrade)
    }
    if(choice==='load'){
       tap('KeyR');play(.81);q=state();line('装原铳');
       assert(!scene().canTrade&&!scene().sidearm&&!q.kit.exchanged&&q.reload>0&&q.stock===startAmmo);
       reset();return
    }
    take();q=step();line('接下');
    assert(q.kit.exchanged&&q.ammo===1&&!q.reload&&q.stock===startAmmo-1&&q.weapon==='pistol'&&!scene().canTrade);
    if(choice==='knot'){
       play(.47);tap('Fire');q=play(.78);
       line('接过再开');
       assert.equal(q.shotCount,3);
       assert(!q.ammo&&!q.reload&&q.stock===startAmmo-1);
       assert.equal(find('stLoadVerb').textContent,'装填');
       tap('KeyR');q=play(.26);
       assert(q.reload>2.74,'接枪后原来的袖包已用过');
       reset();return
    }
    if(choice==='fire'){
       tap('Fire');const fast=play(.69);line('接过就打');
       assert(fast.shotCount===3&&!fast.ammo&&!fast.reload&&fast.stock===startAmmo-1);
       assert(!scene().canTrade&&!scene().sidearm);reset();return
    }
    play(.64);assert(!scene().sidearm);
    assert.equal(state().shotCount,2);
    if(choice==='wait'){
       tap('Fire');q=play(.91);line('开火');
       assert(q.shotCount===3&&!q.reload&&!q.ammo&&!scene().canTrade&&!scene().sidearm);
       if(!pad)take();
       play(.27);assert.equal(state().stock,startAmmo-1);
       reset();return
    }
    press('KeyH',true);
    play(26,s=>s.cleared||s.mode!=='play');press('KeyH',false);play(1.1);line('停火');
    const read=()=>JSON.stringify([state().mode,state().id,state().cleared,state().ready,state().dist,state().ninth,state().speaker]);
    assert(state().ninth?.call,read());
    const rescue=choice!=='leave';
    if(rescue){
       tap('KeyU');
       let last=state().speaker,metres=0,turn=0,peak=0;
       for(let t=0;t<12;t+=dt){
          const n=step(),g=n.speaker,d=Math.hypot(g.x-last.x,g.z-last.z);
          assert(n.ninth?.called);
          const r=Math.atan2(g.x-last.x,g.z-last.z)-g.dir;
          if(d>.002)turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(r),Math.cos(r))));
          metres+=d;peak=Math.max(peak,d/dt);last=g;
          if(n.ninth.held&&g.care>.91)break
       }
       console.log('赶到',metres,peak,turn,state().speaker.gap);
       line('救人');
       assert(state().ninth.held&&state().ninth.arrived);
       assert(state().speaker.gap<.03&&metres>1&&peak<3.34&&turn<.204);
       play(.36)
    }
    else{
       // Walk to the free end of the next chest. Leave the wounded
       // man there without signalling and ask only for directions.
       face(Math.PI);
       steer(0,-1);play(4,s=>s.ready||s.p.z>1197.94);steer(0,0);play(.3);
       if(!state().ready){
          face(Math.PI/2);
          steer(0,-1);play(3,s=>s.ready||s.p.x>670.37);steer(0,0);play(.31)
       }
    }
    assert(state().ready,read());
    press('KeyE',true);play(1.67,s=>s.arrived||s.id);press('KeyE',false);play(6,s=>s.id>0);
    const at=state(),file=saved();
    assert.equal(at.id,1,read());
    const carry=s=>[s.kit.exchanged,s.kit.ninth,s.weapon,s.ammo,s.stock,s.shotCount,s.p.hp];
    console.log('留档',choice,carry(at));
    assert.equal(!!at.kit.ninth,rescue);
    assert(at.kit.exchanged&&file.pack.exchanged&&at.weapon==='pistol'&&at.ammo===1);
    assert.equal(at.stock,startAmmo-1);
    assert.equal(at.shotCount,2);
    tap('Escape');
    const tab=find('stTabs').children.find(el=>el.dataset.leaf==='history');
    assert(tab);tab.click();
    const words=el=>[el.textContent,...el.children.map(words)].join(' ');
    const memo=find('stPage').children.filter(el=>el.className==='paper-note').map(words).join(' ');
    console.log('纸背',memo.slice(0,118));
    assert.match(memo,/两道刻痕/);
    if(rescue)assert.match(memo,/杨九的短铳/);
    else assert.doesNotMatch(memo,/杨九/);
    story.actions.quit();story.actions.continue();story.actions.next();
    const after=play(.69);
    assert.deepEqual(carry(after),carry(at));assert(!scene().canTrade&&!scene().sidearm);
    reset();
    if(choice==='leave'||choice==='call')gallery.push(file);
    if(choice!=='call')return;
    story.actions.quit();
    const picker=require('./migration.cjs').filePicker(story,api);
    const {events,chapters}=require('./route.cjs').journey();
    const apiFile=require('./migration.cjs').transferCodec()({events,chapters,read:()=>({slot:file,best:0})});
    const portable=JSON.parse(apiFile.encode());
    const fileWith=pack=>({...portable,slot:{...portable.slot,pack}});
    for(const edit of [{exchanged:1},{exchanged:false},{exchanged:'true'},{shots:1},{loadShort:2},{reserve:201}])
       assert.equal(await picker.select(fileWith({...file.pack,...edit})),false,JSON.stringify(edit));
    assert(await picker.select(portable));picker.op('ApplySave');
    story.actions.continue();story.actions.next();
    assert.deepEqual(carry(play(.69)),carry(at));
    console.log('续关与导入，6 份错误记录均被拦下');
 }
 const choices=process.env.EXCHANGE||'call leave feet fire load wait';
 for(const item of choices.split(' '))await once(item);
 // Start the hillside from the real trade and test the effect
 // of a later message from the groom. No NPC state is injected.
 async function hillside(file){
   reset();story.actions.quit();
   const p=file.pack;
   const helped=!!p.ninth;
   const {events}=require('./route.cjs').journey(),index=events.findIndex(x=>x.id===132);
   const picker=require('./migration.cjs').filePicker(story,api);
   const slot={index,leg:0,found:1,elapsed:396,chapterTime:32,kills:0,saved:0,loot:0,safe:94,
     marks:0,ride:false,weapon:file.weapon,streak:0,completed:false,
     pack:helped?{...p,ninth:p.ninth==='hush'?'word':'road'}:p};
   const arc=events[index].arc;
   assert(await picker.select({game:'圆明三园·最后一骑',version:6,chapter:arc+1,best:arc,slot}));
   picker.op('ApplySave');story.actions.continue();story.actions.next();
   const at=play(64,s=>s.mode==='play'&&!s.transit);
   assert.equal(at.id,132);
   assert.equal(at.speaker.name,helped?'杨九':'散兵');
   const memory=require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname+'/../campaign/memory.js','utf8')+'\nGardenMemory');
   const line=memory.echo(slot.pack).find(([where])=>where==='铳柄')?.[1]||'';
   assert.match(line,helped?/杨九/:/没来得及问/);
   if(helped){
      walk(q=>q.ready||q.arrived,80);
      press('KeyE',true);play(2,q=>q.arrived);press('KeyE',false);
      assert(state().arrived);
      tap('Escape');assert.equal(state().mode,'pause');
      const words=story.actions.recentWords().join(' ');story.actions.resume();
      console.log('北坡',words.slice(-114));assert.match(words,/我哥刻的/);
      const next=play(12,q=>q.id===133);
      assert(next.id===133&&next.kit.exchanged&&next.kit.ninth);
      const sign=memory.echo({...slot.pack,ninthSign:true}).find(([where])=>where==='铳柄')?.[1];
      assert.match(sign,/两下手/)
   }
   console.log('重逢',at.speaker.name,line)
 }
 for(const file of gallery)await hillside(file);
 console.log('PASS',pad?'触屏':'键鼠',choices)
};
