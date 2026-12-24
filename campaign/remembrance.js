// 物件是近旁的景物，不设碰撞，不把玩家锁进阅读状态。每次只保留一件。
// 遗物文字写在物旁的烟尘里。过近时淡出，停下来就能把旁记读完。
function makeGardenRemembrance(T,layer,nav,path,cam){
 const {hypot,atan2,PI,min,max,cos,sin}=Math;
 const root=new T.Group();root.visible=false;layer.add(root);
 const things=new T.Group();root.add(things);
 const ink=document.createElement('canvas');ink.width=1280;ink.height=400;
 const ctx=ink.getContext('2d'),texture=new T.CanvasTexture(ink);
 texture.colorSpace=T.SRGBColorSpace;
 const mist=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));
 mist.renderOrder=7;root.add(mist);
 const cube=new T.BoxGeometry(),disk=new T.CylinderGeometry(.5,.5,1,22);
 const ring=new T.TorusGeometry(.46,.04,5,28),palette=new Map();
 const wood=0x784534,bark=0x472519,pale=0xe6cf9e,brass=0xb18143,rope=0xb79563,metal=0x675b50,blue=0x47526b;
 let chapter=-1,started=false,t=0,available=false;
 function shape(geo,color,x,y,z,a,b,c,rx=0,ry=0,rz=0){
    if(!palette.has(color))palette.set(color,new T.MeshStandardMaterial({color,roughness:.89}));
    const obj=new T.Mesh(geo,palette.get(color));obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);
    obj.scale.set(a,b,c);things.add(obj);return obj
 }
 const block=(...args)=>shape(cube,...args),round=(...args)=>shape(disk,...args);
 function paint(label,kind){
   things.clear();things.name=label;
   const table=['ledger','lid','brush','folio','clock','sleeve','linen','cord','bit'].includes(kind);
   if(table){
     block(wood,0,.57,0,1.26,.085,.72);
     for(const x of [-.5,.5])for(const z of [-.23,.23])block(bark,x,.27,z,.088,.54,.086);
     block(brass,.42,.615,.337,.12,.033,.04)
   }
   switch(kind){
     case 'folio':case 'ledger':
       block(blue,-.13,.646,.01,.77,.06,.56);
       for(const x of [-.31,.048])block(pale,x,.704,0,.34,.04,.5,0,0,x<0?-.072:.072);
       for(let i=0;i<6;i++)for(let j=0;j<(i===5?3:7);j++)
         block(bark,i<3?-.22-i*.09:.13-(i-3)*.09,.735,-.19+.057*j,.023,.006,.032);
       block(bark,.34,.68,.031,.026,.026,.64,0,-.49);round(bark,.45,.684,-.12,.17,.14,.17);break;
     case 'lid':
       round(pale,0,.7,0,.35,.16,.35);round(wood,0,.784,0,.29,.012,.29);round(pale,.32,.647,.07,.34,.04,.34);round(blue,.32,.67,.07,.072,.077,.072);break;
     case 'clock':
       block(bark,0,.69,0,.65,.17,.31);round(brass,0,1,0,.614,.22,.614,PI/2);round(pale,0,1,.122,.51,.035,.51,PI/2);
       for(let i=0;i<12;i++)block(metal,.221*cos(i*PI/6),1+.221*sin(i*PI/6),.144,.032,.016,.009,0,0,i*PI/6);
       block(bark,-.075,1.048,.15,.19,.019,.02,0,0,-.57);block(bark,.017,.923,.15,.026,.16,.02,0,0,.22);break;
     case 'stairs':
       for(let n of [0,1]){
         block(wood,0,.23+.24*n,.17-.36*n,.86,.08,.37);
         for(let x of [-.32,.32])block(bark,x,.12+.12*n,.17-.36*n,.11,.24+n*.24,.24)
       }break;
     case 'case':
       block(wood,0,.3,0,1.28,.6,.61);block(bark,0,.604,.014,1.17,.014,.52);
       for(let x of [-.49,.49])block(brass,x,.301,.319,.073,.6,.024);
       for(let i=0;i<4;i++)block(wood,-.57+i*.35,.74,-.37,.31,.58,.072,-.41-.24*i,0,i*.14);
       block(pale,.26,.47,.4,.39,.62,.038,-.29);block(brass,-.4,.68,.17,.39,.13,.15);break;
     case 'rope':
       round(wood,0,.5,0,.37,1,.37);
       for(let i=0;i<4;i++)shape(ring,rope,0,.55+i*.055,0,.44,.47,.42,PI/2);
       block(rope,.27,.4,0,.049,.78,.052,0,0,.42);break;
     case 'oar':case 'plank':
       for(let i of [-1,0,1])block(wood,i*.23,.078,0,.21,.15,1.53,0,-.03*i);
       if(kind==='oar'){
         round(rope,0,.214,.12,.085,1.51,.085,PI/2,.43);
         block(pale,-.25,.214,-.52,.25,.061,.48,0,.43)
       }else for(let i of [-1,1])round(metal,i*.23,.154,.54,.05,.023,.05);break;
     case 'boot':case 'shoe':
       for(let i of [-1,1]){
         const h=kind==='boot'?.026:.48,z=kind==='boot'?i*.38:0;
         block(bark,i*.16,h/2,z,.19,h,.18);round(bark,i*.16,.042,z+.12,.23,.083,.35)
       }break;
     case 'brick':
       for(let y=0;y<5;y++)for(let i=0;i<4-y*.65;i++)
         block(y===3?0x8e7668:metal,(i-1.5)*.43+.16*(y%2),.08+y*.161,0,.42,.155,.28,0,y===4?.4:0);break;
     case 'hat':
       round(metal,0,.064,0,.67,.086,.67);round(blue,0,.21,0,.39,.21,.39);round(brass,0,.36,0,.08,.17,.08);break;
     case 'sleeve':case 'linen':
       for(let i=0;i<4;i++)block(kind==='sleeve'&&i!==3?blue:pale,.032*i,.64+.045*i,.042*i,.49,.062,.29,0,i*.091);
       block(pale,.087,.41,.38,.26,.47,.03,-.22);break;
     case 'brush':
       for(let i=0;i<17;i++)block(i%3?pale:0xfff7e7,(i-7)*.015,.631+i*.003,.045,.017,.014,.57,0,(i-8)*.032);
       block(brass,0,.671,-.143,.23,.048,.044);break;
     case 'bit':
       block(metal,0,.653,0,.54,.046,.038);
       for(let x of [-.28,.28])shape(ring,brass,x,.659,0,.18,.19,.21,PI/2);break;
     case 'cord':
       shape(ring,0x9b4430,.04,.653,0,.51,.3,.43,PI/2);block(0x9b4430,.26,.653,.14,.41,.025,.028,0,-.49);break;
     case 'iron':case 'bridle':
       round(wood,0,.32,0,.36,.64,.36);
       shape(ring,kind==='iron'?metal:bark,0,.49,.19,.43,.52,.56);
       block(brass,0,.68,.19,.066,.08,.06);break;
   }
 }
 function letter(text,chapter){
    ctx.clearRect(0,0,1280,400);
    const haze=ctx.createRadialGradient(640,205,60,640,205,628);
    haze.addColorStop(0,'rgba(25,31,24,.51)');haze.addColorStop(1,'rgba(28,21,17,0)');
    ctx.fillStyle=haze;ctx.fillRect(0,0,1280,400);
    ctx.textAlign='center';ctx.shadowColor='#1d1916';ctx.shadowBlur=12;
    ctx.fillStyle='#ffdf9d';ctx.font='44px "Songti SC",serif';ctx.fillText(GARDEN_REMINDERS[chapter][3],640,88);
    const lines=text.match(/.{1,20}/gu);
    ctx.fillStyle='#fff3dc';ctx.font='49px "Songti SC",serif';
    lines.forEach((a,i)=>{for(let k=0;k<2;k++)ctx.fillText(a,640,166+i*65)});
    texture.needsUpdate=true
 }
 let opposite=false;
 const post=new T.Vector3();
 function plant(task,arc,leg,across=false){
   opposite=across;
   root.visible=mist.visible=available=started=false;t=0;
   const [id,label,kind,,specific]=GARDEN_REMINDERS[arc];
   if(specific||leg||task.id!==id)return;
   const [u,v]=path[task.i-1],d=hypot(u-task.x,v-task.z)||1;
   const dx=(u-task.x)/d,dz=(v-task.z)/d,y=nav.floor(task.x,task.z);
   // Prefer a shoulder off the incoming route. Avoid putting a memory behind a wall.
   // Leave the other shoulder for the man and his horse.
   const sides=opposite?[-2.17,-1.55,-1,1,.52]:[1.55,-1.55,1,-1,.52];
   for(const along of [4.8,2.7,1,0])for(const side of sides){
      const x=task.x+along*dx+side*dz,z=task.z+along*dz-side*dx;
      if(along+side!==.52&&(!nav.line(task.x,task.z,x,z,.25,y)||!nav.clear(x,z,y,.35)))continue;
      root.position.set(x,nav.floor(x,z)+.025,z);
      things.rotation.y=atan2(dx,dz);
      chapter=arc;paint(label,kind);available=root.visible=true;return
   }
 }
 function walk(p,dt,onContact,text){
    if(!available)return;
    const a=root.position,d=hypot(p.x-a.x,p.z-a.z);
    if(opposite){
       // Looking back at the mooring post, even after a conversation,
       // brings up the same recollection. Keep it off Tian's face.
       post.copy(a);post.y+=1.36;post.project(cam);
       if(d>8.6||post.z>1||Math.abs(post.x)>.325||Math.abs(post.y)>.89){
          mist.visible=false;return
       }
    }
    if(!started&&d<10.6&&nav.line(p.x,p.z,a.x,a.z,.1,p.y)){
       started=true;onContact();letter(text,chapter)
    }
    if(!started)return;
    t+=dt;
    mist.visible=t<15&&d<12;
    if(!mist.visible)return;
    // Camera-facing fog, world depth intact. No writing through walls or at the feet.
    const m=hypot(cam.position.x-a.x,cam.position.z-a.z);
    const w=min(7,m*Math.tan(cam.fov*PI/360)*min(1.23,cam.aspect*1.66));
    mist.position.y=1.35+w*.17;mist.quaternion.copy(cam.quaternion);mist.scale.set(w,w*.3125,1);
    mist.material.opacity=max(0,min(1,(m-1.3)*.58,t*2.4,(15-t)*1.9,(12-d)*.43))
 }
 return {plant,walk,get object(){return available?things.name:''}}
}
