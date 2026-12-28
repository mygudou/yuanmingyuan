// 散骑。This ride shares the garden, the player's settings and the laws
// of movement with the story. It has no chapter counter or exit trigger.
const GardenRamble=(()=>{
 const gates=[
   {key:'bridge',name:'东石桥',land:'御河',kind:'骑马',x:716,z:1163,yaw:Math.PI/2,ride:true,
    line:'河堤长，枣红认得路。',aside:'难得这条河堤没人。枣红，咱俩跑一阵？'},
   {key:'lake',name:'南岸灯渡',land:'福海',kind:'行船',x:1443,z:831,yaw:.486,ride:false,
    line:'有一盏灯没亮。',aside:'船还搁在岸边。顺着灯，能划到岛上。'},
   {key:'gate',name:'大宫门',land:'前院',kind:'交火',x:669,z:1238,yaw:0,ride:false,
    line:'门里有一股火药味。',aside:'我的枪在手里。走哪扇门，我自己挑。'},
   {key:'clock',name:'海晏堂',land:'长春园',kind:'水法',x:1999,z:204,yaw:Math.PI/2,ride:false,
    line:'听水报一回时辰。',aside:'小时候，田叔把我扛在肩上，我才看得见这口池子。'}
 ];
 // The order here follows the garden renderer. Keep the campaign's
 // original evening at 1 for older rides that stored no sky at all.
 const skies=[
   ['晴昼',.803,'影子挨着脚边，隔着院子也看得清人。'],
   ['斜阳',.735,'往西看，琉璃瓦上还剩一线亮。'],
   ['晨雾',.376,'隔着雾，脚步比人影先到。'],
   ['雨霁',.67,'天放亮了。低头看石板上的倒影。'],
   ['月夜',.265,'夜里看不远。放慢脚，马蹄还是响的。'],
   ['雪霁',.702,'雪光照得亮，站在空地上很显眼。']
 ];
 const skyOK=i=>Number.isInteger(i)&&!!skies[i]&&i>=0&&i<skies.length;
 const {hypot,abs}=Math;
 const bank={x:1670.5,z:741.24,name:'山房西岸 · 老兵',px:1669,py:743};
 const reported=word=>['voice','iron','home'].includes(word);
 function token(s){
   if(Object.hasOwn(s,'palmSign')&&(!s.palm||s.palmSign!==true))return false;
   if(s.westWord!=null){
      if(!['ask','voice','iron','home'].includes(s.westWord))return false;
      if(s.westWord==='iron'&&!s.pack?.exchanged)return false;
      if(['voice','home'].includes(s.westWord)&&!s.palm)return false
   }
   if(Object.hasOwn(s,'westDrop')){
      const v=s.westDrop;
      if(!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite)||
         !reported(s.westWord)||s.westGift||hypot(v[0]-bank.x,v[1]-bank.z)>6.25)return false
   }
   return !Object.hasOwn(s,'westGift')||s.westGift===true&&reported(s.westWord)
 }
 // A post owns its place, including after the rider leaves the district.
 // Do not refill an empty post when a player leaves and doubles back.
 const spots=[0,31,43,50,61,105,113,129,153,154,156,158,203,244];
 const between=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
 const station=key=>gates.find(q=>q.key===key);
 // The red knot only changes how quickly a round can be handled.
 // A reload in progress keeps its own chamber when the rider leaves.
 function sleeveOK(s){
   if(!Object.hasOwn(s,'sleeve'))return true;
   const t=s.sleeve;
   if(!t||typeof t!=='object'||Array.isArray(t)||!(s.pack?.reserve>0)||
      Object.keys(t).some(k=>k!=='source'&&k!=='cuff')||
      !(t.source==='west'?s.westGift===true:t.source==='tea'&&s.tea?.visited))return false;
   if(!Object.hasOwn(t,'cuff'))return true;
   return t.cuff==='rifle'?s.pack.loadLong===0:t.cuff==='pistol'&&s.pack.loadShort===0
 }
 function valid(s){
   if(!s||s.v!==1||!station(s.start)||!between(s.elapsed,0,1e9)||!between(s.x,-30,3600)||
      !between(s.z,-30,2600)||!between(s.yaw,-Math.PI,Math.PI)||typeof s.ride!=='boolean'||
      !['pistol','rifle'].includes(s.weapon)||s.tea!=null&&!GardenTea.valid(s.tea)||
      s.oars!=null&&!GardenOars.valid(s.oars)||
      s.pool!=null&&!validPool(s.pool)||
      s.halfDay!=null&&!['read','asked','seen'].includes(s.halfDay)||
      s.sky!=null&&!skyOK(s.sky)||
      s.palm!=null&&!['heard','thrown'].includes(s.palm)||
      s.shoulder!=null&&(![1,2].includes(s.shoulder.said)||typeof s.shoulder.rode!=='boolean')||
      s.reprise!=null&&!GardenOars.validRipple(s.reprise)||
      s.skip!=null&&(!Array.isArray(s.skip)||s.skip.length!==2||!Number.isInteger(s.skip[0])||
       !between(s.skip[0],1,12)||!Number.isInteger(s.skip[1])||!between(s.skip[1],1,1600))||
      !token(s)||!sleeveOK(s)||!gardenInventory(s.pack,(s.tea?.rounds||0)+(s.westGift?6:0))||s.pack.supplied!==0)return false;
   const position=(x,z)=>between(x,-30,3600)&&between(z,-30,2600);
   if(s.shades!=null){
     const seen=new Set();
     if(!Array.isArray(s.shades)||s.shades.length>spots.length)return false;
     for(const q of s.shades){
       if(!q||Array.isArray(q)||!spots.includes(q.id)||seen.has(q.id)||
          !position(q.x,q.z)||!between(q.yaw,-Math.PI,Math.PI))return false;
       seen.add(q.id)
     }
   }
   if(s.moor!=null){
     if(!Array.isArray(s.moor)||s.moor.length!==6||s.ride||![-1,1].includes(s.moor[0])||
        !Array.isArray(s.bank)||s.bank.length!==3||!position(...s.bank)||!between(s.bank[2],-Math.PI,Math.PI))return false;
     const [i,x,z,u,v,a]=s.moor;
     if(!between(x,975,1838)||!between(z,170,979)||!between(u,x-9,x+9)||!between(v,z-9,z+9)||
        !between(a,-Math.PI,Math.PI)||i===1&&(x!==1443||z!==601||hypot(u-1443,v-608)>3.06||hypot(x-u,z-v)>8.85))return false;
   }
   if(s.drops!=null){
     const ids=new Set([...(s.pack.disarmed||[]),...s.pack.fallen.map(v=>v&~1)]);
     if(!Array.isArray(s.drops)||s.drops.length>spots.length*3||!s.drops.every(row=>
       Array.isArray(row)&&row.length===5&&row[0]!==s.pack.stockOwner&&ids.delete(row[0])&&position(row[1],row[2])&&
       between(row[3],-Math.PI,Math.PI)&&[1,-1].includes(row[4])))return false;
   }
   if(s.strays!=null){
      if(!Array.isArray(s.strays)||s.strays.length>=spots.length)return false;
      const ids=new Set();
      const vector=(a,n,limit)=>Array.isArray(a)&&a.length===n&&a.every(k=>between(k,-limit,limit));
      for(const v of s.strays){
         if(!v||!spots.includes(v.id)||!v.id||ids.has(v.id)||!between(v.y,-30,120)||
           !between(v.a,-Math.PI,Math.PI)||!vector(v.point,3,3600)||!vector(v.scale,3,3)||
           !position(v.point[0],v.point[2])||!between(v.point[1],-30,120)||
           !vector(v.turn,4,1.0001)||Math.abs(Math.hypot(...v.turn)-1)>.001)return false;
         if(v.kind==='stare'?v.id!==43:
            !['scroll','tug'].includes(v.kind)||!GardenAlbum.sheet(v.id,v.kind))return false;
         if(v.kind==='tug'&&!vector(v.hem,252,3600))return false;
         ids.add(v.id)
      }
   }
   return s.marks==null||Array.isArray(s.marks)&&s.marks.length<=spots.length&&
     s.marks.every(id=>spots.includes(id))&&new Set(s.marks).size===s.marks.length
 }
 // Only a sleeve that took a roll can recognise the traveller. The
 // two numbers are from the forecourt, even if he changed districts.
 // A later casualty here costs that chance. Distant events do not.
 // Keep the remnant with this particular long gun. A soldier
 // taking it for somebody else still has the cloth on his cuff.
 function onStock(kit){
    if(!kit?.improved||kit.stockOwner==null||!kit.reached?.length)return false;
    const man=kit.stockOwner;
    return (man===0||man===2||man===4)&&kit.reached.some(([at,other,cloth])=>
       other===null&&cloth===1&&kit.fallen[at]===man+1)
 }
 function aloneAtGate(kit){
    if(!kit?.reached?.length)return null;
    for(let j=kit.reached.length-1;j>=0;j--){
       const [at,other,cloth]=kit.reached[j],man=kit.fallen[at];
       if(other===null&&cloth===1&&(man===1||man===3||man===5))return man-1
    }
    return null
 }
 function ribbon(kit){
   if(!kit?.reached?.length)return null;
   const gate=id=>id===0||id===2||id===4;
   for(let j=kit.reached.length-1;j>=0;j--){
      const [at,id,cloth]=kit.reached[j],other=kit.fallen[at];
      if(!cloth||!gate(id)||!(other&1)||!gate(other-1)||other-1===id)continue;
      if(kit.disarmed?.includes(id)||kit.fallen.some((x,i)=>
         (x&~1)===id||i>at&&gate(x&~1)))continue;
      return id
   }
   return null
 }
 function create(events,key){
   const posts=spots.map(id=>{const seq=events.findIndex(e=>e.id===id);return {...events[seq],seq}});
   // Each man can leave one weapon here. A larger expedition should not
   // silently evict its first rifles when more than a dozen are on the map.
   const roster=new Set();
   for(const q of posts)for(let i=0;i<Math.min(q.count,3,q.enemies.length);i++)roster.add(q.seq*256+2*i);
   function readable(s){
     return valid(s)&&(!s.shades||s.shades.every(w=>posts.some(q=>w.id===q.id&&gap(w,q)<112)))&&
       s.pack.fallen.every(v=>roster.has(v&~1))&&
       (s.pack.disarmed||[]).every(v=>roster.has(v))
   }
   let tea=GardenTea.blank(),oars=GardenOars.blank(),skip=null,reprise=null,shoulder=null,halfDay=null,palm=null,palmSign=false,air=1;
   // A second entrance into the same courtyard. The player carries a
   // separate kit for this attempt. Never serialise any part of it, even
   // when taking a boat, switching posts, pausing or having a cup of tea.
   let trial=null,westWord=null,westGift=false,westDrop=null,shades=[],sleeve=null;
   const tied=()=>from&&!trial&&sleeve&&sleeve.cuff!=='spent'?sleeve:null;
   function tie(source){
     if(!from||trial||tied()||!(source==='west'?westGift:source==='tea'&&tea.visited))return false;
     sleeve={source};return true
   }
   // A detour to Lu's counter carries one address. Never carry an old
   // inventory, visit ledger or second set of fallen weapons back.
   let returnPlace=null;
   const atCounter=p=>hypot(p.x-GardenTea.stands[0].x,p.z-GardenTea.stands[0].z)<8.3;
   function address(p){
      const {start,x,z,ride,yaw,moor=null,bank=null,pitch,crouch}=p;
      return {start,x,z,ride,yaw,moor,bank:moor?bank:null,
         ...(between(pitch,-1.18,1.28)?{pitch}:{}),...(!ride&&!moor&&crouch===true?{crouch:true}:{})}
   }
   function keptPlace(old){
      if(!old?.returnPlace||old.start!=='bridge'||old.moor||!atCounter(old))return null;
      const back=address(old.returnPlace);
      return readable({...old,...back})?back:null
   }
   let previous=null,record=null,warning='',pending='',from=null,here=null,marks=[],strays=[],storedAt=-1;
   const gap=(p,q)=>hypot(p.x-q.x,p.z-q.z);
   function open(){
     let raw;
     try{
        raw=previous=localStorage.getItem(key);
        if(!raw)return;
        const v=JSON.parse(raw);
        if(readable(v)){record=v;return}
     }catch{
        if(!raw){warning='当前浏览器无法保留散骑进度';return}
     }
     warning='上回散骑的记录读不全，只在本页继续'
   }
   function read(){return record&&JSON.parse(JSON.stringify(record))}
   function begin(where,difficulty,clear){
     const fresh=where==='again',rescue=where==='rest',back=where==='backtrail';
     const chosen=station(fresh?'gate':rescue?'bridge':where),old=fresh?null:read();
     if(!chosen&&!old||rescue&&!old)return null;
     const home=keptPlace(old);
     if(back){
        if(!home)return null;
        delete old.crouch;delete old.pitch;
        Object.assign(old,home)
     }
     returnPlace=rescue?home||address(old):chosen||back?null:home;
     from=chosen||station(old.start);
     trial=fresh?{result:'',shots:0,hits:0,spared:0,elapsed:0}:null;
     tea=old?.tea||GardenTea.blank();oars=old?.oars||GardenOars.blank();skip=old?.skip||null;reprise=old?.reprise||null;
     sleeve=old?.sleeve||null;
     westWord=old?.westWord||null;westGift=!!old?.westGift;westDrop=old?.westDrop||null;
     shoulder=old?.shoulder||null;palm=old?.palm||null;palmSign=!!old?.palmSign;air=old?.sky??1;
     halfDay=old?.halfDay||null;
     shades=old?.shades||[];
     marks=old?.marks||[];strays=old?.strays||[];here=null;storedAt=-1;
     let resume=!!old&&!chosen&&clear(old);
     let {ride,x,z,yaw}=fresh?{...from,z:1206.1,yaw:Math.atan2(-2,26.1)}:resume?old:from;
     if(rescue){
        const counter=GardenTea.stands[0];
        x=counter.px;z=counter.py;ride=false;
        yaw=Math.atan2(counter.x-x,z-counter.z)
     }
     if(old&&chosen&&tea.visit!=null)GardenTinker.passage(tea,old,chosen);
     const pack=old?.pack||gardenRecord(difficulty);
     if(!old){
        pack.supplied=0;pack.reserve=[22,18,14][difficulty];
        pack.cloth=Math.max(pack.cloth,4)
     }
     if(fresh)pack.reserve=24;
     if(!resume&&!rescue)returnPlace=null;
     return {ride,x,z,yaw,pack,crouch:!!(resume&&!ride&&!old.moor&&old.crouch===true),pitch:resume&&between(old.pitch,-1.18,1.28)?old.pitch:undefined,
       pool:old?.pool,weapon:old?.weapon||'rifle',elapsed:old?.elapsed||0,
       drops:old?.drops||[],moor:resume&&old.moor,bank:resume&&old.bank,
       kills:pack.fallen.length,resume,returned:!!old&&!chosen&&!resume}
   }
   function store(p,ride,yaw,elapsed,weapon,pack,drops,moor,horse,pool,pitch,crouch=false){
     if(!from||trial)return;
     if(returnPlace&&(!atCounter(p)||moor))returnPlace=null;
     const value={v:1,...(returnPlace?{returnPlace}:{}),start:from.key,x:p.x,z:p.z,ride,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),
       ...(between(pitch,-1.18,1.28)?{pitch}:{}),...(!ride&&!moor&&crouch?{crouch:true}:{}),
       elapsed,weapon,pack,marks,drops,strays,moor,tea,oars,...(pool?{pool}:{}),...(skip?{skip}:{}),...(reprise?{reprise}:{}),
       ...(tied()&&pack.reserve?{sleeve:{...sleeve}}:{}),
       ...(shades.length?{shades}:{}),...(westWord?{westWord}:{}),...(westGift?{westGift}:{}),...(westDrop?{westDrop}:{}),
       ...(halfDay?{halfDay}:{}),...(shoulder?{shoulder}:{}),...(palm?{palm}:{}),...(palmSign?{palmSign}:{}),...(air===1?{}:{sky:air}),
       bank:moor?[horse.x,horse.z,Math.atan2(Math.sin(horse.dir),Math.cos(horse.dir))]:null};
     if(!readable(value)){pending='这里暂时记不下脚步';return}
     return write(value)
   }
   function write(value){
     const raw=JSON.stringify(value);
     if(!warning){
        try{
          if(localStorage.getItem(key)!==previous)warning='另一页已改动散骑进度，这一页只在窗口里继续';
          else{localStorage.setItem(key,raw);previous=raw}
        }
        catch{warning='散骑只记在本页，请保持这个窗口打开'}
     }
     storedAt=value.elapsed;record=JSON.parse(raw);pending='';
     return true
   }
   function nearby(p){
     let nearest=here?gap(p,here):Infinity,chosen=here;
     for(const q of posts){
        const d=gap(p,q);
        if(d<=65&&(!here||nearest>76||d+19<nearest)&&d<nearest){nearest=d;chosen=q}
     }
     return nearest<92?chosen:null
   }
   function enter(q){
     here=q;
     if(!q)return null;
     // Only borrow a post's scenery and roster. The campaign's fuse,
     // escort, fixed approach and completion predicates never come along.
     const {x,z,i,approach,role,id,name,enemies,seq}=q;
     return {x,z,i,approach,role,id,name,enemies,seq,roam:true,arc:0,
       obj:'roam',kind:id===0?'line':'sneak',waves:1,count:Math.min(q.count,3),noReinforce:true,
       region:name,caption:'散骑',stray:strays.find(a=>a.id===id),performed:true}
   }
   function keep(q){
     if(!here||q===undefined)return;
     const index=strays.findIndex(s=>s.id===here.id);
     if(!q){if(index>=0)strays.splice(index,1);return}
     if(q.id===here.id&&index<0)strays.push(q)
   }
   // A physical lantern belongs to this post. Waiting for daylight
   // never repairs it. The isolated gate trial borrows no lamps.
   const fallenLamp=()=>from&&!trial&&here?shades.find(q=>q.id===here.id):null;
   function snuff(x,z,yaw){
      if(!from||trial||air!==4||!here||fallenLamp()||!Number.isFinite(yaw)||
         !between(x,-30,3600)||!between(z,-30,2600)||gap(here,{x,z})>=112)return;
      const q={id:here.id,x,z,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw))};
      shades.push(q);return q
   }
   function occupied(q,pack,i){
     const number=q.seq*256+2*i;
     return !pack.fallen.some(v=>(v&~1)===number)&&!pack.disarmed?.includes(number)
   }
   function hearsay(kit){
     if(!from)return [];
     const out=[];
     if(trial?.showEast&&trial.east!=='quiet')out.push({name:'东朝房 · 石阶',px:681,py:1184,
       garden:'大宫门',kind:'哨位',aliases:['东朝房','石阶','缴枪','练枪','过招','再试身手'],
       invitation:'前院往东。屋角两头都有路。想试试手里的枪，就朝石阶走。'});
     if(!trial)out.push({name:'海晏堂 · 水法旧景',px:1999,py:204,kind:'水法',garden:'长春园',
       aliases:['水力钟','喷水','十二生肖','铜像','马首','午马','田叔'],
       invitation:'站在石池西边，看看当年水是怎么报时的。'});
     if(!trial)out.push({name:bank.name,px:bank.px,py:bank.py,garden:'接秀山房',kind:'遇见',
       aliases:['接秀山房','老兵','西岸','平安',...(reported(westWord)?['快装','红绳','纸药包']:[]),...(kit.exchanged?['刻痕']:[]),...(palm||westWord?['杨九']:[])],
       invitation:reported(westWord)?
         westGift?'他还在原处，望着大宫门那边。':westDrop?'六颗药子，红绳扎着，落在他脚边的草地上。':'他留了一捆纸药子。靠近些，骑在马上也能接。':
         palmSign?'去西岸。杨九说了，手松两下，他哥哥看得懂。':
         palm?(westWord==='ask'?'回西岸告诉老兵，石灯下那个人还活着。':
           '守岸的人在打听宫门那边的事。和他提一提石灯下的杨九。'):
         kit.exchanged?'听说老兵替人刻过铳柄。带着刚接来的这支去问问。':
         westWord?'他在等大宫门前的消息。':'有人守着西岸，见了从南边过来的就问一声。'});
     for(const q of posts){
       if(q.id===0){
         if(!trial&&(marks.includes(0)||kit.exchanged||palm||westWord))out.push({
           name:palm||westWord==='iron'?'石灯旁的杨九':'石灯旁的伤兵',px:669,py:1193.2,
           kind:'遇见',garden:'大宫门',aliases:['石灯','短铳','递枪','刻痕','伤兵','碎瓷',...(palm||westWord?['杨九']:[])],
           invitation:reported(westWord)&&westWord!=='home'?'回来告诉杨九，他哥哥也松了两下手。在石灯旁趴下来。':
             westWord==='ask'&&!palm?'西岸托我来问问，杨九的手还疼不疼。在他身边装死，听他说话。':
             kit.exchanged?!palm?'我拿了他的短铳。回去挨着他装死，也许能问出他的名字。':
             palm==='heard'?'杨九手里攥着块碎瓷。趴到他身边，他能替我扔。':'他把碎瓷扔出去的时候，手也这么抖。':
             palm==='heard'?'挨着他装死，他能帮你把碎瓷扔远点。两把枪空了也可以找他。':
             '两把枪都空了，靠近看看他手里那支。想听他说话，就在他身边装死。'});
         const cloth=!trial&&ribbon(kit)!=null;
         if([0,1,2].some(i=>occupied(q,kit,i)))out.push({name:'门里的枪声',px:669,py:1208,
           kind:'哨位',garden:'大宫门',aliases:['缴枪','长枪','联军','卫兵','宫门','打枪',...(cloth?['布头','裹伤布','接布','白布','手腕']:[])],
           invitation:cloth?'接过那卷布的人还在站岗。下回经过，先收枪，停一停，看他比什么手势。':
             '前院有人放哨。想试试那杆长枪，可以从门边绕进去。'});
         continue
       }
       const roll=GardenAlbum.sheet(q.id,'scroll');
       if(!roll||GardenAlbum.owned(kit,roll))continue;
       out.push({name:q.name+' · 画轴',px:q.x,py:q.z,kind:'画卷',garden:q.name,aliases:['画轴','画卷','院画','收画',q.name,roll.title],
         invitation:'有人瞧见一卷画。躲起来往旁边扔块瓷片，听听有没有脚步声。'})
     }
     return out
   }
   function stop(){returnPlace=from=here=trial=sleeve=null;pending='';storedAt=-1}
   function crossing(p,kit,elapsed,shots,hits,clear){
      if(!trial||trial.result||!here||here.id!==0||p.hp<=0)return;
      const crossed=p.z<1178.5&&abs(p.x-669)<48;
      if(!crossed&&!clear)return;
      const given=(kit.disarmed||[]).filter(id=>id<=4).length;
      const fallen=kit.fallen.some(id=>id<6);
      const result=!shots&&!fallen&&!given?'过了宫门，一枪没开':given&&!fallen?'兵器留在门口':
         clear?'院子静下来了':abs(p.x-669)>7?'从角门穿过':'闯过了前院';
      Object.assign(trial,{result,shots,hits,spared:given,elapsed});
      return result
   }
   function loc(p){
     if(!trial&&gap(p,bank)<27)return '山房西岸';
     if(here&&gap(p,here)<43)return here.name;
     const q=gates.find(q=>gap(p,q)<50);
     return q?q.name:'三园'
   }
   // Compare with the last complete copy, including a page-only
   // copy in a private window. An offered strip has no third field
   // until it has actually arrived in somebody's hand.
   function brought(kit){
     if(!record||!from||trial)return '';
     const old=record.pack;
     const gun=kit.improved&&!old.improved;
     const cloth=kit.reached?.some(([who,,held])=>held&&
        !old.reached?.some(([j,,kept])=>j===who&&kept));
     return cloth?(gun?'布条和枪':'递出的布'):gun?'线膛枪':''
   }
   function restNeed(){
      // Returning to the same counter already gives access to the cup.
      if(!record||record.start==='bridge'&&atCounter(record))return '';
      const kit=record.pack;
      if(kit.hp<=40||kit.hp<70&&!kit.cloth)return '体力 '+Math.ceil(kit.hp);
      return kit.reserve<6?'备弹 '+kit.reserve:''
   }
   // Only title screens read this. Keep derived place names and art
   // out of the save, including with old itineraries and a trip for tea.
   let lastStop=null,leaf=null;
   function cover(){
      if(!record||from)return null;
      if(record===lastStop)return leaf;
      lastStop=record;
      const home=station(record.start);
      leaf={view:home.key,name:'从'+home.name+'出发'};
      let near=Infinity;
      function visit(q,limit,v){
        const d=gap(q,record);
        if(d>limit||d>=near)return;
        near=d;leaf={view:v,name:q.name}
      }
      if(record.moor)leaf={view:'lake',name:'蓬岛瑶台'};
      for(const q of gates)visit(q,44,q.key);
      for(const q of GardenTea.stands)visit(q,12,q.key==='lake'?'lake':'bridge');
      for(const q of GardenWaters.piers)visit(q,36,'lake');
      return leaf
   }
   function status(){
     return {active:!!from,cover:cover(),restNeed:restNeed(),atLu:!!keptPlace(record),westWord:from&&westWord,westGift:!!from&&westGift,westDrop:from&&westDrop?.slice(),sky:air,key:from?.key,place:here?.name,visits:marks.length,skip,reprise,shoulder:from&&shoulder,palm:from&&palm,palmSign:!!from&&palmSign,
       gateLeft:record?[0,1,2].filter(i=>occupied(posts[0],record.pack,i)).length:3,
       trial:trial&&{...trial},sleeve:tied()&&{...sleeve},
       saved:!!record,at:storedAt,where:from&&record&&!trial?loc(record):'',restAt:from&&record&&!trial?[record.x,record.z]:null,
       warning:warning||pending}
   }
   function sight(p){
     if(here&&gap(p,here)<26&&!marks.includes(here.id))marks.push(here.id)
   }
   function teaSites(){
     if(!from)return [];
     const sites=GardenTea.stands.map(o=>GardenTea.site(o,tea));
     const t=GardenTinker.location(tea);
     if(t&&!GardenTinker.settled(tea))sites.unshift(t);
     return sites
   }
   function skim(hops,distance){
     if(!from||!hops)return false;
     const tenths=Math.round(distance*10);
     if(skip&&(skip[0]>hops||skip[0]===hops&&skip[1]>=tenths))return false;
     skip=[hops,tenths];return true
   }
   function rememberRipple(key){
     if(!from||!GardenOars.validRipple(key)||key.join('/')===reprise?.join('/'))return false;
     reprise=key.slice();return true
   }
   // The guard by the paving stones gets one piece. It stays in
   // his hand if a passer-by only listens, or leaves before release.
   function stoneWord(action){
     if(!from||trial||!action||action!==(palm==null?'heard':palm==='heard'?'thrown':''))return false;
     palm=action;
     // Keep the last safe footing even if the browser is closed
     // while lying still. A conversation is not a safe checkpoint.
     if(record)write({...record,palm});
     return true
   }
   // Hearing a name and hearing the request to pass on the sign
   // can be two different visits. Do not move the saved player or
   // change the saved inventory on either visit.
   function learnSign(){
     if(!from||trial||!palm||palmSign||reported(westWord))return false;
     palmSign=true;
     if(record)write({...record,palm,palmSign});
     return true
   }
   function tellWest(kit){
     if(!from||trial||reported(westWord))return;
     westWord=palm?'voice':kit.exchanged?'iron':'ask'
   }
   function setDown(x,z){
     if(!from||trial||westDrop||westGift||!reported(westWord)||
        !Number.isFinite(x+z)||hypot(x-bank.x,z-bank.z)>6.25)return false;
     westDrop=[x,z];return true
   }
   function receive(){
     if(!from||trial||westGift||!reported(westWord))return false;
     westGift=true;westDrop=null;return true
   }
   function tellEast(){
     if(!from||trial||!palm||westWord==='home'||!reported(westWord))return false;
     westWord='home';
     // Beside the sentries, keep the saved feet and all ammunition
     // together. A sentence can be remembered from cover.
     if(record&&reported(record.westWord)&&record.palm)write({...record,westWord});
     return true
   }
   function rememberHorse(said){
     if(!from||trial||shoulder||![1,2].includes(said))return;
     shoulder={said,rode:false};return true
   }
   // Only what the two have said endures. He can set up the net
   // anew on another visit. A held rod isn't a world save point.
   function halfLeave(next){
     if(!from||trial||next!==(!halfDay?'read':halfDay==='read'?'asked':
           halfDay==='asked'?'seen':'')||!next)return false;
     halfDay=next;return true
   }
   function inSaddle(){
     if(!from||trial||!shoulder||shoulder.rode)return '';
     shoulder.rode=true;
     return shoulder.said===1?'枣红，你那对耳朵，一叫你就转过来。':'唔……就是这么高。'
   }
   function waitSky(i){
     if(!from||trial||!skyOK(i)||air===i)return false;
     air=i;return true
   }
   return {restNeed,brought,canGoBack:p=>!!(from&&returnPlace&&!trial&&atCounter(p)),
     snuff,get shade(){return fallenLamp()},waitSky,get sky(){return from?air:1},get light(){return skies[from?air:1][1]},
     tie,get sleeve(){return tied()},tellWest,tellEast,receive,setDown,get fallen(){return from&&westDrop},get message(){return from&&westWord},get offered(){return !!from&&!trial&&!westGift&&reported(westWord)},
     halfLeave,get halfDay(){return from&&halfDay},
     stoneWord,learnSign,get palmSign(){return !!from&&palmSign},get palm(){return from&&palm},rememberHorse,inSaddle,get shoulder(){return from&&shoulder},crossing,get trial(){return trial},teaSites,skim,rememberRipple,get reprise(){return from?reprise:null},get skip(){return skip},get oars(){return from?oars:null},get tea(){return tea},open,begin,keep,hearsay,nearby,enter,occupied,sight,loc,store,stop,status,capacity:roster.size,
     get active(){return !!from},get from(){return from},get here(){return here},
     get saved(){return !!record},get warning(){return warning||pending},get when(){return storedAt}}
 }
 // The man on the lake road is the same soldier who gives the sign
 // during the campaign. He stays on this shore whatever the route.
 function oldSoldier(T,layer,field,nav,streets){
    const {sin,cos,atan2,PI,max,min,exp}=Math;
    const {x,z}=bank,y=nav.floor(x,z);
    const ease=r=>{r=min(1,max(0,r));return r*r*(3-2*r)};
    const wrap=a=>atan2(sin(a),cos(a));
    const near=(p,r)=>abs(p.x-x)<r&&abs(p.z-z)<r&&hypot(p.x-x,p.z-z)<r;
    const origin=new T.Vector3(),wrist=new T.Vector3(),call=new T.Vector3();
    let body,man,roll,asked=null,greeted=false,wait=0,chat=0,dir=-.75;
    let lift=0,spread=0,hand=0,fear=0,quiet=0;
    // Follow all six paper cartridges as one parcel. His wrist starts
    // the arc. The intended catch point is fixed when Shunzi answers.
    let bundle,flight=null;
    const glove={job:'offer',weight:0,open:0,grip:new T.Vector3()};
    const handAt=(v,p,yaw,eye,ride)=>v.set(p.x-.201*cos(yaw)+.482*sin(yaw),
       eye-(ride?.236:.207),p.z-.201*sin(yaw)-.482*cos(yaw));
    function launch(p,yaw,eye,ride){
       const a=roll.getWorldPosition(new T.Vector3());
       const b=handAt(new T.Vector3(),p,yaw,eye,ride);
       const duration=min(.59,max(.294,.236+hypot(a.x-b.x,a.z-b.z)/11.03));
       flight={a,b,t:0,duration,ride};
       roll.getWorldQuaternion(bundle.quaternion);
       bundle.position.set(a.x-x,a.y-y,a.z-z);
       bundle.visible=true;roll.visible=false;
       glove.open=glove.weight=0;glove.grip.copy(b)
    }
    function rest(){
       bundle.rotation.set(.023,.24,0);
       bundle.visible=true
    }
    function travel(dt,p,yaw,eye,ride,calm,book){
       const f=flight;
       if(!f){
          if(!book.fallen){bundle.visible=false;return}
          const [a,b]=book.fallen;
          bundle.position.set(a-x,nav.floor(a,b,y)-y+.052,b-z);
          rest();return
       }
       const {a,b,duration}=f;
       f.t+=dt;
       const q=min(f.t,duration)/duration;
       const later=f.t-duration;
       if(f.caught){
          const tuck=ease(later/.228);
          handAt(glove.grip,p,yaw,eye,ride);
          glove.weight=1-tuck;glove.open=.205;
          glove.grip.y-=tuck*.53;
          bundle.position.copy(glove.grip).sub(body.position);
          if(later>.228||!calm||ride!==f.ride){flight=null;bundle.visible=false}
          return
       }
       if(!f.missed){
          bundle.position.lerpVectors(a,b,q).sub(body.position);
          bundle.position.y+=4.905*q*(1-q)*duration*duration;
          bundle.rotateX(dt*3.5);
          bundle.rotateY(dt*.96);
          handAt(glove.grip,p,yaw,eye,ride);
          glove.weight=ease(q/.77);
          glove.open=.32+.68*ease(q/.64)-.43*ease((q-.85)/.15);
          if(q<1)return;
          if(calm&&ride===f.ride&&glove.grip.distanceTo(b)<.61&&book.receive()){
             f.caught=true;chat=3.26;wait=2;
             return {gift:true,line:ride?'老兵|接得好！别勒马，往前走吧！':'老兵|你收好。别跟那小子似的，到用时才摸口袋。'}
          }
          // No ammunition has been credited. Let the parcel carry on
          // with the same horizontal and vertical velocity to the grass.
          f.missed=true
       }
       const over=min(later,.8),span=1+over/duration;
       bundle.position.lerpVectors(a,b,span).sub(body.position);
       bundle.position.y-=4.905*over*(duration+over);
       bundle.rotateX(dt*3.5);
       const land=bundle.position;
       const tx=x+land.x,tz=z+land.z;
       if(over<.79&&land.y+y>nav.floor(tx,tz,y)+.052&&nav.clear(tx,tz,y,.14))return;
       // Keep it on the walk, reachable even on the water side.
       for(const k of [span,1,.78,.52,.25,0]){
          const px=a.x+(b.x-a.x)*k,pz=a.z+(b.z-a.z)*k,h=nav.floor(px,pz,y);
          if(!Number.isFinite(h)||abs(h-y)>.48||!nav.clear(px,pz,h,.32)||!streets.free(px,pz,.22)||
             !nav.line(x,z,px,pz,.14,y)||!book.setDown(px,pz))continue;
          bundle.position.set(px-x,h-y+.052,pz-z);break
       }
       flight=null;
       if(!book.fallen){bundle.visible=false;return}
       rest();return {fell:true}
    }
    function make(){
       body=new T.Group();layer.add(body);body.position.set(x,y,z);body.name='接秀山房 · 守在西岸的人';
       man=field.visitor('elder');body.add(man.g);man.g.visible=true;
       field.shadow(body,0,0,.98,.81);
       const inside=new T.Quaternion().setFromUnitVectors(origin.set(0,-1,0),wrist.set(.21,.93,.29).normalize());
       man.g.userData.storyGrip=(side,palm,rig,i)=>{
          if(side<0||!lift)return;
          palm.quaternion.slerp(inside,lift);
          const fingers=rig.tools[i]?.mesh?.morphTargetInfluences;
          if(fingers)fingers[4]+=(.67-.615*spread-fingers[4])*lift
       };
       man.g.userData.storyHold=(side,arm,pole)=>{
          if(side>0){
             arm.wrist.lerp(wrist.set(.247,1.073,.152),.28);
             arm.wrist.lerp(wrist.set(.277+.053*spread,1.153+.244*spread,.364+.054*spread),lift);
             pole?.lerp(wrist.set(.64,-.83,-.22),lift);
             arm.wrist.lerp(wrist.set(.155,1.069,.539),hand);
             pole?.lerp(wrist.set(.68,-.73,-.22),hand)
          }else{
             arm.wrist.lerp(wrist.set(-.131,.931,.213),.66);
             arm.wrist.lerp(wrist.set(-.25,1.52,.23),fear)
          }
       };
       roll=new T.Group();man.rightHand.add(roll);roll.name='西岸 · 扎在一起的六颗药子';
       const paper=new T.MeshLambertMaterial({color:0xf6d59a});
       const thread=new T.MeshLambertMaterial({color:0xb7351c});
       const cork=new T.CylinderGeometry(.018,.017,.154,10);
       for(let i=0;i<6;i++){
          const piece=new T.Mesh(cork,paper);
          piece.position.set(.035*(i%3-1),(i<3?-.018:.018),0);
          piece.rotation.x=PI/2;roll.add(piece)
       }
       for(const a of [-1,1]){
          const cord=new T.Mesh(new T.BoxGeometry(.111,.076,.013),thread);roll.add(cord);
          cord.position.z=a*.035
       }
       roll.position.set(0,-.085,.059);
       roll.rotation.y=.39;
       bundle=roll.clone();bundle.name='西岸 · 红绳纸药包';body.add(bundle);bundle.visible=false
    }
    function close(){
       if(body)body.visible=false;
       if(bundle)bundle.visible=false;
       flight=null;asked=null;wait=chat=lift=spread=hand=fear=quiet=0;greeted=false;dir=-.75
    }
    function visible(p,yaw,r){
       const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz);
       if(!body?.visible||d>r||d<.26||abs(p.y-y)>1.6||
          d>1.66&&sin(yaw)*dx-cos(yaw)*dz<d*(asked?.19:.37))return false;
       origin.set(p.x,p.y+1.25,p.z);call.set(x,y+1.21,z);
       const reach=origin.distanceTo(call);
       return streets.reach(origin,call,reach)>=reach-.025&&nav.line(p.x,p.z,x,z,.118,p.y)
    }
    function prompt(p,yaw,ride,book,pack){
       if(asked||wait>0||fear>.18||flight)return '';
       if(book.fallen){
          const [a,b]=book.fallen,d=hypot(p.x-a,p.z-b);
          if(d<2.64&&nav.line(p.x,p.z,a,b,.175,p.y))return '拾纸药包';
          return d<8?'红绳药包落在草上':''
       }
       if(!visible(p,yaw,8.3))return '';
       if(book.offered)return near(p,ride?4.76:3.56)?
          abs(p.speed)>1.9?'停稳接药子':hand>.63?'接纸药包':'等他伸手':'走近接药子';
       if(reported(book.message))return '';
       if(!book.palm&&!pack.exchanged)return book.message?'':'问老兵';
       return ride?'报平安':book.palmSign?'松两下手':book.palm?'说起杨九':'给他看刻痕'
    }
    function start(now,ride,book,pack,p,yaw,eye){
       if(asked||wait>0)return;
       if(book.fallen&&book.receive()){
          bundle.visible=false;wait=1.5;
          return {gift:true,line:'顺子|还扎着呢，一颗没少。'}
       }
       if(book.offered){
          if(flight||hand<.63||!roll.visible)return;
          launch(p,yaw,eye,ride);return {}
       }
       const proof=book.palmSign?'word':book.palm?'name':pack.exchanged?'steel':'ask';
       asked={now,ride,proof};greeted=true;
       if(proof==='name')return {line:pack.exchanged?'顺子|石灯底下，杨九给我的。您瞧。':
         book.palm==='thrown'?'顺子|有个叫杨九的，刚才还帮我扔了片碎瓷。':'顺子|石灯底下有个杨九。您认得他吗？'};
       if(ride)return {line:proof==='ask'?'顺子|老伯，你等谁？':proof==='word'?
         '顺子|杨九还在大宫门！他手能动！':'顺子|宫门前头有人给我这支铳。你瞧，这两道印子。'};
       return {line:proof==='steel'?'顺子|老伯，这两道是你刻的？':proof==='ask'?'顺子|你老往南看，等谁呢？':''}
    }
    function tick(dt,now,p,yaw,ride,book,pack,calm,danger,hear,eye){
       if(!near(p,52)){if(body?.visible||asked)close();return}
       if(!body)make();
       const d=hypot(p.x-x,p.z-z);
       body.visible=true;
       const diff=atan2(p.x-x,p.z-z);
       const look=d<13||asked?diff:-1.97+.38*sin(now*.86);
       const turn=wrap(look-dir);
       dir+=max(-2.62*dt,min(2.62*dt,turn*(1-exp(-dt*4.73))));
       man.g.rotation.y=dir;
       wait=max(0,wait-dt);chat=max(0,chat-dt);
       fear+=((danger?1:0)-fear)*(1-exp(-dt*(danger?7:2.2)));
       let response;
       if(asked&&(!calm||ride!==asked.ride||!visible(p,yaw,9.25))){
          asked=null;wait=.34
       }
       const age=asked?now-asked.now:-1;
       if(asked&&asked.read==null&&abs(turn)<.72)asked.read=max(1.06,age+.45);
       const t=asked?.read!=null?age-asked.read:-1;
       const wave=asked&&asked.proof!=='ask'&&t>=-.11;
       if(asked&&t>=1.21&&abs(turn)<.85){
          const first=!book.message,proof=asked.proof;
          book.tellWest(pack);asked=null;wait=1.07;chat=4.08;
          const line=proof==='ask'?'老兵|我弟弟杨九。你过大宫门，瞧瞧石灯底下。问问他手还疼不疼。':
             proof==='steel'?'老兵|杨九给你的？一深一浅，我刻的。……他还能握住铳就好。':
             proof==='name'?(pack.exchanged?'老兵|老九是我弟。这两道，是我刻的。替我回他这两下。':
               '老兵|老九是我弟弟。你瞧，手松两下。回去比给他，他就懂。'):
             book.palm==='thrown'?'老兵|还扔得出东西？那就攥得住。劳驾，把这两下也捎回去。':
             first?'老兵|这两下，是老九教你的？我俩小时候隔着河，就这么说话。':
             '老兵|我就知道。那只手，攥得住一根头发。劳驾，替我回他两下。';
          response={line}
       }
       const offer=+!!(!asked&&!flight&&!book.fallen&&book.offered&&d<5.55&&calm&&abs(turn)<1&&wait<.43);
       const pulse=wave?ease((t+.11)/.31)*(1-ease((t-1.12)/.31)):0;
       if(wave)spread=sin(2*PI*min(1,max(0,(t-.094)/1.032)))**2;
       lift+=(pulse-lift)*(1-exp(-dt*19));
       hand+=(offer-hand)*(1-exp(-dt*7.15));
       roll.visible=hand>.13&&!book.fallen&&!flight&&book.offered;
       if(!greeted&&calm&&hear&&d<12&&abs(turn)<.95&&visible(p,yaw,12)){
          greeted=true;chat=3;
          response={line:reported(book.message)?book.offered?'老兵|还给你留着呢。':'老兵|回去见了他，说我好着。':
             book.palm?'老兵|小兄弟，大宫门那边过来的？':pack.exchanged?
             '老兵|等等！你腰里那支铳，我认得。':'老兵|劳驾，见着一个手上带伤的小伙子没有？'}
       }
       if(d>18)greeted=false;
       quiet+=(+!!(danger&&d<9)-quiet)*(1-exp(-dt*6));
       man.pose({time:now,dt,phase:.36,speed:0,turn:0,lower:.051+.29*quiet,
          look:max(-.83,min(.83,turn)),speak:chat>0&&!danger?.51+.25*cos(now*17):0});
       man.head.rotation.x+=.16*fear+.046*sin(now*2.68);
       if(roll.visible)man.rightHand.userData.grasp?.(2);
       return travel(dt,p,yaw,eye,ride,calm,book)||response
    }
    return {near,close,tick,prompt,start,catching(camera){
       if(!flight||flight.missed)return null;
       glove.camera=camera;return glove
    },get from(){return asked?.now??null},
      get sign(){return asked&&!asked.ride&&asked.proof==='word'?asked.now:null},
      get mark(){return body?.visible?{x,y,z,dir,lift,spread,hand,fear,shown:roll.visible,waiting:!!asked,proof:asked?.proof,
        flight:flight&&[flight.t,flight.duration,!!flight.missed],
        package:bundle.visible?[bundle.position.x+x,bundle.position.y+y,bundle.position.z+z]:null}:null}}
 }
 // Small landscape prints. Each horizon picks up the line
 // of the previous leaf. These are also used on the handheld selector.
 function view(key){
   const v=(d,fill='#29463c')=>'<path fill="'+fill+'" d="'+d+'"/>';
   const pen=(d,w=1,c='#fbde9c')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>';
   const round=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
   const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
   const group=(x,y,k,paths)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+paths+'</g>';
   function tree(x,y,k){
     return group(x,y,k,pen('M0 0Q2 -15 0 -18T-1 -37M1 -14L-13 -21M0 -25L13 -29',2,'#263e33')+
        v('M-19 -20Q-24 -24 -15 -24Q-11 -30 -5 -25Q0 -28 1 -22L8 -22Q5 -16 -19 -20M0 -28Q2 -34 7 -32Q14 -36 16 -31Q25 -29 14 -26ZM-12 -34Q-16 -38 -7 -38Q-6 -44 0 -42Q6 -43 8 -39Q17 -36 11 -35L0 -34Z','#294335'))
   }
   const lake=key==='lake',bridge=key==='bridge';
   const sky=key==='clock'?'#73979a':bridge?'#cfbc86':lake?'#5a7773':'#c58a63';
   const mist=key==='clock'?'#ffe5b0':bridge?'#ece1b3':lake?'#ecc891':'#ffe3a5';
   let art='<defs><linearGradient x2="0" y2="1" id="stDawn'+key+'"><stop stop-color="'+sky+'"/><stop offset="1" stop-color="'+mist+'"/></linearGradient></defs>';
   art+=v('M0 0h280v178H0z','url(#stDawn'+key+')')+round(bridge?73:lake?174:202,55,lake?21:25,lake?'#fff1c2':'#fae7ad');
   art+=v('M0 86L39 70L55 71Q74 57 114 75L138 81L189 67L231 77L264 68L280 71V124H0Z',lake?'#738378':'#a09d76');
   art+=v('M0 91L17 85L30 89L60 82L111 97L151 88L192 84L242 98L280 83V128H0Z',lake?'#506e64':'#69765a');
   art+=repeat(4,i=>group(bridge?201+i*8:31+i*10,42+Math.sin(i*1.31)*9,.56+i*.068,pen('M-6 -3Q-2 -3 0 0Q2 -5 6 -5',1.5,'#364e44')));
   art+=v('M0 104H280V178H0Z',lake?'#456661':'#859381');
   art+=repeat(16,i=>pen('M'+((i*47)%262)+' '+(104+i*4.2)+'h'+(3+(i*11)%45),i%4===0?2:1,lake?'#c2b384':'#cdc699'));
   if(bridge){
     art+=tree(226,108,1.6)+tree(246,108,.97)+tree(17,104,1.44);
     art+=v('M0 111L31 108Q139 52 248 108L280 110V139H213C198 81 82 81 67 139H0Z','#657163')+
       v('M0 110H32Q140 54 248 110H280V116H248Q140 62 32 116H0Z','#f9df9b');
     art+=pen('M28 101Q140 42 252 101',2.1)+repeat(16,i=>{
       const x=(i/15)*216+32,y=82+27*((x-140)/108)**2;
       return pen('M'+x+' '+y+'v-13',2.42)+round(x,y-13,1.88,'#ffe2a9')
     });
     art+=group(136,88,.91,v('M-22 -19Q-16 -24 4 -21L12 -34L12 -39L16 -36L21 -38L20 -34L28 -27L25 -24L17 -26L14 -14L9 -9L13 0H10L5 -10L6 -1L3 -1L1 -11L-13 -10L-18 -1H-21L-18 -11L-24 -6L-26 -1H-29L-28 -8L-22 -14Z','#1e372e')+
       pen('M-20 -19Q-29 -22 -32 -12L-33 -6',3,'#263a32')+round(-2,-38,3.8,'#21352b')+
       v('M-11 -20L-6 -35L0 -35L6 -23L2 -19L1 -12H-3L-4 -21Z','#92422c')+pen('M-1 -33L7 -28L20 -29',1.7,'#3a3220'));
     art+=v('M0 128L40 132L79 145L35 152L0 150ZM280 129L229 135L215 145L280 151Z','#294639');
   }else if(lake){
      art+=tree(17,107,1.41)+tree(40,106,.92)+tree(100,105,.87);
      art+=group(65,103,.7,v('M-25 0V-8H-20V-26H20V-8H25V0H-25M-36 -27Q-23 -25 0 -50Q20 -25 36 -27L30 -21H-30Z')+
        pen('M-14 -20V-8M14 -20V-8M-35 -27Q-29 -20 30 -24',2,'#d7b478'));
      art+=v('M0 103H109L135 109L84 114H0ZM254 102H280V112H218Z');
      art+=repeat(9,i=>pen('M'+(161+(i%3)*7)+' '+(108+4.8*i)+'h'+(23-i%4*5),1.38));
      art+=v('M84 137L112 140L129 123H145L164 139L196 135L184 148H97Z','#1e3830')+pen('M89 136Q139 145 193 135',2.3,'#c99654')+
        pen('M111 139L128 121L145 120L160 137M142 120V139',1.56,'#d1a061')+pen('M97 126L122 151M172 138V115',2,'#243a31');
      art+=repeat(6,i=>group(178+i*17,120+i*6,.45+i*.154,pen('M0 0V-16',1.7,'#48351f')+round(0,-19,8,'#f6ba4950')+round(0,-19,4.8,'#d96933')+round(0,-19,2.65,'#ffdf80')));
      art+=v('M0 123L41 127L74 151L0 159Z');
   }else if(key==='clock'){
      // The west basin, two flights of steps and the scalloped roof.
      art+=tree(22,101,1.5)+tree(254,101,1.74);
      art+=v('M48 106V61H83V52H102V47H178V52H197V61H232V106Z','#ab825a');
      art+=v('M55 99V63H225V99ZM84 60V53H196V60Z','#f0cf96');
      art+=v('M41 61H77L89 47H108L117 36L140 33L163 36L172 47H191L203 61H239L231 67H49Z','#396357');
      art+=pen('M40 61H81L92 47H107Q140 8 173 47H188L199 61H240M137 26V19',2.4,'#fde5af');
      art+=round(140,16,4,'#b17e40')+round(140,44,8,'#e6ba77')+round(140,44,4,'#6a5742');
      art+=repeat(7,i=>group(68+24*i,72,1,
         v('M-6 24V6a6 6 0 0 1 12 0V24Z','#485345')+
         pen('M-8 24V6a8 8 0 1 1 16 0V24M-12 -5V26M11 -5V26',2,'#fff0c3')));
      art+=v('M17 128L53 99H227L263 128Z','#a3764a')+v('M55 123L101 97H179L225 123L235 134H45Z','#dab77b');
      art+=repeat(8,i=>pen('M'+(50-3*i)+' '+(100+i*3)+'h'+(180+6*i),1.6,'#f8d996'));
      art+=v('M0 173L81 116H199L280 173V178H0Z','#497568');
      art+=repeat(6,i=>[-1,1].map(side=>group(140+side*(46+i*11),116+i*5,.53+i*.095,
        v('M-7 3L-4 -12L-8 -20L-3 -18L0 -22L4 -18L7 -20L5 -12L7 3Z','#76452b')+
        pen('M-8 4H8M-5 -11H4',1.5,'#eacd8b'))).join(''));
      art+=repeat(6,i=>[-1,1].map(side=>pen('M'+(140+side*(46+i*11))+' '+(108+i*3.7)+
        'Q'+(140+side*(20+6*i))+' '+(82-4*i)+' '+(140+side*12)+' '+(134+i),1.42,'#e8ffef')).join(''));
      art+=pen('M110 139Q140 134 170 139M108 142Q140 147 172 142M137 151h35M79 154h24',2,'#f7efcf');
   }else{
      art+=v('M0 103H280V178H0Z','#af9367')+v('M0 91L280 96V118H0Z','#924d39');
      art+=tree(25,116,1.57)+tree(246,115,1.05);
      art+=v('M48 117V72H232V117Z','#6c3529')+
        v('M69 112V78H101V112ZM119 112V78H161V112ZM179 112V78H211V112Z','#1e3630')+
        v('M25 58Q36 66 63 53L89 36L191 36L218 53Q243 66 255 58L238 75Q140 85 42 75Z','#2c4d41')+
        pen('M24 58Q45 80 140 73Q235 80 256 58M87 36H193',2.18,'#ecb966')+
        repeat(6,i=>v('M'+(52+i*34.4)+' 77h6v38h-6Z','#b96440'))+
        v('M114 80H166V88H114Z','#293929')+pen('M127 84H153',2.55,'#e8bb79')+
        v('M115 112H165L216 178H59Z','#d8b783')+
        repeat(3,i=>pen('M'+(39-i*4)+' '+(115+3.4*i)+'h'+(202+i*8),2.5,'#dec492'));
      art+=v('M20 154V125H46V108H69V126H86V154ZM199 154L201 135H215V119H261V154Z','#533f2b')+
        pen('M45 125H83M64 127V151M22 150L41 128M217 121L258 143M218 142L256 121',2,'#97734a')+
        repeat(3,i=>group(104+i*39,130+i*3,.7+i*.04,v('M-5 0L-4 -25H4L6 0H2L0 -10L-2 0Z','#3a3229')+v('M-5 -11L-7 -23L5 -24L6 -11Z','#953a23')+round(0,-27,5,'#1f312d')+pen('M-7 -3L-9 -38',1.7,'#362f21')));
   }
   return '<svg aria-hidden="true" viewBox="0 0 280 178" preserveAspectRatio="xMidYMid slice">'+art+v('M0 145Q40 153 83 153L189 164L236 154L280 150V178H0Z','#1e372eee')+'</svg>'
 }
 // A guard can wave a traveller past or ask them to slow down. Eyes
 // and ears are local to this man. The rest of his file do not inherit
 // a sighting until he gives a real alarm. No aim assist is attached.
 function passage(e,now,dt,facing,slow,mounted,level,quiet,light=.735){
    e.palm=null;
    if(!quiet||e.alarm||e.alertUntil>now||e.identifyUntil>now||e.bash||e.warning||
       e.stun||e.reload||e.fire||e.duck||e.trace||e.signal||e.tarry||e.buddy||
       e.rejectedUntil>now||e.braveAt>now||e.retreat||e.bound){
       e.crossing=null;return 0
    }
    const working=e.role==='looting';
    // Light changes recognition at a distance. A nearby face, a step
    // or a hoof striking stone still gets the same attention.
    const visibleRange=(.62+.54*light)/(.62+.54*.735);
    const audible=e.searchTime>now&&(e.heard==='step'||e.heard==='hooves');
    const sees=e.clear&&!(e.drawnTo>now)&&!e.inquiry&&(
       e.dist<(working?3.3:3.7)||abs(facing)<(working?.61:1.13)&&e.dist<(working?9.6:slow?13.6:29)*visibleRange||
       audible&&e.dist<(mounted?11:6)&&abs(facing)<2.36
    );
    let c=e.crossing;
    if(!sees){
       if(c&&now-c.last>.46)e.crossing=null;
       return slow?1:0
    }
    if(c&&now-c.last>.46)c=e.crossing=null;
    if(!c){
       c=e.crossing={last:now,began:now,halt:!slow,spent:0};
    }
    c.last=now;
    if(!slow&&!c.halt){c.halt=true;c.began=now}
    if(!slow){
       c.spent+=dt;
       if(c.spent>(level===0?3.1:2.15)){
          e.crossing=null;e.rejectedUntil=now+6.5;
          return 0
       }
    }else if(c.halt){
       c.halt=false;c.began=now;c.spent=0;c.passed=true
    }
    const t=now-c.began;
    if(!c.halt&&t>1.76)return 1;
    e.palm={t,halt:c.halt,passed:!!c.passed};
    return 2
 }
 function palm(e){
    if(!e.hp||e.alarm||e.stun||!e.palm)return null;
    const {t,halt}=e.palm;
    const ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
    const k=ease(t/.29)*(halt?1:1-ease((t-1.05)/.42));
    const sweep=halt?0:ease((t-.42)/.58);
    const job=gun=>{
       gun.rotation.x+=.36*k;
       gun.rotation.y-=.17*k;
       gun.position.z-=.035*k
    };
    job.gaze=-.04*k;job.yaw=.16*k*sweep;job.point=k;job.sweep=sweep*.76;
    job.hands=(side,q)=>{
       if(side<0)return;
       q.x+=(.365+.215*sweep-q.x)*k;
       q.y+=(1.644-.255*sweep-.21*e.cover-q.y)*k;
       q.z+=(.35-.18*sweep-q.z)*k
    };
    return job
 }
 function validPool(note){
   return !Array.isArray(note)&&Number.isInteger(note.slot)&&between(note.slot,0,12)&&
      typeof note.live==='boolean'&&typeof note.fixed==='boolean'&&(!note.fixed||note.live)&&
      between(note.time,0,6.25)&&(!note.fixed||!note.time)
 }
 // Only the memory owns the water. Use the same mouths and the same
 // travelling streams as the garden viewer, with a separate clock for
 // the ride. Waiting in a menu does not advance this clock.
 function waterMemory(west){
   const face=west?.westClock;
   const mouth=Array.from({length:12},(_,i)=>west?.jetEmitters?.find(q=>q[4]===i+1)?.[0]);
   const head=mouth[0]?.clone();
   const names=['子鼠','丑牛','寅虎','卯兔','辰龙','巳蛇','午马','未羊','申猴','酉鸡','戌狗','亥猪','正午齐喷'];
   // A child remembers noon first. After showing all twelve, linger
   // on the horse. The other hours follow in the order round the dial.
   const order=[12,6,7,8,9,10,11,0,1,2,3,4,5];
   let live=false,inside=false,fixed=false,slot=12,time=0,pick=null,focus=null,centre=false;
   const inYard=(p,pad=0)=>p.x<2021+pad&&p.x>1979-pad&&abs(p.z-204)<25+pad;
   function set(id,snap=false){
     slot=id;time=0;face?.select(id,snap)
   }
   function begin(p,on,resume){
      leave();
      inside=!!face&&inYard(p);
      if(!inside)return;
      if(resume){
         fixed=resume.fixed;live=resume.live;slot=resume.slot;time=resume.time;
         if(live)face.select(slot,true)
      }else if(on){
         live=true;set(12,true)
      }
   }
   function snapshot(){return inside?{slot,live,fixed,time}:null}
   function leave(){inside=live=fixed=false;slot=12;pick=focus=null;centre=false;time=0}
   function step(p,dt){
     if(!face)return;
     if(!inYard(p,inside?3:0)){if(inside)leave();return}
     inside=true;
     if(!live||fixed)return;
     time+=dt;
     if(time>=6.25-1e-8){
       const rest=Math.max(0,time-6.25);
       set(order[(order.indexOf(slot)+1)%order.length]);
       time=rest
     }
   }
   function locate(p,cam){
     pick=null;
     if(!head||!inside||!inYard(p,2))return null;
     // Use the projected mouth, not the rider's position. This also
     // works from the camera over the shoulder or beside a staircase.
     let best=Infinity,nearest=null,middle=false;
     const width=Math.min(1,cam.aspect);
     for(let i=0;i<mouth.length;i++){
       if(!mouth[i])continue;
       head.copy(mouth[i]).project(cam);
       if(head.z>1||head.z<0||abs(head.y)>.83||abs(head.x)>.96)continue;
       const score=abs(head.x)*cam.aspect+abs(head.y)*.021-(focus===i?.008:0);
       if(score<best){best=score;nearest={id:i,x:head.x,y:head.y}}
     }
     if(!nearest){focus=null;centre=false;return null}
     if(best>.117*width){
       head.set(2021.88,2.74,204).project(cam);
       if(abs(head.x)<.1&&head.z>0&&head.z<1&&abs(head.y)<.78){
         middle=true;
         // Keep the action on the animal under the marker until
         // the rider looks elsewhere. A second press sets it moving.
         if(centre&&fixed?slot===12:slot!==12)
            nearest={id:12,x:head.x,y:head.y};
         else{
            head.copy(mouth[6]).project(cam);
            if(abs(head.x)<.93&&head.z>0&&head.z<1)nearest={id:6,x:head.x,y:head.y}
         }
       }
     }
     if(!middle||!fixed)centre=false;
     focus=nearest.id;
     let horse=false;
     if(live&&slot===6&&mouth[6]){
        head.copy(mouth[6]).project(cam);
        if(head.z>0&&head.z<1&&abs(head.x)<.86&&abs(head.y)<.67)
          horse={x:head.x,y:head.y}
     }
     const again=live&&fixed&&focus===slot;
     const label=again?'轮转':focus===12?'看齐喷':'看'+names[focus];
     pick={...nearest,horse,middle,label,other:live?'歇水':'看旧景',live,fixed,name:live?names[slot]:'旧景',marked:again};
     return pick
   }
   function noon(){
      if(!inside||!face)return false;
      live=true;fixed=centre=false;set(12,true);return true
   }
   function touch(key){
      if(!pick)return false;
      if(key==='KeyY'){
         if(!live)return noon();
         live=fixed=false
      }else if(key==='KeyU'){
         if(fixed&&live&&slot===pick.id){fixed=false;time=4.8}
         else{centre=pick.middle;set(pick.id,!live);fixed=live=true}
      }else return false;
      return true
   }
   function status(){return {inside,live,fixed,slot,time,id:pick?.id}}
   return {begin,step,leave,locate,touch,noon,status,snapshot,get live(){return live},get inside(){return inside}}
 }
 // A shuttered lantern hangs on the outer strap. It follows the man's
 // turn and his glance. A patch of lit ground, even beside a wall, is
 // never a substitute for a clear line of sight.
 const lampSpan=7.8,lampArc=.645;
 function bearer(e,place){
    return !!(e&&e.hp>0&&e.idx===(place===0?2:0)&&!e.retired&&!e.disarmed&&
       e.approach!=='waiting'&&e.departure==null&&e.role!=='looting')
 }
 function nightSight(e,lit,known,light){
    if(!e.clear||known||e.alarm||e.dist<2.9)return light;
    return .112+(.735-.112)*Math.max(0,Math.min(1,lit/.26))
 }
 // The coat's generous aim margin must not cover glass hanging
 // outside the belt. Test the actual waist between eye and glass.
 function outsideCoat(e,from,pane){
    const s=Math.sin(e.dir),c=Math.cos(e.dir);
    const x=pane.x-e.x,z=pane.z-e.z,u=from.x-pane.x,v=from.z-pane.z;
    const a=(x*c-z*s)/.189,b=(z*c+x*s)/.151;
    const h=(u*c-v*s)/.189,k=(v*c+u*s)/.151;
    const t=Math.min(1,Math.max(0,-(a*h+b*k)/Math.max(.00001,h*h+k*k)));
    return (a+t*h)**2+(b+t*k)**2>1
 }
 // The lamp has just left his belt. Cover the eyes briefly, then
 // turn the head down towards the stones before resuming the search.
 function blink(e,now){
    if(e.lampAt==null||!e.hp||!e.stun||e.departure!=null||e.disarmed)return;
    const t=now-e.lampAt;
    if(t<0||t>=1.31)return;
    const lift=(start,span)=>{
       const u=Math.min(1,Math.max(0,(t-start)/span));return u*u*(3-2*u)
    };
    const cover=lift(0,.173)*(1-lift(.41,.36));
    const inspect=lift(.32,.37)*(1-lift(.94,.37));
    const job=gun=>{
       gun.rotation.x+=.23*cover+.16*inspect;
       gun.rotation.y-=.19*cover;gun.position.z-=.043*cover
    };
    job.shade=cover;job.call=0;
    job.gaze=.145*cover+.376*inspect;job.yaw=-.21*cover+.38*inspect;
    return job
 }
 function carried(e,body,now,distance){
    const yaw=e.dir,walk=Math.min(1,e.gait||0),beat=e.unit?.gaitPhase??(now*9.15);
    const turn=e.onBeat&&!e.alarm&&!e.stun&&!e.street?(e.beatYaw||0):0;
    const reach=e.inquiry?.reachLight||0;
    const ease=t=>t*t*(3-2*t);
    const hand=ease(Math.min(1,reach/.4)),lift=ease(Math.max(0,(reach-.4)/.6));
    const dx=.271+.095*lift+.04*Math.sin(lift*Math.PI);
    const dy=Math.max(.422,body-e.y-.171)+.012*walk*Math.cos(beat*2)+.367*lift;
    const dz=.045+.389*lift;
    const swing=.11*walk*Math.sin(beat)+.024*Math.sin(now*2.7)-.085*Math.sin(lift*Math.PI*2);
    const s=Math.sin(yaw),c=Math.cos(yaw);
    return {dx,dy,dz,turn,swing,hand,lift,span:lampSpan+2.16*lift,arc:lampArc,dir:yaw+turn,distance,floor:e.y,
       x:e.x+dx*c+dz*s,y:e.y+dy-.247,z:e.z+dz*c-dx*s}
 }
 // Two service doors on the far side of the eastern duty room.
 // Keep the crossing result even if the rider turns into this yard.
 const eastWays=[
   [[708.4,1184.5],[708.4,1189.37],[697.51,1189.37],[693.7,1186.9]],
   [[709.26,1176.3],[709.26,1169.26],[697.62,1169.26],[694.2,1173.8]]
 ];
 function eastern(t,p){
    return !!(t?.result&&t.shots&&p.x>675.6&&p.x<685.5&&p.z>1172&&p.z<1195)
 }
 function eastResult(t,elapsed){
    const since=elapsed-t.beganEast-t.eastTime;
    if(since>=0&&since<1.7)return '东朝房静了';
    if(since>=1.7&&since<5.43){
       const given=t.eastSpared===2?'缴枪两支':t.eastSpared?'缴枪一支':'';
       const shots=t.eastShots?'开枪 '+t.eastShots+' 发':'一枪没开';
       return shots+'　·　'+(given||'命中 '+t.eastHits+' 发')
    }
    return '东朝房静了　·　暂停看战果'
 }
 return {onStock,aloneAtGate,ribbon,eastWays,eastern,eastResult,gates,station,valid,create,oldSoldier,bank,view,passage,palm,waterMemory,skies,bearer,nightSight,outsideCoat,carried,blink}
})();
