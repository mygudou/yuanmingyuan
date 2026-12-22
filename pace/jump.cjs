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
     jump.tick(dt);jump.step(p,dt,Math.PI/2,horse?4.37:2.34,horse,-Infinity);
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
const fuse=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/breakout.js','utf8')+'\ngardenFusePath');
for(const dt of [1/144,1/60,.04,.08])for(const riding of [true,false]){
  for(const side of [0,1.72,2.12,-2.12])for(const timing of ['go','early','stay']){
    const {p,jump}=fixture(),crossing=fuse();
    let result='',pressed=false;
    const pace=riding?4.37:2.34,reach=riding?2.64:1.85;
    for(let t=0;t<5&&!result;t+=dt){
      if(!pressed&&timing!=='stay'&&8-p.x<=(timing==='go'?reach:6)){
        pressed=true;jump.takeoff(p,riding)
      }
      jump.tick(dt);jump.step(p,dt,Math.PI/2,pace,riding,-Infinity);
      result=crossing(8-p.x,side,p.y)
    }
    assert.equal(result,Math.abs(side)>2?'around':timing==='go'?'over':'caught',JSON.stringify({dt,riding,side,timing}))
  }
}
const edge=fuse();
assert.equal(edge(.05,1.95,0),'');
assert.equal(edge(-.4,2.22,.6),'caught');
assert.equal(edge(.24,.6,0),'');
console.log('96 次同骑与步行，跳早、踩中、跨过、侧绕和帧间擦桶通过');
