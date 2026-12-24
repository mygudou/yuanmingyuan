'use strict';
// Return the bowl first. Then leave the pot, find the craftsman on
// the road and come back to the bridge, without writing either save.
const assert=require('node:assert/strict');
module.exports=(engine,api)=>{
 const {story,scene}=engine;
 require('./teapath.cjs')(engine.nav);
 const {pad,begin,leave,record,play,tap,state,walk,select}=require('./teapilot.cjs')(engine,api);
 const site=k=>story.actions.chartSites().find(s=>s.tea===k);
 const at=label=>{
    const v=state(),q=v.tea;
    console.log(label,v.p.x.toFixed(2),v.p.z.toFixed(2),v.ride?'马':'步',v.teaAction,q.bowl,q.visit?.toFixed(3),q.tinker?.visible,q.tinker?.there,q.tinker?.home,q.tinker?.wait);
    return q
 };
 const stop=k=>{
    const q=site(k);assert(q);select(q.px,q.py,q.name);
    const d=walk(s=>!s.chart,580,s=>!s.foes.some(e=>e[0]&&e[1]<44));play(.65);
    at(q.name);return d
 };
 const use=(key,t=4.1)=>{
    assert.equal(state().teaAction,key);
    tap('KeyU');play(t);return at(key)
 };
 const kettle=()=>scene.getObjectByName('铜匠茶炉');
 const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
 const judge=()=>{
    let n=0;scene.traverse(o=>{if(o.name==='行军 · 铜匠'&&visible(o))n++});
    assert.equal(n,1,'铜匠只出现一人')
 };
 let steps=0;
 const start=begin('lake');
 if(!start.ride){tap('KeyX');play(3.78)}
 steps+=stop(4);use('喝粥');use('捎碗',2.5);leave();begin();
 steps+=stop(1);use('喝茶');use('放碗',2.54);leave();
 begin('lake');steps+=stop(2);
 assert.equal(state().tea.bowl,3);assert.equal(state().tea.tinker,null);
 const a=use('喝茶');assert(a.tinker?.pending);judge();
 play(6.2);const b=at('收摊');
 assert(b.visit>0&&b.tinker.visible);judge();
 const route=story.actions.chartSites().find(s=>s.tinker);
 assert(route);assert.match(route.garden,/去东石桥/);
 const stove=kettle().getObjectByName('茶壶');
 assert(kettle().getObjectByName('压在茶罐下的字条').visible);
 assert(!kettle().getObjectByName('行军 · 铜匠').visible);
 const base=stove.position.clone();
 use('看字条',1);leave();const mid=record().tea.visit;
 assert(mid>b.visit);begin();const c=at('续走');assert(c.visit>mid&&c.visit<mid+2);
 assert.equal(state().teaAction,'自斟');
 tap('KeyU');play(.74);assert(stove.position.distanceTo(base)<.0001);
 play(2.01);assert(state().p.hp===100&&state().stock>=16);leave();
 begin('bridge');steps+=stop(1);const iv=at('到家');
 assert(iv.tinker.there);judge();
 use('喝茶');assert.equal(state().teaAction,'请他锔');
 if(pad){
    if(state().ride){tap('KeyX');play(3.06);at('下马')}
    if(!state().teaAction)steps+=stop(1);
    if(state().teaAction==='喝茶')use('喝茶');
    tap('KeyC');play(.82);at('蹲下');
    const result=use('留豁口',2.32);assert.equal(result.bowl,3);
 }else{
    const maker=scene.getObjectByName('应约的铜匠'),head=maker.getObjectByName('锤头');
    const found=scene.getObjectByName('柳荫茶担'),bowl=found.getObjectByName('歪尾小鱼 · 豁口碗');
    const floor=engine.cam.position.clone(),top=floor.clone(),knuckle=floor.clone();
    const thorax=found.getObjectByName('行军 · 陆叔');
    const orig=thorax.userData.storyHold;
    let fingers=0,gap=0,contact=0;
    thorax.userData.storyHold=(side,arm,pole)=>{
       orig(side,arm,pole);
       if(side<0){knuckle.copy(arm.wrist);fingers++}
    };
    try{
       tap('KeyU');
       for(let i=1;i<=175;i++){
          story.advance(.01);
          if(i===51||i===101){
             maker.updateMatrixWorld(true);found.updateMatrixWorld(true);
             const rim=bowl.localToWorld(floor.set(.005,.055,.085));
             const heel=head.localToWorld(top.set(0,-.5,0));
             const miss=rim.distanceTo(heel);
             contact=Math.max(contact,miss);
             const wrist=thorax.localToWorld(knuckle);
             gap=Math.max(gap,wrist.distanceTo(bowl.localToWorld(top.set(.08,.07,-.043))));
             console.log('桥头 铜锤到铜钉 / 手到碗沿',i,miss,gap)
          }
       }
    }finally{thorax.userData.storyHold=orig}
    assert(fingers>96);assert(contact<.004);assert(gap<.006);
    play(.59);const result=at('请他锔');assert.equal(result.bowl,4);
 }
 assert(state().tea.tinker.back);
 play(7.68);const done=at('返程');assert(done.tinker.position<done.tinker.length);
 leave();begin('lake');steps+=stop(2);
 const end=at('茶炉');assert(end.tinker.home);judge();
 assert.equal(end.bowl,pad?3:4);
 assert(!kettle().getObjectByName('压在茶罐下的字条').visible);
 use('喝茶');leave();assert.equal(record().tea.bowl,pad?3:4);
 console.log('铜匠赴约',pad?'触屏 留豁口':'键鼠 请他锔',Math.round(steps),'米，喝茶、收摊、路上续存、见面、回摊通过')
}
