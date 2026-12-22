'use strict';
// Observe the exact words available to a player with the speakers off.
// An event gets one picture at most, not a per-frame target tracker.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
module.exports=function hearing({story,scene,cam},{document}){
 const el=k=>document.getElementById('st'+k),root=document.getElementById('storyUI');
 const panel=document.createElement('section');
 story.actions.options(panel);
 const opt=(k,n=panel)=>n.dataset.rule===k?n:n.children.map(o=>opt(k,o)).find(Boolean);
 const control=opt('captions');
 assert.ok(control.textContent.includes('关'));control.click();
 assert.ok(control.textContent.includes('开'));opt('sound').click();
 const node=el('Noise'),advance=story.advance,out=process.env.LENS_DIR;
 if(out)fs.mkdirSync(out,{recursive:true});
 const counts={},directions={},pictures=[];
 // The horse is rarely called on the escort route. Its only call can
 // coincide with a bell and the guard turning towards the sound.
 const press=story.actions.press,reactions=[];
 const caption=()=>node.hidden?'':node.textContent.split('　')[1];
 const heard=s=>s.sentries.filter(e=>e[1]==='horse').length;
 let pending=null;
 story.actions.press=function(key,on,...extra){
   if(key!=='KeyN'||!on)return press.call(this,key,on,...extra);
   const s=story.status(),prior=caption(),old=heard(s);
   const result=press.call(this,key,on,...extra);
   if(!s.moment&&s.mode==='play'){
     const change=heard(story.status())-old;
     if(change>0){
       pending={index:s.index,leg:s.leg||0,change,prior,next:''};
       reactions.push(pending)
     }
   }
   return result
 };
 let before='',frames=0,quiet=0;
 story.advance=dt=>{
   advance.call(story,dt);
   if(pending){pending.next=caption();pending=null}
   const old=before;before='';
   if(story.mode!=='play'||root.dataset.scene==='1'||root.dataset.flight==='1'){
     if(root.dataset.quiet==='1'&&++quiet===1&&story.mode==='play'){
       // Pause immediately after the whistle, before the first silent hold.
       el('Pause').click();assert.equal(story.mode,'pause');
       assert(!el('Page').children.some(b=>b.id==='stRecent'),'隐字时可翻看旧话');
       el('Return').click();assert.equal(story.mode,'play')
     }
     assert(node.hidden,'停留、换场或演出仍有声音字幕');return
   }
   if(node.hidden)return;
   const msg=node.textContent;
   assert(el('Trail').hidden);
   const [side,noise]=msg.split('　');
   assert.ok(['左前','左边','左后','右前','右边','右后','身后','近处','前头'].includes(side),msg);
   assert.ok(['一声尖哨','靴底一转','枪机一响','枪响','靴声','钟声','木箱响','纸响','马嘶'].includes(noise),msg);
   frames++;before=msg;
   if(old===msg)return;
   directions[side]=(directions[side]||0)+1;
   counts[noise]=(counts[noise]||0)+1;
   if(out&&counts[noise]===1){
     const shot=require('./lens.cjs').capture(scene,cam,path.join(out,'sound-'+noise+'.png'));
     pictures.push({msg,file:shot.file,id:story.status().id})
   }
 };
 return ()=>{
   if(out)fs.writeFileSync(path.join(out,'sounds.json'),JSON.stringify(pictures,null,2));
   assert(frames>0);
   if(story.mode==='won')assert(quiet>0);
   return {frames,quiet,counts,directions,reactions}
 }
};
