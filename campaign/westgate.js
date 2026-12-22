/* 西夹道。前方兵线拦路，绝不穿过联军；沿园中马道退入西侧值房院。
   独立舞台懒加载，原角色、任务、键位、剧情时钟和战斗数据不写入。 */
function makeWestGate(T,a,{actors,layer,sound,wardrobe,options={}}){
 const cam=a.cam,V=(...v)=>new T.Vector3(...v),{sin,cos,min,max,PI:pi}=Math;
 const cl=t=>max(0,min(1,t)),s=t=>{t=cl(t);return t*t*(3-2*t)};
 const view=(pos,to,fov)=>{
  cam.position.copy(pos);cam.lookAt(to);
  const width=max(.42,min(1,cam.aspect));
  cam.fov=cam.userData.lens=360/pi*Math.atan(Math.tan(fov*pi/360)/width);
  cam.updateProjectionMatrix();cam.updateMatrixWorld(true);a.renderer.shadowMap.needsUpdate=true
 };
 let stage,horse,rider,king,gun,soldiers,fx,cached=null,time=0;
 const day=i=>{if(a.day.id!==i){a.day.set(i);a.pool.reset()}}
 let building;
 function stageSet(){
  if(stage)return true;
  building??=assemble();
  if(!building.next().done)return false;
  building=null;return true
 }
 function* assemble(){
  const g=new T.Group();g.name='大宫门 · 折马入西夹道';g.visible=false;
  horse=X8A(0);yield;
  rider=za({...rV(1,2),level:2});yield;
  king=actors.emperor();g.add(king.root);yield;
  gun=actors.gun();
  gun.bind?.(rider.g);
  g.add(horse.g,rider.g,gun.root);
  const seat=createPillionMount(T,a.nav,horse,rider,king,sound);seat.load(false,true);
  yield;
  wardrobe?.(king,rider);
  soldiers=[];
  for(let k=0;k<line.length;k++){
    if(k%4===0)yield;
    const o=actors.soldier(140+k);
    soldiers.push(o);g.add(o.root)
  }
  yield;
  g.add(createProps());fx=smog(g);stage=g;a.scene.add(g)
 }
 function restoreKey(key,value){
   if(value===undefined)delete cam.userData[key];else cam.userData[key]=value
 }
 function start(){
   if(cached)stop();
   while(!stageSet()){} // Replays need not have had a walk-up.
   cached={day:a.day.id,visibility:layer.visible,eye:cam.position.clone(),aim:cam.quaternion.clone(),up:cam.up.clone(),lens:cam.userData.lens,
     film:cam.userData.filmShadows,fov:cam.fov,near:cam.near,far:cam.far,zoom:cam.zoom};
   // Campaign keeps its predawn light. The independent gallery retains its own sun.
   if(!a.top.sky.material.uniforms.riderGlow?.value.w)day(1);
   stage.visible=true;layer.visible=false;
   cam.userData.filmShadows=true;cam.far=7500;cam.zoom=1;cam.near=.065;
   time=0;fx.clear();
   for(let i=-16;i<0;i++)actorsAt(i,1/24);
   draw(0,-.01,.001);return 9
 }
 function stop(){
   if(!cached)return;
   const c=cached;cached=null;
   stage.visible=false;layer.visible=c.visibility;day(c.day);
   cam.position.copy(c.eye);cam.quaternion.copy(c.aim);cam.up.copy(c.up);
   restoreKey('lens',c.lens);restoreKey('filmShadows',c.film);
   cam.fov=c.fov;cam.near=c.near;cam.far=c.far;cam.zoom=c.zoom;
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true);a.renderer.shadowMap.needsUpdate=true
 }
 function tick(dt){
   if(!cached)return true;
   const t0=time;time=min(9,max(0,dt)+time);
   if(time>=9-1e-7){time=9;stop();return true}
   draw(time*24,t0*24,time-t0);
   return false
 }
 function draw(i,prev,dt){
   let p=actorsAt(i,dt);volley(i,p,prev);
   fx.update(i,p,prev);
   expose(i,p)
 }
// World-space knots. Columns: 24fps timeline, garden X,Z, and physical tangents m/s.
const knots=[
[-16,669.04,1227.48,-.07,8.12],
[0,669.01,1232.91,-.04,8.06],
[26,668.94,1241.29,-.07,7.13],
[36,668.78,1243.94,-.88,5.41],
[48,667.88,1246.13,-2.65,3.30],
[62,665.21,1247.39,-5.29,.26],
[76,662.47,1246.21,-3.63,-4.17],
[91,660.30,1242.50,-3.67,-7.61],
[128,653.50,1229.92,-4.23,-8.15],
[143,650.79,1225.36,-5.66,-5.22],
[157,646.68,1223.28,-7.70,-1.07],
[171,642.00,1223.00,-8.11,-.10],
[193,635.15,1223,-6.34,.02],
[206,631.809,1222.98,-5.78,-.40],
[220,628.87,1222.23,-4.48,-2.37]
];
function pos(i){
 let k=1;while(k<knots.length-1&&i>knots[k][0])k++;
 const [a,x,z,dx,dz]=knots[k-1],[b,y,w,dy,dw]=knots[k],t=(i-a)/(b-a),d=(b-a)/24;
 function cubic(x,y,h,j){return x+t*(h*d+t*(3*(y-x)-d*(2*h+j)+t*(d*(h+j)+2*(x-y))))}
 return V(cubic(x,y,dx,dy),0,cubic(z,w,dz,dw))
}
const dir=i=>pos(i+.15).sub(pos(i-.15)).multiplyScalar(80)
const yaw=i=>{let u=dir(i);return Math.atan2(u.x,u.z)};
const curb=(x,z)=>x>630&&x<639&&z<1226?.202*s((1.54-Math.abs(x-635))/.74)+.059*Math.exp(-8*(x-635)**2):a.nav.floor(x,z);

function actorsAt(i,dt){
 let p=pos(i),t=i/24+18,angle=yaw(i),d=dir(i),speed=d.length();
 let sn=sin(angle),co=cos(angle),ground=curb(p.x,p.z),turn= Math.atan2(sin(yaw(i-6)-yaw(i+6)),cos(yaw(i-6)-yaw(i+6)));
 const floor=(x,z)=>max(-.11,min(.15,curb(p.x+co*x+sn*z,p.z-sn*x+co*z)-ground));
 const pitchStep=.054*s((155-i)/67)+.05*turn+.159*s((i-174)/12)*(1-s((i-195)/14));
 let duck=.23*s((i-170)/13)*(1-s((i-198)/12));
 let roll=.20*turn;
 horse.g.position.set(p.x,ground,p.z);horse.g.rotation.set(0,angle,roll*.42,'YXZ');
 horse.pose(dt,speed,t,{ride:true,floor,rest:false,onStep:i<0?null:(foot)=>sound?.hoof?.((foot%2?.68:.86)*cl(speed/6))});
 horse.neck.rotation.y=-.206*turn;
 let seat=ground+horse.saddleY;
 let off=-sin(roll*.42)*horse.saddleY;
 rider.g.position.set(p.x+co*off+sn*.101,seat-.98,p.z-sn*off+co*.101);rider.g.rotation.set(pitchStep,angle,roll,'YXZ');
 let glance=turn+.6*s((i-21)/15)*(1-s((i-42)/20));
 gun.root.position.copy(rider.g.position).add(V(-co*.195,sin(t*6)*.009+1.363,sn*.195));gun.root.rotation.set(pitchStep,angle-.167*glance,roll*.58,'YXZ');
 gun.pose({time:t,move:cl(speed/8),pitch:-.025-pitchStep-.08*glance});
 rider.pose({time:t,dt,phase:0,speed:0,seated:true,ride:true,look:-glance*.69});
 king.root.position.set(p.x+co*off-sn*.327,seat+.027,p.z-sn*off-co*.327);
 king.root.rotation.set(.058+duck+.018*sin(t*6.1),angle,roll*.67,'YXZ');
 king.pose({mount:1,ride:true,time:t});
 const ruler=king.root.getObjectByName('夏朝冠 · 朱纬金顶').parent;
 ruler.userData.sculpt?.act({t,worry:.86,open:.155+.061*sin(6.34*t),up:-.21,heat:.48,blink:Math.exp(-((sin(t*.875+.27)*11.)**2))});
 rider.head.userData.sculpt?.act({t,worry:.52,open:.17,look:-.49*glance,heat:.31,blink:Math.exp(-((sin(t*1.13)*14.)**2))});
 return p
}
const line=[
 [650,1269,72],[653,1270,25],[656,1271,231],[659,1271.2,36],[661.6,1272.4,29],[664,1272.6,83],[666.3,1272.64,42],[668.1,1272.98,31],[670.7,1272.76,65],[673.7,1271.8,33],[676,1272,231],[679.7,1271.4,231],[682.5,1271.1,73],[685.6,1270.4,89],[689,1268.8,120],
 [649,1264,99],[647,1263,230],[646,1258,90],[644,1255,231],[642,1253,63],[641,1249,95],
 [689,1266,219],[690,1264,36],[692,1259,231],[694,1256,40],[696,1252,231],[696,1248,84]
];
function volley(i,p,prev){
 for(let [k,o] of soldiers.entries()){
   const [x0,z0,f]=line[k]; o.root.visible=i<123;
   if(!o.root.visible)continue;
   let q=max(0,(f-i-12)/24),v=cl(q*3.1),march=k>=15||k===0||k===14||k===6||k===11;
   let r=march?min(5.2,q)*(k>=15?1.82:1.69):0;
   let h=Math.atan2(x0-669,z0-1242),g=min(1,(1267-z0)*.08+.7);
   let dx=sin(h)*r*g,dz=cos(h)*r, x=x0+dx+sin(k*2.19)*.68,z=z0+dz+sin(k*5.1)*1.27+(k%3===1?2.31:0);
   o.root.position.set(x,a.nav.floor(x,z),z);
   o.root.rotation.y=Math.atan2(p.x-x,p.z-z);
   let fire=i<f?0:cl(1-(i-f)*.15),load=s((i-f-8)/36);
   o.pose({time:i/24+k*4.123,move:march&&q<5.2?v*.84:0,pitch:.032+cos(k*5.47)*.015,fire,reload:load,down:0,cover:0})
   if(prev<f&&f<=i){
     fx.shot(k,o.muzzle().clone());sound?.play?.("enemy",max(-.84,min(.84,(p.x-x)/20)))
   }
 }

}
function createProps(){
 const stage=new T.Group(); let g=streetModels(T);
 for(let [typ,x,z,k,sz] of [
 [0,661.26,1276.87,3.72,1.2],[2,665.14,1275.47,2.84,1.25],[1,666.23,1276.88,3.91,.93],[0,679.7,1276.2,3.29,.85],[2,681.86,1275.93,3.15,1.13],[0,684.8,1275.17,2.72,1.21],
 [0,690.3,1261.15,2.47,.94],[1,691.34,1260.67,2.64,1.13],[2,690.87,1258.5,1.94,1.24],
 [0,657.1,1262.52,3.91,1.08],[2,655.82,1262.19,3.57,1.2],
 [0,641.91,1230.47,1.64,.87],[2,643.14,1230.9,.9,.82],[2,641.53,1220.38,1.99,.90],
 [2,632.18,1219.93,1.95,.84]
 ]){
  let m=g[typ].clone();m.position.set(x,a.nav.floor(x,z),z);m.rotation.y=k;m.scale.setScalar(sz);
  stage.add(m)
 }
 return stage
}
function expose(i,p){
 if(i<46){
  let u=i/46;
  view(V(670.91+.03*u,2.68+.68*u,p.z-6.39-.8*u),V(668.35-1.66*s(u),1.62-.13*u,p.z+6.34-1.75*u),33.2+5.72*u)
 }else if(i<123){
  let u=(i-46)/77;
  view(V(666.55+18.45*u,29.32+8.23*u,1217.41-.81*u),V(669.58-18.13*s(u),.752,1254.72-15.68*s(u)),48.91+2.89*u)
 }else if(i<186){
  let u=(i-123)/63;
  view(V(p.x+1.73+5.64*u,2.35+.54*sin(u*pi),p.z+10.1-8.95*u),V(p.x-1.59-1.25*s(u),1.57,p.z-2.86+2.37*u),30.4+4.77*u)
 }else{
  let u=(i-186)/30;
  view(V(625.71-1.16*u,1.16-.32*u,1219.73-1.16*u),V(p.x-.34,1.56-.26*u,p.z),34+7*u)
 }
}
// Sparse, depth-tested powder clouds. Each source drifts in local world space.
function smog(g){
 let seed=19,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function field(flare){
  let c=document.createElement('canvas');c.width=c.height=192;
  let ctx=c.getContext('2d');
  function blob(x,y,r,w){
   let grd=ctx.createRadialGradient(x,y,.001,x,y,r);
   grd.addColorStop(0,'rgba(255,255,255,'+w+')');grd.addColorStop(.46,'rgba(255,255,255,'+w*.49+')');
   grd.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=grd;ctx.fillRect(0,0,192,192)
  }
  blob(96,96,95,flare?.95:.54);
  if(flare){blob(96,96,28,1);blob(96,96,14,1);blob(96,96,37,1)}
  else for(let i=0;i<180;i++){
    let th=rand()*2*pi,r=rand()**.73*69;
    blob(96+r*cos(th),96+r*sin(th),9+rand()*18,.29)
  }
  return new T.CanvasTexture(c)
 }
 const haze=field(false),glare=field(true),create=(color,lit=false)=>{
   let obj=new T.Sprite(new T.SpriteMaterial({color,map:lit?glare:haze,transparent:true,depthWrite:false,blending:lit?T.AdditiveBlending:T.NormalBlending}));
   obj.frustumCulled=true;g.add(obj);obj.visible=false;return obj
 };
 const hazeB=[...Array(25)].map((_,k)=>({o:create([0x998875,0xe5d5bb,0x7e7165,0xb3a594][k%4]),x:607+127*rand(),z:1280+rand()*25,y:3.91+rand()*8.27,d:16+rand()*14,h:rand()*2*pi}));
 const guns=line.map(([x,z,f],k)=>({k,f,origin:null,flash:create(0xffac58,true),gas:create(k%2?0xefedea:0xc6c4bc),echo:create(0xc2b7a6)}));
 const dust=[...Array(11)].map((_,k)=>({o:create(k%2?0xab9675:0xbfb5a6)}));
 const hits=[[34,668.8,1246.63],[39,671.19,1243.7],[43,667.38,1240.47],[70,662.27,1247.2],[81,662.08,1248.26],[99,660.78,1241.7],[111,661.43,1238.26],[142,652.32,1226.45]].map(([f,x,z])=>({f,x,z,o:create(0xdbd2bf),glint:create(0xebbb93,true)}));
 function puff(o,x,y,z,d,w,spin=0,r=1){
   o.visible=w>.001;
   if(!o.visible)return;
   o.scale.set(d,d*r,1);o.position.set(x,y,z);
   o.material.opacity=w;o.material.rotation=spin
 }
 let next=0;
 return {
  clear(){for(let k of guns)k.origin=null;for(let p of dust)p.start=null;next=0},
  shot(k,o){guns[k].origin=o},
  update(i,p,prev){
   for(let {o,x,y,z,d,h} of hazeB)puff(o,x-.05*i, y+.005*i+.27*sin(h+i*.04),z,d,i<46?.63:.10,h+.0019*i);
   for(let {k,f,origin:q,flash,gas,echo} of guns){
     let t=(i-f)/24;
     if(!q||t<0||t>3.4){flash.visible=gas.visible=echo.visible=false;continue}
     let x=q.x-.75*t,y=q.y+t*.56,z=q.z-1.5*(1-Math.exp(-3.2*t)),w=cl(1-t/2.78);
     if(options.flash===0)flash.visible=false;
     else puff(flash,q.x,q.y,q.z,1.65+.34*sin(i*3.45),cl(1-t/.165));
     puff(gas,x,y,z,.38+Math.sqrt(t)*(3.38+sin(k)*.62),.74*w**1.64,k+t*.74,.79);
     puff(echo,x-.56*t,y+.52*t,z+.22,1+Math.sqrt(t)*2.72,.41*w**1.22,k-t*.91)
   }
   for(let {f,x,z,o,glint} of hits){
    const t=(i-f)/24;
    if(t<0||t>1.1){o.visible=glint.visible=false;continue}
    if(prev<f)sound?.play?.('stone',x>p.x?-.33:.41)
    puff(o,x-.41*t,.171+.81*t,z-.28*t,.34+1.82*t,.82*cl(1-t)**1.72,.31-2.16*t,1.44);
    puff(glint,x,.11,z,.64,cl(1-t/.083))
   }
   if(i>=next){
    let foot=dust[(next/3|0)%dust.length];next+=3;foot.start=i;
    foot.p=p.clone();foot.p.x+=(rand()-.5)*.41;foot.p.z+=(rand()-.5)*.4;
    foot.p.y=curb(foot.p.x,foot.p.z)+.09
   }
   for(let {o,start,p:v} of dust){
    if(start==null){o.visible=false;continue}
    let t=(i-start)/24;
    puff(o,v.x-.27*t,v.y+.38*t,v.z,.192+1.22*t,.29*cl(1-t)**1.47,t+start)
   }
  }
 }
}
 return {start,stop,tick,prepare:stageSet,get objects(){return stage},get active(){return cached!==null},get seconds(){return time},get progress(){return time/9}}
}
