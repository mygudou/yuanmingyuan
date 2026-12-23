'use strict';
// Inspect the real detached scenes submitted to the renderer. This checks
// buffer choices and shared assets, not pixel output or physical VRAM.
const assert=require('node:assert/strict');
module.exports=function display(engine,{document}){
 const {story,renderer}=engine,a=story.actions;
 const low=!!process.env.LOW;
 // A cut may be interrupted before a single frame has played. Merely
 // requesting a roof must not replace the hall under the player's feet.
 const {palace,cam}=engine,view=cam.clone();
 view.position.set(1757,1.46,1645);palace.update(view);
 const levels=palace.active.map(o=>[o.level,o.visual]),details=palace.details;
 const gate=palace.prepareLevel('大宫门',2),hall=palace.prepareLevel('正大光明殿',2);
 assert(gate&&hall&&!gate.parent&&!hall.parent);
 assert.equal(palace.prepareLevel('大宫门',2),gate);
 assert.equal(details,palace.details);
 for(const [i,o] of palace.active.entries()){
   assert.equal(o.level,levels[i][0]);assert.equal(o.visual,levels[i][1])
 }
 const current=name=>palace.active.find(o=>o.row[5]===name);
 view.position.set(669,2,1234);palace.update(view);
 assert.equal(current('大宫门').visual,gate);
 view.position.set(669,8,1144);palace.update(view);
 assert.equal(current('正大光明殿').visual,hall);
 assert.equal(palace.details,hall.children[0].userData.hall);
 palace.update(cam);
 console.log('预备建筑不替换当前场景，转入西夹道和焚园复用实物');
 if(!low)require('./porch.cjs')(engine);
 const menu=document.createElement('div');a.options(menu);
 function option(el){return el.dataset.rule==='vis'?el:el.children.map(option).find(Boolean)}
 const quality=option(menu);
 if(low){quality.click();quality.click()}
 assert.equal(engine.quality,low?0:1);
 let room,draws=0,prior;
 renderer.extensions.has=key=>key==='EXT_color_buffer_float';
 renderer.render=scene=>{
   draws++;
   const hall=scene.getObjectByName('大水法 · 临时行殿');
   if(hall)room=hall
 };
 for(const name of ['prologue','audience']){
   room=null;draws=0;
   a.replayShot(name);assert.equal(story.mode,'coda');
   story.advance(.04);story.after();
   assert.ok(room);
   assert.equal(draws,low?1:2);
   const sun=room.getObjectByName('帘外柔光'),lights=room.children.filter(o=>o.isSpotLight);
   assert.equal(lights.length,2);
   for(const l of lights)assert.equal(l.shadow.mapSize.x,low?768:name==='prologue'?1536:2048);
   const maps=new Set(),objects=new Set();
   let pixels=0;
   for(const item of room.children){
     if(!item.isMesh)continue;
     const image=item.material.map?.image;
     if(!image)continue;
     objects.add(item.geometry);
     if(!maps.has(image)){
        maps.add(image);pixels+=image.width*image.height
     }
   }
   const has=(w,h)=>[...maps].some(c=>c.width===w&&c.height===h);
   assert.ok(has(1280,1280)&&has(low?1792:3584,low?768:1536));
   assert.ok(low?pixels<8000000:pixels>15000000);
   console.log(name,low?'低配':'自动',draws,'次绘制，光源阴影边长',lights[0].shadow.mapSize.x,
     maps.size,'幅独立纹理，共',pixels,'像素。原尺寸 RGBA 约',+(pixels/262144).toFixed(2),'MiB');
   if(prior){
     assert.notEqual(sun,prior.sun);assert.notEqual(room,prior.room);
     assert.equal(maps.size,prior.maps.size);
     for(const image of maps)assert.ok(prior.maps.has(image));
     for(const geometry of objects)assert.ok(prior.objects.has(geometry));
     console.log('两场演出共享',objects.size,'份带纹理的几何。镜头、场景和灯具各自独立')
   }
   prior={maps,objects,room,sun};
   a.press('Escape',true);a.press('Escape',false);
   assert.equal(story.mode,'intro');assert.ok(!renderer.getRenderTarget())
 }
};
