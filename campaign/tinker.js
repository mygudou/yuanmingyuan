// 铜匠从南岸茶炉出发，沿河堤过墙门，再从东边绕进柳荫。
// Only distance along this walk enters the save. A journey out and a
// journey home share a road, a person, and one mended or chipped bowl.
const GardenTinker=(()=>{
 const {sin,cos,PI,min,max,hypot,atan2,abs,exp}=Math;
 const clamp=(n,l,h)=>min(h,max(l,n));
 const norm=a=>atan2(sin(a),cos(a));
 const turn=(a,b)=>atan2(b.x-a.x,b.z-a.z);
 const gap=(p,q)=>hypot(p.x-q.x,p.z-q.z);
 const angle=-.83*PI,c=cos(angle),s=sin(angle);
 const stool=(x,z)=>[1458+c*x+s*z,836.75+c*z-s*x];
 const bridge=(x,z)=>[747+c*x+s*z,1166.6+c*z-s*x];
 const route=[
   stool(.105,.048),stool(.13,-.397),stool(1.43,-.397),[1455.2,837.54],
   [1426,842],[1410,838],[1402,836],[1394,836],[1390,835],[1374,836],[1373,836],[1357,844],
   [1325,843],[1321,842],[1319,840],[1311,838],[1295,829],[1279,830],[1271,831],[1239,837],
   [1223,833],[1215,831],[1211,830],[1203,830],[1199,830],[1195,831],[1179,843],[1171,850],
   [1167,853],[1166,869],[1166,873],[1166,875],[1134,907],[1102,920],[1086,920],[1082,921],
   [1080,921],[1072,929],[1070,933],[1070,941],[1070,945],[1054,977],[1051,1009],[1035,1020],
   [1019,1020],[1011,1020],[1009,1019],[977,1038],[961,1038],[959,1039],[956,1071],[956,1103],
   [956,1119],[956,1127],[955,1129],[939,1145],[907,1148],[875,1148],[867,1148],[835,1149],
   [803,1149],[771,1149],[755,1149],[747,1149],[731,1153],[723,1153],[721,1153],[720,1153],
   [719,1154],[719,1158],[719,1160],[723,1163],[729,1163],
   // Approach from the open end, clear of the horse at the map pin.
   [741.25,1162.01],[744.75,1161.52],[746.96,1161.38],[747.74,1161.92],
   [747.94,1163.52],[747.67,1164.34],bridge(-.634,1.238)
 ].map(([x,z])=>({x,z}));
 const arc=[0];
 for(let j=1;j<route.length;j++)arc.push(arc[j-1]+gap(route[j-1],route[j]));
 const length=Math.ceil(arc[arc.length-1]*100)/100;
 function point(at){
   const d=clamp(at,0,arc[arc.length-1]);
   let lo=1,hi=arc.length-1;
   while(hi>lo){
      const k=(hi+lo)>>1;
      if(arc[k]<d)lo=k+1;else hi=k
   }
   const f=(d-arc[lo-1])/(arc[lo]-arc[lo-1]),a=route[lo-1],b=route[lo];
   return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f}
 }
 // The first six seconds are spent putting away his tools. The two
 // ends of the walk are rounded to centimetres so a resumed save works
 // even when the last bit of the trigonometric functions differs.
 const ready=-6.4,back=length+7.5,done=back+length;
 const away=q=>q?.visit>=0&&q.visit<done;
 const here=q=>q?.visit===length;
 const started=q=>q?.visit!=null;
 const home=q=>q?.visit===done;
 const valid=q=>Number.isFinite(q.visit)&&q.visit>=ready&&q.visit<=done&&q.visited===7&&
     (q.bowl===3||q.bowl===4&&q.visit>length);
 const at=q=>!started(q)||q.visit<0?0:q.visit>=back?done-q.visit:min(q.visit,length);
 const settled=q=>away(q)&&q.visit>=length&&q.visit<back;
 function location(q){
   if(!started(q)||home(q))return null;
   const {x,z}=point(at(q));
   const where=q.visit<0?'南岸灯渡':settled(q)?'东石桥':q.visit<length?'去东石桥的路上':'回茶炉的路上';
   return {name:'背着工具的铜匠',px:x,py:z,garden:where,kind:settled(q)?'看碗':'赴约',
     aliases:['锔碗','找铜匠','修碗','工具袋','铜锤'],tinker:true,
     invitation:settled(q)?'他和陆叔一边一个，正对着那个豁口犯愁。':
       q.visit<length?'他说收了摊就来，这会儿正往东石桥赶。':'一口茶喝完，他又往回走了。'}
 }
 function advance(q,dt,pace){
    if(!started(q)||home(q)||here(q)||!(dt>0))return;
    const a=q.visit;
    if(a<0)q.visit=min(0,a+dt);
    else if(a<length)q.visit=min(length,a+pace*dt);
    else if(a<back)q.visit=min(back,a+dt);
    else q.visit=min(done,a+pace*dt)
 }
 // Changing starting points represents a journey too. Only pass time
 // that the rider could have spent on the road between the two places.
 function passage(q,from,to){
    if(!started(q)||home(q)||here(q))return;
    const span=gap(from,to);
    if(span<180)return;
    const d=q.visit<length?length:done;
    q.visit=min(d,q.visit+span*1.45)
 }
 // The figure goes out of view before the distant, cheaper simulation
 // takes over. The visible steps always use the actor's actual speed.
 function create(T,layer,nav,streets,field){
    let walker=null,ankle=null,dir=angle,alarm=0,wait=0,pace=0,phase=0,said=0,voice=0,met=false;
    let x=0,z=0,y=0,near=false;
    function close(){
       if(walker)walker.root.visible=false;
       near=false;ankle=null;dir=angle;alarm=wait=pace=phase=voice=said=0;met=false
    }
    function equip(){
       const man=field.visitor('tong'),root=new T.Group();
       root.name='应约的铜匠';layer.add(root);root.add(man.g);man.g.visible=true;
       const box=new T.BoxGeometry(1,1,1),shaft=new T.CylinderGeometry(1,1,1,14);
       const copper=new T.MeshLambertMaterial({color:0xd59249,emissive:0x2d1b05});
       const worn=new T.MeshLambertMaterial({color:0x583326}),cloth=new T.MeshLambertMaterial({color:0x244344});
       const cord=new T.MeshLambertMaterial({color:0xcca369});
       const piece=(parent,geo,paint,name,x,y,z,w,h,d)=>{
          const q=new T.Mesh(geo,paint);q.name=name;q.position.set(x,y,z);
          q.scale.set(w,h,d);q.castShadow=q.receiveShadow=true;parent.add(q);return q
       };
       // Tie the tools to the belt. They move with his hip and leave
       // both hands free when he stops to work.
       const bag=new T.Group();bag.name='工具卷';
       (man.costume?.belt||man.g).add(bag);
       bag.position.set(0,man.costume?.belt ? .034 : .976,-.193);
       piece(bag,box,cloth,'包袱',0,0,-.029,.339,.215,.142);
       piece(bag,box,worn,'油皮',0,.028,-.103,.348,.161,.021);
       for(const side of [-1,1]){
          piece(bag,box,cord,'麻绳',side*.103,.004,-.032,.019,.233,.17);
          piece(bag,box,copper,'搭扣',side*.103,.025,-.12,.031,.044,.013);
       }
       const mallet=new T.Group();man.g.add(mallet);mallet.name='桥头铜锤';
       piece(mallet,shaft,worn,'锤柄',0,0,.059,.011,.207,.011).rotation.x=PI/2;
       piece(mallet,shaft,copper,'锤头',0,0,.154,.024,.104,.024);
       mallet.visible=false;
       const strike=new T.Vector3(),rest=new T.Vector3(),target=new T.Vector3();
       let hammer=0,slam=0;
       man.g.userData.storyHold=(k,arm,pole)=>{
          if(!hammer)return;
          const wrist=arm.wrist;
          target.copy(strike);
          if(k<0){
             target.y+=.052+slam*.132;target.z-=.154;
             wrist.lerp(target,hammer);mallet.position.copy(wrist);mallet.rotation.x=-slam*.634
          }else{
             target.set(.174,.931,.322);wrist.lerp(target,hammer)
          }
          pole.lerp(rest.set(.71*k,-.9,-.45),hammer)
       };
       function tap(job,bowl,dt){
          hammer=0;mallet.visible=false;
          if(job?.act!=='patch'||!bowl)return;
          // The shop advances the counter after the visitor in this frame.
          const u=job.age+dt;
          const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
          hammer=ease(u/.32)*(1-ease((u-1.43)/.28));
          slam=(.5-.5*cos((u-.51)*PI*4))**.64;
          if(!hammer)return;
          // Use the same point on the rim as on the copperworker's
          // own counter, even when the two tables stand on different ground.
          bowl.localToWorld(strike.set(.005,.055,.085));man.g.worldToLocal(strike);
          mallet.visible=hammer>.32
       }
       return {root,man,tap}
    }
    function ground(a,b){
       const nx=x+cos(dir)*a+sin(dir)*b,nz=z+cos(dir)*b-sin(dir)*a;
       return clamp(nav.floor(nx,nz,y)-ankle,-.17,.17)
    }
    function tick(p,t,dt,q,frame,job,bowl){
       if(!started(q)||home(q)){if(near)close();return}
       const before=q.visit;
       if(before<0){advance(q,dt,0);if(q.visit<0)return}
       const r=at(q),start=point(r),distance=gap(p,start);
       if(distance>(near?71:58)){
          if(near)close();
          advance(q,dt,1.76+4.65*clamp((distance-71)/42,0,1));
          return
       }
       const returning=q.visit>=back,visit=settled(q);
       const sign=returning?-1:1;
       const next=point(r+.173*sign);
       const bearing=visit?angle+PI:turn(start,next);
       if(!near){
          near=true;dir=r<.06&&!returning?angle:bearing;
          y=nav.floor(start.x,start.z);ankle=y;
          if(!walker)walker=equip()
       }
       const face=norm(turn(start,p)-dir);
       const line=distance<17&&nav.line(start.x,start.z,p.x,p.z,.14,y);
       const readyToTalk=line&&frame.hear&&frame.quiet&&!job;
       const danger=distance<18&&frame.shot||line&&distance<10&&frame.aim&&
           cos(atan2(start.x-p.x,p.z-start.z)-frame.yaw)>.926;
       if(danger)alarm=3.18;else alarm=max(0,alarm-dt);
       voice=max(0,voice-dt);
       const forward=cos(turn(start,p)-bearing)*distance;
       const cross=abs(sin(turn(start,p)-bearing))*distance;
       const blocked=!visit&&line&&forward>-.06&&forward<(frame.ride?2.22:1.36)&&
          cross<(frame.ride?.82:.566);
       wait=blocked?min(5,wait+dt):0;
       const delta=norm(bearing-dir),twist=clamp(delta,-6.2*dt,6.2*dt);
       dir=norm(dir+twist);
       const paceAim=visit||blocked||alarm||abs(delta)>.74?0:1.76;
       pace=clamp(paceAim,pace-dt*7.8,pace+dt*4.79);
       const old=q.visit;
       if(!visit&&pace>0&&abs(delta)<.89){
          const ahead=point(r+sign*pace*dt);
          // A gate or a barricade can change while he is on the way.
          // The first steps are behind his own table inside its static
          // player footprint. Only clear the tent through its open side.
          if(nav.clear(ahead.x,ahead.z,y,.32)&&(r<2.68||streets.free(ahead.x,ahead.z,.3))){
             advance(q,dt,pace)
          }
       }else if(visit)advance(q,dt,0);
       if(home(q)){close();return}
       const pos=point(at(q));
       x=pos.x;z=pos.z;
       y=nav.floor(x,z,y);
       ankle=y+clamp((ankle-y)*exp(-dt*13.5),-.17,.17);
       const {root,man}=walker;
       const step=gap(pos,start),v=step/max(.00001,dt);
       phase=(phase+step/((1.302+.136*clamp((v-.9)/.93,0,1)+.941*clamp((v-1.69)/1.69,0,1)**2)*man.size))%1;
       root.visible=true;root.rotation.y=dir;root.position.set(x,ankle,z);
       walker.tap(visit?job:null,bowl,dt);
       man.pose({time:t,dt,speed:v,phase,turn:clamp(twist/max(.01,dt),-1,1),ground,
          lower:alarm?.42:job?.act==='patch'?.155:visit?.085:0,
          look:visit?.13:line?clamp(face,-1,1)*.51:0,speak:voice>0?.5+.2*sin(14*t):0});
       man.head.rotation.x+=visit?.24:0;
       if(alarm||!readyToTalk||voice>0||distance>7.7)return;
       let text='';
       if(here(q)&&!(said&1)){
          said|=1;text='铜匠|老陆，少一块也能锔。你要是舍不得，咱就不动。'
       }else if(wait>.63&&!(said&2)&&r>3.4){
          said|=2;text='铜匠|劳驾，借个道儿。包里是锤子，蹭着疼。'
       }else if(!visit&&old!==q.visit&&r>18&&r<length-18&&!met){
          met=true;text=returning?'铜匠|炉上还坐着水。我得回去看看。':'铜匠|我去瞧瞧那只碗。你也往东石桥去？'
       }
       if(text){voice=3.87;return {line:text}}
    }
    function status(q){
       if(!started(q))return null;
       const p=point(at(q));
       return {...p,visible:near,y,dir,alarm,wait,phase,pace,there:here(q),home:home(q),
          pending:q.visit<0,back:q.visit>length,position:at(q),length}
    }
    return {close,tick,status,speak:()=>{voice=4.9}}
 }
 return {ready,length,back,done,at,point,valid,away,here,settled,started,home,advance,passage,location,create}
})();
