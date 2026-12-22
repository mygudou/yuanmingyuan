// 185 · 大水法临时行殿。复用原角色的足部、手腕和上身约束。
// 殿内 +Z 出门，+X 在观者右手；柱与门扇留在原接驾点两侧。
// The prologue, the memory of the cup and the reunion furnish the same
// room. Only immutable meshes, maps and materials are shared. Each scene
// receives its own transforms, shadows, lights and cast.
function makeHallFittings(T,options){
  let model,work;
  function advance(){
    if(!model){
      model=new T.Group();
      work=buildThroneHall(T,model,options.vis===0)
    }
    if(work&&work.next().done)work=null;
    return !work
  }
  function furnish(hall,lights=hall){
    // The prologue needs the entire room before its first frame.
    while(!advance()){}
    for(const item of model.children)(item.isLight?lights:hall).add(item.clone())
  }
  furnish.advance=advance;return furnish
}
function createThrone(T,layer,nav,king,path,furnish,local=false){
  const {min,max,sin,cos,PI,atan2,hypot}=Math,vec=(...a)=>new T.Vector3(...a);
  const mix=(a,b,u)=>a+(b-a)*u;
  const smooth=(u,a=0,b=1)=>{u=min(1,max(0,(u-a)/(b-a)));return u*u*(3-2*u)};
  const hall=new T.Group();hall.name='大水法 · 临时行殿';hall.visible=false;layer.add(hall);
  // In play the two lamps live in a separate pass. The audience and
  // prologue have their own lighting and retain the original fixture tree.
  const lamps=local?new T.Group():hall;
  const root=king.root,body=root.children[0],data=body.userData;
  const stepX=1.05,stepZ=.86,safeX=.807,safeZ=-.866;
  const temp=vec(),eye=vec(),at=vec(),down=vec(0,-1,0),q=new T.Quaternion();
  let built=false,live=false,time=0,action=0,bearing=0,bow=0,cower=0,tremble=0;
  let c=1,s=0,facing=0,taskRef=null;
  function world(v,x,y,z){
    return v.set(hall.position.x+c*x+s*z,hall.position.y+y,hall.position.z-s*x+c*z)
  }
  const head=body.getObjectByName('夏朝冠 · 朱纬金顶')?.parent;
  let flashback=null,extras=null,expression=null,explicit=null,autoStart=null,mood=0;
  const oldFoot=data.storyFoot,oldHold=data.storyHold,oldGrip=data.storyGrip;
  // 上马接触点在别处求解。这里只接管藏身和起身两段。
  data.storyFoot=(side,leg,pole)=>{
    if(live&&flashback!=null){
      leg.foot.set(side*.184,.58,.494);leg.yaw=side*.134;leg.roll=-.035;
      pole.set(.109*side,.832,.577);return
    }
    if(!live||!cower)return oldFoot?.(side,leg,pole);
    leg.foot.lerp(temp.set(side*.127,.089+bow,side>0?-.121:-.049),cower);
    pole.lerp(temp.set(side*.41,.08,1),cower);
    leg.roll=mix(leg.roll,-.12,cower);leg.yaw=mix(leg.yaw,side*.22,cower)
  };
  let shielding=1;
  const wristQ=new T.Quaternion(),wristAngles=new T.Euler();
  const collar=body.getObjectByName('东珠朝珠')?.parent;
  const neck=body.getObjectByName('人物 · 椭圆颈部');
  function joinNeck(){if(collar&&neck)head.userData.neck?.(neck,collar)}
  const stageTime=()=>time-22.44;
  const acted=()=>explicit!=null&&flashback==null&&head.userData.inAudience;
  function orient(side,hand){
    const v=shielding*(1-(acted()?(side>0?smooth(stageTime(),3.922,5.139):smooth(stageTime(),4.56,5.958)):(side>0?smooth(mood,.124,.453):smooth(mood,.255,.622))));
    const forward=side>0;
    // 手掌盖住脸，在抬头之前先往侧面挪开；另一手始终压在枕骨。
    const A=forward?1.564-.213*smooth(mood,.061,.211):.16+.23*smooth(mood,.112,.335);
    const L=forward?.138+.276*smooth(mood,.056,.248):.13;
    if(hand){
      wristQ.setFromEuler(wristAngles.set(forward?-PI*.5-L:PI*.5+.284,-side*A,0,'YXZ'));
      wristQ.premultiply(head.quaternion);
      hand.quaternion.slerp(wristQ,v)
    }
    return v
  }
  data.storyHold=(side,arm,pole)=>{
    if(live&&flashback!=null){
      const command=side===-1?smooth(flashback,.024,.186)*(1-smooth(flashback,.411,.647)):0;
      arm.wrist.set(side*mix(.613,.265,command),1.382+.129*command,.113+.415*command);pole?.set(side*.34,-1,-.63);return
    }
    if(!live||!cower)return oldHold?.(side,arm,pole);
    // 在 IK 计算手臂之前，锁定与镜头一致的头姿。
    if(side<0){
      const lift=acted()?smooth(stageTime(),4.024,5.356):smooth(mood,.038,.39);
      head.rotation.x=mix(head.rotation.x,.595-.678*lift+.016*sin(7.4*time)+.007*sin(16*time),shielding);
      head.rotation.y=mix(head.rotation.y,.038+.026*smooth(mood,.005,.288)+.023*sin(2.75*time),shielding);
      head.rotation.z=mix(head.rotation.z,.163-.176*lift+.012*sin(3.16*time),shielding);
      head.position.y-=shielding*(.052-.026*lift);
      head.position.z+=shielding*(.029-.029*lift);
      joinNeck()
    }
    const v=orient(side),fore=side>0,d=1-v,peel=Math.sin(d*PI);
    const wipe=acted()?smooth(stageTime(),3.78,4.655):smooth(mood,.05,.224);
    if(fore)temp.set(.071+.059*wipe,-.021+tremble-.033*wipe,.134-.037*wipe);
    else temp.set(-.104,-.052+.005*sin(time*4),.085);
    temp.applyQuaternion(head.quaternion).add(head.position);
    // 接触面松开，先离脸，再沿胸襟落到膝上。
    temp.x+=side*(peel*.058+.005*tremble);
    temp.z+=peel*.076;
    if(acted()){
      temp.x+=side*peel*.046;
      temp.z+=.035*peel;
      const reach=temp.clone().sub(arm.shoulder);
      temp.copy(arm.shoulder).add(reach.clampLength(0,.563));
      const x=side*(.157+.016*peel),y=.952+.008*fore,z=.452+.011*peel;
      arm.wrist.copy(temp).lerp(temp.set(x,y,z),d);
      arm.wrist.z+=.078*peel;
      temp.copy(arm.wrist).sub(arm.shoulder).clampLength(0,.571);
      arm.wrist.copy(arm.shoulder).add(temp);
      pole?.set(side*(.39+.39*peel+.23*v),-1.08,.123+.505*v);
      return
    }
    arm.wrist.lerp(temp,v);
    arm.wrist.lerp(temp.set(side*.14,1.015,.35),d*shielding);
    pole?.lerp(temp.set(side*(fore?.903:.661)+side*peel*.51,fore?-.31:-.67,fore?.817:1),v*.85+.15*shielding)
  };
  data.storyGrip=(side,hand,support,i)=>{
    if(live&&flashback!=null){
      q.setFromUnitVectors(down,temp.set(-side*.181,-.18,.948).normalize());hand.quaternion.copy(q);
      const f=support.tools?.[i]?.mesh?.morphTargetInfluences;if(f)f[4]=.32;
      return
    }
    if(!live||!cower)return oldGrip?.(side,hand,support,i);
    const v=orient(side,hand);
    const f=support.tools?.[i]?.mesh?.morphTargetInfluences;
    if(f){f[4]=0;f[3]=mix(.46,.018,v)}
  };
  function furnishOnce(){
    if(!built){furnish(hall,lamps);expression=throneExpression(T,head);built=true}
  }
  // Set out the empty court incrementally. The shared cast only acts
  // after the hand touches the cup, including a fast arrival or a reload.
  let assembly=null;
  function seatNext(){
    if(extras)return true;
    if(!built){if(furnish.advance())furnishOnce();return false}
    assembly??=throneCourt(T,hall);
    const step=assembly.next();
    if(step.done){extras=step.value;assembly=null}
    return !!extras
  }
  function update(task,taken,clock,interact,p){
    live=task?.obj==='royal'&&!taken;
    hall.visible=live;
    if(!live){
      if(extras)extras.group.visible=false;
      flashback=explicit=autoStart=null;expression?.(null);
      return
    }
    furnishOnce();
    if(taskRef!==task){
      taskRef=task;autoStart=null;
      const prev=path[task.i-1]||[task.x,task.z+1];
      facing=atan2(prev[0]-task.x,prev[1]-task.z);c=cos(facing);s=sin(facing);
      hall.position.set(task.x-c*stepX-s*stepZ,nav.floor(task.x,task.z),task.z+s*stepX-c*stepZ);
      hall.rotation.y=facing;hall.updateMatrixWorld(true);
      if(local){lamps.position.copy(hall.position);lamps.rotation.copy(hall.rotation)}
    }
    if(task.performed)cower=shielding=0;
    time=clock;action=interact||0;
    bearing=atan2(p.x-task.x,p.z-task.z)
  }
  function court(u){
    if(u==null){
      flashback=null;
      if(extras)extras.group.visible=false;
      if(live)pose();return
    }
    if(!live)return;
    while(!seatNext()){}
    flashback=min(1,max(0,u));pose()
  }
  function react(u){explicit=u==null?null:min(1,max(0,u))}
  function pose(){
    if(!live)return;
    if(flashback!=null){
      world(root.position,0,.694,.267);root.rotation.y=facing;
      data.pillion={lean:.06+.085*sin(flashback*PI),twist:0,bank:0,fold:1,lower:.155};
      king.pose({time,ride:true,mount:1});
      data.pillion=null;
      head.userData.say?.(flashback<.42?.37+.34*sin(flashback*98):0,.07,time,.17,0);
      // 大殿机位沉到角色眼下，命令落下时下颌微收、目光压住顺子。
      const order=smooth(flashback,.144,.251)*(1-smooth(flashback,.331,.492));
      const chin=smooth(flashback,.211,.261)*(1-smooth(flashback,.276,.372));
      head.rotation.set(.041+.043*order+.036*chin+.008*sin(time*4.4),.051-.058*order+.012*sin(time*2.84),-.024+.016*order,'YXZ');
      joinNeck();expression(-1,time,order);
      extras.tick(flashback,time);return
    }
    mood=explicit??(autoStart==null?0:smooth(time-autoStart,1.25,3.74));
    const lift=acted()?smooth(stageTime(),4.099,5.54):smooth(mood,.061,.413),release=acted()?smooth(stageTime(),4.52,6.07):smooth(mood,.233,.705);
    const a=action,rise=smooth(a,.055,.52),walk=smooth(a,.426,.997),turn=smooth(a,.70,.998);
    const hold=1-smooth(a,.03,.465);
    const accent=(c,w)=>Math.exp(-(((stageTime()-c)/w)**2));
    const breath=acted()?.62*sin(time*4.21)+.326*sin(6.21*time)+1.24*accent(1.87,.16)+.85*accent(4.26,.31)-.93*accent(5.12,.33)+1.83*accent(9.472,.244)-1.43*accent(10.145,.45)+1.42*accent(11.81,.173)+.96*accent(12.131,.174):sin(4.21*time)+.42*sin(8.6*time+.16);
    const jolt=Math.pow(max(0,sin(time*1.63+.32)),21);
    shielding=hold;
    cower=hold*(1-.82*release);tremble=hold*(.002*sin(39.7*time)+.003*sin(time*24.3)+.004*jolt);
    bow=(1-rise)*(.656-.147*lift+.006*breath+.021*jolt*(1-lift));
    const idleYaw=.263+.39*lift+.023*sin(time*1.28+.8);
    const yaw=facing+mix(idleYaw,.078,smooth(a,.15,.55));
    const delta=bearing-yaw;
    root.rotation.y=yaw+turn*atan2(sin(delta),cos(delta));
    const x=mix(safeX,stepX,walk)+.125*sin(walk*PI);
    world(root.position,x,.028*(1-walk)-bow,mix(safeZ,stepZ,walk));
    data.pillion={lean:(1-rise)*(.587-.272*lift+.012*breath)+.11*sin(rise*PI),
      twist:hold*(.062+.053*sin(time*1.58)),bank:hold*(-.089+.072*lift+tremble),
      lower:hold*(.644-.795*lift+.009*breath+.047*jolt*(1-lift)),fold:.42*(1-rise)};
    king.pose({time,ride:false,move:min(1.34,1.44*sin(walk*PI)),mount:0});
    data.pillion=null;
    expression(mood,time);
    if(head.userData.sculpt && !head.userData.inAudience)head.userData.sculpt.act({t:time,blink:.966*(1-smooth(mood,.085,.4)),worry:.85,look:-.46,up:.24,open:.15+.04*sin(time*6.2),joy:.45*mood,heat:.8,tear:smooth(mood,.45,1)*24.})
  }
  // 近景参数 u 是拍摄进度，角色抖动和呼吸仍只由游戏时钟驱动。
  function view(cam,u=0,shot='close'){
    if(!live)return false;
    const k=smooth(u),format=min(1,max(.58,cam.aspect));
    let lens;
    if(shot==='wide'||shot==='court'){
      world(eye,.02,1.852-.107*k,5.93-.76*k);world(at,0,1.12-.052*k,.22);
      lens=48-5*k
    }else if(shot==='rebuke'){
      world(eye,1.008+.074*k,1.213-.115*k,1.183-.202*k);world(at,-.152,1.238-.055*k,1.538);
      lens=62-2.5*k
    }else if(shot==='reveal'){
      if(autoStart==null)autoStart=time;
      world(eye,1.586+1.26*k,1.198-.50*k,3.26-2.582*k);world(at,.28+.491*k,.991-.039*k,-.218-.403*k);
      lens=37-12*k;
      const follow=smooth(action,.026,.521),advance=smooth(action,.385,.992);
      if(follow>0){
        world(temp,2.31,1.46,1.72+advance*.87);eye.lerp(temp,follow);
        world(temp,.938,1.363,-.658+advance*1.64);at.lerp(temp,follow);
        lens=mix(lens,39,follow)
      }
    }else if(shot==='tears'){
      const shift=smooth(mood,.064,.421);
      world(eye,1.816-.266*k,.849+.241*shift,.455-.486*k);
      head.getWorldPosition(at);at.y+=.026;
      lens=31.1-6.2*k
    }else{
      world(eye,2.57-.51*k,.69+.145*k,.474-.26*k);world(at,.779+.076*k,.954+.046*k,-.585);
      lens=30-4*k
    }
    cam.position.copy(eye);cam.lookAt(at);cam.fov=2*180/PI*Math.atan(Math.tan(lens*PI/360)/format);
    cam.userData.lens=cam.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    return true
  }
  return {update,pose,view,react,court,seatNext,hall,lamps,get extras(){return extras},get active(){return live}}
}
// 原模型有独立开口、嘴圆、提颊、眨眼和抬眉形变。这里只驱动这一个实例。
function throneExpression(T,head){
  const {min,max,sin,cos,PI,abs}=Math;
  const smooth=(x,a,b)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
  const face=head.children.find(v=>v.morphTargetInfluences?.length===5);
  const rim=head.children.find(v=>v.userData.rim);
  const brow=head.children.find(v=>v.name==='发丝 · 睫毛与眉毛');
  const eyes=head.children.find(v=>!v.name&&v.morphTargetInfluences?.length===1);
  const cap=head.getObjectByName('夏朝冠 · 朱纬金顶');
  const arc=new T.Vector4(),wet=new T.Vector4(),gaze=new T.Vector3();
  if(!face)return ()=>{};
  if(cap)imperialCap(T,cap);
  regaliaFinish(T,head)
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=348;
  const g=canvas.getContext('2d');g.lineCap='round';
  let seed=12579,pupil=null;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  // 发根、发梢沿人中的弧形分布，外缘稀疏，左右两侧独立采样。
  g.translate(384,0);g.scale(10,10);
  for(const s of [-1,1]){
    g.save();g.scale(s,1);
    for(let i=0;i<1340;i++){
      const t=random(),x=1.6+21*t+1.31*random();
      const y=10.1+.192*x+.0062*x*x+random()**1.4*4.08-.83*random();
      const low=.72+.28*sin(t*PI),len=(3.6+7.92*random())*low;
      const sy=2.16+3.64*random()+.79*t+sin(x*1.7)*.52;
      g.strokeStyle=i%7===0?'#604237':i%4===0?'#3b2720':'#1f1613';
      g.globalAlpha=(.12+random()*.34)*(.72+.28*sin(t*PI));
      g.lineWidth=.043+.115*random();g.beginPath();
      g.moveTo(x,y);g.bezierCurveTo(x+len*.19,y+sy*.32,x+len*.57,y+sy*.493,x+len,y+sy);g.stroke()
    }
    g.restore()
  }
  const hair=new T.CanvasTexture(canvas);hair.colorSpace=T.SRGBColorSpace;hair.anisotropy=4;
  function adapt(mesh,id,edit){
    if(!mesh)return;
    const origin=mesh.material,compile=origin.onBeforeCompile,key=origin.customProgramCacheKey(),m=mesh.material=origin.clone();
    m.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      shader.uniforms.palaceArc={value:arc};shader.uniforms.palaceWet={value:wet};
      shader.vertexShader='uniform vec4 palaceArc;\n'+shader.vertexShader;
      shader.fragmentShader='uniform vec4 palaceArc,palaceWet;\n'+shader.fragmentShader;
      edit(shader)
    };
    m.customProgramCacheKey=()=>key+'-palace-'+id;m.needsUpdate=true
  }
  function flex(shader){
    shader.vertexShader=shader.vertexShader.replace('#include <morphtarget_vertex>',`
      #include <morphtarget_vertex>
      vec3 ptHall=position*1000.;
      float frontHall=smoothstep(66.,89.,ptHall.z);
      float browHall=frontHall*(1.-smoothstep(3.7,12.,abs(ptHall.y-35.)))*(1.-smoothstep(22.,42.,abs(ptHall.x)));
      float lipHall=frontHall*exp(-pow(abs(ptHall.y+59.)*.115,2.))*(1.-smoothstep(9.,25.,abs(ptHall.x)));
      float cheekHall=frontHall*exp(-pow(abs(ptHall.y+46.)*.053,2.))*smoothstep(2.,21.,ptHall.x)*(1.-smoothstep(26.,52.,ptHall.x));
      transformed.x-=sign(position.x)*.0039*browHall*palaceArc.x;
      transformed.y+=.00313*browHall*palaceArc.x+.00185*lipHall*palaceArc.y+.00218*cheekHall*palaceArc.z;
    `)
  }
  adapt(rim,'mouth',flex);adapt(brow,'brows',flex);
  adapt(face,'skin',shader=>{
    flex(shader);
    shader.fragmentShader=shader.fragmentShader.replace("fp.xy+vec2(.834,.59)*fp.z", "vec2(atan(fp.x,fp.z+12.)*111.,fp.y+.051*fp.z)");
    shader.uniforms.palaceHair={value:hair};
    shader.fragmentShader='uniform sampler2D palaceHair;\n'+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float hf=smoothstep(68.,87.,fp.z);
      vec2 hu=vec2(fp.x/76.8+.5,1.+(fp.y+22.)/34.8);
      vec4 hs=texture2D(palaceHair,hu);
      diffuseColor.rgb=mix(diffuseColor.rgb,hs.rgb,.892*hs.a*hf);
      vec2 ec=vec2(abs(fp.x)-31.,fp.y-18.);
      float redHall=palaceWet.x*hf;
      float tired=exp(-dot(ec*vec2(.057,.121),ec*vec2(.057,.121)));
      float lowerRed=exp(-pow(abs(ec.y+5.)*.43,2.))*exp(-pow(abs(ec.x)*.073,2.));
      float upperRed=exp(-pow(abs(ec.y-5.)*.203,2.))*exp(-pow(abs(ec.x)*.062,2.));
      float flushed=(.33*tired+.48*lowerRed+.515*upperRed)*redHall;
      diffuseColor.rgb*=vec3(1.)+vec3(.418,-.294,-.19)*flushed;
      diffuseColor.r+=.012*flushed;
      float wetNose=exp(-dot((fp.xy-vec2(0.,-21.))*vec2(.062,.096),(fp.xy-vec2(0.,-21.))*vec2(.062,.096)));
      diffuseColor.rgb*=vec3(1.)+vec3(.125,-.167,-.126)*redHall*wetNose;
      float occlTop=(.334*smoothstep(2.,49.,fp.y+fp.x*.133)+.116*smoothstep(-7.,37.,fp.y))*faceFront;
      float pressure=palaceWet.w*faceFront*(.26+.28*exp(-.00068*pow(abs(fp.y+4.),2.)));
      float skinCavity=1.-.143*jaw-.14*creaseMouth-.071*creaseChin-.102*stache;
      float strain=(.36+.79*palaceArc.z);
      float extraNaso=smileFold*(.209+.063*speck)*strain+under*(.067+.127*strain)+bags*.085;
      float lashH=exp(-abs(fp.y-23.05+.0165*pow(abs(abs(fp.x)-31.),2.))*.78)*socket;
      float innerBrow=exp(-abs(fp.y-27.+abs(fp.x)*.18)*.161)*exp(-pow(abs(fp.x)*.064,2.));
      float hollow=blushFn(vec2(48.,-37.),vec2(17.,26.))*faceFront;
      float sideBurn=blushFn(vec2(72.,7.),vec2(7.,23.))*smoothstep(23.,67.,fp.z);
      float whiskH=(.12+.24*smoothstep(.54,.94,stubble))*(jaw*.638+sideBurn);
      diffuseColor.rgb*=vec3(1.-.136*innerBrow-.124*lashH-.166*hollow-whiskH)*skinCavity;
      diffuseColor.rgb*=1.-extraNaso*faceFront;
      diffuseColor.rgb*=vec3(1.)+vec3(.027,-.021,-.019)*pigment;
      diffuseColor.rgb*=(1.+.099*micro+.071*speck);
      diffuseColor.rgb*=vec3(1.)-vec3(.79,.83,.823)*occlTop;
      diffuseColor.rgb*=vec3(1.)-vec3(.95,.98,1.02)*pressure;
      roughnessFactor-=.089*flushed+.071*bridgeLight+.047*lip;
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      float poreH=(.043*micro+.038*speck-.092*smileFold-.062*bags)*faceFront;
      normal=normalize(normal+vec3(dFdx(poreH),dFdy(poreH),0.));

    `)
    .replace('#include <opaque_fragment>',`
      // 眼睑蓄泪，单侧泪珠沿颧骨滚落。用原始皮肤坐标，让泪痕随微笑形变。
      float eyeX=abs(fp.x)-30.8;
      float eyeLine=fp.y-12.58-.013*eyeX*eyeX;
      float pxHall=max(.07,length(fwidth(fp.xy))*.295);
      float well=1.-smoothstep(.067,.38+pxHall,abs(eyeLine));
      well*=exp(-eyeX*eyeX/61.)*(.66+.34*cos(eyeX*1.36+fp.x*.38));
      float downHall=12.62-fp.y;
      float courseHall=-28.9-.41*downHall+.00473*downHall*downHall+.513*sin(.218*downHall+.51);
      float trackHall=fp.x-courseHall;
      float headHall=downHall-palaceWet.y;
      float edgeHall=1.-smoothstep(.0,.47+pxHall,abs(trackHall+.14));
      float glistenHall=(.41+.29*cos(.54*downHall)+.26*sin(1.09*downHall))*(.45+.53*cos(.287*downHall+.84));
      float trackMask=smoothstep(.3,1.7,downHall)*(1.-smoothstep(.03,1.46,headHall));
      float filmHall=trackMask*exp(-trackHall*trackHall/1.75);
      float dropMask=exp(-dot(vec2(trackHall,headHall)*vec2(.672,.46),vec2(trackHall,headHall)*vec2(.672,.46)));
      float specHall=1.-smoothstep(.21,.69+pxHall,length(vec2(trackHall+.45,headHall+.63)));
      float bounceHall=1.-smoothstep(.02,.41+pxHall,abs(length(vec2(trackHall,headHall*.68))-1.09));
      float energyHall=palaceWet.z*(1.-smoothstep(.659,1.84,pxHall))*smoothstep(72.,88.,fp.z);
      outgoingLight*=1.-energyHall*(.17*filmHall+.252*dropMask);
      outgoingLight+=energyHall*vec3(1.,.932,.84)*(.286*max(0.,glistenHall)*edgeHall*trackMask+.912*specHall+.21*bounceHall*smoothstep(.1,1.35,headHall));
      outgoingLight+=vec3(.773,.89,1.)*.346*well*palaceWet.x*smoothstep(77.,91.,fp.z);
      #include <opaque_fragment>
    `)
  });
  adapt(eyes,'eyes',shader=>{
    pupil=shader.uniforms.watch?.value;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float lampHall=1.-smoothstep(.26,.81+.37*edgeF,length(p-vec2(-1.39*sign(gaze.z),-.41)));
      float glintHall=1.-smoothstep(.07,.406+.22*edgeF,length(p-vec2(1.29*sign(gaze.z),-1.57)));
      float irisHall=(1.-seal)*(1.-smoothstep(.54,1.24,edgeF))*palaceWet.x;
      outgoingLight+=vec3(1.0,.94,.86)*(1.54*lampHall+.47*glintHall)*irisHall;
      outgoingLight+=vec3(.38,.34,.28)*sheen*palaceWet.x;
      #include <opaque_fragment>
    `)
  });
  return function(k,t,order=0){
    if(k===-1){
      arc.set(-.43-.69*order,-.1,0,0);
      wet.set(.064,0,0,0);
      const frown=-.46-.31*order,arch=-.46-.47*order;
      face.morphTargetInfluences[3]=frown;face.morphTargetInfluences[4]=arch;
      if(rim)rim.morphTargetInfluences[2]=frown;
      if(brow)brow.morphTargetInfluences[1]=arch;
      head.userData.cheekRaise=0;
      head.userData.blink?.(.064+.128*order);
      gaze.set(-.014,-.428,1.34);
      head.localToWorld(gaze);head.userData.glance?.(t,true,0,gaze);
      if(pupil){pupil.x=-.064-.163*order;pupil.y=-.914+.068*sin(t*3.8)}
      return
    }
    if(k==null){arc.set(0,0,0,0);wet.set(0,0,0,0);return}
    const rise=smooth(k,.062,.345),joy=smooth(k,.343,.824),catchBreath=smooth(k,.398,.517)*(1-smooth(k,.603,.724));
    const shut=1-smooth(abs(k-.548),.008,.058),blink=1-smooth(abs(k-.945),.001,.028);
    const shake=.54*sin(34.81*t)+.34*sin(48.17*t+.86)+.17*cos(21.2*t);
    const stifle=1-smooth(abs(k-.796),.009,.079);
    const beam=joy*(.86+.084*sin(6.217*t)+.075*cos(9.128*t)+.102*shake-.124*stifle);
    const arch=-.67+2.11*rise-.42*joy+.106*shake;
    // 认人时吸气，等顺子答完再带哭腔开口。相邻唇形相互覆盖。
    const vowel=(p,w)=>Math.exp(-((k-p)**2)/(w*w));
    const phrase=.37*vowel(.156,.036)+.43*vowel(.232,.037)+.27*vowel(.695,.027)+.38*vowel(.756,.028)+.24*vowel(.817,.031)+.56*vowel(.895,.054)+.11*vowel(.983,.046);
    const breath=.079+.04*sin(t*3.67)+.167*rise-.244*catchBreath+phrase+.102*shake*joy;
    const smile=-.61+.565*rise+1.364*beam-.308*catchBreath;
    arc.set(.236+.837*rise-.26*joy,shake*(.08+.74*rise+.397*catchBreath),.326*rise+.49*beam,0);
    wet.set(.16+.83*smooth(k,.115,.52),.27+58*smooth(k,.505,.973),smooth(k,.486,.591),1.-smooth(k,.103,.294));
    head.userData.say?.(max(.03,breath),.098*catchBreath+.389*vowel(.156,.039)+.162*vowel(.758,.042),t,.74,joy);
    face.morphTargetInfluences[3]=smile;face.morphTargetInfluences[4]=arch;
    if(rim)rim.morphTargetInfluences[2]=smile;
    if(brow)brow.morphTargetInfluences[1]=arch;
    head.userData.cheekRaise=.021*joy;
    head.userData.blink?.(max(shut,blink,.962*(1-rise)+catchBreath*.41+joy*(.139+.071*sin(10.34*t))));
    gaze.set(.041-.186*(1-rise)+.045*sin(4.5*t),.11+.13*rise,1.68);
    head.localToWorld(gaze);head.userData.glance?.(t,true,0,gaze);
    if(pupil){
      pupil.x=.43*pupil.x-.62*(1-rise)+.156*sin(4.06*t)+.311*(1-smooth(abs(k-.33),.023,.074));
      pupil.y=.15*pupil.y-.46+.33*rise+.072*sin(8*t)
    }
  }
}
// 回忆只在明确调用时生成。列班、侍立和跪姿均由原项目服装、角色和 IK 驱动。
// 夏朝冠。朝冠仍为角色原有的头部节点。以下模型随该节点整体运动、拆卸和复制。
// 网格半径和廓线以毫米量度。各材质分批提交，头冠不依赖贴图资源。
function imperialCap(T,cap){
  if(!cap||cap.userData.courtFinial)return;
  const {PI,sin,cos,min,max,sqrt}=Math, tau=2*PI;
  let state=775103,rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  function batch(name,m,kind,base=false){
    const p=[],i=[],c=[],no=[],white=new T.Color();
    function append(g,col){
      const offset=p.length/3,{position:a,normal:b}=g.attributes;
      if(!b)g.computeVertexNormals();
      const normal=g.attributes.normal;
      for(let j=0;j<a.count;j++){
        let x=a.getX(j),y=a.getY(j),z=a.getZ(j);
        p.push(x*.001,y*.001,z*.001);no.push(normal.getX(j),normal.getY(j),normal.getZ(j));
        let rgb=typeof col==="function"?col(x,y,z,j):col;
        if(typeof rgb==="number")rgb=white.setHex(rgb);
        c.push(rgb.r,rgb.g,rgb.b)
      }
      for(const idx of g.index.array)i.push(idx+offset);
      g.dispose()
    }
    function ring(col,profile,n=112,warp=null){
      const points=[],ix=[];
      for(let j=0;j<profile.length;j++){
        const [y,r,d=r]=profile[j];
        for(let k=0;k<n;k++){
          const a=k*tau/n;
          const [x1,y1,z1]=warp?warp(a,r,y,d,j):[r*sin(a),y,d*cos(a)];
          points.push(x1,y1,z1);
          if(j){let l=(j-1)*n+k,h=(j-1)*n+(k+1)%n;ix.push(l,h,l+n,h,h+n,l+n)}
        }
      }
      const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(points,3));g.setIndex(ix);append(g,col)
    }
    function bead(col,x,y,z,rx,ry=rx,rz=rx,rot=0,tilt=0,n=14){
      const g=new T.SphereGeometry(1,n,max(n>>1,6));g.scale(rx,ry,rz);if(tilt)g.rotateX(tilt);if(rot)g.rotateY(rot);g.translate(x,y,z);append(g,col)
    }
    function cord(col,fn,r=.7,steps=64,sides=6){
      const g=new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:steps+1},(_,j)=>new T.Vector3(...fn(j/steps)))),steps,r,sides,false);
      append(g,col)
    }
    function seal(parent=cap){
      const g=new T.BufferGeometry();g.setIndex(i);g.setAttribute("position",new T.Float32BufferAttribute(p,3));
      g.setAttribute("normal",new T.Float32BufferAttribute(no,3));g.setAttribute("color",new T.Float32BufferAttribute(c,3));
      g.computeBoundingSphere();
      const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...m});
      material.customProgramCacheKey=()=>"coif-v2-"+kind;
      material.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 coifPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoifPos=position*1000.;');
        shader.fragmentShader='varying vec3 coifPos;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(
          kind==='cloth'?`
          float radiusQ=length(coifPos.xz);
          float angleQ=atan(coifPos.x,coifPos.z);
          float twineQ=coifPos.y*3.46+sin(angleQ*49.);
          float weaveQ=angleQ*364.+sin(coifPos.y*1.68)*.64;
          float fibQ=1.-smoothstep(1.,4.1,length(fwidth(coifPos)));
          float weaveA=(.136*sin(weaveQ)+.085*cos(twineQ)+.044*sin(twineQ+weaveQ*1.6))*fibQ;
          float threadA=sin(33.*angleQ+sin(coifPos.y*.055))*.038+.036*cos(76.*angleQ+coifPos.y*.138);
          diffuseColor.rgb*=.94+weaveA+threadA;
          `:kind==='silk'?`
          float radiusQ=length(coifPos.xz);
          float angleQ=atan(coifPos.x,coifPos.z);
          float sQ=angleQ+.004*sin(coifPos.y*.135+angleQ*43.)+.004*cos(angleQ*21.-.071*radiusQ);
          float fadeQ=1.-smoothstep(1.1,3.9,length(fwidth(coifPos)));
          float fiberQ=.166*cos(sQ*478.)+.061*sin(692.*sQ+.6)+.125*sin(sQ*212.);
          diffuseColor.rgb*=(.9+fiberQ*fadeQ+.13*sin(sQ*88.)+.11*cos(sQ*144.)+.086*sin(sQ*46.))*(.38+.62*smoothstep(30.,63.,radiusQ));
          `:''));
        if(kind==='gilt'||kind==='gem'){
          shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
            vec3 rr=reflect(-normalize(vViewPosition),normal);
            float fran=1.-abs(dot(normal,normalize(vViewPosition)));
            float f1=max(0.,dot(rr,normalize(vec3(-.72,.56,.3))));
            float f2=max(0.,dot(rr,normalize(vec3(.58,.35,.24))));
            float f3=max(0.,dot(rr,normalize(vec3(.16,.94,-.43))));
            float windowR=pow(f1,21.)+pow(f2,40.)*.51+.54*pow(f3,18.);
            float rimR=pow(abs(fran),2.64);
            `+(kind==='gilt'?`
            outgoingLight+=diffuseColor.rgb*(.084+.67*windowR+.176*rimR+.076*cos(rr.y*10.)+.042*max(0.,rr.y));
            outgoingLight+=vec3(1.,.81,.56)*(.68*pow(f1,86.)+.29*pow(f2,144.)+.065*rimR);
            `:`
            outgoingLight=outgoingLight*(.67+.29*smoothstep(-1.,.61,rr.y))+diffuseColor.rgb*(.066+.29*rimR);
            outgoingLight+=vec3(.97,.96,1.)*(.42*windowR+1.44*pow(f1,122.)+.51*pow(f2,164.)+.133*rimR);
            `)+`
            #include <opaque_fragment>
          `)
        }
      };
      const obj=base?cap:new T.Mesh(g,material);
      if(base){obj.geometry=g;obj.material=material}
      else {obj.name=name;parent.add(obj)}
      obj.castShadow=obj.receiveShadow=true;
      return obj
    }
    return {ring,bead,cord,seal,append}
  }
  const cloth=batch('藤丝帽胎',{roughness:.75,metalness:.055},'cloth',true);
  const silk=batch('绒纬',{roughness:.59,metalness:.042},'silk');
  const gilt=batch('累丝金饰',{roughness:.41,metalness:.79},'gilt');
  const gem=batch('东珠 红蓝宝石',{roughness:.27,metalness:.06},'gem');
  const gold=0xdda049,bright=0xffce73,old=0x87501e,sable=0x221821,pearl=0xf6edda;
  // 帽圈、帽腹、织胎和绲边。
  cloth.ring(0x151823,[[43,76,93],[43.4,85,109],[46,87,112],[58,87,112],[81,84,103],[98,79,97],[134,45,53],[151,20]]);
  cloth.ring(0x503624,[[54,86,107],[90,96,113],[77,138,145],[60,180,186],[56,185,191]]);
  cloth.ring(0xc59854,[[55,183,189],[59.2,187,193],[64,182,188],[78,164,170],[88,151,157],[102,132,138],[169,45,48],[173,36]]);
  cloth.ring(0x341d19,[[56,178,184],[54.6,183,189],[54.7,187,193],[56,189,195],[59.5,189,195],[62.1,186,192],[62.5,182,188]]);
  for(const [y,r] of [[56.7,189.3],[60.5,188.7],[65.5,181.1],[68.3,178.1],[81,161.4]]){
    gilt.ring(y<64?bright:gold,[[y-.72,r-.39,r+5.61],[y,r+.42,r+6.42],[y+.73,r-.68,r+5.32]],128)
  }
  // 盘金绦带，细绳在两个平面上交叠。
  for(let s of [-1,1]){
    gilt.cord(s<0?0xb3722d:0xe5ae53,t=>{
      let a=t*tau,h=s*4.85*cos(a*71),r=171.5-1.265*h+.62*sin(142*a);
      return[r*sin(a),73.6+h,(r+6)*cos(a)]
    },.91,960,5)
  }
  // 由纬片叠出有厚度的红绒，再以一层可辨认的丝捻散开收尾。
  const warp=(a,r,y,d,j)=>{
    const end=1-j/7;
    let e=end*(.97*sin(41*a)+.79*sin(73*a+1)+.88*sin(122*a)+.81*cos(183*a));
    const bias=(j===0?2.32:1);
    const m=1+e*.005*bias;
    return[r*m*sin(a),y-.609*e*bias,d*m*cos(a)]
  };
  silk.ring(0x601319,[[83,156,162],[88,152,158],[164,48,50],[184,22]],512,warp);
  silk.ring(0x911f27,[[85,156.8,162.8],[91.3,151.7,157.7],[108,129.7,135.2],[128.2,102,106.2],[152,72,75],[174,43,45],[182.2,31],[183,25]],640,warp);
  const reds=[0xb52c28,0x8b1017,0x741019,0xb92720,0xc33422,0xb62726,0x962324,0x690e16,0xd34131,0x801322];
  for(let i=0;i<880;i++){
    const a=(i+.68*rand())*tau/880,tail=147+rand()*11+2.62*sin(a*39)+3.42*sin(17*a+2)+rand()**13*8;
    const h=.57+rand()*.79,jig=.013*rand()+.012*sin(31*a),q=5*rand()-2.35;
    const f=t=>{
      const r=29+(tail-29)*t;
      const A=a+jig*(sin(t*4.3+2.03*a)*.54+t)+t*t*.0035*sin(79*a+q);
      const y=183.4-.768*(r-29)+4.43*sin(t*PI)+q+.91*sin(59*a+.3*q+t*4.84)+.86*sin(a*31);
      return [r*sin(A),y,(r+6*t)*cos(A)]
    };
    silk.cord(reds[Math.floor(rand()*reds.length)],f,h,10,4)
  }
  // 金座、花瓣、珠圈和攒顶。
  gilt.ring(gold,[[175.9,16],[178,30],[180,35],[182.1,35.5],[184,33],[185,28],[189,25],[196,20],[203,13],[211,13],[212,15],[214.2,16],[216,14],[218,11],[224,11],[228,13],[231,9],[233,1]],96);
  for(const [r,y,col] of [[34,183,bright],[24,191,old],[14,208,bright],[15,214,old],[12,222,bright]]){
    gilt.cord(col,t=>[r*sin(t*tau),y,r*cos(t*tau)],1.12,80,6)
  }
  for(let k=0;k<24;k++){
    let a=k*tau/24;
    gilt.bead(k%2?bright:gold,28*sin(a),188,28*cos(a),3.6,2.5,8,a,.54);
    gilt.bead(old,20*sin(a),198,20*cos(a),2.1,1.6,6,a,.78);
    gilt.bead(bright,12.3*sin(a),221,12.3*cos(a),1.31,3.66,1.44,a,-.11);
    if(k%2===0)gem.bead(k%6?pearl:0x78191f,24*sin(a),197,24*cos(a),4.87,5,4.87,a,0,20);
  }
  gem.bead(pearl,0,240,0,14.7,16.1,14.7,0,0,46);
  // 额面金托嵌珠。螺旋卷草和花瓣遵循倾斜的冠面。
  const front=(x,y,z=0)=>[x,78+.72*y+.68*z,177-.686*y+.702*z];
  gilt.bead(old,...front(0,0,0),21,21,4,0,-.787,36);
  for(let j=0;j<22;j++){
    const a=tau*j/22;
    gilt.bead(j%2?bright:gold,...front(18.21*sin(a),18.21*cos(a),1),3.44,3.26,3.56);
    gem.bead(j%2?0x364758:0x9c201e,...front(18.15*sin(a),18.15*cos(a),4),1.72,1.76,1.72);
    gilt.bead(bright,...front(12.93*sin(a),12.93*cos(a),6),1.68);
  }
  gem.bead(0xffebc6,...front(0,0,5),11.6,12.3,8.1,0,-.691,40);
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      gilt.cord(j%2?bright:gold,t=>{
        const a=t*tau*1.17-.87,r=9.1-7*t;
        const x=22.84+13.53*j+r*sin(a),y=(j%2?-1:1)*(4.79+r*cos(a));
        return front(s*x,y,-.0028*x*x+1.37)
      },1.19,28,6)
    }
    gilt.cord(bright,t=>front(s*(17.6+46.5*t),7*sin(t*8.2)-2.1,-.00274*(17.6+46.5*t)**2+2),1.2,35,5)
  }
  cloth.seal();silk.seal();gilt.seal();gem.seal();
  cap.userData.courtFinial=true
}
// 沿用原明黄袍的剪裁、织物法线与蒙皮，在近景补织金和面部遮光。
function regaliaFinish(T,head){
  const body=head.parent,beads=body.getObjectByName('东珠朝珠'),collar=beads?.parent;
  if(!collar||beads.userData.finished)return;
  beads.userData.finished=true;
  const silk=new Map();
  body.traverse(o=>{
    if(!o.isMesh||o.material?.map?.image?.tagName!=='CANVAS'||o.material.map.image.height!==1024)return;
    const source=o.material,sz=source.map.image.width;
    if(![1024,512].includes(sz)||source.map.wrapS!==T.RepeatWrapping)return;
    if(silk.has(source)){o.material=silk.get(source);return}
    const m=source.clone();m.onBeforeCompile=function(shader,renderer){
      source.onBeforeCompile.call(this,shader,renderer);
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec2 rp=vMapUv*vec2(${sz===1024?'1024.':'512.'},1024.);
        float yarn=1.-smoothstep(1.12,4.7,length(fwidth(rp)));
        vec2 wp=rp+vec2(.43*sin(rp.y*.3),.29*cos(rp.x*.57));
        vec2 braid=vec2(wp.x+wp.y*.44,wp.x-wp.y*.44);
        float sel=mod(floor(wp.x/3.)+floor(wp.y/3.),2.);
        float row=sin(3.09*wp.x+.52*sin(1.44*wp.y));
        float warp=sin(3.12*wp.y+1.13*cos(1.072*wp.x));
        float divot=exp(-length(mod(wp,vec2(6.,5.))-vec2(2.54,2.37))*1.46);
        float stitch=.092*mix(row,warp,sel)+.129*divot;
        float petal=.83*cos(.621*wp.x+.62*sin(wp.y*.14))+.62*sin(.724*wp.y+.49*cos(wp.x*.184));
        float paisley=sin(.238*wp.y+sin(.276*wp.x)*2.37+petal*.249);
        float inlay=smoothstep(.571,.899,paisley)*smoothstep(.051,.491,diffuseColor.r);
        float lustre=.067*petal+.093*cos(.31*wp.x+.88*sin(.043*wp.y))+.271*inlay-.043;
        float isGold=smoothstep(.257,.62,diffuseColor.r-diffuseColor.b);
        diffuseColor.rgb*=vec3(.786,.864,.83)*(.915+yarn*(stitch+lustre)+.066*inlay);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.91,.832,.787),isGold);
        roughnessFactor=clamp(roughnessFactor-.117*inlay-.034*petal,.39,.92);
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        float relief=yarn*(.086*lustre+.216*stitch);
        normal=normalize(normal+vec3(dFdx(relief),dFdy(relief),0.));
      `)
    };
    m.customProgramCacheKey=()=>source.customProgramCacheKey()+'-regalia-'+sz;
    silk.set(source,m);o.material=m
  });
  const {PI,cos,sin}=Math;
  const ring=(name,rows,col,shimmer=.18)=>{
    const p=[],i=[],n=96;
    for(let j=0;j<rows.length;j++){
      for(let k=0;k<n;k++){
        const [y,r,d]=rows[j],a=2*PI*k/n;
        p.push(.001*r*sin(a),.001*(y-2.27*cos(a)+.26*sin(36*a)),.001*d*cos(a));
        if(j){let l=(j-1)*n+k,h=(j-1)*n+(k+1)%n;i.push(l,h,l+n,h,h+n,l+n)}
      }
    }
    const g=new T.BufferGeometry();g.setIndex(i);g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.computeVertexNormals();
    const m=new T.MeshStandardMaterial({color:col,roughness:.53,metalness:shimmer,side:T.DoubleSide});
    const part=new T.Mesh(g,m);part.name=name;part.castShadow=part.receiveShadow=true;collar.add(part);
  };
  ring('石青领缘',[[-18,54,49],[-3,59,57],[2,72,66],[10,74,68],[22,71,64],[24,61,55],[14,54,49]],0x172638);
  ring('白绫领',[ [17,70,63],[26,67,62],[30,62,58],[29,54,51],[24,53,50],[14,54,51]],0xe6d7b9,.052);
  for(let j=0;j<2;j++)ring('领缘盘金',[[7+8*j,75-2*j,69-2*j],[9+8*j,75-2*j,69-2*j]],0xe0b469,.46);
  collar.children[0].visible=false;
  const m=beads.material=beads.material.clone();
  m.roughness=.326;m.metalness=.176;
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 reflectB=reflect(-normalize(vViewPosition),normal);
      float leftB=pow(max(0.,dot(reflectB,normalize(vec3(-.747,.262,.718)))),25.);
      float pinB=pow(max(0.,dot(reflectB,normalize(vec3(.82,.443,.177)))),84.);
      float edgeB=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.23);
      outgoingLight*=.691+.246*edgeB;
      outgoingLight+=vec3(1.,.88,.694)*(.621*leftB+.497*pinB+.068*edgeB);
      #include <opaque_fragment>
    `)
  };
  m.customProgramCacheKey=()=>'palace-orbs-2'
  const p=[],idx=[],norm=[],col=[],color=new T.Color();
  const sphere=new T.SphereGeometry(1,26,17);
  function pearl(shade,x,y,z,rx,ry=rx,rz=rx){
    const off=p.length/3,A=sphere.attributes.position; color.setHex(shade);
    for(let j=0;j<A.count;j++){
      const a=A.getX(j),b=A.getY(j),c=A.getZ(j);
      p.push(x+a*rx,y+b*ry,z+c*rz);norm.push(a,b,c);col.push(color.r,color.g,color.b);
    }
    for(let j of sphere.index.array)idx.push(off+j)
  }
  for(let s of [-1,1]){
    // 连续覆盖肩部的旧绳芯，前后两列明珠由肩弧过渡到胸前。
    const path=new T.CatmullRomCurve3([[s*.113,0,.083],[s*.119,-.003,.022],[s*.094,-.018,-.076],[0,-.045,-.107]].map(a=>new T.Vector3(...a)));
    for(let k=0;k<13;k++){
      const t=(k+1.14)*.075;
      const a=path.getPointAt(t);
      pearl(k===7?0x8d1915:k%3===2?0xca9b47:0xffebc2,a.x,a.y,a.z,.0101);
      const b=path.getPointAt(t-.037);
      pearl(0xbd8e49,b.x,b.y,b.z,.0074)
    }
    for(let j=0;j<3;j++)pearl(j===1?0xe7b359:0x9a642b,.0062*s+j*.0052*s,.004-j*.0008,.0707-j*.001,.0048,.0027,.003);
  }
  pearl(0xda9e42,0,.005,.071,.0071,.0071,.0045);
  pearl(0x873329,0,.005,.0747,.0046,.0044,.0031);
  const g=new T.BufferGeometry();g.setIndex(idx);
  for(let [key,array] of [['position',p],['normal',norm],['color',col]])g.setAttribute(key,new T.Float32BufferAttribute(array,3));
  const chain=new T.Mesh(g,m);chain.name='珍珠领扣';chain.castShadow=chain.receiveShadow=true;collar.add(chain);sphere.dispose()
}

function* throneCourt(T,hall){
  const {sin,cos,PI,min,max}=Math,V=(...a)=>new T.Vector3(...a);
  const smooth=(x,a,b)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
  const group=new T.Group();group.name='回忆 · 御前班列';group.visible=false;hall.add(group);
  const officers=[],temp=V(),aim=V(),pose=(unit,t)=>unit.pose({time:t,dt:.026,phase:0,speed:0});
  const palm=new T.Quaternion(),down=V(0,-1,0);
  const shade=hall.children.find(item=>item.isMesh&&item.material?.isMeshBasicMaterial)?.material;
  const footShade=new T.PlaneGeometry(.99,.79);
  function actor(role,x,z,yaw,age,id,level=1){
    const u=za(role==='player'?rV(1,2):{role,seed:id,age,level,job:'wait'});
    u.g.position.set(x,.019,z);u.g.rotation.y=yaw;group.add(u.g);
    if(shade){
      const m=new T.Mesh(footShade,shade);m.rotation.x=-PI/2;m.position.set(x,.023,z);group.add(m)
    }
    return u
  }
  for(const sign of [-1,1]){
    for(let j=0;j<5;j++){
      const index=officers.length,phase=index*2.399+.23,step=sin(phase*1.87);
      const o=actor(['duty','clerk','attendant','duty','clerk'][j],sign*(1.152+j*.106)+.049*step,
        -.93+j*.733+.057*cos(phase),-sign*(1.06+j*.244+.075*step),31+7*j,1010+j*723+sign*325);
      const row={o,sign,j,phase,step,dy:0,dz:0,cross:index%3===0?1:-1};
      o.g.userData.pillion={twist:0,lean:.128,lower:.255,bank:0};
      o.g.userData.storyHold=(s,arm,pole)=>{
        arm.wrist.set(s*(.076+.01*step),1.069+.049*step+s*row.cross*.021+row.dy,.255+row.dz);
        pole?.set(.58*s,-.81,-.66)
      };
      o.g.userData.storyGrip=(s,hand,support,i)=>{
        palm.setFromUnitVectors(down,temp.set(-s,.06*row.cross,.352).normalize());
        hand.quaternion.copy(palm);hand.rotateY(s*(.72+row.cross*.22));
        const f=support.tools?.[i]?.mesh?.morphTargetInfluences;if(f)f[4]=.602+.132*s*row.cross
      };
      officers.push(row);yield
    }
  }
  const hero=actor('player',.042,1.896,PI,25,12,2);yield;
  const guard=actor('duty',-.38,1.40,1.018,46,2934,2);yield;
  const actShun=shootShun(T,hero);
  let hit=0,brace=0;
  hero.g.userData.storyFoot=(sign,leg,pole)=>{
    leg.foot.set(.127*sign,.481,-.396);leg.roll=.98;pole.set(.18*sign,-.81,1)
  };
  hero.g.userData.storyHold=(s,arm,pole)=>{
    arm.wrist.set(s*.182,.852,.405);pole?.set(s*.43,-.31,-.68)
  };
  guard.g.userData.storyHold=(s,arm,pole)=>{
    if(s<0){arm.wrist.set(-.188,.935,.144);return}
    const lift=brace;
    temp.set(.255+.259*lift,1.016+.429*lift,.148+.08*lift);
    temp.lerp(aim,hit);temp.sub(arm.shoulder).clampLength(.094,.558).add(arm.shoulder);
    arm.wrist.copy(temp);pole?.set(.71,-1,-.16)
  };
  guard.g.userData.storyGrip=(s,hand,support,i)=>{
    if(s<0)return;
    palm.setFromUnitVectors(down,temp.set(-.81,.58,.426).normalize());
    hand.quaternion.slerp(palm,max(brace,hit));
    const f=support.tools?.[i]?.mesh?.morphTargetInfluences;if(f)f[4]=.044
  };
  function tick(k,t){
    group.visible=true;
    const local=k<.40?k*8.5:k<.63?3.4+(k-.40)*2.61:4+(k-.63)*9.45;
    const flinch=smooth(k,.514,.568)*(1-smooth(k,.647,.871));
    brace=smooth(k,.183,.405)*(1-smooth(k,.473,.655));hit=smooth(k,.434,.515)*(1-smooth(k,.531,.612));
    hero.g.position.y=-.496-.075*flinch-.079*smooth(k,.62,.89);
    hero.g.userData.pillion={twist:.32*flinch,lean:.40-.092*flinch+.32*smooth(k,.63,.89),bank:.242*flinch,lower:.227+.19*flinch};
    pose(hero,t);hero.head.rotation.y+=.49*flinch;hero.head.rotation.z+=.173*flinch;
    actShun(t,smooth(k,.511,.551),-.82+.91*brace);if(flinch>.15)hero.head.userData.blink?.(flinch);
    guard.g.rotation.y=1.064-.11*brace+.16*hit;
    guard.g.userData.pillion={twist:.17*brace-.26*hit,lean:.125+.216*hit,bank:.085*hit,lower:.257};
    aim.set(-.08,-.059,.108);hero.head.localToWorld(aim);guard.g.worldToLocal(aim);
    pose(guard,t);
    guard.head.rotation.x+=.108+.123*brace+.036*cos(local*2.33);
    guard.head.rotation.y+=.109-.154*hit+.039*sin(2.6*local);
    guard.head.userData.say?.(.19*brace*(1+sin(local*19)),.08,t,.35,0);
    guard.head.userData.blink?.(.78*(1-smooth(Math.abs(local-3.768),.012,.078)));
    for(let i=0;i<officers.length;i++){
      // 大臣先听到呵斥，近处的侍人先缩肩，后排晚一些垂目。
      const row=officers[i],{o,sign,j,phase,step}=row;
      const dt=local-3.7-.066-.057*j-.043*step;
      const startle=smooth(dt,0,.164)*(1-smooth(dt,.23,.79));
      const lower=smooth(dt,.13,.682)*(1-smooth(dt,1.54,3.61));
      const breath=sin(local*(1.97+.228*step)+phase);
      const glance=smooth(local,1.58+.12*j,2.43+.148*j)*(1-smooth(dt,.15,.94));
      const q=o.g.userData.pillion;
      q.lean=.106+.039*step+.016*breath+.088*lower-.039*startle;
      q.lower=.177+.049*step+.109*lower+.029*breath-.026*startle;
      q.bank=.011*cos(phase+local*1.1)+sign*.027*startle;
      q.twist=sign*(.023*sin(phase+local)+.064*glance);
      row.dy=.008*breath+.028*startle-.018*lower;
      row.dz=.043*step+.013*breath+.028*lower;
      pose(o,t+i*.647);
      o.head.rotation.x+=.066*lower+.043*startle+.022*sin(local*1.36+phase);
      o.head.rotation.y+=sign*(.16+.076*step)*glance+.043*sin(local*1.23+phase);
      o.head.rotation.z+=.022*cos(phase+local*.92)-.028*sign*startle;
      const blink=(local+phase)%(2.91+.432*step);
      o.head.userData.blink?.(max(.84*startle,1-smooth(Math.abs(blink-.122),.015,.096)))
    }
  }
  return {group,tick,hero,guard}
}
// 金漆雕龙宝座、围屏和帷殿。静态构件按材质烘成批次，纹样只绘制一次。

function* buildThroneHall(T,hall,light){
  const {sin,cos,PI,abs,max,min}=Math,tau=2*PI,V=(...a)=>new T.Vector3(...a);
  const gold=0xe3a357,mid=0x975021,glint=0xf7cd82,root=0x70370f,shadow=0x431807;
  const red=0x671d13,lacquer=0x952c1d,teal=0x123c3b,green=0x1b615a,ink=0x17120f;
  const bins=[0,1,2].map(()=>({points:[],normals:[],colors:[],indices:[]}));
  const paint=new T.Color(),up=V(0,1,0),rot=new T.Quaternion();
  const boxGeo=new T.BoxGeometry(1,1,1),ballGeo=new T.SphereGeometry(1,12,8);
  const cube=(m,k,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>append(m,k,boxGeo,x,y,z,w,h,d,rx,ry,rz);
  const bead=(m,k,x,y,z,w,h=w,d=w,rz=0)=>append(m,k,ballGeo,x,y,z,w,h,d,0,0,rz);
  const trs=new T.Matrix4(),normal=new T.Matrix3(),p=V(),e=new T.Euler();
  function append(m,k,g,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    const b=bins[m],base=b.points.length/3,{position,normals,normal:n}=g.attributes;
    if(rx?.isQuaternion)rot.copy(rx);else rot.setFromEuler(e.set(rx,ry,rz,'YXZ'));
    trs.compose(V(x,y,z),rot,V(w,h,d));normal.getNormalMatrix(trs);paint.set(k);
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(trs);b.points.push(p.x,p.y,p.z);
      p.fromBufferAttribute(n,i).applyNormalMatrix(normal);b.normals.push(p.x,p.y,p.z);
      const f=m===0?.82+.18*min(1,max(0,(y+.05)/1.6)):1;
      b.colors.push(f*paint.r,f*paint.g,f*paint.b)
    }
    if(g.index)for(const i of g.index.array)b.indices.push(base+i);
    else for(let i=0;i<position.count;i++)b.indices.push(base+i)
  }
  function tube(m,k,path,r,sides=7,segs=0){
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(path.map(q=>V(...q))),segs||max(14,path.length*3),r,sides);
    append(m,k,g);g.dispose()
  }
  const cyl=new T.CylinderGeometry(1,1,1,16);
  function rod(m,k,a,b,r,d=r,n=10){
    const v=V(...a),w=V(...b),u=w.clone().sub(v),g=d===r?cyl:new T.CylinderGeometry(d/r,1,1,n);
    v.lerp(w,.5);const h=u.length();rot.setFromUnitVectors(up,u.normalize());
    append(m,k,g,v.x,v.y,v.z,r,h,r,rot);if(g!==cyl)g.dispose()
  }
  function ridge(m,k,x,y,z,r,thickness,ry=0,rx=0){
    const g=new T.TorusGeometry(r,thickness,8,44);append(m,k,g,x,y,z,1,1,1,rx,ry);g.dispose()
  }
  function batch(){
    bins.forEach((b,i)=>{
      if(!b.indices.length)return;
      const g=new T.BufferGeometry();
      for(const [name,key] of [['position','points'],['normal','normals'],['color','colors']])
        g.setAttribute(name,new T.Float32BufferAttribute(b[key],3));
      g.setIndex(b.indices);g.computeBoundingSphere();
      const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:[.36,.76,.54][i],metalness:[.28,.04,.12][i],side:i===1?T.DoubleSide:T.FrontSide});
      if(!i)gild(mat);const mesh=new T.Mesh(g,mat);mesh.name=['雕龙髹金','帷帐与朱柱','青绿彩画'][i];
      mesh.castShadow=true;mesh.receiveShadow=true;hall.add(mesh)
    })
  }
  // Keep long brush strokes in order even when the player arrives on
  // horseback or re-enters midway through the first chapter.
  function finishDrawing(steps){
    for(;;){const part=steps.next();if(part.done)return part.value}
  }
  function textile(...args){return finishDrawing(weave(...args))}
  function* weave(w,h,draw){
    // Keep every sample of the carved dragon: it also drives the relief.
    const ratio=light&&w*h>240000&&!(w===1280&&h===1280)?.5:1;
    const canvas=document.createElement('canvas');canvas.width=w*ratio;canvas.height=h*ratio;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.scale(ratio,ratio);
    const work=draw(ctx,w,h);
    if(work?.next)yield* work;
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return map
  }
  function panel(map,x,y,z,w,h,rx=0,ry=0,opts={}){
    const mat=map.isMaterial?map:new T.MeshStandardMaterial({map,roughness:.77,metalness:.03,...opts});
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);mesh.rotation.set(rx,ry,0,'YXZ');
    mesh.position.set(x,y,z);mesh.receiveShadow=true;hall.add(mesh);return mesh
  }
  function border(ctx,w,h,pad,step,col){
    ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.strokeRect(pad-4,pad-4,w-2*pad+8,h-2*pad+8);
    for(let i=0;i<4;i++){
      ctx.save();ctx.translate(i===1||i===2?w:0,i>1?h:0);ctx.rotate(PI*.5*i);
      const n=Math.floor(((i%2?h:w)-pad*2)/step);
      for(let j=0;j<n;j++){
        const x=pad+j*step,s=.22*step;ctx.beginPath();ctx.moveTo(x,pad+s);
        ctx.lineTo(x,pad);ctx.lineTo(x+3*s,pad);ctx.lineTo(x+3*s,pad+3*s);ctx.lineTo(x+s,pad+3*s);ctx.lineTo(x+s,pad+s);ctx.lineTo(x+2*s,pad+s);ctx.lineTo(x+2*s,pad+2*s);ctx.stroke()
      }
      ctx.restore()
    }
  }
  function cloud(ctx,x,y,a){
    ctx.save();ctx.translate(x,y);ctx.scale(a,a);
    ctx.beginPath();ctx.moveTo(-43,5);ctx.bezierCurveTo(-22,9,-38,-8,-18,-6);
    ctx.bezierCurveTo(-11,-22,7,-20,8,-9);ctx.bezierCurveTo(22,-15,34,-1,15,2);
    ctx.bezierCurveTo(11,6,23,10,43,9);ctx.bezierCurveTo(19,16,6,9,-8,8);ctx.bezierCurveTo(-2,2,9,-3,5,-8);
    ctx.bezierCurveTo(-1,1,-6,-3,-10,-1);ctx.bezierCurveTo(-18,3,-19,9,-43,5);ctx.stroke();ctx.restore()
  }
  // 泥金、金箔的细裂与金属环境反光。材质变亮的位置随镜头改变。
  let state=54712;
  const rn=()=>((state=(1664525*state+1013904223)>>>0)/4294967296);
  function gild(mat){
    mat.metalness=.59;mat.roughness=.41;
    mat.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 gpos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n gpos=position;');
      s.fragmentShader='varying vec3 gpos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 grain=fract(floor(gpos*370.)*vec3(.1183,.1759,.2283));
        grain+=dot(grain,grain.zxy+19.53);
        float m=fract((grain.x+grain.z)*grain.y);
        diffuseColor.rgb*=.94+.05*m+.061*sin(gpos.y*253.+.87*sin(gpos.x*70.+gpos.z*151.));
      `).replace('#include <opaque_fragment>',`
        vec3 r=reflect(-normalize(vViewPosition),normal);
        float reflection=.072+.83*pow(max(0.,dot(r,normalize(vec3(-.6,.29,.6)))),17.)+1.2*pow(max(0.,dot(r,normalize(vec3(.34,.39,-.1)))),9.);
        reflection+=.23*pow(1.-abs(r.x-.02),8.);
        outgoingLight+=reflection*diffuseColor.rgb*(.69+.4*m);
        #include <opaque_fragment>`);
    }
  }
  // 手工雕刻后罩清漆的面板，用凹凸压纹保留斜光下的细部。
  function carve(canvas,depth=.0017){
    const mat=new T.MeshStandardMaterial({map:canvas,bumpMap:canvas,bumpScale:depth});gild(mat);return mat
  }
  function aging(...args){finishDrawing(grain(...args))}
  function* grain(g,w,h,f=1){
    // Evaluate sin(x+y) by rows. Keep grain order and the same colour
    // transform without five transcendental operations for each pixel.
    const step=w/g.canvas.width;
    w=g.canvas.width;h=g.canvas.height;
    const b=g.getImageData(0,0,w,h),a=b.data,thread=new Float64Array(5*w);
    for(let i=0;i<w;i++){
      const x=i*step;
      thread[i]=.023*sin(.51*x);
      thread[i+w]=sin(.13*x);thread[i+2*w]=cos(.13*x);
      thread[i+3*w]=sin(.036*x);thread[i+4*w]=cos(.036*x)
    }
    let offset=0;
    for(let j=0;j<h;j++){
      if(j%112===0)yield;
      const y=j*step,base=.029*sin(y*.84),bend=.73*sin(.042*y),cross=.062*sin(.021*y);
      const a1=.032*cos(.17*y),a2=.032*sin(.17*y),b1=cross*cos(bend),b2=cross*sin(bend);
      for(let x=0;x<w;x++,offset+=4){
        const line=a1*thread[x+w]+a2*thread[x+2*w],weft=b1*thread[x+3*w]+b2*thread[x+4*w];
        const t=1+f*((rn()-.5)*.17+base+thread[x]+line+weft);
        a[offset]*=t;a[offset+1]*=t;a[offset+2]*=t
      }
    }
    g.putImageData(b,0,0)
  }
  function grad(g,a,b,c,d,...colors){const f=g.createLinearGradient(a,b,c,d);colors.forEach((v,i)=>f.addColorStop(i/(colors.length-1),v));return f}
  // 回纹、缠枝莲与如意云纹，使用一致的描金比例。
  function ic(g,d,fill,stroke,w=1){
    const p=new Path2D(d);
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
  }
  function curl(g,x,y,r,a=0){
    g.save();g.translate(x,y);g.rotate(a);g.scale(r,r);
    for(const s of [-1,1]){
      g.scale(1,s);
      const d='M-55 0 Q-43 -27 -27 -28 C-41 -17 -19 -3 -13 -15 C-7 -24 -14 -27 -16 -20 C-24 -19 -24 -34 -10 -30 Q14 -45 30 -20 Q44 -13 54 -18 Q45 -5 28 -8 C9 -22 -2 -6 7 -4 Q20 -3 24 -10 Q23 -3 15 0';
      ic(g,d,grad(g,0,-39,0,0,'#ffe297','#b07026','#5e2d0c','#efbd65'),'#401709',2);
      ic(g,'M-50 -2 C-24 -36 -17 17 -3 -13 Q0 -25 16 -22 M6 -37 Q16 -15 37 -15',null,'#f7c876',2);
      g.scale(1,s)
    }
    g.restore()
  }
  const rug=yield* weave(2560,1840,function*(g,w,h){
    const f=g.createRadialGradient(w*.46,h*.58,180,w*.53,h*.42,1540);
    f.addColorStop(0,'#761a1b');f.addColorStop(.39,'#5c1818');f.addColorStop(.81,'#270f11');f.addColorStop(1,'#140a07');
    g.fillStyle=f;g.fillRect(0,0,w,h);
    g.globalAlpha=.17;
    for(let i=0;i<25;i++)for(let j=0;j<20;j++){
      const x=i*108+(j%2)*54,y=j*96;
      g.save();g.translate(x,y);g.strokeStyle='#dcad6b';g.lineWidth=1.3;
      for(let k=0;k<8;k++){g.rotate(PI/4);g.beginPath();g.ellipse(0,25,8,21,0,0,tau);g.stroke()}
      g.restore()
    }
    g.globalAlpha=.7;
    border(g,w,h,17,36,'#ae773f');border(g,w,h,106,21,'#8c633b');
    g.save();g.translate(w/2,h/2);g.scale(1.04,1);
    for(const [r,d,k] of [[597,4,'#9b6030'],[604,1,'#d1ab57'],[662,2,'#b5833d'],[668,3,'#9a5727']]){
      g.lineWidth=d;g.strokeStyle=k;g.beginPath();g.arc(0,0,r,0,tau);g.stroke()
    }
    for(let j=0;j<64;j++){
      g.rotate(tau/64);curl(g,0,632,.626,j%2?PI:0)
    }
    for(let j=0;j<16;j++){
      g.rotate(tau/16);g.save();g.translate(0,682);
      g.globalAlpha=.53;lotus(g,0,38,.58);
      for(const s of [-1,1]){
        g.save();g.scale(s,-1);
        const d='M9 -31 C80 44 179 -18 116 -51 C78 -72 63 -41 81 -27 S93 -56 105 -33 C101 -14 134 -16 139 -27 M36 -22 C62 -82 108 -73 148 -58';
        ic(g,d,null,'#7b3722',6);ic(g,d,null,'#ce9148',2);leaf(g,36,-17,2.4,.82);
        g.restore()
      }
      g.restore()
    }
    g.restore()
    for(const s of [-1,1])for(const d of [-1,1]){
      g.save();g.translate(w/2+s*915,h/2+d*401);
      for(let j=0;j<12;j++){
        g.rotate(PI/6);
        lotus(g,174,0,.72);curl(g,172,0,.54,PI/2)
      }
      lotus(g,0,0,1.63);g.restore()
    }
    g.globalAlpha=1;
    for(let j=0;j<17000;j++){
      const x=rn()*w,y=rn()*h;
      g.fillStyle=j%2?'#d0a67318':'#13080b2f';g.fillRect(x,y,1+rn()*9,2)
    }
    g.fillStyle='#15060542';g.fillRect(0,0,w,h);
    yield* grain(g,w,h,2)
  });
  yield;
  cube(1,0x30201e,0,-.052,0,6.94,.128,4.96);
  panel(rug,0,.016,0,6.66,4.78,-PI/2,0,{bumpMap:rug,bumpScale:.003,roughness:1}).name='行殿 · 朱毯';
  // 围屏上方露出的一线阴刻棂花。
  const lintel=textile(1024,512,(g,w,h)=>{
    g.fillStyle=grad(g,0,0,0,h,'#100d0a','#411309','#170907');g.fillRect(0,0,w,h);
    for(let i=0;i<12;i++)for(let j=0;j<7;j++){
      const x=i*96,y=j*96;
      g.save();g.translate(x,y);g.rotate(PI/4);
      for(const u of [31,36,64]){g.strokeStyle=u===31?'#090403':u===36?'#61231b':'#231210';g.lineWidth=u===36?2:6;g.strokeRect(-u,-u,2*u,2*u)}
      g.restore()
    }
    border(g,w,h,7,27,'#764022');aging(g,w,h,1.3)
  });
  const trim=new T.MeshStandardMaterial({map:lintel,roughness:.77});
  for(let i=-2;i<=2;i++){
    panel(trim,1.227*i,2.853,-1.903,1.23,.937);
    for(const y of [3.192,3.227,3.245])cube(0,y===3.227?root:mid,1.227*i,y,-1.837,1.233,.019,.13)
  }
  for(let j=-14;j<=14;j++){
    const x=j*.256;
    for(const s of [-1,1])cube(0,root,x+s*.04,3.34,0,.01,.023,4.71)
  }
  // 七扇青绿山水屏，连景分绘；石青、松石、赭石之间留出雾气。
  yield;
  const screen=yield* weave(3584,1536,function*(g,w,h){
    g.fillStyle=grad(g,0,0,0,h,'#092125','#183a3c','#55645a','#a0926b','#253f3b','#051719');g.fillRect(0,0,w,h);
    g.lineWidth=1.3;
    for(let i=0;i<360;i++){
      const x=rn()*w,y=rn()*h;
      g.strokeStyle='#e6ae5549';
      cloud(g,x,y,1+rn()*1.5);
    }
    for(let i=0;i<8;i++){
      yield;
      let x=0,y0=390+i*137,gnd=[];
      const peaks=[0,1,2,3,4,5].map(()=>[rn()*w,70+rn()*270,70+140*rn()]);
      for(;x<=w+8;x+=2){
        let y=y0+147*sin(x*.0065+4.7*i)+34*sin(x*.041+i)+8*sin(x*.32)+rn()*12;
        for(const [a,b,c] of peaks)y-=b*Math.exp(-1.7*((x-a)/c)**2);
        gnd.push(y)
      }
      g.beginPath();g.moveTo(0,h);
      gnd.forEach((y,i)=>g.lineTo(i*2,y));g.lineTo(w,h);g.closePath();
      const color=['#687268','#596258','#43534f','#294449','#17383a','#102e30','#0e2422','#071d1b'][i];
      g.fillStyle=grad(g,0,y0-218,0,y0+228,color,color,i<4?'#a49770':'#243f39');g.fill();
      g.strokeStyle='#c6a865b0';g.lineWidth=1.65;g.stroke();
      g.save();g.clip();
      for(let j=0;j<1800;j++){
        if(j%600===0)yield;
        const x=rn()*w,y=gnd[x/2|0]+rn()*240-24,l=10+rn()*91,a=rn()*40-20;
        g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x-a*.4,y+10,x+a+6,y+l*.7,x+a,y+l);
        g.lineWidth=.7+1.9*rn();g.strokeStyle=j%3?'#e8c88835':'#050b112f';g.stroke()
      }
      g.restore()
      if(i>2)for(let j=0;j<60;j++){
        const x=rn()*w,y=gnd[x/2|0]+rn()*55;
        g.save();g.translate(x,y);const v=(.25+.5*rn())*i/4;g.scale(v,v);
        ic(g,'M0 22 Q3 0 -2 -12 T0 -69 M0 -8 Q3 -38 32 -32 M-1 -27 Q-12 -42 -21 -44 M-2 -48 Q12 -49 16 -58',null,'#131913',3);
        for(const [cx,cy] of [[3,-67],[-21,-41],[32,-32],[16,-58]]){
          for(let m=0;m<12;m++){g.beginPath();g.ellipse(cx+rn()*28-14,cy+rn()*12-6,5+rn()*6,3+rn()*4,0,0,tau);
          g.fillStyle=m<6?'#152826':'#162e29';g.fill();g.strokeStyle='#af945288';g.lineWidth=.55;g.stroke()}
        }g.restore()
      }
    }
    for(let j=0;j<20;j++){
      const v=j<10?1:-1,x=v>0?190+rn()*792:w-190-rn()*792,y=125+rn()*355;
      g.save();g.translate(x,y);const q=.29+rn()*.9;g.scale(q*v,q);g.rotate(rn()*.52-.26);
      ic(g,'M -35 5 Q-28 -4 -13 -4 C -15 -16 -24 -21 -26 -32 Q -14 -29 -6 -16 Q 4 -37 14 -37 Q12 -14 7 -6 C19 -6 18 -13 32 -13 L46 -12 Q26 -11 23 -6 Q13 5 -5 3 L-34 8 L-13 2Z','#c8bd95','#b79b66',.8);
      ic(g,'M 4 -20 L 14 -37 Q 17 -30 11 -21 L 10 -27 L7 -19 L6 -23 Z','#0b1718');
      g.restore()
    }
    for(let i=0;i<7;i++){
      g.save();g.translate(i*512,0);
      border(g,512,h,11,25,'#c19754');
      g.strokeStyle='#a0864a';g.lineWidth=2;g.strokeRect(41,42,430,h-84);g.lineWidth=1;g.strokeRect(48,48,416,h-96);
      const f=g.createRadialGradient(256,600,26,256,603,900);f.addColorStop(0,'#00000004');f.addColorStop(1,'#0d0707cc');g.fillStyle=f;g.fillRect(0,0,512,h);
      g.restore()
    }
    yield* grain(g,w,h,.69)
  });
  yield;
  const topDecor=textile(800,184,(g,w,h)=>{
    g.fillStyle=grad(g,0,0,0,h,'#170b09','#632c10','#1d0f08');g.fillRect(0,0,w,h);
    for(let i=0;i<5;i++){curl(g,80+i*160,92,1.5,i%2?PI:0)}
    border(g,w,h,4,21,'#c58c46');aging(g,w,h)
  });
  for(let i=-3;i<=3;i++){
    yield;
    const x=.764*i,y=2.79-.053*i*i;
    cube(1,0x351313,x,y/2,-1.846,.77,y,.13);
    const piece=screen.clone();piece.repeat.set(1/7,1);piece.offset.set((i+3)/7,0);piece.needsUpdate=true;
    panel(piece,x,(y-.214+.363)*.5,-1.775,.676,y-.214-.363);
    for(const [offset,w,d,k] of [[.372,.031,.114,0x41150a],[.354,.012,.103,mid],[.344,.009,.088,gold],[.333,.005,.089,mid]])
      for(let s of [-1,1])cube(0,k,x+s*offset,y/2+.004,-1.782,w,y+.032,d);
    for(const h of [.086,.291,y-.112]){
      panel(carve(topDecor),x,h,-1.762,.678,.14);
      for(const d of [-.078,.078])cube(0,mid,x,h+d,-1.753,.674,.011,.051)
    }
    for(const h of [.152,.195,.36,y-.207,y-.016,y+.019])cube(0,h>y?gold:mid,x,h,-1.763,.77,.014,.066)
    for(const s of [-1,1]){
      const path=[[.38*s,y,-1.752],[.33*s,y+.052,-1.752],[.168*s,y+.053,-1.752],[.115*s,y+.11,-1.752],[0,y+.125,-1.752]];
      for(let d=0;d<3;d++)tube(0,[mid,root,gold][d],path.map(([a,b,c])=>[x+a,b-d*.011,c+d*.012]),[.018,.015,.006][d])
    }
  }
  // 朱髹楠木柱、斗拱和横枋。门扇打开，殿内通道宽于双骑。
  for(const s of [-1,1]){
    for(const z of [-2.12,1.96]){
      const x=3*s;
      rod(1,red,[x,.11,z],[x,3.29,z],.142,.124,22);
      for(const [y,r,h,k] of [[.084,.248,.135,0x544a3e],[.19,.201,.107,0x796244],[.268,.164,.061,mid],[.323,.151,.019,gold],[2.72,.15,.042,mid],[2.77,.15,.018,gold],[2.921,.163,.19,teal],[3.025,.198,.041,gold]])
        rod(y<.26?1:0,k,[x,y-h*.5,z],[x,y+h*.5,z],r);
      for(let i=0;i<3;i++){
        cube(2,i%2?green:teal,x,3.1+.122*i,z,.54+.262*i,.11,.34+.157*i);
        cube(0,mid,x,3.145+.122*i,z,.56+.262*i,.018,.358+.157*i)
      }
      cube(2,teal,0,3.23,z,6.52,.432,.24);
      for(const y of [3.047,3.404])cube(0,mid,0,y,z,6.58,.032,.288);
      for(let i=-10;i<=10;i++){
        ridge(0,mid,i*.277,3.226,z+.132,.088,.009);
        cube(2,green,i*.277,3.23,z+.123,.087,.087,.032,0,0,PI/4)
      }
    }
    const x=s*2.814;
    cube(2,teal,x,3.2,0,.28,.33,4.13);
    // 侧帘向后收拢，在近景机位旁保留通路。
    for(let j=0;j<9;j++){
      const z=-2.23+j*.199,k=j%2?0x4d1510:0x611e14;
      rod(1,k,[s*(3.06+.036*sin(j)),.03,z],[3.02*s,3.08,z],.137,.157)
    }
    for(let j=0;j<7;j++){
      const shift=j*.116;
      tube(1,j%2?0x6d1b13:0x581510,[[s*(2.51+shift),.103,1.912],[s*(2.807+shift*.28),1.24,1.91],
        [s*(2.669+shift*.55),1.999,1.957],[s*(1.892+shift*1.37),3.11,1.913]],.114,8);
    }
    rod(0,gold,[s*2.92,1.148,1.878],[s*2.92,1.244,1.878],.246);
    // 退至边间的雕花隔扇
    for(const y of [.13,.76,2.67])cube(1,red,s*2.561,y,2.14,.972,.089,.082);
    for(const u of [2.11,2.99])cube(1,red,s*u,1.405,2.14,.08,2.605,.08);
    cube(1,0x49140d,s*2.561,.45,2.132,.81,.58,.067);
    for(let j=0;j<=4;j++)cube(0,mid,s*(2.19+j*.178),1.72,2.139,.027,1.84,.025);
    for(let j=0;j<=9;j++)cube(0,mid,s*2.557,.856+j*.192,2.139,.768,.019,.023);
    for(const u of [2.11,2.99])cube(0,gold,s*u,1.41,2.184,.014,2.58,.016);
    // 灯笼
    const lx=s*1.637,lz=1.137;
    rod(0,mid,[lx,2.814,lz],[lx,3.176,lz],.009);
    bead(1,0xb1441a,lx,2.62,lz,.181,.244,.181);
    for(let i=0;i<12;i++){
      const a=tau*i/12;
      tube(0,mid,Array.from({length:9},(_,j)=>{const t=(j-4)*.31,r=.182*cos(t);return [lx+r*cos(a),2.62+.245*sin(t),lz+r*sin(a)]}),.004,4,8)
    }
    for(const y of [2.398,2.844])rod(0,gold,[lx,y-.031,lz],[lx,y+.031,lz],.096);
    rod(1,lacquer,[lx,2.148,lz],[lx,2.39,lz],.035,.012);
  }
  // 轻檐卷棚顶，琉璃绿瓦在檐角翘起。
  cube(1,0x24191a,0,3.46,0,7.06,.12,4.96);
  for(let i=-14;i<=14;i++)cube(2,i%2?red:teal,i*.256,3.386,0,.082,.108,5.19);
  for(const s of [-1,1]){
    cube(2,teal,0,3.995,s*1.186,7.16,.164,2.9,s*.324);
    for(let j=-27;j<=27;j++){
      const x=j*.132,h=.21*Math.pow(abs(j/27),6);
      tube(2,j%2?0x244137:0x325449,[[x,4.53+.11*h,0],[x,4.37+.13*h,s*.84],[x,3.927+.41*h,s*1.67],[x,3.709+h,s*2.717]],.069,6,7);
      bead(2,green,x,3.7+h,s*2.727,.072,.078,.079)
    }
  }
  rod(2,teal,[-3.77,4.562,0],[3.77,4.562,0],.102);rod(0,mid,[-3.77,4.663,0],[3.77,4.663,0],.021);
  // 座身木胎阴刻、叠边、包铜，髹清金。以一张正方形雕龙镶心为尺度。
  const purple=0x330d06,aged=0x6a3511,edge=0xe9bc6f,rich=0xc48336;
  function stroke(path,r,k=rich,n=7){tube(0,k,path,r,n)}
  function detail(path,d=.008,sense=1){
    stroke(path,d*1.12,aged);
    stroke(path.map(([x,y,z])=>[x,y+d*.51,z+d*.62*sense]),d*.69,gold);
    stroke(path.map(([x,y,z])=>[x,y+d*.45,z+d*1.18*sense]),d*.17,glint,5)
  }
  function scroll(path,dx,dy,dz,n=24,k=rich){
    // tapering roll, grown in local space and bent along its tangent
    const cr=new T.CatmullRomCurve3(path.map(([x,y,z])=>V(x,y,z)));
    const f=cr.computeFrenetFrames(n,false),verts=[],idx=[],uv=[];
    const m=11;
    for(let i=0;i<=n;i++){
      const t=i/n,pt=cr.getPointAt(t),r=typeof dx==='number'?dx:dx(t);
      for(let j=0;j<=m;j++){
        const v=tau*j/m;
        const pp=pt.clone().addScaledVector(f.binormals[i],r*cos(v)*(dy||1)).addScaledVector(f.normals[i],r*sin(v)*(dz||1));
        verts.push(pp.x,pp.y,pp.z);uv.push(i/n,j/m);
        if(i<n&&j<m){const a=i*(m+1)+j,b=a+m+1;idx.push(a,a+1,b,b,a+1,b+1)}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();append(0,k,g);g.dispose()
  }
  // 各层贴花。缠枝西番莲为心，云叶围合。
  function leaf(g,u,v,a,size){
    g.save();g.translate(u,v);g.rotate(a);g.scale(size,size);
    const d='M-2 0 C-34 -18 -27 -48 -20 -60 C-24 -37 -3 -59 0 -85 C8 -53 26 -47 20 -63 C32 -32 25 -16 -2 0';
    ic(g,d,grad(g,-21,0,18,0,'#733606','#fff1ac','#b57532','#542509','#ebb956'),'#3f1f0c',2);
    ic(g,'M0 0 Q-5 -21 0 -67 Q1 -35 2 -19 C17 -23 17 -38 14 -47 M-2 -17 Q-17 -22 -17 -41',null,'#81481a',2);
    ic(g,'M-2 0 Q-4 -17 -1 -54 M1 -17 Q16 -24 12 -44',null,'#ffe196',1.8);g.restore()
  }
  function lotus(g,u,v,r){
    g.save();g.translate(u,v);g.scale(r,r);
    for(let j=0;j<8;j++)leaf(g,0,0,j*PI/4,1);
    for(let j=0;j<8;j++)leaf(g,0,0,j*PI/4+.4,.63);
    for(let j=0;j<6;j++){
      g.beginPath();g.arc(0,0,27-4*j,0,tau);g.fillStyle=['#562300','#f3bd5f','#a96528','#fee08e','#a36324','#feea90'][j];g.fill()
    }
    g.restore()
  }
  yield;
  const barMap=textile(1536,208,(g,w,h)=>{
    g.fillStyle=grad(g,0,0,0,h,'#201006','#6d3515','#3f1a09','#612807','#160903');g.fillRect(0,0,w,h);
    for(let j=-1;j<4;j++){
      const x=j*512;
      for(let l=0;l<2;l++){
        g.save();g.translate(x+256*l,104);g.scale(1,l%2?1:-1);
        const vine='M0 0 C40 -12 59 92 139 72 S207 7 256 0 M48 27 C56 -71 131 -99 157 -58 S144 18 112 12 S103 -45 119 -29 M167 53 Q194 33 230 67';
        for(const [width,k] of [[19,'#371809'],[17,'#d49645'],[11,'#764621'],[7,'#efbc68'],[2,'#ffeca1']])ic(g,vine,null,k,width);
        for(const a of [[72,56,-.2,.94],[81,-61,-1.58,.72],[139,71,.8,.88],[194,34,.24,1.07],[137,-65,2.3,.82],[156,-37,-1.13,.43],[201,29,2.62,.91],[33,8,2.63,.85]])leaf(g,...a);
        lotus(g,0,0,1.13);g.restore()
      }
    }
    border(g,w,h,1,15,'#fed069');aging(g,w,h,1.38)
  });
  const lineMap=textile(1024,128,(g,w,h)=>{
    g.fillStyle=grad(g,0,0,0,h,'#ffdb81','#65330c','#412008','#693808','#c18944');g.fillRect(0,0,w,h);
    for(let j=0;j<8;j++)curl(g,64+j*128,64,1.26,j%2?0:PI);
    aging(g,w,h)
  });
  const keyMap=textile(1024,48,(g,w,h)=>{
    g.fillStyle=grad(g,0,0,0,h,'#fed979','#4f2609','#472309','#8c5517','#d3a155');g.fillRect(0,0,w,h);
    for(let j=0;j<32;j++){
      g.save();g.translate(j*32,3);
      const d='M0 1 L28 1 L28 33 L7 33 L7 11 L18 11 L18 21';
      ic(g,d,null,'#8e5122',6);ic(g,d,null,'#ecb960',3.8);g.restore()
    }
    aging(g,w,h)
  });
  const bar=carve(barMap,.002),rolled=carve(lineMap,.002),keyline=carve(keyMap,.0007);
  function ribbon(mat,x,y,z,w,h,angle=0){
    const p=panel(mat,x,y,z,w,h);p.rotation.z=angle;return p
  }
  function caster(x,y,z,r,h){
    // 镂空莲托
    const profile=[[.01,0],[.83,0],[.92,.05],[.86,.12],[.8,.15],[.81,.21],[.96,.24],[1,.36],[.99,.44],[.87,.56],[.66,.67],[.66,.76],[.88,.84],[1,.93],[1,1],[.03,1]];
    const lathe=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*h)),24);
    append(0,mid,lathe,x,y,z);lathe.dispose();
    for(let j=0;j<16;j++){
      const a=tau*j/16;let path=[];
      for(let i=0;i<9;i++){
        const t=i/8,u=.23+.54*t,d=a+.123*sin(tau*t),s=(.88+.17*sin(PI*t*1.5))*r;path.push([x+s*cos(d),y+u*h,z+s*sin(d)])
      }
      stroke(path,r*.05,rich,5)
    }
    for(const [d,u] of [[.91,.056],[.84,.15],[.96,.25],[.74,.7],[.91,.84],[1,.95]])ridge(0,gold,x,y+h*u,z,r*d,.0038,0,PI/2)
  }
  // 托泥、束腰与牙板
  function ledge(y,h,w,d,z,k,lip=true){
    cube(0,k,0,y,z,w,h,d);
    if(lip)for(const [offset,r] of [[-.48,.004],[.42,.007]]){
      const Y=y+h*offset;rod(0,offset<0?aged:gold,[-w/2,Y,z+d/2],[w/2,Y,z+d/2],r);
      for(const s of [-1,1])rod(0,gold,[w*s/2,Y,z-d/2],[w*s/2,Y,z+d/2],r)
    }
  }
  for(const s of [-1,1])for(const z of [.443,-.297])caster(s*.657,.018,z,.077,.061);
  ledge(.083,.024,1.55,.996,.067,mid);
  ledge(.115,.041,1.52,.966,.067,root);
  ribbon(keyline,0,.116,.551,1.509,.035);
  ledge(.151,.026,1.57,.982,.067,rich);
  for(const s of [-1,1])for(const z of [.42,-.301]){
    const x=s*.63;
    caster(x,.161,z,.078,.104);
    const path=[[x,.251,z],[x-s*.037,.289,z],[x-s*.023,.341,z],[x+s*.032,.393,z],[x+.018*s,.468,z]];
    scroll(path,t=>.062+.023*cos(tau*t),1,1,24,mid);
    for(let i=-3;i<=3;i++){
      const a=i*.34;
      stroke(path.map(([u,v,w],j)=>[u+.066*sin(a+j*.17),v,w+(.064+.02*cos(j*PI/2))*cos(a+j*.17)]),.008,rich)
    }
    caster(x,.392,z,.091,.069);
  }
  for(const s of [-1,1]){
    // 凤尾牙子，收曲入腿。
    const path=[[.62,.309],[.56,.34],[.44,.349],[.399,.38],[.37,.349],[.333,.377],[.211,.384],[.117,.365],[.02,.312],[0,.316]];
    const plate=new T.Shape();plate.moveTo(0,.452);plate.lineTo(.633*s,.452);
    for(const [x,y] of path)plate.lineTo(x*s,y);plate.closePath();
    const g=new T.ExtrudeGeometry(plate,{depth:.046,bevelEnabled:true,bevelThickness:.006,bevelSize:.004,bevelSegments:3});
    append(0,aged,g,0,0,.402);g.dispose();
    detail(path.map(([x,y])=>[x*s,y,.455]),.009)
  }
  ledge(.43,.037,1.427,.84,.051,rich);
  ribbon(rolled,0,.419,.475,1.277,.059);
  ledge(.478,.082,1.437,.883,.051,mid);
  ribbon(bar,0,.482,.494,1.416,.069);
  ledge(.533,.019,1.512,.906,.051,rich);
  ledge(.565,.044,1.481,.896,.051,mid);
  ribbon(keyline,0,.565,.501,1.47,.036);
  ledge(.596,.018,1.529,.926,.051,gold);
  for(const s of [-1,1]){
    panel(bar,.721*s,.482,.051,.88,.069,0,PI/2*s);
    panel(keyline,.743*s,.565,.051,.88,.036,0,PI/2*s)
  }
  // 朱红暗花织锦坐褥
  yield;
  const silk=textile(1024,512,(g,w,h)=>{
    g.fillStyle=grad(g,0,0,0,h,'#2f0d07','#541610','#842d16','#bc5926');g.fillRect(0,0,w,h);
    g.globalAlpha=.47;
    for(let i=0;i<17;i++)for(let j=0;j<10;j++)lotus(g,i*64+32*(j%2),j*53,.38);
    g.globalAlpha=1;border(g,w,h,6,24,'#f7b667');aging(g,w,h)
  });
  cube(1,0x771e0e,0,.633,.087,1.214,.074,.736);
  const scat=new T.MeshStandardMaterial({map:silk,roughness:.88});
  panel(scat,0,.671,.087,1.201,.724,-PI/2);panel(scat,0,.635,.457,1.21,.071);
  for(const y of [.606,.664])rod(0,mid,[-.605,y,.458],[.605,y,.458],.006);
  // 冠帽之下留出正中雕龙板，与两厢相接，正面中心高1.137米
  yield;
  const dragon=textile(1280,1280,(g,w,h)=>{
    if(window.yuanDragon&&window.yuanDragon.naturalWidth){g.drawImage(window.yuanDragon,0,0,w,h);return}
    g.fillStyle=grad(g,0,0,w,h,'#8f5b29','#32160b','#391b0a','#804718');g.fillRect(0,0,w,h);
    for(let i=0;i<170;i++)cloud(g,22+rn()*w,26+rn()*h,1.1+rn());
    for(let i=0;i<2;i++){
      border(g,w,h,32+i*41,36,'#d5a761');
      for(let j=0;j<15;j++){
        const a=tau*j/15;curl(g,640+sin(a)*454,640+cos(a)*454,2.01,-a)
      }
    }
    lotus(g,640,640,4.35);aging(g,w,h)
  });
  cube(0,aged,0,1.111,-.308,1.126,1.015,.14);

  const face=carve(dragon,.002);
  // 由压纹灰度恢复高低面，曲面保留凹刻边缘的自遮挡。
  const relief=new T.PlaneGeometry(.95,.95,201,201);
  const values=dragon.image.getContext("2d").getImageData(0,0,1280,1280).data;
  const points=relief.getAttribute("position");
  for(let r=0;r<=201;r++)for(let c=0;c<=201;c++){
    if(!c&&r%61===0)yield;
    const x=Math.round(5+1269*c/201),y=Math.round(5+1269*r/201);
    let lum=0;
    for(let j=-4;j<=4;j+=2)for(let i=-4;i<=4;i+=2){
      const p=4*((y+j)*1280+x+i);lum+=(values[p]*.35+values[p+1]*.55+.1*values[p+2])/255
    }
    const edge=Math.min(1,c/3,r/3,(201-c)/3,(201-r)/3);
    points.setZ(r*202+c,edge*lum*.00050)
  }
  relief.computeVertexNormals();
  const facePanel=new T.Mesh(relief,face);facePanel.position.set(0,1.136,-.221);facePanel.castShadow=true;facePanel.receiveShadow=true;hall.add(facePanel);

  for(const s of [-1,1]){
    for(const [x,d,r,k] of [[.476,-.223,.011,glint],[.488,-.221,.005,aged],[.522,-.227,.008,gold],[.531,-.234,.015,mid],[.548,-.223,.005,edge]]){
      rod(0,k,[x*s,.612,d],[x*s,1.13+x,d],r);
      rod(0,k,[0,1.13+s*x,d],[x,1.13+s*x,d],r);
      rod(0,k,[0,1.13+s*x,d],[-x,1.13+s*x,d],r)
    }
    ribbon(keyline,.505*s,1.138,-.215,.979,.027,PI/2);
    ribbon(keyline,0,1.133+s*.505,-.215,1.027,.026)
  }
  // 随形镶刻的抹角翼板，自压板前缘勾出阴阳线脚。
  yield;
  const sideMap=textile(512,1280,(g,w,h)=>{
    g.drawImage(dragon.image,0,622,352,628,0,h/2,w,h/2);
    g.save();g.translate(w,0);g.scale(-1,1);g.drawImage(dragon.image,925,0,355,640,0,0,w,h/2);g.restore()
  });
  const facing=carve(sideMap,.0025);
  // 各板的浮雕与金边独立成层。对侧花纹翻转，内部线脚不重复贴合。
  function plaque(path,depth,size,material,x,y,z,angle=0,flip=false){
    const shape=new T.Shape();shape.moveTo(...path[0]);for(const p of path.slice(1))shape.lineTo(...p);shape.closePath();
    const block=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.007,bevelThickness:.007,bevelSegments:3});
    append(0,0x77411f,block,x,y,z,1,1,1,0,angle,0);block.dispose();
    const g=new T.ShapeGeometry(shape),uv=g.getAttribute('uv'),pos=g.getAttribute('position');
    const [u,v,width,height]=size;
    for(let k=0;k<uv.count;k++){let f=(pos.getX(k)-u)/width;uv.setXY(k,flip?1-f:f,(pos.getY(k)-v)/height)}
    const m=new T.Mesh(g,material);m.rotation.y=angle;m.receiveShadow=true;
    m.position.set(x+(depth+.008)*sin(angle),y,z+(depth+.008)*cos(angle));hall.add(m);
    return m
  }
  function beadLine(points,r,spacing,facing=0){
    const crv=new T.CatmullRomCurve3(points.map(a=>V(...a))),N=Math.ceil(crv.getLength()/spacing);
    for(let i=0;i<=N;i++){
      const p=crv.getPointAt(i/N),f=crv.getTangentAt(i/N),a=Math.atan2(f.y,f.x)-PI/2;
      bead(0,i%3?rich:gold,p.x,p.y,p.z,r*.78,r,r*.87,a)
    }
  }
  // 祥云掐丝，卷草采用逐渐收窄的透雕曲面。
  function wave(path,r,axis=0){
    scroll(path,t=>r*(1-.76*t),1,1,21,root);
    for(const [f,d,k] of [[0,.62,rich],[-.59,.18,edge],[.59,.21,gold]]){
      const pp=path.map(([x,y,z],i)=>[x+sin(axis)*r*d,y+f*r*(1-.7*i/path.length),z+cos(axis)*r*d]);
      scroll(pp,t=>r*d*(1-.78*t),1,1,20,k)
    }
  }
  yield;
  const crestMap=textile(1700,384,(g,w,h)=>{
    for(let i=0;i<2;i++){
      g.save();g.translate(i*w,0);g.scale(i?-1:1,1);
      g.drawImage(dragon.image,0,958,850,322,0,0,850,384);g.restore()
    }
  });
  const crest=carve(crestMap,.002);
  const endMap=textile(456,990,(g,w,h)=>{
    g.drawImage(dragon.image,909,320,371,575,0,0,w,h);
    g.save();g.globalAlpha=.72;lotus(g,230,189,1.91);g.restore()
  });
  const end=carve(endMap,.003);
  const railMap=textile(1536,690,(g,w,h)=>{
    g.drawImage(dragon.image,0,0,1280,565,0,0,w,h);
  });
  const rail=carve(railMap,.0022);
  const cap=[[0,1.848],[.065,1.842],[.114,1.825],[.147,1.8],[.212,1.802],[.236,1.783],[.249,1.749],[.339,1.745],[.376,1.72],[.39,1.703],[.454,1.706],[.513,1.705],[.551,1.675],[.556,1.641]];
  plaque([...cap,...cap.slice(1).reverse().map(([x,y])=>[-x,y])],.091,[-.562,1.636,1.124,.22],crest,0,0,-.343);
  for(const s of [-1,1]){
    yield;
    const mirrored=(p,z0)=>p.map(([x,y,z=z0])=>[s*x,y,z]);
    const leaf=[[.538,.622],[.538,1.647],[.585,1.601],[.593,1.543],[.628,1.5],[.642,1.459],[.678,1.434],[.744,1.43],[.757,1.401],[.737,1.354],[.739,.622]];
    plaque(leaf.map(([x,y])=>[x*s,y]),.097,[s*.54,.615,s*.22,1.026],facing,0,0,-.336);
    plaque(leaf.map(([x,y])=>[x*s,y]),.089,[s*.538,.616,s*.219,1.023],facing,0,0,-.373);
    detail(mirrored(leaf.slice(1),-.22),.014);
    detail(mirrored(leaf.slice(1).map(([x,y])=>[x-.023,y-.016]),-.223),.005);
    detail(mirrored(cap,-.236),.014);
    detail(mirrored(cap.map(([x,y])=>[x*.969,y-.023]),-.225),.005);
    beadLine(mirrored(cap.slice(0,11).map(([x,y])=>[x,y-.009]),-.219),.006,.014);
    // 冠顶双夔拱火珠，镂空透雕。
    const crestPlume=[[.063,1.78],[.127,1.875],[.2,1.851],[.258,1.862],[.299,1.819],[.357,1.837],[.375,1.865],[.342,1.882],[.326,1.855]];
    wave(mirrored(crestPlume,-.307),.028);
    wave(mirrored([[.238,1.755],[.315,1.79],[.415,1.766],[.461,1.79],[.451,1.82],[.417,1.815],[.414,1.799]],-.299),.021);
    wave(mirrored([[.371,1.729],[.485,1.741],[.554,1.719],[.653,1.616],[.71,1.609],[.72,1.64],[.69,1.649],[.676,1.624]],-.279),.028);
    wave(mirrored([[.549,1.704],[.558,1.791],[.59,1.815],[.637,1.803],[.637,1.762],[.611,1.751],[.602,1.777]],-.278),.026);
    wave(mirrored([[.678,1.443],[.746,1.505],[.744,1.554],[.702,1.574],[.694,1.538],[.72,1.533]],-.28),.025);
    wave(mirrored([[.641,1.449],[.618,1.529],[.646,1.548],[.692,1.537],[.683,1.497],[.664,1.508]],-.265),.022);
    wave(mirrored([[.745,1.401],[.796,1.44],[.82,1.411],[.81,1.375],[.782,1.375],[.787,1.394]],-.281),.026);
    // 扶手外侧围板。只在外缘绘双龙，内沿留缠枝莲靠手。
    const railProfile=[[-.38,.638],[-.38,1.267],[-.326,1.271],[-.292,1.231],[-.276,1.193],[-.239,1.171],[-.139,1.166],[-.094,1.135],[.014,1.123],[.071,1.086],[.196,1.081],[.242,1.053],[.375,1.04],[.389,.63]];
    const rp=railProfile.map(([z,y])=>[-s*z,y]);
    plaque(rp,.086,[.38*s,.63,-.774*s,.657],rail,.617*s,0,0,PI*.5*s);
    plaque(railProfile.map(([z,y])=>[s*z,y]),.062,[-.38*s,.63,.774*s,.657],rail,.665*s,0,0,-PI*.5*s);
    const barOuter=ribbon(rolled,.757*s,1.021,-.282,.775,.108,PI/2);
    barOuter.rotation.set(0,s*PI*.5,PI*.5,'YXZ');
    for(const z of [-.232,-.34,-.353])rod(0,z<-.35?gold:mid,[.753*s,.611,z],[.753*s,1.409,z],.008);
    for(const y of [.654,.929,1.247,1.368])rod(0,rich,[.755*s,y,-.367],[.755*s,y,-.214],.007);
    for(const d of [-1,1]){
      detail(railProfile.slice(1,-1).map(([z,y])=>[(.664+.045*d)*s,y,z]),.014);
      detail(railProfile.slice(1,-1).map(([z,y])=>[(.664+.059*d)*s,y-.046,z]),.006);
      if(d===1)panel(bar,.717*s,.697,0,.713,.108,0,PI*.5*s)
    }
    const line=railProfile.slice(1,-1).map(([z,y])=>[.664*s,y,z]);
    stroke(line,.045,aged,14);
    for(let i=-2;i<=2;i++)stroke(line.map(([x,y,z])=>[x+.016*i,y+.044-.003*i*i,z]),i===0?.012:.005,i%2?root:rich,7);
    // 扶手末端整块镶金浮雕，几层曲边缠绕，涡卷背面也描金。
    const endPath=[[-.083,.611],[-.083,.922],[-.11,.977],[-.109,1.033],[-.08,1.088],[-.051,1.106],[.044,1.107],[.085,1.087],[.109,1.042],[.112,.977],[.081,.928],[.081,.611]];
    const cx=.655*s,en=endPath.map(([x,y])=>[x+cx,y]);
    plaque(en,.144,[cx-.113,.611,.226,.497],end,0,0,.341);
    detail(en.map(([x,y])=>[x,y,.497]),.01);
    detail(en.map(([x,y])=>[x,y,.347]),.01);
    for(const d of [-1,1]){
      detail([[cx+.06*d,.615,.496],[cx+.06*d,.796,.496],[cx+.06*d,.869,.496],[cx+.042*d,.908,.496],[cx+.065*d,.946,.496]],.006);
      wave([[cx+.073*d,.684,.485],[cx+.092*d,.734,.49],[cx+.096*d,.797,.489],[cx+.125*d,.83,.49],[cx+.146*d,.809,.493],[cx+.129*d,.784,.491],[cx+.115*d,.8,.491]],.016);
      for(const z of [.35,.483])detail([[cx+.074*d,.897,z],[cx+.138*d,.972,z],[cx+.123*d,1.061,z],[cx+.083*d,1.096,z]],.011);
      for(const y of [.632,.685,.861,.887,1.046])rod(0,rich,[cx+.084*d,y,.345],[cx+.084*d,y,.485],.012)
    }
    for(const [rad,depth,k] of [[.078,.01,rich],[.068,.004,edge],[.061,.006,aged]])ridge(0,k,cx,1.009,.505,rad,depth)
    ridge(0,mid,cx,1.009,.514,.021,.004);
    for(let j=0;j<10;j++){
      const t=tau*j/10;
      bead(0,j%2?gold:rich,cx+.04*cos(t),1.009+.04*sin(t),.504,.023,.009,.009,t)
    }
    for(const y of [.619,.654,.705,.899]){
      for(const v of [-.009,0,.009])cube(0,v===0?gold:aged,cx,y+v,.415,.183,.008,.164)
    }
    for(const [u,d] of [[.011,.078],[.032,.054],[.007,.019]])rod(0,mid,[cx-d,1.104,.426],[cx+d,1.104,.426],u)
  }
  for(const r of [.069,.077,.086])ridge(0,r<.075?mid:gold,0,1.783,-.211,r,.006);
  for(let j=0;j<24;j++){
    const a=tau*j/24;
    bead(0,j%2?gold:mid,.064*cos(a),1.783+.064*sin(a),-.205,.019,.006,.009,a)
  }
  // 龙戏火珠，书卷式外檐
  const cab=new T.Mesh(new T.SphereGeometry(1,42,24),new T.MeshStandardMaterial({color:0x8d240a,roughness:.25,metalness:.24}));
  cab.position.set(0,1.783,-.214);cab.scale.set(.049,.049,.028);hall.add(cab);
  ridge(0,rich,0,1.783,-.206,.051,.006);
  // 脚踏与细节软影
  for(const s of [-1,1])for(const z of [.62,.839])caster(.448*s,.018,z,.047,.059);
  for(const [y,k,w,d,u] of [[.081,mid,.986,.345,.024],[.116,aged,.973,.338,.057],[.153,rich,1.015,.359,.019],[.174,mid,.981,.341,.025]]){
    ledge(y,u,w,d,.732,k)
  }
  ribbon(rolled,0,.116,.903,.96,.048);
  panel(scat,0,.189,.732,.96,.33,-PI/2);
  for(const x of [-.488,.488])panel(rolled,x,.116,.732,.332,.05,0,Math.sign(x)*.5*PI);
  yield;
  const shade=textile(512,256,(g,w,h)=>{
    g.fillStyle=grad(g,0,0,0,h,'#100603f2','#130704aa','#10040348','#1b070900');g.fillRect(0,0,w,h);
    g.fillStyle=grad(g,0,0,w,0,'#110807d9','#1406030c','#14060302','#1406030c','#110807d9');g.fillRect(0,0,w,h)
  });
  const shad=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false});
  function throneShade(){for(const [y,z,w,h] of [[.678,.101,1.23,.75],[.169,.061,1.47,.928]])panel(shad,0,y,z,w,h,-PI/2)}
  const pool=textile(128,128,(g,w,h)=>{
    const f=g.createRadialGradient(64,64,0,64,64,64);f.addColorStop(0,'#0e0402e8');f.addColorStop(.58,'#0e04028a');f.addColorStop(1,'#0e040200');
    g.fillStyle=f;g.fillRect(0,0,w,h)
  });
  const soft=new T.MeshBasicMaterial({map:pool,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  for(const [x,z,w,h] of [[0,.122,2.78,2.45],[0,-1.82,6.37,1.17],[.83,-.784,1.19,.838],[-2.57,-.017,1.48,4.02],[2.57,-.016,1.48,4.02]])
    panel(soft,x,.019,z,w,h,-PI/2);
  // 金器与毯面接触处的遮蔽。
  function contact(x,y,z,w,h,weight){
    const v=soft.clone();v.opacity=weight;
    panel(v,x,y,z,w,h,-PI/2)
  }
  for(const s of [-1,1])for(const d of [-1,1]){
    contact(.451*s,.021,.73+.125*d,.351,.248,1);
    contact(.67*s,.021,.067+.382*d,.44,.266,1);
    contact(.634*s,.172,.065+.36*d,.32,.278,.91)
  }
  for(const s of [-1,1]){
    contact(.769*s,.021,.07,.294,1.73,.9);
    contact(.487*s,.021,.74,.31,.83,.81);
    contact(.656*s,.613,.131,.4,1.11,.85);
    contact(.288*s,.674,-.087,.781,.293,.65)
  }
  contact(0,.021,.494,2.49,.476,.86);contact(0,.021,.847,1.53,.321,.94);
  contact(.15,.169,.114,1.186,.874,.75);
  contact(.49,.676,.04,.83,.626,.54);
  // 扶手内侧包锦；顶部胸腰线留窄边高光。
  for(const side of [-1,1]){
    const cx=.655*side;
    for(const k of [-1,1]){
      const face=panel(rolled,cx+.09*k,.79,.414,.292,.129,0,PI*.5*k);
      face.rotation.z=PI/2;
      for(const z of [.351,.475])rod(0,rich,[cx+.089*k,.64,z],[cx+.089*k,.913,z],.004)
    }
    for(const z of [.355,.486])detail([[cx-.076,1.085,z],[cx-.048,1.103,z],[cx+.048,1.103,z],[cx+.076,1.085,z]],.009);
    for(const x of [cx-.066,cx-.056,cx+.056,cx+.066])rod(0,rich,[x,1.098,.349],[x,1.098,.484],.005);
    panel(rolled,cx,1.113,.419,.145,.132,-PI/2);
    for(const y of [.665,.953]){
      panel(keyline,.594*side,y,.035,.651,.027,0,-PI*.5*side);
      for(const dy of [-.014,.014])rod(0,rich,[.591*side,y+dy,-.274],[.591*side,y+dy,.361],.0034)
    }
    // 踏脚下另铺一层皮毡，缓和镜头拉近时底部的空白
    panel(scat,.608*side,.166,.05,.24,.899,-PI/2)
  }
  const floorTint=new T.MeshStandardMaterial({color:0x351211,roughness:.91});
  panel(floorTint,0,.008,3.52,6.01,2.146,-PI/2);
  throneShade();
  cube(1,0x39170e,0,1.77,-1.976,6.3,3.36,.084);
  for(const d of [-1,1])cube(1,0x45150d,d*3.112,1.545,0,.068,3.04,4.26);
  // 主场景的清晨环境较暗，借门外天光补眼窝，后方灯笼只勾亮肩线。
  const key=new T.PointLight(0xffe4c7,7.48,7.8,2),rim=new T.PointLight(0xffc893,3.4,5.1,2);
  key.position.set(1.703,2.104,1.167);rim.position.set(-1.42,2.311,-.802);
  key.name='帘外柔光';rim.name='灯火轮廓光';hall.add(key,rim);
  yield;
  batch();boxGeo.dispose();ballGeo.dispose();cyl.dispose()
}
