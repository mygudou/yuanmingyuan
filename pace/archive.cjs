'use strict';
// No real profile or download. Inspect the Blob from the actual export
// button, simulate a quota error, then another tab writing a newer run.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=['raiders','memory','checkpoints'].map(k=>fs.readFileSync(__dirname+'/../campaign/'+k+'.js','utf8')).join('\n');
const {events,chapters}=require('./route.cjs').journey();
const key='threeGardens.rider.1860.solo',layout='route-'+events.length;
const makeSlot=(id,kit)=>({pack:kit,leg:0,index:events.findIndex(e=>e.id===id),found:0,elapsed:368,kills:0,
 saved:0,loot:0,safe:98,marks:0,ride:true,weapon:'pistol',streak:0,chapterTime:7,completed:false,advantage:0});
module.exports=function archive(api,storage){
 const {gardenRecord,makeCampaignStorage,makeCampaignTransfer}=vm.runInNewContext(
   source+'\n;({gardenRecord,makeCampaignStorage,makeCampaignTransfer})',{localStorage:api.localStorage});
 const current=makeSlot(23,{...gardenRecord(),hp:53,cloth:1,loadLong:0,smokeWait:11,roadBook:'l----------'});
 const previous=makeSlot(5,gardenRecord());
 const data={layout,version:5,slot:current,backup:previous,best:1};
 const bad=JSON.stringify({...data,slot:{...current,pack:{...current.pack,hp:0}}});
 const codec=makeCampaignTransfer({events,chapters,read:()=>data,accept:()=>assert.fail()});
 const original=JSON.stringify(data),portable=codec.decode(codec.encode());
 const old={...current};delete old.pack;delete old.advantage;
 for(const [version,tag] of [[undefined,layout],[4,undefined],[4,layout]]){
   const p=codec.local({slot:old,version,layout:tag,best:1},'slot',2);
   assert.equal(p.slot.index,current.index);assert.equal(p.slot.pack.cloth,2)
 }
 for(const version of [2,3]){
   const slot=codec.local({slot:{...old,index:23},version,best:1},'slot',1).slot;
   assert.equal(slot.index,current.index)
 }
 assert.throws(()=>codec.local(JSON.parse(bad),'slot',1));
 assert.equal(codec.local(JSON.parse(bad),'backup',1).slot.index,previous.index);
 assert.equal(portable.slot.pack.hp,53);
 for(const line of ['{','null','{}',JSON.stringify({...data,version:6}),JSON.stringify({...data,layout:'route-500'})]){
   storage.set(key,line);
   const book=makeCampaignStorage(key,layout);
   assert.equal(book.open(),null);
   assert.ok(book.issue&&!book.retry&&!book.write(current,1,null));
   assert.equal(storage.get(key),line)
 }
 const variant=process.env.ARCHIVE_CASE||'race';
 assert.ok(['race','bad','denied'].includes(variant));
 let blocked=variant==='denied',file=null;
 const {getItem:get,setItem:set}=api.localStorage;
 storage.set(key,variant==='bad'?bad:original);
 api.localStorage.getItem=k=>{
   if(variant==='denied'&&k===key)throw Error('read denied');
   return get(k)
 };
 api.localStorage.setItem=(k,v)=>{
   if(blocked&&k===key)throw Error('quota');
   set(k,v)
 };
 api.URL=class extends URL{
   static createObjectURL(blob){
     if(blob.type==='application/json'){file=blob;return 'blob:local-checkpoint'}
     return super.createObjectURL(blob)
   }
 };
 api.setTimeout=(...args)=>setTimeout(...args).unref();
 const by=id=>api.document.getElementById('st'+id);
 const click=id=>by(id).fire({type:'click',currentTarget:by(id)});
 async function exported(){
   file=null;click('ExportSave');assert(file,by('SaveStatus').textContent);
   const result=await file.text();
   assert.equal(JSON.parse(result).version,5);assert.doesNotMatch(result,/"backup"/);
   return codec.decode(result).slot
 }
 return async function verify({story,scene,cam}){
   const a=story.actions,pick=require('./migration.cjs').filePicker(story,api);
   const tap=k=>{a.press(k,true);a.press(k,false)};
   const step=(n=1)=>{for(let i=0;i<n;i++){story.advance(.04);story.after()}return story.status()};
   const choose=async()=>{
     assert(await pick.select(codec.encode()));assert.equal(by('ApplySave').textContent,'仅在本页读入');pick.op('ApplySave')
   };
   if(variant!=='race'){
     assert(!by('StorageWarning').hidden);
     if(variant==='bad'){
       by('StorageWarning').click();assert.equal(by('Recover').textContent,'找回上次战役');
       by('Recover').click();a.continue();a.next();assert.equal(step(2).id,5);
       tap('Escape');a.quit()
     }
     await choose();a.continue();a.next();assert.equal(step(3).id,23);
     tap('KeyX');assert(!step(80).ride);tap('Escape');
     by('AtlasWarning').click();
     assert.equal((await exported()).ride,false);
     assert.equal(storage.get(key),variant==='bad'?bad:original);
     console.log(variant,'原件未动，本页读入、第 2 章下马、暂停导出通过');return
   }
   assert(by('StorageWarning').hidden);
   a.continue();a.next();
   let s=step(4);assert.equal(s.id,23);assert(s.ride);
   assert.equal(s.p.hp,53);assert.equal(s.kit.roadBook,'l----------');
   blocked=true;tap('KeyX');s=step(80);assert(!s.ride);assert(a.saveIssue());
   if(process.env.LENS_DIR){
     fs.mkdirSync(process.env.LENS_DIR,{recursive:true});
     require('./lens.cjs').capture(scene,cam,process.env.LENS_DIR+'/archive.png')
   }
   tap('Escape');assert.equal(story.mode,'pause');assert(!by('AtlasWarning').hidden);
   by('AtlasWarning').click();
   const checkpoint=await exported();
   assert.equal(checkpoint.ride,false);assert.equal(checkpoint.pack.hp,53);
   assert.equal(checkpoint.pack.loadLong,0);assert.equal(checkpoint.pack.smokeWait,11);
   assert.equal(checkpoint.pack.roadBook,'l----------');
   assert.equal(storage.get(key),original);
   click('RetrySave');assert.match(by('SaveStatus').textContent,/请导出/);
   blocked=false;click('RetrySave');assert.equal(a.saveIssue(),'');
   const persisted=JSON.parse(storage.get(key));
   assert(!persisted.slot.ride);assert.equal(persisted.backup.index,previous.index);
   const other=JSON.stringify({...data,best:11});
   storage.set(key,other);
   a.quit();a.recover();assert.match(a.saveIssue(),/别处/);assert.equal(storage.get(key),other);
   by('StorageWarning').click();assert.equal((await exported()).index,previous.index);
   await choose();a.continue();a.next();assert.equal(step(3).id,23);
   tap('KeyX');assert(!step(82).ride);
   assert.equal(storage.get(key),other);
   console.log('五种异常原件、五种旧格式、下马拒写、暂停导出、重试、两页冲突、仅本页读入通过')
 }
};
