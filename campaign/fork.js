// A diversion changes only what the rider follows. His current objective,
// live encounter, free movement and checkpoint stay intact until he acts.
function makeGardenFork(nav,streets,path){
 const main=makeGardenGuide(nav,streets,path);
 let side=null,goal=null,insideGallery=false;
 function select(mark){
   if(goal===mark)return;
   goal=mark;
   main.reset();
   if(!mark){side=null;return}
   const {x,z,name}=mark;
   // Subdivide a route to a landmark on demand. No path from the
   // previous chapter or required breadcrumb is part of this survey.
   goal={x,z,name,id:mark.id,i:1,arc:0};
   // The survey permits walking under the covered arcade. A horse's
   // head and the rider's eyes need more room outside its pillars.
   const road=mark.id!==3?streets:{
     free:(X,Z,r)=>(insideGallery||!(X>765-r&&X<798+r&&Z>1175&&Z<1180.82+r))&&streets.free(X,Z,r)
   };
   side=makeGardenGuide(nav,road,[[x,z+.4],[x,z]],true);
 }
 return {
   select,get goal(){return goal},
   reset(){(side||main).reset()},
   get waiting(){return (side||main).waiting},
   update(p,step,end,dt,blocked,air,door){
     if(!side)return main.update(p,step,end,dt,blocked,air,door);
     insideGallery=p.x>764.48&&p.x<798.55&&p.z>1174.87&&p.z<1181.34;
     side.update(p,1,1,dt,blocked,air,door);
     return step
   },
   points(i,end){return side?side.points(1,1):main.points(i,end)},
   target(i){return side?side.target(1):main.target(i)},
   beyond(i,end){return side?side.beyond(1,1):main.beyond(i,end)},
   info(p,yaw,i,task,foes){
     return side?side.info(p,yaw,1,goal,foes):main.info(p,yaw,i,task,foes)
   },
   readGround(p,yaw,i,task,signs){
     return side?side.readGround(p,yaw,1,goal,[]):main.readGround(p,yaw,i,task,signs)
   }
 }
}

// Two short whistles. The hitch, horse and groom are one place in the
// garden, whether or not the player chose to follow the sound.
function makeEastPaddock(T,layer,nav,streets,person,sound){
 const {min,max,hypot,cos,sin,atan2,exp,PI}=Math;
 const turn=(a,b,w)=>a+atan2(sin(b-a),cos(b-a))*w;
 const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t));
 const mark={id:3,name:'御河东路 · 马夫',x:778.36,z:1182.62};
 const centre={x:781,z:1182.15},floor=nav.floor(centre.x,centre.z);
 const target={object:true,device:'pin',x:780.67,z:1182.15,y:floor+1.99,w:.279,h:.369,hp:1,dist:100};
 const start={x:779.92,z:1184.1};
 const hand=new T.Vector3();
 let scene,runner,groom,ring,rope,streamer,enabled=false,near=false,found=false;
 let age=0,after=0,second=false,heard=false,shouted=false,freed='',leaving=false;
 const root=new T.Group();root.name='御河东路 · 两声短哨';layer.add(root);root.visible=false;
 function build(){
   scene=new T.Group();root.add(scene);
   const model=makeGardenModeler(T,new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.09}));
   const wood=0x713520,iron=0x2f211d,bronze=0xc68736,red=0xce3315;
   scene.position.set(centre.x,floor,centre.z);
   // The hanging red pin sits proud of the post on the side of the path.
   model(scene,({box,orb,post})=>{
     box(wood,0,1.25,0,.262,2.49,.262);
     box(0x938675,0,.185,0,.44,.37,.44);
     box(0xb8a784,0,.386,0,.4,.04,.4);
     for(const y of [.465,1.06,1.56,2.38,2.5])box(iron,0,y,0,.29,.077,.29);
     for(const y of [.465,1.06,1.56,2.38])for(const s of [-1,1])orb(bronze,-.148,y,.087*s,.019);
     box(wood,-.149,2.395,0,.65,.121,.142);
     box(iron,-.172,1.593,0,.039,.432,.045);
     for(const y of [1.515,1.63,1.745])box(bronze,-.181,y,0,.05,.037,.089);
     post(bronze,0,2.618,0,.08,.17,.197);orb(bronze,0,2.764,0,.096);
     box(iron,-.343,2.269,0,.046,.22,.047);
     box(0xb04718,-.165,1.299,0,.095,.21,.099);
     // Short broken rail with iron straps and splintered ends.
     box(wood,-.007,.78,-.684,.112,.144,1.2);
     for(const z of [-.22,-1.07])box(iron,-.007,.78,z,.139,.166,.068);
     for(let j=0;j<4;j++)box(0xc69764,-.052+j*.028,.759+j*.014,-1.232,.023,.055,.18+.153*sin(j*2));
     for(let j=0;j<3;j++)box(0xb0976d,-.15+j*.082,.015,-1.25+j*.06,.046,.018,.46,.022);
     for(const z of [-.2,.2])box(0x62584c,0,.036,z,.52,.072,.096)
   });
   ring=model(scene,({box,add,orb})=>{
     add(new T.TorusGeometry(.18,.036,7,24),0xf0ad52,0,0,0,0,PI/2);
     for(const side of [-1,1]){
       add(new T.BoxGeometry(.065,.124,.26),0xec2812,-.045,.053,.153*side,side*.43);
       add(new T.BoxGeometry(.063,.089,.17),0xc11708,-.042,.106,.18*side,-side*.22)
     }
     box(red,-.032,0,0,.067,.43,.112);
     box(0xe55916,-.032,.14,0,.072,.061,.21);
     for(let j=0;j<3;j++)box(0xf4b346,-.074,.04-j*.041,0,.022,.022,.143);
     orb(0xcc7d23,-.076,-.182,0,.029)
   });
   ring.name='挂着红布的闸销';
   streamer=model(scene,({add})=>{
     for(const s of [-1,1]){
       add(new T.BoxGeometry(.044,.431,.092),0xe9330d,-.034,-.132,.127*s,-s*.38);
       add(new T.BoxGeometry(.048,.031,.094),0xf69c2b,-.036,-.304,.195*s,-s*.38)
     }
   });
   runner=X8A(1);runner.g.name='驮马 · 墨子';root.add(runner.g);
   rope=makeBridgeTie(T,runner);rope.root.position.set(centre.x-.16,floor+1.34,centre.z+.12);
   rope.root.name='红绳 · 挂住的口衔';
   groom=person(1843,{role:'gardener',level:1,age:52,job:'empty'});groom.g.name='马夫 · 田叔';root.add(groom.g);
   groom.g.userData.storyHold=(side,arm)=>{
     const escape=freed?smooth(after/.53):0;
     arm.wrist.lerp(hand.set(side*.163,1.284+.064*side,.45),1-escape)
   }
 }
 function reset(active){
   root.visible=false;enabled=active;near=found=second=heard=shouted=leaving=false;
   age=after=0;freed='';target.hp=1;target.masked=0;target.dist=100;
   if(!active)return;
   streets.place({x:centre.x,y:floor+1,z:centre.z,w:.18,d:.18,h:1,s:0,c:1});
   streets.place({x:centre.x,y:floor+.78,z:centre.z-.72,w:.074,d:.61,h:.079,s:0,c:1});
 }
 function reveal(){
   if(root.visible)return;
   if(!scene)build();
   root.visible=true;runner.g.visible=groom.g.visible=true;
   runner.g.position.set(start.x,nav.floor(start.x,start.z),start.z);
   runner.g.rotation.set(0,PI/2,0);
   groom.g.position.set(780.45,nav.floor(780.45,1181.42),1181.42);
   groom.g.rotation.set(0,.43,0)
 }
 function tick(dt,p,yaw,clock,busy,say){
   if(!enabled)return;
   const d=target.dist=hypot(p.x-target.x,p.z-target.z);
   age+=dt;
   if(!freed&&!heard&&!busy&&(age>5.6||d<26)){
     sound.play('whistle',sin(atan2(mark.x-p.x,p.z-mark.z)-yaw)*.75,{distance:min(28,d)});heard=true;age=0
   }
   if(heard&&!second&&age>.67&&!busy&&!freed){
     second=true;sound.play('whistle',sin(atan2(mark.x-p.x,p.z-mark.z)-yaw)*.75,{distance:min(26,d)});
     if(d>29)say('顺子|两声短哨……田叔还在河边。',3.8)
   }
   if(d<79&&!found){found=true;reveal()}
   if(!found)return;
   if(!freed&&!shouted&&!busy&&d<20){
     shouted=true;say('田叔|缰绳卡死了！顺子，瞧见红布底下那根销子没？',4.3)
   }
   near=!freed&&d<3.36&&Math.abs(p.y-floor)<1.3&&nav.line(p.x,p.z,780.36,1182.15,.22,p.y)&&
     streets.reach(new T.Vector3(p.x,p.y+1.26,p.z),new T.Vector3(target.x,target.y,target.z))>=hypot(d,p.y+1.26-target.y)-.04;
   if(freed)after+=dt;
   if(d>88&&freed){root.visible=false;enabled=false;return}
   if(!root.visible)return;
   const release=freed?smooth(after/.63):0;
   ring.position.set(-.33-.165*release,1.99-1.79*release,.091*release);
   ring.rotation.set(.08*sin(clock*3.2),0,.072*sin(clock*2)+1.58*release);
   streamer.position.copy(ring.position);streamer.position.y-=.116;
   streamer.rotation.x=.29*sin(clock*3.94);streamer.visible=release<.91;
   const h=runner.g.position;
   const pace=freed?(freed==='shot'?7.83:6.62)*smooth((after-.36)/.94):0;
   if(pace>0&&!leaving){
     const x=h.x+dt*pace;
     if(x>816||!nav.line(h.x,h.z,x,h.z,.46,h.y)){
       leaving=true
     }else{
       h.x=x;h.y=nav.floor(x,h.z,h.y);
       if(h.x>808&&d>26)runner.g.visible=false
     }
   }
   if(runner.g.visible){
     runner.pose(dt,leaving?0:pace,clock,{ride:false,rest:!pace||leaving,
       floor:(u,v)=>max(-.15,min(.15,nav.floor(h.x+v,h.z-u,h.y)-h.y)),
       onStep:k=>{if(!k&&pace>2&&d<23&&h.x<centre.x+21)sound.hoof(.42)}
     })
   }
   rope.pose(dt,!freed);
   const man=groom.g.position;
   const look=!freed?.43:after>1.05&&man.x<810?PI/2:atan2(h.x-man.x,h.z-man.z);
   groom.g.rotation.y=turn(groom.g.rotation.y,look,1-exp(-dt*5.8));
   const go=freed&&after>1.38&&man.x<810&&nav.line(man.x,man.z,man.x+3*dt,man.z,.38,man.y);
   if(go){man.x+=dt*3;man.y=nav.floor(man.x,man.z,man.y)}
   groom.pose({time:clock,dt,speed:go?3:0,phase:after*1.7,look:freed?0:-.23,lower:.142*(1-release)});
 }
 function release(method){
   if(!enabled||!target.hp||!found)return false;
   target.hp=0;near=false;freed=method;after=0;
   sound.play('clasp');sound.play('neigh',.25,{distance:target.dist,fright:method==='shot'});
   return true
 }
 return {reset,tick,release,mark,get active(){return enabled&&!freed},get answered(){return freed&&after<5.8},get heard(){return second},get prompt(){return second&&age<12&&target.dist<92},get near(){return near},
   get pin(){return enabled&&found&&target.hp?target:null},
   status(){return enabled?{heard:second,near,found,freed,pin:target.hp?[target.x,target.y,target.z]:null,horse:found?[runner.g.position.x,runner.g.position.z]:null}:null}
 }
}
