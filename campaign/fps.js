// Both cameras use the same strip of linen. The last few centimetres
// leave the sleeve tangentially and stay attached to the moving spool.
function riderLinen(T,parent,own){
 const edge=68,tail=14,N=edge+tail,points=[],color=[],faces=[];
 const axis=new T.Vector3(),up=axis.clone(),across=axis.clone(),radial=axis.clone();
 const centre=axis.clone(),start=axis.clone(),end=axis.clone(),cur=axis.clone();
 for(let i=0;i<=N;i++)for(let j=0;j<5;j++){
   points.push(0,0,0);
   const rim=j===0||j===4;
   color.push(...(rim?[.394,.229,.116]:j===2?[.84,.766,.603]:[.734,.62,.397]));
   if(i&&j){const a=i*5+j;faces.push(a-6,a-5,a,a,a-1,a-6)}
 }
 const geo=own(new T.BufferGeometry()),coord=new T.Float32BufferAttribute(points,3);
 coord.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',coord);
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setIndex(faces);
 const linen=new T.Mesh(geo,own(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93})));
 linen.visible=false;linen.name='顺子 · 缠在袖口的布条';linen.frustumCulled=false;parent.add(linen);
 const {sin,cos,PI}=Math;
 const smooth=f=>(f=Math.max(0,Math.min(1,f)),f*f*(3-2*f));
 function wrap(wrist,elbow,work,radius){
   linen.visible=work>.045;
   axis.subVectors(wrist,elbow).normalize();
   across.set(0,1,0).cross(axis).normalize();
   up.crossVectors(axis,across);
   const turn=smooth((work-.076)/.745),tuck=smooth((work-.83)/.158);
   const width=.031*smooth(work*10);
   // Roll the wrist under a short pull. The spool stays on the near
   // side of the sleeve instead of taking the hand through the elbow.
   const a=-2.58-.835*cos(turn*PI*4.03);
   centre.copy(wrist).addScaledVector(axis,-.072-.052*turn);
   end.copy(centre).addScaledVector(across,sin(a)*radius).addScaledVector(up,cos(a)*radius);
   const reach=.138+.01*(1-turn)+.039*sin(tuck*PI)-.075*tuck;
   end.addScaledVector(across,reach*cos(a)).addScaledVector(up,-reach*sin(a));
   for(let i=0;i<=N;i++){
     if(i<=edge){
       const u=turn*i/edge,angle=a+(u-turn)*PI*4.03;
       radial.copy(up).multiplyScalar(cos(angle)).addScaledVector(across,sin(angle));
       cur.copy(wrist).addScaledVector(axis,-.072-.052*u).addScaledVector(radial,radius+.009*u+.0018*sin(38*u));
       if(i===edge)start.copy(cur)
     }else{
       const u=(i-edge)/tail;
       cur.lerpVectors(start,end,u);
       cur.y-=.023*sin(PI*u)*(1-tuck)
     }
     for(let j=0;j<5;j++){
       const d=width*(j===0?-1:j===1?-.89:j===2?0:j===3?.89:1);
       const r=j===2?.002:.0005;
       coord.setXYZ(5*i+j,cur.x+axis.x*d+radial.x*r,cur.y+axis.y*d+radial.y*r,cur.z+axis.z*d+radial.z*r)
     }
   }
   coord.needsUpdate=true;geo.computeVertexNormals();return end
 }
 return {wrap,hide(){linen.visible=false}}
}

// A short, worn end of the patient's bandage. Keep the weave
// attached to the lower sling eye when the stock swings up. The
// camera and the field gun point along opposite local Z axes.
function riderFray(T,parent,keep,first){
  const {sin,cos,PI,min,max}=Math;
  const geo=keep(new T.BufferGeometry()),points=[],colors=[],faces=[];
  const linen=new T.Color(0xded2b6),light=new T.Color(0xf6ecd3),dark=new T.Color(0xbda882);
  const vertex=(x,y,z,t)=>{
     const j=points.length/3;
     points.push(x,y,z);colors.push(t.r,t.g,t.b);return j
  };
  const quad=(a,b,c,d)=>faces.push(a,b,c,a,c,d);
  const dx=first?.028:.039,dy=first?.037:.043,side=first?-1:1;
  for(let n=0;n<=32;n++){
     const a=n*PI/16,x=sin(a)*dx,y=cos(a)*dy;
     for(let j=0;j<=4;j++){
        const r=1+.035*sin(a*3.6+j*.8)+.019*cos(j*PI);
        const k=vertex(r*x,r*y,.010*sin(a+.21)+.012*(j-2),j===4?dark:j===0?light:linen);
        if(n&&j)quad(k-6,k-5,k,k-1)
     }
  }
  // The knot lies to the side of the barrel. Its last threads
  // lift a little independently but share a hem with the cloth.
  const base=points.length/3,w=9;
  for(let j=0;j<=11;j++)for(let i=0;i<w;i++){
     const k=vertex(0,0,0,(i+j)%6===0?light:i===7?dark:linen);
     if(j&&i&&(j<11||i%2))quad(k-w-1,k-w,k,k-1)
  }
  const attr=new T.Float32BufferAttribute(points,3);
  geo.setAttribute('position',attr);
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);
  const mat=keep(new T.MeshStandardMaterial({roughness:.95,vertexColors:true,side:T.DoubleSide}));
  const end=new T.Mesh(geo,mat);
  end.name='长枪 · 枪带上的布角';
  end.position.set(0,first?-.05:-.016,first?-.762:.823);
  end.frustumCulled=false;parent.add(end);
  return (show,t,pace,fire,pitch,load)=>{
     end.visible=show;
     if(!show)return;
     const walk=min(1,pace),lift=min(1,max(0,fire));
     const pull=max(-.75,min(.75,pitch))-.61*sin(PI*load);
     let y=.007,z=0;
     for(let j=0;j<=11;j++){
        const u=j/11;
        const a=.32+u*(.24*sin(t*3.2-u)+.145*sin(t*6.3-2*u)+
          walk*.27*sin(t*7.8-1.78*u)+lift*.94+pull*.78);
        if(j){y-=.012*cos(a);z+=.012*sin(a)}
        for(let i=0;i<w;i++){
           const across=i*.125-.5;
           const fold=.004*sin(across*10+u*4)+.002*sin(9*u);
           const short=j===11?(i<=1?.011:i<=3?.004:i<=5?.008:.002):0;
           const x=dx+.002+.017*sin(1.36*u)+fold+u*(.006+.009*sin(t*2.77-u));
           attr.setXYZ(base+j*w+i,side*x,y+short+.013*across*sin(a),side*(z+.039*across*cos(a)))
        }
     }
     attr.needsUpdate=true;geo.computeVertexNormals()
  }
}

// Camera-space view models for 最后一骑. Local -Z points down the sight line.
// Only the depth buffer is cleared, preserving the garden's post-processed colour.
function makeEscortFPS(T,field,options={}){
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
      if(g.index)for(let i of g.index.array)b.i.push(i+base);
      else for(let i=0;i<g.attributes.position.count;i++)b.i.push(i+base);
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
  // A hand-cut initial under the thumb and a second, finer scratch on
  // the priming cover. These belong to separate moving parts. Coordinates
  // in the letter drawing are millimetres viewed from the shooter's side.
  function ownership(p,latch,stock){
    const signs=GardenKnocker.signs;
    let owner=null,woodcut,stamp;
    function lines(root,which,map,r,lit,dark){
       for(const [a,b,c,d] of signs[which]){
         const first=map(a,b),last=map(c,d);
         pin(root,dark,first,last,r,.75*r,6);
         // Leave a single burr of light on the inside of the cut.
         const length=Math.hypot(c-a,d-b),u=(d-b)/length,v=(a-c)/length;
         pin(root,lit,map(a+u*.7,b+v*.7),map(c+u*.7,d+v*.7),r*.4,r*.17,6)
       }
       return bake(root)
    }
    // Store the three possible marks lazily. A restart may return to a
    // weapon earned from another man, or to a gun with no known maker.
    const cache=new Map();
    return id=>{
       if(owner===id)return;
       owner=id;
       if(woodcut)woodcut.visible=stamp.visible=false;
       if(id!==0&&id!==2&&id!==4)return;
       if(!cache.has(id)){
          const name=['W','É','T'][id/2];
          const lock=group(latch,'盖上划痕 · '+name),butt=group(p,'枪托刻痕 · '+name);
          lines(lock,id/2,(x,z)=>[-.025+x*.001,.0081,z*.00136],.00086,pearl,black);
          // Follow the walnut between cross-sections 1 and 2 on
          // the near cheek, well clear of the upper sight line.
          lines(butt,id/2,(x,z)=>{
             const a=stock[1],b=stock[2],d=.055-x*.0022,t=(d-a[0])/(b[0]-a[0]);
             const y=z*-.002,h=mix(a[3],b[3],t),exp=mix(a[4],b[4],t);
             return [mix(a[5],b[5],t)-mix(a[2],b[2],t)*pow(max(0,1-pow(abs(y)/h,2/exp)),exp/2),
               y+mix(a[1],b[1],t),-d]
          },.00148,darkGold,black);
          cache.set(id,[butt,lock])
       }
       [woodcut,stamp]=cache.get(id);
       woodcut.visible=stamp.visible=true
    }
  }
  // Bring a slim bead up to the old sight line. The stock and lock sit
  // lower, leaving the lower edge of a distant coat in view. The rear
  // notch rises by the same amount, so the eye still looks through it.
  const sightHeight=pistol=>pistol?.011:.022;
  function weapon(pistol,captured=false){
    let stock;
    const p=group(weaponMount,pistol?"短火铳":captured?"线膛枪":"长火枪"),front=pistol?.691:1.154,
      rear=pistol?.433:.295,barrel=-.037,c=rear-.076;
    const ironLine=(m,z,r,len)=>metalwork(p,m,z,barrel,r,len);
    // A low, filed V in a single iron leaf. Both profiles are centred on
    // the bore. The brass tip sits just under the target at full draw.
    function leaf(m,z,depth,outline){
      const s=new T.Shape();
      s.moveTo(...outline[0]);for(const xy of outline.slice(1))s.lineTo(...xy);
      s.closePath();
      mesh(p,new T.ExtrudeGeometry(s,{depth,bevelSize:.00048,bevelThickness:.00064,bevelSegments:2}),m,0,0,-z-depth/2);
    }
    box(p,iron,0,-.014,-rear,.036,.009,.028);
    const h=sightHeight(pistol);
    // The longer sight has two short ears. The open middle lets the eye
    // see the tunic on either side of the bead as a man walks past.
    leaf(blued,rear,.006,pistol?[
      [-.019,-.013],[-.018,-.0055],[-.013,.003],[-.009,.005],[-.003,-.005],
      [.003,-.005],[.009,.005],[.013,.003],[.018,-.0055],[.019,-.013]
    ]:[
      [-.017,-.013],[-.015,.006],[-.0135,.014],[-.0108,.015],[-.0089,.013],
      [-.0076,-.002],[-.006,-.004],[.006,-.004],[.0076,-.002],[.0089,.013],
      [.0108,.015],[.0135,.014],[.015,.006],[.017,-.013]
    ]);
    const tip=h-(pistol?.0045:.008),blade=pistol?.0036:.003;
    box(p,iron,0,-.018,-front,.018,.01,.023);
    leaf(black,front,.011,[
      [-.009,-.014],[-blade,tip],[blade,tip],[.009,-.014]
    ]);
    box(p,brass,0,tip-.0014,-front+.006,blade*2,.0036,.0014);
    const end=front+.024;
    profile(p,captured?blued:iron,[[c-.049,barrel,.022],[c-.047,barrel,.028],[c-.043,barrel,.028],[c-.041,barrel-.007,.025,.016],
      [c+.045,barrel-.007,.025,.016],[c+.048,barrel,.027],[rear+.035,barrel,.025],
      [rear+.051,barrel,.022],[front-.005,barrel,pistol?.019:.015],[end,barrel,pistol?.02:.016]],32);
    if(!pistol){
      // A dropped comb and slight cast at the heel tuck the stock into the
      // right shoulder. The narrow wrist sits between the trigger fingers.
      stock=[[-.086,-.174,.024,.062,.67,.027],[.003,-.149,.022,.055,.71,.017],[.096,-.098,.022,.041,.75,.008],[.163,-.064,.024,.034,.72],
        [.194,-.063,.031,.036,.67],[.263,-.065,.034,.039,.68],[.31,-.067,.031,.033,.74],[.40,-.065,.03,.03,.72],
        [.58,-.06,.026,.027,.67],[.743,-.055,.022,.023,.7],[.985,-.054,.021,.02,.75],[.991,-.054,.005,.008]];
      profile(p,wood,stock);
      // Heel cap becomes visible as the stock sweeps across the camera.
      profile(p,darkGold,[[-.09,-.174,.0003,.0004,.74,.027],[-.088,-.174,.025,.063,.74,.027],[-.082,-.174,.026,.064,.71,.027],[-.077,-.172,.026,.064,.71,.026]]);
      bead(p,brass,.027,-.174,.087,.025,.062,.009);
      bead(p,darkGold,.027,-.174,.091,.022,.056,.004);
      screw(p,.027,-.132,.094,.87);screw(p,.027,-.216,.094,.87);
      if(captured){
        // Service gun. Slim iron bands, rectangular leaf with a brass
        // witness stripe, pinned sling eyes and worn edges. The sight
        // opening and barrel axis stay at the same eye-space height.
        for(const sign of [-1,1]){
          box(p,blued,sign*.0155,-.012,-rear-.048,.005,.011,.089);
          box(p,silver,sign*.0155,-.0059,-rear-.048,.003,.001,.066);
          for(let n=0;n<5;n++)box(p,black,sign*.0155,-.005,-rear-.023-n*.011,.004,.001,.0018);
          pin(p,iron,[sign*.013,-.005,-rear-.092],[sign*.021,-.005,-rear-.092],.0032);
        }
        box(p,brass,0,-.011,-rear-.119,.032,.006,.006);
        box(p,iron,0,-.014,-rear-.052,.028,.004,.097);
        for(const z of [.413,.75,.982]){
          const w=z<.5?.031:.023,h=z<.5?.042:.035,y=z<.5?-.054:-.05;
          profile(p,blued,[[z,y,w,h,.73],[z+.003,y,w+.002,h+.001,.73],
            [z+.022,y,w+.002,h+.001,.73],[z+.025,y,w,h,.73]]);
          profile(p,silver,[[z+.020,y,w+.0024,h+.0013,.73],[z+.021,y,w+.0024,h+.0013,.73]]);
          ironLine(iron,z+.001,z<.5?.024:.020,.021);
          pin(p,iron,[-w-.003,y,-z-.012],[w+.003,y,-z-.012],.0037)
        }
        wire(p,leather,[[.021,-.145,-.014],[.038,-.201,-.334],[.044,-.169,-.674],[.014,-.083,-.988]],.007);
        pin(p,iron,[0,-.089,-.343],[0,-.076,-1.082],.0046,.0033);
        ironLine(blued,1.11,.018,.022);
      }else{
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
      }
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
    if(captured)ironLine(iron,rear+.049,.024,.01);
    else{ironLine(brass,rear+.049,.025,.017);ironLine(gold,rear+.071,.023,.004)}
    ironLine(captured?iron:brass,end-.014,pistol?.022:.018,.014);
    // Lock, hinged breech, engraved brass surround and screws.
    pin(p,brass,[0,barrel,-c+.0505],[0,barrel,-c+.047],.024,.028,32);
    pin(p,darkGold,[0,barrel,-c+.052],[0,barrel,-c+.0505],.015);
    bead(p,blued,0,barrel,-c+.052,.013,.013,.003);
    screw(p,0,barrel,-c+.055,1.12);
    for(let s of [-1,1]){
      const x=s*.031;
      if(captured){
        box(p,iron,x,-.056,-c-.022,.008,.039,.142);
        for(const dz of [-.052,.052])pin(p,blued,[x,-.057,-c-.021+dz],[x*1.17,-.057,-c-.021+dz],.0047);
        continue
      }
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
    if(!captured)for(let side of [-1,1]){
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
    }else if(!captured){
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
    lever.scale.set(.82,.71,.76);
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
    if(captured){
      box(latch,iron,-.025,.007,0,.031,.002,.081);
      for(const z of [-.028,.028])bead(latch,black,-.025,.009,z,.003,.001,.003);
      for(const x of [-.034,-.016])box(latch,silver,x,.0082,0,.001,.0007,.065);
      pin(latch,brass,[-.006,.001,0],[.003,.001,0],.0042);
    }else{
      for(let x of [-.039,-.011])box(latch,gold,x,.0073,0,.0012,.001,.087);
      box(latch,brass,-.025,.008,0,.011,.0012,.08);
      bead(latch,darkGold,-.025,.009,0,.007,.0017,.012);
      bead(latch,jade,-.025,.01,0,.005,.002,.009);
      for(let z of [-.028,.028])bead(latch,gold,-.025,.0088,z,.003,.001,.005);
    }
    bake(latch);
    const trigger=group(p,"扳机",0,-.085,-c-.021);
    wire(trigger,blued,[[0,0,0],[0,-.027,.012],[0,-.037,.01]],.004);
    wire(p,brass,[[0,-.094,-c+.032],[0,-.133,-c-.012],[0,-.132,-c-.058],[0,-.09,-c-.092]],.005);
    bake(p);
    return {root:p,lever,cap,trigger,front,end,rear,c,pistol,mark:captured?ownership(p,latch,stock):null};
  }
  const rifle=weapon(false),pistol=weapon(true);
  // Two staggered cuts where the stock curves under the thumb.
  let tally;
  function gripMarks(visible){
    if(visible&&!tally){
      tally=group(pistol.root,'铳柄 · 两道刻痕');
      for(const start of [.069,.056]){
        const y=(x,z)=>-.068+(.058-z)*(z>.058?1.075:.94)-34*x*x;
        const cut=(skew,h)=>[-.014,-.008,0,.006].map(x=>{
           const z=start-.22*x+skew;
           return [x,y(x,z)+h,-pistol.c+z]
        });
        wire(tally,black,cut(0,.0003),.00168);
        wire(tally,pearl,cut(.00132,.00063),.00071)
      }
      bake(tally)
    }
    if(tally)tally.visible=visible
  }
  let service=null,gunTie;
  const fieldGun=()=>service??(service=weapon(false,true));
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

    const elbow=V(),axis=V(),wrist=V();
    const out=V(),contact=V(),ring=V();
    const fetching=new T.Euler(0,0,0,"ZYX");
    const pinch=V(),reachTurn=new T.Quaternion();
    function update(gun,load,bob,release,beg,slim,improved,raise=1,belt=0){
      const {pistol,c}=gun;
      let grip=.83,handling=0;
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
        // Contact is in the same local space as the gun. The left wrist
        // reaches the loose end of a tool, never the end inside the bore.
        const pour=windowed(load,.074,.121,.193,.239);
        const ball=windowed(load,.257,.326,.431,.49);
        const ram=windowed(load,.493,.556,.713,.76);
        const prime=windowed(load,.746,.819,.917,.976);
        const tip=-gun.end,open=-.037;
        const insert=range(load,.335,.42),push=windowed(load,.557,.644,.658,.732);
        contact.set(-.12,-.112,-c-.04);
        paper.visible=pour>.18;
        if(paper.visible){
          paper.rotation.set(.09,.35+.39*pour-.19*range(load,.127,.184),.12);
          paper.position.set(-.054+.03*pour,open+.008,tip-.104);
          contact.lerp(paper.position,pour);paper.position.copy(contact)
        }
        grains.visible=load>.122&&load<.195;
        if(grains.visible)for(let i=0;i<grains.children.length;i++){
          const g=grains.children[i],u=((load-.122)*49+i*.318)%1;
          g.position.set((i%3-1)*.003,open+.002*cos(i*3.2),tip-.064+.064*u*u)
        }
        lead.visible=ball>.08&&insert<1;
        lead.position.set(-.042*(1-ball),open,tip-.078+.084*insert);
        if(ball>0){contact.lerp(lead.position,ball);lead.position.copy(contact)}
        rod.visible=ram>.04;
        const length=pistol?.319:.744;
        rod.scale.z=length/.55;
        rod.position.set(-.06*(1-ram),open,tip-.039+length*.94*push);
        rod.rotation.y=(1-ram)*.28;
        if(ram>0){
          out.set(rod.position.x,open,tip-.19+.15*push);
          contact.lerp(out,ram);
          rod.position.add(contact).sub(out)
        }
        const drop=windowed(load,.817,.865,.89,.939);
        capTool.visible=!!improved&&prime>.07;measure.visible=!improved&&prime>.07;
        if(prime>0){
          const tool=improved?capTool:measure;
          tool.position.set(-.021+.043*drop,.051-.055*drop,-c-.034);
          tool.rotation.z=-.63+.51*drop;
          contact.lerp(tool.position,prime);tool.position.copy(contact)
        }
        handling=raise*windowed(load,.028,.109,.91,.989);
        pinch.copy(contact).applyQuaternion(weaponMount.quaternion).add(weaponMount.position);
        const fit=improved?prime:0;
        pinch.x-=.103+.006*pour-.035*ball-.009*ram-.003*push*ram+.009*fit;
        pinch.y-=.027+.01*prime+.024*ball+.008*fit;
        pinch.z+=.049-.021*(ball+fit);
        reachTurn.setFromEuler(fetching.set(-.39+.15*ram,PI-.11,1.65+.095*pour-.16*prime,"ZYX"));
        grip=mix(grip,.57+.214*ram-.13*prime,handling);
      }
      root.position.copy(wrist).applyQuaternion(weaponMount.quaternion).add(weaponMount.position);
      root.quaternion.premultiply(weaponMount.quaternion);
      if(handling){root.position.lerp(pinch,handling);root.quaternion.slerp(reachTurn,handling)}
      hand.morphTargetInfluences[4]=grip;
      elbow.set(side*(side>0?.352:.393),-.392+bob,side>0?.065:-.138);
      if(side<0&&pistol)elbow.z=.035;
      if(side<0){elbow.x-=.144*release;elbow.y+=.225*raise*windowed(load,.209,.397,.772,.943);elbow.z+=.091*release;}
      if(beg?.job==='skip'){
        const {wind,lift,snap,curl,fade}=beg;
        const low=.34*(1-lift)+.31*fade;
        if(side>0){
          root.position.set(.19-.078*slim+(.054-.022*slim)*wind-.127*snap,
             -.166+.026*wind+.07*snap-low+bob,-.446+.061*wind-.153*snap-.028*slim);
          // Fingers point over the water, the thumb presses the glazed face.
          const x=axis.set(-.86,.234-.42*curl,.31-.48*snap).normalize();
          const z=ring.crossVectors(x,contact.set(.147-.63*snap,.031,.89)).normalize();
          const y=contact.crossVectors(z,x).normalize();
          root.quaternion.setFromRotationMatrix(watchBasis.makeBasis(x,y,z));
          root.rotateX(-.164*wind+.23*snap);
          elbow.set(.368-.126*slim,-.39-.22*low+.05*wind,-.035-.092*snap);
          hand.morphTargetInfluences[4]=.675-.604*curl
        }else{
          root.position.set(-.234+.13*slim-.09*snap,-.234+.03*wind-low-.061*snap,
              -.518-.053*slim+.064*snap);
          root.rotation.set(-1.38,PI+.085,1.23,'ZYX');
          hand.morphTargetInfluences[4]=.332-.211*snap;
          elbow.set(-.428+.136*slim,-.382-.22*low,-.089)
        }
      }else if(beg?.job==='watch'||beg?.job==='thread'){
        const {age}=beg,rise=range(age,0,.62),close=range(age,.45,1.24);
        const away=range(age,2.44,3.16),low=.291*(1-rise)+.31*away,breath=.009*sin(age*5);
        if(side<0){
          // Supinated forearm. Fingers extend from the wrist along local -Y.
          root.position.set(-.127+.065*close-.031*away,-.162-low+.102*close+.014*slim+bob+breath,
            -.568+.239*close-.037*slim+.065*away);
          if(beg.job==='thread'){
             root.position.x-=.027*close;
             root.position.y+=.024*close;
             root.position.z-=.032*close
          }
          const x=axis.set(-.267,-.41+.133*close,-.932).normalize();
          const z=ring.crossVectors(x,contact.set(-.844,-.531,.43)).normalize();
          const y=contact.crossVectors(z,x).normalize();
          root.quaternion.setFromRotationMatrix(watchBasis.makeBasis(x,y,z));
          root.rotateY(.19*(1-close)-.064*sin(age*3.1)-.39*away);
          elbow.set(-.399+.14*slim,-.349-.11*low,-.074);
          hand.morphTargetInfluences[4]=.193+.117*away+.07*(1-close)
        }else{
          const wind=windowed(age,.32,.63,.94,1.34);
          root.position.set(.115-.035*wind-.043*slim,-.199+.045*wind-low+bob-.24*close,
             -.501-.032*wind+.032*close);
          root.rotation.set(-1.22,PI+.44,-1.149+.26*wind,'ZYX');
          hand.morphTargetInfluences[4]=.468+.139*wind;
          elbow.set(.37-.105*slim,-.359-.12*low,-.12)
        }
      }else if(beg?.job==='iron'){
        const tool=nippers.frame;
        nippers.grasp(root,side);
        root.position.applyQuaternion(tool.quaternion).add(tool.position);
        root.quaternion.premultiply(tool.quaternion);
        hand.morphTargetInfluences[4]=.84+.088*beg.pressure;
        elbow.set(side*(.39-.115*slim),-.356,-.062)
      }else if(beg?.job==='sleeve'){
        const t=beg.work,rise=range(t,0,.19),low=range(t,.805,1);
        const pull=windowed(t,.16,.44,.58,.816),give=range(t,.524,.785);
        const d=.068+.109*pull-.039*slim*pull;
        root.rotation.set(-.86+.14*give,PI-side*.55,-side*(.874-.122*pull),'ZYX');
        root.position.set(side*d,-.171-.037*slim-.204*(1-rise+low)+.038*pull+side*.042*give+bob,
          -.467-.135*slim-.12*give+.08*(1-rise+low));
        root.position.sub(ring.set(side*.057,-.071,.005).applyQuaternion(root.quaternion));
        hand.morphTargetInfluences[4]=.542+.29*rise-.42*low;
        elbow.set(side*(.357-.094*slim),-.367-.117*low,-.083)
      }else if(beg?.job==='bind'){
        const {work}=beg,k=range(work,.002,.169),low=.236*(1-k)+.049*range(work,.92,1);
        if(side<0){
          root.position.set(.09-.027*slim,-.012-low+.055*slim,-.566-.149*slim);
          root.rotation.set(-.59,PI-.02,1.437,'ZYX');
          ring.subVectors(root.position,elbow).normalize();
          root.quaternion.premultiply(reachTurn.setFromAxisAngle(ring,.714*cos(range(work,.076,.821)*tau*2.015)-.173));
          hand.morphTargetInfluences[4]=.287+.534*range(work,.739,.926);
          elbow.set(-.362+.09*slim,-.189-low+.069*slim,-.322-.095*slim);
          if(!winding)winding=riderLinen(T,actor,use);
          spool.copy(winding.wrap(root.position,elbow,work,.058))
        }else{
          elbow.set(.382-.067*slim,-.307-low,-.147);
          const wind=range(work,.076,.821)*tau*2.015;
          root.rotation.set(-.86+.397*sin(wind),PI-.55,-.874+.187*cos(wind),'ZYX');
          root.position.copy(spool).sub(ring.set(.057,-.071,.005).applyQuaternion(root.quaternion));
          hand.morphTargetInfluences[4]=.787
        }
      }else if(beg?.job==='haul'){
        // Curl the knuckles around the returning leather, then flex the
        // elbow. The ferrule, live line and closed fist use one grip.
        root.rotation.set(-1.49+.31*beg.pull,PI-side*(1.03-.38*beg.pull),side*(.56-.51*beg.pull),'ZYX');
        root.position.set(-.031*side,.079,-.002).applyQuaternion(root.quaternion).add(beg.grip);
        hand.morphTargetInfluences[4]=.73+.23*beg.clasp;
        elbow.set(side*(.47-.207*slim),-.41-.057*slim,-.049)
      }else if(beg?.job==='reins'){
        root.rotation.set(-1.53,PI-side*1.17,side*.42,'ZYX');
        root.position.set(-.031*side,.079,-.002).applyQuaternion(root.quaternion).add(side<0?beg.left:beg.right);
        hand.morphTargetInfluences[4]=.94;
        elbow.set(side*(.462-.237*slim),-.401-.092*slim,-.042)
      }else if(beg?.job==='guard'){
        const shift=beg.side*(.109-.079*slim);
        root.position.set(side*.041+shift,-.111-.06*slim-.027*beg.strain,-.391-.1*slim);
        root.rotation.set(.86,.63*side,-1.45*side,'ZYX');
        hand.morphTargetInfluences[4]=.51+.2*beg.strain;
        elbow.set(side*(.436-.09*slim),-.326,-.115)
      }else if(beg?.job==='bell'){
        const {reach,work}=beg;
        const turn=range(work,.21,.82)*10.94,tail=range(work,.81,.98);
        const pull=side>0?sin(turn)*.049*(1-tail):0;
        const depth=side>0?cos(turn)*.046*(1-tail):0;
        const drop=(side>0?.094:.05)*tail+(side>0?.054:.007);
        const x=side*(side<0?.043:.126)-side*(side<0?0:.061)*slim+pull*(1-.33*slim);
        root.position.set(x,(side<0?-.008:-.034)-drop-.245*(1-reach)+(side>0?.061*sin(turn+1.2):0),-.56-.159*slim+.176*(1-reach)+depth);
        root.rotation.set(-1.41+.28*tail,PI+side*.31,-side*(1.34-.346*tail),'ZYX');
        root.rotateX((side>0?-.72:-.55)*reach);
        root.rotateY(-side*.87*reach);
        hand.morphTargetInfluences[4]=.57+.21*tail;
        elbow.set(side*(.37-.13*slim),-.36,-.083)
      }else if(beg?.job==='sniff'){
        // A relaxed, open left hand. Place the pads below the nose
        // instead of pulling the camera towards the animal.
        const {age,weight}=beg;
        contact.copy(beg.grip).project(beg.camera);
        const span=.578+.082*slim,scale=span*Math.tan(eye.fov*PI/360);
        const u=contact.x*scale*eye.aspect,v=contact.y*scale;
        const t=weight*(1-range(abs(contact.x),.74,1.16))*(1-range(abs(contact.y),.79,1.23));
        root.position.set(-.23+.11*slim,-.487,-.279);
        root.position.lerp(pinch.set(u-.095,v-.099+.0046*sin(4.2*age),-.461-.084*slim),t);
        const x=axis.set(-.267,-.327,-.932).normalize();
        const z=ring.crossVectors(x,contact.set(-.844,-.531,.43)).normalize();
        const y=contact.crossVectors(z,x).normalize();
        root.quaternion.setFromRotationMatrix(watchBasis.makeBasis(x,y,z));
        root.rotateY(.069-.04*sin(age*2.7));
        elbow.set(-.349+.137*slim,-.323-.13*(1-t),-.054);
        hand.morphTargetInfluences[4]=.305-.135*t
      }else if(beg?.job==='reply'){
        const {age,lift,settle,open}=beg;
        // Keep the centre and the guard's face in the clear, including
        // the narrow handset view. The glove unfurls from the wrist.
        const wave=.008*sin(age*4.12),low=.42*(1-lift)+.149*settle;
        const reach=.463+.166*slim+.061*settle;
        const half=reach*Math.tan(eye.fov*PI/360)*eye.aspect;
        const edge=min(.246+.023*lift,half*(.428+.059*lift+.031*settle));
        root.position.set(-edge,-.104-low+.069*slim+bob+wave,-reach);
        root.rotation.set(PI-.18-.27*settle+.21*(1-lift),.18-.27*lift+.21*settle,.12+.22*(1-lift)-.125*settle,'ZYX');
        hand.morphTargetInfluences[4]=.66-.623*open;
        elbow.set(-.434+.137*slim,-.337-.14*low,-.105)
      }else if(beg?.job==='gate'){
        // Touch the moving face of the selected door. The other arm
        // retains the stock and can bring it up at any point.
        const {weight,open,camera}=beg;
        contact.copy(beg.loop||beg.grip).project(camera);
        if(contact.z>0&&contact.z<1&&Number.isFinite(contact.x+contact.y)){
          const span=.523+.067*slim,yScale=Math.tan(eye.fov*PI/360)*span;
          const k=weight;
          // Hook under the bottom of the ring. Its centre rises and
          // moves towards the hand as the loop swings on the bracket.
          reachTurn.setFromEuler(fetching.set(-.911-.21*open,PI+.128,2.07+.13*open,'ZYX'));
          const u=max(-.851,min(.81,contact.x))*yScale*eye.aspect,v=max(-.69,min(.554,contact.y))*yScale;
          pinch.set(max(-.304,min(.172,u)),max(-.234,min(.137,v)),-span);
          pinch.sub(ring.set(-.008,-.097,.009).applyQuaternion(reachTurn));
          root.position.lerp(pinch,k);root.quaternion.slerp(reachTurn,k);
          hand.morphTargetInfluences[4]+=(.636-.595*open-grip)*k;
          elbow.lerp(out.set(-.394+.095*slim,-.34+.092*open,-.095),k)
        }
      }else if(beg?.job==='offer'){
        // The roll itself is rendered in the garden. Project the palm
        // into the weapon lens and open the fingers on the release.
        const {weight,open,camera}=beg;
        contact.copy(beg.grip).project(camera);
        if(contact.z>0&&contact.z<1&&Number.isFinite(contact.x+contact.y)){
          const span=.444+.081*slim,yScale=Math.tan(eye.fov*PI/360)*span;
          const k=weight*(1-range(Math.abs(contact.x),1.05,2.2));
          reachTurn.setFromEuler(fetching.set(-.876+.458*open,PI+.163,1.31+.134*open,'ZYX'));
          pinch.set(contact.x*yScale*eye.aspect,max(-.438,min(.213,contact.y*yScale))-.019,-span);
          pinch.sub(ring.set(-.057,-.063,.004).applyQuaternion(reachTurn));
          root.position.lerp(pinch,k);root.quaternion.slerp(reachTurn,k);
          hand.morphTargetInfluences[4]+=(.68-.617*open-grip)*k;
          elbow.lerp(out.set(-.372+.113*slim,-.372+.146*open,-.11),k)
        }
      }else if(beg?.job==='shelf'){
        const {reach,work,camera}=beg;
        const span=.548+.045*slim;
        // The weapon lens and the field lens differ. Place each hand
        // on its own ferrule, not at an assumed distance down the road.
        contact.copy(side<0?beg.left:beg.right).project(camera);
        const yScale=Math.tan(eye.fov*PI/360)*span;
        const hold=range(work,.128,.29),t=range(reach,.44,1);
        root.position.set(side*.159,-.315,-span+.09);
        pinch.set(contact.x*yScale*eye.aspect+.044*side,contact.y*yScale-.041,-span);
        root.position.lerp(pinch,t);
        root.rotation.set(-1.18+.236*hold,PI+.118*side,-side*1.314,'ZYX');
        hand.morphTargetInfluences[4]=.291+.36*hold;
        elbow.set(side*(.342-.097*slim),-.391+.037*hold,-.03)
      }else if(beg?.job){
        const {reach,job,work}=beg,cart=job==='cart';
        const lift=reach*(cart?.146:.056)+work*.025;
        root.position.set(side*((cart?.205:.144)-.048*slim),-.287+lift+.018*side*(cart?0:1-work)+bob,-.414-.11*reach-.034*work-.04*slim);
        root.rotation.set(cart?-2.32:-1.27,PI+.113*side,-side*(cart?.36:1.23),'ZYX');
        if(cart){
          root.rotateY(side*2.16);
          root.position.x+=.128*work;
          root.position.y+=.045-side*.026
        }
        hand.morphTargetInfluences[4]=cart?.054:.36;
        elbow.set(side*(.43-.14*slim),-.32+.047*reach,-.051)
      }else if(beg){
        const {knee,dip}=beg;
        root.position.set(side*(.095+.063*dip)*(1-.035*slim),-.224+.067*knee+.053*dip,-.489-.082*dip-.039*slim);
        root.rotation.set(-1.24+.43*dip,PI+.14*side,-side*(1.24-.24*dip),'ZYX');
        hand.morphTargetInfluences[4]=.22-.19*dip;
        elbow.set(side*(.41-.17*slim),-.327+.085*dip,-.07);
        if(beg.sign&&side>0){
          const t=min(1,beg.age*4),low=beg.sign===3;
          root.position.x+=t*(low?.13:.042);root.position.y+=t*(low?.077:.108);
          root.position.z-=t*(low?.063:.188);
          root.rotateY(t*(low?-1.26:.27));
          root.rotateX(t*(low?-.36:-.84));
          root.rotateZ(t*(low?-1.13:beg.sign===1?1.21:0))
        }
      }
      if(belt&&!beg&&side>0&&!pistol){
        const arc=sin(PI*belt);
        root.position.lerp(pinch.set(.251-.063*slim,-.401,-.208),belt);
        root.position.x+=.068*arc;
        root.rotateX(.98*belt);root.rotateZ(-.33*belt);
        hand.morphTargetInfluences[4]=.651-.402*arc;
        elbow.lerp(out.set(.457-.092*slim,-.413,.017),belt)
      }
      axis.subVectors(root.position,elbow);
      const reach=max(.343,axis.length()+.045);
      sleeve.quaternion.setFromUnitVectors(downBarrel,axis.normalize());
      sleeve.scale.z=reach/(.36+.003*release);
      tangent.copy(root.quaternion).invert();
      align.setFromUnitVectors(Y,ring.copy(axis).negate().applyQuaternion(tangent));
      sleeve.position.copy(root.position).addScaledVector(axis,-reach);
    }
    return {root,sleeve,update};
  }
  // The courtyard uses the saddle's actual two straps. Bring their last
  // cross sections up to the grips before drawing the garden. The cuffs
  // are rendered later through the (slightly narrower) weapon lens.
  const palmJob={job:'reins',left:V(),right:V()},tail=V(),delta=V();
  function gather(horse,cam,t){
    const slim=1-range(cam.aspect,.55,1.46);
    const depth=.557+.064*slim;
    const view=Math.tan((54+slim*16)*PI/360)*depth;
    const span=.201-.091*slim,mid=-.046+.034*slim;
    const pulse=options.bob===0?0:.004*sin(3.2*t);
    const width=cam.projectionMatrix.elements[0],height=cam.projectionMatrix.elements[5];
    let visible=false;
    for(const name of ['御马 · 活缰','缰绳']){
      const o=horse.body.getObjectByName(name),p=o?.geometry?.attributes.position;
      if(!o?.visible||p?.count!==228)continue;
      visible=true;
      for(const side of [-1,1]){
        const base=side>0?0:114;
        const grip=side<0?palmJob.left:palmJob.right;
        grip.set(mid+span*side,-.162-.061*slim+.009*side+pulse,-depth);
        const z=.73;
        delta.set(z*grip.x/(width*view*cam.aspect),z*grip.y/(height*view),-z);
        o.worldToLocal(cam.localToWorld(delta));
        for(let i=0;i<6;i++)delta.addScaledVector(tail.fromBufferAttribute(p,base+108+i),-1/6);
        for(let j=1;j<=18;j++){
          const v=range(j,2,18);
          for(let i=0;i<6;i++){
            const k=base+6*j+i;
            tail.fromBufferAttribute(p,k).addScaledVector(delta,v);
            p.setXYZ(k,tail.x,tail.y,tail.z)
          }
        }
      }
      p.needsUpdate=true;o.geometry.computeVertexNormals()
    }
    return visible?palmJob:null
  }
  const haulJob={job:'haul',grip:V(),world:V()};
  function haul(cam,t,side){
    const slim=1-range(cam.aspect,.55,1.46);
    const open=range(t,0,.167),clasp=range(t,.19,.312),pull=range(t,.305,.651);
    const settle=range(t,.587,.77);
    const d=.46+.058*slim+.144*open-.207*pull;
    const view=Math.tan((54+16*slim)*PI/360)*d;
    const grip=haulJob.grip;
    grip.set(side*view*cam.aspect*(.56-.184*open+.152*pull),
      -view*(1.39-.94*open+.076*clasp-.31*pull+1.2*settle),-d);
    const scale=cam.projectionMatrix.elements;
    // Both lenses see the same palm, including on a narrow phone.
    const z=.757+.091*open-.14*pull;
    haulJob.world.set(z*grip.x/(scale[0]*view*cam.aspect),z*grip.y/(scale[5]*view),-z);
    cam.localToWorld(haulJob.world);
    Object.assign(haulJob,{side,clasp,pull});
    return haulJob
  }
  let tailLoop;
  function drawTail(beg){
    if(beg?.job!=='haul'){
      if(tailLoop)tailLoop.visible=false;
      return
    }
    if(!tailLoop){
      tailLoop=group(actor,'挑枪 · 掌下余绳');
      wire(tailLoop,leather,[[.014,.082,-.036],[.008,.044,-.012],[0,0,0],[-.009,-.053,.002],
        [-.043,-.131,-.025],[-.076,-.16,-.01],[-.091,-.135,.021],[-.071,-.08,.037],[-.015,-.044,.018]],.0057);
      pin(tailLoop,brass,[.009,.04,-.009],[.012,.066,-.025],.0086);
      pin(tailLoop,brass,[-.009,-.047,.004],[-.017,-.062,-.001],.009);
      bake(tailLoop)
    }
    tailLoop.visible=true;tailLoop.position.copy(beg.grip);tailLoop.scale.x=beg.side;
    tailLoop.rotation.z=beg.side*(.19-.51*beg.pull)
  }
  let reinLoop;
  function drape(beg){
    if(beg?.job!=='reins'){
      if(reinLoop)reinLoop.visible=false;
      return
    }
    if(!reinLoop){
      reinLoop=group(actor,'两手之间的余缰');
      const line=[];
      for(const d of [-1,1]){
        const points=[[.218,0,0],[.208,.044,.002],[.192,.057,.004],[.169,.047,.009],
          [.145,.004,.022],[.099,-.085,.033]];
        for(const [x,y,z] of d<0?points:points.reverse())line.push([d*x,y+.009*d,z]);
        pin(reinLoop,brass,[.167*d,.044+.009*d,.009],[.162*d,.037+.009*d,.012],.011)
      }
      line.splice(line.length/2,0,[0,-.151,.051]);
      wire(reinLoop,leather,line,.0082);
      bake(reinLoop)
    }
    reinLoop.visible=true;
    reinLoop.position.lerpVectors(beg.left,beg.right,.5);
    reinLoop.scale.x=(beg.right.x-beg.left.x)/.436
  }
  const downBarrel=V(0,0,-1);
  const left=arm(-1),right=arm(1),spool=V();
  // The two turns on the left cuff mark a ready paper cartridge.
  // Both marks follow existing joints, including a return to a half load.
  const thread=group(left.sleeve,"袖口 · 两股红绳");
  const around=(z,rise)=>Array.from({length:33},(_,i)=>{
    const a=tau*i/32;
    return [sin(a)*.0655,cos(a)*.069,-z-.0017*sin(a)+rise*cos(a+.64)]
  });
  wire(thread,cord,around(.293,.003),.00325);
  wire(thread,cord,around(.303,-.002),.003);
  wire(thread,gold,around(.312,-.002),.00094);
  wire(thread,cord,[[0,.07,-.305],[-.011,.072,-.294],[-.017,.073,-.277],[-.005,.073,-.285],[.004,.073,-.299],[.023,.069,-.288],[.008,.071,-.281],[-.003,.073,-.297]],.0028);
  bead(thread,cord,0,.074,-.298,.0066,.0047,.0054);
  bead(thread,gold,0,.078,-.298,.00265);
  bake(thread);thread.visible=false;
  let shardInHand;
  function holdChina(beg){
    if(beg?.job!=='skip'||!beg.piece){
      if(shardInHand)shardInHand.visible=false;
      return
    }
    if(!shardInHand){
      shardInHand=beg.copy();right.root.add(shardInHand);
      shardInHand.name='青花 · 指间';
      shardInHand.position.set(.076,-.092,.012);
      shardInHand.rotation.set(1.072,.062,.18,'ZXY');
      shardInHand.scale.setScalar(.796)
    }
    shardInHand.visible=true
  }
  let winding,nippers;
  function takeIron(beg,slim,bob){
    if(beg?.job!=='iron'){
      if(nippers)nippers.frame.visible=false;
      return
    }
    if(!nippers)nippers=makeGardenNippers(T,actor,use);
    const k=beg.age,pull=range(k,0,.41),low=range(k,.856,1.253);
    const tool=nippers.frame;tool.visible=true;
    beg.pressure=.48+.412*range(k,.386,.583)-.313*range(k,.723,.864);
    nippers.pose(beg.pressure);
    tool.position.set(.048*(1-pull)+.036*low,.003+bob-.319*(1-pull)-.444*low-.032*slim,
       -.462-.245*(1-pull)-.04*slim+.027*low);
    tool.rotation.set(.96+.162*pull-.491*low,.32*(1-pull),-.26+.317*pull-.31*low,'ZXY')
  }
  const watchBasis=new T.Matrix4();
  let keepsake=null;
  function pocketWatch(){
    const frame=group(actor,'罗师父的表');frame.scale.setScalar(.86);
    // Enamel, blued hands and an open balance. Only the three working
    // pieces move independently of the chased brass case.
    const casework=group(frame,'金边与珐琅'),rim=(m,r,t,z,x=0,y=0)=>
      mesh(casework,new T.TorusGeometry(r,t,8,52),m,x,y,z);
    const r=.038;
    pin(casework,darkGold,[0,0,-.007],[0,0,.002],r,r,56);
    pin(casework,pearl,[0,0,.002],[0,0,.004],r-.002,r-.002,56);
    rim(brass,.038,.0021,.002);rim(gold,.0366,.0016,.004);
    rim(blued,.0341,.00076,.0042);
    const porcelain=texture(512,512,c=>{
       c.translate(256,256);
       const glaze=c.createRadialGradient(-99,-97,40,0,0,270);
       glaze.addColorStop(0,'#fff6da');glaze.addColorStop(.72,'#f0e7cb');glaze.addColorStop(1,'#d0b686');
       c.fillStyle=glaze;c.fillRect(-256,-256,512,512);
       const ring=(r,w,ink)=>{c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=w;c.strokeStyle=ink;c.stroke()};
       ring(159,2,'#795a39');ring(142,1,'#947453');ring(214,1.6,'#283441');
       c.font='bold 40px Georgia, serif';c.textAlign='center';c.textBaseline='middle';
       const digits=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
       for(let i=0;i<12;i++){
         c.fillStyle=i===0?'#94311c':'#182b3b';
         c.fillText(digits[i],0,-186,72);c.rotate(tau/12)
       }
       for(let i=0;i<48;i++){
         c.fillStyle='#a08b64';c.fillRect(-1.7,-151,3.4,i%4?3:7);
         c.rotate(tau/48)
       }
       c.fillStyle='#6b4b29';c.font='bold 38px STKaiti,KaiTi,serif';c.fillText('平',0,-79);
       c.lineWidth=2.7;c.strokeStyle='#af8548';
       for(const side of [1,-1]){
         c.save();c.scale(side,1);c.beginPath();
         c.moveTo(25,-84);c.bezierCurveTo(48,-53,61,-93,38,-90);
         c.bezierCurveTo(26,-89,49,-72,67,-74);c.stroke();c.restore()
       }
    });
    mesh(casework,new T.CircleGeometry(.034,72),mat(0xffffff,.56,.04,{map:porcelain}),0,0,.00422);
    for(let k=0;k<60;k++){
      const major=k%5===0,a=k*tau/60,b=major?.0311:.032;
      box(casework,k%15===0?cord:blued,b*sin(a),b*cos(a),.00436,
        major?.00104:.00044,major?.00365:.00156,.00065,0,0,-a)
    }
    pin(casework,brass,[0,.037,0],[0,.046,0],.0031,.0035,12);
    rim(gold,.0088,.00135,.0002,0,.049);
    // The loop turns back across the thumb, curling towards the cuff.
    // Equal arc lengths keep the alternate, edge-on links threaded.
    const links=new T.CatmullRomCurve3([
      [0,.057,.0003],[-.012,.052,.0006],[-.03,.038,.002],[-.041,.021,.003],
      [-.047,.001,.004],[-.051,-.024,.003],[-.063,-.041,.002],[-.086,-.055,-.007]
    ].map(p=>new T.Vector3(...p)));
    const count=Math.ceil(links.getLength()/.00431);
    for(let i=0;i<=count;i++){
      const t=i/count,v=links.getPointAt(t);
      const link=mesh(casework,new T.TorusGeometry(.00294,.00068,6,14),i%2?darkGold:gold,v.x,v.y,v.z);
      link.quaternion.setFromAxisAngle(links.getTangentAt(t),i%2?1.32:-.12)
    }
    pin(casework,darkGold,[0,-.012,.0044],[0,-.012,.0056],.008,.008,36);
    rim(gold,.008,.00088,.0056,0,-.012);
    for(let j=0;j<8;j++){
      const a=j*tau/8;
      bead(casework,gold,.006*sin(a),-.012+.006*cos(a),.0058,.00074)
    }
    const spring=group(frame,'擒纵',0,-.012,.006);
    mesh(spring,new T.TorusGeometry(.0047,.00064,7,24),brass);
    box(spring,brass,0,0,.0005,.011,.001,.0007);
    bead(spring,jade,0,0,.0011,.0016);
    const minute=group(frame,'分针',0,0,.008);
    box(minute,blued,0,.011,0,.0011,.033,.001);
    bead(minute,blued,0,.019,0,.0017,.0042,.0006);
    const hour=group(frame,'时针',0,0,.007);
    box(hour,blued,0,.008,0,.0016,.024,.001);
    mesh(hour,new T.TorusGeometry(.0023,.00072,6,16),blued,0,.015,.0002);
    bead(casework,gold,0,0,.009,.0023);
    bake(casework);bake(spring);bake(minute);bake(hour);
    return {frame,spring,hour,minute}
  }
  let threeLoops;
  function takeBraid(beg){
    if(beg?.job!=='thread'){
       if(threeLoops)threeLoops.visible=false;
       return
    }
    if(!threeLoops){
       threeLoops=tieSwallowBraid(T);
       threeLoops.traverse(o=>{if(o.isMesh){use(o.geometry);use(o.material)}});
       scene.add(threeLoops)
    }
    const {age}=beg,palm=left.root,read=range(age,.49,1.26);
    const wrap=windowed(age,.64,.91,1.23,1.64);
    threeLoops.visible=true;
    threeLoops.scale.setScalar(.207);
    threeLoops.position.set(-.038,-.082,.009).applyQuaternion(palm.quaternion).add(palm.position);
    threeLoops.position.y+=.043;
    threeLoops.rotation.set(-.139-.34*(1-read)+.104*wrap,-.085+.068*sin(age*3),.12+.17*wrap-.16*read-.025*sin(age*5),'YXZ')
  }
  function receiveWatch(beg,time){
    if(beg?.job!=='watch'){
      if(keepsake)keepsake.frame.visible=false;
      return
    }
    if(!keepsake)keepsake=pocketWatch();
    const {frame,spring,hour,minute}=keepsake,{age}=beg,palm=left.root;
    frame.visible=true;
    frame.position.set(-.036,-.061,.009).applyQuaternion(palm.quaternion).add(palm.position);
    frame.rotation.set(-.29-.21*(1-range(age,.42,1.26)),.26+.067*sin(age*3),
       .096-.17*range(age,.22,1.1)+.032*sin(age*5),'YXZ');
    hour.rotation.z=1.178-time*tau/43200;
    minute.rotation.z=PI/2-time*tau/3600;
    spring.rotation.z=.83*sin(age*PI*6)
  }
  const coin=group(right.root,'指间的碎银');
  bead(coin,silver,0,0,0,.017,.012,.023);
  bead(coin,silver,.004,.004,.01,.013,.009,.014);
  bake(coin);
  const dressing=group(right.root,'掌中的棉布');
  const linen=mat(0xe6d9b7,.93),stitch=mat(0x866c46,.85);
  pin(dressing,linen,[-.038,0,0],[.038,0,0],.036,.035,28);
  for(const x of [-1,1]){
    // Spiral on the cut edge, with a loose end tucked under the thread.
    const edge=[];
    for(let i=0;i<=46;i++){
      const phase=i*.424,r=.004+i*.00066;
      edge.push([x*.0384,r*cos(phase),r*sin(phase)])
    }
    wire(dressing,stitch,edge,.00116);
    pin(dressing,pearl,[.038*x,0,0],[.039*x,0,0],.006,.006)
  }
  box(dressing,linen,0,-.021,.031,.073,.047,.004,.195);
  pin(dressing,cloth,[-.011,0,0],[.01,0,0],.037,.038,24);
  bead(dressing,stitch,.002,.019,.033,.009,.009,.008);
  bake(dressing);
  // The loose edge stays on the moving spool. Its other end lies on
  // the tongue framed by the garden camera during this gesture.
  function linenStrip(){
    const verts=[],indices=[],tint=[],last=14;
    for(let i=0;i<=last;i++){
      for(let j=0;j<4;j++){
        verts.push(0,0,0);
        tint.push(...(j===0||j===3?[.36,.19,.081]:[.86,.75,.51]));
        if(i&&j){const k=i*4+j;indices.push(k-5,k-4,k,k,k-1,k-5)}
      }
    }
    const geo=new T.BufferGeometry(),attr=new T.Float32BufferAttribute(verts,3);
    attr.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position',attr);geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));geo.setIndex(indices);
    const strip=mesh(actor,geo,use(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
    strip.frustumCulled=false;
    const end=V();
    return (action,slim)=>{
      strip.visible=action?.job==='bell'&&action.work>.21&&action.work<.855;
      if(!strip.visible)return;
      const {work}=action,pull=range(work,.21,.32)*(1-range(work,.76,.855));
      end.copy(dressing.position).applyQuaternion(right.root.quaternion).add(right.root.position);
      const drop=(.096-.072*pull)*(1-.16*slim),from=.027+.011*sin(12.52*work);
      for(let i=0;i<=last;i++){
        const a=i/last,c=sin(PI*a),tilt=cos(4*a+6*work);
        const x=mix(from,end.x,a),y=mix(.063-.072*work,end.y,a)-drop*c;
        const z=mix(-.651-.115*slim,end.z,a)+c*.037;
        for(let j=0;j<4;j++){
          const d=(j===0?-1:j===1?-.79:j===2?.79:1)*pull*.019;
          attr.setXYZ(4*i+j,x+.18*d*tilt,y+d,z+.58*d*tilt)
        }
      }
      attr.needsUpdate=true
    }
  }
  let windLinen,sleeveStrip;
  // A second pair of articulated hands wraps in from the edge of the
  // frame. Sleeves run to the elbow behind the viewer's shoulder.
  // Borrow the sheet that was just caught. Its geometry and print still
  // belong to the encounter and must not enter the view-model disposal list.
  let heldPage=null,reading=0,atPeace=0;
  function foldPage(sheet,side,age,slim){
    if(!heldPage||heldPage.geometry!==sheet.geometry){
      heldPage?.removeFromParent();
      heldPage=sheet.clone();actor.add(heldPage)
    }
    const pull=range(age,0,.31),away=range(age,.68,1.15);
    heldPage.visible=true;
    heldPage.position.set(side*(.128+.215*(1-pull)-away*.10)*(1-.39*slim),-.084+.034*pull-.28*away-.05*slim,-.536-.35*(1-pull)+.201*away);
    heldPage.rotation.set(-.22-.35*away,side*(-.49+.36*pull),side*(.31-.66*away+.18*sin(age*8)),'YXZ');
    heldPage.scale.setScalar(.315-.069*slim)
  }
  const brocade=use(new T.MeshStandardMaterial({color:0xa87426,roughness:.79}));
  function guestHand(side){
    const palm=group(actor,side<0?'咸丰 · 左手':'咸丰 · 右手'),q=new T.Quaternion();
    const fingers=new T.Mesh(BDA(side<0?1:0),handFinish(q));palm.add(fingers);
    const silk=group(actor,'绣金袖口');
    profile(silk,brocade,[[0,0,.101],[.11,0,.098],[.24,0,.073],[.28,0,.069],[.29,0,.062]],32,.018);
    profile(silk,darkGold,[[.239,0,.073],[.248,0,.075],[.257,0,.072]],32);
    profile(silk,pearl,[[.288,0,.059],[.309,0,.043],[.32,0,.035]],32);
    const axis=V(),elbow=V(),inv=new T.Quaternion();
    function pose(state,ride,load,slim,S,pick){
      palm.visible=silk.visible=!!state&&(ride||state.armSide===side&&(state.support||state.corner));
      if(!palm.visible)return;
      const a=state,k=a.clasp,reach=+(a.reaching&&side<0),point=max(0,side*a.point)*(1-S);
      const x=side*(.162-.062*k+.122*a.slack+.037*reach+.066*point-.087*load);
      const y=-.242+.052*k-.078*a.slack+.146*point+.172*reach+.12*load+a.cough*.22-.055*S;
      palm.position.set(x*(1-.28*slim)+a.tremor,y*(1+.31*slim),-.415-.125*point-.118*load);
      palm.rotation.set(-1.27+.49*point-.28*reach,PI+side*(1.11-.79*point),-side*.93,'ZYX');
      fingers.morphTargetInfluences[4]=max(.08,.38+.5*k-.72*point-.23*load);
      if(ride&&a.guard){
        // Hold the opposite wrist across the saddle. The other arm
        // stays wrapped around the rider, below the camera.
        if(side===(a.side||1)){palm.visible=silk.visible=false;return}
        const shift=a.side*(.109-.079*slim);
        palm.position.set(side*.078+shift,-.174-.06*slim-.027*a.strain,-.512-.1*slim);
        palm.rotation.set(1.849,-side*1.101,side*2.627,'ZYX');
        fingers.morphTargetInfluences[4]=.54+.34*k
      }
      if(ride&&a.sliding&&side<0){
        const reach=min(1,a.sliding/.47);
        palm.position.set(-.152+.062*slim,-.183+.116*reach-.05*slim,-.448-.044*slim);
        palm.rotation.set(-1.69+.67*reach,PI-.68,.67,'ZYX');
        fingers.morphTargetInfluences[4]=.14+.12*(1-reach)
      }
      if(pick?.side===side){
        const age=pick.age,t=windowed(age,0,.15,.84,1.2);
        const close=range(age,.11,.27);
        palm.position.lerp(axis.set(side*(.194-.037*close)*(1-.4*slim),-.13-.043*slim-.22*range(age,.68,1.13),-.473),t);
        palm.rotation.set(-1.27+.66*t,PI+side*(1.11-.78*t),-side*.93,'ZYX');
        fingers.morphTargetInfluences[4]=mix(fingers.morphTargetInfluences[4],.13+.38*close,t)
      }
      if(ride&&side>0&&load){
        axis.set(.086,-.106,-pistol.end+.15).applyQuaternion(weaponMount.quaternion).add(weaponMount.position);
        palm.position.lerp(axis,load)
      }
      if(ride&&side<0&&load&&!a.sliding){
        palm.position.lerp(left.root.position,load);
        palm.quaternion.slerp(left.root.quaternion,load);
        fingers.morphTargetInfluences[4]=mix(fingers.morphTargetInfluences[4],left.root.children[0].morphTargetInfluences[4],load)
      }
      elbow.set(side*.43,-.28+.061*point,.018);
      axis.subVectors(palm.position,elbow);
      const distance=axis.length();silk.quaternion.setFromUnitVectors(downBarrel,axis.normalize());
      silk.scale.set(.84,.84,distance/.317);silk.position.copy(elbow);
      q.setFromUnitVectors(Y,axis.negate().applyQuaternion(inv.copy(palm.quaternion).invert()))
    }
    return pose
  }
  const passengerHands=[guestHand(-1),guestHand(1)];
  const loadingTip=V(),loadOrigin=V();
  const lead=group(weaponMount,"铅丸");
  bead(lead,blued,0,0,0,.0118);
  bead(lead,silver,0,.004,.003,.009);
  const grains=group(weaponMount,"散药");
  for(let i=0;i<9;i++)bead(grains,black,0,0,0,.00163);
  const capTool=group(weaponMount,"火帽");
  pin(capTool,brass,[0,0,0],[0,.017,0],.0072,.0082);
  pin(capTool,gold,[0,.016,0],[0,.019,0],.009);
  bake(capTool);
  const measure=group(weaponMount,"药匙");
  bead(measure,darkGold,0,0,0,.016,.006,.012);
  bead(measure,black,0,.004,0,.011,.003,.009);
  pin(measure,brass,[-.01,0,0],[-.065,0,0],.0036);
  bake(measure);
  const rod=group(weaponMount,"通条");
  pin(rod,iron,[0,0,0],[0,0,-.54],.0036);
  pin(rod,brass,[0,0,-.52],[0,0,-.55],.007);
  bake(rod);rod.visible=false;
  const paper=group(weaponMount,"纸包药子");
  pin(paper,pearl,[0,0,-.043],[0,0,.045],.0108,.0103);
  pin(paper,brass,[0,0,.034],[0,0,.046],.011,.0102);
  bead(paper,blued,0,0,.046,.0101,.0101,.0058);
  pin(paper,cord,[0,0,-.042],[0,0,-.035],.0112);
  for(let k of [-.031,.03])pin(paper,darkGold,[0,0,k],[0,0,k+.0014],.0111);
  wire(paper,darkGold,[[-.01,0,-.042],[-.0103,-.002,-.023],[-.0102,-.004,.033]],.00043);
  bake(paper);paper.visible=false;
  const tied=group(paper,"快装 · 两股红绳");
  for(const z of [-.024,-.016])pin(tied,cord,[0,0,z],[0,0,z+.006],.0117);
  pin(tied,gold,[0,0,-.009],[0,0,-.007],.0117);
  wire(tied,cord,[[-.009,.006,-.019],[-.017,.01,-.024],[-.018,.009,-.011],[-.009,.006,-.019],[-.014,.011,.002]],.0017);
  bake(tied);tied.visible=false;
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
  // Inertial clouds belong to the garden, not to the viewer's eyes.
  // Two rapid, single-shot discharges can overlap when changing weapons.
  const clouds=[],haze=group(field||scene,'铳口 · 白烟');
  let serial=0;
  function discharge(from,to,short,at){
    haze.visible=true;
    const slot=serial++%2;
    const c=clouds[slot]??={from:V(),axis:V(),side:V(),
      lobes:Array.from({length:6},()=>sprite(haze,fog,false))};
    c.at=at;c.from.copy(from);c.axis.subVectors(to,from).normalize();
    c.side.crossVectors(c.axis,Y).normalize();
    c.gust=sin(serial*2.399963);c.size=short?.77:1;
    for(const b of c.lobes)b.visible=false
  }
  function clearSmoke(){
    for(const c of clouds){
      c.at=null;for(const b of c.lobes)b.visible=false
    }
  }
  function driftSmoke(now){
    for(const c of clouds){
      if(c.at==null)continue;
      const age=now-c.at,{size,gust}=c;
      for(let i=0;i<c.lobes.length;i++){
        const puff=c.lobes[i],t=age-.013*i,life=1.58-.017*i;
        puff.visible=t>=0&&t<life;
        if(!puff.visible)continue;
        const jet=1-Math.exp(-t*13),a=i*2.24+gust*.34;
        // The primer flares beside the stock. The heavy plume first
        // rolls out of the muzzle, then curls off the line of fire.
        // Dilute as it expands. Six opaque billboards used to turn the
        // whole sight white just as the hit reaction played.
        const roll=1-Math.exp(-4.3*t);
        puff.position.copy(c.from).addScaledVector(c.axis,jet*size*(.76+(5-i)*.139));
        puff.position.addScaledVector(c.side,size*(jet*.076*cos(a)+(i%2?1:-1)*roll*(.286+.11*cos(a*2.67))));
        puff.position.x-=(.247-.154*gust)*t;
        puff.position.y+=size*(jet*(.048+.057*sin(a))+roll*(.246+.081*cos(a*1.41)))+.331*t;
        const radius=size*(.105+sqrt(t)*(.68+.11*cos(a))+.126*jet);
        puff.scale.set(radius*(1.14+.181*sin(a)),radius,1);puff.material.rotation=a+t*(1.43*cos(a)-.18);
        puff.material.opacity=(options.flash===0?.19:.39)*(.88+.12*cos(a*3.65))*windowed(t,.001,.033,.42,life)/(1+3.8*t);
        puff.material.color.setRGB(.82,.814,.785)
      }
      if(age>=1.58)c.at=null
    }
  }
  const emberGeo=use(new T.BufferGeometry()),sparkCount=16;
  const emberPos=new T.Float32BufferAttribute(new Float32Array(sparkCount*9),3);
  const emberTint=new T.Float32BufferAttribute(new Float32Array(sparkCount*9),3);
  emberGeo.setAttribute("position",emberPos);emberGeo.setAttribute("color",emberTint);
  const emberMat=use(new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexColors:true,toneMapped:false,side:T.DoubleSide}));
  emberMat.forceSinglePass=true;
  const ember=mesh(scene,emberGeo,emberMat);ember.frustumCulled=false;
  const plume=V();
  let lastFire=0,plumeTime=10,previous,draw=1,spin=0;
  function particles(gun,age,newShot,aim){
    const k=options.flash===0?0:1-range(age,.012,.074),size=gun.pistol?.733:1;
    if(newShot)spin=(spin+2.39996323)%tau;
    fireball.visible=k>.005;fireball.material.opacity=k;
    fireball.position.set(0,-.037,-gun.end-.057);fireball.material.rotation=spin+age*9;
    fireball.scale.setScalar(.634*size*(.87+.25*range(age,0,.04)));
    primer.visible=k>.02;primer.position.set(.036,-.018,-gun.c-.046);
    primer.scale.setScalar(.067*(.7+k*.33));primer.material.opacity=k*.71;
    flash.position.set(.012,.035,-gun.end+.189);flash.intensity=.892*k*size;
    if(newShot){
      plume.copy(fireball.position).applyQuaternion(weaponMount.quaternion).add(weaponMount.position);
    }
    ember.visible=options.flash!==0&&age<.225;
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
  }
  // Keep the bead still while the cheek comes off the stock. Pivot at
  // the brass insert, not at the shoulder. Both hands solve afterwards.
  const fixedBead=V(),movedBead=V();
  let cheek=0,cheekHold=0;
  function seeForeEnd(gun,amount){
    const bead=sightHeight(false)-.008;
    const mount=weaponMount;
    fixedBead.set(0,bead,-gun.front).applyQuaternion(mount.quaternion);
    mount.rotation.y+=.079*amount;
    mount.rotation.x+=.088*amount;
    mount.rotation.z+=.307*amount;
    movedBead.set(0,bead,-gun.front).applyQuaternion(mount.quaternion);
    mount.position.add(fixedBead.sub(movedBead))
  }
  const baseIron=V(),movedIron=V();
  function render(renderer,{packetSign=0,toss=null,frontSight=null,dt=.016,time=0,move=0,ride=false,duck=0,weapon="rifle",aim=0,pitch=0,fire=0,reload=0,raise=1,dodge=0,bash=0,parry=0,elapsedShot,confirm=0,improved=false,stockOwner=null,fray=false,exchanged=false,escort=null,beg=null,holster=false,folio=null,watching=false,peekIron=false,lowered=false,wall=null,present=null,belt=0}={}){
    const gun=weapon==="pistol"?pistol:improved?fieldGun():rifle;
    if(gun.pistol)improved=false;
    if(previous&&previous!==gun)draw=0;
    previous=gun;draw=min(1,draw+dt*4.45);
    pistol.root.visible=gun===pistol;rifle.root.visible=gun===rifle;
    if(service)service.root.visible=gun===service;
    if(gun===service)gun.mark(stockOwner);
    if(gun===service&&fray&&!gunTie)gunTie=riderFray(T,service.root,use,true);
    if(gunTie)gunTie(gun===service&&fray,time,move,fire,pitch,reload);
    gripMarks(gun===pistol&&!!exchanged);
    const W=renderer.getSize(screen);eye.aspect=W.x/max(1,W.y);
    const slim=1-range(eye.aspect,.55,1.46);
    // Bring the stock up empty-handed when returning to a half load.
    // Moving the reload clock through earlier beats would show the
    // old ball and paper in the fingers for a second time.
    const load=raise*windowed(reload,0,.19,.8,1),ready=1-load;
    const S=smooth(aim)*ready,free=1-S,walk=sin(time*(ride?9.1:7.8)),k=move*(ride?1.23:1);
    eye.fov=54+slim*16+3*S;eye.updateProjectionMatrix();
    // Rotate the wrists, sights and stock together about the eye.
    // Convert the displacement with this lens, not the field lens.
    if(frontSight&&(frontSight.x||frontSight.y)&&!holster){
       const f=eye.projectionMatrix.elements;
       baseIron.set(0,.1/f[5],-1).normalize();
       movedIron.set(frontSight.x/f[0],(.1+frontSight.y)/f[5],-1).normalize();
       actor.quaternion.setFromUnitVectors(baseIron,movedIron)
    }else actor.quaternion.identity();
    const sway=options.bob===0?0:(.0044*sin(time*1.98)+.016*k*walk)*(1-S);
    const bob=options.bob===0?0:(.003*sin(time*1.79)+.012*k*cos(time*(ride?9.1:15.6)))*(1-S);
    const rise=1-smooth(wall??present??draw);
    // A coarse render step may skip the entire muzzle flash. Show its
    // peak once, then resume with game time. Smoke persists outdoors.
    const newShot=elapsedShot!=null?elapsedShot<plumeTime-.001:fire>lastFire+.03;
    plumeTime=elapsedShot??(newShot?0:plumeTime+dt);lastFire=fire;
    const age=newShot&&plumeTime<.147?min(.024,plumeTime):plumeTime;
    const snap=windowed(age,0,.014,.021,.051);
    const rebound=windowed(age,.084,.159,.172,.305);
    const recock=windowed(age,gun.pistol?.052:.169,gun.pistol?.202:.321,gun.pistol?.226:.356,gun.pistol?.278:.433);
    const capping=raise*windowed(reload,.705,.795,.811,.852);
    // First the primer fires on-axis, then the shoulder takes the impulse.
    // A longer recovery stroke lowers the sights to clear the impact area.
    const kick=windowed(age,.007,.047,.054,gun.pistol?.199:.181);
    const stroke=windowed(age,.065,gun.pistol?.175:.222,gun.pistol?.186:.318,gun.pistol?.364:.64);
    const reset=windowed(age,.55,.657,.678,.774)*(gun.pistol?0:1);
    const lift=4*S*free*(1-load);
    const carry=raise*windowed(reload,.136,.275,.38,.537);
    const reseat=raise*windowed(reload,.409,.61,.66,.787);
    const swingIn=raise*windowed(reload,.714,.839,.854,.991);
    // Set the stock down in the crook of the arm to prime the pan.
    const rest=.042*raise*windowed(reload,.733,.796,.837,.928);
    const landing=.008*reseat+.013*swingIn+rest;
    const sightLine=Math.atan(.1*Math.tan(eye.fov*PI/360));
    const drift=free*(gun.pistol?.178:.151)*(1-.37*slim);
    const slide=free*(gun.pistol?-.136:-.132)+.064*load-.007*raise*windowed(reload,.376,.45,.543,.738);
    const offset=.066*slim+.064+(gun.pistol?.181:.264)*S;
    weaponMount.position.set(drift+sway+.021*load+.014*carry+.009*reseat-.019*swingIn-.009*lift+.012*kick+.057*S*stroke-.009*rebound+.007*capping,
      slide+bob+S*(offset*Math.tan(sightLine)-sightHeight(gun.pistol)/Math.cos(sightLine))-.285*rise-.107*dodge+.008*kick-.047*S*stroke-landing-.004*recock-.008*capping-.022*free*min(.8,abs(pitch)),
      -offset+(gun.pistol?.052:.046)*kick+.004*snap-.009*rebound-.163*load+.039*reseat-.092*free-.025*S*stroke);
    weaponMount.rotation.set(
      mix(.086,sightLine,S)+.007*free*walk*k+(gun.pistol?.157:.093)*kick-.011*rebound+.062*load+.043*carry+.022*reseat-.027*swingIn-.27*rise-(gun.pistol?.044:.105)*stroke+.004*reset,
      free*(gun.pistol?.187:.132)*(1-.41*slim)+.009*free*k*walk+.405*load+.076*raise*windowed(reload,.2,.33,.42,.517)+.014*kick-.044*stroke-.012*rebound,
      (gun.pistol?.091:.036)*free+.027*k*free*walk-.175*load-.091*raise*windowed(reload,.18,.294,.424,.633)+.22*dodge+.16*rise+.064*lift-.052*kick-.157*stroke+.032*recock-.023*capping+.008*reset,"YXZ");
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
    // Pivot around the mouth of the barrel. Simply sliding a level
    // stock toward the player puts the camera through the gun.
    const arc=windowed(reload,.012,.115,.708,.816),muzzle=raise*arc;
    if(muzzle>0){
      weaponMount.rotation.x=mix(weaponMount.rotation.x,1.06+.029*reseat,muzzle);
      weaponMount.rotation.y=mix(weaponMount.rotation.y,1.04-.065*slim+.036*carry,muzzle);
      weaponMount.rotation.z=mix(weaponMount.rotation.z,-.18,muzzle);
      loadingTip.set(0,-.037,-gun.end).applyQuaternion(weaponMount.quaternion);
      // Keep the loose cartridge below the line of sight. Tip, left
      // wrist, rod and ball still share the same moving barrel frame.
      // The extra hand span leaves room to withdraw the longer ramrod.
      const lower=.089+.027*windowed(reload,.443,.528,.708,.79);
      loadOrigin.set(.036+.018*carry+.01*reseat+sway,-.051-.025*reseat-lower+bob,-.549-.113*slim-.019*carry);
      // Draw the butt down as the barrel starts to swing up. A straight
      // wrist path throws the tip through the sight twice on a wide screen.
      const settle=raise*(1-(1-arc)**3);
      loadOrigin.sub(loadingTip);
      const y=mix(weaponMount.position.y,loadOrigin.y,settle);
      weaponMount.position.lerp(loadOrigin,muzzle);
      weaponMount.position.y=y
    }
    weaponMount.rotation.z+=.376*block+.245*wind-.204*swing;
    gun.lever.rotation.x=.739-.952*(1-range(age,gun.pistol?.071:.139,gun.pistol?.229:.378))
      +.09*recock+.108*windowed(age,.008,.02,.024,.056)-.561*raise*windowed(reload,.55,.71,.78,.9);
    gun.cap.rotation.z=-1.41*raise*windowed(reload,.725,.805,.895,.95);
    gun.trigger.rotation.x=.39*(1-range(age,.071,.19));

    // At the south wall he holds the muzzle up and clear of the
    // men passing him. There is no target to hit in this scene.
    if(wall!=null){
      weaponMount.position.y+=.054;weaponMount.rotation.y-=.364-.15*slim;
      weaponMount.rotation.x+=gun.pistol?.38:.31;
    }
    // While reading a flag, look over the breech. Release the sight
    // before shooting. The aim ray and the ordinary firing stance stay put.
    reading+=((watching?1:0)-reading)*(1-Math.exp(-dt*17));
    if(S>0)weaponMount.position.y-=.048*S*reading;
    // A hip shot can be fired straight out of the relaxed pose.
    // Return the rendered muzzle on the actual firing frame.
    if(fire>0||elapsedShot<.14)atPeace=0;
    else atPeace+=((lowered?1:0)-atPeace)*(1-Math.exp(-dt*(lowered?6:13)));
    if(atPeace>.001){
      const t=atPeace*free*ready;
      weaponMount.position.y-=.106*t;weaponMount.rotation.x-=.39*t;
      weaponMount.rotation.y+=.14*t
    }
    const inspect=peekIron&&S>.93&&!watching&&!ride&&!gun.pistol&&!holster&&!beg&&
       !toss&&reload===0&&raise>.98&&!bash&&!parry&&abs(move)<.13&&age>.38;
    // Passing over a barrel on the way to a coat must not jerk the arms.
    // This only changes the hands drawn over the view, never the field
    // camera, the shot path or the time at which the trigger is read.
    const span=min(.075,max(0,dt));
    cheekHold=inspect?min(.16,cheekHold+span):0;
    if(holster||gun.pistol||ride||S<.04){cheek=cheekHold=0}
    else cheek+=((cheekHold>=.11?1:0)-cheek)*(1-Math.exp(-span*(inspect?13:22)));
    if(cheek>.001)seeForeEnd(gun,smooth(cheek)*S*ready);
    if(toss&&!beg){
       weaponMount.position.y-=.126*toss.weight;
       weaponMount.rotation.x-=.41*toss.weight;
       weaponMount.rotation.y-=.16*toss.weight
    }
    const binding=beg?.job==='bind';
    if(!binding)winding?.hide();
    takeIron(beg,slim,bob);
    drape(beg);drawTail(beg);
    left.update(gun,reload,bob,load,beg||toss,slim,improved,raise);right.update(gun,reload,bob,load,beg,slim,improved,1,belt);
    thread.visible=packetSign===1;
    tied.visible=packetSign===2&&paper.visible;
    if(beg?.job==='sleeve'){
       sleeveStrip??=GardenKnocker.ribbon(T,actor,use);
       sleeveStrip.pull(left.root,right.root,beg.work)
    }else sleeveStrip?.hide();
    receiveWatch(beg,time);takeBraid(beg);holdChina(beg);
    weaponMount.visible=!holster;
    coin.visible=beg?.sign===1&&!beg.band&&beg.age<1.14;
    const knot=beg?.job==='bell'&&beg.work<.84;
    dressing.visible=binding&&beg.work<.962||knot||beg?.sign===1&&beg.band&&beg.age<.79;
    if(dressing.visible){
      const width=binding?1-.88*range(beg.work,.16,.946):knot?1-.61*range(beg.work,.28,.83):1;
      dressing.position.set(.057,-.071,.005);
      dressing.scale.set(binding?.93:1,width,width);
      dressing.rotation.z=binding?.99:0
    }
    if(knot&&!windLinen)windLinen=linenStrip();
    if(windLinen)windLinen(beg,slim);
    if(coin.visible)coin.position.set(.044,-.059,.007);
    const brace=beg?.job==='gate'||beg?.job==='sniff'||beg?.job==='reply'?-1:beg?.job==='haul'?beg.side:beg?.job==='guard'?(beg.side||1):0;
    right.root.visible=right.sleeve.visible=brace>=0&&(!!beg||!holster);
    left.root.visible=left.sleeve.visible=brace<=0&&(!!beg||!holster&&!(ride&&escort&&gun.pistol&&reload>0));
    if(heldPage)heldPage.visible=false;
    const pick=escort&&ride&&folio&&time-folio.at<1.2&&S<.12&&!load&&!escort.guard?{age:time-folio.at,side:folio.side}:null;
    if(pick)foldPage(folio.sheet,pick.side,pick.age,slim);
    else if(heldPage){heldPage.removeFromParent();heldPage=null}
    // While Shunzi has both arms raised the passenger is still
    // holding his belt, below the lower edge of this close view.
    for(const grip of passengerHands)grip(binding||beg?.job==='reins'||beg?.job==='haul'?null:escort,ride,gun.pistol?load:0,slim,S,pick);
    particles(gun,age,newShot,S);
    const clear=renderer.autoClear;
    try{
      renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,eye);
    }finally{renderer.autoClear=clear}
  }
  function dispose(){haze.removeFromParent();for(let resource of objects)resource.dispose();objects.clear();scene.clear()}
  // Compile both guns, hands, flash and embers without advancing a pose,
  // consuming ammunition or painting a gun on the chapter page.
  function prepare(renderer){renderer.compile(scene,eye)}
  return {render,gather,haul,dispose,clearSmoke,discharge,driftSmoke,prepare};
}

// The two wrist targets and the roll use the same local axes as the
// coat. Leave the arm rig in its normal state on interruption.
function makeWoundedArm(T,actor,linen){
 const data=actor.g.userData,wrist=new T.Vector3(),elbow=wrist.clone(),roll=wrist.clone();
 let fold=0;
 function dressing(i,arm,pole){
   const left=i>0;
   const target=left?wrist:roll;
   arm.wrist.lerp(target,fold);
   pole.set(.76*i,-.59,-.49)
 }
 function draw(time,pose){
   const action=time/3;fold=Math.min(1,action*8);
   const pull=Math.sin(Math.max(0,action-.78)*Math.PI/.22);
   wrist.set(-.018,1.118+.066*pull,.30);
   elbow.set(.34,.999,.134);
   roll.copy(linen.wrap(wrist,elbow,action,.091));
   roll.y+=.045;roll.x-=.073;
   const old=data.storyHold;
   data.storyHold=dressing;
   try{pose()}finally{data.storyHold=old}
 }
 return {draw,hide:linen.hide}
}
