'use strict';
// Fresh profile and real inputs. The only observations the driver can
// make are painted text, visible button rectangles and the console log.
// No save, map coordinates, objective indexes or controller readbacks.
const assert=require('node:assert/strict');
const {open}=require('./chrome.cjs');
function visibleText(){
 const visible=e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true});
 const onPage=r=>r.height>0&&r.width>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth;
 const buttons=[],lines=[];
 for(const e of document.querySelectorAll('button')){
   if(!visible(e))continue;
   const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
   if(onPage(r)&&e.contains(document.elementFromPoint(x,y)))buttons.push({label:e.innerText.trim(),x,y})
 }
 const nodes=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),range=document.createRange();
 while(nodes.nextNode()){
   const n=nodes.currentNode,s=n.nodeValue.trim(),e=n.parentElement;
   if(!s||!e||e.closest('script,style,svg,noscript')||!visible(e))continue;
   range.selectNodeContents(n);
   if(Array.from(range.getClientRects()).some(onPage))lines.push(s)
 }
 return {text:lines.join(' ').replace(/\s+/g,' '),buttons}
}
function screenDevice(b){
 return {
   screen:()=>b.js('('+visibleText+')()'),
   click:b.click,down:b.down,up:b.up,pause:b.pause,shot:b.shot,
   fire:async()=>{
     await b.mouse('mousePressed',640,360,'left');
     try{await b.pause(90)}finally{await b.mouse('mouseReleased',640,360,'left')}
   }
 }
}
async function play({screen,click,down,up,pause,shot,fire}){
 let last='';
 async function waitFor(match,ms=8000){
   const until=Date.now()+ms;
   do{
     const page=await screen();last=page.text;
     const found=match(page);if(found)return found;
     await pause(85)
   }while(Date.now()<until);
   throw Error('等待 '+match+' 超时。刚才看见 '+last.slice(0,410))
 }
 const read=async(re,ms)=>{
   try{return await waitFor(p=>p.text.match(re),ms)}
   catch(error){throw new Error('读屏 '+re+' '+error.message)}
 };
 async function choose(re){
   const b=await waitFor(p=>p.buttons.find(n=>re.test(n.label)));
   console.log('点',b.label);await click(b.x,b.y);await pause(265)
 }
 async function hold(key,until,ms){
   await down(key);
   try{await read(until,ms)}finally{await up(key)}
 }
 const snap=async label=>{
   console.log(label,(await screen()).text.slice(0,258));await shot('10-screen-'+label)
 };
 const rounds=/(?:鸟枪|倒药|送弹|通条压实|添引药)\s*([01])\s*发\s*备弹\s*(\d+)/;
 const ammo=async()=>{const [,n,p]=await read(rounds);return [+n,+p]};
 await choose(/^新战役$/);await choose(/^(?:从头)?出发$/);
 await read(/弯腰拾枪/,120000);await snap('ground');
 const pickup=(await read(/按住 ([A-Z]) 弯腰拾枪/))[1];
 await hold(pickup,rounds);
 const full=await ammo();assert.equal(full[0],1);
 await hold('w',/按住 [A-Z] 报马号/);
 const signal=(await read(/按住 ([A-Z]) 报马号/))[1];
 await snap('bar');await hold(signal,/上驷院.*枣红/);
 await read(/侍卫先把人撤了|前院少守/);await snap('call');
 assert.deepEqual(await ammo(),full);
 // The middle gate leaves a clear line of fire. Step out of the
 // opening to the stone lion on the right, measuring the sidestep
 // by the change on the player's distance display.
 const metres=/(\d+) 米/;
 const start=Number((await read(metres))[1]);
 await down('d');
 try{await waitFor(p=>Number(p.text.match(metres)?.[1])>=start+7)}
 finally{await up('d')}
 await pause(275);await snap('cover');
 assert.deepEqual(await ammo(),full);
 await fire();await read(/装填|一发打完/);await snap('empty');
 assert.deepEqual(await ammo(),[0,full[1]]);
 const load=(await read(/([A-Z]) 装填/))[1];
 const reload=async()=>{await down(load);await pause(88);await up(load)};
 // A second trigger pull on an empty chamber starts loading.
 await fire();await read(/一 ?· ?倒药/,7000);
 assert.deepEqual(await ammo(),[0,full[1]]);
 await read(/二 ?· ?送弹/,7000);
 await reload();await read(/收手.*装填中断/);await snap('interrupted');
 assert.deepEqual(await ammo(),[0,full[1]]);
 await reload();
 // The first operation was finished before taking the hand away.
 for(const step of ['送弹','通条压实','上火帽|添引药']){
   const re=new RegExp('(?:一|二|三|四) ?· ?(?:'+step+')');
   await read(re,7000);
   console.log('装填',last.match(re)[0])
 }
 await read(/鸟枪\s*1\s*发/);await snap('loaded');
 assert.deepEqual(await ammo(),[1,full[1]-1]);
 await down('Escape');await pause(98);await up('Escape');
 await read(/战役暂停/);await choose(/^继续战役$/);await pause(456);
 assert.deepEqual(await ammo(),[1,full[1]-1]);
 console.log('只看画面通过。拾枪、报马号、侧移、击发、空枪、中断、装填和恢复。')
}
if(require.main===module)(async()=>{
 const b=await open({chapters:false});
 try{
   await play(screenDevice(b));assert.deepEqual(b.errors,[])
 }catch(err){
   console.error(b.errors);await b.shot('10-screen-failed').catch(()=>{});throw err
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
module.exports={visibleText,screenDevice,play};

