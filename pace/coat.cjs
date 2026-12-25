'use strict';
// The main perspective lens only. A coat, a folded paper, a glass
// button and the same gun metal in the player's hands share no state.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const make=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/actors.js','utf8')+'\nmakeGardenCoats');
class Vector4{
 set(x,y,z,w){Object.assign(this,{x,y,z,w});return this}
}
let clones=0;
const {fitCoat,clearCoat}=make({Vector4},x=>(clones++,x));
const face={value:19};
const metal={
  isMeshStandardMaterial:true,
  customProgramCacheKey:()=> 'rifle',
  clone(){return {isMeshStandardMaterial:true}},
  onBeforeCompile(){}
};
const skin={...metal,customProgramCacheKey:()=> 'redcoat+expression6',
  onBeforeCompile(sh){sh.uniforms.pulse=face;sh.vertexShader+='\n//face'}
};
const glass={...metal,transparent:true},paper={isMeshBasicMaterial:true};
const coat={isMesh:true,material:[metal,skin,glass,paper]};
const second={isMesh:true,material:metal};
fitCoat(coat);fitCoat(second);
assert.equal(clones,2);
const [gun,head,a,b]=coat.material;
assert.notEqual(gun,metal);
assert.equal(a,glass);assert.equal(b,paper);
assert.equal(second.material,gun);
assert.notEqual(head.customProgramCacheKey(),gun.customProgramCacheKey());
assert.equal(skin.customProgramCacheKey(),'redcoat+expression6');
const loose=make({Vector4},x=>x,2.37);
const mane={isMesh:true,material:[metal,skin]},stirrup={isMesh:true,material:metal};
loose.fitCoat(mane);loose.fitCoat(stirrup);
assert.notEqual(mane.material[0],gun);
assert.equal(stirrup.material,mane.material[0]);
function setup(m){
 const sh={vertexShader:'',fragmentShader:'#include <clipping_planes_fragment>',uniforms:{}};
 m.onBeforeCompile(sh,{});
 return sh
}
const old=setup(metal),body=setup(head),coatGun=setup(gun);
const bayEye=setup(mane.material[0]).uniforms.coatEye;
assert.notEqual(bayEye,body.uniforms.coatEye);
assert.equal(bayEye,setup(mane.material[1]).uniforms.coatEye);
assert(!old.uniforms.coatEye);
assert.equal(body.uniforms.pulse,face);
assert(body.vertexShader.includes('//face'));
assert.equal(body.uniforms.coatEye,coatGun.uniforms.coatEye);
assert(body.fragmentShader.includes('gl_FragCoord.w')&&body.fragmentShader.includes('cameraPosition'));
const eye=body.uniforms.coatEye.value;
assert.equal(eye.w,0);
let checked=0;
const {sin,cos,abs,max,min}=Math;
for(const yaw of [0,.62,-2.7,3.13,2.56,1.57])
for(const tilt of [-.77,0,.11,.49,.88])
for(const d of [.1,.69,1.76,2.2,4.7,8.1])
for(const off of [-.64,0,.53]){
 const dir=[sin(yaw)*cos(tilt),sin(tilt),-cos(yaw)*cos(tilt)];
 const p={x:1301,y:1.06,z:834};
 const camera={isPerspectiveCamera:true,
  position:{x:p.x+d*dir[0]+off*cos(yaw),y:p.y+d*dir[1],z:p.z+d*dir[2]+off*sin(yaw)},
  matrixWorld:{elements:[0,0,0,0,0,0,0,0,...dir]}};
 clearCoat(camera,p,p.y);
 assert(abs(eye.w-max(0,min(1.826,d-.676)))<1e-8);
 assert(eye.w<d&&eye.w>=0);
 assert.equal(eye.x,camera.position.x);
 loose.clearCoat(camera,p,p.y);
 assert(abs(bayEye.value.w-max(0,min(2.37,d-.676)))<1e-8);
 assert(bayEye.value.w>=eye.w);
 loose.clearCoat(null,p,p.y);
 assert.equal(bayEye.value.w,0);
 assert(abs(eye.w-max(0,min(1.826,d-.676)))<1e-8);
 clearCoat({isPerspectiveCamera:false},p,p.y);assert.equal(eye.w,0);
 clearCoat(camera,p,p.y);clearCoat();assert.equal(eye.w,0);
 checked++
}
console.log('贴身视野',checked,'组，背后与错肩、镜头受阻、正交镜头、切回第一人称，原材质和眼神独立，上马恢复鬃毛与镫具')
