// Idle work has its own beat. All contacts require line of sight to the
// object, a stationary actor and both hands free of the fighting state.
const GardenPlunder=Object.freeze({
 // The point someone heard may be on the other bank. A man walking
 // to the cases still knows which bridge he was on when he stopped.
 leaveLane(e){
   if(e.role!=='looting'||!e.pathIn?.length)return;
   e.outbound={site:e.home,start:[e.x,e.z],way:e.pathIn.slice()};
 },
 rejoin(e,now,dt,step,nav,streets){
   const q=e.outbound;
   if(!q)return false;
   if(e.role!=='looting'||q.site!==e.home||e.pathIn?.length){
      e.outbound=null;return false
   }
   if(e.inquiry||e.alarm||e.bash||e.reload||e.stun||e.warning||e.fire||
      e.disarmed||e.alertUntil>now||e.searchTime>now&&e.search)return false;
   if(!q.path||now-q.tick>.31){
      // The guide allows for a rider. Here the last corner may only
      // be wide enough for a foot soldier. Reuse a clear first step.
      const [x,z]=q.way[0];
      const d=Math.hypot(e.x-x,e.z-z);
      if(Math.hypot(e.x-q.start[0],e.z-q.start[1])<.68&&d<7.36){
         const n=Math.max(1,Math.ceil(d/.094));
         let clear=true,y=e.y;
         for(let i=1;i<=n;i++){
            const X=e.x+(x-e.x)*i/n,Z=e.z+(z-e.z)*i/n;
            if(!nav.clear(X,Z,y,.31)||!streets.free(X,Z,.305)){clear=false;break}
            y=nav.floor(X,Z,y)
         }
         if(clear){
            e.pathIn=q.way;e.outbound=null;e.reserve=0;
            e.bypass=e.probe=e.march=null;e.blocked=e.waited=0;
            step(e,x,z,1.96,dt,.13);
            return true
         }
      }
      q.path=[[e.x,e.z],q.start,...q.way];
      q.i=1;q.plan=makeGardenGuide(nav,streets,q.path);
      q.since=now;q.wait=0;
      e.bypass=e.probe=e.march=null;e.blocked=e.waited=0
   }
   q.tick=now;
   for(;q.i<q.path.length;q.i++){
      const [x,z]=q.path[q.i];
      if(Math.hypot(x-e.x,z-e.z)>.18)break
   }
   if(q.i>=q.path.length){
      e.outbound=null;return false
   }
   const g=q.plan;
   q.i=g.update(e,q.i,q.path.length-1,dt,e.blocked,false);
   if(g.waiting){
      q.wait+=dt;
      GardenPatrol.stop(e)
   }else{
      q.wait=0;
      const [x,z]=g.target(q.i);
      step(e,x,z,1.96,dt,.033)
   }
   if(q.wait>.92||e.blocked>.62||e.waited>1.42||now-q.since>29){
      // A newly closed door can invalidate a lane. Give it back
      // to the regular approach and its ordinary timeout.
      e.pathIn=q.path.slice(q.i);e.reserve=0;e.blocked=e.waited=0;e.outbound=null
   }
   return true
 },
 // Coming back from a sound is still a walk, not an idle pose beside
 // the noise. A blocked worker stops to listen before trying again.
 back(e,dt,now,step){
   const [x,z]=e.home;
   const d=Math.hypot(e.x-x,e.z-z);
   if(d<=.155){
     e.returnToLoot=null;e.blocked=0;
     return false
   }
   let q=e.returnToLoot;
   if(!q||q.order!==e.search||now-q.at>.29){
      e.blocked=0;
      q=e.returnToLoot={order:e.search,at:now,best:d,slow:0,waiting:0,facing:e.dir}
   }
   q.at=now;
   if(q.waiting>0){
      q.waiting=Math.max(0,q.waiting-dt);
      GardenPatrol.stop(e);
      const t=(1-q.waiting/1.94);
      GardenPatrol.face(e,q.facing+e.side*.64*Math.sin(t*6.283),dt,2.14);
      if(!q.waiting){e.blocked=0;q.slow=0;q.best=d}
      return true
   }
   if(d<q.best-.08){q.slow=0;q.best=d}
   else q.slow+=dt;
   if(e.blocked>.95||q.slow>2.21){
      e.bypass=e.probe=e.march=null;
      q.waiting=1.94;q.facing=e.dir;
      GardenPatrol.stop(e);
      return true
   }
   step(e,x,z,1.74,dt,.123);
   return true
 },
 allowed(e,clock,at){
   return !!(e.atLoot&&e.hp>0&&!e.alarm&&!(e.alertUntil>clock)&&!(e.searchTime>clock)&&
     !e.reload&&!e.stun&&!e.bash&&!e.fire&&!e.warning&&!e.move&&e.departure==null&&
     !e.pathIn?.length&&e.approach!=='waiting'&&
     Math.hypot(e.x-at.home[0],e.z-at.home[1])<.21&&Math.cos(e.dir-at.dir)>.991)
 },
 lane(path,task,x,z){
   if(Math.hypot(task.x-x,task.z-z)<2.4)return false;
   for(let i=Math.max(1,task.approach+1);i<=Math.min(path.length-1,task.i+3);i++){
     const [a,b]=path[i-1],[c,d]=path[i],u=c-a,v=d-b;
     const f=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));
     if(Math.hypot(x-a-f*u,z-b-f*v)<1.61)return false
   }
   return true
 },
 // Once chosen, a pair can work only while BOTH men can see each
 // other and their feet stay planted. No actors are added to the wave.
 job(id,pair){
   if(pair&&[61,113,154,156,244].includes(id))return 'tug';
   if([31,50,105,129,153,158,203,244].includes(id))return 'scroll';
   if([43,49,78,131,146,155,181,209,238].includes(id))return 'stare';
   return [12,27,30,69,159,166,171].includes(id)?'bell':'case'
 },
 words:{
   bell:['把绳子割了。','钟舌也拿走。','轻点，震得手麻。'],
   case:['撬箱角，别磕了花纹。','锁眼里有半截钥匙。','你听，里头还有一层。'],
   scroll:['别折，里头有画。','抓木头，别抓绢！','把穗子塞进去。'],
   tug:['松手！这头是我的。','那就从当中撕开。'],
   kite:['线头上系了张纸。','放风筝用的？','这根线够长的。'],
   junk:['这么小一条船。','连帆都有两面。','船帮上有个字。'],
   go:['怎么全是白的？','听，石头碰在一起。','黑的那一罐呢？'],
   stare:['就这一只。','这里头还塞着棉花。','这么小的鞋。']
 },
 // Finish the current motion before checking the approach. There are no
 // player coordinates here. The direction comes from the guard's route.
 lookout(w,dt,working){
    const e=w.e,m=w.q.state;
    if(!e||w.actors?.length>1)return dt;
    if(!working||!e.atLoot||!e.hp||e.keepWorking||w.fall||e.exchange||e.glance){
       w.pause=null;e.lookBack=null;
       return dt
    }
    if(!(dt>0))return 0;
    const ready={case:2.91,bell:2.46,scroll:5.86,stare:7.12}[w.kind];
    let a=w.pause;
    if(!a&&ready&&m.hits&&m.hits!==w.looked&&m.age>=ready&&!m.touch&&m.swing<.02){
       const turn=(e.watch??e.dir)-e.dir;
       const lane=Math.atan2(Math.sin(turn),Math.cos(turn));
       let sign=Math.sign(lane)||e.side||1;
       if(m.hits%3===2)sign*=-1;
       const reach=sign*Math.max(.66,Math.min(2.08,Math.abs(lane)));
       const step=Math.max(0,Math.abs(reach)-1.02);
       const sweep=.33+.157*step;
       const left=.26+.067*(((e.idx||0)+m.hits)%3);
       a=w.pause={time:0,reach,left,sweep,step,yaw:0,body:0,face:0,rise:0};
       w.looked=m.hits;
    }
    if(!a)return dt;
    const rise=x=>Math.min(1,Math.max(0,x));
    const smooth=x=>x*x*(3-2*x);
    const t=a.time+=dt;
    const last=.067+a.sweep+a.left;
    if(t>=last+a.sweep+.057){
       w.pause=e.lookBack=null;return Math.min(dt,t-last-a.sweep-.057)
    }
    // Weight comes off the free boot before the stronger turn. Facing,
    // the moving line of sight and the rendered head share the same angle.
    const out=smooth(rise((t-.065)/a.sweep));
    const back=smooth(rise((t-last)/a.sweep));
    a.rise=smooth(rise(t/.29))*(1-smooth(rise((t-last-a.sweep+.24)/.29)));
    a.face=Math.sign(a.reach)*Math.min(1.02,Math.abs(a.reach))*out*(1-back);
    a.body=Math.sign(a.reach)*a.step*smooth(rise((t-.097)/a.sweep))*
      (1-smooth(rise((t-last-.025)/a.sweep)));
    a.yaw=a.face+a.body;
    e.lookBack=a;
    return 0
 },
 // A figure at the edge of the worker's view has to stay exposed long
 // enough for him to look twice. Getting behind the wall clears the look.
 glimpse(e,dt,angle,seen,level,speed){
   const a=e.lookBack;
   if(a&&!seen)a.doubt=0;
   if(!a||!seen||e.alarm||e.role!=='looting')return seen;
   if(Math.abs(angle)<.52||e.dist<=3.25)return true;
   const live=a.rise>.65&&e.dist<13.6&&speed>.31;
   a.doubt=live?(a.doubt||0)+dt:0;
   return a.doubt>=[.46,.36,.24][level]
 },
 create(kind){
   const bell=kind==='bell',s={age:0,swing:0,bend:0,angle:0,touch:false,hits:0,breaks:0,working:false};
   const ramp=(t,a,b,u=Math.min(1,Math.max(0,(t-a)/(b-a))))=>u*u*(3-2*u);
   function advance(dt,working){
     if(!working){
       if(s.working)s.breaks++;
       s.working=false;s.touch=false;s.age=0;s.swing=0;s.bend=0;
       s.angle*=Math.exp(-dt*8);return false
     }
     s.working=true;
     if(kind==='scroll'||kind==='stare'||kind==='tug'){
       const roll=kind==='scroll',pull=kind==='tug',span=pull?3.8:roll?6.2:7.5;
       const before=s.touch,t=s.age=(s.age+dt)%span;
       s.swing=ramp(t,.47,1.59)*(1-ramp(t,span-1.83,span-.37));
       s.bend=pull?.52+.44*Math.sin(t*2*Math.PI/span):roll?(1-s.swing)*.68:.11+.29*s.swing;
       s.angle=pull?Math.sin(t*2*Math.PI/span):s.swing*(roll?1.2:.41);
       s.touch=t>.61&&t<span-.38;
       if(!before&&s.touch){s.hits++;return true}
       return false
     }
     const span=bell?3.17:3.89,t=s.age=(s.age+dt)%span;
     const before=s.touch;
     s.touch=t>=.79&&t<(bell?.94:1.51);
     s.swing=ramp(t,.52,.79)*(1-ramp(t,bell?.94:1.51,bell?1.44:2.29));
     s.bend=ramp(t,.23,.93)*(1-ramp(t,1.56,2.88));
     if(bell){
       const age=t-.79;
       s.angle=age<0?0:.126*Math.sin(age*16)*Math.exp(-age*3.27)
     }else s.angle=.443*ramp(t,.87,1.46)*(1-ramp(t,1.55,1.95));
     if(!before&&s.touch){s.hits++;return true}
     return false
   }
   return {state:s,advance}
 }
});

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
  // Reuse the stands across the entire journey. The trunk hinge is on its
  // far side. The small bell, down from its frame, rocks on a wooden cradle.
  const models={},tip=V(),direction=V(),localTip=V(),angle=new T.Euler(0,0,0,'YXZ');
  let work;
  function stand(kind){
    if(models[kind])return models[kind];
    const root=new T.Group(),ring=kind==='bell';
    root.name=ring?'取下的铜钟':'未能合上的漆箱';stage.add(root);
    const solid=(group,build)=>{
      const body=new T.Mesh(bake(build),shared);
      body.castShadow=body.receiveShadow=true;group.add(body);return body
    };
    solid(root,(add,orb,rod)=>{
      const plank=(c,x,y,z,w,h,d)=>add(c,new T.BoxGeometry(w,h,d),x,y,z);
      if(ring){
        for(const z of [-.235,.235]){
          plank(0x673820,0,.094,z,.798,.17,.129);
          for(const x of [-.28,.28])plank(0x492616,x,.165,z,.095,.27,.166)
        }
        plank(0x7c4a29,0,.126,0,.278,.092,.554)
      }else{
        const wood=0x733124;
        for(const x of [-.452,.452]){
          plank(0x4f1f16,x,.263,0,.058,.514,.59);
          rod(0x92623a,[x,.06,-.26],[x,.06,.26],.06)
        }
        plank(wood,0,.112,0,.897,.046,.551);
        for(const z of [-.279,.279]){
          plank(wood,0,.301,z,.917,.439,.046);
          for(const x of [-.322,.322])plank(0x996637,x,.307,z,.055,.43,.065)
        }
        plank(0xb48746,0,.452,-.312,.137,.138,.028);
        for(let i=0;i<5;i++){
          const x=.295-i*.144;
          rod(i%2?0x9f4736:0xe3cc98,[x,.46,-.209],[x,.46,.216],.059);
          for(const z of [-.131,.14])rod(0x664328,[x,.46,z],[x,.46,z+.02],.063)
        }
      }
    });
    const lid=new T.Group();root.add(lid);lid.position.set(0,ring?.17:.526,ring?0:.301);
    if(ring)solid(lid,(add,orb,rod)=>{
      const r=[[.27,0],[.282,.038],[.273,.059],[.206,.14],[.19,.397],[.171,.466],[.137,.495],[.07,.517],[0,.52]];
      add(0x906c39,new T.LatheGeometry(r.map(([x,y])=>new T.Vector2(x,y)),26));
      for(const [y,radius] of [[.04,.279],[.174,.204],[.197,.203],[.387,.191]])
        add(0x534125,new T.TorusGeometry(radius,.012,6,25),0,y,0,0,0,PI*.5);
      for(let k=0;k<10;k++){
        const a=k*tau/10;
        orb(0xb79256,sin(a)*.197,.297,cos(a)*.197,.021,.061,.021)
      }
      add(0x7e5931,new T.TorusGeometry(.079,.023,8,22),0,.553,0)
    });
    else solid(lid,(add,orb)=>{
      add(0x6a281d,new T.BoxGeometry(.981,.094,.622),0,.047,-.301);
      // Broken brass hasp, separate from the plate on the front of the case.
      add(0xb9894f,new T.BoxGeometry(.168,.113,.047),0,.053,-.629);
      add(0xe3b252,new T.BoxGeometry(.138,.028,.08),0,.006,-.65);
      orb(0x513726,0,.06,-.654,.019,.019,.005);
      for(const x of [-.322,.322]){
        add(0x996637,new T.BoxGeometry(.061,.106,.637),x,.047,-.301);
        for(const z of [-.56,-.32,-.061])orb(0xd7a360,x,.105,z,.012)
      }
    });
    root.visible=false;
    return models[kind]={root,lid}
  }
  // Keep a single set of props for these tasks, even across retries. The
  // brass ends of the scroll sit on a common rigid axle. The two borders of
  // the silk are driven by four hands, with slack falling below their grips.
  function carried(kind){
    if(models[kind])return models[kind].root;
    const root=new T.Group();root.visible=false;stage.add(root);
    root.name=({scroll:'院画 · 双轴',tug:'争夺的金地红绸',stare:'灯下的小棉鞋',junk:'彩绘小船',go:'白子棋罐',kite:'纸鸢线板'})[kind];
    if(kind==='tug'){
      const geometry=new T.BufferGeometry();
      const data=new T.BufferAttribute(new Float32Array(21*4*3),3);
      data.setUsage(T.DynamicDrawUsage);
      const ix=[],rgb=[];
      for(let i=0;i<=20;i++)for(let j=0;j<4;j++){
        const k=i*4+j,c=new T.Color(j===0||j===3?gold:i%5===2?0xd26b30:0xaf1a09);
        rgb.push(c.r,c.g,c.b);
        if(i&&j)ix.push(k-5,k-4,k,k,k-1,k-5)
      }
      geometry.setIndex(ix);geometry.setAttribute('position',data);
      geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      const cloth=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
      const ribbon=new T.Mesh(geometry,cloth);ribbon.frustumCulled=false;
      root.add(ribbon)
    }else{
      const geometry=bake((add,orb,rod,knot)=>{
        if(kind==='scroll'){
          for(const [y,z,len,color] of [[0,0,.759,0xd8bc78],[.085,0,.657,0x77a091]]){
            rod(leather,[-len-.09,y,z],[len+.09,y,z],.029);
            rod(color,[-len,y,z],[len,y,z],.057,.057,18);
            for(const k of [-1,1]){
              rod(gold,[k*(len-.023),y,z],[k*(len+.015),y,z],.06);
              orb(lacquer,k*(len+.094),y,z,.033,.045,.045);
              rod(0x8e231c,[k*.405,y,z],[k*.436,y,z],.06)
            }
          }
          // A torn corner still has the outline of a hill and a red seal.
          add(0xe6cc8c,new T.BoxGeometry(.318,.24,.009),-.563,-.12,.052);
          for(let j=0;j<9;j++)orb(0x496d62,-.685+j*.032,-.157,.061,.029,.044+.038*sin(.98*j),.006);
          add(lacquer,new T.BoxGeometry(.046,.048,.006),-.452,-.065,.062)
        }else if(kind==='kite'){
          // Split bamboo winder, crimson cord, loose kite-paper tail.
          for(const x of [-.061,.061]){
            rod(0xd7af73,[x,.048,-.151],[x,.048,.151],.015,.017);
            for(const i of [-1,1])rod(0x653a21,[x,.048,i*.123],[x,.048,i*.154],.018)
          }
          for(const z of [-.1,.1])rod(0xd7ad63,[-.059,.05,z],[.059,.05,z],.016);
          for(let i=0;i<19;i++){
            const z=-.083+i*.009,j=i%6===4?0xffbb54:0xb12e22;
            add(j,new T.BoxGeometry(.156,.038,.008),0,.048,z,0,.01*sin(i))
          }
          knot(0xeacf8d,[[.034,.062,.018],[.073,.089,.068],[.036,.103,.069],[.011,.083,-.036],[-.061,.078,-.114]],.005);
          for(const k of [-1,1])
            add(k<0?0xb0361c:0x248475,new T.BoxGeometry(.047,.005,.133),-.034*k,.076,.096,.14,.23*k)
        }else if(kind==='junk'){
          // A thumb-sized painted pleasure boat, mast and two ribbed sails.
          orb(0x54271f,0,.026,0,.077,.042,.165);
          orb(0xcd4121,0,.049,0,.081,.032,.174);
          orb(0xdbab54,0,.063,0,.08,.017,.157);
          for(const k of [-1,1]){
             const h=k<0?.156:.221;
             rod(0x73382b,[0,.076,.062*k],[0,h,.062*k],.005);
             add(k<0?0x27786e:0xe7b960,new T.BoxGeometry(.007,h-.099,.07),0,(h+.087)/2,.057*k,0,.27,-.112);
             for(let i=0;i<5;i++){
               const y=.094+i*(h-.112)/4;
               rod(0xfad18d,[-.011,y,k*.059-.039],[.013,y-.009,k*.059+.041],.003)
             }
          }
          add(0x942219,new T.BoxGeometry(.011,.017,.049),0,.219,.042,-.05,.25,.104)
        }else if(kind==='go'){
          // Lid held ajar on a box of white stones.
          rod(0x572921,[0,.002,0],[0,.088,0],.078,.092,20);
          rod(0xdb923b,[0,.077,0],[0,.083,0],.094,.094,20);
          for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){
             if(x*x+z*z>5)continue;
             orb(0xfff1d7,x*.029,.094+.002*sin(x+z),z*.029,.015,.009,.015)
          }
          add(0x292326,new T.CylinderGeometry(.094,.094,.023,24),0,.138,-.067,0,.1,-.72);
          orb(0xd09146,0,.152,-.087,.018)
        }else{
          // Cotton sole, contrasting piping and two embroidered eyes
          // on a turned-up toe. The small shoe has to read against a cuff.
          orb(0x4c2720,0,-.012,0,.075,.02,.153);
          orb(0xf6d693,0,.004,0,.076,.022,.155);
          // A cotton 五 turned along the sole. Match the sketch the
          // rider drew, including the slant and short broken end.
          add(0x292d2a,new T.BoxGeometry(.062,.006,.063),0,-.031,.031);
          const stitch=(x,z,u,v)=>rod(0xffdfb2,[x,-.035,z+.03],[u,-.035,v+.03],.00165);
          stitch(-.021,.019,.018,.02);stitch(-.002,.02,-.011,-.017);
          stitch(-.019,.004,.011,.005);stitch(.011,.005,.008,-.017);
          stitch(-.023,-.019,.023,-.017);
          orb(0xc83513,0,.044,.006,.076,.054,.145);
          orb(0xb4220d,0,.075,.092,.078,.058,.064);
          rod(0xbd3418,[0,.06,-.06],[0,.137,-.065],.07,.077,20);
          rod(0xffdfa4,[0,.121,-.064],[0,.153,-.064],.08,.079,20);
          rod(0x361c17,[0,.154,-.064],[0,.156,-.064],.064,.062,20);
          add(0xffe7c4,new T.TorusGeometry(.071,.011,6,24),0,.153,-.064,0,0,PI/2);
          for(const k of [-1,1]){
            knot(0xffdda1,[[.072*k,.047,-.035],[.064*k,.082,-.079],[.071*k,.119,-.061]],.005);
            knot(0xffbc32,[[k*.046,.055,-.104],[k*.073,.064,-.01],[k*.071,.078,.061],[k*.043,.103,.127]],.006);
            orb(0xffb539,.044*k,.118,.083,.023,.029,.014,-k*.34);
            orb(0xfee092,.036*k,.091,.142,.022,.021,.012);
            orb(0x3e241b,.036*k,.092,.152,.01)
          }
          orb(0xffba38,0,.068,.153,.014,.011,.015)
        }
      });
      let fabric=shared;
      if(kind!=='scroll'){
        // A little bounced light from the torch. Bake into this one prop,
        // without turning on a real-time light or brightening the uniform.
        const {normal,color}=geometry.attributes;
        for(let i=0;i<color.count;i++){
          const f=.72+.28*normal.getY(i)+.08*normal.getZ(i);
          color.setXYZ(i,color.getX(i)*f,color.getY(i)*f,color.getZ(i)*f)
        }
        fabric=new T.MeshBasicMaterial({vertexColors:true})
      }
      const mesh=new T.Mesh(geometry,fabric);
      mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
    }
    models[kind]={root};return root
  }
  const wrap=V(),drop=V(),boneTurn=new T.Quaternion(),rot=new T.Quaternion();
  function handler(w,actor,index){
    const {root,kind,q}=w,roll=kind==='scroll',pull=kind==='tug';
    const arms=[V(),V()],base=V(),q0=new T.Quaternion();
    const track=w.contacts[index]=[V(),V()];
    const offsets=roll?[V(-.211,0,0),V(.211,0,0)]:[V(-.039,-.008,-.068),V(.039,-.011,.049)];
    let body;
    function job(barrel){
      body=barrel.parent;
      // Sling the rifle across the pack before the wrists leave the stock.
      barrel.position.set(-.243,.794,-.288);
      barrel.rotation.set(-1.34,.029,-.37,'YXZ');
      const m=q.state,t=m.age,f=m.swing,j=.015*sin(t*3.6);
      job.gaze=roll?.22*(1-f):pull?.16:.36-.23*f;
      if(pull){
        const sway=m.angle*(index?1:-1);
        for(const k of [-1,1])arms[k>0?1:0].set(.19*k,1.12+.081*sway+j,.338-.118*sway+k*.039)
      }else{
        if(roll){
          base.set(.124*f,1.01+.448*f+j,.37-.151*f);
          q0.setFromEuler(angle.set(-.087,1.18*f,-.09+.128*f,'YXZ'))
        }else{
          const yes=actor.answering||0,turn=actor.exchange||0;
          const low=actor.sign===3?yes:0;
          job.yaw=actor.glance||0;
          job.gaze=job.gaze*(1-turn)-turn*.19+low*.25;
          base.set(.048+.022*turn,1.072+.195*f*(1-turn)+.109*turn-.223*low+j,.373-.063*f+.092*turn-.054*low);
          q0.setFromEuler(angle.set(-m.angle*(1-turn)-.068*turn,.48*sin(t*1.83)*(1-turn)+.37*turn,.066,'YXZ'))
        }
        for(let k=0;k<2;k++)arms[k].copy(offsets[k]).applyQuaternion(q0).add(base);
        body.updateWorldMatrix(true,false);
        stage.updateWorldMatrix(true,false);
        keep.copy(stage.matrixWorld).invert().multiply(body.matrixWorld);
        keep.decompose(root.position,boneTurn,root.scale);
        root.position.copy(base).applyMatrix4(keep);
        root.quaternion.multiplyQuaternions(boneTurn,q0);
        root.updateWorldMatrix(false,false)
      }
      w.posed++
    }
    job.hands=(side,target)=>target.copy(arms[side>0?1:0]);
    job.contact=(side,point)=>{
      const i=side>0?1:0;
      body.localToWorld(track[i].copy(point));
      if(!pull){
        root.localToWorld(wrap.copy(offsets[i]));
        w.maxGap=max(w.maxGap,track[i].distanceTo(wrap))
      }
    };
    return {actor,job,home:actor.home,dir:actor.caseDir}
  }
  function silk(w){
    const [a,b]=w.contacts,m=w.q.state;
    const attr=w.root.children[0].geometry.attributes.position;
    const force=.11+.84*Math.abs(m.angle);
    const slack=min(.95,.125+w.reach*(.165-.087*force));
    const length=20;
    for(let i=0;i<=length;i++){
      const u=i/length,sag=sin(PI*u);
      for(let j=0;j<4;j++){
        const fraction=[0,.083,.917,1][j];
        wrap.lerpVectors(a[0],a[1],fraction);
        drop.lerpVectors(b[1],b[0],fraction);
        wrap.lerp(drop,u);
        wrap.y-=sag*(slack+.041*sin(7*PI*u+6*m.age+j*.41));
        attr.setXYZ(4*i+j,wrap.x,wrap.y,wrap.z)
      }
    }
    attr.needsUpdate=true;
    for(const [i,v] of [[0,a[0]],[3,a[1]],[4*length,b[1]],[4*length+3,b[0]]]){
      w.maxGap=max(w.maxGap,wrap.fromBufferAttribute(attr,i).distanceTo(v))
    }
    tip.fromBufferAttribute(attr,41)
  }
  function bundle(kind,e,other,p,id){
    const [a,b]=e.home;
    const actors=other?[e,other]:[e];
    // Only one of these figures holds the child's shoe. Other keepsakes
    // have their own mesh, recollection and words in the original journal.
    const detail=kind==='stare'&&id!==GardenSole.file.id?['go','kite','junk'][id%3]:kind;
    const root=carried(detail),q=GardenPlunder.create(kind);
    const w=work={kind,detail,e,actors,root,q,x:a,z:b,y:nav.floor(a,b),contacts:[],near:0,seen:false,
      maxGap:0,pending:false,posed:0,drop:0,reach:0};
    if(other){
      const [x,z]=other.home;
      w.reach=Math.hypot(x-a,z-b);
      w.x=(x+a)/2;w.z=(z+b)/2;w.y=nav.floor(w.x,w.z);
      e.caseDir=Math.atan2(x-a,z-b);
      other.caseDir=e.caseDir+PI;other.role='looting'
    }else{
      // Offer the player a three-quarter view of the load, leaving the
      // ordinary detection code in charge if the actor turns to look.
      e.caseDir=Math.atan2(p.x-a,p.z-b)+(e.idx%2?.84:-.91)
    }
    root.visible=false;
    w.jobs=actors.map((actor,i)=>handler(w,actor,i))
  }
  let band;
  function dress(body,wrist,progress){
    if(!band){
      band=new T.Mesh(bake((add,orb,rod,knot)=>{
        rod(0x9e8b6b,[0,0,-.044],[0,0,.048],.052,.051,16);
        for(const k of [-1,0,1]){
          const z=.031*k;
          rod(k===0?0xeee3c6:0xdacbb2,[0,0,z-.014],[0,0,z+.014],.055,.054,16)
        }
        orb(0xf9edc8,.019,-.035,.041,.026,.019,.02);
        knot(0xe9dbbd,[[.022,-.039,.043],[.016,-.084,.042],[.036,-.134,.031]],.011);
        knot(0xe9dbbd,[[.022,-.039,.043],[.059,-.081,.063],[.061,-.11,.059]],.008)
      }),shared)
    }
    if(body!==band.parent)body.add(band);
    band.visible=true;band.position.copy(wrist);band.scale.set(progress,progress,1.26);
    band.rotation.y=.49+.58*progress
  }
  // Keep the pose at the instant a guard lets go. Rebuild the same
  // fall on returning to a courtyard, without manufacturing a new guard.
  function dropLoad(w){
    const {root,e,kind,sheet}=w;
    if(w.roaming){
       const {position:p,quaternion:q,scale:s}=root;
       w.origin={id:sheet.id,kind,y:e.y,a:Math.atan2(Math.sin(e.dir),Math.cos(e.dir)),
          point:[p.x,p.y,p.z],scale:[s.x,s.y,s.z],turn:[q.x,q.y,q.z,q.w]};
       if(kind==='tug')w.origin.hem=Array.from(root.children[0].geometry.attributes.position.array)
    }
    return makeGardenFall(T,root,e,nav,w.streets,sheet)
  }
  function recover(task,pack,streets){
    const pose=task.stray;
    if(!pose)return false;
    const {id,kind}=pose;
    const shoe=kind==='stare'&&id===GardenSole.file.id;
    const sheet=shoe?GardenSole.file:GardenAlbum.sheet(id,kind);
    if(!sheet||(shoe?pack.shoe?.where:GardenAlbum.owned(pack,sheet)))return true;
    const root=carried(kind);
    root.position.set(...pose.point);root.scale.set(...pose.scale);
    root.quaternion.set(...pose.turn);
    if(kind==='tug'){
       const data=root.children[0].geometry.attributes.position;
       data.array.set(pose.hem);data.needsUpdate=true
    }
    const fall=makeGardenFall(T,root,{y:pose.y,dir:pose.a},nav,streets,sheet);
    fall.step(30);root.visible=true;
    found={origin:pose,sheet,root,fall,x:fall.x,y:fall.y,z:fall.z};
    return true
  }
  let found=null;
  function left(){
    const item=found||work;
    return item?.taken?null:item?.origin
  }
  function begin(dt,clock){
    if(band)band.visible=false;
    const w=work;
    if(!w?.jobs)return;
    w.posed=0;
    const acting=!w.fall&&w.jobs.every(at=>at.actor.keepWorking||GardenPlunder.allowed(at.actor,clock,at));
    w.pending=w.q.advance(GardenPlunder.lookout(w,dt,acting),acting);
    if(!acting&&w.sheet&&!w.fall&&!w.root.visible&&dt>0&&
       w.actors.some(a=>a.street||!a.hp||a.alarm||a.stun||a.searchTime>clock||a.alertUntil>clock)){
       // He may be guarding a barricade or already engaged when the
       // courtyard opens. The parcel then starts where he left it. It
       // cannot require a hand pose the player may never see.
       if(w.kind==='tug'){
         for(const [i,a] of w.actors.entries()){
           const [x,z]=a.home;
           for(const [j,s] of [-.19,.19].entries()){
             w.contacts[i][j].set(x+s*cos(a.caseDir),nav.floor(x,z)+.16,z-s*sin(a.caseDir))
           }
         }
         silk(w)
       }else{
         const [x,z]=w.e.home;
         w.root.scale.setScalar(1);w.root.position.set(x,nav.floor(x,z)+.51,z);
         w.root.rotation.set(0,w.e.caseDir,0)
       }
       w.root.visible=true;
       w.fall=dropLoad(w);
       w.fall.step(3);w.x=w.fall.x;w.y=w.fall.y;w.z=w.fall.z
    }
    if(!acting&&w.sheet&&w.root.visible){
      if(!dt)return;
      if(!w.fall){
        // A hidden actor crossing the visibility cut-off has not been
        // disturbed. Never put that actor's load on the ground from afar.
        if(w.actors.every(a=>a.hp>0&&a.dist>145))return;
        w.fall=dropLoad(w);
        w.x=w.fall.x;w.y=w.fall.y;w.z=w.fall.z
      }
      if(w.fall.step(dt))return w.fall;
      return
    }
    if(w.fall)return;
    if(!acting){
      if(w.root.visible&&w.drop<1){
        const f=w.drop=min(1,w.drop+dt*2.48);
        if(w.kind==='tug'){
          const attr=w.root.children[0].geometry.attributes.position;
          for(let i=0;i<attr.count;i++){
            const y=attr.getY(i);
            attr.setY(i,y+(w.y+.038-y)*f*f)
          }
          attr.needsUpdate=true
        }else{
          const y=w.y+(w.kind==='scroll'?.142:.031);
          w.root.position.y+=f*f*(y-w.root.position.y);
          w.root.quaternion.slerp(rot.identity(),f*f)
        }
      }
      return
    }
    w.drop=0;
    for(const [i,actor] of w.actors.entries()){
      actor.cover=w.kind==='tug'?.24+.19*w.q.state.angle*(i?-1:1):.55*w.q.state.bend
    }
  }
  function install(task,foes,path,streets,p,pack){
    if(task.roam&&recover(task,pack,streets)){
       for(const e of foes)e.role='patrol';
       return
    }
    if(task.obj==='royal'||!Number.isFinite(task.approach))return;
    const e=foes.find(e=>e.role==='looting'&&!e.street&&!e.forward&&e.unit?.root)||
      foes.find(e=>e.role==='looting'&&!e.forward&&e.unit?.root);
    if(!e)return;
    const [a,b]=e.home,h=nav.floor(a,b);
    const other=foes.find(o=>{
      if(o===e||o.forward||o.street||o.reserveMan||!o.unit?.root)return false;
      const [x,z]=o.home,d=Math.hypot(x-a,z-b);
      return d>2.2&&d<8.5&&Math.abs(nav.floor(x,z,h)-h)<.28&&nav.line(a,b,x,z,.14,h)
    });
    const kind=GardenPlunder.job(task.id,task.roam&&task.id===244?null:other),ring=kind==='bell';
    const shoe=kind==='stare'&&task.id===GardenSole.file.id;
    const sheet=shoe?GardenSole.file:GardenAlbum.sheet(task.id,kind);
    if(sheet){
      // Retrying the checkpoint keeps the recovered picture. This
      // group can still patrol, but nobody clutches an empty space.
      if(shoe?pack.shoe?.where:GardenAlbum.owned(pack,sheet)){
        e.role='patrol';if(kind==='tug')other.role='patrol';
        if(task.id===31&&task.watch)task.watch.unrolled=true;
        return
      }
      bundle(kind,e,kind==='tug'?other:null,p,task.id);
      work.sheet=sheet;work.streets=streets;work.roaming=task.roam;
      return
    }
    if(kind==='tug')return bundle(kind,e,other,p,task.id);
    if(kind==='scroll'||kind==='stare')return bundle(kind,e,null,p,task.id);
    if(e.street)return bundle('stare',e,null,p,task.id);
    const reach=ring?1.30:1.563;
    for(const bias of [0,.31,-.31,.62,-.63,1.07,-.93]){
      const dir=e.watch+1.88+bias,s=sin(dir),c=cos(dir);
      const x=a+s*reach-c*.096,z=b+c*reach+s*.096,y=nav.floor(x,z,h);
      if(!Number.isFinite(y)||Math.abs(y-h)>.096||Math.hypot(p.x-x,p.z-z)<2.8||
         !GardenPlunder.lane(path,task,x,z)||!nav.line(a,b,x,z,.22,h)||
         !nav.clear(x,z,h,.62)||!streets.free(x,z,.7)||
         foes.some(o=>o!==e&&Math.hypot(o.home[0]-x,o.home[1]-z)<1.56))continue;
      const model=stand(kind),{root,lid}=model;
      root.visible=true;root.position.set(x,y,z);root.rotation.y=dir;lid.rotation.x=0;
      streets.place({x,z,s,c,w:ring?.393:.485,d:.306,y:y+.31,h:.31});
      const q=GardenPlunder.create(kind);
      work={kind,home:e.home,e,dir,x,z,y,root,lid,q,ring,near:0,seen:false,maxGap:0,pending:false};
      e.caseDir=dir;return
    }
    // A shoulder load needs no stand or space in the firing lane.
    bundle(task.id%2?'scroll':'stare',e,null,p,task.id)
  }
  // Resolve the actual end of the prop before either of the two arm solvers.
  // Both uniforms use the same 1.366 m mesh. Rotate and slide it as a rigid
  // object so its contact follows the opening lid rather than cutting through.
  function grip(barrel){
    const weight=work.q.state.swing;
    localTip.copy(tip);barrel.parent.worldToLocal(localTip);
    direction.subVectors(localTip,barrel.position);
    const x=Math.atan2(-direction.y,Math.hypot(direction.x,direction.z)),y=Math.atan2(direction.x,direction.z);
    aim.setFromEuler(angle.set(x,y,-.14,'YXZ'));
    direction.set(0,0,-1.366).applyQuaternion(aim).add(localTip);
    barrel.position.lerp(direction,weight);barrel.quaternion.slerp(aim,weight)
  }
  function compose(e,dt,clock){
    if(work?.jobs)return work.q.state.working?work.jobs.find(a=>a.actor===e)?.job:undefined;
    if(!work||e!==work.e)return;
    const {q,lid,ring}=work,m=q.state;
    const acting=GardenPlunder.allowed(e,clock,work);
    work.pending=q.advance(GardenPlunder.lookout(work,dt,acting),acting);
    lid.rotation.x=m.angle;
    if(acting)e.cover=.32+.53*m.bend;
    if(!acting||!m.swing)return;
    tip.set(0,ring?.653:-.018,ring?0:-.664);
    lid.localToWorld(tip);
    return grip
  }
  function check(cam){
    if(!work)return;
    const {q,e}=work,m=q.state;
    if(!m.working||!e.hp||!e.unit.root.visible)return;
    if(work.jobs){
      if(work.posed!==work.actors.length)return;
      work.root.visible=true;
      if(work.kind==='tug')silk(work);
      else work.root.getWorldPosition(tip);
      work.x=tip.x;work.z=tip.z
    }
    if(!m.touch)return;
    const gap=work.jobs?work.maxGap:e.unit.muzzle().distanceTo(tip);
    work.maxGap=max(work.maxGap,gap);
    const frame=localTip.copy(tip).project(cam);
    if(e.clear&&e.dist<21&&Math.abs(frame.x)<1&&Math.abs(frame.y)<1&&Math.abs(frame.z)<1&&
       nav.cameraReach(cam.position,tip)+.085>=cam.position.distanceTo(tip)){
      work.seen=true;
      e.remembered=work.detail||work.kind;
      const other=work.actors?.[1];
      if(other?.clear&&other.unit.root.visible){
        frame.set(other.x,other.y+1.17,other.z).project(cam);
        if(Math.abs(frame.x)<1&&Math.abs(frame.y)<1&&Math.abs(frame.z)<1)other.remembered='other'
      }
    }
    if(work.pending&&e.dist<18&&gap<.026){
      work.near++;return work.kind
    }
  }
  function speak(cam,id){
    const w=work;
    if(w?.missing&&!w.regret&&w.e.hp&&w.e.clear&&w.e.dist<15&&w.e.unit.root.visible&&w.e.role==='looting'){
      w.regret=true;return {actor:w.e,line:w.kind==='stare'?'联军士兵|那只鞋……刚才还响了一声。':w.kind==='tug'?'联军士兵|刚才那匹绸子呢？':'联军士兵|画呢？明明放在这里的。'}
    }
    if(!w||!w.q.state.working||!w.q.state.touch||w.e.dist>17.5||!w.e.clear||!w.e.unit.root.visible||
       w.jobs&&w.posed!==w.jobs.length||w.told&&(w.kind!=='tug'||w.reply))return;
    if(nav.cameraReach(cam.position,tip)+.2<cam.position.distanceTo(tip))return;
    const detail=w.detail||w.kind,lines=GardenPlunder.words[detail];
    const reply=w.told,n=reply?1:w.kind==='tug'?0:id%lines.length;
    if(reply)w.reply=true;else w.told=true;
    return {actor:reply?w.actors[1]:w.e,quote:[detail,n],line:(reply?'另一个兵|':'联军士兵|')+lines[n]}
  }
  function groundItem(code){
    const w=found||work;
    return w?.sheet?.code===code&&!w.taken?w.fall:null
  }
  function retrieve(p,radius){
    const w=found||work;
    return !w?.taken&&w?.fall?.near(p,radius)?w.sheet:null
  }
  function releaseTo(p,radius){
    const item=retrieve(p,radius);
    if(!item)return;
    const w=found||work;w.taken=true;w.root.visible=false;
    return item
  }
  function site(){
    const w=found||work;
    if(!w?.sheet||w.taken)return [];
    const {title,kind,code}=w.sheet,silk=kind==='tug';
    if(kind==='stare'){
      const [px,py]=w.fall?[w.x,w.z]:w.e.home;
      return [{...GardenSole.basket,px,py,kind:w.fall?'落在地上':'有人拿着'}]
    }
    const name=(silk?'红绸':'画卷 · '+title);
    const [px,py]=w.fall?[w.x,w.z]:silk?[w.x,w.z]:w.e.home;
    return [{px,py,name,art:code,garden:'近旁',kind:w.fall?'落在地上':'有人拿着',
      aliases:silk?['红绸','绸缎','包扎','拾绸']:['画轴','画卷','院画','收画',title]}]
  }
  // An interrupted looter follows the existing search while it lasts.
  // Once it's quiet he checks his post, looking down before looking
  // around. His partner covers the way back. Neither knows who took it.
  function checkPost(e,dt,clock,step){
    const w=work;
    if(!w?.fall||!w.actors.includes(e))return false;
    if(e.alarm||e.alertUntil>clock||e.warning||e.reload||e.stun||e.signal)return false;
    e.checkedForLoad=(e.checkedForLoad||0)+dt;
    const distance=Math.hypot(e.x-e.home[0],e.z-e.home[1]);
    if(distance>.32&&e.checkedForLoad<8&&e.blocked<.9){
      step(e,...e.home,1.85,dt);return true
    }
    const partner=e!==w.e;
    const phase=e.lookedForLoad=(e.lookedForLoad||0)+dt;
    if(phase>(partner?1.82:3.68)){
      e.role='patrol';e.scan=clock+.88;e.direction=0;e.atLoot=false;
      e.bendForLoad=0;return false
    }
    GardenPatrol.stop(e);
    const at=atanLoad(e,w),turn=partner?e.watch+.52*sin(phase*2):
       phase<1.6?at:at+1.25*sin((phase-1.6)*3.15);
    GardenPatrol.face(e,turn,dt,3.55);
    const bend=partner?0:smooth(phase/.65)*(1-smooth((phase-1.15)/.76));
    e.cover=.17+.63*bend;
    e.bendForLoad=bend;
    if(!partner&&phase>1.06&&w.taken&&!w.missing&&distance<1.4)w.missing=true;
    return true
  }
  const atanLoad=(e,w)=>Math.atan2(w.x-e.x,w.z-e.z);
  function workState(){
    if(!work)return null;
    const {kind,x,z,e,seen,near,maxGap,q}=work,{hits,breaks,working,touch,angle,swing}=q.state;
    const sheet=work.sheet&&{code:work.sheet.code,y:work.y,claimed:!!work.taken,landed:!!work.fall?.settled,
      falling:!!work.fall&&!work.fall.settled,checking:e.bendForLoad||0,missing:!!work.missing};
    return {kind,x,z,sheet,looking:e.lookBack?.yaw||0,detail:work.detail,idx:e.idx,partner:work.actors?.[1]?.idx,told:!!work.told,reply:!!work.reply,seen,near,hits,breaks,working,touch,angle,swing,maxGap}
  }
  const pool=[],keep=new T.Matrix4(),head=V(),aim=new T.Quaternion();
  let used=0;
  function reset(){
    band?.removeFromParent();
    if(found){found.root.visible=false;found=null}
    if(work){work.root.visible=false;work.e.lookBack=null;work=null}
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
    else if(obj==='loot'||kind==='loot'||task.role==='looting')type='loot';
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
      foe.looting=type==='loot';a.type=type;a.foe=foe;a.bone=bone;a.imported=!!shoulder;a.fall=-1;a.swing=1;
      a.seed=(id*.679+wave*1.953+i*2.125)%tau;
      a.mesh.scale.set(s,1,1);
      const fire=type==='fire';
      a.offset.set(s*(fire?.272:.247),(fire?1.409:1.257)-(shoulder?1.395:0),
        shoulder?(fire?-.297:-.337):(fire?-.263:-.329));
    }
  }
  // Keep props in their own layer. No additions to the rig or combat state.
  function follow(a,time,dt){
    const {foe:e,mesh:m,bone}=a,phase=(e.idx||0)*3.76+time*9.15,run=e.move||0;
    bone.updateWorldMatrix(true,false);
    keep.multiplyMatrices(inverse,bone.matrixWorld);
    keep.decompose(m.position,m.quaternion,m.scale);
    const s=a.side;
    m.position.copy(a.offset).applyMatrix4(keep);m.scale.x*=s;
    // A pack needs more room than the soldier's feet. Keep the load
    // on his shoulder, against the near face of a wall. Let it swing
    // back out after he turns away. Do not shift his gun or sight line.
    const radius=a.type==='fire'?.26:.284;
    const {x,z}=m.position;
    let fit=1;
    while(fit>0&&!nav.clear(e.x+(x-e.x)*fit,e.z+(z-e.z)*fit,e.y,radius))fit-=.25;
    a.swing=min(fit,a.swing+dt*3);
    m.position.x=e.x+(x-e.x)*a.swing;
    m.position.z=e.z+(z-e.z)*a.swing;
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
  function tick(dt,time,foes,cam){
    if(!used)return;
    stage.updateWorldMatrix(true,false);inverse.copy(stage.matrixWorld).invert();
    for(let i=0;i<used;i++){
      const a=pool[i],e=a.foe,m=a.mesh;
      if(foes&&!foes.includes(e)){reset();return}
      if(a.fall<0){
        if(e.hp>0||e.departure!=null||!m.visible){
          m.visible=e.unit.root.visible&&!e.phase;
          if(!m.visible){if(a.fx)a.fx.g.visible=false;continue}
          follow(a,time,dt);
          if(!e.visibleLoad&&e.hp&&e.clear&&e.dist<24&&cam){
            m.getWorldPosition(head).project(cam);
            if(Math.abs(head.x)<1&&Math.abs(head.y)<1&&Math.abs(head.z)<1)
              e.visibleLoad=a.type==='fire'?'flame':'bundle'
          }
        }
        if(e.hp<=0&&e.departure==null)release(a);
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
  function shoeCopy(){
    // Reuse the embroidery geometry, never the looter's transform.
    const model=carried('stare').clone();
    model.position.setScalar(0);model.rotation.set(0,0,0);model.scale.setScalar(1);
    model.name='虎头鞋 · 白线缝的五';model.visible=true;
    return model
  }
  return {spawn,tick,reset,install,begin,left,compose,check,speak,workState,dress,site,groundItem,retrieve,releaseTo,checkPost,shoeCopy,
    get hasShoe(){const w=found||work;return w?.sheet?.kind==='stare'&&!w.taken}};
}
