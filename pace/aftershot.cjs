'use strict';
const {readFileSync}=require('node:fs'),assert=require('node:assert/strict');
const source=['flyby','streets'].map(n=>readFileSync(__dirname+'/../campaign/'+n+'.js','utf8')).join('\n');
const {air,world}=Function(source+';return {air:GardenFlyby,world:makeStreets}')();
const {hypot,abs,PI,cos,sin}=Math;
class Vector3{
 constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}
 clone(){return new Vector3(this.x,this.y,this.z)}
 sub(q){return this.addScaledVector(q,-1)}
 normalize(){const n=hypot(this.x,this.y,this.z)||1;this.x/=n;this.y/=n;this.z/=n;return this}
 distanceTo(q){return hypot(this.x-q.x,this.y-q.y,this.z-q.z)}
 addScaledVector(q,t){this.x+=q.x*t;this.y+=q.y*t;this.z+=q.z*t;return this}
 lerp(q,t){this.x+=(q.x-this.x)*t;this.y+=(q.y-this.y)*t;this.z+=(q.z-this.z)*t;return this}
}
const street=world({Group:class{clear(){}},Vector3},{add(){}},{});
let rays=0,ticks=0,passes=0;
for(let i=0;i<32;i++){
   const a=PI*i/16,s=sin(a),c=cos(a);
   for(const side of [-1,1])for(const d of [.23,.74,1.02,1.53,2.4,3.38]){
      const shot={};
      for(const span of [3.59,d,d+1]){
         air.sweep(shot,c*span*side,s*span*side,1.55,1.55)
      }
      const by=air.pass(shot.by,a),other=air.pass(shot.by,a+PI);
      assert.equal(by.where,side<0?'左侧':'右侧');
      assert.equal(other.where,side>0?'左侧':'右侧');
      assert(abs(by.pan+other.pan)<1e-8&&by.pan*side>0&&abs(by.pan)<=.96);
      assert(abs(by.near-d)<1e-7&&by.level>.5&&by.level<=1);
      passes++;
   }
   for(const ground of [-.21,0,2.36])for(const span of [.12,.76,2.68,4.99,5,5.03,10,18.47,23.66]){
     const epoch=new Vector3(111.4,ground+1.24,-6.72);
     const dir=new Vector3(s,0,c);
     const b={dir,end:epoch,d:14.67,duration:14.67/140};
     const make=dist=>({...epoch.clone().addScaledVector(dir,dist+.16),y:ground+.82,w:.67,h:.82,d:.16,s,c});
     const wood=make(span),stone=make(span+1.26);
     street.clear();street.place(stone);
     street.place(wood);street.frames.push({parts:[wood]});
     const trace=()=>air.backstop(b,(u,v)=>street.reach(u,v));
     const point=trace();
     assert(point&&street.woodAt(point.point));rays++;
     assert(abs(140*point.delay-span)<1e-6);
     assert(point.point.y<=epoch.y&&point.point.y>=epoch.y-.19);
     for(const dt of [.016,.04,.064,.078]){
        let time=0,count=0;
        const q=air.queue((p,f,w)=>{
          assert(w&&p===point.point&&f===epoch);
          assert(time>=point.delay-1e-7&&time<point.delay+dt+1e-7);
          count++
        });
        q.add(point.point,epoch,point.delay,true);
        while(time<.38){time+=dt;q.tick(dt)}
        assert.equal(count,1);assert.equal(q.length,0);
        q.add(point.point,epoch,point.delay,true);q.clear();q.tick(1);assert.equal(count,1);
        ticks++
     }
     wood.y=ground+.32;wood.h=.32;
     const behind=trace();rays++;
     assert(behind&&!street.woodAt(behind.point));
     assert(abs(140*behind.delay-span-1.26)<1e-6);
     street.clear();assert.equal(trace(),null);rays++
   }
}
const high={};air.sweep(high,.09,.14,2.3,1.6);
assert.equal(air.pass(high.by,0).where,'头顶');
const far={};air.sweep(far,3.5,0,1.5,1.5);
assert.equal(air.pass(far.by,0),null);
let bodies=0;
for(const z of [1207.8,1216.2,4.3,1103])for(const x of [667.078,670.922,1513.2])
for(let j=0;j<24;j++){
   const p=new Vector3(x,.64,z),a=j*PI/12,n=new Vector3(sin(a),0,cos(a));
   const key=Math.floor(p.x/10)+512*Math.floor(p.z/10);
   const nav={floor:()=>.64,cells:new Map([[key,[{x,z,w:.215,h:4,y:0,kind:'post'}]]])};
   for(const [y,surface] of [[.64,false],[.7,false],[1.42,true],[3.98,true],[4.6,false]]){
      const at=p.clone().addScaledVector(n,.211);at.y=y;
      assert.equal(air.wooden(nav,at),surface);
      const far=at.clone().addScaledVector(n,.384);
      assert(!air.wooden(nav,far));
      nav.solids={hit:()=>.46};
      const refined=air.face(nav,at,far);
      assert(abs(refined.distanceTo(at)-.09)<1e-8&&abs(refined.distanceTo(far)-.474)<1e-8);
      nav.solids={hit:()=>Infinity};
      assert.equal(air.face(nav,at,far),at);
      nav.solids={hit:()=>.78};
      assert.equal(air.face(nav,at,far),at);
      bodies++
   }
}
console.log('柱脚、柱身、柱外',bodies,'处');
console.log('擦身',passes,'次，木障、矮板、开口',rays,'条线，落点先后、清场',ticks,'次')

// The post has a stone shoe, the garden's birches do not. Test the
// whole circumference, including samples close to a grid seam.
{
 let tested=0;
 for(const [x,z] of [[698.98,1171],[700.26,1174.2],[669.99,1199.89]]){
    const o={x,z,y:.42,w:.15,d:.15,h:3.2,kind:'post'};
    const foot={...o,w:.246,d:.246,h:.18,kind:'block'};
    for(let i=0;i<32;i++){
       const a=i*2*PI/32;
       const at=(r,y)=>({x:x+sin(a)*r,z:z+cos(a)*r,y});
       const world=(pair,y=.42)=>({floor:()=>y,cells:{get:()=>pair}});
       const nav=world([foot,o]);
       for(const [r,y] of [[.15,.73],[.192,2.52],[.281,1.74]]){
          assert.equal(air.column(nav,at(r,y)),o);tested++
       }
       for(const [r,y] of [[.15,.56],[.181,.616],[.304,1.15],[.15,3.68]]){
          assert.equal(air.column(nav,at(r,y)),null);tested++
       }
       for(const list of [[o],[foot],[{...foot,x:x+.15},o],[{...foot,h:2.1},o]]){
          assert.equal(air.column(world(list),at(.156,1)),null);tested++
       }
       assert.equal(air.column(world([o,foot],1),at(.17,.95)),null);tested++
    }
 }
 console.log('廊柱、大树和柱础',tested)
}
