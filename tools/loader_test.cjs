// Exercise the actual Pages loader with a tiny, deterministic release.
// No live requests, persistent browser storage or localhost server.
'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
const loader=fs.readFileSync(path.join(__dirname,'../web/play.js'),'utf8');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const site='https://mygudou.github.io/yuanmingyuan/';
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
async function visit(cache,build,{fault=()=>'',failure=false,origin=site,connection,traffic,timers}={}){
  const {files,html,plan}=build,calls=[],errors=[],nodes={};
  let written;
  const get=id=>nodes[id]??={};
  const api={
    navigator:{connection},Blob,TextDecoder,TextEncoder,Response,FileReader:Reader,AbortController,URL,performance,crypto:webcrypto,
    setTimeout(callback,ms){
      timers?.push(ms);
      return setTimeout(callback,ms)
    },clearTimeout,location:new URL(origin),console:{error:e=>errors.push(String(e))},
    caches:{open:async key=>{
      if(!cache)throw Error('blocked');
      assert.equal(key,'three-gardens-v1:'+new URL(origin).pathname);return cache
    }},
    document:{getElementById:get,querySelector:get,open(){},close(){},write(x){written=x}},
    async fetch(url){
      if(url==='web/manifest.json')return Response.json(plan);
      const file=[...files.keys()].find(name=>url.split('?')[0].endsWith(name));
      assert(file,url);calls.push({file,url});
      const value=files.get(file);
      if(traffic){
        traffic.active++;
        traffic.peak=Math.max(traffic.peak,traffic.active);
        traffic.start.push(traffic.active);
        await new Promise(r=>setTimeout(r,4));
        traffic.active--
      }
      switch(fault(file,calls.length)){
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
    assert.deepEqual(errors,[]);assert.equal(written,html);assert.equal(get('progress').value,100)
  }
  return calls
}
(async()=>{
  const a=sample('向西'),b=sample('向东'),disk=memory();
  assert.equal((await visit(disk,a)).length,4);assert.equal(disk.rows.size,4);
  assert.deepEqual(await visit(disk,a),[]);
  const script='campaign/a.js';
  const delta=await visit(disk,b);
  assert.deepEqual(delta.map(c=>c.file),[script]);
  assert(!disk.rows.has(prefix+a.plan.digests[script]));assert.equal(disk.rows.size,4);
  const hash=prefix+b.plan.digests[script];
  disk.rows.set(hash,new Uint8Array(6));
  const repaired=await visit(disk,b,{fault:(file,i)=>i===1?'bad':''});
  assert.equal(repaired.length,2);assert.equal(repaired[0].file,script);
  assert(repaired[0].url.startsWith('https://raw.githubusercontent.com/'));
  assert.equal(repaired[1].url,script+'?v='+b.plan.sha256.slice(0,12));
  assert.equal(sha(disk.rows.get(hash)),b.plan.digests[script]);
  for(const type of ['network','short','empty']){
    const calls=await visit(disk,a,{fault:()=>type,failure:true});
    assert.equal(calls.length,3);assert(disk.rows.has(hash))
  }
  const degraded=memory();
  degraded.put=async()=>{throw Error('quota')};
  assert.equal((await visit(degraded,b)).length,4);
  assert.equal((await visit(null,a)).length,4);
  const fork=await visit(memory(),b,{origin:'https://example.invalid/archive/'});
  assert(fork.every(c=>!c.url.includes('://')));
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
