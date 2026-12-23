// Both the airborne pose and the last reachable position are measured
// from the meshes, including their scale and the angle of the ground.
function makeGardenFall(T,root,e,nav,streets,sheet){
 const {PI,hypot,min,max,sin,cos,sqrt,atan2,abs}=Math;
 const silk=sheet.kind==='tug',g=9.81;
 const floor=(x,z)=>{
   const y=nav.floor(x,z,e.y);
   return Number.isFinite(y)&&abs(y-e.y)<.57?y:e.y
 };
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 let age=0,impact=Infinity,duration=0,animate;
 const result={sheet,points:[],settled:false,hit:false,step,near};
 const anchor=(x,y,z)=>result.points.push({x,y,z});
 function near(p,d){
   if(!result.settled)return false;
   return result.points.some(q=>{
     const r=hypot(q.x-p.x,q.z-p.z);
     if(r>=d||abs(q.y-p.y)>.73||!nav.line(p.x,p.z,q.x,q.z,.13,p.y))return false;
     const parts=Math.ceil(r/.13);
     for(let i=1;i<parts;i++)
       if(!streets.free(p.x+(q.x-p.x)*i/parts,p.z+(q.z-p.z)*i/parts,.06))return false;
     return true
   })
 }
 function step(dt){
   if(dt<=0||result.settled)return false;
   const was=age;age=min(duration,age+dt);
   animate(age);
   result.settled=age===duration;
   if(was<impact&&age>=impact){result.hit=true;return true}
   return false
 }
 if(silk){
   // Each row goes slack from the two actual sets of hands. The middle
   // lands first, bunching up as the men let go. Keep the visible hems.
   const a=root.children[0].geometry.attributes.position;
   const rows=[];
   for(let i=0;i<21;i++){
     const u=i/20,fold=sin(PI*u),crease=.009+.019*abs(sin(u*PI*6));
     for(let j=0;j<4;j++){
       const k=i*4+j,x=a.getX(k),y=a.getY(k),z=a.getZ(k);
       const first=a.count-1,dir=atan2(a.getX(first)-a.getX(0),a.getZ(first)-a.getZ(0));
       const slant=sin(u*7*PI)*.081*fold,short=(.5-u)*.34;
       const xx=x+cos(dir)*slant+sin(dir)*short,zz=z-sin(dir)*slant+cos(dir)*short;
       const yy=floor(xx,zz)+crease+.006*cos(j*1.8+i);
       const down=sqrt(max(.003,2*(y-yy)/g));
       rows.push({k,x,y,z,xx,yy,zz,down});
       impact=min(impact,down);duration=max(duration,down+.12);
       if(j===1&&i%2===0)anchor(xx,yy,zz);
       if(j===1&&i===10)Object.assign(result,{x:xx,y:yy,z:zz})
     }
   }
   animate=t=>{
     for(const {k,x,y,z,xx,yy,zz,down} of rows){
       const f=smooth(t/down),s=max(0,min(1,(t-down)/.12));
       const lift=.015*sin(s*PI);
       a.setXYZ(k,x+(xx-x)*f,max(yy,y-.5*g*t*t)+lift,z+(zz-z)*f)
     }
     a.needsUpdate=true
   }
 }else{
   const V=(...args)=>new T.Vector3(...args),Y=V(0,1,0);
   const a=root.position.clone(),start=root.quaternion.clone();
   const dir=V(1,0,0).applyQuaternion(start),theta=atan2(-dir.z,dir.x);
   const shoe=sheet.kind==='stare';
   const scale=root.scale.x,span=(shoe?.151:.772)*scale;
   let best=null;
   for(const turn of [0,.22,-.22,.51,-.51,1.02,-1.02,PI/2]){
     const yaw=theta+turn+(shoe?PI/2:0),c=cos(yaw),s=sin(yaw);
     for(const f of [.27,.11,0,-.18]){
       const x=a.x+sin(e.dir)*f,z=a.z+cos(e.dir)*f,y=floor(x,z);
       let penalty=0,low=y,high=y;
       for(const t of [-1,-.5,0,.5,1]){
         const xx=x+t*c*span,zz=z-t*s*span,h=floor(xx,zz);
         if(!nav.clear(xx,zz,h,.092)||!streets.free(xx,zz,.092))penalty+=1;
         low=min(low,h);high=max(high,h)
       }
       const cost=penalty+4*(high-low)+abs(turn)*.021+abs(.27-f)*.11;
       if(!best||cost<best.cost)best={x,z,c,s,yaw,cost}
     }
   }
   const {x,z,c,s,yaw}=best;
   const h=t=>floor(x+t*span*c,z-t*span*s);
   const slope=atan2(h(1)-h(-1),span*2);
   const settle=shoe?new T.Euler(slope,yaw-PI/2,.13,'YXZ'):new T.Euler(-PI/2,yaw,slope,'YZX');
   const finish=new T.Quaternion().setFromEuler(settle);
   const foot=V(),normal=Y.clone().applyQuaternion(finish.clone().invert());
   const attr=root.children[0].geometry.attributes.position;
   let support=0;
   for(let k=0;k<attr.count;k++)
     support=max(support,-foot.fromBufferAttribute(attr,k).multiply(root.scale).dot(normal));
   const y=max(h(-1),h(1),h(0))+.002+support-abs(h(1)-h(-1))*.5;
   const landing=V(x,max(y,h(0)+scale*(shoe?.028:.061)),z);
   Object.assign(result,{x,y:landing.y,z});
   for(const t of [-.73,0,.73])anchor(x+c*span*t,h(t),z-s*span*t);
   impact=sqrt(max(.01,2*(a.y-landing.y)/g));
   const arcs=shoe?[impact*.096,impact*.032]:[impact*.197,impact*.067];
   duration=impact+2*(arcs[0]+arcs[1]);
   const roll=new T.Quaternion(),axis=V(c,0,-s);
   animate=t=>{
     const f=min(1,t/impact);
     let lift=0,tilt=0,after=t-impact;
     if(t<impact)lift=a.y-landing.y-.5*g*t*t;
     else for(const span of arcs){
       if(after<span*2){
         lift=.5*g*max(0,after*(span*2-after));
         tilt=lift*2.73;break
       }
       after-=span*2
     }
     root.position.lerpVectors(a,landing,min(1,.8*f+.2*t/duration));
     root.position.y=landing.y+lift;
     root.quaternion.slerpQuaternions(start,finish,smooth(f));
     if(tilt>0)root.quaternion.premultiply(roll.setFromAxisAngle(axis,tilt))
   }
 }
 return result
}
