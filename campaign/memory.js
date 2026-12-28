// 章首留在眼前。未删节的章稿和旧打法随原章存入手记。
const GARDEN_BRIEFS=[
 ['马厩那边还有嘶声。迎面跑来的全是自己人。','去前院问问侍卫，或循马嘶先去东石桥。'],
 ['前湖上泊着御舟。船边溅起水花，舱帘一动不动。','沿岸去东柳。也留意水边哪根篙上系着蓝布。'],
 ['九洲清晏里尽是笑声。人缝里闪过一抹明黄。','跟上去，看清是谁。'],
 ['鱼池边亮着一盏送驾的灯。风一吹，水里的殿也晃了。','过桥去万方安和。'],
 ['换马的急帖是杏花春馆开的。坡上刚跑过一队马。','去临湖西桥找白马。'],
 ['慈云普护的山门倒了半扇。红衣兵进了巷子，又退出来。','去书院西廊看看。'],
 ['传事的趴在柳树下，嘴里数着数。','趁堤上的枪歇了，赶到他身边去。'],
 ['桥板下面一股火药味。再往前就是水口了。','沿荷塘走，上长桥。'],
 ['福海南岸，苇子一片一片地倒下去。岸边还搁着条小船。','摸到船边去。'],
 ['岸上的蹄声听不见了。起风了。','往石堤柳岸划。'],
 ['洞口还冒着一股药烟。有人拿刀鞘刮着石壁。','进洞找那件灰褂子。'],
 ['隔着松林，一声长嘶。枣红抬起了头。','沿东岸进林子。'],
 ['铜件装了几大车，绸缎一路拖进泥里。','跟着车印去明春门。'],
 ['水声停了。隔着花墙，一排刺刀正往水房去。','沿池子找内廷的人。'],
 ['海晏堂铜兽脚边有一截黄绦。怀里的那半截已经叫汗浸透了。','过观水法，到行殿去。'],
 ['马背上多了个人。他还在回头望那道门。','从宝相寺下西坡。'],
 ['含经堂阶下白得像落了雪。风把一页页纸吹得贴上马腿。','去思永斋，趁火还没过来。'],
 ['肩头一热。顺子问了两遍，背后才有人应声。','经涵月楼往南走。'],
 ['后湖上有船。浩然亭挡住了船头。','绕过亭子，去渡口看看。'],
 ['竹径里扔了一地腰牌。半根断绳挂在竹梢上。','沿南湖找去涵秋馆的路。'],
 ['天心石桥才露出一角，桥头就迸出了火星。','带他到对岸。'],
 ['东岸一声号，西墙也响。宫门楼下多了一线帽顶。','从鉴碧亭贴东墙走。'],
 ['宫门外，铁链拖过石头，一寸一寸地响。','再推一回。'],
 ['夹道尽头，以前有道送马料的小门。','往东朝房去。']
];
// [台本编号、物件、造型、场景中的字、随动作才解开的回忆]
const GARDEN_REMINDERS=[
 [5,'御马厩名册','ledger','顺子　十九岁'],
 [19,'旧缆桩','rope','一个，两个……'],
 [28,'碎茶盖','lid','笃，笃。'],
 [49,'白鬃','brush','两匹马。一副鞍。'],
 [59,'旧笼头','bridle','手伸出来，给它看。'],
 [70,'两级木凳','stairs','头一级只有半尺。'],
 [79,'断墙砖','brick','一条腿已经跨出去了。'],
 [90,'一双靴印','boot','先是杖，后是靴。'],
 [108,'半截桨','oar','柳树还在那儿。'],
 [112,'船板缝','plank','那颗牙，骨碌碌地滚。'],
 [132,'官靴','shoe','怎么就装不像呢？'],
 [146,'衔铁','bit','它自己会抬起头。'],
 [157,'砸开的箱子','case','门里水响，门外马嘶。'],
 [167,'停摆的西洋钟','clock','连鸟叫也没了。'],
 [185,'龙椅','throne','',true],
 [194,'破袖口','sleeve','手又缩到背后去了。'],
 [204,'半封折子','folio','太平'],
 [214,'里衣布条','linen','还剩下一片。'],
 [228,'弃盔','hat','把后头那个撂下呀！'],
 [237,'断绳','cord','只要一扬手。'],
 [257,'缰绳','rein','',true],
 [267,'马蹄铁','iron','还容得下一匹马吗？'],
 [275,'锁链','chain','',true],
 [287,'值房门闩','latch','',true]
];
// 当代馆藏与遗址说明。出处与未能确定的细节见 docs/redesign/SOURCES.md。
const GARDEN_RELICS=[
 [1,'正大光明殿','圆明园 · 大宫门内','举行朝会的大殿。','木构已毁，原址留有殿基。'],
 [6,'文源阁藏书','圆明园 · 西北部文源阁','这里曾收存七部《四库全书》中的一部。','楼与藏书在焚掠中受毁。部分藏书幸存，楼址已经考古发掘。'],
 [14,'汉白玉石柱','长春园 · 推测出自西洋楼','石面刻着西式卷花和中式花瓶，原属哪座楼尚无定论。','七根流失挪威的石柱于 2023 年回到圆明园。'],
 [15,'午马铜首','长春园 · 海晏堂','生肖水力钟午马喷水像的头部。','回到圆明园，安放于正觉寺。'],
 [15,'子鼠铜首','长春园 · 海晏堂','子时喷水像的头部。','中国国家博物馆。'],
 [15,'丑牛铜首','长春园 · 海晏堂','丑时喷水像的头部。','保利艺术博物馆。'],
 [15,'寅虎铜首','长春园 · 海晏堂','寅时喷水像的头部。','保利艺术博物馆。'],
 [15,'卯兔铜首','长春园 · 海晏堂','卯时喷水像的头部。','中国国家博物馆。'],
 [15,'申猴铜首','长春园 · 海晏堂','申时喷水像的头部。','保利艺术博物馆。'],
 [15,'亥猪铜首','长春园 · 海晏堂','亥时喷水像的头部。','保利艺术博物馆。'],
 ...['辰龙','巳蛇','未羊','酉鸡','戌狗'].map(z=>[15,z+'铜首','长春园 · 海晏堂',z[0]+'时喷水像的头部。','尚未核实确切存放地点。']),
 [15,'石龛与喷水池','长春园 · 大水法','水从高处石龛的狮口泻入池中。','喷泉已停。石拱、残柱和池址仍在西洋楼遗址。'],
 [17,'重刻《淳化阁帖》石版','长春园 · 含经堂淳化轩','两边回廊原来嵌着一百四十四件帖石。','石帖散佚。1994 年，园内西侧河池出土残件，圆明园有收藏。']
];
const GARDEN_FICTION='顺子是虚构人物。沿途路遇、咸丰留园、同骑与值房遗言均属虚构。';
const GARDEN_HISTORY=[
 ['一八六〇年　九月二十二日','咸丰帝携后妃、王大臣离开圆明园，前往热河。'],
 ['十月六日晚至七日','法军先抵圆明园。七日英法军队大举入园，劫掠持续数日。'],
 ['十月十八日至十九日','额尔金下令焚园，英军纵火。法军统帅蒙托邦拒绝参与这次焚园。'],
 ['死难者　·　待考','有约三百名太监、宫女被困锁屋、葬身火中的说法。人数与经过仍待史料确证。'],
 ['一八六一年　八月','咸丰帝病逝于热河避暑山庄。'],
 ['关于这段故事',GARDEN_FICTION]
];
const GardenMemory=(()=>{
 const voice=['','有。','有……','回万岁爷，有。'];
 const recalled=(kit,i)=>!!(kit?.recall&(1<<i));
 // Keep what reached the player's eyes or ears, not a biography derived
 // from the wave number. Each entry is a key and, optionally, a reference
 // to a line that this particular person actually spoke. Never save prose.
 const details=Object.freeze({
   stare:'他把一只虎头鞋捧到眼前。',
   kite:'他举着块线板，纸鸢的尾巴缠在上头。',
   junk:'他端着一只彩绘小船，两片帆，转来转去地瞧。',
   go:'他两手护着一罐白棋子，盖子斜着。',
   scroll:'他两手托着一幅画。',
   tug:'他攥着绸子的一头，不肯松。',
   other:'绸子那一头，在他手里。',
   bell:'我瞧见他在撬钟。',
   case:'他拿枪去撬箱盖。',
   wrap:'他低头往手上缠布。',
   money:'我递钱。他摇了摇头，又把手腕伸过来。',
   flame:'他背着火把。火苗在他帽子边上跳。',
   bundle:'他背了一包东西，包袱里露着金缎。',
   china:'碎瓷一响，听见他靴底蹭了一声。',
   neigh:'马嘶声里，他的靴底也响了一下。',
   watchBlock:'第三声梆子还没落下，他就往西边看了。',
   friend:'他正往倒下的那个人跟前去。',
   hand:'他半跪着，攥住了另一个人的手。',
   received:'我往这人手里扔过一卷布。',
   held:'我认得那只袖口。刚才是他，伸手接住了同伴。',
   ram:'他单膝跪着，枪还没装好。',
   load:'他那支枪还没装好。',
   smoke:'他那一枪的烟还没散。',
   parry:'他那一下，叫我挡开了。',
   thrust:'近得很，他正挺枪向我。',
   stock:'近得很。我拿枪托打了他。',
   pair:'他跟旁边的人一道举枪。',
   shoulder:'枪口已经冲着我了。',
   east:'他举着枪，横着往我右边挪。',
   west:'他举着枪，横着往我左边挪。',
   dashR:'他打我眼前跑过去，往右。',
   dashL:'他往左跑，我只瞧清一张侧脸。',
   crossR:'他从左边走过来，没朝我这边看。',
   crossL:'他朝我左手边走，手里端着长枪。',
   uphill:'他在高处走。我仰了仰枪口。',
   down:'他在低处。我把枪口往下压了压。',
   rush:'他冲我直跑过来，眼看就要到跟前了。',
   rushFar:'他端着枪，隔老远就朝我跑来。',
   nearer:'他往我跟前走。我没等他走近。',
   retreat:'他往后退。我还是开了枪。',
   profile:'他侧身站着，枪口也朝着旁边。',
   farAim:'隔得远，看不清脸，枪口却对着我。',
   farStep:'隔得远，他一点点走近，举起了枪。',
   side:'他站在那里。只看见半边身子。',
   run:'枪响的时候，他还在跑。',
   walking:'他走到半道，脚下没停。',
   kneel:'他伏低了身子。',
   smokeFar:'他的枪响过。我记得那阵烟。',
   horse:'离马头只有几步。我没下马。',
   gate:'他在前头守路。没等他开枪。',
   short:'我离他只隔了几步。他没来得及开枪。',
   far:'隔着老远。他一枪也没放。',
   back:'他背朝我。我看见两条白带子。',
   lift:'他还在抬枪。',
   still:'他站着没动，枪口还垂着。'
 });
 function validWitness(row){
   if(row===null)return true; // no observations in the original save
   if(!Array.isArray(row)||typeof row[0]!=='string'||!Object.hasOwn(details,row[0]))return false;
   if(row.length===1)return true;
   const [,kind,n]=row;
   return row.length===3&&typeof kind==='string'&&Object.hasOwn(GardenPlunder.words,kind)&&
     Number.isInteger(n)&&n>=0&&n<GardenPlunder.words[kind].length
 }
 function observe(e,close,ride,clock,p){
   // A seen gesture survives the alarm, even when the first shot
   // drives him away from the thing he was carrying.
   if(e.buddy?.met&&e.buddy.clasp>.94)return 'hand';
   if(e.buddy?.phase==='go')return 'friend';
   if(e.remembered)return e.remembered;
   if(close)return 'stock';
   if(e.bash)return 'thrust';
   if(e.fired!=null&&clock-e.fired<.61)return 'smoke';
   if(e.reload)return e.reload<5&&e.reload>1.3?'ram':'load';
   if(e.warning)return e.volley?'pair':'shoulder';
   if(e.visibleLoad)return e.visibleLoad;
   if(e.inspectBody&&e.move)return 'friend';
   // Measure the last actual step (including deviations to get
   // around cover) in the player's frame of reference.
   const toward=p?Math.atan2(p.x-e.x,p.z-e.z):NaN;
   const facing=Math.cos(e.dir-toward),side=Math.sin(e.stride-toward);
   const aimed=e.watchAim>.63;
   if(e.cover>.63)return 'kneel';
   if(e.dist<14&&facing<-.74)return 'back';
   if(p&&p.y-e.y>1)return 'down';
   if(e.move>.04){
     if(aimed&&Math.abs(side)>.7)return side>0?'east':'west';
     if(Math.cos(e.stride-toward)<-.67&&facing>.56)return 'retreat';
     if(e.move>.85){
       if(Math.abs(side)>.7&&Math.abs(facing)<.58)return side>0?'dashR':'dashL';
       if(facing>.74)return e.dist<11?'rush':'rushFar';
       return 'run'
     }
     if(p&&e.y-p.y>.68)return 'uphill';
     if(Math.abs(side)>.8&&Math.abs(facing)<.43)return side>0?'crossR':'crossL';
     if(aimed&&Math.cos(e.stride-toward)>.73)return e.dist>24?'farStep':'nearer';
     return 'walking'
   }
   if(e.fired!=null)return 'smokeFar';
   if(e.forward)return 'gate';
   if(e.dist<5)return ride?'horse':'short';
   if(Math.abs(facing)<.41)return 'profile';
   if(facing<-.44)return 'side';
   if(e.dist>25)return aimed?'farAim':'far';
   if(aimed)return 'shoulder';
   if(e.watchAim>.05)return 'lift';
   return 'still'
 }
 function record(kit,e,close,ride,clock,p){
   const row=[observe(e,close,ride,clock,p)];
   if(e.overheard)row.push(...e.overheard);
   // A checkpoint may share the old arrays. Append to fresh copies.
   const prev=kit.witness||Array(kit.fallen.length).fill(null);
   kit.witness=[...prev,row];
   kit.fallen=[...kit.fallen,e.number+Number(e.wounded)]
 }
 function gravestone(code,events,row){
   const i=code>>8,post=!!(code&128),id=(code>>1)&7;
   const e=events[i],name=(post?e?.entry?.name:null)||e?.name||'园里';
   const coat=id%3===1?'蓝衣':'红衣';
   const seen=row?details[row[0]]:'';
   const quote=row?.length===3?'「'+GardenPlunder.words[row[1]][row[2]]+'」':'';
   return name+'，'+coat+'。'+seen+quote+(code&1?'倒下时还有气。':'')
 }
 // Keep both observations. The earlier detail or the words overheard
 // are still his even after another soldier reaches his side.
 function joined(kit,f,e,cloth=false){
   const index=kit.fallen.lastIndexOf(f.number+1);
   if(index<0)return;
   const row=cloth?[index,e.number,1]:[index,e.number];
   if(kit.reached?.some(a=>a[0]===index)){
      if(cloth)kit.reached=kit.reached.map(a=>a[0]===index?row:a);
      return
   }
   kit.reached=[...(kit.reached||[]),row].sort((a,b)=>a[0]-b[0])
 }
 // No second name or sleeve to invent. The hand that took this
 // dressing belongs to the man already on the ground.
 function alone(kit,f){
   const i=kit.fallen.lastIndexOf(f.number+1);
   if(i<0||kit.reached?.some(row=>row[0]===i))return;
   kit.reached=[...(kit.reached||[]),[i,null,1]].sort((a,b)=>a[0]-b[0])
 }
 function validPairs(kit){
   if(!Object.hasOwn(kit,'reached'))return true;
   if(!Array.isArray(kit.reached)||kit.reached.length>kit.fallen.length)return false;
   let last=-1;
   for(const row of kit.reached){
      if(!Array.isArray(row)||row.length!==2&&!(row.length===3&&row[2]===1))return false;
      const [i,n]=row,first=kit.fallen[i];
      if(!Number.isInteger(i)||i<=last||!(first&1))return false;
      if(!(n===null&&row[2]===1)&&(!Number.isSafeInteger(n)||n<0||n>=211*256||
         (n&1)||n+1===first||(n&15)>10||(first>>4)!==(n>>4)))return false;
      last=i
   }
   return true
 }
 function account(kit,events,i){
   const n=kit.fallen[i],line=gravestone(n,events,kit.witness?.[i]);
   const companion=kit.reached?.find(q=>q[0]===i);
   if(!companion)return line;
   if(companion[1]===null)return line+'等了半天，没人过去。我朝那只手扔了卷布。他自己按住了。';
   const sleeve=((companion[1]>>1)&7)%3===1?'蓝':'红';
   return line+'一只'+sleeve+'袖子伸过来，攥住了他的手。'+
     (companion[2]?'我扔过去的那卷布，他接住了。':'')
 }
 // He cannot write a man's death from the sight of a raised hand.
 function heading(kit){
   return kit?.fallen?.some(n=>n&1)?'倒下的人':'亡者录'
 }
 function names(kit,events){
   return kit.fallen.map((_,i)=>account(kit,events,i))
 }
 // On returning to chapter one, use what the player actually knows.
 // The original manuscript remains available separately after the chapter.
 function bridgeBrief(e,kit){
   const r=kit?.firstRide;
   switch(e?.id){
     case 1:return ['侍卫指了指东边。台阶上的泥还湿着。','顺着脚印走，或直接去东石桥。'];
     case 2:return ['脚印乱成一片。东角门那边扔着枪药。','去拿枪药，或绕路先找枣红。'];
     case 3:return ['东角门的药包还干着。御河边有人赶马。','沿河找马夫，或折去东石桥。'];
     case 504:case 4:return ['马夫说，东哨那边还有马叫。','绕过马厩东哨，在东石桥解下枣红。'];
     case 5:return r?.helped?
       ['田叔还在东边。他说，跑出去了就回我两声。','去西配房撞钟，给他传信。']:
       ['枣红还认得我。可皇上坐什么走的？','到西配房撞钟，试试门班还在不在。'];
     case 6:return r?.helped?
       ['我撞了一声钟。风从东边吹过来。','上二宫门南桥，听田叔的回钟。']:
       ['西配房的钟响了。','冲上御桥，从二宫门入园。'];
     case 12:return kit?.north?.endsWith('/desk')?
       ['我是自个儿找过来的。一路没听见钟响。','看看御案上那只茶盏。']:kit?.north?
       [r?.helped?'我欠田叔一声钟。':'只有水响。没人往东头看。','从东夹道进正大光明，看御案上压着什么。']:r?.helped?
       ['东边回了两声。追兵循着墨子的蹄声去了。','趁援兵没来，进正大光明看御案。']:
       ['二宫门开着，正殿里静悄悄的。','穿过守兵，去正大光明看御案。'];
     default:return null
   }
 }
 function groom(kit){
   if(!kit?.firstRide?.helped)return null;
   const shot=kit.firstRide.method==='shot';
   const line=shot?'田叔夸我枪法好。那会儿我手抖，没敢叫他看。':'在马厩里，他也总替我托着重的一头。';
   const scene=shot?'一枪下去，连销子带红布都掉在草里。':'我拔销子，田叔在那头托着口衔。销子一松，我们俩差点儿坐到地上。';
   return {id:3,code:kit.firstRide.method,who:'马夫田叔',line,entry:scene+line}
 }
 function trace(kit,chapter){
   if(!kit)return '';
   if(chapter===9&&kit.moments?.[8]==='3')return '桥上碎的那只蓝缸，还有一片跟我到了福海。灯光追着水纹走了。';
   if(chapter===9&&kit.moments?.[8]==='2')return '一颗小石子惊动了巡灯的人。我从他背后，摸到了那根琴弦。';
   if(chapter===8&&kit.moments?.[7]==='3')return '他也朝我招招手，手背湿透了。桥下那根捻子，是他替我攥着的。';
   if(chapter===8&&kit.moments?.[7]==='2')return '蓝缸里的水沿着桥板往下淌，我顺着湿脚印摸到了另一根捻子。';
   if(chapter===7&&kit.moments?.[6]==='2')return '枪眼合上了。我走完十二步，墙那头静悄悄的。';
   if(chapter===7&&kit.moments?.[6]==='3')return '我招招手。那人头一回数到十，后两步，他没再数。';
   if(chapter===2&&kit.moments?.[1]==='2')return '船工抛得准。一扬手，绳圈正好套住了桩。';
   if(chapter===2&&kit.moments?.[1]==='3')return '我揣着船票折回来。篙上那块蓝布还在。';
   if(chapter===2&&kit.willow)return kit.willow==='call'?
     '我吹了一声。水上飘过来两声。一高一低，没错儿。':'我还没开口，墨子先打了个响鼻。';
   if(chapter===1&&kit.north){
      if(kit.firstRide?.helped)return '我没去敲那口钟。走了好远，还听见田叔叫我。';
      if(kit.watchman)return '我走送草料的夹道。西边静着，冯六也没敲梆子。';
      if(kit.north.endsWith('/desk'))return '值房没人应。我自己摸到御案边上，竟还有一盏茶。';
      return kit.north==='hoof'?'过夹道，我趴在枣红耳边说轻点。它真就放轻了。':'我领枣红穿东夹道。石板上，我一声，它两声。'
   }
   if(chapter===1&&kit.firstRide){
     if(kit.firstRide.helped)return kit.moments[0]==='-'?'跟田叔约好了，我敲一声，他回两声。':'我敲了一声。过了南桥，东头果然回了两声。';
     return '隔着两道门，一听就知道是枣红。它还认得我这截袖子。'
   }
   const v=Number(kit.moments[chapter-1]);
   if(!v)return '';
   switch(chapter){
     case 10:return kit.tooth===1?'福海那颗牙，收在衣襟里了。':'那颗牙，我留在了船板缝里。';
     case 11:return v===1?'碗里的水还剩大半。':'白碗端到跟前，水已经洒了些。';
     case 13:return v===3?'推车时搭的那把手，他在堤上还了。':v===2?'坏钟在木箱里撞了一下。':'过堤时，只认得前头那双靴子。';
     case 15:return v===1?'万岁爷的手，我接住了。':'万岁爷伸着手。我没敢握。';
     case 18:return v===2?'那块布，闻着还有火药味。':'一截里衣，裹了两道。';
     case 20:return v===1?'腰牌又揣回去了。':'水面轻轻响了一声。腰牌没了。';
     case 23:return '万岁爷问，还有路吗？我答，「'+voice[v]+'」';
     default:return ''
   }
 }
 function passage(c,i,kit){
   if(i===19&&kit?.moments[19]==='2')return c.clue.replace('他把腰牌揣了回去，','他望着水面，');
   return c.clue
 }
 function echo(kit){
   const rows=[];
   const given=kit.reached?.find(row=>row[2]);
   if(given&&given[1]===null){
     rows.push(['一卷布','扔过去时，我手心里还粘着一截白线。'])
   }else if(given){
     const down=kit.fallen.some((n,i)=>i>given[0]&&(n&~1)===given[1]);
     rows.push(['一卷布',down?'接住布的那个人，后来也让我写进了这本簿子。':
       '「接着！」顺子到这会儿才想，他听得懂这两个字么？'])
   }else if(kit.reached?.length)rows.push(['手背','人脸没看清。记得两只手，合在一处，轻轻晃了晃。']);
   if(kit.disarmed?.length){
     const broken=kit.fallen.some(n=>(n&~1)===kit.disarmed[0]);
     if(kit.firstLoose)rows.push(['枪管',broken?'枪早掉了，后来那一声是我开的。':'那杆长枪还在石板上打转。人跑了，挺好。']);
     else rows.push(['掌心',broken?'他把枪放下了。我那一枪却没收住。':'那人举着两只空手。我也把手张开看了看。'])
   }
   if(kit.exchanged)rows.push(['铳柄',kit.ninthSign?'顺子闭着眼摸了两下。有人也朝他松过两下手。':
     kit.ninth?'两道刻痕摸得发亮。杨九那支空铳，后来装上了么？':'那人递给他一支铳。顺子没来得及问他叫什么。']);
   if(['2','3'].includes(kit.moments?.[1]))rows.push(['手里那圈绳','顺子张开手。早松了绳，手心里还有一道红印。']);
   if(kit.willow==='call')rows.push(['前湖的口哨','顺子吹了一声。停了停，自己又吹了两声。']);
   else if(kit.willow==='near')rows.push(['东柳底下','前头有匹马打了个响鼻。顺子踮了踮脚，想瞧瞧是不是墨子。']);
   else if(kit.north&&kit.firstRide?.helped)rows.push(['一声钟','顺子把手拢在嘴边。往东，学着田叔的口哨，吹了两声。']);
   else if(kit.firstRide?.helped)rows.push(['官道东边','有人打了两声短哨。枣红和顺子一齐回过头去。']);
   if(kit.dial?.endsWith('/kept'))rows.push(['点卯','顺子把表贴在耳边。明早，谁去替成安拨回那一刻呢。']);
   else if(kit.dial?.includes('/'))rows.push(['御河西桥',kit.dial.endsWith('/word')?'隔着一条河，师徒俩请了个最忙的人来传话。':'一高一低两声。对岸那盏小灯升起来了。']);
   if(kit.tooth===1)rows.push(['衣襟里','有个小硬东西。是福海上捡回来的那颗牙。']);
   if(kit.tooth===2)rows.push(['福海','船早就漂远了。船板缝里还有顺子的一颗牙。']);
   const token=kit.moments[19];
   if(token==='1'||token==='2')rows.push(['腰间',token==='1'?'一弯腰，那块腰牌又碰到了膝盖。':'手习惯地伸到腰间。那块牌子早沉了底。']);
   if(kit.royal.hand)rows.push(['手心',kit.royal.hand===1?'龙椅背后伸出来的那只手，原来也会发抖。':'龙椅背后，顺子没敢牵他的手。']);
   if(kit.royal.answers[kit.royal.firstPerson]==='2')rows.push(['马背上','万岁爷唤了一声。顺子应得很轻。']);
   const n=kit.fallen.length;
   rows.push(['门外',n>=12?'好多双靴子。顺子已经记不清哪一双在哪儿停下了。':n?'想起'+(n===1?'那一个':'最先倒下的那一个')+'，顺子没听见他叫什么。':'风歇了一刻，能听清枣红的鼻息。']);
   if(kit.ink){
     const [first]=GardenInk.leaves(kit.ink);
     rows.push(['纸背',first.place+'。顺子在这几个字底下，轻轻划了一道。'])
   }
   const answer=voice[+kit.moments[22]];
   if(answer)rows.push(['还有路吗？',answer]);
   return rows
 }
 // The page, journal and closing roll all quote the very same entry.
 function leaf(kit,events,i){
   if(!kit||!kit.moments||kit.moments[i]==='-')return null;
   const people=kit.fallen.filter(id=>events[id>>8]?.arc===i);
   const witnesses=people.filter(id=>id&1);
   const carried=i===8?'顺子一人登船。枣红沿岸走。':
     i===9?'顺子上岸。枣红候在岸边。':i===14?'寻着万岁爷了。只一匹枣红。':
     i===23?'万岁爷同顺子进了值房。枣红在门外。':
     i>14?'万岁爷、顺子。枣红一匹。':'顺子一人，枣红一匹。';
   const left=[
      '御案上，茶盏还搁着。','御舟没动，船帘垂着。','醉兵身上那件龙袍。','岸边那盏灯，倒了。','朱砂印在掌窝里。',
      '两扇门，背后都有红漆。','马背上卷着一床黄褥子。','桥下的竹杖还在敲。','绳子断的地方接的是琴弦。',
      '', '', '白马回来了。人没回来。','车上的绸子沾了泥。','钟停了。那人也不说了。',
      '', '海岳开襟，桥封着。','有张纸贴过万岁爷的靴子。','', '对岸的马也停了。',
      '', '五根指头，一根根掰开的。','四面号声一齐住了。','', '听见它在门外喘气。'
   ];
   const traceText=trace(kit,i+1)||left[i];
   const relics=GARDEN_RELICS.filter(row=>row[0]===i+1).map(row=>row[1]);
   let footnote='这一页，没添新行。';
   if(people.length){
     const offered=kit.reached?.find(row=>row[2]&&events[kit.fallen[row[0]]>>8]?.arc===i);
     const line=account(kit,events,offered?.[0]??kit.fallen.indexOf(people[0]));
     footnote=line+(people.length>1?'　这一页还有'+(people.length-1)+'人。':'')
   }
   const met=GardenEncounters.leaves(kit.roadBook).filter(m=>events.find(e=>e.id===m.id)?.arc===i);
   if(i===0&&groom(kit))met.unshift(groom(kit));
   if(i===6&&kit.moments[6]==='3')met.push({id:80,code:'walk',who:'堤上的传事人',
     line:'他拿手捂着嘴，肩膀直抖。我跟到矮墙那头，才看出来他在笑。'})
   if(i===1&&kit.willow)met.unshift({id:19,code:kit.willow,who:'马夫田叔',
     line:kit.willow==='call'?'我吹一声，隔着前湖，田叔还我两声。':'跟前一匹马打了个响鼻。是墨子。田叔也在。'})
   if(i===1&&['2','3'].includes(kit.moments[1]))met.push({id:24,code:'line',who:'南码头船工',
     line:'我帮他把船拴稳。他指了指台阶上头，说接药的小公公往那儿跑了。'})
   return {carried,traceText,footnote,relics,met,count:people.length,wounded:witnesses.length}
 }
 return {recalled,record,validWitness,joined,alone,validPairs,heading,names,gravestone,trace,passage,echo,leaf,groom,bridgeBrief}
})();
