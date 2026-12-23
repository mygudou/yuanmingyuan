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

// Project only the next stride onto the hitch. The front of a horse
// is ahead of its rider. A tangential pass or moving away from the post
// must work even from a save made with the rider right against it.
function shortOfHitch(p,heading,post,ride,speed,dt){
 const x=post.x-p.x,z=post.z-p.z;
 if(!speed||Math.abs(x)>12||Math.abs(z)>12)return speed;
 const s=Math.sin(heading),c=Math.cos(heading);
 const along=x*s-z*c,side=Math.abs(x*c+z*s),width=ride?.746:.531;
 if(along<=0||side>=width)return speed;
 const clearance=(ride?1.415:.605)+Math.sqrt(Math.max(0,width*width-side*side));
 const room=along-clearance;
 if(room<=.001)return 0;
 // Brake to a quiet halt without taking direction away from the player.
 const brake=ride?13.6:14.4;
 return Math.min(speed,room/dt,Math.sqrt(2*brake*room))
}

// A folded tie around the brass ring. Both loops close under the knot.
// The two free cuts carry a sewn edge, a faded yellow thread near the
// end and a shallow notch where the strip was torn from a wider cloth.
function makeHitchRibbon(T,base){
  const g=new T.BufferGeometry(),positions=[],faces=[],dyes=[],strips=[];
  const tint=new T.Color(),N=24,W=12;
  for(const side of [-1,1])for(const loop of [true,false]){
    const start=positions.length/3;
    for(let i=0;i<=N;i++)for(let j=0;j<=W;j++){
       positions.push(0,0,0);
       const k=start+i*(W+1)+j;
       if(i<N&&j<W)faces.push(k,k+1,k+W+1,k+W+1,k+1,k+W+2);
       const end=i===N,edge=!j||j===W,hem=!loop&&(i===N-2||i===N-4);
       const c=hem?0xf8b752:edge?0xff6329:end&&!loop?0xc84720:
         loop&&i>N*.54?0xbd1e0e:side>0?0xf4340d:0xe9240b;
       tint.set(c).multiplyScalar(1+.066*Math.sin(i*6.037+j*3.641)+.045*Math.sin(i*5.324+j*11));
       dyes.push(tint.r,tint.g,tint.b)
    }
    strips.push({side,start,loop})
  }
  g.setIndex(faces);
  g.setAttribute('color',new T.Float32BufferAttribute(dyes,3));
  const p=new T.Float32BufferAttribute(positions,3);
  g.setAttribute('position',p);
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.72});
  const mesh=new T.Mesh(g,mat);
  mesh.name='闸销 · 朱绦';base.add(mesh);
  let last=-3;
  const {sin,cos,PI}=Math;
  mesh.userData.wave=(t,first=false)=>{
    if(!first&&t>=last&&t-last<.027)return;
    last=t;
    for(const {side,start,loop} of strips){
       if(loop&&!first)continue;
       for(let i=0;i<=N;i++){
         const u=i/N,a=u*PI,bend=sin(a),wave=sin(4.58*t-5*u+.69*side);
         const flutter=.68*wave+.32*sin(8.54*t-7.21*u);
         for(let j=0;j<=W;j++){
           const v=j/W*2-1,k=start+i*(W+1)+j;
           const fold=.013*sin(5.6*v+a+side)+.005*cos(10.3*v-2*a);
           if(loop){
              const w=.026+.048*bend;
              p.setXYZ(k,-.073-.045*cos(a)+fold*(.6+.4*bend)+.013*v,
                 .068+.029*cos(a)+(.056+.013*side)*bend+v*w,
                 side*(.023+.205*bend+.019*v*(1-2*u)))
           }else{
              const w=.044+.014*u;
              const cut=i===N?.029*(1-Math.abs(v))+.007*sin(33*j+side):0;
              const twist=u*(.43*flutter+.23*side);
              p.setXYZ(k,-.086-u*u*(.09+.07*flutter)+fold+v*w*sin(twist),
                 .071-u*(.432+.027*side)+cut+.017*v*u+.015*wave*u*u,
                 side*(.024+.117*u+.031*sin(a*1.37)+.024*u*u*wave)+v*w*cos(twist))
           }
         }
       }
    }
    p.needsUpdate=true;g.computeVertexNormals();
    if(first)g.boundingSphere=new T.Sphere(new T.Vector3(),.75)
  };
  mesh.userData.wave(0,true);
  return mesh
}

// Visible columns of the 值房 adjoining the hitch. The walk mesh
// represents the enclosed room. Its eaves, porch and open bays use
// the same dimensions, taper and ring profiles as the near-detail model.
function eastVeranda(){
 const {abs,min,max,cos,sin,PI,hypot}=Math;
 const width=24.78,depth=5.76,top=3.492,floor=.42,scale=top/5.12;
 const centreX=781.71,centreZ=1176.69,side=depth*.5;
 const half=width*.5-depth*.19,span=2*half/9.13;
 const shaft=.238*scale,posts=[];
 const row=Array.from({length:10},(_,i)=>centreX-half+span*(i+(i>4?.13:0)));
 for(const sign of [-1,1]){
   for(const x of [centreX-width*.5,...row,centreX+width*.5]){
     posts.push({x,z:centreZ+side*sign})
   }
   for(const end of [-1,1])posts.push({x:centreX+width*.5*sign,z:centreZ+end*(side-depth*.19)})
 }
 for(const x of row)posts.push({x,z:centreZ+side-depth*.19});
 const planes=n=>Array.from({length:n},(_,i)=>{
    const a=(2*i+1)*PI/n;return [cos(a),sin(a)]
 });
 const main=planes(24),bands=planes(16),stone=[[1,0],[0,1],[-1,0],[0,-1]];
 // A convex course of masonry or wood, from its lower to its upper rim.
 const parts=[];
 function section(face,y,h,bottom,cap=bottom,wood=true){
    const k=face===stone?1:cos(PI/face.length);
    parts.push({face,y:floor+y,high:floor+y+h,r:bottom*k,slope:(cap-bottom)*k/h,wood})
 }
 section(main,0,top,shaft*1.022,shaft*.963);
 section(stone,0,.108*scale,.405*scale,undefined,false);
 for(const [y,h,r,wood] of [
   [.137,.105,.365*scale,false],[.19,.07,.298*scale,false],
   [.258,.164,shaft*1.048,true],[.257,.092,shaft*1.08,false],
   [5.12-.815,.015,shaft*1.005,false],[5.12-.692,.218,shaft*1.006,true]
 ])section(bands,(y-h*.5)*scale,h*scale,r,r,wood);
 function step(p,x,z,r=.38){
   if(abs(z-centreZ)>side+.61||abs(x-centreX)>width*.5+.61)return true;
   for(const q of posts){
     const d=(x-q.x)**2+(z-q.z)**2;
     // An old save can be inside today's post. Always permit a
     // step back out, including when the horse is turning.
     if(d<(r+.034)**2&&(!p||d<(p.x-q.x)**2+(p.z-q.z)**2))return false
   }
   return true
 }
 function path(p,x,z){
   const n=Math.ceil(hypot(x-p.x,z-p.z)/.105);
   for(let i=1;i<=n;i++)if(!step(p,p.x+(x-p.x)*i/n,p.z+(z-p.z)*i/n))return false;
   return true
 }
 function reach(a,b,end,length){
   if(!length||max(a.z,b.z)<centreZ-side-.29||min(a.z,b.z)>centreZ+side+.29||
      max(a.x,b.x)<centreX-width*.5-.29||min(a.x,b.x)>centreX+width*.5+.29)return end;
   const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
   const loY=min(a.y,b.y),hiY=max(a.y,b.y);
   if(loY>floor+top||hiY<floor)return end;
   for(const post of posts){
     const X=a.x-post.x,Z=a.z-post.z;
     if(min(X,X+dx)>.29||max(X,X+dx)<-.29||min(Z,Z+dz)>.29||max(Z,Z+dz)<-.29)continue;
     for(const part of parts){
       if(hiY<part.y||loY>part.high)continue;
       let lo=0,hi=end/length;
       if(abs(dy)>1e-9){
          const v=(part.y-a.y)/dy,w=(part.high-a.y)/dy;
          lo=max(lo,min(v,w));hi=min(hi,max(v,w))
       }
       if(hi<lo)continue;
       const r=part.r+(a.y-part.y)*part.slope,change=dy*part.slope;
       for(const [c,s] of part.face){
         const at=X*c+Z*s-r,rate=dx*c+dz*s-change;
         if(abs(rate)<1e-9){if(at>0){lo=2;break}}
         else if(rate>0)hi=min(hi,-at/rate);else lo=max(lo,-at/rate);
         if(hi<lo)break
       }
       if(hi>=lo)end=min(end,lo*length)
     }
   }
   return end
 }
 function wood(p){
   if(abs(p.z-centreZ)>side+.19||abs(p.x-centreX)>width*.5+.19)return false;
   for(const q of posts){
     const x=p.x-q.x,z=p.z-q.z;
     if(x*x+z*z>.18**2)continue;
     for(let j=parts.length-1;j>=0;j--){
       const v=parts[j];
       if(p.y<v.y-.0001||p.y>v.high+.0001)continue;
       const r=v.r+(p.y-v.y)*v.slope+.0001;
       if(v.face.every(([c,s])=>c*x+s*z<=r))return v.wood
     }
   }
   return false
 }
 return {step,path,reach,wood}
}

// Two short whistles. The hitch, horse and groom are one place in the
// garden, whether or not the player chose to follow the sound.
function makeEastPaddock(T,layer,nav,streets,person,sound,porch){
 const {min,max,hypot,cos,sin,atan2,exp,PI}=Math;
 const turn=(a,b,w)=>a+atan2(sin(b-a),cos(b-a))*w;
 const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t));
 const mark={id:3,name:'御河东路 · 马夫',x:778.36,z:1182.62};
 const centre={x:781,z:1182.15},floor=nav.floor(centre.x,centre.z);
 const target={object:true,device:'pin',x:780.67,z:1182.15,y:floor+1.99,w:.279,h:.369,hp:1,dist:100};
 const start={x:779.92,z:1184.1};
 const hand=new T.Vector3();
 let scene,runner,groom,ring,rope,streamer,enabled=false,near=false,found=false;
 let stopAt=-9,checked=false,signal=0,flinch=0,armBeat=0;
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
     for(let n=0;n<17;n++){
       const at=.52+.734*(1+sin(8.9*n+.37)),length=.119+.073*cos(n*5.42);
       box(n%2?0x83462a:0x592a1a,-.1316,at,.119*sin(4.23*n),.002,length,.002+n%3*.001)
     }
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
   ring=model(scene,({box,add,orb,post})=>{
     add(new T.TorusGeometry(.178,.028,12,48),0xe4ab5b,0,0,0,0,PI/2);
     add(new T.TorusGeometry(.191,.006,7,48),0x875520,-.024,0,0,0,PI/2);
     post(iron,.004,.014,0,.018,.022,.419);
     post(0x9f7139,-.013,.11,0,.035,.039,.097);
     for(let i=0;i<3;i++){
       add(new T.TorusGeometry(.035,.005,6,16),0xe4b254,-.006,.122-i*.026,0,PI/2)
     }
     orb(red,-.107,.079,0,.055,.053,.069);
     for(const side of [-1,1]){
       add(new T.TorusGeometry(.051,.012,7,19),side>0?0xf63812:0xc71e0e,-.109,.077,side*.012,side*.125,-side*.137)
     }
     add(new T.TorusGeometry(.06,.006,7,24),0xff9328,-.114,.077,0,.04,.07);
     orb(0xfbba52,-.166,.079,0,.017,.02,.019);
     orb(0xd69a49,-.007,-.182,0,.029)
   });
   ring.name='挂着红布的闸销';
   streamer=makeHitchRibbon(T,scene);
   runner=X8A(1);runner.g.name='驮马 · 墨子';root.add(runner.g);
   rope=makeBridgeTie(T,runner);rope.root.position.set(centre.x-.16,floor+1.34,centre.z+.12);
   rope.root.name='红绳 · 挂住的口衔';
   groom=person(1843,{role:'gardener',level:1,age:52,job:'empty'});groom.g.name='马夫 · 田叔';root.add(groom.g);
   groom.g.userData.storyHold=(side,arm)=>{
     const escape=freed?smooth(after/.53):0;
     const w=arm.wrist,h=arm.shoulder.y;
     w.lerp(hand.set(side*.163,1.284+.064*side,.45),1-escape);
     // He leaves one hand at the tie. From the other bank you can see
     // the other hand rise, then point up toward the red knot.
     if(side<0&&signal>0){
       w.lerp(hand.set(-.215-.251*armBeat,h+.273+.122*armBeat,.339-.157*armBeat),signal)
     }
     if(flinch>0)w.lerp(hand.set(.184*side,h+.114,.26),flinch)
   }
 }
 function reset(active){
   root.visible=false;enabled=active;near=found=second=heard=shouted=leaving=false;
   stopAt=-9;checked=false;signal=flinch=armBeat=0;
   age=after=0;freed='';target.hp=1;target.masked=0;target.dist=100;
   if(!active)return;
   streets.place({x:centre.x,y:floor+1.245,z:centre.z,w:.18,d:.18,h:1.245,s:0,c:1});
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
 function settle(p,heading,speed,dt,ride,clock){
   checked=false;
   if(!enabled||!found||Math.abs(p.y-floor)>1.3)return speed;
   const pace=shortOfHitch(p,heading,centre,ride,speed,dt);
   checked=pace<.16&&pace<speed;
   if(ride&&checked&&clock-stopAt>3.6&&p.speed>.15){
     stopAt=clock;sound.play('snort',-.12)
   }
   return pace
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
   near=!freed&&d<3.36&&Math.abs(p.y-floor)<1.3&&nav.line(p.x,p.z,780.36,1182.15,.22,p.y)&&porch.path(p,780.36,1182.15)&&
     streets.reach(new T.Vector3(p.x,p.y+1.26,p.z),new T.Vector3(target.x,target.y,target.z))>=hypot(d,p.y+1.26-target.y)-.04;
   if(freed)after+=dt;
   if(d>88&&freed){root.visible=false;enabled=false;return}
   if(!root.visible)return;
   const release=freed?smooth(after/.63):0;
   ring.position.set(-.33-.165*release,1.99-1.79*release,.091*release);
   ring.rotation.set(.08*sin(clock*3.2),0,.072*sin(clock*2)+1.58*release);
   streamer.position.copy(ring.position);streamer.rotation.copy(ring.rotation);
   if(d<26&&release<1)streamer.userData.wave(clock);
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
   // A shouted signal at the approach. Once the player comes close
   // enough to reach the pin, both hands return to the rope.
   signal+=((!freed&&shouted&&!near&&d<23?1:0)-signal)*(1-exp(-dt*(freed?12:5.1)));
   armBeat=smooth((sin(clock*4.53)+.31)*.93);
   flinch=freed==='shot'?smooth(after/.145)*(1-smooth((after-.26)/.544)):0;
   const look=!freed?.43:after>1.05&&man.x<810?PI/2:atan2(h.x-man.x,h.z-man.z);
   groom.g.rotation.y=turn(groom.g.rotation.y,look,1-exp(-dt*5.8));
   const go=freed&&after>1.38&&man.x<810&&nav.line(man.x,man.z,man.x+3*dt,man.z,.38,man.y);
   if(go){man.x+=dt*3;man.y=nav.floor(man.x,man.z,man.y)}
   groom.pose({time:clock,dt,speed:go?3:0,phase:after*1.7,look:freed?.21*flinch:-.23-.32*signal,lower:.142*(1-release)+.254*flinch});
 }
 function woodAt(hit){
   if(porch.wood(hit))return '廊柱';
   if(!enabled||!found||!root.visible)return '';
   const x=Math.abs(hit.x-centre.x),z=hit.z-centre.z,y=hit.y-floor;
   if(x<=.181&&Math.abs(z)<=.181&&y>.419&&y<=2.491){
      for(const band of [1.06,1.56,2.38,.465])if(Math.abs(y-band)<.043)return '';
      return '木桩'
   }
   if(x<.075&&Math.abs(z+.72)<.612&&Math.abs(y-.78)<.081&&
      Math.abs(z+.22)>.044&&Math.abs(z+1.07)>.044)return '断栏';
   return ''
 }
 function release(method){
   if(!enabled||!target.hp||!found)return false;
   target.hp=0;near=false;freed=method;after=0;
   sound.play('clasp');sound.play('neigh',.25,{distance:target.dist,fright:method==='shot'});
   return true
 }
 return {reset,tick,release,mark,settle,woodAt,get braking(){return checked},get active(){return enabled&&!freed},get answered(){return freed&&after<5.8},get heard(){return second},get prompt(){return second&&age<12&&target.dist<92},get near(){return near},
   get pin(){return enabled&&found&&target.hp?target:null},
   status(){return enabled?{heard:second,near,found,freed,signal,flinch,braking:checked,pin:target.hp?[target.x,target.y,target.z]:null,horse:found?[runner.g.position.x,runner.g.position.z]:null}:null}
 }
}
