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
   return prop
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
 function spill(e,time,p,keep,limit=12){
   if(e.shedAt!=null||!e.unit?.barrel)return;
   // Keep the close drops if a later group arrives while the player is
   // exploring the same courtyard. Weapons share geometry and materials.
   if(items.length>=limit)remove(items.filter(d=>d.number!==keep).reduce((a,b)=>distance(p,a)>distance(p,b)?a:b));
   const prop=acquire();
   let x=e.x,z=e.z,y=e.y,angle=e.dir+e.handed*1.24;
   // Look for room for *both* ends of the gun. A full-length musket at
   // the base of a wall lies along it rather than clipping through it.
   outer:for(const a of [e.dir+e.handed*1.13,e.dir,e.dir-e.handed*1.13,e.dir+PI]){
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
   const gun=e.unit.barrel;
   const start=gun.localToWorld(v(0,0,.676)),q=gun.getWorldQuaternion(new T.Quaternion());
   const dest=pose(x,z,y,angle);
   e.shedAt=time;
   gun.visible=false;
   prop.root.visible=true;prop.root.position.copy(start);prop.root.quaternion.copy(q);
   prop.barrel.rotation.z=0;prop.pouch.visible=prop.gleam.visible=false;
   items.push({x,z,y,number:++serial,at:time,id:e.number,prop,start,q,dest,angle,side:e.handed,landed:false})
 }
 function tick(time,p,flash){
   for(let i=items.length-1;i>=0;--i){
     const d=items[i],age=time-d.at,dist=distance(p,d);
     const {root,barrel,pouch,gleam}=d.prop;
     root.visible=dist<=94;
     if(!root.visible&&d.landed)continue;
     if(!d.landed){
       const a=min(1,max(0,age/.48)),b=min(1,max(0,(age-.48)/.19));
       const bounce=.057*sin(PI*b);
       root.position.set(d.start.x+(d.x-d.start.x)*a,d.start.y+(d.y+.061-d.start.y)*a*a+.14*a*(1-a)+bounce,d.start.z+(d.z-d.start.z)*a);
       root.quaternion.copy(d.q).slerp(d.dest,a);
       barrel.rotation.z=d.side*(PI*.5*a+bounce*2);
       pouch.visible=a===1;
       d.landed=b===1
     }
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
 return {reset,spill,remove,nearest,snapshot,place,within,tick,sites,has,droppedBy,report:()=>items.map(({id,x,y,z,landed})=>({id,x,y,z,landed}))}
}
