// The reins can be turned independently of the camera. A patrol sees
// the line traced by the last stride, not the next marker or a held key.
function makeGardenHorsePass(footRoom){
 const {sin,cos,atan2,hypot,abs,min,max}=Math;
 const wrap=a=>atan2(sin(a),cos(a));
 let at=-1,a=0,b=0,speed=0,flight=false;
 function track(p,x,z,now,dt,aloft=false){
    const dx=p.x-x,dz=p.z-z,l=hypot(dx,dz);
    if(l<dt*1.37||l>dt*14.5||!dt)return;
    a=dx/l;b=dz/l;speed=l/dt;at=now;flight=aloft
 }
 // A man who can see the crossing takes a pace out of it. A man facing
 // away hears the same approaching hooves, but only very close by. If
 // he can clear the track simply by stopping, let him keep his ground.
 function pick(e,p,others,nav,streets,now){
    const dx=e.x-p.x,dz=e.z-p.z;
    const ahead=dx*a+dz*b,side=dx*b-dz*a;
    if(ahead<.47||ahead>min(13.6,1.13+1.23*speed)-.18*(e.idx%3||0)||abs(side)>1.82)return null;
    const angle=atan2(-dx,-dz);
    if(abs(wrap(angle-e.dir))>1.67&&e.dist>min(12.25,.8+speed*1.12)-.14*(e.idx%3||0))return null;
    const coming=now-e.lastStride<.13?e.pace||0:0;
    const after=side+coming*(sin(e.dir)*b-cos(e.dir)*a)*min(.7,ahead/speed);
    if(abs(side)>.95&&abs(after)>.93&&side*after>0)return null;
    const q={start:now,sin:a,cos:b,x:e.x,z:e.z,look:angle,head:0,side:side<0?-1:1,stop:true,
             until:now+min(2.55,ahead/speed+.77)};
    if(abs(side)>1.22)return q;
    let best=Infinity;
    for(const sign of [q.side,-q.side]){
       // Never run across the animal for a more convenient corner.
       if(side*sign<-.26)continue;
       for(const gap of [1.67,1.31,1.07]){
          const away=gap*sign-side;
          if(abs(away)<.21)continue;
          for(const f of [.66,0,1.17,-.34]){
             const x=away*b+f*a,z=f*b-away*a,length=hypot(x,z);
             const turn=abs(wrap(atan2(x,z)-e.dir));
             const cost=.35*length+.49*turn-.63*gap-.2*f;
             if(cost>=best||length>2.33)continue;
             let fits=true,y=e.y;
             const n=Math.ceil(length/.107);
             for(let i=1;i<=n;i++){
                const u=e.x+x*i/n,v=e.z+z*i/n;
                if(footRoom&&!footRoom(e,u,v,.035)||
                   !nav.clear(u,v,y,.34)||!streets.free(u,v,.332)||GardenPatrol.shared(e,others,u,v,.91)){
                   fits=false;break
                }
                y=nav.floor(u,v,y)
             }
             if(!fits||others.some(o=>o!==e&&o.hp&&o.passing&&hypot(e.x+x-o.passing.x,e.z+z-o.passing.z)<1.08))continue;
             best=cost;q.x=e.x+x;q.z=e.z+z;q.side=sign;q.stop=false
          }
       }
    }
    return q
 }
 function free(e,crossing=false){
    const q=e.inquiry;
    return e.hp>0&&e.role==='patrol'&&(!e.alarm||crossing)&&!e.warning&&!e.signal&&!e.buddy&&!e.reload&&
       !e.street&&!e.bound&&!e.bash&&!e.stun&&!e.fire&&!e.trace&&!e.duck&&!e.doorStep&&
       !e.ranks&&!e.tarry&&!e.echo&&!e.gateSign&&!e.pathIn?.length&&!e.inspectBody&&!e.disarmed&&
       (!q||!q.door&&!q.coverPair&&!q.echoCheck&&!q.carrying&&!q.lamp&&!q.tap)
 }
 function finish(e,now){
    e.passing=e.probe=e.bypass=null;e.blocked=e.waited=0;
    e.yieldedToHorse=now;
    if(e.inquiry&&e.inquiry.guide)e.inquiry.guide.reset()
 }
 function tick(e,p,others,now,dt,walk,nav,streets,mounted){
    let q=e.passing;
    // When a horse takes off, the sentry immediately behind the
    // hurdle has one stride to get clear. Aiming, loading, helping
    // someone or already swinging the stock all commit him elsewhere.
    const nearJump=at===now&&flight&&speed>=3.6&&e.dist<=min(11,speed*1.1)&&e.clear;
    // The rider may come into view over the boards a frame after
    // the hoofbeats started a step. Recognising him must not erase
    // that step or put its unfinished part on cooldown.
    if(q&&nearJump&&!q.stop&&q.sin*a+q.cos*b>.84)q.vault=true;
    const crossing=q?q.vault:nearJump;
    if(!mounted||!free(e,crossing)||abs(e.y-p.y)>1.41){
       if(q)finish(e,now);
       return false
    }
    if(!q){
       if(at!==now||!e.clear||e.dist>13.9||now-e.yieldedToHorse<1.45)return false;
       q=pick(e,p,others,nav,streets,now);
       if(!q)return false;
       q.vault=!!nearJump;
       if(q.vault&&e.alarm&&q.stop)return false;
       e.passing=q;e.blocked=e.waited=0;e.bypass=e.probe=null
    }
    const age=now-q.start;
    const past=(p.x-e.x)*q.sin+(p.z-e.z)*q.cos;
    const angle=wrap(q.look-e.dir);
    q.head+=max(-dt*4.38,min(dt*4.38,max(-.71,min(.71,angle))-q.head));
    // If the rider stopped, turned away or vanished behind a pillar,
    // finish the gesture without chasing him into a new lane.
    if(age>.18&&(!e.clear||at===now&&a*q.sin+b*q.cos<.54||at!==now&&p.speed<.31)){
       q.stop=true;q.until=min(q.until,now+.24)
    }
    if(age>.53&&past>.94)q.until=min(q.until,now+.24);
    if(now>=q.until){
       finish(e,now);return false
    }
    if(age<.09){GardenPatrol.stop(e);return true}
    if(!q.stop){
       q.stop=walk(e,q.x,q.z,3.45,dt,.104)||e.blocked>.27||e.waited>.31;
       return true
    }
    GardenPatrol.stop(e);
    // Glance at the part of the path just vacated. Neither the hidden
    // rider nor his new heading is needed to finish the gesture.
    if(q.glance==null){
       const across=atan2(-q.cos*q.side,q.sin*q.side);
       const turn=wrap(across-e.dir);
       // He only needs to look over his shoulder, not reverse the
       // entire step a second time on reaching the open verge.
       q.glance=e.dir+max(-.74,min(.74,turn));
       q.look=across
    }
    GardenPatrol.face(e,q.glance,dt,3.69);
    return true
 }
 function gesture(e,now){
    const q=e.passing;
    if(!q||!free(e,q.vault))return null;
    const t=now-q.start;
    const k=max(0,min(1,t/.17,(q.until-now)/.26));
    const fold=gun=>{
       gun.position.z-=.096*k;gun.rotation.x+=.78*k;gun.rotation.z+=.13*q.side*k;
       gun.rotation.y-=.19*q.side*k
    };
    fold.gaze=-.23*k;
    fold.yaw=q.head*k;
    return fold
 }
 return {track,tick,gesture}
}
