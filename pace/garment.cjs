'use strict';
// Use a completely separate reference. Freeze each real skinned vertex
// into a static mesh and cast Three's ordinary ray through it. Both
// sides of a crouched knee and the gap below it must agree.
const assert=require('node:assert/strict');
const {T,makeStoryActors,raw,file}=require('./soldierModel.cjs');
const gun=new Function(file('campaign/musket.js')+';return GardenMusket')();
const actors=makeStoryActors(T,new T.Group(),raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));
const v=()=>new T.Vector3(),x=669,y=.871,z=1185;
let tests=0,found=0,passed=0,previous=0,near=0,far=0,boot=0,cap=0;
const cast=new T.Raycaster(),at=v(),dir=v(),actual=v(),cam=new T.PerspectiveCamera(48,1.6,.05,120);
const old=[];
function freeze(mesh){
 const geometry=new T.BufferGeometry(),count=mesh.geometry.attributes.position.count;
 const coords=new T.BufferAttribute(new Float64Array(3*count),3);
 const weights=mesh.geometry.attributes.skinWeight;
 for(let i=0;i<count;i++){
    mesh.getVertexPosition(i,at).applyMatrix4(mesh.matrixWorld);
    coords.setXYZ(i,at.x,at.y,at.z);
    const w=weights.array,j=i*4;
    assert.equal(w[j]+w[j+1]+w[j+2]+w[j+3],255)
 }
 geometry.setAttribute('position',coords);geometry.setIndex(mesh.geometry.index);
 return new T.Mesh(geometry,new T.MeshBasicMaterial())
}
for(const index of [0,1]){
 const u=actors.soldier(index);assert(u.uniformAt);
 let mesh;
 u.root.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton.bones.length===17)mesh=o});
 const eye=cam.position;
 for(const distance of [6,39])for(const pose of ['low','walking','right','left','reload']){
    const side=pose==='left'?-1:1,angle=pose==='walking'?2.86:side*1.47;
    const cover=pose==='low'?1:0,move=pose==='walking'?.91:0;
    const reload=pose==='reload'?.46:0;
    const e={idx:index,dir:angle,cover,move,hp:100,x,y,z,pattern:1.75*index,alarm:true,
       stun:0,bash:0,fire:0,reload:reload?4:0};
    u.root.position.set(x,y,z);u.root.rotation.y=angle;
    u.drill(e,reload,.04,null);
    u.pose({who:e,cover,move,time:20.28,pitch:-.38,reload});
    u.root.updateMatrixWorld(true);
    eye.set(x,y+1.61,z+distance);cam.lookAt(x,y+1.28,z);cam.updateMatrixWorld(true);
    mesh.onBeforeRender(null,null,cam);
    if(mesh.geometry.index.count<35000)far++;else near++;
    const body=freeze(mesh),height=u.chest(reload,cover,0,e.knee);
    const lines=[];
    for(const row of [.113,.43,.88,1.42,1.48])for(const col of [-.64,-.38,-.235,.026,.21,.29,.45])lines.push([col,row]);
    for(const [dx,dy] of lines){
       dir.set(x+dx,y+dy,z).sub(eye).normalize();cast.set(eye,dir);
       const ref=cast.intersectObject(body,false)[0];
       actual.set(6,7,8);
       const hit=u.uniformAt(eye,dir,actual);
       const tag=[index,distance,pose,dx,dy].join('/');
       assert.equal(hit,!!ref,tag);
       if(hit){
         found++;assert(actual.distanceTo(ref.point)<.000004,tag+' '+actual.distanceTo(ref.point));
         const along=-distance*dir.z/(dir.z*dir.z+dir.x*dir.x);
         at.copy(eye).addScaledVector(dir,along);
         const off=Math.abs(dx)/Math.sqrt(1+(dx/distance)**2);
         const away=at.y-y-height;
         const assist=gun.assists(Math.hypot(distance,1.61-height),Math.atan2(Math.hypot(off,away),along),{difficulty:1,assist:true});
         if(!gun.body(off,away,at.y-y,along,assist,false,1)){
            if(dy<.57)boot++;if(dy>=1.42)cap++;
            previous++;
            if(old.length<8)old.push(tag)
         }
       }else{
         passed++;assert.deepEqual(actual.toArray(),[6,7,8])
       }
       tests++
    }
    mesh.visible=false;assert(!u.uniformAt(eye,dir,actual));mesh.visible=true;
    body.geometry.dispose();body.material.dispose()
 }
}
console.log('逐面命中抽样',tests,'实中',found,'穿过空隙',passed,'原先落在轮廓外',previous,'低处',boot,'帽檐附近',cap,'近远模型',near,far,old.slice(0,2));
assert(found>0&&passed>0&&previous>0&&boot>0&&cap>0&&near>0&&far>0)
