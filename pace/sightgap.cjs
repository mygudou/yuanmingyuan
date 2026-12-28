'use strict';
const assert=require('node:assert/strict');
// Measure actual occlusion by the held gun, both hands and sleeves.
// Use the spacing of the standing sight line and the kneeling man's head
// and chest as seen from the two approaches to the east colonnade.
module.exports=function sightGap({gun,renderer,scene,cam,body,ray,slim,props}){
 const f=slim?.11831:.33723,x=slim?.02237:.06250;
 const mount=body.parent;
 const point=()=>body.localToWorld(cam.position.clone().set(0,.014,-1.154)).project(cam);
 const pose=(on,dt,frontSight)=>{
    gun.render(renderer,{...props,aim:1,elapsedShot:5,peekIron:on,dt,frontSight});
    scene.updateMatrixWorld(true);cam.updateMatrixWorld(true)
 };
 const parts=[];
 scene.traverseVisible(o=>{if(o.isMesh&&o.material.visible!==false&&o.material.opacity>.1)parts.push(o)});
 function clear(a,b){
    ray.setFromCamera({x:a/cam.aspect,y:.1-b},cam);
    return !ray.intersectObjects(parts,false).some(p=>p.distance>cam.near&&p.distance<cam.far)
 }
 function view(){
    let face=0,chest=0,iron=0;
    for(let i=-2;i<=2;i++){
       for(let j=0;j<5;j++){
          face+=+clear(.032*i*f-x,(.584+.055*j)*f);
          chest+=+clear(.064*i*f-x,(.84+.064*j)*f);
          const y=.041+.092*j;
          iron+=+clear((.188-.234*y+.006*i)*f-x,y*f)
       }
    }
    return {face,chest,iron}
 }
 pose(false,.1);
 const rest=mount.position.clone(),before=view();
 let count=0,worst=0,after;
 for(const dt of [1/60,.064]){
    for(const shift of [{x:0,y:0},{x:.13,y:-.07}]){
       pose(false,dt,shift);const bead=point();
       for(let t=0;t<.78;t+=dt){
          pose(true,dt,shift);count++;
          if(t+dt<.105)assert(mount.position.distanceTo(rest)<.001,'扫过枪尖时手不动');
          worst=Math.max(worst,bead.distanceTo(point()))
       }
       assert(mount.position.distanceTo(rest)>.08);
       if(!shift.x){
          assert(clear(0,0));
          after=view()
       }
       for(let t=0;t<.41;t+=dt)pose(false,dt,shift);
       assert(mount.position.distanceTo(rest)<.001)
    }
 }
 pose(false,.016);
 console.log('让出枪管',slim?'竖屏':'横屏',before,after,count,'准星偏移',worst);
 assert(worst<.00001);
 assert(after.face>=21&&after.chest>=16&&after.iron>=17);
 assert(after.face>before.face&&after.chest>before.chest&&after.iron>before.iron)
};
