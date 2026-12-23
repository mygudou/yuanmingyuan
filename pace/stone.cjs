// Compare the visible garden with the bundled general path, at the point
// each mesh is baked. No game, vertex, camera or material data is replaced.
'use strict';
const assert=require('node:assert/strict');
module.exports=function install(api){
 const counts={meshes:0,points:0,instances:0,fallback:0,ms:0,reference:0};
 const stamp=()=>performance.now();
 api.verifyStone=(T,select)=>{
   const original=T.BufferGeometry.prototype.computeVertexNormals;
   T.BufferGeometry.prototype.computeVertexNormals=function(){
     const pos=this.getAttribute('position'),prev=this.getAttribute('normal');
     const t=stamp();select(true);original.call(this);const end=stamp();
     const actual=this.getAttribute('normal');
     if(!pos||!actual)return;
     const copy=new T.BufferGeometry();
     copy.setAttribute('position',pos);
     if(this.index)copy.setIndex(this.index);
     if(prev)copy.setAttribute('normal',prev.clone());
     select(false);
     const t0=stamp();original.call(copy);const t1=stamp();
     select(true);
     const old=copy.getAttribute('normal');
     counts.meshes++;counts.points+=pos.count;counts.ms+=end-t;counts.reference+=t1-t0;
     const [a,b]=[actual.array,old.array];
     assert.equal(a.length,b.length);
     const identical=Buffer.compare(Buffer.from(a.buffer,a.byteOffset,a.byteLength),Buffer.from(b.buffer,b.byteOffset,b.byteLength));
     if(identical){
       let j=0;
       while(j<a.length&&Object.is(a[j],b[j]))j++;
       throw Error('法线差异 '+[counts.meshes,pos.count,j,a[j],b[j]].join(' '))
     }
   };
   for(const n of [0,1,2,17,511,32768]){
     const m=new T.InstancedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial(),n);
     const raw=m.instanceMatrix.array;
     assert.equal(raw.length,n*16);
     for(let i=0;i<raw.length;i++)assert.equal(raw[i],+(i%16%5===0));
     counts.instances+=n;m.geometry.dispose();m.material.dispose();m.dispose()
   }
   for(const index of [null,[0,1,2],[0,1,2,1,1,0,1,2,0]]){
     for(const attribute of [
       new T.Float32BufferAttribute([-1.55,0,3,0,1,2,-1,2,.46],3),
       new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Float32Array([10,-1.55,0,3,35,0,1,2,50,-1,2,.46]),4),3,1),
       new T.Int16BufferAttribute([-4,8,7,3,2,-9,1,2,4],3,true)
     ]){
       const m=new T.BufferGeometry().setAttribute('position',attribute);
       if(index)m.setIndex(index);
       m.computeVertexNormals();m.computeVertexNormals();m.dispose()
     }
   }
 };
 api.referenceStone=()=>counts.fallback++;
 return ()=>{
   console.log('几何比对',counts.meshes,'组',counts.points,'顶点',counts.instances,'个实例初始矩阵，通用例',counts.fallback,'全部逐位一致');
   console.log('实景法线耗时（毫秒）',Math.round(counts.ms),'通用算法',Math.round(counts.reference));
   assert(counts.fallback>=12 && counts.points>1000000 && counts.meshes>500)
 }
};
