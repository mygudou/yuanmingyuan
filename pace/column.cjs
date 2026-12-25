'use strict';
// The same wall, at the same place, gives the same view with or
// without a uniform behind it. The long hold only runs with explicit assistance.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const make=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/saddlesight.js','utf8')+'\nmakeSaddleSight');
const {hypot,atan2,cos,sin,abs,PI,min,max}=Math;
class V{
 constructor(x=0,y=0,z=0){this.set(x,y,z)}
 set(x,y,z){Object.assign(this,{x,y,z});return this}
 copy(u){return this.set(u.x,u.y,u.z)}
 addScaledVector(u,k){this.x+=u.x*k;this.y+=u.y*k;this.z+=u.z*k;return this}
 add(u){return this.addScaledVector(u,1)}
 sub(u){return this.addScaledVector(u,-1)}
 subVectors(u,v){return this.copy(u).sub(v)}
 distanceTo(v){return hypot(this.x-v.x,this.y-v.y,this.z-v.z)}
 setLength(n){
    const k=n/(hypot(this.x,this.y,this.z)||1);
    return this.set(k*this.x,k*this.y,k*this.z)
 }
 normalize(){return this.setLength(1)}
 unproject(cam){
    const a=-cam.rotation.y,b=-cam.rotation.x;
    return this.set(sin(a)*cos(b),-sin(b),-cos(a)*cos(b)).add(cam.position)
 }
}
let total=0,moved=0,byTime=0;
for(const hz of [15.625,25,30,60,90,144])for(let i=0;i<12;i++)for(const fast of [false,true])
for(const kind of ['post','inside','outside','wall','door','far','screen','barrel','no room','open']){
 const dt=1/hz,a=PI*i/6,c=cos(a),s=sin(a),tag=[kind,hz,i,fast].join('/');
 const w=(x,z,y=0)=>new V(718+c*x+s*z,y+2.5,1160+s*x-c*z);
 const x=u=>c*(u.x-718)+s*(u.z-1160),z=u=>s*(u.x-718)-c*(u.z-1160);
 const origin=w(0,0),rider=w(-.82,4.65,-.22),tip=w(-1.04,5.92,-.31);
 const planes=kind==='open'?[]:[[kind==='door'?2.2:kind==='far'?18:8.24,
    kind==='inside'?-.07:kind==='outside'?.07:0,kind==='wall'?.94:.154]];
 if(kind==='screen')planes.push([7,-.76,.17]);
 if(kind==='barrel')planes.push([7,-1.013,.061]);
 const reach=(from,to)=>{
   const d=from.distanceTo(to);let open=d;
   if(kind==='no room'&&abs(z(to))<.03&&abs(x(to))>.18)return d*.4;
   for(const [at,left,r] of planes){
     const t=(at-z(from))/(z(to)-z(from));
     if(t>0&&t<1&&abs(x(from)+(x(to)-x(from))*t-left)<r)open=min(open,d*t)
   }
   return open
 };
 const shot=make({Vector3:V},reach);
 const cam={position:new V(),rotation:{},updateMatrixWorld(){}};
 const aim=w(0,48);
 const frame=(key,wait=false)=>{
    cam.position.copy(origin);
    cam.rotation.x=cam.rotation.z=0;cam.rotation.y=-a;
    shot.set(dt,cam,rider,tip,key,fast,wait);
    const ray=new V().unproject(cam).sub(cam.position);
    const expected=new V().subVectors(aim,cam.position).normalize();
    assert(ray.distanceTo(expected)<1e-6,tag);
    assert(abs(shot.drift)<.64,tag);
 };
 for(let j=0;j<hz*.42;j++){frame(false);assert.equal(shot.drift,0)}
 const should=['post','inside','outside'].includes(kind);
 assert.equal(shot.ready,should,tag);
 for(let j=0;j<hz*.66;j++)frame(true);
 if(should){
   assert(abs(shot.drift)>.2,tag);
   assert.equal(reach(cam.position,aim),cam.position.distanceTo(aim),tag);moved++
 }else assert.equal(shot.drift,0,tag);
 for(let j=0;j<hz*.82;j++)frame(false);
 assert.equal(shot.drift,0,tag);shot.clear();
 assert(!shot.ready);total++;
 for(let j=0;j<hz*.45;j++){frame(false,true);assert.equal(shot.drift,0,tag)}
 for(let j=0;j<hz*.04;j++)frame(false,false);
 for(let j=0;j<hz*.5;j++){frame(false,true);assert.equal(shot.drift,0,tag)}
 for(let j=0;j<hz*.72;j++)frame(false,true);
 if(should&&!fast){
    assert(shot.leaning&&abs(shot.drift)>.2,tag);
    assert.equal(reach(cam.position,aim),cam.position.distanceTo(aim),tag);byTime++;
    // A clear sight (and hence loss of the wait flag) must never
    // oscillate the view in and out. F can take it back at any time.
    for(let j=0;j<hz*.5;j++){frame(false,false);assert(shot.leaning,tag)}
 }else assert.equal(shot.drift,0,tag);
 for(let j=0;j<hz*.4;j++){frame(true,true);assert(!shot.leaning,tag)}
 for(let j=0;j<hz*1.56;j++){frame(false,true);assert(!shot.leaning,tag)}
 assert.equal(shot.drift,0,tag)
}
console.log('柱边探看',total,'次，侧探',moved,'次，等候后自动探看',byTime,'次，其余保持原位')
