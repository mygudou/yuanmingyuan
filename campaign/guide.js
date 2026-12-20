// Route directions in world metres. Rejoin the surveyed path without snapping the player's position.
function makeGardenGuide(nav,streets,path) {
 const {min,max,hypot,atan2,abs,sin,cos,round,ceil}=Math;
 let step=-1,via=[],lastX=Infinity,lastZ=Infinity,age=0,search=null,failed=false,lastRetry=0;
 const length=(p,q)=>hypot(q[0]-p[0],q[1]-p[1]);
 const turn=(p,q)=>atan2(q[0]-p[0],p[1]-q[1]);
 const norm=a=>atan2(sin(a),cos(a));
 const clamp=(a,l,h)=>min(h,max(l,a));
 function clear(a,b,y,tight=false){
   // Verify the same collision radius and step height as movement, including temporary barricades.
   const dx=b[0]-a[0],dz=b[1]-a[1],n=max(1,ceil(hypot(dx,dz)/(tight?.095:.205)));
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
 function reset(){step=-1;via=[];age=lastRetry=0;search=null;failed=false;lastX=lastZ=Infinity}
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
   const cell=fine?.42:.84,heap=[],seen=new Map,offsets=[[1,0],[0,-1],[-1,0],[0,1],[1,1],[1,-1],[-1,-1],[-1,1]];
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
   if(gap>6&&clear(a,goal,nav.floor(...a)))candidates.push(a);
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
         if(!clear(n.v,v,n.y,fine))continue;
         seen.set(key,g);push({x,z,key,v,g,parent:n,y:nav.floor(...v,n.y),score:g+score(v)*1.32});
       }
     }
     return null
   }}
 }
 function update(p,i,limit,dt,blocked,air){
   if(i!==step){reset();step=i}
   if(air)return i;
   const here=[p.x,p.z],gap=hypot(p.x-lastX,p.z-lastZ);
   age+=dt;lastRetry+=dt;
   while(via.length&&length(here,via[0])<.085)via.shift();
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
   if(clear(here,goal,p.y,tight)){via=[];return i}
   via=[];
   let cross=projection(here,base,goal);
   // Gate jambs can catch a shoulder only a few centimetres off the surveyed
   // line. Aim a short stride ahead on that line before trying a grid detour.
   const left=length(cross,goal);
   if(off<=.2&&left>.3){
     cross=[cross[0]+.3*(goal[0]-cross[0])/left,cross[1]+.3*(goal[1]-cross[1])/left]
   }
   if(length(here,cross)>.2&&clear(here,cross,p.y,true)&&clear(cross,goal,nav.floor(...cross),true)){
     via=[cross];return i
   }
   search=planner(here,base,goal,p.y,tight);return i
 }
 function points(i,end){return [...(step===i?via:[]),...path.slice(i,end+1)]}
 function info(p,yaw,i,task,foes,stopped,cruise){
    let v=[p.x,p.z],distance=0,arrow=0,previous=null,first=null,corner=null;
    const trail=points(i,task.i);
    for(const q of trail){
      const d=length(v,q);if(d<.06)continue;
      const bearing=turn(v,q);
      if(previous===null){arrow=norm(bearing-yaw);first=bearing}
      else if(!corner&&abs(norm(bearing-first))>.57)corner={dist:distance,angle:norm(bearing-first)};
      previous=bearing;distance+=d;v=q;
    }
    const sign=a=>abs(a)>2.54?'回转':a<0?'左转':'右转';
    const range=d=>max(1,round(d))+' 米';
    let cue=distance<3.2?'到达目标':abs(arrow)>.65?sign(arrow):corner&&corner.dist<30?range(corner.dist)+'后'+sign(corner.angle):corner?'直行 '+range(corner.dist):'直行';
    if(search)cue='正在找路';else if(failed)cue='前路受阻 · 换个位置';else if(stopped)cue='交火中 · 循路暂停';
    return {trail,arrow,distance,cue,cruise,detour:!!via.length,waiting:!!search||failed,contacts:foes.filter(e=>e.hp>0&&e.clear&&e.alarm&&e.dist<48).map(e=>[e.x,e.z])}
 }
 return {reset,update,info,points,get waiting(){return !!search||failed},target(i){return step===i&&via.length?via[0]:path[i]}}
}
