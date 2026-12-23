// A hand-placed mark is an intention, never an instruction to move or a
// campaign checkpoint. Only decode the survey on the first request.
function makeGardenCartography(nav,streets,plan,survey=GardenSurvey){
 const {min,max,abs,hypot,round,floor}=Math;
 const {w,h}=survey,size=w*h,step=[1,w+1,w,w-1,-1,-w-1,-w,1-w];
 let field=null,cost=null,epoch=0,shore=[],serial=0;
 function ready(){
   if(field)return;
   const source=atob(survey.paths),g=new Uint8Array(size);
   let i=0,c=0;
   while(i<source.length){
     const v=source.charCodeAt(i++);
     let n=(v>>5)+1;
     if(n===8){
       let add,shift=0;
       do{
         if(i===source.length||shift>21)throw Error('舆图未读完');
         add=source.charCodeAt(i++);
         n+=(add&127)<<shift;shift+=7
       }while(add&128)
     }
     g.fill(v&31,c,c+n);c+=n
   }
   if(c!==size)throw Error('舆图残缺');
   field=g
 }
 const point=i=>[i%w,floor(i/w)];
 const links=i=>(field[i]&15)|((field[i-1]&1)<<4)|((field[i-w-1]&2)<<4)|
   ((field[i-w]&4)<<4)|((field[i-w+1]&8)<<4);
 function component(origin){
   if(field[origin]&16)return 16;
   if(field[origin]&32)return 32;
   for(const i of shore)field[i]&=~32;
   shore=[origin];field[origin]|=32;
   for(let k=0;k<shore.length;k++){
     const i=shore[k],mask=links(i);
     for(let d=0;d<8;d++)if(mask&(1<<d)){
       const j=i+step[d];
       if(!(field[j]&32)){field[j]|=32;shore.push(j)}
     }
   }
   return 32
 }
 // Visit rings rather than sorting a lake's worth of land points. Test
 // only actual candidates against the current roadblocks and field props.
 function nearest(x,z,r,ok){
   const cx=round(x),cz=round(z);
   let best=(r+.01)**2,pick=-1;
   function test(u,v){
     if(u<1||v<1||u>=w-1||v>=h-1)return;
     const d=(u-x)**2+(v-z)**2;
     if(d>=best)return;
     const i=v*w+u;
     if(ok(i,u,v)){best=d;pick=i}
   }
   test(cx,cz);
   for(let l=1;l<=r&&(l-.5)**2<=best;l++){
     for(let i=cx-l;i<=cx+l;i++){
       test(i,cz-l);test(i,cz+l)
     }
     for(let i=cz-l+1;i<cz+l;i++){
       test(cx-l,i);test(cx+l,i)
     }
   }
   return pick
 }
 const free=(x,z)=>streets.free(x,z,.4);
 function entry(p){
   return nearest(p.x,p.z,10,(i,x,z)=>links(i)&&free(x,z)&&nav.line(p.x,p.z,x,z,.4,p.y))
 }
 // Costs, predecessors and visit stamps share one word. Use the octile
 // distance with a small preference for progress on long, open stretches.
 function* search(origin,goal){
   if(!cost)cost=new Uint32Array(size);
   if(++epoch>255){cost.fill(0);epoch=1}
   const token=++serial,stamp=epoch<<24,heap=[],gx=goal%w,gz=floor(goal/w);
   const weight=abs(gx-origin%w)+abs(gz-floor(origin/w))>350?1.35:1.13;
   function push(i,g,d){
     cost[i]=stamp|(g<<4)|d;
     const dx=abs(i%w-gx),dz=abs(floor(i/w)-gz);
     const score=g+round((10*max(dx,dz)+4*min(dx,dz))*weight);
     const item=score*size+i;
     let k=heap.length;
     while(k){
       const parent=(k-1)>>1;
       if(heap[parent]<=item)break;
       heap[k]=heap[parent];k=parent
     }
     heap[k]=item
   }
   function pop(){
     const top=heap[0],last=heap.pop();
     if(heap.length){
       let k=0;
       while(k*2+1<heap.length){
         let child=k*2+1;
         if(child+1<heap.length&&heap[child+1]<heap[child])child++;
         if(heap[child]>=last)break;
         heap[k]=heap[child];k=child
       }
       heap[k]=last
     }
     return top%size
   }
   push(origin,1,0);
   let visits=0;
   while(heap.length){
     if(++visits%1024===0){
       yield;
       if(token!==serial)return null
     }
     const i=pop(),v=cost[i];
     if(v&8)continue;
     if(i===goal){
       const route=[point(i)];
       for(let j=i;j!==origin;){
         j-=step[cost[j]&7];route.push(point(j))
       }
       return route.reverse()
     }
     cost[i]=v|8;
     const mask=links(i),g=(v>>>4)&0xfffff;
     for(let d=0;d<8;d++)if(mask&(1<<d)){
       const j=i+step[d],before=cost[j],next=g+(d&1?14:10);
       if((before>>>24)===epoch&&((before&8)||((before>>>4)&0xfffff)<=next))continue;
       // A cart being used as cover does not appear on the old survey.
       // Do not give the local guide an intermediate goal inside it.
       const x=j%w,z=floor(j/w);
       if(!free(x,z)||!free((x+i%w)*.5,(z+floor(i/w))*.5))continue;
       push(j,next,d)
     }
   }
   return null
 }
 function direct(a,b,height){
   const dx=b[0]-a[0],dz=b[1]-a[1],length=hypot(dx,dz),n=Math.ceil(length/.071);
   const sideX=dz*.092/length,sideZ=-dx*.092/length;
   if(n>70&&!nav.line(a[0],a[1],b[0],b[1],.446,height))return false;
   // A correct line at 7 cm can still scale two narrow risers in one
   // stride. The player takes steps up to 10.5 cm, at any starting phase.
   let prior=height;
   for(let i=1;i<=n;i++){
     const x=a[0]+dx*i/n,z=a[1]+dz*i/n;
     if(!nav.clear(x,z,height,.446)||!free(x,z))return false;
     const next=nav.floor(x,z,height);
     if(next<-.55||abs(next-height)>.40||abs(next-prior)>.42)return false;
     // Do not cut diagonally over a raised corner. The centre line alone
     // can miss the top face of a stair between consecutive samples.
     if(i%2&&length>1.45&&(abs(nav.floor(x+sideX,z+sideZ,height)-height)>.39||
        abs(nav.floor(x-sideX,z-sideZ,height)-height)>.39))return false;
     prior=height;height=next
   }
   return true
 }
 function* simplify(p,steps){
   const path=[[p.x,p.z]];
   let height=p.y;
   // Keep a waypoint at each bottleneck. A temporary barricade can cut
   // the survey. The local guide will check and route around it in play.
   for(let i=0;i<steps.length;){
     if(i)yield;
     const a=path[path.length-1];
     let look=min(i+31,steps.length-1);
     while(look>i&&!direct(a,steps[look],height))look=i+((look-i)>>1);
     const b=steps[look];
     if(hypot(a[0]-b[0],a[1]-b[1])>.02)path.push(b);
     height=nav.floor(b[0],b[1]);
     i=look+1
   }
   if(path.length===1)path.push(steps[steps.length-1]);
   return path
 }
 function* planPath(p,x,z){
   if(!Number.isFinite(x)||!Number.isFinite(z)||x<0||z<0||x>=w||z>=h)return null;
   ready();
   let origin=entry(p);
   if(origin<0)return null;
   const part=component(origin);
   let goal=nearest(x,z,390,(i,a,b)=>(field[i]&part)&&free(a,b));
   if(goal<0)return null;
   let path,approach;
   const [gx,gz]=point(goal),gap=hypot(x-gx,z-gz);
   if(gap>2.65){
     const next=nearest(x,z,Math.min(390,Math.ceil(gap)),(i,a,b)=>links(i)&&free(a,b));
     if(next>=0){
       const to=point(next);
       if(hypot(x-to[0],z-to[1])+.9<gap){
         const local=makeGardenGuide(nav,streets,[],true);
         if(hypot(to[0]-p.x,to[1]-p.z)<48){
           path=yield* local.threshold(p,to);
           if(path)goal=next
         }
         // A service courtyard can be isolated only on paper. Join
         // it to the main survey through its door before a long walk.
         if(!path&&part===32&&(field[next]&16)){
           const door=nearest(p.x,p.z,21,(i,a,b)=>(field[i]&16)&&links(i)&&free(a,b));
           if(door>=0){
             approach=yield* local.threshold(p,point(door));
             if(approach){origin=door;goal=next}
           }
         }
       }
     }
   }
   if(!path){
     const steps=yield* search(origin,goal);
     if(!steps)return null;
     const [a,b]=steps[0];
     path=yield* simplify(approach?{x:a,z:b,y:nav.floor(a,b)}:p,steps);
     if(approach)path=approach.slice(0,-1).concat(path)
   }
   const [u,v]=point(goal);
   let distance=0;
   for(let i=1;i<path.length;i++)distance+=hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
   return {x:u,z:v,requested:[x,z],path,gap:hypot(x-u,z-v),distance}
 }
 const mainViews=['圆明园大宫门','正大光明','福海','九洲清晏','万方安和','绮春园宫门','远瀛观','含经堂','文源阁','狮子林','海晏堂','正觉寺','长春园宫门','同乐园','三潭印月','黄花阵','舍卫城','后湖','前湖','大水法','转湘帆','海岳开襟'];
 const sites=plan.sites.filter(q=>Number.isFinite(q.px)&&Number.isFinite(q.py))
   .map(({name,px,py,garden,kind,forty,aliases=[]})=>({name,px,py,garden,kind,forty,aliases,key:mainViews.includes(name)}))
   .sort((a,b)=>(b.key-a.key)||(a.key?mainViews.indexOf(a.name)-mainViews.indexOf(b.name):0));
 function nearby(x,z,r=24){
   let pick=null;
   for(const q of sites){
     const d=hypot(x-q.px,z-q.py);
     if(d>=r)continue;r=d;pick=q
   }
   return pick
 }
 function mainland(p){
   ready();
   const i=entry(p);
   return i>=0&&component(i)===16
 }
 return {planPath,nearby,sites,mainland}
}

// The short-range controller continues to read doors, corners and crates
// from the current scene. Following a pin never advances the story path.
function makeGardenTrail(nav,streets,path,plan){
 const story=makeGardenFork(nav,streets,path),chart=makeGardenCartography(nav,streets,plan);
 const {hypot}=Math;
 let run=null,finish=null,pending=null,free=false;
 function* preview(p,x,z,name,visit){
   // A pause may interrupt the return search. A preview temporarily
   // borrows its grid, so restore the pending walk on resume even if the
   // preview was cancelled part way through.
   if(pending)pending.restart=true;
   const route=yield* chart.planPath({...p},x,z);
   if(!route)return null;
   const site=name&&chart.sites.filter(q=>q.name===name)
     .sort((a,b)=>hypot(x-a.px,z-a.py)-hypot(x-b.px,z-b.py))[0];
   const landmark=site||visit||chart.nearby(x,z,22);
   const edge=route.gap>5;
   const twins=landmark&&chart.sites.some(q=>q!==landmark&&q.name===landmark.name);
   const title=landmark?(twins?landmark.garden+' · ':'')+landmark.name+(edge?'附近':''):'舆图落点';
   return {...route,id:'pin',name:title,site:landmark?.name||'',edge,place:landmark?.garden||'三园'}
 }
 function start(route,back=false){
   pending=null;
   const local=makeGardenGuide(nav,streets,route.path,true);
   run={local,route,i:1,last:route.path.length-1,back,
     goal:{...route,i:route.path.length-1},wait:0,age:0};
   story.reset()
 }
 // In a distant garden, restoring the old marker may require a bridge
 // several courtyards away. Rebuild the walk to it, without teleporting.
 function cancel(p,index){
   if(run)rejoin(p,index)
 }
 // A boat can land far off the old path. Start a fresh walk at the
 // actual shore without changing the next story checkpoint.
 function rejoin(p,index,pier=null){
   run=pending=null;story.reset();
   if(pier){
     const point=[pier.x,pier.z];
     if(hypot(p.x-pier.x,p.z-pier.z)>2.5)pending={job:chart.planPath({...p},...point),point,index,pier};
     return
   }
   if(free)return;
   const point=story.target(index);
   if(!point||hypot(p.x-point[0],p.z-point[1])<32)return;
   pending={job:chart.planPath({...p},...point),point,index}
 }
 // The two travelers can share a survey, but not the visit stamps
 // of a search. Let a map preview or the rider's route finish first.
 function* bankRoad(horse,shore){
   for(let attempt=0;attempt<3;attempt++){
     while(pending)yield;
     const result=yield* chart.planPath({...horse},shore.x,shore.z);
     if(result?.gap<4.5)return result.path;
     yield
   }
   return null
 }
 // Follow the person who is actually carrying the shoe. The horse and
 // the story may already have a search in flight, so use the same queue.
 function follow(p,index,x,z,landed){
   if(!run||run.back||pending)return;
   const r=run.route;
   if(r.shoe!=='runner')return;
   if(landed){
     r.name=r.site='御河鞋摊';r.shoe='father'
   }
   const previous=r.requested;
   const near=hypot(p.x-r.x,p.z-r.z);
   if(!landed&&hypot(previous[0]-x,previous[1]-z)<Math.max(.96,Math.min(26,near*.31)))return;
   pending={job:chart.planPath({...p},x,z),previous:run,index,destination:[x,z]}
 }
 function resolve(p,i){
   if(pending.index!==i){pending=null;return}
   if(pending.restart){
     pending.restart=false;
     pending.job=chart.planPath({...p},...(pending.destination||pending.previous?.route.requested||pending.point))
   }
   const end=performance.now()+2;
   do{
     const step=pending.job.next();
     if(!step.done)continue;
     const {previous,pier}=pending;
     pending=null;
     if(!step.value){
       // A dynamic obstruction can invalidate a landing.
       if(previous)previous.age=0;
       return
     }
     if(pier)start({...step.value,name:pier.name,site:pier.name,id:'pin',pier:true});
     else if(previous)start({...previous.route,...step.value},previous.back);
     else if(step.value.gap<16&&step.value.distance>8)start({...step.value,name:story.goal?.name||'原路'},true);
     break
   }while(performance.now()<end)
 }
 function update(p,i,end,dt,blocked,air,door,carrier,ground){
   // A pin may have been placed while the men were still carrying a
   // scroll. Reuse the route queue once the drop has a landing spot.
   // Keep the old route if a temporary obstruction rejects a new one.
   if(ground&&run&&!run.back&&!pending&&run.ground!==ground){
     const [x,z]=run.route.requested;
     run.ground=ground;
     if(hypot(x-ground.x,z-ground.z)>.071){
        const destination=[ground.x,ground.z];
        pending={job:chart.planPath({...p},...destination),previous:run,index:i,destination}
     }
   }
   if(pending){
     resolve(p,i);
     if(pending)return i
   }
   if(!run)return free?i:story.update(p,i,end,dt,blocked,air,door);
   if(air)return i;
   const r=run,{local,last,route}=r;
   // The final route node is snapped to the grid, and can be almost
   // a metre behind a running boy. Finish against the person, with
   // real line of sight and room to brake before handing over the shoe.
   const meet=carrier&&route.shoe==='runner'&&!r.back?carrier:ground||route;
   const stop=hypot(p.x-meet.x,p.z-meet.z);
   // Tea and the umbrella bracket both mark the paving within reach.
   // Stopping the usual 2.6 m short can put the cup out of reach from
   // one direction, even though the destination is on level ground.
   // Check the visible ends of the roll or the hem, including any
   // intervening wall, exactly as a dismounted player would. Do not
   // announce arrival at a grid cell while the item is still falling.
   if(stop<(r.back?3.1:route.umbrella?.71:route.tea?.84:2.6)&&
        (!ground||ground.near(p,3.21))&&nav.line(p.x,p.z,meet.x,meet.z,.22,p.y)&&
        streets.free((p.x+meet.x)*.5,(p.z+meet.z)*.5,.18)){
     if(r.back){run=null;story.reset()}
     else if(route.pier){finish=route;run=null;story.reset()}
     else{finish=route;cancel(p,i)}
     return i
   }
   // Only move to the next bend if the shoulder can actually clear it.
   while(r.i<last){
     const a=route.path[r.i],b=route.path[r.i+1],dist=hypot(p.x-a[0],p.z-a[1]);
     if(dist>.092&&(dist>2.6||!nav.line(p.x,p.z,b[0],b[1],.45,p.y)))break;
     r.i++
   }
   const at=route.path[r.i],next=route.path[r.i+1];
   const towardDoor=door&&at[1]<p.z&&(next||at)[1]<1208;
   r.i=local.update(p,r.i,last,dt,blocked,air,towardDoor?door:null);
   r.age+=dt;r.wait=local.waiting?r.wait+dt:0;
   const tip=route.path[r.i];
   if(r.age>2.3&&(r.wait>2.2||hypot(p.x-tip[0],p.z-tip[1])>65)){
     r.age=0;
     pending={job:chart.planPath({...p},...route.requested),previous:r,index:i}
   }
   return i
 }
 return {
   preview,sites:chart.sites,start,cancel,follow,update,rejoin,bankRoad,mainland:chart.mainland,
   free(v){free=!!v;run=pending=finish=null;story.select(null);story.reset()},
   select(mark){run=pending=null;story.select(mark)},
   get mark(){return run&&!run.back?run.route:null},
   get goal(){return story.goal},
   get homeward(){return !!run?.back||!!pending?.point},
   get waiting(){return !!pending||(run?.local||story).waiting},
   reached(){const arrived=finish;finish=null;return arrived},
   reset(){run=pending=finish=null;story.reset()},
   reseat(){
     story.reset();
     if(pending)pending.restart=true;
     if(run){run.local.reset();run.wait=run.age=0}
   },
   points(i,end){return run?run.local.points(run.i,run.last):free?[]:story.points(i,end)},
   target(i){return run?run.local.target(run.i):story.target(i)},
   beyond(i,end){return run?run.local.beyond(run.i,run.last):story.beyond(i,end)},
   info(p,yaw,i,task,foes){
     const v=run?run.local.info(p,yaw,run.i,run.goal,foes):story.info(p,yaw,i,task,foes);
     if(pending){v.cue='正在找路';v.waiting=true;v.trail=[]}
     return v
   },
   readGround(p,yaw,i,task,signs){
     return pending?'慢些，看看哪儿能过去。':run?run.local.readGround(p,yaw,run.i,run.goal,[]):story.readGround(p,yaw,i,task,signs)
   }
 }
}
