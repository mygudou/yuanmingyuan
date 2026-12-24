'use strict';
const assert=require('node:assert/strict');
// Read status after simulation. The player still walks the whole route.
module.exports=function monitor(story){
 const advance=story.advance,seen=new Map();
 let last='',turns=0,calledFrames=0,witnesses=0,fromCall=0,encounters=0;
 story.advance=function(dt){
    advance(dt);
    const q=story.status();
    if(q.mode!=='play'||q.objectiveMode!=='hunt')return;
    const file=story.encounter(),rows=file.soldiers;
    const order=q.index+'#'+q.leg+' '+q.broken+' '+rows.map(e=>e.id+(!e.hp?'退':e.lineBreak?e.activity:e.seen?'见':'藏')).join(' ')+(file.fileCall?.say||'');
    if(order!==last){console.log('领队',q.elapsed.toFixed(2),order);last=order}
    if(q.broken&&!seen.has('b'+q.index)){seen.set('b'+q.index,true);encounters++}
    for(const e of rows){
       const w=e.lineBreak;
       if(!w||!e.hp)continue;
       assert(!e.aiming,'转回看人时没有开枪警告');
       if(w.saw)witnesses++;
       if(w.called)calledFrames++;
       if(w.attend&&w.heard)fromCall++;
       const k=q.index+'#'+q.leg+'#'+e.id;
       const last=seen.get(k);
       if(last?.lineBreak&&last.hp){
          const step=Math.hypot(e.x-last.x,e.z-last.z);
          assert(step<.00001,'回头时脚下横移 '+step);
          if(Math.abs(last.dir-e.dir)>.001)turns++
       }
       seen.set(k,e)
    }
 };
 return ()=>{
   story.advance=advance;
   console.log('领队实走',JSON.stringify({encounters,witnesses,turns,calledFrames,fromCall}));
   if(process.env.RANKS==='check')assert(encounters>0&&witnesses>0&&turns>0&&calledFrames>0)
 }
};
