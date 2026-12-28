// A man on his back can raise a hand. The other man has to see it,
// leave his post, and reach that side on foot. Neither gets a new life.
function makeGardenComrade(T,nav,streets,sight,noise,witness){
 const {abs,sin,cos,max,min,hypot,atan2,ceil}=Math;
 const d=(a,b)=>hypot(a.x-b.x,a.z-b.z),toward=(a,b)=>atan2(b.x-a.x,b.z-a.z);
 const easing=u=>{u=max(0,min(1,u));return u*u*(3-2*u)};
 const v=(x,y,z)=>new T.Vector3(x,y,z);
 // Align the contact frame with the actual fall and the actor's scale.
 // The feet are at the root. Local +Y runs along his back on the ground.
 function bed(f){
   const sign=f.handed,r=f.dir,a=r+sign*(.36+.23*(f.idx%3)+(f.close?.12:0));
   const x=f.x-.14*(sign*cos(r)+sin(r)),z=f.z+.14*(sign*sin(r)-cos(r));
   const right=cos(a),front=sin(a),scale=f.unit.fallScale;
   return (across,along,h)=>v(x+(right*across-front*along)*scale,
     f.y+h*scale,z-(front*across+right*along)*scale)
 }
 function place(f,side){
   const point=bed(f),joint=point(.31*side-.103*f.handed,1.273,.636);
   // The unoccupied hand is on the left. Give its elbow room.
   const home=point(.734*side-.103*f.handed,1.273+.169*side,0);
   const face=point(0,1.273+.169*side,0);
   const aim=toward(home,face);
   home.y=nav.floor(home.x,home.z,f.y);
   return {joint,home,aim,side}
 }
 function settle(a){
   const {f}=a;
   a.pad=bed(f)(.035*a.side-.09*f.handed,1.15,.391);
   a.press=a.pad.clone();a.press.y+=.039;
   return a
 }
 // The wounded man can make the last movement himself. This is a
 // candidate only. Do not reserve the hand before the player acts.
 function alone(f){
   if(!f.wounded||f.hp||f.fellow||f.selfCare||f.retired||!f.unit.root.visible||
      f.restSince!=null||f.departure!=null||f.die<1.46||f.die>3.37||!f.aidHands?.contactAt)return null;
   return settle({...place(f,f.aidSide||f.handed),f,phase:'alone'})
 }
 function path(e,friend,team,site){
   const b=site.home;
   if(abs(b.y-friend.y)>.084||!nav.clear(b.x,b.z,b.y,.394)||!streets.free(b.x,b.z,.42))return false;
   // No diagonal through the fallen man, a bystander, a wall or a step.
   const head=bed(friend)(0,1.48,0),foot=bed(friend)(0,.22,0);
   const vx=head.x-foot.x,vz=head.z-foot.z;
   let height=e.y;
   const n=max(1,ceil(d(e,b)/.24));
   for(let i=1;i<=n;i++){
     const x=e.x+(b.x-e.x)*i/n,z=e.z+(b.z-e.z)*i/n;
     const k=max(0,min(1,((x-foot.x)*vx+(z-foot.z)*vz)/(vx*vx+vz*vz)));
     if(hypot(x-foot.x-k*vx,z-foot.z-k*vz)<.45||
        !nav.clear(x,z,height,.329)||!streets.free(x,z,.331)||
        team.some(o=>o!==e&&o.hp&&o.approach!=='waiting'&&hypot(x-o.x,z-o.z)<.88))return false;
     const y=nav.floor(x,z,height);
     if(abs(height-y)>.24)return false;
     height=y
   }
   return true
 }
 function sees(e,q){
   return sight(v(e.x,e.y+1.61-.18*e.cover-.39*(e.knee||0),e.z),q)
 }
 function free(e,now){
   return !!(e.hp&&e.approach!=='waiting'&&e.departure==null&&!e.pathIn?.length&&!e.forward&&
     !e.street&&!e.tarry&&!e.bash&&!e.stun&&!e.warning&&!e.fire&&!e.buddy&&!e.retreat&&!e.doubt&&
     !e.duck&&!e.bound&&(!e.relief||e.relief.wait||e.relief.state==='look')&&!e.trace&&!e.signal&&!e.attention&&!e.inquiry&&!e.holdFire&&
     !(e.drawnTo>now||e.braveAt>now||e.balanceAt>now||e.afterAid>now)&&e.role!=='looting')
 }
 function discover(f,team,now){
   const places=[place(f,1),place(f,-1)];
   let best=null,least=Infinity;
   for(const e of team){
     if(!free(e,now))continue;
     const r=d(e,f);
     if(r>9.6||r<.53||e.clear&&e.dist<5.15)continue;
     const forward=cos(toward(e,f)-e.dir);
     // A cry can draw a glance from the side. It cannot reveal a
     // location behind a closed board or across a smoke bank.
     if(forward<(r<6.7?-.57:.11))continue;
     if(e.clear&&!team.some(o=>o!==e&&o.hp&&o.approach!=='waiting'&&!o.bash&&d(e,o)<15))continue;
     for(const p of places){
       const length=d(e,p.home),cost=length+.64*(1-forward)+((e.idx%3===1)===(f.idx%3===1)?0:.56);
       if(cost>=least||length>9.8||!sees(e,p.joint)||!path(e,f,team,p))continue;
       best={...p,e,f};least=cost
     }
   }
   return best
 }
 function end(e,now){
   const a=e.buddy;
   if(!a)return;
   const f=a.f;
   // He keeps the barrel lowered a while after accepting the
   // dressing, even if a comrade missed his gesture.
   if(a.accepted&&e.hp&&!a.broken)e.tarry={x:f.x,z:f.z,from:a.accepted,helped:true};
   e.buddy=null;f.fellow=null;f.restSince=now;
   e.setFeet=now+.32;e.afterAid=now+6;e.traceAfter=now+1.08;
   e.check=0;e.blocked=0;e.trigger=max(e.trigger,1.49);
   GardenPatrol.stop(e)
 }
 function change(a,phase,now){a.phase=phase;a.since=now}
 function plan(team,now,allowed,fired){
   let working=false;
   for(const e of team){
     const a=e.buddy;if(!a)continue;
     const lost=!allowed||!team.includes(a.f)||!e.hp||e.stun||e.signal||e.bash||e.duck||e.inquiry||e.trace||
       a.f.retired||e.departure!=null||e.approach==='waiting'||e.relief;
     if(lost){end(e,now);continue}
     // A second, audible shot or a comrade moving into his path makes
     // him break off. A hidden player's change of aim is not a sound.
     if(a.phase!=='up'&&fired>a.start&&now-fired<.24){a.broken=true;change(a,'up',now)}
     working=true
   }
   if(!allowed||working)return;
   for(const f of team){
     if(!f.wounded||f.hp||f.selfCare||f.retired||f.restSince!=null||f.departure!=null||f.die<.85||f.die>4.12)continue;
     if(!f.cried){f.cried=true;noise('hailLow',f)}
     if(now-f.traumaAt<.93||f.nextAid>now||now-fired<.88)continue;
     f.nextAid=now+.31;
     const a=discover(f,team,now);
     if(!a)continue;
     const {e}=a;
     f.fellow=e;e.buddy=a;a.start=now;a.clasp=0;a.level=a.joint.y;
     settle(a);
     a.look=0;a.caution=0;
     change(a,'look',now);
     e.check=0;e.blocked=0;e.warning=0;e.sighted=null;
     // Before setting off to reload he can choose the closer hand.
     // The half-loaded musket stays in that state until he lets go.
     e.relief=null;
     e.trigger=max(1.61,e.trigger);GardenPatrol.stop(e);
     break
   }
 }
 function tick(e,p,now,dt,walk,aimed){
   const a=e.buddy;
   if(!a)return false;
   const f=a.f;
   if(a.phase!=='up'){
     const looking=cos(toward(e,p)-e.dir)>.14;
     const threat=e.clear&&(e.dist<3.66||looking&&aimed);
     a.threat=threat?(a.threat||0)+dt:0;
     if(a.threat>.21)a.broken=true;
     if(a.broken||now-a.start>(a.sent?15.94:9.85)||e.blocked>.43||!streets.free(a.home.x,a.home.z,.33))
       change(a,'up',now)
   }
   const age=now-a.since;
   e.trigger=max(e.trigger,1.42);
   e.cover=max(0,e.cover-dt*2.9);
   if(a.phase==='look'){
     GardenPatrol.stop(e);
     const angle=GardenPatrol.face(e,toward(e,a.joint),dt,4.7);
     if(age>.32&&angle<.34||age>.95){
       if(!sees(e,a.joint))change(a,'up',now);
       else change(a,'go',now)
     }
   }else if(a.phase==='go'){
     if(walk(e,a.home.x,a.home.z,2.52,dt,.067)){
       GardenPatrol.stop(e);
       change(a,'turn',now)
     }else if(age>4.68)change(a,'up',now)
   }else if(a.phase==='turn'){
     GardenPatrol.stop(e);
     if(GardenPatrol.face(e,a.aim,dt,5.41)<.047)change(a,'kneel',now)
   }else if(a.phase==='kneel'){
     GardenPatrol.stop(e);
     GardenPatrol.face(e,a.aim,dt,3.2);
     if(age>.45&&e.knee>.98)change(a,'hand',now)
   }else if(a.phase==='hand'){
     GardenPatrol.stop(e);
     a.clasp=easing(age/.34);
     // Settle both hands together, then look up over the breathing man.
     // He is vulnerable here. The soldier beside him still has a gun.
     a.joint.y=a.level+.024*easing(age/.43)-.055*easing((age-.7)/.84)+.007*sin(age*4.39);
     a.look=easing((age-1.17)/.51)*(1-easing((age-2.26)/.63));
     a.caution=e.clear?Math.sign(sin(toward(e,p)-e.dir)):-a.side;
     if(!a.met&&age>.46){
        a.met=true;
        noise('grasp',f)
     }
     // The player may turn towards the sound a beat late. Record only
     // what comes into view before the two hands part.
     if(a.met&&!a.noticed&&!a.accepted&&!(a.checkAfter>now)){
        a.noticed=witness(e,f);a.checkAfter=now+.117
     }
     if(a.accepted){
        // Turn toward the file and show an empty palm for one beat.
        const since=now-a.accepted;
        a.placed=easing((since-.17)/.53);
        a.look=easing(since/.26)*(1-easing((since-1.72)/.49));
        a.caution=a.signalSide||1;
        a.wave=easing((since-.12)/.29)*(1-easing((since-1.47)/.36));
        if(since>4.34)change(a,'up',now)
     }else if(a.sent?now-max(a.since,a.sent)>1.72:age>4.04)change(a,'up',now)
   }else{
     GardenPatrol.stop(e);a.clasp=max(0,a.clasp-dt*3.78);a.look=max(0,a.look-dt*4);
     if(age>.52){end(e,now);return false}
   }
   return true
 }
 // A cry draws eyes, never a truce by itself. The other man can
 // turn his head without giving up his cover or steering his feet.
 function call(e,team,now){
    const a=e.buddy;
    if(!a?.accepted||a.called||a.broken||a.phase!=='hand'||now-a.accepted<.135)return;
    a.called=now;
    noise('palmCall',e);
    let close=16;
    for(const o of team){
      if(o===e||!o.hp||o.approach==='waiting'||o.departure!=null||o.bash||o.signal||
          o.inquiry||o.trace||o.duck||o.stun||o.bound||o.role==='looting')continue;
      const length=d(o,e);
      if(length>15.7)continue;
      o.listeningFor={e,a,at:now+.139+.013*length};
      if(length<close){
         a.signalSide=Math.sign(sin(toward(e,o)-e.dir))||1;close=length
      }
    }
 }
 // A man who has put his musket down can call out as he raises both
 // hands. Only nearby members of his own file hear the call. Seeing a
 // palm is decided later, against its posed position and the scene.
 function appeal(e,team,now){
    const a=e.appeal={accepted:now,hands:[v(0,0,0),v(0,0,0)],raised:0,seen:0};
    let listeners=0;
    for(const o of team){
       if(o===e||!o.hp||!o.alarm||o.approach==='waiting'||o.departure!=null||o.buddy||o.tarry||
          o.bash||o.stun||o.signal||o.inquiry||o.trace||o.duck||o.retreat||o.doubt||o.listeningFor||o.role==='looting')continue;
       const r=d(o,e);
       if(r>15.7)continue;
       const side=toward(o,e)-o.dir;
       const turn=abs(atan2(sin(side),cos(side)));
       const sameFile=(o.idx%3===1)===(e.idx%3===1);
       // Locate the call, then read two open hands. A face-on man
       // recognises his own file sooner than a man turning from a reload.
       const at=now+.082+.014*r+.045*turn+(sameFile?0:.13);
       o.listeningFor={e,a,at,read:at+.08+.071*turn+(o.reload?.103:0),offered:true};
       listeners++
    }
    if(listeners)noise('palmCall',e)
 }
 // The moving white cloth first draws a glance. It cannot cancel a
 // shot on its own. He must see it again in the outstretched hand.
 function seeRoll(o,level,roll){
    if(!o.hp||!o.alarm||o.approach==='waiting'||o.departure!=null||
       o.buddy||o.tarry||o.ranks||o.signal||o.stun||o.bash||o.giver||o.bound||
       o.duck||o.trace||o.inquiry||o.retreat||o.fire||o.listeningFor||
       o.relief&&o.relief.state!=='down'||o.warning&&o.trigger<.26)return false;
    const b=toward(o,roll)-o.dir-(o.hailYaw||0);
    return d(o,roll)<13&&cos(b)>.14&&sight(v(o.x,level,o.z),roll)
 }
 function glance(o,now,dt,level,roll){
    const job=o.listeningFor;
    let angle=0;
    if(job){
      const {e,a,at,offered}=job;
      const gone=offered?e.appeal!==a||!e.disarmed||e.departure==null||e.die>=1||now-a.accepted>1.39:
         e.buddy!==a||a.broken||a.phase!=='hand'||now-a.accepted>1.86;
      if(!o.hp||o.departure!=null||gone||o.bash||o.stun)o.listeningFor=null;
      else if(now>=at&&(!o.warning||offered&&o.trigger>.23)&&!o.sighted&&!o.fire&&(!o.tarry||o.tarry.watched===e.number)&&
         !o.trace&&!o.inquiry&&!o.buddy&&!o.signal&&!o.duck&&!o.bound){
        const b=toward(o,e)-o.dir,side=atan2(sin(b),cos(b));
        angle=min(.97,max(-.97,side));
        const tip=e.aidHands?.signalAt;
        // Use last frame's posed knuckles. A gate or smoke can block
        // the hand even when the top of the cap is clearly visible.
        if(cos(side-(o.hailYaw||0))>.16&&(!o.relief||o.relief.state==='down')){
           const eye=v(o.x,level,o.z);
           const sign=offered?now>=job.read&&a.raised>.73&&now-a.posed<.19&&a.hands.some(q=>q.y>e.y+1.39&&sight(eye,q)):
             a.wave>.63&&tip&&sight(eye,tip);
           if(sign){
              o.listeningFor=null;
              return e
           }
        }
      }
    }
    if(roll&&seeRoll(o,level,roll)){
       const b=toward(o,roll)-o.dir;
       angle=min(.79,max(-.79,atan2(sin(b),cos(b))))
    }
    const old=o.hailYaw||0;
    if(angle||old){
       o.hailYaw=max(old-3.62*dt,min(old+3.62*dt,angle));
       if(abs(o.hailYaw)<.002)o.hailYaw=0
    }
    return null
 }
 function drill(e){
   const a=e.buddy;
   return a.phase==='kneel'||a.phase==='hand'||a.clasp>0?1:0
 }
 function slide(f,now,dt){
   const a=f.selfCare;
   if(a){
      // The throw takes time. Start bending the elbow only once
      // the cloth actually touches the hand, even on a slow frame.
      if(a.accepted!=null){
         const age=now-a.accepted;
         a.placed=easing((age-.17)/.56);
         if(age>1.17&&f.restSince==null)f.restSince=now;
         if(f.restSince!=null&&now-f.restSince>.52)f.selfCare=null
      }
      return
   }
   if(f.fellow||f.restSince!=null||f.die<4.14||f.die>=5.34)return;
   // Push with the heels along the same axis as the fall. Stop if
   // his head would pass through a crate even when his boots fit.
   const frame=bed(f),to=frame(0,1,0),base=frame(0,0,0);
   // Raise a hand or push with the elbows. No skating on his back
   // while he is waiting for another man to decide.
   const pace=.44*dt*(.55+.45*sin(now*4.2))*easing((f.die-4.14)/.18)*easing((5.34-f.die)/.25);
   const dx=(to.x-base.x)*pace,dz=(to.z-base.z)*pace;
   const x=f.x+dx,z=f.z+dz,head=frame(0,1.59,0);
   if(nav.line(f.x,f.z,x,z,.35,f.y)&&streets.free(x,z,.35)&&
      nav.clear(head.x+dx,head.z+dz,f.y,.247)&&streets.free(head.x+dx,head.z+dz,.247)){
     f.x=x;f.z=z;f.y=nav.floor(x,z,f.y)
   }
 }
 function gesture(e,now){
   const a=e.buddy||e.fellow?.buddy||e.selfCare;
   const hurt=!e.hp&&e.wounded&&e.departure==null;
   if(!a&&!hurt)return null;
   let w=e.aidHands;
   if(!w){
     const hand=v(0,0,0),palm=v(0,0,0),want=v(0,0,0),near=v(0,0,0),axis=v(0,0,0);
     w=e.aidHands=gun=>{
        if(w.prone)return;
        const k=w.letGo;
        // Keep the stock in his right hand. Tilt the muzzle away
        // from the prone man's face before freeing the other palm.
        gun.position.x+=(-.341-gun.position.x)*k;
        gun.position.y+=(.989-gun.position.y)*k;
        gun.position.z+=(.073-gun.position.z)*k;
        gun.rotation.x+=(-1.26-gun.rotation.x)*k;
        gun.rotation.y+=(-.49-gun.rotation.y)*k;
        gun.rotation.z+=(-.12-gun.rotation.z)*k
     };
     w.axis=axis;
     // Read the hand at its posed height. A man looking down the
     // barrel will otherwise keep staring at the paving as he runs.
     // Work in the same frame as the wrists so slopes, strides and
     // the last turn into a kneel don't move his feet or his aim.
     const eye=v(0,0,0);
     w.faceWrist=head=>{
        if(!w.follow||w.prone)return;
        e.unit.localContact(eye.copy(w.fingers||w.anchor));
        eye.sub(head.position);
        const yaw=max(-.89,min(.89,atan2(eye.x,eye.z)));
        const down=max(-.36,min(.96,atan2(-eye.y,hypot(eye.x,eye.z))));
        const r=head.rotation,k=w.follow;
        r.set(r.x+(down-r.x)*k,r.y+(yaw-r.y)*k,r.z,r.order)
     };
     w.hands=(side,q)=>{
       if(w.reachSide!==side)return;
       if(w.prone){
          want.set(side*.311,.982,-.094);
          q.lerp(want,w.letGo)
       }else{
          want.set(.233,.987,.321);
          q.lerp(want,w.letGo)
       }
       if(w.touch){
          const turn=w.prone?1:-1;
          want.copy(w.anchor);near.copy(w.anchor);
          const yaw=w.aim;
          // The two wrists remain a palm's width apart. Both hands
          // follow one world point, including on uneven paving.
          // Stagger the centres of the palms by their thickness.
          // The fingers wrap past each other, rather than through a wrist.
          want.x+=turn*(.068*sin(yaw)+.011*cos(yaw));
          want.z+=turn*(.068*cos(yaw)-.011*sin(yaw));want.y-=turn*.021;
          near.x-=turn*(.09*sin(yaw)-.011*cos(yaw));
          near.z-=turn*(.09*cos(yaw)+.011*sin(yaw));near.y-=turn*.021;
          // Show the open palm beyond the top edge of the low box.
          // Rotate it back down before reaching into the other hand.
          if(w.prone&&w.upturned)near.y+=.185*w.upturned;
          e.unit.localContact(want);e.unit.localContact(near);
          axis.subVectors(near,want).normalize();
          q.lerp(want,w.touch);
          if(w.wave){
             q.lerp(near.set(.36,1.672,.29),w.wave);
             axis.lerp(want.set(.16,.967,.19),w.wave).normalize()
          }
       }else axis.set(0,.13,1).normalize()
     };
     w.contact=(side,q,c)=>{
       if(w.reachSide!==side||w.touch<.999)return;
       if(w.wave){
          if(w.wave>.5)w.signalAt=e.unit.worldContact(palm.copy(c||q));
          return
       }
       e.unit.worldContact(hand.copy(q));
       w.contactAt=hand;
       w.palmAt=c?e.unit.worldContact(palm.copy(c)):null
     }
   }
   w.prone=hurt;w.wave=0;w.contactAt=null;w.palmAt=null;w.signalAt=null;
   if(hurt){
      const t=e.die;
      const fade=e.restSince!=null?1-easing((now-e.restSince)/.48):a?1:1-easing((t-3.42)/.71);
      const reach=easing((t-.78)/.64)*fade;
      if(!reach)return null;
      const side=a?a.side:e.aidSide||e.handed;
      e.aidSide=side;
      w.reachSide=side;w.gaze=(.22+.045*sin(t*4.6))*reach;w.yaw=.32*side*reach;
      w.letGo=reach;w.touch=reach;
      const resting=a||place(e,side);
      if(!w.anchor)w.anchor=v(0,0,0);
      // Show the palm over the lip of a low crate, with the tremor
      // at the top of the reach. Ease it back into the other hand.
      const lift=!a||['look','go','turn','alone'].includes(a.phase)?1:
         a.phase==='kneel'?1-easing((now-a.since)/.413):0;
      w.anchor.copy(resting.joint);
      w.upturned=lift*(1-(a?.placed||0));
      w.anchor.y+=lift*.099+(1-(a?.clasp||0))*(.039-lift*.021)*sin(t*7.53);
      if(a?.placed)w.anchor.lerp(a.press,a.placed);
      w.aim=resting.aim
   }else{
      w.reachSide=1;w.gaze=.18+.43*e.knee-.47*a.look+.045*sin(now*3.97);
      w.yaw=.02*sin((now-a.since)*3.41)+a.look*a.caution*.67;
      w.letGo=e.knee;w.touch=a.clasp;w.wave=a.phase==='hand'?a.wave||0:0;
      if(!w.anchor)w.anchor=v(0,0,0);
      w.anchor.copy(a.joint);
      // On the cry his eyes lead the turn. Break eye contact while
      // checking for danger and when signalling the rest of the file.
      w.fingers=a.f.aidHands?.contactAt;
      // He checks the stones on the way over. Keep a little of the
      // gait and breath even as he leans in to take the man's hand.
      const stride=e.gait||0;
      const step=.148+.12*sin((now-a.start)*4.28);
      w.follow=(.882-step*stride)*easing((now-a.start+.039)/.252)*
         (1-a.look)*(a.phase==='up'?1-easing((now-a.since)/.36):1);
      if(a.placed){
         const release=a.placed*(1-(a.wave||0));
         // Rest the offered hand on his own knee after the signal.
         w.touch*=1-release;
      }
      w.aim=a.aim
   }
   return w
 }
 function report(e){
   const a=e.buddy;
   if(!a)return null;
   const l=e.aidHands?.contactAt,r=a.f.aidHands?.contactAt;
   const L=e.aidHands?.palmAt,R=a.f.aidHands?.palmAt;
   const clasped=l&&r&&!a.wave&&a.clasp>.999&&!a.placed;
   return {phase:a.phase,id:a.f.number,side:a.side,x:a.home.x,z:a.home.z,
     clasp:a.clasp,met:!!a.met,accepted:!!a.accepted,wave:a.wave||0,gap:clasped?l.distanceTo(r):null,
     palms:clasped&&L&&R?L.distanceTo(R):null}
 }
 return {plan,alone,slide,tick,end,drill,gesture,report,call,appeal,glance,seeRoll}
}
