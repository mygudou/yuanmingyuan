// Both sets of reins are indexed, tightly packed strips. Compute the same
// area-weighted normals directly in their existing attributes. Never patch
// Three.js, shared tack, or a model with a different vertex layout.
function fitMovingReins(root){
  for(const name of ['缰绳','御马 · 活缰']){
    const geo=root.getObjectByName(name)?.geometry;
    if(!geo?.index||geo.attributes.position.itemSize!==3||geo.attributes.position.isInterleavedBufferAttribute)continue;
    if(!geo.attributes.normal)geo.computeVertexNormals();
    const {position,normal}=geo.attributes;
    if(normal.itemSize!==3||normal.isInterleavedBufferAttribute||normal.count!==position.count)continue;
    const indices=geo.index.array,v=position.array,n=normal.array;
    geo.computeVertexNormals=function reinNormals(){
      n.fill(0);
      for(let i=0;i<indices.length;i+=3){
        const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
        const u=v[c]-v[b],w=v[c+1]-v[b+1],s=v[c+2]-v[b+2];
        const x=v[a]-v[b],y=v[a+1]-v[b+1],z=v[a+2]-v[b+2];
        const nx=w*z-s*y,ny=s*x-u*z,nz=u*y-w*x;
        n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;
        n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;
        n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz
      }
      for(let i=0;i<n.length;i+=3){
        const x=n[i],y=n[i+1],z=n[i+2],s=1/(Math.sqrt(x*x+y*y+z*z)||1);
        n[i]=x*s;n[i+1]=y*s;n[i+2]=z*s
      }
      normal.needsUpdate=true
    }
  }
}

// 御马共骑。+Z 朝向马头。衣服和双臂均由原角色骨骼驱动。
// The roof ray misses low walls and door frames. Check the same column
// volume as the walking camera, including the middle of the approach.
function storyMountRoom(nav,target,eye){
  const back=target.clone().sub(eye),d=back.length();
  return d>.001?nav.cameraLimit(target,back.normalize(),d):d
}

// The hips stay in the saddle. The ribcage turns first and then leans
// clear of the pillion. Remember the side across the rear meridian so
// a one-pixel correction behind the horse never swaps the shoulders.
function makeSaddleTurn(rider){
  const {sin,cos,min,max,abs,PI}=Math;
  const out={twist:0,bank:0,lean:0,right:0,back:0,look:0,face:0,raise:0,pitch:0,swing:0};
  const bound=(v,a,b)=>min(b,max(a,v));
  const smooth=(a,b,d)=>{const t=bound((d-a)/(b-a),0,1);return t*t*(3-2*t)};
  // The face is posed before the collar and braid are fitted. Guide the
  // eyes here so both of those follow the same neck, including on a turn.
  const head=rider.head,front=rider.g.userData,sew=head.userData.neck;
  head.userData.neck=function(neck,collar){
    const a=front.pillion;
    if(a===out||a?.sight===out){
      const w=out.raise;
      head.rotation.y+=(out.face-head.rotation.y)*w;
      head.rotation.x+=(bound(.067-out.pitch,-.43,.59)-head.rotation.x)*w;
      head.rotation.z+=(bound(-out.bank*.23-.077,-.166,.166)-head.rotation.z)*w;
      head.position.x+=bound(-out.right-head.position.x,-.046,.046)*w;
      head.position.z-=.043*smooth(.6,2.59,abs(out.face))*w;
      head.position.y-=.027*w
    }
    sew?.call(this,neck,collar)
  };
  // Run the garden's braid in a frame that turns with the upper
  // body. Its sideways limit is measured from the nape, not from the
  // middle of the saddle. The actual hat, neck and hand poses stay put.
  const hair=rider.g.children.find(o=>o.userData.deform?.points);
  if(hair){
    const simulate=hair.userData.deform;
    const pin=hair.position.clone(),space={};
    const steer=function(root,pose,time,dt,speed,heading){
       const a=front.pillion;
       const w=(a===out||a?.sight===out)?smooth(.31,1.78,abs(out.face))*out.raise:0;
       const turn=out.face*.65*w;
       hair.rotation.y=turn;
       if(!w)return simulate(root,pose,time,dt,speed,heading);
       const keep=1-w;
       pin.set(root.x*keep,root.y,keep*root.z-.086*w);
       space.dy=pose.dy;space.twist=pose.twist*keep;
       space.leanx=pose.leanx*keep;space.leanz=pose.leanz*keep;
       space.sway=pose.sway*keep;
       return simulate(pin,space,time,dt,speed,heading+turn)
    };
    Object.assign(steer,simulate);
    hair.userData.deform=steer
  }
  let turn=0,side=0;
  return function pose(delta,dt,strength,pair,trigger){
    if(!strength){turn=side=0;return null}
    const sign=delta<0?-1:1;
    const start=!side;
    if(!side||abs(delta)<2.84)side=sign;
    // Across the tail, keep the shoulder that is already forward. Take
    // the long way back through the centre only on a deliberate change.
    const wish=side*(sign===side?abs(delta):2*PI-abs(delta));
    // The barrel follows the same arc as the hands. Holding the gun
    // on the camera while the stock crosses the saddle would sweep it
    // through the passenger. The trigger seats it before the muzzle is
    // sampled for this shot, even if a frame was dropped.
    turn=start||trigger?wish:turn+bound(wish-turn,-dt*11,dt*11);
    out.swing=wish-turn;
    const angle=abs(turn),waist=bound(turn*.866,-1.794,1.794);
    const lean=smooth(1.03,2.47,angle),across=lean*bound(waist,-1,1);
    const bank=-(pair?.47:.32)*across;
    out.raise=strength;
    out.twist=-waist*strength;
    out.bank=bank*strength;
    out.lean=(.05-.037*lean)*strength;
    out.face=-bound(turn,-2.865,2.865);
    out.look=bound(out.face+.45*waist,-.94,.94)*strength;
    // On a rightward turn the supporting shoulder trails the lock by
    // a whole chest width. Slide the heel across the breast, then back
    // under the cheek. Keep the forward wrist within reach of the wood.
    const reach=smooth(.24,1.58,angle),cross=smooth(1.27,3.17,turn);
    const latch=.144-.026*reach-.235*cross;
    const seat=-.045+reach*(turn>0?.152:.131)+.032*lean-.037*smooth(2.54,3.18,turn);
    out.right=-bank*.48+cos(waist)*latch+sin(waist)*seat;
    out.back=-.057+sin(waist)*latch-cos(waist)*seat;
    return out
  }
}
// The rider folds forward, the loose silk rides up. Keep the visible
// braid outside the moving back of the robe. Use the posed cloth and
// the native chain in the same local frame. Do not feed this dressing
// correction into the next integration step, where it would add energy.
function overTheRobe(body,robe){
  const braid=body.children.find(o=>o.userData.deform?.points);
  const knots=braid?.userData.deform.points,bones=braid?.children[0]?.skeleton?.bones;
  const vertices=robe?.geometry?.attributes.position;
  if(!bones||bones.length!==knots.length||!vertices||vertices.itemSize!==3)return ()=>{};
  const last=knots.length-1,push=new Float32Array(last+1);
  return function dress(){
    const p=vertices.array;
    push.fill(0);
    for(let i=1;i<=last;i++){
      const {x,y,z}=knots[i],radius=.028-i/last*.01;
      let room=0;
      for(let j=0;j<p.length;j+=3){
        const dy=y-p[j+1];if(dy>radius||dy<-radius)continue;
        const dx=x-p[j],r=radius*radius-dx*dx-dy*dy;
        if(r>0)room=Math.max(room,z-p[j+2]+Math.sqrt(r))
      }
      push[i]=Math.min(room,.082,i*.016)
    }
    // Spread contact over neighbouring knots, without moving the root.
    for(let i=last-1;i>0;i--)push[i]=Math.max(push[i],push[i+1]-.016);
    for(let i=1;i<=last;i++){
      push[i]=Math.max(push[i],push[i-1]-.016);
      bones[i].position.z-=push[i]
    }
  }
}
function createPillionMount(T,nav,horse,rider,passenger,sound){
  const {min,max,sin,cos,hypot,atan2,PI,abs,exp}=Math;
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const mix=(a,b,w)=>a+(b-a)*w,clip=x=>max(0,min(x,1));
  const smooth=(x,a=0,b=1)=>{let k=clip((x-a)/(b-a));return k*k*(3-2*k)};
  const turn=(a,b,w)=>a+atan2(sin(b-a),cos(b-a))*w;
  const hump=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
  const peak=(t,at,width)=>exp(-(((t-at)/width)**2));
  const body=passenger.root.children[0],data=body.userData,front=rider.g.userData;
  const dressBraid=overTheRobe(body,passenger.robe);
  const positive=v(),result=v(),knee=v(),anchor=v(),eye=v(),point=v(),rot=new T.Quaternion();
  const S=.101,B=-.327,rideY=.027,period=5.25;
  let mood=null;
  // A supported elbow, a kneel and the ride use the same wrist solver.
  // A partial pose must not leak undefined angles during the handover.
  const restingHands={guard:false,side:0,point:0,clasp:.54,reload:0,tremor:0,slack:0,cough:0,strength:1};
  let path,side=1,len=0,walk=0,span=0,initial=0,last=0,walkMark=0,frame=null,contacts=null;
  const kit=new T.Group();kit.name='御马 · 双座鞍桥';horse.body.add(kit);kit.visible=false;
  const tan=new T.MeshStandardMaterial({color:0x6e3820,roughness:.79});
  const brass=new T.MeshStandardMaterial({color:0xb98549,metalness:.51,roughness:.41});
  const thread=new T.MeshStandardMaterial({color:0xdaaf64,metalness:.22,roughness:.65});
  const dark=new T.MeshStandardMaterial({color:0x35170b,roughness:.69});
  const brocade=new T.MeshStandardMaterial({color:0x802319,roughness:.61});
  function add(shape,m){
    const q=new T.Mesh(shape,m);q.castShadow=q.receiveShadow=true;kit.add(q);return q
  }
  function cord(points,r,m,seg=11,closed=false){
    return add(new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),seg,r,6,closed),m)
  }
  const tack=horse.tripo?.mesh,oldG=tack?.geometry;
  const origIron=horse.body.getObjectByName('双侧马镫');
  // 保留马本身的骨骼和纹理，延长已有的皮鞍，后鞍桥后移并提高。
  // 只变形这一匹马的局部副本，绝不改动园内共享的坐骑资源。
  const trappings=[];
  if(oldG){
    const g=oldG.clone(),attr=g.attributes.position,hide=g.attributes.hide154;
    const group=typeof cwA==='function'?cwA(g):null;
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),id=group?.[i];
      if(hide?.getX(i) || y<.95 || z<-.48 || z>.38)continue;
      const leather=id===26629 || id===5516 || id===24991 || id===20928;
      const blanket=id===7966||id===1101||id===1106||id===4957||id===5782;
      if(group&&!leather&&!blanket)continue;
      const w=smooth(y,1.15,1.50);
      const low=smooth(.27-z,.22,.56),aft=smooth(.23-z,.17,.467);
      const off=blanket?-.218*low+.027*(1-low):(-.236*aft+.052*(1-aft))*w;
      attr.setXYZ(i,x*(1+(blanket?.076:.048)*low),y+low*(blanket?.035:.032)*w+.016*w, z+off);
    }
    g.computeBoundingBox();g.computeBoundingSphere();
    trappings.push([tack,oldG,g])
  }
  for(const name of ['织锦鞍鞯','皮鞍与鞓带','铜饰与马镫']){
    const obj=horse.body.getObjectByName(name);if(!obj)continue;
    const g=obj.geometry.clone(),p=g.attributes.position;
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j),u=smooth(.26-z,.169,.52);
      p.setXYZ(j,x,y+.037*u,z-.22*u+.075*(1-u))
    }
    g.computeVertexNormals();g.computeBoundingSphere();trappings.push([obj,obj.geometry,g])
  }
  const webbing=[];
  for(const o of origIron?.children.slice(0,2)||[]){
    const other=new T.Mesh(o.geometry.clone(),o.material);
    other.name='后座 · '+o.name;other.castShadow=other.receiveShadow=true;
    const geo=other.geometry,a=geo.attributes.position;
    for(let j=0;j<a.count;j++){
     const x=a.getX(j),y=a.getY(j),z=a.getZ(j);
     a.setXYZ(j,x+Math.sign(x)*(.021-.008*smooth(y,1.19,1.45)),y-.04+.075*smooth(y,1.19,1.45),z-.2725-.087*smooth(y,1.22,1.54))
    }
    geo.computeVertexNormals();geo.computeBoundingSphere();kit.add(other);webbing.push([a,a.array.slice()])
  }
  function oval(m,x,y,z,sx,sy,sz){
    const o=add(new T.SphereGeometry(1,22,10),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o
  }
  oval(dark,0,1.66,-.319,.216,.075,.224);
  for(const h of [-1,1]){
    const p=(x,y,z)=>v(h*x,y,z);
    if(!origIron){
      cord([p(.20,1.56,-.25),p(.34,1.41,-.23),p(.397,1.184,-.172)],.019,dark);
      cord([p(.317,1.02,-.154),p(.339,1.14,-.16),p(.397,1.18,-.172),p(.455,1.14,-.182),p(.477,1.02,-.192)],.01,brass);
      const bar=add(new T.BoxGeometry(.16,.019,.068),brass);bar.position.set(.397*h,1.027,-.1725);bar.rotation.y=h*.278
    }
    cord([p(.224,1.572,-.271),p(.267,1.537,-.269),p(.302,1.466,-.254)],.018,dark,8);
    oval(brass,h*.307,1.472,-.254,.009,.018,.018);
    cord([p(.216,1.613,-.138),p(.217,1.62,-.256),p(.219,1.64,-.397),p(.19,1.679,-.536)],.016,dark,16);
    cord([p(.222,1.623,-.138),p(.223,1.63,-.256),p(.225,1.65,-.397),p(.196,1.689,-.536)],.004,thread,16);
    for(let i=0;i<5;i++)oval(brass,.224*h,1.596+.016*i,-.213-.07*i,.009,.008,.009)
  }
  const arc=(i,y,z)=>{const r=i/12-1;return v(.199*r,y-.174*r*r,z+.029*r*r)};
  for(const [y,z,r,m] of [[1.838,-.536,.025,tan],[1.848,-.549,.007,brass],[1.796,-.558,.013,dark],[1.775,-.558,.004,thread]]){
    cord(Array.from({length:25},(_,j)=>arc(j,y,z)),r,m,24)
  }
  function select(on){
    if(kit.visible===on)return;
    kit.visible=on;
    for(const [o,b,g]of trappings)o.geometry=on?g:b;
    if(origIron)for(const o of origIron.children.slice(0,2))o.position.z=on?.084:0
  }

  let stretch=0;
  function alterStirrup(s,len){
    if(!stretch&&!len)return;
    stretch=len;
    for(const [p,a]of webbing){
      for(let i=0;i<p.count;i++){
        const off=i*3,x=a[off],y=a[off+1],w=x*s>0?len*(1-smooth(y,1.155,1.443)):0;
        p.setXY(i,x+.18*w*s,y-w)
      }
      p.needsUpdate=true
    }
  }

  function world(p,x,y,z,out=v()){
    const c=cos(p.dir),s=sin(p.dir);
    return out.set(p.x-c*x+s*z,p.y+y,p.z-s*x-c*z)
  }
  function height(p,x,z){
    world(p,x,0,z,point);
    const h=nav.floor(point.x,point.z,p.y)-p.y;
    return max(-.18,min(.24,h))
  }
  // Choose the shoulder nearest the player. Pass the tip of the muzzle
  // before approaching the stirrup, even when starting directly ahead.
  function begin(p,from){
    const c=cos(p.dir),s=sin(p.dir),dx=from.x-p.x,dz=from.z-p.z;
    let x=-c*dx-s*dz,z=s*dx-c*dz;
    side=x<-.12?-1:1;
    if(abs(x)<.67){
      world(p,.82*side,0,-.55,point);
      if(!nav.clear(point.x,point.z,p.y,.23))side=-side
    }
    // At point-blank range an avatar can be inside the horse's hit box.
    // The cinematic cut starts on the nearest clear flank in that case.
    if(abs(x)<.57 && z>-1.18 && z<1.52)x=.65*side;
    const route=[v(x,0,z)],append=(x,z)=>{
      let q=v(x*side,0,z);if(route.at(-1).distanceTo(q)>.035)route.push(q)
    };
    if(z>1.45&&abs(x)<1.09)append(.85,min(z-.01,1.96));
    if(z>.48)append(max(.87,min(1.23,abs(x)*.51)),min(z-.06,.76));
    if(z< -1.14&&abs(x)<1)append(.86,max(z,-1.41));
    if(z>.05||abs(x)>1.42)append(.81,-.156);
    if(route.length===1&&route[0].distanceTo(v(.624*side,0,-.407))<.04){route[0].z+=.075;route.push(v(.624*side,0,-.407))}
    else append(.624,-.407);
    path=new T.CatmullRomCurve3(route,false,'centripetal');
    len=path.getLength();walk=max(1.75,min(2.57,.21+len/2.36));span=walk+period;
    initial=atan2(-x,-z);last=-.001;walkMark=0;frame=null;
    return span
  }
  // An arc-length profile with constant middle velocity and short toe-off and braking ramps.
  function gait(u){
    const d=.16;
    if(u<d)return u*u/(2*d*(1-d));
    if(u>1-d)return 1-(1-u)*(1-u)/(2*d*(1-d));
    return (u-d*.5)/(1-d)
  }

  const claspPoint=v(),sole=v();
  function sample(left){
    const elapsed=span-left,t=elapsed-walk,u=clip(elapsed/walk),dist=gait(u);
    path.getPointAt(dist,positive);
    path.getTangentAt(dist,result);
    const heading=turn(initial,atan2(result.x,result.z),smooth(u,0,.21));
    const pivot=turn(heading,-side*.81,smooth(u,.65,1))*(1-smooth(t,.87,2.73))
      -side*.086*peak(t,.67,.37)+side*.066*peak(t,3.16,.44);
    const rise=smooth(t,1.04,2.287),swing=smooth(t,2.026,3.39),settle=smooth(t,3.13,3.85);
    const pull=smooth(t,1.001,2.162);
    const stride=.009*peak(t,.13,.18)+.002*peak(t,.771,.27)+.014*peak(t,1.67,.36);
    const brace=side*(1-.015*smooth(t,.12,.92)-.341*rise-.644*smooth(t,1.771,3.594));
    return {elapsed,t,u,dist,raise:rise,over:swing,settle,pivot,side,
      x:positive.x*brace*side+side*(stride-.021*peak(t,3.481,.256)),
      z:mix(positive.z,B,smooth(t,.871,3.103))-.154*hump(t,.27,.697,1.053,1.423)-.039*peak(t,1.484,.529)+.023*peak(t,3.576,.464),
      pace:len/walk/(1-.16)*min(1,u/.16,(1-u)/.16),
      crouch:.017*peak(t,.72,.195)-.057*peak(t,1.118,.187),
      boost:.077*hump(t,1.25,2.17,3.003,3.633)-.035*peak(t,3.604,.139)+.012*peak(t,3.803,.131),
      clasp:hump(t,-.459,.296,1.913,2.506),
      fold:smooth(t,.249,2.21),bend:.086*hump(t,-.174,.377,2.147,3.454)+.186*peak(t,1.333,.478)+.09*peak(t,3.59,.32),
      wrist:claspPoint,boot:sole,pull
    }
  }
  let pace=0,phase=0,cycle=0,velocity=0,inSaddle=false;
  fitMovingReins(horse.g);
  const baseHorse=horse.pose;
  horse.pose=function(dt,speed,time,options){
    // 原马匹的足迹和落蹄相位保持原样。骑乘者随马背起伏产生反向缓冲。
    const y=horse.body.position.y;
    const out=baseHorse.call(horse,dt,speed,time,options);
    pace=clip(abs(speed)/6.4);
    const dur=min(.09,max(0,dt));
    const pulse=(horse.body.position.y-y)/max(dur,.016);
    velocity=mix(velocity,max(-1,min(1,pulse)),1-exp(-16*dur));
    cycle=mix(cycle,velocity,1-exp(-8*dur));
    phase+=(4.817+pace*7.4)*dur;
    return out
  };
  function reset(){
    frame=contacts=null;path=null;select(false);data.pillion=null;front.pillion=null;inSaddle=false
  }
  function step(p,left,dt){
    frame=sample(left);const f=frame,t=f.t;
    const mark=Math.floor((f.dist*len+.09)/.725);
    if(mark>walkMark&&t<.08){walkMark=mark;sound.play('step',side*.21)}
    if(last<1.038&&t>=1.038)sound.play('step',side*.33);
    if(last<3.587&&t>=3.587)sound.hoof(.32);
    last=t;
    const speed=2.3*smooth(t,4.183,5.25);
    if(speed<.002||dt<=0)return;
    const x=p.x+sin(p.dir)*speed*dt,z=p.z-cos(p.dir)*speed*dt;
    if(nav.clear(x,z,p.y,.4)){
      const y=nav.floor(x,z,p.y);
      if(abs(y-p.y)<.18){p.x=x;p.z=z;p.y=y;p.speed=speed}
    }
  }

  function view(cam,p,left){
    const f=frame||sample(left),u=smooth(f.elapsed/span),take=smooth(f.u),wide=min(1,max(.42,cam.aspect));
    const centreX=mix(.48*f.x,.20*side,take),centreZ=mix((f.z<0 ? .5 : .20)*f.z,.12,take);
    const centreY=1.33+.195*smooth(f.t,-.14,2.45);
    const sweep=mix(.97,1.63,u),radius=mix(6.02,4.92,smooth(f.elapsed/span,.06,.76))+.45*smooth(f.t,3.7,5.25)
      +1.46*smooth(hypot(f.x,f.z),1.8,3.8)*(1-take);
    world(p,centreX,centreY,centreZ,anchor);
    world(p,centreX+side*sin(sweep)*radius,1.46-.34*sin(PI*u)+.11*u,centreZ-cos(sweep)*radius,eye);
    const delta=eye.sub(anchor),distance=delta.length();
    const limit=nav.cameraReach(anchor,point.copy(delta).add(anchor));
    const actual=max(.45,min(distance,limit));
    cam.position.copy(anchor).addScaledVector(delta,actual/distance);
    // The mounted pair can come off on a bank much steeper than the horse
    // itself can stand on. cameraReach only includes walls, not the hillside.
    for(let j=1;j<=8;j++){
      const f=j/8;
      point.copy(anchor).lerp(cam.position,f);
      const y=nav.floor(point.x,point.z,p.y);
      if(Number.isFinite(y)&&y+.32>point.y)cam.position.y+=(y+.32-point.y)/f
    }
    cam.lookAt(anchor);
    const lens=2*180/PI*Math.atan(Math.tan((42-4*u)*PI/360)/wide*min(1.56,distance/actual));
    cam.fov=lens;cam.userData.lens=lens;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
  }

  const hold=front.storyHold,grip=front.storyGrip,down=v(0,-1,0),contact=new T.Quaternion(),up=v(0,1,0);
  const foot=front.storyFoot;
  const handRot=new T.Quaternion(),euler=new T.Euler();
  function local(dst,x,y,z){
    const q=contacts,a=q.pivot,c=cos(a),s=sin(a),dx=x-q.x,dz=z-q.z;
    return dst.set(c*dx-s*dz,y-q.base,s*dx+c*dz)
  }
  function target(arm,dst,w){
    result.subVectors(dst,arm.shoulder).clampLength(.041,.561).add(arm.shoulder);
    arm.wrist.lerp(result,w)
  }
  function clasp(driver,obj,hand,support,i,w){
    const finger=support.tools[i]?.mesh?.morphTargetInfluences;
    const clench=smooth(frame.t,.214,.442)*(1-smooth(frame.t,1.942,2.277));
    if(finger){finger[3]=mix(finger[3],.12-.101*clench,w);finger[4]=mix(finger[4],.087+.509*clench,w)}
    else if(w>.55)hand.userData.grasp?.(2);
    const a=frame.pull,tw=1.37-.105*a,tilt=.083+.26*a;
    handRot.setFromEuler(euler.set(-.076+.154*a,side*(tw+(driver?-.72:.72)),side*(driver?tilt:PI+tilt),'YXZ'));
    obj.getWorldQuaternion(contact).invert();
    horse.g.getWorldQuaternion(rot);
    contact.multiply(rot).multiply(handRot);
    hand.quaternion.slerp(contact,w)
  }
  function wristAt(driver,limb,pole){
    const f=frame,t=f.t,gap=1-smooth(t,.017,.266),sign=driver?1:-1;
    const m=f.wrist;
    const x=m.x+side*sign*(.021+.011*f.pull),y=m.y+sign*(.077-.004*f.pull+.074*gap),z=m.z+sign*(-.018+.049*f.pull);
    if(driver)positive.set(x,y-f.seat+.98,z-S);
    else local(positive,x,y,z);
    target(limb,positive,f.clasp);
    if(driver)pole.lerp(result.set(side*.95,-.47,-.11),f.clasp);
    else pole.lerp(result.set(side*.791,-.513,-.27),f.clasp)
  }
  // A single point on the saddle ties the loose wrist, the hand that
  // catches it and the belt together, including while the horse shifts.
  const wrist=v();
  function brace(driver,arm,pole,belt){
    const take=smooth(belt,.03,.37),draw=smooth(belt,.39,.86);
    const jitter=(1-draw)*mood.tremor;
    wrist.set(-.363+.115*draw+2*jitter,.055+.094*draw+jitter,.003+.057*draw);
    if(driver){
      wrist.x-=.073+.043*sin(take*PI);
      wrist.y+=.065+.103*sin(take*PI)+.98;
      wrist.z+=.093-S;
      target(arm,wrist,take);
      pole.lerp(result.set(-.56,.09,.92),take)
    }else{
      local(positive,wrist.x,wrist.y,wrist.z);
      target(arm,positive,1);
      pole.set(-.83,-.62,-.45)
    }
  }
  function braceGrip(driver,hand,support,i,belt){
    const take=smooth(belt,.03,.37),lock=smooth(belt,.26,.47);
    const fingers=support.tools[i]?.mesh?.morphTargetInfluences;
    if(fingers){
      fingers.fill(0);fingers[4]=driver?.63*lock:.16+.65*smooth(belt,.42,.92)
    }else hand.userData.grasp?.(lock>.5?2:0);
    if(driver)positive.set(.164,-.714,-1);
    else positive.set(.19,-.43+.397*lock,1);
    hand.quaternion.slerp(contact.setFromUnitVectors(down,positive.normalize()),driver?take:1)
  }
  // A passenger usually holds on with both hands. As the rider
  // raises an elbow, the inside hand drops to the saddle. The
  // outside hand stays in contact with his belt.
  function atSkirt(s){
    const aim=front.pillion?.sight;
    if(!aim||frame||!inSaddle||mood?.guard||mood?.bridging||mood?.belt!=null||
       mood?.reaching||mood?.point||mood?.reload)return 0;
    return smooth(s*aim.twist,.19,1.04)
  }
  front.storyHold=(s,arm,pole)=>{
    if(!frame){
      hold?.(s,arm,pole);
      const pocket=atSkirt(s);
      if(pocket)pole.lerp(result.set(s*.92,-.95,-.29),pocket);
      else if(s>0&&front.pillion?.sight){
        const seat=front.pillion.sight;
        const across=smooth(-seat.face,1.12,2.12)*seat.raise;
        if(across)pole.lerp(result.set(-1,-.66,.51),across)
      }
      if(mood?.belt!=null&&s===-1)return brace(true,arm,pole,mood.belt);
      if(mood?.bridging&&mood.bend>0&&s===1){
        arm.wrist.lerp(result.set(.182,1.579,-.238),Math.min(1,mood.bend));
        pole.lerp(result.set(.77,-.46,-.68),Math.min(1,mood.bend))
      }else if(mood?.guard&&s===-(Math.sign(mood.side)||-1)){
        arm.wrist.lerp(result.set(.27*s,1.14,-.145),mood.weak?.94:.69)
      }
      return
    }
    // 摘下一手的缰绳，不再把持枪动作带进扶人上马的镜头。
    const weight=hump(frame.t,-.671,.01,2.165,3.327);
    if(s===side){
      arm.wrist.lerp(result.set(.341*s,1.17,.055),weight);
      wristAt(true,arm,pole)
    }else arm.wrist.lerp(result.set(-.092*side,1.189,.333),weight)
  };
  front.storyGrip=(s,hand,support,i)=>{
    if(!frame&&mood?.belt!=null&&s===-1)return braceGrip(true,hand,support,i,mood.belt);
    if(!frame&&mood?.bridging&&mood.bend>0&&s===1){
      positive.set(.131,-.42,-.858).normalize();hand.quaternion.slerp(contact.setFromUnitVectors(down,positive),Math.min(1,mood.bend));return
    }
    if(!frame)return grip?.(s,hand,support,i);
    if(s===side&&frame.clasp)clasp(true,rider.g,hand,support,i,frame.clasp)
  };
  front.storyFoot=(s,leg,pole)=>{
    foot?.(s,leg,pole);if(!inSaddle)return;
    leg.foot.set(.362*s,.369,-.003);
    leg.roll=-.069;leg.yaw=s*.234
  };
  data.storyFoot=(s,leg,pole)=>{
    const f=contacts;if(!f)return;legs[s+1]=leg;
    const t=f.t,near=s===side,latch=smooth(t,-.34,.015);
    if(!latch)return;
    const low=near?.225*(1-smooth(t,1.2,2.12)):0;
    const stirrup=f.seat-.649-low;
    if(f.step&&near){
      const a=f.step,plant=smooth(t,.22,1.04),away=smooth(t,2.14,2.98);
      const x=side*mix(mix(.892,.77,plant),.385,away);
      const y=mix(mix(f.heel+.087,a.back+.087,plant)+.127*sin(PI*plant),f.seat-.649,away);
      const z=mix(a.z-.427+.49*plant,-.27,away);
      local(positive,x,y+.147*sin(PI*away),z);
      leg.roll=mix(leg.roll,-.186*sin(PI*plant)-.072*away,latch);
      leg.yaw=mix(leg.yaw,(.69*(1-away)+.22*away)*s,latch)
    }else if(near){
      // 踩镫时先抬膝，靴尖从铜环后方穿入，脚掌固定在踏板上。
      const bend=smooth(t,.36,1.044),slip=smooth(t,.827,1.094);
      const x=side*(mix(.72,.385,bend)+.18*low),y=mix(f.heel+.087,stirrup,smooth(t,.36,.954))+.025*peak(t,.881,.135);
      const z=mix(-.218,-.411,smooth(t,.321,.746))+.142*slip;
      local(positive,x,y,z);
      f.boot.set(x,y-.087,z+.074);
      leg.roll=mix(leg.roll,.026-.102*bend-.255*sin(bend*PI),latch);
      leg.yaw=mix(leg.yaw,.26*bend*s,latch)
    }else{
      // 右脚从地面蹬离，在马臀和后鞍桥上方划弧，之后再落入对侧马镫。
      const spring=smooth(t,1.241,2.679),swing=smooth(t,2.369,3.19),drop=smooth(t,2.917,3.536);
      const x=side*((f.step?mix(1.132,.587,spring):.587)+.035*peak(t,1.826,.375)-.065*spring-.981*swing+.077*drop);
      const y=mix(f.heel+.087,f.seat+.081,spring)+.039*sin(PI*swing)-.73*drop-.112*peak(t,2.298,.241);
      const z=(f.step?mix(f.step.z-.604,-.556,spring):-.556)-.449*smooth(t,1.25,2.376)-.083*peak(t,2.626,.291)+.736*smooth(t,2.895,3.603);
      local(positive,x,y,z);
      leg.roll=mix(leg.roll,1.46*hump(t,1.173,1.916,2.898,3.532)-.076*drop,latch);
      leg.yaw=mix(leg.yaw,s*(.09+.236*sin(PI*swing)+.17*drop),latch)
    }
    positive.sub(leg.hip).clampLength(.071,t<.137?.835:.856).add(leg.hip);
    leg.foot.lerp(positive,latch);
    knee.set(s*mix(.74,1.31,f.fold),near?.06:-.15,.95);
    if(near){
      // 以马体为膝关节参考框架，侧抬腿不受躯干回旋影响。
      const abduction=hump(t,.032,.312,1.075,1.754);
      const x=side*.813,z=.912,y=.201;
      const c=cos(f.pivot),s0=sin(f.pivot);
      knee.lerp(result.set(c*x-s0*z,y,s0*x+c*z),abduction)
    }else{
      const at=hump(t,1.182,1.897,2.953,3.373);
      const a=PI*smooth(t,1.838,2.731);
      knee.lerp(result.set(side*1.288*cos(a),1.121*sin(a)-.42,.126),at)
    }
    pole.lerp(knee,latch)
  };
  data.storyHold=(s,arm,pole)=>{
    const f=contacts;
    if(!f){
      if(mood?.offered&&s===1)arm.wrist.lerp(result.set(.11,1.18,.56),.93*mood.offered);
      if(mood?.support&&s===mood.armSide)arm.wrist.lerp(result.set(.38*s,1.39,.17),.92);
      return
    }
    if(!frame&&mood?.belt!=null&&s===-1)return brace(false,arm,pole,mood.belt);
    const t=f.t,near=s===side,lock=smooth(t,near?1.981:-.274,near?2.723:.482);
    const slide=near?smooth(t,1.98,2.956):smooth(t,1.754,3.363);
    // 近手离开顺子的掌心后扶腰。远手从后鞍过渡到顺子腰带侧面。
    local(positive,mix(side*(near?.346:.233),s*.198,slide),
          f.seat+mix(near?.316:-.045,.214+.012*sin(phase*.54)+.023*s,slide)+(!near?.142*sin(PI*slide):0),
          mix(near?-.101:-.527,.112+.027*s+.031*pace,slide));
    if(f.step){
      // One palm on the cantle while the other reaches for the pommel.
      const grab=hump(t,-.654,.547,2.79,3.69);
      const hand=point;
      const slide=smooth(t,1.22,2.49);
      local(hand,side*(near?.223:.189),f.seat+(near?.096:.084),
        near?mix(-.135,.19,slide):mix(-.528,-.017,slide));
      positive.lerp(hand,grab);
      target(arm,positive,max(lock,grab))
    }else target(arm,positive,lock);
    if(!frame&&mood){
      const reaching=mood.reaching&&s===1,point=Math.max(0,-mood.point*s);
      const w=sin(PI*mood.reload);
      arm.wrist.x+=mood.tremor+.045*s*(1-mood.clasp)+.16*s*mood.slack;
      arm.wrist.y+=mood.cough+.058*mood.clasp-.1*mood.slack;
      if(point||w||reaching)arm.wrist.lerp(result.set(.28*s,1.49+.12*point,reaching?.27:.66),reaching?.92:Math.max(point,w)*.91)
    }
    if(near&&frame?.clasp)wristAt(false,arm,pole);
    pole.lerp(result.set(s*.926,-.539,-.57),slide);
    const pocket=atSkirt(s);
    if(pocket){
      arm.wrist.lerp(result.set(s*.181,1.064,.212),pocket);
      pole.lerp(result.set(s*.31,-.62,-.91),pocket)
    }
  };
  data.storyGrip=(s,hand,support,i)=>{
    const f=contacts;if(!f)return;
    if(!frame&&mood?.belt!=null&&s===-1)return braceGrip(false,hand,support,i,mood.belt);
    const d=f.t,near=s===side,w=smooth(d,near?2.118:-.138,near?2.81:.322);
    if(w){
      const finger=support.tools[i]?.mesh?.morphTargetInfluences;
      if(finger)finger[4]=mix(finger[4],.346,w);
      const brace=near?1:smooth(d,1.674,3.45);
      positive.set(-.17*side,-.96,.032).lerp(result.set(-.55*s,-.12,.87),brace).normalize().applyAxisAngle(up,-f.pivot);
      const pocket=atSkirt(s);
      if(pocket){
        positive.lerp(result.set(-.27*s,-.83,.39),pocket).normalize();
        if(finger)finger[4]=mix(finger[4],.69,pocket)
      }
      contact.setFromUnitVectors(down,positive);hand.quaternion.slerp(contact,w)
    }
    if(near&&frame&&frame.clasp)clasp(false,body,hand,support,i,frame.clasp)
  };

  // 原有骑装把大腿收窄在衣摆内。跨鞍时暂时把裤筒还原到完整厚度，
  // 按髋、膝、踝建立旋转截面，防止膝盖高于腰带时出现锥状穿插。
  const legs=[],rings=[v(),v(),v(),v(),v(),v(),v()],ringZ=v(0,0,1);
  function legVolume(s,mesh,f){
    const joint=legs[s+1],geo=mesh?.geometry,p=geo?.attributes.position;
    if(!joint||p?.count!==1485)return;
    const [a,b,h,x,z,c,seed]=rings;
    const {foot,knee,hip}=joint,t=f.t,near=s===side;
    const w=near?hump(t,.118,.248,1.918,2.234):hump(t,.125,.286,3.288,3.662);
    if(w<=0)return;
    a.subVectors(knee,foot).normalize();b.subVectors(hip,knee).normalize();
    for(let j=0;j<=44;j++){
      const u=j/44;
      h.lerpVectors(a,b,smooth(u,.378,.659)).normalize();
      x.set(1,0,0).addScaledVector(h,-h.x);
      if(x.lengthSq()<.03)x.set(0,0,1).addScaledVector(h,-h.z);
      x.normalize();z.crossVectors(x,h).normalize();
      if(u<.52)c.lerpVectors(foot,knee,u/.52);
      else c.lerpVectors(knee,hip,(u-.52)/.48);
      const alpha=smooth(u,.016,.16)*w;
      for(let k=0;k<=32;k++){
        const idx=j*33+k,theta=2*PI*k/32,ripple=.0035*sin(58*u+2*cos(theta*3))+.0015*cos(5*theta+29*u);
        const width=.052+.028*smooth(u,.1,.3)-.012*peak(u,.492,.069)+.014*smooth(u,.59,.88)+ripple;
        const covered=near?hump(t,.202,.402,1.91,2.168):hump(t,1.474,1.834,3.34,3.76);
        const size=width*(1-.17*smooth(u,.76,.99))*(1-.71*covered*smooth(u,.405,.815));
        seed.copy(c);seed.y-=.042*covered*smooth(u,.462,.743);seed.addScaledVector(x,sin(theta)*size).addScaledVector(z,cos(theta)*size*1.084);
        p.setXYZ(idx,mix(p.getX(idx),seed.x,alpha),mix(p.getY(idx),seed.y,alpha),mix(p.getZ(idx),seed.z,alpha))
      }
    }
    p.needsUpdate=true;geo.computeVertexNormals()
  }
  function train(f){
    drape(legs[2],1,f.t);drape(legs[0],-1,f.t);
    legVolume(1,body.children[6],f);legVolume(-1,body.children[2],f);
  }
  function drape(leg,s,t){
    const robe=body.children[0]?.geometry,p=robe?.attributes.position;
    if(!leg||p?.count!==4526)return;
    const near=s===side,waist=leg.hip,hinge=leg.knee;
    const active=near?hump(t,.17,.449,1.511,1.919):hump(t,1.489,2.066,3.076,3.458);
    if(!active)return;
    const dx=hinge.x-waist.x,dz=hinge.z-waist.z,n=hypot(dx,dz);
    const a=atan2(hinge.x,hinge.z),nx=sin(a),nz=cos(a),span=hypot(hinge.x,hinge.z);
    const weight=active*smooth(n,.052,.193);
    if(!weight)return;
    for(let j=0;j<=36;j++){
      const u=1-j/36,over=smooth(u,.031,.729),lower=smooth(u,.683,1);
      for(let k=0;k<=72;k++){
        const idx=j*73+k,A=k*PI/36-PI,off=atan2(sin(A-a),cos(A-a));
        const w=weight*(1-smooth(abs(off),near?.43:.191,near?1.02:.666))*smooth(u,.015,.34);
        if(w<.0001)continue;
        const x=p.getX(idx),y=p.getY(idx),z=p.getZ(idx);
        const wr=.008*sin(11*A+.96*sin(4*u)+.49*t)+.005*cos(17*A+2.75*u)+.003*cos(42*off+3*u);
        const centre=mix(.169,near?span+.056:span*.734,over);
        const radial=centre-.112*off*off+.047*sin(u*PI)-.048*lower+wr;
        const tangent=sin(off*1.62)*(.147+.039*over);
        const h=hinge.y+(near?.092:.132)+.014*sin(PI*u)-.071*off*off;
        const y0=mix(waist.y+.082,h,smooth(u,.019,.594))-.031*over-(near?.214:.222)*lower+.016*sin(6*A+2.33*u)*lower;
        p.setXYZ(idx,mix(x,nx*radial+nz*tangent,w),mix(y,y0+wr*.5,w),mix(z,nz*radial-nx*tangent,w))
      }
    }
    p.needsUpdate=true;robe.computeVertexNormals()
  }

  // 两根缰绳在顺子松手前并到右手，再随左手回位。沿原来 19 个截面变形，
  // 保留原件的黄铜衔铁、材质、圆角和法线，无需另建重叠的模型。
  const strings=[horse.body.getObjectByName('御马 · 活缰'),horse.body.getObjectByName('缰绳')].filter(Boolean);
  const knot=v(),offset=v(),wind=v(),targetRein=v(),knot0=v();
  function rideReins(t){
    const w=hump(t,-1.069,-.447,2.714,3.293);
    const worldPoint=(s,a)=>{
      const hand=rider.g.children[s>0?7:3];if(!hand)return false;
      a.set(-s*.016,-.072,.004);
      horse.body.worldToLocal(hand.localToWorld(a));
      return true
    };
    if(!worldPoint(-side,knot0))return;
    for(const o of strings){
      const g=o.geometry,p=g?.attributes.position;
      if(!o.visible||p?.count!==228)continue;
      for(const sign of [-1,1]){
        const base=sign>0?114:0;
        if(sign===side&&worldPoint(side,knot)){
          knot.lerp(knot0,w);
          knot.x+=w*side*.014
        }else knot.copy(knot0);
        offset.set(0,0,0);
        for(let i=0;i<6;i++)offset.add(targetRein.fromBufferAttribute(p,base+108+i));
        offset.multiplyScalar(-1/6).add(knot);
        for(let k=1;k<=18;k++){
          const u=k/18,b=smooth(u,.151,1);
          wind.copy(offset).multiplyScalar(b);
          wind.y+=sin(PI*u)*(.014+.071*b*w);
          wind.x+=sign*.022*sin(PI*u)*b;
          for(let i=0;i<6;i++){
            const idx=base+6*k+i;
            targetRein.fromBufferAttribute(p,idx).add(wind);
            p.setXYZ(idx,targetRein.x,targetRein.y,targetRein.z)
          }
        }
      }
      p.needsUpdate=true;g.computeVertexNormals()
    }
  }

  // 以鞍面而非地面作坐标基准。前后骑手都跟随转弯和马背起伏，再叠加各自的平衡动作。
  const riderPose=rider.pose,passengerPose=passenger.pose;
  const seated={t:period,pivot:0,fold:1,x:0,z:B,seat:0,base:rideY-.98,heel:0,boot:sole};
  const seatAnchor=v(),pelvis=v(),back=v();
  function place(o,z,y,rise,x=0){
    seatAnchor.set(x,y,z).applyQuaternion(horse.g.quaternion).add(horse.g.position);
    pelvis.set(0,rise,0).applyQuaternion(o.quaternion);
    o.position.copy(seatAnchor).sub(pelvis)
  }
  function lead(t){
    const q=pace*cycle;
    return {lean:.092+.247*pace+.05*pace*sin(phase-.46)-.102*q+.021*sin(t*2.16),
      bank:.052*pace*sin(.5*phase+.37)+.008*sin(1.69*t),twist:.043*pace*sin(.5*phase-.71)}
  }
  function follow(t){
    return {fold:1,lean:.233+.163*pace+.062*pace*sin(phase-1.48)-.12*pace*cycle+.035*sin(2.45*t),
      bank:.057*pace*sin(.5*phase-.59)+.009*sin(1.353*t),twist:.04*pace*sin(.5*phase-.97),
      lower:.116+.075*pace+.041*sin(2.82*t)}
  }
  rider.pose=function(o){
    if(!inSaddle)return riderPose.call(rider,o);
    const f=frame,clock=o.time||0,t=f?.t??6;
    place(rider.g,S,horse.saddleY,.98);
    const d=lead(clock);d.lean+=.46*(o.duck||0);
    let look=o.look||0,lower=(o.lower||0)-.08*pace+.046*pace*cos(phase);
    if(f){
      const reach=hump(t,-.943,.173,1.09,2.36),strain=peak(t,1.474,.462);
      const turn=hump(t,-1.265,-.282,1.687,2.93);
      d.lean+=-.199*reach-.13*strain+.249*peak(t,3.585,.388)-.095*peak(t,2.068,.328)+.236*hump(t,1.997,2.613,2.937,3.556)+.141*peak(t,4.44,.348);
      d.twist+=side*(.749*reach+.45*strain+.162*peak(t,2.35,.513));
      d.bank+=side*(.296*reach+.055*strain-.105*peak(t,2.316,.462));
      look=mix(look,side*(1.21-.336*peak(t,2.407,.43)),turn);
      lower+=.604*hump(t,-.936,.278,1.082,2.206)+.162*peak(t,3.699,.295)
    }
    if(!f&&mood?.guard){
      d.twist-=(mood.bridging?.88:.47)*mood.side;
      d.bank-=(mood.bridging?.497:.28)*mood.side
    }
    if(!f&&mood?.belt!=null){
      const grasp=smooth(mood.belt,.013,.32);
      d.twist-=.41*grasp;d.bank-=.144*grasp
    }
    if(!f&&o.aimSeat&&!mood?.guard){
      d.twist+=o.aimSeat.twist;d.bank+=o.aimSeat.bank;d.lean+=o.aimSeat.lean;d.sight=o.aimSeat
    }
    front.pillion=d;
    const out=riderPose.call(rider,{...o,look,lower});
    if(f){
      const turn=hump(t,-1.002,.055,1.707,2.847);
      rider.head.rotation.y+=side*(.309*turn+.112*peak(t,2.27,.42)-.126*peak(t,3.58,.43));
      rider.head.rotation.x+=.07*turn+.109*peak(t,1.217,.23)-.127*peak(t,2.084,.367);
      rider.head.rotation.z-=side*(.107*turn-.074*peak(t,1.909,.354))
      rideReins(t)
    }
    return out
  };
  const crown=passenger.root.getObjectByName('夏朝冠 · 朱纬金顶')?.parent;
  passenger.pose=function(o){
    contacts=frame||(o?.ride?seated:null);
    // A close view on foot must not inherit the previous saddle fold
    // of the robe or its leg constraints.
    if(!contacts)data.pillion=null;
    if(!frame&&o?.ride&&inSaddle){
      place(passenger.root,B,horse.saddleY+rideY,0);
      data.pillion=follow(o.time||0);data.pillion.lean+=.41*(o.duck||0);data.pillion.lower+=.15*(o.duck||0)
    }
    if(!frame&&o?.ride&&inSaddle&&mood){
      data.pillion.lean+=.18*(1-mood.strength)+mood.cough+(mood.weak?.24:0);
      if(mood.reaching){data.pillion.bank+=.28;data.pillion.lean+=.21}
      if(mood.bridging)data.pillion.bank+=.31*mood.side;
      data.pillion.bank+=mood.tremor*4+.23*mood.slack;
      data.pillion.lower+=.12*mood.slack
    }
    const out=passengerPose.call(passenger,o);
    if(!frame&&inSaddle&&o?.ride)dressBraid();
    if(frame)train(frame);
    if(crown&&o?.ride){
      crown.rotation.x+=.049*pace*sin(phase-1.738);
      crown.rotation.z+=.064*pace*cos(.5*phase-.35)
    }
    if(frame&&crown){
      const t=frame.t;
      crown.rotation.x+=-.319*hump(t,-.87,-.053,.369,.869)+.173*peak(t,.957,.275)-.115*peak(t,2.176,.327)+.107*peak(t,3.697,.16);
      crown.rotation.y+=side*(.398*hump(t,-1.239,-.246,.159,.94)-.278*hump(t,1.638,2.193,3.06,3.933));
      crown.rotation.z+=side*(.102*peak(t,1.791,.418)-.085*peak(t,3.271,.347))
    }
    return out
  };
  function load(active,inScene){
    select(!!inScene);inSaddle=!!inScene;
    if(!active||!frame){alterStirrup(0,0);front.pillion=null;return}
    const f=frame,t=f.t;
    const carry=.016*hump(t,.863,1.205,1.3,2.308)+.027*peak(t,3.645,.172)-.009*peak(t,3.871,.151);
    horse.body.position.y-=carry;
    horse.head.rotation.y+=side*(.132*hump(t,-.406,.384,.527,2.114)-.061*peak(t,3.724,.409));
    horse.neck.rotation.x+=.026*peak(t,1.26,.35)+.041*peak(t,3.692,.248);
    f.seat=horse.saddleY;
    alterStirrup(side,.225*(1-smooth(t,1.2,2.12)))
    const pull=f.pull,tense=peak(t,1.089,.202);
    f.wrist.set(side*(.461-.148*pull+.02*tense),f.seat+.075+.385*pull-.048*tense-.014*sin(t*4.79),
      -.121+.12*pull-.028*tense)
  }
  function pose(p,seat,time){
    const f=frame,t=f.t;
    f.seat=seat-p.y;
    if(!f.step)f.heel=height(p,.646*side,-.411);
    const ground=height(p,f.x,f.z);
    const riding=t>=.137;
    const y=mix(ground,f.seat-.88+rideY,f.raise)+f.crouch+f.boost;
    f.base=y-(riding?.1:0);
    world(p,f.x,y+.88*f.raise,f.z,passenger.root.position);
    passenger.root.rotation.y=PI-p.dir+f.pivot;
    const weight=smooth(t,2.874,3.741),d=follow(time);
    data.pillion={fold:f.fold,lean:f.bend+d.lean*weight+.496*peak(t,2.547,.616)+.206*peak(t,3.686,.254)+.104*peak(t,4.633,.281),twist:side*(-.179*f.clasp+.169*peak(t,2.477,.583))+d.twist*weight,
      bank:-side*(.166*hump(t,1.021,1.675,2.252,3.396)+.08*peak(t,3.359,.292))+d.bank*weight,
      lower:.184*hump(t,.077,.513,1.677,2.472)+.162*peak(t,3.729,.289)+.213*peak(t,2.516,.475)+d.lower*weight};
    passenger.pose({time,move:min(1.24,f.pace/2.27),ride:riding,mount:f.raise})
  }
  // In the field Shunzi stays on the ground. Move the existing passenger
  // rig over his back first, using the same saddle, coat and far leg as in
  // the mounting rehearsal. The pose is a function of held progress, so a
  // pause on the weight-bearing foot never steps through his shoulders.
  const settleOnBack=u=>hump(u,.38,.49,.62,.76);
  function kneel(cam,p,a,u,wide,steady){
    const x=.54*a.side,z=a.z*.53,press=steady?0:settleOnBack(u);
    const rise=smooth(u,.40,.72),y=.933+.458*rise-.081*press;
    world(p,x,y,z,anchor);
    if(!a.lens){
      let best=0;
      for(const [dx,dz] of [[3.82,1.29],[4.03,.18],[3.14,2.42],[3.9,-1.23],[3.1,-2.69],[2.34,3.12]]){
        world(p,x+dx*a.side,1.53,z+dz,eye);
        const score=min(4,storyMountRoom(nav,anchor,eye));
        if(!a.lens||score>best){best=score;a.lens=[dx,dz]}
        if(score>=3.87)break
      }
    }
    const [dx,dz]=a.lens;
    world(p,x+dx*a.side,1.49+.46*wide-.245*press,z+dz-.25*rise,eye);
    const dist=eye.distanceTo(anchor),room=max(.39,min(dist,storyMountRoom(nav,anchor,eye)-.084));
    cam.position.copy(anchor).lerp(eye,room/dist);
    cam.lookAt(anchor);
    const vfov=cam.aspect<1?max(54,42/max(.53,cam.aspect)):43+wide*6;
    cam.userData.lens=cam.fov=min(92,vfov+max(0,3.94-room)*13);
    cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
  }
  function prop(p,a,u,appeal,pose){
    const weight=settleOnBack(u);
    const bend=hump(u,.013,.297,.813,1);
    const h=appeal.brace(a.edge,PI-p.dir,bend,weight,pose);
    a.back=a.edge.y-p.y+h;
    for(const [at,name] of [[.159,'rustle'],[.294,'step'],[.409,'step'],[.485,'breath'],[.83,'rustle']]){
      if((a.last||0)<at&&u>=at)sound.play(name,a.side*.23)
    }
    a.last=u
  }
  function footstool(p,a,u,time){
    side=a.side;
    const t=4.90*u-.95,shift=smooth(u,.341,.629),over=smooth(u,.524,.846);
    const lift=smooth(u,.432,.704),weight=settleOnBack(u);
    const z=mix(a.z-.53,B,smooth(u,.413,.751));
    const x=side*(.972-.455*shift-.517*over);
    select(true);
    frame={t,x,z,side,step:a,heel:height(p,side*1.05,a.z-.53),
      pivot:-side*(.742+.077*weight)*(1-over),
      raise:lift,fold:smooth(t,.078,2.26),clasp:0,pace:0,pull:0,
      crouch:-.039*weight,boost:.024*hump(t,1.31,2.28,2.82,3.724),
      bend:.286*hump(u,.06,.346,.605,.784),boot:sole};
    try{pose(p,p.y+horse.saddleY,time)}finally{frame=contacts=null}
  }
  return {begin,step,view,load,pose,kneel,prop,footstool,reset,respond(state){mood=state&&state.reload===undefined?{...restingHands,...state}:state},get span(){return span},get timing(){return frame},
    get riderShift(){return S},get passengerShift(){return B}}
}
