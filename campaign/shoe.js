// 周五在御河旁修鞋。渡头的毛豆原本答应替他捎个平安。
// The little shoe is unique. Hearing that the family made it across
// doesn't require it, and doesn't take it away from the next finder.
const GardenSole=(()=>{
 const {floor,min,max,hypot,atan2,cos,sin}=Math;
 const file=Object.freeze({id:43,kind:'stare',code:'shoe',title:'一只虎头鞋',order:'拾鞋'});
 const father={px:701,py:1189,name:'御河鞋摊',shoe:'father',garden:'御河',aliases:['周五','鞋匠','鞋摊','钉鞋','报平安','虎头鞋','送鞋']};
 const landing={px:493,py:813,name:'南岸栈桥 · 毛豆',shoe:'runner',garden:'坦坦荡荡',aliases:['渡口','跑腿','毛豆','栈桥','托带','送鞋人','虎头鞋']};
 const basket={px:459,py:861,name:'鱼篓边的虎头鞋',shoe:'fish',garden:'坦坦荡荡',aliases:['一只鞋','鱼池','拾鞋','棉鞋','鱼篓','报平安']};
 // Surveyed through the gates using the same ground and clearance as
 // the chart. Keeping the walk fixed gives saved distances a meaning.
 const route=[[493,813],[493,810],[478,820],[470,820],[468,820],[468,852],[468,860],
   [468,862],[470,864],[470,865],[471,866],[472,867],[474,899],
   [473,907],[471,911],[471,913],[475,917],[475,921],[475,923],
   [476,925],[480,926],[481,926],[482,958],[481,962],[484,966],
   [488,969],[492,969],[494,969],[498,973],[500,977],[502,979],
   [503,979],[503,980],[519,995],[535,996],[543,996],[547,996],
   [549,997],[550,1013],[550,1015],[550,1016],[566,1032],[574,1039],
   [576,1039],[577,1039],[609,1071],[625,1087],[633,1090],[637,1090],
   [638,1091],[642,1092],[644,1092],[645,1092],[649,1124],[649,1128],
   [649,1130],[665,1144],[669,1146],[669,1148],[677,1156],[676,1160],
   [676,1164],[676,1165],[689,1178],[695,1184],[698,1187],[699,1188],
   [701,1189]];
 const lengths=[0];
 for(let j=1;j<route.length;j++){
   const [x,z]=route[j-1],[X,Z]=route[j];
   lengths.push(lengths.at(-1)+hypot(X-x,Z-z))
 }
 const meters=lengths.at(-1),end=Math.ceil(meters*10);
 const fresh=()=>({where:0,known:0,steps:0});
 // where 0 at the pool, 1 in hand, 2 on the way, 3 handed over,
 // 4 delivered by the runner. known records people and the spoken word.
 function valid(q){
   if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).length!==3)return false;
   const {where:w,known:k,steps:s}=q;
   if(![w,k,s].every(Number.isSafeInteger)||w<0||w>4||k<0||k>15||s<0||s>end)return false;
   if(k&4&&(k&3)!==3||k&8&&(!(k&2)||!w)||s>0&&!(k&2))return false;
   if(!w)return !!k&&!s;
   if(w===4)return s===end&&!!(k&2);
   if(s>=end||w===3&&!(k&1)||w===2&&!(k&2))return false;
   return w===2||!s||!!(k&8)
 }
 function point(d){
   let lo=1,hi=lengths.length-1;
   while(lo<hi){
     const m=(lo+hi)>>1;
     if(lengths[m]<d)lo=m+1;else hi=m
   }
   const [x,z]=route[lo-1],[a,b]=route[lo];
   const f=max(0,min(1,(d-lengths[lo-1])/(lengths[lo]-lengths[lo-1])));
   return {x:x+(a-x)*f,z:z+(b-z)*f,dir:atan2(a-x,b-z),i:lo}
 }
 function address(q){
   if(!q?.steps)return landing;
   if(q.where===4)return father;
   const {x:px,z:py}=point(q.steps*.1);
   return {...landing,px,py,name:'送鞋人 · 毛豆',garden:'去御河的路上',kind:q.where===2?'送鞋':'等你'}
 }
 function places(q,active){
   const out=[father];
   if(q?.where!==4)out.push(address(q));
   if(!q?.where&&!active)out.push(basket);
   return out
 }
 function order(who,q,far=false){
   const w=q?.where||0,k=q?.known||0;
   if(who==='fish')return w?'':'拾鞋';
   if(who==='father'){
     if(w===1)return '递鞋';
     if(w>=3)return '问候';
     return k&2&&!(k&4)?'报平安':k&4?'问候':'问鞋'
   }
   if(w===4)return '';
   if(w===2)return far?'喊住':'取回鞋';
   return w===1?'托带':'问渡'
 }
 function talk(who,state){
   const next=state?{...state}:fresh(),k=next.known,w=next.where;
   let line='',cue='',name='';
   if(who==='fish'){
     if(w)return;
     next.where=1;name='顺子';
     line=k&1?'就这一只。周师傅说的，鞋底上的五个针眼儿。':
       k&2?'虎头鞋，鞋底上一个「五」。毛豆说的那只！':'棉花里还裹着个小铜铃。鞋底上，白线缝了个「五」。';
     cue=k&2?'回栈桥找毛豆，或亲自带给周五':'一只虎头鞋　·　手记纸背'
   }else if(who==='runner'){
     if(w===4)return;
     name='毛豆';next.known|=2;
     if(w===2){
       next.where=1;next.known|=8;
       line='交还给你。路上慢点儿，他那摊子可开到天亮。';cue='虎头鞋回到手里　·　毛豆在这里等'
     }else if(w===1){
       next.where=2;
       line=k&8?'还是我走罢。你有马，赶急事去。':
         k&2?'成，御河东边，钉鞋摊子。认得。我见着人再撒手。':
         '这是周五家小丫头的！娘俩是我送过河的。该我捎给他，我跑一趟。';
       cue='毛豆去御河送鞋　·　追上他还能取回'
     }else line=w===3?'老周听见那一声，是不是笑了？':
       k&2?'临走她还喊呢，告诉我爹，单着一只脚我也能蹦。':
       '娘俩过了河，叫我捎只鞋给御河的周五。洋兵追来，我把鞋塞鱼篓里了。';
   }else if(who==='father'){
     name='周五';next.known|=1;
     if(w===1){
       next.where=3;
       line=k&4?'你带了话，又跑一趟。听，这铜铃还是她自己挑的。':
         '别拆那棉花。说好了，娘俩平安过了河，就给我捎一只回来。你听……';
       cue='周五把鞋挂在摊前'
     }else if(w===3)line='当初缝上去，嫌响，恨不得剪下来。今儿听着，倒好。';
     else if(w===4)line='毛豆跑掉了一只底儿。我给他钉上了，没收钱。';
     else if(k&2&&!(k&4)){
       next.known|=4;name='顺子';
       line=w===2?'周师傅，娘俩过河了！毛豆正捎鞋过来，我跑快了几步。':'周师傅，毛豆送的船。娘俩都过河了。我先来跟你说一声。';cue='捎个平安　·　信儿带到了'
     }else line=k&4?'知道，知道。针都拿倒了。':
       k&1?'鞋底儿上五个针眼，连起来是个「五」。我闺女缝的。':
       '你从坦坦荡荡那头来？娘俩要是过了河，船上就会捎只虎头鞋回来。'
   }else return;
   return {next,line:name+'|'+line,cue}
 }
 // Facing north is negative Z in the listener's frame.
 function bell(sound,p,yaw,runner){
    const x=runner.x-p.x,z=runner.z-p.z;
    const a=atan2(x,-z)-yaw;
    sound.play('shoeBell',sin(a),{soft:true,distance:hypot(x,z),back:-cos(a)})
 }
 function page(q,chart){
   if(!q)return;
   const {known:k,where:w}=q;
   let words,mark;
   if(w===3){
     words=k&4?'我去报了平安，又把鞋带去给他。周五在摊前挂了根麻绳。风一来，虎头一晃一晃的。':
       '他没先看鞋底，先捏了捏鞋帮。棉花里头叮的一声。他说，过了河才给捎回来。';
     mark=father
   }else if(w===4){
     words='毛豆把鞋送到了。人跑破了鞋底，周五让他把脚往凳上一搁。捎来一只小鞋，钉好一只大鞋。';mark=father
   }else if(w===2){
     words='毛豆把鞋揣在胸前，绕过几座桥，往御河去了。走到哪儿，铃就响到哪儿。遇见他还可以接过来。';
     mark=address(q)
   }else if(w===1){
     words=k&8?'我半道从毛豆手里取回虎头鞋。他说话还在喘。他等在原地，我再托他一回也使得。':
       '虎头鞋里头，一颗铜铃。鞋底缝了个「五」。御河东边有个钉鞋的周五。南岸栈桥那边的毛豆常跑这趟。';
     mark=father
   }else if(k&4){words='报了平安，忘了说小鞋还在鱼池边的篓里。老周穿了两回线都没穿上。';mark=basket}
   else if(k&2){
     words='毛豆说，娘俩过了河。他丢了那只本该带回来的鞋。口信也能带到，我想先去告诉钉鞋的。';mark=father
   }else{
     words='御河的周五等一只虎头鞋。鞋来，就知道妻子和女儿平安过了河。南岸栈桥的毛豆守着渡口。';mark=landing
   }
   return {place:'捎个平安',company:w===2?'送鞋途中 · 约余 '+Math.ceil(meters-q.steps/10)+' 米':w===4?'毛豆':w===3?'周五':'虎头鞋',
      words,carried:!chart,mark:chart?mark:null}
 }
 return {file,father,landing,basket,valid,point,meters,end,places,address,order,talk,page,bell}
})();
// The courier moves one stride at a time. Away from the player his
// feet still have to get past every corner, bridge and temporary box.
function makeShoeWalk(nav,streets){
 const {min,max,sin,cos,abs,hypot,atan2,exp}=Math,S=GardenSole;
 const angle=d=>atan2(sin(d),cos(d));
 const m={x:493,z:813,y:0,dir:1,phase:0,speed:0,turn:0,d:0};
 let speed=0,job=null,path=null,join=0,again=0;
 function reset(q){
    const d=(q?.steps||0)*.1,point=S.point(d);
    Object.assign(m,{...point,d,y:nav.floor(point.x,point.z),speed:0,phase:0,turn:0});
    speed=again=0;job=path=null
 }
 function stop(dt,dir){
    speed=0;m.speed=0;m.turn=0;
    if(dir!=null)turn(dt,dir,3.35)
 }
 function turn(dt,dir,rate){
    const a=angle(dir-m.dir);
    const spin=min(rate*dt,max(-rate*dt,a));
    m.dir+=spin;m.turn=spin/max(.001,dt*rate);
    return abs(a-spin)
 }
 function* around(){
    const planner=makeGardenGuide(nav,streets,[],true);
    for(const extent of [4.6,9.8,14.1]){
       const d=min(S.meters,m.d+extent),p=S.point(d);
       if(!streets.free(p.x,p.z,.43))continue;
       const nodes=yield* planner.threshold(m,[p.x,p.z]);
       if(nodes?.length>1)return {d,nodes:nodes.slice(1).filter(([x,z],i)=>hypot(x-nodes[i][0],z-nodes[i][1])>.0001)};
       yield
    }
    return null
 }
 function step(dt){
   if(m.d>=S.meters)return true;
   if(job){
     const r=job.next();stop(dt);
     if(!r.done)return false;
     job=null;
     if(r.value){join=r.value.d;path=r.value.nodes}
     else again=1.27;
     return false
   }
   if(again>0){again-=dt;stop(dt);return false}
   const travel=1.96+.17*sin(m.d*.136)+.076*cos(m.d*2.48);
   speed=min(travel,speed+dt*5.72);
   const stride=min(.143,dt*speed);
   let x,z,d=m.d,finish=false;
   if(path?.length){
     const [a,b]=path[0],gap=hypot(a-m.x,b-m.z);
     const k=gap>.00001?min(1,stride/gap):1;
     x=m.x+(a-m.x)*k;z=m.z+(b-m.z)*k;finish=k===1
   }else{
     d=min(S.meters,d+stride);
     const next=S.point(d);x=next.x;z=next.z
   }
   const a=atan2(x-m.x,z-m.z);
   if(turn(dt,a,5.3)>.48){speed=m.speed=0;return false}
   const gap=hypot(x-m.x,z-m.z);
   const parts=max(1,Math.ceil(gap/.068));
   let height=m.y;
   for(let i=1;i<=parts;i++){
     const X=m.x+(x-m.x)*i/parts,Z=m.z+(z-m.z)*i/parts;
     // Start looking for a detour before his shoulders touch the
     // obstacle. A planner needs enough room for its first step.
     if(!streets.free(X,Z,path?.length?.305:.42)||!nav.clear(X,Z,height,.31)){
       job=around();path=null;stop(dt);return false
     }
     height=nav.floor(X,Z,height)
   }
   m.speed=gap/dt;m.d=d;
   m.x=x;m.z=z;m.y=height;
   if(finish){
      path.shift();
      if(!path.length){m.d=join;path=null}
   }
   return m.d>=S.meters
 }
 reset();
 return {body:m,reset,step,stop}
}

// The two people share the shoe's geometry with the man at the pond,
// but only the person who has it can draw it.
function makeShoeErrand(T,layer,nav,streets,field,raiders,sound){
 const {min,max,sin,cos,abs,hypot,atan2,exp,PI}=Math,S=GardenSole;
 const road=makeShoeWalk(nav,streets),m=road.body;
 const at=q=>({x:q.px,y:nav.floor(q.px,q.py),z:q.py});
 const cobbler=at(S.father),fish=at(S.basket);
 const distance=(p,q)=>hypot(p.x-q.x,p.z-q.z);
 const nearer=(p,q,r)=>distance(p,q)<r&&abs(p.y-q.y)<1.68&&nav.line(p.x,p.z,q.x,q.z,.12,p.y);
 const hand=()=>raiders.shoeCopy();
 let stall,boy,pool,wait=0,hold=0,alarm=0,carry=false,completed=false;
 let greeted=0,spooked=false,voice=0,beat=0,nextBell=0,hang=0;
 let seen=-1,written=0;
 // Reuse vertex buffers and coloured cloth between the three sites.
 const timber=new T.MeshLambertMaterial({color:0x713e28});
 const reed=new T.MeshLambertMaterial({color:0xd0a262});
 const ink=new T.MeshLambertMaterial({color:0x232020});
 const copper=new T.MeshLambertMaterial({color:0xb06c30});
 const red=new T.MeshLambertMaterial({color:0xbc3519});
 const cream=new T.MeshLambertMaterial({color:0xffd9a0});
 const indigo=new T.MeshLambertMaterial({color:0x243e4c});
 const gold=new T.MeshBasicMaterial({color:0xffd792,toneMapped:false});
 const cube=new T.BoxGeometry(1,1,1),rod=new T.CylinderGeometry(1,1,1,14);
 const globe=new T.SphereGeometry(1,12,9);
 function group(parent,name,x=0,y=0,z=0){
    const g=new T.Group();g.name=name;parent.add(g);g.position.set(x,y,z);return g
 }
 function add(g,geo,mat,x,y,z,w,h,d){
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);
    o.castShadow=o.receiveShadow=true;g.add(o);return o
 }
 const slat=(g,m,...args)=>add(g,cube,m,...args);
 const stick=(g,m,x,y,z,r,h)=>add(g,rod,m,x,y,z,r,h,r);
 const bead=(g,m,x,y,z,r)=>add(g,globe,m,x,y,z,r,r,r);
 function lantern(parent,x,y,z){
    const g=group(parent,'六角灯',x,y,z);
    stick(g,ink,0,.341,0,.013,.39);
    const shade=add(g,new T.CylinderGeometry(.168,.152,.36,6),gold,0,0,0,1,1,1);
    for(const k of [-1,1])stick(g,red,0,.19*k,0,.179,.047);
    for(let k=0;k<6;k++){
      const a=k*PI/3;
      stick(g,copper,.162*sin(a),0,.162*cos(a),.011,.39)
    }
    stick(g,red,0,-.279,0,.026,.137);
    const light=new T.PointLight(0xffb451,3.76,4.6,1.7);light.position.y=-.127;g.add(light);
    return {g,light,shade}
 }
 function buildBasket(){
    const g=group(layer,'鱼篓 · 散了一地的芦梗',fish.x,fish.y,fish.z);
    // Broken willow ribs and a split carrying hoop. Leave enough
    // space in the mouth for the turned-up toe and the ankle bell.
    const bin=group(g,'旧篓',-.28,.016,-.17);bin.rotation.y=.6;
    stick(bin,ink,0,.39,0,.247,.018);
    for(let i=0;i<16;i++){
      const y=.024+.024*i,r=.216+.054*sin(i/15*PI)+.033*i/15;
      stick(bin,i%4?reed:timber,0,y,0,r,.019)
    }
    for(let k=0;k<11;k++){
      const a=k*2*PI/11;
      stick(bin,copper,.256*sin(a),.236,.256*cos(a),.014,.412)
    }
    for(let k=0;k<5;k++){
      const s=stick(g,reed,-.11+.17*k,.031+k*.009,.215,.008,.81);
      s.rotation.z=PI/2;s.rotation.x=.21+k*.55
    }
    const model=hand();bin.add(model);model.position.set(.06,.446,0);model.rotation.z=.24;
    slat(bin,red,-.15,.23,.243,.044,.451,.023).rotation.z=-.195;
    const sparkle=bead(model,gold,.081,.097,.04,.018);
    const hoop=add(bin,new T.TorusGeometry(.259,.014,6,20,PI),timber,0,.393,-.097,1,1,1);
    hoop.rotation.x=-.32;
    return {g,model,sparkle}
 }
 // Face out across the road. The back edge of the stall is against the
 // garden wall. The way in from the north-west stays open for the runner.
 const face=-1.28,home={x:cobbler.x+1.46,z:cobbler.z-.18,y:cobbler.y};
 const c=cos(face),s=sin(face);
 function place(){
   streets.place({x:home.x+s*.29,z:home.z+c*.29,s,c,w:.791,d:.437,y:home.y+.44,h:.44})
 }
 function buildShop(){
    const g=group(layer,'周五 · 御河鞋摊',home.x,home.y,home.z);
    g.rotation.y=face;
    const man=field.visitor('cobbler');
    g.add(man.g);man.g.visible=true;
    // The worn edge is pale. Three separate tongue-and-groove boards,
    // a shallow drawer for awls, waxed cord and some loose soles.
    for(let i=-1;i<=1;i++)slat(g,i===1?reed:timber,0,.79,.43+i*.176,1.56,.083,.172);
    for(let j of [-1,1]){
      for(let i of [-1,1])slat(g,timber,i*.682,.39,.43+j*.186,.097,.78,.082);
      slat(g,copper,j*.68,.837,.436,.039,.016,.505);
      slat(g,timber,j*.68,.275,.436,.083,.063,.563)
    }
    slat(g,timber,0,.279,.47,1.38,.08,.23);
    slat(g,timber,.293,.65,.515,.59,.196,.42);
    bead(g,copper,.293,.67,.75,.035);
    const soles=group(g,'一双待换的底',.384,.851,.473);
    for(let i=0;i<4;i++){
      const o=add(soles,globe,i%2?ink:cream,0,i*.025,0,.1,.024,.192);
      o.rotation.y=.41+i*.35
    }
    add(g,globe,indigo,0,.851,.394,.161,.028,.078);
    add(g,globe,reed,.01,.887,.392,.142,.015,.067);
    stick(g,red,-.431,.919,.35,.057,.16);
    for(let i of [-1,1])stick(g,copper,-.431,.919+i*.079,.35,.066,.009);
    const loop=new T.TorusGeometry(.064,.012,8,20);
    for(let i=0;i<3;i++){
      const o=add(g,loop,cream,-.316,.848+i*.011,.529,1.1,1,1);
      o.rotation.x=PI/2
    }
    for(let i of [-1,1]){
      slat(g,timber,.77*i,1.22,-.12,.064,2.44,.064);
      slat(g,copper,.77*i,2.295,-.12,.086,.11,.086);
      slat(g,timber,.77*i,2.32,.393,.064,.067,1.28).rotation.x=.126
    }
    const roof=group(g,'褪色蓝布棚',0,2.447,.273);roof.rotation.x=.124;
    slat(roof,indigo,0,0,0,1.857,.054,1.474);
    for(let i=-4;i<=4;i++){
      slat(roof,indigo,.204*i,-.096,.726,.202,.178+.036*sin(i*1.7),.027);
      slat(roof,reed,.204*i,-.133,.742,.202,.022,.008)
    }
    slat(g,reed,0,2.233,.28,1.62,.033,.03);
    const light=lantern(g,.73,1.68,.55);
    // 一块旧幌子，画的是鞋楦，不识字也能认。
    const sign=group(g,'钉鞋幌子',-.703,2.177,.51);sign.rotation.y=.23;
    slat(sign,red,0,-.433,0,.349,.916,.021);
    slat(sign,cream,0,-.332,.013,.292,.648,.012);
    for(const i of [-1,1])slat(sign,red,.094*i,-.852,0,.163,.279,.018).rotation.z=.114*i;
    for(const [y,k] of [[-.216,1],[-.482,-1]]){
      const a=group(sign,'墨印',0,y,.023);a.rotation.z=.531*k;
      add(a,globe,ink,0,.043,0,.068,.088,.009);
      add(a,globe,ink,-.008*k,-.051,0,.046,.061,.009)
    }
    const hanger=group(g,'捎个平安',.437,2.207,.373);
    stick(hanger,reed,0,-.291,0,.005,.579);
    const shoe=hand();hanger.add(shoe);shoe.position.set(-.05,-.754,.04);
    shoe.rotation.set(.12,-.672,-.347);shoe.scale.setScalar(1.18);
    const bell=bead(shoe,copper,.079,.072,.011,.019);
    bead(bell,gold,.011,.004,.013,.004);
    const hammer=group(man.g,'小榔头');
    const handle=stick(hammer,timber,0,0,.069,.014,.256);handle.rotation.x=PI/2;
    stick(hammer,ink,0,0,.191,.038,.127);stick(hammer,copper,0,-.053,.191,.04,.018);
    let handBeat=0,look=0,worry=0;
    const previous=man.g.userData.storyHold;
    man.g.userData.storyHold=(side,arm,pole)=>{
      previous?.(side,arm,pole);
      if(side<0){
        arm.wrist.set(-.076-worry*.19,.977+look*.125+worry*.397,.371-worry*.18)
      }else{
        arm.wrist.set(.106+look*.116,.993+handBeat*.131+look*.12+worry*.122,.177-worry*.106);
        hammer.position.copy(arm.wrist);hammer.rotation.set(-.88*handBeat-.46*look,-.205,0)
      }
    };
    return {g,man,light,sign,hanger,hammer,update(action,fear,dialogue){
       handBeat=action;worry=fear;look=dialogue?1:0
    }}
 }
 function buildRunner(){
    const man=field.visitor('runner'),g=man.g;
    layer.add(g);g.visible=true;g.name='毛豆 · 南岸船帮';
    const bundle=group(g,'毛豆揣着虎头鞋');
    const shoe=hand();bundle.add(shoe);
    shoe.rotation.set(.055,-.741,.092);
    const bell=bead(shoe,gold,.079,.076,.011,.016);
    // The red cord came from the wicker basket handle.
    slat(shoe,red,0,.022,0,.161,.062,.025);
    const previous=g.userData.storyHold;
    g.userData.storyHold=(side,arm,pole)=>{
       previous?.(side,arm,pole);
       if(side<0&&carry){
          arm.wrist.set(-.064,1.109+.024*cos(2*PI*m.phase)+alarm*.12,.237);
          bundle.position.copy(arm.wrist);bundle.position.y+=.037;
          bundle.rotation.z=.08*sin(2*PI*m.phase)
       }else if(side>0&&(hold>0||alarm>.1)){
          arm.wrist.set(.237,1.26+.211*alarm+.115*sin(beat*3),.264)
       }
    };
    return {man,g,bundle,bell}
 }
 let head=0,fear=0,textAt='',ankle=0;
 const clamp=x=>min(1,max(0,x));
 const ease=x=>clamp(x)**2*(3-2*clamp(x));
 function close(){
    if(stall)stall.g.visible=false;
    if(boy)boy.g.visible=false;
    if(pool)pool.g.visible=false;
    wait=hold=alarm=greeted=voice=beat=hang=head=fear=ankle=0;
    textAt='';spooked=carry=completed=false;seen=-1
 }
 function load(q){
    const steps=q?.steps||0;
    road.reset(q);written=seen=steps;
    nextBell=m.d+1.66;ankle=m.y;
    completed=q?.where>=3;carry=q?.where===2
 }
 function sites(q){
    const list=S.places(q,raiders.hasShoe);
    // If he is currently circling a cart he is off the surveyed line.
    if(seen===q?.steps&&list[1]?.shoe==='runner'&&q.steps)
      list[1]={...list[1],px:m.x,py:m.z};
    return list
 }
 function near(p,q){
    if(!q?.where&&!raiders.hasShoe&&nearer(p,fish,3.07))return 'fish';
    if(q?.where!==4&&nearer(p,m,3.31)&&
        (q?.where===2||!nearer(p,home,3.5)||distance(p,m)<distance(p,home)))return 'runner';
    if(nearer(p,home,4.21))return 'father';
    if(q?.where===2&&nearer(p,m,9.64))return 'hail';
    return ''
 }
 // The offer disappears during the reply. Keep the gun down until
 // the conversation is out of earshot, even as the boy sets off.
 function beside(p){
    return nearer(p,m,textAt==='runner'&&voice>0?7.5:5.52)||
       nearer(p,home,textAt==='father'&&voice>0?7.5:5.82)
 }
 function offer(p,q,quiet,fast=false){
    // You can call out from the saddle at a gallop. Passing a shoe
    // from one person's hands to the other takes a slower stride.
    const who=fast?q?.where===2&&nearer(p,m,11.38)?'hail':'':near(p,q);
    if(!who||wait>0||who!=='fish'&&(!quiet||(who==='father'?fear:alarm)>.22))return;
    const order=who==='hail'?hold>0?'':S.order('runner',q,true):S.order(who,q);
    return order?{who,order,title:who==='father'?'周五':who==='fish'?'一只虎头鞋':'毛豆'}:null
 }
 function talk(who,q){
    if(who==='hail'){
      hold=9;voice=2.6;wait=.53;textAt='runner';
      return {line:'毛豆|嗳！等你呢。',cue:'走近毛豆　·　还能接过来'}
    }
    const reply=S.talk(who,q);
    if(!reply)return;
    wait=2.42;hold=0;voice=5.76;textAt=who;
    const w=reply.next.where;
    carry=w===2;completed=w>=3;
    if(q?.where!==w){
       if(w===3)hang=2.63;
       sound.play('shoeBell',0,{twice:w>=3});
       if(w===2)hold=2.06
    }
    if(who==='father')greeted|=1;
    if(who==='runner')greeted|=2;
    return reply
 }
 function drawShop(p,t,dt,d){
    if(d>63){if(stall)stall.g.visible=false;return}
    if(!stall)stall=buildShop();
    const {g,man,light,sign,hanger,hammer}=stall;
    g.visible=true;
    const talk=voice>0&&textAt==='father';
    const looking=talk||d<4.48;
    const along=atan2(p.x-home.x,p.z-home.z)-face;
    const to=looking?min(.83,max(-.83,atan2(sin(along),cos(along)))):0;
    head+=(to-head)*(1-exp(-dt*4.5));
    man.g.rotation.y=head*.57;
    const move=max(0,1-fear*4-(looking?1:0));
    const tap=move*max(0,-cos(t*9.43))*(sin(t*2.36)>.22?.24:1);
    stall.update(tap,fear,talk);
    hammer.visible=fear<.28;
    man.pose({time:t,dt,speed:0,phase:t*.8,look:head*.53,
      lower:fear*.361+move*(.16-.054*tap),speak:talk?.36+.31*cos(t*10):0});
    man.head.rotation.x+=looking?.042*sin(t*3):.37-.142*tap;
    sign.rotation.x=.087*cos(t*2.78);sign.rotation.z=.045*sin(t*2.03);
    light.g.rotation.z=.042*cos(t*2.39);
    light.light.visible=d<14;light.light.intensity=3.73+.178*sin(t*4.125)+.09*cos(t*12.54);
    hanger.visible=completed;
    hanger.rotation.z=hang>0?.274*sin(hang*7)*min(hang,1):.046*sin(t*2.34);
    hanger.rotation.y=.5*sin(t*1.59)
 }
 function ground(x,z){
    const h=nav.floor(m.x+cos(m.dir)*x+sin(m.dir)*z,m.z+cos(m.dir)*z-sin(m.dir)*x,m.y);
    return min(.17,max(-.17,h-ankle))
 }
 function drawRunner(p,t,dt,d,canHear,yaw){
    if(d>54){
      if(boy)boy.g.visible=false;
      ankle=m.y;return
    }
    if(!boy)boy=buildRunner();
    const {man,g,bundle,bell}=boy;
    const talking=textAt==='runner'&&voice>0;
    const v=m.speed,walk=v*dt;
    m.phase=(m.phase+walk/((1.302+.136*clamp((v-.9)/.93)+.941*ease((v-1.69)/1.69))*man.size))%1;
    ankle=m.y+min(.16,max(-.16,(ankle-m.y)*exp(-dt*10.7)));
    g.visible=true;g.rotation.y=m.dir;g.position.set(m.x,ankle,m.z);
    bundle.visible=carry;
    bell.scale.setScalar(.016*(1+.13*sin(m.phase*4*PI)));
    man.pose({time:t,dt,speed:v,phase:m.phase,turn:m.turn,ground,lower:.391*alarm,
      look:alarm?.3*sin(t*7):.116*sin(t*2.21),speak:talking?.42+.29*sin(t*9.1):0});
    if(carry&&m.d>nextBell){
       nextBell=m.d+6.14+1.41*sin(m.d*.72);
       if(d<11&&canHear&&nav.line(p.x,p.z,m.x,m.z,.1,p.y)){
          S.bell(sound,p,yaw,m)
       }
    }
 }
 function tick(p,t,dt,q,frame){
    if((q?.steps||0)!==seen)load(q);
    const {show,canHear,yaw,aim,report}=frame;
    wait=max(0,wait-dt);hold=max(0,hold-dt);voice=max(0,voice-dt);hang=max(0,hang-dt);
    beat+=dt;
    const shop=show?distance(p,home):Infinity,runner=show?distance(p,m):Infinity;
    const basket=show?distance(p,fish):Infinity;
    function threatened(at,d){
       return d<16&&(report||aim&&d<12&&cos(atan2(at.x-p.x,p.z-at.z)-yaw)>.948)&&
          nav.line(p.x,p.z,at.x,at.z,.15,p.y)
    }
    const startled=threatened(m,runner),duck=threatened(home,shop);
    alarm+=(Number(startled)-alarm)*(1-exp(-dt*(startled?10.1:2.47)));
    fear+=(Number(duck)-fear)*(1-exp(-dt*(duck?10.1:2.47)));
    const out={};
    if(carry&&hold<=0&&alarm<.16){
       const arrived=road.step(dt),steps=arrived?S.end:min(S.end-1,Math.floor(m.d*10));
       if(steps!==seen){
          seen=steps;out.next={...q,steps};
          if(steps-written>=152||arrived){written=steps;out.write=true}
       }
       if(arrived){
          out.next.where=4;carry=false;completed=true;hang=3.1;
          out.delivered=true;
          if(show&&shop<12){
            sound.play('shoeBell',0,{twice:true});
            if(canHear){out.line='周五|先别走，你那鞋底儿开了。脚抬高点。';textAt='father';voice=5.1}
          }
       }
    }else{
       const dir=runner<5.48||hold||startled?atan2(p.x-m.x,p.z-m.z):
          q?.where===4?atan2(home.x-m.x,home.z-m.z):m.d<.01?1.09+.36*sin(t*.76):m.dir;
       road.stop(dt,dir)
    }
    if(basket<42){
       if(!pool)pool=buildBasket();
       pool.g.visible=true;pool.model.visible=!q?.where&&!raiders.hasShoe;
       pool.sparkle.scale.setScalar(.019+.009*sin(t*6.48))
    }else if(pool)pool.g.visible=false;
    drawShop(p,t,dt,shop);
    drawRunner(p,t,dt,runner,canHear,yaw);
    if(!startled&&!duck&&max(fear,alarm)<.04)spooked=false;
    if(!show||!canHear||voice||wait||out.line)return out;
    if((duck||startled)&&!spooked&&min(runner,shop)<8.44){
       spooked=true;textAt=duck?'father':'runner';
       out.line=duck?'周五|别举枪！我这是钉鞋的。':carry?'毛豆|慢着，鞋还在我身上呢！':'毛豆|自己人！手里是根缆绳。'
    }else if(!startled&&!duck&&!report){
       if(!(greeted&1)&&nearer(p,home,5.42)){
          greeted|=1;textAt='father';
          out.line=completed?'周五|听，风一吹就响。':q?.known&4?'周五|人过河了，鞋的事儿不急。':'周五|过来歇会儿？给你鞋跟添两颗钉。'
       }else if(!(greeted&2)&&q?.where!==4&&!carry&&nearer(p,m,5.46)){
          greeted|=2;textAt='runner';
          out.line=q?.where===1?'毛豆|你这儿怎么也有个小铃铛？':'毛豆|打听个事，你从鱼池那边过来的？'
       }
    }
    if(out.line)voice=3.53;
    return out
 }
 function status(){
    return {x:m.x,z:m.z,y:m.y,dir:m.dir,speed:m.speed,walk:m.d,
       carrying:carry,held:hold,alarm,fear,done:completed,wait,
       shoeOnHook:!!(stall?.g.visible&&stall.hanger.visible),
       shoeInBasket:!!(pool?.g.visible&&pool.model.visible),
       shoeWithSoldier:raiders.hasShoe,shoeOnMan:!!(boy?.g.visible&&boy.bundle.visible)}
 }
 function catchUp(p){
    if(carry&&nearer(p,m,6.42)){hold=9;return true}
    return false
 }
 return {close,place,near,beside,offer,talk,tick,sites,status,catchUp}
}

// 顺子照着实物描在纸背的鞋样。画中没有印到留档里的文字。
function gardenShoeDrawing(back){
  const shoe=back?`
    <g transform="rotate(-9 146 87)">
      <path fill="#55301f" d="M28 78C21 48 43 30 83 30Q117 29 163 44C191 53 206 44 235 56C281 75 260 117 221 124C191 130 150 112 126 116C88 124 43 125 28 78Z"/>
      <path fill="#192e37" d="M33 78C22 36 72 21 122 39L163 48C191 58 219 44 244 64L250 88Q242 109 211 113C180 112 167 101 130 108C73 120 43 109 33 78Z"/>
      <path fill="#f0cb89" d="M28 69C28 29 68 19 121 35Q158 45 178 46C196 47 219 44 242 59Q267 80 239 101C224 114 185 104 160 103Q145 104 105 111C62 118 27 102 28 69Z"/>
      <path stroke-dasharray="4 4" fill="none" d="M35 68C35 39 64 26 114 39Q159 52 184 52C212 52 230 52 241 68Q255 89 225 98C211 102 175 94 161 96Q136 95 104 104C53 111 34 91 35 68Z"/>
      <path fill="none" stroke="#aa7046" stroke-width="1" stroke-dasharray="3.1 4" d="M45 70Q49 33 105 46T188 59Q233 56 237 76Q242 96 190 90Q148 84 116 94T56 89Q44 82 45 70Z"/>
      ${Array.from({length:17},(_,i)=>'<path stroke="#a66a40" opacity=".78" stroke-dasharray="2 4.2" stroke-width="1.35" d="M'+(57+10.1*i)+' '+(53+Math.min(11,i**1.2))+'l-8 '+(34-11*Math.min(1,i/10))+'"/>').join('')}
      <g transform="translate(95 70) rotate(6)">
        <path fill="#293938" d="M-23-23Q0-25 24-21L22 24L-23 23Z"/>
        <path fill="none" stroke="#edd7ad" stroke-width="1.1" stroke-dasharray="1 3" d="M-20-20L21-19L19 21H-20Z"/>
        <path fill="none" stroke="#fff5d5" stroke-width="2.13" d="M-14-13L14-14M-2-13L-8 11M-13-3L9-4L7 11M-16 12L16 11"/>
        <path fill="none" stroke="#fff5d5" stroke-width=".9" d="M-14-13Q-32-20-26 0Q-24 9-30 18"/>
      </g>
      <path d="M53 112c16 6 40 7 61 2M174 116q36 11 52 3" fill="none" stroke="#e6b570" stroke-width="1.39"/>
    </g>
    <path d="M103 85Q84 118 47 128l10-7m-10 7 14 1" fill="none" stroke="#973220" stroke-width="1.8"/>`:`
    <g transform="rotate(-2 148 81)">
      <path fill="#6b2f24" d="M45 92Q74 80 109 97L218 85Q242 77 245 89Q238 120 204 121L93 133Q57 135 45 114Z"/>
      <path fill="#eadeac" d="M44 93L143 97L242 78Q247 99 227 111C207 121 173 113 138 122Q65 143 44 109Z"/>
      <path fill="none" stroke-dasharray="2 4" stroke-width="1.54" d="M47 106Q73 132 131 116C183 101 214 121 239 96"/>
      <path fill="#b43320" d="M42 85Q64 53 135 65Q147 27 176 23Q210 15 223 28Q244 56 241 89C210 112 159 96 120 110Q65 130 42 99Z"/>
      <path fill="#87301e" stroke="none" d="M125 70Q130 93 117 109Q183 96 233 92L233 78Q201 88 182 85Q144 82 125 70Z"/>
      <path fill="#da8c33" d="M111 55C140 59 149 60 154 75Q180 71 211 56L224 32Q224 22 202 23Q155 21 142 56Q125 55 111 48Z"/>
      <path fill="#fce1a8" d="M120 51Q150 58 151 67C188 63 220 46 225 30Q211 14 178 23Q152 29 141 51Z"/>
      <path fill="#3e251d" d="M151 53Q167 23 202 25Q213 26 216 32Q200 50 153 58Z"/>
      <path stroke-width="1.4" fill="none" stroke="#f4bc63" d="M142 90q21-21 34-8q9 13-4 13q-7-3-2-8M180 86q8-19 25-14q12 7 5 15q-8 7-11-1q0-5 4-5M211 69l12-13"/>
      <path fill="none" stroke="#fee3ad" stroke-width="1.6" stroke-dasharray="2 3" d="M123 104Q177 90 201 94Q227 94 236 83M206 46q20 17 15 45"/>
      <path fill="#b22918" d="M53 50Q34 30 52 22Q68 18 75 39L95 38Q119 8 130 31L125 57Q153 91 110 110Q75 129 44 102Q25 85 38 60Z"/>
      <path fill="#efb354" d="M57 44Q43 37 53 27Q66 28 69 40ZM105 42Q117 21 124 31L120 50Z"/>
      <path fill="#e8a740" d="M50 57Q58 42 79 43Q96 39 109 51L102 59L79 58L55 63Z"/>
      <path fill="none" stroke-width="2.7" d="M68 46l20-2m-16 7 14-1m-20 6 25-2m-13-9 2 9"/>
      ${[58,100].map((x,i)=>'<g transform="translate('+x+' '+(i?69:73)+')"><circle fill="#ebac45" r="14.5"/><circle fill="#fff4cd" r="10.8"/><circle fill="#222322" r="6.9" cx="-2"/><circle fill="#fff4cd" stroke="none" r="2.6" cx="-4" cy="-3"/></g>').join('')}
      <path fill="#ffdfaa" d="M78 83Q93 73 102 86Q112 107 80 107Q50 107 55 91Q59 80 78 83Z"/>
      <path fill="#493023" d="M69 83Q77 79 87 82L80 90Z"/>
      <path fill="none" d="M79 90l1 4q-1 5-9 4m9-4q4 6 9 1M53 90L29 83m24 13-26 1m75-11 28-9m-25 15 28 3"/>
      <path stroke-width="1.2" fill="none" stroke="#fbce82" stroke-dasharray="2 3" d="M54 105Q92 127 128 96M42 60q-10 10-5 20"/>
      <path fill="none" stroke="#552617" d="M197 47Q221 63 239 43Q254 33 253 51"/>
      <path fill="#d49531" d="M252 48Q260 46 260 57Q275 63 265 79Q250 90 243 73Q238 59 250 55Z"/>
      <path fill="none" d="M242 68q11 5 26-1m-15 3 3 11"/>
      <ellipse fill="#fbe7a2" cx="248" cy="62" rx="2.7" ry="4" stroke="none"/>
    </g>`;
  return `<svg viewBox="0 0 294 154" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
   <g stroke="#452c21" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path stroke-width="1" opacity=".45" d="M30 127l170-7M46 132l199-13M63 136l121-10M117 132l69-5"/>
    ${shoe}
   </g>
  </svg>`
}
