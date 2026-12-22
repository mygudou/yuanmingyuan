// Model the browser finishing texture uploads before its first idle time.
// The actual engraving queue and release functions are read from the garden.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const garden=fs.readFileSync(__dirname+'/../garden/garden.html.in','utf8');
function section(a,b){
 const first=garden.indexOf(a),last=garden.indexOf(b,first);
 assert.ok(first>=0&&last>first,a+' not found');
 return garden.slice(first,last)
}
const code=section('function mE(e,A,{maxSize:','var d1=')+'\n'+
 section('let letGo=0,standing=null;','// The browser can lose the whole graphics context.')+
 '\n;({engrave:mE,release:releaseCanvases})';
class Surface{
 constructor(){this.width=this.height=600;this.copies=0}
 getContext(){return {drawImage:image=>{
   assert.ok(this.width&&this.height&&image.width&&image.height,'released before the engraving pass');
   this.copies++
 }}}
}
class Texture{
 constructor(image){this.isCanvasTexture=true;this.image=image;this.version=1}
 set needsUpdate(value){if(value)this.version++}
}
const tree=materials=>({traverse:visit=>materials.forEach(material=>visit({isMesh:true,material}))});
for(const idle of [true,false])for(const finish of ['lit','plain']){
 const source=new Surface(),tl=new WeakMap([[source,['题字']]]),standalone=new Surface();
 const material={userData:{},map:new Texture(source),normalMap:null,roughnessMap:null};
 const wall=tree([material,{map:new Texture(standalone)}]);
 const idleJobs=[],sent=new Map();
 const context={
   performance,tl,inscriptionsInFlight:new WeakSet(),ED:{},a2:Math.round,el:Math.min,
   mHA:/^none$/,gHA:/^none$/,THA:()=>false,WE:()=>new Surface(),yE:m=>m,NHA:()=>[600,600],
   DHA:image=>{
     assert.equal(image.width,600,'source was discarded before reading');
     if(finish==='lit')return {gilt:true,size:[600,600],normal:new Surface(),leaf:()=>new Surface()}
   },
   requestIdleCallback:job=>idleJobs.push(job),
   HTMLCanvasElement:Surface,f:{children:[wall]},a:{active:[]},
   u:{properties:{get:m=>({__webglTexture:1,__version:sent.get(m)})}}
 };
 const {engrave,release}=vm.runInNewContext(code,context);
 const stats=engrave({CanvasTexture:Texture,Vector2:class{}},wall,{idle});
 const maps=Object.values(material).filter(m=>m?.isCanvasTexture);
 const upload=()=>wall.traverse(o=>Object.values(o.material).forEach(m=>sent.set(m,m.version)));
 upload();const bytes=600*600*4;
 if(idle){
   assert.equal(stats.done,0);
   assert.equal(release(null),bytes);
   assert.equal(standalone.width,0);
   assert.ok(maps.every(m=>m.image.width===600));
   assert.equal(idleJobs.length,1);
   idleJobs.shift()({timeRemaining:()=>0,didTimeout:true});
   // Finished sources can go. Newly painted maps require another upload.
   assert.equal(release(null),bytes*(finish==='lit'?2:4));
   upload()
 }
 assert.equal(stats.done,1);assert.equal(tl.has(source),false);
 assert.equal(material.normalMap.image.copies,Number(finish==='lit'));
 assert.equal(material.roughnessMap.image.copies,Number(finish==='lit'));
 assert.equal(release(null),bytes*4);
 assert.equal(release(null),bytes*4);
 assert.ok(maps.every(m=>m.image.released))
}
console.log('题字底图、法线、粗糙度在最后上传后释放，立即入园和停留简报 4 组通过');
