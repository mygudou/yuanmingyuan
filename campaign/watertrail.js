function makeGardenModeler(T,solid){
 // Bake fittings, wear and fastenings into the same draw call, once per game.
 return function model(base,paint,material=solid){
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
}

// A single dynamic buffer for the stream, spindrift and broken
// reflections. Local +Z is the outlet. The leading edge takes half a
// second to hit the floor, the tail dies away after the gate shuts.
function gardenRill(T,parent,x,y,z,drop,throwZ,radius){
  const {cos,sin,max,min,PI}=Math;
  const water=new T.BufferGeometry(),a=new Float32Array(3*3*1230),hue=new Float32Array(a.length);
  const points=new T.BufferAttribute(a,3),colours=new T.BufferAttribute(hue,3);
  water.setAttribute('position',points);water.setAttribute('color',colours);
  const jet=new T.Mesh(water,new T.MeshBasicMaterial({vertexColors:true,transparent:true,
    opacity:.441,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
  jet.material.forceSinglePass=true;
  jet.position.set(x,y,z);jet.frustumCulled=false;jet.visible=false;parent.add(jet);
  let n;
  function vertex(x,y,z,k){
    a[n]=x;hue[n++]=k*k*.887;
    a[n]=y;hue[n++]=k*.973;
    a[n]=z;hue[n++]=.158+.827*k
  }
  const count=29,bands=13,rim=Array.from({length:bands+1},()=>[]);
  const clamp=k=>max(0,min(1,k));
  return (age,pressure=1)=>{
    jet.visible=age>0&&pressure>0;
    if(!jet.visible)return;
    n=0;
    const head=clamp(age/.481),fall=head*head,scale=.57+.43*pressure;
    let X=0,Y=0,Z=0;
    for(let i=0;i<=count;i++){
      const u=head*i/count,r=radius*(1-.38*u+.165*sin(u*13-age*11)*u)*pressure;
      X=.093*sin(age*12-u*5)*u*u;Y=-drop*u*u;Z=u*throwZ*scale;
      const turn=u*26-18*age;
      let ax,ay,az,ak,px,py,pz,pk;
      for(let j=0;j<=bands;j++){
        const angle=PI*2*j/bands,v=angle*3+turn;
        const width=r*(1+.153*u*cos(v)+.054*sin(angle*5-turn*.63)),dx=width*cos(angle),dy=width*sin(angle);
        const x=X+dx,y=Y+dy*(1-u),z=Z+dy*u;
        const old=rim[j],k=.322+.127*sin(angle)+.086*cos(v)+.62*max(0,sin(3*angle+7*u+.91*sin(turn+angle)))**6;
        if(i&&j){
          vertex(ax,ay,az,ak);vertex(px,py,pz,pk);vertex(x,y,z,k);
          vertex(ax,ay,az,ak);vertex(x,y,z,k);vertex(old[0],old[1],old[2],old[3])
        }
        [ax,ay,az,ak]=old;px=x;py=y;pz=z;pk=k;old[0]=x;old[1]=y;old[2]=z;old[3]=k
      }
    }
    for(let i=0;i<188;i++){
      const u=(age*(2.05+.49*sin(i*1.74))+i*.2357)%1,f=2.39996*i,v=sin(i*17.94);
      const splash=i>=72;
      if(splash&&fall<1||!splash&&u>head)continue;
      const skid=i>164,w=radius*(.032+.046*(v+1))*(1-.83*u)*scale;
      const r=radius*(splash?(.7+u*(3.1+v)):1+u*(1.41+v));
      const x=cos(f)*r+(splash?X:0),z=(splash?Z:throwZ*scale*u)+r*sin(f);
      const y=splash?-drop+.012+(skid?0:u*(1-u)*drop*(.78+.65*v)):-u*u*drop;
      const k=.83+.17*v;
      vertex(x-w,y,z,k);vertex(x,y+w,z+w,k);
      if(skid)vertex(x-.234*r*sin(f),y+.002,z+.274*r*cos(f),k);
      else if(splash)vertex(x+w+.05*u*cos(f),y+(.12-u*.24)*scale,z+.028*sin(f),k);
      else vertex(x+w,y+.176*u*drop,z-.076*throwZ,k)
    }
    water.setDrawRange(0,n/3);points.needsUpdate=colours.needsUpdate=true
  }
}

// 六次岔路上的发现。跟随脚本编号，既不占用主线的交互键，也不改存档。
// 路程只用于布景；判断玩家有没有看见、踩到、打到，均用实际世界坐标。
function makeWaterTrail({T,props,nav,streets,sound,cam,personFactory,options={}}){
 const {hypot,atan2,sin,cos,PI,min,max,abs}=Math;
 const root=new T.Group(),cache={};
 root.name='追马 · 从鱼池到长虹';root.visible=false;props.add(root);
 const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const wood=0x733b20,dark=0x311f18,red=0xb6240d,gold=0xe5ac52,iron=0x34302c,cream=0xfff1c5;
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.1});
 const lit=new T.MeshBasicMaterial({vertexColors:true}),dim=new T.MeshBasicMaterial({color:0x8a3f23});
 const model=makeGardenModeler(T,solid);
 let mark=null,active,route,visit=null,barrier=null,haul=null,slide=null;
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
     base.position.set(a.x,a.y,a.z);base.rotation.y=a.yaw;return {...a,m:at+step,side:offset}
   }
 }
 // Measure on the current road. The old fixed distances could leave a
 // cistern beyond the bridge or the lanterns buried at an inside corner.
 function along(base,ratio,side,half){
   for(const drift of [0,-.09,.09,-.17,.17,-.24,.24]){
     const a=place(base,route.at(-1).m*(ratio+drift),side,half);
     if(a)return a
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
   const a=place(base,route.at(-1).m-72,0,1.68)||along(base,.42,0,1.68);if(!a)return;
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
     if(solved||d>26||(s.progress>a.m+5&&choice<0))return;
     held=choice===2?held+dt:0;
     if(held>=.38){
       solved=true;set[0].light.material=set[1].light.material=dim;sound.play('bell');
       return win('认出御前的提灯','顺子|白穗！是马尾拴的。往常都是我剪。')
     }
     return {slow:d>3&&s.progress<a.m,hint:choice===2?'白穗 · 稳住准星':choice>=0?'红穗是幌子 · 再瞧旁边':'三盏灯 · 瞄住白穗那一盏'}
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
   // The old mark fell on the rails. Seek the dry shoulder beyond
   // the bridge first, then look farther along the same walk.
   const a=place(base,route.at(-1).m-41.5,-2.24,.97)||along(base,.63,2.1,.97)||along(base,.32,1.68,.97);
   if(!a)return;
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
   // The board still has a firing port after the first shot. Only a
   // strike against it closes the shutter for the rest of this scene.
   const gun=mark={x:muzzle.x,z:muzzle.z,y:muzzle.y,hp:1,object:true,device:'slit',w:.255,h:.187};
   barrel.visible=true;flash.visible=tracer.visible=shutter.visible=false;
   let time=0,beat=0,done=false,trail=0;
   const numbers='一二三四五六七八九';
   return (dt,s)=>{
     if(gun.hp&&s.bullet?.mark===gun){
       done=true;gun.hp=0;trail=0;
       tracer.visible=barrel.visible=flash.visible=false;shutter.visible=true;sound.play('stone');
       return win('枪口缩回去了 · 趁机过堤','顺子|木板合上了。传事的，留神看我。')
     }
     if(done){
       trail-=dt;tracer.visible=options.flash!==0&&trail>.055;flash.visible=options.flash!==0&&trail>0;
       return
     }
     const d=dist(s.p,a);
     if(!time){
       if(s.progress<2&&dist(s.p,origin)>1.85)return {hint:'堤上长枪 · 数到九就伏低'};
       if(d>28)return
     }
     time+=dt;
     const count=min(9,1+Math.floor(time/.39));
     if(count!==beat){beat=count;if(beat<9)sound.play('step',.21)}
     flash.visible=true;flash.scale.setScalar(options.flash===0?.51:.51+.076*beat+.118*cos(time*16));
     if(beat<9)return {slow:true,hint:'数到'+numbers[beat-1]+' · '+(s.ride?'第九下伏低':'第九下蹲伏或闪避')};
     done=true;
     const chest=vec(s.p.x,s.p.y+(s.ride?2.14:1.36),s.p.z);
     const hidden=s.obscured(muzzle,chest)||!visible(muzzle,chest),evaded=hidden||s.crouch||s.duck||s.dodge;
     sound.play('enemy',.59);
     if(!hidden){
       chest.y+=evaded?.28:.086;
       const end=base.worldToLocal(chest);
       tracer.position.lerpVectors(flash.position,end,.5);
       tracer.scale.z=end.distanceTo(flash.position);
       tracer.lookAt(base.localToWorld(end));tracer.visible=options.flash!==0;
       trail=.147;flash.visible=options.flash!==0;flash.scale.setScalar(2.27);sound.play('pass',-.46)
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
   // The flow breaks over the edge of the stand and fans out along
   // the live fuse. Keep the rim and the broken pieces after the splash.
   const crack=model(base,({post,box})=>{
     post(0x204559,0,1.07,0,.333,.275,.101);
     for(let i=0;i<13;i++){
       const t=2.39996*i;
       box(i%4?0x34718a:cream,.295*cos(t),1.117+.039*sin(5*t),.295*sin(t),.133,.071+.118*(.5+.5*cos(5*t)),.087,.82*sin(t))
     }
   });
   const cascade=gardenRill(T,base,0,1.307,.38,1.208,1.21,.283);
   const water=new T.MeshStandardMaterial({color:0x37535c,transparent:true,opacity:.64,
      roughness:.19,depthWrite:false,metalness:.32});
   const pools=model(base,({orb})=>{
     for(let i=0;i<11;i++){
       const z=i*.417;
       orb(0xffffff,.223*sin(i*5.37),.018+.004*sin(i*3),z,
           .55+.144*cos(i*7.38),.017,.71+.41*cos(i*6.96))
     }
   },water);
   pools.position.z=.688;
   const chipGeo=new T.BoxGeometry(.17,.031,.18);
   const chipMat=new T.MeshStandardMaterial({color:0x477e93,roughness:.44});
   const chips=new T.InstancedMesh(chipGeo,chipMat,14);
   chips.frustumCulled=false;base.add(chips);
   const chunk=new T.Object3D();
   function spill(t){
      crack.visible=pools.visible=chips.visible=t>0;
      cascade(t,min(1,max(0,(1.32-t)/.83)));
      if(!t)return;
      const wet=min(1,max(0,(t-.391)/.91));
      pools.visible=wet>0;pools.scale.set(min(1,wet*3.25),1,wet);
      for(let i=0;i<14;i++){
        const angle=i*2.39996,vy=1.47*sin(i*4.18),speed=1.286+.718*cos(i*4.46);
        const height=1.33+.236*cos(angle*.7),land=(vy+Math.sqrt(vy*vy+19.62*height))/9.81;
        const s=min(t,land),r=.426+speed*s;
        const bounce=max(0,min(1,(t-land)/.171));
        chunk.position.set(r*cos(angle),.084+height+vy*s-4.905*s*s+.224*bounce*(1-bounce),r*sin(angle));
        const lift=sin(PI*s/land);
        chunk.rotation.set(lift*(4+i*.21),angle+.86*s,lift*(-1+i*.26));
        chunk.scale.set(.83+.348*sin(angle*3),1,.82+.296*cos(angle));
        chunk.updateMatrix();chips.setMatrixAt(i,chunk.matrix)
      }
      chips.instanceMatrix.needsUpdate=true
   }
   const pole=new T.Group();base.add(pole);
   model(pole,({box,post})=>{
      box(dark,0,.126,0,.293,.25,.286);
      post(wood,0,1.186,0,.041,.061,2.38);
      box(wood,-.16,2.285,0,.643,.071,.082);
      post(iron,-.339,2.113,0,.017,.017,.294);
      for(const y of [1.579,1.986]){
        post(red,-.339,y,0,.118,.118,.072);
        post(gold,-.339,y+.028,0,.121,.121,.012)
      }
      post(red,-.339,1.415,0,.018,.05,.266);
      for(const y of [.16,.376,1.47,2.24])post(iron,0,y,0,.065,.065,.049)
   });
   model(pole,({orb})=>orb(0xffc369,-.339,1.775,0,.193,.222,.193),lit);
   const lamp=new T.PointLight(0xffc989,8.5,7.31,1.69);
   lamp.position.set(-.339,1.77,.292);pole.add(lamp);
   return {jar,spark,spill,pole,friend:null}
 }
 // Only the traveller from the dyke will recognise the same signal here.
 // Work in the space beside the stand. Leave the road and the line from
 // the player's muzzle to the centre of the blue pot open.
 function join(base,gear,a){
   const side=Math.sign(a.side),b=vec(),world=vec();
   function floor(x,z){
     b.set(x,0,z).applyMatrix4(base.matrixWorld);
     const y=nav.floor(b.x,b.z,a.y);
     return Number.isFinite(y)&&abs(y-a.y)<.46&&nav.clear(b.x,b.z,y,.29)&&streets.free(b.x,b.z,.28)?y-a.y:null
   }
   let lane,run;
   for(const length of [3.9,3,2.1,1.3])for(const x of [side*.91,side*1.15,side*.76]){
      if(lane)continue;
      const line=[];
      for(let i=0;i<=16;i++){
        const z=.42+length*i/16,y=floor(x,z);
        if(y===null||i&&abs(y-line[i-1])>.137)break;
        line.push(y)
      }
      if(line.length===17){lane={x,line};run=length}
   }
   if(!lane)return;
   if(!gear.friend){
      const man=personFactory(7,{role:'attendant',job:'empty'});
      base.add(man.g);man.g.name='传事人 · 过堤的旧相识';
      const mallet=model(man.g,({post,box})=>{
         post(0x7d4729,0,.129,0,.025,.021,.68);
         box(0xa57544,0,.442,0,.128,.123,.235);
         for(const k of [-1,1])box(0x402d26,0,.442,.072*k,.133,.128,.029)
      });
      gear.friend={man,mallet};
   }
   const {man,mallet}=gear.friend,g=man.g;
   g.visible=true;
   const state=visit={helper:true,x:a.x,z:a.z,at:a.m,available:false,invited:false,done:false,draw:0,left:9};
   const wrist=vec(),hand=-side;
   g.userData.storyHold=(sign,limb)=>{
     if(sign===hand)limb.wrist.copy(wrist)
   };
   const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
   let walked=0,face=0,swing=0,returning=0;
   function act(dt,s){
      if(state.done)returning+=dt;
      const back=smooth((returning-.14)/.65);
      if(state.called&&!state.done){
        face=min(1,face+dt/.43);
        walked=min(run,walked+dt*3.31*smooth(face));
        if(walked>=run)swing=min(1,swing+dt/.511)
      }else if(returning>.72)walked=max(0,walked-dt*2.2);
      state.draw=walked/run;
      const step=16*(1-state.draw),i=min(15,Math.floor(step)),height=lane.line;
      const wave=state.invited&&!state.called&&!state.done;
      const lift=smooth(swing/.42),strike=smooth((swing-.46)/.54);
      const blow=lift*(1-back),reach=strike*(1-back);
      const x=lane.x,z=.42+run-walked;
      g.position.set(x,height[i]+(height[i+1]-height[i])*(step-i),z);
      const stride=walked>0&&walked<run;
      const front=atan2(-x,-.42)+side*.26;
      const dir=-side*.34,round=dir+(-side*PI-dir)*smooth(face);
      const turn=round+(front-round)*smooth(state.draw);
      g.rotation.y=turn+(dir-turn)*back;
      wrist.set(hand*(.275-.077*blow),1.093+.469*blow-.234*reach,.271+.256*reach);
      mallet.position.copy(wrist);
      mallet.rotation.x=.48-.89*blow+1.78*reach;
      man.pose({time:s.clock,dt,phase:(walked*.66)%1,speed:stride?1:0,
        look:wave?.15*sin(s.clock*2.2):0,duck:.31*reach,
        greet:wave?.63+.17*sin(s.clock*4):state.done?.49*back:0});
      world.copy(g.position).applyMatrix4(base.matrixWorld);
      state.mx=world.x;state.mz=world.z;state.swing=swing;
      return swing>=1
   }
   return {act,state}
 }
 function snuff(base,gear,task){
   const a=along(base,.469,-2.25,.54)||along(base,.56,-1.84,.52)||along(base,.59,1.2,.49);if(!a)return;
   gear.pole.position.set(-Math.sign(a.side)*.983,0,1.045);
   gear.pole.rotation.y=a.side<0?0:PI;
   const target=base.localToWorld(vec(0,1.391,0));
   const pot=mark={x:a.x,z:a.z,y:target.y,hp:1,object:true,device:'jar',w:.443,h:.36};
   const {jar,spark,spill}=gear;
   jar.visible=true;spark.visible=false;spill(0);
   if(gear.friend)gear.friend.man.g.visible=false;
   const agent=task.courier&&join(base,gear,a),helper=agent?.state;
   let left=9,running=false,done=false,splash=0;
   function finish(){
      done=true;pot.hp=0;spark.visible=false;
      if(helper){helper.done=true;helper.available=false}
   }
   return (dt,s)=>{
     if(done){
       if(splash>0&&splash<1.38){
         splash+=dt;
         spill(splash);
         spark.visible=running&&splash<.482;
         spark.scale.setScalar(max(.025,1-splash/.482));
         if(spark.visible)spark.position.z=max(.42,spark.position.z-.65*dt);
         if(splash>=.482&&splash-dt<.482)sound.play('oar')
       }
       if(helper)agent.act(dt,s);
       return
     }
     const d=dist(s.p,a);
     const struck=s.bullet?.mark===pot||s.bash&&d<2.91&&aimed(s,target,1.32);
     if(!running&&d<=23&&visible(s.aim.origin,target)){
       running=true;sound.play('flame')
     }
     let greet=false,call=false,cracked=false;
     if(helper){
        const near=running&&d<25&&s.progress<a.m+5&&!s.combat&&!s.busy&&!struck;
        if(near&&!helper.invited)greet=helper.invited=true;
        if(near&&!helper.called&&helper.available&&helper.requested){
           call=helper.called=true;
           // A signal just as the spark arrives still buys time to reach the stand.
           left=max(left,2.54)
        }
        helper.requested=false;helper.available=near&&!helper.called;
        helper.left=left;
        cracked=agent.act(dt,s)&&!struck
     }
     if(struck||cracked){
       finish();jar.visible=false;splash=.001;spill(splash);
       if(!running)spark.position.set(0,.124,1.53);
       spark.visible=running;sound.play('stone');
       if(cracked)return {...win('传事人砸了蓝缸 · 副捻已灭','传事人|八、九……十！接着跑，水口那根归你。'),helper:true};
       return win('水缸砸开 · 副捻已灭',helper?'传事人|好快的手！我去找另一根。':'顺子|还剩桥脚下那一道。枣红，跑！')
     }
     if(!running)return;
     left-=dt;spark.visible=true;
     spark.position.set(0,.124,.35+4.98*left/9);spark.rotation.y=s.clock*12;
     spark.scale.setScalar(.93+.23*sin(32*s.clock));
     if(left<=0){
       finish();sound.play('enemy',-.6);
       if(d<26)return {toast:'副捻烧尽 · 快去截主捻'}
     }else if(d<28&&(s.progress<a.m+9||aimed(s,target,1.1))){
       const action=helper?.called?'传事人奔向蓝缸':d<2.91?'用枪托砸碎蓝缸':'击碎蓝缸浇灭火捻';
       const help=helper?.available?(s.mobile?'　·　点「招手」':'　·　U 招手'):'';
       return {slow:!helper?.called&&d>3&&s.progress<a.m,
         hint:action+help+' · '+Math.ceil(left)+' 秒',
         line:call?'传事人|我来！你去桥下。':greet?'传事人|认得我吗？要我砸缸，再招一下手！':''}
     }
   }
 }

 // The tackle returns the free end to the path BEFORE the wheel. Carry
 // the marked part forward to lower the gate. A pawl holds each notch.
 function sluice(base){
   const brass=0xdca156,oak=0x97542b,twine=0xf6c67b;
   const man=personFactory(512,{role:'duty',job:'empty',age:53,level:1});
   const wheel=new T.Group(),gate=new T.Group(),peg=new T.Group();
   wheel.position.set(0,1.006,.305);base.add(wheel,gate,peg,man.g);
   model(base,({box,post,add})=>{
     for(const i of [-1,1]){
       box(dark,i*.51,.06,.13,.23,.16,1.29);
       box(oak,i*.51,.73,.14,.131,1.42,.14);
       post(brass,i*.51,1.193,.249,.035,.035,.143,PI/2);
       for(const y of [.21,.75,1.31])box(brass,i*.51,y,.14,.15,.058,.184);
       for(const y of [.21,1.31])post(iron,.51*i,y,.238,.017,.017,.038,PI/2);
       box(wood,i*.366,.074,.95,.06,.13,1.56);
       box(oak,i*.349,.094,1.17,.036,.083,1.12);
       for(let j=0;j<3;j++)box(brass,.371*i,.083,.488+.486*j,.063,.139,.048)
     }
     box(dark,0,.04,.89,.68,.069,1.74);
     box(oak,0,1.43,.14,1.28,.121,.16);
     post(iron,0,1.006,.131,.069,.069,.578,PI/2);
     // The last of the water in the brass housing still has pressure.
     post(0x382720,0,.41,-.196,.262,.262,.222,PI/2);
     add(new T.TorusGeometry(.258,.045,8,25),brass,0,.41,-.076);
     box(oak,0,.714,.141,1.018,.08,.138)
   });
   model(wheel,({box,add,post})=>{
     add(new T.TorusGeometry(.309,.041,6,28),brass,0,0,0);
     for(let j=0;j<4;j++)box(oak,0,0,0,.042,.62,.056,j*PI/4);
     for(let j=0;j<13;j++){
       const a=j*2*PI/13;
       post(iron,.305*cos(a),.305*sin(a),.039,.016,.018,.025,PI/2)
     }
     post(oak,0,0,.011,.127,.127,.11,PI/2);
     post(brass,0,0,.085,.095,.095,.041,PI/2);
     post(red,0,.305,.112,.045,.051,.233,PI/2)
   });
   model(gate,({box,post})=>{
     for(let j=-3;j<=3;j++)box(j%2?wood:oak,j*.113,.376,.064,.109,.61,.073);
     for(const y of [.601,.194]){
       box(brass,0,y,.094,.82,.056,.042);
       for(const i of [-1,1])post(iron,.32*i,y,.123,.017,.017,.023,PI/2)
     }
   });
   model(peg,({box,add,post})=>{
     post(oak,0,.343,0,.061,.104,.842);
     for(const y of [.107,.501,.743])post(brass,0,y,0,.087,.092,.047);
     post(dark,0,.601,0,.125,.125,.12);
     add(new T.TorusGeometry(.12,.023,5,18),twine,0,.604,0,PI/2);
     for(const d of [-1,1])box(wood,.103*d,.038,0,.148,.158,.221)
   });
   const cord=()=>model(base,({post})=>post(twine,0,0,0,.014,.014,1));
   const line=cord(),tail=cord(),sleeve=new T.Group(),toggle=new T.Group();
   base.add(sleeve,toggle);
   model(toggle,({post})=>{
     post(red,0,0,0,.025,.024,.252);
     for(const d of [-1,1]){
       post(brass,0,d*.119,0,.03,.03,.021);
       for(let i=0;i<2;i++)post(twine,0,d*(.073+i*.012),0,.026,.026,.01)
     }
   });
   const hand=new T.Mesh(BDA(0),new T.MeshStandardMaterial({vertexColors:true,color:0xebaf8a,
     roughness:.78,emissive:0x391c11}));
   sleeve.add(hand);
   model(sleeve,({post})=>{
     post(0x1d393b,0,.379,0,.093,.052,.731);
     post(0xd7c59b,0,.009,0,.052,.044,.019);
     post(0xcb8c42,0,.03,0,.055,.055,.009)
   });
   const water=gardenRill(T,base,0,.42,-.025,.342,1.43,.173);
   return {wheel,man,line,tail,peg,gate,sleeve,toggle,hand,water}
 }
 function divert(base,{man,wheel,line,tail,peg,water,gate,sleeve,toggle,hand}){
   const a=place(base,route.at(-1).m-70.46,1.98,.61)||along(base,.5,1.98,.61)||along(base,.52,1.54,.51);
   if(!a)return;
   base.updateMatrixWorld(true);
   const side=Math.sign(a.side);
   const state=visit={x:a.x,z:a.z,at:a.m,invited:false,available:false,pulling:false,draw:0,done:false,released:0};
   const eye=base.localToWorld(vec(0,1.03,.24)),world=vec(),local=vec();
   function height(x,z){
     world.set(x,0,z).applyMatrix4(base.matrixWorld);
     const y=nav.floor(world.x,world.z,a.y)-a.y;
     return abs(y)<.36?y:0
   }
   const drum=vec(-.064*side,1.006,.401),up=vec(0,1,0),axis=vec();
   const knot=vec(),grip=new T.Quaternion().setFromUnitVectors(up,vec(.49,-.62,.76).normalize());
   const q=new T.Quaternion(),ground=vec();
   function setSpan(m,start,end){
     m.position.lerpVectors(start,end,.5);axis.subVectors(end,start);
     m.scale.y=axis.length();m.quaternion.setFromUnitVectors(up,axis.normalize())
   }
   const postX=.91*side-a.side,postZ=7.46;
   peg.position.set(postX,height(postX,postZ),postZ);
   const roller=peg.position.clone().add(vec(.122*side,.604,0));
   const anchor=peg.position.clone().add(vec(-.122*side,.604,0));
   setSpan(line,drum,roller);
   let pawl=0,reach=0,since=0,high=0,heldAt=0;
   const person=man.g;
   person.position.set(-side*.856,height(-side*.856,.21),.21);
   person.rotation.y=side*.652;
   const wrist=vec(),lower=vec();
   person.userData.storyHold=(sign,limb)=>{
     // The worker holds the side of the frame with the hand next to it.
     const hold=sign===side?wrist:lower;
     limb.wrist.lerp(hold,.96)
   };
   gate.position.z=-.332;
   const flow=dt=>{
     const t=state.draw*5.8;
     wheel.rotation.z=t;
     gate.position.y=.56*(1-state.draw);
     wrist.set(.213*side,1.231-.071*state.draw,.213);
     lower.set(-.219*side,1.035+.235*sin(reach*PI),.42);
     if(state.done)since+=dt;
     water(since,min(1,(4.71-since)/1.49));
   };
   // Keep the player on the free side of the tackle even if they go
   // straight towards the man. The path itself stays clear in both directions.
   barrier=(x,z,ride)=>{
     const l=-a.dz*(x-a.x)+a.dx*(z-a.z),w=-a.dx*(x-a.x)-a.dz*(z-a.z);
     if(abs(w)>9||abs(l)>3)return true;
     const pad=ride?.527:.413;
     return !(abs(l)<.63+pad&&w>-.41-pad&&w<.774+pad||
        hypot(l-person.position.x,w-person.position.z)<pad+.265||
        hypot(l-postX,w-postZ)<pad+.107)
   };
   // Slide along the face of the frame toward the road when a rider
   // aiming for the route marker clips the worker or the post. A manual
   // sidestep, turning away, backing up or jumping stays under player control.
   slide=(p,heading,ds,move)=>{
     if(sin(heading)*a.dx-cos(heading)*a.dz<.694)return false;
     const offset=side*ds;
     return move(p.x+offset*a.dz,p.z-offset*a.dx)
   };
   function tie(){
     knot.set(0,-.108,0).applyQuaternion(toggle.quaternion).add(toggle.position);
     setSpan(tail,anchor,knot)
   }
   // Keep the red wooden toggle in the same palm on foot and on horseback.
   // Compute the end of the rope after the character has taken its stance.
   const handQ=new T.Quaternion().setFromUnitVectors(up,vec(.4,.21,-.88).normalize());
   haul=(avatar,animate)=>{
     const data=avatar.g.userData,{storyHold,storyGrip}=data;
     data.storyHold=(sign,limb,pole)=>{
       if(sign>0)return storyHold?.(sign,limb,pole);
       limb.wrist.copy(limb.shoulder);
       limb.wrist.x-=.11;limb.wrist.y-=.209;limb.wrist.z+=.421-.101*state.draw;
       pole.set(-.52,-.83,-.26)
     };
     data.storyGrip=(sign,palm,rig,index)=>{
       if(sign>0)return storyGrip?.(sign,palm,rig,index);
       palm.quaternion.copy(handQ);
       const digits=rig.tools[index]?.mesh?.morphTargetInfluences;
       if(digits){digits.fill(0);digits[4]=.943}
       palm.localToWorld(toggle.position.set(.01,-.077,.009));
       base.worldToLocal(toggle.position);
       avatar.g.getWorldQuaternion(q);
       toggle.quaternion.copy(base.quaternion).invert().multiply(q);toggle.rotateZ(-.208);
       tie()
     };
     try{animate()}finally{data.storyHold=storyHold;data.storyGrip=storyGrip}
   };
   sleeve.visible=false;flow(0);
   return (dt,s)=>{
     const d=dist(s.p,a);
     if(d>36){
       state.available=state.pulling=sleeve.visible=false;
       if(state.done&&since<4.72)flow(dt);
       return
     }
     // Projection on the actual gate axis, independent of any change of
     // navigation waypoint. Standing still or pacing backwards buys nothing.
     local.set(s.p.x,s.p.y,s.p.z);base.worldToLocal(local);
     const near=d<15&&visible(s.aim.origin,eye),along=-local.z;
     const help=!state.done&&!s.combat&&near&&along>=-6.8&&along<7.78&&d<9.14;
     state.available=help&&!s.busy;
     const draw=state.available&&s.held('KeyU')&&!s.held('Aim')&&!s.held('Fire');
     if(draw&&!state.pulling){
       sound.play('rustle',.28*side);
       heldAt=state.draw;high=along
     }
     if(!draw&&state.pulling&&!state.done)state.released++;
     state.pulling=draw;
     if(draw){
       state.draw=min(1,max(state.draw,heldAt+(along-high)/3.12));
       const lock=Math.floor(state.draw*5);
       if(lock>pawl&&lock<5)sound.play('ratchet',side*.45);
       pawl=lock
     }
     const finish=state.draw>=1&&!state.done;
     if(finish){
       state.done=true;state.available=state.pulling=false;
       sound.play('sluice',side*.5)
     }
     flow(dt);
     man.pose({time:s.clock,dt,phase:0,speed:0,turn:0,lower:.073+.086*state.draw,look:.12*sin(s.clock*1.62)-.67*side,speak:near?.19:0});
     reach=max(0,min(1,reach+(draw?dt*5.32:-dt*5.82)));
     const grasp=reach*reach*(3-2*reach),first=s.first;
     const tx=postX-.225*side,tz=6.69-state.draw*3.12;
     ground.set(tx,height(tx,tz)+.056,tz);
     const carrying=first&&reach>0&&!s.busy&&!s.held('Aim')&&!s.held('Fire');
     // Bring the sleeve out from below frame. Keep it folded inside the
     // post on approach to prepare the hands before the player's first pull.
     sleeve.visible=carrying||!state.done&&d<23;
     sleeve.scale.setScalar(carrying?1:.001);
     if(!carrying)sleeve.position.copy(roller);
     if(carrying){
       const multiplier=min(1,cam.aspect/.998),jolt=.013*cos(2*PI*state.draw*5);
       local.set(.256*multiplier,-.127-.33*(1-grasp)+jolt,-.532+.081*state.draw);
       sleeve.position.copy(local).applyMatrix4(cam.matrixWorld);
       base.worldToLocal(sleeve.position);
       q.copy(base.quaternion).invert();
       sleeve.quaternion.copy(q).multiply(cam.quaternion).multiply(grip);
       hand.morphTargetInfluences[4]=.33+grasp*.624;
       toggle.position.set(.013,-.071,.008).applyQuaternion(sleeve.quaternion).add(sleeve.position);
       toggle.quaternion.copy(q).multiply(cam.quaternion);toggle.rotateZ(.235);toggle.rotateX(.233)
     }else if(!draw){
       toggle.position.lerp(ground,since>0||reach>0?min(1,dt*14):1);
       toggle.rotation.set(0,0,PI/2)
     }
     tie();
     if(finish)return {gate:true,line:'水法匠|听，水往火捻那头去了。',toast:'捻根湿了　·　多了十二秒'};
     if(!state.invited&&near){
       state.invited=true;sound.play('clasp',.4*side);
       return {line:'水法匠|小兄弟，搭把手！替我拽住闸绳。'}
     }
   }
 }

 const scenes={43:[lanterns,lightTrial],57:[tracks,chase],69:[mirror,reflection],80:[slit,twelve],92:[cistern,snuff],166:[sluice,divert]};
 function reset(task,points){
   root.visible=false;active=null;mark=null;route=visit=barrier=haul=slide=null;
   const id=task?.id,entry=scenes[id];
   if(!entry||!points?.length)return;
   route=points;
   if(!cache[id]){
     const base=new T.Group();base.name=({43:'鱼池 · 认灯',92:'桥头 · 副捻',166:'水法房 · 闸绳'})[id]||'路旁 · '+id;root.add(base);
     cache[id]={base,set:entry[0](base)}
   }
   const {base,set}=cache[id];
   for(const child of root.children)child.visible=child===base;
   active=entry[1](base,set,task);
   root.visible=!!active
 }
 return {reset,get mark(){return mark},free:(x,z,ride)=>!barrier||barrier(x,z,ride),get haul(){return haul},get slide(){return slide},get visit(){return visit},tick(dt,s){return active?.(dt,s)}}
}
