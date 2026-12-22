// 宫门溃军、殿后侍卫和避难者。角色只跟随战役时钟，不向存档写入临时状态。
function makeRout(T,layer,nav,personFactory,path,{cam,streets,sound,actors,clearShot}={}){
  const {sin,cos,min,max,atan2,hypot,PI,exp}=Math;
  const clamp=(v,l,h)=>min(h,max(l,v)),smooth=v=>(v=clamp(v,0,1),v*v*(3-2*v));
  const root=new T.Group(),cache=[];
  root.name='大宫门 · 溃军';layer.add(root);
  // 敞院中三股散逃、门内三人相续冲下石阶。中线是玩家向北的主路。
  const outer=[
    [4.69,667.93,1233.4, 667.12,1238.7, 662,1243, 649,1260, 646,1281],
    [4.12,670.44,1230.87, 672.24,1236.1, 682,1237.2, 694,1246, 704,1256, 708,1279],
    [5.13,667.4,1227.4, 665,1230.7, 656,1234, 648,1235, 641.5,1242.5, 640,1266],
    [4.81,672.4,1225.3, 675,1228.3, 681,1230.3, 694,1231, 696,1246.3, 702,1254, 708,1279],
    [4.42,665.5,1221.4, 662.5,1225, 655.7,1225.4, 647,1226, 642,1235, 640,1258],
    [5.06,670,1219.8, 670.6,1223, 671,1230, 671.85,1236.8, 671,1244, 688,1277],
    [4.59,668.44,1215.6, 668.43,1218.4, 667,1223, 663,1228, 655,1230, 642,1235, 640,1258],
    [4.28,669.59,1211.2, 669.5,1217.2, 672,1221.9, 677,1224, 688,1224.8, 695,1228, 696,1246, 709,1268],
    [4.71,668.4,1206.8, 668.36,1217.1, 667,1224.6, 667.2,1239.6, 660,1253, 649,1274]
  ];
  const courtyard=[
    [4.54,682,1181.8, 685,1177.3, 693,1172, 697,1164.35, 708.3,1164.5, 708.9,1178, 709,1197],
    [5.05,684.4,1186.1, 690.8,1192, 693,1197.5, 704,1203, 713,1204],
    [4.25,690,1182, 693.4,1175, 696,1164.1, 707,1164.2, 708,1178, 708.5,1196]
  ];
  // 一把入鞘的腰刀随步伐摆动。刀、护手和铜箍合在同一张网格上。
  const shape=[],rgb=[],edge=[],brass=0xb88a47,leather=0x39201a;
  let band=0;
  for(const [y,r,color] of [[-.7,.005,brass],[-.68,.025,brass],[-.64,.026,brass],[-.63,.025,leather],[-.16,.032,leather],[-.145,.033,brass],[-.132,.033,brass],[-.121,.032,leather],[.013,.031,leather],[.025,.033,brass],[.058,.033,brass],[.062,.066,brass],[.075,.066,brass],[.08,.017,leather],[.248,.017,leather],[.26,.023,brass],[.27,.023,brass],[.283,.002,brass]]){
    const tint=new T.Color(color);
    for(let i=0;i<10;i++){
      const a=2*PI*i/10,k=band+i,j=band+(i+1)%10;
      shape.push(sin(a)*r*.7,y,cos(a)*r-.079*max(0,-y)**2);
      rgb.push(tint.r,tint.g,tint.b);
      if(band)edge.push(k-10,j-10,k,j-10,j,k);
    }
    band+=10;
  }
  const blade=new T.BufferGeometry(),leatherwork=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.23});
  blade.setAttribute('position',new T.Float32BufferAttribute(shape,3));
  blade.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  blade.setIndex(edge);blade.computeVertexNormals();
  const vec=new T.Vector3(),elbow=new T.Vector3(),angles=[0,.31,-.31,.61,-.61,.99,-.99];
  let time=0,runners=[],event=-1;
  // 每一行单独排练步幅、转体和惊慌反应，按动作发生时刻错开负重脚。
  // 起脚相位、重心前倾、喘息、动作起点、持续、失衡方向
  const cues=[
    [.24,.146,.37,.17,.73,-1], [.71,.074,.54,.65,1.02,1],
    [.13,.088,.45,.97,.94,-1], [.46,.161,.29,.3,.81,1],
    [.84,.061,.19,1.55,.98,-1], [.39,.092,.37,1.32,1.21,1],
    [.96,.17,.32,1.93,.59,-1], [.63,.044,.2,2.43,.74,1],
    [.53,.106,.61,3.26,1.1,-1]
  ];
  const pulse=(now,at,width)=>smooth((now-at+width*.35)/(width*.41))*smooth((at+width-now)/(width*.69));
  function person(i){
    if(cache[i])return cache[i];
    const a=personFactory(317+137*i,{role:'duty',job:'empty',age:22+(i*13)%29,level:i===0||i===5||i===8?2:1});
    const g=a.g,scabbard=new T.Mesh(blade,leatherwork);
    scabbard.name='铜装腰刀';scabbard.position.set(.207,-.054,-.023);
    if(i!==2&&i!==7)a.costume.belt.add(scabbard);
    g.name='溃军 · '+(i+1);root.add(g);
    const q={a,g,scabbard,i,x:0,y:0,z:0,shield:0,brace:0,dir:0};
    // 原生衣摆与双腿继续使用实时地面解算。肩、腰、头、手用各自的拍子。
    const torso=g.userData.pillion={lean:0,twist:0,bank:0,lower:0};
    q.torso=torso;
    g.userData.storyHold=(sign,limb)=>{
      const s=limb.shoulder,w=limb.wrist;
      const sway=sin(2*PI*q.phase+.28*i);
      // 保留原生摆臂，肘腕有意收紧。握刀、护面、失足伸手各不相同。
      w.x+=sign*(.011+.028*q.flinch+.013*sway);
      w.y+=.024+.032*(.5+.5*sign*sway);
      if(sign<0&&q.shield){
        vec.set(s.x+.056,s.y+.24+.026*sway,s.z+.174);
        w.lerp(vec,q.shield);
      }
      if(sign>0&&q.brace){
        vec.set(.233+.018*sway,s.y-.328,s.z-.076);
        w.lerp(vec,q.brace);
      }
      if(i===2&&sign<0){
        // 左手收在胸前，受伤侧的肩膀下沉，避免两手向前平伸。
        vec.set(-.196-.047*sway,s.y-.18+.11*sway,s.z+.184+.131*sway);
        w.lerp(vec,.73);
      }
      if(sign>0&&i===2){
        // 一手按肋，身体向右收。
        vec.set(.075,s.y-.192,s.z+.183);
        w.lerp(vec,.72+.25*q.flinch);
      }
      if(q.stumble){
        vec.set(s.x+sign*(.32+.054*sway),s.y-.083+sign*.144*sway,s.z+.19+.05*sign);
        w.lerp(vec,q.stumble*(sign<0?.8:1));
      }
      elbow.subVectors(w,s).clampLength(0,.538);
      w.copy(s).add(elbow);
    };
    q.ground=(x,z)=>{
      const s=sin(q.dir),c=cos(q.dir);
      return clamp(nav.floor(q.x+x*c+z*s,q.z+z*c-x*s,q.y)-q.y,-.19,.19);
    };
    cache[i]=q;return q;
  }
  // 失足者的凉帽从头骨脱落。沿着来势滚落两次，停在御道东边。
  let loose,fall;
  function hat(q){
    const at=1.34;
    if(event!==0||q.i!==5||time<at)return;
    const cap=q.a.costume.hat;
    if(!fall){
      if(!loose){loose=cap.clone();loose.name='御道 · 遗帽';root.add(loose)}
      cap.updateWorldMatrix(true,false);
      const position=new T.Vector3(),orientation=new T.Quaternion();
      cap.matrixWorld.decompose(position,orientation,loose.scale);
      root.worldToLocal(position);
      const floor=nav.floor(position.x,position.z);
      fall={position,orientation,air:(1.12+Math.sqrt(1.12**2+19.62*(position.y-floor-.117)))/9.81};
      cap.visible=false;loose.visible=true;
    }
    const t=time-at,{air,position,orientation}=fall;
    const roll=max(0,t-air),flight=min(t,air),glide=(1-exp(-5*roll))/5;
    const travel=flight+glide;
    const x=position.x-.37*travel,z=position.z+2.58*travel;
    const ground=nav.floor(x,z);
    const rise=roll<.34?.5*9.81*roll*(.34-roll):roll<.5?.5*9.81*(roll-.34)*(.5-roll):0;
    const tilt=(1-smooth(roll/.66))*(.34*cos(roll*19)+.22);
    loose.position.set(x,roll>0?ground+.067+.063*tilt+rise:position.y+1.12*t-4.905*t*t,z);
    loose.quaternion.copy(orientation);
    loose.rotateX(travel*7.88);loose.rotateZ(-travel*3.74);loose.rotateY(travel*6);
    if(roll>0){
      const rest=new T.Quaternion().setFromEuler(new T.Euler(.23*tilt,1.18,PI-.69*tilt,'YXZ'));
      loose.quaternion.slerp(rest,smooth(roll/.49));
      loose.position.y+=.119*smooth(roll/.29);
    }
  }
  function pose(q,dt){
    const i=q.i,t=time+i*.357,d=q.dir;
    const [,lean,breath,beat,duration,side]=cues[i];
    const panic=q.flinch=max(pulse(time,beat,duration),smooth(q.shock/.48)*.83);
    const sway=sin(q.phase*2*PI),thump=cos(4*PI*q.phase-.32);
    q.stumble=i===5?pulse(time,1.51,.59):i===0?.74*pulse(time,.42,.47):i===7?.53*panic:0;
    q.shield=i===0||i===3||i===6||i===8?panic*.93:i===5?.82*pulse(time,.97,.42):0;
    q.brace=i===1||i===4?.8+.075*sway:i===8?.6*(1-panic):0;
    q.torso.lean=lean+.027*thump+.092*panic+.109*q.stumble;
    q.torso.bank=.072*q.bank+.043*sway+side*(.088*panic+.103*q.stumble);
    q.torso.twist=.086*sway+.067*q.bank+.146*side*panic;
    q.g.position.set(q.x,q.y,q.z);q.g.rotation.y=d;
    q.scabbard.rotation.x=.846+.123*sin(q.phase*4*PI+.83)+.101*panic;
    q.scabbard.rotation.z=.091+.046*sway;
    q.a.pose({time:t,dt,ground:q.ground,phase:q.phase,speed:q.speed,turn:q.bank,
        lower:.021+.115*panic+.18*q.stumble+.024*sin(5*t),look:.092*sin(t*3.34)+.2*q.bank+.205*panic*side,
        speak:breath*(.24+.18*sin(11*t))+.36*panic,greet:.013+.24*panic});
    hat(q);
  }
  // 过路人物不随任务点刷新。先在前方的园路选好一条真的能走的退路，
  // 逆着人流经过，跑出视野或退入掩体后才回收。整个战役共用六个角色。
  const passers=new Map(),takingRefuge=new T.Group(),meet=makeRoadEncounter(T,takingRefuge);
  takingRefuge.name='残兵与流人';layer.add(takingRefuge);
  const specs={
    sowar:['duty',35,'empty','在山石背后迷路的锡克骑兵'],
    priest:['records',47,'empty','随军神父'],
    thief:['gardener',27,'empty','偷拿铜炉的本地人'],
    wounded:['duty',34,'empty','倒地讨饶的伤兵'],
    merciful:['duty',23,'empty','故意看向湖面的哨兵'],
    maid:['maid',24,'empty','箱后的宫女'],
    lantern:['attendant',19,'empty','提灯找人的小太监'],
    guard:['duty',37,'empty','殿后的侍卫'],
    book:['records',52,'album','抢出文簿的书吏'],
    garden:['gardener',32,'basket','提筐避乱的花匠'],
    shore:['boatman',28,'empty','弃舟上岸的船夫']
  };
  const angle=(a,b)=>atan2(b.x-a.x,b.z-a.z),turn=a=>atan2(sin(a),cos(a));
  const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
  const point=(x,z,y)=>({x,z,y:nav.floor(x,z,y)});
  const clear=(x,z,y)=>nav.clear(x,z,y,.29)&&(!streets||streets.free(x,z,.33));
  const gaze=new T.Vector3();
  function offscreen(q){
    if(!cam)return false;
    gaze.set(q.x,q.y+.94,q.z).project(cam);
    return gaze.z>1||gaze.z< -1||Math.abs(gaze.x)>1.22;
  }
  function walker(role){
    if(passers.has(role))return passers.get(role);
    const [job,age,carry,name]=specs[role];
    if(role==='wounded'||role==='merciful'){
      const soldier=actors.soldier(role==='wounded'?14:16);
      const g=soldier.root;g.name=name;g.visible=false;takingRefuge.add(g);
      const q={g,role,soldier};passers.set(role,q);return q
    }
    const a=personFactory(415+age*57,{role:job,age,job:'empty',level:role==='guard'?2:1});
    const g=a.g;g.name=name;g.visible=false;takingRefuge.add(g);
    const body=g.userData.pillion={lean:0,bank:0,twist:0};
    const q={a,g,body,role,shield:0};
    if(role==='guard'){
      // 与顺子同一副火器骨架，枪托、手腕和枪口效果跟随真实肩膀。
      q.arm=actors.gun();q.arm.bind(g);g.add(q.arm.root);
    }else{
      a.carry(carry);
      if(role==='shore')g.userData.storyHold=(sign,l)=>{
        if(sign<0)l.wrist.lerp(vec.set(-.15,1.51,.231),q.shield);
      };
    }
    q.ground=(x,z)=>{
      const s=sin(q.dir),c=cos(q.dir);
      return clamp(nav.floor(q.x+x*c+z*s,q.z+z*c-x*s,q.y)-q.y,-.16,.16);
    };
    passers.set(role,q);return q;
  }
  function act(q,dt){
    const {a,g,age,phase,speed,panic,body,arm}=q;
    if(q.soldier){
      const hurt=q.role==='wounded',m=q.meet?.state;
      const avert=!hurt&&m?.seen&&!m.flared?min(1,m.wait*1.33):m?.spared?1:0;
      g.position.set(q.x,q.y,q.z);g.rotation.y=q.dir+q.side*avert*1.41;
      q.soldier.pose({time:age,move:clamp(speed/4,0,1),pitch:hurt?-.52:-.25-avert*.38,
        trauma:3.2,down:hurt?1:0,wounded:hurt,stun:m?.mode==='fear'?.46:0,
        plead:hurt?.38+.51*(m?.gesture||0)+.094*sin(age*3.25):0});
      return
    }
    const beat=sin(phase*2*PI),run=smooth(speed/3.8),ready=q.aim;
    const tremor=sin(age*4.17+q.seed);
    const bump=arm&&q.fired?max(0,1-(age-q.fired)/.39):0;
    q.shield=panic*.94;
    body.lean=.15*run+.18*panic+.035+.028*tremor-.09*bump;
    body.twist=.089*beat*run+.059*tremor-.19*ready;
    body.bank=.059*beat*run+.076*panic*q.side+.058*q.turn;
    g.position.set(q.x,q.y,q.z);g.rotation.y=q.dir;
    if(q.meet)meet.pose(q);
    if(arm){
      arm.root.position.set(-.105+.033*run*beat,1.04+.309*ready+.025*tremor,.177-.115*ready);
      arm.root.rotation.set(.31*(1-ready),.78*(1-ready),-.082*(1-ready),'YXZ');
      arm.pose({time:age,move:run,pitch:q.pitch*ready,fire:bump});
    }
    const glance=arm?-.13*ready:q.side*.53*pulse(age,q.started===undefined?1.04:q.started+1.04,.84);
    a.pose({time:age+q.seed,dt,phase,speed,turn:q.turn,ground:q.ground,
      lower:.13*panic+.027*tremor+(q.meet&&q.role==='maid'&&!q.running?.167+.18*q.meet.state.gesture:0),look:glance+.17*q.turn+.066*tremor,speak:.15*panic+.07*run});
  }
  // 检查脚下每一步。前方有墙、深水、街垒或高差时就换另一条巷子。
  function corridor(origin,d,len){
    const s=sin(d),c=cos(d);let prev=origin;
    for(let i=1;i<=Math.ceil(len/.49);i++){
      const v=min(len,i*.49),x=origin.x+s*v,z=origin.z+c*v;
      if(!clear(x,z,prev.y))break;
      const b=point(x,z,prev.y);
      if(!Number.isFinite(b.y)||Math.abs(b.y-prev.y)>.27)break;
      prev=b;
    }
    return prev;
  }
  function escape(q,d,len){
    let best=q,score=0;
    for(const a of [0,.39,-.39,.8,-.8,1.29,-1.29,1.82,-1.82,2.45,-2.45,PI]){
      const b=corridor(q,d+q.side*a,len),n=gap(q,b);
      const grade=n*(.7+.3*cos(a));
      if(grade>score){score=grade;best=b}
      if(score>=len*.86)break;
    }
    return best;
  }
  function send(role,origin,d,side,id,hold){
    if(passers.get(role)?.g.visible||!clear(origin.x,origin.z,origin.y))return;
    const q=walker(role),seed=(id*31+specs[role][1]*.61)%5;
    const gun=!!q.arm;
    Object.assign(q,origin,{dir:gun?d+PI:d,exit:d,side,age:0,seed,delay:0,
      turn:0,phase:seed%1,speed:0,aim:0,pitch:0,fired:0,shock:0,panic:0,
      id,hold,started:undefined,watch:0,running:false,distance:0,rest:0,step:0});
    q.stop=escape(q,d,12);
    if(gap(q,q.stop)<5)return;
    if(GardenEncounters.sites[id]?.[0]===role)meet.bind(q);
    q.g.visible=true;act(q,.016);return true
  }
  // 不在拐弯处正中摆人。沿主路插值，再往路肩找落脚点。两侧可各自
  // 因为地形、封路或邻近战斗取消，既不用随机刷点也不挤占玩家通道。
  // Pick a straight stretch with a full sightline from the approach,
  // two clear shoulders and a checked escape on the figure's own side.
  function encounter(task,p,role){
    const lanes=[];
    for(let i=task.approach+1;i<=task.i;i++){
      const [x,z]=path[i-1],[u,v]=path[i],len=hypot(u-x,v-z);
      if(len>=18)lanes.push({x,z,len,d:atan2(u-x,v-z)})
    }
    for(const {x,z,len,d} of lanes.sort((a,b)=>b.len-a.len)){
      for(const share of [.62,.49,.74,.36,.82,.122,.181,.064]){
        const spot=point(x+sin(d)*len*share,z+cos(d)*len*share);
        if(gap(p,spot)<22||gap(task,spot)<13)continue;
        for(const side of [-1,1]){
          const at=corridor(spot,d+side*PI/2,2.24);
          if(gap(spot,at)<1.18)continue;
          // The little lamp disappears behind the near lip of the
          // embankment. Put the bearer on the level shoulder of the path.
          if(role==='lantern'&&Math.abs(spot.y-at.y)>.21)continue;
          const approach=corridor(spot,d+PI,12);
          if(gap(approach,spot)<10||!nav.line(approach.x,approach.z,at.x,at.z,.14,approach.y))continue;
          if(send(role,at,d+PI,side,task.id,.95)){
            const q=passers.get(role);
            q.dir=d+PI;q.exit=d+PI+side*.27;
            q.stop=escape(q,q.exit,12);return
          }
        }
      }
    }
  }
  function schedule(task,p,restart){
    meet.reset();
    for(const q of passers.values()){
      if(q.soldier||restart||task.id===111||gap(q,p)>100||gap(q,p)>39&&offscreen(q))q.g.visible=false;
      else if(q.g.visible&&q.id!==task.id){
        q.started=q.age;q.running=true;
      }
    }
    const id=task.id;
    if(id===0){
      if(actors&&clearShot)send('guard',point(670.88,1225.64),.73,1,id,1.85);
      return;
    }
    if(GardenEncounters.sites[id]){
      encounter(task,p,GardenEncounters.sites[id][0]);return
    }
    if(id<2||id===111||task.obj==='royal'||task.kind==='sneak'||task.dark||!task.i)return;
    const water=/河|湖|渡|码头|柳|水|湾|汀|溪|海|岸|池|桥/.test(task.name);
    const grove=/松|坡|林|径|院|园|庵|亭|廊|山|竹/.test(task.name);
    const end=task.i;
    let i=end-1;
    for(;i>0&&i>end-40;i--)if(hypot(path[i][0]-p.x,path[i][1]-p.z)<6.6)break;
    if(hypot(path[i][0]-p.x,path[i][1]-p.z)>7)return;
    let metres=0;
    const spans=[];
    for(let k=i+1;k<=end;k++){
      const [x,z]=path[k-1],[X,Z]=path[k],d=hypot(X-x,Z-z);
      if(d>.05)spans.push({x,z,from:metres,d,s:(X-x)/d,c:(Z-z)/d});
      metres+=d;
    }
    if(metres<78||metres<115&&id>24&&id%4>0)return;
    const place=(role,mark,side,wait)=>{
      if(passers.get(role)?.g.visible||role==='guard'&&(!actors||!clearShot))return;
      for(const swap of [0,-4.3,6.2,-9.1,11.7]){
        const offset=mark+swap,span=spans.find(t=>offset>=t.from&&offset<t.from+t.d);
        if(!span||offset<33)continue;
        const {x,z,s,c,from}=span,at=offset-from,b=point(x+s*at,z+c*at);
        if(gap(b,p)<30||gap(b,task)<18)continue;
        for(const lateral of [2.1,-2.1,1.31,-1.31]){
          const dir=side*Math.sign(lateral),d=atan2(-s,-c);
          const origin=corridor(b,d+dir*PI/2,Math.abs(lateral));
          if(gap(b,origin)<1.11||gap(origin,p)<32)continue;
          if([...passers.values()].some(q=>q.g.visible&&gap(q,origin)<5))continue;
          // A nearby bend can reveal the next position early. Never put a new
          // group in the middle of the previous objective's view.
          if(!restart&&gap(origin,p)<50&&!offscreen(origin))continue;
          const lane=corridor(origin,d,8);
          if(gap(origin,lane)<5.1)continue;
          send(role,origin,d,dir,id,wait);return;
        }
      }
    };
    const side=id%2?1:-1;
    const worker=water?'shore':grove?'garden':'book',hit=!!task.count;
    const cross=min(metres-34,max(44,metres*(id%3===0?.58:.42)));
    place(worker,cross,side,0);
    if(hit&&metres>=83&&(id<25||id%3===1||task.kind==='siege'||id>268))
      place('guard',metres-25,-side,.84+id%4*.17);
    else if(metres>145&&id%3!==1)
      place(worker==='book'?'garden':'book',cross+10.5,-side,0);
  }
  // 殿后者只打一次掩护枪。真敌人走进射界才开枪，短暂压住对方扳机，
  // 不结算击倒、不替玩家清路；自己随即调头向刚撤出的同伴追去。
  function cover(q,p,foes,dt){
    const desired=q.exit+PI;
    const chest=vec.set(q.x,q.y+1.28,q.z);
    if(q.watch<=0){
      q.watch=.18;q.aimAt=null;
      let score=-1;
      for(const e of foes){
        const d=gap(e,q),dot=cos(angle(q,e)-desired);
        if(!e.hp||d>54||d<6||dot<.26)continue;
        const target=elbow.set(e.x,e.y+1.39,e.z);
        if(!clearShot(chest,target))continue;
        const n=dot-d*.003;
        if(n>score){score=n;q.aimAt=e}
      }
    }
    q.watch-=dt;
    const f=q.aimAt?.hp?q.aimAt:null;
    const err=turn((f?angle(q,f):desired+.34*sin(q.age*1.61))-q.dir);
    q.dir+=clamp(err,-3.2*dt,3.2*dt);
    q.aim+=(+(!!f&&!q.fired)-q.aim)*(1-exp(-dt*6.9));
    q.pitch=f?atan2(f.y-q.y,max(2,gap(f,q))):0;
    const since=q.age-q.started;
    if(!q.fired&&f&&since>q.hold&&Math.abs(err)<.06&&q.aim>.92){
      const from=q.arm.muzzle(),to=elbow.set(f.x+.48,f.y+1.58,f.z);
      // A running civilian, the player's horse or a gatepost can cut the lane.
      const blocked=o=>{
        const x=o.x-q.x,z=o.z-q.z,t=x*sin(q.dir)+z*cos(q.dir);
        return t>0&&t<gap(q,f)&&Math.abs(x*cos(q.dir)-z*sin(q.dir))<.84;
      };
      if(!blocked(p)&&!runners.some(o=>o.g.visible&&blocked(o))&&
         ![...passers.values()].some(o=>o!==q&&o.g.visible&&blocked(o))&&
         clearShot(from,to)&&clearShot(chest,from)){
        actors.shot(from,to,true);
        if(f.alarm)f.trigger=max(f.trigger,1.24);
        q.fired=q.age;
        const pan=cam?clamp(gaze.copy(from).project(cam).x,-1,1):0;
        sound?.play('enemy',pan,{distance:gap(q,p),space:'lane'});
        for(const c of runners)if(c.g.visible&&gap(q,c)<14)c.shock=.52;
      }
    }
    if(q.fired?q.age-q.fired>.44:since>q.hold+1.74||gap(q,p)<5)q.running=true;
  }
  function retreat(q,p,foes,dt){
    const far=gap(q,p),run=q.role==='shore'?3.91:q.arm?4.52:q.role==='book'?2.91:3.34;
    q.aim*=exp(-6*dt);
    if(q.rest>.42||gap(q,q.stop)<1.16&&q.stop!==q){
      q.rest=0;
      // Peel off into a side court once past the player. Only hide out of view.
      if(q.distance>21&&(offscreen(q)&&far>8||far>80)){
        q.g.visible=false;return;
      }
      q.stop=escape(q,q.exit+q.side*(q.distance>13?.73:.24),13);
    }
    if(q.stop===q){q.speed=0;q.rest+=dt;return}
    let d=angle(q,q.stop);
    let pace=1;
    function avoid(o,w,sight){
      const dx=o.x-q.x,dz=o.z-q.z;
      const front=sin(d)*dx+cos(d)*dz,side=cos(d)*dx-sin(d)*dz;
      if(front<-.26||front>sight||Math.abs(side)>w)return;
      const k=(1-smooth((front-.81)/(sight-.81)))*(1-smooth(Math.abs(side)/w));
      d+=k*(Math.abs(side)<.09?q.side:side>0?-1:1)*1.16;
      pace=min(pace,1-.61*k);
    }
    avoid(p,2.34,6.3);
    for(const o of passers.values())if(o!==q&&o.g.visible)avoid(o,1.25,3.3);
    for(const o of runners)if(o.g.visible)avoid(o,1,2.8);
    for(const f of foes)if(f.hp>0)avoid(f,2.45,5.8);
    const change=clamp(turn(d-q.dir),-dt*6,dt*6);
    q.turn+=(clamp(change/(3*dt),-1,1)-q.turn)*(1-exp(-dt*7));
    q.dir+=change;
    const speed=run*(1+.19*q.panic+.052*cos(q.age*4));
    const want=pace*speed*max(0,cos(q.dir-d));
    q.speed+=clamp(want-q.speed,-13*dt,8.3*dt);
    const move=min(gap(q,q.stop),dt*q.speed);
    let walked=0;
    if(move>.0001)for(const offset of angles){
      const u=q.dir+offset,x=q.x+sin(u)*move,z=q.z+cos(u)*move;
      if(!clear(x,z,q.y)||hypot(p.x-x,p.z-z)<min(far,1.08))continue;
      const y=nav.floor(x,z,q.y);
      if(!Number.isFinite(y)||Math.abs(y-q.y)>.29)continue;
      q.x=x;q.z=z;q.y=y;q.dir+=offset*.41;walked=move;break;
    }
    q.distance+=walked;
    if(walked){
      q.rest=0;
      if(far<(q.arm?11:7)&&(q.step-=walked)<=0){
        sound?.play('step',.62*sin(angle(p,q)+p.dir));q.step=1.28;
      }
    }else {q.speed=0;q.rest+=dt}
    const stride=1.32+1.06*smooth((q.speed-.85)/2.59);
    q.phase=(q.phase+walked/((q.soldier?1:q.a.size)*stride))%1;
  }
  function watch(q,dt,p,far,player){
    const a=angle(q,p),height=q.y+(q.role==='wounded'?.53:q.role==='maid'?1.23:1.43);
    const visible=far<24&&!offscreen(q)&&Math.abs(gaze.y)<1.06&&nav.line(p.x,p.z,q.x,q.z,.1,p.y)&&
      clearShot(gaze.set(p.x,player.eye,p.z),vec.set(q.x,height,q.z));
    const watch=visible&&Math.abs(turn(-a-player.yaw))<.22&&
      Math.abs(player.pitch-atan2(player.eye-height,far))<.23;
    const m=q.meet.tick(dt,{far,visible,still:p.speed<.24,aim:watch&&player.aim,shot:player.shot});
    if(m.line&&m.called!==m.line&&visible&&player.speak(m.line,m.mode==='fear'?1.14:2.29)){
      m.called=m.line;m.heard=m.mode
    }
    if(m.away||far<3.6){
      if(!m.away){m.away=true;if(m.mode==='waiting')m.mode='pass'}
      if(m.seen&&!m.recorded){player.remember?.(m);m.recorded=true}
      if(q.role==='wounded'||q.role==='merciful'&&m.mode!=='fled'){
        // Leave one man on the ground and the other at his post.
        if(far>38)q.g.visible=false;
        else act(q,dt);
        return true
      }
      q.started=q.age;q.running=true;q.shock=m.mode==='fled'?2:0;
      m.away=true;return false
    }
    if(far>35)return true;
    if(q.role!=='wounded')q.dir+=turn(a-q.dir)*(1-exp(-dt*4.7));
    q.panic=.09+.86*m.gesture;
    q.aim=q.arm?.096+.37*(1-m.gesture):0;
    q.delay+=dt;
    if(far<23||q.delay>.12){act(q,q.delay);q.delay=0}
    return true
  }
  function crossing(dt,p,foes,player){
    for(const q of passers.values()){
      if(!q.g.visible)continue;
      const far=gap(p,q);q.age+=dt;
      if(q.meet&&!q.running&&watch(q,dt,p,far,player))continue;
      if(q.meet)q.meet.state.gesture*=exp(-dt*2.8);
      // Distant tableaux should still be there if the player stops to explore.
      if(q.started===undefined&&(far>(q.arm?19:24)||far>8&&offscreen(q))){
        if(far>58)continue;
        q.delay+=dt;
        if(q.delay>.12){
          q.dir+=.082*cos(q.age*1.93+q.seed);
          q.aim=q.arm?.27+.25*sin(q.age*1.36):0;
          q.panic=.22+.21*cos(q.age*1.5+q.seed);
          act(q,q.delay);q.delay=0;
        }
        continue;
      }
      if(q.started===undefined){q.started=q.age;q.running=!q.arm}
      if(q.running&&far>92){q.g.visible=false;continue}
      const recent=foes.some(e=>e.hp&&e.fire>.35&&gap(q,e)<37);
      if(recent)q.shock=.96;
      q.shock=max(0,q.shock-dt);
      const fright=q.running?(q.shock>0||far<3.9?1:.18+.31*pulse(q.age,q.started+1.49,.84)):0;
      q.panic+=(fright-q.panic)*(1-exp(-dt*6));
      if(!q.running)cover(q,p,foes,dt);
      else retreat(q,p,foes,dt);
      if(!q.g.visible)continue;
      q.delay+=dt;
      if(far<26||q.delay>(far>46?.12:.045)){act(q,q.delay);q.delay=0}
    }
  }
  function reset(task,p,restart=false){
    if(!restart&&event===task.id)return;
    for(const q of runners)q.g.visible=false;
    runners=[];event=task.id;time=0;fall=null;
    if(loose)loose.visible=false;
    if(cache[5])cache[5].a.costume.hat.visible=true;
    schedule(task,p,restart);
    const lanes=event===0?outer:event===1?courtyard:null;
    root.visible=!!lanes;
    if(!lanes)return;
    for(let i=0;i<lanes.length;i++){
      const line=lanes[i],[speed,x,z,X,Z]=line,y=nav.floor(x,z);
      if(!nav.clear(x,z,y,.28))continue;
      const q=person(i);
      Object.assign(q,{x,y,z,dir:atan2(X-x,Z-z),speed,phase:cues[i][0],bank:0,delay:0,shock:0,side:cues[i][5],blocked:0,id:3,line});
      q.g.visible=true;runners.push(q);pose(q,.016,p);
    }
  }
  function tick(dt,p,foes=[],player){
    if(dt<=0)return;
    crossing(dt,p,foes,player);
    if(!root.visible)return;
    time+=dt;
    let visible=false;
    for(const q of runners){
      if(!q.g.visible)continue;
      q.shock=max(0,q.shock-dt);
      const {x,y,z,i}=q;let line=q.line;
      while(q.id<line.length&&hypot(line[q.id]-x,line[q.id+1]-z)<1.26)q.id+=2;
      if(q.id>=line.length||q.blocked>.36){
        if((offscreen(q)&&gap(p,q)>8)||gap(p,q)>80){q.g.visible=false;continue}
        // 玩家也可能折返跟上溃兵。跑到原路线尽头时，继续从院子里退走。
        const end=escape(q,q.dir,14);
        q.blocked=0;
        if(end!==q){q.line=line=[line[0],x,z,end.x,end.z];q.id=3}
        else{
          q.speed=0;q.blocked=.01;
          q.line=line=[line[0],x,z,x+sin(q.dir)*2,z+cos(q.dir)*2];q.id=3;
        }
      }
      let d=atan2(line[q.id]-x,line[q.id+1]-z);
      const narrow=z>1206&&z<1217.4&&x>667&&x<671;
      // 瞄准下一处空地，在接近玩家之前偏出他的冲刺方向。
      const s=sin(d),c=cos(d);
      let steer=0,pace=1;
      function giveWay(o,width,reach){
        const dx=o.x-x,dz=o.z-z,front=dx*s+dz*c,side=dx*c-dz*s;
        if(front<-.09||front>=reach||Math.abs(side)>=width)return;
        const weight=(1-smooth((front-.6)/(reach-.6)))*(1-smooth(Math.abs(side)/width));
        steer+=(Math.abs(side)<.03?(i%2?-1:1):side<0?1:-1)*weight;
        pace=min(pace,1-weight*.24);
      }
      giveWay(p,narrow?.78:1.56,3.7);
      for(const o of runners)if(q!==o&&o.g.visible)giveWay(o,.77,2.42);
      for(const o of passers.values())if(o.g.visible)giveWay(o,1.04,2.41);
      for(const o of foes)if(o.hp>0)giveWay(o,.96,2.18);
      d+=clamp(steer,narrow?-.3:-.83,narrow?.3:.83);
      const change=clamp(atan2(sin(d-q.dir),cos(d-q.dir)), -4.75*dt,4.75*dt);
      q.bank+=(clamp(change/(dt*2.5),-1,1)-q.bank)*(1-exp(-dt*7));
      const scare=.054*q.flinch+.38*q.stumble+(i===2?.13:0);
      const effort=1+.08*sin(i*7.3+time*3.12)+.045*cos(q.phase*4*PI)-scare;
      q.speed+=(line[0]*pace*effort-q.speed)*(1-exp(-dt*10));
      let moved=false;
      for(const off of angles){
        const direction=q.dir+change+off,X=x+sin(direction)*q.speed*dt,Z=z+cos(direction)*q.speed*dt;
        if(!clear(X,Z,y))continue;
        const h=nav.floor(X,Z,y);
        if(!Number.isFinite(h)||Math.abs(h-y)>.32)continue;
        q.x=X;q.z=Z;q.y=h;q.dir+=change+off*.32;moved=true;break;
      }
      if(!moved){q.speed=0;q.blocked+=dt}
      else q.blocked=0;
      q.phase=(q.phase+q.speed*dt/(2.38*q.a.size))%1;
      const far=hypot(q.x-p.x,q.z-p.z);
      if(far<7.6&&q.speed>1&&q.phase<q.speed*dt/(2.38*q.a.size))
        sound?.play('step',clamp((q.x-p.x)*.39,-.97,.97));
      q.delay+=dt;
      if(far<23||q.delay>(far>39?.115:.057)){pose(q,q.delay,p);q.delay=0}
      visible=true;
    }
    root.visible=visible;
  }
  // 4 秒方幅长镜头。机位沿行进轴平移，平滑靠近顺子的肩线，不跟随步伐上下抖动。
  function view(cam,u){
    u=clamp(u,0,1);
    const x=path[0][0],z=path[0][1],t=smooth(u);
    const heroZ=z-14*u,eyeZ=heroZ+3.83-.73*t;
    cam.position.set(x-.56+1.02*t,1.21+.19*sin(PI*u)-.065*t,eyeZ);
    cam.lookAt(x-.08+.13*t,1.33+.23*t,heroZ-7.1);
    cam.fov=cam.aspect<.82?58:46.5;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  }
  // 录制时独立推进一次。常规战役仍由主循环控制顺子。
  function take(cam,app,seconds){
    const {p,foot,horse,rider,gun}=app;
    const [x,z]=path[0],t=clamp(seconds,0,4);
    if(event!==0||t<time-1e-5){p.x=x;p.z=z;reset({id:0},p,true)}
    gun.root.visible=rider.g.visible=horse.g.visible=false;
    foot.g.visible=true;
    function step(dt,s){
      p.x=x;p.z=z-3.5*s;p.y=nav.floor(x,p.z);p.dir=0;p.speed=3.5;
      foot.g.position.set(x,p.y,p.z);foot.g.rotation.set(0,PI,0);
      foot.pose({time:s+6.21,dt:dt||1/48,speed:3.5,phase:(.354+s*3.5/2.543)%1,
        look:.02*sin(3.41*s),lower:.024,ground:(u,v)=>clamp(nav.floor(x-u,p.z-v,p.y)-p.y,-.18,.18)});
      if(dt>0)tick(dt,p);
    }
    if(t<=time+.000001)step(0,t);
    else{
      const count=Math.ceil((t-time)*24-.000001),dt=(t-time)/max(1,count);
      for(let i=0;i<count;i++)step(dt,time+dt);
    }
    view(cam,t/4);
  }
  function pressure(p){
    if(event!==0&&event!==1)return 0;
    let crowd=0;
    for(const q of runners){
      if(!q.g.visible)continue;
      const x=q.x-p.x,z=q.z-p.z;
      if(x*sin(p.dir)-z*cos(p.dir)>.02)crowd+=max(0,1-hypot(x,z)/1.52)
    }
    return min(1,crowd)
  }
  // The actual runner in the front rank. Restore his arm swing on an
  // interrupted pickup too, before any reset reuses this character.
  function carryGun(reach){
    const q=cache[0];
    if(!q?.g.visible||event!==0)return;
    const data=q.g.userData,body=data.storyHold;
    data.storyHold=(sign,limb)=>{
      body(sign,limb);
      if(sign>0)reach(q.g,limb)
    };
    pose(q,.001);
    return ()=>{data.storyHold=body}
  }
  return {reset,tick,view,take,pressure,encounter:meet.status,carryGun,get scatter(){return root}};
}
