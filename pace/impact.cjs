'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
// Put the hitch in an empty scene. Rotate both camera and barrel through
// the same sampled angles, then let the actual street prisms stop the ball.
module.exports=T=>{
 const load=s=>fs.readFileSync(path.join(__dirname,'../campaign/'+s+'.js'),'utf8');
 const {mk,m}=vm.runInNewContext(load('streets')+'\n'+load('musket')+'\n({mk:makeStreets,m:GardenMusket})');
 const v=(...a)=>new T.Vector3(...a),layer=new T.Group(),streets=()=>mk(T,layer,{});
 const map=streets(),world=map.reach;
 map.place({x:0,y:1.245,z:0,w:.18,d:.18,h:1.245,s:0,c:1});
 let hits=0,oldMiss=0;
 for(let i=0;i<32;i++)for(const side of [-1,0,1])for(const range of [1.84,2.16,3.35,6,13,24])for(const y of [.72,1.82,2.16]){
    const a=i*Math.PI/16,c=Math.cos(a),s=Math.sin(a);
    const p=(depth,y,lateral)=>v(s*depth+c*lateral,y,c*depth-s*lateral);
    const eye=p(range,2.64,0),tip=p(range-.92,2.31,-side*.18);
    const cam=side?p(range+3.7,3.92,side*.81):eye;
    const mark=p(0,y,0),dir=mark.clone().sub(cam).normalize();
    const far=cam.clone().addScaledVector(dir,82);
    if(world(tip,far)>=tip.distanceTo(far)-.045)oldMiss++;
    const sight=cam.clone().addScaledVector(dir,world(cam,far));
    const q=m.shotPath(cam,eye,tip,dir,null,world);
    assert(q.blocked);
    assert(Math.abs(Math.max(Math.abs(q.aim.x),Math.abs(q.aim.z))-.18)<1e-7);
    assert(q.aim.distanceTo(sight)<1e-7);
    const point=p(range-1.24,1.71,.05);
    const r=m.shotPath(cam,eye,tip,dir,point,world);
    assert(!r.blocked&&r.aim.distanceTo(point)<1e-8);
    hits++
 }
 assert(oldMiss>0);
 const cam=v(0,3,5),eye=v(0,1.7,3.2),tip=v(0,1.45,2.2),d=v(0,1.82,0).sub(cam).normalize();
 const plank=(z,h)=>({x:0,y:h*.5,z,w:.5,d:.05,h:h*.5,s:0,c:1});
 // The camera clears the plank. Either part of the fire path can hit it.
 for(const z of [2.82,1.52]){
    const lane=streets();
    lane.place(plank(z,1.9));lane.place(plank(0,2.49));
    for(const mark of [v(0,1.82,.08),null]){
       const q=m.shotPath(cam,eye,tip,d,mark,lane.reach);
       assert(q.blocked&&Math.abs(q.aim.z-z-.05)<1e-7);
       assert.equal(q.from,z>2.2?eye:tip)
    }
 }
 // A wall behind both player and muzzle cannot pull a shot backwards.
 const rear=streets();rear.place(plank(4,4));
 const free=m.shotPath(cam,eye,tip,d,null,rear.reach);
 assert(!free.blocked&&Math.abs(free.aim.distanceTo(cam)-82)<1e-7);
 console.log('木桩',hits,'条准线均落在木面，旧远点会偏出',oldMiss,'次。肩前、枪口和身后遮挡通过')
};
