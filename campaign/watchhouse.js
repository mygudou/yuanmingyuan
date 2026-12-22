// Same oiled paper and lattice seen from the path and from inside.
function watchLattice(g,w,h,rand){
  const a=g.createLinearGradient(0,h,0,0);a.addColorStop(0,'#f98c3b');a.addColorStop(.38,'#ac4e28');a.addColorStop(1,'#3e1b16');
  g.fillStyle=a;g.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){g.fillStyle='#251b1721';g.fillRect(rand()*w,rand()*h,2,11*rand())}
  g.strokeStyle='#251410';g.lineWidth=8;
  for(let i=0;i<4;i++)for(let j=0;j<6;j++){
    const x=i*128,y=j*128;
    g.strokeRect(x,y,128,128);g.strokeRect(x+39,y+39,50,50);g.beginPath();
    for(const [px,py,tx,ty] of [[0,0,39,39],[128,0,89,39],[128,128,89,89],[0,128,39,89]]){
      g.moveTo(x+px,y+py);g.lineTo(x+tx,y+ty)
    }g.stroke()
  }
}

function watchSilk(g,w,h,rand){
  const wash=g.createLinearGradient(0,0,0,h);
  for(const [at,c] of [[0,'#661916'],[.21,'#c4431b'],[.44,'#fea44c'],[.62,'#fb8c3f'],[.84,'#c84818'],[1,'#471f1a']])wash.addColorStop(at,c);
  g.fillStyle=wash;g.fillRect(0,0,w,h);
  for(let i=0;i<15;i++){
    const y=i*h/14;
    g.fillStyle='#4c23158f';g.fillRect(0,y,w,2);
    g.fillStyle='#fffcd37a';g.fillRect(0,y+2,w,1)
  }
  for(let i=0;i<16;i++){
    g.fillStyle='#662e1a52';g.fillRect(i*24-1,0,2,h)
  }
  for(let j=0;j<3500;j++){
    g.fillStyle=rand()<.42?'#ffee9928':'#66181430';
    g.fillRect(rand()*w,rand()*h,1+4*rand(),1)
  }
}
function watchGlow(g){
  const glow=g.createRadialGradient(64,64,3,64,64,63);
  for(const [at,c] of [[0,'#fffaa8'],[.4,'#ff912586'],[1,'#eb693000']])glow.addColorStop(at,c);
  g.fillStyle=glow;g.fillRect(0,0,128,128)
}

// 实时演出的值房与守门战共享场景和门框碰撞面。局部 +Z 为后墙。
function makeWatchhouse(T,layer,actors,cam,surfaces){
 const {sin,cos,max,min,PI}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const X=1757,Y=0,Z=1645,center=V(X,Y,Z),stage=new T.Group();
 stage.name='值房 · 一纸遗诏';layer.add(stage);stage.position.copy(center);stage.visible=false;
 const space=new T.Scene(),garden=layer.parent;
 space.background=new T.Color(0x232331);space.fog=new T.FogExp2(0x482822,.022);
 space.add(new T.HemisphereLight(0xffe2c9,0xabc3ef,.215));
 const rim=new T.DirectionalLight(0xaebeee,.34);rim.position.set(-2,4,-3);space.add(rim);
 let kept=null;
 function render(renderer){
   if(!stage.visible)return false;
   cam.near=.026;cam.far=76;cam.updateProjectionMatrix();
   renderer.setRenderTarget(null);const before=renderer.autoClear;renderer.autoClear=true;
   renderer.render(space,cam);renderer.autoClear=before;return true
 }
 const cube=new T.BoxGeometry(1,1,1),plane=new T.PlaneGeometry(1,1),cache=new Map();
 let man,king,hat,flame,glow,bulb,fire,brush,ink,edict,shade,torch,letter,windowMat,painted=false,door=[],tears=0;
 let seed=987377;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 // Both passes use the same immutable maps. Generate in small strips
 // on the approach, or finish immediately if someone starts a replay.
 function* canvas(name,w,h,draw){
   const ready=surfaces.get(name);
   if(ready){seed=ready.seed;return ready.map}
   const a=document.createElement('canvas');a.width=w;a.height=h;
   yield* draw(a.getContext('2d'),w,h);
   const map=new T.CanvasTexture(a);
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   surfaces.set(name,{map,seed});yield;return map
 }
 function material(c){
   if(typeof c!=='number')return c;
   if(!cache.has(c))cache.set(c,new T.MeshStandardMaterial({color:c,roughness:.76,metalness:.07}));
   return cache.get(c)
 }
 function add(g,m,x,y,z,par=stage){
   const o=new T.Mesh(g,material(m));par.add(o);o.position.set(x,y,z);
   o.receiveShadow=false;o.castShadow=false;return o
 }
 function box(c,x,y,z,w,h,d,p=stage){const o=add(cube,c,x,y,z,p);o.scale.set(w,h,d);return o}
 function cyl(c,x,y,z,r,h,top=r,p=stage){return add(new T.CylinderGeometry(top,r,h,28),c,x,y,z,p)}
 const brass=0xba8148,coffee=0x4e2b22,umber=0x2a1916;
 function* scene(){
   const grain=yield* canvas('grain',1024,512,function*(g,w,h){
     g.fillStyle='#834931';g.fillRect(0,0,w,h);
     for(let i=0;i<4400;i++){
       if(i%700===0)yield;
       const v=rand(),x=rand()*w,y=rand()*h;
       g.beginPath();g.moveTo(x-220,y);g.bezierCurveTo(x-100,y+14*v,x+211,y-8,x+397,y+1);
       g.lineWidth=.25+v*1.36;g.strokeStyle=rand()<.46?'#301b1690':'#e29a5e25';g.stroke();
     }
   });
   const oak=new T.MeshStandardMaterial({map:grain,roughness:.68});
   const tiles=yield* canvas('tiles',1024,1024,function*(g,w,h){
     for(let i=0;i<8;i++)for(let j=0;j<8;j++){
        g.fillStyle=['#978679','#8c7c70','#a19488','#a69585'][(rand()*4)|0];
        g.fillRect(128*i,128*j,126,126);g.fillStyle='#403831';g.fillRect(128*i,128*j+126,128,2);g.fillRect(128*i+126,128*j,2,128)
     }
     for(let i=0;i<80000;i++){if(i%8300===0)yield;g.fillStyle=rand()>.5?'#362e241d':'#fff0da1d';g.fillRect(rand()*w,rand()*h,rand()*5,1.4)}
   });
   tiles.wrapS=tiles.wrapT=T.RepeatWrapping;tiles.repeat.set(3.6,7.4);
   box(new T.MeshStandardMaterial({map:tiles,roughness:.74}),0,-.07,-10,18,.14,31);
   const windowTex=yield* canvas('windowTex',512,768,function*(g,w,h){watchLattice(g,w,h,rand)});
   windowMat=new T.MeshBasicMaterial({map:windowTex});
   function panel(x,z,w,r=0,lit=true){
     const g=new T.Group();stage.add(g);g.rotation.y=r;g.position.set(x,0,z);
     box(oak,0,.52,0,w,1.04,.12,g);box(coffee,0,3.58,0,w,.86,.12,g);
     box(lit?windowMat:oak,0,2.08,0,w,2.14,.08,g);
     for(let j of [-1,1])box(umber,j*(w*.5-.044),1.97,0,.09,3.94,.19,g);
     for(let y of [.14,.96,1.05,3.13,3.29])box(umber,0,y,0,w,.076,.2,g);
     for(let j of [-1,1])box(0x593322,0,.56,j*.071,w-.26,.51,.046,g);
     return g
   }
   for(let i=-2;i<=2;i++){panel(i*1.48,4.35,1.48,0,abs(i)!==0);for(let side of [-1,1])panel(3.7*side,.6+i*1.5,1.5,PI/2)}
   const silk=yield* canvas('shades',384,256,function*(g,w,h){watchSilk(g,w,h,rand)});
   const shadePaper=new T.MeshBasicMaterial({map:silk});
   const halo=yield* canvas('halo',128,128,function*(g){watchGlow(g)});
   const haloMat=new T.SpriteMaterial({map:halo,opacity:.36,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
   for(let side of [-1,1]){
     panel(side*2.67,-3.1,2.06);const d=panel(side*.825,-3.1,1.65,0,false);door.push(d);
     cyl(0x633325,side*1.7,1.8,-3.1,.106,3.6);
     box(umber,side*4.6,2,-11.76,.23,4,17.5);
     for(let i=0;i<10;i++){
       const x=side*4.44,z=-4.23-i*1.73;
       panel(x,z,1.7,PI/2,i%3!==1);
       cyl(0x532225,x-.13*side,1.84,z+.84,.135,3.68)
     }
     box(0x302625,side*4.42,3.84,-12,2.54,.29,18).rotation.z=side*.26;
     box(0x251f21,side*4.42,3.52,-12,2.76,.16,18);
     // Close the narrow opening under each eave. From the courtyard
     // there should be mortar and shadow beside the window, not sky.
     box(coffee,side*4.034,1.912,-3.164,.838,3.871,.166);
     box(0x522418,side*3.769,1.84,-3.209,.16,3.67,.18);
     for(let j=0;j<2;j++){
       if(side<0&&j===1)continue;
       const chest=new T.Group();stage.add(chest);
       chest.position.set(side*(3.284-j*.29),0,-7.39-j*5.7);
       chest.rotation.y=side*(.082+.123*j);
       box(oak,0,.337,0,1.04,.637,1.56,chest);
       box(coffee,0,.518,0,1.076,.025,1.584,chest);
       box(0x4c291a,0,.68,0,1.121,.071,1.654,chest);
       for(const s of [-1,1]){
         box(coffee,0,.362,s*.676,1.058,.673,.044,chest);
         box(0x281e1a,0,.713,s*.676,1.131,.018,.044,chest)
       }
       box(brass,-side*.531,.527,0,.023,.167,.104,chest);
       box(coffee,-side*.551,.52,0,.023,.042,.061,chest)
     }
     for(let j=0;j<4;j++){
       const z=-6-j*3.69,x=3.72*side;cyl(0x2d1c15,x,3.16,z,.032,.88);
       add(new T.SphereGeometry(.217,24,18),shadePaper,x,2.87,z).scale.y=1.38;
       for(const sign of [-1,1]){
         cyl(umber,x,2.87+sign*.25,z,.126,.075);
         cyl(brass,x,2.87+sign*.228,z,.141,.017)
       }
       cyl(0x8c2717,x,2.40,z,.053,.338,.023);
       cyl(brass,x,2.527,z,.039,.037);
       const light=new T.Sprite(haloMat);light.position.set(x,2.87,z);light.scale.setScalar(1.25);stage.add(light)
     }
   }
   box(oak,0,3.61,-3.1,7.6,1,.28);box(umber,0,4.03,.67,8,.21,8);
   box(umber,0,1.895,-21,10,3.79,.2);
   for(const face of [-1,1])box(0x251e1c,0,4.04,-21+face,10.74,.217,2.37).rotation.x=.421*face;
   box(0x181419,0,4.505,-21,10.96,.169,.298);
   box(0x321e14,0,3.546,-18.93,10.78,.12,.2);
   for(let i=-2;i<=2;i++)panel(i*1.68,-20.82,1.7,0,i!==0);
   for(let i=-2;i<=2;i++)box(0x392421,0,3.79,i*1.56,7.6,.24,.21);
   const plume=yield* canvas('plume',256,256,function*(g,w,h){
     let r=g.createRadialGradient(128,128,0,128,128,127);r.addColorStop(0,'#fff');r.addColorStop(.19,'#ffffff88');r.addColorStop(1,'#ffffff00');g.fillStyle=r;g.fillRect(0,0,w,h)
   });
   function pool(x,z,w,d,y=.008,k=.83){
     const sh=add(plane,new T.MeshBasicMaterial({map:plume,transparent:true,color:0x120904,depthWrite:false,opacity:k}),x,y,z);
     sh.scale.set(w,d,1);sh.rotation.x=-PI/2;return sh
   }
   pool(.32,2.3,5.6,3.4);pool(.71,1.12,.84,.71,.014,.98);pool(1.01,2.21,.55,.55,.791,.87);pool(-.42,2.24,.45,.41,.791,.91);pool(-.84,1.41,1.42,1.16);
   for(let side of [-1,1])for(let j=0;j<4;j++)pool(side*3.39,-4-j*4.18,3.4,3.5);
   box(oak,.24,.745,2.45,2.08,.083,1.03);
   for(let x of [-.57,1.05])for(let z of [2.1,2.83]){box(coffee,x,.36,z,.106,.72,.11);box(brass,x,.14,z,.117,.047,.12)}
   box(coffee,.24,.625,2.15,1.72,.153,.107);
   box(0xaf7438,.24,.666,1.951,1.81,.016,.032);
   box(oak,.6,.457,3.31,.64,.078,.53);
   for(let x of [.35,.86])for(let z of [3.13,3.51])box(coffee,x,.217,z,.086,.434,.08);
   if(actors){
     const letterTex=yield* canvas('letterTex',3072,2048,function*(g){const w=1536,h=1024;g.scale(2,2);
       g.fillStyle='#ebcd86';g.fillRect(0,0,w,h);
       for(let i=0;i<60000;i++){if(i%8300===0)yield;g.fillStyle=rand()<.5?'#8c6f3b26':'#fff3d047';g.fillRect(rand()*w,rand()*h,2+5*rand(),1+rand())}
       g.strokeStyle='#915026';g.lineWidth=5;g.strokeRect(54,38,w-108,h-76);g.strokeRect(66,50,w-132,h-100);
       const lines=['朕死','無面目見祖宗於地下','自去冠冕','以髮覆面','任賊分裂朕屍','勿傷百姓一人'];
       let temper=g.createLinearGradient(0,0,w,h);temper.addColorStop(0,'#4622115b');temper.addColorStop(.3,'#e6c08e34');temper.addColorStop(.52,'#c8a45a66');temper.addColorStop(1,'#a3592f4a');
       g.fillStyle=temper;g.fillRect(0,0,w,h);
       for(let i=0;i<31567;i++){if(i%2200===0)yield;g.strokeStyle=rand()<.4?'#5237141a':'#fffdc923';g.lineWidth=rand()*1.26+.33;let x=rand()*w,y=rand()*h;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+2,y+1,x+rand()*8,y+rand()*4-2);g.stroke()}
       for(let j=0;j<=6;j++){
         let x=1359-194*j;g.lineWidth=1.19;g.strokeStyle='#821c145e';g.strokeRect(x-94,91,192,837)
       }
       for(let [i,line] of lines.entries()){
         g.textAlign='center';
         [...line].forEach((j,k)=>{
            g.save();g.translate(1346-194*i+rand()*14,176+k*96.+rand()*8);g.rotate(rand()*.11-.063);
            g.font=(97+rand()*13)+'px "Xingkai SC","Kaiti SC","STKaiti",serif';
            g.shadowColor='#251308a3';g.shadowBlur=2.4;g.fillStyle='#211910';g.scale(1+rand()*.122,.975);
            g.fillText(j,0,0);g.restore()
         })
       }
       g.fillStyle='#96291b';g.fillRect(142,747,137,148);g.strokeStyle='#ead69a';g.lineWidth=4;g.strokeRect(149,754,123,135);
       g.fillStyle='#ead69a';g.font='63px "Kaiti SC",serif';g.textAlign='center';
       for(const [j,ch] of [...'御筆之寶'].entries())g.fillText(ch,239-57*(j>>1),809+63*(j%2))
       for(let j=0;j<20000;j++){g.fillStyle='#b186503b';g.fillRect(rand()*w,rand()*h,rand()*2.6+1,rand()*3+1)}
     });
     letter=add(plane,new T.MeshStandardMaterial({map:letterTex,roughness:1}),.32,.794,2.425);
     letter.scale.set(.927,.62,1);letter.rotation.order='YXZ';letter.rotation.x=-PI/2;letter.rotation.y=.012;
   }
   for(let z of [2.038,2.815])box(0x976332,.36,.805,z,.72,.019,.026);
   cyl(0x15161b,-.42,.81,2.245,.156,.046).scale.z=.79;
   cyl(0x3e3c39,-.42,.838,2.245,.144,.012).scale.z=.79;
   cyl(0x101115,-.42,.846,2.245,.095,.008).scale.z=.84;
   ink=box(0x1e1816,-.42,.911,2.245,.036,.132,.027);
   brush=cyl(0xbb7b30,-.258,.807,2.465,.008,.322);brush.rotation.z=PI/2;brush.rotation.y=.61;
   for(let j=0;j<3;j++)box(0x232b3c,-.46,.813+j*.041,2.693,.3,.036,.235).rotation.y=j*.087;
   for(let y of [.81,.97,1.012])cyl(brass,1.017,y,2.217,y===.81?.135:.083,.03);
   cyl(brass,1.017,.903,2.217,.057,.16,.026);cyl(0xaf3a23,1.017,1.166,2.217,.048,.289);
   flame=add(new T.SphereGeometry(.027,16,12),new T.MeshBasicMaterial({color:0xffe9b9}),1.017,1.369,2.217);flame.scale.y=2.25;
   glow=new T.Sprite(new T.SpriteMaterial({map:plume,transparent:true,blending:T.AdditiveBlending,color:0xff872d,opacity:.56,depthWrite:false}));stage.add(glow);glow.position.copy(flame.position);glow.scale.set(.94,.94,1);
   bulb=new T.PointLight(0xffbf7a,4.65,5,1.56);bulb.position.set(.87,1.51,2.178);stage.add(bulb);
   fire=new T.PointLight(0xff7835,10,15,1.4);fire.position.set(1.8,3.2,-9);stage.add(fire);
   torch=new T.PointLight(0xc8d5f5,.66,9,1.7);torch.position.set(-1,2.9,-.7);stage.add(torch);
   if(!actors)return;
   yield;
   man=za({...rV(1,2),level:2});stage.add(man.g);
   king=actors.emperor();throneExpression(T,king.root.getObjectByName('夏朝冠 · 朱纬金顶').parent)(null);
   hat=king.root.getObjectByName('夏朝冠 · 朱纬金顶')?.clone(true);
   if(hat){hat.position.set(.71,.022,1.12);hat.rotation.y=.6;stage.add(hat)}
   const pole=V(),grip=V(),down=V(0,-1,0),q=new T.Quaternion();
   man.g.userData.storyHold=(side,arm,bend)=>{
     if(!painted||side<0)return;
     const w=man.g.worldToLocal(V(ink.position.x+X,.968+Y,ink.position.z+Z));
     arm.wrist.copy(w);bend?.set(.4,-.65,-.14)
   };
   man.g.userData.storyGrip=(side,hand)=>{
     if(!painted||side<0)return;
     hand.quaternion.setFromUnitVectors(down,grip.set(-.042,-.84,.391).normalize());hand.rotateY(-.71)
   };
 }
 const abs=Math.abs,cl=x=>max(0,min(1,x)),curve=x=>cl(x)**2*(3-2*cl(x));
 function light(t,off=false){
   const k=.88+.092*sin(t*13.1)+.045*sin(t*26.88)+.057*cos(t*5.5);
   bulb.intensity=(off?.03:2.73)*k;flame.visible=glow.visible=!off;
   fire.intensity=(off?15:8)*k;
   glow.material.opacity=.42*k;flame.scale.y=2.35*k;
   windowMat.color.setRGB(1,.87*k,.75*k)
 }
 const building=scene();
 function prepare(){return building.next().done}
 function open(entry=true){
   while(!prepare()){}
   if(!kept)kept=[cam.near,cam.far];space.add(layer);
   stage.visible=true;painted=entry;
   if(man)man.g.visible=king.root.visible=entry;
   if(hat)hat.visible=false;
   seal(entry?1:0)
 }
 // Both leaves turn about their jambs, rather than sliding over one
 // another. The bolt can only travel when the leaves meet.
 function seal(progress){
   for(let j=0;j<2;j++){
     const d=door[j],side=j?1:-1,angle=side*1.37*(1-progress);
     d.rotation.y=angle;
     d.position.set(side*(1.65-.825*cos(angle)),0,-3.1+side*.825*sin(angle))
   }
 }
 function off(){
   if(!stage.visible)return;
   stage.visible=false;garden.add(layer);
   if(king)king.root.visible=false;
   if(kept){[cam.near,cam.far]=kept;cam.updateProjectionMatrix();kept=null}
 }
 function view(a,b,angle){
   cam.position.copy(center).add(V(...a));cam.lookAt(V(...b).add(center));cam.userData.lens=cam.fov=angle+max(0,1-cam.aspect)*29;
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 }
 function play(t,last=false){
   light(t,last);painted=!last;king.root.visible=!last;
   if(hat)hat.visible=last;
   ink.visible=!last;man.g.visible=true;letter.visible=true;
   if(last){
     man.g.position.set(-.297,-.476,-.13);
     man.g.rotation.y=.35;man.g.userData.pillion={bank:0,twist:0,lower:.5,lean:.21+.19*curve((t-6)/4),fold:.72};
     man.pose({time:t,phase:0,dt:.032,speed:0,lower:.64});
     if(t<4.9)view([.33-.36*curve(t/5),.32,2.01],[.71,.146,1.12],34);
     else if(t<10)view([-.82,.863,2.33-.39*curve((t-5)/5)],[-.34,.972,-.14],25);
     else view([.07,1.43,-2.67],[0,1.02,1],43+5*curve((t-10)/3));
     return
   }
   const beat=curve((t-12)/2.2);
   man.g.rotation.y=.731;man.g.position.set(-.706,-.496,1.802);
   man.g.userData.pillion={bank:0,twist:0,lower:.33,lean:.13+beat*.108+.031*sin(t*2.16),fold:.69};
   ink.position.x=-.416+beat*.056*sin(4.47*t);ink.position.z=2.204+beat*.035*cos(t*4.47);
   man.pose({time:t,phase:0,dt:.032,speed:0,lower:.33});man.head.rotation.x-=.07+.032*sin(2.31*t);
   king.root.position.set(X+.563,Y+.51,Z+3.256);king.root.rotation.y=PI+.32;
   king.pose({time:t,ride:true,mount:1});
   letter.visible=t>2;
   if(t<4.5)view([-2.42+.34*curve(t/4.5),1.33,-1.96],[-.075,1.1,2.172],42);
   else if(t<8.1)view([-.112,1.379,1.27],[.501,1.408,3.24],28);
   else if(t<13.85)view([-.083,1.31,2.956],[-.819,1.019,1.706],24);
   else if(t<18)view([-1.32,1.56,.52],[-.018,1.08,2.38],35);
   else if(t<27.2)view([.17+.19*curve((t-18)/9.2),1.52,2.817],[.223,.81,2.439],34);
   else if(t<33.5)view([-.452,1.233,2.994],[-.685,1.02,1.7],31);
   else if(t<39.7)view([.615,.929,1.32],[.6,1.308,3.13],29);
   else view([-.95,1.63,3.15],[.08,1.13,-2.17],42)
 }
 const nav={
   floor:()=>Y,clear(x,z,y,r=.25){
     x-=X;z-=Z;
     if(z>-3.31)return z<1.41-r&&abs(x)<3.56-r&&(z>-2.83+r||abs(x)<1.62-r);
     return abs(x)<4.05-r&&z>-19.9
   },
   cameraReach(a,b){
     const d=a.distanceTo(b),z0=a.z-Z,z1=b.z-Z;
     if((z0+3.1)*(z1+3.1)<0){
       const u=(-3.1-z0)/(z1-z0);
       if(abs(a.x-X+(b.x-a.x)*u)>1.58)return max(0,d*u-.30)
     }
     return d
   },
   cameraLimit:()=>2.58,line:()=>true
 };
 return {open,off,play,view,render,light,seal,leaves:door,space,prepare,get letter(){return letter},get hat(){return hat},get flame(){return flame},get man(){return man},get king(){return king},nav,X,Y,Z,stage}
}


function makeLastWatch(T,engine,actors,sound,surfaces){
 const {cam,renderer:R}=engine,V=(...p)=>new T.Vector3(...p),{sin,cos,min,max,PI:pi}=Math;
 const s=x=>(x=max(0,min(1,x)),x*x*(3-2*x));
 const spare=new T.Group();engine.scene.add(spare);spare.visible=false;
 const H=makeWatchhouse(T,spare,actors,cam,surfaces);let scene=null,active=false,time=0,old;
 function prepare(){
   if(!H.prepare())return null;
   if(!scene){
     spare.add(H.king.root);
     scene=setup();
     spare.visible=false
   }
   return H
 }
 function start(){
  if(active)stop();
  while(!prepare()){}
  active=true;time=0;H.open();spare.visible=true;
  scene.draw(0);return 21.5
 }
 function stop(){
  if(!active)return;active=false;
  scene?.reset();spare.visible=false;H.off()
 }
 function tick(dt){
   const last=time;time+=dt;
   if(time>=21.5){stop();return true}
   for(const [point,fx] of [[.12,'stone'],[7.83,'stone'],[14.2,'enemy'],[20.82,'flame']])
     if(last<point&&time>=point)sound.play(fx,.33);
   scene.draw(time*24);
   return false
 }
 function setup(){
const masked=(scene)=>{scene.traverse(o=>{
 if(!o.isMesh||o.material?.transparent||o.material?.isMeshBasicMaterial)return;
 o.castShadow=o.receiveShadow=true
})};
function lightRig(stage,pos,aim,color,intensity,angle,far=8){
 let spot=new T.SpotLight(color,intensity,far,angle,.73,1.65);
 spot.position.set(...pos);spot.target.position.set(...aim);stage.add(spot,spot.target);
 spot.castShadow=false;spot.shadow.mapSize.set(2048,2048);spot.shadow.bias=-.00029;spot.shadow.normalBias=.0035;
 spot.shadow.camera.near=.16;spot.shadow.camera.far=far;spot.shadow.radius=3;return spot
}
function tangles(hd){
 const scar=new T.Group();hd.add(scar);
 const pts=[],sides=[],uv=[],idx=[],color=[],gray=new T.Color();
 let seed=37268,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 // Heavy falling locks with irregular leaf-shaped sections. Loose flyaways catch the rim light.
 for(let k=0;k<606;k++){
   const t=k/606,L=.189+rand()*.161,alpha=t*pi*2;
   let side=sin(alpha),f=cos(alpha),z1=.134*f,r1=.101*side,phase=rand()*pi*2,wave=.003*rand()+.0004;
   const tone=rand(),width=(k%4===0?.00045:.00171+.0024*rand())*(f>.52?.43:1);
   gray.setHex(tone>.94?0x241a16:tone>.71?0x171112:tone>.48?0x171010:0x0f0b0a);
   const curl=sin(7*alpha+1.97)*.013; r1+=.012*sin(alpha*11)*f**4+.006*rand();
   let path=new T.CatmullRomCurve3([V(.025*side,.121+rand()*.011,-.014+.025*f),V(r1*.583,.108+rand()*.009,z1*.627),V(r1*.823,.057,z1*.869),V(r1*.993,-.019,z1-.012),V(r1*1.02+curl,-.11,z1-.009),V(r1*1.09+curl,-L*.7,z1+.015+curl),V(r1*1.15+curl*1.3,-L,z1+.035+curl*3+.038*rand())]);
   for(let j=0;j<=17;j++){
     let r=j/17,b=path.getPoint(r),d=width*(1-r**3*.981);
     b.x+=sin(7*r+phase)*wave;b.z+=cos(16*r+phase)*wave;
     for(let a of [-1,1]){
       let m=pts.length/3;
       pts.push(b.x+a*d*f,b.y,b.z-a*d*side);color.push(gray.r,gray.g,gray.b);
       if(j&&a===1)idx.push(m-3,m-2,m,m-3,m,m-1)
     }
   }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setIndex(idx);geo.computeVertexNormals();
 const wig=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.18,roughness:.53}));scar.add(wig);
 const core=new T.Mesh(new T.SphereGeometry(1,48,38),new T.MeshStandardMaterial({color:0x101010}));core.scale.set(.084,.085,.112);core.position.set(0,.034,-.009);scar.add(core);return scar
}
let pa={}
function roomSetup(H){
  const paper=H.stage.children.find(x=>x.material?.map?.image?.width===3072);paper.rotation.y=.048;
  let j=0;
  pa.ruler=H.king.root.getObjectByName('夏朝冠 · 朱纬金顶').parent
  const {g}=H.man;
  const hat=H.stage.getObjectByName('夏朝冠 · 朱纬金顶');if(hat){hat.rotation.z=-.12;hat.position.y=-.026}

  const stick=H.stage.children.find(x=>x.scale.x===.036&&x.scale.z===.027);
  if(stick){
   stick.scale.y=.164;stick.position.y=.928;
   g.userData.storyHold=(side,arm,bend)=>{
     if(side<0)return;
     const a=g.worldToLocal(V(H.X+stick.position.x-.018,.993,H.Z+stick.position.z-.019));arm.wrist.copy(a);
     bend?.set(.12,-1,-.47)
   }
  }
  g.userData.storyGrip=(side,hand,support,index)=>{
    if(side<0)return;
    hand.quaternion.setFromUnitVectors(V(0,-1,0),V(-.08,-.613,.79).normalize());
    hand.rotateY(-1.42);
    const f=support.tools?.[index]?.mesh?.morphTargetInfluences;
    if(f)f[4]=.77
  };
  if(!H.stage.getObjectByName('灯台暖光')){
   const l=new T.PointLight(0xffce98,.36,2.85,1.86);l.name='灯台暖光';l.position.set(-.26,1.29,2.38);H.stage.add(l);
  }
}
 roomSetup(H);
 const {king,stage,man,space,hat,letter}=H,hd=pa.ruler,hero=man.head;
 const shot=shootShun(T,man);
  fitPlayer(T,hd,'k');fitPlayer(T,hero,'s');
 const crown=hd.getObjectByName('夏朝冠 · 朱纬金顶'),locks=tangles(hd),queue=hd.parent.getObjectByName('后辫');
 king.root.parent.visible=true;const center=stage.position;
 const {X,Z}=H; const relative=(o,v=V())=>o.localToWorld(v).sub(center);
 const dof=(o,f=.08)=>-o.getWorldPosition(V()).applyMatrix4(cam.matrixWorldInverse).z-f;
 const light=lightRig(stage,[1.53,1.73,1.918],[.3,1.05,2.57],0xffbb6e,6.1,.951,4.52);
 const cold=lightRig(stage,[-1.39,2.33,3.82],[-.432,1.19,1.63],0x90c2ff,5.48,.83,5.9);
 const hot=new T.PointLight(0xff8a36,3.8,4,1.83);hot.position.set(-2.31,1.91,2.875);stage.add(hot);
 const board=stage.children.find(x=>x.scale.x===2.08);
 const p=stage.children.find(x=>x.scale.x===.036&&x.scale.z===.027);
 // Cut silk and paper diffuse the moving fire from the courtyard.
 const curtain=new T.Group();stage.add(curtain);
 const gauze=document.createElement('canvas');gauze.width=1024;gauze.height=1024;
 const ctx=gauze.getContext('2d'),grad=ctx.createRadialGradient(524,614,44,524,514,665);
 grad.addColorStop(0,'#ffcf87');grad.addColorStop(.49,'#e6a15f');grad.addColorStop(.85,'#873b1a');grad.addColorStop(1,'#472219');
 ctx.fillStyle=grad;ctx.fillRect(0,0,1024,1024);
 let seed=7373;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let j=0;j<1024;j++){ctx.fillStyle=rand()>.5?'#7320121c':'#fcda8917';ctx.fillRect(j,0,1,1024);ctx.fillRect(0,j,1024,1)}
 for(let j=0;j<28000;j++){ctx.fillStyle=rand()>.61?'#55270e20':'#ffe79d29';ctx.fillRect(rand()*1024,rand()*1024,rand()*1.4,rand()*11)}
 const net=new T.CanvasTexture(gauze);net.colorSpace=T.SRGBColorSpace;
 const cloth=new T.MeshBasicMaterial({map:net,side:T.DoubleSide});
 const sill=new T.MeshStandardMaterial({color:0x361715,roughness:.57});
 const flat=(x,y,z,w,h,d,m=sill,par=curtain)=>{let obj=new T.Mesh(new T.BoxGeometry(w,h,d),m);obj.position.set(x,y,z);par.add(obj);return obj};
 const scr=flat(-1.425,1.72,3.883,3.87,3.56,.017,cloth);
 for(let j=0;j<3;j++)flat(-3.1+(j===1?2.73:1.82*j),1.71,3.862,.056,3.67,.054);
 for(let j=0;j<3;j++)flat(-1.39,.047+j*1.55,3.847,3.68,.059,.06);
 for(let j=0;j<16;j++){
  flat(-3.1+j*.219,3.27,3.82,.024,.92,.06);
  flat(-3.1+j*.219,.216,3.82,.024,.39,.06)
 }
 flat(-1.44,2.88,3.82,3.81,.052,.065);
 flat(-1.44,.405,3.82,3.81,.049,.064);
 const post=new T.Mesh(new T.CylinderGeometry(.109,.119,3.8,37),sill);post.position.set(.288,1.901,3.19);curtain.add(post);
 flat(-1.5,3.17,3.18,4.33,.25,.217);
 const drape=new T.Mesh(new T.PlaneGeometry(2.93,3.18,40,30),new T.MeshBasicMaterial({map:net,color:0xd08a68,side:T.DoubleSide,transparent:true,opacity:.163,depthWrite:false}));drape.position.set(-1.48,1.62,2.38);curtain.add(drape);
 const shade=new T.MeshBasicMaterial({color:0x28160f,side:T.DoubleSide});
 const intone=new T.MeshBasicMaterial({color:0x200f0a,side:T.DoubleSide});
 const sash=flat(-1.191,2.647,3.15,.04,1.113,.036,intone);
 const hem=flat(-1.82,1.48,2.16,.054,3.11,.048,intone);
 hem.visible=false;
 // Half-open gauze curtain and a scorched fringe.
 const red=new T.MeshStandardMaterial({color:0x641913,roughness:.94,side:T.DoubleSide});
 const curtains=[];
 for(let sign of [-1,1]){
  const geom=new T.PlaneGeometry(.732,3.73,48,23);
  const obj=new T.Mesh(geom,red);obj.position.set(-1.356+sign*1.592,1.78,2.45);curtain.add(obj);curtains.push([geom,sign]);
 }
 const flicker=new T.PointLight(0xff933d,0,3,1.41);flicker.position.set(-1.64,1.85,3.546);stage.add(flicker);
 masked(space);H.flame.castShadow=false;
 const shirt=hd.parent;const falling=hat;
 const capQ=hat.quaternion.clone();
 const horn=stage.children.find(x=>x.isLight&&x.color.getHex()===0xc8d5f5);
 let tender=true;const whisk=man.g.userData.storyHold;
 man.g.userData.storyHold=(side,arm,bend)=>{if(!curtain.visible&&tender)whisk?.(side,arm,bend)};
 const original=king.root.parent;let oldshade=[];
 const saveEyes=hero.userData.glance;
 const oldTake=shirt.userData.storyHold;
 let shadowed=false;
 function reset(){
    if(p)p.visible=true;shirt.userData.storyHold=oldTake;shirt.userData.pillion=null;
    for(let [o,m] of oldshade)o.material=m;
    shadowed=false;oldshade=[];
 }
 function draw(i){
   const t=i/24,now=14+t,u=(i-382)/134;
   const conf=i>=382,raw=i>=219&&i<278;
   curtain.visible=conf||raw;
   tender=i<174;flicker.intensity=0;light.position.set(1.53,1.73,1.918);light.target.position.set(.3,1.05,2.57);H.play(now,false);man.g.visible=!raw;if(i>=329&&i<382)king.root.visible=false;
   if(queue)queue.visible=!(conf||raw);
   locks.visible=conf||raw;for(const name of ["东珠朝珠","珍珠领扣"]){const o=hd.parent.getObjectByName(name);if(o)o.visible=!(conf||raw)}crown.visible=!(conf||raw);
   const rx=1+.046*sin(t*16.1)+.026*cos(t*31.6)+.091*sin(7.1*t);
   light.intensity=rx*4.23;hot.intensity=rx*3.38;
   const look=i>328?s((i-340)/29):0;
   shot(now,1,-.78+.15*sin(.9*t)+1.71*look);
   hero.rotation.x+=.035*sin(t*1.44)-.53*look;
   hero.rotation.y+=.134*look;hero.rotation.z+=.046*look;hero.userData.neck?.(man.g.getObjectByName("人物 · 椭圆颈部"),man.costume.collar);
   hd.rotation.x+=.077+.117*s(t/4.7)+.023*sin(2.4*t);
   hd.rotation.y+=.209-.342*s((t-.68)/3.1);
   hd.userData.say?.(i<107?.087+.126*cos(t*14.12):.04,.12,t,.12,.04);
   if(!conf){
    const close=m=>Math.exp(-Math.pow((t-m)/.071,2.));
    hd.userData.sculpt.act({t,open:i<107?.094+.109*cos(t*14.12):.036,worry:.59,up:-.57,look:.17,joy:-.14,wide:-.11,grief:.17,blink:max(raw?.72:0,close(1.05),close(3.13),close(6.86)),heat:.67});
    hero.userData.sculpt.act({t,open:.116+.064*sin(t*8.5)+.201*look,worry:.549+.581*look,up:-.47+1.12*look,look:-.442+.33*look,joy:-.26,wide:.51*look,blink:max(close(2.19),close(14.28)),heat:.85,tear:7.19*look})
   }
   let d=1.8,g=.012;
   if(i<61){
    let v=i/61;
    H.view([-1.732+.42*v,1.448+.072*v,.011+.282*v],[.117,1.02,2.488],39-2*v);
    d=dof(hd);g=.0047
   }else if(i<114){
    let v=(i-61)/53,aim=relative(hd,V(-.03,.035,.016));aim.y+=.01;
    H.view([-.514+.105*v,1.202+.042*v,2.16+.073*v],aim.toArray(),23.6-1.4*v);
    d=dof(hd);g=.018;
   }else if(i<174||i>=278&&i<329){
    let first=i<174,v=first?(i-114)/60:(i-278)/51,tx=first?.58-.113*v:.174-.098*v;
    H.view([tx+(first?-.038:.132),(first?1.43:1.408)-.024*v,2.664],[tx,.795,first?2.485:2.472],first?61:50);
    d=cam.position.distanceTo(V(X+tx,.799,Z+2.436));g=.012;
   }else if(i<219){
    const v=(i-174)/45,dt=(i-187)/34;
    hat.visible=true;light.position.set(.89,1.423,1.38);light.target.position.set(.68,.154,1.16);light.intensity=1.36;king.root.visible=false;man.g.visible=false;
    let bounce=dt<0?max(0,1.11-3.78*(dt+.542)**2):.067*Math.exp(-dt*5.7)*Math.abs(Math.sin(dt*17.7));
    const angle=dt<0?-.37+.254*dt:-.52*cos(14.3*dt)*Math.exp(-dt*4.1);
    const tilt=dt<0?.27:.23*cos(19*dt)*Math.exp(-dt*3.4);
    hat.position.set(.648+.287*(1-Math.exp(-1.55*dt)),max(0,bounce)-.054+.192*Math.hypot(angle,tilt),1.22+.039*v);
    hat.rotation.set(tilt,.611+.734*Math.exp(-1.41*dt),angle,'YXZ');
    H.view([.288+.272*v,.185+.062*v,.119+.173*v],[.719+.135*v,.087,1.211],29.9-3.39*v);
    d=dof(hat,.005);g=.014
   }else if(raw||conf){
    if(!shadowed&&conf){
     shadowed=true;
     king.root.traverse(o=>{if(o.isMesh){oldshade.push([o,o.material]);o.material=shade}});
     shirt.userData.storyHold=(side,arm,pole)=>{arm.wrist.set(.214*side,.778,.065);pole.set(side*.08,-.6,-.1)};
    }
    const v=raw?(i-219)/59:u;
    const shake=conf?0:.023*sin(t*3.1);
    king.root.position.set(X -1.217,conf?.649:0,Z+3.104);king.root.rotation.y=pi-.47-.16*s(v);
    shirt.userData.pillion={lean:.037,bank:-.038,twist:.02,lower:.308};
    king.pose({time:conf?34:now,ride:false});hd.rotation.x=.45+(raw?.262*s(v):.21)+shake;hd.rotation.z=.11;
    hd.userData.blink?.(.32+.39*s(v));locks.rotation.x=-.398-.222*s(v)+.018*cos(t*3.72);locks.rotation.z=.052*sin(2.68*t)+.018*cos(10.4*t);
    sash.visible=conf;hat.visible=true;hat.rotation.set(.008,.6,.006);hat.position.set(.915,-.053,1.235);
    drape.visible=conf;cloth.color.setRGB(.82*rx,(raw?.51:.483)*rx,.289*rx);
    flicker.intensity=rx*(conf?2.1:2.15);
    hot.intensity=raw?.217:.22;light.intensity=conf?1.26:2.58;
    for(const [geo,sn] of curtains){
      let po=geo.attributes.position;
      for(let j=0;j<po.count;j++){let x=po.getX(j),y=po.getY(j),a=(1.91-y)*.267;
        po.setZ(j,.089*sin(29*x+.66*sin(t+y)+.58*cos(3*y+t))+.167*a*sin(t*2.91-y*.53));
      }
      po.needsUpdate=true;geo.computeVertexNormals();
    }
    if(raw){
     const focus=relative(hd);let ax=focus.clone();ax.y-=.08;
     H.view([-1.607+.51*v,1.34-.22*v,1.713-.036*v],ax.toArray(),22.1-2.84*v);d=dof(hd,.057);g=.016;
    }else{
     if(p)p.visible=false;
     man.g.position.set(-.321,-.531,-.384);man.g.rotation.y=-.21;
     man.g.userData.pillion={lean:.17+.31*s((v-.39)/.57),bank:.018,lower:.33,twist:.03,fold:.77};
     man.pose({time:now+.11,phase:0,speed:0,dt:.041,lower:.21});hero.rotation.x-=.56*(1-s((v-.41)/.45));
     H.view([-.619+.032*v,1.14-.177*v,-2.09-.89*v],[-.939,1.66-.159*v,2.935],39.9+2.4*v);
     d=dof(hd,0);g=.009;

    }
   }else{
    const v=(i-329)/53;if(p)p.visible=false;
    let aim=relative(hero);aim.y+=.019;
    H.view([-.271-.197*v,1.197+.072*v,2.943-.231*v],aim.toArray(),25-3.5*v);
    d=dof(hero);g=.017
   }
   if(i===329)flicker.intensity=0;
   R.shadowMap.needsUpdate=true;
 }
 return {draw,reset}
 }
 return {start,tick,stop,prepare,render(){H.render(R)}}
}

// The long last approach is already in the garden. Ask the driver to
// prepare just the visible gate district and the two small room passes.
// References are submitted to compile only, never reparented or drawn.
function* prepareLastRide(T,engine,{west,room,watch,cast,surfaces,coda}){
 const {renderer:R,scene,cam}=engine;
 const lights=(base,...parts)=>{
   const sky=new T.Scene();
   sky.fog=base.fog;sky.environment=base.environment;
   base.traverseVisible(o=>{if(o.isLight)sky.children.push(o)});
   for(const p of parts)p.traverse(o=>{if(o.isLight)sky.children.push(o)});
   return sky
 };
 function* prime(sky,objects,linear){
   const seen=new Set(),items=[];
   for(const part of objects)part.traverse(o=>{
     if(!(o.isMesh||o.isSprite||o.isPoints||o.isLine)||!o.material)return;
     if(seen.has(o.material))return;
     seen.add(o.material);items.push(o)
   });
   yield;
   const target=linear?new T.WebGLRenderTarget(1,1,{depthBuffer:false}):null;
   try{
     for(let i=0;i<items.length;i++){
       const o=items[i],n=R.info.programs?.length;
       const before=R.getRenderTarget();
       try{
         if(target)R.setRenderTarget(target);
         R.compile(o,cam,sky)
       }finally{if(target)R.setRenderTarget(before)}
       // Common materials often share a program. Spend a frame only
       // on a new one, with a hard limit on traversal per frame.
       if(i%4===3||R.info.programs?.length!==n)yield
     }
   }finally{target?.dispose()}
 }
 function* buildings(names){
   const groups=[];
   for(const [name,level] of names){
     const model=engine.palace?.prepareLevel?.(name,level);
     if(model)groups.push(model);
     yield
   }
   return groups
 }
 // Wait until the gate camera is finished. Otherwise the roofs of the
 // hall would be evicted as the camera turns away down the alley.
 if(coda){
   let embers;
   while(!(embers=coda.prepare()))yield;
   const hall=yield* buildings([['正大光明殿',2],['西配殿',2],['出入贤良门',2],['北楼门',2]]);
   const trees=scene.children.filter(o=>/Garden trees|九洲清晏|水木明瑟|檐下盆松/.test(o.name));
   const fire=lights(scene);
   fire.children=fire.children.filter(o=>o.name!=='檐口散光');
   yield* prime(fire,[embers,...hall,...trees],true);
   return
 }
 if(west){
   while(!west.prepare())yield;
   // At the fold the lens faces north across the water. Include the
   // visible roofs in that second angle and the posts in the foreground.
   const street=scene.children.filter(o=>
     /大宫门|御河|正大光明|勤政親賢|宫墙|踏步|砖石|中轴宫灯|宫门铜缸|西值房|朝房|右门|馆阁书事|v137 activities/.test(o.name)||
     /万方安和|武陵春色|长春仙馆|杏花春馆|澹泊寧靜|寿山/.test(o.name));
   const gate=yield* buildings([['大宫门',2],['外西朝房',2],['外西朝房',1],['右门',2],['值房',2],['正大光明殿',1],['正大光明殿',2]]);
   yield* prime(lights(scene),[west.objects,...gate,...street],true)
 }
 const uploaded=new Set();
 function* warmMaps(){
   if(!R.initTexture)return;
   for(const {map} of surfaces.values()){
     if(uploaded.has(map))continue;
     uploaded.add(map);R.initTexture(map);yield
   }
 }
 while(!room.prepare())yield;
 yield* warmMaps();
 const roomLights=lights(room.space,room.stage);
 // The entrance light follows the group from horse to threshold.
 roomLights.add(new T.PointLight(0xffcc94,5.21,8,1.85));
 yield* prime(roomLights,[room.stage,...cast],false);
 if(watch){
   let house;
   while(!(house=watch.prepare()))yield;
   yield* warmMaps();
   yield* prime(lights(house.space,house.stage),[house.stage,house.king.root],false)
 }

}
