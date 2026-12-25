// 三处茶担。同一只豁口碗从河堤回到桥边，走不走渡口由玩家自己挑。
// Only the independent ride uses this ledger. No encounter or chapter
// gets to decide whether a weary traveller has earned a drink.
const GardenTea=(()=>{
 const {sin,cos,atan2,hypot,abs,min,max,PI,exp}=Math;
 const stands=[
   {bit:1,key:'bridge',face:'lu',name:'柳荫茶担',garden:'东石桥',who:'陆叔',a:-.83*PI,x:747,z:1166.6,
     caller:'陆叔|赶路的！给马备了凉水，给你沏了热茶。',
     first:'陆叔|这儿空着的，是我儿子的碗。河堤那边开了粥锅，他就没回来过。'},
   {bit:2,key:'lake',face:'tong',name:'铜匠茶炉',garden:'南岸灯渡',who:'铜匠',a:-.83*PI,x:1458,z:836.75,
     caller:'铜匠|谁的碗裂了？我这炉子还没熄。',
     first:'铜匠|我这双手，锔了半辈子瓷。你要在河堤粥棚看见一只缺口碗，替我带来。'},
   {bit:4,key:'bend',face:'ning',name:'河堤粥棚',garden:'河堤折角',who:'小宁',a:-.94*PI,x:1149,z:907,
     caller:'小宁|还有热粥。碗先别收，兴许还有人来。',
     first:'小宁|劳你顺路去一趟东石桥？我离不开锅。把我这只碗搁在爹跟前，他就知道我好着。'}
 ].map(q=>({...q,s:sin(q.a),c:cos(q.a),px:q.x+2.49*sin(q.a),py:q.z+2.49*cos(q.a)}));
 // 0 at the pot, 1 in hand, 2 stapled, 3 home as it was, 4 home mended.
 const blank=()=>({visited:0,bowl:0,rounds:0});
 function valid(q){
   return !!(q&&typeof q==='object'&&(Object.keys(q).length===3&&!('visit' in q)||
     Object.keys(q).length===4&&'visit' in q&&GardenTinker.valid(q))&&Number.isInteger(q.visited)&&q.visited>=0&&q.visited<=7&&
     [0,1,2,3,4].includes(q.bowl)&&Number.isSafeInteger(q.rounds)&&q.rounds>=0&&q.rounds<=1e7&&
     (!q.rounds||q.visited)&&(!q.bowl||q.visited&4)&&
     (q.bowl<3||q.visited&1)&&(q.bowl!==2&&q.bowl!==4||q.visited&2))
 }
 const carry=q=>q?.bowl===1||q?.bowl===2;
 const home=q=>q?.bowl>=3;
 const mend=q=>q?.bowl===2||q?.bowl===4;
 function whereabouts(q){
   return ['河堤粥棚','随身带着','随身带着 · 已锔好','柳荫茶担','柳荫茶担 · 已锔好'][q.bowl]
 }
 function hint(o,q){
   if(o.bit===2&&q.bowl===3&&!GardenTinker.started(q))return '铜匠还惦记那只碗。路过时可以告诉他，碗已经到家了。';
   if(o.bit===2&&GardenTinker.away(q))return '铜匠离开了。有人在茶罐下压了张字条，热水和药包尽管取。';
   if(o.bit===1&&GardenTinker.here(q))return '陆叔和铜匠守着一只碗。可以请他锔，也能蹲下说把豁口留着。';
   if(o.bit===1&&q.visit>GardenTinker.length)return mend(q)?'一圈茶水漫到铜钉前头，一滴也没漏。':'豁口转向陆叔，案边放着两只空茶碗。';
   if(o.bit===1)return home(q)?mend(q)?'两只碗挨着，夕阳照亮了碗沿上那枚铜钉。':'两只碗挨着。陆叔把有缺口的那边转向了自己。':
      carry(q)?'碗底和茶案上的水印一样大。':'两只粗碗中间，空着一圈浅浅的水印。';
   if(o.bit===2)return q.bowl===1?'铜匠的担子还在渡口。要不要绕过去锔一下？':
      mend(q)?'这回他架起了小炉，锔碎瓷的铜钉又打了一排。':'风里有细细的敲打声。有人在渡口锔瓷。';
   return home(q)?'粥快见底了，还有人沿着河堤赶来。':carry(q)?'他把自己的碗给了你，如今用木勺直接尝粥。':
      '一口大锅，旁边有只开了豁的青花碗。'
 }
 function site(o,q){
   return {name:o.name,tea:o.bit,kind:'歇脚',garden:o.garden,px:o.px,py:o.py,
       aliases:['茶','茶摊','歇脚','休息','热粥','补给','子弹','备弹','弹药','补弹','快装','红绳','纸药包','回血','包扎','缺口碗','锔碗',o.who,o.name,o.garden,...(o.bit===1?['米粒','黄狗','田园犬','小狗']:[]),
         ...(o.bit===1&&GardenTinker.settled(q)?['铜匠','背着工具的铜匠','工具袋','找铜匠']:[])],
       invitation:hint(o,q)+'　歇脚补体力和弹药。'}
 }
 function answer(o,q){
   if(o.bit===1&&GardenTinker.here(q))return '陆叔|小宁磕的。那年，他还没这茶案高。你说……锔么？';
   if(o.bit===1&&q.visit>GardenTinker.length)return mend(q)?
      '陆叔|他把缝儿锔严了，没磨那豁口。小宁一摸就知道。':
      '陆叔|多谢你替我转过来。往后小宁回来，还跟从前一样坐那边。';
   if(o.bit===2&&GardenTinker.home(q))return mend(q)?'铜匠|那个豁口，我可没给他磨。老陆让我留着。':
      '铜匠|你把碗一转，他就笑了。留着好。';
   if(o.bit===4&&q.visit>GardenTinker.length)return mend(q)?
      '小宁|缺的那块还在啊？我小时候，老拿舌尖去碰。':
      '小宁|我早学会躲那道口了。我爹还拿我当六岁。';
   if(o.bit===1){
     if(home(q))return mend(q)?'陆叔|你瞧，这一颗铜钉像不像颗小米？他小时候，老爱拿指头拈碗沿上的米。':
       '陆叔|豁子朝我。等他回来，闭着眼喝都碰不着。';
     if(carry(q))return '陆叔|你怀里那声响……我听了十八年，还能认错？'
   }
   if(o.bit===2){
     if(q.bowl===1)return '铜匠|借我瞧瞧，裂纹快到底了。两边各打一个眼儿，一颗铜钉就能扣住。';
     if(mend(q))return '铜匠|再敲一下听听。瓷的声儿短，铜的声儿长。';
     if(q.bowl===3)return q.visit>GardenTinker.ready?'铜匠|小铜钉带了，锤子带了。好，走着。':
        '铜匠|已经送回去了？好，收摊我自己去一趟。'
   }
   if(o.bit===4){
     if(home(q))return mend(q)?'小宁|锔上了？那我爹该舍得盛满一碗了。来，这勺稠的给你。':
       '小宁|他准把豁子转自己那边了。他打我小就这样。';
     if(carry(q))return '小宁|我爹在东石桥。慢走，有空就捎去，别耽误你的事。'
   }
   return o.first
 }
 function offer(o,q,served,crouch=false){
   if(o.bit===2&&GardenTinker.away(q))return served?{act:'talk',order:'看字条',title:'压在茶罐底下'}:
      {act:'drink',order:'自斟',title:'铜匠留了茶和补给'};
   if(o.bit===1&&served&&GardenTinker.here(q)){
      return crouch?{act:'turn',order:'留豁口',title:'让陆叔转过去，起身可锔'}:
         {act:'patch',order:'请他锔',title:'蹲下可留原样'}
   }
   if(!served)return {act:'drink',order:o.bit===4?'喝粥':'喝茶',title:o.name+'　·　歇脚补给'};
   if(o.bit===4&&!q.bowl)return {act:'take',order:'捎碗',title:'带回东石桥'};
   if(o.bit===2&&q.bowl===1)return {act:'fix',order:'锔碗',title:'给裂口钉上铜钉'};
   if(o.bit===1&&carry(q))return {act:'give',order:'放碗',title:'搁在陆叔手边'};
   return {act:'talk',order:'说话',title:o.who}
 }
 function next(o,q,act){
   if(act==='drink'||act==='talk'){
      const n={...q,visited:q.visited|o.bit};
      if(o.bit===2&&q.bowl===3&&!GardenTinker.started(q))n.visit=GardenTinker.ready;
      return n
   }
   if(!(q.visited&o.bit)||offer(o,q,true,act==='turn').act!==act)return null;
   if(act==='patch'||act==='turn')return {...q,bowl:act==='patch'?4:3,visit:GardenTinker.length+.001};
   return {...q,bowl:act==='take'?1:act==='fix'?2:mend(q)?4:3}
 }
 function reply(o,q,act){
   if(act==='patch')return '铜匠|得了。缝儿我锔住了。这一小块，照旧留着。';
   if(act==='turn')return '陆叔|成，听你的。我转过来。小宁坐那头，轮着他的是圆的。';
   if(o.bit===2&&GardenTinker.away(q))return act==='talk'?'顺子|纸上写着，茶自己倒。我去东石桥，一会儿回。':'顺子|好热的茶。他临走还给添了火。';
   if(act==='take')return '小宁|端平些。底下那条小鱼，是我爹画的。';
   if(act==='fix')return '铜匠|不渗了。豁口我磨圆了，拿给陆叔试试。';
   if(act==='give')return mend(q)?'陆叔|小鱼还在。等小宁回来，我给他盛得满满的。':'陆叔|是他那只。还热着呢……好，好。人好着就成。';
   return answer(o,q)
 }
 function provision(q,level,hp,stock,cloth){
   const more=max(0,[20,16,12][level]-stock),band=max(0,[4,3,2][level]-cloth);
   const life=max(hp,level===2?85:100);
   const parts=[(life>hp?'体力 +'+Math.ceil(life-hp):'歇过脚')];
   if(more)parts.push('备弹 +'+more);
   if(band)parts.push('裹伤布 +'+band);
   return {hp:life,stock:stock+more,cloth:cloth+band,rounds:q.rounds+more,tip:parts.join('　·　')}
 }
 // A knotted indigo awning, a traveller's tea stove and a stack of
 // mismatched bowls. These meshes are shared by the three stands except
 // for their lettering and the steam that curls above a near kettle.
 function craft(T,layer,field){
   const mat=(color,more={})=>new T.MeshLambertMaterial({color,...more});
   const ash=mat(0x493127),reed=mat(0xb5824d),pale=mat(0xd9b57a),iron=mat(0x302e27);
   const red=mat(0x963925),teal=mat(0x26565c),rice=mat(0xefe0af),cream=mat(0xf2ead3);
   const blue=mat(0x204970),copper=mat(0xe9a146,{emissive:0x503111}),water=mat(0x946234);
   const coal=mat(0xe46822,{emissive:0xba3c14}),shade=mat(0x261a10,{transparent:true,opacity:.28,depthWrite:false});
   const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,14),round=new T.SphereGeometry(1,14,9);
   const arc=new T.TorusGeometry(1,.061,7,22,PI),loop=new T.TorusGeometry(1,.083,6,21);
   function anchor(g,name,x=0,y=0,z=0){
      const a=new T.Group();a.name=name;a.position.set(x,y,z);g.add(a);return a
   }
   function obj(g,geo,m,x,y,z,w=1,h=w,d=w){
      const u=new T.Mesh(geo,m);
      u.position.set(x,y,z);u.scale.set(w,h,d);
      u.castShadow=u.receiveShadow=true;g.add(u);return u
   }
   const slab=(g,m,...a)=>obj(g,cube,m,...a);
   const pole=(g,m,x,y,z,r,h)=>obj(g,cylinder,m,x,y,z,r,h,r);
   const bead=(g,m,...a)=>obj(g,round,m,...a);
   const ring=(g,m,x,y,z,r)=>{
      const t=obj(g,loop,m,x,y,z,r);t.rotation.x=PI/2;return t
   };
   function line(g,m,p,q,r){
      const a=new T.Vector3(...p),b=new T.Vector3(...q),v=b.clone().sub(a);
      const u=pole(g,m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,v.length());
      u.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
      return u
   }
   const lathe=path=>new T.LatheGeometry(path.map(v=>new T.Vector2(...v)),32);
   const shape=[[.001,.011],[.04,.011],[.046,.024],[.062,.032],[.079,.048],
      [.091,.066],[.097,.085],[.102,.097],[.098,.099],[.091,.095],[.086,.072],[.066,.045],[.04,.029],[0,.028]];
   const china=lathe(shape),flawed=lathe(shape);
   // The rim itself is missing a small triangular piece. It throws
   // the same shadow when the bowl travels to the other table.
   const position=flawed.attributes.position;
   for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if(z>.072&&y>.07)position.setY(i,y-max(0,.025-abs(x)*.84)*min(1,(y-.07)*43))
   }
   position.needsUpdate=true;flawed.computeVertexNormals();
   function bowl(g,x,y,z,flaw=false){
      const u=anchor(g,flaw?'歪尾小鱼 · 豁口碗':'青花碗',x,y,z);
      obj(u,flaw?flawed:china,cream,0,0,0);
      pole(u,blue,0,.008,0,.043,.016);ring(u,blue,0,.068,0,.09);
      // A thumb-painted fish under the clear glaze.
      bead(u,blue,0,.03,0,.022,.002,.009);
      for(const s of [-1,1])bead(u,blue,-.019,.03,s*.004,.009,.002,.003).rotation.y=s*.62;
      const staples=anchor(u,'锔钉');
      if(flaw){
         line(u,ash,[.011,.041,.074],[.002,.072,.093],.0018);
         line(staples,copper,[-.012,.055,.086],[.023,.055,.082],.003);
         for(const a of [-.012,.023])bead(staples,copper,a,.055,.087,.004);
         u.scale.setScalar(1.2)
      }
      const fill=pole(u,water,0,.07,0,.083,.002);fill.visible=false;
      return {g:u,staples,fill}
   }
   function sign(parent,o){
      const paper=document.createElement('canvas');paper.width=192;paper.height=342;
      const c=paper.getContext('2d');
      c.fillStyle='#f7dda2';c.fillRect(0,0,192,342);
      c.strokeStyle='#a44828';c.lineWidth=5;c.strokeRect(7,8,178,323);
      c.strokeStyle='#422b22';c.lineWidth=2;c.strokeRect(15,16,162,307);
      c.fillStyle='#332319';c.textAlign='center';c.font='bold 136px STKaiti,KaiTi,serif';
      c.fillText(o.bit===4?'粥':'茶',96,150);
      c.fillStyle='#9d3c25';c.beginPath();c.arc(96,233,48,0,PI*2);c.fill();
      c.fillStyle='#f9e5b2';c.beginPath();c.arc(96,240,31,0,PI);c.fill();c.fillRect(81,268,30,5);
      c.strokeStyle='#f9e5b2';c.lineWidth=4;
      for(let j=-1;j<2;j++){
         const x=96+j*14;c.beginPath();c.moveTo(x,231);c.bezierCurveTo(x-9,219,x+7,217,x,205);c.stroke()
      }
      const tex=new T.CanvasTexture(paper);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      const banner=anchor(parent,'茶幌',-.98,2.74,.62);
      pole(banner,reed,0,0,0,.018,.745).rotation.z=PI/2;
      const cloth=obj(banner,new T.PlaneGeometry(.528,.945),mat(0xffffff,{map:tex,side:T.DoubleSide,emissive:0x241605}),0,-.493,0);
      for(const k of [-1,1]){
         line(banner,red,[.226*k,-.96,0],[.226*k,-1.091,0],.008);
         pole(banner,red,.226*k,-1.102,0,.024,.104);
      }
      return banner
   }
   function build(o){
      const g=anchor(layer,o.name,o.x,o.y,o.z);g.rotation.y=o.a;
      const man=field.visitor(o.face);g.add(man.g);man.g.visible=true;
      const tent=anchor(g,'蓝布篷');
      const canvas=mat(o.bit===1?0x376367:o.bit===2?0x804b34:0x5e623c,{side:T.DoubleSide});
      // The front edge is just behind the counter. Keep the rider's
      // head and the near camera clear on the way past.
      for(const k of [-1,1]){
         pole(tent,reed,k*.87,1.178,.16,.034,2.89);
         line(tent,reed,[.87*k,.72,.16],[.88*k,2.26,-.47],.021);
         for(const y of [.62,1.26,2.32])pole(tent,ash,k*.87,y,.16,.039,.062)
      }
      line(tent,reed,[-1.09,2.32,-.48],[1.09,2.32,-.48],.035);
      line(tent,reed,[-1.12,2.5,.32],[1.12,2.5,.32],.036);
      for(let i=0;i<2;i++){
         const slab=new T.PlaneGeometry(2.24,.976,12,3),a=slab.attributes.position;
         for(let j=0;j<a.count;j++)a.setZ(j,-.064*(1-a.getX(j)**2*.744)+.009*sin(22*a.getX(j)));
         slab.computeVertexNormals();
         const flap=obj(tent,slab,canvas,0,i?2.399:2.245,i?-.08:-.92);
         flap.rotation.x=-1.773
      }
      for(let i=-4;i<=4;i++){
         slab(tent,i===-4||i===4?pale:canvas,i*.248,2.34,.409,.247,.206,.022);
         bead(tent,canvas,i*.248,2.24,.409,.124,.06,.013)
      }
      line(tent,reed,[-.94,2.45,.17],[-.987,2.74,.619],.023);
      const flag=sign(tent,o);flag.rotation.y=.68;
      const contact=bead(g,shade,0,.018,.38,1.08,.012,.52);contact.castShadow=false;
      for(let i=-1;i<=1;i++)slab(g,i?reed:pale,0,.805,.506+i*.181,1.894,.074,.18);
      for(const k of [-1,1]){
        for(const j of [-1,1])slab(g,ash,k*.739,.33,.505+j*.182,.094,.928,.089);
        slab(g,reed,k*.739,.29,.505,.081,.086,.475)
      }
      slab(g,ash,0,.69,.685,1.75,.153,.04);
      slab(g,reed,0,.28,.505,1.62,.082,.126);
      const soup=o.bit===4;
      const outer=anchor(g,'火盆',soup?.552:.604,.849,soup?.433:.481);
      pole(outer,iron,0,.061,0,.164,.129);ring(outer,copper,0,.117,0,.16);
      pole(outer,coal,0,.133,0,.15,.016);
      const pot=anchor(g,soup?'河堤的大锅':'茶壶',soup?.552:.604,soup?.99:1.101,soup?.433:.481);
      let scoop,spoon,ladle;
      if(soup){
         obj(pot,lathe([[0,0],[.127,0],[.172,.026],[.198,.063],[.214,.197],[.198,.197],[.181,.064],[.114,.019],[0,.019]]),iron,0,0,0);
         ring(pot,iron,0,.192,0,.207);
         for(const s of [-1,1])obj(pot,arc,iron,.209*s,.14,0,.077,.084,.096).rotation.z=-s*PI/2;
         pole(pot,rice,0,.159,0,.194,.006);
         // Individual grains and glints on the surface of the porridge.
         for(let i=0;i<14;i++){
            const r=.177*Math.sqrt((i+.7)/14),a=i*2.4;
            bead(pot,i%3?cream:pale,r*cos(a),.162,r*sin(a),.012,.0027,.004).rotation.y=a
         }
         scoop=anchor(g,'木勺');
         obj(scoop,lathe([[0,-.056],[.042,-.043],[.069,-.016],[.072,.009],[.064,.012],[.053,-.014],[.04,-.03],[0,-.04]]),reed,0,0,0);
         spoon=pole(scoop,rice,0,.004,0,.063,.008);
         ladle=pole(g,reed,0,0,0,.013,.409);
         ladle.name='木勺柄'
      }else{
         bead(pot,iron,0,0,0,.164,.138,.154);ring(pot,copper,0,.069,0,.141);
         pole(pot,iron,0,.129,0,.102,.025);bead(pot,reed,0,.158,0,.034);
         obj(pot,arc,reed,0,.025,0,.183,.258,.172).rotation.y=PI/2;
         line(pot,iron,[-.095,0,0],[-.239,.112,0],.037);
         line(pot,copper,[-.229,.106,0],[-.251,.135,0],.031);
      }
      const cup=bowl(g,-.131,.844,.47);
      const note=o.bit===2?anchor(g,'压在茶罐下的字条',-.436,.846,.44):null;
      if(note){
         const paper=document.createElement('canvas');paper.width=240;paper.height=196;
         const ink=paper.getContext('2d');
         ink.fillStyle='#f4dfa8';ink.fillRect(0,0,240,196);
         ink.fillStyle='#3a281c';ink.textAlign='center';ink.font='bold 44px STKaiti,KaiTi,serif';
         ink.fillText('茶自己倒',120,67);ink.fillText('去東石橋',120,130);
         ink.fillStyle='#ac3f29';ink.fillRect(167,146,31,31);
         const label=new T.CanvasTexture(paper);label.colorSpace=T.SRGBColorSpace;
         // One fold is trapped under the jar. The other leans
         // against it so the writing faces anyone approaching on foot.
         slab(note,cream,0,.006,-.012,.318,.006,.234);
         const flap=obj(note,new T.PlaneGeometry(.318,.259),mat(0xffffff,{map:label,side:T.DoubleSide}),0,.128,.067);
         flap.rotation.x=-.326;
         pole(note,teal,0,.055,-.071,.068,.116);
         pole(note,reed,0,.118,-.071,.072,.022);
         note.visible=false
      }
      if(soup)cup.fill.material=rice;
      const keepsake=bowl(g,-.433,.844,.515,true);
      ring(g,ash,-.433,.846,.515,.056);
      for(let i=0;i<3;i++)bowl(g,-.74,.844+.036*i,.505);
      const supply=anchor(g,'裹布和纸药包',.57,.843,.689);
      for(let j=0;j<6;j++){
         const x=.042*(j%3);
         pole(supply,pale,x,.025+.043*(j>2),0,.021,.131).rotation.x=PI/2
      }
      slab(supply,red,.042,.043,0,.134,.095,.021);
      slab(supply,cream,.193,.031,0,.134,.057,.137);
      const pnt=(x,y,z)=>new T.Vector3(x,y,z);
      const pour=pole(g,soup?rice:water,0,0,0,.007,1);
      const small=anchor(man.g,'铜锤');
      // Put the damaged bowl to the right of the drinking bowl. The copper
      // head lands at the staple in table coordinates on both strikes.
      const mending=anchor(g,'铜匠的垫布',.14,.85,.457);
      if(o.bit===2)slab(mending,teal,0,0,0,.269,.014,.254);
      const angle=-1.15;
      const anvil=pnt(.005,.055,.085).multiplyScalar(1.2).applyAxisAngle(new T.Vector3(0,1,0),angle);
      anvil.add(mending.position);anvil.y+=.008;
      pole(small,reed,0,0,.059,.011,.207).rotation.x=PI/2;
      pole(small,copper,0,0,.154,.024,.104);
      const end=pnt(0,0,0),run=pnt(0,0,0),up=pnt(0,1,0);
      const steam=[];
      for(let j=0;j<5;j++){
         const mist=mat(0xffedc8,{transparent:true,opacity:.16,depthWrite:false});
         const u=bead(g,mist,0,0,0,.061);u.castShadow=false;steam.push(u)
      }
      // Props are in table coordinates. Each visitor has a different build,
      // and his arm solver expects the unscaled local wrist position.
      const local=new T.Matrix4(),grip=pnt(0,0,0);
      function toBody(v){
         return v.applyMatrix4(local.compose(man.g.position,man.g.quaternion,man.g.scale).invert())
      }
      let hand=0,warm=0,shy=0,nail=0,reach=0,slam=0,watch=0,hold=0;
      man.g.position.set(.105,0,.048);
      man.g.userData.storyHold=(k,arm,pole)=>{
         const w=arm.wrist;
         if(k>0){
            w.set(.211+.042*shy,1.017+.38*shy,.254-.158*shy).lerp(grip,hand);
            if(nail){
               // At the bottom of the stroke the hammer face is 52 mm
               // below the handle and 154 mm in front of the gripping hand.
               toBody(end.copy(anvil));end.y+=.052+slam*.132;end.z-=.154;
               w.lerp(end,nail);
               small.position.copy(w);small.rotation.set(-slam*.634,0,0)
            }
         }else{
            w.set(-.237-.086*shy,1.012+.189*shy,.263-.142*shy);
            if(nail)w.lerp(end.set(-.069,.914,.356),nail);
            if(reach)w.lerp(end.set(-.436,.968,.391),reach);
            if(hold){
               const m=keepsake.g.position;
               w.lerp(toBody(end.set(m.x+.096,m.y+.084,m.z-.052)),hold)
            }
         }
         pole.set(.72*k,-.91,-.45)
      };
      const ease=t=>{t=max(0,min(1,t));return t*t*(3-2*t)};
      function animate(q,t,dt,near,fear,turn,chat,job,fill){
         const gone=o.bit===2&&GardenTinker.away(q);
         const packing=o.bit===2&&q.visit<0;
         if(note){
            note.visible=gone||packing&&q.visit>-3;
            note.position.y=.846+(packing?.072*ease((-q.visit-2.51)/.49):0)
         }
         man.g.visible=!gone;
         const u=job?.age||0,what=gone||job?.self?'':job?.act;
         shy+=(Number(fear)-shy)*(1-exp(-dt*(fear?9:3.1)));
         watch+=(turn-watch)*(1-exp(-dt*6.2));
         warm+=(Number(near)-warm)*(1-exp(-dt*3.9));
         const lifting=what==='drink'?ease((u-.29)/.46)*(1-ease((u-1.32)/.43)):0;
         const tilt=what==='drink'?ease((u-.68)/.27)*(1-ease((u-1.13)/.27)):0;
         hand=what==='drink'?ease(u/.29)*(1-ease((u-1.75)/.24)):0;
         nail=what==='fix'?ease(u/.24)*(1-ease((u-1.42)/.26)):0;
         slam=(.5-.5*cos((u-.51)*PI*4))**.64;
         reach=what==='take'||what==='give'?ease(u/.39)*(1-ease((u-.83)/.41)):0;
         if(packing)reach=ease((q.visit+3.54)/.52)*(1-ease((q.visit+2.49)/.54));
         hold=what==='patch'||what==='turn'?ease(u/.23)*(1-ease((u-(what==='patch'?1.4:1))/.254)):0;
         small.visible=nail>.32;
         if(soup){
            // Rise out of the pot before travelling over the rim. Once
            // empty, lift the ladle back above the rim on its way home.
            const lift=what==='drink'?ease((u-.22)/.26)*(1-ease((u-1.61)/.22)):0;
            const cross=what==='drink'?ease((u-.423)/.37)*(1-ease((u-1.287)/.368)):0;
            scoop.position.set(.518-.594*cross,1.139+.208*lift-.123*tilt,.421+.037*cross);
            scoop.rotation.z=1.08*tilt;
            spoon.visible=what!=='drink'||u<1.021||u>1.796;
            grip.set(.31-.089*cross,1.282+.101*lift-.121*tilt,.243);
            // A rigid handle. As the spoon tips, the hand follows the same
            // spot on the handle instead of stretching the wood to reach it.
            run.copy(grip).sub(scoop.position).normalize();
            grip.copy(scoop.position).addScaledVector(run,.317);
            ladle.position.copy(scoop.position).addScaledVector(run,.1585);
            ladle.quaternion.setFromUnitVectors(up,run);
            toBody(grip);
            end.set(-.07,.009,0).applyQuaternion(scoop.quaternion).add(scoop.position)
         }else{
            pot.position.set(.604-.451*lifting,1.101+.158*lifting,.481-.031*lifting);
            pot.rotation.z=.56*tilt;
            toBody(grip.set(0,.278,0).applyQuaternion(pot.quaternion).add(pot.position));
            end.set(-.251,.135,0).applyQuaternion(pot.quaternion).add(pot.position)
         }
         pour.visible=tilt>.47;
         if(pour.visible){
            run.set(-.126,.921,.468).sub(end);
            pour.position.copy(end).addScaledVector(run,.5);
            const radius=(soup?.017:.008)*tilt;
            pour.scale.set(radius,run.length(),radius);pour.quaternion.setFromUnitVectors(up,run.normalize())
         }
         cup.fill.visible=gone||!!job?.self||(what==='drink'?u>.87:fill);
         const lifted=what==='give'&&u>.4||what==='take'&&u<.71;
         keepsake.g.visible=o.bit===4?!q.bowl&&(what!=='take'||lifted):
             o.bit===1?home(q)||lifted:what==='fix'&&u>.24&&u<1.51;
         if(o.bit===2){
            keepsake.g.position.copy(mending.position);
            keepsake.g.position.y+=.008;
            keepsake.g.rotation.y=angle
         }else{
            keepsake.g.position.set(-.433,.844+reach*.09,.515+.101*reach);
            // Old Lu turns the chipped side out for the smith. If
            // asked to leave it alone, he turns it back to himself.
            const shown=o.bit===1&&q.visit>0?ease((q.visit-GardenTinker.length+2.6)/2.6):0;
            const kept=what==='turn'?ease((u-.21)/.81):q.bowl===3&&q.visit>GardenTinker.length?1:0;
            keepsake.g.rotation.y=home(q)?PI*(1-shown*(1-kept)):.19;
            keepsake.g.position.z+=shown*(1-kept)*.067
         }
         keepsake.staples.visible=mend(q)||(what==='fix'||what==='patch')&&u>1.075;
         for(const [i,v] of steam.entries()){
            const f=(t*.64+i/5)%1;
            v.visible=near;
            if(near){
               v.position.set(pot.position.x-.063*f-.027*sin(11*f),pot.position.y+.179+f*.53,pot.position.z+.04*sin(i+8*f));
               v.material.opacity=.105*sin(f*PI);
               v.scale.set(.028+.074*f,.063+.034*f,.048)
            }
         }
         man.pose({time:t,dt,phase:0,speed:0,lower:.071+.245*shy+.085*max(hand,reach,nail,hold),
           look:watch*.56,speak:chat?.5+.23*cos(12*t):0});
         man.head.rotation.x+=.13*(1-warm)+.19*max(hand,reach,nail,hold);
         flag.rotation.y=.69+.148*sin(t*1.426)+.058*sin(t*4.03);
         flag.rotation.x=.075+.083*cos(t*2.41)
      }
      return {g,animate,bowl:keepsake.g}
   }
   return build
 }
 function create(T,layer,nav,streets,field,sound){
   const stops=stands.map(q=>({...q,y:nav.floor(q.x,q.z),model:null}));
   const dist=(o,p)=>hypot(o.x-p.x,o.z-p.z);
   const tinker=GardenTinker.create(T,layer,nav,streets,field);
   let maker,current=null,job=null,served=false,sayFor=0,wait=0,called=false,afraid=false,guest=false;
   function close(leaving=true){
     if(leaving)tinker.close();
     for(const o of stops)if(o.model)o.model.g.visible=false;
     current=job=null;served=called=afraid=guest=false;sayFor=wait=0
   }
   function place(){
     for(const {x,y,z,s,c} of stops)
       streets.place({x:x+s*.265,y:y+.51,z:z+c*.265,s,c,w:.977,d:.548,h:.51})
   }
   function clearFooting(old){
      if(!old.resume||old.moor)return false;
      for(const o of stops){
         const x=old.x-o.x,z=old.z-o.z;
         const a=max(0,abs(x*o.c-z*o.s)-.977),b=max(0,abs(x*o.s+z*o.c-.265)-.548);
         if(a*a+b*b<.28*.28){
            old.x=o.px;old.z=o.py;
            return true
         }
      }
      return false
   }
   function near(p,ride){
      const o=current;
      return o&&dist(o,p)<(ride?4.52:4.21)&&abs(o.y-p.y)<1.26&&nav.line(p.x,p.z,o.x,o.z,.15,p.y)
   }
   function ask(p,ride,q,crouch){
     if(!near(p,ride)||wait>0||job||afraid)return null;
     const action=offer(current,q,served,crouch&&!ride);
     if(ride&&action.act==='patch')action.title='下马蹲下可留原样';
     return {...action,bit:current.bit}
   }
   function start(p,ride,q,crouch){
     const choice=ask(p,ride,q,crouch);if(!choice)return false;
     const act=choice.act,self=choice.bit===2&&GardenTinker.away(q);
     const span=act==='drink'?self?1.24:2.04:act==='fix'||act==='patch'?1.71:act==='talk'?.18:1.27;
     job={act,span,age:0,self};
     sound.play('rustle');return true
   }
   function tick(p,t,dt,q,frame){
      const o=stops.find(a=>dist(a,p)<72);
      if(o!==current){
         close(false);current=o;
         if(o){
            if(!maker)maker=craft(T,layer,field);
            if(!o.model)o.model=maker(o);
            o.model.g.visible=true
         }
      }
      const visit=tinker.tick(p,t,dt,q,frame,job,o?.model?.bowl);
      if(!o)return visit;
      const gone=o.bit===2&&GardenTinker.away(q);
      const d=dist(o,p),nearby=d<9.5&&nav.line(p.x,p.z,o.x,o.z,.14,p.y);
      if(d>8.3)served=false;
      if(d>31)called=false;
      const face=atan2(p.x-o.x,p.z-o.z)-o.a;
      const seen=cos(atan2(o.x-p.x,p.z-o.z)-frame.yaw)>.921;
      const alarm=d<17&&frame.shot||d<10.5&&seen&&frame.aim;
      if(alarm)afraid=true;
      else if(frame.quiet)afraid=false;
      sayFor=max(0,sayFor-dt);wait=max(0,wait-dt);
      let result;
      if(job){
         if(!near(p,frame.ride)||!frame.quiet||alarm||p.speed>.71&&job.age>.28){
            job=null;wait=.36;result={cue:'先赶路，东西还给你留着'}
         }else{
            const {act,span,age}=job;
            job.age+=dt;
            const pan=sin(atan2(o.x-p.x,p.z-o.z)-frame.yaw)*.72;
            const crosses=a=>age<a&&job.age>=a;
            if((act==='fix'||act==='patch')&&(crosses(.51)||crosses(1.01)))sound.play('staple',pan);
            if(act==='drink'&&!job.self&&crosses(.82))sound.play(o.bit===4?'ladle':'teaPour',pan);
            if((act==='give'||act==='turn')&&crosses(1.17)||act==='take'&&crosses(.27)||
               act==='drink'&&crosses(job.self?.53:1.718))
               sound.play('teaBowl',pan);
            if(job.age>=span){
               const value=next(o,q,act);
               if(value){
                  if(act==='drink')served=true;
                  sayFor=4.92;wait=act==='talk'?4.78:1.33;
                  result={value,act,line:reply(o,value,act),bit:o.bit}
               }
               job=null
            }
         }
      }else if(!visit&&!gone&&!called&&nearby&&!afraid&&frame.quiet&&frame.hear&&d>4.13){
         called=true;sayFor=2.46;
         result={line:o.bit===1&&GardenTinker.here(q)?'陆叔|师傅到了。来，你拿个主意。':o.caller}
      }
      if(result?.line){
         guest=o.bit===1&&result.line.startsWith('铜匠|');
         if(guest)tinker.speak()
      }
      o.model.animate(q,t,dt,d<13,afraid,nearby?Math.max(-1,Math.min(1,atan2(sin(face),cos(face)))):sin(t*.61)*.22,!guest&&sayFor>0,job,served);
      return result||visit
   }
   function status(q){
     return {...q,tinker:tinker.status(q),place:current?.bit,served,doing:job?.act,phase:job?job.age/job.span:0,voice:sayFor,
        visible:current?.model?.g.visible||false,offered:current?offer(current,q,served).act:''}
   }
   return {close,place,tick,ask,start,near,status,clearFooting,get busy(){return !!job},get name(){return current?.name},get speaking(){return !!sayFor},
     get title(){return job?({drink:job.self?'取茶歇脚':current.bit===4?'舀一勺热粥':'倒一碗热茶',patch:'陆叔扶稳了碗',turn:'把圆的一面留给小宁',take:'收好豁口碗',fix:'听铜锤落下',give:'轻轻放在案上',talk:job.self?'展开字条':'听他说'})[job.act]:''}}
 }
 function bowlPrint(q,reverse){
   const ink='#153d56',blue='#325b75',glaze='#f1e4c0';
   const line=(d,w=1,c=ink)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
   const shape=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
   const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
   const oval=(x,y,a,b,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'"/>';
   const ring=(x,y,r,w,c=blue)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
   const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
   const pin=mend(q);
   let s=oval(83,119,51,7,'#152e2aa8');
   if(reverse){
      s+=dot(80,70,62,'#10282c80')+dot(80,68,62,glaze)+ring(80,68,57,2.6)+ring(80,68,53,.93)+ring(80,68,45,8,'#ddd5af')+
        ring(80,68,41,1.83)+ring(80,68,39,.6)+dot(80,68,34,'#f8efcd');
      s+=repeat(14,i=>'<g transform="rotate('+i*360/14+' 80 68)">'+shape('M80 21q-6-1-4-5q5-1 4 5M81 21q1-7 6-5q0 4-6 5',blue)+'</g>');
      s+=shape('M59 70Q77 47 101 68Q85 89 59 70L47 77L51 67L47 59Z',blue)+
         shape('M62 71Q78 78 99 68Q82 81 62 71',glaze)+
         shape('M69 61Q71 54 81 51L89 60M70 76L80 85L90 76',ink)+
         line('M89 63Q83 68 90 72M73 63l4 5-4 4M66 65l3 4-3 2',1.2,glaze)+
         dot(93,67,2.6,glaze)+dot(94,67,1.42,ink)+ring(104,59,1.56,1)+ring(109,51,2.6,1)+
         line('M58 90q6-5 15 0t18 0t9 0M71 95q6 4 11 0M58 50q10-6 16-4',1.62,blue)+
         shape('M99 5L99 20L113 12Z','#204135')+line('M100 20L96 28L98 32',.87,'#665345');
      if(pin)s+=line('M93 24L102 27',2.76,'#bb782c')
   }else{
      s+=oval(79,112,29,7,'#9ea995')+
         shape('M52 99v14q28 12 55 0V99Z',glaze)+line('M52 111Q79 122 107 111',2.24,blue)+
         shape('M10 43Q24 101 60 108Q118 124 151 43Z',glaze)+
         shape('M11 47Q60 79 149 44Q120 126 56 106Q32 99 11 47Z','#d9d6b4')+
         shape('M15 49Q50 67 121 54Q120 97 86 108Q37 111 15 49Z',glaze)+
         line('M16 56Q78 83 145 56M20 63Q76 87 140 63',2.6,blue)+
         line('M40 92Q78 109 121 92',2.18,blue)+line('M48 98Q80 111 114 98',1.2,blue);
      s+=repeat(6,i=>'<g transform="translate('+(34+18*i)+' '+(73+8*sin(i*PI/5))+') rotate('+(15-i*6)+')">'+
        shape('M0 12Q-11 4-5 0Q0 4 0 12M1 11Q0-2 6 0Q9 6 1 11',blue)+dot(0,1,1.8,blue)+'</g>');
      s+=oval(80,43,71,17,glaze)+oval(80,43,67,14,blue)+oval(80,43,66,12.5,'#c7c9aa')+
         oval(81,46,55,9.3,'#d4d3b0')+line('M39 38Q72 30 112 37',2,'#f8edc3')+
         shape('M94 55L105 53L115 54L104 67Z','#a2ad92')+
         line('M104 66L99 72L101 83L98 91',1.33,'#68513a');
      if(pin)s+=line('M94 76L106 74',3.83,'#a56229')+line('M94 75L106 73',1.67,'#ffc86c')+dot(94,76,2.31,'#d18c3b')+dot(106,74,2.31,'#d18c3b');
      s+=line('M116 22Q109 18 115 13M131 27Q140 25 142 20M102 21L99 13',1.23,'#dca967')
   }
   return '<svg viewBox="0 0 160 136" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+s+'</svg>'
 }
 function account(q,reverse){
   const heading=reverse?'歪尾鱼':mend(q)?'碗沿一颗铜钉':'豁口碗';
   const line=!reverse&&q.visit>GardenTinker.length?
      mend(q)?'铜匠收了摊，真来了。我说锔吧。陆叔扶着碗，铜匠只锔了裂纹。':
       '铜匠来了。我说，给小宁留着吧。陆叔把碗转过来，拿指头摸了一遍碗沿，笑了。':
      reverse?(home(q)?'送回去才想起，那条鱼尾巴往左歪。爷俩画鱼，都用左手。':'碗底有条青花小鱼，尾巴有点歪。小宁说是他爹画的。'):
      home(q)?mend(q)?'陆叔试着盛满，捧了半天。一滴也没漏。':'陆叔把豁口转向自己，给儿子留了圆的那一边。':
      mend(q)?'碎边磨圆了。拿碗的手一松，铜钉轻轻磕了一下马镫。':
      '小宁在河堤守着粥锅。可以捎给东石桥的陆叔，也可以先去找铜匠。';
   return {heading,line}
 }

 return {bowlPrint,account,stands,blank,valid,carry,home,mend,whereabouts,site,hint,offer,answer,next,reply,provision,create}
})();

