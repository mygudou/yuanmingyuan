// 护驾道上的八种遭遇。道具只随当前路段存在。绕行、错过、不开枪都能继续走。
// 以马和实物的相对位置判定，不拿引路进度当作命中，切弯或折返也不会隔墙触发。
// Sample the crossing between frames. A turn across the end of the
// line is different from landing on it, even with a large time step.
function gardenFusePath(){
  let prior=null;
  return (d,side,height)=>{
    const a=prior;prior={d,side,height};
    if(!a||a.d<=0||d>0)return '';
    const t=a.d/(a.d-d),lateral=Math.abs(a.side+(side-a.side)*t);
    if(lateral>=2.03)return 'around';
    const clearance=a.height+(height-a.height)*t;
    return clearance>(lateral>1.43?.71:.17)?'over':'caught'
  }
}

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
  function mark(m,sides=[0],eye=1.7,limits={}){
    const {start=22,tail=30,sightline=13}=limits;
    const target=max(start,min(total-tail,m));
    // Sample the usable stretch on this side of a bend. Shorter routes
    // still need a line of sight, a full reaction window and a way out.
    for(let i=0;i<=2*Math.ceil(total-tail-start);i++){
      const t=target+(i%2?1:-1)*Math.ceil(i/2);
      if(t<start||t>total-tail)continue;
      const center=point(t),back=point(t-sightline);
      if(!center||!back)continue;
      if((center.x-back.x)*center.u+(center.z-back.z)*center.v<sightline*.7)continue;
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
      // The playable part ends in a hairpin. Use the broad straight
      // before it. Leave time to steer back across for the next sheet.
      const start=list.length?list.at(-1).q.m+11:12;
      const q=mark(15+15*i,[f*1.73,f*1.46,-f*1.78,-f*1.45],1.67,{start,tail:10,sightline:9});
      if(!q)continue;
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
          const folio={side:Math.sign(q.side),sheet:page.children[0]};
          if(got===2){
            // The spare sheet joins the loose pages once both are caught.
            for(const rest of list)if(rest.page.visible){
              const leaf=rest.page.children[0];
              leaf.material=rest.loose[0].material;leaf.scale.setScalar(.72)
            }
            return complete('捞回两张朱印书页','顺子|藏书的夹道，画在这张纸背上。',{folio})
          }
          return {toast:'接住一页 · 再接一页',slow:true,folio}
        }
        if(gap(s.p,q)>-1.15&&dist(s.p,q)<20&&!next&&nav.line(s.p.x,s.p.z,q.x,q.z,.41,s.p.y))next=q
      }
      if(next)return {...cue('接朱印书页 '+got+'/2 · '+side(next)+'前方 '+Math.ceil(dist(s.p,next))+' 米'),busy:s.speed>.28}
    }
  }
  // Eighteen. Read the striped pennant through iron sights. The second
  // post uses the enemy's new colours; the plain flag is a decoy.
  function watch(){
    const flip=id===216;
    const q=flip
      ?mark(26,[-2.6,2.5,-1.65,1.65,-1.26,1.26],2.58,{start:18,tail:15})
      :mark(52,[3.3,2.6,-2.9,-2,1.6],2.58);
    if(!q)return;
    const b=mark(q.m+11,[-q.side,-Math.sign(q.side)*1.6,-Math.sign(q.side)*1.27],2.58,
      {start:q.m+6,tail:7,sightline:8});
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
      const hint=steady?'看清旗号 · '+Math.floor(steady*100/.73)+'%':'用瞄具看稳'+side(q)+'侧金纹'+(flip?'蓝':'红')+'旗 · 别开枪';
      return {...cue(hint),watching:true}
    }
  }
  // Nineteen. On the approach a hoofbeat stirs the reeds a little
  // *after* our actual step. Hold still long enough to hear the bit.
  // On the bridge itself the player gets to test the two rhythms.
  function echo(){
    const q=mark(id===225?40:49,id===225?[-1.24,-.91,1.12]:[-3.45,-2.56,-1.46,1.24],.91);
    if(!q)return;
    const g=frame(q),col=0x674833;
    for(let j=0;j<9;j++){
      const m=point(q.m+2-j*.81,j%2?-.27:.27);
      if(!m)continue;
      const u=frame(m);
      part(u,new T.TorusGeometry(.084,.022,5,13,PI*1.54),col,0,.027,0)
         .rotation.set(-PI/2,0,-.88+.21*sin(j*6))
    }
    const reeds=new T.Group();g.add(reeds);
    const art=makeGardenModeler(T,new T.MeshBasicMaterial({vertexColors:true}))(reeds,({add,orb})=>{
      for(let i=0;i<53;i++){
        const h=1+.53*sin(7*i),x=.63*cos(i*21.22),z=.32*sin(i*21.22),a=.44*sin(2.45*i);
        add(new T.ConeGeometry(.039,h,5),i%2?0x515430:0x69602e,x,h*.5,z,.3*cos(i),0,a);
        if(i%3===0)orb(0xd5994d,x-h*.49*a,h*.92,z,.044,.132,.04)
      }
    });
    meshes.add(art.geometry);materials.set('reeds',art.material);
    const flock=Array.from({length:8},(_,j)=>{
      const blade=box(g,j%3?0xdfaa56:0xffdb8d,0,0,0,.092,.032,.19,true);
      blade.visible=false;return blade
    });
    let waiting=0,reply=0,age=9,heard=0;
    return (dt,s)=>{
      age+=dt;
      reeds.rotation.z=.033*sin(s.clock*2.4)+.36*sin(13*age)*Math.exp(-4*age);
      for(const [i,o] of flock.entries()){
        const k=min(1,age*(.75+.27*sin(i))+.032*i);
        o.visible=k<1;
        if(o.visible){
          o.rotation.set(i+8*k,i,7*k);
          o.position.set((.46+k*1.39)*sin(i*17),.77*(1-k)+sin(k*PI)*(1.56+.54*cos(i*11)),.31*cos(i*2))
        }
      }
      if(finished||!range(s,q,18)||gap(s.p,q)<-4)return;
      const dir=s.aim.direction,dx=q.x-s.p.x,dz=q.z-s.p.z;
      const pan=(dir.x*dz-dir.z*dx)/(hypot(dx,dz)||1);
      if(reply>0){
        reply-=dt;
        if(reply<=0){
          heard++;age=0;
          sound.play('shoeFar',pan,{back:-.76})
        }
      }
      if(s.hoof&&reply<=0&&age>.26)reply=.31;
      if(!s.ride||s.advantage||!heard)return;
      waiting=s.speed<.32?waiting+dt:0;
      if(waiting>=1.52){
        sound.play('clasp',pan,{back:-.76});age=0;
        return complete('芦苇里响了一下',id===225?'顺子|铁嚼子。先贴着墙根走。':'顺子|像是铁嚼子。过桥得小心。')
      }
      return {listening:true,busy:waiting>.12||heard===1&&s.speed>.32,hint:waiting>.32?'别出声……':'芦花在抖 · 收缰停稳，听一听',slow:true}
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
      if(s.casting||s.smoke){
        tokens[1].a.visible=false;
        return complete('借烟抛下旧牌','顺子|随他们追那块牌子去。奴才这块还在。',{cover:8})
      }
      if(s.duck){
        return complete('掖好衣襟 · 稳住后座','顺子|这块牌子硌着您了。奴才收好。',{reward:false,hp:35,cover:5})
      }
      return cue(s.smokeWait?'C 伏低回气 · 收好腰牌':'C 伏低回气 · 或 G 放烟丢旧牌引敌')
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
    // A length of the first cord can be seen from the saddle as it
    // runs up the bank. The garden's own floor determines each point.
    let tail=null,tinder=null;
    if(id===246){
      const pts=[];
      for(let n=0;n<=32;n++){
        const t=n*.44,w=.35*sin(t*1.46)+min(1,t/6)*1.51;
        const x=q.x+q.u*t-q.v*w,z=q.z+q.v*t+q.u*w;
        const y=nav.floor(x,z,q.y);
        if(!Number.isFinite(y)||y<-.1||n&&abs(pts[n-1].y-y)>.45)break;
        pts.push(V(x,y+.067,z))
      }
      if(pts.length>2){
        tail=new T.CatmullRomCurve3(pts);
        part(root,new T.TubeGeometry(tail,pts.length*2,.035,5,false),0x9e3921,0,0,0,true);
        tinder=part(root,new T.OctahedronGeometry(.085),amber,0,0,0,true);
        tinder.visible=false
      }
    }
    // Soft light at the two ends of the actual line, not a screen arrow.
    const cloth=document.createElement('canvas');cloth.width=cloth.height=64;
    const c=cloth.getContext('2d'),halo=c.createRadialGradient(32,32,0,32,32,32);
    for(const [r,tint] of [[0,'#fffed2'],[.16,'#ffd762'],[.41,'#ff6a18ce'],[1,'#ea480000']])halo.addColorStop(r,tint);
    c.fillStyle=halo;c.fillRect(0,0,64,64);
    const glow=new T.SpriteMaterial({map:new T.CanvasTexture(cloth),transparent:true,depthWrite:false,toneMapped:false});
    materials.set('fuse',glow);
    const jets=[];
    for(const side of [-1,1]){
      const a=point(q.m,side*1.22);if(!a)continue;
      const base=frame(a);
      for(let n=0;n<5;n++){
        const o=new T.Sprite(glow);
        base.add(o);jets.push({o,n,side})
      }
    }
    const crossing=gardenFusePath();
    let hissed=false,burst=-1,jumped=false;
    return (dt,s)=>{
      const d=gap(s.p,q),side=abs(right(s.p,q));
      if(!range(s,q,30))return;
      const close=side<2.03&&d>0&&d<8;
      const ready=close&&d<max(s.ride?2.64:1.85,s.speed*.64);
      if(d>8||side>=2.03)jumped=false;
      if(close&&!ready&&s.air)jumped=true;
      // The horse hides the low ignition cord at the jump. Two brighter,
      // taller jets at the ends frame it above the ears before takeoff.
      if(burst>=0)burst+=dt;
      const flare=burst;
      if(tinder){
        const t=min(1,max(0,.18-d*.068));
        tinder.visible=t<1&&t>0;
        if(tinder.visible){tail.getPoint(t,tinder.position);tinder.position.y+=.055}
      }
      for(const {o,n,side} of jets){
        const k=(s.clock*1.36+n*.2+side*.06+1)%1;
        const h=close?(ready?1.85:1.3):.57;
        if(burst<0){
          o.position.set(.06*sin(5*k+s.clock)+side*.05,.17+h*k*k,-k*.14);
          const size=(1-.65*k)*(close?.32:.21);
          o.scale.set(size,size*(1.8+k),1)
        }else{
          o.visible=flare<.78;
          const size=max(0,.34-.41*flare);
          o.position.set(side*(.4-flare*.71),.21+(7.4+n*.55)*flare-7.7*flare*flare,-(6.2+n)*flare);
          o.scale.set(size,size*1.9,1)
        }
      }
      for(let j=0;j<spark.length;j++){
        const o=spark[j],k=(s.clock*2.37+.412*j)%1;
        const high=close&&(j<2||j>=spark.length-2);
        if(burst>=0){
          o.visible=flare<.86;
          if(!o.visible)continue;
          const f=j*3.14+.8;
          o.position.y=.19+(7.4+1.04*(j%4))*flare-7.7*flare*flare;
          o.position.z=-(8.7+2.6*sin(j*1.8))*flare;
          o.position.x=cos(f)*.83*flare;
          o.scale.set(.86,1.4,.86).multiplyScalar(1-flare*.93)
        }else{
          o.position.y=.142+(high?(ready?1.94:1.54):.74)*k*k;
          o.position.z=sin(k*4+j)*.17;
          o.scale.set(1-k,high?4.4:2.8*(1-k),1-k)
        }
        o.rotation.z=.57*cos(j*1.62)+.36*sin(s.clock*8+j)
      }
      if(finished)return;
      if(!hissed&&d<15){sound.play('flame');hissed=true}
      const height=s.air?s.p.y-nav.floor(s.p.x,s.p.z,q.y):0;
      const result=crossing(d,right(s.p,q),height);
      if(result==='around'){
        return complete('绕开药桶 · 火捻还在烧','',{wick:result,reward:false,cover:0})
      }
      if(result==='caught'){
        burst=0;sound.play('impact');
        return complete(s.ride?(jumped?'落得早了，踩着火捻了':'踩着火捻了 · 枣红一惊'):'靴底一烫 · 火星溅开了','',
          {wick:result,reward:false,cover:0})
      }
      if(result==='over'){
        return complete(s.ride?(id===246?'跃过火捻 · 引线朝桥下去了':'越过火捻 · 枣红没惊'):'跨过火捻',
          s.ride?'顺子|对，枣红！再这么走！':'',{wick:result,cover:6})
      }
      if(d<=0)return;
      const hint=side>=2.03&&d<11?'从桶边绕开 · 别碰火捻':
        s.air?'越过火线':ready?(s.mobile?'现在跳 · 点「跳跃」':'现在跳 · 空格'):
        '火捻 '+Math.ceil(d)+' 米 · '+(id===246&&d>8?'可绕开两端':'等两侧火星蹿高再跳');
      return {hint,slow:true,busy:d<15}
    }
  }
  // Twenty-two. Four distant calls, then a gap. A rider must cross the
  // whole lane in the gap. Lamps echo the calls when audio is disabled.
  function bugle(){
    const sides=id===267?[-2.6,-2.2,-1.8]:[2.2,-2.2,1.7,-1.7];
    const q=mark(id===267?39:46,sides,2.15,{start:31,tail:17}),length=7.5;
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
      if(d>10)return cue('四灯齐灭才过 · 靠到灯架前六米');
      const hint=count===4?'灯灭！冲过灯架 '+Math.ceil(d+length/2)+' 米':'号响 '+(count+1)+'/4 · 收缰！等灯灭';
      return {...cue(hint),busy:true}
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
