// Keep defaults independent of the scene. Legacy imports start with the new
// kit at the preserved checkpoint, even when entering from a local backup.
function gardenRecord(difficulty=1){
  return {smokeWait:0,roadBook:'-'.repeat(11),recall:0,moments:'-'.repeat(24),tooth:0,royal:{fear:.27,strength:.91,trust:.21,hand:0,slips:0,mounts:0,answers:'-'.repeat(18),firstPerson:-1,rested:-1,guarded:-1},
    hp:100,loadLong:1,loadShort:1,reserve:0,refill:0,salvaged:0,cloth:[5,3,2][difficulty],supplied:-1,improved:false,shots:0,hits:0,clean:0,reinforced:-1,noise:0,fallen:[],witness:[],silver:3,horse:{trust:.19,panic:0,tired:0,injury:0,wood:false,memories:0}};
}
// Loot comes from one scene. A lower case code means the landmark
// had been visited *before* the picture was rescued.
const gardenRolls='ABCDEFGHJKLMN';
const gardenSources=[31,50,105,129,153,158,203,244,61,113,154,156,244];
// Only a path that can start at the stone in the first courtyard.
// The packet never supplies arbitrary geometry or world coordinates.
function validGardenSoles(q){
  if(!Array.isArray(q)||q.length!==5||!q.every(Number.isSafeInteger))return false;
  const [side,from,heading,turn,n]=q;
  return [93,134,185].includes(Math.abs(side))&&
    [4,5,6,7,8,9,10,12,14,16,18,20,22,24,26,28].includes(from)&&
    [11,139,-63].includes(heading)&&turn>=0&&turn<=4&&n>=1&&n<=108
}
function validGardenRecord(r){return gardenInventory(r,0)}
// Campaign imports always take the zero allowance above. Only the
// separate ramble ledger can account for cartridges issued at a tea stop.
function gardenInventory(r,extraRounds){
  if(!r||typeof r!=='object'||Array.isArray(r))return false;
  // Early version-5 files had no page for travellers. Keep every other
  // field (including wounds and an empty gun) when opening those saves.
  if(!Object.hasOwn(r,'smokeWait'))r={...r,smokeWait:0};
  if(!Number.isFinite(r.smokeWait)||r.smokeWait<0||r.smokeWait>39)return false;
  if(!Object.hasOwn(r,'roadBook'))r={...r,roadBook:'-'.repeat(11)};
  if(typeof r.roadBook!=='string'||!/^[-pqlfs]{11}$/.test(r.roadBook))return false;
  if(!Number.isInteger(r.recall)||r.recall<0||r.recall>0xffffff)return false;
  if(typeof r.moments!=='string'||!/^[-123]{24}$/.test(r.moments)||![0,1,2].includes(r.tooth))return false;
  if(!Array.isArray(r.fallen)||r.fallen.length>250||r.fallen.some(v=>!Number.isSafeInteger(v)||v<0||v>=211*256))return false;
  if(!GardenMemory.validPairs(r))return false;
  if(!Object.hasOwn(r,'witness'))r={...r,witness:r.fallen.map(()=>null)};
  if(!Array.isArray(r.witness)||r.witness.length!==r.fallen.length||
     r.witness.some(v=>!GardenMemory.validWitness(v)))return false;
  const e=r.royal;
  if(!e||Object.keys(e).length!==10||!['fear','strength','trust'].every(k=>Number.isFinite(e[k])&&e[k]>=0&&e[k]<=1)||
     ![0,1,2].includes(e.hand)||typeof e.answers!=='string'||!/^[-012]{18}$/.test(e.answers)||
     !['slips','mounts'].every(k=>Number.isSafeInteger(e[k])&&e[k]>=0&&e[k]<=9999)||
     !['rested','guarded'].every(k=>Number.isSafeInteger(e[k])&&e[k]>=-1&&e[k]<24)||![-1,14,15,16,17].includes(e.firstPerson))return false;
  const h=r.horse;
  if(!h||Object.keys(h).length!==6||!['trust','panic','tired','injury'].every(k=>Number.isFinite(h[k])&&h[k]>=0&&h[k]<=1)||
     typeof h.wood!=='boolean'||!Number.isSafeInteger(h.memories)||h.memories<0||h.memories>127)return false;
  // Dropping or handing over a rifle both leave one packet. A man
  // struck afterwards still owns just that one packet.
  const letGo=Object.hasOwn(r,'disarmed');
  const loose=Object.hasOwn(r,'firstLoose');
  if(loose&&(r.firstLoose!==true||!letGo||!(r.hits>0)))return false;
  let sources=r.fallen.length;
  if(letGo){
    const ids=r.disarmed;
    if(!Array.isArray(ids)||!ids.length||ids.length>250||new Set(ids).size!==ids.length||
       ids.some(n=>!Number.isSafeInteger(n)||n<0||n>=211*256||(n&129)!==0))return false;
    const dead=new Set(r.fallen.map(n=>n&~1));
    for(const n of ids)if(!dead.has(n))sources++
  }
  // The original 60 rounds are still tied to the two loaded guns, chapter
  // rations and named stores. Extra rounds must have a source. No more than
  // one top-up per chapter and one packet per recorded soldier.
  if(!Number.isSafeInteger(r.supplied)||r.supplied< -1||r.supplied>23||
     !Number.isSafeInteger(r.refill)||r.refill<0||r.refill>14*(r.supplied+1)||
     !Number.isSafeInteger(r.salvaged)||r.salvaged<0||r.salvaged>6*sources)return false;
  // Tian's one paper packet can be brought along or picked up by the
  // gate, never both. Only the plate and the roasted beans can be spent.
  const hasParcel=Object.hasOwn(r,'parcel');
  if(hasParcel){
    const a=r.parcel;
    if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).length!==3||
       ![0,1,2,4].includes(a.first)||!Number.isSafeInteger(a.held)||a.held<1||a.held>7||
       a.first&&!(a.first&a.held)||![0,2,4,6].includes(a.used)||(a.held&a.used)!==a.used)return false;
  }
  const issued=60+extraRounds+r.refill+r.salvaged+(hasParcel&&(r.parcel.held&1)?6:0);
  const limits={silver:3,loadLong:1,loadShort:1,reserve:issued,cloth:10,shots:issued,hits:r.shots,clean:r.hits};
  if(!Number.isSafeInteger(r.reinforced)||r.reinforced< -1||r.reinforced>23||!Number.isFinite(r.noise)||r.noise<0||r.noise>100)return false;
  if(!Number.isFinite(r.hp)||r.hp<=0||r.hp>100||typeof r.improved!=='boolean')return false;
  for(const [k,limit] of Object.entries(limits))if(!Number.isSafeInteger(r[k])||r[k]<0||r[k]>limit)return false;
  // The saddle holds one of the rounds from a second real pickup.
  // It is separate from the pouch, including on a full-pouch pickup.
  const spare=Object.hasOwn(r,'saddleGun');
  // From chapter 13 an unfired rifle can also come from the armoury.
  // That route needs just one battlefield gun, even on a full pouch.
  const issuedRifle=r.supplied>=12&&!Object.hasOwn(r,'stockOwner');
  if(spare&&(r.saddleGun!==true||!r.improved||sources<(issuedRifle?1:2)||
     r.salvaged<(issuedRifle?1:5)))return false;
  if(r.shots+r.reserve+r.loadShort+r.loadLong+Number(spare)>issued)return false;
  // A saved motion never adds a round to the pouch or the breech.
  // Old saves and a traveller with two full guns have no such pair.
  const partial=Object.hasOwn(r,'partial');
  if(partial){
    const stages=r.partial;
    if(!Array.isArray(stages)||stages.length!==2||!r.reserve||
       ![0,1].every(i=>Number.isInteger(stages[i])&&stages[i]>=0&&stages[i]<=3)||
       !(stages[0]||stages[1])||stages[0]&&r.loadLong||stages[1]&&r.loadShort)return false;
  }
  // Only riders who freed the horse early have this page. Keep regular
  // and earlier version-6 records byte-for-byte compatible.
  const alternate=Object.hasOwn(r,'firstRide');
  if(alternate){
    const a=r.firstRide;
    if(!a||typeof a!=='object'||Array.isArray(a)||![0,1,2,3,504].includes(a.from)||
       typeof a.helped!=='boolean'||Object.keys(a).length!==(a.helped?3:2))return false;
    if(a.helped&&(a.from===504||!['hand','shot'].includes(a.method)||a.method==='shot'&&!r.hits))return false
  }
  // An optional series of first visits. The portable codec also runs
  // without the terrain or the renderer. Never load text from a save.
  const notes=Object.hasOwn(r,'ink');
  if(notes){
    const v=r.ink;
    if(typeof v!=='string'||v.length>40||v.length%2||!/^([A-T][012])+$/.test(v)||
       new Set(v.match(/[A-T]/g)).size*2!==v.length)return false
  }
  // The watch is a memory. Like margin notes it cannot change
  // checkpoint health or rounds. No dialogue is read from the record.
  const album=Object.hasOwn(r,'album');
  if(album){
    const a=r.album;
    if(typeof a!=='string'||a.length>12||!/^[A-Ha-hJ-N]+$/.test(a))return false;
    const same=new Set();
    for(const code of a){
      const n=gardenRolls.indexOf(code.toUpperCase()),where=gardenSources[n];
      if(same.has(where)||code!==gardenRolls[n]&&!r.ink?.includes('GBJHKEMP'[n]))return false;
      same.add(where)
    }
  }
  const pit=Object.hasOwn(r,'apricot');
  if(pit&&!['pit','echo','home'].includes(r.apricot))return false;
  const shoe=Object.hasOwn(r,'shoe');
  if(shoe&&!GardenSole.valid(r.shoe))return false;
  const wick=Object.hasOwn(r,'wick');
  if(wick&&!['Q','L','LQ','QL','QLQ'].includes(r.wick))return false;
  const bank=Object.hasOwn(r,'north');
  if(bank&&!['foot','hoof','foot/desk','hoof/desk'].includes(r.north))return false;
  const willow=Object.hasOwn(r,'willow');
  if(willow&&(!bank||!alternate||!r.firstRide.helped||!['call','near'].includes(r.willow)))return false;
  const porch=Object.hasOwn(r,'porch');
  if(porch){
    const a=r.porch;
    if(!bank||!Array.isArray(a)||a.length!==2||!a.every(Number.isSafeInteger)||
       a[0]<64900||a[0]>69800||a[1]<112300||a[1]>115800||
       r.north.endsWith('/desk')&&Math.hypot(a[0]-66900,a[1]-113400)>681)return false
  }
  const leaves=Object.hasOwn(r,'leaves');
  if(leaves&&(typeof r.leaves!=='string'||!/^[-ns]{4}$/.test(r.leaves)))return false;
  const exchanged=Object.hasOwn(r,'exchanged');
  if(exchanged&&(r.exchanged!==true||r.shots<2))return false;
  const ninth=Object.hasOwn(r,'ninth');
  if(ninth&&!['hand','hush','road','word'].includes(r.ninth))return false;
  const soles=Object.hasOwn(r,'ninthWalk');
  if(soles&&(!ninth||!validGardenSoles(r.ninthWalk)))return false;
  const sign=Object.hasOwn(r,'ninthSign');
  if(sign&&(!ninth||r.ninthSign!==true))return false;
  // The name cut in the metal goes with the first rifle picked up,
  // never a later pouch or the identity of a different man at the gate.
  // Old records do not tell us whose gun it was.
  const owner=Object.hasOwn(r,'stockOwner');
  if(owner&&(!r.improved||r.salvaged<4||![0,2,4].includes(r.stockOwner)||
     !r.disarmed?.includes(r.stockOwner)&&!r.fallen.some(k=>(k&~1)===r.stockOwner)))return false;
  const heard=Object.hasOwn(r,'heardName'),met=Object.hasOwn(r,'salute');
  const visitor=r.disarmed?.find(n=>n<=4);
  // Both red coats at the gate can call the other by name. Zero is a
  // valid record. Neither field is required on older saves.
  if(heard&&!(visitor===0&&r.heardName===4||visitor===4&&r.heardName===0))return false;
  if(met&&(!r.watchman||visitor==null||r.salute!==visitor))return false;
  const answered=Object.hasOwn(r,'watchman');
  if(answered&&(!['road','hands'].includes(r.watchman)||!r.disarmed?.some(n=>n<=4)))return false;
  const show=Object.hasOwn(r,'theatre');
  if(show&&(typeof r.theatre!=='string'||!/^(ride|(skiff|fly)(\/ride)?)(\/silk)?$/.test(r.theatre)))return false;
  const dial=Object.hasOwn(r,'dial');
  if(dial&&(typeof r.dial!=='string'||!/^(luo|cheng)(\/(word|hand|shot)(\/kept)?)?$/.test(r.dial)))return false;
  return Object.keys(r).length===Object.keys(gardenRecord()).length+Number(exchanged)+Number(partial)+Number(alternate)+Number(notes)+Number(dial)+Number(letGo)+Number(loose)+Number(show)+Number(answered)+Number(owner)+Number(heard)+Number(met)+Number(bank)+Number(willow)+Number(porch)+Number(leaves)+Number(ninth)+Number(soles)+Number(sign)+Number(spare)+Number(hasParcel)+Number(album)+Number(wick)+Number(shoe)+Number(pit)+Number(Object.hasOwn(r,'reached'));
}
// The same offline file may be open in two windows. Compare against
// the exact bytes this page last read or wrote before replacing a slot.
// A rejected write never invalidates the in-memory checkpoint.
function makeCampaignStorage(key,layout){
  const denied='浏览器没有保存进度。',changed='别处的进度已改变，本页没有覆盖它。';
  let last=null,issue='',protectedCopy=false;
  function protect(reason='本机进度不完整，已保留原件。'){
    protectedCopy=true;issue=reason
  }
  function open(){
    try{last=localStorage.getItem(key)}
    catch{issue=denied;return null}
    if(last===null)return null;
    try{
      const data=JSON.parse(last);
      if(!data||typeof data!=='object'||Array.isArray(data)||(!data.slot&&!data.backup)){
        protect();return null
      }
      if((data.version!=null&&![2,3,4,5,6].includes(data.version))||(data.layout&&data.layout!==layout)){
        protect('本机存档版本不同，已保留原件。');return null
      }
      return data
    }catch{protect();return null}
  }
  function unchanged(){
    if(protectedCopy)return false;
    try{
      if(localStorage.getItem(key)!==last){protect(changed);return false}
      return true
    }catch{issue=denied;return false}
  }
  function write(slot,best,backup){
    if(!unchanged())return false;
    try{
      const next=JSON.stringify({slot,best,backup,layout,version:6});
      localStorage.setItem(key,next);
      last=next;issue='';return true
    }catch{issue=denied;return false}
  }
  return {open,protect,write,unchanged,get issue(){return issue},get retry(){return !!issue&&!protectedCopy}}
}

// One portable campaign slot. The local backup and preferences stay on this device.
function makeCampaignTransfer({events,chapters,read,accept}){
  const game='圆明三园·最后一骑',version=6,maxSize=131072;
  const fields=['index','found','elapsed','kills','saved','loot','safe','marks','ride','weapon','streak','chapterTime','completed','leg','pack'];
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
      kills+=Math.max(t.oldLimit||0,(t.legacyKills||0)+(t.entry?.count||0),(t.count||0)*Math.max(1,t.waves||0)+(t.entry?.count||0), (t.count||0)*(t.priorWaves||0));
      if(t.obj==='trace'||t.obj==='dispatch')marks++;
    }
    if(events[index]?.entry&&!leg)kills+=events[index].entry.oldCount||events[index].entry.count;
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
      file={...file,version:4,slot,chapter:arc+1,best:Number.isSafeInteger(file.best)?Math.max(file.best,arc):file.best};
    }
    if(file.version===4&&isRecord(file.slot)&&!Object.hasOwn(file.slot,'pack')){
      file={...file,version,slot:{...file.slot,pack:gardenRecord()}};
    }
    if(file.version===5&&isRecord(file.slot?.pack)){
      const old=file.slot.pack;
      if(Object.hasOwn(old,'album'))fail('旧版没有画卷。');
      if(Object.hasOwn(old,'apricot'))fail('旧版没有杏核哨。');
      if(Object.hasOwn(old,'refill')||Object.hasOwn(old,'salvaged')||Object.hasOwn(old,'disarmed'))fail('旧版弹药记录有误。');
      file={...file,version,slot:{...file.slot,pack:{...old,refill:0,salvaged:0}}}
    }
    if(file.version!==version)fail('存档版本不兼容，请使用相同版本的游戏。');
    const withAdvantage=isRecord(file.slot)&&file.slot.advantage===1;
    if(!exact(file,envelope)||!exact(file.slot,withAdvantage?[...fields,'advantage']:fields))fail('存档字段缺失或包含多余项目，无法读取。');
    const {slot:s,best,chapter}=file;
    if(!integer(s.index,0,events.length-1))fail('存档的任务编号无效。');
    const e=events[s.index],arc=e.arc,c=chapters[arc];
    if(!validGardenRecord(s.pack)||s.pack.supplied>arc)fail('随身物品或伤势记录无效。');
    if(s.pack.album){
      let last=-1;
      for(const code of s.pack.album){
        const id=gardenSources[gardenRolls.indexOf(code.toUpperCase())];
        const i=events.findIndex(t=>t.id===id);
        if(i<=last||i>s.index||i===s.index&&s.leg)fail('画卷记下的先后与途中经历不符。');
        last=i
      }
    }
    if(s.pack.ninthSign&&s.index<=events.findIndex(t=>t.id===134))fail('老兵还没看见杨九的手势。');
    if(s.pack.ninth){
      const heard=['word','road'].includes(s.pack.ninth);
      const before=s.index<=events.findIndex(t=>t.id===3);
      const skipped=s.pack.firstRide?.from<=3;
      if(!s.index||heard===(before||skipped))fail('石板上的人和御河边的口信对不上。')
    }
    if(s.pack.north&&s.index<events.findIndex(t=>t.id===12))fail('未过御河，尚不能从北岸入门。');
    if(s.pack.willow&&s.index<events.findIndex(t=>t.id===19))fail('尚未到前湖查船。');
    // He can be found before the ride. His helper still has to put
    // the rifle down and reach the end of the courtyard with the player.
    if(s.pack.watchman&&s.index<1)fail('宫门前的伤口还没扎好。');
    if(s.pack.disarmed?.some(n=>(n>>8)>s.index))fail('缴械记录早于相遇。');
    if(s.pack.firstRide&&s.index<=events.findIndex(t=>t.id===4))fail('解缰的记载早于桥头。');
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
  function local(file,name,difficulty){
    let raw=file?.[name];
    if(!raw)return null;
    if(!isRecord(raw))fail('本机进度不完整。');
    const legacy=file.version!==5&&file.version!==version;
    // Version 4 local saves predate the version field. They already
    // carry a route label and must not be translated a second time.
    if(legacy&&!file.layout&&file.version!==4){
      raw=migrate(file.version===2?{...raw,leg:1}:raw)
    }
    if(!legacy){
      const allowed=new Set([...fields,'advantage']);
      if(Object.keys(raw).some(k=>!allowed.has(k))||
         (Object.hasOwn(raw,'advantage')&&raw.advantage!==0&&raw.advantage!==1))
        fail('本机存档字段有变。')
    }
    const e=events[raw.index];
    if(!e||!integer(raw.index,0,events.length-1))fail('路标有误。');
    const best=Math.min(chapters.length-1,Math.max(e.arc,file.best|0));
    if(legacy){
      raw={found:0,kills:0,saved:0,loot:0,safe:100,marks:0,ride:false,weapon:'rifle',
        streak:0,chapterTime:0,completed:false,...raw,leg:+!!(e.entry&&(raw.leg??1)),pack:gardenRecord(difficulty)}
    }
    const copy=clean(raw);
    if(!Object.hasOwn(raw,'found'))copy.found=0;
    return check({game,version:file.version===5?5:version,chapter:e.arc+1,best,slot:copy})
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
      (s.completed?'已通关　·　可重看尾声':e.name+'　·　'+(e.instruction||e.caption))+'\n'+
      '累计用时　'+[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(pad).join('∶');
  }
  function mount(parent,home=true){
    const add=(p,tag,text='',cls='')=>{
      const el=document.createElement(tag);el.textContent=text;el.className=cls;p.append(el);return el
    };
    const button=(row,id,text,run)=>{
      const b=add(row,'button',text);b.type='button';b.id=id;b.setAttribute('data-story-control','');
      b.addEventListener('click',run);return b
    };
    const panel=add(parent,'section');
    add(panel,'h4','转移战役进度','history-title');
    const state=read();
    const current=state.slot;
    const notice=state.issue?add(panel,'p',state.issue+' 关页前请导出。','detail'):null;
    if(current)add(panel,'p',description(current),'inked');
    add(panel,'p',home?'文件只含当前存档和已解锁章节。':'导出的是战役上次记下的路标。重玩章节和演武场不改动它。读取文件请回战役首页。','source');
    const row=add(panel,'p','','riderOpt');
    row.style.flexWrap='wrap';
    const input=add(panel,'input');input.type='file';input.hidden=true;input.accept='.json,application/json';input.id='stChooseSave';
    const status=add(panel,'p','','detail');status.id='stSaveStatus';status.setAttribute('role','status');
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
    if(!current){save.disabled=true;status.textContent='开始战役后可导出进度。'}
    if(current&&state.retry){
      const retry=button(row,'stRetrySave','再试保存',()=>{
        clear();
        if(!state.retry()){
          const next=read();
          status.textContent=(next.issue||'保存未完成。')+' 请导出当前存档。';
          retry.hidden=!next.retry;return
        }
        if(notice)notice.hidden=true;
        retry.hidden=true;status.textContent='已保存到本机。'
      })
    }
    if(!home)return;
    const open=button(row,'stLoadSave','读取本地进度',()=>{
      clear();input.value='';input.click()
    });
    const reveal=()=>panel.scrollIntoView?.({block:'nearest'});
    input.addEventListener('change',async()=>{
      clear();
      const file=input.files?.[0],token=request;input.value='';
      if(!file)return;
      if(file.size<1||file.size>maxSize){status.textContent='存档为空或超过 128 KB，请选择游戏导出的 JSON 文件。';reveal();return}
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
      const temporary=!!read().issue;
      if(temporary)add(preview,'p','仅在本页读入。原文件不变，离开前请导出新进度。','source');
      else if(read().slot)add(preview,'p','切换后，本机当前进度会成为备份，替换原有备份。','source');
      const actions=add(preview,'p','','riderOpt');actions.style.flexWrap='wrap';
      const cancel=button(actions,'stCancelSave','取消',()=>{
        clear();status.textContent='已取消，本机进度保持不变。';open.focus()
      });
      button(actions,'stApplySave',temporary?'仅在本页读入':'切换到此进度',()=>{
        if(token!==request||!parent.contains(panel))return;
        clear();
        try{if(accept(data,temporary)!==false)return}catch{}
        status.textContent='未能保存，原进度未变。重新选择文件可仅在本页读入。';open.focus()
      });
      preview.hidden=false;reveal();cancel.focus({preventScroll:true});
    });
  }
  return {mount,encode,decode,migrate,local};
}
