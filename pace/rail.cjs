'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const glide=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/guide.js','utf8')+'\nalongGardenEdge');
const {abs,min,max,hypot,sin,cos}=Math;
let stopped=0,steps=0,glides=0,arrivals=0,stalls=0,loss=0;
for(const r of [0,.7854,1.57,2.356,3.142,3.927,4.712,5.498]){
 const s=sin(r),c=cos(r);
 const rot=(dx,dz)=>[dx*c-dz*s,dx*s+dz*c];
 const flat=(x,z)=>[x*c+z*s,z*c-x*s];
 for(const size of [.008,.015,.024,.041,.064,.091,.105]){
   const p={x:0,z:0};
   const wall=(x,z)=>flat(x,z)[0]<=.00001;
   assert(!glide(p,...rot(size,0),wall,()=>{throw Error('正面撞墙')}));
   assert(!glide(p,...rot(size,0),()=>false,()=>{throw Error('完全封闭')}));
   assert(!glide(p,...rot(size,0),(x,z)=>abs(flat(x,z)[1])>size/8,()=>{throw Error('柱子正中')}));
   stopped+=3;
   for(const side of [-1,1])for(const drift of [.04,.09,.15,.24]){
      let along=0,sideway=0;
      const q={x:0,z:0};
      function room(x,z){
         const [u,v]=flat(x,z);
         if(abs(v)>.49)return false;
         for(const edge of [.5,1.2,1.8]){
           if(abs(u-edge)<.093&&abs(v)>.47)return false;
         }
         return true
      }
      let jammed=0;
      for(let t=0;t*size<4&&along<2.18;t++){
         const a=drift*side;
         const [dx,dz]=rot(size*cos(a),size*sin(a));
         const move=(x,z)=>{
            if(!room(x,z))return false;
            assert(hypot(x-q.x,z-q.z)<=size+1e-8);
            const dir=((x-q.x)*dx+(z-q.z)*dz)/size;
            loss=max(loss,-dir);
            assert(dir>=-.000001);
            q.x=x;q.z=z;return true
         };
         if(!move(q.x+dx,q.z+dz)){
           if(glide(q,dx,dz,room,move))glides++;
           else if(!move(q.x+dx,q.z)&&!move(q.x,q.z+dz))jammed++;
         }
         [along,sideway]=flat(q.x,q.z);
         steps++
      }
      if(along<2.18)stalls++;
      else arrivals++
   }
 }
}
console.log({stopped,steps,glides,arrivals,stalls,loss});
assert.equal(stalls,0);assert.equal(stopped,168);assert.equal(arrivals,448);
let posts=0,away=0;
for(const axis of [true,false])for(const sign of [1,-1])for(const side of [1,-1]){
 const axisAt=(x,z)=>axis?[sign*x,side*z]:[sign*z,side*x];
 const local=(x,z)=>axis?[sign*x,side*z]:[side*z,sign*x];
 for(const len of [.006,.012,.034,.059,.092,.105])for(const angle of [.079,.236,.495]){
   const p={x:0,z:0};
   const [dx,dz]=local(len*Math.cos(angle),len*Math.sin(angle));
   const room=(x,z)=>{
     const [u,v]=axisAt(x,z);
     return v<=0&&v>=-.122&&(u<=0||u>=.1||v<=-.035)
   };
   let made=false;
   for(let i=0;i<48;i++){
     const step=(x,z)=>{
       if(!room(x,z))return false;
       assert(hypot(x-p.x,z-p.z)<=len+1e-8);
       const [u,v]=axisAt(x-p.x,z-p.z);
       assert(u>=0);if(!u){assert(abs(v)<=.0320001);away++}
       p.x=x;p.z=z;return true
     };
     if(!step(p.x+dx,p.z+dz)&&!glide(p,dx,dz,room,step)){
       const [a,b]=local(len*Math.cos(angle),0);
       if(!step(p.x+a,p.z+b))break
     }
     const [u,v]=axisAt(p.x,p.z);
     assert(v<=0&&v>=-.115);
     if(u>.145){made=true;break}
   }
   assert(made,'柱脚 '+JSON.stringify([axis,sign,side,len,angle,p]));
   posts++
 }
}
console.log('正面静止',stopped,'次，沿墙通过',arrivals,'次，贴住柱脚再走',posts,'次，收脚',away,'步')
