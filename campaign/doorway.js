// The great gate has three openings in a row. Its centre stays open.
// Push a specific leaf from either side. There is no key or chapter flag.
function makeGardenLeaves(nav,palace){
  const leaves=nav.mainLeaves||[],motion=new Map();
  const hall=palace.active?.find(m=>m.row[5]==='大宫门');
  const {abs,cos,sin,min,max,hypot}=Math,wide=1.643;
  let building,joints=[],hand,ringer,reply;
  const rings=new Map();
  function lift(q,side,angle){
    const loop=rings.get(q.id*3+side);
    if(loop){
      loop.rotation.x=angle?-side*angle:0;
      loop.updateMatrix()
    }
  }
  function paint(q){
    const joint=joints[q.id];if(!joint)return;
    joint.rotation.y=q.angle;joint.updateMatrix()
  }
  function bind(){
    if(hall?.visual===building)return;
    building=hall?.visual;joints=[];rings.clear();
    if(!building)return;
    building.traverse(o=>{
      if(o.userData.leafId!=null)joints[o.userData.leafId]=o;
      const side=o.userData.ringSide,leaf=o.parent?.parent?.userData?.leafId;
      if(side&&leaf!=null)rings.set(leaf*3+side,o)
    });
    for(const q of leaves)paint(q);
    if(ringer)lift(ringer.q,ringer.side,ringer.angle);
    if(reply)lift(reply.q,reply.side,reply.angle)
  }
  function pose(q,r){
    q.angle=r;q.c=cos(r);q.s=sin(r);
    q.x=q.hinge-q.side*q.w*q.c;
    q.z=q.origin+q.side*q.w*q.s;
    paint(q)
  }
  function restore(word){
    if(ringer)lift(ringer.q,ringer.side,0);
    if(reply){lift(reply.q,reply.side,0);lift(reply.q,-reply.side,0)}
    motion.clear();hand=ringer=reply=null;bind();
    for(const q of leaves){
      const mark=word?.[q.id];
      pose(q,(mark==='n'?-1:mark==='s'?1:0)*q.side*wide)
    }
  }
  function near(p,yaw){
    if(hand||abs(p.x-669)>6.4||abs(p.z-1212)>3.02||abs(p.y-.64)>.54)return;
    const face=cos(yaw);
    let best=2.11,choice;
    for(const q of leaves){
      if(motion.has(q)||ringer?.q===q)continue;
      const dz=p.z-q.origin;
      if(q.angle){
        // Only the far face has a ring within reach after walking
        // through. Stand beyond the sweep and look at that ring. Just
        // holding forward after pushing a door must never pull it shut.
        const dx=p.x-q.hinge,across=-q.side*dx;
        if((q.z-q.origin)*dz<=0||across<.13||across>q.w*2+.31||
           hypot(dx,dz)<hypot(2*q.w,q.d)+.47)continue;
        const a=-q.side*(2*q.w-.236),b=Math.sign(dx*q.s+dz*q.c)*.224;
        const x=q.c*a+q.s*b-dx,z=-q.s*a+q.c*b-dz;
        const gap=hypot(x,z),look=(x*sin(yaw)-z*face)/max(.02,gap);
        if(gap>1.72||look<.84)continue;
        const rank=gap*.32+(1-look)*2;
        if(rank<best){best=rank;choice=q}
        continue
      }
      // Aim at the bronze, a palm in front of the lacquer. A ray
      // extended through the ring to the board behind can end up on
      // its neighbour when the player's shoulder touches the door.
      if(dz*face<.145||abs(face)<.31)continue;
      const at=p.x+sin(yaw)*(dz-Math.sign(dz)*.239)/face;
      // A little latitude for a thumb at the two adjacent bronze rings.
      const gap=abs(at-q.x);
      if(gap>q.w+.33||hypot(p.x-q.x,dz)>1.92)continue;
      const rank=gap+.18*abs(p.x-q.x);
      if(rank<best){best=rank;choice=q}
    }
    return choice
  }
  function face(q,p){
    if(!q&&!hand)return;
    // Bring the left shoulder towards the ring, never the camera.
    // Commit to the side that was reached. Following a swinging panel
    // all the way round would turn the man through the timber.
    if(hand?.face!=null)return hand.face;
    q=hand?.q||q;
    const a=-q.side*(2*q.w-.236),dx=p.x-q.hinge,dz=p.z-q.origin;
    const b=Math.sign(dx*q.s+dz*q.c)*.243;
    const x=q.c*a+q.s*b-dx,z=-q.s*a+q.c*b-dz;
    const heading=Math.atan2(x,-z)+.216;
    if(hand)hand.face=heading;
    return heading
  }
  function key(q){
    return q?(q.angle?'shut-':'gate-')+q.id:null
  }
  function latch(q,word){
    const marks=(word||'----').split('');
    marks[q.id]='-';return marks.join('')
  }
  function push(q,p,quiet,word){
    if(!q||motion.has(q)||hand)return word;
    if(q.angle){
       // Save the new state only when the leaf actually meets its
       // jamb. A horse in the doorway will delay both the bang and
       // the mark, without moving or injuring the horse.
       const plane=(p.x-q.hinge)*q.s+(p.z-q.origin)*q.c;
       hand={q,dir:plane<0?1:-1,quiet,back:true,age:0,span:quiet?1.27:.72,job:'gate'};
       motion.set(q,{from:q.angle,end:0,span:quiet?1.52:.78,age:quiet?-.185:-.123,quiet,back:true});
       return word
    }
    const dir=p.z>q.origin?-1:1;
    const old=(word||'----').split('');
    old[q.id]=dir<0?'n':'s';
    motion.set(q,{from:0,end:wide*dir*q.side,span:quiet?1.61:.79,age:quiet?-.184:-.113});
    hand={q,dir,quiet,age:0,span:quiet?1.04:.583,job:'gate'};
    return old.join('')
  }
  // The loop can be lifted without moving the door. The one audible
  // impact occurs on its return, even if the rider has stepped away.
  function knock(q,p){
    if(!q||hand||ringer||motion.has(q)||q.angle)return false;
    const side=p.z>q.origin?1:-1;
    ringer={q,side,age:0,angle:0,sounded:false};
    hand={q,dir:-side,age:0,span:.65,job:'gate',ring:ringer};
    return true
  }
  // The other face has a separate ring. The rider is always free
  // to push, knock on his own side, leave, or interrupt the scout.
  function answer(e,call){
    const q=call.door,side=call.face;
    if(!q||reply||q.angle||motion.has(q)||ringer?.q===q&&ringer.side===side)return;
    const dx=e.x-q.center-.25*q.side,dz=(e.z-q.origin)*side;
    if(dz<.53||dz>.935||hypot(dx,dz)>.96)return;
    return reply={e,call,q,side,age:-.136,angle:0,sounded:false}
  }
  function swing(r,dt,knell){
    const t=r.age+=dt;
    const a=max(0,min(1,(t-.136)/.228));
    const f=t-.429;
    if(f<0)r.angle=1.26*a*a*(3-2*a);
    else if(f<.209)r.angle=1.26*cos(f*Math.PI/(2*.209));
    else{
      const rest=f-.209;
      r.angle=rest<.261?.22*Math.exp(-9.2*rest)*abs(sin(rest*2*Math.PI/.261)):0;
      if(!r.sounded){r.sounded=true;knell?.(r.q,r.side,!!r.e,r.e)}
    }
    lift(r.q,r.side,r.angle);
    if(r.e&&r.sounded&&!(ringer?.q===r.q&&ringer.side===-r.side)){
      // A light kick travels through the door. Never move a second
      // ring under someone's fingers, or treat the kick as a knock.
      lift(r.q,-r.side,r.angle*.4)
    }
    return t>=.899
  }
  // Actors keep their own footing. A leaf stops against a person or
  // a horse and clears the rest of its arc only when there is room.
  function crossing(q,p,r,angle){
    if(!p||abs(p.x-q.hinge)>2.4||abs(p.z-q.origin)>2.4)return false;
    const dx=p.x-q.hinge,dz=p.z-q.origin,c=cos(angle),s=sin(angle);
    return abs(dx*c-dz*s+q.side*q.w)<q.w+r&&abs(dx*s+dz*c)<q.d+r
  }
  // A closed door hides a man. Once it actually starts to move,
  // reserve a stride beyond its arc. Do not put a man who is already
  // out of the way on the same target as the one at the bronze ring.
  function onHinge(e,now){
    if(!motion.size||abs(e.z-1212)>2.46||abs(e.x-669)>6.48)return;
    for(const [q,m] of motion){
      if(m.back||m.age<0||abs(e.x-q.hinge)>2.5)continue;
      const dir=Math.sign(m.end)*q.side;
      if((e.z-q.origin)*dir<.25)continue;
      // The copper loops on the two leaves are only a forearm
      // apart. The man who answered should also make room if the
      // neighbouring leaf moves just outside his sleeve.
      const knock=e.ringReply;
      const listen=knock?.until>now&&knock.bay===q.bay&&knock.side===dir&&
        hypot(e.x-q.center,e.z-q.origin)<1.94;
      const n=max(1,Math.ceil(abs(m.end-q.angle)/.096));
      for(let i=0;i<=n;i++){
        const a=q.angle+(m.end-q.angle)*i/n;
        if(!listen&&!crossing(q,e,.462,a))continue;
        // Step towards the jamb on the other side of the seam. The
        // soldier still has to face that step and clear every inch of
        // paving. The hinge may have to wait while he turns.
        for(const across of [-.36,-.075,-.74,.12]){
          const x=q.center+q.side*across,z=q.origin+dir*(q.w*2+.774);
          if(nav.clear(x,z,null,.414))return {q,x,z}
        }
        break
      }
    }
  }
  function tick(dt,p,horse,men,land,knell){
    bind();
    if(ringer&&swing(ringer,dt,knell))ringer=null;
    if(reply){
      const {e,call,q,side}=reply;
      if(!e.hp||e.inquiry!==call||!call.sill||e.alarm||e.warning||e.stun||e.bash||
         q.angle||motion.has(q)||ringer?.q===q&&ringer.side===side){
        if(ringer?.q!==q||ringer.side!==side)lift(q,side,0);
        if(ringer?.q!==q||ringer.side!==-side)lift(q,-side,0);
        reply.cancelled=true;reply=null
      }else if(swing(reply,dt,knell))reply=null
    }
    if(hand&&(hand.age+=dt)>=hand.span)hand=null;
    if(!motion.size)return;
    for(const [q,m] of motion){
      let remaining=dt;
      while(remaining>0){
        const step=min(remaining,.024),t=max(0,min(1,(m.age+step)/m.span));
        const a=t===1?m.end:m.from+(m.end-m.from)*t*t*(3-2*t);
        if(crossing(q,p,.33,a)||crossing(q,horse,.61,a)||
            men.some(e=>e.hp&&crossing(q,e,.38,a)))break;
        pose(q,a);
        m.age+=step;remaining-=step;
        if(t===1){
          motion.delete(q);
          if(m.back)land?.(q,m.quiet);
          break
        }
      }
    }
  }
  // A rider on foot can have his sights in the open centre arch
  // while one shoulder catches on its stone lip. Once a straight
  // running step actually fails, seek a shoulder's width of space
  // toward that same opening. Never pick one of the side doors.
  function middle(p,heading,len,move){
    const x=p.x-669,z=p.z-1212,d=abs(x),out=x>0?1:-1;
    if(!len||hand||d<1.045||d>2.09||abs(z)>5.1||abs(z)<.16||
       abs(sin(heading))>.159||sin(heading)*out>.052||
       abs(p.y-.64)>.65)return false;
    const forward=cos(heading)>0?-1:1;
    const clear=(gap,dz)=>nav.clear(p.x-out*gap,p.z+forward*dz,p.y,.4);
    // A sliding step isn't a way to bypass the sentry bar or crowd.
    // Require an unbroken corridor around the near edge and use the
    // regular collision and footing rules for the entire real step.
    if(clear(0,.051)&&clear(0,.125))return false;
    let room=false;
    for(const gap of [.049,.118,.238,.372,.494,.619,.745]){
       if(!clear(gap,0))break;
       if(clear(gap,.025)&&clear(gap,.134)&&clear(gap,.28)){room=true;break}
    }
    return room&&(move(p.x-out*len*.80,p.z+forward*.6*len)||
       move(p.x-out*len*.83,p.z))
  }
  // At the end of the sweep the player is often leaning against the
  // hinge. Slide a shoulder along the jamb only if a forward step
  // actually failed. Never steer someone into a door they didn't open.
  function slide(p,heading,len,move){
    if(abs(p.z-1212)>2.26||abs(p.x-669)>6||abs(cos(heading))<.87)return false;
    for(const q of leaves){
      if(abs(q.angle)<1.54)continue;
      const offset=q.hinge-q.side*q.w-p.x;
      if(abs(offset)>1.02||abs(offset)<.2)continue;
      const dx=offset>0?len:-len;
      if(move(p.x+.8*dx,p.z-(cos(heading)>0?.6:-.6)*len)||move(p.x+dx,p.z))return true
    }
    return false
  }
  function reach(p,cam){
    if(!hand)return null;
    const {q,dir,quiet,age,span}=hand,t=age/span;
    const a=-q.side*(2*q.w-.236),b=-dir*(quiet?.291:.224);
    hand.grip??=cam.position.clone();
    if(hand.ring){
      const r=hand.ring;
      // Follow the bottom of the loop, then pull the fingers clear.
      hand.grip.set(q.hinge+a,2.037-.18*cos(r.angle),q.origin+r.side*(.25+.18*sin(r.angle)))
    }else hand.grip.set(q.hinge+q.c*a+q.s*b,quiet?1.999:2.135,q.origin-q.s*a+q.c*b);
    if(hypot(p.x-hand.grip.x,p.z-hand.grip.z)>2.3){hand=null;return null}
    const fade=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
    hand.weight=fade(t/.27)*(1-fade((t-.57)/.43));
    hand.open=hand.ring?1-.85*fade(t/.29)*(1-fade((t-.6)/.155)):hand.back?1-.86*fade(t/.24)*(1-fade((t-.54)/.31)):
      quiet?.35+.65*fade((t-.41)/.29):1;
    // Third-person fingers close on the moving lower rim. The first
    // person projection has its own virtual arm and perspective.
    const r=hand.ring?.angle||0,l=-q.side*(2*q.w-.25);
    const front=-dir*(.2505+.199*sin(r)-.012*cos(r));
    hand.loop??=cam.position.clone();
    hand.loop.set(q.hinge+q.c*l+q.s*front,2.037-.199*cos(r)-.012*sin(r),q.origin-q.s*l+q.c*front);
    hand.camera=cam;
    return hand
  }
  // One short plant of the near foot, recovered with the arm. Keep the
  // player's feet and view under input control. Never lean into the post.
  function brace(g,p,low){
    if(!g?.loop||!g.weight)return;
    if(g.stride==null){
      const dx=g.loop.x-p.x,dz=g.loop.z-p.z,range=max(.04,hypot(dx,dz));
      const dist=min(.81,max(0,range-.595-.151*low));
      g.stride={x:dx/range,z:dz/range,dist};
    }
    const s=g.stride;
    g.press=g.weight*max(0,1-abs(p.speed)/1.45);
    let d=s.dist*g.press;
    while(d>.02&&!nav.clear(p.x+s.x*d,p.z+s.z*d,p.y,.335))d-=.035;
    g.step=max(0,d);
    return g
  }
  return {near,restore,push,answer,onHinge,tick,middle,slide,reach,key,latch,knock,face,brace,get pushing(){return !!hand}}
}
