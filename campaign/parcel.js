// Tian's three waxcloth parcels. Only the first choice is made out of
// time. The other two are ordinary places on the same continuous ground.
const GardenParcel=(()=>{
  const {sin,cos,PI,abs,hypot}=Math;
  const parts=[
    [1,'纸药包','取药包',674,1231,-.71,'宫门甬路','再多六发，别一次全打了。',['药子','子弹','补给','弹药']],
    [2,'护心镜','系铜镜',659,1223,.49,'戏台东边','镜背刻着「安」。底下还有个更小的「顺」。',['镜子','护甲','铜镜','盔甲']],
    [4,'炒黄豆','拿炒豆',718,1161,-1.02,'东石桥南','还热着。他是起多早给我炒的？',['豆子','炒豆','豆袋','马料']]
  ];
  const all=parts.map(([bit,title,order,px,py,angle,place,line,extra])=>({
    bit,title,order,px,py,angle,place,line,garden:'圆明园',kind:'临行一物',
    name:place+' · '+title,aliases:['行囊','包裹','临行一物','田叔捎来的',title,...extra]
  }));
  function known(info,bit){return !!(info?.held&bit)}
  function ready(info,bit){return known(info,bit)&&!(info.used&bit)}
  function add(info,bit,first=false){
     if(![1,2,4].includes(bit)||known(info,bit)||first&&info)return null;
     return {first:first?bit:info?.first||0,held:(info?.held||0)|bit,used:info?.used||0}
  }
  function draw(info,bit){
    if((bit===2||bit===4)&&ready(info,bit))return {...info,used:info.used|bit}
  }
  function notes(info,open){
    if(!info&&!open)return [];
    const list=[];
    for(const item of all){
      const got=known(info,item.bit);
      if(!got&&!open)continue;
      const spent=got&&!!(info.used&item.bit);
      const words=item.bit===1?got?'黄纸包里藏了六发，最里头那张是旧账单。底下写着「顺子，欠糖葫芦一串」。':'六个纸筒，红布捆着。在宫门外，出发往右走几步。':
        item.bit===2?spent?'铜镜给我挡了一枪。正面瘪了，背后那个小小的「顺」字还在。':
        got?'我把它贴在胸口。镜背刻了两个字，上头是安，下头是顺。能替我挡一枪。':'红绦系着一片圆铜，能挡一枪。搁在关九戏台东边。':
        spent?'枣红拿湿鼻子把我袖口拱了个遍。洗衣裳的时候，又摸出来三颗。':
        got?'等枣红解了缰，停在它身旁，或骑着它慢下来。它记得这股豆香。':'东石桥南，一袋刚炒好的黄豆。枣红闻到这味儿，老远就竖耳朵。';
      list.push({place:'临行 · '+item.title,company:!got?'留在'+item.place:spent?(item.bit===2?'有一道凹痕':'枣红吃了'):info.first===item.bit?'出发时带上':'在路上拾到',
        words,...(!got?{x:item.px,z:item.py,parcel:item}:{carried:true})})
    }
    return list
  }
  function create(T,layer,nav){
    let enabled=false,record=null;
    const nodes=[],material=new T.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.14});
    const make=makeGardenModeler(T,material);
    function build(item){
      const root=new T.Group();
      root.name='田叔留在路边的'+item.title;
      root.position.set(item.px,nav.floor(item.px,item.py),item.py);
      root.rotation.y=item.angle;
      const red=0x99372a,poppy=0xd25e3a,wine=0x5b251d,brass=0xc89446,light=0xf6d297,oak=0x633e26;
      const mesh=make(root,({box,post,orb,add})=>{
        // Lie on a low folded blanket. Nothing tall or solid is inserted
        // across a path, and the horse never has to step over a table.
        box(0x433528,0,.026,0,.602,.043,.419);
        box(0x6a6545,0,.055,0,.612,.028,.444);
        for(const k of [-1,1]){
          box(0xa69460,0,.07,.20*k,.6,.004,.022);
          box(0xbb8550,.27*k,.07,0,.021,.005,.4);
          for(let j=-7;j<=7;j++)box(0xb18c54,j*.038,.052,.225*k,.008,.014,.036)
        }
        box(wine,-.024,.078,.012,.454,.026,.332,.038);
        for(const k of [-1,1])box(poppy,-.024,.094,.012+k*.145,.45,.008,.016,.038);
        const loop=(x,y,z,r,color,rx=PI/2,ry=0,rz=0)=>add(new T.TorusGeometry(r,.006,5,24),color,x,y,z,rx,ry,rz);
        // Slender rolled corner carrying the knot visible at a distance.
        post(oak,-.25,.231,-.155,.012,.015,.32);
        post(brass,-.25,.397,-.155,.018,.014,.031);
        loop(-.25,.435,-.155,.038,brass,0);
        box(0xa9311e,-.234,.318,-.15,.051,.156,.019,.32);
        box(poppy,-.285,.31,-.144,.033,.183,.021,-.43);
        box(light,-.248,.369,-.14,.041,.058,.014,.55);
        if(item.bit===1){
          box(0x7b3428,0,.12,0,.41,.067,.29);
          for(let i=0;i<6;i++){
            const x=(i-2.5)*.057,z=(i*7%3)*.008;
            post(i%3===1?0xdab071:0xecd297,x,.188,z,.026,.027,.318,PI/2);
            for(const h of [-.095,.112])post(0xae7745,x,.188,h+z,.0273,.0273,.007,PI/2);
            post(0x74533a,x,.188,.158+z,.017,.019,.004,PI/2);
            post(0xdfbd88,x,.188,.160+z,.014,.013,.006,PI/2)
          }
          box(red,0,.215,-.018,.398,.025,.112);
          for(const s of [-1,1])box(brass,0,.23,-.018+s*.026,.4,.012,.012);
          loop(.031,.239,.005,.032,light);loop(-.03,.239,-.025,.032,brass);
          orb(0xefc474,0,.243,-.016,.024,.013,.018)
        }else if(item.bit===2){
          for(const s of [-1,1])add(new T.BoxGeometry(.49,.015,.073),red,0,.108,0,0,.57*s,0);
          post(oak,0,.14,0,.168,.176,.046);
          post(brass,0,.177,0,.152,.169,.036);
          loop(0,.195,0,.14,light);loop(0,.20,0,.103,oak);
          orb(0xc5944c,0,.204,0,.1,.031,.1);
          for(let j=0;j<22;j++)orb(0xf7c87c,.122*cos(j*PI/11),.197,.122*sin(j*PI/11),.007)
        }else{
          orb(wine,0,.176,0,.181,.099,.132);
          orb(red,-.012,.215,0,.152,.106,.128);
          post(poppy,0,.311,0,.121,.089,.084);
          post(oak,0,.352,0,.109,.105,.005);
          loop(0,.274,0,.11,light);loop(0,.286,0,.106,brass);
          for(let j=0;j<27;j++){
            const a=j*2.39,r=.096*Math.sqrt(j/27);
            orb(j%2?0xe4a348:0xe9bf62,r*cos(a),.36+(.098-r)*.32,r*sin(a),.021,.014,.018)
          }
          for(let j=0;j<4;j++)orb(0xe5b152,.174+j*.013,.106,.115-j*.04,.02,.013,.017)
        }
      });
      mesh.castShadow=true;
      layer.add(root);nodes.push({item,root})
    }
    function reset(active,info){
      enabled=active;record=info;
      if(active&&!nodes.length)for(const item of all)build(item);
      for(const n of nodes)n.root.visible=active&&!known(record,n.item.bit)
    }
    function nearby(p,radius){
      if(!enabled)return null;
      for(const {item,root} of nodes){
        if(!root.visible||abs(p.y-root.position.y)>1.14)continue;
        if(hypot(item.px-p.x,item.py-p.z)>radius)continue;
        if(nav.line(p.x,p.z,item.px,item.py,.106,p.y))return item
      }
      return null
    }
    const sites=()=>enabled?all.filter(q=>!known(record,q.bit)):[];
    return {sites,reset,nearby}
  }
  return {create,all,add,draw,ready,known,notes}
})();
