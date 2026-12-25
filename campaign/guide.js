// Route directions in world metres. Rejoin the surveyed path without snapping the player's position.
function makeGardenGuide(nav,streets,path,openRoad=false) {
 const {min,max,hypot,atan2,abs,sin,cos,round,ceil}=Math;
 let step=-1,via=[],lastX=Infinity,lastZ=Infinity,age=0,search=null,failed=false,lastRetry=0,chosen=null;
 const length=(p,q)=>hypot(q[0]-p[0],q[1]-p[1]);
 const turn=(p,q)=>atan2(q[0]-p[0],p[1]-q[1]);
 const norm=a=>atan2(sin(a),cos(a));
 const clamp=(a,l,h)=>min(h,max(l,a));
 function clear(a,b,y,tight=false){
   // Verify the same collision radius and step height as movement, including temporary barricades.
   const dx=b[0]-a[0],dz=b[1]-a[1],n=max(1,ceil(hypot(dx,dz)/(tight?.095:.205)));
   // Near a corner even the first 9.5 cm sample can be beyond
   // the jamb. Test the start of the step at walking speed too.
   if(tight&&n>1)for(let i=1;i<5;i++){
     const x=a[0]+dx*i/(n*5),z=a[1]+dz*i/(n*5);
     if(!nav.clear(x,z,y,.4)||!streets.free(x,z,.38))return false
   }
   for(let i=1;i<=n;i++){
     const x=a[0]+dx*i/n,z=a[1]+dz*i/n;
     if(!nav.clear(x,z,y,.4)||!streets.free(x,z,.38))return false;
     y=nav.floor(x,z,y);
   }
   return true;
 }
 function projection(p,a,b){
   const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
   return [a[0]+dx*t,a[1]+dz*t]
 }
 function reset(){chosen=null;step=-1;via=[];age=lastRetry=0;search=null;failed=false;lastX=lastZ=Infinity}
 // A player can leave through a side gate or run past a corner while fighting.
 // Look at the measured road ahead, not just the distance to the missed pin.
 // Only a local bend may be cut. A longer rejoin still requires the player to
 // be on the downstream road, and the current objective is always a hard stop.
 function rejoin(here,y,i,limit,off){
   const toPin=length(here,path[i]),nearTurn=toPin<=13;
   let walked=0,best=i;
   for(let j=i+1;j<=limit;j++){
     const start=path[j-1],end=path[j],segment=length(start,end);
     const foot=projection(here,start,end),gap=length(here,foot),direct=length(here,end);
     const ahead=walked+length(start,foot);
     walked+=segment;
     const onRoad=gap<=min(6,off*.82)&&direct<=segment+.45;
     const local=nearTurn&&ahead<=16&&gap<=min(9,off*1.6)&&direct<=42&&toPin+walked-direct>2;
     if((onRoad||local)&&clear(here,end,y,true))best=j
   }
   return best
 }
 // Limit each pass so pathfinding cannot stall shooting on a slow frame.
 function planner(from,base,goal,y0,fine){
   // Long crossings to a landmark can use wider strides in the open,
   // with the same close checks at each edge as a final walking route.
   const cell=fine?.42:openRoad&&length(from,goal)>22?1.18:.84,heap=[],seen=new Map,offsets=[[1,0],[0,-1],[-1,0],[0,1],[1,1],[1,-1],[-1,-1],[-1,1]];
   let count=0;
   function push(n){
     let i=heap.length;
     while(i>0){let j=(i-1)>>1;if(heap[j].score<=n.score)break;heap[i]=heap[j];i=j}
     heap[i]=n;
   }
   function pop(){
     const v=heap[0],b=heap.pop();let i=0;
     while(2*i+1<heap.length){let j=2*i+1;if(j+1<heap.length&&heap[j+1].score<heap[j].score)j++;
       if(b.score<=heap[j].score)break;heap[i]=heap[j];i=j}
     if(heap.length)heap[i]=b;
     return v
   }
   const a=projection(from,base,goal),candidates=[goal];
   const gap=length(a,goal);
   if(gap>6&&clear(a,goal,nav.floor(...a),true))candidates.push(a);
   // Charge the remaining road as well. A small preference for a surveyed
   // stretch must not send a rider to the wrong end of a long wall.
   const score=p=>min(...candidates.map(q=>length(p,q)+.88*length(q,goal)));
   push({v:from,g:0,x:0,z:0,y:y0,key:0,score:score(from)});seen.set(0,0);
   function output(n,dest){
     const route=[dest];
     for(let p=n;p.parent;p=p.parent)route.push(p.v);
     const compact=[];let v=from,y=y0;
     while(route.length){
       let k=0;
       while(k<route.length-1&&!clear(v,route[k],y,true))k++;
       if(!clear(v,route[k],y,true))return null;
       v=route[k];compact.push(v);y=nav.floor(...v);route.length=k;
     }
     if(dest===goal)compact.pop();
     return compact
   }
   return {from,fine,next(){
     const stop=performance.now()+1.7;
     for(let i=0;i<65&&performance.now()<stop;i++){
       if(!heap.length||count>14500)return false;
       let n=pop();
       if(seen.get(n.key)<n.g)continue;
       count++;
       for(let q of candidates){
         const d=length(n.v,q);
         if((d<2.1||count%11===1&&d<35)&&clear(n.v,q,n.y,true)){
           const route=output(n,q);
           if(route)return route
         }
       }
       for(const [dx,dz] of offsets){
         let x=n.x+dx,z=n.z+dz,key=x*100000+z,g=n.g+cell*(dx&&dz?Math.SQRT2:1);
         if((seen.get(key)??Infinity)<=g+1e-5)continue;
         let v=[from[0]+x*cell,from[1]+z*cell];
         // A loose pass can slip through a corner which output() rejects.
         // Once that shortcut owns a cell, every route through it is lost.
         if(!clear(n.v,v,n.y,true))continue;
         seen.set(key,g);push({x,z,key,v,g,parent:n,y:nav.floor(...v,n.y),score:g+score(v)*1.32});
       }
     }
     return null
   }}
 }
 function update(p,i,limit,dt,blocked,air,door=null){
   if(i!==step){reset();step=i}
   if(air)return i;
   const here=[p.x,p.z],gap=hypot(p.x-lastX,p.z-lastZ);
   age+=dt;lastRetry+=dt;
   // Keep a chosen entrance until the inside step. If a shoulder
   // touches the jamb, sidestep first, without sending the player out
   // to the road on the other side of the wall.
   if(door){
     if(chosen===door&&gap<.1&&blocked<.12&&age<.22&&length(here,via[0])>.14)return i;
     const lane=door.approach,centre=[door.x,p.z];
     let entry=null;
     for(let k=lane.length-1;k>=0;k--){
       const mark=lane[k];
       if(mark[1]>=p.z-.04||length(here,mark)<.1||!clear(here,mark,p.y,true))continue;
       const leg=length(here,mark);
       if(leg>4&&!clear(here,[p.x+4*(mark[0]-p.x)/leg,p.z+4*(mark[1]-p.z)/leg],p.y,true))continue;
       if(k<lane.length-1&&!clear(mark,lane[k+1],nav.floor(...mark,p.y),true))continue;
       entry=lane.slice(k);break
     }
     if(!entry&&length(here,centre)>.06&&clear(here,centre,p.y,true)){
       const k=lane.findIndex(q=>q[1]<p.z-.15);
       if(k>=0&&clear(centre,lane[k],nav.floor(...centre,p.y),true))
         entry=[centre,...lane.slice(k)]
     }
     if(entry){
       via=entry;chosen=door;search=null;failed=false;
       lastX=p.x;lastZ=p.z;age=0;return i
     }
   }
   if(chosen){chosen=null;via=[];lastX=Infinity}
   // A short sideways step may be the only clear turn past a jamb.
   // Keep it until the exit is walkable from the actual shoulder position.
   while(via.length){
     const d=length(here,via[0]);
     if(d>=.085||d>.001&&!clear(here,via[1]||path[i],p.y,true))break;
     via.shift()
   }
   if(search&&length(here,search.from)>.56){search=null;lastX=Infinity}
   if(search){
      const answer=search.next();
      if(answer===false&&!search.fine){search=planner(here,path[i-1],path[i],p.y,true)}
      else if(answer!==null){
        via=answer||[];
        // The old marker is a last resort for narrow entrances that neither
        // search grid could resolve, not the default way back to the road.
        if(answer===false){
          const base=path[i-1];
          if(length(here,base)>.2&&clear(here,base,p.y,true)&&clear(base,path[i],nav.floor(...base),true))via=[base]
        }
        failed=answer===false&&!via.length;lastRetry=0;search=null;lastX=p.x;lastZ=p.z
      }
      return i;
   }
   if(failed&&gap<.42&&lastRetry<3)return i;
   if((gap<.02&&!failed||gap<.82&&age<.23)&&blocked<.16)return i;
   age=0;lastX=p.x;lastZ=p.z;failed=false;
   const goal=path[i],base=path[i-1],off=length(here,projection(here,base,goal)),tight=blocked>.15;
   // A detour can rejoin any reachable later segment of this objective, never another objective.
   if(off>1.95||tight){
     const j=rejoin(here,p.y,i,limit,off);
     if(j>i){reset();step=j;return j}
   }
   if(via.length&&!tight){
     // After a manual flank or vault the old turn may be behind the player.
     // Resume at the furthest reachable point of this same detour.
     if(clear(here,goal,p.y,true)){via=[];return i}
     for(let k=via.length-1;k>=0;k--)if(clear(here,via[k],p.y,true)){
       if(k)via.splice(0,k);
       return i
     }
     via=[];
   }
   if(!tight&&off<.1&&gap<1&&length(here,goal)>1)return i;
   const jamb=off<1.2&&length(here,goal)<9;
   if(clear(here,goal,p.y,tight||jamb)){via=[];return i}
   via=[];
   let cross=projection(here,base,goal);
   // Gate jambs can catch a shoulder only a few centimetres off the surveyed
   // line. Aim a short stride ahead on that line before trying a grid detour.
   const left=length(cross,goal);
   // Prefer a reachable point along the exit to one directly at our
   // feet. Check both halves, including the far jamb and any barricade.
   if(off<1.48&&left>.38){
     // Avoid a purely sideways nudge across a doorway. A small but
     // walkable diagonal carries a normal stride into the opening
     // instead of past the far side of it.
     for(const lead of [1.48,.93,.56,.29]){
       if(lead>=left-.04)continue;
       const ahead=[cross[0]+lead*(goal[0]-cross[0])/left,cross[1]+lead*(goal[1]-cross[1])/left];
       if(clear(here,ahead,p.y,true)&&clear(ahead,goal,nav.floor(...ahead),true)){
         via=[ahead];return i
       }
     }
   }
   if(off<=.2&&left>.3){
     cross=[cross[0]+.3*(goal[0]-cross[0])/left,cross[1]+.3*(goal[1]-cross[1])/left]
   }
   if(length(here,cross)>.2&&clear(here,cross,p.y,true)&&clear(cross,goal,nav.floor(...cross),true)){
     via=[cross];return i
   }
   search=planner(here,base,goal,p.y,tight);return i
 }
 function points(i,end){return [...(step===i?via:[]),...path.slice(i,end+1)]}
 // One short look along the ground. Accept only the next traversable
 // segment, including any detour around a column. Never turn the camera.
 function readGround(p,yaw,i,task,signs){
   if(failed)return '脚下没路了。往回退两步。';
   if(search)return '慢些，看看哪儿能过去。';
   const here=[p.x,p.z],around=step===i&&via.length>0;
   const next=around?via[0]:path[i],d=length(here,next);
   if(d<.001)return '就在脚边。低头看看。';
   const reach=min(1,4/d);
   const tip=[here[0]+(next[0]-here[0])*reach,here[1]+(next[1]-here[1])*reach];
   if(!clear(here,tip,p.y,true))return '前头过不去。往后退半步。';
   let name='';
   if(!around){
     const dx=next[0]-p.x,dz=next[1]-p.z;
     let nearest=13;
     for(const sign of signs){
       if(sign.i!==i)continue;
       const x=sign.at[0]-p.x,z=sign.at[1]-p.z,r=hypot(x,z);
       // A sidestep can put a footprint on the far side of a wall.
       if(r<.48||r>=nearest||x*dx+z*dz<.99*r*d)continue;
       if(!clear(here,sign.at,p.y,true))continue;
       name=sign.kind;nearest=r
     }
   }
   const a=norm(turn(here,next)-yaw),angle=abs(a),side=a<0?'左':'右';
   const way=angle>2.72?'回过身':angle>1.93?side+'后方':angle>1.1?'往'+side:
     angle>.43?side+'前方':angle>.115?'偏'+side+'一点':'正前方';
   const gate=chosen&&(abs(next[1]-p.z)<.05?'挪到小门中间就停。':'从小门正中进院。');
   const hint=around?(gate||'先绕过这一处。'):name?(task.arc===0?'逆着':'顺着')+name+'走。':
     i===task.i&&d<4?'找找'+task.name+'。':'再往前走几步。';
   return way+'　'+hint
 }
 function info(p,yaw,i,task,foes){
    let v=[p.x,p.z],distance=0,arrow=0,previous=null,first=null,corner=null;
    const trail=points(i,task.i);
    for(const q of trail){
      const d=length(v,q);if(d<.06&&!(q===via[0]&&d>.001))continue;
      const bearing=turn(v,q);
      if(previous===null){arrow=norm(bearing-yaw);first=bearing}
      // A shallow turn through a gate is easy to miss from the saddle.
      else if(!corner&&abs(norm(bearing-first))>(distance<=13?.39:.57))corner={dist:distance,angle:norm(bearing-first)};
      previous=bearing;distance+=d;v=q;
    }
    const sign=a=>abs(a)>2.54?'回转':a<0?'左转':'右转';
    const range=d=>max(1,round(d))+' 米';
    let cue=distance<3.2?'到达目标':abs(arrow)>.65?sign(arrow):corner&&corner.dist<30?range(corner.dist)+'后'+sign(corner.angle):corner?'直行 '+range(corner.dist):'直行';
    if(search)cue='正在找路';else if(failed)cue='前路受阻 · 换个位置';
    const bend=!search&&!failed&&corner&&corner.dist<=15?
      (corner.dist<.73?'半步后':range(corner.dist)+'后')+sign(corner.angle):'';
    return {trail,arrow,distance,cue,bend,detour:!!via.length,waiting:!!search||failed,contacts:foes.filter(e=>e.hp>0&&e.clear&&e.alarm&&e.dist<48).map(e=>[e.x,e.z])}
 }
 function beyond(i,limit){
   if(step===i&&via.length)return via[1]||path[i];
   return i<limit?path[i+1]:null
 }
 // The atlas has a one metre survey. When that grid misses a narrow
 // sill, walk a small, finer search through real scenery from the same
 // feet. Never discard an unfinished search as a line through the wall.
 function* threshold(p,to){
   const here=[p.x,p.z];
   for(const fine of [false,true]){
     const job=planner(here,to,to,p.y,fine);
     for(let i=0;i<170;i++){
       const route=job.next();
       if(route===false)break;
       if(route)return [here,...route,to];
       yield
     }
   }
   return null
 }
 return {reset,update,info,points,readGround,beyond,threshold,get waiting(){return !!search||failed},target(i){return step===i&&via.length?via[0]:path[i]}}
}

// Keep the part of a footstep that runs along a stone edge. At a
// rounded end of a bridge even a very shallow angle can fail both
// axis tests. Look one shoe ahead, never at the route or the camera.
function alongGardenEdge(p,dx,dz,room,move){
 const {abs,hypot,cos,sin}=Math;
 const len=hypot(dx,dz);
 if(len<.0001)return false;
 // On a straight stretch keep an ordinary slide along the wall.
 if(abs(dx)>.72*len&&room(p.x+dx,p.z)&&room(p.x+Math.sign(dx)*.136,p.z)||
    abs(dz)>.72*len&&room(p.x,p.z+dz)&&room(p.x,p.z+Math.sign(dz)*.136))return false;
 const forward=dx/len,across=dz/len;
 for(const angle of [.106,.207,.33,.469,.603,.742,.892,1.028]){
    const c=cos(angle),s=sin(angle),step=len*c;
    function fits(side){
       const u=c*forward-side*s*across,v=c*across+side*s*forward;
       if(!room(p.x+u*.143,p.z+v*.143)||!room(p.x+u*.084,p.z+v*.084)||
          !room(p.x+u*.041,p.z+v*.041)||!room(p.x+u*step,p.z+v*step))return;
       return [p.x+u*step,p.z+v*step]
    }
    const left=fits(-1),right=fits(1);
    // A post dead ahead does not pick a side for the player.
    if(left&&right)break;
    if(left||right)return move(...(left||right))
 }
 // A stone foot of a post can stand just two centimetres proud
 // of the railing. Once a shoe is in that inside corner there is
 // no diagonal first step. Draw it clear along the free axis,
 // only where the same straight run is clear beyond the lip.
 const east=abs(dx)>abs(dz),lead=east?dx:dz;
 if(abs(lead)<.792*len)return false;
 const sign=Math.sign(lead);
 const place=(run,side)=>east?[p.x+sign*run,p.z+side]:[p.x+side,p.z+sign*run];
 if(room(...place(abs(lead),0)))return false;
 const clear=(side)=>room(...place(0,side))&&room(...place(.039,side))&&
    room(...place(.091,side))&&room(...place(.161,side))&&room(...place(.212,side));
 const a=clear(-.059),b=clear(.059);
 if(a===b)return false;
 const target=place(0,(a?-1:1)*Math.min(.032,len*.71));
 return room(...target)&&move(...target)
}
