'use strict';
// Check the exact parabola through each splash, including hops that
// are shorter than a display frame. No browser or simulated input here.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),{join}=require('node:path');
const get=path=>readFileSync(join(__dirname,'../campaign',path+'.js'),'utf8');
const {cast,where,course,aboard,footing}=Function(get('skipping')+';return GardenSkipping')();
const berths=Function(get('waters')+';return GardenWaters.piers')();
const family=Function(get('answerboat')+';return GardenOars')();
const {abs,hypot,sin,cos,atan2}=Math;
const wet=()=>true,open=()=>null,water=-.85;
let paths=0,jumps=0,attempts=0,peak=0,boats=0,checked=0;
for(const y of [.29,.58,1.07,1.84,3.32])for(const pitch of [-1,-.41,-.1,-.03,.098,.26,.51,.81,1.25])
for(let i=0;i<=24;i++){
  const a=i*.43,start={x:1443.07,z:820.31,a,y};
  const arcs=cast(start,pitch,i/19,water,wet,open);
  paths++;peak=Math.max(peak,arcs.length-1);
  let time=0,last=start,prior=null;
  for(const q of arcs){
    assert(q.span>0&&abs(time-q.t)<1e-10);
    assert(hypot(last.x-q.x,last.y-q.y,last.z-q.z)<1e-10);
    const v=hypot(q.vx,q.vz);
    if(prior)assert(v<prior&&q.vy>0);
    prior=v;
    const {end}=q;
    assert(abs(end.y-water)<1e-10&&end.t===q.t+q.span&&!end.stop);
    assert.equal(end.bounce,q!==arcs.at(-1));
    if(end.bounce)jumps++;
    for(const dt of [.016,.04,.064,.078,.127]){
       for(let t=q.t;t<end.t;t+=dt){
          const p=where(q,t);
          assert(p.y>=water-1e-10);
          assert(abs(hypot(p.x-q.x,p.z-q.z)-v*(t-q.t))<1e-10);checked++
       }
       const b=where(q,end.t+dt);
       assert(hypot(b.x-end.x,b.y-end.y,b.z-end.z)<1e-10)
    }
    time=end.t;last=end
  }
  const dx=sin(a),dz=-cos(a);
  for(const d of [.19,1.42,3.08]){
     const distance=p=>(p.x-start.x)*dx+(p.z-start.z)*dz;
     const final=cast(start,pitch,i/19,water,wet,(p,b)=>distance(b)>=d?
       {kind:'wood',fraction:(d-distance(p))/(distance(b)-distance(p))}:null).at(-1).end;
     if(distance(arcs[0].end)>d){
        assert.equal(final.stop,'wood');assert.equal(final.hops,0);
        assert(abs(distance(final)-d)<1e-8);attempts++
     }
  }
}
for(const q of berths){
  const vessel={x:q.u,z:q.v,a:q.a};
  const other=q.i<=2?family.slip(q.i):null;
  const yaw=atan2(q.u-q.x,q.z-q.v);
  const line=course(q,yaw,vessel,other);
  assert(abs(line.a-yaw)<.381);
  for(let i=10;i<2800;i++){
     const x=line.x+.01*i*sin(line.a),z=line.z-.01*i*cos(line.a);
     assert(!aboard(x,z,vessel)&&!aboard(x,z,other),q.name+' 碰船')
  }
  assert(footing(q.x,q.z,wet,{y:0},yaw));
  assert(!footing(q.x,q.z,()=>false,{y:0},yaw));
  boats++
}
assert.equal(boats,6);assert(peak>=5&&jumps>1500&&attempts>2000);
console.log('掠水',paths,'条轨迹，',jumps,'次弹起，',checked,'处采样，',attempts,'次挡住，',boats,'处泊船');
