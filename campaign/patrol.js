// Foot drill for the patrols. Angles here follow the soldiers' local +Z.
// Each order has a destination in the courtyard, never a velocity tied to
// the player's camera. Lift a musket only after planting both feet.
const GardenPatrol=(()=>{
 const {abs,atan2,sin,cos,min,max,hypot,exp,PI}=Math;
 const angle=a=>atan2(sin(a),cos(a));
 function face(e,toward,dt,rate=5.6){
    e.twistRate=0;
    const d=angle(toward-e.dir);
    e.dir+=max(-rate*dt,min(rate*dt,d*(1-exp(-dt*15))));
    return abs(angle(toward-e.dir))
 }
 // Going straight into a sentry should brush his sleeve
 // instead of passing through the centre of his body. A man coming
 // the other way already checks the rider in walk(). On a narrow
 // stair always allow an overlapping player to step back out.
 function shoulderAt(p,x,z,people,radius=.734){
    for(const e of people){
       if(!(e.hp>0)||e.object||e.approach==='waiting'||e.retired||
          abs(e.y-p.y)>1.44||abs(e.x-x)>radius||abs(e.z-z)>radius)continue;
       const d=hypot(x-e.x,z-e.z);
       if(d<radius&&d<hypot(p.x-e.x,p.z-e.z)-1e-12)return e
    }
    return null
 }
 // Reuse the ordinary step with a different heading. It still checks
 // the walls, other people and the floor. Never snap the player across.
 function brushPast(p,e,dx,dz,step,room,radius=.734){
    const d=hypot(dx,dz),u=p.x-e.x,v=p.z-e.z,r=hypot(u,v);
    if(d<1e-6||r<.01)return false;
    const gap=radius+1e-7,off=(v*dx-u*dz)/d;
    let side=off<0?-1:1;
    if(room&&abs(off)<.28){
       const beside=k=>room(e.x-k*gap*dz/d,e.z+k*gap*dx/d);
       if(!beside(side)&&beside(-side))side*=-1
    }
    // Land on the arc. A tangent at every footfall adds enough extra
    // width at low frame rates to wedge both sleeves against a post.
    const pull=r>=gap?min(d,max(0,(r*r+d*d-gap*gap)/(2*r))):0;
    const along=Math.sqrt(max(0,d*d-pull*pull));
    const trySide=k=>step(p.x+(k*along*v-u*pull)/r,p.z-(k*along*u+v*pull)/r);
    if(trySide(side))return true;
    return abs(off)<=r*.22&&trySide(-side)
 }
 // The bump gives away one shoulder, not where the intruder went.
 // The guard checks the point once. A repeated push cannot keep him
 // from seeing, reloading, signalling or completing a swing.
 function freeElbow(e){
    const q=e.inquiry;
    if(q&&(!['horse','china'].includes(q.kind)||!['approach','watch','return'].includes(q.phase)||
           q.door||q.coverPair||q.carrying||q.lamp||q.tap||q.echoCheck))return false;
    return e.hp>0&&!e.alarm&&!e.fire&&!e.bash&&!e.warning&&!e.stun&&!e.reload&&
      !e.buddy&&!e.signal&&!e.duck&&!e.trace&&!e.relief&&!e.bound&&!e.gateSign&&
      !e.tarry&&!e.ranks&&!e.echo&&!e.attention&&!e.street&&!e.disarmed&&!e.giver&&
      !e.pathIn?.length&&!e.atLoot&&!e.doorStep&&!e.sighted&&!e.inspectBody
 }
 function sleeve(e,p,now){
    if(!freeElbow(e)||now-e.elbow?.at<3.5)return;
    const turn=angle(atan2(p.x-e.x,p.z-e.z)-e.dir);
    e.elbow={at:now,side:turn<0?-1:1,look:e.dir+clamp(turn,.89)};
 }
 function feel(e,now,dt){
    const q=e.elbow;
    if(!q||q.over)return false;
    const age=now-q.at;
    if(age>=.74||!freeElbow(e)){q.over=true;return false}
    stop(e);e.blocked=0;
    if(age>.14)face(e,q.look,dt,3.9);
    return true
 }
 // The two men coming round the duty room cannot see through the
 // building. A shot from the other end is a reason to look, not a
 // sighting of the rider. Remember the origin even if its owner goes.
 function listening(e,now){
    return e.east&&e.hp>0&&!e.alarm&&!e.warning&&!e.bash&&!e.stun&&!e.fire&&
       !e.reload&&!e.doubt&&!e.tarry&&!e.buddy&&!e.strideOut&&!e.signal&&
       !e.inquiry&&!e.trace&&!e.relief&&!e.disarmed&&e.departure==null&&
       !(e.alertUntil>now||e.drawnTo>now)&&e.approach!=='waiting'
 }
 function reportAcross(team,source,now){
    if(!source.east)return;
    for(const e of team){
       if(e===source||!listening(e,now))continue;
       const d=hypot(source.x-e.x,source.z-e.z);
       if(d>31)continue;
       e.earOpen=now+12;
       if(e.listenAcross&&e.listenAcross.until>now)continue;
       const start=now+.16+d*.005;
       e.listenAcross={x:source.x,z:source.z,start,until:start+1.26,boots:false}
    }
 }
 function rushPast(e,source,now){
    if(!(e.earOpen>now)||!listening(e,now)||source.speed<3.68||
       e.rushUntil>now||
       hypot(source.x-e.x,source.z-e.z)>10.35)return false;
    // A burst of running gives a single bearing. No following through
    // the wall or steering towards the traveller after he stops.
    e.rushUntil=now+1.88;
    e.listenAcross={x:source.x,z:source.z,start:now+.107,until:now+1.49,boots:true};
    return true
 }
 function listenAcross(e,now,dt){
    const q=e.listenAcross;
    if(!q)return false;
    if(!listening(e,now)||now>=q.until){e.listenAcross=null;return false}
    if(now<q.start)return false;
    stop(e);e.blocked=0;
    face(e,atan2(q.x-e.x,q.z-e.z),dt,3.52);
    return true
 }
 function stop(e){
    e.move=e.strafe=e.pace=0;e.waitStep=false
 }
 // A body already turning to the left has to brake before turning
 // right. A target almost directly behind should not change that choice
 // just because one foot or the traveller moved a few centimetres.
 function pivot(e,toward,dt,rate){
    const v=e.twistRate||0,brake=e.passing?.vault?43:31;
    let diff=angle(toward-e.dir);
    if(abs(v)>1.4&&abs(diff)>PI-.2&&diff*v<0)diff-=2*PI*Math.sign(diff);
    // Solve for an end speed which still leaves room to stop.
    const dtHalf=.5*dt*brake;
    const wish=Math.sign(diff)*min(rate,Math.sqrt(dtHalf*dtHalf+2*brake*abs(diff))-dtHalf);
    const omega=max(v-brake*dt,min(v+brake*dt,wish));
    const step=omega*dt;
    if(diff*step>=0&&abs(step)>abs(diff)){
       e.dir+=diff;e.twistRate=0
    }else{
       e.dir+=step;e.twistRate=omega
    }
    return abs(angle(toward-e.dir))
 }
 // Probe the next few steps, not a single boot-length. A half pace
 // either way can clear a post; a plank needs a second waypoint past
 // its far edge. Both legs have to fit before the guard commits.
 function shoulder(e,x,z,d,heading,free,nav,lying){
    const s=sin(heading),c=cos(heading);
    // Carry each footfall's ground height into the next. The rise
    // over an entire bank can exceed a single step by several times.
    let hit=0,floor=e.y;
    for(let f=.21;f<min(d-.06,2.85);f+=.21){
       const X=e.x+s*f,Z=e.z+c*f;
       if(!free(X,Z,.038,floor)){hit=f;break}
       floor=nav.floor(X,Z,floor)
    }
    if(!hit)return null;
    const margin=hit>.58?.096:.012;
    const offset=(f,r)=>({x:e.x+f*s+r*c,z:e.z+f*c-r*s});
    function clear(a,b){
       const h=b.x-a.x,k=b.z-a.z,n=Math.ceil(hypot(h,k)/.126);
       let ground=a.y??e.y;
       for(let i=1;i<=n;i++){
          const X=a.x+h*i/n,Z=a.z+k*i/n;
          if(!free(X,Z,margin,ground))return false;
          ground=nav.floor(X,Z,ground)
       }
       b.y=ground;return true
    }
    const first=e.detour||e.side||1;
    const far=min(d,hit+2.18);
    let best=null;
    for(const width of [.31,.58,.86,1.14,1.43,1.76,2.11,2.47,2.84]){
       for(const side of [first,-first]){
          const near=max(.015,hit-.17-.36*width);
          const start=offset(near,side*width);
          if(!clear(e,start))continue;
          // Another post might be on the way back in. Follow the
          // whole row before returning to the open lane.
          let span=far,end=offset(span,side*width);
          if(!clear(start,end))continue;
          let goal=offset(min(d,span+.84),0);
          while(!clear(end,goal)){
             if(span-far>1.91||d<=span+.1){end=null;break}
             span=min(d,span+1.23);
             const next=offset(span,side*width);
             if(!clear(end,next)){end=null;break}
             end=next;goal=offset(min(d,span+.84),0)
          }
          if(!end)continue;
          let corners=[start,end];
          if(clear(start,goal))corners.length=1;
          else{
            const middle=offset((near+span)*.5,side*width);
            if(clear(start,middle)&&clear(middle,goal))corners[1]=middle
          }
          const away=abs(angle(atan2(start.x-e.x,start.z-e.z)-e.dir));
          const cost=width+.16*away+(side===first?0:.071);
          if(!best||cost<best.cost)best={x,z,heading,side,cost,corners};
       }
       if(best)return best
    }
    return lying?GardenInspection.skirt(e,lying,x,z,d,heading,free,nav):null
 }
 // Moving men are not posts. Match a slower file; ease off before
 // crossing a comrade's line. When two files meet, each keeps to his
 // right along the same axis until both shoulders are past.
 function giveWay(e,x,z,d,heading,v,others,room,dt,moving){
   const a=sin(heading),b=cos(heading);
   if(!e.march)e.march={a,b,v};
   else{e.march.a=a;e.march.b=b;e.march.v=v}
   let pace=v,queue=null;
   for(const mate of others){
     if(mate===e||!mate.hp&&!(e.backRoad&&mate.backRoad&&mate.die<1)||mate.approach==='waiting')continue;
     const dx=mate.x-e.x,dz=mate.z-e.z;
     if(abs(dx)>5.35||abs(dz)>5.35)continue;
     const f=a*dx+b*dz;
     if(f<=0||f>5.35)continue;
     const r=dx*b-dz*a;
     if(!moving(mate)){
       // One beat to see whether the man ahead is stepping off too.
       // In a file, wait out a reload before trying to overtake.
       if(!e.bypass&&f<2.88&&abs(r)<.94&&cos(mate.dir-heading)>.82&&(!queue||f<queue.gap)){
          queue={mate,gap:f}
       }
       continue
     }
     const {a:c,b:h,v:w}=mate.march;
     const dot=a*c+b*h;
     if(dot>.77){
       if(abs(r)<1.23&&f<3)pace=min(pace,max(0,(mate.pace||0)+1.85*(f-1.39)));
       continue
     }
     if(dot>-.76){
       const k=a*h-b*c;
       const here=(dx*h-dz*c)/k,there=(dx*b-dz*a)/k;
       if(here<0||here>d||there<-.37||there>5.46)continue;
       const lag=here/v-there/w;
       if(lag<-.075||lag<=.075&&others.indexOf(e)<others.indexOf(mate))continue;
       const span=(there+1.18)/w;
       pace=min(pace,max(0,here-.94)/max(.18,span));
       continue
     }
     if(e.bypass||mate.bypass&&!mate.bypass.meeting)continue;
     const length=hypot(a-c,b-h),s=(a-c)/length,t=(b-h)/length;
     const along=s*dx+t*dz,sideways=t*dx-s*dz;
     if(abs(sideways)>1.42||along<1.7||along>=5.38)continue;
     const halfway=along*v/(v+w);
     if(halfway+1.12>=d)continue;
     const hand=sideways>.18?-1:1;
     const lane=sideways*.5+hand*.585;
     const point=n=>({x:e.x+n*s+lane*t,z:e.z+n*t-lane*s});
     const start=point(max(.65,halfway-1.08)),end=point(halfway+1.18);
     if(!room(start.x,start.z,.04)||!room(end.x,end.z,.04))continue;
     e.bypass={x,z,heading,corners:[start,end],meeting:true}
   }
   const before=e.trail;
   e.trail=null;
   if(queue){
     const {gap,mate}=queue;
     if(mate!==e.front){e.front=mate;e.patience=0}
     e.patience+=dt;
     if(e.patience<(!e.alarm&&mate.reload?3.23:.245)){
        e.trail=mate;
        pace=min(pace,max(0,2.34*(gap-1.19)))
     }
   }else e.front=null;
   if(before!==e.trail)e.probe=null;
   return pace
 }
 function walk(e,x,z,speed,dt,nav,streets,others,p,arrival=.13,now=0,footRoom,lying){
    const d=hypot(x-e.x,z-e.z),desired=atan2(x-e.x,z-e.z);
    if(now-(e.lastStride??now)>.14){
       e.bypass=e.probe=e.front=e.trail=null;
       e.pace=e.twistRate=e.turnTime=e.waited=0
    }
    e.lastStride=now;e.waitStep=false;
    const moving=o=>o.march&&(o.move||o.waitStep)&&now-o.lastStride<.14;
    if(d<arrival){stop(e);e.march=e.bypass=null;e.twistRate=0;return true}
    const towardPlayer=hypot(p.x-e.x,p.z-e.z);
    const free=(X,Z,pad=0,ground=e.y)=>{
       if(footRoom&&!footRoom(e,X,Z,pad))return false;
       if(!nav.clear(X,Z,ground,.31+pad)||!streets.free(X,Z,.305+pad))return false;
       if(lying){
          // The waist on the ground is narrower than the pair of
          // shoulders about to come up. Keep the rising point free.
          if(towardPlayer<5.4&&(hypot(p.x-X,p.z-Z)<min(.734+pad,towardPlayer)||
             !GardenInspection.ground(e,lying,X,Z,pad)))return false
       }else if(towardPlayer<4.1&&hypot(p.x-X,p.z-Z)<min(1.12+pad,towardPlayer))return false;
       for(const o of others){
          if(o===e||!(o.hp||o.disarmed&&withdrawing(o)||o.die<1&&(e.muster&&o.muster||e.backRoad&&o.backRoad))||o.approach==='waiting')continue;
          if(pad&&(o===e.trail||moving(o)))continue;
          if(abs(o.x-X)<.85+pad&&abs(o.z-Z)<.85+pad&&
             hypot(o.x-X,o.z-Z)<min(.85+pad,hypot(o.x-e.x,o.z-e.z)))return false
       }
       return true
    };
    let path=e.bypass;
    if(path&&hypot(path.x-x,path.z-z)>.55&&
       !(e.departure!=null&&abs(angle(desired-path.heading))<.12))path=e.bypass=null;
    const allowed=giveWay(e,x,z,d,desired,speed,others,free,dt,moving);
    path=e.bypass;
    if(!path&&d>.8){
       const look=e.probe;
       if(!look||hypot(e.x-look.x,e.z-look.z)>.38||abs(angle(desired-look.dir))>.18){
          e.probe={x:e.x,z:e.z,dir:desired};
          path=e.bypass=shoulder(e,x,z,d,desired,free,nav,lying);
          if(path)e.detour=path.side
       }
    }
    let heading=desired,len=d;
    if(path){
       const corners=path.corners;
       let target=corners[0];
       const outgoing=corners[1]||{x,z};
       const dx=outgoing.x-target.x,dz=outgoing.z-target.z;
       const behind=(target.x-e.x)*dx+(target.z-e.z)*dz;
       const left=hypot(target.x-e.x,target.z-e.z);
       if(left<.068||behind<=0&&target.rounded){
          corners.shift();target=corners[0]
       }
       if(!target)e.bypass=e.probe=null;
       else{
          // Lead the feet into the bend. Round the corner only when
          // the whole shortcut, not just its endpoint, is walkable.
          const next=corners[1]||{x,z};
          let rx=target.x-e.x,rz=target.z-e.z;
          const ahead=.32+.123*speed,over=ahead-hypot(rx,rz);
          if(over>0){
             const u=next.x-target.x,v=next.z-target.z,k=min(1,over/(hypot(u,v)||1));
             const ax=rx+u*k,az=rz+v*k;
             let ok=true;
             for(let j=1;j<=4&&ok;j++)ok=free(e.x+j*ax/4,e.z+j*az/4,.035);
             if(ok){rx=ax;rz=az;target.rounded=true}
          }
          len=hypot(rx,rz);heading=atan2(rx,rz)
       }
    }
    if(allowed<.08){
       // A blocked chain must be able to relinquish its order.
       stop(e);e.waited=(e.waited||0)+dt;
       if(e.waited<3.54)e.waitStep=true;
       else e.blocked+=dt;
       return false
    }
    e.waited=0;
    const speedNow=min(allowed,(e.pace||0)+dt*8.4,.65+3.7*d);
    // A horse coming down on him shortens the pivot. This changes
    // neither the acceleration of his feet nor the direction of a step.
    const gap=pivot(e,heading,dt,e.passing?.vault?5.9:speed>2?5.1:4.35);
    const rounding=gap>.2&&gap<.91&&path&&(e.pace||0)>.13;
    const length=min(speedNow*dt*(rounding?1-.68*gap:1),len);
    if(rounding)heading=e.dir+clamp(angle(heading-e.dir),.143);
    let X=e.x+sin(heading)*length,Z=e.z+cos(heading)*length;
    if(!free(X,Z)){
       // An opening can close while the man is on the way. Plant a
       // foot and look again before leaning into the other shoulder.
       e.bypass=e.probe=null;e.blocked+=dt;
       stop(e);return false
    }
    if(gap>.2&&!rounding){
       stop(e);e.turnTime=(e.turnTime||0)+dt;
       if(e.turnTime>.99)e.blocked+=dt;
       return false
    }
    e.turnTime=0;e.stride=heading;e.x=X;e.z=Z;e.y=nav.floor(X,Z,e.y);
    e.pace=length/dt;e.move=min(1,e.pace/2.43);e.strafe=0;e.blocked=0;
    // Landing at a post can end the order immediately. Keep the foot
    // travel that actually happened, independent of the next order.
    e.stepTime=now;e.stepPace=e.pace;
    if(hypot(X-x,Z-z)>=arrival)return false;
    e.bypass=e.probe=e.march=null;return true
 }
 // A search without a second man to signal to. He heard one spot.
 // If a coping, a load of crates or the bank cuts him off, look for
 // one place nearby with a view past the end. No player coordinates.
 function vantage(e,nav,streets,room,limit){
    const [X,Z]=e.search,range=hypot(X-e.x,Z-e.z);
    const aim=atan2(X-e.x,Z-e.z);
    function clear(x,z,y){
       return nav.clear(x,z,y,.315)&&streets.free(x,z,.305)&&(!room||room(e,x,z,.003))
    }
    function along(x,z,y,dx,dz,n){
       let length=0;
       while(length+.115<n){
          length+=.115;
          const a=x+dx*length,b=z+dz*length;
          if(!clear(a,b,y))return length-.115;
          y=nav.floor(a,b,y)
       }
       return length
    }
    const before=along(e.x,e.z,e.y,sin(aim),cos(aim),min(range,3.5));
    let best=null,score=.48;
    for(const side of [e.side||1,-(e.side||1)]){
       for(const ang of [.57,1.04,1.56,1.83,2.16]){
          const dx=sin(aim+side*ang),dz=cos(aim+side*ang);
          let y=e.y;
          for(let i=1;i<=16;i++){
             const dist=i*.12,x=e.x+dx*dist,z=e.z+dz*dist;
             if(dist>limit||!clear(x,z,y))break;
             y=nav.floor(x,z,y);
             if(i<7||i%3!==1)continue;
             const d=hypot(X-x,Z-z);
             if(d<1.27||d>range+.63)continue;
             const view=along(x,z,y,(X-x)/d,(Z-z)/d,min(d,3.5));
             const use=view-before+min(.83,range-d)*.59-dist*.14-.092*ang;
             if(use>score){best={x,z,side};score=use}
          }
       }
    }
    return best
 }
 function checkEdge(e,now,dt,walk,nav,streets,room){
    const end=e.searchTime;
    if(!e.search||!(end>now)||e.inquiry||e.alarm||e.inspectBody||e.street||
       e.signal||e.trace||e.fire||e.stun||e.reload||e.bash||e.warning||e.disarmed||
       e.heard==='signal'||e.role!=='looting'&&e.role!=='patrol')return false;
    const [X,Z]=e.search;
    let q=e.edgeCheck;
    if(!q||q.order!==e.search||q.end!==end||now-q.last>.27){
       const worker=e.role==='looting';
       const close=worker&&hypot(X-e.x,Z-e.z)<3.09;
       if(!close&&!(e.blocked>=.26)&&!(e.waited>.79))return false;
       if(end-now<.62)return false;
       const canMove=e.order!=='watch'&&e.order!=='support'||e.drawnTo>now;
       const spot=!close&&canMove&&end-now>2.64&&vantage(e,nav,streets,room,min(1.94,end-now-1.87));
       e.edgeCheck=q={order:e.search,end,at:now,last:now,spot,side:spot?.side||e.side||1,
          near:e.heard==='china'||e.heard==='step',worker,phase:spot?'walk':'turn'};
       stop(e);e.bypass=e.probe=e.march=null;e.waited=e.blocked=e.turnTime=0
    }
    q.last=now;
    if(q.phase==='walk'){
       const {x,z}=q.spot;
       if(now-q.at<2.36&&end-now>.97&&!(e.blocked>=.23)&&!(e.waited>.4)&&
          !walk(e,x,z,1.68,dt,.091))return true;
       q.phase='turn';e.bypass=e.probe=e.march=null;e.waited=e.blocked=0
    }
    // His head leads the stock. One glance at the nearer edge and one
    // past it, followed by the original noise. Sight follows the head.
    stop(e);
    const toward=atan2(X-e.x,Z-e.z);
    if(q.phase==='turn'){
       if(pivot(e,toward,dt,3.94)>.14)return true;
       q.phase='look';q.see=now
    }
    const age=now-q.see;
    function smooth(x){x=min(1,max(0,x));return x*x*(3-2*x)}
    const look=q.side*(.35*smooth(age/.37)-.83*smooth((age-.52)/.71)+.48*smooth((age-1.48)/.64));
    pivot(e,toward+.39*look,dt,2.38);
    e.beatYaw=look*.61;
    e.beatNod=(q.near?.24:-.076)*smooth(age/.54)*(1-smooth((age-1.32)/.75));e.onBeat=true;
    if(age>2.21){
       // Let the regular beat or the walk back to the case take over.
       // Do not shorten a separate alert, reload or sound diversion.
       e.searchTime=now;e.lookout=e.edgeCheck=null;e.onBeat=false
    }
    return true
 }
 // The coarse line of sight between the two posts is not enough
 // for boots to clear a corner on the return trip. When only the
 // last step is obstructed, end the round a pace short of the edge.
 function watchEnd(x,z,y,X,Z,nav,streets){
    const dx=X-x,dz=Z-z,d=hypot(dx,dz);
    const n=Math.ceil(d/.058);
    for(let i=0;i<=n;i++){
       const f=i/n,u=x+dx*f,v=z+dz*f;
       if(!nav.clear(u,v,y,.366)||!streets.free(u,v,.349)){
          const safe=f-.365/d;
          return safe>.66&&safe*d>1.19?[x+safe*dx,z+safe*dz]:null
       }
       y=nav.floor(u,v,y)
    }
    return [X,Z]
 }
 // The order to search expired while he was still hurrying towards
 // a sound. Plant his feet and check the last approach before he turns.
 function lastLook(e,now,dt){
    const age=now-e.searchTime;
    if(!e.search||age<0||now>=e.searchTime+.64||e.alarm||e.street||e.stun||e.reload||e.inspectBody||e.role!=='patrol')return false;
    if(!e.lookout||e.lookout.order!==e.search||e.lookout.until!==e.searchTime){
       if(!(now-e.lastStride<.135&&e.pace>.3))return false;
       e.lookout={order:e.search,until:e.searchTime,dir:e.dir}
    }
    stop(e);e.bypass=e.probe=null;
    const a=e.lookout.dir;
    const cue=atan2(e.search[0]-e.x,e.search[1]-e.z);
    const sweep=e.side*min(.47,age*.84);
    const look=clamp(angle(cue-a)+sweep,.77);
    pivot(e,a+look*.44,dt,2.75);
    e.beatYaw=look*.56;e.beatNod=-.082*sin(age*5);e.onBeat=true;
    return true
 }
 // A beat has two ends and a path past the gate. The returning
 // patrol can look up the lane without stopping and pivoting twice.
 // The destination and the lane are assigned before the player comes
 // into view. Detection uses the same glance that the player sees.
 const clamp=(q,l)=>max(-l,min(l,q));
 function circuit(e,now,dt,walk,water){
   const {watch,pattern,sweep,patrol}=e;
   const [x,z]=patrol[e.direction];
   const out=atan2(x-e.x,z-e.z);
   const far=water&&e.direction%2===1;
   const post=far?watch+PI:watch+sweep*.41;
   const walking=now>=e.scan;
   let glance=0,tilt=0;
   if(walking){
     const move=e.order==='scout'?1.67:1.22+.11*(e.idx%3);
     if(walk(e,x,z,move,dt)||e.blocked>.64){
       const n=patrol.length,blocked=e.blocked>.64;
       e.direction=(e.direction+1)%n;e.blocked=0;
       const atHome=patrol[(e.direction+n-1)%n]===e.home;
       const [a,b]=patrol[e.direction];
       const onward=atan2(a-e.x,b-e.z);
       const cross=atHome&&!water&&!blocked&&n>=4&&abs(angle(onward-e.dir))<1.21;
       // Check both approaches from the ends. A small watch post
       // has room for a single guard, who looks up instead of pacing.
       const hold=n===1?5.31:water?2.15:(2.45+.82*(1+sin(now*.73+pattern)))*(e.rifle?1.32:1);
       e.scan=now+(cross?0:blocked?1.28:hold);
       e.lookAcross=cross?now+.94:0;
       e.stance=null;
       if(!cross)stop(e)
     }
     if(e.lookAcross>now)glance=clamp(angle(post-e.dir),.76);
     else if(e.move&&hypot(x-e.x,z-e.z)<1.05)glance=clamp(angle(post-e.dir),.51)
   }else{
     const left=e.scan-now;
     if(!e.stance){
       const a=angle(post-e.dir),b=angle(out-post);
       // Let the head lead the shoulders for the last part of a turn.
       const bias=far?0:clamp((b-a)*.25,.52);
       e.stance={at:now,facing:post+bias}
     }
     const phase=now-e.stance.at;
     const to=e.stance.facing;
     stop(e);pivot(e,to,dt,2.97);
     const point=phase<.38||far?post:post+.29*sin(pattern+phase*1.37);
     const watchYaw=clamp(angle(point-e.dir),.79);
     const ahead=patrol.length===1?0:min(1,max(0,(.56-left)/.41));
     glance=watchYaw+(clamp(angle(out-e.dir),.78)-watchYaw)*ahead;
     tilt=.055*sin(phase*1.84+pattern)
   }
   const f=1-exp(-dt*8.5);
   e.beatYaw=(e.beatYaw||0)+clamp((glance-(e.beatYaw||0))*f,3.86*dt);
   e.beatNod=tilt;e.onBeat=true
 }
 // Once the shoulder commits, the stock has a finite sweep. The
 // player can beat it by moving, even without a dodge or a parry.
 function commit(e,p){
   const dir=atan2(p.x-e.x,p.z-e.z);
   e.swing={angle:dir,sin:sin(dir),cos:cos(dir)}
 }
 function connects(e,p,mounted){
   if(!e.swing)return false;
   const dx=p.x-e.x,dz=p.z-e.z;
   const along=dx*e.swing.sin+dz*e.swing.cos;
   const off=abs(dx*e.swing.cos-dz*e.swing.sin);
   return along>-.045&&along<2.96&&off<min(.98,.46+.24*max(.4,along))+(mounted?.28:0)
 }
 function recover(e,t,difficulty,deflected){
   e.bash=0;e.swing=null;
   const rest=deflected?1.01:[1.61,1.29,.79][difficulty];
   e.balanceAt=t+rest;
   // No transition directly from the downswing into another windup.
   // A sidestep, block, or a miss leaves a moment to counter.
   e.trigger=max(e.trigger,1.19+rest);
   e.nextOrder=max(e.nextOrder||0,e.balanceAt);
   e.check=0
 }
 function dutySign(e,now){
    const d=e.street?.duty;
    if(!d||now==null||!e.hp||e.signal||e.warning||e.fire||e.stun||e.bash||e.reload||e.disarmed||
       e.inquiry||e.trace||e.ranks||e.gateSign||e.buddy||e.tarry||e.passing||e.echo||
       e.street.opened||e.street.moving||e.street.lookAcross)return null;
    const gap=now-d.last;
    if(gap<0||gap>.3||!d.look&&!d.lock)return null;
    let job=d.pose;
    if(!job){job=d.pose=()=>{};job.call=0}
    const u=gap/.3,fade=1-u*u*(3-2*u);
    const look=d.look*fade,check=d.lock*fade,turn=d.turn*look;
    job.yaw=turn-.38*check;
    job.gaze=-.464*look+.246*check;
    job.sentry=.76*turn-.237*check;
    job.shade=d.arm*fade;
    job.lockCheck=check;
    return job
 }
 function look(e,guard,now){
    const duty=sentryLook(e,now,guard)||dutySign(e,now);
    if(duty)return duty;
   if(!e.hp||e.signal||e.warning||e.stun||e.bash)return guard;
   const peek=e.street?.peekYaw||0;
   if(abs(peek)<.004&&(!e.onBeat||e.alarm||e.reload))return guard;
   let w=e.glancing;
   if(!w){
     w=e.glancing=barrel=>w.guard?.(barrel)
   }
   w.guard=guard;
   w.yaw=abs(peek)>=.004?peek:e.beatYaw||0;w.gaze=e.onBeat?e.beatNod:0;
   return w
 }
 // Only one man crosses into a different firing lane. A wingman can close
 // in on a reload, or unblock a shot, without the whole file orbiting.
 function position(e,p,others,nav,streets,clear,kind){
    const d=hypot(p.x-e.x,p.z-e.z),dx=(p.x-e.x)/d,dz=(p.z-e.z)/d;
    const push=kind==='rush',short=kind==='reform';
    const forward=push?min(d-1.55,7.5):short?.4:min(4.5,d-5);
    if(forward<.35)return null;
    const lateral=push?.35:short?1.65:3.3;
    for(const side of [e.side,-e.side])for(const fraction of [1,.68]){
       const a=forward*fraction,b=lateral*side*fraction;
       const x=e.x+dx*a+dz*b,z=e.z+dz*a-dx*b;
       if(hypot(x-e.home[0],z-e.home[1])>(push?17:10))continue;
       if(others.some(o=>o!==e&&o.hp&&hypot(o.x-x,o.z-z)<2.3))continue;
       if(!nav.line(e.x,e.z,x,z,.34,e.y))continue;
       const y=nav.floor(x,z,e.y);
       if(abs(y-e.y)>1.05)continue;
       let room=true;
       const n=Math.ceil(hypot(a,b)/.32);
       for(let i=1;i<=n&&room;i++)room=streets.free(e.x+(x-e.x)*i/n,e.z+(z-e.z)*i/n,.33);
       if(room&&clear(x,y,z))return {x,z,kind,speed:push?3.12:short?1.94:2.68}
    }
    return null
 }
 function order(e,others,now,reloading){
    if(e.warning||e.bash||e.reload||e.stun||e.street||e.relief||e.dist<2.35)return '';
    if(e.reform>now)return 'reform';
    if(e.nextOrder>now||e.dist>32||others.some(o=>o!==e&&o.hp&&o.bound))return '';
    const covered=others.some(o=>o!==e&&o.hp&&o.clear&&o.alarm&&(o.warning>0||o.fire>.35));
    if(e.stalker&&e.dist<13&&(reloading||covered||e.dist<6.5))return 'rush';
    if(e.order!=='flank'&&e.order!=='scout')return '';
    if(!e.movedUp&&e.dist>9&&(covered||reloading&&e.dist<20))return 'flank';
    return ''
 }
 // Low posture buys time, rather than erasing a plainly moving silhouette.
 // Waiting out of sight, water, a feint or a noise diversion all interrupt
 // recognition. The post's own negotiation takes precedence.
 function notice(e,dt,{visible,frontal,moving,difficulty,lit,known,gate,shade=0}){
    const distance=(known?23:gate?19:8.8)*(.68+.44*lit)*(difficulty===2?1.2:1);
    const sees=visible&&frontal&&e.dist<distance&&difficulty>0;
    const duration=(known?.64:gate?2.3:2.05)*(difficulty===2?.74:1);
    // With the post's lantern out he can still follow a moving coat.
    // At arm's length, or once he has recognised it, nothing changes.
    const pace=shade>0&&difficulty===1&&!known?
      1-shade*min(.83,max(0,(e.dist-3.5)*.32)):1;
    const delta=sees?(moving||known?pace:e.dist<4?.66:-.25-.39*shade)/duration:-1.45;
    e.notice=max(0,min(1,(e.notice||0)+dt*delta));
    e.nearGlance=sees&&e.notice>.12&&e.dist<4.14?.86:
      e.notice>.085?max(0,(e.nearGlance||0)-dt):0;
    // Leave time to see him turn back to his patrol. The caller still
    // has to check where he actually faces, and who else is looking.
    if(known||!visible||e.notice>=1)e.hadLook=0;
    else if(e.notice>.19)e.hadLook=2.3;
    else if(e.hadLook)e.hadLook=max(0,e.hadLook-dt);
    return e.notice>=1
 }
 // The whistle gets attention, the arm gives direction. Only the first
 // observer leads it, and a scout repeats the point he actually saw.
 function responder(e,mate,now){
    return mate!==e&&mate.hp>0&&!mate.passing&&!mate.buddy&&!mate.tarry&&!mate.alarm&&!mate.stun&&!mate.bash&&!mate.reload&&
      mate.approach!=='waiting'&&!(mate.alertUntil>now||mate.drawnTo>now)&&
      hypot(mate.x-e.x,mate.z-e.z)<22
 }
 function point(e,pack,p,now,visible){
    if(!e.hp||e.passing||e.stun||!e.alarm||!e.clear||e.bash||e.warning||e.fire||e.reload||
       e.pathIn?.length||e.bound||e.dist<5||e.dist>42||pack.some(o=>o.signal||o.calledUntil>now))return false;
    const mates=pack.filter(o=>responder(e,o,now)&&visible(e,o));
    if(!mates.length)return false;
    const side=sin(atan2(mates[0].x-e.x,mates[0].z-e.z)-e.dir);
    e.signal={start:now,x:p.x,z:p.z,side:side<0?-1:1,mates,sent:false};
    for(const mate of mates)mate.attention={x:e.x,z:e.z,until:now+.56};
    e.calledUntil=now+4.5;stop(e);return true
 }
 // A man behind a high board hears a call, then checks a raised arm
 // over his own shoulder. Feet follow the head only on a wide turn.
 // Keep the bearing of the sound, never the rider's moving position.
 function sentryTurn(e,cue,now,dt){
    const f=e.street;
    if(!f||f.opened||f.moving||f.returning||f.lookAcross||f.shots||f.q?.fell||
       !f.q||f.brake>0||e.stoop>.2||e.warning||e.fire)return false;
    let w=f.hearken;
    if(!w||w.cue!==cue){
       const dx=cue.x-e.x,dz=cue.z-e.z;
       let delta=angle(atan2(dx,dz)-e.dir);
       // Directly behind him both turns sound alike. Look over the
       // shoulder nearest his own opening, even across the angle wrap.
       if(abs(delta)>PI-.082&&f.q.side*delta>0)delta-=2*PI*f.q.side;
       const shift=clamp(delta-clamp(delta,.91),1.46);
       const pause=.039+min(.065,hypot(dx,dz)/334)+(f.q.side>0?.073:0);
       w=f.hearken={cue,bearing:e.dir+delta,turn:e.dir+shift,said:cue.until-.56+pause,head:0}
    }
    const age=now-w.said;
    // No catch-up turn in a slow frame. The second file is still
    // looking down the lane as the nearer man's chin starts to rise.
    if(age>.061)face(e,w.turn,min(dt,age-.061),4.38);
    const gap=w.bearing-e.dir;
    if(age>0)w.head+=clamp(clamp(gap,1.045)-w.head,5.36*min(age,dt));
    w.at=now;f.peekYaw=w.head;
    return true
 }
 function sentryLook(e,now,guard){
    const f=e.street,w=f?.hearken;
    if(!w||now==null||!e.hp||f.opened||e.stun||e.bash||e.warning||e.reload||e.alarm||e.fire)return null;
    const t=now-w.at;
    if(t<0||t>.39)return null;
    const x=max(0,(t-.08)/.31),fade=1-x*x*(3-2*x);
    // Let him lower his shading hand before stepping through the gap.
    // The old idle gesture eases out on its original clock.
    const job=dutySign(e,now)||(w.pose??=barrel=>w.guard?.(barrel));
    w.guard=guard;
    const mix=min(1,max(0,(now-w.said)/.19)),prior=job===w.pose?0:1-mix;
    const neck=(f.peekYaw||0)*fade;
    // His own exit may already be at the other shoulder by the end of
    // the look. Track its moving bearing through the turn.
    job.yaw=(job.yaw||0)*prior+(f.peekYaw||0);
    job.gaze=(job.gaze||0)*prior-.086*abs(neck);
    job.sentry=(job.sentry||0)*prior+.62*neck;
    return job
 }
 function attend(e,now,dt){
    const cue=e.attention;
    if(!cue)return false;
    // Leave a man facing the oncoming horse. Otherwise a whistle
    // can freeze him in mid-step while he looks round at his mate.
    if(now>=cue.until||!e.hp||e.passing||e.alarm||e.bash||e.reload||e.stun||e.alertUntil>now||e.drawnTo>now){
      e.attention=null;return false
    }
    stop(e);
    if(!sentryTurn(e,cue,now,dt))face(e,atan2(cue.x-e.x,cue.z-e.z),dt,5.7);
    return true
 }
 // An open lane between two caps does not mean the raised arm clears
 // the wall. The last painted palm is in world space on both rigs.
 function readSignal(e,mate,now,open){
    const note=e.signal,to=note?.palm;
    if(!to||!(now>=note.shown&&now-note.shown<=.148)||to.y<e.y+1.04)return false;
    const from={x:mate.x,y:mate.y+1.64-.2*mate.cover,z:mate.z};
    return open(from,to)
 }
 function relay(pack,now,visible,open){
    for(const e of pack){
      const note=e.signal;
      if(!note)continue;
      const age=now-note.start;
      if(!e.hp||!e.alarm||e.stun||e.reload||e.bash||e.dist<3.65||age>=.87){
        e.signal=null;continue
      }
      if(age<.49||note.sent)continue;
      note.sent=true;
      for(const mate of note.mates){
        if(!pack.includes(mate)||!responder(e,mate,now)||!visible(e,mate))continue;
        if(open&&!readSignal(e,mate,now,open))continue;
        const w=mate.street?.hearken;
        const read=w&&w.cue===mate.attention&&now>=w.at&&now-w.at<.135;
        const eyes=mate.dir+(read?w.head:0);
        if(abs(angle(atan2(e.x-mate.x,e.z-mate.z)-eyes))>1.12)continue;
        if(read)w.saw=now;
        mate.attention=null;
        mate.alertUntil=now+4.8;mate.search=[note.x,note.z];mate.searchTime=now+3.6;
        mate.answerAt=now+.11+.39*mate.idx;
        mate.signalledAt=now;mate.heard='signal';mate.inspectBody=false
      }
    }
 }
 // Measure the audible pass at the chest using the muzzle segment
 // already shortened by the first solid surface. A man beyond an end
 // wall or on its far side mustn't hear the ball zip past his ear.
 function nearMiss(pack,from,end,when,chest,clear){
    const vx=end.x-from.x,vz=end.z-from.z,vv=vx*vx+vz*vz;
    if(vv<16)return null;
    let best=null;
    for(const e of pack){
       if(!e.hp||e.giver||e.disarmed||e.departure!=null||e.approach==='waiting'||
          e.bash||e.stun||e.fire||e.reload||e.signal||e.relief||e.trace||e.retreat||
          e.balanceAt>when||e.pinUntil>when||e.braveAt>when||e.street&&!e.street.opened)continue;
       const t=((e.x-from.x)*vx+(e.z-from.z)*vz)/vv;
       if(t<=0||t>1||vv*t*t<16)continue;
       const x=from.x+t*vx,z=from.z+t*vz,dx=x-e.x,dz=z-e.z;
       if(dx*dx+dz*dz>1.21)continue;
       const y=from.y+t*(end.y-from.y),h=chest(e);
       const d=hypot(dx,dz,1.4*max(0,y-h-.43,h-y-.39));
       if(d>1.1||best&&d>=best.d||!clear(x,y,z,e,h))continue;
       best={e,d,side:dx*cos(e.dir)-dz*sin(e.dir)<0?1:-1}
    }
    return best
 }
 function duck(e,time){
    if(!e.duck)return false;
    const t=time-e.duck.time;
    if(t>=.71||e.stun||!e.hp||e.reload||e.giver||e.bash){e.duck=null;return false}
    const a=min(1,t/.186,(.71-t)/.318);
    e.stoop=.83*a*a*(3-2*a);
    stop(e);return true
 }
 // Lower the barrel with the right hand, glance towards the other post,
 // then sweep the free arm from above the shoulder down the road.
 // At the palace gate the first man in the open checks the traveller.
 // He can only judge a deliberate halt or a step back along his own
 // sight line. No time is added to the firing order for running past.
 function hail(task,men,now,dt,{p,quiet,low,still,settling,see,visible,call}){
    for(const e of men)e.gateSign=null;
    let q=task.gateCall;
    if(q?.done)return;
    const end=()=>{if(q)q.done=true};
    if(!quiet||men.some(e=>e.fire||e.fired!=null||e.sighted||e.bash||!e.hp||e.reload))return end();
    // He just answered a knock and let the moving door by. Give
    // this man time to see an empty hand at arm's length. The other
    // posts know nothing about it until they can see the gesture.
    const possible=(e,near=false)=>e.hp&&e.clear&&e.dist>(near?.746:2.65)&&e.dist<43&&!e.signal&&!e.stun&&!e.pathIn?.length&&
       !(e.attention?.until>now||e.drawnTo>now||e.bound||e.balanceAt>now||e.buddy||e.inquiry||e.duck||e.trace)&&
       !e.doorStep&&(near||!e.move)&&abs(angle(atan2(p.x-e.x,p.z-e.z)-e.dir))<1.12;
    if(!q){
       const neighbour=men.find(e=>e.answeredDoor>now&&e.dist<5.54&&possible(e,true)&&see(e));
       const man=neighbour||men.find(e=>possible(e)&&e.alarm&&e.dist<=31&&e.dist>8.2&&e.trigger>2.39&&
          !e.warning&&see(e));
       if(!man||men.some(e=>e.warning))return;
       q=task.gateCall={lead:man.number,atDoor:!!neighbour,from:now,closest:hypot(p.x-man.x,p.z-man.z),wait:0}
    }
    const lead=men.find(e=>e.number===q.lead);
    if(!lead||!possible(lead,q.atDoor)||!see(lead))return end();
    const range=hypot(p.x-lead.x,p.z-lead.z);
    const age=now-q.from;
    if(!q.pass){
       // If the traveller has already started going down at the end
       // of the call, give that single movement time to finish.
       const responding=q.offered!=null;
       const finishing=(responding||low&&still&&q.wait>0)&&age<6.16;
       if(q.atDoor?range<.755||range>6||age>3.65&&!finishing:
          !lead.alarm||range<=7.7||age>5.55&&!finishing)return end();
       q.closest=min(q.closest,range);
       if(!q.called&&age>=.19){q.called=true;call(lead)}
       q.wait=low&&(still||q.atDoor&&p.speed<1.71)?q.wait+dt:0;
       // The empty palm has to come up. A step back while lifting
       // it should not be mistaken for refusing to approach.
       if(responding&&now-q.offered>.48){
         q.pass=now;q.back=false;q.line=q.closest
       }
       const back=range-q.closest;
       if(!responding&&age>.36&&(q.wait>=.42||back>1.34)){
         q.pass=now;q.back=back>1.34&&q.wait<.42;q.line=q.closest
       }
    }
    if(q.pass){
       if(q.offered==null&&!low&&(!q.back||range<q.line+.78))return end();
       if(men.some(e=>e.hp&&e.dist<=(q.atDoor&&e===lead?.746:2.65)))return end()
    }
    for(const e of men){
       const giving=e===lead;
       if(!giving&&(!possible(e)||!see(e)||q.atDoor&&!visible(e,lead)))continue;
       const elapsed=q.pass?now-q.pass:-1;
       // The guard at the other barricade looks at the raised palm,
       // checks his own lane, then comes back to the traveller.
       const reply=giving||age>2.61&&elapsed<0||!visible(e,lead)?0:
          clamp(angle(atan2(lead.x-e.x,lead.z-e.z)-e.dir),.68);
       const t=elapsed-.11-(e.idx%3)*.102;
       const lower=giving?0:.055*max(0,sin(t*1.22+e.pattern))+.34*min(1,max(0,1-t*3.1));
       // He has seen the traveller check his stride. Keep the signal
       // while those last footsteps die away, but count neither time
       // nor a reply until he has actually stopped. Never recall a ball.
       const waiting=(still||settling||q.offered!=null||q.atDoor&&low)&&!q.pass;
       e.gateSign={giving,atDoor:q.atDoor,age,elapsed,back:q.back,reply,low:lower,waiting,answered:q.offered!=null,
          insist:q.pass||waiting?1:min(1,max(0,(lead.trigger-1.53)/.48))}
    }
 }
 // One sentry acknowledges the raised hand, then covers the entrance he
 // can actually see. Leave both feet and the real firing order alone.
 function watchDoor(task,team,now,dt,doors,seenHand,clearWay,frames=[]){
    const q=task.gateCall;
    if(!q||q.done&&!q.keeper)return;
    const waiting=e=>e.gateSign?.waiting&&!e.gateSign.giving&&!e.gateSign.atDoor&&
       !e.gateSign.thread&&e.gateSign.elapsed<0&&e.clear&&e.alarm;
    const free=e=>e.hp&&!e.warning&&!e.fire&&!e.reload&&!e.bash&&!e.stun&&!e.duck&&!e.disarmed&&
       !e.tarry&&!e.buddy&&!e.holdFire&&!e.passing&&!e.bound&&!e.bounding&&!e.doubt&&
       !e.signal&&!e.checkFire&&!e.lookBack&&!e.trace&&!e.inquiry&&!e.relief&&!e.ranks&&
       !e.waitForLane&&!e.checkLane&&!(e.setFeet>now)&&!(e.attention?.until>now)&&
       !(e.move>.05||e.gait>.09||e.stepTime===now)&&e.dist>8;
    const age=now-q.from;
    const lead=!q.done&&!q.pass&&age>.45&&age<4.66&&team.find(e=>e.hp&&e.gateSign?.giving&&e.gateSign.waiting);
    const direction=(e,g)=>angle(atan2(g.x-e.x,g.z-e.z)-e.dir);
    if(lead&&!q.keeper&&age<2.87&&(q.nextWatch??0)<=now){
       q.nextWatch=now+.22;
       let best=Infinity;
       for(const e of team){
          if(!waiting(e)||!free(e)||!seenHand(e,lead))continue;
          const outward=lead.x<e.x?1:-1;
          const consider=(x,z,rank,post=false)=>{
             const gate={x,z,post},yaw=direction(e,gate);
             if(yaw*outward<(post?.205:.29)||abs(yaw)>1.26)return;
             const cost=rank+hypot(x-e.x,z-e.z)+(e.order==='support'?-1.27:0);
             if(cost<best&&clearWay(e,gate)){
                best=cost;q.keeper={id:e.number,gate,start:max(now,q.from+1.24),test:now+.14}
             }
          };
          for(const {approach} of doors){
             const [x,z]=approach[approach.length-1];
             if((x-e.x)*outward<=0)continue;
             consider(x,z,0);
             // A column can hide the centre but leave the near jamb in sight.
             if(best>=30)for(const h of [-1,1])consider(x+1.07*h,z,30)
          }
          // The tall screen beside this very sentry often masks the
          // entire doorway. The outside edge of the traveller's chest
          // is a nearer place where a second man could show himself.
          if(best>=60)for(const f of frames){
             if(!f.player||f.fell||f.side!==outward)continue;
             for(const h of [2.23,1.68,1.19]){
                consider(f.x+h*f.side*f.c-.68*f.s,f.z-h*f.side*f.s-.68*f.c,60+(2.23-h)*2,true)
             }
          }
       }
    }
    for(const e of team){
       const k=lead&&q.keeper?.id===e.number?q.keeper:null;
       const live=k&&!k.lost&&waiting(e)&&free(e);
       let turn=0;
       if(live&&now>=k.start){
          const t=now-k.start,a=direction(e,k.gate);
          if(abs(a)>1.31||now>=k.test&&(!seenHand(e,lead)||!clearWay(e,k.gate)))k.lost=true;
          if(now>=k.test)k.test=now+.19;
          const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
          if(!k.lost)turn=clamp(a,1.07)*smooth(t/.71)*(1-smooth((t-1.47)/.85))
       }
       const old=e.guardDoor||0;
       if(!turn&&!old)continue;
       const hard=!free(e)||e.gateSign?.giving||e.gateSign?.thread||e.gateSign?.elapsed>=0;
       const value=hard?0:old+clamp(turn-old,dt*(live?3.24:4.39));
       e.guardDoor=abs(value)<.001?0:value;
       e.guardPost=!!e.guardDoor&&!!q.keeper?.gate.post;
       if(e.guardDoor&&e.gateSign)e.gateSign.coverDoor=e.guardDoor
    }
    if(q.done&&q.keeper&&!team.some(e=>e.guardDoor))q.keeper=null
 }
 function onWatch(e,prior=null){
    const yaw=e.guardDoor;
    if(!yaw||!e.hp||e.fire||e.warning||e.bash||e.stun||e.reload)return prior;
    const job=gun=>{
       const k=abs(yaw);
       gun.rotation.y+=.51*yaw;
       gun.rotation.x+=.31*k;
       gun.position.y-=.062*k;
       gun.position.x+=.086*yaw
    };
    job.sentry=yaw;
    job.yaw=.65*yaw+(prior?.yaw||0)*(1-min(1,abs(yaw)*2.35));
    job.gaze=(prior?.gaze||0)-.055*abs(yaw);
    return job
 }
 // The man who took the roll, on a later visit. He recognises a
 // face in the open. A short call can draw a glance, but the rest of
 // the file must actually see his hand to hold their fire.
 function reunion(q,men,now,dt,{p,quiet,light,see,visible,call}){
    const lead=men.find(e=>e.number===q.id);
    const ready=e=>e&&e.hp&&!e.disarmed&&e.departure==null&&!e.stun&&!e.bash&&
       !e.sighted&&!e.warning&&!e.signal&&!e.fire&&!e.reload&&!e.tarry&&!e.buddy&&
       !e.duck&&!e.bound&&!e.retreat&&!e.trace&&!e.pathIn?.length&&!e.flank&&
       !e.ranks&&!e.inquiry&&!e.doorStep&&(!e.street||e.street.opened);
    const facing=(e,o)=>angle(atan2(o.x-e.x,o.z-e.z)-e.dir);
    const started=q.from!=null;
    for(const e of men){
       if(e.gateSign?.thread)e.gateSign=null;
       if(e.threadLook)e.threadLook*=exp(-dt*5.3)
    }
    if(q.done)return;
    if(!quiet||p.speed>=3.35||!lead?.hp||lead.disarmed||lead.departure!=null){
       q.look=0;
       if(started)q.done=true;
       return
    }
    if(!started){
       if(!ready(lead)||lead.dist<1.36||lead.dist>11+21*light||abs(facing(lead,p))>.97||
          lead.drawnTo>now||!lead.clear||!see(lead)){q.look=0;return}
       q.look=(q.look||0)+dt;
       if(q.look<.19)return;
       q.from=now;q.others=new Set();q.far=lead.dist>8.4;
       call(lead)
    }
    // The signal ends. A slow walker who stops to bind a wound or
    // disappears behind a box still has permission to walk through.
    const t=now-q.from;
    for(const e of men){
       const giving=e===lead;
       if(!ready(e)||!e.clear)continue;
       if(!giving&&!q.others.has(e.number)){
          if(t>1.69||!ready(lead)||!lead.clear||!see(lead)||!see(e))continue;
          const d=hypot(lead.x-e.x,lead.z-e.z);
          if(d>13.6)continue;
          const turn=facing(e,lead);
          if(t<.092+d*.011)continue;
          // Follow the call with the head before recognising a palm.
          // Don't mix a per-frame decay with the opening turn.
          const look=min(1,(t-.092-d*.011)/.213);
          e.threadLook=clamp(turn,.912)*look*look*(3-2*look);
          if(t<.34||abs(turn-e.threadLook)>1.32||!visible(e,lead))continue;
          q.others.add(e.number)
       }
       // As the traveller comes within a few steps, touch the knot
       // to the chest. Once, even if he walks back and forth.
       let near;
       if(giving&&q.far&&t>3.4){
          if(q.near==null&&e.dist<5.86&&e.dist>1.54&&abs(facing(e,p))<1.02&&see(e))
             q.near=now;
          if(q.near!=null&&now-q.near<2.25)near=now-q.near
       }
       e.gateSign={giving,thread:true,age:t,elapsed:t,low:.04,insist:1,reply:0,answered:true,near}
    }
 }
 // The two hands that cradle the stock cannot also be signalling.
 // Hold it low in the left hand. The right comes up palm out, drops
 // toward the ground, and opens to the side only after a real response.
 function checkHand(e){
    const note=e.gateSign;
    if(!note||!e.hp||e.stun||e.signal||e.bash||e.reload||e.warning||e.fire)return null;
    const {giving,age,elapsed,back,reply}=note;
    const curve=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
    if(!giving){
       const t=(elapsed<0?age:elapsed)-.145*(e.idx%2);
       const look=curve((t-.12)/.36)*(1-curve((t-.79)/.66));
       const check=curve((t-1.92)/.64)*(1-curve((t-2.92)/1.03));
       const job=()=>{};
       job.yaw=reply*look+e.side*.305*check;
       job.gaze=.09*look-.084*check;
       return onWatch(e,job)
    }
    // Show the strip on the cuff. Look down at it, nod once and
    // sweep the open hand towards the road beyond the gate.
    if(note.thread){
       if(note.near!=null){
          const t=note.near;
          const lift=curve(t/.49)*(1-curve((t-1.53)/.72));
          const bow=curve((t-.42)/.41)*(1-curve((t-.99)/.47));
          const pass=curve((t-1.17)/.48);
          const job=gun=>{
             gun.rotation.x+=.56*lift;
             gun.rotation.y-=.32*lift;
             gun.position.z-=.049*lift
          };
          job.point=lift;job.sweep=.132+.56*pass;job.overHeart=1-pass;
          job.gaze=.263*bow-.047*lift;job.yaw=.121*lift;
          job.hands=(side,v)=>{
             v.x+=(.152+.204*pass-v.x)*lift;
             v.y+=(1.251-.112*pass-.15*e.cover-v.y)*lift;
             v.z+=(.277+.093*pass-v.z)*lift
          };
          return job
       }
       if(age>=2.32){
          const rest=()=>{};
          rest.yaw=.17*sin(age*1.27)*curve((age-2.32)/.74);
          rest.gaze=.033*sin(age*2.09);
          return rest
       }
       const lift=curve(age/.29)*(1-curve((age-1.68)/.63));
       const wave=curve((age-.79)/.67),show=curve(age/.38)*(1-wave);
       const nod=curve((age-.82)/.27)*(1-curve((age-1.14)/.31));
       const job=gun=>{
          gun.rotation.x+=.44*lift;
          gun.rotation.y-=.274*lift;
          gun.position.z-=.036*lift
       };
       job.gaze=.262*show+.203*nod;job.yaw=(.156*show+.266*wave)*lift;
       job.point=lift;job.sweep=.75*wave;job.offer=true;
       job.contact=(side,wrist,palm)=>{
          if(side!==1||lift<.65)return;
          const grip=e.threadPalm??=wrist.clone();
          e.unit.worldContact(grip.copy(palm||wrist));
          e.shownAt=age
       };
       job.hands=(side,v)=>{
          if(side<0)return;
          v.x+=(.384+.218*wave-.162*show-v.x)*lift;
          v.y+=(1.523-.177*wave-.084*show-.14*e.cover-v.y)*lift;
          v.z+=(.318-.114*wave+.049*show-v.z)*lift
       };
       return job
    }
    const wave=curve((elapsed-.08)/.64);
    const high=curve(age/.28)*(1-curve((elapsed-1.04)/.48))*curve(note.insist);
    if(high<=0){
       if(elapsed<0)return null;
       const study=curve((elapsed-1.67)/.56)*(1-curve((elapsed-2.74)/1.18));
       const job=()=>{};
       job.gaze=study*.15-.041*sin(elapsed*1.58);
       job.yaw=-.31*study-.112*sin(elapsed*1.35);
       return job
    }
    const press=t=>curve((t-.48)/.28)*(1-curve((t-.87)/.53));
    const insist=(1-wave)*(press(age)+(note.waiting?.61*press(age-2.52):0));
    const job=gun=>{
       gun.rotation.x+=.38*high;
       gun.rotation.y-=.21*high;
       gun.position.z-=.041*high
    };
    const nod=note.answered?curve(elapsed/.23)*(1-curve((elapsed-.28)/.32)):0;
    job.gaze=(.078*insist+.093*wave+.274*nod)*high;
    job.yaw=(back?-.21:.29)*wave*high;job.point=high;job.sweep=.34*insist+.68*wave;
    job.hands=(side,q)=>{
       if(side<0)return;
       q.x+=(.426+(back?-.14:.178)*wave-.032*insist-q.x)*high;
       q.y+=(1.708-.248*insist-.303*wave-.19*e.cover-q.y)*high;
       q.z+=(.291+(back?.213:-.105)*wave+.117*insist-q.z)*high
    };
    return job
 }
 // Surrender clears a man from the objective immediately. He is
 // still upright while raising both hands or running off the road.
 function withdrawing(o){
    return !!(o.departure!=null&&o.withdrewWith>0&&o.die<1&&!o.retired&&
       o.approach!=='waiting'&&o.unit?.root?.visible)
 }
 function onFoot(o){
    return o.hp>0?o.approach!=='waiting'&&!o.retired&&!o.die:withdrawing(o)
 }
 function holdFor(e,other,now,difficulty){
    const wait=e.checkLane??={start:now};
    wait.who=other.number;
    wait.empty=!!(other.disarmed&&withdrawing(other));wait.care=!!other.giver;
    e.sighted=e.acrossSight=null;
    const lift=wait.empty?(difficulty===0?1.12:difficulty===1?.92:.47):.47;
    e.warning=e.trigger=max(lift,e.trigger)
 }
 // A crossing that has already started can outlast the order to
 // shoulder arms. Check the finite height and length of the actual
 // lane every frame. A coat behind the player or on another terrace
 // cannot stop a shot. The little extra room on release prevents a
 // shoulder on the edge of the lane making the stock bob up and down.
 function crossingMan(e,team,mark,height){
    const dx=mark.x-e.x,dz=mark.z-e.z,d=hypot(dx,dz);
    if(d<3.24)return null;
    let seen=null,near=d-.25;
    for(const o of team){
       if(o===e||!onFoot(o))continue;
       const x=o.x-e.x,z=o.z-e.z,run=(x*dx+z*dz)/d;
       if(run<=.36||run>=near)continue;
       const side=abs(x*dz-z*dx)/d;
       const width=(e.checkLane?.who===o.number||e.waitForLane?.who===o.number) ? .69:.563;
       if(side>=width)continue;
       const y=e.y+1.46+(height-e.y-1.46)*run/d-o.y;
       if(y<.08||y>2.025-(o.knee||0)*.46-(o.stoop||0)*.3)continue;
       near=run;seen=o
    }
    return seen
 }
 // A man may already be in the lane on the frame a firing order
 // goes out. Don't flash an unblocked warning for that single frame.
 function shoulderArms(e,team,mark,height,span,now){
    e.acrossSight=e.sighted=null;
    e.warning=e.trigger=span;
    const other=crossingMan(e,team,mark,height);
    e.checkLane=other?{start:now,who:other.number,care:!!other.giver,empty:!!(other.disarmed&&withdrawing(other))}:null;
 }
 // After a long hold he has lowered the gun. Give the order back
 // only after a clear beat, including when two men follow one another.
 function waitForLane(e,team,mark,height,now){
    const pause=e.waitForLane;
    if(!pause)return;
    if(!e.hp||!e.alarm||!e.clear||e.departure!=null||e.disarmed||e.bash||e.reload||
       e.stun||e.tarry||e.buddy||e.dist<3.24||e.giver||e.retired){
       e.waitForLane=null;return
    }
    const other=crossingMan(e,team,mark,height);
    if(other){pause.who=other.number;pause.open=null}
    else{
       pause.open??=now;
       if(now-pause.open>=.22){e.waitForLane=null;return}
    }
    e.trigger=max(1.35,e.trigger)
 }
 // Draw the most immediate warning. A loaded gun behind a
 // passing coat has lower priority than any gun with a free lane.
 function nextGun(team){
    let clear=null,waiting=null;
    for(const e of team){
       if(!e.hp||!e.warning||!e.clear||e.stun)continue;
       if(e.checkLane){
          if(!waiting||e.warning<waiting.warning)waiting=e
       }else if(!clear||e.warning<clear.warning)clear=e
    }
    return clear||waiting
 }
 function fileLift(e,now){
    if((e.checkLane&&e.warning||e.waitForLane)&&!e.fire)return .08;
    if(e.warning||e.fire)return 1;
    if(e.checkStep>now)return .09+.35*Math.max(0,1-(e.checkStep-now)/.68);
    if(e.gateSign?.giving)return .06+.5*(1-e.gateSign.insist);
    if(e.gateSign?.waiting)return .22;
    if(!e.firstSpan||e.fired!=null||!e.alarm)return .45;
    // Lower the stock to watch the signal, shoulder it as the order
    // approaches. Keep the last rise distinct from the cock of the lock.
    const u=min(1,max(0,(e.firstSpan-e.trigger)/max(.5,e.firstSpan-1.53)));
    const stock=.13+.52*(u*u*(3-2*u));
    return stock+.038*sin((now-e.raisedAt)*2.21+e.pattern)
 }
 function gesture(e,now){
    if(e.gateSign)return checkHand(e);
    if(e.guardDoor)return onWatch(e)
    if(e.duck&&e.hp&&!e.stun){
       const k=e.stoop||0,away=e.duck.side*k;
       const job=barrel=>{
         barrel.rotation.x+=.41*k;barrel.rotation.z-=.31*away;
         barrel.rotation.y+=.22*away
       };
       job.yaw=.57*away;job.gaze=.22*k;
       return job
    }
    if(e.elbow&&!e.elbow.over&&freeElbow(e)){
       const age=now-e.elbow.at;
       if(age<.74){
          const q=e.elbow,k=min(1,age/.13,(.74-age)/.35);
          const tuck=barrel=>{
            barrel.position.z-=.1*k;
            barrel.position.x-=.064*q.side*k;
            barrel.rotation.x+=.51*k;barrel.rotation.y-=.21*q.side*k
          };
          tuck.yaw=q.side*.68*k;tuck.gaze=.14*k;
          return tuck
       }
    }
    if(!e.signal||!e.hp||e.stun)return null;
    const u=now-e.signal.start;
    const ease=t=>{t=max(0,min(1,t));return t*t*(3-2*t)};
    const k=ease(u/.19)*(1-ease((u-.59)/.27)),sweep=ease((u-.2)/.37);
    const job=barrel=>{
      barrel.position.z-=.045*k;
      barrel.rotation.x+=.37*k;
      barrel.rotation.y-=.22*k
    };
    job.gaze=(-.05+.08*sweep)*k;job.yaw=.63*e.signal.side*k*(1-sweep);
    job.point=k;job.sweep=sweep;
    const note=e.signal;
    if(k>.72&&!note.sent&&e.unit?.worldContact)job.contact=(side,wrist,palm)=>{
       if(side<0||e.signal!==note)return;
       const joint=palm||wrist;
       const tip=note.palm??=joint.clone();
       e.unit.worldContact(tip.copy(joint));
       note.shown=now
    };
    job.hands=(side,wrist)=>{
      if(side<0)return;
      wrist.x+=(.46-.18*sweep-wrist.x)*k;
      wrist.y+=(1.79-.41*sweep-.2*e.cover-wrist.y)*k;
      wrist.z+=(.19+.33*sweep-wrist.z)*k
    };
    return job
 }
 function shared(e,team,x,z,pad){
   for(const other of team){
     if(other===e||!other.hp||other.approach==='waiting')continue;
     if(hypot(other.x-x,other.z-z)<pad)return true;
     const edge=other.street?.other;
     if(edge&&hypot(edge.x-x,edge.z-z)<pad)return true;
     const slot=other.street?.q;
     if(slot&&(hypot(slot.hide.x-x,slot.hide.z-z)<pad||hypot(slot.px-x,slot.pz-z)<pad))return true
   }
   return false
 }
 // Do not cut in front of an already shouldered gun. Test the finite
 // segment to the known lane, never a line extending behind its shooter.
 function across(e,team,x,z,mark){
   for(const o of team){
     if(o===e||!o.hp||!o.warning||o.reload||o.stun||o.approach==='waiting')continue;
     const m=o.sighted||mark,dx=m.x-o.x,dz=m.z-o.z;
     const den=dx*dx+dz*dz;if(den<.01)continue;
     const t=((x-o.x)*dx+(z-o.z)*dz)/den;
     if(t>0&&t<1&&hypot(x-o.x-dx*t,z-o.z-dz*t)<.62)return true
   }
   return false
 }
 // At the firing step the reload counter starts on discharge, but the
 // soldier cannot actually load until he has gone back behind the panel.
 // Show that first turn during recoil. At close range he gives up the post.
 function returningToPost(e){
   const f=e.street;
   return !!f&&(!!f.returning||!!(f.opened&&e.fire>0&&e.reload>0&&
     e.dist>=6.8&&e.dist<=64&&!(e.flank>0)&&!e.bash&&!e.stun))
 }
 // A rifleman may cross the last few inches between losing the dot
 // and disappearing behind the wood. Keep only a short observation.
 function lostAtPost(seen,now,p,yaw,pitch){
    const e=seen.man,t=now-seen.time;
    return t>=0&&t<=.31&&e.hp>0&&e.departure==null&&!e.disarmed&&
      !(e.masked>now)&&!e.retired&&e.approach!=='waiting'&&
      hypot(seen.x-p.x,seen.z-p.z)<.52&&hypot(e.x-seen.ex,e.z-seen.ez)<.93&&
      abs(angle(yaw-seen.yaw))<.062&&abs(pitch-seen.pitch)<.049
 }
 function shelterLook(e,time,lane){
    const t=time-e.fired;
    if(!(t>.024&&t<.56)||!returningToPost(e))return lane;
    const p=e.street.q?.hide;
    if(!p||hypot(p.x-e.x,p.z-e.z)<.18)return lane;
    const turn=angle(atan2(p.x-e.x,p.z-e.z)-e.dir);
    const k=min(1,(t-.024)/.086,(.56-t)/.24);
    return lane+(max(-.54,min(.54,turn))-lane)*k
 }
 function activity(e,time){
    if(e.bridgeEar&&e.hp&&!e.alarm&&!e.stun&&e.bridgeEar.phase!=='wait')
       return e.bridgeEar.phase==='back'?'回头看门':e.bridgeEar.phase==='walk'?'循声走向桥头':
          e.bridgeEar.phase==='watch'?'望向拴马处':'侧耳听马';
    if(e.giver)return e.raised>.35?'举手':'已缴械';
    if(e.departure!=null&&e.disarmed)return time-e.departure<1.09?'举手':
      e.sleeveRoad?.asked?'跑向梆声':'空手撤走';
    if(e.departure!=null&&e.muster&&time-e.muster.start<e.muster.leave)return e.muster.call?'招手收队':'回看同伴';
    if(e.departure!=null)return e.quiet?'警戒':'撤走';
    if(!e.hp&&e.selfCare)return e.selfCare.accepted==null?'伸手接布':e.selfCare.placed>.45?'自己按住了':'攥住了布';
    if(!e.hp)return e.wounded&&e.fellow?.buddy?.clasp>.65?'有人照看':e.wounded&&e.die>1&&e.die<3.82&&e.restSince==null?'招手':'倒地';
    if(e.tarry){
       const q=e.tarry;
       if(q.granted!=null&&!q.ended){
          if(!e.reload&&q.from+q.wait-time<1.43)return '准备抬枪';
          if(q.signalman&&time-q.granted<1.32||q.second&&time-q.readAt<1.32)return '示意快走'
       }
       return '放低枪口'
    }
    if(e.listenAcross&&time>=e.listenAcross.start&&time<e.listenAcross.until)
       return e.listenAcross.boots?'听脚步':'回望枪声';
    if(e.checkFire)return '等同伴放枪';
    if(e.checkLane&&e.warning)return e.checkLane.care?'避开包扎的人':e.checkLane.empty?'收枪让同伴撤走':'收枪让人';
    if(e.checkStep>time&&e.alarm&&e.clear&&!e.stun&&!e.bash&&!e.reload)return '收枪转身';
    if(e.echo&&!e.alarm&&!e.stun&&!e.duck&&(!e.street?.moving||e.street.opened))
       return ({hear:'侧耳',walk:'循声探路',search:'循声张望',warn:'鸣哨示警',watch:'看住来人',lost:'找人影'})[e.echo.state];
    if(e.palm)return e.palm.halt?'示意慢行':'让行';
    if(e.buddy?.accepted&&e.buddy.wave>.45)return '示意停火';
    if(e.buddy?.accepted&&e.buddy.phase==='hand')return '照看同伴';
    if(e.buddy)return ({look:'回头看',go:'赶去救人',turn:'俯身',kneel:'俯身',hand:'握住同伴',up:'起身'})[e.buddy.phase];
    if(e.approach==='waiting')return '待命';
    if(e.duck)return '低头避弹';
    if(e.exam&&e.hp&&!e.alarm&&!e.stun)return e.exam.phase==='near'?'走近查看':e.exam.phase==='look'?'俯身察看':'收枪转身';
    if(e.passing&&!e.stun&&(!e.alarm||e.passing.vault))return e.passing.stop?'让马先过':'避开马头';
    if(e.elbow&&!e.elbow.over&&time-e.elbow.at<.74&&freeElbow(e))return '收枪让肩';
    if(e.stun||e.pinUntil>time)return '躲避';
    if(e.retreat)return e.retreat.to?'找退路':'护住枪';
    if(e.doubt>0){
       if(GardenMercy.ready(e))return '犹豫';
       return e.helpLook?'回望同伴':'停下装填'
    }
    if(e.relief?.state)return ({look:'望向掩体',run:'奔向掩体',down:'掩后装填',out:'探出掩体'})[e.relief.state];
    if(e.bash)return '扑来';
    if(e.balanceAt>time)return '收势';
    if(e.signal)return '打手势';
    if(e.attention?.until>time)return '回望';
    if(e.trace)return ({guard:'封住缺口',listen:'停步',round:'绕侧',look:'探看',back:'回防'})[e.trace.stage];
    if(e.bound)return e.bound.kind==='rush'?'逼近':'换位';
    if(returningToPost(e))return '退回掩体';
    if(e.street?.collect>0)return '藏在障后';
    if(e.strideOut)return '绕柱';
    if(e.street?.shelter)return e.street.shelter.walking?'贴到木障后':'收枪起身';
    if(e.street?.study>0)return '瞥见侧面';
    if(e.doorStep)return e.doorStep.look!=null?'回看门缝':'让开门扇';
    if(e.inquiry?.kind==='rounds')return e.inquiry.phase==='return'?'回岗':'巡看空岗';
    if(e.inquiry?.kind==='cloth')
       return ({look:'望向白布',approach:'走近落枪',inspect:e.inquiry.close?'察看枪带':'找枪',return:'归队'})[e.inquiry.phase]||'回看';
    if(e.inquiry?.rear?.bearing!=null)return '回身守路';
    if(e.inquiry)return ({look:'侧耳',watch:'留守',inspect:e.inquiry.sill?'侧耳':e.inquiry.close?'察看':'张望',approach:'探路',report:e.inquiry.answerAt==null?'回看同伴':'摇头',return:'归队'})[e.inquiry.phase];
    if(e.street?.lookAcross)return '探看另一侧';
    if(e.street?.duty&&e.street.duty.last===time){
       if(e.street.duty.look>.22)return '望着缺口';
       if(e.street.duty.lock>.22)return '查看枪机'
    }
    if(e.street&&(e.street.moving&&!e.street.opened||
       e.street.opened&&time<e.setFeet&&!e.clear&&!e.reload&&!e.warning&&!e.holdFire))
       return e.street.other?'换边出掩体':'出掩体';
    if(e.reload)return '装填';
    if(e.waitForLane)return '收枪让人';
    if(e.holdFire)return '等同伴让开';
    if(e.warning>0)return '瞄准';
    if(e.gateSign?.near!=null)return '抚着布结';
    if(e.gateSign?.thread&&e.gateSign.giving)
       return e.gateSign.age<.89?'抬起布结':e.gateSign.age<2.32?'点头让行':'守着门口';
    if(e.gateSign?.elapsed>=0){
       if(!e.gateSign.giving)return '放低枪口';
       return e.gateSign.elapsed<1.44?(e.gateSign.back?'示意退后':'示意靠边'):'看着来人'
    }
    if(e.gateSign?.giving)return '示意停步';
    if(abs(e.guardDoor||0)>.17)return e.guardPost?'守着缺口':'看守小门';
    if(e.gateSign?.waiting)return '等手势';
    if(e.regard&&abs(e.callYaw)>.19&&e.alarm&&e.clear)return '回看同伴';
    if(e.firstSpan&&e.fired==null&&e.alarm&&e.clear&&e.trigger>2.1)return '戒备';
    if(e.alarm&&e.clear)return '举枪';
    if(e.notice>.1)return '起疑';
    if(e.lookout&&e.lookout.order===e.search&&e.lookout.until===e.searchTime&&e.onBeat&&time<e.searchTime+.64)return '张望';
    if(e.edgeCheck?.order===e.search&&e.edgeCheck?.end>time&&time-e.edgeCheck.last<.18)
       return e.edgeCheck.phase==='walk'?'走近探看':e.edgeCheck.phase==='turn'?'收步转身':'侧头察看';
    if(e.search&&e.searchTime>time)return e.heard==='signal'?'支援':'搜寻';
    if(e.outbound&&time-e.outbound.tick<.18)return '循路返回';
    if(e.atLoot&&e.lookBack?.rise>.15)return e.lookBack.doubt?'瞥见动静':'回头张望';
    if(e.atLoot)return '搜掠';
    if(e.role==='looting'&&e.returnToLoot&&time-e.returnToLoot.at<.18)
       return e.returnToLoot.waiting?'张望':'返回原处';
    if(e.street||!e.move)return '警戒';
    return '巡逻'
 }
 // A glance to the side is useful only if there is room to take
 // two diagonal steps, including the space occupied by the other files.
 // The return value is relative to the traveller's facing. No steering.
 function opening(p,yaw,who,team,nav,streets){
    const s=sin(yaw),c=cos(yaw),dx=who.x-p.x,dz=who.z-p.z;
    const shoulder=dx*c+dz*s;
    if(abs(shoulder)<1.15||hypot(dx,dz)>6.18)return 0;
    const side=shoulder<0?1:-1;
    const x=s*1.58+c*1.36*side,z=s*1.36*side-c*1.58;
    for(const e of team){
       if(!e.hp||!e.clear||e.approach==='waiting'||e.departure!=null||e.disarmed)continue;
       const X=e.x-p.x,Z=e.z-p.z,d=hypot(X,Z);
       if(d>7)continue;
       const along=min(1,max(0,(X*x+Z*z)/(x*x+z*z)));
       const closest=hypot(X-along*x,Z-along*z);
       if(closest<2.64||closest<min(3.61,d-.12))return 0;
       if(e===who&&hypot(X-x,Z-z)<d+.66)return 0
    }
    let h=p.y;
    for(let i=1;i<=7;i++){
       const X=p.x+x*i/7,Z=p.z+z*i/7;
       if(!streets.free(X,Z,.353)||!nav.clear(X,Z,h,.358))return 0;
       const floor=nav.floor(X,Z,h);
       if(!Number.isFinite(floor)||abs(floor-h)>.16)return 0;
       h=floor
    }
    return side
 }
 return {withdrawing,onFoot,holdFor,watchDoor,reportAcross,rushPast,listenAcross,reunion,opening,nextGun,crossingMan,shoulderArms,waitForLane,vantage,checkEdge,shoulderAt,brushPast,sleeve,feel,freeElbow,shared,across,watchEnd,lastLook,hail,fileLift,walk,face,stop,nearMiss,duck,commit,connects,recover,circuit,look,position,order,notice,point,attend,relay,gesture,shelterLook,lostAtPost,activity}
})();
