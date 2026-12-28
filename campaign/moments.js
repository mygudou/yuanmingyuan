// Each entry is tied to a real, reachable station. Game time advances here,
// including a missed breath or a wrong turn. None of it is a cutscene.
const GARDEN_ACTIONS={
  1:[12,'teacup','逆行'],
  2:[23,'draft','数人'],
  3:[37,'cane','循杖印'],
  4:[43,'lantern','看倒影'],
  5:[57,'heel','辨蹄印'],
  6:[69,'mirror','反着看'],
  7:[80,'twelve','数步'],
  8:[92,'knock','听水口'],
  9:[110,'reeds','躲灯'],
  10:[111,'oar','划船'],
  11:[129,'medicine','端碗'],
  12:[145,'courser','安抚'],
  13:[154,'porter','混进去'],
  14:[170,'murmur','贴耳听'],
  15:[185,'porcelain','找到他'],
  16:[197,'flank','护'],
  17:[208,'folio','勒马'],
  18:[212,'hem','忍'],
  19:[231,'hoofback','听回声'],
  20:[242,'token','扔或留'],
  21:[257,'unclench','松手'],
  22:[268,'circle','等'],
  23:[275,'yes','撒谎'],
  24:[287,'latch','关门']
};
const GardenMoments=(()=>{
 const {min,max,abs,cos,sin,hypot,PI}=Math,clip=(v,l=0,h=1)=>max(l,min(h,v));
 const pieces=[[-.942,3.663,'门槛外，一片青花瓷。'],[.981,2.854,'角落里还有半只盏。'],
   [-.77,1.24,'一截黄绦挂在踏脚上。'],[1.66,.99,'瓷底蹭过砖地，又响了一声。'],[1.68,-.53,'椅背后面，有人喘气。']];
 const key={w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',e:'KeyE',f:'KeyF',g:'KeyG',l:'KeyL',c:'KeyC',r:'KeyR',h:'KeyH',
   x:'KeyX',z:'KeyZ',y:'KeyY',n:'KeyN',j:'KeyJ',b:'KeyB',1:'Digit1',2:'Digit2',3:'Digit3',fire:'Fire',aim:'Aim',run:'ShiftLeft',jump:'Space'};
 const replies=['有。','有……','回万岁爷，有。'];
 const replyText=replies.map((s,i)=>(i+1)+'　'+s).join('　　');
 const replyKeys=replies.map((s,i)=>(i+1)+s).join(' ');
 function create(ch,context={}){
   const [id,kind,title]=context.opening?[0,'musket','捡枪']:context.ashore?[225,'bank','东湖门岸']:GARDEN_ACTIONS[ch];
   const m={id,kind,title,ch,mounted:!!context.ride,phase:'start',part:0,time:0,age:0,acted:0,progress:0,choice:0,done:false,
     mind:'',thinking:'',line:'',hint:'',keys:[],x:0,z:0,y:0,pan:0,tilt:0,amount:0,sway:0,weight:0,pace:0,failures:0,lim:0,last:-10,
     silent:false,clue:null,detail:0,short:'',held:0,free:0,stages:[]};
   let dt=0,down,effect,taps=new Set(),aimX=0,aimY=0,lastLine='',lastPhase='',pulse=-10;
   function cue(line,hint,buttons=''){
     // go() can change phase before the old prompt is replaced.
     m.cuePhase=m.phase;m.cuePart=m.part;m.line=line;m.hint=hint;m.handHint='';
     m.keys=buttons?buttons.split(' ').map(v=>[key[v[0]],v.slice(1)]):[]
   }
   function go(phase,part=0){
     if(m.phase===phase&&m.part===part)return;
     m.stages.push([m.phase,m.part,Math.round(m.age*100)/100]);
     m.phase=phase;m.part=part;m.age=m.progress=m.held=m.free=0;pulse=-10
   }
   function finish(value=1){
     go('done');m.done=true;m.choice=value
   }
   function hear(name,side=0,back=0){effect(name,side,back)}
   function soundEvery(name,delay,x=0,z=0){
     if(dt&&m.age-pulse>=delay){hear(name,x,z);pulse=m.age}
   }
   const held=k=>!!down(key[k]),tap=k=>taps.has(key[k]);
   const lr=()=>+held('d')-held('a'),ud=()=>+held('w')-held('s');
   function work(ok,seconds,fall=0){
     if(ok){m.held+=dt;m.acted+=dt}
     else m.held=fall?max(0,m.held-dt*fall):0;
     m.progress=clip(m.held/seconds);return m.held>=seconds-1e-6
   }
   const foot=(distance=1)=>{
     const old=m.pace;m.pace+=distance;
     if(Math.floor(old/.45)!==Math.floor(m.pace/.45))hear('step',sin(m.pace*6.98)*.34)
   };
   // An opening lesson in holding and releasing. This is the same loaded
   // musket as in the initial slot. It can never supply an extra round.
   function musket(){
     if(m.phase==='start'){m.air=.534;m.grasp=m.lift=0;go('carry')}
     if(m.phase==='carry'&&m.age>=.346){go('flight');hear('swing',-.63)}
     if(m.phase==='flight'&&m.age>=m.air){go('settle');hear('impact',-.14)}
     if(m.phase==='settle'&&m.age>=.17){go('reach');hear('step',.16)}
     if(m.phase==='reach'){
       cue('一支鸟枪，落在脚边。','按住 E 弯腰拾枪','e拾枪');
       const got=work(held('e'),1.26,1.6);
       m.grasp=got?1:m.progress;
       if(got){go('stand');hear('ready',.31);cue('','')}
     }else if(m.phase==='stand'){
       m.lift=clip(m.age/1.16);
       if(m.lift===1)finish()
     }
   }
   // Doors, supporting an elbow and walking out all keep their position
   // when released. Distance belongs to the characters, not a timer bar.
   function easeForward(ok,seconds){
     if(ok){m.held+=dt;m.acted+=dt}
     m.progress=clip(m.held/seconds);
     return m.progress>=1
   }
   function porcelain(){
     if(m.phase==='start'){
       m.x=0;m.z=4.39;m.breath=0;m.rise=0;m.hand=0;m.noticed=0;m.rest=0;m.steps=0;
       go('ajar')
     }
     if(m.phase==='ajar'){
       cue('行殿的门虚掩着。',m.progress>0&&!held('e')?'门停在这里。按住 E 接着推':'按住 E 轻推门扇','e推门');
       const before=m.progress;
       if(easeForward(held('e'),1.49)){go('find');m.z=3.72}
       else if(before<.123&&m.progress>=.123)hear('hinge',.37)
     }else if(m.phase==='find'){
       // The sound comes from the far side of the chair. A player who
       // notices the hat can go straight to it, passing every other object.
       const dx=lr(),dz=-ud(),rate=1.08*dt/max(1,hypot(dx,dz));
       const px=m.x,pz=m.z;
       m.x=clip(m.x+dx*rate,-2.43,2.43);m.z=clip(m.z+dz*rate,-1.26,3.86);
       // Both door leaves stand open into the room. Keep an eye's worth
       // of space between the view and the hinge until we are past them.
       if(abs(m.x)>1.01&&m.z>2){
         if(pz<=2)m.z=2;else m.x=Math.sign(m.x)*1.01
       }
       if(abs(m.x)<1.16&&m.z<.81){
         if(pz>=.81)m.z=.81;else m.x=Math.sign(px)*1.16
       }
       const step=hypot(m.x-px,m.z-pz);
       if(step>0){foot(step);m.acted+=dt}
       const farSide=m.x>=1.41,under=m.z<.87&&m.x<0;
       const X=1.66-m.x,Z=-.46-m.z;
       const heard=m.z<1.55&&m.x>.4;
       if(m.listeningBehind!==heard){
         pulse=-10;m.listeningBehind=heard
       }
       // Breathing replaces the clink as soon as we turn the corner.
       soundEvery(heard?'breath':'porcelain',heard?2.67:3.58,clip(X*.68,-1,1),clip(Z*.6,-1,1));
       let near=-1,best=.94;
       for(let i=0;i<pieces.length;i++){
          const [x,z]=pieces[i],d=hypot(x-m.x,z-m.z);
          if(d<best){near=i;best=d}
       }
       m.focus=near;m.close=near>=0;
       const peek=m.close&&held('f')&&!step;
       m.detail=clip(m.detail+dt*(peek?2:-3.8));
       if(peek){
          m.acted+=dt;
          if(!(m.noticed&(1<<near))){
            m.noticed|=1<<near;
            hear(near===4?'breath':near===2?'wrap':'porcelain',clip((pieces[near][0]-m.x)*1.2,-1,1))
          }
       }
       const towards=under?'绕回踏脚前面':m.x>2.13?'往左一点，贴着扶手':farSide?'往前，绕到椅背后':'从龙椅右边绕过去';
       const dir=under?'身后':farSide?'前方':'右手边';
       const next=peek?'':(m.z>2?'W 进门':towards)+(m.close?'　·　F 细看':'');
       cue(peek?pieces[near][2]:heard?'椅背后面，有人喘气。':m.z>2?'有瓷片在响。':'瓷片声　·　'+dir,next,'a左 w前 s后 d右 f细看');
       if(m.x>=1.16&&m.z<.11&&!peek){
          go('knees');m.detail=0;hear('breath',-.17)
       }
     }else if(m.phase==='knees'){
       cue('顺子　万岁爷？','按住 C 蹲下，看一看他','c蹲下');
       if(easeForward(held('c'),1.39))go('back')
     }else if(m.phase==='back'){
       cue('咸丰　别杀朕……','按住 S 退半步，让他看清你的脸','s退后');
       if(easeForward(held('s'),.95)){go('breathe');hear('breath',.18)}
     }else if(m.phase==='breathe'){
       // Let him recognise the face. The three lines are his breathing,
       // not three sets of inputs to earn the next line.
       const gap=[2.04,2.29,2.95][m.breath];
       cue(['顺子　奴才在。','咸丰　顺子？','咸丰　你可算来啦……'][m.breath],'');
       m.relief=clip((m.breath+clip(m.age/gap))/3);
       if(m.age>=gap){
         if(++m.breath===3)go('arm');
         else{go('breathe',m.breath);hear('breath',.06)}
       }
     }else if(m.phase==='arm'){
       const before=m.progress,lift=held('l'),up=easeForward(lift,2.38);
       if(before<.126&&m.progress>=.126)hear('wrap',.19);
       m.rest=!lift&&m.progress>0?m.rest+dt:0;
       if(m.rest>0&&m.rest<=dt)hear('breath',.16);
       cue('咸丰　别丢下朕。',m.rest>.29?'等他缓口气　·　按住 L 再扶':'按住 L 托住他的手肘','l扶起');
       m.rise=m.progress*.51;
       if(up){go('offer');hear('step')}
     }else if(m.phase==='offer'){
       cue('他朝顺子伸出手来。',m.age>.79?'Z 握住':'','z握住');
       if(tap('z')||m.age>=5.36){
         m.hand=tap('z')?1:2;go('home');m.rest=0
       }
     }else if(m.phase==='home'){
       const moving=held('e');
       if(moving){foot(dt*.69);m.steps+=dt}
       m.rest=!moving&&m.steps>0?m.rest+dt:0;
       if(m.rest>0&&m.rest<=dt)hear('breath',-.36);
       const line=m.hand===1?'两只手都在抖。':'顺子把手缩到身后。';
       cue(m.age<3.65?line:'',m.rest>.21?'让他歇一歇　·　按住 E 接着走':'按住 E 搀他出门，松手歇脚','e搀扶');
       if(easeForward(moving,5.87))finish(m.hand);
       m.rise=.51+.49*m.progress
     }
   }
   // These are the remembered beats. The intervening numbers go by
   // unheard. He can leave the rhythm to his neighbour at any time.
   const reckoning=[
     [.32,1,'一'],[1.20,2,'二'],[2.04,3,'三'],[2.84,4,'四……'],
     [4.17,12,'十二……'],[5.49,28,'二十八……'],[6.83,46,'四十六……'],
     [8.21,65,'六十五……'],[9.59,88,'八十八……'],
     [10.96,98,'九十八'],[11.86,99,'九十九'],[12.95,100,'一百。']
   ];
   function unclench(){
     if(m.phase==='start'){
       go('rein');m.palm=m.count=m.fingers=m.beat=m.open=m.aside=0;
       m.rhythm=-1;m.myTap=m.hisTap=-10
     }
     if(m.phase==='rein'){
       cue('顺子　奴才该死！','按住 L，稳住枣红','l抓紧');
       m.sway=sin(m.age*11.6)*(.46-.37*m.progress);
       if(easeForward(held('l'),1.68)){hear('impact',-.37);go('pry');m.sway=0}
       m.palm=m.phase==='pry'?1:.7+.3*m.progress;
       if(held('l'))soundEvery('step',.4,.69)
     }else if(m.phase==='pry'){
       const finger=['小指','无名指','中指','食指','拇指'][m.fingers];
       const pause=!held('e')&&m.progress>0;
       if(pause&&!m.rest)hear('breath',-.4);
       m.rest=pause;
       cue('左手还攥着。',pause?'按住 E，接着松开'+finger:'按住 E，慢慢掰开'+finger,'e掰开');
       if(easeForward(held('e'),4.6)){
         go('hundred');hear('breath',-.21);m.palm=0
       }else m.palm=1-m.progress;
       const loose=Math.floor((1-m.palm)*5+.00001);
       if(loose>m.fingers){m.fingers=loose;hear('leather',-.25)}
     }else if(m.phase==='hundred'){
       const join=held('c')||tap('c');
       m.join=join;m.before=0;
       if(m.rhythm<0&&join)m.rhythm=0;
       if(m.rhythm<0){
         cue('以前罚跪的时候，有人偷偷教他。','按 C，跟着数','c数数');
         if(m.age>1.08&&m.age<3&&m.time-m.hisTap>1.24){
           m.hisTap=m.time;hear('knuckle',.64)
         }
         return
       }
       if(join)m.acted+=dt;
       m.rhythm+=dt;m.aside=clip(m.aside+dt*(join?-1.38:1.38));
       // The echo is on the other side of the nearest tile joint.
       const [at,n]=reckoning[m.beat];
       m.before=at-m.rhythm;
       if(m.rhythm>=at){
         m.count=n;m.beat++;
         if(n===4)hear('rustle',.42);
         if(n===28||n===88)hear('breath',join?.47:-.29);
         if(join){m.myTap=m.time;hear('knuckle',-.33)}
         else{m.hisTap=m.time;hear('knuckle',.64)}
       }
       if(tap('c')&&m.time-m.myTap>.32&&at-m.rhythm>.34){
         m.myTap=m.time;hear('knuckle',-.33)
       }
       cue(m.beat?reckoning[m.beat-1][2]:'',m.rhythm>4.75?'':join?'松开 C，听他数':'按住 C，和他一起数','c数数');
       if(m.count===100){go('rise');hear('breath',.21)}
     }else if(m.phase==='rise'){
       if(m.age>.64&&(m.open||!held('c'))){
         if(!m.open)hear('leather',-.15);
         m.open=clip(m.open+dt/1.32)
       }
       if(m.open===1){m.free+=dt;if(m.free>.87)finish()}
       cue(m.age<2.45?'一百。':'',!m.open&&held('c')?'松开 C，张开左手':'',m.open?'':'c松手')
     }
   }
   function yes(){
     if(m.phase==='start'){
       Object.assign(m,{voice:0,select:1,chain:0,chainHeard:false,rods:false,turn:0,round:0});
       go('chain')
     }
     if(m.phase==='chain'){
       const press=held('w')||held('e');
       m.chain=clip(m.chain+dt*(press?1.11:-2.7));
       cue('门闩卸了，门还是不开。','按住 W，再推一次','w推门');
       if(!m.chainHeard&&m.age>.12){m.chainHeard=true;hear('chainDrag',-.4,-.7)}
       if(press&&m.chain>.19)soundEvery('woodStrain',1.18,.24);
       if(work(press,2.19,.58)){hear('chainCatch',.34);go('question')}
     }else if(m.phase==='question'){
       // The rings settle. A narrow line of sky and the chain outside
       // remain visible until the rider has decided how to answer.
       m.chain=max(0,m.chain-dt*2.32);
       m.select=m.pan<-.16?1:m.pan>.16?3:2;
       cue('咸丰　还有路吗？',replyText,replyKeys);
       if(m.age>.53){
         m.voice=[1,2,3].find(i=>tap(i))||(tap('fire')||tap('e')?m.select:0);
         if(m.voice){go('answer');hear(m.voice===1?'step':'breath',-.14)}
       }
     }else if(m.phase==='answer'){
       const line=m.voice===2&&m.age<1.14?'……':replies[m.voice-1];
       const wait=m.voice===1?.56:m.voice===3?1.65:2.23;
       cue('顺子　'+line,m.age<wait?'':'按住 D 拨马往东','d向东');
       // Released reins stop the turn. Never put a withdrawn ramrod
       // back or replay a volley when the player reaches again.
       if(held('d')&&m.age>wait){m.held+=dt;m.acted+=dt}
       m.turn=m.progress=clip(m.held/2.39);
       if(m.turn>.024&&!m.rods){hear('ramrods',-.19,-.72);m.rods=true}
       if(m.turn>.32&&held('d'))soundEvery('hoof',.34,.32);
       if(m.turn>=[.456,.612,.731,.866][m.round]){
         hear('enemy',[-.61,.21,-.38,.52][m.round],-.83);
         hear('impact',m.round%2?.66:-.36);
         m.round++
       }
       if(m.turn>=1)finish(m.voice)
     }
   }
   // Denser swaths in the middle, as the hand accelerates.
   const rub=[.073,.207,.318,.408,.491,.572,.664,.771,.914];
   function latch(){
     if(m.phase==='start'){
       go('call');m.z=-10.4;m.ground=context.ride?0:1;
       m.close=0;m.bolt=0;m.stumble=0;m.offer=0;m.beat=0;m.first=true;m.quietTime=0;m.behind=0
     }
     const help=held('e')||held('l')||held('fire')||held('w');
     const push=help||held('d');
     if(!m.silent){
       if(m.phase==='call'){
          cue('枣红跑不动了。','按 N，再吹一次马哨','n吹哨');
          if(tap('n')){hear('whistle',-.44);go('part')}
       }else{
          cue('从这里搀着他进去。','X 道别。随后按住 E 抚马、扶人、合门。松开再按住，推上门闩。','x道别');
          if(m.first&&m.age>.44){m.first=false;hear('horseBreath',-.47)}
          if(tap('x')&&m.age>.43){
            m.silent=true;cue('','');if(context.ride){hear('leather');go('alight')}else go('muzzle')
          }
       }
       return
     }
     m.quietTime+=dt;cue('','');
     if(m.quietTime>m.beat&&m.phase!=='muzzle'&&m.phase!=='listen'){
       hear('breath',.13,.6);
       m.beat=m.quietTime+(m.z<-7?3.41:m.z<-3?2.18:1.21)
     }
     // The footsteps on the far side continue when the two of them
     // stop. No misplaced walking sound from Shunzi when the player rests.
     if(m.z>-7.2&&m.quietTime>m.behind&&m.phase!=='listen'){
       const near=clip((m.z+7.2)/6);
       hear('following',-.22-.37*near,.92-.66*near);
       m.behind=m.quietTime+1.13-.62*near+.083*sin(3.1*m.quietTime)+.052*sin(8*m.quietTime)
     }
     const walk=(to,speed)=>{
       if(!help)return false;
       m.acted+=dt;
       const d=min(speed*dt,to-m.z);
       m.z+=d;foot(d);
       return m.z>=to-.00001
     };
     if(m.phase==='alight'){
       m.ground=clip(m.age/2.88);
       if(m.age>=1.03&&m.age-dt<1.03)hear('step',.41);
       if(m.age>=2.31&&m.age-dt<2.31)hear('step',.13);
       if(m.ground===1)go('muzzle')
     }else if(m.phase==='muzzle'){
       if(easeForward(help,2.71))go('guide');
       else if(m.progress>.28&&!m.nuzzle){m.nuzzle=true;hear('horseBreath',-.28)}
     }else if(m.phase==='guide'){
       if(walk(-5.86,.79)){hear('step');go('kneel')}
     }else if(m.phase==='kneel'){
       m.stumble=clip(m.age/.94);m.offer=clip((m.age-.43)/1.3);
       if(easeForward(help&&m.age>1.85,2.98)){m.stumble=0;go('lift')}
       else m.stumble*=1-m.progress
     }else if(m.phase==='lift'){
       m.offer=max(0,m.offer-dt*.68);
       if(walk(-1.24,.714)){hear('step',.45);go('door')}
     }else if(m.phase==='door'){
       if(push){
         const before=m.close;
         m.close=clip(m.close+dt*.286);m.acted+=dt;
         if(before<.14&&m.close>=.14)hear('hinge',-.44);
         if(before<.61&&m.close>=.61)hear('hinge',.44)
       }
       if(m.close>=1){hear('impact');go('bolt')}
     }else if(m.phase==='bolt'){
       if(!push)m.free+=dt;
       if(m.free>.04&&push){
         const before=m.bolt;
         m.bolt=clip(m.bolt+dt*.431);m.acted+=dt;
         for(const at of rub)if(before<at&&m.bolt>=at)hear('gateSlide',.46-.89*at*at*(3-2*at));
       }
       if(m.bolt>=1){hear('gateStop',-.12);go('listen')}
     }else if(m.phase==='listen'){
       if(m.age>=.298&&m.age-dt<.298)hear('beyondDoor',-.19,-.44);
       if(m.age>2.02)finish()
     }
   }
   function teacup(){
     if(m.phase==='start'){go('reach');m.touch=0}
     if(m.phase==='reach'){
       cue('盏下压着一张湿帖。','按住 E，伸手去摸','e伸手');
       const grip=work(held('e'),2.4,1.15);m.touch=m.progress;
       if(m.touch>.86&&!m.clink){m.clink=true;hear('lid',.24)}
       if(m.touch<.5)m.clink=false;
       if(grip)go('sting')
     }else if(m.phase==='sting'){
       if(!m.command&&m.age>.373){m.command=true;hear('command',-.23,-.46)}
       if(!m.struck&&m.age>=1.254){m.struck=true;hear('slap',-.36);hear('sting')}
       cue(m.age<1.39?'咸丰　掌嘴。':'顺子　奴才谢万岁爷赏。','松开 E，收回手','e松手');
       if(!held('e')&&m.age>2.46)go('paper')
     }else{
       cue('温的。','按住 D 把茶盏挪开，取出湿帖','d挪开');
       if(work(held('d'),1.92,.18)){hear('lid',.68);finish()}
     }
   }
   function draft(){
     if(m.phase==='start'){
       go('hull');m.select=m.checked=0;m.count=-1;m.alreadyRang=!!context.rung;
       m.report=-10;m.answerAt=-10;m.paddle=false
     }
     // One distant report moves the pole and startles the man. A second
     // look after a wrong count is free. No shot comes out of our barrel.
     if(m.phase==='hull'){
       if(tap('d')||tap('a')){
         m.select=1-m.select;m.held=m.progress=0;m.last=-1;m.answerAt=-10
       }
       const again=m.age<m.last,first=m.time-m.answerAt<1.85;
       const seen=m.checked&(1<<m.select);
       const line=again?'再看船舷。枪一响，有人低头吗？':
         first?(m.count?'舢板上一人。御舟呢？':'御舟是空的。再看那只小船。'):
         m.select?'小舢板低了一边。':'水痕贴着御舟的船底。';
       cue(line,seen?'这只数过了　·　A / D 换船':'A / D 换船　·　按住 F 数人',seen?'a看左 d看右':'a看左 d看右 f数人');
       if(!seen){
         const focus=work(held('f'),1.28,.96);
         if(m.select&&m.progress>.29&&m.time-m.report>3.5){
           m.report=m.time;hear('enemy',-.71,-.8)
         }
         if(focus)go('people')
       }
     }else if(m.phase==='people'){
       cue((m.select?'舢板':'御舟')+'里有几个人？','1　空船　　2　一人　　3　两人','1空船 2一人 3两人');
       const answer=[1,2,3].find(k=>tap(k));
       if(!answer)return;
       if(answer-1!==m.select){m.failures++;go('hull');m.last=3;return}
       m.count=m.select;m.checked|=1<<m.select;m.answerAt=m.time;
       if(m.checked===3){
         go(m.alreadyRang?'landing':'bell');m.last=-1;cue('','')
       }else{m.select=1-m.select;go('hull');m.last=-1}
     }else if(m.phase==='bell'){
       cue('只有小舢板上，有个人弯下了腰。','按住 E 拉钟绳，招船工靠岸','e拉绳');
       m.handHint='长按「拉绳」，招船工靠岸';
       if(work(held('e'),1.47,.6)){hear('bell',-.37);go('landing');cue('','')}
     }else{
       // Both approaches get the same visual reply. Hide stale questions
       // and the bell control throughout it, including on a touch device.
       cue('','');
       if(!m.paddle&&m.age>.37){m.paddle=true;hear('oar',.36)}
       if(m.age>2.38)finish()
     }
   }
   function cane(){
     if(m.phase==='start'){go('mud');m.select=0;m.marks=[2,0,1];m.chain=0}
     if(m.phase==='mud'){
       const change=+tap('d')-tap('a');
       if(change){
         m.select=(m.select+3+change)%3;
         m.held=m.progress=0;m.wrong=false
       }
       if(m.wrong){
         cue('钉靴留下的是一排眼，不是这一处。','A / D 换一行看','a左 d右');return
       }
       cue(m.chain===0?'泥面还没干。':'脚窝边，隔几步又是一个。',
         'A / D 细看　·　按住 F 循着杖眼走','a左 d右 f辨印');
       if(work(held('f'),1.26,.88)){
         if(m.select!==m.marks[m.chain]){
           hear('step',0);m.failures++;m.wrong=true;m.held=m.progress=0
         }else{
           hear('porcelain',(m.select-1)*.67);m.chain++;go('trail')
         }
       }
     }else{
       cue(m.chain===3?'鱼池边，印子断了。':'鞋印浅。杖眼却很深。','按住 W 跟过去','w跟随');
       if(easeForward(held('w'),2.06)){
         if(m.chain===3)finish();
         else go('mud',m.chain)
       }else if(held('w'))foot(.94*dt)
     }
   }
   function lantern(){
     if(m.phase==='start'){
       go('watch');m.seen=0;m.lit=2;m.recognised=!!context.solved;m.faded=-1;
       m.march=0;m.boots=[0,-2.66];m.duck=0;m.drop=-5;m.faltered=false
     }
     if(m.phase==='watch'){
       m.x=clip(m.x+lr()*dt*1.33,-.90,.90);
       if(m.x<-.57)m.seen|=1;if(m.x>.57)m.seen|=2;
       // One clear side view suffices. A player who saw the horsehair
       // through the sights can call it straight away, without moving.
       const canPick=m.recognised||m.seen;
       cue(m.age<m.last?'穗子底下没有光。':m.recognised?'马尾剪的白穗，我认得。':'人挪了，哪盏灯还对着自己的影子？',
         canPick?'1 / 2 / 3 从左往右认灯　·　A / D 换个角度':'按住 A 或 D 沿池边走几步',
         canPick?'a左 d右 1左灯 2中灯 3右灯':'a左 d右');
       if(!canPick)return;
       const n=[1,2,3].find(j=>tap(j));
       if(!n)return;
       if(n-1!==m.lit){
         m.failures++;m.last=m.age+1.52;m.faded=n-1;hear('oar',n-2);return
       }
       hear('bell',.57);go('under');m.pan=m.tilt=0
     }else{
       if(!m.hiding){
         cue('桥上有人。','H 缩进桥下　·　按住屏息','h屏息');
         if(!held('h')&&!tap('h'))return;
         m.hiding=m.time;hear('lap',-.26)
       }
       // The column keeps moving on its own. A breath when a guard
       // is directly overhead makes him stop once to listen.
       const hold=held('h');
       m.duck=clip(m.duck+(hold?1:-1)*dt*2.55);
       if(!hold&&!m.faltered&&m.march>1.6&&m.march<6.2){
         m.faltered=true;m.stops=m.boots.map(Math.ceil);hear('breath')
       }
       // Finish each stride before the two men pause, then resume
       // their original cadence. Sound follows actual heel contact.
       m.march+=dt/.435;
       for(let i=0;i<2;i++){
         const beat=m.march-(i?2.66:0),before=Math.floor(m.boots[i]);
         const rest=m.faltered?clip(beat-m.stops[i],0,2.12):0;
         m.boots[i]=beat-rest;
         const step=Math.floor(m.boots[i]);
         if(step<0||step>7||before>=step)continue;
         hear('plank',(step-3.5)*.27);
         if(step===3){m.drop=m.time;hear('drip',.19)}
       }
       const paused=m.faltered&&m.boots[0]===m.stops[0];
       cue(paused?'……':'',!hold&&!m.faltered&&m.march<6.2?'按住 H 屏息':'','h屏息');
       if(m.boots[1]>=7.90){if(hold)hear('breath');finish()}
     }
   }
   function heel(){
     if(m.phase==='start'){
       m.targets=[[-.78,2.54],[.78,6.44]];m.hoof=context.solved?2:0;
       go(m.hoof===2?'nail':'prints')
     }
     if(m.phase==='prints'){
       const [x,z]=m.targets[m.hoof],fast=held('run');
       const forward=ud(),stray=lr();
       m.x=clip(m.x+stray*dt*.79,-1.26,1.26);
       m.z=clip(m.z+forward*dt*(fast?2.26:.71),m.hoof?3.42:0,z+.65);
       if(forward||stray){m.acted+=dt;foot(dt*(fast?2:.69))}
       m.select=abs(m.x-x)<.251&&abs(z-m.z)<.261;
       cue(m.last>m.age?'慢些，左前掌少一颗钉。':(m.mounted?'收缰。':'牵住枣红。')+'找少一颗钉的朱砂印。','W / S 进退　 A / D 调蹄位　·　踏中两处','a左 w进 s退 d右');
       if(m.select&&!fast&&forward>=0){
         hear('step',x);m.hoof++;
         if(m.hoof===2)go('nail');
         else m.z=3.42
       }else if(m.z>=z+.62||fast&&m.select){
          m.failures++;m.last=m.age+2.11;m.z=z-1.24;hear('snort',-.38)
       }
     }else{
       cue('两处的缺口都斜向外。','按住 F，摸一摸旧掌留下的红','f摸印');
       if(work(held('f'),2.03,1.16))finish()
     }
   }
   function mirror(){
     if(m.phase==='start'){go('raise');m.reflect=-1.26;m.face=false}
     if(m.phase==='raise'){
       cue('一扇门上是湿漆，一扇门上是印子。','按住 F 举起铜镜','f举镜');
       if(work(held('f'),1.64,.96))go('tilt')
     }else if(m.phase==='tilt'){
       m.reflect=clip(m.reflect+lr()*dt*.76+aimX*.0032,-1.36,1.36);
       const fit=abs(m.reflect-.16)<.137;
       cue(fit?'两截红线接上了。':'转动铜镜，让两边的漆印接成一笔。','A / D 调角度　·　对齐后按住 E','a向左 d向右 e比对');
       if(work(held('e')&&fit,1.34,.73)){hear('ready');go('way')}
     }else{
       cue(m.age<m.last?'那队人就是往那边追的。':'镜里的箭头，才是原来的。','A 向西　 D 向东','a西 d东');
       if(tap('a')){m.last=m.age+2.4;m.failures++}
       if(tap('d'))finish()
     }
   }
   function twelve(){
     if(m.phase==='start'){
       go('breach');m.steps=0;m.count=0;m.cycle=0;m.pace=0;
       m.shutter=!!context.shutter;m.withMe=false;m.rise=0;m.crossed=0
     }
     if(m.shutter){
       // The rider already forced the gun back. He can take the courier
       // with him, pass the opening on his own or stop beside the wall.
       m.low=held('c');m.foe=false;
       if(!m.withMe&&(tap('e')||held('e'))){
          m.withMe=true;m.chosenAt=m.age;hear('linen',.42)
       }
       const rise=m.withMe?min(1,(m.age-m.chosenAt)/.49):0;
       m.rise=rise*rise*(3-2*rise);
       if(held('w')){
          m.acted+=dt;m.z=min(12,m.z+dt*(m.low?1.24:2.13));
          if(Math.floor(m.z)>m.steps){m.steps=Math.floor(m.z);hear('step',-.48)}
       }
       m.progress=m.z/12;
       if(m.withMe){
          m.crossed=min(8.14,m.crossed+dt*m.rise*2.81);
          cue(m.rise<1?'顺子　嘘。听。':'传事人　八、九……十！这回能数到十了。',
            'W 一起过去　·　'+m.steps+' / 十二步','w走 c伏低')
       }else{
          cue('传事人数到八，等了好一会儿。木板还合着。',
            'W 走过矮墙　·　E 招呼他　·　'+m.steps+' / 十二步','w走 e招手 c伏低')
       }
       if(m.z>=12&&(!m.withMe||m.crossed>=8.14))finish(m.withMe?3:2);
       else if(m.z>=12)cue('顺子　就在这儿，跟过来。','他在过最后几步。')
       return
     }
     const count=1+Math.floor(m.age%4.32/.48);
     if(m.count!==count){
       m.count=count;
       if(count<9)hear('step',.32);
       else{
         hear('enemy',.82);
         if(!held('c')&&m.steps%4!==0){
           m.steps-=m.steps%4;m.z=m.steps;m.failures++;m.last=m.age+1.2;hear('pass',-.92)
         }
       }
     }
     m.low=held('c');m.foe=count>=8;
     if(held('w')&&!m.low&&count<9){
       m.acted+=dt;m.z=min(12,m.z+dt*1.37);
       if(Math.floor(m.z)>m.steps){m.steps=Math.floor(m.z);hear('step',-.48)}
     }else if(m.low)m.acted+=dt;
     m.progress=m.z/12;
     cue(m.age<m.last?'铅子啃在墙上。':('传事人　'+'一二三四五六七八九'[m.count-1]+'……　'+m.steps+' / 十二步'),
       m.foe?'第九下有枪声　·　按住 C 低头':'W 趁装填快走　·　数到八就低头','w走 c伏低');
     if(m.z>=12)finish()
   }
   function knock(){
     if(m.phase==='start'){
       go('ear');m.direction=-.77;m.strikes=0;m.hit=0;m.listen=0;
       m.tide=.54;m.lap=1.46;m.swash=0;m.sounded=-2
     }
     // The pole still strikes if he opens his eyes. Only knocks he
     // actually hears square on, with his eyes shut, count towards two.
     m.tide+=dt;m.swash-=dt;
     if(m.phase==='ear'){
       m.dark=held('f');
       if(m.dark){
         m.acted+=dt;m.listen+=dt;
         m.direction=clip(m.direction+lr()*dt*.72+aimX*.004,-1,1)
       }
     }
     const d=.56-m.direction,near=abs(d)<.166;
     m.aligned=near;
     const pan=near?d*.74:clip(d*1.23,-1,1);
     if(m.swash<=0){
       // Light wash pans as the head turns between contacts.
       const swell=.5+.5*cos(6.283*m.tide/m.lap+.99);
       m.swash+=.375-.196*swell;hear('wash',pan*(m.dark?.87:.48))
     }
     if(m.tide>=m.lap){
       m.tide-=m.lap;m.lap=++m.strikes%2?1.61:1.38;
       hear(m.phase==='ear'||m.done?'bamboo':'reed',m.done?.12:pan);
       if(m.dark&&near){m.hit++;m.sounded=m.time}
     }
     if(m.phase==='ear'){
       m.progress=m.hit/2;
       const tail=m.time-m.sounded<.63;
       cue(!m.dark?'还有一声响，在火捻底下。':!m.strikes?'水涨了……':
         near?(tail?'笃。就在脚下。':m.hit?'别动。再听一声。':'就在脚下，等它再响。'):
         d>0?'右耳近些。':'左耳近些。',
         m.dark?'按住 F，A / D 转头　·　正对声音听两下':'按住 F 闭眼听桥下的声音','f闭眼 a左 d右');
       if(m.hit>=2){m.dark=false;go('cut')}
     }else if(m.phase==='cut'){
       cue(context.jar===3?'传事人　缸砸了。这根我替你掐着，剪！':
           context.jar===2?'蓝缸底下一道灭了。水口还剩这一根。':'杖头卡在水口，顺着缆绳摸到了捻子。','松开 F，按住 E 剪断火捻','e剪断');
       const before=m.progress;
       if(work(held('e')&&!held('f'),1.68,1.08)){
         hear('nippers',.09);go('drop');cue('','')
       }else if(before<.32&&m.progress>=.32)hear('hinge',.17)
     }else if(m.phase==='drop'){
       if(m.age>=.31&&!m.plunged){m.plunged=true;hear('douse',-.14)}
       if(m.age>=.82)finish(context.jar||1)
     }
   }
   // The bearer walks the full landing, plants his feet at each end,
   // then turns to take the return path. A splash interrupts one circuit.
   function patrolLamp(){
     if(!m.cast&&tap('f')){
       const side=sin((m.age+.485)*.98+1.18)<0?-1:1;
       m.cast={side,at:m.age,z:m.z,low:m.low,age:0};
       m.acted+=dt;hear('swing',side*.45)
     }
     const cast=m.cast;
     let a=m.age*.98+1.18,now;
     if(cast){
       cast.age=m.age-cast.at;
       now=cast.age-.485;
       if(now>=0&&!cast.heard){
         cast.heard=true;cast.start=m.light;cast.face=m.facing;
         cast.walk=Math.max(.15,Math.abs(cast.side-cast.start)*1.91);
         cast.reach=.47+cast.walk;
         cast.returnAt=cast.reach+(m.shard?9.6:7.8);
         hear('splash',cast.side*.87)
       }
     }
     m.search=0;
     if(cast?.heard){
       if(now<cast.returnAt){
         const ease=t=>{const u=clip(t);return u*u*(3-2*u)};
         const approach=ease((now-.47)/cast.walk);
         m.light=cast.start+(cast.side-cast.start)*approach;
         const turn=cast.side*clip(cast.walk/.34);
         const bend=ease((now-cast.reach)/.5);
         m.facing=(cast.face+(turn-cast.face)*ease(now/.47))*(1-bend);
         m.search=bend*ease((cast.returnAt-now)/.62);
         m.threat=abs(m.light)<.436;m.sweeping=false;
         return
       }
       // Rejoin the regular beat at the very end where he stopped.
       a=cast.side*PI/2+(now-cast.returnAt)*.98
     }
     m.light=clip(sin(a)/.95,-1,1);
     m.facing=clip(cos(a)/.31,-1,1);
     m.threat=abs(m.light)<.436;
     const coming=m.light*m.facing<0&&abs(m.light)<.785;
     if(coming&&!m.sweeping)hear('scrape',m.light,-.43);
     m.sweeping=coming
   }
   function reeds(){
     if(m.phase==='start'){
       go('rushes');Object.assign(m,{z:0,light:1,facing:1,low:0,exposed:0,miss:false,
         shard:context.shard,tension:0})
     }
     if(m.phase==='rushes'){
       m.low=held('h')||held('c');
       patrolLamp();
       if(held('w')&&!m.low&&!m.threat&&m.age>m.last){
         m.acted+=dt;m.z=min(8.32,m.z+dt*1.27);foot(dt*.86)
       }
       if(!m.threat)m.miss=false;
       m.exposed=m.threat&&!m.low&&m.z>.19?m.exposed+dt:0;
       if(m.exposed>.33&&!m.miss){
         m.miss=true;m.last=m.age+.64;m.failures++;
         m.z=max(0,m.z-.63);hear('scrape',m.light,-.62)
       }
       m.progress=m.z/8.32;
       const warning=m.sweeping||m.threat||m.age<m.last;
       const line=m.age<m.last?'灯停了，别晃芦苇。':
          m.search>.3?'他在照水。':m.cast?.heard&&m.cast.age<1.42?
          (m.cast.side<0?'左边，水响了。':'右边，水响了。'):
          m.z<1.66?(m.shard?'袖口里还有一片蓝瓷。':'药囊挂在舷边。'):'';
       const item=m.shard?'掷蓝瓷':'投石';
       const hint=warning?(m.low?'藏稳，等他走开':'按住 H 藏身'):
           m.low?'松开 H，按住 W 走':'按住 W 贴苇根走';
       cue(line,hint+(m.cast?'':'　·　F '+item),m.cast?'h藏身 w走':'h藏身 w走 f'+item);
       if(m.z>=8.32&&!m.threat)go('knot')
     }else{
       const tug=held('d')&&!held('a');
       if(tug&&!m.tension)hear('clasp',.3);
       m.tension=clip(m.tension+dt*(tug?2.7:-3.9));
       cue(tug?'这头越拽越紧。':'缆绳里绕着一根细弦。',m.tension?'换左边的绳头　·　按住 A':'看哪头松，按住 A 往左拉，或 D 往右拉','a左绳 d右绳');
       if(work(held('a'),1.61,.16)){hear('oar',-.41);finish(m.cast?.heard?(m.shard?3:2):1)}
     }
   }
   function medicine(){
     if(m.phase==='start'){
       go('balance');m.water=1;m.lean=0;m.velocity=0;m.flags=0;m.splashed=0;m.drop=0
     }
     if(m.phase==='balance'){
       const low=held('c'),blue=m.z>2.86&&m.z<4.38||m.z>7.48&&m.z<8.93;
       const walk=held('w')?held('run')?1.98:low?.49:.87:0;
       m.low=low;m.blue=blue;
       // A damped free surface. A cross-slope and footfalls move the rim,
       // the player counterbalances or stops until the liquid settles.
       const incline=.56*sin(.834*m.z)+.11*sin(m.pace*7.8);
       const lean=(walk?(low?.64:1)*incline+.052*sin(m.age*11):0)+lr()*.49;
       m.velocity+=dt*(15.1*(lean-m.lean)-4.34*m.velocity);
       m.lean=clip(m.lean+dt*m.velocity,-.92,.92);
       const spill=max(0,abs(m.lean)-.337)*.72+(blue&&!low&&walk?.28:0);
       m.water=max(0,m.water-dt*spill);m.drop=max(0,m.drop-dt);
       if(spill>.028&&m.drop<=0){m.splashed++;m.drop=.53;hear('oar',m.lean)}
       if(walk){
         m.z=min(10.45,m.z+dt*walk);m.acted+=dt;foot(dt*walk);
         if(blue&&low)m.flags|=m.z<6?1:2
       }
       m.progress=m.water;
       cue(m.age<m.last?'药洒了，回泉眼再舀一碗。':m.water>.8?'缺口总朝外。':m.water>.44?'碗沿洇湿了。':'只剩碗底一点。',
         blue?'蓝旗　·　按住 C 伏身过弯':abs(m.lean)>.23?(m.lean<0?'D 托起左边':'A 托起右边')+'　·　停步也能稳住':'W 端碗走　·　A / D 稳住碗沿',
         'w走 a左 d右 c低头');
       if(m.water<.035){
          m.water=1;m.z=m.flags=m.velocity=m.lean=0;m.failures++;m.last=m.age+2.09
       }else if(m.z>=10.45)go('officer')
     }else{
       cue('刀鞘碰到了石壁。武官低着头。','按住 E 把碗搁在路边','e放下');
       if(work(held('e'),2.29,.87))finish(m.water>.64&&m.flags===3?1:2)
     }
   }
   function courser(){
     if(m.phase==='start'){
       go('approach');
       // The same favour travels with the normal checkpoint up to the
       // east ridge. Standing still lets a horse we helped do the walking.
       m.knows=!!context.knowsCourser;
       m.fear=m.knows?.23:.77;m.range=m.knows?1.51:6.8;
       m.toWalk=m.knows?2.47:0;m.stride=m.still=m.nod=m.duck=m.hooves=0
     }
     const low=m.phase==='approach'&&held('c');
     m.low=low;
     m.duck+=clip((low||m.phase==='bit'?1:0)-m.duck,-dt*2.04,dt*2.4);
     if(m.phase==='approach'){
       const forward=ud(),running=held('run')&&forward>0;
       // A misplaced shot or a sprint startles her, never the camera.
       if((tap('fire')||running&&m.range+m.toWalk<5.51)&&m.age>=m.last){
         hear('neigh',.39);m.fear=1;m.still=0;m.failures++;m.last=m.age+1.34
       }
       const alert=m.age<m.last,back=forward<0,before=m.range;
       if(back||!alert&&forward>0){
         m.range=clip(m.range-forward*(low?1.04:1.76)*dt,1.51,8.12);
         if(m.range!==before){foot(abs(before-m.range));m.acted+=dt}
       }
       const moved=m.range!==before;
       const invite=m.knows&&!alert&&!back&&m.age>.53;
       const want=invite?min(1.46,Math.sqrt(4.3*m.toWalk)):0;
       m.stride+=clip(want-m.stride,-dt*4.8,dt*2.26);
       const cover=min(m.toWalk,m.stride*dt);
       if(cover>0){
          m.toWalk-=cover;m.hooves+=cover;
          if(m.hooves>.412){m.hooves-=.412;hear('hoof',.21)}
          if(m.toWalk<.0005)m.toWalk=m.stride=0
       }
       if(!alert){
         const calm=low?.54:moved?.105:.35;
         m.fear=clip(m.fear-dt*calm)
       }
       const close=!m.toWalk&&m.range<1.79;
       m.still=close&&!alert&&!moved?m.still+dt:0;
       const need=m.knows?.92:low?1.23:1.89;
       m.progress=clip(min(m.still/need,(1-m.fear)/.83));
       m.nod=clip(m.nod+dt*(alert?-3.6:close?1.3:-1.68));
       const line=alert?'它往后一缩。':close?'它把嘴边那块破皮给你看。':
         m.toWalk&&m.knows?'白马朝你走过来了。':'黄褥子破了。鞍上没人。';
       const hint=alert?'松开手，等它放下头':close?'站一会儿，等它低头':
         m.toWalk&&m.range<1.79?'站着等它，也可以按 S 退开':
         '按 W 走近，别跑。按住 C 蹲下也行';
       cue(line,hint,'c蹲下 w靠近 s退开');
       if(m.progress>=1){go('bit');hear('snort',.23)}
     }else if(m.phase==='bit'){
       cue('嚼铁上也沾着血。','按住 E 解开衔铁','e解铁');
       if(work(held('e'),2.13,.31)){hear('cancelReload');go('shoulder')}
     }else{
       cue('它的头很重。','松手，等它自己抬起来','e松手');
       if(work(!held('e'),2.96,.17))finish()
     }
   }
   function porter(){
     if(m.phase==='start'){
       go('shoulderBox');m.vouched=!!context.helped;m.followed=!!context.seen;
       m.low=false;m.mask=m.exposure=m.scan=m.gap=m.waited=0;
       m.signal=false;m.friend=false;m.stopped=false;
       m.light=0;m.knock=false
     }
     if(m.phase==='shoulderBox'){
       cue('箱子里还剩一架打坏的钟。','按住 E，把箱子扛到肩上','e扛箱');
       if(work(held('e'),1.61,.32)){go('file');hear('clasp',-.57)}
     }else if(m.phase==='file'){
       const walk=held('w'),run=held('run'),raised=held('a');
       const move=dt*(run?1.62:raised?.91:1.09);
       m.low=held('f')||raised||m.tilt>.265;
       m.mask=clip(m.mask+(raised?dt*2.9:-dt*2.62));
       // The man ahead puts his palm up, stops, then waits for us.
       // A bump sounds the broken clock, but never rewinds the file.
       if(!m.stopped&&m.z>=2.61&&!m.signal){
         m.signal=true;hear('bamboo',.67)
       }
       if(m.signal&&!m.stopped){
         if(!walk&&m.z>=2.6)m.waited+=dt;
         else if(walk)m.waited=0;
         if(walk&&m.z>=3.59&&!m.knock){
           m.knock=true;m.hitAt=m.time;m.failures++;hear('clasp',-.63);hear('block',.68)
         }
         if(m.waited>=(m.knock?.72:.42)){
           m.stopped=true;m.signal=false;m.scan=0;
           if(m.vouched)hear('step',.58)
         }
       }
       const gate=m.stopped&&m.z<7.37;
       if(gate){
         m.scan+=dt;
         if(m.vouched&&tap('e')&&!m.friend){
           m.friend=true;m.gap=0;hear('rustle',.61)
         }
       }
       // The light sweeps across our chest, then follows the next load.
       // The tilt has a physical cost in speed, not a countdown to failure.
       const glance=m.stopped&&(m.z<6.52&&m.scan%7<(m.followed||m.knock?3.16:2.43));
       const bright=gate&&!m.friend&&glance;
       m.light=clip(m.light+dt*(m.signal||bright?2.3:-2));
       const close=m.z>3.81&&m.z<6.74;
       // Let the lantern finish its turn before inviting the player through.
       const watching=bright||!m.friend&&m.light>.16;
       const shown=close&&m.light>.39&&m.mask<.42&&!m.friend;
       const seen=walk&&(run||m.stopped&&close&&(!m.low||shown));
       m.exposure=clip(m.exposure+dt*(seen?1.06:-1.61));
       if(m.exposure>=1&&!m.check){
         m.check=true;m.knock=true;m.hitAt=m.time;m.failures++;hear('block',.75)
       }
       if(m.check&&m.exposure<.12&&!walk)m.check=false;
       const blocked=m.signal&&m.z>=3.59||m.check;
       m.walking=walk&&!blocked;
       if(m.walking){
         const step=min(move,(m.stopped?11.73:3.6)-m.z);
         m.z=min(11.73,m.z+step);foot(step);m.acted+=dt
       }
       if(m.stopped)m.gap=clip(m.gap+dt*(m.walking?.39:1.12));
       m.progress=clip(m.z/11.73);
       let voice='',hint='',touch='';
       if(m.signal||m.check){
         voice=m.check?'看守　你，站住。':m.knock?'坏钟响了一声。前头的脚夫回了头。':'前头的脚夫把手扬了起来。';
         hint=m.check?'松开 W 站稳，别往前挤':'松开 W，跟他一块停下'
       }else if(!m.stopped){
         voice='跟着前面那双靴子。';hint='W 慢走　·　前面抬手就停'
       }else if(gate){
         voice=m.friend?'脚夫　方才推车的，跟我一道。':m.vouched&&m.scan<3?'脚夫　兄弟，车是咱俩推的。':
           watching?m.followed?'看守　刚才谁在门口？':'看守　下一个，抬起头来。':'灯照向后头了。';
         [hint,touch]=run?['松开加速，钟要响了','松开加速，钟要响了']:
           raised&&m.mask>.42?['抬箱避灯，按住 A 和 W 走','抬箱避灯，按住「挡脸」和「慢走」']:
           m.friend?['F 低头，W 跟上他','按住「低头」和「慢走」跟上他']:
           m.vouched&&m.scan<3?['E 请脚夫搭话　·　或等灯移开','点「搭话」　·　或等灯移开']:
           watching?['等灯移开，或 A 抬箱挡脸，W 走','等灯移开，或按住「挡脸」和「慢走」']:
           ['趁灯移开，F 低头，W 走','趁灯移开，按住「低头」和「慢走」']
       }else{
         voice='看守落到身后了。';hint='W 跟到卸货台'
       }
       cue(voice,hint,m.vouched&&!m.friend&&gate?'w慢走 f低头 a挡脸 e搭话':'w慢走 f低头 a挡脸');
       m.handHint=touch;
       if(m.z>=11.73&&!m.check&&!run){go('setDown');m.walking=false}
     }else{
       cue('箱底的钟摆还在晃。','按住 S 放下箱子','s放下');
       if(work(held('s'),1.12,.12))finish(m.friend?3:m.knock?2:1)
     }
   }
   function murmur(){
     if(m.phase==='start'){
       go('listen');m.turn=-.47;m.words='';m.fragment=0;m.near=m.stay=m.seek=m.pause=0;
       m.speaking=false;m.lip=m.utter=m.missed=m.settled=0
     }
     if(m.phase==='listen'){
       // One man, one slipping hand. Follow his head only when it sinks.
       const second=m.fragment>=2;
       m.sink=second?clip(m.sink+dt*1.33):0;
       m.close=held('f');
       m.near=clip(m.near+dt*(m.close?1.67:-1.89));
       const last=m.turn;
       m.turn=clip(last+dt*lr()*(m.speaking?.46:.78)+aimX*.0024,-1,1);
       const d=.34-.72*m.sink-m.turn,aligned=abs(d)<.186;
       m.drift=clip(d*1.56,-1,1);
       m.audible=(.05+.95*m.near)*clip(1.16-abs(d)*1.5,.13,1);
       m.seek=m.close&&!aligned?m.seek+dt:0;
       m.pause=max(0,m.pause-dt);
       if(!m.speaking){
         // A gap after each exhalation. Changes of direction or letting go
         // never erase a complete part of what has already been heard.
         const listening=m.close&&aligned&&m.near>.76&&!m.pause&&abs(m.turn-last)<.19*dt;
         m.stay=listening?m.stay+dt:0;
         if(m.stay>.24){
           m.speaking=true;m.stay=m.utter=0;m.settled++;
           pulse=m.age
         }
       }
       let voice=m.words||'他抬了抬手。',hint='';
       if(m.speaking){
         const index=m.fragment;
         const dur=[1.314,.919,1.393,1.588][index];
         m.utter+=dt;m.acted+=dt;
         const phase=m.utter/dur;
         m.lip=clip(1-phase*phase)*(.26+.19*sin(phase*PI*[6,4,6,8][index]));
         if(!m.close||abs(d)>.39){
           m.missed++;m.pause=.39;m.utter=m.lip=0;m.speaking=false
         }else if(m.utter>=dur){
           m.words+=['末一拨……','侍卫……','西洋楼……','跑出来的。'][index];
           m.fragment++;m.pause=.64;m.utter=m.lip=0;m.speaking=false;
           if(m.fragment===4){go('hush');m.drift=0}
         }
       }
       if(m.words||m.speaking)voice=m.words;
       if(!m.close)hint=m.missed?'按住 F，再听这一句':'按住 F，俯身听他说话';
       else if(m.speaking||m.pause>0)hint='';
       else if(aligned)hint='稳在这里';
       else if(m.seek>1.91||context.sign||lr()*d<0)hint=d>0?'往右一点　·　D':'往左一点　·　A';
       else hint='A / D 侧耳，听他的气息';
       cue(voice,hint,'a向左 f贴耳 d向右');
       if(!m.close)m.handHint=m.missed?'长按「贴耳」再听这一句':'长按「贴耳」，俯身听他说话';
       else if(hint.startsWith('A / D'))m.handHint='向左或向右，听气息';
       if(m.phase==='listen')return
     }
     m.close=!m.loose&&held('f');m.near=clip(m.near+dt*(m.close?1.67:-1.26));
     if(!m.close&&!m.loose){m.loose=true;hear('rustle',-.34)}
     if(m.loose){
       m.free+=dt;
       if(!m.broken&&m.free>.65){hear('teabreak',.83,-.57);m.broken=true}
       cue(m.words,context.sign&&m.broken?'右边，远处有只茶盏摔碎了。':'');
       if(m.free>1.66)finish()
     }else cue(m.words,'松开 F，慢慢抬起头来','f贴耳')
   }
   function flank(){
     if(m.phase==='start'){
       go('touch');m.side=m.guarded=m.bend=0;m.duck=m.braced=false;m.shotAt=-10;m.clasp=.83
     }
     if(m.phase==='touch'){
       m.clasp=.58+.27*cos(m.age*6.14)-.25*m.progress;
       cue('咸丰　朕抓不住了。','按住 L 把他的手按到腰上','l抓稳');
       const before=m.progress,caught=work(held('l'),2.63,.8);
       if(before<.34&&m.progress>=.34)hear('rustle',.35);
       if(before<.79&&m.progress>=.79)hear('plank',.74);
       if(caught){go('protect');hear('ready',-.87);m.side=-1}
     }else if(m.phase==='protect'){
       m.side=m.part?1:-1;m.duck=!!m.part;
       const low=held('c')||held('e'),arm=held('l')||held('e');
       const covered=arm&&lr()===m.side&&(!m.duck||low);
       // The hands lock when the bar fills. The player can let go,
       // but cannot carry a completed guard over to the opposite side.
       if(!m.braced&&work(covered,.981,.85)){
         m.braced=true;hear('rustle',m.side*.26)
       }
       const moving=m.braced?m.side:lr()*(arm?1:.31);
       m.sway+=(moving-m.sway)*(1-Math.exp(-dt*8.1));
       m.bend+=((low||m.duck&&m.braced?1:0)-m.bend)*(1-Math.exp(-dt*9));
       m.clasp=arm||m.braced?.44:.94;
       cue(m.age<m.last?'险些把他掀下去。':m.duck?'右边！横木太低。':'左边有枪口。',
         m.braced?'':m.duck?'按住 L + D 护住右侧，再按住 C 伏低':'按住 L 和 A，侧身替他挡住左边',
         m.duck?'e护住伏低 d向右':'a向左 l护');
       if(m.age>=2.68+min(m.failures,4)*.69){
         hear('enemy',m.side*.85);
         m.shotAt=m.time;m.shotSide=m.side;m.hitWood=m.braced&&m.duck;
         if(!m.braced){
           m.failures++;m.age=m.held=m.progress=0;m.last=1.3
         }else{
           m.guarded++;m.last=0;m.braced=false;
           if(m.part){go('blocked');m.side=0;hear('plank',.55)}
           else{go('protect',1);m.side=1;hear('ready',.85)}
         }
       }
     }else{
       m.sway*=Math.exp(-dt*4);
       m.bend*=Math.exp(-dt*2.7);
       cue('桥被封了。','按住 S + D，掉头往宫门','s勒住 d向右');
       if(work(held('s')&&lr()>0,2.27,.63))finish(m.failures?2:1);
       if(held('s')&&lr()>0)soundEvery('plank',.43,.22*sin(16*m.progress))
     }
   }
   function folio(){
     if(m.phase==='start'){go('fly');m.reach=0;m.turn=0;m.pierced=false}
     if(m.phase==='fly'){
       cue('咸丰　这是……','按住 F 看他靴上的两个字','f看纸');
       if(work(held('f'),2.22,.5)){go('snatch');hear('ready',.81)}
     }else if(m.phase==='snatch'){
       m.reach=clip(m.age*.78);
       m.turn=clip(m.turn+dt*(held('s')&&lr()<0?1.18:-.71));
       if(m.turn)m.acted+=dt;
       cue(m.age<m.last?'那颗铅子钉进了门框。':'别弯腰！','按住 S 勒缰，同时按 A 拨马向左','s勒马 a向左');
       if(m.age>2.22+min(4,m.failures)*.71){
         hear('enemy',.91,-.17);
         if(m.turn<.99){m.failures++;m.age=m.turn=0;m.last=1.24;m.reach=0}
         else{go('turn');m.pierced=true;hear('impact',-.23)}
       }
     }else{
       m.reach=1-m.progress;
       cue('纸落下去了。','按住 L 把他扶正','l扶稳');
       if(work(held('l'),2.45,.6))finish(m.failures?2:1)
     }
   }
   function hem(){
     if(m.phase==='start'){go('threads');m.changed=false;m.spent=false;m.bare=!context.cloth;m.march=m.beforeShot=0}
     if(m.phase==='threads'){
       cue('旗上的是什么？','按住 F 看清旗面','f细看');
       if(work(held('f'),2.8,.66))go('relief')
     }else if(m.phase==='relief'){
       const crossing=5.14;
       // The patrol cannot blink straight back to the gate after a shot.
       // Reverse from its actual position, stop to listen, then move on.
       if(tap('fire')&&m.age<=crossing&&!m.changed&&!m.spent&&context.loaded&&context.fire()){
         m.spent=true;m.beforeShot=m.age;m.failures++;m.last=2.46;m.age=0;pulse=0
       }
       if(!m.changed&&m.age>crossing){m.changed=true;hear('step',.8)}
       m.lowerGun=m.spent?clip((m.age-.51)/.48):max(1-clip(m.age/.64),clip((m.age-crossing)/.52));
       const through=clip(m.age/crossing);
       if(m.spent){
         const retreat=clip((m.age-.18)/1.72);
         m.march=m.beforeShot/crossing*(1-retreat)+.27*retreat+.73*clip((m.age-2.11)/(crossing-2.11))
       }else m.march=through;
       if(!m.changed&&(!m.spent||m.age<1.8||m.age>2.17))soundEvery('step',.53,m.march*1.56-.68);
       cue(m.age<m.last?'枪一响，那排靴子又回来了。':m.changed?'换哨的还没来。':'金线绣的旗。有人正往这边看。',
         m.changed?'按住 W，趁换岗时贴墙走':m.spent||!context.loaded?'屏住气，等他们走远':'别开枪。等那排靴子走远',m.changed?'w向前':'');
       if(!m.spent&&context.loaded&&!m.changed)m.keys.push([key.fire,'鸣枪']);
       if(work(m.changed&&held('w'),1.83,.7))go('rip')
     }else if(m.phase==='rip'){
       cue(m.bare?'包伤的布，一条也没了。':'咸丰　给朕块干净布。','同时按住 A 和 D，扯开里衣下摆','a扯左 d扯右');
       if(held('a')&&held('d')){
         // A torn seam cannot heal when the player releases a hand.
         const before=m.progress,apart=work(true,2.23);
         if(before<.13&&m.progress>=.13||before<.63&&m.progress>=.63||apart)hear('rip',m.progress*.36-.18);
         if(apart)go('wipe')
       }
     }else{
       cue('咸丰　没挨着。咳的。','按住 E 给他擦净嘴角','e轻擦');
       if(work(held('e'),2.91,.17))finish(m.spent?2:1)
     }
   }
   function hoofback(){
     const again=()=>{
       go('pace');Object.assign(m,{beat:.24,back:0,echo:0,reply:0,z:0,stepAt:-4,acrossAt:-4,stepZ:0,pace:0})
     };
     function hoof(){
       m.stepAt=m.time;m.stepZ=m.z;
       hear('shoe',-.47,.08)
     }
     if(m.phase==='start')again();
     m.pace=0;
     if(m.phase==='pace'){
       cue('咸丰　后头又有马跟上来了。','W 小步上桥 · 走走停停，听右岸','w小步');
       if(held('w')&&m.echo<4){
         m.acted+=dt;m.beat+=dt;
         m.z=min(3.65,m.z+dt*1.12);m.pace=1.12;
         if(m.beat>=.84){m.beat-=.84;m.reply=.34;hoof()}
       }
       // The last footfall must still come back across the water when
       // the player stops in the middle of a stride.
       if(m.reply>0){
         m.reply-=dt;
         if(m.reply<=0){
           m.echo++;m.acrossAt=m.time;hear('shoeFar',.87,-.65);
           if(m.echo===4){m.haltAt=m.z;go('halt')}
         }
       }
     }else if(m.phase==='halt'){
       cue('蹄声一模一样。','按住 S 收缰，再倒两步','s勒住');
       if(work(held('s'),.82,.12)){go('retreat');hear('snort',-.12)}
     }else if(m.phase==='retreat'){
       cue(m.back?'倒了一步。':'咱们一停，它也停了。','按住 S 倒步 · 再听右岸','s倒步');
       if(!held('s'))return;
       m.pace=.87;
       const step=work(true,.91);
       m.z=m.haltAt-(m.back+m.progress)*.79;
       if(step){
         m.back++;hoof();
         if(m.back===2)go('listen');else{m.progress=0;m.held=0}
       }
     }else if(m.phase==='listen'){
       cue('','');
       if(m.age>=.85)go('bank')
     }else{
       cue(m.age<m.last?'再听，后头只有马自己的鼻息。':'咸丰　岸上是谁？',
           '1　水面上的回声　　 2　伏着的骑兵　　 W 再走一回','1回声 2伏骑 w再听');
       if(tap('w')||held('w'))again();
       else if(tap(1)){m.failures++;m.last=m.age+2.5;hear('snort',-.2,.42)}
       else if(tap(2)){hear('shoeFar',.94,-.87);finish()}
     }
   }
   function token(){
     if(m.phase==='start'){go('water');m.fall=0;m.weight=0;m.toss=0}
     if(m.phase==='water'){
       if(held('s')||held('fire')){
         m.acted+=dt;
         m.weight=clip(m.weight+(held('s')?dt*.43:aimY*.0057))
       }
       cue('只有一条细绳挂在小指上。','按住腰牌向下拖，或按住 S 把它送向水面','s向下');
       if(m.weight>=.99){m.weight=1;hear('breath',-.1);go('hesitate')}
     }else if(m.phase==='hesitate'){
       cue('手自己停住了。','松开手');
       if(!m.cough&&m.age>.64){hear('cough',-.27,1);m.cough=true}
       if(!held('s')&&!held('fire')&&m.age>1.56)go('weigh')
     }else if(m.phase==='weigh'){
       cue('','A　揣回去　　　　　　　 D　扔进水里','a揣回去 d扔入水');
       const choice=tap('a')?1:tap('d')?2:0;
       if(choice){m.toss=choice;go('release');hear('rustle',.33)}
     }else{
       m.fall=clip((m.age-.39)/.438);
       cue('','');
       if(!m.hit&&(m.toss===2?m.fall===1:m.age>1.23)){
         hear(m.toss===2?'tagFalls':'tagPocket',-.14);m.hit=true
       }
       if(m.toss===1&&!m.pat&&m.age>2.53){hear('rustle',.17);m.pat=true}
       if(m.age>=3.76)finish(m.toss)
     }
   }
   function circle(){
     if(m.phase==='start'){go('darkness');m.gap=false;m.count=-1;m.ready=true;m.round=0}
     const beat=.986,opening=beat*4,span=opening+3.24+min(3,m.failures)*.53;
     if(m.age>span){
       m.last=0;
       if(m.z>.05){m.firedAt=m.time;hear('enemy',.68);m.failures++;m.last=1.86}
       m.count=-1;m.z=m.age=0;m.round++;m.ready=!held('w')
     }
     const n=min(4,Math.floor(m.age/beat));
     if(dt&&m.count!==n){
       m.count=n;
       if(n<4)hear('horn',[.94,-.88,-.24,.22][n],[-.19,-.21,-1,1][n]);
       else hear('breath',-.4)
     }
     m.gap=n===4;
     // Holding forward through the calls exposes the rider. Release to
     // gather the reins first. A late attempt can always try another cycle.
     if(!m.gap&&held('w')){
       if(m.ready){m.failures++;m.firedAt=m.time;hear('enemy',.68);m.last=m.age+.81}
       m.ready=false
     }
     if(!held('w'))m.ready=true;
     m.moving=m.gap&&m.ready&&held('w');
     if(m.moving){
       m.z+=dt*3.83;m.acted+=dt;soundEvery(m.mounted?'hoof':'step',m.mounted?.282:.296,-.24)
     }
     cue(m.gap&&m.ready?'灯灭了！':m.age<m.last?'枪口全转过来了，先收住！':m.gap?'先收住再跑！':['东岸','西墙','北路','南门'][n]+'来号',
       !m.ready?'松开 W':m.gap?'按住 W 冲过东墙':m.mounted?'收缰，等四盏灯全灭':'停步，等四盏灯全灭','w快走');
     if(m.z>=7.87)finish(m.failures?2:1)
   }
   // A detour of the eye only. The ferryman's course is a recollection,
   // never a second crossing or an additional task in chapter 19.
   function bank(){
     if(m.phase==='start'){
       Object.assign(m,{drink:0,sit:0,served:false,palm:0,offer:false,waterAt:.7,laps:0,restAt:0});go('bank')
     }
     if(m.time>=m.waterAt){
       const tide=sin(m.laps*3.72);
       hear('lap',.64*tide,m.phase==='lake'?.16:-.9);
       m.waterAt=m.time+3.8+1.48*tide;m.laps++
     }
     if(taps.size||aimX||aimY)m.restAt=m.time;
     if(m.stages.length>9)m.stages.shift()
     if(tap('x')){m.done=true;return}
     if(tap('e')&&m.phase==='bank'&&!m.served){go('sip');hear('splash',-.62)}
     if(m.phase==='sip'){
       m.drink=clip(m.age/1.24)*clip((4.35-m.age)/1.24);
       if(m.age>=1.24&&!m.served){m.served=true;hear('splash',-.35)}
       if(m.age>=4.35){m.drink=0;go('bank')}
     }
     if(m.phase==='bank'&&tap('c')){go('seated');hear('step',.18)}
     if(m.phase==='seated'&&m.sit===1){
       if(tap('c')){m.offer=false;go('rise')}
       else if(tap('e'))m.offer=!m.offer
     }
     m.palm=clip(m.palm+dt*(m.offer?.82:-1.53));
     if(m.phase==='rise'){
        m.sit=clip(m.sit-dt/.94);
        if(!m.sit){go('bank');hear('step',-.22)}
     }
     if(m.phase==='seated'||m.phase==='lake'){
       m.sit=clip(m.sit+dt/.98);
       if(m.sit===1&&tap('f')){go(m.phase==='lake'?'seated':'lake');m.pan=m.tilt=0}
     }
     const step='X 动身',leave='x动身';
     if(m.phase==='bank')cue(m.time<3.4?'东湖门岸':'',(m.served?'':'E 饮马　')+'C 坐一会儿　'+step,(m.served?'':'e饮马 ')+'c坐下 '+leave);
     if(m.phase==='sip'||m.phase==='rise')cue('',step,leave);
     if(m.phase==='seated'){
       const palm=m.offer?'松手':'递手';
       cue('',m.sit<1?step:'E '+palm+'　F 想起福海　C 起身　'+step,m.sit<1?leave:'e'+palm+' f想起福海 c起身 '+leave)
     }
     if(m.phase==='lake'){
       const tooth=context.tooth===1?'手伸进怀里。那颗牙还在。':context.tooth===2?'船早漂远了。那颗牙留在了船板缝里。':'';
       cue(m.age<4.6?'福海　'+tooth:'','F 回岸　'+step,'f回岸 '+leave)
     }
     m.still=m.time-m.restAt>7&&['seated','lake'].includes(m.phase)
   }
   const play={musket,bank,flank,folio,hem,hoofback,token,circle,medicine,courser,porter,murmur,teacup,draft,cane,lantern,heel,mirror,twelve,knock,reeds,porcelain,unclench,yes,latch};
   if(!play[kind])throw Error('unknown moment '+kind);
   // A private aside lives inside the gesture that prompted it. Do not
   // queue it across the next change of scene or the next checkpoint.
   let thoughtAt=-1;
   function inward(){
     m.thinking='';
     if(m.silent||m.done||context.inner&&!context.inner()){
       m.mind='';return
     }
     if(thoughtAt>=0){
       if(m.time-thoughtAt>3.16)m.mind='';
       return
     }
     if(kind==='musket'&&m.phase==='reach'&&m.grasp>.14)
       m.thinking='规矩|奴才哪能拿枪指着人？';
     if(kind==='heel'&&m.hoof&&m.time>.08)
       m.thinking='马|刷了你三年。这蹄印，认得。';
     if(kind==='hem'&&m.phase==='relief'&&m.age>Math.max(.78,m.last)&&m.age<Math.max(1.92,m.last+.8))
       m.thinking='疼|肩窝里一跳一跳的。别动。';
     if(!m.thinking)return;
     thoughtAt=m.time;m.mind=m.thinking;
     if(kind==='musket')hear('mindRule',-.21);
     if(kind==='heel')hear('mindHorse',.18);
     if(kind==='hem')hear('mindPain',-.32)
   }
   function tick(step,heldKeys,audio=()=>{}){
     dt=step;effect=audio;down=heldKeys;
     if(m.done){
       if(kind==='knock'){m.age+=dt;m.time+=dt;knock()}
       return
     }
     m.age+=dt;m.time+=dt;
     m.pan=clip(m.pan+aimX*.0025,-.78,.78);m.tilt=clip(m.tilt+aimY*.002,-.42,.46);
     play[kind]();inward();
     if(m.line!==lastLine||m.phase!==lastPhase){lastLine=m.line;lastPhase=m.phase;m.spoken=true}
     else m.spoken=false;
     taps.clear();aimX=aimY=0
   }
   return {state:m,tick,press(code){taps.add(code)},clear(){taps.clear();aimX=aimY=0},look(x,y){aimX+=x;aimY+=y}}
 }
 // Present the visible gesture, including the two-finger alternative to
 // the shoulder + duck chord. The quiet room never produces instructions.
 function touchHint(m){
   if(!m.hint||m.silent)return '';
   const phase=m.cuePhase;
   if(m.kind==='musket')return '长按「拾枪」，弯腰捡起鸟枪';
   if(m.kind==='flank'&&phase==='protect'&&m.cuePart)return '同时按住「护住伏低」和「向右」';
   if(m.kind==='knock'&&phase==='cut')return '松开「闭眼」，长按「剪断」';
   if(m.handHint)return m.handHint;
   if(m.kind==='murmur'&&phase==='hush'&&!m.loose)return '松开「贴耳」，慢慢抬起头来。';
   if(m.kind==='teacup'&&phase==='sting')return '松手，慢慢收回来。';
   if(m.kind==='unclench'&&phase==='rise')return '松手，张开左手。';
   if(m.kind==='token'&&phase==='weigh')return '揣回去，还是扔进水里？';
   if(m.kind==='porcelain'&&phase==='home')return m.rest>.21?'等他缓一缓，长按「搀扶」接着走':'长按「搀扶」出门，松手歇脚';
   if(m.kind==='yes'&&phase==='question')return '点选一种回答';
   if(m.kind==='latch'&&phase==='part')return '点「道别」。随后按住画面，轻抚枣红、扶人、合门。门合拢后，松开再按住，推上门闩。';
   if(m.kind==='token'&&phase==='water')return '按住腰牌向下拖，也可长按「向下」';
   if(m.kind==='porcelain'&&phase==='find')return m.hint.replace('W 进门','长按「前」进门').replace('F 细看','长按「细看」');
   const table=Object.fromEntries(m.keys.map(([code,label])=>[code?.replace(/^(Key|Digit)/,''),label]));
   return m.hint.replace(/[WASDEFCGHLRXYZBNJ]|[123](?=\s)/g,letter=>table[letter]?'「'+table[letter]+'」':letter)
     .replace(/「([^」]+)」\s*\1/g,'「$1」').replace(/鼠标左键/g,'「开枪」')
     .replace(/按住\s*「/g,'长按「').replace(/松开\s*「/g,'松开「').replace(/」\s+和\s+「/g,'」和「')
 }
 return Object.freeze({create,pieces,key,touchHint})
})();
