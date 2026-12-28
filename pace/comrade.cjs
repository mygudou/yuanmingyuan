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
   let reached=0;
   for(const dt of [1/60,.04,.064,.12])for(let j=0;j<8;j++)for(const kind of ['open','board','smoke','already','far','turned','last']){
     const angle=j*PI/4,radius=kind==='far'?14:8,offset=kind==='turned'?PI:0;
     let visible=true;
     const roll=u=>new T.Vector3(radius*sin(angle+1.49*u),.71+1.48*sin(PI*u),radius*cos(angle+1.49*u));
     const sentry={x:0,z:0,dir:angle+offset,hp:100,alarm:true,warning:1,trigger:kind==='already'?.19:.91};
     const check=aid(T,engine.nav,{},()=>visible,()=>{});
     assert(!check.seeRoll(sentry,1.53,roll(1)));
     for(let i=0;i*dt<=.84;i++){
        const u=i*dt/.84;
        visible=kind!=='board'&&kind!=='smoke';
        check.glance(sentry,i*dt,dt,1.53,roll(u));
        assert(!sentry.tarry&&sentry.warning===1);
        assert(Math.abs(sentry.hailYaw||0)<=.791)
     }
     visible=visible&&kind!=='last';
     assert.equal(check.seeRoll(sentry,1.53,roll(1)),kind==='open',kind);
     assert.equal(sentry.dir,angle+offset);assert.equal(sentry.x,0);assert.equal(sentry.z,0);
     for(let j=0;j*dt<.36;j++)check.glance(sentry,2+j*dt,dt,1.53);
     assert.equal(sentry.hailYaw||0,0);
     reached++
   }
   console.log('接布前后',reached,'组，看见飞行和确认落点分开，视线回正');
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
   let board=false,rail=false;
   const streets={reach:(a,b,n)=>roof&&b.y>1.76||board&&b.x>.39||rail&&b.z<-3.6&&b.x>.85?0:n};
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
   // Throw to a visible wrist. A wall or smoke vetoes the throw
   // before the roll leaves the pack. A later interruption puts the
   // same object back on the ground, still worth one strip of cloth.
   for(const event of ['break','late','step','smoke','out','met']){
     const runner=pair(8,.2,-9),a=runner.buddy,f=a.f;
     Object.assign(a,{met:false,phase:'go',clasp:0});
     Object.assign(f,{wounded:true,fellow:runner,aidHands:{contactAt:a.joint.clone()}});
     assert.equal(plan(runner)?.kind,'palm');
     if(event==='smoke'||event==='out'){
       smoke=event==='smoke';roof=event==='out';
       assert(!plan(runner));assert.equal(kit.cloth,2);
       roof=smoke=false;continue
     }
     f.aidHands.contactAt=null;assert(!plan(runner));
     f.aidHands.contactAt=a.joint.clone();
     const offer=plan(runner);
     assert.equal(rolls.act(offer,kit,time),'give');
     assert.equal(rolls.act(offer,kit,time),'');assert.equal(kit.cloth,1);
     let caught=0;
     const go=n=>{while(n--){time+=.04;rolls.tick(.04,time,()=>received++,()=>caught++)}};
     go(11);
     if(event==='late')a.broken=true;
     if(event==='step')f.aidHands.contactAt.x+=.5;
     go(27);
     if(event==='met'||event==='break'){
       assert.equal(caught,1);assert.equal(rolls.report().stage,'palm');
       assert(!a.accepted);assert(!plan(null,runner));
       if(event==='break')a.broken=true;
       else Object.assign(a,{met:true,phase:'hand',clasp:1})
     }else assert.equal(caught,0);
     go(99);
     if(event==='met'){
        assert.equal(rolls.report().stage,'held');
        go(65)
     }
     if(event==='met'){
        assert.equal(rolls.report().stage,'bound');assert.equal(received,2);assert(!plan(null,runner));
     }else{
        assert.equal(rolls.report().stage,'ground');assert.equal(received,1);
        assert.equal(rolls.act(plan(null,runner),kit,time),'take');
        assert.equal(kit.cloth,2);assert(!plan(null,runner))
     }
     rolls.reset()
   }
   kit.cloth=2;
   for(const kind of ['smoke','overhead','early','withdraw','hide','reset','stay']){
     const a=pair(3,0,-8).buddy,f=a.f;
     Object.assign(a,{met:false,phase:'alone',clasp:0});
     Object.assign(f,{x:0,y:0,z:-8,number:0,hp:0,wounded:true,aidHands:{contactAt:a.joint.clone()}});
     view.position.set(0,1.68,0);view.lookAt(a.joint);view.updateMatrixWorld();
     smoke=kind==='smoke';roof=kind==='overhead';
     const start=rolls.plan(f,from,0,1.68,view,kit.cloth,a);
     if(smoke||roof){
        assert(!start);smoke=roof=false;assert.equal(kit.cloth,2);continue
     }
     assert.equal(start.kind,'alone');
     if(kind==='early'){
       f.fellow=third;
       assert.equal(rolls.act(start,kit,time),'');assert.equal(kit.cloth,2);continue
     }
     assert.equal(rolls.act(start,kit,time),'give');assert.equal(kit.cloth,1);
     assert.equal(rolls.act(start,kit,time),'');assert(f.selfCare===a);
     if(kind==='reset'){
       rolls.reset();assert(!f.selfCare);kit.cloth=2;continue
     }
     let hand=0;
     if(kind==='withdraw')f.aidHands.contactAt.x+=.6;
     if(kind==='hide')f.retired=true;
     for(let i=0;i<208;i++){
        time+=.04;
        rolls.tick(.04,time,()=>assert.fail('没有旁人接手'),(actor,hurt,p,thrown)=>{
           assert(actor===f&&actor===hurt&&time>thrown);
           assert(p.distanceTo(a.joint)<.12);hand++
        })
     }
     if(kind==='stay'){
        assert.equal(hand,1);assert.equal(rolls.report().stage,'bound');
        assert(!plan(null,f));assert.equal(kit.cloth,1)
     }else{
        assert.equal(hand,0);assert(!f.selfCare);assert.equal(rolls.report().stage,'ground');
        const take=plan(null,f);
        assert.equal(rolls.act(take,kit,time),'take');
        assert.equal(rolls.act(take,kit,time),'');assert.equal(kit.cloth,2)
     }
     rolls.reset()
   }
   // His chest travels up to two metres before release. Keep the
   // actual prop with the hand, then let the roll and the empty palm
   // go different ways. A plank can stop it during either phase.
   kit.cloth=2;
   let carried=0,dropped=0;
   for(const interval of [1/60,.04,.064,.095])for(const speed of [-7.3,-2.85,2.85,7.3]){
     for(const hazard of (speed===7.3?['free','step','flight']:['free'])){
       const object=pair(0,0,-8),a=object.buddy,f=a.f;
       Object.assign(a,{met:false,phase:'alone',clasp:0});
       Object.assign(f,{x:0,y:0,z:-8,number:0,hp:0,wounded:true,aidHands:{contactAt:a.joint.clone()}});
       view.position.set(0,1.68,0);view.lookAt(a.joint);view.updateMatrixWorld();
       const offer=rolls.plan(f,from,0,1.68,view,kit.cloth,a);
       assert.equal(rolls.act(offer,kit,time),'give');
       const p=v(),stages=[];
       let caught=0,open=0;
       board=hazard==='step';rail=hazard==='flight';
       for(let k=1;k*interval<=2.71;k++){
          const t=k*interval;
          p.x=speed*Math.min(t,.36);
          p.z=Math.min(.7,t*1.3);
          const height=t<.16?1.68:1.06;
          time+=interval;
          rolls.tick(interval,time,()=>assert.fail('不能捡走别人的布'),()=>caught++,p,height,t*1.1);
          const g=rolls.report(),held=rolls.motion(view);
          if(!stages.includes(g.stage))stages.push(g.stage);
          if(g.stage==='wind'){
             assert(held);assert(Math.hypot(p.x-g.x,p.z-g.z)<.61);
             assert(held.grip.distanceTo(v(g.x,g.y,g.z))<1e-6)
          }
          if(held&&g.stage==='air'){
             open++;assert(Math.hypot(p.x-held.grip.x,p.z-held.grip.z)<.729)
          }
          if(board)assert(g.x<=.39);
          if(rail&&g.x>.85)assert(g.z>=-3.6);
          assert.equal(kit.cloth,1)
       }
       board=rail=false;
       if(hazard==='free'){
          assert(open>1);assert.equal(caught,1);assert.equal(stages.join('/'),'wind/air/held');
          assert.equal(rolls.report().stage,'held');kit.cloth=2;carried++
       }else{
          assert.equal(caught,0);assert(!f.selfCare);
          assert.equal(stages.includes('air'),hazard==='flight');
          const g=rolls.report();assert.equal(g.stage,'ground');
          const take=plan(null,v(g.x,0,g.z+.8));
          assert.equal(rolls.act(take,kit,time),'take');
          assert.equal(rolls.act(take,kit,time),'');assert.equal(kit.cloth,2);dropped++
       }
       rolls.reset()
     }
   }
   assert.equal(carried,16);assert.equal(dropped,8);
   console.log('撤步抛布，出手前随身，离手后分开',carried,'木板挡住拾回',dropped);
   console.log('独自接布、烟雾、屋檐、中断、收手、落地拾回通过');
   console.log('先递伤兵，遮住不抛，中断落地，握手再裹伤');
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
 // Track the posed face, not the heading reported for the feet.
 const glance=[];
 function noteEyes(other,age) {
    const f=get(other.aid.id),a=other.aid;
    function bones(e){
       let body;
       engine.scene.traverse(o=>{
          if(o.userData?.tripo&&o.visible&&Math.hypot(o.position.x-e.x,o.position.z-e.z)<.013)
             o.traverse(m=>{if(m.isSkinnedMesh&&m.skeleton.bones.length>=17)body=m})
       });
       assert(body,'步兵');
       body.updateWorldMatrix(true,true);return body.skeleton.bones
    }
    const H=bones(other)[4],wrist=bones(f)[a.side===1?7:10];
    const here=H.getWorldPosition(v.clone()),there=wrist.getWorldPosition(v.clone());
    const wanted=there.sub(here),seen=v.clone().set(0,0,1).transformDirection(H.matrixWorld);
    const yaw=q=>Math.atan2(q.x,q.z),tip=q=>Math.atan2(-q.y,Math.hypot(q.x,q.z));
    const norm=r=>Math.atan2(Math.sin(r),Math.cos(r));
    const control=norm(yaw(wanted)-other.dir),delta=norm(yaw(seen)-other.dir);
    const log=[age,a.phase,other.speed,wanted.length(),control,delta,tip(wanted),tip(seen),seen.angleTo(wanted)];
    if(a.phase==='hand'&&a.met)return;
    assert(log.every(x=>typeof x==='string'||Number.isFinite(x)));
    if(process.env.LOG_EYES)console.log('目光',other.id,log.map(n=>typeof n==='string'?n:Number(n.toFixed(3))).join(' '));
    glance.push(log)
 }
 const get=id=>story.encounter().soldiers.find(e=>e.id===id&&e.visible&&!e.leaving);
 const notes=()=>state().kit.reached;
 function meet(z,late,delay,order,shoulder=false,move=''){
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
   const phases=[],swap=['break','recover','stay','cut'].includes(order);
   let age=0,other,peered=false;
   let opportunity=0,run=0,smooth=0,flashes=0;
   for(let n=1;n*dt<10.12;n++){
     if(n===3&&(order==='smoke'||order==='thin'))tap('KeyG');
     if(n===4&&swap)tap(pad?'SwapGun':'Digit2');
     const q=step();check();
     other=story.encounter().soldiers.find(o=>o.aid);
     if(order==='solo'||order==='decline'||order==='silent'){
        if(n===3&&order==='silent')tap('KeyG');
        if(n===1||n%11===0)console.log('独自',z,n,(q.elapsed-saved.elapsed).toFixed(2),q.p.hp,q.dressingCue,get(0).activity,get(4)?.activity,other?.aid?.phase);
        if(order==='silent'||order==='decline'){
           assert(!notes()&&!q.dressing&&q.kit.cloth===3);
           if(q.dressingCue==='alone')opportunity++;
           if(n*dt>4.99){
              assert.equal(opportunity>0,order==='decline');
              console.log('PASS 留着布',order,opportunity,q.p.hp);reset();return
           }
        }else if(q.dressingCue==='alone'){
           assert(!other&&!notes());assert.match(find('stPrompt').textContent,/抛布/);
           tap('KeyU');step();
           assert.equal(state().kit.cloth,2);assert.equal(state().dressing?.stage,'wind');
           assert(!notes());
           const start=state().dressing;
           tap('Escape');play(.4);assert.deepEqual(state().dressing,start);tap('Escape');
           // The first movement after a pause is a new finger. Sync
           // the test handset before placing it on the live stick.
           if(move&&pad)pad.context(state());
           let mode='',held=0,pressed=0,y=0,dy=0;
           const strafe=dir=>{
              if(pad)pad.steer(dir,0);
              else{right(dir>0);press('KeyA',dir<0)}
           };
           const foot=g=>[g.p.x,g.p.z,g.dressing.x,g.dressing.z,Math.hypot(g.dressing.x-g.p.x,g.dressing.z-g.p.z)].map(t=>t.toFixed(2)).join(' ');
           let high=0,early=0;
           if(move)console.log('撤步',move,q.p.hp,foot(state()));
           const stages=[];
           for(let i=0;i*dt<4;i++){
              if(move&&i===0){
                 if(move==='evade')tap('KeyZ');
                 if(move==='smoke'||move.endsWith('g'))tap('KeyG');
                 if(move.startsWith('l'))strafe(-1);
                 if(move.startsWith('r'))strafe(1)
              }
              if(move==='air'&&state().dressing?.stage==='air'&&!early){tap('KeyZ');early=1}
              if(move&&i*dt>=Number(move.slice(1).replace(/g$/,'')||0))strafe(0);
              const g=step(),f=get(0),r=g.dressing;
              if(move){
                 if(r.stage==='wind')high=Math.max(high,Math.hypot(r.x-g.p.x,r.z-g.p.z));
                 if(i<10||i%12===0)console.log('位置',move,i,r.stage,g.p.hp,foot(g),find('stPrompt').textContent.slice(0,16))
              }
              check();
              assert(!story.encounter().soldiers.some(e=>e.aid));
              assert.equal(g.kit.cloth,2);assert.equal(r.id,0);
              if(!stages.includes(r.stage))stages.push(r.stage);
              if(mode!==f.activity){
                 mode=f.activity;
                 console.log('自己按',mode,g.p.hp,g.kit.cloth,r.stage,r.y.toFixed(3),JSON.stringify(notes()))
              }
              if(r.stage==='held'){
                 held++;assert.deepEqual(notes(),[[0,null,1]]);
                 if(held===1)y=r.y;
                 dy=Math.max(dy,y-r.y);
                 if(mode==='自己按住了')pressed++;
                 if(held===3)tap('KeyU')
              }else assert(!notes())
           }
           assert(held>10&&pressed>6&&dy>.19);
           assert.equal(stages.join('/'),'wind/air/held');
           assert.equal(get(0).activity,'倒地');
           assert.equal(state().shotHits,1);
           console.log('PASS 独自接布',pad,z,held,pressed,dy.toFixed(3),q.p.hp,state().p.hp);
           if(move){
              assert(high>0&&high<.59,'出手前布卷脱手了 '+high);
              if(move.startsWith('r'))assert(state().p.x-q.p.x>2.24);
              if(move.startsWith('l'))assert(q.p.x-state().p.x>2.24);
              if(move==='evade')assert(state().p.z-q.p.z>1.9);
              console.log('收手',move,held,q.p.hp,state().p.hp,high.toFixed(3),foot(state()))
           }
           reset();return
        }
        if(n*dt>5)assert.fail('独自接布的手没出现');
        continue
     }
     if(order==='reach'){
        if(q.dressingCue==='palm'){
           if(!run)flashes++;
           opportunity++;run++;smooth=Math.max(smooth,run)
        }else run=0;
        if(other?.aid?.met&&other.aid.clasp===1||n*dt>8.5){
           assert(other?.aid?.met);
           hands(other,get(0));
           console.log('招手时长',z,q.p.z,opportunity*dt,smooth*dt,flashes,q.kit.cloth);
           if(z===1202.05)assert.equal(opportunity,0);
           else assert(smooth*dt>1.18&&flashes===1,'手不应忽隐忽现');
           assert.equal(q.kit.cloth,3);
           reset();return
        }
        continue
     }
     if(other){
        const a=other.aid;
        const notePhase=man=>{
           const phase=man?.aid?.phase;
           if(phase&&phases.at(-1)!==phase)phases.push(phase)
        };
        notePhase(other);
        if(process.env.WATCH_HAND){
           if(order!=='outside')noteEyes(other,n*dt);
           if(order==='outside'&&!peered&&a.phase==='go'){
              // Circle the left edge on foot as soon as he starts
              // running. Once clear, stop and look back at the pair.
              peered=true;
              const tx=661,tz=1188.15;
              const face=()=>{
                 const q=state(),b=Math.atan2(tx-q.p.x,q.p.z-tz)-q.yaw;
                 look(clamp(Math.atan2(Math.sin(b),Math.cos(b))/.00255),0)
              };
              face();step();notePhase(get(other.id));
              face();step();notePhase(get(other.id));forward(true);
              for(let j=0;j*dt<4.2;j++){
                 face();const r=step();notePhase(get(other.id));
                 if(j%8===0)console.log('左绕',r.p.x,r.p.z,r.p.hp,r.navBlock);
                 if(Math.hypot(tx-r.p.x,tz-r.p.z)<.58||r.navBlock>.4)break
              }
              forward(false);
              for(let j=0;j<14&&get(other.id)?.aid;j++){
                 const r=follow(get(other.id),-.36);notePhase(get(other.id));
                 if(r.dressingCue)break
              }
              console.log('近看',state().p.x,state().p.z,state().yaw,state().dressingCue,notes());
           }
        }
        assert(!other.aiming&&!other.shot&&other.hp>0);
        if(a.phase==='go'&&other.speed>.6){
           const bearing=Math.atan2(a.x-other.x,a.z-other.z);
           if(Math.hypot(a.x-other.x,a.z-other.z)>.42)
              assert(Math.cos(bearing-other.dir)>.75,'侧身滑步')
        }
     }
     if(process.env.FIRST_CLOTH){
        const log=label=>{
           const a=story.encounter().soldiers,foe=a.find(v=>v.id===2),w=a.find(v=>v.id===4);
           const q=state();
           console.log(label,(q.elapsed-saved.elapsed).toFixed(2),q.p.hp,q.kit.cloth,q.shotCount,q.dressingCue,q.dressing?.stage,
             w?.aid?.phase,w?.aid?.accepted,foe?.activity,foe?.holding,foe?.shot,foe?.aiming,find('stPrompt').textContent)
        };
        if(n%8===0)log('先看');
        if(q.dressingCue!=='palm')continue;
        log('递布');
        assert(other&&!other.aid.met&&other.aid.phase==='go'&&!notes());
        assert.match(find('stPrompt').textContent,/抛布/);
        tap('KeyU');step();log('扬手');
        assert.equal(state().kit.cloth,2);assert.equal(state().dressing.stage,'wind');
        let mark='',hand=0,got=false,met=false,noticed=0;
        for(let i=0;i*dt<10;i++){
           const q=step(),row=get(4),guard=get(2),r=q.dressing;
           const txt=[q.p.hp,r?.stage,row?.aid?.phase,row?.aid?.wave>.5,guard?.activity,guard?.holding].join('/');
           if(mark!==txt){mark=txt;log('手里')}
           if(r?.stage==='palm'&&!hand){
              hand=i;assert(!row?.aid?.accepted&&!notes());
              if(order==='cut'){assert(q.ammo&&q.weapon==='pistol');tap('Fire');log('再打一枪')}
           }
           if(r?.stage==='palm'&&guard?.holding)noticed++;
           if(row?.aid?.met)met=true;
           if(row?.aid?.accepted&&r?.stage==='held')got=true;
           if(order==='cut'&&r?.stage==='ground'){
              assert.equal(q.shotCount,2);assert(!got&&!notes());
              assert.equal(q.kit.cloth,2);
              console.log('PASS 落地',r.id,q.p.hp);reset();return
           }
           if(got&&r?.stage==='bound')break
        }
        const end=state();
        assert.notEqual(order,'cut');assert(hand>0&&got&&met);
        assert(noticed>3&&end.p.hp===q.p.hp,'看清举着布的手才放低枪口');assert.deepEqual(notes(),[[0,other.id,1]]);
        assert.equal(end.kit.cloth,2);assert.equal(end.shotCount,1);assert.equal(end.shotHits,1);
        console.log('PASS 先接住',order,hand,noticed,end.p.hp);
        reset();return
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
   if(process.env.WATCH_HAND&&order==='pass'&&!age){
      assert(phases.includes('hand')&&phases.includes('up'));
      assert(!notes()&&!state().dressing&&!state().dressingCue);
      assert.equal(state().kit.cloth,3);
      console.log('木箱挡住手，未消耗也未记录');
      reset();return
   }
   assert(age>0&&other.aid.met&&other.knee>.95);
   assert.deepEqual(phases,['look','go','turn','kneel','hand']);
   assert.equal(other.aid.id,0);
   assert.deepEqual(notes(),[[0,other.id]]);
   hands(other,get(0));
   const man=()=>get(other.id);
   assert.match(find('stPrompt').textContent,/抛布/);
   if(order==='pass'||order==='outside'){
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
      if(process.env.AFTER_WAVE){
         const far=()=>get(2),at=state().elapsed,guard=far(),scene=()=>story.encounter();
         const gun=scene().drops.find(o=>o.id===0);
         const road=process.env.AFTER_WAVE;
         const held=()=>far()?.holding;
         const row=()=>[far(),man()].map(a=>[a?.id,a?.activity,a?.holding,a?.hp,a?.seen,(a?.dist||0).toFixed(1)].join('/'));
         const log=tag=>{
            const q=state();
            console.log(tag,order,(q.elapsed-at).toFixed(2),q.p.x.toFixed(2),q.p.z.toFixed(2),q.p.hp,q.kit.cloth,
                 q.kit.improved,scene().withinReach,row().join(' '),find('stPrompt').textContent)
         };
         log('举手');console.log('落枪',gun?.x,gun?.z,guard.x,guard.z);
         const go=play(2.5,held);
         log('看到');
         assert(held(),'接到手势');
         const baseHp=go.p.hp;
         let word='',stop=false;
         const sample=()=>{
           const q=state(),text=row().map(v=>v.split('/')[1]).join(' ')+q.p.hp;
           if(word!==text){word=text;log('反应')}
           if(!held()&&!stop){stop=true;log('再举枪')}
           return q.mode!=='play'||q.p.hp<=0
         };
         const turn=a=>{
            for(let i=0;i<19;i++){
               const d=a-state().yaw,u=Math.atan2(Math.sin(d),Math.cos(d));
               if(Math.abs(u)<.006)break;
               look(clamp(u/.00255),0);step()
            }
         };
         const angle=(x,z)=>Math.atan2(x-state().p.x,state().p.z-z);
         play(Number(order),sample);log('启步');
         if(road==='take'){
           turn(angle(666.7,1186.7));forward(true);
           play(4.5,q=>sample()||scene().withinReach!=null||q.navBlock>.32||q.p.z<1186.2);
           forward(false);play(.22,sample);log('近处');
           if(scene().withinReach==null){
             turn(0);right(true);
             play(1.11,q=>sample()||scene().withinReach!=null||q.p.x>667.54);
             right(false);
           }
           play(.23,sample);log('拾枪');
           if(scene().withinReach!=null){tap('Digit1');play(.5,sample)}
         }else if(road==='pass'){
           turn(angle(669.12,1186.0));forward(true);
           play(6.5,q=>sample()||q.navBlock>.52||q.p.z<1176.12);forward(false)
         }
         log('到达');
         play(3,sample);log('余下');
         const end=state();
         assert(end.p.hp===baseHp&&end.kit.cloth===2&&end.shotCount===1);
         if(road==='take'){
            assert(end.kit.improved&&end.ammo===1&&end.stock===14);
         }else{
            assert(road==='pass'&&end.p.z<1177);
         }
         console.log('PASS 示意后',road,order,baseHp,end.p.hp);
         reset();return
      }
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
 if(process.env.RETURN_HAND){
    const book='threeGardens.rider.1860.solo.ramble';
    const read=()=>JSON.parse(api.localStorage.getItem(book));
    const button=k=>find('st'+k).onclick();
    const cue=()=>find('stPrompt').textContent;
    const men=()=>story.encounter().soldiers;
    const report=txt=>{
       const q=state();
       console.log(txt,q.index,q.id,q.elapsed.toFixed(2),q.mode,q.p.hp,q.p.z.toFixed(2),q.shotCount,q.shotHits,q.kit.cloth,q.dressingCue||'-',q.dressing?.stage||'-',
         men().map(e=>[e.id,e.activity,e.wounded?'伤':'',e.seen?'看':'',e.holding?'停':'',e.aiming?'瞄':'',e.alarm?'!':''].join('')).join(' '),
         notes()||'',cue())
    };
    function visit(){
       reset();story.actions.quit();button('Ramble');button('Fromgate');
       play(.53);report('进门');
       assert(state().ramble.active&&state().mode==='play')
    }
    let checked=0;
    for(const z of process.env.RETURN_HAND.split(' ').map(Number)){
       visit();
       forward(true);play(25,q=>q.p.z<=z);forward(false);play(.29);
       report('停在');
       const id=Number(process.env.AIM_AT??(2*((3-state().index%3)%3)));
       press('Aim',true);
       for(let j=0;j*dt<.45||!state().target&&j*dt<1.7;j++)follow(get(id));
       report('瞄住');console.log('对上',id,story.encounter().underSight);
       tap('Fire');step();press('Aim',false);report('打中');
       if(process.env.FRAY){
          let solo=false,given=false;
          for(let j=0;j*dt<6.74;j++){
             const q=step();
             if(j%9===0)report('伸手');
             if(!solo&&q.dressingCue==='alone'){
                tap('KeyU');solo=true
             }
             if(notes()?.some(r=>r[2]&&r[1]==null)){
                given=true;report('已接到');
                tap('KeyG');play(.92);
                break
             }
          }
          assert(given&&solo,'应由倒地的人亲手接住布');
          if(pad)pad.steer(0,1);else press('KeyS',true);
          play(8.9,q=>q.p.z>1212||!q.p.hp);
          if(pad)pad.steer(0,0);else press('KeyS',false);
          if(!state().crouch)tap('KeyC');
          play(2.2);play(7.8,q=>!q.combat||!q.p.hp);report('院外');
          const saved=state().p;
          reset();story.actions.quit();const record=read();
          console.log('退到',record.z,record.pack.reached,record.drops);
          assert.equal(saved.hp,record.pack.hp);
          assert(Math.abs(saved.z-record.z)<.6&&record.z>1210);
          assert.deepEqual(record.pack.reached,[[0,null,1]]);
          visit();
          assert.equal(state().p.hp,saved.hp);
          assert.equal(state().kit.cloth,3);
          const hands=new Set(),rush=process.env.FRAY==='rush';
          let first,back,look,moving,stop=false,atHome=false,heard=false;
          forward(true);
          for(let i=0;i*dt<21;i++){
             const q=step();
             const s=story.encounter(),invest=s.soldiers.find(e=>e.inquiry?.kind==='cloth');
             if(invest)hands.add(invest.id);
             assert(s.soldiers.filter(e=>e.inquiry?.kind==='cloth').length<=1);
             assert.equal(s.drops.filter(o=>o.id===0&&o.white).length,1);
             if(q.combat)heard=true;
             if(!stop&&q.p.z<Number(process.env.SURVEY||1207.15)){
                forward(false);stop=true;
                if(!q.crouch&&!rush)tap('KeyC');
                report('停在门外')
             }
             if(stop&&q.crouch&&q.p.z>1199.2&&!moving){
                if(pad)pad.steer(0,-.78);else press('KeyW',true)
             }else if(stop){
                if(pad)pad.steer(0,0);else press('KeyW',false)
             }
             if(invest?.inquiry.phase!==first)report('白布');
             first=invest?.inquiry.phase;
             if(first==='approach')moving=true;
             if(first==='inspect'&&invest.stoop>.57)look=true;
             if(first==='return')back=true;
             if(back&&!invest){atHome=true;report('回岗');break}
             if(!q.p.hp||q.mode!=='play')break
          }
          console.log('近前',moving,look,back,state().p.hp);
          if(rush)assert(heard&&!look,'先看见路中人，就应警戒');
          else{
             assert(moving&&look&&back&&atHome&&!heard);
             assert.equal(hands.size,1);
             assert.equal(state().p.hp,record.pack.hp)
          }
          console.log('PASS 空岗和那支枪',dt,!!pad,process.env.FRAY);
          checked++;break
       }
       const last=read();
       assert(last&&!last.pack.shots);
       tap('Escape');assert.equal(state().mode,'pause');
       const title=find('stChapterNo');
       console.log('打完就停',title.textContent);
       assert.equal(title.dataset.rest,'before');
       assert.match(title.textContent,/离开会退回/);assert.deepEqual(read(),last);
       story.actions.resume();
       let thrown=false,catchTime=0;
       for(let j=0;j*dt<12;j++){
          const q=step();
          if(j%11===0)report('看举手');
          if(!thrown&&q.dressingCue&&q.dressingCue!=='take'&&q.dressingCue!=='alone'){
             report('抛');tap('KeyU');thrown=true
          }
          if(notes()?.some(v=>v[2]&&v[1]!=null)){
             catchTime+=dt;
             if(catchTime>.84)break
          }
          if(q.mode!=='play'||!q.p.hp)break
       }
       report('退开');
       if(catchTime){
          if(pad)pad.steer(0,1);else press('KeyS',true);
          play(6.8,q=>q.p.z>1217||!q.p.hp);
          if(pad)pad.steer(0,0);else press('KeyS',false);play(.24);
          report('退回');
          const kept=read();console.log('歇下来',kept.pack.reached,kept.pack.shots,kept.z);
          assert.deepEqual(kept.pack.reached,[[0,4,1]]);
          assert.equal(kept.pack.shots,1);
          tap('Escape');assert.equal(state().mode,'pause');
          console.log('歇脚以后',title.textContent);
          assert.equal(title.dataset.rest,'here');
          assert.match(title.textContent,/已记下这里/);
          reset();story.actions.quit();const saved=read();
          console.log('院外',saved.pack.reached,saved.pack.shots,saved.pack.cloth,saved.z,saved.pack.hp);
          if(saved.pack.reached?.some(v=>v[2])){
             visit();
             forward(true);play(20,q=>q.p.z<1205||!q.p.hp);forward(false);
             report('第二趟停步');
             let join=0,turn=0;
             for(let j=0;j*dt<8.3;j++){
                const q=step();
                if(j%9===0||men().some(e=>e.halt?.thread)&&!join){
                   report('门班');
                   console.log('谁看见了',men().map(e=>[e.id,e.seen,e.activity,e.dist.toFixed(2),e.halt?.age?.toFixed(3),e.halt?.giving].join('/')).join(' | '))
                }
                if(men().some(e=>e.halt?.thread))join+=dt;
                if(men().filter(e=>e.halt?.thread).length>1)turn+=dt;
                if(q.mode!=='play'||q.p.hp<=0||turn>1.28)break
             }
             console.log('袖口',join,turn,state().p.hp,state().mode);
             if(turn>1){
                const what=process.env.THROUGH,entry=state();
                assert.deepEqual(saved.pack.reached,[[0,4,1]]);
                assert.equal(entry.shotCount,1);assert.equal(entry.p.hp,saved.pack.hp);
                assert.equal(entry.kit.cloth,3);
                assert.equal(men().length,2);assert(men().every(e=>e.halt?.thread));
                assert.equal(men().find(e=>e.halt?.giving).id,4);
                console.log('两人都收了枪',entry.relaxed);
                assert(entry.relaxed>.91);
                if(what==='bind'){
                   press('KeyE',true);play(3,q=>q.p.hp>80);press('KeyE',false);
                   report('包扎');console.log('手还在',men().map(e=>[e.id,e.halt?.age]))
                }
                if(what==='fire'){
                   tap(pad?'SwapGun':'Digit2');play(.9);
                   const q=state();report('换短铳');
                   assert.equal(q.weapon,'pistol');assert.equal(q.ammo,1);
                   assert(men().every(e=>e.halt?.thread));
                   for(let j=0;j*dt<.64;j++)follow(get(2));
                   tap('Fire');play(.68);report('让路后开枪');
                   assert.equal(state().shotCount,2);assert.equal(state().shotHits,2);
                   assert.equal(state().relaxed,0);
                   assert(men().every(e=>!e.halt?.thread))
                }else if(what==='aim'){
                   press('Aim',true);play(.66);report('举枪');press('Aim',false);
                   play(.68);report('松开');
                   assert(men().every(e=>!e.halt?.thread))
                }else{
                   if(what==='crouch')tap('KeyC');
                   if(pad)pad.steer(0,-.49);else press('KeyW',true);
                   let knot=false;
                   for(let j=0;j*dt<27;j++){
                      if(get(4)?.halt?.near>.49)knot=true;
                      const q=step();
                      if(j%21===0)report('经过');
                      if(q.mode!=='play'||q.p.z<1175||q.navBlock>.67)break
                   }
                   if(pad)pad.steer(0,0);else press('KeyW',false);
                   report('身后');play(4.86);report('停在北边');
                   const end=state();
                   assert.equal(end.mode,'play');assert(end.p.z<1175);
                   assert(knot,'走近他时再看一次');
                   assert.equal(end.kit.cloth,what==='bind'?2:3);
                   assert.equal(end.p.hp,what==='bind'?100:entry.p.hp);
                   assert.equal(end.shotCount,1);
                   assert(men().every(e=>e.halt?.thread))
                }
                checked++;console.log('PASS 白布',what,entry.p.hp,state().p.hp,state().shotCount);
             }
             break
          }
       }
       reset();story.actions.quit();break
    }
    assert.equal(checked,1);
    return
 }
 if(process.env.SOLO_CLOTH){
    const z=Number(process.env.STAY_AT||1196);
    for(const order of process.env.SOLO_CLOTH.split(' '))for(const move of (process.env.STEP_BACK||'').split(' '))meet(z,.24,.48,order,false,move);
    return
 }
 if(process.env.SHOW_ROLL){
    for(const k of process.env.SHOW_ROLL.split(' '))meet(Number(k),.22,.42,'reach');
    return
 }
 if(process.env.FIRST_CLOTH){
    for(const hold of (process.env.LOITER||'offer cut').split(' '))meet(1198.8,.22,.42,hold);
    return
 }
 if(process.env.AFTER_WAVE){
    for(const hold of (process.env.LOITER||'0.7 2.6 4.2').split(' '))meet(1198.8,.22,.42,hold);
    return
 }
 if(process.env.WATCH_HAND){
    meet(1198.8,.22,.42,'give');
    meet(1201,.24,.37,'pass');
    if(pad&&dt===.064)meet(1201,.24,.37,'outside');
    const angles=(phase, moving=false)=>glance.filter(r=>r[1]===phase&&(!moving||r[2]>1.3)).map(r=>r.at(-1));
    const mean=a=>a.reduce((sum,i)=>sum+i,0)/a.length;
    const run=angles('go',true),settle=angles('hand');
    console.log('抬眼',run.length,mean(run),settle.length,mean(settle),mean(angles('turn')));
    assert(run.length>25&&settle.length>=6);
    assert(mean(run)<.212&&mean(run)>.018,'跑时偶尔扫一眼石板');
    assert(mean(settle)<.134&&Math.max(...settle)<.25,'握住手再抬头');
    assert(mean(angles('turn'))<.336,'先看伤兵再转身');
    return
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
