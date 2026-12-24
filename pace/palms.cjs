'use strict';
// A nearby shout can draw the listener's attention. It cannot replace
// a sight line to the palm or recall a shot that has already been aimed.
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=engine=>{
 const src=['streets','combatfx','comrade','mercy'].map(n=>fs.readFileSync(__dirname+'/../campaign/'+n+'.js','utf8')).join('\n');
 const {streets,smoke,aid,mercy,wait}=new Function(src+'\nreturn {streets:makeStreets,smoke:makeGardenSmoke,aid:makeGardenComrade,mercy:GardenMercy,wait:makeGardenIntercession}')();
 const {PI,sin,cos}=Math,T={Group:engine.Group,Vector3:engine.Vector3};
 let cases=0;
 for(const dt of [1/60,.04,.095,.123])for(let j=0;j<8;j++){
   const r=j*PI/4,s=sin(r),c=cos(r),y=j%2?4.3:.02;
   const site=(d,h=0)=>new T.Vector3(5.8+d*s,y+h,18.21+d*c);
   for(const kind of ['open','calling','partial','wall','fog','behind','far','locked','silent','hidden','gone','interrupted']){
      const wood=streets(T,new T.Group(),engine.nav),cloud=smoke();
      const loc=site(kind==='far'?16.9:8.35);
      const caller={...loc,idx:2,disarmed:true,die:0,hp:0,departure:12,
         unit:{worldContact(q){const {x,z}=q;return q.set(loc.x+c*x+s*z,y+q.y,loc.z+c*z-s*x)}}};
      const listener={...site(0),idx:j%2,dir:r+(kind==='behind'?PI:j%2?-2.08:1.68),hp:100,alarm:kind!=='silent'};
      if(kind==='locked'){listener.sighted={};listener.warning=.16;listener.trigger=.16}
      if(kind==='calling'){listener.warning=1.02;listener.trigger=1.02}
      if(kind==='partial'||kind==='wall'){
         const h=kind==='partial'?.64:1.15;
         wood.place({...site(4,h),w:1.54,h,d:.29,s,c})
      }
      if(kind==='fog'){cloud.cast(site(4));cloud.tick(.58)}

      // The first call comes before the soldier has handed over his
      // gun. Reuse the same board, smoke and sight line as the later
      // two-handed signal. Test the raised off hand alone.
      {
         const a={...loc,unit:caller.unit,alarm:true,hp:100,dir:r,number:4,
            clear:true,fired:11,reload:6.42,cover:.14,side:1,knee:.2};
         const b={...listener,number:0,dist:7.29},crew=[a,b],voices=[];
         const point=(...coords)=>new T.Vector3(...coords);
         const signal=wait(point,(eye,tip)=>!cloud.blocked(eye,tip)&&wood.reach(eye,tip)>=eye.distanceTo(tip)-.038,
             (o,reply)=>voices.push(o.number));
         for(let n=0;n*dt<1.58;n++){
            const now=12+n*dt;
            a.doubt=.52+n*dt;
            if(kind==='gone'&&n*dt>.13)a.hp=0;
            if(kind==='interrupted'&&n*dt>.13)b.stun=.21;
            signal.tick(crew,a,1,now,dt,0,true);
            if(a.hp){
               const job=mercy.gesture(a,now);
               if(n===0)assert.equal(typeof job.contact,'function');
               if(job.contact&&kind!=='hidden'){
                  const joint=new T.Vector3(0,1.12,.2);
                  job.hands(1,joint);
                  job.contact(1,joint)
               }
            }
         }
         const stopped=['open','partial','calling'].includes(kind);
         assert.equal(!!b.checkFire,stopped,'一次抬手 '+kind+' '+j+' '+dt);
         assert.equal(voices.length,stopped?2:['locked','far','silent'].includes(kind)?0:1);
         if(stopped)assert.deepEqual(voices,[4,0]);
         signal.clear(crew)
      }
      let heard=0,sight=0,received=null;
      const role=aid(T,engine.nav,wood,(eye,palm)=>{
         sight++;
         return !cloud.blocked(eye,palm)&&wood.reach(eye,palm)>=eye.distanceTo(palm)-.038
      },(voice,who)=>{assert.equal(voice,'palmCall');assert.equal(who,caller);heard++});
      role.appeal(caller,[caller,listener],12);
      for(let n=0;n*dt<1.85;n++){
         const now=12+n*dt;
         if(kind==='gone'&&n*dt>.13)caller.die=2;
         if(kind==='interrupted'&&n*dt>.13)listener.stun=.2;
         received=role.glance(listener,now,dt,y+1.493);
         if(received)break;
         const work=mercy.gesture(caller,now);
         if(work.contact&&kind!=='hidden')for(const side of [-1,1]){
            const hand=new T.Vector3(0,1.12,.2);
            work.hands(side,hand);work.contact(side,hand)
         }
      }
      assert.equal(heard,Number(kind!=='far'&&kind!=='silent'));
      assert.equal(!!received,['open','calling','partial'].includes(kind),kind+' '+j+' '+dt);
      if(received)assert.equal(received,caller);
      if(kind==='wall'||kind==='fog'||received)assert(sight>0,kind);
      if(kind==='locked'||kind==='behind'||kind==='hidden')assert.equal(sight,0);
      assert(!listener.listeningFor);
      cases++
   }
 }
 console.log('缴械 · 空掌与双手依次抬起，同伴回望',cases,'组，已瞄定、烟雾、高低木板、背向、距离、空手是否可见')
};
