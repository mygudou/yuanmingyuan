// A soldier with a loose ramrod needs room. He can abandon the post,
// take his chance with the reload, or give up the weapon when challenged.
// None of these decisions reads a hidden player's new position.
const GardenMercy=(()=>{
 const {cos,sin,atan2,min,max,hypot}=Math;
 const ramp=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
 function cover(e,team,p,line){
   // Help should be obvious to the man being challenged: an adjacent
   // comrade in the lane or another man already lining up a shot.
   for(const o of team){
     if(o===e||!o.hp||o.stun||o.reload||!o.alarm||!o.clear||o.dist>22||o.bash||o.approach==='waiting')continue;
     if(!o.warning&&hypot(o.x-e.x,o.z-e.z)>3.2)continue;
     if(cos(o.dir-atan2(p.x-o.x,p.z-o.z))<.47)continue;
     if(line(e,o))return true
   }
   return false
 }
 // On the first challenge he glances toward the closest man who
 // could actually assist. An extra pace changes the length of the
 // look, not whether the player is allowed to speak to him at all.
 function glance(e,team,p,line,level){
   if(level===2||!line)return null;
   let best=null,score=0;
   for(const o of team){
      if(o===e||!o.hp||o.stun||o.reload||o.bash||o.duck||o.tarry||o.buddy||o.holdFire||
         !o.alarm||!o.clear||o.dist>22||o.approach==='waiting'||o.departure!=null)continue;
      const dx=o.x-e.x,dz=o.z-e.z,gap=hypot(dx,dz);
      const facing=cos(o.dir-atan2(p.x-o.x,p.z-o.z));
      const help=max(o.warning>0?.93:0,ramp((4.53-gap)/2.86))*ramp((facing-.34)/.46);
      if(help<=score||!line(e,o))continue;
      const a=atan2(dx,dz)-e.dir;
      score=help;best={id:o.number,turn:max(-.81,min(.81,atan2(sin(a),cos(a)))),
         delay:help*(level===0?.19:.32)}
   }
   return best
 }
 // Use the same microsecond for the posture, decision and UI. For
 // example eleven 40 ms frames and a 190 ms glance land on 250 ms.
 function considered(e){
   return Math.round(((e.doubt||0)-(e.helpLook?.delay||0))*1e6)/1e6
 }
 function ready(e){return considered(e)>=.25}
 // Once he has visibly lowered his muzzle, let the player answer.
 // A comrade raising a gun an instant later cannot take the word
 // back for him. Looking away or moving still breaks the exchange.
 function answering(e,difficulty){
   const t=considered(e);
   return t>=.25&&t<(difficulty===0?4.31:difficulty===1?3.54:1.28)
 }
 // A close comrade delays the decision. Once time to answer runs
 // out he can lean on that protection, but never cycle the offer on
 // and off every other frame while still loading the same round.
 function willing(e,team,p,line,level){
   if(answering(e,level))return true;
   if(level!==2&&!ready(e)&&(e.resolved==null||e.resolved!==e.fired))return true;
   return !cover(e,team,p,line)
 }
 function exposed(e){
   return !!(e&&e.hp&&e.alarm&&e.clear&&e.reload>.28&&e.fire<.23&&!e.retreat&&!e.stun&&!e.bash&&
     !e.inquiry&&!e.trace&&!e.signal&&!e.street&&e.dist<=11.8&&e.role!=='looting')
 }
 function corner(e,p,team,nav,streets){
   const back=atan2(e.x-p.x,e.z-p.z),side=e.side||1;
   const before=hypot(e.x-p.x,e.z-p.z);
   let choice=null,best=-Infinity;
   for(const a of [0,.46,-.46,.92,-.92,1.29,-1.29]){
     const dx=sin(back+a*side),dz=cos(back+a*side);
     let height=e.y;
     for(let k=1;k<=10;k++){
       const d=k*.36,x=e.x+dx*d,z=e.z+dz*d;
       if(!nav.clear(x,z,height,.34)||!streets.free(x,z,.34)||
          team.some(o=>o!==e&&o.hp&&o.approach!=='waiting'&&
            (hypot(o.x-x,o.z-z)<.99||o.retreat?.to&&hypot(o.retreat.to.x-x,o.retreat.to.z-z)<1.13)))break;
       const y=nav.floor(x,z,height);if(Math.abs(y-height)>.29)break;
       height=y;
       if(d<1.4)continue;
       const gain=hypot(x-p.x,z-p.z)-before;
       if(gain<1.1)continue;
       const mate=team.some(o=>o!==e&&o.hp&&o.clear&&!o.reload&&hypot(x-o.x,z-o.z)<3.8);
       const score=gain+.22*d+(mate?.82:0)-Math.abs(y-e.y);
       if(score>best){choice={x,z};best=score}
     }
   }
   return choice
 }
 // Count actual paused seconds across quick repeated aim presses.
 function reload(e,dt){
   if(!e.reload||e.retreat)return;
   if(e.haltFor!==e.fired){e.haltFor=e.fired;e.halt=0}
   if(e.doubt>0&&(e.halt||0)<1){
     const spent=min(dt,1-(e.halt||0));
     e.halt=(e.halt||0)+spent;dt-=spent
   }
   e.reload=max(0,e.reload-dt)
 }
 function finish(e,time){
   e.retreat=null;e.setFeet=time+.21;e.check=0;e.blocked=0;
   e.trigger=max(e.trigger,1.2);GardenPatrol.stop(e)
 }
 function cancel(e){
   e.retreat=e.helpLook=null;e.doubt=0
 }
 function tick(e,p,team,nav,streets,dt,now,pinned,walk,line,level){
   if(!pinned)e.helpLook=null;
   if(e.retreat){
     const a=e.retreat,age=now-a.start;
     if(e.stun||e.bash||!e.hp||!e.reload){finish(e,now);return false}
     if(age<.29){
       GardenPatrol.stop(e);
       GardenPatrol.face(e,a.face,dt,5.3)
     }else if(!a.to||age>2.92||e.blocked>.47||walk(e,a.to.x,a.to.z,2.56,dt,.13)){
       finish(e,now)
     }
     return true
   }
   // When the chest loses its screen, get the loose powder out of
   // that lane. Use the board's original facing, even after the shooter
   // moves. A close challenge still has priority over leaving.
   const door=e.brokenPost;
   if(door){
     e.brokenPost=null;
     if(door.round===e.fired&&now<=door.until&&!pinned&&e.reload>.6&&!e.stun&&!e.bash&&
        !e.street&&!e.inquiry&&!e.trace&&!e.signal&&e.soughtRoom!==e.fired){
       const to=corner(e,door,team,nav,streets);
       if(to){
         e.soughtRoom=e.fired;e.bound=e.pathIn=null;e.blocked=0;
         e.retreat={to,face:atan2(door.x-e.x,door.z-e.z),start:now};
         GardenPatrol.stop(e);return true
       }
     }
   }
   if(!exposed(e)){e.doubt=0;return false}
   if(pinned){
     // Stop the hands and look for an ally. The player still decides
     // whether to call out. There is no automatic disarm on a slow aim.
     if(!e.doubt)e.helpLook=glance(e,team,p,line,level);
     e.doubt=min(4.88,(e.doubt||0)+dt);
     if(ready(e)&&!answering(e,level))e.resolved=e.fired;
     e.cover+=(-e.cover)*(1-Math.exp(-dt*5.7));
     GardenPatrol.stop(e);
     GardenPatrol.face(e,atan2(p.x-e.x,p.z-e.z),dt,5.6);
     return true
   }
   e.doubt=0;
   if(e.dist<3.65&&e.reload>1.08&&e.soughtRoom!==e.fired){
     e.soughtRoom=e.fired;e.blocked=0;e.bound=e.pathIn=null;
     e.retreat={to:corner(e,p,team,nav,streets),face:atan2(p.x-e.x,p.z-e.z),start:now};
     GardenPatrol.stop(e);return true
   }
   return false
 }
 // The free hand leaves the fore-end first, fingers up. His
 // trigger hand keeps the stock until the player actually responds.
 // His eyes find his mate first. The palm only comes clear of the
 // barrel as he makes up his mind, reaching full height on the offer.
 function lifted(e){return ready(e)?1:ramp((considered(e)-.068)/.182)}
 function offerHand(w,e,k){
    // Arm IK lives in the body's frame. The parent has already
    // lowered both shoulders when he knelt or bent over the box.
    w.x+=(.412-w.x)*k;
    w.y+=(1.575-.054*(e.knee||0)-.064*(e.cover||0)-w.y)*k;
    w.z+=(.314-w.z)*k
 }
 function gesture(e,now){
   if(e.disarmed&&e.departure!=null){
     const t=max(0,now-e.departure),up=ramp(t/.33),raise=up*(1-ramp((t-1.04)/.63));
     const job=()=>{};
     job.yaw=(e.side||1)*.36*raise*ramp((t-.44)/.44);
     job.gaze=.21*raise;
     job.hands=(s,w)=>{
       const swing=.18*sin(t*8.3)*s*(1-raise);
       const early=s>0?e.fingers||0:0;
       if(early)offerHand(w,e,early);
       job.palms=max(raise,early*(1-up));
       w.x+=(s*(.285+.163*raise)-w.x)*up;
       w.y+=(.98+.686*raise+.035*s*raise-w.y)*up;
       w.z+=(.09+.187*raise+swing-w.z)*up
     };
     // Record the real palm centres after the hand rig has turned them.
     // A face or cap alone isn't proof the man has given up his weapon.
     if(e.appeal&&t<1.51){
        const q=e.appeal;q.raised=raise;q.posed=now;
        job.contact=(s,w,c)=>e.unit.worldContact(q.hands[s>0?0:1].copy(c||w))
     }
     job.offer=true;job.palms=raise;job.relax=ramp((t-1.04)/.63);return job
   }
   const q=e.tarry;
   if(q?.yielded!=null&&!e.bash&&!e.stun&&e.hp&&!e.reload){
     const age=now-q.from;
     const lower=ramp(age/.31)*(1-ramp((age-q.wait+.45)/.45));
     const call=q.lift?ramp((age-.18)/.28)*(1-ramp((age-.93)/.35)):0;
     const sweep=ramp((age-.5)/.41);
     const job=barrel=>{
        barrel.position.y-=.097*lower;
        barrel.rotation.x+=.44*lower;
        barrel.rotation.y-=.28*lower
     };
     job.yaw=q.side*.31*lower*(1-ramp((age-.37)/.84));
     job.gaze=lower*(.069+.108*sin(age*4.17));
     if(call){
        // Keep the stock cradled in one hand. Press the other palm
        // down, then return the fingers to the fore-end.
        job.point=call;job.sweep=.34+.51*sweep;
        job.hands=(side,wrist)=>{
           wrist.x+=(.426-.068*sweep-wrist.x)*call;
           wrist.y+=(1.53-.32*sweep-.17*e.cover-wrist.y)*call;
           wrist.z+=(.31+.087*sweep-wrist.z)*call
        }
     }
     return job
   }
   const pause=e.doubt||0;
   if(!pause&&!e.retreat)return null;
   const t=pause||now-e.retreat.start;
   const amount=ramp(t/.23)*(pause?1:1-ramp((t-.28)/.31));
   const job=barrel=>{
     barrel.position.y-=.093*amount;
     barrel.rotation.x+=.27*amount;
     barrel.rotation.y-=.35*amount
   };
   const help=pause&&e.helpLook;
   job.yaw=help?help.turn*amount*(1-ramp((t-.22-help.delay)/.33)):
       (e.side||1)*.59*amount*(1-ramp((t-.31)/.43));
   job.gaze=-.17*amount;
   if(pause&&t>.068){
      const open=lifted(e);
      job.offer=true;job.point=open;job.sweep=.035;
      job.hands=(s,w)=>{if(s>0)offerHand(w,e,open)}
   }
   return job
 }
 function page(kit){
   if(!kit?.disarmed?.length)return null;
   const first=kit.disarmed[0],blue=(first>>1&7)%3===1;
   const struck=kit.fallen.some(i=>(i&~1)===first);
   const words=struck?'我朝他摆手，让他走。他信了。后来那声枪响，我还听得见。':
     blue?'他把枪搁下，举起两只手。一只袖口开了线。他往后走，一边走，一边还想拿牙去咬那根线。':
       '他把枪一松，双手举过肩，掌心跟我的一个颜色。都是黑的。都是刚抹过火药的。';
   return {place:'放下枪的人',company:blue?'蓝衣':'红衣',words}
 }
 return {cover,glance,ready,willing,lifted,answering,exposed,corner,reload,finish,cancel,tick,gesture,page}
})();
