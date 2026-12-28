'use strict';
// Take a look around between two shots at the front gate.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story,cam}=engine;
 const {start,state,look,step,press,tap,reset,play,pad,dt,find}=require('./roam.cjs').pilot(engine,api);
 const eye=cam.position.clone(),track=()=>find('stTrack').textContent;
 const scene=()=>story.encounter(),by=id=>scene().soldiers.find(e=>e.id===id);
 const clamp=d=>Math.min(127,Math.max(-127,d));
 // A clear shot alongside the offer of a dressing uses a smaller
 // readout. There must still be exactly one working countdown.
 function beside(){
    const box=find(pad?'stShoot':'stSecond');
    if(!box.classList.contains('quickReply'))return 0;
    const bar=find('stTrack');
    assert(!track()&&!bar.classList.contains('drawGrace'));
    assert.match(find(pad?'stFireWord':'stOther').textContent,/补射/);
    assert(/抛布/.test(find('stPrompt').textContent)||pad&&find('stHand').children.some(
       e=>!e.hidden&&e.dataset.key==='KeyU'&&/抛布/.test(e.textContent)));
    const f=parseFloat(box.style.getPropertyValue('--reply-left'))/100;
    assert(f>0&&f<=1);
    return f
 }
 const unit=q=>1-q.ads*(q.fps&&q.weapon==='rifle'?.63:.49);
 function steer(x,z){
    if(pad)return pad.steer(x,z);
    press('KeyW',z<0);press('ShiftLeft',z<0);
    press('KeyA',x<0);press('KeyD',x>0)
 }
 function offset(e){
    const v=eye.set(e.x,e.chest??e.y,e.z).project(cam),m=cam.projectionMatrix.elements;
    const x=Math.atan(v.x/m[0]),y=-Math.atan((v.y-.1)/m[5]);
    return {x,y,d:v.z>1?10:Math.hypot(x,y)}
 }
 function point(e){
    const {x,y}=offset(e),k=unit(state());
    look(clamp(x/(.00255*k)),clamp(y/(.00226*k)));return step()
 }
 function approach(third,z,bias){
   start();if(state().fps===third)tap('KeyV');
   assert.equal(state().fps,!third);
   play(.24);steer(0,-1);play(28,s=>s.p.z<=z);steer(0,0);play(.29);
   if(bias){
      steer(Math.sign(bias),0);play(1,s=>Math.abs(s.p.x-669)>=Math.abs(bias));steer(0,0);play(.22)
   }
   assert(state().p.hp>0)
 }
 function enter(third,z,bias){
   approach(third,z,bias);
   assert.equal(state().p.hp,100);press('Aim',true);play(.69);
   const nearest=scene().soldiers.filter(e=>e.visible&&!e.leaving&&!e.disarmed&&e.hp&&e.seen)
      .sort((a,b)=>offset(a).d-offset(b).d)[0];
   assert(nearest);
   let q;
   for(let i=0;i<22;i++){
      q=point(by(nearest.id));
      if(q.ads>.91&&q.target)break
   }
   assert(q.target);tap('Fire');q=step();assert.equal(q.shotHits,1);
   assert(q.follow&&!q.ammo);play(.53)
 }

 const keytext=(key,re)=>{
   const box=api.document.createElement('section');
   story.actions.options(box);
   const get=b=>b.dataset.rule===key?b:b.children.map(get).find(Boolean);
   const b=get(box);assert(b&&!b.disabled);
   for(let i=0;re&&i<6&&!re.test(b.textContent);i++)b.click();
   if(re)assert.match(b.textContent,re);
   return b.textContent
 };
 // First shot on the left. Lower, raise and wait at the same
 // bearing on the right. Another coat can cross the first.
 if(process.env.TRACK_COAT){
   const read=()=>pad?/再点射击/:/再扣扳机/;
   function again(late){
     enter(true,1197,-1.464);
     const ammo=state().stock;
     press('Aim',false);play(.875);press('Aim',true);play(.352);
     for(let i=0;i<56&&by(2).hp;i++){
        const q=point(by(2));
        if(q.ads>.89&&q.target&&!scene().sight&&offset(by(2)).d<.009&&by(2).activity!=='退回掩体')break
     }
     if(late){
        for(let i=0;i*dt<4.6;i++){
           if(by(2).activity==='瞥见侧面'&&by(2).knee>.91)break;
           if(by(2).knee>.40)point(by(2));else step()
        }
        for(let i=0;i<6;i++){point(by(2));if(offset(by(2)).d<.0025)break}
     }
     const before=state(),a=before.yaw,b=before.pitch;
     assert(before.follow&&before.target&&before.shotCount===1);
     assert.match(track(),read());
     let seen=0,turn=0,absent=0,first=0;
     const until=before.elapsed+6.5;
     for(let i=0;i*dt<6.5;i++){
        const q=step(),e=by(2);
        if(q.p.hp<20||q.elapsed>=until)break;
        assert.equal(q.shotCount,1);
        assert.equal(q.stock,ammo);
        if(!q.follow)continue;
        if(!q.target){
           assert.doesNotMatch(track(),read());
           if(track()==='可用短铳补射')absent++;
           if(q.sleeveHint){
              assert.equal(q.sleeveHint,1);
              assert.equal(track(),'往右一点');
              assert(e.hp&&e.visible&&offset(e).x>0);
              assert.equal(q.yaw,a);assert.equal(q.pitch,b);
              if(!turn)first=q.elapsed;
              turn++
           }
        }else if(read().test(track()))seen++
     }
     assert(seen&&absent);
     if(pad)assert(turn>0&&turn*dt<.65);
     else assert.equal(turn,0,'交错和掩住时不能指向第二件衣服');
     console.log(pad?'竖屏':'键鼠',late?'停过再瞄':'举枪',seen,'帧对上',absent,'帧留弹',turn,'帧向右',first.toFixed(3));
     reset()
   }
   again(false);again(true);return
 }
 if(process.env.CROSSING_COATS){
    // Keep the sight on the second guard while a man runs across
    // to the fallen rifleman. Neither soldier is moved by the test.
    assert(pad&&dt===.04,'TOUCH=1 DT=.04');
    const ray=cam.position.clone(),v=ray.clone();
    function reach(e,q){
       const o=cam.position,[x,y]=q.steadySight;
       ray.set(x,.1+y,.5).unproject(cam).sub(o).normalize();
       const d=((e.x-o.x)*ray.x+(e.z-o.z)*ray.z)/(ray.x*ray.x+ray.z*ray.z);
       v.copy(o).addScaledVector(ray,d);
       return {d,side:Math.hypot(v.x-e.x,v.z-e.z),height:v.y-e.chest}
    }
    const lineUp=z=>{
       approach(true,z,-1.65);
       play(4,q=>q.elapsed>13.054);
       press('Aim',true);play(.54);
       for(let i=0;i<12;i++){
         const q=point(by(0));
         if(q.target&&offset(by(0)).d<.018)break
       }
       assert.equal(scene().underSight,0);
       tap('Fire');step();press('Aim',false);play(.914);press('Aim',true);
       play(.427);
    };
    for(const z of [1196.66,1197.08,1196.35]){
       lineUp(z);
       let left=0,front=0,right=0;
       for(let i=0;i*dt<6.34;i++){
         const q=point(by(2)),a=reach(by(4),q),b=reach(by(2),q),id=scene().underSight;
         if(a.d>=b.d||a.side>=.348+.006*a.d||Math.abs(a.height)>.248||
            b.side>.11||Math.abs(b.height)>.11||!q.target)continue;
         if(a.side>.348){
            assert.equal(id,2,'准星在后排，前排衣袖没有遮住他');
            if(front)right++;else left++
         }else{
            assert.equal(id,4,'不可穿过挡在前面的身体');
            front++
         }
       }
       assert(front>=3&&left+right>=1);
       assert.equal(state().shotCount,1);
       console.log('PASS 跑过枪口',z,left,front,right);
       reset()
    }
    // Aim and fire for real. A man can enter or clear the line
    // while the hand is drawing. Both shots should count once.
    for(const [phase,pressed,hit] of [['入场前',2,2],['袖旁',2,4],['挡住',4,4],['让开',4,2]]){
       lineUp(1196.66);
       let last=10,passed=false,offset;
       for(let j=0;j*dt<5;j++){
          const q=point(by(2)),mate=by(4);
          const a=reach(mate,q),b=reach(by(2),q);
          if(mate.activity!=='赶去救人'||mate.speed<1.1||a.d>=b.d||b.side>.14)continue;
          const s=a.side;
          if(s<.18)passed=true;
          if(phase==='入场前'&&s>.72&&s<.95||
             phase==='袖旁'&&!passed&&s>.348&&s<.532||
             phase==='挡住'&&s<.155&&last>s||
             phase==='让开'&&passed&&s>.12&&s<=.348&&last<s){
             offset=s;break
          }
          last=s
       }
       const before=scene().underSight;
       console.log('按下',phase,state().elapsed,offset,before);
       assert(offset!==undefined&&before===pressed,phase);
       tap('Fire');
       for(let i=0;i<12&&state().shotCount<2;i++)point(by(2));
       const q=state(),n=by(2).hp===0?2:by(4).hp===0?4:0;
       console.log('交叉',phase,before,n,q.shotCount,q.shotHits);
       assert.deepEqual([q.shotCount,q.shotHits,q.kills,n],[2,2,2,hit]);
       assert.equal(by(hit===2?4:2).hp,100);
       reset()
    }
    return
 }
 if(process.env.FIND_RIFLE){
    const slide=(x,z,t,condition)=>{
       steer(x,z);const q=play(t,condition);steer(0,0);
       return q
    };
    const prompt=()=>find('stPrompt').textContent;
    const angle=a=>{
       for(let i=0;i<15;i++){
          const d=a-state().yaw;
          const x=Math.atan2(Math.sin(d),Math.cos(d));
          if(Math.abs(x)<.005)break;
          look(clamp(x/.00255),0);step()
       }
    };
    for(const third of [false,true]){
       approach(third,1198.45,-1.5);play(third?1.158:.29);
       for(let i=0;i<15;i++){
          const q=point(by(0));
          if(q.target&&offset(by(0)).d<.009)break
       }
       tap('Fire');step();play(2,()=>scene().drops.some(o=>o.id===0&&o.landed));
       const gun=scene().drops.find(o=>o.id===0);
       console.log('头一支',third,gun?.x,gun?.z,gun?.landed,state().p.hp);
       assert(gun?.landed);
       const x=gun.x<666?665.37:665.39;
       angle(Math.atan2(x-state().p.x,state().p.z-1186.93));
       slide(0,-1,5,q=>q.p.z<1187.45||q.navBlock>.24);play(.12);
       angle(0);
       steer(0,-1);
       const q=play(2,s=>scene().withinReach!=null||s.navBlock>.62);
       console.log('箱边',third,q.p.x,q.p.z,q.p.hp,q.navBlock,q.yaw,scene().withinReach,prompt());
       const tip=prompt();steer(0,0);play(.14);
       assert.match(tip,pad?/拾枪　·　往右绕/:/拾枪　·　按 D 往右绕/);
       assert(!q.kit.improved&&q.navBlock>.38&&scene().withinReach===null);
       assert.doesNotMatch(prompt(),/往右绕/);
       slide(1,0,1,s=>s.p.x>=667.16||scene().withinReach!=null);
       play(.12);slide(0,-1,1.1,s=>scene().withinReach!=null);
       play(.16);
       assert(scene().withinReach!=null,[third,state().p.x,state().p.z,state().p.hp,prompt()]);
       console.log('看见枪',third,state().p.x,state().p.z,prompt());
       tap('Digit1');play(.54);
       const done=state();
       assert(done.kit.improved&&done.weapon==='rifle'&&done.ammo===1&&done.shotCount===1);
       console.log('缴枪',third,done.p.hp,done.stock);
       assert(done.stock===14&&done.kit.salvaged===5);
       // Step clear of the trunk before raising the replacement.
       slide(1,0,1.65,s=>s.p.x>=667.52);play(.12);
       press('Aim',true);
       let at;
       for(let j=0;j*dt<2.5;j++){
          at=point(by(2));
          if(at.target&&at.ads>.83&&offset(by(2)).d<.015)break
       }
       console.log('再举枪',third,at.elapsed,at.p.hp,at.p.x,at.p.z,at.target,at.ads,
          by(2).activity,by(2).hp,by(2).visible,at.muzzleCovered,track());
       assert(at.target&&at.ads>.8&&at.ammo===1&&at.shotCount===1);
       tap('Fire');step();const hit=play(.35);press('Aim',false);
       assert.deepEqual([hit.shotCount,hit.shotHits,hit.ammo,hit.stock],[2,2,0,14]);
       assert(hit.follow&&hit.p.hp>0);
       console.log('PASS 拾起再开',third,hit.p.hp,hit.shotHits,hit.stock);
       reset()
    }
    return
 }
 // On a narrow screen the next raised gun is beyond the right edge.
 // Neither the previous hit nor a new shot may follow a look over there.
 if(process.env.HEAR_NEXT){
    const label=()=>find('stCallout'),prompt=()=>find('stPrompt').textContent;
    const offered=()=>pad?find('stHand').children.some(b=>b.dataset.key==='KeyP'&&!b.hidden&&b.textContent==='向右看'):
      prompt().includes('P 向右看');
    for(const action of process.env.HEAR_NEXT.split(' ')){
       approach(action==='shoulder',1198.53,-1.67);
       for(let i=0;i<22;i++){
          const q=point(by(0));
          if(q.target&&offset(by(0)).d<.027)break
       }
       const eye=state();assert(eye.target&&eye.ads<.03&&eye.ammo);
       tap('Fire');step();
       const first=play(.25,s=>s.shotHits===1);
       console.log('先开一枪',action,first.p.x,first.p.z,first.elapsed,label().textContent,label().style.opacity);
       assert.equal(first.shotCount,1);assert.equal(first.shotHits,1);
       assert.match(label().textContent,/击倒|命中头部/);
       play(.11);tap('KeyR');step();
       const cue=play(3.75,offered),guard=by(2);
       const direction=Math.atan2(guard.x-cue.p.x,cue.p.z-guard.z);
       console.log('听到动静',action,cue.elapsed,cue.yaw,direction,cue.reload,offered(),guard.activity,prompt());
       assert(offered()&&cue.reload>0&&direction-cue.yaw>.28&&direction-cue.yaw<1.15);
       if(action==='stay'){
          const end=play(.63);
          assert(!end.glancing&&Math.abs(end.yaw-cue.yaw)<.03&&end.shotCount===1);
       }else{
          tap('KeyP');step();
          const end=play(.9,q=>!q.glancing);
          console.log('向右看',action,end.elapsed,end.yaw,offered(),end.reload,label().textContent,label().style.opacity);
          assert(!end.glancing&&Math.abs(end.yaw-direction)<.12);
          assert(!label().textContent&&+label().style.opacity===0);
          assert(!offered()&&end.shotCount===1&&end.shotHits===1);
          assert(end.ammo+end.stock===cue.stock&&(end.reload>0||end.ammo===1))
       }
       reset()
    }
    return
 }
 // The long gun is empty. Drop the right button, find the second
 // musketeer with the bare dot and press the left button once more.
 if(process.env.RETURN_FIRE){
    for(const name of process.env.RETURN_FIRE.split(' ')){
       const legacy=name==='legacy',shoulder=name==='shoulder',away=name==='away',over=name==='over';
       if(legacy)keytext('followShot',/再瞄/);
       enter(shoulder,1197,-1.5);
       const first=state();
       press('Aim',false);
       const start=play(7,()=>by(2).shot>0);
       console.log('第一个还手的人',name,first.elapsed,start.elapsed,by(2).hp,by(2).reload,by(2).activity,by(2).seen);
       assert(by(2).shot>0&&by(2).reload>0,'等第二个人开枪');
       let t;
       const grace=()=>{
          const bar=find('stTrack');
          return bar.classList.contains('drawGrace')?Number(bar.style.getPropertyValue('--draw-left')):beside()
       };
       // The breastwork would hide his hands at the moment of the
       // strike. Walk round the west end and keep him in view.
       if(over){
          steer(-1,0);play(4.2,v=>first.p.x-v.p.x>=7);steer(0,0);play(.19);
          let previous,crossed=false;
          for(let n=0;n*dt<7;n++){
             t=point(by(2));
             const row=[by(2).reload,scene().underSight,t.follow,grace(),track()];
             if(previous&&previous[0]>3.75&&row[0]<=3.75){
                console.log('压弹那一拍',JSON.stringify([previous,row]));
                assert(previous[1]===2&&row[1]===2&&previous[2]&&!row[2]);
                assert(Math.abs((previous[0]-3.75)/3.75-previous[3])<.0011&&!row[3]);
                crossed=true;break
             }
             previous=row
          }
          assert(crossed)
       }else{
          play(name==='late'?2.78:.96);
          for(let i=0;i*dt<.85;i++){
             t=point(by(2));
             if(scene().underSight===2&&offset(by(2)).d<.006)break
          }
       }
       if(away){look(-126,-68);t=step()}
       const delay=t.elapsed-start.elapsed,offer=!legacy&&!away&&!over;
       console.log('烟后',name,delay.toFixed(3),t.p.hp,scene().underSight,t.follow,
          by(2).activity,by(2).reload,offset(by(2)).d.toFixed(4),track());
       assert(t.p.hp>0&&!t.ammo&&t.shotCount===1&&!t.drawingSecond&&!t.reload&&t.ads<.1);
       assert(away?scene().underSight==null:scene().underSight===2);
       assert(by(2).reload>0&&delay>.9&&over===(by(2).reload<=3.75));
       if(name==='late')assert(delay>2.62);
       assert.equal(t.follow,offer);
       if(offer){
          if(!beside())assert.match(track(),pad?/再点射击/:/再扣扳机/);
          assert(Math.abs(grace()-(by(2).reload-3.75)/3.75)<.0011)
       }
       if(name==='load')tap('KeyR');
       else if(name!=='wait')tap('Fire');
       if(name==='cancel')look(120,0);
       const end=play(.65);
       console.log('还手',name,end.p.hp,end.weapon,end.shotCount,end.shotHits,end.stock,end.reload);
       assert(!end.drawingSecond&&first.stock===end.stock);
       if(name==='wait')assert(!end.reload&&end.shotCount===1&&end.weapon==='rifle');
       else if(!offer||name==='load')assert(end.reload>0&&end.shotCount===1&&end.weapon==='rifle');
       else if(name==='cancel')assert(end.shotCount===1&&end.weapon==='pistol'&&end.ammo);
       else assert(!end.reload&&end.shotCount===2&&end.shotHits===2&&end.weapon==='pistol'&&!end.ammo);
       console.log('PASS 烟后回枪',pad?'触屏':'键鼠',name,delay.toFixed(3),end.shotHits);
       reset();
       if(legacy)keytext('followShot',/连点/)
    }
    return
 }
 if(process.env.BARE_DOT){
    const line=id=>{
       const q=state(),e=by(id),o=cam.position,[x,y]=q.steadySight;
       const ray=o.clone().set(x,.1+y,.5).unproject(cam).sub(o).normalize();
       const d=((e.x-o.x)*ray.x+(e.z-o.z)*ray.z)/(ray.x**2+ray.z**2);
       const v=o.clone().addScaledVector(ray,d),side=Math.hypot(v.x-e.x,v.z-e.z);
       return [id,+side.toFixed(4),+(v.y-e.chest).toFixed(4),+d.toFixed(3),e.hp,e.activity]
    };
    for(const name of process.env.BARE_DOT.split(' ')){
       const shoulder=name==='shoulder',legacy=name==='legacy',manual=name==='load';
       if(legacy)keytext('followShot',/再瞄/);
       enter(shoulder,1197,-1.5);
       const first=state();
       press('Aim',false);
       if(name==='signal')tap('KeyU');
       if(name==='late')play(.94);
       let t;
       for(let j=0;j*dt<6;j++){
          t=point(by(2));
          if(scene().underSight===2&&by(2).aiming>.09&&t.ads<.1&&offset(by(2)).d<.012)break
       }
       const stamp=()=>[+(state().elapsed-first.elapsed).toFixed(3),scene().underSight,line(2),line(4)];
       const shown=track();
       console.log('面对来枪',name,t.follow,t.p.hp,shown,JSON.stringify(stamp()));
       assert.equal(scene().underSight,2);
       assert(t.shotCount===1&&!t.ammo&&!t.drawingSecond&&!t.reload&&t.ads<.1&&by(2).aiming);
       assert.equal(t.follow,!legacy);
       if(!legacy&&!beside())assert.match(shown,pad?/再点射击/:/再扣扳机/);
       const trace=[stamp()];
       if(manual)tap('KeyR');
       else if(name==='hold')press('Fire',true);
       else if(name!=='wait')tap('Fire');
       if(name==='cancel')look(121,0);
       let result;
       for(let j=0;j*dt<.66;j++){
          const q=step();
          if(!result){
             trace.push(stamp());
             if(q.shotCount===2)result=q
          }
       }
       if(name==='hold')press('Fire',false);
       const end=state();
       console.log('再点开火',name,end.weapon,end.p.hp,end.shotCount,end.shotHits,end.stock,end.ammo,end.reload,JSON.stringify(trace));
       assert.equal(first.stock,end.stock);
       assert.equal(end.drawingSecond,false);
       if(legacy||manual){
          assert(end.reload>0&&end.shotCount===1&&end.weapon==='rifle'&&!end.ammo)
       }else if(name==='wait'){
          assert(end.shotCount===1&&end.weapon==='rifle'&&!end.reload)
       }else if(name==='cancel'){
          assert(end.shotCount===1&&end.weapon==='pistol'&&end.ammo===1)
       }else{
          assert(result&&end.weapon==='pistol'&&!end.ammo&&!end.reload);
          assert.equal(end.shotCount,2);assert.equal(end.shotHits,2);
          // A man sprinting into the very first shot can already
          // be down. Count only the new impact at the second trigger.
          const hit=trace[0].slice(2).filter(([id,,,,hp])=>hp&&!by(id).hp);
          assert.equal(hit.length,1);assert.equal(end.kills,first.kills+1);
          if(hit[0][0]===4){
             const entered=trace.some(([,,a,b])=>b[3]<a[3]&&b[1]<.35&&Math.abs(b[2])<.62);
             assert(entered,'只擦过衣袖，不能挡住准星下的人')
          }
       }
       if(legacy)keytext('followShot',/连点/);
       console.log('PASS 放下瞄准',pad?'触屏':'键鼠',name,end.shotCount,end.shotHits);
       reset()
    }
    return
 }
 if(process.env.BELT_STEP){
    // Follow the coat withdrawing behind the gate. On the inner edge of
    // the reticle it used to cross the line before the hand could fire.
    for(const label of ['normal','plain','away','turn','low']){
       const low=label==='low',plain=label==='plain',away=label==='away',turn=label==='turn';
       const angle=away?.019:.012,lead=away?.66:.73;
       if(low)keytext('difficulty',/低/);
       if(plain)keytext('slowAim',/关/);
       approach(true,1198,-1.5);play(.32);
       for(let i=0;i<18;i++){
          if(point(by(0)).target&&offset(by(0)).d<.009)break
       }
       const before=state();assert(before.ammo&&before.target);
       tap('Fire');const first=step();assert.equal(first.shotHits,1);assert(first.follow);
       let shot=null,aim=null,frames=0;
       for(let k=0;k*dt<6.4;k++){
          if(!shot&&state().elapsed-first.elapsed>.51){
             const pos=offset(by(2)),h=pos.x-angle;
             if(Math.abs(h)>.0026||Math.abs(pos.y)>.0023)
                look(clamp(h/.00255),clamp(pos.y/.00226))
          }
          const r=step(),m=by(2);
          if(m.reload>0&&aim==null)aim=r.elapsed;
          if(!shot&&aim!=null&&r.elapsed>=aim+lead){
             shot=r;assert.equal(m.activity,'退回掩体');
             assert.equal(r.target,!away);
             if(pad)assert.equal(find('stShoot').classList.contains('inRange'),!away);
             tap('Fire');if(turn)look(120,0)
          }else if(shot){
             ++frames;
             if(r.shotCount===2||frames*dt>.48)break
          }
       }
       const end=state();
       assert(shot&&shot.follow&&!end.drawingSecond,label);
       assert.equal(end.stock,before.stock);
       assert.equal(end.weapon,'pistol');
       assert.equal(end.shotCount,turn?1:2);
       assert.equal(end.ammo,turn?1:0);
       assert.equal(end.shotHits,plain||turn||away?1:2);
       const elapsed=end.elapsed-shot.elapsed;
       if(!turn){
          assert(frames*dt>=.117&&frames*dt<.117+dt);
          if(plain||away)assert(elapsed>.11);
          else assert(elapsed>.027&&elapsed<.029)
       }
       console.log('补射划过衣角',label,end.shotHits,end.shotCount,frames,elapsed.toFixed(4),end.ammo);
       if(low)keytext('difficulty',/标准/);
       if(plain)keytext('slowAim',/推荐/);
       reset()
    }
    return
 }
 // The partner can leave portrait view while the second musketeer
 // is still on screen. There is no invisible prompt or automatic throw.
 if(process.env.CLOTH_EDGE){
    approach(false,1198.71,-1.71);
    const hand=()=>find('stHand').children.some(b=>!b.hidden&&b.dataset.key==='KeyU'&&/抛布/.test(b.textContent));
    const badge=()=>find('stShoot').classList.contains('quickReply');
    const centre=id=>{
       for(let i=0;i<16;i++){
          const q=point(by(id));
          if(offset(by(id)).d<.016&&(!by(id).hp||q.target))break
       }
    };
    centre(0);tap('Fire');step();
    const first=play(.3,q=>q.shotCount===1);
    assert(first.shotHits===1&&first.kit.cloth===3);
    const up=play(4.3,hand);
    console.log('窄屏 · 看手',up.elapsed,up.dressingCue,up.yaw,hand(),badge());
    assert(hand()&&!badge());
    centre(2);
    const out=state();
    console.log('窄屏 · 抬头',out.elapsed,out.dressingCue,out.yaw,hand(),badge(),track());
    assert(out.target&&!hand()&&!badge()&&out.shotCount===1&&out.kit.cloth===3);
    assert.match(track(),/补射/);
    centre(0);
    const back=play(.62,hand);
    console.log('窄屏 · 回到手边',back.elapsed,back.dressingCue,back.yaw,hand(),badge(),back.kit.cloth);
    assert(hand()&&!badge()&&back.kit.cloth===3);
    tap('KeyU');step();const done=play(1.8);
    assert.equal(done.kit.cloth,2);
    assert.equal(done.shotCount,1);assert(!hand()&&!badge());
    console.log('PASS 竖屏看手、抬头、防误触、回看和递布');
    reset();return
 }
 if(process.env.CLOTH_REPLY){
   const spare=()=>find(pad?'stShoot':'stSecond');
   const shown=()=>spare().classList.contains('quickReply');
   const left=beside;
   const line=()=>find(pad?'stFireWord':'stOther').textContent;
   for(const opt of ['shot,1198.71,-1.65','cloth,1198.71,-1.65','side,1198.53,-1.58','sidecloth,1198.53,-1.58']){
      const [mode,z,bias]=opt.split(',');
      approach(mode.includes('side'),Number(z),Number(bias));
      function centre(id){
         for(let i=0;i<16;i++){
            const q=point(by(id));
            if(q.target&&offset(by(id)).d<.016)break
         }
      }
      centre(0);
      tap('Fire');step();
      const first=play(.26,q=>q.shotCount===1);
      assert.equal(first.shotHits,1);assert(!shown());
      let both=0,wait=0,sign='',last=1,seen='',triple;
      const cloth=()=>/抛布/.test(find('stPrompt').textContent)||pad&&find('stHand').children.some(e=>
        !e.hidden&&e.dataset.key==='KeyU'&&/抛布/.test(e.textContent));
      for(let i=0;i<182;i++){
         const q=point(by(2));
         if(!q.follow||q.elapsed-first.elapsed>5.48)break;
         const text=[q.dressingCue,!!q.target,!!cloth(),!!shown(),by(2).activity,track()].join('/');
         if(sign!==text){seen+=text+' ';sign=text}
         if(!cloth())continue;
         wait++;
         if(!shown())continue;
         assert(!track()&&q.target&&q.follow&&!q.ammo&&q.shotCount===1);
         assert.match(line(),/补射/);
         const f=left();
         assert(f>0&&f<=last&&Math.abs(f-(1-(q.elapsed-first.elapsed)/6))<.02);
         last=f;both++;
         if(both>=5){triple=q;break}
      }
      console.log('手边',opt,first.p.x.toFixed(2),first.p.z.toFixed(2),wait,both,last,seen);
      assert(triple,mode+' 三人没有同时进入视野');
      if(mode.includes('cloth')){
         const before=triple.kit.cloth;
         tap('KeyU');step();play(1.44);
         assert.equal(state().kit.cloth,before-1);
         assert.equal(state().shotCount,1);
         console.log('给布',state().kit.cloth,before,state().shotCount,shown(),state().dressingCue)
      }else{
         tap('Fire');step();play(1.1);
         assert.equal(state().kit.cloth,triple.kit.cloth);
         assert.equal(state().shotCount,2);assert.equal(state().shotHits,2);
         assert.equal(state().weapon,'pistol');
         console.log('还击',state().shotCount,state().shotHits,state().weapon,shown(),line())
      }
      assert(!shown()&&!/补射/.test(line()));
      reset()
   }
   console.log('PASS 布留在左手，另一只手可以拔枪');
   return
 }
 function hip(name,clearSky=false){
   const easy=name==='easy',hard=name==='hard',quiet=name==='quiet';
   const old=name==='legacy'||name==='off';
   if(old)keytext('followShot',name==='legacy'?/再瞄/:/原枪/);
   if(hard||easy)keytext('difficulty',hard?/险境/:/低/);
   if(quiet)start();
   else{approach(name==='third',hard?1207:1197,hard?0:-1.5);play(.29)}
   const reverse=name==='reverse',held=name==='hold';
   if(reverse){tap(pad?'SwapGun':'Digit2');play(.74)}
   const centre=id=>{
      for(let i=0;i<14;i++){
         const q=point(by(id));
         if(offset(by(id)).d<.009&&q.target)return
      }
   };
   const timer=()=>{
      const t=find('stTrack');
      return t.classList.contains('drawGrace')?Number(t.style.getPropertyValue('--draw-left')):beside()
   };
   if(!quiet&&!hard&&name!=='miss'&&!clearSky)centre(0);
   else if(!quiet){look(0,-119);step()}
   const before=state(),firstHit=Number(!quiet&&!hard&&name!=='miss'&&!clearSky);
   assert(!before.ads&&before.ammo===1&&before.shotCount===0,name);
   const rim=()=>find('stShoot').classList.contains('inRange');
   if(pad)assert.equal(rim(),!!firstHit,name+' 准星对上后');
   if(held)press('Fire',true);else tap('Fire');
   const first=step(),allowed=!old&&!hard&&!quiet;
   assert.equal(first.follow,allowed,name);
   assert.equal(first.shotHits,firstHit,name);
   if(allowed){
      assert.match(track(),/补射/);
      assert(timer()>.96&&timer()<=1,'第一枪 '+name+' '+timer())
   }else assert.equal(timer(),0);
   // During the gate's first shot both the men and the invitation
   // slow down. Measure the same elapsed field time as the player.
   // Empty sky at the deadline. A second man can step into the
   // old aim point while the player lets the six seconds run down.
   if(name==='end'){look(0,-119);step()}
   if(name==='expire'||name==='end')play(8.4,q=>q.elapsed-first.elapsed>=(name==='expire'?6.11:5.89));
   else if(name==='wide')play(6.6,q=>q.elapsed-first.elapsed>=4.32);
   else play(held?1.3:name==='quick'?0:.34);
   if(held)press('Fire',false);
   if(name==='raise'){press('Aim',true);play(.59)}
   if(name==='pause'){tap('Escape');play(.28);story.actions.resume();step()}
   if(name==='smoke'){tap('KeyG');step()}
   if(name==='air'){look(0,-119);step()}
   if(!hard&&!['quiet','quick','pause','smoke','end','expire','reload','air'].includes(name))centre(2);
   const ready=allowed&&!['pause','smoke','expire'].includes(name),next=state(),left=timer();
   assert.equal(next.shotCount,1,name+' 长按连发');
   assert.equal(next.follow,ready,name);
   if(name==='raise'||!ready)assert.equal(left,0,name);
   else if(name==='end'&&!clearSky&&!left){
      // A visible request for cloth can take the slot just before
      // expiry. The pistol must still fire. Check the clock without
      // the request in a separate run below.
      assert.equal(track(),'');
      const hand=find('stHand').children.some(e=>!e.hidden&&e.dataset.key==='KeyU'&&/抛布/.test(e.textContent));
      assert(hand||/抛布/.test(find('stPrompt').textContent),'没有递布提示，补射倒计时也不见了');
      assert(next.elapsed-first.elapsed>=5.89&&next.elapsed-first.elapsed<6);
      console.log('递布提示优先，补射未过期',next.elapsed-first.elapsed)
   }else{
      assert(left>0&&left<=1,name+' '+left);
      assert(Math.abs(left-(1-(next.elapsed-first.elapsed)/6))<.0006,name+' 补射时间 '+left);
      if(name==='end')assert(left<.05);
      if(held)assert(left<.84);
      if(name==='wide'){
         console.log('迟扣',next.elapsed-first.elapsed,left,!!next.target,next.boardRead);
         assert(next.elapsed-first.elapsed>4.31&&left<.29&&left>.10)
      }
   }
   if(pad&&['first','third','air','miss','reverse','easy','legacy','off','quiet'].includes(name))
      assert.equal(rim(),ready&&name!=='air',name+' 换手前');
   const pen=find('stReticle').getContext('2d'),lines=[];
   const move=pen.moveTo;
   pen.moveTo=(x,y)=>{if(y===-3.7&&x>0)lines.push(x);move.call(pen,x,y)};
   if(name==='reload')tap('KeyR');else tap('Fire');
   if(name==='turn')look(119,0);
   if(name==='many'){tap('Fire');tap('Fire')}
   const fired=play(.65),load=!ready||name==='reload',cancel=name==='turn';
   pen.moveTo=move;
   if(!load&&!cancel){
      assert(lines.length>0&&lines.every((x,i)=>i===0||x<lines[i-1]),name+' 拔枪 '+lines.join(','))
   }else assert(!lines.length,name);
   const hits=firstHit+Number(!load&&!cancel&&!['quick','air','end'].includes(name));
   assert.equal(fired.shotCount,load||cancel?1:2,name);
   assert.equal(fired.shotHits,hits,name);
   assert.equal(fired.reload>0,load,name);
   assert.equal(fired.stock,before.stock,name);
   assert.equal(fired.ammo,Number(cancel),name);
   assert.equal(fired.weapon,load||reverse?'rifle':'pistol',name);
   assert(!fired.follow&&!fired.drawingSecond&&!timer(),name);
   console.log(pad?'触屏':'键鼠','没举枪',name,before.p.hp,fired.p.hp,left,fired.weapon,
      fired.shotCount,fired.shotHits,fired.ammo,fired.stock,fired.reload.toFixed(2));
   if(name==='raise')press('Aim',false);
   if(hard||easy)keytext('difficulty',/标准/);
   if(old)keytext('followShot',/连点/);
   reset()
 }
 if(process.env.FROM_HIP){
    assert.match(keytext('followShot'),/连点/);
    const checks=process.env.FROM_HIP==='all'?
       'first third quick hold turn reload air miss wide expire end many quiet pause smoke raise reverse legacy off easy hard':process.env.FROM_HIP;
    for(const name of checks.split(' '))hip(name);
    if(checks.split(' ').includes('end'))hip('end',true);
    return
 }
 function next(option){
   const legacy=option==='legacy';
   if(legacy)keytext('followShot',/仅按住|持续瞄准|按住补射/);
   const third=option==='shoulder';
   const e=()=>by(2);
   enter(third,1197,-1.5);
   const start=state(),stock=start.stock;
   const label=(...s)=>console.log(pad?'触屏':'键鼠',option,...s);
   label(keytext('followShot'),start.combat,start.weapon,start.elapsed,stock,start.follow,start.p.hp,e().activity);
   assert(e()?.hp>0&&start.follow&&start.ammo===0);
   press('Aim',false);
   const test=option==='instant'?0:option==='slow'?4.1:.36;
   if(option==='move')steer(1,0);
   if(option==='pause'){tap('Escape');play(.41);assert.equal(state().mode,'pause');story.actions.resume();}
   if(option==='manual')tap('KeyR');
   if(option==='smoke')tap('KeyG');
   if(option==='hip')tap('Fire');
   let q=play(test);
   if(option==='graze'||option==='linger'){
      assert.equal(start.p.hp,100);
      q=play(2.16,s=>s.p.hp<100);
      label('垂枪负伤',q.elapsed-start.elapsed,q.p.hp,track());
      assert(q.p.hp>0&&q.p.hp<100);
      if(option==='linger')q=play(3.24-(q.elapsed-start.elapsed));
      assert(q.shotCount===1&&!q.drawingSecond&&!q.follow&&!q.reload)
   }
   if(option==='move'){steer(0,0);play(.11)}
   if(option==='hip'||option==='manual'){
     assert(q.reload>0&&!q.follow&&q.shotCount===1&&q.stock===stock);
     label('原枪装填',q.reload);reset();return
   }
   assert(!q.reload&&!q.follow&&q.shotCount===1&&!q.drawingSecond&&q.ammo===0);
   press('Aim',true);
   if(option==='instant')q=step();
   else q=play(.34);
   for(let n=0;n<22&&e().hp;n++){
      q=point(e());if(q.ads>.87&&q.target&&!scene().sight&&Math.abs(offset(e()).x)<.011)break
   }
   label('瞄回来',q.follow,q.target,track(),q.ads,q.elapsed,e().activity);
   const yes=!['slow','smoke','pause','legacy','linger'].includes(option);
   if(!yes){
     tap('Fire');q=play(.33);
     label('下次',q.weapon,q.reload,q.shotCount,q.shotHits,q.stock);
     assert(!q.follow&&q.reload>0&&q.shotCount===1&&q.stock===stock&&q.weapon==='rifle');
   }else{
     assert(q.target&&q.follow&&q.weapon==='rifle'&&q.shotCount===1);
     assert.match(track(),/补射/);
     if(option==='wait'){
       q=play(.53);assert(q.follow&&!q.drawingSecond&&q.shotCount===1&&!q.ammo);
       tap('KeyR');q=play(.35);assert(q.reload>0&&q.shotCount===1&&!q.follow)
     }else{
       // A man running across the line must intercept the ball.
       const line=()=>scene().soldiers.filter(g=>g.visible&&g.hp&&!g.leaving).map(g=>{
          const {x,y}=offset(g);return [g.id,+g.dist.toFixed(3),+(g.dist*x).toFixed(3),+(g.dist*y).toFixed(3)]
       });
       const before=line(),aim=[before];
       tap('Fire');if(option==='cancel')press('Aim',false);
       q=play(.71,v=>{if(v.shotCount===1)aim.push(line());return v.shotCount>=2});
       const abort=option==='cancel';
       label('第二次',q.weapon,q.p.hp,q.shotCount,q.shotHits,q.kills,q.ammo,q.stock,e().hp);
       assert.equal(q.shotCount,abort?1:2);assert.equal(q.shotHits,abort?1:2);
       assert(q.stock===stock&&!q.reload&&q.ammo===+abort&&q.weapon==='pistol');
       if(abort)assert(e().hp>0&&!q.follow&&!q.drawingSecond);
       else{
         const hit=before.filter(([id])=>by(id)?.hp===0);
         assert.equal(hit.length,1,JSON.stringify([aim,hit]));
         if(hit[0][0]!==2){
            label('前排先中',JSON.stringify([hit,aim]));
            assert(hit[0][1]<e().dist&&aim.flat().some(([id,d,x,y])=>id===hit[0][0]&&Math.abs(x)<.48&&Math.abs(y)<.71),'没有穿过瞄线');
            assert.equal(e().hp,100)
         }
       }
     }
   }
   press('Aim',false);if(legacy)keytext('followShot',/再瞄/);
   reset()
 }
 for(const item of (process.env.CASES||'pair instant move shoulder wait cancel slow smoke hip pause manual legacy').split(' '))next(item)
};
