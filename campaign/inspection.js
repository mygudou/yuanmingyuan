// A man going down on the flagstones is not a signal to a whole
// company. One witness has a place to check. No one learns which way
// Shunzi went afterwards. A half-finished search still has a purpose.
const GardenInspection=(()=>{
 const {hypot,atan2,sin,cos,abs,min,max}=Math;
 const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
 function free(e){
    const q=e.inquiry;
    if(q&&(!['china','horse'].includes(q.kind)||q.door||q.carrying||
       q.coverPair||q.lamp||q.tap||q.echoCheck||q.phase==='report'))return false;
    return GardenPatrol.freeElbow(e)&&!e.retired&&e.departure==null&&!e.object&&
       e.role==='patrol'&&e.approach!=='waiting'&&!e.passing
 }
 // If he was looking the other way, the brush on his sleeve can
 // still turn his head. It cannot tell the men further back.
 function begin(foes,p,now){
    let witness=null,score=Infinity;
    for(const e of foes){
       if(!e.clear||!free(e)||e.exam||e.nextExam>now||abs(e.y-p.y)>1.13)continue;
       const dx=p.x-e.x,dz=p.z-e.z,d=hypot(dx,dz);
       if(d>9.1)continue;
       const fore=dx*sin(e.dir)+dz*cos(e.dir);
       const contact=now-e.elbow?.at<1.23&&d<1.52;
       if(!contact&&(fore<.37*d||d>2.46&&(e.drawnTo>now||e.inquiry)))continue;
       const cost=d+.49*(d-fore)-(contact?3:0);
       if(cost<score){witness=e;score=cost}
    }
    if(!witness)return;
    const e=witness;
    if(e.elbow)e.elbow.over=true;
    e.exam={at:now,x:p.x,z:p.z,search:e.search,order:e.inquiry,phase:'near',k:0,
       before:e.dir,hand:e.side||1,home:e.cover||0};
    e.nextExam=now+10.45;
    e.bypass=e.probe=null;e.waited=e.blocked=e.notice=0;
    return e
 }
 function finish(e,now){
    const q=e.exam;
    if(!q)return;
    e.exam=null;e.bypass=e.probe=null;e.blocked=0;
    if(!e.alarm)e.cover=q.home;
    const order=q.order;
    // The rest of the patrol did not stop to inspect him.
    // Take up this man's own route where he broke off.
    if(order&&order===e.inquiry&&q.search===e.search&&!e.alarm){
       const delay=now-q.at;
       // start is also the identity used to pair scouts. Keep it
       // intact even while the hands and legs are occupied.
       order.paused=(order.paused||0)+delay;order.time+=delay;
       if(order.guide)order.guide.reset();
       order.wait=order.delay=0;
       if(e.searchTime>q.at)e.searchTime+=delay
    }
 }
 function check(e,now,dt,walk){
    const q=e.exam;
    if(!q)return false;
    if(!free(e)||e.search!==q.search||e.inquiry!==q.order||now-q.at>8.48){
       finish(e,now);return false
    }
    const dx=q.x-e.x,dz=q.z-e.z,d=hypot(dx,dz);
    const toward=atan2(dx,dz);
    if(q.phase==='near'){
       if(d>1.63&&now-q.at<4.76&&e.blocked<.31&&e.waited<.43){
          walk(e,q.x,q.z,1.86,dt,1.45);
          return true
       }
       GardenPatrol.stop(e);
       if(d>2.46||!e.clear){finish(e,now);return false}
       if(GardenPatrol.face(e,toward,dt,4.64)>.15)return true;
       q.phase='look';q.arrived=now
    }
    const age=now-q.arrived;
    GardenPatrol.stop(e);
    if(age<2.39){
       q.k=ease(age/.59)*(1-ease((age-1.56)/.83));
       e.cover=q.home+(.55-q.home)*q.k;
       GardenPatrol.face(e,toward,dt,3.6);
       return true
    }
    if(age>=2.86){finish(e,now);return false}
    q.phase='off';
    const a=q.order?atan2(q.order.x-e.x,q.order.z-e.z):q.before;
    GardenPatrol.face(e,a,dt,3.82);return true
 }
 function gesture(e,now){
    const q=e.exam;
    if(!q||q.phase!=='look'||!free(e))return null;
    const t=now-q.arrived,k=q.k,side=q.hand;
    const h=ease((t-.45)/.32)*(1-ease((t-1)/.43));
    const hold=gun=>{
       gun.position.x+=.087*k*side;
       gun.position.z-=.108*k;
       gun.rotation.y+=.36*k*side;
       gun.rotation.x+=.21*k
    };
    hold.gaze=k*(.34+.104*h);
    hold.yaw=k*side*(.19-.32*h);
    return hold
 }
 // As the knees come up the shoulders travel from their resting place
 // to the original crouch. Leave room for that short movement too.
 function footprint(p,plan,yaw){
    function roll(man){
       const s=sin(man.yaw)*.748,c=cos(man.yaw)*.748;
       const a={x:man.x-s,z:man.z-c},b={x:man.x+s,z:man.z+c};
       const v={x:p.x,z:p.z};
       function side(a,b){
          const dx=b.x-a.x,dz=b.z-a.z,k=1/max(1e-6,dx*dx+dz*dz);
          return (x,z)=>{
             const X=x-a.x,Z=z-a.z,t=min(1,max(0,(X*dx+Z*dz)*k));
             return hypot(X-t*dx,Z-t*dz)
          }
       }
       const end=side(a,b),head=side(a,v),heels=side(v,b);
       return (x,z)=>min(end(x,z),head(x,z),heels(x,z))
    }
    plan.beside=roll(plan.first);
    plan.along=yaw;
    if(plan.other){
       const other=plan.other,s=sin(other.yaw),c=cos(other.yaw);
       plan.second=(x,z)=>{
          const a=x-other.x,b=z-other.z;
          return hypot(a*c-b*s,max(0,abs(a*s+b*c)-.75))
       }
    }
 }
 function ground(e,lying,x,z,pad){
    function fits(gap){
       if(!gap)return true;
       const d=gap(x,z);
       return d>=.57+pad||d>=gap(e.x,e.z)
    }
    return fits(lying.beside)&&fits(lying.second)
 }
 // A narrow strip between the prone men and a gallery wall may
 // wind around two different shoulders. A single diagonal from
 // the first man to the far side clips the second. Trace a short
 // lane along the edge and a way back to the same sound.
 function skirt(e,lying,x,z,d,heading,free,nav){
    if(!lying||d<1.38||lying.beside(e.x,e.z)>2.42)return null;
    const a=lying.along;
    const sign=cos(a-heading)<0?-1:1;
    const s=sign*sin(a),c=sign*cos(a);
    if((x-e.x)*s+(z-e.z)*c<1.23)return null;
    function line(start,end){
       const dx=end.x-start.x,dz=end.z-start.z,n=Math.ceil(hypot(dx,dz)/.107);
       let y=start.y;
       for(let i=1;i<=n;i++){
          const X=start.x+dx*i/n,Z=start.z+dz*i/n;
          if(!free(X,Z,.04,y))return false;
          y=nav.floor(X,Z,y)
       }
       end.y=y;return true
    }
    const point=(f,k)=>({x:e.x+f*s+k*c,z:e.z+f*c-k*s});
    const end={x:e.x+min(d,4.51)*sin(heading),z:e.z+min(d,4.51)*cos(heading)};
    const length=(end.x-e.x)*s+(end.z-e.z)*c;
    for(let k=1;k<=19;k++)for(const hand of [1,-1]){
       const off=k*hand*.084;
       // The first step can be away from the destination when a
       // sleeve is already brushing the man's boot.
       for(const start of [.52,.13,-.16,-.45]){
          const u=point(start,off);
          if(!line(e,u))continue;
          for(const to of [1.13,1.66,2.23,2.76,3.24]){
             if(to>=length-.17)break;
             const v=point(to,off);
             if(!line(u,v))break;
             if(line(v,end))return {x,z,heading,side:hand,corners:[u,v,end]}
          }
       }
    }
    return null
 }
 // Only announce a turn heard from the paving when a man has
 // actually turned, walked away, or reached the source. His neighbours
 // may still be watching, and an approaching file takes precedence.
 function atFeet(foes,p,now,last,available,age){
    if(age<1.18)return '';
    let listener=null,close=false,over=false;
    for(const e of foes){
       if(!(e.hp>0)||e.approach==='waiting'||e.retired)continue;
       const d=hypot(e.x-p.x,e.z-p.z);
       if(e.exam&&e.exam.phase==='look'&&d<2.56)over=true;
       const q=e.inquiry;
       if(last!=null&&q?.start===last&&q.kind==='horse'&&q.lead&&d<14)listener=e;
       else if(e.clear&&d<2.14)close=true
    }
    if(over)return '近';
    if(last!=null&&now-last<11.69){
       if(close)return '等';
       if(listener){
          const e=listener,q=e.inquiry,at=now-last;
          const dx=e.x-p.x,dz=e.z-p.z,d=hypot(dx,dz);
          const road=dx*sin(e.dir)+dz*cos(e.dir);
          const away=road>1.31&&d>2.22;
          const toward=cos(e.dir-atan2(q.x-e.x,q.z-e.z))>.8;
          // A turned boot counts even when the wall hides its owner.
          // A pause can be heard. His direction behind it cannot.
          const heard=e.bootAt>=last;
          const engaged=e.drawnTo==null?at<5.39:e.drawnTo-now>1.44;
          if(at>1.13&&engaged&&(e.clear||heard)){
             if(q.phase==='approach'&&away&&e.pace>.31&&(e.clear||now-e.bootAt<.68))return '走';
             if(q.phase==='inspect'&&(toward||q.border&&q.trail&&e.clear)&&now-q.time>.24){
                if(away&&d>3.2)return '走';
                if(e.clear)return '偏';
                if(heard&&now-e.bootAt>.27)return '停'
             }
          }
          if(q.phase==='return'&&(e.clear||now-e.bootAt<.62))return '回';
          if(d<2.14&&at>1.21)return '等';
          if(at<3.45||engaged)return '听'
       }
    }
    if(available&&age>1.67)return '唤';
    return close?'等':''
 }
 // Rising from the stones is only the first half of slipping past.
 // Use the same line of sight as recognition. Never point out the
 // movements of a guard behind a wall.
 function onRising(foes,p,now,last,crouch){
    for(const e of foes){
       const q=e.inquiry;
       if(!q||q.start!==last||!q.lead||q.kind!=='horse'||!e.hp||!e.clear||
          e.alarm||e.exam||e.stun||hypot(p.x-e.x,p.z-e.z)>13)continue;
       if(q.phase==='return'||q.phase==='inspect'&&q.trail&&now-q.time>q.trail-1.26)
          return '他要回头了　·　当心';
       if(q.phase!=='inspect'&&q.phase!=='approach')return '';
       if(!crouch)return '蹲低些　·　看他的肩';
       const back=(p.x-e.x)*sin(e.dir)+(p.z-e.z)*cos(e.dir);
       if(back>.57*hypot(e.x-p.x,e.z-p.z))return q.phase==='approach'?'他还在走　·　看准空当':'他面朝这边　·　往旁边绕';
       if(q.trail&&q.phase==='inspect'&&e.stoop>.45)return '他低头查蹄印　·　从背后走';
       return '看他的肩　·　蹲着从背后走'
    }
    return ''
 }
 // The windup has already picked a direction. Test the upper edge
 // of the falling rider against the butt at contact, independently of
 // when the men lose sight of him. Use the same hip drop and pitch as
 // the figure, with his cap and a little room over the shoulder.
 const fallRate=3.3;
 function underStock(e,p,veil,ride,lie){
    if(ride||veil.pose!=='fallen'||!(veil.age>0))return false;
    const f=ease(veil.age*fallRate),k=min(1,veil.age*6);
    const tilt=.48*k*(1-f)+(-Math.PI/2+(lie?.tilt||0)-.021)*f;
    const hip=(.921-.305*k)*(1-f)+.211*f;
    const head=p.y+((lie?.h??p.y)-p.y)*f+hip+.715*max(0,cos(tilt))+.12;
    return head<e.y+1.045
 }
 return {begin,check,gesture,ground,footprint,skirt,atFeet,onRising,underStock,fallRate}
})();
