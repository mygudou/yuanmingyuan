'use strict';
// Exercise the preferences and real touch handlers. The display-free renderer
// observes submitted lights, not monitor brightness or antialiasing.
const assert=require('node:assert/strict');
module.exports=function check({story,renderer,scene,cam},{document,localStorage}){
 const a=story.actions,by=k=>document.getElementById('st'+k),style=document.body.dataset;
 const opt=document.createElement('div');a.options(opt);
 const find=(key,el=opt)=>el.dataset.rule===key?el:el.children.map(b=>find(key,b)).find(Boolean);
 const change=key=>{
    const button=find(key);
    assert.ok(button&&button.getAttribute('aria-label'),key);button.click();
    return button.textContent
 };
 const state=()=>JSON.parse(localStorage.getItem('threeGardens.rider.1860.solo.options'));
 let finger=0,first=0;
 function tap(id,type='pointerup'){
    const node=by(id);assert.ok(!node.hidden,'动作已藏 '+id);
    function emit(type){
      node.fire({type,pointerType:'touch',pointerId:finger,target:node,currentTarget:node,button:0,
        clientX:134,clientY:365,stopPropagation(){},preventDefault(){}})
    }
    finger++;emit('pointerdown');emit(type);emit('lostpointercapture')
 }
 function step(n=1){
    for(let i=0;i<n;i++){story.advance(.04);story.after()}
    return story.status()
 }
 let maxLight=0,frames=0;
 renderer.render=room=>room.traverseVisible(o=>{
   if(o.isPointLight){
     frames++;
     maxLight=Math.max(maxLight,o.intensity)
   }
 });
 function pause(){
    by('Pause').click();assert.equal(story.mode,'pause');
    assert.deepEqual(a.latched,[])
 }
 function resume(){by('Return').click();assert.equal(story.mode,'play')}
 assert.equal(a.toggle,false);
 assert.match(change('toggle'),/点按切换/);assert.equal(a.toggle,true);
 for(const [size,text] of [['1','大'],['2','特大'],[undefined,'标准'],['1','大'],['2','特大']]){
   assert.ok(change('subtitles').includes(text));assert.equal(style.riderType,size)
 }
 for(const k of ['ring','bob','flash'])assert.match(change(k),/关/);
 assert.ok(style.riderSteady&&style.riderDim);
 assert.deepEqual(['toggle','subtitles','bob','ring','flash'].map(k=>state()[k]),[1,2,0,0,0]);
 by('Drill').click();step(8);
 tap('Aim');tap('Focus');
 let s=step(15);
 assert.ok(s.ads>.97&&s.aimed&&!s.locked);
 assert.deepEqual(s.latched,['Aim','KeyF']);
 assert.equal(by('Aim').getAttribute('aria-pressed'),'true');
 assert.ok(!by('Free').hidden);
 by('Free').click();s=step(16);assert.ok(s.ads<.01&&!s.aimed);assert.ok(by('Free').hidden);
 tap('Aim','pointercancel');assert.deepEqual(a.latched,[]);
 tap('Aim');tap('Focus');step(8);pause();resume();
 assert.ok(step(16).ads<.01);assert.deepEqual(a.latched,[]);
 tap('Aim');step(35);
 const direction=()=>cam.getWorldDirection(cam.position.clone());
 const before=direction();let swing=0;
 for(let j=0;j<200;j++){
    step();swing=Math.max(swing,before.angleTo(direction()))
 }
 assert.ok(swing<1e-6,swing);
 tap('Shoot');s=step();assert.equal(s.ammo,0);
 step(5);assert.ok(frames>0);assert.equal(maxLight,0);
 const smoke=scene.getObjectByName('铳口 · 白烟');
 const lobes=smoke.children.filter(p=>p.visible);
 assert.equal(lobes.length,6);
 // A muted flash leaves a visible, thinner puff. Check all six
 // contributors and the combined upper bound at the same instant.
 const opacity=1-lobes.reduce((a,p)=>a*(1-p.material.opacity),1);
 assert(lobes.every(p=>p.material.opacity>.058&&p.material.opacity<.14));
 assert(opacity>.34&&opacity<.55,opacity);
 console.log('低闪光下白烟叠加上界',opacity.toFixed(3));
 tap('Aim');tap('Reload');s=step(9);
 assert.ok(s.reload>0);tap('Reload');assert.ok(step().loadStop);
 by('Switch').click();step(13);pause();
 assert.match(change('flash'),/开/);
 assert.match(change('toggle'),/按住/);assert.ok(!style.riderDim);
 resume();step(9);first=frames;
 tap('Aim');assert.ok(step(12).ads<.01);
 tap('Shoot');s=step();assert.equal(s.ammo,0);
 assert.ok(frames>first&&maxLight>.01,maxLight);
 pause();by('Quit').click();
 assert.equal(story.mode,'intro');
 assert.equal(localStorage.getItem('threeGardens.rider.1860.solo'),null);
 // Then test the field controls unused by the no-melee pilot.
 change('toggle');by('Main').click();by('Main').click();
 for(let i=0;i<520&&(story.mode==='coda'||story.status().moment?.phase!=='reach');i++)step();
 assert.equal(story.status().moment?.phase,'reach');
 assert.doesNotMatch(by('Gesture').textContent,/长按|按住/);
 const get=by('Hand').children.find(b=>!b.hidden&&b.dataset.key==='KeyE');
 assert.ok(get);
 const send=(b,kind,id,x=0,y=0)=>b.fire({type:kind,pointerType:'touch',button:0,
    pointerId:id,currentTarget:b,target:b,clientX:x,clientY:y,preventDefault(){},stopPropagation(){}});
 send(get,'pointerdown',101);send(get,'pointerup',101);
 assert.ok(step(12).moment.grasp>.3);pause();
 const read=()=>{
    by('Recent').click();
    assert.ok(!by('Recalled').hidden);
    return by('Recalled').children.map(p=>p.textContent)
 };
 const words=read();
 assert.equal(words.at(-1),'规矩　奴才哪能拿枪指着人？');
 assert.match(change('inner'),/关/);
 resume();pause();assert.deepEqual(read(),words.slice(0,-1));
 resume();
 console.log('特大字幕暂停，关掉顺子的心里话后只留下拾枪的那句');
 assert.equal(step(14).moment.grasp,0);
 send(get,'pointerdown',102);send(get,'pointerup',102);
 for(let j=0;j<120&&story.status().moment;j++)step();
 assert.equal(story.status().moment,null);assert.deepEqual(a.latched,[]);
 by('View').click();assert.ok(!step().fps);by('View').click();assert.ok(step().fps);
 tap('Butt');assert.ok(step().bash>0);step(23);
 const p=story.status().p;
 tap('Dodge');const q=step(7).p;
 assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>.2,'touch dodge');
 step(9);tap('Duck');assert.ok(step().crouch);tap('Duck');assert.ok(!step().crouch);
 const stick=by('Stick'),{width,height}=stick.getBoundingClientRect();
 send(stick,'pointerdown',103,width*.5,0);step(10);
 assert.ok(story.status().p.speed>1);send(stick,'pointercancel',103);
 assert.ok(step(24).p.speed<.01);assert.deepEqual(a.latched,[]);
 console.log('触屏拾枪、暂停放手、切换视角、枪托、闪避、蹲下与取消摇杆通过');
 console.log('三档字幕切换，暂停与取消均放手。200 帧最大偏转',swing.toFixed(8),
   '弧度，枪火灯关闭为 0，复开峰值',maxLight.toFixed(4),'。白烟、换枪和中断提示仍在。')
};
