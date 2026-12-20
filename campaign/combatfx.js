// Reusable battle layer: incoming-fire azimuth, bullet impacts and smoke drifting with the wind.
function makeBattleEffects(T,scene,nav,cam,sound){
 const {min,max,random,cos,sin,hypot,PI}=Math,v=(...a)=>new T.Vector3(...a);
 const group=new T.Group();scene.add(group);group.name='烟尘与碎石';
 const screen=document.createElement('div');screen.id='dustLenses';screen.innerHTML=`<div id="rideBearing"><i></i></div><div id="rideFlash"></div><div id="rideFog"></div>`;
 screen.style.cssText='position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:4';
 const [ring,flash,veil]=screen.children;
 const css=document.createElement('style');css.textContent=`
 #rideBearing{position:absolute;width:clamp(102px,21vh,190px);aspect-ratio:1;top:45%;left:50%;will-change:transform;opacity:0}
 #rideBearing i{display:block;position:absolute;inset:-1px 0 0;border-radius:50%;background:conic-gradient(from -42deg,transparent 0deg,#ff331a 31deg,#ffb637 42deg,#ff331a 51deg,transparent 84deg);
 mask-image:radial-gradient(closest-side,transparent 88%,black 91%,black 96%,transparent);filter:drop-shadow(0 0 3px #570901)}
 #rideFlash,#rideFog{position:absolute;inset:0;opacity:0;will-change:opacity}
 #rideFlash{background:radial-gradient(closest-side,transparent 48%,#38301e22 82%,#080d13a8 180%)}
 #rideFog{background:linear-gradient(#b9b9ae99,#74716add);mix-blend-mode:screen}`;
 document.head.append(css);document.body.append(screen);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=192;const c=canvas.getContext('2d');
 let k=5883;const seed=()=>((k=Math.imul(1664525,k)+1013904223)>>>0)/4294967296;
 for(let i=0;i<150;i++){
   const a=seed()*PI*2,r=seed()**.5*61,x=96+cos(a)*r,y=96+sin(a)*r,b=10+seed()*26,grad=c.createRadialGradient(x,y,0,x,y,b);
   grad.addColorStop(0,'rgba(255,255,255,'+(.34*(1-r/85))+')');grad.addColorStop(1,'rgba(255,255,255,0)');
   c.fillStyle=grad;c.fillRect(0,0,192,192)
 }
 const texture=new T.CanvasTexture(canvas),smoke=Array.from({length:29},(_,i)=>{
   const m=new T.Sprite(new T.SpriteMaterial({map:texture,color:[0xdad7d1,0xbfbab3,0x928e85,0xd4c7b5][i%4],depthWrite:false,transparent:true}));
   m.visible=false;group.add(m);return m
 });
 const debris=[],rock=new T.DodecahedronGeometry(.026,0),timber=new T.BoxGeometry(.071,.014,.025),cloud=new T.SpriteMaterial({map:texture,depthWrite:false,transparent:true,color:0xc2b19b});
 const rockMats=[0xae9074,0x886c55,0x83796d,0x645448].map(color=>new T.MeshLambertMaterial({color}));
 for(let i=0;i<36;i++){
   const m=i%5===0?new T.Sprite(cloud.clone()):new T.Mesh(i%2?rock:timber,rockMats[i%4]);
   m.visible=false;group.add(m);debris.push({m,i,v:v(),life:0,base:0})
 }
 let angle=0,shock=0,az=0,age=0,origin=v(),cool=0,where=0;
 function impact(hit,scale=1){
   if(cam.position.distanceTo(hit)>56)return;
   for(let j=0;j<11;j++){
      const a=debris[where++%debris.length];a.m.visible=true;a.m.position.copy(hit);a.base=hit.y-1.8;
      a.life=(a.i%5?.53:.88)*(.7+random()*.4);
      const r=random()*2*PI,d=scale*(.8+random()*3.2);
      a.v.set(cos(r)*d,.65+random()*2.18,sin(r)*d);if(!(a.i%5))a.v.multiplyScalar(.17);
      a.m.material.rotation=r
   }
 }
 function warn(bearing,hit){
   if(!hit&&az>.28)return;
   angle=bearing;az=hit?1:.55;shock=max(shock,hit?1:.51)
 }
 function deploy(p,yaw){
   if(cool>0)return false;
   age=9;cool=26;origin.set(p.x,p.y+.7,p.z);
   for(let i=0;i<5;i++){
      const x=origin.x+sin(yaw)*.59,z=origin.z-cos(yaw)*.59;
      if(!nav.clear(x,z,origin.y-.7,.16))break;
      origin.set(x,nav.floor(x,z,origin.y-.7)+.7,z)
   }
   sound.play('dodge');sound.play('flame',0);return true
 }
 function blocked(a,b){
   if(age<.75||age>8.53)return false;
   const dx=a.x-b.x,dz=a.z-b.z,t=min(1,max(0,((origin.x-b.x)*dx+(origin.z-b.z)*dz)/max(.01,dx*dx+dz*dz)));
   return hypot(b.x+dx*t-origin.x,b.z+dz*t-origin.z)<3.8
 }
 function tick(dt,p,time,yaw=0,show=true){
   screen.hidden=!show;group.visible=show;if(!show)return;
   age=max(0,age-dt);cool=max(0,cool-dt);az=max(0,az-dt*1.22);shock=max(0,shock-dt*1.32);
   ring.style.opacity=min(1,az*2);if(az>0)ring.style.transform='translate(-50%,-50%) rotate('+(angle-yaw)+'rad)';
   flash.style.opacity=min(.92,shock*.79+max(0,40-p.hp)*.01);
   for(let a of debris){
      if(!a.m.visible)continue;
      a.life-=dt;
      if(a.life<0||a.m.position.y<a.base){a.m.visible=false;continue}
      if(a.i%5){a.v.y-=dt*10.1;a.m.rotation.x+=dt*(a.i%3?7:-8);a.m.rotation.z+=dt*4.3}
      else{a.v.multiplyScalar(Math.exp(-6*dt));a.m.scale.setScalar(1.08-a.life);a.m.material.opacity=a.life*.94}
      a.m.position.addScaledVector(a.v,dt)
   }
   if(age>0){
      const t=9-age,fade=min(1,age*.57),growth=min(1,t*1.3);
      for(let i=0;i<smoke.length;i++){
         const m=smoke[i],a=i*3.872+t*.15,r=(.36+i%4*.79)*growth;
         m.visible=true;m.position.set(origin.x+cos(a)*r-.28*t,origin.y+sin(a*2)*.42+growth*(.52+.61*sin(i*19.2))+.084*t,origin.z+sin(a)*r);
         m.scale.setScalar((2.46+i%8*.4+.065*t)*growth);m.material.opacity=fade*.68;m.material.rotation=i*.93+t*.083
      }
      veil.style.opacity=min(1,max(0,4-hypot(p.x-origin.x,p.z-origin.z))*.13)*fade*growth;
   }else if(smoke[0].visible){for(let m of smoke)m.visible=false;veil.style.opacity=0}
 }
 function reset(){az=shock=age=cool=0;for(const a of group.children)a.visible=false;screen.hidden=true;veil.style.opacity=0}
 return {impact,warn,deploy,blocked,tick,reset,replenish(){cool=0},get cooldown(){return cool}}
}
