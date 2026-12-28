// Disarmed muskets can outlast the squad that carried them. Only a real
// loss of a gun calls spill(): defeat or a visible handover. Retreat or
// crossing a route trigger never creates loot. Retry restores the pack.
function makeGardenSalvage(T,actors,nav,streets){
 const {sin,cos,hypot,abs,PI,min,max}=Math;
 const pool=[],items=[];
 let serial=0;
 // By default twelve articles travel with a column. Travelling to
 // a different courtyard hides the meshes, but leaves the brass on the map.
 const has=number=>items.some(d=>d.number===number);
 // The map follows a transient drop serial. A witness remembers a person.
 const droppedBy=id=>items.find(d=>d.id===id);
 function sites(improved,plan){
    return items.filter(d=>d.landed).map(d=>{
      let garden='三园',limit=Infinity;
      for(const q of plan){
         const gap=hypot(q.px-d.x,q.py-d.z);
         if(gap<limit){limit=gap;garden=q.garden||garden}
      }
      return {px:d.x,py:d.z,name:improved?'落下的弹包':'落下的线膛枪',drop:d.number,garden,
        lantern:improved?'弹包':'落枪',aliases:['落枪','长枪','拾枪','挑枪','线膛枪','枪械','枪支','缴获','补给','弹包','弹药','子弹']}
    })
 }
 const v=(...a)=>new T.Vector3(...a);
 const distance=(p,d)=>hypot(p.x-d.x,p.z-d.z);
 const reset=()=>{for(const item of items)item.prop.root.visible=false;items.length=0};
 function remove(item){
   const i=items.indexOf(item);
   if(i<0)return false;
   item.prop.root.visible=false;items.splice(i,1);return true
 }
 function pose(x,z,y,angle){
   const dz=cos(angle)*.63,dx=sin(angle)*.63;
   const slope=max(-.3,min(.3,(nav.floor(x-dx,z-dz,y)-nav.floor(x+dx,z+dz,y))/1.26));
   return new T.Quaternion().setFromEuler(new T.Euler(Math.atan(slope),angle,0,'YXZ'))
 }
 function acquire(){
   let prop=pool.find(a=>!a.root.visible&&!items.some(d=>d.prop===a));
   if(!prop){prop=actors.fieldArm();pool.push(prop)}
   prop.scrap?.(false);
   return prop
 }
 function fray(id,time){
   const d=droppedBy(id);
   if(!d?.landed||!d.prop.root.visible)return null;
   d.white=true;
   return d.prop.scrap(true,time)
 }
 function snapshot(){
   return items.map(({id,x,z,angle,side})=>[id,x,z,Math.atan2(sin(angle),cos(angle)),side])
 }
 function place(entries,p,time){
   reset();
   for(const [id,x,z,angle,side] of entries){
      const y=nav.floor(x,z);
      if(!Number.isFinite(y)||!nav.clear(x,z,y,.1))continue;
      const dest=pose(x,z,y,angle),prop=acquire(),start=v(x,y+.061,z);
      prop.root.position.copy(start);prop.root.quaternion.copy(dest);
      prop.barrel.rotation.z=side*PI*.5;prop.pouch.visible=true;prop.gleam.visible=false;
      items.push({x,z,y,number:++serial,at:time-1,id,prop,start,q:dest,angle,dest,side,landed:true})
   }
   tick(time,p,false)
 }
 // On giving up an arm the man can put it in open ground between
 // the two of you. Sweep the whole stock, including the short skid.
 // Choose the spot once, at release. It can't home in on a moving rider.
 // The flight and the collision sweep share a clock and a trajectory.
 // The muzzle turns first and stops swinging as the brass hits the ground.
 function along(a,b,fall,slide){
   return (a*fall+slide*b*(1-b*.5))/(fall+.5*slide)
 }
 function sendAcross(e,p,start,others,q){
   const dist=distance(e,p),forward=Math.atan2(p.x-e.x,p.z-e.z);
   if(dist<4.1||dist>12||abs(p.y-e.y)>.74)return null;
   const clear=(x,z,y)=>streets.free(x,z,.119)&&nav.clear(x,z,y,.116)&&
     abs(nav.floor(x,z,y)-y)<.124&&
     !others.some(o=>o!==e&&o.hp&&o.approach!=='waiting'&&hypot(x-o.x,z-o.z)<.436);
   // The stock is low on this side of a chest. A short hop that
   // fits the first opening can still leave it behind the boards.
   // Check the straight runs on the open flank before accepting it.
   if(e.tucked&&e.doubt){
     let best=null,gap=dist;
     for(const skew of [.42,.5,.61]){
       for(const side of [e.handed,-e.handed]){
         const lane=forward+skew*side;
         for(const turn of [PI+.23,PI-.16,2.61]){
           const hand=pass(lane,lane+side*turn);
           if(!hand)continue;
           const d=hypot(hand.x-p.x,hand.z-p.z);
           if(d<gap){best=hand;gap=d}
           if(gap<3.99)return best
         }
       }
     }
     if(best&&gap<dist-1.1)return best
   }
   // Give it sideways if possible. When up against a box, tuck the
   // butt in and turn it along the gap. Never bounce it around a corner.
   for(const turn of [PI*.5-.082,1.9,1.14,2.29,.8]){
      const hand=pass(forward,forward+e.handed*turn);
      if(hand)return hand
   }
   // A waist-high chest next to the post can block one end. If the
   // space beside it is clear, put the butt through the gap first.
   for(const side of [e.handed,-e.handed]){
      const lane=forward+.42*side;
      for(const turn of [PI+.23,PI-.16,2.61,1.61]){
        const hand=pass(lane,lane+side*turn);
        if(hand)return hand
      }
   }
   return null;
   function pass(lane,angle){
     const dx=sin(lane),dz=cos(lane);
     const projection=(start.x-e.x)*dx+(start.z-e.z)*dz;
     const reach=min(3.28,dist-3.37,max(0,projection)+2.72);
     if(reach<.74)return null;
     // A loaded gun, the attached pouch and the brass on the sling
     // land together. Check the run-out on the actual floor, even if
     // the sight from head height cleared the top of a fence.
     const samples=Math.ceil(reach/.153);
     const s=sin(angle),c=cos(angle);
     let goal=null;
     outer:for(let i=0;i<=samples;i++){
       const r=reach*i/samples;
       const x=e.x+r*dx,z=e.z+r*dz,y=nav.floor(x,z,e.y);
       if(!Number.isFinite(y)||abs(y-e.y)>.222)break;
       if(!nav.line(e.x,e.z,x,z,.151,e.y))break;
       // The hand can be off to one side of the man's centre line.
       // Sweep that side too before allowing the stock to swing across.
       const across=(start.x-e.x)*s+(start.z-e.z)*c;
       const diff=across*max(0,1-r/max(1,reach));
       const left=-.768+min(0,diff),right=.768+max(0,diff);
       for(let j=0;j<=10;j++){
          const k=left+(right-left)*j/10;
          const X=x+s*k,Z=z+c*k;
          if(!clear(X,Z,y))break outer
       }
       if(r<max(.74,projection+.61))continue;
       goal={x,z,y}
     }
     if(!goal)return null;
     const {x,z,y}=goal;
     const len=hypot(x-start.x,z-start.z);
     // A short underarm release clears the paving by another 47 mm.
     // The same launch speed and flight time drive the visible stock.
     const lift=e.tucked&&e.doubt?.96:.19;
     const fall=(lift+Math.sqrt(lift*lift+19.62*max(.16,start.y-y-.061)))/9.81;
     const slide=min(.447,.15+len*.109);
     if(fall>.648||len>5.3*(fall+slide*.5))return null;
     // Check the barrel and stock as they turn from the actual hand
     // pose. A post behind the muzzle must block the swing as well.
     const dest=pose(x,z,y,angle),axis=v(),pivot=q.clone();
     const speed=len/(fall+.5*slide)+1.54*q.angleTo(dest)/fall;
     const steps=Math.ceil(speed*(fall+slide)/.151);
     for(let n=0;n<=steps;n++){
        const t=n/steps*(fall+slide);
        const a=min(1,t/fall),b=min(1,max(0,(t-fall)/slide));
        const u=along(a,b,fall,slide);
        const X=start.x+(x-start.x)*u,Z=start.z+(z-start.z)*u;
        const Y=nav.floor(X,Z,y);
        // In the air the gun turns at a constant angular velocity.
        // Easing here would whip the muzzle into the nearest box.
        pivot.copy(q).slerp(dest,a);
        axis.set(0,0,1).applyQuaternion(pivot);
        for(let i=-5;i<=5;i++)
           if(!clear(X+i*.1536*axis.x,Z+i*.1536*axis.z,Y))return null
     }
     return {x,z,y,angle,fall,slide,len,lift}
   }
 }
 function spill(e,time,p,keep,limit=12,others=null){
   if(e.shedAt!=null||!e.unit?.barrel)return;
   // Keep the close drops if a later group arrives while the player is
   // exploring the same courtyard. Weapons share geometry and materials.
   if(items.length>=limit)remove(items.filter(d=>d.number!==keep).reduce((a,b)=>distance(p,a)>distance(p,b)?a:b));
   const prop=acquire();
   const gun=e.unit.barrel;
   const start=gun.localToWorld(v(0,0,.676)),q=gun.getWorldQuaternion(new T.Quaternion());
   const hand=others&&sendAcross(e,p,start,others,q);
   let x=e.x,z=e.z,y=e.y,angle=e.dir+e.handed*1.24;
   // Look for room for *both* ends of the gun. A full-length musket at
   // the base of a wall lies along it rather than clipping through it.
   if(hand)({x,z,y,angle}=hand);
   else outer:for(const a of [e.dir+e.handed*1.13,e.dir,e.dir-e.handed*1.13,e.dir+PI]){
     for(const r of [.91,.47,0]){
       const X=e.x+sin(a)*r,Z=e.z+cos(a)*r;
       if(!nav.line(e.x,e.z,X,Z,.13,e.y)||!streets.free(X,Z,.16))continue;
       const Y=nav.floor(X,Z,e.y);
       if(abs(Y-e.y)>.34)continue;
       for(const b of [angle,e.dir+.14,a+PI/2,a]){
         const dx=.69*sin(b),dz=.69*cos(b);
         if(![-1,1].every(f=>nav.clear(X+dx*f,Z+dz*f,Y,.1)&&streets.free(X+dx*f,Z+dz*f,.1)))continue;
         x=X;z=Z;y=Y;angle=b;break outer
       }
     }
   }
   const dest=pose(x,z,y,angle);
   e.shedAt=time;
   gun.visible=false;
   prop.root.visible=true;prop.root.position.copy(start);prop.root.quaternion.copy(q);
   prop.barrel.rotation.z=0;prop.pouch.visible=prop.gleam.visible=false;
   items.push({x,z,y,number:++serial,at:time,id:e.number,prop,start,q,dest,angle,side:e.handed,hand,landed:false});
   return hand
 }
 function receive(d,age){
   const {root,barrel,pouch}=d.prop,{fall,slide}=d.hand;
   const t=max(0,age),a=min(1,t/fall),b=min(1,max(0,(t-fall)/slide));
   // Continue with the same horizontal velocity at first contact and
   // let friction carry the butt to a stop. A small bounce dies first.
   const u=along(a,b,fall,slide);
   const x=d.start.x+(d.x-d.start.x)*u,z=d.start.z+(d.z-d.start.z)*u;
   const floor=b===1?d.y:nav.floor(x,z,d.y);
   const bounce=.039*sin(PI*min(1,b*2.57));
   const drop=d.start.y+fall*d.hand.lift*a-4.905*(fall*a)**2;
   root.position.set(x,a<1?max(floor+.061,drop):floor+.061+bounce,z);
   root.quaternion.copy(d.q).slerp(d.dest,a);
   barrel.rotation.z=d.side*(PI*.5*min(1,a*1.17)+bounce*1.87);
   pouch.visible=a>.71;
   d.landed=b===1
 }
 function tick(time,p,flash){
   for(let i=items.length-1;i>=0;--i){
     const d=items[i],age=time-d.at,dist=distance(p,d);
     const {root,barrel,pouch,gleam}=d.prop;
     root.visible=dist<=94;
     if(!root.visible&&d.landed)continue;
     if(!d.landed&&d.hand)receive(d,age);
     else if(!d.landed){
       const a=min(1,max(0,age/.48)),b=min(1,max(0,(age-.48)/.19));
       const bounce=.057*sin(PI*b);
       root.position.set(d.start.x+(d.x-d.start.x)*a,d.start.y+(d.y+.061-d.start.y)*a*a+.14*a*(1-a)+bounce,d.start.z+(d.z-d.start.z)*a);
       root.quaternion.copy(d.q).slerp(d.dest,a);
       barrel.rotation.z=d.side*(PI*.5*a+bounce*2);
       pouch.visible=a===1;
       d.landed=b===1
     }
     if(d.white)d.prop.scrap(true,time);
     gleam.visible=d.landed&&dist<26;
     if(gleam.visible){
       const shine=flash?Math.max(0,sin(age*3.43))**7:.25;
       gleam.scale.setScalar(.33+.28*shine);
       gleam.material.opacity=.23+.6*shine
     }
   }
 }
 // A moving rider must still be able to reach the same article at
 // handoff. A new drop closer to the horse cannot replace it mid-pull.
 function within(p,d,r){
   if(!d?.landed||!items.includes(d)||abs(p.y-d.y)>.87)return false;
   const range=distance(p,d);
   if(range>r||!nav.line(p.x,p.z,d.x,d.z,.14,p.y))return false;
   const n=Math.ceil(range/.22);
   for(let k=1;k<=n;k++)if(!streets.free(p.x+(d.x-p.x)*k/n,p.z+(d.z-p.z)*k/n,.14))return false;
   return true
 }
 // A gun within arm's length can be just behind a corner. Follow
 // each open side with the same foot clearance as a walking player.
 // Offer a side only if an actual reach is possible from there.
 function around(p,d,yaw,r,free,approach=false){
   if(!d?.landed||!items.includes(d)||abs(p.y-d.y)>.62||within(p,d,r))return 0;
   const fx=sin(yaw),fz=-cos(yaw),dx=d.x-p.x,dz=d.z-p.z;
   if(dx*fx+dz*fz<.62*hypot(dx,dz)||streets.free(p.x+.22*fx,p.z+.22*fz,.38))return 0;
   const room=(v,x,z)=>{
      if(!free(x,z,v.y)||!nav.clear(x,z,v.y,.4)||!streets.free(x,z,.38,v))return false;
      const h=nav.floor(x,z,v.y);
      if(!Number.isFinite(h)||abs(h-v.y)>.19)return false;
      v.x=x;v.z=z;v.y=h;return true
   };
   // A surrendered musket may have slid along the other face of the
   // barricade. For a known drop, allow a short walk beyond the corner.
   // Check every step and then the real reach, still at the usual radius.
   const width=approach?29:23,depth=approach?39:13;
   const side=(dir,back)=>{
      const v={x:p.x,y:p.y,z:p.z};
      if(back)for(let j=0;j<4;j++){
         if(!room(v,v.x-fx*.105,v.z-fz*.105))return Infinity;
      }
      const u=-fz*dir*.105,w=fx*dir*.105;
      let best=Infinity;
      for(let i=1;i<=width&&i<best;i++){
         if(!room(v,v.x+u,v.z+w)&&!(abs(u)>.04&&room(v,v.x+u,v.z))&&
            !(abs(w)>.04&&room(v,v.x,v.z+w)))break;
         const probe={...v};
         if(within(probe,d,r))return min(i,best);
         for(let j=1;j<=depth&&i+j<best;j++){
            if(!room(probe,probe.x+fx*.105,probe.z+fz*.105))break;
            if(within(probe,d,r)){best=i+j;break}
         }
      }
      return best
   };
   for(const back of [false,true]){
      const l=side(-1,back),right=side(1,back);
      if(!Number.isFinite(min(l,right)))continue;
      const sign=l<right||l===right&&dx*(-fz)+dz*fx<0?-1:1;
      return (back?2:1)*sign
   }
   return 0
 }
 function nearest(p,r,accessible){
   let selected=null;
   for(const d of items){
     if(!d.landed)continue;
     const range=distance(p,d);
     if(range>r)continue;
     if(accessible&&!within(p,d,r))continue;
     selected=d;r=range
   }
   return selected
 }
 return {fray,reset,spill,remove,nearest,snapshot,place,within,around,tick,sites,has,droppedBy,report:()=>items.map(({id,x,y,z,landed,white})=>({id,x,y,z,landed,...(white?{white:true}:{})}))}
}
