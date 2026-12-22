'use strict';
// An isolated Chrome, no debugging port or game dependencies. The HTTP server
// exposes just the rebuilt page. CDP is a private pipe to this child only.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const root=path.resolve(__dirname,'..'),game=path.join(root,'public/game.html');
const defaultShots=path.join(root,'.redesign-run/shots/round2');
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const mapping={Escape:27,Space:32,Enter:13,Tab:9,ControlLeft:17,ShiftLeft:16,ArrowUp:38,ArrowDown:40,ArrowLeft:37,ArrowRight:39};
const codeOf=name=>/^[A-Za-z]$/.test(name)?'Key'+name.toUpperCase():/^\d$/.test(name)?'Digit'+name:name;
async function open({binary=process.env.CHROME_BINARY||chrome,headless=true,chapters=true,width=1280,height=720,deviceScaleFactor=1,shots=defaultShots}={}){
 if(!fs.existsSync(game))throw Error('请先运行 python3 campaign/rebuild.py');
 if(!fs.existsSync(binary))throw Error('未找到 Chrome，请设置 CHROME_BINARY');
 fs.mkdirSync(shots,{recursive:true});
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'garden-chrome-'));
 const server=http.createServer((req,res)=>{
  if(req.url==='/favicon.ico'){res.writeHead(204).end();return}
  if(req.url!=='/game.html'||req.method!=='GET'){res.writeHead(404).end();return}
  const stream=fs.createReadStream(game);
  stream.on('open',()=>res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"connect-src 'self' data: blob:; frame-src 'none'; object-src 'none'"}));
  stream.on('error',e=>res.destroy(e));res.on('close',()=>stream.destroy());stream.pipe(res)
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port+'/game.html#open=1';
 const child=spawn(binary,[
   '--user-data-dir='+profile,'--remote-debugging-pipe','--no-first-run','--no-default-browser-check',
   '--disable-background-networking','--disable-component-update','--disable-domain-reliability',
   '--disable-sync','--disable-extensions','--disable-default-apps','--no-pings','--disable-breakpad',
   '--use-mock-keychain','--password-store=basic','--disable-features=Translate,MediaRouter,OptimizationHints',
   '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--force-device-scale-factor=1',
   '--window-size='+width+','+height,'--lang=zh-CN',
   ...(headless?['--headless=new','--mute-audio']:[]),'about:blank'
 ],{stdio:['ignore','ignore','pipe','pipe','pipe']});
 let log='',pending='',id=0,session,ended=false,closing;
 const waiters=new Map(),errors=[],warnings=[],pressed=new Set();
 const problem=(a,s)=>{if(a.length<100)a.push(String(s).slice(0,600))};
 child.stderr.setEncoding('utf8').on('data',x=>{log=(log+x).slice(-1600)});
 child.stdio[3].on('error',e=>problem(errors,e));
 child.stdio[4].setEncoding('utf8').on('data',s=>{
   pending+=s;let pos;
   while((pos=pending.indexOf('\0'))>=0){
     const msg=JSON.parse(pending.slice(0,pos));pending=pending.slice(pos+1);
     if(msg.id){const callback=waiters.get(msg.id);if(callback)callback(msg);continue}
     const p=msg.params;
     if(msg.method==='Runtime.exceptionThrown')problem(errors,p.exceptionDetails.exception?.description||p.exceptionDetails.text);
     if(msg.method==='Runtime.consoleAPICalled'&&['error','warning','assert'].includes(p.type))
       problem(p.type==='warning'?warnings:errors,p.args.map(v=>v.description??v.value).join(' '));
     if(msg.method==='Log.entryAdded'&&['error','warning'].includes(p.entry.level))
       problem(p.entry.level==='error'?errors:warnings,p.entry.text);
     if(msg.method==='Inspector.targetCrashed'||msg.method==='Target.targetCrashed')problem(errors,msg.method)
   }
 });
 child.on('exit',()=>{ended=true;for(const cb of [...waiters.values()])cb({error:{message:'Chrome exited '+log}})});
 const call=(method,params={},sid=session,ms=90000)=>new Promise((resolve,reject)=>{
   if(ended)return reject(Error('Chrome closed '+log));
   const i=++id,timer=setTimeout(()=>{waiters.delete(i);reject(Error('CDP timeout '+method+' '+log))},ms);
   waiters.set(i,({result,error})=>{clearTimeout(timer);waiters.delete(i);if(error)reject(Error(method+': '+error.message));else resolve(result)});
   child.stdio[3].write(JSON.stringify({id:i,method,params,...(sid?{sessionId:sid}:{})})+'\0')
 });
 function close(){
   if(closing)return closing;
   return closing=(async()=>{
     process.off('SIGINT',stop);process.off('SIGTERM',stop);
     if(!ended)await call('Browser.close',{},null,3000).catch(()=>{});
     for(let i=0;!ended&&i<60;i++)await pause(75);
     if(!ended){child.kill('SIGTERM');await Promise.race([once(child,'exit'),pause(2500)])}
     server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
     if(ended)fs.rmSync(profile,{force:true,recursive:true,maxRetries:5,retryDelay:100})
   })()
 }
 const stop=()=>close().finally(()=>process.exit(0));
 process.on('SIGINT',stop);process.on('SIGTERM',stop);
 const js=async(expression)=>{
   const {result,exceptionDetails:e}=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});
   if(e)throw Error(e.exception?.description||e.text);return result.value
 };
 const until=async(f,ms=25000,step=120)=>{
   const deadline=Date.now()+ms;let val;
   do{val=await f();if(val)return val;await pause(step)}while(Date.now()<deadline);
   throw Error('未等到画面 '+String(f).slice(0,170))
 };
 const resize=async(w,h,deviceScaleFactor=1)=>{
   await call('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor,mobile:false});width=w;height=h
 };
 const status=()=>js('document.body.innerText.replace(/\\n+/g," | ").slice(0,1200)');
 const buttons=()=>js('Array.from(document.querySelectorAll("button")).filter(b=>b.getClientRects().length&&b.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(b=>[b.id,b.innerText])');
 let x=0,y=0,buttonsDown=0;
 const mouse=async(type,px,py,button='none')=>{
   const mask={none:0,left:1,right:2,middle:4}[button];
   if(type==='mousePressed')buttonsDown|=mask;
   if(type==='mouseReleased')buttonsDown&=~mask;
   await call('Input.dispatchMouseEvent',{type,x:px,y:py,button,buttons:buttonsDown,clickCount:mask?1:0,pointerType:'mouse'});
   x=px;y=py
 };
 const move=(a,b)=>mouse('mouseMoved',a,b);
 const look=(u,v)=>move(x+u,y+v);
 const click=async(a,b,button='left',time=55)=>{await move(a,b);await mouse('mousePressed',a,b,button);await pause(time);await mouse('mouseReleased',a,b,button)};
 const hit=async(selector)=>{
   const pos=await js('(()=>{const q='+JSON.stringify(selector)+';const b=q.startsWith("#")?document.querySelector(q):[...document.querySelectorAll("button")].find(b=>b.innerText.trim()===q&&b.offsetWidth);if(!b?.offsetWidth)return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');
   if(!pos)throw Error('按钮不在画面中 '+selector);await click(...pos)
 };
 const key=async(name,on)=>{
   const code=codeOf(name);
   if(pressed.has(code)===on)return;
   if(on)pressed.add(code);else pressed.delete(code);
   const vk=mapping[code]??code.slice(-1).charCodeAt(0),k=code.startsWith('Key')?code.slice(3).toLowerCase():code.startsWith('Digit')?code.slice(5):code==='Space'?' ':code.replace(/Left$/,'');
   await call('Input.dispatchKeyEvent',{type:on?'rawKeyDown':'keyUp',code,key:k,windowsVirtualKeyCode:vk,modifiers:(pressed.has('ShiftLeft')?8:0)|(pressed.has('ControlLeft')?2:0)})
 };
 const down=(k)=>key(k,true),up=(k)=>key(k,false);
 const release=async()=>{for(const code of [...pressed])await up(code);for(const [name,bit]of [['left',1],['right',2],['middle',4]])if(buttonsDown&bit)await mouse('mouseReleased',x,y,name)};
 const hold=async(names,ms=95)=>{let list=Array.isArray(names)?names:names.split('+');for(const k of list)await down(k);try{await pause(ms)}finally{for(const k of list.reverse())await up(k)}};
 const shot=async(name,clip)=>{
   if(!/^[\w.-]+$/.test(name))throw Error('截图名称只用英数字、点、短横和下划线');
   const file=path.join(shots,name+'.png');
   const p=await call('Page.captureScreenshot',{format:'png',fromSurface:true,...(clip?{clip:{scale:1,...clip}}:{})});
   fs.writeFileSync(file,Buffer.from(p.data,'base64'));return file
 };
 const fps=(ms=5000)=>js('new Promise(done=>{const t=[];function step(v){t.push(v);if(v-t[0]<'+Number(ms)+'){requestAnimationFrame(step);return}const dt=t.slice(1).map((s,i)=>s-t[i]).sort((a,b)=>a-b),p=a=>+dt[Math.min(dt.length-1,Math.floor(dt.length*a))].toFixed(2);done({fps:+(1000*(t.length-1)/(v-t[0])).toFixed(2),frames:t.length-1,ms:Math.round(v-t[0]),median:p(.5),p95:p(.95),long:dt.filter(x=>x>50).length})}requestAnimationFrame(step)})');
 const chapter=async(n)=>{
   if(!chapters||!Number.isInteger(n)||n<1||n>24)throw Error('请选择 1 至 24 章');
   await release();
   if(!await js('!!document.getElementById("stOpen")?.offsetWidth&&!!document.getElementById("stDrill")?.offsetWidth'))
     await js('window.expansion.story.actions.quit();void 0');
   await js('window.expansion.story.actions.chapter('+(n-1)+');void 0');await pause(360)
 };
 const load=async()=>{
   await release();
   const before=await js('performance.timeOrigin');
   if(await js('location.href')===url)await call('Page.reload',{ignoreCache:true});
   else await call('Page.navigate',{url});
   await until(()=>js('performance.timeOrigin!=='+before+' && location.href==='+JSON.stringify(url)).catch(()=>false),90000,200);
   let limit=Date.now()+55000;
   await until(async()=>{
     const q=await js(`(()=>{
       const paint=e=>e?.checkVisibility({opacityProperty:true,visibilityProperty:true});
       for(const b of document.querySelectorAll('button')){
         if(!paint(b)||!['新战役','战役首页','重看尾声','继续战役'].includes(b.innerText.trim()))continue;
         const r=b.getBoundingClientRect();
         if(b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))return true
       }
       const load=document.getElementById('load');
       return paint(load)?load.innerText:''
     })()`).catch(()=>null);
     if(q===true)return true;
     if(q?.includes('载入未完成'))throw Error(q+' '+errors.slice(-2).join('\n'));
     if(Date.now()>limit){
       console.warn('等待游戏',q,errors.slice(0,3),warnings.slice(-2),log.slice(-420));
       limit=Date.now()+25000
     }
   },100000,550);
   return status()
 };
 try{
   const {targetInfos}=await call('Target.getTargets');
   const tab=targetInfos.find(x=>x.type==='page');
   const {targetId}=tab||await call('Target.createTarget',{url:'about:blank'});
   session=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId;
   for(const dom of ['Page','Runtime','Log'])await call(dom+'.enable');
   // Only our isolated off-screen tab. Keep rAF alive when the host
   // display goes idle. Never focus an existing application or profile.
   if(headless)await call('Emulation.setFocusEmulationEnabled',{enabled:true});
   await resize(width,height,deviceScaleFactor);
   if(chapters)await call('Page.addScriptToEvaluateOnNewDocument',{source:'if(location.origin==='+JSON.stringify(new URL(url).origin)+'&&!sessionStorage.getItem("roster")){sessionStorage.setItem("roster","1");localStorage.setItem("threeGardens.rider.1860.solo",JSON.stringify({version:4,best:23,slot:{index:0,leg:0,elapsed:0}}))}'});
   const version=(await call('Browser.getVersion',{},null)).product;
   const b={version,url,profile,call,js,load,resize,chapter,errors,warnings,shot,fps,mouse,move,look,click,hit,down,up,hold,key,release,pressed,buttons,status,until,pause,close,get log(){return log},get ended(){return ended},get size(){return[width,height]}};
   await load();return b
 }catch(e){await close();throw e}
}
module.exports={open,pause};
if(require.main===module)(async()=>{
 const args=process.argv.slice(2),n=Number(args.find(x=>/^\d+$/.test(x))||0),show=args.includes('--show');
 const b=await open({headless:!show,chapters:!!n});
 try{
   console.log(b.version,b.url,b.size);
   if(n)await b.chapter(n);
   if(n&&!await b.js('document.getElementById("stType").innerText.includes("简报")'))throw Error("无法进入第 "+n+" 章");
   if(show){console.log('请在测试窗口操作，完成后在终端按 Ctrl+C。');while(!b.ended)await pause(500);return}
   await b.hit('#stMain');await b.pause(2400);
   if(n)await b.hold('w',950);
   console.log('实测',await b.fps(5000));
   console.log(await b.shot('check-'+(n||'new')+'-'+Date.now()),b.errors,b.warnings.slice(0,4));
   if(b.errors.length)process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
