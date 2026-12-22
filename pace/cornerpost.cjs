'use strict';
// Rotate a real 1.59 metre board, two actual firing angles and the last
// two observations together. No route choice may depend on where a runner
// goes AFTER crossing behind the board.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=['streets','patrol','corner','guide'].map(name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8')).join('\n');
const {scene,watch}=vm.runInNewContext(src+'\n;({scene:makeStreets,watch:makeCornerWatch})');
const {hypot,sin,cos,PI}=Math;
const nav={floor:()=>0,line:()=>true,clear:()=>true};
let tested=0;
for(const level of [0,1,2])for(const side of [-1,1])for(const range of [8,12,16,20,24])
for(let k=0;k<12;k++){
  const yaw=PI*k/6,c=cos(yaw),s=sin(yaw);
  const at=(u=0,w=0)=>({x:u*c+w*s,z:w*c-u*s,y:0});
  const frame={...at(),c,s,side,player:true};
  const wood=scene({Group:class{}},{add(){}},nav);
  wood.place({...frame,y:.78,w:.58,d:.41,h:.81});
  wood.frames.push(frame);
  const visible=(x,y,z,a,b,h)=>{
    const d=hypot(a-x,b-y,h-z);
    return wood.reach({x,y,z},{x:a,y:b,z:h},d)>d-.04
  };
  const duty=watch(nav,wood,visible);
  const play=(hidden,covered=false,blind=false)=>{
    const guard=(idx,u)=>{
      const p=at(u,-range);
      return {...p,idx,side,hp:100,clear:false,alarm:true,dir:yaw,home:[p.x,p.z],
        order:idx===0?'flank':'support',search:[0,0],alertUntil:0,blocked:0}
    };
    const runner=at(-1.13*side,1.86),other=at(-.67*side,1.86);
    const group=[guard(0,1.1*side),guard(1,-2*side)];
    if(covered)group.push({...guard(2,-4*side),clear:true});
    for(const e of group){
      duty.remember(e,runner,1.63,1);
      duty.remember(e,other,1.63,1.12)
    }
    Object.assign(runner,at(hidden,.86));Object.assign(other,at(hidden,1.44));
    assert(!duty.plan(group,1.21,level));
    if(blind){
      const sealed=watch(nav,wood,()=>false);
      assert(!sealed.plan(group,1.58,level),'不能观察到缺口仍要绕行');
      assert(!group.some(o=>o.trace));
      assert(!duty.plan(group,3.42,level),'再次追逐过时线索');
      return
    }
    const lead=duty.plan(group,1.58,level);
    assert(lead);
    assert.equal(lead.idx,0);
    assert.equal(group[1].trace.stage,'guard');
    assert(!group[2]?.trace);
    const q=lead.trace;
    assert.equal(q.stage,'listen');
    const [x,z]=q.target;
    assert.equal(visible(x,1.29,z,q.aim.x,1.44,q.aim.z),true);
    assert(hypot(x-lead.x,z-lead.z)<15.3);
    const coords=[lead.idx,q.side,x,z,q.aim.x,q.aim.z,q.mark.x,q.mark.z];
    assert.equal(duty.foot(lead,runner,1.59),false);
    duty.tick(lead,2.03,.04,()=>{throw Error('抢步')});
    assert.equal(q.stage,'round');
    lead.alarm=true;lead.trigger=0;
    assert.equal(duty.tick(lead,2.04,.04,()=>{throw Error('该收步')}),false);
    assert(lead.trigger>=1.7&&lead.setFeet>2.04&&!lead.trace);
    assert(lead.nextOrder>=5&&lead.movedUp);
    assert(!duty.plan(group,2.5,level));
    return coords
  };
  const answer=play(4);
  assert.deepEqual(answer,play(-5));
  assert.deepEqual(answer,play(-17,true));
  tested++;
  play(0,false,true)
}
assert.equal(tested,360);
console.log('绕行选位',tested,'组，遮挡后换边与留在原处，选位相同。没有射界或线索已过时则留守。');
