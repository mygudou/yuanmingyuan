// A sound has a fixed place even after the listener or the player moves.
// A servant keeping his head down is only conspicuous at close range.
const GardenVigil=Object.freeze({
 // Noise pressure is independent of the local hearing radius. Smoke
 // breaks a sightline as it billows, but cannot take back a rifle report.
 levels:[
   {rifle:31,pistol:24,veil:14,escape:38,cloth:2,warning:1.48,mercy:1.8},
   {rifle:38,pistol:31,veil:26,escape:29,cloth:4,warning:1.04,mercy:1.22},
   {rifle:62,pistol:49,veil:39,escape:14,cloth:9,warning:.81,mercy:.43}
 ],
 shot(noise,weapon,level){return Math.min(100,noise+this.levels[level][weapon])},
 pressure(noise,dt,level,combat,pace,quiet){
   const rate=combat?.28:pace>5.6?.91:.56;
   const change=level===2?(quiet&&!combat&&pace<1.8?1.7:.73):level===0?1.35:1;
   return Math.max(0,noise-dt*rate*change)
 },
 // A quiet step registers at a nearer post, without making all
 // the men across the road turn to the same spot at once.
 hears(kind,d,soft=null){
   if(kind==='step'&&soft!=null)return d<=Math.min(6,1.19+.33*soft*soft);
   return d<=({step:6,gun:120,hooves:38,china:24,timber:26,portal:34,horse:38,watchBlock:33}[kind]||0)
 },
 sees({role,d,angle,clear,light,exposed,difficulty,hidden=false,alert=false}){
   if(!clear||hidden)return false;
   const distracted=role==='looting'&&!alert;
   const cone=alert?1.66:distracted?.52:1.11;
   const reach=(alert?52:distracted?19:38)*(.62+.54*light)*[.8,1,1.1][difficulty];
   const close=exposed?3.25:distracted?.65:difficulty===0?.72:1.15+light*.65;
   if(d<=close)return true;
   return exposed&&d<=reach&&Math.abs(angle)<cone;
 },
 // Don't spend a charge from the back of the courtyard. On the bridge,
 // keep one cue from the instant of release until the rider leaves cover.
 rush({inside,casting,wait,bridge,far,active,mobile}){
   const run=mobile?'推满摇杆冲过去':'Shift 冲过封锁';
   if(inside||casting)return '趁烟　·　'+run;
   if(wait)return '留神来枪　·　'+run;
   if(far&&!active)return bridge?'先找桥头的蓝布条':'留神来枪　·　'+run;
   return (mobile?'见枪口抬起，点烟幕':'见枪口抬起，G 放烟')+'　·　'+run
 },
 // An apparent collapse is a sight, not a command sent to every
 // post. Send only the man who saw it best. A man looking at the
 // porcelain keeps his own task unless he is standing right there.
 witness(foes,p,now){
   let who=null,best=Infinity;
   for(const e of foes){
     if(!e.hp||!e.clear||e.object||e.retired||e.disarmed||e.departure!=null||
        e.approach==='waiting'||e.alarm||e.warning||e.bash||e.reload||e.stun||e.signal||
        e.inquiry||e.gateSign||e.role==='looting'||e.retreat)continue;
     const x=p.x-e.x,z=p.z-e.z,d=Math.hypot(x,z);
     if(d>=12||d>2.42&&e.drawnTo>now)continue;
     const dir=e.dir+(e.onBeat?e.beatYaw||0:0);
     const forward=x*Math.sin(dir)+z*Math.cos(dir);
     if(d>2.42&&forward<.43*d)continue;
     const score=d+.51*(d-forward)+(e.street?1.36:0);
     if(score<best){who=e;best=score}
   }
   return who
 },
 // A canal below a bridge isn't reachable water. Check the exposed
 // surface and the whole short step to it, including the railing.
 waterEdge(top,nav,level){
   const {sin,cos,PI}=Math;
   const rays=Array.from({length:12},(_,k)=>[sin(k*PI/6),cos(k*PI/6)]);
   let x,z,y,edge;
   const wet=(u,v)=>top.land(u,v)<level-.032&&nav.floor(u,v,level)<level-.035;
   function step(u,v,d){
      const X=x+u*d,Z=z+v*d;
      // The masonry can project past the last walkable paving and
      // across a strip of low riverbed. Use the same flagstones and
      // balusters as a footstep, plus room for the body at the lip.
      if(!wet(X,Z)||nav.blocked(X,Z,y,.66,1.4)||
         !wet(X+.22*v,Z-.22*u)||!wet(X-.22*v,Z+.22*u))return;
      for(let a=.2;a<d;a+=.21){
         const i=x+a*u,j=z+a*v;
         if(nav.blocked(i,j,y,.215,1.18)||nav.floor(i,j,y)>y+.34)return
      }
      return {x:X,y:level,z:Z,d}
   }
   return function bank(p){
      if(!top?.land||p.y>level+1.51||p.y<level-.26)return null;
      if(p.x===x&&p.z===z&&p.y===y)return edge;
      x=p.x;z=p.z;y=p.y;edge=null;
      if(top.land(x,z)<level&&y>level+.35)return null;
      for(const [u,v] of rays){
         const d=1.85;
         if(!wet(x+u*d,z+v*d))continue;
         const w=step(u,v,.94)||step(u,v,1.37)||step(u,v,d);
         if(w&&(!edge||w.d<edge.d))edge=w;
         if(edge?.d===.94)break
      }
      return edge
   }
 },
 conceal:({ride,water,fallen})=>ride?'':water?'water':fallen?'fallen':'bow',
 mayYield({hp,clear,dist,angle,armed}){
   return !!(hp>0&&clear&&dist<=14&&!armed&&(dist<2.4||Math.abs(angle)<1.32))
 },
 veil(){
   let pose='',age=0,wind=0,kicked=false,answer='',kneel=0,pleaded=false;
   const curve=(t,d=Math.max(0,Math.min(1,t)))=>d*d*(3-2*d);
   function rise(){kneel=0;pleaded=false}
   function start(kind){
     if(!kind||kind==='water'&&wind>0)return false;
     rise();pose=kind;age=0;kicked=false;answer='';return true
   }
   function stop(){rise();if(pose==='water')wind=Math.max(wind,age*.72);pose='';age=0;answer=''}
   function tick(dt,moving,threatening,fold=false){
     wind=Math.max(0,wind-dt);
     if(!pose)return;
     age+=dt;
     if(threatening||moving&&pose!=='water'||pose==='water'&&age>=9){stop();return}
     if(pose==='bow'){
       kneel=fold&&(!answer||pleaded)?Math.min(1.68,kneel+dt):Math.max(0,kneel-2.82*dt);
       if(kneel>=1.68&&!pleaded){pleaded=true;return true}
     }
   }
   return {start,stop,tick,
     get knee(){return curve(kneel/.57)},get dip(){return curve((kneel-.68)/.93)},
     respond(how){if(pose==='bow')answer=how},
     kick(){if(pose!=='fallen'||kicked)return false;kicked=true;return true},
     get answer(){return answer},get pose(){return pose},get age(){return age},get wind(){return wind},
     get hidden(){return !!pose&&age>.32}
   }
 }
});

// These posts are manned by the same soldiers who work, patrol, listen
// and aim. All the evidence for an opening comes from their current poses.
const GARDEN_POSTS=Object.freeze({
 31:{watch:'等他把画举到脸前',open:'画挡住了脸',take:'取黄绦',miss:'他听见衣裳响，回头了。'},
 43:{watch:'等他低头看鞋',open:'他在看鞋底',take:'敲钟',miss:'脚下一响，他转过来了。',
   ask:'看他手上的小鞋',hands:['递钱','指水边','比身高']},
 60:{watch:'等两条白背带朝向你',open:'他背朝你了',take:'揭包纸',miss:'纸响了。他回过身来。',
   ask:'他打听马在哪儿',hands:['递钱','指枣红','摊手'],inspect:'钉印'},
 134:{watch:'借马嘶问话',open:'马叫掩住了人声',take:'问老兵',miss:'靴声近了。他把话咽了回去。'},
 169:{watch:'等他低头裹手',open:'他顾不上枪了',take:'看蓝布',miss:'他攥紧了枪。先别碰布。',
   ask:'他想裹手',hands:['给布','递钱'],inspect:'蓝布'}
});

function makeGardenPost(task){
 const site=GARDEN_POSTS[task.id];
 if(!site)return null;
 const {cos,max,min,atan2}=Math;
 const g={site,open:false,nearby:false,reach:false,parley:false,actor:null,opening:'',scare:0,
   choice:0,reply:'',wait:0,misses:0,show:0,wrap:0,cycle:0,mask:0,echo:6,still:false};
 // The wounded man at the flowerbed needs a bandage. If the player
 // stops with the gun lowered, let him look up instead of walking into
 // the player, becoming alarmed and abandoning his own hand forever.
 // A recent shot, a bayonet attack or a different troop still matters.
 function listens(e,dt,{safe,bow,still}){
   if(task.id!==169||!e||e!==g.actor)return false;
   if(!g.nearby||e.dist>3.4||!e.clear||!safe||!still||e.stun||e.bash||e.fire||
      e.reload||e.traumaAt!=null||g.scare||e.pathIn?.length){
     g.quiet=0;g.listening=false;return false
   }
   g.quiet=(g.quiet||0)+dt;
   g.listening=!!g.choice||!e.alarm||g.quiet>=(bow?.23:.85);
   return g.listening
 }
 function tick(dt,s){
   const {p,clock,foes,d,near,work,bow,armed,ride}=s;
   const e=foes.find(o=>o.hp&&!o.reserveMan);
   g.actor=e;
   // Only the original guard can talk about the item. If a pursuing
   // patrol survives him, let the player break contact normally.
   g.pursuitOnly=!e&&foes.some(o=>o.hp&&o.reserveMan);
   if(!e){
     g.nearby=g.reach=g.open=g.parley=g.still=false;
     g.show=g.wrap=g.choice=0;return
   }
   g.scare=max(0,g.scare-dt);
   const angle=atan2(p.x-e.x,p.z-e.z)-e.dir;
   const away=cos(angle)<-.24&&e.dist>1.2;
   const beyond=(!e.clear||e.dist>19)&&!e.alarm;
   const focused=work?.working&&work.idx===e.idx;
   const diverted=e.drawnTo>clock&&away;
   const hidden=s.hidden||beyond||diverted||e.blocked>=1.8&&!focused||e.approach==='waiting';
   g.nearby=d<14.7||near;
   g.reach=near&&!ride&&!armed&&!s.busy&&!bow;
   const patrol=task.id===60||task.id===169;
   const calm=patrol&&!e.alarm&&!(e.alertUntil>clock)&&!e.stun&&!e.reload&&!e.bash&&!e.fire&&!e.pathIn?.length&&e.approach!=='waiting';
   const ready=focused||calm;
   g.parley=!!(site.hands&&g.nearby&&e.clear&&e.dist<=11.8&&ready&&!s.busy&&!ride&&!armed&&!g.scare);
   g.show=min(1,max(0,g.show+dt*((bow&&g.parley||g.choice)&&!s.busy?2.3:-3.27)));
   e.answering=g.choice?min(1,max(0,(g.wait-.31)*2.47)):0;
   e.sign=g.choice;
   g.no=max(0,(g.no||0)-dt);
   e.exchange=g.show;
   e.glance=g.show*max(-.97,min(.97,atan2(Math.sin(angle),cos(angle))))+(g.no ? .36*Math.sin(g.no*14):0);
   let opportunity=focused&&work.swing>.75,masked=hidden;
   if(task.id===31&&(g.unrolled||work?.sheet?.falling||work?.sheet?.landed)){
     // The yellow tassel can still be taken after the painting has
     // fallen. A crouched player can slip past as he checks the post.
     g.unrolled=true;
     const looking=work?.sheet?.checking>.34;
     g.hunting=!!looking;
     opportunity=looking||away||e.searchTime>clock&&e.dist>2.25||!e.clear||e.dist>5.8;
   }else if(task.id===60){
     // A moving patrol can expose its white crossbelts long before reaching
     // the end of the walk. He can still hear the paper at arm's length.
     opportunity=cos(angle)<-.61&&e.dist>2.15&&calm;
   }else if(task.id===169){
     const treating=calm&&g.nearby&&!g.scare&&!diverted&&(e.dist>1.54||g.listening)&&e.dist<14;
     if(!treating||e.searchTime>clock)g.cycle=0;
     else if(!g.show)g.cycle=(g.cycle+dt)%7.8;
     g.wrap=max(0,min(1,(g.cycle-1.96)*1.87,(5.74-g.cycle)*1.5));
     opportunity=g.wrap>.61&&calm&&!g.show
   }else if(task.id===134){
     // The old soldier fears being overheard, even through the smoke.
     // If the rider's own horse is out of earshot, wait for the answer
     // from across the water. Both cues have the same visual gesture.
     masked=e.dist>23||e.approach==='waiting';
     if(g.nearby&&!s.busy)g.echo-=dt;
     if(g.echo<=0){s.call?.();g.whinny()}
     g.mask=max(0,g.mask-dt);
     opportunity=g.mask>0;
     g.canCall=s.canCall
   }
   g.open=!!((masked||opportunity)&&!armed&&!e.alarm&&!g.scare);
   g.opening=masked?(task.id===134?'巡兵走远了':'他看不见这边'):g.unrolled?(g.hunting?'他正低头找画':'他顾不上这边'):site.open;
   g.still=calm&&(g.show>.02||g.wrap>0);
   // Make the bargain visible before the man steps aside. Moving away
   // or lowering the hands never repeats a payment or cancels his answer.
   if(g.choice){
     g.wait+=dt;
     if(g.wait>=1.93)return 'accord'
   }
 }
 function whinny(){g.mask=2.12;g.echo=7.8}
 function offer(n,pack,hasHorse){
   if(!g.parley||g.choice||!site.hands[n-1])return;
   function no(msg){g.no=.88;return msg}
   if(task.id===169){
     if(n!==1){if(g.actor)g.actor.remembered='money';return no('他摇头，又把手腕伸了过来。')}
     if(!pack.cloth)return no('已经没有干净布条了。');
     pack.cloth--;g.reply='他缠上布，朝灯下点点头。'
   }else if(n===1){
     if(!pack.silver)return '囊里没有银子了';
     pack.silver--;g.reply='他收下碎银，点了点头。'
   }else if(task.id===60){
     if(n===2&&!hasHorse)return no('马不在跟前，他不信。');
     if(n===3)return no('他没看我手里，眼睛越过我找马。');
     g.reply='枣红一叫，他就朝那头去了。'
   }else if(n===2){
     if(!task.wonTrial)return no('水边什么也看不出。他摇了摇头。');
     g.reply='他顺着手指，望向那盏白穗灯。'
   }else g.reply='他比我又往下量了一点。';
   g.choice=n;g.wait=0;
   return g.reply
 }
 function hint({ride,mobile,bow,answer,silver,cloth,duck,smokeWait}){
   if(g.choice)return g.wait<1.61?'':g.reply;
   if(!g.nearby)return '';
   if(ride)return mobile?'先下马，别让蹄声惊动他':'X 下马　·　别让蹄声惊动他';
   if(bow&&g.parley){
     if(answer)return answer;
     const choices=site.hands.map((v,i)=>(i+1)+' '+v+(v==='递钱'?'（余'+silver+'）':v==='给布'?'（余'+cloth+'）':'')).join('　');
     return mobile?site.ask+'　·　点一个手势':choices
   }
   if(bow)return '';
   if(g.scare)return site.miss;
   if(g.reach&&g.open)return g.opening+'　·　'+(mobile?'点「行动」':'E ')+site.take;
   const approach=g.reach?'':duck?'再靠近些　·　':mobile?'蹲着靠近　·　':'C 蹲着靠近　·　';
   if(task.id===134)return approach+(g.canCall&&g.reach?(mobile?'点「马嘶」掩住问话声':'N 马嘶　·　趁响声问话'):'等水面传来马嘶，老兵会招手');
   if(g.unrolled)return approach+(mobile?'引开他或放烟，趁机取黄绦':'J 引开他或 G 放烟，趁机取黄绦');
   if(g.reach&&g.misses>1&&!smokeWait)return site.watch+(mobile?'　·　或放烟':'　·　或 G 放烟');
   const ask=g.parley?(mobile?'　·　长按「示意」':'　·　按住 H 示意'):'';
   return approach+site.watch+ask
 }
 // A single wrist job for talking, leaning over the hand and accepting
 // fabric. Both the authored skeleton and fallback actor use these targets.
 function posture(barrel){
   posture.body=barrel.parent;
   barrel.position.set(-.243,.794,-.288);
   barrel.rotation.set(-1.34,.029,-.37,'YXZ');
   const yes=g.actor.answering;
   posture.gaze=g.wrap*.57*(1-g.show)-g.show*.18+yes*.27;
   posture.yaw=g.actor.glance+yes*(g.choice===2?.37:-.18)
 }
 posture.hands=(side,w)=>{
   const {answering:yes}=g.actor;
   if(task.id===169)w.set(side*(.04+.15*g.show*(1-yes)),1.135+g.show*.134+.05*(g.no||0)-.08*yes+(side<0?.048:0),.39+.122*g.show-.114*yes+(side<0?-.051:0));
   else w.set(.261*side,side>0?1.25-.137*yes:.957,side>0?.437:.158)
 };
 posture.contact=(side,wrist)=>{
   if(side>0&&task.id===169&&g.choice===1&&g.wait>.69)g.dress?.(posture.body,wrist,min(1,(g.wait-.69)*3.3))
 };
 return Object.assign(g,{tick,listens,offer,hint,posture,whinny})
}

// These are audible events, never enemy markers. Keep the bearing at
// the instant of the sound, not a live fix on a man behind a closed door.
function makeGardenEar(sound,options){
 const rows={
   woodCall:['梆子落地',34,2,1.53],boardBeat:['梆子响',15,1,1.06],deepDial:['铜片低响',64,3,1.16],brightDial:['铜片清响',64,3,1.16],
   watchBlock:['三声梆子',56,4,2.36],fallIn:['收队号',54,4,1.78],
   halt:['一声断喝',34,4,1.25],palmCall:['短短两声',20,3,1.48],hailLow:['有人唤了一声',18,2,1.29],grasp:['背带轻响',12.4,1,1.14],rammer:['装填声',16.3,2,1.14],rally:['一声尖哨',48,3,1.25],closingBoot:['靴声逼近',18.5,3,1.52],boot:['靴声',11,1,.95],scrape:['靴底一转',17,3,1.6],cock:['枪机一响',24,4,.87],
   caution:['一声长哨',70,4,1.79],enemy:['枪响',120,5,1.08],bronze:['钟声',42,2,1.5],clasp:['木箱响',24,2,1.32],slats:['木板砸落',26,2,1.27],
   portal:['门环一撞',34,2,1.13],softGate:['门轴轻响',7,1,1.41],
   stone:['碎瓷落地',24,2,1.44],rustle:['纸响',13,1,1.1],neigh:['马嘶',38,2,1.27]
 };
 const {hypot,cos,sin,atan2,abs}=Math;
 let line='',until=0,rank=0,last='',repeat=0,scraped=0;
 function clear(){line=last='';until=rank=repeat=scraped=0}
 function play(kind,source,p,yaw,now,info){
   const [words,reach,priority,span]=kind==='portal'&&info?.reply?
     [info.same?'有人敲门环':'门那边也敲了一下',14,3,1.74]:kind==='boot'&&info?.gate?
     [info.closer?'门边的靴声近了':'门边的靴声远了',10,2,1.33]:kind==='boot'&&info?.post?
     ['木障旁的靴声',24,2,1.41]:rows[kind];
   const x=source.x-p.x,z=source.z-p.z,d=hypot(x,z);
   if(d>reach&&(info?.reply||kind==='halt'||kind==='palmCall'||kind==='hailLow'||kind==='grasp'||kind==='fallIn'||kind==='rammer'||kind==='scrape'||kind==='cock'||kind==='boot'||kind==='closingBoot'||kind==='rally'||kind==='caution'))return;
   if(kind==='scrape'){
     if(now<scraped)return;
     scraped=now+.48;source.bootAt=now;
     if(source.clear&&source.turnSound)source.remembered??=source.turnSound?.kind==='horse'?'neigh':source.turnSound?.kind==='watchBlock'?'watchBlock':'china'
   }
   const a=atan2(x,-z)-yaw,s=sin(a),front=cos(a);
   sound.play(kind,(kind==='enemy'?.85:kind==='boot'?.88:1)*s,{...info,back:-front,distance:d});
   const audible=kind==='neigh'&&info?.distant?116:reach;
   if(!options.captions||d>audible||now<until&&priority<=rank||now<repeat&&kind===last)return true;
   const where=d<.68?'近处':GardenMusket.direction(a);
   line=now<until&&last==='stone'&&kind==='scrape'?
     line.replace('碎瓷落地','瓷响')+'　·　'+where+' 靴底一转':where+'　'+words;
   rank=priority;until=now+span;
   last=kind;repeat=now+(kind==='boot'?3.1:span);
   return true
 }
 // A shard can land silently behind a wall. Wait for the sentry's body
 // to turn or start moving toward the sound before playing the scuff.
 function notice(e,kind,now){
   if(kind==='china'||kind==='horse'||kind==='watchBlock')e.turnSound={kind,dir:e.dir,x:e.x,z:e.z,until:now+1.42};
   else if(kind==='gun')e.turnSound=null
 }
 function moved(e,p,yaw,now){
   const start=e.turnSound;
   if(!start)return;
   if(!e.hp||e.alarm||now>start.until){e.turnSound=null;return}
   if(cos(e.dir-start.dir)>.949&&hypot(e.x-start.x,e.z-start.z)<.18)return;
   play('scrape',e,p,yaw,now);e.turnSound=null
 }
 function graze(where,now){
   if(!options.captions)return;
   if(now<until&&last==='enemy')line=line.split('　·　')[0]+'　·　'+where+' 掠过';
   else line=where+'　掠过';
   rank=5;until=now+1.03;last='pass';repeat=now+.46
 }
 return {play,clear,graze,notice,moved,read:now=>options.captions&&now<until?line:''}
}

// Rotate around the hips rather than the boot soles. Targets below are
// relative to the ground. Convert them back to the actor's leg and arm rigs.
function makeAppeal(T,actor,veil){
 const g=actor.g,data=g.userData,foot=data.storyFoot,hold=data.storyHold,grip=data.storyGrip;
 const palm=new T.Quaternion(),down=new T.Vector3(0,-1,0);
 const v=new T.Vector3();
 const robe=storyTunic(g);
 const cloth=robe?.attributes.position,rest=cloth?.array.slice();
 let pitch=0,height=0,ahead=0,k=0,d=0,braced=false;
 function axis(x,y,z){
   const c=Math.cos(pitch),s=Math.sin(pitch);
   return v.set(x,y*c+z*s,z*c-y*s)
 }
 const local=(x,y,z)=>axis(x,y-height,z-ahead);
 data.storyFoot=(side,leg,pole)=>{
   foot?.(side,leg,pole);
   if(!braced&&veil.pose!=='bow')return;
   // The IK pole is a direction, unlike the ankle contact above the toe.
   leg.foot.copy(local(.154*side,.09+.13*k,-.046-.319*k));
   pole.copy(axis(.067*side,-.86*k,1));
   leg.roll=1.32*k-pitch;leg.yaw=.12*side
 };
 data.storyHold=(side,arm,pole)=>{
   hold?.(side,arm,pole);
   if(!braced&&veil.pose!=='bow')return;
   if(braced)arm.wrist.copy(local(side*(.214+.043*d),.801-.747*d,.032+.503*d));
   else arm.wrist.copy(local(side*(.14+.069*d),.66+.04*k-.595*d,.258+.58*d));
   pole.copy(axis(.64*side,-.5+.52*d,-.68+.59*d))
 };
 data.storyGrip=(side,hand,support,i)=>{
   grip?.(side,hand,support,i);
   if(!braced)return;
   const fingers=support.tools[i]?.mesh?.morphTargetInfluences;
   if(fingers){fingers.fill(0);fingers[4]=.08}
   const direction=axis(side*.067,-.263,.961).normalize();
   hand.quaternion.slerp(palm.setFromUnitVectors(down,direction),d)
 };
 function drape(){
   if(!cloth)return;
   const h=height+.925*Math.cos(pitch),z=ahead+.925*Math.sin(pitch);
   for(let i=0;i<cloth.count;i++){
     const j=i*3,x=rest[j],y=rest[j+1],w=rest[j+2];
     if(y>=1.002)continue;
     const u=Math.min(1,(1.002-y)/.32),fold=u*u*(3-2*u);
     const a=pitch*(1-fold),c=Math.cos(a),s=Math.sin(a);
     const drop=h+(y-.925)*c-w*s;
     const depth=z+(y-.925)*s+w*c+fold*(.06*k-.032*d);
     // The trailing hem gathers on the paving instead of dipping below it.
     const edge=Math.max(0,.078-drop);
     local(x*(1+.11*fold*k),Math.max(.028,drop),depth-1.31*edge);
     cloth.setXYZ(i,v.x,v.y,v.z)
   }
   cloth.needsUpdate=true;robe.computeVertexNormals()
 }
 function bend(p,angle){
   k=veil.knee;d=veil.dip;
   pitch=.48-.21*k+1.85*d;
   height=.81-.264*k-.058*d-.925*Math.cos(pitch);
   ahead=-.022*k+.04*d-.925*Math.sin(pitch);
   pivot(p,angle)
 }
 function pivot(p,angle){
   g.position.set(p.x+Math.sin(angle)*ahead,p.y+height,p.z+Math.cos(angle)*ahead);
   g.rotation.set(pitch,angle,0,'YXZ')
 }
 // Hands planted and hips over the knees. Unlike a kowtow the back
 // stays nearly level while the weight transfers to the horse.
 function brace(p,angle,sink,weight,pose){
   k=sink;d=sink;
   pitch=1.455*k+.105*weight;
   height=.925-.408*k-.065*weight-.925*Math.cos(pitch);
   ahead=-.087*k-.925*Math.sin(pitch);
   pivot(p,angle);
   braced=true;
   try{pose();drape()}finally{braced=false}
   return height+1.129*Math.cos(pitch)+.131*Math.sin(pitch)
 }
 return {bend,drape,brace}
}

// Reuse the fragments. A throw is a visible arc to the first wall or the
// ground ahead. Only the landing sound diverts a file, never the thrower.
function makeDistraction(T,layer,nav,streets){
 // A chipped piece of blue-and-white porcelain. The painted band belongs
 // to the curved surface, so it flashes once on each turn through the air.
 const surface=new T.BufferGeometry(),vertices=[],colors=[];
 for(let i=0;i<4;i++){
   const point=(u,v)=>[
     -.088+.169*u+.023*v,(u-.5)**2*.045+.006*v,(-.064+.12*v)*(1-.74*u)+.026*u
   ];
   const strips=[0,.16,.245,.32,1],l=strips[i],r=strips[i+1];
   for(const [u,v] of [[0,l],[1,l],[0,r],[1,l],[1,r],[0,r]]){
     vertices.push(...point(u,v));
     colors.push(...(i===1?[.025,.094,.24]:[.79,.88,.84]))
   }
 }
 surface.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 surface.setAttribute('color',new T.Float32BufferAttribute(colors,3));surface.computeVertexNormals();
 const glaze=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const shard=new T.Mesh(surface,glaze),pieces=[];
 shard.name='引路 · 青花碎瓷';shard.visible=false;layer.add(shard);
 for(let i=0;i<5;i++){
   const chip=new T.Mesh(surface,glaze);
   chip.visible=false;layer.add(chip);
   pieces.push({chip,scale:.57-i*.078,spin:i%2?1:-1,speed:new T.Vector3()})
 }
 const from=new T.Vector3(),to=new T.Vector3(),last=new T.Vector3(),hit=new T.Vector3();
 let time=0,flight=.96,heading=0,toss=null;
 const span=d=>.28+.041*d;
 function reset(){
   toss=null;shard.visible=false;
   for(const part of pieces)part.chip.visible=false;
   time=0
 }
 function scatter(){
   time=0;shard.visible=false;toss=null;
   for(let i=0;i<pieces.length;i++){
     const {chip,speed,scale}=pieces[i],a=heading+2.41*i;
     chip.visible=true;pieces[i].still=false;chip.position.copy(shard.position);
     chip.rotation.set(.7*i,.6*i,.3*i);chip.scale.setScalar(scale*shard.scale.x);
     speed.set(Math.sin(a)*(.74+i*.22),.92+i*.29,-Math.cos(a)*(.74+i*.22))
   }
   return hit.copy(shard.position)
 }
 function settle(dt){
   for(const part of pieces){
     const {chip,spin,speed,scale}=part;
     if(!chip.visible)continue;
     if(time>=4.55){chip.visible=false;continue}
     if(time>4.22)chip.scale.setScalar(scale*shard.scale.x*(4.55-time)/.33);
     if(part.still)continue;
     const here=chip.position;
     last.copy(here);
     here.addScaledVector(speed,dt);here.y-=4.905*dt*dt;
     speed.y-=9.81*dt;
     if(streets.reach(last,here)<last.distanceTo(here)){
       here.x=last.x;here.z=last.z;speed.x*=-.27;speed.z*=-.27
     }
     const floor=nav.floor(here.x,here.z,here.y)+.012;
     chip.rotation.x+=dt*spin*16;chip.rotation.z+=dt*spin*9;
     if(here.y<=floor){
       here.y=floor;
       if(speed.y<-.87)speed.set(speed.x*.56,-speed.y*.31,speed.z*.56);
       else {part.still=true;speed.set(0,0,0);chip.rotation.x=chip.rotation.z=0}
     }
   }
 }
 return {
   get flying(){return shard.visible},get lobbed(){return !!toss},span,
   piece(){
     const chip=new T.Mesh(surface,glaze);
     chip.name='杨九 · 掌心的碎瓷';chip.visible=false;return chip
   },
   // A lob to the position seen at release. Continue on the original
   // parabola when the bearer walks away, until stone or wood stops it.
   lob(p,yaw,eye,mark,reach,touch){
     reset();heading=yaw;
     from.set(p.x,eye-.209,p.z);
     to.copy(mark);flight=span(Math.hypot(mark.x-p.x,mark.z-p.z));
     shard.position.copy(from);shard.rotation.set(0,-yaw,0);
     shard.visible=true;shard.scale.setScalar(1);
     toss={reach,touch}
   },
   cast(p,yaw,eye,water,chip=null){
     const low=!!chip;
     reset();heading=yaw;
     const s=Math.sin(yaw),c=Math.cos(yaw);
     from.set(p.x,eye-.21,p.z);
     to.set(p.x,p.y+.05,p.z);
     for(let i=1;i<=(low?15:27);i++){
       const x=p.x+s*i*.52,z=p.z-c*i*.52;
       if(!water&&!nav.line(p.x,p.z,x,z,.1,p.y))break;
       to.set(x,water?p.y-.35:nav.floor(x,z)+.05,z)
     }
     flight=(low?.395:.52)+.032*Math.hypot(to.x-p.x,to.z-p.z);
     shard.position.copy(from);
     if(chip){
       chip.getWorldQuaternion(shard.quaternion);
       chip.getWorldScale(shard.scale)
     }else{
       shard.rotation.set(0,-yaw,0);shard.scale.setScalar(1)
     }
     shard.visible=true
   },
   reset,
   tick(dt){
     time+=dt;
     if(!shard.visible){if(time<5)settle(dt);return}
     const f=toss?time/flight:Math.min(1,time/flight),p=shard.position;
     last.copy(p);
     p.lerpVectors(from,to,f);p.y+=4.905*flight*flight*f*(1-f);
     shard.rotation.x+=dt*12.4;shard.rotation.z+=dt*5.1;
     const len=last.distanceTo(p),travel=toss?toss.reach(last,p):streets.reach(last,p,len);
     if(toss&&toss.touch(last,p,travel))return scatter();
     if(travel<len){
       p.lerp(last,1-Math.max(0,travel-.024)/len);
       return scatter()
     }
     if(toss?time>flight+1.35:f>=1)return scatter()
   }
 }
}

// The chip is pinched between thumb and forefinger. Relax only the
// exposed fingers until he has thrown it. Reuse the local hand shapes
// already made by the garden rig without changing another man's mesh.
function makeStoneReply(T){
  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  const cache=[];
  let skin=null,active=null;
  function make(palm,empty){
    const pose=palm.userData.grasp;
    if(!pose)return null;
    const normal=empty?0:3;
    pose(normal);
    skin=palm.children.find(o=>o.isMesh&&o.userData?.baseHand);
    if(!skin)return null;
    const base=skin.geometry,shape=base.clone();
    const source=base.attributes.position;
    const targets=[];
    for(const grip of [2,1]){
       pose(grip);
       const g=skin.geometry.clone(),out=g.attributes.position;
       for(let i=0;i<out.count;i++){
          const z=source.getZ(i);
          const weight=empty?1:ease((.019-z)/.05)*.86;
          out.setXYZ(i,
            source.getX(i)+(out.getX(i)-source.getX(i))*weight,
            source.getY(i)+(out.getY(i)-source.getY(i))*weight,
            z+(out.getZ(i)-z)*weight)
       }
       g.computeVertexNormals();targets.push(g)
    }
    pose(normal);
    shape.morphAttributes.position=targets.map(g=>g.attributes.position);
    shape.morphAttributes.normal=targets.map(g=>g.attributes.normal);
    const form=new T.Mesh(shape,skin.material);
    form.name=empty?'杨九 · 空手回信':'杨九 · 捏着碎瓷回信';
    form.visible=false;form.castShadow=skin.castShadow;form.receiveShadow=skin.receiveShadow;
    palm.add(form);
    return form
  }
  function hide(){
    if(!active)return;
    active.visible=false;skin.visible=true;active=null
  }
  function show(palm,empty,weight,open){
    if(weight<.001){hide();return}
    const next=cache[+empty]??=make(palm,empty);
    if(!next)return;
    if(next!==active){hide();active=next;skin.visible=false}
    active.visible=true;active.position.copy(skin.position);
    active.quaternion.copy(skin.quaternion);active.scale.copy(skin.scale);
    const b=active.morphTargetInfluences;
    b[0]=weight*(1-open)*.77;b[1]=weight*open*(empty?.85:.73)
  }
  function sign(hand,age){
    if(age==null||age<0||age>=2.28){
       hide();hand.open=hand.reply=0;return
    }
    const pulse=(t,span)=>ease(t/.26)*(1-ease((t-.31)/span));
    hand.reply=ease(age/.22)*(1-ease((age-1.85)/.43));
    hand.open=pulse(age-.16,.29)+pulse(age-.97,.54)
  }
  return {hide,show,sign}
}

// Two unarmed men already lie beside the path. A player who never shoots
// can still hide here. Their bodies never count as squad members or shots.
function makeFallenGuard(T,layer,nav,person,journey,streets,shadow,makePistol){
 const {sin,cos,abs,atan2,PI,hypot}=Math,{route:path,traveled}=journey;
 const men=[],from=new T.Vector3(),to=new T.Vector3();
 let early=false,scatter=false,chip=null,offeredGun=null;
 const reply=makeStoneReply(T);
 const hand={age:0,up:0,bend:0,wave:0,called:null,draw:0,snap:0,lend:0,open:0,reply:0};
 const pile=new T.Group();pile.name='弃刀的守门人';layer.add(pile);pile.visible=false;
 // Search back along the actual approach. The final stretch at the
 // doorway may be less than a metre long. A centre test there leaves
 // the shoulders outside the door, or the feet hanging off the sill.
 function beside(i,d){
   const m=traveled[i]-d;
   while(i>0&&traveled[i-1]>m)i--;
   if(!i||traveled[i]===traveled[i-1])return;
   const [x,z]=path[i],[a,b]=path[i-1],t=(traveled[i]-m)/(traveled[i]-traveled[i-1]);
   return {x:x+t*(a-x),z:z+t*(b-z),yaw:atan2(a-x,b-z)}
 }
 function rest(x,z,y,yaw,side){
   const dx=sin(yaw),dz=cos(yaw),u=x+side*.397*dz,v=z-side*.397*dx;
   const h=nav.floor(u,v,y);
   if(!Number.isFinite(h)||abs(h-y)>.08)return;
   for(let n=-4;n<=4;n++){
     const a=u+dx*n*.245,b=v+dz*n*.245;
     if(!nav.clear(a,b,h,.367)||!streets.free(a,b,.36))return;
     for(const r of [-.287,0,.287])
       if(!(abs(nav.floor(a+dz*r,b-dx*r,h)-h)<.046))return
   }
   return h
 }
 function set(task,leg,carry=false,visit=false){
   // Keep the same two men on the ground while the witness completes
   // his run, even when Shunzi has already reached the next landmark.
   if(carry&&early&&hand.called&&pile.visible&&task.id!==0)return;
   hand.called?.journey?.release();
   early=task.id===0&&!task.roam&&!leg;
   scatter=task.id===0&&task.roam&&visit&&!leg;
   if(chip)chip.visible=false;
   if(offeredGun)offeredGun.visible=false;
   reply.sign(hand,null);
   hand.draw=hand.snap=hand.lend=0;
   if(men[1]&&hand.age){
     hand.age=hand.up=hand.bend=hand.wave=0;
     men[1].man.pose({time:2,dt:.016,phase:.53,speed:0,turn:0,look:.75})
   }
   hand.called=null;hand.last=0;
   pile.visible=false;
   if(leg||![0,30,62,89,154,214].includes(task.id))return;
   for(const d of [8,6,10,5,12,9,7,14,4,16,18,20,22,24,26,28]){
     const a=beside(task.i,d);
     if(!a)continue;
     const h=nav.floor(a.x,a.z);
     for(const off of [1.34,-1.34,.93,-.93,1.85,-1.85]){
       const x=a.x+cos(a.yaw)*off,z=a.z-sin(a.yaw)*off,y=nav.floor(x,z,h);
       if(!nav.line(a.x,a.z,x,z,.23,h))continue;
       for(const delta of [.11,1.39,-.63]){
         const yaw=a.yaw+delta;
         const left=rest(x,z,y,yaw,-1);
         if(left==null)continue;
         const right=rest(x,z,y,yaw,1);
         if(right==null)continue;
         pile.position.set(x,y,z);pile.rotation.y=yaw;
         for(const i of [0,1]){
           if(!men[i]){
             const man=person(311+i,{role:'duty',job:'empty',level:1});
             // Relax the arms and let the heels fall apart. Freeze the
             // existing rig at this pose, including the fingers and hair.
             const sign=i?1:-1;
             man.g.userData.storyFoot=(s,leg,pole)=>{
               leg.foot.set(s*.154,.102+.052*(s===sign),-.079);
               leg.yaw=.51*s;leg.roll=-.13;pole.set(.43*s,0,1)
             };
             man.g.userData.storyHold=(s,arm,pole)=>{
               if(i&&s===sign&&(early||scatter)){
                 const {up,bend,wave}=hand;
                 // If the guard comes from behind his head, Yang reaches
                 // past his cheek. From his side the arm folds across his chest.
                 const over=hand.called?.behind?1:0;
                 arm.wrist.set(.085+.137*up+.063*wave+(-.154+.128*over)*bend,
                   1.043+.256*up+(.175+.402*over)*bend,.142+.402*up+.27*bend);
                 if(hand.lend){
                    arm.wrist.x+=.211*hand.lend;
                    arm.wrist.y+=.043*hand.lend;
                    arm.wrist.z+=.059*hand.lend
                 }
                 if(scatter){
                    arm.wrist.x+=.402*hand.snap-.19*hand.draw;
                    arm.wrist.y+=.133*hand.draw+.032*hand.snap;
                    arm.wrist.z+=.192*hand.draw+.175*hand.snap;
                    // Keep the elbow low while he opens two fingers over
                    // the edge of his coat. He only swings to throw.
                    if(hand.reply){
                       const wrist=arm.wrist,k=hand.open;
                       wrist.x+=(.115-.043*k-wrist.x)*hand.reply;
                       wrist.y+=(1.036+.042*k-wrist.y)*hand.reply;
                       wrist.z+=(.131+.049*k-wrist.z)*hand.reply
                    }
                 }
               }else if(s===sign)arm.wrist.set(s*.085,1.043,.142);
               else arm.wrist.set(s*.306,.891,-.089);
               pole.set(.53*s,-.37,-.22)
             };
             man.pose({time:i+1,dt:.016,phase:.13+i*.4,speed:0,turn:0,look:.75*sign});
             pile.add(man.g);
             const shade=shadow(pile,sign*.397,0,1.04,2.53);
             men.push({g:man.g,shade,man})
           }
           // In the free ride the nearer sleeve is Yang's. From
           // the common approach you should see the palm itself.
           const {g,shade}=men[i],sign=i?1:-1,place=scatter?-sign:sign;
           const ground=(place===1?right:left)-y;
           shade.position.x=place*.397;
           shade.position.y=ground+.014;
           g.position.set(place*.397,ground+.181,-sign*.914);
           g.rotation.set(-PI/2-.021,PI*i+.051,0,'YXZ');g.rotateY(sign*.064)
         }
         pile.visible=true;return
       }
     }
   }
 }
 // The men on the ground are a hiding place for Shunzi. A search
 // party has to pass their shoulders or round their boots. Use the
 // actual pose in the lane, including the skew at each landing.
 function footRoom(e,X,Z,pad=0){
    if(!pile.visible)return true;
    const {x,y,z}=pile.position;
    if(abs(X-x)>2.2+pad||abs(Z-z)>2.2+pad||abs(y-e.y)>1.28)return true;
    const c=cos(pile.rotation.y),s=sin(pile.rotation.y);
    function gap(a,b){
       const u=abs(c*(a-x)-s*(b-z))-.428,v=abs(s*(a-x)+c*(b-z))-.745;
       return u>0&&v>0?hypot(u,v):Math.max(u,v)
    }
    // An order can change while a man is right against the edge.
    // Let him step back out even when his turn needs extra room.
    const edge=gap(X,Z);
    return edge>=.564+pad||edge>=gap(e.x,e.z)
 }
 // Only a body the player can actually reach affords cover.
 function near(p,radius=2.3){
   if(!pile.visible)return false;
   const {x,y,z}=pile.position;
   const d=hypot(p.x-x,p.z-z);
   if(d>=radius||abs(p.y-y)>.66||!nav.line(p.x,p.z,x,z,.14,p.y))return false;
   return streets.reach(from.set(p.x,p.y+.21,p.z),to.set(x,y+.21,z),d)>=d
 }
 // Find a place for shoulders, boots and (after the reunion) a second
 // person. Only the visual pose shifts. The player's position, movement
 // and any shot already fired stay in the original line of travel.
 function lie(p,arm,horse,company){
   const close=company?.filter(e=>e.hp&&e.approach!=='waiting'&&abs(e.y-p.y)<1.13&&hypot(e.x-p.x,e.z-p.z)<4);
   const start=PI-p.dir,co=cos(pile.rotation.y),si=sin(pile.rotation.y);
   let best=null;
   function check(x,z,yaw,weight){
     const dx=sin(yaw),dz=cos(yaw);
     const h=nav.floor(x,z,p.y);
     if(abs(h-p.y)>.47||!nav.line(p.x,p.z,x,z,.16,p.y))return;
     const head=nav.floor(x-.81*dx,z-.81*dz,h),boot=nav.floor(x+.81*dx,z+.81*dz,h);
     const tilt=(head-boot)/1.62;
     if(!(abs(tilt)<.29))return;
     let raise=0;
     for(let i=-3;i<=3;i++){
       const t=i*.261,ax=x+dx*t,az=z+dz*t;
       if(!nav.clear(ax,az,h,.293)||!streets.free(ax,az,.29))return;
       if(pile.visible){
         const u=abs(co*(ax-pile.position.x)-si*(az-pile.position.z));
         const v=abs(si*(ax-pile.position.x)+co*(az-pile.position.z));
         if(u<1.048&&v<1.217)weight+=5*(1.28-Math.max(u,v*.84))
       }
       if(horse&&hypot(ax-horse.x,az-horse.z)<.91)weight+=2;
       // Roll to the clear shoulder. Avoid planting a knee, a cap
       // or a sleeve between the sentry's boots as he turns to look.
       if(close)for(const e of close){
          const gap=hypot(ax-e.x,az-e.z);
          if(gap<.76)weight+=(.76-gap)*17
       }
       const rise=nav.floor(ax,az,h)-h+t*tilt;
       weight+=abs(rise);
       raise=Math.max(raise,rise)
     }
     return {x,z,h:h+Math.min(raise,.145),yaw,tilt,weight:weight+abs(tilt)*1.8}
   }
   const turns=[0,-.54,.54,-1.28,1.28,PI,-2.31,2.31];
   if(close?.length){
      const u=pile.rotation.y-start;
      turns.push(atan2(sin(u),cos(u)),atan2(-sin(u),-cos(u)))
   }
   for(const a of turns){
     const yaw=start+a,dx=sin(yaw),dz=cos(yaw);
     for(const d of [.48,.02,.87,-.42,-.88]){
       for(const off of [0,.49,-.49,.93,-.93]){
         const along=close?.length?1.18*abs(sin(yaw-pile.rotation.y)):0;
         const base=.132*abs(a)+abs(d-.43)*.49+abs(off)*.73+along;
         if(best&&base>=best.score)continue;
         const x=p.x+dx*d+dz*off,z=p.z+dz*d-dx*off;
         const first=check(x,z,yaw,base);
         if(!first||best&&first.weight>=best.score)continue;
         if(!arm)best={first,score:first.weight};
         else for(const side of [arm,-arm]){
           const cost=abs(side-arm)*.15+Math.min(2,abs(a))*.08;
           const other=check(x-.75*side*dz,z+.75*side*dx,yaw,cost);
           if(!other)continue;
           const score=first.weight+other.weight;
           if(!best||score<best.score)best={first,other,score}
         }
       }
     }
     if(best&&best.score<.15)break
   }
   if(best&&company)GardenInspection.footprint(p,best,pile.rotation.y);
   return best
 }
 // The living man is on the right, with his head toward the mouth
 // of the gate. Find the short side of the pair from which the witness
 // can reach him. A shoulder, rather than a point, must clear both men.
 function route(q,p,detour=false){
    if(!pile.visible||!q||!early||hand.called)return;
    const {x,y,z}=pile.position,s=sin(pile.rotation.y),c=cos(pile.rotation.y);
    const spot=(u,v)=>({x:x+c*u+s*v,z:z-s*u+c*v});
    const distance=(a,b)=>hypot(b.x-a.x,b.z-a.z);
    const torso=spot(.37,.458);
    // The last three points are alternate approaches to the shoulder.
    const turns=[spot(1.21,-1.43),spot(-1.21,-1.43),spot(-1.22,1.42),spot(1.13,1.47)];
    const ends=[spot(1.034,.535),spot(.667,1.291),spot(.165,1.288)];
    // A guard who saw a shot may have sheltered on the far side
    // of a chest. Keep a short direct approach if it works. Otherwise
    // add the four outside corners of each actual piece of cover,
    // including the low crate that sticks out past the high board.
    if(detour)for(const b of streets.frames||[]){
       if(!b.player||distance(q,b)>10)continue;
       let left=0,right=0,front=0,back=0;
       for(const o of b.parts){
          const u=(o.x-b.x)*b.c-(o.z-b.z)*b.s,v=(o.x-b.x)*b.s+(o.z-b.z)*b.c;
          left=Math.min(left,u-o.w);right=Math.max(right,u+o.w);
          front=Math.min(front,v-o.d);back=Math.max(back,v+o.d)
       }
       for(const u of [left-.49,right+.49])for(const v of [front-.56,back+.56]){
          turns.push({x:b.x+u*b.c+v*b.s,z:b.z-u*b.s+v*b.c})
       }
    }
    function blocked(X,Z){
       return abs((X-x)*c-(Z-z)*s)<.934&&abs((X-x)*s+(Z-z)*c)<1.203
    }
    function line(a,b){
       const n=Math.ceil(distance(a,b)/.122),free=!blocked(a.x,a.z);
       let clear=free,h=nav.floor(a.x,a.z,y),reluctance=0;
       for(let i=1;i<=n;i++){
          const X=a.x+(b.x-a.x)*i/n,Z=a.z+(b.z-a.z)*i/n;
          // At rest his shoulder may already touch the wood.
          // Start with the same radius as his stride, then allow
          // extra room to turn once he has stepped clear.
          const edge=detour&&a===q&&i<=3;
          // The stride starts its turn up to .078 m before a corner.
          // Reserve that margin on outgoing legs, not just the thin
          // line from the mathematical corner.
          const bend=detour&&a!==q?.085:0;
          if(!nav.clear(X,Z,h,edge?.27:.303+bend)||!streets.free(X,Z,edge?.29:.316+bend))return;
          const Y=nav.floor(X,Z,h);
          if(!(abs(Y-h)<.199))return;
          if(!blocked(X,Z))clear=true;
          else if(clear)return;
          if(hypot(X-p.x,Z-p.z)<.78)reluctance+=.426;
          h=Y
       }
       return distance(a,b)+reluctance
    }
    // A call is rare. Solve it once, so circling the two men won't
    // pull their helper left or right in the middle of his approach.
    const nodes=[q,...turns,...ends];
    const cost=[0],prior=[],done=new Set();
    let k=-1,total=Infinity;
    for(let n=0;n<nodes.length;n++){
       let i=-1,best=Infinity;
       for(let j=0;j<nodes.length;j++){
          if(!done.has(j)&&cost[j]<best){i=j;best=cost[j]}
       }
       if(i<0||best>total)break;
       done.add(i);
       if(i>turns.length){
          const score=best+(i-1-turns.length)*.48;
          if(score<total){total=score;k=i}
          continue
       }
       for(let j=1;j<nodes.length;j++){
          if(done.has(j))continue;
          const length=line(nodes[i],nodes[j]);
          if(length==null)continue;
          const value=cost[i]+length+.2;
          if(value<(cost[j]??Infinity)){prior[j]=i;cost[j]=value}
       }
    }
    if(k<0)return detour?null:route(q,p,true);
    const steps=[];
    for(let i=k;i>0;i=prior[i])steps.unshift(nodes[i]);
    return {steps,torso,behind:k>turns.length+1,arrived:false,
       rise:(q,human,torso,foot)=>makeGardenExit(T,nav,streets,pile,men[1],q,human,torso,foot),
       handAt:out=>men[1].man.rightHand.localToWorld(out.set(0,-.062,0))}
 }
 // Pass the butt first, cradling the barrel. The receiver
 // can take the gun from the actual hand, not the centre of the two men.
 const butt=new T.Vector3(),palmPoint=new T.Vector3(),handle=new T.Vector3();
 function holdPistol(man,returned){
   if(!makePistol)return;
   if(hand.lend<.025||hand.called){
      if(offeredGun)offeredGun.visible=false;
      return
   }
   if(!offeredGun){
      offeredGun=makePistol(pile);
      offeredGun.name='石板上 · 朝外的铳柄'
   }
   const g=offeredGun;
   g.userData.notches.visible=!returned;
   g.visible=true;
   man.rightHand.localToWorld(palmPoint.set(0,-.049,.017));
   pile.worldToLocal(palmPoint);
   g.rotation.set(-.12+.16*hand.lend,-PI+.91,.98+.46*hand.lend,'YXZ');
   const at=handle.set(0,-.008,.395).applyQuaternion(g.quaternion);
   g.position.copy(palmPoint).sub(at);
   g.localToWorld(butt.set(0,-.091,.204));
   man.rightHand.userData.grasp?.(2)
 }
 function canReach(p,yaw){
   if(!(early||scatter)||!pile.visible||!offeredGun?.visible||hand.called||hand.lend<.77||!near(p,2.91))return false;
   const dx=butt.x-p.x,dz=butt.z-p.z,d=hypot(dx,dz);
   if(d>2.57||d>1.07&&dx*sin(yaw)-dz*cos(yaw)<.16*d)return false;
   from.set(p.x,p.y+1.14,p.z);
   const span=from.distanceTo(butt);
   return streets.reach(from,butt,span)>=span-.01&&nav.line(p.x,p.z,butt.x,butt.z,.115,p.y)
 }
 function wave(p,dt,quiet,hidden,carry,lend=false,returned=false){
   if(!early||!pile.visible||!dt)return;
   if(hand.called&&!carry){pile.visible=false;return}
   const {x,z}=pile.position;
   if(hand.called?.journey||!hand.called&&hypot(x-p.x,z-p.z)>13&&!hand.lend){
      if(offeredGun)offeredGun.visible=false;
      return
   }
   // He lifts his hand twice over his breast, with a longer pause
   // between calls. When Shunzi hides beside him, he goes still.
   const t=hand.age+=dt;
   const worry=hand.called;
   if(!quiet||hidden)hand.last=t;
   const age=(t-(hand.last||0))%3.32;
   const up=quiet&&!hidden&&!worry?Math.max(0,Math.min(1,age/.63,(2.14-age)/.85)):0;
   const lift=up*up*(3-2*up);
   const ease=1-Math.exp(-dt*13);
   const before=hand.up+hand.bend+hand.lend;
   const trade=lend&&!worry;
   if(trade)hand.last=t;
   hand.lend+=((trade?1:0)-hand.lend)*(1-Math.exp(-dt*6.6));
   if(hand.lend<.001)hand.lend=0;
   hand.up+=((trade?.72:lift)-hand.up)*ease;
   hand.wave=Math.sin(7.61*age)*hand.up*(1-hand.lend);
   hand.bend+=((worry?.arrived?.91:worry?.28:0)-hand.bend)*ease;
   if(before<.001&&hand.up+hand.bend+hand.lend<.001)return;
   men[1].man.pose({time:2+.15*t,dt,phase:.53,speed:0,turn:0,
      look:.75-.95*hand.up-.77*hand.bend,speak:.118*hand.up});
   holdPistol(men[1].man,returned);
   if(worry?.held)men[1].man.rightHand.userData.grasp?.(2)
 }
 // In an excursion the witness in the campaign is somewhere else.
 // The man beside the path can still show his hand, then pitch the
 // little piece himself. The fragment and its impact belong to the
 // same distraction as a throw made by the player.
 const easeMark=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 function cover(p,dt,shard,show,low,age,saved,release,lend=false,returned=false,signal=null){
   if(!scatter||!pile.visible)return;
   const man=men[1].man;
   if(!chip){
     chip=shard.piece();
     man.rightHand.add(chip);
     // Taper between thumb and forefinger, glazed edge pointing out.
     chip.scale.setScalar(.688);
     chip.position.set(-.031,-.107,.1);
     chip.rotation.set(-PI/2,0,PI/2);
     chip.rotateZ(-.30)
   }
   const casting=age!=null;
   // One hand. A man reaching for his shot pouch first sets the
   // fragment down. If Shunzi lies still, the fragment has priority.
   const before=hand.up+hand.draw+hand.snap+hand.lend;
   const trade=lend&&!low&&!casting;
   reply.sign(hand,low&&!casting&&!trade&&hand.lend<.025?signal:null);
   hand.lend+=((trade?1:0)-hand.lend)*(1-Math.exp(-dt*6.6));
   if(hand.lend<.001)hand.lend=0;
   if(!casting&&!trade&&!hand.lend&&before<.0001&&
      hypot(pile.position.x-p.x,pile.position.z-p.z)>14){
     chip.visible=false;
     if(offeredGun)offeredGun.visible=false;
     return
   }
   chip.visible=!saved&&hand.lend<.025;
   if(chip.visible)man.rightHand.userData.grasp?.(3);
   const t=hand.age+=dt;
   if(!show&&!low)hand.last=t;
   const a=(t-(hand.last||0))%4.2;
   // Two small relaxations, recognisable again at the far shore.
   const flex=n=>easeMark(n/.31)*(1-easeMark((n-.38)/.31));
   const pulse=flex(a-.23)+flex(a-1.03);
   const value=casting?0:trade?.72:low?.17+.028*sin(t*3)+.062*hand.reply:show?.43*pulse:0;
   hand.up+=(value-hand.up)*(1-Math.exp(-dt*12));
   hand.draw=casting?easeMark(age/.24)*(1-easeMark((age-.24)/.21)):0;
   hand.snap=casting?easeMark((age-.24)/.24)*(1-easeMark((age-.5)/.59)):0;
   if(!casting&&before<.0001&&hand.up<.0001)return;
   man.pose({time:2+.18*t,dt,phase:.53,speed:0,turn:0,
     look:.75-.78*hand.up-.39*hand.draw+.08*hand.snap,speak:low?.12:0});
   man.rightHand.userData.grasp?.(saved&&casting?1:saved?0:3);
   holdPistol(man,returned);
   reply.show(man.rightHand,!!saved,hand.reply,hand.open);
   if(casting&&!saved&&age>=.43){
     chip.getWorldPosition(from);
     // His arm lies crosswise to the path. Throw out to that side.
     // The environment handles a post or box along the low arc.
     const yaw=pile.rotation.y-1.43;
     const mark={x:from.x,y:pile.position.y,z:from.z};
     if(release()){
       shard.cast(mark,yaw,from.y+.21,false,chip);
       chip.visible=false;
       return {x:from.x,y:from.y,z:from.z,yaw}
     }
   }
 }
 function sawPane(spot,visible){
    if(!scatter||!pile.visible||!men[1]?.man.head)return false;
    // The prone man's view of a swinging lantern is well below the
    // player's. The stones and the wooden screens matter at this height.
    const eye=men[1].man.head.getWorldPosition(from);
    eye.y+=.045;
    return eye.distanceToSquared(spot)<21*21&&visible(eye,spot)
 }
 return {set,near,lie,route,wave,cover,canReach,sawPane,footRoom,
   get offer(){return offeredGun?.visible&&pile.visible?{x:butt.x,y:butt.y,z:butt.z,lift:hand.lend}:null},
   get called(){return hand.called},
   signal(plan){hand.called=plan},
   get fingers(){return scatter&&pile.visible?hand.reply*hand.open:0},
   get arm(){return early&&pile.visible?hand.up:0}}
}

function storyTunic(g){
 // Identify the long tunic by its span down from the chest. The animated
 // mesh is unique to the actor and is regenerated on each native pose.
 return g.children.find(o=>{
   if(!o.isMesh||!o.geometry.attributes.position)return false;
   const geo=o.geometry;
   if(!geo.boundingBox)geo.computeBoundingBox();
   const b=geo.boundingBox;
   return b.min.y<.4&&b.max.y>1.34
 })?.geometry;
}

// Keep the boots at ground level by bending the knees.
// Keep the same contact solver for the man at the player's elbow. A fall
// changes the hip pivot, not the place where the player may next walk.
function makeLowStance(T,actor,nav,king=false){
 const {sin,cos,min,max,PI,atan2}=Math,root=king?actor.root:actor.g,g=king?root.children[0]:root,data=g.userData;
 const cloth=storyTunic(g),pos=cloth?.attributes.position,v=new T.Vector3();
 const mix=(a,b,k)=>a+(b-a)*k;
 let oldFoot,oldArm,c,s,dy,dz,drop,fall,dx,sz,px,py,pz,step,weight,armed,plant;
 const local=(x,y,z)=>v.set(x,c*(y-dy)+s*(z-dz),c*(z-dz)-s*(y-dy));
 function soles(i,leg,pole){
   oldFoot?.(i,leg,pole);
   const x=i*.168,z=i*(.097+.18*step)+(i>0?min(.171,plant*.35):-min(.39,plant*.96));
   // The ankle and toe can be on different steps.
   const ax=px+sz*x+dx*z,az=pz-dx*x+sz*z;
   const ground=max(nav.floor(ax,az,py),nav.floor(ax+dx*.171,az+sz*.171,py));
   const y=.096+min(.256,max(-.153,ground-py))+.093*max(0,-i*drop);
   local(x,y,z);
   v.lerp(pole.set(i*.163,.094+(i>0?.01:.076),-.064),fall);
   leg.foot.lerp(v,weight);
   leg.roll=mix(leg.roll,-atan2(s,c)*(1-fall)-.106*fall,weight);
   leg.yaw=mix(leg.yaw,i*(.23+.32*fall),weight);
   pole.set(i*(.36+.14*fall),s,c*(1-fall)+fall)
 }
 function hands(i,arm,pole){
   oldArm?.(i,arm,pole);
   if(armed)return;
   const reach=i===(king?-1:1);
   local(.259*i,.474+max(0,-i*step)*.09,.347-.14*step*i);
   if(reach)v.lerp(pole.set(.043*i,1.11,.174),fall);
   else v.lerp(pole.set(.284*i,.952,-.061),fall);
   arm.wrist.lerp(v,weight);
   pole.set(.439*i,-.55+.23*fall,-.744+.51*fall)
 }
 function hem(){
   if(!pos||fall===1)return;
   const w=weight*(1-fall);
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
     if(y>1)continue;
     const k=min(1,(1-y)/.27),fold=k*k*(3-2*k),front=min(1,max(0,z*4+.41));
     const knee=front*(1.08-Math.abs(y-.565))*(.23+.054*step*Math.sign(x));
     const depth=.92*s+dz+z+knee-.063*(1-front);
     // Keep the back seam over the bent thigh, including the high leg.
     const height=dy+.92*c+(y-.92)*.8-s*z*.21;
     local(x*(1+.17*fold),max(.048,height+.092*front),depth-.13*max(0,.10-height));
     pos.setXYZ(i,mix(x,v.x,fold*w),mix(y,v.y,fold*w),mix(z,v.z,fold*w))
   }
   pos.needsUpdate=true;cloth.computeVertexNormals()
 }
 return function draw(pose,x,y,z,yaw,lie,blend,lower,gun){
   armed=gun||pose.binding;plant=pose.plant||0;
   const beat=2*PI*(pose.phase||0),pace=min(1,(pose.speed||0)/1.5);
   weight=lower;step=sin(beat)*pace;drop=cos(beat)*pace;
   fall=blend*blend*(3-2*blend);
   px=lie?mix(x,lie.x,fall):x;pz=lie?mix(z,lie.z,fall):z;py=lie?mix(y,lie.h,fall):y;
   if(lie)yaw+=atan2(sin(lie.yaw-yaw),cos(lie.yaw-yaw))*fall;
   dx=sin(yaw);sz=cos(yaw);
   const pitch=mix((king?.554:.48)*weight,-PI/2+(lie?.tilt||0)-.021,fall);
   s=sin(pitch);c=cos(pitch);
   // Roll from a low seat onto one shoulder before extending the knees.
   const low=.921-weight*(.305+.02*pace*cos(2*beat));
   dy=mix(low,.211,fall)-.921*c;
   dz=-.92*s-.056*weight*(1-fall);
   root.position.set(px+dx*dz,py+dy,pz+sz*dz);
   root.rotation.set(king?0:pitch,yaw,0,'YXZ');
   oldFoot=data.storyFoot;oldArm=data.storyHold;
   data.storyFoot=soles;data.storyHold=hands;
   try{
     actor.pose({...pose,look:mix(pose.look||0,king?-.59:.62,fall),down:pitch/1.27});
     hem()
   }finally{data.storyFoot=oldFoot;data.storyHold=oldArm}
 }
}

// The collision point stays with the feet on the reachable bank.
// Hands, head and camera dip over the same stretch of open water.
// Walking along it can change the contact point without snapping to a
// different spoke. A deliberate shot is taken from the bank again.
function makeGardenDip(T,root,water){
 const {max,min,exp,sin}=Math;
 let x=0,z=0,mix=0,inWater=false,depth=0,age=0,next=0,mist;
 function clear(){
    mix=age=depth=0;inWater=false;mist?.reset()
 }
 function ring(direction,early){
    mist??=makeSkipRings(T,root,water,true);
    mist.show(x,z,direction,early?.11:.51,false,early?9:13)
 }
 function tick(dt,edge,yaw,urgent){
    mist?.tick(dt);
    if(edge){
       if(!inWater){
          x=edge.x;z=edge.z;age=0;next=.29;inWater=true
       }else{
          const k=1-exp(-dt*12);
          x+=(edge.x-x)*k;z+=(edge.z-z)*k
       }
       age+=dt;
       mix=min(1,mix+dt/.365);
       if(age>=next){ring(yaw,next<.4);next=age+1.88+.28*sin(age*3.4)}
    }else{
       if(inWater&&depth>.44)ring(yaw,true);
       inWater=false;
       mix=urgent?0:max(0,mix-dt/.31)
    }
    depth=mix*mix*(3-2*mix)
 }
 function place(v,height){
    if(!depth)return;
    v.x+=(x-v.x)*depth;v.z+=(z-v.z)*depth;
    v.y+=(water+height-v.y)*depth
 }
 return {tick,clear,place,get depth(){return depth},get contact(){return depth?[x,water,z,depth]:null}}
}
