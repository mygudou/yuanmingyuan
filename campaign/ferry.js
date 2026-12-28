// On a quiet bank U borrows the skiff. This is not a chapter transition.
// No mission state, checkpoint coordinates or campaign tickets live here.
function makeGardenFerry(T,engine,nav,streets,sound,options,king,leave,wing){
 const {sin,cos,atan2,hypot,exp,PI,abs,min,max}=Math;
 const norm=a=>atan2(sin(a),cos(a)),cap=v=>max(0,min(1,v));
 const smooth=v=>cap(v)**2*(3-2*cap(v));
 const {scene,cam}=engine,{piers,island}=GardenWaters;
 const lake=new T.Group();scene.add(lake);lake.visible=false;lake.name='福海 · 灯船';lake.userData.noSnow=true;
 const point=()=>new T.Vector3(),start=point(),target=point(),view=point(),far=point(),dock=point(),deck=point(),axis=point();
 const quietView=matchMedia('(prefers-reduced-motion: reduce)');
 let fromShore,spare,amber,wash,flow,sail,lamps,ship,man,face,walker,plank,berth=null,ashore=null,seat=null,transition=null;
 let record='',lit=false,slipped=-10,casting=null,hold=0,frame=0,ripple=false,marked=false;
 let active=false,away=false,time=0,look=0,dip=0,manual=0,next=0,grip=0,home=null;
 let turn=0,stroke=0,pace=0,follow=0;
 let company=null,kin=null,pan=0,faces=0,slant=0,hideKnot=false,bird=false;
 const landingFor=(q,record)=>!!(record&&q&&q.i>=0&&q.i<=2);
 function alongside(){
   return kin||(kin=makeBoatKin(T,lake,options,man))
 }
 const distance=(p,q)=>hypot(p.x-q.x,p.z-q.z);
 function build(){
   if(ship)return;
   flow=J8A(engine.top,nav,engine.plan.kuoran.canal);
   sail=GardenWaters.crossing(flow,nav,streets);
   ship=iz(T,{seed:119,level:2});ship.name='灯船 · 看岸';lake.add(ship);
   man=za({...rV(1,2),job:'row',level:2});man.g.position.set(...ship.userData.deck.boatman);
   ship.add(man.g);face=fitPlayer(T,man.head,'s');
   walker=za({...rV(1,2),level:2});fitPlayer(T,walker.head,'s');
   lake.add(walker.g);walker.g.visible=false;
   const wood=new T.MeshLambertMaterial({color:0x996539});
   const edge=new T.MeshLambertMaterial({color:0x533526});
   const slat=new T.MeshLambertMaterial({color:0xc19257});
   const box=new T.BoxGeometry(1,1,1);
   function bar(parent,m,x,y,z,a,b,c){
     const o=new T.Mesh(box,m);
     o.position.set(x,y,z);o.scale.set(a,b,c);
     o.receiveShadow=true;parent.add(o);return o
   }
   plank=new T.Group();plank.name='上船的跳板';lake.add(plank);
   for(let i=-1;i<=1;i++)bar(plank,wood,i*.263,-.055,0,.255,.107,1);
   for(let i=-1;i<=1;i+=2)bar(plank,edge,i*.386,.035,0,.042,.091,1);
   for(let i=0;i<8;i++)bar(plank,slat,0,.02,(i-3.5)*.119,.72,.041,.013);
   // A wind shield, brass caps and four red ribs fixed to the rear
   // post. Let the same lamp light the oarsman's sleeve and wet boards.
   const hot=new T.MeshBasicMaterial({color:0xffc767,toneMapped:false});
   const trim=new T.MeshLambertMaterial({color:0x9f3621});
   spare=new T.Group();ship.add(spare);
   bar(ship,edge,.703,1.912,-1.39,.049,.314,.05);
   bar(spare,hot,.703,1.689,-1.39,.182,.246,.167);
   for(const i of [-1,1]){
     bar(spare,trim,.703,1.689+i*.127,-1.39,.211,.031,.195);
     for(const j of [-1,1])bar(spare,edge,.703+i*.089,1.689,-1.39+j*.082,.019,.253,.014)
   }
   amber=new T.PointLight(0xffaf5e,2.18,4.5,1.78);amber.position.set(.54,1.46,-1.68);
   ship.add(amber);
   wash=makeGardenWash(T,lake);
   lamps=makeGardenLights(T,lake,piers)
 }
 function settle(q,v){
   dock.set(q.x,nav.floor(q.x,q.z)+.071,q.z);
   const dx=q.x-v.x,dz=q.z-v.z;
   const x=dx*cos(v.a)-dz*sin(v.a),z=dx*sin(v.a)+dz*cos(v.a);
   // Closest point on the gunwale. At a pier approach from the stern.
   const r=max(1,abs(x)/.76,abs(z)/3.09);
   deck.set(v.x+dx/r,AgA+.454,v.z+dz/r);
   plank.position.lerpVectors(dock,deck,.5);
   plank.scale.z=dock.distanceTo(deck)+.29;plank.lookAt(deck);
   plank.visible=true
 }
 function hull(q,t,lean=0){
   spare.visible=!lit||!!casting||record==='LQ'||record==='QLQ';
   amber.intensity=spare.visible?2.18:.43;
   ship.visible=true;amber.visible=active||Math.hypot(cam.position.x-q.x,cam.position.z-q.z)<34;
   const sway=options.bob===0?.24:1;
   ship.position.set(q.x,AgA+.018*sin(2.17*t),q.z);
   ship.rotation.set(.011*sway*sin(1.73*t),q.a,lean+.012*sway*cos(2.6*t),'YXZ')
 }
 function which(p){
   let near=null,d=126;
   if(ashore){d=distance(p,ashore);if(d<126)near=ashore;else d=126}
   for(const q of piers){
     const next=distance(p,q);
     if(next<d-(near===ashore?2:0)){d=next;near=q}
   }
   return near
 }
 function watch(p,t,display,wick,family,listen,delta=.016){
   record=wick||'';lit=record.includes('L');
   if(active)return;
   if(!display||p.x<994||p.x>1815||p.z<197||p.z>967){
     lake.visible=false;berth=null;return
   }
   const q=which(p);
   const near=abs(p.x-1443)<142&&p.z>=482&&p.z<=934;
   if(!near&&!q){lake.visible=false;berth=null;return}
   build();lake.visible=true;lamps.tick(t,p,cam,lit);
   if(berth!==q&&q)settle(q,{x:q.u,z:q.v,a:q.a});
   berth=q;plank.visible=ship.visible=!!q;
   man.g.visible=walker.g.visible=false;
   if(q)hull({x:q.u,z:q.v,a:q.a},t);
   if(landingFor(q,family))alongside().tick(GardenOars.slip(q.i),t,delta,p,listen,false,family);
   else kin?.hide()
 }
 function here(p,r=3.25){
   return !active&&berth&&distance(p,berth)<=r&&
     nav.line(p.x,p.z,berth.x,berth.z,.27,p.y)&&streets.free(berth.x,berth.z,.39)?berth:null
 }
 function sites(p){
   if(away){
     return ashore&&ashore.i!==1?[ashore,...(island(p.x,p.z)?[piers[1]]:[])]:[piers[1]]
   }
   return [...(ashore?.i===-1?[ashore]:[]),...piers.filter(q=>q.i!==1)]
 }
 function releaseCourt(){
   if(!home)return;
   home.add(king.root);home=null
 }
 function close(){
   releaseCourt();
   active=away=lake.visible=false;
   company=null;kin?.hide();bird=false;slant=faces=pan=0;
   seat=ashore=transition=berth=null;record='';lit=false;slipped=-10;casting=null;hold=frame=0;ripple=marked=false;wash?.reset()
 }
 function begin(p,q,royal,family,skips){
   if(!flow.clear(q.u,q.v,q.a))return false;
   const v=sail.place(q);
   company=!royal&&landingFor(q,family)?makeAnswerBoat(family,sail,flow,q,sound,skips):null;
   bird=hideKnot=false;slant=faces=pan=0;if(!company)kin?.hide();
   wash.reset();fromShore=q;seat=q;active=lake.visible=true;time=manual=look=dip=pace=stroke=next=grip=0;
   turn=v.a;follow=0;
   if(royal){
     home=king.root.parent;
     ship.add(king.root);
     king.root.visible=true;
     king.root.position.set(...ship.userData.deck.passenger);king.root.rotation.set(0,PI-.23,0)
   }
   start.set(p.x,p.y,p.z);
   settle(q,v);
   transition={back:false,age:0};sound.play('rustle');
   return true
 }
 function opportunity(){
   return !!(active&&!transition&&!lit&&distance(lamps.seventh,sail.pos)<13.8)
 }
 function press(code,t){
   if(transition)return '';
   if(code==='KeyY'&&highLine()){
     bird=!bird;manual=look=dip=faces=0;return ''
   }
   if(code==='KeyV'){
     if(bird){bird=false;return ''}
     if(seeingKnot()){hideKnot=true;return ''}
     if(company?.joining&&!opportunity()&&!casting&&!marked){
       const w=company.q,q=sail.pos;
       const side=(q.x-w.x)*cos(w.a)-(q.z-w.z)*sin(w.a);
       faces=faces?0:side<0?-1:1;manual=look=dip=0
     }
     return ''
   }
   if(code==='KeyU'||code==='KeyX'||code==='KeyE')bird=false;
   if(company?.press(code)){manual=look=0;return ''}
   if(code==='KeyU'){
     if(opportunity()){
       // Let the boat run up to the float. Don't fling a lantern
       // down the whole channel if the player noticed the cue early.
       casting={at:t,gap:distance(lamps.seventh,sail.pos),guided:!!(sail.lit||sail.back||company?.joining)};
       record=record==='Q'?'QL':'L';lit=true;
       leave(record);sound.play('rustle');
       return ''
     }
     const q=sail.land();
     if(!q)return '这儿落不了脚　·　顺着岸再找找';
     seat=q;settle(q,sail.pos);start.copy(dock);
     transition={back:true,age:0};sound.play('rustle');
     return ''
   }
   if(code==='KeyX'){
     if(!sail.canReturn()&&!sail.back)return '还在渡口边上';
     const reverse=sail.reverse();manual=look=0;
     return reverse?'沿刚才的水路回去　·　随时能接桨':'桨交给你了'
   }
   if(code==='KeyE'){
     if(!sail.lit&&!sail.heading())return '南岸到蓬岛，两边的灯交错亮着';
     const lit=sail.lights();manual=look=0;
     return lit?'跟灯走　·　拨桨可改道':'自己掌舵'
   }
   return ''
 }
 function walkIn(q,t,dt){
   const go=transition;
   walker.g.visible=!!go;man.g.visible=!go;
   if(!go){plank.visible=false;return}
   const a=go.back?1-smooth(go.age/.92):smooth(go.age/1.32);
   target.set(...ship.userData.deck.boatman);ship.localToWorld(target);
   const v=walker.g.position;
   if(a<.26){
     axis.subVectors(dock,start);
     v.lerpVectors(start,dock,a/.26)
   }else if(a<.79){
     axis.subVectors(deck,dock);
     v.lerpVectors(dock,deck,(a-.26)/.53)
   }else{
     axis.subVectors(target,deck);
     v.lerpVectors(deck,target,(a-.79)/.21)
   }
   if(go.back)axis.negate();
   v.y+=.043*abs(sin(a*PI*9));
   walker.g.rotation.y=axis.lengthSq()<.0001?q.a:atan2(axis.x,axis.z);
   walker.pose({time:t,dt,phase:go.age*10.7,speed:2.22,look:0})
 }
 function dipLamp(dt,t,q,manualStroke){
   if(casting){
     const gap=distance(lamps.seventh,q);
     if(manualStroke)casting.guided=false;
     if(gap<6.65||gap>casting.gap+.016||t-casting.at>1.65||abs(q.speed)<.46){
       const at=ship.localToWorld(point().set(.703,1.689,-1.39));
       const to=lamps.seventh;
       const direction=Math.sign((to.x-q.x)*cos(q.a)-(to.z-q.z)*sin(q.a))||1;
       lamps.launch(t,{x:at.x,y:at.y,z:at.z,dx:cos(q.a)*1.53*direction,dz:-sin(q.a)*1.53*direction});
       slipped=t;ripple=true;hold=casting.guided?1:0;casting=null;spare.visible=false
     }else casting.gap=gap
   }
   if(manualStroke||!sail.lit&&!sail.back&&!company?.joining)hold=0;
   const age=t-slipped;
   if(ripple&&age>.55){
     ripple=false;
     const side=(lamps.seventh.x-q.x)*cos(turn)-(lamps.seventh.z-q.z)*sin(turn);
     sound.play('drip',(sail.back?1:-1)*max(-.85,min(.85,side*.18)))
   }
   marked=age>.61&&age<3.85;
   frame=manual||options.bob===0||quietView.matches?0:smooth(age/1.02)*smooth((4.11-age)/1.56);
   if(age>=3.67)hold=0;
   return max(.1,1-.9*hold*smooth((age+.05)/.719)*smooth((3.67-age)/1.27))
 }
 // Y on the quay sends the braid, Y underway follows the bird.
 // Never interrupt a course change, take a saved view or delay a landing.
 function highLine(){
   if(!company?.joining||seat?.i!==0||transition||opportunity()||casting||marked||sail.back||sail.lit)return null;
   const k=wing?.();
   return k&&k.line>=142&&distance(sail.pos,k)<(bird?76:67)?k:null
 }
 function seeingKnot(){
   const knot=company?.thread;
   return !hideKnot&&knot?.kept&&knot.age>.213&&knot.age<5.462&&!company.joining&&
     !transition&&!manual&&!sail.back&&!sail.lit&&!casting&&!marked&&
     !quietView.matches&&options.bob!==0
 }
 function lens(dt,q){
   // Mouse and right thumb can still look around. Oar strokes don't
   // move the horizon. When returning, follow over the opposite end.
   manual=max(0,manual-dt);
   if(!manual){look*=exp(-dt*1.85);dip*=exp(-dt*1.42)}
   follow+=(Number(sail.back||!!company?.catching)-follow)*(1-exp(-dt*2));
   turn+=norm(q.a-turn)*(1-exp(-dt*6));
   let a=turn+follow*PI+look;
   const narrow=cap((.92-cam.aspect)/.5);
   const w=transition?1-cap(transition.age/1.32):0;
   // V deliberately changes the shot. A turn at the helm, the float
   // or the slip gives the deck back immediately. No field-view option
   // is written by the cut. Keep the shore horizon level.
   if(bird){
      const k=highLine();
      if(k){
         // Look past the actual moving bridle, keeping some lake and
         // the distant bank below the streamers even on a narrow phone.
         const reach=4.39+narrow*3.32;
         const side=cap((k.x-q.x+3)/55)*.68-.17;
         cam.position.set(k.x-side*reach,k.y-reach*.082,k.z+reach);
         target.set(k.x,k.y-reach*(.098+narrow*.058),k.z);
         cam.lookAt(target);
         cam.userData.lens=cam.fov=43+narrow*14;
         cam.updateProjectionMatrix();cam.updateMatrixWorld(true);return
      }
      bird=false
   }
   if(seeingKnot()&&kin?.showKnot(target,far,narrow)){
      if(nav.cameraReach(target,far)>=target.distanceTo(far)-.16){
         cam.position.copy(far);cam.lookAt(target);
         cam.userData.lens=cam.fov=39+narrow*8;
         cam.updateProjectionMatrix();cam.updateMatrixWorld(true);return
      }
      hideKnot=true
   }
   if(!company?.joining||transition||opportunity()||casting||marked)faces=0;
   if(faces){
      const w=company.q;
      const h=.36+narrow*1.44;
      const side=faces*(5.96-narrow*1.52),nose=2.29+narrow*.96;
      target.set(w.x+sin(w.a)*h,.322,w.z+cos(w.a)*h);
      far.set(w.x+cos(w.a)*side+sin(w.a)*nose,.856+narrow*.39,w.z-sin(w.a)*side+cos(w.a)*nose);
      const reach=nav.cameraReach(target,far);
      if(reach>far.distanceTo(target)-.32){
        cam.position.copy(far);cam.lookAt(target);
        cam.userData.lens=cam.fov=41+narrow*14;
        cam.updateProjectionMatrix();cam.updateMatrixWorld(true);return
      }
      faces=0
   }
   const two=!!(company?.face&&!manual&&!sail.back&&!transition&&quietView.matches===false&&options.bob!==0);
   pan+=(Number(two)-pan)*(1-exp(-dt*(manual?5.7:1.79)));
   // On a tall screen the boats share depth as well as width. Look
   // diagonally along the gap, including on the last bend where the
   // stern of the leading boat falls a little behind. Never orbit when
   // the player moves the lens or needs to reach the float.
   let want=0;
   if(two){
     const dx=company.q.x-q.x,dz=company.q.z-q.z;
     const delta=atan2(dx*cos(a)-dz*sin(a),dx*sin(a)+dz*cos(a));
     const large=smooth((abs(delta)-.75)/1.22);
     want=delta*(.29*large+narrow*(.61-.18*large))*(1-.92*frame)
   }
   slant+=(want-slant)*(1-exp(-dt*(manual?6.1:3.74)));
   if(abs(slant)>.0001)a+=slant;
   const radius=8.24+narrow*3.35+frame*(1.52+narrow*1.83)+pan*(1.1+narrow*4.45);
   target.set(q.x,.25,q.z);
   far.set(q.x-sin(a)*radius,2.89+narrow*.87+dip+w*1.31,q.z-cos(a)*radius);
   far.y+=frame*(1.74+1.36*narrow)+pan*(.83+2.78*narrow);
   const length=far.distanceTo(target),allowed=nav.cameraReach(target,far);
   view.lerpVectors(target,far,max(.34,min(1,(allowed-.27)/length)));
   cam.position.copy(view);
   target.set(q.x+sin(a)*1.52,.18-dip*.42+narrow*.14,q.z+cos(a)*1.52);
   if(frame){
     const to=lamps.seventh,r=frame*(.32+.164*narrow)*min(1,6.8/max(1,distance(q,to)));
     target.x+=(to.x-target.x)*r;target.z+=(to.z-target.z)*r;
     target.y-=(.69+.38*narrow)*frame
   }
   // Share the frame with the other bow, except while the player
   // looks around. Don't swing the horizon around after an interruption.
   if(pan>.001&&company){
     const w=company.q,x=w.x-q.x,z=w.z-q.z;
     const ahead=x*sin(a)+z*cos(a);
     const depth=hypot(view.x-q.x,view.z-q.z);
     const share=min(.58,(depth+1.52)/(depth*2+max(-3,ahead)+2.5));
     const side=(x*cos(a)-z*sin(a))*share;
     const limit=(depth-.92)*.45*cam.aspect;
     const width=max(-limit,min(limit,side))*pan*(1-.86*frame);
     target.x+=cos(a)*width;target.z-=sin(a)*width
   }
   cam.lookAt(target);
   cam.userData.lens=cam.fov=53+narrow*7;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 }
 function row(dt,t,p,held){
   time+=dt;
   const down=(code,alt)=>+(held(code)||held(alt));
   let info='',tempo=1;
   if(transition){
     transition.age+=dt;
     if(transition.age>=(transition.back?.92:1.32)){
       if(transition.back){
         releaseCourt();active=false;ashore=berth=seat;company=null;pan=0;
         away=island(seat.x,seat.z)||seat.i===-1;
         if(seat.i>=0&&seat.i!==1)away=false;
         wash.reset();transition=null;time=0;walker.g.visible=false;
         return {landing:seat}
       }
       transition=null
     }
   }else{
     const helm=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
     const fast=held('KeyQ')||held('ShiftLeft')||held('ShiftRight');
     const thrust=down('KeyS','ArrowDown')?-1:held('KeyQ')||down('KeyW','ArrowUp')?1:0;
     if(thrust||helm){hideKnot=true;bird=false}
     tempo=dipLamp(dt,t,sail.pos,thrust||helm);
     info=company?company.move(dt,tempo,thrust,helm,fast):sail.row(dt*tempo,thrust,helm,fast)
   }
   const q=sail.pos;
   hull(q,t,q.lean);
   if(company){
     company.tick(dt,lit&&!casting,!!casting,!!transition);
     alongside().tick(company.q,t,dt,q,company,true)
   }
   if(home)king.pose({mount:0,ride:false,time:t,move:0,down:.16});
   p.x=q.x;p.z=q.z;p.y=ship.position.y+.36;p.dir=PI-q.a;
   const effort=abs(q.speed)*tempo;
   pace+=(min(5.9,effort)-pace)*(1-exp(-dt*3.1));
   stroke+=dt*(1.18+.29*pace);
   walkIn(q,t,dt);
   if(!transition){
     wash.tick(q,time,tempo);
     p1A(ship,q.x,q.z,q.a+(q.speed<0?PI:0),pace,t);
     man.pose({time:stroke*.76,dt,phase:0,speed:0,look:q.rate});
     const glance=sin(PI*cap((t-slipped)/2.62));
     man.head.rotation.y+=-.36*look+.19*q.rate+.71*glance;
     man.g.rotation.z=-.17*glance;
     if(t>grip){
       grip=t+.109;
       face.act({t,blink:max(0,cos(2.18*t)*35-34),open:.056+.068*pace/4,worry:.14,look:q.rate+.11*sin(t*1.54)})
     }
     if(t>next&&pace>.48){
       sound.play('oar',.3*sin(t*.78));next=t+1.63-.115*pace
     }
   }
   lens(dt,q);lamps.tick(t,q,cam,lit&&!casting);
   return {info}
 }
 function glance(x,y){
   hideKnot=true;bird=false;faces=0;manual=2.56;
   look=norm(look-max(-190,min(190,x))*.004);
   dip=max(-1.96,min(3.07,dip+max(-145,min(145,y))*.011))
 }
 function hud(mobile,auto){
   const v=sail.pos,to=company?.destination||sail.to,shore=!transition&&sail.berth(),lit=sail.lit,back=sail.back;
   const hand=[];
   const canLight=opportunity();
   if(canLight)hand.push(['KeyU','放灯']);
   if(shore)hand.push(['KeyU','上岸']);
   if(!transition&&!back&&!company?.joining&&!company?.waiting&&(lit||sail.heading()))hand.push(['KeyE',lit?'掌舵':'循灯']);
   if(!transition&&(back||sail.canReturn()))hand.push(['KeyX',back?'接桨':'返航']);
   const sky=highLine();
   let talk=!transition&&company?.prompt(hand,mobile,canLight,shore,bird||faces,!casting&&!marked);
   if(sky){
     hand.push(['KeyY',bird?'看路':'望纸燕']);
     if(bird){
       const i=hand.findIndex(a=>a[0]==='KeyV');if(i!==-1)hand.splice(i,1);
       // On a phone the two live keys already say 看路 and 接桨.
       // A second instruction over the sky falls across the kite.
       talk=mobile?'':'Y 看路　·　方向键接桨'
     }else if(mobile)talk=company.thread?.up?'点「望纸燕」看看它飞多高':talk;
     else talk='Y 望纸燕　·　'+talk
   }
   if(seeingKnot())hand.push(['KeyV','看路']);
   const text=seeingKnot()?(mobile?'拨摇杆或点「看路」':'V 看路　·　方向键划船'):casting?'挨近些，别让船尾扫着它':marked?'第七盏　·　记在纸背了':canLight?(mobile?'断线的浮子　·　可以留下船灯':'U 解下船灯，补上缺的那一盏'):
     transition?(transition.back?'收桨上岸':'解下缆绳'):
     talk||bird?talk:
     back?mobile?'拨摇杆可接桨':'W A S D　接桨':
     lit?mobile?'拨摇杆可改道':'A D 改道　·　E 接桨':
     shore&&sail.heading()?mobile?'循灯往对岸，也可以自己划':'E 循灯往对岸　·　W 划船　·　U 上岸':
     shore?(mobile?'可以上岸，或倒桨离开':'U 上岸　·　S 倒桨　·　A D 转向'):
     mobile?'摇杆掌舵　·　按住划船加速':
     'W S 进退　·　A D 掌舵　·　Q 快划'+(sail.canReturn()?'　·　X 返航':'');
   return {hand,lanternBoat:true,shoreline:!transition?company?.words:'',knocking:!transition?company?.beats:null,objective:canLight?'湖心 · 第七盏':transition?seat.name:back?'循水痕回 '+to.name:lit?'循灯往 '+to.name:
     company?.joining?'随柳七去 '+to.name:company?.waiting?(company.catching?'沿水痕跟上柳七':'柳七在等你 · '+to.name):
     shore&&time<5&&sail.heading()?fromShore.name+' · 可循灯至'+to.name:
     shore?'可上岸 · '+shore.name:'福海 · '+(sail.heading()?(mobile?'':'E ')+'循灯往 '+to.name:'自由行舟'),
     goal:to.name,distance:distance(v,to),angle:norm(turn+follow*PI+look-atan2(to.x-v.x,to.z-v.z)),
     prompt:text,auto:!!auto,progress:'行舟',allies:home?'同船':company?.joining?'并舟':'独舟'}
 }
 // A parked skiff on an island is the only way back. Save the actual
 // steps or quiet beach. Build the landing geometry again on reopening.
 function mooring(){
   if(!away||!ashore||active)return null;
   const {i,x,z,u,v,a}=ashore;
   return [i,x,z,u,v,norm(a)]
 }
 function recall(tuple,p){
   if(!tuple||active)return false;
   const [i,x,z,u,v,a]=tuple;
   const q=i===1?{...piers[1],u,v,a}:{x,z,i:-1,u,v,a,px:x,py:z,garden:'福海',
       name:island(x,z)?'蓬岛石岸':'系舟处',kind:'刚停的小船',aliases:['船','福海','渡口','返航','灯船']};
   if(i!==1&&(i!==-1||!nav.clear(x,z,null,.39)||!streets.free(x,z,.39)||
      hypot(x-u,z-v)>8.82||hypot(x-u,z-v)<1.4))return false;
   if(distance(p,q)>420)return false;
   build();if(!flow.clear(q.u,q.v,q.a))return false;
   ashore=seat=q;away=true;berth=null;
   return true
 }
 function survey(guide,p){
   if(!ashore)return;
   away=!guide.mainland(p)
 }
 // A horse can follow the sound of the oar along the bank. Project
 // a little way along the bow. A loose turn or drift gives no order.
 function heading(){
   if(!active||!sail)return null;
   if(transition)return transition.back?seat:null;
   if(company?.joining)return company.destination;
   if(sail.lit||sail.back)return sail.to;
   const q=sail.pos;
   if(abs(q.rate)>.39||abs(q.speed)<1.25)return null;
   const x=q.x+sin(q.a)*q.speed*29,z=q.z+cos(q.a)*q.speed*29;
   let mark=null,score=174;
   for(const b of piers){
     const near=distance(q,b);
     const d=hypot(x-b.u,z-b.v)+.13*near;
     if(near<11&&sail.travel>24)return b;
     if(d<score){score=d;mark=b}
   }
   if(mark&&mark.i!==1&&distance(q,fromShore)<21&&mark.i!==fromShore.i)return null;
   return mark
 }
 function status(){
   return {active,away,casting:!!casting,frame,canLight:opportunity(),wick:record,seat:ashore?.name,berth:berth?.name,nearby:!!berth,
    ...(active?{...sail.pos,across:company?.status(),faces,wingView:bird,knotView:!!seeingKnot(),landing:sail.berth()?.name||'',from:seat.name,
      phase:transition?transition.back?'land':'board':'row',back:sail.back,
      lit:sail.lit?.name||'',travel:sail.travel,escort:!!home}:{})}
 }
 return {here,sites,begin,watch,press,row,hud,glance,close,status,survey,heading,mooring,recall,
   get berth(){return berth},get active(){return active},get ashore(){return away?ashore:null}}
}
