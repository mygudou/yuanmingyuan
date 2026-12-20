// Story-only signal path. No changes to the garden's own music or sound settings.
function makeStorySound() {
  let ac, mix, noise, hall, muted = false, ended = false;
  let pulse = 0, next = 0, stress = 0, foot = 0, lastFoot = -1;
  const rnd = Math.random, range = (v,l,h) => Math.max(l,Math.min(h,v));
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
        if(ac.createWaveShaper) {
          // Leave the ordinary mix alone. Only soften coincident transient peaks.
          const guard=ac.createWaveShaper(), shape=new Float32Array(1025);
          for(let i=0;i<shape.length;i++){
            const x=i/512-1,a=Math.abs(x);
            shape[i]=a<.68 ? x : Math.sign(x)*(.68+.23*Math.tanh((a-.68)/.23));
          }
          guard.curve=shape;
          mix.connect(comp).connect(guard).connect(ac.destination);
        } else mix.connect(comp).connect(ac.destination);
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
  function stop() {
    if (!ac) return;
    const old = ac;
    live.length=0;
    fieldMusic.reset();battle.reset();
    guns.reset();
    // A short fade removes the click if a cannon tail is still sounding.
    if (old.state === 'running') {
      mix.gain.setTargetAtTime(0,old.currentTime,.006);
      setTimeout(()=>old.close().catch(()=>{}),55);
    } else if (old.state !== 'closed') old.close().catch(()=>{});
    ac = mix = hall = noise = null;
    muted = false;
  }

  // Each voice is finite. The browser can release all its nodes at source stop.
  function voice(t,dur,level,x=0,attack=.003,wet=false) {
    const g = ac.createGain(), a = g.gain;
    a.setValueAtTime(0,t);
    a.linearRampToValueAtTime(level,t+attack);
    a.exponentialRampToValueAtTime(.00003,t+dur);
    let out = g;
    if (x && ac.createStereoPanner) {
      out = ac.createStereoPanner();
      out.pan.value = range(x,-1,1);
      g.connect(out);
    }
    out.connect(mix);
    if (wet) out.connect(hall);
    return g;
  }
  function tone(t,f,end,d,v,x=0,attack=.003,wet=false) {
    if (!reserve(t,d)) return;
    const s = ac.createOscillator();
    s.frequency.setValueAtTime(f,t);
    if (f !== end) s.frequency.exponentialRampToValueAtTime(end,t+Math.min(d*.56,.24));
    s.connect(voice(t,d,v,x,attack,wet));
    s.start(t);
    s.stop(t+d+.01);
  }
  function hiss(t,f,d,v,x=0,q=.9,attack=.003) {
    if (!reserve(t,d)) return;
    const s = ac.createBufferSource(), b = ac.createBiquadFilter();
    s.buffer = noise;
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = q;
    s.connect(b).connect(voice(t,d,v,x,attack));
    s.start(t,rnd()*.32);
    s.stop(t+d+.01);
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
    const t = ac.currentTime, x = range(pan,-1,1), k = .95+rnd()*.1;
    if(name==='lose'||name==='win'||name==='coda')fieldMusic.reset();
    else if(name==='shot'||name==='hurt'||name==='pistol'||name==='pass')fieldMusic.duck(t);
    if (battle.play(name,t,x,k,info||{})) return;
    switch (name) {
      case 'whistle':
        tone(t,1050,1620,.18,.034,x,.018,true);
        tone(t+.145,1620,1190,.31,.031,x,.022,true);
        hiss(t,1710,.32,.009,x,2.4);break;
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
  return {unlock,play,hoof,tick,pause,stop,chapter:battle.chapter,battle:fieldMusic.update};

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
    function duck(t){
      if(level)duckTo=Math.max(duckTo,t+.128);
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
      const focus=(scene.dialogue?.68:1)*(low?.71:1)*(now<duckTo?.58:1);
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
    let loading=null, cycle=null, previousVolley=-1;
    const interruptLoad=new Set(['swing','block','ready','reload','shot','pistol','win','lose','coda','signal','cancelReload']);
    function prime(){
      // Build the most common report when the story bus opens. Other
      // banks are much cheaper once this generator is hot.
      report(false,0);reflection(false,'lane');cue('cycle');
    }
    function reset(){
      cache.clear(); active.clear(); loading=cycle=null;previousVolley=-1;
    }
    function cancel(rec,t){
      if(!rec || !active.delete(rec))return;
      rec.amp.gain.setTargetAtTime(.00001,t,.003);
      rec.source.stop(t+.023);
      if(rec===loading)loading=null;
      if(rec===cycle)cycle=null;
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
    function handling(short){
      return design(short?'caps':'packet',short?2.65:2.32,({grain,tick,wood})=>{
        const d=short?2.65:2.32, r=short?1.16:.89;
        grain(.04,.53,131,1160,.24,.09);
        tick(d*.132,r,.56);tick(d*.167,r*1.088,.69);
        grain(d*.177,.342,1468,4170,.074,.077);
        grain(d*.24,.312,718,4270,.097,.096);
        grain(d*.271,.221,202,1905,.157,.07);
        // Bursts of friction give the paper and sleeve some texture.
        for(let i=0;i<12;i++){
          const at=d*(.19+.0112*i+.004*Math.sin(i*7.9));
          grain(at,.04,1038,4150,.12+.031*Math.sin(i*2.2),.003);
        }
        if(short){
          for(let i=0;i<5;i++){
            const t=d*(.31+.071*i+.007*Math.sin(i*1.79));
            tick(t,1.07+.051*(i%2),.49);tick(t+.036,1.66,.21);
            grain(t+.008,.123,387,1955,.17,.019);
          }
        } else {
          tick(.91,1.17,.57);
          grain(.937,.424,280,1002,.366,.133);
          grain(.978,.336,734,2265,.159,.091);
          wood(1.172,.144,389,191,.088);
          tick(1.163,.83,.55);tick(1.214,1.38,.29);
          grain(1.182,.283,88,611,.397,.029);
        }
        grain(d*.59,.51,97,1084,.28,.077);
        grain(d*.625,.314,897,2884,.138,.061);
        grain(d*.66,.29,317,808,.238,.064);
        wood(d*.699,.158,328,135,.122);
        tick(d*.713,r,.796);tick(d*.765,r*1.36,.59);
        grain(d*.801,.293,427,1821,.103,.051);
        tick(d*.889,r*.917,.59);tick(d*.906,r,.37);
      });
    }
    function cue(key){
      return design(key,.69,({grain,wood,tick,bipolar})=>{
        switch(key){
          case 'cycle':
            tick(.008,.88,.69);tick(.051,1.19,.44);grain(.016,.15,101,1075,.25,.012);break;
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
        if(cycle===rec)cycle=null;
      };
      let feed=source;
      if(low>0){
        const b=ac.createBiquadFilter();b.type='lowpass';b.frequency.value=low;b.Q.value=-2;
        feed=feed.connect(b);
      }
      if((x||move)&&ac.createStereoPanner){
        const p=ac.createStereoPanner();
        p.pan.setValueAtTime(range(x,-1,1),t);
        if(move)p.pan.linearRampToValueAtTime(range(x+move,-1,1),t+.095);
        feed=feed.connect(p);
      }
      feed.connect(amp).connect(mix);source.start(t);
      return rec;
    }
    let variation=0;
    function play(name,t,x,k,info){
      const enemy=name==='enemy', short=name==='pistol'||info.weapon==='pistol';
      const d=Number.isFinite(info.distance)?range(info.distance,0,120):enemy?20:11;
      if((loading||cycle)&&interruptLoad.has(name)){
        cancel(loading,t);cancel(cycle,t);
      }
      switch(name){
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
          if(!enemy){
            const time=short?.19:.337;
            cycle=playBuffer(cue('cycle'),start+time,short?.37:.54,.14,k);
          }
          break;
        }
        case 'reload': {
          const clip=handling(short);
          const factor=Number.isFinite(info.duration)?clip.duration/range(info.duration,.54,5):1;
          loading=playBuffer(clip,t,.83,-.14,factor,0,0,true);
          break;
        }
        case 'empty':case 'ready':playBuffer(cue(name),t,.72,x||.12,k);break;
        case 'pass': {
          const side=x<0?-1:1;
          playBuffer(cue(name),t,.99,x*.71,.845+rnd()*.271,0,side*.81);
          break;
        }
        case 'hit':
          playBuffer(cue(info.down?'down':'hit'),t+.053+Math.min(.084,d*.0024),
            .982,x,k*(info.high?1.09:1),0,0,true);
          break;
        case 'stone':
          playBuffer(cue(name),t+Math.min(.171,.013+d*.0039),.77/(1+.039*d),x,k,6520/(1+.065*d));
          break;
        case 'hurt':playBuffer(cue(name),t,.96,x*.69,k,0,0,true);break;
        default:return false;
      }
      return true;
    }
    return {play,reset,prime,design};
  }

  // The battle layer shares the existing story bus and is bundled into sound.js.
  function makeBattleLayer({audio,tone,hiss,drum,string,range,reserve,endScore}) {
    let chapterIndex = 0, steps = 0, fire = null, coda = null;
    const last = new Map(), rnd = Math.random;
    const cooldown = {
      bell:1.85, pass:.102, pistol:.115, step:.115, swing:.115, block:.115, impact:.09,
      dodge:.175, stone:.105, flame:3.75, shot:.09, enemy:.057, hit:.062, empty:.25,
      hurt:.14, reload:.22, ready:.12, signal:.34, escort:.7, win:1.7, lose:1.65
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
      if(coda && name!=='flame')return true;
      const interval=cooldown[name],slot=name==='enemy'&&x<0?'enemyLeft':name;
      if(interval && t-(last.get(slot)??-12)<interval)return true;
      if(interval)last.set(slot,t);
      if(guns.play(name,t,x,k,info))return true;
      switch(name) {
        case 'horn':
          tone(t,293*k,294*k,.39,.088,x,.024,true);tone(t,588*k,587*k,.31,.029,x,.016,true);
          tone(t+.22,440*k,438*k,.32,.067,x,.013,true);break;
        case 'bell':bell(t,x);break;
        case 'oar':
          hiss(t,730,.66,.074,x,.54,.092);
          hiss(t+.094,1770,.43,.037,x*.82,.62,.035);
          tone(t+.022,224,66,.31,.044,x);break;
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
