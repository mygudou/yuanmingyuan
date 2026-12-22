'use strict';
// Drive the field from the buttons, stick and the open part of the touch
// surface. The pilot supplies finger destinations, never player coordinates.
// DOM layout and hit testing remain outside this display-free harness.
const assert=require('node:assert/strict');
module.exports=function handset(byId,width,height,story){
 const el=k=>byId('st'+k),root=byId('storyUI');
 const buttons={KeyW:'Stick',KeyQ:'Auto',KeyX:'Mount',KeyC:'Duck',KeyR:'Reload',KeyL:'Guard',
  Aim:'Aim',KeyF:'Focus',KeyE:'Prompt',Fire:'Shoot',Space:'Leap',KeyB:'Butt',KeyZ:'Dodge'};
 const clicks={SwapGun:'Switch',KeyG:'Smoke',Escape:'Pause',KeyV:'View'};
 const contacts=new Set(),holds=new Map(),used={},unavailable={},missing=[],hops=new Set();
 let seq=3000,peak=0,down=0,up=0,slides=0,eyes=0,drops=0,layout='',state;
 function emit(btn,type,pointerId,clientX=0,clientY=0){
   if(type==='pointerdown'){
     down++;contacts.add(pointerId);
     peak=Math.max(peak,contacts.size)
   }
   if(type==='pointerup'){up++;assert.ok(contacts.delete(pointerId))}
   if(type==='pointermove')slides++;
   btn.fire({type,pointerType:'touch',button:0,pointerId,clientX,clientY,target:btn,currentTarget:btn,
        preventDefault(){},stopPropagation(){}})
 }
 let slide=null;
 function stopPan(){
   if(slide){emit(el('Touch'),'pointerup',slide.id,slide.x,slide.y);slide=null}
 }
 function activate(name){
   stopPan();
   const b=el(name);
   assert.ok(!b.hidden&&!b.disabled&&typeof b.onclick==='function','按钮没出现 '+name);
   used[name]=(used[name]||0)+1;b.click()
 }
 function pulse(btn){stopPan();const i=++seq;emit(btn,'pointerdown',i);emit(btn,'pointerup',i)}
 function release(key){
   const hit=holds.get(key);
   if(!hit)return;
   holds.delete(key);
   if(hit.tapped){
     if(story.actions.latched.includes(key)&&!hit.btn.hidden){pulse(hit.btn);drops++}
   }else emit(hit.btn,'pointerup',hit.id)
 }
 function releaseAll(){stopPan();for(const k of holds.keys())release(k)}
 function press(key,on){
   if(!on){release(key);return}
   if(holds.has(key))return;
   if(key==='Escape'){releaseAll();activate(state?.transit?'TransitPause':'Pause');assert.equal(story.actions.latched.length,0);return}
   if(state?.transit||['mounting','dismounting'].includes(state?.horse?.phase))return;
   if(key==='ShiftLeft')throw Error('请以摇杆幅度加速');
   if(key in clicks){activate(clicks[key]);return}
   if(!el('Whisper').hidden&&(key==='Digit1'||key==='Digit2')){
     const line=el('Replies').children.find(b=>b.dataset.key===key);
     assert.ok(line&&state.mayAnswer,'回话未显示');
     const q=state.escort.question;
     assert.equal(line.lastChild.textContent,key==='Digit1'?q.a:q.b);
     stopPan();used[key]=(used[key]||0)+1;
     used.dialogue=(used.dialogue||0)+1;line.click();
     assert(el('Whisper').hidden);return
   }
   const hand=el('Hand').children.find(b=>b.dataset.key===key&&!b.hidden);
   const name=hand?key:buttons[key],btn=hand||name&&el(name);
   if(!btn||btn.hidden||btn.disabled||btn.getAttribute('aria-disabled')==='true'){
     unavailable[key]=(unavailable[key]||0)+1;
     if(missing.length<6)missing.push({key,chapter:state.chapter+1,index:state.index,leg:state.leg,elapsed:state.elapsed,
       mode:layout,guarding:state.guarding,conceal:state.conceal,ride:state.ride,arrived:state.arrived,cleared:state.cleared,
       inputs:[...holds.keys()],latched:state.latched,buttons:el('Hand').children.filter(b=>!b.hidden).map(b=>b.dataset.key)});
     if(key==='KeyT')throw Error('未到下一路标 '+state.index+' '+state.moment?.kind+' '+JSON.stringify({used,unavailable,holds:[...holds.keys()]}));
     return
   }
   const record={btn,id:++seq,tapped:story.actions.toggle&&key!=='KeyW'};
   holds.set(key,record);
   used[name]=(used[name]||0)+1;
   if(record.tapped){
      if(!story.actions.latched.includes(key))pulse(btn)
   }else if(key==='KeyW'){
      // Around halfway forwards, short of the sprint threshold.
      const rect=btn.getBoundingClientRect();
      emit(btn,'pointerdown',record.id,rect.left+rect.width*.5,rect.top+rect.height*.24)
   }else emit(btn,'pointerdown',record.id);

 }
 // The same pointer may round the rim or be lifted at the centre.
 function steer(x,y){
   if(!x&&!y){release('KeyW');return}
   if(!holds.has('KeyW'))press('KeyW',true);
   const {btn,id}=holds.get('KeyW'),r=btn.getBoundingClientRect();
   const k=.46/Math.max(1,Math.hypot(x,y));
   emit(btn,'pointermove',id,r.left+r.width*(.5+k*x),r.top+r.height*(.5+k*y))
 }
 function look(dx,dy){
   if(Math.abs(dx)+Math.abs(dy)<1e-7||state?.transit||['mounting','dismounting'].includes(state?.horse?.phase))return;
   // Translate angular demand to CSS pixels with the mobile sensitivity.
   dx*=.00255/.004;dy*=.00226/.003;
   const btn=el('Touch'),n=Math.ceil(Math.max(Math.abs(dx)/(.33*width),Math.abs(dy)/Math.min(154,.32*height),Math.abs(dx)/175));
   assert.ok(n>0&&n<100,'异常转向 '+n);
   for(let j=0;j<n;j++){
     if(slide&&(Math.abs(slide.x+dx/n-.67*width)>.203*width||Math.abs(slide.y+dy/n-.42*height)>.19*height))stopPan();
     if(!slide){
       slide={id:++seq,x:.67*width-dx/(2*n),y:.42*height-dy/(2*n)};
       emit(btn,'pointerdown',slide.id,slide.x,slide.y)
     }
     slide.x+=dx/n;slide.y+=dy/n;
     emit(btn,'pointermove',slide.id,slide.x,slide.y)
   }
   eyes++;
 }
 function context(s){
   assert.ok(root.classList.contains('touch'));
   const next=s.moment?.kind||(s.crossing?'row':s.transit?'transition':s.mode);
   if(next!==layout){releaseAll();layout=next}
   if(s.mode==='play')hops.add(s.chapter);
   if(s.mode!=='play')assert.equal(s.latched.length,0,'有遗留的点按');
   state=s
 }
 const main=()=>activate('Main');
 return {context,press,look,steer,options:story.actions.options,start:main,next:main,continue:main,retry:main,
    resume:()=>activate('Return'),quit:()=>activate('Quit'),
    stats(){
     releaseAll();assert.equal(down,up);assert.equal(contacts.size,0);
     return {used,down,up,peak,slides,eyes,drops,unavailable,...(missing.length?{missing}:{}),chapters:hops.size}
    }}
};
