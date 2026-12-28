// Rules use simulation seconds. Only the last step spends a round, so a
// parry, a change of weapon or a checkpoint cannot duplicate ammunition.
const GardenMusket=Object.freeze({
 // The shoulder camera is above and behind the hand. A dot over wood
 // or masonry must converge there, just as a dot on a coat already does.
 // Do not use a wall behind the muzzle as a destination for the ball.
 surface(origin,tip,dir,end,trace){
   const at=trace(origin,end,82);
   if(at>=82-.045)return false;
   const ahead=(tip.x-origin.x)*dir.x+(tip.y-origin.y)*dir.y+(tip.z-origin.z)*dir.z;
   if(at<ahead+.022)return false;
   end.copy(origin).addScaledVector(dir,at);
   return true
 },
 shotPath(camera,eye,tip,dir,mark,trace){
   // Only the hand and barrel can actually fire. An obstruction at
   // either end wins even if the player can see around the corner.
   const neck=trace(eye,tip);
   if(neck<eye.distanceTo(tip)-.018){
     const to=tip.clone().sub(eye).setLength(neck).add(eye);
     return {from:eye,aim:to,blocked:true}
   }
   const aim=mark?mark.clone():camera.clone().addScaledVector(dir,82);
   let blocked=!mark&&this.surface(camera,tip,dir,aim,trace);
   const reach=trace(tip,aim);
   if(reach<aim.distanceTo(tip)-.045){
     aim.sub(tip).setLength(reach).add(tip);blocked=true
   }
   return {from:tip,aim,blocked}
 },
 // Read a miss only after the ball has stopped. Both the sight
 // and the path out of the hand must pass the same side of a coat.
 // Never enlarge a hit, grant a turn or move a shot to get this sign.
 passedSide(eye,from,end,coat){
   function across(o,sight){
      const x=end.x-o.x,z=end.z-o.z,span=Math.hypot(x,z);
      if(span<1)return 0;
      const dx=coat.x-o.x,dz=coat.z-o.z;
      const along=(dx*x+dz*z)/span;
      if(along<16||along>48||span-along<1.5)return 0;
      const y=o.y+(end.y-o.y)*along/span;
      if(Math.abs(y-coat.y)>.7)return 0;
      const side=(z*dx-x*dz)/span,gap=Math.abs(side);
      if(sight){
         if(gap<1.16||gap>1.68||Math.hypot(gap,y-coat.y)>along*.058)return 0
      }else if(gap<.53||gap>1.88)return 0;
      return Math.sign(side)
   }
   const dot=across(eye,true);
   return dot!==0&&dot===across(from,false)?dot:0
 },
 // With the sights still up, start reaching for the pistol during
 // the long gun's recoil. The trigger only pays for the stroke left.
 // This has no knowledge of crosshair, enemy, speed or direction.
 reachForPistol(age){
   const a=Math.min(1,Math.max(0,(age-.18)/.38));
   return a*a*(3-2*a)
 },
 // The reservoir uses real seconds. A held button can spend one breath,
 // never refill it. Releasing the sights or reloading restores it.
 concentration(){
   let left=1,span=0,rate=1,brace=0,breathed=false;
   return {
     get left(){return left},get rate(){return rate},
     reset(){left=1;span=brace=0;rate=1;breathed=false},
     stop(){span=brace=0;rate=1},
     get answering(){return rate<1&&brace>.39},
     catchBreath(){
        if(!this.answering||breathed)return false;
        breathed=true;return true
     },
     advance(dt,level,raised,focus,watch=false,reserve=false,exchange=false){
       rate=1;
       // In recommended mode, let a player search for a coat without
       // spending the last part of a breath. Lowering is the only refill.
       const end=.372,floor=reserve?end:0;
       if(!focus||!raised||level===2||left<=floor){
         span=brace=0;
         if(!raised){
           left=Math.min(1,left+dt/(level===0?2.2:3.2));
           if(left>.96)breathed=false
         }
         return dt
       }
       const duration=(level===0?3:2.25)+(watch?.5:0);
       // Lean into the shot only with a clear line on an actual threat.
       // Dragging the camera away or losing the coat quickly eases it out.
       // A player on glass usually starts aiming before the line is
       // clear. Give the last breath the same useful response window
       // even when the earlier part was spent lining up the shot.
       const budget=duration/(1-floor)*(exchange&&left<=end?1.89:1);
       const ramp=Math.min(1,(span+.5*dt)/.14,Math.max(0,((left-floor)*budget-.5*dt)/.32));
       brace=Math.min(1,Math.max(0,brace+(exchange?dt/.17:-dt/.19)));
       const slow=(level===0?.63:.54)+(level===0?.135:.181)*brace*brace*(3-2*brace);
       rate=1-slow*ramp*ramp*(3-2*ramp);
       span+=dt;left=Math.max(floor,left-dt/budget);
       return dt*rate
     }
   }
 },
 slowAim(preference,level,touch,holding){
   return !!preference&&level!==2&&(holding||preference===3||preference===1&&(level===0||touch))
 },
 warningTime(index,level,normal){
   return !index&&level!==2?1.53:index<2?Math.max(1.12,normal):normal
 },
 // Named supplies remain at the original stops, including eight chests.
 // Once per chapter, bring reserve up to the minimum after loose rounds.
 // A full pouch never loses a round. A retry uses the same inventory.
 topUp:(reserve,difficulty)=>Math.max(0,[14,10,6][difficulty]-reserve),
 // The first gun has a cartridge at the breech. An existing chambered
 // round goes back into the pouch. A later pickup can fill an empty rifle
 // but won't disturb the player loading either weapon.
 salvage({improved,rifle,reserve,reloading,difficulty}){
   const count=[5,4,3][difficulty]+Number(!improved);
   const chamber=Number(!rifle&&(!improved||!reloading));
   const gain=improved?Math.min(count,Math.max(0,24-reserve)+chamber):count;
   return {gain,rifle:rifle+chamber,reserve:reserve+gain-chamber}
 },
 packets:Object.freeze({2:2,524:1,25:1,47:1,56:1,569:1,80:2,87:1,108:1,
   613:1,113:1,131:1,646:1,157:1,166:1,684:1,692:1,200:1,204:1,
   217:1,223:1,228:1,744:1,246:1,253:1,266:2,771:2,276:2}),
 // The four hand contacts are fractions of one cycle. Standard gives
 // time for a return shot while the man across the gate is reloading.
 duration(type,improved,difficulty=1){
   return (type==='pistol'?[2.6,3.25,6]:improved?[2.4,2.95,7.4]:[3.65,4.6,8.6])[difficulty]
 },
 // The sight lies above the optical centre. Optical zoom must be about
 // that ray. A change of FOV otherwise lowers the point of aim ~36 mm/m.
 // On a phone in portrait, a 34 degree vertical lens leaves just
 // 16 degrees across. Keep both shoulders visible while searching,
 // and leave the full magnification available on breath hold.
 liftLens(base,first,rifle,aspect,wide,breath){
   const close=first?(rifle?37:21):(rifle?24:14);
   if(!wide||aspect>=.76)return close;
   const narrow=Math.min(1,(.76-aspect)/.28);
   return close-Math.max(0,56-(base-close))*narrow*(1-breath)
 },
 sightElevation:fov=>Math.atan(.10*Math.tan(fov*Math.PI/360)),
 // Outer edge of the central dot, in CSS pixels. Keep the dark
 // rim and canvas scale in sync with drawBoreSight and stReticle.
 dot:(lift,w,h)=>(2.26-.42*lift+1.45)*Math.min(108,Math.max(74,.10*Math.min(w,h)))/108,
 // World-space silhouette. Give the tunic, sleeves and shako their full
 // width. Small input tolerance has a hard cap, even at the far gate.
 body(off,dy,height,range,assist,touch,difficulty){
   const slack=difficulty===2?0:Math.min(touch?.16:.09,range*(touch?.006:.0038));
   const rim=slack+(assist?.185:0);
   if(height<.025||dy>.665+rim)return false;
   if(dy>.285){
      // The top of the coat slopes into the collar. A small drop
      // of the knees can move the visible dot across this junction
      // during a draw. Keep the hat, range limits and strict sight.
      const run=.196+rim,rise=(dy-.435)/(.238+rim);
      if((off/run)**2+rise*rise<=1)return true;
      if(difficulty===2||dy>=.405)return false;
      const t=(dy-.285)/.12,w=t*t*(3-2*t);
      const collar=run*Math.sqrt(1-rise*rise);
      return off<=(.348+rim)*(1-w)+collar*w
   }
   const width=dy<-.50?.236:dy<-.27?.303:.348;
   return off<=width+rim
 },
 // An open hand between two tools is a safe place to put the gun down.
 // Resume with the next object, not halfway through a hand contact.
 // Do not advance to the next stage on the initial sound of a tool.
 secured:progress=>progress>=.757?3:progress>=.491?2:progress>=.24?1:0,
 takeup:stage=>[0,.24,.491,.757][stage],
 // Cues follow the grip closing on each object, not wall time.
 cue:progress=>progress<.101?-1:progress<.321?0:progress<.557?1:progress<.818?2:3,
 stage(progress,type,improved,from=0){
   return ['倒药','送弹','通条压实',improved&&type==='rifle'?'上火帽':'添引药'][Math.max(from,this.cue(progress))]
 },
 advance:(left,dt,still)=>Math.max(0,left-dt*(still?1.15:1)),
 assists:(distance,radians,options)=>options.difficulty!==2&&!!options.assist&&distance<=30&&Math.abs(radians)<=Math.PI/60,
 ration:chapter=>[0,6,9,15,16,18,20,21,22,23].includes(chapter)?3:2,
 loose(chapter,index,leg,events){
   let n=this.ration(chapter);
   for(let i=index;i<events.length&&events[i].arc===chapter;i++){
     const e=events[i];
     if(e.entry&&(i!==index||leg))n-=this.packets[e.entry.id]||0;
     n-=this.packets[e.id]||0
   }
   return n
 },
 wounded:(hp,difficulty,shot)=>Math.max(0,hp-(shot?[19,32,49][difficulty]:[14,19,23][difficulty])),
 downed:hp=>hp>0&&hp<=5,
 // Current supplies for a wound, checkpoint supplies for a fresh attempt.
 aid({rear,safe,ride,cloth,shieldRest,smokeWait,busy}){
   if(rear){
     if(safe<70&&cloth)return '主子伤了。到僻静处'+(ride?'下马，':'停步，')+'按住 Y 替他包扎。';
     return '背后有枪。按住 L 护住，别把后背留在路中间。'
   }
   if(ride){
     const move=shieldRest>0?'先离开火线。':'按 C 伏低。';
     return move+(cloth?'躲稳再下马包扎。':'布用尽了，贴墙走。')
   }
   if(!cloth)return smokeWait>0?'布用尽了，往墙后躲。':'布用尽了。G 放烟，趁烟走。';
   return busy?'腿软了。先退到隐蔽处。':'躲好，收枪停步，按住 E 包扎。'
 },
 // Use the same eight bearings for the gun, the sound and the retry.
 // A reload only presents an opening if another rifle cannot cover it.
 // Never advertise a man the player cannot see. A gun behind his board
 // can veto an opportunity without announcing where its owner is.
 canMove(foes,rounds,visible){
   if(rounds.some(r=>!r.stopped))return false;
   let seen=false;
   for(const e of foes){
     if(!e.hp||e.disarmed||e.departure!=null||e.approach==='waiting')continue;
     if(e.warning||e.bash)return false;
     if(!e.clear&&!e.alarm)continue;
     if(e.dist<4.25||!(e.reload>1.65))return false;
     if(e.clear&&e.alarm&&!e.stun&&!e.fire&&visible(e))seen=true
   }
   return seen
 },
 // Keep the incoming shot on the side of the shooter even when an
 // aimed weapon narrows the view. A contact behind the player has an
 // inverted projection, so use its bearing instead.
 incoming(angle,screenX,width){
   const back=Math.cos(angle)<0;
   const s=Math.sin(angle);
   const far=back||!Number.isFinite(screenX);
   const x=far?(Math.abs(s)<.11?0:Math.sign(s)):Math.max(-1,Math.min(1,screenX));
   const pad=Math.min(.38,Math.max(.12,Math.min(142,Math.max(86,width*.104))/width));
   // Project in full screen space. Scaling the whole range to fit the
   // label puts it halfway between two neighbouring men. Only the
   // label should stop at the edge. The pointer stays over the barrel.
   const center=Math.min(1-pad,Math.max(pad,.5+x*.5));
   let where=this.direction(angle);
   if(where==='前头'&&Math.abs(x)>.28)where=x<0?'左前':'右前';
   const edge=Math.abs(x)>.99?x>0?'right':'left':'';
   return {center,where,edge,pin:far||edge?null:(.5+x*.5-center)*width}
 },
 direction(angle){
   const x=Math.sin(angle),z=Math.cos(angle),side=x<0?'左':'右';
   return Math.abs(x)<.38?(z<0?'身后':'前头'):
     Math.abs(z)<.38?side+'边':side+(z<0?'后':'前')
 },
 retry({name,shot,angle,royal,ride,pack,smoke=0,inside=false}){
   if(royal)return '主子背后中了枪。按住 L 护住，往有遮挡的地方走。';
   const where=GardenMusket.direction(angle);
   const head='顺子倒在了'+name+'。';
   if(!shot)return head+'人到了跟前。面向他，按住右键格挡。';
   const hit='最后一枪从'+where+'来。';
   if(ride)return head+hit+'看准来枪，按 C 伏低。';
   // The checkpoint knows what gear will be available on the retry.
   // Only the last instant of this attempt knows where the smoke was.
   if(smoke>8.81)return head+hit+'烟还没散开。先横移，别等枪响才扔。';
   if(smoke>0)return head+hit+(inside?'烟挡不住飞来的弹子。趁烟浓，横着换个位置。':'烟在别处。让烟隔在你和枪口之间。');
   if(pack.hp<70&&pack.cloth)return head+hit+'先找遮挡，停步按住 E 包扎。';
   return head+hit+(pack.smokeWait>0?'贴墙蹲行，等他回头再过。':'G 放烟，趁烟换一条路。')
 },
 recover:(hp,quiet,difficulty,dt)=>difficulty===0&&hp>0&&quiet>8?Math.min(100,hp+dt*2):hp,
 bind(elapsed,dt,allowed){
   const t=allowed?elapsed+dt:0;
   return {elapsed:t,done:t>=3-1e-8};
 }
});

// Remember the bearing that the player actually saw on the warning.
// A hand on the reins turns the view once, never tracks a moving man.
function makeGardenGlance(){
 const {atan2,sin,cos,PI,abs}=Math,step=PI/18;
 let heard=null,pan=null,course=null;
 const gap=(a,b)=>atan2(sin(a-b),cos(a-b));
 function hear(t,where,close,edge=1.15){
   if(pan)return;
   // A rifle can be outside a narrow phone screen well before it is
   // behind the rider. Remember only the bearing heard at that instant.
   // If he has already turned towards it by hand, he needs no new turn.
   const span=!close&&Number.isFinite(edge)?Math.min(1.15,Math.max(.20,edge)):1.15;
   heard={where,until:t+(close?.54:2.18),span}
 }
 function recent(t){return !!heard&&t<heard.until}
 function offer(t,yaw){
   if(!recent(t))return 0;
   const a=gap(heard.where,yaw);
   return abs(a)>heard.span?a:0
 }
 function turn(t,yaw,pitch,fwd,side,ride){
   const a=offer(t,yaw);
   if(!a)return false;
   const by=Math.round(a/step)*step;
   pan={yaw,pitch,by,level:ride?.054:.031,age:0,span:.16+.055*abs(by)};
   // If the player is already moving, a look over the shoulder must
   // not steer straight into the volley. Changing direction takes over.
   if(fwd||side)course??={fwd,side,yaw};
   heard=null;return true
 }
 function travel(yaw,fwd,side){
   if(course&&(fwd!==course.fwd||side!==course.side))course=null;
   return course?course.yaw:yaw
 }
 function tick(dt){
   if(!pan)return null;
   const a=pan,w=Math.min(1,(a.age+=dt)/a.span),k=w*w*(3-2*w);
   if(w>=1)pan=null;
   return [a.yaw+a.by*k,a.pitch+(a.level-a.pitch)*k]
 }
 function cancel(){pan=null}
 function clear(){heard=pan=course=null}
 return {hear,offer,turn,tick,travel,cancel,clear,
   get turning(){return !!pan},get holding(){return !!course}
 }
}
