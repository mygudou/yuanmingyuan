// One distant shot across the garden. Each man has his own field of view.
// The file shares only the sound of the long whistle, never a target.
const GardenLookout=(()=>{
 const {cos,sin,abs,atan2,min,max,hypot}=Math;
 const limit=x=>max(0,min(1,x));
 const soft=x=>(x=limit(x),x*x*(3-2*x));
 // The bullet has already stopped at any intervening wall. A shot past
 // a shoulder or one into the post is not mistaken for a warning shot.
 function closeCall(e,a,b){
   const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z;
   const i=e.x-a.x,j=e.y+1.23-a.y,k=e.z-a.z;
   const u=limit((i*x+j*y+k*z)/max(.0001,x*x+y*y+z*z));
   return hypot(i-u*x,j-u*y,k-u*z)<3.92
 }
 function busy(e){
   return !e.hp||e.alarm||e.approach==='waiting'||e.stun||e.warning||e.fire||
     e.reload||e.bash||e.disarmed||e.departure!=null||e.duck||e.tarry||e.buddy||
     e.trace||e.retreat||e.relief||e.signal||e.inquiry||e.pathIn?.length
 }
 function report(team,p,a,b,now,difficulty,sees){
    const risk=team.filter(o=>o.traumaAt===now||o.hp&&o.approach!=='waiting'&&closeCall(o,a,b));
    const calls=[];
    for(const e of team){
       const old=e.echo;e.echo=null;
       if(difficulty===2||busy(e)||e.heard!=='gun'||e.searchTime<=now||
          risk.some(o=>hypot(e.x-o.x,e.z-o.z)<17.5))continue;
       const dx=p.x-e.x,dz=p.z-e.z;
       const distance=hypot(dx,dz);
       if(distance<(difficulty===0?26:31.4)||distance>105)continue;
       const theta=atan2(dx,dz);
       const flash=cos(theta-e.dir)>.61&&distance<58&&sees(e);
       // Once a sentry has identified a shooter, an observed second shot
       // removes any doubt. A second sound from behind a screen does not.
       if(old&&old.until>now&&flash&&old.last>now-4.3)continue;
       // The first bearing is only an estimate. It is fixed to the old
       // sound, not the moving player. A visible flash is more accurate.
       const side=(e.idx%2===0?1:-1);
       const error=flash?0:side*(.054+.073*abs(sin(e.number*1.73+distance*.16)));
       const reach=distance*(flash?1:.89+.064*sin(e.number+.514*distance));
       const mark=[e.x+reach*sin(theta+error),e.z+reach*cos(theta+error)];
       e.search=mark;e.searchTime=now+7.58;
       e.echo={mark,calls,side,began:now,until:now+8.6,from:now+(flash?.085:.217+.064*e.idx)+distance/342,
         scan:0,last:-100,flash,state:'hear',callAt:null,look:theta+error};
       e.crossing=null;e.notice=0
    }
 }
 // Return true while the listener is looking. False hands control back
 // to his normal patrol or firing decision, with no new target assigned.
 function watch(e,p,now,dt,facing,hands,aimed,visible,call){
   const q=e.echo;
   if(!q)return false;
   if(busy(e)||e.heard!=='gun'||e.search!==q.mark){
      e.echo=null;return false
   }
   const t=now-q.from;
   if(now>=q.until){
      e.echo=null;e.searchTime=min(now,e.searchTime);e.alertUntil=min(now,e.alertUntil);
      e.search=null;e.notice=0;return false
   }
   const clear=t>=0&&e.clear&&e.dist<57&&abs(facing)<(q.last>now-.6?.89:.61)&&visible(e);
   // No weapon tracking through fresh smoke, even when the last check
   // of the normal patrol (cached briefly for distant men) was clear.
   if(e.dist<3.25&&e.clear&&visible(e)||clear&&(e.dist<26||aimed)){
      e.echo=null;return false
   }
   if(clear){
      q.scan=min(.91,q.scan+min(.09,dt));
      if(q.scan>(q.flash?.29:.47)){
         q.mark[0]=p.x;q.mark[1]=p.z;q.last=now;
         if(!q.calls.some(o=>hypot(e.x-o.x,e.z-o.z)<26)){
            q.callAt=now;q.calls.push({x:e.x,z:e.z})
         }
      }
   }else q.scan=max(0,q.scan-2.18*dt);
   const since=q.callAt==null?99:now-q.callAt;
   if(since>=.23&&!q.sounded&&q.callAt!=null){
      q.sounded=true;call(e)
   }
   const identified=now-q.last<.34;
   q.state=t<0?'hear':since<1.28?'warn':identified?'watch':now-q.last<2.6?'lost':'search';
   // A person riding on or putting down his weapon can leave. Keep a
   // last sighting for a short time, including through a veil of smoke.
   if(identified&&hands)q.until=min(q.until,now+3.52);
   q.look=atan2(q.mark[0]-e.x,q.mark[1]-e.z);
   if(!identified&&t>.63)q.look+=q.side*.165*sin((t-.63)*2.1);
   return true
 }
 // While the others hold the barricade, one free patrolman can check
 // the old bearing. Pick a short, walkable stretch before he starts.
 function point(e,mark,nav,streets,others){
   const x=mark[0]-e.x,z=mark[1]-e.z;
   const distance=hypot(x,z);
   if(distance<9)return;
   const steps=15;
   let end;
   for(let i=1;i<=steps;i++){
     const unit=i*.29/distance;
     const X=e.x+x*unit,Z=e.z+z*unit;
     if(!streets.free(X,Z,.36)||!nav.clear(X,Z,e.y,.36)||
        abs(nav.floor(X,Z,e.y)-e.y)>.41||hypot(X-e.home[0],Z-e.home[1])>9.2||
        others.some(o=>o!==e&&o.hp&&hypot(X-o.x,Z-o.z)<1.1))break;
     if(i>=6)end=[X,Z]
   }
   return end
 }
 function approach(e,others,nav,streets,now,dt,walk){
   const q=e.echo;
   if(q.depart!=null&&now>=q.depart){
      q.walking=q.scan<=.04&&q.state==='search'&&!q.calls.some(o=>hypot(e.x-o.x,e.z-o.z)<26);
      q.depart=null
   }
   if(q.walking&&q.scan>.04){
     q.walking=false;q.arrived=true
   }
   if(q.walking){
      if(walk(e,...q.end,1.48,dt)||e.blocked>.32){
         q.walking=false;q.arrived=true;e.blocked=0;
      }else{
         q.state='walk';return true
      }
   }
   // Listen first. Stay on post if a man in this file has sounded.
   // The first sighting after he reaches an opening may still warrant a call.
   if(q.arrived||q.scan>.04||now-q.from<1.53||now-q.from>3.8||
      q.last>now-2||e.street||e.order!=='flank'&&e.order!=='scout'||
      q.calls.some(o=>hypot(e.x-o.x,e.z-o.z)<26))return false;
   q.arrived=true;
   if(others.some(o=>o!==e&&o.echo?.end&&hypot(e.x-o.x,e.z-o.z)<23))return false;
   const end=point(e,q.mark,nav,streets,others);
   if(!end)return false;
   q.end=end;q.depart=now+.485;e.blocked=0;e.scan=now;e.stance=null;
   return false
 }
 function gesture(e,now){
   const q=e.echo;
   if(!q||busy(e)||q.walking||e.street?.moving&&!e.street.opened||e.gait>.24)return null;
   const age=now-q.from;
   const scan=soft(age/.25)*(1-soft((now-q.until+.46)/.46))*
              (q.depart==null?(q.end?0:1):soft((q.depart-now)/.47));
   const u=q.callAt==null?-1:now-q.callAt;
   const warn=soft(u/.22)*(1-soft((u-.73)/.37));
   const release=q.depart==null?(q.end?0:1):soft((q.depart-now)/.465);
   const inspect=soft((age-.24)/.44)*(1-soft((age-2.67)/.5))*release;
   const shade=inspect*(1-warn);
   const arm=min(1,warn+shade);
   const job=gun=>{
      gun.rotation.x+=.26*scan;gun.rotation.y-=.184*arm;
      gun.position.z-=.037*arm
   };
   job.yaw=q.state==='search'?.18*scan*sin(age*2.1+.6):0;
   job.gaze=.036*scan-.094*warn;
   job.shade=arm;job.call=warn/(arm||1);
   return job
 }
 return {report,watch,gesture,closeCall,approach}
})();
