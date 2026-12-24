// 米粒认识茶担和回桥的路。散骑里的这条狗沿实地跑动，不替玩家选目的地。
const GardenBridgeDog=(()=>{
 const {sin,cos,atan2,hypot,abs,min,max,PI,exp}=Math;
 const turn=a=>atan2(sin(a),cos(a));
 const clamp=(v,a,b)=>max(a,min(v,b));
 const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const bearing=(a,b)=>atan2(b.x-a.x,b.z-a.z);
 const bank=[
    [721.93,1161.06],[729.3,1161.35],[736.7,1161.95],
    [741.5,1162.93],[743.48,1164.16],[744.21,1166.28],[745.27,1166.63]
 ].map(([x,z])=>({x,z}));
 const counter={x:747,z:1166.6};
 const last=bank.length-1;
 // The hand-sized details are only used by this dog. Reuse the coat,
 // torso and gait, then add a fuller cheek, dark eyelid and wet nose
 // in the head joint's own frame. Keep a single draw for all the fur.
 function nearDog(){
   const core=dlA(),rig=core.attributes.rig,keep=[];
   const tri=core.index.array;
   for(let i=0;i<tri.length;i+=3){
      const v=tri[i];
      if(rig.getX(v)===1&&rig.getY(v)>.99)continue;
      keep.push(v,tri[i+1],tri[i+2])
   }
   core.setIndex(keep);
   const parts=[],head=[1,1];
   const ell=(p,s,color,coat=0,rot=[0,0,0])=>parts.push(U8(p,s,{rig:head,color,coat,rot,w:16,h:11}));
   const cream=[1,.953,.874],caramel=[.84,.645,.43],ink=[.029,.018,.013];
   ell([0,.002,0],[.074,.065,.081],[1,1,1],p=>p[1]<-.38?2:1);
   ell([0,-.026,.061],[.046,.038,.06],cream,2);
   ell([0,-.017,.069],[.042,.033,.045],[.94,.84,.73],1);
   ell([0,-.048,.085],[.034,.01,.039],ink,0,[.018,0,0]);
   ell([0,-.058,.077],[.032,.012,.043],cream,2);
   ell([0,-.022,.116],[.023,.015,.015],[.022,.017,.014]);
   ell([0,-.015,.127],[.008,.002,.0015],[.41,.36,.29]);
   for(const side of [-1,1]){
      const turn=side*.45;
      ell([side*.045,-.018,.028],[.039,.046,.044],[1,.978,.89],a=>a[1]<.02?2:1,[0,turn,side*-.25]);
      ell([side*.024,-.034,.096],[.025,.021,.027],cream,2);
      ell([side*.01,-.023,.127],[.0056,.0036,.003],[.003,.002,.002]);
      ell([side*.036,.014,.064],[.015,.012,.009],ink,0,[0,turn,side*.15]);
      ell([side*.036,.014,.066],[.011,.0105,.0086],[.085,.032,.012],0,[0,turn,0]);
      ell([side*.036,.014,.07],[.0088,.009,.006],[.006,.004,.003],0,[0,turn,0]);
      ell([side*.034-.001,.018,.075],[.0027,.0026,.0024],[.98,.928,.825]);
      ell([side*.037,.032,.056],[.017,.007,.009],cream,2,[0,turn,side*.24]);
      for(let i=0;i<4;i++)ell([side*(.025+.007*i),-.036+.004*(i%2),.123-.0033*i*i],[.0013,.00135,.0013],caramel);
      // The left ear cocks a little further out.
      const x=side===1?.079:-.096;
      const ear=(scale,z,inside)=>Fn(e8([[side*.041,.034,-.016+z],[side*.061,.074,-.016+z],[x,.113,-.017+z]]),
        t=>[(.037*(1-t)+.003)*scale,(.017*(1-t)+.004)*scale],
        {seg:9,ring:10,n:1.29,caps:[.18,.29],coat:inside?0:1,color:inside?[.264,.088,.045]:[.74,.53,.42],rig:head});
      parts.push(ear(1,0,false),ear(.64,.0087,true))
   }
   const face=CB(HP(parts),QB(0,.61,.366,-.078));
   const paws=[];
   for(const [joint,x,z] of [[2,.055,.239],[3,-.055,.239],[4,.058,-.216],[5,-.058,-.216]]){
     for(let i=-1;i<=1;i++)paws.push(U8([x+i*.016,.014,z+.005*(1-abs(i))],[.011,.013,.017],
       {color:cream,coat:2,rig:[joint,1],w:7,h:5}))
   }
   return HP([core,face,...paws])
 }
 function body(T,layer,nav){
   // Use the garden's existing 田园犬, coat shader and four-limb rig.
   // This dog has a separate pose and never consumes a wildlife slot.
   const fur=SQ({head:[0,.5,.29],tail:[0,.43,-.26],leg:[.4,.19,.37,-.19],stride:.485});
   const mesh=jP(nearDog(),fur,1,{anim:4,coatA:3,coatB:3,pat:4},'米粒 · 田园犬');
   mesh.setMatrixAt(0,new T.Matrix4());mesh.count=1;
   mesh.attr('coatA').setXYZ(0,.374,.149,.028);
   mesh.attr('coatB').setXYZ(0,.126,.043,.014);
   mesh.attr('pat').setXYZW(0,.146,.33,.76,4.1);
   const root=new T.Group();root.name='东石桥 · 米粒';root.visible=false;layer.add(root);
   const spine=new T.Group();root.add(spine);spine.add(mesh);
   const collar=new T.Group();spine.add(collar);
   const band=new T.Mesh(new T.CylinderGeometry(.079,.088,.045,22),new T.MeshLambertMaterial({color:0x9a2618}));
   const knot=new T.Mesh(new T.SphereGeometry(.023,9,6),new T.MeshLambertMaterial({color:0xd9b263}));
   collar.position.set(0,.48,.24);collar.add(band,knot);knot.position.set(-.063,-.014,.06);
   for(let i=0;i<3;i++){
     const disc=new T.Mesh(new T.CircleGeometry(1,22),new T.MeshBasicMaterial({
        color:0x392813,transparent:true,opacity:.155-i*.024,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
     }));
     disc.scale.set(.136+i*.05,.333+i*.049,1);
     disc.rotation.x=-PI/2;disc.position.y=.014+i*.002;disc.position.z=.02;
     spine.add(disc)
   }
   function draw(d,t){
     const s=sin(d.dir),c=cos(d.dir);
     const ground=(x,z)=>nav.floor(d.x+x*c+z*s,d.z-x*s+z*c,d.y);
     const slope=clamp((ground(0,.24)-ground(0,-.24))/.48,-.19,.19);
     const roll=clamp((ground(.13,0)-ground(-.13,0))/.26,-.18,.18);
     root.visible=true;root.position.set(d.x,d.y+.005,d.z);root.rotation.y=d.dir;
     spine.rotation.set(-slope,0,roll);
     const step=d.step,amt=d.gait;
     mesh.position.y=.013*amt*(1-cos(2*step));
     mesh.attr('anim').setXYZW(0,step,amt,d.yaw,d.pitch);
     mesh.flush();
     collar.position.y=.48+mesh.position.y+.005*sin(t*1.8);
     collar.rotation.set(.781+.36*d.pitch,d.yaw*.23,.016*sin(step),'YXZ');
     knot.position.y=-.011-.005*amt*sin(step*2)
   }
   // Match the exact order of the two head rotations in the
   // garden shader. The tip is used by both cameras.
   const hinge=new T.Vector3(0,.5,.29),angles=new T.Euler();
   function nose(out,d){
     out.set(0,.598,.495).sub(hinge);
     out.applyEuler(angles.set(d.pitch,d.yaw,0,'YXZ')).add(hinge);
     return mesh.localToWorld(out)
   }
   return {root,draw,nose}
 }
 function create(T,layer,nav,streets){
   let d=null,model=null;
   const grip=new T.Vector3(),local=new T.Vector3(),reach=new T.Vector3();
   const down=new T.Vector3(0,-1,0),bend=new T.Quaternion();
   let contact=null,cue='';
   function close(){
     if(model)model.root.visible=false;
     d=contact=null;cue=''
   }
   function arrive(p,q){
     const i=GardenTea.home(q)||p.x>742?last:p.x>732?2:0;
     const at=bank[i];
     d={...at,y:nav.floor(at.x,at.z),i,dir:bearing(at,p),step:0,speed:0,gait:0,yaw:0,pitch:0,
        state:i===last?'到家':'张望',wait:0,alarm:0,met:false,led:false,called:false,heard:false,
        said:false,shared:false,trust:0,lift:0,path:0};
     if(!model)model=body(T,layer,nav)
   }
   function safe(x,z){
     const y=nav.floor(x,z,d.y);
     return Number.isFinite(y)&&y>-.14&&abs(y-d.y)<.13&&nav.clear(x,z,y,.19)&&streets.free(x,z,.19)
   }
   const edge=frame=>frame.ride?1.05:.68;
   function berth(p,frame,i){
      const mark=bank[i];
      if(i!==last||distance(p,mark)>edge(frame)+.27)return mark;
      const byWillow={x:744.16,z:1167.73};
      return distance(p,byWillow)>edge(frame)+.18?byWillow:{x:744.68,z:1165.24}
   }
   // A visitor may have stopped directly between him and his bowl.
   // Follow the near tangent on one consistent side until clear. Test
   // both alternatives against the bank before committing to a turn.
   function skirt(p,frame,goal){
      const r=edge(frame)+.12,near=distance(d,p);
      const rel=turn(bearing(d,goal)-bearing(d,p));
      const at=cos(rel)*near;
      if(near>2.58||at<.008||at>distance(d,goal)+.14||abs(sin(rel)*near)>r){
         if(near>2.62||at<-.37)d.side=0;
         return goal
      }
      const toward=bearing(p,d),first=d.side||(rel<0?1:-1);
      for(const side of [first,-first]){
        const angle=toward+side*clamp(Math.acos(min(1,r/max(.04,near)))+.28,.45,1.61);
        const x=p.x+sin(angle)*(r+.25),z=p.z+cos(angle)*(r+.25);
        if(z>1160.81&&safe(x,z)&&nav.line(d.x,d.z,x,z,.18,d.y)){
           d.side=side;
           return {x,z}
        }
      }
      return goal
   }
   // Shorten the stride on tight bends. He can turn on his paws, but
   // he never slides through a column while facing the rider.
   function move(goal,pace,p,frame,dt){
      const gap=distance(d,goal),angle=turn(bearing(d,goal)-d.dir);
      const steering=clamp(angle,-5.4*dt,5.4*dt);
      if(gap>.04)d.dir=turn(d.dir+steering);
      const want=min(pace,3.32*gap)*max(0,cos(angle))**3;
      d.speed=clamp(want,d.speed-dt*8.85,d.speed+dt*5.25);
      const travel=min(gap,d.speed*dt);
      let step=0;
      if(travel>.0001){
         const r=edge(frame);
         const x=d.x+sin(d.dir)*travel,z=d.z+cos(d.dir)*travel;
         const room=hypot(x-p.x,z-p.z);
         if((room>r||room>distance(d,p))&&safe(x,z)){
            d.x=x;d.z=z;d.y=nav.floor(x,z,d.y);step=travel;d.path+=travel
         }else d.speed=0
      }
      const sole=step+.112*abs(steering);
      d.gait+=(min(1,sole/max(.001,dt*.74))-d.gait)*(1-exp(-dt*12));
      d.step=(d.step+sole*2*PI/(.664+min(.12,.05*d.speed)))%(2*PI)
   }
   function greet(p,near){
      const r=near<.1?d.dir:bearing(p,d);
      for(const a of [0,.46,-.46,.92,-.92]){
         const x=p.x+.93*sin(r+a),z=p.z+.93*cos(r+a);
         if(safe(x,z)&&nav.line(d.x,d.z,x,z,.18,d.y))return {x,z}
      }
      return null
   }
   function tick(p,t,dt,q,frame){
      cue='';
      const gap=hypot(p.x-734,p.z-1163);
      if(gap>80){if(d)close();return}
      if(!d){
         if(gap>58)return;
         arrive(p,q)
      }
      const near=distance(d,p);
      const eye=cos(atan2(d.x-p.x,p.z-d.z)-frame.yaw);
      const clear=near<15&&nav.line(d.x,d.z,p.x,p.z,.16,d.y);
      if(near<23&&frame.shot||near<11&&frame.aim&&eye>.918&&clear)d.alarm=4.53;
      else d.alarm=max(0,d.alarm-dt);
      d.wait=max(0,d.wait-dt);
      const home=GardenTea.home(q),carried=GardenTea.carry(q);
      if(!d.met&&(near<(carried?10.1:5.49)&&clear||distance(p,counter)<8.4))d.met=true;
      if(d.met&&!d.i&&!d.alarm)d.led=true;
      const notice=frame.quiet&&!d.alarm&&!frame.work&&clear&&eye>.64&&near<9.36&&distance(p,counter)>5;
      const welcome=notice&&!frame.ride&&near<8.78&&d.i!==last;
      const friend=welcome&&frame.crouch&&abs(p.speed)<.43&&greet(p,near);
      const here=d.i===last&&distance(d,berth(p,frame,last))<.46;
      let goal=p,pace=0,pitch=-.12,focus=p;
      if(d.alarm>0){
         d.state='避让';
         if(near<7.6&&d.alarm>2.2){
            const escape=p.x<d.x?min(last,d.i+1):max(0,d.i-1);
            goal=focus=bank[escape];pace=3.52;
            if(distance(d,goal)<.52)d.i=escape
         }
      }else if(friend){
         d.state=near>1.23?'凑近':'闻一闻';goal=friend;pace=near>1.063?1.44:0;
         if(!pace){
            goal=p;d.trust+=dt;pitch=-.136+.102*sin(t*5.3);
            if(d.trust>.58)d.shared=true
         }
      }else if(!d.met){
         d.state='张望';
         if(near>12&&home){goal=focus=counter;pitch=.19}
      }else if(here){
         d.state='到家';
         goal=focus=near<4.2&&carried?p:counter;
         pitch=carried?-.21:home?.067+.13*sin(t*2.15):.25
      }else{
         while(d.i<last&&(distance(d,bank[d.i])<.46||
             distance(p,bank[d.i])<edge(frame)+.2&&distance(d,bank[d.i])<2.39)){
           if((d.i===1||d.i===2)&&p.x<d.x-.5&&!carried)d.wait=.69;
           d.i++
         }
         const was=d.state==='等人';
         const wait=near>(was?4.93:7.94)&&p.x<d.x||d.wait>0;
         if(wait){d.state='等人';pitch=-.17+.048*sin(t*2)}
         else{
           d.state='带路';goal=focus=skirt(p,frame,berth(p,frame,d.i));pitch=.11;
           pace=p.x>d.x+1?3.51:carried?2.92:near<3?2.76:2.04
         }
      }
      move(goal,pace,p,frame,min(.1,dt));
      const angle=turn(bearing(d,focus)-d.dir);
      d.yaw+=(clamp(angle,-.92,.92)-d.yaw)*(1-exp(-dt*7));
      d.pitch+=(pitch-d.pitch)*(1-exp(-dt*6));model.draw(d,t);
      const settled=friend&&near<1.37&&cos(angle)>.78&&eye>.78&&d.speed<.52;
      d.lift=clamp(d.lift+(settled?1:-1)*dt/.47,0,1);
      contact=d.lift>0&&frame.crouch&&!frame.ride&&!frame.aim&&!frame.work&&frame.quiet&&near<1.65&&!d.alarm?
        {job:'sniff',grip:model.nose(grip,d),weight:d.lift*d.lift*(3-2*d.lift),age:d.trust}:null;
      if(notice&&d.led&&d.i!==last){
         if(friend)cue=d.shared?'湿漉漉的鼻头':'黄狗凑过来了';
         else if(welcome&&!d.shared&&!frame.crouch)cue='蹲下让它闻闻';
         else if(d.state==='等人')cue='黄狗回头看你';
         else if(d.state==='带路')cue=carried?'它认得这只碗':'它往柳树下去了'
      }
      if(!frame.hear||!frame.quiet||d.alarm||frame.work)return;
      if(d.shared&&!d.said&&near<2.2){
         d.said=true;
         return carried?'顺子|轻点儿闻。碗揣在衣裳里头呢。':'顺子|我手里没吃的。……嚯，鼻尖儿真凉。'
      }
      if(!d.heard&&d.led&&near<10&&clear&&eye>.57&&distance(p,counter)>11){
         d.heard=true;
         return carried?'顺子|隔着布也闻得见粥味儿？':'顺子|枣红，慢些。它走两步就回头瞧咱们。'
      }
      if(here&&distance(p,counter)<5.5&&!d.called){
         d.called=true;
         return home?'陆叔|米粒，别舔那条鱼。那只碗，给小宁留着。':
           carried?'陆叔|米粒！你闻见谁了？':'陆叔|米粒，甭守着啦。今儿你那碗，还是我给你添。'
      }
   }
   function lend(avatar,pose){
     if(!contact){pose();return}
     const u=avatar.g.userData,hold=u.storyHold,prior=u.storyGrip,k=contact.weight;
     avatar.g.worldToLocal(local.copy(grip));
     u.storyHold=(s,arm,pole)=>{
       hold?.(s,arm,pole);
       if(s<0)return;
       reach.copy(local);reach.z-=.109;reach.y-=.04;reach.x+=.043;
       reach.sub(arm.shoulder).clampLength(0,.562).add(arm.shoulder);
       arm.wrist.lerp(reach,k);pole.lerp(reach.set(.75,-.81,-.29),k)
     };
     u.storyGrip=(s,hand,rig,i)=>{
       prior?.(s,hand,rig,i);
       if(s<0)return;
       bend.setFromUnitVectors(down,reach.set(-.441,.29,.88).normalize());
       hand.quaternion.slerp(bend,k);
       const curl=rig.tools[i]?.mesh?.morphTargetInfluences;
       if(curl)curl[4]+=(.193-curl[4])*k
     };
     try{pose()}finally{u.storyHold=hold;u.storyGrip=prior}
   }
   function status(){return d&&{reach:contact?.weight||0,x:d.x,y:d.y,z:d.z,dir:d.dir,path:d.path,state:d.state,shared:d.shared,led:d.led,wait:d.wait,alarm:d.alarm}}
   return {close,tick,status,lend,get hand(){return contact},get cue(){return cue}}
 }
 return {create,bank}
})();
