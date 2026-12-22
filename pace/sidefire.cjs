'use strict';
// Observe the mesh that is actually drawn. A visible muzzle pointing
// forward with the camera aimed behind the horse is a failure even
// if the subsequent collision test could join it to the target.
const assert=require('node:assert/strict');
module.exports=async function checkSeat(engine,{load,press,tap,tick,look,dt,touch,release,find}){
 const {scene,Vector3,cam,story}=engine;
 const wrap=r=>Math.atan2(Math.sin(r),Math.cos(r));
 const state=()=>story.status();
 const root=scene.getObjectByName('小太监 · 火器');
 const center=new Vector3(),ray=new Vector3();
 const clamp=n=>Math.max(-133,Math.min(133,n));
 const swap=kind=>tap(touch?'SwapGun':kind==='rifle'?'Digit1':'Digit2');
 let worst=0,n=0;
 for(const id of [75,186]){
   for(const [weapon,improved] of [['rifle',false],['pistol',false],['rifle',true]]){
     let q=await load(id,100,2,weapon,improved);
     if(q.fps)tap('KeyV');tick(.52);
     press('Aim',true);q=tick(.79);
     const start=q.p.dir,stock=q.stock;
     for(const degrees of [0,30,60,95,120,151,174,179.9,181.8,189,207,243,270,297,327,360]){
       const angle=degrees*Math.PI/180,level=.112+.29*Math.sin(angle*3+.27);
       for(let i=0;i<15;i++){
         const delta=wrap(start+angle-q.yaw),dy=level-q.pitch;
         if(Math.abs(delta)+Math.abs(dy)<.0009)break;
         const scale=1-.49*q.ads;
         look(clamp(delta/(.00255*scale)),clamp(dy/(.00226*scale)));
         q=tick(dt)
       }
       q=tick(.08);
       assert(q.mode==='play'&&q.ride&&!q.fps&&q.weapon===weapon&&q.ads>.94&&root.visible);
       assert(Math.abs(wrap(start+angle-q.yaw))<.009&&Math.abs(q.pitch-level)<.009,'转到指定朝向');
       assert(Math.abs(wrap(q.p.dir-start))<.001,'转身不能移动缰绳');
       const barrel=root.children.find(c=>c.visible);
       assert.equal(barrel.name,weapon==='pistol'?'短火铳':improved?'步枪':'宫中鸟枪');
       const breech=barrel.localToWorld(new Vector3());
       const tip=barrel.localToWorld(new Vector3(0,0,weapon==='rifle'?1.366:.562));
       center.set(0,.1,.5).unproject(cam).sub(cam.position).setLength(82).add(cam.position);
       const error=ray.subVectors(tip,breech).angleTo(center.sub(breech))*180/Math.PI;
       worst=Math.max(worst,error);n++;
       assert(error<.025,JSON.stringify({id,weapon,degrees,error}));
     }
     press('Aim',false);tick(.31);
     assert.equal(state().stock,stock);assert.equal(state().shotCount,0);
     if(id===186&&improved){
       assert(stock>0);tap('Fire');q=tick(.35);assert.equal(q.ammo,0);
       tap('KeyR');q=tick(.68);assert(q.reload>0);
       press('KeyL',true);q=tick(.18);
       assert(q.escort.guarding&&!q.reload&&!q.ammo&&q.stock===stock);
       if(touch)assert(find('stSwitch').hidden);
       else{swap('pistol');q=tick(.16);assert.equal(q.weapon,'rifle')}
       press('KeyL',false);q=tick(.35);
       assert(!q.escort.guarding&&q.ride&&!q.ammo);
       swap('pistol');q=tick(.52);assert(q.ammo&&q.weapon==='pistol');
       swap('rifle');q=tick(.55);assert(!q.ammo&&q.weapon==='rifle');
       tap('KeyR');q=tick(3.24);
       assert(q.ride&&q.ammo&&q.stock===stock-1)
     }
     release()
   }
 }
 console.log('马背转身',touch?'触屏':'键鼠',n,'方向与火器组合，最大枪管偏角',worst.toFixed(4),'度，护住同伴打断装填不扣弹')
};
