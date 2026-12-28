'use strict';
// Exercise the bundled keyboard hook and the campaign's real window handlers.
// No pointer lock is requested, no receiver is called outside its binding,
// and rendering stops at the output surface of the display-free renderer.
const assert=require('node:assert/strict');
function listen(obj) {
 const events=new Map();
 obj.addEventListener=(name,f)=>{
   if(!events.has(name))events.set(name,new Set());
   events.get(name).add(f)
 };
 obj.removeEventListener=(name,f)=>events.get(name)?.delete(f);
 return (type,extra={})=>{
   const ev={type,...extra,preventDefault(){ev.defaultPrevented=true},
      stopPropagation(){},stopImmediatePropagation(){ev.stopped=true}};
   for(const fn of events.get(type)||[]){
     fn(ev);if(ev.stopped)break
   }
   return ev
 }
}
module.exports=function inputs(api,html) {
 const dispatch=listen(api),doc=listen(api.document);
 const hook=html.match(/<script>\s*(for\(const k of \["keydown","keyup"\][^<]+)<\/script>/);
 assert.match(hook?.[1]||'',/rideInput/);
 new Function('window',hook[1])(api);
 return engine=>{
   const {story,cam,renderer}=engine,target=renderer.domElement;
   const held=new Set(),buttons={Aim:2,Fire:0,KeyB:1};
   const counters={keys:0,clicks:0,pans:0,updates:0,shots:0,scenes:0,pauses:0,turns:0,frames:0,reduce:api.matchMedia('(prefers-reduced-motion: reduce)').matches};
   function keyEvent(code,on){
     if(held.has(code)===!!on)return;
     if(on)held.add(code);else held.delete(code);
     if(code in buttons){
       if(on){
         counters.clicks++;if(code==='Fire')counters.shots++;
         dispatch('pointerdown',{button:buttons[code],pointerType:'mouse',target})
       }
       dispatch(on?'mousedown':'mouseup',{button:buttons[code],target});
       if(!on)dispatch('pointerup',{button:buttons[code],pointerType:'mouse',target})
     }else{
       if(on)counters.keys++;
       const shiftKey=held.has('ShiftLeft')||held.has('ShiftRight');
       const e=dispatch(on?'keydown':'keyup',{code,target,repeat:false,shiftKey});
       assert.ok(e.defaultPrevented&&e.stopped,code)
     }
   }
   const requested=new Set();
   let latchTaps=0,offTaps=0;
   function press(code,on){
     if(!story.actions.toggle)return keyEvent(code,on);
     if(requested.has(code)===on)return;
     if(on)requested.add(code);else requested.delete(code);
     const stays=story.actions.latched.includes(code);
     if(stays===on)return;
     // Emit a complete down/up pair. No scripted key remains pressed.
     if(stays)offTaps++;
     keyEvent(code,true);keyEvent(code,false);
     if(story.actions.latched.includes(code))latchTaps++
   }
   function look(dx,dy){
     counters.pans++;
     dispatch('pointermove',{movementX:dx,movementY:dy,pointerType:'mouse',target})
   }
   function mousePacket(dx,dy,buttons=0){
     return dispatch('pointermove',{movementX:dx,movementY:dy,pointerType:'mouse',
       clientX:api.innerWidth/2,clientY:api.innerHeight/2,target,buttons})
   }
   // In particular, the capture-phase listener switches the HUD back
   // to touch after a mouse shot. The display-free DOM has no ancestors.
   function touchButton(button,pointerId,phase,clientX,clientY){
     const ev={pointerId,pointerType:'touch',button:0,clientX,clientY,target:button,currentTarget:button};
     dispatch('pointer'+phase,ev);
     button.fire({...ev,type:'pointer'+phase,preventDefault(){},stopPropagation(){}})
   }
   function mouseOutside(clientX){dispatch('pointerout',{pointerType:'mouse',target,clientX,relatedTarget:null})}
   function release(){for(const key of held)keyEvent(key,false);for(const k of requested)press(k,false)}
   let layout,mode;
   function context(s){
     const sky=api.document.getElementById('stDay');
     if(mode==='cleared'&&s.mode==='brief'){
       assert.equal(sky.hidden,counters.reduce);
       counters.turns++;
       if(!sky.hidden){assert.ok(sky.width>1&&sky.width<=1440&&sky.height<=960);counters.frames++}
     }
     if(s.mode!=='brief'&&s.mode!=='cleared')assert(sky.hidden&&sky.width===1,'still not released');
     const ruin=api.document.getElementById('stRuins');
     if(s.mode==='won'){
       assert(!ruin.hidden&&ruin.width>1&&ruin.width<=1440&&ruin.height<=960);
       assert(story.detachedShot)
     }else if(s.mode!=='coda')assert(ruin.hidden&&ruin.width===1,'ruins not released');
     mode=s.mode;
     const section=s.moment?.kind|| (s.transit?'transition':s.boating?'boat':s.escort?.kneeling?'seat':
       ['mounting','dismounting'].includes(s.horse?.phase)?s.horse.phase:s.mode);
     // Lift the previous keys when a new layout takes over. For instance
     // a tap to examine a boat must end before pulling the bell rope.
     if(section!==layout){release();layout=section}
   }
   const advance=story.advance;
   story.advance=dt=>{
     advance.call(story,dt);story.after();
     counters.updates++;
     if(story.detachedShot)counters.scenes++;
     if(counters.updates%24===1){
       assert.ok(cam.matrixWorld.elements.every(Number.isFinite));
       assert.ok(cam.projectionMatrix.elements.every(Number.isFinite))
     }
   };
   function pause(blur){
     if(blur)dispatch('blur');
     else{
        api.document.hidden=true;doc('visibilitychange');
        api.document.hidden=false;doc('visibilitychange')
     }
     assert.equal(story.mode,'pause');
     const t=story.status().elapsed;release();story.advance(.04);
     assert.equal(story.status().elapsed,t);counters.pauses++;
     press('Escape',true);press('Escape',false);
     assert.equal(story.mode,'play')
   }
   // Driver is for the pilot only. The game continues to use its original
   // actions for UI buttons, key events and pointer capture.
   return {...story.actions,press,look,mousePacket,mouseOutside,touchButton,pause,release,context,stats:()=>({...counters,...(latchTaps?{latchTaps,offTaps}:{})})}
 }
};
