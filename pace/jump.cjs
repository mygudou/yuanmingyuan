const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const create=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/jump.js','utf8')+'\ncreateGardenJump');
function fixture({deck=0,wall=0,crate=0,ceiling=0,water=0}={}){
const nav={
 floor(x,z){return x>=1.22?water?-1:deck:0},
 clear(x,z,y,r){return this.floor(x,z)>=-.61&&!this.blocked(x,z,y,r,1.67)},
 blocked(x,z,y,r,h){
  if(ceiling&&y+h>ceiling&&y+.298<ceiling+.15)return true;
  return !!wall&&Math.abs(x-1.24)<.13+r&&y+.298<=wall&&y+h>=0
 }
},streets={
 frames:crate?[{parts:[{s:0,c:1,x:1.23,z:0,w:.38,d:.34,h:crate/2,y:crate/2}]}]:[],
 free(x,z,r){return !crate||Math.abs(x-1.23)>=.38+r}
},sound={play(){},hoof(){}};
const jump=create(nav,streets,sound);
const p={x:0,z:0,y:0,speed:0};
return {p,jump};
}
for(const dt of [1/144,1/60,.04,.08]){
 for(const horse of [false,true]){
  for(const item of [{wall:1.0},{wall:1.7},{crate:.73},{crate:1.62},{deck:.94},{deck:1.8},{water:1},{ceiling:horse?2.58:1.92}]){
   const {p,jump}=fixture(item);assert(jump.takeoff(p,horse));
   let max=0,t=0;
   for(;t<2&&jump.active;t+=dt){
     if(t===0||t>.4&&t<.43)assert.equal(jump.takeoff(p,horse),false);
     jump.tick(dt);jump.step(p,dt,Math.PI/2,horse?4.37:2.34,horse,false,-Infinity);
     max=Math.max(p.y,max)
   }
   assert.equal(jump.active,false,JSON.stringify({item,p,t}));
   if(item.water||item.wall>1.5||item.crate>1.5||item.deck>1.51)assert(p.x<1.24,JSON.stringify({item,p,t}));
   else if(item.ceiling)assert(max<=.26);
   else{assert(p.x>2,JSON.stringify({item,p,t}));assert(Math.abs(p.y-(item.deck||0))<.001)}
  }
 }
}
console.log('64 jump, cover, ceiling, water and terrace scenarios passed');
