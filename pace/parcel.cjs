'use strict';
// Walk across the real courtyard with the ordinary map, pickup, key and
// touch handlers. A menu selection is only input, never a fabricated save.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story}=engine;
 const {start,play,look,press,tap,walk,reset,state,select,step,dt,pad,find}=require('./roam.cjs').pilot(engine,api);
 const tag=pad?'触屏':'键鼠',items=()=>story.actions.chartSites().filter(q=>q.bit&&q.kind==='临行一物');
 const store=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo'));
 const panel=api.RiderParcel={show(){},hide(){},clear(){this.choice=0},choice:0};
 const say=(word)=>{
    const q=state();
    console.log(word,q.mode,q.id,q.p.x.toFixed(2),q.p.z.toFixed(2),q.parcel,q.stock,JSON.stringify(q.kit.parcel),q.kit.horse.trust.toFixed(2),q.fork?.id,q.chart?.name)
 };
 function open(first){
    panel.choice=first;const q=start();
    assert.equal(panel.choice,0);
    assert.equal(q.stock,10+(first===1?6:0));
    assert.deepEqual(items().map(s=>s.bit),[1,2,4].filter(n=>n!==first));
    assert.equal(q.kit.parcel?.first??0,first);
    assert.deepEqual(store().slot.pack.parcel,q.kit.parcel);
    assert.equal(store().slot.pack.reserve,q.stock);
    assert.equal(find('stHeart').classList.contains('plated'),first===2);
    say('带上'+first);return q
 }
 function take(bit){
    const item=items().find(f=>f.bit===bit);assert(item,'缺少地点 '+bit);
    const {px:x,py:z,order}=item;
    assert(engine.nav.clear(x,z,engine.nav.floor(x,z),.67));
    const q=state(),at=select(x,z,item.name);
    console.log(tag,item.name,'路程',at.distance?.toFixed(1));
    walk(s=>s.parcel===bit||!s.chart,112);play(.37);
    say('到达');const nearby=state();
    assert.equal(nearby.parcel,bit,JSON.stringify([nearby.p,nearby.horse,nearby.fork,nearby.combat,find('stPrompt').textContent]));
    if(pad)assert(find('stHand').children.some(b=>!b.hidden&&b.dataset.key==='KeyU'&&b.textContent===order),
      find('stHand').children.filter(b=>!b.hidden).map(b=>b.textContent).join(' '));
    press('Aim',true);play(.29);assert.equal(state().parcel,0);press('Aim',false);play(.49);
    assert.equal(state().parcel,bit);tap('KeyU');play(.32);
    say('捎上');const got=state();
    assert.equal(got.stock,q.stock+(bit===1?6:0));assert.equal(got.parcel,0);
    assert(!items().some(f=>f.bit===bit));
    assert(got.kit.parcel.held&bit);
    const a=store().slot;
    assert(a.pack.parcel.held&bit);assert.equal(a.pack.reserve,got.stock);
    if(bit!==4){tap('KeyU');play(.38);assert.equal(state().stock,got.stock)}
 }
 function follow(){
   reset();story.actions.quit();panel.choice=1;
   story.actions.continue();story.actions.next();play(.39);
   assert.equal(state().mode,'play');say('续档')
 }
 // Returning home, changing one's mind and opening another campaign
 // must not put any of the pending items into the existing bag.
 open(4);const old=store().slot;
 story.actions.quit();panel.choice=1;story.actions.start();
 assert.deepEqual(store().slot,old);story.actions.quit();assert.deepEqual(store().slot,old);
 follow();assert.equal(state().stock,10);assert.equal(state().kit.parcel.held,4);
 take(1);take(2);
 assert.equal(state().kit.parcel.held,7);
 follow();assert.equal(state().stock,16);assert.equal(state().kit.parcel.held,7);
 assert.equal(items().length,0);
 const a=state();
 tap('KeyX');play(.6);assert.equal(state().fork.id,4);walk(s=>s.tied,160);tap('KeyX');play(12,q=>q.kit.parcel.used&4);
 say('解缰');assert(state().kit.parcel.used&4);assert(state().kit.horse.trust>a.kit.horse.trust+.25);
 const calm=state().kit.horse.trust;play(4);assert.equal(state().kit.horse.trust,calm);
 open(1);assert(store().backup?.pack.parcel);
 take(4);assert.equal(state().kit.parcel.held,5);
 open(0);assert.equal(state().kit.parcel,undefined);assert.equal(items().length,3);
 // The post withdraws at the end of the holding action, even if a
 // volley missed. Observe two real hits in one round. A timeout or a
 // withdrawal is never accepted as proof that the plate was spent.
 const go=on=>pad?pad.steer(0,on?-1:0):(press('KeyW',on),press('ShiftLeft',on));
 let witnessed=false;
 for(let n=0;n<7&&!witnessed;n++){
   if(n){reset();story.actions.quit()}
   open(2);
   go(true);play(18,q=>q.p.z<1194.4||q.kit.parcel.used===2||q.p.hp<100);go(false);
   play(15,q=>q.kit.parcel.used===2||q.p.hp<100);
   assert.equal(state().p.hp,100,'the first shot must not cause a wound');
   if(!state().kit.parcel.used){console.log('这一轮没打到镜面');continue}
   say('抵枪');
   assert.equal(state().kit.parcel.used,2);
   step();assert(!find('stHeart').classList.contains('plated'));
   go(true);play(5,q=>q.p.z<1192.4||q.p.hp<100);go(false);
   play(14,q=>q.p.hp<100);
   const after=state();
   console.log('下一枪',tag,after.p.x.toFixed(1),after.p.z.toFixed(1),after.p.hp,after.elapsed.toFixed(2),
     story.encounter().soldiers.map(e=>e.id+e.activity+Math.round(e.dist)).join(' '));
   assert.equal(after.kit.parcel.used,2);
   if(after.p.hp<100){
     assert.equal(after.p.hp,68,'full rifle damage on the next hit');
     witnessed=true
   }
 }
 assert(witnessed,'must observe an unprotected second hit during the same engagement');
 reset();story.actions.quit();
 const kept=store();
 panel.choice=1;story.actions.practise();play(.75);
 assert.equal(panel.choice,1);assert.deepEqual(store(),kept);
 assert.equal(items().length,0);assert(!find('stHeart').classList.contains('plated'));
 story.actions.quit();assert.deepEqual(store(),kept);
 console.log('临行',tag,'取回三样、换开局、旧档继续、抵弹一次、豆香安马通过')
};
