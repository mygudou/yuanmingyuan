// Two men leaving the stone share a path, not a target. Its bearing is
// continuous. The outside man covers the longer arc around a corner and
// their ankles can still stay planted at two different paving heights.
function gardenEastWalk(nav,streets,base,course=null){
 const {abs,sin,cos,atan2,PI,hypot,min,max}=Math;
 const seg=.05;
 const px=.282;
 const wrap=a=>atan2(sin(a),cos(a));
 const {x,z,y}=base.position,d0=base.rotation.y+PI;
 const start={x:x-.722*cos(d0)+.041*sin(d0-PI),z:z+.722*sin(d0)+.041*cos(d0-PI),dir:d0,y};
 // Start between the fallen guards and the stockade, curve around
 // its near edge, then pass the south side of the prints on the steps.
 function option(turn,run){
   let prev=start;
   const line=[prev];
   for(let i=1;i<=790;i++){
      let heading=d0;
      if(i*seg>run){
         if(prev.x<676)heading=1.622;
         else if(prev.x<691.8)heading=atan2(694-prev.x,1186.23-prev.z);
         else heading=atan2(713-prev.x,1204-prev.z)
      }
      const delta=min(seg/turn,max(-seg/turn,wrap(heading-prev.dir)));
      const dir=prev.dir+delta;
      const a=prev.x+seg*sin(dir-delta*.5),b=prev.z+seg*cos(dir-delta*.5);
      const h=nav.floor(a,b,prev.y);
      if(!(abs(h-prev.y)<.082&&nav.clear(a,b,h,.682)&&streets.free(a,b,.69)))break;
      let good=true;
      for(const side of [-.45,.45]){
        const r=nav.floor(a+side*cos(dir),b-side*sin(dir),h);
        if(!(abs(r-h)<.105)){good=false;break}
      }
      if(!good)break;
      prev={x:a,z:b,dir,y:h};line.push(prev)
   }
   return line
 }
 // The first five curves keep their order in portable saves. When
 // revisiting an existing mark there is no fresh choice of direction.
 const curves=[[1.96,.65],[1.73,.32],[2.23,.48],[2.46,1.47],[1.68,1.43]];
 let route=[],bend=0;
 for(let k=0;k<curves.length;k++){
    if(course!=null&&k!==course)continue;
    const steps=option(...curves[k]);
    if(steps.length>route.length){route=steps;bend=k}
    if(route.length>646)break
 }
 const stride=.356,count=Math.floor((route.length-1)*seg/stride)-2;
 if(count<9)return null;
 const end=count*stride;
 // Reuse the point for both a foot plant and a pair's centre of mass.
 function at(s,t,out){
   const i=max(0,min(s,end+.41))/seg,j=Math.floor(i),d=i-j;
   const a=route[j],b=route[j+1];
   const r=a.dir+d*(b.dir-a.dir);
   out.x=a.x+(b.x-a.x)*d+t*cos(r);
   out.z=a.z+(b.z-a.z)*d-t*sin(r);
   out.y=nav.floor(out.x,out.z,a.y);
   out.dir=r;
   return out
 }
 // Offsets from the gate in centimetres, whole metres and hundredths
 // of a radian. The last element is the number of completed footfalls.
 function stamp(n){
   return [Math.round((x-669)*100),Math.round(z-1184),Math.round(base.rotation.y*100),bend,min(n,count)]
 }
 return {at,count,stride,end,px,stamp}
}
// The actors are the same men that met palm to palm. Yang stays under
// the stone group, the guard under the scene's witness group. Work in
// world space for knee and wrist targets and return to each rig's own
// axes before posing it. Nothing here moves the player or the camera.
function makeGardenExit(T,nav,streets,pile,patient,q,guard,torso,foot){
 const road=gardenEastWalk(nav,streets,pile);
 if(!road)return;
 const {abs,cos,sin,atan2,hypot,min,max,PI}=Math;
 const cap=t=>min(1,max(0,t)),ramp=t=>{t=cap(t);return t*t*(3-2*t)};
 const {at,count,stride,end,px}=road;
 const vec=()=>new T.Vector3();
 const unit=vec().set(0,1,0);
 const {g,man,shade}=patient,body=guard.g;
 const mark=vec(),aim=vec(),temp=vec(),heel=vec(),knee=vec();
 const pivot=vec().set(0,.921,0);
 const pelvis=g.localToWorld(pivot.clone());
 const home=g.position.clone(),original=g.quaternion.clone();
 const shadow=shade.position.clone(),scaling=shade.scale.clone();
 const held=body.position.clone(),facing=q.dir;
 const mud=gardenSoleMarks(T,nav,body.parent,road);
 const start=at(0,0,{}),finish=at(end,0,{});
 const yaw=atan2(sin(start.dir-facing),cos(start.dir-facing));
 const stand=new T.Quaternion().setFromAxisAngle(unit,PI);
 const sprawl={lean:0,bank:0,twist:0,lower:0,fold:0};
 const a={h:man,r:1,t:sprawl},b={h:guard,r:-1,t:torso};
 const both=[a,b];
 let age=0,fold=0,grip=0,raise=0,pace=0,shift=0,d=0,halt=0,rest=false;
 let waiting=false,step=0,f=0,closed=false;
 let heard=0,word=0,brim=0,stamp=null;
 // A small exchange for a player who stays within earshot. There is
 // no quest flag, no hold on the scene, and no delayed line at the river.
 function beside(p,view,canTalk){
    if(closed||!age||age<6.1||d>17||word===2)return;
    const dx=beam.x-p.x,dz=beam.z-p.z,near=hypot(dx,dz);
    if(heard){
       if(age-heard>4.34){word=2;return}
       if(age-heard>1.95&&canTalk&&near<7.66){
          word=2;return '侍卫|脑袋上呢。扶好了。'
       }
    }else if(canTalk&&d>1.6&&near<5.86&&p.speed<2.52&&
       dx*sin(view)-dz*cos(view)>.42*near&&nav.line(p.x,p.z,beam.x,beam.z,.13,beam.y)){
       heard=age;word=1;
       return '杨九|哎，我帽子呢？'
    }
 }
 const root=vec(),edge={},plot={},beam={},place={},landing={},eye={};
 const rel=(v,o)=>v.copy(o).sub(root).applyQuaternion(back).divideScalar(actor.size);
 const back=new T.Quaternion();
 let actor;
 // Cache only the contact poses. All other cloth, hair and faces keep
 // using the game's walking rig, including the original cap and sash.
 for(const x of both){
    const h=x.h,m=h.g,init=m.userData;
    x.before={foot:init.storyFoot,hold:init.storyHold,torso:init.pillion};
    x.axes=new T.Quaternion();
    x.start=h.legs.map(l=>({
       wrist:m.localToWorld(l.wrist.clone()),foot:m.localToWorld(l.foot.clone()),
       yaw:l.yaw,roll:l.roll
    }));
    init.pillion=x.t;
    init.storyFoot=(s,l,pole)=>plant(x,s,l,pole);
    init.storyHold=(s,l,pole)=>hold(x,s,l,pole)
 }
 let drive=0,load=0;
 function progress(dt,frame){
    if(step>count)return;
    const now=at(d,0,edge);
    const next=at(min(end,d+.57),0,plot);
    const close=hypot(now.x-frame.x,now.z-frame.z);
    const ahead=hypot(next.x-frame.x,next.z-frame.z);
    const margin=frame.ride?1.45:.89;
    // Finish the weight shift already in motion, then stand on both
    // soles until there is room to put the leading foot down.
    if(ahead<margin&&ahead<close)halt=.33;
    else halt=max(0,halt-dt);
    waiting=!!(halt&&f===0);
    if(waiting)return;
    const interval=step%2?.52:.366;
    f=min(1,f+dt/interval);
    const from=max(0,(step-.5)*stride),to=min(end,(step+.5)*stride);
    const last=d;
    d=from+(to-from)*f;
    drive=(d-last)/dt;
    if(f>=1){mud.step(++step);stamp=road.stamp(step);f=0;if(step>count)rest=true}
 }

 function plant(x,s,l,pole){
    const begin=x.start[s>0?1:0];
    const patient=x===a;
    const under=(step%2?1:-1)===s;
    const from=stride*max(0,step-(under?1:0)),to=stride*min(count,step+(under?1:0));
    const effort=under?sin(PI*f):0;
    const sore=patient&&s===1;
    const u=at(min(end,from+(to-from)*ramp(f)),x.r*px+s*.107,landing);
    const reach=patient?ramp((age-.25-(s>0?.29:0))/1.41):ramp((age-.31-(s>0?.28:0))/1.18);
    // Pull one boot beneath the knee before the weight leaves the stone.
    // Keep the injured toe low as the other man takes his weight.
    heel.set(u.x,u.y+.083*x.h.size+effort*(sore?.014:.082),u.z);
    if(reach<1){
       heel.lerpVectors(begin.foot,heel,reach);
       heel.y+=.098*sin(PI*reach)
    }
    rel(l.foot,heel);
    const rise=ramp((age-.16)/1.4);
    l.yaw=begin.yaw*(1-rise)+(.032*s+u.dir-place.dir)*rise;
    l.roll=begin.roll*(1-rise)+(sore?.167:.319)*effort*rise;
    // The pole rotates with the chest during the sit. Once upright
    // it stays ahead of the shin, even on the inside of a turn.
    if(patient){
       knee.set(.19*s,.47,1).applyQuaternion(x.axes);
       pole.set(.43*s,0,1).lerp(knee,fold)
    }else pole.set(.24*s,-.47*(1-rise),1)
 }

 function hold(x,s,l,pole){
   const take=x===a?s<0:s>0;
   const begin=x.start[s>0?1:0],w=l.wrist,arm=l.shoulder;
   const lift=sin(PI*grip);
   if(take){
     // Yang's near arm passes over the collar. The other man takes the
     // belt behind his back, so neither elbow crosses the other's neck.
     const ally=x===a?b:a;
     mark.set(x===a?-.136:.108,x===a?1.422:1.078,x===a?.098:-.118);
     ally.h.g.localToWorld(mark);
     rel(aim,mark);
     aim.y+=(x===a?.24:.047)*lift;
     pole.set(s*.32,x===a?.34:-.44,-1)
   }else{
     if(x===a)aim.set(.065+.084*load,1.105,.244);
     else aim.set(-.328-.099*load,.948+.091*grip,.13+pace*.11);
     pole.set(s*.39,-.44,-.86);
     if(x===a&&brim){
        // Free hand only. Follow the actual cap while the shoulder dips.
        mark.set(.241,-.075,.11);
        mark.applyQuaternion(man.head.quaternion).add(man.head.position);
        aim.lerp(mark,brim);
        aim.x+=.127*sin(PI*brim);
        aim.z+=.094*sin(PI*brim);
        pole.x+=.52*brim;pole.z+=.98*brim
     }
   }
   temp.copy(begin.wrist);
   rel(temp,temp);
   w.lerpVectors(temp,aim,grip);
   if(x===a&&!take)w.z+=.154*lift;
   temp.subVectors(w,arm).clampLength(.092,.553);
   w.addVectors(arm,temp)
 }

 function advance(dt,frame){
    if(closed)return;
    age+=dt;
    const line=heard?age-heard:-1;
    brim=ramp((line-.54)/.74)*ramp((3.04-line)/.85);
    fold=ramp(age/1.27);
    const side=ramp((age-.2)/1.42);
    grip=ramp((age-.28)/1.64);
    raise=ramp((age-1.76)/1.47);
    drive=0;
    if(age>=3.82&&!rest)progress(dt,frame);
    const phase=(step+f)*PI;
    const swing=sin(phase);
    pace+=(min(1,drive*1.2)-pace)*(1-Math.exp(-dt*13));
    load=(.5-.5*cos(phase))*pace;
    shift=swing*pace;
    const breath=sin(age*3.41);
    at(d,0,place);
    // Rotate the wounded man about the pelvis, not about his ankles.
    // His feet catch up while he sits. Both men push up in one effort.
    at(d,px,beam);
    const Y=man.size*(.921-.062-.056*load-.021*shift+.006*breath);
    const height=(.274+.037*fold)*(1-raise)+Y*raise;
    mark.set(beam.x,beam.y+height,beam.z);
    if(fold<1)mark.lerpVectors(pelvis,mark,fold);
    pile.worldToLocal(mark);
    stand.setFromAxisAngle(unit,place.dir-pile.rotation.y);
    g.quaternion.copy(original).slerp(stand,fold);
    g.position.copy(mark).sub(temp.copy(pivot).multiplyScalar(man.size).applyQuaternion(g.quaternion));
    shade.position.set(mark.x,beam.y-pile.position.y+.014,mark.z);
    shade.rotation.y=place.dir-pile.rotation.y;
    shade.scale.z=scaling.z*(1-fold*.554);

    const lower=(.586-.022*breath)*(1-raise)+(.079+.052*load-.017*shift)*raise;
    at(d,-px,eye);
    body.position.set(eye.x,eye.y-guard.size*lower,eye.z);
    if(side<1)body.position.lerpVectors(held,body.position,side);
    body.rotation.y=q.dir=side<1?facing+yaw*side:place.dir;
    q.x=body.position.x;q.z=body.position.z;
    q.y=nav.floor(q.x,q.z,eye.y);
    q.eye=guard.size*(1.455-lower);
    q.velocity=drive;
    q.action=rest?'停下歇脚':waiting?'等人让路':d>0?'扶着杨九':raise>.03?'扶起杨九':'等杨九坐稳';
    foot.position.set(q.x,q.y,q.z);
    const strain=sin(PI*raise);
    sprawl.lean=fold*(.157+.122*load+.342*strain+.019*breath);
    sprawl.twist=fold*(-.088+.073*shift);
    sprawl.bank=fold*(-.121-.05*load+.04*shift);
    sprawl.lower=fold*(.229+.182*load+.094*breath);
    sprawl.fold=fold*(1-raise);
    torso.lean=.765*(1-side)+side*(.119+.116*load+.364*strain+.092*(1-raise));
    torso.bank=.076*side+.046*shift;
    torso.twist=.044*side-.082*shift;
    torso.lower=.536*(1-side)+side*(.117+.136*load);
    for(const x of both){
       actor=x.h;
       const m=actor.g;
       m.getWorldPosition(root);
       m.getWorldQuaternion(back).invert();
       x.axes.setFromAxisAngle(unit,place.dir).premultiply(back);
       actor.pose({time:q.age,dt,phase:(step*.5+f*.5)%1,speed:pace*.745,turn:0,
          look:x===a?-.41*(1-pace)-.149*load+.38*brim:.52*(1-pace)-.114*shift+.33*brim,
          speak:x===a?(line>=0&&line<1.31?.42+.35*sin(age*28):.066+.044*breath):word===2&&line<3.83?.44+.35*sin(age*24):0})
    }
 }

 function release(){
    if(closed)return;
    closed=true;mud.release();
    for(const {h,before} of both){
       const data=h.g.userData;
       data.storyFoot=before.foot;data.storyHold=before.hold;
       if(before.torso)data.pillion=before.torso;
       else delete data.pillion
    }
    g.position.copy(home);g.quaternion.copy(original);
    shade.position.copy(shadow);shade.scale.copy(scaling);shade.rotation.y=0
 }
 // Yield to somebody who has already come this close. Retreat and
 // tangential steps remain possible even if the arm was raised with
 // Shunzi inside its reach.
 function admits(p,x,z,ride){
    if(closed||!age||abs(p.x-q.x)>3||abs(p.z-q.z)>3)return true;
    const r=ride?1.06:.575;
    const entering=(X,Z)=>hypot(x-X,z-Z)<min(r,hypot(p.x-X,p.z-Z)-.00001);
    return !entering(beam.x,beam.z)&&!entering(q.x,q.z)
 }
 return {advance,release,admits,beside,get stamp(){return stamp},get gone(){return closed},get settled(){return rest},get pastSteps(){return d>21.6},
    report(){return closed?null:{age,raise,d,end,step,waiting,rest,word,brim,dir:place.dir,action:q.action,
       man:[beam.x,beam.y,beam.z],witness:[q.x,q.y,q.z],to:[finish.x,finish.z]}}}
}

// Damp stone dust clings to cloth soles. Build one strip for the whole
// crossing, then uncover just the triangles beneath a completed step.
// No marks can appear ahead of a waiting or interrupted pair.
function gardenSoleMarks(T,nav,parent,road,dry=false){
 const {cos,sin}=Math;
 const canvas=document.createElement('canvas');
 canvas.width=384;canvas.height=224;
 const ctx=canvas.getContext('2d');
 let seed=311;
 const pick=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const spot=(x,y,a,b,tone)=>{
    ctx.fillStyle=tone;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);ctx.fill()
 };
 for(let i=0;i<3;i++){
    ctx.save();ctx.translate(64+128*i,0);
    if(i===2){
       for(let k=0;k<49;k++){
          const x=(pick()-.5)*78;
          spot(x,93+pick()*41,.71+pick()*5,16+71*pick(),'#3b231528')
       }
    }else{
       const hard=i===0;
       spot(3,75,39,53,hard?'#382010a8':'#452a158a');
       spot(2,158,29,35,hard?'#301d12a3':'#402c1a57');
       spot(16,114,14,38,'#462f223d');
       for(let k=0;k<31;k++){
          spot(pick()*87-44,15+pick()*181,.7+pick()*3,1+pick()*5,'#321e1572')
       }
       ctx.globalCompositeOperation='destination-out';
       for(let k=0;k<148;k++){
          spot(pick()*84-42,17+pick()*176,1+pick()*6,.5+pick()*3,'#00000087')
       }
    }
    ctx.restore()
 }
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const verts=[],uv=[],idx=[],ends=[0],at={};
 function print(tile,s,t,sign,wide,length){
    road.at(s,t,at);
    const {x,y,z,dir}=at,base=verts.length/3;
    const h=dir+sign*.042+.055*(pick()-.5),c=cos(h),u=sin(h);
    for(let r=0;r<=3;r++)for(let j=0;j<2;j++){
       const a=(j-.5)*wide,b=(.5-r/3)*length;
       const X=x+c*a+u*b,Z=z-u*a+c*b;
       const H=nav.floor(X,Z,y);
       verts.push(X,(Math.abs(H-y)<.086?H:y)+.012,Z);
       uv.push((tile+.02+.96*(sign<0?1-j:j))/3,1-r/3);
       if(j||!r)continue;
       const k=base+2*r;
       idx.push(k-2,k-1,k,k,k-1,k+1)
    }
 }
 for(let n=1;n<=road.count;n++){
    const sign=n%2?-1:1,d=n*road.stride;
    print(0,d+.049,-road.px+sign*.107,sign,.184,.321);
    print(1,d+.044,road.px+sign*.107,sign,.192,.329);
    if(sign>0)print(2,d-.16,road.px+.107,sign,.113,.471);
    ends.push(idx.length)
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setIndex(idx);geometry.setDrawRange(0,0);geometry.computeBoundingSphere();
 const material=new T.MeshBasicMaterial({map:texture,transparent:true,opacity:dry?.58:.76,
   depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 const dust=new T.Mesh(geometry,material);
 dust.name=dry?'石上旧痕 · 并肩过前院':'石上湿痕 · 一只鞋拖着走';dust.renderOrder=2;
 parent.add(dust);
 return {
    step(n){geometry.setDrawRange(0,ends[Math.min(n,road.count)])},
    release(){dust.removeFromParent();material.dispose();texture.dispose();geometry.dispose()}
 }
}

// A second pass under the arch. Recreate only the soles that touched
// the flagstones. The actors and their walk belong to the first visit.
function makeGardenOldSoles(T,nav,streets,parent){
 const at=new T.Vector3(),screen=new T.Vector3();
 let road=null,dust=null,stamp=null,steps=0,left=false,read=false,watch=0;
 function clear(){
    dust?.release();dust=road=stamp=null;steps=watch=0;left=read=false
 }
 function show(q){
    if(stamp===q)return;
    clear();if(!q)return;
    stamp=q;
    const [side,from,angle,course,n]=q;
    const x=669+side/100,z=1184+from,y=nav.floor(x,z);
    // Obstacles may have changed. Never wind down a new street to fill
    // out an old walk, or make the player collide with a dry footprint.
    road=gardenEastWalk(nav,streets,{position:{x,y,z},rotation:{y:angle/100}},course);
    if(!road)return;
    steps=Math.min(n,road.count);
    dust=gardenSoleMarks(T,nav,parent,road,true);
    dust.step(steps)
 }
 function returning(p,cam,dt,quiet,canSee){
    if(!dust||read||steps<2)return false;
    const distance=Math.hypot(p.x-669,p.z-1192);
    if(distance>23)left=true;
    if(!left||!quiet||distance>14){watch=0;return false}
    // Every other step leaves the drag of the injured foot. Look at
    // one within the actual view, away from the mobile action strip.
    const q={};
    for(let n=2;n<=Math.min(steps,32);n+=2){
       road.at(n*road.stride-.16,road.px+.107,q);
       if(Math.hypot(p.x-q.x,p.z-q.z)>4.85)continue;
       at.set(q.x,q.y+.047,q.z);
       screen.copy(at).project(cam);
       if(screen.z<=0||screen.z>=1||Math.abs(screen.x)>.7||Math.abs(screen.y)>.78||
          !canSee(at))continue;
       watch+=dt;
       if(watch>=.37){read=true;return true}
       return false
    }
    watch=0;return false
 }
 return {show,clear,returning,get steps(){return steps},get read(){return read}}
}
