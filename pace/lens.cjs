'use strict';
// Optional offline framing check, LENS_DIR=/tmp/frames node pace/offline.cjs escort.
// Project the game's near geometry into a depth buffer, including the garden
// around the actor. It can find clipped subjects and walls across a lens
// without a browser. It does not simulate shaders, lighting or UI text.
const fs=require('node:fs'),path=require('node:path');
const {deflateSync,crc32}=require('node:zlib');
function png(w,h,pixels){
 const int=v=>{const b=Buffer.alloc(4);b.writeUInt32BE(v);return b};
 const chunk=(tag,data)=>{const bytes=Buffer.concat([Buffer.from(tag),data]);return Buffer.concat([int(data.length),bytes,int(crc32(bytes))])};
 const buf=Buffer.alloc((w*3+1)*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const color=pixels[y*w+x],p=y*(w*3+1)+1+x*3;
   buf[p]=color>>16;buf[p+1]=color>>8;buf[p+2]=color
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([int(w),int(h),Buffer.from([8,2,0,0,0])])),
   chunk('IDAT',deflateSync(buf)),chunk('IEND',Buffer.alloc(0))])
}
// The garden starts with the distant (8 m) hill mesh in every cell.
// Load the same near terrain as a frame at this eye position. Otherwise
// an entire trail may appear to be buried on a perfectly walkable slope.
const terrain=new WeakMap();
function prepare({scene,top}){terrain.set(scene,top)}
function capture(scene,cam,filename,subject,inspect){
 terrain.get(scene)?.update(cam);
 const w=cam.aspect>1?480:228,h=Math.round(w/cam.aspect);
 const drift=path.basename(filename).startsWith('haze-');
 const depthLimit=inspect?cam.position.y*3.5+63:drift?195:subject?28:scene.name==='今日 · 大水法遗址意象'?34:path.basename(filename).startsWith('loot-')?26:14;
 const bg=0x959687,pixels=new Uint32Array(w*h).fill(bg),depth=new Float32Array(w*h).fill(1000);
 const {min,max,ceil,floor,abs,sqrt}=Math;
 scene.updateMatrixWorld();cam.updateMatrixWorld();
 const vp=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse);
 const transform=vp.clone(),local=vp.clone(),mat=vp.clone(),v=cam.position.clone();
 const eye=cam.position,pose=cam.matrixWorldInverse;
 if(!vp.elements.every(Number.isFinite))throw Error('Invalid projection '+filename);
 const faults=new Set();
 const coverage=subject?new Uint8Array(w*h):null;
 let left=w,right=-1,top=h,bottom=-1;
 const belongs=new Set();
 if(subject)subject.traverseVisible(o=>belongs.add(o));
 let vertices=new Float32Array(2048),count=0;
 function draw(o,matrix){
   const belongsHere=coverage&&belongs.has(o);
   if(drift&&belongsHere)return;
   const geo=o.geometry,main=Array.isArray(o.material)?o.material[0]:o.material;
   const xyz=geo.attributes.position,indices=geo.index?.array;
   if(!xyz?.count||!main||!main.visible||main.opacity<.19)return;
   if(!geo.boundingSphere)geo.computeBoundingSphere();
   if(!matrix.elements.every(Number.isFinite)){
     const names=[];
     for(let x=o;x;x=x.parent)if(x.name)names.unshift(x.name);
     const issue=names.join(' → ');
     if(!faults.has(issue))console.error('Invalid position',path.basename(filename),issue);
     faults.add(issue);process.exitCode=1;return
   }
   const b=geo.boundingSphere,r=b.radius*matrix.getMaxScaleOnAxis();
   v.copy(b.center).applyMatrix4(matrix).applyMatrix4(pose);
   if(v.z-r>0||v.z+r< -depthLimit||abs(v.x)-r>(r-v.z)/cam.projectionMatrix.elements[0]||abs(v.y)-r>(r-v.z)/cam.projectionMatrix.elements[5])return;
   const a=transform.multiplyMatrices(vp,matrix).elements;
   if(vertices.length<xyz.count*4+16)vertices=new Float32Array(xyz.count*4+16);
   const tint=geo.attributes.color,base=main.color?.getHex()||0x87837d;
   let color=base;
   const linear=(q,c)=>(c&255)*sqrt(min(1,max(q,0)))|0;
   const morph=o.isSkinnedMesh||o.morphTargetInfluences?.some(Boolean);
   for(let j=0,k=0;j<xyz.count;j++,k+=4){
     if(morph)o.getVertexPosition(j,v);else v.fromBufferAttribute(xyz,j);
     const {x,y,z}=v,t=a[3]*x+a[7]*y+a[11]*z+a[15];
     vertices[k]=(1+(a[0]*x+a[4]*y+a[8]*z+a[12])/t)*w*.5;
     vertices[k+1]=(1-(a[1]*x+a[5]*y+a[9]*z+a[13])/t)*h*.5;
     vertices[k+3]=t;vertices[k+2]=(a[2]*x+a[6]*y+a[10]*z+a[14])/t
   }
   const n=indices?indices.length:xyz.count;
   for(let j=0;j<n-2;j+=3){
     const i=4*(indices?indices[j]:j),k=4*(indices?indices[j+1]:j+1),l=4*(indices?indices[j+2]:j+2);
     const near=cam.near,na=vertices[i+3]<near,nb=vertices[k+3]<near,nc=vertices[l+3]<near;
     if(na&&nb&&nc)continue;
     if(tint&&main.vertexColors)color=linear(tint.getX(i/4),base>>16)<<16|linear(tint.getY(i/4),base>>8)<<8|linear(tint.getZ(i/4),base);
     if(!(na||nb||nc)){triangle(i,k,l);continue}
     // Clip visible edges of big water quads and doors behind the lens.
     const clipped=[];
     let extra=4*xyz.count;
     for(const [p,q] of [[i,k],[k,l],[l,i]]){
       const a=vertices[p+3],b=vertices[q+3];
       if(a>=near)clipped.push(p);
       if((a>=near)===(b>=near))continue;
       const u=(near-a)/(b-a);
       for(let axis=0;axis<2;axis++)vertices[extra+axis]=(a*vertices[p+axis]*(1-u)+b*vertices[q+axis]*u)/near;
       vertices[extra+2]=-1;
       clipped.push(extra);extra+=4
     }
     for(let n=2;n<clipped.length;n++)triangle(clipped[0],clipped[n-1],clipped[n])
   }
   function triangle(i,k,l){
     const ax=vertices[i],ay=vertices[i+1],az=vertices[i+2],bx=vertices[k],by=vertices[k+1],bz=vertices[k+2],cx=vertices[l],cy=vertices[l+1],cz=vertices[l+2];
     if(az>1||bz>1||cz>1)return;
     const x0=max(0,ceil(min(ax,bx,cx))),x1=min(w-1,floor(max(ax,bx,cx)));
     if(x0>x1)return;
     const y0=max(0,ceil(min(ay,by,cy))),y1=min(h-1,floor(max(ay,by,cy)));
     if(y0>y1)return;
     const ab=bx-ax,ac=cx-ax,bb=by-ay,bc=cy-ay;
     const area=ab*bc-ac*bb;
     if(abs(area)<.0001||main.side===0&&area>0||main.side===1&&area<0)return;
     const iz=1/area;
     const factor=.72+.24*abs(bb)/(abs(ab)+abs(bb)+.001);
     const f=val=>min(255,floor(val*factor+5));
     const c=f(color>>16)<<16|f(color>>8&255)<<8|f(color&255);
     for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
       const u=((x-ax)*bc-(y-ay)*ac)*iz;
       if(u<0||u>1)continue;
       const s=((y-ay)*ab-(x-ax)*bb)*iz;
       if(s<0||s+u>1)continue;
       const z=az+u*(bz-az)+s*(cz-az),id=w*y+x;
       if(z<depth[id]){depth[id]=z;pixels[id]=c;if(coverage)coverage[id]=+belongsHere}
     }
     count++
   }
 }
 scene.traverseVisible(o=>{
   if(!o.isMesh||!o.layers.test(cam.layers))return;
   if(!o.isInstancedMesh){draw(o,o.matrixWorld);return}
   for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,local);draw(o,mat.multiplyMatrices(o.matrixWorld,local))
   }
 });
 // Plane masks travel independently, so sample each at its ray hit.
 // Compositing estimates occlusion only. GPU lighting and fog are excluded.
 let haze;
 if(drift&&subject){
   const alpha=new Float32Array(w*h);
   for(const plane of subject.children){
     const {map,opacity,color}=plane.material;
     const inv=plane.matrixWorld.clone().invert(),reverse=inv.clone().multiply(vp.clone().invert());
     const origin=cam.position.clone().applyMatrix4(inv);
     const forward=vp.clone().multiply(plane.matrixWorld);
     const {width,height,data}=map.image,c=color.getHex();
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
       v.set((x+.5)*2/w-1,1-(y+.5)*2/h,0).applyMatrix4(reverse).sub(origin);
       const t=-origin.z/v.z;
       if(!(t>0))continue;
       const u=v.x*t+origin.x+.5,q=v.y*t+origin.y+.5;
       if(u<0||u>=1||q<0||q>=1)continue;
       const id=y*w+x;
       if(v.set(u-.5,q-.5,0).applyMatrix4(forward).z>depth[id])continue;
       const k=(floor(q*height)*width+floor(u*width))*4,a=opacity*data[k+3]/255;
       if(a<=0)continue;
       const b=pixels[id],shade=a*data[k]/255;
       const mix=j=>Math.round(((b>>j)&255)*(1-a)+((c>>j)&255)*shade);
       pixels[id]=(mix(16)<<16)|(mix(8)<<8)|mix(0);
       alpha[id]+=a*(1-alpha[id]);coverage[id]=+(alpha[id]>.1)
     }
   }
   const mean=alpha.reduce((n,x)=>n+x,0)/alpha.length;
   const opaque=alpha.reduce((n,x)=>n+(x>.86),0)/alpha.length;
   haze={mean,opaque};
 }
 if(coverage)for(let i=0;i<coverage.length;i++){
   if(!coverage[i])continue;
   left=min(left,i%w);right=max(right,i%w);top=min(top,floor(i/w));bottom=max(bottom,floor(i/w))
 }
 if(inspect)inspect({w,h,pixels,depth});
 fs.writeFileSync(filename,png(w,h,pixels));
 return {file:path.basename(filename),haze,...(coverage?{edges:[left,top,w-1-right,h-1-bottom],visiblePixels:coverage.reduce((n,v)=>n+v,0)}:{}),triangles:count,near:cam.near,from:eye.toArray(),fov:cam.fov}
}
// Distances in metres from the moving hand vertices to the barrel
// and stock. Only sample a few stills, after the two hands close.
function gripDistance(stock,{cam,Triangle}){
 const gun=stock.getObjectByName('宫中鸟枪'),a=gun.geometry.attributes.position;
 stock.parent.updateMatrixWorld(true);
 const p=cam.position.clone(),q=p.clone(),bins=new Map(),index=gun.geometry.index.array;
 const verts=Array.from({length:a.count},(_,i)=>q.fromBufferAttribute(a,i).clone());
 // Index triangles by length along the barrel. The long faces matter,
 // even when all three of their vertices lie well outside the grasp.
 for(let i=0;i<index.length;i+=3){
   const face=new Triangle(verts[index[i]],verts[index[i+1]],verts[index[i+2]]);
   const z=[face.a.z,face.b.z,face.c.z];
   for(let k=Math.floor(Math.min(...z)/.03);k<=Math.floor(Math.max(...z)/.03);k++){
     if(!bins.has(k))bins.set(k,[]);
     bins.get(k).push(face)
   }
 }
 const gaps=[];
 for(const hand of stock.parent.children.filter(b=>b.name==='袖口与掌心')){
   const pts=hand.children[0].geometry.attributes.position;
   const ref=gun.matrixWorld.clone().invert().multiply(hand.children[0].matrixWorld);
   let dist=1;
   for(let j=0;j<pts.count&&dist>1e-8;j++){
     p.fromBufferAttribute(pts,j).applyMatrix4(ref);
     const k=Math.floor(p.z/.03);
     for(let i=k-1;i<=k+1;i++)for(const face of bins.get(i)||[]){
       face.closestPointToPoint(p,q);
       dist=Math.min(dist,p.distanceToSquared(q))
     }
   }
   gaps.push(+Math.sqrt(dist).toFixed(5))
 }
 return gaps
}
function monitor(world,folder){
 fs.mkdirSync(folder,{recursive:true});
 const names=new Set(),samples=[];
 const filter=new RegExp(process.env.LENS_MATCH||'.');
 const {story}=world;
 const status=story.status;
 story.status=()=>{
   const s=status.call(story);
   const m=s.moment;
   if(s.haze>.48&&s.haze<.64){
     const key='haze-'+(s.chapter+1);
     if(!names.has(key)&&filter.test(key)){
       names.add(key);
       const target=world.scene.getObjectByName('换章 · 飘烟');
       if(!target.visible||target.children.length!==3)throw Error('飘烟');
       samples.push(capture(world.scene,world.cam,path.join(folder,key+'.png'),target));
       fs.writeFileSync(path.join(folder,'framing.json'),JSON.stringify(samples))
     }
   }
   if(!s.transit&&(s.waysideVisit?.invited||s.trailChoice)){
     const name=({43:'鱼池 · 认灯',92:'桥头 · 副捻',166:'水法房 · 闸绳'})[s.id];
     const q=name&&world.scene.getObjectByName(name);
     if(q){
       const v=s.waysideVisit,d=Math.hypot(q.position.x-s.p.x,q.position.z-s.p.z);
       const part=v?.done?'wet':v?.pulling&&v.draw>.42?'rope':d<5?'next':d<13?'approach':'far';
       const key='water-'+s.id+'-'+part;
       if(!names.has(key)&&part!=='far'&&filter.test(key)){
         names.add(key);
         samples.push(capture(world.scene,world.cam,path.join(folder,key+'.png'),q));
         if(v&&(part==='rope'||part==='wet')){
           const side=world.cam.clone(),p=side.position.clone();
           side.position.copy(q.localToWorld(p.set(-2.42,1.49,3.5)));
           side.lookAt(q.localToWorld(p.set(0,.87,0)));
           side.aspect=1.6;side.fov=41;side.updateProjectionMatrix();
           samples.push(capture(q,side,path.join(folder,key+'-profile.png'),q))
         }
         fs.writeFileSync(path.join(folder,'framing.json'),JSON.stringify(samples))
       }
     }
   }
   if(s.horse?.handling){
     const horse=world.scene.getObjectByName('园中坐骑');
     if(horse.getObjectByName('御马 · Tripo')?.visible!==!!process.env.HORSE_SKIN)throw Error('照料复测选错了马模型');
     if(s.horse.handling==='blind'&&s.horse.stroke>.76){
       const cloth=world.scene.getObjectByName('深蓝衣襟'),mask=horse.getObjectByName('蓝布 · 蒙眼');
       for(const side of [-1,1]){
         const p=cloth.worldToLocal(mask.parent.localToWorld(world.cam.position.clone().set(side*.113,-.19,.284)));
         if(Math.abs(p.y)>.092||Math.hypot(p.x,p.z)>.155)throw Error('蒙眼偏移 '+p.toArray().join('/'))
       }
     }
     const k=s.horse.stroke,key='care-'+s.horse.handling+'-'+(k<.42?0:k<.69?1:2);
     if((k>.33&&k<.42||k>.628&&k<.69||k>.766&&k<.872)&&filter.test(key)&&!names.has(key)){
       names.add(key);
       samples.push(capture(world.scene,world.cam,path.join(folder,key+'.png')));
       fs.writeFileSync(path.join(folder,'framing.json'),JSON.stringify(samples))
     }
   }
   if(s.plunder?.touch&&s.plunder.seen){
     const q=s.plunder,close=Math.hypot(s.p.x-q.x,s.p.z-q.z)<10;
     const detail=q.kind==='case'&&q.angle>.39||q.kind==='scroll'&&q.angle>1.06;
     const key='loot-'+q.kind+'-'+s.id+(detail?'-lift':'')+(close?'-near':'');
     if(!names.has(key)&&filter.test(key)){
       const target=world.scene.getObjectByName(({case:'未能合上的漆箱',bell:'取下的铜钟',scroll:'院画 · 双轴',tug:'争夺的金地红绸',stare:'灯下的小棉鞋',junk:'彩绘小船',go:'白子棋罐',kite:'纸鸢线板'})[q.detail||q.kind]);
       if(!target?.visible)throw Error('找不到 '+key);
       names.add(key);samples.push(capture(world.scene,world.cam,path.join(folder,key+'.png'),target));
       const side=world.cam.clone(),y=world.nav.floor(q.x,q.z);
       const f=s.foes[q.idx],a=Math.atan2(f[3]-q.x,f[4]-q.z);
       const pull=q.kind==='tug',radius=pull?Math.hypot(f[3]-q.x,f[4]-q.z)*2.44+1.34:3.42;
       const shift=pull?0:.52;
       side.position.set(q.x+radius*Math.cos(a)+shift*Math.sin(a),y+(pull?2:1.23),q.z-radius*Math.sin(a)+shift*Math.cos(a));
       side.lookAt(q.x+shift*Math.sin(a),y+.97,q.z+shift*Math.cos(a));
       side.aspect=1.532;side.fov=42;side.updateProjectionMatrix();
       samples.push(capture(world.scene.getObjectByName('最后一骑 · 行军'),side,path.join(folder,key+'-profile.png'),target));
       fs.writeFileSync(path.join(folder,'framing.json'),JSON.stringify(samples))
     }
   }
   if(s.stranger?.seen&&!s.stranger.away){
     const {id,mode,gesture,x,z}=s.stranger;
     const key='road-'+id+'-'+mode;
     const passing=mode==='waiting'&&s.stranger.visible&&Math.hypot(x-s.p.x,z-s.p.z)<9;
     const gestureVisible=passing||mode==='fear'&&gesture>.875||mode==='lowered'&&gesture<.19||mode==='quiet'&&gesture>.26;
     if(gestureVisible&&!names.has(key)&&filter.test(key)){
       names.add(key);
       const target=world.scene.getObjectByName('残兵与流人');
       samples.push(capture(world.scene,world.cam,path.join(folder,key+'.png'),target));
       if(passing||mode==='fear'){
         const other=world.cam.clone(),v=other.position.clone();
         const a=Math.atan2(s.p.x-x,s.p.z-z)+.35;
         const y=world.nav.floor(x,z);
         other.position.set(x+3.82*Math.sin(a),y+1.34,z+3.82*Math.cos(a));
         other.lookAt(x,y+(s.stranger.role==='wounded'?.35:.94),z);
         other.aspect=1.42;other.fov=36;other.updateProjectionMatrix();
         samples.push(capture(target,other,path.join(folder,key+'-profile.png'),target))
       }
       fs.writeFileSync(path.join(folder,'framing.json'),JSON.stringify(samples))
     }
   }
   if(s.plea){
     const bow=s.plea.dip>=.98?'down':s.plea.knee===1&&s.plea.dip<.05?'knees':null;
     const key='appeal-'+(s.fps?'palms':'body')+'-'+bow;
     if(!bow||!filter.test(key)||names.has(key))return s;
     names.add(key);
     let scene=world.scene,cam=world.cam;
     if(s.fps){
       const prior=world.renderer.render;
       try{world.renderer.render=(w,c)=>{scene=w;cam=c};story.after()}
       finally{world.renderer.render=prior}
       if(scene===world.scene)throw Error('没有画出双手')
     }
     if(!s.fps){
       const side=cam.clone(),p=s.p;
       side.position.set(p.x+Math.cos(p.dir)*2.4,p.y+.79,p.z+Math.sin(p.dir)*2.4);
       side.lookAt(p.x+.16*Math.sin(p.dir),p.y+.62,p.z-.16*Math.cos(p.dir));
       side.aspect=1.43;side.fov=42;side.updateProjectionMatrix();
       samples.push(capture(scene.getObjectByName('最后一骑 · 行军'),side,path.join(folder,key+'-profile.png')));
     }
     samples.push(capture(scene,cam,path.join(folder,key+'.png')));
     fs.writeFileSync(path.join(folder,'framing.json'),JSON.stringify(samples));
     return s
   }
   if(!m&&!s.crossing&&!(s.epilogue?.imageTime>1))return s;
   const tag=s.epilogue?['coda','ruins',Math.floor(s.epilogue.imageTime/4)]:m?[m.ch,m.kind,m.phase,m.phase==='hull'||m.phase==='people'?m.select:m.part]:[10,'lake','stroke',Math.floor(s.crossing.distance/42)];
   if(m?.kind==='bank'){
     if(m.phase==='lake')tag[3]=Math.floor(m.age/.91);
     if(m.phase==='seated')tag[3]=m.still?'still':m.palm===1?'warm':m.palm>0?'offer':m.sit===1?'rest':'near';
     if(m.phase==='sip')tag[3]=m.drink===1?'water':'reach'
   }
   if(m?.kind==='bank'&&m.phase==='sip'&&m.drink===1){
     const horse=world.scene.getObjectByName('园中坐骑');
     const pail=world.scene.getObjectByName('取水木桶');
     const head=horse.children[0].children[0].children[0].children[0];
     const nose=pail.worldToLocal(head.localToWorld(world.cam.position.clone().set(0,-.432,.4)));
     if(!(Math.hypot(nose.x,nose.z)<.24&&Math.abs(nose.y-.443)<.075))
       throw new Error('马嘴偏离桶口 '+nose.toArray().join('/'))
   }
   if(m?.kind==='musket'){
     const stock=world.scene.getObjectByName('宫门 · 溃兵丢下的鸟枪');
     const gun=stock.getObjectByName('宫中鸟枪');
     if(!stock.visible||!gun.visible)throw Error('丢失鸟枪');
     const p=stock.getWorldPosition(world.cam.position.clone());
     if(m.phase==='reach'){
       if(Math.abs(p.y-world.nav.floor(p.x,p.z)-.061)>.01)throw Error('枪托未落在御道上');
       tag[3]=Math.floor(m.grasp*4)
     }else if(m.phase==='stand')tag[3]=Math.floor(m.lift*5);
     else if(m.phase==='carry')tag[3]=Math.floor(m.age/.15);
     else if(m.phase==='flight')tag[3]=Math.floor(m.age/.14)
   }
   if(m&&m.ch===24&&m.phase==='kneel')tag[3]=Math.floor(m.age/1.62);
   if(m&&m.ch===24&&m.phase==='bolt')tag[3]=Math.floor(m.bolt*3);
   const id=tag.join('-');
   const delay=Number(process.env.LENS_DELAY||.4);
   if(names.has(id)||!filter.test(id)||m?.age<(m?.phase==='people'?0:delay))return s;
   names.add(id);
   let scene=world.scene,cam=world.cam;
   if(story.detachedShot){
     const prior=world.renderer.render;
     try{
       world.renderer.render=(w,c)=>{scene=w;cam=c};
       story.after()
     }finally{world.renderer.render=prior}
   }
   const shore=m?.kind==='bank'?world.scene.getObjectByName(m.phase==='lake'?'顺子独渡 · 福海':'园中坐骑'):null;
   const shot=capture(scene,cam,path.join(folder,id+'.png'),shore);
   if(m?.kind==='musket'&&m.phase==='stand'){
     shot.palms=gripDistance(world.scene.getObjectByName('宫门 · 溃兵丢下的鸟枪'),world);
     if(shot.palms.length!==2||!shot.palms.every(gap=>gap<.003))throw Error('枪托脱手 '+shot.palms.join('/'))
   }
   samples.push(shot);
   fs.writeFileSync(path.join(folder,'framing.json'),JSON.stringify(samples));
   return s
 };
}
module.exports={prepare,capture,monitor,png};
