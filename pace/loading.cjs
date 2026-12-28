'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {capture}=require('./lens.cjs');
module.exports=function inspect(engine,{document}){
  const {story}=engine;
  const gun=engine.makeGunView(),folder=process.env.LENS_DIR,frames=[];
  let scene,cam;
  const renderer={...engine.renderer,render(w,c){scene=w;cam=c}};
  if(folder)fs.mkdirSync(folder,{recursive:true});
  // Distance from the closest part of the curled fingers to the tool.
  function fingerGap(hand,target){
    let best=Infinity;
    const mesh=hand.children[0],p=cam.position.clone();
    const inv=target.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
    const radius=({'纸包药子':.0108,'铅丸':.0118,'通条':.0036,'火帽':.009,'药匙':.009})[target.name];
    const bounds=({'纸包药子':[-.042,.044],'通条':[-.54,0]})[target.name];
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      mesh.getVertexPosition(i,p).applyMatrix4(inv);
      if(bounds)p.z-=Math.max(bounds[0],Math.min(p.z,bounds[1]));
      if(target.name==='药匙')p.x-=Math.max(-.064,Math.min(p.x,0));
      if(target.name==='火帽')p.y-=Math.max(0,Math.min(p.y,.018));
      best=Math.min(best,p.length()-radius)
    }
    return +(best*1000).toFixed(2)
  }
  function shot(name,subject,mm){
    if(!folder)return;
    const p=path.join(folder,(slim?'slim-':'')+name+'.png');
    const row=capture(scene,cam,p,subject);
    row.mm=mm;frames.push(row);
    if(subject)assert.ok(row.visiblePixels>(subject.name==='铅丸'?65:20),JSON.stringify(row))
  }
  const escort={clasp:.45,slack:0,point:0,tremor:0,cough:0,reaching:false};
  let slim=false,tilts=0;
  for(slim of [false,true]){
    renderer.getSize=v=>slim?v.set(390,844):v.set(1280,720);
    // Cut in two materials. The butt belongs to the stock and the other
    // mark turns with the cover. Revisit the first after two restarts.
    const names=['W','É','T'];
    const count=()=>{
       let n=0;scene.traverseVisible(o=>{if(/^(盖上划痕|枪托刻痕) · /.test(o.name))n++});return n
    };
    for(const stockOwner of [4,0,2,null,4,undefined,0]){
       const field={improved:true,weapon:'rifle',stockOwner,dt:.24,time:12,elapsedShot:8};
       gun.render(renderer,field);gun.render(renderer,field);
       scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
       if(stockOwner==null){assert.equal(count(),0);continue}
       assert.equal(count(),2);
       const key=names[stockOwner/2],plate=scene.getObjectByName('盖上划痕 · '+key),
             wood=scene.getObjectByName('枪托刻痕 · '+key);
       assert(wood.visible&&plate.visible);
       assert.equal(wood.parent.name,'线膛枪');assert.equal(plate.parent.name,'盖板');
       const point=cam.position.clone(),edge=[9,-9,9,-9],area=renderer.getSize({set:(x,y)=>[x,y]});
       for(const child of plate.children){
          const positions=child.geometry.attributes.position;
          for(let j=0;j<positions.count;j++){
             point.fromBufferAttribute(positions,j);
             child.localToWorld(point);point.project(cam);
             assert(Number.isFinite(point.y)&&point.z>0&&point.z<1);
             edge[0]=Math.min(edge[0],point.x);edge[1]=Math.max(edge[1],point.x);
             edge[2]=Math.min(edge[2],point.y);edge[3]=Math.max(edge[3],point.y);
          }
       }
       const w=(edge[1]-edge[0])*area[0]*.5,h=(edge[3]-edge[2])*area[1]*.5;
       console.log('刻字',key,slim?'窄':'宽',w.toFixed(1),h.toFixed(1),edge.map(q=>+q.toFixed(3)));
       assert(w>7&&h>4&&edge.every(n=>Math.abs(n)<.983));
       gun.render(renderer,{...field,reload:.84});
       assert(Math.abs(plate.parent.parent.rotation.z)>1);
       gun.render(renderer,{...field,weapon:'pistol'});
       assert.equal(count(),0)
    }
    // Test the same service gun with and without the strip. The
    // upper seam is steady under the sight line, while the ragged
    // hem moves when carrying, lifting and firing in either aspect.
    {
       const props={weapon:'rifle',improved:true,stockOwner:0,fray:true,aim:1};
       const name='长枪 · 枪带上的布角',ray=new engine.Raycaster();
       let band,base,end,moves=0;
       for(let i=0;i<72;i++){
          const t=i/30;
          gun.render(renderer,{...props,dt:i?1/30:.42,time:t,move:(i%8)/8,pitch:.39*Math.sin(3*t),
             elapsedShot:9});
          scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
          const tie=scene.getObjectByName(name);
          assert(tie?.visible&&tie.parent.name==='线膛枪'&&tie.parent.visible);
          const a=tie.geometry.attributes.position;
          const p=cam.position.clone(),tip=p.clone().fromBufferAttribute(a,a.count-1);
          if(!band){band=tie;base=p.clone().fromBufferAttribute(a,0);end=tip}
          assert.equal(band,tie);
          assert(base.distanceTo(p.fromBufferAttribute(a,0))<1e-6);
          if(tip.distanceTo(end)>.014)moves++;
          for(let j=0;j<a.count;j++){
             p.fromBufferAttribute(a,j);
             assert(Number.isFinite(p.lengthSq())&&p.y+tie.position.y<-.005);
          }
          for(const x of [-.01,0,.01]){
             ray.setFromCamera({x,y:.1},cam);
             assert(!ray.intersectObject(tie,false).length,'白布挡住照门')
          }
       }
       assert(moves>8);
       for(const extra of [{fray:false},{improved:false},{weapon:'pistol'}]){
          gun.render(renderer,{...props,dt:.21,...extra});
          assert(!band.visible);
          gun.render(renderer,{...props,dt:.21});
          assert(band.visible&&scene.getObjectByName(name)===band)
       }
       console.log('枪上那截布',slim?'竖屏':'横屏','216 条视线','尾端离开原处 14 毫米以上',moves)
    }
    for(const type of ['rifle','improved','pistol','ride']){
      const ride=type==='ride',weapon=ride||type==='pistol'?'pistol':'rifle';
      const props={improved:type==='improved',weapon,ride,escort:ride?escort:null};
      gun.render(renderer,{...props,dt:.016});gun.render(renderer,{...props,dt:.35});
      gun.render(renderer,{...props,dt:.35,aim:1,elapsedShot:5});
      scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
      // Cast through the geometry as seen by the eye, including the cock
      // and breech. The middle of the V must reveal the distant blade.
      const body=scene.getObjectByName(ride||weapon==='pistol'?'短火铳':type==='improved'?'线膛枪':'长火枪');
      const parts=[],ray=new engine.Raycaster(),scale=Math.tan(cam.fov*Math.PI/360);
      body.traverseVisible(o=>{if(o.isMesh)parts.push(o)});
      const depth=(x,y)=>{
        ray.setFromCamera({x:x/(scale*cam.aspect),y:.10-y/scale},cam);
        return ray.intersectObjects(parts,false)[0]?.distance
      };
      for(const x of [0,-.02,.02,.068,.085,.10])
        assert.equal(depth(x,0),undefined,type+' 枪身遮挡瞄准线 '+x);
      const tip=depth(0,.006);
      assert(tip>(weapon==='pistol'?.78:1.14),type+' 缺口未露出准星柱 '+tip);
      for(const side of [-1,1]){
        const leaf=depth(side*.018,.014);
        assert(leaf>0&&leaf<tip,type+' 照门与准星柱错位 '+leaf);
        if(weapon==='rifle'){
          const coat=depth(side*.008,.017);
          assert.equal(coat,undefined,type+' 照门盖住了衣襟 '+coat)
        }
      }
      for(const [x,y] of [[.02,.04],[-.03,.085],[.13,-.092],[-.17,-.145],[.179,.189],[0,0]]){
        gun.render(renderer,{...props,aim:1,elapsedShot:5,frontSight:{x,y}});
        scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
        const check=(side,down)=>{
          ray.setFromCamera({x:x+side/(scale*cam.aspect),y:.1+y-down/scale},cam);
          return ray.intersectObjects(parts,false)[0]?.distance
        };
        const edge=check(0,.006);
        assert.equal(check(0,0),undefined,'调整后枪管挡住准星 '+[type,x,y]);
        assert(edge>(weapon==='pistol'?.78:1.14),'调整后枪口偏离准星 '+[type,x,y,edge]);
        for(const sign of [-1,1]){
          const near=check(.018*sign,.014);
          assert(near>0&&near<edge,'照门偏移 '+[type,x,y,near])
        }
        tilts++
      }
      if(type==='improved'){
         require('./sightgap.cjs')({gun,renderer,scene,cam,body,ray,slim,props})
      }
      // The dot stays visible while loading on foot. Sample the complete
      // draw, including the short arc between resting and vertical positions.
      if(!ride){
        const samples=new Set();
        for(let i=0;i<=240;i+=4)samples.add(i);
        for(const n of [20,177,196])for(let i=n-4;i<=n+4;i++)samples.add(i);
        for(const i of Array.from(samples).sort((a,b)=>a-b)){
          gun.render(renderer,{...props,reload:i/240,time:i/60,dt:1/60,elapsedShot:4});
          scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
          const visible=[];
          scene.traverseVisible(o=>{
             if(o.isMesh&&o.material.visible!==false&&o.material.opacity>.1)visible.push(o)
          });
          ray.setFromCamera({x:0,y:.1},cam);
          const hit=ray.intersectObjects(visible,false).find(a=>a.distance>cam.near);
          assert(!hit,type+' 装填挡准星 '+i+' / 240 '+(hit?.object.name||hit?.object.parent?.name||''))
        }
        console.log('装填留出视线',type,slim?'竖屏':'横屏',samples.size,'帧')
      }
      for(const [i,reload] of [.158,.365,.58,.66,.846].entries()){
        gun.render(renderer,{...props,reload,time:reload*8});
        scene.updateMatrixWorld(true);
        const obj=scene.getObjectByName(['纸包药子','铅丸','通条','通条',props.improved?'火帽':'药匙'][i]);
        const hand=scene.getObjectByName(ride?'咸丰 · 左手':'左手 · 护木');
        assert.ok(obj.visible&&hand.visible);
        const mm=fingerGap(hand,obj);
        assert.ok(mm<=5&&mm>=-12,type+' '+i+' '+mm);
        shot(type+'-'+i,obj,mm)
      }
      // At the start of a resumed load there must be no tool in
      // flight and the wrists must start from the idle gun, not the muzzle.
      const rule=Function(fs.readFileSync(path.join(__dirname,'../campaign/musket.js'),'utf8')+';return GardenMusket')();
      const gunName=type==='improved'?'线膛枪':weapon==='rifle'?'长火枪':'短火铳';
      const handName=ride?'咸丰 · 左手':'左手 · 护木';
      let jumps=0,frames=0;
      for(const stage of [1,2,3]){
        const pose=extra=>{
           gun.render(renderer,{...props,time:13,dt:.016,...extra});
           scene.updateMatrixWorld(true);
           return [gunName,handName,'右手 · 扳机'].map(key=>scene.getObjectByName(key).getWorldPosition(cam.position.clone()))
        };
        pose({dt:.68});
        const home=pose({});
        let last=home;
        const reload=rule.takeup(stage);
        assert.equal(rule.secured(reload),stage);
        for(let i=0;i<=12;i++){
           const t=i/12,raise=t*t*(3-2*t);
           const now=pose({raise,reload});
           for(const item of ['纸包药子','铅丸','通条','火帽','药匙']){
              const thing=scene.getObjectByName(item);
              assert(!thing?.visible,gunName+' 抬枪前已出现 '+item+' '+stage+' '+i)
           }
           const gap=Math.max(...last.map((p,n)=>now[n].distanceTo(p)));
           if(i===0)assert(gap<.0011,[type,stage,'初次接手跳动',gap]);
           jumps=Math.max(jumps,gap);last=now;frames++
        }
      }
      assert(jumps<.46,[type,'抬枪跳动',jumps]);
      console.log('抬枪',type,slim?'窄':'宽',frames,'帧，最大手腕和枪位变化',jumps.toFixed(4),'米');
      if(type==='rifle'||ride)for(const part of [.072,.235,.488,.767,.889,.956]){
        gun.render(renderer,{...props,reload:part,time:part*8});shot(type+'-entry-'+part)
      }
    }
  }
  console.log('瞄准线无遮挡，缺口可见准星柱，长枪、换枪、短铳、马背，横竖屏共 8 组，枪随手倾斜',tilts,'组');
  // Compare the real rope endpoint projected by the field camera
  // with the returning fist from the narrower weapon view.
  let trials=0,dev=0,air=-Infinity;
  const sizes=[[1280,720],[390,844],[844,390],[810,1080],[1366,480],[320,754]];
  const field=engine.cam.clone();
  for(const [w,h] of sizes)for(const side of [-1,1])for(const degrees of [-149,-52,0,86,165]){
    renderer.getSize=v=>v.set(w,h);
    field.position.set(681.2,2.07,1180);
    field.rotation.set(-.46,degrees*Math.PI/180,.017,'YXZ');
    field.fov=w/h<1?78:61;field.aspect=w/h;
    field.updateProjectionMatrix();field.updateMatrixWorld(true);
    for(const t of [.154,.28,.38,.475,.53,.644]){
      const beg=gun.haul(field,t,side);
      gun.render(renderer,{time:t,ride:true,holster:true,beg});
      scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
      const tail=scene.getObjectByName('挑枪 · 掌下余绳');
      const cuff=scene.getObjectByName(side<0?'左手 · 护木':'右手 · 扳机');
      const hidden=scene.getObjectByName(side>0?'左手 · 护木':'右手 · 扳机');
      assert(tail?.visible&&cuff.visible&&!hidden.visible);
      const a=beg.world.clone().project(field),b=tail.getWorldPosition(cam.position.clone()).project(cam);
      dev=Math.max(dev,Math.hypot(w*(a.x-b.x),h*(a.y-b.y))/2);
      assert(Math.max(Math.abs(a.x),Math.abs(a.y))<.91);
      if(!degrees){
        const mesh=cuff.children[0],pt=cam.position.clone();
        let d=Infinity;
        for(let i=0;i<mesh.geometry.attributes.position.count;i++)
          d=Math.min(d,mesh.getVertexPosition(i,pt).applyMatrix4(mesh.matrixWorld).distanceTo(beg.grip));
        air=Math.max(air,d-.0057)
      }
      trials++
    }
    gun.render(renderer,{ride:true,holster:false});
    assert(!scene.getObjectByName('挑枪 · 掌下余绳').visible)
  }
  console.log('掌中套绳',trials,'帧，画面偏差',dev.toFixed(5),'像素，手掌最近点上限',+(air*1000).toFixed(2),'毫米');
  assert(dev<.002);assert(air<.011);
  let hands=0,edge=0,highest=-1,lowest=1,nearest=0;
  for(const [w,h] of sizes){
    renderer.getSize=v=>v.set(w,h);
    for(const work of [.17,.26,.41,.53,.65,.72,.83]){
      gun.render(renderer,{time:work*1.79,holster:true,beg:{job:'sleeve',work}});
      scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
      const strip=scene.getObjectByName('顺子 · 抻平撕开的袖口');
      assert(strip?.visible);
      const xy=strip.geometry.attributes.position;
      for(const side of [-1,1]){
         const palm=scene.getObjectByName(side<0?'左手 · 护木':'右手 · 扳机');
         assert(palm.visible);
         const pt=cam.position.clone(),k=side<0?0:xy.count-4;
         const a=pt.clone().fromBufferAttribute(xy,k);
         a.lerp(pt.fromBufferAttribute(xy,k+3),.5).applyMatrix4(strip.matrixWorld);
         const ctrl=palm.localToWorld(pt.set(side*.057,-.071,.005));
         assert(a.distanceTo(ctrl)<.000001);
         const mesh=palm.children[0];let gap=Infinity;
         for(let i=0;i<mesh.geometry.attributes.position.count;i++)
           gap=Math.min(gap,mesh.getVertexPosition(i,pt).applyMatrix4(mesh.matrixWorld).distanceTo(a));
         nearest=Math.max(nearest,gap);
         a.project(cam);edge=Math.max(edge,Math.abs(a.x));highest=Math.max(highest,a.y);lowest=Math.min(lowest,a.y);
         hands++;
      }
    }
    gun.render(renderer,{ride:false,holster:false});assert(!scene.getObjectByName('顺子 · 抻平撕开的袖口').visible)
  }
  console.log('两手抻布',hands,'次，半屏宽',edge.toFixed(3),'高',highest.toFixed(3),'低',lowest.toFixed(3),'手指距布心最远',(nearest*1e3).toFixed(1),'毫米');
  assert(highest<-.19&&lowest>-.97&&edge<.968&&nearest<.022);
  gun.dispose();
  if(folder){
    fs.writeFileSync(path.join(folder,'loading.json'),JSON.stringify(frames));
    const data=frames.filter(r=>r.visiblePixels!=null);
    console.log('二维取景',frames.length,'帧，物件最少可见',Math.min(...data.map(r=>r.visiblePixels)),'像素，最近手指与工具简化外形间距上限',Math.max(...data.map(r=>r.mm)),'毫米')
  }
  control(engine,document);
}

// Repeat on the unmodified in-game practice range. No view model, camera,
// combat field or timer is set by this test.
function control({story,cam,scene},document){
  const {press,look}=story.actions,tap=k=>{press(k,true);press(k,false)};
  const id=k=>document.getElementById('st'+k);
  function step(n=1){
    for(let i=0;i<n;i++){story.advance(.04);story.after()}
    return story.status()
  }
  id('Drill').click();
  const origin=step(10);
  assert.ok(origin.practice&&origin.fps);
  function drift(held){
    press('KeyF',held);step(40);
    const dirs=[];
    for(let i=0;i<250;i++){
      const s=step();
      assert.equal(s.yaw,origin.yaw);assert.equal(s.pitch,origin.pitch);
      assert.equal(s.locked,false);
      dirs.push(cam.getWorldDirection(cam.position.clone()))
    }
    const average=dirs.reduce((sum,v)=>sum.add(v),cam.position.clone().setScalar(0)).normalize();
    return Math.sqrt(dirs.reduce((total,v)=>total+average.angleTo(v)**2,0)/dirs.length)*180/Math.PI
  }
  press('Aim',true);
  // The recommended setting settles after the player plants their feet,
  // even on an empty strip of ground. With assistance off retain the old
  // breathing and breath-hold test on the same spot and the same camera.
  const settled=drift(false),held=drift(true);
  assert.ok(settled<.00001&&held<.00001,[settled,held]);
  const controls=document.createElement('div');story.actions.options(controls);
  const locate=q=>q.dataset.rule==='steadyAim'?q:q.children.map(locate).find(Boolean);
  const assist=locate(controls);
  assert(assist&&!assist.disabled);assert.match(assist.textContent,/推荐/);
  for(const label of [/仅按屏息时/,/每次举枪/,/关/]){
    assist.click();assert.match(assist.textContent,label)
  }
  const normal=drift(false),steady=drift(true);
  assert.ok(normal>.05&&steady>.005&&steady<normal*.35,[normal,steady]);
  assist.click();assert.match(assist.textContent,/推荐/);
  console.log('演武场，每组 250 帧，无吸附。停步稳枪',settled.toFixed(6),'度，屏息',held.toFixed(6),
    '度。关掉稳枪后瞄准',normal.toFixed(4),'度，屏息',steady.toFixed(4),'度');
  tap('Fire');assert.equal(step().ammo,0);press('Aim',false);press('KeyF',false);
  const haze=scene.getObjectByName('铳口 · 白烟');
  // Alpha compositing sets an upper bound even if every lobe covers
  // the same point. Require the smoke to appear, thin out, and move
  // in world space with the same six sprites after the weapon swap.
  const mist=()=>haze.children.filter(q=>q.visible);
  const opacity=()=>1-mist().reduce((a,b)=>a*(1-b.material.opacity),1);
  step(4);
  const first=opacity(),six=mist();
  assert.equal(six.length,6);assert(first>.63&&first<.86,first);
  const cross=haze.children[0],point=cross.position.clone(),before=point.clone().project(cam);
  tap('Digit2');for(let i=0;i<3;i++){look(160,0);step()}
  const second=opacity();
  assert(second>.53&&second<.76&&second<first-.05,JSON.stringify([first,second]));
  assert.equal(mist().length,6);assert(mist().every((b,i)=>b===six[i]));
  console.log('换枪时烟团叠加上界',first.toFixed(3),second.toFixed(3));
  assert.ok(cross.position.distanceTo(point)<.4&&Math.abs(before.x-cross.position.clone().project(cam).x)>.7,[opacity(),cross.position.distanceTo(point),before.x,cross.position.clone().project(cam).x]);
  tap('Digit1');step(30);
  assert.ok(opacity()>0);step(4);assert.equal(opacity(),0);
  console.log('转头、换枪后烟仍在原地。1.48 秒可见，1.64 秒消散');
  for(const weapon of ['rifle','pistol']){
    if(weapon==='pistol'){
      tap('Digit2');step(28);tap('Fire');assert.equal(step().ammo,0)
    }
    const stock=story.status().stock;
    const counts=[0,0,0,0];
    const actions=['倒药','送弹','通条压实','添引药'];
    for(let part=0;part<=5;part++){
      const from=[0,0,1,2,3,0][part];
      if(part===5){
        step(14);tap('Fire');assert.equal(step().ammo,0);step(24);
      }
      const before=story.status();assert.equal(before.nextGrip,from?actions[from]:'');
      tap('KeyR');
      const cues=[],steps=new Set();let t=0;
      while(t<10){
        const s=step();t+=.04;
        if(!s.reload)break;
        assert.equal(s.ammo,0);assert.equal(s.stock,stock);
        assert.equal(s.loadFrom,from);
        assert(actions.indexOf(s.loadStep)>=from,'做完的一步没有重演');
        steps.add(s.loadStep);
        if(s.loadCue>=0&&s.loadCue!==cues.at(-1)){
          cues.push(s.loadCue);if(part===5)counts[s.loadCue]++;
          assert.ok(id('Track').textContent.includes(s.loadStep));
          if(part===s.loadCue){
            const swap=part===2,swapKey=weapon==='rifle'?'Digit2':'Digit1';
            tap(swap?swapKey:'KeyR');const stopped=step();
            assert.equal(stopped.reload,0);assert.equal(stopped.stock,stock);
            assert.equal(stopped.loadStop,swap?'换枪':'收手');
            assert.ok(id('Track').textContent.includes('装填中断'));
            if(swap){tap(weapon==='rifle'?'Digit1':'Digit2');step(11)}
            assert.equal(story.status().ammo,0);
            break
          }
        }
        if(part===5&&s.loadCue===1&&t%1<.04){
          tap('Escape');const frozen=step(30);assert.equal(frozen.reload,s.reload);
          story.actions.resume()
        }
      }
      assert.deepEqual(cues,[0,1,2,3].slice(from,Math.min(4,part+1)));
      if(part===4){
        assert.deepEqual([...steps],['添引药']);assert(t<1.31);
        assert.equal(story.status().ammo,1);
        console.log(weapon,'四次打断不耗弹，压实后只需添引药',t.toFixed(2),'秒');
      }
      if(part===5){
        assert.deepEqual(counts,[1,1,1,1]);
        const end=story.status();
        // The range replenishes reserve after each load. Fieldcheck tests the actual cost.
        assert.equal(end.stock,stock);assert.equal(end.ammo,1);assert.equal(end.reload,0);
        assert.deepEqual([...steps],['倒药','送弹','通条压实','添引药']);
        console.log(weapon,'各步中断不耗弹，停步完整装填',t.toFixed(2),'秒，4 步各触发 1 次声音')
      }
    }
  }
}
