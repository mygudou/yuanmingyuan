'use strict';
// Local campaign verification. No server. Only the public campaign controller
// and delivery HTML are used. A fresh browser profile prevents save changes.
const {BrowserWindow,app}=require('electron');
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const file=path.resolve(process.argv[2]||path.join(__dirname,fs.existsSync(path.join(__dirname,'../public/game.html'))?'../public/game.html':'../yuanmingyuan/public/game.html'));
const mode=process.argv[3]||'tactical',name=process.argv[4]||'test';
if(!/^(field|assist|sprint|ride|manual|resume|mixed|fixed|tactical|stealth|escort|passage)$/.test(mode)||!/^[A-Za-z0-9_-]+$/.test(name))throw Error('invalid parameters');
const hash=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const temp=fs.mkdtempSync(path.join(path.resolve('.'),'profile-'));

app.setPath('userData',temp);app.setPath('logs',path.join(temp,'logs'));app.dock?.hide();
app.on('will-quit',()=>{try{fs.rmSync(temp,{recursive:true,force:true})}catch{}});
for(const key of ['disable-renderer-backgrounding','disable-backgrounding-occluded-windows','disable-background-timer-throttling'])app.commandLine.appendSwitch(key);
app.commandLine.appendSwitch('force-device-scale-factor','1');
let win;
app.whenReady().then(async()=>{
 win=new BrowserWindow({show:false,width:1152,height:704,webPreferences:{backgroundThrottling:false,contextIsolation:true,nodeIntegration:false}});
 win.webContents.setAudioMuted(true);
 win.webContents.on('render-process-gone',(_,d)=>{console.error(d);app.exit(2)});
 win.webContents.on('console-message',evt=>{
   if(evt.message.startsWith('@@')) {
     let s=JSON.parse(evt.message.slice(2));
     if(s.kind==='progress')fs.writeFileSync(name+'.partial.json',JSON.stringify({hash,...s.result}));
     else console.log(new Date().toTimeString().slice(0,8),JSON.stringify(s))
   }else if(evt.level==='error')console.error(evt.message.slice(0,440))
 });
 await win.loadFile(file,{hash:'open=1'});
 const renderer=fs.readFileSync(path.join(__dirname,'pilot.js'),'utf8');
 const out=await win.webContents.executeJavaScript('(async(settings)=>{'+renderer+'})('+JSON.stringify({mode,dt:0.04,stop:process.env.UNTIL?Number(process.env.UNTIL):null,random:8321})+')');
 fs.writeFileSync(name+'.json',JSON.stringify({hash,...out}));
 console.log('complete',JSON.stringify(out.end));
 if(!out.end.pass)process.exitCode=1;
 app.quit();
}).catch(e=>{console.error(e);app.exit(2)});
