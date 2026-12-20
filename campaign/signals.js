// Material targets on garden approaches. Every hard point has an alternate
// close interaction, so an empty gun cannot strand a player on either route.
function makeSignals(T,layer,nav){
 const root=new T.Group();root.name='路哨 · 幡索与信灯';layer.add(root);root.visible=false;
 const {PI,sin,cos,min,max,exp}=Math;
 const strut=new T.BoxGeometry(1,1,1),round=new T.CylinderGeometry(1,1,1,24),ball=new T.SphereGeometry(1,24,16);
 const group=(host,x=0,y=0,z=0)=>{const n=new T.Group();host.add(n);n.position.set(x,y,z);return n};
 function texture(cloth){
   const c=document.createElement('canvas');c.width=256;c.height=256;
   const p=c.getContext('2d');p.fillStyle=cloth?'#9c2419':'#824d30';p.fillRect(0,0,256,256);
   let seed=1703;const r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
   for(let i=0;i<1950;i++){
     const x=r()*256,y=r()*256; p.fillStyle=r()>.5?'#ffe0a924':'#21080638';
     p.fillRect(x,y,cloth?1:r()*2,cloth?2+r()*8:r()*59);
   }
   if(cloth){
     p.lineWidth=4;p.strokeStyle='#d8aa57';p.strokeRect(6,6,244,244);p.strokeRect(15,15,226,226);
     p.translate(125,128);p.rotate(.785);p.lineWidth=12;p.strokeRect(-59,-59,118,118);
     p.fillStyle='#f2cd77';p.fillRect(-22,-22,44,44)
   }
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
 }
 const mat=(color,metalness=.14,roughness=.65,more={})=>new T.MeshStandardMaterial({color,metalness,roughness,...more});
 const wood=mat(0xfacf9f,.05,.84,{map:texture(false)}),iron=mat(0x282826,.43,.38),gold=mat(0xd59a49,.51,.33),edge=mat(0x89572c,.46,.47),
   scarlet=mat(0x941909),knot=mat(0xceb387,.01,.9),dark=mat(0x362219),cloth=mat(0xffffff,.03,.87,{map:texture(true),side:T.DoubleSide});
 const make=(host,g,m,x,y,z,w,h,d)=>{
    const o=new T.Mesh(g,m);host.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;return o
 };
 const box=(host,m,x,y,z,w,h,d)=>make(host,strut,m,x,y,z,w,h,d);
 const rod=(host,m,x,y,z,w,h)=>make(host,round,m,x,y,z,w,h,w);
 const disc=(host,m,x,y,z,r,w)=>{const q=rod(host,m,x,y,z,r,w);q.rotation.x=PI/2;return q};
 const ring=(host,m,x,y,z,r,w)=>make(host,new T.TorusGeometry(r,w,8,40),m,x,y,z,1,1,1);
 const sphere=(host,m,x,y,z,w,h,d)=>make(host,ball,m,x,y,z,w,h,d);
 const units={};
 function post(parent,x,h){
   box(parent,wood,x,h*.5,0,.12,h,.133);
   for(const y of [.18,.35,h-.13])box(parent,iron,x,y,0,.139,.052,.15);
   box(parent,dark,x,.076,0,.31,.152,.77);
   rod(parent,gold,x,h+.01,0,.081,.042);
 }
 for(const type of ['lamp','gong','flag','lock']){
   const base=group(root),part=group(base);
   const u=units[type]={base,part};
   base.visible=false;
   if(type==='lamp'){
     post(base,-.52,2.67);
     box(base,wood,-.14,2.54,0,1.29,.099,.124);
     box(base,iron,-.34,2.32,0,.061,.55,.077).rotation.z=-.85;
     rod(base,knot,0,2.33,0,.016,.36);
     part.position.y=2.19;
     const globe=mat(0xfe652d,.02,.72,{emissive:0xff3508,emissiveIntensity:1.37});
     sphere(part,globe,0,-.403,0,.298,.385,.298);
     for(let j=0;j<8;j++){
       const r=group(part,0,-.403);r.rotation.y=PI*j/8;
       ring(r,scarlet,0,0,0,.30,.006).scale.y=1.28
     }
     for(const j of [-.066,-.74]){
       rod(part,edge,0,j,0,.176,.115);rod(part,gold,0,j+.044,0,.181,.017)
     }
     rod(part,scarlet,0,-.954,0,.04,.34);rod(part,gold,0,-.854,0,.059,.064);
     u.glow=new T.PointLight(0xff652a,0,4,1.65);u.glow.position.y=-.43;part.add(u.glow);
     u.y=1.79;u.w=.318;u.h=.417;
   }else if(type==='gong'){
     for(const x of [-.72,.72]){
        post(base,x,2.19);rod(part,knot,x*.39,-.175,0,.016,.36);
        for(const k of [-1,1])rod(base,wood,x,.307,.15*k,.036,.61).rotation.x=-k*.526;
     }
     box(base,wood,0,2.065,0,1.89,.11,.12);part.position.y=2.016;
     disc(part,edge,0,-.759,0,.530,.118);disc(part,gold,0,-.759,.057,.509,.055);
     for(const r of [.24,.31,.489])ring(part,edge,0,-.759,.083,r,.008);
     sphere(part,gold,0,-.759,.057,.231,.231,.117);
     for(let j=0;j<18;j++)disc(part,edge,.40*cos(j*PI/9),-.759+.40*sin(j*PI/9),.083,.014,.012);
     box(base,dark,.699,.711,.108,.042,.699,.047).rotation.z=-.15;
     sphere(base,scarlet,.744,1.041,.11,.088,.089,.088);
     u.y=1.257;u.w=.525;u.h=.525;
   }else if(type==='flag'){
     post(base,-.29,3.71);rod(base,edge,-.29,3.8,0,.106,.194);sphere(base,gold,-.29,3.97,0,.081,.14,.081);
     rod(base,knot,-.103,1.975,0,.014,3.19);box(base,gold,-.195,3.565,0,.33,.062,.125);
     const sheet=new T.PlaneGeometry(1.48,.857,24,10),banner=make(part,sheet,cloth,.665,2.906,0,1,1,1);
     u.nodes=sheet.attributes.position;u.nodes.setUsage(T.DynamicDrawUsage);
     banner.frustumCulled=false;
     for(const y of [2.48,3.33])box(part,gold,.024,y,0,.224,.051,.051);
     const eye=group(base,0,1.609,0);u.eye=eye;
     ring(eye,gold,0,0,0,.193,.043);disc(eye,scarlet,0,0,0,.168,.083);disc(eye,gold,0,0,.045,.078,.026);
     box(eye,scarlet,0,-.311,0,.1,.24,.067);u.y=1.609;u.w=.264;u.h=.28;
   }else{
     const body=group(base);
     for(const x of [-.53,.53])for(const z of [-.309,.309])box(body,dark,x,.176,z,.167,.352,.181);
     for(let j=0;j<4;j++)box(body,wood,0,.296+.14*j,0,1.39,.132,.761);
     part.position.set(0,.817,-.377);
     box(part,wood,0,.075,.379,1.45,.15,.81);
     for(const x of [-.584,-.364,.364,.584]){
       box(part,iron,x,.083,.379,.076,.17,.829);box(body,iron,x,.533,0,.074,.592,.798);
       for(let j=0;j<3;j++)disc(body,gold,x,.31+.211*j,.402,.017,.014)
     }
     for(let i=0;i<7;i++)box(body,knot,(i-3)*.152,.809,.042,.12,.051,.493);
     const eye=u.eye=group(base,0,.72,.438);
     ring(eye,iron,0,.116,0,.083,.025);box(eye,gold,0,0,0,.285,.191,.112);disc(eye,iron,0,0,.06,.029,.021);
     box(eye,iron,0,-.031,.06,.028,.052,.023);
     u.y=.72;u.z=.438;u.w=.239;u.h=.224;
   }
 }
 const marker=document.createElement('div');marker.id='signalMark';marker.hidden=true;
 marker.style.cssText='position:fixed;left:0;top:0;z-index:5;pointer-events:none;color:#ffe2a1;font:600 13px/1.4 STSong,serif;text-shadow:0 2px 4px black,0 0 3px #190f08;white-space:nowrap';
 document.body.append(marker);
 const labels={flag:'旗扣',lamp:'号灯',gong:'铜锣',lock:'铜锁'};
 let aim=null,unit=null,age=0;
 function set(task,path){
   marker.hidden=true;root.visible=false;if(unit)unit.base.visible=false;
   unit=units[task.device];aim=null;
   if(!unit)return;
   const [px,pz]=path[task.i-1],angle=Math.atan2(px-task.x,pz-task.z);
   root.position.set(task.x,nav.floor(task.x,task.z),task.z);root.rotation.y=angle;root.visible=unit.base.visible=true;
   unit.part.visible=true;if(unit.eye)unit.eye.visible=true;
   aim={object:true,device:task.device,x:task.x+sin(angle)*(unit.z||0),z:task.z+cos(angle)*(unit.z||0),y:root.position.y+unit.y,w:unit.w,h:unit.h,hp:1,dist:999,clear:false,strafe:0};
   age=0;tick(0,0)
 }
 function tick(dt,t){
   if(!unit)return;
   const open=!aim.hp,k=open?min(1,(age+=dt)*1.48):0,s=k*k*(3-2*k);
   if(aim.device==='lamp'){
     unit.glow.intensity=open?0:3.4+.19*sin(t*13.7);
     unit.part.rotation.z=.048*sin(t*2.38)+s*.72;unit.part.position.y=2.19-s*1.88;unit.part.visible=k<.64;
   }
   if(aim.device==='gong')unit.part.rotation.x=open?.39*sin(age*21.6)*exp(-age*2.34):.009*sin(t);
   if(aim.device==='lock'){unit.part.rotation.x=-1.71*s;unit.eye.visible=!open}
   if(aim.device==='flag'){
     unit.eye.visible=!open;unit.part.position.y=-2.42*s;
     const v=unit.nodes;
     for(let i=0;i<v.count;i++){
       const x=v.getX(i)+.74;v.setZ(i,(sin(x*5.-t*5.2)*.11+.052*sin(v.getY(i)*4+t*3.3))*x);
     }
     v.needsUpdate=true
   }
 }
 function tag(cam,visible){
   if(!aim?.hp||!visible||!aim.clear||aim.dist<3.75){marker.hidden=true;return}
   const v=new T.Vector3(aim.x,aim.y,aim.z).project(cam);
   if(v.z>=1||v.z< -1||Math.abs(v.x)>.95||Math.abs(v.y)>.86){marker.hidden=true;return}
   marker.hidden=false;
   marker.textContent='◇ '+labels[aim.device]+' · '+Math.ceil(aim.dist)+' 米';
   marker.style.transform='translate('+Math.round((1+v.x)*innerWidth/2)+'px,'+Math.round((1-v.y)*innerHeight/2-36)+'px) translate(-50%,-100%)'
 }
 return {set,tick,tag,get aim(){return aim},get label(){return labels[aim?.device]}}
}
