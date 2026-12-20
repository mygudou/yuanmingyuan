'use strict';
// Run: electron pace/horse.cjs [public/game.html] [mounted|foot|ferry|portrait|baseline]
// Reuse the tactical player, normal gameplay input and a disposable profile.
// These probes never edit a save, position, task, RNG result or game script.
const {app, BrowserWindow}=require('electron');
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const game=path.resolve(process.argv[2]||path.join(__dirname,'../public/game.html'));
const scenario=process.argv[3]||'mounted';
if(!['mounted','foot','ferry','portrait','baseline'].includes(scenario))throw Error('Unknown scenario');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'gardens-horse-'));
app.setPath('userData',profile);
app.setPath('logs',path.join(profile,'logs'));
app.dock?.hide();
const clean=()=>fs.rmSync(profile,{recursive:true,force:true});
app.on('will-quit',clean);
for(const flag of ['disable-renderer-backgrounding','disable-backgrounding-occluded-windows','disable-background-timer-throttling']){
 app.commandLine.appendSwitch(flag);
}
app.whenReady().then(async()=>{
 const size=scenario==='portrait'?{width:390,height:844}:{width:1152,height:704};
 const win=new BrowserWindow({show:false,useContentSize:true,...size,webPreferences:{contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
 const page=win.webContents;
 page.setAudioMuted(true);
 page.on('render-process-gone',(_,why)=>{console.error(why);clean();app.exit(2)});
 page.on('console-message',evt=>{
   if(evt.message.startsWith('@@horse ')) console.log(evt.message.slice(8));
   if(evt.message.startsWith('@@{"kind":"warn"')||evt.level==='error') console.error(evt.message.slice(0,400));
 });
 await win.loadFile(game,{hash:'open=1'});
 const pilot=fs.readFileSync(path.join(__dirname,'pilot.js'),'utf8');
 const run=fs.readFileSync(path.join(__dirname,'horse.js'),'utf8');
 const result=await page.executeJavaScript('('+run+')(async(settings,window)=>{'+pilot+'},'+JSON.stringify(scenario)+')');
 console.log(JSON.stringify(result));
 app.quit();
}).catch(e=>{console.error(e.message.slice(-1500));clean();app.exit(1)});
