'use strict';
// Track the elbow, landing and change of hands on the same clock.
// Walk the actual foot controller on the two outside posts and the
// patrol, including a player who gets between the two men.
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=['patrol','streets','knocker'].map(file=>fs.readFileSync(__dirname+'/../campaign/'+file+'.js','utf8')).join('\n');
const [build,patrol,desk]=new Function(src+'\nreturn [makeStreets,GardenPatrol,GardenKnocker]')();
const {hypot,abs,max,min,sin,cos,atan2}=Math;
const delta=a=>atan2(sin(a),cos(a));
const T={Group:class{}};
const first={x:681.47,z:1174.73};
let falls=0,visits=0,held=0,frames=0,peak=0,worst=0;
const from=[[664.59,1185],[673.41,1185],[667,1180],[671.3,1180],[664.94,1185.02],[673.27,1184.92]];
const flags=(i,x,z)=>({number:i%3*2,x,y:.045,z,dir:0,departure:1,withdrewWith:100,
        hp:0,die:0,disarmed:true,move:0,pace:0,strafe:0,blocked:0,side:i===0?1:-1});
for(const dt of [.016,.04,.064,.091]){
   let before=desk.tumble(0),hit=false,land=0,rise=0;
   for(let n=1;n*dt<2.67;n++){
      const q=desk.tumble(n*dt);
      if(!hit&&!q.land){assert(q.high<=before.high);assert.equal(q.roll,0)}
      if(!hit&&q.land){hit=true;land=n*dt;falls++}
      assert(!hit||q.land);assert(q.high>=.068-1e-7);
      if(hit)rise=max(rise,q.high-.068);
      assert(q.roll>=before.roll);before=q
   }
   assert(land>=.65&&land<.65+dt+.02);
   assert(before.high===.068&&before.roll===1&&rise<.09&&rise>.046);
   for(let k=0;k<from.length;k++)for(const issue of ['clear','mate','doorstep','move']){
      const e=flags(k,...from[k]),q=desk.toSleeve(e);
      assert(q);
      const [u,w]=q.points.at(-1);
      const nav={floor:()=>.045,line:()=>true,clear:(x,z)=>x>642&&x<697&&z>1168&&z<1203};
      const world=build(T,{add(){}},nav);
      const box=(x,z,a,b)=>world.place({x,y:.741,z,w:a,d:b,h:.74,c:1,s:0});
      for(const s of [-1,1]){
         box(669+s*4.48,1185.98,.58,.41);box(669+s*3.55,1185.98,.34,.38)
      }
      box(first.x,first.z,.277,.244);box(first.x-.476,first.z+.611,.185,.31);
      const p={x:669,z:1194,y:.045};
      const others=[e];
      if(issue==='mate')others.push({x:(e.x+u)*.5,z:(e.z+w)*.5+.9,hp:100,number:20});
      const close=issue==='doorstep'||issue==='move';
      const len=t=>hypot(e.x-t.x,e.z-t.z);
      let now=2.13,mind=1000,done=false,stopped=false,path=0;
      const walk=(a,x,z,v,h,r)=>patrol.walk(a,x,z,v,h,nav,world,others,p,r,now);
      for(let it=0;it*dt<18;it++){
         if(close&&now<13){p.x=u;p.z=w+(issue==='move'?.51*sin(now*2.8):0)}
         else{p.x=669;p.z=1194}
         const a=e.x,b=e.z;
         now+=dt;
         done=desk.approach(e,q,dt,walk,p);
         const d=hypot(e.x-a,e.z-b);
         assert(d<3*dt+1e-6);
         if(d>.00001)peak=max(peak,abs(delta(atan2(e.x-a,e.z-b)-e.dir)));
         if(close&&now<12.9){
            assert(!done);if(d<.001&&hypot(e.x-u,e.z-w)<1.72)stopped=true;
         }
         if(issue==='mate')assert(len(others[1])>.8499);
         path+=d;frames++;mind=min(mind,len(first));
         if(done)break
      }
      const note=[dt,k,issue,now,e.x,e.z,q.at,q.look,stopped,path];
      assert(done&&hypot(e.x-u,e.z-w)<.075&&mind>.538&&
        abs(delta(e.dir+.861))<.119&&e.move===0,JSON.stringify(note));
      if(close){
         assert(stopped,JSON.stringify(note));held++;
      }
      const direct=hypot(from[k][0]-u,from[k][1]-w);
      worst=max(worst,path-direct);visits++
   }
}
assert(peak<.202&&worst<4.1,[peak,worst].join('/'));
const e=flags(0,...from[0]);
for(const change of [{disarmed:false},{retired:true},{departure:null},{number:25},{die:3},{z:1121}]){
   assert.equal(desk.toSleeve({...e,...change}),null)
}
assert.equal(desk.number({disarmed:[2,4],fallen:[2]}),undefined,'牺牲的人不能换成另一个人来赴约');
console.log('梆子落地',falls,'走到冯六身边',visits,'玩家占位先停步',held,'帧',frames,'脚步偏角最大',peak.toFixed(3),'弯路最长',worst.toFixed(2));
