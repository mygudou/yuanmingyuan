// These are travellers in the escape scene, never entries in an enemy wave.
// The record is a line in Shunzi's journal. Nobody here can lock a gate.
const GardenEncounters=Object.freeze({
 sites:{
   5:['guard','侍卫','自己人！','西边还能走。','别走中门。'],
   25:['maid','宫女','别开枪……','我在等我姐姐。','她说在这儿等。'],
   68:['book','书吏','就几页纸。','名册上还有人。','推我一把，我得赶上他们。'],
   77:['sowar','锡克骑兵','马……','他摊开一张图，拿倒了。','他攥着马镫，朝山那头望。'],
   107:['shore','船夫','是桨，是桨。','你也要过水？','起了雾，桨别碰船帮。'],
   132:['priest','随军神父','慢，慢。','他放下了十字架。','他把布条搁在石头上。'],
   157:['thief','抢掠者','别喊！','我拿回去换口饭。','你瞧不见我，我也瞧不见你。'],
   183:['wounded','伤兵','饶我……','他把两只手放下了。','他两手朝上，掌心都是泥。'],
   194:['garden','花匠','今儿没带刀。','这就放下。是耙子。','竹筐里只剩几把种子。'],
   201:['merciful','哨兵','嘘。','他用枪管指了指小路。','他转过脸，让出半条道。'],
   232:['lantern','小太监','是我，别打。','灯灭了，他就认不出了。','我把灯提得高一点。']
 },
 // A fixed slot for each meeting. Only store what was witnessed, never
 // infer a conversation from progress or a kill from a shot in earshot.
 ids:[5,25,68,77,107,132,157,183,194,201,232],
 mark(old,m){
   if(!m?.seen||!m.away)return old;
   const i=GardenEncounters.ids.indexOf(m.id);
   const code=({pass:'p',quiet:'q',lowered:'l',fear:'f',fled:'s'})[m.mode];
   if(i<0||!code)return old;
   const book=old||'-'.repeat(11);
   return book.slice(0,i)+code+book.slice(i+1)
 },
 leaves(book){
   const list=[];
   for(const [i,id] of GardenEncounters.ids.entries()){
     const k='pqlfs'.indexOf(book?.[i]);
     if(k<0)continue;
     const [role,who]=GardenEncounters.sites[id];
     const [detail,...outcomes]=GARDEN_TRAVELLERS[role];
     list.push({id,who,entry:detail+outcomes[k],line:outcomes[k],code:book[i]})
   }
   return list
 },
 create(id){
   const [role,who,fear,answer,still]=GardenEncounters.sites[id];
   const m={role,id,mode:'waiting',seen:false,away:false,raised:0,flared:false,spared:false,quiet:0,wait:0,
     age:0,gesture:0,line:'',called:'',visible:false};
   function reply(mode,line=''){
     if(m.mode===mode)return;
     m.mode=mode;m.age=0;m.line=line?(/^(他|那人)/.test(line)?'顺子':who)+'|'+line:''
   }
   function tick(dt,{visible,far,aim,shot,still:stopped}){
     m.visible=visible;m.age+=dt;
     if(visible&&far<23)m.seen=true;
     // A blast is audible from behind cover. Do not answer unseen people.
     if(shot&&!m.away&&far<33){reply('fled');m.away=true}
     if(!m.away&&m.seen){
       m.wait+=dt;
       m.raised=visible&&aim?m.raised+dt:0;
       m.quiet=visible&&!aim&&stopped?m.quiet+dt:0;
       if(m.raised>.14&&far<19){
         m.flared=true;reply('fear',fear)
       }else if(m.flared&&!aim&&visible&&m.mode==='fear'){
         m.spared=true;reply('lowered',answer)
       }else if(!m.flared&&m.quiet>.59&&far<17)reply('quiet',still);
       if(far<5.4||m.wait>6.8||m.mode==='lowered'&&m.age>1.34||m.mode==='quiet'&&m.age>1.64){
         if(m.mode==='waiting')reply('pass');
         m.away=true
       }
     }
     const start=m.mode==='fear'||m.mode==='fled'?1:m.mode==='quiet'?.34:0;
     m.gesture+=(start-m.gesture)*(1-Math.exp(-dt*(start>.5?8.8:3.4)));
     return m
   }
   return {state:m,tick}
 }
});

// Memory is in the first person. Nobody tells Shunzi what became of the
// people who disappeared round a corner.
const GARDEN_TRAVELLERS={
 guard:['侍卫胳膊上缠着白布。','擦身过去，没顾上问。','我听他劝，没往中门走。','放下枪，才认出是门班的人。','他喊自己人。我还端着枪。','我一开枪，他就缩回墙根。'],
 maid:['箱后露出一截袖子。','我走远了才认出是宫女。','她说姐姐让她在这里等。','我收了枪，她还在等姐姐。','她低了头，没敢出来。','枪一响，那截袖子也不见了。'],
 book:['书吏怀里揣着几页纸。','他跑他的，我赶我的。','他急得要人推他一把。','我一收枪，才听清是名册。','纸攥皱了。他只说，就几页。','我打了一枪。他抱着纸逃了。'],
 sowar:['缠头巾的骑兵手里只剩一只镫。','他还在找马。','我停下，他往山那头望。','我放低枪，他手里的图拿倒了。','他喊了声马，退了两步。','我的枪声把他赶上了坡。'],
 shore:['船夫提着一支长桨。','他也上岸了。','他说雾里别叫桨碰着船帮。','我挪开枪口，他问我过不过水。','我端着枪，他连说了两声桨。','枪声一落，他就跑了。'],
 priest:['穿黑袍的人胸前垂着个十字。','我没等他走近。','他在石头上搁了根布条。','我放下枪。他也放下了十字架。','我还端着枪。他连说了两声慢。','我一开枪，他攥住十字就走。'],
 thief:['园外来的人怀里藏着座小铜炉。','我没去拦他。','他说咱们谁也没看见谁。','枪放低了，他说拿去换饭。','他怕我喊人。','枪响了。连炉子带人都不见了。'],
 wounded:['地上的兵两条腿都不动。','我绕开了他。','我停了一停，看见他掌心的泥。','我松了手，他也松了手。','他在讨饶。我还举着枪。','枪一响，他把头偏了过去。'],
 garden:['花匠把耙子扛在肩上。','竹筐一颠一颠的。','筐里还剩几把种子。','我的枪和他的耙子一齐放低了。','他连说没带刀。','我放了枪，他背着筐跑了。'],
 merciful:['湖边的哨兵看见了我。','他转过身，让我过去。','我等着。他故意转头看湖。','我收了枪，他用枪管朝路边点了点。','他叫我别出声。我的枪还指着他。','我放了枪，他没朝我开枪。'],
 lantern:['那小太监提着一盏灯。','人过去了，灯还在晃。','他怕人认不出，把灯举得更高。','我收了枪。他说灯不能灭。','他喊，是我呀。','枪一响，灯也跟着跑了。']
};

// Extra objects attach to the same figures used in a rout. No photo, icon
// or enemy marker reveals the object before its shape becomes legible.
function makeRoadEncounter(T,root){
 const box=new T.BoxGeometry(1,1,1),stick=new T.CylinderGeometry(1,1,1,9);
 const mats=new Map(),gear=new Map(),v=new T.Vector3();
 const PI=Math.PI;
 function shape(g,c,x,y,z,w,h,d,geo=box){
   if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.75}));
   const o=new T.Mesh(geo,mats.get(c));g.add(o);
   o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;return o
 }
 const rod=(g,c,x,y,z,r,h)=>shape(g,c,x,y,z,r,h,r,stick);
 const chest=new T.Group();chest.name='箱后还有人';root.add(chest);chest.visible=false;
 shape(chest,0x53271a,0,.29,0,1.21,.58,.54);
 for(const d of [-.47,.47])shape(chest,0x9e713e,d,.29,0,.048,.61,.562);
 shape(chest,0x462315,0,.59,-.25,1.244,.076,.581).rotation.x=1.31;
 shape(chest,0xa07439,-.03,.48,.286,.163,.155,.028);
 let active=null;
 function equip(q){
   const {g,role}=q;
   if(!gear.has(role)){
     const rig=new T.Group();g.add(rig);rig.name='拾起的物件 · '+role;gear.set(role,rig);
     if(role==='wounded'||role==='merciful'){
       // These two use the foreign uniform rig with the muzzle lowered.
       // Their hands and rifle are posed by that model.
       return rig
     }
     if(role==='sowar'||role==='priest'){
       const {head,costume}=q.a;
       costume.hat.visible=false;
       // Change only these two individuals. Never tint a shared skin.
       for(const k of ['sleeve','robe']){
         const old=costume[k],cloth=old.clone();
         cloth.color.setHex(role==='priest'?0x292624:0x303e5b);
         cloth.onBeforeCompile=old.onBeforeCompile;cloth.customProgramCacheKey=old.customProgramCacheKey;
         g.traverse(o=>{if(o.material===old)o.material=cloth})
       }
       const orb=new T.SphereGeometry(1,14,8);
       if(role==='sowar'){
         shape(head,0xad7a48,0,.119,-.012,.129,.089,.14,orb);
         for(let j=0;j<6;j++){
           const fold=rod(head,j%2?0xdebd82:0xc59e67,0,.069+.014*j,-.006,.136-.002*j,.033);
           fold.rotation.z=(j%2?1:-1)*.224;fold.scale.z*=1.05
         }
         shape(head,0x30251c,0,-.109,.069,.083,.068,.046,orb);
         for(const i of [-1,1]){
           const tr=rod(rig,0xa67a39,i*.087,-.19,0,.014,.237);tr.rotation.z=i*.16
         }
         shape(rig,0xb08e4b,0,-.316,0,.217,.029,.101);
         shape(rig,0x694023,0,-.068,0,.17,.036,.035);
         shape(g,0xdbc393,-.184,1.07,.186,.181,.249,.017).rotation.x=-.67;
         for(let j=0;j<3;j++)shape(g,0x80411d,-.221+.03*j,1.059+.026*j,.19-.016*j,.069,.008,.01).rotation.z=.12*j
       }else{
         shape(head,0x473b33,0,.082,-.04,.109,.067,.104,orb);
         shape(g,0xd8caac,0,1.399,.096,.102,.042,.041);
         for(const i of [-1,1])shape(g,0x3c293d,i*.086,1.12,.168,.076,.613,.023).rotation.z=i*.085;
         shape(rig,0xad8544,0,0,0,.034,.463,.036);
         shape(rig,0xad8544,0,.115,0,.227,.035,.036);
         shape(g,0xddd1ac,-.215,1.08,.24,.11,.32,.084).rotation.z=.18
       }
     }else if(role==='thief'){
       rod(rig,0xad7f49,0,.12,0,.117,.063);
       rod(rig,0x806844,0,0,0,.16,.201);
       rod(rig,0xa87945,0,.181,0,.03,.061);
       for(const i of [-1,1]){
         rod(rig,0x463328,i*.093,-.126,0,.023,.09);
         shape(rig,0xb0884d,.168*i,.074,0,.064,.049,.049)
       }
     }else if(role==='guard'){
       shape(rig,0xd8d2bb,-.183,1.347,.032,.185,.073,.197).rotation.z=-.26
     }else if(role==='maid'||role==='shore'||role==='lantern'){
       rod(rig,0x452710,0,0,0,.026,role==='shore'?2.23:1.62);
       if(role==='shore'){
         shape(rig,0x6e4b27,0,.936,0,.208,.663,.036);
         shape(rig,0x432e21,0,.72,0,.024,.18,.04)
       }else if(role==='maid'){
         rod(rig,0x884335,0,.224,0,.084,.96);
         for(const y of [.07,.19,.62])rod(rig,0xb69569,0,y,0,.09,.026)
       }else{
         // Hang the lantern outside his shoulder, clear of his face.
         shape(rig,0x403222,.117,.75,0,.292,.028,.027);
         rod(rig,0xc08946,.23,.662,0,.011,.18);
         const shade=rod(rig,0xe4a45d,.23,.427,0,.115,.244);
         shade.material.emissive.set(0xff9926);shade.material.emissiveIntensity=.59;
         for(const y of [.29,.566])rod(rig,0x5c351d,.23,y,0,.132,.036);
         for(let i=0;i<6;i++)rod(rig,0xbc5926,.23+.114*Math.cos(i*PI/3),.43,.114*Math.sin(i*PI/3),.004,.26);
         rod(rig,0x923a1e,.23,.21,0,.026,.13)
       }
     }else if(role==='book'){
       for(let i=0;i<3;i++){
         const x=.015+.065*i;
         rod(rig,0xdac69c,x,0,0,.039,.69);
         for(const y of [-.23,.23])rod(rig,0x89543e,x,y,0,.043,.024)
       }
     }else{
       rod(rig,0x694328,0,0,0,.029,1.24);
       shape(rig,0x2d302c,0,.61,0,.36,.109,.045);
       for(let i=-2;i<=2;i++)shape(rig,0x4d3527,i*.064,.54,.057,.019,.026,.161)
     }
     const old=g.userData.storyHold;
     if(!q.arm)g.userData.storyHold=(side,arm,pole)=>{
       old?.(side,arm,pole);
       if(!q.meet)return;
       const d=q.meet.state.gesture;
       if(side<0&&role==='thief')arm.wrist.set(-.16,1.073,.24);
       else if(side<0&&(role==='sowar'||role==='priest'))arm.wrist.set(-.19,1.1,.234);
       else if(side<0)arm.wrist.lerp(v.set(-.245,1.61,.278),d);
       else if(role==='book')arm.wrist.set(.175,1.145,.283);
       else arm.wrist.copy(rig.position)
     }
   }
   const prop=gear.get(role);prop.visible=true;return prop
 }
 function reset(){
   if(active){active.prop.visible=false;active.meet=null}
   chest.visible=false;active=null
 }
 function bind(q){
   q.meet=GardenEncounters.create(q.id);
   q.prop=equip(q);active=q;
   if(q.role==='maid'){
     chest.position.set(q.x+.67*Math.sin(q.dir),q.y,q.z+.67*Math.cos(q.dir));
     chest.rotation.y=q.dir+.18;chest.visible=true
   }
 }
 function pose(q){
   const {role,prop}=q,m=q.meet.state,d=m.gesture,j=.031*Math.sin(q.age*4.2);
   if(role==='guard'||role==='merciful'||role==='wounded')return;
   if(role==='sowar'||role==='priest'){
     prop.position.set(.213,1.2-.15*d+j,.277);
     prop.rotation.set(.21-.52*d,.51,.08,'YXZ');return
   }
   if(role==='thief'){
     prop.position.set(.03,1.13+.078*d,.277);
     prop.rotation.z=.08+j;return
   }
   if(role==='book'){
     prop.position.set(-.061,1.178,.29);
     prop.rotation.set(.072,.035,1.48,'YXZ')
   }else{
     prop.position.set(role==='garden'?.291:.235,1.08+.204*d+j,.272);
     if(role==='lantern')prop.rotation.set(.05,.08+j,-.051+.081*d+j,'YXZ');
     else prop.rotation.set(1.19*(1-.84*d),.37+.062*j,-.22,'YXZ')
   }
 }
 function status(){
   if(!active)return null;
   const {role,id,seen,mode,flared,spared,away,visible,gesture}=active.meet.state;
   return {role,id,height:role==='wounded'?.53:1.41,mode,seen,flared,spared,away,visible,gesture,x:active.x,z:active.z,heard:active.meet.state.heard}
 }
 return {bind,pose,reset,status}
}
