function makePreferences(key){
 const defaults={difficulty:1,slowAim:1,steadyAim:1,followShot:3,gunHints:1,handLayout:0,wideSight:1,toggle:0,subtitles:0,captions:0,flash:1,narration:0,inner:1,sensitivity:1,bob:1,aid:0,assist:0,line:0,access:0,mini:0,fx:1,sound:1,ring:1,photo:0,pace:1,vis:1};
 const values={...defaults};
 // Low and Standard have different default aim aids. Remember a manual
 // choice for each. Hard hides route aids until the rider switches back.
 const assistance=[1,0],routes=['aid','mini','line'],remembered=[0,0,0];
 const cfg={
   difficulty:['交战强度','低','标准','险境'],
   slowAim:['瞄准与补射放慢时间','关','推荐','仅屏息时','举枪时'],
   steadyAim:['稳枪微调','关','推荐','仅按屏息时','每次举枪'],
   wideSight:['竖屏举枪','直接放大','屏息再放大'],
   followShot:['空膛再开火','原枪装填','按住补射','再瞄也补射','连点也补射'],
   gunHints:['换枪与装填提示','准星下方','留出视野'],
   handLayout:['触屏随身动作','练枪时收起','开场收起','全部展开'],
   toggle:['持续动作','按住','点按切换'],subtitles:['字幕字号','标准','大','特大'],captions:['声音字幕','关','开'],
   flash:['枪火与受伤闪光','关','开'],sensitivity:['转向灵敏度','低','标准','高'],bob:['镜头晃动','关','开'],aid:['敌军标记','关','开'],assist:['无障碍 · 轻微吸附','关','开'],
   access:['无障碍 · 安全路段自动行进','关','开'],line:['引路金线','关','开'],mini:['小地图','关','开'],
   inner:['顺子的心里话','关','开'],narration:['本机朗读对白','关','开'],sound:['环境与战斗音','关','开'],ring:['紧张时耳鸣与耳闷','关','开'],photo:['1860 照片 · 蛋白印相','关','开'],vis:['画面精度','低配 · 流畅','自动','精细'],fx:['开火镜头后坐','低','标准']
 };
 try{
   const data=JSON.parse(localStorage.getItem(key));
   if(data){
     for(const k in defaults)if(Number.isInteger(data[k])&&data[k]>=0&&cfg[k]?.[data[k]+1])values[k]=data[k];
     // Before the redesign there was no independent aim preference.
     if(values.difficulty===0&&data.assist===undefined)values.assist=1;
     for(const [name,list] of [['aim',assistance],['road',remembered]]){
        const saved=data.comfort?.[name];
        if(Array.isArray(saved)&&saved.length===list.length&&saved.every(x=>x===0||x===1))
          list.splice(0,list.length,...saved)
     }
   }
 }catch{}
 if(values.difficulty===2)values.assist=values.aid=values.mini=values.line=0;
 function keep(){
    if(values.difficulty!==2){
       assistance[values.difficulty]=values.assist;
       routes.forEach((name,j)=>{remembered[j]=values[name]})
    }
 }
 function save(){
    keep();
    try{localStorage.setItem(key,JSON.stringify({...values,comfort:{aim:assistance,road:remembered}}))}catch{}
 }
 function chooseDifficulty(n){
    if(!Number.isInteger(n)||n<0||n>2||n===values.difficulty)return false;
    keep();
    values.difficulty=n;
    values.assist=assistance[n]??0;
    routes.forEach((name,j)=>{values[name]=n===2?0:remembered[j]});
    save();
    return true
 }
 function aimFor(n){return n===values.difficulty?values.assist:assistance[n]??0}
 const vm=window.speechSynthesis;
 const list=()=>vm?.getVoices?.().filter(x=>x.localService&&/^(zh[-_]CN|cmn)/i.test(x.lang))||[];
 let readingQuestion=null;
 function quietQuestion(){
   if(!readingQuestion)return;
   readingQuestion=null;
   if(vm&&(vm.speaking||vm.pending))vm.cancel()
 }
 // Preserve the recorded scenes. Only the new, unvoiced exchanges
 // on the road use the local reader when the player has enabled it.
 function ask(words){read('咸丰|'+words,false,true)}
 function read(text,inward=false,question=false){
   if(!values.narration||!text||document.hidden||!window.SpeechSynthesisUtterance)return;
   if(inward&&(!values.inner||vm?.speaking||vm?.pending))return;
   const [name,words]=text.split('|');
   if(!words||name==='咸丰'&&!question)return;
   const choices=list();if(!choices.length)return;
   const v=new SpeechSynthesisUtterance(words);
   const older=question||['梁守义','周砚白','安师父','老魏','孙师傅','沈槐','罗平'].includes(name);
   const voice=choices.find(x=>new RegExp(older?'Grandpa|爷爷|Reed|Li-mu':'Rocko|Eddy|Tingting','i').test(x.name))||choices[0];
   v.voice=voice;v.lang=voice.lang;v.rate=older?.91:1;v.pitch=older?.87:name==='小石头'?1.14:.99;v.volume=inward?.46:.84;
   readingQuestion=null;
   if(vm.speaking||vm.pending)vm.cancel();
   if(question){
     readingQuestion=v;
     v.onend=v.onerror=()=>{if(readingQuestion===v)readingQuestion=null}
   }
   vm.speak(v)
 }
 function stop(){readingQuestion=null;if(values.narration&&vm&&(vm.speaking||vm.pending))vm.cancel()}
 function options(parent,onChange){
   const buttons=new Map(),restricted=new Set(['assist','mini','aid','line','slowAim','steadyAim','followShot']);
   function refresh(name){
      const button=buttons.get(name);
      if(!button)return;
      button.disabled=values.difficulty===2&&restricted.has(name);
      // The hard rule changes availability, not how the player set
      // either of the two independent steadiness controls.
      const row=cfg[name],value=row[1+(button.disabled?0:values[name])];
      button.textContent=value+'  ›';
      button.setAttribute('aria-label',row[0]+'，'+value)
   }
   const note=(text,cls='')=>{const el=document.createElement('p');el.textContent=text;el.className=cls;parent.append(el);return el};
   for(const [k,[label,...states]] of Object.entries(cfg)){
     if(k==='narration'&&!list().length)continue;
     const p=note(label,'riderOpt');const b=document.createElement('button');p.append(b);b.type='button';
     b.setAttribute('data-story-control','');b.dataset.rule=k;buttons.set(k,b);refresh(k);
     b.onclick=()=>{
       if(b.disabled)return;
       const n=(values[k]+1)%states.length;
       if(k==='difficulty'){
          chooseDifficulty(n);
          for(const name of restricted)refresh(name)
       }else{values[k]=n;save()}
       refresh(k);onChange(k,n);
       if(k==='narration'){if(n)read('顺子|我叫陈长生。');else quietQuestion()}
     }
   }
   note('触屏随身动作　·　再闯宫门时，点「更多」找低头、投瓷片、马嘶和留马。选「开场收起」，战役和散骑也能这样用。拾枪、裹伤等眼前的动作一直在外面。','source');
   note('点按切换时，点一下保持，再点一下松开。可逐个按下几处，暂停会全松开。摇杆松手停，开枪和答话仍只点一下。','source');
   note('低配减少远烟、倒影和阴影。行殿陈设随首次入殿的画质载入，刷新后可重选。','source');
   note('选「低」，停步收枪，哨兵会挪开眼。歇一阵能慢慢养伤。标准和险境要用布条，先躲开枪口。','source');
   note('险境里，长枪一响就可能引来追兵。布条少，放过烟得多等一阵。蹲着走，绕开灯下。','source');
   note('瞄准与补射放慢时间　·　选「推荐」，站稳瞄住正要开火的守兵，时间会慢下来。近处放下瞄准，对准人再点一枪，拔短铳的那一瞬也会放慢。险境和演武场关闭。','source');
   note('稳枪微调　·　停下脚步，瞄到衣襟旁，松开转向。推荐模式下，键鼠按住 F，触屏或低强度举枪即可。枪会往看得清的衣襟靠一点。演武场与险境关闭。','source');
   note('连点也补射　·　步行近战，放下瞄准，对上刚开枪的人。看见「补射」再点一次。金线跟着他装药的手缩短，压下弹丸就收起。按住只打一枪。想留弹，直接装填。','source');
   note('F 屏息稳手。轻微吸附只在三十米、三度以内放宽准星。险境关闭吸附。','source');
   if(!list().length)note('未检测到设备自带的普通话语音，人物对白以字幕呈现。','source')
 }
 list();
 return {values,read,stop,ask,quietQuestion,options,chooseDifficulty,aimFor,togglePhoto(){
    values.photo=1-values.photo;
    save()
    return !!values.photo
 }}
}

// A tap can hold an action, never a choice or a shot. Keep the latch
// separate from physical contacts (keyup, pointer capture and stick).
function makeGardenHolds(options,release){
 const held=new Set();
 const motion=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
 const field=new Set(['Aim','KeyF','KeyH','KeyQ','KeyY','KeyL','KeyE','KeyU']);
 const lower=new Set(['KeyC','ControlLeft','ControlRight']);
 function accepts(code,m,bowing){
   if(!m)return field.has(code)||motion.has(code)||bowing&&lower.has(code);
   if(m.kind==='bank'||code.startsWith('Digit'))return false;
   if(m.silent)return ['KeyE','KeyW','KeyD','KeyL','Fire'].includes(code);
   if(m.kind==='flank'&&m.phase==='protect'&&['KeyL','KeyE','KeyC','KeyD','KeyA'].includes(code))return true;
   if(code==='Fire'||m.phase==='question'||m.phase==='way'||m.phase==='weigh')return false;
   if((m.phase==='hull'||m.phase==='mud')&&(code==='KeyA'||code==='KeyD'))return false;
   // The first input of a new gesture can arrive before its label
   // has painted. Wait for that first tick before pruning old keys.
   return (m.age===0||m.keys.some(([k])=>k===code))&&
     (field.has(code)||motion.has(code)||lower.has(code))
 }
 function drop(k){if(held.delete(k))release(k)}
 function clear(){for(const k of held)drop(k)}
 function down(code,m,bowing,analog,skip){
   if(!options.toggle||analog||skip||!accepts(code,m,bowing))return true;
   if(!m||m.kind==='murmur'||m.kind==='knock'||m.kind==='flank'){
     const opposite={KeyW:'KeyS',KeyS:'KeyW',KeyA:'KeyD',KeyD:'KeyA',ArrowLeft:'ArrowRight',ArrowRight:'ArrowLeft',ArrowUp:'ArrowDown',ArrowDown:'ArrowUp'};
     drop(opposite[code])
   }
   held.add(code);return true
 }
 function scene(m){
   // A task can change the meaning of a key while it is still held.
   // Keep explicit releases such as breathing out and lifting the latch.
   // A tap on 抓稳 must not turn the next 护 button off, and the
   // previous direction cannot answer the next gun or turn the horse.
   if(m.kind==='flank'&&(m.braced||m.cuePhase!==m.phase||m.cuePart!==m.part))clear();
   for(const k of held)if(!accepts(k,m,false))drop(k);
   // In tap mode a player can choose the side by ear, without having
   // to catch a half-second window with a second, precisely timed tap.
   if(m.kind==='knock'&&(m.aligned||Math.abs(m.direction)>.998)||
      m.kind==='murmur'&&(Math.abs(m.turn)>.998||m.close&&Math.abs(m.drift)<.108)){
     drop('KeyA');drop('KeyD')
   }
 }
 return {down,drop,clear,scene,has:k=>held.has(k),get keys(){return [...held]}}
}

// On a trackpad the two mouse buttons often cannot be held together.
// Keep the keyboard and pointer contacts independent. The game still
// receives exactly one trigger-down, followed by the last release.
function makeGardenKeySight(){
 const contact={Aim:0,Fire:0};
 const motion=new Map([
    ['ArrowUp',[0,-1]],['ArrowDown',[0,1]],['ArrowLeft',[-1,0]],['ArrowRight',[1,0]]
 ]);
 const arrows=new Set(),released=new Set();
 let sight=false,h=0,v=0;
 function button(code,down,key){
    const mask=key?1:2,old=contact[code];
    contact[code]=down?old|mask:old&~mask;
    return down?!old:!contact[code]
 }
 function drop(){
    sight=false;h=v=0;
    for(const a of arrows)released.add(a);
    arrows.clear();
    // Keep ownership of held arrows through key-up. Never feed an
    // already held pitch key to the walking or riding controller.
 }
 function clear(){
    drop();contact.Fire=contact.Aim=0;released.clear()
 }
 function steer(code,down,ready,look){
    if(!motion.has(code))return false;
    if(!down)return released.delete(code)||arrows.delete(code);
    if(!sight||!ready)return false;
    if(arrows.has(code))return true;
    arrows.add(code);
    const [x,y]=motion.get(code);
    if(x)h=0;else v=0;
    // A down/up between successive frames gives the same single
    // sight notch on a slow display as on a fast one.
    look(2.4*x,2.15*y,'keys');
    return true
 }
 function speed(time){
    const r=Math.min(1,Math.max(0,(time-.113)/.44));
    return .157+2.71*r*r*(3-2*r)
 }
 function tick(dt,ready,look){
    if(!sight||!ready||!arrows.size){h=v=0;return}
    let x=0,y=0;
    for(const a of arrows){
       const d=motion.get(a);x+=d[0];y+=d[1]
    }
    const u=h,f=v;
    h=x?h+dt:0;v=y?v+dt:0;
    const dx=x*speed((u+h)*.5)*Math.max(0,h-Math.max(.084,u));
    const dy=y*speed((f+v)*.5)*Math.max(0,v-Math.max(.084,f))*.72;
    if(dx||dy)look(dx/.00255,dy/.00226,'keys')
 }
 return {button,steer,tick,clear,drop,raise(){sight=true},get active(){return sight}}
}
