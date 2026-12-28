// 枣红只有一个实体。人下马后马沿脚印跟来，不依附于当前任务或摄像机。
function makeStorySteed(T,nav,streets,horse,rider,cam,sound){
 const {hypot,atan2,cos,sin,PI,abs,min,max,exp}=Math;
 const mix=(a,b,k)=>a+(b-a)*k,turn=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k;
 const ease=(t,a,b)=>{const f=min(1,max(0,(t-a)/(b-a)));return f*f*(3-2*f)};
 const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const bearing=(a,b)=>atan2(b.x-a.x,a.z-b.z);
 const home={x:0,y:0,z:0,dir:0};
 const route=[[0,0],[0,0]],guide=makeGardenGuide(nav,streets,route);
 const trail=[];
 let bank=null;
 // A quiet palm on the neck is a local command. The horse is still
 // physically here, feeding and able to give way to a raised barrel.
 let stationed=false,returnTrail=false,tooLong=false;
 function standBy(p){
   return phase==='follow'&&!travel&&!bank&&dist(home,p)<=7.6&&line(home,p)
 }
 function signal(p){
   if(!standBy(p))return false;
   clear();
   stationed=true;
   trail.push({x:p.x,y:p.y,z:p.z});
   return true
 }
 function join(){
   stationed=false;still=wait=0
 }
 let givingWay=null,holdSide=0,lastAim=null;
 let phase='absent',tie=null,travel=null,speed=0,hoof=0,still=0,wait=0,stuck=0,calm=0;
 const free=(x,z,y)=>nav.clear(x,z,y,.4)&&streets.free(x,z,.38);
 function line(a,b){
   const d=dist(a,b);
   if(d>22||abs(a.y-b.y)>d*.86+.42)return false;
   const n=max(1,Math.ceil(d/.19));let y=a.y;
   for(let i=1;i<=n;i++){
     const x=mix(a.x,b.x,i/n),z=mix(a.z,b.z,i/n);
     if(!free(x,z,y))return false;
     y=nav.floor(x,z,y)
     if(bank&&y<-.55)return false
   }
   return abs(y-b.y)<.38
 }
 function local(o,x,z){
   const X=o.x-cos(o.dir)*x+sin(o.dir)*z,Z=o.z-sin(o.dir)*x-cos(o.dir)*z;
   return {x:X,y:nav.floor(X,Z,o.y),z:Z,dir:o.dir}
 }
 function clear(){
   if(travel)rider.g.userData.pillion=null;
   stationed=returnTrail=tooLong=false;
   guide.reset();bank=null;trail.length=0;travel=givingWay=lastAim=null;holdSide=0;speed=still=wait=stuck=calm=hoof=0;
 }
 function set(q,state){
   clear();Object.assign(home,{x:q.x,y:q.y,z:q.z,dir:q.dir});phase=state
 }
 function park(p,distances,state,sides=[1.45,-1.45,.94,-.94,0]){
   for(const d of distances)for(const x of sides){
     const a=local(p,x,d);
     if(dist(p,a)>1.14&&line(p,a)){set(a,state);return}
   }
   // Narrow gate. Test the adjacent ground instead of placing it across a wall.
   for(let i=0;i<12;i++){
     const a=local(p,1.28*sin(i*PI/6),1.28*cos(i*PI/6));
     if(line(p,a)){set(a,state);return}
   }
   set(p,state)
 }
 function restore(p,state,atArch=false){
   clear();phase=state;if(tie)tie.root.visible=false;
   // When the rider walks out to face the courtyard, leave the horse
   // one whistle away, with its nose facing the same exit.
   if(state==='follow'&&atArch)park(p,[-5.28,-4.24,-3.57,-2.55],state,[0,-.94,.94]);
   else if(state==='follow')park(p,[-1.84,-2.52,1.75],state);
   else set(p,state)
 }
 function tether(task){
   if(phase==='tethered')return;
   const post={x:task.x,y:nav.floor(task.x,task.z),z:task.z,dir:-PI/2};
   // North of the hitch: the approach from the south shows the whole horse.
   park(post,[.34,-.4,1.5,-1.5],'tethered',[-1.45,1.45,-.94,.94]);
   if(!tie)tie=makeBridgeTie(T,horse);
   tie.root.visible=true
 }
 function onShore(p,path,i){
   const dest=path[i+1],a={...p,dir:atan2(dest[0]-p.x,p.z-dest[1])};
   park(a,[8,6,4,2],'coming');
   home.dir=bearing(home,p);
   wait=.46
 }
 function own(){phase='follow';wait=1.8}
 function call(hesitation=0,p=null,chart=null){
   if(phase!=='coming')sound.play('whistle');
   if(hesitation<0){wait=2.65;return false}
   if(stationed){
     join();
     // Do not take a shortcut across the lake, even after a very long detour.
     if(tooLong&&p&&chart)circle(p,chart);
     else returnTrail=true
   }
   givingWay=null;phase='coming';wait=hesitation;calm=0;return true
 }
 function release(p,path,i){
   // Follow the actual bank until the player boards. The crossing is the
   // only point where the independently travelling horse changes shores.
   clear();phase='leaving';
   for(const [x,z] of path.slice(i,i+5))trail.push({x,z,y:nav.floor(x,z)});
 }
 function within(p){return !travel&&dist(home,p)<=2.86&&line(home,p)}
 function near(p){return (phase==='follow'||phase==='coming')&&within(p)}
 function tied(p){return phase==='tethered'&&within(p)}
 function approach(p){return phase==='tethered'&&!travel&&dist(home,p)<6.25&&line(home,p)}
 function status(p){
   return {phase,stationed,yielding:!!givingWay,visible:horse.g.visible&&horse.g.parent.visible,owned:!['absent','tethered'].includes(phase),
     x:home.x,y:home.y,z:home.z,distance:dist(home,p),bank:!!bank,waitingForCall:phase==='coming'&&wait>0,canMount:near(p)}
 }
 const hitch=()=>phase==='leaving'||phase==='away';
 function sideSpot(p,mount,pair=false){
   const side=(p.x-home.x)*cos(home.dir)+(p.z-home.z)*sin(home.dir)>0?-1:1;
   for(const h of [side,-side])for(const z of [-.14,.26,-.58]){
     const edge=local(home,h*.77,z),end=local(home,h*1.28,z);
     if(!line(home,edge)||mount&&!line(p,edge))continue;
     if(pair){
       // Both the palms ahead and the second man's feet behind need room.
       if(!line(edge,local(home,h*.79,z+.89))||!line(edge,local(home,h*1.014,z-.53)))continue
     }
     return {side:h,edge,z,end:mount?{...p}:line(edge,end)?end:edge}
   }
   return null
 }
 function alongside(p){
   const a=sideSpot(p,true,true)||sideSpot(p,true);
   if(!a)return null;
   speed=0;givingWay=null;wait=.75;
   // On a cut to the horse's side, both men take their places on the
   // same clear flank. No second walk from the calling position.
   a.end=a.edge;
   return a
 }
 function start(p,mount,done,pair){
   if(travel||mount&&!near(p))return false;
   if(!mount)set(p,'mounted');
   const approach=pair||sideSpot(p,mount);
   if(!approach)return false;
   const walk=dist(approach.end,approach.edge);
   clear();phase=mount?'mounting':'dismounting';
   travel={...approach,elapsed:0,walk:walk/3.65,span:1.22+walk/3.65,mount,done,dir:pair?home.dir:p.dir,step:0};
   p.speed=0;sound.play('ready');
   animate(0,p);return true
 }
 function animate(dt,p){
   const a=travel;
   a.elapsed+=dt;
   const t=a.mount?a.elapsed-a.walk:1.22-a.elapsed;
   const walk=a.walk?ease(t,-a.walk,0):1,rise=ease(t,.18,.75),swing=ease(t,.42,.99);
   const lift=sin(PI*ease(t,.18,1.05)),weight=ease(t,.08,.81);
   a.rise=rise;a.swing=swing;a.t=t;a.lift=lift;
   const x=mix(a.end.x,a.edge.x,walk),z=mix(a.end.z,a.edge.z,walk);
   p.x=mix(x,home.x,swing);p.z=mix(z,home.z,swing);
   p.y=nav.floor(p.x,p.z,home.y);
   const heading=a.walk>.025?bearing(a.end,a.edge):a.dir;
   const pivot=turn(heading,home.dir+a.side*.56,ease(t,-min(.21,a.walk),.08));
   p.dir=turn(pivot,home.dir,ease(t,.07,.74));p.speed=0;
   a.shift=(horse.saddleY-.98+home.y-p.y)*rise+.155*lift-.069*sin(PI*ease(t,.04,.34));
   a.hold=ease(t,-.12,.18)*(1-ease(t,.86,1.18));
   a.walkSpeed=t<0?min(3.1,abs(walk-a.step)*a.walk*3.65/max(dt,.01)):0;a.step=walk;
   if(!a.stirrup&&(a.mount?t>.21:t<.86)){a.stirrup=true;sound.play('step')}
   if(!a.land&&(a.mount?t>.91:t<.18)){a.land=true;sound.hoof(.68)}
   rider.g.userData.pillion={lean:.38*a.hold,bank:-a.side*.249*lift,twist:-a.side*.25*a.hold,fold:weight};
   if(a.elapsed+1e-6<a.span)return;
   const q=a.mount?home:a.end;
   Object.assign(p,{x:q.x,y:q.y,z:q.z,dir:home.dir,speed:0});
   clear();phase=a.mount?'mounted':'follow';wait=.7;
   a.done(a.mount)
 }
 // The near foot loads the stirrup before the outside boot sweeps over the
 // cantle. Use the existing two-bone IK solvers on the rider's own skeleton.
 const data=rider.g.userData,foot=data.storyFoot,grip=data.storyHold;
 const vec=new T.Vector3();
 // Targets are fixed in saddle space, then transformed to the moving
 // skeleton. Otherwise wrists climb into the air with the rider's chest.
 function contact(x,y,z){
   const seat=local(home,x,z),root=rider.g.position;
   const dx=seat.x-root.x,dz=seat.z-root.z,r=rider.g.rotation.y;
   return vec.set(cos(r)*dx-sin(r)*dz,home.y+y-root.y,sin(r)*dx+cos(r)*dz)
 }
 data.storyFoot=(s,leg,pole)=>{
   if(!travel)return foot?.(s,leg,pole);
   const a=travel,near=s===a.side,t=a.t;
   const weight=ease(t,near?-.05:.17,near?.28:.53);
   // The boot on the inside stays in the iron. The opposite leg swings
   // behind the saddle before both heels come down to the same height.
   const cross=ease(t,.39,.99),arc=sin(PI*cross);
   const x=near?s*.369:a.side*mix(.67,-.369,cross);
   const y=horse.saddleY-.645-(near?.15*(1-a.rise):.41*(1-a.rise))+(near?0:.917*arc);
   const toe=contact(x,y,near?-.025:-.025-(1-cross)*.145-arc*.50);
   leg.foot.lerp(toe.sub(leg.hip).clampLength(.16,.828).add(leg.hip),weight);
   leg.roll=-.073*weight;leg.yaw=s*.21*weight;
   pole.x+=s*.25*weight
 };
 data.storyHold=(s,arm,pole)=>{
   if(!travel)return grip?.(s,arm,pole);
   const a=travel,side=a.side,front=s!==side;
   const w=ease(a.t,-.32,.075),finish=ease(a.t,.64,1.09);
   const anchorX=mix(side*(front?.16:.26),.13*s,finish);
   const anchorZ=mix(front?.285:-.21,.415,finish);
   const palm=contact(anchorX,horse.saddleY+(front?.092:.021)+finish*.118,anchorZ);
   palm.sub(arm.shoulder).clampLength(.13,.558).add(arm.shoulder);
   arm.wrist.set(.226*s,.86,.096*sin(a.elapsed*12)*s).lerp(palm,w);
   pole.x+=s*.21*w
 };
 const hand=data.storyGrip;
 data.storyGrip=(s,obj,support,i)=>{
   if(!travel)return hand?.(s,obj,support,i);
   const fingers=support.tools[i]?.mesh?.morphTargetInfluences;
   if(fingers){fingers.fill(0);fingers[4]=.24+.62*ease(travel.t,-.15,.08)}
 };
 function view(){
   const a=travel,sign=a.side;
   const centre=local(home,sign*.38,.03),y=home.y+1.27+.18*a.rise;
   const target=new T.Vector3(centre.x,y,centre.z);
   // Keep one selected side of the horse for the whole shot.
   if(!a.angle){
     let score=-1;
     for(const [x,z] of [[4.25,2.36],[4.69,.28],[4.66,-1.64],[3.32,3.54],[2.52,-4.3],[-4.3,2.3]]){
       const q=local(home,x*sign,z),room=storyMountRoom(nav,target,new T.Vector3(q.x,y+.74,q.z)),v=min(4.65,room)-(x<0?1.3:0);
       if(v>score){score=v;a.angle=[x,z]}
       if(score>4.53)break
     }
   }
   const [x,z]=a.angle,q=local(home,x*sign,z-.43*a.swing);
   const eye=new T.Vector3(q.x,home.y+2.03-.28*a.lift,q.z);
   const len=eye.distanceTo(target),r=max(.36,min(len,storyMountRoom(nav,target,eye)-.075));
   const lens=min(87,(cam.aspect<1?59:43)+max(0,4.4-r)*11);
   cam.position.copy(target).lerp(eye,r/len);cam.lookAt(target);
   cam.userData.lens=cam.fov=lens;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 }
 // Leave a lane for the rider, including when he doubles back or
 // raises the gun across the trail. Step only onto connected, tested
 // ground. Never jump the horse to the opposite side of a closed gate.
 function yieldLane(dt,p,gap,view){
   const previous=lastAim;
   lastAim=view?.aim&&!view.busy&&phase==='follow'&&gap<=8?view.yaw:null;
   if(!view||view.busy||phase!=='follow'||gap>8){
     givingWay=null;return false
   }
   holdSide=max(0,holdSide-dt);
   if(!givingWay){
     const moving=p.speed>.34&&gap<3.2;
     const looking=gap<5.5,crowded=gap<.92;
     if(!moving&&!view.aim&&!looking||holdSide>0&&!view.aim)return false;
     const dir=view.aim||looking&&!moving?view.yaw:p.dir;
     const fx=sin(dir),fz=-cos(dir),rx=-fz,rz=fx;
     const dx=home.x-p.x,dz=home.z-p.z;
     // The chase camera looks over the right shoulder. Moving
     // right from the centre can take the horse into that line.
     const offset=view.aim||!moving?view.shoulder||0:0;
     const front=dx*fx+dz*fz,side=dx*rx+dz*rz-offset;
     const spare=abs(sin(home.dir-dir));
     // A crouched shot can meet the saddle while the player sweeps back
     // over a shoulder. Start the step just before the barrel reaches it.
     // Only anticipate a *closing* arc. Looking away must not chase the horse.
     const swing=lastAim==null||previous==null?0:sin(lastAim-previous);
     const lead=side*swing>0&&front>0?min(1.08,abs(swing)*front*.074/max(.01,dt)):0;
     if(!crowded&&(front<-.13||abs(side)>(view.aim?.59+lead:moving?.82:.47)+spare*(view.aim?1.12:.71)))return false;
     const sign=side<-.04?-1:1;
     // Keep whichever end is already nearest the walker. Turning
     // through a half-circle would sweep the head across the sight.
     const track=dir+atan2(Math.sign(swing)*min(lead,abs(side)),max(1.5,front));
     const parallel=cos(home.dir-track)<0?track+PI:track;
     const width=view.aim?1.45+lead*1.55:moving?1.36:1.22;
     // On a narrow bridge, take one backward diagonal step first.
     search:for(const h of abs(side)>.24?[sign]:[sign,-sign]){
       for(const widthAt of [width,1.05,.78])for(const back of [0,-.55,.46,-1.12,-1.72]){
         const shift=widthAt*h-side;
         if(abs(shift)<.1||abs(shift)>2.85||widthAt<=abs(side)+.07)continue;
         const x=home.x+rx*shift+fx*back,z=home.z+rz*shift+fz*back;
         const q={x,z,y:nav.floor(x,z,home.y),dir:parallel};
         const away=dist(p,q);
         if(away<1.12||gap<=2.86&&(away>2.84||!line(p,q))||!line(home,q))continue;
         givingWay=q;guide.reset();stuck=0;break search
       }
     }
     // If a player backs right into the saddle on a bridge, both
     // shoulders may be walled off. Leave the centre line by backing
     // along a clear stretch instead. Never cross through the player.
     if(!givingWay&&crowded){
       for(const sign of (front>0?[1,-1]:[-1,1])){
         if(sign*front<-.18)continue;
         const x=p.x+sign*fx*1.84,z=p.z+sign*fz*1.84;
         const q={x,z,y:nav.floor(x,z,home.y),dir:parallel};
         if(!line(p,q)||!line(home,q))continue;
         givingWay=q;guide.reset();stuck=0;break
       }
     }
     if(!givingWay&&abs(side)>.47&&view.aim)
        home.dir=turn(home.dir,parallel,1-exp(-dt*8.4))
   }
   if(!givingWay)return false;
   const goal=givingWay,d=dist(home,goal);
   if(d<.038){givingWay=null;holdSide=.53;still=0;speed=0;return true}
   const stride=min(d,dt*min(5.15,1.73+d*4.7));
   const next={x:mix(home.x,goal.x,stride/d),z:mix(home.z,goal.z,stride/d)};
   next.y=nav.floor(next.x,next.z,home.y);
   if(!line(home,next)){givingWay=null;still=0;return false}
   home.dir=turn(home.dir,goal.dir,1-exp(-dt*8.4));
   Object.assign(home,next);speed=stride/dt;return true
 }
 // He cannot use the boat. Follow the causeway, then pick up the
 // rider's footsteps at the actual landing. No invisible jump ashore.
 function circle(p,chart){
   if(!['follow','coming'].includes(phase)||travel||dist(home,p)<9)return;
   clear();
   bank={job:chart.bankRoad({...home},{...p}),chart}
 }
 function shorePath(p){
   if(!bank)return false;
   if(trail.length>2100&&dist(home,p)>18)circle(p,bank.chart);
   if(!bank.job)return false;
   const end=performance.now()+1.31;
   do{
     const result=bank.job.next();
     if(!result.done)continue;
     bank.job=null;
     if(!result.value){bank=null;return false}
     const steps=[];
     for(const [x,z] of result.value.slice(1)){
       const from=steps.at(-1)||home,n=Math.ceil(hypot(from.x-x,from.z-z)/9);
       for(let i=1;i<=n;i++){
         const a=from.x+(x-from.x)*i/n,b=from.z+(z-from.z)*i/n;
         steps.push({x:a,y:nav.floor(a,b),z:b})
       }
     }
     trail.unshift(...steps);return false
   }while(performance.now()<end);
   return true
 }
 function follow(dt,p,leaping,quiet,lead=false,pace=1,view=null){
   if(tie?.root.visible&&phase!=='tethered'&&dist(tie.root.position,p)>52)tie.root.visible=false;
   if(phase==='mounted'){Object.assign(home,{x:p.x,y:p.y,z:p.z,dir:p.dir});return}
   const called=phase==='coming',leaving=phase==='leaving';
   if(!leaving&&!called&&phase!=='follow')return;
   wait=max(0,wait-dt);still-=dt;
   const gap=dist(home,p);
   if(lead&&stationed)join();
   if(!leaving&&!leaping&&(!trail.length||dist(p,trail.at(-1))>.53)){
     if(stationed&&trail.length>=2060)tooLong=true;
     else{
       trail.push({x:p.x,y:p.y,z:p.z});
       if(!bank&&!stationed&&!returnTrail&&trail.length>120)trail.shift()
     }
   }
   if(stationed){
     // A passing rider can still brush against the saddle. Resume
     // standing when his path or muzzle is clear, without following.
     if((gap<.92||view?.aim||givingWay)&&yieldLane(dt,p,gap,view))return;
     speed=0;return
   }
   if(bank&&shorePath(p))return;
   if(!lead&&!leaping&&!called&&!leaving&&yieldLane(dt,p,gap,view))return;
   if(wait>0||leaping&&!trail.length)return;
   if(!leaving&&still<=0){
     still=.21;calm=!leaping&&gap<12&&line(home,p)?1:0;
     if(calm){bank=null;returnTrail=tooLong=false;trail.length=0;trail.push({x:p.x,y:p.y,z:p.z});guide.reset()}
     else for(let i=min(14,trail.length-1);i>0;i--)if(line(home,trail[i])){trail.splice(0,i);break}
   }
   while(trail.length&&dist(home,trail[0])<.16)trail.shift();
   if(!trail.length){speed=0;return}
   const dest=trail[0];
   if(called&&calm&&gap<2.25){phase='follow';speed=0;wait=.45;return}
   // A nearby rider can be on the other side of a screen or a low wall.
   // Only keep the usual stand-off after the approach is actually clear.
   const blocked=!calm&&(trail.length>1||gap<12);
   const stop=leaving||blocked?0:called||lead?1.95:quiet?5.2:3.22;
   const d=dist(home,dest);
   if(d<stop+.08){speed=0;return}
   // Normally the horse can use the footsteps directly. Pathfind only at
   // jumped obstacles, temporary barricades or an actual lost trail.
   let x=dest.x,z=dest.z;
   if(stuck>.16||!calm&&route[1][0]===x&&route[1][1]===z){
     if(route[1][0]!==x||route[1][1]!==z){
       guide.reset();route[0]=[home.x,home.z];route[1]=[x,z]
     }
     guide.update(home,1,1,dt,stuck>.5?.2:0,false);
     if(guide.waiting)return;
     [x,z]=guide.target(1)
   }
   const want=atan2(x-home.x,home.z-z),l=hypot(x-home.x,z-home.z);
   home.dir=turn(home.dir,want,1-exp(-dt*8));
   const goal=min(leaving?8.9:(called?8.4:7.1)*max(.73,pace),(d-stop)*2.86+.26);
   speed=mix(speed,goal,1-exp(-dt*6.4));
   const step=min(l,max(0,d-stop),speed*dt)*(abs(sin((want-home.dir)*.5))>.63?.18:1);
   const next={x:home.x+step*sin(want),z:home.z-step*cos(want)};
   next.y=nav.floor(next.x,next.z,home.y);
   if(!line(home,next)){
     stuck+=dt;
     // Preserve the free component of a diagonal step at a corner, also
     // when the frame interval is too short to clear it in one stride.
     for(const [x,z] of [[home.x,next.z],[next.x,home.z]]){
       if(hypot(x-home.x,z-home.z)<.015*step)continue;
       const slide={x,z,y:nav.floor(x,z,home.y)};
       if(line(home,slide)){Object.assign(home,slide);return}
     }
     speed=0;return
   }
   Object.assign(home,next);stuck=0;
   if((hoof+=step)>.98){hoof%=.98;if(gap<14)sound.hoof(min(.66,2.4/max(1,gap)))}
 }
 // Keep a shoulder camera out of the saddle, girth and legs while
 // Shunzi is on foot. Leave the horse in place and shorten only the
 // line behind the walker. The terrain/roof test still has priority.
 function cameraLimit(pivot,ray,distance){
   if(phase==='absent'||phase==='away'||phase==='mounted'||dist(home,pivot)>distance+1.97)return distance;
   const x=sin(home.dir),z=-cos(home.dir),dx=home.x-pivot.x,dz=home.z-pivot.z;
   const v=ray.x*ray.x+ray.z*ray.z;
   if(v<.001)return distance;
   for(let i=-2;i<=3;i++){
     const along=i*.353,rx=dx+x*along,rz=dz+z*along;
     const t=(rx*ray.x+rz*ray.z)/v;
     if(t<0||t>distance+.83)continue;
     const r=i===3?.397:i?.525:.596;
     const chord=r*r-(rx-t*ray.x)**2-(rz-t*ray.z)**2;
     if(chord<=0)continue;
     const near=t-Math.sqrt(chord/v);
     const y=pivot.y+near*ray.y-home.y;
     if(y>(i>=2?2.15:1.83)||i===3&&y<.82)continue;
     distance=min(distance,max(.06,near-.113))
   }
   return distance
 }
 function draw(dt,time){
   if(phase==='absent'||phase==='away')return;
   const q=home;
   horse.g.visible=true;horse.g.position.set(q.x,q.y,q.z);horse.g.rotation.set(0,PI-q.dir,0,'YXZ');
   horse.pose(dt,speed,time,{ride:false,rest:phase==='follow'&&!wait&&speed<.1&&!(tie?.root.visible&&dist(q,tie.root.position)<3),floor:(x,z)=>max(-.14,min(.16,local(q,x,z).y-q.y))});
   if(tie?.root.visible)tie.pose(dt,phase==='tethered')
 }
 return {restore,tether,own,call,signal,standBy,join,get stationed(){return stationed},release,alongside,onShore,circle,status,near,tied,approach,start,animate,follow,draw,view,cameraLimit,
   get phase(){return phase},get banking(){return !!bank},get motion(){return travel},get horse(){return home},get away(){return hitch()}};
}

// The west finial of the actual East Stone Bridge. A short lead clips onto
// the bit. When unhooked it drops down the post instead of following the horse.
function makeBridgeTie(T,horse){
 const root=new T.Group();root.name='东石桥 · 拴马绳';
 root.position.set(716.254,1.259,1154.8);horse.g.parent.add(root);
 const cord=new T.MeshStandardMaterial({color:0xa43c20,roughness:.83});
 const metal=new T.MeshStandardMaterial({color:0xd59b51,metalness:.57,roughness:.35});
 function mesh(g,m){
   const a=new T.Mesh(g,m);root.add(a);return a
 }
 for(const y of [-.039,-.007,.025]){
   const coil=mesh(new T.TorusGeometry(.143,.016,7,36),cord);
   coil.rotation.x=Math.PI/2;coil.position.y=y
 }
 const knot=mesh(new T.TorusGeometry(.029,.014,7,14),cord);
 knot.position.set(.151,.007,.021);knot.rotation.y=1.23;
 const bit=mesh(new T.TorusGeometry(.029,.009,7,14),metal);
 const line=new T.CylinderGeometry(.013,.013,1,8),pieces=Array.from({length:12},()=>mesh(line,cord));
 const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),up=new T.Vector3(0,1,0);
 const end=new T.Vector3(),hook=new T.Vector3(.153,.016,.015);
 let release=0;
 function pose(dt,tied){
   if(!tied&&release>=1)return;
   if(tied){
     release=0;
     end.set(.096,-.432,.4);horse.head.localToWorld(end);end.sub(root.position)
   }else release=Math.min(1,release+dt/.64);
   const w=release*release*(3-2*release),s=Math.sin(Math.PI*release);
   bit.position.copy(end).lerp(b.set(.18,-.605,.063),w);
   bit.position.x+=.565*s;bit.position.z+=.163*s;
   bit.rotation.set(.17,-.51+w,.26+s);
   a.copy(hook);
   for(let i=0;i<pieces.length;i++){
     const t=(i+1)/pieces.length,f=Math.sin(Math.PI*t);
     b.copy(hook).lerp(bit.position,t);
     b.x+=f*(.139*(1-w)+.04*s);b.y-=f*(.051*(1-w)+.097*s);
     b.z+=f*(.033+.08*s);
     const p=pieces[i];p.position.copy(a).lerp(b,.5);
     d.subVectors(b,a);p.scale.y=d.length()+.004;p.quaternion.setFromUnitVectors(up,d.normalize());
     a.copy(b)
   }
 }
 return {root,pose}
}

// At the gate, one whistle can draw an answer from the tethered mare.
// The sentry hears a point on the bridge. He never learns the caller's
// position. A shot or another order takes precedence over the glance.
const GardenBridgeCall=(()=>{
 const {atan2,sin,cos,min,max,abs,hypot}=Math;
 const turn=a=>atan2(sin(a),cos(a));
 function start(now,p,mare,nextVoice=0){
   const distance=hypot(mare.x-p.x,mare.z-p.z);
   if(distance>114||distance<18)return null;
   return {from:now,answerAt:max(now+.65+distance/326,nextVoice-1.12),x:mare.x,z:mare.z,answered:false,listener:null}
 }
 function free(e,now){
   return !!(e.hp&&e.unit&&e.approach!=='waiting'&&e.departure==null&&
      !(e.alertUntil>now)&&!(e.searchTime>now)&&!(e.notice>.13)&&
      !e.alarm&&!e.disarmed&&!e.warning&&!e.bash&&!e.fire&&!e.stun&&!e.signal&&
      !e.reload&&!e.inquiry&&!e.trace&&!e.buddy&&!e.bound&&!e.relief&&!e.exam&&
      !e.ranks&&!e.echo&&!e.lookBack&&!e.tarry&&!e.holdFire&&
      !e.street&&!e.checkFire&&!e.passing&&!e.muster&&!e.thread&&
      !e.gateSign&&!e.attention&&!e.listenAcross&&!e.pathIn?.length)
 }
 function answer(q,men,now,quiet){
   if(!q||q.answered||now<q.answerAt)return false;
   q.answered=true;q.heardAt=now;
   if(!quiet||men.some(e=>e.hp&&(e.alarm||e.inquiry||e.bash||e.warning||e.signal||e.ranks)))return true;
   let nearest=null,best=69;
   for(const e of men){
      if(!free(e,now))continue;
      const d=hypot(q.x-e.x,q.z-e.z);
      if(d<best){best=d;nearest=e}
   }
   if(nearest){
      const e=nearest;
      q.listener=e.number;
      e.bridgeEar={x:q.x,z:q.z,start:now+.085+best/326,home:null,phase:'wait'};
   }
   return true
 }
 // The two sentries on duty keep the door. A man already on his
 // rounds may walk up the same line he heard, if he can see the
 // rail from there. He checks a real point, never the player.
 function look(e,glance,dt){
   const yaw=e.bridgeTurn||0;
   e.bridgeTurn=yaw+(max(-.685,min(.685,glance))-yaw)*(1-Math.exp(-dt*12));
   if(abs(e.bridgeTurn)<.0005)e.bridgeTurn=0
 }
 function clear(e){e.bridgeEar=null}
 function listen(e,now,dt,drill,post,walk){
   const q=e.bridgeEar;
   if(!q)return false;
   if(!free(e,now)||e.dist<5.2){clear(e);return false}
   const t=now-q.start;
   if(t<0)return false;
   if(q.home==null){
      q.home=e.dir;
      q.post=e.patrol?.length>1?post(e,q):null;
      // End the search if the path to the east rail does not open.
      if(q.post)q.limit=2.47+hypot(q.post.x-e.x,q.post.z-e.z)/1.71;
      q.until=now+2.94;
      e.blocked=0;e.stance=null
   }
   const to=atan2(q.x-e.x,q.z-e.z);
   e.onBeat=false;
   if(t<.25){
      drill.stop(e);q.phase='ear';
      look(e,turn(to-e.dir),dt);
      return true
   }
   if(q.post&&!q.reached){
      const {x,z}=q.post;
      if(q.phase!=='walk'&&t<1.36&&abs(turn(to-e.dir))>.067){
         drill.stop(e);q.phase='turn';
         drill.face(e,to,dt,2.9);look(e,turn(to-e.dir),dt);
         return true
      }
      q.phase='walk';
      if(t<q.limit&&e.blocked<.28&&!walk(e,x,z,1.71,dt,.11)){
         look(e,turn(to-e.dir),dt);
         return true
      }
      q.reached=true;
      q.view=hypot(x-e.x,z-e.z)<.28;
      q.stood=now;
      q.until=now+(q.view?4.92:.86);
      e.blocked=0
   }
   const back=now>=q.until;
   // Check the rail from left to right. A traveller who crosses his
   // line of sight can still be seen, including while he is looking.
   const next=e.patrol?.[e.direction];
   const shift=q.view?(now-q.stood-.72)/3.57:0;
   const sweep=shift>0&&shift<1?sin(shift*Math.PI*2)*sin(shift*Math.PI):0;
   const goal=!back?to+.096*sweep:q.reached&&next&&e.scan<=now?
      atan2(next[0]-e.x,next[1]-e.z):q.home;
   if(back&&(now>=q.until+1.44||abs(turn(goal-e.dir))<.028)){
      clear(e);return false
   }
   drill.stop(e);
   q.phase=back?'back':q.view?'watch':'turn';
   drill.face(e,goal,dt,back?2.6:2.9);
   look(e,turn(goal-e.dir)+sweep*.57,dt);
   return true
 }
 // The whistle and the mare are audible in the world. The rider's
 // reply belongs to him alone. Leave the bearing in view for a reader
 // playing without sound before he speaks. A change of mind is final.
 function echo(q,now){
   if(!q.answered)return 'whistle';
   if(q.spokeAt!=null&&now-q.spokeAt<2.83)return 'voice';
   if(now-q.heardAt<(q.heldBack?1.96:2.68))return 'direction';
   return ''
 }
 function rider(q,now,free,busy){
   if(!q?.answered||q.heldBack||q.spokeAt!=null)return false;
   const gap=now-q.heardAt;
   if(!free||gap>2.68){q.heldBack=true;return false}
   if(gap<1.96||busy)return false;
   q.spokeAt=now;
   return true
 }
 return {start,answer,listen,clear,look,echo,rider}
})();
