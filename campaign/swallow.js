// 南岸灯渡。A swallow carried on one line, and a spare braid from
// the reel. A knotted length in the save is a setting on the windlass.
// Gusts, people's voices and the turns of the reel stay in this visit.
const GardenSwallow=(()=>{
 const {min,max,hypot,sin,cos,exp,round,PI}=Math;
 const X=1449.32,Z=830.08,top=1.236;
 const start=58,limit=240,perTurn=.116;
 const site={name:'南岸灯渡 · 放纸鸢',garden:'福海',kind:'石堤上的燕子',
    px:1449.16,py:831.22,paperWing:true,aliases:['纸鸢','燕子','燕子纸鸢','风筝','线板','南岸灯渡','福海','柳七','柳大娘']};
 const near=p=>hypot(p.x-X,p.z-Z);
 const cap=(x,a=0,b=1)=>max(a,min(b,x));
 const ease=x=>cap(x)**2*(3-2*cap(x));
 const empty=()=>({line:start,knot:0,seen:0});
 function orders(line,move,knot){
    if(move>0)return ['系住','收线'];
    if(move<0)return ['放高','系住'];
    if(line===limit)return ['牵一下','收线'];
    return ['放高',line>0?'收线':knot===2?'':knot===1?'放回线头':'取线头']
 }
 function make(){
    let line=start,goal=start,roll=0,dial=0,move=0;
    let pull=3,hand=1,phase=0,yaw=0,arc=0,lean=0,drift=0,swing=0,bank=0;
    const k={}; // shared by the bridle, camera, paper, bow and streamers
    const active=()=>move!==0;
    const command=o=>orders(line,move,o.kite?.knot||0);
    function handle(o,code){
       if(code!=='KeyU'&&code!=='KeyY')return '';
       const verb=command(o)[code==='KeyU'?0:1];
       if(!verb)return '';
       const note=o.kite??=empty();
       if(verb==='取线头'||verb==='放回线头'){
          note.knot=note.knot?0:1;
          return verb
       }
       if(verb==='牵一下'){
          if(pull<.67)return '';
          pull=0;hand=-hand;pose();return verb
       }
       move=verb==='系住'?0:verb==='放高'?1:-1;
       goal=move>0?limit:move<0?0:round(line);
       if(!move){dial-=(goal-line)*perTurn/.155;line=goal;roll=0}
       note.line=goal;pose();
       return verb
    }
    // The tow point is constrained by the length actually paid out.
    // Wind changes first, then the wings tilt and the line swings.
    // A gentle crank can catch a gust or bring it back at any point.
    function sample(t){
       const height=line/limit;
       const open=ease(line/26),breath=open*(.74+.26*height);
       const wind=sin(.57*t)+.37*sin(1.29*t+.87)+.24*cos(1.96*t+.35);
       const cross=-.101+.121*height+breath*(.114*wind+.068*sin(.33*t));
       const pitch=.138+.443*height**1.69+breath*(.057*sin(.68*t+.41)+.038*sin(1.14*t)-.025*roll/43);
       const tilt=breath*(-.31*cos(1.32*t)-.11*sin(.52*t)-.069*sin(2.17*t));
       // Tighten the last pull against the wind, then feel the
       // gust return the pressure to the other wing.
       const tug=pull>=2.08?0:open*sin(min(PI,pull*PI/2.08))**2;
       return {cross:cross+hand*tug*.133,pitch:pitch+.236*tug,
          tilt:tilt+hand*tug*.578*cos(pull*2.56)}
    }
    function pose(){
       const span=3.28+line*perTurn,flat=span*cos(arc);
       const open=ease(line/22);
       k.x=sin(yaw)*flat;
       k.y=top+sin(arc)*span;
       k.z=-cos(yaw)*flat;
       k.open=open;k.dial=dial;k.lean=lean;
       k.pull=pull<2.08?sin(PI*pull/2.08)**2:0;
       k.roll=roll;k.span=span;k.heading=yaw;k.arc=arc;
       k.ride=phase;k.turn=move;k.line=line;
       return k
    }
    function reset(o,t=0){
       goal=line=o?.kite?.line??start;dial=0;roll=move=0;
       drift=swing=bank=0;
       phase=t;pull=3;hand=1;
       ({cross:yaw,pitch:arc,tilt:lean}=sample(phase));
       return pose()
    }
    function tick(dt){
       for(let rem=cap(dt,0,.25);rem>0;rem-=1/72){
          const h=min(rem,1/72);
          if(move){
             const prev=line,left=goal-prev;
             // Three turns to get up to speed. Slow before the last knot.
             roll+=(move*min(move>0?46:57,7+Math.abs(left)*5.5)-roll)*(1-exp(-h*10));
             line=cap(prev+roll*h,0,limit);
             if(move*(goal-line)<.01){
                line=goal;roll=move=0
             }
             dial-=(line-prev)*perTurn/.155
          }
          phase+=h;pull=min(3,pull+h);
          const {cross,pitch,tilt}=sample(phase);
          drift+=h*(6.8*(cross-yaw)-4.18*drift);
          swing+=h*(10.4*(pitch-arc)-4.6*swing);
          bank+=h*(19*(tilt-lean)-5.66*bank);
          yaw+=h*drift;arc+=h*swing;lean+=h*bank
       }
       return pose()
    }
    reset();
    return {handle,command,reset,tick,active,pose:()=>k}
 }
 return {make,X,Z,top,site,near,limit,empty}
})();


// Front and back of the paper share a painted skin. The cross spar,
// spine and three knots of the bridle sit on the near face. The fold
// between the shoulders and tips is in the mesh, not the paint.
function swallowPaper(T){
 const c=document.createElement('canvas');c.width=1024;c.height=768;
 const g=c.getContext('2d'),tau=2*Math.PI;
 g.translate(512,322);g.lineJoin='round';g.lineCap='round';
 const ink='#17232d',wing='#1d494e',jade='#469f94',gold='#f9bb50',red='#c22d22',
   leaf='#f35530',milk='#ffeaae',ivory='#fff5d7',blue='#2c6574',rose='#9f2821';
 const shape=(d,color,edge,w=5)=>{
    const path=new Path2D(d);
    if(color){g.fillStyle=color;g.fill(path)}
    if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke(path)}
 };
 const dot=(x,y,r,fill)=>{
    g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=fill;g.fill()
 };
 const flower=(x,y,r,a)=>{
    g.save();g.translate(x,y);g.rotate(a);g.scale(r,r);
    for(let i=0;i<5;i++){
       g.rotate(tau/5);
       shape('M0 -3 C-11 -2 -14 -15 -7 -20 Q0 -27 7 -20 C14 -15 11 -2 0 -3Z',i%2?leaf:red,milk,1.9)
    }
    dot(0,0,7,gold);dot(0,0,3,rose);g.restore()
 };
 const pair=paint=>{for(const side of [-1,1]){g.save();g.scale(side,1);paint();g.restore()}};
 pair(()=>{
    // A sickle of dark primaries, one pale band, two eyes on the tips.
    shape('M42 -100 Q107 -105 198 -154 Q386 -254 491 -201 Q440 -171 422 -123 Q404 -69 438 -8 Q317 -80 246 -9 Q173 63 83 79 L56 98 Z',ink,ink,10);
    shape('M96 -96 Q300 -213 452 -200 Q313 -213 108 -70 L92 -73Z',gold);
    shape('M146 -108 Q335 -214 469 -202 Q410 -182 406 -65 C341 -117 254 -91 205 -19 Q157 36 97 37Z',wing,milk,6);
    shape('M153 -88 Q300 -201 442 -195 Q366 -183 330 -138 Q257 -155 204 -48Z',blue,gold,3);
    shape('M286 -111 Q378 -167 422 -39 Q329 -98 261 -58 Q206 -23 181 7 Q195 -64 286 -111Z',milk,ink,6);
    shape('M261 -80 Q353 -147 407 -59 Q339 -103 261 -80Z',red);
    shape('M361 -178 Q343 -168 332 -143 Q351 -149 374 -135 Q367 -163 401 -185 Z',jade);
    shape('M161 -56 Q201 -138 268 -139 Q245 -117 222 -68 C193 -5 149 34 96 49Z',milk,gold,6);
    shape('M93 -91 Q111 -111 156 -121 Q141 -64 189 -38 Q152 29 85 52Z',red,ink,8);
    shape('M117 -86 Q130 -36 167 -34 Q148 -7 117 8Z',leaf);
    for(const [x,y,scale] of [[295,-146,1.22],[174,-84,.93]]){
       dot(x,y,26*scale,ink);dot(x,y,21*scale,milk);
       dot(x+2,y,15*scale,red);dot(x+6,y-4,7*scale,gold)
    }
    for(let x=0;x<7;x++)dot(243+19*x,-46-31*Math.sin(x*.44),3.5,gold);
    // A split tail whose two knots will carry real ribbons.
    shape('M0 60 L80 35 Q105 218 296 369 Q150 359 0 224Z',ink,ink,10);
    shape('M39 111 Q98 186 264 354 Q143 314 30 202Z',wing,gold,6);
    shape('M59 157 Q133 263 244 336 Q167 298 52 200Z',milk);
    shape('M90 175 Q145 244 227 314 Q137 257 88 201Z',red);
    shape('M0 78 Q84 64 118 169 Q77 145 37 199 L0 253 Z',rose,ink,5);
    shape('M0 113 Q58 116 86 148 Q53 142 0 201Z',leaf,gold,6);
    for(let i=0;i<5;i++)dot(47+i*28,247+i*19,5,gold)
 });
 // Broad white breast, ram's horns in the brow, almond eyes.
 shape('M0 -197 C-110 -191 -139 -31 -81 113 Q-58 167 0 194 Q58 167 81 113 C139 -31 110 -191 0 -197Z',milk,ink,10);
 shape('M0 -184 C-91 -159 -121 -79 -94 11 Q-39 -9 0 48 Q39 -9 94 11 C121 -79 91 -159 0 -184Z',red,ink,6);
 shape('M0 -291 Q86 -288 94 -178 Q104 -86 0 -55 Q-104 -86 -94 -178 Q-86 -288 0 -291Z',ink,ink,8);
 shape('M0 -280 Q52 -278 74 -225 Q31 -244 0 -185 Q-31 -244 -74 -225 Q-52 -278 0 -280Z',wing,gold,6);
 pair(()=>{
    shape('M0 -129 Q83 -143 102 -224 Q128 -100 0 -72Z',ivory,ink,7);
    shape('M0 -99 Q61 -98 101 -140 Q77 -74 0 -71Z',jade);
    dot(44,-177,40,gold);dot(44,-177,33,milk);dot(40,-179,23,ink);
    dot(32,-189,8,ivory);
    shape('M22 -237 Q35 -263 62 -234 Q36 -251 22 -237Z',milk);
    shape('M0 159 Q66 149 97 45 Q98 155 0 184Z',jade);
    shape('M31 124 C21 103 53 74 64 70 C66 91 56 118 31 124Z',wing)
 });
 shape('M-25 -144 L0 -167 L25 -144 L0 -110Z',gold,ink,5);
 shape('M-22 -142 L0 -131 L22 -142 L0 -113Z',leaf);
 flower(0,61,2.32,.35);
 dot(0,-248,11,red);dot(0,-248,5,gold);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map
}


function hangSwallow(T,group){
 const {sin,cos,min,max,hypot,PI}=Math;
 const bird=new T.Group();group.add(bird);bird.name='朱砂沙燕';
 const tow=new T.Group();bird.add(tow);tow.name='三根提线';
 const rod=new T.CylinderGeometry(1,1,1,6);
 const mat=(color,extra={})=>new T.MeshLambertMaterial({color,side:T.DoubleSide,...extra});
 const rope=mat(0xf5cf81),bamboo=mat(0x9d601f),binding=mat(0xbc351c);
 function span(a,b,w,m){
    const x=new T.Mesh(rod,m);
    x.position.lerpVectors(a,b,.5);x.scale.set(w,a.distanceTo(b),w);
    x.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());
    tow.add(x)
 }
 const unit=.00244,fold=x=>-.41+.197*x*x+.018*Math.abs(x),v=(x,y,z)=>new T.Vector3(x,y,z);
 const origin=v(0,0,0);
 // A narrow longitudinal fold and two bowed spars keep the tip
 // and belly straight. The untied outer thirds can twist in wind.
 for(const s of [-1,1]){
    const l=v(s*.225,.102,fold(.225)+.022);
    span(origin,l,.0049,rope);
    span(l,v(s*.65,.26,fold(.65)+.009),.0073,bamboo);
    span(v(0,.057,-.39),l,.009,bamboo)
 }
 span(v(0,-.417,-.389),origin,.0049,rope);
 span(v(0,-.54,-.394),v(0,.66,-.394),.0088,bamboo);
 span(v(0,-.026,0),v(0,.026,0),.024,binding);
 const paper=new T.PlaneGeometry(1024*unit,768*unit,28,18);
 const paint=swallowPaper(T);
 const cloth=new T.Mesh(paper,mat(0xffffff,{map:paint,alphaTest:.31,
    emissive:0x54443b,emissiveMap:paint}));
 cloth.castShadow=false;cloth.frustumCulled=false;bird.add(cloth);
 const pts=paper.attributes.position;
 const original=pts.array.slice();
 const stream=[];
 for(const s of [-1,1]){
    const n=18,st=new T.BufferGeometry(),cols=[],index=[];
    const pos=new T.BufferAttribute(new Float32Array((n+1)*6),3);
    st.setAttribute('position',pos);
    for(let i=0;i<=n;i++){
       const a=new T.Color((i===1||i===6||i===13||i===17)?0xffd278:
          i>13?0xb5211e:s>0?0xd8441d:0xf66525);
       cols.push(a.r,a.g,a.b,a.r,a.g,a.b);
       const k=i*2;
       if(i>0)index.push(k-2,k,k+1,k+1,k-1,k-2)
    }
    st.setIndex(index);st.setAttribute('color',new T.Float32BufferAttribute(cols,3));
    const silk=new T.Mesh(st,mat(0xffffff,{vertexColors:true,emissive:0x421409}));
    silk.frustumCulled=false;bird.add(silk);
    stream.push({s,st,n,pos})
 }
 function paintWings(k,lite){
    const t=k.ride,open=k.open;
    bird.position.set(k.x,k.y,k.z);
    // Updraft pitches the upper spar toward the rider. A pair of
    // light tethers spreads the load into the curved inner thirds.
    bird.rotation.set(k.arc*.78+.081*open,-k.heading+.138*k.lean,k.lean*(lite?.33:1),'YXZ');
    const beat=(lite?.022:.065)*open;
    for(let j=0;j<pts.count;j++){
       const x=original[j*3],y=original[j*3+1]-62*unit;
       const tip=max(0,(Math.abs(x)-.513)/.69);
       const breeze=beat*(sin(t*3.62+x*1.27)+.42*cos(t*5.47-y));
       pts.setXYZ(j,x,y,fold(x)+breeze*tip*tip+.014*sin(y*16)*tip)
    }
    pts.needsUpdate=true;paper.computeVertexNormals();
    for(const {s,n,st,pos} of stream){
       let x=.662*s,y=-.857,z=fold(x);
       for(let i=0;i<=n;i++){
          const f=i/n,phase=f*8.76-t*4.11+s*.89;
          // A shrinking loop on the frame, a pair of long cloth
          // ends streaming downwind in flight. Integrate by arclength.
          const dx=.17*s+.55*sin(phase)+k.lean*.7;
          const dy=-1+.58*f*open+.17*cos(phase*.88);
          const dz=-.23+(.18*cos(phase)-.78)*open;
          const a=.49*sin(phase*.96)+.54*s;
          const w=(.045+.017*cos(phase*2))*(i===n?.21:.87+.28*sin(3*f));
          pos.setXYZ(i*2,x-cos(a)*w,y,z+sin(a)*w);
          pos.setXYZ(i*2+1,x+cos(a)*w,y,z-sin(a)*w);
          const l=(.225+open*(s>0?1.26:1.07))/(n*hypot(dx,dy,dz));
          x+=l*dx;y+=l*dy;z+=l*dz
       }
       pos.needsUpdate=true;st.computeVertexNormals()
    }
 }
 return paintWings
}

// Three loops tied by hand. The last has a second, crooked turn.
// Make one piece for the peg and one to move with the old lady's hand.
function tieSwallowBraid(T){
 const group=new T.Group(),round=new T.CylinderGeometry(1,1,1,11);
 const knot=new T.TorusGeometry(.029,.013,6,16),seed=new T.SphereGeometry(1,10,6);
 const cinnabar=new T.MeshLambertMaterial({color:0xd43121,emissive:0x72120b});
 const yellow=new T.MeshLambertMaterial({color:0xffcf74,emissive:0x55330e});
 const ember=new T.MeshLambertMaterial({color:0xb02313,emissive:0x341008});
 const part=(g,m,x,y,z,a=1,b=1,c=1)=>{
     const p=new T.Mesh(g,m);group.add(p);p.position.set(x,y,z);p.scale.set(a,b,c);return p
 };
 part(round,cinnabar,0,-.236,0,.012,.477,.012);
 part(knot,cinnabar,0,-.037,0,1.12,1.46,1);
 for(let j=0;j<3;j++){
    const y=-.139-j*.136;
    part(seed,yellow,.002,y-.036,.003,.022,.019,.024);
    part(knot,j===1?ember:cinnabar,0,y,0).rotation.y=.31-.651*(j%2);
    part(knot,yellow,0,y+.004,.001,.65,.8,.7).rotation.y=1.18;
    if(j===2)part(knot,cinnabar,.017,y-.011,.014,1.19,.91,1.13).rotation.set(.31,.85,-.49)
 }
 for(let j=-2;j<=2;j++)
    part(round,j?cinnabar:yellow,.013*j,-.522,0,.009,.148,.009).rotation.z=.129*j;
 group.name='末了这一个，打了两回';
 return group
}

// Tension line and windlass on the outside of the stone edging.
// The hand crank and two cheeks are a single rigid body.
function swallowReel(T,frame,top){
 const {sin,cos,PI,hypot,max}=Math;
 const box=new T.BoxGeometry(1,1,1),round=new T.CylinderGeometry(1,1,1,14);
 const mat=(color,emissive=0)=>new T.MeshLambertMaterial({color,emissive});
 const walnut=mat(0x713e25),end=mat(0x45271c),bronze=mat(0xb97b36),bamboo=mat(0xcf924d);
 const red=mat(0xb53319,0x381008),cream=mat(0xf3c375,0x18110a),black=mat(0x22332e);
 const line=mat(0xffdc9e,0x57442e);
 const add=(g,geo,m,x,y,z,a,b,c)=>{
    const o=new T.Mesh(geo,m);g.add(o);o.position.set(x,y,z);o.scale.set(a,b,c);
    o.receiveShadow=true;return o
 };
 const pin=(g,m,x,y,z,r,h)=>add(g,round,m,x,y,z,r,h,r);
 const axle=(g,m,x,y,z,r,h)=>{
    const pole=pin(g,m,x,y,z,r,h);pole.rotation.z=PI*.5;return pole
 };
 const crank=new T.Group();frame.add(crank);crank.position.y=.86;
 add(frame,box,end,0,.009,.031,.799,.093,.401);
 add(frame,box,bamboo,0,.072,.031,.736,.071,.339);
 for(const s of [-1,1]){
    add(frame,box,walnut,s*.267,.555,0,.093,1.064,.124);
    add(frame,box,end,s*.267,.126,0,.124,.16,.174);
    add(frame,box,bronze,s*.267,.197,0,.148,.044,.188);
    add(frame,box,bronze,s*.267,1.043,0,.112,.066,.148);
    add(frame,box,walnut,s*.267,1.142,0,.079,.193,.083).rotation.x=-.092;
    pin(frame,bronze,s*.267,1.237,-.013,.062,.044);
    pin(frame,bronze,s*.267,1.286,-.013,.04,.057);
    // An open wheel with eight spokes. The winding may be
    // interrupted while either handle is in the player's hand.
    axle(crank,end,.193*s,0,0,.189,.025);
    for(let j=0;j<8;j++){
       const a=j*PI/4,x=s*.219,y=.209*cos(a),z=.209*sin(a);
       add(crank,box,bamboo,x,.112*cos(a),.112*sin(a),.039,.22,.033).rotation.x=a;
       add(crank,box,bronze,x,y,z,.046,.038,.179).rotation.x=a
    }
    axle(crank,bronze,s*.343,0,0,.061,.052)
 }
 axle(crank,black,0,0,0,.04,.785);
 axle(crank,cream,0,0,0,.155,.363);
 for(let j=-5;j<=5;j++)axle(crank,j===-3?red:bamboo,j*.03,0,0,.158,.008);
 add(crank,box,red,.389,.096,0,.029,.251,.056);
 axle(crank,bamboo,.458,.189,0,.031,.16);
 axle(crank,bronze,.543,.189,0,.037,.021);
 add(frame,box,walnut,0,.435,.013,.554,.091,.079);
 axle(frame,bamboo,0,top,-.012,.018,.514);
 axle(frame,bronze,0,top,-.012,.026,.085);
 pin(frame,cream,0,top-.16,.044,.004,.315).rotation.x=-.391;
 axle(frame,bronze,-.369,1.188,.036,.024,.235);
 pin(frame,bronze,-.469,1.209,.036,.031,.08);
 const braid=tieSwallowBraid(T);frame.add(braid);
 braid.position.set(-.426,1.219,.046);braid.rotation.z=-.094;
 const mesh=new T.BufferGeometry(),tri=[],n=23,sides=6;
 const data=new T.BufferAttribute(new Float32Array((n+1)*sides*3),3);
 mesh.setAttribute('position',data);
 for(let i=0;i<n;i++)for(let j=0;j<sides;j++){
    const k=i*sides+j,m=i*sides+(j+1)%sides;
    tri.push(k,m,m+sides,m+sides,k+sides,k)
 }
 line.side=T.DoubleSide;
 mesh.setIndex(tri);
 const thread=new T.Mesh(mesh,line);thread.frustumCulled=false;frame.add(thread);
 return function wind(k,knot){
    crank.rotation.x=k.dial;
    braid.visible=!knot;
    braid.rotation.x=-.127-.084*sin(k.ride*3);
    const t=k.ride,flex=.23*sin(t),slack=.014*k.span*(1-.79*k.pull)*(1+.37*sin(.89*t));
    // A shallow catenary. Antialias a fine thread at a distance
    // with a tapered section instead of a fixed screen-wide line.
    for(let i=0;i<=n;i++){
       const f=i/n,sag=4*slack*f*(1-f);
       const x=k.x*f+flex*sag,y=top+(k.y-top)*f-sag,z=k.z*f;
       const r=.0067+f*k.span*.00037;
       for(let j=0;j<sides;j++){
          const a=j*2*PI/sides;
          data.setXYZ(i*sides+j,x+r*cos(a),y+r*sin(a),z)
       }
    }
    data.needsUpdate=true;mesh.computeVertexNormals()
 }
}


function makeGardenSwallow(T,scene,nav){
 const {site,X,Z,top,near,make}=GardenSwallow;
 const wind=make(),word=verb=>({
    '取线头':'顺子|三个结。末了这一个，打了两回。给柳大娘摸摸。',
    '放回线头':'顺子|还系在这儿。后来的人好找。',
    '系住':'顺子|这阵风顶得住。',
    '牵一下':'顺子|瞧，翅膀一偏，连风往哪儿走都知道。',
    '放高':'顺子|再高些，划到湖心也瞧得见了。',
    '收线':'顺子|尾巴上好些补丁。谁舍得把你扔了。'
 })[verb];
 let group,paint,reel,last,inspect=4,until=0,current=null;
 function build(){
   group=new T.Group();group.name='福海南岸 · 线板';
   group.position.set(X,nav.floor(1448.64,830.96),Z);group.userData.noSnow=true;
   scene.add(group);
   reel=swallowReel(T,group,top);paint=hangSwallow(T,group)
 }
 function offer(p,o){
    if(!o||!group?.visible||near(p)>2.88||p.z<Z-.41)return null;
    const [order,other]=wind.command(o);
    return {order,other,title:'燕子纸鸢'}
 }
 function act(p,o,code){
    if(!offer(p,o)||until>0)return '';
    const verb=wind.handle(o,code);
    if(!verb)return '';
    inspect=verb==='取线头'?0:4;
    until=.16;
    const changed=last!==verb;last=verb;
    return {verb,line:changed?word(verb):''}
 }
 function close(){
    if(group)group.visible=false;
    current=last=null;until=0;inspect=4
 }
 function tick(p,t,dt,o,lite){
    if(!o){if(current)close();return}
    if(near(p)>128){
       if(group)group.visible=false;
       if(current)current=null;
       return
    }
    if(!group)build();
    group.visible=true;
    if(o!==current){
       current=o;until=0;inspect=4;wind.reset(o,t)
    }
    if(inspect<4)inspect+=dt;
    until=Math.max(0,until-dt);
    const k=wind.tick(dt);
    paint(k,lite);reel(k,o.kite?.knot||0)
 }
 function view(){
    const k=wind.pose();
    return {x:X+k.x,z:Z+k.z,y:(group?.position.y||0)+k.y}
 }
 function status(){
    if(!group?.visible)return null;
    const k=wind.pose();
    return {...view(),line:k.line,goal:current?.kite?.line,knot:current?.kite?.knot||0,
       seen:current?.kite?.seen||0,turn:k.turn,pull:k.pull,span:k.span,lean:k.lean}
 }
 function palm(available){
    if(!available)inspect=4;
    return inspect<3.16?{job:'thread',age:inspect}:null
 }
 return {offer,act,palm,reading:()=>inspect<2.99,close,tick,view,status,site,moving:wind.active}
}

