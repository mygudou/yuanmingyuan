'use strict';
// Reuse the courtyard and the western bank run. Change direction with
// the camera and feet only. A diversion on the map is optional.
const assert=require('node:assert/strict');
module.exports=function landing(engine,api){
 return require('./willow.cjs')(engine,api,pilot=>{
   const {play,step,tap,look,press,walk,select,pad,saved,story,state,dt,find,note}=pilot;
   const bypass=!!process.env.NO_GROOM,back=!!process.env.RETURN||bypass,shot=!!process.env.CUT;
   const seen=()=>{
     const q=state(),a=q.south;
     console.log(q.id,q.mode,q.p.x.toFixed(2),q.p.z.toFixed(2),q.boatKey,a?.phase,a?.d.toFixed(2),
       a?.fright.toFixed(2),a?.step,q.p.hp,q.shotCount,q.stock,q.kit.moments.slice(0,2));
     return q
   };
   function hand(word){
      const q=seen();
      assert.equal(q.boatKey,word);
      assert.equal(find('stDist').textContent,Math.round(q.south.d)+' 米');
      if(word==='系缆')assert.match(find('stGoal').textContent,back?/东桥/:/东柳/);
      if(pad){
         const btn=find('stHand').children.find(b=>!b.hidden&&b.dataset.key==='KeyU');
         assert(btn);assert.equal(btn.textContent,word)
      }else assert(find('stGoal').textContent.includes(word));
      tap('KeyU')
   }
   function turn(x,z,go){
      for(let i=0;i<450;i++){
         const q=state(),a=Math.atan2(x-q.p.x,q.p.z-z)-q.yaw,d=Math.atan2(Math.sin(a),Math.cos(a));
         if(go?Math.hypot(q.p.x-x,q.p.z-z)<.37:Math.abs(d)<.065)break;
         if(Math.abs(d)>.011)look(Math.max(-133,Math.min(133,d/.00255)),0);
         press('KeyW',!!go&&Math.abs(d)<.17);step()
      }
      press('KeyW',false);play(.28)
   }
   note('南口有船');const start=seen();
   assert.equal(start.id,19);
   assert(start.south.shown&&start.south.crew&&start.south.held);
   assert(!start.boatKey&&!start.south.rope);
   if(bypass){
      assert(!start.mayWhistle);assert(!start.kit.firstRide?.helped);
      walk(q=>q.p.x>=664.4,12);turn(665.85,1009.74,true);
      hand('招船');play(.144);
      look(97,0);step();
      const glance=state().yaw;
      play(2.82);
      assert(Math.abs(state().yaw-glance)<.001,'手动接管镜头');
      assert.equal(seen().south.phase,'caught');
      assert.equal(saved().pack.moments[1],'-');
      select(704.2,996,'东柳');walk(q=>!q.chart||q.ready||q.arrived||q.id!==19,48)
   }
   if(back){
      walk(q=>q.id!==19||q.ready||q.arrived,45);
      if(state().id===19){press('KeyE',true);play(6,q=>q.id===20);press('KeyE',false)}
      play(.62);seen();assert.equal(state().id,20);
      assert.equal(state().kit.willow,bypass?undefined:'near');
      select(665.85,1009.74,'南码头');walk(q=>!q.chart,55);seen()
   }else walk(q=>q.p.x>=664.4,12);
   turn(665.85,1009.74,true);
   turn(665,1016.5,false);
   seen();assert(state().south.step);
   if(state().ride){tap('KeyX');play(2.8);assert(!state().ride)}
   if(shot){
     tap('KeyR');play(.4);play(10,q=>q.ammo&&!q.reload);play(.32);
     assert.equal(state().ammo,1);
     hand('招船');play(.63);assert.equal(state().south.phase,'cast');
     press('Fire',true);play(.16);press('Fire',false);
     play(.44);const q=seen();
     assert.equal(q.shotCount,start.shotCount+1);assert.equal(q.south.phase,'adrift');
     assert(!q.south.rope&&q.south.fright>0&&!q.boatKey);
     play(8,q=>q.boatKey);play(.22)
   }
   const recent=saved();
   hand('招船');play(.74);
   const up=seen();
   assert(up.south.rope&&up.south.crew&&up.south.held);
   assert.equal(up.south.phase,'cast');assert(up.south.to[1]>1.25);
   tap('Escape');assert.equal(state().mode,'pause');play(3);
   assert.deepEqual(up.south,state().south);assert.deepEqual(saved(),recent);
   story.actions.resume();play(1.62);const down=seen();
   assert(down.south.rope&&down.south.held);
   assert.equal(down.south.phase,'caught');assert(down.south.to[1]<up.south.to[1]-.4);
   assert(Math.abs(down.south.to[0]-664.42)<.03&&Math.abs(down.south.to[2]-1011.54)<.03);
   if(!shot&&!back){
     hand('系缆');play(.29);assert.equal(state().south.phase,'pull');
     press('KeyS',true);play(1.71);press('KeyS',false);play(.23);
     assert.equal(seen().south.phase,'caught');assert.deepEqual(saved(),recent);
     turn(665.85,1009.74,true)
   }
   hand('系缆');play(1.48);
   const tied=seen();
   assert.equal(tied.south.phase,'tied');assert(tied.arrived&&tied.south.slack<.26);
   assert.equal(tied.p.hp,100);assert.equal(tied.kills,1);
   assert.deepEqual(saved(),recent);
   play(7,q=>q.mode==='cleared');
   const end=seen();assert.equal(end.mode,'cleared');
   assert.equal(end.kit.moments[1],back?'3':'2');
   assert.equal(saved().pack.moments,end.kit.moments);
   assert.equal(saved().pack.willow,back&&!bypass?'near':undefined);
   assert.equal(saved().index,15);
   assert.equal(saved().pack.reserve,end.stock);
   assert.equal(saved().pack.supplied,1);
   assert.equal(end.shotCount,start.shotCount+Number(shot));
   story.actions.next();assert.equal(state().id,25);
   story.actions.next();play(4);assert.equal(state().id,25);
   assert.equal(state().south,null);
   // The third chapter issues two rounds, one now and one at stop 25.
   const chapter=seen();assert.equal(chapter.stock,end.stock+1);
   assert.equal(chapter.kit.supplied,2);assert.equal(chapter.kit.refill,end.kit.refill);
   tap('Escape');story.actions.quit();story.actions.continue();story.actions.next();play(4);
   const q=seen();assert.equal(q.id,25);assert.equal(q.mode,'play');
   assert.equal(q.kit.moments,end.kit.moments);
   assert.equal(q.stock,chapter.stock);assert.equal(q.shotCount,end.shotCount);
   assert.equal(q.kit.supplied,2);assert.equal(q.kit.refill,chapter.kit.refill);
   console.log('接缆',pad?'触屏':'键鼠',bypass?'另走东柳再折回':back?'先取票':shot?'重招船':'松手后再系',dt,q.kit.moments.slice(0,2),q.stock,q.p.hp)
 })
}
