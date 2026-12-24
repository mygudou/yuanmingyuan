'use strict';
// Replay analysis observes only positions, headings, the screen states and
// the campaign's own elapsed time. Do not change the rider's path or saves.
module.exports=function audit(engine){
 const {story}=engine;
 const {sin,cos,hypot,abs,atan2,max,min,PI}=Math;
 const advance=story.advance,wrap=a=>atan2(sin(a),cos(a)),deg=180/PI;
 let old=new Map(),time=0,point=-1,chapter=0,total=0;
 let reloads=0,changed=0;
 let sum=0,idle=0,pass=0,jump=0,flip=0,lateral=0,backStep=0,held=0,far=0,all=0,walking=0;
 const events={},worst={};
 const num=x=>+x.toFixed(3);
 const sample=(tag,x,record)=>{
   const key=tag+' '+record.where+' '+record.activity;
   if(!worst[key]||x>worst[key].score)worst[key]={score:+x.toFixed(4),...record}
 };
 const keep=()=>{
   const q=story.status();
   const now=q.elapsed,dt=now-time;
   if(q.mode!=='play'||!q.p||q.opening||q.arrived){
      old.clear();point=-1;return
   }
   const k=q.index+'#'+q.leg;
   if(k!==point||dt<=.0001||dt>.165){old.clear();point=k}
   time=now;chapter=q.chapter;
   const team=story.encounter().soldiers,last=old;
   old=new Map();total++;
   for(const e of team){
     if(!e.visible||e.dist>60||!Number.isFinite(e.dir))continue;
     const prev=last.get(e.id);
     const memo={e,span:0,stuck:0,walk:0,rest:0,m:0};
     old.set(e.id,memo);if(!prev)continue;
     const a=prev.e,dx=e.x-a.x,dz=e.z-a.z,d=hypot(dx,dz);
     const v=d/dt,r=abs(wrap(e.dir-a.dir)),speed=r/dt;
     const face=d<.000001?0:abs(wrap(atan2(dx,dz)-e.dir));
     const act=e.hp?e.activity:e.wounded?'伤员':e.disarmed?'举手撤离':e.activity;
     const name=q.task+' '+q.index;
     const g=events[act]??={frames:0,step:0,still:0,float:0,metres:0,snap:0,glide:0,spin:0,back:0,stuck:0};
     const row=()=>({where:name,who:e.id,activity:act,from:a.activity,at:num(now),hp:e.hp,d:num(d),v:num(v),turn:num(r*deg),hearing:e.seen,
       heading:num(e.dir*deg),drift:num(face*deg),x:num(e.x),z:num(e.z),range:num(e.dist),player:[num(q.p.x),num(q.p.z)],watch:!!e.post,match:q.leg});
     g.frames++;all++;
     if(d>.67){jump++;g.snap++;sample('跳步',d,row());continue}
     if(speed>8.7&&r>.188){flip++;g.spin++;sample('急转',r*deg,row())}
     if(!e.hp&&!e.wounded&&act==='倒地')continue;
     if(v<.042){
        idle++;g.still++;
        const shift=abs(r)>.015||a.activity!==e.activity||e.aiming||e.reload||e.shot||e.dist>24;
        memo.stuck=shift?0:prev.stuck+dt;
        if(memo.stuck>4.4&&(e.hp&&e.seen||e.leaving)){
           g.stuck++;held++;sample('久停',memo.stuck,row())
        }
        continue
     }
     sum+=d;walking++;g.step++;g.metres+=d;
     if(v>.38&&face>.645){
        memo.span=prev.span+dt;memo.walk=prev.walk+d;
        g.float++;g.glide+=d;lateral+=d;
        if(face>1.57){backStep+=d;g.back+=d}
        if(memo.span>.12||d>.16)sample('横移',memo.walk,{...row(),seconds:num(memo.span)})
     }
     if(v>5.35||e.aiming&&v>1.1)sample('快步',v,row());
     if(d>.01)pass++;
     far=max(far,v)
   }
 };
 // The tactical campaign deliberately visits the menu, restores a save
 // and leaves the briefing in between paints. Keep this comparison apart
 // from displacement on the field, and report it even if all poses agree.
 engine.auditReentry=function(){
    const now=story.status();
    reloads++;
    for(const e of story.encounter().soldiers){
       const before=old.get(e.id)?.e;
       if(!before||!e.visible)continue;
       const d=hypot(e.x-before.x,e.z-before.z);
       if(d>.67){
         changed++;
         console.log('读档换位',now.index,now.leg,e.id,num(now.elapsed),num(d),before.activity,e.activity)
       }
    }
    old.clear();
 };
 story.advance=function(dt){advance(dt);keep()};
 return ()=>{
    story.advance=advance;delete engine.auditReentry;
    const result={reloads,changed,total,all,walking,chapter,pass,metres:num(sum),idle,jump,flip,held,far:num(far),lateral:num(lateral),back:num(backStep)};
    console.log('步向报告',JSON.stringify(result));
    for(const [name,obj] of Object.entries(events)){
       for(const k of ['metres','glide','back'])obj[k]=num(obj[k]);
       if(obj.step||obj.snap||obj.spin||obj.stuck)console.log('步态',name,JSON.stringify(obj))
    }
    for(const key of ['横移','跳步','急转','快步','久停']){
      const rows=Object.entries(worst).filter(([k])=>k.startsWith(key+' ')).map(([,v])=>v).sort((a,b)=>b.score-a.score);
      for(const x of rows.slice(0,13))console.log(key,JSON.stringify(x))
    }
 }
};
