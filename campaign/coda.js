// 片尾《点名》。所有镜头和特效只依赖片内时间，可整段快进、重播或中止。
function makeCoda(T,engine,sound,options={}){
 const {scene,cam,renderer,nav,day}=engine;
 const {sin,cos,min,max,PI}=Math, mix=(a,b,t)=>a+(b-a)*t, clamp=t=>min(1,max(0,t)),
   s=t=>{t=clamp(t);return t*t*(3-2*t)},v=(...a)=>new T.Vector3(...a);
 let root,dom,veil,words,cue,line,props,sets,base,script,next,skip,elapsed,shot,card,seed,wind,sun,hemi;
 let horizon,register,linesOfNames,rollEnd,historyEnd,ruins,stage,report,readButton,reading;
 const stash=new Set(),use=item=>{stash.add(item);return item};
 function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 function mesh(parent,geo,mat){
   const ob=new T.Mesh(use(geo),use(mat));parent.add(ob);return ob
 }
 function layer(parent){
   const group=new T.Group();parent.add(group);return group
 }
 function resetView(){engine.pool?.reset?.();if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true}
 // 本子和腰牌均为镜内实物，册页、木纹和绳结在本地生成。
 function paper(w,h,draw){
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d');draw(ctx,w,h);
   const tex=use(new T.CanvasTexture(canvas));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=min(4,renderer.capabilities?.getMaxAnisotropy?.()||1);
   return tex
 }
 function propScene(){
   props=layer(root);props.name='官道 · 半本名册';
   const x=1973,z=1629;props.position.set(x,nav.floor(x,z)+.73,z);
   function box(parent,w,h,d,colour,x,y,z,rot=0){
     const obj=mesh(parent,new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:colour}));
     obj.position.set(x,y,z);obj.rotation.y=rot;return obj
   }
   function face(parent,map,w,h,x,y,z,colour=0xfff2dc){
     const obj=mesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,color:colour}));
     obj.position.set(x,y,z);obj.rotation.x=-PI/2;return obj
   }
   function path(parent,arr,r,c){
     const curve=new T.CatmullRomCurve3(arr.map(a=>v(...a)));
     return mesh(parent,new T.TubeGeometry(curve,56,r,7,false),new T.MeshBasicMaterial({color:c}))
   }
   function scratches(g,w,h,k,mode){
     for(let i=0;i<k;i++){
       let x=rand()*w,y=rand()*h;
       g.strokeStyle=(rand()<.53?'rgba(58,18,6,':'rgba(255,210,125,')+(rand()*.13+.02)+')';
       g.lineWidth=rand()*2+.35;g.beginPath();g.moveTo(x,y);
       if(mode)g.lineTo(x+rand()*4,y+rand()*h*.42);
       else g.lineTo(x+rand()*w*.11,y+rand()*9);
       g.stroke()
     }
   }
   const grain=paper(1024,600,(g,w,h)=>{
     const grad=g.createLinearGradient(0,0,w*.5,h);
     grad.addColorStop(0,'#2b100b');grad.addColorStop(.44,'#783823');grad.addColorStop(1,'#240d0c');
     g.fillStyle=grad;g.fillRect(0,0,w,h);scratches(g,w,h,13100,0);
     for(let y=100;y<h;y+=112){g.fillStyle='rgba(20,6,2,.57)';g.fillRect(0,y,w,2);g.fillStyle='#a25f3659';g.fillRect(0,y+2,w,1)}
     g.strokeStyle='#b7824199';g.lineWidth=3;g.strokeRect(31,31,w-62,h-62);g.strokeRect(39,39,w-78,h-78);
   });
   box(props,1.08,.69,.63,0x431b11,0,-.346,0);face(props,grain,1.08,.63,0,0,0);
   for(let side of [-1,1]){
     box(props,.037,.012,.63,0x82603b,.396*side,.001,0);
     for(let i=-3;i<=3;i++){
       const stud=mesh(props,new T.SphereGeometry(.005,8,5),new T.MeshBasicMaterial({color:0xd5af64}));
       stud.position.set(.396*side,.006,i*.084)
     }
   }
   const register=layer(props);register.position.set(-.047,.006,0);register.rotation.y=-.112;
   box(register,.443,.008,.314,0x130d09,.005,0,.007);
   box(register,.441,.011,.311,0x213036,0,.003,0);
   const page=paper(1344,960,(g,w,h)=>{
     const grad=g.createLinearGradient(0,0,w,h*.13);
     for(let [k,c] of [[0,'#b5976f'],[.19,'#e5cfa1'],[.45,'#d9b678'],[.502,'#78583a'],[.56,'#e9ca97'],[.81,'#dcb57e'],[1,'#ac8052']])grad.addColorStop(k,c);
     g.fillStyle=grad;g.fillRect(0,0,w,h);scratches(g,w,h,29100,0);
     for(let i=0;i<55;i++){
       let x=rand()*w,y=rand()*h,r=rand()*60+8,p=g.createRadialGradient(x,y,0,x,y,r);
       p.addColorStop(0,'#693b1b36');p.addColorStop(1,'#703e2000');g.fillStyle=p;g.fillRect(x-r,y-r,2*r,2*r)
     }
     const names=[['马厩','顺子'],['医士','周砚白'],['信使','陶七'],['舟班','阿满'],['琴师','沈槐'],['千总','梁守义'],['钟匠','罗平'],['学徒','成安']];
     g.textAlign='center';g.textBaseline='middle';
     for(let i=0;i<8;i++){
       const x=i<4?1260-i*144:565-(i-4)*144;
       g.strokeStyle='#87362898';g.lineWidth=2;g.strokeRect(x-72,65,144,821);
       g.strokeRect(x-72,65,144,202);
       for(let row=0;row<2;row++)[...names[i][row]].forEach((letter,j)=>{
         g.save();g.translate(x+rand()*8-4,row?371+j*105:125+j*79);g.rotate((rand()-.5)*.139);
         g.font=(row?'88':'64')+'px "Kaiti SC","STKaiti","KaiTi","Songti SC",serif';
         g.fillStyle=row?'#382416':'#583823';g.fillText(letter,0,0);g.restore()
       });
       if(i===2){
         g.lineWidth=8;g.strokeStyle='#882b1ee3';g.beginPath();g.moveTo(x-42,233);g.quadraticCurveTo(x+8,176,x+48,96);g.stroke()
       }else if(i!==0){
         g.lineWidth=7;g.strokeStyle='#8f3127';g.beginPath();g.moveTo(x-35,791);g.lineTo(x-19,812);g.lineTo(x+35,749);g.stroke()
       }
     }
   });
   for(const side of [-1,1])box(register,.213,.014,.299,0xb29466,side*.107,.015,0);
   face(register,page,.428,.299,0,.0227,0);
   for(let i=-2;i<=2;i++)path(register,[[-.008,.023,.057*i],[0,.024,.057*i+.002],[.008,.023,.057*i+.003]],.001,0x825435);
   let tag=layer(props);tag.position.set(.127,.033,.03);tag.rotation.y=.23;
   box(tag,.081,.006,.184,0x684223,.005,-.006,.003);
   box(tag,.079,.014,.18,0x864c1e,0,0,0);
   const tagMap=paper(354,820,(g,w,h)=>{
     let grad=g.createLinearGradient(0,0,w,h);
     grad.addColorStop(0,'#f9d78d');grad.addColorStop(.64,'#b97433');grad.addColorStop(1,'#7f431d');g.fillStyle=grad;g.fillRect(0,0,w,h);
     scratches(g,w,h,5600,1);
     for(let a of [15,27]){g.strokeStyle='#4e2310';g.lineWidth=a===15?8:2;g.strokeRect(a,a,w-a*2,h-a*2)}
     for(let [r,c] of [[34,'#79421d'],[25,'#2e1306']]){g.beginPath();g.arc(w/2,88,r,0,PI*2);g.fillStyle=c;g.fill()}
     g.font='bold 184px "Kaiti SC","STKaiti","KaiTi","Songti SC",serif';g.textAlign='center';g.textBaseline='middle';
     [...'陈长生'].forEach((c,j)=>{let y=260+193*j;g.fillStyle='#f2ba68';g.fillText(c,w/2+2,y+5);g.fillStyle='#3e1c09';g.fillText(c,w/2,y)})
   });
   face(tag,tagMap,.079,.18,0,.0074,0);
   for(let side of [-1,1]){
     let d=.002*side;
     path(tag,[[0,.006,-.071],[d,.016,-.083],[.015+d,.01,-.11],[.073,.001,-.114+d],[.107,-.013,-.098+d],[.175,-.03,-.123+d],[.223,-.03,-.081+d],[.165,-.03,.094+d]],.00245,side>0?0x9f2013:0x61130b)
   }
 }
 // 同一张周期三维纹理存四种尺度的平滑噪声。每个采样点一次硬件三线性读取。
 function* turbulence(){
   const n=48,vol=new Uint8Array(n*n*n*4);
   for(let c=0;c<4;c++){
     const cells=4<<c,lattice=Float32Array.from({length:cells**3},()=>rand()*255);
     const at=(x,y,z)=>lattice[(x%cells)+cells*((y%cells)+cells*(z%cells))];
     for(let z=0;z<n;z++){
       if(z%8===0)yield;
       for(let y=0;y<n;y++)for(let x=0;x<n;x++){
         let X=x*cells/n,Y=y*cells/n,Z=z*cells/n,ix=X|0,iy=Y|0,iz=Z|0,tx=s(X-ix),ty=s(Y-iy),tz=s(Z-iz);
         const sample=j=>mix(mix(at(ix,iy,j),at(ix+1,iy,j),tx),mix(at(ix,iy+1,j),at(ix+1,iy+1,j),tx),ty);
         vol[c+4*(x+n*(y+n*z))]=mix(sample(iz),sample(iz+1),tz)
       }
     }
   }
   const field=use(new T.Data3DTexture(vol,n,n,n));
   field.wrapR=field.wrapT=field.wrapS=T.RepeatWrapping;
   field.magFilter=field.minFilter=T.LinearFilter;field.unpackAlignment=1;field.needsUpdate=true;return field
 }
 // 沿相机射线在每座殿宇的局部空间积分。火焰与烟气各有独立的风速和消光率。
 function effects(parent,field){
   const clock={value:0},unit=new T.BoxGeometry(2,2,2),bloom=new T.SphereGeometry(1,16,10);
   const mobile=matchMedia('(pointer:coarse)').matches;
   wind=clock;
   const vert=`
     varying vec3 pos,eye,phase;
     void main(){
       pos=position;
       eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
       phase=fract(modelMatrix[3].xyz*vec3(.2113,.7153,.1183));
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`;
   function stack(fog){
     return new T.ShaderMaterial({
       transparent:true,depthWrite:false,uniforms:{field:{value:field},clock},vertexShader:vert,
       defines:{CLOUD:fog?1:0,STEPS:mobile?(fog?8:10):(fog?12:16)},
       fragmentShader:`
       uniform highp sampler3D field;
       uniform float clock;
       varying vec3 pos,eye,phase;
       void main(){
         vec3 rd=normalize(pos-eye);
         vec3 t=(sign(rd+vec3(.000001))-pos)/(rd+vec3(.000001));
         float ds=min(t.x,min(t.y,t.z))/float(STEPS);
         if(ds<=0.)discard;
         float jitter=.15+.7*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
         vec3 p=pos+rd*(ds*jitter);
         vec4 acc=vec4(0.);
         #if CLOUD==1
           float tm=clock*(.082+phase.x*.022);
         #else
           float tm=clock*(.375+phase.x*.135);
         #endif
         for(int i=0;i<STEPS;i++){
           float h=.5+.5*p.y;
           vec2 xz=p.xz;
           #if CLOUD==1
             xz.x-=h*h*.5-.135;
             float r=length(xz);
             vec4 f=texture(field,phase+p*vec3(.42,.73,.41)-tm*vec3(.27,1.,-.08))-.5;
             float noise=dot(f,vec4(.78,.57,.39,.17));
             float width=.15+.69*sqrt(h);
             float density=smoothstep(-.11,.32,width-r+noise*.85)
                  *smoothstep(0.,.11,h)*(1.-smoothstep(.52,1.,h))*(1.-smoothstep(.68,.97,length(p.xz)));
             float lit=(1.-smoothstep(.0,.38,h))*(.26+.38*noise);
             float rim=smoothstep(.18,.8,noise+r*.48)*.032;
             vec3 col=vec3(.007,.006,.009)+vec3(.84,.71,.64)*rim+vec3(.78,.107,.006)*lit;
             float a=1.-exp(-density*ds*5.1);
           #else
             xz.x-=h*h*.27+sin(9.*h-tm*4.+phase.z*6.)*h*.11;
             vec4 f=texture(field,phase+p*vec3(.69,.46,.53)-tm*vec3(.12,1.,-.04))-.5;
             float noise=dot(f,vec4(.82,.64,.45,.27));
             float r=length(xz);
             float heat=.93-r-h*.98+noise*(.72+.83*h)+.08*sin(8.*tm+phase.y*14.);
             float baseH=.11*r*r+.076*noise;
             float density=smoothstep(.045,.32,heat)
               *smoothstep(.0,.18,h-baseH)*(1.-smoothstep(.78,1.,h))*(1.-smoothstep(.75,.97,length(p.xz)));
             vec3 col=mix(vec3(.71,.019,.001),vec3(3.7,.39,.008),smoothstep(.06,.49,heat));
             col+=vec3(2.2,2.05,.23)*smoothstep(.41,.98,heat);
             float a=1.-exp(-density*ds*7.5);
           #endif
           acc+=(1.-acc.a)*vec4(col,1.)*a;
           if(acc.a>.985)break;
           p+=rd*ds;
         }
         if(acc.a<.002)discard;
         gl_FragColor=vec4(acc.rgb/acc.a,acc.a);
         #include <colorspace_fragment>
       }`
     })
   }
   const blaze=stack(false),plume=stack(true);
   const gleam=new T.ShaderMaterial({
     transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock},vertexShader:vert,
     fragmentShader:`
       varying vec3 pos,eye,phase;
       uniform float clock;
       void main(){
         float p=max(0.,dot(normalize(pos),normalize(eye-pos)));
         float a=(.17+.023*sin(11.*clock+phase.x*16.)+.014*sin(17.*clock))*pow(p,5.);
         gl_FragColor=vec4(1.,.155,.007,a);
         #include <colorspace_fragment>
       }`
   });
   // 细小灰烬有各自的升力、横向风速、旋转和寿命，使用同一次绘制。
   function ash(parent,list){
     const p=[],r=[],b=[];
     for(let [x,y,z,w,h] of list){
       const n=mobile?28:58;
       for(let i=0;i<n;i++){
         const origin=[x+(rand()-.5)*w*.9,y+h*rand()*.25,z+(rand()-.5)*w*.64],
           shape=[rand(),rand(),rand(),h];
         for(const k of [[-1,0],[1,0],[.38,1]]){
           p.push(...origin);r.push(...shape);b.push(...k)
         }
       }
     }
     const geo=new T.BufferGeometry();
     for(let [n,d,size] of [['position',p,3],['randoms',r,4],['edge',b,2]])geo.setAttribute(n,new T.Float32BufferAttribute(d,size));
     const mat=new T.ShaderMaterial({
       transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock},
       vertexShader:`
         uniform float clock;
         attribute vec4 randoms;
         attribute vec2 edge;
         varying vec4 ink;
         void main(){
           float t=fract(randoms.x+clock*(.145+.26*randoms.y));
           float spin=clock*(3.+5.*randoms.z)+12.*randoms.x;
           float size=randoms.w;
           vec3 point=position+size*vec3(.74*t*t+.12*sin(spin*.84),t*(1.15+randoms.z)+sin(spin*1.32)*.055,.11*cos(spin)+.24*t);
           vec4 mv=modelViewMatrix*vec4(point,1.);
           float dark=step(.72,randoms.z);
           float radius=clamp(size*.00265,.00054*(-mv.z),.00132*(-mv.z))*(.52+.71*randoms.y);
           vec2 shape=edge*vec2(.98,5.3-2.7*dark)*radius;
           float a=dark*spin-.31-.37*sin(spin);
           mv.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*shape;
           ink=vec4(mix(vec3(3.,.72,.024),vec3(.17,.11,.09),dark),smoothstep(.0,.13,t)*(1.-smoothstep(.45,.95,t))*.72*(1.-smoothstep(120.,540.,-mv.z)));
           gl_Position=projectionMatrix*mv;
         }`,
       fragmentShader:`
         varying vec4 ink;
         void main(){
           gl_FragColor=ink;
           #include <colorspace_fragment>
         }`
     });
     const sparks=mesh(parent,geo,mat);sparks.frustumCulled=false;sparks.renderOrder=19
   }
   function site(title,list){
     const group=layer(parent);group.name=title;group.visible=false;
     function mount(geo,mat,x,y,z,w,h,d,order){
       const obj=mesh(group,geo,mat);obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.renderOrder=order;return obj
     }
     for(let [x,y,z,w,h,d=0] of list){
       const drop=min(max(0,y-.04),h*.36+1);
       mount(unit,blaze,x,y+(h-drop)*.5,z,w*.61,(h+drop)*.5,w*.44,16);
       mount(bloom,gleam,x,y+h*.32,z,w*1.18,h*.92,w*.94,18);
       if(d){
         const scale=max(w*.81,d*.285);
         mount(unit,plume,x+scale*.135,y+h*.35+d*.5,z,scale,d*.5,scale*.85,15)
       }
     }
     ash(group,list);
     return group
   }
   // x, 底部高程, z, 火线宽度, 火苗高度, 烟柱高度。点位沿檐口、垂脊和门廊布设。
   sets=[
     site('正大光明 · 檐下',[
       [653,3.1,1113,6,12,31],[657,4,1114,6,7],[660,6.3,1112,5.6,9],
       [657,9,1105,9,14,40],[666,9.4,1106,8,7],[677,8.4,1108,10,14,43],
       [682,3.6,1114,6,9],[685,2,1114,7,13,21],[688,1.2,1110,6,8],
       [642,2,1109,13,15,44],[699,2,1109,11,13,35],[669,.35,1109,4.4,5.1]
     ]),
     site('万方安和 · 临水',[
       [418,3,681,5.2,9,21],[414,5.4,681,6.4,6],[408,4.9,682,7,8,29],[398,4,682,6.5,5.6],
       [397,3,675,6,11,36],[400,5.1,665,8,10],[406,3,664,6,7.5],[415,3,665,6,10,28],
       [416,3,654,9,14,33],[397,5,648,8,8,31],[380,3,662,7,12,42],[381,3,677,8,13,33]
     ]),
     site('海岳开襟 · 楼台',[
       [1929,3,532,11,19,57],[1937,3,545,8,9],[1947,3,552,7,13,31],
       [1954,5,552,7,8],[1965,3.6,546,8.2,14,46],[1973,4,531,9,17,51],
       [1944,5,532,6.5,16,39],[1957,5.1,533,6,11],[1954,13,533,6.8,12],
       [1949,16,527,9,15,47],[1953,3,509,13,18,49],[1935,3,515,10,17,40]
     ]),
     site('方壶胜境 · 岛岸',[
       [1665,3.6,233,5,7,23],[1627,4,214,7,11,43],[1703,3,215,8,12,50],
       [1643,6,199,11,17,65],[1654,4,201,8,9],[1661,9,200,8,10],[1672,4,201,7,12],
       [1686,6,201,11,17,57],[1700,4,198,8,14],[1643,5,173,16,19],[1666,10,175,16,26,82],
       [1689,6,171,14,22,63],[1643,4,149,15,25,74],[1663,10,146,17,22,64],[1687,6,146,16,29,79]
     ]),
     site('福海 · 远景',[
       [1443,4,564,21,27,82],[1426,5,579,11,18,48],[1459,5,578,12,24,90],[1443,4,594,10,18,71],
       [1402,3,530,15,21,49],[1457,5,564,10,17],[1431,4,594,14,11],[1483,2,590,7,8],
       [1736,4,146,17,24,93],[1978,3,305,22,28,84],[1948,5,176,23,34,93],[2028,3,204,33,36,134],
       [1604,4,236,12,16,58],[1248,3,313,22,28,108],[1176,4,363,14,21,82],[1097,3,326,22,31,100],
       [1564,4,294,15,19,61],[1543,4,288,14,14],[1278,2,259,19,21,74],[1323,4,209,34,32,117],
       [1323,4,189,29,31,94],[1477,4,209,31,37,93],[1477,3,189,28,28],[1273,3,151,21,26,78]
     ])
   ];
   // 湖面在原渲染器里有实时倒影。仅在水面标高补一层受涟漪扰动的细碎高光。
   const surface=new T.PlaneGeometry(2,2);
   const shimmer=new T.ShaderMaterial({
     transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock,field:{value:field}},
     vertexShader:`
       varying vec2 ray;
       void main(){
         vec2 view=normalize(cameraPosition.xz-modelMatrix[3].xz);
         vec2 delta=vec2(position.x,-position.y);
         ray=vec2(dot(delta,vec2(view.y,-view.x)),dot(delta,view));
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
     fragmentShader:`
       varying vec2 ray;
       uniform highp sampler3D field;
       uniform float clock;
       void main(){
         float t=clock*.1;
         vec4 f=texture(field,vec3(ray.x*.93,ray.y*5.-t,t*.29))-.5;
         float shimmer=.71*f.g+.57*f.b+.37*f.r;
         float x=abs(ray.x+.23*f.r+.14*shimmer);
         float alpha=(.09+.62*smoothstep(.04,.42,shimmer))*(1.-smoothstep(.06,.42,x));
         alpha*=smoothstep(.0,.23,ray.y)*(1.-smoothstep(.27,.98,ray.y));
         gl_FragColor=vec4(1.8,.26,.02,alpha);
         #include <colorspace_fragment>
       }`
   });
   for(let [i,x,z,r] of [[1,417,682,19],[1,401,682,22],[2,1951,549,64],[2,1930,531,68],
      [2,1972,531,68],[3,1665,217,72],[3,1627,212,73],[3,1703,214,70],[4,1443,576,141],[4,1564,294,108]]){
     const glint=mesh(sets[i],surface,shimmer);glint.rotation.x=-PI/2;glint.position.set(x,-.798,z);glint.scale.set(r,r,1);glint.renderOrder=20
   }
 }
 function titles(){
   dom=document.createElement('section');dom.id='roll-call-cinema';dom.lang='zh-CN';
   dom.innerHTML=`<style>
    #roll-call-cinema{position:fixed;z-index:2147483000;inset:0;pointer-events:none;isolation:isolate;color:#fcf1db;text-align:center;
      font:400 clamp(17px,2.1vw,32px)/1.65 "Songti SC","STSong","SimSun",serif;letter-spacing:.1em;
      --trim:min(7.15vh,8vw);background:radial-gradient(ellipse at 50% 42%,transparent 28%,#100a0822 62%,#06050585 104%),
      linear-gradient(to top,#040304b8 3%,#0705057c 13%,transparent 31%,transparent 79%,#0e070521 93%)}
    #roll-call-cinema:before,#roll-call-cinema:after{content:"";position:absolute;left:0;right:0;top:0;height:var(--trim);background:#070607}
    #roll-call-cinema:after{top:auto;bottom:0}
    #roll-call-cinema .eclipse{position:absolute;inset:0;background:#070607;opacity:1}
    #roll-call-cinema .lines{position:absolute;left:4%;right:4%;bottom:calc(var(--trim) + 4.5vh);text-wrap:balance;
      text-shadow:0 2px 5px #0a0605,0 0 14px #090605,0 0 36px #000;opacity:0;white-space:pre-line}
    #roll-call-cinema .lines.centre{top:48%;bottom:auto;transform:translateY(-50%)}
    #roll-call-cinema .lines small{display:block;letter-spacing:.26em;color:#e3c49b;font:500 clamp(12px,1.21vw,18px)/1.5 "Songti SC","STSong","SimSun",serif;margin-bottom:.53em}
    #roll-call-cinema .scroll{position:absolute;inset:13% 6% 12%;overflow:hidden;mask-image:linear-gradient(transparent,#000 14%,#000 86%,transparent);font-size:clamp(15px,1.7vw,26px);letter-spacing:.04em;line-height:1.8;text-wrap:balance}
    #roll-call-cinema .scroll p{margin:.72em auto;max-width:33em}
    #roll-call-cinema .scroll h3{font-size:1.03em;font-weight:400;letter-spacing:.45em;color:#e1bc85}
    #roll-call-cinema .lines.centre{max-width:27em;margin:auto;line-height:1.89}
    #roll-call-cinema small:empty{display:none}
    #roll-call-cinema .skip-coda{position:absolute;right:max(14px,env(safe-area-inset-right));top:max(7px,env(safe-area-inset-top));
      border:0;outline-offset:0;background:#100d0a20;color:#f7ebd9cf;min-height:38px;min-width:72px;
      border-radius:4px;text-shadow:0 1px 4px #000;font:400 13px/1.4 "Songti SC",serif;
      cursor:pointer;letter-spacing:.16em;touch-action:manipulation;pointer-events:auto;z-index:1}
    #roll-call-cinema .skip-coda.read-ledger{right:auto;left:max(14px,env(safe-area-inset-left));min-width:84px}
    #roll-call-cinema .skip-coda.read-ledger[hidden]{display:none}
    #roll-call-cinema .skip-coda:hover,#roll-call-cinema .skip-coda:focus-visible{background:#0807079c;color:#fff7d9}
    @media(max-height:490px){#roll-call-cinema{font-size:16px;line-height:1.4}#roll-call-cinema .lines small{margin-bottom:.21em}}
    </style><div class="eclipse"></div><div class="lines" aria-live="polite"><small></small><span></span></div><button type="button" class="skip-coda" data-story-control aria-label="跳过片尾" title="跳过片尾（Esc）">跳过 〉</button>`;
   document.body.appendChild(dom);
   veil=dom.querySelector('.eclipse');words=dom.querySelector('.lines');cue=words.firstChild;line=words.lastChild;
   register=document.createElement('div');register.className='scroll';register.hidden=true;
   linesOfNames=document.createElement('div');register.append(linesOfNames);dom.append(register);
   const button=dom.querySelector('button');
   button.onpointerdown=e=>e.stopPropagation();
   button.onclick=e=>{e.stopPropagation();if(skip)skip();else next=true};
   reading=false;
   readButton=document.createElement('button');
   readButton.type='button';readButton.className='skip-coda read-ledger';readButton.hidden=true;
   readButton.setAttribute('data-story-control','');readButton.textContent='停下读';
   readButton.title='暂停或继续读手记（空格）';
   readButton.onpointerdown=button.onpointerdown;
   readButton.onclick=e=>{e.stopPropagation();toggleReading()};
   dom.append(readButton)
 }
 function toggleReading(){
   if(!root||stage!=='register'||readButton.hidden)return;
   reading=!reading;readButton.textContent=reading?'接着读 〉':'停下读'

 }
 // 开始时间、结束时间、机位及焦点的起止坐标、垂直视角。台词之间特意空出无人应答的时间。
 const lenses=[
   [0,8,[1973,3.4,1626],[1974,3.95,1616],[1973,3.5,1571],[1973,3.7,1571],36,34],
   [8,27,[-.066,.42,.357],[.104,.339,.227],[-.041,.02,.012],[.074,.021,.013],36,34],
   [27,38,[2002,3.32,199.3],[1993,10,204.4],[2028,5.74,204],[2028,5.2,204],43,42],
   [38,48,[669,8,1144],[664,6.4,1136],[669,7.5,1107],[670,7.9,1107],42,39],
   [48,58,[427,3.62,701],[424,4.1,705],[403,4.2,674],[401,4.8,673],48,45],
   [58,69,[2012,38,628],[1962,17.7,639],[1951,9.4,531],[1951,11.5,531],36,30],
   [69,79,[1702,43,340],[1679,54,303],[1665,10,182],[1665,12,176],42,40],
   [79,95,[1568,101,792],[1530,235,988],[1443,15,525],[1423,17,466],42,48]
 ];
 function write({pack=gardenRecord(),events=[]}){
   const echoes=GardenMemory.echo(pack),dt=34.2/echoes.length;
   script=echoes.map(([title,text],i)=>[39+i*dt,38.5+(i+1)*dt,title,text]);
   script.push([74.1,78.65,'','顺子。'],[80.55,85.3,'','奴才在。']);
   const title=document.createElement('h3');title.textContent=GardenMemory.heading(pack);linesOfNames.append(title);
   const lines=GardenMemory.names(pack,events);
   const inscription=lines.length?lines:['这一页还是空的。'];
   for(const text of inscription){
     const p=document.createElement('p');p.textContent=text;linesOfNames.append(p)
   }
   // Some accounts contain the last words as well as a gesture.
   // Leave room to read the longer ones, especially on narrow screens.
   rollEnd=89+Math.min(140,9.6+lines.reduce((t,line)=>t+Math.max(1.74,line.length/9),0));
   let time=rollEnd+.6;
   for(const [date,text] of GARDEN_HISTORY){
     const duration=Math.max(5.2,text.length*.18+1.2);
     script.push([time,time+duration,date,text,true]);time+=duration+.58
   }
   historyEnd=time+.6;
   script.push([historyEnd+2,historyEnd+9,'今日　·　长春园西洋楼','大水法遗址意象'],
     [historyEnd+11,historyEnd+16.8,'圆明三园','最后一骑',true]);
   horizon=historyEnd+17;
   report={echoes,lines,history:GARDEN_HISTORY.length,end:horizon,ruinsAt:historyEnd}
 }
 function epilogue(t){
   const scroll=t<rollEnd;
   if(stage!=='register'&&scroll){stage='register';register.hidden=false;words.style.opacity=0}
   if(scroll){
     const u=clamp((t-89)/(rollEnd-89));
     readButton.hidden=!report.lines.length||t<90||t>rollEnd-1;
     register.style.opacity=s(min(t-89,rollEnd-t));
     // Read height on entry and resize only. A long page scrolls through the whole aperture.
     const w=cam.aspect;
     if(report.aspect!==w){
       report.aspect=w;
       report.travel=register.clientHeight;report.page=linesOfNames.scrollHeight||linesOfNames.clientHeight
     }
     const dist=report.travel*(.84-u*.63)-report.page*u;
     linesOfNames.style.transform='translateY('+dist.toFixed(2)+'px)';
     return
   }
   register.hidden=readButton.hidden=true;stage='history';
   if(t>=historyEnd){
     stage='ruins';
     if(!ruins)ruins=makeGardenRuins(T,cam,renderer,use,rand,paper);
     const u=s((t-historyEnd)/11);
     ruins.move(u);veil.style.opacity=max(1-s((t-historyEnd)/1.6),s((t-historyEnd-8.5)/2.5))
   }
   plate(t)
 }
 function plate(t){
   const current=script.find(a=>t>=a[0]&&t<a[1]);
   if(!current){words.style.opacity=0;return}
   if(card!==current){
     if(current[2]==='门外'&&!report.lines.length)sound?.play?.('beyondDoor',-.31,{back:.62});
     card=current;cue.textContent=current[2];line.textContent=current[3];words.classList.toggle('centre',!!current[4]);
   }
   words.style.opacity=s(min(t-current[0],current[1]-t)/.59)
 }
 // Keep the embers outside the scene until the last watch ends. A save
 // already at the credits can finish the very same generator synchronously.
 let noise=null,embers=null;
 function prepare(){
   if(embers)return embers;
   if(!noise){seed=18601018;noise=turbulence()}
   const part=noise.next();
   if(!part.done)return null;
   noise=null;embers=new T.Group();effects(embers,part.value);
   return embers
 }
 function start(details={}){
   if(root)stop();
   sun=scene.children.find(o=>o.isDirectionalLight);hemi=scene.children.find(o=>o.isHemisphereLight);
   const light=l=>l&&{color:l.color.clone(),ground:l.groundColor?.clone(),intensity:l.intensity};
   base={phase:day.id,sun:light(sun),hemi:light(hemi),fog:scene.fog?.color.clone(),
     position:cam.position.clone(),quaternion:cam.quaternion.clone(),fov:cam.fov,near:cam.near,zoom:cam.zoom};
   stage='embers';next=false;skip=details.skip;elapsed=38;shot=-1;
   while(!prepare()){}
   root=embers;embers=null;root.name='尾声 · 点名';scene.add(root);
   titles();write(details);
   tick(0)
 }
 const from=v(),to=v();
 function tick(dt){
   if(!root||next)return true;
   const last=elapsed,t=elapsed=min(horizon,elapsed+(reading?0:max(0,dt)));
   if(t>=horizon)return true;
   if(t>=89){
     if(last<89){veil.style.opacity=1;words.style.opacity=0;sound?.play?.('bell')}
     epilogue(t);return false
   }
   const ix=lenses.findIndex(a=>t<a[1]);
   if(ix<0){veil.style.opacity=1;words.style.opacity=0;return true}
   const [start,end,A,B,C,D,fov,endFov]=lenses[ix];
   const k=(t-start)/(end-start),u=mix(k,s(k),.31);
   if(ix!==shot){
     const phase=ix<3?1:4;
     if(day.id!==phase)day.set(phase);
     if(ix===1&&!props)propScene();
     if(props)props.visible=ix===1;
     for(let i=0;i<sets.length;i++)sets[i].visible=(ix===i+3)||(ix===7&&i>=2)||(ix===6&&i===4);
     shot=ix;resetView()
   }
   if(t>=38){
     const flicker=options.flash===0?0:.095*sin(t*9.2)+.058*sin(t*17.4+.37)+.041*sin(t*6.1);
     if(sun){sun.color.setHex(0xff9453);sun.intensity=2.16+flicker}
     if(hemi){hemi.color.setHex(0xada0ab);hemi.groundColor.setHex(0xe26c39);hemi.intensity=1.06+flicker*.54}
     if(scene.fog)scene.fog.color.setHex(0x553337)
   }
   if(dt<1)for(const [a,sfx] of [[8,'bell'],[38.3,'flame'],[48.4,'flame'],[60,'flame'],[74.1,'flame'],[88.5,'bell']])
     if(t>=a&&last<a)sound?.play?.(sfx);
   from.set(...A).lerp(to.set(...B),u);cam.position.copy(from);
   from.set(...C).lerp(to.set(...D),u);
   if(ix===1){
     // 窄屏先对准陶七一栏，再把腰牌移入画面中央。
     const offset=.074*s((1.54-cam.aspect)/1.09);
     cam.position.add(props.position);from.add(props.position);cam.position.x+=offset;from.x+=offset
   }
   cam.lookAt(from);
   cam.zoom=1;cam.fov=mix(fov,endFov,u)+min(ix===1?33:19,max(0,(1.21-cam.aspect)*43))+(ix===1?2.5*s((1.6-cam.aspect)/.35):0);
   cam.updateProjectionMatrix();cam.updateMatrixWorld();
   wind.value=t;
   const cut=min((t-start)/(ix===0?1.53:.73),(end-t)/.51);
   veil.style.opacity=max(1-s(cut),ix===1?s((t-21.6)/2.42):0,s((t-86)/4));
   plate(t);return false
 }
 function stop(){
   if(!root)return;
   scene.remove(root);dom.remove();
   for(let asset of stash)asset.dispose();
   stash.clear();
   const restore=(l,d)=>{
     if(l&&d){l.color.copy(d.color);l.intensity=d.intensity;if(d.ground)l.groundColor.copy(d.ground)}
   };
   if(day.id!==base.phase)day.set(base.phase);
   restore(sun,base.sun);restore(hemi,base.hemi);
   if(base.fog&&scene.fog)scene.fog.color.copy(base.fog);
   cam.position.copy(base.position);cam.quaternion.copy(base.quaternion);cam.fov=base.fov;
   cam.zoom=base.zoom;cam.near=base.near;cam.updateProjectionMatrix();cam.updateMatrixWorld();resetView();
   root=dom=veil=words=cue=line=props=sets=base=script=skip=card=wind=sun=hemi=stage=report=ruins=register=linesOfNames=readButton=null
 }
 return {start,prepare,tick,stop,toggleReading,get separate(){return !!ruins||stage==='register'||stage==='history'},
   render(){
     ruins?.render();
     return !!ruins&&elapsed-historyEnd>=7.5
   },
   status(){return root?{stage,time:elapsed,date:card?.[2],words:card?.[3],entries:report.lines.length,
     captions:report.history,imageTime:elapsed-historyEnd,echoes:report.echoes}:null}
 }
}
