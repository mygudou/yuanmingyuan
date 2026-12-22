// A local breath of wind over the same pavement as the footprints. One
// draw call while reading. It can't show enemies, cross a wall, or walk.
function makeRoadWind(T,layer,nav,sound,options){
 const {abs,sin,cos,min,max,hypot,atan2}=Math;
 const norm=a=>atan2(sin(a),cos(a)),rise=x=>(x=max(0,min(1,x)),x*x*(3-2*x));
 const capacity=36;
 let tips=null,hand,corner=null,turn=null,requested=-1,until=0,litAt=0;
 function leaves(){
   // Fan, central notch, short stem and split veins on a curled ginkgo leaf.
   const pos=[],colors=[];
   function face(a,b,c,r,g,bv){
      pos.push(...a,...b,...c);
      colors.push(r*.72,g*.59,bv*.66,r,g,bv,r,g,bv)
   }
   const o=[0,0,-.028];
   function arc(i){
     const angle=(i-6)*.198,d=i===6?.070:.119+.005*sin(7*i);
     return [d*sin(angle),.026*sin(1.63*i),d*cos(angle)-.028]
   }
   for(let i=0;i<12;i++)face(o,arc(i),arc(i+1),1,i%2?.70:.88,i%2?.25:.47);
   face([.008,0,-.008],[-.006,0,-.016],[.017,0,-.109],1,.66,.33);
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false});
   mat.forceSinglePass=true;
   tips=new T.InstancedMesh(geo,mat,capacity);
   tips.instanceMatrix.setUsage(T.DynamicDrawUsage);
   tips.name='辨路 · 一阵秋风';tips.frustumCulled=false;tips.visible=false;layer.add(tips);
   const hue=new T.Color();
   for(let i=0;i<capacity;i++)tips.setColorAt(i,hue.setHex([0xffefbd,0xf5aa5e,0xfff5db,0xffcf84][i%4]));
   hand=new T.Object3D()
 }
 function hide(){
   requested=-1;turn=corner=null;until=0;
   if(tips)tips.visible=false
 }
 function start(t,p,yaw,next){
   if(!tips)leaves();
   litAt=t;until=t+7;
   if(next)sound.play('rustle',.79*sin(norm(atan2(next[0]-p.x,p.z-next[1])-yaw)))
 }
 function press(t,p,yaw,next){
   requested=t;turn=corner=null;
   if(until>t){until=0;tips.visible=false}
   else start(t,p,yaw,next)
 }
 function release(){requested=-1}
 function cancel(){requested=-1;turn=corner=null}
 // During a deliberate long look, check one forward stride at the
 // corner we saw. A sideways step, sprint or a manual look takes over.
 // This can only shorten a step, it cannot set the heading or start one.
 function checkStride(t,dt,p,direction,speed,forward,free){
   if(free||t>=until){corner=null;return speed}
   // Let the player finish looking before stepping sideways into a
   // post. Aiming and dodging still skip this check.
   if(turn&&forward&&abs(turn.dx)>.075)return 0;
   if(!corner)return speed;
   const {x,z,heading}=corner;
   if(!turn&&abs(norm(direction-heading))>.042&&forward){
     corner=null;return speed
   }
   if(!forward&&!corner.walking)return speed;
   if(corner.pause){
     if(!forward||t>corner.pause){corner=null;return speed}
     return 0
   }
   const d=(x-p.x)*sin(heading)-(z-p.z)*cos(heading);
   if(!forward||d<-.04){corner=null;return min(speed,max(0,d/dt))}
   corner.walking=true;
   if(d<=speed*dt+.003){
     corner.pause=t+.68;
     return max(0,min(speed,d/dt))
   }
   return speed
 }
 // A long press turns the head ONCE. Use a fixed destination sampled at
 // the gesture, with no tracking of subsequent turns or of moving actors.
 function glance(t,p,yaw,pitch,next,ride,exit,forward){
   if(requested>=0&&t-requested>=.36&&next){
     const horizontal=hypot(next[0]-p.x,next[1]-p.z);
     const heading=atan2(next[0]-p.x,p.z-next[1]);
     const dx=norm(heading-yaw);
     const bend=exit?norm(atan2(exit[0]-next[0],next[1]-exit[1])-heading):0;
     // Don't spend the gesture looking straight at a marker we're
     // about to pass. Wait up to half a second for the exit to come
     // into view. Sample once, without advancing the path cursor.
     if(forward&&t-requested<.87&&abs(dx)<.09&&abs(bend)>.106&&
        p.speed>.48&&horizontal<min(6.4,p.speed*1.56))return;
     requested=-1;
     if(t>=until)start(t,p,yaw,next);
     if(exit&&horizontal>.04&&horizontal<(ride?13:9)&&abs(bend)>.14)
       corner={x:next[0],z:next[1],heading,side:bend>0?'右':'左'};
     const incline=(nav.floor(next[0],next[1],p.y)-p.y)/max(.86,horizontal);
     const down=(ride?.22:.162)+min(.23,max(0,1-horizontal/6)*.22);
     const aim=max(-.21,min(.58,down-incline*.61));
     if(horizontal>.027)turn={at:t,yaw,dx,pitch,dy:aim-pitch,time:.25+min(.43,abs(dx)*.17)}
   }
   if(!turn)return;
   const f=turn,a=rise((t-f.at)/f.time);
   if(a===1)turn=null;
   return [f.yaw+f.dx*a,f.pitch+f.dy*a]
 }
 function paint(t,p,road,ride,ads){
   if(!tips)return;
   tips.visible=false;
   if(!road||road.waiting||until<=t||ads>.28||options.line&&options.difficulty!==2)return;
   const age=t-litAt,soft=options.bob===0;
   const wind=ride?8.1:5.3,reach=min(ride?17:12.6,road.distance+.12);
   const limit=min(reach,age*wind*2.51+1.76);
   if(limit<.15)return;
   const count=options.vis===0?27:capacity;
   let n=0;
   for(let i=0;i<count;i++){
     const k=i*2.393,a=i*1.61803+.81;
     const s=(t*(soft?1.1:wind)*(.96+.122*sin(k))+a*13.01)%(ride?18:13);
     if(s>limit||s<.27)continue;
     let d=s,x=p.x,z=p.z,dx=0,dz=0;
     for(const [nx,nz] of road.trail){
       const l=hypot(nx-x,nz-z);if(l<.002)continue;
       dx=(nx-x)/l;dz=(nz-z)/l;
       if(d<=l){x+=dx*d;z+=dz*d;break}
       x=nx;z=nz;d-=l
     }
     const phase=t*(soft?1.31:4.46)+a;
     const roll=sin(phase*.81),u=.28*roll+.109*sin(k)+.185*sin(s*1.3+t*1.92);
     const y=nav.floor(x,z,p.y);
     if(!Number.isFinite(y))continue;
     const vertical=.108+(.5+.46*cos(phase*1.21))*(ride?.69:.52);
     hand.position.set(x-dz*u,y+vertical,z+dx*u);
     const theta=atan2(dx,dz),width=smoothScale(s,limit,reach);
     hand.rotation.set(.31+.54*cos(phase),theta+1.22*roll,.77*sin(phase*.63),'YXZ');
     hand.scale.setScalar(width*(.67+.32*cos(a)+.043*s));hand.updateMatrix();
     tips.setMatrixAt(n++,hand.matrix)
   }
   tips.count=n;tips.visible=n>0;tips.instanceMatrix.needsUpdate=true;
   tips.material.opacity=.89*rise((until-t)*1.65)
 }
 function smoothScale(s,limit,reach){
   return rise((s-.16)*1.71)*rise((limit-s)*1.57)*rise((reach+.44-s)*.66)
 }
 return {press,release,cancel,glance,checkStride,paint,hide,get turningPoint(){return corner?.pause?corner.side:''},hideFrame(){if(tips)tips.visible=false},get turning(){return !!turn},get until(){return until}}
}
