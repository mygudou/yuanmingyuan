// The cavalryman loosens the reins. Entering danger always returns control
// to the rider, even if the safe-road accessibility option is enabled.
const GardenRoad={
 allowed({ride,familiar,access,combat,stealth,armed,fire,loud,panic,post,air,action}){
   return !!(access||ride&&familiar)&&!(combat||stealth||armed||fire||loud||panic||post||air||action);
 },
 aids({difficulty,line,mini,aid}){
   return {line:!!line&&difficulty!==2,mini:!!mini&&difficulty!==2,markers:!!aid&&difficulty!==2}
 },
 reason(s){
   if(s.armed||s.air||s.action)return '忙完手里的事再走';
   if(s.fire||s.panic||s.loud)return s.ride?'枣红不安，收住缰':'前头有动静，慢些走';
   if(s.post||s.combat||s.stealth)return s.ride?'前面有人，自己掌缰':'前面有人，留心脚步';
   if(!s.ride)return '先上马，再松缰';
   return '这条路枣红没走过'
 }
};

// Sky and light between chapters. Native sun and moon still run the garden
// shadows and reflections. Only the campaign borrows the horizon and fill.
const GardenDay=Object.freeze({
 sky:chapter=>chapter<4?1:4,
 grade(i){
   const setting=[1,.84,.67,.5,.38,.25,.14,.08,.04][i]||0;
   const embers=[.04,.08,.12,.19,.28,.43,.59,.71,.85,1,.91,.77,.65,.53,.36,.19][i-8]||0;
   const east=[.06,.14,.28,.5,.75,1][i-18]||0;
   const mark=['黄昏','暮色','月夜','烟起','火光','将明'][i>>2];
   return {setting,embers,east,mark}
 },
 light(chapter,dark,torch,dist){
   const {setting,embers,east}=GardenDay.grade(chapter);
   // A red sky gives little light on the road. A nearby lantern matters more.
   const base=dark?.08:.265+.47*setting+.092*embers+.162*east;
   return Math.min(1,base+(torch?Math.max(0,1-dist/18):0))
 }
});

// Only decorative fittings which remain on the same patch of ground.
// Keep the whole silhouette, distant lights and every campaign prop.
// The renderer restores its temporary hide list in a finally block.
function makeGardenDetailRange(T,scene){
 const limits=new Map([
   ['海晏堂南坡 · 林下灌丛',540],['中轴宫灯 · v137',335],
   ['馆阁书事 · 点册、展卷与录帖',375],['v137 activities',375]
 ]);
 const details=[];
 for(const group of scene.children){
   const range=limits.get(group.name);
   if(!range)continue;
   group.updateWorldMatrix(true,true);
   group.traverse(o=>{
     if(!o.isMesh||o.isSkinnedMesh||o.isSprite||!o.frustumCulled)return;
     if(group.name==='v137 activities'&&o.name!=='碑刻')return;
     // The base geometry of an InstancedMesh covers just one instance.
     const source=o.isInstancedMesh?o:o.geometry;
     if(!source.boundingSphere)source.computeBoundingSphere();
     const s=source.boundingSphere?.clone().applyMatrix4(o.matrixWorld);
     if(s&&s.radius>0)details.push({o,center:s.center,limit:(range+s.radius)**2})
   })
 }
 return (camera,hidden)=>{
   if(camera.position.y>28||camera.userData.allSides||camera.fov<28)return;
   for(const {o,center,limit} of details)
     if(o.visible&&camera.position.distanceToSquared(center)>limit)hidden.push(o)
 }
}

// At a distance a brow hair or a thread covers less than a pixel.
// Keep eyes, skin, hands, cloth and hair silhouettes at every range.
// The list joins the renderer's temporary omissions for this pass only.
function makeGardenStitches(T){
 const people=new Set(),track=new WeakMap(),place=new T.Vector3();
 function remember(actor){
   if(typeof WeakRef!=='function'||!actor?.g?.traverse||track.has(actor.g))return actor;
   const bits=[];
   actor.g.traverse(o=>{
      if(!o.isMesh)return;
      if(o.name==='发丝 · 睫毛与眉毛'||o.name==='盘扣 · 纽袢与扣头')bits.push(o)
   });
   if(bits.length){
      people.add(new WeakRef(actor.g));
      track.set(actor.g,{bits,far:false})
   }
   return actor
 }
 function trim(camera,scene,height,hidden){
   if(!camera.isPerspectiveCamera||camera.userData.allSides||!height)return;
   const scale=height*Math.abs(camera.projectionMatrix.elements[5])*.5;
   const view=camera.matrixWorldInverse.elements;
   for(const ref of people){
      const root=ref.deref();
      if(!root){people.delete(ref);continue}
      let it=root;
      while(it&&it!==scene&&it.visible)it=it.parent;
      if(it!==scene)continue;
      const item=track.get(root);
      // Use the current frame, including a zoom or change of camera.
      // Two distances keep a breathing figure from flickering on the edge.
      root.getWorldPosition(place);
      // Distance down the lens, not distance along a ray to the corner.
      // On a wide screen a face near the edge is still the same size.
      const depth=-(view[2]*place.x+view[6]*place.y+view[10]*place.z+view[14]);
      const range=Math.max(5,scale/(item.far?114:94));
      item.far=depth>range;
      if(item.far)for(const mesh of item.bits)if(mesh.visible)hidden.push(mesh)
   }
 }
 return {remember,trim}
}

// Some low sprays sit directly at the rider's eye height. Fade only
// foliage close to the camera, keeping trunks, cover and shadows intact.
// Thin the edges of the existing leaf texture before its normal alpha
// test. No extra pass and no screen-space dots at the edge of a spray.
function clearLowBoughs(scene,light,shoulder){
 const materials=new Set();
 scene.traverse(o=>{
   if(!o.isInstancedMesh||!/^Boughs \d+$/.test(o.name))return;
   const m=o.material;
   if(materials.has(m))return;
   materials.add(m);
   const old=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-rider-boughs-arm';
   m.onBeforeCompile=function(shader,renderer){
     old.call(this,shader,renderer);
     const seam='#include <alphatest_fragment>';
     if(!shader.fragmentShader.includes(seam)||!shader.fragmentShader.includes('vSpray.w'))return;
     shader.uniforms.gardenView=light;
     shader.uniforms.shoulderArm=shoulder;
     shader.fragmentShader='uniform vec4 gardenView;uniform float shoulderArm;\n'+shader.fragmentShader.replace(seam,`
       if(gardenView.w>.5&&vSpray.w<=1.5&&vViewPosition.z<2.68+shoulderArm){
         // Distance from the segment joining the eye to the rider, in view space.
         // Its end follows the actual shortened boom near gates. Keep the canopy
         // around the frame as well as all bark and the depth used for shadows.
         vec3 leaf=vViewPosition;
         leaf.z=max(0.,leaf.z-shoulderArm);
         diffuseColor.a*=smoothstep(.68,7.15,dot(leaf,leaf));
       }
     `+seam)
   };
   m.needsUpdate=true
 })
}

function makeGardenDusk(T,engine){
 const {top,day,scene}=engine;
 // Preserve the garden's rippled, mirrored water. The moon lights individual
 // facets and a gun flash leaves a broken column below the actual firing point.
 const lake={value:new T.Vector4()},seamWater='gl_FragColor.rgb=mix(wSurface,wAerated,min(.29,.317*wFoam));';
 const surfaces=new Set();
 scene.traverse(o=>{
   const m=o.material;
   if(!m?.userData?.waterSurface||surfaces.has(m))return;
   surfaces.add(m);
   const old=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-rider';
   m.onBeforeCompile=function(shader,renderer){
     old.call(this,shader,renderer);
     if(!shader.fragmentShader.includes(seamWater))throw Error('园林水面已变更');
     shader.uniforms.lakeWatch=lake;
     shader.fragmentShader='uniform vec4 lakeWatch;\n'+shader.fragmentShader.replace(seamWater,seamWater+`
       if(lakeWatch.w>.5){
         float crest=clamp(wN.x*6.+wN.z*9.+.5,0.,1.);
         vec3 skyBlue=mix(vec3(.012,.037,.058),vec3(.063,.132,.173),crest*crest);
         float glint=max(0.,dot(reflect(-wV,wN),normalize(vec3(.77,.154,-.54))));
         gl_FragColor.rgb+=wOcclusion*(skyBlue*(1.-.59*wF)+vec3(.68,.87,1.)*pow(glint,230.)*.87);
         vec2 light=lakeWatch.xy-pW.xz;
         vec2 ray=normalize(wV.xz);
         float row=abs(ray.x*light.y-ray.y*light.x+dot(wN.xz,vec2(9.,-5.)));
         float d=length(light);
         float reach=smoothstep(-.4,1.,-dot(ray,light))*(1.-smoothstep(3.,38.,d));
         gl_FragColor.rgb+=vec3(1.,.33,.084)*lakeWatch.z*reach*(.32+.94*crest)/(1.+row*row*1.67);
       }`);
   };
   m.needsUpdate=true
 });
 const mat=top.sky.material,glow=new T.Vector4(0,0,0,0);
 const seam='gl_FragColor=vec4(c,1.);';
 if(!mat.fragmentShader.includes(seam))throw Error('园林天穹已变更');
 mat.uniforms.riderGlow={value:glow};
 const shoulder={value:0};
 clearLowBoughs(scene,mat.uniforms.riderGlow,shoulder);
 mat.fragmentShader='uniform vec4 riderGlow;\n'+mat.fragmentShader.replace(seam,`
   if(riderGlow.w>.5){
     float west=riderGlow.x, fire=riderGlow.y, east=riderGlow.z;
     float bank=1.-smoothstep(.005,.485,abs(p.y));
     float rim=1.-smoothstep(.01,.23,abs(p.y));
     // The last narrow red band stays in the west. Fire shows through
     // the lower cloud deck, then a cold blue wash rises in the east.
     float sunset=smoothstep(-.45,.83,-p.x);
     float dawn=smoothstep(-.65,.78,p.x);
     float smoke=.67+.14*sin(p.x*16.+p.z*7.)+.11*cos(p.z*24.+p.y*19.);
     if(nightSky<.5)c*=mix(vec3(.13,.145,.21),vec3(.77,.59,.45),west*west);
     c+=vec3(.53,.132,.046)*west*bank*(.24+sunset);
     c+=vec3(.335,.066,.011)*fire*smoke*(bank*.42+rim*.88);
     c+=vec3(.23,.305,.42)*east*(.21+bank)*(.4+.56*dawn);
     c+=vec3(.315,.173,.073)*east*dawn*rim;
     if(riderGlow.w>1.5){
       c+=vec3(.021,.071,.137)*(.34+bank*.8)+vec3(.102,.067,.044)*rim*smoke;
       vec3 moon=normalize(vec3(.77,.154,-.54));
       float disk=length(p-moon);
       c+=vec3(.89,.95,1.)*(1.45*(1.-smoothstep(.015,.016,disk))+.34/(1.+157.*disk*disk));
     }
   }
   `+seam);
 mat.needsUpdate=true;
 // The count of hemisphere lights is part of every lit WebGL program.
 // At dawn and dusk vary radiance only, keeping one layout for the garden.
 const fill=engine.riderLight||new T.HemisphereLight(0xcad8eb,0xa5927d,0);
 fill.name='檐口散光';if(!fill.parent)scene.add(fill);
 const color=new T.Color(),base=scene.fog.color.clone();
 let current=-1,ink=null;
 function clear(){
   if(current<0)return;
   if(day.id===4)scene.fog.color.copy(base);
   current=-1;ink=null;lake.value.set(0,0,0,0);glow.set(0,0,0,0);fill.intensity=0
 }
 function set(i){
   if(i===current&&day.id===GardenDay.sky(i))return;
   clear();
   const phase=GardenDay.sky(i);
   if(day.id!==phase){day.set(phase);engine.pool.reset()}
   const {mark,setting,embers,east}=GardenDay.grade(i);
   const fuhai=i===9;
   current=i;glow.set(setting,embers,east,fuhai?2:1);
   lake.value.set(0,0,0,+fuhai);
   base.copy(scene.fog.color);
   if(phase===4){
     fill.color.setHex(0xcad8eb).lerp(color.setHex(0xff924b),embers*.81).lerp(color.setHex(0xe5e9ff),east);
     fill.groundColor.setHex(0x958574).lerp(color.setHex(0xe3693e),embers*.57);
     fill.intensity=.39+setting*.64+embers*.22+east*.57;
     scene.fog.color.lerp(color.setHex(0xaa7359),setting)
       .lerp(color.setHex(0x98412c),embers*.68).lerp(color.setHex(0x9cacbe),east*.83)
   }
   if(fuhai){
     fill.intensity=1.65;fill.color.setHex(0xbcdbff);fill.groundColor.setHex(0xe4b592);
     scene.fog.color.setHex(0x6484a0)
   }
   ink={mark,setting,embers,east,fog:scene.fog.color.getHex(),fill:fill.intensity}
 }
 // A visit in the garden owns its light only until the title
 // screen. Do not borrow the fires or a second moon from the story.
 function outside(phase){
   if(phase===1){set(0);return}
   if(current===24+phase&&day.id===phase)return;
   clear();
   if(day.id!==phase){day.set(phase);engine.pool.reset()}
   current=24+phase;base.copy(scene.fog.color);
   if(phase===4){
     fill.color.setHex(0xbcdbff);fill.groundColor.setHex(0xe4b592);
     fill.intensity=1.07;
     scene.fog.color.lerp(color.setHex(0x6484a0),.62)
   }
   ink={mark:day.label,setting:0,embers:0,east:0,fog:scene.fog.color.getHex(),fill:fill.intensity}
 }
 return {set,outside,clear,arm(metres){shoulder.value=metres},glare(x,z,power){lake.value.set(x,z,power,lake.value.w)},get status(){return ink}}
}

// Layers of wind-driven haze over the actual strip of road revealed by a
// chapter cut. The camera passes above them. No combat effects or opacity
// over the HUD. Reuse one deterministic mask and keep gameplay RNG alone.
function makeGardenDrift(T,scene){
 const bank=new T.Group();bank.name='换章 · 飘烟';bank.visible=false;scene.add(bank);
 function ribbons(){
   const n=128,data=new Uint8Array(n*n*4),noise=new Float32Array(n*n);
   let seed=1860;
   for(let i=0;i<noise.length;i++){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise[i]=seed/4294967296
   }
   function field(x,y){
     const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
     const v=(xx,yy)=>noise[(xx&(n-1))+(yy&(n-1))*n];
     return ((1-a)*v(i,j)+a*v(i+1,j))*(1-b)+((1-a)*v(i,j+1)+a*v(i+1,j+1))*b
   }
   for(let i=0;i<noise.length;i++){
     const x=i%n,y=i>>7,u=x/n*2-1,v=y/n*2-1;
     const mask=Math.max(0,1-u*u-v*v);
     const m=field(x/23,y/18)*.56+field(x/11,y/9)*.28+field(x/4,y/4)*.16;
     const shade=142+Math.floor(110*m);
     data.set([shade,shade,shade,Math.min(255,Math.floor(mask*mask*(m*m*636+33)))],i*4)
   }
   const texture=new T.DataTexture(data,n,n,T.RGBAFormat);
   texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
   const plane=new T.PlaneGeometry(1,1);
   for(let k=0;k<3;k++){
     const m=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.DoubleSide});
     m.forceSinglePass=true;
     const sheet=new T.Mesh(plane,m);
     sheet.rotation.order='YXZ';sheet.rotation.x=-Math.PI*.5+.13*(k-1);
     bank.add(sheet)
   }
 }
 function reset(){bank.visible=false}
 function place([x,z],floor,h,i,id){
    if(!bank.children.length)ribbons();
    bank.position.set(x,floor,z);bank.rotation.y=id*2.326;
    const light=GardenDay.grade(i);
    bank.children.forEach((m,k)=>{
      m.material.color.setHex(0x999db1).lerp(new T.Color(0xd5824e),light.embers*(1-k*.32));
      m.position.set(0,h*(.25+.125*k),(.5-k)*h*.16);
      m.scale.set(h*(2.3-k*.25),h*(1.16+k*.17),1);
      m.rotation.y=k*.23
    })
 }
 function wind(t,h){
   const fade=Math.sin(Math.PI*t)**2;
   bank.visible=fade>.03;
   if(!bank.visible)return;
   bank.children.forEach((m,k)=>{
     m.position.x=h*((t-.5)*(.48+k*.13)+.08*(k-1));
     m.material.opacity=fade*(.69-.09*k)
   })
 }
 return {reset,place,wind,get visible(){return bank.visible}}
}

// Between two playable stretches the camera looks down the real canal or
// avenue as time passes. No input, combat, pickups or automatic riding
// occurs during this short shot. No chapter, save or encounter is skipped.
function makeGardenCrossing(T,journey,cam,nav,scene){
 const {survey,route}=journey;
 const {min,max,PI,sin,cos,hypot}=Math;
 const rig=new T.Vector3(),centre=new T.Vector3();
 const drift=makeGardenDrift(T,scene);
 let span=null,time=0,duration=0,hazeHeight=0;
 function begin(s,turn){
   drift.reset();span=s||null;time=hazeHeight=0;
   if(!span)return;
   duration=min(5.8,1.65+s.meters*.017);
   if(turn){
     hazeHeight=48+min(74,s.meters*.38);
     const p=sample(.5);
     drift.place(p,max(0,nav.floor(...p)),hazeHeight,turn,s.id)
   }
 }
 function sample(at){
   const m=survey[span.from]+max(0,min(1,at))*span.meters;
   let i=span.from+1;
   while(i<span.to&&survey[i]<m)i++;
   const [x,z]=route[i-1],[u,v]=route[i],t=(m-survey[i-1])/(survey[i]-survey[i-1]);
   return [x+(u-x)*t,z+(v-z)*t]
 }
 function tick(dt,player){
   time+=dt;
   const n=min(1,time/duration),t=n*n*(3-2*n),[x,z]=sample(t);
   // Fixed screen axis. Smoothing the focal point across the corners keeps
   // the camera from snapping when the path doubles back along a wall.
   const [a,b]=sample(t-.12),[c,d]=sample(t+.12);
   const [x0,z0]=route[span.from],[x1,z1]=route[span.to];
   const theta=Math.atan2(x1-x0,z1-z0),height=26+min(74,span.meters*.38);
   const arc=sin(PI*n),h=22+height*arc;
   centre.set((a+x*2+c)/4,0,(b+2*z+d)/4);
   const side=cos(PI*n)*(span.id%2?1:-1)*min(14,span.meters*.09);
   rig.copy(centre);rig.x+=side*cos(theta)-sin(theta)*h*.58;rig.z-=side*sin(theta)+cos(theta)*h*.58;
   rig.y=h+max(0,nav.floor(x,z));
   player.x=x;player.z=z;player.speed=0;player.y=nav.floor(x,z);
   cam.position.copy(rig);cam.lookAt(centre);cam.userData.lens=cam.fov=51;
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
   if(hazeHeight)drift.wind(n,hazeHeight);
   if(n===1){span=null;return true}
   return false
 }
 return {begin,tick,get haze(){return drift.visible?time/duration:0},skip(){time=duration},get active(){return !!span},get distance(){return span?.meters||0}}
}
