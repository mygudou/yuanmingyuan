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

// The footprint and the saddle are within the usual stopping distance but
// a short partition prevents direct access. Close the gap around the end.
for(const fps of rates){
  const dt=1/fps,horse={saddleY:1.36,g:{visible:true,parent:{visible:true}}},rider={g:{userData:{}}};
  const p={x:0,y:0,z:0,dir:0},free=(x,z)=>Math.abs(x)>1.7||z>-.6||z<-.95;
  const steed=make(T,{floor:()=>0,clear:free},{free},horse,rider,null,sound);
  steed.restore(p,'mounted');
  assert(steed.start(p,false,()=>{}));while(steed.motion)steed.animate(dt,p);
  p.x=steed.horse.x;p.z=-1.52;
  assert(!steed.near(p));steed.call();
  let elapsed=0;
  while(!steed.near(p)&&elapsed<4){
    const {x,z}=steed.horse;
    steed.follow(dt,p,false,false);
    assert(free(steed.horse.x,steed.horse.z));
    assert(Math.hypot(steed.horse.x-x,steed.horse.z-z)<=8.41*dt);
    elapsed+=dt
  }
  assert(steed.near(p),'short partition '+fps)
}
console.log(rates.length+' close calls across a partition passed');

// Turn back to aim down the same lane, with either side of an
// archway obstructed. A moving horse must remain reachable afterwards.
let attempts=0;
for(const fps of rates)for(const wall of [0,-1,1]){
 const p={x:0,y:0,z:0,dir:0,speed:0},dt=1/fps;
 const horse={g:{visible:true,parent:{visible:true}}},rider={g:{userData:{}}};
 const free=(x,z)=>wall*x<.7&&z<3.21;
 const steed=make(T,{floor:()=>0,clear:free},{free},horse,rider,null,sound);
 steed.restore(p,'follow');
 const h=steed.horse;
 const yaw=Math.atan2(h.x,-h.z);
 const side=()=>Math.abs(h.x*Math.cos(yaw)+h.z*Math.sin(yaw));
 assert.ok(steed.near(p)&&side()<.01);
 const view={yaw,aim:true,quiet:true,busy:false};
 const follow=()=>steed.follow(dt,p,false,true,false,1,view);
 for(let i=0;i<fps;i++){
   const x=h.x,z=h.z;follow();
   assert.ok(free(h.x,h.z));
   assert.ok(Math.hypot(h.x-x,h.z-z)<=dt*5.16)
 }
 assert.ok(side()>.7&&steed.near(p),[fps,wall,side()]);
 steed.call();follow();assert.ok(steed.near(p));
 assert.ok(steed.start(p,true,()=>{}));attempts++
}
console.log(attempts+' 次转身让路、避墙、唤回与上马通过');

// Stop directly against the saddle at a single-file opening. There
// is no lateral room here and no call, aim, or mount command.
for(const fps of rates){
 const p={x:0,y:0,z:0,dir:0,speed:0},h={g:{visible:true,parent:{visible:true}}};
 const free=(x,z)=>Math.abs(x-p.x)<.42&&Math.abs(z-p.z)<4;

 const nav={clear:free,floor:()=>0};
 const steed=make(T,nav,{free},h,{g:{userData:{}}},null,sound);
 const origin={x:0,y:0,z:0,dir:0,speed:0};steed.restore(origin,'follow');
 const horse=steed.horse;
 p.x=horse.x;p.z=horse.z-.37;
 for(let n=0;n<fps*1.3;n++){
   const x=horse.x,z=horse.z;
   steed.follow(1/fps,p,false,true,false,1,{yaw:0});
   assert.ok(free(horse.x,horse.z)&&horse.z>=p.z);
   assert.ok(Math.hypot(horse.x-x,horse.z-z)<=5.16/fps)
 }
 assert(horse.z-p.z>1.37,'move away when the player is against the saddle '+fps)
}
console.log(rates.length+' narrow bridge retreats passed');

// As the view swings back to the road the rider just crossed, leave
// part of a second to clear the saddle. A sweeping turn must not move
// the horse while the same view is swinging away from the road.
let sweeps=0;
for(const fps of rates)for(const sign of [-1,1]){
 const p={x:0,y:0,z:0,dir:0,speed:0},h={g:{visible:true,parent:{visible:true}}};
 const free=()=>true,dt=.46/fps;
 const steed=make(T,{floor:()=>0,clear:free},{free},h,{g:{userData:{}}},null,sound);
 steed.restore(p,'follow');
 const body=steed.horse,view={aim:true,yaw:0};
 Object.assign(body,{x:0,z:-5.32,dir:Math.PI});
 const turn=a=>{
   const {x,z}=body;view.yaw=sign*a;
   steed.follow(dt,p,false,true,false,1,view);
   assert.ok(Math.hypot(x-body.x,z-body.z)<=5.16*dt)
 };
 turn(.20);turn(.25);assert.equal(steed.status(p).yielding,false);
 for(let t=0;t<.19;t+=dt)turn(Math.max(.018,.80-6.4*t));
 assert.ok(sign*body.x<-.46,'saddle crossed the sight during turn '+[fps,sign,body.x]);
 sweeps++
}
console.log(sweeps+' 次左右回身，枣红提前让开瞄线通过');

// Leave the horse behind a blind bend. Waiting is not a second instance
// and whistling must not snap the horse through the fence or across water.
let posts=0,slowest=0;
for(const fps of rates)for(const hand of [-1,1])for(const width of [2,7,15])for(const length of [7,34,76]){
 const dt=1/fps,p={x:0,y:0,z:0,dir:0,speed:0},label=[fps,hand,width,length].join('/');
 const horse={g:{visible:true,parent:{visible:true}}},rider={g:{userData:{}}};
 const free=(x,z)=>Math.abs(x)>width||z>-3||z< -5;
 const steed=make(T,{floor:()=>0,clear:free},{free},horse,rider,null,sound);
 steed.restore(p,'follow');
 assert(steed.signal(p));
 const origin=steed.status(p);
 assert(origin.stationed&&origin.visible&&origin.owned);
 function walk(x,z){
    const n=Math.ceil(Math.hypot(p.x-x,p.z-z)/.255);
    for(let j=n;j>0;j--){
       p.x+=(x-p.x)/j;p.z+=(z-p.z)/j;steed.follow(dt,p,false,true);
       assert(free(p.x,p.z),label);
       assert.equal(steed.horse.x,origin.x);assert.equal(steed.horse.z,origin.z)
    }
 }
 walk(hand*(width+1.32),0);walk(p.x,-6);walk(.24,-6);walk(.24,-length);
 assert(!steed.standBy(p),label);
 assert.equal(steed.call(-1),false);
 for(let i=0;i<3*fps;i++)steed.follow(dt,p,false,true);
 assert(steed.stationed&&!steed.near(p)&&steed.horse.z===origin.z);
 assert(steed.call(.39));assert(!steed.stationed);
 let t=0,crossed=false;
 for(;t<38&&!steed.near(p);t+=dt){
    const {x,z}=steed.horse;
    steed.follow(dt,p,false,true);
    const q=steed.horse;
    if(q.z<-3&&q.z>-5)crossed=true;
    assert(free(q.x,q.z),label);
    assert(Math.hypot(q.x-x,q.z-z)<=8.401*dt,label)
 }
 assert(steed.near(p)&&crossed,label+' '+t);
 slowest=Math.max(slowest,t);posts++
}
console.log('留在拐角、拒绝第一次呼唤、绕障走回',posts,'最长',slowest.toFixed(2));

// The nearer ear leads for a beat. No extra motion on pause, an alarm
// cuts it short, and hovering over the reins cannot replay it in a loop.
const prick=vm.runInNewContext(fs.readFileSync(__dirname+'/../campaign/bridle.js','utf8')+'\nmakeGardenPrick');
let earsChecked=0;
for(const fps of rates)for(const side of [-1,1]){
 const test=prick();
 let peak=0,first=Infinity,last=0;
 for(let i=0;i<fps*5;i++){
   const t=i/fps;
   const q=test.tick(t,side*.7,true,false,false);
   assert(q*side>=0&&Math.abs(q)<=1);
   assert.equal(test.tick(t,-side,true,false,false),q);
   if(q){first=Math.min(first,t);last=t;peak=Math.max(peak,Math.abs(q))}
 }
 assert(first>=.075&&first<.16&&last>1.48&&last<1.59&&peak>.97);
 test.tick(6,0,false,true,false);
 test.tick(7,-side,true,false,false);
 assert(test.tick(7.31,-side,true,false,false)*side<-.97);
 assert.equal(test.tick(7.32,-side,true,false,true),0);
 assert.equal(test.tick(7.63,-side,true,false,false),0);
 test.clear();test.listen(9,side);
 assert(test.tick(9.31,0,false,true,false)*side>.97);
 test.clear();assert.equal(test.turn,0);
 earsChecked++
}
console.log('桥头听脚步，单耳回转、安静与受惊',earsChecked)
