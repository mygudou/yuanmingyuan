// 蓝穗是马厩一班人约好的记号。地点按台本编号挑，坐标按当次园路和街垒核验。
// 只在本路段保留状态。忘了取、绕过或读档重来都不改变路标与任务顺序。
function makeWayside(T,props,nav,path,streets){
  const slips={
    3:['值更腰签','门班|顺子，见蓝穗就翻箱底。给你留了药，别再拿袖子裹伤。'],
    4:['半张料单','马夫|枣红认得你那声口哨。今儿别吹，桥头有人听着呢。'],
    19:['柳下船帖','船工|大船照旧挂灯。小船只许带一只罐子，药别洒了。'],
    25:['药罐封皮','药房小徒|药凉了得再煨。碗口有个豁，转到背面奉上。'],
    44:['更夫的草鞋','顺子|这双草鞋是刘叔的。他脚背肿，鞋绳得接一截。'],
    57:['钉掌账','马夫|白马右后掌松了。等顺子回来叫他瞧，旁人摸不得。'],
    69:['漆匠的纸样','漆匠|门板还湿着，别靠。谁蹭了漆，背上就印个反字。'],
    87:['巡堤手记','巡堤兵|桥底有动静。水都平了，还听见有人在敲。'],
    142:['松针里的糖纸','顺子|白马见了这张糖纸，隔着一道墙也肯跟我走。'],
    154:['铜匠的欠条','水法匠|西边夹道的锁借走了。还我时，钥匙别插在上头。'],
    167:['养雀人的笺','养雀人|笼门都开了，那只黄雀还在等我揭罩子。'],
    180:['行殿茶单','顺子|茶房只送了一盏。往日里，光试茶的就得摆三盏。'],
    186:['侍卫留下的药','顺子|一包金疮药……万岁爷，您先松松手，我得撕开它。'],
    204:['书页里的夹条','抄书人|砚台太沉，撂下了。家里的信夹在第三册里。'],
    216:['墙根更牌','门军|南墙外头也有马蹄声。别开大门，拿耳朵贴着听。'],
    228:['渡口的桨绳','顺子|桨没了，倒留下两根绳。捆一捆鞍子，省得您往下滑。'],
    234:['半块腰牌','顺子|这半块的名字叫水生。昨儿他还跟我换了班。'],
    258:['灯油簿末页','掌灯人|今夜不必点灯了。外头亮得能瞧清账上的小字。']
  };
  const {sin,cos,abs,min,max,hypot,atan2,PI}=Math;
  const root=new T.Group();
  root.visible=false;root.name='内廷驿记 · 蓝穗灯';props.add(root);
  const point=(x,y,z)=>new T.Vector3(x,y,z);
  let item=null,model=null,seen=false,nextLook=0;

  // Merge the small brass fittings, seams and woodwork once. No light,
  // shadow map, external texture or physics obstacle is added to the scene.
  function build(){
    const wood=0x6e3423,lacquer=0x923823,edge=0x381b17,brass=0xbc803d,shine=0xeec174;
    const indigo=0x124874,blue=0x2684ab,paper=0xf3d5a1,red=0xb12d1b;
    let pos=[],nor=[],rgb=[];
    function piece(g,color,x,y,z,rz=0,ry=0,rx=0){
      g.rotateX(rx);g.rotateZ(rz);g.rotateY(ry);g.translate(x,y,z);
      const a=g.attributes.position,b=g.attributes.normal,c=new T.Color(color);
      for(let k=0;k<(g.index?.count??a.count);k++){
        const i=g.index?g.index.getX(k):k;
        pos.push(a.getX(i),a.getY(i),a.getZ(i));
        nor.push(b.getX(i),b.getY(i),b.getZ(i));
        rgb.push(c.r,c.g,c.b);
      }
      g.dispose()
    }
    const box=(c,x,y,z,w,h,d,rz=0,ry=0)=>piece(new T.BoxGeometry(w,h,d),c,x,y,z,rz,ry);
    const drum=(c,x,y,z,r,R,h,n=12,rx=0)=>piece(new T.CylinderGeometry(r,R,h,n),c,x,y,z,0,0,rx);
    const ball=(c,x,y,z,w,h,d)=>piece(new T.SphereGeometry(1,10,7).scale(w,h,d),c,x,y,z);
    const loop=(c,x,y,z,r,t,ry=0)=>piece(new T.TorusGeometry(r,t,7,24),c,x,y,z,0,ry);
    const solid=new T.MeshStandardMaterial({vertexColors:true,metalness:.16,roughness:.68});
    function bake(name,material=solid){
      const g=new T.BufferGeometry();
      for(const [attr,arr] of [['position',pos],['normal',nor],['color',rgb]])
        g.setAttribute(attr,new T.Float32BufferAttribute(arr,3));
      pos=[];nor=[];rgb=[];
      const m=new T.Mesh(g,material);m.name=name;m.receiveShadow=material===solid;root.add(m);return m
    }
    // A small lacquered field chest with corner shoes and a pair of hasps.
    for(const s of [-1,1])for(const j of [-1,1]){
      box(edge,s*.313,.035,j*.184,.088,.105,.084);
      box(brass,s*.313,.079,j*.184,.094,.029,.09)
    }
    box(edge,0,.286,0,.734,.415,.46);
    for(let i=0;i<4;i++)box(i%2?wood:lacquer,0,.147+i*.089,0,.744,.086,.466);
    for(const y of [.099,.457,.507])box(brass,0,y,0,.758,.023,.48);
    box(wood,0,.495,0,.754,.052,.472);
    box(lacquer,0,.526,0,.76,.031,.482);
    for(const s of [-1,1]){
      box(brass,s*.293,.307,0,.047,.456,.48);
      for(const j of [-1,1])for(const y of [.153,.40,.492])
        ball(shine,s*.293,y,j*.241,.009,.009,.006);
      box(brass,s*.378,.32,0,.014,.077,.142);
      loop(edge,s*.392,.274,0,.054,.008,PI/2)
    }
    drum(brass,0,.401,.242,.061,.061,.018,16,PI/2);
    box(shine,0,.44,.254,.034,.116,.01);
    loop(edge,0,.391,.267,.026,.006);
    // A blue woven runner over the lid with gold edge stitching.
    box(indigo,-.082,.546,0,.308,.012,.493);
    box(indigo,-.082,.424,.248,.307,.246,.012);
    for(const side of [-1,1]){
      const x=-.082+side*.136;
      box(shine,x,.553,0,.005,.003,.49);
      box(shine,x,.425,.255,.005,.246,.003)
    }
    for(let j=0;j<20;j++)box(j%2?blue:indigo,-.222+j*.0146,.287,.251,.009,.046+.004*sin(j),.006);
    // Ribbed octagonal hand lantern. The arc and pendant rise above the grass.
    const X=.205,Z=-.046;
    for(const y of [.564,.606,.944,.986])
      drum(y>.96||y<.57?brass:edge,X,y,Z,.139,.139,.026,8);
    drum(brass,X,.588,Z,.11,.14,.033,8);
    drum(brass,X,.965,Z,.142,.11,.034,8);
    for(let i=0;i<8;i++){
      const a=i*PI/4,x=X+sin(a)*.119,z=Z+cos(a)*.119;
      drum(brass,x,.77,z,.006,.006,.342,6);
      for(const y of [.636,.913])ball(shine,x,y,z,.008,.009,.008)
    }
    for(const y of [.64,.906])drum(brass,X,y,Z,.121,.121,.007,8);
    drum(brass,X,1.026,Z,.039,.132,.066,8);
    ball(shine,X,1.074,Z,.031,.033,.031);
    loop(brass,X,1.161,Z,.095,.008);
    // A medicine tassel hung from the bamboo handle. A rider can see
    // the split silk over high grass even on the lower side of the road.
    drum(wood,-.349,1.38,-.153,.019,.029,1.80,9);
    for(const y of [.54,.62,1.07,1.57,2.026,2.209])
      drum(y===.54||y>2.1?brass:edge,-.349,y,-.153,.032,.032,.032,10);
    ball(shine,-.349,2.28,-.153,.036,.046,.036);
    piece(new T.CylinderGeometry(.019,.021,.694,9),brass,-.17,2.208,-.153,PI/2);
    bake('包铜红漆箱 · 八棱提灯');
    const halo=thresholdHalo(T,root);
    halo.position.set(X,.79,Z);halo.scale.setScalar(1.61);
    const sky=0x58c8ef,lapis=0x268bcc,silk=0x124c8a,thread=0xfbdd98;
    // Narrow alternating braids, with gold binding and two weighted ends.
    for(let i=0;i<14;i++){
      const x=(i-6.5)*.027,z=.048*sin(i*.73);
      const c=[lapis,sky,lapis,silk,lapis,lapis,sky][i%7];
      box(c,x,-.28,z,.029,.54,.041);
      for(const y of [-.059,-.092,-.465])box(i%3?thread:shine,x,y,z,.028,.015,.044);
      const l=.216+.037*sin(i*4.2);
      drum(i%2?sky:c,x,-.54-l*.5,z,.011,.016,l,6)
    }
    for(const s of [-1,1]){
      loop(shine,s*.133,-.01,-.005,.034,.006,PI/2);
      ball(thread,s*.133,-.54,-.066,.028,.039,.025);
      drum(sky,s*.133,-.702,-.066,.013,.027,.269,8)
    }
    const silkMat=new T.MeshBasicMaterial({vertexColors:true});
    const tassel=bake('蓝穗 · 金线束口',silkMat);
    tassel.position.set(-.092,2.208,-.153);
    // The folded paper and oilskin parcel leave the chest on pickup.
    ball(indigo,-.116,.604,-.022,.18,.091,.14);
    for(const s of [-1,1])ball(blue,-.119+s*.036,.689,-.017,.044,.043,.045);
    box(paper,-.129,.570,.145,.275,.022,.148,0,-.058);
    box(brass,-.13,.582,.147,.249,.002,.009,0,-.058);
    drum(red,-.108,.585,.14,.025,.025,.006);
    const letter=bake('蓝布药囊 · 朱封笺');
    drum(0xffbe62,X,.772,Z,.116,.116,.33,8);
    const light=bake('灯纸',new T.MeshBasicMaterial({vertexColors:true}));
    // A second, independent blue cord swings from the lid ring.
    loop(blue,0,-.026,0,.026,.005);
    drum(indigo,0,-.073,0,.007,.007,.056,6);
    ball(blue,0,-.102,0,.024,.032,.024);
    drum(shine,0,-.135,0,.019,.019,.019);
    for(let i=0;i<11;i++){
      const a=2*PI*i/11;
      drum(i%2?indigo:blue,.017*sin(a),-.208,.017*cos(a),.005,.009,.146+.011*sin(i),5)
    }
    const cord=bake('蓝穗');cord.position.set(.348,.544,.247);
    return {letter,light,cord,tassel,halo}
  }

  function place(task,start,p){
    const end=task.i;
    if(!Number.isInteger(start)||start<0||start>=end||!path[end])return null;
    const spans=[];
    let total=0;
    for(let j=start;j<end;j++){
      const [x,z]=path[j],ux=path[j+1][0]-x,uz=path[j+1][1]-z,len=hypot(ux,uz);
      if(len<.01)continue;
      spans.push({x,z,dx:ux/len,dz:uz/len,len,at:total});total+=len
    }
    if(total<48)return null;
    // A hairpin can pass very close to a valid offset on another segment.
    const inRoad=(x,z)=>spans.some(s=>{
      const d=min(s.len,max(0,(x-s.x)*s.dx+(z-s.z)*s.dz));
      return hypot(x-s.x-s.dx*d,z-s.z-s.dz*d)<5.7
    });
    const side=task.id%2?-1:1;
    let ledge;
    for(const pct of [.5,.42,.58,.34,.66,.27,.73,.22,.78,.19,.39,.32,.47,.62,.24,.52,.29,.69,.44,.36,.57,.8]){
      const at=total*pct,s=spans.find(a=>a.at+a.len>=at);
      const ax=s.x+s.dx*(at-s.at),az=s.z+s.dz*(at-s.at),ay=nav.floor(ax,az);
      if(!Number.isFinite(ay)||!nav.clear(ax,az,ay,.41))continue;
      for(const r of [7.5,6.1,9.4])for(const sign of [side,-side]){
        const x=ax+sign*s.dz*r,z=az-sign*s.dx*r;
        if(inRoad(x,z)||hypot(x-p.x,z-p.z)<16||hypot(x-task.x,z-task.z)<(task.count?32:17))continue;
        const y=nav.floor(x,z,ay);
        if(!Number.isFinite(y)||y<-.10||!nav.clear(x,z,y,.68)||!streets.free(x,z,.67))continue;
        if(!nav.line(ax,az,x,z,.425,ay))continue;
        let flat=true;
        for(let i=0;i<8;i++){
          const a=i*PI/4,X=x+sin(a)*.43,Z=z+cos(a)*.43;
          if(abs(nav.floor(X,Z,y)-y)>.045){flat=false;break}
        }
        if(!flat)continue;
        const eye=point(ax,ay+1.46,az),light=point(x,y+.84,z),gap=eye.distanceTo(light);
        if(nav.cameraReach(eye,light)<gap-.33||streets.reach(eye,light)<gap-.01)continue;
        // Looking straight down at the box from the top of a bank is
        // not enough. Prefer a level shoulder visible on the approach.
        const spot={x,z,y,yaw:atan2(ax-x,az-z)};
        const slope=abs(y-ay);
        if(slope<.85)return spot;
        if(!ledge||slope<ledge.slope)ledge={spot,slope}
      }
    }
    return ledge?.spot??null
  }
  function reset(task,startI,p){
    root.visible=false;item=null;seen=false;nextLook=0;
    const slip=slips[task.id];
    if(!slip)return;
    const q=place(task,startI,p);
    if(!q)return;
    if(!model)model=build();
    root.position.set(q.x,q.y,q.z);root.rotation.y=q.yaw;
    root.visible=model.letter.visible=model.halo.visible=model.tassel.visible=true;
    model.light.material.color.set(0xffffff);
    item={x:q.x,y:q.y+2.49,z:q.z,title:slip[0],line:slip[1]}
  }
  function tick(dt,clock,p){
    if(!item)return;
    const d=hypot(p.x-item.x,p.z-item.z);
    if(d>=28){seen=false;return}
    model.cord.rotation.z=.10*sin(clock*2.18)+.04*sin(clock*3.74);
    model.tassel.rotation.x=.06+.17*sin(clock*2.69)+.11*sin(clock*4.86);
    model.tassel.rotation.z=.07*sin(clock*2.21);
    const glow=.94+.05*sin(clock*7)+.035*sin(clock*16);
    model.light.material.color.setScalar(glow);
    model.halo.material.opacity=glow*.72;
    if(clock>=nextLook||d<2.55){
      const a=point(p.x,p.y+1.5,p.z),b=point(item.x,item.y-.59,item.z),gap=a.distanceTo(b);
      seen=nav.cameraReach(a,b)>=gap-.34&&streets.reach(a,b)>=gap-.01;
      nextLook=clock+.14
    }
    if(!seen||d>=2.5||abs(p.y-root.position.y)>.81||!nav.line(p.x,p.z,item.x,item.z,.27,p.y))return;
    const {title,line}=item;
    item=null;seen=false;model.letter.visible=model.halo.visible=model.tassel.visible=false;model.light.material.color.set(0x544843);
    return {title,line}
  }
  // In third person the camera can be behind a tree even if the rider
  // can see the box. Check the actual view before offering a detour.
  const lamp=point(0,0,0);
  function clue(cam){
    if(!seen||!item)return null;
    const {x,y,z,title}=item;
    lamp.set(x,y-.59,z);
    const d=cam.position.distanceTo(lamp);
    if(d>24||nav.cameraReach(cam.position,lamp)<d-.26||streets.reach(cam.position,lamp)<d-.08)return null;
    lamp.project(cam);
    if(lamp.z< -1||lamp.z>1||abs(lamp.x)>.95||abs(lamp.y)>.84)return null;
    return {x,y,z,title,side:lamp.x<-.14?'左边':lamp.x>.14?'右边':'前边'}
  }
  return {reset,tick,clue}
}
