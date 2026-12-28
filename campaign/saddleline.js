// A stable boy's spare line. The loop lands around the brass eye on the
// sling. The gun is the real dropped prop throughout the pull, so a second
// loot object is never created and the inventory changes only at the saddle.
function makeGardenPickupLine(T,scene){
 const {max,min,sin,cos,PI}=Math;
 const v=(...a)=>new T.Vector3(...a);
 const ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
 const group=new T.Group(),cord=new T.MeshStandardMaterial({color:0x99512c,roughness:.89}),
   metal=new T.MeshStandardMaterial({color:0xe7bd64,metalness:.41,roughness:.42});
 group.name='顺子 · 套绳';group.visible=false;scene.add(group);
 const eye=new T.Mesh(new T.TorusGeometry(.11,.012,7,24),cord);
 const knot=new T.Mesh(new T.CylinderGeometry(.021,.017,.068,9),metal);
 const geometry=new T.CylinderGeometry(.009,.009,1,6),count=16;
 const thread=new T.InstancedMesh(geometry,cord,count);
 thread.frustumCulled=false;thread.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const dummy=new T.Object3D(),up=v(0,1,0);
 group.add(eye,knot,thread);
 const palm=v(),catchAt=v(),end=v(),last=v(),next=v(),edge=v(),target=new T.Quaternion(),hook=new T.Quaternion();
 const hand=v(),reach=v();
 const duration=.77;
 let job=null;
 function cancel(){
   if(job?.d){
     const {d,base,original}=job;
     d.prop.root.position.copy(base);d.prop.root.quaternion.copy(original);
     d.prop.gleam.visible=d.landed
   }
   group.visible=false;job=null
 }
 function cast(d,p,stow=false){
   if(job||!d?.landed||!d.prop.root.visible)return false;
   const o=d.prop.root,sign=(d.x-p.x)*cos(p.dir)+(d.z-p.z)*sin(p.dir)<0?-1:1;
   job={d,sign,stow,t:0,original:o.quaternion.clone(),base:o.position.clone(),snap:false};
   group.visible=true;d.prop.gleam.visible=false;
   return true
 }
 // The same hand can slip the bight over the brass toggle. Nothing
 // comes into the inventory. The board owns the pin and the falling wood.
 function catchPin(pin,p){
   if(job||!pin?.hp)return false;
   const sign=(pin.x-p.x)*cos(p.dir)+(pin.z-p.z)*sin(p.dir)<0?-1:1;
   const angle=Math.atan2(pin.x-p.x,p.z-pin.z)-p.dir;
   const overHip=ease((.94-Math.cos(angle))/.99);
   job={pin,sign,overHip,t:0,snap:false,pulled:false};
   group.visible=true;return true
 }
 // Side in the garden is the inverse of the arm in the rider's +Z frame.
 function swing(){
   if(!job)return 0;
   return ease(job.t/.156)*(1-ease((job.t-.57)/.2))
 }
 function bend(body,taken){
    if(!job)return null;
    const t=swing(),s=job.sign,h=job.overHip||0;
    const x=body.userData,old=x.storyHold;
    if(!taken)x.pillion={lean:(.22-.129*h)*t,bank:-.31*s*t,twist:-(.36+.243*h)*s*t,lower:.07*t};
    x.storyHold=(i,arm,pole)=>{
       old?.(i,arm,pole);
       if(i!==-s)return;
       const pull=ease((job.t-.38)/.32);
       reach.set(-s*(.545+.104*h-.109*pull),1.115+.095*h+.186*pull,.48-.334*h-.229*pull);
       // The loop follows the palm. It never lengthens an arm to reach
       // the ground. Keep a little elbow bend at the end of the throw.
       edge.copy(reach).sub(arm.shoulder).clampLength(0,.54);
       reach.copy(arm.shoulder).add(edge);arm.wrist.lerp(reach,t);
       pole.set(.76*i,-.57,-.45);hand.copy(arm.wrist)
    };
    return ()=>{x.storyHold=old}
 }
 function draw(p,seat,avatar,fist){
   if(!job)return;
   const {d,pin,t,sign:s,base,original}=job;
   const co=cos(p.dir),si=sin(p.dir);
   const lift=ease((t-.27)/.44),loft=sin(PI*lift),flight=ease((t-.045)/.231);
   if(fist)palm.copy(fist);
   else if(avatar?.visible)avatar.localToWorld(palm.copy(hand));
   else palm.set(p.x+s*co*.52+si*.46,seat+.178+.14*lift,p.z+s*si*.52-co*.46);
   if(pin){
     // The ring faces out of the post. Open on the throw, cinch round
     // the brass lip, take up the slack, then bring the loose line home.
     const back=ease((t-.563)/.207),out=ease((t-.033)/.274);
     catchAt.set(pin.x+.05*pin.s,pin.y,pin.z+.05*pin.c);
     eye.position.copy(palm).lerp(catchAt,out*(1-back));
     eye.position.y+=.385*sin(PI*out)-.167*sin(PI*back);
     eye.quaternion.setFromAxisAngle(up,Math.atan2(pin.s,pin.c));
     eye.scale.setScalar((.36+.8*out+sin(PI*out)-.31*ease((t-.307)/.12))*(1-.67*back))
   }else{
     const b=d.prop.root;
     d.prop.gleam.visible=false;
     // Rotate the stock along the flank only after it has cleared the paving.
     target.setFromEuler(hookAngles.set(fist?-.62:-.47*s,PI-p.dir+(fist?.9*s:0),-s*.24,'YXZ'));
     b.quaternion.copy(original).slerp(target,ease((lift-.19)/.81));
     edge.set(.074,.134,.013).applyQuaternion(b.quaternion);
     end.copy(palm).addScaledVector(up,fist?-.072:-.12).sub(edge);
     b.position.copy(base).lerp(end,lift);
     b.position.y+=.27*loft;
     b.position.x+=s*.19*co*loft;b.position.z+=s*.19*si*loft;
     catchAt.copy(b.position).add(edge);
     eye.position.copy(palm).lerp(catchAt,flight);
     eye.position.y+=.31*sin(PI*flight);
     const r=(.28+.85*sin(PI*flight))*(1-.32*lift);
     eye.scale.setScalar(r);
     hook.setFromAxisAngle(right,PI/2);
     eye.quaternion.copy(b.quaternion).multiply(hook);
   }
   const taut=pin?ease((t-.307)/.242)*(1-ease((t-.563)/.15)):loft;
   const slack=min(.175,palm.distanceTo(eye.position)*.091);
   // A slack arc while the line is out, almost straight under the load.
   last.copy(palm);
   for(let i=0;i<count;i++){
      const u=(i+1)/count;
      next.copy(palm).lerp(eye.position,u);
      next.y-=slack*4*u*(1-u)*(1-.84*taut);
      const sway=.088*sin(PI*u)*(pin?1-.94*taut:1);
      next.x+=co*s*sway;next.z+=si*s*sway;
      edge.copy(next).sub(last);
      const length=max(.001,edge.length());
      dummy.position.copy(last).lerp(next,.5);
      dummy.scale.set(1,length+.003,1);
      dummy.quaternion.setFromUnitVectors(up,edge.normalize());
      dummy.updateMatrix();thread.setMatrixAt(i,dummy.matrix);last.copy(next)
   }
   thread.instanceMatrix.needsUpdate=true;
   knot.position.copy(eye.position);knot.quaternion.copy(dummy.quaternion)
 }
 const hookAngles=new T.Euler(),right=v(1,0,0);
 function tick(dt,valid,snap,take,release){
   if(!job)return;
   if(job.pin){
     if(!valid||!job.pulled&&!job.pin.hp){cancel();return}
     job.t+=dt;
     if(!job.snap&&job.t>=.307){job.snap=true;snap()}
     if(!job.pulled&&job.t>=.563){
       job.pulled=true;release(job.pin)
     }
     if(job&&job.t>=duration)cancel();
     return
   }
   if(!valid||!job.d.prop.root.visible){cancel();return}
   job.t+=dt;
   if(!job.snap&&job.t>=.27){job.snap=true;snap()}
   if(job.t>=duration){
     const {d,stow}=job;cancel();take(d,stow)
   }
 }
 return {get active(){return !!job},get progress(){return job?min(1,job.t/duration):0},get age(){return job?.t||0},get side(){return job?.sign},get item(){return job?.d},get pin(){return job?.pin},get pulled(){return !!job?.pulled},catchPin,cast,cancel,draw,bend,tick,swing,
   status(){
     if(job?.pin)return {pin:true,t:job.t,side:job.sign,hooked:job.snap,pulled:job.pulled};
     return job?{id:job.d.id,t:job.t,side:job.sign,hooked:job.snap,stow:job.stow}:null}}
}
