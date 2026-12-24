'use strict';
// The guard saw a face while reloading. He may make one move toward
// safety, even if the player leaves. No target steering behind the wood.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const load=k=>fs.readFileSync(__dirname+'/../campaign/'+k+'.js','utf8');
const {street,patrol,pose}=vm.runInNewContext(['streets','patrol','actors'].map(load).join('\n')+
 '\n;({street:makeStreets,patrol:GardenPatrol,pose:gardenGuardStance(true)})');
const {cos,sin,PI,hypot,abs}=Math;
const cases=['open','late','smoke','lost','screen','still','loaded','near','back','far','slope','arch','friend','busy','cross','occupied','lostRoom','turn','impact','change','step'];
let total=0,turns=0,moves=0,cover=0,dropped=0,most=0,maxYaw=0,stood=0;
for(let j=0;j<12;j++)for(const side of [1,-1])for(const dt of [1/60,.04,.064])for(const why of cases){
   const theta=PI*j/6,c=cos(theta),s=sin(theta),h=1.47;
   const at=(u,z,height=0)=>({x:45+u*side*c+z*s,y:h+height,z:78+z*c-u*side*s});
   const raised=why==='slope',clear=why!=='step';
   const nav={floor:()=>h+(raised?.198:0),line:()=>clear,clear:()=>true};
   const world=street({Group:class{}},{add(){}},nav,[],{step:()=>why!=='arch'});
   const o={...at(0,0,.78),s,c,w:.58,d:.41,h:.81,rack:{y:h,raised:true}};
   const q={...at(0,0),parts:[o],side,c,s,hide:at(-.07,-.98),px:at(-.98,-.98).x,pz:at(-.98,-.98).z};
   const post={q,opened:false,returning:false,shots:1,chip:why==='impact',hidden:0};
   const e={...at(-.26,-.98),street:post,dir:theta+side*.37,idx:1,hp:100,alarm:why!=='still',cover:1,
      reload:why==='loaded'?7.46:6.19,knee:1,kneeDepth:1,move:0,blocked:0,fire:0,warning:0,stun:0};
   let p=why==='screen'?at(0,12,1.615):why==='far'?at(-11,26,1.615):why==='near'?at(-2,4.3,1.615):
       why==='back'?at(9,1.1,1.615):at(-6.28,10.4,1.615);
   const team=[e];
   if(why==='friend')team.push({...at(1.56,-.98),hp:1});
   if(why==='busy')team.push({...at(4,4),hp:1,street:{shelter:{to:at(.56,-.98)}}});
   if(why==='occupied')team.push({...at(3,4),hp:1,bound:at(.61,-.98)});
   if(why==='cross')team.push({...at(.52,-3.6),hp:1,sighted:at(.52,3),warning:.24});
   world.place(o);world.frames.push(q);
   let time=0,looks=0,n=0,first=null,firstMoved=null,clipped=false,switched=false,done=false;
   const visible=(p,man)=>{
      const b={...man,y:man.y+1.05};
      return world.reach(p,b,1)>.99
   };
   const see=()=>{
      assert(e.alarm);
      if(why==='smoke'||why==='lost'&&looks>=1||why==='late'&&time<1.34)return null;
      if(!visible(p,e))return null;
      looks++;return p.y
   };
   const walk=(a,x,z,speed,dt,d)=>patrol.walk(a,x,z,speed,dt,nav,world,team,p,d,time);
   const expected=['open','late','lostRoom','turn','change'].includes(why);
   for(let k=0;k*dt<(why==='loaded'?1.35:4.87);k++){
      const old={...e},before=post.shelter;time+=dt;
      assert(world.update(e,dt,p,team,time,walk,see),why);
      pose.drill(e,post.shelter?0:1-e.reload/7.5,dt);
      assert(e.street&&!e.strafe&&!e.warning&&!e.clear&&e.reload>0,why);
      const d=hypot(e.x-old.x,e.z-old.z);
      if(post.shelter||before){
         assert.equal(e.reload,old.reload);
         if(!first){
           assert(post.shelter&&!post.shelter.walking&&post.study===0);
           first=post.shelter.to;assert(time>.56);
           assert(looks*dt>=.44);
           if(why==='turn'||why==='change'){p=at(4.3,11,1.58);switched=true}
           if(why==='lostRoom')team.push({...first,hp:1})
         }
         if(post.shelter){
            assert.equal(post.shelter.to,first);assert(!done);
            if(!post.shelter.walking)stood++
         }
         if(!post.shelter)done=true
      }
      if(d>.00001){
         if(firstMoved==null){firstMoved=time;turns++}
         assert(first&&e.knee<.067&&d<=dt*1.72);
         const a=abs(Math.atan2(sin(Math.atan2(e.x-old.x,e.z-old.z)-e.dir),cos(Math.atan2(e.x-old.x,e.z-old.z)-e.dir)));
         assert(a<.205);maxYaw=Math.max(maxYaw,a);
         n++;moves++;
         if(why==='change'&&!clipped&&n>2){team.push({...first,hp:1});clipped=true}
      }
   }
   assert.equal(!!first,expected,why+' 反应错误 '+JSON.stringify([side,j,dt,e.x,e.z,looks]));
   if(expected){
      assert(done&&post.averted);
      if(why==='lostRoom'||why==='change'){assert(!n||clipped);dropped++}
      else{
         assert(n&&hypot(e.x-first.x,e.z-first.z)<=.05);
         if(!switched)assert(!visible(p,e),'仍在木板外');
         cover++
      }
   }else assert.equal(n,0);
   most=Math.max(most,n);total++
}
console.log('回身避开',total,'组，确认后转身',turns,'起身',stood,'帧，行走',moves,'帧，方向最大偏差',+(maxYaw*180/PI).toFixed(2),'度，入掩体',cover,'有人挡路停下',dropped)
