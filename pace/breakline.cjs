'use strict';
// Fire once at the right file in the opening courtyard, then keep
// watching. All timing below comes from the living encounter.
const assert=require('node:assert/strict');
module.exports=function notice({scene,cam,approach,team,face,state,front,tag,play,press,tap,step,by,dt}){
   const id=Number(process.env.BREAK_LINE);
   const first=approach();
   const show=()=>team().map(e=>[e.id,e.hp,e.x.toFixed(2),e.z.toFixed(2),e.dir.toFixed(2),e.activity,e.reload.toFixed(2)]);
   console.log(tag,'开枪前',first,JSON.stringify(show()));
   const was=state();
   assert.equal(was.shotCount,0);
   assert(by(id)?.hp);
   play(.18);press('Aim',true);
   for(let t=0;t<3;t+=dt){
      face(by(id),true);const q=step();
      if(q.ads>.86&&q.target&&!q.behindBoard&&t>.25)break
   }
   assert(state().target,'准星应落在目标身上');
   tap('Fire');step();press('Aim',false);
   const hit=state();
   console.log(tag,'一枪',hit.shotCount,hit.shotHits,hit.p.hp,JSON.stringify(show()));
   assert.equal(hit.shotHits,1);
   assert.equal(by(id).hp,0);
   let old='',moving=0,calls=0,answers=0,signal=false,firstCall=0,free=0;
   const men=[];
   scene.traverse(o=>{if(/^(英|法)军 · \d+$/.test(o.name)&&o.visible)men.push(o)});
   const grips=new Map();
   function rig(e){
      if(grips.has(e.id))return grips.get(e.id);
      const man=men.find(g=>Math.hypot(g.position.x-e.x,g.position.z-e.z)<.48);
      assert(man);
      const gun=man.getObjectByName('步枪');
      let body;
      man.traverse(o=>{if(o.skeleton?.bones.length>=17)body=o.skeleton});
      assert(body&&gun);
      const rest=i=>cam.position.clone().setFromMatrixPosition(body.boneInverses[i].clone().invert());
      const reach=i=>rest(i).distanceTo(rest(i+1))+rest(i+1).distanceTo(rest(i+2));
      const frame={gun,pose:n=>body.bones[n].getWorldPosition(cam.position.clone()),l:reach(5),r:reach(8)};
      grips.set(e.id,frame);return frame
   }
   const bounds={grip:0,arm:0,face:9,boot:9,barrel:9,lift:0,samples:0,nod:0};
   function hands(e){
      const {pose,gun,l,r}=rig(e);
      const loc=(x,y,z)=>gun.localToWorld(cam.position.clone().set(x,y,z));
      const stock=loc(0,0,.31),top=pose(4),wave=pose(7),grip=pose(10);
      bounds.grip=Math.max(bounds.grip,grip.distanceTo(stock));
      bounds.arm=Math.max(bounds.arm,wave.distanceTo(pose(5))/l,grip.distanceTo(pose(8))/r);
      bounds.face=Math.min(bounds.face,wave.distanceTo(top));
      bounds.barrel=Math.min(bounds.barrel,loc(0,0,1.42).y-e.y);
      if(e.lineBreak.lead){
         bounds.lift=Math.max(bounds.lift,wave.y-e.y);
         for(let n=-1;n<14;n++){
            const v=loc(0,0,n/10);
            bounds.boot=Math.min(bounds.boot,Math.hypot(v.x-e.x,v.z-e.z))
         }
      }
      if(e.lineBreak.nod)bounds.nod++;
      bounds.samples++
   }
   const last=new Map();
   for(let t=0;t<4.27;t+=dt){
      const q=step(),file=front(),s=file.soldiers;
      const log=s.map(e=>e.id+(!e.hp?'倒下':e.lineBreak?e.activity:e.aiming?'瞄准':e.activity)).join(' ')+ ' '+(file.fileCall?.say||'');
      if(old!==log){console.log(tag,'阵线',t.toFixed(3),log);old=log}
      for(const e of s){
         const w=e.lineBreak,prev=last.get(e.id);
         if(w){
            hands(e);
            assert(!e.aiming,'回头时没有开枪的红线');
            if(prev?.lineBreak){
               assert(Math.hypot(e.x-prev.x,e.z-prev.z)<.0001);
               if(Math.abs(e.dir-prev.dir)>.003)moving++
            }
            if(w.called){calls++;if(!firstCall)firstCall=t}
            if(w.heard&&w.attend)answers++;
            if(file.fileCall?.say?.match(/倒|听得见/))signal=true
         }else if(e.hp&&t>2.55)free++;
         last.set(e.id,e)
      }
      assert.equal(q.shotCount,1)
   }
   console.log(tag,'移开视线的帧数',moving,'呼喊',calls,'回头',answers,'字幕',signal,'首次呼喊',firstCall,'恢复',free);
   console.log('腕与枪',JSON.stringify(bounds));
   assert(bounds.samples&&bounds.arm<1.012&&bounds.face>.125&&bounds.grip<.191&&bounds.barrel>.058);
   if(id===4)assert(bounds.nod&&bounds.lift>1.44&&answers);
   assert(moving&&signal&&calls&&free)
};
