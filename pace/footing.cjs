'use strict';
// Measure the actual shoe soles against the garden, in metres. Observe
// without changing the pose or the confrontation. No camera-space metrics.
const assert=require('node:assert/strict');
const fs=require('node:fs');
function trace({scene,cam,nav,story}){
 const path=require('node:path');
 const images=process.env.BOOT_IMAGES;
 if(images)fs.mkdirSync(images,{recursive:true});
 const actors=[],seen=new Set(),last=new Map(),clips=[],all=[],stationary=[];
 const v=cam.position.clone(),make=()=>v.clone(),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),swivel=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
 function scan(){
   scene.traverse(o=>{
     if(!o.userData?.tripo||seen.has(o))return;
     let mesh=null;
     o.traverse(c=>{if(c.isSkinnedMesh&&c.skeleton.bones.length>=17)mesh=c});
     if(!mesh)return;
     const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
     const tips=[];
     for(const index of [13,16]){
       const vertices=[];
       const factor=skinWeight.normalized?2**(skinWeight.array.BYTES_PER_ELEMENT*8)-1:1;
       for(let i=0;i<position.count;i++){
         if(position.getY(i)>.25)continue;
         for(let n=0;n<4;n++){
           if(skinIndex.array[i*4+n]===index&&skinWeight.array[i*4+n]/factor>.59){
             vertices.push(make().fromBufferAttribute(position,i));break
           }
         }
       }
       assert(vertices.length>10);
       const h=Math.min(...vertices.map(q=>q.y)),low=vertices.filter(q=>q.y<h+.02);
       const near=low.reduce((a,q)=>a.add(q),make().set(0,0,0)).multiplyScalar(1/low.length);
       near.y=h;
       near.applyMatrix4(mesh.skeleton.boneInverses[index]);
       tips.push([mesh.skeleton.bones[index],near])
     }
     actors.push({o,tips});seen.add(o)
   })
 }
 function sample(){
   if(!actors.length)scan();
   const s=story.status();
   if(!s||s.mode!=='play'||s.moment||s.transit){last.clear();return}
   const guards=story.encounter().soldiers;
   for(const {o,tips} of actors){
     const q=o.position;
     const e=guards.find(t=>t.visible&&t.hp&&dist(q,t)<.005);
     if(!e){last.delete(o);continue}
     const t=s.elapsed,prev=last.get(o);
     if(prev&&prev.t===t)continue;
     o.updateWorldMatrix(true,true);
     const shoes=tips.map(([b,tip])=>{
        const u=tip.clone().applyMatrix4(b.matrixWorld);
        return {x:u.x,z:u.z,y:u.y-nav.floor(u.x,u.z,q.y)}
     });
     if(images&&e.id===4&&t>=3.53&&t<4.75){
        const lens=cam.clone(),p=v.set(Math.cos(e.dir)*3.28,.91,-Math.sin(e.dir)*3.28);
        const name=path.join(images,String(Math.round(100*t))+'.png');
        if(!fs.existsSync(name)){
          lens.position.copy(q).add(p);lens.lookAt(p.copy(q).add(make().set(0,.92,0)));lens.aspect=1.1;
          lens.fov=36;lens.updateProjectionMatrix();
          require('./lens.cjs').capture(o,lens,name,o)
        }
     }
     const pair={id:e.id,dt:prev?t-prev.t:0,t,x:q.x,y:q.y,z:q.z,a:e.dir,shoes,state:e.activity};
     last.set(o,pair);
     if(!prev||pair.dt<=0||pair.dt>.1||prev.id!==e.id||dist(q,prev)>.62)continue;
     const d=dist(prev,pair),turn=swivel(pair.a,prev.a);
     pair.speed=d/pair.dt;
     if(d>.008&&pair.speed>.5){
       const a=(q.x-prev.x)*Math.cos(e.dir)-(q.z-prev.z)*Math.sin(e.dir);
       const values=shoes.map((u,k)=>[dist(u,prev.shoes[k]),Math.max(u.y,prev.shoes[k].y)]);
       all.push({id:e.id,t,s:pair.speed,d,side:Math.abs(a)/d,w:turn/pair.dt,state:e.activity,feet:values});
     }
     if(d<.00001&&turn>.0004&&!e.reload&&!e.wounded&&!e.aiming&&!e.shot&&!e.post){
       const shifts=shoes.map((u,k)=>dist(u,prev.shoes[k]));
       const floors=shoes.map((u,k)=>Math.max(u.y,prev.shoes[k].y));
       stationary.push({w:turn/pair.dt,t,ground:Math.min(...floors),
          x:Math.min(...shifts)/turn,slip:Math.min(...shifts),turn,id:e.id,state:e.activity})
     }
     if(process.env.DUMP_BOOTS&&(d>.001||turn>.08))clips.push(pair)
   }
 }
 function done(){
   if(process.env.DUMP_BOOTS)fs.writeFileSync(process.env.DUMP_BOOTS,JSON.stringify({clips,all}));
   const quant=(a,p=.5)=>+(a.sort((x,y)=>x-y)[Math.floor((a.length-1)*p)]||0).toFixed(4);
   assert(all.length>200,'没有采到足够的实战脚步');
   let turns=0;
   for(const [n,group] of [['直行',all.filter(q=>q.w<1&&q.s>1.2)],['转向',all.filter(q=>q.w>=1)]]){
     // The lower boot can change at heel strike. Measure both the lower
     // boot and the more stable one between consecutive 40 ms frames.
     const lower=group.map(q=>q.feet[0][1]<=q.feet[1][1]?q.feet[0]:q.feet[1]);
     const q95=quant(lower.map(f=>f[0]),.95);
     const stable=quant(group.map(q=>Math.min(q.feet[0][0],q.feet[1][0])),.95);
     const air=quant(lower.map(f=>f[1]),1);
     console.log('落脚',n,group.length,'帧，近地脚 P95',Math.round(q95*1000),'毫米，稳定脚',Math.round(stable*1000),'毫米');
     if(n==='转向')turns+=group.length;
     assert(air<.072,n+' 双脚悬空');
     if(n==='直行')assert(q95<.014&&stable<.012,n+' 落脚打滑');
     if(n==='转向'&&group.length>=25)assert(q95<.065&&stable<.054,n+' 脚尖跳转')
   }
   for(const [name,group] of [['慢',stationary.filter(f=>f.w<=.7)],['急',stationary.filter(f=>f.w>.7)]]){
     const sum=k=>group.reduce((s,f)=>s+f[k],0);
     const mm=x=>Math.round(x*1000);
     console.log('原地'+name+'转',group.length,'帧，双滑/弧度',mm(sum('slip')/(sum('turn')||1)),
       '毫米，逐帧双滑 P95',mm(quant(group.map(f=>f.slip),.95)),'毫米，近地鞋底 P95',mm(quant(group.map(f=>f.ground),.95)),'毫米');
   }
   assert(turns>10,'未测到转身');
   return all
 }
 return {sample,done}
}
module.exports=trace;
