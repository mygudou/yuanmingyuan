/* 上马重演。取大水法行殿的主线坐标，单独创建角色并与主线共用马具和骑乘骨骼约束。
   每帧先解马鞍和前骑、再解后骑，镜头最后跟踪握腕与入镫。 */
function makeBoarding(T,engine,{actors,layer,sound,options={}}){
 const V=(...x)=>new T.Vector3(...x),{max,min,PI:pi,cos,sin}=Math;
 const cam=engine.cam,R=engine.renderer,nav=engine.nav,clip=x=>min(1,max(0,x)),s=x=>clip(x)*clip(x)*(3-2*clip(x));
 const stage=new T.Group();stage.name='大水法 · 扶驾上马';stage.visible=false;engine.scene.add(stage);
 const horse=X8A(0),rider=za({...rV(1,2),level:2}),king=actors.emperor(),pillion=createPillionMount(T,nav,horse,rider,king,sound||{play(){},hoof(){}});
 stage.add(horse.g,rider.g,king.root);
 const cap=king.root.getObjectByName('夏朝冠 · 朱纬金顶'),khead=cap.parent;
 imperialCap(T,cap);regaliaFinish(T,khead);textile2(T,khead);
 const F=fitPlayer(T,rider.head,'s'),K=fitPlayer(T,khead,'k');
 const p={x:0,y:0,z:0,dir:0,speed:0};
 const loc=(...xyz)=>horse.g.localToWorld(V(...xyz));
 const get=o=>horse.g.worldToLocal(o.getWorldPosition(V()));
 let cached=null,time=0,d=3,g=.01,pan=.84;
 const floor=(x,z)=>min(.16,max(-.14,nav.floor(p.x-cos(p.dir)*x+sin(p.dir)*z,p.z-sin(p.dir)*x-cos(p.dir)*z,p.y)-p.y));
 const day=i=>{if(engine.day.id!==i){engine.day.set(i);engine.pool.reset()}};
 function view(pos,aim,angle,delta=0,iris=.006,roll=0){
   const eye=loc(...pos),at=loc(...aim),width=min(1,max(.45,cam.aspect));
   cam.position.copy(eye);cam.lookAt(at);cam.rotateZ(roll);
   cam.fov=cam.userData.lens=360/pi*Math.atan(Math.tan(angle*pi/360)/width);
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true);R.shadowMap.needsUpdate=true;
   d=eye.distanceTo(at)+delta;g=iris
 }
 function start(){
   if(cached)stop();
   cached={day:engine.day.id,visibility:layer.visible,eye:cam.position.clone(),aim:cam.quaternion.clone(),up:cam.up.clone(),lens:cam.userData.lens,
   film:cam.userData.filmShadows,fov:cam.fov,near:cam.near,far:cam.far,zoom:cam.zoom};
   day(1);stage.visible=true;layer.visible=false;
   cam.userData.filmShadows=true;cam.far=7500;cam.zoom=1;cam.near=.028;
   time=0;
   Object.assign(p,{x:2179.1912105,z:214.92055355,y:.145,dir:-.85112834,speed:0});
   const from=V(p.x-.95*cos(p.dir)+2.85*sin(p.dir),0,p.z-.95*sin(p.dir)-2.85*cos(p.dir));
   from.y=nav.floor(from.x,from.z,p.y);
   pillion.reset();pillion.begin(p,from);
   for(let k=-10;k<=0;k++)draw(0,1/48);
   return 7
 }
 function stop(){
   if(!cached)return;
   const c=cached;cached=null;stage.visible=false;layer.visible=c.visibility;day(c.day);
   cam.position.copy(c.eye);cam.quaternion.copy(c.aim);cam.up.copy(c.up);
   for(const [key,val] of [['lens',c.lens],['filmShadows',c.film]]){
    if(val===undefined)delete cam.userData[key];else cam.userData[key]=val
   }
   cam.fov=c.fov;cam.near=c.near;cam.far=c.far;cam.zoom=c.zoom;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
   R.shadowMap.needsUpdate=true;release()
 }
 function tick(dt){
   if(!cached)return true;
   const next=min(7,time+max(0,dt));
   if(next>=7-1e-7){time=7;stop();return true}
   draw(next*24+.0000001,next-time);time=next;return false
 }
 function draw(j,dt){
   const angle=pi-p.dir,side=cos(p.dir),front=sin(p.dir),t=11+j/24;
   p.speed=0;pillion.step(p,7-j/24,dt);
   horse.g.position.set(p.x,p.y,p.z);horse.g.rotation.y=angle;
   horse.pose(dt,p.speed,t,{ride:true,floor,rest:false});pillion.load(true,true);
   const seat=p.y+horse.saddleY,shift=pillion.riderShift;
   rider.g.position.set(p.x+front*shift,seat-.98,p.z-side*shift);rider.g.rotation.y=angle;
   rider.pose({time:t,dt,phase:0,speed:0,seated:true,ride:true,look:0});
   pillion.pose(p,seat,t);
   const reach=s((j-15)/22)*(1-s((j-92)/33)),up=s((j-61)/35),load=s((j-61)/12)*(1-s((j-94)/20));
   const blink=(at)=>s((j-at)/1.7)*(1-s((j-at-2)/3.3));
   const syllable=sin(j*.408)**2*s((j-17)/7)*(1-s((j-52)/7));
   F.act({t,blink:blink(15)+blink(68)+blink(124),open:.081+.232*syllable+.156*load+.04*sin(t*7),joy:.012,worry:.47+.17*load,look:.19+.16*reach,up:-.183-.294*reach+.21*up,wide:.21-.12*load,heat:.43});
   K.act({t,open:.102+.053*sin(t*8.1)+.19*load,blink:blink(27)+blink(96)+blink(142),worry:.84-.34*up,look:-.22,up:.34-.63*s((j-13)/25)+.22*up,wide:.17,heat:.64});
   const q=pillion.timing;
   const swing=s((j-35)/29)*(1-s((j-124)/20));
   const hair=khead.userData.braid?.children[0]?.skeleton?.bones;
   if(hair)for(let i=1;i<hair.length;i++){
     const u=i/(hair.length-1),bias=s(u/.367);
     hair[i].position.z-=.109*swing*bias*(1-.54*u);
     hair[i].position.x+=.012*swing*bias*sin(9*t-u)
   }

   // LENS
   if(j<22){
     const u=j/35;
     view([4.53-1.22*u,1.49-.16*u,-2.25+1.75*u],[.43+.07*u,1.55+.239*u,1.36-1.45*u],36.3-6.31*u,0,.006,.008*sin(pi*u));
     pan=.91
   }else if(j<41){
     const u=(j-22)/19,at=get(rider.head);
     view([.883+.161*u,2.12+.111*u,.692-.573*u],[at.x,at.y-.028,at.z-.007],22.5+2.86*u,-.093,.019,-.024+.049*u);
     pan=.89
   }else if(j<56){
     const u=(j-41)/15;
     const w=V(.46,1.79,-.115);
     view([1.954-.101*u,2.059+.245*u,.31-.246*u],[w.x,w.y+.016,w.z-.042],37.1-3.62*u,-.047,.011,-.013+.026*u);
     pan=1.16
   }else if(j<70){
     const u=(j-56)/14;
     view([.712-.089*u,.521+.046*u,.503-.091*u],[.43,.679+.125*u,-.18],36.1-3.1*u,-.01,.009,.012-.018*u);
     pan=1.29
   }else if(j<136){
     const u=(j-70)/66,z=s((j-72)/38);
     const phi=-.863+.092*u+.89*s((j-91)/51),r=2.88+.22*u;
     const rise=s((j-70)/34),down=s((j-106)/37);
     view([r*cos(phi)+.28,2.794+1.145*rise-1.52*down,r*sin(phi)-.15],[.34-.259*u,1.73+.247*rise-.029*down,-.157-.183*s((j-81)/17)+.306*s((j-109)/25)],39.5-6.27*u,-.134,.0073,-.021+.033*u);
     pan=.97
   }else{
     const u=(j-136)/32;
     view([2.117+2.744*u,1.761-.445*u,2.92-.63*u],[0,2.152-.741*u,.139+.209*u],34.8+3.6*u,-.13,.008,.014-.033*u);
     pan=.77
   }
 }
 let glass=null;
 function optics(w,h){
  const lensBuffer=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:2});
lensBuffer.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
const passCam=new T.OrthographicCamera(-1,1,1,-1,0,1),filmScene=new T.Scene();
const uni={plate:{value:lensBuffer.texture},depthP:{value:lensBuffer.depthTexture},sharp:{value:1},iris:{value:.0036},nearP:{value:.03},farP:{value:46}};
const optics=new T.ShaderMaterial({uniforms:uni,depthTest:false,depthWrite:false,vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
fragmentShader:`uniform sampler2D plate,depthP;uniform float sharp,iris,nearP,farP;varying vec2 st;
float coc(vec2 x){float z=texture2D(depthP,x).x;float inv=(farP-z*(farP-nearP))/(nearP*farP);return clamp((1.-sharp*inv)*iris,-.0135,.015);}
void main(){
 float h=coc(st);float r=abs(h);
 vec3 col=texture2D(plate,st).rgb;float den=1.;
 if(r>.00019){
  vec2 dir=vec2(.71,-.71);const mat2 rot=mat2(-.73737,-.67549,.67549,-.73737);
  for(int i=0;i<54;i++){
   float q=(float(i)+.5)/54.;dir=rot*dir;
   vec2 at=st+dir*r*sqrt(q);float d=coc(at);
   float w=smoothstep(-.0006,.0006,abs(d)-sqrt(q)*r*.78);
   if(d<h-.0012&&h>0.)w*=.14;
   vec3 more=texture2D(plate,at).rgb;float b=dot(more,vec3(.299,.587,.114));w*=(1.+min(1.15,b));
   col+=w*more;den+=w;
  }}
 vec3 light=col/den;
 float D=nearP*farP/(farP-texture2D(depthP,st).x*(farP-nearP));
 float energy=0.;
 vec2 seed=vec2(.607,.794);
 for(int j=0;j<28;j++){
   seed=mat2(-.73737,-.67549,.67549,-.73737)*seed;
   float reach=.0014+.030*pow((float(j)+1.)/28.,1.55);
   vec2 off=seed*reach;
   float upper=texture2D(depthP,st+off).x;
   float lower=texture2D(depthP,st-off).x;
   float z1=nearP*farP/(farP-upper*(farP-nearP)),z2=nearP*farP/(farP-lower*(farP-nearP));
   vec2 delta=(D-vec2(z1,z2))/(D*reach);
   vec2 cutoff=1.-smoothstep(1.56,4.5,abs(delta));
   energy+=max(.0,dot(cutoff,clamp((delta-.044)*2.4,-1.,1.)))*.5;
 }
 light*=1.-.89*min(.59,energy/28.)*(1.-.76*smoothstep(.002,.007,r));
 vec3 a=clamp(light*.65,0.,1.);
 light=mix(light,.686+.364*(1.-exp(-max(vec3(0.),light-.686)*2.7)),step(vec3(.686),light));
 gl_FragColor=vec4(light,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
filmScene.add(new T.Mesh(new T.PlaneGeometry(2,2),optics))

  return {lensBuffer,filmScene,passCam,uni,w,h,dispose(){
    lensBuffer.dispose();optics.dispose();filmScene.children[0].geometry.dispose()
  }}
 }
 function release(){glass?.dispose();glass=null}
 function render(){
   if(!cached||options.vis===0||!R.extensions.has("EXT_color_buffer_float"))return;
   const scene=engine.scene,sun=scene.children.find(x=>x.isDirectionalLight);
   if(!sun)return;
   const orig=sun.position.clone(),col=sun.color.clone(),intensity=sun.intensity;
   const ac=R.autoClear,old=R.getRenderTarget();
   try{
     const size=R.getDrawingBufferSize(new T.Vector2());
     const k=min(1,1750/max(size.x,size.y)),w=max(1,Math.round(size.x*k)),h=max(1,Math.round(size.y*k));
     if(!glass||glass.w!==w||glass.h!==h){release();glass=optics(w,h)}
     const {lensBuffer,filmScene,passCam,uni}=glass;
     sun.position.copy(sun.target.position).addScaledVector(loc(pan,1.24,2.62).sub(loc(0,0,0)),48);
     sun.color.setHex(0xffe0bb);sun.intensity=4.98;
     R.shadowMap.needsUpdate=true;
     uni.sharp.value=d;uni.iris.value=g;uni.nearP.value=cam.near;uni.farP.value=cam.far;
     R.autoClear=true;R.setRenderTarget(lensBuffer);R.render(scene,cam);R.setRenderTarget(old);R.render(filmScene,passCam)
   }finally{
     R.setRenderTarget(old);R.autoClear=ac;
     sun.position.copy(orig);sun.color.copy(col);sun.intensity=intensity;R.shadowMap.needsUpdate=true
   }
 }
 return {start,stop,tick,render,get active(){return !!cached},get seconds(){return time},get progress(){return time/7}}
}
