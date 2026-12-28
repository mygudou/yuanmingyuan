'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const arm=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../campaign/salvage.js'),'utf8')+'\nmakeGardenSalvage');
class Part{
  constructor(x,y,z){Object.assign(this,{x,y,z})}
  copy(v){Object.assign(this,v);return this}
  setFromEuler(){return this}
  setScalar(){}
}
const hands={fieldArm:()=>({root:{position:new Part,quaternion:new Part},barrel:{rotation:{}},pouch:{},gleam:{scale:new Part,material:{}}})};
const nav={line:()=>true,clear:()=>true,floor:()=>0};
let side=0,blocked=0,back=0;
for(const mirror of [-1,1])for(const radius of [2.45,2.95]){
  for(const tilt of [-.15,-.065,0,.08,.163]){
    const c=Math.cos(tilt),s=Math.sin(tilt);
    const spot=(x,z)=>({x:55+(x*c-z*s)*mirror,z:109+x*s+z*c,y:0});
    const box={free(x,z,r){
      const a=(x-55)*mirror,b=z-109,f=a*c+b*s,w=-a*s+b*c;
      return f>.31+r||f< -2.4-r||w>-.381+r||w< -1.25-r
    }};
    const rack=arm({Vector3:Part,Quaternion:Part,Euler:Part},hands,nav,box);
    const p=spot(0,0),yaw=tilt*mirror;
    for(let n=0;n<=14;n++){
       const q=spot(.24+n*.029,-1.739);
       rack.place([[3,q.x,q.z,.35,-1]],p,0);
       const d=rack.nearest(p,3.6,false);
       assert(d);assert(!rack.within(p,d,radius));
       const free=()=>true;
       for(const drift of [-.1,-.05,0,.048,.117]){
          const actual=rack.around(p,d,yaw+drift,radius,free);
          if(Math.abs(actual)===2)back++;
          assert.equal(Math.sign(actual),mirror,JSON.stringify([tilt,radius,n,drift,actual]));
          assert.equal(rack.around(p,d,yaw+drift,radius,()=>false),0);
          assert.equal(rack.around(p,d,yaw+drift+Math.PI,radius,free),0);
          assert(!rack.within(p,d,radius));
          side++;blocked+=2
       }
       const away=spot(1.32,-1.27);
       assert(rack.within(away,d,radius));
       assert.equal(rack.around(away,d,yaw,radius,free),0);
       assert(rack.remove(d));assert.equal(rack.around(p,d,yaw,radius,free),0);
    }
  }
}
console.log('PASS 枪在箱后',side,'次身侧绕行，其中先退半步',back,blocked,'次封死或背过身，无隔箱拾取')

