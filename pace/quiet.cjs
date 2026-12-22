'use strict';
// The exact same recorder is embedded in the browser driver.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const pilot=fs.readFileSync(path.join(__dirname,'pilot.js'),'utf8');
const road=vm.runInNewContext(pilot.slice(pilot.indexOf('function makeRoadClock()'),pilot.indexOf('// End of road clock.'))+'\nmakeRoadClock',Object.create(null));
for(const dt of [.016,.04,.078]){
 const {frame,chapters}=road();
 const s={index:95,chapter:13,leg:0,step:400};
 function play(count,kind='walking'){
   for(let i=0;i<count;i++){
     s.step+=+(i%40===0);frame(s,'footMeters',1.4);frame(s,'loading',dt);frame(s,kind,dt)
   }
 }
 s.trailChoice=true;
 const n=Math.ceil(37/dt);
 play(n);s.index++;s.trailChoice=false;play(n,'riding');
 assert.ok(chapters[0].max>=74-1e-7);
 assert.equal(chapters[0].breaks,1);
 frame(s,'interact',dt);
 play(n);s.waysideVisit={invited:true};play(2*n+1);
 assert.equal(chapters[0].causes.halt,1);
 assert.ok(Math.abs(chapters[0].max-(2*n+1)*dt)<.0001);
 frame(s,'arrival',dt);
 s.waysideVisit=null;s.chapter=14;s.crossing={turn:0,guard:0};
 for(let i=1;i<=4;i++){
   play(n,'rowing');s.crossing.turn=1;s.crossing.guard=i;play(4,'rowing');s.crossing.turn=0
 }
 assert.equal(chapters[1].breaks,4);
 assert.ok(Math.abs(chapters[1].max-(n+4)*dt)<.0001);
 assert.ok(Math.abs(chapters[1].travel-(n+4)*4*dt)<.0001)
}
console.log('沿路空段 · 三档步长下跨路点、跨任务、同一提示去重、过境与四轮岸哨通过')
