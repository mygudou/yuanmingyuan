// A mounted shooter can lean his view around a nearby post. Test only
// scenery around the rider. This helper has no access to the soldiers.
function makeSaddleSight(T,reach){
 const {abs,hypot,exp,atan2,min,max,cos,sin}=Math;
 const point=()=>new T.Vector3();
 const pivot=point(),beam=point(),side=point(),lip=point(),along=point(),end=point();
 const norm=x=>atan2(sin(x),cos(x));
 let amount=0,chosen=0,checking=0,offer=0,still=0,heading=0,grade=0;
 function clear(){
   amount=chosen=checking=offer=still=0
 }
 function free(a,b){
   return reach(a,b)>=a.distanceTo(b)-.041
 }
 function toEdge(a,d){
   end.copy(pivot).sub(a).setLength(d).add(a);
   return free(a,end)
 }
 function room(o,s,shift){
   lip.copy(o).addScaledVector(side,shift);
   return free(o,lip)&&free(s,lip)
 }
 function probe(o,s,muzzle){
   // A fence between the horse and the road stays a fence. Only the
   // shoulder camera should be occluded. Don't look past the near edge.
   end.copy(o).addScaledVector(beam,13.5);
   const cut=reach(o,end);
   if(cut<4.9||cut>13.33||!free(s,muzzle))return 0;
   if(!toEdge(s,cut+1.42)||!toEdge(muzzle,cut+1.42))return 0;
   for(const shift of [.24,.42,.61,-.24,-.39]){
      if(!room(o,s,shift)||!toEdge(lip,cut+1.72))continue;
      // Require a little room on the inside. A single contact at
      // the corner should not start a wobble.
      lip.addScaledVector(side,-shift*.23);
      if(toEdge(lip,cut+1.72))return shift
   }
   return 0
 }
 function set(dt,cam,src,tip,down,fast){
   const o=cam.position;
   beam.set(0,.1,.5).unproject(cam).sub(o).normalize();
   const angle=atan2(beam.x,-beam.z),pitch=atan2(-beam.y,hypot(beam.x,beam.z));
   // Preserve the player's direction on a fixed, empty plane. No
   // tracking, no change to the character, muzzle or ballistics.
   pivot.copy(o).addScaledVector(beam,48);
   side.set(cos(angle),0,sin(angle));
   if(!down||abs(norm(angle-heading))>.21||abs(grade-pitch)>.16)chosen=0;
   checking-=dt;
   if(!chosen&&(checking<=0)){
      checking=.081;
      const found=probe(o,src,tip);
      if(found!==offer)still=0;
      offer=found
   }
   if(offer)still+=dt;
   if(down&&!chosen&&offer&&still>.08){
      chosen=offer;heading=angle;grade=pitch
   }
   amount+=(chosen-amount)*(fast?1:1-exp(-dt*(chosen?18:11)));
   if(!chosen&&abs(amount)<.004){amount=0;return}
   if(!room(o,src,amount)){clear();return}
   o.copy(lip);
   along.subVectors(pivot,o);
   cam.rotation.y-=norm(atan2(along.x,-along.z)-angle);
   cam.rotation.x-=atan2(-along.y,hypot(along.x,along.z))-pitch;
   cam.updateMatrixWorld(true)
 }
 return {set,clear,get drift(){return amount},get ready(){return !!offer&&!chosen&&still>.165&&abs(amount)<.04}}
}

