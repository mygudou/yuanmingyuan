// Keep the two crews independent. Only the oarsman at the stern ever
// steers. The older woman listens under the eaves, holding a chopstick
// over a small wooden block. A shared rig drives both elbow and stick.
function makeBoatKin(T,lake,options,player){
 const {sin,cos,min,max,PI,atan2,hypot,exp}=Math;
 const root=new T.Group();root.name='隔水敲舷';lake.add(root);
 const skiff=iz(T,{seed:248,level:2});
 skiff.name='柳七的船';root.add(skiff);
 const trail=makeGardenWash(T,root);
 const girl=za({role:'maid',job:'row',age:32,level:2,seed:1301});
 girl.g.name='柳七 · 摇橹';skiff.add(girl.g);
 girl.g.position.set(...skiff.userData.deck.boatman);
 const woman=za({role:'maid',age:63,level:2,seed:1842});
 woman.g.name='柳大娘 · 听桨';skiff.add(woman.g);
 // The two women's hair shares its material with other visitors.
 // Dye only this head's strands, retaining the flower, pin and brows.
 const strands=woman.head.getObjectByName('发丝 · 睫毛与眉毛')?.geometry;
 if(strands?.attributes.color){
   const {position:v,color:c}=strands.attributes;
   for(let i=0;i<v.count;i++){
      const x=Math.abs(v.getX(i)),y=v.getY(i),z=v.getZ(i);
      const dark=c.getX(i);
      if(dark>.139||y<-.007||y<.051&&(x<.054||z>.057))continue;
      const temple=min(1,max(0,(x-.039)*39))*min(1,max(0,(.097-y)*22));
      const silver=(.116+temple*.26)*(.77+.25*sin(x*970+y*476-z*136))+dark*1.3;
      c.setXYZ(i,silver*1.05,silver,silver*.93)
   }
   c.needsUpdate=true
 }
 // Standard boatmen sit astride a thwart. A low, round rush stool
 // lets the passenger turn toward a sound without sending either foot
 // through a plank. Set the feet in deck coordinates before leg IK.
 const foot=.365+.066*woman.size;
 const seatY=foot+.426*woman.size;
 woman.g.position.set(.02,seatY-.892*woman.size,1.96);
 woman.g.userData.storyFoot=(s,leg,pole)=>{
   leg.foot.set(s*.102,.466,s<0?.407:.347);
   leg.roll=-.04;leg.yaw=s*.053;pole.set(s*.031,.64,1)
 };
 const box=new T.BoxGeometry(1,1,1);
 const cyl=new T.CylinderGeometry(1,1,1,10);
 const material=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
 const cedar=material(0x84522f),cord=material(0x392a22),brass=material(0xefbd66);
 const paper=new T.MeshBasicMaterial({color:0xffc574,toneMapped:false});
 const red=material(0xa33124),plum=material(0x5b3034),flax=material(0xe6c78b);
 function piece(g,shape,m,x,y,z,a,b,c){
   const o=new T.Mesh(shape,m);g.add(o);o.position.set(x,y,z);o.scale.set(a,b,c);
   o.receiveShadow=true;return o
 }
 const post=(g,m,x,y,z,r,l)=>piece(g,cyl,m,x,y,z,r,l,r);
 const bar=(g,m,x,y,z,a,b,c)=>piece(g,box,m,x,y,z,a,b,c);
 // A low seat, a rice straw mat and a lacquered chest at her feet.
 // A mat hangs across her knees and over the back of the stool.
 // Make the drape in her own coordinates, close to the seated knee
 // line, so the bare crossbar never passes through the lower robe.
 const bottom=seatY-.151*woman.size;
 post(skiff,cord,.02,(bottom+.36)*.5,1.96,.125,bottom-.36);
 post(skiff,cedar,.02,bottom,1.96,.191,.065);
 post(skiff,flax,.02,bottom+.046,1.96,.19,.032);
 const hem=[
   [1.084,.156,.023,.136],[1.02,.169,.075,.221],
   [.956,.18,.146,.317],[.921,.194,.166,.349],
   [.863,.211,.181,.36],[.782,.231,.182,.355],
   [.63,.241,.187,.328],[.57,.246,.18,.306],
   [.542,.246,.178,.308],[.51,.243,.179,.299]
 ];
 const verts=[],rgb=[],faces=[];
 const rows=44,clothColor=new T.Color(0x304456),bandColor=new T.Color(0x99633a);
 for(let j=0;j<hem.length;j++){
   const [y,w,z,d]=hem[j];
   for(let i=0;i<rows;i++){
     const a=i*PI*2/rows,pleat=sin(12*a+.36*y)*.009*(1.08-y);
     const r=j*rows+i,h=j*rows+(i+1)%rows;
     verts.push((w+pleat)*sin(a),y+.011*cos(2*a)*j/10,z+(d+pleat)*cos(a));
     const ink=j===7||j===8?bandColor:clothColor;
     const shine=.87+.13*sin(11*a+.3*j);
     rgb.push(ink.r*shine,ink.g*shine,ink.b*shine);
     if(j)faces.push(r-rows,r,h,h,h-rows,r-rows)
   }
 }
 const apron=new T.BufferGeometry();
 apron.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 apron.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 apron.setIndex(faces);apron.computeVertexNormals();
 const shawl=new T.Mesh(apron,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 shawl.name='藏青围裙 · 铜色缏';woman.g.add(shawl);
 bar(skiff,plum,-.35,.542,.07,.524,.36,.773);
 bar(skiff,red,-.35,.748,.07,.551,.096,.793);
 for(const s of [-1,1])bar(skiff,brass,-.35,.618,.07+s*.236,.57,.374,.035);
 // The paired lanterns are high enough to tell her craft from a mooring.
 const lamps=[];
 for(const s of [-1,1]){
   const g=new T.Group();skiff.add(g);g.position.set(s*.728,1.965,-1.265);lamps.push(g);
   post(g,cord,0,-.108,0,.007,.235);
   post(g,paper,0,-.363,0,.108,.271);
   for(const j of [-1,1])post(g,red,0,-.36+j*.145,0,.127,.046);
   for(let j=0;j<8;j++)post(g,cedar,.114*sin(j*PI/4),-.36,.114*cos(j*PI/4),.008,.32);
   post(g,brass,0,-.569,0,.019,.126)
 }
 // A hand-sewn, swallowtail pennant. All vertices share the same
 // cloth and the two at the mast stay pinned in boat coordinates.
 post(skiff,cedar,.617,1.517,-2.446,.021,2.346);
 post(skiff,brass,.617,2.723,-2.446,.036,.068);
 const flag=new T.BufferGeometry(),segments=12;
 const cloth=new T.BufferAttribute(new Float32Array(3*3*(segments+1)),3);
 flag.setAttribute('position',cloth);
 const tris=[];
 for(let i=0;i<segments;i++)for(let h=0;h<2;h++){
    const a=3*i+h;tris.push(a,a+1,a+3,a+1,a+4,a+3)
 }
 flag.setIndex(tris);
 const pennant=new T.Mesh(flag,red);pennant.frustumCulled=false;skiff.add(pennant);
 pennant.name='燕尾小旗';
 let otherAge=0,ownAge=0,sway=0,last=-2,hail=0;
 const block=bar(woman.g,cedar,.018,1.069,.393,.412,.077,.107);
 block.name='榆木响板';
 const slit=bar(woman.g,cord,.058,1.065,.448,.209,.017,.012);
 const stick=post(woman.g,flax,0,0,0,.011,.333);stick.name='竹筷';
 // A light loop travels along the breast rope between the two
 // moored skiffs. The ends follow their own hulls. At her end the
 // loop leaves the line and follows the woman's left hand.
 const take=new T.Vector3(-.154,1.071,.364),send=new T.Vector3(.447,1.086,.146);
 const fromLine=new T.Vector3(),toLine=fromLine.clone(),prevLine=fromLine.clone();
 const tangent=fromLine.clone(),nextLine=fromLine.clone();
 let handover=null,load=0,touchCord=0,pass=null;
 function knots(){
    const bag=new T.Group();root.add(bag);
    const gift=tieSwallowBraid(T);gift.scale.setScalar(.749);bag.add(gift);
    const oak=material(0x98512b),fibre=material(0xf3ce91);
    const spool=post(gift,oak,0,-.057,0,.035,.143);spool.rotation.z=PI/2;
    post(gift,fibre,0,-.057,0,.04,.067).rotation.z=PI/2;
    const cord=new T.Group();bag.add(cord);cord.name='两船间的牵缆';
    const n=18,pieces=Array.from({length:n},(_,j)=>
       post(cord,j===1||j===n-2?red:fibre,0,0,0,.0125,1));
    function onLine(p,k,sag){
       p.copy(fromLine).lerp(toLine,k);
       p.y-=sag*4*k*(1-k)
    }
    function update(data,t){
       if(!data||!(data.kept||data.ready||data.cord)){bag.visible=false;return}
       bag.visible=true;
       const held=data.kept;
       const line=cord.visible=data.cord||data.ready||held&&data.age<.27;
       root.worldToLocal(toLine.copy(take).applyMatrix4(woman.g.matrixWorld));
       if(line){
          player.g.updateWorldMatrix(true,false);
          root.worldToLocal(fromLine.copy(send).applyMatrix4(player.g.matrixWorld));
          const sag=min(.77,fromLine.distanceTo(toLine)*(.028+.005*sin(1.26*t)));
          prevLine.copy(fromLine);
          for(let j=0;j<n;j++){
             onLine(nextLine,(j+1)/n,sag);
             const rope=pieces[j];
             rope.position.copy(nextLine).lerp(prevLine,.5);
             tangent.subVectors(nextLine,prevLine);
             rope.scale.y=tangent.length()+.003;
             rope.quaternion.setFromUnitVectors(rope.up,tangent.normalize());
             prevLine.copy(nextLine)
          }
          onLine(gift.position,min(1,max(0,data.along)),sag)
       }else gift.position.copy(toLine);
       gift.rotation.set(.073*cos(3*t)+.16*load,skiff.rotation.y+woman.g.rotation.y,.099*sin(4.17*t)+.138*touchCord);
    }
    return {update}
 }
 const pin=new T.Vector3(),tip=new T.Vector3(),axis=new T.Vector3();
 const skip=u=>u>=.58?0:sin(PI*min(1,u/.58))**.67;
 // As the little bobbin reaches her sleeve she puts the chopstick
 // down across the block. Count the three knots and rub the last one
 // twice. All distances are in her seated rig, before the hull rolls.
 const down=new T.Vector3(0,-1,0),grasp=new T.Quaternion(),palm=new T.Vector3();
 const ramp=(t)=>{t=max(0,min(1,t));return t*t*(3-2*t)};
 let lay=0,count=0,brush=0;
 woman.g.userData.storyGrip=(s,hand,rig,index)=>{
   const held=s<0?min(1,.64+load+touchCord):max(lay,touchCord);
   if(!held)return;
   palm.set(s<0?.72:-.842,s<0?-.19:-.237,s<0?.64:.493);
   grasp.setFromUnitVectors(down,palm.normalize());
   hand.quaternion.slerp(grasp,held);
   const fingers=rig.tools[index]?.mesh?.morphTargetInfluences;
   if(fingers){
      const curl=s<0?.74:.67-.31*touchCord+.121*brush;
      fingers[4]+=(curl-fingers[4])*held
   }else hand.userData.grasp?.(2)
 };
 woman.g.userData.storyHold=(s,arm,pole)=>{
   if(s<0){
      arm.wrist.set(-.194-.063*load+.062*touchCord,1.094+.319*touchCord+.073*load,
        .388+.087*load-.032*touchCord);
      pole.set(-.72,-.52,-.56);
      take.copy(arm.wrist);
      take.x+=.066;take.y+=.026;take.z+=.061;
      return
   }
   const swing=skip(otherAge),nod=.017*sin(1.8*sway)*min(1,otherAge);
   // The chopstick touches the top surface on the audio beat. A
   // short overhang remains behind the knuckle during recoil.
   pin.set(.236,1.259+.066*swing+nod,.314);
   tip.set(.029,1.107+.168*swing+nod,.399);
   const low=.058*lay;
   block.position.y=1.069-low;slit.position.y=1.065-low;
   pin.lerp(palm.set(.157,1.118-low,.375),lay);
   tip.lerp(palm.set(-.148,1.118-low,.375),lay);
   axis.subVectors(pin,tip).normalize();
   pin.lerp(palm.set(.062-.019*brush,1.373-.102*count,.356+.013*brush),touchCord);
   palm.subVectors(pin,arm.shoulder).clampLength(0,.553);
   arm.wrist.copy(arm.shoulder).add(palm);pole.x=.72;pole.z=-.46;
   stick.position.copy(tip).addScaledVector(axis,.1665);
   stick.quaternion.setFromUnitVectors(stick.up,axis)
 };
 const bridge=player.g.userData.storyHold,ready=new T.Vector3();
 // Left hand stays on the oar. Tap the small cross-grip on the right
 // stanchion. Ease the wrist back onto its original path after contact.
 const grip=bar(player.g,cedar,.41,1.06,.126,.22,.054,.129);
 grip.name='右舷短横档';grip.visible=false;
 const postGrip=post(player.g,cord,.486,.533,.126,.028,1.053);postGrip.visible=false;
 player.g.userData.storyHold=(s,arm,pole)=>{
   bridge?.(s,arm,pole);
   if(!root.visible||!grip.visible||s<0)return;
   if(pass?.cord&&pass.along<.25){
      arm.wrist.lerp(send,min(1,(.25-pass.along)/.12));return
   }
   if(ownAge>.54)return;
   const k=min(1,(.54-ownAge)/.21);
   ready.set(.37,1.106+.154*skip(ownAge),.128);
   arm.wrist.lerp(ready,k)
 };
 function hide(){
   grip.visible=postGrip.visible=root.visible=false;
   trail.reset();last=-2;pass=null;load=touchCord=lay=count=brush=0
 }
 function tick(q,time,dt,v,crew,moving,family){
   const dx=v.x-q.x,dz=v.z-q.z,d=hypot(dx,dz);
   if(d>108){hide();return}
   root.visible=true;ownAge=crew?.own??9;otherAge=crew?.mother??9;
   grip.visible=postGrip.visible=!!crew&&!crew.bank;
   const speed=absSpeed(q.speed),small=options.bob===0?.22:1;
   skiff.position.set(q.x,AgA+.021*sin(time*1.82+.79),q.z);
   skiff.rotation.set(.012*small*sin(time*1.43),q.a,(q.lean+.017*cos(time*2.31))*small,'YXZ');
   if(moving)trail.tick(q,time);else trail.reset();
   if(time-last<(d>44?.183:d>22?.081:0)&&time>last)return;
   const frame=min(.25,max(.001,time>last?time-last:dt));last=time;
   for(const [i,g] of lamps.entries())g.rotation.z=.084*sin(2.77*time+i*.48)-q.lean*1.48;
   for(let i=0;i<=segments;i++){
     const u=i/segments,phase=3*time-u*6.57;
     for(let j=0;j<3;j++){
       const h=j===1?u*(1-.28*u**4):u;
       cloth.setXYZ(i*3+j,.617+(.129*sin(phase)+.102)*h,
         2.654-j*.191+h*(.057*sin(phase-.55)-.16+.017*speed),-2.446-h*(.728+.045*speed))
     }
   }
   cloth.needsUpdate=true;flag.computeVertexNormals();
   sway+=frame;hail+=frame*(.054+min(.74,.55*speed)+.137*speed);
   pass=crew?.thread||(!moving&&family?.kite?.knot===2?{kept:true,age:4}:null);
   const reachRope=pass?.cord?min(1,pass.along*2):pass?.kept&&pass.age<.37?1:0;
   const age=pass?.age||0;
   const read=pass?.kept&&(pass.hand||age<3.98)&&otherAge>.91?1:0;
   const setDown=read||pass?.cord&&!pass.back&&pass.along>.47?1:0;
   lay+=(setDown-lay)*(1-exp(-frame*(setDown?6.8:3.43)));
   count=ramp((age-1.19)/.55)+ramp((age-2.18)/.57);
   const rub=t=>ramp((age-t+.214)/.22)*(1-ramp((age-t)/.26));
   brush=read*(rub(.97)+rub(1.92)+rub(2.93)+rub(3.53));
   load+=(reachRope-load)*(1-exp(-frame*6.4));
   touchCord+=(read*ramp(age/.73)-touchCord)*(1-exp(-frame*8.16));
   const a=atan2(dx,dz)-q.a,turn=atan2(sin(a),cos(a));
   girl.pose({time:hail,dt:frame,phase:0,speed:0,look:q.rate||0});
   const listening=crew?.waiting?1:0,reach=.58+listening*.27;
   girl.head.rotation.y+=max(-reach,min(reach,turn))*(listening?.93:.67+.32*cos(1.26*sway));
   const want=max(-1.8,min(1.8,turn));
   woman.g.rotation.y+=(want-woman.g.rotation.y)*(1-exp(-2.83*frame));
   woman.pose({seated:true,time,dt:frame,phase:0,speed:0,look:crew?.bank?.19*want:.24*sin(.92*time),
     speak:crew?.words.startsWith('柳大娘')?.71:0,attention:.43})
   if(pass?.up){girl.head.rotation.x-=.29;woman.head.rotation.x-=.083}
   if(touchCord){
      woman.head.rotation.x+=(.264+.046*count)*touchCord;
      woman.head.rotation.z-=.076*touchCord;
      woman.head.rotation.y*=1-.87*touchCord
   }
   if(pass||handover){
      handover??=knots();woman.g.updateWorldMatrix(true,false);handover.update(pass,time)
   }
   if(crew?.bank){
     woman.head.rotation.z+=.096*min(1,otherAge*1.82);
     girl.head.rotation.x+=.135*skip(otherAge)
   }
 }
 function absSpeed(v){return min(7,Math.abs(v))}
 function showKnot(target,far,narrow){
   if(!root.visible||!pass?.kept)return false;
   woman.g.localToWorld(target.set(-.016,1.207+.075*narrow,.24));
   woman.g.localToWorld(far.set(.373+narrow*.21,1.467,1.874+narrow*.532));
   return true
 }
 hide();return {hide,tick,showKnot}
}
