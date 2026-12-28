// The forearms can settle onto the near edge of one coat. The scene
// camera and its yaw/pitch remain under the player's control. Offset is
// stored as a slope in camera space and projected through the real lens.
function makeGardenSupport(){
 const {abs,hypot,min,max,exp,PI,tan}=Math;
 const radians=PI/180;
 let dx=0,dy=0,id=null,age=0,wait=0,burn=0;
 const sight={x:0,y:0,help:false};
 function output(h,v){
    sight.x=dx*h;sight.y=dy*v;
    sight.help=id!==null&&(abs(sight.x)+abs(sight.y)>.001);
    return sight
 }
 // Only take up ground lost to a moving coat. A hand movement, a new
 // sight picture, or the same uniform on a different man breaks contact.
 // Nothing here acquires a target or changes the direction of the camera.
 let edge=null,carrying=false;
 function note(e,t,gun){
    if(!e){edge=null;return}
    edge={actor:e,x:e.x,z:e.z,t,gun}
 }
 function remembers(t,gun){
    if(edge&&(edge.gun!==gun||t<edge.t||t-edge.t>.285))edge=null;
    return edge!==null
 }
 function follow(pick,yaw,t,h,easy){
    if(!edge)return 0;
    if(!pick||edge.actor!==pick.actor||pick.range<5.1){
       edge=null;return 0
    }
    const e=pick.actor,age=t-edge.t,span=easy?.285:.231;
    const shift=(e.x-edge.x)*Math.cos(yaw)+(e.z-edge.z)*Math.sin(yaw);
    if(age<=0||age>=span||pick.x*shift<=0||abs(shift)>.74||
       abs(shift)>age*3.4+.009||abs(pick.y)*pick.range>.52){
       edge=null;return 0
    }
    // Project a few centimetres of movement back to the hand on screen.
    // The physical dot is visible before firing, including in third person.
    const cap=min((easy?.49:.36)/pick.range,tan((easy?2.1:1.68)*radians),.15/h);
    const amount=min(abs(shift)*1.12/pick.range,abs(pick.x),cap)*min(1,(span-age)/.059);
    return Math.sign(shift)*amount
 }
 // Hold an already chosen direction through a change of focal length.
 // Present it on the gun and the HUD. Only a fresh aim can seek a coat.
 function present(x,y,lens){
    edge=null;id=null;carrying=true;age=burn=0;
    dx=x/lens[0];dy=y/lens[5];output(lens[0],lens[5])
 }
 function reset(){
    edge=null;carrying=false;dx=dy=age=wait=burn=0;id=null;output(1,1)
 }
 function manual(){
    if(carrying){dx=dy=0;carrying=false}
    edge=null;wait=.113;age=0;id=null
 }
 // Once the trigger goes, leave the mark and the first impulse at the
 // last visible position. Recovery follows the stock coming down.
 function shot(){
    edge=null;carrying=false;
    if(dx||dy)burn=.145;
    wait=.195;age=0;id=null
 }
 // Share the lens, angular limit and stock travel with the first-shot
 // prompt. Looking at empty space must never promise a steady shot.
 function reach(pick,h,v,easy){
    if(!pick)return 0;
    const r=hypot(pick.x,pick.y);
    if(!(r>0&&r<=tan((easy?3.18:2.82)*radians)))return 0;
    const travel=min(pick.limit??Infinity,tan((easy?2.31:2.05)*radians),
       max(0,r-.156/max(pick.range,5)));
    return min(travel/r,.182/max(.001,abs(pick.x*h)),.205/max(.001,abs(pick.y*v)))
 }
 function step(dt,h,v,enabled,pick,easy,drift=0){
    if(!Number.isFinite(dt)||dt<=0)return sight;
    wait=max(0,wait-dt);
    if(burn>0){burn=max(0,burn-dt);return output(h,v)}
    if(drift&&pick){
       carrying=true;id=pick.id;dx=drift;dy=age=0;
       return output(h,v)
    }
    if(carrying){carrying=false;dx=dy=0}
    const who=enabled&&!wait&&pick?pick.id:null;
    if(who!==id){age=0;id=who}
    let x=0,y=0;
    if(id!==null){
       age+=dt;
       // Check the angle and the screen distance. A narrow phone in
       // portrait mode must not pull in somebody from off screen.
       if(age>.083){
          const amount=reach(pick,h,v,easy);
          const ramp=min(1,(age-.083)/.092);
          x=pick.x*amount*ramp;y=pick.y*amount*ramp
       }
    }else age=0;
    const d=hypot(x-dx,y-dy),speed=(id===null?16.8:10.4)*radians;
    if(d){
       const step=min(1-exp(-dt*(id===null?27:19)),dt*speed/d);
       dx+=(x-dx)*step;dy+=(y-dy)*step
    }
    if(!x&&!y&&hypot(dx,dy)<.00011)dx=dy=0;
    return output(h,v)
 }
 return {sight,reset,manual,shot,step,note,remembers,follow,present,reach}
}

