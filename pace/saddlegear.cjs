'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
// Use a separate scene and the exact Three build bundled with the game.
module.exports=T=>{
  const src=['streets','salvage','saddleline'].map(f=>fs.readFileSync(path.join(__dirname,'../campaign/'+f+'.js'),'utf8')).join('\n');
  const {street,arm,line}=vm.runInNewContext(src+'\n({street:makeStreets,arm:makeGardenSalvage,line:makeGardenPickupLine})');
  const scene=new T.Group(),rack=line(T,scene),loop=scene.children[0],eye=loop.children[0];
  const X=new T.Vector3(),Y=X.clone(),base=X.clone(),ring=X.clone(),palm=X.clone();
  // Both hands use one line. Throw from the shoulder to the hip,
  // miss when a rider changes plans, and never duplicate the release.
  let ties=0,snaps=0,pins=0;
  const wrong=()=>assert.fail('a pin cannot become a gun');
  for(const a of Array.from({length:12},(_,i)=>(i-6)*Math.PI/6))for(const range of [1.7,3.3,5.35])
  for(const bearing of [-2.27,-1.47,-.48,.01,.48,1.47,2.27])
  for(const d of [.064,.04,.0166667]){
    const p={x:102,z:-91,dir:a},b=a+bearing;
    const pin={x:p.x+Math.sin(b)*range,y:1.284,z:p.z-Math.cos(b)*range,
      hp:1,s:-Math.sin(b),c:Math.cos(b)};
    const side=Math.sign(bearing);
    const fist=X.set(p.x+.5*side*Math.cos(a)+.31*Math.sin(a),1.7,p.z+.5*side*Math.sin(a)-.31*Math.cos(a));
    const lip=Y.set(pin.x+.05*pin.s,pin.y,pin.z+.05*pin.c);
    for(const outcome of ['take','cancel','vanish']){
      pin.hp=1;
      assert(rack.catchPin(pin,p));assert(!rack.catchPin(pin,p));
      assert.equal(rack.side,side);
      assert(!rack.item&&loop.visible);
      let met=0,called=0,tested=0;
      for(let i=0;i<68&&rack.active;i++){
         const t=rack.age;
         if(t>.4&&outcome==='vanish')pin.hp=0;
         rack.tick(d,t<.4||outcome!=='cancel',()=>met++,wrong,which=>{
           assert.equal(which,pin);assert.equal(met,1);assert.equal(outcome,'take');
           assert(rack.age>=.563&&rack.age<.563+d);
           pin.hp=0;called++
         });
         if(!rack.active)break;
         rack.draw(p,1.45,null,fist);
         const u=rack.age;
         assert(eye.position.y>.93);
         assert.equal(rack.status().pin,true);
         assert.equal(rack.status().pulled,called>0);
         if(u>=.307&&u<.563){
            assert(eye.position.distanceTo(lip)<.00001);
            tested++
         }
      }
      assert(tested>0&&met===1&&!loop.visible&&!rack.active);
      assert.equal(called,outcome==='take'?1:0);
      assert.equal(pin.hp,outcome==='cancel'?1:0);
      if(!pin.hp)assert(!rack.catchPin(pin,p));
      ties++;snaps+=met;pins+=called
    }
  }
  assert.equal(ties,2268);assert.equal(snaps,ties);assert.equal(pins,756);
  console.log('套红结',ties,'次，挂住',snaps,'次，拉落',pins,'次');
  let fence=false,low=Infinity,outside=0,behind=0,pulled=0,ignored=0,frames=0;
  const nav={line:()=>!fence,clear:()=>true,floor:()=>.04};
  const world=street(T,scene,nav);
  const actors={fieldArm(){
    const root=new T.Group();scene.add(root);
    root.userData.groundGun=true;const parts={root};
    for(const tag of ['barrel','pouch','gleam']){parts[tag]=new T.Group();root.add(parts[tag])}
    parts.gleam.material={opacity:0};
    return parts
  }};
  const drops=arm(T,actors,nav,world),gun=new T.Group(),rider=new T.Group();
  gun.position.y=1.34;scene.add(gun,rider);
  let seen=0;
  const before=()=>{seen++};
  rider.userData.storyHold=before;
  const elbow=new T.Vector3(),armRig={shoulder:new T.Vector3(),wrist:palm};
  for(let i=0;i<16;i++)for(const side of [-1,1])for(const riding of [false,true])for(const dt of [.04,1/60]){
    const a=i*Math.PI/8,c=Math.cos(a),s=Math.sin(a);
    const e={unit:{barrel:gun},dir:a,handed:side,number:i+1,x:6.31,z:3.5,y:.04};
    drops.reset();drops.spill(e,0,e);drops.tick(.81,e,true);
    const d=drops.nearest(e,2,true),body=d.prop.root;
    assert(d?.landed&&d.id===e.number);assert.equal(drops.report().length,1);
    base.copy(body.position);
    drops.tick(1,{x:157,z:-14},true);
    assert(!body.visible);assert.equal(drops.sites(false,[]).length,1);
    assert.equal(drops.sites(false,[])[0].lantern,'落枪');
    drops.tick(1.2,e,true);
    assert(body.visible);assert(body.position.distanceTo(base)<1e-9);
    const p={x:d.x-c*side*2.65,z:d.z-s*side*2.65,y:.04,dir:a};
    assert(drops.within(p,d,3.16));
    assert.equal(drops.nearest({...p,y:p.y-1},3.16,true),null);
    assert.equal(drops.nearest(p,2.44,true),null);outside++;
    world.place({x:(p.x+d.x)/2,z:(p.z+d.z)/2,y:.75,s,c,w:.37,d:.42,h:.72});
    assert.equal(drops.nearest(p,3.16,true),null);behind++;
    world.clear();
    fence=true;assert(!drops.within(p,d,3.16));fence=false;
    let caught=0,stock=0;
    const snap=()=>caught++,take=item=>{assert.equal(item,d);assert(drops.remove(item));stock++};
    assert(rack.cast(d,p));assert(!rack.cast(d,p));
    for(let n=0;n<.55;n+=dt){
       rack.tick(dt,true,snap,take);rack.draw(p,1.45,null);
       if(riding){p.x+=dt*.75*s;p.z-=dt*.75*c}
    }
    fence=true;rack.tick(dt,drops.within(p,d,5.6),snap,take);fence=false;
    assert(!rack.active&&!loop.visible&&d.prop.root.visible&&caught===1&&!stock);
    assert(body.position.distanceTo(base)<1e-7&&body.quaternion.angleTo(d.dest)<1e-6);
    assert.equal(drops.report().length,1);
    assert(rack.cast(d,p));
    for(let t=0;t<1;t+=dt){
       rack.tick(dt,drops.within(p,d,5.6),snap,take);
       if(!rack.active)continue;
       rider.position.set(p.x,.47,p.z);rider.rotation.y=Math.PI-a;
       const restore=rack.bend(rider,false);
       armRig.shoulder.set(-.19*side,1.39,0);palm.set(-.33*side,1.12,.25);
       rider.userData.storyHold(-side,armRig,elbow);
       assert(palm.distanceTo(armRig.shoulder)<=.541);
       restore();assert.equal(rider.userData.storyHold,before);
       rack.draw(p,1.45,rider);
       if(riding){p.x+=dt*1.28*s;p.z-=dt*1.28*c}
       assert(loop.visible&&eye.visible);
       if(rack.status().hooked){
          ring.set(.074,.134,.013).applyQuaternion(body.quaternion).add(body.position);
          assert(eye.position.distanceTo(ring)<.003,'brass contact')
       }
       X.set(0,0,-.676).applyQuaternion(body.quaternion).add(body.position);
       Y.set(0,0,.676).applyQuaternion(body.quaternion).add(body.position);
       low=Math.min(low,X.y-p.y,Y.y-p.y);
       frames++;
       assert(!stock)
    }
    assert(!loop.visible&&!rack.active&&!d.prop.root.visible);
    assert.equal(stock,1);assert.equal(caught,2);
    assert(!drops.nearest(p,3.16,true));assert(!drops.remove(d));ignored++;
    pulled++
  }
  // More than one skirmish, including a trip far out in the garden.
  const spill=(i,x,p,keep)=>{
    const e={unit:{barrel:gun},dir:.42,handed:1,number:i*2,x,z:5,y:.04};
    drops.spill(e,i,p,keep);drops.tick(i+1,p,true)
  };
  const away={x:1395,z:711};
  spill(0,0,away);
  const keep=drops.sites(true,[])[0].drop;
  for(let i=1;i<28;i++)spill(i,i*7,away,keep);
  assert(drops.has(keep));assert.equal(drops.sites(true,[]).length,12);
  drops.tick(87,{x:0,z:5},true);
  const retrieved=drops.nearest({x:0,y:.04,z:5},3.16,true);
  assert.equal(retrieved.number,keep);assert(retrieved.prop.root.visible);
  assert.equal(retrieved.prop.root.position.distanceTo(X.set(retrieved.x,retrieved.y+.061,retrieved.z))<1e-7,true);
  drops.reset();assert.equal(drops.sites(false,[]).length,0);
  console.log('挑枪',pulled,'次，检查',frames,'帧，枪身端点最低',Math.round(low*1000),'毫米，过远',outside,'次，木障',behind,'次，墙隔中断和重复收取',ignored,'次');
  // Handed over, knocked loose and left behind must remain different.
  // The shutter can miss the centre by half a metre but clip the stock.
  let paths=0,hands=0,catches=0,stages=0;
  for(let i=0;i<16;i++)for(const side of [-1,1]){
    const a=i*Math.PI/8,c=Math.cos(a),s=Math.sin(a),p={x:s*6,z:c*6,y:.04};
    const at=(d,b=0)=>({x:s*d+c*b,z:c*d-s*b});
    const along=q=>s*q.x+c*q.z;
    gun.position.set(0,1.34,0);gun.rotation.y=a;
    for(const mode of ['level','post','board','guard','step','fallen']){
      world.clear();drops.reset();
      const e={unit:{barrel:gun},dir:a,handed:side,number:i+1,x:0,z:0,y:.04};
      const crew=[e];gun.visible=true;
      if(mode==='board'||mode==='post')world.place({...at(2.4,mode==='post'?.57:0),s,c,w:.089,d:.139,h:1,y:.04});
      if(mode==='guard')crew.push({...at(2.4,.24),hp:55});
      if(mode==='step')nav.floor=(x,z)=>s*x+c*z>2.4?.7:.04;
      const given=drops.spill(e,0,p,null,12,mode==='fallen'?null:crew);
      assert.equal(gun.visible,false);assert.equal(drops.report().length,1);
      assert.equal(drops.report()[0].landed,false);assert.equal(drops.nearest(p,14,true),null);
      const to=drops.report()[0];
      if(mode==='fallen'){assert(!given);assert(Math.hypot(to.x,to.z)<.92)}
      else{
        assert(given,'没有交枪 '+mode);
        assert(Math.abs(c*to.x-s*to.z)<.001);
        if(mode==='level'){assert(along(to)>2.54);hands++}
        else{assert(along(to)<2.2,'拦不住 '+mode+' '+along(to));catches++}
      }
      const mover={...p};let old=.676,visible=null;
      for(let n=0;n<=72;n++){
         const t=n/48;
         if(n===9)Object.assign(mover,at(5,2.1));
         drops.tick(t,mover,false);
         if(!given)continue;
         const target=scene.children.find(o=>o.visible&&o.userData.groundGun);
         assert(target);
         if(!visible)visible=target;
         const here=along(target.position);
         assert(target===visible&&here>=old-.0001&&here-old<.126,'枪身滑动');
         old=here;
         assert(target.position.y>=.1009);
         assert(here<=along(to)+.0001);
         assert.equal(drops.within(p,drops.droppedBy(i+1),14),mode!=='board'&&drops.report()[0].landed,mode+' '+i+' '+n);
         stages++
      }
      const d=drops.droppedBy(e.number);
      assert(d.landed&&drops.report().length===1);
      assert(Math.hypot(d.prop.root.position.x-to.x,d.prop.root.position.z-to.z)<.0001);
      if(given)assert(d.prop.root.quaternion.angleTo(d.dest)<1e-5);
      const snapshot=drops.snapshot();drops.place(snapshot,p,2);
      const restored=drops.snapshot();
      assert.equal(restored.length,1);
      for(let s=0;s<5;s++)assert(Math.abs(restored[0][s]-snapshot[0][s])<1e-12);
      assert(drops.remove(drops.droppedBy(e.number)));assert(!drops.remove(d));assert.equal(drops.report().length,0);
      nav.floor=()=>.04;paths++
    }
  }
  console.log('交枪',hands,'有木障、枪身擦柱、同伴或台阶止步',catches,'种，含击落',paths,'条，检查',stages,'帧');
  const to={x:669,y:.04,z:1189.588};
  let ok=0,framesInGap=0,lowest=1;
  const axis=new T.Vector3(),test=new T.Vector3();
  // Actual first-court box and adjacent high screen. Deliver stock
  // first without passing through the low wood, even during rotation.
  const poses=[null];
  for(const yaw of [-.85,-1.01,-1.26])for(const tilt of [.17,.38,.66,.98])poses.push([tilt,yaw]);
  for(const pose of poses){
   drops.reset();world.clear();
   const man={number:2,x:672.6091148112387,z:1185,y:.04,dir:-.6665605,handed:-1,unit:{barrel:gun}};
   gun.visible=true;
   if(pose)gun.rotation.set(...pose,.08,'YXZ');
   else gun.quaternion.fromArray([.285684885,-.424845816,.098563781,.853331916]).normalize();
   const delta=new T.Vector3(0,0,.676).applyQuaternion(gun.quaternion);
   gun.position.set(672.03147,1.04312,1185.31895).sub(delta);
   // The post is offset from his assigned home, not from where
   // his boots ended up after turning to the player.
   const post=672.5+.98;
   for(const [x,w,d,h]of [[post,.58,.41,1.59],[post-.93,.34,.38,.73]]){
      world.place({x,z:1185.98,w,d,h:h/2,s:0,c:1,y:h/2+.04})
   }
   const given=drops.spill(man,0,to,null,12,[man]);
   assert(given,'矮箱 '+JSON.stringify(pose));
   const v=drops.droppedBy(2);
   assert(Math.hypot(v.x-to.x,v.z-to.z)<3.95);
   assert(Math.cos(given.angle-man.dir)<-.64,'枪托朝向玩家');
   let touch=null;
   for(let n=0;n<115;n++){
      drops.tick(n/112,to,false);
      const o=v.prop.root;
      assert(o.visible);
      axis.set(0,0,1).applyQuaternion(o.quaternion);
      for(let k=-7;k<=7;k++){
        test.copy(o.position).addScaledVector(axis,k*.1);
        lowest=Math.min(lowest,test.y-.04);
        assert(world.free(test.x,test.z,.075),'枪托碰到木障');
        assert(test.y>.0399,'枪身穿地')
      }
      if(!touch&&v.landed)touch=n;
      framesInGap++
   }
   assert(touch&&drops.within(to,v,4));
   ok++
  }
  console.log('矮箱旁',ok,'种持枪姿势，转动',framesInGap,'帧，端点最低',Math.round(lowest*1000),'毫米');
  assert(low>-.009,'gun clipping below the paving');assert.equal(frames,seen);
  require('./besidebox.cjs')(T,world,drops,gun,nav)
};
