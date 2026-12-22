'use strict';
// Controller regression only. Chapter select, fresh start and the first
// landmark all run normally. In particular the test has to walk up to, stop
// at, operate and walk past the actual object (also test holding W against it).
const assert=require('node:assert/strict');
// Both side gates share a collision radius for walking and crouching.
// Use the real garden mesh. The bearing may point sideways to clear the
// jamb, but must never point back out of the gate once we're inside it.
function checkSideDoors(nav){
 const read=name=>require('node:fs').readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
 const {make,side}=require('node:vm').runInNewContext(read('guide')+'\n'+read('openings')+
    '\n;({make:makeGardenGuide,side:gardenSideDoor})',{performance});
 const {route,events}=require('./route.cjs').journey();
 const task=events[0],g=make(nav,{free:()=>true},route);
 let sampled=0;
 for(const center of [648,690]){
   const before=sampled;
   for(let i=0;i<=30;i++)for(let j=-10;j<=10;j++){
     const x=center+.12*j,z=1207+.2*i,y=nav.floor(x,z);
     if(!nav.clear(x,z,y,.4))continue;
     const p={x,z,y},door=side(p);
     assert(door);g.reset();
     for(const blocked of [0,.2]){
       g.update(p,1,task.i,.04,blocked,false,door);
       const target=g.target(1);
       assert(!g.waiting&&target[1]<=z+.001&&Math.abs(target[0]-center)<.01,`${x},${z} → ${target}`);
       assert.match(g.readGround(p,0,1,task,[]),/小门/);
     }
     sampled++
   }
   assert(sampled-before>300,'侧门取样不足')
 }
 console.log('东西小门，正常和贴门框辨路通过',sampled,'处')
}
module.exports=async function test({story,top,nav,scene},{document}){
 const a=story.actions,dt=Number(process.env.DT||.04);
 const six=[1,3,7,13,16,22],subset=process.env.STARTS?.split(',').map(Number);
 function play(ch,how,fresh=false){
   const keys=new Set();
   function drive(...list){
     for(const k of keys)if(!list.includes(k)){a.press(k,false);keys.delete(k)}
     for(const k of list)if(!keys.has(k)){a.press(k,true);keys.add(k)}
   }
   if(fresh)a.start();else a.chapter(ch-1);
   assert.equal(story.mode,'brief');a.next();
   let balance=0;
   let before,stopped=0,saw=false,acted,shot=false,thrown=false,turn=0,low=false,s,game=0;
   for(let i=0;i<57/dt;i++){
     s=story.status();
     if(s.mode==='coda'||s.transit)drive();
     else if(s.opening)drive(...(s.moment.phase==='reach'?['KeyE']:[]));
     else{
       assert.equal(s.mode,'play');assert.equal(s.chapter+1,ch);
       before??=s;game+=dt;
       const r=s.pathStart;
       if(!six.includes(ch)&&ch!==10)assert.equal(r,null,'the stock flock is gone');
       else assert.ok(r,'missing physical encounter in '+ch);
       if(r?.visible)saw=true;
       if(ch===3&&how==='talk'&&r?.work>0){
         const rack=scene.getObjectByName('药架 · 铜箍木托');
         assert(rack?.parent.visible);
         if(r.work<.27&&rack.parent.rotation.z<-.14)balance|=1;
         if(r.work>.85&&Math.abs(rack.parent.rotation.z)<.02)balance|=2;
         if(balance!==3){
           const steps=scene.getObjectByName('园路遗迹').children[0];
           const {x,y,z}=steps.position;
           for(const u of [-.87,0,.87]){
             const height=nav.floor(x+Math.sin(steps.rotation.y)*u,z+Math.cos(steps.rotation.y)*u,y);
             assert(Math.abs(height-y)<.13,'杖印跨了石阶')
           }
         }
       }
       if(r?.move)acted??=s;
       const meters=Math.hypot(s.p.x-before.p.x,s.p.z-before.p.z);
       if(r&&!s.boating&&!r.move&&s.p.speed<.09&&r.near)stopped+=dt;
       if(s.p.hp>0&&meters>=(r?7:5)&&(!r||r.passed&&acted)&&(!s.boating||s.crossing.guard>=1)){
         if(r){
           assert(saw);
           assert.equal(r.move,how,ch+' '+JSON.stringify(r));
           if(!s.boating&&how==='talk'&&ch!==22)assert(stopped>.38,'did not need to stop '+ch);
           assert.equal(acted.shotCount-before.shotCount,+(how==='gun'));
           assert.equal(before.ammo-acted.ammo,+(how==='gun'));
           if(how==='gun')assert(acted.kit.noise>12);
           if(ch===10)assert.equal(s.crossing.firstWatch,({rush:11,soft:15,gun:8})[how]);
           if(how==='talk'){
              if(ch===1)assert.equal(acted.holdFor,before.holdFor-6);
              if(ch===3){
                assert.equal(acted.kit.cloth,before.kit.cloth+1);
                assert.equal(balance,3,'药架应当由歪斜到平稳')
              }
              if(ch===7)assert.equal(acted.kit.cloth,before.kit.cloth-1);
              if(ch===13)assert(acted.advantage===1&&acted.signalCut&&acted.foes.filter(q=>q[0]>0).length<before.foes.length);
              if(ch===16)assert(acted.kit.horse.panic>before.kit.horse.panic&&s.ride);
              if(ch===22)assert(acted.intel)
           }
           if(how==='known'){
             assert.equal(ch,1);
             assert(stopped>.69&&stopped<2.3,'gate should lift for a player holding forward');
             assert.equal(acted.holdFor,before.holdFor);
             assert.equal(acted.kit.noise,before.kit.noise)
           }
           if(ch===22&&how==='soft')assert(stopped>7,'pressing forward never opened the gate');
           if(ch===16&&how==='shield')assert.equal(acted.p.hp,before.p.hp-12);
           if(how==='rush'&&ch!==10)assert(acted.hot)
         }
         drive();a.quit();return how+' '+game.toFixed(1)+'s'
       }
       const held=[];
       let move=true;
       if(!s.boating&&s.route.length){
         const [x,z]=s.route[0],delta=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw;
         const angle=Math.atan2(Math.sin(delta),Math.cos(delta));
         a.look(angle/(.00255*(1-s.ads*.63)),(.105-s.pitch)/(.00226*(1-s.ads*.63)));
         move=Math.abs(angle)<.43
       }
       if(r&&!r.move){
         if(s.taken&&!s.boating){
            assert(!s.mayAnswer,'question covering the active gate');
            assert(document.getElementById('stWhisper').hidden)
         }
         if(how==='gun'&&(!shot||s.boating)&&game>.23){held.push('Fire');shot=true}
         if(s.boating&&how==='soft'&&game>.2&&game<.37)held.push('Fire')
         if(how==='lure'&&!thrown&&game>.36){
            a.look(1.09/.00255,0);held.push('KeyJ');thrown=true
         }
         if(how==='talk'&&r.near){
           if(ch===22){
             // A very short touch can end before the next game frame.
             if(!r.lit){a.press('KeyU',true);a.press('KeyU',false)}
             move=false
           }else if(stopped>.45||r.work>0)held.push('KeyU')
         }
         if(how==='rush'&&ch===22&&r.near)held.push('KeyU');
         if(how==='shield'&&r.near)held.push('KeyL');
         if(how==='soft'||how==='rush'&&ch===7){
           if(ch===22){
             // Miss several cycles deliberately. A delayed conversation
             // must not take over the lamp or count this as a silence.
             if(stopped>18&&r.near){
               const hint=document.getElementById('stPrompt').textContent;
               if(!turn&&hint.includes('等两声'))turn=1;
               if(turn===1&&hint.includes('灯灭了')&&s.p.speed<.2)turn=2;
               move=turn===2
             }
           }else if(s.boating){if(s.crossing.distance>5.95&&s.crossing.pace>.26)move=false}
           else if(ch===7&&!r.move){
             // Arriving already crouched can succeed by chance. Stand at
             // the rope, wait for a low interval, then make the decision
             // from the same hint the player sees, including when late.
             if(r.near&&stopped>.21&&!turn){
               const hint=document.getElementById('stPrompt').textContent;
               if(hint.includes('停！等铃'))low=true;
               if(low&&(how==='rush'||hint.includes('绳高了')))turn=1
             }
             if(r.near&&stopped>.21&&!turn)move=false;
             if(turn&&!s.crouch)held.push('KeyC')
           }else if(s.ride){if(!low&&r.near){low=true;held.push('KeyC')}}
           else if(!s.crouch)held.push('KeyC')
         }
       }
       if(s.taken&&!s.ride)held.push('KeyE');
       if(move)held.push('KeyW');
       drive(...held)
     }
     top.clock.value=i*dt;story.advance(dt)
   }
   throw Error(JSON.stringify({ch,how,stopped,r:s.pathStart,speed:s.p.speed,ride:s.ride,blocked:s.navBlock,mode:s.mode}))
 }
 for(let ch=1;ch<=24;ch++){
   if(subset&&!subset.includes(ch))continue;
   const cases=six.includes(ch)?['talk','lure','gun',...(ch===1?['known']:[]),...([1,7,16,22].includes(ch)?['soft']:[]),...(ch===16?['shield']:[]),...([7,22].includes(ch)?['rush']:[])]:ch===10?['soft','rush','gun']:['road'];
   console.log('第'+ch+'章',cases.map(method=>play(ch,method)).join(' / '))
 }
 if(!subset||subset.includes(1)){
   checkSideDoors(nav);
   console.log('新开场',play(1,'talk',true))
 }
 console.log('按章检查前进、阻挡、引开、开火、交涉及后果通过')
}
