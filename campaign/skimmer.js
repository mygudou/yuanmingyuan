// 海晏堂 · 纸角上的半天假。
// A shallow leaf net, worked from outside the coping. The bamboo
// handle and rim share a pivot. Let the player drift by either side.
const GardenSkimmer=(()=>{
 const {PI,cos,sin,atan2,min,max,abs,hypot,exp}=Math;
 const {pool,near,rack}=GardenPaperBoat;
 const clamp=(v,lo,hi)=>min(hi,max(lo,v));
 const smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x));
 const norm=a=>atan2(sin(a),cos(a));
 const stand=Object.freeze({x:2011.142,z:208.947});
 const reach=2.245,home=1.756,top=pool.y-.093;
 const clampDir=a=>clamp(a,home-.19,home+.286);
 const face=(a,b)=>atan2(b.x-a.x,b.z-a.z);
 function newDay(){
    const s={now:0,dir:home,goal:home,extra:0,raised:0,tries:0,arrive:0,work:'skim',cool:0,
       x:0,y:0,z:0,handed:false,signal:null,admired:false};
    hoop(s);return s
 }
 function hoop(s){
    // The little forearm lift at the butt is amplified at the hoop.
    const a=.297*s.raised;
    const span=reach+s.extra-(1-cos(a))*(reach-.28);
    s.x=stand.x+sin(s.dir)*span;
    s.z=stand.z+cos(s.dir)*span;
    s.y=top+(reach-.28)*sin(a)+.087*s.raised
 }
 function set(s,work){s.work=work;s.arrive=0}
 function lower(s){
    if(s.work!=='offer'&&s.work!=='lift')return false;
    set(s,'lower');s.start=s.raised;return true
 }
 function scoop(s,b){
    b.pending=null;b.vx=b.vz=b.spin=0;
    s.hold={x:b.x,y:b.y,z:b.z,angle:b.angle,pitch:b.pitch,roll:b.roll};
    s.tries++;s.handed=false;
    b.phase='basket';b.age=0;
    set(s,'lift')
 }
 function release(s,b){
    set(s,'watch');s.cool=2.83;
    b.phase='sail';b.age=0;b.y=pool.y+.011;
    // Pull it off the mesh towards the low notch in the parapet.
    const back=atan2(rack.z-b.z,rack.x+.848-b.x);
    b.vx=1.89*cos(back);b.vz=1.89*sin(back);
    b.last=b.time;b.cool=.273;b.spin=-.63;
    s.handed=true;s.signal='back'
 }
 function step(s,b,dt,danger=false,walked=false){
    s.signal=null;s.now+=dt;s.arrive+=dt;
    s.cool=max(0,s.cool-dt);
    if(b.phase==='basket'){
       if(danger||walked)lower(s);
       if(s.work==='lift'){
          s.raised=smooth((s.arrive-.193)/1.03);
          s.extra+=clamp(-s.extra,-dt*.52,dt*.35)*s.raised;
          if(s.raised>=1){set(s,'offer');s.signal='here'}
       }else if(s.work==='lower')s.raised=s.start*(1-smooth(s.arrive/.827));
       hoop(s);
       const k=smooth(b.age/.485);
       b.x=s.hold.x+(s.x-s.hold.x)*k;
       b.z=s.hold.z+(s.z-s.hold.z)*k;
       b.y=max(pool.y+.01,s.y+.020);
       b.roll=s.hold.roll*(1-k);b.pitch=s.hold.pitch*(1-k);
       b.angle=norm(s.hold.angle+k*norm(.438-s.hold.angle));
       if(s.work==='lower'&&s.arrive>.826)release(s,b);
       return
    }
    if(danger||walked)s.cool=max(s.cool,.81);
    const distance=near(stand,b);
    const sent=b.phase==='sail'&&b.strokes>0&&s.cool<=0&&distance<4.72&&
       b.z>205.13&&b.x>2011.92&&b.time-b.last<9.14;
    let length=0;
    if(!sent){
       if(s.work!=='skim'&&s.work!=='watch'||s.work==='watch'&&s.arrive>1.36)set(s,'skim');
       const lift=s.now%9.1;
       // After sweeping, raise the rim to drain it and inspect the leaves.
       s.goal=home+.139*sin(s.now*.703);
       const weight=danger||walked||s.work==='watch'?0:
          smooth((lift-5.09)/1.24)*(1-smooth((lift-7.26)/1.11));
       s.raised+=clamp(.594*weight-s.raised,-dt*1.16,dt*.72)
    }else{
       if(s.work!=='reach'){set(s,'reach');s.signal='reach'}
       // Follow the leading edge of the wake. Slide the handle through
       // the rear grip if the boat would just miss the rim.
       const ahead={x:b.x+.214*b.vx,z:b.z+.214*b.vz};
       s.goal=clampDir(face(stand,ahead));
       length=clamp(near(stand,ahead)-reach,-.078,.87);
       s.raised=max(0,s.raised-dt*1.45)
    }
    const maxTurn=sent?.745:.424;
    s.extra+=clamp((length-s.extra)*(1-exp(-dt*(sent?8.48:3.4))),-dt*1.14,dt*1.29);
    s.dir+=clamp((s.goal-s.dir)*(1-exp(-dt*(sent?7.9:3.89))),-dt*maxTurn,maxTurn*dt);
    hoop(s);
    if(sent&&s.raised<.051&&near(b,s)<.375&&
          (hypot(b.vx,b.vz)<2.29||near(b,s)<.23))scoop(s,b)
 }
 return {stand,home,reach,top,newDay,step,lower,face,hoop}
})();


// He braces the pole before stepping off. A cold barrel in his face
// and a shot send him back to the trees. The bank is also used by
// Shunzi and his horse, so the worker checks the path before each step.
const GardenHalfDay=(()=>{
 const {stand,home,face}=GardenSkimmer,{near}=GardenPaperBoat;
 const {PI,abs,min,max,hypot,atan2,sin,cos,exp}=Math;
 const turn=a=>atan2(sin(a),cos(a));
 const lim=(v,k)=>max(-k,min(k,v));
 const lookout=Object.freeze({x:2010.233,z:205.431});
 const refuge=Object.freeze({x:2004.23,z:212.65});
 const fountain=Object.freeze({x:2021.88,z:204});
 const angle=home+.782;
 function ready(){
    return {...stand,dir:angle,speed:0,grip:1,phase:.21,wait:0,
       mode:'rod',away:0,cross:null,stalled:0}
 }
 function room(v,p,horse,allow){
    if(near(v,p)<.811||horse&&near(v,horse)<1.361)return false;
    return allow(v)
 }
 function choose(w,p,horse,allow,hide){
    const where=hide?refuge:lookout;
    if(room(where,p,horse,allow))return where;
    // Do not shoulder the player aside to reach a viewing spot.
    for(const [dx,dz] of [[-.63,.99],[-1.43,-.31],[-1.67,1.42],[-2.48,.21],[.11,1.93]]){
       const v={x:where.x+dx,z:where.z+dz};
       if(room(v,p,horse,allow))return v
    }
    return {x:w.x,z:w.z}
 }
 function blocked(w,goal,p,r){
    if(!p||near(w,p)>3.83)return false;
    const x=p.x-w.x,z=p.z-w.z,u=goal.x-w.x,v=goal.z-w.z;
    const d=max(.01,hypot(u,v)),at=(x*u+z*v)/d;
    return at>-.06&&at<d+.06&&abs(x*v-z*u)/d<r
 }
 function around(w,q,who,r,p,horse,allow){
    const f=face(w,q),x=sin(f),z=cos(f);
    let best=Infinity,out=null;
    for(const sign of [-1,1]){
       for(const off of [1.14,1.56,2.03]){
          const v={x:who.x+sign*z*r*off,z:who.z-sign*x*r*off};
          if(!room(v,p,horse,allow))continue;
          // Stay west of the scrolls and prefer the open paving.
          const cost=near(w,v)+near(v,q)+max(0,v.x-2010.1)*1.7;
          if(cost>=best)continue;
          best=cost;out=v
       }
    }
    return out
 }
 function walk(w,dt,goal,pose,p,horse,allow){
    const urgent=w.away>0,limit=urgent?3.42:1.39;
    let distance=near(w,goal);
    if(w.cross&&(near(w,w.cross)<.145||!room(w.cross,p,horse,allow)))w.cross=null;
    if(!w.cross&&distance>.36){
       const obstacle=blocked(w,goal,horse,1.17)?horse:blocked(w,goal,p,.67)?p:null;
       if(obstacle)w.cross=around(w,goal,obstacle,obstacle===horse?1.37:.92,p,horse,allow)
    }
    const q=w.cross||goal,remaining=near(w,q);
    const arrive=remaining<.053;
    const want=arrive?pose:face(w,q);
    const heading=turn(want-w.dir);
    w.dir=turn(w.dir+lim(heading,(urgent?5.37:3.17)*dt));
    // Pivot on the spot before taking a step. Distance along the
    // facing vector is also the source of the stride phase.
    const lined=abs(turn(want-w.dir))<.174;
    let speed=arrive||!lined?0:min(limit,remaining*(urgent?5.1:4.21));
    w.speed+=lim(speed-w.speed,(speed>w.speed?4.81:9.47)*dt);
    if(arrive||!lined)w.speed=0;
    const step=min(remaining,w.speed*dt);
    if(step>0){
       const v={x:w.x+step*sin(w.dir),z:w.z+step*cos(w.dir)};
       const legal=allow(v)&&(!horse||near(v,horse)>1.15||near(v,horse)>near(w,horse))
          &&(near(v,p)>.646||near(v,p)>near(w,p));
       if(legal){
          w.phase+=step*5.138;w.x=v.x;w.z=v.z;w.stalled=0
       }else{
          w.speed=0;w.stalled+=dt;
          if(w.stalled>.31){w.cross=null;w.stalled=0}
       }
    }
    return arrive&&!w.cross&&lined
 }
 function step(w,s,dt,ctx){
    const {p,horse,allow,invited,alarm}=ctx;
    const was=w.away;
    w.away=alarm?3.44:max(0,w.away-dt);
    if(Boolean(was)!==Boolean(w.away)){w.cross=null;w.destination=null}
    const go=w.away>0||invited;
    if(!go&&w.mode==='rod')return;
    if(w.mode==='rod')w.mode='park';
    if(w.mode==='park'){
       if(s.work==='lift'||s.work==='offer'||s.work==='lower')return;
       if(abs(s.dir-home)>.008||s.raised>.014||abs(s.extra-.364)>.023)return;
       w.grip=max(0,w.grip-dt*(alarm?5.2:2.87));
       if(w.grip>0)return;
       w.mode='turn'
    }
    if(w.mode==='take'){
       if(go){w.mode='park';return}
       w.grip=min(1,w.grip+dt*2.21);
       if(w.grip>=1)w.mode='rod';
       return
    }
    const target=w.away?'tree':invited?'bank':'stand';
    if(target!==w.target){w.cross=null;w.destination=null;w.target=target}
    if(target==='stand')w.destination=stand;
    if(!w.destination||!room(w.destination,p,horse,allow)&&w.target!=='stand'){
       w.destination=choose(w,p,horse,allow,w.away>0);w.cross=null
    }
    const q=w.destination;
    const pose=w.away?face(w,p):invited?face(q,fountain):angle;
    const arrived=walk(w,dt,q,pose,p,horse,allow);
    w.mode=arrived?(w.away?'safe':invited?'watch':'take'):'walk';
    if(w.mode==='watch')w.wait+=dt;
    else w.wait=0
 }
 function park(s,dt){
    s.raised=max(0,s.raised-dt*.885);
    s.extra+=lim(.364-s.extra,1.13*dt);
    s.dir+=lim(home-s.dir,dt*.622);
    s.work='rest';s.now+=dt;s.cool=.39;
    GardenSkimmer.hoop(s)
 }
 return {ready,step,park,lookout,refuge,fountain}
})();

// A skimming net. The two bindings and the woven base remain still
// relative to each other. The long bamboo arm pivots at his lower hand.
function gardenSkimmerModel(T){
 const {PI,sin,cos,sqrt}=Math;
 const {top,reach}=GardenSkimmer;
 const color=new T.Color(),up=new T.Vector3(0,1,0);
 const a=new T.Vector3(),b=new T.Vector3(),right=new T.Vector3(),curl=new T.Vector3(),dir=new T.Vector3();
 function bundle(name,make){
    const vertices=[],colors=[];
    function point(origin,t,r){
       const x=r*cos(t),y=r*sin(t);
       for(const k of ['x','y','z'])vertices.push(origin[k]+x*right[k]+y*curl[k]);
       colors.push(color.r,color.g,color.b)
    }
    function twig(shade,p,q,r,s=r,count=6){
       a.set(...p);b.set(...q);dir.subVectors(b,a).normalize();
       right.crossVectors(dir,up);
       if(right.lengthSq()<.0001)right.set(1,0,0);else right.normalize();
       curl.crossVectors(dir,right).normalize();
       color.setHex(shade);
       for(let i=0;i<count;i++){
          const t=i*2*PI/count,h=(i+1)*2*PI/count;
          point(a,t,r);point(a,h,r);point(b,t,s);
          point(b,t,s);point(a,h,r);point(b,h,s)
       }
    }
    make(twig);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;
    return o
 }
 const handle=z=>[.377*(1-z/reach),1.215+.127*z,z];
 const pole=bundle('水作 · 竹竿',twig=>{
    twig(0xa07236,handle(-.97),handle(reach),.027,.016,9);
    twig(0x493019,handle(-1.035),handle(-.967),.001,.027,9);
    for(let z=-.794;z<2.16;z+=.282){
       const r=.026-.0037*z;
       twig(0x70542e,handle(z),handle(z+.015),r);
       twig(0xd4ab5d,handle(z+.015),handle(z+.021),r-.001)
    }
    for(const z of [-.933,-.235,.093,.469,reach-.116]){
       for(let i=0;i<7;i++){
          const t=z+.013*i;
          twig(i===3?0xc7893c:i%2===0?0x9c3925:0x692615,handle(t),handle(t+.0128),.028-.0026*z)
       }
    }
 });
 const basket=bundle('水作 · 抄网',twig=>{
    const ring=(r,y,c,k)=>{
       let v=[r,y,0];
       for(let i=1;i<=36;i++){
          const t=i*PI/18,q=[cos(t)*r,y,sin(t)*r];twig(c,v,q,k);v=q
       }
    };
    ring(.493,.058,0x91683c,.017);
    ring(.478,.074,0xd8ae59,.009);
    ring(.441,.021,0x947148,.006);
    for(let i=0;i<32;i++){
       const t=i*PI/16;
       twig(0xb08447,[.492*cos(t),.055,.492*sin(t)],[.441*cos(t+.023),.019,.441*sin(t+.023)],.006,.004)
    }
    for(let i=-7;i<=7;i++){
       const x=i*.059,z=sqrt(.442**2-x*x),y=.009*x*x;
       twig(0xa7926b,[x,y,-z],[x,y,z],.0031,.0031,4);
       twig(0x716045,[-z,y+.004,x],[z,y+.004,x],.0031,.0031,4)
    }
    for(const sign of [-1,1]){
       // The bowed iron shank lies outside the mouth of the basket.
       twig(0x66492b,[sign*.446,.059,-.202],[sign*.438,.193,-.21],.014);
       twig(0x493e30,[sign*.438,.193,-.21],[sign*.236,.537,-.103],.011,.009);
       twig(0x574334,[sign*.236,.537,-.103],[sign*.022,.704,0],.009);
       for(let i=0;i<3;i++)twig(i===1?0xe4ba6b:0xa9331a,
          [sign*.443,.104+i*.018,-.205],[sign*.443,.121+i*.018,-.205],.019)
    }
 });
 const hook=bundle('水作 · 提绳',twig=>{
    for(const side of [-1,1]){
       twig(0x744535,[side*.022,0,0],[0,1,0],.008,.006);
       twig(0x963122,[0,.87,0],[0,1.042,0],.017,.015)
    }
 });
 const cradle=bundle('旧竹叉 · 搁网',twig=>{
    // The short rear fork takes the rod's weight while he is away.
    for(const sign of [-1,1]){
       twig(0x775229,[.35+sign*.133,0,.449],[.351,1.069,.487],.024,.016,8);
       twig(0x997445,[.351,1.034,.487],[.354+sign*.117,1.169,.487],.016,.013);
       twig(0x774027,[.354+sign*.113,1.167,.487],[.354+sign*.166,1.185,.487],.014,.013)
    }
    twig(0x725037,[.354,0,.72],[.351,1.041,.487],.019,.015,7);
    twig(0x986333,[.224,1.15,.487],[.485,1.15,.487],.014);
    for(let i=0;i<5;i++)
       twig(i%2?0x9b4926:0xd6b277,[.352,.986+i*.014,.487],[.352,1+i*.014,.487],.031,.03)
 });
 cradle.rotation.y=GardenSkimmer.home;
 return {pole,basket,hook,handle,cradle}
}

// A younger worker with his own pole. Only allocate a rig within
// sight of this court. Re-use it across walks and returns to the yard.
function makeHeng(T,parent,field,nav,sound){
 const {PI,sin,cos,atan2,hypot,min,max,abs,exp}=Math;
 const {stand,reach,face,newDay,step,lower}=GardenSkimmer;
 const {near}=GardenPaperBoat,norm=a=>atan2(sin(a),cos(a));
 const root=new T.Group(),body=new T.Group(),arm=new T.Group();
 const wrist=new T.Vector3(),hint=new T.Vector3(),tip=new T.Vector3();
 const bend=new T.Quaternion(),down=new T.Vector3(0,-1,0);
 const y=nav.floor(stand.x,stand.z,.097);
 root.name='海晏堂 · 阿衡';parent.add(root);root.add(body,arm);
 root.position.set(stand.x,y,stand.z);
 const man=field.visitor('heng');body.add(man.g);man.g.visible=true;
 field.shadow(body,0,0,.88,.716);
 let s=newDay(),talk=0,turn=0,nod=0,fear=0,work=1,noticed=false;
 let w=GardenHalfDay.ready(),owes=false,called=false,finished=false,thanks=false;
 const {pole,basket,hook,handle,cradle}=gardenSkimmerModel(T);
 root.add(cradle);
 arm.add(pole,basket,hook);
 const point=[new T.Vector3(),new T.Vector3()];
 const direct=(side)=>side>0?point[1]:point[0];
 function hands(){
    pole.updateMatrix();
    for(const side of [-1,1]){
       const z=(side>0?.138:.487)-s.extra;
       const v=direct(side);
       v.set(...handle(z)).applyMatrix4(pole.matrix);
       v.applyAxisAngle(up,arm.rotation.y-body.rotation.y);
       v.y-=.028;
       v.z-=.042
    }
 }
 const up=new T.Vector3(0,1,0);
 man.g.userData.storyHold=(side,bone,pole)=>{
    const q=direct(side);
    wrist.subVectors(q,bone.shoulder).clampLength(0,.568).add(bone.shoulder);
    bone.wrist.lerp(wrist,work);
    pole?.lerp(hint.set(.78*side,-.93,-.33),work)
 };
 man.g.userData.storyGrip=(side,palm,rig,i)=>{
    bend.setFromUnitVectors(down,hint.set(side<0?.395:-.46,side<0?.81:.67,.59).normalize());
    palm.quaternion.slerp(bend,work);
    const fingers=rig.tools[i]?.mesh?.morphTargetInfluences;
    if(fingers)fingers[4]+=(.863-fingers[4])*work
 };
 function arrange(){
    const a=s.raised*.297;
    arm.rotation.y=s.dir;
    pole.rotation.x=-a;
    // The heel pivots at the rear binding. The front cord hangs
    // from the tip, independently of the arm's pitch.
    const h=.28,rise=.087*s.raised;
    pole.position.set(0,rise+h*(-sin(a))+(1-cos(a))*(1.215+.127*h)-y,
       h*(1-cos(a))+(1.215+.127*h)*sin(a));
    // Move the shaft along itself through two stationary palms.
    pole.position.z+=s.extra;
    pole.position.y+=.127*s.extra;
    pole.updateMatrix();tip.set(...handle(reach)).applyMatrix4(pole.matrix);
    basket.position.set(0,s.y-y,hypot(s.x-stand.x,s.z-stand.z));
    hook.position.copy(basket.position);hook.position.y+=.704;
    const dy=tip.y-hook.position.y,dz=tip.z-hook.position.z;
    hook.rotation.x=atan2(dz,dy);hook.scale.y=hypot(dy,dz);
    hands()
 }
 function animate(b,p,dt,alarm){
    fear+=(+!!alarm-fear)*(1-exp(-dt*(alarm?6.5:2.4)));
    const toYou=face(w,p);
    const greet=talk>0&&w.mode!=='watch'||alarm;
    const aim=greet?toYou:w.mode==='watch'?face(w,GardenHalfDay.fountain)+.35*sin(.86*w.wait):
       w.mode==='walk'?w.dir:s.work==='reach'?face(stand,b):s.dir;
    const low=.06+.045*(1-s.raised);
    const moving=w.mode==='walk'||w.mode==='watch'||w.mode==='safe';
    if(!moving)w.dir=s.dir+.782+.066*s.raised;
    body.rotation.y=w.dir;
    body.position.set(w.x-stand.x,nav.floor(w.x,w.z,y)-y,w.z-stand.z);
    const wanted=max(-.85,min(.85,norm(aim-body.rotation.y)));
    turn+=(wanted-turn)*(1-exp(-dt*5.02));
    const slope=w.mode==='watch'?-.099-.048*cos(.927*w.wait):greet?.052:moving?.04:
       s.work==='lift'||s.work==='offer'?.156:.324;
    nod+=(slope-nod)*(1-exp(-dt*5.9));
    work=w.grip;
    arrange();
    man.pose({time:s.now,dt,phase:w.phase,lower:low*work+.174*fear,
       speed:w.speed,turn:0,look:turn,speak:talk>0?.38+.24*sin(15.43*s.now):0});
    man.head.rotation.x+=nod+.032*sin(s.now*2.6)
 }
 function reset(){
    s=newDay();w=GardenHalfDay.ready();talk=turn=nod=fear=0;work=1;noticed=false;
    owes=called=finished=thanks=false
 }
 function choice(p,book){
    if(near(w,p)>8.9||w.away||fear>.11)return null;
    if(book==='asked'&&w.mode==='watch'&&w.wait>.57&&!finished)return '一起看水';
    if(w.mode!=='rod')return null;
    if(book==='read'&&!owes)return '叫他来看看';
    if(!book&&s.work==='offer')return '听他念';
    return null
 }
 function answer(p,book,commit){
    const option=choice(p,book);
    if(!option)return '';
    if(!book&&commit('read')){
       owes=true;talk=3.87;
       return '阿衡|「歇半日，领衡儿看十二道水。」我爹的字。'
    }
    if(book==='read'&&commit('asked')){
       called=true;lower(s);talk=0;
       return '顺子|阿衡，把网搁下。站这儿，看得全。'
    }
    return ''
 }
 const allow=q=>nav.clear(q.x,q.z,nav.floor(q.x,q.z,y),.279);
 function update(b,p,dt,ctx){
    const dist=near(p,w);
    const aim=norm(atan2(w.x-p.x,p.z-w.z)-ctx.yaw);
    const alarm=!!(ctx.shot||ctx.armed&&abs(aim)<.4)&&dist<15.5;
    const close=ctx.free&&dist<9.1&&!alarm;
    const quiet=close&&!ctx.busy;
    talk=max(0,talk-dt);
    if(ctx.book==='asked')called=true;
    if(called&&ctx.book==='seen'&&dist>16)called=false;
    const prior=s.work,parked=called||w.mode!=='rod'||alarm;
    if(parked&&b.phase!=='basket'){
       s.signal=null;
       GardenHalfDay.park(s,dt)
    }else step(s,b,dt,alarm||called,dist>18);
    GardenHalfDay.step(w,s,dt,{p,horse:ctx.horse,alarm,invited:called,allow});
    let line=null;
    if((prior!=='lift'&&s.work==='lift')||s.signal==='back')sound.play('splash',0,{paper:true});
    if(alarm)talk=0;
    if(w.mode==='watch'&&ctx.book==='asked'&&ctx.twelve&&dist<11&&w.wait>1.14)finished=true;
    if(quiet&&!talk&&!w.away){
       if(owes){
          owes=false;
          line='阿衡|哪道水不出，他就得下去修。齐喷的样子，倒一回也没见过。'
       }else if(finished&&w.mode==='watch'&&ctx.book==='asked'&&ctx.commit('seen')){
          finished=false;
          line='阿衡|……十一、十二。爹，这回我替你看全了。'
       }else if(w.mode==='watch'&&w.wait>1.8&&!thanks&&ctx.book==='asked'&&!ctx.twelve){
          thanks=true;
          line=ctx.wet?'阿衡|我记得，那一声响，十二道水就全开了。':'阿衡|我在这儿等。开了水，你也一块儿看。'
       }else if(s.work==='offer'&&!s.admired){
          s.admired=true;
          line=ctx.book?'阿衡|我还认得，那半天假。':'阿衡|哎，这船底下有字。'
       }else if(!noticed&&!ctx.book&&b.phase==='sail'&&b.age>1.8&&b.age<12&&s.tries===0&&
             abs(aim)<2.25&&b.strokes>0&&w.mode==='rod'){
          noticed=true;
          const side=aim>.74?'右手边':aim<-.74?'左手边':'这儿';
          line='阿衡|哎，'+side+'！红角那只，拨给我瞧瞧。'
       }
    }
    if(line)talk=3.05;
    animate(b,p,dt,alarm);
    return line
 }
 function status(){return {work:s.work,raised:s.raised,dir:s.dir,x:s.x,y:s.y,z:s.z,
    tries:s.tries,handed:s.handed,noticed,speaking:talk>0,turn,fear,extra:s.extra,admired:s.admired,owes,
    keeper:{x:w.x,z:w.z,dir:w.dir,mode:w.mode,wait:w.wait,pace:w.speed,grip:w.grip,away:w.away}}}
 return {update,reset,status,choice,answer,get ready(){return s.work==='offer'},
    get holding(){return s.work==='lower'||s.work==='offer'||s.work==='lift'},
    send(){return lower(s)}}
}
