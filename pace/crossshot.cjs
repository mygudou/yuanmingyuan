'use strict';
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 if(process.env.EVADE_GATE)return require('./evadecheck.cjs')(engine,api);
 const {cam,story}=engine;
 const {state,start,press,tap,play,step,pad,look,dt,find}=require('./roam.cjs').pilot(engine,api);
 const ward=i=>story.encounter().soldiers.find(o=>o.id===i);
 const scale=x=>Math.round(x*1000)/1000;
 const small=x=>Math.min(112,Math.max(-112,x));
 const messages=new Set();
 const shine=engine.scene.getObjectByName('烟尘与碎石').children.filter(s=>s.name==='枪口的日光');
 assert.equal(shine.length,2);
 let glances=0;
 function checkLight(){
    for(const s of shine){
       if(!s.visible)continue;
       const e=ward(s.userData.guard);
       assert(e?.seen&&e.hp&&e.visible&&e.aiming>0&&!e.shot&&!e.reload);
       assert(s.material.depthTest&&!s.material.depthWrite);
       assert(s.material.opacity>0&&s.material.opacity<=1);
       assert(Number.isFinite(s.material.rotation));
       assert(Math.abs(s.position.y-e.chest)<1.26);
       assert(Math.abs(Math.hypot(e.x-s.position.x,e.z-s.position.z)-1)<.74);
       glances++
    }
 }
 const controls=api.document.createElement('div');story.actions.options(controls);
 const preference=(key,n=controls)=>n.dataset.rule===key?n:n.children.map(c=>preference(key,c)).find(Boolean);
 function set(option,match){
   const button=preference(option);assert(button);
   for(let i=0;i<5&&!match.test(button.textContent);i++)button.click();
   assert(match.test(button.textContent))
 }
 // Start in the real courtyard and release the reins at the same flagstone.
 // Use the first time the sight goes gold as the start of a human reaction.
 const log=!!process.env.TRACE;
 function one(id,warning,after,third,hold=true,angle){
    start();if(state().fps===third)tap('KeyV');
    play(.35);
    if(pad)pad.steer(0,-1);else{press('KeyW',true);press('ShiftLeft',true)}
    play(17,q=>q.p.z<1201.75);
    if(pad)pad.steer(0,0);else{press('KeyW',false);press('ShiftLeft',false)}
    play(.41);
    press('Aim',true);play(.63);
    const bias=angle??(third?-2.25:2.21);
    function adjust(){
       const o=ward(id),s=state(),P=cam.projectionMatrix.elements;
       const p=cam.position.clone().set(o.x,o.chest,o.z).project(cam);
       const dx=Math.atan(p.x/P[0])-bias*Math.PI/180,dy=.005-Math.atan((p.y-.1)/P[5]);
       if(Math.hypot(dx,dy)<.0013)return true;
       const k=(1-s.ads*(s.fps?.63:.49))*(s.aimed?.72:1);
       look(small(dx/(.00255*k)),small(dy/(.00226*k)));
       return false
    }
    let p=0,expect=dt*.52;
    while(p<10){
       const e=ward(id);
       if(!e||e.reload)break;
       if(!p||p<.4||e.aiming>warning+.36||!e.aiming)adjust();
       if(e.aiming&&e.aiming<=warning+expect)break;
       step();p+=dt;checkLight()
    }
    const o=ward(id),origin=state(),captured=scale(o.aiming||0);
    if(hold)press('KeyF',true);
    let edge=0,slowest=1,flame=null,reach=null,lost=null,last='',steps=[],red=null,ok=0;
    for(let i=0;i*dt<3.53;i++){
       const s=step(),e=ward(id),t=scale((i+1)*dt);
       checkLight();
       const warning=find('crossFire');
       if(s.target&&s.ads>.62&&!warning.hidden){
          const words=warning.firstChild.textContent;
          messages.add(words);
          assert.doesNotMatch(words,/快闪开|找掩护|横移/)
       }
       if(s.exchange)edge+=dt;slowest=Math.min(slowest,s.focusRate);
       if(e.shot&&flame===null)flame=t;
       if(s.p.hp<origin.p.hp&&red===null)red=t;
       if(s.target&&reach===null)reach=t;
       if(reach!==null&&!s.target&&lost===null)lost=t;
       if(s.target)ok++;
       const key=[e.activity,e.seen,s.target,s.p.hp,Math.round(s.focusRate*10),Math.round(e.shot*3)].join('/');
       if(last!==key){
         steps.push([t,scale(s.elapsed-origin.elapsed),key,scale(e.aiming||0),s.steadySight.map(scale)]);
         last=key
       }
       if(reach!==null&&t-reach>=after)break
    }
    const before=state(),coin=before.target;
    assert.equal(before.shotCount,0);
    tap('Fire');step();press('Aim',false);press('KeyF',false);play(.4);
    const r=state();
    const row={id,third,captured,hold,bias,reach,lost,flame,red,ok:scale(ok*dt),edge:scale(edge),slowest:scale(slowest),after,coin,started:origin.p.hp,hp:r.p.hp,hits:r.shotHits,shots:r.shotCount,mark:ward(id)?.hp,position:scale(origin.p.z),spent:scale(origin.focusLeft)};
    assert.equal(row.shots,1);
    assert.equal(row.hits,+(row.mark<100));
    console.log('枪口',id,third?'肩后':'第一人称',hold?'屏息':'只瞄准','等',after,'秒，仍可击中',coin,
       '时间倍率',row.slowest,'开火',row.shots,'命中',row.hits);
    if(log)console.log(JSON.stringify(row));
    if(log)console.log(JSON.stringify(steps));
    story.actions.quit();
    return row
 }

 const jobs=pad?
   [[2,.45,1.05,false,false,.12],[0,.58,1.07,true,false,.55],[2,.58,1.12,true,false,-2.25],[0,.53,.9,false,false,2.21]]:
   [[0,.46,1.05,true],[2,.38,1.14,false],[2,.38,1.3,false,false,0],[0,.6,1.2,true,false,.85]];
 for(const job of jobs){
    const row=one(...job);
    assert(row.captured>0&&row.reach!=null&&row.hits===1&&row.coin,JSON.stringify(row));
    assert(row.slowest<.42&&row.edge>0)
 }
 const late=one(2,.2,3.54,true,false,.1);
 assert(late.lost&&late.flame&&late.hits===0&&!late.coin);
 assert(glances>15);assert(messages.has('他要开枪了'));
 const before=glances;
 set('flash',/关/);set('slowAim',/关/);
 const off=one(0,.6,.21,false,false,0);
 assert.equal(off.slowest,1);assert.equal(before,glances);
 assert.equal(off.edge,0);assert.equal(off.hits,1);
 console.log(pad?'触屏':'键鼠','站稳还击，两种瞄法与视角，木障挡住迟来的枪，关闪光、关慢放通过',glances,...messages);
};
