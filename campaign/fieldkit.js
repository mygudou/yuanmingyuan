// One pair of forged iron cutters for the bridge and the field kegs.
// Local -Z points to the wick, the rivet is at the origin. Hands track
// the same two handles at all openings, even if the player lets go.
function makeGardenNippers(T,parent,own){
  const mat=(color,metalness=.14,roughness=.48)=>own(new T.MeshStandardMaterial({color,metalness,roughness}));
  const steel=mat(0x68686b,.42),edge=mat(0xe3e6da,.33,.36),copper=mat(0xce9250,.36),
    leather=mat(0x69291b,.03,.73),braid=mat(0xbb794a,.07,.72);
  const frame=new T.Group();parent.add(frame);frame.name='包皮截火钳';
  function add(p,g,c,x=0,y=0,z=0){
    const o=new T.Mesh(own(g),c);
    o.position.set(x,y,z);p.add(o);o.castShadow=o.receiveShadow=true;return o
  }
  const left=new T.Group(),right=new T.Group(),point=new T.Vector3();
  for(const d of [-1,1]){
    const arm=d>0?right:left;frame.add(arm);
    const y=d*.006;
    // The beak is broad at its base and undercut toward the edge.
    const profile=new T.Shape();
    profile.moveTo(-d*.008,.012);
    for(const [x,z] of [[-.017,-.013],[-.032,-.073],[-.026,-.112],[-.016,-.124],
        [-.006,-.124],[-.006,-.078],[.013,-.008],[.014,.025],[.043,.082],
        [.062,.216],[.056,.242],[.042,.239],[.025,.091],[-.008,.012]])profile.lineTo(d*x,z);
    add(arm,new T.ExtrudeGeometry(profile,{depth:.011,bevelThickness:.0018,bevelSize:.0016,bevelSegments:1})
      .translate(0,0,-.0055).rotateX(Math.PI/2),steel,0,y);
    const bevel=add(arm,new T.BoxGeometry(.009,.009,.051),edge,-d*.006,y,-.101);bevel.rotation.z=d*.57;
    const grip=new T.Group();arm.add(grip);grip.position.set(d*.043,y,.161);grip.rotation.y=d*.127;
    add(grip,new T.CylinderGeometry(.013,.016,.15,12),leather).rotation.x=Math.PI/2;
    for(let i=-3;i<=3;i++){
      const rim=Math.abs(i)===3;
      add(grip,new T.TorusGeometry(.014-.00049*i,rim?.003:.0014,5,13),rim?copper:braid,0,0,.023*i)
        .rotation.y=rim?0:d*.31
    }
  }
  add(frame,new T.CylinderGeometry(.019,.019,.034,19),steel);
  add(frame,new T.CylinderGeometry(.013,.016,.006,16),copper,0,.019);
  add(frame,new T.CylinderGeometry(.007,.007,.005,9),edge,0,.023);
  return {frame,glow(heat){
    steel.emissive.setRGB(.087*heat,.046*heat,.014*heat);
    edge.emissive.setRGB(.284*heat,.164*heat,.064*heat);
    leather.emissive.setRGB(.055*heat,.018*heat,.004*heat)
  },pose(close){
    right.rotation.y=.244-.261*close;left.rotation.y=-right.rotation.y
  },grasp(palm,d){
    const a=right.rotation.y,c=Math.cos(a),s=Math.sin(a);
    point.set(d*(.043*c+.161*s),d*.006,.161*c-.043*s);
    palm.rotation.set(0,d*(.09+.828*a),-d*1.93,'YXZ');
    palm.position.set(-d*.03,.078,-.001).applyQuaternion(palm.quaternion).add(point)
  }}
}

function gardenCobalt(c,w,h){
  const TAU=Math.PI*2;
  c.fillStyle="#e9e8d9";c.fillRect(0,0,w,h);const cobalt="#194473";
  c.fillStyle=cobalt;
  for(let y of [10,17,78,190,203,411,425,492])c.fillRect(0,y,w,5);
  for(let i=-1;i<=8;i++){
    c.save();c.translate(i*64,0);
    strokes(c,cobalt,4,"M0 66 Q-36 36 0 28 Q36 36 0 66 M0 65 L0 30 M-29 482 Q-27 464 0 431 Q30 466 30 482 M-12 470 Q0 430 12 470");
    strokes(c,"#49759e",4,"M-26 173 Q0 159 0 97 C0 79 27 83 22 110 Q19 130 8 120 M-7 147 Q-25 126 -15 107");
    if(!(i%2)){
      c.translate(0,302);
      strokes(c,cobalt,4,"M-69 88 C-17 55 -59 3 -33 -19 C-4 -54 2 -40 26 -82 M-42 7 Q27 3 53 74 M13 21 Q78 -13 71 -44");
      for(let j of [-1,0,1]){
        c.save();c.translate(34*j,j===0?-46:21*j);
        for(let z=0;z<8;z++){
          c.rotate(TAU/8);c.fillStyle=z%2?"#245787":"#4376a3";c.beginPath();c.ellipse(0,-18,7,14,0,0,TAU);c.fill();
        }
        c.fillStyle="#194473";c.beginPath();c.arc(0,0,6,0,TAU);c.fill();c.restore();
      }
    }
    c.restore();
  }
}

// Same underglaze on the tall bottles, the tea service and its fragments.
// A rim shard keeps the curvature and painted border of the complete cup.
// Angles are around Y, starting on +Z. Keep the raw cut edge pale.
function palacePorcelain(T,own){
  const {PI,cos,sin}=Math,TAU=PI*2;
  const surface=document.createElement('canvas');surface.width=surface.height=512;
  gardenCobalt(surface.getContext('2d'),512,512);
  const map=own(new T.CanvasTexture(surface));map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=4;
  const glaze=own(new T.MeshStandardMaterial({color:0xfffdf6,roughness:.26,map,side:T.DoubleSide}));
  function piece(parent,r,x,z,span=TAU,base=0,tilt=0,yaw=0){
    const whole=span===TAU,cols=Math.ceil(span*7),pos=[],uv=[],index=[];
    // Build both skins from a single section. The foot has a hollow centre.
    const shape=[[0,.091],[.276,.091],[.294,0],[.356,0],[.368,.123],
      [.484,.155],[.606,.223],[.734,.341],[.85,.493],[.932,.663],[1,.863],
      [.983,.876],[.959,.864],[.885,.663],[.795,.493],[.679,.341],[.54,.235],
      [.414,.178],[.297,.164],[0,.164]];
    const offset=base?4:0,rows=shape.length-2*offset;
    const corner=[0,.16,-.039,-.084,.127,.071,.201,-.017,.089,.23,.017];
    for(let i=0;i<=cols;i++){
      const u=i/cols;
      for(let j=0;j<rows;j++){
        const [radius,h]=shape[j+offset],cut=j+offset;
        const start=corner[Math.min(cut,shape.length-1-cut)],end=corner[Math.min(cut,shape.length-1-cut)+1];
        const a=(u-.5)*span+(whole?0:start*(1-u)-end*u);
        const t=base+(base?.12*sin(i*1.56)+.09*sin(i*.76):0);
        const lift=base?Math.max(0,1-h/.89)*t:0;
        const rho=r*(radius+lift*.684);
        pos.push(rho*sin(a),r*(h+lift),rho*cos(a));
        uv.push(a/TAU+.49,Math.min(1,(h+lift)*1.13));
        if(i&&j){
          const b=i*rows+j;
          index.push(b-rows-1,b-1,b,b-rows-1,b,b-rows)
        }
      }
      if(base&&i){
        const b=i*rows;index.push(b-1,b+rows-1,b,b-1,b,b-rows)
      }
    }
    if(!whole)for(const edge of [0,cols])for(let j=0;j<rows/2-1;j++){
      const id=edge*rows+j,end=edge*rows+rows-1-j,first=pos.length/3;
      for(const p of [id,id+1,end-1,end]){
        pos.push(pos[p*3],pos[p*3+1],pos[p*3+2]);uv.push(.062,.552)
      }
      index.push(first,first+1,first+2,first,first+2,first+3)
    }
    const g=own(new T.BufferGeometry());
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);g.computeVertexNormals();g.rotateX(tilt);g.computeBoundingBox();
    const m=new T.Mesh(g,glaze);parent.add(m);m.rotation.y=yaw;m.castShadow=m.receiveShadow=true;
    m.position.set(x,-g.boundingBox.min.y,z);return m
  }
  // The docket on the outdoor table and the close shot use the same
  // lid, filled cup and saucer. The steam rises from the uncovered lip.
  function covered(parent,r=.09){
    const set=new T.Group();set.name='青花盖碗 · 留缝散热';parent.add(set);set.scale.setScalar(r);
    const blue=own(new T.MeshStandardMaterial({color:0x234976,roughness:.32}));
    const liquid=own(new T.MeshStandardMaterial({color:0x6e3913,roughness:.12}));
    function form(o,profile,mat=glaze){
      const g=own(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),60));
      const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;o.add(mesh);return mesh
    }
    form(set,[[0,.038],[.44,.038],[.448,0],[.604,0],[.611,.049],[.882,.09],[1.21,.204],[1.359,.294],[1.369,.318],[1.33,.332],[1.2,.264],[.876,.155],[.531,.113],[0,.113]]);
    const bowl=piece(set,1,0,0);bowl.position.y=.114;
    form(set,[[.909,.818],[.862,.813],[0,.813]],liquid);
    const lid=new T.Group();lid.name='搭在碗边的盖';set.add(lid);
    lid.position.set(-.118,.92,-.057);lid.rotation.z=-.145;
    form(lid,[[0,-.092],[.608,-.083],[.731,-.064],[.765,-.089],[.812,-.092],[.829,-.026],[.798,.012],[.701,.066],[.56,.129],[.363,.184],[.216,.204],[.116,.204],[.129,.277],[.193,.337],[.24,.351],[.248,.387],[.213,.4],[.153,.37],[.097,.294],[0,.28]]);
    form(lid,[[.803,-.069],[.839,-.032],[.821,-.004]],blue);
    form(lid,[[.244,.355],[.252,.389],[.217,.403]],blue);
    const surface=document.createElement('canvas');surface.width=surface.height=96;
    const ctx=surface.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#fffbefba');g.addColorStop(.52,'#fff9f53e');g.addColorStop(1,'#ffffff00');
    ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
    const map=own(new T.CanvasTexture(surface)),geo=own(new T.PlaneGeometry(1,1)),vapor=[];
    for(let i=0;i<7;i++){
      const m=own(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}));
      const puff=new T.Mesh(geo,m);set.add(puff);vapor.push(puff)
    }
    function fog(t,drift=0){
      for(let i=0;i<vapor.length;i++){
        const k=(t*.52+i/7)%1,a=t*1.82-k*3.62,o=vapor[i];
        o.position.set(.687+.175*k*sin(2*a)+.12*sin(a)-k*drift,.942+1.78*k,.311+.19*cos(a));
        o.scale.set(.23+.64*k,.67+.6*k,1);o.rotation.z=.31*cos(a*2.1)+drift*.42;
        o.material.opacity=.232*sin(k*PI)
      }
    }
    return {set,lid,fog}
  }
  return {piece,glaze,covered}
}

// The brushwork sits under a damp ring. No extra edict or fictitious date.
function gardenPass(ctx,w,h,name=''){
  ctx.save();ctx.scale(w/174,h/324);
  const oak=ctx.createLinearGradient(0,0,174,0);
  oak.addColorStop(0,'#ac7b44');oak.addColorStop(.26,'#dbc18e');oak.addColorStop(1,'#bc915c');
  ctx.fillStyle=oak;ctx.fillRect(0,0,174,324);
  for(let j=0;j<213;j++){ctx.fillStyle=j%3?'#79553528':'#f3df9d19';ctx.fillRect((j*71)%174,j*31%324,1.54,82)}
  ctx.strokeStyle='#633e23';ctx.lineWidth=3;
  for(const k of [7,11])ctx.strokeRect(k,k,174-k*2,324-k*2);
  ctx.fillStyle='#38251a';ctx.font='68px STKaiti,KaiTi,serif';ctx.fillText('御',53,127);ctx.fillText('馬',53,206);
  if(name){ctx.font='30px STKaiti,KaiTi,serif';ctx.fillText(name,47,263)}
  else{
    ctx.strokeStyle='#332012b1';ctx.lineWidth=3;
    for(let i=0;i<7;i++){
      ctx.beginPath();ctx.moveTo(37+17*i,246+9*Math.sin(11*i));ctx.lineTo(28+17*i,266-9*Math.cos(i));ctx.stroke()
    }
    ctx.fillStyle='#513920c2';ctx.fillRect(26,251,112,6)
  }
  ctx.fillStyle='#9f3219';ctx.fillRect(110,270,35,29);
  ctx.strokeStyle='#ffd28a7d';ctx.lineWidth=2;ctx.strokeRect(114,274,26,21);
  ctx.restore()
}

function wetOrder(c,w,h,words='前湖備船'){
  const {sin,cos,PI}=Math;
  c.save();c.scale(w/800,h/500);
  const wash=c.createLinearGradient(0,44,112,490);
  wash.addColorStop(0,'#c19868');wash.addColorStop(.27,'#dfc292');wash.addColorStop(1,'#d4ac74');
  c.fillStyle=wash;c.fillRect(0,0,800,500);
  c.strokeStyle='#a64928a6';c.lineWidth=4;c.strokeRect(28,24,744,452);c.lineWidth=1.4;c.strokeRect(35,31,730,438);
  c.fillStyle='#2d2319';c.textBaseline='middle';c.textAlign='center';c.font='107px STKaiti,KaiTi,serif';
  const spacing=words.length<=2?197:133;
  if(words.length<=2)c.font='169px STKaiti,KaiTi,serif';
  for(let i=0;i<words.length;i++){
    c.save();c.translate(397+spacing*(i-(words.length-1)/2),261+6*sin(i*28));c.rotate(.073*sin(i*7+1));c.fillText(words[i],0,0);c.restore()
  }
  const seal='#982717ca';
  c.save();c.translate(90,332);c.rotate(-.087);
  c.strokeStyle=seal;c.lineWidth=7;c.strokeRect(0,0,86,86);
  strokes(c,seal,6,'M13 13H71V38H13V24H61 M13 49H71V73H12V60H60 M45 11V38 M28 48V73');
  c.restore();
  const wet=c.createRadialGradient(321,237,67,321,237,205);
  wet.addColorStop(0,'#63340808');wet.addColorStop(.77,'#73421124');wet.addColorStop(1,'#80441100');
  c.fillStyle=wet;c.fillRect(0,0,800,500);
  for(let i=0;i<13;i++){
    c.strokeStyle=i<4?'#6c341621':'#6c34160a';c.lineWidth=3+i*.896;c.beginPath();
    c.arc(368+2*sin(i),252+2*cos(3*i),106+4*sin(i),-.48+sin(i*1.91),PI*(1.51+.42*cos(i*1.41)));c.stroke()
  }
  for(let i=0;i<9;i++){
    c.fillStyle='#622f1131';c.beginPath();c.ellipse(451+38*i,384+39*sin(i*1.8),4+(i*21)%16,4+(i*15)%11,.27,0,2*PI);c.fill()
  }
  for(let i=0;i<14023;i++){
    c.fillStyle=i%2?'#fff0c942':'#61391620';c.fillRect((i*61+sin(19*i)*46)%800,(281*i+39*cos(1.2*i))%500,1+i%5,1.7)
  }
  c.restore()
}

function strokes(c,color,width,svg){
  c.lineJoin=c.lineCap="round";c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(svg));
}

// Physical story props. Units are metres and the viewer-facing side is local +Z.
function gardenDressing(id){return id===133||id===183||id===255}
// After the second answering gesture, the old soldier hears a horse on
// the next stretch of the road. Hold the direction in world space even
// if the player circles him. Each boot takes its own turn on the ground.
function gardenWestPoint(man,lane,start){
 const {sin,cos,min,max,atan2,hypot}=Math;
 if(!lane||hypot(lane[0]-man.x,lane[1]-man.z)<1)return null;
 const origin=man.dir,target=atan2(lane[0]-man.x,lane[1]-man.z);
 const arc=atan2(sin(target-origin),cos(target-origin));
 const side=arc<0?-1:1,pivot=arc*.51;
 const clamp=k=>min(1,max(0,k));
 function ease(k){const u=clamp(k);return u*u*(3-2*u)}
 function sample(time){
   const t=time-start;
   if(t<0||t>2.83)return null;
   const a=clamp((t-.17)/.41),b=clamp((t-.58)/.41),c=clamp((t-.99)/.35);
   // The underlying leg rig already plants its shoes on the ground.
   // Change the body's heading in three shifts of weight. Rotating
   // the legs here again would slide the foot that's bearing the load.
   const lead=pivot*(.61*ease(a)+.39*ease(c)),trail=pivot*ease(b);
   const body=(lead+trail)*.5,arm=arc-body;
   const reach=ease((t-.68)/.62)*(1-ease((t-2.09)/.52));
   const head=ease(t/.22)*(1-ease((t-2.19)/.64));
   return {side,t,target,dir:origin+body,arm,reach,head}
 }
 return {sample}
}

function makeFieldKit(T,root,nav,createPerson,options={}){
  const {sin,cos,PI,min,max,abs,sqrt}=Math,TAU=PI*2;
  const vec=(...a)=>new T.Vector3(...a),Y=vec(0,1,0),Z=vec(0,0,1);
  const clamp=x=>min(1,max(0,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
  const lerp=(a,b,v)=>a+(b-a)*v;
  const assets=new Set(),records=new Map();
  const own=thing=>(assets.add(thing),thing);
  function group(parent,name,x=0,y=0,z=0){
    let g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
  }
  const anchor=group(root,"单骑救主 · 交互物件");
  let seed=1729;
  const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
  function paint(draw,w=512,h=w){
    let sheet=document.createElement("canvas");sheet.width=w;sheet.height=h;
    draw(sheet.getContext("2d"),w,h);
    let t=own(new T.CanvasTexture(sheet));t.anisotropy=4;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
    return t;
  }
  function fill(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function outline(c,color,width,x,y,w,h){c.strokeStyle=color;c.lineWidth=width;c.strokeRect(x,y,w,h)}
  const timber=paint((c,w,h)=>{
    const g=c.createImageData(w,h),v=g.data;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      let a=i*TAU/w,b=j*TAU/h,k=4*(j*w+i);
      let phase=a*16+.93*sin(2*b+4*a)+.74*sin(7*a+sin(3*b))+.46*sin(b+8*a);
      let knot=max(0,sin(phase*2+.46*sin(a*12-b)));
      let s=205+14*sin(phase)+7*sin(phase*3)+4*sin(a*55+phase*2)-18*knot**6+20*(rand()+rand()-1);
      v[k]=s;v[k+1]=s*.94;v[k+2]=s*.86;v[k+3]=255;
    }
    c.putImageData(g,0,0);
  },256,384);
  const weave=paint((c,w,h)=>{
    const d=c.createImageData(w,h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      let s=222+8*(i%2)+7*(j%2)+13*(rand()+rand()-1),k=(j*w+i)*4;
      d.data[k]=s;d.data[k+1]=s;d.data[k+2]=s;d.data[k+3]=255;
    }
    c.putImageData(d,0,0);
  },256);
  const mat=(color,roughness=.76,metalness=.025,extra={})=>own(new T.MeshStandardMaterial({color,roughness,metalness,...extra}));
  const surfaced=(color,texture,r=.68,m=.02)=>mat(color,r,m,{map:texture,bumpMap:texture,bumpScale:.0018});
  const wood=surfaced(0xb67c51,timber),oak=surfaced(0x865033,timber),dark=surfaced(0x563a2b,timber),cedar=surfaced(0xd6a474,timber),
    iron=mat(0x373b3e,.39,.44),black=mat(0x211f23),red=mat(0xa22821,.46),wine=mat(0x631b1d,.57),
    brass=mat(0xc1944c,.38,.36),gold=mat(0xf0c374,.31,.34),bronze=mat(0x8b6637,.43,.32),
    cream=mat(0xf4deae),string=surfaced(0xcd9955,weave),jade=mat(0x95b5a4,.42),
    canvas=surfaced(0xc7ae87,weave),blue=surfaced(0x214464,weave),silk=surfaced(0xdeb150,weave,.49),
    coral=surfaced(0xc03f28,weave),gray=mat(0x898477),moss=mat(0x515d56);
  const shadeTex=paint((c,w)=>{
    const grad=c.createRadialGradient(w*.5,w*.5,4,w*.5,w*.5,w*.5);
    grad.addColorStop(0,"#211a16ce");grad.addColorStop(.5,"#211a166e");grad.addColorStop(1,"#211a1600");
    fill(c,grad,0,0,w,w);
  },128);
  const shade=own(new T.MeshBasicMaterial({map:shadeTex,transparent:true,opacity:.46,depthWrite:false}));
  function object(p,g,m,x=0,y=0,z=0){
    const mesh=new T.Mesh(own(g),m);mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=!m.transparent;p.add(mesh);return mesh;
  }
  function shadow(p,x,z,w,d){
    return object(p,new T.PlaneGeometry(w,d).rotateX(-PI*.5),shade,x,.014,z);
  }
  function box(p,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    let g=new T.BoxGeometry(w,h,d);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);
    return object(p,g,m,x,y,z);
  }
  function sphere(p,m,x,y,z,w,h=w,d=w,n=12){
    return object(p,new T.SphereGeometry(1,n,max(6,n>>1)).scale(w,h,d),m,x,y,z);
  }
  function rod(p,m,a,b,r,s=r,n=12){
    const p1=vec(...a),p2=vec(...b),d=p2.clone().sub(p1);
    let g=new T.CylinderGeometry(s,r,d.length(),n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,d.normalize()));
    return object(p,g,m,...p1.lerp(p2,.5).toArray());
  }
  function spindle(p,m,x,y,z,rows,segments=36){
    return object(p,new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),segments),m,x,y,z);
  }
  function hoop(p,m,x,y,z,r,t,axis=Y,n=32){
    let g=new T.TorusGeometry(r,t,7,n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Z,axis));
    return object(p,g,m,x,y,z);
  }
  function rope(p,m,line,r,closed=false){
    const path=new T.CatmullRomCurve3(line.map(v=>vec(...v)),closed);
    return object(p,new T.TubeGeometry(path,max(12,line.length*5),r,7,closed),m);
  }
  function sheet(p,m,nx,ny,position){
    const g=new T.PlaneGeometry(1,1,nx,ny),v=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<v.count;i++)v.setXYZ(i,...position(uv.getX(i),1-uv.getY(i)));
    g.computeVertexNormals();return object(p,g,m);
  }
  // Bake fixed details per material. Moving hinges and native actors are separate children.
  function bake(p){
    const parts=new Map();
    for(let o of [...p.children])if(o.isMesh&&!o.material.transparent){
      const g=o.geometry;o.updateMatrix();g.applyMatrix4(o.matrix);
      const m=o.material;let b=parts.get(m);
      if(!b){b={v:[],n:[],u:[],i:[]};parts.set(m,b)}
      const start=b.v.length/3;
      b.v.push(...g.attributes.position.array);b.n.push(...g.attributes.normal.array);b.u.push(...g.attributes.uv.array);
      if(g.index)for(let i of g.index.array)b.i.push(start+i);
      else for(let i=0;i<g.attributes.position.count;i++)b.i.push(start+i);
      assets.delete(g);g.dispose();o.removeFromParent();
    }
    for(let [m,b] of parts){
      let g=new T.BufferGeometry();
      for(let [key,v,n] of [["position",b.v,3],["normal",b.n,3],["uv",b.u,2]])g.setAttribute(key,new T.Float32BufferAttribute(v,n));
      g.setIndex(b.i);object(p,g,m);
    }
    return p;
  }
  function tassel(p,x,y,z,size=.26,color=red){
    const t=group(p,"系穗",x,y,z);t.scale.setScalar(size/.26);
    rod(t,string,[0,0,0],[0,-.074,0],.006);
    sphere(t,gold,0,-.064,0,.016);sphere(t,jade,0,-.087,0,.017,.019,.017);
    rod(t,color,[0,-.238,0],[0,-.108,0],.029,.015);
    hoop(t,gold,0,-.119,0,.017,.004);
    for(let i=0;i<11;i++){
      let a=TAU*i/11;
      rod(t,color,[.027*cos(a),-.252-.007*sin(i*5),.027*sin(a)],[.015*cos(a),-.116,.015*sin(a)],.004,.003,5);
    }
    return bake(t);
  }
  function lantern(p,x,y,z,size=1,glazed=null){
    const l=group(p,"绛纱灯",x,y,z);l.scale.setScalar(size);
    const paper=glazed||mat(0xa72016,.62,0,{emissive:0xce481a,emissiveIntensity:.78});
    rope(l,string,[[-.085,-.13,0],[0,0,0],[.085,-.13,0]],.007);
    spindle(l,paper,0,0,0,[[.08,-.485],[.14,-.453],[.173,-.385],[.179,-.303],[.174,-.226],[.145,-.164],[.08,-.13]]);
    for(let j=0;j<10;j++)hoop(l,wine,0,-.304+.031*(j-4.5),0,.18-.00189*(j-4.5)**2,.0025);
    for(let y of [-.482,-.132]){
      rod(l,brass,[0,y-.018,0],[0,y+.018,0],.109,.11,24);
      hoop(l,gold,0,y,0,.11,.004);
    }
    tassel(l,0,-.492,0,.247,red);return bake(l);
  }
  function beamFrame(p,w,h){
    for(let s of [-1,1]){
      const x=w*s*.5;
      box(p,oak,x,.084,0,.21,.168,.61);
      box(p,dark,x,h/2,0,.105,h,.113);
      box(p,brass,x,h-.23,0,.12,.056,.126);
      box(p,bronze,x,.23,0,.128,.041,.14);
      for(let z of [-1,1]){
        box(p,oak,x,.322,z*.118,.061,.433,.063,-.49*z);
        box(p,oak,x*.832,h-.269,z*.053,.069,.435,.044,0,0,s*.75);
      }
    }
    box(p,dark,0,h-.086,0,w+.426,.146,.168);
    box(p,brass,0,h-.071,.088,w+.434,.017,.009);
    for(let s of [-1,1]){
      box(p,brass,s*(w/2+.198),h-.086,0,.04,.158,.171);
      sphere(p,bronze,s*(w/2),h-.082,.084,.027);
    }
  }
  function table(p,h=.72){
    box(p,oak,0,h-.041,0,1.02,.083,.6);
    box(p,dark,0,h-.105,0,.946,.064,.525);
    for(let s of [-1,1]){
      box(p,wood,0,h-.035,s*.3,.96,.017,.012);
      for(let q of [-1,1]){
        box(p,oak,s*.422,(h-.08)/2,q*.202,.069,h-.08,.071);
        box(p,brass,s*.422,.043,q*.202,.076,.046,.078);
      }
      box(p,oak,s*.422,.264,0,.052,.046,.402);
    }
    box(p,dark,0,.236,0,.884,.048,.051);shadow(p,0,0,1.54,1.03);
  }
  function chest(p,x,y,z,wide=1.07){
    const base=group(p,"榫接木箱",x,y,z),lid=group(base,"铜铰箱盖",0,.531,-.35),u=wide*.5;
    box(base,dark,0,.064,0,wide,.102,.696);
    for(let s of [-1,1]){
      for(let i=0;i<4;i++){
        box(base,i%2?wood:oak,0,.157+.106*i,s*.332,wide-.01,.103,.038);
        box(base,i%2?oak:wood,s*(u-.018),.157+.106*i,0,.039,.103,.627);
      }
      for(let j of [-1,1]){
        box(base,iron,s*(u-.059),.288,j*.356,.083,.494,.016);
        box(base,iron,s*(u+.004),.288,j*.31,.02,.494,.086);
        for(let k=0;k<4;k++)sphere(base,bronze,s*(u-.057),.107+k*.124,j*.368,.012);
      }
      hoop(base,iron,s*(u+.025),.302,0,.084,.012,vec(1,0,0));
      rod(base,iron,[s*(u-.04),.38,0],[s*(u+.051),.38,0],.022);
      box(base,dark,0,.522,s*.327,wide,.031,.062);
      box(lid,iron,s*(u-.059),.068,.35,.078,.144,.754);
      box(lid,brass,s*(u-.133),.006,.017,.073,.058,.091);
    }
    box(base,bronze,0,.455,.358,.106,.139,.02);
    sphere(base,black,0,.463,.375,.013,.023,.008);
    for(let j=0;j<5;j++)box(lid,j%2?oak:wood,0,.059,.054+.148*j,wide+.023,.114,.146);
    box(lid,brass,0,.071,.729,.102,.111,.024);
    bake(base);bake(lid);shadow(p,x,z,wide*1.61,1.15);return {base,lid};
  }
  // The nail itself is still out on the road. Turn the waxed paper to
  // show five impressions and an untouched sixth fold under the lamp.
  function nailPaper(p){
    const note=group(p,'钉包 · 五颗钉帽的印子',.064,.792,.091);
    const paper=mat(0xe9c47d,.89,.01,{map:weave,emissive:0x764d21,emissiveIntensity:.52});
    const stain=mat(0x703725,.92,.02),rim=mat(0xbd7643,.88);
    box(note,paper,0,0,0,.58,.012,.298);
    for(let i=0;i<5;i++){
      const x=.088*(i-2)*(i===4?1.09:1),z=.038+.013*sin(7*i);
      rod(note,stain,[x,.007,z],[x,.009,z],.027,.028,6);
      hoop(note,rim,x,.01,z,.029,.004,Y,9);
      const toe=x-.014*cos(3*i);
      box(note,stain,(x+toe)/2,.0073,z-.072,.009,.003,.102,0,(x-toe)*9)
    }
    for(const x of [-.207,.234])box(note,rim,x,.0074,0,.003,.003,.298);
    box(note,rim,0,.007,-.106,.58,.003,.003);
    bake(note);
    const flap=group(note,'包纸 · 折角',0,.014,-.148);
    box(flap,canvas,0,0,.143,.58,.009,.289);
    for(let side of [-1,1])box(flap,cream,side*.181,.007,.136,.196,.004,.247,0,side*.145);
    box(flap,red,.048,.013,.203,.08,.005,.054,0,-.246);
    for(let x of [.031,.051,.067])box(flap,gold,x,.017,.204,.003,.003,.033);
    bake(flap);
    return Object.assign(k=>{
      note.position.y=.817+.197*k;note.position.z=.087+.194*k;
      note.rotation.x=.104+1.031*k;flap.rotation.x=2.93*k
    },{root:note})
  }
  function indigo(p){
    const roll=group(p,'蓝布 · 撕下的一角',.08,.813,.081);
    const blue=mat(0x316a94,.79,0,{map:weave,emissive:0x0b2538,side:T.DoubleSide});
    for(let i=0;i<3;i++){
      const y=i*.056;
      box(roll,blue,0,y,0,.571,.049,.318,0,-.051*i);
      rod(roll,blue,[-.281,y,.148],[.283,y,.148],.027);
      for(let end of [-1,1])box(roll,cream,end*.21,y,.175,.011,.013,.004)
    }
    bake(roll);
    const piece=group(roll,'缝边的残片',0,.139,0);
    sheet(piece,blue,27,23,(u,v)=>[(u-.51)*(.37-.036*v),.014*(sin(u*19)+cos(v*8))-.151*clamp((v-.31)/.69),v*.438+.016*sin(u*39)*v]);
    for(const x of [-.146,-.123,.138])rope(piece,cream,[[x,.025,0],[x,.027,.136],[x,-.113,.435]],.0045);
    for(let i=0;i<23;i++){
      const x=(i-11)*.014;
      rod(piece,i%3?blue:cream,[x,-.13,.41],[x+.013*sin(i),-.192+.031*cos(5*i),.471+.058*sin(i)],.0026,.001)
    }
    bake(piece);
    return Object.assign(k=>{piece.position.y=.139+.266*k;piece.rotation.x=k*.73;piece.rotation.y=.135*k},{root:roll})
  }
  function dispatch(p){
    table(p);
    box(p,blue,0,.73,0,.905,.018,.451);
    for(let z of [-.204,.204])box(p,brass,0,.745,z,.876,.012,.012);
    const tray=group(p,"漆托",0,.757,.034);
    box(tray,wine,0,0,0,.699,.039,.24);
    box(tray,red,0,.013,0,.682,.034,.224);
    for(let s of [-1,1])box(tray,gold,0,.032,s*.112,.702,.009,.011);
    const tube=group(p,"密函 · 黄绦封缄",0,.862,.034);
    rod(tube,red,[-.294,0,0],[.294,0,0],.081,.081,32);
    for(let s of [-1,1]){
      rod(tube,brass,[.263*s,0,0],[.307*s,0,0],.087,.088,28);
      rod(tube,dark,[.307*s,0,0],[.316*s,0,0],.068,.067,28);
      for(let j of [.075,.09,.228,.248])hoop(tube,gold,s*j,0,0,.082,.005,vec(1,0,0));
    }
    rope(tube,cream,[[-.15,0,.086],[-.06,.074,.046],[0,.085,.023],[.06,.074,.046],[.15,0,.086]],.005);
    rope(tube,gold,[[0,-.018,.112],[0,-.036,.177],[0,-.051,.308]],.006);
    rod(tube,wine,[0,0,.073],[0,0,.101],.047,.049,24);
    hoop(tube,gold,0,0,.103,.034,.0025,Z);
    const tag=tassel(tube,0,-.051,.308,.251);
    bake(tube);bake(tray);
    const stand=group(p,"传令灯",-.371,.743,-.161);
    rod(stand,dark,[0,0,0],[0,.85,0],.02);rod(stand,brass,[-.077,.811,0],[.292,.811,0],.021);
    sphere(stand,gold,0,.869,0,.032);lantern(stand,.226,.814,0,.83);bake(stand);
    let packet,rag,tea;
    return ({time,k,id})=>{
      if(id===60&&!packet)packet=nailPaper(p);
      if(id===169&&!rag)rag=indigo(p);
      if(packet){packet.root.visible=id===60;if(id===60)packet(k)}
      if(rag){rag.root.visible=id===169;if(id===169)rag(k)}
      if(id===12&&!tea){
        const service=group(p,"御案 · 盖碗压住的湿帖",0,.746,.033);
        const map=paint(wetOrder,768,480);
        object(service,new T.PlaneGeometry(.426,.263).rotateX(-PI/2),mat(0xfffcef,.95,0,{map}),0,0,0);
        const {set,fog}=palacePorcelain(T,own).covered(service,.091);
        set.position.set(-.017,.001,0);tea={service,fog}
      }
      if(tea){tea.service.visible=id===12;if(id===12)tea.fog(time)}
      tray.visible=tube.visible=id!==60&&id!==169&&id!==12;
      if(!tube.visible)return;
      tube.visible=k<.994;tube.position.y=.862+.39*k;tube.rotation.set(-.11*k,.28*k,-.25*k);
      tag.rotation.z=.11*sin(time*2.18)+.34*k;
    };
  }
  // Find the near verge without moving a route point. The planks take up
  // the unevenness under the box on the high ground at Zhuanxiangfan.
  function layLinen(p,x,z,yaw){
    const c=cos(yaw),s=sin(yaw),y=nav.floor(x,z);
    const plinth=p.userData.plinth??=Array.from({length:7},(_,i)=>
       box(group(p,'箱底垫板'),i%2?oak:wood,.152*(i-3),0,0,.153,1,.712));
    const h=(u,v)=>nav.floor(x+c*u+s*v,z-s*u+c*v,y);
    let best=Infinity,seat=0,thick=0;
    for(const dx of [.88,.58,1.18,.29,0,-.51,-.81]){
      if(dx&&!nav.clear(x+c*dx,z-s*dx,y,.52))continue;
      const a=[h(dx-.51,.362),h(dx+.51,.362),h(dx-.51,-.362),h(dx+.51,-.362),h(dx,0)];
      if(!a.every(v=>Number.isFinite(v)&&abs(v-y)<1.2))continue;
      const top=max(...a);
      const score=top-min(...a)+.35*abs(dx-.88)+.24*abs(top-y);
      if(score<best){seat=dx;best=score;thick=top-y}
    }
    p.position.set(seat,thick,0);
    for(const slat of plinth){
      const u=seat+slat.position.x,base=min(h(u,-.35),h(u,.35));
      const d=Number.isFinite(base)?min(1.45,y+thick-base+.052):0;
      slat.visible=d>.073;
      if(slat.visible){slat.scale.y=d;slat.position.y=.058-d*.5}
    }
    return anchor.localToWorld(vec(seat,.64+thick,0))
  }
  function cache(p){
    const {lid}=chest(p,0,0,0);
    const powder=group(p,'药子');
    box(powder,wine,0,.444,0,.982,.087,.582);
    for(let index=0;index<10;index++){
      let x=(index%5-2)*.165,y=.515+Math.floor(index/5)*.079;
      rod(powder,cream,[x,y,-.245],[x,y,.245],.068,.07);
      for(let s of [-1,1])rod(powder,s<0?brass:coral,[x,y,s*.151],[x,y,s*.174],.071,.071);
      sphere(powder,bronze,x,y,.242,.037,.04,.016);
    }
    for(let i=0;i<4;i++){
      const a=i*TAU/3;
      sphere(powder,iron,.755+(i<3?.111:0)*cos(a),i===3?.247:.094,.137+(i<3?.111:0)*sin(a),.093);
    }
    const sling=group(p,"药囊",-.697,0,.073);
    sphere(sling,blue,0,.238,0,.176,.242,.194);
    rod(sling,blue,[0,.411,0],[0,.504,0],.071,.124);hoop(sling,string,0,.427,0,.093,.014);
    rope(sling,string,[[0,.445,.093],[.144,.322,.107],[.167,.206,.119]],.008);bake(sling);
    bake(powder);
    let tools,ironTool,pad,bolt;
    function supply(){
      const linen=mat(0xfff1ce,.88,0,{map:weave,emissive:0x49331e,side:T.DoubleSide});
      pad=group(p,'干净的裹布');
      box(pad,blue,0,.471,0,.953,.079,.542);
      for(const x of [-.315,0,.315]){
        rod(pad,linen,[x-.145,.603,-.142],[x+.145,.603,-.142],.093,.093,22);
        for(const y of [-1,1])hoop(pad,string,x+.047*y,.603,-.142,.096,.006,vec(1,0,0));
      }
      for(let i=0;i<4;i++){
        const band=box(pad,i%2?linen:canvas,-.221,.541+.033*i,.129,.411,.031,.212);
        band.rotation.y=sin(i*2.7)*.032
      }
      bolt=group(pad,'留给顺子的一卷',.231,.628,.168);
      rod(bolt,linen,[-.153,0,0],[.153,0,0],.112,.112,28);
      for(const s of [-1,1]){
        hoop(bolt,canvas,.155*s,0,0,.092,.004,vec(1,0,0));
        hoop(bolt,canvas,.155*s,0,0,.052,.003,vec(1,0,0));
      }
      // Loose end falls over the brass clasp, visible beyond the horse's ear.
      sheet(bolt,linen,14,24,(u,v)=>{
        const k=max(0,v-.418);
        return [(u-.5)*(.289+.014*sin(v*17)),.114-.119*min(1,v*3.6)**2-.613*k+.009*cos(16*u+3*v),
          .013+.218*sin(min(1,v*2.5)*PI*.5)+.016*sin(4*v)+.007*sin(u*14)]
      });
      bake(pad);bake(bolt)
    }
    return ({k,id,done,after})=>{
      const cut=id===87||id===273,dress=gardenDressing(id);
      if(dress&&!pad)supply();
      powder.visible=!dress;
      if(pad){
        pad.visible=dress;
        const take=done?ease(after/.47):0;
        bolt.visible=take<1;
        bolt.position.set(.231,.628+.321*take,.168+.524*take);
        bolt.rotation.x=-.331*take
      }
      if(cut&&!tools){
        tools=group(lid,'截火钳 · 扣在箱盖里',0,-.014,.438);
        const hemp=mat(0xdab57c,.9,0,{map:weave,emissive:0x56351a});
        box(tools,hemp,0,0,0,.487,.018,.492);
        for(const s of [-1,1]){
          box(tools,wine,.201*s,-.01,0,.012,.005,.462);
          for(const h of [-1,1])sphere(tools,brass,.205*s,-.018,.212*h,.016,.013,.016);
          rod(tools,bronze,[.102*s,0,-.131],[.102*s,-.087,-.131],.009);
          rod(tools,brass,[.102*s,-.087,-.131],[.061*s,-.087,-.131],.01)
        }
        bake(tools);
        const shears=makeGardenNippers(T,tools,own);
        shears.pose(.48);shears.frame.position.set(0,-.052,.051);
        shears.frame.rotation.x=PI;
        ironTool=shears.frame
      }
      if(tools){
        tools.visible=cut;
        ironTool.visible=!done
      }
      lid.rotation.x=cut||dress?-1.51-.286*k:-.27-1.71*k
    };
  }
  function bell(p){
    // The end of the log strikes the sound bow, then rebounds. Leave
    // room under the beam for that travel even during the backswing.
    beamFrame(p,2.17,2.04);shadow(p,0,0,2.67,1.12);
    const hanging=group(p,"铜钟",0,1.89,0);
    hoop(hanging,iron,0,-.085,0,.091,.018,Z);
    spindle(hanging,bronze,0,0,0,[[.303,-.982],[.352,-.989],[.365,-.974],[.364,-.939],[.318,-.884],[.284,-.793],
      [.252,-.517],[.241,-.358],[.22,-.275],[.169,-.238],[.099,-.221],[.077,-.173],[.052,-.156],[0,-.156]],48);
    for(let y of [-.928,-.881,-.58,-.548,-.347,-.313]){
      const r=y<-.9?.354:y<-.88?.32:y<-.5?.26:.237;hoop(hanging,brass,0,y,0,r,.009);
    }
    for(let i=0;i<16;i++){
      let a=i*TAU/16;
      for(let j=0;j<3;j++)sphere(hanging,brass,.248*sin(a),-.399-.052*j,.248*cos(a),.016);
      if(i%2===0)rope(hanging,brass,[[.299*sin(a-.18),-.81,.299*cos(a-.18)],[.269*sin(a),-.651,.269*cos(a)],[.299*sin(a+.18),-.81,.299*cos(a+.18)]],.009);
    }
    rod(hanging,iron,[0,-.196,0],[0,-1.061,0],.017);sphere(hanging,brass,0,-.956,0,.082,.129,.082);
    const fissure=group(hanging,"裂纹");
    for(let a of [-.5,.071,.63])rope(fissure,black,Array.from({length:8},(_,j)=>{
      const r=[.357,.356,.329,.308,.302,.295,.286,.281][j],y=-.973+.029*j;
      return [r*sin(a+.04*sin(j*4)),y,r*cos(a+.04*sin(j*4))];
    }),.006);
    bake(fissure);
    const pull=tassel(hanging,0,-1.065,0,.56,red);bake(hanging);
    const striker=group(p,"撞槌",.681,1.895,0);
    for(let s of [-1,1]){
      const x=.129*s;
      rod(striker,string,[x,0,0],[x,-.749,-.068],.009);
      rod(striker,string,[x,0,0],[x,-.749,.068],.009);
      hoop(striker,bronze,x,-.754,0,.071,.009,vec(1,0,0));
      hoop(p,iron,.681+x,1.887,0,.046,.011,Z)
    }
    rod(striker,oak,[-.217,-.754,0],[.21,-.754,0],.072,.063,22);
    rod(striker,cedar,[-.219,-.754,0],[-.212,-.754,0],.068,.068,22);
    const knot=tassel(striker,.13,-.823,0,.294,red);
    bake(striker);
    return ({id,done,shot,after,time})=>{
      fissure.visible=id===269;
      const impact=shot?0:.18,age=max(0,after-impact);
      const wave=done?Math.exp(-age*.772)*(shot?.61:1):0;
      hanging.rotation.z=-.169*wave*sin(7.96*age);
      const hand=done&&!shot;
      striker.rotation.z=!hand?0:after<impact?
        .106*sin(after*PI/impact)-.258*(after/impact)**2:
        -.258*cos(age*10.42)*Math.exp(-2.62*age);
      knot.rotation.z=-striker.rotation.z*.685+(hand?.364*wave*sin(8.91*age):0);
      pull.rotation.z=.254*wave*sin(9.2*age)-.057*wave*sin(6.42*age)+.012*sin(time*2.6);
    };
  }
  // Smaller clues in the chapter text are attached to the existing props.
  function books(p,x,y,z,n){
    const stack=group(p,"线装书",x,y,z);
    for(let i=0;i<n;i++){
      let book=group(stack,"书册",.036*sin(2*i),i*.051,0);
      book.rotation.y=.18*cos(i*2.4);
      box(book,cream,0,.02,0,.288,.036,.39);
      for(let y of [0,.04])box(book,i%2?blue:moss,0,y,0,.301,.007,.402);
      box(book,i%2?blue:moss,-.145,.022,0,.016,.05,.401);
      box(book,cream,.081,.046,-.07,.061,.002,.173);
      for(let j=0;j<5;j++){
        const z=.074*(j-2);
        rope(book,canvas,[[-.115,0,z],[-.156,.003,z],[-.156,.043,z],[-.115,.046,z]],.0025);
      }
      bake(book);
    }
    return stack;
  }
  function tablet(p,x,y,z,size=1){
    const tag=group(p,"腰牌",x,y,z);tag.scale.setScalar(size);
    box(tag,cedar,0,0,0,.104,.212,.018);
    for(let sign of [-1,1]){
      box(tag,oak,.047*sign,0,.011,.005,.207,.004);
      box(tag,oak,0,sign*.099,.011,.098,.005,.004);
    }
    for(let i=0;i<5;i++){
      box(tag,dark,.006,.047-.021*i,.011,.027+.009*sin(3*i),.004,.003,0,0,.08*i);
      box(tag,oak,-.016,.047-.021*i,.011,.008,.011,.003);
    }
    hoop(tag,bronze,0,.077,.013,.01,.003,Z,12);
    box(tag,wine,0,-.073,.011,.027,.023,.003);
    return bake(tag);
  }
  function lootDetails(p){
    let volumes=group(p,"书匣"),casework=group(p,"琴匣"),badges=group(p,"失物腰牌");
    books(volumes,-.349,.396,.018,7);books(volumes,.013,.398,.032,4);
    books(volumes,.849,.017,-.093,3);
    for(let j=0;j<5;j++){
      const a=.035*j-.12;
      box(volumes,cream,.578+j*.097,.014+.003*j,.525,a+.37,.006,.394,0,j*.7);
    }
    const qin=group(casework,"断弦",-.061,.814,-.081);
    qin.rotation.set(.051,-.078,-.172);
    box(qin,wine,0,0,0,1.28,.091,.306);box(qin,red,0,.044,0,1.219,.039,.273);
    for(let s of [-1,1]){
      box(qin,brass,s*.618,.008,0,.035,.136,.312);
      box(qin,oak,s*.526,.074,0,.022,.031,.208);
    }
    for(let i=-3;i<=3;i++){
      let z=.029*i;
      rope(qin,cream,[[-.57,.052,z],[-.526,.092,z],[.526,.092,z],[.571,.052,z]],.0015);
      sphere(qin,brass,-.559,.076,z,.007);
    }
    bake(qin);books(casework,-.219,.397,.014,4);
    for(let i=0;i<9;i++){
      const td=tablet(badges,-.534+.088*i,.651+.009*sin(i),.04+.076*cos(i*3.1),1.48);
      td.rotation.set(-.711,.03*i-.167,.11*cos(i*1.6));
    }
    box(badges,blue,-.171,.501,0,.814,.196,.454);
    box(badges,oak,-.171,.568,-.125,.821,.261,.075);
    for(let o of [volumes,casework,badges])bake(o);
    return chapter=>{
      volumes.visible=chapter===3||chapter===16;
      casework.visible=chapter===9;badges.visible=chapter===19;
      return !(volumes.visible||casework.visible||badges.visible);
    };
  }
  function paddle(p,x,y,z){
    let o=group(p,"短桨",x,y,z);
    rod(o,wood,[0,0,0],[0,1.795,0],.026,.027);
    rod(o,oak,[-.104,1.79,0],[.104,1.79,0],.029);
    sphere(o,cedar,0,.377,0,.107,.367,.027);
    box(o,wood,0,.391,.024,.022,.626,.008);
    for(let y of [.703,.728,.753,.778])hoop(o,string,0,y,0,.027,.007);
    o.rotation.z=-.328;return bake(o);
  }
  function loot(p){
    const {lid}=chest(p,0,0,0,1.31);
    const porcelain=paint(gardenCobalt);
    const china=mat(0xffffff,.2,.04,{map:porcelain}),inside=mat(0xd4d3c2,.33);
    function bottle(x,y,z,r){
      const vase=group(p,"青花缠枝瓶",x,y,z);vase.scale.setScalar(r);
      spindle(vase,china,0,0,0,[[.092,0],[.112,.01],[.108,.031],[.113,.064],[.158,.153],[.177,.228],[.173,.289],[.152,.332],
        [.108,.367],[.077,.401],[.067,.428],[.066,.543],[.088,.577],[.107,.588],[.112,.6],[.111,.611],[.098,.61]],56);
      rod(vase,inside,[0,.587,0],[0,.59,0],.092);hoop(vase,brass,0,.603,0,.109,.004);
      return bake(vase);
    }
    const extras=lootDetails(p);
    const a=bottle(-.298,.365,.047,1.18),b=bottle(.061,.424,-.048,.936);
    box(p,coral,0,.338,0,1.224,.106,.593);
    for(let i=0;i<3;i++){
      box(p,i===1?blue:silk,.42,.444+i*.092,.019,.314,.086,.428,0,.021*i);
      box(p,coral,.411,.446+i*.092,.019,.046,.088,.438);
    }
    for(let i=0;i<5;i++){
      let x=i*.045-.163;
      sphere(p,silk,x,.475,.216,.112,.091,.14);
    }
    const coil=tassel(p,.406,.584,.373,.365);
    const trunk=group(p,"散落箱笼",-.976,0,-.197);
    box(trunk,blue,0,.146,0,.48,.29,.41);box(trunk,brass,0,.157,0,.041,.295,.424);
    box(trunk,cream,0,.308,0,.422,.026,.376);trunk.rotation.y=.231;bake(trunk);
    return ({time,k,chapter})=>{
      a.visible=b.visible=extras(chapter);
      lid.rotation.x=-1.954+.251*k;a.position.y=.365+.091*sin(k*PI);b.rotation.z=.041*sin(k*PI);
      coil.rotation.z=.115*sin(time*1.72);
    };
  }
  function keg(p,x,y,z,scale){
    const barrel=group(p,"箍桶",x,y,z);barrel.scale.setScalar(scale);
    const profile=[[.258,.017],[.274,.038],[.295,.18],[.312,.354],[.307,.531],[.278,.698],[.267,.745],[.247,.743]];
    spindle(barrel,wood,0,0,0,profile,40);
    rod(barrel,oak,[0,.714,0],[0,.741,0],.251,.253,36);
    for(let i=0;i<18;i++){
      let a=TAU*i/18;
      rope(barrel,oak,profile.slice(0,7).map(([r,h])=>[r*sin(a),h,r*cos(a)]),.0039);
    }
    for(let [h,r] of [[.069,.285],[.181,.303],[.56,.313],[.69,.29]]){
      rod(barrel,iron,[0,h-.026,0],[0,h+.026,0],r,r,36);
      for(let i=0;i<8;i++)sphere(barrel,bronze,r*sin(i*TAU/8),h,r*cos(i*TAU/8),.011);
    }
    rod(barrel,black,[0,.741,0],[0,.755,0],.045);shadow(barrel,0,0,1.07,.86);
    return bake(barrel);
  }
  const cloudMap=paint((c,w,h)=>{
    for(let j=0;j<28;j++){
      const x=64+62*(rand()-.5),y=64+62*(rand()-.5);
      const g=c.createRadialGradient(x,y,0,x,y,14+rand()*13);
      g.addColorStop(0,"#ffffff9c");g.addColorStop(1,"#ffffff00");fill(c,g,0,0,w,h);
    }
  },128);
  function wisps(p,x,y,z,light=false){
    const sprites=Array.from({length:8},(_,i)=>{
      const mat=own(new T.SpriteMaterial({color:light?0xeadfc6:0x645f5b,map:cloudMap,transparent:true,opacity:0,depthWrite:false}));
      let node=new T.Sprite(mat);p.add(node);return node;
    });
    return (time,k=1,at)=>{
      sprites.forEach((n,i)=>{
        const f=(time*.58+i/8)%1;
        n.position.set(x+f*.248+.048*sin(i+time*2),y+f*.97,z+sin(2*i)*f*.17);
        if(at)n.position.add(at);
        n.scale.setScalar((.123+.406*f)*(light?1.53:1));n.material.rotation=i+time*.73;
        n.material.opacity=k*.63*(1-f)**2;
      });
    };
  }
  const ember=mat(0xfc8c31,.66,0,{emissive:0xff5c1c,emissiveIntensity:2.2});
  function snips(p){
    const shears=makeGardenNippers(T,p,own),tool=shears.frame;
    const skin=mat(0xe7ad81,.78,.02,{vertexColors:true,emissive:0x4b2b1a}),
      coat=mat(0x2c4949,.9,.01,{emissive:0x0d1718});
    const wrists=[-1,1].map(d=>{
      // BDA is a skin buffer shared with the first-person view.
      const palm=new T.Mesh(BDA(d<0?1:0),skin);tool.add(palm);
      const sleeve=group(tool,'绣边缎袖');
      rod(sleeve,coat,[0,.014,0],[0,.577,0],.053,.093,15);
      rod(sleeve,cream,[0,.006,0],[0,.021,0],.045,.051,15);
      rod(sleeve,gold,[0,.029,0],[0,.036,0],.055,.056,15);
      bake(sleeve);
      return {palm,sleeve,d}
    });
    const fromEye=new T.Matrix4(),across=new T.Quaternion(),back=new T.Quaternion(),point=vec();
    return (attending,pressure,after,heat)=>{
      tool.visible=!!attending;
      if(!tool.visible)return;
      // Both elbows remain below the moving camera, including the first
      // half-step toward the barrel and the recoil on letting go.
      const {camera,reach}=attending;
      const away=ease((after-.037)/.304);
      const bite=ease((pressure-.48)/.519)**1.67-.45*away;
      const forward=ease((pressure-.08)/.357)*(1-away);
      shears.pose(bite);shears.glow(heat);
      skin.emissive.setRGB(.045+.145*heat,.014+.067*heat,.007+.021*heat);
      fromEye.copy(anchor.matrixWorld).invert().multiply(camera.matrixWorld);
      across.setFromRotationMatrix(fromEye);
      point.set(.02+.032*(1-forward),1.164+.041*(1-forward),.112+.133*(1-forward));
      tool.position.set(.074,-.496-.17*away,-.49).applyMatrix4(fromEye).lerp(point,reach);
      back.setFromEuler(tool.rotation.set(-.087*(1-forward),.08*(1-forward),.046*sin(pressure*PI)));
      tool.quaternion.copy(across).slerp(back,reach);
      back.copy(tool.quaternion).invert();
      for(const {palm,sleeve,d} of wrists){
        shears.grasp(palm,d);sleeve.position.copy(palm.position);
        point.set(d*.422,-.414,.116).applyMatrix4(fromEye);
        point.sub(tool.position).applyQuaternion(back).sub(palm.position);
        sleeve.scale.y=max(.83,point.length()/.577);
        sleeve.quaternion.setFromUnitVectors(Y,point.normalize());
        palm.morphTargetInfluences[4]=.84+.088*bite
      }
    }
  }
  function fuse(p){
    keg(p,0,0,0,1.33);keg(p,.712,0,-.167,.888);keg(p,-.626,0,-.397,.957);
    const plain=group(p,'引线'),wick=group(p,'荷院 · 双股捻');
    rope(plain,string,[[0,1.002,0],[.062,1.16,.044],[.24,1.135,.221],[.335,1.088,.289]],.018);
    const fibre=mat(0xf7c87a,.91,.01,{emissive:0x7c3713});
    function twist(parent,points,count){
      const line=new T.CatmullRomCurve3(points.map(v=>vec(...v)));
      const n=count*7,q=line.computeFrenetFrames(n,false);
      for(let i=0;i<3;i++){
        const points=[];
        for(let j=0;j<=n;j++){
          const a=j*TAU/7+i*TAU/3;
          points.push(line.getPointAt(j/n).addScaledVector(q.normals[j],.007*cos(a))
            .addScaledVector(q.binormals[j],.007*sin(a)))
        }
        const path=new T.CatmullRomCurve3(points);
        object(parent,new T.TubeGeometry(path,n,.0069,6,false),[fibre,cream,canvas][i])
      }
    }
    twist(wick,[[0,1.002,0],[.016,1.099,.008],[.02,1.164,.01]],5);
    for(let j=0;j<3;j++)hoop(wick,j?red:gold,.015,1.062+j*.007,.004,.019,.004,Y,13);
    const loose=group(wick,'甩落的火头',.02,1.164,.01);
    twist(loose,[[0,0,0],[.01,.097,.002],[.161,.184,.033],[.32,.086,.116]],14);
    bake(loose);
    // Only the water house can be flooded. The wet patch and rivulets
    // stay on the same lid after the burning end has been clipped off.
    const soaked=group(p,'水房 · 浸湿的捻根');
    const water=mat(0x183139,.145,.164,{emissive:0x0e1922,transparent:true,opacity:.441,depthWrite:false});
    const glint=mat(0xa5e3ea,.12,.5,{emissive:0x548793});
    const sheen=group(soaked,'水迹');
    // Preserve grain through the stain. A ragged edge, brighter on the
    // raised side, a few drops caught in the troughs between planks.
    const stain=sphere(soaked,water,.008,.992,.014,.271,.014,.257,47);
    const surface=stain.geometry.attributes.position;
    for(let i=0;i<surface.count;i++){
      const x=surface.getX(i),z=surface.getZ(i),theta=Math.atan2(x,z);
      const stretch=1+.097*sin(5*theta)+.067*sin(9*theta+.4)+.033*sin(12*theta-.6);
      surface.setXYZ(i,x*stretch,surface.getY(i),z*stretch);
    }
    stain.geometry.computeVertexNormals();
    for(let j=0;j<8;j++){
      const a=1.659*j,r=.286+.018*sin(2.4*j);
      sphere(sheen,water,r*cos(a),.999,r*sin(a),.011+.008*sin(j),.006,.007);
    }
    for(let i=0;i<11;i++){
      const a=2.4*i,d=.166+.065*cos(i);
      sphere(sheen,glint,d*sin(a),1.006,d*cos(a),.009+.006*cos(i),.002,.003);
      if(i<4){
        sphere(sheen,water,.014+.016*cos(a),1.139-.022*i,.01+.016*sin(a),.008,.014,.009);
        sphere(sheen,glint,.014+.016*cos(a),1.144-.022*i,.018+.016*sin(a),.003,.003,.003)
      }
    }
    bake(sheen);
    const beads=Array.from({length:4},()=>sphere(soaked,glint,0,0,0,.008,.014,.008));
    const bridge=group(p,'通往桥脚的绳套');
    rope(bridge,string,[[.06,1.16,.04],[.147,1.17,-.093],[.248,1.029,-.308],[.245,.671,-.49],[.163,.074,-.658],[.08,.014,-1.1]],.022);
    const cover=group(bridge,'铁箍',-.171,1.01,.012);
    for(const z of [-.08,.063]){
      rope(cover,bronze,[[0,0,z],[.05,.218,z],[.246,.278,z],[.344,.204,z],[.38,.007,z]],.016);
      sphere(bridge,iron,-.16,1.018,.012+z,.043,.046,.031)
    }
    for(let i=0;i<4;i++)rod(cover,i%2?oak:wood,[.331-.065*i,.232+.027*sin(i),-.08],[.331-.065*i,.232+.027*sin(i),.063],.033,.033,8);
    bake(cover);
    let press;
    const charge=group(p,"捻火",.335,1.088,.289);
    const light=own(new T.MeshBasicMaterial({color:0xffe491}));
    sphere(charge,ember,0,0,0,.019,.014,.019);
    const tongue=Array.from({length:5},(_,i)=>{
      const x=.013*sin(i*1.87),z=.013*cos(i*1.87);
      return rod(charge,i%2?ember:light,[x,-.007,z],[x+.019,.058+.023*cos(i),z+.003],.008,.001,7)
    });
    const halo=thresholdHalo(T,charge);
    own(halo.material);own(halo.material.map);halo.scale.setScalar(.333);
    const sparks=Array.from({length:16},(_,i)=>sphere(charge,i%3?ember:light,0,0,0,.002,.011,.002,6));
    const smoke=wisps(p,0,0,0);
    for(let a of [-1,1]){
      const xLine=Array.from({length:15},(_,j)=>{
        const t=j/7-1,d=t*.26;
        return [d,.521+a*t*.161,sqrt(.42**2-d*d)];
      });
      rope(p,coral,xLine,.021);
    }
    return ({time,k,done,id,pressure,after,attending,diverted,keg})=>{
      const first=!!keg;
      soaked.visible=id===166&&!!diverted;
      if(soaked.visible){
        for(const [i,bead] of beads.entries()){
          const u=(time*1.366+.214*i)%1;
          bead.position.set(.016+.036*sin(21*i),1.151-.14*u*u,.037+.02*i*u);
          bead.scale.set(.62+.58*u,1.31-.84*u,.94)
        }
      }
      plain.visible=!first;bridge.visible=id===92;wick.visible=first;
      cover.rotation.z=1.825*k;
      if(first&&!press)press=snips(p);

      if(first){
        // Once free, the lit end springs off the far edge of the barrel.
        // Releasing even just short of the bite keeps both strands lit.
        loose.position.set(.02+1.61*after,1.164+after*(1.187-4.9*after),.01+.514*after);
        loose.rotation.set(-.6*after,2.07*after,-2.7*after);
        loose.visible=after<.598;
        charge.position.set(.32,.086,.116).applyQuaternion(loose.quaternion).add(loose.position)
      }else charge.position.set(.335,1.088,.289);
      const strength=(done?1-ease(after/(first?.282:.157)):1)*(soaked.visible?.711:1);
      charge.visible=strength>.01;
      const flicker=options.flash===0?0:1;
      halo.material.opacity=.89+.091*flicker*cos(time*19);
      if(press)press(first&&attending,done?1:pressure,after,strength*halo.material.opacity);
      for(let i=0;i<tongue.length;i++){
        tongue[i].rotation.z=-.26+.347*sin(time*13+i*6.33);
        tongue[i].scale.y=.831+.325*sin(time*23+i)
      }
      charge.scale.setScalar(strength*(1+.11*flicker*cos(time*29)));
      for(let j=0;j<sparks.length;j++){
        const f=(time*2.71+j*.313)%1,a=j*1.7,r=f*(.156+.052*sin(a));
        sparks[j].position.set(r*cos(a),f*(.531-f*.55),r*sin(a));
        sparks[j].rotation.z=-.74*cos(a)*f;sparks[j].scale.setScalar(1-f*.72);
      }
      smoke(time,strength,charge.position);
    };
  }
  // Named speakers keep one face and outfit across appearances. Only the current
  // chapter's principal stop uses their props. Diversions use ordinary staff.
  const people={
    elder:["老兵","duty",57,3067,"liang"],
    wei:["老魏","duty",57,791],an:["安师父","attendant",54,991],aman:["阿满","boatman",31,643],
    zhou:["周砚白","clerk",46,511],stone:["小石头","attendant",19,663],sun:["孙师傅","gardener",46,973],
    ge:["葛三","gardener",38,861],tao:["陶七","player",27,787],shen:["沈槐","records",48,685],
    liang:["梁守义","duty",39,429],luo:["罗平","attendant",51,327],cheng:["成安","player",22,259],
    liu:["柳四","boatman",48,1079,"aman"],
    cobbler:["周五","gardener",39,1711,"ge"],runner:["毛豆","boatman",22,1591,"aman"],
    lu:["陆叔","gardener",51,983,"sun"],tong:["铜匠","boatman",57,1353,"aman"],
    ning:["小宁","attendant",18,1781,"an"],heng:["阿衡","gardener",23,1913,"ge"],
    guan:["关九","gardener",58,875],geng:["冯六","duty",43,185]
  };
  const leadCast={1:"wei",2:"an",3:"aman",4:"aman",5:"zhou",6:"zhou",7:"stone",9:"sun",11:"ge",
    13:"tao",14:"tao",16:"aman",17:"zhou",18:"zhou",19:"shen",20:"shen",21:"liang",22:"liang",24:"tao",
    25:"luo",26:"luo",27:"cheng",28:"cheng",29:"zhou",32:"liang",33:"zhou",35:"tao",36:"aman",37:"aman",
    38:"aman",39:"stone",40:"stone",41:"tao",43:"liang",45:"wei",46:"stone"};
  const cast=new Map(),costumes=new Map();
  function costume(key){
    if(costumes.has(key))return costumes.get(key);
    const id=people[key]?.[4]||key;
    const torso=new T.Group(),waist=new T.Group(),wrist=new T.Group();
    if(id==="ninth"){
      // The sabre stayed on the paving at the palace. A narrow strip
      // of the old sleeve now binds the wrist Shunzi saw reaching out.
      for(let i=-1;i<=1;i++){
        const turn=hoop(wrist,i?cream:string,0,.037+i*.019,0,.047,.012);
        turn.rotation.z=i*.077
      }
      rope(wrist,cream,[[.037,.058,0],[.056,.038,.004],[.067,-.018,.028]],.008);
    }else if(id==="an"||id==="stone"){
      const t=tablet(torso,0,-.239,.166,id==="stone"?.72:.645);t.rotation.x=.075;
      for(let s of [-1,1])rope(torso,id==="stone"?coral:string,
        [[.076*s,.002,.048],[.088*s,-.081,.115],[.046*s,-.146,.154],[.003*s,-.194,.179]],.005);
      const script=paint((c,w,h)=>{
        fill(c,"#e0b370",0,0,w,h);outline(c,"#553422",5,4,4,w-8,h-8);
        c.font="bold 80px STKaiti, KaiTi, serif";c.textAlign="center";c.fillStyle="#492d20";
        if(id==="an")c.fillText("安",64,117);else{c.fillText("小",64,84);c.fillText("石",64,167)}
      },128,192);
      object(t,new T.PlaneGeometry(.086,.133),mat(0xffffff,.67,.02,{map:script}),0,0,.017);
      if(id==="an"){
        for(let j=0;j<3;j++){
          let x=.126+.023*j;
          rod(waist,dark,[x-.027,-.081,.115],[x,.137+.024*j,.109],.011);
          rod(waist,iron,[x,.138+.024*j,.109],[x+.005,.178+.024*j,.102],.009,.004);
        }
        box(waist,brass,.145,.019,.123,.094,.046,.021);
      }else tassel(waist,-.148,.036,.101,.203,red);
    }else if(id==="aman"){
      // The native boatman already wears a woven bamboo hat.
      for(let j=0;j<3;j++)hoop(waist,string,-.181,-.077,.093+j*.014,.092-.006*j,.009,Z);
      rope(waist,string,[[-.17,.032,.102],[-.11,-.066,.143],[-.159,-.28,.118]],.009);
      for(let s of [-1,1])rope(torso,blue,[[s*.078,-.003,.073],[s*.085,-.044,.113],[.018,-.081,.147]],.019);
      sphere(torso,blue,.018,-.084,.145,.026);
      rod(torso,blue,[.021,-.088,.143],[.083,-.199,.143],.017,.026);
    }else if(id==="zhou"){
      const trunk=group(waist,"侍医药匣",.226,-.081,.072);
      box(trunk,dark,0,0,0,.234,.178,.16);
      box(trunk,oak,0,.071,0,.243,.056,.168);
      for(let s of [-1,1]){
        box(trunk,brass,.084*s,0,0,.018,.207,.171);
        rope(trunk,string,[[.09*s,.001,0],[.105*s,.127,0],[0,.185,0]],.008);
      }
      box(trunk,brass,0,.04,.088,.048,.066,.008);sphere(trunk,black,0,.038,.095,.006);
      box(trunk,cream,0,-.044,.084,.072,.043,.006);box(trunk,wine,0,-.044,.089,.026,.019,.004);
      bake(trunk);
      rope(torso,oak,[[-.149,-.034,-.024],[-.112,-.048,.098],[.018,-.181,.159],[.136,-.294,.117],[.218,-.358,.061]],.016);
    }else if(id==="tao"){
      const bag=group(waist,"左侧信袋",.179,-.065,.09);
      box(bag,oak,0,0,0,.169,.235,.081,0,.19);
      box(bag,coral,0,.069,.048,.17,.107,.017,0,.19);
      sphere(bag,brass,.007,.032,.064,.017,.016,.005);bake(bag);
      rope(torso,dark,[[-.114,.014,.033],[-.091,-.057,.123],[0,-.166,.159],[.148,-.33,.119],[.186,-.421,.108]],.017);
      hoop(waist,jade,-.104,-.076,.136,.038,.011,Z);
      rope(waist,coral,[[-.103,.048,.119],[-.13,.003,.122],[-.104,-.044,.139]],.006);
    }else if(id==="liang"){
      const sword=group(waist,"铜装腰刀",.216,-.063,-.03);
      sword.rotation.x=.62;
      rod(sword,black,[0,-.721,0],[0,.097,0],.027,.037,10);
      for(let h of [-.709,-.146,.016,.082])rod(sword,brass,[0,h,0],[0,h+.034,0],.036);
      rod(sword,brass,[0,.103,0],[0,.117,0],.071,.071,20);
      rod(sword,oak,[0,.118,0],[0,.314,0],.018);
      for(let j=0;j<7;j++)hoop(sword,dark,0,.137+.025*j,0,.017,.005);
      sphere(sword,brass,0,.319,0,.022);bake(sword);
      for(let s of [-1,1])rope(torso,coral,[[.128*s,-.023,0],[.127*s,-.046,.086],[0,-.134,.154]],.014);
      sphere(torso,brass,0,-.135,.154,.034,.037,.011);
    }else if(id==="wei"){
      hoop(waist,brass,-.141,-.039,.125,.057,.009,Z);
      for(let i=0;i<3;i++){
        let x=-.187+.042*i;
        box(waist,bronze,x,-.135,.132,.018,.144,.018);
        box(waist,brass,x+.012,-.199,.132,.042,.019,.023);
      }
      for(let i=0;i<4;i++)hoop(waist,string,.173,-.074,.105+i*.016,.093+i*.004,.011,Z);
    }else if(id==="ge"||id==="luo"||id==="cheng"){
      const tools=group(waist,"工匠工具袋",.143,-.015,.117);
      box(tools,id==="ge"?wine:dark,0,0,0,.15,.163,.056);
      for(let j=0;j<3;j++){
        rod(tools,cedar,[-.044+.043*j,.063,0],[-.071+.069*j,.17+.014*j,0],.012);
        box(tools,id==="ge"?red:iron,-.071+.069*j,.191+.014*j,0,.032,.058,.016);
      }
      bake(tools);
      if(id!=="ge"){
        hoop(waist,brass,-.118,-.037,.129,.044,.008,Z);
        for(let i=0;i<12;i++)box(waist,brass,-.118+.051*sin(i*PI/6),-.037+.051*cos(i*PI/6),.128,.016,.016,.016,0,0,-i*PI/6);
      }
    }else if(id==="shen"){
      tassel(waist,.135,.041,.112,.263,blue);
      for(let i=0;i<4;i++)hoop(waist,cream,-.149,-.079,.14+i*.007,.071+i*.004,.004,Z);
    }
    for(let j=-1;j<=1;j++)rod(wrist,j===0?wine:cream,[0,.021*j-.012,0],[0,.021*j+.012,0],.043,.041,18);
    bake(waist);bake(torso);bake(wrist);
    const gear={torso,waist,wrist};costumes.set(key,gear);return gear;
  }
  function retire(a){
    a.g.removeFromParent();delete a.g.userData.storyHold;
    for(const prop of Object.values(a.kit))prop.removeFromParent();
    a.dispose?.();
  }
  function actor(id){
    if(cast.has(id)){
      const a=cast.get(id);cast.delete(id);cast.set(id,a);return a;
    }
    // Retain only a handful of full-resolution faces at once.
    if(cast.size>=5){const [key,value]=cast.entries().next().value;retire(value);cast.delete(key)}
    const a=castActor(id);
    cast.set(id,a);return a
  }
  // A neighbour may stand by the river at the same time as the
  // speaker at the next stop. Share the fittings, never the skeleton.
  function castActor(id,guest=false){
    let [name,role,age,seed]=people[id]||["园中人","attendant",29+(+id%17),+id];
    const a=createPerson(seed,guest?{age,role,level:1}:{age,role});
    a.g.name="行军 · "+name;
    const gear=costume(id);
    a.kit=guest?Object.fromEntries(Object.entries(gear).map(([k,g])=>[k,g.clone()])):gear;
    if(id==="stone")a.g.scale.multiplyScalar(.929);
    (a.costume?.collar||a.g).add(a.kit.torso);
    (a.costume?.belt||a.g).add(a.kit.waist);
    if(a.rightHand)a.rightHand.add(a.kit.wrist);
    return a;
  }
  function clothInterval(distance2){
    if(options.vis===0)return distance2>24*24?.21:distance2>11*11?.115:0;
    return distance2>38*38?.15:distance2>20*20?.082:0
  }
  function person(p,seed,x,y,z){
    const a=group(p,"园中人",x,y,z);shadow(a,0,0,.96,.714);
    let angle=0,hand=0,protect=0,wounded=0,prev,age=0;
    const held=vec();
    function reach(side,limb){
      if(side<0&&(hand||protect))limb.wrist.lerp(held.set(-.289,1.521+.081*hand,.189),max(hand,protect));
      if(side>0&&wounded)limb.wrist.lerp(held.set(-.054,1.151,.24),wounded);
      if(side<0&&wounded)limb.wrist.lerp(held.set(-.154,.882,.296),wounded);
    }
    function update(state,sitting,injury,lift=0){
      const {time,dt,k,alarm,local,identity}=state;
      const id=identity||[1367,24091,4473][state.station%3]||seed;
      const native=cast.get(id)||actor(id);
      if(native.g.parent!==a){
        prev?.g.removeFromParent();prev=native;a.add(native.g);
        native.g.userData.storyHold=reach;angle=0;age=1;
      }
      wounded=injury;hand=lift;protect=alarm*.77;
      const target=Math.atan2(local.x-a.position.x,local.z-a.position.z);
      const goal=sitting?max(-.31,min(.31,target)):target;
      angle+=Math.atan2(sin(goal-angle),cos(goal-angle))*min(1,dt*5.8);
      a.rotation.y=angle;
      native.g.rotation.set(.176*injury+.089*alarm,0,0);
      native.g.position.set(0,sitting?-.289:0,0);
      for(let part of native.g.children)if(part.name.endsWith(" · shoe"))part.visible=seed!==24091||injury<.61;
      native.kit.wrist.visible=seed===24091&&injury>.04;
      if(seed===24091){
        native.g.position.set(0,-.437*injury,-.057*injury);
        native.g.rotation.z=.126*injury;
      }
      // Update the actual location and response on every step. Cloth and
      // hand skinning need fewer samples when the witness is far away.
      age+=dt;
      const range=(local.x-a.position.x)**2+(local.z-a.position.z)**2;
      if(age<clothInterval(range))return;
      const span=min(.15,age);age=0;
      native.pose({time,dt:span,phase:0,speed:0,seated:sitting,look:max(-.43,min(.43,target-angle)),
        lower:injury*.36+.21*alarm,greet:.28*k,attention:1-injury*.7,speak:lift*.57});
    }
    update.root=a;return update;
  }
  function rescue(p){
    const helper=person(p,24091,-.035,0,.029);
    const stool=group(p,"折损坐墩",-.099,0,-.364);
    box(stool,wood,0,.145,0,.658,.289,.449);
    box(stool,dark,0,.31,0,.693,.043,.471);
    for(let s of [-1,1])box(stool,iron,s*.221,.167,0,.074,.335,.478);
    bake(stool);
    const basket=group(p,"木匠工具篓",.61,0,.183);
    spindle(basket,cedar,0,0,0,[[.168,.01],[.209,.303],[.211,.327],[.187,.326],[.146,.027]],30);
    for(let j=0;j<12;j++)hoop(basket,wood,0,.036+.025*j,0,.172+j*.0033,.007);
    rod(basket,dark,[-.055,0,0],[.13,.585,.043],.021);
    box(basket,iron,.126,.556,.043,.195,.076,.07,0,.07,-.262);
    box(basket,oak,-.041,.233,-.035,.055,.458,.046,.141,0,.239);
    rope(basket,string,[[-.184,.287,0],[-.125,.483,0],[0,.55,0],[.145,.481,0],[.195,.293,0]],.019);
    bake(basket);
    const paintPot=group(p,"朱砂与排刷",.421,0,.433);
    rod(paintPot,oak,[0,.016,0],[0,.238,0],.123,.151,24);
    hoop(paintPot,iron,0,.241,0,.149,.012);
    rod(paintPot,red,[0,.236,0],[0,.252,0],.145,.144,24);
    box(paintPot,cedar,.051,.306,0,.047,.281,.022,0,0,-.36);bake(paintPot);
    const medicine=group(p,"药囊",.49,0,.257);
    sphere(medicine,blue,0,.14,0,.187,.153,.167);
    hoop(medicine,string,0,.247,0,.131,.014);
    rope(medicine,string,[[-.082,.277,0],[-.015,.314,.161],[.071,.081,.179]],.009);bake(medicine);
    const dropped=group(p,"门闩绳",.531,.034,.201);
    for(let i=0;i<4;i++)hoop(dropped,string,0,i*.036,0,.185-.015*i,.019);
    rope(dropped,string,[[.172,.023,0],[.185,0,.197],[.019,.008,.268],[-.37,.012,.161]],.016);bake(dropped);
    const bandages=group(p,"伤巾",-.482,.058,.424);
    rod(bandages,cream,[-.117,0,0],[.097,0,0],.05);
    rod(bandages,wine,[-.041,0,0],[.004,0,0],.05,.052);
    bandages.rotation.y=.316;bake(bandages);
    return state=>{
      dropped.visible=state.chapter===0;paintPot.visible=state.chapter===5;
      medicine.visible=state.chapter===8||state.chapter===17;
      basket.visible=!dropped.visible&&!medicine.visible;
      const lift=ease((state.k-.54)/.45);
      helper(state,lift<.27,1-lift,0);
      bandages.visible=state.k<.94;
    };
  }
  // The speaker keeps their own world transform. Reusing the objective anchor
  // as a character root makes people disappear as soon as the next task begins.
  const jobs=[
    [/重伤/,'attendant','按住伤口','injured','',27],
    [/老兵|侍卫|武官|校尉|散兵|溃兵/,'duty','侦察退路','liang','',32],
    [/船|篙/,'boatman','查验系缆','aman','',39],
    [/马/,'gardener','收拢缰绳','wei','',35],
    [/递药/,'clerk','转送伤药','zhou','delivery',36],
    [/书吏|书童|管事/,'records','护送文簿','shen','album',38],
    [/传事/,'attendant','转送急信','tao','',25],
    [/内侍/,'attendant','寻找出路','an','',24],
    [/看桥|巡夜|灯夫/,'duty','挑灯巡查','an','',45],
    [/匠|钥/,'gardener','检查工具','luo','',47],
    [/养鸟|园丁/,'gardener','抢运竹筐','sun','basket',39],
    [/./,'attendant','搬运细软','cheng','basket',30]
  ];
  const {atan2,hypot,exp}=Math,wrap=a=>atan2(sin(a),cos(a));
  const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z),bearing=(a,b)=>atan2(b.x-a.x,b.z-a.z);
  let present=null;
  const leaving=[],serviceTools=new Map();
  function toolFor(index){
    if(serviceTools.has(index))return serviceTools.get(index);
    let h=new T.Group();
    if(index===8)lantern(h,0,.01,0,.67);
    if(index===3||index===2){
      for(let j=0;j<4;j++)hoop(h,string,(j-1.5)*.017,-.14,0,.142+.003*j,.009,vec(1,0,0));
      rope(h,oak,[[.01,.01,0],[.02,-.123,.062],[.012,-.302,.135],[.05,-.415,.098]],.011);
    }
    if(index===6){
      box(h,cream,0,.032,0,.094,.199,.015,0,.115,.07);
      box(h,wine,0,.034,.011,.092,.014,.012);
      sphere(h,red,0,.044,.021,.019,.018,.007);
    }
    if(index===9){
      rod(h,oak,[0,-.16,0],[0,.097,.036],.017);box(h,iron,0,.09,.036,.048,.05,.145);
    }
    bake(h);serviceTools.set(index,h);return h;
  }
  // One footprint for each encounter. The plane is fixed; individual
  // transforms still follow their own witness through the gate.
  const witnessShadow=own(new T.PlaneGeometry(1.18,.83).rotateX(-PI*.5));
  // At rest the trouser mesh is tapered inside the long robe. The
  // supporting knee comes out of that silhouette when he takes a hand.
  // Follow the same solved joints, including the boot on the back foot.
  let foldedCloth;
  function kneeFolds(body,human){
    if(!foldedCloth){
       const cloth=surfaced(0x1b3048,weave,.86,.015),parts=new T.Group();
       spindle(parts,cloth,0,0,0,[[.041,.0],[.047,.076],[.055,.096],[.053,.117],[.071,.133],
         [.079,.156],[.072,.18],[.079,.191],[.072,.225],[.072,.29],[.079,.334],[.073,.348],
         [.08,.361],[.08,.414],[.076,.44],[.059,.47],[.033,.485],[0,.493]],18);
       spindle(parts,cloth,0,0,0,[[.072,-.02],[.081,.04],[.077,.069],[.09,.083],[.084,.102],
         [.085,.169],[.098,.31],[.101,.386],[.079,.42],[0,.45]],18);
       foldedCloth=parts
    }
    const rig=group(body,'侍卫 · 屈膝'),direction=vec();
    const trouser=human.legs.map(()=>{
       const pair=foldedCloth.clone();rig.add(pair);return pair.children
    });
    function fit(mesh,a,b,width){
       direction.subVectors(b,a);
       mesh.position.copy(a);
       mesh.scale.set(width,direction.length()/.419,width);
       mesh.quaternion.setFromUnitVectors(Y,direction.normalize())
    }
    return {rig,pose(care){
       const width=ease(care*2.31);
       for(let i=0;i<2;i++){
          const {hip,knee,foot}=human.legs[i];
          fit(trouser[i][0],foot,knee,width);
          fit(trouser[i][1],knee,hip,width)
       }
    }}
  }
  function makeWitness(site){
    const {x,z,yaw,id,next,voice,streets}=site,origin={x,z,y:nav.floor(x,z)};
    const ninth=id===132&&voice==='杨九';
    const code=ninth?1:max(0,jobs.findIndex(j=>j[0].test(voice||'内侍'))),[,role,action,kit,job,baseAge]=jobs[code];
    const hurt=code===0,guard=code===1,side=id%2?-1:1;
    // The same seed, age and uniform as the second gate guard. Give
    // him a separate cast key so loading a different save is harmless.
    const key=ninth?'ninth':'w'+id,age=voice==='老兵'?57:voice==='书童'?18:hurt?31:baseAge+((id*17)%11)-4;
    people[key]=ninth?[voice,role,24+312%32,312,'ninth']:[voice,role,age,521+(hurt?168:id)*19,kit];
    // Each voice gets a distinct face, even if two workers share a trade.
    const human=actor(key),body=human.g;
    body.position.set(origin.x,origin.y,origin.z);
    human.carry(job||'empty');
    human.kit.wrist.visible=hurt;
    const props=group(root,'行迹 · '+voice),foot=group(props,'足影');
    object(foot,witnessShadow,shade,0,.014,0);props.add(body);body.visible=true;
    const torso=body.userData.pillion={lean:0,twist:0,bank:0,lower:0};
    const tool=toolFor(code).clone();
    tool.name=action;
    body.add(tool);
    const q={...origin,dir:yaw,name:voice,action,eye:1.47,done:0,phase:(.31*id+.128)%1,
      velocity:0,turn:0,work:0,fear:0,signal:0,talk:0,age:0,shock:0};
    const aim=vec(),length=vec(),toWork=bearing(origin,next?{x:next[0],z:next[1]}:origin);
    // On the west wall he cannot stand up and trot away with the others.
    // The close shot borrows this very actor, including the tied wrist.
    if(id===170){
      const {head}=human;
      const face=head.children.find(o=>o.morphTargetInfluences?.length===5);
      const rim=head.children.find(o=>o.userData.rim);
      const brow=head.children.find(o=>o.name==='发丝 · 睫毛与眉毛');
      let call=0,sink=0,lower=0;
      body.userData.storyFoot=(s,leg,bend)=>{
        leg.foot.set(.16*s,.077+lower,s>0?.425:.256);
        bend.set(s*.51,.06,1)
      };
      body.userData.storyHold=(s,arm,bend)=>{
        if(s>0){
          arm.wrist.set(.152+.043*call,1.006+.235*call-.097*sink,.376+.138*call);
          bend?.set(.38,-.69,.26)
        }else{
          arm.wrist.set(.057,1.062+.029*call,.384);
          bend?.set(-.29,-.54,.17)
        }
        length.subVectors(arm.wrist,arm.shoulder).clampLength(0,.547);arm.wrist.copy(arm.shoulder).add(length)
      };
      function portray(time,dt,raise,sag,voice,settled){
        const pulse=sin(time*3.53+sin(2.11*time));
        call=raise*(.965+.035*pulse);sink=sag;
        lower=.526+.05*sink-.013*pulse;
        torso.fold=.68;torso.lean=.307-.087*call+.172*sink+.026*pulse;
        torso.twist=.17-.38*sink;
        torso.bank=.116-.313*sink+.012*sin(time*1.7);
        torso.lower=.356-.216*call+.103*sink;
        human.pose({time,dt,speed:0,phase:0,attention:.67*call,
          look:.267-.586*sink,lower:.04*pulse,speak:voice});
        head.rotation.z+=-.129+.26*sink;
        const strain=.48-.32*voice+.093*pulse;
        if(face){face.morphTargetInfluences[3]=-strain;face.morphTargetInfluences[4]=-.49-.16*call}
        if(rim)rim.morphTargetInfluences[2]=-strain;
        if(brow)brow.morphTargetInfluences[1]=-.49-.16*call;
        const flicker=ease(1-Math.abs((time+.18)%3.7-.29)*6);
        head.userData.blink?.(clamp(.53-.37*call+.19*sink+.086*pulse+.62*flicker+.23*settled));
        return lower*human.size
      }
      function tick(dt,frame){
        const d=distance(frame,q);
        q.age+=dt;if(frame.done)q.done+=dt;
        if(d>81&&q.age>dt)return;
        const stretch=ease((11-d)/6);
        q.signal=stretch*(.83+.17*sin(q.age*2.49));
        q.dir+=wrap(bearing(q,frame)-q.dir)*(1-exp(-dt*1.38));
        q.action='抬手招呼';
        body.rotation.y=q.dir;body.position.set(q.x,q.y,q.z);foot.position.copy(body.position);
        body.position.y-=portray(q.age,dt,q.signal,0,.049,0);
        q.eye=human.size*(1.44-lower)
      }
      return {tick,q,props,patient:{human,portray},retreat(){},dispose(){
        props.removeFromParent();body.removeFromParent();
        delete body.userData.storyHold;delete body.userData.storyFoot;delete body.userData.pillion
      }}
    }
    let dot=0,idea=0,waiting=0,destination,alarm=0,pause=0,defend=null,exit=null,ending=false;
    const gateGuard=guard&&id===0;
    // This is the witness who ran to cover, with his existing position
    // and gait. The caller cannot manufacture another guard or move him.
    let routeToCover=null,aid=null,folds=null;
    function returnFor(plan){
       if(!gateGuard||!plan?.steps.length||aid||q.done||ending)return false;
       aid=plan;q.returning=true;q.care=0;
       alarm=0;exit=destination=null;
       return true
    }
    const canStep=(X,Z,Y)=>nav.clear(X,Z,Y,.27)&&(!streets||streets.free(X,Z,.29));
    function pathEnd(a,d,r){
      let Y=a.y,b=a;
      const sx=sin(d),cz=cos(d);
      for(let n=1;n<=Math.ceil(r/.37);n++){
        const m=min(r,n*.37),X=a.x+sx*m,Z=a.z+cz*m;
        if(!canStep(X,Z,Y))break;
        const H=nav.floor(X,Z,Y);
        if(!Number.isFinite(H)||abs(H-Y)>.245)break;
        b={x:X,y:H,z:Z};Y=H;
      }
      return b;
    }
    function findPath(a,d,r,foe=null){
      let top=a,score=-1;
      for(let k=0;k<=12;k++){
        const c=d+(k%2?1:-1)*Math.ceil(k/2)*.508;
        const b=pathEnd(a,c,r),len=distance(a,b);
        // Before the exchange all jobs stay within earshot on the same side
        // of the wall. The original route remains a valid place to call out.
        if(!ending&&!q.done&&(distance(b,origin)>(gateGuard&&foe?8.1:2.53)||
           !nav.line(origin.x,origin.z,b.x,b.z,.23,origin.y)))continue;
        let points=len*(.72+.28*cos(c-d))-.035*k;
        if(foe&&len>.45){
          if(!nav.line(b.x,b.z,foe.x,foe.z,.23,b.y))points+=3.4;
          else if(streets){
            const from=vec(b.x,b.y+.81,b.z),to=vec(foe.x,foe.y+1.42,foe.z);
            if(streets.reach(from,to)<from.distanceTo(to)-.3)points+=4;
          }
        }
        if(points>score){top=b;score=points}
        if(!foe&&len>=r-.01)break;
      }
      return {x:top.x,y:top.y,z:top.z};
    }
    function escapeLane(frame){
      // Go around the short end of a barricade. A direct line to its
      // sheltered side would hit the very obstacle we mean to use.
      if(!streets)return null;
      let best=null,least=Infinity;
      // Choose once. Thereafter the guard can dip his head when the
      // barrel swings over him, but a pan never pulls him sideways.
      function cost(a,to,d){
        if(!Number.isFinite(frame.view))return 0;
        let fee=0;
        const turns=Math.ceil(d/.46),s=sin(frame.view),c=cos(frame.view);
        for(let i=1;i<=turns;i++){
          const x=a.x+(to.x-a.x)*i/turns-frame.x,z=a.z+(to.z-a.z)*i/turns-frame.z;
          const ahead=x*s-z*c,lateral=abs(x*c+z*s);
          if(ahead<-.75||ahead>23)continue;
          const m=clamp((2.65-lateral)/1.92);
          fee+=(frame.aim?2.23:1.12)*m*m+.67*clamp((1.64-abs(x))/1.15)
        }
        return fee*d/turns
      }
      for(const b of streets.frames)if(b.player){
        for(const side of [-b.side,b.side])for(const width of [1.84,2.31,2.83]){
          const line=[{x:b.x+side*width,z:b.z-1.9},{x:b.x+side*width,z:b.z+1.44},
            {x:b.x,z:b.z+1.42}];
          let a=q,total=0,ok=true;
          for(const target of line){
            const d=distance(a,target);
            const next=pathEnd(a,bearing(a,target),d);
            if(distance(next,target)>.1||!nav.line(origin.x,origin.z,next.x,next.z,.2,origin.y)){ok=false;break}
            total+=d+(distance(frame,target)<1.45?5:0)+cost(a,target,d);
            Object.assign(target,next);a=next
          }
          if(ok&&total<least){best=line;least=total}
        }
      }
      return best
    }
    const handTool=tool.children.length>0;
    const trail=[origin];
    let dip=0,duck=0,westPoint=null,point=null,interrupted=false;
    body.userData.storyFoot=(sign,leg,pole)=>{
      leg.foot.y+=dip;
      leg.foot.z+=dip*(sign===side?.33:-.48);
      if(q.care>0){
        const f=q.care;
        leg.foot.lerp(aim.set(sign*.184,dip+(sign>0?.081:.171),sign>0?.287:-.663),f);
        if(sign<0){
          leg.roll+=1.18*f;
          pole.set(-.23,-f,.85)
        }
      }
    };
    const palm=vec(),elbow=vec();
    if(ninth||id===134){
      const palmUp=new T.Quaternion();
      // Face the rider with the inside of the right hand. Keep fingers
      // in their natural shape while the arm hangs at the side.
      body.userData.storyGrip=(side,hand,rig,i)=>{
        if(point?.side===side&&point.reach){
          const {arm,reach}=point;
          palmUp.setFromUnitVectors(aim.set(0,-1,0),length.set(sin(arm),-.054,cos(arm)).normalize());
          hand.quaternion.slerp(palmUp,reach);
          const grip=rig.tools[i]?.mesh?.morphTargetInfluences;
          if(grip)grip[4]=lerp(grip[4],.074,reach);
          return
        }
        if(side<0||!q.palm)return;
        palmUp.setFromUnitVectors(aim.set(0,-1,0),length.set(.21,.93,.29).normalize());
        hand.quaternion.slerp(palmUp,q.palm);
        const fingers=rig.tools[i]?.mesh?.morphTargetInfluences;
        if(fingers)fingers[4]=lerp(fingers[4],.67-.615*q.spread,q.palm)
      }
    }
    body.userData.storyHold=(sign,l,pole)=>{
      const w=l.wrist,s=l.shoulder,beat=sin(4*q.age+id),step=sin(TAU*q.phase);
      const reach=(x,y,z,f)=>w.lerp(aim.set(x,y,z),clamp(f));
      if(hurt){
        if(sign>0)reach(-.049,1.114+.016*beat,.254,1);
        else reach(.079,1.027,.271,.82);
      }else if(!job){
        if(sign>0){
          if(handTool)reach(.283,.95+(code===8?.326:.053)+.043*step+.08*q.work,.243+.093*q.work,1);
          else if(guard)reach(.24,1.129,.102,.72);
          else reach(.063,1.083,.245,q.work*.83);
        }else{
          if(guard)reach(-.23,1.566,.217,.92*q.work);
          else if(handTool)reach(.118,1.095,.281+.026*beat,q.work*.92);
          else reach(-.218,1.212+.062*beat,.341,q.work);
          reach(-.22,1.527,.184+.022*beat,q.fear*.95);
          const dismiss=id===0?sin(q.done*6.21):0;
          reach(-.314-.196*clamp(q.done)+.19*dismiss,1.348+.104*beat-.108*dismiss,.395-.111*clamp(q.done),q.signal);
        }
      }
      if(id===134&&q.hush){
        const listen=q.listen,open=q.hush;
        if(sign<0)reach(-.066-.276*listen,1.417-.304*listen+.062*listen*beat,.22+.256*listen,open);
        else reach(.248,.975+.36*listen,.196+.187*listen,open)
      }
      if(sign>0&&q.palm){
        const w=q.spread;
        reach(.277+.053*w,1.153+.244*w+.015*beat,.364+.054*w,q.palm);
        pole?.lerp(aim.set(.64,-.83,-.22),q.palm);
      }
      if(point?.side===sign&&point.reach){
        const angle=point.arm;
        reach(s.x+.546*sin(angle),s.y-.048+.014*beat,s.z+.546*cos(angle),point.reach);
        pole?.lerp(aim.set(.22*sign,-1,-.17),point.reach)
      }
      if(q.care>0){
        if(sign<0){
           // Meet palm to palm. The rig ends at the wrist, so solve to
           // a point 62 mm further along the same forearm, then back up
           // to the wrist before handing the pose to the sleeve rig.
           body.worldToLocal(aid.handAt(palm));
           const upper=.291,lower=.276+.062;
           length.subVectors(palm,s);
           const d=min(.607,max(.062,length.length()));
           length.normalize();
           const along=(upper*upper-lower*lower+d*d)/(2*d);
           elbow.copy(pole).addScaledVector(length,-pole.dot(length)).normalize();
           elbow.multiplyScalar(sqrt(max(0,upper*upper-along*along))).addScaledVector(length,along).add(s);
           aim.copy(s).addScaledVector(length,d).lerp(elbow,.062/lower);
           w.lerp(aim,q.care);
        }else reach(.193,1.033+.014*beat,.392,q.care)
      }
      length.subVectors(w,s).clampLength(0,.549);w.copy(s).add(length);
    };
    const ground=(x,z)=>{
      const s=sin(q.dir),c=cos(q.dir);
      return min(.16,max(-.16,nav.floor(q.x+c*x+s*z,q.z+c*z-s*x,q.y)-q.y));
    };
    function step(dt){
      const d=distance(q,destination);
      let dir=bearing(q,destination),err=wrap(dir-q.dir),walk=0;
      if(d>.048){
        q.dir+=min(5.7*dt,max(-5.7*dt,err));
        if(abs(err)<(aid?.187:.65)){
          const v=min(idea,sqrt(8.8*d));
          const speed=min(v,q.velocity+dt*6.6),m=min(d,speed*dt);
          const X=q.x+m*sin(dir),Z=q.z+m*cos(dir);
          if(canStep(X,Z,q.y)&&(aid||ending||q.done||nav.line(origin.x,origin.z,X,Z,.19,origin.y))){
            const y=nav.floor(X,Z,q.y);
            if(abs(y-q.y)<.252){
              q.x=X;q.z=Z;q.y=y;walk=m;
              if(!ending&&!q.done&&!aid){
                if(distance(q,origin)<.14)trail.length=1;
                else if((tempo===1||tempo===0)&&distance(q,trail[trail.length-1])>.21){
                  if(trail.length===112)trail.splice(1,1);
                  trail.push({x:q.x,z:q.z,y:q.y});
                }
              }
            }
          }
          if(!walk){destination={x:q.x,z:q.z,y:q.y};waiting=.3}
        }
      }
      q.turn+=(min(1,max(-1,err))*(walk>0?1:0)-q.turn)*(1-exp(-8*dt));
      q.velocity=walk/dt;
      q.phase=(q.phase+walk/((1.302+.136*clamp((q.velocity-.9)/.93)+.941*ease((q.velocity-1.69)/1.69))*human.size))%1;
      return walk>0;
    }
    let accrued=0,tempo=0,retrace=false;
    // Stay on the correct side of a wall after a two-leg dash into cover.
    // Prefer a clear straight return; otherwise walk the same corners back.
    const homeward=()=>{
      if(!retrace){
        const d=distance(q,origin);
        if(d<.09||distance(pathEnd(q,bearing(q,origin),d),origin)<.09)return origin;
        retrace=true;
      }
      while(trail.length>1&&distance(q,trail[trail.length-1])<.085)trail.pop();
      return trail[trail.length-1];
    };
    function tick(dt,frame){
      const {x,z,done,underFire,foes=[],cleared,discharge,ride}=frame;
      const near=distance(frame,q),siteDist=distance(frame,origin);
      // The player can move on after the first words. Let the witness
      // finish pointing even when the next objective is already active.
      // A later objective's completion cannot start another conversation.
      const chat=ending?q.done>0:done;
      if(chat)q.done+=dt;
      if(near>86&&!q.done&&q.age>0)return;
      q.age+=dt;pause=max(0,pause-dt);accrued+=dt;
      if(aid&&q.done){
        // Keep the two palms together through the reply. If Shunzi
        // asked from across the path, finish the approach first.
        aid.joined=aid.held?(aid.joined||0)+dt:0;
        if(!aid.tried&&q.done>1.57&&aid.joined>.82){
           aid.tried=true;
           aid.journey=aid.rise(q,human,torso,foot)
        }
        if(aid.journey){
           aid.journey.advance(dt,frame);
           return
        }
      }
      const fright=!q.done&&!chat&&!cleared&&underFire&&foes.some(f=>f.hp>0&&distance(q,f)<38);
      if(fright||discharge&&!chat&&!q.done&&near<19)alarm=1.54;
      else alarm=max(0,alarm-dt);
      if(cleared&&siteDist<7)alarm=0;
      const hurry=alarm>0&&(gateGuard&&!cleared||siteDist>3.15)&&!frame.progress;
      const alert=alarm>0&&!q.done&&!frame.progress;
      const signing=id===134&&frame.palm!=null;
      if(id===134){
        if(!ending&&frame.pointAt!=null&&!westPoint)
          westPoint=gardenWestPoint(q,next,frame.pointAt);
        if(westPoint&&(discharge||underFire||near>11))interrupted=true;
        point=westPoint&&!interrupted?westPoint.sample(frame.time):null;
        q.way=point
      }
      // Make eye contact before the cue appears. Continuing an idle lap
      // would put him beyond the player's reach between seeing and tapping.
      const knowsSign=id===134&&frame.known&&near<8.62&&!ride&&!alarm&&
        nav.line(q.x,q.z,x,z,.16,q.y);
      const approach=!chat&&!q.done&&!hurry&&(siteDist<7.1||near<5.1||frame.progress||signing||knowsSign);
      const speakTime=ninth?2.72:guard&&id===0?1.93:1.52;
      const leave=q.done>speakTime||ending&&near>5;
      const role=aid?5:leave?4:chat?3:approach?2:hurry?1:0;
      const look=bearing(q,frame);
      let direction=look;
      if(role!==tempo||!destination){
        if(tempo!==role){retrace=false;routeToCover=null}
        destination=null;waiting=0;tempo=role;defend=null;
      }
      if(role===5){
        const points=aid.steps;
        while(points.length>1&&distance(q,points[0])<.078)points.shift();
        const bedside=points.length===1&&distance(q,points[0])<.068;
        destination=points[0];idea=bedside?0:3.31;
        direction=bedside?bearing(q,aid.torso):bearing(q,destination);
        q.action=bedside?'照看杨九':'赶来接人';
        if(bedside){
          destination={x:q.x,z:q.z};
          aid.arrived=true;
          q.returning=false
        }
      }else if(role===4){
        q.action=ninth?'扶着伤腕':hurt?'扶伤避乱':guard?'离开火线':'转往避难处';
        if(!exit||distance(q,exit)<.12&&!pause){
          const dir=exit?q.dir:toWork+PI+side*.68;
          exit=findPath(q,dir,hurt?3.1:11);
          pause=.65;
        }
        destination=exit;idea=ninth?1.32:hurt?.76:guard?4.36:job?2.74:3.56;
        direction=q.dir;
      }else if(role===3){
        q.action=ninth?'教顺子打手势':'指认去路';idea=0;destination={...q};
        direction=ninth?look:look+wrap(toWork-look)*.42*ease((q.done-.48)/.58);
      }else if(role===2){
        q.action=frame.progress?'答话':near<3.3?'辨认来人':'迎上顺子';
        idea=ninth?1.17:hurt?.75:2.29;
        // A safe conversation starts where the two people meet. Returning
        // to the marker mid-sentence used to withdraw the prompt again.
        const faceToFace=cleared&&near<6.2&&nav.line(q.x,q.z,x,z,.16,q.y);
        if(near<1.05&&siteDist<1.35&&!pause&&!frame.progress){
          destination=findPath(q,look+PI,1.12);pause=.65;
        }else if(frame.progress||signing||knowsSign||faceToFace&&near<(ride?3.85:2.95)&&(!pause||near>1.16)){
          destination={...q};
        }else if(faceToFace&&(gateGuard||id===3||ninth)&&siteDist<6.5&&!hurt){
          // Take a few steps to meet a stationary rider. Remain by the
          // post if the steps would cross a screen, a cart or a wall.
          const welcome=pathEnd(origin,bearing(origin,frame),min(1.96,max(0,siteDist-(ride?2.9:2.12))));
          if(distance(pathEnd(q,bearing(q,welcome),distance(q,welcome)),welcome)<.09)destination=welcome;
          else if(!destination||distance(q,destination)<.085)destination=homeward()
        }else if(!destination||distance(q,destination)<.085)destination=homeward();
      }else if(role===1){
        q.action=hurt?'按住伤口':'快步避火';
        if(!defend){
          let threat=null;
          for(const f of foes)if(f.hp>0&&(!threat||distance(f,q)<distance(threat,q)))threat=f;
          const away=threat?bearing(threat,q):yaw+PI;
          if(gateGuard&&threat){
            routeToCover=escapeLane(frame);
            defend=routeToCover?.shift()||findPath(q,away+side*.67,6.78,threat)
          }else{
            defend=findPath(q,away+side*.37,hurt?.62:2.43,threat);
            if(distance(defend,origin)>2.53)defend=origin
          }
        }
        if(routeToCover?.length&&distance(q,defend)<.18)defend=routeToCover.shift();
        destination=defend;idea=hurt?.59:3.97;
        direction=gateGuard?toWork+side*.32*sin(q.age*1.36):q.dir+1.03*side*cos(q.age*.94)*dt;
        if(distance(q,defend)<.18)q.action=hurt?'忍痛蜷身':'低身避火';
      }else{
        q.action=action;
        if(!destination){
          const seq=++dot,heading=yaw+side*(1.2+.45*sin(id+seq*1.26));
          destination=seq%2?findPath(origin,heading+(seq%4===3?PI:0),hurt?.58:2.08+.43*sin(id)):origin;
          waiting=0;
        }
        idea=hurt?.48:(guard?1.95:1.33)+.12*sin(q.age);
        direction=toWork+side*.47*sin(q.age*.83+id);
        if(distance(q,destination)<.08){
          if(!waiting)waiting=1.37+.65*(1+cos(id+dot*13.2));
          if((waiting-=dt)<=0){destination=null;waiting=0}
        }
      }
      if(point){
        destination={x:q.x,z:q.z};idea=0;
        q.dir=direction=point.dir;
        q.action=point.t<.24?'循马嘶回头':point.reach>.52?'指向山房马道':'转身望向马道'
      }
      const walking=destination&&step(dt);
      if(!walking){
        q.velocity=0;
        // step() already turned toward the next footfall. Do not turn
        // back to the player on the same frame and fight that turn.
        if(!destination||distance(q,destination)<.05)
          q.dir+=wrap(direction-q.dir)*(1-exp(-dt*(role===3?5:3.3)));
      }
      const steer=wrap(look-q.dir),beat=sin(q.age*4.48+id),recover=1-exp(-dt*6.5);
      if(ninth||id===134){
        const answer=id===134&&!ending&&frame.palm!=null&&role===2;
        const t=ninth?q.done-.22:answer?frame.palm-.88:-1;
        const seen=abs(steer)<.81;
        if(!answer||!seen)q.readAt=undefined;
        else if(q.readAt==null)q.readAt=frame.palm;
        const u=answer?t-max(0,(q.readAt??frame.palm)-.53):t;
        q.palm=point?(1-ease(point.t/.43))*(q.lastPalm??0):ease((u+.12)/.31)*(1-ease((u-1.18)/.4));
        if(answer)q.lastPalm=q.palm;
        q.spread=point?(q.lastSpread||0):sin(PI*clamp((u-.094)/1.032)*2)**2;
        if(answer)q.lastSpread=q.spread;
        if(id===134)q.returned=answer&&seen&&u>=1.054
      }
      if(id===134){
        const waiting=+(role===2&&frame.signal!=null);
        q.hush=(q.hush||0)+(waiting-(q.hush||0))*recover;
        q.listen=(q.listen||0)+(+!!frame.signal-(q.listen||0))*recover;
        if(waiting)q.action=q.palm?'朝顺子松两下手':frame.signal?'挥手招呼':'掩口等马嘶'
      }
      q.fear+=(+alert-q.fear)*recover;
      q.work+=(+(role===0&&!walking)-q.work)*recover;
      const beckon=gateGuard&&role===1&&!walking&&distance(q,defend)<.18&&near>3.2;
      q.signal+=((point?0:beckon?.5+.31*beat:role===3?ease((q.done-.27)/.5):role===2?clamp((near-2)*.48)*(.76+.21*beat):0)-q.signal)*recover;
      if(aid)q.care+=(+!!(aid.arrived&&abs(wrap(direction-q.dir))<.31)-q.care)*recover;
      q.talk+=((role===3||aid&&chat&&q.done<2.32?.45+.29*sin(17*q.done)*sin(6*q.done):0)-q.talk)*recover;
      const run=clamp(q.velocity/4),limp=hurt?.28+.036*beat:0,twist=sin(TAU*q.phase);
      torso.lean=(guard?.036:.176)*q.work+.313*q.fear+.057*run+limp+.041*q.signal;
      if(q.hush)torso.lean+=(.102+.18*q.listen)*q.hush;
      torso.twist=-.15*q.signal+.087*q.turn+.044*run*twist+.03*beat;
      torso.bank=.025*beat+.058*run*twist+side*(limp*.44+.068*q.fear);
      torso.lower=.17*q.work+.21*q.fear+limp*.8;
      if(gateGuard){
        const dx=q.x-x,dz=q.z-z,a=frame.view??0;
        const front=dx*sin(a)-dz*cos(a),lateral=dx*cos(a)+dz*sin(a);
        const ahead=lateral+.35*q.velocity*sin(q.dir+a);
        const gap=lateral*ahead<0?0:min(abs(ahead),abs(lateral));
        const cross=role===1&&frame.aim&&front>.49&&front<16.8&&gap<1.67;
        duck+=((cross?1:0)-duck)*(1-exp(-dt*(cross?13.5:6.4)));
        torso.lean+=.274*duck+.744*(q.care||0);torso.lower+=.122*duck;
      }
      const headroom=gateGuard?.39*q.fear*(1-run*.68)+duck*(.11+.217*run):.21*q.fear*(1-run*.68);
      dip+=(headroom+(hurt?.11+.037*beat:0)+.587*(q.care||0)-dip)*recover;
      q.eye=human.size*(1.479-.14*torso.lean-dip);
      body.rotation.y=q.dir;body.position.set(q.x,q.y,q.z);foot.position.copy(body.position);body.position.y-=human.size*dip;
      if(accrued>=clothInterval(near*near)||q.age===dt){
        human.pose({time:q.age,dt:accrued,speed:q.velocity,phase:q.phase,turn:q.turn,ground,
          greet:q.signal*.27,attention:role===3?.95:role===2?.6:0,speak:q.talk,
          look:point?min(.63,max(-.63,point.arm))*point.head:
            role===2||role===3?min(.57,max(-.57,steer)):.23*sin(q.age*1.73+id)+.17*twist*run,
          lower:(ride&&role===2?-.246:0)+.082*beat*q.work+.49*(q.care||0)});
        if(q.care>0){
          if(!folds)folds=kneeFolds(body,human);
          folds.pose(q.care);
          const {wrist,elbow}=human.legs[0];
          aim.subVectors(wrist,elbow).setLength(.062).add(wrist);
          q.gap=human.size*aim.distanceTo(palm);
          aid.held=q.care>.91&&q.gap<.03
        }
        if(handTool){
          tool.position.copy(human.rightHand.position);
          tool.rotation.set(.107*run*twist+.046*beat,.21*twist,.027*beat-.05*run);
        }
        accrued=0;
      }
    }
    return {tick,q,props,returnFor,retreat(){ending=true},dispose(){aid?.journey?.release();folds?.rig.removeFromParent();props.removeFromParent();body.removeFromParent();tool.removeFromParent();delete body.userData.storyHold;delete body.userData.storyFoot;delete body.userData.storyGrip;delete body.userData.pillion}};
  }
  function wheel(p,x,y,z){
    const w=group(p,"辐轮",x,y,z),axis=vec(1,0,0);
    hoop(w,dark,0,0,0,.484,.052,axis,52);hoop(w,iron,0,0,0,.528,.015,axis,52);
    for(let j=0;j<14;j++){
      const a=TAU*j/14,s=sin(a),c=cos(a);
      rod(w,wood,[0,.097*s,.097*c],[0,.47*s,.47*c],.022,.017,9);
      sphere(w,bronze,Math.sign(x)*.049,.484*s,.484*c,.011);
    }
    rod(w,oak,[-.127,0,0],[.132,0,0],.102,.106,20);
    rod(w,iron,[-.137,0,0],[.139,0,0],.064,.064);
    sphere(w,brass,.14*Math.sign(x),0,0,.026,.043,.043);
    return bake(w);
  }
  function guard(p){
    shadow(p,0,.04,2.55,2.63);
    const wagon=group(p,"避难篷车"),wheels=[];
    rod(wagon,dark,[-.91,.54,0],[.91,.54,0],.058);
    for(let i=-3;i<=3;i++)box(wagon,i%2?oak:wood,i*.168,.667,0,.164,.096,1.953);
    const top=group(wagon,"苫布顶棚");
    const tarp=mat(0x52685e,.87,.015,{map:weave,side:T.DoubleSide,bumpMap:weave,bumpScale:.0009});
    const arch=(a,z)=>[.59*sin(a),1.698+.656*cos(a),z];
    sheet(top,tarp,44,16,(u,v)=>{
      let a=(u-.5)*PI;
      return [(.59+.006*sin(16*v))*sin(a),1.698+.659*cos(a)+.011*cos(12*v+.25*sin(a*4)),v*1.73-.955];
    });
    for(let z of [-.945,-.58,.106,.779]){
      const sites=Array.from({length:25},(_,i)=>arch((i/24-.5)*PI,z));
      rope(top,cedar,sites,.024);
    }
    for(let sign of [-1,1]){
      const x=sign*.565;
      wheels.push(wheel(p,sign*.758,.545,0));
      box(wagon,dark,x*.89,.543,.72,.095,.102,3.415,-.041);
      rod(wagon,oak,[x*.89,.614,2.314],[x*.89,.627,2.617],.041,.04);
      for(let j=0;j<5;j++)hoop(wagon,string,x*.89,.62,2.38+.024*j,.041,.011,Z);
      for(let y of [.79,.923,1.059])box(wagon,oak,x,y,0,.082,.121,1.966);
      for(let z of [-.936,-.572,.107,.774]){
        box(top,wood,x,1.19,z,.079,1.077,.076);
        box(top,bronze,x+sign*.031,.938,z,.026,.25,.089);
        for(let y of [.858,.945,1.021])sphere(top,brass,x+sign*.052,y,z,.014);
      }
      sheet(top,tarp,18,7,(u,v)=>[x*1.047+.016*sign*sin(23*u),1.71-.376*v+.008*cos(u*15),1.72*u-.94]);
      rope(top,brass,[[x*1.078,1.352,.78],[x*1.076,1.346,-.072],[x*1.078,1.357,-.948]],.009);
      rope(top,string,[[x*1.103,1.011,.757],[x*1.102,1.324,.602],[x*1.108,1.01,.093],[x*1.109,1.349,-.207],[x*1.103,1.015,-.49]],.012);
    }
    for(let y of [.791,.929,1.062,1.198])box(wagon,oak,0,y,-.932,1.098,.128,.072);
    box(wagon,canvas,0,.796,-.188,.921,.193,.76);
    box(wagon,oak,0,1.011,-.214,.913,.246,.544);
    box(wagon,blue,0,1.139,-.214,.938,.05,.594);
    const pass=person(top,4473,0,.787,.097);
    const lamp=lantern(top,.627,1.813,.856,.689);
    bake(top);bake(wagon);
    return state=>{
      const {time,k,alarm}=state;
      const shake=alarm*.014*sin(time*16.15);
      const tipped=state.chapter===20?(1-k):0;
      p.rotation.z=tipped*-.74;p.position.y=.409*tipped;
      top.rotation.z=shake;lamp.rotation.z=.062*cos(3*time)+shake*3;
      for(let w of wheels)w.rotation.x=shake*.58;
      pass(state,true,.43*(1-k));
    };
  }
  // Ground impressions use one repaintable sheet for the entire route. Fit the
  // vertices to the walkable deck at placement, including sloping bridge ends.
  function trail(p){
    const page=paint(()=>{},384),c=page.image.getContext("2d");
    const mat=own(new T.MeshBasicMaterial({map:page,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1}));
    const mesh=object(p,new T.PlaneGeometry(2.18,2.18,22,22).rotateX(-PI/2),mat);
    mesh.name="泥地、蹄痕与水印";mesh.renderOrder=2;
    const dot=(x,z,a,b,color,angle=0)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(x,z,a,b,angle,0,TAU);c.fill();
    };
    const stain=(x,z,w,d,liquid="#27414bc4")=>{
      c.save();c.translate(x,z);c.scale(w,d);c.beginPath();
      for(let i=0;i<54;i++){
        const a=i*TAU/54,r=.92+.105*cos(a*5+x)+.077*sin(a*12+z)+.048*cos(a*21+x);
        c.lineTo(cos(a)*r,sin(a)*r);
      }
      c.closePath();c.fillStyle=liquid;c.fill();c.strokeStyle="#e7dcad88";c.lineWidth=1/max(w,d);c.stroke();
      c.restore();
    };
    function press(x,z,angle,size,kind,flip,color){
      c.save();c.translate(x,z);c.rotate(angle);c.scale(size*flip,size);
      c.fillStyle=color;
      if(kind==="hoof"){
        strokes(c,"#957051ca",12,"M-14 15 C-25 -31 25 -31 14 15");
        strokes(c,color,7,"M-14 15 C-25 -31 25 -31 14 15");
        for(let j=0;j<6;j++){
          const a=j*PI/5;
          if(flip===-1&&j===1)continue;
          dot(-16*cos(a),3-19*sin(a),1.72,1.82,"#cfb185");
        }
      }else if(kind==="bare"){
        c.fill(new Path2D("M-9 -10 Q-5 -22 10 -15 C16 -9 5 -5 8 3 C9 10 9 27 -2 26 Q-11 24 -5 12 Q0 3 -9 -10Z"));
        for(let i=0;i<5;i++)dot(-7+i*4.64,-21.4+i*i*.27,3.25-i*.38,4.2-i*.35,color);
      }else{
        c.fill(new Path2D("M-7 9 C-8 1 -15 -7 -10 -20 Q-4 -31 8 -24 C16 -17 10 -1 8 9Z M-7 12 L8 12 Q10 28 0 27 Q-10 27 -7 12Z"));
        if(kind==="stud")for(let j=0;j<12;j++)dot(8*cos(TAU*j/12),-10+13*sin(TAU*j/12),1.22,1.55,"#decaa9bd");
        if(kind==="straw")for(let j=-18;j<=19;j+=4)strokes(c,"#d2b481a0",1.45,"M-7 "+j+"q7 4 14 -1");
      }
      for(let j=0;j<14;j++)dot(15*sin(j*22+x),23*cos(j*31+z),.65+j%3*.52,1.17,color);
      c.restore();
    }
    return id=>{
      c.clearRect(0,0,384,384);
      const wet="#1a323dcc",mud="#3b2618ea",shine="#c8e9e7cb";
      if(id===45){
        stain(197,197,139,116,"#405960f4");
        // Three openings appear in the broken reflection of the eaves.
        for(let j=0;j<39;j++){
          let x=196+3*sin(2.4*j),z=132+3*j;
          fill(c,"#261e20c7",x-99,z,198,3);
          if(j>7)for(let i=-1;i<2;i++)fill(c,i?"#bac8ae":"#8dafb1",x+i*60-23,z,46,3);
        }
        for(let j=0;j<11;j++)dot(181+113*cos(4*j),202+83*sin(j*9),14+3*cos(j),1,shine);
      }else if(id===25||id===118||id===160){
        const medicine=id===25;
        if(medicine)stain(193,212,77,48,"#67300be8");
        if(id===118)for(let i=0;i<2;i++)stain(190,194+i*69,121-i*4,41,wet);
        for(let i=0;i<28;i++){
          const x=198+cos(i*3)*(medicine?114:36)+23*sin(i),z=177+(medicine?79*sin(2*i):i*12.52-152);
          stain(x,z,4+i%9,5+i%7,medicine?"#6e3012d6":wet);
          dot(x-3,z-1,2.67,.82,shine);
        }
      }else if([57,142,264].includes(id)){
        for(let i=0;i<5;i++)press(177+41*cos(PI*i)+14*sin(i),330-68*i,.2*cos(i),1.36,"hoof",i%2?1:-1,mud);
      }else if(id===167){
        // The toes belong to one side only. The shod foot plants cleanly
        // while the other one dragged from the discarded boot.
        for(let i=0;i<14;i++){
          const x=231+6*cos(.63*i)-.83*i,z=279+sin(4*i)*5-6.09*i;
          stain(x,z,8+i%5,8,'#3a272058');
          dot(x+5,z,.86,2.41,shine)
        }
        stain(262,258,48,24,'#112c4091');
        for(let n=0;n<3;n++){
          press(159+6*n,319-118*n,-.094+.12*sin(n),1.37,"boot",-1,"#281911ee");
          dot(162+n*6,332-118*n,4,.87,shine,.12)
        }
        for(const [x,z,angle] of [[213,184,.141],[202,52,-.13]]){
          c.save();c.translate(x,z);c.rotate(angle);
          press(0,0,0,1.517,"bare",1,"#1c1713f2");
          for(let k=0;k<5;k++)dot(-11+k*7,-35+k*k*.41,2.48-k*.31,.74,shine);
          dot(-3,31,6,.93,"#efdebe9b",-.076);
          for(let j=0;j<9;j++)dot(2+j*1.07,39+j*2.24,.94,2+j%2,'#1e1c1de3');
          c.restore()
        }
      }else{
        const pair=[1,44,99,234].includes(id),damp=[7,99].includes(id);
        if(damp)for(let i=0;i<7;i++)stain(181+92*cos(i*7),301+29*sin(i*5),42,16,"#283c4559");
        for(let r=0;r<=(pair?1:0);r++){
          const n=id===1?8:id===99&&r?2:5;
          const kind=id===44&&!r?"straw":id===124||id===44?"stud":"boot";
          for(let i=0;i<n;i++){
            let flip=i%2?-1:1,turn=id===198&&i>=2?1.29:0;
            let x=190+(pair?r?53:-53:0)+flip*19+6*cos(i*3)-turn*(i-1)*21;
            let z=341-i*(id===1?42:64)+turn*(i-2)*35;
            if(id===1&&r&&i===7)continue;
            press(x,z,-.13*flip+.1*sin(i)+turn+(r&&id!==99&&id!==44?PI:0),id===234?.76:id===1?.83:1.15,kind,flip,damp?wet:mud);
            if(id===124&&i%2===0){dot(x+46,z,9,8,"#bc9665");dot(x+47,z,7,6,mud)}
          }
        }
      }
      page.needsUpdate=true;
      const g=mesh.geometry,v=g.attributes.position,point=vec();
      anchor.updateWorldMatrix(true,false);
      for(let i=0;i<v.count;i++){
        point.set(v.getX(i),0,v.getZ(i)).applyMatrix4(anchor.matrixWorld);
        let h=nav.floor(point.x,point.z,point.y)-point.y;
        v.setY(i,(Number.isFinite(h)?max(-.36,min(.36,h)):0)+.019);
      }
      v.needsUpdate=true;g.computeBoundingSphere();
    };
  }
  function clueRail(p){
    const rail=group(p,"残栏");
    for(let s of [-1,1]){
      box(rail,oak,s*.59,.527,0,.106,1.05,.127);
      box(rail,dark,s*.59,.127,0,.149,.252,.171);
      box(rail,brass,s*.59,.982,0,.118,.051,.138);
      sphere(rail,bronze,s*.59,1.069,0,.073,.082,.073);
    }
    box(rail,wood,0,.875,0,1.131,.117,.136);
    box(rail,wood,0,.372,0,1.131,.117,.116);
    shadow(rail,0,.09,1.59,.674);
    return bake(rail);
  }
  function imperialRobe(p){
    const rich=paint((c,w,h)=>{
      fill(c,"#ce8925",0,0,w,h);
      for(let i=0;i<12;i++){
        c.save();c.translate(256,263);c.rotate(i*PI/6);
        strokes(c,"#e3a13b",9,"M-11 146 Q-60 95 -10 34 L0 146 Q60 95 10 34");
        c.restore();
      }
      for(let i=0;i<19;i++){
        c.save();c.translate(72+(i%5)*88,49+Math.floor(i/5)*118);
        strokes(c,"#f6c566",4,"M-21 -1 Q-6 0 -3 -9 C5 -31 23 -19 18 -9 Q31 -10 24 2 Q17 9 7 3 C-3 1 -9 12 -25 8");
        c.restore();
      }
      for(let i=0;i<5;i++)outline(c,i%2?"#67472b":"#eccc7e",6,5+i*7,5+i*7,w-10-i*14,h-10-i*14);
      for(let i=0;i<44;i++){
        let x=164+(rand()+rand()-1)*91,y=376+(rand()+rand()-1)*72;
        c.fillStyle=i<26?"#893421bd":"#74271dad";c.beginPath();c.ellipse(x,y,3+rand()*11,3+rand()*19,rand()*PI,0,TAU);c.fill();
      }
    });
    const robe=group(p,"挂在栏上的御披"),cloth=mat(0xfff8e3,.62,.035,{map:rich,side:T.DoubleSide});
    const drape=(u,v)=>{
      const bend=clamp((v-.255)/.184),fold=sin(u*35+v*2)+.44*sin(u*23-v*5);
      const y=v<.255?.677+v*1.09:v<.439?.955+.059*sin(bend*PI):.955-(v-.439)*(1.29+.07*sin(13*u));
      return [(u-.5)*.827+.064*sin(6*v),y+.018*fold,.132*(bend*2-1)+fold*(.009+.048*v)+max(0,v-.763)*.88];
    };
    sheet(robe,cloth,61,36,drape);
    for(let u of [.047,.92])rope(robe,gold,Array.from({length:27},(_,j)=>drape(u,j/26)),.006);
    bake(robe);
    const cord=group(p,"御披 · 断绦");
    rope(cord,gold,[[.234,1.01,0],[.332,.841,.225],[.336,.568,.267],[.28,.441,.308]],.01);
    tassel(cord,.28,.449,.308,.306,silk);bake(cord);
    return ({k,time})=>{
      const pull=sin(PI*k);
      robe.position.y=.034*pull;robe.rotation.y=.029*pull+.007*cos(time*2);
      cord.position.set(-.18*k,.213*k,.394*k);
      cord.rotation.y=robe.rotation.y-.14*k;cord.visible=k<.996;
    };
  }
  // A low travelling light makes traces legible before the player looks down.
  function walkingLamp(p){
    const stand=group(p,"提灯与短杖",-.723,0,-.398);
    shadow(stand,0,0,.91,.67);
    box(stand,oak,0,.09,0,.246,.177,.27);
    rod(stand,dark,[0,.137,0],[0,1.175,0],.033,.022);
    rod(stand,brass,[-.077,1.063,0],[.31,1.063,0],.022);
    sphere(stand,brass,0,1.175,0,.051);
    rope(stand,string,[[.097,.998,0],[.225,1.077,0],[.352,.998,0]],.008);
    const warm=mat(0xffd082,.73,0,{emissive:0xff9027,emissiveIntensity:.69});
    rod(stand,warm,[.225,.658,0],[.225,.984,0],.143,.143,8);
    for(let i=0;i<8;i++){
      const x=.225+.1425*cos(i*PI/4),z=.1425*sin(i*PI/4);
      rod(stand,oak,[x,.647,z],[x,.994,z],.008);
    }
    for(let y of [.656,.988]){
      rod(stand,dark,[.225,y-.021,0],[.225,y+.021,0],.161,.161,8);
      rod(stand,brass,[.225,y-.006,0],[.225,y+.006,0],.164,.164,8);
    }
    rod(stand,brass,[.225,.52,0],[.225,.651,0],.007);
    rod(stand,red,[.225,.394,0],[.225,.546,0],.029,.016);
    return bake(stand);
  }
  function trailRelics(p,id){
    if(id===1){
      // A shoulder pole lies beside the sedan bearers' tracks.
      rod(p,oak,[.472,.041,.704],[.694,.041,-.771],.041);
      for(let z of [-.56,.41]){
        const x=.578-.15*z;
        for(let j=0;j<4;j++)hoop(p,string,x-j*.003,.045,z+j*.018,.042,.01,Z,18);
        rope(p,red,[[x,.087,z],[x+.111,.033,z+.069],[x+.19,.018,z-.017]],.016);
      }
    }else if(id===25){
      const porcelain=mat(0xeae7d7,.27,.12);
      const jar=group(p,"倒下的汤药罐",-.247,.131,.042);
      spindle(jar,porcelain,0,0,0,[[0,-.144],[.076,-.144],[.125,-.06],[.13,.025],[.092,.082],[.059,.089],[.059,.147],[.073,.162],[.051,.164],[.047,.091]],28);
      for(let [r,y] of [[.13,.019],[.129,.005],[.073,.16],[.086,-.126]])hoop(jar,blue,0,y,0,r,.006);
      rod(jar,dark,[0,.105,0],[0,.118,0],.051);
      jar.rotation.set(.337,.057,-1.693);bake(jar);
      spindle(p,porcelain,.251,0,.094,[[.063,.012],[.07,.033],[.133,.108],[.136,.124],[.119,.124],[.103,.086],[.042,.034],[0,.032]]);
      hoop(p,blue,.251,.122,.094,.131,.007);
      rod(p,oak,[.251,.078,.094],[.251,.085,.094],.101);
      shadow(p,-.24,.035,.57,.45);shadow(p,.251,.094,.381,.363);
    }else if(id===57){
      // Empty sockets here. The missing copper nail is not found until 142.
      const shoe=group(p,"拔去铜钉的旧掌",.367,.049,.117);
      rope(shoe,iron,Array.from({length:16},(_,i)=>{
        const a=i/15*4.18-2.09;return [.125*sin(a),0,-.165*cos(a)];
      }),.026);
      for(let i=0;i<6;i++){
        const a=i*.746-1.865,x=.125*sin(a),z=-.165*cos(a);
        rod(shoe,black,[x,.021,z],[x,.027,z],.012);
      }
      shoe.rotation.y=.65;bake(shoe);
    }else if(id===142){
      const nail=group(p,"钉帽残留朱砂",.091,.061,.109);
      rod(nail,brass,[0,0,0],[.159,-.021,.058],.018,.003,6);
      rod(nail,gold,[-.018,0,-.006],[.012,0,.004],.047,.043,8);
      sphere(nail,red,-.01,.034,.007,.02,.017,.029);
      for(let j=0;j<9;j++)rod(p,bronze,[.121+j*.013,.036,.247],[.26+j*.011,.036,.246+.122*sin(j)],.004,.001,5);
      bake(nail);
      return ({k})=>{nail.position.y=.061+.47*k;nail.rotation.y=k*.68;nail.visible=k<.995};
    }else if(id===167){
      // A single felt boot on its side. The drag line ends here.
      const boot=group(p,"掉在水里的一只皂靴",.383,.095,.323);
      boot.rotation.set(0,-.631,PI/2);
      const navy=surfaced(0x233856,weave),ochre=mat(0xaa7932,.61,.07);
      sphere(boot,black,0,.007,-.049,.073,.022,.17);
      sphere(boot,cream,0,.036,-.046,.074,.021,.169);
      sphere(boot,navy,0,.072,-.046,.071,.048,.163);
      sphere(boot,navy,0,.112,.031,.062,.068,.096);
      const cuff=spindle(boot,navy,0,.086,.045,[[.055,0],[.061,.064],[.062,.141],[.076,.253],[.081,.324],[.073,.328],[.068,.287],[.057,.19]],28);
      cuff.scale.z=1.24;
      sphere(boot,black,0,.291,.045,.061,.027,.071);
      for(const [y,r] of [[.402,.08],[.391,.08],[.154,.062],[.137,.063]]){
        const seam=hoop(boot,y>.391?ochre:gray,0,y,.045,r,.003,Y,26);
        seam.scale.z=1.24
      }
      rope(boot,ochre,[[.056,.094,-.127],[.034,.106,-.136],[0,.116,-.147],[-.039,.102,-.138],[-.058,.088,-.124]],.003);
      bake(boot);
      shadow(p,.326,.29,.631,.39);
    }else if(id===198){
      const page=paint((c,w,h)=>{
        fill(c,"#f0d8a8",0,0,w,h);outline(c,"#714532",2,6,9,w-12,h-19);
        c.font="14px STSong, SimSun, serif";c.fillStyle="#44382f";c.textAlign="center";
        const text=["春園舊錄","山川草木","亭臺樓閣","花木時令","冊之三"];
        text.forEach((s,j)=>[...s].forEach((v,k)=>c.fillText(v,105-20*j,31+k*19)));
        outline(c,"#ad4532",3,13,134,19,20);
      },128,176);
      const leaflet=mat(0xffffff,.84,.01,{map:page,side:T.DoubleSide});
      for(let j=0;j<6;j++){
        const x=.55*sin(j*1.87),z=.55*cos(j*2.96);
        sheet(p,leaflet,5,6,(u,v)=>[x+.259*u+.17*v*cos(j),.033+.011*sin(j+v*4+u)+.062*u**4*(1+sin(j)),z+.357*v-.121*u*cos(j)]);
      }
      books(p,.52,.022,.019,1);
    }else if(id===234){
      for(let i=0;i<3;i++)rope(p,i?red:string,[[.41,.026,.151],[.538,.037,.196+i*.037],[.652,.038,.087*i],[.77,.026,.19]],.011);
    }
  }
  function quay(p,id){
    const post=group(p,"系船缆桩");
    shadow(post,0,0,1.27,.93);
    spindle(post,oak,0,0,0,[[.185,0],[.197,.143],[.148,.179],[.153,.45],[.145,.731],[.191,.834],[.176,.926],[0,.93]],16);
    for(let y of [.116,.817])hoop(post,iron,0,y,0,y<.4?.194:.183,.017);
    for(let i=0;i<7;i++){
      let a=TAU*i/7;
      rod(post,wood,[.112*cos(a),.932,.112*sin(a)],[.164*cos(a),.93,.163*sin(a+.143)],.008,.002,5);
    }
    if(id===26){
      for(let j=0;j<4;j++)hoop(post,string,0,.43+.069*j,0,.178,.041);
      rope(post,string,[[-.538,.036,.328],[-.094,.238,.226],[.085,.511,.231],[.053,.639,.224],[-.063,.519,.197],[.252,.446,.195],[.446,.128,.417],[.671,.034,.449]],.033);
      rod(post,cedar,[.091,.824,.073],[.229,1.072,.172],.039,.001,6);
      for(let i=0;i<5;i++)rope(post,silk,[[.136,.933,.115],[.193,.979,.179],[.247+i*.006,.819,.243],[.186+i*.009,.763-i*.009,.29]],.004);
    }else{
      for(let j=0;j<4;j++)hoop(post,dark,0,.391+.014*j,0,.149,.012);
      hoop(post,cedar,0,.633,0,.149,.014);
      rope(post,cedar,[[.039,.634,.142],[.162,.609,.063],[.158,.557,.052]],.01);
      for(let j=0;j<3;j++)hoop(post,string,.498,.048+j*.042,.26,.209-j*.017,.023);
    }
    bake(post);
  }
  function railRelics(p,id){
    if(id===13){
      for(let j=0;j<4;j++)rope(p,j===0?cedar:moss,[[-.37,.813+j*.008,.07],[-.131,.826+j*.006,.07],[.114,.851+j*.004,.07],[.286,.951,.086]],.005);
      rod(p,moss,[-.41,.021,.373],[.379,1.352,-.225],.042,.031);
      for(let i=0;i<5;i++){
        const x=-.367+.157*i,y=.093+.265*i,z=.341-.119*i;
        rod(p,cedar,[x,y,z],[x+.011,y+.018,z-.008],.044-i*.002);
      }
      for(let j=0;j<5;j++)rod(p,cedar,[.38,1.32,-.214],[.421+.017*cos(j),1.44+.09*sin(j),-.197-.023*j],.011,.001,6);
    }else if(id===69){
      box(p,wood,.047,1.121,-.068,.943,.388,.058);
      for(let s of [-1,1]){
        const x=.044+s*.216,b=s>0?.085:0;
        rope(p,red,[[x-.164,1.102+b,-.028],[x,1.074,-.028],[x+.14,1.207,-.028]],.022);
        rope(p,red,[[x+.032,1.203,-.028],[x+.14,1.207,-.028],[x+.134,1.09,-.028]],.022);
        sphere(p,bronze,.047+s*.427,1.147,-.03,.018);
      }
      const glass=group(p,"葛三的铜镜",-.167,.745,.198);
      rod(glass,bronze,[0,-.436,0],[0,-.185,0],.029,.041,14);
      sphere(glass,brass,0,-.431,0,.043);
      rod(glass,brass,[0,0,-.021],[0,0,.015],.223,.223,40);
      rod(glass,mat(0xd7e8de,.23,.26),[0,0,.014],[0,0,.021],.202,.202,36);
      hoop(glass,gold,0,0,.019,.202,.009,Z);
      rope(glass,red,[[.131,.031,.025],[0,-.03,.025],[-.129,.086,.025]],.014);
      rope(glass,red,[[-.044,.08,.025],[-.129,.086,.025],[-.126,-.007,.025]],.014);
      bake(glass);
      return ({k})=>{glass.position.y=.745+.182*k;glass.rotation.set(-.24,.37-.59*k,-.241+.286*k)};
    }else if(id===75){
      for(let i=0;i<4;i++){
        const x=[-.282,.213,-.138,.093][i],y=i===2?.373:.875+.017*sin(i*3);
        for(let j=0;j<9;j++){
          let a=TAU*j/9,b=.039+abs(cos(j*12))* .07;
          rod(p,j%3?cedar:dark,[x+.026*cos(a),y+.024*sin(a),.071],[x+b*cos(a),y+.045*sin(a),.071+.03*max(0,sin(17*j))],.009,.0007,5);
        }
        rod(p,dark,[x,y,.062],[x,y,.075],.043,.038,9);
        rod(p,black,[x,y,.075],[x,y,.079],.027,.023,8);
      }
    }else if(id===81){
      const branch=group(p,"新折的柳枝",-.521,.016,.132);
      rod(branch,oak,[0,0,0],[.19,1.161,-.013],.064,.035,10);
      for(let j=0;j<3;j++)rod(branch,cedar,[.166,1.11,-.013],[.224+j*.014,1.29-.038*j,.005],.02,.001,5);
      rope(branch,wood,[[.21,1.153,0],[.43,.972,.044],[.751,.886,.13],[.948,.768,.164]],.021);
      for(let i=0;i<5;i++){
        const x=.327+.149*i,tip=.517+.124*sin(i*4);
        rope(branch,moss,[[x,1.141-.4*x,.158*x],[x+.089,.713,.156],[x+.009,tip,.193]],.006);
        for(let j=0;j<6;j++){
          const s=j%2?1:-1;
          const leaf=sphere(branch,j%2?moss:jade,x+.069+.034*s,tip+.044*j,.191,.023,.082,.009,8);
          leaf.rotation.z=s*.573;
        }
      }
      bake(branch);
      return ({time,k})=>{branch.rotation.z=.016*sin(2.6*time)-k*.078};
    }else if(id===110){
      const bag=group(p,"药囊与琴弦",0,.677,.249);
      spindle(bag,blue,0,0,0,[[0,-.22],[.161,-.182],[.218,-.076],[.181,.066],[.094,.136],[.152,.23],[.083,.196],[0,.174]],28);
      for(let j=0;j<3;j++)hoop(bag,string,0,.103+.015*j,0,.126-j*.016,.014);
      for(let i=0;i<4;i++)hoop(bag,cream,.107,-.014,.232+.009*i,.098+.004*i,.004,Z);
      rope(bag,silk,[[-.124,.127,0],[-.219,.316,-.246],[-.016,.29,-.33],[.111,.134,0]],.013);
      for(let s of [-1,1])rope(bag,cream,[[.06,.138,.096],[.067+s*.087,.148,.161],[.066,.096,.164],[.12+s*.042,-.031,.277]],.007);
      hoop(bag,gold,-.079,-.055,.193,.062,.008,Z);
      for(let j=0;j<6;j++)sphere(bag,silk,-.079+.033*cos(j*PI/3),-.055+.033*sin(j*PI/3),.194,.02);
      bake(bag);
      return ({k,time})=>{bag.visible=k<.997;bag.position.set(0,.677+.391*k,.249+.208*k);bag.rotation.z=.038*sin(time*2.8)-.213*k};
    }else if(id===154){
      for(let j=0;j<6;j++)box(p,j%2?dark:oak,-.4375+.175*j,.692,-.113,.171,1.381,.073);
      for(let s of [-1,1]){
        rod(p,bronze,[.171*s,.88,.065],[.171*s,.88,.106],.097,.097,8);
        hoop(p,brass,.134*s,.819,.154,.088,.013,Z);
        sphere(p,brass,.172*s,.868,.123,.034);
      }
      const lock=group(p,"罗平认出的铜锁",0,.71,.221);
      rope(lock,bronze,[[-.186,0,0],[-.186,.124,0],[.166,.124,0],[.166,0,0]],.021);
      box(lock,brass,0,0,0,.469,.147,.116);
      for(let s of [-1,1]){
        box(lock,bronze,s*.207,0,0,.021,.156,.126);
        box(lock,dark,s*.043,.006,.061,.009,s<0?.102:.043,.004,0,0,-.239);
      }
      bake(lock);
      return ({k})=>{lock.rotation.x=-.73*k;lock.position.y=.71+.037*k};
    }else if(id===161){
      rod(p,cedar,[.014,.884,.036],[.118,1.037,.126],.034,.003,5);
      for(let j=0;j<8;j++)rope(p,j===2?jade:blue,[[-.26,.939,.034],[-.067,.869,.089],[.093,.974,.118],[.147+.007*j,.856,.159],[.124+.008*j,.623+.103*sin(j),.19+.004*j]],.005);
      box(p,blue,-.243,.923,.108,.164,.119,.024,0,.42,.238);
    }else if(id===240){
      const label=tablet(p,0,.584,.193,1.94);
      for(let s of [-1,1])rope(p,red,[[.009,.742,.231],[s*.164,.821,.229],[s*.124,.879,.158],[0,.78,.222],[-.042+.064*s,.948,-.027]],.013);
      rope(p,red,[[.01,.773,.231],[.065,.671,.279],[.188,.471,.291],[.169,.409,.297]],.01);
      return ({time,k})=>{label.rotation.set(-.314*k,.081*sin(time*2.4)+.263*k,.052*cos(time*2.1));label.position.z=.193+.094*k};
    }else if(id===210||id===258){
      const coat=id===258;
      const cloth=paint((c,w,h)=>{
        fill(c,coat?"#31495e":"#ecdbb6",0,0,w,h);
        for(let i=0;i<3;i++)outline(c,i===1?"#d1ab70":"#664534",2,3+i*4,3+i*4,w-6-i*8,h-6-i*8);
        for(let j=0;j<56;j++){
          const x=90+28*cos(j*2.87)+19*sin(j*1.67),y=107+24*sin(j*7)+17*cos(j*3);
          c.beginPath();c.ellipse(x,y,1+j%11,4+j%15,j,0,TAU);c.fillStyle=j<21?"#783020ba":"#721819da";c.fill();
        }
      },160);
      const scrap=group(p,coat?"外衣角的线头":"染血的伤巾");
      sheet(scrap,mat(0xfbf8ed,.82,.002,{map:cloth,side:T.DoubleSide}),24,19,(u,v)=>{
        let bend=clamp(v/.32),f=sin(u*23+5*v)+.5*cos(41*u);
        return [(u-.5)*(coat?.633:.462)+.037*cos(6*v),.962+.018*f-(coat?.752:.484)*max(0,v-.32)-.035*v*sin(4*u),-.092+.217*bend+.028*v*f+.038*v];
      });
      if(coat){
        sphere(scrap,brass,-.143,.613,.195,.035,.035,.022);
        rope(scrap,cream,[[-.138,.64,.207],[-.173,.548,.219],[-.13,.493,.201],[-.165,.427,.21]],.005);
      }
      bake(scrap);
      return ({k,time})=>{scrap.rotation.y=.006*cos(time*3.3)+.051*k;scrap.position.y=.106*k};
    }
  }
  function joining(p){
    // Two cut ends draw together at the foot of the bronze guardian.
    shadow(p,0,0,2.33,1.33);
    box(p,gray,0,.159,0,1.23,.294,.812);
    box(p,moss,0,.127,0,1.25,.066,.836);
    box(p,gray,0,.346,0,1.31,.104,.872);
    const figure=group(p,"兽足与石座");
    sphere(figure,bronze,0,.816,-.12,.317,.378,.216,20);
    for(let s of [-1,1]){
      sphere(figure,bronze,s*.216,.714,.031,.106,.311,.097);
      sphere(figure,bronze,s*.233,.483,.117,.127,.09,.154);
      for(let j=-1;j<=1;j++)sphere(figure,brass,s*.238+.072*j,.472,.229,.044,.06,.076);
      sphere(figure,bronze,s*.225,1.348,-.121,.105,.126,.077);
      sphere(figure,black,s*.103,1.273,.119,.047,.052,.023);
      sphere(figure,brass,s*.103,1.278,.142,.017,.017,.012);
      sphere(figure,bronze,s*.067,1.151,.187,.089,.081,.075);
      for(let j=0;j<5;j++)sphere(figure,bronze,s*(.286-.012*j),1.277-.082*j,-.038,.071,.077,.085);
    }
    sphere(figure,bronze,0,1.216,-.073,.266,.253,.24,22);
    sphere(figure,dark,0,1.197,.246,.049,.029,.035);
    hoop(figure,brass,0,1.017,.21,.108,.014,Z);
    bake(figure);
    const parts=[];
    for(let s of [-1,1]){
      const end=group(p,s<0?"旧绦":"新绦");
      parts.push(end);
      rope(end,silk,[[.321*s,.53,.161],[.333*s,.468,.299],[.282*s,.414,.474],[.176*s,.354,.479],[.011*s,.346,.487]],.031);
      for(let j=0;j<6;j++)rope(end,j%2?gold:silk,[[.056*s,.341+.019*cos(j),.492],[.024*s,.349+.017*cos(j),.506],[0,.353+.025*cos(j),.487+.028*sin(j)]],.006);
      for(let j=0;j<3;j++)hoop(end,gold,.107*s+.014*s*j,.344,.485,.032,.004,vec(1,0,0),16);
      bake(end);
    }
    const knot=tassel(p,0,.352,.506,.302,silk);
    return ({k,time})=>{
      parts[0].position.x=-.103*(1-k);parts[1].position.x=.103*(1-k);
      knot.visible=k>.75;knot.rotation.z=.09*cos(3.7*time);
    };
  }
  let focusY;
  function trace(p){
    const floorIds=new Set([1,7,25,44,45,57,99,118,124,142,160,167,198,234,264]);
    const ground=group(p,"地面遗迹"),stamp=trail(ground),lamp=walkingLamp(ground);
    const rail=clueRail(p),views=new Map();
    let shown=null,last=null;
    return state=>{
      const id=state.id??(state.lead&&state.station===5?31:1);
      // Placement is identified by the active scene, not the frame object.
      if(last!==active){
        if(shown)shown.g.visible=false;
        const low=floorIds.has(id),post=id===26||id===105;
        ground.visible=low;rail.visible=!low&&!post&&id!==179;
        if(low){stamp(id);lamp.rotation.y=.15*sin(id)}
        if(!views.has(id)){
          const g=group(p,"线索 · "+id);
          const update=low?trailRelics(g,id):post?quay(g,id):id===31?imperialRobe(g):id===179?joining(g):railRelics(g,id);
          bake(g);views.set(id,{g,update});
        }
        shown=views.get(id);shown.g.visible=true;last=active;
        focusY=low?.13:post?.55:id===179?.606:id===69?1.02:.78;
      }
      shown.update?.(state);
    };
  }
  function ride(p){
    beamFrame(p,1.31,1.218);shadow(p,0,0,2.11,.974);
    const hitch=group(p,"缰绳与鞍具");
    for(let j=0;j<4;j++)rope(hitch,string,[[.405,1.16+.012*j,.029],[.419,1.08,.16+j*.014],[.392,.559-j*.029,.235],
      [.226,.316-j*.023,.167],[-.003,.52,.158],[.011,1.025,.121],[.118,1.187,-.047]],.012,true);
    for(let j=0;j<3;j++)rod(hitch,blue,[-.748,1.344,.113*j-.122],[-.181,1.344,.113*j-.122],.105,.107,20);
    for(let j=0;j<2;j++)box(hitch,dark,-.323-.276*j,1.349,0,.037,.224,.459);
    box(hitch,oak,-.398,1.24,0,.623,.103,.426);box(hitch,coral,-.451,1.21,0,.614,.042,.446);
    for(let s of [-1,1]){
      const x=-.468+s*.246;
      rope(hitch,dark,[[x,1.318,.214],[x*.94,1.046,.251],[x,.794,.26]],.017);
      hoop(hitch,brass,x,.714,.26,.096,.014,Z);
      box(hitch,iron,x,.623,.26,.123,.021,.06);
    }
    const label=tassel(hitch,.698,1.197,.08,.341,red);bake(hitch);
    return ({time,k})=>{label.rotation.z=.091*cos(time*2)+.51*k;hitch.position.y=.087*k};
  }
  function exit(p){
    const camp=group(p,"园外帐棚",0,0,-1.164);
    const tarp=mat(0xd3be8f,.8,0,{side:T.DoubleSide,map:weave,bumpMap:weave,bumpScale:.0012});
    for(let s of [-1,1]){
      const x=1.632*s;
      rod(camp,oak,[x,0,1.083],[x,1.146,1.083],.049);
      rod(camp,wood,[x,.986,1.151],[0,2.211,1.151],.049);
      rod(camp,wood,[x,1.071,-1.257],[0,2.234,-1.257],.034);
      sheet(camp,tarp,28,10,(u,v)=>[x*(1-v),1.026+v*1.198-.122*sin(u*PI)+.011*sin(37*u),2.518*u-1.315]);
      sheet(camp,tarp,18,12,(u,v)=>[x-.05*sin(u*PI*9),1.045-.973*v-.096*sin(u*PI),2.518*u-1.315]);
      sheet(camp,tarp,15,13,(u,v)=>[s*lerp(.021+v*.692,1.628,u),2.197-u*1.126-v*(2.167-1.126*u),1.107+.037*sin(u*18+v*3)]);
      rope(camp,blue,[[0,2.204,1.192],[x*.51,1.595,1.196],[x,1.021,1.196]],.042);
      rope(camp,string,[[x,1.044,1.126],[x*1.244,.489,1.412],[x*1.391,.029,1.64]],.012);
      rod(camp,dark,[x*1.391,-.023,1.64],[x*1.405,.202,1.64],.031);
      lantern(camp,x*.876,1.189,1.234,.883);
    }
    rod(camp,dark,[0,.023,-1.273],[0,2.296,-1.273],.061);
    rod(camp,dark,[0,2.195,-1.386],[0,2.195,1.315],.054);
    sheet(camp,tarp,15,15,(u,v)=>[(u-.5)*3.236,(1-v)*(2.148-abs(u-.5)*2.23),-1.242]);
    shadow(camp,0,0,4.63,3.672);
    const trunk=chest(camp,.856,.013,.154,.872);trunk.lid.rotation.x=-.045;
    keg(camp,-1.134,0,.741,.864);
    const brazier=group(p,"营火",-1.762,0,1.121);
    spindle(brazier,iron,0,0,0,[[.073,.031],[.172,.032],[.113,.07],[.081,.266],[.219,.323],[.282,.464],[.251,.459]],28);
    for(let i=0;i<6;i++){
      let a=TAU*i/6;
      rod(brazier,dark,[.199*sin(a),.393,.199*cos(a)],[.1*sin(a+1),.526,.1*cos(a+1)],.036);
      rod(brazier,iron,[.153*sin(a),.27,.153*cos(a)],[.288*sin(a),.551,.288*cos(a)],.014);
    }
    hoop(brazier,bronze,0,.552,0,.283,.017);shadow(brazier,0,0,.842,.794);
    const flame=group(brazier,"炭火",0,.429,0);
    for(let i=0;i<9;i++){
      let x=.144*cos(i*TAU/9),z=.148*sin(i*TAU/9);
      rod(flame,i%3?ember:gold,[x,0,z],[x*.641,.185+.123*cos(i*5),z*.662],.076,.003,9);
    }
    const smoke=wisps(brazier,0,.612,0,true);
    bake(camp);bake(flame);bake(brazier);
    return ({time})=>{flame.scale.y=.86+.17*sin(11*time)+.113*sin(19*time);smoke(time,.62)};
  }
  // A small stage set on the last existing checkpoint. The lit lattice,
  // jamb spacing and hanging lamps belong to the room we will enter.
  // Keep the entire approach and the turning place clear.
  function quarters(p){
    const tile=mat(0x3e494c),cap=mat(0x6a7070),stone=mat(0x8f8981),trim=mat(0x472a21);
    const paper=own(new T.MeshBasicMaterial({map:paint((g,w,h)=>watchLattice(g,w,h,rand),512,768)}));
    const eave=mat(0x284b47,.73);
    const light=own(new T.MeshBasicMaterial({map:paint((g,w,h)=>watchSilk(g,w,h,rand),384,256)}));
    const warmth=own(new T.SpriteMaterial({map:paint(watchGlow,128),opacity:.31,
      blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
    const brick=own(new T.MeshBasicMaterial({map:paint((g,w,h)=>{
      fill(g,'#302729',0,0,w,h);
      for(let i=0;i<14;i++)for(let j=0;j<8;j++){
        fill(g,['#574b48','#544743','#584c4a','#504442'][Math.floor(4*rand())],i*48,j*48,47,47)
      }
      for(let i=0;i<16000;i++)fill(g,rand()<.5?'#1c1a1918':'#a5957c17',rand()*w,rand()*h,3,1);
      for(const s of [-1,1]){
        const x=w/2+167*s;
        const a=g.createRadialGradient(x,h-42,1,x,h-42,191);
        a.addColorStop(0,'#df7d3e8a');a.addColorStop(1,'#97431c00');
        fill(g,a,0,0,w,h)
      }
    },672,384)}));
    const behind=-6.27,z=-1.66,half=4.46;
    shadow(p,0,-3.52,14,10);
    box(p,stone,0,.037,-3.81,9.28,.183,5.54);
    object(p,new T.PlaneGeometry(9.13,5.472).rotateX(-PI/2),brick,0,.132,-3.81);
    box(p,dark,0,1.82,behind,8.93,3.64,.23);
    box(p,trim,0,3.56,-3.836,9,.19,5.22);
    for(const h of [-1,1]){
      const x=3.099*h;
      box(p,oak,x,.608,z,2.66,1.023,.19);
      box(p,trim,x,3.281,z,2.81,.742,.187);
      for(const offset of [-.648,.648])box(p,paper,x+offset,2.013,z,1.296,1.895,.114);
      box(p,oak,h*half,1.821,-3.94,.157,3.56,4.82);
      // A glimpse of warm paper is the first landmark past the grey wall.
      for(const t of [-.765,.765]){
        box(p,paper,(half+.084)*h,2.019,-3.97+t,1.47,1.886,.031,0,h*PI/2);
        for(const y of [1.025,2.998])box(p,trim,(half+.106)*h,y,-3.97+t,.105,.104,1.578)
      }
      for(const t of [-1.548,0,1.548])box(p,trim,(half+.104)*h,1.784,-3.97+t,.117,3.482,.129);
      for(const t of [1.523,3.046]){
        box(p,paper,h*t,1.969,behind+.133,1.473,1.984,.056);
        box(p,trim,h*(t-.779),1.75,behind+.155,.094,3.461,.132)
      }
      for(const y of [.985,3.02])box(p,trim,h*2.291,y,behind+.155,3.131,.112,.147);
      for(const y of [.179,1.01,1.118,2.977,3.15])box(p,trim,x,y,z,2.68,.07,.262);
      for(const t of [1.69,3.1,4.44]){
        const w=t===3.1?.077:.133;
        rod(p,wine,[t*h,.09,z+.122],[t*h,3.47,z+.122],w,w*.89,12);
        if(w>.1)for(const [y,r,l,m] of [[.241,.185,.26,stone],[.37,.166,.087,gray],[2.97,.139,.105,eave],[3.19,.167,.152,red]]){
          rod(p,m,[t*h,y-l/2,z+.122],[t*h,y+l/2,z+.122],r)
        }
      }
      box(p,trim,x,.549,z+.116,2.485,.559,.052);
      box(p,oak,x,.549,z+.148,2.35,.446,.031);
      // A door leaf set back into the lit vestibule.
      box(p,oak,1.407*h,1.587,-2.458,.14,3.01,1.66,0,-.245*h);
      for(const y of [.401,1.368,2.679])box(p,dark,1.414*h,y,-2.458,.199,.103,1.662,0,-.245*h);
      const lamp=lantern(p,2.146*h,3.38,z+.724,1.31,light);
      const shine=new T.Sprite(warmth);lamp.add(shine);
      shine.position.set(0,-.31,.037);shine.scale.set(1.23,1.31,1);
      lamp.rotation.z=.06*h;
      for(const t of [1.69,4.37]){
        box(p,eave,h*t,3.309,z+.19,.532,.151,.92);
        box(p,red,h*t,3.395,z+.2,.376,.166,1.21);
        box(p,bronze,h*t,3.37,z+.813,.303,.082,.018)
      }
    }
    box(p,oak,0,3.238,z,3.426,.453,.196);
    box(p,trim,0,.157,z,3.345,.082,.232);
    box(p,gray,0,.025,-.911,4.35,.124,.553);
    for(const end of [-1,1]){
      const edge=-3.98+end*3.56;
      box(p,trim,0,3.528,edge,10.34,.192,.245);
      box(p,eave,0,3.492,edge+end*.112,10.216,.133,.069);
      box(p,bronze,0,3.516,edge+end*.156,10.214,.012,.022);
      for(let i=-23;i<=23;i++){
        const x=i*.216,lift=.164*(i/23)**6;
        rod(p,tile,[x,4.907,-3.98],[x,3.668+lift,edge],.082,.086,7);
        rod(p,cap,[x,3.667+lift,edge],[x,3.657+lift,edge+end*.109],.096,.087,9)
      }
      box(p,tile,0,4.191,-3.98+1.795*end,10.18,.173,3.889,.337*end);
      rod(p,cap,[-5.172,3.578,edge],[5.172,3.578,edge],.052)
    }
    box(p,tile,0,4.994,-3.98,10.36,.291,.265);
    rod(p,cap,[-5.291,5.147,-3.98],[5.291,5.147,-3.98],.113);
    // Side walls end below the ridge. A dark verge bridges the gable.
    for(const s of [-1,1]){
      const x=4.465*s;
      object(p,new T.CylinderGeometry(1,1,.18,3).rotateY(PI/2).rotateZ(PI/2).scale(1,.824,3.676),
        dark,x,3.959,-3.98);
      box(p,tile,5.02*s,4.161,-2.211,.191,.271,3.96,.34);
      box(p,tile,5.02*s,4.161,-5.749,.191,.271,3.96,-.34)
    }
    for(let i=0;i<5;i++)for(let j=-2;j<=2;j++)
      box(p,(j+i)%2?gray:stone,1.187*j,-.039,-.322+i*1.105,1.171,.119,1.088);
    return ()=>{}
  }
  const build={quarters,dispatch,rescue,cache,bell,loot,fuse,guard,trace,ride,exit};
  const bystander=person(anchor,1367,0,0,0);
  // Keep the last physical interaction in the garden while its motion
  // settles. A second cache can use the spare slot, never the one in view.
  const behind=group(root,'身后 · 用过的器物');
  let current=null,elapsed=0,alarm=0,completed=0,active=null,previous=null,settled=0,doneAt=null;
  function releasePrevious(){
    if(!previous)return;
    previous.p.visible=false;anchor.add(previous.p);previous=null
  }
  function hide(reset=true){
    if(present){
      if(!reset&&(present.q.done||present.q.returning||present.q.care!=null)){present.retreat();leaving.push(present)}
      else present.dispose();
      present=null;
    }
    if(reset){for(const c of leaving)c.dispose();leaving.length=0}
    if(reset)releasePrevious();
    if(current){
      if(!reset&&current.state?.done&&['bell','fuse','cache'].includes(active.type)){
        releasePrevious();
        behind.position.copy(anchor.position);behind.rotation.copy(anchor.rotation);
        previous=current;behind.add(previous.p);settled=0
      }else current.p.visible=false
    }
    anchor.visible=false;current=null;focusY=undefined;
  }
  function place({x,z,yaw=0,type,id,chapter=0,station=0,lead=true,voice,next,streets}){
    hide(false);
    if(type==='rally'){
      while(leaving.length>2)leaving.shift().dispose();
      present=makeWitness({x,z,yaw,id,next,voice,streets});
      focusY=present.q.eye;
      return present.props;
    }
    if(id===287)type='quarters';
    if(!Object.hasOwn(build,type))return;
    const key=previous&&records.get(type)===previous?type+' · 乙':type;
    if(!records.has(key)){
      const p=group(anchor,"任务现场 · "+type),update=build[type](p);
      bake(p);records.set(key,{p,update});
    }
    current=records.get(key);current.p.visible=true;anchor.visible=true;doneAt=null;
    anchor.position.set(x,nav.floor(x,z),z);anchor.rotation.y=yaw;anchor.userData.chapter=chapter;
    const identity=lead?(station===1&&type==="bell"?"an":leadCast[station]):null;
    active={chapter:lead?chapter:-1,station,lead,identity,type,id};
    if(type==='cache'){
      current.p.position.set(0,0,0);
      if(gardenDressing(id))active.bandages=layLinen(current.p,x,z,yaw);
      else for(const slat of current.p.userData.plinth||[])slat.visible=false
    }
    bystander.root.visible=false;
    if(identity&&!["guard","rescue","rally","fuse"].includes(type)){
      const distance=type==="bell"?1.15:type==="loot"?1.29:.965;
      for(let side of [1,-1]){
        const X=x+distance*side*cos(yaw),Z=z-distance*side*sin(yaw),Y=nav.floor(X,Z);
        if(!Number.isFinite(Y)||abs(Y-anchor.position.y)>.4||nav.clear&&!nav.clear(X,Z,Y,.28))continue;
        bystander.root.position.set(distance*side,Y-anchor.position.y,0);bystander.root.visible=true;break;
      }
    }
    alarm=0;elapsed=0;completed=0;
    tick(0,{time:0,x:x+sin(yaw),z:z+cos(yaw)});
    if(id===167)active.evidence={eye:anchor.localToWorld(vec(.061,1.538,.531)),centre:anchor.localToWorld(vec(.034,.015,.036))};
    if(id===89||id===166){
      const view=(x,y,z,focus)=>({eye:anchor.localToWorld(vec(x,y,z)),centre:anchor.localToWorld(vec(focus,1.134,.166))});
      active.keg={wide:view(-.036,1.716,.774,.057),narrow:view(.034,1.864,.967,.133)}
    }
    return current.p;
  }
  const local=vec();
  function tick(dt,frame={}){
    const {time=0,progress=0,done=false,underFire=false,x=0,z=0}=frame;
    const step=max(.001,min(.125,dt));
    for(let i=leaving.length-1;i>=0;i--){
      const v=leaving[i];
      if(hypot(v.q.x-x,v.q.z-z)>71){v.dispose();leaving.splice(i,1)}
      else v.tick(step,frame);
    }
    if(previous){
      const dx=x-behind.position.x,dz=z-behind.position.z;
      if(dx*dx+dz*dz>36*36)releasePrevious();
      else if(dt&&settled<4.5){
        const s=previous.state;
        settled+=step;s.dt=step;s.time=time;s.elapsed+=step;s.after+=step;
        s.k=1;s.attending=false;previous.update(s)
      }
    }
    if(present){present.tick(step,frame);focusY=present.q.eye;return}
    if(!current)return;
    dt=max(.001,min(.125,dt));elapsed+=dt;
    alarm+=(+!!underFire-alarm)*(1-Math.exp(-dt*6));
    const target=done?1:clamp(progress);
    completed+=(target-completed)*(1-Math.exp(-dt*17));
    const k=ease(done?max(completed,clamp(progress)):completed);
    local.set(x,anchor.position.y,z);anchor.worldToLocal(local);
    if(done&&doneAt==null)doneAt=elapsed;
    const state=current.state={time,elapsed,dt,k,local,alarm,done,after:done?elapsed-doneAt:0,
      shot:!!frame.shot,diverted:!!frame.diverted,pressure:clamp(progress),attending:frame.attending,...active};
    current.update(state);
    if(bystander.root.visible)bystander(state,false,0,(1-alarm)*(.16+.49*k));
  }
  function dispose(){
    hide();anchor.removeFromParent();behind.removeFromParent();
    for(let a of cast.values())retire(a);cast.clear();costumes.clear();
    for(let a of assets)a.dispose();assets.clear();records.clear();
  }
  hide();
  const probe=vec();
  function free(x,z,ride){
    if(!current||active.type!=='quarters'||abs(x-anchor.position.x)>12||abs(z-anchor.position.z)>12)return true;
    const q=anchor.worldToLocal(probe.set(x,anchor.position.y,z)),r=ride?1.36:.42;
    return q.z>-1.42+r||q.z< -6.43-r||abs(q.x)>4.54+r;
  }
  return {place,tick,hide,dispose,free,shadow,
    returnFor:plan=>present?.returnFor?.(plan),
    get tending(){return present?.q.care!=null||leaving.some(a=>a.q.care!=null)},
    get bandages(){return current&&active.bandages},get evidence(){return current&&active.evidence},get keg(){return current&&active.keg},linen:parent=>riderLinen(T,parent,own),castMember:actor,visitor:id=>castActor(id,true),get speaker(){return present?.q||null},get patient(){return present?.patient},get focusY(){return focusY},
    get identity(){
      return current&&(bystander.root.visible||["guard","rescue","rally"].includes(active.type))?active.identity:null;
    }
  };
}
