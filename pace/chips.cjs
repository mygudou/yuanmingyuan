'use strict';
// Start with two real saves and use only normal movement, weapons,
// pause controls and map markers. The whole fight is disposable.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const P=require('./teapilot.cjs')(engine,api);
 const {play,press,tap,state,step,look,select,walk,reset,find,dt,pad,leave,begin}=P;
 const {story,cam,nav}=engine;
 const key='threeGardens.rider.1860.solo';
 const book=()=>['','.ramble'].map(k=>api.localStorage.getItem(key+k));
 const front=()=>story.encounter();
 const button=k=>find('st'+k).onclick();
 const n=k=>+k.toFixed(3);
 const log=word=>{
    const q=state();
    console.log(word,n(q.elapsed),n(q.p.x),n(q.p.z),n(q.p.hp),q.ammo,q.stock,q.shotCount,q.shotHits,q.kills,q.kit.improved,
       q.ramble.trial?.result,front().soldiers.map(e=>e.id+'/'+e.activity+(e.seen?'*':'')).join(' '),find('stPrompt').textContent)
 };
 const panel=api.document.createElement('section');
 story.actions.options(panel);
 const opt=(k,n=panel)=>n.dataset.rule===k?n:n.children.map(o=>opt(k,o)).find(Boolean);
 if(opt('captions').textContent.includes('关'))opt('captions').click();
 const noise=find('stNoise');
 begin('bridge');
 leave();const saves=book();assert(saves.every(Boolean));
 function check(){assert.deepEqual(book(),saves)}
 function arrive(){
    const q=play(.61);log('门前');check();
    assert(q.mode==='play'&&q.ramble.trial&&!q.shotCount&&q.p.hp===100);
    assert.equal(q.stock,24);assert.equal(q.ammo,1);
    assert(!q.kit.improved&&q.p.z<1210);
    assert.equal(front().soldiers.filter(m=>m.hp>0).length,3);
    assert(q.target&&!q.combat);
    assert(!q.horse.canMount&&q.horse.distance<6.3)
 }
 function retry(){
    reset();tap('Escape');assert.equal(state().mode,'pause');check();
    assert(find('stRetry').textContent.includes('重来'));
    button('Retry');arrive()
 }
 button('Ramble');button('Again');arrive();
 const aimAt=e=>{
    const k=Math.tan(cam.fov*Math.PI/360),v=cam.position.clone().set(e.x,e.chest+.034,e.z).project(cam);
    const q=state(),d=(1-q.ads*(q.weapon==='pistol'?.49:.63))*(q.aimed?.72:1);
    look(Math.atan(v.x*k*cam.aspect)/(d*.00255),(Math.atan(.1*k)-Math.atan(v.y*k))/(d*.00226));
    return step()
 };
 const who=id=>front().soldiers.find(e=>e.id===id);
 const left=()=>who(0);
 const target={x:664.13,z:1186.39,chest:.928};
 aimAt(target);aimAt(target);tap('Fire');step();
 log('木片');
 assert.equal(state().shotCount,1);assert.equal(state().shotHits,0);
 assert(left().post.hit&&!who(2).post.hit&&!who(4).post);
 let before=state().elapsed,glance=0,heard='',far=0,turn=0,seen=0,still=0,loaded=false,shot=false,prev=left();
 for(let i=0;i*dt<18&&state().mode==='play';i++){
   const q=step(),e=left(),f=e.post;
   if(!noise.hidden&&noise.textContent.includes('木障旁的靴声'))heard=noise.textContent;
   assert(f&&f.hit&&!who(2).post?.hit);
   const dx=e.x-prev.x,dz=e.z-prev.z;
   if(f.checking){
      if(prev.post.checking)glance+=q.elapsed-before;
      assert(!f.other&&!e.shot&&Math.hypot(dx,dz)<1e-6);
      turn=Math.max(turn,Math.abs(f.look))
   }
   if(Math.hypot(dx,dz)>.0001){
      const a=Math.atan2(dx,dz)-e.dir;
      assert(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<.21);
      assert(f.other);assert(!e.shot)
   }
   if(e.x<663.46&&f.open){
     far++;
     if(e.seen)seen++;
     if(e.seen&&Math.abs(f.look)<.03)still++;
     if(e.shot)shot=true
   }
   if(e.reload>1&&!f.open&&!f.back&&e.x>664.34){loaded=true;break}
   prev=e;before=q.elapsed
 }
 console.log('木障',glance,heard,turn,far,seen,still,shot,loaded);
 assert(glance>.31&&glance<.55&&turn>.36);
 assert(heard&&seen>2&&still>2&&shot&&loaded);
 check();retry();
 assert(!left().post.hit&&!who(2).post.hit);
 play(3.4);check();
 assert(!left().post?.other&&!who(2).post?.other);
 console.log('守兵换边',pad?'触屏':'键鼠',dt,'脚步',heard,'先看',n(glance),'秒，回障后装填，重开未沿用上局选择')
}
