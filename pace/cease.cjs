'use strict';
// Exercise the real stand-down, order, warning and final muzzle check.
// A surrendered man can still be standing across either file at a
// checkpoint. A body on the ground or a retired actor cannot block it.
const assert=require('node:assert/strict');
const file=k=>require('node:fs').readFileSync(__dirname+'/../'+k,'utf8');
const patrol=new Function(file('campaign/patrol.js')+';return GardenPatrol')();
// Only the arithmetic used in launch(). No meshes or graphics context.
const T={Vector3:class{
 constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}
 copy(a){this.x=a.x;this.y=a.y;this.z=a.z;return this}
 clone(){return new T.Vector3().copy(this)}
 distanceTo(o){return Math.hypot(this.x-o.x,this.y-o.y,this.z-o.z)}
 sub(o){return this.addScaledVector(o,-1)}
 addScaledVector(a,k){this.x+=k*a.x;this.y+=k*a.y;this.z+=k*a.z;return this}
 normalize(){const k=Math.hypot(this.x,this.y,this.z);this.x/=k;this.y/=k;this.z/=k;return this}
}};
const src=file('campaign/campaign.js');
function read(start,end){
 const i=src.indexOf(' function '+start+'('),j=src.indexOf(end,i+2);
 assert(i>0&&j>i,start);return src.slice(i,j)
}
const simulate=new Function('T','GardenPatrol','trial','angle','difficulty',`
 'use strict';
 const {atan2,cos,sin,abs,hypot,min,max}=Math,norm=a=>atan2(sin(a),cos(a));
 const spot=(forward,side=0,y=0)=>({x:669+sin(angle)*forward+cos(angle)*side,
      z:1185+cos(angle)*forward-sin(angle)*side,y});
 const pt=(...a)=>new T.Vector3(...a),point=(x,y=1.46,side=0)=>pt().copy(spot(x,side,y));
 const rear=trial==='previous',care=trial==='helper';
 const p=spot(17),eye=()=>1.66,yaw=0,task={watch:true};
 let clock=0,lastVolley=-50;
 const no=()=>{},index=0,ride=false,melee=false;
 const comrade={end:no},relief={finish:no,remember:no},GardenMercy={cancel:no},ear={play:no};
 const GardenEvasion={escaped:()=>false},options={difficulty};
 const vfx={blocked:()=>false},canSee=()=>true,clearShot=()=>true,frighten=no,actors={shot:no};
 const chest=e=>e.y+1.24,rounds=[],shotReach=()=>100;
 const arrived=false,firstFile=()=>true,warningTime=()=>1.52,fileCover={preferred:()=>false};
 const sightPicture=()=>point(17),random=()=>.5;
 const e={...spot(0),hp:100,idx:0,number:0,clear:true,alarm:true,warning:.06,trigger:.06,side:1,
    dir:angle,dist:17,move:0,unit:{muzzle:()=>point(.84)},sighted:point(17)};
 const other={...spot(8),idx:1,number:2,hp:74,side:1,unit:{root:{visible:true}},die:0};
 other.giver=care;
 const keeper={target:care?other:null};
 const mates=[other],foes=rear||care?[e]:[e,other],rearGuard=rear?mates:[];
 ${read('standDown',' function wander(')}
 ${read('acrossTheLine',' function surfaceMark(')}
 ${read('lowerGun',' // The short interval')}
 ${read('dressLine',' // A musket cannot')}
 ${read('fireLine',' // A close shot')}
 other.disarmed=true;
 standDown(other,false);
 if(trial==='above')other.y+=2.14;
 if(trial==='behind')Object.assign(other,spot(20));
 if(trial==='gone')other.die=3;
 if(trial==='hidden')other.unit.root.visible=false;
 if(trial==='retired')other.retired=true;
 if(trial==='out')Object.assign(other,spot(8,.73));
 if(trial==='dead'){other.departure=null;other.withdrewWith=0}
 if(trial==='never')other.approach='waiting';
 if(trial==='muzzle'){
    e.warning=0;
    return {launch,point,e,other,rounds}
 }
 return {e,other,rounds,spot,
   next(dt){
      clock+=dt;e.trigger-=dt;
      fireLine();
      return clock
   }}
`);
let runs=0,holds=0,long=0,short=0;
for(const dt of [.016,.04,.064,.078])for(const level of [0,1,2])
for(let i=0;i<12;i++)for(const trial of ['hands','previous','helper','long','above','behind','gone','hidden','out','retired','dead','never','muzzle']){
 const {e,other,rounds,next,spot,point,launch}=simulate(T,patrol,trial,i*Math.PI/6,level);
 assert(other.disarmed&&!other.hp);
 if(trial!=='dead')assert(other.withdrewWith===74&&other.departure===0);
 if(trial==='muzzle'){
   assert(!launch(e,point(.84),point(17)));
   assert(!rounds.length);
   other.die=3;
   assert(launch(e,point(.84),point(17)));assert.equal(rounds.length,1);
   continue
 }
 const block=['hands','previous','helper','long'].includes(trial);
 let now=0,released=0,wait=false;
 const leave=trial==='long'?1.82:.84;
 for(let n=0;n*dt<6&&!rounds.length;n++){
    if(block&&now>=leave){
       if(!released)released=now;
       const dx=Math.min(2,.75+(now-leave)*2.4);
       Object.assign(other,spot(8,dx))
    }
    now=next(dt);
    if(block&&!released){
       assert(!rounds.length&&!e.reload&&!e.sighted);
       if(e.waitForLane){wait=true;assert.equal(e.waitForLane.who,2)}
       else{
          assert(e.checkLane?.empty&&e.checkLane.who===2);
          assert.equal(!!e.checkLane.care,trial==='helper');
          assert(e.warning>=[1.12,.92,.47][level]);
          assert(patrol.fileLift(e,now)<.15)
       }
       holds++
    }
 }
 assert.equal(rounds.length,1,[trial,i,dt,level]);
 if(block){
   if(trial==='long'){assert(wait&&now-released>1.29);long++}
   else{assert(!wait&&now-released>=[1.12,.92,.47][level]-1e-7);short++}
 }else assert(now<.16,trial);
 assert(e.reload===7.5&&e.fire===1);
 runs++
}
console.log('放下枪后过火线',runs,'组，暂缓',holds,'帧，短让',short,'次，收枪再举',long,'次，换岗前后、不同高度和真实枪口通过');
