'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const door=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/doorway.js','utf8')+'\nmakeGardenLeaves');
const {abs,PI,hypot}=Math;
let open=0,still=0;
for(const sign of [-1,1])for(const face of [-1,1])for(const len of [.015,.027,.04,.063,.077,.092,.105]){
 for(const slab of [0,4.16])for(const offset of [1.19,1.28,1.39]){
    const wall=1212-face*slab,edge=slab?.56+1:1.14;
    const clear=(x,z)=>abs(z-wall)>=.654||abs(x-669)<edge;
    const gate=door({clear},{}),heading=face>0?PI:0;
    const ready=()=>({x:669+sign*(offset+edge-1.14),z:wall-.655*face,y:.64});
    const p=ready();
    for(let i=0;i<60;i++){
       if(clear(p.x,p.z+face*len))break;
       const ok=gate.middle(p,heading,len,(x,z)=>{
          assert(hypot(p.x-x,p.z-z)<=len+.00001);
          if(!clear(x,z))return false;
          assert(abs(x-669)<abs(p.x-669));
          assert((z-p.z)*face>=0);
          p.x=x;p.z=z;return true
       });
       assert(ok,[face,sign,slab,len,offset])
    }
    assert(clear(p.x,p.z+face*.23));open++;
    for(const [point,yaw] of [[{...ready(),x:669+sign*2.49},heading],[ready(),heading+.44],
       [{...ready(),y:4},heading],[{...ready(),z:1224},heading]]){
       assert(!gate.middle(point,yaw,len,()=>{throw Error('不该挪动')}));still++
    }
    assert(!door({clear:()=>false},{}).middle(ready(),heading,len,()=>true));
    assert(!gate.middle(ready(),heading,len,()=>false))
 }
}
console.log('中门肩侧',open,'次可侧过，另',still,'次不代为选择。遇到挡路的人不能穿过。')
