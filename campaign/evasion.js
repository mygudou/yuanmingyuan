// A first encounter under the palace gate. With the stick centred,
// slip across the line of the barrel instead of retreating along it.
// Aim the feet, never move the body here. Normal collision and the
// live step still decide how far a player actually gets.
const GardenEvasion=(()=>{
 const {sin,cos,atan2,min,max,hypot}=Math;
 function step(p,yaw,gun,mates,foot,underCover){
    const dx=gun.x-p.x,dz=gun.z-p.z,d=hypot(dx,dz);
    if(d<2.1)return null;
    const cross=atan2(dx,-dz)+Math.PI/2;
    let best=null;
    // Use a diagonal only when the square step ends short: for
    // example, while stepping out of the notch between two chests.
    for(const bend of [0,.57,-.57]){
     if(bend===.57&&best&&(best.cover||best.reach>=2.28))break;
     for(const side of [-1,1]){
       const dir=(side>0?cross:cross-Math.PI)+side*bend;
       const ux=sin(dir),uz=-cos(dir);
       let floor=p.y,room=4,reach=0,endX,endZ;
       for(let j=1;j<=26;j++){
          const r=j*.10,x=p.x+ux*r,z=p.z+uz*r;
          const y=foot(x,z,floor);
          if(!Number.isFinite(y)||Math.abs(y-floor)>.24||Math.abs(y-p.y)>.54)break;
          let gap=5;
          for(const m of mates)if(m.hp&&!m.leaving&&!m.object){
             gap=min(gap,hypot(m.x-x,m.z-z))
          }
          if(gap<.86)break;
          if(r>=1)room=min(room,gap);
          floor=y;reach=r;endX=x;endZ=z
       }
       const span=reach*cos(bend);
       if(span<1.62)continue;
       const cover=underCover(endX,endZ,floor);
       const score=span+min(room,3.35)*.56+(cover?1.85:0)-(bend<0?.28:0);
       // Equal shelter: keep the player's gun-side shoulder free.
       if(!best||score>best.score+.006){
           best={dir,score,reach,cover,right:sin(dir-yaw)>0}
       }
     }
    }
    return best
 }
 // A gunner can break off an early shot if the target has got
 // clear of the line. A late press leaves no time to re-acquire.
 function crossing(gun,p,now){
    if(gun.warning<.98)return null;
    const x=p.x-gun.x,z=p.z-gun.z,d=hypot(x,z);
    if(d<3.9)return null;
    return {at:now,x:p.x,z:p.z,dx:x/d,dz:z/d}
 }
 function escaped(mark,p,now,trigger){
    if(!mark||trigger<.56||now-mark.at<.20||now-mark.at>.52)return false;
    return Math.abs((p.x-mark.x)*mark.dz-(p.z-mark.z)*mark.dx)>1.07
 }
 return {step,crossing,escaped}
})();
