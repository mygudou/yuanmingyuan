// 福海到行殿。每件事只活在当前这条路上，绕行、错过或不接手都不锁住主线。
// 位置由存档路段的折线测算；道具避开路中、路障、水下和陡坡，不给引路增加碰撞。
function makePalaceSeek({T,props,nav,streets,sound}){
  const {sin,cos,abs,PI,hypot,atan2,min,max,exp}=Math;
  const V=(...v)=>new T.Vector3(...v),clamp=(a,l,h)=>min(h,max(l,a));
  const red=0xb02e1f,ebony=0x42291e,wood=0x82441f,bronze=0xa2622b,gold=0xe8af4d,blue=0x24477b,white=0xfff4da;
  const stage=new T.Group();stage.name='福海寻驾';props.add(stage);
  const sub=(g,x=0,y=0,z=0)=>{
    const o=new T.Group();o.position.set(x,y,z);g.add(o);return o
  };
  function mesh(g,geo,mat,x,y,z){
    const m=new T.Mesh(geo,mat);g.add(m);m.position.set(x,y,z);return m
  }
  // Combine static fittings. Only the parts that move need separate draw calls.
  function assemble(g,fn){
    const pos=[],norm=[],rgb=[];
    function piece(geo,c,x,y,z,rx=0,rz=0,ry=0){
      geo.rotateX(rx);geo.rotateZ(rz);geo.rotateY(ry);geo.translate(x,y,z);
      const p=geo.attributes.position,n=geo.attributes.normal,col=new T.Color(c);
      for(let i=0;i<(geo.index?.count??p.count);i++){
        const j=geo.index?geo.index.getX(i):i;
        pos.push(p.getX(j),p.getY(j),p.getZ(j));norm.push(n.getX(j),n.getY(j),n.getZ(j));rgb.push(col.r,col.g,col.b)
      }
      geo.dispose()
    }
    fn((c,x,y,z,w,h,d,...r)=>piece(new T.BoxGeometry(w,h,d),c,x,y,z,...r),
       (c,x,y,z,r,h,rx=0,rz=0,b=r)=>piece(new T.CylinderGeometry(r,b,h,16),c,x,y,z,rx,rz),
       (c,x,y,z,r,t)=>piece(new T.TorusGeometry(r,t,6,28),c,x,y,z));
    const geo=new T.BufferGeometry();
    for(const [k,a] of [['position',pos],['normal',norm],['color',rgb]])geo.setAttribute(k,new T.Float32BufferAttribute(a,3));
    const m=mesh(g,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.19}),0,0,0);
    m.receiveShadow=true;return m
  }
  function light(g,x,y,z,c,w,h=w,d=w){
    const m=mesh(g,new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:c}),x,y,z);
    m.scale.set(w,h,d);return m
  }
  let run=null,horse=null,total=0,spans=[];
  function reset(task,route){
    run=null;
    if(horse)horse.g.removeFromParent();
    stage.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
    stage.clear();spans=[];total=0;
    const build=task&&({107:bank,130:medicine,142:mount,154:cart,167:pipe,179:tea})[task.id];
    if(!build||!route?.length)return;
    for(let i=1;i<route.length;i++){
      const {x,z}=route[i-1],u=route[i].x-x,v=route[i].z-z,l=hypot(u,v);
      if(l<.001)continue;
      spans.push({x,z,d:total,l,dx:u/l,dz:v/l});total+=l
    }
    if(total>32)run=build()
  }
  function at(d){
    const a=spans.find(s=>d<=s.d+s.l)||spans[spans.length-1],u=clamp(d-a.d,0,a.l);
    const x=a.x+u*a.dx,z=a.z+u*a.dz;
    return {x,z,y:nav.floor(x,z),dx:a.dx,dz:a.dz}
  }
  function site(t,side,width=2,pad=.5,strict=false){
    for(const offset of [0,-2,2,-4,4,-7,7,-10,10]){
      const d=t+offset,b=at(d);
      if(d<7||d>total-7)continue;
      for(const hand of strict?[side]:[side,-side])for(const r of [width,width+.5,width-.4,width+.95]){
        const x=b.x-hand*b.dz*r,z=b.z+hand*b.dx*r,y=nav.floor(x,z,b.y);
        if(!Number.isFinite(y)||abs(y-b.y)>.35||y<-.1||!nav.clear(x,z,y,pad)||
           !streets.free(x,z,pad)||!nav.line(b.x,b.z,x,z,.31,b.y))continue;
        let flat=true;
        for(const [i,j] of [[1,0],[0,1],[-1,0],[0,-1]]){
          if(abs(nav.floor(x+i*pad,z+j*pad,y)-y)>.16)flat=false
        }
        if(!flat)continue;
        const g=sub(stage,x,y,z);g.rotation.y=atan2(b.x-x,b.z-z);
        return {x,y,z,d,b,g,hand,r}
      }
    }
  }
  const distance=(p,q)=>hypot(q.x-p.x,q.z-p.z);
  function visible(p,q,h){
    const a=V(p.x,p.y+1.45,p.z),b=V(q.x,q.y+h,q.z),d=a.distanceTo(b);
    return nav.cameraReach(a,b)>=d-.21&&streets.reach(a,b,d)>=d-.12
  }

  // Real shot segment, truncated at the first surface by the main weapon code.
  function struck(bullet,center,r){
    if(!bullet)return false;
    const {from,to}=bullet,ab=V().subVectors(to,from),v=V().subVectors(center,from);
    const u=clamp(v.dot(ab)/(ab.lengthSq()||1),0,1);
    return v.addScaledVector(ab,-u).length()<r
  }
  function spot(g,x,y,z){
    return V(x,y,z).applyAxisAngle(V(0,1,0),g.rotation.y).add(g.position)
  }

  // 湖墙有两盏摆灯。光斑和判定同相，错过空当仍可蹲下、放烟或从暗处绕行。
  function bank(){
    const posts=[];
    for(const [i,t] of [.255,.68].entries()){
      const q=site(total*t,i?-1:1,2.7);
      if(!q)continue;
      const arm=sub(q.g,0,2.37,0);
      assemble(q.g,(box,rod)=>{
        box(ebony,0,1.22,0,.125,2.44,.125);
        for(const y of [.18,.39,2.27,2.48])box(bronze,0,y,0,.16,.1,.16);
        rod(wood,0,.11,0,.165,.22,0,0,.29)
      });
      assemble(arm,(box,rod)=>{
        box(wood,0,0,.28,.08,.10,.85);
        for(const y of [-.13,-.59])rod(ebony,0,y,.58,.23,.087);
        for(const x of [-.15,.15])box(gold,x,-.36,.71,.023,.46,.023);
        box(bronze,0,-.36,.42,.38,.46,.13)
      });
      light(arm,0,-.36,.58,0xffca62,.174,.26,.17);
      const nd=q.r-.58;
      const beam=mesh(arm,new T.CylinderGeometry(.17,1.64,hypot(1.98,nd),24,1,true),
        new T.MeshBasicMaterial({transparent:true,color:0xffc676,opacity:.119,depthWrite:false}),0,-1.35,.58+nd*.5);
      beam.rotation.x=-atan2(nd,1.98);
      const pool=light(arm,0,-2.32,q.r,0xffab44,1.91,.097,2.27);
      pool.material.transparent=true;pool.material.opacity=.50;pool.material.depthWrite=false;
      q.arm=arm;q.pool=pool;q.index=i;posts.push(q)
    }
    if(!posts.length)return;
    let passed=0,seen=false;
    return (dt,s)=>{
      const out={};
      for(const q of posts){
        const a=1.14*sin(s.clock*1.54+q.index*2.84),{arm,pool}=q;
        arm.rotation.y=a;
        const x=q.x+q.r*sin(q.g.rotation.y+a),z=q.z+q.r*cos(q.g.rotation.y+a);
        const ground=nav.floor(x,z,q.y);
        pool.visible=abs(ground-q.y)<.38;
        pool.position.y=ground+.022-q.y-2.37;
        if(q.done)continue;
        const u=(s.p.x-q.b.x)*q.b.dx+(s.p.z-q.b.z)*q.b.dz;
        if(abs(s.progress-q.d)<16&&u<3){
          const open=abs(a)>.71;
          out.slow=true;out.hint=open?'灯已转开 · 过堤':s.ride?'巡灯扫堤 · 伏低或等灯转开':'巡灯扫堤 · 蹲下或等灯转开';
          if(!seen&&distance(s.p,{x,z})<1.90&&pool.visible&&!s.crouch&&!s.duck&&!s.smoke&&visible(s.p,q,1.9)){
            seen=true;out.toast='灯光扫到了衣角 · 哨兵有了防备';sound.play('bell',q.hand*.6)
          }
        }
        if((u>=3&&abs(s.progress-q.d)<15)||s.progress>q.d+12){
          q.done=true;passed++;
          if(passed===posts.length&&!seen&&distance(s.p,q)<12){
            Object.assign(out,{toast:'巡灯没照见人 · 堤路畅通',reward:true,line:'顺子|好，岸上还当我在西湾。'})
          }
        }
      }
      return out
    }
  }
  function bowl(g,x,y,z){
    const o=sub(g,x,y,z);
    assemble(o,(box,rod)=>{
      rod(white,0,.069,0,.124,.099,0,0,.058);rod(white,0,.013,0,.056,.027);
      rod(blue,0,.113,0,.125,.011);rod(blue,0,.046,0,.083,.01);
      rod(0x79a3a8,0,.12,0,.107,.003)
    });
    return o
  }
  // 过急弯时贴鞍护药。伏低或徒步减速，都能留住药。
  function medicine(){
    const turns=[];
    for(const [t,h] of [[.266,1],[.729,-1]]){
      const q=site(total*t,h,1.77);if(!q)continue;
      assemble(q.g,(box,rod)=>{
        rod(wood,0,.84,0,.045,1.68);rod(bronze,0,1.65,0,.073,.11);
        box(blue,0,1.26,0,.45,.6,.067);
        for(const x of [-.21,.21])box(gold,x,1.26,0,.022,.6,.071);
        box(ebony,0,.8,0,.62,.094,.45);
        for(const x of [-.22,.22])box(wood,x,.39,0,.072,.79,.088)
      });
      const cup=bowl(q.g,0,.85,.08);
      const flag=light(q.g,0,1.74,0,0xeec163,.052,.23,.052);
      turns.push({...q,cup,flag})
    }
    if(!turns.length)return;
    let water=100;
    return (dt,s)=>{
      const q=turns.find(x=>!x.done);if(!q)return;
      const rest=q.d-s.progress;
      if(rest>22)return;
      const d=distance(s.p,q);
      if(rest< -7){q.done=true;water-=50;return}
      const fast=s.ride&&s.speed>3.74&&!s.duck;
      q.flag.material.color.set(fast?0xff7337:0xa9ffe0);
      const out={slow:true,hint:!fast?'药碗稳住了 · 水余 '+water+'%':rest<9?'伏低护碗！':'蓝旗处伏低护碗 · '+Math.ceil(max(0,rest))+' 米'};
      if(!q.call&&q===turns[0]){
        q.call=true;out.line='顺子|药碗搁鞍前头了，过弯可得护着。'
      }
      if(rest<=0&&d<6){
        q.done=true;
        if(fast){water-=50;q.cup.rotation.z=1.12;sound.play('oar');out.toast='药汁洒了 · 还剩 '+water+'%'}
        if(q===turns.at(-1)&&water>0){
          Object.assign(out,{toast:water===100?'药汁一滴没洒 · 预备救急':'护住半碗药',reward:water===100,hp:water*.24,cover:water*.065});
          out.line='顺子|上回就洒了两滴，让我跪了一宿。'
        }
      }
      return out
    }
  }
  // 遇到生人就跑。过快靠近会惊动白马，再给一次沿路追上的机会。
  // 沿主路跑动时用实地高度算四蹄落点，不用移动一尊静态马像。
  function mount(){
    if(typeof X8A!=='function')return;
    const start=site(total*.194,1,1.85,.83);if(!start)return;
    if(!horse){
      horse=X8A(3);horse.g.name='空鞍 · 失散的白马';
      // This is an independent instance. The player horse shares its textures,
      // so adjust the coat only on this instance's Tripo material.
      if(horse.tripo?.mesh){
        const m=horse.tripo.mesh.material;
        const base=m.onBeforeCompile;
        m.customProgramCacheKey=()=>'whiteCourser1860';
        m.onBeforeCompile=function(shader,...args){
          base.call(this,shader,...args);
          shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
            float pale = smoothstep(.09,.74,hair154);
            float value = dot(diffuseColor.rgb,vec3(.45,.43,.12));
            diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.98,.96,.91)*clamp(.17+value*6.25,.18,.97),pale);
            #include <roughnessmap_fragment>`)
        }
      }
    }
    const g=horse.g;stage.add(g);g.visible=true;
    let m=start.d,phase='wait',tries=0,calm=0,target=start.d,turned=start.g.rotation.y;
    const {x,z,y}=start;
    g.position.set(x,y,z);g.rotation.y=turned;
    let oldShot;
    return (dt,s)=>{
      const out={},d=distance(s.p,g.position);
      if(phase==='wait'&&d<26&&!s.combat&&visible(s.p,g.position,1.3)){
        out.slow=true;
        out.hint=s.ride?'白马认生 · 下马蹲行接近':d<6&&s.crouch?'别惊动它 · '+Math.ceil(100*calm/.84)+'%':'白马认生 · 蹲下慢慢靠近';
        if(d<6.2&&s.crouch&&!s.air&&s.speed<2){
          calm+=dt;
          if(calm>=.84){
            phase='lead';out.reward=true;out.cover=8;
            out.line='顺子|傻东西，还认得我？带我去找他。';out.toast='白马认出了你 · 跟上它';
            sound.hoof(.73)
          }
        }else calm=0;
        if(phase==='wait'&&((d<6.2&&s.speed>2.1)||(oldShot!=null&&s.shot>oldShot))){
          phase=++tries===1?'bolt':'gone';target=min(total-16,m+min(46,total*.22));
          out.toast=tries===1?'白马受惊 · 追上去，蹲下接近':'白马惊走了 · 往北坡查蹄印';
          sound.hoof(1)
        }
      }else calm=0;
      oldShot=s.shot;
      if(phase==='wait'&&s.progress>m+6)phase='gone';
      const pace=phase==='wait'||phase==='rest'?0:phase==='lead'?clamp((s.progress+10-m)*1.6,1.7,8.7):7.9;
      if(pace){
        m=min(total-2,m+pace*dt);
        const b=at(m),b2=at(m+2);
        const dx=b2.x-g.position.x,dz=b2.z-g.position.z,l=hypot(dx,dz)||1;
        const a=atan2(dx,dz);
        turned+=atan2(sin(a-turned),cos(a-turned))*(1-exp(-dt*6));
        const str=min(1,dt*pace/l),X=g.position.x+dx*str,Z=g.position.z+dz*str;
        const Y=nav.floor(X,Z,g.position.y);
        if(!nav.clear(X,Z,Y,.36)||!streets.free(X,Z,.33)||abs(Y-g.position.y)>.65){
          // A barricade may occupy the exit from the shoulder. Stay this side.
          if(phase==='gone'||phase==='lead')phase='rest';else phase='wait';
          m=max(start.d,m-pace*dt)
        }else g.position.set(X,Y,Z);
        if(phase==='bolt'&&m>=target)phase='wait';
        if(m>=total-2)phase='rest'
      }
      const a=turned,ground=g.position;
      g.rotation.set(0,a,0,'YXZ');
      if(d<74)horse.pose(dt,phase==='rest'?0:pace,s.clock,{
        ride:false,rest:!pace||phase==='rest',
        floor:(u,v)=>clamp(nav.floor(ground.x+cos(a)*u+sin(a)*v,ground.z-sin(a)*u+cos(a)*v,ground.y)-ground.y,-.19,.19),
        onStep:k=>{if(!k&&d<21&&pace>2)sound.hoof(.39)}
      });
      return out
    }
  }

  // 掠走铜器的木车。轮轴上的红销可以用枪托砸断，铜货翻下会引开追兵。
  function cart(){
    const carts=[];
    for(const [i,t] of [.19,.716].entries()){
      const q=site(total*t,i?-1:1,2.05,.99);if(!q)continue;
      q.g.rotation.y+=q.hand*.40;
      const axle=spot(q.g,0,.505,.85);
      const body=sub(q.g,0,.505,0);
      assemble(body,(box,rod,ring)=>{
        for(const x of [-.65,.65])box(wood,x,.066,.09,.092,.13,1.03);
        for(const z of [-.4,.4])box(ebony,.82,.068,z,3.69,.092,.074);
        for(let k=0;k<9;k++)box(k%2?wood:0x8c5430,(k-4)*.196,.146,0,.183,.094,1.1);
        for(const x of [-.75,.75])for(const z of [-.43,.43])box(wood,x,.32,z,.074,.49,.085);
        for(const z of [-.46,.46])box(ebony,0,.49,z,1.61,.1,.077);
        for(const x of [-.59,-.38,-.17,.04,.25]){
          rod(bronze,x,.5,0,.097,.58,PI/2);
          for(const z of [-.275,.275])ring(gold,x,.5,z,.101,.017)
        }
        for(const z of [-.18,.18])rod(gold,.566,.52,z,.141,.68,0,0,.087);
        for(const x of [-.39,.42]){
          box(0xc4a16e,x,.846,0,.045,.02,.79);
          for(const z of [-.392,.392])box(0xc4a16e,x,.55,z,.045,.62,.022)
        }
        for(const z of [-.615,.615]){
          ring(ebony,0,0,z,.464,.054);ring(bronze,0,0,z,.49,.019);rod(wood,0,0,z,.14,.21,PI/2);
          for(let i=0;i<7;i++)box(wood,0,0,z,.9,.04,.049,0,i*PI/7)
        }
      });
      const pin=sub(body,0,0,.745);
      assemble(pin,(box,rod,ring)=>{
        rod(red,0,0,0,.112,.18,PI/2);ring(gold,0,0,.09,.095,.019);
        box(red,0,-.18,.091,.068,.33,.031,0,.13);
        box(gold,0,-.32,.091,.064,.032,.032,0,.13)
      });
      light(pin,0,0,.105,0xff734a,.067,.067,.016);
      const fallen=sub(q.g,0,.76,0);
      assemble(fallen,(box,rod,ring)=>{
        rod(bronze,0,0,0,.124,.75,0,PI/2);
        for(const x of [-.276,.276])rod(gold,x,0,0,.137,.042,0,PI/2)
      });
      carts.push({...q,body,pin,axle,fallen,t:0})
    }
    if(!carts.length)return;
    let cuts=0;
    return (dt,s)=>{
      const out={};
      for(const q of carts){
        if(q.t){
          if(q.t>=1.1)continue;
          q.t+=dt;
          const k=min(1,q.t*1.83);
          q.pin.visible=false;
          q.body.rotation.x=.69*k+.16*sin(q.t*16)*exp(-q.t*3.1);
          q.body.position.y=.505-.18*k;
          q.fallen.position.set(.23*k,max(.125,.76+1.6*q.t-5*q.t*q.t)+max(0,.16*sin((q.t-.54)*13))*(q.t>.54),min(2.3,q.t*2.61));
          q.fallen.rotation.x=q.t*15;continue
        }
        const d=distance(s.p,q);
        if(d>21||!visible(s.p,q,.6))continue;
        const near=d<3&&nav.line(s.p.x,s.p.z,q.x,q.z,.26,s.p.y);
        if(s.progress<q.d+4||near){
          out.slow=true;out.hint=near?'砸断红销 · B 枪托或开枪':'掠铜车 · 射断红销或贴近用枪托'
        }
        if((near&&s.bash)||struck(s.bullet,q.axle,.345)){
          q.t=.001;cuts++;sound.play('impact',.42*q.hand);
          out.cover=7;out.toast='车轴断了 · 散落的铜管挡住来路';
          out.reward=cuts===carts.length;
          if(out.reward)out.line='顺子|急着搬哪？这车，今儿就留这儿。'
        }
      }
      return out
    }
  }

  // 停水后的余压。实际弹道须抵达漏水口，隔墙射击或瞄而不发均不触发。
  function pipe(){
    const q=site(total*.588,-1,2.76,.83);if(!q)return;
    const g=q.g;
    g.rotation.y+=q.hand*.91;
    assemble(g,(box,rod,ring)=>{
      for(const x of [-.67,.67]){
        rod(bronze,x,.721,0,.102,1.45);
        for(const y of [.22,.98,1.35])rod(gold,x,y,0,.148,.075);
        box(ebony,x,.1,0,.42,.2,.42)
      }
      rod(bronze,0,1.42,0,.161,1.78,0,PI/2);
      rod(bronze,0,1.42,.19,.237,.431,PI/2);
      ring(gold,0,1.42,.41,.265,.042);
      for(let a=0;a<6;a++)rod(gold,.26*cos(a*PI/3),1.42+.26*sin(a*PI/3),.447,.035,.074,PI/2);
      for(let i=0;i<7;i++)box(i%2?wood:ebony,(i-3)*.169,.134,.79,.16,.17,.57,.19*sin(i),.024)
    });
    const plug=light(g,0,1.42,.45,0xff5b2e,.211,.211,.067);
    const drops=[];
    for(let i=0;i<12;i++){
      const m=light(g,0,1.42,.49,0xb1e2fb,.032,.057,.027);
      drops.push(m)
    }
    // A single animated strip above the kindling. Heat collapses into white
    // vapour when the jet reaches the wood, then fades out in the draught.
    const uniforms={clock:{value:0},age:{value:0}};
    const flame=mesh(g,new T.PlaneGeometry(1.59,1.32),new T.ShaderMaterial({
      uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:`varying vec2 vUV;
        void main(){
          vUV=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 vUV;
        uniform float clock,age;
        void main(){
          float x=vUV.x-.5,h=vUV.y;
          float warp=sin(11.*h-7.*clock+3.*x)+.62*sin(19.*h-9.*clock+8.*x);
          x-=h*(.085*warp+.15*h);
          float n=.49+.21*sin(34.*x-4.*h+sin(clock*6.))+.11*cos(64.*x-12.*clock+warp)+.09*warp;
          float w=1.-smoothstep(.2,.43,abs(x));
          float plume=smoothstep(.13,.81,n*w-.04);
          float k=1.-smoothstep(0.,.19,h-.62*plume);
          float steam=smoothstep(.32,.98,age);
          float a=k*w*(1.-steam)+steam*.53*plume*(1.-smoothstep(.38,.98,h));
          vec3 c=mix(vec3(1.72,1.1,.26),vec3(1.3,.09,.01),smoothstep(.01,.45,h+.14*warp));
          gl_FragColor=vec4(mix(c,vec3(.84,.89,.95),steam),a*(1.-smoothstep(.95,2.31,age)));
          #include <colorspace_fragment>
        }`
    }),0,.86,.87);
    flame.material.forceSinglePass=true;
    const center=spot(g,0,1.42,.47);
    let t=0;
    return (dt,s)=>{
      const d=distance(s.p,q);
      if(d>44)return;
      const out={};
      if(t)t=min(5,t+dt);
      else if(d<32&&visible(s.p,q,1.42)){
        if(s.progress<q.d+4){out.hint='射破铜管红塞 · 放水压住火头';out.slow=d<18}
        if(struck(s.bullet,center,.38)){
          sound.play('block',q.hand*.38);sound.play('oar',q.hand*.38);
          t=.001;plug.visible=false;out.reward=true;out.toast='余水浇灭了火把 · 纵火队调头';
          out.line='顺子|还剩这一口水，够了。'
        }
      }
      for(const [i,m] of drops.entries()){
        const u=(i/drops.length+s.clock*(t?2.02:1.59))%1;
        m.visible=(t||i<4)&&t<4;
        m.scale.setScalar(t?.069:.025);m.scale.z*=t?1.97:.8;
        m.position.set((t?.54:.047)*sin(i*17)*u,1.42-u*u*1.26,.53+u*(t?.83:.19))
      }
      uniforms.clock.value=s.clock;uniforms.age.value=t;flame.visible=t<2.31;
      return out
    }
  }

  // 池边摔盏。声音左右分开；无声游玩可看托盘上的黄绦，靠近哪一侧由玩家选。
  function tea(){
    let left,right;
    for(const f of [.37,.25,.49,.58]){
      left=site(total*f,-1,3.54,.57,true);if(!left)continue;
      right=site(left.d,1,3.54,.57,true);
      if(right&&abs(left.d-right.d)<2)break;
      stage.remove(left.g);if(right)stage.remove(right.g);left=right=null
    }
    if(!left||!right)return;
    const plates=[left,right],real=cos(left.x*3.43+left.z)>0?right:left;
    for(const q of plates){
      assemble(q.g,(box,rod)=>{
        for(const x of [-.39,.39])for(const z of [-.208,.208])box(ebony,x,.422,z,.064,.844,.064);
        box(red,0,.822,0,1,.067,.581);
        for(const z of [-.265,.265])box(ebony,0,.86,z,.99,.043,.042);
        rod(white,-.246,.987,0,.092,.25,0,0,.117);
        rod(blue,-.246,1.128,0,.121,.031);
        rod(blue,-.246,1.179,0,.041,.072);
        const c=q===real?gold:blue;
        box(c,-.07,.883,0,.135,.022,.65);box(c,-.07,.63,.31,.134,.51,.013);
        for(let i=0;i<14;i++)box(c,-.131+.0094*i,.296,.31,.007,.16+.05*sin(i),.01)
      });
      q.cup=bowl(q.g,.227,.86,.135);
      q.silk=light(q.g,-.07,.689,.32,q===real?0xffd06a:0x4078a9,.026,.082,.018)
    }
    let time=-1,done=false;
    return (dt,s)=>{
      if(done||s.progress<left.d-22)return;
      const out={};
      if(time<0){
        time=0;sound.play('block',real.hand*.96);
        out.line='顺子|这动静……又把茶盏扫下来了。'
      }
      time+=dt;
      real.cup.position.z=.135+min(.55,time*1.03);
      real.cup.position.y=max(.036,.86-max(0,time-.2)**2*4.85);
      real.cup.rotation.x=min(1.6,time*3);
      if(time>=.62&&time-dt<.62)sound.play('stone',real.hand*.84);
      if(s.progress>real.d+6){done=true;return}
      out.hint='听碎瓷声 · 找到系黄绦的茶盘';out.slow=true;
      for(const q of plates){
        q.silk.scale.y=.12+.06*sin(s.clock*5.13);
        if(distance(s.p,q)<2.15&&nav.line(s.p.x,s.p.z,q.x,q.z,.28,s.p.y)){
          if(q===real){
            done=true;sound.play('ready');out.toast='黄绦沾着茶渍 · 行殿还在用茶';
            out.reward=true;out.cover=9;out.line='顺子|还有热气。走不远！'
          }else if(!q.checked){q.checked=true;out.toast='这只盏是凉的 · 去另一侧看看'}
          break
        }
      }
      return out
    }
  }
  return {reset,tick:(dt,s)=>run?.(dt,s)}
}
