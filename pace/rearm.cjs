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
 function enter(third,z,bias){
   start();if(state().fps===third)tap('KeyV');
   assert.equal(state().fps,!third);
   play(.24);steer(0,-1);play(28,s=>s.p.z<=z);steer(0,0);play(.29);
   if(bias){
      steer(Math.sign(bias),0);play(1,s=>Math.abs(s.p.x-669)>=Math.abs(bias));steer(0,0);play(.22)
   }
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
