'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {capture,png}=require('./lens.cjs');
// Drive the unlocked menu through both captions at all thirty stops.
// A contact sheet keeps the guide in the same order as the six rows.
module.exports=function tour(world,{document,localStorage}){
 const {story,cam,scene,nav}=world;
 const state=()=>story.status(),press=code=>{story.actions.press(code,true);story.actions.press(code,false)};
 const byId=id=>document.getElementById(id),slot='threeGardens.rider.1860.solo';
 const old=localStorage.getItem(slot);
 const dir=process.env.LENS_DIR,match=new RegExp(process.env.LENS_MATCH||'.'),samples=[];
 const w=cam.aspect>1?226:114,h=Math.round(w/cam.aspect),width=w*5;
 const gallery=[0,1].map(()=>new Uint32Array(width*h*6));
 if(dir)fs.mkdirSync(dir,{recursive:true});

 const seen=new Set();
 byId('stWalk').click();
 assert.equal(state().mode,'tour');
 const shade=document.body.children.find(n=>n.className==='oldGardenPrint');
 for(let i=1;i<=6;i++){
   assert.ok(state().visit.menu);
   press('Digit'+i);
   const pane=byId('gardenVisit');
   const root={target:pane,pointerId:117,clientX:27,clientY:65};
   const click=()=>{pane.onpointerdown(root);pane.onpointerup(root)};
   press('KeyH');
   assert.equal(state().visit.bare,true);
   for(let k=0;k<50;k++)story.advance(.04);
   assert.equal(state().visit.elapsed,0);
   press('KeyP');assert.ok(state().photo);press('KeyP');
   pane.onpointerdown(root);pane.onpointermove({...root,clientX:101});
   pane.onpointerup(root);assert.equal(state().visit.bare,true);
   click();assert.equal(state().visit.bare,false);
   press('KeyH');press('Escape');assert.equal(state().visit.bare,false);
   press('KeyM');assert.equal(state().visit.menu,true);
   press('Digit'+i);
   for(let j=0;j<5;j++){
     const first=state().visit,site=world.plan.sites.find(s=>s.name===first.title);
     assert(site);assert.equal(first.section,i-1);assert.equal(first.stop,j);seen.add(first.title);
     const p=cam.position.clone();
     for(let k=0;k<1500;k++){
       story.advance(.04);
       if(k%75===25){
         assert.ok(cam.matrixWorld.elements.every(Number.isFinite));
         const {x,y,z}=cam.position;
         assert.ok(y>=nav.floor(x,z)+21.99,first.title);
         p.fromArray(state().visit.aim);
         assert.ok(Math.hypot(p.x-site.px,p.z-site.py)<93,first.title);
         p.project(cam);
         assert.ok(Math.abs(p.x)<.01&&Math.abs(p.y)<.01&&p.z<1,first.title)
       }
       if(k!==349&&k!==1099)continue;
       const b=+(k>500),s=state(),v=s.visit;
       assert(!s.foes.length&&!s.visibleMen.length&&!s.combat);
       assert.equal(v.title,first.title);assert.equal(!!b,v.article!==first.article);
       assert.ok(v.article.length>5&&v.article.length<60);
       press('KeyP');assert.equal(state().photo,!b);
       assert.equal(shade.hidden,!!b);assert.equal(byId('world').classList.contains('oldGardenFrame'),!b);
       const key='tour-'+i+'-'+(j+1)+'-'+b;
       if(!dir||!match.test(key))continue;
       const sample=capture(scene,cam,path.join(dir,key+'.png'),null,buf=>{
         const x0=j*w,y0=(i-1)*h;
         for(let y=0;y<h;y++)for(let x=0;x<w;x++){
           const u=Math.floor((x+.5)/w*buf.w),v=Math.floor((y+.5)/h*buf.h);
           gallery[b][(y+y0)*width+x+x0]=buf.pixels[v*buf.w+u]
         }
       });
       samples.push({...sample,title:v.title,note:v.article});
     }
   }
   console.log('导览',i,'段，累计取景',samples.length);
   assert.equal(state().visit.menu,true)
 }
 assert.equal(seen.size,30);press('Escape');assert.equal(state().mode,'intro');
 assert.equal(localStorage.getItem(slot),old);assert.equal(world.day.id,0);
 if(dir){
   fs.writeFileSync(path.join(dir,'framing.json'),JSON.stringify(samples));
   for(let i=0;i<2;i++)fs.writeFileSync(path.join(dir,'visits-'+i+'.png'),png(width,h*6,gallery[i]))
 }
 console.log('游园通过，30 景 60 段文字，1200 次镜头高度和取景中心核对，切换照片 60 次')
};
