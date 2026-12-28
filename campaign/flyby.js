// The damaging part of an enemy shot stops at its original sight plane.
// A miss can still lift dust from a wall across the lane. Follow the
// remaining, harmless flight locally, without keeping combat active.
const GardenFlyby=(()=>{
 const {min,max,sin,cos,hypot,abs}=Math;
 // Keep the closest approach, even if the rider is no longer standing
 // there by the time the ball reaches the plane.
 function sweep(b,dx,dz,h,eye){
    const dy=h-eye,near=hypot(dx,dz,dy);
    if(near>=3.48||near>=(b.by?.near??Infinity))return;
    b.by={dx,dz,dy,near}
 }
 function pass(by,yaw){
    if(!by||by.near>=3.48)return null;
    const {dx,dz,dy,near}=by;
    const cross=dx*cos(yaw)+dz*sin(yaw),forward=dx*sin(yaw)-dz*cos(yaw);
    const pan=max(-.96,min(.96,cross/max(.69,hypot(cross,forward))));
    const height=dy>.19&&dy>abs(cross)*1.22;
    return {pan,near,level:.5+.5*max(0,1-near/3.48),
      where:height?'头顶':abs(cross)<.19?'身边':cross<0?'左侧':'右侧'}
 }
 function backstop(b,reach){
    // Local effects only. Follow the same tangent as the incoming streak,
    // then let the ball drop. Each short chord stops at the first surface.
    const speed=min(174,max(119,b.d/b.duration)),end=b.end,dir=b.dir;
    let from=end;
    for(let n=1;n<=5;n++){
       const span=n*5,t=span/speed;
       const to=end.clone().addScaledVector(dir,span);
       to.y-=4.905*t*t;
       const len=from.distanceTo(to);
       const hit=reach(from,to);
       if(hit<len-.008){
          const part=max(0,hit)/len;
          const point=from.clone().lerp(to,part);
          return {point,delay:(span-5+part*5)/speed}
       }
       from=to
    }
    return null
 }
 // The walking grid contains the shafts of timber buildings and trees.
 // Test the shaft above the local plinth, distinct from the stone foot.
 function wooden(nav,p){
    const cell=nav.cells?.get(Math.floor(p.x/10)+512*Math.floor(p.z/10));
    if(!cell)return false;
    for(const o of cell){
       if(p.y>o.y+o.h+.04||p.y<o.y+.055)continue;
       const x=p.x-o.x,z=p.z-o.z;
       if(o.kind==='post'&&hypot(x,z)<=o.w+.125){
          const floor=max(o.y,nav.floor(p.x,p.z,p.y));
          if(p.y>floor+min(.17,o.w*.89))return true
       }
       // The two open gate leaves are fixed at right angles to the wall.
       // Include the jamb just outside the thin collision panel.
       if(o.kind==='block'&&abs(o.w-.116)<.001&&abs(o.d-.826)<.001&&
          abs(o.h-3.56)<.001&&abs(x*o.c-z*o.s)<=o.w+.249&&abs(x*o.s+z*o.c)<=o.d+.075)return true
    }
    return false
 }
 // A shaft above a matching square plinth. A bare trunk, the plinth
 // itself and tall gate leaves all have different contact surfaces.
 function column(nav,at){
    const cell=nav.cells?.get(Math.floor(at.x/10)+512*Math.floor(at.z/10));
    if(!cell)return null;
    for(const o of cell){
       if(o.kind!=='post'||o.h<1.45||at.y<=o.y+.11||at.y>o.y+o.h+.01||
          hypot(at.x-o.x,at.z-o.z)>o.w+.146)continue;
       for(const foot of cell){
          if(foot.kind!=='block'||foot.h>.53||foot.h<.07||foot.w<=o.w||foot.d<=o.w||
             abs(foot.x-o.x)>.018||abs(foot.z-o.z)>.018||abs(foot.y-o.y)>.035)continue;
          if(at.y>foot.y+foot.h+.025&&at.y>nav.floor(at.x,at.z,at.y)+.05)return o
       }
    }
    return null
 }
 // Only refine a cosmetic impact, never the player's hit box.
 function face(nav,point,from){
    if(!nav.solids?.hit)return point;
    const len=point.distanceTo(from);
    if(len<.06)return point;
    const ray=point.clone().sub(from).normalize();
    const behind=min(.37,len),o=point.clone().addScaledVector(ray,-behind);
    const d=nav.solids.hit(o.x,o.y,o.z,ray.x,ray.y,ray.z,behind+.28);
    if(!Number.isFinite(d)||abs(d-behind)>.276)return point;
    return o.addScaledVector(ray,d)
 }
 function queue(onHit){
    const dust=[];
    function add(point,origin,delay,wood){
       if(delay<=0)onHit(point,origin,wood);
       else if(dust.length<6)dust.push({point,origin,delay,wood})
    }
    function tick(dt){
       for(let i=dust.length-1;i>=0;i--){
          const a=dust[i];a.delay-=dt;
          if(a.delay>1e-7)continue;
          dust.splice(i,1);
          onHit(a.point,a.origin,a.wood)
       }
    }
    return {add,tick,clear(){dust.length=0},get length(){return dust.length}}
 }
 return {sweep,pass,backstop,queue,wooden,column,face}
})();
