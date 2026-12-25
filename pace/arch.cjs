'use strict';
// Cross the open arch from the starting gate without a turn.
// Walk the same lane in both directions. Use only player controls.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story,nav}=engine;
 const {pad,start,step,play,state,press,tap,reset,look,dt}=require('./roam.cjs').pilot(engine,api);
 const {abs,hypot,sin,cos,atan2,PI}=Math;
 function bias(to){
    const right=(state().p.x<to?1:-1)*(cos(state().yaw)>0?1:-1);
    if(pad)pad.steer(right,0);else press(right===1?'KeyD':'KeyA',true);
    const sign=Math.sign(to-state().p.x);
    play(1.96,q=>(to-q.p.x)*sign<=0);
    if(pad)pad.steer(0,0);else press(right===1?'KeyD':'KeyA',false);
    play(.33)
 }
 function cross(way,stop,mode){
    if(mode==='low'){tap('KeyC');assert(play(.22).crouch,'没有蹲下')}
    if(mode==='aim'){press('Aim',true);assert(play(.56).ads>.85,'没有抬枪')}
    const at=state(),x=at.p.x;
    if(pad)pad.steer(0,-1);
    else{press('ShiftLeft',true);press('KeyW',true)}
    let last=at.p,stuck=0,blocks=0,steps=0;
    for(let i=0;i*dt<17;i++){
       const q=step(),p=q.p;
       assert.equal(q.mode,'play');assert.equal(q.shotCount,0);
       assert(abs(q.yaw-at.yaw)<.001,'未经指示转向');
       const moved=hypot(p.x-last.x,p.z-last.z);
       assert(moved<dt*7.5,'门边跳步 '+moved);
       if(abs(p.z-1212)<5.3){
          if(moved<.003){stuck+=dt;blocks++}else stuck=0;
          if(stuck>.66)break;
          if(abs(p.x-last.x)>.0001)steps++;
          assert(nav.clear(p.x,p.z,p.y,.4),'碰到柱心 '+JSON.stringify(p))
       }
       last=p;
       if((p.z-stop)*way>0)break
    }
    if(pad)pad.steer(0,0);else{press('ShiftLeft',false);press('KeyW',false)}
    const out=state(),p=out.p;
    console.log('门边',way,x.toFixed(2),p.x.toFixed(2),p.z.toFixed(2),p.hp,mode,steps,blocks);
    if(mode==='aim')press('Aim',false);
    if(mode){
       assert(p.z>=1212,'掩体滑进去了');assert.equal(p.hp,100);
    }else{
       assert((p.z-stop)*way>0,'中门直走停在 '+p.x+','+p.z);
       assert(abs(p.x-x)<1.06);
       if(abs(x-669)<.05)assert(abs(p.x-x)<.003)
    }
    return play(.26)
 }
 for(const d of [-1.55,1.38,-1.78,1.64,0]){
    start();play(.24);
    if(d)bias(669+d);
    assert(abs(state().p.x-669)<2.09,'越过了中门两侧的柱心');
    cross(-1,1207.3,'');
    if(!d||abs(d)<1.58)continue;
    for(let i=0;i<15;i++){
       const a=PI-state().yaw,b=atan2(sin(a),cos(a));
       if(abs(b)<.001)break;
       look(Math.max(-168,Math.min(168,b/.00255)),0);step()
    }
    assert(cos(state().yaw)<-.999);
    bias(669+Math.sign(d)*1.44);
    cross(1,1217.65,'')
 }
 for(const mode of ['low','aim','side']){
    start();play(.24);
    bias(mode==='side'?671.83:667.45);
    if(mode!=='side'){
       if(pad)pad.steer(0,-1);else{press('ShiftLeft',true);press('KeyW',true)}
       play(13,q=>q.p.z<1221.6);
       if(pad)pad.steer(0,0);else{press('KeyW',false);press('ShiftLeft',false)}
       play(.32)
    }
    cross(-1,1208,mode)
 }
 reset();console.log('PASS 中门双向，持枪、蹲下和闭门保持原位',pad?'触屏':'键鼠')
}
