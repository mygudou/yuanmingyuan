'use strict';
// Float a paper hull through the main basin at four frame rates.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const file=name=>fs.readFileSync(path.join(__dirname,'../campaign/'+name+'.js'),'utf8');
const s=Function(file('paperboat')+';return GardenPaperBoat')();
const {min,max,hypot,cos,sin,PI,atan2,abs}=Math;
let total=0,closest=Infinity,highest=0,dist=0;
for(const rate of [1/120,.04,.064,.098]){
 for(let j=0;j<48;j++){
   const b=s.make();
   const live=j%3>0,slot=j%3===1?6:12;
   s.tick(b,2,live,slot);
   assert.equal(b.x,s.rack.x);assert.equal(b.age,0);
   assert(!s.push(b,0,0));
   assert(s.slip(b));assert(!s.slip(b));assert(!s.push(b,0,0));
   s.tick(b,.32,live,slot);
   assert(b.y>s.rack.y);
   s.tick(b,.43,live,slot);
   assert.equal(b.phase,'sail');
   for(let i=0;i*rate<13;i++){
     const heading=j/48*2*PI+(j%2===0?0:i*rate*.51);
     if(!b.cool){
        const a=b.vx,d=b.vz;
        const x=b.x+cos(heading)*2,z=b.z+sin(heading)*2;
        assert(s.push(b,x,z));assert(!s.push(b,x,z));
        assert(a===b.vx&&d===b.vz)
     }
     const q=b.angle,x=b.x,z=b.z;
     s.tick(b,rate,live,slot);
     assert(hypot(b.x-x,b.z-z)<=2.31*rate);
     assert(abs(atan2(sin(b.angle-q),cos(b.angle-q)))<4.5*rate);
     assert(abs(b.roll)<.29&&abs(b.pitch)<.135);
     assert(b.y>=s.pool.y-.0001&&b.y<s.pool.y+.031);
     assert(s.scale(b.x,b.z)<=1+1e-8);
     for(const end of [-1,1]){
        const point={x:b.x+cos(b.angle)*end*s.length/2,z:b.z+sin(b.angle)*end*s.length/2};
        const r=s.near(point,s.bowl)-s.bowl.r;
        closest=min(closest,r);highest=max(highest,point.x);
        const u=(point.x-s.pool.x)/s.pool.rx,v=(point.z-s.pool.z)/s.pool.rz;
        assert(u*u+v*v<1.000001,'船尖穿过石沿');
        assert(r>0,'穿过喷口');
        assert(point.x<=s.eastern(point.z,.0001),'穿过双梯或水坐')
     }
     assert(b.rings.length<=6);
     total++
   }
   s.tick(b,4,false,slot);
   assert(!b.rings.length&&b.wet<.002&&hypot(b.vx,b.vz)<.068);
 }
 // A hold on the bank still works if the page has travelled behind
 // the central bowl. Test both sides with all outlets feeding it.
 for(let n=-12;n<=12;n++)for(const edge of [-1,1]){
    const p={x:2010.42,z:204+edge*.12},b=s.make();
    s.slip(b);s.tick(b,1,true,12);b.x=2020.2;b.z=204+n*.496;b.vx=b.vz=0;
    for(let i=0;i<22&&s.near(b,p)>2.67;i++){
       const q=s.home(b,p);
       assert(s.push(b,q.x,q.z));
       s.tick(b,.57,true,12);
       assert(s.near(b,s.bowl)>s.bowl.r+s.margin-.0001)
    }
    assert(s.near(b,p)<2.77,'回拨未靠岸 '+[n,edge,b.x,b.z])
 }
 // Push along both shores. Compare low and high water at rest.
 const bank=side=>{
    const b=s.make();s.slip(b);s.tick(b,.74,true,12);
    for(let j=0;j<5;j++){
       s.push(b,s.curve(204+side*5.6,.61),204+side*5.6);s.tick(b,.66,true,12)
    }
    return b
 };
 for(const d of [1,-1]){
    const q=bank(d);dist=max(dist,abs(q.z-204));
    assert((q.z-204)*d>3.57);
 }
 const a=s.make(),b=s.make();
 s.slip(a);s.slip(b);s.tick(a,1.34,false,12);s.tick(b,1.34,true,12);
 s.push(a,2015,204);s.push(b,2015,204);
 s.tick(a,3.24,false,12);s.tick(b,3.24,true,12);
 assert(a.x>b.x+.36);
 const x=b.x,v=b.vx;
 s.tick(b,.025,false,12);assert(v*b.vx>=0&&abs(b.x-x)<.062)
}
console.log('纸船',total,'帧，离喷口至少',closest.toFixed(3),'米，东界',highest.toFixed(3),'米，五次水波能漂出',dist.toFixed(2),'米');
