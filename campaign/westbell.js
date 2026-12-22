// 御河西桥。桥外的两块报时铜片和两个等人的钟匠。
// Only a word, an actual signal or a keepsake enters the record. Hearing
// the opening line, aiming or merely crossing the bridge changes nothing.
const GardenWestBridge=(()=>{
 const {min,max,sin,cos,atan2,hypot,abs,PI,exp}=Math;
 const near=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t));
 const turn=(a,b)=>atan2(sin(b-a),cos(b-a));
 const homes=[
   {id:'luo',name:'罗平',bank:'南',kind:'钟匠',x:604.27,z:1162.22,plate:[603.36,1161.41],angle:2.09},
   {id:'cheng',name:'成安',bank:'北',kind:'学徒',x:611.53,z:1151.68,plate:[614.36,1150.93],angle:-.56}
 ];
 const places=homes.map((h,i)=>({name:'西桥'+h.bank+'岸 · '+h.name,garden:'圆明园',
    px:h.x+(i?.5:-.68),py:h.z+(i?.27:.34),kind:h.kind,aliases:[h.kind,'御河西桥','慢一刻','铜片','师徒','钟表']}))
 const together={...places[0],name:'西桥南岸 · 师徒',kind:'钟匠',aliases:['罗平','成安','学徒',...places[0].aliases]};
 const path=[[619.96,1152.12],[619.96,1161.83],[604.86,1161.63]];
 const keeps=s=>s?.endsWith('/kept')||false;
 function page(code,available){
   if(!code)return null;
   const [from,method]=code.split('/'),master=from==='luo';
   const next=available&&(method?together:places[master?1:0]);
   const quote=master?'罗平说，表慢一刻是他自个儿拨的，让成安别再拆了。':'成安说，拆了装，装了拆，那表每天还是慢一刻。';
   let words=method==='shot'?'枪响过后，隔河还接着响了一声，细细的。我看见对岸的灯升起来了。':
       method==='hand'?'隔河一高一低两块铜。小的声音清亮，老的嗓子有点哑。':
       method==='word'?quote+'我过了桥，原话带到。':
       quote+(next?'我得给'+(master?'成安':'罗平')+'捎个话。':'一路上我把这句话默念过好几遍。');
   if(keeps(code))words+='　这表在我怀里。罗师父怕成安给母亲煎药，赶不上点卯，每天悄悄拨慢一刻。';
   else if(next&&method)words+='　两人在西桥南岸碰头。';
   return {place:'御河西桥 · 慢一刻',words,company:keeps(code)?'怀里的表':method?'师徒':'口信',
      mark:next||null}
 }
 // Commit to one dry passing point. Looking up a new side on every
 // animation frame makes a walker weave when a spectator stands still.
 function cross(q,dt,p,index,nav,streets,mounted){
   if(index>=path.length)return index;
   const v=q.g.position,edge=index===path.length-1,rad=mounted?.96:.67;
   const [X,Z]=path[index],close=hypot(p.x-X,p.z-Z),D=near(p,v);
   const clear=(x,z)=>nav.clear(x,z,v.y,.36)&&streets.free(x,z,.35)&&
     nav.line(v.x,v.z,x,z,.355,v.y);
   let x=X,z=Z;
   if(close<rad+.39&&D<4.7){
     // If the rendezvous itself is occupied, stop at a conversational
     // distance on the free side of the master. At a turn, leave room
     // on the stone rather than falling back to the exact centre.
     const targets=edge?[[605.48,1162.57],[604.53,1163.27],[605.82,1161.41],[603.66,1163.22]]:
       index===0?[[619.19,1153.56],[620.81,1153.61],[619.11,1151.37],[620.84,1151.26]]:
       p.x<X?[[620.81,1162.54],[620.82,1161.49],[619.24,1162.87],[618.55,1162.31]]:
       [[618.58,1162.25],[618.17,1161.37],[620.84,1162.46],[619.12,1160.84]];
     for(const [a,b] of targets)if(hypot(p.x-a,p.z-b)>rad+.19&&clear(a,b)){
       x=a;z=b;break
     }
   }
   const direct=hypot(x-v.x,z-v.z),nx=(x-v.x)/(direct||1),nz=(z-v.z)/(direct||1);
   const ahead=nx*(p.x-v.x)+nz*(p.z-v.z),lat=nz*(p.x-v.x)-nx*(p.z-v.z);
   if(q.via&&(near(q.via,v)<.34||near(q.via,p)<rad||D>4.3))q.via=null;
   if(!q.via&&ahead>0&&ahead<=direct+.1&&D<3.6&&abs(lat)<rad+.08){
     // At the north bank pass on the water side, clear of the timber frame.
     const sign=!index&&p.x<617.9||lat>0?-1:1;
     for(const s of [sign,-sign]){
       const gap=s*min(1.203,rad+.36),u=p.x+nz*gap+nx*.045,w=p.z-nx*gap+nz*.045;
       if(clear(u,w)&&nav.line(u,w,x,z,.34,nav.floor(u,w,v.y))){
         q.via={x:u,z:w};break
       }
     }
   }
   const dx=(q.via?.x??x)-v.x,dz=(q.via?.z??z)-v.z,d=hypot(dx,dz);
   let heading=atan2(dx,dz);
   if(q.via&&D<2.6){
     // Aim along the tangent first when starting too close for a
     // straight step. The same heading drives the feet and the body.
     const towards=atan2(p.x-v.x,p.z-v.z);
     const angle=turn(towards,heading);
     const tangent=Math.asin(min(1,(rad+.038)/max(.01,D)))+.13*smooth((rad+.18-D)/.2);
     if(abs(angle)<tangent)heading=towards+(angle<0?-tangent:tangent)
   }
   const turnBy=turn(q.g.rotation.y,heading);
   q.g.rotation.y+=turnBy*(1-exp(-dt*11));
   let speed=min(3.34,.39+(edge&&!q.via?1.85:3.2)*d)*max(0,cos(turnBy));
   if(q.panic>.38)speed=0;
   q.speed+=(speed-q.speed)*(1-exp(-dt*9));
   const move=min(d,dt*q.speed),a=q.g.rotation.y;
   if(move>.0001){
     const u=v.x+sin(a)*move,w=v.z+cos(a)*move;
     if(hypot(u-p.x,w-p.z)>=min(D,rad)&&nav.line(v.x,v.z,u,w,.34,v.y)&&streets.free(u,w,.34)){
       v.x=u;v.z=w;v.y=nav.floor(u,w,v.y);q.phase+=move/1.63
     }else q.speed=0
   }
   if(!q.via&&hypot(x-v.x,z-v.z)<(edge?.098:.35)){
     index++;
     if(index===path.length)q.speed=0
   }
   return index
 }
 function create(T,parent,nav,streets,field,sound,ear,remember){
   const root=new T.Group();root.name='御河西桥 · 慢一刻';root.visible=false;parent.add(root);
   const end=path[path.length-1],empty=[];
   const walls=[],guests=[],pins=homes.map((h,i)=>{
     const [x,z]=h.plate;
     return {x,z,y:nav.floor(x,z)+1.52,object:true,device:'dial',w:.34,h:.35,hp:1,dist:128,i}
   });
   let enabled=false,code='',source=-1,method='',active=false,elapsed=0,reply=false,age=0;
   let index=0,settled=false,met=0,stage=0,asked=0,request=null,ring=null,distance=1e6;
   let quiet=0,speech=0;
   const a=new T.Vector3(),b=new T.Vector3(),hand=new T.Vector3();
   // A timber stand leaves the front and back of the moving plate exposed.
   // Its posts and low foot use the same world angles as the shot solver.
   function timber(h,u,y,z,w,height,depth){
     const s=sin(h.angle),c=cos(h.angle);
     const x=h.plate[0]+c*u+s*z,Z=h.plate[1]+c*z-s*u;
     walls.push({x,z:Z,y:nav.floor(x,Z)+y,w:w/2,h:height/2,d:depth/2,s,c})
   }
   for(const h of homes){
     for(const sign of [-1,1])timber(h,sign*.48,1.1,0,.072,2.2,.101);
     timber(h,0,.23,0,1.02,.47,.32);timber(h,0,2.33,0,1.27,.19,.19)
   }
   const made=()=>guests.length>0;
   function build(){
     const model=makeGardenModeler(T,new T.MeshStandardMaterial({vertexColors:true,roughness:.69,metalness:.07}));
     const brass=new T.MeshStandardMaterial({vertexColors:true,metalness:.44,roughness:.33});
     const wood=0x742919,black=0x31211c,gold=0xdda549,lacquer=0xad311f,tea=0x8c471a;
     const circle=(r,t=.012)=>new T.TorusGeometry(r,t,7,40);
     function spectacles(head){
       // Local head joint units are metres. A cord behind the ear holds
       // the frame. The bridge sits above the nose, not on the eyelid.
       const rim=model(head,({add,orb,post,box})=>{
         for(const side of [-1,1]){
           const x=side*.032;
           add(new T.TorusGeometry(.0248,.00235,7,36),0x734523,x,.011,.107,0,side*.095);
           add(new T.TorusGeometry(.0247,.00084,6,32),0xc5a269,x,.011,.1085,0,side*.095);
           orb(brassTint,side*.057,.013,.103,.0033);
           const cord=[new T.Vector3(side*.055,.013,.104),new T.Vector3(side*.073,.015,.081),
             new T.Vector3(side*.079,.023,.004),new T.Vector3(side*.074,.012,-.026)];
           add(new T.TubeGeometry(new T.CatmullRomCurve3(cord),14,.0016,6,false),0x302323,0,0,0)
         }
         const span=[[-.009,.013,.108],[0,.019,.113],[.009,.013,.108]].map(p=>new T.Vector3(...p));
         add(new T.TubeGeometry(new T.CatmullRomCurve3(span),9,.0019,7,false),brassTint,0,0,0);
       },brass);
       rim.name='钟匠 · 金丝镜架';
       const lens=new T.MeshStandardMaterial({color:0x98b8b8,roughness:.15,metalness:.1,transparent:true,
         opacity:.18,side:T.DoubleSide,depthWrite:false});
       for(const side of [-1,1]){
         const pane=new T.Mesh(new T.CircleGeometry(.0237,32),lens);
         head.add(pane);pane.position.set(side*.032,.011,.107);pane.rotation.y=side*.095
       }
     }
     const brassTint=0xb4804a;
     for(const [i,h] of homes.entries()){
       const [x,z]=h.plate;
       const stand=new T.Group();root.add(stand);stand.name=h.bank+'岸 · 报时架';
       stand.position.set(x,nav.floor(x,z),z);stand.rotation.y=h.angle;
       field.shadow(stand,0,.03,2.15,1.29);
       const tint=i?0x2b7c78:0xa8271b;
       model(stand,({add,post,box,orb})=>{
         box(wood,0,.388,0,1.04,.125,.136);
         box(wood,0,2.31,0,1.36,.132,.153);
         box(black,0,2.404,0,1.32,.069,.156);
         box(tint,0,2.311,0,.762,.071,.169);
         for(const side of [-1,1]){
           const u=.48*side;
           box(black,u,.077,0,.17,.154,.612);
           post(wood,u,1.3,0,.041,.057,2.36);
           post(gold,u,2.503,0,.079,.058,.047);
           orb(gold,u,2.56,0,.058,.066,.058);
           box(wood,side*.344,2.126,0,.066,.36,.082,side*.79);
           for(const v of [.197,.31,.493,2.16,2.24,2.455])post(v<.22?tea:gold,u,v,0,.063,.063,.031);
           box(black,side*.176,2.096,0,.014,.39,.016,side*.152);
           box(gold,side*.634,2.312,0,.036,.14,.169);
           for(const v of [-.228,.228])box(tea,u,.159,v,.169,.018,.084)
         }
         post(wood,.48,2.937,0,.023,.036,.97);
         box(wood,.613,3.39,0,.361,.049,.054);
         box(tea,.72,2.81,.015,.012,1.17,.013);
         post(gold,.48,3.452,0,.034,.053,.108);
         // The drum case is big enough to see from the other side of the water.
         box(tea,0,.242,.021,.623,.36,.37);
         box(black,0,.41,.021,.641,.058,.39);
         for(const s of [-1,1]){
           box(gold,s*.232,.232,.021,.041,.331,.389);
           box(gold,0,.326,.021+s*.194,.064,.116,.022);
           box(tint,-.076,.472,-.028,.365,.061,.244)
         }
       });
       const mount=new T.Group();mount.position.set(0,1.993,0);stand.add(mount);
       const disk=model(mount,({add,orb,post,box})=>{
         post(i?0xf3bb63:0xe5a244,0,0,0,.333,.333,.036,PI/2);
         for(const sign of [-1,1]){
           const z=sign*.025;
           for(const [r,c,t] of [[.327,tea,.021],[.296,gold,.009],[.24,tea,.005],[.166,tea,.005],[.107,gold,.012]])
              add(circle(r,t),c,0,0,z);
           orb(0xffd985,0,0,z,.09,.09,.055);
           for(let k=0;k<12;k++){
             const a=k*PI/6;
             box(k%3===0?tint:tea,.196*sin(a),.196*cos(a),z,.018,k%3===0?.069:.043,.011,-a);
             orb(gold,.267*sin(a),.267*cos(a),z,.014)
           }
         }
         for(const dir of [-1,1])add(circle(.039,.009),black,dir*.147,.302,0,0,PI/2);
         add(circle(.029,.008),tea,0,-.352,0,0,PI/2);
         for(let n=0;n<6;n++)post(tint,0,-.423-n*.049,0,.026,.03+n*.006,.065);
         post(gold,0,-.487,0,.044,.044,.043)
       },brass);
       disk.position.y=-.473;
       const lamp=new T.Group();stand.add(lamp);
       const paper=new T.MeshBasicMaterial({color:0xffffff});
       const light=new T.Mesh(new T.SphereGeometry(1,18,12),paper);
       light.scale.set(.206,.228,.206);lamp.add(light);
       model(lamp,({post,add,orb})=>{
         for(const sign of [-1,1]){
           post(black,0,.211*sign,0,.124,.121,.039);
           post(gold,0,.233*sign,0,.127,.127,.011)
         }
         for(let n=0;n<4;n++)add(new T.TorusGeometry(.209,.006,5,22).scale(1,1.102,1),lacquer,0,0,0,0,PI*n/4);
         post(tint,0,-.331,0,.012,.038,.169);orb(gold,0,-.263,0,.026)
       });
       const actor=field.visitor(h.id),g=actor.g;root.add(g);g.visible=true;
       if(!i)spectacles(actor.head);
       const scuff=model(mount,({orb})=>{
         for(const back of [-1,1]){
           orb(0xf7ca74,-.032,-.494,back*.069,.041,.031,.014);
           orb(0x523a2c,-.031,-.496,back*.075,.034,.026,.014)
         }
       },brass);scuff.name='铜片上的弹痕';
       const foot=field.shadow(root,h.x,h.z,.93,.72);
       const q={i,h,stand,mount,lamp,paper,actor,g,foot,motion:0,speed:0,phase:i*.28,swing:0,shine:0,
         stare:0,avert:0,reach:0,talk:0,panic:0,lit:false,ringAt:-5,scuff};
       guests.push(q);
       g.userData.storyHold=(sign,limb)=>{
         const w=limb.wrist,s=limb.shoulder;
         if(q.reach>.001){
           if(sign<0)hand.set(-.084,1.246,.361);
           else hand.set(.049,1.019,.424);
           w.lerp(hand,q.reach)
         }
         if(q.motion>.001&&sign===(i?-1:1))w.lerp(hand.set(.374*sign,s.y+.093+.053*sin(age*9),.424),q.motion);
         if(q.avert>.001)w.lerp(hand.set(.117*sign,s.y+.143,.282),q.avert)
       };
       if(!i){
         // The little white dial in his hand has the same quarters as the
         // two large brass plates, with a chain and a movable minute hand.
         const watch=q.watch=new T.Group();
         g.add(watch);
         watch.position.set(-.053,1.148,.425);watch.scale.setScalar(.72);
         watch.rotation.set(-.52,.43,.11);
         model(watch,({post,add,box})=>{
           for(let loop=0;loop<8;loop++)add(circle(.011,.0026),gold,-.007*loop,.096+.012*loop,-loop*.012,loop%2?.69:0,.36*loop);
           post(gold,0,0,0,.067,.067,.019,PI/2);
           post(0xffefd7,0,0,.012,.059,.059,.007,PI/2);
           add(circle(.066,.005),gold,0,0,.011);add(circle(.014,.004),gold,0,.077,0);
           for(let j=0;j<12;j++)box(black,.047*sin(j*PI/6),.047*cos(j*PI/6),.017,.003,.012,.003,-j*PI/6);
           box(black,-.014,.006,.019,.029,.005,.005,-.36)
         });
         q.needle=model(watch,({box})=>box(black,0,.021,.02,.003,.042,.004))
       }
     }
   }
   function standAt(q,x,z){
     q.g.position.set(x,nav.floor(x,z),z)
   }
   function restore(){
     for(const q of guests){
       const {h,i}=q;
       q.motion=q.speed=q.avert=q.reach=q.shine=q.swing=q.talk=q.panic=q.stare=0;
       q.via=null;q.lit=!!method;q.ringAt=-5;q.scuff.visible=method==='shot'&&i===source;
       if(i&&settled)standAt(q,end[0],end[1]);else standAt(q,h.x,h.z);
       q.g.rotation.y=settled?(i?-PI/2:PI/2):h.angle;
       q.shine=method?1:0
     }
   }
   function reset(open,record,force){
     const value=record||'';
     if(!force&&open===enabled&&value===code)return;
     enabled=open;code=value;active=false;root.visible=false;
     const [side,how]=code.split('/');
     source=homes.findIndex(h=>h.id===side);method=how||'';request=ring=null;
     index=method?path.length:0;settled=reply=!!method;elapsed=age=met=asked=quiet=speech=0;
     stage=keeps(code)?4:0;distance=1e6;
     for(const pin of pins){pin.hp=1;pin.dist=128;pin.masked=0}
   }
   function place(){if(enabled)for(const w of walls)streets.place(w)}
   function visible(p,x,y,z){
     a.set(p.x,p.y+1.38,p.z);b.set(x,y,z);
     const n=a.distanceTo(b)-.11;
     return nav.cameraReach(a,b)>=n&&streets.reach(a,b)>=n
   }
   function disclose(i,words,seconds,say){
     guests[i].talk=seconds;guests[i].stare=seconds+.46;speech=seconds;
     say(homes[i].name+'|'+words,seconds)
   }
   function strike(i,p,yaw,time,shot=false){
     const q=guests[i];q.lit=true;q.swing=shot?1.3:1;q.ringAt=age;
     if(shot)q.scuff.visible=true;
     ear.play(i?'brightDial':'deepDial',pins[i],p,yaw,time,{shot});
   }
   function solve(i,how,p,yaw,time,say){
     if(!enabled||!active)return false;
     if(method){
       // The masters remember the first message. The copper is still
       // copper after the message has arrived. Keep both pitches playable.
       if(how==='word')return false;
       strike(i,p,yaw,time,how==='shot');return true
     }
     source=i;method=how;elapsed=0;reply=false;request=ring=null;stage=0;quiet=0;
     if(how==='word'){
       guests[1-i].lit=true;
       disclose(1-i,i?'没修坏。那一刻，是我给他拨慢的。':'师父拨的？我……这就去问他！',3.7,say)
     }else{
       strike(i,p,yaw,time,how==='shot');
     }
     code=homes[i].id+'/'+how;remember(code);return true
   }
   function startle(from,to){
     if(!enabled||!active||!root.visible)return;
     const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,L=max(.01,dx*dx+dy*dy+dz*dz);
     for(const q of guests){
       const v=q.g.position,x=v.x-from.x,y=v.y+1.22-from.y,z=v.z-from.z;
       const t=min(1,max(0,(x*dx+y*dy+z*dz)/L));
       const distance=hypot(x-t*dx,y-t*dy,z-t*dz);
       // Only react to the segment which survived the garden's wall
       // test. A shot in a room should not reach all the way across town.
       if(distance>3.6&&hypot(x,z)>14)continue;
       if(distance>3.6){
         b.set(v.x,v.y+1.26,v.z);
         const d=from.distanceTo(b)-.24;
         if(nav.cameraReach(from,b)<d||streets.reach(from,b)<d)continue
       }
       q.panic=distance<.83?2.23:distance<3.6?.88:.54;
       q.stare=q.panic+.59;q.motion=0
     }
   }
   function act(p,yaw,time,say,byHand=false){
     if(byHand)return ring&&solve(ring.i,'hand',p,yaw,time,say);
     if(!request)return;
     const {i,verb}=request;
     request=ring=null;
     if(verb==='deliver')return solve(source,'word',p,yaw,time,say);
     if(verb==='listen'){
       source=i;code=homes[i].id;
       disclose(i,i?'给师父捎句话。表我又拆了三遍，还是每天慢一刻。':
        '告诉成安，那一刻是我拨慢的。可别再拆了。',4.3,say);
       remember(code);return true
     }
     if(verb==='take'&&settled&&!keeps(code)){
       code+='/kept';stage=4;remember(code);
       disclose(0,'顺子，挂在心口。跟着它，气就匀了。',4.2,say);
       sound.play('windWatch');return true
     }
   }
   function choose(p,yaw){
     request=ring=null;
     if(method&&settled){
       for(const t of pins)if(t.dist<3.76&&visible(p,t.x,t.y,t.z))ring=t;
       const g=guests[0].g.position;
       if(guests[0].panic<.25&&!keeps(code)&&(stage===4||stage===3&&speech<1.6)&&near(p,g)<3.9&&visible(p,g.x,g.y+1.18,g.z))
         request={i:0,verb:'take',label:'接过表'};
       return
     }
     if(method)return;
     // An explicit action for the plate keeps accepting a letter and
     // sounding an alarm distinct, even when the two silhouettes overlap.
     for(const q of guests){
       const i=q.i,v=q.g.position,t=pins[i];
       if(q.panic<.25&&source!==i&&near(p,v)<3.65&&abs(v.y-p.y)<1.6&&visible(p,v.x,v.y+1.34,v.z))
         request=source<0?{i,verb:'listen',label:'捎口信'}:{i,verb:'deliver',label:'传口信'};
       if(t.dist<3.76&&abs(t.y-p.y-1.52)<1.6&&visible(p,t.x,t.y,t.z))ring=t
     }
   }
   function draw(q,dt,p,time,mounted){
     const {g,i,h,foot,mount,lamp,paper}=q;
     const v=g.position,d=near(p,v),companion=guests[1-i].g.position;
     const walking=i&&method&&!settled&&elapsed>2.15;
     q.talk=max(0,q.talk-dt);q.stare=max(0,q.stare-dt);q.panic=max(0,q.panic-dt);
     if(walking){
       index=cross(q,dt,p,index,nav,streets,mounted);
       if(index===path.length){settled=true;met=0}
     }
     else{
       const visitor=!settled&&(q.stare>.1||d<3.5&&!method)||settled&&(!i&&stage>=4||keeps(code))&&d<3.8;
       const to=visitor?p:companion;
       let dir=atan2(to.x-v.x,to.z-v.z);
       if(settled&&!visitor&&d<5.9)dir+=turn(dir,atan2(p.x-v.x,p.z-v.z))*(i?.22:.46);
       g.rotation.y+=turn(g.rotation.y,dir)*(1-exp(-dt*5.1))
     }
     const gesture=!walking&&!q.panic&&(method&&!settled?elapsed>.7&&elapsed<2.7:
          !method&&(q.stare>0||d<9&&sin(age*.85+i*3)>.66));
     q.motion+=((gesture?1:0)-q.motion)*(1-exp(-dt*8));
     q.avert+=((q.panic>.17?1:0)-q.avert)*(1-exp(-dt*10));
     const watch=settled&&!keeps(code)&&!q.panic;
     q.reach+=((watch&&!i?1:0)-q.reach)*(1-exp(-dt*5));
     if(q.watch){
       q.watch.visible=q.reach>.38;
       q.needle.rotation.z=-time*PI/30
     }
     foot.position.set(v.x,v.y+.018,v.z);foot.rotation.y=g.rotation.y;
     if(root.visible){
       q.actor.pose({time,dt,phase:q.phase,speed:q.speed,lower:q.avert*.32+q.reach*.05,
         look:q.reach*.3+q.avert*.41+.04*sin(time*2+i),speak:q.talk>0?.55+.4*sin(time*12):0})
     }
     q.swing*=exp(-dt*1.78);
     const pulse=age-q.ringAt;
     mount.rotation.x=.025*sin(time*1.54+i)+.74*q.swing*sin(19*pulse+i*.46);
     mount.rotation.z=.017*sin(time*2.2+i)+.13*q.swing*sin(13*pulse);
     q.shine+=((q.lit?1:0)-q.shine)*(1-exp(-dt*4.1));
     lamp.position.set(.72,1.94+1.04*smooth(q.shine),.015);
     lamp.rotation.z=.036*sin(time*2.3+i)+.16*q.swing*sin(9*pulse);
     paper.color.setHex(q.lit?0xffde90:0xc77a43).multiplyScalar((q.lit?1.37:.5)+.067*sin(time*8+i)+q.swing);
   }
   function local(p,say){
     if(speech>0||quiet<.48||guests.some(q=>q.panic>.12))return;
     if(!method){
       const q=guests.reduce((a,b)=>near(p,a.g.position)<near(p,b.g.position)?a:b);
       const {i,g}=q,v=g.position;
       if(asked&(1<<i)||near(p,v)>7.5||!visible(p,v.x,v.y+1.31,v.z))return;
       asked|=1<<i;
       if(source===i)return;
       if(source>=0)disclose(i,i?'师父叫你来的？':'见着成安了？',2.44,say);
       else disclose(i,i?'顺子！给师父捎句话？敲这铜片，他也听得见。':
        '顺子，替我带句话给成安。赶时间，敲铜片也成。',4.52,say);
       return
     }
     const d=near(p,guests[0].g.position);
     if(!settled||d>8.3||met<.45||stage>=4)return;
     const v=guests[0].g.position;
     if(!visible(p,v.x,v.y+1.31,v.z))return;
     if(stage===0)disclose(1,'师父，我每晚都把它拨得准准的。',3.23,say);
     if(stage===1)disclose(0,'嗯。我每天一早，再拨回去。',3.1,say);
     if(stage===2)disclose(0,'不慢这一刻，你给你娘煎完药，哪赶得上点卯。',4.53,say);
     if(stage===3)disclose(1,'顺子，你也赶着去找人吧。带上它。',3.52,say);
     stage++
   }
   function tick(dt,p,yaw,time,busy,say,mounted){
     if(!enabled)return;
     distance=min(...pins.map(t=>t.dist=near(p,t)));
     if(!active){
       if(distance>76)return;
       if(!made())build();
       restore();active=true
     }
     root.visible=distance<94;
     if(!root.visible&&(!method||settled)){request=ring=null;return}
     age+=dt;quiet=busy?0:quiet+dt;speech=max(0,speech-dt);
     if(method){
       elapsed+=dt;
       if(!reply&&elapsed>(method==='shot'?1.71:1.26)){
         reply=true;
         if(method==='word')guests[source].lit=true;
         else strike(1-source,p,yaw,time)
       }
       if(settled)met+=dt
     }
     for(const q of guests)draw(q,dt,p,time,mounted);
     choose(p,yaw);
     if(root.visible&&!busy)local(p,say)
   }
   function hint(mobile,aim,loaded){
     if(!enabled||!active||distance>33)return '';
     if(method&&aim&&pins.includes(aim)&&loaded&&!speech&&settled)return (mobile?'点「射击」':'左键')+'再响一声';
     if(!method&&aim&&pins.includes(aim)&&loaded)return mobile?'点「射击」打响铜片':'左键打响铜片　·　听对岸';
     if(request){
       const {i,verb,label}=request;
       const use=mobile?'点「'+label+'」':'U '+label;
       if(verb==='take')return use+'　·　慢一刻的表';
       if(verb==='deliver')return use+'给'+homes[i].name;
       return homes[i].name+'　·　'+use+(ring?(mobile?' 或敲铜片':'　或 Y 敲铜片'):'')
     }
     if(ring){
       if(method)return speech||!keeps(code)||mobile?'':'Y 再敲一声';
       const word=source>=0?'　·　或过桥找'+homes[1-source].name:'　·　也能瞄准开枪';
       return (mobile?'点「敲铜片」':'Y 敲铜片')+word
     }
     if(method){
       if(!reply)return method==='word'?'看看对岸的灯':'听，对岸……';
       if(!settled)return index>=1?'成安过桥了　·　往南岸看':'灯升起来了　·　看看西桥';
       if(!keeps(code)&&!speech&&distance<18)return '他们在南岸碰了头';
       return ''
     }
     if(source>=0)return '给'+homes[1-source].name+'捎话　·　'+homes[1-source].bank+'岸';
     return distance<16?'西桥　·　走近问话，或打响铜片':''
   }
   return {reset,place,tick,act,hint,startle,
     beside(p,yaw){
       if(!enabled||!active||!root.visible||distance>8)return false;
       return guests.some(({g})=>{
         const v=g.position,d=near(p,v);
         return d<4.8&&cos(yaw-atan2(v.x-p.x,p.z-v.z))>.62&&visible(p,v.x,v.y+1.32,v.z)
       })
     },
     get order(){return request?.label||''},get bell(){return ring},
     get sites(){
       if(!enabled)return empty;
       if(method)return [{...together,lantern:keeps(code)?'':'西桥 · 师徒'}];
       const other=source>=0?1-source:0;
       return [{...places[other],lantern:source>=0?'口信 · '+homes[other].name:'西桥 · 钟匠'},places[1-other]]
     },
     get targets(){return enabled&&active&&root.visible?pins:empty},
     strike(t,p,yaw,time,say){return pins.includes(t)&&t.hp&&solve(t.i,'shot',p,yaw,time,say)},
     status(){
       if(!enabled)return null;
       const pos=q=>[q.g.position.x,q.g.position.y,q.g.position.z];
       return {code,active,action:request?.verb,ring:ring?.i,cast:active?guests.map(pos):[],reply,stage,settled,flinch:active?guests.map(q=>q.panic):[],
         pins:active?pins.map(({x,y,z,hp},i)=>[x,y,z,hp,guests[i].shine,guests[i].scuff.visible,guests[i].swing]):[],index,source}
     }
   }
 }
 return {create,page,keeps,cross,path}
})();
