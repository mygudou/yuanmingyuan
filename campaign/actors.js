// Story actors share the garden's Three.js instance. Local +Z is forward, Y is up.
// Use the same knee phase for the skeleton and the hittable chest,
// including when a man stands up to leave midway through a reload.
function gardenGuardStance(imported){
    const {sin,cos,PI,min,max}=Math;
    const ease=x=>x*x*(3-2*x);
    const shoulderShift=(kneel,cover)=>-.107*kneel-.113*cover;
    const charge=reload=>min(1,max(0,min(reload/.233,(1-reload)/.215)));
    const kneePhase=reload=>ease(charge(reload));
    function drill(e,reload,dt,help=null){
      // Knees take a little time to unfold after a call, a surrender,
      // a sudden retreat or a run to the next barricade. The same pose
      // drives the shot query even on frames without a visible mesh.
      if(!e.hp&&e.departure==null)return;
      const curtain=e.street;
      if(curtain||e.postArms){
         const prior=e.postArms||0;
         if(!e.hp||e.warning||e.bash||e.fire>=.999)e.postArms=0;
         else if(curtain&&(!curtain.opened||e.reload)){
            // Let the shot leave before lifting the butt. The first
            // turn back toward the screen already needs the clearance.
            e.postArms=e.postArms==null&&!curtain.opened?1:min(1,prior+dt*3.45)
         }else e.postArms=max(0,prior-dt*2.09)
      }
      // A man waiting with one hand up holds his actual stance. Don't
      // finish folding his knees under the sight as the player reads.
      // Releasing him resumes the ordinary drill at its usual speed.
      const hold=e.doubt>0&&!e.bash&&!e.stun&&e.reload>0;
      const lower=help??(e.retreat||e.relief?.state==='look'?0:
        hold&&e.kneeDepth!=null?e.kneeDepth:charge(reload));
      const t=e.kneeDepth??lower;
      // The middle of the hip arc is the fastest part. Even a late
      // frame should show the step between kneeling and standing.
      const reach=min(.11,2.12*dt);
      e.kneeDepth=max(t-reach,min(t+reach,lower));
      e.knee=ease(e.kneeDepth)
    }
    function torsoShift(kneel,cover){
      const lift=(1-cos(1.34*kneel))/(1-cos(1.34));
      return -(imported?.358:.341)*lift+(imported?
        -.047*sin(kneel*PI)**2+.068*cover-.112*cover*cover:
        .042*sin(kneel*PI)**2+.027*cover-.158*cover*cover);
    }
    // Stable center of mass for targeting, independent of footfall and kick.
    function chest(reload=0,cover=0,stoop=0,knee=kneePhase(reload)){
      const kneel=max(stoop,knee);
      cover*=1-kneel;
      return 1.22+torsoShift(kneel,cover)+(imported?shoulderShift(kneel,cover):0);
    }
    return {kneePhase,drill,chest,torsoShift}
}
// Hold the long gun alongside the shoulder while the high board
// is directly in front of the chest. The barrel and both hand grips
// use this transform. Ease it out only once his boots reach a gap.
function gardenPostStock(gun,k,kneel,load,work){
  if(!k)return;
  const a=k*k*(3-2*k);
  const r=gun.rotation,p=gun.position;
  p.x+=(-.213+.027*load-p.x)*a;
  p.y+=(.962-.305*kneel-.081*load-p.y)*a;
  // Draw the butt in through the middle of the arc so the forward
  // hand can keep its grip as the shoulder starts to turn back.
  p.z+=(.138+.024*kneel-p.z)*a-.138*a*(1-a);
  r.x+=(-1.44+.029*kneel-r.x)*a;
  r.y+=(-.17+.185*load-r.y)*a;
  r.z+=(-.107-.194*load-r.z)*a;
  const inspect=work?.lockCheck;
  if(inspect){
     p.x+=.078*inspect;p.y+=.137*inspect;
     r.x-=.06*inspect;r.z-=.42*inspect
  }
}
// A loader drops the butt to his hip and stands the gun up during
// the drill. Give the lock and muzzle room before he swings it out.
// This is a visual pose. The regular sight still tests real metal.
function gardenLoadRest(e,progress,dt,men,room){
  const old=e.stockRest||0;
  if(!old&&(!e.reload||progress<=.18||progress>=.82))return;
  const {min,max,abs,sin,cos}=Math;
  let want=0;
  if(progress>.18&&progress<.82&&e.hp&&e.reload&&e.knee>.47&&
     !e.disarmed&&!e.doubt&&!e.retreat&&!e.buddy&&!e.bash&&!e.fire&&!e.stun&&
     !e.bounding&&!e.bound&&!e.street?.returning&&!e.holdFire&&
     !e.relief&&!e.giver&&!e.ranks&&e.departure==null&&e.shedAt==null&&
     !(e.move>.13||e.gait>.14||abs(e.strafe)>.14)){
    const s=sin(e.dir),c=cos(e.dir);
    // Include the approach to the tip. Leave room for a second soldier's
    // sleeve even if his feet lie just beyond the edge of the sweep.
    const close=men.some(o=>{
       if(o===e||!o.hp||abs(o.y-e.y)>1.42)return false;
       const dx=o.x-e.x,dz=o.z-e.z;
       const x=dx*c-dz*s,z=dx*s+dz*c;
       return x>-.36&&x<1.56&&z>-.24&&z<1.94&&x*x+z*z<3.68
    });
    if(!close&&room(e,s,c)){
       const w=min(1,(progress-.18)/.14,(.82-progress)/.15);
       want=w*w*(3-2*w)
    }
  }
  const limit=dt*(want>old?2.18:4.2);
  e.stockRest=max(old-limit,min(old+limit,want))
}
function makeGardenCoats(T,keep,reach=1.826){
  const {min,max}=Math;
  // A man who walked past the player can step inside the chase camera.
  // Cut away just the cloth between that lens and the player's back.
  // Use the same screen sample for all surfaces to stop the back of
  // a tunic or a second soldier filling in a hole in the first one.
  const coatEye={value:new T.Vector4()},wardrobe=new WeakMap();
  coatEye.value.w=0;
  function clearCoat(cam,p,head){
    const q=coatEye.value;
    q.w=0;
    if(!cam||!cam.isPerspectiveCamera)return;
    const {x,y,z}=cam.position,e=cam.matrixWorld.elements;
    const depth=(x-p.x)*e[8]+(y-head)*e[9]+(z-p.z)*e[10];
    q.set(x,y,z,min(reach,max(0,depth-.676)))
  }
  function giveSpace(src){
    if(!src?.isMeshStandardMaterial||src.transparent)return src;
    if(wardrobe.has(src))return wardrobe.get(src);
    // Some uniforms use the same base material as the rider's gun.
    // Keep facial expressions and per-soldier uniforms intact.
    const cloth=keep(src.clone());
    const key=src.customProgramCacheKey();
    cloth.customProgramCacheKey=()=>key+'+overcoat2';
    cloth.onBeforeCompile=(shader,renderer)=>{
      src.onBeforeCompile(shader,renderer);
      shader.uniforms.coatEye=coatEye;
      shader.fragmentShader='uniform vec4 coatEye;\n'+shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(coatEye.w>0.0 && distance(coatEye.xyz,cameraPosition)<0.002){
           float along=1.0/max(0.000001,gl_FragCoord.w);
           if(along<coatEye.w){
              float coverage=smoothstep(0.41,1.0,along/coatEye.w);
              float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
              if(coverage<=grain)discard;
           }
        }`)
    };
    wardrobe.set(src,cloth);
    return cloth
  }
  function fitCoat(child){
    if(!child.isMesh)return;
    child.material=Array.isArray(child.material)?child.material.map(giveSpace):giveSpace(child.material)
  }
  return {fitCoat,clearCoat}
}

function makeStoryActors(T,scene,glbData,config={}){
  const {sin,cos,PI,abs,min,max,sqrt}=Math,TAU=2*PI;
  const V=(...a)=>new T.Vector3(...a),up=V(0,1,0),forward=V(0,0,1);
  const own=new Set(),keep=x=>(own.add(x),x),dismantle=[];
  const group=(parent,name,x=0,y=0,z=0)=>{
    const g=new T.Group();g.name=name;parent.add(g);g.position.set(x,y,z);return g;
  };
  const stage=group(scene,"单骑救主 · 人物与火器");
  const material=keep(new T.MeshStandardMaterial({roughness:.71,metalness:.055,vertexColors:true}));
  const steel=0x4d5355,dark=0x262226,coal=0x181d26,gold=0xe4b456,brass=0xae7742,skin=0xd59b7b,
    ivory=0xe7dcc1,navy=0x1a2b47,red=0xb52c2a,wood=0x733e26;
  const shapes=new Map();
  // Bake coloured components once per articulated part. Each part uses one draw call.
  function part(parent,key,draw){
    if(!shapes.has(key)){
      let points=[],normals=[],colors=[],indices=[];
      function append(c,g,x=0,y=0,z=0,rx=0,ry=0,rz=0){
        let col=new T.Color(c),N=points.length/3;
        if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);g.translate(x,y,z);
        points.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);
        for(let i=0;i<g.attributes.position.count;i++)colors.push(col.r,col.g,col.b);
        for(let i of g.index.array)indices.push(N+i);
        g.dispose();
      }
      function ring(c,rows,n=16,pleat=0){
        let p=[],ix=[];
        for(let j=0;j<rows.length;j++){
          const [y,rx,rz=rx,z=0,x=0]=rows[j];
          for(let i=0;i<n;i++){
            const a=TAU*i/n,r=1+pleat*(sin(9*a+2*y)+.5*sin(7*a-3*y));
            p.push(x+rx*r*sin(a),y,z+rz*r*cos(a));
            if(j){let l=(j-1)*n+i,h=(j-1)*n+(i+1)%n;ix.push(l,h,l+n,h,h+n,l+n)}
          }
        }
        let t=(rows.length-1)*n;
        for(let i=1;i<n-1;i++)ix.push(0,i+1,i,t,t+i,t+i+1);
        let g=new T.BufferGeometry();g.setIndex(ix);g.setAttribute("position",new T.Float32BufferAttribute(p,3));
        g.computeVertexNormals();append(c,g);
      }
      const box=(c,x,y,z,w,h,d,...rot)=>append(c,new T.BoxGeometry(w,h,d),x,y,z,...rot);
      const egg=(c,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0,n=10)=>append(c,new T.SphereGeometry(1,n,max(5,n>>1)).scale(w,h,d),x,y,z,rx,ry,rz);
      const rod=(c,a,b,r,s=r,n=9,flat=1)=>{
        let v=V(...a),w=V(...b),d=w.clone().sub(v),g=new T.CylinderGeometry(s,r,d.length(),n).scale(flat,1,1);
        g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()));
        append(c,g,...v.lerp(w,.5).toArray());
      };
      const cord=(c,line,r,n=5)=>append(c,new T.TubeGeometry(new T.CatmullRomCurve3(line.map(k=>V(...k))),max(8,line.length*2),r,n,false));
      draw({ring,box,egg,rod,cord,append});
      let g=keep(new T.BufferGeometry());g.setIndex(indices);
      for(let [k,x] of [["position",points],["normal",normals],["color",colors]])g.setAttribute(k,new T.Float32BufferAttribute(x,3));
      g.computeBoundingSphere();shapes.set(key,g);
    }
    let mesh=new T.Mesh(shapes.get(key),material);mesh.name=key;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  // Long gun. Origin is the butt plate against the shoulder, muzzle on Z.
  function rifle(parent,player){
    return part(parent,player?"宫中鸟枪":"步枪",({rod,box,egg,cord,append})=>{
      const walnut=player?0x5e281c:wood,metal=player?0x34383c:steel;
      rod(walnut,[0,-.051,0],[0,-.022,.305],.069,.032,16,.56);
      box(walnut,0,-.037,.184,.059,.064,.272,-.076);
      rod(brass,[0,-.051,-.006],[0,-.051,.005],.071,.071,20,.56);
      rod(walnut,[0,-.024,.28],[0,-.022,1.164],.036,.021,14);
      rod(metal,[0,0,.284],[0,0,1.365],.023,.016,16);
      rod(0x151216,[0,0,1.365],[0,0,1.366],.011,.011,16);
      rod(steel,[0,-.045,.493],[0,-.042,1.205],.0045);
      for(let z of [.443,.813,1.127]){
        rod(player?gold:steel,[0,-.015,z],[0,-.015,z+.021],z<.5?.043:.036,z<.5?.043:.036,14);
      }
      for(let z of [.303,.356,.416])rod(gold,[-.037,-.02,z],[.037,-.02,z],.006);
      box(metal,0,.022,1.312,.008,.014,.019);
      box(metal,0,.027,.481,.032,.013,.018);
      box(steel,-.034,-.02,.351,.012,.037,.151);
      rod(coal,[-.043,-.01,.338],[-.043,.044,.312],.014,.01);
      rod(steel,[-.043,.044,.312],[-.043,.047,.344],.012,.015);
      cord(brass,[[0,-.056,.251],[0,-.091,.282],[0,-.09,.34],[0,-.053,.374]],.006);
      rod(dark,[0,-.05,.32],[0,-.082,.301],.005);
      if(player){
        for(let z of [.06,.105,.157,.208,.242])egg(gold,-.042,-.038,z,.012,.007,.008);
        for(let z of [.51,.535,.912,1.264,1.29])rod(gold,[0,0,z],[0,0,z+.008],z<1?.023:.018);
        cord(0x9d3026,[[.018,-.052,.832],[.036,-.145,.814],[.048,-.19,.787]],.006);
        rod(0xb12c25,[.048,-.19,.787],[.055,-.286,.781],.01,.021);
        egg(gold,.048,-.187,.787,.013);
      }else{
        cord(0x673e25,[[0,-.086,.138],[0,-.177,.574],[0,-.053,1.142]],.009);
      }
    });
  }
  // A dropped weapon is independent of the fallen soldier. His unit can
  // be reused for a later patrol or crawl away without carrying it along.
  function fieldArm(){
    const root=group(stage,"遗落的线膛枪"),barrel=rifle(root,false);
    barrel.position.z=-.676;
    const pouch=part(root,"皮盒与纸包弹",({box,rod,cord})=>{
      // The shoulder sling is the visible catch point for the spare line.
      cord(0x6b3922,[[0,.022,-.349],[.064,.094,-.18],[.074,.134,.013],[.046,.087,.182],[0,.02,.392]],.016);
      cord(brass,[[.043,.128,.005],[.044,.152,.013],[.08,.16,.014],[.096,.135,.013],[.074,.116,.013],[.043,.128,.005]],.008,8);
      rod(0x422c21,[.065,.119,.013],[.135,.108,.119],.016);
      box(0x453126,.163,.072,.12,.198,.106,.144);
      box(0x845538,.164,.123,.12,.204,.016,.146);
      box(0x623d24,.164,.089,.193,.05,.076,.013);
      rod(brass,[.164,.093,.192],[.164,.093,.211],.014);
      for(let i=0;i<4;i++){
         const z=.026+i*.037;
         rod(0xe2d6b0,[.207,.134,z],[.32,.094,z+.005],.015);
         rod(0xaf8760,[.252,.118,z],[.26,.115,z],.016)
      }
    });
    const gleam=new T.Sprite(keep(new T.SpriteMaterial({map:glow,color:0xffca72,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})));
    root.add(gleam);gleam.position.set(0,.021,.21);
    // A frayed remnant caught in the brass sling eye. Its two folds
    // share the same hinge so the white edge stays attached in a gust.
    let fold,tail,tip;
    function scrap(on,time){
       if(!on){if(fold)fold.visible=false;return null}
       if(!fold){
          fold=group(root,'铜扣上的布角',.072,.142,.017);
          part(fold,'沾了灰的布边',({box})=>{
             box(0xddd2b7,-.004,.013,0,.094,.036,.049,0,.175,-.23);
             box(0xf8efd9,.068,.024,0,.141,.013,.088,.06,0,.14);
             box(0xb09269,.11,.021,-.035,.058,.009,.007,0,0,.14)
          });
          tail=group(fold,'掀起的一角',.135,.034,.003);
          part(tail,'裹伤布的经纬',({box})=>{
             box(0xf5ebd3,.064,0,0,.136,.012,.088);
             for(let j=0;j<7;j++){
                const l=.011+.012*(j%4);
                box(0xf5ebd3,.129+l*.5,0,-.036+j*.012,l,.008,.009,0,.065*j-.16)
             }
          });
          tip=new T.Vector3()
       }
       fold.visible=true;
       const pulse=max(0,sin(time*2.46+.27))**2;
       fold.rotation.z=.01+.32*pulse;
       tail.rotation.z=-.52+.69*pulse+.129*sin(time*8.1-.79);
       tail.rotation.x=.04+.119*sin(time*5.29);
       return tail.localToWorld(tip.set(.117,0,0))
    }
    root.visible=false;return {root,barrel,pouch,gleam,scrap}
  }
  // One lamp for the man on duty. It can change owners when the rider
  // changes courtyards. Keep the pool in world space, off the soldier's
  // skeleton, so it follows the stones rather than bobbing on his hip.
  let sentryLamp;
  function lampShape(){
    const strap=group(stage,'巡夜 · 腰扣'),hook=group(strap,'巡夜 · 提环'),cage=group(hook,'巡夜 · 风灯');
    part(strap,'铜扣和短带',({box,rod})=>{
      rod(0x683b22,[-.116,.023,-.07],[-.032,.065,-.012],.023,.017);
      box(0xa47438,-.022,.064,-.006,.046,.027,.04);
      rod(0x998457,[-.023,.064,-.004],[0,0,0],.008)
    });
    part(cage,'光口 · 三面覆铁',({ring,rod,box})=>{
      ring(0x55382a,[[-.365,.071],[-.351,.093],[-.335,.09],[-.33,.081]],12);
      ring(brass,[[-.338,.094],[-.331,.094],[-.325,.081]],12);
      ring(0x422820,[[-.171,.096],[-.161,.1],[-.119,.059],[-.113,.046]],12);
      ring(0x916031,[[-.17,.097],[-.165,.098],[-.16,.095]],12);
      ring(0x6f4732,[[-.121,.037],[-.087,.037],[-.084,.046],[-.075,.039],[-.074,0]],12);
      for(const d of [-1,1]){
        rod(0x826a52,[0,0,0],[d*.064,-.045,0],.005);
        rod(0x826a52,[d*.064,-.045,0],[d*.066,-.143,0],.005);
        rod(0xbb8b48,[d*.058,-.332,.057],[d*.058,-.169,.057],.006)
      }
      for(let i=-3;i<=3;i++){
        const a=i*.54;
        box(i%2?0x453434:0x513730,.077*sin(a),-.25,-.077*cos(a),.047,.166,.014,0,-a,0)
      }
      rod(brass,[0,-.329,.08],[0,-.167,.08],.0028)
    });
    const wax=keep(new T.MeshBasicMaterial({color:0xffc662,toneMapped:false}));
    const glass=new T.Mesh(keep(new T.CylinderGeometry(.072,.072,.162,12)),wax);
    glass.name='巡夜 · 纱窗';cage.add(glass);glass.position.y=-.249;
    const flare=new T.Sprite(keep(new T.SpriteMaterial({map:glow,color:0xffc264,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})));
    cage.add(flare);flare.position.set(0,-.248,.084);
    const wide=24,deep=13,rows=deep+1,count=(wide+1)*rows;
    const pos=new T.BufferAttribute(new Float32Array(count*3),3);
    const rgb=new T.BufferAttribute(new Float32Array(count*3),3);
    const ground=keep(new T.BufferGeometry()),faces=[];
    ground.setAttribute('position',pos);ground.setAttribute('color',rgb);
    for(let i=0;i<wide;i++)for(let j=0;j<deep;j++){
      const n=i*rows+j;
      faces.push(n,n+1,n+rows,n+1,n+rows+1,n+rows)
    }
    ground.setIndex(faces);
    const honey=keep(new T.MeshBasicMaterial({vertexColors:true,color:0xffbc73,depthWrite:false,
      transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,fog:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
    honey.forceSinglePass=true;
    const light=new T.Mesh(ground,honey);
    stage.add(light);light.name='巡夜 · 石上灯影';light.frustumCulled=false;
    const origin=V(),end=V(),last=V(0,-99,0);
    let prevYaw=-12,halfArc=1;
    // The glass swings from the ring. Cast against this same pose
    // that was just painted, not the guard's centre or a point of light
    // on the ground. The holder can be turning or lifting the lamp.
    const glassRotation=new T.Quaternion();
    function windowAt(unit,point){
       if(cage.parent!==hook||!strap.visible||strap.parent!==unit?.root||!unit.root.visible)return false;
       glass.getWorldPosition(point);
       glassRotation.setFromRotationMatrix(cage.matrixWorld);return true
    }
    const groundTurn=new T.Quaternion(),groundPose=new T.Euler(),pivot=V();
    let falling=null,settled=null;
    function unhook(clock,mark,nav,aim){
       // If the soldier has just stopped searching, his next pose puts
       // the lamp back on his belt. Leave it where the ball struck.
       const from=aim.clone(),q=glassRotation.clone();
       const h=max(.02,from.y-nav.floor(mark.x,mark.z)-.098);
       const span=(.24+sqrt(.24*.24+2*9.81*h))/9.81;
       falling={mark,clock,from,q,span};
       down(mark,clock,nav)
    }
    function down(mark,clock,nav){
       light.visible=strap.visible=false;prevYaw=-12;
       if(cage.parent!==stage)stage.add(cage);
       cage.visible=true;
       if(settled===mark)return;
       flare.visible=false;wax.color.setHex(0x43392a);
       if(falling?.mark!==mark)falling=null;
       const f=falling,t=f?max(0,clock-f.clock):10;
       const a=f?min(1,t/f.span):1,b=f?min(1,max(0,(t-f.span)/.147)):1;
       const bounce=b*(1-b);
       const floor=nav.floor(mark.x,mark.z)+.098;
       const end=groundTurn.setFromEuler(groundPose.set(0,mark.yaw,PI*.5-.274*bounce,'YXZ'));
       if(f&&a<1)cage.quaternion.copy(f.q).slerp(end,a*a);
       else cage.quaternion.copy(end);
       // The body rotates about the glass centre after it breaks free.
       pivot.set(0,.249,0).applyQuaternion(cage.quaternion);
       cage.position.set(mark.x,floor+.107*bounce,mark.z);
       if(f&&a<1){
          cage.position.lerp(f.from,1-a);
          cage.position.y=max(floor,f.from.y+.24*t-4.905*t*t)
       }
       cage.position.add(pivot);
       if(b>=1){settled=mark;falling=null}
    }
    function update(unit,clock,here,reach,nav,eye,mark){
      if(mark){down(mark,clock,nav);return}
      if(cage.parent!==hook){
        hook.add(cage);cage.position.set(0,0,0);
        flare.visible=true;wax.color.setHex(0xffc662);settled=falling=null
      }
      if(!unit||!unit.root.visible){
        light.visible=strap.visible=false;
        prevYaw=-12;return
      }
      const root=unit.root,t=clock;
      if(strap.parent!==root)root.add(strap);
      const {dx,dy,dz,turn,arc,span,swing,lift}=here;
      const x=here.x,z=here.z,y=here.y,dir=here.dir;
      const fire=.93+.052*sin(t*8)+.026*sin(19*t+.82);
      strap.visible=true;strap.position.set(.271,dy-.367*lift,.045);
      hook.position.set(dx-.271,.367*lift,dz-.045);
      cage.rotation.set(swing,turn,.051*sin(t*1.1)+swing*.28,'YXZ');
      const far=min(1,here.distance/39);
      flare.scale.setScalar((.59+.78*far)*fire);
      flare.material.opacity=fire*(.19+.72*max(0,cos(dir-Math.atan2(eye.x-x,eye.z-z))));
      honey.opacity=fire*.63;
      light.visible=here.distance<94;
      origin.set(x,y,z);
      if(!light.visible||last.distanceToSquared(origin)<.0021&&abs(prevYaw-dir)<.031)return;
      prevYaw=dir;last.copy(origin);halfArc=arc;
      for(let i=0;i<=wide;i++){
        const angle=2*i/wide-1,theta=dir+angle*arc;
        const a=sin(theta),b=cos(theta),rim=min(1,(1-abs(angle))*3.8);
        const len=span*(1-.26*angle*angle);
        end.set(x+a*len,y-.32,z+b*len);
        const visible=min(len,max(0,reach(origin,end)-.055));
        let floor=here.floor,stop=visible;
        for(let j=0;j<=deep;j++){
          const n=i*rows+j,u=j/deep;
          let d=min(stop,u*len);
          const h=nav.floor(x+a*d,z+b*d,floor);
          if(!Number.isFinite(h)||abs(h-floor)>.34){
            stop=d=min(stop,max(0,(j-1)*len/deep))
          }else floor=h;
          pos.setXYZ(n,x+a*d,floor+.038,z+b*d);
          const q=max(0,1-d/len),edge=min(1,max(0,(stop-d)*2.3));
          const flicker=1-.16*max(0,1-abs(angle)*10);
          const v=q*q*(3-2*q)*rim*edge*flicker;
          rgb.setXYZ(n,v,v*(.76+.24*q),v*.63)
        }
      }
      pos.needsUpdate=rgb.needsUpdate=true
    }
    // Read the same triangles as the eye. A narrow piece of timber can
    // split the pool in two. A distance test alone would light the far
    // side as well. Omit flicker so the guard's sight does not pulse.
    function atFoot(unit,p){
      if(!strap.visible||!light.visible||strap.parent!==unit?.root)return 0;
      const x=p.x-last.x,z=p.z-last.z;
      if(x*x+z*z>101)return 0;
      const turn=Math.atan2(x,z)-prevYaw;
      const t=Math.atan2(sin(turn),cos(turn))/halfArc;
      if(abs(t)>1)return 0;
      const row=min(wide-1,Math.floor((t+1)*wide*.5));
      // The surface is a fan of strips. Only one strip can contain
      // this point. Interpolate over its two triangles at each depth.
      const points=pos.array,values=rgb.array;
      const from=row*deep*6,to=from+deep*6;
      for(let i=from;i<to;i+=3){
        const a=faces[i]*3,b=faces[i+1]*3,c=faces[i+2]*3;
        const u=points[b]-points[a],v=points[b+2]-points[a+2];
        const r=points[c]-points[a],s=points[c+2]-points[a+2],d=u*s-v*r;
        if(abs(d)<.00001)continue;
        const m=p.x-points[a],n=p.z-points[a+2],j=(m*s-n*r)/d,k=(n*u-m*v)/d;
        if(j<-.001||k<-.001||j+k>1.001)continue;
        const w=1-j-k;
        if(abs(p.y-(points[a+1]*w+points[b+1]*j+points[c+1]*k))>.41)return 0;
        return max(0,values[a]*w+values[b]*j+values[c]*k)
      }
      return 0
    }
    return {update,atFoot,windowAt,unhook}
  }
  const lightAt=(unit,p)=>sentryLamp?.atFoot(unit,p)||0;
  const windowAt=(unit,out)=>sentryLamp?.windowAt(unit,out);
  const unhook=(clock,mark,nav,aim)=>sentryLamp?.unhook(clock,mark,nav,aim);
  function lantern(unit,clock,here,reach,nav,eye,mark){
    if(!sentryLamp&&(unit||mark))sentryLamp=lampShape();
    if(sentryLamp)sentryLamp.update(unit,clock,here,reach,nav,eye,mark)
  }
  const muzzleOf=gun=>()=>gun.localToWorld(V(0,0,1.366));
  // The sling sits on the off side of the saddle, out of the leg
  // and stirrup. Its parent is the horse's animated ribcage.
  function saddleArm(horse){
    const root=group(horse.body||horse.g,'枣红 · 鞍侧备枪',.526,1.34,-.046);
    const barrel=rifle(root,false);
    barrel.position.set(0,.005,-.662);
    part(root,'压住枪身的两根皮带',({box,rod,cord})=>{
      for(const z of [-.186,.192]){
         cord(0x512719,[[-.243,.12,z],[.008,.027,z],[.049,.00,z],[.041,-.079,z],
             [.017,-.111,z],[-.044,-.084,z],[-.198,-.043,z]],.018);
         box(0xd8a552,.052,-.021,z,.009,.046,.046);
         box(0x512719,.058,-.021,z,.01,.024,.021);
         rod(0xe7c780,[.061,-.038,z],[.061,-.016,z],.004)
      }
    });
    root.rotation.x=.38;root.visible=false;
    root.traverse(bay.fitCoat);
    return root
  }
  function shortArm(root){
    const pistol=part(root,"短火铳",({rod,egg,cord,box})=>{
        rod(wood,[0,-.114,.186],[0,-.022,.254],.035,.032,16,.74);
        rod(gold,[0,-.118,.182],[0,-.108,.19],.037,.037,16,.74);
        rod(wood,[0,-.02,.215],[0,-.022,.486],.036,.021,16,.72);
        rod(coal,[0,0,.237],[0,0,.56],.026,.02,16);
        rod(0x130e09,[0,0,.56],[0,0,.563],.013,.013);
        for(let z of [.256,.356,.464,.528])rod(gold,[0,0,z],[0,0,z+.012],z<.4?.027:.023);
        rod(brass,[-.03,-.007,.238],[-.031,.038,.224],.013,.01);
        box(steel,-.025,.042,.236,.02,.018,.039);
        egg(brass,-.025,-.013,.267,.012,.021,.054);
        box(brass,0,.025,.51,.008,.011,.014);
        cord(gold,[[0,-.051,.241],[0,-.084,.268],[0,-.076,.32],[0,-.038,.332]],.005);
        rod(steel,[0,-.043,.29],[0,-.075,.274],.005);
      });
    const marks=part(pistol,"铳柄 · 两道刻痕",({rod})=>{
      for(const d of [0,.012]){
        rod(0x2c180e,[-.024,-.045+d,.222+d*.7],[-.024,-.049+d,.247+d*.7],.0022,.0014,6);
        rod(0xe1ac6a,[-.024,-.047+d,.223+d*.7],[-.024,-.051+d,.245+d*.7],.001,.0006,6)
      }
    });
    pistol.userData.notches=marks;
    return pistol
  }
  function gun(){
    const root=group(stage,"小太监 · 火器"),long=rifle(root,true),
      short=shortArm(root);
    let barrel=long,tie,service=null,loading=0,resting=0,readyAtBelt=0;
    short.visible=short.userData.notches.visible=false;
    const grip=V(),axis=V(),along=V(),inverse=new T.Matrix4(),q=new T.Quaternion(),local=new T.Quaternion();
    function bind(...actors){
      for(let target of actors.filter(Boolean)){
        let data=target.userData;
        if(data.storyHold)continue;
        data.storyHold=(sign,limb,pole)=>{
          if(!root.visible)return;
          const off=sign>0;
          if(barrel===short&&off)return;
          const load=sin(PI*loading);
          // Raise the collar on the stock side. Keep the elbow beside
          // the ribs instead of folding both arms behind the head.
          if(resting){
            limb.shoulder.y+=resting*(off?.058:.097);
            limb.shoulder.z+=resting*(off?.042:.008);
            if(pole)pole.lerp(axis.set(off?.49:-.88,-.94,-.14),resting)
          }
          grip.set(off?.027:-.034,off?-.078:-.066,off?.448-.019*resting:.183);
          if(off&&load>0)grip.lerp(axis.set(.052,.034,.324),load);
          barrel.localToWorld(grip);
          target.worldToLocal(grip);
          if(!off&&readyAtBelt){
             // The left hand stays on the forestock as the right
             // sweeps outside the coat and down to the pistol.
             const arc=sin(PI*readyAtBelt);
             grip.lerp(axis.set(-.236,1.003,.091),readyAtBelt);
             grip.x-=.104*arc;
             if(pole)pole.lerp(axis.set(-.82,-.63,-.36),readyAtBelt)
          }
          const seat=target.userData.pillion;
          const turn=seat?.sight||(seat?.face!=null?seat:null);
          if(turn&&pole){
             // Let the elbows drop outside the rotated rib cage.
             const w=turn.raise,theta=-turn.twist;
             const outer=(off?.72:-.77),back=-.36;
             pole.x+=(outer*cos(theta)-back*sin(theta)-pole.x)*w;
             pole.y+=(-.86-pole.y)*w;
             pole.z+=(outer*sin(theta)+back*cos(theta)-pole.z)*w
          }
          if(turn&&(off||barrel===short)){
             const pistol=barrel===short;
             along.set(0,0,1).transformDirection(barrel.matrixWorld);
             along.transformDirection(inverse.copy(target.matrixWorld).invert());
             const rear=off?.108*min(1,max(0,(-turn.face-1.41)/.92))*turn.raise:0;
             if(rear)grip.addScaledVector(along,-rear);
             // Slide the support hand along the fore-end. With just
             // one hand, bring the whole pistol back along the bore,
             // keeping the sight line and grip unchanged.
             axis.subVectors(grip,limb.shoulder);
             const extra=axis.lengthSq()-.544*.544;
             if(extra>0){
                const forward=along.dot(axis);
                const shift=max(0,min(pistol?.17:.121-rear,forward-sqrt(max(0,forward*forward-extra))));
                if(pistol)barrel.translateZ(-shift);
                grip.addScaledVector(along,-shift);
                // Let the collarbone follow the last few centimetres
                // when pitching down. Both arm segments keep their length.
                axis.subVectors(grip,limb.shoulder);
                const length=axis.length();
                if(length>.549)limb.shoulder.addScaledVector(axis,min(.047,length-.549)/length)
             }
          }
          axis.subVectors(grip,limb.shoulder).clampLength(0,.56);
          limb.wrist.copy(limb.shoulder).add(axis);
        };
        data.storyGrip=(sign,hand,support,index)=>{
          if(!root.visible||sign>0&&barrel===short)return;
          target.getWorldQuaternion(local).invert();
          barrel.getWorldQuaternion(q);
          hand.quaternion.copy(local).multiply(q);
          hand.rotateZ(sign>0?-.87:.13);hand.rotateY(-sign*.16);hand.rotateX(-PI*.5-.12);
          const fingers=support.tools[index]?.mesh?.morphTargetInfluences;
          if(sign<0&&readyAtBelt){
             hand.rotateX(1.91*readyAtBelt);
             hand.rotateZ(.38*readyAtBelt)
          }
          if(fingers){fingers.fill(0);fingers[4]=sign>0?.81:.92-.61*sin(PI*readyAtBelt)}
          else hand.userData.grasp?.(2);
        };
        dismantle.push(()=>{delete data.storyHold;delete data.storyGrip});
      }
    }
    const ramp=(x,a,b)=>ease(max(0,min(1,(x-a)/(b-a))));
    const windowed=(x,a,b,c,d)=>ramp(x,a,b)*(1-ramp(x,c,d));
    function pose({fire=0,pitch=0,time=0,move=0,reload=0,weapon="rifle",improved=false,fray=false,exchanged=false,bash=0,parry=0,bore=null,rest=0,reach=0}={}){
      loading=reload;resting=rest;readyAtBelt=reach;
      short.visible=weapon==="pistol";
      short.userData.notches.visible=!!exchanged;
      if(!short.visible&&improved&&!service)service=rifle(root,false);
      long.visible=!short.visible&&!improved;
      if(service)service.visible=!short.visible&&improved;
      barrel=short.visible?short:improved?service:long;
      if(fray&&barrel===service&&!tie)tie=riderFray(T,service,keep,false);
      if(tie)tie(fray&&barrel===service,time,move,fire,pitch,reload);
      const load=sin(PI*loading);
      barrel.rotation.set(-pitch-(!short.visible?.118:.206)*fire*fire+.013*move*cos(time*8.3)-.52*load,
        .39*load,-.61*load,"XYZ");
      barrel.position.set(.064*load,.006*sin(time*2)+move*.021*sin(time*10)-.132*load,
        (!short.visible?.015:.259)-.084*fire);
      if(bore&&!reload&&!bash&&!parry){
        // The short gun extends a handspan beyond the shoulder. Find
        // elevation from its actual breech after the hand and sway offsets.
        const o=root.position,span=Math.hypot(bore.x-o.x,bore.z-o.z)-barrel.position.z;
        if(span>.01)barrel.rotation.x=-Math.atan2(bore.y-o.y-barrel.position.y,span)-
          (short.visible?.206:.118)*fire*fire
      }
      if(bash>0||parry>0){
        // Match the first-person anticipation, contact and recovery. The
        // outward arc turns the stock forward while both wrists follow it.
        const wind=windowed(bash,.002,.145,.153,.331);
        const swing=windowed(bash,.139,.367,.395,.998);
        const block=parry*(1-max(wind,swing));
        const settle=windowed(bash,.356,.503,.52,.853);
        const pistol=barrel===short;
        barrel.position.x+=(pistol?-.116:-.041)*wind-.044*swing+.068*settle-.103*block;
        barrel.position.y+=(pistol?-.1:.004)*wind+.053*swing-.078*settle+.045*block;
        barrel.position.z+=(pistol?-.173:-.111)*wind+(pistol?.279:.538)*swing-.035*settle+(pistol?.126:.307)*block;
        barrel.rotation.set(barrel.rotation.x*(1-.83*max(wind,swing,block))
          +.26*wind+.233*swing+.131*settle-.151*block,
          barrel.rotation.y-(pistol?.43:.121)*wind+1.96*swing+.24*settle+1.36*block,
          barrel.rotation.z-.267*wind+.194*swing-.358*block,"YXZ");
      }
    }
    return {root,pose,bind,muzzle:()=>barrel.localToWorld(V(0,0,short.visible?.562:1.366))};
  }
  function uniform(parent,french){
    const coat=french?navy:red,trim=french?red:navy;
    return part(parent,french?"法军 · 深蓝燕尾袄":"英军 · 绯色军服",({box,egg,ring,cord,rod})=>{
      ring(coat,[[.727,.215,.154,-.019],[.76,.219,.159,-.017],[.904,.189,.142],[1.006,.161,.121],
        [1.084,.169,.125],[1.21,.188,.137],[1.296,.208,.135],[1.35,.214,.118,-.01],
        [1.391,.192,.098],[1.428,.079,.077]],28,.018);
      ring(trim,[[1.4,.098,.085],[1.414,.094,.083],[1.462,.087,.079]],20);
      ring(gold,[[1.453,.088,.081],[1.46,.089,.081]],20);
      ring(ivory,[[.952,.187,.14],[1.02,.176,.132]],24);
      box(brass,0,.986,.141,.092,.052,.016);box(gold,0,.986,.15,.071,.043,.006);
      for(let i=0;i<6;i++){
        let y=1.057+i*.064;
        egg(gold,0,y,y>1.34?.117:.137,.009,.009,.006);
      }
      box(0x48342a,0,1.181,-.182,.343,.335,.141);
      box(0x6e4c30,0,1.24,-.261,.347,.174,.029);
      rod(0x827869,[-.21,1.38,-.18],[.21,1.38,-.18],.068);
      for(let s of [-1,1]){
        box(ivory,s*.112,1.19,-.279,.031,.334,.011);
        rod(ivory,[s*.112-.014,1.38,-.18],[s*.112+.014,1.38,-.18],.071);
        box(gold,s*.112,1.151,-.287,.041,.039,.012);
        egg(trim,s*.186,1.383,-.016,.072,.021,.093);
        egg(gold,s*.158,1.404,.007,.013,.006,.012);
        if(french)for(let i=-3;i<=3;i++)rod(red,[s*.242,1.379,i*.018],[s*.261,1.304,i*.021],.008);
        // Stitched leather shoulder belts follow the chest instead of a straight chord.
        let strap=[[s*.143,1.366,-.239],[s*.152,1.419,-.034],[s*.134,1.383,.074],
          [s*.086,1.303,.127],[s*.009,1.203,.148],[s*-.071,1.094,.128],[s*-.142,1.017,.079]];
        if(s<0)strap.slice(2).forEach(a=>a[2]+=.012);
        for(let q=-2;q<=2;q++)cord(ivory,strap.map(([x,y,z])=>[x+q*.008,y,z]),.006);
        box(dark,s*.159,.968,.095,.112,.107,.056,0,s*.51);
        egg(0x947447,s*.172,.964,.123,.007);
      }
    });
  }
  function infantryHead(parent,french,variant){
    return part(parent,"军帽与面部"+(french?"法":"英")+variant,({ring,egg,box,rod,cord})=>{
      const hair=variant?0x4c3425:0x29221e,top=french?red:navy;
      ring(skin,[[-.144,.061,.054],[-.05,.064,.069],[.012,.062,.07]],14);
      ring(skin,[[-.089,.035,.037,.046],[-.073,.066,.069,.031],[-.026,.082,.094,.014],
        [.012,.085,.1,.007],[.038,.082,.099,.009],[.077,.087,.106],[.118,.065,.082],[.137,.038,.044]],22);
      egg(hair,0,.026,-.058,.088,.103,.069);
      egg(0xba795e,0,-.046,.099,.027,.006,.004);
      egg(skin,0,.005,.108,.015,.038,.017,-.27);
      egg(0xd9a488,0,-.014,.123,.016,.012,.013);
      for(let s of [-1,1]){
        egg(skin,s*.086,0,-.005,.016,.03,.017);
        egg(hair,s*.08,.03,.013,.013,.061,.032,-.25);
        egg(0xc99173,s*.033,.021,.101,.028,.012,.007,0,.32*s);
        egg(0x47362e,s*.033,.022,.106,.015,.004,.004,0,s*.29);
        egg(hair,s*.034,.038,.102,.027,.005,.005,0,s*.24,s*.107);
        cord(hair,[[s*.004,-.025,.112],[s*.025,-.03,.106],[s*.048,-.042,.093],[s*.06,-.037,.083]],.008);
        if(variant)egg(hair,s*.067,-.037,.052,.019,.052,.032,-.48);
      }
      ring(navy,[[.055,.093,.117],[.095,.097,.12]],20);
      ring(top,[[.093,.098,.12],[.167,.108,.121,-.015],[.175,.102,.116,-.016],[.18,.095,.11,-.016]],20);
      ring(french?navy:red,[[.163,.11,.122,-.015],[.17,.108,.122,-.015]],20);
      egg(coal,0,.055,.097,.096,.008,.077,.13);
      egg(brass,0,.091,.12,.019,.026,.006);egg(gold,0,.096,.126,.011);
      for(let s of [-1,1]){
        egg(brass,s*.093,.071,.025,.008);
        cord(dark,[[s*.093,.07,.025],[s*.068,.061,.091],[0,.064,.121]],.006);
      }
    });
  }
  function gait(parent,french,side,head){
    let trouser=french?0xa22d29:0x202a40,coat=french?navy:red;
    const thigh=part(parent,"裤"+trouser+side,({ring,cord})=>{
      ring(trouser,[[-.45,.058,.074],[-.421,.071,.081],[-.37,.081,.086],
        [-.342,.077,.079],[-.226,.09,.097],[-.104,.096,.115],[.035,.093,.098]],16,.024);
      cord(french?navy:red,[[side*.08,-.03,0],[side*.089,-.215,0],[side*.079,-.36,0],[side*.07,-.407,0]],.006);
    });
    let shin=part(thigh,"军靴"+trouser,({ring,egg,box})=>{
      ring(trouser,[[-.175,.068,.071],[-.164,.085,.089],[-.138,.074,.079],[-.115,.08,.083],
        [-.093,.079,.088],[-.039,.069,.078],[.02,.064,.071]],16,.035);
      ring(coal,[[-.444,.059,.073],[-.41,.057,.078],[-.373,.065,.074],[-.35,.056,.063],
        [-.231,.074,.079],[-.16,.071,.076],[-.147,.075,.082]],14);
      ring(0x53423c,[[-.176,.076,.083],[-.161,.076,.082]],14);
      egg(dark,0,-.443,.056,.069,.064,.142);
      egg(0x13171c,0,-.48,.064,.073,.024,.153);
      box(0x16151a,0,-.494,-.019,.102,.024,.092);
    });
    shin.position.y=-.409;
    const upper=part(parent,"上袖"+coat,({egg,ring})=>{
      egg(coat,0,.017,0,.074,.072,.079);
      ring(coat,[[0,.069,.071],[.05,.075,.08],[.106,.074,.078],[.214,.068,.069],[.24,.063,.071],[.293,.059,.06],[.306,.046,.05]],16,.02);
    });
    const fore=part(parent,"下袖"+coat,({egg,ring})=>{
      egg(coat,0,.015,0,.064,.057,.061);
      ring(coat,[[.003,.066,.063],[.044,.071,.067],[.08,.067,.064],[.101,.071,.07],[.182,.06,.062],[.234,.057,.057]],16,.018);
      ring(french?red:navy,[[.192,.063,.065],[.256,.051,.054]],14);
      ring(gold,[[.195,.064,.066],[.205,.063,.065]],14);
      egg(skin,0,.286,0,.045,.066,.044);
    });
    let shoulder=V(.194*side,1.339,0),elbow=V(),hand=V(),d=V(),pole=V();
    function joint(mesh,a,b){
      d.subVectors(b,a);mesh.position.copy(a);mesh.scale.y=d.length()/.29;
      mesh.quaternion.setFromUnitVectors(up,d.normalize());
    }
    return function animate(phase,run,rifle,fall,kneel,cover,step,load,reaction){
      const swing=side*sin(phase),lift=max(0,side*cos(phase)),bend=lift*run;
      thigh.position.set(side*.097,.915,.042*side*(1-run));
      thigh.rotation.set(-swing*run*.48-.28*bend-.042*side*(1-run)-fall*.21,side*.085,side*(.034+.18*fall));
      shin.rotation.x=.66*bend+.025+fall*.32;
      const sideWave=step*sin(phase);
      thigh.rotation.z+=.28*sideWave*side;
      thigh.rotation.x+=kneel*(side>0?-1.38:.012)-.637*cover;
      shin.rotation.x+=kneel*(side>0?1.52:1.71)+1.306*cover;
      const flex=reaction.buckle*(1-.13*side*reaction.side);
      thigh.rotation.x-=.72*flex;shin.rotation.x+=1.45*flex;
      thigh.rotation.z+=side*(.096*flex+.072*reaction.twist);
      thigh.position.y+=max(0,side*step*cos(phase))*.075+.055*cover;
      const grip=side<0?.277:.503-.137*load,job=reaction.work;
      hand.set(side>0?.046*load:0,-.056+(side>0?.084*load:0),grip).applyQuaternion(rifle.quaternion).add(rifle.position);
      // Slide the forward grip along the wood to the nearest point
      // within arm's reach. Don't move the muzzle or the trigger hand.
      if(side>0&&grip>.382&&!job?.hands){
        const excess=d.subVectors(hand,shoulder).lengthSq()-.583**2;
        if(excess>0){
          pole.set(0,0,1).applyQuaternion(rifle.quaternion);
          const along=d.dot(pole);
          if(along>0)hand.addScaledVector(pole,-min(grip-.382,along-sqrt(max(0,along*along-excess))))
        }
      }
      // The light rig has no finger bones. Bring the palm itself up to
      // the turning cap (or the mouth when calling across the water).
      // Keep the other hand on the gun throughout.
      if(side>0&&job?.shade){
        const call=job.call||0;
        d.set(.074,.074-.111*call,.158-.011*call).applyQuaternion(head.quaternion).add(head.position);
        hand.lerp(d,job.shade)
      }else if(job?.hands){
        reaction.work.hands(side,hand);
        reaction.work.contact?.(side,hand)
      }
      if(reaction.plead)hand.set(side*.286,1.28+.13*reaction.plead,.49*reaction.plead);
      d.subVectors(hand,shoulder);
      const h=sqrt(max(.001,.294**2-d.lengthSq()*.25));
      d.normalize();pole.set(side*.72,-.93,-.32);
      pole.addScaledVector(d,-d.dot(pole)).normalize();
      elbow.lerpVectors(shoulder,hand,.5).addScaledVector(pole,h);
      joint(upper,shoulder,elbow);joint(fore,elbow,hand);
    };
  }
  const ease=x=>x*x*(3-2*x);
  const {fitCoat,clearCoat}=makeGardenCoats(T,keep);
  // A loose horse can stand between the player and the camera.
  // Keep the coat and tack together and switch the whole effect
  // off in the saddle, during mount/dismount and in a cutscene.
  const bay=makeGardenCoats(T,keep,2.37);
  function placeCamera(cam,p,head,onFoot){
     clearCoat(cam,p,head);
     bay.clearCoat(onFoot?cam:null,p,head)
  }
  function soldier(index=0){
    const french=index%3===1,sign=index%2?1:-1;
    const root=group(stage,(french?"法军":"英军")+" · "+(index+1)),pivot=group(root,"倒地"),body=group(pivot,"步态");
    const imported=tripo?tripo(body,french,index):null;
    root.userData.tripo=!!imported;
    let barrel,head,left,right;
    if(!imported){
      uniform(body,french);
      head=infantryHead(body,french,index%2);
      barrel=rifle(body,false);
      left=gait(body,french,-1,head);right=gait(body,french,1,head);
    }
    pivot.scale.setScalar(.98+.044*(index*.619%1));
    const {kneePhase,drill,chest,torsoShift}=gardenGuardStance(!!imported);
    const ramp=(x,a,b)=>ease(min(1,max(0,(x-a)/(b-a))));
    const reaction={flinch:0,buckle:0,twist:0,fall:0,land:0,side:sign};
    let grounded=false;
    const boots=imported?makeGardenFootwork():null;
    function pose({ground:terrain,who,stoop=0,time=0,move=0,fire=0,down=0,pitch=0,reload=0,cover=0,strafe=0,bash=0,stun=0,
      trauma=10,handed=sign,high=false,close=false,wounded=false,plead=0,work}={}){
      // A short local recoil, a buckling step, then an accelerating fall.
      // The same curve drives both the militia rig and the skinned uniforms.
      const flinch=ramp(trauma,0,.066)*(1-ramp(trauma,.075,close?.38:.29));
      const twist=ramp(trauma,0,.127)*(1-ramp(trauma,.16,.47))*(high?.85:1);
      const buckle=ramp(down,.08,.46)*(1-ramp(down,.48,.88))*(1-.65*cover)*(1-.73*kneePhase(reload));
      const u=min(1,max(0,(down-(high?.079:.14))/(high?.722:.655)));
      const fall=u*u*(1.62-.62*u);
      const land=ramp(down,.793,.866)*(1-ramp(down,.866,.998));
      // A wounded man braces on his elbows. Do not lever the entire
      // skeleton off the ground around an ankle as the shoulders rise.
      const pull=wounded&&!work?.prone?ramp(trauma,.78,1.17)*(1-ramp(trauma,4.8,6.14))*(.64+.36*sin(time*4.2)):0;
      Object.assign(reaction,{flinch,buckle,twist,fall,land,postArms:who?.postArms||0,side:handed,plead,work,pull,thread:!!who?.thread,checking:who?.lookBack||who?.turnTail||null,glance:max(-.95,min(.95,(who?.hailYaw||0)+(who?.peerYaw||0)+(who?.bridgeTurn||0)+(who?.callYaw||0)+(who?.threadLook||0))),
        callNod:(who?.callNod||0)+(who?.peerNod||0),callJaw:max(who?.callJaw||0,who?.peerJaw||0)});
      const strideAllowed=terrain&&who&&down===0&&trauma>.38&&bash<.01&&stun<.01;
      if(boots&&!strideAllowed)boots.clear();
      const feet=reaction.feet=boots&&strideAllowed?
        boots.step(who,root.position,root.rotation.y,time,pivot.scale.y,terrain):null;
      // Blinks, breaths and glances keep their own clock even when the
      // next step is a turn on the spot, or a shortened final stride.
      const idle=reaction.idle=(time-(down>0?trauma:0))*9.15+index*3.76;
      const phase=feet?feet.phase:idle;
      const kneel=max(stoop,who?.knee??kneePhase(reload))*(1-fall);
      cover*=1-kneel;cover*=1-fall;
      const planted=1-ramp(down,0,.32);
      const load=kneel*sin(reload*PI)**2,step=strafe*planted*(1-kneel);
      const rest=reaction.stockRest=(who?.stockRest||0)*kneel*(1-fall);
      const run=move*planted*(1-kneel)*(1-abs(step))*(1-cover*.83);
      const thrust=ease(max(0,min(1,(bash-.62)/.12,(1-bash)/.23)))*(1-fall)*(1-stun);
      const draw=ease(max(0,min(1,bash/.47,(.74-bash)/.17)))*(1-fall)*(1-stun);
      // A parry has its own recoil. A gunshot already has the impulse above.
      stun*=trauma<1?0:1-fall;
      const nod=.004*sin(idle*.23),kick=fire*fire;
      const sweep=.36+.23*(index%3)+.12*(close?1:0);
      const force=high?.15:close?.132:.088;
      if(!grounded&&down>=.795&&down<1){
        const offset=V(-handed*sin(sweep),.05,-cos(sweep)).applyQuaternion(root.quaternion).add(root.position);
        for(let j=0;j<5;j++){
          const d=j*2.37+index;
          spawn("smoke",offset,V(1.16*cos(d),.19+.06*j,1.16*sin(d)),.35+.04*j,.18+.024*j,0xb59f87,.30);
        }
      }
      grounded=down>=.795;
      pivot.rotation.set(-(imported?1.573:1.556)*fall-force*flinch+.054*land,
        handed*(sweep*ramp(down,.19,.91)+.105*twist),
        handed*(.081*fall+.137*buckle+.041*flinch),"YXZ");
      pivot.position.set(-handed*(.075*buckle+.043*twist+.14*fall),
        (imported?.207:.231)*fall+.024*land,-.049*twist-.071*buckle-.14*fall);
      pivot.rotation.z+=.051*handed*pull;
      // Compensate for the planted boot's arc. The two models have different stances.
      const ground=imported?.025+.025*cos(phase*2)-.011*sin(phase*2)-.040*sin(phase)-.004*cos(phase)-.008*sin(phase*3)
                           :-.009+.020*cos(phase*2)-.005*sin(phase*2)-.005*cos(phase*4);
      body.position.set(.022*sin(phase)*run,ground*run-.008*kick+.003*sin(idle*.3),-.049*kick);
      body.position.y+=torsoShift(kneel,cover)-.23*buckle-.022*flinch;
      body.position.x+=.029*step*sin(phase);
      body.rotation.z=-.029*sin(phase)*run-.057*step+handed*.06*twist;
      body.rotation.x=.023*cover+.09*buckle;
      body.rotation.y=.048*step*cos(phase)+handed*.14*twist;
      if(abs(step)>.001)body.position.y+=step*step*(.011*cos(phase*2)-.007);
      body.position.z+=.289*thrust-.147*draw-.223*stun;
      body.position.y-=.053*thrust+.064*draw;
      body.rotation.x+=.119*thrust-.071*draw-.148*stun;
      body.rotation.z+=sign*(.14*stun-.064*draw);
      body.rotation.y+=sign*(.17*draw-.12*thrust);
      if(imported){imported.pose(phase,run,kick,fall,pitch,kneel,cover,step,load,draw,thrust,stun,reaction);return}
      head.position.set(-.031,1.552+nod,.039);
      head.rotation.set(.07-.19*(reaction.checking?.rise||0)-pitch*.55+reaction.callNod+(work?.gaze||0)+.052*fire+.17*fall+.36*load+.208*cover,(work?.yaw||0)+reaction.glance+(reaction.checking?.face||0)+.031*sin(idle*.23),.065);
      barrel.position.set(-.131,1.412+nod-.14*run-.21*fall,.069-.057*kick);
      barrel.rotation.set(-pitch+.25*run-.124*kick+.29*fall+nod,.031+.37*run+sign*.72*fall,.015*run);
      barrel.position.y-=.181*kneel+.129*cover;
      barrel.rotation.x-=.37*kneel+.24*load-.19*cover;
      barrel.rotation.y+=.426*kneel+.102*rest;
      barrel.position.y-=.161*rest;
      barrel.position.z+=.103*rest;
      barrel.rotation.x+=(-1.152+nod-barrel.rotation.x)*rest;
      head.rotation.y+=.159*rest;
      barrel.rotation.z-=.47*load+.17*draw-.12*stun;
      barrel.position.z+=.133*thrust-.107*draw;
      barrel.rotation.x+=.39*draw-.115*thrust-.35*stun;
      head.rotation.x+=.11*draw-.26*stun-(high?.37:.14)*flinch+.23*buckle+.11*land;
      head.rotation.y+=handed*(.17*twist+.39*fall);
      barrel.position.y-=.16*buckle+.08*twist;
      barrel.rotation.x+=.44*buckle-.165*flinch;
      barrel.rotation.z+=handed*(.32*twist+.29*fall);
      work?.faceWrist?.(head);
      work?.(barrel);
      gardenPostStock(barrel,reaction.postArms,kneel,load,work);
      left(phase,run,barrel,fall,kneel,cover,step,load,reaction);
      right(phase,run,barrel,fall,kneel,cover,step,load,reaction);
    }
    root.traverse(fitCoat);
    pose();
    return {root,pose,chest,drill,french,sleeves:imported?.sleeves,uniformAt:imported?.uniformAt,fallScale:pivot.scale.y,
            localContact:q=>body.worldToLocal(q),worldContact:q=>body.localToWorld(q),
            get gaitPhase(){return reaction.feet?.phase??reaction.idle},
            get footfall(){return reaction.feet?.contact},get hasSoles(){return !!boots},barrel:imported?.barrel||barrel,muzzle:imported?imported.muzzle:muzzleOf(barrel)};
  }
  // A seamless robe map in the original costume's coordinates, front at u=.5.
  function silk(sleeve){
    const canvas=document.createElement("canvas");canvas.width=sleeve?512:1024;canvas.height=1024;
    const c=canvas.getContext("2d"),w=canvas.width,blue="#153047",light="#ffe9a3",rust="#a63e28",ochre="#b16a16";
    c.fillStyle="#edb430";c.fillRect(0,0,w,1024);c.lineJoin=c.lineCap="round";
    function stroke(col,l,shape){
      c.strokeStyle=col;c.lineWidth=l;c.stroke(new Path2D(shape));
    }
    function disk(x,y,r,fill){
      c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
    }
    function cloud(x,y,k,color){
      c.save();c.translate(x,y);c.scale(k,k);
      const outline="M-32 9 Q-19 9 -15 4 C-24 -1 -13 -14 -6 -9 C-3 -22 17 -21 16 -9 C36 -7 23 8 14 4 Q7 1 1 5 L-9 11";
      stroke(ochre,7,outline);stroke(color,4,outline);
      stroke(light,2,"M-8 2 C-5 -9 14 -10 8 -3 C7 0 4 0 3 -2");
      c.restore();
    }
    for(let j=0;j<20;j++)for(let i=0;i<=w/64;i++){
      let x=i*64-(j%2)*32,y=54*j;
      cloud(x,y,.54+sin(j*60+i)*.12,(i+j)%5===1?"#5b9b9a":(i+2*j)%7===0?"#ef7144":"#ffe8a7");
      disk(x+31,y+20,3,ochre);disk(x+31,y+18,2,light);
    }
    function roundel(x,y,k){
      c.save();c.translate(x,y);c.scale(k,k);
      disk(0,0,110,ochre);disk(0,0,107,light);disk(0,0,104,blue);disk(0,0,99,"#e4a62c");
      for(let j=0;j<24;j++){
        c.rotate(TAU/24);
        stroke(ochre,3,"M-10 95 Q0 84 10 95");
      }
      const dragon="M-74 -20 C-65 -118 99 -79 51 -22 C24 9 -38 3 -28 45 C-17 97 100 56 73 -9 C65 -32 42 -9 62 9";
      stroke(blue,29,dragon);stroke(ochre,25,dragon);stroke(light,18,dragon);
      c.setLineDash([1,5]);stroke(ochre,15,dragon);c.setLineDash([]);stroke("#f5c43f",6,dragon);
      for(let side of [-1,1]){
        c.save();c.scale(side,1);
        stroke(blue,6,"M11 -36 L28 -56 L25 -69 M28 -55 L42 -58");
        stroke(light,3,"M11 -36 L28 -56 L25 -69 M28 -55 L42 -58");
        stroke(rust,8,"M10 -39 Q32 -35 35 -19 L22 -24 L34 -5 L20 -9 L27 1 L0 -9");
        stroke(blue,4,"M9 -12 C64 -48 28 19 67 -3 M15 4 Q19 30 7 29");
        stroke(blue,9,"M12 17 Q57 42 57 12 M-18 32 Q-62 28 -51 53");
        stroke(light,5,"M12 17 Q57 42 57 12 M-18 32 Q-62 28 -51 53");
        for(let a=-2;a<=2;a++)stroke(blue,2,"M57 14 l"+(a*5)+" -10 M-51 51 l"+(a*4)+" 9");
        c.restore();
      }
      disk(0,-23,24,ochre);disk(0,-23,20,"#f0b938");
      for(let s of [-1,1]){
        c.save();c.scale(s,1);
        stroke(blue,3,"M0 -34 L7 -31 Q17 -38 24 -34 M6 -26 Q11 -19 18 -26 M1 -20 L4 -14 M13 -12 Q27 -22 46 -18");
        stroke(light,3,"M4 -31 Q10 -34 18 -34 M1 -19 L3 -15");
        stroke(rust,4,"M2 -10 Q15 -5 17 -15 L25 -12 L18 -7 M6 -35 Q13 -48 20 -44");
        stroke(blue,2,"M9 -10 C29 -34 52 -11 41 -8 C38 -6 32 -11 36 -14");
        disk(12,-26,3,blue);disk(11,-27,1.2,light);
        c.restore();
      }
      stroke(blue,6,"M-12 -6 Q-3 2 11 -6");stroke(light,3,"M-8 -6 Q-1 -1 7 -6");
      disk(0,-14,5,ochre);disk(-3,-15,1.7,blue);disk(3,-15,1.7,blue);
      disk(-66,6,12,rust);disk(-66,6,6,light);c.restore();
    }
    if(sleeve){roundel(255,225,1.16);roundel(0,225,1.16);roundel(512,225,1.16)}
    else{
      for(let x of [0,512,1024])roundel(x,156,1.04);
      for(let x of [165,510,855])roundel(x,529,1.26);
      for(let x of [256,768])roundel(x,105,.7);
      stroke(blue,15,"M499 0 C519 53 634 41 665 90 L773 207");
      stroke(light,4,"M499 0 C519 53 634 41 665 90 L773 207");
    }
    const base=sleeve?850:796;
    c.fillStyle=blue;c.fillRect(0,base,w,1024-base);
    if(!sleeve){
      const dyes=["#35869a","#e8c87c","#d16640","#f5e2ac","#285d73","#db8830","#96b9a6","#ecb04c"];
      for(let i=-14;i<=64;i++)stroke(dyes[(i+16)%8],12,"M"+(i*16)+" 1015 l140 -171");
      for(let j=0;j<3;j++)for(let i=-1;i<18;i++){
        let x=64*i+32*(j%2),y=base+72-j*26;
        disk(x,y,42,blue);disk(x,y,39,j===1?"#83bab1":"#f9d98a");disk(x,y,36,blue);
        disk(x,y,33,"#588e9b");disk(x,y,30,blue);disk(x,y,23,"#edd193");disk(x,y,19,blue);
        cloud(x,y,.61,light);
      }
    }else{
      for(let j=0;j<2;j++)for(let i=-1;i<=8;i++)cloud(i*64+32*(j%2),890+j*66,1.1,j?"#de8c3d":light);
    }
    for(let y of [base-5,base+3,1002,1011]){c.fillStyle=light;c.fillRect(0,y,w,4)}
    let tex=keep(new T.CanvasTexture(canvas));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.wrapS=T.RepeatWrapping;return tex;
  }
  function emperor(){
    const root=group(stage,"咸丰 · 明黄龙袍"),native=(config.actorFactory||za)({role:"player",job:"wait",age:29,seed:1084,level:2});
    const {g,head,costume}=native;
    root.add(g);costume.hat.visible=false;
    let robe;
    for(let key of ["robe","sleeve"]){
      const source=costume[key],cloth=keep(source.clone());cloth.map=silk(key==="sleeve");
      cloth.color.setHex(0xffffff);cloth.roughness=.57;cloth.metalness=.075;
      cloth.onBeforeCompile=source.onBeforeCompile;cloth.customProgramCacheKey=source.customProgramCacheKey;
      g.traverse(node=>{
        if(node.material!==source)return;
        node.material=cloth;
        if(key==="robe"&&node.parent===g)robe=node
      });
    }
    part(head,"夏朝冠 · 朱纬金顶",({ring,rod,egg,cord})=>{
      ring(coal,[[.031,.086,.11],[.06,.09,.114],[.107,.082,.098],[.136,.031,.041]],28);
      ring(0xc69a57,[[.045,.188,.193],[.05,.19,.195],[.065,.175,.18],[.158,.05,.055],[.173,.02,.021]],56,.013);
      ring(0x3c2924,[[.043,.189,.194],[.049,.193,.197],[.055,.188,.191]],56);
      ring(0xb72522,[[.079,.152,.156],[.097,.133,.136],[.144,.086,.088],[.181,.037,.039]],64,.025);
      for(let i=0;i<65;i++){
        const a=TAU*i/65,r=.144+.021*sin(11*a);
        rod([0xbe2920,0x9f1e1e,0xd64126][i%3],[.03*sin(a),.183,.03*cos(a)],[r*sin(a),.225-r*.93,r*cos(a)],.002,.005,4);
      }
      ring(gold,[[.175,.042],[.19,.036],[.203,.023],[.216,.016],[.232,.022],[.24,.009]],20);
      for(let i=0;i<8;i++)egg(ivory,.023*sin(TAU*i/8),.207,.023*cos(TAU*i/8),.006);
      egg(0xffedc8,0,.247,0,.019,.021,.019,0,0,0,16);
      egg(gold,0,.075,.174,.022,.025,.01);egg(0xe4f0d4,0,.077,.182,.015,.018,.008);
      for(let s of [-1,1]){
        for(let j=0;j<10;j++){
          const t=j/10;
          rod(j%3?0x3e2822:0x291e1a,[s*(.003+.013*t),-.035+.003*t,.105-.001*t],
            [s*(.015+.021*t),-.042-.007*t,.104-.01*t*t],.0019,.00048,5);
          rod(0x352320,[s*(.012+.011*t),-.035,.104-.002*t],
            [s*(.026+.011*t),-.042-.009*t,.1-.009*t],.0017,.00029,5);
        }
      }
    });
    part(costume.belt,"镂金玉带",({ring,box,egg})=>{
      ring(0xd99c39,[[-.035,.185,.138],[.034,.185,.138]],36);
      for(let h of [-.033,.029])ring(0x785028,[[h,.187,.139],[h+.004,.187,.139]],36);
      for(let i=0;i<14;i++){
        const a=i*TAU/14;
        egg(gold,.185*sin(a),.002,.14*cos(a),.023,.028,.014,0,a);
        egg(0xa7c9ae,.19*sin(a),.002,.146*cos(a),.017,.021,.013,0,a);
      }
    });
    part(costume.collar,"东珠朝珠",({egg,cord})=>{
      const strand=Array.from({length:37},(_,i)=>{
        let a=PI*i/36;return [.114*cos(a),-.248*sin(a),.084+.071*sqrt(sin(a))];
      });
      cord(0xb98c57,strand,.0026);
      for(let i=0;i<=36;i++){
        const a=PI*i/36;
        egg(i%9===0?0xa92c20:i%3===1?0xe3c278:0xf6ebcd,.114*cos(a),-.248*sin(a),.084+.071*sqrt(sin(a)),i%9===0?.014:.009);
      }
      egg(0x8cbb9f,0,-.278,.157,.011,.018,.011);
      for(let s of [-1,1])cord(0xc49a67,[[s*.113,0,.083],[s*.119,-.003,.022],[s*.094,-.018,-.076],[0,-.045,-.107]],.006);
    });
    let last=0,phase=0;
    function pose({move=0,ride=false,time=0,down=0,mount=ride?1:0,look}={}){
      const dt=min(.09,max(.001,time-last));last=time;phase=(phase+dt*1.47*move)%1;
      // The root travels from ground to saddle during pickup. The original
      // mounted rig lifts the shoulders by another 10 cm on its first frame.
      mount=min(1,max(0,mount));
      g.position.y=-.88*mount-(ride?.1:0);
      g.rotation.x=down*1.27;
      native.pose({time,dt,phase,speed:ride?0:move*2.27,seated:ride,ride,look:look??(ride?.09:.18*sin(time*.72)),lower:.074});
    }
    dismantle.push(()=>native.dispose());pose();return {root,pose,robe};
  }
  // The commissioned infantry file contains a single non-rigged Tripo mesh.
  // Bind the boots, knees and firing stance once, and share maps across units.
  let tripoReady=false,disposed=false;
  let tripo=null;
  if(glbData)try{tripo=makeInfantry(T,glbData,{keep,dismantle,rifle,muzzleOf,onReady:()=>{if(!disposed)tripoReady=true}})}
  catch(err){console.warn('联军蒙皮模型加载失败',err)}

  // Transient black powder smoke, sparks and short-lived tracer streaks.
  // Objects are pooled and capped for repeated assaults.
  function haze(flare){
    const c=document.createElement("canvas");c.width=c.height=128;
    const ctx=c.getContext("2d");let seed=4359;
    const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
    function puff(x,y,r,alpha){
      let g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,"rgba(255,255,255,"+alpha+")");g.addColorStop(.39,"rgba(255,255,255,"+alpha*.49+")");
      g.addColorStop(1,"rgba(255,255,255,0)");ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    }
    puff(64,64,64,flare?.86:.48);
    if(flare){puff(64,64,28,1);puff(64,64,12,1)}
    else for(let i=0;i<46;i++){
      let a=rand()*TAU,r=rand()*41;puff(64+r*cos(a),64+r*sin(a),9+rand()*15,.21);
    }
    return keep(new T.CanvasTexture(c));
  }
  const smoke=haze(false),glow=haze(true),tube=keep(new T.CylinderGeometry(.24,1,1,6).rotateX(PI/2)),
      pool={smoke:[],flare:[],spark:[],fiber:[]},effects=group(stage,"火星与硝烟");
  let fxSeed=9187;
  const random=(a,b)=>a+((fxSeed=(Math.imul(1664525,fxSeed)+1013904223)>>>0)/4294967296)*(b-a);
  function spawn(type,point,velocity,life,size,col,alpha,length=0,gravity=0){
    let arr=pool[type],fx=arr.find(a=>!a.obj.visible||a.passing);
    if(!fx&&arr.length>=(type==="flare"?14:64))fx=arr.reduce((a,b)=>a.age/a.life>b.age/b.life?a:b);
    if(!fx){
      const opt={transparent:true,depthWrite:false,toneMapped:false,blending:type==="smoke"||type==="fiber"?T.NormalBlending:T.AdditiveBlending};
      let obj=type==="spark"||type==="fiber"?new T.Mesh(tube,keep(new T.MeshBasicMaterial(opt))):
        new T.Sprite(keep(new T.SpriteMaterial({...opt,map:type==="smoke"?smoke:glow})));
      effects.add(obj);arr.push(fx={obj});
    }
    let obj=fx.obj;
    Object.assign(fx,{age:0,velocity,life,size,alpha,length,gravity,passing:false});
    obj.position.copy(point);obj.material.color.setHex(col);obj.material.opacity=alpha;
    // Keep the pool identical. Three allocates UUIDs on creation, so
    // skipping an allocation could change later combat random draws.
    if(type==='flare'||type==='spark')obj.material.visible=config.options?.flash!==0;
    obj.visible=true;obj.scale.set(size,size,length||1);
    if(obj.isMesh)obj.quaternion.setFromUnitVectors(forward,velocity.clone().normalize());
    else obj.material.rotation=random(0,TAU);
    return fx
  }
  function dust(point,axis,n,warm=false){
    for(let i=0;i<n;i++){
      let velocity=axis.clone().multiplyScalar(random(.18,1.27)).add(V(random(-.34,.34),random(.23,.91),random(-.35,.35)));
      spawn("smoke",point,velocity,random(.47,1.26),random(.23,.47),warm?0xbc9e7c:i%2?0xe3e0d8:0xa19f99,.62);
    }
  }
  function shot(from,to,friendly,eyeView=false,ownCloud=false){
    const delta=V().subVectors(to,from),range=delta.length();if(range<1e-4)return;
    const dir=delta.normalize(),color=friendly?0xffd48c:0xff844b;
    if(eyeView){
      // The weapon supplies its flash, primer and a separate world plume.
      // Duplicating that plume a few inches from the eye hid the whole scene.
      if(range>2){
        const travel=min(.117,max(.048,range/200)),length=min(range*.14,1.6);
        spawn("spark",from.clone().addScaledVector(dir,1+.5*length),dir.clone().multiplyScalar((range-1-length)/travel),
          travel,.006,0xf7cb82,.48,length);
      }
      return
    }
    spawn("flare",from,dir.clone(),.145,1.22,color,.96);
    spawn("spark",from.clone().addScaledVector(dir,.19),dir.clone().multiplyScalar(1.6),.097,.071,0xffe19e,1,.49);
    const travel=min(.19,max(.072,range/140)),length=min(range*.46,5.3);
    spawn("spark",from.clone().addScaledVector(dir,.5*length),dir.clone().multiplyScalar((range-length)/travel),
      travel,.016,color,.87,length);
    if(!ownCloud)dust(from,dir,friendly?6:4);
  }
  // Only the short tail of an already missed shot. No second flash
  // or muzzle cloud, and never draw the streak through its backstop.
  function passing(from,to,seconds){
    if(seconds<.03||config.options?.flash===0)return;
    // Borrow an idle streak. The next regular muzzle flash can reclaim
    // it immediately without allocating another Three object.
    if(!pool.spark.some(a=>!a.obj.visible))return;
    const dir=to.clone().sub(from),n=dir.length();
    if(n<.3)return;
    dir.normalize();const line=min(n*.35,2.1);
    spawn("spark",from.clone().addScaledVector(dir,line*.5),
      dir.multiplyScalar((n-line)/seconds),seconds,.011,0xffc777,.69,line).passing=true
  }
  function hit(position,close=false,side=1,high=false){
    // Flecks of lint and the sharp puff of dust knocked out of a uniform.
    // Use independent seeds so cosmetic differences do not affect enemy AI.
    const n=close?5:9;
    for(let i=0;i<n;i++){
      const d=.91*i+side*1.26+position.z*.36,s=i<3?.93:1.51;
      const v=V(s*cos(d),.3+.63*sin(1.9*d),s*sin(d));
      spawn("smoke",position,v,.19+.16*(i%3)*.5,(close?.072:high?.11:.145)*(1+.23*cos(d)),
        i%3?0x957862:0xd8c8aa,close?.43:.74);
      if(!close&&i<6){
        const speck=v.clone().multiplyScalar(1.82);speck.y+=.46;
        spawn("fiber",position,speck,.23+.018*i,.008,i%3?0x463327:0xe8d6ae,.87,.025,.89*9.81);
      }
    }
  }
  function tick(dt){
    for(let type in pool)for(let fx of pool[type]){
      const {obj,velocity,life,size,alpha,length,gravity}=fx;
      if(!obj.visible)continue;
      if(type==='flare'||type==='spark')obj.material.visible=config.options?.flash!==0;
      const age=fx.age+=dt;
      if(age>=life){obj.visible=false;continue}
      const k=age/life;
      obj.material.opacity=alpha*(1-k*k);
      obj.position.addScaledVector(velocity,dt);
      if(gravity){
        velocity.y-=gravity*dt;obj.quaternion.setFromUnitVectors(forward,velocity.clone().normalize());
      }
      if(type==="smoke"){
        const radius=size*(1+2.73*sqrt(k));
        obj.scale.set(radius,radius,1);obj.material.opacity=alpha*(1-k)**2;
        obj.material.rotation+=dt*.74;
        velocity.multiplyScalar(Math.exp(-1.47*dt));velocity.y+=.31*dt;velocity.x+=.13*dt;
      }else if(type==="flare")obj.scale.setScalar(size*(1-k*.66));
      else obj.scale.set(size*(1-k*.52),size*(1-k*.52),length);
    }
  }
  function dispose(){
    if(disposed)return;
    disposed=true;stage.removeFromParent();
    for(let fn of dismantle)fn();
    for(let object of own)object.dispose();
    own.clear();shapes.clear();
  }
  return {clearCoat:placeCamera,fitBay:bay.fitCoat,soldier,emperor,gun,lantern,lightAt,windowAt,unhook,shortArm,fieldArm,saddleArm,shot,passing,hit,tick,effects,dispose,get tripoReady(){return tripoReady}};
}
