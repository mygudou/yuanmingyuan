'use strict';
// Inspect the real Web Audio routing and sample generation without a device.
// A graph test cannot establish perceived loudness or the accuracy of HRTF.
const fs=require('node:fs'),assert=require('node:assert/strict');
const factory=new Function('window','setTimeout',['whisper','sound'].map(file=>fs.readFileSync(__dirname+'/../campaign/'+file+'.js','utf8')).join('\n')+';return makeStorySound()');
const source=new Function(fs.readFileSync(__dirname+'/../campaign/shoe.js','utf8')+';return GardenSole')();
for(const m of ['spatial','stereo','mono']){
 let current,started=0,muted=0;
 const graph=[],params=[],buffers=[];
 const param=()=>new Proxy({value:0},{get(obj,key){
   if(key in obj)return obj[key];
   return (...values)=>{
     assert.ok(values.every(Number.isFinite),key+' '+values);
     params.push([key,...values]);return obj
   }
 }});
 function make(kind){
    const n={kind,links:[],connect(b,...where){this.links.push([b,...where]);return b},disconnect(){},start(t){assert.ok(Number.isFinite(t));this.at=t;started++},stop(t){this.until=t}};
    for(const nKey of ['Q','gain','frequency','detune','threshold','attack','release','ratio','knee','delayTime','pan','positionX','positionZ','playbackRate'])n[nKey]=param();
    graph.push(n);return n
 }
 class AudioContext {
   constructor(){
     current=this;this.sampleRate=24000;this.currentTime=0;this.state='running';this.destination=make('destination');
     for(const k of ['BiquadFilter','Delay','Gain','Oscillator','DynamicsCompressor','WaveShaper','BufferSource'])this['create'+k]=()=>make(k);
     if(m!=='mono')this.createStereoPanner=()=>make('stereo');
     if(m==='spatial')for(const k of ['ChannelSplitter','ChannelMerger','Panner'])this['create'+k]=()=>make(k);
   }
   createBuffer(ch,size,rate){
     const rows=Array.from({length:ch},()=>new Float32Array(Math.round(size)));
     buffers.push(...rows);
     return {length:size,sampleRate:rate,duration:size/rate,getChannelData:i=>rows[i],numberOfChannels:ch}
   }
   async resume(){this.state='running'}
   async suspend(){this.state='suspended'}
   async close(){this.state='closed'}
 }
 const sound=factory({AudioContext},fn=>fn());sound.unlock();
 assert.equal(current.state,'running');
 sound.play('cough',-.2,{back:1});assert.ok(started>0);
 sound.play('horn',.9,{back:-.24});
 sound.play('enemy',.75,{distance:42,weapon:'pistol',back:.68});
 sound.play('step',-.84,{back:1});
 const panners=graph.filter(n=>n.kind==='Panner');
 if(m==='spatial'){
   assert.deepEqual(panners.map(p=>p.positionZ.value),[1,-.24,.68,1]);
   assert.ok(panners.every(p=>p.panningModel==='HRTF'&&p.links.length&&graph.some(n=>n.links.some(([edge])=>edge===p))));
   assert.ok(graph.some(n=>n.kind==='ChannelSplitter'&&n.links.length===2))
 }else if(m==='stereo')assert.ok(graph.some(n=>n.kind==='stereo'));
 const taps=started;
 sound.play('bronze',.45,{back:.27,distance:8});
 sound.play('clasp',-.45,{back:-.39,distance:16});
 assert.equal(started-taps,7);
 if(m==='spatial')assert.deepEqual(graph.filter(n=>n.kind==='Panner').slice(-2).map(p=>p.positionZ.value),[.27,-.39]);
 for(const name of ['mindRule','mindHorse','mindPain']){
   const before=started;sound.play(name);assert.equal(started-before,2)
 }
 current.currentTime=.67; // let the preceding voices decay
 for(const [name,n] of [['boot',3],['scrape',4],['cock',4],['plank',5],['drip',2]]){
   const start=started;
   sound.play(name,-.8,{back:.6,distance:6});
   assert.equal(started-start,n,name);
   if(m==='spatial'){
     const p=graph.filter(n=>n.kind==='Panner').at(-1);
     assert.equal(p.positionX.value,-.8);assert.equal(p.positionZ.value,.6)
   }
 }
 const catchAir=started;
 sound.play('catchBreath');assert.equal(started-catchAir,3);
 const wind=started,beforeWhistle=params.length;
 sound.play('caution',.63,{back:.78,distance:53});
 assert.equal(started-wind,4,'呼气和三层长哨');
 if(m==='spatial'){
    const last=graph.filter(n=>n.kind==='Panner').at(-1);
    assert.equal(last.positionX.value,.63);assert.equal(last.positionZ.value,.78)
 }
 const descending=params.slice(beforeWhistle).filter(([k,v])=>v>1350&&v<1780);
 assert(descending.length>=6,'长哨由高到低');
 const chips=started;
 sound.play('splinter',-.16,{distance:8.4});assert.equal(started-chips,1);
 const boards=started;
 sound.play('slats',-.46,{distance:19});assert.equal(started-boards,1);
 const coast=started;
 sound.play('lap',-.2,{back:-.46});assert.equal(started-coast,3);
 current.currentTime=1;
 sound.play('sting');
 const check=()=>params.filter(([k,v])=>k==='setValueAtTime'&&v===2286).length;
 assert.equal(check(),1);
 const danger={danger:1,hp:20,index:4,chapter:0,dist:8,combat:true,mode:'pass'};
 sound.battle(.04,danger);assert.equal(check(),1);
 for(const name of ['woodCall','woodReply']){
   current.currentTime+=2;
   for(let beat=0;beat<6;beat++){
     const previous=started;
     sound.play(name,.56,{beat});
     assert.equal(started-previous,5,name);
     current.currentTime+=.114
   }
 }
 current.currentTime=72;sound.battle(.04,danger);assert.equal(check(),2);
 const mark=params.length;
 sound.ringing(false);
 assert.equal(params.slice(mark).filter(([k,v,t,fade])=>k==='setTargetAtTime'&&v===0&&t===72&&fade===.004).length,4);
 current.currentTime=150;sound.battle(.04,danger);sound.play('sting');assert.equal(check(),2);
 if(m==='spatial')assert.ok(params.some(([k,v])=>k==='setTargetAtTime'&&v===1060));
 // Generated samples for the four steps are distinct at natural speed.
 const clips=new Set();
 for(const capped of [false,true])for(let stage=0;stage<4;stage++){
    current.currentTime+=1;
    const offset=graph.length;
    sound.play('reload',0,{stage,capped,weapon:'rifle'});
    const queue=graph.slice(offset).filter(n=>n.kind==='BufferSource');
    assert.equal(queue.length,1);const src=queue[0];
    assert.equal(src.playbackRate.value,1);
    const a=src.buffer.getChannelData(0);
    assert.ok(a.length>10000&&a.some(v=>Math.abs(v)>.08));
    clips.add(src.buffer);
    current.currentTime+=.12;sound.play('cancelReload');
    assert.ok(src.until-current.currentTime<.025);
    src.onended()
 }
 assert.equal(clips.size,5);
 const reflected=[];
 for(const space of ['lane','open','water']){
    current.currentTime+=2;
    const offset=graph.length;
    sound.play('shot',0,{space});
    const waves=graph.slice(offset).filter(n=>n.kind==='BufferSource');
    assert.equal(waves.length,3);
    const [dry,wet,tail]=waves;
    assert.equal(dry.at,wet.at);assert.ok(Math.abs((tail.at-dry.at)-(space==='water'?.39:.23))<1e-5);
    assert.equal(wet.buffer.numberOfChannels,2);
    const left=wet.buffer.getChannelData(0);
    assert.ok(left.some(v=>Math.abs(v)>.01));
    reflected.push(left.findIndex(v=>Math.abs(v)>1e-6)/wet.buffer.sampleRate);
    for(const n of waves)n.onended()
 }
 assert.ok(reflected[0]<reflected[1]&&reflected[1]<reflected[2],reflected);
 if(m==='spatial')console.log('长枪首道回声 · 巷、旷、湖',reflected.map(t=>Math.round(t*1000)),'毫秒，四步装填含火帽共 5 种音，打断后 25 毫秒内停声');
 current.currentTime+=2;
 // The runner is facing -Z at yaw zero. A turn of the head should
 // reverse the bell, without swapping the left/right fallback.
 for(const [x,z,yaw,right,behind] of [[5,-3,0,1,-1],[-5,3,0,-1,1],[5,-3,Math.PI,-1,1],[-5,3,Math.PI,1,-1]]){
    current.currentTime+=2;
    const slot=graph.length,run=started;
    source.bell(sound,{x:20,z:50},yaw,{x:20+x,z:50+z});
    const nodes=graph.slice(slot),pots=nodes.filter(v=>v.kind==='Panner');
    assert.equal(started-run,8);
    assert.equal(nodes.filter(v=>v.kind==='Oscillator').length,6);
    const clicks=nodes.filter(v=>v.kind==='BufferSource');
    assert.equal(clicks.length,2);
    assert(Math.abs(clicks[1].at-clicks[0].at-.096)<1e-7);
    if(m==='spatial'){
      assert.equal(pots.length,1);
      assert.equal(Math.sign(pots[0].positionX.value),right);
      assert.equal(Math.sign(pots[0].positionZ.value),behind);
      assert(Math.abs(Math.hypot(pots[0].positionX.value,pots[0].positionZ.value)-1)<1e-6)
    }else if(m==='stereo'){
      const p=nodes.filter(v=>v.kind==='stereo');
      assert.equal(p.length,8);
      assert(p.every(v=>Math.sign(v.pan.value)===right))
    }else assert.equal(nodes.filter(v=>v.kind==='stereo'||v.kind==='Panner').length,0)
 }
 console.log('铜铃',m,'前后左右四处，回头、轻响和余音通过');
 current.currentTime+=2;
 const guard=graph.length;
 sound.play('breastplate',-.75);
 const struck=graph.slice(guard).filter(v=>v.kind==='Oscillator'||v.kind==='BufferSource');
 assert.equal(struck.filter(v=>v.kind==='Oscillator').length,5,'铜镜的闷击与四个短泛音');
 assert.equal(struck.filter(v=>v.kind==='BufferSource').length,2);
 assert(struck.every(v=>v.at>=current.currentTime&&v.at<current.currentTime+.09));
 const underBridge=new Map();
 for(const [name,n] of [['wash',1],['bamboo',3],['reed',3],['hinge',1],['nippers',1],['douse',1]]){
   current.currentTime+=1.2;
   const start=graph.length;
   sound.play(name,.79);
   const voices=graph.slice(start).filter(v=>v.kind==='BufferSource');
   assert.equal(voices.length,n,name);
   const buffer=voices[0].buffer;
   assert.ok(buffer.getChannelData(0).some(x=>Math.abs(x)>.07));
   if(n===3){
     for(let i=1;i<3;i++){
       assert.strictEqual(voices[i].buffer,buffer);
       assert(voices[i].at>voices[i-1].at+.05)
     }
     assert.equal(graph.slice(start).filter(n=>n.kind==='stereo').length,m==='mono'?0:3)
   }
   underBridge.set(name,buffer);for(const v of voices)v.onended()
 }
 assert.strictEqual(underBridge.get('bamboo'),underBridge.get('reed'));
 assert.equal(new Set(underBridge.values()).size,5);
 let shared;
 for(const across of [true,false]){
   current.currentTime+=2.5;
   const offset=graph.length;
   sound.play('neigh',-.63,{across,back:-.52});
   const calls=graph.slice(offset).filter(n=>n.kind==='BufferSource');
   assert.equal(calls.length,1);const call=calls[0];
   const clip=call.buffer;
   if(shared)assert.equal(shared,clip);
   shared=clip;
   assert(clip.duration>1.6&&clip.duration<1.9&&clip.duration/call.playbackRate.value<call.until-call.at);
   assert.equal(call.links[0][0].frequency.value,across?2490:5500);
   assert(clip.getChannelData(0).some(v=>Math.abs(v)>.2))
 }
 const offset=graph.length;
 const listen={time:0,drift:1,near:0,audible:.06,fragment:0,utter:0};
 sound.whisper(listen);
 const lung=graph.slice(offset).find(g=>g.kind==='BufferSource');
 assert(lung.loop);
 const turn=graph.slice(offset).find(g=>g.kind==='stereo');
 if(m!=='mono')assert(turn);else assert(!turn);
 for(const i of [0,1,1,2,3]){
    current.currentTime+=1.98;
    listen.time+=1.98;
    Object.assign(listen,{fragment:i,drift:i>1?-.61:.48,speaking:true,utter:.05,audible:.94,near:1});
    const index=graph.length;
    sound.whisper(listen);sound.whisper(listen);
    const parts=graph.slice(index).filter(g=>g.kind==='BufferSource');
    assert.equal(parts.length,1);
    const word=parts[0],clip=word.buffer;
    assert.equal(clip.duration,[1.314,.919,1.393,1.588][i]);
    const wave=clip.getChannelData(0);
    assert(wave.some(x=>Math.abs(x)>.24)&&wave.every(x=>Math.abs(x)<.72));
    sound.whisper({...listen,speaking:false});
    assert(word.until-current.currentTime<.09);
 }
 sound.whisper(null);assert(lung.until-current.currentTime<.11);
 // Separate the two calls from an intentionally saturated mix.
 current.currentTime+=10;
 let offer;
 for(const [name,n] of [['hailLow',1],['grasp',3],['palmCall',1],['halt',1],['fileCall',1],['fileReply',1]]){
   const index=graph.length,was=started;
   sound.play(name,-.63,{distance:8,back:.47});assert.equal(started-was,n);
   if(m==='spatial'){
      const source=graph.slice(index).find(f=>f.kind==='Panner');
      assert.equal(source.positionX.value,-.63);assert.equal(source.positionZ.value,.47)
   }
   if(name==='grasp')continue;
   const clip=graph.slice(index).find(node=>node.kind==='BufferSource').buffer;
   const data=clip.getChannelData(0),rate=clip.sampleRate;
   const peak=(a,b)=>data.slice(Math.floor(a*rate),Math.floor(b*rate)).reduce((p,x)=>Math.max(p,Math.abs(x)),0);
   assert(peak(0,.16)>.3&&peak(0,.56)<.65);assert(peak(.23,.32)>.08);
   if(name==='halt')assert(clip.duration>=.374&&clip.duration<.38&&peak(.34,.39)<.18);
   if(name==='fileCall')offer=data;
   if(name==='fileReply'){
     assert(offer&&offer!==data);
     const crossings=a=>a.slice(0,Math.floor(.14*rate)).filter((v,i)=>i&&v>0&&a[i-1]<=0).length;
     const ask=crossings(offer),reply=crossings(data);
     console.log('掩护呼应',m,rate,ask,reply);
     assert.notEqual(ask,reply)
   }
   if(name==='palmCall'||name==='fileCall'||name==='fileReply')assert(peak(.174,.191)<.042,'两声间留出气口');
   assert.equal(Math.abs(data.at(-1)),0);
   current.currentTime+=.62
 }
 current.currentTime+=5;
 const burst=started;
 for(let n=0;n<50;n++)sound.play('palmCall',.32,{distance:4,back:.3});
 assert.equal(started-burst,36);
 current.currentTime+=.61;
 sound.play('hailLow');assert.equal(started-burst,37);
 sound.pause(true);muted=started;sound.play('command');assert.equal(started,muted);
 assert.ok(buffers.every(a=>a.every(Number.isFinite)));
 sound.stop();assert.equal(current.state,'closed')
}
console.log('声音路径通过。近处与隔水马嘶、定位声源，HRTF / 立体声 / 单声道，左耳滤波、耳鸣间隔、关闭与暂停');
