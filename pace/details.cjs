'use strict';
// The near mesh is still built from source. Its footprint is needed for
// movement, visibility and pine positions long before its roof fills the view.
const assert=require('node:assert/strict');
const fs=require('node:fs'),zlib=require('node:zlib');
module.exports=function inspect(api,html,output){
 const stored=html.match(/id="rider-detail.zlib">([A-Za-z0-9+/=]+)<\/script>/);
 const previous=JSON.parse(zlib.inflateSync(Buffer.from(stored[1],'base64')));
 const index={},records=[];
 const duration=[];
 const all=new Map();
 const identify=lod=>lod.name+'@'+lod.position.x+','+lod.position.z;
 api.attachHouse=original=>(lod,radius,...rest)=>{
   const key=identify(lod);
   assert(!Object.hasOwn(index,key),'近景位置重复 '+key);
   const record={key,lod,radius,visits:0};
   index[key]=null;records.push(record);all.set(key,record);
   return original(lod,radius,...rest)
 };
 api.attachNear=original=>(lod,radius,...rest)=>{
   const key=identify(lod),t=performance.now();
   const data=original(lod,radius,...rest);
   duration.push([key,Math.round(performance.now()-t)]);
   all.get(key).visits++;
   index[key]=[radius,...data.slice(1)];
   if(!output)assert.equal(JSON.stringify(index[key]),JSON.stringify(previous[key]),'标高和碰撞位置变化 '+key);
   return data
 };
 return ({nav,palace,cam})=>{
   const views=palace.views,initial=views.remaining;
   const valid=records.filter(r=>!r.visits);
   assert.equal(initial,valid.length);
   if(!output){
     assert.equal(initial,101);assert.equal(records.length,110);
     assert.deepEqual(Object.keys(index),Object.keys(previous))
   }
   for(const {lod}of valid){
     assert.equal(lod.levels.length,1);
     assert(lod.levels[0].object.visible)
   }
   const cells=nav.cells.size,seen=new Set(),originals=palace.extra.map(q=>[q.userData.blocks?.length,q.userData.pineLocations?.length]);
   const view=cam.clone();
   const scan=nav.solids.scan();
   assert(scan);
   const tiles=nav.solids.sources.length;
   // Approach in reverse, not construction order. A fast camera cut and
   // a camera trace from a chapter save must both have the correct model.
   for(const [i,{lod,key,radius}]of valid.slice().reverse().entries()){
     const {x,z}=lod.position;
     if(i%2===0){
       view.position.set(x,2,z+radius*.61);palace.updateExtra(view.position)
     }else nav.solids.tick(x,z);
     assert.equal(lod.levels.length,2,key);
     assert.equal(lod.levels[0].distance,0);
     assert.equal(lod.levels[1].distance,radius);
     assert(lod.levels.every((l,n)=>l.object===lod.children[n]));
     view.position.set(x,2,z);lod.updateWorldMatrix(true,true);
     view.updateMatrixWorld();lod.update(view);
     assert(lod.levels[0].object.visible&&!lod.levels[1].object.visible,key);
     seen.add(key)
   }
   assert.equal(views.remaining,0);
   views.all();
   for(const r of records)assert.equal(r.visits,1,r.key);
   assert.equal(cells,nav.cells.size);
   assert.deepEqual(palace.extra.map(q=>[q.userData.blocks?.length,q.userData.pineLocations?.length]),originals);
   const current=nav.solids.sources.length;
   assert(current>=tiles);
   nav.solids.scan();
   assert.equal(nav.solids.sources.length,current,'近景安放后还有漏扫的遮挡');
   if(output)fs.writeFileSync(output,zlib.deflateSync(Buffer.from(JSON.stringify(index)),{level:9}),{flag:'wx'});
   const sums=[1,2,3,4].map(i=>Object.values(index).reduce((n,r)=>n+r[i].length,0));
   assert.deepEqual(sums,[12527,139,5203,11118]);
   duration.sort((a,b)=>a[1]-b[1]);
   console.log('细部耗时，毫秒',duration[duration.length>>1],duration.at(-1),'遮挡',tiles,current);
   console.log('近景',seen.size,'处，碰撞',sums[0],'树木',sums[1],'地面',sums[2],'接触阴影',sums[3],'镜头跳转、沿途逐座安放与回头检查均通过')
 }
}
