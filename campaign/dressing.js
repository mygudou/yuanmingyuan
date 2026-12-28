// Shunzi has one small, tightly rolled dressing to spare. The arc is
// previewed against the same doors and planks as a ball. Nothing is
// deducted for an obstructed throw. A missed roll stays on the ground.
function makeGardenDressing(T,layer,nav,streets,clear,smoke){
 const {hypot,min,max,sin,cos,PI,abs}=Math;
 const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const root=new T.Group();layer.add(root);
 root.name='隔着枪声 · 一卷布';root.visible=false;
 const cotton=new T.MeshLambertMaterial({color:0xffefcd});
 const thread=new T.MeshLambertMaterial({color:0x803f2c});
 const seam=new T.MeshLambertMaterial({color:0xcaad85});
 function add(g,m){
   const o=new T.Mesh(g,m);root.add(o);return o
 }
 const roll=(h,r,m)=>{
   const o=add(new T.CylinderGeometry(r*.98,r,h,18),m);
   o.rotation.z=PI/2;return o
 };
 roll(.213,.064,cotton);roll(.029,.066,thread);
 roll(.007,.066,seam).position.x=.085;
 roll(.006,.065,seam).position.x=-.084;
 const spiral=[];
 for(let i=0;i<=42;i++){
   const r=.011+.00107*i;
   spiral.push(v(-.107,sin(i*.48)*r,cos(i*.48)*r))
 }
 add(new T.TubeGeometry(new T.CatmullRomCurve3(spiral),48,.0026,4,false),seam);
 const tail=add(new T.BoxGeometry(.17,.006,.071),cotton);
 tail.position.set(0,-.054,.043);tail.rotation.x=-.26;
 const knot=add(new T.BoxGeometry(.045,.024,.048),thread);
 knot.position.set(.003,.062,.009);knot.rotation.y=.82;
 const last=v(),next=v(),from=v(),to=v(),seen=v();
 const face=v(),wrist=v();
 function shoulder(out,p,yaw,eye){
    return out.set(p.x-.144*cos(yaw)+.494*sin(yaw),eye-.186,p.z-.144*sin(yaw)-.494*cos(yaw))
 }
 function unobstructed(a,b){
    const d=a.distanceTo(b);
    return d<.00001||clear(a,b)&&streets.reach(a,b,d)>=d-.001
 }
 let cast=null;
 const release=.292,extend=.103,recover=.607;
 const left=v(),right=v(),grip=v(),finger=v(),down=v(0,-1,0);
 const turnHand=new T.Quaternion(),toss={job:'offer',grip:v()};
 const smooth=u=>{u=max(0,min(1,u));return u*u*(3-2*u)};
 // One physical roll, shared by the player's field lens and both
 // hand rigs. During the windup the cloth is already out of the pack.
 function reach(q,u){
    const k=smooth(u),curl=sin(PI*u),x=cos(q.yaw),z=sin(q.yaw);
    root.position.copy(q.before);
    root.position.x-=.117*curl*x+.184*(1-k)*z;
    root.position.z-=.117*curl*z-.184*(1-k)*x;
    root.position.y-=.412*(1-k)+.156*curl;
    root.rotation.set(.86*(1-k),-q.yaw,.26-.83*curl);
    toss.grip.copy(root.position)
 }
 function motion(cam){
    const q=cast;
    if(!q||q.stopped||q.age>=recover)return null;
    const follow=smooth((q.age-release)/extend);
    if(q.age>release){
       const yaw=q.shoulderYaw??q.yaw;
       toss.grip.copy(wrist);
       toss.grip.x+=.065*follow*(sin(yaw)+cos(yaw));
       toss.grip.z+=.065*follow*(sin(yaw)-cos(yaw));
       toss.grip.y+=.061*follow
    }
    toss.camera=cam;
    toss.weight=smooth(q.age/.12)*(1-smooth((q.age-release-extend)/(recover-release-extend)));
    toss.open=smooth((q.age-release+.046)/.109);
    return toss
 }
 function lend(avatar,pose,gesture=toss){
    const u=avatar.g.userData,hold=u.storyHold,grasp=u.storyGrip;
    // In the garden model the left arm is +X. The gun stays in
    // the right hand so the player can cancel into a shot.
    avatar.g.worldToLocal(grip.copy(gesture.grip));
    const k=gesture.weight;
    u.storyHold=(s,arm,pole)=>{
       hold?.(s,arm,pole);if(s<0)return;
       // A crouch has moved the collar forward and down since this
       // frame began. Resolve the ring in the final shoulder frame.
       if(gesture.loop){
         avatar.g.worldToLocal(grip.copy(gesture.loop));
         finger.copy(grip).sub(arm.shoulder).normalize();
         left.copy(grip).addScaledVector(finger,-.103)
       }else{
         left.copy(grip);left.x+=.029;left.y-=.062;left.z-=.048
       }
       left.sub(arm.shoulder).clampLength(0,gesture.loop?.564:.573).add(arm.shoulder);
       arm.wrist.lerp(left,k);pole.lerp(right.set(.74,-.86,-.138),k)
    };
    u.storyGrip=(s,hand,support,i)=>{
       grasp?.(s,hand,support,i);if(s<0)return;
       turnHand.setFromUnitVectors(down,gesture.loop?finger:right.set(-.39,.56+.26*gesture.open,.68).normalize());
       hand.quaternion.slerp(turnHand,k);
       const curl=support.tools[i]?.mesh?.morphTargetInfluences;
       if(curl)curl[4]+=(.674-.58*gesture.open-curl[4])*k
    };
    try{pose()}finally{u.storyHold=hold;u.storyGrip=grasp}
 }
 // A missed roll stays at the actual landing spot. A later throw
 // leaves earlier ones there, even if another pair needs the cloth.
 const setAside=[];
 function releaseHand(q){
   if(q?.kind==='alone'&&q.e.selfCare===q.a&&q.a.accepted==null)q.e.selfCare=null
 }
 function removeOne(){releaseHand(cast);cast=null;root.visible=false}
 function reset(){
   removeOne();
   for(const q of setAside)q.prop.removeFromParent();
   setAside.length=0
 }
 function busy(){
   return cast&&cast.stage!=='ground'&&cast.stage!=='bound'&&
     !(cast.stage==='held'&&cast.at+cast.age-cast.touch>.78)
 }
 function stash(){
   if(!cast)return;
   const prop=root.clone(),owner=cast.stage==='ground'?null:cast.a.f;
   if(owner)prop.position.copy(cast.a.pad);
   layer.add(prop);setAside.push({prop,owner,id:cast.e.number});
   removeOne()
 }
 function arc(a,b,t,duration,out){
   out.lerpVectors(a,b,t);out.y+=4.905*duration*duration*t*(1-t);
   return out
 }
 function plan(e,p,yaw,eye,cam,cloth,solo){
   if(busy())return null;
   if(cloth<10&&(cast?.stage==='ground'||setAside.length)){
      let nearest=null,range=2.44;
      const check=(q,entry)=>{
         const d=hypot(q.x-p.x,q.z-p.z);
         if(d>range||abs(q.y-p.y)>.66||!nav.line(q.x,q.z,p.x,p.z,.14,p.y)||
            !clear(v(p.x,eye,p.z),q))return;
         nearest={kind:'take',entry};range=d
      };
      for(const entry of setAside)if(!entry.owner)check(entry.prop.position,entry);
      if(cast?.stage==='ground')check(root.position,cast);
      if(nearest)return nearest
   }
   const a=solo||e?.buddy;
   if(!cloth||!a||a.sent||a.broken)return null;
   // A raised hand can take the roll even before the other soldier
   // kneels. The cue follows the actual wrist, not an invisible soldier.
   const early=solo?a.f.aidHands?.contactAt:!a.met&&a.f.wounded&&a.f.fellow===e&&
      (a.phase==='go'||a.phase==='turn'||a.phase==='kneel'||a.phase==='hand')&&
      a.f.aidHands?.contactAt;
   if(!early&&(!a.met||a.phase!=='hand'||a.clasp<.97))return null;
   const d=hypot(a.joint.x-p.x,a.joint.z-p.z);
   if(d<2.71||d>18.2||abs(a.joint.y-p.y)>2.64)return null;
   // Look at the two men, rather than precisely at two hands.
   if(early)seen.copy(early);
   else seen.set(e.x,e.y+.75,e.z);
   if(smoke(cam.position,seen))return null;
   if(!clear(cam.position,seen)){
      if(!early)return null;
      // The edge of a board may hide the wrist, but leave the
      // open palm in sight. Do not use the moving runner as a target.
      const palm=a.f.aidHands.palmAt;
      if(palm&&!smoke(cam.position,palm)&&clear(cam.position,palm))seen.copy(palm);
      else{
         if(a.phase!=='kneel'&&a.phase!=='hand')return null;
         seen.set(e.x,e.y+.75,e.z);
         if(smoke(cam.position,seen)||!clear(cam.position,seen))return null
      }
   }
   seen.project(cam);
   if(seen.z>=1||seen.z<=-1||abs(seen.x)>.83||abs(seen.y)>.88)return null;
   shoulder(from,p,yaw,eye);
   if(!clear(v(p.x,eye,p.z),from))return null;
   to.copy(a.joint);to.y+=.071;
   const steps=Math.ceil(d/.48)+5;
   for(const time of [.55+.034*d,.78+.031*d]){
     last.copy(from);
     let open=true;
     for(let i=1;i<=steps;i++){
       arc(from,to,i/steps,time,next);
       if(!unobstructed(last,next)){
         open=false;break
       }
       last.copy(next)
     }
     if(open)return {kind:solo?'alone':early?'palm':'give',e,a,time,yaw}
   }
   return null
 }
 function act(q,kit,now){
    if(!q)return '';
    if(q.kind==='take'){
       if(kit.cloth>=10)return '';
       if(q.entry===cast&&cast?.stage==='ground')removeOne();
       else{
          const i=setAside.indexOf(q.entry);
          if(i<0||q.entry.owner)return '';
          q.entry.prop.removeFromParent();setAside.splice(i,1)
       }
       kit.cloth++;return 'take'
    }
    if(!kit.cloth||busy()||q.a.sent)return '';
    if(q.kind==='alone'){
       const f=q.e;
       if(f!==q.a.f||f.fellow||f.selfCare||f.hp||!f.wounded||f.retired||f.restSince!=null||
          f.departure!=null||!f.unit.root.visible||!f.aidHands?.contactAt)return '';
       f.selfCare=q.a
    }else if(q.e.buddy!==q.a)return '';
    stash();
    cast={...q,before:from.clone(),after:to.clone(),stage:'wind',at:now,age:0};
    q.a.sent=now;kit.cloth--;
    wrist.copy(from);reach(cast,0);
    root.visible=true;return 'give'
 }
 function tick(dt,now,receive,caught,p,eye,yaw){
    for(let i=setAside.length-1;i>=0;i--){
       const {owner,prop}=setAside[i];
       if(owner&&(owner.retired||!owner.unit.root.visible)){
          prop.removeFromParent();setAside.splice(i,1)
       }
    }
    const q=cast;if(!q)return;
    const {a,e}=q;
    const position=root.position;
    const together=e.buddy===a&&e.hp>0&&!a.broken;
    const still=together&&a.phase==='hand';
    const solo=q.kind==='alone'&&e.selfCare===a&&!e.hp&&!e.fellow&&e.departure==null;
    const hand=(solo||q.kind==='palm'&&together&&a.phase!=='up'&&a.f.fellow===e)&&
       a.f.wounded&&!a.f.retired&&a.f.unit.root.visible&&a.f.aidHands?.contactAt;
    q.age+=dt;
    // The foot can move, duck or dodge while the elbow is still
    // rising. Only the empty hand follows him after the release.
    if(p&&q.age<recover){
       shoulder(wrist,p,yaw,eye);q.shoulderYaw=yaw
    }
    if(q.stage==='wind'){
       last.copy(position);
       if(p){q.before.copy(wrist);q.yaw=yaw}
       reach(q,min(1,q.age/release));
       if(p&&(!unobstructed(last,position)||!unobstructed(face.set(p.x,eye,p.z),position))){
          position.copy(last);q.stopped=true;
          releaseHand(q);q.stage='loose';q.speed=-.34
       }else{
          if(q.age<release)return;
          q.stage='air'
       }
    }
    if(q.stage==='air'){
       last.copy(position);
       const u=min(1,(q.age-release)/q.time);
       arc(q.before,q.after,u,q.time,position);
       root.rotation.set(u*PI*3,.74*sin(u*PI)-q.yaw,.26*cos(u*PI));
       tail.rotation.x=-.37+.34*cos(u*PI*5);
       if(unobstructed(last,position)){
          if(u<1)return;
          if(hand&&!a.met&&hand.distanceTo(position)<.23){
             if(solo){a.accepted=now;q.stage='held';q.touch=now}
             else q.stage='palm';
             caught?.(e,a.f,position,q.at);
             return
          }
          if(still&&(q.kind!=='palm'||hand&&a.met)){
             a.accepted=now;q.stage='held';q.touch=now;
             receive(e,a.f);
             return
          }
       }else position.copy(last);
       releaseHand(q);q.stage='loose';q.speed=-.69
    }
    if(q.stage==='palm'){
       // A failed rendezvous leaves the roll on the paving, with
       // neither a hand signal nor an entry for a completed dressing.
       if(hand){
          next.copy(a.joint);next.y+=.066;
          position.lerp(next,1-Math.exp(-36*dt));
          if(still&&a.met){
             a.accepted=now;q.stage='held';q.touch=now;
             receive(e,a.f)
          }
          return
       }
       q.stage='loose';q.speed=-.34
    }
    if(q.stage==='loose'){
       const floor=nav.floor(position.x,position.z,a.home.y)+.068;
       position.y+=dt*q.speed-4.905*dt*dt;q.speed-=9.81*dt;
       root.rotation.x+=dt*5.06;root.rotation.z*=Math.exp(-dt*12);
       if(position.y<=floor){
         position.y=floor;
         if(q.bounced){q.stage='ground';root.rotation.z=0}
         else{q.speed=min(.88,-.15*q.speed);q.bounced=true}
       }
       return
    }
    if(q.stage==='held'){
       const t=now-q.touch;
       if(a.f.retired||!a.f.unit.root.visible){removeOne();return}
       const braced=(solo||still)&&t<.76;
       const k=1-Math.exp(-(braced?37:8.61)*dt);
       // He brings the cloth to his chest as the other man signals.
       // It must leave the raised hand before that hand opens.
       if(braced){
          next.copy(a.joint);next.y+=.066;
          next.lerp(a.pad,a.placed||0)
       }else next.copy(a.pad);
       position.lerp(next,k);
       const yaw=-a.aim;
       root.rotation.y+=k*Math.atan2(sin(yaw-root.rotation.y),cos(yaw-root.rotation.y));
       root.rotation.x=3*PI+.09*sin(min(PI,t*2.67));
       root.rotation.z*=Math.exp(-dt*8);
       if(t>6.2){q.stage='bound';root.position.copy(a.pad)}
    }
    if(q.stage==='bound'&&(a.f.retired||!a.f.unit.root.visible))removeOne()
 }
 function report(){
   if(!cast){
      const old=setAside.find(o=>!o.owner);
      return old?{stage:'ground',x:old.prop.position.x,y:old.prop.position.y,z:old.prop.position.z,id:old.id}:null
   }
   const q=root.position;
   return {stage:cast.stage,x:q.x,y:q.y,z:q.z,id:cast.e.number,age:cast.age}
 }
 return {plan,act,tick,report,reset,lend,motion,
    get flight(){
       return (cast?.kind==='palm'||cast?.kind==='alone')&&cast.stage==='air'&&cast.age>release+.093?root.position:null
    },
    get loose(){return cast?.stage==='ground'||setAside.some(o=>!o.owner)}}
}
