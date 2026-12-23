'use strict';
const assert=require('node:assert/strict');
module.exports=async(engine,api)=>{
  require('./shoe-road.cjs')(engine);
  const {story}=engine;
  const {play,press,tap,walk,reset,state,select}=require('./roam.cjs').pilot(engine,api);
  const {events}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
  async function visit(id){
    reset();story.actions.quit();
    const index=events.findIndex(e=>e.id===id),{arc}=events[index];
    const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
    const data={game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot};
    assert.ok(await picker.select(data));picker.op('ApplySave');
    story.actions.continue();story.actions.next();
    let s=play(28,s=>s.mode==='play');assert.equal(s.id,id);
    return s
  }
  const saved=()=>JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot.pack;

  const sites=()=>story.actions.chartSites().filter(o=>o.shoe);
  let meters=0;
  const at=who=>sites().find(o=>o.shoe===who);
  const journal=()=>JSON.stringify(saved().shoe);
  function pin(who){
    const site=at(who);assert(site,who);
    const route=select(site.px,site.py,site.name);
    assert(route.gap<2.6);
    return route
  }
  function follow(limit=394){
    meters+=walk(q=>!q.chart,limit)
  }
  function greet(who){
    const q=state();
    if(!q.fps||q.ride)return;
    const sight=api.document.getElementById('stReticle');
    assert(sight.hidden,who+' 见面时应垂枪');
    press('Aim',true);play(.81);
    assert(!sight.hidden&&state().ads>.9,who+' 主动举枪仍可瞄准');
    press('Aim',false);play(1.6);
    assert(sight.hidden,who+' 放下枪接着说话');
    console.log(who,'垂枪，举枪，收回准星')
  }
  function use(label){
    const s=state(),before=saved();
    assert(s.shoeAction===label||label==='拾鞋'&&s.treasure==='shoe',
      label+' '+s.shoeAction+' '+s.id+' '+JSON.stringify([s.p,s.errand]));
    tap('KeyU');
    const q=play(.37),now=saved();
    assert.equal(q.shotCount,0);
    assert.equal(q.p.hp,100);
    assert.equal(now.hp,before.hp);assert.equal(now.reserve,before.reserve);
    assert.equal(now.cloth,before.cloth);assert.equal(now.shots,before.shots);
    const origin=s.kit.shoe?.steps||0,steps=q.kit.shoe.steps;
    assert.equal(now.shoe.where,q.kit.shoe.where);
    assert.equal(now.shoe.known,q.kit.shoe.known);
    assert.equal(now.shoe.steps,origin);
    if(s.kit.shoe?.where===2&&q.kit.shoe.where===2){
       assert(steps>=origin&&steps-origin<=10)
    }else assert.equal(steps,origin);
    return q
  }
  function checkPlace(label,who){
    const q=state();
    assert.equal(q.kit.shoe.where,who,label+' '+journal());
    assert.equal(q.mode,'play');assert.equal(q.p.hp,100);
    assert.equal(q.shotCount,0);assert.equal(q.stock,10);
    assert.equal(saved().shoe.where,who);
    assert.equal(!!at('fish'),!who);assert.equal(!!at('runner'),who!==4);
    assert.equal(!!q.errand.shoeOnHook,who>=3);
    assert(+q.errand.shoeOnHook+ +q.errand.shoeWithSoldier+ +q.errand.shoeInBasket+ +q.errand.shoeOnMan<=1)
  }
  const reload=()=>{
    const s=state();
    reset();tap('Escape');
    const hold=play(2.5);
    assert.equal(hold.mode,'pause');assert.equal(hold.errand.walk,s.errand.walk);
    assert.equal(journal(),JSON.stringify(hold.kit.shoe));
    story.actions.quit();story.actions.continue();story.actions.next();
    play(28,q=>q.mode==='play');
    const fresh=play(.66);
    assert.equal(fresh.id,s.id);
    assert.equal(fresh.kit.shoe.where,hold.kit.shoe.where);
    const difference=fresh.kit.shoe.steps-hold.kit.shoe.steps;
    assert(difference>=0&&difference<=23);
    assert.equal(fresh.kit.shoe.known,s.kit.shoe.known);
    return fresh
  };
  // Leave him at the pier, ride to the western inlet and launch
  // the boat. A pause must freeze both travellers on different roads.
  if(process.env.SHOE_WATER||process.env.SHOE_HAIL){
    await visit(44);play(5.3);
    pin('fish');follow(72);use('拾鞋');play(1.4);
    pin('runner');follow();play(2.6);use('托带');play(4);
    const cross=story.actions.chartSites().find(o=>o.name==='西湾芦渡');
    const route=select(cross.px,cross.py,cross.name);
    console.log('过海',route.distance,route.gap);
    if(!state().horse.canMount){
      tap('KeyX');play(23,q=>q.horse.canMount||q.ride)
    }
    if(!state().ride){tap('KeyX');play(3.62)}
    assert(state().ride,JSON.stringify(state().horse));
    const riding=JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
    if(process.env.SHOE_HAIL){
      play(11.47);
      pin('runner');
      let called=false;
      const d=walk(q=>{
        if(!called&&q.ride&&q.p.speed>5.7&&q.shoeAction==='喊住'){
          const distance=Math.hypot(q.p.x-q.errand.x,q.p.z-q.errand.z);
          assert(distance<=11.38);
          console.log('马上喊住',q.p.speed.toFixed(2),'米/秒',distance.toFixed(2),'米');
          tap('KeyU');called=true
        }
        return !q.chart
      },78);
      assert(called&&state().errand.held>0,'没能在马上喊住他');
      play(.69);use('取回鞋');checkPlace('马背',1);
      assert(state().ride);
      console.log('PASS 骑行追回',Math.round(d),'米');return
    }
    const travel=walk(q=>!q.chart,432);

    if(state().ride){tap('KeyX');play(3.37)}
    if(!state().pier){
       select(cross.px,cross.py,cross.name);
       walk(q=>!q.chart,89)
    }
    const before=JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
    assert(state().pier);assert(riding.ride);assert(!before.ride);
    for(const k of ['index','leg','elapsed','kills','saved','marks','weapon'])assert.equal(before[k],riding[k],k);
    tap('KeyU');play(1.86);assert.equal(state().sailing.phase,'row');
    press('KeyW',true);play(4.15);press('KeyW',false);
    const onboard=state();
    tap('Escape');play(4.16);
    assert.equal(state().errand.walk,onboard.errand.walk);
    tap('Escape');play(3.2);
    assert.equal(onboard.kit.shoe.where,2);assert(state().errand.walk>onboard.errand.walk+4.5);
    assert(state().sailing.phase==='row');play(287,q=>q.kit.shoe.where===4);
    assert.equal(state().kit.shoe.where,4);
    const after=JSON.parse(api.localStorage.getItem('threeGardens.rider.1860.solo')).slot;
    for(const k of ['index','leg','ride','elapsed','kills','saved','marks'])assert.equal(after[k],before[k],k);
    assert.equal(after.pack.shoe.where,4);assert.equal(after.pack.wick,before.pack.wick);
    assert.equal(after.pack.reserve,before.pack.reserve);
    assert.equal(state().shotCount,0);assert.equal(state().p.hp,100);
    console.log("西湾芦渡 · 骑行",Math.round(travel),"米，船离岸时毛豆实走",onboard.errand.walk.toFixed(1),"米。暂停与送达通过")
    return
  }
  for(const test of ['摊子','亲送','读档','捎信','空手']){
    const id=test==='摊子'?1:test==='亲送'?43:44;
    await visit(id);play(3.25);play(id===43?29:3,s=>s.plunder?.working&&!s.transit);
    const start=meters;
    if(test==='摊子'){
       pin('father');follow(68);play(2.8);greet('周五');use('问鞋');
       checkPlace(test,0);assert.equal(saved().shoe.known,1);
       continue
    }
    if(id===43&&!state().ride)tap('KeyC');
    play(.53);
    if(test!=='空手'){
       pin('fish');follow(77);
       const before=play(.48);
       if(id===43){
          assert(before.plunder?.sheet?.landed);
          assert(before.errand.shoeWithSoldier&&!before.errand.shoeInBasket)
       }else assert(!before.errand.shoeWithSoldier&&before.errand.shoeInBasket);
       const q=use('拾鞋');
       assert(!q.errand.shoeInBasket&&!q.errand.shoeWithSoldier);
       assert(!q.kit.album);
       checkPlace(test,1);
       if(q.crouch&&test!=='亲送')tap('KeyC');
       play(.61)
    }
    if(test!=='亲送'){
       pin('runner');follow(89);play(2.92);
       if(test==='空手'){
          greet('毛豆');use('问渡');assert(at('fish'))
       }else{
          use('托带');
          const s=play(17);
          assert(s.errand.walk>21&&s.errand.walk<35&&s.kit.shoe.where===2);
          const before=at('runner');
          assert(Math.hypot(before.px-s.errand.x,before.py-s.errand.z)<.16);
          pin('runner');follow(62);
          const close=state();
          const span=Math.hypot(close.errand.x-close.p.x,close.errand.z-close.p.z);
          assert(span<=2.601&&close.errand.held>0,'舆图没有等到毛豆本人 '+span);
          console.log('追上毛豆',span.toFixed(3),'米，停步',close.errand.held.toFixed(2));
          play(.79);
          if(state().shoeAction==='喊住'){
            use('喊住');play(.95);pin('runner');follow(28);play(.85)
          }
          const x=use('取回鞋');checkPlace(test,1);
          const still=play(3.24);
          assert.equal(x.errand.walk,still.errand.walk);
          assert(!still.errand.shoeOnMan);
          use('托带');play(19);
          assert(state().errand.walk>x.errand.walk+21);
          if(test==='读档'){
             reload();
             const q=play(271,q=>q.kit.shoe?.where===4);
             assert.equal(q.kit.shoe.where,4,journal());
             assert.equal(journal(),JSON.stringify(q.kit.shoe))
          }
       }
    }
    pin('father');
    if(test==='亲送'){
       meters+=walk(q=>Math.hypot(q.p.x-459,q.p.z-861)>70||!q.chart,150);
       if(state().crouch)tap('KeyC')
    }
    follow();play(3.2);
    if(test==='亲送'){
       use('递鞋');checkPlace(test,3);
       const again=reload();
       assert.equal(again.id,43);assert(!again.errand.shoeWithSoldier);
       assert(!at('fish')&&!again.plunder?.sheet)
    }else if(test==='读档'){
       use('问候');checkPlace(test,4);assert.equal(saved().shoe.known,11)
    }else{
       use('报平安');assert(saved().shoe.known&4);
       if(test==='捎信'){
          checkPlace(test,2);
          play(222,q=>q.kit.shoe?.where===4);
          play(1.15);checkPlace(test,4);assert.equal(saved().shoe.known,15)
       }else{
          checkPlace(test,0);assert.equal(saved().shoe.known,7)
       }
    }
    console.log(test,'实走',Math.round(meters-start),'米',journal())
  }
  console.log(process.env.TOUCH?'触屏':'键鼠','御河、鱼篓、守兵与渡口，报信、亲送、追回、存档、等人，0 枪 100 生命，实走',Math.round(meters),'米')
};
