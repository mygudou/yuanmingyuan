// Two exchanges per chapter. Missing a prompt is a recorded silence. These
// exchanges never gate a road, and the question clock stops under fire.
const GARDEN_CONVERSATIONS=[
 [['马听得懂你的话？','奴才听得懂它的。','奴才一咳嗽，它就回头。'],['朕压疼你没有？','奴才皮厚。','您靠着些。']],
 [['地上是什么书？','奴才认得「太平」两个字。','纸上有御印。'],['你读过书没有？','只学过记料账。','奴才会写马名。']],
 [['南边怎么没有人声？','奴才听见风了。','都躲起来了吧。'],['布还够不够？','奴才还有里衣。','够裹一回。']],
 [['桥板怎么响了两遍？','奴才再听一回。','马也在听。'],['你小时候敢过这桥？','奴才爬过去的。','奴才得牵着人。']],
 [['你进宫有几年了？','奴才记不清了。','换过三回腰牌。'],['还有家去吗？','奴才还有匹马。','老家在河那边。']],
 [['手还疼不疼？','奴才攥得住。','您别松开。'],['朕方才抓住什么了？','奴才的辫子。','一截旧缰绳。']],
 [['哪一路的号？','奴才只认马哨。','听着比刚才近。'],['你怎么不催马？','奴才等灯灭。','让它缓口气。']],
 [['你还在吗？','奴才在。','奴才扶着呢。'],['你怕不怕？','奴才也怕。','您听着马蹄就好。']],
 [['马怎么慢了？','奴才牵它走。','它走了一夜了。'],['这是什么地方？','奴才认得这间屋。','马房值夜的地方。']]
];
const GardenEscort=Object.freeze({
 reload(safe,strength){return 6+2.4*(1-safe/100)+.95*(1-strength)},
 kneelTime(n){return Math.max(1.9,3.6-Math.min(n,5)*.34)},
 // Only the player's hit test can submit a shot. A passenger has no
 // independent hit box or navigation target.
 cover({side,angle,hold,shield}){
   const rear=Math.cos(angle)<-.13,match=Math.sign(Math.sin(angle))===side;
   return {rear,turned:hold&&side!==0&&match,protected:shield||hold&&(match&&side!==0||rear&&!side)}
 },
 // Follow the same patch of ground as the player. Prefer the arm
 // already offered, then step in behind him along a narrow ledge.
 beside(p,arm,horse,nav,streets,aiming){
   const along=Math.sin(p.dir),across=Math.cos(p.dir);
   const FX=Math.sin(horse.dir),FZ=-Math.cos(horse.dir);
   let best=null;
   for(const side of [arm,-arm,0,arm*.56,-arm*.56]){
      const edge=side*.625,back=!side?.59:Math.abs(side)<1?.38:aiming?.29:.11;
      const x=p.x+across*edge-along*back,z=p.z+along*edge+across*back;
      if(!nav.line(p.x,p.z,x,z,.24,p.y)||!streets.free(x,z,.24))continue;
      const dx=x-horse.x,dz=z-horse.z;
      const clear=Math.hypot((FX*dx+FZ*dz)/1.45,(FX*dz-FZ*dx)/.69);
      const spot={x,z,arm:Math.sign(side)||arm,clear};
      if(clear>1)return spot;
      if(!best||clear>best.clear)best=spot
   }
   return best||{x:p.x,z:p.z,arm,clear:0}
 },
 create(saved){
   const {min,max,abs,cos,sin,atan2}=Math;
   const unit=v=>max(0,min(1,v));
   let r,brace=0,clasp=0,tug=0,slack=0,sliding=0,stagger=0,cough=0,blackout=0,care=0,kneel=0,lastQuiet=0,
       question=null,wait=0,age=0,heading=0,gasp=0,haveHand=false,side=0,point=0,pulse=0;
   function restore(save){
     r={...save};brace=clasp=tug=slack=sliding=stagger=cough=blackout=care=kneel=lastQuiet=age=gasp=side=point=pulse=0;
     haveHand=false;question=null;wait=4;heading=NaN
   }
   restore(saved);
   function trust(gain){r.trust=unit(r.trust+gain)}
   function alarm(amount,shot=false){
     r.fear=unit(r.fear+amount);
     if(r.fear>.74){tug=1.42;stagger=.24}
     if(shot){r.strength=unit(r.strength-.07);trust(-.017)}
   }
   function seat(dt,hold){
     if(!hold){if(dt===0)kneel=0;return false}
     kneel=min(1,kneel+dt/GardenEscort.kneelTime(r.mounts));
     return kneel>=1-1e-8
   }
   function mounted(){
     kneel=0;r.mounts=min(9999,r.mounts+1);heading=NaN;slack=sliding=0;stagger=2.8;
     if(r.mounts===1)trust(.12)
   }
   function rest(dt,ok,hurt,cloth,chapter){
     if(!ok||hurt&&!cloth){care=0;return ''}
     care+=dt;if(care<(hurt?3:2.45)-1e-7)return '';
     care=0;r.strength=unit(r.strength+.29);r.fear*=.51;blackout=0;
     if(r.rested!==chapter){r.rested=chapter;trust(.075)}
     return hurt?'bind':'water'
   }
   function protectedOnce(n){
     if(r.guarded===n)return;
     r.guarded=n;trust(.049);r.fear=unit(r.fear-.1)
   }
   function talk(dt,chapter,quiet,losses,subtitles=0,atHouse=true){
     if(!quiet||chapter<15||chapter>23)return null;
     const base=(chapter-15)*2;
     if(question&&question.chapter!==chapter){answer(0);wait=3}
     if(question){
       age+=dt;
       if(age>=7.5+1.5*subtitles){answer(0);return {silent:true}}
       return null
     }
     wait-=dt;if(wait>0)return null;
     const i=[base,base+1].find(j=>r.answers[j]==='-');
     // '这是什么地方？' needs the watchhouse in sight. Do not stop the
     // timer for an existing question if the player then turns away.
     if(i==null||i===17&&!atHouse)return null;
     const line=GARDEN_CONVERSATIONS[chapter-15][i-base];
     question={chapter,i,text:line[0],a:line[1],b:line[2]};age=0;
     if(i===0&&r.hand===1)question={...question,text:'方才，是你接了朕的手？',a:'奴才怕您摔着。',b:'万岁爷的手还凉着呢。'};
     if(i===4&&losses>=6)question={...question,text:'你手上一直有股火药味。',a:'奴才擦过了。',b:'离得太近了。'};
     if(chapter>=22&&r.trust>=.64&&(r.firstPerson===-1||r.firstPerson===i)){
       // Trust may cross the threshold between any of the last four calls.
       question={...question,text:i===14?line[0]:'顺子？',a:'奴才在。',b:'我在。'};
       r.firstPerson=i
     }
     return question
   }
   function answer(choice){
     if(!question)return '';
     const a=question;question=null;wait=16;age=0;
     r.answers=r.answers.slice(0,a.i)+choice+r.answers.slice(a.i+1);
     if(choice){trust(.019);r.fear*=.91}
     return choice===1?a.a:choice===2?a.b:''
   }
   // A brief catch over a jump costs no speed. The reins draw taut only
   // under continued load. Standing to settle him also relaxes the grip.
   function strain(){
     const t=unit((brace-1)/1.8);
     return t*t*(3-2*t)
   }
   function pace(speed){
     const effort=strain();
     return min(speed*(1-.24*effort),14.3-11*effort)
   }
   function tick(dt,s){
     const events={};
     const running=s.speed>5.7,still=s.speed<.3&&!s.danger,calm=still&&(!s.ride||s.hold);
     const turn=Number.isFinite(heading)?abs(atan2(sin(s.yaw-heading),cos(s.yaw-heading))):0;heading=s.yaw;
     side=s.hold?s.side:0;pulse+=dt;
     brace=max(0,min(2.8,brace+dt*(s.ride&&s.hold&&s.speed>1?1:-1.85)));
     const pressed=s.hold||s.shield;
     r.fear=unit(r.fear+dt*((s.danger?.115:-.041)+(s.fire?.083:0)+(s.pursued?.04:0)-(pressed?.072:0)-(still?.035:0)));
     const fatigue=running?.018:s.speed>1?.0014:.0003;
     r.strength=unit(r.strength+dt*(calm?.067:still?.021:-fatigue*(s.ride?1:.54)));
     lastQuiet=still?lastQuiet+dt:0;
     if(lastQuiet>4&&s.ride&&s.hold&&r.rested!==s.chapter){r.rested=s.chapter;trust(.026)}
     gasp+=dt*(1+r.fear*.4+(1-r.strength)*.5);
     if(gasp>51){gasp=0;events.cough=true;cough=1.85;r.strength=unit(r.strength-.046)}
     if(r.fear>.86&&tug===0&&stagger<=0){tug=1.35;stagger=7}
     tug=max(0,tug-dt);stagger=max(0,stagger-dt);cough=max(0,cough-dt);
     if(r.strength<.095&&blackout<=0){
       blackout=7;events.faint=true
     }
     if(blackout>0){
        blackout=max(0,blackout-dt);
        if(!blackout)r.strength=max(.29,r.strength)
     }
     const risk=s.ride&&(s.jump||s.buck>.38||running&&turn/dt>4.7);
     if(risk||s.danger&&s.ride&&pressed)events.risk=true;
     if(pressed&&events.risk)protectedOnce(s.chapter);
     // Show the hand losing purchase before dismounting. A single
     // sustained jolt gives one opportunity, never an endlessly reset timer.
     if(!s.ride||pressed){
       if(s.ride&&sliding>0){events.caught=true;protectedOnce(s.chapter);stagger=max(stagger,1.6)}
       slack=sliding=0
     }else if(sliding>0){
       sliding=max(0,sliding-dt);
       if(!sliding){slack=0;stagger=5;events.slip=true;alarm(.22)}
     }else{
       if(risk)slack+=dt*(s.jump?3.4:s.buck>.38?3.9:6);
       else slack=max(0,slack-dt*.86);
       if(slack>=1.12&&stagger<=0){
          // Leave time to read the prompt, release aim and get a thumb
          // back to the pillion, particularly after an unexpected shot.
          sliding=(s.difficulty===0?3.25:s.difficulty===1?2.52:1.45)+.35*r.trust;
          slack=1;events.sliding=true
       }
     }
     if(haveHand&&!s.support&&!s.ride)events.released=true;
     haveHand=!s.ride&&s.support;
     clasp+=(unit(.21+.65*r.fear+.13*(1-r.strength)+(pressed?.17:0))*(blackout>0?.22:1)-clasp)*(1-Math.exp(-dt*6));
     point+=((s.hold||sliding?0:s.point||0)-point)*(1-Math.exp(-dt*6));
     return events
   }
   return {restore,alarm,tick,pace,get strain(){return strain()},seat,mounted,rest,talk,answer,protectedOnce,
     meet(count){trust(-min(.31,count*.014));r.fear=unit(r.fear+min(.3,count*.009))},
     hand(take){if(r.hand)return;r.hand=take?1:2;if(take)trust(.13)},
     fell(){r.slips=min(9999,r.slips+1);slack=sliding=0;stagger=4},
     shot(){alarm(.31,true)},loss(){trust(-.026);r.fear=unit(r.fear+.063)},
     quiet(){tug=0;r.fear*=.66},pull(){tug=1.38;alarm(.45)},
     snapshot:()=>({...r}),get mountProgress(){return kneel},get care(){return care},get question(){return question},
     get sliding(){return sliding>0},get faint(){return blackout>0},get tired(){return r.strength<.3},get strength(){return r.strength},
     get support(){return haveHand},get side(){return side},get fear(){return r.fear},
     get turn(){return tug?sin(tug*2.22)*.216:0},
     pose:()=>({sliding,strain:strain(),strength:r.strength,clasp,point,side,weak:blackout>0,reaching:tug>0,tremor:r.fear*.008*sin(pulse*27),cough:sin(cough*6.5)*.065,slack:unit(slack)})
   }
 }
});
