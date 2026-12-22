// Material targets on garden approaches. Every hard point has an alternate
// close interaction, so an empty gun cannot strand a player on either route.
function makeSignals(T,layer,nav){
 const root=new T.Group();root.name='路哨 · 幡索与信灯';layer.add(root);root.visible=false;
 const {PI,sin,cos,min,max,exp}=Math;
 const strut=new T.BoxGeometry(1,1,1),round=new T.CylinderGeometry(1,1,1,24),ball=new T.SphereGeometry(1,24,16);
 const group=(host,x=0,y=0,z=0)=>{const n=new T.Group();host.add(n);n.position.set(x,y,z);return n};
 function texture(cloth){
   const c=document.createElement('canvas');c.width=256;c.height=256;
   const p=c.getContext('2d');p.fillStyle=cloth?'#9c2419':'#824d30';p.fillRect(0,0,256,256);
   let seed=1703;const r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
   for(let i=0;i<1950;i++){
     const x=r()*256,y=r()*256; p.fillStyle=r()>.5?'#ffe0a924':'#21080638';
     p.fillRect(x,y,cloth?1:r()*2,cloth?2+r()*8:r()*59);
   }
   if(cloth){
     p.lineWidth=4;p.strokeStyle='#d8aa57';p.strokeRect(6,6,244,244);p.strokeRect(15,15,226,226);
     p.translate(125,128);p.rotate(.785);p.lineWidth=12;p.strokeRect(-59,-59,118,118);
     p.fillStyle='#f2cd77';p.fillRect(-22,-22,44,44)
   }
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
 }
 const mat=(color,metalness=.14,roughness=.65,more={})=>new T.MeshStandardMaterial({color,metalness,roughness,...more});
 const wood=mat(0xfacf9f,.05,.84,{map:texture(false)}),iron=mat(0x282826,.43,.38),gold=mat(0xd59a49,.51,.33),edge=mat(0x89572c,.46,.47),
   scarlet=mat(0x941909),knot=mat(0xceb387,.01,.9),dark=mat(0x362219),cloth=mat(0xffffff,.03,.87,{map:texture(true),side:T.DoubleSide});
 const make=(host,g,m,x,y,z,w,h,d)=>{
    const o=new T.Mesh(g,m);host.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;return o
 };
 const box=(host,m,x,y,z,w,h,d)=>make(host,strut,m,x,y,z,w,h,d);
 const rod=(host,m,x,y,z,w,h)=>make(host,round,m,x,y,z,w,h,w);
 const disc=(host,m,x,y,z,r,w)=>{const q=rod(host,m,x,y,z,r,w);q.rotation.x=PI/2;return q};
 const ring=(host,m,x,y,z,r,w)=>make(host,new T.TorusGeometry(r,w,8,40),m,x,y,z,1,1,1);
 const sphere=(host,m,x,y,z,w,h,d)=>make(host,ball,m,x,y,z,w,h,d);
 const units={};
 // With the light on or off, the garden has the same lighting program.
 // The silk gives off light. A soft, warm pool follows the paving under
 // the stand, including slopes. Do not bridge a step or project onto
 // a second floor. Geometry is shared by all nine signal stations.
 function lampLight(u,globe){
   const {base,part}=u;
   const anchor=group(layer);anchor.add(base);anchor.name='灯架与落在脚边的光';anchor.visible=false;
   const aura=thresholdHalo(T,part);aura.position.y=-.402;
   const glow=new T.MeshBasicMaterial({map:aura.material.map,transparent:true,depthWrite:false,
     color:0xffae77,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
   const ground=new T.PlaneGeometry(4.43,4.43,18,18).rotateX(-PI/2);
   const floor=new T.Mesh(ground,glow);base.add(floor);
   const att=ground.attributes.position,original=ground.index.array.slice(),v=new T.Vector3();
   const lit=globe.emissiveIntensity,cream=mat(0xefd998,.07,.79),silk=mat(0x243d40,.07,.89,{emissive:0x0a1518});
   // The lower door slides up. A bright wick and its brass lip stay on
   // the lamp, so opening a lantern cannot pull the wick through paper.
   const port=group(part,0,-.573,.265);
   box(port,mat(0x251509,.19,.82,{emissive:0x462109}),0,.007,0,.185,.192,.106);
   box(port,gold,0,-.081,.04,.182,.011,.086);
   for(const d of [-1,1])box(port,edge,.087*d,0,.035,.013,.172,.016);
   rod(port,dark,0,-.047,.066,.009,.043);
   const flame=sphere(port,new T.MeshBasicMaterial({color:0xfff0aa}),0,-.006,.066,.014,.042,.011);
   // A yellow tongue tapering above the charred thread.
   const point=new T.SphereGeometry(1,14,12);
   const verts=point.attributes.position;
   for(let i=0;i<verts.count;i++){
     const y=verts.getY(i),w=.91-.71*y;
     verts.setXYZ(i,verts.getX(i)*w+.13*y*y,y,verts.getZ(i)*w)
   }
   flame.geometry=point;
   const ember=thresholdHalo(T,port);ember.position.set(0,-.014,.084);ember.scale.setScalar(.267);
   const brass=mat(0xe39b43,.46,.52,{emissive:0x452106});
   const shutter=group(port,0,0,.091);
   for(const d of [-1,1])box(shutter,brass,.068*d,0,.012,.006,.154,.006);
   box(shutter,scarlet,0,0,0,.163,.154,.018);
   for(const d of [-1,1])box(shutter,gold,0,d*.061,0,.162,.009,.025);
   disc(shutter,gold,0,0,.013,.024,.023);
   let arm=null;
   function sleeve(){
     const joint=group(base);
     const skin=mat(0xe8ae86,.01,.82,{vertexColors:true,emissive:0x552a15});
     const palm=new T.Mesh(BDA(0),skin);joint.add(palm);
     const sleeve=group(joint);
     const cloth=new T.Mesh(new T.CylinderGeometry(.109,.051,.732,18),silk);
     sleeve.add(cloth);cloth.position.y=.382;
     rod(sleeve,cream,0,.014,0,.052,.021);rod(sleeve,gold,0,.03,0,.055,.006);
     const up=new T.Vector3(0,1,0),away=new T.Vector3(.75,-.64,.885).normalize();
     joint.quaternion.setFromUnitVectors(up,away);palm.rotation.y=-.48;
     return {joint,palm,skin}
   }
   const ease=k=>(k=max(0,min(1,k)),k*k*(3-2*k));
   let live=false,shot=false,since=0,reach=0,press=0,drop=0;
   const shade=new T.Mesh(new T.PlaneGeometry(1.52,.96).rotateX(-PI/2),new T.MeshBasicMaterial({
     map:aura.material.map,transparent:true,depthWrite:false,color:0x1b1310,
     polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
   base.add(shade);
   const eye=new T.Vector3(),centre=new T.Vector3();
   function place(){
     live=true;shot=false;since=reach=press=0;
     base.visible=anchor.visible=true;
     anchor.position.copy(root.position);anchor.rotation.y=root.rotation.y;anchor.updateMatrixWorld(true);
     eye.set(.22,1.599,1.01).applyMatrix4(anchor.matrixWorld);
     centre.set(.047,1.349,.23).applyMatrix4(anchor.matrixWorld);
     for(let i=0;i<att.count;i++){
       v.set(att.getX(i),0,att.getZ(i)).applyMatrix4(anchor.matrixWorld);
       const h=nav.floor(v.x,v.z,v.y)-v.y;
       att.setY(i,Number.isFinite(h)?h+.019:-9)
     }
     // Sample the landing below the centre of the rolled lantern.
     const paving=(x,z)=>{
       v.set(x,0,z).applyMatrix4(anchor.matrixWorld);
       const dy=nav.floor(v.x,v.z,v.y)-v.y;
       return Math.abs(dy)<.39?dy:0
     };
     const bottom=paving(.48,.1);
     drop=2.19-.323-bottom;
     shade.position.set(.48,bottom+.022,.1);
     shade.rotation.set(-Math.atan2(paving(.48,.38)-paving(.48,-.18),.56),
       0,Math.atan2(paving(.88,.1)-paving(.08,.1),.8));
     const a=ground.index.array;
     for(let i=0;i<a.length;i+=3){
       const x=att.getY(original[i]),y=att.getY(original[i+1]),z=att.getY(original[i+2]);
       const bad=max(x,y,z)-min(x,y,z)>.24||max(x,y,z)>.78||min(x,y,z)<-.78;
       for(let j=0;j<3;j++)a[i+j]=original[i+(bad?0:j)]
     }
     att.needsUpdate=ground.index.needsUpdate=true;ground.computeBoundingSphere();
   }
   function extinguish(hit){
     shot=hit;live=false;since=0
   }
   function frame(dt,t,p){
     if(!anchor.visible)return;
     if(!live&&p&&Math.hypot(p.x-anchor.position.x,p.z-anchor.position.z)>39){hide();return}
     if(!live)since+=dt;
     const heat=live?1:1-ease(since/.142);
     const lift=ease((press-.12)/.43),fall=shot?min(1,since/.532):0;
     const bounce=fall===1?sin((since-.532)*23)*.123*exp(-6.1*(since-.532)):0;
     const swing=.049*sin(t*2.38);
     part.rotation.z=swing*(1-reach)+fall*1.53-.052*lift+bounce;
     u.string.position.y=2.33-.083*lift;
     u.string.scale.y=.36+.166*lift;
     part.position.set(.078*fall,2.19-.166*lift-drop*fall*fall+Math.abs(bounce),.1*fall);
     shade.visible=fall>.65;shade.material.opacity=.79*ease((fall-.65)/.35);
     const blink=1+.039*sin(t*13.7);
     globe.emissiveIntensity=lit*heat*blink;
     glow.opacity=.295*heat*blink;floor.visible=heat>0;
     aura.material.opacity=.264*heat*blink;aura.visible=heat>0;
     flame.visible=live;flame.scale.y=(.044+.011*sin(t*18))*(1-.682*ease((press-.64)/.36));
     ember.visible=live;ember.material.opacity=lift*.49*blink;
     flame.position.y=-.031+flame.scale.y*.71;
     flame.rotation.z=.14*sin(t*16.82)-.23*ease((press-.38)/.42);
     shutter.position.y=.172*lift;
     if(arm)arm.joint.visible=false;
     if(press>.16){
       if(!arm)arm=sleeve();
       const {joint,palm,skin}=arm;
       const grasp=ease((press-.55)/.327),hand=ease((press-.16)/.499);
       joint.visible=true;
       joint.position.set(.546-.491*hand,1.035+.412*hand,.716-.314*hand);
       palm.morphTargetInfluences[4]=.09+.53*grasp;
       skin.emissive.setRGB(.036+.176*heat,.019+.068*heat,.013+.018*heat);
     }
   }
   function attend(pressure,show){
     if(!anchor.visible)return 0;
     press=show&&!shot?(live?pressure:1-ease((since-.048)/.296)):0;
     reach=show&&!shot?(live?ease(press/.388):1-ease((since-.155)/.306)):0;
     return reach
   }
   function hide(){anchor.visible=live=false;press=reach=0}
   return {anchor,eye,centre,place,attend,extinguish,hide,frame,get lit(){return live},get reach(){return reach}}
 }

 function post(parent,x,h){
   box(parent,wood,x,h*.5,0,.12,h,.133);
   for(const y of [.18,.35,h-.13])box(parent,iron,x,y,0,.139,.052,.15);
   box(parent,dark,x,.076,0,.31,.152,.77);
   rod(parent,gold,x,h+.01,0,.081,.042);
 }
 for(const type of ['lamp','gong','flag','lock']){
   const base=group(root),part=group(base);
   const u=units[type]={base,part};
   base.visible=false;
   if(type==='lamp'){
     post(base,-.52,2.67);
     box(base,wood,-.14,2.54,0,1.29,.099,.124);
     box(base,iron,-.34,2.32,0,.061,.55,.077).rotation.z=-.85;
     u.string=rod(base,knot,0,2.33,0,.016,.36);
     part.position.y=2.19;
     const globe=mat(0xfe652d,.02,.72,{emissive:0xff3508,emissiveIntensity:1.37});
     sphere(part,globe,0,-.403,0,.298,.385,.298);
     for(let j=0;j<8;j++){
       const r=group(part,0,-.403);r.rotation.y=PI*j/8;
       ring(r,scarlet,0,0,0,.30,.006).scale.y=1.28
     }
     for(const j of [-.066,-.74]){
       rod(part,edge,0,j,0,.176,.115);rod(part,gold,0,j+.044,0,.181,.017)
     }
     rod(part,scarlet,0,-.954,0,.04,.34);rod(part,gold,0,-.854,0,.059,.064);
     u.light=lampLight(u,globe);
     u.y=1.79;u.w=.318;u.h=.417;
   }else if(type==='gong'){
     for(const x of [-.72,.72]){
        post(base,x,2.19);rod(part,knot,x*.39,-.175,0,.016,.36);
        for(const k of [-1,1])rod(base,wood,x,.307,.15*k,.036,.61).rotation.x=-k*.526;
     }
     box(base,wood,0,2.065,0,1.89,.11,.12);part.position.y=2.016;
     disc(part,edge,0,-.759,0,.530,.118);disc(part,gold,0,-.759,.057,.509,.055);
     for(const r of [.24,.31,.489])ring(part,edge,0,-.759,.083,r,.008);
     sphere(part,gold,0,-.759,.057,.231,.231,.117);
     for(let j=0;j<18;j++)disc(part,edge,.40*cos(j*PI/9),-.759+.40*sin(j*PI/9),.083,.014,.012);
     box(base,dark,.699,.711,.108,.042,.699,.047).rotation.z=-.15;
     sphere(base,scarlet,.744,1.041,.11,.088,.089,.088);
     u.y=1.257;u.w=.525;u.h=.525;
   }else if(type==='flag'){
     post(base,-.29,3.71);rod(base,edge,-.29,3.8,0,.106,.194);sphere(base,gold,-.29,3.97,0,.081,.14,.081);
     rod(base,knot,-.103,1.975,0,.014,3.19);box(base,gold,-.195,3.565,0,.33,.062,.125);
     const sheet=new T.PlaneGeometry(1.48,.857,24,10),banner=make(part,sheet,cloth,.665,2.906,0,1,1,1);
     u.nodes=sheet.attributes.position;u.nodes.setUsage(T.DynamicDrawUsage);
     banner.frustumCulled=false;
     for(const y of [2.48,3.33])box(part,gold,.024,y,0,.224,.051,.051);
     const eye=group(base,0,1.609,0);u.eye=eye;
     ring(eye,gold,0,0,0,.193,.043);disc(eye,scarlet,0,0,0,.168,.083);disc(eye,gold,0,0,.045,.078,.026);
     box(eye,scarlet,0,-.311,0,.1,.24,.067);u.y=1.609;u.w=.264;u.h=.28;
   }else{
     const body=group(base);
     const feet=[];
     for(const x of [-.53,.53])for(const z of [-.309,.309])feet.push(box(body,dark,x,.176,z,.167,.352,.181));
     const support=group(body),blocks=[];
     for(let j=0;j<9;j++)blocks.push(box(support,j%2?wood:dark,(j-4)*.152,0,0,.154,1,.74));
     u.stand=()=>{
       const sample=(x,z)=>{
         const v=new T.Vector3(x,0,z).applyMatrix4(root.matrixWorld);
         const h=nav.floor(v.x,v.z,v.y)-v.y;
         return Number.isFinite(h)&&Math.abs(h)<1.7?h:0
       };
       // Keep the same lock and box above all four feet, including on
       // the bank at the back of the temporary palace.
       root.updateMatrixWorld(true);
       // Try only inside this same post. On a sheer face prefer the
       // level strip at its foot, not an implausibly tall pile of boards.
       const levelsAt=(x,z)=>feet.map(o=>sample(o.position.x+x,o.position.z+z));
       const spread=levels=>max(...levels)-min(...levels);
       let levels=levelsAt(0,0);
       if(spread(levels)>.43){
         const best=new T.Vector3(),test=new T.Vector3();
         let score=spread(levels);
         for(const x of [.42,-.42,.823,-.823,1.243,-1.243]){
           for(const z of [0,-.232,.285]){
             const trial=levelsAt(x,z),area=spread(trial)+.142*Math.hypot(x,z);
             if(area>=score)continue;
             test.set(x,0,z).applyMatrix4(root.matrixWorld);
             const h=nav.floor(test.x,test.z,test.y);
             if(!Number.isFinite(h)||Math.abs(test.y-h)>1.69||!nav.clear(test.x,test.z,h,.385))continue;
             test.y=h;score=area;best.copy(test)
           }
         }
         if(score<spread(levels)){
           root.position.copy(best);root.updateMatrixWorld(true);
           levels=levelsAt(0,0)
         }
       }
       const lift=max(0,...levels)-.095,base=max(lift,0);
       support.visible=max(...levels)-min(...levels)>.32;
       if(support.visible)for(const o of blocks){
         const x=o.position.x,bottom=min(sample(x,-.328),sample(x,.328))-.12;
         o.position.y=(bottom+.225+base)*.5-base;
         o.scale.y=max(.048,.225+base-bottom)
       }
       feet.forEach((o,i)=>{
         const length=max(.14,base+.397-levels[i]);
         o.position.y=.352-length*.5;o.scale.y=length
       });
       root.position.y+=base
     };
     for(let j=0;j<4;j++)box(body,wood,0,.296+.14*j,0,1.39,.132,.761);
     part.position.set(0,.817,-.377);
     box(part,wood,0,.075,.379,1.45,.15,.81);
     for(const x of [-.584,-.364,.364,.584]){
       box(part,iron,x,.083,.379,.076,.17,.829);box(body,iron,x,.533,0,.074,.592,.798);
       for(let j=0;j<3;j++)disc(body,gold,x,.31+.211*j,.402,.017,.014)
     }
     for(let i=0;i<7;i++)box(body,knot,(i-3)*.152,.809,.042,.12,.051,.493);
     const eye=u.eye=group(base,0,.72,.438);
     ring(eye,iron,0,.116,0,.083,.025);box(eye,gold,0,0,0,.285,.191,.112);disc(eye,iron,0,0,.06,.029,.021);
     box(eye,iron,0,-.031,.06,.028,.052,.023);
     u.y=.72;u.z=.438;u.w=.239;u.h=.224;
   }
 }
 // The inside of the lid faces the approach when the lock opens.
 function cases(lid){
   const display=group(lid,0,-.019,.395);
   display.rotation.x=PI/2;
   const leather=mat(0x77351a,.12,.68,{emissive:0x311608});
   const linen=mat(0xb79461,.08,.82,{emissive:0x37230f});
   const stock=new Map();
   const above=new T.Vector3(),centre=new T.Vector3();
   function sheet(draw,w,h){
     const c=document.createElement('canvas');c.width=w;c.height=h;
     draw(c.getContext('2d'),w,h);
     const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
     return new T.MeshBasicMaterial({map})
   }
   function curve(p,points,width=.012,m=leather){
     const track=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
     const o=new T.Mesh(new T.TubeGeometry(track,36,width,7,false),m);p.add(o)
   }
   function fill(id){
     const g=group(display);
     box(g,linen,0,0,0,1.018,.616,.016);
     for(const s of [-1,1]){
       box(g,dark,0,.279*s,.01,.986,.012,.008);
       for(const b of [-1,1])disc(g,edge,b*.473,s*.247,.013,.017,.013)
     }
     const content=group(g);
     if(id===524){
       // A pair of small cloth shoes, one still wet on the underside.
       const sole=mat(0xc5ab7c,.75,.03,{emissive:0x32250f});
       const upper=mat(0x293f54,.95,.012,{emissive:0x0d1825});
       const damp=mat(0x392b20,.17,.17,{emissive:0x1c110c});
       const shine=mat(0xbdd0d1,.29,.23,{emissive:0x606562});
       for(const d of [-1,1]){
         const shoe=group(g,.141*d,.01,.083);
         shoe.rotation.set(.09*d,d===1?PI-.216:.15,.23*d);
         sphere(shoe,sole,0,0,-.028,.094,.212,.033);
         sphere(shoe,upper,0,0,.004,.097,.21,.051);
         sphere(shoe,upper,0,.093,.048,.101,.127,.06);
         sphere(shoe,sole,0,-.087,.044,.071,.096,.026);
         sphere(shoe,dark,0,-.082,.054,.062,.093,.03);
         curve(shoe,[[-.088,.032,.03],[-.051,.074,.092],[.037,.086,.101],[.089,.059,.045]],.007,knot);
         for(let j=0;j<23;j++){
           const a=j*PI*2/23;
           sphere(shoe,knot,.085*sin(a),.192*cos(a),-.043,.004,.006,.003)
         }
         if(d>0){
           sphere(shoe,damp,0,.096,-.043,.069,.094,.025);
           sphere(shoe,damp,0,-.13,-.044,.051,.051,.02);
           for(let i=0;i<9;i++){
             const x=.051*sin(i*2.41),y=.089+.055*cos(7.63*i);
             sphere(shoe,shine,x,y,-.065,.005,.009,.003)
           }
         }
       }
     }else if(id===613){
       const paper=mat(0xc69754,.03,.65,{emissive:0x583819});
       const wrapped=group(content);
       wrapped.rotation.z=-.188;
       box(wrapped,paper,0,0,.091,.56,.351,.146);
       for(const side of [-1,1]){
         const crease=group(wrapped,.215*side,0,.165);
         box(crease,knot,0,0,0,.128,.346,.009);
         for(const d of [-1,1])box(crease,leather,0,.121*d,.007,.157,.006,.007).rotation.z=side*d*.704;
       }
       box(wrapped,leather,0,0,.181,.557,.013,.015);
       box(wrapped,leather,-.09,0,.181,.012,.358,.015);
       disc(wrapped,scarlet,.11,.066,.17,.047,.015);
       for(const d of [-1,1]){
         ring(wrapped,leather,-.09+.043*d,.037,.202,.055,.008).scale.x=.72;
         curve(wrapped,[[-.09,.017,.213],[-.09+.044*d,-.057,.214],[-.101+.123*d,-.143,.175]],.008)
       }
       for(const x of [-.41,.41])rod(g,knot,x,0,.087,.041,.39)
     }else if(id===744){
       const face=sheet(gardenPass,174,324);
       for(let i=-2;i<=2;i++){
         const p=group(i?g:content,i*.182,-.046+.08*sin(2*i),.036);
         p.rotation.z=.14*sin(i*4+.7);
         box(p,wood,0,0,0,.155,.282,.021);
         make(p,new T.PlaneGeometry(.15,.276),face,0,0,.011,1,1,1);
         ring(p,gold,0,.132,.018,.018,.005);
         curve(p,[[0,.139,.02],[-.034,.183,.015],[.031,.221,.015],[.019,.254,.027]],.005,scarlet)
       }
       for(const s of [-1,1])box(g,leather,.305*s,-.006,.073,.401,.036,.015);
     }else if(id===684){
       for(const sign of [-1,1]){
         const s=sign*.278;
         curve(content,[[s,-.123,.046],[s*1.26,.117,.034],[s*.86,.194,.05],[0,.223,.042]],.027);
         curve(content,[[s,-.139,.063],[s*1.428,-.197,.071],[s*1.53,.113,.03],[s*.96,.067,.031],[0,.02,.037]],.014);
         ring(content,gold,s,-.142,.054,.072,.011);
         box(content,edge,s*1.218,.021,.069,.094,.076,.02)
       }
       box(content,iron,0,-.143,.052,.49,.03,.031);
       ring(content,gold,0,-.15,.066,.026,.009)
     }else if(id===569){
       ring(content,gold,0,.001,.022,.231,.027);
       // A reversed East mark in the bronze anticipates the reversal
       // at the next gate. This is a painted clue, not a second camera.
       const disk=sheet((c,w,h)=>{
         const sky=c.createLinearGradient(0,0,170,h);
         for(const [x,col] of [[0,'#586474'],[.29,'#cbd1bd'],[.45,'#837963'],[.63,'#d4b177'],[1,'#6b5435']])sky.addColorStop(x,col);
         c.fillStyle=sky;c.fillRect(0,0,w,h);c.lineWidth=18;c.strokeStyle='#37201780';
         for(let x=-24;x<=w+72;x+=108){c.beginPath();c.moveTo(x,0);c.lineTo(x-67,h);c.stroke()}
         c.save();c.translate(w*.5,h*.52);c.scale(-1,1);c.fillStyle='#8e2617';c.font='bold 247px STKaiti,KaiTi,serif';
         c.textAlign='center';c.textBaseline='middle';c.fillText('東',0,0);c.restore();
         const shine=c.createLinearGradient(0,0,w,-127);
         for(const [x,col] of [[0,'#dae4da00'],[.137,'#eff3df9a'],[.153,'#f7ead021'],[.162,'#eff3df9a'],[.35,'#fff8d900']])shine.addColorStop(x,col);
         c.fillStyle=shine;c.fillRect(0,0,w,h)
       },448,448);
       make(content,new T.CircleGeometry(.216,48),disk,0,0,.051,1,1,1);
       for(const d of [-1,1])box(g,edge,d*.228,0,.051,.05,.04,.042);
       box(content,gold,0,-.26,.033,.057,.127,.033);
     }else if(id===646){
       const grey=mat(0xb2b0a2,.33,.46,{emissive:0x38332c});
       const tip=make(content,new T.CylinderGeometry(.0008,.019,.446,9),grey,.18,.018,.063,1,1,1);tip.rotation.z=-PI*.5;
       const yellow=mat(0xf6b643,.6,.19,{emissive:0xaa5111});
       const reel=group(g,.291,-.154,.088);reel.rotation.z=.097;
       for(const d of [-1,1])rod(reel,wood,0,d*.062,0,.081,.02);
       for(let i=-4;i<5;i++)rod(reel,i===0?yellow:iron,0,i*.012,0,.064,.013);
       curve(g,[[.302,-.156,.154],[.241,-.191,.139],[.167,-.228,.148],[.023,-.195,.024],[-.113,-.239,.017]],.006,yellow);
       sphere(content,wood,-.21,0,.079,.214,.085,.071);
       box(content,edge,-.047,0,.099,.024,.125,.082);
       for(const x of [-.258,.063])box(g,leather,x,0,.149,.042,.565,.023)
     }else if(id===771){
       const hook=group(g,-.415,.187,.063);
       ring(hook,gold,0,0,0,.038,.008);
       curve(hook,[[0,-.039,0],[-.017,-.134,.007],[.026,-.177,.007],[.036,-.117,.02]],.007,knot);
       ring(g,gold,-.148,.024,.072,.121,.018);
       for(let i=-1;i<=1;i++){
         const stem=group(g,-.064,.055*i+.016,.102);
         stem.rotation.z=i*.32;
         ring(stem,iron,0,0,0,.047,.013);
         box(stem,iron,.247,0,0,.417,.036,.029);
         for(const x of [.36,.442])box(stem,iron,x,-.035,0,.026,.084,.036)
       }
     }else{
       const note=sheet((c,w,h)=>wetOrder(c,w,h,'急報'),384,240);
       make(content,new T.PlaneGeometry(.745,.473),note,0,0,.022,1,1,1)
     }
     // Store the item separately from its straps and the board. The old
     // stable pass is one of five. The other four stay in the box.
     g.item=content.children.length?content:null;stock.set(id,g);return g
   }
   return task=>{
     const show=[524,569,613,646,684,692,744,771].includes(task.id);
     display.visible=show;
     if(show&&!stock.has(task.id))fill(task.id);
     for(const [id,g] of stock)g.visible=id===task.id;
     units.lock.claim=Infinity;
     units.lock.take=show?stock.get(task.id).item:null;
     if(!show)return;
     root.updateMatrixWorld(true);
     return {eye:above.set(.021,1.593,.869).applyMatrix4(root.matrixWorld),
       centre:centre.set(0,1.143,-.364).applyMatrix4(root.matrixWorld),case:true}
   }
 }
 // Store the last operated signal at its actual post. Reuse the
 // meshes. A new objective can never be hit through the old one.
 const last=group(layer);last.name='刚经过的路哨';last.visible=false;
 let behind=null,spent=0;
 function retire(){
   if(!behind)return;
   last.visible=behind.base.visible=false;root.add(behind.base);behind=null
 }
 function remember(next,reset){
   if(reset||behind===next)retire();
   if(!unit||unit.light)return;
   if(reset||unit===next||!aim||aim.hp){unit.base.visible=false;return}
   retire();
   last.position.copy(root.position);last.quaternion.copy(root.quaternion);
   behind=unit;spent=age;last.add(behind.base);last.visible=true
 }
 function pose(u,open,t,age){
   const k=open?min(1,age*1.48):0,s=k*k*(3-2*k);
   if(u===units.gong)u.part.rotation.x=open?.39*sin(age*21.6)*exp(-age*2.34):.009*sin(t);
   if(u===units.lock){
     u.part.rotation.x=-1.71*s;u.eye.visible=!open;
     if(u.take){
       const v=max(0,min(1,(age-u.claim)/.502)),ease=v*v*(3-2*v);
       u.take.visible=v<1;
       u.take.position.y=.097*ease-.481*ease*ease;
       u.take.position.z=.537*ease;u.take.rotation.x=-.51*ease
     }
   }
   if(u===units.flag){
     u.eye.visible=!open;u.part.position.y=-2.27*s;
     const v=u.nodes;
     for(let i=0;i<v.count;i++){
       const x=v.getX(i)+.74;
       v.setZ(i,(sin(x*5.-t*5.2)*.11+.052*sin(v.getY(i)*4+t*3.3))*x*(1-.69*s))
     }
     v.needsUpdate=true
   }
 }
 // Follow the first few metres of the surveyed path away from the
 // signal. A hill or wall must not leave the fuse hanging in the air.
 const match=group(units.flag.base),steps=[],lineMat=mat(0x171412,.04,.92);
 const bundle=group(match,-.29,.041,.342);
 for(let i=0;i<3;i++){
   const loop=ring(bundle,lineMat,-.125,.023*i,.188,.14+.013*i,.014);
   loop.rotation.set(-1.551,-.086*i,.014*i)
 }
 for(const z of [.032,.164,.307])box(bundle,knot,-.277,.064,z,.053,.016,.023);
 const ends=new T.CatmullRomCurve3([[-.187,.81,.064],[-.208,.291,.107],[-.514,.116,.354],[-.39,.073,.508],[-.29,.033,.39]].map(v=>new T.Vector3(...v)));
 match.add(new T.Mesh(new T.TubeGeometry(ends,24,.024,6,false),lineMat));
 for(let i=0;i<28;i++)steps.push(rod(match,lineMat,0,0,0,.023,.38));
 function trail(task,path){
   match.visible=task.id===750;
   if(!match.visible)return;
   const vertical=new T.Vector3(0,1,0),first=new T.Vector3(-.29,0,.39),v=new T.Vector3();
   const a=new T.Vector3(),b=new T.Vector3(),mid=new T.Vector3(),dir=new T.Vector3();
   root.updateMatrixWorld(true);first.applyMatrix4(root.matrixWorld);
   let i=task.i+1,t=0;
   a.copy(first);a.y=nav.floor(first.x,first.z,root.position.y)+.035;
   for(const segment of steps){
     segment.visible=false;
     if(!path[i]||t>9)continue;
     const [X,Z]=path[i],length=Math.hypot(X-a.x,Z-a.z);
     if(length<.14){i++;continue}
     const step=min(length,.36);
     v.set((X-a.x)/length,0,(Z-a.z)/length);b.copy(a).addScaledVector(v,step);
     const w=.044*sin(t*3.14);b.x+=w*v.z;b.z-=w*v.x;
     b.y=nav.floor(b.x,b.z,a.y)+.035;
     if(!Number.isFinite(b.y)||Math.abs(b.y-a.y)>.31){t=10;continue}
     mid.copy(a);root.worldToLocal(mid);dir.copy(b);root.worldToLocal(dir);
     segment.position.lerpVectors(mid,dir,.5);
     dir.sub(mid);segment.scale.y=dir.length()+.011;
     segment.quaternion.setFromUnitVectors(vertical,dir.normalize());segment.visible=true;
     t+=step;a.copy(b);if(length<.39)i++
   }
 }
 const marker=document.createElement('div');marker.id='signalMark';marker.hidden=true;
 marker.style.cssText='position:fixed;left:0;top:0;z-index:5;pointer-events:none;color:#ffe2a1;font:600 13px/1.4 STSong,serif;text-shadow:0 2px 4px black,0 0 3px #190f08;white-space:nowrap';
 document.body.append(marker);
 const hand={lock:'撬开铜锁',flag:'解下号旗',lamp:'掐灭灯芯',gong:'敲响铜锣'};
 const labels={flag:'旗扣',lamp:'号灯',gong:'铜锣',lock:'铜锁'};
 let aim=null,unit=null,age=0;
 const lamp=units.lamp.light,inside=cases(units.lock.part);
 let evidence=null;
 function set(task,path,reset){
   marker.hidden=true;root.visible=false;
   if(reset||lamp.lit)lamp.hide();
   remember(units[task.device],reset);evidence=null;
   unit=units[task.device];aim=null;
   if(!unit)return;
   const [px,pz]=path[task.i-1],angle=Math.atan2(px-task.x,pz-task.z);
   root.position.set(task.x,nav.floor(task.x,task.z),task.z);root.rotation.y=angle;root.visible=unit.base.visible=true;
   if(unit.light)lamp.place();
   if(unit===units.flag){
     trail(task,path);
     if(match.visible)evidence={eye:new T.Vector3(.443,1.711,1.745).applyMatrix4(root.matrixWorld),
       centre:new T.Vector3(-.967,.12,.414).applyMatrix4(root.matrixWorld),case:true}
   }
   if(unit===units.lock){unit.stand();evidence=inside(task)}
   unit.part.visible=true;if(unit.eye)unit.eye.visible=true;
   aim={object:true,device:task.device,x:root.position.x+sin(angle)*(unit.z||0),z:root.position.z+cos(angle)*(unit.z||0),y:root.position.y+unit.y,w:unit.w,h:unit.h,hp:1,dist:999,clear:false,strafe:0};
   age=0;tick(0,0)
 }
 function tick(dt,t,p){
   lamp.frame(dt,t,p);
   if(behind){
     if(p&&Math.hypot(p.x-last.position.x,p.z-last.position.z)>38)retire();
     else if(spent<3.8||behind===units.flag||behind.take?.visible&&Number.isFinite(behind.claim))pose(behind,true,t,spent+=dt)
   }
   if(!unit||unit.light)return;
   if(!aim.hp)age+=dt;
   pose(unit,!aim.hp,t,age)
 }
 function tag(cam,visible){
   if(!aim?.hp||!visible||!aim.clear||aim.dist<3.75){marker.hidden=true;return}
   const v=new T.Vector3(aim.x,aim.y,aim.z).project(cam);
   if(v.z>=1||v.z< -1||Math.abs(v.x)>.95||Math.abs(v.y)>.86){marker.hidden=true;return}
   marker.hidden=false;
   marker.textContent='◇ '+labels[aim.device]+' · '+Math.ceil(aim.dist)+' 米';
   marker.style.transform='translate('+Math.round((1+v.x)*innerWidth/2)+'px,'+Math.round((1-v.y)*innerHeight/2-36)+'px) translate(-50%,-100%)'
 }
 return {set,tick,tag,lamp,collect(byHand){
   // A shot only breaks the lock. Take one item once the player gets here,
   // even after a long delay or if the sentries held up a hand opening.
   if(unit===units.lock&&unit.take&&!aim.hp)unit.claim=byHand?age+1.063:max(.764,age)
 },get evidence(){return evidence},get aim(){return aim},get label(){return labels[aim?.device]},get byHand(){return hand[aim?.device]}}
}
