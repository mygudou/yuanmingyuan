// River lamps are anchored outside the channel, alternately on either
// side. Their reflections break in the wake. Shared geometry keeps the
// skyline readable without shadow maps or a point light per wick.
function makeGardenLights(T,lake,piers){
 const {sin,cos,PI,abs,hypot,min,max}=Math;
 const root=new T.Group(),piece=new T.Object3D(),local=new T.Object3D(),matrix=new T.Matrix4();
 root.name='福海 · 一明一暗';lake.add(root);
 const lights=[];
 for(let i=0;i<13;i++){
   const x=1443+(-1)**(i+1)*(3.63+sin(i*74.78)*.75),z=617+16.58*i;
   lights.push({x,z,h:.32,base:AgA,seed:i*1.732})
 }
 for(const p of piers){
   const x=p.x+cos(p.a)*3.3-sin(p.a)*1.87,z=p.z-sin(p.a)*3.3-cos(p.a)*1.87;
   lights.push({x,z,h:2.04,base:0,seed:p.i*3.67,post:true})
 }
 const c=document.createElement('canvas');c.width=c.height=96;
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 for(const [t,w] of [[0,1],[.14,.73],[.34,.32],[.71,.075],[1,0]])g.addColorStop(t,'rgba(255,209,129,'+w+')');
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
 const map=new T.CanvasTexture(c);
 const mat=new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false,
   blending:T.AdditiveBlending,toneMapped:false,opacity:.54});
 const plain=(color,bright=false)=>bright?new T.MeshBasicMaterial({color,toneMapped:false}):new T.MeshLambertMaterial({color});
 const iron=plain(0x5b291b),wood=plain(0x663825),gold=plain(0xd47b2e),paper=plain(0xffc253,true);
 const tube=(r,h,b=r,n=12)=>new T.CylinderGeometry(r,b,h,n);
 const pipe=(geo,m,n)=>{
    const part=new T.InstancedMesh(geo,m,n);part.frustumCulled=false;root.add(part);return part
 };
 const n=lights.length;
 const middle=pipe(tube(.171,.36,.171,8),paper,n);
 const shade=pipe(tube(.119,.098,.237,8),iron,n);
 const trim=pipe(tube(.186,.041,.186,8),gold,n*2);
 const ribs=pipe(new T.BoxGeometry(.014,.358,.016),iron,n*8);
 const rafts=pipe(tube(.315,.081,.277,8),wood,13);
 const stalks=pipe(tube(.054,2.55,.091),wood,piers.length);
 const glint=pipe(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
   map,color:0xffbb68,transparent:true,depthWrite:false,opacity:.56,blending:T.AdditiveBlending
 }),13*4);
 for(const l of lights){
   l.halo=new T.Sprite(mat);l.halo.renderOrder=3;root.add(l.halo)
 }
 const objs=[middle,shade,trim,ribs,rafts,stalks,glint];
 function put(inst,x,y,z,ry=0){
   local.rotation.set(0,ry,0);
   local.position.set(x,y,z);local.scale.setScalar(1);local.updateMatrix();
   inst.setMatrixAt(inst.count++,matrix.multiplyMatrices(piece.matrix,local.matrix))
 }
 let last=-1;
 // The spare wind lamp leaves its bracket in world coordinates.
 // Let it drift down the mooring line, even if the boat keeps going.
 const seventh=lights[6];
 let slip=null;
 const waveShape=new T.RingGeometry(.974,1,91);
 const border=waveShape.attributes.position;
 const gleam=[];
 for(let i=0;i<border.count;i++){
   const x=border.getX(i),z=border.getY(i),a=Math.atan2(x,z);
   const r=1+.032*sin(5*a+.6)+.017*cos(13*a)+.009*sin(27*a);
   border.setXY(i,x*r,z*r);
   const k=max(0,.34+.26*sin(7*a)+.31*cos(9*a)+.21*sin(23*a));
   gleam.push(k,k,k)
 }
 waveShape.setAttribute('color',new T.Float32BufferAttribute(gleam,3));
 const wake=Array.from({length:3},(_,j)=>{
   const o=new T.Mesh(waveShape,new T.MeshBasicMaterial({
     color:j===0?0xffdb9a:0xffefd7,vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,
     blending:T.AdditiveBlending
   }));
   o.rotation.set(-PI/2,0,j*1.36);o.visible=false;root.add(o);
   return o
 });
 let kissed=null;
 function launch(now,origin){
   slip={now,origin};kissed=null;last=-1
 }
 function tick(t,p,cam,lit){
   if(!lit){slip=null;kissed=null}
   if(t>=last&&t-last<.046)return;
   last=t;
   for(const b of objs)b.count=0;

   for(const l of lights){
     const key=l.seed,phase=t*2+key;
     const d=hypot(l.x-p.x,l.z-p.z);
     l.halo.visible=d<166;
     if(!l.halo.visible)continue;
     const pass=Math.exp(-((d-3.65)**2)/3.7);
     let x=l.x+(l.post?0:.12*sin(phase*.42)),y=l.base+l.h+(l.post?0:(.043+.077*pass)*sin(phase)),z=l.z;
     if(l===seventh){
       if(!lit){
         l.halo.visible=false;
         piece.position.set(x,AgA+.055+.032*sin(phase),z);
         piece.scale.setScalar(1);piece.rotation.set(0,key,.049*sin(phase));piece.updateMatrix();
         put(rafts,0,0,0);put(trim,0,.045,0);
         continue
       }
       if(slip){
         const u=min(1,max(0,(t-slip.now)/2.56)),k=u*u*(3-2*u),f=min(1,u*4.6);
         const bounce=sin(f*PI)*.288;
         x=slip.origin.x+(x-slip.origin.x)*k+slip.origin.dx*(1-u)*sin(min(1,u*4)*PI*.5);
         z=slip.origin.z+(z-slip.origin.z)*k+slip.origin.dz*(1-u)*sin(min(1,u*4)*PI*.5);
         y=slip.origin.y+(y-slip.origin.y)*f*f+bounce;
         if(!kissed&&f>=1)kissed={t,x,z};
         if(u===1)slip=null
       }
     }
     piece.position.set(x,y,z);
     piece.scale.setScalar(l.post?1.31:1);
     piece.rotation.set(l.post?0:.056*cos(phase),key,l.post?0:(.049+.23*pass)*sin(phase*.84));
     piece.updateMatrix();
     put(middle,0,0,0);put(shade,0,.244,0);
     put(trim,0,.176,0);put(trim,0,-.176,0);
     if(d<44){
       for(let i=0;i<8;i++){
         const a=i*PI/4;put(ribs,.171*sin(a),0,.171*cos(a),a)
       }
     }
     const size=(l.post?1.62:1.57)+.116*sin(phase*2.63)+min(1.8,d*.025);
     l.halo.position.set(x,y,z);l.halo.scale.setScalar(size);
     if(l.post){put(stalks,0,-1.46,0);continue}
     put(rafts,0,-.23,0);
     const a=Math.atan2(cam.position.x-x,cam.position.z-z);
     for(let i=0;i<4;i++){
       local.position.set(x+.071*sin(phase*2+i)+(.27*i+.16)*sin(a),AgA+.057,z+(.27*i+.16)*cos(a));
       local.rotation.set(-PI/2,0,a);
       local.scale.set(.94-i*.13+.18*cos(phase+i),.36+pass*.19,1);
       local.updateMatrix();glint.setMatrixAt(glint.count++,local.matrix)
     }
   }
   // Ripples stay where the lamp touched, even as the current
   // carries it down the line and the boat starts moving again.
   for(let j=0;j<wake.length;j++){
     const ring=wake[j],age=kissed?t-kissed.t-.162*j:-1;
     ring.visible=age>=0&&age<2.32;
     if(!ring.visible)continue;
     const r=.23+age*(1.65-.27*age);
     ring.scale.set(r,.96*r,1);
     ring.material.opacity=.32*(1-age/2.32)**2;
     ring.position.set(kissed.x,AgA+.046,kissed.z)
   }
   for(const b of objs){
     b.visible=!!b.count;
     if(b.visible)b.instanceMatrix.needsUpdate=true
   }
 }
 return {tick,seventh,launch}
}

// Paired, interrupted crests peel away from the moving hull. Preserve
// the heading of each crest as it leaves the gunwale: old waves must not
// pivot with the camera, rudder or the boat on the return trip.
function makeGardenWash(T,group){
 const {cos,sin,max,min,abs,hypot}=Math;
 const n=40,rows=4,size=n*rows*6*3;
 const pos=new T.BufferAttribute(new Float32Array(size),3);
 const color=new T.BufferAttribute(new Float32Array(size),3);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',pos);geo.setAttribute('color',color);
 const trail=new T.Mesh(geo,new T.MeshBasicMaterial({
   transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,blending:T.AdditiveBlending,opacity:.72
 }));
 trail.name='木橹 · 两道水痕';trail.frustumCulled=false;trail.visible=false;group.add(trail);
 const history=[],edges=new Float32Array(6*rows);
 const water=AgA+.048;
 let index=0;
 function put(x,z,c){
   pos.setXYZ(index,x,water,z);color.setXYZ(index,c*.83,c*.95,c);index++
 }
 function tick(v,t,tempo=1){
   const heading=v.a,force=min(1,abs(v.speed)*.27*tempo),lead=min(1,t*.87),h=history[0];
   const d=h?hypot(v.x-h.x,v.z-h.z):0;
   if(!h||d>.21||t-h.t>.117){
     if(d>1.8||h&&t-h.t>.65)history.length=0;
     const side=v.speed<-.01?-1:1;
     const item=history.length>=n?history.pop():{};
     item.t=t;item.x=v.x;item.z=v.z;item.f=force*lead;
     item.s=sin(heading)*side;item.c=cos(heading)*side;
     history.unshift(item)
   }
   index=0;let active=false;
   for(let i=0;i<history.length;i++){
     const p=history[i],age=t-p.t;
     if(age>2.34)break;
     const k=min(1,age*6),life=max(0,1-age/2.34);
     const light=life**2*p.f*.375;
     if(light>.008)active=true;
     const x=p.x+1.8*p.s,z=p.z+1.8*p.c;
     for(let j=0;j<rows;j++){
       const sign=(j%2===1?-1:1);
       const step=j*6,phase=p.t*13.25+j*1.6;
       const r=sign*(1.015+age*.91+(j<2?0:.14+.2*age)+sin(phase+t*2.39)*(.025+.045*k));
       const w=sign*(.019+(.047+.043*k)*(.97+cos(phase)))*(j<2?1:.63);
       const a=x+p.c*r,b=z-p.s*r,c=a+p.c*w,q=b-p.s*w;
       const glow=light*(.56+.35*sin(phase*.583))*(j<2?1:.63)*min(1,(history.length-i-1)*.39);
       if(i){
         const pa=edges[step],pb=edges[step+1],pc=edges[step+2],pq=edges[step+3],g=edges[step+4];
         put(pa,pb,g);put(a,b,glow);put(c,q,glow*.23);
         put(pa,pb,g);put(c,q,glow*.23);put(pc,pq,g*.23)
       }
       edges[step]=a;edges[step+1]=b;edges[step+2]=c;edges[step+3]=q;edges[step+4]=glow
     }
   }
   trail.visible=active&&!!index;
   pos.needsUpdate=color.needsUpdate=true;geo.setDrawRange(0,index)
 }
 return {tick,reset(){history.length=0;trail.visible=false}}
}
