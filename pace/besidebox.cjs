'use strict';
// The left guard lowers his long barrel toward the chest. Keep it
// beside his coat, and sweep both ends all the way to the paving.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
module.exports=(T,world,drops,gun,nav)=>{
 const {sin,cos,PI,hypot,atan2,min,max}=Math;
 const src=['patrol','mercy'].map(k=>fs.readFileSync(__dirname+'/../campaign/'+k+'.js','utf8')).join('\n');
 const word=vm.runInNewContext(src+'\n;GardenMercy');
 const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 let swept=0,safe=0,kept=0,normal=0,far=0,base=1;
 const axis=v(),tip=v();
 // Vary posture and distance separately from the orientation checks.
 let samples=0;
 for(let a=0;a<16;a++)for(const dt of [1/60,.04,.064])for(const type of ['left','right','open','jam'])
   check(a,dt,type);
 for(const knee of [0,.28,.465,.51,.62144,.7,.85,1])
   for(const near of [4.47,4.6,4.665,4.72,4.77,4.81,4.86,4.91,4.96])
     for(const edge of [3.56,3.6,3.625,3.632])for(const load of [.17,.36,.69]){
       check(0,.04,'left',{knee,near,edge,load});samples++
     }
 function check(a,dt,type,variant){
    const {knee=0,near=4.71,edge=3.58,load=0}=variant||{};
    const yaw=PI*a/8,s=sin(yaw),c=cos(yaw),patch=type==='right'?1:-1;
    const at=(x,z,y=.045)=>v(55+c*x+s*z,y,17-s*x+c*z);
    const mid=patch*edge;
    const p=at(0,near,.07),home=at(mid,0),dir=atan2(p.x-home.x,p.z-home.z);
    const e={x:home.x,z:home.z,y:.045,number:1,hp:1,reload:5.4,dist:5.91,alarm:true,clear:true,fire:0,
       dir,knee,handed:-patch,unit:{barrel:gun},cover:0};
    const team=[e];world.clear();drops.reset();gun.visible=true;
    const wood=(x,z,w,d,h)=>world.place({...at(x,z,h/2+.045),s,c,w,d,h:h/2});
    if(type!=='open'){
       wood(4.48*patch,.98,.58,.41,1.59);wood(3.55*patch,.98,.34,.38,.73)
    }
    if(type==='jam'){
       wood(-2.9,.14,.16,.76,1.42);wood(-3.62,-.61,.54,.18,1.6)
    }
    for(let i=0;i*dt<.56;i++)assert(word.tick(e,p,team,nav,world,dt,i*dt,true,null,null,0));
    assert(word.ready(e)&&word.lifted(e)===1);
    if(type==='open'||type==='right'){assert(!e.tucked);normal++}
    const signal=word.gesture(e,.56);
    gun.position.set(-.086,1.42,.061);
    gun.rotation.set(-.61,-.156,.074,'YXZ');
    if(variant){
       gun.position.set(-.102+.054*load,1.46-.342*knee-.039*load,.049-.057*knee+.035*load);
       gun.rotation.set(-.36*load-.25*knee,-.156,-.046-.56*load,'YXZ')
    }
    signal(gun);
    // The stock is transformed from the man's chest into the world.
    gun.position.applyAxisAngle(v(0,1,0),dir).add(home);
    gun.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(v(0,1,0),dir));
    if(type==='left'){
       const eye=p.clone();eye.y+=1.52;
       for(const k of [.915,1.17,1.34]){
         const mark=gun.localToWorld(v(0,0,k));
         assert(world.reach(eye,mark)>=eye.distanceTo(mark)-.001,'瞄着的铁管被木箱吞掉');
       }
    }
    const origin=gun.localToWorld(v(0,0,.676));
    const given=drops.spill(e,0,p,null,12,team);
    const item=drops.droppedBy(1);
    if(type==='jam'){
       assert(!given);assert(hypot(item.x-e.x,item.z-e.z)<.92);kept++;return
    }
    if(type!=='left')return;
    assert(e.tucked&&given,'high barrier to the left');
    far=max(far,hypot(item.x-p.x,item.z-p.z));
    for(let i=0;i<=126;i+=variant?6:1){
      drops.tick(i/120,p,false);
      const o=item.prop.root;
      if(!i)assert(origin.distanceTo(o.position)<1e-6,'gun teleported at release');
      axis.set(0,0,1).applyQuaternion(o.quaternion);
      for(let j=-8;j<=8;j++){
        tip.copy(o.position).addScaledVector(axis,j*.095);
        base=min(base,tip.y-.045);
        assert(world.free(tip.x,tip.z,.078),'stock in wood');
        assert(tip.y>.044);
        swept++
      }
    }
    assert(item.landed&&drops.within(p,item,4.07));
    safe++
 }
 assert(far<4.07);
 console.log('蹲姿与距离',samples,'次，收低枪管',safe,'次，木障旁的握持和落点',swept,'处，最低',Math.round(base*1000),'毫米，最远',far.toFixed(2),'米。原姿势',normal,'次，空隙不足留原地',kept,'次')
}
