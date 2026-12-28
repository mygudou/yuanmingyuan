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
 const status=()=>story.encounter(),id=n=>men().find(e=>e.id===n);
 const pos=()=>scene.getObjectByName('巡夜 · 纱窗').getWorldPosition(cam.position.clone());
 const clamp=t=>Math.min(131,Math.max(-131,t));
 function frame(v=pos()){
    const p=v.clone().project(cam),m=cam.projectionMatrix.elements;
    const x=Math.atan(p.x/m[0]),y=-Math.atan((p.y-.1)/m[5]);
    return {x,y,d:p.z>1?10:Math.hypot(x,y)}
 }
 function point(v){
    const q=state(),{x,y}=frame(v),k=(1-q.ads*(q.fps&&q.weapon==='rifle'?.63:.49))*(q.aimed?.72:1);
    look(clamp(x/(.00255*k)),clamp(y/(.00226*k)));return step()
 }
 const travel=(x,z)=>{if(pad)return pad.steer(x,z);press('KeyA',x<0);press('KeyD',x>0);press('KeyW',z<0)};
 const f=n=>Number(n.toFixed(3));
 const stepAside=process.env.ROAD_BEAT==='opening';
 const hesitate=stepAside||process.env.ROAD_BEAT==='pause',stare=process.env.ROAD_BEAT==='linger';
 const atBoard=hesitate||stare;
 const beat=atBoard?'left':process.env.ROAD_BEAT;
 async function china(which){
    const stopped=which!=='step';
    reset();story.actions.quit();story.actions.goOutside('gate');play(.18);
    if(day.id!==4)sky(4);
    if(!state().crouch)tap('KeyC');play(.27);assert(state().crouch);
    if(beat==='left'||beat==='twiceLeft')play(6.22);
    travel(0,-1);play(37,q=>q.p.z<1196.5);travel(0,0);play(.42);
    const h=()=>men().find(e=>e.beacon);
    const guy=h().id,chip=scene.getObjectByName('引路 · 青花碎瓷');
    const prompt=()=>find('stPrompt').textContent;
    const ready=()=>status().chipLamp===guy;
    for(let i=0;i<8;i++){point(pos());if(ready())break}
    let found=false;
    for(let i=0;i*dt<12;i++){
       const pp=pos();point(pp);
       const pace=pp.distanceTo(pos())/dt;
       if(ready()&&(stopped?prompt().includes('灯稳了'):pace>1.26&&h().activity==='巡逻'&&pos().x<670.1)){
          found=true;break
       }
    }
    const q=state(),start=pos();
    console.log(pad?'触屏':'键鼠',which,f(q.elapsed),prompt(),start.toArray().map(f));
    assert(found);assert.match(prompt(),/砸灯/);
    if(!stopped)assert.match(prompt(),/等灯停住/);
    const action=()=>find('stHand').children.find(e=>e.dataset.key==='KeyJ'&&!e.hidden);
    if(pad)assert.match(action().textContent,/砸灯/);
    tap('KeyJ');
    if(!['still','step'].includes(which))return across(which);
    let first=null,velocity=null,peak=0,low=0,frames=0,landing=null,alert=false,still;
    const actions=new Set(),calls=new Set();
    for(let i=0;i*dt<4.62;i++){
       const now=step(),a=status(),m=id(guy);
       assert(now.p.hp===100&&now.ammo===q.ammo&&now.stock===q.stock&&
         !now.shotCount&&!now.shotHits&&!now.kills&&men().every(n=>n.hp===100));
       if(now.combat)alert=true;
       if(a.fileCall)calls.add(a.fileCall.say);
       actions.add(m.activity);
       if(chip.visible){
          assert(h()&&!a.shade);
          const here=chip.position.clone();
          peak=Math.max(peak,here.y);frames++;
          if(first){
             const v=here.clone().sub(first).divideScalar(dt);
             if(velocity)assert(Math.abs((v.y-velocity.y)/dt+9.81)<.016&&
                Math.hypot(v.x-velocity.x,v.z-velocity.z)<.001,'碎瓷在空中拐弯');
             velocity=v
          }
          first=here;continue
       }
       if(!landing){landing=chip.position.clone();still=pos()}
       if(m.inquiry?.kind==='china'&&Math.hypot(m.inquiry.x-landing.x,m.inquiry.z-landing.z)<.03)low++
    }
    assert(peak>1.48&&frames*dt>.61&&landing&&!alert);
    const a=status();
    if(stopped){
       assert(!h()&&a.shade&&still.distanceTo(landing)<.24&&Math.hypot(pos().x-a.shade.x,pos().z-a.shade.z)<.01);
       assert(actions.has('抬手护眼')&&actions.has('低头找灯'));
       assert(!scene.getObjectByName('巡夜 · 石上灯影').visible);
    }else{
       assert(!a.shade&&h()&&still.distanceTo(landing)>.35&&low*dt>1);
       assert(scene.getObjectByName('巡夜 · 石上灯影').visible);
    }
    assert.equal(api.localStorage.getItem(key),old);reset();
    console.log('落点',landing.toArray().map(f),f(peak),f(low*dt),[...actions],[...calls],q.ammo,q.stock)
 }
 // One opening, two routes. Throw the second piece by hand, using
 // the space the man on the ground saw. Read the positions anew.
 function across(which){
    play(1.6,()=>status().shade);assert(status().shade);
    const side=status().shade.x>669?1:-1;
    const heard=new Set(),tips=new Set();
    let alarm=false,close=100,watched=0,lead=null,reply=0,standing=0;
    function next(){
       const q=step(),line=find('rideSub'),tip=find('stPrompt').textContent;
       if(!line.hidden)heard.add(line.lastChild.textContent);
       if(tip)tips.add(tip);
       if(q.combat)alarm=true;
       if(q.p.z<1187.19)assert(!tip.includes('再扔一片'));
       if(tip.includes('他过去看了')){
          const title=find('stGoal').textContent;
          assert.doesNotMatch(title,/装死|伏下/);
          if(title==='两人守着路口')standing++
       }
       if(men().some(e=>e.activity==='摇头'&&e.id===lead))reply+=dt;
       for(const e of men()){
          close=Math.min(close,e.dist);
          if(tip.includes('他过去看了')&&e.inquiry?.role==='probe'&&
            ['approach','inspect'].includes(e.inquiry.phase)){watched++;lead=e.id}
       }
       return q
    }
    const pause=t=>{for(let j=0;j*dt<t;j++)next()};
    const answers=()=>[...heard].filter(v=>v.includes('再扔一片'));
    if(['fire','flee','sun'].includes(which)){
       if(which==='fire'){look(0,-131);next();tap('Fire');next()}
       if(which==='flee'){if(pad)pad.steer(0,1);else press('KeyS',true)}
       if(which==='sun')sky(1);
       pause(6.38);
       assert(!answers().length&&![...tips].some(v=>/边空地|他过去看了/.test(v)));
       assert.equal(state().shotCount,which==='fire'?1:0);
       if(which==='flee')assert(state().p.z>1203);
       if(which==='sun')assert.equal(day.id,1);
       console.log(which,'退开、换天色或交火时没有隔空指路');reset();return
    }
    const yaw=()=>Math.atan2(669-side*1.35-state().p.x,state().p.z-1177);
    const turn=angle=>{
       for(let i=0;i<12;i++){
          const d=angle-state().yaw;
          if(Math.abs(d)<.015)break;
          look(clamp(d/.00255),0);next()
       }
    };
    // Wait for the words, line up the throw and look at the gap
    // before moving, just as a player reading the prompt might do.
    const late=beat==='left'||beat==='twiceLeft';
    turn(yaw());pause(late?3.45:beat?1.5:.84);travel(0,-1);
    let again=false,stayed=false,forwardAt=0,turns=0,dir=0;
    for(let i=0;i*dt<20;i++){
       const q=next();
       if(forwardAt&&q.p.z<forwardAt){
          forwardAt=0;travel(0,0);turn(0);travel(0,-1)
       }
       if(again&&hesitate&&(!stayed||stepAside&&turns<3&&!forwardAt)&&find('stPrompt').textContent.includes('先停一步')){
          turns++;
          stayed=true;
          // Leave enough time to read and lift the thumb.
          pause(.28);travel(0,0);pause(.22);
          const before=state();
          for(let j=0;j*dt<2.65;j++){
             next();
             if(!find('stPrompt').textContent.includes('先别动'))break
          }
          pause(stepAside?.25:.47);
          if(stepAside&&!dir){
             const text=find('stPrompt').textContent;
             console.log('找空当',text,state().p.x,state().p.z,men().map(e=>[e.id,e.activity,f(e.x),f(e.z),e.notice]));
             if(/右前|左前/.test(text)){
                dir=text.includes('右前')?1:-1;
                turn(dir*.714);forwardAt=state().p.z-1.58
             }
          }
          console.log('停了一步',f(state().elapsed-before.elapsed),f(state().p.x),f(state().p.z),[...tips].slice(-3));
          travel(0,-1)
       }
       if(!again&&which==='lane'&&q.p.z<(atBoard?(pad?1190.57:1190.51):1190.2)){
          travel(0,0);turn(beat==='middle'?0:beat==='reverse'?-side*.84:side*.84);
          assert.match(find('stPrompt').textContent,side===1?/右边空地/:/左边空地/);
          if(beat)pause(late?1.56:.54);
          tap('KeyJ');next();pause(late?.62:beat?.7:.18);turn(yaw());
          if(beat==='twice'||beat==='twiceLeft'){
             for(let j=0;j*dt<9;j++){
                next();
                if(/回头了.*再扔一片|往回走.*再扔一片/.test(find('stPrompt').textContent))break
             }
             const before=find('stPrompt').textContent;
             assert(!alarm&&state().p.hp===100&&watched>0);
             console.log('等他回头',before,f(state().elapsed));
             assert.match(before,/回头了.*再扔一片|往回走.*再扔一片/);
             const last=watched;
             turn(side*.84);pause(.43);tap('KeyJ');next();pause(.42);turn(yaw());
             for(let j=0;j*dt<4;j++){next();if(watched>last)break}
             console.log('再引一次',find('stPrompt').textContent,f(state().elapsed));
             assert(watched>last)
          }else if(beat==='wait'||late)pause(stare?(pad?4.1:3.61):late?1.93:1.74);
          travel(0,-1);again=true
       }
       if(q.mode!=='play'||q.p.z<1171.4||q.p.hp<54)break
    }
    travel(0,0);
    const q=state();
    assert.deepEqual(answers(),[side===1?'再扔一片。往右扔，你走左边。':'再扔一片。往左扔，你走右边。']);
    assert(q.p.z<1172&&q.shotCount===0&&q.kills===0&&q.stock===18&&q.ammo===1);
    if(atBoard){
       console.log('木障',stare?'迟行':'停一步',f(close),alarm,q.p.hp,[...tips].slice(-9));
       assert(![...tips].some(t=>/持长枪的是联军/.test(t)));
       if(stare){
          assert(alarm&&[...tips].some(t=>t.includes('低身拉开')));
       }else{
          assert(stayed&&[...tips].some(t=>t.includes('左后方有人看过来')));
          assert([...tips].some(t=>t.includes('先别动')))
       }
    }
    if(stepAside){
       assert.equal(dir,-side);assert(!alarm&&q.p.hp===100);
       console.log('PASS 让开',pad?'触屏':'键鼠',dir,turns,f(q.p.x),f(q.p.z))
    }
    if(stare)assert(alarm);
    else if(beat==='middle'){
       assert(again&&!watched&&[...tips].some(t=>t.includes('先别过')));
       assert(alarm);
    }else if(which==='lane'){
       if(late)assert.equal(side,-1);
       const right=beat==='reverse'?side>0:side<0;
       const line=right?'蹲着走右边':'蹲着走左边';
       assert([...tips].some(t=>t.includes(line)));
       assert(again&&!alarm&&watched>0&&standing>0&&close>1.6&&q.p.hp===100);
       if(beat){
          if(!beat.startsWith('twice')){assert.equal(lead,4);assert(reply>.85)}
          else assert([...tips].some(v=>v.includes('再扔一片')));
          console.log('读完再走',beat,line,'摇头',f(reply),'最近',f(close))
       }
    }
    else assert(alarm&&!watched);
    assert.equal(api.localStorage.getItem(key),old);reset();
    console.log(which,...answers(),[...tips],f(close),f(q.p.z),q.p.hp,alarm?'惊动':'没惊动')
 }
 if(['still','step','lane','alone','fire','flee','sun'].includes(process.env.LAMP_RUN))return china(process.env.LAMP_RUN);
 async function probe(which){
    reset();story.actions.quit();story.actions.goOutside('gate');play(.18);
    if(day.id!==4)sky(4);
    if(!state().crouch)tap('KeyC');play(.27);
    const third=which==='shoulder';if(state().fps===third)tap('KeyV');
    travel(0,-1);play(29,q=>q.p.z<1203);travel(0,0);play(.34);
    if(which==='west'||which==='east'){
       const side=which==='west'?-1:1;
       travel(side,0);play(5,s=>Math.abs(s.p.x-669)>3.6);travel(0,0);play(.34)
    }
    const h=()=>men().find(e=>e.beacon);
    assert(h());const guard=h().id;
    play(.19);
    if(which==='sweep'||which==='other'){
       look((which==='sweep'?.16:-.18)/.00255,0);play(.14);tap('KeyJ');play(.15);
       play(7,q=>h()?.beacon.lift>.87||!!q.combat)
    }
    const duo=which==='sweep'||which==='other';
    const raise=!duo&&which!=='front';
    const center=()=>which==='coat'?cam.position.clone().set(h().x,h().chest,h().z):pos();
    // Patrol positions vary between visits. Lay smoke across the line
    // of fire so this check always has a real occluder.
    if(which==='east'){tap('KeyG');play(.79)}
    if(raise){press('Aim',true);play(.52)}
    for(let i=0;i<14;i++){
       point(center());if(frame(center()).d*h().dist<.034&&(!raise||state().ads>.92))break
    }
    const dark=which==='east',body=which==='coat',solo=which==='stay';
    const before=state(),c=h().beacon,start=pos();
    const ask=status().fileCall;
    console.log(pad?'竖屏':'键鼠',which,guard,f(c.lift),f(start.y),status().sight,f(before.ads),ask?.say);
    if(duo)assert(c.lift>.8&&ask?.say==='借个亮，照照脚底。');
    if(dark||body)assert.notEqual(status().sight,'shade');
    else{
       assert.equal(status().sight,'shade');
       assert.match(find('stTrack').textContent+find('stPrompt').textContent,/风灯/)
    }
    tap('Fire');let q=step();
    assert.equal(q.shotCount,1);press('Aim',false);
    const pin=status().shade;
    if(body){
       assert(q.shotHits===1&&id(guard).hp<100&&!pin);reset();return
    }
    assert(men().every(v=>v.hp===100),'射落风灯伤了人');
    if(dark){
       assert(h()&&!pin&&q.shotHits===0);reset();return
    }
    assert(pin&&!h()&&q.shotHits===1&&q.kills===0);
    assert(!scene.getObjectByName('巡夜 · 石上灯影').visible);
    assert(start.distanceTo(pos())<.021,'风灯跳回腰间');
    assert.equal(find('stCallout').textContent,'风灯灭了');
    const beats=new Set(),calls=new Map();
    for(let i=0;i*dt<(solo?1.78:3.41);i++){
       step();const a=status().fileCall,m=id(guard);
       beats.add(m.activity);if(a)calls.set(a.say,a);
       if(i*dt>.72)assert(Math.hypot(pos().x-pin.x,pos().z-pin.z)<.01)
    }
    const end=pos(),question=calls.get('打着你了？'),answer=calls.get('是灯！我没事！');
    assert(beats.has('抬手护眼')&&beats.has('低头找灯'));
    assert(start.y-end.y>.45&&Math.hypot(end.x-pin.x,end.z-pin.z)<.01);
    console.log('灯落',f(end.y),f(end.x),f(end.z),question?.kind,answer?.kind);
    if(duo)assert(question&&answer&&!question.reply&&answer.reply&&question.kind===ask.kind);
    else assert(!question&&!answer);
    if(!solo){reset();return}
    // Leave the post, take the old trail back. Never write the campaign.
    const saved=()=>JSON.parse(api.localStorage.getItem(key+'.ramble')||'null');
    tap('KeyG');play(.2);
    if(state().crouch)tap('KeyC');play(.1);
    const norm=t=>Math.atan2(Math.sin(t),Math.cos(t));
    for(let i=0;i<13;i++){const delta=norm(Math.PI-state().yaw);if(Math.abs(delta)<.03)break;look(clamp(delta/.00255),0);step()}
    travel(0,-1);if(!pad)press('ShiftLeft',true);
    q=play(26,v=>v.p.z>1271||v.mode!=='play');travel(0,0);if(!pad)press('ShiftLeft',false);
    assert(q.mode==='play'&&q.p.z>1271);
    play(10,v=>!v.combat&&saved()?.shades);play(.7);reset();story.actions.quit();
    const r=saved();
    assert(r.shades.length===1&&r.shades[0].id===pin.id&&r.sky===4&&r.pack.reserve===before.stock);
    story.actions.goOutside();q=play(.48);
    assert(Math.abs(q.p.z-r.z)<.18&&q.stock===r.pack.reserve&&!q.ammo);
    reset();story.actions.quit();story.actions.goOutside('gate');q=play(.64);
    assert(status().shade&&pos().distanceTo(end)<.02&&!h());
    sky(1);sky(4);assert(!h()&&pos().distanceTo(end)<.02);
    console.log('再回宫门',f(q.p.z),q.stock,q.p.hp);
    reset()
 }
 if(['shade','stay'].includes(process.env.LAMP_RUN)){
    for(const which of process.env.LAMP_RUN==='stay'?['stay']:['sweep','other','front','shoulder','coat','east'])await probe(which);
    assert.equal(api.localStorage.getItem(key),old);
    console.log(pad?'竖屏':'键鼠',process.env.LAMP_RUN,'灯影、枪口与按下时的位置通过');return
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
