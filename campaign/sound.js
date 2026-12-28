// Story-only signal path. No changes to the garden's own music or sound settings.
function makeStorySound() {
  let ac, mix, noise, hall, muted = false, ended = false;
  let pulse = 0, next = 0, stress = 0, foot = 0, lastFoot = -1;
  const rnd = Math.random, range = (v,l,h) => Math.max(l,Math.min(h,v));
  // A short-lived source may be behind the listener. One panner per
  // sound (not one per overtone) also keeps voices in a volley inexpensive.
  let direction=null,ear=null,nextRing=0,headache=true;
  function place(x,z){
    if(!ac.createPanner||!Number.isFinite(z)||z===0)return null;
    try{
      const p=ac.createPanner();
      p.panningModel='HRTF';p.rolloffFactor=0;
      if(p.positionX&&p.positionZ){
        p.positionX.value=x;p.positionZ.value=z
      }else p.setPosition(x,0,z);
      p.connect(mix);return p
    }catch{return null}
  }
  function ears(signal){
    ear=null;nextRing=0;
    if(!ac.createChannelSplitter||!ac.createChannelMerger)return signal;
    const split=ac.createChannelSplitter(2),merge=ac.createChannelMerger(2);
    signal.channelCount=2;signal.channelCountMode='explicit';
    const left=ac.createBiquadFilter();left.type='lowpass';left.frequency.value=19000;
    signal.connect(split);split.connect(left,0);left.connect(merge,0,0);split.connect(merge,1,1);
    ear=left.frequency;
    return merge
  }
  const ringingGains=new Set();
  function ring(force=false){
    if(!ac||!headache||muted||ended||ac.state!=='running')return;
    const t=ac.currentTime;
    if(!force&&t<nextRing)return;
    nextRing=t+69;
    if(ear){
      ear.cancelScheduledValues(t);
      ear.setTargetAtTime(1060,t,.052);
      ear.setTargetAtTime(19000,t+1.1,.79)
    }
    for(const note of [tone(t+.04,2286,2178,3.2,.009,-.75,.14),hiss(t,423,1.82,.021,-.82,.72,.13)]){
      if(!note)continue;
      ringingGains.add(note.gain);
      note.s.onended=()=>ringingGains.delete(note.gain)
    }
  }
  const live=[];
  function reserve(t,d) {
    const now=ac.currentTime;
    for(let i=live.length-1;i>=0;i--) if(live[i]<=now)live.splice(i,1);
    if(live.length>=36)return false;
    live.push(t+d+.01);
    return true;
  }
  const guns=makeGunRoom(), fieldMusic=makeFieldMusic();
  const battle=makeBattleLayer({
    audio:()=>({ac,mix,noise,hall}),tone,hiss,drum,string,range,reserve,
    endScore:()=>{ended=true;}
  });
  function unlock() {
    if (!ac || ac.state === 'closed') {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      try {
        ac = new Ctx();
        mix = ac.createGain();
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -13;
        comp.knee.value = 7;
        comp.ratio.value = 5;
        comp.attack.value = .003;
        comp.release.value = .17;
        mix.gain.value = .84;
        const stereo=ears(mix);
        if(ac.createWaveShaper) {
          // Leave the ordinary mix alone. Only soften coincident transient peaks.
          const guard=ac.createWaveShaper(), shape=new Float32Array(1025);
          for(let i=0;i<shape.length;i++){
            const x=i/512-1,a=Math.abs(x);
            shape[i]=a<.68 ? x : Math.sign(x)*(.68+.23*Math.tanh((a-.68)/.23));
          }
          guard.curve=shape;
          stereo.connect(comp).connect(guard).connect(ac.destination);
        } else stereo.connect(comp).connect(ac.destination);
        // A quiet band-limited reflection on pitched instruments.
        hall = ac.createDelay(.5);
        hall.delayTime.value = .227;
        const lp = ac.createBiquadFilter(), echo = ac.createGain();
        lp.frequency.value = 1850;
        echo.gain.value = .19;
        hall.connect(lp).connect(echo);
        echo.connect(hall);
        echo.connect(mix);
        noise = ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
        const data = noise.getChannelData(0);
        for (let i=0; i<data.length; i++) data[i] = rnd()*2-1;
        guns.prime();
        pulse = foot = stress = 0;
        next = ac.currentTime+.15;
        lastFoot = -1;
        ended = false;
      } catch (_) { stop(); return; }
    }
    muted = false;
    if (ac.state !== 'running') ac.resume().catch(()=>{});
  }
  function pause(b) {
    if (!ac) return;
    muted = !!b;
    if (muted) ac.suspend().catch(()=>{});
    else ac.resume().catch(()=>{});
  }
  let speaker=null;
  function whisper(m){
    if(!m){speaker?.end();speaker=null;return}
    if(!ac||muted)return;
    speaker??=makeGardenWhisper(ac,noise,mix);
    speaker.update(m)
  }
  function stop() {
    if (!ac) return;
    whisper(null);
    const old = ac;
    live.length=0;ringingGains.clear();
    fieldMusic.reset();battle.reset();
    guns.reset();
    // A short fade removes the click if a cannon tail is still sounding.
    if (old.state === 'running') {
      mix.gain.setTargetAtTime(0,old.currentTime,.006);
      setTimeout(()=>old.close().catch(()=>{}),55);
    } else if (old.state !== 'closed') old.close().catch(()=>{});
    ac = mix = hall = noise = ear = direction = null;
    muted = false;
  }

  // Each voice is finite. The browser can release all its nodes at source stop.
  function voice(t,dur,level,x=0,attack=.003,wet=false) {
    const g = ac.createGain(), a = g.gain;
    a.setValueAtTime(0,t);
    a.linearRampToValueAtTime(level,t+attack);
    a.exponentialRampToValueAtTime(.00003,t+dur);
    let out = g;
    if (direction){g.connect(direction);return g}
    if (x && ac.createStereoPanner) {
      out = ac.createStereoPanner();
      out.pan.value = range(x,-1,1);
      g.connect(out);
    }
    out.connect(mix);
    if (wet) out.connect(hall);
    return g;
  }
  // One continuous squeal over a lower, rough throat sound. Keep phase
  // through the short descending pulses, including in the distant reply.
  let mare=null;
  function mareCall(){
    if(!mare||mare.sampleRate!==ac.sampleRate){
      const sr=ac.sampleRate,clip=ac.createBuffer(1,Math.ceil(sr*1.76),sr);
      const data=clip.getChannelData(0),{sin,cos,PI,max,min,exp}=Math;
      let high=0,low=0,friction=0;
      const ramp=(t,a,b)=>min(1,max(0,(t-a)/(b-a)));
      for(let i=0;i<data.length;i++){
        const u=i/sr,fall=ramp(u,.27,1.51),f=2*PI*(5.6-.83*u)*u;
        const push=.5+.5*cos(f+.49);
        const pitch=544+664*sin(1.57*ramp(u,.014,.28))-fall*(774+68*push)+19*sin(u*47);
        const throat=163+116*ramp(u,0,.27)-fall*(142+30*push)+6*sin(127*u);
        high+=2*PI*pitch/sr;low+=2*PI*throat/sr;
        friction+=(rnd()-.5-friction)*.26;
        const whistle=sin(high+.47*sin(low)+.141*sin(high*2))+.22*sin(2*high+.53*sin(low));
        const voice=sin(low)+.61*sin(low*2)+.43*sin(low*3)+.32*sin(low*6)+.11*sin(low*7);
        const pulse=1-.73*push*ramp(u,.21,.49);
        const hiss=friction*(.9+1.47*exp(-u*14));
        const tone=whistle*.45*ramp(u,0,.118)*(1-ramp(u,.47,1.33))+voice*.29;
        data[i]=(tone*pulse+hiss)*ramp(u,0,.058)*(1-ramp(u,1.02,1.74))*.62
      }
      mare=clip
    }
    return mare
  }
  function whinny(t,x,far,k,level=1){
    if(!reserve(t,1.78))return;
    const src=ac.createBufferSource();src.buffer=mareCall();
    src.playbackRate.value=k*(far?1.04:.97);
    const amount=(far?.126:.153)*level;
    const g=voice(t,2.23,amount,x,.043,true);
    g.gain.cancelScheduledValues(t+.12);
    g.gain.setValueAtTime(amount,t+.12);
    g.gain.exponentialRampToValueAtTime(.049*level,t+1.77);
    const b=ac.createBiquadFilter();b.type='lowpass';b.frequency.value=far?2490:5500;
    src.connect(b).connect(g);src.start(t);src.stop(t+1.94)
  }
  // A breaking vowel and a double call. Synthesize the breath, source
  // pulse and resonances together. A busy volley can drop a whole cue
  // at the voice limit, but cannot turn a two-syllable call into one.
  const calls=[];
  function comradeCall(t,x,signal,distance,halt=false,file=0){
    const id=file?2+file:halt?2:signal?1:0,sr=ac.sampleRate,length=halt?.374:signal?.448:.522;
    if(!reserve(t,length+.05))return;
    let clip=calls[id];
    if(!clip||clip.sampleRate!==sr){
      calls[id]=clip=ac.createBuffer(1,Math.ceil(length*sr),sr);
      const data=clip.getChannelData(0),{sin,cos,PI,min,max}=Math;
      const fade=(x,a,b)=>{const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)};
      let seed=file?19423+file*7417:halt?32219:signal?56322:73138,phase=0,air=0,level=0;
      // Three damped formants driven by one glottal waveform. Lightly
      // vary the onset, open quotient and pitch of the second vowel.
      const filters=(file===1?[[674,113,.75],[1487,145,.397],[2460,207,.23]]:
                     file===2?[[457,104,.812],[962,125,.371],[2250,194,.2]]:
                     halt?[[728,86,.8],[1208,125,.46],[2550,167,.23]]:
                     signal?[[562,109,.68],[1640,139,.43],[2390,201,.19]]:
                            [[614,133,.68],[1069,120,.53],[2335,220,.26]])
        .map(([freq,width,weight])=>{
          const r=Math.exp(-PI*width/sr),a=2*r*cos(2*PI*freq/sr),b=r*r;
          let now=0,last=0;
          return sample=>{
            const result=sample*(1-r)+a*now-b*last;
            last=now;now=result;return result*weight
          }
        });
      for(let i=0;i<data.length;i++){
        const u=i/sr,late=signal&&u>.192;
        const at=late?u-.192:u,span=halt?.365:late?.246:signal?.161:.504;
        const v=at/span;
        const rise=fade(v,0,halt?.122:signal?.152:.188),tail=1-fade(v,halt?.55:signal?.46:.352,.99);
        const lift=rise*tail;
        const hz=(file===1?(late?210-79*v:164+57*rise-26*v):
          file===2?(late?129+21*rise-51*v:142-11*v):halt?185+48*rise-83*fade(v,.21,.87):late?193-55*v:signal?182+26*rise-15*v:163+14*rise-57*fade(v,.23,.83))+
          3.2*sin(39*u)+2.33*sin(117*u);
        phase=(phase+hz/sr)%1;
        const open=.58-.09*rise;
        const cord=phase<open?sin(PI*phase/open):-.41*sin(PI*(phase-open)/(1-open));
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        const breath=seed/2147483648-1;
        air+=.32*(breath-air);
        const puff=halt?2.2-1.93*fade(v,.11,.24)+2.14*fade(v,.55,.84):1.34-rise+.67*fade(v,.56,.99);
        const pressure=(cord+.29*air*puff+.18*sin(4*PI*phase+.27))*lift;
        const tone=filters[0](pressure)+filters[1](pressure)+filters[2](pressure);
        const y=tone+.046*air*puff*lift+.019*cord*lift;
        data[i]=y;level=max(level,Math.abs(y))
      }
      const peak=.632/max(level,.001);
      for(let i=0;i<data.length;i++)data[i]*=peak*(1-fade(i/sr,length-.025,length-.001))
    }
    const call=ac.createBufferSource();call.buffer=clip;
    const volume=(file?.297:halt?.322:signal?.203:.154)/(1+.067*(distance||0));
    const g=voice(t,length+.04,volume,x,.008);
    g.gain.cancelScheduledValues(t+.01);g.gain.setValueAtTime(volume,t+.01);
    g.gain.setValueAtTime(volume,t+length);
    g.gain.linearRampToValueAtTime(0,t+length+.008);
    call.connect(g);call.start(t);call.stop(t+length+.02)
  }
  function tone(t,f,end,d,v,x=0,attack=.003,wet=false) {
    if (!reserve(t,d)) return;
    const s = ac.createOscillator();
    s.frequency.setValueAtTime(f,t);
    if (f !== end) s.frequency.exponentialRampToValueAtTime(end,t+Math.min(d*.56,.24));
    const g=voice(t,d,v,x,attack,wet);s.connect(g);
    s.start(t);
    s.stop(t+d+.01);return {s,gain:g.gain}
  }
  function hiss(t,f,d,v,x=0,q=.9,attack=.003) {
    if (!reserve(t,d)) return;
    const s = ac.createBufferSource(), b = ac.createBiquadFilter();
    s.buffer = noise;
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = q;
    const g=voice(t,d,v,x,attack);s.connect(b).connect(g);
    s.start(t,rnd()*.32);
    s.stop(t+d+.01);return {s,gain:g.gain}
  }
  // Field calls need a held air column. The old pair of short sine
  // decays sounded like the notification on an inventory item.
  function fieldCall(t,side,k,back=0){
    const base=(back>.55?196:back<-.55?261:side>0?233:294)*(1+(k-1)*.21);
    const end=base*(back>.55?.987:1.008);
    for(const [n,v] of [[1,.068],[2,.064],[3,.036],[4,.015],[5,.008],[6,.004]]){
      const voice=tone(t,base*n*.925,end*n,.64,v,side,.029,true);
      if(!voice)break;
      const pitch=voice.s.frequency,g=voice.gain;
      pitch.cancelScheduledValues(t);
      pitch.setValueAtTime(.922*base*n,t);
      pitch.exponentialRampToValueAtTime(base*n,t+.062);
      pitch.exponentialRampToValueAtTime(end*n,t+.27);
      pitch.exponentialRampToValueAtTime(end*n*.988,t+.423);
      pitch.exponentialRampToValueAtTime(end*n*.942,t+.636);
      g.cancelScheduledValues(t);
      g.setValueAtTime(.00003,t);
      g.linearRampToValueAtTime(v,t+.043+n*.003);
      g.linearRampToValueAtTime(v*.78,t+.138);
      g.linearRampToValueAtTime(v*(n<3?.89:.61),t+.332);
      g.exponentialRampToValueAtTime(v*.28,t+.437);
      g.exponentialRampToValueAtTime(.00004,t+.606)
    }
    hiss(t,2056,.101,.031,side,1.09,.021);
    hiss(t+.331,873,.236,.014,side,.84,.067)
  }
  function drum(t,v,x=0,high=false) {
    const f = high ? 107 : 72;
    tone(t,f*1.74,f,.65,v,x,.004,true);
    tone(t,f*2.1,f*1.67,.38,v*.42,x,.003,true);
    hiss(t,high?820:450,.14,v*.88,x);
  }
  function string(t,f,v,x=0) {
    // Retain the ending cadence while keeping the number of active notes low.
    if (ended) {
      tone(t,f*1.01,f,1.18,v,x,.003,true);
      tone(t,f*2.023,f*2.003,.74,v*.52,x,.003,true);
      return;
    }
    for (const [r,a,d] of [[1,1,1.18],[2.003,.52,.74],[3.01,.24,.49],[4.03,.105,.35]]) {
      tone(t,f*r*1.01,f*r,d,v*a,x,.003,true);
    }
    hiss(t,1960,.055,v*.76,x);
  }
  function gong(t,f,v) {
    if(ended) {
      for(const [r,a] of [[1,1],[1.015,.55],[2.36,.27]])tone(t,r*f*1.14,r*f,1.9,v*a,.07,.015,true);
      hiss(t,1850,.82,v*1.2,0,.7);
      return;
    }
    for (const [r,a] of [[1,1],[1.015,.55],[1.51,.44],[2.36,.27],[3.46,.13]]) {
      tone(t,r*f*1.14,r*f,1.9,v*a,.07,.015,true);
    }
    hiss(t,1850,.82,v*1.2,0,.7);
  }
  function hoof(intensity=1) {
    if (!ac || muted || ended) return;
    const t = ac.currentTime;
    if (t-lastFoot < .048 || intensity <= 0) return;
    lastFoot = t;
    const x = foot++%2 ? .16 : -.16;
    const k = .91+rnd()*.18, v=(.034+.048*range(intensity,0,1))*k;
    tone(t,170*k,92*k,.153,v,x);
    tone(t+.008,378*k,259*k,.071,v*.45,x);
    hiss(t,1120,.092,v*.74,x);
    hiss(t+.019,480,.126,v*.91,-x);
  }
  // info is optional. It may carry distance (metres), weapon, space,
  // duration (seconds), down or high. Prior two-argument calls still work.
  function play(name,pan=0,info={}) {
    if (!ac || muted) return;
    if(name==='sting'){ring(true);return}
    if(name==='hoof'){hoof(.98);return}
    direction=place(range(pan,-1,1),info?.back);
    try{emit(name,pan,info)}finally{direction=null}
  }
  function emit(name,pan,info){
    const t = ac.currentTime, x = range(pan,-1,1), k = .95+rnd()*.1;
    if(name==='lose'||name==='win'||name==='coda')fieldMusic.reset();
    else if(name==='bell'||name==='gong'||name==='eastBell')fieldMusic.duck(t,2.11);
    else if(name==='shot'||name==='hurt'||name==='pistol'||name==='pass')fieldMusic.duck(t);
    if (battle.play(name,t,x,k,info||{})) return;
    switch (name) {
      // Kept close to the listener. There is no body making these
      // sounds farther down the road for either side to hear.
      case 'lap':
        hiss(t,402,.85,.031,x,.47,.34);
        hiss(t+.48,785,1.33,.017,x,.98,.44);
        tone(t+1.04,439,642,.114,.009,x,.026);break;
      case 'deepDial':case 'brightDial':{
        const f=name==='deepDial'?329.63:493.88;
        const v=(info.shot?.129:.102)/(1+.048*(info.distance||0));
        hiss(t,2865,.086,v*.53,x,1.25,.004);
        for(const [n,s,d] of [[1,1,3.12],[1.007,.45,2.38],[2.61,.32,1.29],[4.32,.15,.54]])
          tone(t+.012,n*f*1.005,n*f,d,s*v,x,.004,true);
        break
      }
      case 'windWatch':
        for(let i=0;i<6;i++){
          hiss(t+i*.085,3025-i*96,.05,.031,x,2.4);
          tone(t+i*.085,1258,732,.044,.017,x)
        }
        tone(t+.63,987,980,.34,.022,x);break;
      case 'watchTick':
        hiss(t,2496,.035,.016,x,1.83);tone(t,1116,934,.045,.012,x);break;
      case 'mindRule':
        hiss(t,1120,.32,.028,x,.39,.06);tone(t+.11,245,141,.34,.017,x,.04);break;
      case 'mindHorse':
        hiss(t,485,.37,.031,x,.54,.14);hiss(t+.26,391,.42,.026,x,.76,.1);break;
      case 'mindPain':
        for(const delay of [0,.39])tone(t+delay,86,54,.19,.035,x,.026);break;
      case 'fileCall':case 'fileReply':
        comradeCall(t,x,true,info.distance,false,name==='fileReply'?2:1);break;
      case 'halt':comradeCall(t,x,false,info.distance,true);break;
      case 'palmCall':case 'hailLow':
        comradeCall(t,x,name==='palmCall',info.distance);break;
      case 'grasp':{
        const v=1/(1+.14*(info.distance||0));
        hiss(t,1126,.177,.09*v,x,.61,.024);
        tone(t+.091,482,385,.079,.042*v,x,.01);
        hiss(t+.109,3760,.084,.044*v,x,.31,.014);
        break
      }
      case 'caution':{
        // A distant sustained, falling call. It must not sound like
        // either the patrol's clipped rally or the groom's two notes.
        const v=1/(1+.031*(info.distance||0));
        hiss(t,1720,.294,.023*v,x,.55,.036);
        tone(t+.022,1660,1490,.49,.056*v,x,.046,true);
        tone(t+.051,1730,1511,.432,.016*v,x,.059,true);
        tone(t+.287,1610,1395,.39,.014*v,x,.074,true);
        break
      }
      case 'rally':{
        // One clipped rising call. The groom answers with two notes.
        const v=1/(1+.055*(info.distance||0));
        hiss(t,1960,.13,.026*v,x,.63,.014);
        tone(t+.014,1740,2170,.236,.045*v,x,.017,true);
        tone(t+.041,1820,2226,.185,.013*v,x,.028,true);
        break
      }
      case 'setDown':
        // Wood, then a small metal ring at the second contact.
        hiss(t,1426,.137,.066,x,.56,.02);
        if(info.fall){
           const hit=t+info.fall,stop=hit+info.slide;
           tone(hit,211*k,104,.16,.109,x,.006);
           hiss(hit,690,.117,.093,x,.77,.008);
           hiss(hit+.025,1227,info.slide*.92,.052,x,.64,.031);
           tone(hit+.012,932*k,857,.19,.045,x,.005,true);
           tone(stop-.04,354*k,226,.096,.037,x,.004);
           break
        }
        tone(t+.47,211*k,104,.16,.109,x,.006);
        hiss(t+.48,690,.117,.093,x,.77,.008);
        tone(t+.49,932*k,857,.19,.045,x,.005,true);
        tone(t+.657,354*k,226,.096,.037,x,.004);break;
      case 'shoulder':
        // A sleeve brushing the stock. Keep it low and dull so that
        // the bright clink of an approaching sling remains distinct.
        hiss(t,624,.118,.043,x,.63,.012);
        tone(t+.016,179*k,109,.106,.024,x,.006);break;
      case 'fallIn':{
        // Two descending notes from the departing file. Neither the
        // rising contact whistle nor the answering groom's melody.
        const v=1/(1+.041*(info.distance||0));
        for(const [off,f,d] of [[0,520,.19],[.204,391,.47]]){
          hiss(t+off,935,d*.76,.012*v,x,.68,.028);
          for(const [n,g] of [[1,.048],[2,.022],[3,.012],[4,.006]])
            tone(t+off,(f-10)*n,f*n,d,g*v,x,.022,true)
        }
        break
      }
      case 'breastplate':{
        // The leather catches the plate. Short, detuned partials drop a
        // little as the copper dents, distinct from the distant bell.
        const side=x*.21;
        hiss(t,1270,.041,.119,side,.54,.002);
        tone(t,183,91,.114,.114,side,.003);
        for(const [freq,gain,life] of [[682,.12,.248],[1072,.062,.155],[1863,.031,.103],[2953,.014,.085]])
           tone(t+.002,freq*1.19,freq,life,gain,side,.002,true);
        hiss(t+.086,545,.082,.036,-side,.87,.006);
        break
      }
      case 'woodCall':case 'woodReply':{
        // Fingers on the heavy rail here, a chopstick on hollow wood
        // across the water. Each strike is made at the actual play time.
        const small=name==='woodReply',g=(info.beat?.86:1)*(small?.85:1);
        const f=(small?593:352)*(.992+rnd()*.016);
        hiss(t,small?1920:963,.047,.126*g,x,.79,.001);
        tone(t,small?318:208,small?239:118,.132,.143*g,x,.003);
        tone(t+.002,f*1.035,f,.223,.108*g,x,.002,true);
        tone(t+.001,f*2.45,f*2.38,.087,.044*g,x,.002,true);
        tone(t+.081,f,f,.134,.017*g,-x*.54,.006,true);
        break
      }
      case 'watchBlock':{
        // Hardwood with an open slit. Two level strikes, a gap, then
        // the tip of the stick near one end of the block.
        const v=1/(1+.027*(info.distance||0));
        for(const [delay,hz,g] of [[0,636,1],[.319,633,.91],[1.01,745,1.16]]){
          const a=t+delay;
          hiss(a,1330,.037,.145*v*g,x,.64,.002);
          tone(a,208,127,.123,.103*v*g,x,.005);
          for(const [n,l,d] of [[1,.124,.292],[1.51,.039,.19],[2.9,.028,.173]]){
             tone(a+.002,hz*n*1.03,hz*n,d,l*v*g,x,.002,true);
             tone(a+.111,hz*n,hz*n,d*.73,l*.187*v,-x*.42,.009,true)
          }
        }
        break
      }
      case 'sling':{
        // A short leather pull and a single dull sound at the butt.
        // No second ring or high lock snap that could cue a shot.
        const v=1/(1+.081*(info.distance||0));
        hiss(t,814*k,.157,.092*v,x,.71,.014);
        hiss(t+.104,296*k,.086,.138*v,x,.61,.005);
        tone(t+.105,228*k,93,.162,.079*v,x,.003);
        tone(t+.109,317*k,186,.101,.046*v,x,.005,true);
        break
      }
      case 'rammer':{
        // A short scrape inside the bore, then two dull taps. Keep the
        // distinct, bright snap of the lock for the pre-shot warning.
        const v=1/(1+.094*(info.distance||0));
        hiss(t,782,.22,.071*v,x,.66,.019);
        for(const b of [t+.16,t+.385]){
          const g=b<t+.2?1:.68;
          tone(b,342*k,193,.113,.064*v*g,x,.004);
          tone(b+.003,694*k,503,.09,.021*v*g,x,.005,true);
          hiss(b+.004,516,.066,.059*v*g,x,.57,.003)
        }
        break
      }
      case 'boot':case 'closingBoot':case 'scrape':case 'cock':{
        const v=1/(1+.103*(info.distance||0));
        if(name==='boot'||name==='closingBoot'){
          if(name==='closingBoot'){
            // The leather sling creaks and its brass slide taps the stock.
            hiss(t+.026,812,.17,.136*v,x,.66,.021);
            tone(t+.106,1220*k,960,.114,.043*v,x,.003,true);
            tone(t+.145,734*k,555,.136,.036*v,x,.007,true)
          }
          tone(t,127*k,68,.095,.065*v,x);
          hiss(t+.016,523,.082,.094*v,x);
          tone(t+.061,776*k,368,.083,.024*v,x,.002,true)
        }else if(name==='scrape'){
          hiss(t,402,.23,.123*v,x,.82,.025);
          hiss(t+.073,1320,.18,.105*v,x,.78,.032);
          tone(t+.189,141*k,66,.13,.11*v,x,.006);
          hiss(t+.193,746,.09,.095*v,x)
        }else{
          // Two short metal catches before the volley, at the lock.
          tone(t,848*k,531,.074,.074*v,x);
          hiss(t,2187,.064,.126*v,x,1.45);
          tone(t+.099,1533*k,1277,.107,.075*v,x,.002,true);
          hiss(t+.095,3676,.053,.13*v,x,1.8)
        }
        break
      }
      case 'liftCord':
        // Rope scraping the hook. No metallic alarm for a clean crossing.
        hiss(t,531,.32,.052,x,.92,.024);
        tone(t+.023,317*k,193*k,.162,.031,x,.018);
        hiss(t+.126,984,.127,.041,x,.52,.036);
        break;
      case 'boardBeat': {
        // A wooden clapper against the heel. Let the fundamental of
        // each foot ring just until the next; the last pair resolves.
        const damp=.114/(1+.031*(info.distance||0)**1.41);
        const strike=(d,h,v)=>{
          const start=t+d,f=h*k,u=damp*v;
          hiss(start,3160,.027,u*.54,x,1.3,.001);
          tone(start,f*1.12,f,.142,u,x,.001);
          tone(start,f*2.13,f*2.04,.073,u*.34,x,.002,true)
        };
        if(info.sail)for(const [j,f] of [523,587,784].entries()){
          strike(j*.224,f,.57);
          tone(t+j*.224,f,f*.993,.76,damp*.23,x,.022,true)
        }
        else if(info.pair){strike(0,info.landing?666:493,.78);strike(.143,info.landing?441:658,.84)}
        else strike(0,info.count%2?446:557,.68);
        break
      }
      case 'shoeBell': {
        // A tiny bell inside cotton. Two slightly detuned partials ring
        // after the clapper, with a fainter double tap on the return.
        const v=info.soft?.018/(1+.114*(info.distance||0)):.053;
        for(const [delay,strength] of info.twice?[[0,.86],[.149,1],[.39,.39]]:[[0,1],[.096,.38]]){
          const h=t+delay,r=v*strength;
          hiss(h,3620,.024,r*.64,x,1.28,.001);
          tone(h,1626,1618,.376,r,x,.002,true);
          tone(h,1643,1639,.293,r*.51,x,.004,true);
          tone(h+.003,2511,2507,.237,r*.58,x,.003,true)
        }
        break
      }
      case 'bellString':
        // Three adjacent little cups and a single clapper bouncing back.
        // The great bell used elsewhere has a much longer, lower decay.
        for(const [delay,frequency,gain] of [[0,913,1],[.038,1125,.78],[.103,847,.86],[.271,1125,.43]]){
          const f=frequency*k,v=.057*gain,at=t+delay;
          hiss(at,2580,.032,v*.69,x,1.18,.001);
          tone(at,f*1.011,f,.98,v,x,.002,true);
          tone(at,2.617*f,2.609*f,.54,v*.45,x,.002,true);
          tone(at,4.191*f,4.17*f,.19,v*.21,x,.001,true)
        }
        break;
      case 'linen': {
        const pull=info.tuck;
        hiss(t,pull?611:848,pull?.241:.382,.064,x,.72,.036);
        hiss(t+.079,pull?1291:1761,.213,.048,x*.3,.89,.074);
        if(pull)hiss(t+.188,315,.133,.11,-.21,1.45,.012);
        break
      }
      case 'ladle':
      case 'teaPour': {
        const thick=name==='ladle';
        // The cavity gets shallower as the bowl fills. Short drops rise
        // through the pour, with fewer, slower bubbles for porridge.
        hiss(t,thick?421:1340,.46,thick?.063:.05,x,.84,.085);
        hiss(t+.12,thick?654:2480,.31,.029,x,1.01,.06);
        const drops=thick?3:5;
        for(let j=0;j<drops;j++){
           const f=(thick?310:720)*(1+.16*j)*k;
           tone(t+.039+j*.347/drops,f,f*(thick?1.64:2.03),.063,.014,x,.007)
        }
        break
      }
      case 'teaBowl':
      case 'staple': {
        const hammer=name==='staple';
        tone(t,hammer?461:321,hammer?344:213,.057,hammer?.057:.035,x,.002);
        hiss(t,hammer?1842:1353,.053,.039,x,1.52);
        tone(t+.002,1188,1185,.176,.027,x,.001,true);
        tone(t+.002,2253,2250,hammer?.23:.118,.017,x,.001,true);
        if(hammer)tone(t+.003,3176,3176,.41,.013,x,.001,true);
        break
      }
      case 'rustle':
        hiss(t,790,.21,.037,x,.5,.06);hiss(t+.124,1540,.31,.031,x,.66,.1);break;
      case 'flutter':
        for(let i=0;i<7;i++)hiss(t+i*.084,613+170*i,.127,(info.soft?.028:.06)*(1-i*.087),x*i/7,.92,.017);
        if(info.whistle)tone(t+.1,851,1177,.69,.019,x,.1,true);
        break;
      case 'bark':
        if(!info.soft)for(const at of [t,t+.28]){
          tone(at,310,108,.126,.05,x,.005,true);hiss(at,621,.14,.082,x,1.16,.012)
        }else hiss(t,420,.38,.027,x);
        break;
      case 'portal':case 'softGate':{
        // A palm under the bronze pull keeps it off the escutcheon.
        const slow=name==='softGate',v=(slow?.43:1)/(1+.072*(info.distance||0));
        if(!slow){
          tone(t,165,73,.21,v*.117,x);
          hiss(t,547,.132,v*.072,x);
          for(const hz of [742,1216,2155])tone(t+.037,hz,hz*.996,.49,v*.026,x,.002,true)
        }
        const span=slow?1.56:.7;
        for(const [a,b,h] of [[.05,.26,171],[.37,.36,148],[.76,.18,119]]){
          tone(t+span*a,h,h*1.14,span*b,v*.038,x,.023);
          hiss(t+span*a,383,span*b,v*.036,x)
        }
        break
      }
      case 'bronze':case 'clasp': {
        const v=1/(1+.096*(info.distance||0));
        if(name==='bronze'){
          hiss(t,1181,.041,.037*v,x);
          for(const [hz,len,amp] of [[247,.94,.051],[611,.64,.027],[944,.39,.015]])
            tone(t,hz*k,hz*k*.994,len,amp*v,x,.002,true)
        }else{
          tone(t,165,84,.103,.102*v,x);
          hiss(t,432,.178,.085*v,x);
          tone(t+.063,424,285,.163,.038*v,x)
        }
        break
      }
      case 'teabreak':{
        // Across the wall. First the foot meets stone, then the lip,
        // followed by lighter shards skating apart on the slabs.
        hiss(t,634,.147,.176,x,.77,.001);tone(t,269,146,.072,.07,x);
        hiss(t+.023,2863,.17,.136,x,1.12,.001);
        hiss(t+.038,1411,.143,.129,x,.73,.001);
        for(const [at,hz,v,length] of [[.006,1317,.067,.39],[.01,3256,.034,.235],[.041,1792,.05,.218],
            [.065,2770,.041,.31],[.107,1929,.035,.278],[.126,3571,.026,.25],[.251,1286,.039,.164],
            [.397,2254,.019,.21],[.462,1541,.012,.128],[.57,2113,.011,.172]]){
          const f=hz*k;
          tone(t+at,f,f*.991,length,v*.71,x,.001,true);
          hiss(t+at,829+f*.58,.094,v*2.14,x,.94,.001);
        }
        break
      }
      case 'cough':
        for(const d of [0,.32]){
          tone(t+d,178,59,.19,.057,x,.012);
          hiss(t+d,648,.21,.114,x,.74,.009);hiss(t+d+.042,1390,.16,.058,x,1.1,.03)
        }
        hiss(t+.73,392,.53,.043,x,.57,.15);break;
      case 'command':
        tone(t,247,138,.186,.052,x);tone(t+.114,198,72,.257,.036,x);
        hiss(t,741,.18,.099,x,.74,.007);hiss(t+.08,1230,.27,.058,x,.66,.033);break;
      case 'knuckle':{
        // The smaller hand, one brick farther away, is lighter and higher.
        const pitch=x>0?395:267;
        tone(t,pitch*k,pitch*.55*k,.079,.063,x,.002);
        tone(t+.003,pitch*2.48,pitch*1.6,.058,.026,x,.001);
        hiss(t,1294,.054,.085,x,1.51,.001);
        hiss(t+.016,511,.17,.034,x,.86,.005);
        hiss(t+.046,965,.34,.011,-x,.64,.015);break
      }
      case 'rip':
        hiss(t,719*k,.541,.067,x,.77,.127);
        hiss(t+.047,1560*k,.442,.039,x,.69,.132);
        for(let i=0;i<9;i++){
          const knot=t+.023+i*.033+.012*Math.sin(i*4.47);
          hiss(knot,(2130+810*Math.sin(i*2.36))*k,.068,.05-i*.002,x,.58,.005)
        }
        break;
      case 'leather':
        hiss(t,786*k,.174,.066,x,1.25,.047);
        tone(t+.048,328*k,242*k,.115,.023,x,.014);
        hiss(t+.09,1369*k,.159,.032,x,.95,.044);break;
      case 'catchBreath':
        // A short inward breath and the faint pressure of a wooden
        // stock against a collar. Centre it on the player.
        hiss(t,618,.296,.048,x,.57,.128);
        hiss(t+.038,1172,.205,.022,x,.86,.071);
        tone(t+.031,121,81,.163,.028,x,.031,true);
        break;
      case 'breath':
        hiss(t,674,.92,.05,x,.52,.26);hiss(t+.72,483,.66,.039,x,.59,.15);break;
      case 'plank':{
        const volume=1-.64*Math.abs(x);
        hiss(t,372*k,.132,.178*volume,x,.57,.003);
        hiss(t+.012,1936*k,.064,.073*volume,x,1.27,.002);
        tone(t+.015,106*k,87*k,.212,.136*volume,x,.006);
        tone(t+.028,173*k,162*k,.166,.05*volume,x,.002,true);
        hiss(t+.082,582*k,.245,.077*volume,-x,.84,.014);
        break
      }
      case 'drip':
        tone(t+.29,569*k,816*k,.047,.022,x,.004);
        tone(t+.322,1097*k,620*k,.11,.01,x,.007);break;
      case 'tagPocket':
        // A small block of wood brushes the lining and knocks the belt.
        hiss(t,544,.39,.064,x,.63,.071);hiss(t+.24,977,.218,.042,x,.87,.049);
        for(const [d,a] of [[.29,1],[.375,.51]]){
          hiss(t+d,744,.064,.079*a,x,.78,.002);
          tone(t+d,231*k,139,.072,.052*a,x);
          tone(t+d,711*k,627,.042,.021*a,x)
        }
        break;
      case 'tagFalls':
        hiss(t,722,.259,.137,x,.89,.004);hiss(t+.048,2118,.401,.068,x,.72,.01);
        hiss(t+.15,1279,.684,.067,x,.64,.041);
        tone(t+.011,223,79,.107,.062,x,.002);
        for(let i=0;i<12;i++){
          const d=.02+.0058*i*i+.057*Math.abs(Math.sin(i*7.13)),hz=332+174*(i%5)+137*Math.cos(i);
          tone(t+d,hz,1.36*hz,.023+.006*(i%4),.014/(1+i*.25),x+.144*Math.sin(57*i),.004);
          hiss(t+d,2130,.082,.049/(1+i*.1),x,.91,.001)
        }
        break;
      case 'splash':
        if(info.paper){
           hiss(t,1630,.172,.026,x,.67,.012);
           tone(t,486,722,.072,.013,x,.004);
           tone(t+.061,685,938,.079,.012,x,.003);
           break
        }
        hiss(t,1270,.38,.088,x,.5,.01);
        tone(t,157,62,.15,.054,x,.005);
        for(let j=0;j<5;j++)tone(t+.11+j*.037,480+j*83,804+j*86,.107,.015,x,.011);
        break;
      case 'snort':
        hiss(t,385,.32,.062,x,.78,.052);hiss(t+.15,520,.27,.035,x,.54,.069);
        tone(t,128,71,.28,.022,x,.06);break;
      case 'neigh':
        whinny(t,x,info.across,k,info.fright?.72/(1+.059*info.distance):1);break;
      case 'whistle':{
        if(info.rider){
           // Air leaks out at the end of Shunzi's single call.
           tone(t,906,1446,.16,.029,x,.031,true);
           tone(t+.132,1446,958,.205,.024,x,.021,true);
           hiss(t+.031,1640,.392,.017,x,1.63);break
        }
        const f=info.bank===2?.87:1;
        const vol=info.bank?1/(1+.009*info.distance):1;
        tone(t,1050*f,1620*f,.18,.034*vol,x,.018,true);
        tone(t+.145,1620*f,1190*f,.31,.031*vol,x,.022,true);
        hiss(t,1710*f,.32,.009*vol,x,2.4);break
      }
      case 'signal':
        ended = false;
        drum(t,.124);
        gong(t,196,.045);
        string(t+.102,293.66,.063,-.12);
        string(t+.27,440,.049,.12);
        break;
      case 'escort':
        [293.66,392,440,587.33].forEach((f,i)=>string(t+[0,.17,.29,.56][i],f,.065,(i-1.5)*.13));
        gong(t+.53,146.83,.041);
        break;
      case 'win':
        ended = true;
        gong(t,196,.067);
        drum(t,.14);
        [293.66,392,440,523.25,587.33,440,587.33].forEach((f,i)=>{
          string(t+[.08,.25,.36,.54,.81,1.08,1.34][i],f,.077,i%2?.21:-.21);
        });
        drum(t+1.33,.112);
        gong(t+1.33,293.66,.044);
        break;
      case 'lose':
        ended = true;
        drum(t,.156);
        gong(t,110,.062);
        [293.66,261.63,220,146.83].forEach((f,i)=>string(t+i*.31,f,.068));
        break;
    }
  }
  function tick(dt,combat) {
    if (!ac || muted || ended || ac.state !== 'running') return;
    stress += ((combat ? 1 : 0)-stress)*(1-Math.exp(-range(dt,0,.25)*(combat?4:1)));
    const now=ac.currentTime;
    if (next<now) next=now+.005;
    while (next<now+.095) next+=battle.score(pulse++,next,stress);
  }
  // Generating a report takes several milliseconds. Do it before the first
  // trigger is pulled, and only once the player has opened the sound.
  function* rehearse(){
    if(!ac||ac.state==='closed')return;
    mareCall();yield;
    yield* guns.rehearse()
  }
  return {unlock,play,hoof,tick,pause,stop,whisper,rehearse,chapter:battle.chapter,hush:fieldMusic.reset,
    ringing(value){
      headache=!!value;
      if(headache||!ac)return;
      const t=ac.currentTime;
      if(ear){ear.cancelScheduledValues(t);ear.setTargetAtTime(19000,t,.05)}
      // A setting changed while paused should mute the suspended tone too.
      for(const gain of ringingGains){
        if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);
        else gain.cancelScheduledValues(t);
        gain.setTargetAtTime(0,t,.004)
      }
      ringingGains.clear()
    },
    battle(dt,scene){if(scene.danger>.94||scene.hp<32&&scene.combat)ring();fieldMusic.update(dt,scene)}
  };

  // 《逆行》. One common eighth-note clock, so the foot column, cavalry,
  // and the quiet answer to a volley can exchange places in the same phrase.
  // These one-shots have a separate voice budget and never steal a gun report.
  function makeFieldMusic() {
    const pans=[-.28,.21,-.16,.31];
    const pitch=[73.416,87.307,97.999,110,130.813,146.832,174.614,195.998,220,261.626,293.665,349.228,391.995,440,523.251,587.33];
    // The distant gate and Shunzi answer one another in D yu. After the
    // audience the upper voice falls instead of finishing the ascending call.
    const lines=[
      [10,8,9,7, 6,7,5,-1, 8,9,10,12, 11,9,8,-1],
      [8,7,5,-1, 9,8,7,5, 6,7,10,-1, 9,7,8,-1],
      [5,7,8,10, 12,11,10,8, 9,7,6,5, 8,6,5,-1],
      [10,9,8,7, 5,6,7,-1, 8,7,6,5, 4,3,4,-1]
    ];
    const roots=[[0,0,4,2,1,2,3,0],[0,3,1,4,0,2,4,3],[0,4,1,2,3,0,4,0],[0,4,2,3,1,4,3,0]];
    // Answer the trailer's four-note call. Notes are spaced in sixteenths;
    // short turns use half a grid unit. The second pair reverses the contour.
    const calls=[
      [[10,3],null,null,[11,1.7],null,[12,.9],[13,4.7],null,
        null,null,null,[12,.95],[11,1.72],null,[10,1.9],null],
      [[9,3],null,null,[10,1.74],null,[11,.85],[12,4],null,
        null,null,[13,1.54],null,[14,1.7],null,[13,1.88],null],
      [[13,4.2],null,null,null,null,[12,1.08],[11,1.8],null,
        [10,4.7],null,null,null,null,[9,1.15],[8,1.77],null],
      [[8,1.9],null,[10,3.97],null,null,null,[9,1.92],null,
        [7,2.89],null,null,[6,1.08],[5,3.72],null,null,null]
    ];
    const drumLines=[
      [1,0,0,.52,.78,0,.34,0],[1,0,.3,0,.7,.48,0,.34],
      [1,0,0,.49,0,.73,0,.48],[.9,.41,0,.52,.8,0,.42,.38],
      [1,0,.43,.72,0,.46,.85,0],[1,.5,0,.63,0,.53,.69,.38]
    ];
    const releases=[];
    let bus, level, tempo, heat, step, nextBeat, distant, urgent, duckTo, last, since, bar, lastTime;
    let seed=131, warnAt, warning, quietAt;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    function reset(){
      if(bus&&ac)bus.gain.setTargetAtTime(0,ac.currentTime,.055);
      bus=null;level=null;releases.length=0;last=null;
    }
    function start(t,state){
      reset();
      bus=ac.createGain();level=ac.createGain();level.connect(bus);bus.connect(mix);
      // Two unequal courtyard reflections in front of the existing hall.
      for(const x of [-.46,.51]){
        const reflection=ac.createDelay(.25), lp=ac.createBiquadFilter(), wet=ac.createGain();
        reflection.delayTime.value=x<0?.061:.103;
        lp.frequency.value=x<0?1690:1320;
        wet.gain.value=x<0?.155:.121;
        let node=bus.connect(reflection).connect(lp).connect(wet);
        if(ac.createStereoPanner){const pan=ac.createStereoPanner();pan.pan.value=x;node=node.connect(pan)}
        node.connect(mix);
      }
      const wash=ac.createGain();wash.gain.value=.41;bus.connect(wash).connect(hall);
      const opening=state.index===0;
      heat=opening?.53:0;tempo=opening?104:78;
      seed=0x83af+state.chapter*717+state.index*37;
      step=0;bar=state.chapter*3;nextBeat=t+.084;
      lastTime=t;since=t;urgent=false;duckTo=0;warnAt=t;warning=false;quietAt=t;
      distant=t+(opening?.27:2.7+rand()*5.3);
      level.gain.value=state.dialogue?.64:1;
    }
    // Early scattered reflections are baked into the shared drum samples.
    // Separate short, dark comb tails keep the performance dry at the centre.
    function stone(a,send){
      const copy=a.slice();
      for(const [delay,level] of [[1075,.89],[1533,.84],[2141,.73],[2521,.68],[2973,.59]]){
        let filtered=0;
        const comb=new Float32Array(delay);
        for(let j=delay,k=0;j<a.length;j++){
          filtered+=.37*(copy[j-delay]+.52*comb[k]-filtered);
          a[j]+=filtered*send*level;comb[k]=filtered;
          if(++k===delay)k=0;
        }
      }
    }
    // A single struck skin excites separate, inharmonic membrane and shell
    // resonances. The tight drum has a narrower rim and shorter room tail.
    function drumSkin(tight) {
      return guns.design(tight?'rimDrum':'greatDrum',tight?.85:1.64,({grain,wood,a})=>{
        const root=tight?119:64, scale=tight?.61:1;
        for(const [ratio,amp,d] of [[1,.47,1.29],[1.51,.295,1.13],[1.97,.18,.82],[2.29,.092,.64],[2.79,.13,.56],[3.7,.029,.39]]){
          const f=root*ratio;
          wood(.001,d*scale,f*(1.084+.125/ratio),f,amp);
        }
        grain(0,.079,480,4520,tight?.49:.32,.0008);
        grain(.001,.29,116,1180,.73,.003);
        grain(.022,.77,67,337,.73,.032);
        wood(.002,.073,446,220,.138);
        wood(.036,.54,root*1.27,root*1.17,.076);
        grain(.002,.109,1300,6680,tight?.39:.15,.004);
        grain(.026,1.13,67,617,.75,.055);
        stone(a,.215);
      });
    }
    function sticks(){
      return guns.design('redStaves',.39,({grain,wood})=>{
        grain(0,.043,1740,7180,.48,.00035);
        grain(.005,.085,518,3790,.68,.0025);
        for(const [f,v] of [[452,.226],[676,.13],[1139,.044],[1640,.039]])wood(.001,.143,f*1.055,f,v);
      });
    }
    function lute(){
      return guns.design('zither',2.61,({grain,wood})=>{
        grain(0,.045,980,5820,.24,.0013);
        grain(.008,.19,340,1480,.155,.009);
        for(const [r,v] of [[1,.376],[2.001,.228],[3.005,.113],[4.014,.048],[5.029,.05],[7.08,.027]]){
          const f=293.665*r;
          wood(.003,2.58/r**.71,f*1.009,f,v);
          wood(.011,2.38/r**.69,f*1.007,f*.997,v*.43);
        }
        wood(.039,1.62,441.7,440.1,.039);
      });
    }
    // Three bowed strings with independent bow speed, pitch drift and rosin
    // noise. Pre-render a single D3, then articulate it differently per note.
    function bow(){
      return guns.design('bowedD',3.96,({a,bipolar,grain})=>{
        const table=new Float32Array(4096);
        const partials=[.266,.24,.141,.074,.049,.078,.047,.021,.028,.016,.017,.014,.01,.012,.007];
        for(let k=0;k<partials.length;k++){
          const phase=bipolar()*3.14;
          for(let j=0;j<table.length;j++)table[j]+=Math.sin(phase+(k+1)*j*6.28318531/4096)*partials[k];
        }
        const vibrato=new Float32Array(4096);
        for(let j=0;j<4096;j++)vibrato[j]=Math.sin(j*6.28318531/4096);
        for(let i=-1;i<=1;i++){
          let pos=4096*(1+bipolar()),v=pos*2,drift=0;
          const rate=146.832*4096/24000*(1+.0037*i);
          for(let j=0;j<a.length;j++){
            drift+=.00047*(bipolar()-drift);
            v+=.796+i*.077;
            pos+=rate*(1+.0031*vibrato[v&4095]+drift*.098);
            a[j]+=table[pos&4095]*(.4+.083*vibrato[(.174*v)&4095]);
          }
        }
        for(let j=0;j<4;j++)grain(j*.88,1.27,840,3960,.033,.14,1.7);
      });
    }
    function horizon(){
      return guns.design('rampart',3.12,({grain,wood})=>{
        grain(.004,.28,220,1490,.84,.007);
        grain(.011,1.23,52,583,1.34,.022);
        for(const at of [.11,.232,.24,.31,.509,.55]){
          grain(at,.098,160,1700,.54,.005);
          grain(at,.47,85,461,.78,.033);
        }
        wood(.033,.81,91,48,.228);
        for(const [at,v] of [[.17,.84],[.32,.69],[.53,.72],[.89,.47],[1.16,.37]]){
          grain(at,1.8,40,270,v,.09);
          grain(at+.03,1.04,194,779,v*.26,.046);
        }
      });
    }
    function note(clip,at,rate,gain,x,attack=0,duration=0){
      if(gain<.001)return;
      for(let j=releases.length-1;j>=0;j--)if(releases[j]<=ac.currentTime)releases.splice(j,1);
      if(releases.length>=(x===0?21:19))return;
      const input=ac.createBufferSource(), amp=ac.createGain();
      input.buffer=clip;input.playbackRate.value=rate;
      let feed=input.connect(amp);
      if(x&&ac.createStereoPanner){
        const pan=ac.createStereoPanner();pan.pan.value=x;feed=feed.connect(pan);
      }
      feed.connect(level);
      releases.push(at+Math.min(duration||Infinity,clip.duration/rate));
      if(duration){
        const offset=rand()*.65;
        const d=Math.min(duration,(clip.duration-offset)/rate-.018);
        amp.gain.setValueAtTime(0,at);
        amp.gain.linearRampToValueAtTime(gain,at+Math.min(attack,d*.38));
        amp.gain.linearRampToValueAtTime(.78*gain,at+d*.58);
        amp.gain.linearRampToValueAtTime(0,at+d);
        input.start(at,offset);input.stop(at+d+.01);
      }else{amp.gain.value=gain;input.start(at)}
    }
    function advanceBeat(){if(++step%8===0)bar++}
    function draw(t,d,scene,charge,stealth){
      const i=step%8, c=scene.chapter, p=bar%16;
      const act=scene.taken?3:c>=10?2:c>=4?1:0;
      // Shift the counter-voice once per phrase, leaving a few bare bars on
      // a long walk. A patrol heard through a wall immediately lifts the rest.
      const line=lines[(act+Math.floor(bar/16))%4];
      const root=roots[act][p%8], tone=line[p];
      const opening=!scene.index&&bar<2, fast=heat>.52;
      const space=stealth||(!fast && (p%6===4 || p%6===5));
      const rest=heat<.18 && t-quietAt>13 && bar%7>=4;
      if(rest){advanceBeat();return}
      const lead=opening || (fast||charge) && p%8<2;
      const phrase=calls[opening?0:((bar/8|0)+c+(scene.taken?2:0))%4];
      const cue=phrase[(p%2)*8+i];
      const velocity=.92+.16*rand(), at=t+.014*rand();
      const bowNote=(n,v,span,x,attack=.11)=>note(bow(),at,pitch[n]/146.832,v*velocity,x,attack,span*d);
      const pluck=(n,v,x)=>note(lute(),at,pitch[n]/293.665,v*velocity,x);
      if(i===0){
        if(!space||p%2===0)bowNote(root,.046+.088*heat,8.6,-.17,.43);
        if(opening||fast||charge)bowNote(root+5,.022+.056*heat,5.4,.21,.29);
        if(!lead&&(p%4===0 || fast&&p%2===0)&&tone>=0)pluck(tone,.063+.04*heat,-.33);
      }
      if(!space && (fast||opening) && (i===0||i===3||i===6||charge&&i===5)){
        const up=i===3||charge&&i===6;
        bowNote(root+(up?5:0),(.073+.069*heat)*(i===6?.7:1),1.25,up?.23:-.27,.036);
      }
      if(lead&&cue){
        const [n,len]=cue;
        bowNote(n,.084+.025*heat,len,.233,.079);
        pluck(n,.099,-.35);
      }else if(!space&&!lead&&tone>0){
        if(i===2 && (p%4===1||opening))bowNote(tone,.067+.012*heat,5.9,.16,.27);
        if(i===5&&line[p+1]>0&&(p%4===0||!fast&&p%3===2))pluck(line[p+1],.055,.36);
        if(i===7&&p%4===1&&fast)pluck(tone,.041,.19);
      }
      if(!space && (opening||charge||heat>.72) && (i===2||i===6||i===1&&p%2)){
        note(sticks(),at+.45*d,.81+rand()*.31,.075*heat,i===1?-.51:.51);
        if(heat>.65)note(bow(),at+d*.47,pitch[root+5]/146.832,.084,-.28,.024,d*.58);
      }
      const pattern=drumLines[charge?4+p%2:(p+c)%4];
      if(!space && (fast || heat>.22&&(i===0||i===4) || i===0&&p%4===0)){
        const accent=pattern[i],tight=i!==0 && i!==4 && !(charge&&i===3);
        if(accent>0){
          const v=(.042+heat*.175)*accent*velocity;
          note(drumSkin(tight),at,.934+.116*rand(),v,tight?pans[(i+bar)%4]:-.056);
          if(i===0 && fast && p%2===0)note(drumSkin(true),at+.023,.951,v*.57,-.36);
          if(i===7&&fast&&p%2===1)note(drumSkin(true),at+d*.47,1.1,v*.85,-.25);
        }
      }
      advanceBeat();
    }
    function duck(t,span=.128){
      if(level)duckTo=Math.max(duckTo,t+span);
    }
    function update(dt,scene){
      if(!ac||muted||ended||ac.state!=='running')return;
      const now=ac.currentTime;
      if(!bus||scene.chapter!==last?.chapter||now-lastTime>2.2)start(now,scene);
      const charge=scene.mode==='gallop',stealth=scene.mode==='slip'&&!scene.combat;
      const danger=range(scene.danger||0,0,1), near=range((64-scene.dist)/48,0,1)||0;
      const push=scene.mode==='push'||scene.mode==='raid'||scene.mode==='hold'||scene.mode==='hunt';
      const target=scene.combat?Math.min(1,.79+.21*danger):stealth?.02:
        !scene.index&&now-since<8.8?.58:charge?.54+.29*near:push?.13+.37*near+.19*danger:.045+.29*danger;
      const seconds=range(dt,0,.25);
      heat+=(target-heat)*(1-Math.exp(-seconds*(target>heat?3.9:.63)));
      tempo+=((charge?99:stealth?60:scene.ride?82:73)+heat*52-tempo)*(1-Math.exp(-seconds*1.94));
      const low=scene.hp<36;
      const focus=(scene.listening?.12:scene.dialogue?.68:1)*(low?.71:1)*(now<duckTo?.58:1);
      if(!last||focus!==last.focus)level.gain.setTargetAtTime(focus,now,now<duckTo?.012:.16);
      if(heat>.22||scene.combat)quietAt=now;
      // Two rising clacks belong to a live threat. No false warnings on the
      // drum grid, and no retrigger every frame while still in the same volley.
      if(danger>.94&&!warning&&now>=warnAt){
        note(sticks(),now+.005,1.28,.23,0);
        note(sticks(),now+.098,1.62,.316,0);
        warnAt=now+2.6;
      }
      warning=danger>.94;
      if(scene.combat&&!urgent&&now-since>1.3){
        urgent=true;
        // Enter on an accented pickup, never wait for a quiet bar to finish.
        note(drumSkin(true),now+.009,.977,.084,-.33);
        note(drumSkin(true),now+.098,1.056,.117,.25);
        nextBeat=now+.207;step=0;bar+=1;
      }else if(!scene.combat&&heat<.61)urgent=false;
      if(now>=distant){
        if(!scene.combat&&!stealth){
          const x=rand()>.5?.66:-.66, v=scene.index===0?.28:charge?.22:.142;
          note(horizon(),now+.03,.8+rand()*.19,v,x);
          if(rand()>.45)note(horizon(),now+.39+rand()*.49,1.28,v*.53,-x*.52);
        }
        distant=now+(scene.combat?4:charge?7:13)+rand()*13;
      }
      if(nextBeat<now)nextBeat=now+.006;
      const time=30/tempo;
      while(nextBeat<now+.121){draw(nextBeat,time,scene,charge,stealth);nextBeat+=time}
      lastTime=now;
      if(!last)last={chapter:scene.chapter};
      last.focus=focus;
    }
    return {update,duck,reset};
  }


  // Short, dry reports and garden reflections are reusable PCM, not loops.
  // Only the spatial controls and timing need to run for each shot. Keep
  // these voices separate so the score can never steal the trigger sound.
  function makeGunRoom() {
    const hz=24000, cache=new Map(), active=new Set();
    const decay=(n,d)=>Math.exp(-n/(d*hz));
    let loading=null,previousVolley=-1;
    const interruptLoad=new Set(['wrap','swing','block','ready','reload','shot','pistol','win','lose','coda','signal','cancelReload']);
    function prime(){
      // Build the most common report when the story bus opens. Other
      // banks are much cheaper once this generator is hot.
      report(false,0);reflection(false,'lane');handling(0,false);
    }
    // Every report and echo a first volley may ask for, one per step.
    function* rehearse(){
      for(const short of [false,true]){
        for(let n=0;n<3;n++){report(short,n);yield}
        for(const space of ['lane','open','water']){reflection(short,space);yield}
      }
    }
    function reset(){
      cache.clear(); active.clear(); loading=null;previousVolley=-1;
    }
    function cancel(rec,t){
      if(!rec || !active.delete(rec))return;
      rec.amp.gain.setTargetAtTime(.00001,t,.003);
      rec.source.stop(t+.023);
      if(rec===loading)loading=null;
    }
    // The random streams below are local. Rendering a texture cannot change
    // the campaign random stream or alter the placement of opponents.
    function design(key,seconds,draw){
      if(cache.has(key))return cache.get(key);
      const clip=ac.createBuffer(1,Math.ceil(hz*seconds),hz), a=clip.getChannelData(0);
      let seed=0x1f34;
      for(const c of key)seed=Math.imul(seed^c.charCodeAt(0),16777619);
      const bipolar=()=>((seed=Math.imul(1664525,seed)+1013904223|0)/2147483648);
      function grain(at,duration,lo,hi,amp,attack=.001,expiry=6){
        const first=Math.round(hz*at), n=Math.min(a.length-first,Math.ceil(hz*duration));
        const u=1-Math.exp(-6.283*hi/hz),v=1-Math.exp(-6.283*lo/hz);
        const fall=decay(expiry,duration),rise=decay(2,attack);
        let high=0,low=0,fade=1,amount=amp;
        for(let j=0;j<n;j++){
          high+=u*(bipolar()-high);low+=v*(high-low);
          a[first+j]+=(high-low)*amount*(1-fade);
          fade*=rise;amount*=fall;
        }
      }
      function wood(at,duration,initial,final,amp){
        const first=Math.round(hz*at), n=Math.min(a.length-first,Math.ceil(hz*duration));
        const fall=decay(6,duration), bend=decay(14,duration), rise=decay(1,.00081);
        let phase=0,df=initial-final,fade=1;
        for(let j=0;j<n;j++){
          phase+=6.283*(final+df)/hz;
          a[first+j]+=Math.sin(phase)*amp*(1-fade);
          df*=bend;amp*=fall;fade*=rise;
        }
      }
      function tick(at,ratio,amp){
        grain(at,.023,720,5870,.39*amp,.00017);
        grain(at+.001,.041,189,1700,.29*amp);
        wood(at,.062,728*ratio,678*ratio,.071*amp);
        wood(at+.0008,.091,1970*ratio,1903*ratio,.028*amp);
        wood(at+.001,.069,2987*ratio,2951*ratio,.019*amp);
      }
      draw({a,grain,wood,tick,bipolar});
      // Remove the DC component and round only the loudest impulses.
      let dc=0;
      for(let i=0;i<a.length;i++){
        dc+=.008*(a[i]-dc);
        const x=a[i]-dc;
        a[i]=(Math.abs(x)<.64?x:Math.sign(x)*(.64+.26*Math.tanh((Math.abs(x)-.64)/.26)))*
              Math.min(1,(a.length-1-i)/170);
      }
      cache.set(key,clip);return clip;
    }
    // One intake and a slower flutter on the outbreath. The door takes
    // off the highs. Keep the same sound under the line about Zaohong.
    function horseBreath(t,x,muffled,k){
      const clip=design('鼻息',1.785,({grain,bipolar,a})=>{
        grain(0,.55,159,1672,.69,.09,.22);
        grain(.094,.423,621,3395,.26,.216,.37);
        grain(.485,1.3,91,833,1.23,.064,.81);
        grain(.574,.98,493,2235,.53,.152,.95);
        let fold=0,throat=0,air=0,change=0;
        for(let j=0;j<a.length;j++){
          const age=j/hz,u=range((age-.48)/1.305,0,1);
          change+=.003*(bipolar()-change);
          fold+=6.283*(23-13*u+change*42)/hz;
          throat+=6.283*(112-32*u+Math.sin(fold)*3.6+change*19)/hz;
          const draw=age<.49?Math.sin(age/.49*Math.PI)**1.76:0;
          const puff=Math.sin(Math.PI*u**.66)**1.43;
          const mouth=Math.sin(fold)+.28*Math.sin(fold*2-.51);
          const strength=Math.min(1,u*5.32);
          const flutter=.87+strength*(.393*mouth+.14*Math.sin(fold*2.94));
          air+=.058*(a[j]-air);
          const rumble=.047*Math.sin(throat)+.062*Math.sin(2*throat+.3)+.042*Math.sin(3*throat);
          a[j]=a[j]*.78*draw+((a[j]+.41*air)*flutter+rumble*(.41+mouth*.48))*puff
        }
      });
      playBuffer(clip,t,muffled?.371:.398,x,k*(muffled?.952:1),muffled?986:2492)
    }
    // Cross-fade short swaths of rubbing wood as the hand advances.
    // Let the last one die quickly so a stop mid-stroke is audible.
    function gateSlide(t,x,k){
      const clip=design('闩木',.453,({grain,a,bipolar})=>{
        grain(0,.45,143,786,.871,.06,.67);
        grain(.021,.36,682,2752,.388,.094,.83);
        let v=0,angle=0;
        for(let j=0;j<a.length;j++){
          const u=j/a.length;
          v+=.007*(bipolar()-v);
          angle+=6.283*(173+v*233+28*Math.sin(u*7))/hz;
          const stick=.76+range(v*3.31,-.41,.7);
          a[j]=(a[j]+.044*Math.sin(angle)+.031*Math.sin(angle*2.013))*stick*Math.sin(Math.PI*u)**1.36
        }
      });
      playBuffer(clip,t,.352,x,k*(1.14-.664*Math.abs(x)),2151,-.09)
    }
    // Tumbling links on stone, the timber giving under a shoulder and
    // the shorter scrape of iron being pulled through the firing slit.
    function gateSound(name,t,x,k){
      const strain=name==='woodStrain',short=name==='chainCatch',rods=name==='ramrods';
      const clip=design(name,strain?1.04:short?.81:rods?.69:1.848,({grain,wood,bipolar})=>{
        if(strain){
          wood(.018,.37,145,56,.23);grain(.013,.41,90,682,.68,.021);
          let at=.078;
          // Stick and slip under the load. Pitch changes with friction.
          for(let j=0;j<57;j++){
            at+=.006+.016*(.5+.5*Math.cos(j*.116))*(1+.21*bipolar());
            const v=.44+.25*bipolar(),hz=164+23*bipolar()+31*Math.sin(j*.152);
            wood(at,.052,hz*1.53,hz,v*.16);
            grain(at,.052,210,1018,.39*v,.0016);
            grain(at,.022,573,3646,.23*v)
          }
          return
        }
        if(short){
          wood(0,.652,139,47,.473);grain(0,.39,78,824,.85);grain(.07,.288,392,1845,.261)
        }else{
          grain(0,rods?.37:1.39,rods?962:129,rods?6180:1457,.368,.061,3.2);
          if(!rods)grain(.336,1.28,612,2239,.327,.14,3.32)
        }
        const times=short?[0,.034,.084,.178,.312,.351]:rods?[0,.013,.07,.111,.116,.16,.193,.261,.28,.328,.377,.425]:
          [0,.074,.204,.275,.401,.524,.552,.624,.716,.809,.886,1.032,1.105,1.132,1.198,1.218,1.3,1.452];
        for(const at of times){
          const w=.55+.34*bipolar(),ratio=(rods?1.616:1)+.104*bipolar();
          grain(at,.026,671,8685,.692*w,.00033);
          grain(at+.003,.076,363,3679,.537*w);
          grain(at+.011,.148,1592,6249,.39*w,.0067);
          if(!rods)wood(at+.002,.067,297,152,.24*w);
          for(const [freq,gain] of [[1367,.125],[2651,.213],[3332,.19],[4287,.15],[5319,.078]]){
            const pitch=freq*ratio*(1+.035*bipolar());
            wood(at+.002,.131+.071*bipolar(),pitch*1.009,pitch,w*gain);
            wood(at+.012,.059,pitch*.951,pitch*.929,w*gain*.46)
          }
        }
      });
      playBuffer(clip,t,short?.518:strain?.48:rods?.277:.314,x,k,0,0,true)
    }
    function report(short,variant){
      return design((short?'pistol':'long')+variant,short?.44:.71,({grain,wood,tick})=>{
        tick(0,short?1.21:.91,.84);
        const t=.0044;
        // Sudden flint crack, slower pressure front, then tumbling smoke.
        grain(t,short?.052:.074,1700,7120,short?.94:.77,.00015,8);
        grain(t+.0003,short?.091:.129,680,3250,1.12,.00024,6.8);
        grain(t+.0008,short?.168:.218,175,1380,1.88,.00073);
        grain(t+.005,short?.209:.396,60,416,2.47,.004);
        wood(t+.0007,short?.11:.144,short?447:319,short?138:84,.346);
        wood(t+.004,short?.17:.265,short?189:136,short?76:54,short?.206:.349);
        grain(t+.019,short?.264:.452,79,241,2.07,.011,5.5);
        grain(t+.041,short?.33:.61,171,1230,.36,.029);
        grain(t+.093,short?.244:.44,44,302,.54,.022);
      });
    }
    function reflection(short,space){
      const key='wall'+space+Number(short);
      if(cache.has(key))return cache.get(key);
      const lake=space==='water', lane=space==='lane';
      const delays=lane?[.026,.043,.081,.097,.141,.202,.274]:
                  lake?[.088,.176,.245,.314,.491]:[.055,.104,.172,.273,.375];
      const spread=lane?.035:lake?.097:.075;
      const clip=ac.createBuffer(2,Math.ceil((short?.94:1.37)*hz),hz);
      const input=report(short,1).getChannelData(0);
      for(let side=0;side<2;side++){
        const out=clip.getChannelData(side);
        // Unequal opposing walls, then many scattered reflections. No
        // feedback loop: a room always falls quiet even after heavy fire.
        for(let i=0;i<delays.length+28;i++){
          const scatter=i>=delays.length, opposite=(side+i)%2;
          const delay=scatter?spread*(1.32+.198*(i-delays.length))+.008*Math.sin(i*3.7+side*2)
                             :delays[i]+opposite*.0019;
          const first=Math.floor(hz*delay), n=Math.min(out.length-first,input.length);
          const gain=(scatter?.06:opposite?.146:.31)*(lane?1:lake?.63:.73)*
                     Math.exp(-delay*(short?7.1:4.6));
          const air=(scatter?.16:.49)/(1+8*delay);
          let muffled=0;
          for(let j=0;j<n;j++){
            muffled+=air*(input[j]-muffled);
            out[first+j]+=muffled*gain;
          }
        }
        // Tree lines and the far bank break the last reflections up into
        // softer air. A new seed for each side keeps mono playback intact.
        const bed=design(key+side,clip.duration,({grain})=>{
          const at=lake?.176:lane?.071:.14;
          const span=short?.71:1.16, hot=short?.54:1;
          const wet=hot*(lake?.68:lane?.93:.83);
          grain(at,span,66,327,wet*.889,.126,5.4);
          grain(at+.051,span,176,1180,wet*.285,.157,5.8);
          grain(at+.119,span*.78,75,493,wet*.375,.083,6.6);
          grain(at+.19,span*.71,112,838,wet*.205,.078,6.2);
          grain(at+.23,span*.60,74,279,wet*.272,.09,5.8);
        }).getChannelData(0);
        for(let i=0;i<out.length;i++)out[i]+=bed[i];
        cache.delete(key+side);
      }
      cache.set(key,clip);return clip;
    }
    // Each gesture is cued by the simulation. Never stretch a single
    // recording over pauses, changes of stance or the first slow shot.
    function handling(stage,capped){
      const key=['paper-and-powder','lead','ramrod',capped?'cap':'primer'][stage];
      return design(key,[.92,.66,.84,.64][stage],({grain,tick,wood})=>{
        if(stage===0){
          grain(0,.127,415,3764,.38,.006);
          grain(.067,.171,910,5330,.25,.018);
          for(let i=0;i<19;i++){
            const at=.15+.032*i+.009*Math.sin(i*7.9);
            grain(at,.114,1440,6140,.106+.045*Math.sin(i*2.2),.003,3.4)
          }
        }else if(stage===1){
          grain(.001,.209,131,1140,.25,.023);
          wood(.16,.091,687,295,.157);tick(.164,.76,.95);
          grain(.203,.29,207,1690,.31,.028);
          wood(.376,.151,331,171,.091)
        }else if(stage===2){
          tick(.001,1.19,.64);grain(.017,.59,104,943,.49,.065,3.2);
          grain(.11,.46,674,3510,.18,.102,2.7);
          wood(.48,.232,275,92,.31);tick(.488,.72,.85);
          grain(.55,.251,117,982,.29,.028)
        }else if(capped){
          tick(.03,1.47,.68);grain(.079,.179,1114,3330,.17,.017);
          tick(.214,1.19,.98);tick(.293,1.62,.73);wood(.302,.117,611,274,.13)
        }else{
          grain(.012,.248,1440,4680,.2,.034,3.4);
          grain(.19,.249,999,3231,.13,.027);
          tick(.333,.82,.73);grain(.347,.211,312,1183,.25,.014)
        }
      })
    }
    function cue(key){
      return design(key,.69,({grain,wood,tick,bipolar})=>{
        switch(key){
          case 'wrap':
            grain(.001,.369,183,1365,.41,.015);grain(.091,.23,871,3793,.21,.018);break;
          case 'empty':
            tick(0,.76,.87);tick(.023,.94,.7);wood(.002,.067,340,291,.053);break;
          case 'ready':
            grain(0,.115,90,1170,.22);tick(.002,.85,.63);tick(.049,1.16,.61);break;
          case 'pass':
            grain(0,.061,1667,6000,.49,.00037);
            grain(.004,.141,533,2548,.531,.011);
            grain(.009,.281,217,974,.613,.039);
            grain(.037,.248,139,2163,.38,.047);
            grain(.039,.279,59,450,.814,.061);
            wood(.007,.176,2321,611,.071);
            wood(.019,.172,1182,302,.061);break;
          case 'hit':case 'down':
            grain(0,.14,190,1330,.75,.0017);
            wood(.001,.136,345,122,.155);
            grain(.009,.068,1238,4907,.234);
            // A tiny metallic tick in the sight plane reads even while
            // the physical impact is masked by the gunshot's low end.
            tick(.026,1.42,.792);
            wood(.026,.13,2556,2093,.068);
            wood(.027,.147,2969,2849,.03);
            if(key==='down'){
              wood(.045,.286,219,79,.228);tick(.072,.89,.81);
              grain(.059,.193,303,2100,.291,.005);
              wood(.078,.204,1178,1071,.062);
              wood(.078,.28,1741,1714,.049);
            }
            break;
          case 'splinter':
            // Sharp splitting grain, followed by the dull thump of
            // a solid wood post. No shower of ringing stone chips.
            grain(0,.057,978,6074,.77);grain(.004,.14,168,1450,.5);
            wood(.002,.184,311,182,.45);wood(.007,.127,673,583,.16);
            for(let i=0;i<4;i++)grain(.039+i*.023,.023,1304,5156,.127/(i+1));
            break;
          case 'stone':
            grain(0,.104,671,4691,.504);wood(.006,.19,2112,663,.052);
            grain(.018,.226,249,1100,.394);
            for(let i=0;i<7;i++)tick(.064+.034*i+bipolar()*.012,1.57+.41*bipolar(),.334/(1+i*.43));
            break;
          case 'hurt':
            grain(0,.194,134,1055,.935);grain(.006,.396,52,445,1.45,.014);
            wood(.002,.347,153,48,.365);wood(.21,.337,114,54,.191);
            grain(.225,.28,165,487,.62,.023);
            break;
        }
      });
    }
    function playBuffer(clip,t,level,x,rate=1,low=0,move=0,important=false){
      if(active.size>=20){
        if(!important)return;
        const oldest=[...active].find(s=>!s.important);
        if(!oldest)return;
        cancel(oldest,ac.currentTime);
      }
      const source=ac.createBufferSource(), amp=ac.createGain();
      source.buffer=clip; source.playbackRate.value=rate; amp.gain.value=level;
      const rec={source,amp,important};active.add(rec);
      source.onended=()=>{
        active.delete(rec);
        if(loading===rec)loading=null;
      };
      let feed=source;
      if(low>0){
        const b=ac.createBiquadFilter();b.type='lowpass';b.frequency.value=low;b.Q.value=-2;
        feed=feed.connect(b);
      }
      if(!direction&&(x||move)&&ac.createStereoPanner){
        const p=ac.createStereoPanner();
        p.pan.setValueAtTime(range(x,-1,1),t);
        if(move)p.pan.linearRampToValueAtTime(range(x+move,-1,1),t+.095);
        feed=feed.connect(p);
      }
      feed.connect(amp).connect(direction||mix);source.start(t);
      return rec;
    }
    let variation=0;
    function play(name,t,x,k,info){
      const enemy=name==='enemy', short=name==='pistol'||info.weapon==='pistol';
      const d=Number.isFinite(info.distance)?range(info.distance,0,120):enemy?20:11;
      if(loading&&interruptLoad.has(name))cancel(loading,t);
      switch(name){
        case 'horseBreath':case 'beyondDoor':
          horseBreath(t,x,name==='beyondDoor',k);break;
        case 'gateSlide':gateSlide(t,x,k);break;
        case 'gateStop':{
          const clip=design(name,.625,({grain,tick,wood})=>{
            wood(0,.38,187,123,.58);wood(.004,.241,278,265,.172);
            grain(0,.21,85,907,.914,.003);grain(.002,.07,739,3718,.591);
            tick(.002,.77,.48);tick(.089,.42,.581);
            wood(.093,.24,501,464,.121);grain(.087,.14,67,588,.555,.005)
          });
          playBuffer(clip,t,.35,x,k,3654);break
        }
        case 'following':{
          const tread=design(name,.44,({grain,wood})=>{
            grain(.01,.19,153,755,.46,.004);wood(.013,.18,153,81,.198);
            grain(.063,.166,503,2370,.36,.003);
            wood(.098,.22,197,114,.226);grain(.091,.183,94,451,.46,.005)
          });
          const near=1-range(info.back||0,0,1);
          playBuffer(tread,t,.16+.33*near,x,k,521+near*838);break
        }
        case 'chainDrag':case 'woodStrain':case 'chainCatch':case 'ramrods':
          gateSound(name,t,x,k);break;
        case 'lid':{
          const clink=design(name,.482,({grain,wood})=>{
            grain(.001,.063,508,5291,.42,.0021);grain(.059,.07,933,5970,.173,.003);
            wood(.002,.078,304,187,.243);
            for(const [f,v] of [[1041,.143],[1967,.192],[3083,.142],[5146,.092]]){
              wood(.002,.218,f*1.005,f,v);wood(.063,.261,f*1.027,f*1.021,v*.437)
            }
          });
          playBuffer(clink,t,.259,x,k);break
        }
        case 'slap':{
          // The palm hits once. Short room reflections, off to the left.
          const palm=design(name,.579,({grain,wood})=>{
            for(const [delay,level] of [[.001,1],[.069,.177],[.093,.117],[.168,.058]]){
              grain(delay,.049,710,8985,.97*level,.0003);
              grain(delay+.004,.102,384,2664,.873*level,.0015);
              grain(delay+.01,.19,322,1446,.391*level,.009);
              wood(delay,.072,422,168,.486*level);
              wood(delay+.002,.092,212,117,.34*level)
            }
          });
          playBuffer(palm,t,.717,x,k,0,.32,true);break
        }
        case 'porcelain':{
          // A broken foot-ring drags on the tiles. A dull scrape comes
          // before the rim hits, then two successively shorter wobbles.
          const glaze=design(name,.91,({grain,wood,bipolar})=>{
            grain(.001,.25,383,4359,.39,.043,3.85);
            grain(.045,.2,204,1372,.68,.086,3);
            for(let j=0;j<12;j++){
              const at=.024+j*.013+.003*bipolar();
              grain(at,.046,884,6018,.17+.072*bipolar(),.0018)
            }
            for(const [at,v,scale] of [[.132,1,1],[.158,.39,1.23],[.298,.53,1],[.393,.264,1],[.441,.136,1.13]]){
              grain(at,.052,287,7318,.77*v,.0004);grain(at+.003,.086,224,991,.61*v);
              wood(at,.116,339,216,.171*v);
              for(const [pitch,gain,d] of [[1151,.091,.24],[2399,.191,.354],[3236,.117,.239],[5150,.075,.156],[6409,.058,.125]]){
                const hz=pitch*scale;
                wood(at,d,hz*1.008,hz,gain*v)
              }
            }
          });
          playBuffer(glaze,t,.47,x,k,0,-.041*x,true);break
        }
        case 'ratchet':{
          const lock=design(name,.275,({grain,tick,wood})=>{
            grain(.001,.141,311,3795,.46,.003);
            wood(.02,.204,225,164,.379);wood(.021,.156,357,343,.158);
            tick(.051,.658,.496)
          });
          playBuffer(lock,t,.328,x,k);break
        }
        case 'sluice':case 'outflow':{
          const gate=name==='sluice';
          const rush=design(name,4.94,({grain,tick,wood,bipolar})=>{
            if(gate){
              grain(.014,.274,188,2513,.92,.003);
              wood(0,.43,185,81,.73);wood(.004,.316,133,104,.368);
              tick(.016,.563,.792);tick(.093,.697,.842);tick(.231,.512,.37)
            }else{
              grain(.021,.318,296,2567,.927,.002);
              wood(.021,.82,631,582,.321);wood(.027,1.14,1363,1357,.179);
              // Don't let the nearby gun completely mask the last hiss.
              grain(.541,1.8,1766,7314,.51,.129,4);
              grain(1.31,1.95,815,6712,.36,.292,4)
            }
            // A broad rush in the trough, then little pockets of air
            // breaking at the lip as the pressure drops.
            grain(.144,4.15,42,876,.59,.218,3.6);
            for(let i=0;i<18;i++){
              const u=i/18,t=.255+u*3.41,v=(1-u*u)*(.736+.223*bipolar());
              grain(t,.921,73+u*481,2321+717*bipolar(),.69*v,.114,3.9);
              grain(t+.156,.461,832,4729,.376*v,.043,3.3)
            }
            for(let j=0;j<221;j++){
              const at=.413+3.979*(1+bipolar())*.5,vol=(1-.196*at)*(.49+.29*bipolar());
              const p=423+214*(1+bipolar())**2;
              wood(at,.038+.013*bipolar(),p,p*1.617,.149*vol);
              grain(at+.009,.215,544,3910,.426*vol,.007)
            }
          });
          playBuffer(rush,t,gate?.394:.536,x,k,0,gate?-.22:.14);break
        }
        case 'wick':case 'breakLamp':{
          const fall=name==='breakLamp';
          const lamp=design(name,1.13,({grain,tick,wood})=>{
            if(fall){
              grain(.014,.22,335,4237,.72,.003);
              for(const [at,level] of [[.528,1],[.693,.61],[.821,.324]]){
                wood(at,.21,211,133,.57*level);
                grain(at,.092,204,3108,.584*level,.001);
                tick(at+.018,.924,level*.52)
              }
            }else{
              grain(0,.083,425,4321,.65,.004);
              grain(.015,.368,683,6273,.317,.016);
              grain(.027,.242,128,1120,.456,.004);
              wood(.204,.124,389,204,.31);tick(.23,.87,.19)
            }
          });
          playBuffer(lamp,t,fall?.52:.334,x,k);break
        }
        case 'powder':{
          // A clay shell taps the ground, then hisses into a low rush.
          const burst=design('smokePot',2.74,({grain,tick,wood,bipolar})=>{
            grain(0,.21,281,2431,.315,.045);
            tick(.088,.72,.59);wood(.094,.185,279,146,.24);
            grain(.111,.288,53,803,.971,.006);
            grain(.132,.62,143,3221,.287,.069);
            grain(.168,1.96,82,1032,.495,.183,3.52);
            grain(.207,2.46,300,2391,.13,.33,4.1);
            for(let j=0;j<16;j++)grain(.179+j*.076,.08,261,3510,.047*(1+bipolar()))
          });
          playBuffer(burst,t,.425,x,k);break
        }
        // Beneath the bridge the low board and the short hollow reed
        // answer together. A weaker, duller return reaches the other bank.
        case 'bamboo':case 'reed':{
          const pole=design('bamboo',.56,({grain,wood})=>{
            grain(0,.035,542,5700,.67,.00019);
            grain(.002,.122,184,1522,.71,.00065);
            grain(.008,.36,62,460,.72,.009);
            for(const [f,d,v] of [[186,.32,.302],[369,.137,.157],[493,.224,.19],
                [802,.112,.123],[1281,.079,.117],[1746,.07,.081],[2682,.042,.066]]){
              wood(.0008,d,f*1.04,f,v)
            }
            grain(.043,.091,359,1688,.287,.002);
            wood(.046,.14,540,492,.084);
            grain(.079,.473,139,958,.335,.035)
          });
          const vol=name==='reed'?.089:.57-.155*Math.abs(x);
          playBuffer(pole,t,vol,x*.86,k,5290-2210*Math.abs(x),0,true);
          playBuffer(pole,t+.084,vol*.235,-x*.46,k*.993,1460);
          playBuffer(pole,t+.16,vol*.087,x*.28,k*.978,884);
          break
        }
        case 'wash':{
          const lap=design('wash',.89,({grain,wood,bipolar})=>{
            grain(0,.87,190,1190,.59,.24,3.4);
            grain(.06,.636,1516,5007,.107,.18,3.9);
            for(let i=0;i<16;i++){
              const at=.091+.45*Math.abs(bipolar()),f=660+291*bipolar();
              grain(at,.162,73,1060,.16,.014);
              wood(at,.059,f,1.92*f,.019)
            }
          });
          playBuffer(lap,t,.087+rnd()*.104,x,.71+rnd()*.44);
          break
        }
        case 'slats':{
          const fall=design(name,.91,({grain,wood,tick})=>{
            for(const [at,f,v] of [[0,218,.81],[.052,136,1],[.089,188,.8],[.134,146,.61],[.22,311,.32]]){
              grain(at,.071,218,2741,.49*v,.003);
              wood(at,.263,f*1.08,f,.57*v);wood(at,.093,2.12*f,2.08*f,.23*v);
              tick(at+.006,.72,.29*v)
            }
            wood(.184,.492,1053,1040,.11);
            grain(.21,.37,96,1712,.16,.025)
          });
          playBuffer(fall,t,.64,x,k);break
        }
        case 'setBox':{
          const load=design(name,.95,({grain,wood,tick})=>{
            for(const [at,v] of [[0,1],[.048,.78]]){
              grain(at,.109,67,563,.86*v,.002);
              wood(at,.293,109,87,.58*v);wood(at,.137,242,239,.27*v)
            }
            for(const [at,v] of [[.115,1],[.337,.53],[.576,.16]]){
              tick(at,.93,.41*v);
              wood(at,.392,1158,1157,.154*v);wood(at,.31,1649,1644,.061*v)
            }
          });
          playBuffer(load,t,.58,x,k);break
        }
        case 'hinge':case 'nippers':case 'douse':{
          const bite=design(name,.67,({grain,wood,tick,bipolar})=>{
            if(name==='douse'){
              grain(0,.195,226,1912,.76);
              grain(.016,.59,2092,7152,.42,.056);
              grain(.063,.589,121,951,.59,.082);
              for(let i=0;i<15;i++){
                const at=.03+i*.018,f=781+460*bipolar();
                wood(at,.038,f,f*1.57,.043);grain(at,.064,911,3712,.169)
              }
            }else if(name==='hinge'){
              grain(0,.22,617,5126,.37,.028);
              tick(.142,1.35,.37);
              wood(.05,.16,1314,1471,.038)
            }else{
              grain(0,.09,814,5273,.82,.001);
              grain(.008,.144,470,1633,.54,.003);
              tick(.021,.91,1.49);
              wood(.021,.27,368,351,.177);
              wood(.022,.31,1462,1459,.115);
              wood(.024,.213,2443,2437,.077);
              tick(.072,.8,.53)
            }
          });
          playBuffer(bite,t,.55,x,k);
          break
        }
        // Two edges of an iron shoe on stone. Across the lake the same
        // rhythm loses the bright ring. No echo is scheduled on the bus.
        case 'shoe':case 'shoeFar': {
          const far=name==='shoeFar';
          const clack=design(far?'otherBank':'nearBank',.46,({grain,wood,tick})=>{
             for(const [at,v] of [[0,1],[.104,.6]]){
               grain(at,.024,281,4410,1.15*v,.0003);
               grain(at+.002,.096,90,980,.96*v);
               grain(at+.003,.19,68,420,1.16*v,.006);
               wood(at+.001,.142,161,114,.44*v);
               wood(at+.002,.086,291,251,.17*v);
               wood(at+.003,.197,526,481,.11*v);
               tick(at+.003,1.29,.87*v)
             }
             grain(.108,.334,139,943,.24,.028);
             for(const at of [.143,.195,.208,.234])grain(at,.064,231,2341,.112)
          });
          playBuffer(clack,t,far?.387:.55,x,k,far?2410:0);
          break
        }
        case 'enemy':case 'shot':case 'pistol': {
          const space=info.space==='open'||info.space==='water'?info.space:'lane';
          const wet=reflection(short,space), dry=report(short,(variation++)%3);
          const start=t+(enemy?Math.min(.094,d*.0027):0);
          const air=enemy?Math.max(1000,7350/(1+.073*d)):0;
          // A simultaneous shot from the other side stays audible,
          // but don't double the level when a volley starts.
          const second=enemy&&t-previousVolley<.065;
          const level=(short?.83:1)*(enemy?(second?.487:.695)/(1+d*.035):.966);
          if(enemy)previousVolley=t;
          playBuffer(dry,start,level,x,k,air,0,!enemy);
          playBuffer(wet,start,level*(enemy?.91:.86),x*.24,k,enemy?air*.72:0);
          if(!enemy)playBuffer(wet,start+(space==='water'?.39:.23),level*.34,-x*.32,k*.81,2600);
          break;
        }
        case 'reload': {
          const clip=handling(info.stage??0,info.capped);
          loading=playBuffer(clip,t,.81,info.helper?-.29:-.14,short?1.06:1,0,0,true);
          break;
        }
        case 'wrap':loading=playBuffer(cue(name),t,.6,x,1,0,0,true);break;
        case 'cancelReload':return true;
        case 'empty':case 'ready':playBuffer(cue(name),t,.72,x||.12,k);break;
        case 'pass': {
          const side=info.above?0:x<0?-1:1;
          const strength=info.level??1;
          playBuffer(cue(name),t,.99*strength,x*.71,.845+rnd()*.271,
            strength<.76?4600:0,side*.81);
          break;
        }
        case 'hit':
          playBuffer(cue(info.down?'down':'hit'),t+.053+Math.min(.084,d*.0024),
            .982,x,k*(info.high?1.09:1),0,0,true);
          break;
        case 'splinter':
          playBuffer(cue(name),t+Math.min(.17,.034+d*.0038),.87/(1+.039*d),x,k,8480/(1+.029*d));
          break;
        case 'stone':
          playBuffer(cue(name),t+Math.min(.171,.013+d*.0039),.77/(1+.039*d),x,k,6520/(1+.065*d));
          break;
        case 'hurt':playBuffer(cue(name),t,.96,x*.69,k,0,0,true);break;
        default:return false;
      }
      return true;
    }
    return {play,reset,prime,rehearse,design};
  }

  // The battle layer shares the existing story bus and is bundled into sound.js.
  function makeBattleLayer({audio,tone,hiss,drum,string,range,reserve,endScore}) {
    let chapterIndex = 0, steps = 0, fire = null, coda = null;
    const last = new Map(), rnd = Math.random;
    const cooldown = {
      bell:1.85, gong:.48, pass:.102, pistol:.115, step:.115, swing:.115, block:.115, impact:.09,
      dodge:.175, stone:.105, flame:3.75, shot:.09, enemy:.057, hit:.062, empty:.25,
      hurt:.14, ready:.12, signal:.34, escort:.7, win:1.7, lose:1.65
    };
    function chapter(n) {
      chapterIndex=range(n|0,0,23);
    }
    function reset() {
      coda=null;
      fire=null;
      steps=0;
      last.clear();
    }
    function gong(t,x,k){
      // Thin hammered plate: sharp strike, rising rim and an offset beat.
      // The strike follows the bullet. Its body blooms behind the report.
      hiss(t,2410,.28,.114,x,1.12,.003);
      for(const [f,d,v] of [[291,4.17,.122],[296,3.37,.062],[487,2.83,.057],[605,1.25,.026],
        [792,1.58,.052],[1169,1.17,.029],[1591,.95,.024],[2207,.57,.016]]){
        tone(t,f*k*.882,f*k,d,v,x,.032,true)
      }
      tone(t+.26,284*k,297*k,2.43,.061,-x*.3,.064,true)
    }
    function bell(t,x,amp=1) {
      // Slow beating between the two lowest modes, then the short bronze overtones.
      for(const [hz,time,level] of [[174.61,6.1,.078],[175.35,5.2,.041],[258.8,5.4,.052],
        [357.3,3.5,.034],[432.2,2.65,.022],[650,1.8,.019],[935.7,.79,.009]]) {
        tone(t,hz*1.004,hz,time,level*amp,x,.014,true);
      }
      tone(t,124,79,.185,.086*amp,x);
      hiss(t,940,.214,.088*amp,x);
    }
    // Use one finite, reusable buffer for both the shifting roar and the sparks.
    function flames(t,x) {
      const {ac,mix}=audio();
      if (!reserve(t,5.2)) return;
      if (!fire) {
        const rate=22050;
        fire=ac.createBuffer(1,rate*6,rate);
        const d=fire.getChannelData(0);
        let low=0,air=0,spark=0,k=.97,power=0,drift=0;
        for(let j=0;j<d.length;j++) {
          if(j%1750===0) power=.56+rnd()*.43;
          drift+=(power-drift)*.001;
          const n=rnd()*2-1;
          low+=(n-low)*.032;
          air+=(n-air)*.17;
          if(rnd()<.00077){spark=.18+.36*rnd();k=.923+.07*rnd();}
          spark*=k;
          d[j]=range(drift*(low*1.35+.24*air)+spark*n,-.85,.85);
        }
      }
      const s=ac.createBufferSource(),g=ac.createGain();
      s.buffer=fire;
      s.playbackRate.value=.95+rnd()*.1;
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(.147,t+.29);
      g.gain.linearRampToValueAtTime(.186,t+2.44);
      g.gain.linearRampToValueAtTime(.125,t+3.74);
      g.gain.linearRampToValueAtTime(0,t+5.1);
      s.connect(g);
      if(x && ac.createStereoPanner) {
        const p=ac.createStereoPanner();
        p.pan.value=x;
        g.connect(p).connect(mix);
      } else g.connect(mix);
      s.start(t,rnd()*.48);
      s.stop(t+5.12);
    }

    // The elegy uses a small fixed set of oscillators. All notes use the audio
    // clock, so the score continues over a still ending and pauses with the game.
    function elegy(t) {
      if(coda) return;
      endScore();
      const {ac,mix,hall,noise}=audio();
      const bus=ac.createGain(),sources=[];
      bus.gain.value=.83;
      bus.gain.setValueAtTime(.83,t+78);
      bus.gain.linearRampToValueAtTime(0,t+84.95);
      bus.connect(mix);
      bus.connect(hall);
      const make=(pan=0,air=false)=>{
        const s=air ? ac.createBufferSource() : ac.createOscillator();
        const g=ac.createGain();
        g.gain.value=0;
        let frequency=s.frequency;
        if(air) {
          const b=ac.createBiquadFilter();
          s.buffer=noise;
          s.loop=true;
          b.type='bandpass';
          b.Q.value=1.8;
          frequency=b.frequency;
          s.connect(b).connect(g);
        } else s.connect(g);
        if(pan && ac.createStereoPanner) {
          const p=ac.createStereoPanner();
          p.pan.value=pan;
          g.connect(p).connect(bus);
        } else g.connect(bus);
        s.start(t);
        s.stop(t+85);
        sources.push(s);
        return {s,f:frequency,a:g.gain};
      };
      const sound=(v,at,f,d,level,attack=.04,sustain=.32,bend=1)=>{
        const z=t+at;
        v.f.setValueAtTime(f*bend,z);
        v.f.exponentialRampToValueAtTime(f,z+Math.min(.17,d*.31));
        v.a.setValueAtTime(0,z);
        v.a.linearRampToValueAtTime(level,z+attack);
        v.a.exponentialRampToValueAtTime(level*sustain,z+d*.66);
        v.a.exponentialRampToValueAtTime(.000015,z+d);
      };
      const reed=make(.12),reed2=make(.115),wind=make(.14,true);
      const root=make(-.12),fifth=make(.19);
      const plucks=[[-.35,-.31,-.32],[.31,.36,.32]].map(bank=>bank.map(x=>make(x)));
      const vib=ac.createOscillator(),depth=ac.createGain();
      vib.frequency.value=4.43;
      depth.gain.value=5.8;
      vib.connect(depth);
      for(const v of [reed,reed2]) depth.connect(v.s.detune);
      vib.start(t);
      vib.stop(t+85);
      sources.push(vib);
      // D yu pentatonic. The lower voice first follows the bells alone.
      const pitch=[110,130.81,146.83,174.61,196,220,261.63,293.66,349.23,392,440,523.25,587.33];
      const bars=[
        [2,[]],[2,[[.4,7,2.24],[2.88,5,.84]]],
        [1,[[.08,6,1.52],[1.87,5,.82],[2.81,4,1.04]]],
        [0,[[.18,5,2.9]]],[2,[[.07,4,1.34],[1.54,3,.76],[2.53,2,1.29]]],
        [2,[]],[3,[[.21,7,1.41],[1.73,8,.73],[2.67,9,1.02]]],
        [4,[[.1,10,2.45],[2.79,9,.97]]],
        [1,[[.17,8,1.02],[1.25,7,1.37],[2.85,6,.86]]],
        [2,[[.11,7,3.19]]],[0,[[.43,5,1.61],[2.47,7,1.22]]],
        [3,[[.08,8,.79],[.99,9,.84],[2.04,10,1.84]]],
        [4,[[.05,12,1.81],[2.08,11,.79],[3,10,.89]]],
        [1,[[.08,9,1.45],[1.82,8,.61],[2.63,7,1.32]]],
        [2,[[.12,6,.99],[1.23,5,1.99]]],[2,[]],
        [2,[[.19,7,2.49],[2.96,5,.76]]],[1,[[.11,6,1.32],[1.57,5,.88],[2.65,4,1.12]]],
        [0,[[.03,5,1.52],[1.94,3,1.57]]],[2,[[.31,2,4.46]]]
      ];
      for(let j=0;j<bars.length;j++){
        const [bass,melody]=bars[j],start=j*4;
        const level=j<6?.78:j<10?.89:j<15?1:j<19?.73:.57;
        sound(root,start,pitch[bass],j===19?7.6:3.96,.032*level,.52,.77,.997);
        sound(fifth,start+.19,pitch[bass]*1.502,j===19?6.4:3.71,.015*level,.53,.61);
        for(const [u,m,d] of melody){
          const f=pitch[m],z=start+u,attack=Math.min(d*.21,.23);
          sound(reed,z,f,d,.048*level,attack,.73,.972);
          sound(reed2,z+.012,f*2.002,d*.88,.0085*level,attack,.41,.981);
          sound(wind,z,f*3.1,d*.96,.024*level,attack*.6,.32,.85);
        }
        for(let k=0;k<2;k++) {
          if(k && (j%3===1 || j>=17)) continue;
          const z=start+(k?2.42:.16),f=pitch[bass+(k?5:2)],bank=plucks[k];
          sound(bank[0],z,f,2.65,.053*level,.009,.023,1.014);
          sound(bank[1],z,f*2.003,1.5,.027*level,.006,.035,1.011);
          sound(bank[2],z,f*3.017,.71,.011*level,.005,.029);
        }
      }
      bell(t+.047,-.24,.74);
      const bronze=make(-.23),rim=make(-.2);
      for(const [at,amp] of [[19.9,.021],[39.91,.017],[59.88,.031],[79.24,.024]]) {
        sound(bronze,at,174.61,5.5,amp,.032,.054,1.005);
        sound(rim,at,258.8,4.55,amp*.59,.014,.037);
      }
      coda={bus,sources};
      root.s.onended=()=>{bus.disconnect();if(coda?.bus===bus)coda=null;};
    }
    function interrupt(t) {
      if(!coda) return;
      const {bus,sources}=coda;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0,t,.016);
      for(const s of sources) s.stop(t+.09);
      coda=null;
    }
    function play(name,t,x,k,info) {
      if(name==='coda'){guns.play(name,t,x,k,info);elegy(t);return true;}
      if(name==='signal' && coda){interrupt(t);last.delete('signal');}
      if(coda && name!=='flame' && name!=='beyondDoor')return true;
      const interval=cooldown[name],slot=name==='enemy'&&x<0?'enemyLeft':name;
      if(interval && t-(last.get(slot)??-12)<interval)return true;
      if(interval)last.set(slot,t);
      if(guns.play(name,t,x,k,info))return true;
      switch(name) {
        case 'horn':fieldCall(t,x,k,info.back);break;
        case 'eastBell':
          // Two distant strikes are a reply, independent of the close bell's cooldown.
          for(const d of [.08,.96]){
            for(const [hz,decay,gain] of [[246,2.1,.042],[247.4,1.88,.019],[372,1.45,.022],[512,1.32,.017],[666,.72,.011]]){
              tone(t+d,hz*1.003,hz,decay,gain,x,.023,true)
            }
            hiss(t+d,770,.114,.018,x);
          }
          break;
        case 'bell':bell(t+(info.windup||0),x,info.crack?.77:1.39);
          if(info.crack){hiss(t+(info.windup||0),1630,.42,.116,x);tone(t+(info.windup||0),544,480,.54,.063,x)}
          break;
        case 'gong':gong(t+.124,x,k);break;
        case 'tooth':
          tone(t,990,538,.082,.044,x,.001);tone(t+.12,732,423,.054,.032,x,.001);
          hiss(t+.31,1460,.34,.028,x);break;
        case 'castChip':
          hiss(t,1130,.093,.051,x-.26);
          hiss(t+.04,1934,.116,.043,x+.11);break;
        case 'waterChip': {
          const g=1/(1+info.d*.026),h=(1+info.hops*.07)*k;
          if(info.bounce){
            hiss(t,3160*h,.085,.131*g,x);
            tone(t,485*h,177*h,.064,.09*g,x,.002);
            tone(t+.023,619*h,1004*h,.041,.053*g,x,.003);
          }else{
            tone(t,382,107,.185,.124*g,x,.006);
            tone(t+.045,328,630,.106,.075*g,x,.003);
          }
          hiss(t+.01,1390,info.bounce?.145:.255,.088*g,x);
          break;
        }
        case 'oar':
          hiss(t,730,.66,.114,x,.54,.062);
          hiss(t+.094,1770,.43,.037,x*.82,.62,.035);
          tone(t+.022,224,66,.31,.068,x);
          tone(t+.14,107,68,.37,.024,-.35*x);
          hiss(t+.37,763,.52,.047,x*.79,1.14,.09);break;
        case 'step': {
          const side=range(x+(steps++%2?.1:-.1),-1,1);
          tone(t,142*k,82*k,.101,.049,side,.006);
          hiss(t+.008,662*k,.092,.083,side);
          hiss(t+.036,1513*k,.118,.039,side,1.35,.009);
          break;
        }
        case 'swing':
          hiss(t,538,.18,.175,x-.24,.85,.068);
          hiss(t+.041,1418*k,.216,.121,x+.19,1.15,.054);
          hiss(t+.084,707,.184,.127,x+.31,.71,.035);
          break;
        case 'block':
          hiss(t,2130,.099,.22,x,.75,.001);
          tone(t,508*k,471*k,.146,.084,x);
          for(const [r,v] of [[915,.052],[1373,.028],[2181,.018],[3083,.008]])tone(t+.006,r*k*1.018,r*k,.56,v,x,.002,true);
          break;
        case 'impact':
          tone(t,238*k,114*k,.15,.13,x);
          tone(t+.013,469*k,282*k,.077,.067,x);
          hiss(t,790,.19,.279,x,.6);
          hiss(t+.046,241,.22,.17,x);
          break;
        case 'dodge':
          hiss(t,373,.286,.265,x-.35,.85,.056);
          hiss(t+.091,956,.32,.169,x+.32,1.2,.068);
          tone(t+.176,145*k,72,.186,.066,x);
          hiss(t+.194,462,.151,.146,x);
          break;
        case 'flame':flames(t,x);break;
        default:return false;
      }
      return true;
    }
    const pitch=[146.83,174.61,196,220,261.63,293.66,349.23,392,440];
    const themes=[
      [5,3,4,2,1,2,0,3,5,6,7,4,3,2,0,-1],
      [3,4,5,-1,7,6,5,3,4,2,3,-1,1,2,0,-1],
      [5,7,6,8,5,3,4,-1,5,8,7,6,3,4,5,-1],
      [5,4,3,1,2,-1,0,3,1,2,0,-1,4,3,2,0]
    ];
    function score(pulse,t,s) {
      const part=chapterIndex/6|0, sub=chapterIndex%6, slot=pulse%8;
      const bar=(Math.floor(pulse/8)+sub*3)%16;
      const pitchAt=b=>pitch[themes[part][b%16]];
      const key=[1,.943874,1.122462,1,.890899,1.059463][sub];
      const f=pitchAt(bar);
      if(!slot) {
        drum(t,.032+.066*s+(part===3?.012:0),-.09);
        if(f)string(t+.08,f*key,.027+.009*s,-.28);
        if(bar%4===0) {
          tone(t,146.83*key,146.83*key,3.4,.029,0,.33,true);
          tone(t,220*key,220.4*key,3.2,.015,.21,.46,true);
          hiss(t,623,1.54,.031,.2,2,.48);
        }
      }
      if(slot===4 && (part!==1 || s>.2 || bar%2))drum(t,.021+.061*s,.12,true);
      if(slot===3 && bar%2 && pitchAt(bar-1))string(t,pitchAt(bar-1)*2*key,.015,.31);
      if(part===1 && slot===2 && bar%2===0 && f)tone(t,f*1.98*key,f*2*key,1.85,.016,.22,.32,true);
      if(part===2 && slot===6 && f && bar%3===0)string(t,f*1.5*key,.016,.26);
      if(s>.15 && (slot===2 || slot===5 || slot===7))drum(t,.055*s,slot===7?-.25:.21,slot!==2);
      if(s>.65 && bar%2 && slot===7)drum(t+.142,.041*s,.27,true);
      return 30/([77,69,81,75][part]+sub*1.6+26*s);
    }
    return {play,score,chapter,reset};
  }
}
