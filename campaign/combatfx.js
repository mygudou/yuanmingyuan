// Reusable battle layer: incoming-fire azimuth, bullet impacts and smoke drifting with the wind.
// Keep the visible drift, the haze on the lens and sight tests together.
// A puff elsewhere in the garden never makes a running man inconspicuous.
function makeGardenSmoke(){
 const {min,max}=Math;
 let age=0,x=0,z=0,r2=0;
 function tick(dt){
   if(!age)return;
   age=max(0,age-dt);
   const t=9-age;
   x-=.28*dt;
   // By the eighth count on the dike the player can still spoil the aim.
   const radius=3.8*min(1,t*2.3,age*.96);
   r2=t<.19||age<.3?0:radius*radius
 }
 function inside(p){return r2>0&&(p.x-x)**2+(p.z-z)**2<r2}
 // Read the same circle the patrol and trigger use. Players can
 // walk out long before the smoke clears. This never consults enemies.
 function read(p,yaw){
   if(!age)return '';
   if(!r2)return age>8?'起烟':'';
   const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
   if(inside(p)){
      if(age<=1.64)return '将散';
      return (d+.54)**2>=r2?'烟边':'烟中'
   }
   if(d>7.5||age<.82)return '';
   if(age>8.58)return '起烟';
   const s=Math.sin(yaw),c=Math.cos(yaw);
   const across=c*dx+s*dz,forward=s*dx-c*dz;
   return Math.abs(across)>Math.abs(forward)?
      across>0?'烟在右':'烟在左':forward>0?'烟在前':'烟在后'
 }
 function blocked(a,b){
   if(!r2)return false;
   const dx=a.x-b.x,dz=a.z-b.z,t=min(1,max(0,((x-b.x)*dx+(z-b.z)*dz)/max(.0001,dx*dx+dz*dz)));
   return (b.x+dx*t-x)**2+(b.z+dz*t-z)**2<r2
 }
 return {
   cast(at){x=at.x;z=at.z;age=9;r2=0},clear(){age=r2=0},
   get x(){return x},get z(){return z},get age(){return age},
   tick,blocked,inside,read
 }
}
// One translucent mesh. Camera-facing curls stay in world space and
// taper against the actual paving, including steps at the edge of a court.
// Sample the ground once on deployment, never raycast during the frame.
function makePowderCloud(T,group,nav,cam,texture,budget){
 const {sin,cos,min,max,floor}=Math,clamp=t=>min(1,max(0,t));
 const n=budget?13:19,w=11,h=11,count=w*h*n,geo=new T.BufferGeometry(),indices=[];
 function attribute(key,dim){
   const a=new T.BufferAttribute(new Float32Array(count*dim),dim);
   a.setUsage(T.DynamicDrawUsage);geo.setAttribute(key,a);return a
 }
 const pos=attribute('position',3),uv=attribute('uv',2),ink=attribute('color',4);
 for(let i=0;i<n;i++)for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
   const a=i*w*h+y*w+x;indices.push(a,a+1,a+w,a+1,a+w+1,a+w)
 }
 geo.setIndex(indices);
 const cloud=new T.Mesh(geo,new T.MeshBasicMaterial({map:texture,vertexColors:true,transparent:true,depthWrite:false}));
 cloud.name='风里的烟药';cloud.frustumCulled=false;cloud.visible=false;group.add(cloud);
 // Column bases can sit between vertices, so use a half-metre
 // grid and fade a little before the obstruction.
 const stride=29,ground=new Float32Array(stride*25),room=new Float32Array(ground.length);
 const right=new T.Vector3(),up=new T.Vector3(),ahead=new T.Vector3();
 let left,north;
 function cast(o){
   left=o.x-8;north=o.z-6;
   for(let i=0;i<ground.length;i++){
     const x=left+i%stride/2,z=north+floor(i/stride)/2,base=o.y-.7,y=nav.floor(x,z,base);
     ground[i]=Number.isFinite(y)?max(base-1.3,min(base+1.34,y)):base;
     room[i]=nav.clear(x,z,ground[i],.51)?1:.07
   }
 }
 const sample=(grid,x,z)=>{
   const a=min(stride-1.001,max(0,2*(x-left))),b=min(23.999,max(0,2*(z-north)));
   const k=floor(a)+stride*floor(b),s=a-floor(a),t=b-floor(b);
   return (1-t)*((1-s)*grid[k]+s*grid[k+1])+t*((1-s)*grid[k+stride]+s*grid[k+stride+1])
 };
 function settle(bank,origin){
   const t=9-bank.age,growth=min(1,t*1.95),fade=min(1,bank.age*.675);
   cloud.visible=true;
   right.setFromMatrixColumn(cam.matrixWorld,0);
   up.setFromMatrixColumn(cam.matrixWorld,1);
   ahead.setFromMatrixColumn(cam.matrixWorld,2).negate();
   let j=0;
   for(let i=0;i<n;i++){
     const a=i*2.4+.13*t,r=.14+2.66*growth*Math.sqrt(i/n);
     const x=bank.x+cos(a)*r,z=bank.z+sin(a)*r;
     const low=sample(ground,x,z),size=(2.74+.188*(i%7)+.068*t)*growth;
     const y=.7*low+.3*(origin.y-.7)+.36+growth*(.66+.616*sin(i*19.2))+.106*t;
     const depth=(x-cam.position.x)*ahead.x+(y-cam.position.y)*ahead.y+(z-cam.position.z)*ahead.z;
     // A billboard that crosses the eye must not wipe the screen.
     const strength=clamp((depth-.11)/1.07)*fade*(budget?.59:.467)*(.131+.869*growth);
     const roll=i*2.991+t*.117,rx=cos(roll),ry=sin(roll);
     for(let row=0;row<h;row++)for(let col=0;col<w;col++,j++){
       const s=col/(w-1)-.5,b=row/(h-1)-.5,dx=s*size*1.235,dy=b*size;
       const X=x+right.x*dx+up.x*dy,Y=y+right.y*dx+up.y*dy,Z=z+right.z*dx+up.z*dy;
       pos.setXYZ(j,X,Y,Z);
       uv.setXY(j,.5+s*rx-b*ry,.5+b*rx+s*ry);
       const f=clamp((Y-sample(ground,X,Z)-.043)/.64),air=sample(room,X,Z);
       const shade=.108+.108*(b+.5)+.031*cos(2.5*i);
       ink.setXYZW(j,shade*.898,shade*.975,shade,strength*f*f*(3-2*f)*air*air)
     }
   }
   pos.needsUpdate=uv.needsUpdate=ink.needsUpdate=true
 }
 return {cast,settle,hide(){cloud.visible=false},get visible(){return cloud.visible}}
}
// The rim of a raised barrel catches the light once. It is anchored to
// the steel, depth tested like the gun and also clipped by moving smoke.
// Reuse two marks for the possible pair. No soldier coordinates are sent
// to the screen-space HUD.
function makeBarrelLight(T,group,cam,options){
 const {min,max,exp,abs,sin}=Math,size=96;
 const data=new Uint8Array(4*size*size);
 for(let i=0;i<size*size;i++){
   const x=2*((i%size+.5)/size)-1,y=2*((Math.floor(i/size)+.5)/size)-1;
   const r=x*x+y*y;
   const pin=exp(-r*193),soft=exp(-r*13);
   const glint=exp(-x*x*3.1-y*y*1055),rim=exp(-x*x*374-y*y*17);
   data[4*i]=255;
   data[4*i+1]=184+Math.round(71*pin);
   data[4*i+2]=99+Math.round(140*pin);
   data[4*i+3]=Math.round(255*min(1,1.13*pin+.21*soft+.86*glint+.34*rim)*max(0,1-r))
 }
 const texture=new T.DataTexture(data,size,size,T.RGBAFormat);
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;
 texture.needsUpdate=true;
 const slots=Array.from({length:2},()=>{
    const spark=new T.Sprite(new T.SpriteMaterial({
      map:texture,depthWrite:false,depthTest:true,transparent:true,
      toneMapped:false,blending:T.AdditiveBlending
    }));
    spark.name='枪口的日光';spark.visible=false;group.add(spark);
    return spark
 });
 const point=new T.Vector3(),world=new T.Vector3();
 const smooth=n=>(n=max(0,min(1,n)),n*n*(3-2*n));
 return function turn(foes,span,dark,clear,blocked){
    for(const s of slots)s.visible=false;
    if(!foes||!options.flash||options.difficulty===2)return;
    let n=0;
    for(const e of foes){
       if(n===slots.length)break;
       const barrel=e.unit.barrel;
       if(!e.hp||!e.warning||e.checkLane||e.watchAim<.54||!e.clear||!barrel?.visible||!e.unit.root.visible||
          e.stun||e.duck||e.disarmed||e.buddy||e.tarry||e.signal||e.reload||e.dist<3.5||e.dist>53)continue;
       const age=span-e.warning;
       if(age<=.024||e.warning<.05)continue;
       world.set(.004,.013,1.371);barrel.localToWorld(world);
       point.copy(world).project(cam);
       if(point.z< -1||point.z>1||abs(point.x)>1||abs(point.y)>1||
          blocked(cam.position,world)||!clear(cam.position,world))continue;
       const strength=smooth((age-.024)/.16)*smooth((e.warning-.05)/.19);
       const flare=.37+.63*exp(-((age-.27)**2)/.023);
       const range=cam.position.distanceTo(world),k=innerHeight*cam.projectionMatrix.elements[5];
       const edge=min(range*.064,max(.14,range*82/k));
       const s=slots[n++];
       s.position.copy(world);s.scale.set(edge,edge,1);
       s.material.opacity=strength*flare*(dark?.47:1)*smooth((53-range)/9);
       s.material.rotation=.105*e.side+.074*sin(age*3.4);
       s.visible=s.material.opacity>.015;
       s.userData.guard=e.number
    }
 }
}
function makeBattleEffects(T,scene,nav,cam,sound,options={}){
 const {min,max,random,cos,sin,hypot,PI}=Math,v=(...a)=>new T.Vector3(...a);
 const group=new T.Group();scene.add(group);group.name='烟尘与碎石';
 const screen=document.createElement('div');screen.id='dustLenses';screen.innerHTML=`<div id="rideBearing"><i></i></div><div id="rideFlash"></div><div id="rideFog"></div>`;
 screen.style.cssText='position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:4';
 const [ring,flash,veil]=screen.children;
 const css=document.createElement('style');css.textContent=`
 #rideBearing{position:absolute;width:clamp(102px,21vh,190px);aspect-ratio:1;top:45%;left:50%;will-change:transform;opacity:0}
 #rideBearing i{display:block;position:absolute;inset:-1px 0 0;border-radius:50%;background:conic-gradient(from -42deg,transparent 0deg,#ff331a 31deg,#ffb637 42deg,#ff331a 51deg,transparent 84deg);
 mask-image:radial-gradient(closest-side,transparent 88%,black 91%,black 96%,transparent);filter:drop-shadow(0 0 3px #570901)}
 #rideBearing.graze{filter:drop-shadow(0 1px 1px #170d04) drop-shadow(0 -1px 1px #391a05)}
 #rideBearing.graze i{background:conic-gradient(from -39deg,
    transparent,#ffdf99 15deg,#fff5d8 31deg,transparent 32deg 46deg,#fff5d8 47deg,#ffdf99 63deg,transparent 78deg);
    mask-image:radial-gradient(closest-side,transparent 87%,black 90%,black 95%,transparent 97%);
    filter:none}
 #rideFlash,#rideFog{position:absolute;inset:0;opacity:0;will-change:opacity}
 #rideFlash{background:radial-gradient(closest-side,transparent 48%,#38301e22 82%,#080d13a8 180%)}
 #rideFog{background:linear-gradient(#8b939888,#555e62bd);mix-blend-mode:screen}`;
 document.head.append(css);document.body.append(screen);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=192;const c=canvas.getContext('2d');
 let k=5883;const seed=()=>((k=Math.imul(1664525,k)+1013904223)>>>0)/4294967296;
 for(let i=0;i<150;i++){
   const a=seed()*PI*2,r=seed()**.5*61,x=96+cos(a)*r,y=96+sin(a)*r,b=10+seed()*26,grad=c.createRadialGradient(x,y,0,x,y,b);
   grad.addColorStop(0,'rgba(255,255,255,'+(.34*(1-r/85))+')');grad.addColorStop(1,'rgba(255,255,255,0)');
   c.fillStyle=grad;c.fillRect(0,0,192,192)
 }
 // A zero-alpha border keeps the edges clean as the texture turns.
 c.globalCompositeOperation='destination-out';
 for(let i=0;i<49;i++){
   const x=seed()*192,y=seed()*192,g=c.createRadialGradient(x,y,0,x,y,7+seed()*22);
   g.addColorStop(0,'rgba(0,0,0,.54)');g.addColorStop(1,'transparent');
   c.fillStyle=g;c.fillRect(0,0,192,192)
 }
 const border=c.createRadialGradient(96,96,46,96,96,95);
 border.addColorStop(0,'white');border.addColorStop(1,'rgba(255,255,255,0)');
 c.globalCompositeOperation='destination-in';c.fillStyle=border;c.fillRect(0,0,192,192);
 const texture=new T.CanvasTexture(canvas),smoke=makePowderCloud(T,group,nav,cam,texture,options.vis===0);
 const debris=[],rock=new T.DodecahedronGeometry(.026,0),timber=new T.BoxGeometry(.071,.014,.025),cloud=new T.SpriteMaterial({map:texture,depthWrite:false,transparent:true,color:0xc2b19b});
 const woodMats=[0xb37743,0xd9a963,0x915026,0xe9c889].map(color=>new T.MeshLambertMaterial({color}));
 const rockMats=[0xae9074,0x886c55,0x83796d,0x645448].map(color=>new T.MeshLambertMaterial({color}));
 for(let i=0;i<36;i++){
   const m=i%5===0?new T.Sprite(cloud.clone()):new T.Mesh(i%2?rock:timber,rockMats[i%4]);
   m.visible=false;group.add(m);debris.push({m,i,v:v(),life:0,base:0})
 }
 const bank=makeGardenSmoke(),origin=v();
 const shine=makeBarrelLight(T,group,cam,options);
 let angle=0,shock=0,az=0,where=0;
 function impact(hit,scale=1,woodFrom=null,roll=random){
   if(cam.position.distanceTo(hit)>56)return;
   for(let j=0;j<11;j++){
      const a=debris[where++%debris.length];a.m.visible=true;a.m.position.copy(hit);a.base=hit.y-1.8;
      a.life=(a.i%5?.53:.88)*(.7+roll()*.4);
      const r=roll()*2*PI,d=scale*(.8+roll()*3.2);
      a.v.set(cos(r)*d,.65+roll()*2.18,sin(r)*d);if(!(a.i%5))a.v.multiplyScalar(.17);
      if(a.i%5){
         // Reuse the same pool. Reassign both material and geometry so
         // the following stone impact cannot inherit the wood fragments.
         a.m.geometry=woodFrom?timber:a.i%2?rock:timber;
         a.m.material=(woodFrom?woodMats:rockMats)[a.i%4];
         if(woodFrom){
            const dx=woodFrom.x-hit.x,dz=woodFrom.z-hit.z;
            const k=1.24/max(.4,Math.hypot(dx,dz));
            a.v.x+=dx*k;a.v.z+=dz*k
         }
      }else a.m.material.rotation=r
   }
 }
 function warn(bearing,hit){
   if(!hit&&az>.28)return;
   angle=bearing;az=hit?1:.62;ring.classList.toggle('graze',!hit);
   if(hit)shock=1
 }
 function deploy(p,yaw){
   origin.set(p.x,p.y+.7,p.z);
   for(let i=0;i<5;i++){
      const x=origin.x+sin(yaw)*.59,z=origin.z-cos(yaw)*.59;
      if(!nav.clear(x,z,origin.y-.7,.16))break;
      origin.set(x,nav.floor(x,z,origin.y-.7)+.7,z)
   }
   bank.cast(origin);smoke.cast(origin);sound.play('powder');return true
 }
 function tick(dt,p,time,yaw=0,show=true){
   screen.hidden=!show;group.visible=show;if(!show)return;
   bank.tick(dt);const age=bank.age;
   az=max(0,az-dt*1.22);shock=max(0,shock-dt*1.32);
   ring.style.opacity=min(1,az*2);if(az>0)ring.style.transform='translate(-50%,-50%) rotate('+(angle-yaw)+'rad)';
   flash.style.opacity=options.flash===0?0:min(.92,shock*.79+max(0,40-p.hp)*.01);
   for(let a of debris){
      if(!a.m.visible)continue;
      a.life-=dt;
      if(a.life<0||a.m.position.y<a.base){a.m.visible=false;continue}
      if(a.i%5){a.v.y-=dt*10.1;a.m.rotation.x+=dt*(a.i%3?7:-8);a.m.rotation.z+=dt*4.3}
      else{a.v.multiplyScalar(Math.exp(-6*dt));a.m.scale.setScalar(1.08-a.life);a.m.material.opacity=a.life*.94}
      a.m.position.addScaledVector(a.v,dt)
   }
   if(age>0){
      const fade=min(1,age*.76),growth=min(1,(9-age)*1.59);
      smoke.settle(bank,origin);
      veil.style.opacity=min(.37,max(0,4-hypot(p.x-bank.x,p.z-bank.z))*.147)*fade*growth;
   }else if(smoke.visible){smoke.hide();veil.style.opacity=0}
 }
 function reset(){az=shock=0;bank.clear();for(const a of group.children)a.visible=false;screen.hidden=true;veil.style.opacity=0}
 return {impact,graze:(hit,source)=>impact(hit,.61,source,seed),warn,deploy,shine:(foes,span,dark,clear)=>shine(foes,span,dark,clear,bank.blocked),blocked:bank.blocked,inside:bank.inside,read:bank.read,tick,reset,get smoke(){return bank.age}}
}
