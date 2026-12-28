'use strict';
// Ordinary first contact. Move up from the tack room, then aim with
// imperfect control, last-frame information and a human delay. Never
// wait for the shot marker or feed a hit result back to the controls.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {cam,story}=engine;
 const {pad,start,play,step,reset,state,find,look,press,tap,dt}=require('./roam.cjs').pilot(engine,api);
 const n=x=>+x.toFixed(3),rad=Math.PI/180,rounded=x=>Math.max(-78,Math.min(78,Math.round(x)));
 const spot=(e,h)=>cam.position.clone().set(e.x,e.chest+h,e.z).project(cam);
 const go=on=>{
    if(pad)pad.steer(0,on?-1:0);
    else{press('KeyW',on);press('ShiftLeft',on)}
 };
 const face=(e,h=0)=>{
    const v=spot(e,h),m=cam.projectionMatrix.elements;
    return [Math.atan(v.x/m[0]),Math.atan(v.y/m[5])-Math.atan(.1/m[5])]
 };
 const report=[];
 function shot(at,style,off,h,id,late=.19){
    start();
    go(true);play(14,q=>q.p.z<=1184+at);
    if(style!=='run'&&style!=='rise')go(false);
    const raise=style!=='hip';
    const encounter=()=>story.encounter();
    const man=()=>encounter().soldiers.find(e=>e.id===id);
    const p=state(),visible=man();
    assert(p.id===0&&p.ammo===1&&!p.shotCount&&visible?.visible,'从门前起步 '+JSON.stringify([p.id,p.p,visible&&visible.activity]));
    const first=spot(visible,h);
    if(raise)press('Aim',true);
    // Stop nudging in under half a second. Coarser first correction
    // followed by a smaller second one, rounded to real input steps.
    const moveTime=style==='rise'?.18:style==='hip'?.23:.36;
    let last=face(visible,h);
    for(let k=0;k*dt<moveTime;k++){
       const q=state(),e=man(),now=face(e,h);
       if(k%2===0||dt>=.05){
          const gain=1-q.ads*(q.fps?.63:.49);
          const adjust=k===0?.82:k===2?.91:.72;
          const dx=rounded((now[0]-off*rad)*adjust/(.00255*gain));
          const dy=rounded(-now[1]*adjust/(.00226*gain));
          if(dx||dy)look(dx,dy)
       }
       last=now;step()
    }
    if(style==='rise')go(false);
    play(late);
    const before=state(),e=man(),c=encounter(),a=face(e),dot=before.steadySight;
    const m=cam.projectionMatrix.elements;
    const deviation=[a[0]-Math.atan(dot[0]/m[0]),a[1]-Math.atan((.1+dot[1])/m[5])+Math.atan(.10/m[5])];
    const lateral=deviation.map(d=>n(Math.tan(d)*e.dist));
    const who=c.underSight,block=before.muzzleCovered||before.boardRead||before.behindBoard;
    tap('Fire');step();go(false);
    const after=play(.27),hit=man().hp<e.hp;
    const tag=hit?'命中':after.shotHits?'别处':after.shotCount?'落空':'没响';
    const row={at,style,id,off,h,late,tag,seen:e.seen,dist:n(e.dist),speed:n(before.p.speed),pose:e.activity,
       initial:[n(first.x),n(first.y)],aim:last.map(v=>n(v/rad)),diff:deviation.map(v=>n(v/rad)),lateral,ads:n(before.ads),
       who,device:c.sight,block:block||'',guide:find('stCallout').textContent,stock:after.stock,shots:after.shotCount};
    report.push(row);
    console.log('照门',JSON.stringify(row));
    if(raise)press('Aim',false);
    reset();tap('Escape')
 }
 // The two men beyond the doors have live meshes, but cannot
 // be seen from here. The coat in the middle is really in view.
 const aims=[
    [43,'stop',0,.04,4],[43,'stop',0,.04,0],[35,'stop',0,.04,2],
    [29,'stop',-2.8,.08,0],[26,'hip',2.9,.13,0],[22,'run',.97,.26,2],
    [30,'hip',-.71,.07,2],[25,'rise',-.92,.15,2],
    [38,'hip',.74,.03,4],[38,'hip',.95,.03,4]
 ];
 for(const sample of aims)shot(...sample);
 const [lane,door,other,wall,crate]=report;
 assert(lane.seen&&lane.who===4&&lane.tag==='命中');
 for(const hidden of [door,other]){
    assert.equal(hidden.who,null);
    assert(!hidden.seen&&hidden.tag==='落空'&&hidden.guide==='打中掩体')
 }
 assert.equal(crate.guide,'打中掩体');
 assert.equal(crate.tag,'落空');
 assert(wall.seen&&wall.tag==='落空');
 assert.equal(wall.guide,'未中 · 偏右');
 const [hem,air]=report.slice(-2);
 assert(hem.who===4&&hem.tag==='命中'&&hem.lateral[0]>.45);
 assert(air.who===null&&air.tag==='落空');
 const open=report.filter(q=>q.who===q.id&&!q.block);
 assert(report.every(q=>q.shots===1&&q.stock===10));
 assert(open.length>=3);
 assert(open.every(q=>q.tag==='命中'));
 assert(!report.some(q=>q.tag==='别处'));
 console.log('PASS 首发',pad?'触屏':'键鼠','门洞、朱门、擦过后墙和近处木障，认准后命中',open.length);
};
