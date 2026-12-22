function makeAudience(T,engine,{actors,layer,sound,furnish,options={},enabled=()=>true}){
 const V=(...v)=>new T.Vector3(...v),pi=Math.PI,{min,max,sin,cos}=Math,cl=x=>min(1,max(0,x)),s=x=>cl(x)*cl(x)*(3-2*cl(x));
 const cam=new T.PerspectiveCamera(36,engine.cam.aspect,.028,46),task={obj:"royal",x:0,z:0,i:1},p={x:1,z:1};
 function view(pos,to,angle){cam.position.copy(pos);cam.lookAt(to);cam.fov=angle;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)}
 const masked=(scene)=>{scene.traverse(o=>{
 if(!o.isMesh||o.material?.transparent||o.material?.isMeshBasicMaterial)return;
 o.castShadow=o.receiveShadow=true
})};
function lightRig(stage,pos,aim,color,intensity,angle,far=8){
 let spot=new T.SpotLight(color,intensity,far,angle,.73,1.65);
 spot.position.set(...pos);spot.target.position.set(...aim);stage.add(spot,spot.target);
 spot.castShadow=true;spot.shadow.mapSize.setScalar(options.vis===0?768:2048);spot.shadow.bias=-.00029;spot.shadow.normalBias=.0035;
 spot.shadow.camera.near=.16;spot.shadow.camera.far=far;spot.shadow.radius=3;return spot
}

const R=engine.renderer, screen=R.getDrawingBufferSize(new T.Vector2()),lensBuffer=new T.WebGLRenderTarget(screen.x,screen.y,{type:T.HalfFloatType,samples:2});
lensBuffer.depthTexture=new T.DepthTexture(screen.x,screen.y,T.UnsignedIntType);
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

const king=actors.emperor(),h=createThrone(T,layer,{floor:()=>0},king,[[0,1]],furnish);h.update(task,false,22.44,0,p);
  h.court(0);
  const hall=h.hall;
  const world=new T.Scene(),original=[hall.parent,king.root.parent];world.background=new T.Color(0x191010);world.add(hall,king.root);
  const broad=new T.HemisphereLight(0xc3cee6,0xe6ab8d,.52);world.add(broad);
  const fill=new T.DirectionalLight(0xbfd7fa,.24);fill.position.set(2,3,2);world.add(fill);
  const key=new T.PointLight(0xffe5bf,3.3,6,1.8);
  key.position.set(-1.48,2.27,2.49);hall.add(key);
  const glow=new T.PointLight(0xffbf73,2.6,4.6,1.91);glow.position.set(.47,2.53,-.61);hall.add(glow)
  const khead=king.root.getObjectByName('夏朝冠 · 朱纬金顶').parent;
  khead.userData.inAudience=true;textile2(T,khead);const face=fitPlayer(T,khead,"k"),servant=fitPlayer(T,h.extras.hero.head,"s");masked(world);
  const windowlight=hall.getObjectByName('帘外柔光'),cand=hall.getObjectByName('灯火轮廓光');
  windowlight.intensity=1.74;cand.intensity=1.1;
  const source=lightRig(hall,[2.68,2.85,.57],[0,1.19,.84],0xffe1b7,28,1.13);
  const side=lightRig(hall,[-2.24,2.36,1.11],[0,1,1.29],0xffc076,9,.96);
  const lights=new T.Group();hall.add(lights);lights.visible=false;
  const inlay=new T.MeshStandardMaterial({color:0x3e1915});
  for(let j=0;j<28;j++){
    const light=new T.Mesh(new T.BoxGeometry(.24,2.37,.05),new T.MeshBasicMaterial({color:[0xe9c084,0xe6a772,0xb25f40,0xfee5c5][j%4]}));
    light.position.set(-3.34+.24*j,2.25,4.79);lights.add(light);
    for(let q=0;q<2;q++){let beam=new T.Mesh(new T.BoxGeometry(q?.061:.016,2.4,.059),inlay);beam.position.set(-3.34+.24*j+q*.123,2.25,4.715);lights.add(beam)}
  }
  for(let i=0;i<10;i++){let beam=new T.Mesh(new T.BoxGeometry(7,.062,.088),inlay);beam.position.set(0,1.19+i*.235,4.675);lights.add(beam)}
  let port=new T.PointLight(0xff9e56,0,4,1.78);port.position.set(1.011,1.88,2.697);hall.add(port);
  const boards=[];
  for(let x of [-3.1,3.1]){
    const b=new T.Mesh(new T.BoxGeometry(.2,6,17),new T.MeshStandardMaterial({color:0x541716}));b.position.set(x,2,1.5);hall.add(b);boards.push(b)
    for(let j=0;j<13;j++){
      const f=new T.Mesh(new T.CylinderGeometry(.059,.068,4.4,12),new T.MeshStandardMaterial({color:0x381612}));
      f.position.set(x*.952,2.12,-2+j*.55);hall.add(f);boards.push(f)
    }
  }
  const local=(a,b,l)=>{const eye=hall.localToWorld(V(...a)),aim=hall.localToWorld(V(...b));view(eye,aim,l);return eye.distanceTo(aim)};
  const depth=head=>{let v=head.getWorldPosition(V());v.applyMatrix4(cam.matrixWorldInverse);return -v.z-.079};

h.court(null);h.react(0);king.root.visible=true;key.intensity=.54;
      
        const boy=h.extras.hero;
        hall.add(boy.g);boy.g.visible=false;
        boy.g.position.set(1.844,-.457,.545);boy.g.rotation.y=pi+.61;
        boy.g.userData.pillion={lean:.28,lower:.313,twist:.05,bank:.038};
        
        glow.intensity=.48;key.color.setHex(0xb1c3d9);windowlight.intensity=.28;cand.intensity=1.25;
        source.position.set(2.678,1.85,-1.095);source.target.position.set(.804,1.,-.38);source.color.setHex(0xffcd88);source.intensity=12.2;
        side.position.set(-1.86,1.79,2.8);side.target.position.set(.04,1.13,-.37);side.intensity=17;side.color.setHex(0xb2d4fb);
        fill.color.setHex(0xb9deff);fill.intensity=.38;
      
 broad.intensity=.38;
// Each beat is expressed in seconds. Gaze anticipates the head, and the
// chest settles after the mouth has started to speak.
const touch=gesture(T,khead.parent);let current=0,active=false,focus=2,fStop=.006;
let snd=null,doAudio=false;
const stretch=(t,a,b)=>s((t-a)/(b-a));
function perform(t){
 current=t;
 let d=3.7,g=.006;
 const P=(m,r)=>Math.exp(-(((t-m)/r)**2)),S=(a,b)=>stretch(t,a,b);
 const plateau=(a,b,c,d)=>S(a,b)*(1-S(c,d));
 const blinkAt=(m,w=.1,d=.081)=>S(m-d,m)*(1-S(m+.016,m+.016+w));
 const flinch=P(1.77,.11)+.36*P(2.31,.14), listen=S(3.45,4.24);
 const peep=S(3.82,4.38),recoil=P(4.3,.173),rise=S(4.11,5.51),know=S(4.93,5.42),free=S(5.05,6.56);
 const m=.073*listen+.057*peep-.039*recoil+.255*rise+.096*know+.086*free+.204*S(6.34,8.32)+.16*S(9.3,11.51);
 const holding=plateau(4.85,5.22,6.23,6.51),answer=S(8.12,8.96);
 const breathIn=P(8.96,.238),catching=P(9.367,.147)+.39*P(9.63,.084);
 const breakDown=plateau(9.08,9.54,9.67,10.37);
 const exhale=S(9.26,10.47),release=S(9.62,10.71),joyful=plateau(9.58,10.66,12.05,13.66);
 const laugh=.76*P(10.59,.189)+.67*P(11.42,.186)+.41*P(11.7,.155);
 const ache=plateau(11.26,11.84,12.24,12.86),plead=S(12.14,13.26);
 const swallow=P(12.604,.13),lean=S(12.81,14.33);
 const secondWind=.61*P(12.13,.145)+P(12.33,.125);
 const tearSlip=S(9.33,10.076)*4.05+S(9.65,10.93)*15.46+S(10.73,11.28)*5.4+S(11.15,12.84)*31.73+S(12.55,14.82)*13.21;
 // No random sampling. A game replay and the film can be sought to the same instant.
 const wave=.45*sin(t*38.83+.65)+.35*sin(t*24.7)+.2*cos(t*30.01);
 const shiver=wave*(.04+.25*recoil+.46*catching+.46*ache+.72*secondWind+.38*plead);
 h.update(task,false,22.44+t,0,p);h.react(m);h.pose();touch(t);
 source.intensity=9.61+3.53*rise;port.color.setHex(0xffcda4);
 fill.intensity=.175;
 side.intensity=11.42;key.intensity=.368;glow.intensity=.296;
 const thorax=.73*P(4.5,.33)+P(5.13,.29)-.51*P(5.85,.292)+.65*P(8.94,.32)-.98*P(9.58,.286)+.27*P(10.68,.42)-.59*P(11.79,.46)+.69*swallow;
 king.root.position.y+=-.012*flinch+.013*thorax-.019*exhale+.009*secondWind-.013*lean;
 king.root.position.z+=-.016*flinch-.014*recoil+.021*know+.013*breakDown+.024*lean;
 king.root.position.x+=.009*thorax-.013*breakDown-.009*lean;
 king.root.rotation.y+=-.082*peep+.092*P(5.22,.47)-.032*P(10.26,.643)+.028*lean;
 const dip=.05*P(4.32,.164)-.046*P(5.153,.215)+.031*P(5.83,.24)+.09*P(9.42,.249)+.058*P(9.679,.35)-.047*P(10.26,.377)+.044*P(11.32,.191)+.095*P(12.21,.267)-.054*P(12.67,.201)+.057*P(13.5,.25)+.06*P(14.27,.224);
 khead.rotation.x+=.021*flinch-.021*rise+dip+.022*shiver+.011*sin(t*4.13)+.05*lean;
 khead.rotation.y+=-.03*listen+.073*rise-.078*P(9.49,.392)-.042*P(10.44,.355)+.047*P(12.2,.384)+.036*P(13.1,.32)+.037*lean-.081*P(14.124,.325);
 khead.rotation.z+=.092*rise+.067*P(9.533,.487)-.014*P(10.82,.403)-.054*P(12.14,.41)-.106*lean+.011*shiver;
 const speak=.179*P(5.141,.117)+.435*P(5.317,.127)+.273*P(5.686,.135);
 const relief=.26*P(10.329,.112)+.42*P(10.648,.126)+.33*P(10.957,.148)+.51*P(11.37,.172)+.38*P(11.743,.164);
 const stay=.265*P(13.425,.111)+.34*P(13.709,.151)+.54*P(14.052,.11)+.22*P(14.35,.121);
 const bl=max(.74*blinkAt(4.192,.13),blinkAt(6.223,.153),blinkAt(9.331,.251),.088*blinkAt(10.494,.075),blinkAt(12.152,.208,.094),.82*blinkAt(13.573,.111));
 const undo=.18*rise+.129*P(4.78,.2)+.12*P(6.22,.3);
 const panic=.21+.06*sin(t*9.1)+.109*flinch;
 const hope=.12*answer+.19*breathIn+.113*P(9.046,.116);
 const pressed=plateau(5.88,6.08,6.156,6.42)+plateau(9.01,9.29,9.53,9.96)+.86*plateau(11.94,12.24,12.65,13.12);
 const resting=(1.-rise)*panic+undo+.084+hope-.13*release-.133*exhale;
 const open=min(.87,max(.0,resting*(1.-min(1.,pressed*1.07))+.031*shiver+.055*P(9.74,.119)+speak+relief+stay+.098*joyful+.069*lean));
 const smallSmile=plateau(8.63,9.113,9.174,9.477);
 const sob=plateau(11.52,11.938,12.28,12.668);
 face.act({t,open,
   joy:-.344*rise+.256*answer+.373*smallSmile-.142*breakDown+1.28*joyful+.237*laugh-.484*sob+.211*P(12.72,.305)-.314*lean,
   asym:-.124*know+.268*smallSmile+.189*P(10.016,.54)-.068*laugh+.165*sob+.127*lean,
   worry:.19+.361*rise+.202*holding+.298*answer+.431*catching+.183*joyful+.281*sob+.291*lean+.137*P(14.247,.223),
   look:.08+.24*S(3.857,3.923)-.741*S(4.31,4.382)-.132*S(4.885,4.95)+.174*S(5.7,5.769)-.152*S(6.344,6.438)-.113*answer+.206*S(8.88,8.961)+.219*S(9.27,9.342)-.279*S(9.823,9.926)+.123*S(10.433,10.521)-.13*S(11.211,11.29)+.191*S(12.031,12.247)-.14*S(12.464,12.553)-.137*S(13.581,13.663)+.22*S(14.016,14.091),
   up:-.39+.5*peep+.38*S(4.27,4.39)+.071*holding-.068*answer-.745*breakDown+.114*release-.48*sob+.106*plead-.166*lean,
   wide:.64*rise+.704*P(4.712,.286)+.286*holding-.892*answer-.229*joyful+.745*plead,
   blink:max(bl,.96*(1.-S(3.53,4.201))),
   heat:.079+.327*rise+.49*answer,grief:.08*rise+.214*answer+.33*joyful+.581*sob+.539*plead,
   tear:tearSlip,
   tight:.032+.392*breakDown+.213*joyful+.395*sob+.084*laugh,
   sniff:.49*P(4.72,.45)+.61*breathIn+.62*catching+.94*P(9.79,.116)+.566*P(11.87,.285)+.808*swallow,
   press:pressed,draw:.65*joyful+.43*smallSmile,flutter:shiver,
   purse:.64*P(5.171,.119)+.311*P(5.41,.088)+.535*P(10.971,.173)+.838*P(13.757,.128)+.26*P(14.4,.131)
 });
 const peak=P;
 boy.g.visible=false;lights.visible=false;port.intensity=0;
 if(t<1.6){
   h.view(cam,t/1.66,'wide');d=5.21;g=.002
 }else if(t<4){
   let u=stretch(t,1.25,4.71);
   local([1.665+.632*u,1.06-.184*u,1.728-1.25*u],[.473+.363*u,.96-.097*u,-.332-.274*u],36.5-10.54*u);
   d=depth(khead);g=.009
 }else if(t<6.61){
   const v=stretch(t,3.92,6.97);let target=khead.getWorldPosition(V());target.y+=.017-.012*v-.004*thorax-.015*P(4.879,.293);target.x+=.007*(1-v);
   view(hall.localToWorld(V(1.99-.232*v,1.04+.157*rise,.44-.272*v)),target,24-3.8*v);
   d=depth(khead);g=.014;
 }else if(t<8.61){
   const r=stretch(t,6.31,8.98);
   lights.visible=true;boy.g.visible=true;port.intensity=2.76;
   boy.g.userData.pillion.lean=.22+.112*s(r);
   boy.pose({time:t,phase:0,dt:.04167,speed:0});
   shootShun(T,boy)(t+19.3,.595,-.14-.3*r);
   boy.head.rotation.x+=.069*r-.014+.105*P(7.734,.233)-.028*P(7.18,.18);boy.head.rotation.y-=.226-.06*P(7.43,.417);boy.head.rotation.z+=.027-.047*r;
   servant.act({t,open:.088+.17*P(6.784,.18)+.265*P(7.084,.097)+.449*P(7.333,.109)+.481*P(7.672,.141)-.068*P(8.06,.232),purse:.72*P(7.013,.144),blink:blinkAt(7.79,.112),look:.129+.096*S(6.86,6.91)-.191*S(7.616,7.68)+.084*S(8.123,8.197),up:-.476-.171*P(7.72,.267)+.144*r,worry:.41+.266*r,joy:-.22+.34*r,asym:.077,tight:.13+.25*P(8.136,.25),heat:.484,wide:-.059,press:.512*P(8.052,.317)});
   boy.head.userData.neck?.(boy.g.getObjectByName("人物 · 椭圆颈部"),boy.costume.collar);const tar=boy.head.getWorldPosition(V());tar.y+=.011;
   view(hall.localToWorld(V(1.561+.036*r,.868+.031*r,-.923+.176*r)),tar,20.01);
   d=depth(boy.head);g=.0155
 }else{
   const v=stretch(t,8.38,13.32);
   let target=khead.getWorldPosition(V());const end=lean;target.y+=.004+.003*v-.011*end-.007*thorax+.012*breakDown+.005*sob;target.x+=.011*breakDown-.007*P(10.6,.611)+.013*lean;
   target.x-=.006;target.z-=.003;
   if(t<12.95)view(hall.localToWorld(V(1.786-.188*v,1.138+.033*v,.165-.224*v)),target,18.48-1.79*v);
   else view(hall.localToWorld(V(1.907-.098*end,1.168-.086*end,-.173+.142*end)),target,22.8+.94*end);
   d=depth(khead);g=.0203
 }
 cam.rotateZ(.0021*sin(t*2.754)+.00093*sin(t*9.78));
 cam.translateX(.00089*sin(t*5.73)+.00279*sin(t*1.35));cam.translateY(.00124*sin(t*3.43)+.00044*sin(t*12.13));
 focus=d-.011;fStop=g; cam.near=.028;cam.far=46;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
}
function render(){
 let sz=R.getDrawingBufferSize(screen);
 const ratio=sz.x/sz.y;
 let scale=Math.min(1,1248/Math.max(sz.x,sz.y));
 let nw=Math.round(sz.x*scale),nh=Math.round(sz.y*scale);
 if(options.vis!==0&&(lensBuffer.width!==nw||lensBuffer.height!==nh))lensBuffer.setSize(nw,nh);
 const ac=R.autoClear,prev=R.getRenderTarget(),un=R.shadowMap.enabled;
 cam.aspect=ratio;const fov=cam.fov;
 if(ratio<1)cam.fov=2*Math.atan(Math.tan(fov*Math.PI/360)/Math.max(.61,ratio))*180/Math.PI;
 cam.updateProjectionMatrix();R.autoClear=true;R.shadowMap.enabled=true;
 R.shadowMap.needsUpdate=true;
 uni.sharp.value=focus;uni.iris.value=fStop;
 if(options.vis!==0&&R.extensions.has('EXT_color_buffer_float')){
  R.setRenderTarget(lensBuffer);R.render(world,cam);R.setRenderTarget(null);R.render(filmScene,passCam);
 }else{R.setRenderTarget(null);R.render(world,cam)}
 R.setRenderTarget(prev);R.autoClear=ac;R.shadowMap.enabled=un;cam.fov=fov
}
document.addEventListener('visibilitychange',()=>{if(snd&&active&&document.hidden)snd.pause()});
function start(audio=true){
 current=0;active=true;doAudio=!!audio&&enabled();
 if(doAudio&&window.reunionSound){
   if(!snd)snd=new Audio(window.reunionSound);
   snd.currentTime=0;snd.volume=.83
 }
 perform(0);return 15
}
function stop(){active=false;if(snd)snd.pause()}
function tick(dt){
 if(!active)return true;
 if(current===0&&snd&&doAudio)snd.play().catch(()=>{});
 if(snd&&doAudio&&!document.hidden){
   if(snd.paused&&current<14.9)snd.play().catch(()=>{});
   if(Math.abs(snd.currentTime-current)>.19)snd.currentTime=current
 }
 current+=dt;if(current>=15){stop();return true}
 perform(current);return false
}
return {start,stop,render,tick,seek:perform,get seconds(){return current},get active(){return active},get progress(){return current/15}}
}
