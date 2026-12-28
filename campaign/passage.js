// 一段只绑定一个实地事件。任务的原始编号、路线节点、前哨存档位置都不变。
function makePassage(env,journey){
 const {T,path,cam}=env, {traveled}=journey;
 const water=makeWaterTrail(env),palace=makePalaceSeek(env),exit=makeBreakout(env),battery=makeLastBattery(env);
 const ray=new T.Ray(),{min,max,hypot}=Math;
 let current=null,start=0,end=0,offset=0,total=0,progress=0;
 function reset(task,i,p,known=false,reload=false){
   const next=known&&task.id>=143&&task.id<=145;
   const last=next&&!reload&&current===palace?palace.white:null;
   const from=last?.mark===task.id-1&&(last.phase==='lead'||last.phase==='rest')?last:null;
   current?.reset(null,[],p);
   const n=task.arc+1;
   current=task.id===166||n>=4&&n<=8?water:n===9||n>=11&&n<=15?palace:n>=16&&n<=23?exit:n===24?battery:null;
   start=i;end=task.i;offset=traveled[i];total=traveled[end]-offset;progress=0;
   if(current)current.reset(task,path.slice(start,end+1).map(([x,z],j)=>({x,z,m:traveled[j+start]-offset})),p,next?{from}:null)
 }
 // Use the current segment rather than straight-line distance. A switchback can
 // pass within metres of the destination several minutes before the actual gate.
 function locate(p,step){
   const j=min(end,max(start+1,step)),[a,b]=path[j-1],[x,z]=path[j];
   const l=hypot(x-a,z-b)||1,t=((p.x-a)*(x-a)+(p.z-b)*(z-b))/l;
   progress=min(total,traveled[j-1]-offset+max(0,min(l,t)));
   return total-progress
 }
 function tick(dt,s){
   if(!current)return;
   ray.origin.copy(cam.position);
   ray.direction.set(0,.1,.5).unproject(cam).sub(ray.origin).normalize();
   return current.tick(dt,{...s,progress,total,aim:ray})
 }
 return {reset,locate,tick,get mark(){return current===water?water.mark:null},free:water.free,get haul(){return water.haul},get slide(){return water.slide},get visit(){return water.visit},courser:palace.courser,get white(){return current===palace?palace.white:null},get total(){return total},get remaining(){return total-progress},get active(){return !!current}}
}
// Physical actions keep their commitment window. Everything with just a
// single action is either collected in stride or triggered by one input.
function gardenAction(task,leg,intact){
 if(leg)return intact?'work':'pass';
 if(task.id===109)return 'tap';
 if(task.extinguished)return 'pass';
 if(task.obj==='fuse')return task.wet?'tap':'cut';
 if(task.obj==='royal')return 'mount';
 if(task.flow||task.rung||task.broken&&task.obj==='ride')return 'pass';
 if(task.id===287||task.id===4||task.id===110||task.id===281||task.obj==='bell')return 'tap';
 if(task.obj==='trace')return 'look';
 if(task.obj==='rally')return 'listen';
 return 'pass'
}

// Each briefing makes one local opportunity explicit. Story orders remain in
// the journal. Nothing here is a new checkpoint or a mandatory detour.
const GARDEN_TACTICS=[
 '从中门掩护溃兵，或绕小门夹击。夺回枣红，打落正大光明前的号旗。',
 '沿水线追船。在后湖东桥隔岸射响铜钟，给船工多留些靠岸的时间。',
 '追着药迹潜入西汀。熄灯后收枪摸走药签，别让夹道的援兵听见。',
 '池边摆了三盏灯。用瞄具辨出白穗，沿真灯的方向去万方安和。',
 '白马左前掌缺一钉。在临湖西桥找到朱砂蹄印，贴着印子连追两处。',
 '碧桐西廊的印记左右颠倒。绕到门背，看清真正的去向。',
 '过苏堤时数脚步。数到九就伏低，也可以抢先朝射孔开火。',
 '桥头的火捻分两道。打破蓝缸泼灭副捻，再抢到桥脚剪断主捻。',
 '贴着湖墙赶到渡口。等提灯人走远，或从草地上绕开灯光。',
 '摇橹独渡福海。看清岸上枪线，左右压舵避开三轮连射，保住干药。',
 '赶过听涛北汀。过弯前收缰或伏身，别让那一碗药洒尽。',
 '北坡有匹受惊的白马。慢慢走近它，或勒停枣红，叫它应一声。',
 '抄湖西夹道。击断两辆掠铜车轮上的红销，让车堵住追兵。',
 '方外观的铜管还存着水。瞄准红塞放水，替自己开出一条路。',
 '循碎瓷声找系黄绦的茶盘。辨清御前的去向，闯进行殿。',
 '两个人共用一副鞍。看侧翼的号旗，等旗落下再伏低护驾。',
 '藏书散了一地。左右带马，接住两张有朱印的书页，找出夹廊。',
 '隔水辨南墙换岗的旗号。用瞄具看稳金纹，先别开枪。',
 '蹄声里夹着别的声响。在堤上勒马听听，过桥时再试探。',
 '腰牌硌着皇上。俯身收好自己的牌子，或借烟扔出捡来的旧牌引开追骑。',
 '桥面横着一道火捻。纵马接近，在亮起的火线上方跃过去。',
 '四路军号一齐传令。留在灯架外等第四声，灯灭就冲。',
 '宫门外有道垂帘。击断侧墙红锁扣，让帘子落下来挡住枪线。',
 '退守料门，再带皇上冲过炮火。看清落点，策马冲过去或勒马让开。'
];

// Final charge. A shell is committed to one actual spot on the road when
// the report is heard. Braking, veering away and outrunning it all work.
function makeLastBattery({T,props,nav,sound}){
 const group=new T.Group();props.add(group);group.name='正觉寺外 · 炮火';
 const {sin,cos,min,max,hypot,PI}=Math;
 const smoke=[],ring=[],stone=new T.DodecahedronGeometry(.11,0),rock=new T.MeshLambertMaterial({color:0x795034});
 const V=(...v)=>new T.Vector3(...v),q=V(),mesh=(geo,mat)=>{const o=new T.Mesh(geo,mat);group.add(o);return o};
 for(let j=0;j<2;j++){
   const o=mesh(new T.RingGeometry(j?2.73:2.66,2.85,48),new T.MeshBasicMaterial({color:j?0xffd786:0xe65423,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false}));
   o.rotation.x=-PI/2;ring.push(o)
 }
 const tex=document.createElement('canvas');tex.width=tex.height=96;
 const ctx=tex.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,46);
 g.addColorStop(0,'#fffc');g.addColorStop(.48,'#fff8');g.addColorStop(1,'#fff0');ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
 const map=new T.CanvasTexture(tex);
 for(let i=0;i<28;i++){
    const cloud=i<12,o=cloud?new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false})):mesh(stone,rock);
    if(cloud)group.add(o);
    const radius=.7+(i*13%17)*.16;
    smoke.push({o,cloud,v:V(cos(i*2.4)*radius,cloud?1+i%4:3+i%9,sin(i*2.4)*radius)})
 }
 let spots=[],start=0,shot=0,t=0,index=0;
 function reset(task,route){
    spots=[];index=shot=t=0;group.visible=false;
    if(!task?.breakaway)return;
    const length=route.at(-1).m;
    for(const f of task.id===282?[.23,.52,.82]:task.id===283?[.55]:[.37,.7]){
       const m=f*length,j=route.findIndex(a=>a.m>=m);
       if(j<1)continue;
       const a=route[j-1],b=route[j],u=(m-a.m)/(b.m-a.m),x=a.x+u*(b.x-a.x),z=a.z+u*(b.z-a.z);
       spots.push({m,x,z,y:nav.floor(x,z)})
    }
 }
 function tick(dt,s){
    if(!shot){
       group.visible=false;
       while(index<spots.length&&spots[index].m<s.progress-3)index++;
       const a=spots[index];
       if(!a||a.m-s.progress>16.5||hypot(a.x-s.p.x,a.z-s.p.z)>19)return;
       q.set(a.x,a.y+.14,a.z);group.position.copy(q);group.visible=true;
       t=0;shot=1;start=2.15;index++;
       sound.play('enemy',index%2?-.83:.83,{distance:38,space:'open'})
    }
    t+=dt;
    const d=hypot(s.p.x-q.x,s.p.z-q.z),u=t/start;
    for(const r of ring)r.visible=u<1;
    for(const {o} of smoke)o.visible=u>=1;
    if(u<1){
       ring[1].scale.setScalar(max(.03,1-u));ring[0].material.opacity=.71+.26*sin(24*t);
       if(u>.66&&shot===1){sound.play('pass',-.52);shot=2}
       return {hint:d<3.2?'快出红圈！':s.progress>spots[index-1].m?'越过炮口 · 继续跑':'炮弹将落 · 收缰或从红圈旁绕开'}
    }
    const age=t-start;
    for(let i=0;i<smoke.length;i++){
       const {o,cloud,v}=smoke[i];
       o.position.copy(v).multiplyScalar(age*(cloud?.83:1.7));
       if(cloud){
          o.material.color.setHex(age<.18&&i<8?0xffa341:i%2?0x866551:0x5a5044);
          o.material.opacity=max(0,.95-age*.57);
          o.scale.setScalar((age+.44)*(3+i%4))
       }else{
          o.position.y-=13*age*age;o.visible=o.position.y>=0;
          o.rotation.set(t*3+i,i,t*6);o.scale.setScalar(.4+(i%5)*.29)
       }
    }
    if(shot!==3){
       shot=3;sound.play('impact');sound.play('flame',.24);
       if(d<3.15&&Math.abs(s.p.y-q.y)<2.9)return {blast:s.duck?7:16,where:q}
       if(d<6.5)return {toast:'擦过弹坑　·　拉开了距离'}
    }
    if(age>1.72)shot=0
 }
 return {reset,tick}
}

// Consume the previous decision only when the
// relevant site is entered (including retry), never to an unrelated patrol.
function gardenConsequence(t,earned){
 if(!earned)return;
 const skip=(n=1)=>{t.waves=Math.max(1,t.waves-n);if(t.waves===1)t.device=null};
 const shadow=()=>{t.kind='sneak';t.siegeMode='slip';t.shadow=true};
 const breakLine=()=>{t.siegeMode=t.id>185?'gallop':'push';t.waves=1;t.device=null};
 switch(t.id){
  case 24: skip();t.holdFor=14;return '船工早听见钟声，守住十四秒就能靠岸。';
  case 50: shadow();return '认出白穗，沿暗处穿过灯阵。';
  case 62: breakLine();return '掌印通到楼后，纵马绕过枪队。';
  case 74: shadow();return '从反印指的背门潜入，不必惊动守兵。';
  case 86: t.holdFor=9;return '趁冷枪停了，掩护传事人九秒。';
  case 109: shadow();return '巡灯没有示警，贴水潜过斜桥。';
  case 113: t.count=Math.max(1,t.count-1);return '避过三轮岸枪，干药能用，从后侧进水榭。';
  case 135: t.holdFor=10;skip();return '药还在，守住马道十秒就走。';
  case 146: breakLine();return '白马引开骑兵，抢下空鞍直接走。';
  case 154: t.helped=true;return '蹲查夹道断锁，再跟推车的人过堤。';
  case 159: skip();return '铜车堵了巷口，后队赶不过来。';
  case 172: shadow();skip();return '借水声藏住脚步，潜入养雀笼。';
  case 185: t.shadow=true;t.siegeMode="slip";return '茶盘指向后窗，从侧面绕过正门枪阵。';
  case 197: t.holdFor=9;return '躲过了侧翼，给枣红九秒喘息。';
  case 209: t.wet=true;t.cutAndRun=true;return '按书页背图抄入夹廊，剪捻后立即脱身。';
  case 221: t.holdFor=7;skip();return '换岗旗一落，守七秒就能催开门。';
  case 229: shadow();return '听出岸上有动静，贴着背阴处绕过桥头。';
  case 244: t.count=Math.max(1,t.count-1);return '追骑跟着旧腰牌走了，趁空穿过西坡。';
  case 251: t.wet=true;t.cutAndRun=true;return '已认得桥下主捻，割断便能撤走。';
  case 268: breakLine();return '军号还未接上，抢在传令兵前冲过东墙。';
  case 275: skip(2);t.cutAndRun=true;return '垂帘遮住了枪口，灭火就撤。';
 }
}

// Only while the player is actually within sight or earshot. The map retains
// the destination while the upper-left objective gives the local stakes.
const ROAD_STAKES=[
 '', '', '',
 '辨出传灯人，摸进水殿',
 '追对掌印，绕过楼前枪队',
 '看清反印，走书院背门',
 '躲过冷枪，掩护传事人',
 '灭掉副捻，抢救长虹桥',
 '避开巡灯，潜过斜桥', '',
 '护住药碗，争取换马时间',
 '安抚白马，引走堵路追骑',
 '拦下掠铜车，堵住援军',
 '放水灭火，拦住养雀笼的援兵',
 '找到御前用过的茶盘',
 '护住皇上，甩开侧翼',
 '接住书页，找出夹廊捷径',
 '辨清换岗旗，抢过茜园门',
 '听清另一边的动静',
 '收好腰牌，或引开追骑',
 '越过火捻，记下引线走向',
 '抢在回号前冲出合围',
 '放下侧帘，截断宫门枪线',
 '带皇上避开落弹'
];
