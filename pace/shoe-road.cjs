'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=({nav})=>{
 const src=['guide','shoe'].map(name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8')).join('\n');
 const {S,make}=new Function(src+'\nreturn {S:GardenSole,make:makeShoeWalk}')();
 let done=0,tried=0;
 for(const dt of [.04,.018,.075])for(const wall of [0,36,147,347,482]){
    const spot=S.point(wall);
    let hit=0;
    const streets={free(x,z,r){return !wall||Math.hypot(x-spot.x,z-spot.z)>.73+r}};
    const test=make(nav,streets),m=test.body;
    let gap=0,step=0,wait=0,stepOff=0,len=0;

    for(let n=0;n*dt<363;n++){
       const {x,y,z,d}=m;
       const ended=test.step(dt);
       assert(m.d>=d);
       assert(streets.free(m.x,m.z,.297));
       assert(nav.clear(m.x,m.z,y,.299));
       const v=Math.hypot(m.x-x,m.z-z);len+=v;
       if(!v){wait+=dt;continue}
       if(wall&&Math.abs(m.d-wall)<10)hit++;
       gap=Math.max(gap,Math.hypot(m.x-x,m.z-z));
       step=Math.max(step,Math.abs(m.y-y));
       const align=((m.x-x)*Math.sin(m.dir)+(m.z-z)*Math.cos(m.dir))/v;
       assert(align>.866,'walking sideways '+[align,n,wall,m.x,m.z]);
       assert(m.y>-.59&&v<=dt*2.224);
       stepOff=Math.max(stepOff,Math.abs(v-dt*m.speed));
       if(ended)break
    }
    const reached=m.d>=S.meters-1e-5;done+=+reached;tried++;
    assert(reached&&gap<.144&&step<.46&&stepOff<.00001&&wait<7.2);
    if(wall)assert(hit>0&&len>530.5);
    assert(len>529&&len<571)
 }
 assert.equal(tried,done);
 console.log(tried+" 次送鞋，四处临时木障和空路，三档步长，全程无穿墙或横移")
}
