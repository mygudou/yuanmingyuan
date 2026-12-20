// Camera-space view models for 最后一骑. Local -Z points down the sight line.
// Only the depth buffer is cleared, preserving the garden's post-processed colour.
function makeEscortFPS(T){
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
        data[k]=112+finish*1.26;data[k+1]=54+finish*.84;data[k+2]=30+finish*.57;
      }else if(kind==="iron"){
        const v=66+sin(32*a+sin(6*b))*2+sin(7*b+sin(5*a))*3+sin(5*a+sin(b))*5+13*n;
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
    cuff(c,w,h);
  });
  const mat=(color,roughness=.5,metalness=0,opts={})=>use(new T.MeshStandardMaterial({color,roughness,metalness,...opts}));
  const wood=mat(0xffffff,.441,.059,{map:timber,bumpMap:timber,bumpScale:.00049}),
    iron=mat(0xedf4f6,.44,.43,{map:burnish,bumpMap:burnish,bumpScale:.00025}),
    blued=mat(0x222932,.368,.48,{bumpMap:burnish,bumpScale:.00013}),black=mat(0x141a21,.41,.2),silver=mat(0x909397,.35,.56),
    brass=mat(0xb58a58,.428,.54,{bumpMap:burnish,bumpScale:.00015}),gold=mat(0xe3b577,.367,.52),darkGold=mat(0x785132,.49,.31),
    pearl=mat(0xd4c6a2,.655),cord=mat(0xa32d1a,.76),jade=mat(0x619884,.305),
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
  // The base hands include five centimetres of forearm. Blend the wrist
  // toward the elbow in hand-local space; a rigid wrist would poke through
  // the cuff as the player turns the left palm over to insert a charge.
  function handFinish(align){
    const s=mat(0x9b654d,.692,.01,{vertexColors:true});
    s.onBeforeCompile=shader=>{
      if(typeof ZDA==="function")ZDA(shader);
      shader.uniforms.wristBend={value:align};
      shader.vertexShader=`uniform vec4 wristBend;
        varying vec3 handPoint;
        vec3 downSleeve(vec3 v){
          return v+2.*cross(wristBend.xyz,cross(wristBend.xyz,v)+wristBend.w*v);
        }
      `+shader.vertexShader.replace("#include <morphnormal_vertex>",`
        #include <morphnormal_vertex>
        float jointWeight=smoothstep(-.014,.031,position.y);
        objectNormal=normalize(mix(objectNormal,downSleeve(objectNormal),jointWeight));
      `).replace("#include <morphtarget_vertex>",`
        #include <morphtarget_vertex>
        handPoint=transformed;
        transformed=mix(transformed,downSleeve(transformed),jointWeight);
      `);
      shader.fragmentShader="varying vec3 handPoint;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
        float fiber=fract(sin(dot(floor(handPoint*1356.),vec3(22.11,61.235,24.423)))*34636.);
        float shade=1.-smoothstep(-.012,.034,handPoint.y)*.46;
        outgoingLight*=shade*(.938+.112*fiber);
        #include <opaque_fragment>`);
    };
    s.customProgramCacheKey=()=>"rifle-wrist";
    return s
  }
  // A second stamp presses the darker layer through the gilt thread. The
  // knot is drawn in UV space, so the cuff follows the sleeve folds.
  function cuff(c,w,h){
    c.fillStyle="#102231";c.fillRect(0,0,w,135);
    for(let [y,tone,n] of [[2,'#957446',4],[8,'#d2b578',2],[12,'#635037',1],[16,'#936939',3],
      [21,'#7c8e80',1],[112,'#735838',2],[116,'#bc9758',4],[124,'#7c8e80',2],[130,'#b48a52',3],[135,'#342e27',2]]){
      c.fillStyle=tone;c.fillRect(0,y,w,n)
    }
    const edge=new Path2D("M-59 0 L-36 -9 -17 -5 -18 -18 0 -29 18 -18 17 -5 36 -9 59 0 36 10 17 5 18 18 0 29 -18 18 -17 5 -36 10 Z");
    const braid=new Path2D("M-39 0 C-7 -1 -27 -22 0 -18 C26 -22 7 -1 39 0 C9 1 30 24 0 18 C-30 24 -9 1 -39 0 M-21 0 Q-10 4 0 20 Q10 4 21 0 Q10 -4 0 -20 Q-10 -4 -21 0 M-13 0 Q-5 -6 0 0 Q5 6 13 0 Q5 -6 0 0 Q-5 6 -13 0");
    for(let i=0;i<=w;i+=128){
      c.save();c.translate(i,67);c.scale(1,1.33);
      c.fillStyle="#273f41";c.fill(edge);
      for(let [shape,sh,lw] of [[edge,"#846743",4],[edge,"#c6aa70",1.4],[braid,"#bf975f",2.2]]){
        c.strokeStyle=sh;c.lineWidth=lw;c.stroke(shape)
      }
      for(let j of [-1,1])for(let k of [-1,1]){
        c.save();c.scale(j,k);c.strokeStyle="#937953";c.lineWidth=1.6;
        c.stroke(new Path2D("M22 25 C29 8 48 27 52 17 C62 24 41 38 40 27 M28 30 Q30 24 37 29 M22 16 Q30 7 42 15"));
        c.restore()
      }
      c.restore()
    }
    const im=c.getImageData(0,0,w,h),b=im.data;
    for(let i=0;i<b.length;i+=4){
      const x=(i/4)%w,y=Math.floor(i/4/w);
      const f=(1+.08*sin(1.89*y+.8*x)+.075*sin(2.19*x-y)+.16*(random()-.5))*(.86+.11*sin(x*.064+.026*y));
      b[i]*=f;b[i+1]*=f;b[i+2]*=f
    }
    c.putImageData(im,0,0)
  }

  // Approximate sky and eaves in reflection space without an extra scene
  // capture. A separate patina map darkens the worn and recessed areas.
  function polish(m,tint,reflection){
    m.onBeforeCompile=shader=>{
      shader.vertexShader="varying vec3 gunLocal;\n"+shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\ngunLocal=position;");
      shader.fragmentShader="varying vec3 gunLocal;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
        vec3 eyeToPart=normalize(vViewPosition);
        vec3 rv=reflect(-eyeToPart,normal);
        float angle=max(dot(normal,eyeToPart),0.);
        float rim=pow(1.0-angle,3.);
        float cloud=smoothstep(.1,.9,rv.y);
        float glint=dot(rv,vec3(.67,.61,-.42));
        float band=dot(rv,vec3(-.39,.92,.02));
        float sun=dot(rv,vec3(-.830,.300,.465));
        vec3 reflectance=vec3(.066,.092,.115)*cloud+vec3(.371,.438,.51)*smoothstep(.82,1.,glint)
             +vec3(.17,.185,.192)*(1.-smoothstep(.01,.21,abs(band-.07)))
             +vec3(.380,.298,.214)*smoothstep(.87,1.,sun);
        float ao=mix(.57,1.,smoothstep(-.102,-.019,gunLocal.y));
        outgoingLight=outgoingLight*ao+reflectance*vec3(${tint})*(.39+.61*rim)*${reflection};
        #include <opaque_fragment>`)
    };
    m.customProgramCacheKey=()=>"gun-gloss-"+tint+'-'+reflection;
  }
  for(let m of [blued,iron,silver,black])polish(m,".76,.89,1.",m===black?".26":m===blued?".54":".88");
  for(let m of [brass,gold,darkGold])polish(m,"1.,.77,.44",m===darkGold?".28":m===brass?".67":".96");
  polish(wood,"1.,.84,.69",".28");
  // Surface wear, with fine pits under a blackened patina.
  const patina=texture(512,512,(c,w,h)=>{
    let im=c.createImageData(w,h),d=im.data;
    for(let i=0;i<w*h;i++){
      const u=i%w/w*tau,v=Math.floor(i/w)/h*tau;
      const n=sin(8*u+2.26*cos(v*3)+.2*sin(23*v+u))+cos(22*v+17*u+1.1*cos(9*v-u*2))*.42;
      const pat=16*n+9*sin(4*u-7*v+sin(u*6))+6*sin(92*u+cos(18*v-20*u));
      const a=197+pat+(random()+random()-1)*38;
      const k=4*i;d[k]=a;d[k+1]=a-3;d[k+2]=a-4;d[k+3]=255
    }
    c.putImageData(im,0,0);
    for(let i=0;i<450;i++){
      let x=random()*w,y=random()*h;c.strokeStyle=i%3?"#fbebc753":"#190c0764";c.lineWidth=random()*.94;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+6*random(),y+random()*28);c.stroke()
    }
  });
  for(let m of [brass,gold,darkGold]){m.map=patina;m.bumpMap=patina;m.bumpScale=.00022}
  const crest=texture(512,512,(c,w,h)=>{
    c.drawImage(patina.image,0,0);
    c.save();c.translate(w*.5,h*.5);c.lineJoin='round';c.lineCap='round';
    const hook=new Path2D("M0 -202 Q-62 -169 -47 -124 C-34 -91 1 -103 -16 -134 Q-30 -143 -27 -125 M0 -182 Q-16 -149 0 -111 Q16 -149 0 -182 M49 -179 C17 -198 -12 -139 18 -110 C36 -95 51 -124 34 -134");
    for(let pass=0;pass<2;pass++){
      c.strokeStyle=pass?"#472d1bb0":"#fff7d7cc";c.lineWidth=pass?5:8;
      for(let rr of [67,81,218,232]){c.beginPath();c.arc(0,0,rr,0,tau);c.stroke()}
      for(let n=0;n<10;n++){c.stroke(hook);c.rotate(tau/10)}
      c.translate(-2,-2)
    }
    c.restore()
  });
  const damascene=mat(0xd7aa62,.48,.38,{map:crest,bumpMap:crest,bumpScale:.00025});
  polish(damascene,"1.,.83,.45",".46");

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
  function metalwork(parent,m,z,y,r,len=.014){
    profile(parent,m,[[z,y,r-.002],[z+.0017,y,r],[z+len-.0017,y,r],[z+len,y,r-.002]],40);
  }
  function screw(p,x,y,z,s=1){
    pin(p,black,[x,y,z],[x,y,z+.002],s*.006);
    bead(p,silver,x,y,z+.002,s*.0048,s*.0048,.0017);
    box(p,black,x,y,z+.0036,.007*s,.0009,.00036,0,0,s*.61);
  }
  function weapon(pistol){
    const p=group(weaponMount,pistol?"短火铳":"长火枪"),front=pistol?.691:1.154,
      rear=pistol?.433:.295,barrel=-.037,c=rear-.076;
    const ironLine=(m,z,r,len)=>metalwork(p,m,z,barrel,r,len);
    // The front blade, the rear V notch and the camera share one sight line.
    const sight=group(p,"照门与准星");
    box(sight,blued,0,-.018,-rear,.049,.012,.03);
    box(sight,black,0,-.013,-rear,.049,.009,.009);
    for(let sign of [-1,1]){
      box(sight,blued,.015*sign,-.007,-rear,.019,.012,.008,0,0,.15*sign);
      box(sight,gold,.015*sign,-.0036,-rear+.0044,.012,.0014,.0008,0,0,.15*sign);
      box(sight,blued,.018*sign,-.014,-rear-.013,.008,.008,.03,.078);
      bead(sight,pearl,.008*sign,-.0055,-rear+.0045,.00155,.00155,.00054);
      // The lip catches a very narrow silver glint above the brass wire.
      box(sight,silver,.015*sign,-.0012,-rear+.0038,.018,.00052,.00084,0,0,.15*sign);
      for(let n=0;n<5;n++)box(sight,black,(.0114+n*.002)*sign,-.0085+n*.00026,-rear+.00426,.00063,.005,.00064,0,0,.15*sign);
    }
    box(sight,blued,0,-.011,-front,.008,.014,.017);
    bead(sight,gold,0,-.0037,-front+.007,.0038,.0037,.004);
    bead(sight,pearl,0,-.0024,-front+.0104,.0021,.0024,.0017);
    // The sight is fixed. Batch it with the corresponding gun.
    for(const m of [...sight.children])p.add(m);
    sight.removeFromParent();
    const end=front+.024;
    profile(p,iron,[[c-.049,barrel,.022],[c-.047,barrel,.028],[c-.043,barrel,.028],[c-.041,barrel-.007,.025,.016],
      [c+.045,barrel-.007,.025,.016],[c+.048,barrel,.027],[rear+.035,barrel,.025],
      [rear+.051,barrel,.022],[front-.005,barrel,pistol?.019:.015],[end,barrel,pistol?.02:.016]],32);
    if(!pistol){
      // A dropped comb and slight cast at the heel tuck the stock into the
      // right shoulder. The narrow wrist sits between the trigger fingers.
      const stock=[[-.086,-.174,.024,.062,.67,.027],[.003,-.149,.022,.055,.71,.017],[.096,-.098,.022,.041,.75,.008],[.163,-.064,.024,.034,.72],
        [.194,-.063,.031,.036,.67],[.263,-.065,.034,.039,.68],[.31,-.067,.031,.033,.74],[.40,-.065,.03,.03,.72],
        [.58,-.06,.026,.027,.67],[.743,-.055,.022,.023,.7],[.985,-.054,.021,.02,.75],[.991,-.054,.005,.008]];
      profile(p,wood,stock);
      // Heel cap becomes visible as the stock sweeps across the camera.
      profile(p,darkGold,[[-.09,-.174,.0003,.0004,.74,.027],[-.088,-.174,.025,.063,.74,.027],[-.082,-.174,.026,.064,.71,.027],[-.077,-.172,.026,.064,.71,.026]]);
      bead(p,brass,.027,-.174,.087,.025,.062,.009);
      bead(p,darkGold,.027,-.174,.091,.022,.056,.004);
      screw(p,.027,-.132,.094,.87);screw(p,.027,-.216,.094,.87);
      // Fit the cloud inlay to the rounded walnut wrist of the stock.
      function at(x,z){
        let j=1;while(j<stock.length-1&&stock[j][0]<z)j++;
        let a=stock[j-1],b=stock[j],t=(z-a[0])/(b[0]-a[0]);
        let y=mix(a[1],b[1],t),w=mix(a[2],b[2],t),h=mix(a[3],b[3],t),m=mix(a[4],b[4],t);
        return [x+mix(a[5]||0,b[5]||0,t),y+h*pow(max(0,1-pow(abs(x)/w,2/m)),m/2),-z];
      }
      for(let side of [-1,1]){
        const scroll=(points,r,m)=>wire(p,m,points.map(([x,z])=>at(side*x/1000,z/1000)),r);
        scroll([[0,62],[11,83],[15,113],[11,131],[4,141],[0,156]],.00125,darkGold);
        scroll([[0,62],[11,83],[15,113],[11,131],[4,141],[0,156]],.00085,gold);
        scroll([[0,80],[4,94],[10,101],[10,118],[6,122],[4,114],[7,110]],.00081,brass);
        scroll([[0,120],[5,130],[9,128],[7,125]],.00079,gold);
        scroll([[17,-12],[17,39],[16,75],[16,104],[16,131],[18,161],[16,180]],.0011,brass);
      }
      // Engraved iron tang, retaining bands and escutcheon at the breech.
      profile(p,iron,[[.136,-.061,.024,.022,.66,.004],[.147,-.058,.025,.025,.66,.003],
        [.174,-.058,.028,.033,.68],[.195,-.061,.031,.034,.7]],38);
      for(const z of [.149,.174]){
        const near=z<.16;
        const row=dz=>[z+dz,near?-.058:-.061,near?.0258:.03,near?.027:.035,.68,near?.002:0];
        profile(p,brass,[row(0),row(.004)],42);
      }
      // Individually rolled leather edges above the right shoulder.
      function bound(z,r){
        const a=stock[z<.003?0:1],b=stock[z<.003?1:2],t=(z-a[0])/(b[0]-a[0]);
        return [z,mix(a[1],b[1],t),mix(a[2],b[2],t)+r,mix(a[3],b[3],t)+r,mix(a[4],b[4],t),mix(a[5],b[5],t)];
      }
      for(let z=-.078;z<.054;z+=.022){
        profile(p,leather,[bound(z,.001),bound(z+.002,.0027),bound(z+.019,.0028),bound(z+.022,.001)],36);
      }
      for(const z of [-.079,.053])profile(p,brass,[bound(z,.003),bound(z+.004,.003)],36);
      for(let n=0;n<10;n++){
        const z=-.065+n*.012;
        for(let sign of [-1,1]){
          const a=at(sign*.013,z),b=at(sign*.013,z+.005);a[1]+=.0036;b[1]+=.0036;
          pin(p,darkGold,a,b,.00051,.00049,6);
        }
      }
      bead(p,brass,...at(0,.102),.005,.00185,.0085);
      bead(p,jade,...at(0,.102),.0036,.0024,.0061);
      for(let sign of [-1,1]){
        let x=.022*sign;
        wire(p,brass,[[.025*sign,-.043,-.39],[.022*sign,-.045,-.57],[.019*sign,-.04,-.78],[.017*sign,-.04,-.963]],.0013);
      }
      pin(p,silver,[0,-.086,-.333],[0,-.074,-1.033],.005,.0038);
      for(let z of [.351,.728,.934]){
        let w=z<.5?.031:.022,h=z<.5?.041:.033,y=z<.5?-.055:-.050;
        profile(p,brass,[[z,y,w,h,.8],[z+.004,y,w+.0012,h+.0009,.8],[z+.024,y,w+.0012,h+.0009,.8],[z+.026,y,w,h,.8]]);
        profile(p,darkGold,[[z+.008,y,w+.0015,h+.0013,.8],[z+.011,y,w+.0015,h+.0013,.8]]);
      }
      ironLine(brass,1.105,.0175,.011);ironLine(gold,1.121,.0175,.004);
    }else{
      profile(p,wood,[[c-.117,-.173,.007,.018],[c-.098,-.159,.034,.048],[c-.058,-.124,.029,.056],
        [c-.023,-.094,.026,.059],[c+.018,-.07,.028,.043],[rear,-.063,.03,.036],[.608,-.054,.023,.025],[.612,-.056,.007,.006]]);
      bead(p,brass,0,-.192,-c+.092,.037,.019,.04);
      for(let s of [-1,1]){
        wire(p,brass,[[s*.023,-.133,-c+.092],[s*.019,-.078,-c+.062],[s*.019,-.052,-c+.036],[s*.019,-.047,-c]],.0021);
        wire(p,gold,[[s*.021,-.049,-c],[s*.023,-.046,-rear],[s*.018,-.045,-.594]],.0016);
        bead(p,jade,s*.018,-.052,-c+.035,.007,.009,.008);
      }
      profile(p,brass,[[.575,-.045,.025,.033],[.58,-.045,.028,.035],[.611,-.045,.027,.034],[.619,-.045,.024,.028]]);
      ironLine(brass,.647,.022,.015);ironLine(gold,.666,.022,.006);
    }
    ironLine(brass,rear+.049,.025,.017);ironLine(gold,rear+.071,.023,.004);
    ironLine(brass,end-.014,pistol?.022:.018,.014);
    // Lock, hinged breech, engraved brass surround and screws.
    pin(p,brass,[0,barrel,-c+.0505],[0,barrel,-c+.047],.024,.028,32);
    pin(p,darkGold,[0,barrel,-c+.052],[0,barrel,-c+.0505],.015);
    bead(p,blued,0,barrel,-c+.052,.013,.013,.003);
    screw(p,0,barrel,-c+.055,1.12);
    for(let s of [-1,1]){
      const x=s*.031;
      bead(p,brass,x,-.057,-c-.021,.006,.027,.085);
      bead(p,darkGold,x*1.14,-.057,-c-.021,.003,.019,.061);
      bead(p,brass,x*1.15,-.056,-c-.021,.003,.016,.057);
      for(let j=0;j<3;j++)bead(p,blued,x*1.25,-.057,-c+.019-j*.039,.002,.004,.004);
      if(s<0)for(let z of [c-.05,c+.049,c+.054,c+.061])ironLine(gold,z,.029,.003);
    }
    // Cast escutcheons and engraved flanks deliberately give the short
    // and long gun different silhouettes, including when reloading.
    function relief(x,y,z,w,h,rx,ry,rz=0){
      const g=new T.CircleGeometry(1,40).scale(w,h,1);
      g.rotateZ(rz);g.rotateY(ry);g.rotateX(rx);
      mesh(p,g,damascene,x,y,z)
    }
    function fret(x,y,z,r,t=0){
      const g=new T.TorusGeometry(r,.00059,6,34);
      g.rotateY(t);mesh(p,g,gold,x,y,z)
    }
    for(let side of [-1,1]){
      const x=side*.0398;
      const shaft=-c-.022;
      relief(x,-.056,shaft,.024,.0162,0,side*PI/2);
      for(let sign of [-1,1]){
        const loop=sign*.046;
        pin(p,iron,[x*.92,-.056,shaft+loop],[x,-.056,shaft+loop],.0054,.0048,12);
        box(p,silver,x,-.056,shaft+loop,.0007,.0012,.006,sign*.45);
        wire(p,gold,[[x*.966,-.056,shaft+loop*1.32],[x*.996,-.046,shaft+loop*.92],[x,-.043,shaft+loop*.67],[x,-.049,shaft+loop*.65]],.00073);
        wire(p,blued,[[x*.966,-.056,shaft+loop*1.32],[x*.996,-.067,shaft+loop*.92],[x,-.068,shaft+loop*.63],[x,-.061,shaft+loop*.65]],.00067);
      }
      // A fine gold thread traces the flats of the barrel. Most of the
      // tube stays dark to avoid obscuring the target through the sights.
      wire(p,darkGold,[[side*.015,-.019,-rear-.07],[side*.012,-.021,-mix(rear,front,.42)],[side*.009,-.024,-front+.024]],.00074);
    }
    relief(0,barrel,-c+.0511,.0236,.0236,0,0);
    fret(0,barrel,-c+.0513,.0222);fret(0,barrel,-c+.0529,.013);
    if(pistol){
      // Dark checkered grip, horn cap and a small, inset turquoise cabochon.
      profile(p,leather,[[c-.114,-.169,.023,.023,.72],[c-.106,-.166,.031,.038,.7],
        [c-.09,-.152,.035,.046,.78],[c-.066,-.129,.031,.049,.75],[c-.045,-.111,.029,.054,.75]]);
      bead(p,blued,0,-.191,-c+.096,.0377,.0177,.042);
      bead(p,brass,0,-.194,-c+.096,.038,.013,.043);
      for(let sign of [-1,1]){
        wire(p,brass,[[sign*.023,-.186,-c+.119],[sign*.018,-.16,-c+.113],[sign*.018,-.135,-c+.111],[sign*.019,-.111,-c+.1],[sign*.012,-.092,-c+.08],[sign*.021,-.071,-c+.052]],.00122);
        wire(p,gold,[[sign*.024,-.178,-c+.112],[sign*.019,-.17,-c+.112],[sign*.009,-.158,-c+.117],[sign*.008,-.142,-c+.116],[sign*.012,-.106,-c+.098]],.00078)
      }
      bead(p,blued,0,-.14,-c+.115,.014,.024,.0048);
      bead(p,brass,0,-.14,-c+.117,.0132,.0224,.005);
      bead(p,darkGold,0,-.14,-c+.118,.011,.018,.0047);
      bead(p,jade,0,-.14,-c+.12,.0087,.015,.004);
      screw(p,0,-.184,-c+.137,.89);
    }else{
      // Fold the rim of the tang plate around the wrist and burnish the
      // outer edges where the stock meets the leather.
      for(let s of [-1,1]){
        wire(p,brass,[[s*.019,-.029,-.165],[s*.016,-.032,-.148],[s*.011,-.041,-.131],[s*.014,-.052,-.105]],.00072);
        wire(p,gold,[[s*.012,-.047,-.124],[s*.01,-.048,-.117],[s*.004,-.048,-.118],[s*.005,-.048,-.112]],.00054)
      }
      relief(.002,-.031,-.151,.006,.008,-1.12,0);

      for(let z of [.351,.728,.934])for(let side of [-1,1]){
        let x=(z<.5?.032:.023)*side, y=z<.5?-.055:-.050;
        bead(p,blued,x,y,-z-.017,.0019,.0048,.0048);
        box(p,brass,x*1.058,y,-z-.017,.0008,.006,.0009,.74)
      }
    }
    // Rounded spur and steel jaws. The cock is driven by the shot
    // clock and moves on its own pivot, not by recoil of the stock.
    const lever=group(p,"机簧",.038,-.052,-c);
    const bow=[[0,0,0],[.002,.012,.002],[.008,.029,-.004],[.007,.041,-.01],[.003,.049,-.018]];
    wire(lever,iron,bow,.0084);
    wire(lever,brass,bow.map(([x,y,z])=>[x-.003,y,z+.0078]),.00114);
    pin(lever,blued,[0,.05,-.008],[-.006,.05,-.031],.012,.011);
    for(let t of [.16,.46,.78]){
      const v=d=>[-.006*d,.05,-.008-.023*d];
      pin(lever,t===.46?gold:brass,v(t-.074),v(t+.074),.012,.012,16)
    }
    pin(lever,brass,[-.005,.05,-.03],[-.008,.049,-.036],.01,.008,20);
    pin(lever,blued,[.006,.035,-.004],[.006,.06,.013],.0068,.0052);
    bead(lever,blued,.005,.06,.013,.011,.005,.014);
    box(lever,iron,.005,.061,.013,.0175,.0066,.022,.497);
    for(let i=-3;i<=3;i++)pin(lever,i%3?silver:darkGold,[-.004,.065-.0017*i,.013+.0031*i],[.014,.065-.0017*i,.013+.0031*i],.00083,.00083,7);
    screw(lever,.004,.019,.008,.72);
    screw(lever,0,.05,.004,.78);
    bake(lever);
    const cap=group(p,"铳盖",.025,-.018,-c);
    box(p,black,0,-.021,-c,.035,.014,.094);
    for(let s of [-1,1]){
      box(p,blued,.019*s,-.02,-c,.009,.012,.097);
      box(p,brass,.022*s,-.014,-c,.0018,.002,.096);
    }
    const latch=group(cap,"盖板");
    profile(latch,iron,[[-.048,-.008,.018,.015,.63,-.025],[-.046,-.008,.023,.016,.62,-.025],[.043,-.008,.023,.016,.62,-.025],[.046,-.008,.018,.015,.63,-.025]]);
    for(let z of [-.047,.045])box(latch,brass,-.025,.002,z,.038,.006,.004);
    box(latch,blued,-.025,-.006,0,.04,.024,.092);
    for(let x of [-.039,-.011])box(latch,gold,x,.0073,0,.0012,.001,.087);
    box(latch,brass,-.025,.008,0,.011,.0012,.08);
    bead(latch,darkGold,-.025,.009,0,.007,.0017,.012);
    bead(latch,jade,-.025,.01,0,.005,.002,.009);
    for(let z of [-.028,.028])bead(latch,gold,-.025,.0088,z,.003,.001,.005);
    bake(latch);
    const trigger=group(p,"扳机",0,-.085,-c-.021);
    wire(trigger,blued,[[0,0,0],[0,-.027,.012],[0,-.037,.01]],.004);
    wire(p,brass,[[0,-.094,-c+.032],[0,-.133,-c-.012],[0,-.132,-c-.058],[0,-.09,-c-.092]],.005);
    bake(p);
    return {root:p,lever,cap,trigger,front,end,rear,c,pistol};
  }
  const rifle=weapon(false),pistol=weapon(true);
  // Borrow the garden's articulated fingers, hand shader and nail details.
  function arm(side){
    const root=group(actor,side<0?"左手 · 护木":"右手 · 扳机");
    const align=new T.Quaternion(),tangent=new T.Quaternion();
    const hand=new T.Mesh(BDA(side<0?1:0),handFinish(align));root.add(hand);
    const sleeve=group(actor,"绣边缎袖");
    profile(sleeve,cloth,[[0,0,.088,.096],[.021,0,.09,.095],[.071,0,.092,.091],[.112,0,.075,.083],
      [.131,0,.083,.092],[.169,0,.079,.084],[.203,0,.076,.084],[.233,0,.077,.075],
      [.264,0,.067,.07],[.278,0,.064,.068],[.301,0,.063,.066],[.326,0,.062,.065],[.334,0,.06,.063],
      [.337,0,.053,.056],[.334,0,.045,.047]],56,.023);
    profile(sleeve,pearl,[[.324,0,.041,.043],[.336,0,.042,.045],[.343,0,.04,.042],[.344,0,.023,.023]],32,.018);
    profile(sleeve,darkGold,[[.323,0,.063,.066],[.327,0,.061,.065]],56,.018);
    sleeve.scale.x=.745;sleeve.scale.y=.767;

    const elbow=V(),axis=V(),wrist=V(),anchor=V();
    const out=V(),turn=new T.Quaternion(),contact=V(),ring=V();
    const fetching=new T.Euler(0,0,0,"ZYX");
    function update(gun,load,bob,release){
      const {pistol,c}=gun;
      let grip=.83;
      if(side>0){
        wrist.set(pistol?.054:.056,pistol?-.141:-.111,-c+(pistol?.09:.084));
        root.rotation.set(-PI*.5-.21,PI+(pistol?.245:.195),pistol?-.411:-.29,"ZYX");
        grip=pistol?.57:.651;
      }else{
        // With the thumb up the fore-stock, the fingers wrap under it.
        // Keep the other hand low on the reins when firing the short gun.
        wrist.set(pistol?-.354:-.035,pistol?-.53:-.084,pistol?-.24:-.462);
        root.rotation.set(-1.145,PI+.027,1.342,"ZYX");
        grip=pistol?.84:.692;
        if(release>0){
          const reach=range(load,.045,.17),raise=range(load,.203,.393),approach=range(load,.381,.503);
          const seat=range(load,.5,.595),leave=range(load,.557,.682),shut=range(load,.684,.777);
          const extract=range(load,.792,.861),returning=range(load,.85,.982);
          // A cartridge held between thumb and fingers is a moving target
          // for the wrist. At seating the targeting rule reverses, freeing
          // the fingers while the cartridge stays inside the breech.
          const pressure=windowed(load,.51,.558,.57,.608);
          const pack=windowed(load,.28,.33,.57,.66);
          const offer=windowed(load,.218,.311,.41,.503);
          const pitch=-.068*(1-raise)+.36*offer-.248*leave-.23*shut;
          const yaw=PI-.846*offer-.61*(1-raise);
          const roll=1.135+.148*(1-raise)-.095*offer-.096*seat+.036*pressure-.152*leave+.24*shut;
          turn.setFromEuler(fetching.set(pitch,yaw,roll,"ZYX"));
          contact.set(-.151,-.424,-c+.047);
          contact.lerp(out.set(-.156,.041,-c-.019),raise);
          contact.x-=.107*windowed(load,.216,.281,.293,.365);
          contact.lerp(out.set(0,.043,-c),approach);
          contact.y-=.056*seat;
          paper.position.copy(contact);paper.quaternion.copy(turn);
          if(seat>0)paper.quaternion.slerp(fitted,seat);
          paper.visible=load>.18&&load<.78;
          ring.set(-.036,-.063,.028).applyQuaternion(turn);
          anchor.subVectors(contact,ring);
          anchor.y+=.063*leave;
          anchor.x+=.026*leave-.04*shut;
          anchor.y-=.043*shut;
          anchor.z-=.032*leave-.008*shut;
          anchor.lerp(out.set(-.102,-.052,-c-.076),extract);
          const active=reach*(1-returning);
          wrist.lerp(anchor,active);root.quaternion.slerp(turn,active);
          grip=mix(grip,.43+.516*pack-.114*leave,active);
        }else paper.visible=false
      }
      root.position.copy(wrist).applyQuaternion(weaponMount.quaternion).add(weaponMount.position);
      root.quaternion.premultiply(weaponMount.quaternion);
      hand.morphTargetInfluences[4]=grip;
      elbow.set(side*(side>0?.352:.393),-.392+bob,side>0?.065:-.138);
      if(side<0&&pistol)elbow.z=.035;
      if(side<0){elbow.x-=.144*release;elbow.y+=.225*windowed(load,.209,.397,.772,.943);elbow.z+=.091*release;}
      axis.subVectors(root.position,elbow);
      const reach=max(.343,axis.length()+.045);
      sleeve.quaternion.setFromUnitVectors(downBarrel,axis.normalize());
      sleeve.scale.z=reach/(.36+.003*release);
      tangent.copy(root.quaternion).invert();
      align.setFromUnitVectors(Y,ring.copy(axis).negate().applyQuaternion(tangent));
      sleeve.position.copy(root.position).addScaledVector(axis,-reach);
    }
    return {root,update};
  }
  const downBarrel=V(0,0,-1);
  const left=arm(-1),right=arm(1);
  const fitted=new T.Quaternion().setFromAxisAngle(Y,PI);
  const paper=group(weaponMount,"纸包药子");
  pin(paper,pearl,[0,0,-.043],[0,0,.045],.0108,.0103);
  pin(paper,brass,[0,0,.034],[0,0,.046],.011,.0102);
  bead(paper,blued,0,0,.046,.0101,.0101,.0058);
  pin(paper,cord,[0,0,-.042],[0,0,-.035],.0112);
  for(let k of [-.031,.03])pin(paper,darkGold,[0,0,k],[0,0,k+.0014],.0111);
  wire(paper,darkGold,[[-.01,0,-.042],[-.0103,-.002,-.023],[-.0102,-.004,.033]],.00043);
  bake(paper);paper.visible=false;
  scene.add(new T.HemisphereLight(0xf2f4f6,0x644738,.94));
  function lamp(col,value,x,y,z){
    const light=new T.DirectionalLight(col,value);light.position.set(x,y,z);scene.add(light);
  }
  lamp(0xffe2b8,2.31,-3.1,4,1.5);lamp(0xbeddf8,1.97,2.5,1.8,-4.9);
  const flash=new T.PointLight(0xffac54,0,1.6,1.45);weaponMount.add(flash);
  // Powder flash has a short white core, torn orange skirt, then a handful
  // of flecks. Draw all incandescent traces using one small reusable buffer.
  const blaze=texture(256,256,c=>{
    c.translate(128,128);
    c.globalCompositeOperation="lighter";
    function bloom(r,stops){
      const grad=c.createRadialGradient(0,0,.1,0,0,r);
      for(let [k,v] of stops)grad.addColorStop(k,v);
      c.fillStyle=grad;c.fillRect(-r,-r,2*r,2*r)
    }
    bloom(127,[[0,"#ffe7bcfa"],[.22,"#f7a840ac"],[.51,"#ee631c41"],[1,"#fc560a00"]]);
    for(let i=0;i<83;i++){
      c.rotate(random()*tau);
      const z=random(),r=28+z*z*91;
      const g=c.createLinearGradient(0,4,0,r);
      g.addColorStop(0,"#ffe6bf94");g.addColorStop(.48,"#fbb13540");g.addColorStop(1,"#fd721000");
      c.fillStyle=g;c.beginPath();c.moveTo(-7-random()*9,0);
      c.lineTo(-3,r*.48);c.lineTo(3-random()*6,r);c.lineTo(random()*8,r*.32);c.lineTo(16,0);c.fill()
    }
    bloom(38,[[0,"#fffffaff"],[.5,"#fff1bdc0"],[1,"#ef974200"]]);
  });
  // Folded smoke along the muzzle axis. Turbulence is baked only once;
  // the near and far lobes drift at different rates after the shot.
  const fog=texture(192,192,(c,w,h)=>{
    const noise=new Float32Array(64*64);
    for(let i=0;i<noise.length;i++)noise[i]=random();
    function f(x,y){
      let i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
      const sample=(m,n)=>noise[(m&63)+((n&63)<<6)];
      return mix(mix(sample(i,j),sample(i+1,j),a),mix(sample(i,j+1),sample(i+1,j+1),a),b)
    }
    let img=c.createImageData(w,h),d=img.data;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      let u=i/w-.5,v=j/h-.5,r=Math.sqrt(u*u+v*v),k=4*(j*w+i);
      let x=u+f(u*4,v*4)*.137+.08*sin(9*v),y=v+f(u*5,v*5)*.147-.048*sin(11*u);
      const a=f(x*3.4,y*3.4)*.42+f(x*8,y*8)*.27+f(x*14,y*14)*.15+f(x*23,y*23)*.093+f(x*51,y*51)*.067;
      const opacity=range(a-r*.64,.01,.54)*(1-range(r,.206,.49));
      const light=182+67*(a+.5*v);
      d[k]=light+5;d[k+1]=light+2;d[k+2]=light;d[k+3]=opacity*255
    }
    c.putImageData(img,0,0)
  });
  function sprite(parent,map,additive){
    let m=use(new T.SpriteMaterial({map,transparent:true,depthWrite:false,
      blending:additive?T.AdditiveBlending:T.NormalBlending,toneMapped:false}));
    let obj=new T.Sprite(m);parent.add(obj);return obj;
  }
  const fireball=sprite(weaponMount,blaze,true),primer=sprite(weaponMount,blaze,true);
  const smoke=Array.from({length:7},()=>sprite(scene,fog,false));
  const emberGeo=use(new T.BufferGeometry()),sparkCount=16;
  const emberPos=new T.Float32BufferAttribute(new Float32Array(sparkCount*9),3);
  const emberTint=new T.Float32BufferAttribute(new Float32Array(sparkCount*9),3);
  emberGeo.setAttribute("position",emberPos);emberGeo.setAttribute("color",emberTint);
  const emberMat=use(new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexColors:true,toneMapped:false,side:T.DoubleSide}));
  emberMat.forceSinglePass=true;
  const ember=mesh(scene,emberGeo,emberMat);ember.frustumCulled=false;
  const plume=V(),vent=V();
  let lastFire=0,plumeTime=10,previous,draw=1,spin=0;
  function particles(gun,age,newShot,aim){
    const k=1-range(age,.012,.074),size=gun.pistol?.733:1;
    if(newShot)spin=(spin+2.39996323)%tau;
    fireball.visible=k>.005;fireball.material.opacity=k;
    fireball.position.set(0,-.037,-gun.end-.057);fireball.material.rotation=spin+age*9;
    fireball.scale.setScalar(.634*size*(.87+.25*range(age,0,.04)));
    primer.visible=k>.02;primer.position.set(.036,-.018,-gun.c-.046);
    primer.scale.setScalar(.067*(.7+k*.33));primer.material.opacity=k*.71;
    flash.position.set(.012,.035,-gun.end+.189);flash.intensity=.892*k*size;
    if(newShot){
      plume.copy(fireball.position).applyQuaternion(weaponMount.quaternion).add(weaponMount.position);
      vent.copy(primer.position).applyQuaternion(weaponMount.quaternion).add(weaponMount.position)
    }
    const gust=sin(spin),drift=.128*gust-.124;
    ember.visible=age<.225;
    if(ember.visible){
      for(let i=0;i<sparkCount;i++){
        const n=i*3,theta=spin+i*2.39996,dx=cos(theta),dy=sin(theta);
        const t=age+.004,phase=sin(theta*9.17+spin),rate=1.48+.73*phase;
        const r=size*(.024+rate*t),l=size*(.023+.02*phase)*range(.205-t,0,.166);
        const w=.00112*size*(1+phase*.6),f=1-range(t,.021,.16+.059*phase);
        const x=plume.x+r*dx,y=plume.y+r*dy-2.7*t*t,z=plume.z-2.25*t;
        emberPos.setXYZ(n,x-w*dy,y+w*dx,z);
        emberPos.setXYZ(n+1,x+w*dy,y-w*dx,z);
        emberPos.setXYZ(n+2,x-l*dx,y-l*dy+.6*l*t,z+.018);
        emberTint.setXYZ(n,f,.47*f,.092*f);emberTint.setXYZ(n+1,f,.63*f,.142*f);emberTint.setXYZ(n+2,0,0,0)
      }
      emberPos.needsUpdate=emberTint.needsUpdate=true
    }
    for(let i=0;i<smoke.length;i++){
      const puff=smoke[i],primer=i===6,t=age-(primer?.003:.013*i);
      const life=primer?.46:.752-.021*i;
      puff.visible=t>=0&&t<life;
      if(!puff.visible)continue;
      const jet=1-Math.exp(-t*(primer?6:13)),a=i*2.24+gust*.34;
      puff.position.copy(primer?vent:plume);
      puff.position.x+=primer?jet*.086+t*.009:jet*size*(.178*cos(a)+.079*sin(a*2.67))+drift*t;
      puff.position.y+=primer?.17*t+.035*jet:jet*size*(.095+.073*sin(a))+t*(.35+.16*cos(a*1.41));
      puff.position.z-=primer?.046*jet:jet*size*(.35+(5-i)*.085);
      const radius=(primer?.176*size:size)*(.118+sqrt(t)*(.551+.091*cos(a))+.204*jet);
      puff.scale.set(radius*(1.19+.224*sin(a)),radius,1);puff.material.rotation=a+t*(1.43*cos(a)-.18);
      // Fade the dense central lobe quickly so the first hit stays readable.
      const thickness=primer?.285:(.395-.162*aim)*(.78+.22*cos(a*3.65));
      puff.material.opacity=thickness*windowed(t,.001,.034,.08,life)*(1-.57*range(t,.065,.261));
      const glow=primer?0:k*.45;
      puff.material.color.setRGB(.94+glow,.984-glow*.46,1-glow)
    }
  }
  function render(renderer,{dt=.016,time=0,move=0,ride=false,duck=0,weapon="rifle",aim=0,pitch=0,fire=0,reload=0,dodge=0,bash=0,parry=0,elapsedShot,confirm=0}={}){
    const gun=weapon==="pistol"?pistol:rifle;
    if(previous&&previous!==gun)draw=0;
    previous=gun;draw=min(1,draw+dt*4.45);
    pistol.root.visible=gun===pistol;rifle.root.visible=gun===rifle;
    const W=renderer.getSize(screen);eye.aspect=W.x/max(1,W.y);
    const slim=1-range(eye.aspect,.55,1.46);
    const load=windowed(reload,0,.19,.8,1),ready=1-load;
    const S=smooth(aim)*ready,free=1-S,walk=sin(time*(ride?9.1:7.8)),k=move*(ride?1.23:1);
    eye.fov=54+slim*16+3*S;eye.updateProjectionMatrix();
    const sway=(.0044*sin(time*1.98)+.016*k*walk)*(1-S);
    const bob=(.003*sin(time*1.79)+.012*k*cos(time*(ride?9.1:15.6)))*(1-S);
    const rise=1-smooth(draw);
    // A coarse render step may skip the entire muzzle flash. Show its
    // peak once, then resume with game time. Switching discards old smoke.
    const newShot=elapsedShot!=null?elapsedShot<plumeTime-.001:fire>lastFire+.03;
    plumeTime=elapsedShot??(newShot?0:plumeTime+dt);lastFire=fire;
    const age=newShot&&plumeTime<.147?min(.024,plumeTime):plumeTime;
    const snap=windowed(age,0,.014,.021,.051);
    const rebound=windowed(age,.084,.159,.172,.305);
    const recock=windowed(age,gun.pistol?.052:.169,gun.pistol?.202:.321,gun.pistol?.226:.356,gun.pistol?.278:.433);
    const capping=windowed(reload,.705,.795,.811,.852);
    // First the primer fires on-axis, then the shoulder takes the impulse.
    // A longer recovery stroke lowers the sights to clear the impact area.
    const kick=windowed(age,.007,.047,.054,gun.pistol?.199:.181);
    const stroke=windowed(age,.065,gun.pistol?.175:.222,gun.pistol?.186:.318,gun.pistol?.364:.64);
    const reset=windowed(age,.55,.657,.678,.774)*(gun.pistol?0:1);
    const lift=4*S*free*(1-load);
    const carry=windowed(reload,.136,.275,.38,.537);
    const reseat=windowed(reload,.409,.61,.66,.787);
    const swingIn=windowed(reload,.714,.839,.854,.991);
    const landing=.008*reseat+.013*swingIn;
    const sightLine=Math.atan(.1*Math.tan(eye.fov*PI/360));
    const drift=free*(gun.pistol?.178:.151)*(1-.37*slim);
    const slide=free*(gun.pistol?-.136:-.132)+.064*load-.007*windowed(reload,.376,.45,.543,.738);
    const offset=.066*slim+.064+(gun.pistol?.03:.108)*S;
    weaponMount.position.set(drift+sway+.021*load+.014*carry+.009*reseat-.019*swingIn-.009*lift+.012*kick+.057*S*stroke-.009*rebound+.007*capping,
      slide+bob+S*offset*Math.tan(sightLine)-.285*rise-.107*dodge+.008*kick-.047*S*stroke-landing-.004*recock-.008*capping-.022*free*min(.8,abs(pitch)),
      -offset+(gun.pistol?.052:.046)*kick+.004*snap-.009*rebound-.163*load+.039*reseat-.092*free-.025*S*stroke);
    weaponMount.rotation.set(
      mix(.086,sightLine,S)+.007*free*walk*k+(gun.pistol?.157:.093)*kick-.011*rebound+.062*load+.043*carry+.022*reseat-.027*swingIn-.27*rise-(gun.pistol?.044:.105)*stroke+.004*reset,
      free*(gun.pistol?.187:.132)*(1-.41*slim)+.009*free*k*walk+.405*load+.076*windowed(reload,.2,.33,.42,.517)+.014*kick-.044*stroke-.012*rebound,
      (gun.pistol?.091:.036)*free+.027*k*free*walk-.175*load-.091*windowed(reload,.18,.294,.424,.633)+.22*dodge+.16*rise+.064*lift-.052*kick-.157*stroke+.032*recock-.023*capping+.008*reset,"YXZ");
    const wind=windowed(bash,.002,.145,.153,.331),swing=windowed(bash,.139,.367,.395,.998);
    const block=parry*(1-max(wind,swing));
    const settle=windowed(bash,.356,.503,.52,.853);
    weaponMount.position.x+=.215*block+.074*wind+((gun.pistol?.295:-.102)-drift)*swing-.078*settle;
    weaponMount.position.y+=((gun.pistol?.237:.131)-slide)*swing-(.045+slide)*block-.053*wind-.07*settle;
    weaponMount.position.z-=.282*block+.414*swing-.064*wind-.039*settle;
    weaponMount.rotation.y+=1.24*block-.51*wind+1.706*swing+.321*settle;
    weaponMount.rotation.x+=.124*block-.342*swing-.157*wind;
    if(ride){
      const fold=(duck*.94+.22*move)*free*(1-load);
      weaponMount.position.x+=.053*fold;weaponMount.position.y-=.093*fold;
      weaponMount.rotation.x-=.18*fold;weaponMount.rotation.z-=.38*fold
    }
    weaponMount.rotation.z+=.376*block+.245*wind-.204*swing;
    gun.lever.rotation.x=.739-.952*(1-range(age,gun.pistol?.071:.139,gun.pistol?.229:.378))
      +.09*recock+.108*windowed(age,.008,.02,.024,.056)-.561*windowed(reload,.55,.71,.78,.9);
    gun.cap.rotation.z=-1.41*windowed(reload,.118,.284,.622,.797);
    gun.trigger.rotation.x=.39*(1-range(age,.071,.19));

    left.update(gun,reload,bob,load);right.update(gun,reload,bob,load);
    particles(gun,age,newShot,S);
    const clear=renderer.autoClear;
    try{
      renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,eye);
    }finally{renderer.autoClear=clear}
  }
  function dispose(){for(let resource of objects)resource.dispose();objects.clear();scene.clear()}
  return {render,dispose};
}
