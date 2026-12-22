// A show already in progress. The player can supply its missing hoofbeats
// without accepting anything, taking over the camera or changing controls.
const GardenShadowPlay=(()=>{
 const {sin,cos,atan2,hypot,PI,min,max,abs,exp}=Math;
 const unit=t=>min(1,max(0,t));
 const smooth=t=>(t=unit(t),t*t*(3-2*t));
 const ease=(a,b,t)=>a+(b-a)*smooth(t);
 const X=655.12,Z=1218.24,angle=.56,S=sin(angle),C=cos(angle);
 const at=(u,v)=>({x:X+C*u+S*v,z:Z-S*u+C*v});
 const chair=at(0,4.32);
 const site={name:'宫门西侧 · 纸马过河',garden:'圆明园',kind:'灯影戏',px:chair.x,py:chair.z,
    aliases:['纸马','影戏','皮影','灯影','关九','小马','关师傅','过河']};
 const kept=code=>!!code?.endsWith('/silk');
 const footnote=code=>code?.includes('ride');
 // A pleated silk flower. The same little knot goes from the trunk to
 // the near ear of the horse, so the view from the saddle remembers it.
 function rosette(T,parent){
   const root=new T.Group();root.name='关九的五瓣绒花';parent.add(root);
   const silk=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.025});
   const make=makeGardenModeler(T,silk);
   make(root,({add,orb,box})=>{
     const red=0xcf3020,rose=0xf15e2b,fold=0x771b18,gold=0xffbf4b;
     // 13 cm across at the tips.
     for(let i=0;i<5;i++){
       const a=i*PI*.4;
       const petal=(r,z,w,h,d,colour,b=a)=>{
         const leaf=new T.SphereGeometry(1,11,7).scale(w,h,d);
         add(leaf,colour,r*sin(b),r*cos(b),z,.12,0,-b)
       };
       petal(.039,0,.026,.034,.012,fold);
       petal(.042,.002,.024,.031,.013,gold);
       petal(.04,.006,.022,.028,.014,red);
       for(const s of [-.17,.17])petal(.036,.011,.012,.025,.011,s<0?red:rose,a+s);
       petal(.031,.023,.002,.013,.002,gold);
       orb(gold,.047*sin(a),.047*cos(a),.019,.003)
     }
     orb(0x771b18,0,0,.023,.022,.022,.016);orb(gold,0,0,.031,.017,.017,.013);
     orb(0xffec98,0,0,.038,.011);
     for(const i of [-1,1]){
       box(i<0?fold:red,i*.014,-.079,-.004,.019,.091,.005,.16*i);
       box(gold,i*.02,-.107,-.001,.019,.005,.006,.16*i)
     }
   });
   return root
 }

 function page(code,open){
   if(!code)return null;
   const ride=footnote(code);
   let words=code.startsWith('skiff')?'我往前走，小红马就往前走。一条船来接它。打小我就嫌这船走得慢。':
     code.startsWith('fly')?'小时候总等不及那条船。今天我一蹦，关九就把马挑上了天，一脚跨过半条河。':
     '关九唱了几十年马，头一次有匹真马给他敲板。枣红比他还来劲。';
   if(ride&&!code.startsWith('ride'))words+='　后来我真骑着枣红回去，给关九看了一眼。';
   if(!ride)words+='　空下来，得领枣红来见见他。';
   if(kept(code))words+='　戏箱上那朵绒花归枣红了。和纸马鞍子上绣的一模一样。';
   words+='　我学着关九那两声，放慢步子，枣红听了就稳当些。';
   return {place:'宫门西侧 · 纸马过河',words,company:kept(code)?'五瓣绒花':ride?'两匹枣红':'关九的戏',mark:open?site:null}
 }
 // Time and foot contacts are separate. A paused player must never win
 // by idling, and a high frame rate cannot produce additional beats.
 function scene(){
   let stage='bank',age=0,beats=0,watch=0,method='',pulse=0,unseen=0;
   let settle=0,hop=0,panic=0,warm=0,feet=0,gait=0,phase=0;
   function begin(){
     stage='bank';method='';beats=age=watch=pulse=unseen=settle=hop=warm=panic=feet=gait=phase=0
   }
   function tick(dt,{watching,near,jump,hoof,step,shot}){
     if(shot)panic=1.46;
     panic=max(0,panic-dt);
     warm=watching&&!panic?min(2,warm+dt*3):max(0,warm-dt);
     const ready=watching&&!panic&&stage==='bank'&&near;
     const out={};
     pulse=max(0,pulse-3.4*dt);
     age+=dt;
     if(!panic){
       unseen=watching?0:unseen+dt;
       if(stage!=='bank'&&stage!=='done')watch+=dt;
       if(ready){
         if(jump||hoof&&step){
           method=hoof?'ride':'fly';beats=5;out.launch=true;pulse=1;
           stage='gather';watch=0
         }else if(step&&warm>=.53){
           pulse=1;beats++;out.beat=beats;
           if(beats===5){stage='gather';watch=0;method='skiff'}
         }
       }else if(stage==='gather'&&near&&watching&&jump&&method==='skiff'){
         method=hoof?'ride':'fly';out.launch=true
       }
       feet=min(beats,feet+dt*(stage==='bank'?5.21:7.64));
       if(stage==='gather'&&feet>=5&&watch>.88){
         stage='cross';watch=0;out.cross=method
       }
       if(stage==='cross'){
         const boat=method==='skiff',ride=method==='ride';
         hop=unit(watch/(boat?3.66:ride?2.25:1.84));
         if(hop>=1){stage='greet';watch=0;out.land=true}
       }
       if(stage==='greet'){
         settle=smooth(watch/1.34);
         if(watching&&settle>=.96){
           stage='done';watch=0;out.done=method
         }
       }
     }
     const run=stage==='gather'?feet<5?1:0:stage==='cross'?
       (method==='skiff'?hop>.79||hop<.17?.68:.08:method==='ride'?.97:.31):stage==='greet'?.44:pulse;
     gait+=((panic?0:run)-gait)*(1-exp(-dt*13.4));
     phase+=dt*(.19+gait*14.8);
     return out
   }
   function pose(t){
     const boat=method==='skiff',water=stage==='cross',ride=method==='ride';
     let x=170+feet*35.6,raise=0,tilt=0,fold=0,ferry=boat?460:-1;
     if(boat&&stage==='gather')ferry=ease(550,460,watch/.88);
     if(water){
       if(boat){
         const through=smooth((hop-.166)/.64);
         ferry=459+117*through;
         const board=smooth(hop/.19),ashore=smooth((hop-.79)/.21);
         x=348+111*board+117*through+93*ashore;
         raise=-38*(board-ashore)+16*sin(board*PI)+23*sin(ashore*PI)-1.43*sin(t*3.6);
         tilt=.12*sin(board*PI)-.13*sin(ashore*PI)
       }else{
         const flight=ride?1-abs(2*hop-1):4*hop*(1-hop);
         x=ease(348,669,hop);
         fold=ride?.16*sin(PI*hop):.85*sin(PI*hop);
         raise=ride?54*flight+11*sin(3*PI*hop)**2:107*flight;
         tilt=-(ride?.12:.36)*sin(2*PI*hop)
       }
     }
     const meet=stage==='greet'||stage==='done';
     if(meet){
       x=ease(669,682,settle);
       if(boat)ferry=ease(576,518,settle)
     }
     const cower=smooth(panic/.51);
     raise+=3.96*gait*sin(phase*2)+2.8*sin(t*2.01)+2*cower;
     return {x,raise,gait,phase,fold,tilt:tilt-cower*.26,bow:.05+.082*sin(t*2.7)+.311*settle-.22*cower,
        ferry,meet:settle}
   }
   return {tick,pose,begin,get stage(){return stage},get panic(){return panic},
     status:()=>({stage,beats,method,panic,unseen,feet,x:pose(age).x})}
 }
 function create(T,layer,nav,streets,field,ear,horse,remember){
   const root=new T.Group(),cabinet=new T.Group(),curtain=scene();
   const floor=nav.floor(X,Z);
   layer.add(root);root.add(cabinet);root.visible=false;
   root.name='灯影戏 · 纸马过河';cabinet.position.set(X,floor,Z);cabinet.rotation.y=angle;
   const a=new T.Vector3(),b=new T.Vector3(),hand=new T.Vector3();
   // Keep each prism inside the broad phase of street furniture. The
   // legs and travelling chest are solid even when the cloth is behind us.
   const walls=[],performer=at(2.5,-.35),empty=[];
   function board(u,y,v,w,h,d){
     walls.push({...at(u,v),s:S,c:C,w:w/2,h:h/2,d:d/2,y:floor+y})
   }
   for(const side of [-1,1]){
     board(side*1.009,1.4,0,2.018,2.8,.102);
     board(side*1.918,.24,0,.264,.48,1.01);
   }
   board(-1.134,.28,.356,1.04,.56,.58);
   board(2.5,.71,-.35,.45,1.42,.39);
   const rods=[],up=new T.Vector3(0,1,0),handle=new T.Vector3(),tip=new T.Vector3();
   let token,worn,reach=false,paint;
   function showSilk(){
     if(!worn&&kept(record)){
       worn=rosette(T,horse.head);
       worn.position.set(-.122,.043,.035);worn.rotation.set(.114,PI+.61,-.21,'YXZ');
       worn.scale.setScalar(.82)
     }
     if(worn)worn.visible=kept(record);
     if(token)token.visible=!!record&&!kept(record)
   }
   function take(){
     if(!reach||!record||kept(record))return false;
     reach=false;
     remember(record+='/silk');showSilk();return true
   }
   let rig,actor,screen,cloth,bells,shade,age=0,show=0,tension=0,cringe=0;
   let enabled=false,record='',gap=1e3,stepping=false,air=false,quiet=0;
   let speech=0,watching=false,call=false,hello=false,cue=0,bow=0,act='',leave=0;
   function build(){
     const dark=0x371e1b,red=0x8e2b22,lacquer=0xc13d23,brass=0xd39242,cream=0xefd08c,ink=0x203533;
     const fine=new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.5});
     const make=makeGardenModeler(T,fine);
     const lantern=new T.MeshBasicMaterial({color:0xffac44});
     const glow=new T.SphereGeometry(1,18,14).scale(.154,.208,.154);
     rig=makeGardenPapercut(T);
     cloth=new T.MeshBasicMaterial({map:rig.tex,side:T.DoubleSide,toneMapped:false});
     screen=new T.Mesh(new T.PlaneGeometry(3.67,1.835),cloth);
     screen.name='纸马与渡船 · 纱幕';screen.position.set(0,1.621,0);
     cabinet.add(screen);
     // Red lacquer folding frame and travel chest, freestanding iron feet.
     make(cabinet,({add,box,post,orb})=>{
       box(ink,0,.363,0,3.72,.692,.075);
       for(const y of [.058,.661,2.579]){
         box(dark,0,y,0,4.12,.126,.149);
         box(red,0,y,.082,4.16,.082,.024);
         for(const sign of [-1,1])box(brass,0,y+sign*.045,.094,4.16,.009,.022)
       }
       for(let k=-16;k<=16;k++){
         const x=.106*k;
         box(k%2?ink:0x1e292a,x,.38,.041,.096,.448,.016);
         orb(brass,x,.654,.106,.016);
         const y=2.693+.018*cos(k*.3);
         box(k%2?red:dark,x,y,0,.098,.111,.214);
         orb(k%2?red:brass,x,y,.11,.041,.042,.02);
         if(k%4===0){
           box(brass,x,.388,.067,.108,.108,.018,PI/4);
           orb(red,x,.388,.088,.052,.052,.015);orb(cream,x,.388,.102,.017)
         }
       }
       for(const side of [-1,1]){
         const x=1.918*side;
         box(dark,x,.073,0,.24,.146,1.01);
         box(red,x,.195,0,.179,.11,.548);
         post(red,x,1.503,0,.082,.085,2.71);
         for(const y of [.155,.22,.604,.69,2.553,2.629,2.86])post(brass,x,y,0,.094,.094,.031);
         post(dark,x,2.962,0,.031,.094,.136);orb(brass,x,3.04,0,.042,.076,.042);
         box(red,side*2.143,2.793,0,.913,.085,.092,.143*side);
         box(brass,side*2.4,2.861,0,.58,.041,.063,.177*side);
         for(let j=0;j<3;j++){
           const cx=side*(2.49-j*.085);
           orb(brass,cx,2.92-.021*j,0,.06,.06,.051);
           orb(red,cx,2.929-.021*j,.047,.038)
         }
         for(const v of [-1,1]){
           box(brass,x,.116,v*.411,.246,.07,.06);
           box(dark,x,.321,v*.193,.083,.531,.056);
           add(new T.BoxGeometry(.061,.579,.061),red,x,.306,v*.234,.786*v);
           box(brass,x,.226,v*.193,.087,.041,.06);
         }
         box(red,1.84*side,1.618,0,.054,1.922,.11);
         for(let i=0;i<12;i++){
           const y=.798+i*.153;
           box(brass,x,y,0,.179,.014,.169);
           orb(brass,x,y+.073,.075,.025,.025,.019)
         }
       }
       const u=-1.134;
       box(red,u,.28,.356,1.04,.547,.58);
       for(const y of [.057,.414,.528])box(dark,u,y,.356,1.055,.044,.594);
       for(const n of [-1,1]){
         box(brass,u+.394*n,.285,.356,.039,.558,.606);
         box(dark,u+.48*n,.298,.656,.057,.429,.018)
       }
       orb(brass,u,.373,.661,.082,.082,.014);box(dark,u,.356,.679,.036,.072,.03);
       box(cream,u-.23,.571,.406,.42,.031,.266);
       box(ink,u-.27,.589,.403,.39,.013,.234);
       for(let k=0;k<2;k++)
         add(new T.CylinderGeometry(.012,.02,.43,12),brass,u+.19,.578,.414-k*.037,0,k*.34,PI/2);
     });
     bells=[-1,1].map(sign=>{
       const head=new T.Group();cabinet.add(head);head.position.set(2.374*sign,2.831,0);
       const lamp=new T.Mesh(glow,lantern);head.add(lamp);lamp.position.y=-.424;
       make(head,({add,box,post,orb})=>{
         post(dark,0,-.12,0,.008,.01,.24);
         for(const y of [-.229,-.619]){
           post(red,0,y,0,.091,.092,.039);post(brass,0,y-.025,0,.078,.078,.013)
         }
         for(let i=0;i<6;i++)
           add(new T.TorusGeometry(.155,.0041,4,26).scale(1,1.367,1),red,0,-.424,0,0,PI*i/6);
         orb(brass,0,-.686,0,.033);post(lacquer,0,-.791,0,.02,.04,.19);
         for(let i=-1;i<2;i++)box(red,i*.02,-.898,0,.012,.148,.018,-i*.084)
       });
       return head
     });
     token=rosette(T,cabinet);token.position.set(-1.184,.679,.516);
     token.rotation.set(-.37,.14,.083);token.scale.setScalar(1.56);
     showSilk();
     actor=field.visitor('guan');
     const {g}=actor;root.add(g);
     g.visible=true;g.position.set(performer.x,nav.floor(performer.x,performer.z),performer.z);
     shade=field.shadow(root,performer.x,performer.z,.78,.64);
     shade.position.y=g.position.y+.015;
     g.userData.storyHold=(sign,{wrist})=>{
       const beat=sign*.16*sin(age*3.31)+.073*tension;
       hand.set(sign*.151-.135,1.132+beat,.412);
       if(cringe)hand.y+=cringe*.251;
       wrist.lerp(hand,.948)
     };
     for(const [palm,foal] of [[actor.leftHand,true],[actor.rightHand,false]])if(palm){
       const wand=make(cabinet,({add})=>add(new T.CylinderGeometry(.005,.011,1,7),0x9f5d25,0,0,0));
       wand.name=foal?'小马 · 挑杆':'母马 · 挑杆';
       rods.push({palm,wand,foal})
     }
   }
   // Behind the booth both bamboo rods need to follow the actual palms
   // and the last painted cel, even on a device refreshing it at 12 Hz.
   function hold(){
     if(!paint||!rods.length)return;
     for(const {palm,wand,foal} of rods){
       const u=foal?paint.x-12:855-6*paint.meet;
       const v=foal?231-paint.raise:214;
       cabinet.worldToLocal(palm.getWorldPosition(handle));
       tip.set((u/1024-.5)*3.67,1.621+(.5-v/512)*1.835,foal?-.079:-.114);
       wand.position.lerpVectors(handle,tip,.5);
       tip.sub(handle);wand.scale.y=tip.length()+.088;
       wand.quaternion.setFromUnitVectors(up,tip.normalize())
     }
   }
   function rewind(){
     curtain.begin();reach=watching=stepping=air=call=hello=false;
     act='';quiet=speech=cue=bow=leave=0
   }
   function reset(open,saved,force){
     if(!force&&enabled===open&&(saved||'')===record)return;
     record=saved||'';enabled=open;gap=1e3;root.visible=false;
     rewind();showSilk();age=show=tension=cringe=0;paint=null
   }
   function canSee(p,yaw){
     if(gap>15||gap<.01)return false;
     const side=(p.x-X)*S+(p.z-Z)*C;
     if(abs(side)<min(1,gap*.42))return false;
     if(cos(yaw-atan2(X-p.x,p.z-Z))<.7)return false;
     const face=side<0?-.09:.09;
     a.set(p.x,p.y+1.37,p.z);b.set(X+S*face,floor+1.57,Z+C*face);
     const n=a.distanceTo(b)-.04;
     return nav.cameraReach(a,b)>=n&&streets.reach(a,b)>=n
   }
   function line(words,span,say){
     say(words,span);speech=span;
     if(words.startsWith('关九'))bow=span
   }
   function tick(dt,p,yaw,time,info,say){
     if(!enabled)return;
     gap=hypot(p.x-X,p.z-Z);
     const step=stepping;stepping=false;
     const jump=info.air&&!air;air=info.air;
     if(gap>53){
       if(root.visible){rewind();root.visible=false}
       return
     }
     if(!rig)build();
     root.visible=true;
     age+=dt;show-=dt;
     const shot=info.shot&&gap<14;
     if(gap>14){
       if(!leave)rewind();
       leave=1
     }else leave=0;
     const visible=gap<15&&canSee(p,yaw);
     watching=visible&&!info.busy&&gap<=8.66&&gap>=.65;
     const q=curtain.tick(dt,{near:gap>=1.18,watching,jump,hoof:info.ride,step,shot});
     const panic=curtain.panic;
     quiet=watching&&!panic?quiet+dt:0;
     bow=max(0,bow-dt);speech=max(0,speech-dt);
     const clap=extra=>ear.play('boardBeat',performer,p,yaw,time,extra);
     if(!call&&visible&&!info.busy&&gap<13.9&&!panic){
       call=true;clap({pair:true})
     }
     if(q.beat){clap({count:q.beat});tension=1}
     if(q.launch||q.land){clap({pair:true,landing:!!q.land});tension=1}
     if(q.cross){clap({sail:q.cross==='skiff',pair:q.cross!=='skiff'})}
     if(q.done){
       act=q.done;cue=0;
       const final=!record?act:act==='ride'&&!footnote(record)?
         record.split('/')[0]+'/ride'+(kept(record)?'/silk':''):record;
       if(final!==record){remember(record=final);showSilk()}
     }
     const front=(p.x-X)*S+(p.z-Z)*C;
     reach=!!(watching&&token.visible&&!panic&&front>.28&&gap<=4.51&&!info.air);
     if(watching&&!panic&&!speech&&!info.talking&&quiet>.18){
       if(!hello&&!act){
         hello=true;
         line(info.ride?'关九|嚯，哪儿请来的真马！踩两步，给我打个板！':
           '关九|帮个忙，拿靴子给这匹小马配两声蹄子！',3.15,say)
       }else if(act&&cue<3){
         const first=act==='ride',flew=act==='fly';
         const text=cue===0?
           first?'关九|小顺子！当年你说要骑一匹真的来看戏。':'关九|小顺子？打小你就见不得这俩隔着河。':
           cue===1?
           first?'顺子|枣红，给关师傅瞧瞧，你俩像不像？':flew?'顺子|那条船太慢了。今儿个让它自己跳。':
           '顺子|我总怕船还没来，它娘就走了。':
           first?(kept(record)?'关九|像。连绒花儿都是我扎的，能不像吗？':
               '关九|像。差一朵花儿，戏箱上有，给它别上！'):'关九|放心。只要我还撑得起这块布，她就等着。';
         line(text,cue===0?3.52:cue===1?3.35:4.21,say);cue++;
         if(first&&cue===3)ear.play('neigh',p,p,yaw,time)
       }
     }
     tension*=exp(-dt*6);
     cringe+=((panic>.21?1:0)-cringe)*(1-exp(-dt*12));
     if(gap>21&&show>0)return;
     const t=age;
     if(show<=0){
       show=gap<9?1/22:gap<18?1/12:gap<31?1/5:.67;
       if(gap>18&&!watching)show+=.01;
       paint=curtain.pose(t);rig.frame(t,paint);
       cloth.color.setScalar(.956+.024*sin(7*t)+.03*sin(t*4.2)+.056*tension)
     }
     actor.g.rotation.y=angle-1.09+.09*sin(t*1.38)+.34*(bow>0);
     actor.pose({time:t,dt,phase:0,speed:0,lower:.041+cringe*.56,
       look:.108+.174*cringe+.071*sin(t*1.68),speak:bow>0?.55+.41*sin(t*13):0});
     hold();
     for(let i=0;i<2;i++)bells[i].rotation.z=.05*sin(t*2.2+i)+.033*sin(t*4.2+i)+.021*tension
   }
   return {reset,tick,take,
     get gift(){return reach},
     place(){if(enabled)for(const w of walls)streets.place(w)},
     step(){if(enabled&&gap<10)stepping=true},
     get sites(){return enabled?[site]:empty},
     get lowered(){return watching&&gap<8.4&&!curtain.panic},
     hint(mobile){
       if(!watching||curtain.panic||gap>8.4)return '';
       if(gap<1.65)return '退两步，看看整张幕';
       if(reach)return mobile?'点「取绒花」送给枣红':'U 取下戏箱上的绒花，送给枣红';
       if(token.visible&&(act||curtain.stage==='done'))return '走近幕前　·　戏箱上有朵绒花';
       if(curtain.stage==='bank'&&!act)return mobile?'走几步替它打板　·　也能点「跳跃」':'走几步替它打板　·　或按空格让它跳';
       return ''
     },
     status:()=>enabled?{...curtain.status(),gap,watching,act,cue,gift:reach,silk:worn?.visible||false}:null}
 }
 return {scene,create,site,page}
})();
