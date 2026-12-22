// 路线决定经过的地点。战斗编排与现场行动分开，改变对白不改变巡逻点或存档序号。
// 每个任务点保留原台本编号 id（THREADS、SENTRIES 与各场景按它查找），在 events 中的下标才是存档进度。
function planJourney(loops){
  const chapters=[],events=[],route=[CAMPAIGN_ROUTE[0]];
  const ends=CHRONICLE.map((_,i)=>i<22?2*(i+1):i===22?45:47);
  const patrols={
    line:['scout','picket','fireteam','cache','hold'],
    wave:['dispatch','fireteam','loot','break','signal'],
    crossing:['scout','cache','rest','break','signal'],
    siege:['reserve','fireteam','picket','cache','breach'],
    marks:['trace','marks','rest','loot','hold'],
    search:['trace','sneak','rally','dispatch','break'],
    ambush:['cache','sneak','picket','rush','signal'],
    duel:['scout','rush','loot','rally','marks'],
    fuse:['cache','marks','torch','rest','break'],
    // 终站：料门不通，掉头穿过正觉寺外院杀进西夹道。
    last:['break','hold','scout','rush','breach']
  };
  // 每行一章。第二十三章只有宫门一站。
  const stations=[
    ['crossing','line'], ['marks','wave'], ['search','siege'], ['fuse','line'],
    ['siege','marks'], ['ambush','search'], ['marks','duel'], ['fuse','siege'],
    ['line','search'], ['wave','marks'], ['duel','siege'], ['ambush','line'],
    ['siege','line'], ['marks','duel'], ['wave','siege'], ['ambush','siege'],
    ['line','fuse'], ['marks','wave'], ['siege','ambush'], ['duel','search'],
    ['fuse','siege'], ['marks','line'], ['siege'], ['wave','last']
  ];
  // The old allocation is read solely for the v2–4 progress limits.
  const oldSkirmish={
    scout:[0,0],picket:[3,1],fireteam:[5,2],dispatch:[0,0],rest:[0,0],cache:[0,0],
    hold:[4,3],signal:[2,1],loot:[4,1],reserve:[3,1],breach:[5,2],marks:[3,2],
    trace:[1,1],rally:[0,0],rush:[4,2],sneak:[4,1],break:[4,1],torch:[3,1]
  };
  const oldBattle={line:[5,2],marks:[4,2],wave:[5,3],siege:[5,3],crossing:[3,1],
                fuse:[3,1],ambush:[5,2],duel:[4,2],search:[2,1],last:[0,0]};
  const oldStaging={0:[3,1],250:[4,2],254:[0,0],256:[0,0],257:[3,1],258:[0,0],
                 // 终局两章：护驾的压力逐段加重，不再穿插补给杂事。
                 270:[4,2],272:[4,2],278:[4,2],279:[5,2],280:[3,2]};
  // 寻驾段每章只走一条支线。下列各站的支线（含其中的任务点与前哨）不再进入路线，
  // 保留下来的支线承载本章线索；省掉的是重复的搜查、补给与折返路程。
  const trimmed=new Set([2,3,6,7,9,11,14,16,17,20,21,23,25,27,29]);
  const names={185:'大水法旁行殿',279:'夹墙南径',281:'料门下',287:'值房'};
  const regions={3:'长春仙馆',4:'前湖东岸',9:'杏花春馆',12:'碧桐书院',30:'大水法旁行殿',
                 32:'海岳开襟长堤',45:'绮春园宫门',46:'东朝房夹道',47:'宫门值房'};
  const guides={
    1:'宫门还开着。逆着溃兵入东朝房，沿御河去东石桥，再从西配房抢上御桥。',
    8:'过南岸栈桥进水殿，沿南廊找失马的线索。',
    10:'过临湖西桥，循蹄印上坡，从楼后穿过东桥。',
    15:'沿荷塘西堤北行，从小桥入荷院。',
    22:'过湖畔松径，绕观澜堂前庭，从西岸进山房。',
    18:'从西湾潜过堤口。南岸有船，顺水往东南划，认准石堤边的柳树。',
    19:'划到柳岸便可登岸。沿东岸穿过西桥桥头，去夹镜鸣琴查那根断弦。',
    30:'绕过东池和线法山，从观水法南院摸进行殿，搜到龙椅背后。',
    45:'敌兵已绕到门外。贴着西墙靠近宫门，别在门洞里停留。',
    46:'正门锁死，从东朝房贴墙绕到影壁，去试送马料的小门。',
    47:'四面都已合围。带皇上进值房，把门闩好。'
  };
  // 省掉支线的各站，引路说明改为直奔本站。
  const shortcuts={
    2:'过二宫门，闯进正大光明。',3:'沿前湖西岸南行，拔掉岸上的远枪。',6:'出九洲清晏，沿后湖西岸追杖痕。',
    7:'循提灯的光，赶到坦坦荡荡鱼池边。',9:'追到杏花春馆，闯过外头的堵截。',11:'上慈云普护，找刷门的漆匠。',
    14:'沿西堤追进曲院，冲出围堵找目击的人。',16:'沿湖西木桥南下，夺下澡身浴德水口。',17:'赶到福海西南岸，夺回岸边的泊船处。',
    20:'沿岸东行，试探蓬岛黄旗下有没有人。',21:'循药味逼近别有洞天，拦住落单的武官。',23:'循马叫沿福海东岸北上，迎白马回来。',
    25:'拦住从方壶南下的抢掠队，找运铜件的路条。',27:'进谐奇趣，截住水房的纵火兵。',29:'赶到海晏堂，在铜兽脚边找那截黄绦。'
  };
  const walk=new Set(['scout','trace','sneak','rally','picket','rest','dispatch']);
  const append=(list,lo,hi)=>{for(let j=lo;j<=hi;j++)route.push(list[j])};
  let arc=0,serial=0;
  function put(node,station,kind,lead=false){
    const id=serial++,short=trimmed.has(station),region=short?null:loops[CAMPAIGN_SITES[station].i];
    const [obj,caption,interact,line,afterFuse]=THREADS[id];
    const [count,waves]=oldStaging[id]||(lead?oldBattle:oldSkirmish)[kind];
    const onFoot=station<=30&&!lead&&walk.has(kind);
    events.push({...node,name:names[id]||node.name,i:route.length-1,id,arc,station,kind,obj,
      caption,interact,afterFuse,count,waves,line,lead,onFoot,
      guide:guides[station]||(short?shortcuts[station]:region?.guide)||'',
      region:regions[station]||(short?CAMPAIGN_SITES[station].name:region?.name)||''});
  }
  for(let j=1;j<CAMPAIGN_SITES.length;j++){
    const a=CAMPAIGN_SITES[j],prev=CAMPAIGN_SITES[j-1],loop=loops[a.i];
    const kind=stations[arc][j-(ends[arc-1]||0)-1];
    append(CAMPAIGN_ROUTE,prev.i+1,a.i);
    if(loop&&loop.sites?.length&&trimmed.has(j))serial+=loop.sites.length;
    else if(loop&&loop.sites?.length){
      const order=patrols[kind];
      let start=1;
      if(j===1)put(a,j,'line',true);
      loop.sites.forEach((node,index)=>{
        append(loop.route,start,node.i);start=node.i+1;
        put(node,j,order[Math.floor(index*order.length/loop.sites.length)]);
      });
      append(loop.route,start,loop.route.length-1);
    }
    put(a,j,kind,true);
    if(j===ends[arc]){
      const [name,place,description,orders,clue,history]=CHRONICLE[arc],first=chapters.at(-1)?.limit||0;
      chapters.push({name,place,description,orders,clue,history,sub:BOOKS[Math.floor(arc/4)],i:route.length-1,first,limit:events.length});
      arc++;
    }
  }
  insertOutposts(events,route,chapters);
  stageGarden(events);laterOrders(events);
  for(const c of chapters)c.stops=events.slice(c.first,c.limit).filter(t=>t.entry).length;
  // These guards start well before the objective and may be bypassed.
  // Keep the two looters together at the broken lock (154). The silk
  // between them must survive a retry or a change of aspect ratio.
  for(const t of events)if([3,4,18,19,22,24,37,44,57,75,87,104,105,129,142,146,166,180,186,198,204,210,216,222,228,234,246,258,268,277,282,286].includes(t.id)){
    t.picket=[3,4,24,75,105,129,166,268].includes(t.id)?1:2;
    if(!t.count||t.siegeMode==='pass'){
      t.count=t.picket;t.waves=1;t.roadOnly=true
    }
  }
  deployWatch(events);
  const distances=shortenJourney(route,events,chapters);
  return {chapters,events,route,...distances,royal:events.findIndex(e=>e.obj==='royal')};
}

// Play the decision at the end of each of these long approaches. Measure
// backwards from the SAME stop. A bend just beyond a cut is a poor landing.
// If less than 3.5 m remains, resume right at the corner. No event, bridge or
// turn is removed from the survey. Saves point to the event + post, never
// to an index in this polyline.
const PLAYABLE_TAILS={
   22:22, 37:21, 43:91, 48:19, 56:50, 58:42, 69:64.5, 72:24, 79:34,
   92:71, 107:68, 110:23, 132:43, 141:27, 147:22, 155:33, 166:89, 170:24,
   171:35, 179:68, 183:38, 190:31, 194:58, 202:36, 218:39, 221:38, 226:38,
   232:53, 238:48, 243:20, 267:66, 273:57, 274:62, 278:28, 284:28, 692:54
};
function markApproaches(route,stages,events,chapters){
  const walk=[route[0]],pins=new Map();
  let previous=0;
  for(const t of stages){
    const stop=t.i,keep=PLAYABLE_TAILS[t.id];
    let left=keep,j=stop;
    while(keep&&j>previous){
      const [x,z]=route[j-1],[u,v]=route[j],len=Math.hypot(u-x,v-z);
      if(left<len){
        walk.push(...route.slice(previous+1,j));
        if(len-left<1.5)pins.set(t,walk.length-1);
        else{
          pins.set(t,walk.length);
          if(left>=3.5)walk.push([u+(x-u)*left/len,v+(z-v)*left/len])
        }
        previous=j-1;
        break
      }
      left-=len;j--
    }
    walk.push(...route.slice(previous+1,stop+1));
    previous=stop;t.i=walk.length-1
  }
  for(const c of chapters)c.i=events[c.limit-1].i;
  route.splice(0,route.length,...walk);
  return pins
}
function shortenJourney(route,events,chapters){
  const stages=events.flatMap(e=>e.entry?[e.entry,e]:[e]);
  const pins=markApproaches(route,stages,events,chapters);
  const lengths=route.map(([x,z],i)=>i?Math.hypot(x-route[i-1][0],z-route[i-1][1]):0);
  let full=0,meters=0;
  const survey=lengths.map(d=>full+=d),filmed=new Set(),spans=[];
  const protect=new Set([0,1,2,3,4,5,6,12,111,185,254]);
  const water=new Set([43,57,69,80,92]),palace=new Set([107,130,142,154,167,179]);
  const breakout=new Set([186,189,198,204,210,216,225,228,240,246,258,267,273,274,282]);
  let prior=0;
  for(const t of stages){
    const keep=water.has(t.id)?80:palace.has(t.id)?51:breakout.has(t.id)?60:35;
    let to=t.i-1;
    while(to>prior&&survey[t.i]-survey[to]<keep)to--;
    const cut=pins.get(t);
    if(cut!=null)to=cut;
    if(t.arc>0&&!protect.has(t.id)&&survey[to]-survey[prior]>(cut!=null?21:39)){
       const shot={from:prior,to,meters:survey[to]-survey[prior],id:t.id};
       spans.push(shot);t.crossing=shot;
       for(let j=prior+1;j<=to;j++)filmed.add(j)
    }
    t.approach=t.crossing?.to??prior;
    t.familiar=!!(t.id>=5&&t.id<=24||[37,50,60,61,67,70,105,106,109,142,144,168,180,183,186,187,191,192,210,211,222,223,258,269,270,271,272,273,275,277,278,280].includes(t.id)||
       /马厩|宫门|御道|马场|朝房|御马/.test(t.name));
    prior=t.i
  }
  const traveled=lengths.map((d,i)=>meters+=filmed.has(i)?0:d);
  return {full,traveled,survey,spans,meters}
}

// 台本编号不会随删减支线改变。分场先定动词，再定这一场有多少人。
// 保留旧的最大击退数，便于把在旧版打完三波的存档带进来。
function stageGarden(events) {
 const scenes={
  // 顺子先逆着溃军跑。侧门可抄近守军，过中门有烟和两处真掩体。
  0:['hold','压住院里的枪口，掩护守军撤离',4,2,'中门有木障，两侧小门可绕后。'],
  1:['pass','沿东朝房追脚印',0,0],
  2:['pass','穿过东角门，沿途取枪药',0,0],
  3:['hunt','拦下追马夫的带队枪手',3,1,'先找金色标记的带队人。'],
  4:['slip','夺回枣红马，别惊动桥头哨兵',4,1,'蹲行摸近，别让他看见。'],
  5:['push','抢过西配房，敲钟唤门班',3,1],
  6:['gallop','冲上御桥，听有没有人应钟',4,1],
  12:['raid','抢入正大光明，查案上的传帖',4,3,'瞄准旗扣打断传令，可截住援军。'],
  // 追船：远枪、桥头穿插、识破空船、掩护掌船人。
  18:['hunt','截住岸边带队的远枪，查御舟水线',5,2],
  19:['sign','到柳下查舢板去向',0,0],
  20:['push','冲过九洲东桥，抢下桥头',5,2],
  21:['slip','摸到东湾，验系船的缆绳',4,1],
  22:['gallop','策马冲过南岸，追那只小船',4,1],
  23:['sign','到后湖东桥鸣钟，等船工应答',0,0],
  24:['hold','守住码头，给船工争取靠岸时间',5,3],
  // 追药：枪声会引来下一班哨兵。
  25:['pass','循着药汁追上石阶',0,0],
  26:['sign','查船缆，确认有没有人离岸',0,0],
  27:['slip','从西汀潜入，取到御前药签',4,2],
  28:['sign','问递药人，药送进哪一间屋',0,0],
  29:['sign','找出庭前那张撕碎的笺',0,0],
  30:['hunt','截住夹道领头的追兵',4,2],
  31:['slip','入寝殿查龙袍，留心巡兵',3,1],
  37:['gallop','冲过西岸封锁，循杖痕追上去',5,1]
 };
 for(const t of events){
   const data=scenes[t.id];
   if(t.entry)t.entry.siegeMode='device';
   if(!data)continue;
   const [mode,caption,count,waves,tip]=data;
   t.legacyKills=t.count*t.waves;
   Object.assign(t,{siegeMode:mode,caption,count,waves,tip});
   if(mode==='slip')t.kind='sneak';
   if([0,1,2,3,4,12,18,20,21,24,25,26,27,28,29,30,31].includes(t.id))t.onFoot=true;
   if([5,6,22,37].includes(t.id))t.onFoot=false;
   if(t.id===0){t.line='侍卫|都跑空了！你还往里钻？去河边问马夫！';t.interact='拉住侍卫'}
   if(t.id===3)t.line='马夫|说是往热河去了。你听，东哨那边还有马叫！';
   if(t.id===4)t.interact='解下枣红';
   if(t.id===5)t.line='顺子|门班！开门！';
   if(t.id===6)t.line='顺子|没人应。……我自个儿进去。';
   if(t.id===12){t.device='flag';t.interact='翻开茶盏下的湿帖'}
   if(t.id===18)t.kind='marks';
   if(t.id===24)t.interact='接住船工递来的药罐';
 }
}

// Each line is a set piece, keyed to the script rather than to an array
// position. Nonblocking passages keep the underlying checkpoints.
function laterOrders(events){
 const byId=new Map(events.map(t=>[t.id,t]));
 const assign=(kind,ids)=>{
   for(const id of ids){
     const t=byId.get(id);
     if(!t)throw Error('战役场次不存在 '+id);
     t.siegeMode=kind;
   }
 };
 assign('slip',[49,50,60,69,70,75,88,105,106,114,134,154,169,179,187,213,218,229,236,241,247,261,278]);
 assign('hunt',[43,58,61,73,76,80,98,104,116,123,131,144,158,168,181,192,205,211,215,238,257,263,268,270]);
 assign('hold',[68,86,117,135,147,197,221,262,280,281]);
 assign('push',[46,47,56,79,91,109,115,130,141,153,155,180,184]);
 assign('gallop',[188,189,191,194,199,207,208,214,217,222,223,224,227,230,231,233,235,237,239,242,244,249,250,252,254,256,260,264,265,271,272,274,277,279,282,283,285,286]);
 assign('pass',[44,48,57,87,112,133,142,145,157,167,183,186,195,198,201,204,210,212,216,225,228,234,240,243,246,255,258,267,273,276]);
 const changes={
   43:'截住鱼池边领队，循灯试应',47:'抢过万方东汀，穿过枪阵',
   49:'借桥身藏住脚步，潜过枪哨',50:'潜入万方安和，趁乱查灯架',56:'冲入杏花春馆，别困在前庭',
   68:'守住山门，等漆匠现身',79:'穿过东廊枪阵，直奔苏堤',
   86:'掩护传事的从矮墙后出来',98:'截住带队枪手，查水口',
   109:'抢过斜桥，直奔泊船处',117:'守住琴亭，听水上的回声',
   123:'借钟声试探蓬岛黄旗',135:'守住山房外的马道',
   147:'守住涵虚朗鉴，等追兵换弹',153:'冲过方壶南路，抢下运铜件的路条',
   179:'从铜兽脚下潜入，拼合黄绦',184:'从枪线缺口冲进行殿外院',
   189:'抢上西岸林坡，甩掉追骑',191:'冲过宝相寺，不要恋战',
   197:'守住海岳开襟，等马喘匀气',205:'截住传火的领队，辨清火记',
   214:'沿长廊纵马穿过排枪',217:'越过庭前，带皇上离开火线',
   221:'顶住茜园门追兵，等门开一线',224:'纵马掠过浩然亭下',
   229:'在桥头收缰，避开搜查',230:'冲过竹径截击',239:'穿过展诗应律，不要回头',
   244:'冲出西坡亭下的火线',247:'贴岸潜入南夹道，听清引线声',
   257:'截断天心石桥的传令',262:'在北院替枣红争一口气',
   265:'穿过殿西小门，冲出合围',268:'截住东墙传令兵',278:'贴水湾躲过劫掠队，找旧门印',
   280:'在影壁后挡住追兵，让枣红喘息',281:'护住料门，争取开门时间',
   282:'料门砌死了！勒马冲出广场',283:'排枪将至，伏低护住皇上',285:'贴着殿阶冲过去，不要停',286:'甩开追兵，冲进松径'
 };
 const flags=new Set([62,113,129,146,159,172,185,193,203,226,259,269]);
 for(const t of events){
   if(t.id<43)continue;
   t.legacyKills=t.count*t.waves;
   if(!t.siegeMode)t.siegeMode=t.count?'raid':'sign';
   if(changes[t.id])t.caption=changes[t.id];
   const m=t.siegeMode;
   if(m==='slip'){
      t.kind='sneak';t.onFoot=t.id<185;
      t.waves=1;t.count=Math.max(3,t.count);
   }
   if(m==='hunt')t.count=Math.max(3,t.count);
   if(m==='hold'){t.count=Math.max(4,t.count);t.waves=Math.max(2,t.waves)}
   if(m==='push'||m==='gallop'){
     t.waves=1;t.count=Math.max(3,t.count);
   }
   if(m==='gallop')t.onFoot=false;
   if(flags.has(t.id)&&t.waves>1)t.device='flag';
   if(t.id===281)t.tip='我记得，料门能出去。';
   if(t.id===283)t.tip='万岁爷，往奴才背上趴！';
   if(t.id===185)t.tip='那屋里没亮灯。有人在里头。';
 }
}

// A number is the file at that point, not a difficulty multiplier. Blank
// routes remain walkable, including the unguarded boxes and quiet chapter 12.
function deployWatch(events){
 const skirmish=[
   {3:1,4:1,5:0}, {20:1,21:1,22:0}, {27:1,30:2}, {46:0,49:1},
   {58:1,60:1,61:2}, {69:1,73:1}, {75:1,76:1,78:1,79:2}, {88:1,89:2,91:1},
   {105:1,106:0,109:1}, {113:2,115:1,116:1}, {130:1,131:1,134:1}, {146:1},
   {154:2,155:1,156:2,158:1}, {168:1,169:1,171:1}, {181:1,184:1},
   {187:1,188:0,189:2,192:1,193:1,194:0,196:0}, {199:1,200:0,202:0,205:2,207:1,208:2},
   {211:1,213:1,214:0,217:0,218:1,219:0}, {222:1,223:2,224:0,226:1,229:2,230:1,231:0},
   {236:0,238:1,241:0,244:2}, {247:1,249:2,250:2,252:1,253:2,254:0,256:0},
   {259:1,260:2,261:1,262:2,264:2,265:1,266:1,268:3},
   {270:3,271:2,272:2,274:3}, {277:1,278:0,279:1,280:2,282:2,283:2,285:0,286:1}
 ];
 const battle={0:3,12:2,18:1,24:2,31:1,43:1,50:1,56:1,62:2,68:0,74:1,80:1,86:2,92:1,98:1,
    104:1,117:1,123:2,129:1,135:2,147:0,153:1,159:1,166:1,172:1,179:1,185:1,191:2,197:2,203:1,
    209:1,215:1,221:1,227:2,233:1,239:0,251:2,257:2,263:2,269:2,275:3,281:2};
 const staging={12:2,159:2,269:2,275:2};
 // Preserve the route book and the spoken text verbatim. The current
 // order describes what will open a path, including quiet approaches.
 const orders={
   0:'借门边木障遮住自己，等人撤离',3:'引开追马夫的枪手，往东石桥走',
   18:'沿前湖西岸避过远枪，查御舟水线',30:'趁领头的人转身，穿过夹道',
   43:'避开鱼池边的守兵，循灯试应',58:'借西坡树影，找白马换掌的地方',
   62:'躲过楼外枪手，查白马来路',73:'贴墙绕过书院南门的哨兵',
   76:'避开南湖岸边的枪手',80:'数着装填的间隙，穿过苏堤',
   98:'从枪手背后过去，查水口',110:'避开苇丛里的枪手，解船渡福海',
   131:'沿湖畔松径甩开步兵',146:'在东岭楼后卸下白马空鞍',
   156:'甩开西南汀的追兵',158:'借林隙绕开观楼上的远枪',
   171:'沿西楼南坡查临时歇脚处',181:'避开追进山里的枪队',
   186:'在宝相寺东院系紧药囊',193:'穿过含经堂北岸枪线',
   195:'到望楼西坡清点余弹',200:'穿过淳化轩庭前，取回干药',
   203:'绕开抢书的枪队，找通往思永斋的夹道',204:'赶过东岛小桥，搜寻干药',
   211:'绕过西岸枪手，探一探南墙外的路',215:'借涵月楼墙根避开长枪哨',
   219:'绕开澹怀堂西岸的追骑',233:'穿过会心桥两侧的埋伏',
   238:'避开东院竹径伏枪',253:'趁枪声歇了，穿过西岛松径',263:'从鉴碧亭甩掉追来的枪手',
   271:'护住皇上，甩开石路北汀追兵',277:'从东堤林下穿过最后一道横枪'
 };
 const gestures={18:'扎紧弹袋',80:'捡起干药',144:'擦净枪膛',181:'摸清余弹',
   193:'看准过岸的时机',223:'收好干药',228:'捡起纸包',266:'打开最后一只药箱'};
 const looting=new Set([3,12,27,30,31,43,49,50,61,68,69,105,113,129,131,146,153,154,155,156,158,159,166,171,179,181,185,200,203,209,219,238,244]);
 for(const t of events){
   // An old save can legitimately exceed this edition's entire cast.
   if(orders[t.id])t.instruction=orders[t.id];
   if(t.id===18){t.priorGuide=t.guide;t.guide='沿前湖西岸南行。贴着竹林，避开岸上的枪口。'}
   if(gestures[t.id])t.gesture=gestures[t.id];
   t.oldLimit=Math.max((t.legacyKills||0)+(t.entry?.count||0),t.count*Math.max(1,t.waves)+(t.entry?.count||0),t.count*(t.priorWaves||0));
   if(t.entry){
      t.entry.oldCount=t.entry.count;
      t.entry.count=[2,3,5,8,11,19].includes(t.arc)?0:t.arc>=21&&t.arc<23?2:1;
      t.entry.role=t.entry.device==='lock'?'looting':'patrol';
   }
   t.count=(t.lead?battle:skirmish[t.arc])[t.id]||0;
   t.waves=staging[t.id]||1;
   t.role=looting.has(t.id)?'looting':'patrol';
   if(t.picket)t.picket=Math.min(t.count,t.picket);
   if(t.device&&t.waves===1)t.device=null;
   if(t.waves>1)t.device='flag';
 }
}
