'use strict';
const assert=require("node:assert/strict");
module.exports=async(engine,api)=>{
 const {story,day,scene,cam}=engine;
 const {pad,play,state,look,step,press,tap,find,reset,dt}=require('./roam.cjs').pilot(engine,api);
 const men=()=>story.encounter().soldiers;
 const key='threeGardens.rider.1860.solo';
 const old=api.localStorage.getItem(key);
 // Read the rendered triangles independently from the faster sampler
 // used by the sentry. An angular guess would see through the pillar.
 function lightUnder(m){
   const mesh=scene.getObjectByName('巡夜 · 石上灯影');
   if(!m||!mesh?.visible)return 0;
   const g=mesh.geometry,p=g.attributes.position.array,c=g.attributes.color.array,indices=g.index.array;
   let v=0;
   for(let i=0;i<indices.length;i+=3){
     const a=3*indices[i],b=3*indices[i+1],z=3*indices[i+2];
     const ax=p[b]-p[a],az=p[b+2]-p[a+2],bx=p[z]-p[a],bz=p[z+2]-p[a+2];
     const det=ax*bz-az*bx;
     if(Math.abs(det)<.0001)continue;
     const u=m.x-p[a],w=m.z-p[a+2];
     const x=(u*bz-w*bx)/det,y=(w*ax-u*az)/det;
     if(x<0||y<0||x+y>1)continue;
     v=Math.max(v,c[a]*(1-x-y)+c[b]*x+c[z]*y)
   }
   return v*mesh.material.opacity
 }
 function sky(id){
   tap('Escape');play(.19);assert.equal(state().mode,'pause');
   const area=find('stPage').children.find(e=>e.id==='stSkies');
   const choice=area.children.find(e=>e.dataset.sky===String(id));
   assert(choice&&!choice.disabled);choice.click();assert.equal(state().mode,'play');
   play(.15);assert.equal(day.id,id)
 }
 let total=0,clean=0;
 for(const offset of [.16,-.18]){
   reset();story.actions.quit();story.actions.goOutside('gate');play(.18);
   if(day.id!==4)sky(4);
   if(!state().crouch)tap('KeyC');play(.27);assert(state().crouch);
   const advance=go=>pad?pad.steer(0,go?-1:0):press('KeyW',go);
   advance(true);play(25,q=>q.p.z<1203);advance(false);play(.34);
   assert(Math.abs(state().p.z-1203)<1.1);
   const models=[];
   scene.traverse(o=>{if(o.visible&&/^(英军|法军) · [0-9]+$/.test(o.name))models.push(o)});
   const h=()=>men().find(e=>e.beacon);
   assert(h());play(.2);look(offset/.00255,0);play(.13);tap('KeyJ');play(.14);
   const action=()=>find('stHand').children.find(e=>e.dataset.key==='KeyJ'&&!e.hidden);
   if(pad)assert.equal(action()?.dataset.wait,'5 秒');
   const bodies=new Map(),v=()=>cam.position.clone().set(0,0,0);
   let hold=0,peak=0,seen=0,lit=0,sampled=0,travel=0,rig,barrel;
   const words=new Set(),lengths={};
   for(let j=0;j*dt<9.58;j++){
     const q=step(),a=men(),g=a.find(e=>e.beacon);
     assert(!q.combat&&g&&q.shotCount===0);
     // The file may look towards a clink at any time. Check where the
     // visible uniform is facing each time the boots actually advance.
     for(const e of a){
       const model=models.find(o=>o.visible&&Math.hypot(o.position.x-e.x,o.position.z-e.z)<.07);
       assert(model);
       const before=bodies.get(e.id);bodies.set(e.id,e);
       if(!before)continue;
       const dx=e.x-before.x,dz=e.z-before.z,d=Math.hypot(dx,dz);
       if(d>.005){
         const r=model.rotation.y;
         assert(dx*Math.sin(r)+dz*Math.cos(r)>.77*d,'查探时横着滑');
         travel+=d
       }
     }
     const call=story.encounter().fileCall?.say;if(call)words.add(call);
     const s=g.beacon;
     if(s.lift>0){
       hold++;peak=Math.max(peak,s.lift);
       const ring=scene.getObjectByName('巡夜 · 提环');
       assert(g.inquiry?.handle<.012&&ring?.parent.visible);
       const p=ring.localToWorld(v()),guard=ring.parent.parent;
       assert(Math.hypot(p.x-s.x,p.y-s.y-.247,p.z-s.z)<.004);
       if(!rig){
         guard.traverse(o=>{if(o.skeleton?.bones.length>=17)rig=o.skeleton});
         barrel=guard.getObjectByName('步枪');assert(rig&&barrel);
         const bind=k=>v().setFromMatrixPosition(rig.boneInverses[k].clone().invert());
         for(const k of [5,8])lengths[k]=bind(k).distanceTo(bind(k+1))+bind(k+1).distanceTo(bind(k+2))
       }
       for(const k of [5,8]){
         const shoulder=rig.bones[k].getWorldPosition(v()),wrist=rig.bones[k+2].getWorldPosition(v());
         assert(shoulder.distanceTo(wrist)<=lengths[k]+.003);
         if(k===8)assert(wrist.distanceTo(barrel.localToWorld(v().set(-.047,-.058,.278)))<.112)
       }
     }
     const mate=a.find(e=>e.inquiry?.role==='probe');
     if(!mate||mate===g||!['approach','inspect'].includes(mate.inquiry.phase))continue;
     const light=lightUnder(mate);
     seen++;if(light>.037)lit++;
     if(g.inquiry?.lighting!=null){
       const mesh=scene.getObjectByName('巡夜 · 石上灯影');
       assert(Math.abs(g.inquiry.wash*mesh.material.opacity-light)<.0002);
       sampled++
     }
   }
   assert(peak===1&&hold*dt>1&&sampled*dt>.44);
   assert(words.has('借个亮，照照脚底。')&&words.size>=2);
   assert(travel>2&&seen*dt>1.6&&lit>.78*seen,[travel,seen,lit]);
   assert.equal(h().beacon.lift,0);
   total+=seen;clean+=lit;
   if(pad)assert(!action()?.dataset.wait);
   sky(1);assert(!h()&&!scene.getObjectByName('巡夜 · 石上灯影').visible);
   assert.equal(api.localStorage.getItem(key),old);reset()
 }
 console.log(pad?'竖屏':'键鼠','大宫门两侧掷瓷，查探脚步、借光、提环、枪托、灯影与收灯通过',clean+'/'+total)
}
