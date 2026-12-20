// One portable campaign slot. The local backup and preferences stay on this device.
function makeCampaignTransfer({events,chapters,read,accept}){
  const game='圆明三园·最后一骑',version=4,maxSize=8192;
  const fields=['index','found','elapsed','kills','saved','loot','safe','marks','ride','weapon','streak','chapterTime','completed','leg'];
  const envelope=['game','version','chapter','best','slot'];
  const fail=message=>{throw new Error(message)};
  const isRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const exact=(obj,keys)=>isRecord(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
  const number=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
  const integer=(x,min,max)=>Number.isSafeInteger(x)&&number(x,min,max);
  const clean=data=>({...Object.fromEntries(fields.map(k=>[k,data[k]])),...(data.advantage===1?{advantage:1}:{})});
  // 进度上限：到当前任务为止最多能击退多少人、查过多少处。
  function limits(index,leg,completed){
    let marks=0,kills=0;
    // The saved index is the next objective. A completed run retains the last index.
    for(let i=0;i<index+Number(completed);i++){
      const t=events[i];
      kills+=Math.max((t.legacyKills||0)+(t.entry?.count||0),(t.count||0)*Math.max(1,t.waves||0)+(t.entry?.count||0), (t.count||0)*(t.priorWaves||0));
      if(t.obj==='trace'||t.obj==='dispatch')marks++;
    }
    if(events[index]?.entry&&!leg)kills+=events[index].entry.count;
    return {kills,marks};
  }
  // 第 3 版存档按 283 个任务点编号，即台本编号 id。改为指向保留下来的同一处或其后最近的一处，
  // 统计按新路线的上限截取。
  function migrate(s){
    if(!isRecord(s)||!Number.isSafeInteger(s.index)||s.index<0||s.index>282)return s;
    let n=s.completed?events.length-1:events.findIndex(e=>e.id>=s.index);
    if(n<0)n=events.length-1;
    const e=events[n],leg=e.entry?(e.id===s.index&&!s.completed?(s.leg?1:0):1):0;
    const cap=limits(n,leg,!!s.completed),copy={...s,index:n,leg};
    if(Number.isSafeInteger(s.kills))copy.kills=Math.min(s.kills,cap.kills);
    if(Number.isSafeInteger(s.marks))copy.marks=Math.min(s.marks,cap.marks);
    if(Number.isSafeInteger(s.streak)&&Number.isSafeInteger(copy.kills))copy.streak=Math.min(s.streak,copy.kills);
    return copy;
  }

  function check(file){
    if(!isRecord(file)||file.game!==game)fail('请选择《最后一骑》导出的战役存档。');
    if(file.version===2&&isRecord(file.slot)&&!Object.hasOwn(file.slot,'leg')){
      // Old saves refer to the next main objective, before its new approach.
      // 第 2 版没有前哨进度，读入时从该任务的前哨起步。
      file={...file,version:3,slot:{...file.slot,leg:1}}
    }
    if(file.version===3&&isRecord(file.slot)){
      const slot=migrate(file.slot),arc=events[slot.index]?.arc;
      file={...file,version,slot,chapter:arc+1,best:Number.isSafeInteger(file.best)?Math.max(file.best,arc):file.best};
    }
    if(file.version!==version)fail('存档版本不兼容，请使用相同版本的游戏。');
    const withAdvantage=isRecord(file.slot)&&file.slot.advantage===1;
    if(!exact(file,envelope)||!exact(file.slot,withAdvantage?[...fields,'advantage']:fields))fail('存档字段缺失或包含多余项目，无法读取。');
    const {slot:s,best,chapter}=file;
    if(!integer(s.index,0,events.length-1))fail('存档的任务编号无效。');
    const e=events[s.index],arc=e.arc,c=chapters[arc];
    if(!integer(s.leg,0,1)||s.leg&&!e.entry)fail('当前任务没有此前哨。');
    if(!c||chapter!==arc+1||s.index<c.first||s.index>=c.limit||!integer(best,arc,chapters.length-1))
      fail('任务与章节不符，或已解锁章节超出范围。');
    if(typeof s.completed!=='boolean'||s.completed&&s.index!==events.length-1)
      fail('通关状态与任务进度不符。');
    if(!number(s.elapsed,0,365*86400)||!number(s.chapterTime,0,s.elapsed+.001))
      fail('存档中的战役用时无效。');
    if(typeof s.ride!=='boolean'||!['rifle','pistol'].includes(s.weapon)||!number(s.safe,0,100))
      fail('存档中的骑乘、武器或护驾状态无效。');
    if(!integer(s.found,0,63)||s.saved!==0||s.loot!==0)fail('这份记录属于旧版战役。');
    const {marks,kills}=limits(s.index,s.leg,s.completed);
    if(!integer(s.kills,0,kills)||!integer(s.streak,0,s.kills)||!integer(s.marks,0,marks))
      fail('战役统计超出了当前任务的范围。');
    return {slot:clean(s),best};
  }
  function encode(){
    const {slot,best}=read();
    if(!slot)fail('还没有可导出的进度，请先开始战役。');
    const copy=clean(slot);
    if(!Object.hasOwn(slot,'found'))copy.found=0;
    const data={game,version,chapter:events[copy.index]?.arc+1,best,slot:copy};
    check(data);
    return JSON.stringify(data,null,2);
  }
  function decode(text){
    if(typeof text!=='string'||!text.length||text.length>maxSize)fail('存档为空或过大，请选择游戏导出的 JSON 文件。');
    let data;
    try{data=JSON.parse(text.replace(/^\uFEFF/,''))}
    catch{fail('无法解析存档，请检查文件是否完整。')}
    return check(data);
  }
  const pad=n=>String(n).padStart(2,'0');
  function description(s){
    const e=s.leg?events[s.index].entry:events[s.index],sec=Math.floor(s.elapsed);
    return '第 '+(e.arc+1)+' 章　'+chapters[e.arc].name+'\n'+
      (s.completed?'已通关　·　可重看尾声':e.name+'　·　'+e.caption)+'\n'+
      '累计用时　'+[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(pad).join('∶');
  }
  function mount(parent){
    const add=(p,tag,text='',cls='')=>{
      const el=document.createElement(tag);el.textContent=text;el.className=cls;p.append(el);return el
    };
    const button=(row,id,text,run)=>{
      const b=add(row,'button',text);b.type='button';b.id=id;b.setAttribute('data-story-control','');
      b.addEventListener('click',run);return b
    };
    const panel=add(parent,'section');
    add(panel,'h4','转移战役进度','history-title');
    add(panel,'p','换浏览器或网址时，在这里导出并读取同一份进度。文件只含当前存档和已解锁章节。','source');
    const row=add(panel,'p','','riderOpt');
    row.style.flexWrap='wrap';
    const input=add(panel,'input');input.type='file';input.hidden=true;input.accept='.json,application/json';input.id='stChooseSave';
    const status=add(panel,'p','','detail');status.setAttribute('role','status');
    const preview=add(panel,'section');preview.hidden=true;preview.id='stSavePreview';
    let request=0;
    function clear(){
      request++;preview.hidden=true;preview.replaceChildren();status.textContent='';
    }
    function download(){
      clear();
      let text;
      try{text=encode()}catch(err){status.textContent=err.message;return}
      const a=document.createElement('a');
      let url;
      try{
        const data=JSON.parse(text);
        url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
        a.href=url;a.download=game+'-第'+pad(data.chapter)+'章-'+(data.slot.completed?'已通关':'进度'+(data.slot.index+1))+'.json';
        a.hidden=true;panel.append(a);a.click();
        status.textContent='已请求下载，请在浏览器中确认文件已保存。';
      }catch{status.textContent='无法启动下载，请允许浏览器保存文件。'}
      finally{a.remove();if(url)setTimeout(()=>URL.revokeObjectURL(url),30000)}
    }
    const save=button(row,'stExportSave','导出当前存档',download);
    if(!read().slot){save.disabled=true;status.textContent='开始战役后可导出进度。'}
    const open=button(row,'stLoadSave','读取本地进度',()=>{
      clear();input.value='';input.click()
    });
    const reveal=()=>panel.scrollIntoView?.({block:'nearest'});
    input.addEventListener('change',async()=>{
      clear();
      const file=input.files?.[0],token=request;input.value='';
      if(!file)return;
      if(file.size<1||file.size>maxSize){status.textContent='存档为空或超过 8 KB，请选择游戏导出的 JSON 文件。';reveal();return}
      status.textContent='正在核对存档…';
      let text;
      try{text=await file.text()}catch{
        if(request===token){status.textContent='读取失败，请重新选择本机的存档文件。';reveal()}
        return
      }
      if(token!==request||!parent.contains(panel))return;
      let data;
      try{data=decode(text)}catch(err){status.textContent=err.message;reveal();return}
      status.textContent='请核对要切换的战役进度';
      add(preview,'p',description(data.slot),'inked');
      if(read().slot)add(preview,'p','切换后，本机当前进度会成为备份，替换原有备份。','source');
      const actions=add(preview,'p','','riderOpt');actions.style.flexWrap='wrap';
      const cancel=button(actions,'stCancelSave','取消',()=>{
        clear();status.textContent='已取消，本机进度保持不变。';open.focus()
      });
      button(actions,'stApplySave','切换到此进度',()=>{
        if(token!==request||!parent.contains(panel))return;
        clear();
        try{if(accept(data)!==false)return}catch{}
        status.textContent='未能保存进度，请检查浏览器的本地存储权限后重试。';open.focus()
      });
      preview.hidden=false;reveal();cancel.focus({preventScroll:true});
    });
  }
  return {mount,encode,decode,migrate};
}
