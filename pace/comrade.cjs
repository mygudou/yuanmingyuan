'use strict';
// Walk into the first encounter, fire once and decide what happens next.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {cam,story}=engine;
 const {start,state,look,step,press,tap,reset,play,pad,dt,find}=require('./roam.cjs').pilot(engine,api);
 const v=cam.position.clone();
 const project=(e,lift=0)=>v.set(e.x,e.chest+lift,e.z).project(cam);
 const clamp=x=>Math.min(127,Math.max(-127,x));
 function forward(on){
   if(pad)pad.steer(0,on?-1:0);
   else{press('KeyW',on);press('ShiftLeft',on)}
 }
 function right(on){
   if(pad)pad.steer(on?1:0,0);
   else press('KeyD',on)
 }
 function enter(shoulder,z,late=0,x=0){
   start();if(state().fps===shoulder)tap('KeyV');
   assert.equal(state().fps,!shoulder);
   play(.24+late);forward(true);play(28,s=>s.p.z<=z);forward(false);
   if(x){right(true);play(2,s=>s.p.x>=x);right(false)}
   play(x?.22:.29);
   assert.equal(state().p.hp,100)
 }
 function follow(e,lift=0){
   const t=project(e,lift),m=cam.projectionMatrix.elements,q=state();
   const dx=Math.atan(t.x/m[0]),dy=-Math.atan((t.y-.1)/m[5]);
   const gain=(1-q.ads*(q.fps&&q.weapon==='rifle'?.63:.49))*(q.aimed?.72:1);
   look(clamp(dx/(.00255*gain)),clamp(dy/(.00226*gain)));
   return step()
 }


 // The guard can hear a man to one side and turn his head. He must
 // then see the raised hand through the real board and smoke tests.
 function visibility(){
   const fs=require('node:fs');
   const src=['streets','combatfx','comrade'].map(n=>fs.readFileSync(__dirname+'/../campaign/'+n+'.js','utf8')).join('\n');
   const {streets,smoke,aid}=new Function(src+'\nreturn {streets:makeStreets,smoke:makeGardenSmoke,aid:makeGardenComrade}')();
   const {cos,sin,PI}=Math,T={Group:engine.Group,Vector3:engine.Vector3};
   let cases=0;
   for(const dt of [1/60,.04,.095])for(let j=0;j<8;j++)for(const test of ['open','low','high','smoke','turned','far','hurt','running','aim','shot']){
     const r=j*PI/4,s=sin(r),c=cos(r),y=j%2?3.1:.023;
     const site=(d,h=0)=>new T.Vector3(6.64+d*s,y+h,17.15+d*c);
     const cloud=smoke(),wood=streets(T,new T.Group(),engine.nav);
     const tall=test==='high',far=test==='far';
     const actor={...site(far?17:9),aidHands:{signalAt:site(far?17:9,1.326)},hp:100,dir:r+1};
     const h=tall?1.68:.87;
     if(tall||test==='low')wood.place({...site(4.5,h/2),h:h/2,d:.29,w:.7,c,s});
     if(test==='smoke'){cloud.cast(site(4.5));cloud.tick(.57)}
     const guest={...site(0),dir:r+(j%2?1:-1)*(test==='turned'?PI:2.066),hp:100};
     if(test==='running')guest.relief={state:'run'};
     if(test==='aim')guest.sighted=site(3);
     if(test==='hurt')guest.stun=.9;
     const a=actor.buddy={accepted:10,phase:'hand',wave:1};
     let cries=0,eyes=0;
     const scene=aid(T,engine.nav,wood,(u,v)=>{
       eyes++;
       return !cloud.blocked(u,v)&&wood.reach(u,v)>=u.distanceTo(v)-.045
     },(kind,speaker)=>{assert.equal(kind,'palmCall');assert.equal(speaker,actor);cries++});
     let sees=null,head=0;
     for(let n=0;n*dt<1.94;n++){
       const t=10+n*dt;
       scene.call(actor,[actor,guest],t);
       if(test==='shot'&&t>10.4)a.broken=true;
       sees=scene.glance(guest,t,dt,y+1.47);
       head=Math.max(head,Math.abs(guest.hailYaw||0));
       if(sees){assert(t>10.446);break}
     }
     assert.equal(cries,1);
     assert(head<=.971);
     if(test==='open'||test==='low'){
        assert.equal(sees,actor);assert(head>.597&&eyes>0)
     }else{
        assert(!sees,test);
        if(tall||test==='smoke')assert(head>.87&&eyes>0,test);
        if(far||test==='hurt'||test==='aim')assert.equal(head,0)
     }
     cases++
   }
   console.log('抬手',cases,'组，近远、背向、烟雾、木板、火线上都分得清')
 }
 visibility();

 // Use the game vectors, camera, hierarchy and physics. No GPU surface
 // is needed for a collision with the porch or a bounced roll.
 function supplies(){
   const fs=require('node:fs'),T={Vector3:engine.Vector3,Group:engine.Group,Quaternion:cam.quaternion.constructor,
     Mesh:engine.Group,MeshLambertMaterial:class{},CylinderGeometry:class{},BoxGeometry:class{},
     TubeGeometry:class{},CatmullRomCurve3:class{}};
   const make=new Function(fs.readFileSync(__dirname+'/../campaign/dressing.js','utf8')+'\nreturn makeGardenDressing')();
   const group=new T.Group(),motion={floor:()=>0,line:()=>true};
   const view=cam.clone(),v=(...a)=>new T.Vector3(...a);
   const kit={cloth:3};
   const from=v(0,0,0);
   let time=21,received=0,roof=false,smoke=false;
   const streets={reach:(a,b,n)=>roof&&b.y>1.76?0:n};
   const rolls=make(T,group,motion,streets,()=>true,()=>smoke);
   function pair(id,x,z){
      const f={unit:{root:{visible:true}}};
      return {x,y:0,z,number:id,hp:1,buddy:{aim:0,home:v(x,0,z),met:true,joint:v(x,.61,z),pad:v(x,.37,z),f,clasp:1,phase:'hand'}}
   }
   const plan=(e,p=from)=>{
      view.position.set(p.x,1.68,p.z);view.lookAt(v(e?.x||p.x,.83,e?.z??p.z-3));
      view.updateMatrixWorld();
      return rolls.plan(e,p,0,1.68,view,kit.cloth)
   };
   function run(n){
     while(n--){time+=.04;rolls.tick(.04,time,()=>received++)}
   }
   const first=pair(0,-1,-12),second=pair(2,1,-5),third=pair(4,0,-9);
   roof=true;assert(!plan(first));roof=false;
   smoke=true;assert(!plan(first));smoke=false;
   assert(!plan(pair(2,0,-18.4)));assert(!plan(pair(2,0,-1.5)));
   const a=plan(first);assert.equal(rolls.act(a,kit,time),'give');
   assert.equal(rolls.act(a,kit,time),'');assert(!plan(second));
   run(11);first.buddy=null;run(59);
   assert.equal(rolls.report().stage,'ground');
   assert.equal(rolls.act(plan(second),kit,time),'give');
   run(12);second.buddy=null;run(63);
   assert.equal(rolls.report().stage,'ground');
   assert.equal(rolls.act(plan(third),kit,time),'give');run(200);
   assert.equal(received,1);assert.equal(kit.cloth,0);
   assert.equal(rolls.report().stage,'bound');
   assert(!plan(null,third));assert(!plan(pair(6,-1,-16)));
   const one=plan(null,first);assert.equal(one.kind,'take');
   assert.equal(rolls.act(one,kit,time),'take');
   assert.equal(rolls.act(one,kit,time),'');
   assert.equal(kit.cloth,1);assert(!plan(null,first));
   assert.equal(rolls.act(plan(null,second),kit,time),'take');
   assert.equal(kit.cloth,2);assert(!rolls.loose);
   assert.equal(group.children.length,1);
   third.buddy.f.retired=true;run(1);assert(!rolls.report());
   rolls.reset();assert(!plan(null,third));
   console.log('遮挡不扣布，三次抛出，两处掉落，一人接住，原地各取回一次')
 }
 supplies();
 // The illustrated soldier has a full set of skin weights. Measure the
 // actual fingertips after the arm solver. Two nearby wrists can still
 // leave a visible hole if the wrong hand animation has taken control.
 function fingers(e,side){
    let body=null;
    engine.scene.traverse(o=>{
       if(o.userData?.tripo&&o.visible&&Math.hypot(o.position.x-e.x,o.position.z-e.z)<.013){
          o.traverse(m=>{if(m.isSkinnedMesh&&m.skeleton.bones.length>=17)body=m})
       }
    });
    assert(body,'步兵模型');
    body.updateWorldMatrix(true,true);body.updateMatrixWorld(true);
    const {position,skinIndex,skinWeight}=body.geometry.attributes;
    const id=side===1?7:10,points=[];
    for(const b of body.skeleton.bones)assert(b.matrixWorld.elements.every(Number.isFinite),b.name);
    for(let j=0;j<position.count;j++){
       let active=false;
       for(let k=0;k<4;k++){
          if(skinIndex.getComponent(j,k)===id&&skinWeight.getComponent(j,k)>.67)active=true
       }
       if(!active)continue;
       const v=cam.position.clone().fromBufferAttribute(position,j);
       body.applyBoneTransform(j,v);v.applyMatrix4(body.matrixWorld);
       assert(Number.isFinite(v.x+v.y+v.z));points.push(v)
    }
    assert(points.length>20);
    return points
 }
 function hands(helper,hurt){
    const a=fingers(helper,1),b=fingers(hurt,helper.aid.side);
    let nearest=1,count=0;
    for(const x of a){
       let gap=1;
       for(const y of b)gap=Math.min(gap,x.distanceToSquared(y));
       nearest=Math.min(nearest,gap);
       if(gap<.011*.011)count++
    }
    console.log('手',helper.id,hurt.id,a.length,b.length,'腕距',helper.aid.gap.toFixed(4),'掌心',helper.aid.palms.toFixed(4),
        '指缝',Math.sqrt(nearest).toFixed(4),'相邻点',count);
    assert(helper.aid.gap>.13&&helper.aid.gap<.154);
    assert(helper.aid.palms>.037&&helper.aid.palms<.057);
    assert(Math.sqrt(nearest)<.014)
 }
 const get=id=>story.encounter().soldiers.find(e=>e.id===id&&e.visible&&!e.leaving);
 const notes=()=>state().kit.reached;
 function meet(z,late,delay,order,shoulder=false){
   enter(shoulder,z,late);
   assert.equal(state().kit.cloth,3);assert(!notes()&&!state().dressing);
   press('Aim',true);
   for(let i=0;i*dt<delay||!state().target&&i*dt<delay+.67;i++)follow(get(0));
   assert(state().target);
   tap('Fire');step();press('Aim',false);
   assert(get(0).wounded&&!get(0).hp&&state().shotHits===1);
   const saved=state(),check=()=>{
     const q=state();assert.equal(q.mode,'play');assert.equal(get(0).hp,0);
     assert.equal(q.shotCount,1);assert.equal(q.kills,saved.kills)
   };
   const phases=[],swap=['break','recover','stay'].includes(order);
   let age=0,other;
   for(let n=1;n*dt<10.12;n++){
     if(n===3&&(order==='smoke'||order==='thin'))tap('KeyG');
     if(n===4&&swap)tap(pad?'SwapGun':'Digit2');
     const q=step();check();
     other=story.encounter().soldiers.find(o=>o.aid);
     if(other){
        const a=other.aid;
        if(phases.at(-1)!==a.phase)phases.push(a.phase);
        assert(!other.aiming&&!other.shot&&other.hp>0);
        if(a.phase==='go'&&other.speed>.6){
           const bearing=Math.atan2(a.x-other.x,a.z-other.z);
           if(Math.hypot(a.x-other.x,a.z-other.z)>.42)
              assert(Math.cos(bearing-other.dir)>.75,'侧身滑步')
        }
     }
     if(q.dressingCue==='give'){
        age=n*dt;
        break
     }
   }
   console.log(pad?'触屏':'键鼠',order,shoulder?'肩后':'第一人称',z,phases.join('→'),age);
   if(order==='thin'){
      // The second sentry can see the fallen man's hand from the
      // flank. The player cannot offer cloth until the smoke thins.
      assert(age>8&&age<9.6&&other.aid.met&&other.id===2);
      assert.deepEqual(phases,['look','go','turn','kneel','hand']);
      hands(other,get(0));assert.equal(state().kit.cloth,3);reset();return
   }
   if(order==='smoke'||order==='guard'){
      assert(!age);assert(!notes());assert(!phases.includes('hand'));
      assert.equal(state().kit.cloth,3);assert(!state().dressing);reset();return
   }
   assert(age>0&&other.aid.met&&other.knee>.95);
   assert.deepEqual(phases,['look','go','turn','kneel','hand']);
   assert.equal(other.aid.id,0);
   assert.deepEqual(notes(),[[0,other.id]]);
   hands(other,get(0));
   const man=()=>get(other.id);
   assert.match(find('stPrompt').textContent,/抛布/);
   if(order==='pass'){
      play(5.41);check();
      assert.equal(state().kit.cloth,3);assert(!state().dressing);
      assert(!man().aid&&!man().holding);
      assert.deepEqual(notes(),[[0,other.id]]);reset();return
   }
   tap('KeyU');step();
   assert.equal(state().kit.cloth,2);
   assert.equal(state().dressing?.stage,'wind');assert(!state().dressingCue);
   if(order==='give'){
     tap('Escape');assert.equal(state().mode,'pause');
     const old=state().dressing;
     play(.73);
     assert.deepEqual(state().dressing,old);
     if(pad)pad.resume();else tap('Escape')
   }
   const t=play(.52,q=>q.dressing?.stage==='air');
   assert.equal(t.dressing?.stage,'air');check();
   const first=t.dressing;
   const airborne=play(.13);
   assert.equal(airborne.kit.cloth,2);assert.equal(airborne.dressing.stage,'air');
   assert(airborne.dressing.z<first.z&&airborne.dressing.y>first.y);
   if(order==='break'||order==='recover'){
      assert.equal(state().weapon,'pistol');assert.equal(state().ammo,1);
      tap('Fire');
      const loose=play(2.44,q=>q.dressing?.stage==='ground');
      assert.equal(loose.shotCount,2);
      assert.equal(loose.dressing?.stage,'ground');
      assert.equal(loose.kit.cloth,2);assert(!loose.dressingCue);assert.deepEqual(notes(),[[0,other.id]]);
      assert.equal(get(0).hp,0);
      if(order==='recover'){
         for(let i=0;i*dt<7.18;i++){
            const {p,dressing:r,dressingCue}=state();
            const d=Math.hypot(r.x-p.x,r.z-p.z);
            const a=(p.z>1188.48?.002:Math.atan2(r.x-p.x,p.z-r.z))-state().yaw;
            look(clamp(Math.atan2(Math.sin(a),Math.cos(a))/.00255),0);
            forward(d>1.86);
            if(dressingCue==='take'&&p.speed<1)break;
            step()
         }
         forward(false);assert.equal(state().dressingCue,'take');
         tap('KeyU');const back=play(.27);
         assert.equal(back.kit.cloth,3);assert(!back.dressing&&!back.dressingCue);
         assert(back.p.hp>0);assert.deepEqual(notes(),[[0,other.id]]);
         console.log('断在半空，落地拾回',back.kit.cloth,back.p.hp)
      }
   }else{
      let turned=0,yielded=false;
      const waved=play(2.64,()=>man().aid?.wave>.61);
      check();assert(man().aid.accepted);
      assert.equal(waved.kit.cloth,2);assert.equal(waved.dressing.stage,'held');
      assert.deepEqual(notes(),[[0,other.id,1]]);
      const lower=play(5.2,()=>{
         const guest=get(2);
         if(guest?.holding){assert(!guest.aiming&&!guest.shot);yielded=true}
         else if(guest?.glance)turned=Math.max(turned,Math.abs(guest.glance));
         return man()?.holding
      });
      console.log('招呼',order,turned.toFixed(2),yielded);
      if(order==='give')assert(turned>.31&&yielded);
      assert(man().holding&&!man().aid);check();
      assert.equal(lower.kit.cloth,2);assert(!lower.dressingCue);
      assert.equal(lower.dressing.stage,'held');
      play(1.61);assert.equal(state().dressing?.stage,'bound');
      if(order==='stay'){
         tap('Fire');step();assert(!man()?.holding);
         assert.equal(state().shotCount,2);assert.deepEqual(notes(),[[0,other.id,1]])
      }
   }
   reset()
 }
 meet(1201,.24,.37,'recover');
 // An earlier halt leaves the caller facing his comrade. A few
 // steps further, he has already passed him to cover the breach.
 meet(1198.8,.22,.42,'give');
 meet(1196,.24,.48,'guard');
 meet(1199.4,.23,.42,'break',true);
 meet(1198.8,.22,.42,'stay');
 meet(1201,.24,.37,'pass');
 meet(1198.8,.22,.42,'smoke');
 meet(1196,.24,.48,'thin');
 console.log('援手、放低枪口、送布、半途收回、烟幕通过')
};
