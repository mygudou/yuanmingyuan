'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync(require.resolve('../campaign/actors.js'),'utf8');
const {stance,rest}=Function(src.slice(src.indexOf('function gardenGuardStance'),src.indexOf('function makeGardenCoats'))+
 ';return {stance:gardenGuardStance,rest:gardenLoadRest}')();
const {PI,sin,cos,abs,max,min}=Math;
let runs=0,frames=0,lowest=Infinity,highest=0;
for(const dt of [1/90,1/60,1/30,.04,.064,.086])for(const real of [true,false])for(let i=0;i<16;i++){
 const dir=i*PI/8,s=sin(dir),c=cos(dir),post={dir,x:669,z:1185,y:.21,hp:100,reload:7.5};
 const other=(x,z,h=.21,hp=100)=>({x:post.x+c*x+s*z,z:post.z-s*x+c*z,y:h,hp});
 const items=[
    ['独自',null,1],['墙头',null,0],['故障',null,0],
    ['朝枪口来',other(.74,1.32),0],['并肩',other(1.12,.2),0],['从后过',other(.67,-1.56),1],
    ['高台',other(.79,1.41,3),1],['空位',other(.86,1.28,.21,0),1],['请降',null,0],['包扎',null,0],
    ['收手',null,2],['临时过人',null,2]
 ];
 for(const [label,q,want] of items){
    const e={...post},shape=stance(real);
    const line=q?[e,q]:[e];
    let clear=0,peaks=0,plateau=0,prev=0;
    const room=(test,S,C)=>{
       assert.equal(test,e);assert(abs(S-s)<1e-7&&abs(C-c)<1e-7);
       clear++;
       return label!=='墙头'
    };
    for(let f=0;f*dt<7.84;f++){
       const t=f*dt;
       e.reload=max(0,7.5-t);
       e.buddy=label==='包扎';
       e.doubt=Number(label==='请降'||label==='收手'&&t>=3.48);
       e.stun=label==='故障'?.2:0;
       if(label==='临时过人'&&line.length===1&&t>=3.48)line.push(other(.34,1.32));
       const progress=e.reload?1-e.reload/7.5:0;
       shape.drill(e,progress,dt);
       const before=shape.chest(progress,0,0,e.knee);
       rest(e,progress,dt,line,room);
       assert.equal(shape.chest(progress,0,0,e.knee),before);
       assert.equal(e.reload,max(0,7.5-t));
       const angle=e.stockRest||0;
       assert(angle>=0&&angle<=1&&angle-prev<=2.18*dt+1e-10&&prev-angle<=4.2*dt+1e-10);
       if(t<1.35||t>=6.5||want===2&&t>=3.78)assert.equal(angle,0,label);
       if(angle>.999)plateau+=dt;
       peaks=max(peaks,angle);prev=angle;
       frames++
    }
    if(want===0){assert.equal(peaks,0,label);if(label!=='墙头')assert.equal(clear,0)}
    else{
       assert.equal(peaks,1,label);
       if(want===1){
         assert(plateau>=2.43,label+' '+plateau);
         lowest=min(lowest,plateau);highest=max(highest,plateau)
       }
    }
    runs++
 }
}
console.log('托枪',runs,'次',frames,'帧，四周有空位时',lowest.toFixed(2),'到',highest.toFixed(2),'秒。有人走过、收手、靠墙都不展开，不动装填时间和命中位置。');
