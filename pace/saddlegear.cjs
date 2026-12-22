'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
// Use a separate scene and the exact Three build bundled with the game.
module.exports=T=>{
  const src=['streets','salvage','saddleline'].map(f=>fs.readFileSync(path.join(__dirname,'../campaign/'+f+'.js'),'utf8')).join('\n');
  const {street,arm,line}=vm.runInNewContext(src+'\n({street:makeStreets,arm:makeGardenSalvage,line:makeGardenPickupLine})');
  const scene=new T.Group(),rack=line(T,scene),loop=scene.children[0],eye=loop.children[0];
  const X=new T.Vector3(),Y=X.clone(),base=X.clone(),ring=X.clone(),palm=X.clone();
  let fence=false,low=Infinity,outside=0,behind=0,pulled=0,ignored=0,frames=0;
  const nav={line:()=>!fence,clear:()=>true,floor:()=>.04};
  const world=street(T,scene,nav);
  const actors={fieldArm(){
    const root=new T.Group();scene.add(root);
    const parts={root};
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
  assert(low>-.009,'gun clipping below the paving');assert.equal(frames,seen)
};
