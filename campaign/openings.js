// Six local incidents. No made-up incident is part of the historical notes.
// X runs across the road (positive to the approaching player's right), +Z
// faces the approach. The collision plane uses the same axes as the prop.
const GardenThresholds=Object.freeze({
 1:{name:'拦轿杠',at:8.9,half:2.54,reach:4.6,role:'duty',action:'报马号',span:1.47,
    call:'侍卫|来的是谁？报个马号！',answer:'顺子|上驷院，枣红！先把人撤出去！',
    known:'杠抬起来了　·　跟着侍卫找掩护',soft:'身后脚步还乱着　·　低头进门',talk:'侍卫先把人撤了　·　前院少守六秒',
    lure:'侍卫去看碎瓷了　·　守军还在门里',gun:'门内的人听见了枪声',wide:'没碰横杠　·　两边小门也能进'},
 3:{name:'药架',at:4.12,half:1.71,reach:2.14,role:'attendant',action:'扶药架',span:1.98,
    call:'小太监|快搭把手！别让药罐滚下台阶！',answer:'顺子|我托底，你扶住罐子。',
    soft:'擦着帘角钻了过去　·　药罐还在滚',talk:'药保住了　·　他塞给你一卷净布',
    lure:'他追着响声跑开了　·　药罐滚碎了',gun:'他松了手　·　药罐滚碎了',wide:'错身绕开了药架'},
 7:{name:'铜铃索',at:7.06,half:2.1,reach:2.48,role:'duty',action:'裹铃',span:1.22,
    call:'顺子|绳上全是铃。那人一回头就把绳放低。',answer:'顺子|撕条布，缠紧了。',
    soft:'铃没响　·　桥哨还在看另一头',talk:'铜舌裹住了　·　用去一条布，桥哨没动',
    lure:'哨兵去查响动　·　铃绳松落了',gun:'枪声传到了桥头',wide:'踏过草丛　·　铃没响',rush:'铃响了　·　桥哨正往这里找'},
 13:{name:'铜器车',at:5.86,half:1.74,reach:2.23,role:'gardener',action:'推车',span:1.77,
    call:'脚夫|车轮陷住了！谁过来搭个肩？',answer:'顺子|你拨轮子，我往树根那头推。',
    soft:'贴着车辕挤过　·　没有惊动车夫',talk:'脚夫替你喊开了前哨　·　运铜件的还在前头',
    lure:'车夫去捡碎瓷　·　铜器滚下坡，惊动路口',gun:'车夫扔下了车　·　路口起了警报',wide:'从车旁绕过　·　没拿到脚夫的照应'},
 16:{name:'断旗绳',at:8.95,half:2.14,reach:4,role:'waterhand',action:'割绳',span:1.6,
    call:'顺子|绳子正好齐着脖子。一起低头！',answer:'顺子|先停一停，我把绳割了。',
    shield:'肩背替他扛住旗绳　·　擦伤了肩头',soft:'从旗绳下过去了　·　他松了松手',talk:'旗绳落地　·　枣红一惊，先慢行',
    lure:'牵旗的人跑了　·　旗扑在马前',gun:'一声枪响　·　身后的人抓紧了缰',wide:'绕出了旗绳　·　山下看得见咱们了'},
 22:{name:'收队号',at:10.4,half:2.58,reach:6.8,role:'duty',action:'回号',span:0,
    call:'咸丰|两声催人走，一声叫人停。',answer:'顺子|末班护送，后头没人了！',
    soft:'灯灭时过了栅门　·　没人举火',talk:'两声对上了　·　守夜人把火头转向西边',
    lure:'巡夜人去查动静　·　他带走了灯',gun:'四路都听见了',wide:'火光扫到了马背　·　追兵跟上来',rush:'回错了号　·　对面已经点起灯'}
});

// The player has already chosen a side of the forecourt. Follow the
// passable throat of that gate until the inside step, instead of steering
// back to the centre line between the two door leaves.
const GardenSideDoors=[648,690].map(x=>({
 x,approach:[[x,1215.4],[x,1212.7],[x,1210],[x,1207.4],[x,1205.3],[x,1202.7]]
}));
function gardenSideDoor(p){
 return p.z>1203.2&&p.z<1225.4&&GardenSideDoors.find(door=>Math.abs(p.x-door.x)<(p.z>1212.6?5.8:2.3))
}

function makeGardenStart(T,scene,nav,sound,person){
 const {max,min,hypot,sin,cos,atan2,abs,PI}=Math;
 const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t));
 const root=new T.Group(),cache=new Map();
 root.name='章首 · 路上遇见的人（虚构）';scene.add(root);root.visible=false;
 const lit=new T.MeshBasicMaterial({vertexColors:true});
 const model=makeGardenModeler(T,new T.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:.09}));
 const wood=0x682e18,red=0xc23319,black=0x2d2220,gold=0xe9b955,cream=0xf1deb8,blue=0x1d5d66;
 let r=null,boat=null;
 const birds=makeStartHerons(T,root,sound);
 function build(ch,c){
   const base=new T.Group(),pole=new T.Group(),load=new T.Group();
   root.add(base);base.add(pole,load);base.visible=false;
   const porter=person(1297+13*ch,{role:c.role,level:1,age:ch===3?24:42,job:'empty'});
   base.add(porter.g);
   const q={base,pole,load,porter};
   porter.g.userData.storyHold=(hand,arm)=>{
     if(ch===3){
       // A hand round the nearest jar and a second under the left
       // plank. Offsets live in the porter's own shoulder axes.
       const hold=r?.move==='talk'?1-smooth((r.after-.26)/.71):1-smooth((r?.after||0)*1.6);
       const saved=r?.move==='talk'?1:smooth((r?.work||0)*1.63);
       target.set(hand<0?-.194:.178,hand<0?1.31+.109*saved:.974+.087*saved,hand<0?.432:.339);
       arm.wrist.lerp(target,hold);
       return
     }
     const work=ch===13;
     if(hand===1||work){
       const grip=1-smooth((r?.after||0)*1.6);
       arm.wrist.lerp(target.set(work?hand*.183:.012,work?.74:1.32,work?.545:.48),grip)
     }
   };
   const h=c.half;
   if(ch===1||ch===7||ch===16||ch===22){
     const high=ch===22?1.16:ch===16?2.34:ch===7?.92:1.38;
     pole.position.set(-h,high,0);
     q.height=high;
     q.piers=[-1,1].map(side=>{
       const t=new T.Group();base.add(t);t.position.x=h*side;
       model(t,({box,post,orb})=>{
         post(black,0,.93,0,.061,.093,2.55);
         for(const y of [.24,1.2,1.65])post(gold,0,y,0,.081,.083,.059);
         post(wood,0,2.23,0,.055,.061,1.05);
         box(red,0,2.64,0,.216,.115,.206);orb(gold,0,2.78,0,.062,.127,.062)
       });return t
     });
     if(ch===1||ch===22){
       model(pole,({box,post})=>{
         box(wood,h,0,0,2*h+.12,.151,.138);
         for(const sign of [-1,1]){
           box(0x8c3522,h,.02*sign,.071,2*h,.038,.012);
           box(0x9e613c,h,.057*sign,.074,2*h,.008,.009)
         }
         for(let x of [.07,.21,.87,1,1.13,1.79,1.93]){
           box(black,h*x,0,0,.117,.172,.17);
           for(const d of [-1,1])box(gold,h*x+.043*d,0,0,.01,.173,.174);
           post(0xe2ad5a,h*x,0,.094,.022,.022,.025,PI/2)
         }
         for(let i of [.12,1,1.88])box(gold,h*i,0,0,.072,.178,.172);
         if(ch===22){
           // Hang the signal on the gate itself, inside a rider's
           // portrait field of view even when the left post is offscreen.
           post(wood,h-.71,.603,0,.025,.037,1.22);
           box(gold,h-.539,1.22,0,.369,.026,.046)
         }
         if(ch===22)for(let i=1;i<=13;i++){
           box(black,h*i/7,-.35,0,.074,.97,.067);
           post(0x866046,h*i/7,.22,0,.001,.043,.18)
         }
       })
     }else{
       model(pole,({add,box,post,orb})=>{
         add(new T.CylinderGeometry(.028,.028,2*h,10),cream,h,0,0,0,0,PI/2);
         for(let i=1;i<=9;i++){
           const x=i*h/5;
           if(ch===7){
             box(red,x,-.082,0,.032,.182,.029);post(gold,x,-.235,0,.058,.119,.188);
             post(0x814819,x,-.319,0,.112,.124,.028);
             post(0xffe790,x,-.31,0,.119,.124,.009);
             post(0x995723,x,-.233,0,.09,.096,.024);
             post(0xffda6f,x,-.194,0,.082,.084,.009);
             for(let side of [-1,1])box(0x7f3113,x+.018*side,-.156,0,.012,.071,.046,-side*.31);
             add(new T.TorusGeometry(.043,.01,6,12),gold,x,-.069,0);
             for(let a=0;a<6;a++)orb(0xffde84,x+.103*sin(a*1.047),-.28,.103*cos(a*1.047),.012);
             post(0x64350e,x,-.356,0,.014,.018,.105);
             orb(0xcf8632,x,-.391,0,.043);post(0xffdf90,x,-.396,0,.044,.044,.008)
           }else{
             add(new T.CylinderGeometry(.024,.024,.33,8),red,x,0,0,0,0,PI/2);
             const h=.136+.058*(i%4);
             box(i%3?0xad2813:0xc1933b,x,-h,0,.21,h*2,.026,.063);
             box(i%3?0xd6a041:0x781307,x,-h*1.71,.016,.191,.026,.008,.063);
             box(black,x,-h*.84,.016,.061,.061,.012,.79);
             box(0xca3823,x+.063,-h*2,.014,.027,.21,.012,.16)
           }
         }
       },new T.MeshStandardMaterial({vertexColors:true,emissive:0x64330f,emissiveIntensity:.64,roughness:.67}))
     }
   }
   if(ch===7){
     q.band=new T.Group();pole.add(q.band);
     for(let i=0;i<4;i++){
       const v=model(q.band,({post})=>{
          post(i%2?0xeedab5:0xffefcd,0,0,0,.06,.059,.034);
          post(0x856547,0,.014,0,.061,.061,.003);
          post(0xbd9059,0,-.013,0,.06,.061,.003)
       },lit);
       v.position.y=.039-.0195*i;v.rotation.z=i%2?.24:-.176
     }
     model(q.band,({box,orb})=>{
       box(0xc6ac88,.04,-.076,.029,.033,.111,.009,.417);
       box(cream,-.012,-.073,.053,.036,.132,.01,-.214);
       orb(0xe3cba7,.009,-.019,.049,.036,.024,.024)
     },lit)
   }
   if(ch===3){
     // The dark rod and both brass ferrules sit below the same shelf
     // edge the player catches. They move with the plank as it levels.
     const rack=model(load,({box,orb,post,add})=>{
       for(let a of [-1,1]){
         box(wood,a*.61,.52,0,.073,1.1,.093);
         box(wood,0,.75,a*.27,1.4,.13,.091);
         box(0xa96b3f,0,.808,a*.308,1.4,.012,.011);
         box(0x3d1e17,0,.709,a*.31,1.4,.019,.014);
         for(let k=0;k<6;k++){
           const x=-.593+.239*k;
           box(0x4b2919,x,.75,a*.318,.062,.073,.009);
           orb(0xc79e65,x,.75,a*.324,.014,.015,.008)
         }
       }
       box(wood,0,.654,0,1.49,.085,.63);
       box(0x8a5231,0,.652,.316,1.48,.029,.006);
       for(let x of [.075,.56]){
         box(black,x,.589,.306,.047,.127,.083);
         box(0xce9053,x,.582,.311,.048,.016,.084)
       }
       add(new T.CylinderGeometry(.024,.024,.579,14),0x493329,.317,.546,.31,0,0,PI/2);
       for(let x of [.112,.22,.409,.524]){
         add(new T.CylinderGeometry(.026,.026,.022,14),0xbe8852,x,.546,.31,0,0,PI/2)
       }
       for(let i=0;i<29;i++){
         const x=.763+.033*i;
         box(i%3?0xd1aa73:0xc49963,x,1.71,0,.031,.94,.026);
         for(let y of [1.38,2.04])box(wood,x,y,.016,.034,.012,.007)
       }
       box(wood,1.206,1.243,0,1.012,.052,.055);
       box(wood,.53,2.19,0,2.64,.086,.051);
       box(wood,-.688,1.24,0,.05,2.08,.052)
     });
     rack.name='药架 · 铜箍木托';
     q.jars=[-1,0,1].map(i=>{
       const jar=model(load,({box,post,orb})=>{
         const glaze=i===1?0x266467:i?0xb7bea2:0xf1e0bb;
         post(glaze,0,.093,0,.161,.119,.142);
         post(glaze,0,.209,0,.163,.161,.102);
         post(glaze,0,.301,0,.092,.163,.084);
         post(glaze,0,.366,0,.092,.089,.081);
         post(glaze,0,.019,0,.123,.12,.037);
         for(let y of [.082,.259]){
           post(0xbd8f4e,0,y,0,.163,.164,.014);
           post(0x563220,0,y+.012,0,.165,.164,.005)
         }
         post(red,0,.403,0,.092,.136,.102);
         post(red,0,.459,0,.096,.094,.019);
         post(0x67271e,0,.411,0,.12,.124,.019);
         for(let a=0;a<28;a++){
           const t=a*PI/14;
           orb(a%2?0x8f2a14:0xad3220,.123*cos(t),.367,.123*sin(t),.015,.019+.007*cos(t*3),.015)
         }
         post(0xca9150,0,.414,0,.124,.121,.007);
         box(0x823122,0,.18,.163,.106,.151,.012);
         box(0xf2d9a8,0,.18,.171,.09,.14,.006);
         // Three handwritten inventory marks. Keep them in this
         // batch, without fetching a font or a separate texture.
         const pen=(x,y,u,v)=>box(0x382117,(x+u)*.0005,.193+(y+v)*.0005,.1755,
            hypot(u-x,v-y)*.001+.003,.006,.002,atan2(v-y,u-x));
         const strokes=i<0?[[-24,24,23,26],[-24,23,-22,-8],[23,26,21,-7],[-22,9,22,11],[-22,-7,21,-5],[0,24,-1,-28]]:
           i===0?[[-20,21,19,25],[19,25,-23,-12],[-23,-12,-18,-22],[-18,-22,21,-21],[21,-21,25,-10]]:
           [[-29,24,29,26],[-25,9,25,10],[-25,9,-24,-24],[25,10,24,-23],[24,-23,16,-16],[0,24,0,2],[0,2,-14,-12],[0,2,13,-10]];
         for(let stroke of strokes)pen(...stroke);
         box(red,.012,.138,.176,.015,.016,.003,.129)
       });
       jar.position.set(.449*i,.696,0);
       jar.rotation.y=.13*i;
       return jar
     });
     q.jar=model(base,({orb,post})=>{
       orb(0xecdeb1,0,0,0,.141,.18,.14);post(red,0,.16,0,.097,.079,.11);
       post(gold,0,.038,0,.15,.151,.039)
     });
     q.jar.name='滑到阶边的药罐'
   }
   if(ch===13){
     model(load,({box,post,add,orb})=>{
       for(const side of [-1,1]){
         box(wood,.29,.53,.301*side,2.9,.102,.074);
         post(gold,1.57,.53,side*.301,.048,.048,.114)
       }
       box(black,-.323,.586,0,1.64,.164,.946);
       box(red,-.307,.958,0,1.38,.649,.82);
       box(wood,-.307,1.32,0,1.42,.119,.87);
       // Bracket and hook hold the lantern to the cart rather than the air.
       box(black,-.25,1.82,-.22,.043,1.11,.048);box(black,-.25,2.375,0,.043,.041,.49);
       post(gold,-.25,2.303,.158,.023,.019,.147);
       for(const k of [-.82,.21]){
         box(gold,k,.996,0,.063,.8,.858);
         for(let j=0;j<3;j++)orb(black,k,.77+j*.193,.434,.021)
       }
       for(let i=0;i<3;i++)box(0x8a311d,-.31,.72+.194*i,.415,1.317,.016,.012);
       box(wood,-.31,1.185,.49,1.83,.1,.105);
       for(const x of [-.99,.39])box(black,x,1.18,.493,.066,.125,.134);
       for(let k of [-.72,.12]){
         post(0x99542b,k,1.57,0,.222,.28,.382);
         for(let i=0;i<3;i++)post(gold,k,1.51+i*.05,0,.267-i*.007,.27-i*.007,.009);
         for(const side of [-1,1])add(new T.TorusGeometry(.065,.013,6,12),gold,k+.26*side,1.579,0);
         post(gold,k,1.74,0,.331,.141,.119);
         orb(gold,k,1.838,0,.096,.065,.096)
       }
     });
     q.wheels=[-1,1].map(side=>{
       const wheel=model(load,({box,add,post})=>{
         add(new T.TorusGeometry(.443,.056,7,24),black,0,0,0);
         post(gold,0,0,0,.076,.076,.221,PI/2);
         for(let i=0;i<6;i++)box(wood,0,0,0,.048,.85,.052,i*PI/6)
       });
       wheel.position.set(-.344,.47,.54*side);return wheel
     })
   }
   const lamp=new T.Group();base.add(lamp);q.lamp=lamp;
   model(lamp,({post,box})=>{
     post(black,0,.232,0,.021,.022,.223);
     for(const d of [-1,1])post(black,0,d*.184,0,.148,.151,.054);
     post(gold,0,-.321,0,.024,.038,.16);
     for(const d of [-1,1])box(red,d*.084,0,.14,.014,.371,.022)
   });
   q.glass=model(lamp,({orb})=>orb(0xffb247,0,0,0,.179,.208,.171),lit);
   q.halo=thresholdHalo(T,lamp);
   return q
 }
 const target=new T.Vector3();
 function reset(path,first,ch,ship){
   if(r)r.art.base.visible=false;
   birds.hide();root.visible=false;r=boat=null;
   if(first==null)return;
   const n=ch+1,c=GardenThresholds[n];
   if(ship){boat=ship;root.visible=true;birds.reset(ship.flock());return}
   if(!c)return;
   const [x,z]=path[first],[u,v]=path[first+1],len=hypot(u-x,v-z)||1;
   const dx=(u-x)/len,dz=(v-z)/len,d=min(len-.54,c.at);
   const X=x+d*dx,Z=z+d*dz,y=nav.floor(X,Z,nav.floor(x,z));
   if(!cache.has(n))cache.set(n,build(n,c));
   const art=cache.get(n);
   root.visible=art.base.visible=true;
   art.base.position.set(X,y,Z);art.base.rotation.y=atan2(-dx,-dz);
   r={x:X,z:Z,dx,dz,y,n,c,art,age:0,move:'',reply:'',after:0,forward:-d,lateral:0,
      work:0,called:false,started:false,lit:true,phase:0,snag:0,wrong:0,blocked:false};
   for(const pier of art.piers||[]){
     pier.position.y=min(2.03,floor(pier.position.x,0));
     pier.scale.y=(2.81-pier.position.y)/2.81
   }
   pose(0)
 }
 function floor(x,z){
   const off=nav.floor(r.x-r.dz*x-r.dx*z,r.z+r.dx*x-r.dz*z,r.y)-r.y;
   return Number.isFinite(off)?max(-2,min(2,off)):0
 }
 const along=(x,z)=>(x-r.x)*r.dx+(z-r.z)*r.dz;
 const across=(x,z)=>(z-r.z)*r.dx-(x-r.x)*r.dz;
 function pose(dt){
   const {art:q,n,c,age:t,move,after}=r,h=c.half;
   const ran=move==='gun'||move==='lure',slide=smooth(after/(ran?.82:1.19));
   const leave=move==='wide'||move==='soft'?0:slide;
   const turn=move==='lure'?r.side:-1;
   const caught=n===3&&move==='talk';
   const lift=n===3?(caught?1:smooth((r.work-.187)/.758)):leave||r.work*.27;
   const lean=sin(t*1.49);
   const draw=n===13?smooth(r.work):0;
   const haul=n===13?(ran?-1:1)*(move?ran?leave:.45+.55*leave:.45*draw):0;
   const roll=haul*1.96;
   const x=n===3?-.9-1.63*leave:n===13?1.32+roll:h-.32;
   const travel=ran?turn*min(3.1,2.84*after):n===3||n===13?0:.74*leave;
   const z=n===3?.58:n===13?-.66-.39*haul:.34;
   q.porter.g.position.set(x+travel,floor(x+travel,z),z);
   q.porter.g.rotation.y=ran?turn*1.47:n===13?-.23-.6*haul:n===3?2.87-.33*leave:-.44+.37*lean;
   q.porter.pose({time:t,dt:dt||.016,speed:ran&&after<1.19?3.34:0,phase:after*1.64,look:ran?0:-.32,lower:n===13?.239+.115*draw-.26*leave:.19*lift});
   q.porter.g.visible=!ran||after<2.45;
   if(n===1||n===22)q.pole.rotation.z=1.32*(n===22?(move==='soft'?1:!move?r.work:lift):lift);
   if(n===7){
     const up=smooth((r.phase-1.18)/.67)*(1-smooth((r.phase-3.15)/.73));
     const wrapped=move==='talk',wrap=wrapped?1:r.work;
     if(!wrap)r.knot=min(4,max(-4,Math.round(r.lateral*5/h)))*h/5;
     const fingers=smooth(wrap*3.4);
     const rise=1.20+.745*up;
     q.pole.position.y=rise+(1.54-rise)*fingers;
     if(ran)q.pole.position.y=q.pole.position.y*(1-leave)+.21*leave;
     q.pole.rotation.z=ran?0:1.29*(wrapped?smooth((after-.26)/.82):leave);
     q.porter.g.rotation.y-=1.92*up;
     // Bind the tongue nearest the two hands. Each winding remains on
     // that bell, including when the player looks back at the raised rope.
     q.band.position.set(h+r.knot,-.39,0);
     q.band.visible=wrap>.16;
     for(let i=0;i<q.band.children.length;i++){
       const part=q.band.children[i],f=smooth((wrap-.16-.12*i)*6.4);
       part.visible=f>0;
       if(part.visible)part.scale.set(.92+.08*f,f,.92+.08*f)
     }
   }
   if(n===16){
     q.pole.position.y=2.32-1.97*leave;
     q.pole.rotation.z=leave*.043+sin(t*3)*.016
   }
   if(n===3){
     q.load.position.set(-.46-1.59*leave,.025+.052*lift,0);
     q.load.rotation.z=-.158*(1-lift);
     const slip=ran||move==='soft'?min(2.8,after*1.38):0;
     const settle=caught?1:smooth((r.work-.31)/.57);
     for(let i=0;i<3;i++){
       const jar=q.jars[i],wobble=(1-settle)*sin(t*(4.44+i)+i*3.57);
       jar.rotation.z=.037*wobble-(i===2?.098*(1-settle):0);
       jar.position.y=.696+.113*abs(jar.rotation.z);
       jar.position.x=(i-1)*.449+.035*(1-lift)
     }
     // The loose jar rolls down the steps if no one stays to help.
     // Otherwise it settles against the foot of the lifted rack.
     const x=.36-.122*settle,z=.45+slip-.21*settle;
     q.jar.position.set(x,floor(x,z)+.141+.041*settle,z);
     q.jar.rotation.z=1.42*(1-settle);q.jar.rotation.x=slip*7;
     q.jar.visible=slip<1.96
   }
   if(n===13){
     const yaw=.54*haul,ax=roll-.344*cos(yaw),az=-.39*haul+.344*sin(yaw);
     const axle=floor(ax,az),far=floor(ax-.54*sin(yaw),az-.54*cos(yaw)),close=floor(ax+.54*sin(yaw),az+.54*cos(yaw));
     const bank=max(-.28,min(.28,.86*(far-close)));
     const tilt=(.19-.36*leave)*min(1,(floor(ax+1,az)-axle)*2)-.098*(1-leave);
     q.load.position.set(roll,(far+close)*.5+.344*sin(tilt),-.39*haul);
     q.load.rotation.set(bank,yaw,tilt,'YXZ');
     for(const wheel of q.wheels)wheel.rotation.z=-haul*4.31
   }
   if(n===13)q.lamp.position.set(-.25,2.081,.158).applyQuaternion(q.load.quaternion).add(q.load.position);
   else if(n===22)q.lamp.position.set(h-.374,.89,.026).applyQuaternion(q.pole.quaternion).add(q.pole.position);
   else q.lamp.position.set(n===3?-1.12-1.55*leave:n===16?h:-h,(n===3?1.86:2.01)+.04*lean,.14);
   q.lamp.rotation.z=.12*sin(t*2.71)+(n===22?q.pole.rotation.z:0);
   q.glass.visible=q.halo.visible=r.lit&&!(n===22&&leave>.51);
   q.halo.material.opacity=n===13?.307+.055*lean:.72+.17*lean;
   q.base.visible=r.forward<15&&(!r.move||after<11)
 }

 function outcome(move){
   if(!r||r.move)return;
   r.move=move;r.reply=r.c[move];r.work=0;r.blocked=false;
   if(move==='talk'||move==='known')sound.play(r.n===7?'rustle':'ready',r.n===7?.29:0);
   else if(move==='rush')sound.play(r.n===7?'bellString':'horn');
   else if(move==='lure'||move==='gun')sound.play('dodge',r.side||0);
   return {move,reply:r.reply,x:r.x,z:r.z,ch:r.n}
 }
 // A return call is a knock, not a held gesture. Use the horn phase
 // the player actually saw, even if up and down share a frame.
 function answer(speak){
   if(r?.n!==22||r.move||!r.close)return;
   const good=r.phase>=2.53&&r.phase<=4.35;
   if(good)speak(r.c.answer);
   return outcome(good?'talk':'rush')
 }
 function tick(dt,p,low,shard,controls){
   root.visible=!!(r||boat);
   if(boat){
      const reply=birds.tick(dt,p,low);
      if(reply)boat.heard(reply.move);
      return reply
   }
   if(!r)return;
   r.forward=along(p.x,p.z);r.lateral=across(p.x,p.z);
   if(r.move){r.after+=dt;if(r.art.base.visible)pose(dt);return}
   const {n,c}=r;
   const {ride,ask,cloth,speak,air,guard,aiming}=controls;
   const far=hypot(r.forward,r.lateral);
   r.age+=dt;r.close=far<c.reach;r.low=low;r.ride=ride;r.cloth=!!cloth;
   r.near=far<c.half+8.95;
   // Facing the wings from behind the gate caller should not trigger
   // a challenge intended for someone approaching his barricade.
   const aside=n===1&&abs(r.lateral)>c.reach&&Number.isFinite(controls.yaw)&&
       cos(controls.yaw-atan2(r.x-p.x,p.z-r.z))<.06;
   if(r.near&&!aside&&!r.called&&!r.started&&!r.work&&r.age>3.76){
      r.called=true;speak(c.call)
   }
   const last=r.phase,cycle=n===7?4.62:6.3;
   r.phase=(r.phase+dt)%cycle;
   if(n===22){
     if(r.phase<last||last<2&&r.phase>=2||last<2.52&&r.phase>=2.52)sound.play('horn',-.46);
     if(r.forward< -3.6)r.under=false;
     if(!r.close)r.checked=false;
     else if(!controls.push&&p.speed<.91)r.checked=true;
     r.lit=!r.under&&(r.phase<3.18||r.phase>5.52)
   }
   if(n===7&&!r.work&&last<1.17&&r.phase>=1.17)sound.play('liftCord',.57);
   r.wrong=max(0,r.wrong-dt);
   if(shard&&hypot(shard.x-r.x,shard.z-r.z)<16){
     const lateral=across(shard.x,shard.z);
     if(abs(lateral)>1.61){
       r.side=lateral>0?1:-1;
       return outcome('lure')
     }
     r.wrong=2.45
   }
   if(n===7){
     if(r.forward< -2.04)r.under=false;
     if(!r.work&&low&&r.forward> -1.79&&r.art.pole.position.y>1.68)r.under=true
   }
   r.held=r.close&&ask&&!air&&!aiming&&(n!==7||!ride);
   if(n!==22&&r.held){
     if(n!==7||cloth>0){
       // The password and the wrapped bell are the result of the
       // action. A player who releases on hearing them has done enough.
       const finishLine=n===1||n===7;
       if(!r.started){
         r.started=true;
         if(!finishLine)speak(c.answer);
         else if(n===1&&!r.called){r.called=true;speak(c.call)}
       }
       if(n===7&&r.work===0)sound.play('rustle',-.24);
       if(n!==13||controls.push)r.work+=dt/c.span;
       if(r.work>=1){if(finishLine)speak(c.answer);return outcome('talk')}
     }
   }else if(r.work)r.work=max(0,r.work-.66*dt);
   if(n===22&&r.checked&&!r.lit)r.work=r.under?1:smooth((r.phase-3.18)/.42);
   else if(n===22)r.work=0;
   pose(dt);
   if(r.forward>-.24){
     if(abs(r.lateral)>c.half+.16)return outcome('wide');
     if(n===16&&ride&&!low&&guard)return outcome('shield');
     return outcome('soft')
   }
   if(r.blocked){
     r.snag+=dt;
     if(!r.knock){r.knock=true;sound.play(n===7?'step':'block')}
     // The porter knows the stable boy. A player who keeps walking
     // through the first gate can get his help without learning a key.
     // Taking the time to call back still buys the guard six seconds.
     if(n===1&&r.snag>.86&&r.close&&controls.push&&!ask&&!low&&!aiming&&!ride&&!air&&!r.work){
       speak('侍卫|顺子？好小子，快进来！贴着木障走！');
       return outcome('known')
     }
     if(n===7&&low&&!r.safe&&r.snag>.21&&!r.work)return outcome('rush');
   }else r.snag=0;
   r.blocked=false
 }
 // A route preview must not pass a barrier, tighten a string or
 // wake the sentry. Only the traveller's own step can leave a trace.
 function free(x,z,h,ride,low,guard=false,step=true){
   if(!r||r.forward>1.54||r.forward< -5)return true;
   const f=along(x,z),d=across(x,z);
   const {n,c,move}=r;
   if(abs(d)>c.half+.16||f<-(n===22?3.45:n===16&&ride?2.19:n===13?1.87:n===7?1.82:n===3?1.13:.68)||f>1.04||f<=r.forward)return true;
   if(move)return r.after>.65||move==='soft'||move==='wide'||move==='shield';
   const foot=h-r.y;
   let ok=false;
   if(n===1)ok=!ride&&low&&foot<.33&&abs(d)<c.half-.13;
   if(n===3)ok=!ride&&low&&d>.39&&foot<.39;
   if(n===7){
     const safe=r.under||r.art.pole.position.y>1.68;
     if(step)r.safe=safe;
     // Hitting the low string wakes the sentry. Wait a beat or wrap it.
     ok=low&&safe&&!ride&&foot<.48;
   }
   if(n===13)ok=!ride&&(low&&d>.83||foot>.84&&d>.52);
   if(n===16)ok=!ride||foot<.61&&(low||guard);
   if(n===22){
     ok=r.under||r.checked&&!r.lit&&r.phase>3.53&&abs(d)<c.half-.32;
     if(step&&ok&&f> -3.37)r.under=true
   }
   if(step&&!ok)r.blocked=true;
   return ok
 }
 // Leave time to cover the gap to the rope, even on a slow approach.
 function opening(){
   return r.n===7&&r.art.pole.position.y>1.68&&r.phase+max(0,-r.forward-1.78)/1.54<3.12
 }
 function hint(touch,ride){
   if(!r||r.move)return '';
   const {n,c,close}=r;
   const duck=touch?(ride?'伏低':'蹲伏'):'C',talk=(touch?'长按「'+c.action+'」':'按住 U '+c.action);
   if(r.wrong>0)return '正中没用　·　转身把碎瓷掷到路旁';
   if(n===22){
     if(!close)return touch?'栅前停步，听号等灯灭':'听号看灯　·　到跟前先停步，等灯灭';
     if(!r.checked)return (touch?'松摇杆':'松开 W')+' 停一下　·　听连号，等熄灯';
     if(r.under||!r.lit&&r.phase>3.54)return '灯灭了　·　现在过栅门';
     const two=r.phase>=2.53&&r.phase<=4.35;
     if(touch)return two?'第二声了，点「回号」':'听完连号再回，或等灯灭';
     return (two?'第二声过去了':'等两声连号')+'　·　U 回号，或等灯灭'
   }
   if(n===7&&r.work>0&&!r.held)return talk+'　·　还没缠牢';
   if(n===7&&r.work>0)return r.work<.45?'拢住铜舌　·　'+talk:r.work<.82?'缠紧　·　'+talk:'打上结　·　'+talk;
   if(r.work>0&&n!==22)return c.action+'　'+Math.floor(100*r.work)+'%　·　'+(n===13?touch?'按着推车，摇杆向前':'按住 U 和 W 往前推':'再坚持一下');
   const when=(s)=>close?s:'靠近'+c.action;
   if(n===1){
     if(r.low)return '从杠下钻过去';
     if(r.work)return talk+'　·　侍卫能提前撤走';
     if(close)return '往前走等他抬杠　·　或'+talk;
     return '直走进门　·　'+duck+' 可钻过横杠'
   }
   if(n===3)return (ride?'下马从右边钻':(touch?'往右蹲行':'D 靠右，C 钻帘'))+'　·　'+when(talk);
   if(n===7)return ride?'下马，等铃提起':r.under?'贴着绳底走':(opening()?'绳高了　'+duck+' 低头走':r.phase>2.64&&r.phase<3.8?'绳要放了　·　先等一等':'停！等铃提起来再伏身')+'　·　'+(r.cloth?when(talk+'（布一条）'):'没布了');
   if(n===13)return when(touch?'长按推车并向前走':'U + W 推车')+'　·　'+(ride?'下马绕车辕':duck+' 贴右车辕，或向路旁投瓷');
   return ride?(close?duck+' 伏低　·　'+(touch?'或长按护住':'或 L 护住肩背')+'　·　'+talk:'横绳齐颈　·　临近再伏低，或停马割绳'):'牵马从绳下过　·　'+when(talk)
 }
 // Grip points in plank space, carried through the same transform as
 // the visible rail. Keep the actor, the two-camera view and the prompt
 // on the same clock through release and lift.
 const grip={job:'shelf',left:target.clone(),right:target.clone(),centre:target.clone(),eye:target.clone()};
 function shelf(){
   const saved=r.move==='talk';
   const reach=saved?1-smooth(r.after/.356):!r.move?smooth(r.work*4.27):0;
   if(reach<=0)return null;
   grip.reach=reach;grip.work=saved?1:r.work;
   const {base,load}=r.art;
   load.updateWorldMatrix(true,false);
   grip.left.set(.16,.546,.31).applyMatrix4(load.matrixWorld);
   grip.right.set(.465,.546,.31).applyMatrix4(load.matrixWorld);
   grip.centre.lerpVectors(grip.left,grip.right,.5);
   grip.eye.set(-.09,1.01,1.159).applyMatrix4(base.matrixWorld);
   return grip
 }
 function liftShelf(avatar,pose){
   const {g}=avatar,rig=shelf(),k=rig.reach;
   const arms=g.userData.storyHold,torso=g.userData.pillion;
   const {base}=r.art;
   target.set(-.108,floor(-.108,.86),.86).applyMatrix4(base.matrixWorld);
   g.position.lerp(target,k);
   const turn=base.rotation.y+PI-g.rotation.y;
   g.rotation.y+=atan2(sin(turn),cos(turn))*k;
   g.updateWorldMatrix(true,false);inverse.copy(g.matrixWorld).invert();
   g.userData.pillion={lean:.488*k,bank:.078*k,twist:-.053*k};
   g.userData.storyHold=(sign,limb,pole)=>{
     target.copy(sign>0?rig.left:rig.right).applyMatrix4(inverse);
     target.z-=.048;target.y+=.015;
     limb.wrist.lerp(target,k);
     pole.set(.45*sign,-.31,-.7)
   };
   try{avatar.pose({...pose,lower:.312*k,look:0})}
   finally{g.userData.pillion=torso;g.userData.storyHold=arms}
 }
 const inverse=new T.Matrix4();
 // Use the same effort as the view-model. Temporarily loan the coat and
 // wrists to the task, keeping the mounting and gun hooks intact.
 function assist(avatar,pose){
   if(r.n===3)return liftShelf(avatar,pose);
   const data=avatar.g.userData,torso=data.pillion,arms=data.storyHold;
   const cart=r.n===13,bell=r.n===7,unwind=bell&&r.move==='talk';
   const u=unwind?1-smooth(r.after/.28):smooth(r.work*4),v=unwind?u:smooth(r.work),lean=cart?.54:bell?.31:.447;
   const advance=u*(cart?.58:bell?min(1.48,max(0,-r.forward-.72)):.265);
   const lateral=bell?(r.knot-r.lateral)*u:.31*v;
   avatar.g.position.x+=advance*r.dx-lateral*r.dz;
   avatar.g.position.z+=advance*r.dz+lateral*r.dx;
   data.pillion={lean:lean*u,bank:-.08*v,twist:.17*v};
   data.storyHold=(side,limb,pole)=>{
     const grip=bell?target.set(side*.086,1.14+.052*sin(14*v)*side,.687):target.set(side*.202,cart?1.21-.063*side:.8+.076*v,cart?.798:.632);
     limb.wrist.lerp(grip,u);
     pole.set(side*.406,-.406,-.7)
   };
   try{avatar.pose(pose)}finally{data.pillion=torso;data.storyHold=arms}
 }
 function fire(p){
   if(boat){const ret=birds.fire(p);if(ret)boat.heard('gun');return ret}
   if(!r||r.move||!r.near)return;
   r.side=1;return outcome('gun')
 }
 return {reset,tick,hint,fire,free,assist,answer,hide(){root.visible=false},
   get waiting(){return boat?birds.waiting:!!r&&!r.move},
   get assisting(){
     if(!r)return null;
     if(r.n===7){
       const tied=r.move==='talk',work=tied?1:r.work;
       const reach=tied?1-smooth(r.after/.28):smooth(work*3.4);
       if(reach>0)return {job:'bell',work,reach,x:r.x-r.dz*r.knot,z:r.z+r.dx*r.knot,y:r.y+r.art.pole.position.y-.39}
     }
     if(r.n===3)return shelf();
     return !r.move&&r.work>0&&r.n===13?{job:'cart',reach:smooth(r.work*4),work:r.work}:null
   },
   get action(){return r&&!r.move&&r.close&&!(r.n===7&&r.ride)?r.c.action:''},
   get gate(){return !!r&&!r.move},
   get waitingForSpace(){return !!r&&(r.close&&!r.move||r.move&&r.after<=.68)},
   status:()=>boat?birds.status():r&&({name:r.c.name,move:r.move,reply:r.reply,passed:r.forward>1.42,visible:root.visible&&r.art.base.visible,
     near:r.close,work:r.work,lit:r.lit,high:opening()||!!(r.n===7&&r.under),x:r.x,z:r.z})
 }
}

function thresholdHalo(T,base){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=80;
 const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(40,40,1,40,40,40);
 fade.addColorStop(0,'#fff7aadd');fade.addColorStop(.16,'#ffab44b0');fade.addColorStop(.42,'#f6752644');fade.addColorStop(1,'#f2551100');
 ctx.fillStyle=fade;ctx.fillRect(0,0,80,80);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const halo=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 halo.scale.setScalar(2.35);base.add(halo);return halo
}

// Just one flock remains, on the actual lake. Its flight changes when the
// first watch opens fire. The boat has its own controls and never throws china.
function makeStartHerons(T,base,sound){
 const {max,atan2,sin,cos}=Math;
 const g=new T.Group();base.add(g);g.visible=false;
 const model=makeGardenModeler(T,new T.MeshLambertMaterial({vertexColors:true}));
 const cranes=[-1,0,1].map(i=>{
   const body=model(g,({orb,post,box})=>{
     orb(0xcfd7d7,0,.31,0,.116,.138,.262);
     post(0xe8e9dd,0,.561,.179,.041,.059,.43,-.07);
     orb(0xe7e7d9,0,.764,.174,.078,.074,.141);
     box(0xd6a74b,0,.746,.354,.032,.032,.207);
     for(let side of [-1,1]){
       orb(0x131418,side*.063,.779,.194,.017);
       post(0x36363d,side*.057,.163,0,.018,.011,.331)
     }
   });
   const wings=[-1,1].map(side=>{
     const wing=model(body,({orb})=>orb(0xe5e8eb,.21*side,0,-.028,.247,.039,.139));
     wing.position.set(.1*side,.342,-.082);return wing
   });
   return {i,body,wings}
 });
 let anchor,age,quiet,fly,move,reply,passed;
 function reset(a){
   anchor=a;g.visible=true;age=fly=quiet=0;move=reply='';passed=false;
   g.position.set(a.x,a.y,a.z);g.rotation.y=atan2(a.dx,a.dz);
   tick(0,{x:a.x-a.dx*10,z:a.z-a.dz*10},false)
 }
 function react(kind){
   if(move)return;
   move=kind;reply={soft:'白鹭没动，岸上还没发觉。',rush:'白翅膀扑起来了。',gun:'一声枪响，白鹭冲向石岸。'}[kind];
   if(move!=='soft')sound.play('flutter',-.46);
   return {move,reply,x:anchor.x,z:anchor.z}
 }
 function tick(dt,p,drift){
   const d=(anchor.x-p.x)*anchor.dx+(anchor.z-p.z)*anchor.dz;
   if(d< -1.2)passed=true;
   if(!g.visible)return;
   age+=dt;quiet=drift?.54:max(0,quiet-dt);
   let v;
   if(!move&&d<3.4)v=react(quiet?'soft':'rush');
   if(move&&move!=='soft')fly+=dt;
   for(const {i,body,wings} of cranes){
      body.position.set(2.31+.61*i+fly*4.51,.031*sin(age*4.2+i)+fly*1.45,i*.69+fly*2.62);
      body.rotation.y=fly?1.04:i*.43;
      wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*(fly?.17+.92*sin(fly*19+i):.92+.08*cos(age*2+i)))
   }
   g.visible=fly<3.68&&d> -21;
   return v
 }
 return {tick,reset,fire:()=>react('gun'),hide(){g.visible=false},get waiting(){return !move},
   status:()=>({name:'白鹭',move,reply,visible:g.visible,passed,x:anchor.x,z:anchor.z})}
}

