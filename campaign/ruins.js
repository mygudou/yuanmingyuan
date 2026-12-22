// 今日大水法。依遗址特征作的意象，独立布景，不修改三园模型。
// 层层券石、残基和石构件用相同几何体批量绘制，地面有低矮的围护。
function makeGardenRuins(T,cam,renderer,use,random,paper){
 const {PI,cos,sin,min,max}=Math;
 const site=new T.Scene();site.name='今日 · 大水法遗址意象';
 site.background=new T.Color(0xcedbe0);site.fog=new T.FogExp2(0xdee3dd,.036);
 const light=new T.DirectionalLight(0xfff2cf,2.26);light.position.set(-7,6,4);
 site.add(light,new T.HemisphereLight(0xe2e8f2,0xa9967a,1.81));
 const limestone=paper(512,512,(c,w,h)=>{
   c.fillStyle='#faf6ef';c.fillRect(0,0,w,h);
   for(let i=0;i<1200;i++){
     c.fillStyle=i%3?'#5f504212':'#fff9eb19';
     c.beginPath();c.ellipse(random()*w,random()*h,random()*42,random()*14,2.5,0,PI*2);c.fill()
   }
   for(let i=0;i<7000;i++){
     c.fillStyle=random()<.7?'#4c3a2a55':'#f0eed74d';
     c.fillRect(random()*w,random()*h,random()*3,random()*6)
   }
 });
 const box=use(new T.BoxGeometry()),shaft=use(new T.CylinderGeometry(.46,.5,1,22)),cap=use(new T.CylinderGeometry(.5,.5,1,20)),
       stone=use(new T.SphereGeometry(1,8,6)),ring=use(new T.TorusGeometry(.45,.05,6,22));
 const chalk=0xe0d6c1,sand=0xc5baa4,shade=0x9f9583,rubble=0xb2a38e,lichen=0x978f6e;
 const rows=new Map(),tmp=new T.Object3D();
 function make(g,color,x,y,z,w,h,d,rz=0,ry=0,rx=0){
   const key=g.id+'-'+color;
   if(!rows.has(key))rows.set(key,{g,color,poses:[]});
   tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();
   rows.get(key).poses.push(tmp.matrix.clone())
 }
 function block(...args){make(box,...args)}
 function stump(x,y,z,ht,width,whole){
    for(const [off,wide,h] of [[.09,1.73,.18],[.218,1.47,.095],[.324,1.24,.19]]){
       make(cap,sand,x,y+off,z,width*wide,h,width*wide)
    }
    make(shaft,random()<.5?sand:chalk,x,y+.39+ht/2,z,width,ht,width);
    make(ring,shade,x,y+.468,z,width*1.06,width*1.06,.66,0,0,PI/2);
    if(whole){
       make(cap,sand,x,y+ht+.433,z,1.18*width,.13,1.18*width);
       for(let n=0;n<11;n++){
          const a=n*PI*2/11;
          make(stone,chalk,x+width*.54*cos(a),y+ht+.62,z+width*.54*sin(a),.082,.224,.092,.31,a)
       }
       block(chalk,x,y+ht+.82,z,width*1.62,.17,width*1.62)
    }else make(cap,rubble,x,y+ht+.406,z,width*.92,.09,width*.9,.083)
 }
 // The western garden survives in fragments. Keep clear sky in the central arch.
 block(0xa7997b,0,-.14,0,80,.26,60);
 for(let side of [-1,1]){
   block(lichen,side*12,.015,-2,15,.05,24);
   for(let row=0;row<3;row++)for(let i=0;i<4;i++)
     block(row===2?chalk:sand,side*(.76+1.53*i),.104+row*.221,-.19-row*.31,1.52,.216,3.54-.23*row);
   for(let i=0;i<5;i++){
     block(i===0?sand:rubble,side*1.32,.875+.473*i,-.35,1.16,.463,1.3);
     block(chalk,side*1.2,.888+.473*i,.31,.81,.455,.12)
   }
   block(sand,side*1.35,3.16,-.36,1.57,.29,1.52);
   stump(side*1.79,.647,.426,1.78,.51,true);
   stump(side*2.92,.651,-.33,side===1?2.66:1.81,.78,side>0);
   stump(side*4.33,.658,-.6,side===1?1.02:2.53,.65,side<0);
   stump(side*5.67,.645,-.49,side===1?1.53:.58,.74,false);
   for(let i=0;i<8;i++){
      const h=1.51+random()*3;
      stump(side*(1.73+i*1.39),.09,-5-random()*1.6,h,.77,i===1)
   }
   for(let i=0;i<36;i++){
     let x=(1.42+random()*7.2)*side,z=1.56+random()*4;
     block(random()<.7?sand:shade,x,.16+random()*.084,z,.33+random()*.72,.17+random()*.42,.34+random()*.57,.21*random(),PI*random(),.19*random())
   }
   for(let j=0;j<62;j++){
     const a=(j+2)*PI/139;
     block(j%3?chalk:sand,side*sin(a)*3.92,.23,5.6-cos(a)*3.28,.095,.44,.39,0,-side*a)
   }
 }
 for(let i=0;i<15;i++){
   const a=(i+.5)*PI/15;
   for(const [r,w,h,z,depth,c] of [[1.2,.32,.87,-.29,1.35,sand],[.848,.193,.15,.428,.22,chalk],[1.507,.353,.17,.449,.32,chalk]]){
     if(i===10&&r>1.4)continue;
     block(c,r*cos(a),3.16+r*sin(a),z,w,h,depth,a-PI/2)
   }
 }
 block(chalk,0,4.47,.53,.45,.77,.32);
 for(let i=0;i<5;i++)make(stone,sand,(i-2)*.062,4.53,.73,.035,.25,.06,.18*(2-i));
 for(let i=0;i<150;i++){
    const x=(random()-.5)*42,z=-10-random()*14;
    if(Math.abs(x)<4.2)continue;
    block(0x493b34,x,1.86,z,.21,4.3,.234);
    for(let j=0;j<3;j++)make(stone,[0x52583f,0x81815e,0x939068][i%3],x+random(),2.4+random()*3,z,1.75,1.46+random(),2)
 }
 for(let i=0;i<840;i++){
    const x=(random()-.5)*23,z=random()*11-3;
    if(Math.abs(x)>5||z>1.48)block(i%2?0x9b9264:0x716442,x,.021,z,.021,.06+random()*.14,.019,random()-.58)
 }
 for(let i=-6;i<=6;i++){
   block(0x54564e,i*1.8,.308,6.8,.086,.616,.089);
   block(0x54564e,i*1.8,.51,6.8,1.8,.021,.021)
 }
 for(const {g,color,poses} of rows.values()){
    const surface=use(new T.MeshStandardMaterial({color,roughness:.97,map:color>=0x978f6e?limestone:null}));
    const batch=use(new T.InstancedMesh(g,surface,poses.length));
    poses.forEach((p,i)=>batch.setMatrixAt(i,p));
    batch.frustumCulled=false;site.add(batch)
 }
 function move(u){
    const narrow=max(0,1.28-cam.aspect);
    cam.position.set(-1.7+1.58*u,1.88+u*.45,12.1-1.17*u+narrow*2.65);
    cam.lookAt(.12,2.3,-.65);
    cam.fov=38+min(19,narrow*25);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 return {move,render(){
    const save=renderer.autoClear;
    renderer.setRenderTarget(null);renderer.autoClear=true;
    try{renderer.render(site,cam)}finally{renderer.autoClear=save}
 }}
}
