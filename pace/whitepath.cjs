'use strict';
// Route movement uses the two physical points at each corner. Test turns
// near the bridge as well as simple roads, blocked shoulders and a delay
// in combat. Movement and recognition use the game's actual functions.
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../campaign/palaceseek.js','utf8');
const {make,meet}=new Function(src.slice(0,src.indexOf('function makePalaceSeek('))+
 'return {make:gardenWhiteTrail,meet:gardenWhiteMeeting}')();
const {sin,cos,max,min,abs,PI,hypot}=Math;
const rates=[12.5,15,20,24,30,40,60,90,120,144,180];
let trials=0,samples=0,worst=0,trot=0,stops=0;
function travel(dt,side,corner){
 const from=9.28,total=56.52,first=19.19,last=32.71;
 const start={d:from,g:{rotation:{y:side*PI/2}}};
 const pos={x:-side*2.17,y:0,z:from,set(x,y,z){Object.assign(this,{x,y,z})}};
 const at=n=>{
   const one=n<=first,two=n>first&&n<=last;
   const a=one?0:two?corner:0;
   return {x:max(0,min(n,last)-first)*sin(corner),
     z:min(n,first)+max(0,min(n,last)-first)*cos(corner)+max(0,n-last),
     dx:sin(a),dz:cos(a)}
 };
 let deny=false;
 const route=make(start,total,at,[0,first,last,total],()=>deny?null:0);
 const s={progress:from-4,p:at(from-4),speed:0,combat:false};
 function go(lead=true,limit){
   const {x,z}=pos,h=route.heading,m=route.distance;
   const motion=route.walk(dt,pos,s,lead,limit),u=pos.x-x,v=pos.z-z;
   assert(route.distance>=m&&route.distance<=total-2+.001);
   const distance=hypot(u,v);
   const e=abs(u*cos(route.heading)-v*sin(route.heading));
   assert(e<1e-9&&u*sin(route.heading)+v*cos(route.heading)>=-1e-9);
   worst=max(worst,e);samples++;
   assert(abs(route.heading-h)<=dt*(lead?2.32:3.48)+1e-8);
   assert(distance<=dt*(lead?9.1:7.9)+1e-9);
   if(distance>0)assert.equal(motion,'walk');
   if(deny)assert(distance===0&&route.distance===m);
   return motion
 }
 deny=true;
 for(let n=0;n<1.4;n+=dt)go();
 deny=false;
 for(let n=0;n<6;n+=dt)go();
 assert(route.waiting&&route.distance-s.progress>=9.76&&route.distance-s.progress<10.15,'keep close '+JSON.stringify({dt,side,corner,d:route.distance,m:s.progress,dir:route.heading,x:pos.x,z:pos.z,v:route.speed}));
 const before=route.distance;
 for(let n=0;n<3.4;n+=dt)go();
 assert.equal(route.distance,before);
 s.combat=true;s.progress=before-4;s.p=at(s.progress);
 for(let n=0;n<3;n+=dt)go();
 assert.equal(route.distance,before);
 s.combat=false;stops++;
 for(let n=0;n<49;n+=dt){
    s.speed=n<3?5.2:2.45;
    s.progress=min(route.distance-2,s.progress+dt*s.speed);s.p=at(s.progress);
    const mode=go();
    trot=max(trot,route.speed);
    if(mode==='end')break
 }
 assert(total-2-route.distance<=.025,'finish '+JSON.stringify({corner,side,dt,d:route.distance}));
 assert(hypot(pos.x-at(total-2).x,pos.z-at(total-2).z)<.045);
 trials++
}
for(const rate of rates)for(const side of [1,-1])for(const turn of [0,.15,-.23,.8,-1.56,1.85,2.42])travel(1/rate,side,turn);
console.log('白马带路',trials,'条折路，停下等候',stops,'次，采样',samples,'横移',worst,'峰值',trot);
let matches=0;
for(const fps of rates)for(const style of ['crouch','still','call','ride','wall','fire','interrupt','step','smoke','busy','back','late','escape','walk','trot','rideBy','rush','close']){
 const dt=1/fps,s={clock:20,shot:0,ride:['call','ride','wall','fire','interrupt','smoke','busy','late','trot','rideBy','rush','close'].includes(style),
   crouch:style==='crouch',speed:({step:4.86,walk:2.93,trot:4.37,rideBy:4.37,rush:7.5,close:4.37})[style]||0,air:false,ads:0,busy:style==='busy',smoke:style==='smoke'};
 const tick=meet();
 const d=style==='close'?2.87:['trot','rideBy','rush'].includes(style)?4.63:s.ride?13:4;
 const contact=()=>tick(dt,s,d,style!=='wall',style!=='back',true);
 let result;
 for(let j=0;j<fps*4;j++){
    s.clock=20+j*dt;
    if(j===Math.round(fps)&&['walk','trot'].includes(style))s.speed=0;
    if(style==='trot'&&j===Math.round(fps))s.bayVoice=s.clock;
    if(j===1&&s.ride&&style!=='ride'&&style!=='trot')s.bayVoice=s.clock-(style==='late'?3:0);
    if(j===4&&['fire','escape'].includes(style))s.shot++;
    s.combat=style==='interrupt'&&j===5;
    result=contact();if(result.next)break
 }
 const win=['crouch','still','call','walk','trot'].includes(style);
 if(win){
    assert.equal(result.next,'lead',style);assert(result.reward&&!result.cover);
    const earliest=style==='walk'?Math.round(fps)*dt+1.46:style==='trot'?Math.round(fps)*dt+.73:style==='call'?.73:style==='still'?1.46:.84;
    assert(s.clock-20>=earliest-dt-.001&&s.clock-20<=earliest+dt+.001)
 }else if(['step','fire','escape','rush','close'].includes(style)){
    assert.equal(result.next,'bolt',style);assert(!result.reward);
    s.shot++;assert.equal(contact().next,'gone')
 }else assert(!result.next,style);
 matches++
}
console.log('白马认人和受惊',matches,'组。蹲行、空手站定、马嘶、隔墙、移动、射击、交战、烟和重试')
