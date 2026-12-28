'use strict';
// Start at the actual first scene. The only inputs are the same feet,
// look and action controls used by the player. A successful crossing
// must end at the fallen guards, with time still on the old defence.
const assert=require('node:assert/strict');
module.exports=async function ninth(engine,api){
 const {story}=engine,memories=[];
 const {start,step,play,state,press,tap,find,pad,dt,reset,look,walk,select}=require('./roam.cjs').pilot(engine,api);
 const squad=()=>story.encounter().soldiers.filter(e=>e.visible);
 const carrier=()=>squad().find(e=>e.halt?.giving);
 const prompt=()=>find('stPrompt').textContent;
 const tag=pad?'触屏':'键鼠';
 const go=(n,run=true)=>{if(pad)pad.steer(0,n*(run?-1:-.6));else{
    press('KeyW',n>0);press('KeyS',n<0);press('ShiftLeft',run&&!!n)
 }};
 const report=()=>[state().p.z.toFixed(2),state().p.hp,!!state().crouch,!!state().fallen,
    Math.round(state().hold*10)/10,squad().map(e=>e.id+e.activity+(e.seen?'+':'-')).join('/'),prompt()];
 const saved=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
 function readPage(code,text){
    assert.equal(state().kit.ninth,code);assert.equal(saved().pack.ninth,code);
    tap('Escape');assert.equal(story.mode,'pause');
    find('stTabs').children.find(b=>b.dataset.leaf==='history').click();
    const page=find('stPage');
    const rows=page.children.filter(el=>el.className==='paper-note');
    const content=el=>[el.textContent,...el.children.map(content)].join(' ');
    const words=rows.map(content).join(' ');
    assert.match(words,/大宫门前/);assert.match(words,/杨九/);assert.match(words,text);
    if(code==='hand')assert.doesNotMatch(words,/架着|马夫/);
    story.actions.resume();
    console.log('纸背',code,words.slice(0,89))
 }
 function turnToBridge(){
    if(state().crouch)tap('KeyC');
    assert.equal(state().fork?.id,4);play(.77);assert.equal(state().fork?.id,4);
    let s=state(),peak=0,when=0;
    for(let t=0;t<180&&!s.tied;t+=dt){
      if(Math.abs(s.horse.attentive)>peak){
         peak=Math.abs(s.horse.attentive);when=s.horse.distance;
         if(process.env.HORSE_SKIN){
            const left=engine.scene.getObjectByName('枣红 · 左耳'),right=engine.scene.getObjectByName('枣红 · 右耳');
            const [still,turned]=s.horse.attentive>0?[left,right]:[right,left];
            assert(still.rotation.x===0&&Math.abs(turned.rotation.x+.54*peak)<1e-7)
         }
      }
      assert(s.fork&&s.mode==='play');
      const [x,z]=s.fork.target,d=Math.hypot(x-s.p.x,z-s.p.z);
      const a=Math.atan2(x-s.p.x,s.p.z-z)-s.yaw,turn=Math.atan2(Math.sin(a),Math.cos(a));
      const run=!s.fork.waiting&&Math.abs(turn)<.31&&d>.024;
      if(!s.fork.waiting&&Math.abs(turn)>.005)look(Math.min(125,Math.max(-125,turn/.00255)),0);
      press('KeyW',run);if(!pad)press('ShiftLeft',run&&d>4);
      s=step()
    }
    console.log('东石桥听脚步',when,peak);
    assert(peak>.79&&when>2.8&&when<6.26);
    reset();assert(s.tied);assert.equal(s.id,1);
    tap('KeyX');play(.72);
    assert.equal(state().firstRide.from,1);
    assert.equal(state().id,5);assert.equal(state().shotCount,0);
    tap('Escape');
    assert.equal(story.mode,'pause');
    assert.doesNotMatch(story.actions.recentWords().join(' '),/帽子还戴着|你装得还成/);
    story.actions.resume();
    return ['hand',/侍卫掉头往回跑/]
 }
 function askGroom(low){
    if(state().crouch)tap('KeyC');
    for(let id=1;id<=3;id++){
       assert.equal(state().id,id);
       if(id===3){
          if(!state().crouch)tap('KeyC');
          walk(s=>s.dist<15||s.id!==id,90);
          tap('KeyG');play(.22)
       }
       if(state().id===id)walk(s=>s.ready||s.arrived||s.id!==id,90);
       if(state().id===id&&state().ready&&!state().arrived){
         press('KeyE',true);play(1.7,s=>s.id!==id);press('KeyE',false)
       }
       play(8,s=>s.id!==id);
       console.log('问人',state().id,state().leg,state().ready,state().p.hp,state().dist,state().kit.ninth);
       assert.notEqual(state().id,id)
    }
    tap('Escape');
    assert.equal(story.mode,'pause');
    const words=story.actions.recentWords().join(' ');
    console.log('河边',words.slice(-159));
    story.actions.resume();
    assert.match(words,/热河/);assert.match(words,/东哨/);
    assert.match(words,low?/你装得还成/:/帽子还戴着/);
    assert.equal(state().id,504);assert.equal(state().leg,1);
    return low?['word',/还回头看/]:['road',/头一句问的却是杨九/]
 }
 const level=Number(process.env.LEVEL||1);
 if(level!==1){
    const box=api.document.createElement('section');story.actions.options(box);
    const locate=u=>u.dataset.rule==='difficulty'?u:u.children.map(locate).find(Boolean);
    const button=locate(box);assert(button);
    for(let i=0;i<(level+2)%3;i++)button.click();
    assert(button.textContent.includes(['低','标准','险境'][level]));
    console.log(tag,'交战强度',button.textContent)
 }
 function approach(at,wait=0,run=true){
    reset();start();assert.equal(state().stock,[14,10,6][level]);
    play(wait);go(1,run);
    let wave=0,called,here=false;
    // Different step lengths can put the road patrol facing the far
    // arch. Read the man first. Only a man who sees us can call out.
    for(let i=0;i<31/dt&&state().p.z>1196;i++){
       const s=step(),men=squad(),lead=men.filter(o=>o.halt?.giving);
       assert(lead.length<=1);
       if(lead.length){
          const e=lead[0];assert(e.seen);
          if(e.activity==='示意停步'){
            assert(!e.aiming&&!e.shot);
            wave+=dt;called??=e.id;
            assert.equal(called,e.id);
            if(/停步/.test(prompt()))here=true
          }
       }
       if(s.mode!=='play'||s.p.z<=at&&(level===2||here&&wave>.56))break
    }
    go(0);
    console.log(tag,'门内',at,Math.round(1000*wave),...report());
    if(level===2){assert(!here&&!wave);return}
    assert(here&&wave>.56,'没有看到停步手势');
    assert.equal(state().p.hp,100);assert(carrier())
 }
 function lower(){
    tap('KeyC');
    play(1.64,()=>carrier()?.halt.elapsed>=0);
    console.log('压枪',...report());
    assert(state().crouch&&carrier()?.halt.elapsed>=0);
    assert(!state().combat&&squad().every(e=>!e.aiming&&!e.reload));
    assert.equal(state().p.hp,100);
    assert.match(prompt(),/放低/)
 }
 if(level===2){
    approach(1204);play(4);
    assert(squad().some(e=>e.aiming||e.reload||e.shot));
    console.log(tag,'险境没有放行');return
 }
 for(const [z,delay,fast] of [[1204,0,true],[1207,.44,true],[1209,.86,false]]){
    approach(z,delay,fast);lower();play(.76);
    const awake=state();assert(!awake.cleared&&!awake.fallen);
    const allies=squad().filter(e=>e.seen&&e.halt&&!e.halt.giving);
    assert(allies.length>=1&&allies.every(e=>e.raised<.145));
    go(1);play(18,s=>s.cleared||s.p.hp<100||s.mode!=='play');go(0);
    const at=state();
    console.log('到人身旁',...report());
    assert(at.fallen&&at.cleared&&at.hold<15.98&&at.hold>0);
    assert(!at.combat&&at.crouch&&!at.shotCount&&!at.kills&&at.p.hp===100);
    assert.equal(at.stock,level===0?14:10);
    assert(squad().every(e=>!e.halt))
    let s=state(),rise=0;
    assert(s.speaker);
    for(let t=0;t<1.63;t+=dt){
       const u=step();
       assert(u.ninth,'主线自动跳走 '+[u.mode,u.id,u.index,u.p.z]);
       rise=Math.max(rise,u.ninth.hand)
    }
    console.log(tag,'求助',rise,state().ninth,JSON.stringify(state().speaker),prompt());
    assert(rise>.78&&state().ninth.call&&!state().ninth.called);
    assert.match(prompt(),pad?/问路|救人/:/救人/);
    if(z!==1207){
       const yaw=state().yaw;
       go(1);play(6.3,q=>q.p.z<1189.5);go(0);
       play(2.15);
       const past=state();
       console.log('折返前',past.id,past.p.x,past.p.z,past.ninth,prompt());
       assert.equal(past.id,0);assert(!past.arrived&&!past.fallen);
       assert(past.ninth.byStone&&past.ninth.call);
       assert(Math.abs(Math.sin(yaw-past.yaw))<.07);
       go(-1);play(6.3,q=>q.p.z>1193.16);go(0);play(.49);
       assert(state().fallen&&state().ninth.call);
    }
    if(z===1207){
       press('KeyH',true);
       play(3.56);
       assert.equal(state().concealed,'fallen');assert(state().ninth.heard);
       assert(!state().ninth.call);
       press('KeyH',false);play(.81)
    }
    if(z===1209){
       press('Aim',true);play(.49);
       assert(!state().ninth.call);
       if(!pad)tap('KeyU');
       play(.18);press('Aim',false);play(1.2);
       assert(!state().ninth.called);
       assert(state().ninth.call)
    }
    const before=state();
    tap('KeyU');
    let metres=0,turn=0,near=2000,peak=0,rest=0;
    for(let j=0;j*dt<10;j++){
       const was=state().speaker;
       s=step();
       if(!s.ninth.called||!(j%Math.ceil(.57/dt)))console.log(s.p.z,s.speaker?.x,s.speaker?.z,s.speaker?.action,s.speaker?.care,!!s.ready,prompt());
       assert(s.ninth.called&&!s.ninth.call);
       const g=s.speaker;
       const d=Math.hypot(g.x-was.x,g.z-was.z);
       assert(d<dt*3.34);
       peak=Math.max(peak,d/dt);metres+=d;
       if(d>.003)turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(Math.atan2(g.x-was.x,g.z-was.z)-g.dir),Math.cos(Math.atan2(g.x-was.x,g.z-was.z)-g.dir))));
       near=Math.min(near,Math.hypot(g.x-s.p.x,g.z-s.p.z));
       if(s.ninth.arrived&&g.care>.91){rest++;if(rest>6)break}
    }
    console.log('握手',tag,z,s.ninth.behind,s.speaker.gap,s.speaker.care);
    assert(s.ninth.held&&s.speaker.gap<.026);
    console.log('到人身边',metres,peak,turn,near,JSON.stringify(s.ninth),prompt(),s.ready);
    assert(s.ninth.arrived&&s.speaker.care>.91&&near<2.95&&peak>.32&&turn<.204);
    assert.equal(s.kit.cloth,before.kit.cloth);
    assert.equal(s.stock,before.stock);
    assert(s.ready);
    press('KeyE',true);play(1.66,q=>q.arrived||q.id!==0);press('KeyE',false);
    // The hand-off is still playing. A rider can choose the bridge,
    // change their mind and choose again, without skipping the line.
    if(z===1204){
       assert.equal(state().id,0);assert(state().arrived);
       for(const expected of [4,undefined,4]){
          tap('KeyX');const choice=step();
          console.log(tag,'交接寻马',choice.id,choice.arrived,choice.fork?.id);
          assert.equal(choice.fork?.id,expected);
          assert(choice.arrived&&!choice.firstRide&&choice.id===0);
          assert.equal(choice.shotCount,0);
       }
    }
    const after=play(7,q=>q.index>0);
    if(z===1204)assert.equal(after.fork?.id,4);
    else assert.equal(after.fork?.id,undefined);
    console.log('答话',after.id,after.index,after.mode);
    assert(after.index>0);
    assert.equal(after.kit.ninth,z===1207?'hush':'hand');
    require('./shoulder.cjs')(engine,{state,press,tap,look,step,play,dt,pad},z);
    readPage(after.kit.ninth,z===1207?/手指头松开/:/侍卫掉头往回跑/);
    const active=state().carryingNinth;
    const soles=state().kit.ninthWalk;
    assert(active&&soles&&soles[4]===Math.min(active.step,Math.round(active.end/.356)));
    assert.deepEqual(soles,saved().pack.ninthWalk);
    assert(!state().oldCourt);
    const memo=z===1204?turnToBridge():askGroom(z===1207);
    readPage(...memo);memories.push(saved().pack);
    reset();story.actions.quit();story.actions.continue();story.actions.next();play(1.05);
    readPage(...memo)
    assert(!state().carryingNinth);
    assert(!engine.scene.getObjectByName('石上湿痕 · 一只鞋拖着走'));
    const marks=engine.scene.getObjectByName('石上旧痕 · 并肩过前院'),u=state().kit.ninthWalk;
    console.log('旧痕',z,u,state().oldCourt,marks?.geometry.drawRange.count);
    assert(u[4]>=soles[4]);assert.deepEqual(u,saved().pack.ninthWalk);
    assert(marks&&state().oldCourt&&!state().oldCourt.read);
    assert.equal(state().oldCourt.steps,u[4]);
    assert.equal(marks.geometry.drawRange.count,18*(u[4]*2+Math.floor(u[4]/2)));
    if(z===1204&&process.env.BACK_COURT){
       require('./walkback.cjs')(engine,{state,step,press,tap,find,dt,pad,reset,look,walk,play,select},marks);
       if(process.env.BACK_COURT==='only')return
    }
 }
 // The ordinary way out remains a single conversation. If the player
 // asks for help first, speaking on the very next step is legal too.
 for(const ask of [false,true]){
    approach(1204);lower();play(.76);
    go(1);play(18,s=>s.cleared||s.p.hp<100);go(0);
    const at=play(3.5,s=>s.ninth?.call&&s.ready);
    assert(at.ninth?.call&&at.ready);
    if(ask){
       tap('KeyU');
       const left=step();assert(left.ninth.called&&!left.ninth.arrived&&left.ready);
    }
    press('KeyE',true);play(1.62,q=>q.arrived||q.id!==0);press('KeyE',false);
    const next=play(6,q=>q.index>0);
    console.log(tag,ask?'迎上去先问':'直接问路',next.id,next.kit.ninth,next.p.hp,next.stock);
    assert.equal(next.id,1);assert.equal(next.kit.ninth||null,ask?'hand':null);
    assert.equal(saved().pack.ninth||null,ask?'hand':null);
    assert.equal(next.kit.cloth,at.kit.cloth);assert.equal(next.stock,at.stock);
    assert.equal(next.p.hp,100);assert(!next.shotCount&&!next.kills);
    play(9.21);assert.equal(state().id,1);
    assert.equal(!!state().carryingNinth,ask);
    if(ask)assert(state().carryingNinth.d>.48);
    else assert(!state().kit.ninthWalk&&!saved().pack.ninthWalk&&!state().oldCourt);
    assert(!engine.scene.getObjectByName('石上旧痕 · 并肩过前院'))
 }
 await require('./brothers.cjs')(engine,api,memories);
 console.log('PASS',tag,'三次宫门唤回侍卫，伏低、瞄准、折返、先问路与不救')
}
