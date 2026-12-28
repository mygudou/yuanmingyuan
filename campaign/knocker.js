// The prisoner by the gate is the same man who let his weapon fall.
// His number determines his coat and face. Once his old unit is out of
// sight he and a watchman share a single corner on the way to the bell.
const GardenKnocker=(()=>{
 const {sin,cos,exp,hypot,atan2,PI,min,max,abs}=Math;
 const x=681.47,z=1174.73,azimuth=.989;
 const c=cos(azimuth),s=sin(azimuth),u=x+.883*c+.417*s,w=z-.883*s+.417*c;
 const home=-1.85+azimuth;
 // The name the man at the gate shouts belongs to his neighbour.
 // The two red coats keep their identities even if their order changes.
 const given=id=>id===0?'威尔':id===2?'埃米尔':id===4?'汤姆':'';
    const signs=[
      [[-7,-8,-3.3,8.8],[-3.3,8.8,.45,-2.9],[.32,-3,3.18,8.5],[3.14,8.45,7,-9]],
      [[-4.4,-8.3,-5,8.5],[-5.22,-7.9,5.58,-8.32],[-4.74,-.19,3.85,-.9],[-5,8,5.92,7.82],[-.86,-11.18,3.45,-15.38]],
      [[-7.04,-8.08,6.92,-8.51],[.52,-8.1,-.44,9.49],[-2.47,9.08,1.94,8.92]]
    ];
 function stockPage(kit){
   const id=kit?.stockOwner;
   if(!kit?.improved||!given(id))return null;
   const engraved=kit.salute===id,whom=engraved?given(id):'';
   const gave=kit.disarmed?.includes(id);
   const mark=signs[id/2],word=['像两道挨着的山沟','三横，上头还带了一撇','一横，一竖，像晒衣裳的木架子'][id/2];
   const heading=engraved?whom+'的枪':'枪上有个记号';
   let story;
   if(engraved){
     const again=kit.firstLoose&&kit.disarmed?.[0]===id?'我打落的那把枪，一路都在我肩上。':'他把枪交给我时，我只顾数弹药。';
     story=again+'在西配房，他一拍胸口，说他叫'+whom+'。我摸了摸枪托。原来这儿也留着他的名字。'
   }else if(gave)story='我把枪接过来，拇指碰着一块毛边。'+word+'。木头上一处，铁盖上还有一处。';
   else story='枪是我从石板上捡的。铁盖上刻着个记号，'+word+'。我拿袖子擦了擦。贴脸的木头上也有。';
   return {place:'大宫门 · '+heading,company:'线膛枪',words:story,carried:true,markName:whom,word,mark,owner:id}
 }
 // The drawing is made from the very cuts on the held rifle. The two
 // surfaces sit side by side on a scrap of paper. No text from a save
 // is ever interpreted as a tag or path.
 function plate(id,rubbing){
   if(!given(id))return '';
   const d=signs[id/2].map(([x,y,a,b])=>'M'+x+' '+y+'L'+a+' '+b).join('');
   const opening='<svg aria-hidden="true" viewBox="0 0 312 122" fill="none" stroke-linejoin="round" stroke-linecap="round">';
   const edge='<path d="M17 16L283 8L295 19L302 99L34 113L11 97Z" fill="#b6975d" opacity=".21"/>';
   if(!rubbing){
      const knots=Array.from({length:15},(_,i)=>{
         const y=35+3.18*i;
         return '<path d="M18 '+y+' q42 '+(i-7)+' 76 0 t59 -1" opacity="'+(.08+.05*(i%3))+'"/>'
      }).join('');
      return opening+edge+
       '<g transform="rotate(-4 156 62)"><path d="M13 35Q66 20 92 25L137 30 168 24 291 27 303 91H144Q86 85 16 96Z" fill="#996339" stroke="#573621" stroke-width="2"/>'+
       '<g stroke="#2b180c">'+knots+'</g><path d="M16 37Q57 24 101 28L135 33" stroke="#d5aa63" stroke-width="2"/>'+
       '<path d="M151 29H295V87H151Z" fill="#39443c" stroke="#302c1e" stroke-width="3"/>'+
       '<path d="M156 35H289V78H156Z" fill="#758177" stroke="#e7c991" stroke-width="2"/>'+
       '<path d="M183 40H263M181 73H265" stroke="#b1baa9"/>'+
       '<g fill="#303a36" stroke="#c4b489" stroke-width="1.7"><circle cx="169" cy="56" r="6"/><circle cx="276" cy="56" r="6"/></g>'+
       '<path d="M165 58l8-4m99 4l8-4" stroke="#ecd9a5" stroke-width="1.2"/>'+
       '<path d="'+d+'" transform="translate(89 62) scale(1.87)" stroke="#e2ab6d" stroke-width="2.38"/>'+
       '<path d="'+d+'" transform="translate(89 61) scale(1.87)" stroke="#42271b" stroke-width="1.5"/>'+
       '<path d="'+d+'" transform="translate(223 58) scale(1.18)" stroke="#fff0cb" stroke-width="2.3"/>'+
       '<path d="'+d+'" transform="translate(222.5 57) scale(1.18)" stroke="#222820" stroke-width="1.66"/></g></svg>'
   }
   const ink=Array.from({length:41},(_,i)=>{
      const x=23+i*6.21,y=29+5*sin(i*1.74),z=94+7*sin(i*2.37);
      return '<path d="M'+x+' '+z+'l18 '+(y-z)+'" opacity="'+(.24+.096*(i%4))+'"/>'
   }).join('');
   return opening+edge+
     '<g transform="rotate(-3 156 61)"><g stroke="#2b352d" stroke-width="9.27">'+ink+'</g>'+
     '<g stroke="#2d382f" opacity=".73"><path d="M20 42L289 39M13 86L291 82M27 54L302 54M89 47L288 46M17 69L198 66M25 37L286 31M27 94L259 89"/></g>'+
     '<g class="pencil" stroke="#f7e5b9"><path d="'+d+'" transform="translate(91 65) scale(3.1)" stroke-width="1.91"/>'+
     '<path d="'+d+'" transform="translate(219 67) scale(2.16)" stroke-width="2.18"/>'+
     '<circle cx="169" cy="62" r="5" stroke-width="3"/><circle cx="271" cy="62" r="5" stroke-width="3"/></g></g></svg>'
 }
 const source={x:653.8,z:1139.1};
 // Place the pin on a full paving slab south of both actors. Grid
 // rounding must not point the final stride through the helper's boot.
 const spot={x:(x+u)*.5,z:(z+w)*.5};
 const desk={px:683,py:1176,garden:'圆明园',name:'西配房东侧 · 值更人',
       aliases:['门班','门房','梆子','放下枪的人','让路','值更腰签','冯六'],lantern:'值更人'};
 const range=t=>{t=max(0,min(1,t));return t*t*(3-2*t)};
 const diff=a=>atan2(sin(a),cos(a));
 const gone=(kit,n)=>kit.fallen?.some(v=>(v&~1)===n);
 function number(kit){
   const first=kit?.disarmed?.find(n=>n>=0&&n<=4);
   return first!=null&&!gone(kit,first)?first:undefined
 }
 function page(kit){
   if(!kit?.watchman)return null;
   const kept=kit.watchman==='road';
   const helper=kit.disarmed.find(n=>n<=4);
   const dead=gone(kit,helper),loose=kit.firstLoose&&kit.disarmed[0]===helper;
   const friend=given(kit.heardName),name=given(kit.salute);
   const memory=loose?'宫门口，我一枪打落他手里的长枪。隔了几道门，这双手替冯六摁着伤口。':'';
   const a=kept?'我替他们看着路口，梆子从他手里滚出去。':'我替他把撕下来的袖口抻平。他一使劲，疼得直吸气。';
   if(name)return {place:'西配房 · '+name,company:kept?'守路':'搭手',words:memory+a+
      (friend?'我喊了声“'+friend+'”。他摇头，手往自己胸前一拍。“'+name+'。”':
         '我告诉他我叫顺子。他往自己胸前拍了拍，说他叫'+name+'。')+
      (dead?'后来我还是开了枪。冯六说，我这一道口子，是他给摁住的。':
         '我以为他要问路。他跟着念了两遍我的名字。头一遍，念成了笋子。')};
   return {place:'西配房 · 门班还在',company:kept?'守路':'搭手',words:
     (memory||'值更的冯六教过我，三下梆子，是自己人。')+a+
     (dead?'冯六叫我收枪。那人撕下的那条袖子，还是缠在他胳膊上。':loose?'我把手从扳机上拿开。他朝我点了一下头。':'我认出布边上那条线。宫门口，我叫他举起手来。到这儿，轮到我给他搭把手。')}
 }
 // Shunzi pulls the two ends of the torn cuff taut, then doubles
 // the cloth over. Use the contact points on the solved hands both in
 // the garden and through the short first-person lens.
 function ribbon(T,parent,own=v=>v){
   const count=18,cols=4;
   const geometry=own(new T.BufferGeometry()),colors=[],indices=[];
   const attr=new T.Float32BufferAttribute(new Float32Array(3*cols*(count+1)),3);
   for(let i=0;i<=count;i++)for(let j=0;j<cols;j++){
     const n=cols*i+j;
     colors.push(...(j===0||j===3?[.37,.19,.108]:[.91,.81,.644]));
     if(i&&j)indices.push(n-5,n-1,n-4,n-1,n,n-4)
   }
   geometry.setAttribute('position',attr.setUsage(T.DynamicDrawUsage));
   geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(indices);
   const cloth=new T.Mesh(geometry,own(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94})));
   cloth.name='顺子 · 抻平撕开的袖口';cloth.frustumCulled=cloth.visible=false;parent.add(cloth);
   const a=new T.Vector3(),b=a.clone();
   function pull(left,right,t,wearer=false){
      cloth.visible=true;
      if(wearer){
         parent.worldToLocal(left.localToWorld(a.set(0,-.063,0)));
         parent.worldToLocal(right.localToWorld(b.set(0,-.063,0)))
      }else{
         a.set(-.057,-.071,.005).applyQuaternion(left.quaternion).add(left.position);
         b.set(.057,-.071,.005).applyQuaternion(right.quaternion).add(right.position)
      }
      const d=a.distanceTo(b),drop=.013+.079*(1-range((d-.09)/.193));
      for(let i=0;i<=count;i++){
         const u=i/count,s=sin(PI*u),roll=sin(7*u+4*t);
         const x=a.x+u*(b.x-a.x);
         const y=a.y+u*(b.y-a.y)-drop*s;
         const z=a.z+u*(b.z-a.z)+.021*roll*s;
         for(let j=0;j<cols;j++){
            const width=(j===0?-1:j===1?-.88:j===2?.88:1)*(.014+.011*s);
            attr.setXYZ(cols*i+j,x+.27*width*roll,y+width,z+width*.73*roll)
         }
      }
      attr.needsUpdate=true;geometry.computeVertexNormals()
   }
   return {hide(){cloth.visible=false},pull}
 }
 function greetings(visitor,known){
    const name=given(visitor),other=given(known);
    const from=visitor===2?'法兵':'英兵';
    return [
      [other?'顺子|'+other+'？':'顺子|我叫顺子。',1.69,other?'wrong':'hello'],
      [from+'|'+name+'。',1.68,'chest'],
      [other?'顺子|噢，'+name+'。我叫顺子。':'顺子|'+name+'。',other?2.27:1.42,'hello'],
      [name+'|笋……子？',1.43,'try'],
      ['顺子|顺。顺着走的顺。',1.87,'hello'],
      [name+'|顺子。',1.43,'yes'],
      ['冯六|'+name+'。劳你了。',2.22,'feng']
    ]
 }
 // From the south court a man can hear the watchman's baton fall.
 // Make for the open flagstone on his right. Going straight for the
 // injured hand would lead through the other shoulder or the post.
 // The clapper first slips from under the watchman's elbow. The
 // first impact is shared by the sound, the glance and the roll.
 function tumble(t,height=.993){
    const floor=.068,h=height-floor,fall=Math.sqrt(2*h/9.81),age=t-.218;
    const d=max(0,age-fall),f=min(1,max(0,age)/fall),b=min(1,d/.245);
    const roll=range(d/.718);
    const dx=-.123-.28*roll,dz=.632+.42*roll;
    return {x:x+dx*c+dz*s,z:z-dx*s+dz*c,high:floor+h*(1-f*f)+1.201*b*(1-b)*.245,
       f,roll,d,land:age>=fall}
 }
 function toSleeve(e){
    if(!e.disarmed||e.departure==null||e.die||e.retired||
       !given(e.number)||e.z<1176||e.z>1199||hypot(e.x-x,e.z-z)>28)return null;
    const near=e.z<w+1.63&&e.x<u-.18;
    const points=near?[[x-1.65,z+2.19],[u+.13,w+2.37]]:[[u+.19,w+1.98]];
    if(e.x>=u&&e.z<w+1.15)points.length=0;
    points.push([u,w]);
    return {points,at:0,asked:false,look:0,settle:0,jam:0}
 }
 function approach(e,q,dt,walk,p){
    const point=q.points[q.at],next=q.points[q.at+1];
    // The last pace slows before he turns and kneels. A close rider
    // or a man watching from the doorstep can still delay the handoff.
    const gap=hypot(e.x-u,e.z-w);
    let toward=home;
    if(point){
       const dx=point[0]-e.x,dz=point[1]-e.z,d=hypot(dx,dz);
       const before=next?atan2(next[0]-e.x,next[1]-e.z):home;
       toward=atan2(dx,dz);
       toward+=diff(before-toward)*range((1.57-d)/1.42);
       const v=1.31+1.61*range((gap-.21)/2.97);
       const ahead=p&&hypot(p.x-u,p.z-w)<1.1&&abs(p.y-e.y)<1.26;
       if(ahead&&gap<1.49&&!next){
          GardenPatrol.stop(e);GardenPatrol.face(e,home,dt,3.07);
       }else if(walk(e,point[0],point[1],v,dt,next?.149:.053)){
          q.at++;
          e.bypass=e.march=e.probe=null;
          q.jam=0
       }else if(e.blocked>.39){
          if(!q.jam&&next&&gap>2.26){
             // The outside of this post can be full. Try the other
             // end of the same slab once, still using the walking test.
             point[0]=u+(e.x<u?1.38:-1.37);
             point[1]=w+2.81;
             q.jam=1
          }
          e.blocked=0;e.bypass=e.march=e.probe=null
       }
    }else{
       GardenPatrol.stop(e);
       if(GardenPatrol.face(e,home,dt,3.28)<.079&&gap<.092)q.settle+=dt;
       else q.settle=0
    }
    const off=max(-.68,min(.68,diff(toward-e.dir)));
    q.look+=(off-q.look)*(1-exp(-dt*8.14));
    return q.settle>=.078
 }
 function create(T,layer,nav,streets,actors,field,ear,sound,remember,rememberName){
   const root=new T.Group(),suede=new T.Group();
   root.name='西配房 · 门班还在';root.visible=false;layer.add(root);
   const y=nav.floor(x,z),V=(...a)=>new T.Vector3(...a);
   let current=null,active=false,response=null,actor=null,ready=false;
   let waiting=false,early=false,pending=null,joined=1,looseAt=null;
   let dist=Infinity,nearby=false,atRisk=false,work=null;
   let seen=false,due=0,elapsed=0,shock=0,stop=0,raised=0,stretch=0;
   let rolling=0,talk=0,fear=0,settled=0,once=false,after=false;
   let called,learned,loose=false,offer='',phrase=null,canAsk=0;
   let answer=0,shake=0,thank=0,pitch=0;
   let roller,mallet,thread,band,cloth,shades,buckle,strip;
   const both=new Map(),sleeve=V(),free=V(),palm=V(),fist=V(),wrist=V(),p0=V(),p1=V();
   const where=p=>hypot(p.x-spot.x,p.z-spot.z);
   // Brass bands, a hardwood watchman's clapper, a bundle and the
   // frayed strip of a coat. No new materials are made during play.
   function createProps(){
     const make=(color,metalness=0)=>new T.MeshStandardMaterial({color,metalness,roughness:metalness?.48:.87});
     const horn=make(0x301c15),wood=make(0xb47243),gold=make(0xc49a50,.51),pad=make(0x504336);
     const weave=make(0xe6d6b3),selvedge=make(0x704333),knot=make(0x484739);
     const box=new T.BoxGeometry(1,1,1),rod=new T.CylinderGeometry(1,1,1,12);
     function mesh(g,geo,m,u,v,w,a,b,c){
       const o=new T.Mesh(geo,m);g.add(o);o.position.set(u,v,w);o.scale.set(a,b,c);
       o.castShadow=o.receiveShadow=true;return o
     }
     const beam=(g,m,...a)=>mesh(g,box,m,...a);
     function stick(g,m,u,v,w,r,length,angle=0){
       const b=mesh(g,rod,m,u,v,w,r,length,r);b.rotation.z=angle;return b
     }
     const post=new T.Group();root.add(post);post.position.set(x-.77*c-.064*s,y,z+.77*s-.064*c);post.rotation.y=.27+azimuth;
     beam(post,horn,0,.69,0,.096,1.38,.099);
     beam(post,pad,0,.088,0,.233,.176,.255);
     for(const h of [.266,1.264,1.397])beam(post,gold,0,h,0,.102,.034,.104);
     beam(post,wood,.025,1.346,0,.166,.068,.41);
     // A square horn lantern. A single open face points towards the walk.
     const paper=new T.MeshStandardMaterial({color:0xf2cf82,emissive:0xf5982c,emissiveIntensity:.42,roughness:.91});
     beam(post,paper,.008,1.078,.216,.177,.323,.17);
     for(const h of [.894,1.263])beam(post,horn,.008,h,.216,.232,.041,.22);
     for(const k of [-1,1])for(const l of [-1,1])beam(post,horn,.008+k*.09,1.078,.216+l*.09,.011,.356,.011);
     // Three horizontal strokes echo the watch signal.
     for(let i=-1;i<=1;i++)beam(post,selvedge,.008,1.078+.048*i,.304,.088+.014*abs(i),.012,.007);
     for(let i=-1;i<=1;i++)stick(post,wood,.126*i,.052,.26+.077*i,.0495,.43,-PI*.5);
     beam(post,knot,0,.162,.29,.295,.139,.369);
     for(const i of [-1,1])beam(post,selvedge,.093*i,.164,.29,.021,.151,.384);
     shades=[field.shadow(root,x,z,.87,.58),field.shadow(root,u,w,.9,.55),field.shadow(root,post.position.x,post.position.z,.83,.93)];
     for(const shade of shades)shade.position.y=y+.014;
     root.add(suede);suede.position.set(x-.094,y+.068,z+.664);
     roller=new T.Group();suede.add(roller);
     stick(roller,wood,0,0,0,.063,.347,-PI*.5);
     for(const d of [-1,1])stick(roller,horn,.137*d,0,0,.065,.035,-PI*.5);
     beam(roller,horn,0,.057,.023,.215,.009,.024);
     mallet=new T.Group();root.add(mallet);
     stick(mallet,wood,0,-.03,0,.013,.262);
     stick(mallet,horn,0,.105,0,.024,.075,PI/2);
     stick(mallet,gold,0,.069,0,.014,.018);
     band=new T.Group();root.add(band);
     stick(band,weave,0,0,0,.068,.142);
     for(const dx of [-.062,-.039,.021,.061])stick(band,weave,0,dx,0,.071,.011);
     stick(band,selvedge,0,.046,0,.072,.006);
     buckle=beam(band,wood,0,.038,.07,.036,.031,.014);
     thread=new T.Group();root.add(thread);
     cloth=new T.Mesh(new T.PlaneGeometry(1,1,2,18),weave.clone());
     cloth.name='松开的袖口';cloth.material.side=T.DoubleSide;
     cloth.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
     cloth.frustumCulled=false;thread.add(cloth)
   }
   function build(n){
     if(!actor){
        actor=field.visitor('geng');root.add(actor.g);actor.g.visible=true;
        actor.g.position.set(x,y,z);actor.g.rotation.y=.372+azimuth;
        createProps();
        actor.g.userData.storyHold=(s,limb,pole)=>{
          const w=limb.wrist;
          if(s>0){
            w.set(.251,1.147-.093*stretch+.015*sin(elapsed*1.8),.318);
            pole.set(.71,-.83,-.43);wrist.copy(w)
          }else{
            w.set(-.096-.034*stretch,1.087+.158*stretch,.242+.139*stretch);
            pole.set(-.71,-.58,-.24);free.copy(w)
          }
        }
     }
     if(n==null)return null;
     const i=n>>1;
     if(!both.has(i)){
        const unit=actors.soldier(i);unit.root.visible=unit.barrel.visible=false;
        both.set(i,unit)
     }
     const unit=both.get(i),ux=u,uz=w;
     unit.barrel.visible=false;
     return {unit,number:n,idx:i,x:ux,y:nav.floor(ux,uz,y),z:uz,dir:home,side:1,dist:Infinity,handed:i%2?1:-1,
       hp:0,withdrewWith:100,disarmed:true,giver:true,departure:0,die:0,shedAt:0,
       away:false,cover:0,knee:0,strafe:0,reload:0,move:0,warning:0,trigger:0,watchAim:0,bash:0,stun:0}
   }
   function lend(avatar,pose){
     const u=avatar.g.userData,hold=u.storyHold,grip=u.storyGrip;
     const t=work.progress||0,reach=range(t/.185)*(1-range((t-.795)/.205));
     const pull=range((t-.16)/.28)*(1-range((t-.58)/.236));
     const out=range((t-.524)/.261);
     const down=V(0,-1,0),q=new T.Quaternion(),pivots=[];
     u.storyHold=(s,arm,pole)=>{
       hold?.(s,arm,pole);
       arm.wrist.lerp(p0.set(s*(.113+.104*pull),1.026+.081*pull+.047*s*out,.339+.114*out),reach);
       pole.set(.731*s,-.64,-.37)
     };
     u.storyGrip=(s,hand,support,index)=>{
       grip?.(s,hand,support,index);
       q.setFromUnitVectors(down,p0.set(-s*.69,-.24,.658).normalize());
       hand.quaternion.slerp(q,reach);
       const fingers=support.tools[index]?.mesh?.morphTargetInfluences;
       if(fingers)fingers[4]+=(.76-fingers[4])*reach;
       pivots[s>0?1:0]=hand
     };
     try{pose()}finally{u.storyHold=hold;u.storyGrip=grip}
     if(pivots[0]&&pivots[1]&&t>.096&&t<.92){
        strip??=ribbon(T,avatar.g);strip.pull(pivots[0],pivots[1],t,true)
     }else strip?.hide()
   }
   function hide(){
     strip?.hide();
     root.visible=false;
     if(current)current.unit.root.visible=false
   }
   function reset(task,kit,fresh){
     const id=number(kit);
     const allow=task?.id>=0&&task.id<=6&&id!=null;
     early=task?.id>=0&&task.id<=4;
     if(!fresh&&allow&&(active&&current?.number===id||
          task.id===1&&pending?.number===id))return;
     if(pending)pending.sleeveRoad=null;
     looseAt=null;pending=null;joined=1;waiting=task?.id===0&&id==null&&!kit?.watchman;
     hide();response=kit?.watchman||null;active=allow;current=null;
     called=kit?.heardName;learned=kit?.salute;
     loose=!!kit?.firstLoose&&id!=null&&id===kit.disarmed[0];
     canAsk=answer=shake=thank=pitch=0;phrase=null;offer='';
     work=null;nearby=atRisk=ready=seen=after=once=false;
     elapsed=due=shock=stop=raised=talk=fear=rolling=0;
     stretch=settled=response?1:0;dist=Infinity;
     if(response){rolling=1;after=true}
     if(actor)actor.g.rotation.y=.372+azimuth;
     if(!active&&!waiting)return;
     current=build(id);
     if(shades)shades[1].visible=!!current;
     palm.set(0,0,0);fist.set(0,0,0)
   }
   // Use one model on the road. The field copy takes over the pose
   // only on the last stone. A shot, retry or detour cannot create a
   // second man from the dropped gun.
   function send(e,kit){
     if(!waiting||pending||current||number(kit)!==e.number)return;
     const q=toSleeve(e);
     if(!q)return;
     e.sleeveRoad=q;pending=e;
     called=kit.heardName;loose=!!kit.firstLoose&&kit.disarmed[0]===e.number;
     e.blocked=0;e.bypass=e.probe=e.march=null
   }
   function tending(e,dt,walk,p){
     if(!pending||pending!==e||!e.sleeveRoad)return false;
     if(!approach(e,e.sleeveRoad,dt,walk,p))return true;
     current=build(e.number);current.dir=e.dir;
     current.x=e.x;current.y=e.y;current.z=e.z;
     e.die=3;e.unit.root.visible=false;e.sleeveRoad=null;
     active=ready=true;waiting=false;pending=null;joined=0;elapsed=0;
     streets.place({x:current.x,z:current.z,y:y+.661,h:.661,w:.24,d:.235,c:1,s:0,walkOnly:true});
     return true
   }
   function place(){
     if(!active&&!waiting)return;
     streets.place({x:x-.77*c-.064*s,z:z+.77*s-.064*c,y:y+.661,h:.661,w:.185,d:.31,c:1,s:0});
     streets.place({x,z,y:y+.661,h:.661,w:.277,d:.244,c:1,s:0});
     if(current)streets.place({x:current.x,z:current.z,y:y+.661,h:.661,w:.24,d:.235,c:1,s:0,walkOnly:true})
   }
   const site=()=>!early&&active&&!response&&current&&!current.away?[desk]:[];
   function help(){
     if(offer&&response&&learned==null&&!current.away&&!phrase){
       phrase={lines:greetings(current.number,called),i:-1,age:0,beat:''};
       sound.play('rustle',.14);offer='';
       return true
     }
     if(phrase)return true;
     if(!nearby||response||work||current.away)return false;
     work={method:nearby===2?'road':'hands',age:0};
     sound.play('rustle',-.22);
     return true
   }
   function attacked(){
     work=null;nearby=false;atRisk=false;current.away=true;
     after=true;shock=2.2;talk=2.4;offer='';phrase=null;
     return '冯六|我这一道口子，是他给摁住的。'
   }
   function gesture(t){
     const lift=raised;
     const turn=range((t-.13)/.36),tie=work?range(work.age/.7):settled;
     const job=barrel=>{barrel.visible=false};
     job.yaw=.18*(1-lift)-.08*sin(elapsed*2.21)*tie;
     job.yaw+=.31*turn*(1-lift);
     job.gaze=.48*(1-turn)-.06*lift;
     job.yaw=job.yaw*(1-answer)+shake;
     job.gaze=job.gaze*(1-answer)+pitch;
     job.identify=thank;
     job.palms=lift;job.relax=0;
     job.hands=(s,w)=>{
       const reach=s>0?.41:.389;
       w.set(s>0?.119:-.084,1.118+stretch*.04+(s>0?.083:0)+.018*sin(3.68*elapsed+s),
           reach-.061*tie-.11*stretch);
       w.lerp(p0.set(s*.301,.904,.117),stretch);
       if(s>0&&thank)w.lerp(p0.set(.134,1.29,.198),thank);
       if(joined<1)w.lerp(p0.set(s*.286,.98,.094),1-range(joined));
       w.lerp(p0.set(s*.372,1.46+.081*lift,.372),lift)
     };
     job.contact=(s,w)=>{if(s>0)palm.copy(w);else fist.copy(w)};
     return job
   }
   // At one end the strip is already around Feng's arm. The other end
   // follows the visitor's actual solved wrist, then falls after tying.
   function bind(t){
     const e=current,tail=1-range(stretch);
     const bandage=actor.g.localToWorld(sleeve.copy(wrist));
     const turn=e?.unit.barrel.parent;
     if(turn&&root.visible&&e.unit.root.visible&&palm.lengthSq()>.01){
       turn.localToWorld(p0.copy(palm));turn.localToWorld(p1.copy(fist));p0.lerp(p1,.41)
     }else p0.copy(bandage).add(p1.set(.26,.088,.061));
     p1.set(.05+.036*sin(2.5*t),-.184+.028*sin(t),.053).add(bandage);
     p0.lerp(p1,max(1-tail,raised,!e||e.away?1:1-range(joined)));
     band.position.copy(bandage);
     band.rotation.set(.671,actor.g.rotation.y,-.21);
     buckle.visible=stretch>.52;
     const a=cloth.geometry.attributes.position;
     const sag=min(.195,.72*p0.distanceTo(bandage));
     for(let i=0;i<=18;i++){
       const v=i/18,m=sin(PI*v);
       const dx=.014*m*sin(t*2+v*4);
       const dy=-sag*m*(1.24-.54*stretch)+.013*sin(PI*6*v+t*3)*m;
       const dz=.046*m;
       for(let k=0;k<3;k++){
          const width=(k-1)*(.037-.012*v);
          a.setXYZ(3*i+k,
            bandage.x+(p0.x-bandage.x)*v+dx+width*(.81*v+stretch*.22),
            bandage.y+(p0.y-bandage.y)*v+dy+width*.29*m,
            bandage.z+(p0.z-bandage.z)*v+dz+width*(1-v*.65))
       }
     }
     a.needsUpdate=true;cloth.geometry.computeVertexNormals()
   }
   function draw(dt,time){
     if(!root.visible||!waiting&&(!ready||!active))return;
     const e=current,u=e?.unit;
     actor.pose({time,dt,phase:0,speed:0,lower:.177-.15*stretch+.13*fear,
        look:.26+.051*sin(elapsed*2)-.17*stretch,speak:talk>0?.45+.37*sin(time*14):0});
     if(u)u.root.visible=!!(!e.away||e.die<8||dist<24);
     shades[1].visible=!!u?.root.visible;
     if(u?.root.visible){
       u.root.position.set(e.x,e.y,e.z);u.root.rotation.y=e.dir;
       e.cover=range(joined)*(1-raised)*(.68-.52*stretch);
       u.pose({time,ground:nav,who:e,move:0,cover:e.cover,down:min(e.die,1),work:e.away?null:gesture(stop),
          trauma:e.away?time-e.traumaAt:8,high:e.high,handed:e.handed,wounded:e.wounded,pitch:0});
       u.barrel.visible=false
     }
     if(waiting||looseAt!=null){
        const fall=tumble(looseAt==null?0:time-looseAt);
        actor.g.localToWorld(p1.set(.306,.993,.328));
        suede.position.set(p1.x+(fall.x-p1.x)*fall.f,y+fall.high,
           p1.z+(fall.z-p1.z)*fall.f);
        suede.rotation.y=azimuth-.37*fall.f-.13*fall.roll;
        roller.rotation.x=(fall.f-1)*2.17+fall.roll*7.36
     }else{
        const rot=range(rolling/.718);
        const dx=-.123-.28*rot,dz=.632+.42*rot;
        suede.position.set(x+dx*c+dz*s,y+.068+.028*sin(PI*2*rot)**2,z-dx*s+dz*c);
        suede.rotation.y=azimuth-.37-.13*rot;roller.rotation.x=rot*7.36
     }
     mallet.position.copy(actor.g.localToWorld(p0.copy(free)));
     mallet.rotation.set(.63,.52+azimuth,.74+.15*sin(2.4*elapsed)+.25*fear,'YXZ');
     bind(elapsed)
   }
   function tick(dt,p,yaw,time,action,say){
     strip?.hide();
     if(waiting){
       elapsed+=dt;dist=where(p);
       root.visible=dist<79;
       if(pending&&(!pending.disarmed||pending.departure==null||pending.die||pending.retired)){
          pending.sleeveRoad=null;pending=null
       }
       const road=pending?.sleeveRoad;
       if(road&&looseAt==null)looseAt=pending.departure;
       if(road&&!road.asked&&tumble(time-looseAt).land){
          road.asked=true;rolling=.001;
          const prop=tumble(time-looseAt);
          road.look=max(-.68,min(.68,diff(atan2(prop.x-pending.x,prop.z-pending.z)-pending.dir)));
          if(dist<34)ear.play('woodCall',prop,p,yaw,time)
       }
       if(rolling)rolling+=dt;
       return
     }
     if(!active)return;
     if(joined<1)joined=min(1,joined+dt/.73);
     if(!ready){
       // Do not show two copies if the old file is still walking away.
       if(action.visible(current.number))return;
       ready=true
     }
     current.dist=hypot(current.x-p.x,current.z-p.z);
     dist=where(p);
     root.visible=dist<79;
     if(!root.visible){current.unit.root.visible=false;nearby=atRisk=false;work=phrase=null;offer='';return}
     elapsed+=dt;talk=max(0,talk-dt);shock=max(0,shock-dt);
     const blocked=dist>21||!nav.line(p.x,p.z,spot.x,spot.z,.13,p.y);
     const angle=diff(atan2(spot.x-p.x,p.z-spot.z)-yaw);
     const trained=action.aim&&abs(diff(atan2(current.x-p.x,p.z-current.z)-yaw))<atan2(.68,current.dist)+.162;
     const attentive=joined===1&&dist<7.36&&!blocked&&!action.busy;
     const canSee=joined===1&&dist<16.7&&!blocked&&(dist<5.5||abs(angle)<1.38)&&
          (!early||dist<2.62||action.sight(current));
     if(current.away)current.die+=dt;
     const speak=(s,n=3.4)=>{
        say(s,n);talk=min(2.5,n*.83);due=elapsed+n+.43
     };
     if(!blocked&&!seen&&canSee&&!response&&!current.away&&!action.busy&&!action.talking){
        seen=true;rolling=.001;
        if(early){
           speak(loose?'顺子|我打落了他的枪。……他在替冯六摁伤口。':'冯六|顺子，枪放下。他过来帮我的。',3.42)
        }else if(loose){
           say('顺子|是他……宫门口，我打掉了他的枪。',3.24);
           due=elapsed+3.67
        }else speak('冯六|先别开枪！他帮我摁着胳膊呢。',3.24)
     }
     if(rolling)rolling+=dt;
     const alert=trained&&!blocked||shock>0&&dist<13;
     if(alert&&!current.away)stop=1.53;
     else stop=max(0,stop-dt);
     raised+=((trained&&!blocked||shock>.6?1:0)-raised)*(1-exp(-dt*6.9));
     if(!current.away){
       const toward=atan2(p.x-current.x,p.z-current.z);
       const released=max(raised,stretch*.68,answer);
       const target=home+diff(toward-home)*released;
       const angle=diff(target-current.dir),limit=dt*4.96;
       current.dir+=max(-limit,min(limit,angle));
       if(actor)actor.g.rotation.y=.372+azimuth+.27*diff(atan2(p.x-x,p.z-z)-(.372+azimuth))*stretch
     }
     fear+=((alert?1:0)-fear)*(1-exp(-dt*6));
     if(!alert&&attentive&&!action.talking&&!work&&!response&&seen&&!once&&!current.away&&elapsed>due){
        once=true;
        speak('冯六|顺子，替我把布头抻开。要不，帮我瞧着路口。',4.5)
     }
     atRisk=alert&&!current.away&&attentive;
     const lane=action.aim&&abs(angle)>1.85&&dist<5.65&&action.speed<.78;
     current.raised=raised;
     const soft=attentive&&!response&&!current.away&&!action.shot&&!action.busy&&(!early||canSee);
     nearby=soft&&!work&&!alert&&!action.aim&&action.speed<3.7&&
       (dist<2.62||abs(angle)<1.64)&&dist<(action.ride?6.04:4.19)?(action.ride?2:1):0;
     if(work){
       const near=work.method==='hands';
       if(!soft||alert||action.speed>1.94||work.sight&&!lane||near&&(dist>4.42||action.aim||action.ride)){
          work=null
       }else{
          work.age+=dt;
          work.progress=min(1,work.age/(near?1.79:2.63));
          if(work.progress>=1){
            response=work.method;work=null;nearby=false;settled=1;
            canAsk=elapsed+2.12;
            remember(response);
            sound.play('wrap',.23);
            speak(near?'冯六|昨儿还嘱咐你别拿袖子裹伤。瞧，今儿先撕了他的。':
               '冯六|扎好了。劳你看着路口。替我跟他说……算了，他也听不懂。',4.33)
          }
       }
     }
     // Looking away to cover the lane is a real alternative to reaching
     // down, even if the player never touches an interaction key.
     if(soft&&!work&&!response&&seen&&!alert&&lane){
        work={method:'road',age:0,progress:0,sight:true}
     }
     const together=response&&attentive&&!current.away&&!alert&&!action.aim&&!action.shot&&
        action.speed<2.36&&dist<(action.ride?5.94:4.58)&&(dist<2.67||abs(angle)<1.49);
     if(phrase){
       if(!together){
          phrase=null;canAsk=elapsed+1.26
       }else{
          const line=phrase;
          line.age+=dt;
          if(line.i<0||line.age>=line.until&&!action.talking){
             line.i++;
             if(line.i>=line.lines.length)phrase=null;
             else{
                const [words,seconds,beat]=line.lines[line.i];
                line.age=0;line.until=seconds+.126;line.beat=beat;
                talk=0;
                if(beat==='feng'){
                  speak(words,seconds);
                  learned=current.number;rememberName(learned)
                }else{
                  say(words,seconds);
                  if(beat==='chest')sound.play('linen',-.1,{tuck:true})
                }
             }
          }
       }
     }
     // Feng can still be explaining the clapper while a finger is
     // down. Don't withdraw the very same invitation mid-press.
     offer=together&&!phrase&&learned==null&&elapsed>=canAsk?
       (given(called)?'喊'+given(called):'道谢'):'';
     if(response&&!phrase&&!after&&elapsed>due&&!action.talking&&!action.busy&&canSee&&!current.away){
        after=true;speak('冯六|过御桥，听三下梆子。你走东边，西墙那头交给我。',4.9)
     }
     const beat=phrase?.beat,t=phrase?.age||0;
     answer+=((phrase&&!alert?1:0)-answer)*(1-exp(-dt*5.6));
     const across=range((t-.29)/.25)*(1-range((t-1.06)/.43));
     shake=beat==='wrong'?.32*sin((t-.34)*8.1)*across:0;
     const chest=beat==='chest'?range(t/.42)*(1-range((t-.98)/.62)):0;
     thank+=((alert?0:chest)-thank)*(1-exp(-dt*14));
     pitch=(beat==='yes'?.17:beat==='try'?-.129:beat==='chest'?.097:0)*across;
     current.peerJaw=beat==='chest'||beat==='try'||beat==='yes'?
        range(t/.115)*(1-range((t-.79)/.24))*(.5-.47*cos((beat==='try'?10.7:13.48)*t)):0;
     stretch+=((work?range(work.progress||0):settled)-stretch)*(1-exp(-dt*6.8))
   }
   function hint(touch){
     if(atRisk)return '他已经放下枪了　·　放低枪口';
     if(offer)return touch?(given(called)?'叫他一声“'+given(called)+'”':'替冯六道谢'):'U '+offer+
       (given(called)?'　·　宫门口听到的名字':'　·　替冯六说声谢');
     if(!nearby)return '';
     const title=nearby===2?'守路':'帮忙';
     if(touch)return nearby===2?'替冯六守住路口':'帮冯六抻平布头';
     return 'U '+title+(nearby===2?'　·　停一停，让他扎紧':'　·　也可以转身瞄住路口')
   }
   return {reset,send,tending,place,site,tick,draw,lend,help,hint,attacked,hide,
     fire(){if(active&&ready)shock=1.68},
     get target(){return active&&ready&&!current.away&&root.visible?current:null},
     get key(){return offer||(nearby?(nearby===2?'守路':'帮忙'):null)},
     get chatting(){return !!phrase},
     get beside(){return !!(response&&dist<6.9&&!current?.away&&root.visible)},
     get word(){
       const act=this.key;
       return act?'lantern-'+current.number+'-'+act:''
     },
     get work(){return work},
     status(){return active&&ready?{x:desk.px,z:desk.py,id:current.number,visible:root.visible,nearby,seen,raised,stretch,
       helper:[current.x,current.z],work:work?.method||'',response,dead:current.away,
       called,learned,offer,beat:phrase?.beat,age:phrase?.age,answer,shake,thank}:null}
   }
 }
 return {number,page,create,source,desk,ribbon,given,stockPage,plate,signs,tumble,toSleeve,approach}
})();
