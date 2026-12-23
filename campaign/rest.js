// A low stance, a deliberate press to look over the timber, then down
// again. Survey the same solids as a ball. No camera rotation or target
// is involved. A low crate with an open sight needs no extra movement.
function makeGardenRest(T,reach){
 const {abs,min,max,sin,cos,hypot}=Math;
 const a=new T.Vector3(),b=new T.Vector3(),low=1.04;
 const smooth=v=>v*v*(3-2*v);
 const upper=1.735;
 function lip(p,yaw){
   const s=sin(yaw),c=cos(yaw);
   const run=(h,d,w=0)=>{
     a.set(p.x+w*c,p.y+h,p.z+w*s);
     b.set(a.x+s*d,a.y,a.z-c*d);
     return reach(a,b)
   };
   const near=run(low,2.7);
   if(near<.27||near>2.6)return null;
   const test=near+.96;
   // Ignore a post, a fence with gaps and the thin edge of a jamb.
   // At the end of a long board only one shoulder may be covered. A
   // continuous span on that side is as good a rest as the middle.
   const left=run(low,test,-.12)<=test-.04,right=run(low,test,.12)<=test-.04;
   if(!left&&!right)return null;
   if(left!==right){
     const side=left?-1:1;
     for(const offset of [.06,.18,.25]){
       const d=run(low,test,offset*side);
       if(d>test-.04||abs(d-near)>.46)return null
     }
   }
   let top=upper-.064,bottom=low;
   if(run(top,test)<test-.04)return null;
   for(let i=0;i<6;i++){
     const h=(bottom+top)*.5;
     if(run(h,test)<test-.04)bottom=h;else top=h
   }
   const eye=min(upper,max(1.32,top+.152));
   a.set(p.x,p.y+low,p.z);b.set(p.x,p.y+eye+.085,p.z);
   if(reach(a,b)<eye+.085-low-.04)return null;
   return {x:p.x,y:p.y,z:p.z,yaw,near,top,eye}
 }
 let at=null,post=null,pending=false,phase=0,height=low,check=0,previous=null,upright=false;
 const changed=(p,yaw)=>!previous||hypot(previous.x-p.x,previous.z-p.z)>.11||
   abs(p.y-previous.y)>.045||cos(yaw-previous.yaw)<.997;
 function reset(){
   post=at=previous=null;pending=upright=false;phase=check=0;height=low
 }
 function stance(standing){
   if(standing===upright)return;
   reset();upright=standing
 }
 function survey(p,yaw){
   previous={x:p.x,y:p.y,z:p.z,yaw};
   at=lip(p,yaw);check=.12;
   // A crate below shoulder height doesn't need the higher stance.
   if(upright&&at&&at.top<1.29)at=null
 }
 // The aim and trigger can both arrive between two paints, even
 // directly after crouching. Decide if the trigger needs to wait now.
 function ask(p,yaw,standing=false){
   stance(standing);
   if(p.speed>.68)return;
   survey(p,yaw);pending=!!at
 }
 function lower(){post=null;pending=false}
 function tick(p,yaw,dt,allowed,holding,standing=false){
   if(!allowed){reset();return}
   stance(standing);
   check-=dt;
   if(p.speed>.68){at=previous=null;lower()}
   else if(!post&&(pending||check<=0)&&changed(p,yaw))survey(p,yaw);
   if(pending&&holding&&at)post=at;
   pending=false;
   if(!holding||post&&(cos(yaw-post.yaw)<.79||hypot(p.x-post.x,p.z-post.z)>.34))lower();
   if(post){
     // Keep the same shoulder height for this aim, even when the
     // muzzle slides past the corner. No lurching as the view pans.
     height=post.eye;phase=min(1,phase+dt/(upright?.232:.30))
   }else phase=max(0,phase-dt/.213)
 }
 function heightNow(){
   const base=upright?1.63:low;
   return base+max(0,height-base)*smooth(phase)
 }
 function status(){
   return {near:at?.near||0,edge:at?.top||0,eye:heightNow(),up:!!post,phase,high:upright&&!!post}
 }
 return {reset,ask,lower,tick,lip,status,
   get available(){return !!at},
   get active(){return !!post},
   get preparing(){return pending||!!post&&phase<1},
   get weight(){return smooth(phase)},
   get waiting(){return !!post&&phase<1},
   get moving(){return phase>0},
   get standing(){return upright},
   get lift(){return upright?0:(height-low)*smooth(phase)},
   get standLift(){return upright?heightNow()-1.63:0},
   get straight(){return min(1,(height-low)*smooth(phase)/.59)}
 }
}
