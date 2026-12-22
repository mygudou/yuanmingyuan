'use strict';
// Vary a stationary rider or walker, not the position of the avatar in a run.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
module.exports=function passing({nav,Group,Vector3}){
 const T={Group,Vector3},layer=new Group();
 const src=['streets','westbell'].map(name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8')).join('\n');
 const {make,bridge}=vm.runInThisContext('(()=>{'+src+'\n;return {make:makeStreets,bridge:GardenWestBridge}})()');
 const {path,cross}=bridge,street=make(T,layer,nav),west=bridge.create(T,layer,nav,street);
 west.reset(true,null,true);west.place();
 const cases=[[619.96,1152.12],[619.96,1161.83],[604.86,1161.63]];
 for(let x=612.6;x<620;x+=.56)cases.push([x,1151.91]);
 for(let x=605.7;x<620;x+=.51)cases.push([x,1161.74]);
 for(let z=1151.4;z<1162.6;z+=.43)for(const s of [-.46,0,.46])cases.push([620+s,z]);
 {
   for(let z=1151.6;z<1162.65;z+=.245)for(let i=-.9;i<.92;i+=.163)cases.push([620+i,z]);
   for(let x=605.26;x<619.66;x+=.31)for(let i=-.82;i<=.86;i+=.225){
     cases.push([x,1161.76+i]);
     if(x>612.58)cases.push([x,1151.81+i])
   }
 }
 let fail=0,min=1e4,time=0,passes=0;const errors=[];
 for(const mounted of [false,true])for(const dt of [.016,.04,.078])for(const [x,z] of cases){
   const p={x,z,mounted};
   const r={x:611.53,y:.004,z:1151.68},g={position:r,rotation:{y:-.72}};
   const q={g,speed:0,phase:0,panic:0};
   let i=0,t=0,dist=Math.hypot(x-r.x,z-r.z);
   for(;t<21&&i<path.length;t+=dt){
     const a=r.x,b=r.z;
     i=cross(q,dt,p,i,nav,street,mounted);
     assert(Math.hypot(a-r.x,b-r.z)<3.36*dt);
     assert(nav.clear(r.x,r.z,r.y,.29));
     dist=Math.min(dist,Math.hypot(r.x-p.x,r.z-p.z))
   }
   if(i!==path.length||dist<(mounted?.95:.66)){fail++;
     if(errors.length<37)errors.push([+mounted,dt,+x.toFixed(2),+z.toFixed(2),i,+r.x.toFixed(2),+r.z.toFixed(2),+dist.toFixed(2),q.via?'via':'no'].join(' '))}
   else{min=Math.min(min,dist);time=Math.max(time,t);passes++}
 }
 console.log('交错',passes,fail,'min',min.toFixed(2),'max',time.toFixed(2));
 assert.equal(fail,0,errors.join('\n'))
}
