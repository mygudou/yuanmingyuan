'use strict';
// Smoke can separate two guards who were watching the same doorway.
// Only acknowledge a move that really happened. Never turn or walk
// either body to fit the line. Never ask where the rider went.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/../campaign/filecover.js','utf8');
const make=Function(src+';return makeFileCover')();
const {sin,cos,PI,abs}=Math;
let frames=0,calls=0,count=0;
for(const dt of [1/144,1/60,.041,.064,.079])for(const k of [-3,-2,-1,0,1,2,3]){
   const dir=k*PI/4,fx=cos(dir),fz=sin(dir);
   function run(kind){
      count++;
      const cover=make();
      const soldier=(n,i,stage)=>({
         number:n,x:644+fx*i,z:1201-fz*i,dir,dist:14,
         trace:{stage,start:11,mark:{x:644+fz*14,z:1201+fx*14}},
         hp:90,clear:false,move:0,stepPace:0,trigger:1.8
      });
      const lead=soldier(4,0,'listen'),man=soldier(0,3,'guard'),third=soldier(2,-7.3,'guard');
      const team=[third,lead,man];
      if(kind==='alone')team.splice(0,3,lead);
      if(kind==='other')for(const e of [man,third])e.trace.start-=.36;
      if(kind==='fall')man.hp=0;
      if(kind==='busy')lead.reload=.9;
      if(kind==='distance')man.dist=39;
      const mark=(e,l)=>l===e.trace.mark&&kind!=='no cloud'&&!(kind==='far'&&e===lead);
      const sight=()=>kind!=='wall';
      cover.powder(lead,team,11,mark,sight);
      const words=[];
      let jaw=0,answer=0,glance=0;
      for(let i=0;i*dt<=3.1;i++){
         frames++;
         const t=i*dt,now=11+t;
         if(t>.37&&lead.trace){
            lead.trace.stage='round';
            if(kind!=='blocked'){
               lead.stepPace=1.74;
               lead.stepTime=kind==='old step'?11:now
            }
         }
         if(t>.86){
            if(kind==='seen')lead.clear=true;
            if(kind==='stun')man.stun=.4;
            if(kind==='took rifle')man.disarmed=true;
            if(kind==='new sound')lead.trace={...lead.trace};
            if(kind==='reset')cover.reset()
         }
         const heard=()=>kind==='interrupted'||(kind==='late'&&t<.32)||words.length&&now-words.at(-1).time<1.24;
         const say=(e,reply,from)=>{
            assert.equal(e.trace,from);assert(!heard());
            assert.equal(e,reply?lead:kind==='fall'?third:man);
            if(reply)assert.equal(e.stepTime,now);
            words.push({time:now,reply});calls++
         };
         cover.tick(team,null,now,dt,sight,()=>false,say);
         cover.overSmoke(team,now,dt,heard,say);
         jaw=Math.max(jaw,man.callJaw||0,third.callJaw||0);
         answer=Math.max(answer,lead.callJaw||0);
         glance=Math.max(glance,abs(man.callYaw||0),abs(third.callYaw||0));
         for(const actor of team){
            assert.equal(actor.dir,dir);assert.equal(actor.trigger,1.8);assert.equal(actor.move,0)
         }
      }
      const none=['alone','other','wall','no cloud','far','busy','distance','interrupted'];
      const both=['open','late','fall'];
      assert.equal(words.length,none.includes(kind)?0:both.includes(kind)?2:1,kind);
      if(!words.length){assert.equal(jaw+answer+glance,0);return}
      assert(jaw>.7&&!words[0].reply,kind);
      if(words.length===2){
         assert(answer>.7&&words[1].reply&&words[1].time-words[0].time>=1.29);
         assert(glance>.29&&glance<=.64);
      }else assert.equal(answer,0)
   }
   for(const k of ['open','alone','other','wall','no cloud','far','fall','busy','distance','blocked',
      'old step','seen','stun','took rifle','new sound','reset','interrupted','late'])run(k)
}
console.log('烟边的喊声、迈步才答、视线恢复和中断',count,'组',frames,'帧',calls,'句');
