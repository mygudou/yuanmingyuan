// 海晏堂。The stone lip is an ellipse, in metres, aligned with the
// jets of the garden model. Work in world space so approaching from
// either stair, steering on foot and a change of view agree.
const GardenPaperBoat=(()=>{
 const {abs,hypot,min,max,sin,cos,atan2,exp,sqrt}=Math;
 const pool=Object.freeze({x:2035-16.194,z:204,rx:6.995,rz:12.73,y:.516});
 const bowl=Object.freeze({x:2035-18.739,z:204,r:1.484});
 const length=.536,margin=length*.55,A=pool.rx-margin,B=pool.rz-margin;
 const norm=a=>atan2(sin(a),cos(a));
 const fade=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
 const curve=(z,r=0)=>pool.x-(pool.rx-r)*sqrt(max(0,1-((z-pool.z)/(pool.rz-r))**2));
 const rack=Object.freeze({x:pool.x-pool.rx-.214,z:204,y:.853});
 // The model continues the water under the two banks of pedestals
 // and the split stair. Use the exposed part by the central cascade.
 function eastern(z,pad=0){
    const d=abs(z-pool.z);
    return min(2021.069+.084*d-pad*1.004+1.767*max(0,d-2.76-.71*pad),
       2024.87-.574*d-pad*1.154)
 }
 const scale=(x,z)=>hypot((x-pool.x)/A,(z-pool.z)/B);
 const near=(p,b)=>hypot(p.x-b.x,p.z-b.z);
 function make(){
    return {...rack,vx:0,vz:0,angle:.5*Math.PI-.081,spin:0,pitch:0,roll:0,
        time:0,age:0,phase:'rim',wet:0,last:-8,cool:0,rings:[],pending:null,strokes:0}
 }
 function ring(b,x,z,pace){
    b.rings.push({x,z,pace,start:b.time});
    if(b.rings.length>6)b.rings.shift()
 }
 function slip(b){
    if(b.phase!=='rim')return false;
    b.phase='slide';b.age=0;b.cool=.65;
    return true
 }
 function push(b,x,z){
    if(b.phase!=='sail'||b.cool>0||b.pending)return false;
    const dx=x-b.x,dz=z-b.z,r=hypot(dx,dz);
    // A tap very close to the mast only rocks it. The next useful
    // stroke can be aimed a little beyond the bow or all the way across.
    const speed=.37+1.13*fade(r/1.26);
    const a=r>.097?atan2(dz,dx):b.angle;
    const ax=cos(a),az=sin(a);
    const source={x:b.x-ax*.399,z:b.z-az*.399};
    // Water rings start on the wet side of the lip.
    const k=scale(source.x,source.z);
    if(k>1){
       source.x=pool.x+(source.x-pool.x)/k;
       source.z=pool.z+(source.z-pool.z)/k
    }
    b.pending={age:0,ax,az,speed,a};
    ring(b,source.x,source.z,1);
    b.strokes++;b.cool=.38;b.last=b.time;return true
 }
 // A long return stroke follows the side of the basin that the
 // boat is already on. Tangency avoids pulling on a line that runs
 // straight through the raised bowl, including from the far stair.
 function home(b,p){
    const dx=p.x-b.x,dz=p.z-b.z,r=max(.001,hypot(dx,dz));
    const cx=bowl.x-b.x,cz=bowl.z-b.z,gap=max(.001,hypot(cx,cz));
    const clearance=bowl.r+margin+.264;
    const along=(cx*dx+cz*dz)/r,cross=(cx*dz-cz*dx)/r;
    if(along<=0||along>=r||abs(cross)>clearance)return p;
    const side=abs(cross)>.054?Math.sign(cross):b.z<bowl.z?-1:1;
    const bend=min(.999,clearance/gap);
    const angle=atan2(cz,cx)+side*(Math.asin(bend)+.103);
    return {x:b.x+2*cos(angle),z:b.z+2*sin(angle)}
 }
 // Project to the wet side of the stone and remove only the velocity
 // into the edge. The remaining velocity lets the hull skim along it.
 function deflect(b,nx,nz){
    const v=nx*b.vx+nz*b.vz;
    if(v>=0)return;
    b.vx-=1.12*v*nx;b.vz-=1.12*v*nz;
    b.spin+=.26*v*(nx*sin(b.angle)-nz*cos(b.angle))
 }
 function keep(b){
    const ax=b.x-bowl.x,az=b.z-bowl.z;
    const r=hypot(ax,az),inside=bowl.r+margin;
    if(r<inside){
       const nx=r>.001?ax/r:-1,nz=r>.001?az/r:0;
       b.x=bowl.x+nx*inside;b.z=bowl.z+nz*inside;
       deflect(b,nx,nz)
    }
    const u=b.x-pool.x,v=b.z-pool.z,k=hypot(u/A,v/B);
    if(k>1){
       // Correct along the normal. A radial correction on a long
       // ellipse adds an artificial sideways kick when skimming it.
       const x=u/(A*A),z=v/(B*B),d=hypot(x,z);
       const nx=x/d,nz=z/d;
       const m=(nx/A)**2+(nz/B)**2,h=k*k-1;
       const r=h/(d+sqrt(max(0,d*d-h*m)));
       b.x-=nx*r;b.z-=nz*r;
       deflect(b,-nx,-nz)
    }
    const side=b.z<pool.z?-1:1;
    if(abs(b.z-pool.z)>12.003){
       b.z=pool.z+side*12.003;
       deflect(b,0,-side)
    }
    const edge=eastern(b.z,margin);
    if(b.x>edge){
       const slope=(eastern(b.z+.001,margin)-eastern(b.z-.001,margin))*500;
       const den=hypot(1,slope);
       b.x=edge;
       deflect(b,-1/den,slope/den)
    }
 }
 function flow(b,live,slot,step){
    const t=b.time;
    b.wet+=((live?(slot===12?1:.61):0)-b.wet)*(1-exp(-step*2.3));
    const j=b.pending;
    if(j){
       // The crest reaches the hull after travelling the width of the bow.
       j.age+=step;
       if(j.age>=.146){
          b.vx+=j.ax*j.speed;b.vz+=j.az*j.speed;
          b.spin+=1.19*sin(j.a-b.angle)*max(0,1-abs(b.spin)/3.8);
          b.pending=null
       }
    }
    const x=b.x-bowl.x,z=b.z-bowl.z,r=max(.12,hypot(x,z));
    // A fan of runoff from the central bowl. At noon all twelve
    // outlets are feeding it. Turning off the water leaves a short wake.
    const jet=b.wet*(.115+.78*exp(-max(0,r-2)*.66));
    const vx=x*jet/r+.024*sin(.94*t+z*.49);
    const vz=z*jet/r+.024*cos(.71*t+x*.3)+b.wet*.075;
    const drag=1-exp(-1.36*step);
    b.vx+=(vx-b.vx)*drag;b.vz+=(vz-b.vz)*drag;
    const speed=hypot(b.vx,b.vz);
    if(speed>2.3){b.vx*=2.3/speed;b.vz*=2.3/speed}
    b.x+=b.vx*step;b.z+=b.vz*step;
    keep(b);
    // Heading lags the wake, so a shove from the side yaws the bow.
    const turn=norm(atan2(b.vz,b.vx)-b.angle);
    b.spin+=(max(-1.28,min(1.28,turn))*min(1,speed*6)*19-(6.6+.95*abs(b.spin))*b.spin)*step;
    b.angle=norm(b.angle+b.spin*step);
    const wake=exp(-max(0,t-b.last)*2.25);
    b.roll=.035*sin(t*3.1)+.087*wake*sin(t*9.6)-.04*b.spin;
    b.pitch=.022*sin(4*t+.7)+.078*wake*cos((t-b.last)*10);
    b.y=pool.y+.009+.005*sin(3.48*t)+.004*b.wet*cos(4.61*t)
 }
 function tick(b,dt,live,slot){
    if(b.phase==='rim')return;
    for(let rest=dt;rest>1e-9;){
       const t=min(1/96,rest);rest-=t;
       b.age+=t;b.time+=t;b.cool=max(0,b.cool-t);
       if(b.phase==='slide'){
          const a=fade(b.age/.58);
          b.x=rack.x+1.056*a;b.z=rack.z+.06*a;
          b.y=rack.y+(pool.y+.012-rack.y)*a+.235*sin(a*Math.PI);
          b.pitch=-.14*sin(a*2*Math.PI);
          b.angle=.5*Math.PI-.081-.92*a;
          if(b.age>=.58-1e-9){
             b.age=0;b.phase='sail';b.vx=.74;b.vz=.19;
             b.spin=-.57;b.last=b.time;
             ring(b,b.x,b.z,.85)
          }
       }else if(b.phase==='sail')flow(b,live,slot,t)
    }
    while(b.rings.length&&b.time-b.rings[0].start>1.63)b.rings.shift()
 }
 return Object.freeze({pool,bowl,rack,length,margin,curve,eastern,scale,near,home,make,slip,push,tick});
})();

// A page folded into a boat, with the corner of a seal on the bow.
// Both sides have inner and outer faces. No screen-facing impostors.
function foldGardenPage(T){
 const root=new T.Group(),verts=[],colors=[],tone=new T.Color();
 root.name='绛角纸船';
 function tri(color,a,b,c){
    tone.setHex(color);
    for(const p of [a,b,c]){
       verts.push(...p);colors.push(tone.r,tone.g,tone.b)
    }
 }
 function quad(color,a,b,c,d){tri(color,a,b,c);tri(color,a,c,d)}
 const dark=0x815032;
 for(const side of [-1,1]){
    const at=(x,y,z)=>[x,y,z*side];
    const tip=at(.268,.116,0),aft=at(-.268,.098,0);
    const toe=at(.157,-.014,.023),heel=at(-.163,-.014,.023);
    const rim=at(.006,.046,.103),inset=at(.01,.039,.084),ridge=at(.004,.038,.005);
    const crown=at(-.009,.188,.001),stem=at(.142,.017,.027),rear=at(-.152,.017,.027);
    tri(0xe4bd79,heel,toe,rim);
    tri(0xfddc94,rim,tip,toe);tri(0xc59a64,rim,heel,aft);
    tri(0xffefbe,tip,rim,inset);tri(0xffeab1,rim,inset,aft);
    tri(0xbb895a,tip,inset,stem);tri(0x98623f,aft,inset,rear);
    tri(0x7c4d30,stem,inset,rear);tri(0xecc07a,stem,tip,ridge);tri(0xf6cf8f,rear,aft,ridge);
    tri(0xfff5cd,crown,stem,at(0,.049,.04));tri(0xeac38a,crown,at(0,.049,.04),rear);
    tri(0xefcd8e,at(0,.049,.04),stem,rear);
    // Narrow reverse folds and two remnants of a vermilion stamp.
    const cut=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
    const lift=(a,s=1)=>[a[0]+.0005,a[1],a[2]+.001*side*s];
    tri(0xc44327,lift(tip),lift(cut(tip,rim,.252)),lift(cut(tip,toe,.39)));
    tri(0x9e3826,lift(tip,-1),lift(cut(tip,stem,.208),-1),lift(cut(tip,inset,.249),-1));
    const ink=(p,color,lo,hi,wide)=>{
       function row(h,r){
          const pt=cut(cut(crown,at(0,.049,.04),h),cut(crown,p,h),r);
          pt[2]+=.001*side;return pt
       }
       quad(color,row(lo,.16),row(lo,.16+wide),row(hi,.16+wide),row(hi,.16))
    };
    ink(stem,0xb13120,.29,.38,.48);ink(rear,0xaa3021,.29,.38,.43);
    ink(rear,dark,.618,.652,.41);ink(rear,dark,.738,.77,.24);
    ink(stem,dark,.554,.58,.52);ink(stem,dark,.642,.684,.36);
    // The ink at the waterline is tucked inside the fold.
    const stripe=(p,q,c)=>{
       const up=(v,f)=>{const a=cut(v,rim,f);a[2]+=.0007*side;return a};
       quad(c,up(p,.54),up(q,.54),up(q,.61),up(p,.61))
    };
    stripe(heel,toe,0x8d5530);stripe(tip,toe,0xa43c22);
    quad(0xc8995b,heel,toe,[.157,-.016,0],[-.163,-.016,0])
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();g.computeBoundingSphere();
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const page=new T.Mesh(g,m);page.name='旧账纸 · 两角朱印';
 page.castShadow=page.receiveShadow=true;root.add(page);
 return root
}

// A short reach over the carved parapet. Aiming uses the camera ray
// in both views. Ripples stay on the plane of the pool.
function makePoolPaper(T,layer,cam,sound,field,nav){
 const {max,min,abs,hypot,sin,cos,PI}=Math;
 const {pool,bowl,rack,eastern,near,home,make,slip,push,tick}=GardenPaperBoat;
 let b=make(),frame=null,page,heng,water,paperShade,mark=null,returning=null;
 const target=new T.Vector3(),head=new T.Vector3();
 const waterRadius=p=>hypot((p.x-pool.x)/pool.rx,(p.z-pool.z)/pool.rz);
 const inside=p=>waterRadius(p)<.998&&near(p,bowl)>bowl.r+.05&&p.x<eastern(p.z);
 // The scrolled stone is a full arm above the water in places. For
 // a line over the far edge of a scroll, slide the destination along
 // that bearing until the gold ring clears the crest. If that would
 // point through the bowl, offer the return stroke instead.
 // Crest at ten centimetre intervals from the centre to the
 // first tall scroll. The two halves of the balustrade mirror.
 const lip=[.34,.344,.365,.44,.49,.625,.714,.756,.766,.748,.666,.558,
    .438,.45,.47,.506,.556,.605,.651,.704,.74,.772,.787,.79];
 function seen(v){
    if(!inside(v))return false;
    const {x,y,z}=cam.position,dy=y-pool.y,u=v.x-x,t=v.z-z;
    let advance=1;
    if(dy<=.06)return false;
    for(const pad of [.03,.11,.21,.305]){
       const a=1/(pool.rx+pad)**2,c=1/(pool.rz+pad)**2;
       const rx=x-pool.x,rz=z-pool.z;
       const h=rx*u*a+rz*t*c,k=rx*rx*a+rz*rz*c-1;
       if(k<=0)continue;
       const d=h*h-k*(u*u*a+t*t*c);
       if(d<=0)return false;
       const r=k/(-h+Math.sqrt(d));
       if(r<=0||r>1)continue;
       const f=abs(rz+r*t);
       // Height in metres above the wet side of the lip. Lower at
       // the centre line and between two volutes.
       const at=min(lip.length-1,f*10),i=Math.floor(at);
       const top=lip[i]+(lip[Math.ceil(at)]-lip[i])*(at-i);
       const crest=(pad>.28?min(.257,top):top)+.041;
       if(dy<crest+.042)return false;
       advance=max(advance,dy*r/(dy-crest))
    }
    if(advance>1){
       v.x=x+u*advance;v.z=z+t*advance;
       head.copy(v).project(cam);
       if(!inside(v)||head.z>1||abs(head.y)>.61||abs(head.x)>.88)return false
    }
    const ux=v.x-x,uz=v.z-z;
    const m=(ux*(bowl.x-x)+uz*(bowl.z-z))/max(.001,ux*ux+uz*uz);
    if(m>0&&m<=1&&hypot(bowl.x-x-m*ux,bowl.z-z-m*uz)<bowl.r+.12&&dy*(1-m)<2.34)return false;
    if(near(v,b)<.264){
       // The page can cover the cursor. Put the mark just ahead of it.
       const d=max(.001,hypot(ux,uz));
       v.x=b.x+.383*ux/d;v.z=b.z+.383*uz/d;
       if(!inside(v))return false
    }
    return true
 }
 const pageNear=p=>waterRadius(p)<1.41&&waterRadius(p)>.81;
 function smallWake(){
    // Each strip has its own alpha. One draw for wake, push and
    // pointing rings. Fold excess strip back onto the lip of the well.
    const cap=40*16*6;
    const vertices=new Float32Array(cap*3),inks=new Float32Array(cap*4);
    const g=new T.BufferGeometry();
    const pt=new T.BufferAttribute(vertices,3),rgb=new T.BufferAttribute(inks,4);
    pt.setUsage(T.DynamicDrawUsage);rgb.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',pt);g.setAttribute('color',rgb);
    const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
        transparent:true,depthWrite:false});
    m.forceSinglePass=true;
    const f=new T.Mesh(g,m);f.frustumCulled=false;
    f.renderOrder=7;f.name='水面 · 拨痕';
    let n=0;
    function point(x,z,alpha,accent){
       const u=x-pool.x,v=z-pool.z,d=hypot(u/pool.rx,v/pool.rz);
       if(d>.998){
          x=pool.x+u*.998/d;z=pool.z+v*.998/d;alpha=0
       }
       const east=eastern(z);
       if(x>east){x=east;alpha=0}
       const r=hypot(x-bowl.x,z-bowl.z);
       if(r<bowl.r+.015){
          x=bowl.x+(x-bowl.x)*(bowl.r+.015)/max(.0001,r);
          z=bowl.z+(z-bowl.z)*(bowl.r+.015)/max(.0001,r);alpha=0
       }
       pt.setXYZ(n,x,pool.y+.012,z);
       rgb.setXYZW(n,accent?1:.67,accent?.77:.91,accent?.34:.95,alpha);
       n++
    }
    function ring(x,z,r,a,w,accent=false,off=0,arc=2*PI){
       if(r<w||a<.02||n+240>cap)return;
       const step=arc/40;
       let u=cos(off),v=sin(off);
       for(let i=1;i<=40;i++){
          const m=cos(off+step*i),k=sin(off+step*i);
          const lo=r-w,hi=r+w;
          point(x+hi*u,z+hi*v,a,accent);point(x+lo*u,z+lo*v,a,accent);
          point(x+hi*m,z+hi*k,a,accent);point(x+hi*m,z+hi*k,a,accent);
          point(x+lo*u,z+lo*v,a,accent);point(x+lo*m,z+lo*k,a,accent);
          u=m;v=k
       }
    }
    const draw=()=>{
       n=0;
       if(b.phase==='sail'){
          const pace=min(1,hypot(b.vx,b.vz)*1.17),angle=Math.atan2(b.vz,b.vx);
          if(pace>.08){
             const x=b.x-.04*b.vx,z=b.z-.04*b.vz;
             ring(x,z,.245,.48*pace,.011,false,angle-1.23,2.46);
             ring(x-.18*b.vx,z-.18*b.vz,.214,.29*pace,.007,false,angle-1.95,3.9)
          }
          for(const r of b.rings){
             const dt=b.time-r.start,m=max(0,1-dt/1.6);
             const u=(.065+dt*(1.35-dt*.27))*r.pace;
             ring(r.x,r.z,u,.72*m*m,.008+.009*m);
             ring(r.x,r.z,u-.15,.49*m*m,.009)
          }
          if(mark){
             const size=max(1,min(2.66,near(mark,cam.position)*.339));
             const pulse=.5+.5*sin(b.time*4.25);
             ring(mark.x,mark.z,(.089+.012*pulse)*size,.93,.013*size,true);
             ring(mark.x,mark.z,(.139+.02*pulse)*size,.32,.007*size,true);
             ring(mark.x,mark.z,.025*size,.99,.021*size,true)
          }
       }
       f.visible=n>0;g.setDrawRange(0,n);
       if(n>0)pt.needsUpdate=rgb.needsUpdate=true
    };
    return {mesh:f,draw}
 }
 function build(){
    frame=new T.Group();frame.name='海晏堂 · 纸船';frame.userData.noSnow=true;
    page=foldGardenPage(T);water=smallWake();
    heng=makeHeng(T,frame,field,nav,sound);
    paperShade=new T.Mesh(new T.CircleGeometry(1,28),
        new T.MeshBasicMaterial({color:0x231604,transparent:true,opacity:.27,depthWrite:false}));
    paperShade.rotation.x=-PI/2;paperShade.scale.set(.181,.064,1);
    paperShade.renderOrder=6;paperShade.name='纸船 · 投影';
    frame.add(page,water.mesh,paperShade);layer.add(frame)
 }
 function hide(){if(frame)frame.visible=false;mark=null;returning=null}
 function reset(){hide();b=make();heng?.reset()}
 function offer(p){
    if(!frame?.visible||!pageNear(p))return null;
    head.set(b.x,b.y+.105,b.z).project(cam);
    const visible=head.z>0&&head.z<1&&abs(head.x)<.95&&abs(head.y)<.98;
    if(b.phase==='rim'){
       if(near(rack,p)>2.73||head.z<0||head.z>1||abs(head.x)>1.12||head.y>.89)return null;
       return {order:'放纸船',low:!visible}
    }
    if(heng.holding)return {order:'放回水里',basket:true,wait:!heng.ready};
    if(b.phase==='slide')return {order:'拨水',wait:true};
    if(b.phase!=='sail')return null;
    const v=target.set(0,.1,.5).unproject(cam).sub(cam.position).normalize();
    let facing=false;
    if(v.y<-.021){
       const t=(pool.y-cam.position.y)/v.y;
       v.multiplyScalar(t).add(cam.position);
       facing=t>0&&t<35&&waterRadius(v)<1.04;
       if(facing&&seen(v)){
           return {order:'拨水',x:v.x,z:v.z,wait:b.cool>0}
       }
    }
    // If the bow has gone behind the bowl or under the frame, the
    // player can still send a stroke back towards their own bank.
    head.set(pool.x,pool.y,pool.z).project(cam);
    if(visible||facing||head.z>0&&head.z<1&&abs(head.x)<1.35&&abs(head.y)<1.31){
       const dest=home(b,p);
       return {order:'往回拨',x:dest.x,z:dest.z,wait:b.cool>0,far:near(p,b)>2.67}
    }
    return null
 }
 function act(q){
    if(!q)return false;
    if(q.basket){if(!q.wait)heng.send();return true}
    returning=q.far?0:null;
    if(!q.wait){
       if(b.phase==='rim'){
          if(slip(b))sound.play('rustle')
       }else if(push(b,q.x,q.z))sound.play('splash',0,{paper:true})
    }
    return true
 }
 function update(p,dt,face,free,down,ctx){
    if(near(p,pool)>38){hide();return}
    if(!frame)build();frame.visible=true;
    const before=b.phase;
    tick(b,dt,face.live,face.status().slot);
    if(before==='slide'&&b.phase==='sail')sound.play('splash',0,{paper:true});
    const line=heng.update(b,p,dt,ctx);
    const q=free&&offer(p);
    if(returning!=null){
       if(!q?.far||!down)returning=null;
       else if((returning+=dt)>.55&&!q.wait)act(q)
    }
    mark=q&&q.order==='拨水'&&q.x!=null?q:null;
    page.position.set(b.x,b.y,b.z);
    page.rotation.set(b.roll,-b.angle,b.pitch,'YXZ');
    paperShade.visible=b.phase!=='slide'&&b.phase!=='basket';
    paperShade.position.set(b.x,b.phase==='rim'?b.y-.014:pool.y+.007,b.z);
    paperShade.rotation.set(-PI/2,-b.angle,0,'YXZ');
    water.draw();return line
 }
 function status(){
    if(!frame?.visible)return null;
    const {phase,angle,strokes,age,wet,x,y,z,vx,vz,cool}=b;
    return {phase,angle,strokes,age,wet,x,y,z,vx,vz,cool,returning,net:heng.status(),mark:mark&&{x:mark.x,z:mark.z}}
 }
 return {reset,offer,act,update,status,
    choice:(p,book)=>frame?.visible&&heng.choice(p,book),
    answer:(p,book,remember)=>frame?.visible&&heng.answer(p,book,remember)}
}
