// The line loses its officer or a man beside the gate. A witness looks down,
// calls out and lifts his free hand. Other ranks only answer a signal in
// reach. This moment exists in the encounter, never in the chapter save.
const GardenRanks=(()=>{
 const {atan2,cos,sin,hypot,min,max,abs}=Math;
 const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const toward=(a,b)=>atan2(b.x-a.x,b.z-a.z);
 const norm=a=>atan2(sin(a),cos(a));
 const curve=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
 function free(e){
   return e.hp&&e.approach!=='waiting'&&e.departure==null&&!e.stun&&!e.duck&&!e.signal&&
     !e.buddy&&!e.tarry&&!e.checkFire&&!e.bash&&!e.trace&&!e.inquiry&&!e.street?.moving&&
     !e.relief&&!e.retreat&&!e.disarmed&&!e.doubt&&!e.palm
 }
 function see(e,leader,visible){
    const d=distance(e,leader);
    if(d>26||d<.04||d>7.2&&cos(toward(e,leader)-e.dir)<-.15)return false;
    return visible(e,leader)
 }
 function notice(e,mark,now,delay,saw){
    const start=now+delay;
    e.ranks={x:mark.x,z:mark.z,start,until:start+1.31,saw,called:false,heard:false};
    e.bound=null;e.bash=0;
    return e.ranks
 }
 function broken(team,leader,now,visible,command=true){
    // The player earned a gap, even if a gun on the far bank wasn't
    // looking. A lowered weapon doesn't give its owner new information.
    let cost=Infinity,first=null;
    for(const e of team){
       if(!e.hp)continue;
       if(command)e.trigger=max(e.trigger,3.1);
       if(!free(e))continue;
       const gap=distance(e,leader),err=abs(norm(toward(e,leader)-e.dir));
       const saw=see(e,leader,visible);
       // A thud in the next bay is enough to look up. The sound
       // cannot tell him who went down, nor where the player went.
       if(!saw&&(!command||gap>9.4))continue;
       const q=notice(e,leader,now,(saw?.045:.137)+.012*gap+.061*err,saw);
       q.command=command;
       if(!saw){q.noise=true;q.until=q.start+.913;continue}
       const w=gap+2.67*err+(e.reload?5.1:0);
       if(w<cost){first=e;cost=w}
    }
    if(!first)return;
    const q=first.ranks;
    // No one else in earshot. He first calls to the man on the
    // ground and stoops to take a look. No wave to an empty road.
    q.lead=true;q.hand=!first.reload;q.fallen=leader.number;
    q.solo=!team.some(o=>o!==first&&free(o)&&
        (distance(o,first)<9.6||distance(o,first)<21&&visible(o,first)));
    q.until=q.start+(q.solo?1.46:1.85)
 }
 // Only a hit in this man's own board can interrupt the call.
 // Others keep whatever sight or sound actually reached them.
 function splinter(e,now){
    const q=e?.ranks,f=e?.street;
    if(!q||!f?.returning||!f.chip||!free(e)||q.start>now||q.until<=now+.09||q.dipped!=null)return;
    q.dipped=now;
    // His head drops as he brakes. Roll that pause and the fraction
    // of a turn he has already made into the sheltered part of the wait.
    const saved=min(.24,q.until-now-.07);
    f.collect=max(0,q.until-now-.31)+(f.brake||0)+saved;
    f.brake=0;
    q.until=min(q.until,now+.31)
 }
 function signal(team,now,visible,call){
    let speaker=null,point=Infinity;
    for(const e of team){
       const q=e.ranks;if(!q)continue;
       // A second hit, smoke on a developing line, or another order
       // may interrupt the signal. No dead men giving instructions.
       if(now>=q.until||!free(e)){e.ranks=null;continue}
       if(q.dipped==null&&q.lead&&!q.called&&now-q.start>=.42){
          if(abs(norm(toward(e,q)-e.dir))>.98&&now-q.start<.79)continue;
          speaker=e;q.called=now
       }
    }
    if(!speaker)return;
    let back=null,heard=0;
    for(const e of team){
       if(e===speaker||!free(e)||e.ranks?.dipped!=null)continue;
       const d=distance(e,speaker);
       const sees=d<21&&cos(toward(e,speaker)-e.dir)>.08&&visible(e,speaker);
       if(!sees&&d>9.6)continue;
       const q=e.ranks||notice(e,speaker,now,.13+d*.012,false);
       heard++;q.noise=false;q.heard=now+.106+d*.016;
       q.mate=speaker.number;
       q.until=max(q.until,q.heard+.962);
       q.voice=!sees;
       q.to={x:speaker.x,z:speaker.z};
       if(sees&&d<point){point=d;back=e}
    }
    if(back){
       speaker.ranks.to={x:back.x,z:back.z};
       speaker.ranks.mate=back.number
    }
    if(!heard)speaker.ranks.solo=true;
    call(speaker,!!back)
 }
 function turn(e,dt,now,patrol){
    const q=e.ranks;if(!q||!free(e))return false;
    patrol.stop(e);
    if(now<q.start)return true;
    if(q.dipped!=null){
       // Head and hand recoil. The turn happens on planted feet.
       // Don't use the shooter's position or start tracking him here.
       e.stoop=max(e.stoop||0,.74*curve((q.until-now)/.22));
       const shade=e.street?.q.hide;
       if(shade&&now-q.dipped>.07){
          const a=toward(e,shade);
          patrol.face(e,a,dt,3.56);q.glance=norm(a-e.dir)
       }
       return true
    }
    const redirect=q.lead?q.called&&now-q.called>.04:q.heard&&now>=q.heard;
    const mark=redirect&&q.to||q,angle=toward(e,mark);
    const rest=q.until-now;
    const k=curve((now-q.start)/.37)*curve(rest/.31);
    if(q.solo||q.noise)e.stoop=max(e.stoop||0,(q.noise?.35:.56)*k);
    if(rest>.23)patrol.face(e,angle,dt,redirect?3.24:3.72);
    q.glance=norm(angle-e.dir);
    q.attend=!!redirect;
    // Acknowledge with the head once he has turned to face his
    // mate. Hold the feet, keep the muzzle down until he's finished.
    if(!q.lead&&redirect&&q.to&&!q.nod&&abs(q.glance)<.58&&rest>.366)q.nod=now;
    return true
 }
 function gesture(e,now){
    const q=e.ranks;
    if(!q||!free(e)||now<q.start)return;
    const t=now-q.start,remain=q.until-now;
    const amount=curve(t/.18)*curve(remain/.34);
    const lower=amount*(1-curve((t-.37)/.34));
    const sweep=curve((t-.84)/.51);
    const point=q.lead&&q.hand&&!q.solo&&!e.reload?amount*curve((t-.19)/.33):0;
    const job=barrel=>{
       barrel.rotation.x+=.27*lower+.21*point;
       barrel.rotation.z-=.19*point;
       barrel.position.z-=.048*point
    };
    job.gaze=.34*lower+(q.attend?-.07*amount:.108*amount);
    if(q.dipped!=null)job.gaze+=.23*curve((now-q.dipped)/.09)*curve(remain/.23);
    if(q.nod){
       const ack=now-q.nod;
       job.nod=curve(ack/.158)*curve((.463-ack)/.268)*amount;
       job.gaze=min(.433,job.gaze+.277*job.nod)
    }
    job.yaw=max(-.61,min(.61,(q.glance||0)*.61))*amount;
    if(point){
       job.point=point;job.offer=true;job.sweep=sweep;
       job.hands=(side,wrist)=>{
          if(side<0)return;
          wrist.x+=(.43-.21*sweep-wrist.x)*point;
          wrist.y+=(1.765-.32*sweep-.2*(e.cover||0)-wrist.y)*point;
          wrist.z+=(.207+.27*sweep-wrist.z)*point
       }
    }
    return job
 }
 function label(e,now){
    const q=e.ranks;
    if(!q||now<q.start||now>=q.until||!free(e))return '';
    if(q.dipped!=null)return '低头收手';
    if(q.noise)return '循声回头';
    if(q.lead&&now-q.start>.23)return q.solo?'俯身呼唤':q.hand?'招手示警':'出声示警';
    if(q.nod&&now-q.nod<.46)return '点头应声';
    return q.attend||!q.saw?'回看同伴':q.command?'看向领队':'看向倒下的人'
 }
 return {broken,signal,turn,gesture,label,splinter}
})();
