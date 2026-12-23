// The form of the illustration is a clue. The two visits may be made
// in either order. Only compact letter codes ever come from a save.
const GardenAlbum=(()=>{
 const sheets=[
  ['A',31,'九洲清晏','G','曲院风荷','一只空篓',
    '一片荷叶底下，两只鞋。撑船的倒赤着脚。',
    '桥墩后头也有只篓。上头歪歪扭扭挂了块木片，刻着「上岸的，有合脚的就穿走」。我摸了摸，里头一双也没了。',
    '我在桥墩后头见过那只篓。画里篓也空了。撑船的低下头，把脚上那双脱下来，塞给刚救上来的孩子。'],
  ['B',50,'万方安和','B','杏花春馆','裂口杏',
    '都说墙头那个在放哨。我瞧他嘴鼓鼓的，比树上的杏还圆。',
    '墙根上还有两个并排的浅窝。我踩了踩，正合脚。画上那个小贼，怎么连屁股上的补丁都跟我一样？',
    '我刚才还在墙根找杏。这会儿才瞧清，墙头那孩子，穿的是我小时候那条补过的裤子。'],
  ['C',105,'松影西湾','J','福海','水上灯',
    '他们说那是星星。我看，星星怎么会拖着细细一根线？',
    '果然是风灯。船家把灯用长线串起来。雾里瞧不见对岸，沿着亮处划，就能回来。',
    '湖边捡的线头上有蜡油。画里这串星星，原来是给夜里回家的人照路的。'],
  ['D',129,'别有洞天','H','同乐园','散戏',
    '楼里散了，戏衣还在外头走。红袖子里有一只小小的手。',
    '我绕到戏台背面。台下蹲着两个泥捏的小人儿，都仰着脖子，还在等那只红袖子出来。',
    '画里红袖子底下那个孩子，跟戏台下的泥人儿一样，抬头看得嘴都忘了合。'],
  ['E',153,'方壶南路','K','黄花阵','引路',
    '白墙里七拐八绕。小姑娘走在最前头，腰里扎着一根红绳。',
    '红绳不是系在腰里的。一头是小姑娘，一头是眼睛看不清的奶奶。到了这儿，她们一天走三趟。',
    '我先走了一遍，还在笑她怎么好好一条直道不走。看了画才知道，奶奶的脚抬不过那级台阶。'],
  ['F',158,'临水观楼','E','文源阁','雨脚',
    '檐下坐了个人，打着一把伞。倒把自己半边肩膀晾在雨里。',
    '廊下干燥处只有一张书案宽。他把伞让给一本摊开的书。风一吹，替他翻了一页。',
    '廊下那张窄窄的案子，正合画里的伞。怕淋湿了字，倒没顾上自己的肩膀。'],
  ['G',203,'含经堂','M','大水法','另一道虹',
    '石头兽没张嘴，墙背后倒有一小道水，喷得老高。',
    '石兽下面接着铜管。铜管上破了个眼儿。两个洗手的孩子伸指头一摁，满脸都是彩虹。',
    '我在水法背面听见小孩笑，没找到人。画师倒好，连一颗豁牙都画下来了。'],
  ['H',244,'西坡亭下','P','正觉寺','一声不响',
    '庙门口没人撞钟。是谁把钟舌缠了厚厚一层布？',
    '钟楼底下搁着只摇篮。小被面是用碎布拼的，正中间少了一块，跟钟舌上的花样对得上。',
    '我来时还在想，怎么没听见晚钟。画上摇篮里露着一只手，五个指头，数得清清楚楚。']
 ].map(([code,id,from,key,place,title,hint,after,before])=>({code,id,from,key,place,title,hint,after,before,kind:'scroll',order:'收画'}));
 const bands=[61,113,154,156,244].map((id,i)=>({
   code:'JKLMN'[i],id,title:'金边红绸',kind:'tug',order:'拾绸'
 }));
 const table=sheets.concat(bands);
 const sheet=(id,kind)=>table.find(q=>q.id===id&&q.kind===kind);
 const owned=(pack,row)=>!!(row&&pack?.album?.toUpperCase().includes(row.code));
 function grant(pack,row){
   if(!row||owned(pack,row))return;
   const before=row.key&&pack.ink?.includes(row.key);
   const album=(pack.album||'')+(before?row.code.toLowerCase():row.code);
   return row.key?{album}:{album,cloth:Math.min(10,pack.cloth+1)}
 }
 function book(pack){
   if(!pack?.album)return [];
   return [...pack.album].reverse().map(code=>{
     const row=sheets.find(q=>q.code===code.toUpperCase());
     if(!row)return;
     const before=code!==row.code,seen=!!pack.ink?.includes(row.key);
     return {...row,seen,before,words:before?row.before:seen?row.after:row.hint}
   }).filter(Boolean)
 }
 function target(item){
   const point=GardenInk.leaves(item.key+'0')[0];
   return {px:point.x,py:point.z,name:item.title+' · '+item.place,kind:'画中景',
      garden:['K','M'].includes(item.key)?'长春园':item.key==='P'?'绮春园':'圆明园',
      aliases:['画卷','画中景',item.place,item.title,item.from]}
 }
 return {sheet,owned,grant,book,target}
})();
