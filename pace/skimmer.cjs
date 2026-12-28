'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=n=>fs.readFileSync(path.join(__dirname,'../campaign/'+n+'.js'),'utf8');
const {boat,net}=Function(file('paperboat')+'\n'+file('skimmer')+'\nreturn {boat:GardenPaperBoat,net:GardenSkimmer}')();
let paths=0,catches=0,fell=0,maxgap=0,maxJump=0;
for(const dt of [1/90,.025,.04,.064,.09]){
 for(let i=0;i<16;i++)for(const power of [0,1,2]){
    const s=net.newDay(),b=boat.make();
    let highest=0,first=null,old=null;
    function advance(secs,danger=false,away=false){
       for(let j=0;j*dt<secs-.00001;j++){
          const x=b.x,z=b.z,y=b.y,phase=b.phase;
          boat.tick(b,dt,!!power,power===2?12:3);
          net.step(s,b,dt,danger,away);
          if(phase==='basket'||b.phase==='basket'){
             const jump=Math.hypot(x-b.x,z-b.z,y-b.y);
             maxJump=Math.max(maxJump,jump);
             assert(jump<dt*2.88+.006,'捞起时突跳 '+[dt,jump]);
             highest=Math.max(highest,b.y);
             if(!first)first={x:b.x,z:b.z};
             if(phase==='basket'&&b.phase==='sail')fell++;
             if(s.work==='offer'){
                maxgap=Math.max(maxgap,boat.near(b,s));
                assert(Math.abs(b.y-s.y-.02)<.003);
                assert(boat.near(b,s)<.002);
                if(old)assert.equal(b.z,old.z);
                old={...b}
             }
          }
       }
    }
    advance(i*.93);assert.equal(s.tries,0);
    boat.slip(b);advance(1.69);
    for(let j=0;j<9&&b.phase==='sail';j++){
       boat.push(b,2013.46,208.52+(i%3-1)*.14);
       advance(.635)
    }
    paths++;
    if(s.tries!==1){
       console.log('没有捞到',dt,i,power,b.x,b.z,s.x,s.z);
       continue
    }
    catches++;
    if(i%5===0)advance(1.8,true);
    else if(i%5===1)advance(1.8,false,true);
    else{
       advance(5.2);assert.equal(s.work,'offer');
       assert(highest>1.01);assert(!boat.push(b,2014,206));
       assert(net.lower(s));assert(!net.lower(s));
       advance(1.8)
    }
    assert.equal(b.phase,'sail');assert(s.handed);
    advance(3.1);assert.equal(s.tries,1);
    assert(b.z<208.16,'重新入水应当离网')
 }
}
console.log('捞起、送回',catches,paths,fell,'网底偏差',maxgap,'帧间位移',maxJump);
assert.equal(catches,paths);
assert.equal(fell,paths);
