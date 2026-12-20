// 福海，沿南岸绕开枪卡。中段允许左右压舵，进出码头自动收舵。
function makeFuhai(T,scene,cam,nav,sound){
 const {min,max,sin,cos,PI,atan2}=Math, V=(...x)=>new T.Vector3(...x);
 const river=new T.CatmullRomCurve3([[1241,811],[1246,797],[1260,786],[1286,782],[1306,789],[1317,805],[1317,821.8]].map(([x,z])=>V(x,0,z)));
 const size=river.getLength(),a=V(),v=V(),focus=V();
 let boat,man,portrait,active=false,metres=0,effort=0,bias=0,time=0,pace=0,heading=0,lean=0,pass=0,waterline=-.8;
 const limit=x=>min(1,max(0,x));
 // 四处岸哨。第一枪露出射界，第二枪沿原船道逼近，第三枪落到锁定的舷侧。
 // 以航程触发，以时间结算。停船不会冻结枪火，也不会反复生成同一队人。
 const posts=[[11,1254,822,1],[37,1288,829,-1],[64,1324,829,1],[89,1306,827,-1]];
 let evaded=0,guard=0,volley=null,boost=0,shock=0,rock=0,loss=0,notice=0,escaped=false;
 let impacts;
 const clamp=(x,l,h)=>min(h,max(l,x));
 const narrowView=()=>limit((.88-cam.aspect)/.44);
 const channel=u=>7.5*limit((1-Math.abs(u*2-1))*2.7);
 function hint(touch){
   if(volley){
     const left=volley.safe>0;
     if(clearLane())return '已偏离枪线　·　稳住船头';
     const key=touch?(left?'摇杆向左':'摇杆向右'):(left?'A 向左压舵':'D 向右压舵');
     return '岸上排枪　·　'+key+(left?' ←':' →');
   }
   if(notice>0)return escaped?'躲过排枪　·　借势疾行':'船舷中弹　·　稳住再划';
   if(guard===posts.length)return '枪声远了　·　向柳岸靠拢';
   return touch?'向前推杆划船　·　左右避枪':'按住 W 或 Q 划船　·　A / D 避枪';
 }
 function clearLane(){
   return volley.safe*(bias-volley.base)>.31;
 }
 function waterFire(){
   // Three concurrent impacts, no per-frame meshes or textures. Expanding rings
   // follow the surface; the crown and droplets use ballistic trajectories.
   const group=new T.Group();group.name='福海 · 岸枪击水';scene.add(group);
   const material=(color,options={})=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,...options});
   const glow=material(0xffdc91,{blending:T.AdditiveBlending});
   const bolt=new T.CylinderGeometry(.012,.026,1,5);
   const burst=new T.SphereGeometry(1,8,6),ring=new T.RingGeometry(.87,1,72);
   // An irregular foamy rim rather than three perfectly concentric bright circles.
   const rim=ring.getAttribute('position'),tints=[];
   for(let i=0;i<rim.count;i++){
     const t=atan2(rim.getX(i),rim.getY(i)),g=.63+.19*sin(11*t)+.12*cos(17*t)+.06*cos(27*t);
     const r=1+.012*sin(t*5)+.021*cos(t*3)+(i>72?.039:.072)*cos(16*t);
     rim.setXY(i,r*rim.getX(i),r*rim.getY(i));tints.push(.84,.94,.97,i>72?g:.12*g);
   }
   ring.setAttribute('color',new T.Float32BufferAttribute(tints,4));
   // A single shared canvas gives the atomised spray a soft edge. Keep all
   // cosmetic noise local, so the battle simulation never consumes a random roll.
   const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
   const ctx=canvas.getContext('2d');
   let seed=111;
   const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
   for(let i=0;i<276;i++){
     const a=rand()*2*PI,r=Math.sqrt(rand()),y=64+47*sin(a)*r;
     const x=64+cos(a)*r*(27+.22*y),w=2+rand()*14;
     const gradient=ctx.createRadialGradient(x,y,0,x,y,w);
     gradient.addColorStop(0,'rgba(242,251,249,.25)');gradient.addColorStop(1,'rgba(173,218,207,0)');
     ctx.fillStyle=gradient;ctx.fillRect(x-w,y-w,w*2,w*2);
   }
   const fog=new T.CanvasTexture(canvas);
   const up=V(0,1,0),dir=V(),lookAt=V();
   const make=(geometry,mat)=>{
     const o=new T.Mesh(geometry,mat);group.add(o);o.visible=false;return o;
   };
   const slots=Array.from({length:3},(_,index)=>{
     const dart=make(bolt,glow),flare=make(burst,material(0xffbf68,{blending:T.AdditiveBlending}));
     const mist=new T.Sprite(new T.SpriteMaterial({map:fog,depthWrite:false,transparent:true}));
     group.add(mist);mist.visible=false;
     const rings=[0,1,2].map(i=>{
       const r=make(ring,material(0xd6ebe8,{vertexColors:true}));
       r.rotation.set(-PI/2,0,index*2+i*1.64);return r;
     });
     const geo=new T.BufferGeometry(),list=[],tri=[],count=96;
     for(let j=0;j<count;j++){
       const t=j*2.39996+index*.69,fan=j<22,n=j*4;
       list.push({fan,x:sin(t),z:cos(t),rise:(fan?3.7:5.05)+1.53*sin(5.17*j)+.32*cos(t*9),spread:.78+.53*cos(1.86*j)+.6*+!fan,delay:.018*(j%5)});
       tri.push(n,n+1,n+2,n+2,n+1,n+3);
     }
     const vertices=new T.BufferAttribute(new Float32Array(count*12),3);
     geo.setIndex(tri);geo.setAttribute('position',vertices);
     const spray=make(geo,material(0xe5f1e7));spray.frustumCulled=false;
     function hide(){mist.visible=dart.visible=flare.visible=spray.visible=false;for(const r of rings)r.visible=false}
     let age=4,power=1,flight=.16,pan=0,played=false;
     const end=V(),start=V(),delta=V();
     function fire(from,to,strength){
       hide();power=strength;age=0;played=false;
       start.copy(from);end.copy(to);delta.subVectors(end,start);
       const length=delta.length();
       flight=clamp(length/206,.117,.25);
       pan=clamp(lookAt.copy(from).project(cam).x,-1,1);
       sound.play('enemy',pan,{space:'water',distance:length});
       flare.position.copy(start);
       dart.quaternion.setFromUnitVectors(up,dir.copy(delta).normalize());
       spray.position.copy(end);
       for(const r of rings)r.position.copy(end);
     }
     function tick(dt){
       if(age>2.02)return;
       age+=dt;
       const t=age-flight;
       if((flare.visible=age<.21)){
         flare.scale.setScalar(.33+.43*sin(age*15));
         flare.material.opacity=1-age/.21;
       }
       if((dart.visible=t<0)){
         const f=limit(age/flight);
         dart.position.copy(start).addScaledVector(delta,max(.02,f-.043));
         dart.scale.set(1,delta.length()*min(f,.112),1);
         return;
       }
       if(!played){
         const x=clamp(lookAt.copy(end).project(cam).x,-1,1);
         if(power>1)sound.play('pass',x);
         sound.play('oar',x);played=true;
       }
       if((mist.visible=t<.97)){
         const swell=limit(t*4.6);
         mist.position.copy(end);mist.position.y+=power*(.102+.44*swell-.17*t);
         mist.scale.setScalar(power*(.47+1.1*swell+1.29*t));
         mist.material.opacity=.94*(1-limit(t/.97))**1.42;
       }
       rings.forEach((r,i)=>{
         const wave=t-i*.126;
         if((r.visible=wave>=0&&wave<1.34)){
           r.scale.setScalar((.16+wave*2.22-wave*wave*.55)*power);
           r.material.opacity=(.8-.16*i)*(1-wave/1.34)**2;
         }
       });
       if(!(spray.visible=t<1.37))return;
       spray.material.opacity=.68*(1-limit((t-.11)/1.18));
       for(let j=0;j<count;j++){
         const {fan,x,z,rise,spread,delay}=list[j],n=j*4;
         const a=max(0,t-delay),b=max(0,a-(fan?.128:.016));
         const y=max(0,(rise*a-4.905*a*a)*power),h=max(0,(rise*b-4.905*b*b)*power);
         const s=spread*a*power,w=spread*b*power;
         const r=(fan?.026:.014)*power*limit((y+h)*6);
         vertices.setXYZ(n,x*s+z*r,y,z*s-x*r);
         vertices.setXYZ(n+1,x*s-z*r,y,z*s+x*r);
         vertices.setXYZ(n+2,x*w+z*r*.41,h,z*w-x*r*.41);
         vertices.setXYZ(n+3,x*w-z*r*.41,h,z*w+x*r*.41);
       }
       vertices.needsUpdate=true;
     }
     return {hide,fire,tick};
   });
   return {clear(){group.visible=false;for(const s of slots)s.hide()},
     fire(i,from,to,k){group.visible=true;slots[i].fire(from,to,k)},
     tick(dt){if(group.visible)for(const s of slots)s.tick(dt)}};
 }
 const origin=V(),strike=V(),tangent=V();
 function crossfire(dt,p){
   boost=max(0,boost-dt);shock=max(0,shock-dt);notice=max(0,notice-dt);
   rock*=Math.exp(-dt*4.5);
   if(!volley&&guard<posts.length&&metres>=posts[guard][0]){
     const [,x,z,side]=posts[guard++];
     const safe=bias>.12?-1:bias<-.12?1:side;
     volley={base:bias,safe,x,z,t:0,i:0};
   }
   if(volley){
     const s=volley;
     s.t+=dt;
     // The boat is not the target point. Returning to the line it occupied
     // during the warning is dangerous; moving out leaves the spray behind.
     if(s.i<3&&s.t>=[0,.78,1.93][s.i]){
       const j=s.i++,lat=[4.5-1.59*narrowView(),3.18-.85*narrowView(),1.65][j];
       const u=limit((metres+[5.9,3.1,.31][j]+pace*.17)/size);
       river.getPointAt(u,strike);river.getTangentAt(u,tangent);
       const drift=channel(u)*s.base-lat*s.safe;
       strike.x+=tangent.z*drift;strike.z-=tangent.x*drift;strike.y=waterline+.065;
       const x=s.x+(j-1)*1.31;
       origin.set(x,max(nav.floor(x,s.z),0)+1.47,s.z);
       impacts.fire(j,origin,strike,j===2?1.24:1);
     }
     if(s.t>2.17){
       escaped=clearLane();notice=1.37;
       if(escaped){evaded++;boost=1.65}
       else {
         const n=max(0,min(7,28-loss,p.hp-1));
         loss+=n;p.hp-=n;
         shock=1.29;rock=s.safe;
         sound.play('impact',s.safe*.69);
       }
       volley=null;
     }
   }
   impacts.tick(dt);
 }
 function reset(index){
   active=index===111;
   if(active&&!boat){
      boat=iz(T,{seed:617,level:2});boat.name='顺子独渡 · 福海';scene.add(boat);
      man=za({...rV(1,2),job:'row',level:2});man.g.position.set(...boat.userData.deck.boatman);boat.add(man.g);
      portrait=fitPlayer(T,man.head,'s');
      waterline=AgA;impacts=waterFire();
   }
   metres=bias=time=effort=pace=lean=pass=0;
   evaded=guard=boost=shock=rock=loss=notice=0;volley=null;escaped=false;
   impacts?.clear();
   if(boat)boat.visible=active
 }
 function optics(x,y,z,tx,ty,tz,lens){
   cam.position.set(x,y,z);focus.set(tx,ty,tz);cam.lookAt(focus);cam.userData.lens=cam.fov=lens;
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 }
 function view(u=0,side=0){
   const h=heading+side,n=sin(h),c=cos(h),p=boat.position;
   // 竖屏多退一步，让贴近两舷的试射落点都留在视野里。
   const narrow=narrowView();
   const d=side===0?8.72+1.8*narrow+.31*min(boost,1):7.2-2.85*u;
   optics(p.x-d*n,p.y+(side===0?4.65+.91*narrow:2.08-.66*u),p.z-d*c,
    p.x+sin(heading)*(side===0?1:-1.3),p.y+(side===0?.81:1.25),p.z+cos(heading)*(side===0?1:-1.3),side===0?55+20*narrow:37);
 }
 function paint(dt,clock,p){
   const u=limit(metres/size);
   river.getPointAt(u,a);river.getTangentAt(u,v);
   const edge=limit((1-Math.abs(u*2-1))*2.7),side=bias*edge*7.5;
   a.x+=v.z*side;a.z-=v.x*side;
   heading=atan2(v.x,v.z)+lean*edge;
   const {x,z}=a;
   boat.position.set(x,waterline+.018*sin(2.44*clock),z);boat.rotation.set(.012*sin(time*1.74),heading,.011*cos(2.6*clock)-lean*.21+.127*rock*sin(20*(1.29-shock)),'YXZ');
   p1A(boat,x,z,heading,pace,clock);
   man.pose({time,dt:dt||.016,phase:0,speed:0,look:lean});
   const inhale=.5+.5*cos(time*1.74),lift=Math.exp(-((time%8.14-4.08)**2)/.93);
   const beat=Math.exp(-((sin(time*1.08+1.2)*10.83)**2));
   man.head.rotation.x+=.043*inhale-.072*lift;
   man.head.rotation.y+=.086*sin(time*.681)+.14*lean;
   portrait.act({t:clock,blink:beat,open:.076+.18*effort*inhale+.05*lift,worry:.42+.17*lift,up:.22*lift-.11*inhale,
     look:lean+.113*sin(time*1.73),wide:.107+.091*lift,heat:.38,asym:.042,purse:.14*(1-inhale)});
   p.x=x;p.z=z;p.y=boat.position.y+.36;p.dir=PI-heading;
   view(0,0)
 }
 function row(dt,clock,p,held){
   const edge=held('KeyQ');
   const rudder=+(held('KeyA')||held('ArrowLeft'))-+(held('KeyD')||held('ArrowRight'));
   const go=+(!!rudder||edge||held('KeyW')||held('ArrowUp')||held('KeyE'));
   effort+=(go-effort)*(1-Math.exp(-dt*(go?3:1.6)));
   pace=effort*(held('ShiftLeft')||held('ShiftRight')?6.2:4.95)*(.97+.12*cos(time*1.74))*(1+min(1,boost)*.29-min(1,shock)*.35);
   time+=dt*(.048+1.386*effort);metres+=pace*dt;
   const n=Math.floor(time*1.74/PI);
   if(n>pass&&effort>.22)sound.play('oar',n%2?.38:-.38);
   pass=n;lean+=(rudder*.32-lean)*(1-Math.exp(-dt*3.8));
   bias=clamp(bias+lean*.32*pace*dt,-1,1);
   if(edge&&!rudder&&!volley)bias*=Math.exp(-1.07*dt);
   crossfire(dt,p);
   if(metres>=size){
     active=boat.visible=false;impacts.clear();p.hp+=loss;
     sound.play('ready');return true
   }
   paint(dt,clock,p);return false
 }
 return {row,reset,paint,view,get evaded(){return evaded},get active(){return active},get left(){return Math.ceil(size-metres)},get ship(){return boat},
   get hint(){return hint(false)},get touchHint(){return hint(true)},get warning(){return !!volley}}
}
