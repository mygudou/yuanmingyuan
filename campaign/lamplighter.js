// An oil keeper beside the little bridge. No quest acceptance: the
// spare lamp can be slipped off the stern on the very first crossing.
const GardenLampman=(()=>{
 const {sin,cos,min,max,PI,atan2,hypot,exp}=Math;
 const site={name:'西北汀 · 柳四',kind:'添灯人',garden:'蓬岛瑶台',px:1404.47,py:541.23,lampman:true,
   aliases:['添灯人','送灯','接灯','船夫','油灯','第七盏','小汀','灯芯','水上灯','灯棚','柳四']};
 const notes={
   Q:['柳四','岛西北有个添灯的，手里搓着棉捻儿。说他妹子夜里送人过海，每回数灯，总数到十二就乱了。湖心缺了一盏。'],
   L:['顺子','水上六盏，六盏，中间黑了老长一截。我把船尾的风灯解下来，放到那儿去了。'],
   QL:['柳四','六盏，又六盏。解了船尾的灯，搁到正中间。原来夜里过海，半道上能知道船还朝着哪头，是这么要紧的事。'],
   LQ:['柳四','原来灯是柳四给妹子点的。他老远看见我解了灯，给我搓了根新捻儿。我说，这灯还有人使么？他说，你不就是？'],
   QLQ:['柳四','我去告诉柳四，灯补上了。他伸出两只糙手比了个十三，笑着从我辫梢上拣走一星没掐净的灯花。']
 };
 const page=(wick,pier)=>notes[wick]&&{place:'第七盏',company:notes[wick][0],words:notes[wick][1],
   parcel:pier,carried:!pier};
 function create(T,parent,nav,field,sound){
   const x=1403.54,z=540.31;
   let root,man,lamp,wax,light,thread;
   let waiting=0,hello=false,work=0,face=1.28,speak=0,lean=0,avoid=0,alarm=0,scared=false;
   let answer=null,beatAge=9,taps=0;
   const distance=p=>hypot(p.x-x,p.z-z);
   function build(){
     root=new T.Group();root.name='西北汀 · 灯棚';parent.add(root);
     root.position.set(x,nav.floor(x,z),z);
     man=field.visitor('liu');root.add(man.g);man.g.visible=true;
     man.g.name='柳四 · 搓棉捻';
     const mat=color=>new T.MeshLambertMaterial({color});
     const timber=mat(0x67422a),iron=mat(0x35291f),rim=mat(0xbd8138);
     const straw=mat(0xe4c48b),flax=mat(0xf1dfb6),vermilion=mat(0xa7371e);
     const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,12);
     function add(parent,geo,m,x,y,z,a,b,c){
       const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(a,b,c);
       parent.add(o);return o
     }
     const slat=(p,m,...args)=>add(p,box,m,...args);
     const tube=(p,m,x,y,z,r,h)=>add(p,cyl,m,x,y,z,r,h,r);
     const bench=new T.Group();root.add(bench);bench.position.set(.48,0,-.59);bench.rotation.y=-.6;
     slat(bench,timber,0,.645,0,1.24,.087,.566);
     for(const i of [-1,1]){
       for(const j of [-1,1])slat(bench,timber,i*.51,.32,j*.21,.07,.64,.067);
       slat(bench,iron,i*.493,.707,0,.046,.024,.519)
     }
     // Oil pot, spool with an axle and unraveled wick, paper and shears.
     tube(bench,iron,-.326,.816,.079,.141,.268);
     tube(bench,rim,-.326,.961,.079,.115,.034);
     tube(bench,iron,-.326,.991,.079,.037,.031);
     tube(bench,timber,.412,.811,-.097,.028,.245);
     for(let j=0;j<8;j++)tube(bench,j===3?straw:flax,.412,.718+.02*j,-.097,.1,.0187);
     slat(bench,flax,.273,.71,.046,.012,.017,.31).rotation.y=-.97;
     for(let j=0;j<3;j++)slat(bench,j===1?straw:flax,.036,.697+.007*j,.068,.298,.007,.255).rotation.y=j*.23;
     for(const i of [-1,1])slat(bench,iron,.088*i-.018,.73,.024,.021,.03,.312).rotation.y=.44*i;
     // Taut cotton loops at the waist and a few soot-stained ends.
     for(let i=0;i<4;i++){
       const loop=add(man.kit.waist,new T.TorusGeometry(.055,.008,6,21),straw,-.148,-.065,.113+i*.012,.94,1.25,1);
       loop.rotation.z=-.19
     }
     thread=tube(man.g,flax,0,1.08,.34,.009,.27);
     const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3();
     const previous=man.g.userData.storyHold;
     man.g.userData.storyHold=(side,arm,pole)=>{
       previous?.(side,arm,pole);
       const press=sin(winding+(side<0?0:PI)),up=speak>0?.09:0;
       const reach=work>0&&side<0?.15*sin(work*1.67):0;
       const at=side<0?a:b;
       at.set(side*(.097+.045*cos(winding)+alarm*.19),1.114+.024*press+up+reach+alarm*.33,
         .316+.029*press+reach-alarm*.17);
       // Bring the spool against the wooden thimble, in the exact
       // intervals the visitor played on the water.
       if(beatAge<.28){
         const stroke=1-Math.cos(beatAge/.28*PI)*.5-.5;
         at.x=side*(.057+.076*stroke);at.y=1.207+.054*stroke;at.z=.312
       }
       arm.wrist.copy(at);
       // Follow both fingers, including when he offers a fresh wick.
       axis.subVectors(b,a);
       thread.position.lerpVectors(a,b,.5);
       thread.scale.y=axis.length()+.012;
       thread.quaternion.setFromUnitVectors(thread.up,axis.normalize())
     };
     lamp=new T.Group();root.add(lamp);lamp.position.set(-.83,1.89,.22);
     slat(root,timber,-.83,1.36,-.082,.061,2.72,.061);
     slat(root,timber,-.83,2.64,.181,.072,.07,.727);
     tube(lamp,iron,0,.48,0,.009,.538);
     wax=new T.MeshBasicMaterial({color:0xffcb76,toneMapped:false});
     tube(lamp,wax,0,0,0,.193,.416);
     for(const i of [-1,1])tube(lamp,vermilion,0,i*.21,0,.216,.055);
     for(let i=0;i<8;i++){
       const a=i*PI/4;
       slat(lamp,iron,.187*sin(a),0,.187*cos(a),.016,.42,.016)
     }
     light=new T.PointLight(0xffb862,3.49,4.4,1.77);
     light.position.set(-.52,1.89,.69);root.add(light)
   }
   function close(){
     if(root)root.visible=false;
     answer=null;beatAge=9;taps=0;scared=false;waiting=work=speak=lean=avoid=alarm=0;face=1.28;hello=false
   }
   const near=p=>root?.visible&&distance(p)<4.19&&nav.line(p.x,p.z,x,z,.29,p.y);
   function meet(wick,family){
     const first=!wick,seen=wick?.includes('L');
     const code=first?'Q':wick==='L'?'LQ':wick==='QL'?'QLQ':wick;
     let words=first?'我妹子夜里送人过海，数到第六盏，就得摸黑走。你船尾的灯，能匀她一盏么？':
       wick==='Q'?'你船尾那盏，摘得下来。到湖心，挨着断线的浮子放，别把袖口燎了。':
       wick==='L'?'原来是你！船上少了一盏，水上多了一盏。我妹子夜里送人过海，这下有亮啦。':
       wick==='QL'?'十三！齐了。哎，别动，辫梢上沾了点儿灯花。':
       wick==='LQ'?'你问这灯还有人使么？你不就是？手伸来，给你根新灯捻儿。':
       '一会儿走的时候，替我往南岸喊一嗓子，叫她瞧瞧。';
     speak=first?6.4:5.2;waiting=3.1;hello=true;
     if(family?.voice.length&&!family.heard){
       answer={family,after:.48,index:0,voice:[...family.voice]};taps=0;
       words=family.shelter?'九下？我娘连这也跟你说了？最后一个站在雨里头的，是我。':
         family.rain===1?'檐外那把伞，你替我收了？我娘说有个好心的小哥，就这么敲的。':
         family.rain===2?'你把伞留下啦？我等的那个人淋不着了。我娘敲的是这几下吧？':
         '你见到我娘了？小时候她不敢给生人开门，隔着门板学我们敲。';
       if(!seen)words+='湖心缺一盏灯，你船尾那盏能匀给她么？';
       else if(wick==='L'||wick==='QL')words+='灯我看见了。拿着，新捻儿。';
       speak=max(speak,.97+answer.voice.reduce((x,y)=>x+y,0)/1000,words.length/6.4);
       waiting=max(3.1,speak-.38)
     }else if(family?.shelter&&seen&&code===wick){
       words=family.rain===1?'伞挂里头了？这回我也能进门了。':
         '石堤柳渡亭子底下，能挂八把伞。我的放外头了。'
     }
     if(seen)work=1.96;
     return {code,text:'柳四|'+words,duration:speak}
   }
   let winding=0;
   function tick(p,t,dt,show,wick,canHear,yaw,aim,report,family){
     const d=distance(p);
     if(!show||d>67){answer=null;if(root)root.visible=false;return ''}
     if(!root)build();
     root.visible=true;
     waiting=max(0,waiting-dt);work=max(0,work-dt);speak=max(0,speak-dt);
     const approach=d<6.91&&nav.line(p.x,p.z,x,z,.23,p.y);
     const want=approach?atan2(p.x-x,p.z-z):1.9+.24*sin(.72*t);
     const diff=atan2(sin(want-face),cos(want-face));
     const arc=min(Math.abs(diff),3*dt)*Math.sign(diff);
     face+=arc;man.g.rotation.y=face;
     avoid+=((d<1?1:0)-avoid)*(1-exp(-dt*4.6));
     man.g.position.set(-.49*avoid,0,.17*avoid);
     const direction=atan2(x-p.x,p.z-z)-yaw;
     const pointed=d<12&&aim&&cos(direction)>.95;
     const surprise=(pointed||report)&&d<18;
     beatAge+=dt;
     if(answer){
       if(surprise||d>9||answer.family!==family){answer=null;waiting=0}
       else if((answer.after-=dt)<=0){
         const i=answer.index++;
         beatAge=0;taps++;
         sound.play('woodReply',sin(direction)*.65,{beat:i});
         if(answer.index<answer.voice.length)answer.after+=answer.voice[answer.index]/1000;
         else{family.heard=true;answer=null}
       }
     }
     alarm+=(Number(surprise)-alarm)*(1-exp(-dt*(surprise?9:2.6)));
     if(!surprise&&alarm<.035)scared=false;
     const low=alarm*.37+(approach?.04:(.15+.074*cos(t*1.94)));
     winding+=dt*(speak>0?1.8:7.13)*(1-alarm);
     thread.visible=alarm<.26;
     lean+=(low-lean)*(1-exp(-dt*4.26));
     man.pose({time:t,dt,phase:t*6.3,speed:Math.abs(arc)>.016?.42:0,lower:lean,
       look:.19*sin(t*2.16),speak:speak>0?.41+.3*cos(t*11):0});
     man.head.rotation.x+=(approach?0:.28+.074*sin(t*2.25))+(work>0?.16*sin(work*7):0);
     lamp.rotation.z=-.056*cos(t*2.65);
     light.intensity=3.78+.164*sin(7.43*t)+.127*cos(t*11.18);
     light.visible=d<16;
     if(surprise&&!scared&&canHear&&d<8){
       scared=true;speak=2.89;
       return '柳四|瞧清了，我手里就一根棉捻儿。'
     }
     if(!surprise&&!hello&&canHear&&approach&&d<6.34){
       hello=true;speak=3.24;
       if(family?.voice.length&&!family.heard)return '柳四|这一路，船上可有个使筷子敲木头的老太太？';
       return wick?.includes('L')?'柳四|小哥，借点儿亮，手伸来我瞧瞧。':'柳四|劳驾问一句，水上的灯，数了没有？'
     }
     return ''
   }
   return {near,tick,meet,close,get taps(){return taps},get talking(){return waiting>0},get speaking(){return speak>0}}
 }
 return {create,site,page}
})();
