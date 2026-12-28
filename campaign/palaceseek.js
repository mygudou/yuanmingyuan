// Follow consecutive bends of the path. The pony starts on the shoulder,
// so speed alone cannot tell how far it has travelled along the route.
// An invalid step leaves the old position and route distance untouched.
function gardenWhiteTrail(start,total,at,corners,canStep){
 const {sin,cos,atan2,hypot,min,max,sqrt,abs}=Math;
 const end=total-2;
 let m=start.d,heading=start.g.rotation.y,speed=0,waiting=false;
 function rest(){waiting=false;speed=0}
 function walk(dt,pos,s,lead,limit=end){
   const left=min(limit,end)-m,gap=m-s.progress;
   const d=hypot(pos.x-s.p.x,pos.z-s.p.z);
   if(left<=.025){rest();return 'end'}
   if(lead){
      if(!waiting&&(gap>=9.76||d>15||s.combat&&gap>4))waiting=true;
      if(waiting&&gap<5.15&&d<10&&!s.combat)waiting=false;
      if(waiting){speed=0;return 'wait'}
   }else waiting=false;
   const edge=min(limit,end,corners.find(n=>n>m+.024)??end);
   const aim=min(edge,m+2.6),to=at(aim);
   const dx=to.x-pos.x,dz=to.z-pos.z,distance=hypot(dx,dz);
   if(distance<.018){m=aim;speed=0;return 'corner'}
   const angle=atan2(dx,dz),r=angle-heading;
   const change=atan2(sin(r),cos(r)),rate=lead?2.32:3.48;
   const turn=min(abs(change),dt*rate);
   heading+=Math.sign(change)*turn;
   // Once under way the small corrections occur during the stride.
   // Charging for them twice made the horse slow down at high refresh rates.
   if(abs(change)>turn){speed=0;return 'turn'}
   const time=speed>0?dt:dt-turn/rate;
   if(time<.00001){speed=0;return 'turn'}
   const moving=lead?min(9.1,max(1.52,s.speed+1.45+(5-gap)*.49)):7.9;
   const stopping=lead?min(edge-m,10-gap):edge-m;
   const velocity=min(moving,speed+(lead?5.9:9.4)*time,sqrt(max(.09,11*stopping)));
   const step=min(distance,time*velocity);
   const u=step*dx/distance,v=step*dz/distance,x=pos.x+u,z=pos.z+v;
   const y=canStep(x,z,pos);
   if(!Number.isFinite(y)){speed=0;return 'blocked'}
   const along=at((m+aim)*.5);
   m=step>=distance?aim:min(aim,m+max(0,u*along.dx+v*along.dz));
   pos.set(x,y,z);
   speed=step/dt;
   return 'walk'
 }
 return {walk,rest,get distance(){return m},get heading(){return heading},
   get speed(){return speed},get waiting(){return waiting}}
}

// Shunzi can approach slowly on foot. From the saddle it is the bay's
// own call that the other horse knows. A shot takes priority over either.
function gardenWhiteMeeting(){
 let tries=0,previousShot,call=-Infinity,heard=-Infinity,way='',elapsed=0;
 return function meet(dt,s,d,seen,facing,waiting){
   const shot=previousShot!=null&&s.shot>previousShot;
   previousShot=s.shot;
   const voice=Number.isFinite(s.bayVoice)&&s.bayVoice!==heard&&
     s.bayVoice<=s.clock&&s.bayVoice>=s.clock-.27;
   if(Number.isFinite(s.bayVoice))heard=s.bayVoice;
   const result={};
   const quiet=seen&&waiting&&d<26&&!s.combat;
   // A full normal step is 2.93 (4.37 at a walk in the saddle).
   // The rider gets the same chance to slow down as the person on foot.
   const rushed=d<6.2&&Math.abs(s.speed)>(s.ride?4.68:3.21);
   const crowding=s.ride&&d<3.1&&Math.abs(s.speed)>2.1;
   if(seen&&waiting&&d<26&&(shot||!s.combat&&(rushed||crowding))){
      way='';elapsed=0;call=-Infinity;
      result.next=++tries===1?'bolt':'gone';
      result.toast=tries===1?'白马受惊 · 跟上去，勒停或蹲下':'白马惊走了 · 往北坡查蹄印';
      return result
   }
   const calm=quiet&&!s.busy&&!s.air&&s.ads<.1&&!s.firing&&!s.smoke;
   if(calm&&voice&&s.ride&&d<18&&Math.abs(s.speed)<1.25)call=s.clock;
   const mounted=calm&&s.ride&&d<19&&s.clock-call<1.6&&Math.abs(s.speed)<1.72;
   const low=calm&&!s.ride&&s.crouch&&d<6.2&&Math.abs(s.speed)<2;
   const still=calm&&!s.ride&&facing&&d<5.2&&Math.abs(s.speed)<.44;
   const next=mounted?'call':low?'crouch':still?'still':'';
   if(!mounted)call=-Infinity;
   if(next!==way){elapsed=0;way=next}
   if(!quiet)return result;
   result.slow=true;
   const need=mounted?.73:low?.84:1.46;
   result.respond=s.ride&&d<18;
   if(way){
     elapsed+=dt;
     result.listens=true;
     result.hint=mounted?'白马在听　·　让枣红站一会儿':low?
       '别惊动它 · '+Math.min(100,Math.floor(100*elapsed/need))+'%':'它在认你　·　站着别动';
     if(elapsed>=need){
       result.next='lead';result.reward=true;
       result.line=mounted?'顺子|你们俩倒先认出来了。枣红，跟上！':'顺子|傻东西，还认得我？带我去找他。';
       result.toast='白马带路　·　它会等你';
       result.slow=false;result.hint='';result.respond=false
     }
   }else if(!s.ride)result.hint=d<5.2?(facing?'放低枪，站定或蹲下':'转身看看白马　·　也能蹲下'):
     d<6.2?'蹲下，或再走近两步':'白马认生 · 慢慢走近它';
   else if(d>=18)result.hint='白马在前面　·　慢慢靠近';
   else if(!s.canNeigh)result.hint='稍等片刻再叫　·　也能下马靠近';
   else if(Math.abs(s.speed)>=1.25)result.hint='勒停枣红　·　别撞上白马';
   else result.hint=s.mobile?'点「唤白马」　·　让枣红出声':'N 让枣红嘶鸣　·　也能下马靠近';
   return result
 }
}

// 福海到行殿。每件事只活在当前这条路上，绕行、错过或不接手都不锁住主线。
// 位置由存档路段的折线测算；道具避开路中、路障、水下和陡坡，不给引路增加碰撞。
function makePalaceSeek({T,props,nav,streets,sound,personFactory}){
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
  let run=null,horse=null,whiteEars=null,total=0,spans=[];
  function reset(task,route,p,follow=null){
    run=null;
    if(horse){horse.g.removeFromParent();horse.neck.rotation.y=0;whiteEars?.(0)}
    for(const w of watches)w?.group.removeFromParent();
    stage.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
    stage.clear();spans=[];total=0;
    const build=follow?mount:task&&({107:bank,130:medicine,142:mount,154:cart,167:pipe,179:tea})[task.id];
    if(!build||!route?.length)return;
    let entrance=0;
    if(follow?.from){
       const q=follow.from;
       entrance=hypot(q.x-route[0].x,q.z-route[0].z);
       if(entrance>.001)route=[q,...route];else entrance=0
    }
    for(let i=1;i<route.length;i++){
      const {x,z}=route[i-1],u=route[i].x-x,v=route[i].z-z,l=hypot(u,v);
      if(l<.001)continue;
      spans.push({x,z,d:total,l,dx:u/l,dz:v/l});total+=l
    }
    if(total>32)run=follow?mount(follow,entrance,task.id):build()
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

  // 湖墙夜巡（虚构）。判定取提灯人的灯芯在地上的投影。
  // 纸灯、衣袖和一张贴地的光晕各建一次。读档只重新采样岸坡。
  const watches=[];
  function makeWatch(i){
    const group=new T.Group(),carrier=sub(group),arm=sub(carrier,.206,1.34,.42);
    const man=personFactory(670+i,{role:'duty',job:'empty',age:i?54:29,level:1});
    carrier.add(man.g);
    const f=V();
    man.g.userData.storyHold=(side,limb)=>{
      if(side===1)limb.wrist.copy(arm.position)
    };
    const lantern=sub(arm,0,.129,.52);
    const make=makeGardenModeler(T,new T.MeshBasicMaterial({vertexColors:true}));
    make(arm,({post})=>post(0x93602e,0,.05,.16,.019,.026,.862,1.32));
    // A bamboo cage, a red paper seam and two tassels frame the flame.
    const wick=make(lantern,({post,orb,box})=>{
      post(0x9a6236,0,-.059,0,.015,.019,.154);
      orb(0xffdf89,0,-.346,0,.205,.249,.205);
      for(const y of [-.129,-.552]){
        post(0x713115,0,y,0,.158,.143,.066);
        post(0xe49837,0,y-.014,0,.161,.152,.015)
      }
      for(let j=0;j<8;j++){
        const a=j*PI/4;post(j%2?0xbf5823:0xa13d1c,.192*cos(a),-.345,.192*sin(a),.009,.009,.244)
      }
      box(0x983621,0,-.341,.203,.068,.213,.007);
      for(const j of [-1,1]){
        post(0xb63520,j*.11,-.669,0,.013,.023,.218);
        post(0xeea333,j*.11,-.633,0,.019,.019,.043)
      }
    });
    wick.material.toneMapped=false;
    const fire=thresholdHalo(T,lantern);fire.position.y=-.34;
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d'),fade=ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [t,col] of [[0,'#fff4b9ce'],[.27,'#ffd570ab'],[.51,'#ffaf5180'],[.72,'#ff8d3834'],[1,'#f6702300']])fade.addColorStop(t,col);
    ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const size=12,diameter=6.8;
    const ground=new T.PlaneGeometry(size,size,26,26).rotateX(-PI/2);
    map.repeat.set(size/diameter,size/diameter);
    const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
    const pool=mesh(group,ground,material,0,0,0);
    function place(q){
      q.g.add(group);
      const a=ground.attributes.position,yaw=q.g.rotation.y;
      pool.position.z=q.r/2;
      for(let k=0;k<a.count;k++){
        const x=a.getX(k),z=a.getZ(k)+pool.position.z;
        const h=nav.floor(q.x+x*cos(yaw)+z*sin(yaw),q.z-x*sin(yaw)+z*cos(yaw),q.y);
        a.setY(k,clamp(h-q.y,-.72,.72)+.048)
      }
      a.needsUpdate=true;ground.computeBoundingSphere()
    }
    function pose(q,dt,t,z,face,step,raised){
      const yaw=q.g.rotation.y,u=sin(yaw),v=cos(yaw);
      const x=q.x+u*z,w=q.z+v*z;
      carrier.position.set(0,nav.floor(x,w,q.y)-q.y,z);
      carrier.rotation.y=face;
      arm.position.y=1.27+.062*sin(step*4*PI)+raised*.43;
      lantern.rotation.x=.11*sin(step*2*PI)+.06*sin(t*2.1);
      man.pose({time:t,dt:dt||.016,speed:q.pace||0,phase:step,look:.12*sin(t*2),lower:0,turn:0});
      const flutter=.91+.055*sin(t*15)+.03*cos(t*27);
      fire.scale.setScalar(2.61*flutter);fire.material.opacity=.75*flutter;
      material.opacity=flutter;material.color.setRGB(1,1-.73*raised,1-.82*raised);
      // In parent space, including the sway of the paper on the pole.
      f.copy(fire.position).applyQuaternion(lantern.quaternion).add(lantern.position)
        .add(arm.position).applyQuaternion(carrier.quaternion).add(carrier.position);
      map.offset.set(.5-(size*.5+f.x)/diameter,.5-(size*.5+pool.position.z-f.z)/diameter);
      return {x:q.x+v*f.x+u*f.z,z:q.z-u*f.x+v*f.z,y:q.y+f.y,body:{x,z:w}}
    }
    return {group,place,pose}
  }
  function bank(){
    const posts=[];
    for(const [i,t] of [.255,.68].entries()){
      const q=site(total*t,i?-1:1,3.26,.48);
      if(!q)continue;
      q.actor=watches[i]??=makeWatch(i);q.actor.place(q);
      q.index=i;q.step=0;q.exposure=0;q.alarm=0;posts.push(q)
    }
    if(!posts.length)return;
    let passed=0,seen=false;
    const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
    return (dt,s)=>{
      const out={};
      for(const q of posts){
        const u=(s.p.x-q.b.x)*q.b.dx+(s.p.z-q.b.z)*q.b.dz;
        if(q.done&&u>12){q.g.visible=false;continue}
        q.g.visible=true;
        // The second keeper lingers at the edge of the road a little longer.
        const phase=(s.clock+2.65+q.index*4.1)%(q.index?11.9:10.65);
        const stride=smooth(phase/2.7)-smooth((phase-5.1)/2.25);
        const z=stride*(q.r-.72);
        const face=q.hand*PI*(smooth((phase-4.35)/1.19)-smooth((phase-(q.index?10.7:9.45))/1.2));
        const dz=z-(q.zLast??z);
        const planted=Math.floor(q.step*2);
        q.step+=abs(dz)/1.31;q.zLast=z;q.pace=abs(dz)/(dt||.016);
        if(Math.floor(q.step*2)>planted&&distance(q,s.p)<14)sound.play('boot',q.hand*.61,{distance:distance(q,s.p)});
        if(q.alert)q.alarm=min(1,q.alarm+dt*3.55);
        const lamp=q.actor.pose(q,dt,s.clock,z,face,q.step,q.alarm);
        if(q.done)continue;
        // The guide can still be finding its way back to a missed
        // signpost after a detour. Use the actual lane here.
        const lateral=(s.p.z-q.b.z)*q.b.dx-(s.p.x-q.b.x)*q.b.dz;
        if(u>-16&&u<3.6&&abs(lateral)<12){
          const d=distance(s.p,lamp),touch=distance(s.p,lamp.body)<(s.ride?1.23:.78);
          const light=d<(s.crouch||s.duck?1.87:2.26)&&visible(s.p,lamp,0);
          const shade=s.obscured(s.p,lamp),danger=touch||light&&!shade;
          q.exposure=clamp(q.exposure+(danger?dt:-2.5*dt),0,1);
          const near=abs(u)<6.5,wide=abs(lateral)>3.6&&d>3.12;
          out.slow=!wide&&u<1.6;
          if(!seen&&(s.bullet||q.exposure>=(s.crouch?.78:.53)||touch)){
            seen=q.alert=true;out.raised=true;
            out.toast='铜铃响了 · 斜桥已有防备';out.line='巡夜人|斜桥！有人往水边去了！';
            sound.play('bell',q.hand*.6)
          }
          const away=phase>=5.1&&phase<(q.index?10.7:9.45)&&distance(lamp,q.b)>2.62&&z<1.72;
          out.hint=seen?'往斜桥去 · 当心桥哨':danger?'脚边亮了 · 退开':u>1.6?'':wide?'已绕到暗处':
            shade?'借烟走，别碰着人':!near?'巡灯往复 · 也能绕到暗处':away?'灯光移开了':'等他提灯走远，或绕过亮处';
        }
        if(u>=3.6||s.progress>q.d+12){
          q.done=true;passed++;
          if(!seen&&passed===posts.length)Object.assign(out,{toast:'巡灯没照见人 · 堤路畅通',reward:true,line:'顺子|好，岸上还当我在西湾。'});
          else if(!seen)out.line='顺子|还有一盏。'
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
  function courser(){
    if(!horse){
      horse=X8A(3);horse.g.name='空鞍 · 失散的白马';whiteEars=rigGardenEars(T,horse,'白马');
      const flap=rigGardenYellowQuilt(T,horse),pose=horse.pose;
      horse.pose=(dt,speed,time,options)=>{
        const step=pose(dt,speed,time,options);
        flap(dt,speed,time);
        return step
      };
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
    return horse
  }
  function mount(follow=null,entrance=0,mark=142){
    if(typeof X8A!=='function')return;
    const carry=follow?.from;
    // Between consecutive markers use the last hoof position as the
    // first point. On loading a save, choose a clear spot by the path.
    function findHoofRoom(){
      // On both narrow causeways the grass shoulder can be water. The
      // next walkable part of the actual bridle path is a safe fallback.
      for(const d of [5.4,6.6,4.2,7.9,8.75]){
        const {x,y,z,dx,dz}=at(d);
        if(!Number.isFinite(y)||!nav.clear(x,z,y,.47)||!streets.free(x,z,.47))continue;
        const room=[-.83,.83].every(k=>{
          const q=at(d+k);
          return Number.isFinite(q.y)&&abs(q.y-y)<.38&&nav.line(x,z,q.x,q.z,.36,y)
        });
        if(room)return {x,y,z,d,g:{rotation:{y:atan2(dx,dz)}}}
      }
    }
    const start=carry?{...carry,d:0,g:{rotation:{y:carry.dir}}}:
      follow?findHoofRoom()||site(7.35,1,1.85,.83):site(total*.194,1,1.85,.83);
    if(!start)return;
    courser();
    const g=horse.g;stage.add(g);g.visible=true;
    g.position.set(start.x,start.y,start.z);
    // Take the last few strides toward a clear shoulder, so a player
    // going straight to the next speaker need not walk through her.
    const rest=site(total-7.12,-1,1.92,.7);
    const shoulder=rest?rest.r*rest.hand:0;
    rest?.g.removeFromParent();
    const end=total-2;
    function path(d){
       const q=at(d);
       if(!shoulder||d<=end-5.36)return q;
       const t=clamp(1-(end-d)/5.36,0,1),k=t*t*(3-2*t)*shoulder;
       const x=q.x-q.dz*k,z=q.z+q.dx*k;
       return {...q,x,z}
    }
    const trail=gardenWhiteTrail(start,total,path,spans.map(a=>a.d+a.l),(x,z,old)=>{
      const y=nav.floor(x,z,old.y);
      return Number.isFinite(y)&&abs(y-old.y)<=.52&&nav.clear(x,z,y,.36)&&streets.free(x,z,.33)?y:null
    });
    const meet=gardenWhiteMeeting(),prick=makeGardenPrick();
    const ears=horse.head.children.filter(o=>o.geometry?.attributes.position?.count===13*18);
    let phase=follow?'lead':'wait',target=0,answer=0,eye=carry?.eye||0,heard=false,looking=false,side=carry?.side||1;
    g.rotation.y=trail.heading;
    const tick=(dt,s)=>{
      const d=distance(s.p,g.position),dx=s.p.x-g.position.x,dz=s.p.z-g.position.z;
      const facing=dz*cos(s.yaw)-dx*sin(s.yaw)>d*.61;
      const seen=phase==='wait'&&d<26&&visible(s.p,g.position,1.3);
      const out=meet(dt,s,d,seen,facing,phase==='wait');
      const across=dx*cos(trail.heading)-dz*sin(trail.heading);
      if(out.listens&&!heard)prick.listen(s.clock,across);
      heard=!!out.listens;
      if(out.next){
        phase=out.next;
        if(phase==='lead'){answer=s.clock+.58;sound.hoof(.73)}
        else{
          target=min(total-16,trail.distance+min(46,total*.22));
          sound.hoof(1)
        }
      }
      if(phase==='wait'&&s.progress>trail.distance+6)phase='gone';
      let motion='';
      if(phase!=='wait'&&phase!=='rest'){
        const leading=phase==='lead';
        motion=trail.walk(dt,g.position,entrance?{...s,progress:s.progress+entrance}:s,leading,phase==='bolt'?target:undefined);
        if(motion==='end'||motion==='blocked'){
          phase=phase==='bolt'?'wait':'rest';trail.rest()
        }
      }
      // Let a nearby sentry hear a real answer, at the white horse.
      // Distant troops and people already fighting keep their own plans.
      if(answer&&s.clock>=answer){
        if(!s.combat&&d>5.25&&d<38){
           out.reply={x:g.position.x,z:g.position.z};answer=0
        }else if(s.clock>answer+3)answer=0
      }
      const waiting=trail.waiting&&phase==='lead';
      const watching=(waiting||phase==='rest'&&s.advantage)&&!s.combat&&d<32;
      if(watching&&!looking)prick.listen(s.clock,across);
      looking=watching;
      if(waiting&&watching&&d>6.7&&!s.busy&&visible(s.p,g.position,1.3))out.hint='白马停步了　·　靠近，它会接着走';
      const a=trail.heading,ground=g.position,pace=trail.speed;
      const lift=motion==='turn'?.38:pace;
      g.rotation.set(0,a,0,'YXZ');
      if(d<74){
        horse.pose(dt,lift,s.clock,{
          ride:false,rest:!lift&&!watching&&!heard,
          floor:(u,v)=>clamp(nav.floor(ground.x+cos(a)*u+sin(a)*v,ground.z-sin(a)*u+cos(a)*v,ground.y)-ground.y,-.19,.19),
          onStep:k=>{if(!k&&d<21&&pace>2)sound.hoof(.39)}
        });
        // Passing between the wheel ruts behind her should not flip
        // the whole neck from shoulder to shoulder on every step.
        if(Math.abs(across)>.65)side=Math.sign(across);
        eye+=((watching?side*.81:heard?side*.32:0)-eye)*(1-exp(-dt*4.8));
        horse.neck.rotation.y=eye*.38;horse.head.rotation.y+=eye*.62;
        const bend=prick.tick(s.clock,across,false,d>33,phase==='bolt'||phase==='gone');
        whiteEars?.(bend);
        if(ears.length===2)for(const ear of ears){
          const w=max(0,Math.sign(ear.position.x)*bend);
          ear.rotation.x-=.53*w;ear.rotation.y+=.79*w*Math.sign(bend)
        }
      }
      return out
    };
    tick.where=()=>({phase,mark,side,x:g.position.x,y:g.position.y,z:g.position.z,dir:trail.heading,speed:trail.speed,
      at:trail.distance-entrance,waiting:trail.waiting,eye,heard});
    return tick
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
    const stream=gardenRill(T,g,0,1.42,.451,1.18,.664,.156);
    light(g,0,1.42,.412,0x231609,.188,.188,.028);
    const drops=Array.from({length:4},()=>light(g,0,1.22,.47,0x91c6d2,.012,.036,.014));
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
        const {origin,direction}=s.aim;
        const x=center.x-origin.x,z=center.z-origin.z;
        const ahead=x*direction.x+z*direction.z,side=z*direction.x-x*direction.z;
        if(s.progress<q.d+4&&(ahead>0||s.progress<q.d)){
          const off=abs(side)>.21*ahead;
          out.hint=off?(side>0?'往右看':'往左看')+' · 射破铜管红塞放水':'射破铜管红塞 · 放水压住火头';
          out.slow=d<18
        }
        if(struck(s.bullet,center,.38)){
          sound.play('outflow',q.hand*.38);
          t=.001;plug.visible=false;out.reward=true;out.toast='余水浇灭了火把 · 纵火队调头';
          out.line='顺子|还剩这一口水，够了。'
        }
      }
      if(t)stream(t,min(1,(4.65-t)*.72));
      for(const [i,m] of drops.entries()){
        m.visible=!t;
        if(t)continue;
        const u=(i/drops.length+s.clock*.986)%1;
        m.position.set(.039*sin(i*17),1.229-u*u*1.08,.494+u*.092);
        m.scale.y=.011+.041*u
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
  return {reset,courser,tick:(dt,s)=>run?.(dt,s),get white(){return run?.where?.()}}
}
