// Existing infantry keep both hands on their rifles. The load is lashed to the
// outside of the pack, on the moving shoulder bone or the procedural torso.
function makeRaiderProps(T,layer,nav){
  const {sin,cos,min,max,sqrt,PI}=Math, tau=2*PI;
  const V=(...a)=>new T.Vector3(...a), Y=V(0,1,0), Z=V(0,0,1);
  const smooth=t=>{t=max(0,min(1,t));return t*t*(3-2*t)};
  const stage=new T.Group();stage.name='联军 · 携行物';layer.add(stage);
  const shared=new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.09});
  const porcelain=0xfff9ee,cobalt=0x153e87,gold=0xffbf21,thread=0xffe488,
    lacquer=0x962416,leather=0x60331f,cord=0xe8c28b,iron=0x362928;
  // Bake the ceramic, dyed cloth, and bindings into one draw per load.
  function bake(build){
    const p=[],n=[],c=[],ix=[];
    function add(col,shape,x=0,y=0,z=0,rz=0,ry=0,rx=0){
      if(rx)shape.rotateX(rx);if(ry)shape.rotateY(ry);if(rz)shape.rotateZ(rz);shape.translate(x,y,z);
      const offset=p.length/3,colour=new T.Color(col);
      p.push(...shape.attributes.position.array);n.push(...shape.attributes.normal.array);
      for(let i=0;i<shape.attributes.position.count;i++)c.push(colour.r,colour.g,colour.b);
      for(let i of shape.index.array)ix.push(i+offset);
      shape.dispose();
    }
    const orb=(col,x,y,z,a,b=a,d=a,rz=0,ry=0)=>add(col,new T.SphereGeometry(1,12,8).scale(a,b,d),x,y,z,rz,ry);
    const rod=(col,a,b,r,k=r,N=12)=>{
      const u=V(...a),v=V(...b),d=v.clone().sub(u),geo=new T.CylinderGeometry(k,r,d.length(),N);
      geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,d.normalize()));
      add(col,geo,...u.lerp(v,.5).toArray());
    };
    const knot=(col,points,r=.009)=>add(col,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>V(...q))),points.length*3,r,6));
    build(add,orb,rod,knot);
    const g=new T.BufferGeometry();g.setIndex(ix);
    for(let [key,a] of [['position',p],['normal',n],['color',c]])g.setAttribute(key,new T.Float32BufferAttribute(a,3));
    g.computeBoundingSphere();return g;
  }
  function spoils(add,orb,rod,knot){
    // Blue-and-white pear-shaped vase with a flared mouth and painted petals.
    const x=.072,z=-.01;
    const profile=[[.032,.018],[.068,.026],[.092,.058],[.103,.114],[.099,.173],
      [.08,.216],[.05,.252],[.041,.288],[.04,.344],[.052,.371],[.064,.385],
      [.062,.394],[.051,.393],[.04,.378],[.032,.34],[.032,.286],[.001,.276]];
    add(porcelain,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),28),x,0,z);
    for(let [h,r,w] of [[.171,.099,.006],[.21,.083,.005],[.257,.048,.005],[.333,.041,.004],[.389,.063,.006]])
      add(cobalt,new T.TorusGeometry(r,w,6,24),x,h,z,0,0,PI/2);
    for(let j=0;j<10;j++){
      const a=j*tau/10;
      orb(cobalt,x+.093*sin(a),.191,z+.093*cos(a),.014,.018,.004,0,a);
      orb(cobalt,x+.042*sin(a),.294,z+.042*cos(a),.006,.025,.003,0,a);
    }
    rod(0x243048,[x,.277,z],[x,.303,z],.032);
    // Roll of gold satin, red binding and a loose length hanging over the sack.
    const at=h=>[-.065-h*.341,h,.003];
    rod(gold,at(-.09),at(.309),.079,.078,20);
    for(let h of [.144,.242,.273,.297])rod(h===.242?lacquer:thread,at(h-.008),at(h+.008),.081,.081,20);
    rod(leather,at(.308),at(.31),.054);rod(thread,at(.31),at(.312),.047);rod(iron,at(.312),at(.314),.021);
    orb(0x6d221c,0,-.038,-.003,.215,.191,.158);
    for(let i=0;i<9;i++){
      let t=i*tau/9;
      orb(i%2?0x7d2e29:0x70271e,.119*sin(t),-.033,.077*cos(t),.092,.18,.069,-.15*sin(t),t);
    }
    for(let i=-3;i<=3;i++){
      const dx=-.089+i*.019;
      knot(Math.abs(i)===3?thread:i%2?gold:0xe89b22,[[dx-.037,.193,.002],[dx,.149,-.09],[dx+.018,.09,-.141],
        [dx-.013,-.033,-.149],[dx+.015,-.158,-.139],[dx+.024,-.253,-.157]],.014);
    }
    for(const s of [-1,1]){
      knot(cord,[[-.176,.082,.071*s],[-.053,.072,.161*s],[.088,.066,.148*s],[.2,.082,.044*s]],.012);
      knot(0x9e7448,[[.199,.09,.043*s],[.211,.005,.026*s],[.18,-.133,.032*s],[.089,-.194,.061*s],[-.023,-.224,.008*s]],.009);
      knot(leather,[[-.167,.057,.073*s],[-.15,-.062,.124*s],[-.098,-.184,.083*s],[-.023,-.224,.008*s]],.015);
    }
    knot(leather,[[-.193,.045,.064],[-.146,.143,.172],[-.063,.098,.15],[-.027,.061,.139]],.023);
    orb(cord,.193,.084,0,.039,.032,.054);
    knot(cord,[[.195,.092,0],[.244,.103,0],[.242,.063,.018],[.194,.073,0],[.229,-.033,-.038]],.009);
  }
  function brand(add,orb,rod,knot){
    rod(0x693920,[0,-.439,0],[0,.296,0],.022,.029);
    rod(0xb5884e,[0,-.446,0],[0,-.433,0],.024);
    for(let y of [-.25,-.218,-.119,-.092,.128,.145])rod(y>.1?iron:cord,[0,y-.01,0],[0,y+.01,0],.028);
    for(let j=0;j<7;j++){
      const a=tau*j/7,h=.403+.029*sin(j*2);
      rod(j%2?0x592e1c:0x39211a,[.021*sin(a),.211,.021*cos(a)],[.047*sin(a),h,.047*cos(a)],.021,.03);
      rod(0x792f18,[.047*sin(a),h-.024,.047*cos(a)],[.047*sin(a),h,.047*cos(a)],.03,.024);
    }
    for(let i=0;i<7;i++){
      const y=.216+i*.023;
      rod(i%3?0x98522a:iron,[0,y,0],[0,y+.02,0],.049+i*.004,.055+i*.004,18);
    }
    knot(cord,[[.013,-.252,0],[.067,-.197,.033],[.042,-.104,.066],[.001,-.108,.022]],.011);
    knot(leather,[[.01,-.25,-.01],[-.08,-.22,.07],[-.103,-.105,.127],[-.01,-.109,.013]],.021);
    for(let i=0;i<3;i++)orb(0x8a492a,.052,-.159,.024,.015,.066,.014,.31*i);
  }
  const shape={};
  function load(type){
    return shape[type]||(shape[type]=bake(type==='fire'?brand:spoils));
  }
  // Four separate, curved flame surfaces. Smoke and ash face the camera. They
  // stay upright at the burning end, even while the wooden shaft tumbles.
  let tongues,particles;
  function fireGeometry(){
    const p=[],uv=[],ix=[],g=new T.BufferGeometry();
    for(let j=0;j<4;j++){
      const first=p.length/3;
      for(let k=0;k<=12;k++){
        const h=k/12,r=(j?.044:.079)*(.75+.39*sin(PI*h))*(1-h)**.58;
        for(let l=0;l<12;l++){
          const a=l*tau/12;
          p.push(sin(a)*r,h,cos(a)*r);uv.push(j,a);
          if(k){let lo=first+12*(k-1)+l,hi=first+12*(k-1)+(l+1)%12;ix.push(lo,hi,lo+12,hi,hi+12,lo+12)}
        }
      }
    }
    g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g;
  }
  function cloudGeometry(){
    const p=[],uv=[],ix=[],g=new T.BufferGeometry();
    // Flattened quads are expanded in camera space. The last one is a soft halo.
    for(let j=0;j<23;j++){
      for(let [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(j,j<9?0:j<22?1:2,j*2.431);uv.push(x,y)}
      const i=4*j;ix.push(i,i+1,i+2,i,i+2,i+3);
    }
    g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g;
  }
  function torchFX(){
    const g=new T.Group();g.name='火把 · 苗与余烬';stage.add(g);
    const uniforms={clock:{value:0},burn:{value:1},haze:{value:1}};
    const flame=new T.Mesh(tongues||(tongues=fireGeometry()),new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`
        uniform float clock,burn;
        varying float height,heat;
        void main(){
          float j=uv.x,h=position.y,t=clock*11.+j*3.74, s=step(.5,j);
          vec2 d=vec2(sin(j*2.09),cos(j*2.09));
          float roll=sin(8.*h-t)*.58+cos(5.*h-.71*t)*.42;
          float flicker=sin(uv.y*3.+h*5.-t);
          float amp=(.376-.14*s+.041*sin(t)+.032*cos(1.61*t))*(.27+.73*burn);
          vec3 v=vec3(position.x,0.,position.z)*(.89+.16*flicker+.1*roll)*burn;
          v.xz+=d*s*(.044+.031*h)*burn;
          v.x+=h*(.082*h+.04*roll)*burn;
          v.z+=h*.031*cos(8.*h-.86*t)*burn;
          v.y=h*amp-.036*burn;
          height=h;heat=.1*flicker+.07*roll;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
        }`,
      fragmentShader:`
        uniform float burn;
        varying float height,heat;
        void main(){
          float k=clamp(height+heat,0.,1.);
          vec3 c=mix(vec3(1.7,1.13,.28),vec3(2.7,.27,.007),smoothstep(.05,.54,k));
          c=mix(c,vec3(1.2,.037,.001),smoothstep(.52,.92,k));
          gl_FragColor=vec4(c,burn*(1.-smoothstep(.61,1.,height+.27*heat)));
          #include <colorspace_fragment>
        }`
    }));
    flame.material.forceSinglePass=true;
    const cloud=new T.Mesh(particles||(particles=cloudGeometry()),new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,
      vertexShader:`
        uniform float clock,burn,haze;
        varying vec2 xy;varying vec4 colour;
        void main(){
          float j=position.x,kind=position.y,key=position.z;
          float h=fract(clock*(kind<.5?.87:1.57)+j*.618);
          float wave=sin(11.*h+key);
          vec3 center=vec3(0.);vec2 size=vec2(0.);
          if(kind<.5){
            center=vec3(.048*wave+.24*h*h,.18*burn+.76*h,.078*sin(h*7.+key));
            size=vec2(.064+.115*h);
            colour=vec4(.087,.075,.073,haze*.39*smoothstep(.0,.17,h)*(1.-smoothstep(.37,1.,h)));
          }else if(kind<1.5){
            center=vec3(.068*cos(key)+.16*h*h+.052*wave*h,.041+.6*h*(.8+.2*cos(key)),.086*sin(h*4.+key));
            size=vec2(.006,.015)*(.76+.24*sin(key));
            colour=vec4(1.9,.48,.033,burn*(1.-h*h));
          }else{
            center.y=.104*burn;size=vec2(.276*burn);
            colour=vec4(1.47,.214,.017,.32*burn);
          }
          vec4 eye=modelViewMatrix*vec4(center,1.);
          eye.xy+=uv*size;xy=uv;gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`
        varying vec2 xy;varying vec4 colour;
        void main(){
          float f=max(0.,1.-dot(xy,xy));
          gl_FragColor=vec4(colour.rgb,colour.a*f*f);
          #include <colorspace_fragment>
        }`
    }));
    flame.renderOrder=11;cloud.renderOrder=12;g.add(flame,cloud);
    return {g,uniforms};
  }
  const pool=[],keep=new T.Matrix4(),head=V(),aim=new T.Quaternion();
  let used=0;
  function reset(){
    for(const a of pool){
      a.mesh.visible=false;if(a.fx)a.fx.g.visible=false;
      a.foe=a.bone=null;
    }
    used=0;
  }
  function allocate(i,type){
    if(!pool[i]){
      const mesh=new T.Mesh(load(type),shared);stage.add(mesh);mesh.castShadow=mesh.receiveShadow=true;
      pool[i]={mesh,p:V(),velocity:V(),from:new T.Quaternion(),to:new T.Quaternion(),offset:V()};
    }
    const a=pool[i];a.mesh.geometry=load(type);a.mesh.visible=false;
    a.mesh.name=type==='fire'?'背负火把':'劫掠包袱 · 金缎与青花瓷';
    if(type==='fire'&&!a.fx){
      a.fx=torchFX();a.fx.g.visible=false;
      particles.boundingSphere=new T.Sphere(V(0,.46,0),.85);
      tongues.boundingSphere=new T.Sphere(V(0,.18,0),.36);
    }
    return a;
  }
  function spawn(foes,task,wave=0){
    reset();
    if(!foes?.length||!task)return;
    const {id=0,obj,kind,station}=task;
    let type;
    if(obj==='fuse'||kind==='torch'||kind==='fuse')type='fire';
    else if(obj==='loot'||kind==='loot')type='loot';
    else if(obj==='guard'||kind==='guard'){
      if(id===6)return;
      type=[15,16,33,34,41,42,45].includes(station)?'fire':'loot';
    }
    else if([25,33,41,45].includes(station)&&['fireteam','breach','marks'].includes(kind))type=station===25?'loot':'fire';
    else return;
    const options=foes.filter(f=>f.hp>0&&f.unit?.root);
    if(!options.length)return;
    // Vary which soldier carries the load across waves. Avoid the marksman
    // at the edge of the formation if another soldier is available.
    const patrol=options.filter(e=>!e.rifle),candidates=patrol.length?patrol:options;
    const count=options.length>=5&&candidates.length>1&&task.lead?2:1;
    for(let i=0;i<count;i++){
      const foe=candidates[(id+wave+i*Math.ceil(candidates.length*.5))%candidates.length];
      const root=foe.unit.root,shoulder=root.getObjectByName('肩'),bone=shoulder||root.getObjectByName('步态')||root;
      const a=allocate(used++,type),s=a.side=(id+wave+i)%2?1:-1;
      a.type=type;a.foe=foe;a.bone=bone;a.imported=!!shoulder;a.fall=-1;
      a.seed=(id*.679+wave*1.953+i*2.125)%tau;
      a.mesh.scale.set(s,1,1);
      const fire=type==='fire';
      a.offset.set(s*(fire?.272:.247),(fire?1.409:1.257)-(shoulder?1.395:0),
        shoulder?(fire?-.297:-.337):(fire?-.263:-.329));
    }
  }
  // Keep props in their own layer. No additions to the rig or combat state.
  function follow(a,time){
    const {foe:e,mesh:m,bone}=a,phase=(e.idx||0)*3.76+time*9.15,run=e.move||0;
    bone.updateWorldMatrix(true,false);
    keep.multiplyMatrices(inverse,bone.matrixWorld);
    keep.decompose(m.position,m.quaternion,m.scale);
    const s=a.side;
    m.position.copy(a.offset).applyMatrix4(keep);m.scale.x*=s;
    m.position.y+=run*.011*sin(phase*2+.88);
    const sway=.029*run*sin(phase-.43)+.009*cos(time*1.17+a.seed);
    aim.setFromAxisAngle(Z,s*((a.type==='fire'?-.49:-.234)+sway));
    m.quaternion.multiply(aim);
    m.visible=true;
  }
  const ground=(x,z,y)=>{const v=nav.floor(x,z);return Number.isFinite(v)&&Math.abs(v-y)<.72?v:y};
  function release(a){
    const {foe:e,mesh:m,side:s}=a,fire=a.type==='fire';
    a.fall=0;a.p.copy(m.position);a.from.copy(m.quaternion);
    const h=e.dir||0,base=e.y??a.p.y-1,side=s*(fire?1.18:.96);
    a.velocity.set(cos(h)*side-.16*sin(h),.27,-sin(h)*side-.16*cos(h));
    // Sample the landing point rather than the actor's feet. Recheck along
    // the shaft so the lower end doesn't disappear on a sloping path.
    let t=.49,rest;
    const yaw=h+s*(fire?.57:.28)*sin(a.seed+.84);
    aim.setFromAxisAngle(Z,s*(fire?-1.522:-.87));
    a.to.setFromAxisAngle(Y,yaw).multiply(aim);
    for(let i=0;i<2;i++){
      const x=a.p.x+a.velocity.x*t,z=a.p.z+a.velocity.z*t;
      rest=ground(x,z,base)+(fire?.059:.242)*m.scale.y;
      if(fire)for(let u of [-.42,.395]){
        head.set(0,u*m.scale.y,0).applyQuaternion(a.to);
        rest=max(rest,ground(x+head.x,z+head.z,base)+.047-head.y);
      }
      t=(.27+sqrt(.27*.27+19.62*max(.05,a.p.y-rest)))/9.81;
    }
    a.rest=rest;a.t=t;
  }
  function tumble(a,dt){
    const m=a.mesh,t=a.fall+=dt,b=t-a.t;
    m.position.copy(a.p).addScaledVector(a.velocity,min(t,a.t)+.056*(1-Math.exp(-max(0,b)*10)));
    m.quaternion.slerpQuaternions(a.from,a.to,smooth(t/a.t));
    if(b<0)m.position.y-=4.905*t*t;
    else{
      const bounce=max(0,1-b/.22);
      m.position.y=a.rest+.037*sin(PI*bounce);
      if(bounce>0)m.quaternion.multiply(aim.setFromAxisAngle(Y,.154*bounce*sin(PI*bounce)));
    }
  }
  const inverse=new T.Matrix4();
  function tick(dt,time,foes){
    if(!used)return;
    stage.updateWorldMatrix(true,false);inverse.copy(stage.matrixWorld).invert();
    for(let i=0;i<used;i++){
      const a=pool[i],e=a.foe,m=a.mesh;
      if(foes&&!foes.includes(e)){reset();return}
      if(a.fall<0){
        if(e.hp>0||!m.visible){
          m.visible=e.unit.root.visible&&!e.phase;
          if(!m.visible){if(a.fx)a.fx.g.visible=false;continue}
          follow(a,time);
        }
        if(e.hp<=0)release(a);
      }
      if(a.fall>=0)tumble(a,dt);
      if(a.type==='fire'){
        const {g,uniforms:u}=a.fx;
        const t=a.fall<0?0:max(0,a.fall-a.t);
        g.visible=t<2.7;
        if(!g.visible)continue;
        g.position.set(0,.391*m.scale.y,0).applyQuaternion(m.quaternion).add(m.position);
        u.clock.value=time+a.seed;u.burn.value=1-smooth((t-.76)/1.22);u.haze.value=1-smooth((t-1.71)/.99);
      }
    }
  }
  return {spawn,tick,reset};
}
