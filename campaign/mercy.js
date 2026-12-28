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
   if(difficulty!==2&&e.truce?.accepted&&e.truce.shot===e.fired&&t>=.25)return true;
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
   // He cannot work the ramrod with a hand held clear of the stock.
   // There is only one appeal per shot. Losing sight of the raised
   // hand or turning away cannot renew it.
   if(e.truce&&e.truce.shot===e.fired&&e.doubt>0)return;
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
   e.truce=e.retreat=e.helpLook=null;e.doubt=0
 }
 // The loose hand rises while the other keeps hold of the lock.
 // Choose the resting direction once. The nearest lip can catch the
 // moving end even if the man's own feet are well clear of the post.
 function tuck(e,p,team,streets){
   const face=atan2(p.x-e.x,p.z-e.z),s=sin(face),c=cos(face);
   const x=e.x-.13*c+.062*s,z=e.z+.13*s+.062*c;
   const room=(turn,pitch,forward=0)=>{
     const dx=sin(face+turn)*cos(pitch),dz=cos(face+turn)*cos(pitch);
     for(let i=0;i<=10;i++){
       const X=x+s*forward+dx*.145*i,Z=z+c*forward+dz*.145*i;
       if(!streets.free(X,Z,.165))return false;
       for(const o of team)if(o!==e&&o.hp&&o.approach!=='waiting'&&hypot(o.x-X,o.z-Z)<.42)return false
     }
     return true
   };
   const crouched=max(e.knee||0,e.stoop||0);
   if(room(-.883,.54-.535*crouched))return 0;
   // Against a box on his left the arc to the back crosses the wood.
   // Try the short turn across his front, below the rising hand, before
   // folding the barrel behind him. The same clearance includes his mate.
   for(const turn of [.53,.63,.78,-2.36,-2.63,-2.09,-1.74])
     if(room(turn,.767-.454*crouched,.026))return turn;
   return 0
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
     if(!e.doubt){
       e.helpLook=glance(e,team,p,line,level);
       e.tucked=tuck(e,p,team,streets)
     }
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
 // A man who has actually seen his companion lift both hands can
 // give the rider time to take that particular weapon and step away.
 // The gesture runs once per witness. It never puts other men on hold.
 function waitForGrip(e,p,drop,dt,now,level,quiet){
   const q=e.tarry;
   if(level===2||q?.yielded==null||q.ended)return;
   const t=now-q.from;
   const sees=e.clear&&cos(atan2(p.x-e.x,p.z-e.z)-e.dir)>.18;
   if(!quiet){
      q.noticed=0;
      if(q.granted!=null&&sees){
         q.wait=q.original;q.ended=true
      }
      return
   }
   if(!sees){q.noticed=0;return}
   if(q.granted!=null)return;
   // A friendly wave is a response to a lowered muzzle, not an extra
   // reward for chasing a man who is already retreating.
   if(!drop?.landed||drop.id!==q.yielded||hypot(p.x-drop.x,p.z-drop.z)>10.5){q.noticed=0;return}
   q.noticed=(q.noticed||0)+dt;
   if(t<1.32||q.noticed<.43||t>=q.wait)return;
   q.granted=now;q.original=q.wait;
   q.wait+=level===0?4.43:3.67;
   q.weapon=drop.number;
   const turn=atan2(drop.x-e.x,drop.z-e.z)-e.dir;
   q.lowSide=sin(turn)<0?-1:1;
   q.seeDown=min(.63,max(-.63,atan2(sin(turn),cos(turn))))
 }
 // Start this beat at the first actual pickup prompt. Running back
 // and forth over the same gun never starts it twice.
 function withinReach(e,p,drop,now,level){
   const q=e.tarry;
   if(level===2||!grace(q,now)||q.readAt!=null||q.received!=null||!e.hp||!e.clear||
      q.yielded!==drop?.id||q.weapon!==drop.number||
      cos(atan2(p.x-e.x,p.z-e.z)-e.dir)<.18)return;
   q.readAt=now;
   makeRoom(q,now,level===0?5.31:4.76)
 }
 function makeRoom(q,now,seconds){
    const left=grace(q,now);
    if(left>=seconds)return;
    q.stillUp=barrelLift(q,now,left);q.breath=now;
    q.wait=now-q.from+seconds
 }
 function barrelLift(q,now,left){
    const before=q.stillUp?(1-ramp((now-q.breath)/.37))*q.stillUp:0;
    return max(before,ramp((1.43-left)/1.06))
 }
 function broughtAway(team,drop,now){
   for(const e of team){
      const q=e.tarry;
      if(!q||q.weapon!==drop.number||q.yielded!==drop.id||q.ended||q.received!=null||
       !e.hp||e.departure!=null||!e.clear||now>=q.from+q.wait)continue;
      q.received=now;
      // If he was just about to raise his rifle, leave two paces for
      // backing out. Another pouch cannot renew this peace.
      makeRoom(q,now,2.18)
   }
 }
 function grace(q,now){
   return q&&q.granted!=null&&!q.ended?max(0,q.from+q.wait-now):0
 }
 // The weapon is a real moving object for its first half second.
 // Follow the butt as it bounces. Don't turn the feet or redirect the
 // hands used by a companion to decide whether the man surrendered.
 function looseGaze(e,gun,t){
   if(!e.lostGun||!gun||t<=.04||t>=.96)return null;
   const x=gun.x-e.x,z=gun.z-e.z,s=sin(e.dir),c=cos(e.dir);
   const along=max(.52,s*x+c*z),across=c*x-s*z;
   const low=max(0,e.y+1.42-gun.y);
   const weight=ramp((t-.04)/.245)*(1-ramp((t-.54)/.42));
   return {yaw:.58*atan2(across,along)*weight,
      gaze:min(.37,.38*atan2(low,along))*weight,weight}
 }
 // Fold the result into a single beat. Once the player has turned,
 // fired again or attended to a new danger, it cannot repeat later.
 function parting(note,now,shot,busy){
   if(!note||note.finished)return false;
   const age=now-note.at;
   if(shot!==note.at||busy||age>=1.52){note.finished=true;return false}
   if(age<1.1)return false;
   note.finished=true;
   return true
 }
 function gesture(e,now,gun=null){
   if(e.disarmed&&e.departure!=null){
     const t=max(0,now-e.departure),up=ramp(t/.33),raise=up*(1-ramp((t-1.04)/.63));
     const job=()=>{};
     job.yaw=(e.side||1)*.36*raise*ramp((t-.44)/.44);
     job.gaze=.21*raise;
     if(e.sleeveRoad?.asked&&t>.846){
        const hear=ramp((t-.846)/.277);
        job.yaw+=(e.sleeveRoad.look-job.yaw)*hear;
        job.gaze+=.087*hear
     }
     const glance=looseGaze(e,gun||e.lostGun,t);
     if(glance){
        job.yaw=job.yaw*(1-glance.weight)+glance.yaw;
        job.gaze+=glance.gaze
     }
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
   if(q?.yielded!=null&&!e.bash&&!e.stun&&e.hp&&(!e.reload||grace(q,now))){
     const age=now-q.from;
     const lower=(e.reload?ramp((now-q.granted)/.31):ramp(age/.31))*(1-ramp((age-q.wait+.45)/.45));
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
     const room=grace(q,now);
     if(room){
        // A second witness waits until the rider reaches the gun.
        // Their hands answer one another, never in a mirrored row.
        const follow=q.second&&q.readAt!=null;
        const t=follow?now-q.readAt:now-q.granted;
        // Look down the length of the fallen gun. The man who called
        // the halt turns an open palm toward the ground, then watches
        // the rider. His other hand stays on his gun.
        const nod=ramp(t/.29)*(1-ramp((t-.87)/.45));
        job.yaw+=q.seeDown*nod;
        job.gaze+=.295*nod;
        if((q.signalman||follow)&&nod>0){
           const sweep=ramp((t-.187)/.625);
           job.point=nod;job.sweep=.89;job.offer=true;job.stay=true;
           job.hands=(side,wrist)=>{
              if(side<0)return;
              wrist.x+=(.357+(follow?.18:.081)*q.lowSide*sweep-wrist.x)*nod;
              wrist.y+=(1.354-(follow?.156:.24)*sweep-.17*e.cover-.11*(e.knee||0)-wrist.y)*nod;
              wrist.z+=(.364+.135*sweep-wrist.z)*nod
           }
        }
        const lift=barrelLift(q,now,room);
        if(lift&&!e.reload){
           const low=job;
           const warn=barrel=>{low(barrel);barrel.rotation.x-=.31*lift;barrel.position.y+=.04*lift};
           Object.assign(warn,job);warn.gaze-=.17*lift;
           return warn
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
     if(pause){
       // Lower the muzzle away from both knees. Turn from the grip so
       // the metal stays clear of the coat as the free palm comes up.
       barrel.position.x-=.046*amount;
       // With his free hand high the stock rests against his hip.
       // During that pause he cannot also be pumping the ramrod.
       // Keep the tremor, but decouple the tip from the reload cycle.
       const bend=max(e.knee||0,e.stoop||0);
       if(e.tucked){
         barrel.position.y-=.105*amount*(1-.44*bend);
         barrel.position.z+=.026*amount
       }
       const down=e.tucked?.877-.454*bend:.636-.535*bend;
       barrel.rotation.x+=(down-barrel.rotation.x)*(.946*amount);
       barrel.rotation.y+=((e.tucked||-.883)-barrel.rotation.y)*amount
     }else barrel.rotation.y-=.35*amount
   };
   const help=pause&&e.helpLook;
   job.yaw=help?help.turn*amount*(1-ramp((t-.22-help.delay)/.33)):
       (e.side||1)*.59*amount*(1-ramp((t-.31)/.43));
   job.gaze=-.17*amount;
   if(pause&&t>.068){
      const open=lifted(e);
      job.offer=true;job.point=open;job.sweep=.035;
      job.hands=(s,w)=>{if(s>0)offerHand(w,e,open)};
      if(open>.82&&e.unit?.worldContact)job.contact=(side,w,centre)=>{
         if(side<0)return;
         const joint=centre||w;
         const hand=e.askingHand||(e.askingHand={tip:joint.clone()});
         e.unit.worldContact(hand.tip.copy(joint));hand.at=now;hand.shot=e.fired
      }
   }
   return job
 }
 function page(kit){
   if(!kit?.disarmed?.length)return null;
   const first=kit.disarmed[0],blue=(first>>1&7)%3===1;
   const struck=kit.fallen.some(i=>(i&~1)===first);
   if(kit.firstLoose)return {place:'一声脆响',company:blue?'蓝衣':'红衣',
      words:struck?'他的枪落了。我的枪还在手里。我又开了一枪。':
        '我以为铁碰铁的动静比枪声响。等耳朵里安静下来，只听见他那双靴子越跑越远。'}
   const words=struck?'我朝他摆手，让他走。他信了。后来那声枪响，我还听得见。':
     blue?'他把枪搁下，举起两只手。一只袖口开了线。他往后走，一边走，一边还想拿牙去咬那根线。':
       '他把枪一松，双手举过肩，掌心跟我的一个颜色。都是黑的。都是刚抹过火药的。';
   return {place:'放下枪的人',company:blue?'蓝衣':'红衣',words}
 }
 return {parting,waitForGrip,withinReach,broughtAway,grace,cover,glance,ready,willing,lifted,answering,exposed,corner,reload,finish,cancel,tick,gesture,page}
})();

// A guard under the sight can ask his own side to wait before giving
// up his weapon. Sound attracts a glance. Sight of actual raised fingers
// earns the pause. The final, committed part of a shot cannot be recalled.
function makeGardenIntercession(point,line,voice){
 const {hypot,atan2,cos,sin,max,min}=Math;
 const ramp=t=>{t=max(0,min(1,t));return t*t*(3-2*t)};
 const turn=(observer,speaker)=>{
    const a=atan2(speaker.x-observer.x,speaker.z-observer.z)-observer.dir;
    return atan2(sin(a),cos(a))
 };
 const hearing=(o,e)=>o!==e&&o.hp&&o.alarm&&!o.duck&&!o.stun&&o.departure==null&&
    !o.bash&&!o.holdFire&&!o.gateSign&&!o.muster&&!o.buddy&&!o.tarry&&!o.doubt&&
    !o.signal&&!o.bound&&!o.reload&&!o.trace&&!o.inquiry&&!o.retreat&&!o.relief&&
    !o.sighted&&!o.fire&&o.approach!=='waiting'&&o.dist>2.72&&
    (!o.warning||o.trigger>.23);
 const offered=e=>e?.hp&&e.departure==null&&e.doubt>0&&e.reload&&
    !e.duck&&!e.stun&&!e.bash&&!e.tarry&&!e.buddy&&e.clear;
 let pact=null,after=0,fading=false;
 function end(){
    if(pact&&pact.e.truce===pact.truce)pact.e.truce=null;
    pact=null
 }
 function clear(team){
    end();after=0;fading=false;
    if(team)for(const e of team)e.peerYaw=e.peerNod=e.peerJaw=e.checkFire=0
 }
 function start(team,e,now){
    if(!offered(e)||!team.includes(e)||e.askedOnce===e.fired||!GardenMercy.ready(e)||e.doubt<.47)return;
    const crew=[];
    for(const o of team){
       if(!hearing(o,e))continue;
       const d=hypot(e.x-o.x,e.z-o.z);
       if(d<.81||d>10.27)continue;
       crew.push({o,d,at:now+.08+.012*d+.024*Math.abs(turn(o,e))})
    }
    if(!crew.length)return;
    e.askedOnce=e.fired;after=now+5.4;
    const mate=crew.filter(({o})=>!!o.unit?.french===!!e.unit?.french).sort((a,b)=>a.d-b.d)[0]?.o;
    const truce=e.truce={shot:e.fired,accepted:false};
    pact={e,shot:e.fired,from:now,crew,mate,truce};
    voice(e,false,mate)
 }
 const jaw=t=>ramp(t/.07)*(1-ramp((t-.116)/.064))+.86*ramp((t-.205)/.08)*(1-ramp((t-.37)/.154));
 function tick(team,who,level,now,dt,firedAt,allow){
    if(!pact&&who&&allow&&level!==2&&now>=after&&now-firedAt>1.15)start(team,who,now);
    if(!pact&&!fading)return;
    fading=false;
    let hero=null,spoke=0;
    if(pact){
       const {e,shot,from}=pact;
       const handover=e.disarmed&&e.departure!=null&&now-e.departure<.91;
       // Allow a full answer after a real reply. The time it took
       // for his mate to turn and speak never counts against the player.
       const late=pact.reply!=null?now>=pact.truce.until:now-from>(level===0?3.62:2.82);
       const cut=pact.answer&&(!team.includes(pact.answer)||!hearing(pact.answer,e));
       if(!allow||level===2||firedAt>=from||!team.includes(e)||e.fired!==shot||
          !handover&&(who!==e||!offered(e)||e.truce!==pact.truce||late||cut||!GardenMercy.answering(e,level)))end();
       else if(!handover){hero=e;spoke=jaw(now-from)}
    }
    for(const o of team){
       let look=0,nod=0,words=o===hero?spoke:0;
       o.checkFire=0;
       if(pact){
          const {e,crew,from}=pact;
          const member=crew.find(w=>w.o===o);
          if(member&&!member.over){
             const t=now-member.at;
             if(!hearing(o,e))member.over=true;
             else if(t>=0){
                const a=turn(o,e);
                if(!e.disarmed){
                   const angle=o.peerYaw||0,hand=e.askingHand;
                   look=max(-.97,min(.97,a))*(1-ramp((t-.61)/.47));
                   if(member.read==null&&t<.88&&t>=.106&&cos(a-angle)>.25&&
                      hand&&hand.shot===pact.shot&&now-hand.at>=0&&now-hand.at<.19&&hand.tip.y>e.y+1.28&&
                      line(point(o.x,o.y+1.63-.2*(o.cover||0),o.z),hand.tip))member.read=now;
                   if(member.read==null&&t>=.89)member.over=true
                }
                if(member.read!=null&&!member.over){
                   o.checkFire=1;
                   const age=now-member.read;
                   nod=.235*ramp(age/.18)*(1-ramp((age-.33)/.32));
                   if(!e.disarmed&&pact.reply==null&&now-from>.935&&
                      (!pact.mate||pact.mate===o||now-from>1.21)){
                      pact.reply=now;pact.answer=o;
                      pact.truce.accepted=true;
                      pact.truce.until=now+(level===0?6.4:4.65);
                      voice(o,true,e)
                   }
                   if(pact.answer===o)words=jaw(now-pact.reply)
                }
             }
          }
       }
       const ease=(u,w,rate)=>max(u-rate*dt,min(u+rate*dt,w));
       o.peerYaw=ease(o.peerYaw||0,look,4.72);
       o.peerNod=ease(o.peerNod||0,nod-.096*words,2.37);
       o.peerJaw=ease(o.peerJaw||0,words,14);
       if(o.peerJaw||o.peerYaw||o.peerNod||o.checkFire)fading=true
    }
 }
 function report(){
    if(!pact)return null;
    return {speaker:pact.e.number,called:pact.mate?.number,reply:pact.answer?.number,
       until:pact.truce.until,
       looking:pact.crew.filter(a=>!a.over&&Math.abs(a.o.peerYaw)>.18).map(a=>a.o.number),
       waiting:pact.crew.filter(a=>!!a.o.checkFire).map(a=>a.o.number)}
 }
 return {tick,clear,report}
}
