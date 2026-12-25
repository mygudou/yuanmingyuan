'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
 if(process.env.HOMECALL)return require('./homewalk.cjs')(engine,api);
 const {story}=engine,{localStorage}=api;
 const {play,tap,walk,state,select,pad,begin,leave,look,step,record,find}=require('./teapilot.cjs')(engine,api);
 function pour(k){
   const shop=engine.scene.getObjectByName(site(k).name),man=shop.children.find(c=>c.userData.storyHold);
   const pot=shop.getObjectByName(k===4?'木勺':'茶壶'),track=man.userData.storyHold;
   const hand=engine.cam.position.clone(),handle=hand.clone(),tip=hand.clone();
   let points=0,delta=0,lowest=100,longest=0;
   man.userData.storyHold=function(side,arm,pole){
      track.call(this,side,arm,pole);if(side>0)hand.copy(arm.wrist)
   };
   try{
      tap('KeyU');
      for(let i=0;i<184;i++){
         story.advance(.01);
         if(i<33||i>171)continue;
         const knuckle=man.localToWorld(hand);
         if(k===4){
            const stick=shop.getObjectByName('木勺柄');
            assert(stick);
            stick.localToWorld(tip.set(0,-.5,0));stick.localToWorld(handle.set(0,.5,0));
            const length=tip.distanceTo(handle);
            lowest=Math.min(lowest,length);longest=Math.max(longest,length);
            handle.lerp(tip,.046/length)
         }else pot.localToWorld(handle.set(0,.278,0));
         const diff=handle.distanceTo(knuckle);
         points++;delta=Math.max(delta,diff)
      }
   }finally{man.userData.storyHold=track}
   console.log('手与柄',k,points,delta);
   if(k===4)assert(lowest>.4089&&longest<.4091);
   assert(points>=135&&delta<.004);
 }
 function hammer(){
   const shop=engine.scene.getObjectByName('铜匠茶炉');
   assert(shop);
   const hammer=shop.getObjectByName('铜锤'),pot=shop.getObjectByName('歪尾小鱼 · 豁口碗');
   const face=engine.cam.position.clone(),stud=face.clone(),miss=[Infinity,Infinity];
   let frames=0;
   for(let j=0;j<168;j++){
      const q=state(),time=q.tea.phase*1.71;
      if(hammer.visible&&pot.visible){
         const i=time<.785?0:1;
         hammer.localToWorld(face.set(0,-.052,.154));
         pot.localToWorld(stud.set(.005,.055,.085));
         const gap=face.distanceTo(stud);
         if(gap<miss[i])miss[i]=gap;
         frames++;
         if(Math.abs(time-(.51+i*.5))<.0005)assert(gap<.003,'落锤对不上铜钉')
      }
      story.advance(.01)
   }
   console.log('锤头与铜钉',frames,miss);assert(frames>80);
   assert(miss.every(d=>d<.003));
 }
 const via=!pad,first=begin(via||process.env.RED_TIE?'bridge':'lake');let total=0;
 const site=k=>story.actions.chartSites().find(q=>q.tea===k);
 const tell=(label)=>{const s=state();console.log(label,s.p.x,s.p.z,s.teaAction,JSON.stringify(s.tea),s.p.hp,s.stock)};
 const ask=k=>{
   const q=site(k);assert(q);
   select(q.px,q.py,q.name);const d=walk(q=>!q.chart,600,q=>!q.foes.some(e=>e[0]&&e[1]<44));total+=d;console.log('路',k,d);play(.59);tell('停脚')
 };
 const sip=k=>{
   ask(k);
   assert.equal(state().teaAction,k===4?'喝粥':'喝茶');
   if(pad)tap('KeyU');else pour(k);
   play(3.84);tell('喝过');assert((state().tea.visited&k)===k)
 };
 const act=(key,bowl)=>{
   assert.equal(state().teaAction,key);tap('KeyU');
   if(key==='锔碗')hammer();
   play(2.49);tell(key);assert.equal(state().tea.bowl,bowl)
 };
 if(process.env.RED_TIE){
   // Travel in the actual world between the table, an empty yard
   // and the old position, without editing the save or moving the gun.
   const mark=label=>{
     const q=state(),t=q.ramble.sleeve;
     console.log(label,q.p.x.toFixed(2),q.weapon,q.shotCount,q.stock,q.ammo,q.kit.loadShort,
       find('stLoadVerb').textContent,t?.source||'-',t?.cuff||'-',q.nextGrip||'-');
     assert.equal(q.stock+q.shotCount+q.kit.loadLong+q.kit.loadShort,20+q.tea.rounds)
   };
   assert(!state().ramble.sleeve);
   sip(1);mark('喝茶');
   assert(state().ramble.sleeve?.source==='tea'&&state().stock===18);
   leave();assert.deepEqual(record().sleeve,{source:'tea'});
   begin('clock');mark('换地');
   for(let i=0;i<6;i++){look(0,-94);step()}
   tap('Fire');play(1.64);
   mark('空长枪');assert.equal(state().shotCount,1);
   assert.equal(state().kit.loadShort,1);
   assert.equal(find('stLoadVerb').textContent,'快装');
   tap('KeyR');play(.87);tap('KeyR');play(.32);
   mark('收手');assert(state().nextGrip&&state().stock===18);
   leave();assert.deepEqual(record().sleeve,{source:'tea',cuff:'rifle'});
   begin();mark('读回');
   assert.equal(state().ramble.sleeve.cuff,'rifle');
   assert.equal(find('stLoadVerb').textContent,'续装');
   tap('SwapGun');play(.4);assert.equal(state().weapon,'pistol');
   tap('Fire');play(.96);mark('空短铳');assert.equal(find('stLoadVerb').textContent,'装填');
   tap('SwapGun');play(.4);assert.equal(state().weapon,'rifle');
   tap('KeyR');play(.36);assert(state().reload>0&&state().reload<1.76);
   play(1.88,q=>!!q.ammo);mark('用完');
   assert(state().ammo===1&&state().stock===17&&!state().ramble.sleeve);
   play(2.58);leave();assert(!record().sleeve);
   begin('bridge');assert(!state().ramble.sleeve);
   sip(1);mark('再扎');assert.equal(state().ramble.sleeve.source,'tea');
   assert.equal(state().stock,17);leave();
   console.log('PASS',pad?'触屏':'键鼠','喝茶、换地、开一枪、续装、旧进度与再扎一包');return
 }
 if(!first.ride){tap('KeyX');play(3.71)}
 if(via)sip(1);
 sip(4);act('捎碗',1);leave();begin();assert.equal(state().tea.bowl,1);
 if(via){sip(2);act('锔碗',2);leave();begin();assert.equal(state().tea.bowl,2)}
 sip(1);act('放碗',via?4:3);leave();begin();
 assert.equal(state().tea.bowl,via?4:3);assert.equal(state().p.hp,100);
 console.log('捎碗',via?'铜钉':'歪尾鱼',Math.round(total));leave();
}
