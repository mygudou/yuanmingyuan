// 清末巷战。局部 +Z 朝向来路，X 轴沿掩体。正面矮箱可作依托，另一边是高木障。
// 伏兵走到矮箱后开火，转身走回木障后装填。绕行时先离开这个岗。
function makeStreets(T,layer,nav,path,veranda){
  const {abs,min,max,hypot,sin,cos,atan2}=Math;
  const unit=t=>max(0,min(t,1)),smooth=t=>(t=unit(t),t*t*(3-2*t));
  const root=new T.Group(),obstacles=[],frames=[];
  root.name='墙下 · 巷战';layer.add(root);
  let designs,previous=null;
  // The base crate sets the footprint for walking, not the thickness
  // of the boards above it. Both shooters, the eye and the third-person
  // camera use the same solid timber. Work in the prop's local axes.
  function intersect(a,b,o,len,pad=0){
    const dx=a.x-o.x,dz=a.z-o.z,X=b.x-a.x,Z=b.z-a.z;
    let u=0,v=1;
    function slab(p,d,h){
      if(abs(d)<1e-8)return abs(p)<=h;
      const t=(-h-p)/d,s=(h-p)/d;
      u=max(u,min(t,s));v=min(v,max(t,s));return u<=v;
    }
    const x=dx*o.c-dz*o.s,z=dx*o.s+dz*o.c;
    const ax=X*o.c-Z*o.s,az=X*o.s+Z*o.c,ay=b.y-a.y;
    if(!slab(x,ax,o.w+pad)||!slab(z,az,o.d+pad)||!slab(a.y-o.y,ay,o.h+pad))return len;
    const rack=o.rack;
    if(!rack)return len*u;
    const y=a.y-rack.y;
    const enter=u,exit=v;
    // The rear chest, both guides and the iron catch never move.
    let nearest=slab(y-.358,ay,.388+pad)?u:1;
    if(nearest<=enter)return len*nearest;
    if(rack.raised){
      // One continuous sheet while lashed. The joins between slats are
      // narrower than a ball. The red knot is out in front of the sheet.
      u=enter;v=exit;
      if(slab(x,ax,.555+pad)&&slab(z-.263,az,.054+pad)&&slab(y-1.166,ay,.426+pad))
        nearest=min(nearest,u)
    }else{
       // Each falling plank has its own pose. Undo the mirror, pitch
       // and roll of the rendered board. Don't fill the space it vacates.
       for(const r of rack.slats){
          u=enter;v=exit;
          const py=y-r.y,pz=z-r.z;
          if(!slab(pz*r.c-py*r.s,az*r.c-ay*r.s,.054+pad))continue;
          const h=py*r.c+pz*r.s,H=ay*r.c+az*r.s;
          if(slab(x*r.b+h*r.a,ax*r.b+H*r.a,.555+pad)&&
             slab(h*r.b-x*r.a,H*r.b-ax*r.a,.1055+pad))nearest=min(nearest,u)
       }
    }
    return nearest*len;
  }
  function reach(a,b,len=a.distanceTo(b)){
    let distance=len;
    for(const o of obstacles)if(!o.walkOnly)distance=min(distance,intersect(a,b,o,len));
    return distance;
  }
  function inside(x,z,r,o){
    const i=x-o.x,j=z-o.z;
    if(abs(i)>1.5+r||abs(j)>1.5+r)return false;
    const dx=max(0,abs(i*o.c-j*o.s)-o.w),dz=max(0,abs(i*o.s+j*o.c)-o.d);
    return dx*dx+dz*dz<r*r;
  }
  // Touching the rounded end of a plank should cost a step along it.
  // Keep the collision solid. Find one open side, then take just the
  // current footstep, using the local tangent of the piece we struck.
  function roundEnd(p,dx,dz,room,move){
    const stride=hypot(dx,dz);
    if(stride<.0001)return false;
    for(const frame of frames){
      if(frame.player)continue;
      for(const o of frame.parts){
        if(!inside(p.x+dx,p.z+dz,.38,o))continue;
        const u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c,across=abs(u)>abs(v);
        const a=across?o.s:o.c,b=across?o.c:-o.s;
        const offset=(p.x-o.x)*a+(p.z-o.z)*b;
        const left=(across?o.d:o.w)+.38-abs(offset);
        if(abs(offset)<.14||left>.66)return false;
        const sign=offset<0?-1:1;
        const d=sign*a,h=sign*b,span=max(.046,left+.089);
        for(let i=1;i<=8;i++){
           const q=span*i/8;
           if(!room(p.x+d*q,p.z+h*q))return false
        }
        const fx=(across?o.c:o.s)*Math.sign(across?u:v),fz=(across?-o.s:o.c)*Math.sign(across?u:v);
        for(let i=1;i<=9;i++)if(!room(p.x+d*span+fx*i*.105,p.z+h*span+fz*i*.105))return false;
        const step=min(span,stride*.86);
        return move(p.x+d*step,p.z+h*step)
      }
    }
    return false
  }
  function free(x,z,r=.34,from=null){
    // The hand-held map, the reins and ordinary steps must see the
    // same edge. A saved position can walk back out of a column.
    if(veranda&&!veranda.step(from,x,z,r))return false;
    for(const o of obstacles)if(inside(x,z,r,o))return false;
    return true;
  }
  // Keep collision and hands in step with the visible slats, also when a
  // fresh wave uses the same post. No physics state crosses a retry.
  const seals=[],screens=[];
  function hang(frame,mesh){
    const o=frame.parts[0];
    o.rack={y:frame.y,raised:true,slats:Array.from({length:4},()=>({}))};
    const seal={...at(frame,0,.443),y:frame.y+1.239,device:'cord',object:true,
      s:frame.s,c:frame.c,w:.209,h:.213,hp:frame.fell?0:1,dist:Infinity};
    const q={frame,o,seal,mesh,t:frame.fell?1:0};
    screens.push(q);seals.push(seal);
    if(frame.fell)lower(q,0)
  }
  function lower(q,dt){
    const {o,mesh,frame}=q;
    const t=q.t=min(1,q.t+dt);
    o.rack.raised=false;
    let hi=.746;
    for(let i=0;i<4;i++){
      const board=mesh.children[i+1],start=.856+i*.21,end=.139+.11*i;
      const g=9.81,fall=Math.sqrt(2*(start-end)/g);
      const a=max(0,t-i*.019),r=min(1,a/fall),bounce=max(0,a-fall);
      const up=max(0,.5*g*bounce*(.093-bounce));
      board.position.y=max(end,start-.5*g*a*a)+up;
      board.position.z=.263-.058*smooth(r)+.007*sin(i)*r;
      board.rotation.x=-Math.PI*.5*smooth((r-.19)/.81)+up*3;
      board.rotation.z=.051*sin(5*i+9*r)*sin(Math.PI*r);
      // Y extent of the rotated, finite mesh including its two metal bands.
      const pitch=board.rotation.x,rail=o.rack.slats[i];
      rail.y=board.position.y;rail.z=board.position.z;
      rail.c=cos(pitch);rail.s=sin(pitch);
      rail.a=sin(board.rotation.z)*frame.side;rail.b=cos(board.rotation.z);
      hi=max(hi,board.position.y+.106*abs(cos(pitch))+.073*abs(sin(pitch))+.556*abs(sin(board.rotation.z)))
    }
    const knot=mesh.children[5],k=min(1,t/.52);
    knot.position.set(.17*k,1.239-1.182*k*k,.433+.125*k);
    knot.rotation.set(-Math.PI*.5*smooth(k),-.83*smooth(k),.62*sin(Math.PI*k));
    o.h=hi*.5+.015;o.y=frame.y+hi*.5-.015;
    return t
  }
  function tick(dt,hit){
    for(const q of screens){
      if(!q.frame.fell||q.t>=1)continue;
      const first=q.t<.383;
      if(lower(q,dt)>=.383&&first)hit(q.frame)
    }
  }
  function cut(seal){
    const q=screens.find(s=>s.seal===seal);
    if(!q||!seal.hp||q.frame.fell)return;
    q.frame.fell=true;seal.hp=0;
    return q.frame
  }
  function report(){
    return screens.map(({seal,frame,mesh,o,t})=>({x:seal.x,y:seal.y,z:seal.z,idx:frame.idx,cut:!!frame.fell,
      strikes:chips.filter(m=>m.parent?.parent===mesh).map(m=>{
        const place=m.localToWorld(new T.Vector3());
        return {slat:mesh.children.indexOf(m.parent),x:place.x,y:place.y,z:place.z}
      }),
      height:o.y+o.h-frame.y,age:t,boards:mesh.children.slice(1,5).map(m=>m.position.y)}))
  }
  // A ball stopped by an upright board leaves a chip in that board's
  // own coordinates. The chip then turns and falls with the plank.
  // No timers, random draws or extra objects in the collision list.
  const chips=[],carves=[];
  let grain,oldest=0;
  function gouge(at,from){
    const q=screens.find(r=>!r.frame.fell&&r.frame===frameAt(at));
    if(!q)return;
    const {frame:f,mesh}=q;
    const a=at.x-f.x,b=at.z-f.z;
    if(abs(a*f.s+b*f.c-.317)>.012||(from.x-f.x)*f.s+(from.z-f.z)*f.c<.322)return;
    const x=(a*f.c-b*f.s)*f.side,h=at.y-f.y;
    const i=Math.round((h-.856)/.21),y=h-(.856+i*.21);
    if(i<0||i>3||abs(x)>.552||abs(y)>.103)return;
    const plank=mesh.children[1+i];
    // A second strike in the same splinter doesn't create coplanar faces.
    if(chips.some(m=>m.parent===plank&&hypot(m.position.x-x,m.position.y-y)<.043))return;
    const metal=abs(abs(x)-.448)<.032,j=+metal;
    if(!carves[j])carves[j]=plankScar(T,metal);
    if(!grain)grain=new T.MeshBasicMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    let part;
    if(chips.length<8){
       part=new T.Mesh(carves[j],grain);part.name='铅子落点';
       chips.push(part)
    }else{
       part=chips[oldest];oldest=(oldest+1)%chips.length;
       part.geometry=carves[j]
    }
    const size=min(1,(.553-abs(x))/.074,(.104-abs(y))/.037);
    part.scale.set(size,size,1);
    part.rotation.z=.048*sin(105*x+397*y);
    part.position.set(x,y,metal?.054:.0508);
    plank.add(part)
  }
  function clear(keepCourt=false){
    // The stone and the east steps share an open courtyard. Keep the
    // same boards, including any falling slats, their cord and the
    // footprints used by the muzzle and by both walkers. Other props
    // (and their collision shapes) are placed again by the new scene.
    if(keepCourt&&previous?.id===0&&frames.length){
      obstacles.length=0;
      for(const f of frames)obstacles.push(...f.parts);
      return
    }
    for(const part of chips)part.parent?.remove(part);
    chips.length=oldest=0;
    seals.length=screens.length=0;
    root.visible=false;root.clear();obstacles.length=frames.length=0;
  }
  function activate(frame){
    const {x,y,z,s,c,side,kind,parts}=frame;
    if(!designs)designs=streetModels(T);
    const mesh=designs[kind].clone();
    mesh.position.set(x,y,z);mesh.scale.x=side;mesh.rotation.y=atan2(s,c);
    root.add(mesh);obstacles.push(...parts);frames.push(frame);
    if(kind===3)hang(frame,mesh);
    root.visible=true;
  }
  const at=(o,u,v)=>({x:o.x+u*o.c+v*o.s,z:o.z-u*o.s+v*o.c});
  // Keep normal route segments, 6 m turn shortcuts and junctions clear. A
  // dropped checkpoint or a lateral player offset must not spawn a box on them.
  function clearRoad(o,task){
    const safe=(x,z,X,Z)=>{
      const i=X-x,j=Z-z,k=unit(((o.x-x)*i+(o.z-z)*j)/max(.0001,i*i+j*j));
      return hypot(o.x-x-i*k,o.z-z-j*k)>hypot(o.w,o.d)+.88;
    };
    const last=min(path.length-1,task.i+2),start=max(0,task.i-80);
    for(let i=start+1;i<=last;i++){
      const [x,z]=path[i-1],[X,Z]=path[i];
      if(!safe(x,z,X,Z))return false;
      if(i<last){
        const scale=min(1,6/max(.01,hypot(x-X,z-Z)));
        if(!safe(X+(x-X)*scale,Z+(z-Z)*scale,...path[i+1]))return false;
      }
    }
    return true;
  }
  function makeFrame(e,task,p,foes,s,c,side,kind,probes){
    const [px,pz]=e.home,py=nav.floor(px,pz);
    const q={x:px+s*.98+c*side*.98,z:pz+c*.98-s*side*.98,s,c,side,kind};
    const y=nav.floor(q.x,q.z,py);
    if(!Number.isFinite(y)||abs(y-py)>.12||hypot(q.x-task.x,q.z-task.z)<2.55)return;
    const hide={x:px+c*side*.91,z:pz-s*side*.91};
    if(!nav.line(px,pz,hide.x,hide.z,.34,py)||!free(hide.x,hide.z,.43))return;
    const parts=[];
    for(const [u,v,w,d,height] of [[0,0,.58,.41,kind===1?1.62:1.59],[-.93,0,.34,.38,.73]]){
      const o={...at(q,u*side,v),s,c,y:y+height*.5-.015,w,d,h:height*.5+.015};
      if(!clearRoad(o,task)||inside(p.x,p.z,1.28,o))return;
      for(const other of foes){
        if(inside(other.home[0],other.home[1],.45,o)||inside(other.x,other.z,.45,o))return;
        if(other!==e&&hypot(hide.x-other.home[0],hide.z-other.home[1])<1.15)return;
      }
      for(const b of obstacles)if(hypot(o.x-b.x,o.z-b.z)<hypot(w,d)+hypot(b.w,b.d)+.51)return;
      // Centre, corners and edge midpoints reject steep masonry, stairs, water and walls.
      for(let a of [-w,0,w])for(let b of [-d,0,d]){
        const l=at(o,a,b);
        if(!nav.clear(l.x,l.z,y,.19)||abs(nav.floor(l.x,l.z,y)-y)>.093)return;
      }
      parts.push(o);
    }
    // Reject any arrangement that screens the verified firing position, or
    // an adjacent defender, from the whole approach. Check the lowered muzzle
    // too. Blind geometry would otherwise cause the assist to re-lock forever.
    let hidden=false;
    for(const other of foes){
      const [x,z]=other.home,open={x,z,y:nav.floor(x,z)+1.15};
      let clear=0;
      for(const a of probes){
        if(!parts.some(o=>intersect(a,open,o,1)<.999))clear++;
        if(e===other&&intersect(a,{x:hide.x,z:hide.z,y:py+1.15},parts[0],1)<.999)hidden=true;
      }
      if(clear<(other===e?probes.length:1))return;
    }
    if(!hidden)return;
    return {...q,y,parts,hide,px,pz,py,idx:e.idx};
  }
  // Use the direction of the final 11 m, not the player's instantaneous heading.
  // A corner can finish in a very short segment and should still face the lane.
  function approach(task,d=11){
    let x=task.x,z=task.z;
    for(let i=task.i-1;i>=0&&d>0;i--){
      const [X,Z]=path[i],step=hypot(X-x,Z-z),k=min(1,d/max(.001,step));
      x+=(X-x)*k;z+=(Z-z)*k;d-=step;
    }
    const n=hypot(x-task.x,z-task.z)||1;
    return {x,z,s:(x-task.x)/n,c:(z-task.z)/n};
  }
  function set(task,foes,wave,p){
    if(!foes.length||task.kind==='sneak'||task.obj==='royal'||task.id===111)return;
    if(!/[廊门殿角院夹巷壁房宫阁阶庭堂墙斋寺轩]/.test(task.name))return;
    if(wave&&previous?.id===task.id){
      for(const f of previous.frames){
        if(f.parts.every(o=>!inside(p.x,p.z,.62,o)&&!foes.some(e=>inside(e.x,e.z,.38,o))))activate(f);
      }
      return;
    }
    // Approach cover belongs to the player. Its silhouette and collision
    // use the same wooden screens and chests as the opposing line.
    if(!task.id)for(const side of [-1,1]){
      const x=669+side*3.3,z=side>0?1197:1202,y=nav.floor(x,z);
      const parts=[[0,.58,.41,1.59],[-.93,.34,.38,.73]].map(([u,w,d,h])=>({x:x+u*side,y:y+h*.5-.015,z,s:0,c:1,w,d,h:h*.5+.015}));
      if(parts.every(o=>!inside(p.x,p.z,.6,o)))activate({x,y,z,parts,kind:side>0?0:2,side,s:0,c:1,player:true})
    }
    const approachDir=approach(task),{s,c}=approachDir;
    const probes=[5.3,8.1,10.9,13.7].map(d=>{
      const {x,z}=approach(task,d);
      return {x,z,y:nav.floor(x,z)+1.32};
    });
    const choices=foes.filter(e=>!e.forward).map(e=>{
      const dx=e.home[0]-task.x,dz=e.home[1]-task.z;
      return {e,lateral:dx*c-dz*s};
    });
    choices.sort((a,b)=>abs(b.lateral)-abs(a.lateral));
    for(const side of [1,-1]){
      if(frames.length>=(task.id===0?4:2))break;
      for(const {e,lateral} of choices){
        if(lateral*side<1.12)continue;
        let q;
        for(const skew of [0,-.27,.27,-.55,.55]){
          const angle=atan2(s,c)+skew*side;
          q=makeFrame(e,task,p,foes,sin(angle),cos(angle),side,(task.id+frames.length)%3,probes);
          if(q)break;
        }
        if(!q)continue;
        // One curtain faces the approach, never the player's cover.
        // In the palace gate choose the first defender's post.
        if(!frames.some(f=>!f.player)&&(!task.id||task.id%3!==0))q.kind=3;
        activate(q);
        if(!wave){
          // A high barrier masks the waiting rifleman. He must step into the
          // aperture in full view before he can fire through the normal AI.
          const order=frames.filter(f=>!f.player).length-1;
          e.street={q,wait:.08+order*.37,opened:false,range:task.id===0?22.5-order*4.5:16.8-order*2+(task.id%3),shots:0,hidden:0};
          e.x=q.hide.x;e.z=q.hide.z;e.y=nav.floor(e.x,e.z,q.py);
          e.cover=1;e.dir=atan2(s,c);e.trigger=1.18+.34*order;
        }
        break;
      }
    }
    previous={id:task.id,frames:frames.slice()};
  }
  // A bullet in this man's own wood is a local cue, not a location fix.
  // Test the second opening against the known road and his companions.
  // Further impacts cannot pin him in a loop or make him change direction.
  function rattle(hit,foes){
    const board=frameAt(hit);
    if(!board||board.player||board.fell)return;
    for(const e of foes){
      const f=e.street;
      if(!e.hp||!f||f.q!==board||f.tried||f.chip||e.stun||e.disarmed||e.bash||
         e.departure!=null||e.approach==='waiting'||hypot(e.x-board.x,e.z-board.z)>2.36)continue;
      f.chip=true;
      // A man already sighting finishes his action. Catch him on the
      // way out instead and he draws back from the flying splinters.
      if(!f.returning&&!e.warning&&!e.sighted&&!e.fire&&!e.reload&&!e.signal&&
         !e.inquiry&&!e.trace&&!e.buddy&&!e.tarry){
        e.stoop=max(e.stoop||0,.71);
        if(f.opened||f.moving){
          f.opened=f.moving=false;f.returning=f.flushed=true;f.brake=.21;f.hidden=0;
          e.trigger=max(e.trigger,1.28);e.check=0;e.clear=false;
          GardenPatrol.stop(e);return e
        }
      }
      return
    }
  }
  function farEdge(e,q,foes){
    if(q.fell)return;
    const out=at(q,q.side*1.32,-.98);
    const h=nav.floor(out.x,out.z,e.y);
    if(!Number.isFinite(h)||abs(h-e.y)>.17||!nav.line(e.x,e.z,out.x,out.z,.36,e.y))return;
    const b={x:q.px+q.s*11,z:q.pz+q.c*11,y:h+1.1};
    for(let i=1;i<=9;i++){
      const x=e.x+(out.x-e.x)*i/9,z=e.z+(out.z-e.z)*i/9;
      if(!free(x,z,.36)||!nav.clear(x,z,h,.36)||
         GardenPatrol.shared(e,foes,x,z,1.07)||GardenPatrol.across(e,foes,x,z,b))return;
      for(const o of foes){
        if(o===e||!o.hp||o.approach==='waiting')continue;
        const seat=o.bound||o.relief?.hide;
        if(seat&&hypot(seat.x-x,seat.z-z)<1.07)return
      }
    }
    // A clean opening for a low barrel. Sight, gun raising and a
    // last check on the actual shot still belong to the ordinary AI.
    const a={...out,y:h+1.1};
    const len=hypot(a.x-b.x,a.z-b.z);
    if(reach(a,b,len)<len-.02||nav.cameraReach(a,b)<len-.15||
       veranda&&veranda.reach(a,b,len,len)<len-.02)return;
    return out
  }
  // The traveller can get a clear flank on a man loading behind a
  // board. He needs to see the danger, get to his feet, then take a
  // single sheltered step. The mark is where he last saw the traveller.
  // He cannot steer by the camera or follow somebody through the wood.
  function deeper(e,q,foes,mark){
    const dx=mark.x-q.x,dz=mark.z-q.z;
    const lateral=dx*q.c-dz*q.s,forward=dx*q.s+dz*q.c;
    if(forward<3.5||abs(lateral)<1.3||q.fell||q.player)return;
    const u=(e.x-q.x)*q.c-(e.z-q.z)*q.s;
    const goal=-lateral*1.243/(forward-.263);
    if(abs(goal)>1.28||abs(goal-u)<.36)return;
    const x=u+max(-.86,min(.86,goal-u)),dest=at(q,x,-.98);
    // It must actually be this post that will screen both shoulders.
    for(const offset of [-.186,.186])for(const lift of [.85,1.24]){
       const shoulder=at(q,x+offset,-.98);
       shoulder.y=q.y+lift;
       if(intersect(mark,shoulder,q.parts[0],1)>=.998)return
    }
    return roomBehind(e,foes,dest,mark)?dest:null
  }
  function roomBehind(e,foes,to,mark){
    if(!nav.line(e.x,e.z,to.x,to.z,.36,e.y))return false;
    for(let i=1;i<=6;i++){
       const x=e.x+(to.x-e.x)*i/6,z=e.z+(to.z-e.z)*i/6;
       const h=nav.floor(x,z,e.y);
       if(!Number.isFinite(h)||abs(h-e.y)>.14||!nav.clear(x,z,h,.36)||!free(x,z,.36)||
          GardenPatrol.shared(e,foes,x,z,1.01)||GardenPatrol.across(e,foes,x,z,mark))return false;
       for(const mate of foes){
          if(mate===e||!mate.hp||mate.approach==='waiting')continue;
          const seat=mate.street?.shelter?.to||mate.bound||mate.relief?.hide;
          if(seat&&hypot(seat.x-x,seat.z-z)<1.04)return false
       }
    }
    return true
  }
  function takeCover(e,f,dt,p,foes,clock,walk,see){
    const {q}=f;
    const end=()=>{
       f.shelter=null;f.study=0;f.averted=true;e.check=0;
       GardenPatrol.stop(e);return true
    };
    let shift=f.shelter;
    if(shift){
       e.clear=false;
       if(clock>=shift.until||q.fell||e.blocked>.34)return end();
       // Keep both soles planted until the loading knee is clear of
       // the flagstones. If somebody has stepped into the gap, stop.
       if((e.knee||0)>.06){GardenPatrol.stop(e);return true}
       if(!roomBehind(e,foes,shift.to,shift.mark))return end();
       shift.walking=true;
       if(walk(e,shift.to.x,shift.to.z,1.71,dt,.049))return end();
       return true
    }
    if(!see||f.averted||!f.shots||!e.alarm||e.reload>5.88||e.reload<1.95||
       f.chip||e.fire||e.signal||e.doubt||e.tarry||q.fell||e.dist<6.8||e.dist>26){
       f.study=0;return false
    }
    const look=e.dir+(f.peekYaw||0);
    const height=(p.x-e.x)*sin(look)+(p.z-e.z)*cos(look)>=.51*e.dist?see(e):null;
    if(height==null){
       f.study=0;return false
    }
    f.lookFrom=atan2((p.x-e.x)*cos(e.dir)-(p.z-e.z)*sin(e.dir),
       (p.x-e.x)*sin(e.dir)+(p.z-e.z)*cos(e.dir));
    f.study=(f.study||0)+dt;
    if(f.study<.44)return false;
    const mark={x:p.x,y:height,z:p.z};
    const to=deeper(e,q,foes,mark);
    f.study=0;f.averted=true;
    if(!to)return false;
    f.shelter={to,mark,until:clock+1.98,walking:false};
    e.blocked=0;GardenPatrol.stop(e);return true
  }
  // A post consists of a firing step and a sheltered step. Walk between
  // them on the ground and turn back to the lane before raising the gun.
  // Until a call reaches this post the point to watch is just past
  // the low chest. Use the real edge in the board's axes, independent
  // of the traveller. One man checks his lock while the other looks out.
  function keepPost(e,clock,open,foes){
    const f=e.street,q=f.q,low=q.parts?.[1];
    if(!low||q.fell||e.alarm||e.signal||e.attention||e.stun||e.fire||e.reload||
       e.bash||e.buddy||e.tarry||e.inquiry||e.echo||e.trace||e.ranks||
       e.disarmed||e.notice>.16||e.alertUntil>clock||e.searchTime>clock)return;
    let duty=f.duty;
    if(!duty||clock-duty.last>.58||clock<duty.last){
       duty=f.duty={at:clock,last:clock,look:0,lock:0,arm:0,turn:0,check:0,watcher:0}
    }
    const elapsed=max(0,clock-duty.last);
    duty.last=clock;
    const period=8.78+((e.number>>>4)%5)*.37;
    const pass=Math.floor((clock-duty.at)/period),age=clock-duty.at-pass*period;
    const left=(pass%2===0)===(q.side<0);
    const offset=(pass%3)*.238+(f.q.kind%2||0)*.11;
    const t=age-offset;
    let arm=0,lock=0,look=0;
    if(left&&t>1.08&&t<5.57){
       if(clock>=duty.check){
          duty.check=clock+.41;
          const u=-q.side*(low.w+.281),v=low.d+.067;
          const end={x:low.x+u*q.c+v*q.s,z:low.z+v*q.c-u*q.s,y:low.y+low.h+.76};
          const eye={x:e.x,y:e.y+1.49,z:e.z},dx=end.x-eye.x,dz=end.z-eye.z;
          const distance=hypot(dx,dz,end.y-eye.y);
          duty.clear=reach(eye,end,distance)>=distance-.015&&(!open||open(eye,end));
          if(duty.clear)duty.turn=atan2(dx*q.c-dz*q.s,dx*q.s+dz*q.c)
       }
       const target=duty.clear?smooth((t-1.08)/.68)*(1-smooth((t-4.78)/.79)):0;
       look=target;
       arm=target*smooth((t-1.62)/.65)*(1-smooth((t-3.54)/.79))
    }
    if(!left&&t>2.24&&t<4.69){
       // Only take his eyes off the opening when he can see someone
       // else covering it. A post behind a wall cannot give the all clear.
       const mate=foes.find(o=>o!==e&&o.hp&&!o.alarm&&!o.stun&&!o.signal&&!o.attention&&
          o.street?.duty?.look>.52&&o.street.q.side!==q.side&&!o.street.q.fell&&
          clock-o.street.duty.last<.18&&hypot(o.x-e.x,o.z-e.z)<16);
       if(!mate)duty.mate=null;
       else if(duty.mate!==mate.number||clock>=duty.watcher){
          const a={x:e.x,y:e.y+1.49,z:e.z},b={x:mate.x,y:mate.y+1.48,z:mate.z};
          const dist=hypot(a.x-b.x,a.y-b.y,a.z-b.z);
          duty.mate=mate.number;duty.watcher=clock+.28;
          duty.together=reach(a,b,dist)>=dist-.01&&(!open||open(a,b))
       }
       if(mate&&duty.together)lock=smooth((t-2.24)/.69)*(1-smooth((t-3.83)/.86))
    }
    const adjust=(value,target)=>value+min(3.1*elapsed,max(-3.65*elapsed,target-value));
    duty.look=adjust(duty.look,look);
    duty.arm=adjust(duty.arm,arm);
    duty.lock=adjust(duty.lock,lock)
  }
  function update(e,dt,p,foes,clock,walk,see,open){
    const f=e.street;
    if(!f)return false;
    const {q}=f,dist=hypot(p.x-e.x,p.z-e.z);
    const release=()=>{e.street=null;e.check=e.blocked=0;GardenPatrol.stop(e);return false};
    if(e.flank>0||e.bash||e.stun||dist<4.5||dist>64&&f.opened)return release();
    if(f.opened&&!e.clear&&!e.reload&&(f.hidden+=dt)>.72)return release();
    if(e.clear)f.hidden=0;
    if(f.opened&&e.reload>0&&e.fire<.51){
      if(dist<6.8)return release();
      f.shots++;f.opened=false;f.wait=0;f.returning=true;
      f.shelter=null;f.study=0;f.averted=false
    }
    // Glance towards the firing lane while crossing its lip, whether
    // the traveller is still there or not. Never look through the panel.
    const check=f.moving||f.returning||f.shots&&!f.opened||f.opened&&clock<e.setFeet;
    const side=q.s*cos(e.dir)-q.c*sin(e.dir);
    const lane=f.study>0?max(-.68,min(.68,f.lookFrom)):
      f.shelter?q.side*.19:f.lookAcross?q.side*.52:check&&!e.fire?max(-.57,min(.57,side*.79)):0;
    const glance=GardenPatrol.shelterLook(e,clock,lane),was=f.peekYaw||0;
    f.peekYaw=was+max(-3.18*dt,min(3.18*dt,(glance-was)*(1-Math.exp(-dt*12))));
    if(f.opened)return false;
    e.dist=dist;e.clear=false;e.check=0;
    const toward=(p.x-e.x)*q.s+(p.z-e.z)*q.c;
    if(toward<0&&dist<18)return release();
    const called=e.alertUntil>clock&&clock>=e.answerAt;
    if(f.brake>0){
      f.brake-=dt;GardenPatrol.stop(e);
      e.cover=min(1,e.cover+dt*2.6);return true
    }
    if(!f.shots&&!f.flushed&&!f.moving&&!f.lookAcross&&((dist>f.range&&!called)||(f.wait-=dt)>0)){
      GardenPatrol.stop(e);
      // A man behind a barricade watches the road. Do not track somebody
      // through a wall before the alarm has reached him.
      // On seeing the signal, get ready to leave by his own opening.
      // No reason to unwind, face the wood and turn all over again.
      const saw=f.hearken?.saw;
      const preparing=saw!=null&&saw===e.signalledAt&&e.alertUntil>clock&&
         clock-saw<1.54&&hypot(q.px-e.x,q.pz-e.z)>.32;
      if(preparing)GardenPatrol.face(e,atan2(q.px-e.x,q.pz-e.z),dt,3.14);
      else GardenPatrol.face(e,atan2(q.s,q.c),dt,1.7);
      keepPost(e,clock,open,foes);
      return true
    }
    if(f.returning||e.reload>.53){
      if(f.returning){
        if(walk(e,q.hide.x,q.hide.z,2.04,dt))f.returning=false;
        if(e.blocked>.39)return release()
      }else if(!takeCover(e,f,dt,p,foes,clock,walk,see)){
        GardenPatrol.stop(e);e.reload=max(0,e.reload-dt);
        GardenPatrol.face(e,atan2(q.s,q.c)+q.side*.37,dt,2.3)
      }
      f.moving=false;e.cover=min(1,e.cover+dt*1.9);return true
    }
    // A splinter may have cut a signal short. Spend the balance
    // behind cover. The next aimed volley should not come any sooner.
    if(f.collect>0){
      f.collect=max(0,f.collect-dt);GardenPatrol.stop(e);
      e.cover=min(1,e.cover+dt*2.42);
      GardenPatrol.face(e,atan2(q.s,q.c)+q.side*.61,dt,2.5);
      return true
    }
    if(f.chip&&!f.tried&&!f.moving){
      if(!f.lookAcross&&farEdge(e,q,foes))f.lookAcross=clock+.44;
      if(f.lookAcross>clock){
        GardenPatrol.stop(e);
        e.reload=max(0,e.reload-dt);
        GardenPatrol.face(e,atan2(q.s,q.c)+q.side*.76,dt,2.21);
        return true
      }
      // A companion can walk up between the glance and the first stride.
      if(f.lookAcross)f.other=farEdge(e,q,foes);
      f.lookAcross=0;f.tried=true
    }
    f.moving=true;e.cover=max(0,e.cover-dt*2.2);
    if(e.reload)e.reload=max(0,e.reload-dt);
    if(!walk(e,f.other?.x??q.px,f.other?.z??q.pz,1.85,dt)){
      if(e.blocked>.39)return release();
      return true
    }
    f.moving=false;f.opened=true;e.check=0;e.setFeet=clock+.22;
    // The last stride has spent this frame's movement and turn budget.
    // Preserve its gait. The free file takes over on the next tick.
    return true
  }
  // Probe the same boxes a jumping player would sweep. The low
  // chest, the tall panel and a panel after its rope has fallen have
  // different clearances even though their footprint doesn't change.
  function hurdle(p,yaw){
    const u=sin(yaw),v=-cos(yaw);
    let rise=0;
    for(const frame of frames)for(const b of frame.parts){
      if(abs(p.x-b.x)>3||abs(p.z-b.z)>3)continue;
      for(let k=1;k<=10;k++){
        if(!inside(p.x+u*k*.16,p.z+v*k*.16,.38,b))continue;
        rise=max(rise,b.y+b.h-p.y);
        break
      }
    }
    return rise
  }
  // Classify only a confirmed collision with one of the cover props.
  // The slats update o.h and o.y as they drop, so an open lane stays open.
  function woodAt(hit){return !!frameAt(hit)}
  function lashing(f){return screens.find(s=>s.frame===f)?.seal}
  function frameAt(hit){
    for(const f of frames)for(const o of f.parts){
      if(intersect(hit,hit,o,1,.023)<1)return f
    }
    return false
  }
  function atBoard(p,yaw){
    for(const f of frames){
      if(!f.player)continue;
      const dx=p.x-f.x,dz=p.z-f.z,a=dx*f.c-dz*f.s,b=dx*f.s+dz*f.c;
      if(abs(a)>.94||b<.41||b>2.95||abs(p.y-f.y)>.79)continue;
      if(cos(yaw)*f.c-sin(yaw)*f.s>.25)return true
    }
    return false
  }
  return {set,clear,free,roundEnd,reach,update,root,atBoard,gouge,woodAt,frameAt,lashing,rattle,hurdle,seals,tick,cut,report,place:o=>obstacles.push(o),get frames(){return frames}};
}


// Splinters run along the timber. The near rim catches the light,
// the dark indentation stays small even at arm's length.
function plankScar(T,iron){
  const p=[],c=[],n=24;
  const mix=new T.Color();
  function put(a,b,d,v){
     p.push(...a,...b,...d);
     mix.setHex(v);
     for(let i=0;i<3;i++)c.push(mix.r,mix.g,mix.b)
  }
  function rim(i){
     const phi=2*Math.PI*i/n,x=Math.cos(phi),y=Math.sin(phi);
     const r=1+.13*Math.sin(i*5.4)+.097*Math.cos(i*2.07);
     const knot=iron?.022:.032+.032*Math.pow(x,6);
     return [[.015*x*r,.013*y*r,.0002],[x*knot*r,y*(iron?.018:.028)*r,.002+(.5+.5*Math.sin(i*1.77))*.002]]
  }
  const edge=Array.from({length:n},(_,i)=>rim(i));
  for(let i=0;i<n;i++){
     const [a,b]=edge[i],[u,v]=edge[(i+1)%n];
     const tone=iron?[0xa8a195,0x635749,0x38372c,0x918d7f]:[0xffd390,0x6a381c,0xf3b55c,0xd39a58];
     put([0,0,0],a,u,iron?0x302924:0x281409);
     put(a,b,u,i<n/2?0x492b1c:0x754a2c);
     put(u,b,v,tone[(i*5+Math.floor(i/6))%4])
  }
  if(!iron)for(const s of [-1,1]){
     put([0,0,.001],[s*.031,-s*.005,.003],[s*.072,s*.002,.002],0x492317);
     put([s*.023,s*.008,.001],[s*.065,s*.014,.002],[s*.028,s*.012,.001],0xffcc82)
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  return g
}

// 程序生成、离线可用的三套掩体。使用同一材质与图集，每处只提交一次绘制。
function streetModels(T){
  const {sin,cos,PI,abs,pow}=Math,turn=2*PI;
  let seed=18235;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const page=document.createElement('canvas');page.width=page.height=1024;
  const ctx=page.getContext('2d');
  const line=(x,y,X,Y)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()};
  // 木纤维沿长边铺开。结疤周围纤维绕行，旧漆被细划痕磨掉。
  for(let tile=0;tile<4;tile++){
    ctx.save();ctx.translate(tile%2*512,(tile>>1)*512);ctx.beginPath();ctx.rect(0,0,512,512);ctx.clip();
    ctx.fillStyle=['#c8a784','#b98967','#c5bba5','#d1c8b0'][tile];ctx.fillRect(0,0,512,512);
    if(tile<2){
      const knots=Array.from({length:4},()=>[70+rnd()*366,36+rnd()*440,6+rnd()*13]);
      for(let n=0;n<2450;n++){
        const y=rnd()*525-8,x=rnd()*693-224,w=16+400*rnd()**2;
        ctx.lineWidth=.43+rnd()*2.11;
        ctx.strokeStyle=rnd()<.35?'rgba(255,240,210,.21)':'rgba(44,21,12,.17)';
        ctx.beginPath();
        for(let i=x;i<x+w;i+=7){
          let z=y+sin(.009*i+.11*y)*2.8+sin(.043*i+y*.067)*.91+rnd();
          for(const [a,b,k] of knots){
            const v=(y-b)/k;
            z+=Math.sign(v)*k*.83*Math.exp(-v*v*.67-((i-a)/(k*2.56))**2);
          }
          ctx.lineTo(i,z);
        }
        ctx.stroke();
      }
      for(const [x,y,k] of knots)for(let n=0;n<10;n++){
        ctx.strokeStyle=n%3?'rgba(62,26,12,.46)':'rgba(212,171,130,.63)';
        ctx.lineWidth=1.4;ctx.beginPath();
        ctx.ellipse(x+n*.58,y+.35*sin(n),k*2.1*(n+1)*.1,k*.77*(n+1)*.1,.025,0,turn);ctx.stroke();
      }
    }else if(tile===2){
      for(let k=0;k<31000;k++){
        const v=rnd()*.31+.07;
        ctx.fillStyle=rnd()>.5?'rgba(43,38,36,'+v+')':'rgba(255,252,223,'+v+')';
        ctx.fillRect(rnd()*512,rnd()*512,rnd()*4,rnd()*4);
      }
    }else{
      for(let i=0;i<512;i+=4){
        ctx.strokeStyle='rgba(40,33,23,.45)';ctx.lineWidth=1.22;line(0,i,512,i);line(i,0,i,512);
        ctx.strokeStyle='rgba(255,253,223,.55)';line(0,i+1,512,i+1);line(i+1,0,i+1,512);
      }
    }
    for(let i=0;i<2400;i++){
      const x=512*rnd(),y=512*rnd();
      ctx.strokeStyle=i%7?'rgba(35,23,16,.18)':'rgba(255,236,193,.36)';
      ctx.lineWidth=.4+rnd()*1.7;line(x,y,x+22*rnd()**3,y+rnd()*2.1);
    }
    ctx.restore();
  }
  const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const finish=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.76,metalness:.085});
  const V=(...v)=>new T.Vector3(...v),Y=V(0,1,0);
  const brass=0xf6be61,iron=0x4e4441,tar=0x46322a,oak=0xbb8457,crimson=0xbe4833;
  function build(kind){
    const p=[],n=[],color=[],uv=[];
    function put(g,t,tile,x=0,y=0,z=0,roll=0,pitch=0,yaw=0){
      if(roll)g.rotateZ(roll);if(pitch)g.rotateX(pitch);if(yaw)g.rotateY(yaw);
      g.translate(x,y,z);
      const a=g.attributes.position,b=g.attributes.normal,c=g.attributes.uv;
      const col=new T.Color(t),scale=.68+rnd()*.29,u=.02+rnd()*(.97-scale),v=.02+rnd()*(.97-scale);
      for(let k=0;k<(g.index?.count??a.count);k++){
        const i=g.index?g.index.array[k]:k,h=a.getY(i),tint=.65+.35*Math.min(1,Math.max(0,h*4));
        p.push(a.getX(i),h,a.getZ(i));n.push(b.getX(i),b.getY(i),b.getZ(i));
        uv.push((tile%2+u+scale*c.getX(i))*.5,(1-(tile>>1)+v+scale*c.getY(i))*.5);
        color.push(col.r*tint,col.g*tint,col.b*tint);
      }
      g.dispose();
    }
    const timber=(x,y,z,w,h,d,t=oak,r=0,k=0)=>put(new T.BoxGeometry(w,h,d),t,k,x,y,z,r);
    const band=(x,y,z,w,h,d,t=iron,r=0)=>timber(x,y,z,w,h,d,t,r,2);
    const pin=(x,y,z,r=.013,t=iron)=>put(new T.SphereGeometry(r,7,4).scale(1,1,.57),t,2,x,y,z);
    const rod=(a,b,r,t=iron,tile=2,N=9)=>{
      const p=V(...a),q=V(...b),g=new T.CylinderGeometry(r,r,p.distanceTo(q),N);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,q.clone().sub(p).normalize()));
      put(g,t,tile,...p.lerp(q,.5).toArray());
    };
    function box(x,y,z,w,h,d,k){
      const face=z+d*.5,rows=Math.ceil(h/.17),pitch=h/rows;
      timber(x,y+h*.5,z,w-.02,h-.01,d-.022,tar);
      for(let j=0;j<rows;j++){
        timber(x,y+(j+.5)*pitch,z,w,pitch-.004,d,k?0xeeb582:0xd0a379,rnd()*.003-.0015,j%2);
      }
      for(const sign of [-1,1]){
        timber(x,y+(h-.073)*(.5+.5*sign)+.037,z,w+.012,.071,d+.051,k?0x997148:oak);
        const X=x+sign*(w*.5-.081);
        band(X,y+h*.5,z,.049,h+.012,d+.07,iron);
        for(const Y of [y+.033,y+h*.37,y+h-.033])pin(X,Y,face+.037,.011,0x948675);
      }
      if(w>.8){
        timber(x,y+h*.5,face+.015,Math.hypot(w-.217,h-.193),.083,.029,0xcd9964,(k?-1:1)*Math.atan2(h-.193,w-.217));
        for(let i=0;i<3;i++)rod([x-.032+i*.015,y,face+.042],[x-.032+i*.015,y+h,face+.042],.007,0xdcb781,3,6);
        band(x,y+h*.56,face+.028,.112,.081,.032);
        pin(x,y+h*.56,face+.049,.019,brass);
      }
    }
    function sack(x,y,z,w,h,d,t,roll=0){
      const geo=new T.SphereGeometry(1,26,14);
      const a=geo.attributes.position,bend=(u)=>Math.sign(u)*pow(abs(u),.54);
      for(let i=0;i<a.count;i++){
        const X=bend(a.getX(i)),Y=bend(a.getY(i)),Z=bend(a.getZ(i));
        const fold=.032*sin(19*X+2*Z+2*Y)+.039*sin(17*Z+Y*6)*X*X;
        a.setXYZ(i,X*w,Y*h*(1+fold)+.015*sin(X*4.63),Z*d*(1-.27*X*X+fold));
      }
      geo.computeVertexNormals();put(geo,t,3,x,y,z,roll);
      const edge=Array.from({length:13},(_,j)=>{
        const X=j/6-1;
        return V(x+X*w*.934,y+.014*sin(4*X)+roll*X*w,z+d*(1-.27*X*X-.12*X**8));
      });
      put(new T.TubeGeometry(new T.CatmullRomCurve3(edge),14,.007,5,false),0x907051,3);
    }
    if(kind===3){
      // Four slats hang from one lashing. The rear chest and its iron
      // guide shoes stay put when the front curtain drops into the trough.
      box(0,0,-.179,1.109,.732,.416,0);
      for(const sign of [-1,1]){
        band(sign*.511,.316,.207,.062,.623,.37);
        band(sign*.514,.658,.206,.074,.065,.413);
        timber(sign*.492,.697,-.043,.163,.059,.676,0xb48a5d);
        pin(sign*.513,.613,.402,.023,brass)
      }
      timber(0,.036,.193,1.04,.059,.392,0x725337);
      timber(0,.092,.371,1.119,.134,.073,0x795637);
      rod([-.54,.122,.414],[.54,.122,.414],.013,0xe3bd7e,3)
    }else if(kind===0){
      box(0,0,0,1.074,.759,.688,0);
      box(.008,.769,.021,1.04,.779,.648,1);
      rod([-.47,.776,.387],[.45,.776,.387],.015,0xdeb990,3);
      for(const side of [-1,1]){
        band(side*.448,1.536,.018,.184,.041,.74);
        band(side*.523,1.434,.018,.036,.17,.74);
      }
    }else if(kind===1){
      // A torn-off, lacquered gate leaf, held upright by loose timbers.
      for(let i=0;i<7;i++){
        const X=(i-3)*.144,H=1.57+rnd()*.07;
        timber(X,H/2,.062,H,.139,.173,i%2?0xc54332:0xdf4a31,PI*.5);
      }
      for(const sign of [-1,1]){
        timber(sign*.502,.787,-.013,1.603,.106,.415,0xb03226,PI*.5);
        timber(0,.81+sign*.713,.18,1.02,.128,.082,0x902820);
        timber(sign*.408,.563,-.238,1.197,.132,.128,0x99765a,PI*.5);
        for(let i=0;i<6;i++)pin(sign*.494,.159+i*.253,.193,.026,brass);
      }
      for(let i=0;i<5;i++)for(let j=0;j<5;j++)pin((i-2)*.165,.284+j*.251,.15,.028,brass);
      for(const [y,a] of [[.302,-.11],[1.317,.151]]){
        timber(0,y,.263,1.08,.123,.08,0xbe9564,a,1);
        for(const s of [-1,1])pin(s*.42,y+s*.42*a,.308,.017);
      }
      put(new T.CylinderGeometry(.093,.093,.027,18),brass,2,-.22,.92,.193,0,PI/2);
      pin(-.22,.92,.235,.045,brass);
      put(new T.TorusGeometry(.075,.011,7,24),brass,2,-.22,.851,.247,0,-.145);
      box(.012,.013,-.119,.812,.47,.461,0);
    }else{
      // Cart on its side. Offset the wheel, tyre and spokes from the slatted body.
      for(let i=0;i<10;i++){
        const top=i===9?.12:0;
        timber(0,i*.154+.068,.025,1.07-top,.148,.473,0xb8895b,rnd()*.021-.01,1);
      }
      for(let s of [-1,1]){
        timber(.448*s,.774,.06,1.596,.095,.461,0x963f34,PI*.5);
        for(let y of [.171,.402,1.19,1.447])pin(.441*s,y,.291,.022);
      }
      const x=.014,y=.682,z=.338;
      put(new T.TorusGeometry(.452,.045,7,38),oak,0,x,y,z);
      put(new T.TorusGeometry(.49,.013,7,44),iron,2,x,y,z);
      for(let j=0;j<14;j++){
        const a=j*turn/14;
        rod([x,y,z],[x+.45*sin(a),y+.45*cos(a),z],.017,0xc69158,0,7);
      }
      rod([x,y,.265],[x,y,.407],.084,tar,0,17);
      pin(x,y,.415,.048,brass);
      for(const [h,t] of [[1.262,tar],[1.302,0xe0b67b],[1.333,0xc19053]])rod([-.535,h,.305],[.535,h-.055,.305],.013,t,3);
    }
    if(kind!==1){
      box(-.931,.001,.004,.625,.459,.603,kind===0);
      sack(-.913,.579,.017,.346,.124,.31,0xba976a,.034);
    }else{
      for(let j=0;j<3;j++)sack(-.93,.114+.231*j,.018,.348,.13,.321,j===0?0x957144:0xae987a,.04*sin(4*j));
    }
    // Scuffed iron strips, small fragments and a few impact scars.
    for(let i=0;i<18;i++){
      const x=rnd()*1.78-1.25;
      timber(x,.017+rnd()*.014,.41+rnd()*.083,.039+rnd()*.144,.021,.027,i%3?0xa37952:0x5a4133,.2*rnd()-.1);
    }
    if(kind===0||kind===1)for(let i=0;i<8;i++){
      const x=rnd()*.745-.375,y=.302+rnd()*1.079,z=kind===0?(y<.75?.347:.348):.15;
      pin(x,y,z,.017,0x361708);
    }
    function finishPart(name){
      const g=new T.BufferGeometry();
      for(const [attr,values,size] of [['position',p,3],['normal',n,3],['uv',uv,2],['color',color,3]]){
        g.setAttribute(attr,new T.Float32BufferAttribute(values,size));values.length=0
      }
      const mesh=new T.Mesh(g,finish);mesh.name=name;
      mesh.castShadow=mesh.receiveShadow=true;return mesh
    }
    if(kind!==3)return finishPart(['绑扎运箱','朱漆门扇','倾覆木车'][kind]);
    const screen=new T.Group();screen.name='军需箱 · 垂板';
    screen.add(finishPart('箱体与承槽'));
    for(let i=0;i<4;i++){
      const tone=[0xf0bb73,0xdba665,0xf2c286,0xeab175][i];
      timber(0,0,0,1.107,.203,.097,tone,.004*sin(i*6),i%2);
      timber(.011,.092,.051,1.087,.009,.007,0xe5b879);
      for(const sign of [-1,1]){
        band(sign*.448,0,0,.064,.206,.105);
        for(const y of [-.058,.058])pin(sign*.448,y,.057,.014,brass);
        // The two hemp strands disappear over the back of each slat.
        for(const dx of [-.012,.012])rod([sign*.338+dx,-.105,.052],[sign*.338+dx,.105,.052],
          .011,dx>0?0xfed087:0xc08e51,3);
        for(let j=0;j<3;j++){
          const x=sign*(.137+.259*rnd()),y=rnd()*.173-.09;
          timber(x,y,.05,.052+rnd()*.067,.004,.002,0x795332,rnd()*.11)
        }
      }
      const plank=finishPart('横板 '+(i+1));
      plank.position.set(0,.856+i*.21,.263);screen.add(plank)
    }
    // A vermilion knot, two frayed tails, a brass toggle and a pale cord.
    // Its centre is the exact plane tested by the sight.
    const red=0xff3522,silk=0xff6a3f;
    for(const sign of [-1,1]){
      for(let j=0;j<2;j++)rod([sign*.39,.289+j*.038,-.121],[.023*sign,0,-.056+j*.027],.018,0xffe7ac,3);
      const knots=[[0,0,.026],[.072,.094,.035],[.154,.091,.012],[.183,.037,-.015],[.134,-.022,-.012],[.036,-.016,.014]];
      const loop=new T.CatmullRomCurve3(knots.map(([x,y,z])=>V(sign*x,y,z)));
      put(new T.TubeGeometry(loop,22,.033,8,false),red,2);
      for(let j=0;j<4;j++){
        const t=j*.25;
        timber(sign*(.044+.088*t),-.065-.26*t,.012+.022*sin(j*2),.085,.069,.034,j%2?silk:red,-sign*1.21,2)
      }
    }
    put(new T.CylinderGeometry(.099,.101,.032,16),0xe89833,2,0,0,.042,0,PI/2);
    put(new T.TorusGeometry(.079,.014,6,18),0xffecac,2,0,0,.066);
    pin(0,0,.068,.052,red);
    const cord=finishPart('朱结');
    cord.position.set(0,1.239,.433);screen.add(cord);return screen;
  }
  return [0,1,2,3].map(build);
}
