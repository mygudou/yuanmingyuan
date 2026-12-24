'use strict';
// Trace the bullet by shooting through a measured aperture around the
// original centre. Validation must be based on visible controls and the
// live target, not on calling range.hit().
const assert=require('node:assert/strict');
module.exports=function targetSlip({story,cam,scene,inputDevice:keys},{document,localStorage}){
  const {press,look}=keys;
  const tap=k=>{press(k,true);press(k,false)};
  const step=(n=1)=>{for(let i=0;i<n;i++)story.advance(.04);return story.status()};
  const el=id=>document.getElementById('st'+id);
  const save=localStorage.getItem('threeGardens.rider.1860.solo');
  const touch=!!process.env.TOUCH;
  const point=(id,at,event)=>keys.touchButton(el(id),at,event,168,568);
  const aim=b=>touch?point('Aim',61,b?'down':'up'):press('Aim',b);
  const fire=()=>{
    if(touch){point('Shoot',62,'down');point('Shoot',62,'up')}
    else tap('Fire')
  };
  function steer(i,x,y){
    const rack=scene.getObjectByName('大宫门 · 演武场').children[i];
    const a=rack.position.clone();
    a.x+=x*Math.cos(rack.rotation.y);
    a.y+=1.574+y;a.z-=x*Math.sin(rack.rotation.y);
    const p=a.project(cam),t=Math.tan(cam.fov*Math.PI/360);
    const dx=Math.atan(p.x*t*cam.aspect),dy=Math.atan(.1*t)-Math.atan(p.y*t);
    const s=story.status(),k=1-s.ads*(s.weapon==='rifle'?.63:.49);
    if(touch)story.actions.look(dx/(k*.004),dy/(k*.003),'touch');
    else look(dx/(k*.00255),dy/(k*.00226));
    return step(2)
  }
  const sample=()=>{
    let s=story.status();
    const paper=s.practice.paper;
    const hole=el('Hole'),slip=el('TargetSlip');
    const m=el('PrintMark').textContent;
    console.log('弹孔',s.weapon,s.practice.shots,s.practice.score,paper?.place,paper?.mark,
      paper?.gap?.toFixed(3),m,hole.style.left,hole.style.top,slip.hidden,el('Callout').textContent);
    return {paper,s,m,hole,slip}
  };
  const run=(n,x,y,dir,score)=>{
    story.actions.practise();step(21);aim(true);step(32);
    for(let k=0;k<4;k++)steer(n,x,y);
    fire();step(3);
    const {s,paper,m,hole,slip}=sample();
    assert.equal(s.practice.shots,1);
    assert.equal(s.practice.score,score);
    assert.equal(s.practice.total,Number(score>0));
    if(!dir){assert(!paper&&slip.hidden);return}
    assert(!slip.hidden);
    assert.equal(paper.mark,score);
    assert.equal(paper.place,dir);
    assert.equal(m,dir+' '+(score?score+' 环':'脱靶'));
    assert(Math.abs(paper.gap-Math.hypot(x,y))<.071);
    const xx=parseFloat(hole.style.left)-50,yy=50-parseFloat(hole.style.top);
    assert(Math.hypot(xx,yy)<45);
    if(x)assert(x*xx>0);
    if(y)assert(y*yy>0);
    if(!score)assert.equal(el('Callout').textContent,'未中 · '+dir);
    // Pausing won't spend the short time the card is visible.
    tap('Escape');assert.equal(story.mode,'pause');step(95);tap('Escape');
    step(5);assert(!slip.hidden);step(90);assert(slip.hidden)
  };
  const close=()=>{aim(false);keys.release();tap('Escape');story.actions.quit();step()};
  for(const shot of [
    [1,0,0,'靶心',10],[0,-.195,0,'偏左',9],[2,.295,0,'偏右',7],
    [1,0,.44,'偏高',5],[1,0,-.44,'偏低',5],
    [0,-.83,0,'偏左',0],[2,.92,0,'偏右',0],[1,0,.9,'偏高',0],
    [1,0,-.84,'偏低',0],[1,0,2.4,null,0]
  ]){
    run(...shot);close();assert(el('TargetSlip').hidden)
  }
  story.actions.practise();step(18);aim(true);step(24);
  for(let k=0;k<4;k++)steer(1,0,0);
  fire();step(12);assert(sample().s.follow);
  for(let k=0;k<4;k++)steer(2,0,0);
  fire();step(9);const hit=sample().s;assert.equal(hit.weapon,'pistol');assert.equal(hit.practice.red,2);
  aim(false);step(10);
  if(touch)point('Reload',63,'down');else press('KeyR',true);
  assert.equal(step(22).loadPlan,'both');
  if(touch)point('Reload',63,'up');else press('KeyR',false);
  const loaded=step(201);
  assert(!loaded.reload&&loaded.ammo&&loaded.weapon==='pistol'&&!loaded.practice.paper);
  tap('Digit1');const back=step(10);assert(back.ammo&&back.weapon==='rifle');
  close();assert.equal(localStorage.getItem('threeGardens.rider.1860.solo'),save);
  console.log('演武场',touch?'触屏':'键鼠','近靶、斜靶、脱靶、弹孔消退、补射、装两把通过')
}
