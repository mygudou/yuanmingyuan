'use strict';
// Take the horse back to the actual stone. No teleport, direct guard
// command or change to the story record is used during this ride.
const assert=require('node:assert/strict');
module.exports=({story,scene},{state,step,press,tap,find,dt,pad,reset,look,walk,play,select},marks)=>{
 const s=state();
 assert.equal(s.id,5);assert(s.oldCourt&&!s.oldCourt.read);
 const [side,from]=s.kit.ninthWalk;
 const trigger=()=>state().oldCourt?.read;
 const point=(i)=>{
    const a=marks.geometry.attributes.position;
    return marks.localToWorld(marks.position.clone().fromBufferAttribute(a,i))
 };
 const line=/这道是杨九|一只脚还拖着/;
 function words(){
    tap('Escape');assert.equal(state().mode,'pause');
    const heard=story.actions.recentWords().filter(v=>line.test(v));
    story.actions.resume();assert.equal(state().mode,'play');
    return heard
 }
 function caption(){
    const sub=find('rideSub');
    return sub.hidden?'':sub.lastChild.textContent
 }
 const centre=point(33);
 function where(tag){
    const q=state();
    console.log(tag,q.id,q.elapsed.toFixed(2),q.p.x.toFixed(2),q.p.z.toFixed(2),q.p.hp,q.ride,q.kit.ninthWalk,q.oldCourt,q.combat,q.yaw,q.pitch,find('stPrompt').textContent)
 }
 function face(toward){
    const limit=a=>Math.min(120,Math.max(-120,a));
    for(let j=0;j<36;j++){
       const q=state();
       const angle=Math.atan2(centre.x-q.p.x,q.p.z-centre.z)+(toward?0:Math.PI);
       const d=angle-q.yaw,turn=Math.atan2(Math.sin(d),Math.cos(d));
       const tilt=toward?.61:.10;
       if(Math.abs(turn)<.008&&Math.abs(tilt-q.pitch)<.008)break;
       look(limit(turn/.00255),limit((tilt-q.pitch)/.00226));step()
    }
 }
 const normal=()=>[state().kit.ninth,state().kit.shots,state().kit.hits,state().stock,state().kills,
      state().kit.cloth,JSON.stringify(state().kit.fallen),JSON.stringify(state().kit.disarmed)];
 const was=normal(),n=marks.geometry.drawRange.count;
 console.log('要找的鞋印',side,from,centre.toArray(),n);
 play(.86);where('解缰后');
 if(!state().ride){tap('KeyX');play(3.3,q=>q.ride&&!q.mount)}
 assert(state().ride);
 const to=select(669,1193.87,'');console.log('回去一趟',to.name,to.distance);
 const travel=walk(q=>!q.chart,141);
 where('回到石板');console.log('回程',travel);
 assert(!trigger());
 assert.equal(state().id,5);assert(!state().carryingNinth);
 assert.equal(marks,scene.getObjectByName('石上旧痕 · 并肩过前院'));
 assert(!scene.getObjectByName('石上湿痕 · 一只鞋拖着走'));
 assert(normal()[0]);
 face(false);play(1.31);assert(!trigger());assert(!line.test(caption()));assert(!words().length);
 if(process.env.BACK_FOOT){
    tap('KeyX');play(2.63);where('下马');assert(!state().ride);
 }
 face(true);play(3.47,trigger);where('脚下');
 assert(trigger());
 const answer=caption();assert.match(answer,state().ride?/枣红，脚抬抬。.*这道是杨九/:/一只脚还拖着/);
 const record=words();console.log('认鞋印',record);
 assert.equal(record.length,1);assert(record[0].includes(answer));assert.equal(n,marks.geometry.drawRange.count);
 face(false);play(3.8);face(true);play(1.33);
 assert(!line.test(caption()));assert.deepEqual(words(),record);assert.deepEqual(normal(),was);
 assert(!state().carryingNinth&&state().oldCourt.steps===s.oldCourt.steps);
 console.log('PASS',pad?'触屏':'键鼠','解缰折返看拖痕，物品、对手与主线未改',state().ride?'马上':'下马')
};
