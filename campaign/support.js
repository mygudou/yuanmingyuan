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
 // Hold an already chosen direction through a change of focal length.
 // Present it on the gun and the HUD. Only a fresh aim can seek a coat.
 function present(x,y,lens){
    id=null;age=burn=0;
    dx=x/lens[0];dy=y/lens[5];output(lens[0],lens[5])
 }
 function reset(){
    dx=dy=age=wait=burn=0;id=null;output(1,1)
 }
 function manual(){
    wait=.113;age=0;id=null
 }
 // Once the trigger goes, leave the mark and the first impulse at the
 // last visible position. Recovery follows the stock coming down.
 function shot(){
    if(dx||dy)burn=.145;
    wait=.195;age=0;id=null
 }
 function step(dt,h,v,enabled,pick,easy){
    if(!Number.isFinite(dt)||dt<=0)return sight;
    wait=max(0,wait-dt);
    if(burn>0){burn=max(0,burn-dt);return output(h,v)}
    const who=enabled&&!wait&&pick?pick.id:null;
    if(who!==id){age=0;id=who}
    let x=0,y=0;
    if(id!==null){
       age+=dt;
       // Check the angle and the screen distance. A narrow phone in
       // portrait mode must not pull in somebody from off screen.
       const top=easy?2.31:2.05,r=hypot(pick.x,pick.y);
       if(age>.083&&r>0&&r<=tan((easy?3.18:2.82)*radians)){
          const travel=min(tan(top*radians),max(0,r-.156/max(pick.range,5)));
          const amount=min(travel/r,.182/max(.001,abs(pick.x*h)),.205/max(.001,abs(pick.y*v)));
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
 return {sight,reset,manual,shot,step,present}
}

