'use strict';
const assert=require('node:assert/strict');
// The folded sheet has no inventory entry. Launch and steer through
// the same actions as a player walking over from the water clock.
module.exports=async(engine,api)=>{
 const {story,cam}=engine;
 const {pad,play,look,dt,state,press,tap,find,step,reset}=require('./roam.cjs').pilot(engine,api);
 const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const log=tag=>{
   const q=state(),f=v=>Number.isFinite(v)?+v.toFixed(3):v;
   console.log(tag,f(q.elapsed),f(q.p.x),f(q.p.z),f(q.pitch),q.skiffAction,
      q.skiff?.phase,f(q.skiff?.x),f(q.skiff?.z),q.skiff?.strokes,q.skiff?.mark,
      find('stPrompt').textContent,find('stTrack').textContent);
   return q
 };
 function point(x,y,z){
    for(let n=0;n<21;n++){
       const q=state(),c=cam.position;
       const a=norm(Math.atan2(x-c.x,c.z-z)-q.yaw);
       const h=Math.atan2(c.y-y,Math.hypot(x-c.x,z-c.z))-q.pitch+Math.atan(.1/cam.projectionMatrix.elements[5]);
       if(Math.abs(a)<.004&&Math.abs(h)<.005)break;
       const clip=v=>Math.max(-113,Math.min(113,v));
       look(clip(a/.00255),clip(h/.00226));step()
    }
    return play(.29)
 }
 const save=()=>api.localStorage.getItem('threeGardens.rider.1860.solo'),before=save();
 reset();story.actions.quit();story.actions.goOutside('clock');
 let q=play(.38);
 log('水法入口');assert(q.pool.live&&!q.skiffAction&&q.skiff.phase==='rim');
 if(process.env.FROM_BACK){tap('KeyV');play(.39);assert(!state().fps)}
 press('KeyW',true);play(18.4,a=>a.p.x>=2010.27);press('KeyW',false);q=play(.71);log('到池沿');
 assert(q.p.x>2009.4&&q.p.x<2011.5);
 point(2011.597,.91,204);
 q=log('看朱印');
 assert.equal(q.skiffAction,'放纸船');
 press('Aim',true);q=play(.4);assert(!q.skiffAction);press('Aim',false);q=play(.82);
 assert.equal(q.skiffAction,'放纸船');
 tap('KeyJ');q=play(.26);log('经过石沿');
 assert(q.skiff.phase==='slide'&&q.skiff.y>.66);
 tap('KeyJ');q=play(.71);log('落水');assert.equal(q.skiff.phase,'sail');
 assert.equal(q.skiff.strokes,0);assert.equal(q.shotCount,0);
 if(process.env.HENG){
    const branch=process.env.HENG;
    assert(['take','alarm','quiet','call','book','remember','away','together'].includes(branch));
    if(branch==='call'){
       point(2014.23,.516,204.27);
       assert.equal(state().skiffAction,'拨水');
       tap('KeyJ');q=play(8.6);
       assert(q.skiff.net.noticed&&!q.skiff.net.tries);
       assert(!q.waterLetter&&!q.letterAction&&!q.shotCount);
       assert.equal(q.skiff.phase,'sail')
    }else if(branch==='quiet'){
       q=play(7.4);assert.equal(q.skiff.net.tries,0);
       assert(q.skiff.net.work==='skim'&&!q.skiff.net.noticed&&q.skiff.phase==='sail')
    }else{
       for(let i=0;i<14&&state().skiff.phase==='sail';i++){
          point(2013.45,.516,208.51);q=state();
          assert(q.skiffAction==='拨水'&&q.skiff.mark,'看向抄网');
          tap('KeyJ');q=play(.628);log('往抄网拨')
       }
       q=play(3.82);log('抄起');console.log(q.skiff.net);
       assert(q.skiff.phase==='basket'&&q.skiff.net.raised>.99);
       assert(q.skiff.net.work==='offer'&&q.skiff.net.tries===1);
       assert.equal(q.skiffAction,'放回水里');
       assert(Math.hypot(q.skiff.x-q.skiff.net.x,q.skiff.z-q.skiff.net.z)<.002);
       const n=q.skiff.strokes;
       if(branch==='book'||branch==='remember'||branch==='away'||branch==='together'){
          const read=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo.ramble')||'{}');
          assert.equal(q.letterAction,'听他念');
          assert(!q.waterLetter);tap('KeyL');q=play(.41);log('念给我听');
          assert.equal(q.waterLetter,'read');
          assert.equal(read().halfDay,'read');
          if(branch==='remember'){
             story.actions.quit();story.actions.goOutside('clock');play(.35);
             press('KeyW',true);play(18.21,x=>x.p.x>2010.28);press('KeyW',false);q=play(1.4)
          }else q=play(8.27);
          log('问后来');console.log('邀约',q.letterAction,q.skiff.net);
          assert.equal(q.letterAction,'叫他来看看');
          point(2021.88,2.74,204);
          if(state().pool.live)tap('KeyY');
          q=play(.245);assert(!q.pool.live&&q.letterAction);
          tap('KeyL');q=play(.21);
          assert.equal(q.waterLetter,'asked');assert.equal(read().halfDay,'asked');
          if(branch==='away'){
             story.actions.quit();story.actions.goOutside('clock');q=play(.71);
             assert.equal(q.waterLetter,'asked');assert(!q.letterAction);
             press('KeyW',true);play(18.21,x=>x.p.x>2010.28);press('KeyW',false);
             q=play(11.74);log('回来');
             assert.equal(q.skiff.net.keeper.mode,'watch');
             if(q.waterLetter==='asked'){
                assert(q.pool.live&&q.pool.slot!==12);
                assert.equal(q.letterAction,'一起看水');tap('KeyL');q=play(4.4)
             }
             assert.equal(q.waterLetter,'seen');assert.equal(read().halfDay,'seen');
             assert(q.pool.live&&!q.shotCount&&!q.letterAction);
             assert.equal(save(),before);
             console.log('PASS 托他等一会儿',pad?'触摸':'键鼠');return
          }
          q=play(10.56);log('在等');
          console.log('阿衡走到',q.skiff.net.keeper);
          assert.equal(q.skiff.net.keeper.mode,'watch');
          assert.equal(q.waterLetter,'asked');
          assert(!q.pool.live);
          assert.equal(q.letterAction,'一起看水');
          tap(branch==='together'?'KeyL':'KeyY');q=play(6.17);log('看水');
          assert(q.pool.live&&q.waterLetter==='seen');
          assert.equal(read().halfDay,'seen');
          assert.equal(q.shotCount,0);assert.equal(save(),before);
          story.actions.quit();story.actions.goOutside('clock');q=play(.63);
          assert(q.waterLetter==='seen'&&!q.letterAction&&q.pool.live);
          console.log('PASS 海晏堂半日假',pad?'触摸':'键鼠',branch);return
       }
       if(branch==='alarm'){
          point(2011.142,1.24,208.947);
          press('Aim',true);q=play(1.61);
          assert(q.skiff.net.fear>.44);
          press('Aim',false);q=play(.85)
       }else{
          tap('KeyJ');q=play(2.15)
       }
       assert.equal(q.skiff.phase,'sail');
       assert(q.skiff.z<208.4&&q.skiff.net.handed&&q.skiff.strokes===n);
       assert.equal(q.shotCount,0);log('送回');
       if(branch==='alarm'){
          assert(!q.letterAction&&!q.waterLetter&&q.skiff.net.keeper.away>0);
          q=play(17.74);
          assert.equal(q.skiff.net.keeper.mode,'rod');
          assert(q.skiff.net.keeper.grip>.98&&!q.shotCount&&!q.waterLetter)
       }
    }
    assert.equal(save(),before);
    console.log('PASS 阿衡',branch,pad?'触摸':'键鼠');return
 }
 point(2013.32,.516,201.74);
 q=log('点向左前');assert(q.skiff.mark&&q.skiff.mark.z<202.44);
 const z0=q.skiff.z,x0=q.skiff.x;
 tap('KeyJ');play(dt);tap('KeyJ');q=play(.78);log('水波到了');
 assert(q.skiff.strokes===1&&z0-q.skiff.z>.292);
 const z1=q.skiff.z;
 point(2012.86,.516,205.76);q=log('看右边');
 console.log('视点',cam.position.x,cam.position.y,cam.position.z);
 assert(q.skiff.mark&&q.skiff.mark.z>205.1);
 tap('KeyJ');q=play(.91);log('向右');
 assert(q.skiff.z-z1>.325);
 point(2021.88,2.74,204);
 q=log('再看水法');assert(q.pool.live&&q.pool.id!=null);
 tap('KeyY');q=play(1.56);assert(!q.pool.live&&q.skiff.wet<.15);
 assert.equal(q.skiffAction,'往回拨');
 tap('KeyJ');q=play(.57);log('往回拨');assert.equal(q.skiff.strokes,3);
 tap('KeyY');q=play(1.26);assert(q.pool.live&&q.skiff.wet>.48);
 assert.equal(q.shotCount,0);
 // Walk the boat down one bank, then hold the same control while
 // looking up. New waves cease after release and when it arrives.
 const gap=q=>Math.hypot(q.skiff.x-q.p.x,q.skiff.z-q.p.z);
 for(let i=0;i<6;i++){
    point(2014.17,.516,198.84);assert.equal(state().skiffAction,'拨水');
    tap('KeyJ');play(.64)
 }
 q=log('离岸');assert(gap(q)>3.52);
 point(2021.88,2.74,204);
 q=state();const start=q.skiff.strokes;
 assert.equal(q.skiffAction,'往回拨');
 press('KeyJ',true);q=play(9.25,s=>gap(s)<2.68);press('KeyJ',false);
 log('回岸');assert(gap(q)<2.68&&q.skiff.strokes>start+1);
 const stopped=q.skiff.strokes;
 q=play(1.22);assert.equal(q.skiff.strokes,stopped);
 assert.equal(q.shotCount,0);
 assert.equal(save(),before);
 story.actions.quit();
 assert(!state().skiff);
 story.actions.goOutside('clock');q=play(.33);
 assert.equal(q.skiff.phase,'rim');assert.equal(q.skiff.strokes,0);
 assert.equal(save(),before);
 console.log('PASS 海晏堂纸船',pad?'触摸':'键鼠',process.env.FROM_BACK?'身后':'眼前','拨水、停喷、再来；没扣枪也没改战役')
}
