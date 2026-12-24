'use strict';
// Take a look around between two shots at the front gate.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story,cam}=engine;
 const {start,state,look,step,press,tap,reset,play,pad,dt,find}=require('./roam.cjs').pilot(engine,api);
 const eye=cam.position.clone(),track=()=>find('stTrack').textContent;
 const scene=()=>story.encounter(),by=id=>scene().soldiers.find(e=>e.id===id);
 const clamp=d=>Math.min(127,Math.max(-127,d));
 const unit=q=>1-q.ads*(q.fps&&q.weapon==='rifle'?.63:.49);
 function steer(x,z){
    if(pad)return pad.steer(x,z);
    press('KeyW',z<0);press('ShiftLeft',z<0);
    press('KeyA',x<0);press('KeyD',x>0)
 }
 function offset(e){
    const v=eye.set(e.x,e.chest??e.y,e.z).project(cam),m=cam.projectionMatrix.elements;
    const x=Math.atan(v.x/m[0]),y=-Math.atan((v.y-.1)/m[5]);
    return {x,y,d:v.z>1?10:Math.hypot(x,y)}
 }
 function point(e){
    const {x,y}=offset(e),k=unit(state());
    look(clamp(x/(.00255*k)),clamp(y/(.00226*k)));return step()
 }
 function approach(third,z,bias){
   start();if(state().fps===third)tap('KeyV');
   assert.equal(state().fps,!third);
   play(.24);steer(0,-1);play(28,s=>s.p.z<=z);steer(0,0);play(.29);
   if(bias){
      steer(Math.sign(bias),0);play(1,s=>Math.abs(s.p.x-669)>=Math.abs(bias));steer(0,0);play(.22)
   }
   assert(state().p.hp>0)
 }
 function enter(third,z,bias){
   approach(third,z,bias);
   assert.equal(state().p.hp,100);press('Aim',true);play(.69);
   const nearest=scene().soldiers.filter(e=>e.visible&&!e.leaving&&!e.disarmed&&e.hp&&e.seen)
      .sort((a,b)=>offset(a).d-offset(b).d)[0];
   assert(nearest);
   let q;
   for(let i=0;i<22;i++){
      q=point(by(nearest.id));
      if(q.ads>.91&&q.target)break
   }
   assert(q.target);tap('Fire');q=step();assert.equal(q.shotHits,1);
   assert(q.follow&&!q.ammo);play(.53)
 }

 const keytext=(key,re)=>{
   const box=api.document.createElement('section');
   story.actions.options(box);
   const get=b=>b.dataset.rule===key?b:b.children.map(get).find(Boolean);
   const b=get(box);assert(b&&!b.disabled);
   for(let i=0;re&&i<6&&!re.test(b.textContent);i++)b.click();
   if(re)assert.match(b.textContent,re);
   return b.textContent
 };
 // First shot on the left. Lower, raise and wait at the same
 // bearing on the right. Another coat can cross the first.
 if(process.env.TRACK_COAT){
   const read=()=>pad?/再点射击/:/再扣扳机/;
   function again(late){
     enter(true,1197,-1.464);
     const ammo=state().stock;
     press('Aim',false);play(.875);press('Aim',true);play(.352);
     for(let i=0;i<56&&by(2).hp;i++){
        const q=point(by(2));
        if(q.ads>.89&&q.target&&!scene().sight&&offset(by(2)).d<.009&&by(2).activity!=='退回掩体')break
     }
     if(late){
        for(let i=0;i*dt<4.6;i++){
           if(by(2).activity==='瞥见侧面'&&by(2).knee>.91)break;
           if(by(2).knee>.40)point(by(2));else step()
        }
        for(let i=0;i<6;i++){point(by(2));if(offset(by(2)).d<.0025)break}
     }
     const before=state(),a=before.yaw,b=before.pitch;
     assert(before.follow&&before.target&&before.shotCount===1);
     assert.match(track(),read());
     let seen=0,turn=0,absent=0,first=0;
     const until=before.elapsed+6.5;
     for(let i=0;i*dt<6.5;i++){
        const q=step(),e=by(2);
        if(q.p.hp<20||q.elapsed>=until)break;
        assert.equal(q.shotCount,1);
        assert.equal(q.stock,ammo);
        if(!q.follow)continue;
        if(!q.target){
           assert.doesNotMatch(track(),read());
           if(track()==='可用短铳补射')absent++;
           if(q.sleeveHint){
              assert.equal(q.sleeveHint,1);
              assert.equal(track(),'往右一点');
              assert(e.hp&&e.visible&&offset(e).x>0);
              assert.equal(q.yaw,a);assert.equal(q.pitch,b);
              if(!turn)first=q.elapsed;
              turn++
           }
        }else if(read().test(track()))seen++
     }
     assert(seen&&absent);
     if(pad)assert(turn>0&&turn*dt<.65);
     else assert.equal(turn,0,'交错和掩住时不能指向第二件衣服');
     console.log(pad?'竖屏':'键鼠',late?'停过再瞄':'举枪',seen,'帧对上',absent,'帧留弹',turn,'帧向右',first.toFixed(3));
     reset()
   }
   again(false);again(true);return
 }
 function hip(name){
   const easy=name==='easy',hard=name==='hard',quiet=name==='quiet';
   const old=name==='legacy'||name==='off';
   if(old)keytext('followShot',name==='legacy'?/再瞄/:/原枪/);
   if(hard||easy)keytext('difficulty',hard?/险境/:/低/);
   if(quiet)start();
   else{approach(name==='third',hard?1207:1197,hard?0:-1.5);play(.29)}
   const reverse=name==='reverse',held=name==='hold';
   if(reverse){tap(pad?'SwapGun':'Digit2');play(.74)}
   const centre=id=>{
      for(let i=0;i<14;i++){
         const q=point(by(id));
         if(offset(by(id)).d<.009&&q.target)return
      }
   };
   const timer=()=>{
      const t=find('stTrack');
      return t.classList.contains('drawGrace')?Number(t.style.getPropertyValue('--draw-left')):0
   };
   if(!quiet&&!hard&&name!=='miss')centre(0);
   else if(!quiet){look(0,-119);step()}
   const before=state(),firstHit=Number(!quiet&&!hard&&name!=='miss');
   assert(!before.ads&&before.ammo===1&&before.shotCount===0,name);
   const rim=()=>find('stShoot').classList.contains('inRange');
   if(pad)assert.equal(rim(),!!firstHit,name+' 准星对上后');
   if(held)press('Fire',true);else tap('Fire');
   const first=step(),allowed=!old&&!hard&&!quiet;
   assert.equal(first.follow,allowed,name);
   assert.equal(first.shotHits,firstHit,name);
   if(allowed){
      assert.match(track(),/补射/);
      assert(timer()>.96&&timer()<=1,'第一枪 '+name+' '+timer())
   }else assert.equal(timer(),0);
   // During the gate's first shot both the men and the invitation
   // slow down. Measure the same elapsed field time as the player.
   if(name==='expire'||name==='end')play(4,q=>q.elapsed-first.elapsed>=(name==='expire'?2.61:2.39));
   else play(held?1.3:name==='quick'?0:.34);
   if(held)press('Fire',false);
   if(name==='raise'){press('Aim',true);play(.59)}
   if(name==='pause'){tap('Escape');play(.28);story.actions.resume();step()}
   if(name==='smoke'){tap('KeyG');step()}
   if(name==='air'){look(0,-119);step()}
   if(!hard&&!['quiet','quick','pause','smoke','end','expire','reload','air'].includes(name))centre(2);
   const ready=allowed&&!['pause','smoke','expire'].includes(name),next=state(),left=timer();
   assert.equal(next.shotCount,1,name+' 长按连发');
   assert.equal(next.follow,ready,name);
   if(name==='raise'||!ready)assert.equal(left,0,name);
   else{
      assert(left>0&&left<=1,name+' '+left);
      assert(Math.abs(left-(1-(next.elapsed-first.elapsed)/2.5))<.0006,name+' 补射时间 '+left);
      if(name==='end')assert(left<.05);
      if(held)assert(left<.6)
   }
   if(pad&&['first','third','air','miss','reverse','easy','legacy','off','quiet'].includes(name))
      assert.equal(rim(),ready&&name!=='air',name+' 换手前');
   const pen=find('stReticle').getContext('2d'),lines=[];
   const move=pen.moveTo;
   pen.moveTo=(x,y)=>{if(y===-3.7&&x>0)lines.push(x);move.call(pen,x,y)};
   if(name==='reload')tap('KeyR');else tap('Fire');
   if(name==='turn')look(119,0);
   if(name==='many'){tap('Fire');tap('Fire')}
   const fired=play(.65),load=!ready||name==='reload',cancel=name==='turn';
   pen.moveTo=move;
   if(!load&&!cancel){
      assert(lines.length>0&&lines.every((x,i)=>i===0||x<lines[i-1]),name+' 拔枪 '+lines.join(','))
   }else assert(!lines.length,name);
   const hits=firstHit+Number(!load&&!cancel&&!['quick','air','end'].includes(name));
   assert.equal(fired.shotCount,load||cancel?1:2,name);
   assert.equal(fired.shotHits,hits,name);
   assert.equal(fired.reload>0,load,name);
   assert.equal(fired.stock,before.stock,name);
   assert.equal(fired.ammo,Number(cancel),name);
   assert.equal(fired.weapon,load||reverse?'rifle':'pistol',name);
   assert(!fired.follow&&!fired.drawingSecond&&!timer(),name);
   console.log(pad?'触屏':'键鼠','没举枪',name,before.p.hp,fired.p.hp,left,fired.weapon,
      fired.shotCount,fired.shotHits,fired.ammo,fired.stock,fired.reload.toFixed(2));
   if(name==='raise')press('Aim',false);
   if(hard||easy)keytext('difficulty',/标准/);
   if(old)keytext('followShot',/连点/);
   reset()
 }
 if(process.env.FROM_HIP){
    assert.match(keytext('followShot'),/连点/);
    const checks=process.env.FROM_HIP==='all'?
       'first third quick hold turn reload air miss expire end many quiet pause smoke raise reverse legacy off easy hard':process.env.FROM_HIP;
    for(const name of checks.split(' '))hip(name);
    return
 }
 function next(option){
   const legacy=option==='legacy';
   if(legacy)keytext('followShot',/仅按住|持续瞄准|按住补射/);
   const third=option==='shoulder';
   const e=()=>by(2);
   enter(third,1197,-1.5);
   const start=state(),stock=start.stock;
   const label=(...s)=>console.log(pad?'触屏':'键鼠',option,...s);
   label(keytext('followShot'),start.combat,start.weapon,start.elapsed,stock,start.follow,start.p.hp,e().activity);
   assert(e()?.hp>0&&start.follow&&start.ammo===0);
   press('Aim',false);
   const test=option==='instant'?0:option==='slow'?4.1:.36;
   if(option==='move')steer(1,0);
   if(option==='pause'){tap('Escape');play(.41);assert.equal(state().mode,'pause');story.actions.resume();}
   if(option==='manual')tap('KeyR');
   if(option==='smoke')tap('KeyG');
   if(option==='hip')tap('Fire');
   let q=play(test);
   if(option==='graze'||option==='linger'){
      assert.equal(start.p.hp,100);
      q=play(2.16,s=>s.p.hp<100);
      label('垂枪负伤',q.elapsed-start.elapsed,q.p.hp,track());
      assert(q.p.hp>0&&q.p.hp<100);
      if(option==='linger')q=play(3.24-(q.elapsed-start.elapsed));
      assert(q.shotCount===1&&!q.drawingSecond&&!q.follow&&!q.reload)
   }
   if(option==='move'){steer(0,0);play(.11)}
   if(option==='hip'||option==='manual'){
     assert(q.reload>0&&!q.follow&&q.shotCount===1&&q.stock===stock);
     label('原枪装填',q.reload);reset();return
   }
   assert(!q.reload&&!q.follow&&q.shotCount===1&&!q.drawingSecond&&q.ammo===0);
   press('Aim',true);
   if(option==='instant')q=step();
   else q=play(.34);
   for(let n=0;n<22&&e().hp;n++){
      q=point(e());if(q.ads>.87&&q.target&&!scene().sight&&Math.abs(offset(e()).x)<.011)break
   }
   label('瞄回来',q.follow,q.target,track(),q.ads,q.elapsed,e().activity);
   const yes=!['slow','smoke','pause','legacy','linger'].includes(option);
   if(!yes){
     tap('Fire');q=play(.33);
     label('下次',q.weapon,q.reload,q.shotCount,q.shotHits,q.stock);
     assert(!q.follow&&q.reload>0&&q.shotCount===1&&q.stock===stock&&q.weapon==='rifle');
   }else{
     assert(q.target&&q.follow&&q.weapon==='rifle'&&q.shotCount===1);
     assert.match(track(),/补射/);
     if(option==='wait'){
       q=play(.53);assert(q.follow&&!q.drawingSecond&&q.shotCount===1&&!q.ammo);
       tap('KeyR');q=play(.35);assert(q.reload>0&&q.shotCount===1&&!q.follow)
     }else{
       // A man running across the line must intercept the ball.
       const line=()=>scene().soldiers.filter(g=>g.visible&&g.hp&&!g.leaving).map(g=>{
          const {x,y}=offset(g);return [g.id,+g.dist.toFixed(3),+(g.dist*x).toFixed(3),+(g.dist*y).toFixed(3)]
       });
       const before=line(),aim=[before];
       tap('Fire');if(option==='cancel')press('Aim',false);
       q=play(.71,v=>{if(v.shotCount===1)aim.push(line());return v.shotCount>=2});
       const abort=option==='cancel';
       label('第二次',q.weapon,q.p.hp,q.shotCount,q.shotHits,q.kills,q.ammo,q.stock,e().hp);
       assert.equal(q.shotCount,abort?1:2);assert.equal(q.shotHits,abort?1:2);
       assert(q.stock===stock&&!q.reload&&q.ammo===+abort&&q.weapon==='pistol');
       if(abort)assert(e().hp>0&&!q.follow&&!q.drawingSecond);
       else{
         const hit=before.filter(([id])=>by(id)?.hp===0);
         assert.equal(hit.length,1,JSON.stringify([aim,hit]));
         if(hit[0][0]!==2){
            label('前排先中',JSON.stringify([hit,aim]));
            assert(hit[0][1]<e().dist&&aim.flat().some(([id,d,x,y])=>id===hit[0][0]&&Math.abs(x)<.48&&Math.abs(y)<.71),'没有穿过瞄线');
            assert.equal(e().hp,100)
         }
       }
     }
   }
   press('Aim',false);if(legacy)keytext('followShot',/再瞄/);
   reset()
 }
 for(const item of (process.env.CASES||'pair instant move shoulder wait cancel slow smoke hip pause manual legacy').split(' '))next(item)
};
