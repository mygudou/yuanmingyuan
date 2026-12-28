// 隔水敲舷。The launch on the western side of the lamps has an oarswoman
// of its own. Sample by distance, so a bend doesn't speed up either hull.
const GardenOars=(()=>{
 const {sin,cos,atan2,hypot,min,max,abs,PI}=Math;
 const norm=a=>atan2(sin(a),cos(a));
 const cap=v=>min(1,max(0,v));
 const soft=x=>cap(x)**2*(3-2*cap(x));
 const span=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const landings=[[1433.4,819.2,PI],[1433.4,613.8,0],[1325.6,817,PI]];
 const slip=i=>{
   const [x,z,a]=landings[i];return {x,z,a,rate:0,speed:0,lean:0}
 };
 function bendPath(knots){
   const list=[];
   let length=0;
   for(let i=3;i<knots.length;i+=3){
     const [a,b,c,d]=knots.slice(i-3,i+1);
     const point=(j,v,t)=>a[j]*v*v*v+3*b[j]*t*v*v+3*c[j]*t*t*v+d[j]*t*t*t;
     const tangent=(j,v,t)=>(b[j]-a[j])*v*v+2*(c[j]-b[j])*v*t+(d[j]-c[j])*t*t;
     for(let n=i>3?1:0;n<=144;n++){
       const t=n/144,v=1-t;
       const p={x:point(0,v,t),z:point(1,v,t),a:atan2(tangent(0,v,t),tangent(1,v,t))};
       if(list.length)length+=span(p,list.at(-1));
       p.s=length;list.push(p)
     }
   }
   function at(distance,reverse=false){
     const s=reverse?length-distance:distance;
     let l=0,h=list.length-1;
     while(h-l>1){const m=(l+h)>>1;if(list[m].s<s)l=m;else h=m}
     const p=list[l],q=list[h],v=cap((s-p.s)/(q.s-p.s));
     return {x:p.x+(q.x-p.x)*v,z:p.z+(q.z-p.z)*v,
       a:norm(p.a+norm(q.a-p.a)*v+(reverse?PI:0))}
   }
   return {at,length}
 }
 let paths;
 function course(i,j){
   if(!paths)paths=[
     // Steer out into deep water before bending round the little spit.
     [bendPath([[1443,825],[1443,764],[1316,760],[1316,822]]),
      bendPath([[1433.4,819.2],[1433.4,773.5],[1325.6,771.2],[1325.6,817]])],
     // Stay on the line down from the island until the missing lamp.
     [bendPath([[1443,608],[1443,649],[1443,685],[1443,711],[1443,770],[1316,752],[1316,822]]),
      bendPath([[1433.4,613.8],[1433.4,647],[1433.4,681],[1433.4,709],[1433.4,763],[1325.6,762],[1325.6,817]])]
   ];
   const back=i===2,lane=back?j:i;
   if(!((lane===0||lane===1)&&(back||j===2)))return null;
   const [own,other]=paths[lane],length=own.length;
   // She keeps a little ahead. The wake crosses yours just once on
   // the island run. She crosses first, never abreast at the crossing.
   function at(s){
     const u=cap(s/length);
     const lead=(lane?14.8:9)*soft(s/65)*soft((length-s)/54);
     return [own.at(s,back),other.at(u*other.length+lead,back)]
   }
   return {length,at}
 }
 function helm(from,to,p,other){
   const way=course(from,to);
   if(!way)return null;
   let s=0,age=0;
   const [a,b]=way.at(0);
   const own={...p},mate={...other};
   const turn=max(.53,abs(norm(a.a-own.a))*.72,abs(norm(b.a-mate.a))*.72);
   function pose(q,p,dt,scale){
      const dx=q.x-p.x,dz=q.z-p.z,r=norm(q.a-p.a)/max(.001,dt);
      q.speed=(dx*sin(q.a)+dz*cos(q.a))/max(.001,dt);
      q.rate=r;q.lean=-min(.082,max(-.082,r*scale*.038));
      return q
   }
   function tick(dt,tempo,v,w){
     age+=dt;
     const speed=min(6.06,1.3+max(0,age-turn)*2.83,1.3+(way.length-s)*.63);
     if(age>=turn)s=min(way.length,s+dt*tempo*speed);
     const [x,y]=way.at(s);
     const turnTo=(q,start)=>{
       q.a=norm(start.a+norm(q.a-start.a)*soft(age/turn));
       const ease=1-soft(s/9);
       q.x+=(start.x-(q===x?a:b).x)*ease;
       q.z+=(start.z-(q===x?a:b).z)*ease
     };
     turnTo(x,own);turnTo(y,mate);
     return {p:pose(x,v,dt,s>0?1:.4),q:pose(y,w,dt,s>0?1:.4),arrived:s>=way.length}
   }
   return {from,to,tick,get progress(){return s/way.length},get distance(){return way.length-s}}
 }
 // Remember intervals measured in play, never wall time or a recording.
 // The first entry is zero. An older ramble has no call at all.
 const blank=()=>({voice:[],visited:0,heard:false,shelter:false,rain:0});
 const intact=q=>!!q&&typeof q==='object'&&!Array.isArray(q)&&Object.keys(q).length===3&&
    Number.isInteger(q.line)&&q.line>=0&&q.line<=240&&[0,1,2].includes(q.knot)&&
    Number.isInteger(q.seen)&&q.seen>=0&&q.seen<=3&&(!(q.seen&2)||q.knot===2);
 const valid=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&
   ('kite' in v?Object.keys(v).length===6&&intact(v.kite):Object.keys(v).length===5)&&[0,1,2].includes(v.rain)&&typeof v.shelter==='boolean'&&(!v.shelter||v.voice?.length>0)&&
   Number.isInteger(v.visited)&&v.visited>=0&&v.visited<=7&&
   Array.isArray(v.voice)&&v.voice.length<=9&&v.voice.every((x,i)=>
     Number.isInteger(x)&&(i?x>=92&&x<=900:x===0))&&
   typeof v.heard==='boolean'&&(!v.heard||v.voice.length>0);
 function rhythm(memory,play){
   let last=-10,incoming=[],echo=null,until=0,word='',sequence=[],flash=-10;
   function knock(t){
     if(t-last<.092)return false;
     // She puts the stick down and listens if you interrupt her.
     if(echo||Math.round((t-last)*1000)>900||incoming.length===9)incoming=[];
     echo=null;
     incoming.push(incoming.length?Math.round((t-last)*1000):0);
     last=t;flash=t;until=t+.94;word='顺子';sequence=incoming.slice();
     play(false,incoming.length-1);
     return true
   }
   function recall(t,key=memory.voice){
     if(!key.length||incoming.length||echo)return false;
     echo={at:t,key:key.slice(),n:0,heard:false};return true
   }
   function tick(t,near){
     if(!near){incoming=[];echo=null;until=0;return ''}
     if(incoming.length&&t-last>=.93){
       echo={at:last+.93,key:incoming,n:0,heard:true};
       incoming=[]
     }
     if(!echo||t<echo.at)return '';
     word='柳大娘';sequence=echo.key.slice(0,echo.n+1);
     play(true,echo.n);flash=t;until=t+1.43;
     if(++echo.n<echo.key.length){
        echo.at+=echo.key[echo.n]/1000;
        return ''
     }
     const res=echo.heard?memory.voice.length?'again':'first':'known';
     if(echo.heard){
       if(echo.key.join('/')!==memory.voice.join('/'))memory.heard=false;
       memory.voice=echo.key;
       if(echo.key.length===9)memory.shelter=true
     }
     echo=null;return res!=='known'&&memory.voice.length===9?'nine':res
   }
   function signs(t){
     return t<until?{who:word,beats:sequence,raised:t-flash<.18}:null
   }
   return {knock,tick,recall,signs,get busy(){return !!(incoming.length||echo)}}
 }
 // A ring arrives by water, the answer by wood. Distances matter at
 // both ends. The gaps are stored separately from the player's own
 // knocks, so a good throw cannot summon the ferryman or finish a story.
 const audible=(o,p)=>hypot(o.x-p.x,o.z-p.z);
 function rippleKey(marks,pier){
   if(!Number.isInteger(pier?.i)||pier.i<0||pier.i>2||
      !Array.isArray(marks)||marks.length<2||marks.length>9)return null;
   const ear=slip(pier.i),key=[0];
   let prev;
   for(const mark of marks){
     if(!Number.isFinite(mark?.t)||mark.t<0)return null;
     const d=audible(ear,mark),t=mark.t+d/343;
     if(!Number.isFinite(t)||mark.stop||d>57)return null;
     if(prev!=null){
       const delay=Math.round((t-prev)*1000);
       if(delay<92||delay>900)return null;
       key.push(delay)
     }
     prev=t
   }
   return {key,ear,delay:.526+prev-marks.at(-1).t}
 }
 function validRipple(key){
   return Array.isArray(key)&&key.length>=2&&key.length<=9&&key.every((m,i)=>
     Number.isInteger(m)&&(i?m>=92&&m<=900:m===0))
 }
 function onBank(wood){
   let echo=null,time=0,age=5,pan=0,angle=0,unheard=null,number=0,reply='',phrase=0,ready=false;
   const pulse=rhythm({voice:[]},(answer,n)=>{
     if(!answer||!echo)return;
     age=0;number=n+1;
     wood(pan,n)
   });
   function clear(){
     echo=unheard=null;time=0;age=5;number=phrase=0;reply='';ready=false;
     pulse.tick(0,false)
   }
   function listen(marks,pier,p,old){
     clear();
     const tune=rippleKey(marks,pier);
     if(!tune||audible(tune.ear,p)>26)return false;
     echo={...tune,pier:pier.i,again:!!old};
     pulse.recall(tune.delay,tune.key);return true
   }
   function tick(dt,p,yaw,pier,quiet,able){
     if(!echo)return null;
     if(!quiet||pier?.i!==echo.pier||audible(echo.ear,p)>28){
       clear();return null
     }
     const dx=echo.ear.x-p.x,dz=echo.ear.z-p.z;
     angle=atan2(dx*cos(yaw)+dz*sin(yaw),dx*sin(yaw)-dz*cos(yaw));
     pan=min(.92,max(-.92,sin(angle)));
     time+=dt;age+=dt;
     const result=pulse.tick(time,true);
     let save=null;
     if(result){
       save=echo.key.slice();ready=true;
       const n=echo.key.length-1,num='零一二三四五六七八九';
       if(!echo.again){
         unheard=['柳七|娘，多敲啦！他就打了'+num[n]+'个漂儿。',
           '柳大娘|你数的漂儿，我数的响。末了还有一声呢。']
       }else if(n>=5){
         unheard=['柳大娘|后头那几下真快。我这筷子险些没跟上。']
       }else unheard=[];
     }
     if(ready&&age>1.5){
       phrase=max(0,phrase-dt);
       if(!phrase){
         reply='';
         if(!unheard?.length||age>12){clear();return null}
         if(able){
           reply=unheard.shift();phrase=reply.startsWith('柳大娘')?4.34:3.22
         }
       }
     }
     return save
   }
   function crew(){
     return echo?{waiting:true,mother:age,words:reply,bank:true}:null
   }
   function status(){
     return echo?{elapsed:time,taps:number,last:age,waiting:pulse.busy,side:pan,words:reply,heard:ready,
       spot:echo.pier,beats:pulse.signs(time)}:null
   }
   function side(aspect){
     // The main mast may sit off screen. Never swivel the player's view.
     const centre=min(.53,max(.17,aspect*.33));
     return !echo||abs(angle)<centre?'':abs(angle)>2.86?'back':angle<0?'left':'right'
   }
   return {clear,listen,tick,crew,status,side,get words(){return reply},get beats(){return pulse.signs(time)}}
 }
 return {slip,course,helm,valid,blank,rhythm,validRipple,rippleKey,onBank}
})();
// Two little boats on the same lake. Refusing the company, answering
// without speaking and rowing off the marked water are all ordinary play.
function makeAnswerBoat(memory,sail,flow,origin,sound,skips){
 const {sin,cos,min,max,abs,hypot}=Math;
 const span=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const {piers}=GardenWaters,v=sail.pos;
 const q=GardenOars.slip(origin.i);
 // One stroke lets the player explore. The crew waits within earshot.
 // Once the rider has really left, she finishes her own crossing.
 let lead=null,joining=false,landed=null,journey=0;
 let waiting=null,catching=false,pending=null;
 let time=0,talk=0,words='',cue='',own=-9,mother=-9,asked=false,spoke=false;
 let intro=0,told=0,arrival=0,bow=false;
 let reply='',hold='',lastLight=false,latest=null,remembering=false;
 function ring(answer,n){
   const side=(q.x-v.x)*cos(v.a)-(q.z-v.z)*sin(v.a);
   const pan=min(.83,max(-.83,-side*.083));
   sound.play(answer?'woodReply':'woodCall',answer?pan:.22,{beat:n});
   if(answer)mother=time;else own=time
 }
 const pulse=GardenOars.rhythm(memory,ring);
 // A spare length of cord can be passed along the line at the
 // South landing. A journey, an accidental tap at another slip, or
 // leaving the deck early must never spend the length in his sleeve.
 let bobbin=null,knotAt=-99,after='',yet=0;
 const kite=memory.kite;
 // If the player stepped ashore in the middle of her story,
 // let her finish on the next crossing. Do not invite him over
 // the top of the last line or take his camera a second time.
 if(kite?.knot===2&&!(kite.seen&2)){after='摸';intro=.01}
 const passable=()=>!bobbin&&origin.i===0&&kite?.knot===1&&invite()&&
   span(q,v)<14.7&&Math.abs(v.speed||0)<.54&&!pulse.busy;
 const playingLine=()=>!!bobbin||knotAt>0&&time-knotAt<2.3;
 function send(){
   if(bobbin){
      if(bobbin.back||time-bobbin.at<.24)return true;
      bobbin.back=true;
      if(cue==='pass')say('柳七|欸，还给你。',2.25,'keep');
      return true
   }
   if(!passable())return false;
   intro=time||.01;
   bobbin={at:time,along:0,back:false};
   say('柳七|顺着缆绳溜过来。娘，接着。',3.24,'pass');
   return true
 }
 function haul(dt){
    if(!bobbin)return;
    if(!invite()&&!joining||span(v,q)>18)bobbin.back=true;
    bobbin.along+=dt*(bobbin.back?-.79:.414);
    if(bobbin.along<=0&&bobbin.back){bobbin=null;return}
    if(bobbin.along<1)return;
    bobbin=null;kite.knot=2;knotAt=time;
    after='摸';yet=0
 }
 function wordsOnWater(){
    if(!kite||pulse.busy||!near())return false;
    if(after==='摸'){
       say('柳大娘|一个，两个……末了这一个，我打了两回。',4.58,'feel');
       after='认';yet=time;return true
    }
    if(after==='认'&&time>yet+4.13){
       say('柳七|小时候我嫌它丑，拿牙咬都没解开。',3.97,'crooked');
       after='想';yet=time;return true
    }
    if(after==='想'&&time>yet+3.49){
       say('柳大娘|你只管跑。摸到这结，我就知道该松手了。',4.86,'loose');
       after='';kite.seen|=2;return true
    }
    if(!joining||origin.i!==0||after||journey<2.1)return false;
    if(kite.line>=142&&!(kite.seen&1)){
       kite.seen|=1;
       say(kite.knot===2?'柳七|娘，您松手吧。燕子飞过船篷啦。':
          '柳七|娘，往上听。南岸那只燕子又飞起来了。',4.27,'sky');
       return true
    }
    return false
 }
 function onCord(){
    if(!kite)return null;
    return {ready:passable(),along:bobbin?bobbin.along:kite.knot===2?1:0,back:!!bobbin?.back,
      cord:!!bobbin,age:time-knotAt,kept:kite.knot===2,
      hand:time<talk&&['feel','loose','crooked'].includes(cue),
      up:time<talk&&cue==='sky'}
 }

 function say(line,duration=4,kind=''){
   words=line;cue=kind;talk=time+max(duration,line.split('|').at(-1).length/6)
 }
 function invite(){
   if(lead||landed||sail.back||sail.lit)return false;
   return hypot(v.x-origin.u,v.z-origin.v)<6&&span(q,v)<19
 }
 function near(){return span(v,q)<39}
 function begin(code){
   if(!invite())return false;
   const i=origin.i,j=i===2?code==='KeyE'?0:1:2;
   if(code!=='KeyF'&&(i!==2||code!=='KeyE'))return false;
   lead=GardenOars.helm(i,j,v,q);
   joining=true;journey=0;intro=0;spoke=false;asked=false;
   latest={...v};
   sound.play('oar',-.4);
   const hello=memory.heard&&i===1?'四哥应你了？那就好。娘，今儿咱俩少跑一趟。':
     memory.heard&&i===2&&j===0?'南岸早市散得早。娘，我划快点儿。':
     i===2&&j===1&&memory.rain===1?'四哥要问，就说那第九把伞，有人替他收了。':
     memory.rain===1?'那把伞，收进来了？我哥见了一准儿乐。':
     memory.rain===2?'下雨有人借伞啦。娘说，准是你留的。':
     memory.voice.length?'听听，娘还记不记得你。':
     skips?'娘，方才在岸上打水漂的也上船了。':
     '坐船头的是我娘。她眼睛不济，耳朵可灵。';
   if(!playingLine()&&!after)say('柳七|'+(
      i===0&&kite?.line===0&&!kite.knot?'燕子拴在南岸了。等我哥回来，又要去拆它尾巴上的补丁。':
      i===0&&kite?.knot===2&&kite.seen&2?'娘，您手里那截线，今儿不拿来缠筷子了？':
      i===0&&kite?.knot===1?'娘，那只纸燕的线头，有人替咱们收着呢。':hello),4.54);
   return true
 }
 function press(code){
   if(code==='KeyY')return send();
   if(begin(code))return true;
   if(code==='KeyF'){
     if(near()&&pulse.knock(time)){
       remembering=false;
       reply='';
       if(cue==='offer'){talk=time;words=''}
       if(!told)told=1
     }
     return true
   }
   if(code==='KeyE'&&joining){linger();return true}
   if(code==='KeyE'&&waiting){
     catching=!catching;
     if(!catching)waiting.moving=false;
     else sound.play('oar',-.22);
     return true
   }
   if(code==='KeyX'&&(joining||waiting)&&sail.canReturn())release();
   return false
 }
 function linger(){
   joining=false;waiting=sail.notch();catching=false;
   if(!spoke){
     if(!pulse.busy)say('柳七|慢慢看。我在这儿等你。',3.1,'waiting');
     spoke=true
   }
 }
 function release(){
   joining=false;waiting=null;catching=false;
   if(near()&&!pulse.busy)say('柳七|回见。娘，手扶稳喽。',3.1)
 }
 // Five stations along each gunwale. Keep the player free to separate,
 // or to back along an already cleared wake, even at the same pier.
 function gap(p,o){
   let d=99;
   const x=sin(p.a)*1.27,z=cos(p.a)*1.27,u=sin(o.a)*1.27,w=cos(o.a)*1.27;
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
     const dx=p.x-o.x+i*x-j*u,dz=p.z-o.z+i*z-j*w;
     d=min(d,dx*dx+dz*dz)
   }
   return d
 }
 function yields(p,next){
   if(span(q,next)>8.2)return false;
   const d=gap(next,q);
   return d<7.68&&d<gap(p,q)-.0001
 }
 function move(dt,tempo,thrust,helm,fast){
   if(!lead)return sail.row(dt,thrust,helm,fast,yields);
   if(thrust||helm){
     if(joining)linger();
     if(catching){catching=false;waiting.moving=false}
   }
   let info='';
   if(waiting){
     q.speed=q.rate=0;q.lean*=Math.exp(-dt*4.1);
     if(catching){
       if(sail.rewind(dt,waiting)==='caught'){
          waiting=null;catching=false;joining=true;
          if(cue==='waiting')talk=time
       }
       return ''
     }
     info=sail.row(dt,thrust,helm,fast,yields);
     if(near())return info;
     release()
   }else if(!joining)info=sail.row(dt,thrust,helm,fast,yields);
   // Never advance a blocked hull through the player. Retry this same
   // sample when the wake is clear so the bow can't jump to catch up.
   const point=pending||lead.tick(dt,joining?tempo:1,latest,q);
   if(!flow.clear(point.q.x,point.q.z,point.q.a)||
      !joining&&span(v,point.q)<=8.2&&gap(v,point.q)<min(7.68,gap(v,q))){
      pending=point;q.speed=q.rate=q.lean=0;return info
   }
   pending=null;journey+=dt;
   if(joining&&!sail.alongside(point.p,point.arrived)){release();info='shallow'}
   latest=point.p;Object.assign(q,point.q);
   if(point.arrived){
     if(joining){
        info='arrived';arrival=time;landed=piers[lead.to];
        memory.visited|=1<<landed.i;
        say(landed.i===2?memory.shelter?'柳大娘|到家了。没座儿就把我的褥子铺开。':'柳大娘|到家了。小七，门留着，后头还有人。':
          landed.i===1?memory.heard?'柳大娘|你去吧。我在这儿听他捻灯芯。':
          '柳七|西北角那点儿火，是我四哥。劳驾捎句话，娘来瞧他了。':
          '柳大娘|这一鼻子松炭味儿。南岸到了，锔碗的炉子还烧着呢。',5.34)
     }
     joining=false;lead=null;q.speed=q.lean=q.rate=0
   }
   return info
 }
 function tick(dt,lit,light,off){
   time+=dt;
   if(off)return;
   haul(dt);
   const exchange=pulse.tick(time,near());
   if(exchange==='nine'){
     told=4;say('柳大娘|九下！柳四，快给八位爷让个地方！',4.1);
     reply='柳七|娘笑了。你看见没有？'
   }
   if(exchange==='first')reply='柳大娘|听见啦。你敲几下，我就还你几下。';
   if(exchange==='again')reply='柳大娘|嗯，这一下我可记住了。';
   if(exchange==='known'&&remembering){
     remembering=false;reply='柳大娘|对吧？还你一串儿。少哪声儿都不成。'
   }else if(exchange==='known')reply=memory.heard?'柳大娘|我儿敲的，跟你敲的一样。':
     memory.shelter?'柳七|娘，还惦记那场雨哪。':'柳七|听出来了吧？娘还记得你。';
   if(!near()){words=reply='';return}
   const passing=abs(v.x-1443)<15&&abs(v.z-716.48)<18;
   if(lit&&!lastLight&&passing){
     hold='柳七|六，七……娘，缺的那一盏，亮了！';
     if(cue==='missing')talk=time
   }
   if(passing&&!lit&&!light&&!bow){bow=true;hold='柳七|我哥点了六盏，又六盏。娘说中间该再添一盏。'}
   lastLight=lit;
   if(invite()&&!intro&&time>1.81&&!after&&time>=talk){
     if(passable()&&!reply&&!hold){
        intro=time;say('柳七|是燕子上的线头？给我娘摸摸。',4.1,'ask');return
     }
     intro=time;say(origin.i===2?'柳七|岛上？南岸？你吱一声，我领你走。':
       '柳七|石堤柳渡，搭个伴儿吗？',3.94)
   }
   if(!lead&&!landed&&!pulse.busy&&!reply&&!hold&&!after)return;
   if(joining&&!asked&&journey>3.45){
     asked=true;
     if(!pulse.busy&&own<0){
       if(memory.voice.length)pulse.recall(time+.2);
       else if(skips)remembering=pulse.recall(time+.2,skips)
     }
   }
   if(time<talk)return;
   if(hold){say(hold,4.86,lit?'lit':'missing');hold='';return}
   if(reply){say(reply,3.72);reply='';return}
   if(wordsOnWater())return;
   // Don't invite a fresh call halfway through her answer. The player
   // can still break in with the first knock at any time.
   if(joining&&!told&&journey>4.25&&!pulse.busy){
     told=1;
     say(memory.voice.length?'柳大娘|风紧的时候，隔水说话费劲。敲木头，听得远。':
       '柳七|敲几下船帮试试。娘，拿好筷子。',5,memory.voice.length?'':'offer');
     return
   }
   if(joining&&told===1&&journey>12.51&&memory.shelter){
     told=4;
     say(memory.heard?origin.i===1?'柳七|他一宿没睡。这会儿娘来了，他倒肯合眼了。':
       '柳大娘|小七，靠岸慢着些。别叫水打湿了人家的鞋。':
       '柳七|我常想，那八个人要是在一条船上，得多挤呀。',4.46);return
   }
   if(joining&&told===1&&journey>12.51){
     told=2;say('柳七|我哥小时候偷跑出去，半夜里就这么敲窗根儿。',4.46);return
   }
   if(joining&&told===2&&journey>18){
     told=3;say('柳大娘|有一回敲了九下。开门一瞧，身后领着八个躲雨的。',5.41);return
   }
   if(joining&&told===3&&journey>30){told=4;say('柳七|屋里挤得坐不下。雨停了，他自己还站在外头呢。',5)}
 }
 function prompt(hand,mobile,canLight,shore,faces,open){
   const key=mobile?'':'F ';
   const give=open&&!canLight&&(passable()||bobbin&&!bobbin.back);
   if(give)hand.push(['KeyY',bobbin?'收回来':'送线头']);
   if(invite()){
     hand.push(['KeyF',origin.i===2?'去蓬岛':'去柳渡']);
     if(origin.i===2)hand.push(['KeyE','往南岸']);
     if(bobbin?.back)return mobile?'线头正往回滑':'线头正往回滑　·　U 上岸';
     if(give)return bobbin?(mobile?'还没送到，可以收回来':'Y 收回来　·　F 随船去柳渡'):
        (mobile?'把线头送给柳大娘，也可自己留着':'Y 送给柳大娘　·　F 随船　·　U 上岸');
     return mobile?'跟船走，也可自己划':origin.i===2?'F 随船去蓬岛　·　E 往南岸　·　U 上岸':
       'F 随船去柳渡　·　E 循灯　·　U 上岸'
   }
   if(near())hand.push(['KeyF','敲舷']);
   if(waiting)hand.push(['KeyE',catching?'接桨':'跟上']);
   if(joining)hand.push(['KeyE','接桨']);
   if(canLight)return '';
   if(joining&&open)hand.push(['KeyV',faces?'看路':'望船']);
   if(joining)return mobile?'敲舷，听隔船怎么回你':
     'F 敲舷　·　V '+(faces?'看路':'望船')+'　·　方向键接桨';
   if(waiting)return catching?mobile?'拨摇杆可改道':'E 接桨　·　方向键改道':
     mobile?'柳七在等你，随时能跟上':'E 跟上柳七　·　F 敲舷'+(sail.canReturn()?'　·　X 返航':'');
   if(!shore&&near()&&!sail.back&&!sail.lit&&lead)return key+'敲舷　·　自己掌舵';
   return ''
 }
 function status(){
   return {x:q.x,z:q.z,a:q.a,speed:q.speed,joined:joining,waiting:!!waiting,catching,to:lead?.to,port:landed?.i,
     ...(kite?{thread:onCord(),knot:kite.knot,seen:kite.seen}:{}),
     progress:lead?.progress,beats:pulse.signs(time),call:[...memory.voice],near:near(),gap:span(q,v),
     line:time<talk?words:'',invite:invite(),tap:time-own,answer:time-mother}
 }
 return {move,press,tick,prompt,status,near,q,get thread(){return onCord()},get joining(){return joining},
    get waiting(){return !!waiting},get catching(){return catching},
    get destination(){return joining||waiting?piers[lead.to]:null},
    get face(){return near()&&(joining||waiting||invite()||landed&&time-arrival<8||time-mother<2.3)?1:0},
    get own(){return time-own},get mother(){return time-mother},
    get words(){return time<talk?words:''},get beats(){return pulse.signs(time)}}
}
