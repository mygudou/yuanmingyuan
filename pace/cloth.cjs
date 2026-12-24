'use strict';
// Walk in through the front gate, then steer by one seam at most. The
// board, knot and both coats are the same objects the live camera sees.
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
 function second(what){
   const right=what==='right',third=right||what==='third',plain=what==='cord'||what==='board';
   const direct=what==='open'||what==='third';
   const id=right?0:2,sign=right?1:-1;
   enter(third,direct?1197:1199.2,direct?-1.5:0);
   let q,read=false;
   for(let n=0;n*dt<13.3;n++){
      const e=by(id);
      assert(e.hp&&e.visible&&!e.disarmed,what);
      const pin=scene().curtains[0];
      // Deliberately sight the right half of the board, beyond the
      // radius of the knot. Never aim through the hidden chest.
      q=point(plain?{x:pin.x+.404,y:pin.y,z:pin.z-.19}:e);
      if(direct&&e.activity==='装填'&&e.reload>2.1&&e.reload<6.67&&e.post&&!e.post.back){
        assert(q.target&&!q.sleeveHint&&!q.boardRead&&!q.muzzleCovered&&!scene().sight,
          '薄板后空出来的角度被整只底箱挡住了');
        read=true;break
      }
      if(q.sleeveHint){
        assert(!q.target&&!q.boardRead&&!q.muzzleCovered&&!q.raiseHint&&q.follow,what);
        assert.match(track(),q.sleeveHint<0?/往左一点/:/往右一点/)
      }
      if(q.boardRead){
        assert(!q.target&&!q.sleeveHint&&!q.muzzleCovered&&!q.raiseHint&&q.follow,what);
        assert.match(track(),/木障挡弹/);
        if(right)assert(!/红结/.test(track()),'另一块木障没有红结')
      }
      if(!direct&&(plain?/红结/.test(q.boardRead):q.sleeveHint===sign)){read=true;break}
      if(q.p.hp<10||q.mode!=='play')break
   }
   assert(read,JSON.stringify([what,q.elapsed,q.p.hp,q.p.x,q.p.z,track()]));
   const before=q,stock=q.stock,leader=by(id),cord=()=>scene().curtains[0];
   assert(!cord().cut&&before.shotCount===1&&before.kills===1);
   if(what==='cord'){
     for(let i=0;i<15&&scene().sight!=='cord';i++)q=point(cord());
     assert.equal(scene().sight,'cord');assert.match(track(),/射红结/);
   }else if(!plain){
     for(let i=0;!direct&&i<17&&!q.target;i++){
        look(sign*.042/leader.dist/(.00255*unit(q)),0);
        q=step()
     }
     assert(q.target&&!scene().sight&&!q.muzzleCovered&&!q.sleeveHint);
     if(!direct)assert((q.yaw-before.yaw)*sign>0&&Math.abs(q.yaw-before.yaw)<.048);
     if(!right){
        const at=by(id);
        for(let i=0;i<.36/dt;i++){
           const w=step(),t=by(id);
           if(Math.hypot(t.x-at.x,t.z-at.z)>.002||w.p.hp!==q.p.hp)break;
           assert(w.target&&!w.muzzleCovered,what+' 站稳后枪口自行滑回木板')
        }
     }
   }else assert(!q.target);
   tap('Fire');q=play(.73,s=>s.shotCount>=2);
   assert.equal(q.weapon,'pistol');assert(!q.ammo&&!q.drawingSecond&&!q.follow);
   assert.equal(q.shotCount,2);assert.equal(q.stock,stock);
   assert.equal(q.shotHits,what==='board'?1:2,what);assert.equal(q.kills,plain?1:2);
   assert.equal(by(id).hp,plain?leader.hp:0,what);
   assert.equal(cord().cut,what==='cord');
   if(what==='board')assert.match(find('stCallout').textContent,/掩体/);
   press('Aim',false);q=play(.54);assert(!q.boardRead&&!q.sleeveHint&&q.shotCount===2);
   if(what==='cord')assert(cord().height<.83&&!by(id).disarmed&&by(id).hp===100);
   console.log(pad?'触屏':'键鼠',what,before.p.x.toFixed(2),before.p.z.toFixed(2),before.boardRead||before.sleeveHint,q.shotHits,by(id).hp);
   reset()
 }
 for(const x of ['open','left','cord','board','right','third'])second(x)
};
