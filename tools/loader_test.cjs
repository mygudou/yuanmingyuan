// Exercise the actual Pages loader with a tiny, deterministic release.
// No live requests, persistent browser storage or localhost server.
'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
const loader=fs.readFileSync(path.join(__dirname,'../web/play.js'),'utf8');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const site='https://mygudou.github.io/yuanmingyuan/';
// A quick press can precede the deferred scripts. Exercise the real
// bridge on the cover as well as the assembled loader below.
function coverPress() {
  const page=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const boot=page.match(/<script>([^]*?start\.onclick = remember;[^]*?)<\/script>/)?.[1];
  assert(boot);
  for(const kind of ['early','normal','repeat','slow','failure','idle']){
    let pending,ready,timer,loads=0,reloads=0;
    const start={disabled:false,click(){if(!this.disabled)this.onclick()}};
    const nodes={start,message:{},fallback:{hidden:true}};
    const document={
      getElementById:id=>nodes[id],
      addEventListener(type,fn,flags){
        assert.equal(type,'DOMContentLoaded');assert(flags.once);ready=fn
      }
    };
    const location=Object.assign(new URL(site),{reload(){reloads++}});
    vm.runInNewContext(boot,{document,location,
      setTimeout(fn){pending=fn;return timer=1},
      clearTimeout(id){if(id===timer)pending=null}
    });
    if(!['normal','idle'].includes(kind)){
      start.click();assert(start.disabled);assert(!loads);
      if(kind==='repeat')start.click();
      if(kind==='slow'){
        pending();assert(!nodes.fallback.hidden);
        assert(nodes.fallback.href.endsWith('/yuanmingyuan/releases/latest/download/Yuanmingyuan-1860.zip'))
      }
    }
    if(kind!=='failure')start.onclick=()=>loads++;
    ready();assert(!pending&&!start.disabled);
    if(kind==='normal'){assert(!loads);start.click()}
    if(kind==='failure'){
      assert(!nodes.fallback.hidden);start.click();assert.equal(reloads,1)
    }else assert(nodes.fallback.hidden);
    assert.equal(loads,kind==='failure'||kind==='idle'?0:1,kind)
  }
}
coverPress();
const prefix=site+'.garden/';
const sample=source=>{
  const files=new Map([
    ['garden/a.in',Buffer.from('<head></head>@@ASSET:a.bin@@:@@CAMPAIGN@@')],
    ['garden/assets/a.bin',Buffer.from([0,253,9])],
    ['campaign/o.bin',Buffer.from([3])],
    ['campaign/a.js',Buffer.from(source)]
  ]);
  const html='<head>Aw==</head>AP0J:('+source+')';
  const index=f=>Object.fromEntries([...files].map(([k,v])=>[k,f(v)]));
  const plan={template:'garden/a.in',head:'@@FILE:campaign/o.bin@@</head>',episode:'(@@SOURCES@@)',
    sources:['campaign/a.js'],sha256:sha(html),sizes:index(x=>x.length),digests:index(sha)};
  return {files,html,plan}
};
function memory(){
  const rows=new Map();
  return {
    rows,
    async match(key){return rows.has(key)?new Response(rows.get(key)):undefined},
    async put(key,data){rows.set(key,new Uint8Array(await data.arrayBuffer()))},
    async delete(key){return rows.delete(key)},
    async keys(){return [...rows.keys()].map(url=>({url}))}
  }
}
class Reader{
  async readAsDataURL(blob){
    this.result='data:;base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onload()
  }
}
async function visit(cache,build,{fault=()=>'',failure=false,origin=site,connection,traffic,timers,expire,beforeOpen,noGzip=false,decode=TextDecoder,clock=performance}={}){
  const {files,html,plan}=build,calls=[],errors=[],nodes={};
  let written;
  const get=id=>nodes[id]??={};
  const api={
    DecompressionStream:noGzip?undefined:globalThis.DecompressionStream,
    navigator:{connection},Blob,TextDecoder:decode,TextEncoder,Response,FileReader:Reader,AbortController,URL,performance:clock,crypto:webcrypto,
    setTimeout(callback,ms){
      timers?.push(ms);
      if(expire?.(ms)){queueMicrotask(callback);return}
      return setTimeout(callback,ms)
    },clearTimeout,location:new URL(origin),console:{error:e=>errors.push(String(e))},
    caches:{open:async key=>{
      if(!cache)throw Error('blocked');
      if(beforeOpen)await beforeOpen();
      assert.equal(key,'three-gardens-v1:'+new URL(origin).pathname);return cache
    }},
    document:{getElementById:get,querySelector:get,open(){},close(){},write(x){written=x}},
    async fetch(url,options={}){
      if(url==='web/manifest.json')return Response.json(plan);
      const file=[...files.keys()].find(name=>url.split('?')[0].endsWith(name));
      assert(file,url);calls.push({file,url});
      const value=files.get(file);
      if(traffic){
        traffic.active++;
        const helper=url.startsWith('https://raw.githubusercontent.com/');
        if(helper){
           traffic.helpers=(traffic.helpers||0)+1;
           traffic.most=Math.max(traffic.most||0,traffic.helpers)
        }
        traffic.peak=Math.max(traffic.peak,traffic.active);
        traffic.start.push(traffic.active);
        await new Promise(r=>setTimeout(r,4));
        if(helper)traffic.helpers--;
        traffic.active--
      }
      switch(fault(file,calls.length,url)){
        case 'closed': {
          const signal=options.signal;
          if(signal.aborted)throw signal.reason;
          return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))
        }
        case 'network':throw Error('interrupted');
        case 'empty':return new Response('',{status:503});
        case 'bad':return new Response(new Uint8Array(value.length));
        case 'short':return new Response(value.subarray(1));
        default:return new Response(value)
      }
    }
  };
  vm.runInNewContext(loader.replace(/const version = '[a-f0-9]{64}'/,"const version = '"+plan.sha256+"'"),api);
  assert.equal(calls.length,0);
  await nodes.start.onclick();
  if(failure){
    assert.equal(written,undefined);assert.equal(errors.length,1);
    assert.equal(nodes.start.hidden,false);assert.match(nodes.start.textContent,/重新载入/)
  }else{
    assert.deepEqual(errors,[]);assert.equal(sha(written),sha(html));assert.equal(get('progress').value,100)
  }
  return calls
}
function parcel(build, path, members, encoding, transform=x=>x) {
  const raw = Buffer.concat(members.map(k=>build.files.get(k)));
  const body = transform(encoding==='gzip'?require('node:zlib').gzipSync(raw):raw);
  build.files.set(path,body);
  (build.plan.bundles??=[]).push({path,members,encoding,size:body.length,sha256:sha(body)});
}
function packed(name='看见荷花',transform) {
  const q=sample(name),extra='茶担,小船;\n',file='campaign/c.js';
  const bytes=Buffer.from(extra);
  q.files.set(file,bytes);q.plan.sizes[file]=bytes.length;q.plan.digests[file]=sha(bytes);
  q.plan.sources.push(file);
  q.html=q.html.slice(0,-1)+'\n'+extra+')';q.plan.sha256=sha(q.html);
  parcel(q,'web/chapters.bin',['campaign/a.js',file],'gzip',transform);
  parcel(q,'web/ornaments.bin',['campaign/o.bin','garden/assets/a.bin'],'identity');
  return q;
}
// A busy disk can miss the deadline for an entire batch and finish the
// writes a little later. Do not abandon the next 170 files on that account.
// CacheStorage may wake up while the first files are in flight.
// Test delayed success and a permanently unavailable store with
// simulated deadlines. The barrier opens only after real fetch calls.
async function reopen() {
  const build=packed('海晏堂'),count=Object.keys(build.plan.sizes).length;
  const disk=memory(),timers=[];
  let start,opened=0,released=false;
  const blocked=new Promise(res=>{start=res});
  const deadline={beforeOpen(){opened++;return blocked},expire:ms=>ms===1800,timers};
  const first=await visit(disk,build,{...deadline,fault(){
    assert(opened);released=true;start();return ''
  }});
  assert(released&&first.length>0);
  assert.equal(opened,1);
  assert.equal(disk.rows.size,count,'存储晚于第一批请求恢复时，未写全缓存');
  assert.equal((await visit(disk,build)).length,0,'重开时不应取回任何游戏段');
  const stuck=memory();
  let expiries=0;
  const cold=await visit(stuck,build,{
    beforeOpen:()=>new Promise(()=>{}),
    expire(ms){if(ms<=8100){expiries++;return true}return false}
  });
  assert.equal(cold.length,first.length);assert(!stuck.rows.size);
  assert(expiries<=2,'存储一直不可用时只等一次补写机会');
  // The index (or a known local file) can arrive just after the
  // normal deadline. Keep the in-flight operation, no duplicate read.
  let stems=0;
  const normal={...disk,async keys(){stems++;return disk.keys()}};
  const retry=await visit(normal,build,{expire:ms=>ms===5400});
  assert.equal(stems,2);
  assert.equal(retry.length,0,'索引晚到时不应重取整包');
  const hits=new Map();
  const slower={...disk,async match(k){
    hits.set(k,(hits.get(k)||0)+1);
    return disk.match(k)
  }};
  const late=await visit(slower,build,{expire:ms=>ms>=3400&&ms<5400});
  assert.equal(late.length,0,'有记录的读取结果迟到时不重复下载');
  assert.equal(hits.size,count);
  assert([...hits.values()].every(n=>n===1),'同一份缓存只发起一次读取');
  console.log('缓存延迟打开、索引和读取晚到、完全无响应验证通过')
}

async function lateWrites(){
  const build=sample('纸鸢'),items=build.plan.sources;
  for(let i=0;i<39;i++){
    const name='campaign/part'+i+'.js',text='燕子'+i,bytes=Buffer.from(text);
    build.files.set(name,bytes);
    build.plan.sizes[name]=bytes.length;
    build.plan.digests[name]=sha(bytes);
    items.push(name);
    build.html=build.html.slice(0,-1)+'\n'+text+')';
  }
  build.plan.sha256=sha(build.html);
  parcel(build,'web/chapters.bin',items.slice(),'identity');
  const disk=memory(),count=Object.keys(build.plan.sizes).length;
  let phase=0;
  // Resolve the first writes after their simulated deadline. Their parent
  // fetches are already valid. Leave the open and list operations alone.
  await visit(disk,build,{expire(ms){
    if(ms>8100)return false;
    const n=++phase;
    return n>=3&&n<=8
  }});
  assert.equal(disk.rows.size,count,'一批慢写之后仍要留下后面的文件');
  assert.equal((await visit(disk,build)).length,0,'上次写入慢，重进不应重复下载');
  for(const pause of [6,Number.POSITIVE_INFINITY]){
    const slow=memory(),waiting=[];
    let opened=0,issued=0;
    await visit({...slow,async put(k,v){
      issued++;
      if(issued<=6)await new Promise(done=>waiting.push(done));
      else if(issued===7)waiting.forEach(release=>release());
      await slow.put(k,v);
    }},build,{expire:ms=>ms<=8100&&++opened>2&&opened<=pause+2});
    assert.equal(waiting.length,6);
    assert.equal(slow.rows.size,count,'第七件解除阻塞，前六件只保存一次');
    assert.equal(issued,count);
  }
  let attempts=0,n=0;
  const stalled={...memory(),put(){attempts++;return new Promise(()=>{})}};
  await visit(stalled,build,{expire:ms=>ms<=8100&&++n>2});
  assert(attempts>0&&attempts<=18,'磁盘不响应时仍可入园，写入次数有上限');
  let denied=0;
  await visit({...memory(),put:async()=>{denied++;throw Error('quota')}},build);
  assert(denied>0&&denied<=9,'磁盘已满，停止排队');
  console.log('一批慢写后继续保存，复访不重下，磁盘挂起或拒绝写入仍可进园');
}
async function bundles() {
  await reopen();
  await lateWrites();
  const a=packed(),disk=memory(),scripts='web/chapters.bin',bits='web/ornaments.bin';
  const names=calls=>calls.map(x=>x.file).sort();
  const cold=[scripts,bits,'garden/a.in'].sort();
  assert.deepEqual(names(await visit(disk,a)),cold);
  assert.equal(disk.rows.size,5);
  assert.equal((await visit(disk,a)).length,0);
  // Make a full disk slower than the old one-size-fits-all deadline.
  // Deliver short timers first, without tying the test to the wall clock.
  let ready=false;
  const slowStorage={...disk,async keys(){ready=true;return disk.keys()}};
  let short=0;
  const coldStart=ms=>ms<2300&&++short>1;
  assert.equal((await visit(slowStorage,a,{expire:coldStart})).length,0,'复访慢盘');
  assert(ready);
  // Opening the cache can succeed even when its contents have become
  // inaccessible. The load still has to get through with network files.
  let reads=0;
  const stalled={...disk,match(){reads++;return new Promise(()=>{})}};
  let op=0;
  const hung=ms=>ms<8200&&++op>2;
  assert.equal((await visit(stalled,a,{expire:hung})).length,5);
  assert(reads>0);
  // A cold index can rule out missing objects without a second disk trip.
  const fresh=memory();let misses=0;
  await visit({...fresh,match(){misses++;return undefined}},a);
  assert.equal(misses,0);
  assert.equal(fresh.rows.size,5);
  console.log('慢盘复访无重复请求，缓存无响应时读完网络文件，首次访问免查空记录');
  // Changing a single script or damaging one cached image won't fetch the whole pack.
  const b=packed('石桥那边');
  assert.deepEqual(names(await visit(disk,b)),['campaign/a.js']);
  const entry=prefix+b.plan.digests['campaign/o.bin'];
  disk.rows.set(entry,Buffer.from([44]));
  assert.deepEqual(names(await visit(disk,b)),['campaign/o.bin']);
  const old=memory(),bare=packed();
  delete bare.plan.bundles;
  assert.equal((await visit(old,bare)).length,5);
  assert.equal((await visit(old,a)).length,0);
  // Decode support, short streams and stale copies can vary across mirrors.
  assert.deepEqual(names(await visit(null,a,{noGzip:true})),
    ['garden/a.in','campaign/a.js','campaign/c.js',bits].sort());
  for(const kind of ['empty','network','bad','short']){
    const d=memory();
    const calls=await visit(d,a,{fault:p=>p===bits?kind:''});
    assert.deepEqual(names(calls),[...cold,'campaign/o.bin','garden/assets/a.bin'].sort());
    assert.equal((await visit(d,a)).length,0);
  }
  for(const transform of [buf=>buf.subarray(0,8),()=>require('node:zlib').gzipSync('少'),
    ()=>require('node:zlib').gzipSync('满'.repeat(20000))]){
    const calls=await visit(null,packed('原文',transform));
    assert.deepEqual(names(calls),[...cold,'campaign/a.js','campaign/c.js'].sort());
  }
  const wrong=packed();wrong.plan.bundles[0].members.reverse();
  assert.deepEqual(names(await visit(memory(),wrong)),[...cold,'campaign/a.js','campaign/c.js'].sort());
  const overlap=packed();
  overlap.plan.bundles.unshift({path:'web/extra.bin',members:['campaign/a.js','campaign/a.js'],
    encoding:'identity',sha256:'e'.repeat(64),size:7});
  assert.deepEqual(names(await visit(null,overlap)),cold);
  const broken=memory();
  broken.keys=async()=>{throw Error('unavailable')};
  broken.put=async()=>{throw Error('quota')};
  assert.deepEqual(names(await visit(broken,packed())),cold);
  await visit(null,a,{fault:k=>k===bits||k==='campaign/o.bin'?'network':'',failure:true});
  console.log('在线载入 · 两包拆分、中文边界、二进制切片、旧版缓存、单件更新、坏包与不支持解压的浏览器通过');
}
// Reuse the actual loader and its checksum gates. Advance a small fake
// clock only after the first wave of large requests. No live network.
async function shareLink(){
  const build=sample('宫门'),raw='https://raw.githubusercontent.com/mygudou/yuanmingyuan/';
  const pin=loader.match(/const snapshot = '([a-f0-9]{40})'/)[1];
  for(let n=0;n<14;n++){
     const name='garden/assets/rail'+n+'.bin',data=Buffer.alloc(1000001+n,65+n);
     build.files.set(name,data);
     build.plan.sizes[name]=data.length;build.plan.digests[name]=sha(data)
  }
  const local=({url,file})=>url===file+'?v='+build.plan.digests[file].slice(0,12);
  const all=build.files.size;
  const test=async(mode,extras={})=>{
    let t=0,requests=0,first=null;
    const traffic={active:0,peak:0,start:[]},disk=memory();
    const calls=await visit(disk,build,{
       ...extras,traffic,clock:{now:()=>t},
       fault(file,n,url){
          if(n>=6)t=mode==='quick'?1150:21100;
          if(url.startsWith(raw)){
             requests++;first??=file;
             assert.equal(url,raw+pin+'/'+file);
             assert(build.plan.sizes[file]>=900000);
             // A failed host returns no successful helpers. A single bad
             // file may still be checking its hash when a neighbour finishes.
             if(mode==='single')return requests===1?'bad':'';
             return mode
          }
          return ''
       }
    });
    if(mode==='skip'||mode==='quick'){
       assert(calls.every(local));assert.equal(calls.length,all)
    }else{
       assert(first);assert(requests>0);assert(traffic.most<=2);
       if(mode==='ok'){
          assert.equal(calls.length,all);assert(requests>1);
          assert(!calls.filter(local).some(({file})=>file===first))
       }else{
          const one=mode==='single';
          if(!one)assert(requests<=2);
          assert.equal(calls.length,all+(one?1:requests));
          const targets=calls.filter(c=>c.url.startsWith(raw));
          for(const {file} of targets){
             const moves=calls.filter(c=>c.file===file);
             if(!one||file===first){
                assert.equal(moves.length,2);assert(local(moves[1]))
             }else assert.equal(moves.length,1)
          }
       }
    }
    assert.equal(disk.rows.size,all);assert.equal((await visit(disk,build,extras)).length,0)
  };
  await test('ok');await test('quick');
  await test('skip',{origin:'https://example.github.io/yuanmingyuan/'});
  await test('skip',{connection:{saveData:true}});
  await test('skip',{connection:{effectiveType:'2g'}});
  for(const fault of ['bad','single','short','empty','network'])await test(fault);
  await test('closed',{expire:ms=>ms===14000});
  console.log('在线载入 · 固定版本分流、原站重取、校验、超时、分站、省流量与复访通过')
}
async function entireGame() {
  const base=path.join(__dirname,'..');
  const plan=JSON.parse(fs.readFileSync(path.join(base,'web/manifest.json'),'utf8'));
  const paths=[...Object.keys(plan.sizes),...plan.bundles.map(b=>b.path)];
  const files=new Map(paths.map(name=>[name,fs.readFileSync(path.join(base,name))]));
  const html=fs.readFileSync(path.join(base,'public/game.html'),'utf8');
  assert.equal(sha(html),plan.sha256);
  const build={files,plan,html},disk=memory();
  const cold=await visit(disk,build);
  const count=Object.keys(plan.sizes).length;
  assert.equal(cold.length,count-plan.bundles.reduce((sum,b)=>sum+b.members.length-1,0));
  assert(cold.every(({file})=>!plan.bundles.some(b=>b.members.includes(file))));
  console.log('完整游戏',plan.sha256,'原请求',count,'首次请求',cold.length);
  const hot=await visit(disk,build);assert.equal(hot.length,0);
  console.log('再开游戏复用',disk.rows.size,'项，游戏文件请求',hot.length);
  // Resume an interrupted first visit to the exact shipped groups. A
  // cached member of a garden group must not travel a second time.
  const scenery=plan.bundles.filter(g=>g.path.startsWith('web/garden'));
  assert(scenery.length>1);
  const packed=new Set(plan.bundles.flatMap(g=>g.members));
  assert.equal(packed.size,plan.bundles.reduce((s,g)=>s+g.members.length,0));
  const missing=[];
  for(const g of scenery){
    assert(g.size<=4_420_000&&g.members.length>=2);
    for(const path of g.members.slice(1)){
      disk.rows.delete(prefix+plan.digests[path]);
      missing.push(path)
    }
  }
  const resumed=await visit(disk,build);
  assert.deepEqual(resumed.map(x=>x.file).sort(),missing.sort());
  for(const g of scenery)assert(!resumed.some(x=>x.file===g.path));
  assert.equal((await visit(disk,build)).length,0);
  console.log('中断后只取回',missing.length,'项，原有单件和新包互通');
  // Lose one complete package in transit. Unrelated large assets and
  // the other bundles must only travel once.
  disk.rows.clear();
  const lost=scenery[1];
  const fallback=await visit(disk,build,{fault:p=>p===lost.path?'network':''});
  assert.deepEqual(fallback.map(x=>x.file).sort(),cold.map(x=>x.file).concat(lost.members).sort());
  assert.equal((await visit(disk,build)).length,0);
  console.log('园林包读不到时单独补全',lost.members.length,'项，其余无重下');
  const file=plan.sources[0],url=prefix+plan.digests[file];
  disk.rows.set(url,Buffer.alloc(plan.sizes[file],1));
  const healed=await visit(disk,build);
  assert.deepEqual(healed.map(x=>x.file),[file]);
  console.log('损坏一项，只取回',file);
  const prev={...plan};delete prev.bundles;
  assert.equal((await visit(disk,{...build,plan:prev})).length,0);
  disk.rows.clear();
  const partial=await visit(disk,build,{fault:name=>name===plan.bundles[1].path?'short':''});
  const changed=plan.bundles[1].members;
  assert.equal(partial.length,cold.length+changed.length);
  console.log('小素材包截断，改取',changed.length,'份原文件。组装与离线版一致。')
}
(async()=>{
  if(process.argv.includes('--game'))await entireGame();
  await bundles();
  await shareLink();
  const a=sample('向西'),b=sample('向东'),disk=memory();
  const cold=await visit(disk,a);
  assert.equal(cold.length,4);assert.equal(disk.rows.size,4);
  const local=(plan,file)=>file+'?v='+plan.digests[file].slice(0,12);
  assert(cold.every(c=>c.url===local(a.plan,c.file)));
  assert.deepEqual(await visit(disk,a),[]);
  const script='campaign/a.js';
  const delta=await visit(disk,b);
  assert.deepEqual(delta.map(c=>c.file),[script]);
  const fresh=await visit(null,b);
  assert.deepEqual(fresh.filter(c=>!cold.some(old=>old.url===c.url)),delta);
  assert(!disk.rows.has(prefix+a.plan.digests[script]));assert.equal(disk.rows.size,4);
  const hash=prefix+b.plan.digests[script];
  disk.rows.set(hash,new Uint8Array(6));
  const repaired=await visit(disk,b,{fault:(file,i)=>i===1?'bad':''});
  assert.equal(repaired.length,2);assert.equal(repaired[0].file,script);
  assert.equal(repaired[0].url,local(b.plan,script));
  assert(repaired[1].url.startsWith('https://raw.githubusercontent.com/'));
  assert(repaired[1].url.endsWith('/'+script));
  assert.equal(sha(disk.rows.get(hash)),b.plan.digests[script]);
  for(const type of ['network','short','empty']){
    const calls=await visit(disk,a,{fault:()=>type,failure:true});
    assert.equal(calls.length,3);assert(disk.rows.has(hash));
    assert.equal(calls[0].url,local(a.plan,script));
    assert(calls[1].url.startsWith('https://raw.githubusercontent.com/'));
    assert.equal(calls[2].url,calls[0].url)
  }
  const degraded=memory();
  degraded.put=async()=>{throw Error('quota')};
  assert.equal((await visit(degraded,b)).length,4);
  assert.equal((await visit(null,a)).length,4);
  const fork=await visit(memory(),b,{origin:'https://example.invalid/archive/'});
  assert(fork.every(c=>!c.url.includes('://')));
  // A single corrupted conversion after per-file verification can be
  // repaired from cache, without downloading the game twice.
  let slipped=0;
  class Once extends TextDecoder{
    decode(data){return super.decode(data)+(slipped++?'':'!')}
  }
  const rescue=memory();
  assert.equal((await visit(rescue,a,{decode:Once})).length,4);
  assert.equal(slipped,4);
  slipped=0;
  assert.equal((await visit(rescue,a,{decode:Once})).length,0);
  assert.equal(slipped,4);
  slipped=0;
  const lost=memory();
  lost.put=async()=>{throw Error('quota')};
  assert.equal((await visit(lost,a,{decode:Once,failure:true})).length,4);
  assert.equal(slipped,2);
  class Stuck extends TextDecoder{
    decode(data){return super.decode(data)+'!'}
  }
  assert.equal((await visit(rescue,a,{decode:Stuck,failure:true})).length,0);
  assert.equal((await visit(rescue,a)).length,0);
  console.log('单次转换异常用本机原件恢复。缓存缺失和持续异常仍拦截，未重复下载。');
  const wrong=sample('原路');wrong.plan.sha256='a'.repeat(64);
  await visit(disk,wrong,{failure:true});assert(disk.rows.has(hash));
  // Dummy files go through the same streaming, checksum and cache paths
  // without altering the assembled HTML.
  for(const [bytes,count,connection,expected] of [
    [1000001,8,null,6],[160001,14,null,10],[133,32,null,16],
    [200,28,{effectiveType:'3g'},6],[180,18,{saveData:true},4],[95,18,{effectiveType:'2g'},4]
  ]){
    const test=sample('一匹枣红马'),traffic={active:0,peak:0,start:[]};
    for(let i=0;i<count;i++){
      const file='campaign/night'+i+'.js',data=Buffer.alloc(bytes,i);
      test.files.set(file,data);test.plan.sizes[file]=data.length;test.plan.digests[file]=sha(data)
    }
    const calls=await visit(memory(),test,{connection,traffic});
    assert.equal(calls.length,4+count);
    // Observe slots at the start of the run, before the four tiny files
    // can refill slots freed by the last large chunks.
    assert.equal(Math.max(...traffic.start.slice(0,count)),expected);
    assert.equal(traffic.active,0)
  }
  console.log('在线载入 · 大模型 6 路、中件 10 路、小件 16 路、低速与省流量连接通过');
  // Keep ordinary requests responsive. Check independent deadlines
  // for first bytes and stalled bodies without sleeping in the test.
  const delayed=sample('五间房'),timers=[];
  const payload=Buffer.alloc(5_000_001,1),object='garden/assets/scene.bin';
  delayed.files.set(object,payload);
  delayed.plan.digests[object]=sha(payload);delayed.plan.sizes[object]=payload.length;
  let once=true;
  const recovered=await visit(null,delayed,{timers,fault:file=>{
    if(file!==object||!once)return '';
    once=false;return 'short'
  }});
  assert.equal(recovered.filter(c=>c.file===object).length,2);
  for(const ms of [20000,65000,32000,90000,57000])assert(timers.includes(ms),'timeout '+ms);
  const legacy=sample('原版');delete legacy.plan.digests;
  assert.equal((await visit(disk,legacy)).length,4);
  console.log('在线载入 · 重开、版本差异、损坏缓存、断网重试、存储禁用、配额不足、分站与整包校验通过')
})().catch(e=>{console.error(e);process.exitCode=1});
