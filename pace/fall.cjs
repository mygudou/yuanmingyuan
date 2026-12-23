'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
module.exports=T=>{
 const src=['album','fall'].map(x=>fs.readFileSync(path.join(__dirname,'../campaign/'+x+'.js'),'utf8')).join('\n');
 const {drop,album}=vm.runInNewContext(src+'\n({drop:makeGardenFall,album:GardenAlbum})');
 const id=[31,50,105,129,153,158,203,244],key='GBJHKEMP';
 for(const [i,n] of id.entries()){
   const row=album.sheet(n,'scroll'),visit=key[i]+'2';
   assert.equal(row.code,'ABCDEFGH'[i]);assert.equal(row.key,key[i]);
   const first=album.grant({},row),prior={ink:visit,...album.grant({ink:visit},row)};
   assert.equal(album.book(first)[0].words,row.hint);
   assert.equal(album.book(prior)[0].words,row.before);
   assert.equal(album.book({...first,ink:visit})[0].words,row.after);
   assert(!album.grant(prior,row));assert(!album.grant(first,row));
   if(i<2)assert.equal(album.book({album:'aB',ink:'G2'})[i].title,album.sheet(id[1-i],'scroll').title)
 }
 const ribbon=album.sheet(61,'tug');
 assert.equal(album.grant({cloth:10},ribbon).cloth,10);
 let runs=0;
 function land(silk,angle,slope,hz){
   const root=new T.Group(),floor=(x,z)=>slope*x,nav={floor,clear:()=>true,line:()=>true},streets={free:()=>true};
   let geo;
   if(silk){
     const points=[];
     for(let i=0;i<=20;i++)for(let j=0;j<4;j++){
       const u=i/10-1;
       points.push(u,1+.51*u*u,j*.03)
     }
     geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(points),3))
   }else{
     root.position.set(0,1.48,0);root.rotation.set(.31,angle,.13);
     root.scale.setScalar(.73);geo=new T.BoxGeometry(1.542,.42,.074)
   }
   root.add(new T.Mesh(geo));
   const f=drop(T,root,{y:0,dir:angle},nav,streets,silk?ribbon:album.sheet(31,'scroll'));
   const p={x:f.x,y:floor(f.x,f.z),z:f.z};
   assert(!f.near(p,3.21));assert(!f.step(0));
   let hit=0,low=2;
   for(let i=0;i<2*hz&&!f.settled;i++){
     if(f.step(1/hz))hit++;
     if(!silk){
       if(!i)assert(Math.abs(root.position.y-(1.48-4.905/(hz*hz)))<1e-6);
       low=Math.min(low,root.position.y);
       assert(Math.abs(root.quaternion.length()-1)<1e-6)
     }
   }
   assert(f.settled&&f.hit&&hit===1&&!f.step(2));assert(f.near(p,3.21));
   assert(!f.near({...p,y:p.y+.9},3.21));assert(!f.near({...p,z:p.z+5},3.21));
   nav.line=()=>false;assert(!f.near(p,3.21));nav.line=()=>true;
   streets.free=()=>false;assert(!f.near({...p,z:p.z+1.4},3.21));
   const a=geo.attributes.position,v=new T.Vector3();root.updateMatrixWorld();
   for(let i=0;i<a.count;i++){
     v.fromBufferAttribute(a,i).applyMatrix4(root.matrixWorld);
     const height=v.y-floor(v.x,v.z);
     assert(height>-.023&&height<(silk?.05:.148),[silk,angle,slope,hz,i,height]);
   }
   if(!silk)assert(Math.abs(low-f.y)<1e-6);
   runs++;
   return Array.from(a.array).concat(root.position.toArray(),root.quaternion.toArray())
 }
 for(const silk of [true,false])for(const angle of [0,.6,-1.3,Math.PI])for(const slope of [0,.056,-.087]){
   const slow=land(silk,angle,slope,20);for(const hz of [25,60,120])assert.deepEqual(land(silk,angle,slope,hz),slow)
 }
 console.log('落画与绸边',runs,'组，同一落点、坡面、隔墙、两种对景先后、不可重领')
};
