// 每段五景，每景一分钟。地名与取景中心来自园林自带的地点表。
// 文字把观察留给游人，涉及实物去向的考据另见失物录。
const GARDEN_VISITS=[
 ['圆明园','从宫门到后湖',[
  ['圆明园大宫门',70,0,'从南往北，目光顺着石路越过门槛。','先看宫门前的空场，再找两侧树影里的路。'],
  ['正大光明',51,-.26,'大宫门内，过桥、穿二宫门才见正殿。','大殿里有过筵宴、朝会。现在回望两边低一些的配房。'],
  ['前湖',111,.39,'殿顶退到身后。看树影在什么地方让出水面。','对岸露出了屋脊。隔湖不远，沿岸走却要绕好几道弯。'],
  ['九洲清晏',91,.2,'两面临水。先把南面的码头和北面的后湖连起来看。','从高处看，穿院落的路比沿水平展的廊子窄得多。'],
  ['后湖',182,2.96,'回望南边的九洲清晏。第一重屋顶就贴着水。','沿岸看过去。殿宇聚在一起，水从两旁绕过去。']
 ]],
 ['圆明园','水殿和书楼',[
  ['万方安和',53,.54,'后湖之西的水殿，旧称万字房。','从四角看屋脊，找出四条曲折的伸臂。每一面窗外的水景都不同。'],
  ['杏花春馆',57,.15,'把目光放在树梢和檐口之间。','往回找水殿的方向。树、屋和山石把相邻两处隔成了两幅画。'],
  ['上下天光',59,-2.83,'后湖北岸，屋檐压着水面。','绕过屋角。原先叠在一处的几层屋面，如今分开了。'],
  ['水木明瑟',69,-.52,'沿水向北，树梢间能看见几段屋檐。','树影里还有一条路。顺着它，看水从哪里拐了弯。'],
  ['文源阁',52,.54,'圆明园藏《四库全书》的地方。','这座楼和许多书毁于园劫。今天，考古工作仍在辨认它的格局。']
 ]],
 ['圆明园','福海望三山',[
  ['夹镜鸣琴',51,-1.8,'到了福海南岸。把两边的水当作两面镜子看。','留意桥上的小亭。过一座桥，也就穿过了一座亭。'],
  ['福海',206,.24,'端午节，湖上曾有龙舟竞渡。远处那一线树影是蓬岛。','往水心去。树影渐渐分开，能看出岛上的院落了。'],
  ['蓬岛瑶台',92,.14,'水中央的小岛，是这一段的中心。','隔着不同的水面回望，岸上的树梢会落到岛上的屋檐之下。'],
  ['别有洞天',59,-2.38,'东南一隅，湖面缩了进去。','在远处认出开口，再看近处岸线怎样折进小小的院落。'],
  ['方壶胜境',108,.38,'从南向北望。留意岸、台基和屋脊升起的次序。','这里的屋顶层层相叠。把视线从最高处慢慢移回水面。']
 ]],
 ['长春园','西洋楼的水声',[
  ['谐奇趣',76,-.23,'入西洋楼，先留意喷泉和曲折的楼翼。','石面上的弧线和屋顶的轮廓，和方才在湖边看见的有什么不同？'],
  ['黄花阵',73,.31,'别急着看中间的亭子。先从外圈的缺口试着认路。','站在墙边只见一重又一重的墙。升高以后，转弯才显出形状。'],
  ['海晏堂',72,-1.56,'堂前是生肖喷水钟。十二尊兽首人身像分列池边。','今天，马首回到了园内正觉寺。再看池子对面，从哪儿能同时看清两排铜像？'],
  ['大水法',64,.08,'水从高处石龛流下，落入池中。','这是园林模型里的水景。今天的石拱下，已没有当时的水帘。'],
  ['远瀛观',54,.36,'把视线从喷泉抬高，看看背后的楼。','从这里回望，楼、池和观水的地方沿着一根轴线排开。']
 ]],
 ['长春园','书页落在长廊',[
  ['海岳开襟',79,-.24,'先看水心，再看四面的水。','同是建在水上的景物，不妨拿它和万方安和、蓬岛瑶台比一比。'],
  ['含经堂',93,.22,'穿过前庭，向后找第二进院子。','从上面看屋顶之间的空地。那是日光照进廊下的地方。'],
  ['淳化轩',55,-.12,'东西两边回廊原来嵌着一百四十四件刻帖。','想象沿廊读字。1994 年，西侧河池中出土了刻帖残件。'],
  ['思永斋',57,.47,'看院子朝水的一面，也看它背水的一面。','刚才在含经堂见过的整齐轴线，到了这里又让给了湖岸。'],
  ['涵月楼',82,.29,'涵月楼旧址待考。这里借今天的地名认方向。','往得全阁一带看，屋顶旁边就是水。']
 ]],
 ['绮春园','回到宫门',[
  ['会心桥',53,.86,'会心桥一带。旧桥的确切位置尚待核实。','看图中的短桥。桥这头接着弯路，那头是山坡。'],
  ['展诗应律',55,.3,'从这一路的小院里，找出和水相接的缝隙。','地面上的路弯得很急。换到上面看，它只是绕开了一堵墙。'],
  ['天心水面',108,.62,'此处取天心水面一带的水景。旧址仍待核实。','顺着水走，岸上的院墙时近时远。'],
  ['迎晖殿',62,.24,'南面正宫门内的殿宇。','从影壁到殿门，朝房和院墙一重一重围拢来。'],
  ['绮春园宫门',69,-.24,'走到最后一道宫门了。','园里的故事停在一间值房。园外仍有路。']
 ]]
];
// The label on a map of open water is not a subject. Carry the eye
// toward the opposite shore, or along a roof line. All offsets in metres
// on the existing plan. No site, path or building moves.
const GARDEN_SIGHTLINES={
 '前湖':[0,-35,0,-51],
 '后湖':[1,62,3,91],
 '福海':[18,-38,32,-72],
 '涵月楼':[18,12,12,7],
 '天心水面':[0,-12,0,-19],
 '大水法':[0,-4,0,-6,6.6],
 '绮春园宫门':[0,-3,0,-5]
};
function makeAlbumen(world){
 const shade=document.createElement('div'),film=document.createElement('canvas');
 shade.setAttribute('aria-hidden','true');shade.className='oldGardenPrint';
 // Generate a small reusable grain tile once. No animation or flicker.
 document.body.append(shade);
 const css=document.createElement('style');
 css.textContent=`
 .oldGardenPrint{position:fixed;inset:0;pointer-events:none;z-index:3}
 .oldGardenPrint[hidden]{display:none!important}
 #world.oldGardenFrame{filter:grayscale(1) sepia(.82) brightness(.96) contrast(1.11)}
 `;
 document.head.append(css);shade.hidden=true;
 let initialized=false;
 return enabled=>{
   if(enabled&&!initialized){
     film.width=film.height=192;
     const ctx=film.getContext('2d'),pixels=ctx.createImageData(192,192);
     let grain=1860;
     for(let i=0;i<pixels.data.length;i+=4){
       grain=Math.imul(grain,1664525)+1013904223|0;
       const v=grain&256?246:13;
       pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;
       pixels.data[i+3]=grain>>>27
     }
     ctx.putImageData(pixels,0,0);
     const image=film.toDataURL?.()||'';
     shade.style.background='radial-gradient(ellipse at 50% 48%,#ffe2a00a 27%,#67391724 62%,#2912079e 110%),url("'+image+'") repeat';
     initialized=true
   }
   world.classList.toggle('oldGardenFrame',!!enabled);shade.hidden=!enabled
 }
}
function makeGardenWalk(engine,end,photo){
 const {cam,nav,plan,day}=engine;
 const {PI,sin,cos,min,max}=Math;
 const aim=cam.position.clone();
 const sites=GARDEN_VISITS.map(([,,entries])=>entries.map(([name])=>plan.sites.find(p=>p.name===name)));
 const root=document.createElement('section');root.id='gardenVisit';root.hidden=true;
 root.setAttribute('aria-label','三园导览');root.setAttribute('data-story-control','');
 const add=(parent,tag,text,cls='')=>{
   const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.append(n);return n
 };
 const btn=(parent,text,callback)=>{
   const b=add(parent,'button',text);b.type='button';b.onclick=callback;return b
 };
 const rules=document.createElement('style');
 rules.textContent=`
 #gardenVisit{position:fixed;z-index:500;inset:0;color:#fff2d7;display:flex;flex-direction:column;justify-content:space-between;
  font:16px/1.6 "Songti SC",STSong,SimSun,serif;touch-action:none;user-select:none;cursor:grab;
  background:linear-gradient(#0d1f1ed6,transparent 24%,transparent 55%,#0d1919e8)}
 #gardenVisit[data-bare="1"]{background:none}
 #gardenVisit[data-bare="1"] .visitShade{opacity:0!important}
 #gardenVisit[hidden],#gardenVisit [hidden]{display:none!important}
 #gardenVisit button{box-sizing:border-box;font:inherit;letter-spacing:.055em;color:inherit;background:#152722a6;
   border-radius:3px;padding:7px 13px;cursor:pointer;border:1px solid #ffe3ad4d;box-shadow:none;min-height:42px}
 #gardenVisit button:focus-visible,#gardenVisit button:hover{outline:2px solid #f2da98;outline-offset:2px}
 #gardenVisit button[aria-pressed=true]{background:#e7d3a9;color:#26302a}
 #gardenVisit header,#gardenVisit footer{display:flex;gap:.6em;align-items:center;padding:max(16px,env(safe-area-inset-top)) 4vw}
 #gardenVisit header strong{margin-right:auto;font-weight:400;letter-spacing:.17em;font-size:clamp(15px,1.8vw,24px)}
 #gardenVisit footer{flex-wrap:wrap;justify-content:center;padding-top:.8em;padding-bottom:max(18px,env(safe-area-inset-bottom))}
 #gardenVisit article{align-self:center;width:min(88vw,780px);text-align:center;letter-spacing:.08em;text-shadow:1px 2px 5px #000,0 0 22px #06110b}
 #gardenVisit article h2{line-height:1.3;font-weight:400;font-size:clamp(24px,3vw,39px);color:inherit;letter-spacing:.16em;margin:.15em 0}
 #gardenVisit article p{font-size:clamp(16px,1.5vw,23px);margin:.45em auto 0;text-wrap:balance}
 #gardenVisit small{color:#f6d898;letter-spacing:.09em;font:14px/1.5 "Songti SC",serif}
 #gardenVisit progress{display:block;width:min(66vw,440px);margin:.7em auto 0;height:3px;border:none;accent-color:#e5bb7f}
 #gardenVisit .sheet{position:absolute;inset:0;background:#0f1c19ed;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;
   display:grid;place-items:center;cursor:auto;padding:4vh 6vw}
 #gardenVisit .index{width:min(85vw,680px)}
 #gardenVisit .index h2{font:32px/1.52 "Songti SC",serif;letter-spacing:.15em;margin:0 0 .33em}
 #gardenVisit .index nav{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:1.1em 0}
 #gardenVisit .index nav button{line-height:1.5;text-align:left;font-size:18px;background:#41534942;border-color:#f7d59152;padding:13px 18px}
 #gardenVisit .index nav small{display:block;margin-bottom:4px}
 #gardenVisit .index .home{display:flex;justify-content:space-between;gap:1em}
 #gardenVisit .visitShade{position:absolute;inset:0;pointer-events:none;background:#13211d}
 @media(max-width:580px){#gardenVisit header,#gardenVisit footer{gap:5px;padding-inline:8px}
  #gardenVisit button{padding:6px 8px;font-size:14px}
  #gardenVisit .index nav button{padding:10px;font-size:16px}
  #gardenVisit header strong{font-size:14px;letter-spacing:.04em;line-height:1.32;max-width:8em}
  #gardenVisit header button{flex-shrink:0}
  #gardenVisit footer button{padding-inline:6px}
  #gardenVisit .index nav small{font-size:12px}
  #gardenVisit .index nav{gap:7px}}
 @media(max-height:480px){#gardenVisit article p{margin:0;font-size:15px}#gardenVisit article h2{font-size:22px}
  #gardenVisit header,#gardenVisit footer{padding-block:7px}}
 `;
 document.head.append(rules);document.body.append(root);
 const fade=add(root,'div','','visitShade'),head=add(root,'header',''),label=add(head,'strong','');
 const hide=btn(head,'隐字',()=>frame(true));
 hide.title='收起字，停在这一景。轻点画面或按 H 恢复。';
 hide.setAttribute('aria-keyshortcuts','H');
 btn(head,'选段',()=>list());
 btn(head,'回首页',end);
 const tray=add(root,'div',''),article=add(tray,'article','');
 tray.style.display='flex';tray.style.flexDirection='column';
 const where=add(article,'small',''),name=add(article,'h2',''),note=add(article,'p','');
 note.setAttribute('aria-live','polite');
 const progress=add(article,'progress','');progress.max=300;progress.setAttribute('aria-label','本段进度');
 const bottom=add(tray,'footer','');
 btn(bottom,'上一景',()=>skip(-1));
 const button=btn(bottom,'停一停',()=>toggle());
 btn(bottom,'下一景',()=>skip(1));
 const film=btn(bottom,'1860 照片',()=>film.setAttribute('aria-pressed',String(photo())));
 const menu=add(root,'div','','sheet'),page=add(menu,'div','','index');
 add(page,'h2','游园');
 const guide='每段五景，约五分钟。各景依图复原，位置与形制有推定。拖动环视，按 H 隐字，轻点画面恢复。空格停留，左右键换景。';
 const summary=add(page,'small',guide);
 const listNode=add(page,'nav','');listNode.setAttribute('aria-label','按殿宇选择');
 const volumesList=GARDEN_VISITS.map(([garden,title],i)=>{
    const b=btn(listNode,'',()=>choose(i));
    add(b,'small','第'+('一二三四五六'[i])+'段　'+garden);add(b,'span',title);return b
 });
 const home=add(page,'div','','home');
 const proceed=btn(home,'接着看',()=>show());
 btn(home,'回首页',end);
 let section=-1,stop=0,elapsed=0,still=false,open=false,sweep=0,raise=0,drag=null,oldDay=0;
 let bare=false,distance=0;
 function frame(on){
   bare=on;root.dataset.bare=on?'1':'0';
   root.setAttribute('aria-label',on?'正在赏景。轻点或按 H 恢复题字。':'三园导览');
   head.hidden=tray.hidden=on;
   if(!open&&!root.hidden){
     root.focus({preventScroll:true});tick(0)
   }
 }
 function list(){
   if(bare)frame(false);
   drag=null;menu.hidden=false;head.hidden=tray.hidden=true;open=true;
   proceed.hidden=section===-1;
   summary.textContent=section!==-1&&elapsed>=60?'这一段看完了。可重游各景，或另选一段。':guide;
   if(elapsed>=60)proceed.hidden=true;
   volumesList[max(0,section)].focus({preventScroll:true})
 }
 function show(){
   menu.hidden=true;open=false;head.hidden=tray.hidden=false;
   root.tabIndex=-1;root.focus({preventScroll:true});tick(0)
 }
 function choose(i,n=0){
   if(!GARDEN_VISITS[i]||root.hidden||!sites[i][n])return;
   if(bare)frame(false);
   drag=null;section=i;stop=n;sweep=raise=elapsed=0;still=false;
   const phase=[0,3,1,0,3,1][section];
   if(day.id!==phase){day.set(phase);engine.pool.reset()}
   const [garden,title,group]=GARDEN_VISITS[i];
   label.textContent=title;name.textContent=group[n][0];where.textContent=garden+'　／　第 '+(n+1)+' 景　共五景';
   button.textContent='停一停';show();engine.renderer.shadowMap.needsUpdate=true
 }
 function begin(i,enabled){
   oldDay=day.id;root.hidden=false;section=-1;elapsed=0;
   film.setAttribute('aria-pressed',String(!!enabled));
   if(Number.isInteger(i)&&sites[i]?.[0])choose(i);else list()
 }
 function close(){
   if(bare)frame(false);
   if(root.hidden)return;
   drag=null;section=-1;open=false;root.hidden=true;fade.style.opacity=0;
   if(day.id!==oldDay){day.set(oldDay);engine.pool.reset()}
 }
 function toggle(){
    if(!open){still=!still;button.textContent=still?'继续':'停一停'}
 }
 function skip(dir){
   if(open)return;
   const i=stop+dir;
   if(i<0||i>4){list();return}
   choose(section,i)
 }
 function key(k){
   if(bare){
     if(k==='KeyP')film.click();
     if(['Escape','KeyH','Enter','Space'].includes(k))frame(false);
     return
   }
   if(k==='Escape'){if(open&&section>=0&&elapsed<60)show();else end();return}
   if(open){if(/^Digit[1-6]$/.test(k))choose(+k.slice(5)-1);return}
   if(k==='KeyH')frame(true);
   if(k==='KeyM')list();
   if(k==='ArrowLeft'||k==='KeyA')skip(-1);
   if(k==='ArrowRight'||k==='KeyD')skip(1);
   if(k==='Space')toggle();
   if(k==='KeyP')film.click()
 }
 root.onpointerdown=e=>{
   if(open||e.target.closest('button'))return;
   if(drag)return;
   distance=0;drag=[e.pointerId,e.clientX,e.clientY];root.setPointerCapture?.(e.pointerId)
 };
 root.onpointerup=e=>{
   if(!drag||drag[0]!==e.pointerId)return;
   drag=null;
   if(bare&&distance<7)frame(false)
 };
 root.onpointercancel=root.onlostpointercapture=e=>{if(drag?.[0]===e.pointerId)drag=null};
 root.onpointermove=e=>{
    if(!drag||drag[0]!==e.pointerId||open)return;
    distance+=Math.hypot(drag[1]-e.clientX,drag[2]-e.clientY);
    sweep+=(drag[1]-e.clientX)*.007;raise=min(.5,max(-.24,raise+(e.clientY-drag[2])*.003));
    drag=[e.pointerId,e.clientX,e.clientY]
 };
 function tick(dt){
   if(open||root.hidden)return;
   if(!still&&!drag&&!bare)elapsed+=dt;
   if(elapsed>=60-1e-7){elapsed=60;progress.value=(stop+1)*60;skip(1);return}
   const site=sites[section][stop],[,r,theta,opening,close]=GARDEN_VISITS[section][2][stop];
   const phase=elapsed/60,angle=theta+sweep+(phase-.5)*1.21;
   const narrow=min(1,max(0,(.89-cam.aspect)/.42));
   const dist=(1.09-.31*sin(phase*PI))*r*(1+narrow*(r<85?.68:.35));
   const up=dist*(.62+phase*.26+raise),floor=nav.floor(site.px,site.py);
   const lineOfSight=GARDEN_SIGHTLINES[site.name],t=phase*phase*(3-2*phase);
   aim.set(site.px,floor+(lineOfSight?.[4]||4.1),site.py);
   if(lineOfSight){
     const [x,z,u,v]=lineOfSight;
     aim.x+=x+(u-x)*t;aim.z+=z+(v-z)*t
   }
   const x=aim.x+sin(angle)*dist,z=aim.z+cos(angle)*dist;
   cam.position.set(x,max(nav.floor(x,z)+22,floor+up),z);cam.lookAt(aim);
   cam.zoom=1;cam.fov=43+max(0,1.16-cam.aspect)*26;cam.updateProjectionMatrix();cam.updateMatrixWorld();
   const line=elapsed<29?opening:close;
   if(note.textContent!==line)note.textContent=line;
   progress.value=stop*60+elapsed;
   fade.style.opacity=still||drag||bare?0:max(0,1-min(elapsed,60-elapsed)/.88)
 }
 return {begin,close,tick,key,choose,
   status(){return {section,stop,bare,aim:aim.toArray(),title:name.textContent,elapsed,still,menu:open,article:note.textContent}}
 }
}
