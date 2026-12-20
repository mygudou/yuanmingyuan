// 五次岔路上的发现。跟随脚本编号，既不占用主线的交互键，也不改存档。
// 路程只用于布景；判断玩家有没有看见、踩到、打到，均用实际世界坐标。
function makeWaterTrail({T,props,nav,streets,sound}){
 const {hypot,atan2,sin,cos,PI,min,max,abs}=Math;
 const root=new T.Group(),cache={};
 root.name='追马 · 从鱼池到长虹';root.visible=false;props.add(root);
 const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const wood=0x733b20,dark=0x311f18,red=0xb6240d,gold=0xe5ac52,iron=0x34302c,cream=0xfff1c5;
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.1});
 const lit=new T.MeshBasicMaterial({vertexColors:true}),dim=new T.MeshBasicMaterial({color:0x8a3f23});
 // Bake fittings, wear and fastenings into the same draw call, once per game.
 function model(base,paint,material=solid){
   const pos=[],col=[],norm=[];
   function add(g,c,x,y,z,rx=0,ry=0,rz=0){
     const C=new T.Color(c),a=g.attributes.position,b=g.attributes.normal;
     g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
     for(let i=0;i<(g.index?.count??a.count);i++){
       const j=g.index?g.index.getX(i):i;
       pos.push(a.getX(j),a.getY(j),a.getZ(j));col.push(C.r,C.g,C.b);
       norm.push(b.getX(j),b.getY(j),b.getZ(j))
     }
     g.dispose()
   }
   const box=(c,x,y,z,w,h,d,rz=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,0,0,rz);
   const post=(c,x,y,z,r,R,h,rx=0)=>add(new T.CylinderGeometry(r,R,h,16),c,x,y,z,rx);
   const orb=(c,x,y,z,a,b=a,d=a)=>add(new T.SphereGeometry(1,14,10).scale(a,b,d),c,x,y,z);
   paint({add,box,post,orb});
   const g=new T.BufferGeometry();
   for(const [name,array] of [['position',pos],['normal',norm],['color',col]])g.setAttribute(name,new T.Float32BufferAttribute(array,3));
   const m=new T.Mesh(g,material);m.receiveShadow=material===solid;base.add(m);return m
 }
 let active,route;
 function spot(at,side=0){
   let u=at;
   for(let i=1;i<route.length;i++){
     const a=route[i-1],b=route[i],l=hypot(b.x-a.x,b.z-a.z);
     if(l<.001)continue;
     if(u>l){u-=l;continue}
     const dx=(b.x-a.x)/l,dz=(b.z-a.z)/l,x=a.x+dx*u-dz*side,z=a.z+dz*u+dx*side;
     return {x,z,y:nav.floor(x,z),dx,dz,yaw:atan2(-dx,-dz)}
   }
 }
 function place(base,at,side,half){
   for(const step of [0,-1,1,2,-2,3,-3,4,-4,5,-5])for(const offset of [side,-side]){
     const a=spot(at+step,offset);
     if(!a||!Number.isFinite(a.y)||!nav.clear(a.x,a.z,a.y,.34)||!streets.free(a.x,a.z,.39))continue;
     if(![-half,half].every(n=>{
       const b=spot(at+step,offset+n);
       return b&&abs(b.y-a.y)<.14&&nav.clear(b.x,b.z,a.y,.23)&&streets.free(b.x,b.z,.23)
     }))continue;
     base.position.set(a.x,a.y,a.z);base.rotation.y=a.yaw;return a
   }
 }
 const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const visible=(from,to)=>{
   const d=from.distanceTo(to);
   return nav.cameraReach(from,to)>=d-.34&&streets.reach(from,to,d)>=d-.02
 };
 function aimed(s,target,r){
   return s.aim&&s.aim.distanceSqToPoint(target)<r*r&&visible(s.aim.origin,target)
 }
 const ab=vec(),ap=vec();
 function hit(s,target,r){
   if(!s.bullet)return false;
   const {from,to}=s.bullet;
   ab.subVectors(to,from);ap.subVectors(target,from);
   const k=max(0,min(1,ap.dot(ab)/(ab.lengthSq()||1)));
   return ap.addScaledVector(ab,-k).lengthSq()<r*r
 }
 function win(toast,line){
   return {toast,line,reward:true,cover:4}
 }

 function lanterns(base){
   model(base,({box,post})=>{
     for(const k of [-1,1]){
       const x=1.61*k;
       box(dark,x,.08,0,.27,.16,1);
       box(wood,x,2.51,0,.12,5.02,.13);
       for(const y of [.3,.53,4.58,4.87])box(gold,x,y,0,.136,.054,.15);
       box(wood,x-.21*k,4.50,0,.07,.61,.08,-k*.75);
       post(gold,x,5.02,0,.034,.13,.15)
     }
     box(wood,0,4.78,0,3.67,.175,.13);box(red,0,4.78,.071,3.38,.095,.012);
   });
   return [-1,0,1].map(i=>{
     const body=new T.Group();base.add(body);body.position.set(i*1.05,4.71,0);
     const light=model(body,({orb})=>orb(0xff9e37,0,-.71,0,.353,.426,.353),lit);
     model(body,({post,box,add})=>{
       post(gold,0,-.16,0,.018,.018,.32);
       for(const y of [-.3,-1.11]){
         post(red,0,y,0,.201,.201,.1);
         post(gold,0,y+.04,0,.211,.211,.022)
       }
       for(let n=0;n<7;n++)add(new T.TorusGeometry(.363,.009,5,24).scale(1,1.2,1),red,0,-.71,0,0,n*PI/7);
       post(gold,0,-1.22,0,.048,.048,.16);
       for(let j=-3;j<=3;j++)box(i===1?cream:red,j*.029,-1.53,.012,.025,.46+.054*cos(j),.065,j*.031);
       post(gold,0,-1.31,0,.081,.081,.077)
     });
     return {body,light,target:vec()}
   })
 }
 function lightTrial(base,set){
   const a=place(base,76,0,1.65);if(!a)return;
   let held=0,solved=false;
   for(const l of set)l.light.material=lit;
   return (dt,s)=>{
     const d=dist(s.p,a);
     if(d>35)return;
     let best=Infinity,choice=-1;
     for(let i=0;i<set.length;i++){
       const {body,light,target}=set[i];
       body.rotation.z=.054*sin(s.clock*2.4+i)+.04*sin(s.clock*1.23);
       light.scale.setScalar(.99+.014*sin(s.clock*11+i));
       if(solved||s.ads<.34)continue;
       body.localToWorld(target.set(0,-.71,0));
       const r=s.aim.distanceSqToPoint(target);
       if(r<best&&aimed(s,target,.49+min(d,18)*.007)){choice=i;best=r}
     }
     if(solved||d>26||(s.progress>81&&choice<0))return;
     held=choice===2?held+dt:0;
     if(held>=.38){
       solved=true;set[0].light.material=set[1].light.material=dim;sound.play('bell');
       return win('认出御前的提灯','顺子|白穗！是马尾拴的。往常都是我剪。')
     }
     return {slow:d>3&&s.progress<76,hint:choice===2?'白穗 · 稳住准星':choice>=0?'红穗是幌子 · 再瞧旁边':'三盏灯 · 瞄住白穗那一盏'}
   }
 }

 function tracks(base){
   return Array.from({length:3},(_,j)=>{
     const pair=[];
     for(const match of [false,true]){
       const color=match?0xc32e0b:0x473022;
       const m=model(base,({add,orb})=>{
         for(let k=-2;k<=2;k++){
           const x=(k%2?-.15:.15),z=k*.78;
           orb(0x654328,x,0,z,.142,.004,.16);
           add(new T.TorusGeometry(.151,.037,6,18,PI*1.42).scale(1,1.12,.4),color,x,.009,z,-PI/2,PI*.21);
           for(let n=0;n<6;n++){
             const t=n*.78-.39;
             if(match&&n===0)continue;
             orb(match?gold:0x968976,x+.151*cos(t),.025,z-.168*sin(t),.022,.007,.022)
           }
           for(let n=0;n<5;n++)orb(color,x+.23*cos(n*2),.007,z+.262*sin(n),.032,.005,.034)
         }
       });
       pair.push(m)
     }
     const dust=model(base,({orb})=>{
       for(let n=0;n<14;n++)orb(n%3?0xff7b27:cream,.23*cos(n*2),.05+.014*n,.3*sin(n*1.1),.021,.026,.021)
     },lit);
     return {pair,dust}
   })
 }
 function chase(base,set){
   const spots=[];
   for(let j=0;j<3;j++){
     const {pair,dust}=set[j],side=j===1?-1.82:1.82;
     dust.visible=false;
     for(let i=0;i<2;i++){
       const a=spot(21+12*j,i?side:-side),m=pair[i];
       if(!a||!Number.isFinite(a.y)||!nav.clear(a.x,a.z,a.y,.39)||!streets.free(a.x,a.z,.42))return;
       m.position.set(a.x,a.y+.01,a.z);m.rotation.y=a.yaw;
       if(i)spots.push({...a,dust,stamp:null})
     }
   }
   let n=0;
   return (dt,s)=>{
     let close=false;
     for(const a of spots){
       if(a.stamp!=null){
         const t=s.clock-a.stamp;
         a.dust.visible=t<.72;
         if(a.dust.visible){
           a.dust.position.set(a.x,a.y+1.1*t,a.z);
           a.dust.scale.set(1+t*3,1-t,1+t*3)
         }
         continue
       }
       const d=dist(s.p,a);
       if(d>19||n>=2)continue;
       close=true;
       if(d<1.14&&abs(s.p.y-a.y)<.45&&!s.air){
         a.stamp=s.clock;sound.play('step');n++;
         if(n===2)return win('认出白马的蹄印','顺子|一走快，左前掌就往外撇。是它！');
         return {toast:'左前掌少一钉 · 再认一处'}
       }
     }
     if(close&&s.progress<51&&n<2)return {slow:s.progress<18,hint:'踩中红色蹄印 · '+n+' / 2'}
   }
 }

 function mirror(base){
   model(base,({box,orb})=>{
     for(let k=-3;k<=3;k++)box(k%2?0x74321b:0x8f4626,k*.265,1.15,0,.261,2.2,.102);
     for(const k of [-1,1]){
       box(dark,.833*k,.092,0,.21,.184,.95);
       box(wood,.833*k,1.18,0,.124,2.34,.15);
       for(const y of [.38,1.94]){
         box(dark,0,y,k*.078,1.94,.099,.068);
         for(let j=-3;j<=3;j++)orb(gold,j*.264,y,k*.126,.026)
       }
       box(k===1?0xe4bc70:0xeed695,0,1.19,k*.061,1.45,.9,.015);
       box(red,0,1.19,k*.084,1.12,.11,.025);
       for(const j of [-1,1])box(red,-.392,1.19+j*.14,k*.086,.427,.108,.027,.78*j);
       for(let i=0;i<4;i++)box(red,.34-i*.205,1.09,k*.085,.021,.16+.079*cos(i*2),.018)
     }
   });
   return model(base,({box})=>{
     for(const j of [-1,1])box(gold,-.385,1.19+j*.14,-.105,.452,.1,.021,.78*j);
     box(gold,0,1.19,-.105,1.06,.09,.021)
   },lit)
 }
 function reflection(base,seal){
   const a=place(base,68,-2.24,.97);if(!a)return;
   seal.visible=false;
   const target=base.localToWorld(vec(0,1.19,-.124));
   let t=0;
   return (dt,s)=>{
     const d=dist(s.p,a);if(seal.visible||d>18)return;
     const back=(s.p.x-a.x)*a.dx+(s.p.z-a.z)*a.dz;
     if(back<.76)return {slow:d<12,hint:'湿漆印反了 · 绕过门板回头看'};
     const face=d<11&&(s.aim.origin.x-target.x)*a.dx+(s.aim.origin.z-target.z)*a.dz>0&&aimed(s,target,.94+.09*d);
     t=face?t+dt:0;
     if(t>=.26){
       seal.visible=true;
       return win('看清门背的正印','顺子|那队人追反了。趁这当口，从背后过去！')
     }
     if(d<13)return {slow:d<8,hint:'回头看门背的红箭头'}
   }
 }

 function slit(base){
   model(base,({box,orb})=>{
     for(const k of [-1,1]){
       box(dark,k*.89,.87,0,.12,1.74,.19);
       box(iron,k*.89,1.43,0,.15,.24,.225);
       box(wood,k*.57,.47,-.36,.09,1.20,.12,k*.51);
       box(dark,k*.89,.056,-.36,.156,.112,1.26);
       for(let j=0;j<3;j++)orb(j%2?0x887252:0xa48559,k*(.914+.126*j),.118+j*.16,.214,.388,.142,.314)
     }
     for(let j=0;j<7;j++){
       const y=.125+j*.224;
       if(j===5){
         for(const k of [-1,1])box(wood,k*.654,y,0,.681,.211,.14);
       }else box(j%2?0x814820:0x623219,0,y,0,1.98,.213,.14);
       for(const k of [-1,1])orb(iron,k*.884,y,.08,.032)
     }
     box(iron,0,1.24,-.112,.81,.342,.062);
     for(const k of [-1,1]){
       box(red,k*.67,.87,.094,.136,1.23,.023);
       for(const y of [.46,.57,.68])box(cream,k*.67,y,.113,.136,.039,.02)
     }
   });
   const barrel=model(base,({post})=>{
     post(iron,0,1.24,.35,.054,.085,.809,PI/2);
     post(gold,0,1.24,.705,.061,.061,.057,PI/2);
     post(dark,0,1.24,.758,.038,.038,.01,PI/2)
   });
   const flash=model(base,({orb,box})=>{
     orb(cream,0,0,0,.075);box(0xffbf59,0,0,0,.61,.019,.02);box(0xffd170,0,0,0,.029,.384,.02,.41)
   },lit);
   flash.position.set(0,1.24,.785);
   const tracer=model(base,({box})=>box(0xffda8b,0,0,0,.021,.021,1),lit);
   const shutter=model(base,({box})=>{
     box(dark,0,1.24,.139,.698,.237,.027);
     box(iron,0,1.24,.164,.58,.124,.031)
   });
   return {flash,tracer,shutter,barrel}
 }
 function twelve(base,{flash,tracer,shutter,barrel}){
   const a=place(base,26,3.81,1.07);if(!a)return;
   base.rotation.y+=.315;
   const muzzle=base.localToWorld(flash.position.clone());
   const origin=spot(4);
   barrel.visible=true;flash.visible=tracer.visible=shutter.visible=false;
   let time=0,beat=0,done=false,trail=0,smoke=0;
   const numbers='一二三四五六七八九';
   return (dt,s)=>{
     if(done){
       trail-=dt;tracer.visible=trail>.055;flash.visible=trail>0;
       return
     }
     const d=dist(s.p,a);
     if(hit(s,muzzle,.31)){
       done=true;barrel.visible=flash.visible=false;shutter.visible=true;sound.play('stone');
       return win('枪口偏了 · 趁机过堤','顺子|这一枪，你就甭想打出来了。')
     }
     if(s.smoke)smoke=4;else smoke-=dt;
     if(!time){
       if(s.progress<2&&dist(s.p,origin)>1.85)return {hint:'堤上长枪 · 数到九就伏低'};
       if(d>28)return
     }
     time+=dt;
     const count=min(9,1+Math.floor(time/.39));
     if(count!==beat){beat=count;if(beat<9)sound.play('step',.21)}
     flash.visible=true;flash.scale.setScalar(.51+.076*beat+.118*cos(time*16));
     if(beat<9)return {slow:true,hint:'数到'+numbers[beat-1]+' · '+(s.ride?'第九下伏低':'第九下蹲伏或闪避')};
     done=true;
     const chest=vec(s.p.x,s.p.y+(s.ride?2.14:1.36),s.p.z);
     const hidden=smoke>0||!visible(muzzle,chest),evaded=hidden||s.crouch||s.duck||s.dodge;
     sound.play('enemy',.59);
     if(!hidden){
       chest.y+=evaded?.28:.086;
       const end=base.worldToLocal(chest);
       tracer.position.lerpVectors(flash.position,end,.5);
       tracer.scale.z=end.distanceTo(flash.position);
       tracer.lookAt(base.localToWorld(end));tracer.visible=true;
       trail=.147;flash.scale.setScalar(2.27);sound.play('pass',-.46)
     }
     if(evaded)return win(hidden?'长枪丢了准头':'第九声 · 躲过冷枪','顺子|十，十一，十二。快走！');
     return {toast:'子弹擦肩 · 当心堤上长枪'}
   }
 }

 function cistern(base){
   model(base,({post,box})=>{
     // The fuse runs from the sentry to a powder keg underneath the trestle.
     for(const k of [-1,1])for(const j of [-1,1])box(wood,.321*k,.51,j*.304,.087,1.02,.087);
     box(dark,0,.984,0,.878,.095,.879);
     post(wood,0,.341,0,.343,.351,.682);
     for(const y of [.08,.52,.635])post(iron,0,y,0,.358,.364,.055);
     box(red,0,.309,.354,.296,.296,.011,PI/4);
     box(gold,0,.309,.366,.182,.18,.013,PI/4);
     box(cream,0,.098,2.834,.035,.033,4.996);
     for(let j=0;j<5;j++)box(wood,0,.047,.612+j*1.15,.13,.094,.125)
   });
   const jar=model(base,({post,orb,box})=>{
     post(0x205368,0,1.226,0,.437,.269,.384);
     post(0x266078,0,1.512,0,.453,.437,.188);
     post(0x224c5c,0,1.638,0,.392,.454,.096);
     for(const y of [1.432,1.562])post(cream,0,y,0,.46,.456,.024);
     for(let j=0;j<20;j++){
       const t=j*PI/10;
       orb(cream,.453*cos(t),1.499,.453*sin(t),.03)
     }
     post(cream,0,1.691,0,.426,.42,.038);
     post(0x479cbd,0,1.714,0,.39,.39,.022);
     for(const k of [-1,1])box(red,k*.456,1.197,0,.073,.62,.082,k*.09);
     box(red,0,1.73,0,.936,.028,.073)
   });
   const spark=model(base,({orb})=>{
     orb(cream,0,0,0,.093);
     for(let i=0;i<17;i++)orb(i%2?0xff8918:0xffd94f,.144*cos(i*2.43),.041+i*.017,.11*sin(i*2.43),.023,.056,.024)
   },lit);
   const spray=model(base,({orb})=>{
     for(let i=0;i<35;i++)orb(i%2?0x9ce1ed:0x70a9c5,(.2+i*.018)*cos(i*2.43),sin(i*2.1)*.46,(.2+i*.018)*sin(i*2.43),.064,.11,.058)
   },lit);
   return {jar,spark,spray}
 }
 function snuff(base,{jar,spark,spray}){
   const a=place(base,122,-1.84,.52);if(!a)return;
   const target=base.localToWorld(vec(0,1.414,0));
   jar.visible=true;spark.visible=spray.visible=false;
   let left=9,running=false,done=false,splash=0;
   return (dt,s)=>{
     if(done){
       if(splash>0){
         splash-=dt;const t=1-splash/.73;
         spray.visible=splash>0;spray.scale.set(1+t*2.7,1.6-t,1+t*2.7);
         spray.position.y=1.43+.71*t-2.23*t*t
       }
       return
     }
     const d=dist(s.p,a);
     const struck=hit(s,target,.525)||s.bash&&d<2.91&&aimed(s,target,1.32);
     if(struck){
       jar.visible=spark.visible=false;done=true;splash=.73;spray.visible=true;
       spray.position.y=1.38;spray.scale.setScalar(1);
       sound.play('stone');sound.play('oar');
       return win('水缸砸开 · 副捻已灭','顺子|还剩桥脚下那一道。枣红，跑！')
     }
     if(!running){
       if(d>23||!visible(s.aim.origin,target))return;
       running=true;sound.play('flame')
     }
     left-=dt;spark.visible=true;
     spark.position.set(0,.124,.35+4.98*left/9);spark.rotation.y=s.clock*12;
     spark.scale.setScalar(.93+.23*sin(32*s.clock));
     if(left<=0){
       done=true;spark.visible=false;sound.play('enemy',-.6);
       if(d<26)return {toast:'副捻烧尽 · 快去截主捻'}
     }else if(d<28&&(s.progress<131||aimed(s,target,1.1))){
       return {slow:d>3&&s.progress<122,hint:(d<2.91?'用枪托砸碎蓝缸':'击碎蓝缸浇灭火捻')+' · '+Math.ceil(left)+' 秒'}
     }
   }
 }

 const scenes={43:[lanterns,lightTrial],57:[tracks,chase],69:[mirror,reflection],80:[slit,twelve],92:[cistern,snuff]};
 function reset(task,points){
   root.visible=false;active=null;route=null;
   const id=task?.id,entry=scenes[id];
   if(!entry||!points?.length)return;
   route=points;
   if(!cache[id]){
     const base=new T.Group();root.add(base);
     cache[id]={base,set:entry[0](base)}
   }
   const {base,set}=cache[id];
   for(const child of root.children)child.visible=child===base;
   active=entry[1](base,set);
   root.visible=!!active
 }
 return {reset,tick(dt,s){return active?.(dt,s)}}
}
