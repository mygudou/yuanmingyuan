'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 const {story}=engine;
 const {play,press,tap,walk,state,select,look,begin,leave,record}=require('./teapilot.cjs')(engine,api);
 begin('bridge');
 const site=k=>story.actions.chartSites().find(q=>q.tea===k);
 const tell=(label)=>{const s=state();console.log(label,s.p.x,s.p.z,s.teaAction,JSON.stringify(s.tea),s.p.hp,s.stock)};
 const ask=k=>{
   const q=site(k);assert(q);
   select(q.px,q.py,q.name);console.log('路',k,walk(q=>!q.chart,450));play(.59);tell('停脚')
 };
 ask(1);
 const serial=()=>{
    const q=state();return [q.p.hp,q.stock,q.ammo,q.shotCount,q.tea.rounds,q.tea.served,q.teaAction,q.tea.doing]
 };
 const buttons=async()=>{
    const drinking=()=>{assert.equal(state().teaAction,'喝茶');tap('KeyU')};
    const cutoff=()=>{
       drinking();play(.67);assert.equal(state().tea.doing,'drink');
       press('Aim',true);play(.4);press('Aim',false);play(1.1);
       assert(!state().tea.served);assert(!state().tea.doing);
       assert.equal(state().tea.visited,0);
    };
    cutoff();drinking();play(.25);
    look(-101,-36);const {yaw,pitch}=state();
    play(.76);assert.equal(state().yaw,yaw);assert.equal(state().pitch,pitch);
    play(3.14);assert.equal(state().stock,18);assert.equal(state().tea.rounds,0);assert.equal(state().tea.visited,1);
    leave();begin();
    console.log('喝满',serial());
    for(let j=0;j<4;j++){
       const q=state(),capacity=q.stock,shots=q.shotCount;
       for(let n=0;n<capacity;n++){
          const before=state();assert(before.ammo);tap('Fire');play(1.02);
          const after=state();
          assert.equal(after.shotCount,before.shotCount+1,'no discharge '+serial());
          assert.equal(after.ammo,0);
          if(!after.reload)tap('KeyR');
          play(8,f=>f.ammo>0&&!f.reload);play(.32);
          const loaded=state();
          assert.equal(loaded.ammo,1,'load '+serial());
          assert.equal(loaded.stock,before.stock-1);
       }
       play(1.66);console.log('打完',j,serial());
       assert.equal(state().stock,0);
       assert.equal(state().shotCount,shots+capacity);
       drinking();play(4.1);let f=state();assert.equal(f.stock,16);
       assert.equal(f.tea.rounds,(j+1)*16);const log=serial().slice(0,5);
       leave();begin();console.log('又来',j,serial());assert.deepEqual(serial().slice(0,5),log);
    }
 };
 await buttons();leave();assert.equal(record().pack.shots,66);assert.equal(record().tea.rounds,64);
 console.log('总耗弹',record().pack.shots,record().tea.rounds);
}
