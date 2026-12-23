'use strict';
// Compare fire against the actual near-detail veranda, independent
// of the navigation volume of the building behind it.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
module.exports=({palace,cam,Vector3,Raycaster})=>{
 const porch=vm.runInNewContext(fs.readFileSync(require.resolve('../campaign/fork.js'),'utf8')+'\neastVeranda()');
 const view=cam.clone();
 view.position.set(769.75,2.74,1179.18);
 palace.update(view);
 const room=palace.active.find(e=>e.row[5]==='值房'&&Math.abs(e.row[0]-781.71)<.1);
 assert(room&&room.level===2);
 const wood=room.visual;
 wood.updateWorldMatrix(true,true);
 const columns=[];
 wood.traverse(o=>{if(o.isInstancedMesh&&o.name==='柱础与柱身')columns.push(o)});
 assert(columns.length);
 const p=new Vector3(),target=p.clone(),dir=p.clone(),caster=new Raycaster();
 let fired=0,intercepted=0,widest=0;
 const centre=1179.57;
 for(let bay=-1;bay<=10;bay++){
   const x=bay<0?769.32:bay===10?794.10:770.4144+(bay+(bay>4?.13:0))*22.5912/9.13;
   const old={x,z:centre-.18},free={x,z:centre+1.06};
   assert(!porch.step(old,x,centre-.14));
   assert(porch.step(old,x,centre-.21));
   assert(!porch.path(free,x,centre-.71));
   assert(porch.path(free,x+.56,centre+.59));
   for(const height of [1.14,1.71,2.23,2.74,3.48])for(const angle of [-1.13,-.36,0,.82,1.19]){
     const c=Math.cos(angle),s=Math.sin(angle);
     for(const side of [-.51,-.19,-.155,-.14,-.083,0,.038,.151,.177,.21,.63]){
       const delta=1.28;
       const v=dir.set(s,height>2?-.21:.16,-c).normalize();
       target.set(x+c*side,height,centre+s*side);
       p.copy(target).addScaledVector(v,-delta/2);target.addScaledVector(v,delta/2);
       caster.set(p,v);caster.far=delta;
       const face=caster.intersectObjects(columns,false)[0];
       const distance=porch.reach(p,target,delta,delta);
       const deviation=Math.abs((face?.distance??delta)-distance);
       widest=Math.max(widest,deviation);
       assert(deviation<.0001,'柱缘与网格偏差 '+JSON.stringify([bay,height,angle,side,distance,face?.distance,x]));
       if(face){intercepted++;assert(porch.wood(face.point))}
       fired++
     }
   }
 }
 palace.update(cam);
 assert(intercepted>1100&&intercepted<2500);
 console.log('值房前檐十二根廊柱',fired,'条准线',intercepted,'次挡住，最大误差',(widest*1000).toFixed(4),'毫米')
};
