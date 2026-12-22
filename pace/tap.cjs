'use strict';
// For chapter actions, use the actual visible touch controls and their
// pointer handlers instead of keyboard shortcuts. No writes to game state.
const assert=require('node:assert/strict');
module.exports=function touch(byId,width,height,story){
 const nodes=new Map(),chapters=new Set(),care=new Set(),counts={down:0,up:0,moves:0,peak:0};
 let seq=1;
 const latch=k=>story?.actions.latched.includes(k);
 function click(node){
   const id=++seq;
   event(node,'pointerdown',id);event(node,'pointerup',id)
 }
 const find=code=>byId('stHand').children.find(b=>b.dataset.key===code&&!b.hidden);
 function event(node,type,id,x=0,y=0){
   const e={pointerId:id,pointerType:'touch',type,button:0,clientX:x,clientY:y,
     currentTarget:node,target:node,stopPropagation(){},preventDefault(){}};
   if(type==='pointerdown')counts.down++;else if(type==='pointerup')counts.up++;else counts.moves++;
   node.fire(e)
 }
 function release(k){
   const hit=nodes.get(k);
   if(!hit)return;
   if(hit.tapped){
     if(latch(hit.code)&&!hit.el.hidden)click(hit.el)
   }else event(hit.el,'pointerup',hit.id);
   nodes.delete(k)
 }
 function contact(k,node,x,y){
   if(!node||node.hidden)return;
   if(!nodes.has(k)){
     const hit={id:++seq,el:node,x,y};nodes.set(k,hit);
     hit.tapped=story?.actions.toggle&&k!=='Stick'&&k!=='Tag';
     hit.code=k==='Care'||k==='Palm'?'KeyE':k;
     if(!hit.tapped||!latch(hit.code)){
       event(node,'pointerdown',hit.id,x,y);
       if(hit.tapped)event(node,'pointerup',hit.id,x,y)
     }
     counts.peak=Math.max(counts.peak,hit.tapped?1:nodes.size)
   }else{
     const hit=nodes.get(k);
     if(hit.x!==x||hit.y!==y){event(node,'pointermove',hit.id,x,y);hit.x=x;hit.y=y}
   }
 }
 function lift(keep=''){for(const k of [...nodes.keys()])if(k!==keep)release(k)}
 function tend(k){
   if(!k){release('Care');return}
   const button=byId('stPrompt');
   assert(!button.hidden,'missing touch prompt '+k);
   assert.doesNotMatch(button.textContent,/\bE\b/);
   contact('Care',button);care.add(k)
 }
 // A reused key can belong to a different pair of buttons (抓稳 →
 // 向左 / 护, then 护住伏低 / 向右 → 勒住 / 向右). A tap is not a
 // physical finger left down. When the visible pad changes, discard
 // completed presses that the game no longer shows as latched.
 let active=false,shown='';
 function perform(m,buttons){
   if(!m){if(active)lift();active=false;return}
   active=true;chapters.add(m.ch);
   const pad=Array.from(byId('stHand').children).filter(n=>!n.hidden).map(n=>n.textContent).join('/');
   if(pad!==shown){
     for(const [key,hit] of nodes)if(hit.tapped&&!latch(hit.code))release(key);
     shown=pad
   }
   assert.doesNotMatch(byId('stGesture').textContent,/[A-Za-z]/);
   if(m.kind==='flank'&&m.phase==='protect'&&m.duck)buttons=['KeyE','KeyD'];
   // Every chapter must be reachable with one or two fingers. Stop
   // correcting the rim while crouched. The box can hide the face.
   if(m.kind==='medicine'&&buttons.includes('KeyC'))buttons=['KeyW','KeyC'];
   if(m.kind==='porter'&&buttons.includes('KeyA'))buttons=['KeyW','KeyA'];
   assert.ok(buttons.length<=2,m.kind+' needs another finger');
   if(m.silent){
     assert.equal(m.keys.length,0);
     for(const k of [...nodes.keys()])if(k!=='Palm'||!buttons.length)release(k);
     if(buttons.length)contact('Palm',byId('stPalm'));
     return
   }
   if(m.kind==='token'&&m.phase==='water'&&story?.actions.toggle)buttons=['KeyS'];
   if(m.kind==='token'&&m.phase==='water'&&!story?.actions.toggle){
     contact('Tag',byId('stToken'),width*.5,height*.33+Math.min(208,m.age*100));
     return
   }
   for(const k of [...nodes.keys()])if(!buttons.includes(k))release(k);
   for(const key of buttons){
     if(!nodes.has(key))contact(key,find(key))
   }
 }
 function row(input){
   if(!input){if(active)lift();active=false;return}
   active=true;chapters.add(10);
   if(byId('storyUI').classList.contains('onFuhai'))assert.doesNotMatch(byId('stPrompt').textContent,/[A-Za-z]/);
   const {bail,pick,row,side}=input;
   if(bail||pick||!row&&!side)release('Stick');
   else contact('Stick',byId('stStick'),width*(.5+side*.37),height*(row?.18:.5));
   for(const [key,down] of [['KeyE',bail],['KeyF',pick]]){
     if(!down)release(key);else if(!nodes.has(key))contact(key,find(key))
   }
 }
 return {perform,row,lift,tend,stats(){
   return {...counts,chapters:chapters.size,care:[...care]}
 }}
}
