// Optimise the existing British Tripo mesh once. Both LODs share
// position/skin attributes, and each soldier keeps his own expression uniforms.
function prepareRedcoatFace(T,art,mesh,index,keep) {
 const {min,max,sin,abs}=Math
 const s=u=>(u=max(0,min(1,u)),u*u*(3-2*u))
 if(!art.hasChinCorrection){
   const detail=art.g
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

   SI.needsUpdate=SW.needsUpdate=true
   art.hasChinCorrection=true
 }
 const flesh=mesh.material=keep(mesh.material.clone())
 flesh.normalScale.set(.88,.88)
 const pulse={value:new T.Vector4(0,0,0,0)}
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

 // Phase is advanced by the campaign. The cadence varies between soldiers.
 // The face responds to the same flinch and fall envelope as the limbs.
 return function face(phase,run,kick,fall,draw,thrust,stun,reaction) {
  const sec=phase/9.15, gap=2.68+.84*(.5+.5*sin(index*4.391))
  const q=(sec+.82+index*.77)%gap, f=reaction?.flinch||0
  const blink=s(q/.062)*(1-s((q-.073)/.091))
  const lid=s((fall-.065)/.58), alert=min(1,.5*run+.44*draw+.84*thrust)
  const wince=min(1,max(f,kick*.84,stun*.65))
  const jaw=.068+.8*(reaction?.callJaw||0)+.101*(.5+.5*sin(4.8*sec+index*1.618))+.12*run+.31*draw+.73*thrust+.56*wince
  pulse.value.set(min(1,.067+.933*max(blink,lid,wince)),(.23+.59*alert+.17*wince)*(1-lid),min(1,jaw)*(1-.75*lid),0)
 }
}

// 英法两军独立的美术资源。共享高低模、纹理和材质，每一名士兵单独解算关节。
// 约定 +Z 向前，+Y 向上。武器与双臂分别运动，枪口火光从实际枪管末端发出。
// The lower leg and the cap can project outside the simple standing
// silhouette during a turn or a kneeling reload. A line can pass through
// the gap below a raised knee, too. Work in two axes across the actual
// sight and keep the depth of the first front face it enters.
// One scratch buffer is shared by both files and both levels of detail.
function gardenUniformRay(T){
  const right=new T.Vector3(),up=new T.Vector3(),ray=new T.Matrix4(),pose=new T.Matrix4();
  let projected=new Float64Array(0),bones=new Float64Array(0);
  return (mesh,eye,dir,out)=>{
    if(!mesh.visible||!mesh.parent?.visible)return false;
    const g=mesh.geometry,index=g.index.array,attrs=g.attributes,p=attrs.position.array,
       skin=attrs.skinIndex.array,weights=attrs.skinWeight.array;
    const rig=mesh.skeleton,parts=rig.bones.length;
    if(projected.length<p.length)projected=new Float64Array(p.length);
    if(bones.length<parts*16)bones=new Float64Array(parts*16);
    if(Math.abs(dir.y)<.99)right.set(dir.z,0,-dir.x).normalize();
    else right.set(0,-dir.z,dir.y).normalize();
    up.crossVectors(dir,right);
    ray.set(right.x,right.y,right.z,-right.dot(eye),
            up.x,up.y,up.z,-up.dot(eye),
            dir.x,dir.y,dir.z,-dir.dot(eye),0,0,0,1);
    mesh.updateWorldMatrix(true,true);
    for(let i=0;i<parts;i++){
       pose.multiplyMatrices(ray,rig.bones[i].matrixWorld)
           .multiply(rig.boneInverses[i]).multiply(mesh.bindMatrix).toArray(bones,i*16)
    }
    // These rigs have four unsigned-byte influences per vertex, summing
    // to 255. Delay that one common division until the depth test.
    const points=projected,b=bones;
    for(let i=0,j=0;i<p.length;i+=3,j+=4){
       const x=p[i],y=p[i+1],z=p[i+2];
       let a=0,h=0,d=0;
       for(let l=j;l<j+4;l++){
          const w=weights[l];
          if(!w)continue;
          const k=skin[l]*16;
          a+=w*(x*b[k]+y*b[k+4]+z*b[k+8]+b[k+12]);
          h+=w*(x*b[k+1]+y*b[k+5]+z*b[k+9]+b[k+13]);
          d+=w*(x*b[k+2]+y*b[k+6]+z*b[k+10]+b[k+14])
       }
       points[i]=a;points[i+1]=h;points[i+2]=d
    }
    let best=Infinity;
    for(let i=0;i<index.length;i+=3){
       const a=index[i]*3,c=index[i+1]*3,d=index[i+2]*3;
       const ax=points[a],cx=points[c],dx=points[d];
       if(ax<0&&cx<0&&dx<0||ax>0&&cx>0&&dx>0)continue;
       const ay=points[a+1],cy=points[c+1],dy=points[d+1];
       const u=dx*cy-cx*dy,v=ax*dy-dx*ay,w=cx*ay-ax*cy;
       if(u<0||v<0||w<0)continue;
       const area=u+v+w;
       if(area<1e-10)continue;
       const depth=(u*points[a+2]+v*points[c+2]+w*points[d+2])/area;
       if(depth>0&&depth<best)best=depth
    }
    if(!Number.isFinite(best))return false;
    out.copy(eye).addScaledVector(dir,best/255);
    return true
  }
}

function makeInfantry(T,buffer,{keep,dismantle,rifle,muzzleOf,onReady}){
  const uniformRay=gardenUniformRay(T);
  const U=new DataView(buffer),jsonSize=U.getUint32(12,true),base=jsonSize+28;
  if(U.getUint32(0,true)!==0x46546c67||U.getUint32(4,true)!==2)throw Error('infantry.glb');
  const glb=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonSize)));
  const {sin,cos,sqrt,min,max,abs}=Math,vector=(...p)=>new T.Vector3(...p),loader=new T.TextureLoader();
  const urls=new Set(),release=url=>{urls.delete(url);URL.revokeObjectURL(url)};
  let pending=0,failed=false;
  dismantle.push(()=>{for(const url of urls)release(url)});
  function attribute(i){
    const a=glb.accessors[i],v=glb.bufferViews[a.bufferView];
    const A={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    const k={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
    return new T.BufferAttribute(new A(buffer,base+(v.byteOffset||0)+(a.byteOffset||0),a.count*k),k,!!a.normalized);
  }
  function texture(info,srgb=false){
    if(!info)return null;
    const img=glb.images[glb.textures[info.index].source],v=glb.bufferViews[img.bufferView];
    const blob=new Blob([new Uint8Array(buffer,base+(v.byteOffset||0),v.byteLength)],{type:img.mimeType});
    const url=URL.createObjectURL(blob);urls.add(url);pending++;
    const tex=keep(loader.load(url,()=>{
      release(url);if(!--pending&&!failed)onReady();
    },undefined,()=>{release(url);failed=true;console.warn('步兵材质载入失败',img.name)}));
    tex.flipY=false;tex.anisotropy=srgb?8:4;if(srgb)tex.colorSpace=T.SRGBColorSpace;
    return tex;
  }
  function prepare(src){
    const p=src.primitives[0],a=p.attributes;
    const mat=glb.materials[p.material],pbr=mat.pbrMetallicRoughness,orm=texture(pbr.metallicRoughnessTexture);
    const material=keep(new T.MeshStandardMaterial({
      map:texture(pbr.baseColorTexture,true),normalMap:texture(mat.normalTexture),roughnessMap:orm,metalnessMap:orm,
      roughness:orm?.91:.78,metalness:orm?.53:.035
    }));
    material.normalScale.set(.77,.77);
    const g=keep(new T.BufferGeometry());
    for(const [name,srcKey] of [['position','POSITION'],['normal','NORMAL'],['uv','TEXCOORD_0'],['skinIndex','JOINTS_0'],['skinWeight','WEIGHTS_0']]){
      g.setAttribute(name,attribute(a[srcKey]));
    }
    g.setIndex(attribute(p.indices));g.boundingSphere=new T.Sphere(vector(0,.86,0),1.68);
    const lite=keep(new T.BufferGeometry());
    for(const [key,value] of Object.entries(g.attributes))lite.setAttribute(key,value);
    lite.setIndex(attribute(src.extras.lite));lite.boundingSphere=g.boundingSphere;
    const joints=glb.skins[src.extras.skin].joints.map(j=>glb.nodes[j]);
    const rest=joints.map(j=>vector(...j.translation));
    if(rest.length!==17)throw Error('步兵骨架版本不符');
    return {g,lite,material,joints,rest,name:src.name,palm:src.extras.palm};
  }
  // Separate the dark walnut, sling, burnished metal and brass on the shared gun
  // mesh. A small grain/bump atlas costs one draw call for all parts of a rifle.
  let gunFinish;
  function longGun(parent){
    const gun=rifle(parent,false);
    if(!gunFinish){
      const geo=keep(gun.geometry.clone()),count=geo.attributes.position.count;
      const {position:p,color:c}=geo.attributes;
      const uv=new Float32Array(count*2),tmp=new T.Color();
      for(let j=0;j<count;j++){
        const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
        tmp.setRGB(c.getX(j),c.getY(j),c.getZ(j));
        const color=tmp.getHex();
        const wood=color===0x733e26,leather=color===0x673e25,bronze=color===0xae7742||color===0xe4b456;
        const strip=wood?0:leather?1:bronze?3:2;
        uv[j*2]=.014+z*.706;
        uv[j*2+1]=(strip+.51+Math.max(-.477,Math.min(.477,(y+.032)*2.27+x*2.13)))/4;
        if(wood)tmp.setHex(0x86472c);
        else if(leather)tmp.setHex(0x4f2d1c);
        else if(bronze)tmp.setHex(0xc9a16a);
        else if(color===0x4d5355)tmp.setHex(0x676d70);
        c.setXYZ(j,tmp.r,tmp.g,tmp.b);
      }
      geo.setAttribute('uv',new T.BufferAttribute(uv,2));
      const w=512,h=256,albedo=new Uint8Array(w*h*4),orm=new Uint8Array(w*h*4);
      let seed=1860;
      const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
      for(let i=0;i<w*h;i++){
        const x=i%w,y=(i/w)|0,strip=y>>6,grain=sin(y*2.18+1.33*sin(.052*x+.188*y)+2.08*sin(x*.027-.065*y));
        const mark=sin(y*.46+.82*sin(.036*x-.12*y)+1.56*sin(.025*x+.13*y));
        const noise=rnd(),wear=rnd()>.984?42:0;
        const k=strip===0?201+grain*18+mark*29+noise*9:strip===1?204+40*noise:191+noise*28+grain*13+6*mark+wear;
        albedo.set([k,k,k,255],i*4);
        orm.set([255,strip===0?132+noise*20:strip===1?177+noise*46:92+noise*29+mark*9+wear,strip<2?4:strip===2?143:177,255],i*4);
      }
      const map=a=>{
        const tex=keep(new T.DataTexture(a,w,h,T.RGBAFormat));tex.needsUpdate=true;
        tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
        return tex;
      };
      const grain=map(albedo),metal=map(orm);
      const mat=keep(new T.MeshStandardMaterial({map:grain,vertexColors:true,roughnessMap:metal,metalnessMap:metal,
        roughness:1,metalness:1,bumpMap:grain,bumpScale:.00034}));
      gunFinish={geo,mat};
    }
    gun.geometry=gunFinish.geo;gun.material=gunFinish.mat;
    return gun;
  }
  // The source meshes have a single rigid fist at each wrist. When
  // the weapon is offered, use a small cuff insert with a folded and
  // extended pose. It follows the existing IK and stays out of the
  // draw list while both hands are on the gun.
  const palms=new Map();
  function bareHand(side,french){
    const id=(french?'blue':'red')+side;
    if(!palms.has(id)){
       const faces=[],rgb=[],N=12,geometry=keep(new T.BufferGeometry());
       const tone=new T.Color(french?0xc38c75:0xd49778);
       function build(curl){
          const positions=[];
          // Ring centres and radii in millimetres in the frame of the
          // palm. Local +Z goes up the hand. +Y is the thumb side.
          function skin(rows){
             const axis=vector(),across=vector(),up=vector(),tangent=vector(0,1,0);
             for(let i=0;i<rows.length;i++){
                const a=rows[max(0,i-1)],b=rows[min(rows.length-1,i+1)];
                const [x,y,z,xr,yr,k=1]=rows[i];
                axis.set(-side*(b[0]-a[0]),b[1]-a[1],b[2]-a[2]).normalize();
                across.crossVectors(tangent,axis).normalize();up.crossVectors(axis,across);
                const base=positions.length/3;
                for(let j=0;j<N;j++){
                   const theta=j*2*Math.PI/N,u=cos(theta),v=sin(theta),p=xr*u,q=yr*v;
                   positions.push((-side*x+across.x*p+up.x*q)*.001,
                      (y+across.y*p+up.y*q)*.001,(z+across.z*p+up.z*q)*.001);
                   if(!curl){
                      const light=k*(.98-.047*u*side+.037*v);
                      rgb.push(tone.r*light,tone.g*light,tone.b*light);
                      const f=base+j,h=base+(j+1)%N;
                      if(i)faces.push(f-N,h-N,h,f-N,h,f)
                   }
                }
             }
          }
          // The palm overlaps the cuff and is wider at the knuckles.
          skin([[0,0,-22,8,14,.66],[0,0,-8,24,29,.71],[0,0,9,24,30,.78],
              [0,0,28,24,34,.94],[1,3,49,25,43],[0,2,68,22,46],
              [-1,2,83,19,43],[-1,2,90,13,38,.93],[-1,2,95,1,28,.82],[-1,2,95.1,.07,.07]]);
          // Each finger has its own three phalanges. Joints and pads
          // roll towards the palm as the grip starts to close.
          const digits=[[32,82,81,10.4,.205],[11,87,88,10.8,.053],
                        [-11,84,81,10.2,-.135],[-31,77,66,9,-.34]];
          for(let j=0;j<4;j++){
             let [y,z,len,r,fan]=digits[j],x=1;
             const finger=[[0,y*.88,z-14,4,5,.65],[x,y,z,r*1.17,r,.88]];
             const segments=[.493,.28,.227];
             for(let i=0;i<3;i++){
                const a=[.018,.098,.216][i]+curl*[.97,1.86,2.39][i]+j*.014,seg=len*segments[i];
                const dx=sin(a),dy=fan*(1-.79*curl),dz=cos(a);
                const start=r*(1-i*.086),end=start*.935;
                finger.push([x+dx*seg*.53,y+dy*seg*.53,z+dz*seg*.53,start,start*.91,.998]);
                x+=dx*seg;y+=dy*seg;z+=dz*seg;
                finger.push([x,y,z,end,end,i===2?.94:.89]);
                if(i<2)finger.push([x+dx*2.1,y+dy*2.1,z+dz*2.1,end*1.06,end*1.04,.982]);
                else{
                   finger.push([x+dx*4,y+dy*4,z+dz*4,end*.72,end*.76,.986]);
                   finger.push([x+dx*6,y+dy*6,z+dz*6,.08,.08])
                }
             }
             skin(finger)
          }
          skin([[4,11,16,9,12,.73],[11,22,31,20,22,.92],[15,34,47,17,19],
             [17+14*curl,48-7*curl,58,14,14],[19+20*curl,58-14*curl,68,12,13,.864],
             [20+25*curl,68-24*curl,81,12,11.8],[21+24*curl,77-31*curl,91,10,11],
             [21+23*curl,80-31*curl,96,7,7],[21+22*curl,82-31*curl,99,.1,.1]]);
          return new T.Float32BufferAttribute(positions,3)
       }
       geometry.setAttribute('position',build(0));geometry.setIndex(faces);
       geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
       geometry.morphAttributes.position=[build(1)];
       geometry.computeVertexNormals();
       palms.set(id,[geometry,keep(new T.MeshStandardMaterial({vertexColors:true,roughness:.86}))])
    }
    const hand=new T.Mesh(...palms.get(id));
    hand.name=(side>0?'左':'右')+'掌 · 放枪';
    hand.castShadow=hand.receiveShadow=true;return hand
  }
  // One sparse strip of real cloth on each sleeve. The detailed and
  // distant uniforms share vertex indices. Pick representatives only on
  // first use, at bind pose, then use the live skinned garment each time.
  function sleeveVertices(art){
    const points=art.g.attributes.position,choice=new Map();
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),side=x>0?5:8;
      const a=art.rest[side],b=art.rest[side+1],t=(x-a.x)/(b.x-a.x);
      if(t<-.22||t>1.04)continue;
      const y=points.getY(i)-(a.y+t*(b.y-a.y)),z=points.getZ(i)-(a.z+t*(b.z-a.z));
      const r=sqrt(y*y+z*z);
      if(r<.03||r>.174)continue;
      const row=Math.round(t*4),u=Math.atan2(z,y)*4/Math.PI,col=Math.round(u);
      const index=(x<0?64:0)+8*(row+1)+(col+8)%8;
      const cost=abs(t*4-row)+abs(u-col)+3*abs(r-.086);
      if(!choice.has(index)||choice.get(index).cost>cost)choice.set(index,{i,cost})
    }
    return Array.from(choice.values(),p=>p.i)
  }
  const library={};for(const m of glb.meshes)library[m.extras.code]=prepare(m);
  if(!library.fr||!library.uk)throw Error('步兵模型未同时加载');
  return function soldier(parent,french,index){
    const art=library[french?'fr':'uk'],{g,lite,material,joints,rest:R}=art;
    const mesh=new T.SkinnedMesh(g,material);
    const face=french?null:prepareRedcoatFace(T,art,mesh,index,keep);
    mesh.castShadow=mesh.receiveShadow=true;mesh.name=art.name;mesh.boundingSphere=g.boundingSphere.clone();
    const B=joints.map((j,i)=>{const b=new T.Bone();b.name=j.name;b.position.copy(R[i]);mesh.add(b);return b});
    mesh.bind(keep(new T.Skeleton(B)));parent.add(mesh);
    const barrel=longGun(parent),muzzle=muzzleOf(barrel);
    // The scarce close-up detail is concentrated on the face, collar, fingers and cuffs.
    // Choose LOD from the last visible camera, independently for each soldier.
    const cameraPosition=vector(),center=vector();
    mesh.onBeforeRender=(renderer,scene,cam)=>{
      cameraPosition.setFromMatrixPosition(cam.matrixWorld);center.setFromMatrixPosition(mesh.matrixWorld);
      const range=cam.isPerspectiveCamera?max(13,min(52,17*cam.projectionMatrix.elements[5])):24;
      mesh.geometry=center.distanceToSquared(cameraPosition)>range*range?lite:g;
    };
    const handDirs=[5,8].map((id,i)=>art.palm[i]?vector(...art.palm[i]).sub(R[id+2]).normalize():
                                    vector(i?-.29:.29,-.94,.13).normalize());
    const basis=new T.Matrix4(),sAxis=vector(),normal=vector();
    // Build an orthonormal frame from the long axis of a limb and its palm direction.
    function orient(q,axis,face){
      sAxis.crossVectors(face,axis).normalize();
      normal.crossVectors(axis,sAxis).normalize();
      q.setFromRotationMatrix(basis.makeBasis(sAxis,normal,axis));
      return q;
    }
    const thumb=vector(0,0,1);
    const origHand=handDirs.map(d=>orient(new T.Quaternion(),d,thumb).invert());
    const palmFrame=origHand.map(q=>q.clone().invert()),spread=[];
    function unfold(i,bone,value){
       if(value<=.081){
          if(spread[i]?.visible){spread[i].visible=false;bone.scale.setScalar(1)}
          return
       }
       if(!spread[i]){
          spread[i]=bareHand(i?-1:1,french);mesh.add(spread[i])
       }
       const hand=spread[i],k=min(1,max(0,(value-.081)/.31));
       hand.visible=true;
       hand.quaternion.copy(bone.quaternion).multiply(palmFrame[i]);hand.position.copy(bone.position);
       hand.morphTargetInfluences[0]=1-value;
       hand.scale.set(.67+.33*k,.77+.23*k,.36+.64*k);
       bone.scale.setScalar(1-.81*k)
    }
    const limb={};
    for(const n of [5,8,11,14]){
      const upper=R[n+1].clone().sub(R[n]),lower=R[n+2].clone().sub(R[n+1]);
      limb[n]={a:upper.length(),b:lower.length(),u:upper.normalize(),v:lower.normalize()};
    }
    // A torn end of the dressing, knotted over his cuff. Attach it
    // to the forearm, behind the wrist that changes scale as he opens
    // his hand. His pooled uniform must lose it on its next assignment.
    let knot;
    function tie(on){
       if(!on){if(knot)knot.visible=false;return}
       if(knot){knot.visible=true;return}
       const radius=french?.076:.069;
       knot=new T.Group();knot.name='手腕上的布结';
       knot.position.copy(limb[5].v).multiplyScalar(limb[5].b-.078);
       knot.quaternion.setFromUnitVectors(vector(0,1,0),limb[5].v);
       B[6].add(knot);
       const cloth=keep(new T.MeshStandardMaterial({color:0xeee5ca,roughness:.98}));
       const binding=keep(new T.MeshStandardMaterial({color:0x9e784a,roughness:.96}));
       function piece(g,m,x,y,z,a){
          const item=new T.Mesh(keep(g),m);
          item.position.set(x,y,z);item.rotation.z=a;item.receiveShadow=true;knot.add(item)
       }
       piece(new T.CylinderGeometry(radius-.002,radius,.08,14),cloth,0,0,0,.059);
       piece(new T.CylinderGeometry(radius+.0007,radius+.0009,.008,14),binding,0,-.016,0,.059);
       piece(new T.BoxGeometry(.031,.047,.021),cloth,.006,.001,radius-.004,-.77);
       piece(new T.BoxGeometry(.041,.018,.011),cloth,-.014,-.021,radius+.005,.65);
       piece(new T.BoxGeometry(.094,.027,.015),cloth,.033,-.022,radius+.004,-.56);
       piece(new T.BoxGeometry(.024,.086,.022),cloth,.011,-.039,radius+.013,.08)
    }
    const axis=vector(),pole=vector(),aim=vector();
    function solve(n,target,bend){
      const h=B[n],k=B[n+1],tip=B[n+2],m=limb[n];
      axis.subVectors(target,h.position);
      if(n>=11){
        // A rear step can slide forward at the end of a lunge. Keep the boot
        // touching the floor, without stretching either thigh or the shin.
        const reach=(m.a+m.b)*.998,range=sqrt(max(0,reach*reach-axis.x*axis.x-axis.y*axis.y));
        if(abs(axis.z)>range){axis.z=(axis.z<0?-1:1)*range;target.z=h.position.z+axis.z}
      }else{
        const distance=axis.length(),excess=max(0,distance-.997*(m.a+m.b));
        if(excess>0){h.position.addScaledVector(axis,min(.051,excess)/distance);axis.subVectors(target,h.position)}
      }
      const raw=axis.length(),d=max(abs(m.a-m.b)+.001,min(raw,(m.a+m.b)*.9997));
      axis.normalize();pole.copy(bend).addScaledVector(axis,-bend.dot(axis)).normalize();
      const span=(d*d+m.a*m.a-m.b*m.b)/(2*d);
      // The wrist stays fixed to the stock even at maximum reach.
      k.position.copy(h.position).addScaledVector(axis,span+.5*(raw-d)).addScaledVector(pole,sqrt(max(0,m.a*m.a-span*span)));
      tip.position.copy(target);
      h.quaternion.setFromUnitVectors(m.u,aim.subVectors(k.position,h.position).normalize());
      k.quaternion.setFromUnitVectors(m.v,aim.subVectors(tip.position,k.position).normalize());
    }
    const rel=R.map((v,k)=>v.clone().sub(R[k===5||k===8||k===3?2:k===4?3:0]));
    function branch(i,k){B[i].position.copy(rel[i]).applyQuaternion(B[k].quaternion).add(B[k].position)}
    const pelvis=B[0],waist=B[1],chest=B[2],neck=B[3],head=B[4];
    const palm=vector(),wrist=vector(),dir=vector(),hint=vector(),bend=vector(),ankle=vector();
    const loose=vector(),roll=new T.Quaternion(),dropEuler=new T.Euler();
    const old=vector(),inverse=new T.Quaternion(),side=(index%2?1:-1);
    function pose(phase,run,kick,fall,pitch,kneel,cover,step,load,draw,thrust,stun,reaction){
      tie(reaction?.thread);
      const idle=reaction?.idle??phase;
      face?.(idle,run,kick,fall,draw,thrust,stun,reaction);
      const flinch=reaction?.flinch||0,twist=reaction?.twist||0,buckle=reaction?.buckle||0,land=reaction?.land||0;
      const hitSide=reaction?.side||side,breath=.0036*sin(idle*.23+.51*index);
      const pull=reaction?.pull||0;
      const stride=sin(phase),cycle=cos(phase),covering=.107*kneel+.113*cover,pace=run+abs(step)*.48;
      const relax=min(1,max(0,(fall-.082)*1.14)),free=relax*relax*(3-2*relax);
      const hipDrop=-.028-.028*pace-.021*cover-.035*buckle;
      const footLift=step*step*(.011*cos(2*phase)-.007);
      // Replace the old baked stance's bounce by the contact rhythm of this rig.
      const offset=(.025+.025*cos(phase*2)-.011*sin(phase*2)-.04*stride-.004*cycle-.008*sin(phase*3))*run;
      const bob=.016*pace*cos(2*phase)-offset-footLift;
      const lean=.076+.105*pace+.162*cover+.121*kneel+.077*thrust+.25*buckle-.11*flinch-.12*stun-.053*kick;
      const wind=-.385+.132*run-.107*step-.31*draw+.259*thrust-.17*load+hitSide*.29*twist+.158*fall+.077*stride*run;
      pelvis.position.copy(R[0]);pelvis.position.y+=hipDrop+bob+.062*fall;
      pelvis.position.z+=-.084*kneel-.054*cover-.047*flinch-.066*free;
      pelvis.rotation.set(.032+.091*kneel,-.18+.124*run*stride-.074*step,.014*pace*stride,'YXZ');
      // A wide step or a lower tread needs a little give in both knees.
      // Find the highest pelvis that can reach both soles without stretching
      // a shin. Move the torso before posing the gun, hands and head.
      if(reaction?.feet&&kneel<1){
        inverse.copy(parent.quaternion).invert();
        let drop=0;
        for(let i=0;i<2;i++){
          const f=reaction.feet.shoes[i],n=i?14:11,m=limb[n];
          branch(n,0);
          ankle.set(f.x,R[n+2].y+.002+f.y+.162*sin(f.pitch),f.z)
            .sub(parent.position).applyQuaternion(inverse).sub(B[n].position);
          const h=(m.a+m.b)*.995;
          const reach=sqrt(max(0,h*h-ankle.x*ankle.x-ankle.z*ankle.z));
          drop=max(drop,-ankle.y-reach)
        }
        pelvis.position.y-=min(.094,drop)*(1-kneel)
      }
      branch(1,0);branch(2,0);
      const shoulder=reaction?.checking?.face||0,inspect=reaction?.checking?.rise||0;
      const sided=reaction?.work?.sentry||0;
      waist.rotation.set(lean*.51-.063*inspect,wind*.45+.158*shoulder+.111*sided,-.026*stride*pace+.09*hitSide*twist,'YXZ');
      waist.position.z+=lean*.039;
      chest.rotation.set(lean-.096*inspect,wind+.403*shoulder+.239*sided,hitSide*.15*twist+.124*load-.054*stride*pace+.04*step+.087*draw,'YXZ');
      chest.position.y+=breath-.005*run-.67*covering-.016*flinch;
      chest.position.z+=lean*.22-.037*kick+.051*thrust-.044*draw;
      if(fall){
        chest.rotation.x+=pull*.43;
        chest.position.z+=pull*.126;
        waist.rotation.x+=pull*.18;
        waist.position.z+=pull*.025
      }
      branch(3,2);branch(5,2);branch(8,2);
      neck.rotation.set(.114+.045*run-.62*pitch+.114*load-.13*flinch,wind*.34,.146-.11*run,'YXZ');
      const sight=(1-run)*(1-kneel)*(1-draw)*(1-thrust)*(1-stun)*(1-fall);
      neck.position.x-=.027*(1-run)-.022*load+.011*sight;
      neck.position.y-=.016*sight;
      neck.position.z+=.016*sight;
      neck.position.z+=.028-.044*fall;
      branch(4,3);
      head.position.x-=.009*(1-run);
      head.position.z-=.052*fall;
      head.rotation.set(.079-.164*inspect+(reaction?.callNod||0)+(reaction?.work?.gaze||0)+.052*run-.86*pitch+.39*load+.117*cover+.046*kick-.19*flinch+.21*buckle-.225*stun+.09*fall+.34*pull-.129*land,
        (reaction?.work?.yaw||0)+(reaction?.glance||0)+shoulder+.025*sin(idle*.23)-.05*draw-.17*load+hitSide*(.24*twist+.14*fall),
        .178-.134*run-.105*kneel+hitSide*(.22*flinch+.18*fall),'YXZ');
      reaction?.work?.faceWrist?.(head);
      // Butt seated at the right collarbone, gun clear of face and belt during reload.
      const gunY=chest.position.y+.079+.043*sight-.18*run-.105*cover-.113*kneel-.039*load-.023*buckle-.125*fall;
      const gunZ=chest.position.z+.025-.046*kick+.093*run+.015*sight+.025*cover+.035*load+.113*thrust-.015*draw+.065*fall;
      barrel.position.set(chest.position.x-.102+.027*run+.054*load+.033*draw-.165*side*fall,gunY,gunZ);
      const muzzlePitch=-pitch-.111*kick+.325*run-.25*kneel-.36*load+.096*cover+.31*draw-.146*thrust-.258*stun+breath+.065*pace*cycle;
      barrel.rotation.set(muzzlePitch-.32*flinch+.46*buckle+.43*fall,
        .018+.43*run-.126*draw+.42*kneel-.136*thrust+side*.79*fall+hitSide*.24*twist,
        -.046-.25*run-.56*load-.23*draw+.13*stun+hitSide*(.31*flinch-.53*fall),'YXZ');
      const rest=reaction?.stockRest||0;
      if(rest){
        // The hands below solve against this same transform, including
        // while he settles the fore-end or starts to rise again.
        barrel.position.y-=.161*rest;
        barrel.position.z+=.103*rest;
        barrel.rotation.y+=.102*rest;
        barrel.rotation.x+=(-1.152+breath-barrel.rotation.x)*rest;
        head.rotation.y+=.159*rest
      }
      reaction?.work?.(barrel);
      gardenPostStock(barrel,reaction?.postArms,kneel,load,reaction?.work);
      // IK contacts: front hand cradles the fore-end; trigger hand works the lock.
      for(let i=0;i<2;i++){
        const n=i?8:5;
        if(i){
          palm.set(-.047-.038*load,-.058+.091*load,.278+.074*load);
          dir.set(.061,-.34+.31*load,1).normalize();hint.set(-.03,1,-.13);
          bend.set(-.92,-.79-.23*run,-.36);
        }else{
          palm.set(french?-.012:.003,-.067,.506-.11*run-.075*load-.085*thrust);
          dir.set(-.91,.01,.34).normalize();hint.set(.34,.13,1);
          bend.set(.13,-1,.16);
        }
        dir.applyQuaternion(barrel.quaternion);hint.applyQuaternion(barrel.quaternion);
        const h=B[n+2];
        orient(h.quaternion,dir,hint).multiply(origHand[i]);
        wrist.copy(palm).applyQuaternion(barrel.quaternion).add(barrel.position).addScaledVector(dir,-.078);
        if(free>0){
          const flank=i?-1:1;
          wrist.lerp(loose.set(flank*(.34+.065*flank*hitSide),.978+.072*flank*hitSide,-.105+.048*pull),free);
          roll.setFromEuler(dropEuler.set(.07,-flank*.27,flank*.63));
          h.quaternion.slerp(roll,free);
          bend.lerp(loose.set(flank*.85,.07,-.32),free);
        }
        if(reaction?.plead){
          // He has already let the musket fall. On his back, local +Z
          // lifts the palms away from the ground and into the light.
          const f=i?-1:1,w=reaction.plead;
          wrist.set(.302*f,1.24+.135*w,.11+.372*w);
          bend.set(f*.69,-.47,-.31);
          roll.setFromEuler(dropEuler.set(.35+w*.58,-f*.62,.28*f));
          h.quaternion.copy(roll)
        }
        const job=reaction?.work;
        if(job?.shade!=null){
          if(!i&&job.shade){
            // Get the brow or the corner of the mouth in the current pose.
            // Moving the wrist in model axes would leave fingers hanging
            // in midair when a man bends down or turns his head.
            const c=job.call;
            palm.set(-.002-.001*c,1.625-.087*c,.093+.006*c)
              .sub(R[4]).applyQuaternion(head.quaternion).add(head.position);
            palm.x+=.144-.023*c;palm.y+=.041-.059*c;palm.z+=.074-.014*c;
            wrist.lerp(palm,job.shade);
            bend.set(.82,-.63,-.4);
            orient(roll,dir.set(-.966,.03+.129*c,-.19).normalize(),
               hint.set(.04,-1+.8*c,-.91*c)).multiply(origHand[i]);
            h.quaternion.slerp(roll,job.shade)
          }
        }else if(typeof job?.point==='number'){
          if(!i){
            job.hands(1,wrist);
            bend.set(.85,-.61,-.46);
            if(job.overHeart!=null){
              const a=job.overHeart;
              orient(roll,dir.set(.17-1.08*a,.27,.824-1.06*a).normalize(),
                hint.set(.21,.78,-.69)).multiply(origHand[i])
            }else if(job.stay)
              orient(roll,dir.set(.075,-.34,.92).normalize(),hint.set(-.96,.16,.15)).multiply(origHand[i]);
            else if(job.indicate)
              orient(roll,dir.set(.843*job.indicate,-.212,.453).normalize(),hint.set(0,1,.24)).multiply(origHand[i]);
            else orient(roll,dir.set(.17,.96-job.sweep,job.sweep+.13).normalize(),hint.set(.64,.46,-.59)).multiply(origHand[i]);
            h.quaternion.slerp(roll,job.point)
          }
        }else if(job?.reachSide!=null){
          const side=i?-1:1;
          if(side===job.reachSide){
            job.hands(side,wrist);
            bend.set(.68*side,-.87,job.prone?-.56:-.23);
            orient(roll,job.axis,hint.set(side*.47,job.prone?.34:-.87,-.04)).multiply(origHand[i]);
            h.quaternion.slerp(roll,job.letGo)
          }
        }else if(job?.hands){
          const side=i?-1:1;
          job.hands(side,wrist);
          bend.set(.73*side,-.91,-.29);
          if(job.palms!=null){
            // Align fingers and thumbs in the hand's bind frame. At
            // shoulder height the palms open towards the challenger.
            orient(roll,dir.set(side*.108,.975,.18).normalize(),hint.set(-side*.963,.074,.19)).multiply(origHand[i]);
            h.quaternion.slerp(roll,job.palms);
            if(job.relax)h.quaternion.slerp(roll.identity(),job.relax)
            if(!i&&job.identify){
              // The wrist is a palm's width to the outside of the top
              // coat buttons. Aim the fingertips across the breast.
              const press=job.identify;
              palm.set(.141,1.322,.184).sub(R[2]).applyQuaternion(chest.quaternion).add(chest.position);
              wrist.lerp(palm,press);bend.set(.85,-.86,-.31);
              orient(roll,dir.set(-.971,.224,-.08).normalize(),hint.set(.04,-.35,-.95)).multiply(origHand[i]);
              h.quaternion.slerp(roll,press)
            }
          }else{
            h.quaternion.copy(origHand[i]);
            h.rotateX(.33);h.rotateZ(-side*.93)
          }
        }
        solve(n,wrist,bend);
        unfold(i,h,!i&&job?.identify?job.identify*.89:job?.offer?(job.palms??(i?0:job.point)):0);
        if(job?.contact){
          // Test the palm after skinning the wrist. A valid wrist alone
          // does not tell us whether the fingers made it to the other hand.
          if(art.palm[i])palm.set(...art.palm[i]).sub(R[n+2]);
          else palm.copy(handDirs[i]).multiplyScalar(.077);
          palm.applyQuaternion(h.quaternion).add(h.position);
          job.contact(i?-1:1,h.position,palm)
        }
      }
      if(free>0){
        barrel.position.lerp(loose.set(hitSide*.363,.963,-.189),free);
        roll.setFromEuler(dropEuler.set(-.297,hitSide*1.566,hitSide*1.35,'YXZ'));
        barrel.quaternion.slerp(roll,free);
      }
      inverse.copy(parent.quaternion).invert();
      for(let i=0;i<2;i++){
        const n=i?14:11,s=i?-1:1,lift=max(0,s*cycle);
        branch(n,0);
        const foot=reaction?.feet?.shoes[i];
        const raised=lift*(.138*run+.092*abs(step));
        const z=.154*s*(1-run)+.292*run*stride*s+.022*step-.069*(1-s)*kneel+.11*thrust*s+.051*draw*s;
        const x=s*(.151+cover*.028+step*.14*stride-.049*run);
        let tipDown=.26*raised+.196*lift*run+.53*kneel*i;
        ankle.set(x,R[n+2].y+.002+raised+.162*sin(tipDown),z);
        if(i)ankle.z-=.27*kneel;
        let heading=.12*s-.078;
        if(foot){
          const free=1-kneel;
          tipDown+=(foot.pitch-tipDown)*free;
          heading+=foot.turn*free;
          ankle.x+=(foot.x-ankle.x)*free;
          ankle.z+=(foot.z-ankle.z)*free;
          ankle.y+=(R[n+2].y+.002+foot.y+.162*sin(foot.pitch)-ankle.y)*free
        }
        // Once on his back both heels are on the floor. The standing
        // forward/back stagger would lift one leg and bury the other.
        old.set(s*(.177+s*hitSide*.026),R[n+2].y+.051+.037*(1+s*hitSide)+.064*pull,-.099+.003*s);
        ankle.sub(parent.position).applyQuaternion(inverse).lerp(old,fall);
        bend.set(s*.12+.092*step,-.07,1);
        solve(n,ankle,bend);
        B[n+2].rotation.set(tipDown+.225*fall,heading,.061*step+.215*s*fall,'YXZ');
        B[n+2].quaternion.premultiply(inverse);
      }
    }
    let cloth;
    function sleeves(){
       if(!mesh.visible)return null;
       const ids=art.sleeves??=sleeveVertices(art);
       cloth??=ids.map(()=>vector());
       mesh.updateWorldMatrix(true,false);mesh.updateMatrixWorld(true);
       for(let j=0;j<ids.length;j++)mesh.getVertexPosition(ids[j],cloth[j]).applyMatrix4(mesh.matrixWorld);
       return cloth
    }
    return {pose,muzzle,barrel,sleeves,uniformAt:(eye,dir,out)=>uniformRay(mesh,eye,dir,out)};
  };
}
