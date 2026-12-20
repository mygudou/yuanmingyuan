// Standalone motion tests. The player vaults clear of a fence
// and leaves the horse on its original side. The horse must run around it.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=['guide','steed'].map(name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8')).join('\n');
const make=vm.runInNewContext(source+'\nmakeStorySteed',{performance});
const T={Vector3:class{}},sound={hoof(){},play(){}};
let count=0,maxTime=0;
const rates=[180,144,120,100,90,80,75,60,45,40,36,30,25,20,12.5];
const widths=[.4,1.4,2,2.4,3,3.4,4,4.8,6,7,8,10,12,14,16];
for(const fps of rates)for(const width of widths){
 const dt=1/fps;
 const p={x:0,y:0,z:0,dir:0,speed:0};
 const free=(x,z)=>Math.abs(x)>width/2||z>-3||z< -4;
 const horse={saddleY:1.36,g:{visible:true,parent:{visible:true}}},rider={g:{userData:{}}};
 const steed=make(T,{floor:()=>0,clear:free},{free},horse,rider,null,sound);
 const scenario=fps+' fps, obstacle width '+width;
 function change(mount){
   let seated;
   assert(steed.start(p,mount,on=>{seated=on}),scenario);
   assert.equal(steed.start(p,mount,()=>{}),false,scenario);
   let t=0;
   for(;t<3&&steed.motion;t+=dt)steed.animate(dt,p);
   assert(t>=1&&t<3,scenario);
   assert.equal(seated,mount,scenario);
 }
 steed.restore(p,'mounted');change(false);
 p.z=-8;
 assert(!steed.near(p),scenario);
 assert.equal(steed.start(p,true,()=>{}),false,scenario);
 steed.call();
 let t=0;
 for(;t<5&&!steed.near(p);t+=dt){
  const {x,z}=steed.horse;
  steed.follow(dt,p,false,false);
  const h=steed.status(p);
  assert(h.visible&&h.owned&&h.phase!=='mounted',scenario);
  assert(free(h.x,h.z),scenario);
  assert(Math.hypot(h.x-x,h.z-z)<=8.41*dt,scenario)
 }
 assert(steed.near(p),'blocked after 5 seconds, '+scenario);
 change(true);
 maxTime=Math.max(maxTime,t);count++;
}
console.log(count+' fence approaches passed, slowest '+maxTime.toFixed(2)+' s');
