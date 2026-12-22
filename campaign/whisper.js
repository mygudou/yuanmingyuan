// A close source, not a room echo. The air stays audible while searching.
// Its side, brightness and level move with the player's ear. Only this
// short scene owns the four mono buffers, including on return to the menu.
function makeGardenWhisper(ac,noise,mix){
  const breath=ac.createBufferSource(),shape=ac.createBiquadFilter(),air=ac.createGain();
  const filter=ac.createBiquadFilter(),out=ac.createGain(),position=ac.createStereoPanner?.();
  breath.buffer=noise;breath.loop=true;
  shape.type='bandpass';shape.Q.value=.91;shape.frequency.value=762;
  air.gain.value=0;out.gain.value=1;filter.type='lowpass';filter.frequency.value=1320;
  breath.connect(shape).connect(air).connect(filter);
  filter.connect(out);
  if(position)out.connect(position).connect(mix);
  else out.connect(mix);
  breath.start(ac.currentTime);
  const clips=[];
  let next=gardenWhisper(0),current=null;
  function build(){
    if(!next)return;
    const {done,value}=next.next();
    if(!done)return;
    const b=ac.createBuffer(1,value.length,24000);
    b.getChannelData(0).set(value);
    clips.push(b);next=clips.length===4?null:gardenWhisper(clips.length)
  }
  function letGo(t){
    if(!current)return;
    current.amp.gain.setTargetAtTime(0,t,.014);
    current.line.stop(t+.083);current=null
  }
  function update(m){
    const t=ac.currentTime;
    // Build a few ms of a vowel per frame while the hand is rising.
    build();
    const side=m.drift,close=m.near,q=m.audible;
    const wave=.5+.5*Math.cos(m.time*3.53+Math.sin(2.11*m.time));
    if(position)position.pan.setTargetAtTime(side*.92,t,.047);
    filter.frequency.setTargetAtTime(1050+6560*q,t,.06);
    shape.frequency.setTargetAtTime(503+221*wave+184*close,t,.072);
    air.gain.setTargetAtTime((.0064+wave*wave*.027)*(.61+.71*close+q*.37)*(m.speaking?.37:m.loose?.09:1),t,.048);
    if(!m.speaking||current?.index!==m.fragment)letGo(t);
    if(!m.speaking)return;
    if(!current){
      while(clips.length<=m.fragment&&next)build();
      const line=ac.createBufferSource(),amp=ac.createGain();
      line.buffer=clips[m.fragment];amp.gain.value=0;
      line.connect(amp).connect(filter);line.start(t,Math.max(0,m.utter-.024));
      current={line,amp,index:m.fragment}
    }
    current.amp.gain.setTargetAtTime([.194,.161,.159,.244][m.fragment]*(.19+.81*q),t,.022)
  }
  function end(){
    const t=ac.currentTime;
    letGo(t);out.gain.setTargetAtTime(0,t,.012);
    breath.stop(t+.09);breath.onended=()=>out.disconnect()
  }
  return {update,end}
}
// Four breaths, sketched at 24 kHz. Vowels follow moving resonances,
// consonants use unvoiced air. No recorded speech or external samples.
function* gardenWhisper(number){
 const {PI,cos,sin,exp,sqrt}=Math,rate=24000;
 // F1, F2, F3, relative strength of the second and third resonances.
 const throat={
   m:[236,1142,2213,.114,.067],o:[516,899,2520,.64,.23],w:[339,774,2450,.36,.12],
   i:[295,2310,3045,.52,.3],s:[390,1650,2090,.49,.36],e:[503,2072,2700,.81,.39],
   a:[820,1320,2650,.71,.29],ng:[269,1480,2460,.32,.09],l:[388,1191,2590,.41,.27],
   u:[317,772,2240,.49,.21],uh:[485,1475,2520,.56,.21]
 };
 // Time, mouth, pitch, voicing, aspiration, sibilance.
 const air=[
   [[0,'m',157,0,0],[39,'m',171,.71,.069],[126,'m',181,.71,.14],[159,'w',171,.62,.14],[241,'o',139,.8,.18],
    [297,'o',138,.82,.26],[384,'o',111,.42,.29],[411,'o',99,.09,.057],
    [451,'i',145,.05,.093],[514,'i',169,.95,.16],[662,'i',123,.51,.28],[691,'i',106,0,.008],
    [753,'w',133,0,0],[757,'w',163,.17,.81,.25],[775,'w',164,.6,.15],[863,'o',171,.84,.19],
    [942,'o',170,.71,.26],[1114,'o',156,.25,.27],[1314,'o',117,0,0]],
   [[0,'s',168,0,0,0],[69,'s',162,0,.07,.63],[176,'s',166,.09,.16,.7],[231,'s',175,.74,.21,.17],
    [316,'s',138,.62,.244],[398,'s',104,.22,.19],[435,'w',112,.08,.02],
    [531,'w',157,.49,.16],[582,'e',169,.76,.25],[651,'e',138,.76,.31],[761,'i',104,.37,.23],
    [919,'i',99,0,.008]],
   [[0,'i',151,0,0],[38,'i',160,0,.1,-.37],[104,'i',168,0,.12,-.72],[174,'i',168,.2,.11,-.39],
    [215,'i',173,.67,.2],[334,'i',165,.46,.17],[416,'i',135,.1,.14],
    [481,'i',113,.49,.25],[566,'a',110,.76,.29],[674,'a',153,.75,.15],[728,'ng',162,.63,.11],[806,'ng',161,.56,.15],
    [840,'ng',166,.06,.012],[865,'l',133,.19,.042],[927,'l',125,.6,.11],
    [977,'o',109,.85,.16],[1041,'o',125,.72,.21],[1231,'w',163,.53,.18],[1393,'w',146,0,0]],
   [[0,'w',135,0,0],[21,'w',144,0,0],[23,'w',144,0,1.22,.22],[38,'w',144,0,.524],[90,'a',137,0,.491],[115,'a',139,.15,.36],[154,'a',112,.75,.31],
    [220,'a',93,.69,.27],[323,'o',103,.45,.19],[403,'w',119,.06,.04],
    [432,'s',168,0,.04],[444,'s',168,0,0],[449,'s',171,0,.18,1.24],[471,'s',171,0,.091,.75],[531,'s',173,0,.096,.54],
    [599,'u',162,.53,.24,.07],[707,'u',157,.66,.22],[759,'u',143,.19,.045],
    [801,'l',122,.24,.061],[842,'l',112,.49,.125],[892,'a',111,.86,.24],[1010,'a',138,.72,.17],[1096,'i',159,.47,.11],
    [1142,'i',135,.01,0],[1183,'uh',121,0,0],[1188,'uh',121,.05,.82,-.41],[1199,'uh',119,.35,.144],[1251,'uh',114,.42,.121],
    [1387,'uh',94,.08,.093],[1588,'uh',76,0,0]]
 ][number];
 function pole(width){
   const r=exp(-PI*width/rate);
   let x=0,z=0;
   return (p,f)=>{
     const a=2*PI*f/rate,v=p*sqrt(1-r*r)*sin(a)+2*r*cos(a)*x-r*r*z;
     z=x;x=v;return v
   }
 }
 const chest=pole(419),nose=pole(558),first=pole(128),second=pole(176),third=pole(229),fourth=pole(259),tongue=pole(1007),teeth=pole(1300);
 let lip=0,seed=295327+number*13,phase=0,rough=0,ripple=0,peak=.01;
 const data=new Float32Array(air[air.length-1][0]*24);
 let k=0;
 for(let i=0;i<data.length;i++){
   if(i&&i%3072===0)yield;
   const t=i/24;
   while(t>air[k+1][0])k++;
   const a=air[k],b=air[k+1],u=(t-a[0])/(b[0]-a[0]),v=u*u*(3-2*u);
   const h=throat[a[1]],j=throat[b[1]];
   const lerp=(s,e)=>s+(e-s)*v;
   const r=(seed=Math.imul(1664525,seed)+1013904223|0)/2147483648;
   rough=.994*rough+.088*r;ripple=.962*ripple+.202*r;
   phase+=lerp(a[2],b[2])*(1+.026*rough+.014*sin(t*.038))/rate;
   if(phase>=1)phase--;
   const throatPulse=phase<.57?sin(phase*PI/.57):phase<.77?-2.85*sin((phase-.57)*PI/.2):0;
   const voiced=lerp(a[3],b[3])*(.019+.007*rough)*throatPulse;
   const src=voiced+r*(lerp(a[4],b[4])+.156*lerp(a[3],b[3]))*(1+.23*ripple);
   const q=1.068+.013*rough+.00076*(lerp(a[2],b[2])-134);
   const f1=q*lerp(h[0],j[0]),f2=q*lerp(h[1],j[1]),f3=1.032*lerp(h[2],j[2]);
   const tone=first(src,f1)-lerp(h[3],j[3])*.89*second(src,f2)+lerp(h[4],j[4])*.66*third(src,f3)-.073*fourth(src,3705);
   const f=lerp(a[5]||0,b[5]||0);
   const s=f>0?tongue(r,2730):teeth(r,5110);
   // A closed lip, the tongue separating from the gum, then the first air.
   lip+=.38*(tone-lip);
   const airFlow=.078*(1+.31*sin(t*.024))*(chest(r,581)+.74*nose(r,1181));
   data[i]=lip+airFlow*Math.min(1,i/2300,(data.length-1-i)/2800)+Math.abs(f)*(s*.225+r*.051);
   peak=Math.max(peak,Math.abs(data[i]))
 }
 for(let i=0;i<data.length;i++)data[i]=.69*Math.tanh(data[i]*1.35/peak);
 return data
}
