// 福海，沿南岸绕开枪卡。中段允许左右压舵，进出码头自动收舵。
function makeFuhai(T,scene,cam,nav,sound,options={},glare=()=>{},makeGun){
 const {min,max,sin,cos,PI,atan2}=Math, V=(...x)=>new T.Vector3(...x);
 const river=new T.CatmullRomCurve3([[1241,811],[1246,797],[1260,786],[1286,782],[1306,789],[1317,805],[1317,821.8]].map(([x,z])=>V(x,0,z)));
 const size=river.getLength(),a=V(),v=V(),focus=V();
 let boat,man,portrait,lastFace=-1,active=false,metres=0,effort=0,bias=0,time=0,pace=0,heading=0,lean=0,pass=0,waterline=-.8;
 const limit=x=>min(1,max(0,x));
 // 四处岸哨。第一枪露出射界，第二枪沿原船道逼近，第三枪落到锁定的舷侧。
 // 以航程触发，以时间结算。停船不会冻结枪火，也不会反复生成同一队人。
 const posts=[[11,1274,823,1],[37,1304,826,-1],[64,1334,826,1],[89,1292,825,-1]];
 let flash=0,pan=0,firstWatch=11,evaded=0,guard=0,volley=null,boost=0,shock=0,rock=0,notice=0,escaped=false;
 let impacts,details,arms,isle,strokes=GardenCrossing.create(size),rower=strokes.sample(),missing=0;
 const nearEye=V(),nearAt=V(),wrist=V();
 const clamp=(x,l,h)=>min(h,max(l,x));
 const narrowView=()=>limit((.88-cam.aspect)/.44);
 const channel=u=>7.5*limit((1-Math.abs(u*2-1))*2.7);
 function hint(touch){
   if(raising&&liftGun>.18)return '松手收回　·　按到底鸣枪';
   if(kick)return '白鹭惊飞　·　枪里空了';
   if(volley){
     if(!volley.i)return touch?'岸上举枪了！看水花，向另一舷推杆':'岸上举枪了！看水花，往另一舷压舵';
     if(clearLane())return '已偏离枪线　·　稳住船头';
     const left=volley.safe>0,bank=left?'右舷':'左舷';
     const key=touch?(left?'摇杆向左':'摇杆向右'):(left?'A 向左压舵':'D 向右压舵');
     return bank+'落弹　·　'+(guard===1||volley.t-volley.fired>.76||options.difficulty===0||options.captions?key:touch?'向另一舷推杆':'A / D 转向另一舷');
   }
   if(notice>0)return escaped?'躲过排枪　·　借势疾行':'船舷中弹　·　稳住再划';
   const bail=touch?'停桨，长按「舀水」':'停桨按住 E 舀水';
   if(rower.water>.78||rower.bail)return '船底进水　·　'+bail;
   if(rower.rolling&&rower.age<2.42)return '';
   if(rower.rolling&&(rower.age<12||rower.reach))return touch?'牙在脚边　·　停桨长按「捡牙」，或接着划':'牙在脚边　·　停桨按住 F 捡起，或接着划';
   if(rower.water>.52)return '脚底湿透了　·　'+bail;
   if(guard===posts.length)return (rower.grip?'枪声远了':touch?'向前推杆':'W 继续划')+'　·　向柳岸靠拢';
   if(!rower.strokes)return touch?'推杆或按「划船」起桨　·　左右避枪':'W 起桨　·　A 左舵　D 右舵';
   return touch?'按「划船」划桨　·　松手滑行':rower.grip>1.41?'W 连划　·　间歇松桨能划得更快':'W 划桨　·　松手滑行';
 }
 function clearLane(){
   return volley.safe*(bias-volley.base)>.31;
 }
 function readyShots(){
   arms??=makeFuhaiArms(T);
   impacts??=waterFire();
 }
 function waterFire(){
   // Three concurrent impacts, no per-frame meshes or textures. Expanding rings
   // follow the surface; the crown and droplets use ballistic trajectories.
   const group=new T.Group();group.name='福海 · 岸枪击水';scene.add(group);
   const material=(color,options={})=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,...options});
   const glow=material(0xffdc91,{blending:T.AdditiveBlending});
   const bolt=new T.CylinderGeometry(.019,.046,1,5);
   const ring=new T.RingGeometry(.87,1,72);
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
   const up=V(0,1,0),lookAt=V();
   const make=(geometry,mat)=>{
     const o=new T.Mesh(geometry,mat);group.add(o);o.visible=false;return o;
   };
   const slots=Array.from({length:3},(_,index)=>{
     const dart=make(bolt,glow),flare=new T.Sprite(arms.flame.clone());
     group.add(flare);flare.visible=false;
     const smoke=[0,1,2].map(j=>{
       const puff=new T.Sprite(new T.SpriteMaterial({map:fog,depthWrite:false,transparent:true,fog:false}));
       group.add(puff);puff.visible=false;puff.material.rotation=j*2.17;return puff
     });
     const mist=new T.Sprite(new T.SpriteMaterial({map:fog,depthWrite:false,transparent:true}));
     group.add(mist);mist.visible=false;
     const rings=[0,1,2].map(i=>{
       const r=make(ring,material(0xd6ebe8,{vertexColors:true}));
       r.rotation.set(-PI/2,0,index*2+i*1.64);return r;
     });
     const geo=new T.BufferGeometry(),list=[],tri=[],count=154;
     for(let j=0;j<count;j++){
       const t=j*2.39996+index*.69,fan=j<34,n=j*4;
       list.push({fan,x:sin(t),z:cos(t),rise:(fan?3.7:5.05)+1.53*sin(5.17*j)+.32*cos(t*9),spread:.78+.53*cos(1.86*j)+.6*+!fan,delay:.018*(j%5)});
       tri.push(n,n+1,n+2,n+2,n+1,n+3);
     }
     const vertices=new T.BufferAttribute(new Float32Array(count*12),3);
     geo.setIndex(tri);geo.setAttribute('position',vertices);
     const spray=make(geo,material(0xe5f1e7));spray.frustumCulled=false;
     function hide(){age=5;for(const puff of smoke)puff.visible=false;mist.visible=dart.visible=flare.visible=spray.visible=false;for(const r of rings)r.visible=false}
     let age=5,power=1,flight=.16,pan=0,played=false,distant=false,heard=false;
     const end=V(),start=V(),delta=V(),dir=V();
     function fire(from,to,strength){
       hide();power=strength;age=0;played=false;
       start.copy(from);end.copy(to);delta.subVectors(end,start);
       const length=delta.length();
       distant=length>140;
       flight=clamp(length/(distant?245:195),.15,distant?.93:.32);
       pan=clamp(lookAt.copy(from).project(cam).x,-1,1);
       heard=!distant;
       if(heard)sound.play('enemy',pan,{space:'water',distance:length*.71});
       flare.position.copy(start);
       dart.quaternion.setFromUnitVectors(up,dir.copy(delta).normalize());
       spray.position.copy(end);
       for(const r of rings)r.position.copy(end);
     }
     function tick(dt){
       if(age>3.85)return;
       age+=dt;
       const t=age-flight;
       if(!heard&&age>=.56){
         heard=true;sound.play('enemy',pan,{space:'water',distance:51})
       }
       for(let i=0;i<3;i++){
         const puff=smoke[i],a=age-.044*i,k=limit(a/.41);
         if(!(puff.visible=a>=0&&a<3.54))continue;
         puff.position.copy(start).addScaledVector(dir,k*(.15+i*.72));
         puff.position.x+=a*(.76+i*.123)-.37*i;puff.position.y+=a*(.66+.27*i);
         puff.scale.setScalar((2+1.17*i)*k+1.8*a);
         puff.material.opacity=.9*(1-a/3.54)**1.1;
         puff.material.color.setHex(options.flash!==0&&age<.29?0xffbc72:0xefefef);
       }
       if((flare.visible=options.flash!==0&&age<.53)){
         flare.scale.setScalar((distant?.48:1)*(11+8*sin(limit(age/.39)*PI)));
         flare.material.opacity=1-(age/.53)**1.37;
       }
       if((dart.visible=!distant&&options.flash!==0&&t<0)){
         const f=limit(age/flight);
         dart.position.copy(start).addScaledVector(delta,f-.5*min(f,.36));
         dart.scale.set(1,delta.length()*min(f,.36),1);
         return;
       }
       if(t<0)return;
       if(!played){
         const x=clamp(lookAt.copy(end).project(cam).x,-1,1);
         if(power>1)sound.play('pass',x);
         sound.play('oar',x);played=true;
       }
       if((mist.visible=t<.97)){
         const swell=limit(t*4.6);
         mist.position.copy(end);mist.position.y+=power*(.102+.44*swell-.17*t);
         mist.scale.setScalar(power*(.47+1.53*swell+1.29*t));
         mist.material.opacity=.94*(1-limit(t/.97))**1.42;
       }
       rings.forEach((r,i)=>{
         const wave=t-i*.126;
         if((r.visible=wave>=0&&wave<1.34)){
           r.scale.setScalar((.16+wave*2.22-wave*wave*.55)*power);
           r.material.opacity=(1-.16*i)*(1-wave/1.34)**2;
         }
       });
       if(!(spray.visible=t<1.37))return;
       spray.material.opacity=.95*(1-limit((t-.11)/1.18));
       for(let j=0;j<count;j++){
         const {fan,x,z,rise,spread,delay}=list[j],n=j*4;
         const a=max(0,t-delay),b=max(0,a-(fan?.135:.025));
         const y=max(0,(rise*a-4.905*a*a)*power),h=max(0,(rise*b-4.905*b*b)*power);
         const s=spread*a*power,w=spread*b*power;
         const r=(fan?.031:.016)*power*limit((y+h)*6);
         vertices.setXYZ(n,x*s+z*r,y,z*s-x*r);
         vertices.setXYZ(n+1,x*s-z*r,y,z*s+x*r);
         vertices.setXYZ(n+2,x*w+z*r*.41,h,z*w-x*r*.41);
         vertices.setXYZ(n+3,x*w-z*r*.41,h,z*w+x*r*.41);
       }
       vertices.needsUpdate=true;
     }
     return {hide,fire,tick};
   });
   // A single puff from the boat, anchored where the muzzle was at
   // discharge. It has no second report or incoming ball.
   const puff=new T.Sprite(new T.SpriteMaterial({map:fog,depthWrite:false,transparent:true,fog:false}));
   const spark=new T.Sprite(arms.flame.clone()),at=V();
   group.add(puff,spark);puff.visible=spark.visible=false;
   let burn=2;
   function report(point){
     at.copy(point);burn=0;group.visible=true;spark.position.copy(point);
     cloud(0)
   }
   function cloud(dt){
     if(burn>=1.72)return;
     burn+=dt;
     if((spark.visible=options.flash!==0&&burn<.146)){
       spark.material.opacity=1-burn/.146;spark.scale.setScalar(1.25-burn*5)
     }
     if((puff.visible=burn<1.72)){
       puff.position.copy(at);puff.position.y+=burn*.82;puff.position.x+=burn*.49;
       puff.scale.setScalar(.54+burn*1.34);puff.material.opacity=.92*(1-burn/1.72);
       puff.material.color.setHex(options.flash!==0&&burn<.147?0xffae67:0xe5e5e3)
     }
   }
   return {report,clear(){group.visible=false;burn=2;puff.visible=spark.visible=false;for(const s of slots)s.hide()},
     fire(i,from,to,k){group.visible=true;slots[i].fire(from,to,k)},
     tick(dt){if(group.visible){cloud(dt);for(const s of slots)s.tick(dt)}}};
 }
 const origin=V(),strike=V(),tangent=V();
 function crossfire(dt,p){
   flash=max(0,flash-dt*2.2);boost=max(0,boost-dt);shock=max(0,shock-dt);notice=max(0,notice-dt);
   rock*=Math.exp(-dt*4.5);
   if(!volley&&guard<posts.length&&metres>=(guard?posts[guard][0]:firstWatch)){
     const side=posts[guard][3],{x,z}=details.quay.center(guard++);
     const safe=bias>.12?-1:bias<-.12?1:side;
     volley={base:bias,safe,x,z,t:0,i:0,fired:0};
   }
   if(volley){
     const s=volley;
     s.t+=dt;
     // The boat is not the target point. Returning to the line it occupied
     // during the warning is dangerous; moving out leaves the spray behind.
     if(s.i<3&&s.t>=[1.06,2.19,3.61][s.i]){
       // At a broadside angle the canopy hides the far-side spray. Start
       // that column astern, so it breaks beyond the gunwale on screen.
       const j=s.i++,lat=[4.93-2.36*narrowView(),3.76-1.4*narrowView(),1.26][j];
       const stern=limit((-pan*s.safe-.12)/.78);
       const lead=[4.32-10.4*stern,3.44-8.58*stern,-1.61][j];
       const u=limit((metres+lead+pace*.17)/size);
       river.getPointAt(u,strike);river.getTangentAt(u,tangent);
       const drift=channel(u)*s.base-lat*s.safe;
       strike.x+=tangent.z*drift;strike.z-=tangent.x*drift;strike.y=waterline+.065;
       s.fired=s.t;flash=options.flash===0?0:1;
       details.quay.muzzle(guard-1,j,strike,origin);
       impacts.fire(j,origin,strike,j===2?1.66:1.41);
     }
     if(s.t>3.91){
       escaped=clearLane();notice=2.43;
       strokes.damage(!escaped);
       if(escaped){evaded++;boost=1.65}
       else {
         shock=1.29;rock=s.safe;
         sound.play('impact',s.safe*.69);
       }
       volley=null;
     }
   }
   impacts.tick(dt);
 }
 // A stray click should not consume the round needed on the far bank.
 // Hold the trigger to ship the oar and bring the gun up. The campaign
 // owns the cartridge, sound and alarm. Here we only pose it and show smoke.
 let piece,weapon,raising=false,liftGun=0,kick=0;
 function raise(name){
   if(kick||liftGun||!active)return;
   weapon=name;raising=true
 }
 function advanceGun(dt,held){
   if(!held)raising=false;
   kick=max(0,kick-dt);
   liftGun=limit(liftGun+dt*(raising?1/.59:kick>.34?0:-2.91));
 }
 function report(){
   raising=false;kick=.79;
   const muzzle=piece.muzzle();
   impacts.report(muzzle);glare(muzzle.x,muzzle.z,.82)
 }
 function holdGun(clock){
   piece.root.visible=liftGun>0;
   if(!liftGun)return;
   const u=liftGun*liftGun*(3-2*liftGun),back=limit((kick-.56)/.23);
   piece.root.position.set(-.231, .84+.38*u, .053-.097*back);
   piece.root.rotation.set(0,-.84-.225*u,0);
   piece.pose({time:clock,weapon,pitch:.07+.52*u,fire:back})
 }
 function build(){
   if(!boat){
      boat=iz(T,{seed:617,level:2});boat.name='顺子独渡 · 福海';scene.add(boat);
      man=za({...rV(1,2),job:'row',level:2});man.g.position.set(...boat.userData.deck.boatman);boat.add(man.g);
      portrait=fitPlayer(T,man.head,'s');
      piece=makeGun();piece.root.visible=false;
      man.g.add(piece.root);piece.bind(man.g);
      const grip=man.g.userData.storyHold;
      // Keep the left hand on the oar and use the same elbow solver as
      // the other garden actors when the free hand reaches for the bailer.
      man.g.userData.storyHold=(side,arm,pole)=>{
        if(liftGun)return grip(side,arm,pole);
        if(side<0||!rower.bail)return;
        const lift=sin(PI*rower.bail/1.36);
        wrist.set(-.055-.52*lift,.881+.127*lift,.358);
        arm.wrist.lerp(wrist,min(1,lift*5));pole.set(.56,-.52,-.92)
      };
      waterline=AgA;readyShots();details=makeFuhaiDetails(T,scene,boat,river,waterline,posts,nav,glare,arms);
   }
 }
 // Seen from the bank in memory. It can be the first time this asset
 // is needed on a later-chapter save. Never restart the crossing here.
 function echo(show,time=0){
   if(active)return;
   if(show){
     build();details.hide();
     boat.position.set(1316.32+.14*sin(time*.51),waterline+.024*sin(time*2.1),805.8);
     boat.rotation.set(.017*sin(time*1.74),.269,.024*cos(time*1.5),'YXZ');
     p1A(boat,boat.position.x,boat.position.z,.269,0,time)
   }
   if(boat){boat.visible=show;man.g.visible=!show}
 }
 // The approach and the crossing share a hull, a waterline and the
 // actual beginning of the curve. Do not start pursuit at the mooring.
 function moor(t){
   build();details.hide();boat.visible=true;man.g.visible=false;
   const q=river.getPointAt(0,a);
   boat.position.set(q.x,waterline+.025*sin(t*2),q.z);
   boat.rotation.set(.016*sin(t*1.26),PI*.5,.018*sin(t*2.1),'YXZ');
   p1A(boat,q.x,q.z,PI*.5,0,t);
   return boat.position
 }
 // Build the one boat while coming down the path, but do not put
 // anyone aboard, start the crossing or expose the lake watch.
 function prepare(renderer){
   if(active||boat||!renderer.compile||!renderer.extensions?.has('KHR_parallel_shader_compile'))return;
   build();details.hide();boat.visible=man.g.visible=false;
   renderer.compile(boat,cam,scene)
 }
 function reset(index,fallen=0){
   active=index===111;
   if(active)build();
   if(index===123&&!isle){
     // Loading at the bell must not build a second boat or a crew.
     readyShots();
     isle=makePengdaoWatch(T,scene,nav,arms,impacts,AgA)
   }
   isle?.show(index===123);
   missing=active?fallen:0;details?.reset(missing);if(man)man.g.visible=active;
   strokes=GardenCrossing.create(size);rower=strokes.sample();
   raising=false;liftGun=kick=0;if(piece)piece.root.visible=false;
   lastFace=-1;metres=bias=time=effort=pace=lean=pass=0;
   firstWatch=11;flash=pan=evaded=guard=boost=shock=rock=notice=0;volley=null;escaped=false;
   impacts?.clear();
   if(boat)boat.visible=active
 }
 function optics(x,y,z,tx,ty,tz,lens){
   cam.position.set(x,y,z);focus.set(tx,ty,tz);cam.lookAt(focus);cam.userData.lens=cam.fov=lens;
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 }
 function view(u=0,side=0){
   const h=heading+side+(side?0:pan-lean*.69),n=sin(h),c=cos(h),p=boat.position;
   // 竖屏多退一步，让贴近两舷的试射落点都留在视野里。
   const narrow=narrowView();
   const d=side===0?9.07+1.8*narrow+.31*min(boost,1)+.92*Math.abs(pan):7.2-2.85*u;
   optics(p.x-d*n,p.y+(side===0?3.84+.91*narrow+.93*limit(1-metres/4)+.45*Math.abs(pan):2.08-.66*u),p.z-d*c,
    p.x+sin(heading)*(side===0?1.3:-1.3),p.y+(side===0?1.48:1.25),p.z+cos(heading)*(side===0?1.3:-1.3),side===0?56+20*narrow:37);
 }
 function paint(dt,clock,p){
   const u=limit(metres/size);
   river.getPointAt(u,a);river.getTangentAt(u,v);
   const edge=limit((1-Math.abs(u*2-1))*2.7),side=bias*edge*7.5;
   a.x+=v.z*side;a.z-=v.x*side;
   heading=atan2(v.x,v.z)+lean*edge;
   const {x,z}=a;
   boat.position.set(x,waterline+.018*sin(2.44*clock),z);boat.rotation.set(.012*sin(time*1.74),heading,.011*cos(2.6*clock)-lean*.21+.127*rock*sin(20*(1.29-shock)),'YXZ');
   boat.rotation.z+=rower.heel;
   p1A(boat,x,z,heading,pace,clock);
   holdGun(clock);
   man.pose({time,dt:dt||.016,phase:0,speed:0,look:lean});
   const inhale=.5+.5*cos(time*1.74),lift=Math.exp(-((time%8.14-4.08)**2)/.93);
   const age=rower.rolling?rower.age:9;
   const wince=Math.exp(-(((age-.72)/.36)**2)),fold=Math.exp(-(((age-1.24)/.49)**2));
   const beat=Math.exp(-((sin(time*1.08+1.2)*10.83)**2));
   man.head.rotation.x+=.043*inhale-.072*lift+.45*min(1,rower.reach)+.29*fold-.076*wince;
   man.g.rotation.x=.285*fold+.53*min(1,rower.reach)+.168*sin(PI*rower.bail/1.36);
   man.g.rotation.z=.26*fold+.086*wince+.089*rock+.253*sin(PI*rower.bail/1.36);
   man.head.rotation.y-=.57*liftGun;
   man.head.rotation.y+=.34*fold+.086*sin(time*.681)+.14*lean;
   // The chase camera sees a 9 m distant nape. Keep the body and oars
   // continuous everywhere, and update every facial frame in a close shot.
   if(rower.rolling||rower.bail||time-lastFace>=.1){
     lastFace=time;
     portrait.act({t:clock,blink:max(wince,beat),open:.49*wince+.26*fold+.076+.18*effort*inhale+.05*lift,worry:.32*wince+.42+.17*lift,up:.22*lift-.11*inhale,
       look:lean+.113*sin(time*1.73),wide:.107+.091*lift,heat:.38,asym:.042,purse:.14*(1-inhale)})
   }
   p.x=x;p.z=z;p.y=boat.position.y+.36;p.dir=PI-heading;
   const next=guard<posts.length&&!volley?details.quay.center(guard):volley;
   let targetPan=0;
   if(next){
     const gap=volley?0:(guard?posts[guard][0]:firstWatch)-metres;
     const angle=atan2(next.x-x,next.z-z)-heading;
     const bearing=atan2(sin(angle),cos(angle)),angleLimit=.48-.38*narrowView();
     const sweep=limit(1-gap/(options.bob===0?6.38:4.86));
     targetPan=clamp(bearing-Math.sign(bearing)*min(angleLimit,Math.abs(bearing)), -1.42,1.42)*sweep;
   }
   pan+=(targetPan-pan)*(1-Math.exp(-dt*(volley?2.1:1.35)));
   view(0,0);
   if(rower.rolling||rower.bail){
     if(age<1.54){
       man.head.getWorldPosition(nearAt);nearAt.y+=.044;
       nearEye.set(.382,.068,.82).applyQuaternion(boat.quaternion).add(nearAt);
       optics(nearEye.x,nearEye.y,nearEye.z,nearAt.x,nearAt.y-.022-.031*fold,nearAt.z,41+13*narrowView());
     }
     const h=rower.age,beat=h>=1.54?limit((4.37-h)/.52):0;
     const peek=limit(max(rower.rolling?beat:0,rower.reach*1.7,sin(PI*rower.bail/1.36)));
     if(peek){
       boat.updateMatrixWorld(true);
       if(rower.bail){
         boat.localToWorld(nearEye.set(-2.38,2.57,-3.96));
         boat.localToWorld(nearAt.set(-.67,1.01,-1.95))
       }else{
         boat.localToWorld(nearEye.set(.18,1.174,-2.56));boat.localToWorld(nearAt.set(-.096,.389,-1.87))
       }
       cam.position.lerp(nearEye,peek);focus.lerp(nearAt,peek);cam.lookAt(focus);cam.updateMatrixWorld(true)
     }
   }
   details.pose(rower,cam,guard,volley,flash*2.4,origin,man)
 }
 function row(dt,clock,p,held,birdsNear){
   const edge=held('KeyQ');
   const rudder=+(held('KeyA')||held('ArrowLeft'))-+(held('KeyD')||held('ArrowRight'));
   advanceGun(dt,held('Fire')&&birdsNear);
   const row=!liftGun&&(held('KeyW')||held('ArrowUp')||edge);
   const act=strokes.step(dt,{row,bailing:held('KeyE')&&!row,search:rower.rolling&&held('KeyF')&&!row,wake:boost>0});
   rower=strokes.sample();metres=rower.distance;pace=rower.pace;effort=rower.weight;
   if(act.drop)sound.play('impact',-.32);
   if(rower.rolling&&rower.age>=1.91&&rower.age-dt<1.91)sound.play('tooth',-.19);
   if(act.taken)sound.play('ready');
   if(act.empty)sound.play('oar',-.65);
   time+=dt*(.048+1.13*effort);
   const n=Math.floor(time*1.74/PI);
   if(n>pass&&effort>.22)sound.play('oar',n%2?.38:-.38);
   pass=n;lean+=(rudder*.32-lean)*(1-Math.exp(-dt*3.8));
   bias=clamp(bias+lean*1.25*max(.6,min(1,pace))*dt,-1,1);
   if(edge&&!rudder&&!volley)bias*=Math.exp(-1.07*dt);
   crossfire(dt,p);
   if(metres>=size){
     active=boat.visible=false;impacts.clear();details.hide();
     sound.play('ready');return true
   }
   paint(dt,clock,p);return false
 }
 function flock(){
   const pt=river.getPointAt(9.8/size),d=river.getTangentAt(9.8/size);
   return {x:pt.x,z:pt.z,y:waterline,dx:d.x,dz:d.z}
 }
 function heard(move){
   if(!guard)firstWatch=({soft:15,lure:18,gun:8,rush:11})[move]
 }
 return {row,reset,prepare,paint,view,echo,moor,flock,heard,raise,report,get island(){return isle},get atTrigger(){return raising&&liftGun>=1},status:()=>({...rower,missing,firstWatch,guard,evaded,turn:volley?.safe||0,clear:!!volley&&clearLane()}),get evaded(){return evaded},get active(){return active},get left(){return Math.ceil(size-metres)},get ship(){return boat},
   get hint(){return hint(false)},get touchHint(){return hint(true)},get warning(){return !!volley}}
}
