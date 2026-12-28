'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=f=>fs.readFileSync(path.join(__dirname,'../campaign/'+f+'.js'),'utf8');
const [B,H,W]=Function(source('paperboat')+source('skimmer')+';return [GardenPaperBoat,GardenSkimmer,GardenHalfDay]')();
const {PI,max,min,abs,hypot,cos,sin}=Math;
let paths=0,steps=0,yielded=0,came=0,creep=0,peak=0;
for(let i=0;i<28;i++)for(const dt of [1/90,.025,.04,.064,.09])for(const invited of [false,true]){
 const w=W.ready(),s=H.newDay(),b=B.make();
 const close={x:2010.348,z:204},p=i%7===1?{...W.lookout}:i%7===2?{x:2010.53,z:207}:close;
 const horse=i%7===3?{x:2009.978,z:207.3}:i%7===4?{x:2008.814,z:210.1}:null;
 const info={invited,p,horse,allow:q=>q.x<B.curve(q.z)-.56&&q.x>2001&&q.z>198};
 for(let k=0;k<4+i*8;k++)H.step(s,b,dt);
 function test(time,danger=false){
   for(let j=0;j*dt<time;j++){
      const x=w.x,z=w.z,dir=w.dir;
      info.alarm=danger;
      if(w.mode!=='rod'||danger||invited)W.park(s,dt);
      else H.step(s,b,dt);
      W.step(w,s,dt,info);
      const dx=w.x-x,dz=w.z-z,gap=hypot(dx,dz);
      const off=abs(cos(w.dir)*dx-sin(w.dir)*dz);
      creep=max(creep,off);peak=max(peak,gap/dt);steps++;
      if(gap){
         assert.equal(w.grip,0);
         assert(off<.00001&&sin(w.dir)*dx+cos(w.dir)*dz>0,'横移 '+[i,w.dir,dx,dz]);
         assert(gap<dt*3.43);
         assert(info.allow(w),'走进栏杆');
         assert(B.near(w,info.p)>.645||B.near(w,info.p)>=B.near({x,z},info.p),'穿过顺子');
         if(info.horse)assert(B.near(w,info.horse)>1.149||B.near(w,info.horse)>=B.near({x,z},info.horse))
      }
   }
 }
 test(4.9,true);
 if(B.near(w,W.refuge)<.054)yielded++;
 // When someone or the horse briefly blocked the path, leave it
 // open for the next pass. No strike or reload is needed to resume.
 if(i%7!==1)info.p=close;
 info.horse=null;
 test(16.8);
 if(invited&&w.mode==='watch'||!invited&&w.mode==='rod')came++;
 else if(paths<40)console.log('stalled',i,dt,invited,w.mode,w.x,w.z,w.cross);
 paths++
}
console.log('池边让路与捞网',paths,steps,'避开',yielded,'归位',came,'横向',creep,'最快',peak);
assert(came===paths);
assert.equal(yielded,paths);
