// 圆明三园 · 水榭遭遇战。直接使用游戏的英军骨架、长枪、顺子手部和园区。
function makeCounterDuel(T,engine,{foot,actors,options={}}){
const a=engine,cam=a.cam,V=(...v)=>new T.Vector3(...v),pi=Math.PI,{min,max,sin,cos}=Math;
const cl=x=>min(1,max(0,x)),s=x=>(x=cl(x),x*x*(3-2*x)),blend=(a,b,k)=>a+(b-a)*k
const lastView={p:cam.position.clone(),q:cam.quaternion.clone(),angle:cam.fov,lens:cam.userData.lens}
function view(pos,to,angle){cam.position.copy(pos);cam.lookAt(to);cam.fov=angle;cam.userData.lens=angle;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);a.renderer.shadowMap.needsUpdate=true}
const rival=actors.soldier(0),W=a.scene
W.add(rival.root)
rival.root.visible=true
const here=V(941,a.nav.floor(941,828),828),loc=(x=0,y=0,d=0)=>V(here.x-d,here.y+y,here.z-x)
const R=a.renderer, screen=R.getDrawingBufferSize(new T.Vector2()),lensBuffer=new T.WebGLRenderTarget(screen.x,screen.y,{type:T.HalfFloatType,samples:4});
lensBuffer.depthTexture=new T.DepthTexture(screen.x,screen.y,T.UnsignedIntType);
const passCam=new T.OrthographicCamera(-1,1,1,-1,0,1),filmScene=new T.Scene();
const uni={strike:{value:new T.Vector2()},sweep:{value:0},plate:{value:lensBuffer.texture},depthP:{value:lensBuffer.depthTexture},sharp:{value:1},iris:{value:.0036},nearP:{value:.03},farP:{value:46}};
const optics=new T.ShaderMaterial({uniforms:uni,depthTest:false,depthWrite:false,vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
fragmentShader:`uniform vec2 strike;uniform float sweep;uniform sampler2D plate,depthP;uniform float sharp,iris,nearP,farP;varying vec2 st;
float coc(vec2 x){float z=texture2D(depthP,x).x;float inv=(farP-z*(farP-nearP))/(nearP*farP);return clamp((1.-sharp*inv)*iris,-.0135,.015);}
void main(){
 float h=coc(st);float r=abs(h);
 vec3 col=texture2D(plate,st).rgb;float den=1.;
 if(r>.00019){
  vec2 dir=vec2(.71,-.71);const mat2 rot=mat2(-.73737,-.67549,.67549,-.73737);
  for(int i=0;i<54;i++){
   float q=(float(i)+.5)/54.;dir=rot*dir;
   vec2 at=st+dir*r*sqrt(q);float d=coc(at);
   float w=smoothstep(-.0006,.0006,abs(d)-sqrt(q)*r*.78);
   if(d<h-.0012&&h>0.)w*=.14;
   vec3 more=texture2D(plate,at).rgb;float b=dot(more,vec3(.299,.587,.114));w*=(1.+min(1.15,b));
   col+=w*more;den+=w;
  }}
 vec3 light=col/den;
 float D=nearP*farP/(farP-texture2D(depthP,st).x*(farP-nearP));
 float energy=0.;
 vec2 seed=vec2(.607,.794);
 for(int j=0;j<28;j++){
   seed=mat2(-.73737,-.67549,.67549,-.73737)*seed;
   float reach=.0014+.030*pow((float(j)+1.)/28.,1.55);
   vec2 off=seed*reach;
   float upper=texture2D(depthP,st+off).x;
   float lower=texture2D(depthP,st-off).x;
   float z1=nearP*farP/(farP-upper*(farP-nearP)),z2=nearP*farP/(farP-lower*(farP-nearP));
   vec2 delta=(D-vec2(z1,z2))/(D*reach);
   vec2 cutoff=1.-smoothstep(1.56,4.5,abs(delta));
   energy+=max(.0,dot(cutoff,clamp((delta-.044)*2.4,-1.,1.)))*.5;
 }
 light*=1.-.89*min(.59,energy/28.)*(1.-.76*smoothstep(.002,.007,r));
 vec3 a=clamp(light*.65,0.,1.);
 light=mix(light,.686+.364*(1.-exp(-max(vec3(0.),light-.686)*2.7)),step(vec3(.686),light));
 gl_FragColor=vec4(light,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 vec3 c=gl_FragColor.rgb;
 float l=dot(c,vec3(.246,.667,.087));
 float mid=sin(l*3.14159);
 float shadow=(1.-l)*(1.-l);
 float foliage=smoothstep(.005,.156,c.g-c.r)*smoothstep(.0,.195,c.g-c.b);
 vec3 p=c-l;
 float g=l+.012*shadow+.127*mid*sin((l-.544)*3.1416)-.018*mid;
 vec3 a1=vec3(g)+p*(.97-.387*foliage);
 a1+=vec3(-.029,.013,.055)*shadow+vec3(.015,.004,-.036)*mid;
 a1+=vec3(.01,.0,.023)*foliage;
 a1*=vec3(1.009,.988,.969);
 vec2 off=(st-vec2(.5))*2.;
 a1*=1.-.15*pow(dot(off,off),1.25);
 a1+=vec3(.008,.012,.014);
 vec2 b=st-strike;
 float dx=b.x*b.x,dy=b.y*b.y;
 a1+=sweep*vec3(.995,.667,.308)*(.75*exp(-dx/.0032-dy/.0029)+.28*exp(-dx/.053-dy/.00009)+.23*exp(-dx/.016-dy/.018)+.91*exp(-dx/.00014-dy/.00014));
 gl_FragColor.rgb=a1;
}`});
filmScene.add(new T.Mesh(new T.PlaneGeometry(2,2),optics))
const storeState={near:cam.near,far:cam.far,ac:R.autoClear}
function focus(scene,d,f){
 cam.near=.028;cam.far=scene===a.scene?7500:46;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);uni.sharp.value=d;uni.iris.value=f;uni.nearP.value=cam.near;uni.farP.value=cam.far;
 R.autoClear=true;R.setRenderTarget(lensBuffer);R.render(scene,cam);R.setRenderTarget(null);R.render(filmScene,passCam);R.autoClear=storeState.ac;
}
const done=()=>{R.setRenderTarget(null);cam.near=storeState.near;cam.far=storeState.far;cam.updateProjectionMatrix();lensBuffer.dispose();optics.dispose();filmScene.children[0].geometry.dispose()}
function makeDao(){
  const {sin,cos,abs,sqrt,PI,min,max,pow}=Math,tau=2*PI;
  const V=(...a)=>new T.Vector3(...a),Y=V(0,1,0),mix=(x,y,t)=>x+(y-x)*t;
  const saturate=x=>min(1,max(0,x)),smooth=x=>(x=saturate(x),x*x*(3-2*x));
  const range=(x,a,b)=>smooth((x-a)/(b-a)),windowed=(x,a,b,c,d)=>range(x,a,b)*(1-range(x,c,d));
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(52,1,.028,4),screen=new T.Vector2();
  scene.name="小顺子 · 持枪";eye.name="铳口与准星";
  const objects=new Set(),use=x=>(objects.add(x),x);
  function group(parent,name,x=0,y=0,z=0){
    let g=new T.Group();g.position.set(x,y,z);g.name=name;parent.add(g);return g;
  }
  function mesh(parent,g,m,x=0,y=0,z=0){
    let a=new T.Mesh(use(g),m);a.position.set(x,y,z);parent.add(a);return a;
  }
  let seed=887;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function texture(w,h,draw){
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    draw(canvas.getContext("2d"),w,h);let m=use(new T.CanvasTexture(canvas));
    m.anisotropy=4;m.wrapS=m.wrapT=T.RepeatWrapping;m.colorSpace=T.SRGBColorSpace;return m;
  }
  function grain(c,w,h,kind){
    const img=c.createImageData(w,h),data=img.data;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      let a=i/w*tau,b=j/h*tau,k=(j*w+i)*4,n=random()+random()-1;
      if(kind==="wood"){
        const g=a*13+.72*sin(2*b+4*a)+.61*sin(3*b+sin(a*7))+.27*sin(5*a+b);
        const knot=pow(max(0,sin(g*2.04+.46*sin(a*12-b))),6);
        const stain=sin(g*.46)*13+sin(g*1.06)*7+sin(4*g)*4+sin(9*g)*3-15*knot+11*n;
        const pores=pow(max(0,sin(40*g+.4*sin(b*2))),14)*pow(max(0,sin(66*a+4*b)),3);
        const finish=stain-18*pores+4*sin(3*a+b*3);
        data[k]=105+finish;data[k+1]=52+finish*.72;data[k+2]=31+finish*.5;
      }else if(kind==="iron"){
        const v=76+sin(32*a+sin(6*b))*2+sin(7*b+sin(5*a))*3+sin(5*a+sin(b))*5+13*n;
        data[k]=v*.86;data[k+1]=v*.96;data[k+2]=v;
      }else{
        const weave=((i+j)%2===0?4:-4)+5*sin(a*64)+n*18;
        data[k]=31+weave;data[k+1]=73+weave;data[k+2]=98+weave;
      }
      data[k+3]=255;
    }
    c.putImageData(img,0,0);
  }
  const timber=texture(512,1024,(c,w,h)=>{
    grain(c,w,h,"wood");
    // Thin wear in the varnish and nicks alongside the grain.
    for(let i=0;i<570;i++){
      const x=random()*w,y=random()*h,r=2+15*random();
      c.lineWidth=.4+random()*.76;c.strokeStyle=i%5?"rgba(48,19,9,.28)":"rgba(231,180,113,.34)";
      c.beginPath();c.moveTo(x,y);c.lineTo(x+(random()-.5)*3,y+r);c.stroke()
    }
  });
  const burnish=texture(256,512,(c,w,h)=>{
    grain(c,w,h,"iron");
    for(let i=0;i<72;i++){
      c.lineWidth=random()*.91;c.strokeStyle="rgba(213,207,181,"+random()*.46+")";
      let x=random()*w,y=random()*h;c.beginPath();c.moveTo(x,y);c.lineTo(x+(random()-.5)*8,y+random()*46);c.stroke();
    }
  });
  const damask=texture(512,512,(c,w,h)=>{
    grain(c,w,h,"cloth");
    c.lineCap="round";c.lineJoin="round";
    for(let j=-1;j<6;j++)for(let i=-1;i<7;i++){
      c.save();c.translate((i+j%2*.5)*96,32+j*80);
      c.strokeStyle="#84a59440";c.lineWidth=3;
      c.stroke(new Path2D("M-31 -2 Q-15 -9 -11 -3 C-5 2 -5 -21 7 -13 Q11 -22 24 -11 C46 6 21 16 18 5 C8 23 -9 8 3 1 C9 -2 14 4 9 6 M-26 5 Q-11 1 -7 10"));
      c.restore();
    }
    c.fillStyle="#12283c";c.fillRect(0,0,512,119);
    for(let y of [5,19,96,107,122,137]){
      c.fillStyle=y===122?"#5e7d78":"#c39a58";c.fillRect(0,y,512,4);
    }
    for(let i=0;i<=512;i+=64){
      c.save();c.translate(i,60);c.rotate(PI/4);
      c.strokeStyle="#b59962";c.lineWidth=3;c.strokeRect(-16,-16,32,32);
      c.strokeStyle="#5d877e";c.strokeRect(-10,-10,20,20);
      c.restore();c.fillStyle="#bc8a48";c.beginPath();c.arc(i,60,4,0,tau);c.fill();
    }
  });
  const mat=(color,roughness=.5,metalness=0,opts={})=>use(new T.MeshStandardMaterial({color,roughness,metalness,...opts}));
  const wood=mat(0xffffff,.54,.025,{map:timber,bumpMap:timber,bumpScale:.00049}),
    iron=mat(0xedf4f6,.44,.43,{map:burnish,bumpMap:burnish,bumpScale:.00025}),
    blued=mat(0x2b3339,.39,.34,{bumpMap:burnish,bumpScale:.00013}),black=mat(0x141a21,.41,.2),silver=mat(0x909397,.35,.56),
    brass=mat(0xb2854c,.46,.45,{bumpMap:burnish,bumpScale:.00015}),gold=mat(0xe0b575,.36,.39),darkGold=mat(0x785132,.49,.31),
    pearl=mat(0xe9dfba,.51),cord=mat(0xa32d1a,.76),jade=mat(0x73a796,.32),
    cloth=mat(0xffffff,.79,.01,{map:damask,bumpMap:damask,bumpScale:.00056});
  const hide=texture(192,256,(c,w,h)=>{
    const img=c.createImageData(w,h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const k=(j*w+i)*4,pore=random()+random()-1;
      const light=8*Math.cos(i*tau/11+sin(j*tau/86))+pore*26+8*random();
      img.data[k]=56+light;img.data[k+1]=32+light*.65;img.data[k+2]=23+light*.39;img.data[k+3]=255;
    }
    c.putImageData(img,0,0);
  });
  const leather=mat(0xffffff,.67,.04,{map:hide,bumpMap:hide,bumpScale:.00065});
  const skin=mat(0xb87b5a,.76,.01,{vertexColors:true});
  if(typeof ZDA==="function")skin.onBeforeCompile=ZDA;
  const actor=group(scene,"双手与火器"),weaponMount=group(actor,"肩托");

  function box(parent,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const g=new T.BoxGeometry(w,h,d);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);
    return mesh(parent,g,m,x,y,z);
  }
  function bead(parent,m,x,y,z,w,h=w,d=w){
    return mesh(parent,new T.SphereGeometry(1,16,10).scale(w,h,d),m,x,y,z);
  }
  function pin(parent,m,a,b,r,R=r,n=18){
    let p=V(...a),q=V(...b),v=q.clone().sub(p);
    let shape=new T.CylinderGeometry(R,r,v.length(),n);
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,v.normalize()));
    return mesh(parent,shape,m,...p.lerp(q,.5).toArray());
  }
  function wire(parent,m,line,r){
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(line.map(p=>V(...p))),max(12,line.length*4),r,6,false),m);
  }
  // Smooth cross-sections along -Z. Rings can be superellipses for milled edges.
  function profile(parent,m,rows,segments=44,fold=0){
    let points=[],uv=[],ix=[],N=segments+1;
    for(let j=0;j<rows.length;j++){
      let [z,y,w,h=w,ex=1,off=0]=rows[j],v=(z-rows[0][0])/(rows[rows.length-1][0]-rows[0][0]);
      for(let i=0;i<=segments;i++){
        const a=tau*i/segments,x=sin(a),t=cos(a),f=1+fold*(sin(8*a+v*11)+.65*sin(4*a-v*29)+.36*sin(18*a-v*36));
        let index=j*N+i;
        points.push(off+Math.sign(x)*pow(abs(x),ex)*w*f,y+Math.sign(t)*pow(abs(t),ex)*h*f,-z);
        uv.push(i/segments,v);
        if(i&&j)ix.push(index-N-1,index-N,index-1,index-N,index,index-1);
      }
    }
    let g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(points,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
    g.computeVertexNormals();const n=g.attributes.normal;
    for(let j=0;j<rows.length;j++){
      const a=j*N,b=a+segments,d=V().fromBufferAttribute(n,a).add(V().fromBufferAttribute(n,b)).normalize();
      n.setXYZ(a,d.x,d.y,d.z);n.setXYZ(b,d.x,d.y,d.z);
    }
    return mesh(parent,g,m);
  }
  // Group static detailing by material to keep the view model inexpensive.
  function bake(parent){
    const batches=new Map();
    for(let m of [...parent.children])if(m.isMesh){
      const g=m.geometry;m.updateMatrix();g.applyMatrix4(m.matrix);
      let b=batches.get(m.material);
      if(!b){b={p:[],n:[],u:[],i:[]};batches.set(m.material,b)}
      let base=b.p.length/3;
      b.p.push(...g.attributes.position.array);b.n.push(...g.attributes.normal.array);b.u.push(...g.attributes.uv.array);
      for(let i of g.index.array)b.i.push(i+base);
      g.dispose();objects.delete(g);m.removeFromParent();
    }
    for(let [material,b] of batches){
      const g=new T.BufferGeometry();
      for(let [name,array,sz] of [["position",b.p,3],["normal",b.n,3],["uv",b.u,2]])g.setAttribute(name,new T.Float32BufferAttribute(array,sz));
      g.setIndex(b.i);mesh(parent,g,material);
    }
    return parent;
  }
    const sleeve=group(actor,"绣边缎袖");
    profile(sleeve,cloth,[[0,0,.088,.096],[.021,0,.09,.095],[.071,0,.092,.091],[.112,0,.075,.083],
      [.131,0,.083,.092],[.169,0,.079,.084],[.203,0,.076,.084],[.233,0,.077,.075],
      [.264,0,.067,.07],[.278,0,.064,.068],[.301,0,.063,.066],[.326,0,.062,.065],[.334,0,.06,.063],
      [.337,0,.053,.056],[.334,0,.045,.047]],56,.023);
    profile(sleeve,pearl,[[.33,0,.042,.044],[.339,0,.047,.048],[.349,0,.042,.044],[.35,0,.027,.029]],32,.018);
    profile(sleeve,darkGold,[[.324,0,.065,.068],[.328,0,.064,.067]],48,.013);
    sleeve.scale.x=.87;sleeve.scale.y=.88;
    scene.name='御前侍从 · 腰刀';
    W.add(actor)
    const hand=foot.support.tools[0].mesh.clone()
    hand.visible=true;hand.morphTargetInfluences.fill(0);hand.morphTargetInfluences[4]=.992;
    weaponMount.add(hand);hand.rotation.set(-pi/2,pi,0,'YXZ');hand.position.set(.028,-.003,.079)
    const grip=group(weaponMount,'缠丝刀柄')
    const mount=mat(0xb28555,.41,.39,{bumpMap:burnish,bumpScale:.000059,emissive:0x513018,emissiveIntensity:.19});
    const rope=mat(0x254339,.97,.0,{bumpMap:hide,bumpScale:.00032})
    const rope2=mat(0x2e5744,.98,.0,{bumpMap:hide,bumpScale:.00032})
    function lathe(rows,m,rx=1,rz=1){
       const g=new T.LatheGeometry(rows.map(([a,b])=>new T.Vector2(b,a)),64);
       g.scale(rx,1,rz);
       return mesh(grip,g,m)
    }
    lathe([[-.129,0],[-.129,.012],[-.119,.0175],[-.101,.0161],[-.074,.014],[-.035,.0132],[.040,.0138],[.063,.015],[.067,.018],[.071,0]],leather,1,1.17);
    lathe([[-.13,0],[-.13,.014],[-.122,.0187],[-.119,.0181],[-.108,.018],[-.103,.0165],[-.101,.0145]],mount,1,1.13)
    for(let y of [-.126,-.119,-.108,-.102,.051,.059]){
      const rr=y<0?.0183:.0169
      lathe([[y-.0015,rr-.001],[y,rr+.00068],[y+.0012,rr],[y+.00155,rr-.002]],gold,1,1.16)
    }
    for (let n=0;n<15;n++){
      let line=[]
      const yy=-.099+n*.01065
      for(let k=0;k<=40;k++){
        let a=2*pi*k/40,r=.0149+.0021*((yy+.02)/.08)**2
        line.push([cos(a)*r,yy+.004*sin(2*a+n*pi)+.0051*k/40,sin(a)*r*1.132]);
      }
      wire(grip,n%2?rope:rope2,line,.0027)
    }
    // Raised studs and lotus on a recessed gilt repoussé cup.
    lathe([[.048,.015],[.049,.0168],[.056,.0174],[.058,.02],[.065,.027],[.068,.058],[.071,.061],[.074,.058],[.073,.043],[.071,.027],[.076,.024],[.078,.019],[.078,.0]],mount,.88,1)
    lathe([[.065,.058],[.065,.06],[.066,.063],[.068,.064],[.072,.064],[.074,.062],[.074,.059]],gold,.88,1)
    lathe([[.069,.0555],[.063,.053],[.063,.052],[.068,.051]],darkGold,.88,1)
    lathe([[.046,.014],[.0465,.017],[.054,.017],[.061,.022],[.062,.021]],blued,1.02,1.12)
    for(let k=0;k<22;k++){
      let a=k*pi/11,r=.057
      bead(grip,gold,.88*r*cos(a),.065,r*sin(a),.0017,.0026,.0017)
      let line=[]
      for(let j=0;j<=14;j++){
        let w=j*pi/7,t=a+.111*sin(w),v=.038+.011*cos(w)
        line.push([.88*v*cos(t),.0646+.001*cos(w),v*sin(t)])
      }
      wire(grip,gold,line,.00122)
    }
    // curved steel edge, with twin milled fullers in the upper third of either face
    const steel=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
      attribute vec3 polish;varying vec3 p,v,N,sh;
      void main(){
        p=position;v=(modelViewMatrix*vec4(position,1.)).xyz;
        N=normalMatrix*normal;sh=polish;
        gl_Position=projectionMatrix*vec4(v,1.);
      }`,fragmentShader:`
      varying vec3 p,v,N,sh;
      float hash(vec2 j){
        vec3 t=fract(j.xyx*vec3(.1031,.1030,.0973));
        t+=dot(t,t.yzx+33.33);
        return fract((t.x+t.y)*t.z);
      }
      void main(){
        vec3 view=normalize(v);vec3 n=normalize(N);
        vec3 arm=reflect(view,n);
        float grain=hash(floor(vec2(p.x*18600.,p.y*37.)));
        float fleck=hash(floor(vec2(p.x*8600.,p.y*1760.)));
        float band=.5+.5*sin(arm.y*13.+arm.x*3.6+.75*sin(p.y*5.1));
        float glow=.5+.5*cos(arm.y*22.5+arm.z*5.97);
        float shine=pow(band,14.)*.25+.25*pow(glow,12.);
        float reflection=.5+.5*arm.y;
        float m=.38+.7*grain+.25*fleck;
        vec3 cool=vec3(.26,.33,.42);
        vec3 warm=vec3(.95,.82,.65);
        vec3 flux=mix(cool*mix(1.,.56,band),warm,reflection);
        float refl=.5+.5*sin(arm.z*4.58+arm.x*9.57+p.y*7.4);
        float strip=pow(refl,7.5);
        vec3 rgb=flux*(.49+.34*m)*sh.x*(.35+shine*1.24+strip*.44);
        rgb+=vec3(.051,.063,.082)*strip;
        rgb+=vec3(.46,.43,.3)*sh.y*pow(refl,10.);
        float scratch=step(.921,grain)*smoothstep(.61,.87,fleck);
        rgb+=scratch*.087;
        rgb+=vec3(.72,.79,.85)*sh.y*(.47+.29*band);
        rgb*=1.-sh.z*.63;
        gl_FragColor=vec4(rgb,1.);
      }`})
    const pos=[],ind=[],luster=[];
    // blade extends up +Y, cutting edge along -X
    const wrow=[[-1,.0001,.99,.98,0],[-.71,.0034,.94,.84,0],[-.66,.0037,.85,.24,0],
          [-.42,.00388,.70,.05,0],[.14,.0041,.84,.0,.13],[.17,.0042,.91,.12,0],
          [.21,.0038,.49,0,.43],[.26,.00312,.52,0,.66],[.42,.00318,.73,0,.64],[.48,.00424,.94,.22,0],
          [.64,.00415,.74,.0,.15],[.67,.0037,.65,.01,.55],[.71,.00369,.74,.01,.54],[.755,.00413,1,.21,.14],[.96,.00407,.78,.03,0],[1,.00355,.81,.24,.12]]
    const row=[...wrow,...wrow.slice().reverse().map(([x,z,...u])=>[x,-z,...u])]
    const points=124,kc=row.length
    for(let j=0;j<=points;j++){
      let u=j/points, tip=range(u,.884,1),half=(.0257-.0032*u+.0008*sin(u*pi))*pow(max(0,1-tip),.63)
      for(let k=0;k<kc;k++){
         let [xv,z,b,h,dim]=row[k]
         let width=.011*u+.065*u*u*u+.016*tip+xv*half
         pos.push(width,.073+.832*u,z*(1-.34*u)*(1-tip*.95))
         luster.push(b,h,dim)
         let n=(k+1)%kc,base=kc*j
         if(j>0)ind.push(base-kc+k,base-kc+n,base+k,base-kc+n,base+n,base+k)
      }
    }
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geom.setAttribute('polish',new T.Float32BufferAttribute(luster,3))
    geom.setIndex(ind);geom.computeVertexNormals()
    const blade=mesh(grip,geom,steel)
    const bolster=box(grip,mount,0,.0887,0,.052,.027,.011)
    for(let j of [.08,.098])box(grip,gold,0,j,0,.054,.002,.014)
    for(let f of [-1,1]){
      bead(grip,gold,.0002,.089,.0061*f,.006,.006,.0018)
      for(let k=0;k<6;k++)
       bead(grip,gold,.009*cos(k*pi/3),.089+.008*sin(k*pi/3),.0055*f,.002,.002,.0012)
    }
    grip.rotation.y=-.48
    hand.material=hand.material.clone();hand.material.color.setHex(0xa3694c);hand.material.onBeforeCompile=foot.support.tools[0].mesh.material.onBeforeCompile;
    const local=V(0,0,-1),wrist=V(),bar=V()
    const flash=new T.PointLight(0xffac54,0,1.6,1.45);actor.add(flash)
    return {free(){objects.forEach(o=>o.dispose());hand.material.dispose()},actor,grip,weaponMount,blade,flash,hand,render(x,y,z,dir,turn=0,wag=0){
      actor.position.copy(cam.position);actor.quaternion.copy(cam.quaternion)
      weaponMount.position.set(x,y,z)
      weaponMount.quaternion.setFromUnitVectors(Y,dir.clone().normalize())
      weaponMount.rotateY(turn)
      wrist.copy(hand.position).applyQuaternion(weaponMount.quaternion).add(weaponMount.position)
      const elbow=V(.313+.37*x+wag,-.347+.42*y,.105+z*.34)
      bar.subVectors(wrist,elbow)
      const len=bar.length()+.041+.65*s((cam.aspect-1.03)/.29)
      sleeve.quaternion.setFromUnitVectors(local,bar.normalize())
      sleeve.scale.z=len/.35
      sleeve.position.copy(wrist).addScaledVector(bar,-len+.008)
    }}
}
const dao=makeDao(),body=rival.root.children[0].children[0],barrel=body.children[1];
// In contact, hot filings travel from the crossing along the blade's tangent.
let sd=1729
const next=()=>((sd=Math.imul(1664525,sd)+1013904223>>>0)/4294967296)
const filings=[]
const metalContact=new T.Group();dao.actor.add(metalContact)
for(let j=0;j<36;j++){
 const r=next(),a=next()*Math.PI*2,k=.24+next()*.72,v=.35+next()*.83
 const dir=V(-.32+cos(a)*.83,.31+sin(a)*.71,.67*(next()-.5)).multiplyScalar(k)
 const tri=new T.Mesh(new T.CylinderGeometry(.00034,.00116,1,5),
 new T.MeshBasicMaterial({color:r>.43?0xff8f36:0xffdd70,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 metalContact.add(tri)
 filings.push({tri,speed:dir,burst:r*1.2+.27,length:.013*next()+.006,life:2.05+4.7*v,drift:r*.11-.026})
}
const front=new T.PointLight(0xffcc86,.75,3.25,1.8)
front.position.copy(loc(1.26,2.19,-4.39));W.add(front)
const leg=body.children[0];
// Grounding pass: a soft contact field following the local slope of the bridge.
const floorCanvas=document.createElement("canvas")
floorCanvas.width=floorCanvas.height=512
const C=floorCanvas.getContext('2d'),tex=new T.CanvasTexture(floorCanvas)
const mat=new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
const carpet=new T.Mesh(new T.PlaneGeometry(6,6,20,20),mat)
W.add(carpet); const origin=loc(0,0,-3.05); carpet.position.copy(origin)
let attr=carpet.geometry.attributes.position
for(let i=0;i<attr.count;i++){
 let x=attr.getX(i),z=-attr.getY(i)
 let y=a.nav.floor(origin.x+x,origin.z+z)-origin.y
 attr.setXYZ(i,x,y+.012,z)
}
carpet.geometry.computeBoundingSphere()
function placeShade(){
 C.clearRect(0,0,512,512)
 function shade(p,r,v,dy=.25){
  const k=512/6
  let y=p.y-a.nav.floor(p.x,p.z),m=Math.max(0,Math.min(1,1-(y-.048)/dy))
  if(m<=0)return
  const x=256+(p.x-origin.x)*k,z=256+(p.z-origin.z)*k
  const st=C.createRadialGradient(x,z,0,x,z,r*k)
  st.addColorStop(0,'rgba(6,6,9,'+(m*v)+')')
  st.addColorStop(.35,'rgba(12,8,7,'+(m*v*.58)+')')
  st.addColorStop(1,'rgba(13,11,7,0)')
  C.fillStyle=st
  C.fillRect(x-r*k,z-r*k,r*2*k,r*2*k)
 }
 for(let i of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]){
   const v=leg.skeleton.bones[i].getWorldPosition(V())
   shade(v,i<=3?.46:i===4?.31:.225,.63,i<=4?.49:.36)
   if(i===13||i===16)shade(v,.14,.55)
 }
 if(dropCopy.visible)for(let i=0;i<=11;i++)shade(dropCopy.localToWorld(V(0,0,i*.118)),.126,.64,.22)
 tex.needsUpdate=true
}
// Rotate a whole branch as the loose ankle unwinds on landing. No stretching.
function fold(start,end,fall){
 if(!fall)return
 const b=leg.skeleton.bones, basis=leg.getWorldQuaternion(new T.Quaternion()),iv=basis.clone().invert()
 const c=b[start].position.clone(),ax=b[end].position.clone().sub(c)
 let wanted=V(0,-1,0).applyQuaternion(iv)
 const pivot=V().crossVectors(ax,wanted).normalize()
 const q=new T.Quaternion().setFromAxisAngle(pivot,fall)
 for(let j=start;j<=end;j++){
  if(j!==start)b[j].position.sub(c).applyQuaternion(q).add(c)
  b[j].quaternion.premultiply(q)
 }
}

const steelKnuckle=barrel.localToWorld(V(0,0,0))
const dropCopy=barrel.clone();dropCopy.visible=false;W.add(dropCopy);
const D=V(),E=V(),drop={p:V(),q:new T.Quaternion(),go:false}
const floorPoint=(p)=>a.nav.floor(p.x,p.z)
const camTarget=new T.Quaternion()
const floorTip=(y)=>V(0,.016,y)

let prev=null
const blendK=(i,rows)=>{
 let k=rows.findIndex(row=>row[0]>=i)
 if(k<1)return rows[k===0?0:rows.length-1].slice(1)
 const a=rows[max(0,k-2)],b=rows[k-1],c=rows[k],e=rows[min(rows.length-1,k+1)]
 const x=(i-b[0])/(c[0]-b[0]),h=x*x*(3-2*x),j=x*(1-x)*(1-x),q=x*x*(x-1),step=c[0]-b[0];
 return b.slice(1).map((v,n)=>{
  let w=c[n+1]
  if(v===w)return v
  const r=(w-a[n+1])/(c[0]-a[0]),t=(e[n+1]-v)/(e[0]-b[0]);
  const p=(w-v)/step
  function tangent(d){return d*p<=0?0:Math.sign(d)*min(Math.abs(d),Math.abs(1.7*p))}
  return v+(w-v)*h+step*(j*tangent(r)+q*tangent(t))
 })
}
const release=()=>{front.removeFromParent();carpet.removeFromParent();tex.dispose();mat.dispose();carpet.geometry.dispose();dao.actor.removeFromParent();dropCopy.removeFromParent();barrel.visible=true;done();dao.free()}
let glow=0
// Local frame aligned with the British infantryman's foot on the stone bridge.
const pad=loc(0,0,-2.75); pad.y=floorPoint(pad)
const w=(x,y,z)=>pad.clone().add(V(z,y,-x)),fl=(x,z)=>floorPoint(w(x,0,z))-pad.y
const mq=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const bodyQ=mq(0,pi/2)
rival.root.position.copy(pad);rival.root.quaternion.copy(bodyQ)
body.parent.scale.setScalar(1)
for(const m of [body,body.parent]){m.position.setScalar(0);m.rotation.set(0,0,0)}
rival.root.updateMatrixWorld(true)
// Socket bayonet with blued shank, retaining ring and polished triangular blade.
const socket=new T.Group()
barrel.add(socket)
for(const [z,r,l,c] of [[1.315,.022,.117,0x3c4140],[1.271,.024,.018,0x71675b],[1.363,.024,.009,0x716458]]){
 const m=new T.Mesh(new T.CylinderGeometry(r,r,l,28,1,true),new T.MeshStandardMaterial({roughness:.31,metalness:.37,color:c}))
 m.rotation.x=pi/2;m.position.z=z;socket.add(m)
}
const stl=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(.015,.006,1.346),V(.044,.009,1.356),V(.055,.012,1.38),V(.055,.012,1.41)]),24,.0097,10),new T.MeshStandardMaterial({color:0x585757,roughness:.32,metalness:.5}))
socket.add(stl)
{
 const shape=new T.Shape();shape.moveTo(-.008,.006);shape.lineTo(-.005,-.002);shape.lineTo(0,-.012);shape.lineTo(.004,-.002);shape.lineTo(.008,.006);shape.lineTo(0,.004);shape.closePath()
 const g=new T.ExtrudeGeometry(shape,{depth:.385,bevelEnabled:false,steps:72})
 const p=g.attributes.position
 for(let j=0;j<p.count;j++){let q=p.getZ(j)/.385,l=(1-.4*q)*(1-s((q-.846)/.18));p.setXYZ(j,p.getX(j)*l,p.getY(j)*l,p.getZ(j))}
 g.computeVertexNormals()
 const brt=new T.Mesh(g,new T.MeshStandardMaterial({color:0xb4babf,roughness:.24,metalness:.34}))
 brt.position.set(.055,.012,1.384);socket.add(brt)
}
const low=w(1.4,.1,1.5)
const fringe=new T.PointLight(0xffbb67,5.6,5.2,1.6);W.add(fringe);fringe.position.copy(w(-1.14,2.15,-1.61))
front.position.copy(w(1.53,2.15,1.42));front.intensity=4.19;
const dropStage=()=>{cleanLook();socket.traverse(m=>{if(m.isMesh){m.material.dispose();m.geometry.dispose()}});for(const {tri} of filings){tri.geometry.dispose();tri.material.dispose()}fringe.removeFromParent();socket.removeFromParent();release()}
// Correct skin weights at the jaw (the beard must not stretch with the collar).
// Blend brow, lids and jaw on the actual skinned Tripo vertices before skinning.
const priorGeo=leg.geometry,uniformOld=leg.material,selectLod=leg.onBeforeRender
const detail=priorGeo.clone(),flesh=uniformOld.clone()
leg.onBeforeRender=()=>{}
leg.geometry=detail;leg.material=flesh
flesh.normalScale.set(.88,.88)
const pulse={value:new T.Vector4(0,0,0,0)}
const {position:P,skinIndex:SI,skinWeight:SW}=detail.attributes
for(let j=0;j<P.count;j++){
 let x=Math.abs(P.getX(j)),y=P.getY(j),z=P.getZ(j)
 if(y<1.492||y>1.562||x>.106||z<.031)continue
 const r=s((z-.033)/.054)*s((y-1.493)/.014)*s((.105-x)/.025)
 if(r<=0)continue
 let weights=[0,1,2,3].map(k=>[SI.array[j*4+k],SW.array[j*4+k]*(1-r)])
 if(weights.some(w=>w[0]===4))weights.find(w=>w[0]===4)[1]+=255*r;
 else weights.push([4,255*r])
 weights.sort((a,b)=>b[1]-a[1])
 let sum=0
 for(let k=3;k>=0;k--){
  let off=4*j+k;SI.array[off]=weights[k][0];SW.array[off]=k?Math.round(weights[k][1]):255-sum;sum+=SW.array[off]
 }
}
flesh.customProgramCacheKey=()=> 'redcoat+expression6'
flesh.onBeforeCompile=shader=>{
 shader.uniforms.pulse=pulse
 shader.vertexShader='uniform vec4 pulse;varying vec3 surface;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 surface=position;
 if(position.y>1.494 && position.z>.039){
   float front=smoothstep(.041,.099,position.z);
   float x=position.x+.0034,dy=position.y-1.6277;
   float eyeX=(abs(x)-.034);
   float orb=exp(-eyeX*eyeX/.000445)*front;
   float eyelid=exp(-dy*dy/.000084)*orb;
   transformed.y-=pulse.x*.885*dy*eyelid;
   float brow=orb*exp(-pow(abs((dy-.013)/.008),2.));
   transformed.y+=pulse.y*brow*(.305*eyeX-.0017);
   transformed.z+=brow*pulse.y*.0019;
   float jaw=front*smoothstep(1.495,1.51,position.y)*(1.-smoothstep(1.539,1.558,position.y));
   transformed.y-=pulse.z*.0084*jaw;
   transformed.z-=pulse.z*.0034*jaw;
 }
 `)
 shader.fragmentShader='uniform vec4 pulse;varying vec3 surface;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec3 key=floor(surface*vec3(810.,1427.,941.));
 float grit=fract(53.2632*fract(dot(key,vec3(.065721,.005829,.12743))))-.5;
 float cloth=.5+.5*sin((surface.x+surface.y*.824+surface.z*.074)*882.);
 diffuseColor.rgb*=.988+.142*grit+.027*cloth;
 if(surface.y>1.49 && surface.z>.038){
   vec2 f=vec2(abs(surface.x+.0034)-.034,surface.y-1.6277);
   float face=smoothstep(.04,.108,surface.z);
   float brow=face*exp(-f.y*f.y/.000341);
   float shade=smoothstep(.0,.018,f.y);
   diffuseColor.rgb*=1.-shade*brow*.29;
   f.y-=f.x*.044;
   float lid=face*(1.-smoothstep(.41,1.,length(f/vec2(.021,.0075))));
   vec3 closed=vec3(.246,.113,.075)*(1.+grit*.205)*(1.-exp(-f.y*f.y/.0000021)*.71);
   diffuseColor.rgb=mix(diffuseColor.rgb,closed,pulse.x*lid);
   float glint=exp(-dot(f-vec2(.0013,.0013),f-vec2(.0013,.0013))/.0000014);
   diffuseColor.rgb+=vec3(.31,.306,.27)*glint*face*(1.-pulse.x);
   vec2 m=vec2(surface.x+.0034,surface.y-1.5515);
   float mouth=exp(-pow(abs(m.x/.024),4.)-pow(abs(m.y/(.0018+.002*pulse.z)),2.));
   diffuseColor.rgb*=1.-pulse.z*.95*mouth*face;
 }
 `)
}
const dustField=new T.Group();W.add(dustField)
const dirtCanvas=document.createElement('canvas');dirtCanvas.width=dirtCanvas.height=128
const dc=dirtCanvas.getContext('2d')
const gg=dc.createRadialGradient(64,64,0,64,64,64)
gg.addColorStop(0,'rgba(255,255,255,.87)');gg.addColorStop(.38,'rgba(252,241,229,.42)');gg.addColorStop(1,'rgba(249,229,200,0)')
dc.fillStyle=gg;dc.fillRect(0,0,128,128)
const sprTex=new T.CanvasTexture(dirtCanvas),dirt=[]
for(let n=0;n<48;n++){
 const sprite=new T.Sprite(new T.SpriteMaterial({map:sprTex,transparent:true,depthWrite:false,color:0xd2ba93}))
 const dir=next()*pi*2, speed=.22+next()*.57
 const start=V(-.49+.81*(next()-.5),.026,-.704+(next()-.5)*.67)
 dustField.add(sprite)
 dirt.push({start,sprite,vel:V(speed*cos(dir),.122+next()*.41,speed*sin(dir)),lag:next()*4.2,scale:.13+next()*.4,alpha:.066+next()*.142})
}
const debris=[]
for(let n=0;n<30;n++){
 const tri=new T.Mesh(new T.TetrahedronGeometry(1),new T.MeshBasicMaterial({color:next()<.44?0xd4bd91:0x81422b}))
 const r=.00074+next()*.0021
 tri.scale.set(r,r*1.63,r*.417); dustField.add(tri)
 debris.push({tri,velocity:V(-.157-next()*.658,.195+next()*.379,.13+next()*.247),lag:next()*2.9,off:V(.134+next()*.044,1.384+next()*.078,.135+next()*.085)})
}
function perform(i){
 const ramp=(p,q)=>s((i-p)/(q-p)),win=(a,b,c,d)=>ramp(a,b)*(1-ramp(c,d))
 pulse.value.set(.23+.716*win(32,35,36,39)-.204*win(54,67,69,73)+.761*win(73,77,80,87)+.706*ramp(90,97),
  .09+.885*win(12,25,54,64)+.722*win(73,76,79,93),.146+.734*win(21,29,33,48)+.879*win(59,72,84,97),i)
 for(const {sprite,start,vel,lag,scale,alpha} of dirt){
  const u=(i-112.8-lag)/24
  sprite.visible=u>0
  if(!sprite.visible)continue
  const v=start.clone().addScaledVector(vel,u)
  sprite.position.copy(w(v.x,fl(v.x,v.z)+v.y,v.z))
  const k=scale*(.422+1.26*u)
  sprite.scale.set(k,.546*k,1)
  sprite.material.opacity=alpha*s(u/.087)*(1-s(u/.92))
 }
 for(const {tri,velocity,lag,off} of debris){
   const dt=(i-74.8-lag)/24
   tri.visible=dt>0&&dt<.44
   if(!tri.visible)continue
   let v=off.clone().addScaledVector(velocity,dt)
   v.y-=3.12*dt*dt
   tri.position.copy(w(v.x,v.y,v.z))
   tri.rotation.set(13*dt,29*dt,39*dt)
 }
}
function cleanLook(){
 dustField.removeFromParent()
 sprTex.dispose()
 for(const {sprite} of dirt)sprite.material.dispose()
 for(const {tri} of debris){tri.geometry.dispose();tri.material.dispose()}
 leg.geometry=priorGeo;leg.onBeforeRender=selectLod;leg.material=uniformOld
 detail.dispose();flesh.dispose()
}
const B=leg.skeleton.bones
const rest=leg.skeleton.boneInverses.map(k=>V().setFromMatrixPosition(k.clone().invert()))
function parented(m,n){B[m].position.copy(rest[m]).sub(rest[n]).applyQuaternion(B[n].quaternion).add(B[n].position)}
function capsule(n,target,pole) {
 const p=B[n],q=B[n+1],r=B[n+2]
 const l=rest[n+1].clone().sub(rest[n]),k=rest[n+2].clone().sub(rest[n+1])
 const u=target.clone().sub(p.position)
 const len=u.length(),L=l.length(),K=k.length(),reach=L+K
 u.normalize()
 if(n<11&&len>reach){p.position.addScaledVector(u,min(.034,len-reach))}
 const d=max(Math.abs(K-L)+.001,min(reach-.00082,p.position.distanceTo(target))),f=.5*(d+(L*L-K*K)/d)
 pole.addScaledVector(u,-u.dot(pole)).normalize()
 r.position.copy(target);q.position.copy(p.position).addScaledVector(u,f+max(0,p.position.distanceTo(target)-d)/2).addScaledVector(pole,Math.sqrt(max(.0,L*L-f*f)))
 p.quaternion.setFromUnitVectors(l.normalize(),q.position.clone().sub(p.position).normalize())
 q.quaternion.setFromUnitVectors(k.normalize(),r.position.clone().sub(q.position).normalize())
}
const palmDir=(v,h)=>{let ax=V().crossVectors(h,v).normalize(),n=V().crossVectors(v,ax);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(ax,n,v))}
const rawHand=[0,1].map((u)=>palmDir(V(.751*(1-2*u),1.204,.093).sub(rest[7+3*u]).normalize(),V(0,0,1)).invert())
let previousGun=null
const motion=(i)=>{
 const e=(a,b)=>s((i-a)/(b-a)),win=(a,b,c,d)=>e(a,b)*(1-e(c,d))
 const [X,Y,Z,hp,tw,tilt,lean,neck,low]=blendK(i,[
 // Pelvis, Z+, twist, lean. Gun butt remains in contact with the collar.
 [0,.045,.858,-.959,-.21,-.53,-.033,.137,-.04,.132],
 [7,.039,.89,-.745,-.29,-.61,-.027,.164,-.035,.046],
 [13,.033,.84,-.551,-.29,-.686,-.006,.104,-.021,.023],
 [21,.005,.813,-.425,-.36,-.757,.013,.082,-.022,.084],
 [26,0,.811,-.263,-.385,-.593,-.036,.193,-.034,.011],
 [32,0,.801,-.041,-.283,-.34,-.064,.271,-.049,-.015],
 [38,.002,.788,.011,-.253,-.289,-.083,.318,-.066,-.041],
 [45,-.037,.794,.037,-.353,-.695,.018,.293,-.121,-.055],
 [52,-.064,.82,.054,-.362,-1.131,.16,.221,-.096,.03],
 [63,-.048,.852,.031,-.341,-1.262,.127,.171,-.003,.187],
 [69,-.037,.85,.032,-.329,-1.051,.092,.157,.013,.209],
 [74,-.033,.862,.022,-.352,-.941,.022,.139,.047,.118],
 [78,-.078,.884,-.004,-.41,-1.047,.059,-.022,.014,.111],
 [83,-.14,.838,-.06,-.62,-1.247,.197,.15,-.049,.184],
 [92,-.187,.706,-.119,-.706,-1.228,.163,.316,.126,.235],
 [99,-.246,.594,-.171,-.48,-.91,.12,.196,.19,.29],
 [104,-.272,.456,-.249,-.345,-.736,.076,-.293,.201,.29],
 [108,-.319,.328,-.306,-.21,-.467,.053,-.744,.252,.29],
 [112,-.358,.187,-.355,-.18,-.255,.048,-1.30,.218,.32],
 [114,-.362,.167,-.372,-.138,-.173,.066,-1.515,.14,.36],
 [117,-.372,.189,-.388,-.174,-.226,.067,-1.398,.194,.36],
 [123,-.383,.165,-.404,-.174,-.232,.066,-1.514,.178,.36],
 [131,-.39,.165,-.413,-.174,-.246,.066,-1.514,.171,.36]
 ])
 let side=win(28,40,58,72),shock=win(74,81,90,104),land=e(98,114)
 const tx=e(70,74),back=e(94,114),inward=.1+.9*e(75,83);
 const turn=.351*mild(i)*win(75,81,83,108);
 function mild(x){return 1}
 B[0].position.set(X,Y+fl(X,Z),Z);B[0].rotation.set(.043+.87*back*lean,hp,tilt*.29,'YXZ')
 parented(1,0);B[1].rotation.set(.54*lean+.46*back*lean,.4*hp+.6*tw,tilt*.54,'YXZ')
 parented(2,1);B[2].rotation.set(lean,tw,tilt,'YXZ')
 B[2].position.z+=.064*sin(lean)*(1-back)
 parented(3,2);parented(5,2);parented(8,2)
 const gaze=-.035+.079*sin(.114*i)+.354*win(36,55,73,80)-.72*e(75,82)+.356*back
 B[3].rotation.set(lean*.63+.37*neck+back*lean*.28,tw*.37+.63*gaze,.071+tilt*.62,'YXZ')
 B[3].position.z+=.012
 B[2].position.y-=.069*land; B[3].position.y-=.11*land; B[3].position.z-=.022*land
 parented(4,3);B[4].position.y-=.03*land
 B[4].rotation.set(neck+.012*cos(i*.34)-.281*win(74,78,79,87)+.244*win(87,92,100,108)+back*lean-.093*back,gaze,.06+.47*tilt+.23*shock+.281*land,'YXZ')
 // Stagger, grounded lead foot and trailing foot follow through.
 for(let j=0;j<2;j++){
  const b=11+3*j,si=1-2*j;
  let step=j?e(6,18):e(18,30),bend=j?e(80,91):e(88,104)
  let x=(j?-.163:.157)+(j?.0:.029)*step-(j?.297:.242)*bend
  let z=(j?-1.194:-1.105)+(j?.884:.649)*step+(j?-.027:.852)*e(18,33)+(j?-.38:-.185)*bend
  let raised=.14*sin(pi*step)+.074*sin(pi*bend)
  let settle=e(j?98:96,j?118:111)
  z=blend(z,j?.206:.387,settle);x=blend(x,j?-.557:.007,settle)
  let fy=fl(x,z)+.108+raised+.061*settle-.048*land;
  parented(b,0)
  const lead=V(x,fy,z)
  if(!settle&&lead.distanceTo(B[b].position)>.849){
   const m=lead.clone().sub(B[b].position);lead.z=B[b].position.z+Math.sign(m.z)*Math.sqrt(max(.0,.849**2-m.x*m.x-m.y*m.y))
  }
  capsule(b,lead,V(si*.183*(1+shock)-.147,-.077+1.1*settle,1-1.21*settle))
  B[b+2].rotation.set(.55*raised-.078-1.12*settle,si*.166-.148,si*.071+.151*settle,'YXZ')
 }
 const [yaw,pitch,roll,reach]=blendK(i,[
 [0,.445,.42,-.127,.053],[8,.297,.225,-.044,.001],[18,.221,.119,-.024,-.047],[22,.159,.101,-.048,-.021],
 [29,.068,-.139,-.033,.096],[35,.064,-.121,-.027,.158],[39,.032,-.118,.013,.161],[43,-.131,-.097,.04,.153],
 [49,-.511,-.023,.23,.093],[55,-.881,.109,.302,.01],[64,-1.143,.214,.371,-.005],[70,-1.044,.09,.343,.026],[74,-.944,-.021,.293,.061],
 [81,-1.158,.113,.225,.047],[88,-1.408,.311,.391,.018],[93,-1.529,.403,.641,.01]
 ])
 barrel.rotation.set(pitch,yaw,roll,'YXZ')
 const v=V(.025,.038-low,.043).applyQuaternion(B[2].quaternion)
 barrel.position.copy(B[8].position).add(v).addScaledVector(V(0,0,1).applyQuaternion(barrel.quaternion),reach)
 const loose=e(87,104),rear=e(92,114)
 if(!previousGun && i===87)previousGun=[barrel.position.clone(),barrel.quaternion.clone()]
 if(i>=87){
  // deterministic rigid-body drop, with a small second collision.
  const d=e(87,100)
  const bounce=.137*win(100,104,105,111)+.038*win(111,114,114,118)
  const P=previousGun[0],Q=V(-.617,.058,.323)
  Q.y+=fl(Q.x,Q.z)
  const x=cl((i-87)/13)
  barrel.position.lerpVectors(P,Q,d);barrel.position.y=blend(P.y,Q.y,x*x)+bounce
  barrel.quaternion.copy(previousGun[1]).slerp(mq(-.049+.41*bounce,-1.095-.123*e(100,118),1.578+1.87*bounce),d)
 }
 for(let j=0;j<2;j++){
   const n=5+3*j,g=e(j?85:80,j?99:95),f=e(95,113),sigma=1-2*j
   const palm=j?V(-.047,-.052,.259):V(.009,-.062,.48-.112*win(22,30,44,52)-.086*win(56,68,81,86))
   const dv=(j?V(.061,-.34,1):V(-.91,.12,.34)).normalize().applyQuaternion(barrel.quaternion)
   const q=(j?V(-.03,1,-.13):V(.34,.13,1)).applyQuaternion(barrel.quaternion)
   const target=palm.applyQuaternion(barrel.quaternion).add(barrel.position).addScaledVector(dv,-.078)
   const wrist=B[2].position.clone().add(V(.208*sigma-.137,-.347,.312))
   wrist.lerp(j?V(-.831,.071,-.478):V(.148,.054,-.416),f)
   target.lerp(wrist,g)
   target.sub(B[n].position).clampLength(0,.556).add(B[n].position)
   capsule(n,target,(j?V(-.77,-.76,-.41):V(.51,-.91,.169)).lerp(V(.727*sigma,-.61,-.477),g))
   B[n+2].quaternion.copy(palmDir(dv,q)).multiply(rawHand[j]).slerp(mq(-.29-.484*f,-.617*sigma,-.327*sigma),g)
 }
 rival.root.updateMatrixWorld(true)
}

motion(87)
function episode(i){
 const t=i/24, cs=(a,b)=>s((i-a)/(b-a)),win=(a,b,c,d)=>cs(a,b)*(1-cs(c,d))
 motion(i);perform(i)
 const [ox,oy,ol,tx,ty,tz,roll,fov]=blendK(i,[
 [0,-.103,1.42,3.534,-.046,1.14,-.549,.02,47],
 [8,-.069,1.372,3.075,.03,1.189,-.407,-.006,49],
 [16,-.014,1.411,2.869,.001,1.21,-.198,-.021,48],
 [21,-.006,1.44,2.823,-.027,1.235,.003,-.027,49],
 [27,.044,1.391,2.609,.022,1.258,.092,-.018,51],
 [32,.064,1.363,2.483,.036,1.302,.114,-.037,52],
 [40,.096,1.324,2.456,.051,1.317,.123,-.062,53],
 [49,.235,1.262,2.311,.073,1.225,.065,-.066,55],
 [56,.328,1.295,1.942,.092,1.231,.075,-.011,54],
 [62,.394,1.321,1.522,.02,1.299,.085,.022,57],
 [68,.43,1.366,1.223,-.003,1.344,.087,.038,62],
 [74,.401,1.317,1.063,-.039,1.305,.032,.021,64],
 [78,.35,1.271,.985,-.076,1.211,.023,-.033,65],
 [83,.303,1.277,1.041,-.122,1.208,-.091,-.077,64],
 [93,.24,1.355,1.236,-.201,1.037,-.157,-.041,57],
 [103,.231,1.421,1.314,-.298,.698,-.205,.016,53],
 [114,.19,1.511,1.512,-.377,.351,-.411,.033,57],
 [131,.137,1.447,1.061,-.322,.221,-.501,.004,61]
 ])
 const shake=options.bob===0?0:(i>=34?Math.exp(-(i-34)/3.7):0)*.65+(i>=76?Math.exp(-(i-76)/4.8):0)
 const eye=w(ox+.004*shake*sin(i*2.4),oy+fl(ox,ol)+.011*shake*cos(i*1.93)+.018*sin(i*.56)*win(-9,-1,11,26),ol)
 const aim=w(tx+.011*shake*cos(i*2.013),ty+.016*shake*sin(i*1.67),tz)
 view(eye,aim,fov)
 cam.rotateZ(roll+.006*shake*cos(1.817*i));cam.updateMatrixWorld(true)
 const [x,y,z,ax,ay,az,r]=blendK(i,[
 [0,.192,-.234,-.395,-.363,.746,-.622,-.224],
 [8,.217,-.218,-.44,-.299,.705,-.645,-.157],
 [17,.272,-.177,-.419,-.154,.79,-.636,-.179],
 [23,.255,-.156,-.435,-.038,.74,-.661,-.109],
 [28,.232,-.116,-.47,-.195,.659,-.521,.018],
 [34,.192,-.12,-.509,-.739,.393,-.414,.169],
 [39,.208,-.155,-.474,-.758,.369,-.471,.104],
 [43,.194,-.143,-.471,-.824,.314,-.493,.073],
 [49,.043,-.186,-.564,-.814,.229,-.56,.02],
 [54,-.021,-.162,-.582,-.782,.308,-.575,-.043],
 [61,.116,-.057,-.568,-.574,.569,-.564,.015],
 [67,.247,.012,-.457,-.163,.862,-.392,.187],
 [71,.285,.094,-.354,.077,.797,-.53,.324],
 [73,.263,.069,-.479,-.1,.563,-.737,.256],
 [75,.184,.004,-.523,-.306,.242,-.803,.143],
 [77,.086,-.099,-.545,-.636,-.013,-.693,.101],
 [80,-.104,-.173,-.499,-.872,-.131,-.314,.056],
 [87,-.131,-.257,-.409,-.862,.057,-.296,-.094],
 [96,-.057,-.239,-.44,-.714,.286,-.443,-.121],
 [108,.131,-.22,-.433,-.36,.519,-.589,-.157],
 [122,.236,-.183,-.47,-.118,.61,-.705,-.179],
 [131,.22,-.202,-.454,-.172,.622,-.672,-.264]
 ])
 dao.render(x,y,z,V(ax,ay,az),r)
 dao.actor.updateMatrixWorld(true)
 const contact=barrel.localToWorld(V(.056,.012,1.597-.21*cs(34,44)))
 const tmp=cam.worldToLocal(contact.clone())
 const mark=dao.grip.localToWorld(V(-.019,.335,0))
 const goal=contact.clone().sub(mark)
 dao.actor.position.addScaledVector(goal,win(28,34,40,48))
 dao.actor.updateMatrixWorld(true)
 let crash=win(33,34,34.6,39)
 dao.flash.intensity=options.flash===0?0:crash*.25
 dao.flash.position.copy(dao.actor.worldToLocal(contact.clone())).add(V(.027,.04,.021))
 for(const part of filings){
  const {tri,speed,burst,length,life,drift}=part,age=i-33.3-burst
  tri.visible=age>=0&&age<life*1.52
  if(!tri.visible)continue
  const v=age/(life*1.52)
  const offset=(age+.26)*.041
  tri.position.copy(dao.actor.worldToLocal(contact.clone())).add(V(drift*.38,0,0))
  tri.position.addScaledVector(speed,offset)
  tri.position.x-=.009*age
  tri.position.y-=.0013*age*age
  tri.scale.y=length*(1.16-.79*v)
  tri.material.opacity=.96*(1.-v*v)
  tri.quaternion.setFromUnitVectors(V(0,1,0),V(speed.x-.33,speed.y-.1*age,speed.z).normalize())
 }
 placeShade()

 dao.actor.visible=true
 let zfocus=eye.distanceTo(aim)*(.929-.532*win(17,32,39,46)-.13*cs(73,87)),k=.00719
 if(i>=29&&i<44){
  const u=(i-29)/17
  const close=contact.clone().add(V(.19-.172*u,-.027+.141*u,.54+.064*u))
  const here=contact.clone().add(V(-.031+.046*u,-.015,.011))
  view(close,here,49);cam.rotateZ(-.084+.237*u)
  zfocus=close.distanceTo(contact);k=.0112
 }
 if(i>=103){
  dao.actor.visible=false;
  const v=(i-103)/28
  const close=w(1.37-.214*v,.161+.131*v,-1.37+.11*v)
  view(close,w(-.374,.625-.354*cs(103,115),-.491-.107*cs(103,118)),46)
  zfocus=close.distanceTo(B[3].getWorldPosition(V()));k=.006
 }
 cam.updateMatrixWorld(true)
 const hit=contact.clone().project(cam)
 uni.strike.value.set(.5+.5*hit.x,.5+.5*hit.y)
 uni.sweep.value=options.flash===0?0:.95*win(33.11,34.07,34.39,36.6)
 return [zfocus,k]
}

let active=true,depth=[1,.007]
function seek(seconds){if(active)depth=episode(min(131,24*max(0,seconds)))}
function render(){if(active)focus(W,...depth)}
function dispose(){
 if(!active)return
 active=false;dropStage()
 rival.root.removeFromParent()
 leg.skeleton.dispose()
 cam.position.copy(lastView.p);cam.quaternion.copy(lastView.q)
 cam.fov=lastView.angle;cam.userData.lens=lastView.lens
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 R.shadowMap.needsUpdate=true
}
return {seek,render,dispose,duration:5.5}
}
