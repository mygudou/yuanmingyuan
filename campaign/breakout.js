// 护驾道上的八种遭遇。道具只随当前路段存在。绕行、错过、不开枪都能继续走。
// 以马和实物的相对位置判定，不拿引路进度当作命中，切弯或折返也不会隔墙触发。
function makeBreakout({T,props,nav,streets,sound}){
  const {PI,cos,sin,abs,min,max,hypot,atan2}=Math;
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const root=new T.Group();
  root.name='同骑突围';props.add(root);
  const acts={
    186:salvo,189:salvo,198:leaves,204:leaves,210:watch,216:watch,
    225:echo,228:echo,240:badge,246:wick,254:wick,258:bugle,267:bugle,
    273:lock,274:lock
  };
  const wood=0x623728,iron=0x302a2a,brass=0xcf9648,red=0xc22a16,amber=0xffc953,
        blue=0x235276,white=0xffefc4,seal=0xe23d16;
  let run=null,spans=[],total=0,id=0,finished=false,materials,meshes;
  function reset(task,route){
    run=null;finished=false;spans=[];total=0;root.visible=false;
    root.clear();
    meshes?.forEach(g=>g.dispose());materials?.forEach(m=>{m.map?.dispose();m.dispose()});
    meshes=new Set();materials=new Map();
    id=task?.id;
    if(!acts[id])return;
    for(let j=1;j<route.length;j++){
      const {x,z}=route[j-1],dx=route[j].x-x,dz=route[j].z-z,n=hypot(dx,dz);
      if(n<.01)continue;
      spans.push({x,z,u:dx/n,v:dz/n,at:total,end:total+n});total+=n;
    }
    if(total<52)return;
    run=acts[id]();root.visible=!!run
  }
  function tick(dt,s){
    if(run)return run(dt,s)
  }
  // Positive side is to the right of the approaching rider. Search from the
  // intended mark for clear ground AND a sight line back up the road.
  function point(m,side=0){
    const b=spans.find(a=>m<=a.end);
    if(!b||m<0)return null;
    const {u,v}=b,x=b.x+u*(m-b.at)-v*side,z=b.z+v*(m-b.at)+u*side;
    const y=nav.floor(x,z);
    if(!Number.isFinite(y)||!nav.clear(x,z,y,.39)||!streets.free(x,z,.4))return null;
    return {x,y,z,u,v,m,side}
  }
  function sight(a,b){
    const len=a.distanceTo(b);
    return nav.cameraReach(a,b)>=len-.22&&streets.reach(a,b,len)>=len-.04
  }
  function mark(m,sides=[0],eye=1.7){
    for(const offset of [0,2,-2,5,-5,9,-9,14,-14,19,-19]){
      const t=m+offset;
      if(t<22||t>total-30)continue;
      const center=point(t),back=point(t-13);
      if(!center||!back)continue;
      if((center.x-back.x)*center.u+(center.z-back.z)*center.v<9)continue;
      for(const side of sides){
        const q=point(t,side);
        if(!q||abs(q.y-center.y)>.51||!nav.line(center.x,center.z,q.x,q.z,.35,center.y))continue;
        if((id===198||id===204)&&!nav.line(back.x,back.z,q.x,q.z,.4,back.y))continue;
        if(!sight(V(back.x,back.y+2.31,back.z),V(q.x,q.y+eye,q.z)))continue;
        return q
      }
    }
  }
  const sideRoad=()=>mark(min(total*.32,53),[2.2,-2.2,1.65,-1.65,1.25,-1.25]);
  const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
  const gap=(p,q)=>(q.x-p.x)*q.u+(q.z-p.z)*q.v;
  const right=(p,q)=>(p.z-q.z)*q.u-(p.x-q.x)*q.v;
  const side=q=>q.side<0?'左':'右';
  function range(s,q,n=27){
    return abs(s.progress-q.m)<n+15&&dist(s.p,q)<n&&abs(s.p.y-q.y)<3.3
  }
  function frame(q){
    const g=new T.Group();g.position.set(q.x,q.y,q.z);g.rotation.y=atan2(-q.u,-q.v);root.add(g);return g
  }
  // Share materials between moving parts, release all chapter-local objects
  // on a retry or chapter change, no extra lights or shadow passes.
  function part(g,geometry,c,x,y,z,lit=false){
    const key=c+(lit?'l':'');
    if(!materials.has(key))materials.set(key,lit?new T.MeshBasicMaterial({color:c,side:T.DoubleSide}):
       new T.MeshStandardMaterial({color:c,side:T.DoubleSide,roughness:.83,metalness:c===brass?.39:.05}));
    meshes.add(geometry);
    const o=new T.Mesh(geometry,materials.get(key));
    o.position.set(x,y,z);g.add(o);return o
  }
  const box=(g,c,x,y,z,w,h,d,lit)=>part(g,new T.BoxGeometry(w,h,d),c,x,y,z,lit);
  const ring=(g,c,x,y,z,r,h)=>part(g,new T.TorusGeometry(r,h,6,16),c,x,y,z);
  const rod=(g,c,x,y,z,w,h)=>part(g,new T.CylinderGeometry(w,w*1.05,h,9),c,x,y,z);
  function complete(toast,line,extra){
    if(finished)return;
    finished=true;
    return {toast,line,reward:true,cover:3,...extra}
  }
  const cue=hint=>({hint,slow:true});

  function print(o,key,w,h,paint,glow=false){
    if(typeof document==='undefined')return;
    if(!materials.has(key)){
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const ctx=c.getContext('2d');
      paint(ctx);
      let seed=614+id;
      const random=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296;
      for(let i=0;i<2400;i++){
        ctx.fillStyle=i%2?'#47231f21':'#fae4b622';
        ctx.fillRect(w*random(),h*random(),1,random()*7+1)
      }
      const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
      const m=glow?new T.MeshBasicMaterial({map:t,side:T.DoubleSide}):
        new T.MeshStandardMaterial({map:t,side:T.DoubleSide,roughness:.89});
      materials.set(key,m)
    }
    o.material=materials.get(key)
  }
  function inscription(ctx,txt,x,y,em,col){
    ctx.fillStyle=col;ctx.font='bold '+em+'px "YuanText","STSong",serif';
    for(let j=0;j<txt.length;j++)ctx.fillText(txt[j],x,y+j*em)
  }
  // Sixteen. As the firing pennant comes down, pull the emperor against
  // the saddle. Fire is aimed at this crossing, not at the camera.
  function salvo(){
    const q=sideRoad();if(!q)return;
    const g=frame(q),o=standard(g,red),cross=point(q.m-2);
    if(!cross)return;
    const lanes=frame(cross);
    for(let i=0;i<3;i++){
      const a=box(lanes,amber,0,2.36+i*.084,1.3*i-1,2.4-i*.3,.009,.008,true);
      a.rotation.y=.23*cos(i*5);
      a.material.transparent=true;a.material.opacity=.4;a.material.depthWrite=false
    }
    lanes.visible=false;
    let remain=null;
    return (dt,s)=>{
      o.wave(s.clock);
      if(remain!==null){
        const before=remain;remain-=dt;
        o.g.rotation.z=max(-1.57,-1.45*(1.14-remain))*Math.sign(-q.side);
        lanes.visible=remain<0&&remain>-.11;
        lanes.children.forEach((a,i)=>{
          a.position.x=Math.sign(q.side)*(3+remain*76+i);
        });
        if(remain<=0&&before>0){
          sound.play('enemy',Math.sign(q.side)*.64,{distance:34,space:'lane'});
          sound.play('pass',-.62*Math.sign(q.side));
          if(s.duck&&range(s,q,13)&&abs(right(s.p,cross))<5)
            return complete('躲过齐射','咸丰|朕……朕没松手。',{cover:6});
        }
        if(remain>0)return cue('旗落！现在 C 伏低护驾');
        if(remain<-.22)run=null;
        return
      }
      if(!range(s,q)||gap(s.p,q)<1)return;
      if(gap(s.p,q)<10&&s.speed>.9){
        remain=1.14;sound.play('block',q.side*.27);return cue('旗落！现在 C 伏低护驾')
      }
      return cue(side(q)+'边举旗 · 旗落再伏低')
    }
  }
  function standard(base,col,band=false){
    const g=new T.Group();base.add(g);g.position.y=1.15;
    rod(base,wood,0,.605,0,.076,1.21);rod(base,brass,0,1.14,0,.097,.087);
    rod(g,wood,0,1,0,.046,2);
    part(g,new T.CylinderGeometry(.01,.085,.22,8),brass,0,2.05,0);
    const mesh=new T.PlaneGeometry(1.11,.74,15,4);
    mesh.translate(.57,1.43,0);
    const f=part(g,mesh,col,0,0,0,true);
    print(f,'flag'+col,384,256,ctx=>{
      ctx.fillStyle=col===red?'#bb2519':'#123e67';ctx.fillRect(0,0,384,256);
      ctx.strokeStyle='#efe2b1';ctx.lineWidth=4;ctx.strokeRect(5,5,374,246);
      if(band){
        ctx.fillStyle='#ffcd54';ctx.fillRect(0,94,384,68);
        ctx.fillStyle=col===red?'#a01b18':'#123054';
        ctx.save();ctx.translate(190,128);ctx.rotate(PI/4);ctx.fillRect(-45,-45,90,90);
        ctx.fillStyle='#ffd477';ctx.fillRect(-19,-19,38,38);ctx.restore()
      }else{
        ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(384,256);
        ctx.moveTo(384,0);ctx.lineTo(0,256);ctx.stroke()
      }
    },true);
    const pos=mesh.attributes.position;
    return {g,f,wave:t=>{
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i);
        pos.setZ(i,x*.16*sin(7*x-t*6+y))
      }
      pos.needsUpdate=true
    }}
  }
  // Seventeen. Cut across a gust of loose folios, steering the horse
  // between pages. A passing rider must leave the centre of the road.
  function leaves(){
    const list=[];
    const sheet=new T.PlaneGeometry(.48,.59,4,1),p=sheet.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,.045*sin(p.getX(i)*13));
    for(let i=0;i<3;i++){
      const f=i===1?1:-1;
      const q=mark((id===198?51:34)+i*20,[f*2,-f*2,f*1.51,-f*1.51]);
      if(!q||list.some(a=>abs(a.q.m-q.m)<10))continue;
      const g=frame(q),page=new T.Group();g.add(page);
      const letter=(o,marked)=>print(o,'folio'+marked,288,352,ctx=>{
        ctx.fillStyle=marked?'#ffebae':'#eee3c8';ctx.fillRect(0,0,288,352);
        ctx.lineWidth=3;ctx.strokeStyle='#8e7659';ctx.strokeRect(17,26,254,300);
        ctx.strokeRect(22,30,244,292);
        ['山房之西有门','出书院经夹廊','循水至思永斋','桥下水声如琴','待春可渡','含经堂'].forEach((txt,j)=>{
          inscription(ctx,txt,229-39*j,72,30,'#392a22')
        });
        if(marked){
          ctx.fillStyle='#b31f17';ctx.fillRect(20,219,97,100);
          ctx.lineWidth=5;ctx.strokeStyle='#ffcf89';ctx.strokeRect(27,226,83,86);
          inscription(ctx,'御览',70,262,34,'#ffcf89');inscription(ctx,'之印',35,262,34,'#ffcf89')
        }
      },marked);
      letter(part(page,sheet,white,0,0,0,true),true);
      const loose=[];
      for(let j=0;j<6;j++){
        const paper=part(g,sheet,white,0,0,0);
        letter(paper,false);paper.scale.setScalar(j<3?.62:.8);
        loose.push(paper)
      }
      list.push({q,page,loose})
    }
    if(list.length<2)return;
    let got=0;
    return (dt,s)=>{
      let next;
      for(const [i,a] of list.entries()){
        const {q,page,loose}=a,t=s.clock*2+i*2;
        if(!range(s,q,41))continue;
        for(let j=0;j<loose.length;j++){
          const u=t*.68+1.47*j+i*2,f=loose[j];
          f.position.set(-q.side*.77+1.5*cos(u),1.15+1.06*sin(u),j*1.58-4+1.1*sin(t*.44+j));
          f.rotation.set(t+j,sin(u),u*1.6)
        }
        page.position.set(0,1.67+.25*sin(t),0);page.rotation.set(.28*sin(t),.35*cos(t),.25*sin(t*2));
        if(!page.visible||finished)continue;
        if(dist(s.p,q)<1.19&&abs(q.y-s.p.y)<.79&&nav.line(s.p.x,s.p.z,q.x,q.z,.3,s.p.y)){
          page.visible=false;got++;sound.play('swing',q.side*.19);
          if(got===2)return complete('捞回两张朱印书页','顺子|藏书的夹道，画在这张纸背上。');
          return {toast:'接住一页 · 再接一页',slow:true}
        }
        if(gap(s.p,q)>-1.15&&dist(s.p,q)<20&&!next&&nav.line(s.p.x,s.p.z,q.x,q.z,.41,s.p.y))next=q
      }
      if(next)return cue('接朱印书页 '+got+'/2 · '+side(next)+'前方 '+Math.ceil(dist(s.p,next))+' 米')
    }
  }
  // Eighteen. Read the striped pennant through iron sights. The second
  // post uses the enemy's new colours; the plain flag is a decoy.
  function watch(){
    const flip=id===216;
    const q=mark(52,flip?[-3.3,-2.6,2.9,2,-1.6]:[3.3,2.6,-2.9,-2,1.6]);
    if(!q)return;
    const b=mark(q.m+11,[-q.side,-Math.sign(q.side)*1.6]);
    const flag=standard(frame(q),flip?blue:red,true);
    const falseFlag=b&&standard(frame(b),flip?red:blue);
    const target=V(q.x-q.v*.49,q.y+2.58,q.z+q.u*.49);
    let steady=0;
    return (dt,s)=>{
      flag.wave(s.clock);falseFlag?.wave(s.clock+2);
      if(finished){flag.g.position.y=max(-.6,flag.g.position.y-dt*2);return}
      if(!range(s,q,39))return;
      const ray=s.aim,d=ray.origin.distanceTo(target),scope=s.ads>.52;
      const on=scope&&ray.distanceToPoint(target)<.46+d*.027&&sight(ray.origin,target);
      steady=on?steady+dt:max(0,steady-3*dt);
      if(steady>=.73)return complete('辨出换岗暗号',
        flip?'顺子|改挂蓝旗了。赶在下一班前头走！':'顺子|金边红旗，墙头换防了。');
      if(steady)return cue('看清旗号 · '+Math.floor(steady*100/.73)+'%');
      return cue('用瞄具看稳'+side(q)+'侧金纹'+(flip?'蓝':'红')+'旗 · 别开枪')
    }
  }
  // Nineteen. A second horse mimics the hoofbeats. Test the echo with
  // a full stop, then back away. Count actual metres, not joystick inputs.
  function echo(){
    const q=mark(51);if(!q)return;
    const g=frame(q),col=0x472d1f;
    for(let j=0;j<10;j++){
      const m=point(q.m+3-j*.87,j%2?-.27:.27);
      if(!m)continue;
      const u=frame(m);
      part(u,new T.TorusGeometry(.084,.022,5,13,PI*1.54),col,0,.021,0)
         .rotation.set(-PI/2,0,-.88+.21*sin(j*6))
    }
    const broken=box(g,wood,.84,.104,0,.104,.084,1.65);
    broken.rotation.y=.16;
    box(g,brass,.99,.108,.735,.114,.098,.105);
    let waiting=0,stop=null,beat=0;
    return (dt,s)=>{
      if(finished||!range(s,q,stop?31:21)||gap(s.p,q)<-7)return;
      if(!stop){
        if(s.speed<.33)waiting+=dt;
        else{
          waiting=0;beat-=s.speed*dt;
          if(beat<=0){sound.play('step',-.87);beat=1.92}
        }
        if(waiting>.56){
          stop={x:s.p.x,z:s.p.z};sound.play('step',-.81);
          return {line:'顺子|它也停了。试着往后退。',slow:true}
        }
        return cue('听见两拨蹄声 · 收缰停稳')
      }
      const backed=(stop.x-s.p.x)*q.u+(stop.z-s.p.z)*q.v;
      if(backed>=1.45&&abs((s.p.z-stop.z)*q.u-(s.p.x-stop.x)*q.v)<3)
        return complete('试出伏骑','顺子|听，没跟着退。有人等着咱们呢。');
      if(backed<-3||dist(stop,s.p)>6){waiting=0;stop=null;return}
      return cue('沿原路后退两步 · '+Math.max(.1,1.45-backed).toFixed(1)+' 米')
    }
  }
  // Twenty. He keeps his own waist token either way. A discarded pass
  // can mislead the patrol, or he can steady his passenger and save smoke.
  function badge(){
    const q=sideRoad();if(!q)return;
    const g=frame(q);
    rod(g,wood,0,.72,0,.088,1.44);
    rod(g,brass,0,1.39,0,.098,.07);
    box(g,wood,0,1.51,0,1.19,.098,.148);
    const tokens=[];
    for(let j=-1;j<=1;j++){
      const a=new T.Group();a.position.set(j*.417,1.55,.11);g.add(a);
      const h=.34+.10*sin(23*j);
      rod(a,j?red:blue,0,-h/2,0,.019,h);
      const plate=box(a,j?brass:amber,0,-h-.22,0,.235,.399,.044,!j);
      print(plate,'pass'+j,128,224,ctx=>{
        ctx.fillStyle=j?'#cca058':'#ffce74';ctx.fillRect(0,0,128,224);
        ctx.lineWidth=4;ctx.strokeStyle='#895329';ctx.strokeRect(6,6,116,212);
        inscription(ctx,['值更','随驾','御马'][j+1],31,111,63,'#421e12')
      },!j);
      ring(a,iron,0,-h-.055,.028,.032,.009);
      box(a,red,0,-h-.364,.023,.076,.018,.004,true);
      tokens.push({a,plate})
    }
    return (dt,s)=>{
      for(let j=0;j<3;j++)tokens[j].a.rotation.z=.19*sin(s.clock*3.5+j*3.84);
      if(finished||!range(s,q,23)||gap(s.p,q)<-4)return;
      if(s.smoke){
        tokens[1].a.visible=false;
        return complete('借烟抛下旧牌','顺子|随他们追那块牌子去。奴才这块还在。',{cover:8})
      }
      if(s.duck){
        return complete('掖好衣襟 · 体力恢复 35','顺子|这块牌子硌着您了。奴才收好。',{reward:false,hp:35,cover:5})
      }
      return cue('C 伏低回气 · 或 G 放烟丢旧牌引敌')
    }
  }

  // Twenty-one. The powder runs across the path. A jump counts only if
  // the horse is genuinely above the burning line when it passes over it.
  function wick(){
    const q=mark(id===246?49:65);
    if(!q)return;
    let spark=[];
    for(let j=-5;j<=5;j++){
      const m=point(q.m,j*.29);
      if(!m||abs(q.y-m.y)>.42)continue;
      const g=frame(m);
      box(g,iron,0,.047,0,.35,.067,.13);
      box(g,seal,0,.082,0,.29,.028,.056,true);
      const o=part(g,new T.OctahedronGeometry(.053),j%2?amber:seal,0,.13,0,true);
      spark.push(o);
      box(g,amber,0,.11,0,.023,.13,.027,true).rotation.z=.32;
      box(g,wood,0,.047,.1,.27,.044,.091).rotation.y=.14*sin(j)
    }
    for(let sign of [1,-1]){
      const a=point(q.m,sign*1.74);if(!a)continue;
      const g=frame(a);
      rod(g,wood,0,.31,0,.229,.61);
      for(let y of [.114,.491])rod(g,iron,0,y,0,.242,.058);
      rod(g,iron,0,.618,0,.179,.025);
      rod(g,red,0,.649,0,.093,.049)
    }
    let before=null,hissed=false;
    return (dt,s)=>{
      const d=gap(s.p,q);
      if(!range(s,q,30))return;
      for(let j=0;j<spark.length;j++){
        const o=spark[j],k=(s.clock*2.37+.412*j)%1;
        o.position.y=.142+.74*k*k;o.position.z=sin(k*4+j)*.17;
        o.rotation.z=.57*cos(j*1.62)+.36*sin(s.clock*8+j);
        o.scale.set(1-k,2.8*(1-k),1-k)
      }
      if(finished)return;
      if(!hissed&&d<15){sound.play('flame');hissed=true}
      if(before!==null&&before>0&&d<=0&&dist(s.p,q)<1.99){
        if(s.air&&s.p.y-nav.floor(s.p.x,s.p.z,q.y)>.17)
          return complete('越过火捻 · 枣红没惊','顺子|对，枣红！再这么走！',{cover:6});
        sound.play('impact');finished=true;return
      }
      before=d;
      if(d>.07){
        if(d<max(2.6,s.speed*.61))return cue('现在跳！');
        return cue('火捻 '+Math.ceil(d)+' 米 · 往前跑，近了再跳')
      }
    }
  }
  // Twenty-two. Four distant calls, then a gap. A rider must cross the
  // whole lane in the gap. Lamps echo the calls when audio is disabled.
  function bugle(){
    const q=mark(id===267?44:75,[2.2,-2.2,1.7,-1.7]),length=7.5;
    if(!q)return;
    const g=frame(q);
    rod(g,wood,0,1.33,0,.085,2.66);
    box(g,wood,0,2.61,0,2.23,.123,.164);
    const lamps=[];
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.544;
      rod(g,brass,x,2.53,0,.019,.147);
      rod(g,red,x,1.78,0,.033,.219);
      for(let y of [1.92,2.421]){
        rod(g,iron,x,y,0,.156,.068);rod(g,brass,x,y+.01,0,.16,.012)
      }
      const lamp=part(g,new T.SphereGeometry(.22,18,12),0xff922e,x,2.17,0,true);lamp.scale.y=1.34;
      print(lamp,'lantern',256,192,ctx=>{
        ctx.fillStyle='#ff8b24';ctx.fillRect(0,0,256,192);
        ctx.fillStyle='#702405a3';for(let i=0;i<16;i++)ctx.fillRect(i*16,0,1.55,192);
        ctx.fillStyle='#ffe59e';for(let y of [55,127])ctx.fillRect(0,y,256,5)
      },true);
      lamps.push(lamp)
    }
    const hot=lamps[0].material;
    const dull=part(g,new T.BoxGeometry(.1,.1,.1),0x68251b,0,1,0).material;
    for(const lamp of lamps)lamp.material=dull;
    const period=id===258?.91:.74,duration=period*4+2.94;
    let cycle=0,previous=-1,was=null,inside=false;
    return (dt,s)=>{
      if(!range(s,q,38)||finished||s.progress>q.m+11)return;
      if(q.m-s.progress>19||gap(s.p,q)>19||abs(right(s.p,q)+q.side)>6)return cue('前方四路传号 · 灯架六米外停马');
      cycle=(cycle+dt)%duration;
      const count=min(4,Math.floor(cycle/period));
      if(previous!==count){
        if(count<4)sound.play('horn',[-.91,.91,-.6,.6][count]);
        else sound.play('dodge');
        for(let j=0;j<4;j++)lamps[j].material=count<4&&j<=count?hot:dull;
        previous=count
      }
      const d=gap(s.p,q);
      if(count<4)inside=false;
      else if(was!==null&&was>length/2&&d<=length/2&&abs(right(s.p,q)+q.side)<4)inside=true;
      was=d;
      if(d<-length/2){
        if(inside&&dist(s.p,q)<8)return complete('抢过传令口','顺子|他们还在等南边回号呢。');
        finished=true;return
      }
      if(d<length/2&&!inside)return cue('已入灯内 · 可后退等灯灭');
      return count===4?cue('灯灭！冲过灯架 '+Math.ceil(d+length/2)+' 米'):
        cue('号响 '+(count+1)+'/4 · '+(d<10?'收缰！等灯灭':'灯架六米外停马'))
    }
  }
  // Twenty-three. The side screen is tied up with a bronze catch. Intersect
  // the real, clipped bullet segment, not an unbounded camera ray.
  function lock(){
    const q=sideRoad();if(!q)return;
    const g=frame(q),canvas=new T.Group();g.add(canvas);canvas.position.y=2.67;
    for(let j of [-1,1]){
      rod(g,wood,j*.82,1.44,0,.073,2.88);
      for(let y of [.29,2.68])rod(g,brass,j*.82,y,0,.091,.094)
    }
    box(g,wood,0,2.77,0,1.92,.14,.15);
    const fabric=box(canvas,blue,0,-1.15,0,1.48,2.3,.084);
    print(fabric,'blind',128,192,ctx=>{
      ctx.fillStyle='#314455';ctx.fillRect(0,0,128,192);
      ctx.fillStyle='#162536';for(let i=0;i<24;i++)ctx.fillRect(0,i*8,128,1);
      ctx.strokeStyle='#ba9359';ctx.lineWidth=2;ctx.strokeRect(12,16,104,160)
    });
    for(let j of [-1,1])box(canvas,brass,j*.66,-1.15,0,.037,2.27,.095);
    box(canvas,wood,0,-2.32,0,1.6,.091,.091);
    canvas.scale.y=.119;
    const drop=new T.Group();g.add(drop);
    for(let j=0;j<5;j++){
      const link=ring(drop,j%2?iron:brass,0,2.64-j*.114,.127,.062,.018);
      link.rotation.y=.82*(j%2?1:-1);link.scale.y=1.38
    }
    ring(drop,brass,0,2.017,.139,.154,.046);
    box(drop,seal,0,1.822,.124,.47,.373,.152,true);
    const boss=rod(drop,amber,0,1.822,.235,.151,.086);boss.rotation.x=PI/2;
    ring(drop,iron,0,1.822,.281,.109,.022);
    box(drop,iron,0,1.824,.297,.059,.122,.041);
    const target=V(q.x-.235*q.u,q.y+1.822,q.z-.235*q.v);
    let slide=0;
    return (dt,s)=>{
      if(finished){
        slide=min(1,slide+dt*1.86);
        drop.position.y=-1.6*slide*slide;drop.rotation.z=slide*.31;
        canvas.scale.y=.119+.881*slide*slide;
        if(slide===1){sound.play('impact');drop.visible=false;run=null}
        return
      }
      if(!range(s,q,34))return;
      const d=s.aim.origin.distanceTo(target),b=s.bullet;
      let hit=false;
      if(b){
        const ab=V(0,0,0).subVectors(b.to,b.from);
        const f=V(0,0,0).subVectors(target,b.from).dot(ab)/max(.0001,ab.lengthSq());
        hit=f>=0&&f<=1&&ab.multiplyScalar(f).add(b.from).distanceTo(target)<.34+d*.007
      }
      const focused=s.aim.distanceToPoint(target)<.42+d*.01;
      const struck=s.bash&&dist(s.p,q)<2.31&&focused&&sight(s.aim.origin,target);
      if(hit||struck){
        sound.play('block');
        return complete('侧帘落下','顺子|门口的枪瞧不见咱们了，走！',{cover:8})
      }
      return cue(focused?'准星压住锁扣 · 开火':side(q)+'侧红锁扣 · 开枪打落遮帘')
    }
  }
  return {reset,tick}
}
