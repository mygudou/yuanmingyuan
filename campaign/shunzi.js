// 顺子近景。保留人物本身的皮肤、毛发、眨眼、嘴型和视线解算。
// const face = shootShun(T, man) 仅绑定一次。每帧在 man.pose 后调用 face(time, beat, look)。
// beat 为受掌程度（0 到 1），look 为视线高低（-1 到 1）。不改变身体、头部和镜头的朝向。
function shootShun(T,man){
  const head=man.head,data=head.userData;
  if(data.shunPortrait)return data.shunPortrait;
  const skin=head.children.find(o=>o.geometry?.getAttribute('carved'));
  if(!skin)return ()=>{};
  const brow=head.children.find(o=>o.name==='发丝 · 睫毛与眉毛');
  const eyes=head.children.find(o=>!o.name&&o.morphTargetInfluences?.length===1);
  const mouth=head.children.find(o=>o.userData.rim);
  const {sin,cos,abs,floor,min,max,PI}=Math;
  const clamp=x=>max(0,min(1,x));
  const smooth=(x,a=0,b=1)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
  const state=new T.Vector4(),muscle=new T.Vector4();
  let watch=null;
  function adapt(o,id,edit){
    if(!o)return;
    const origin=o.material,compile=origin.onBeforeCompile,key=origin.customProgramCacheKey(),m=o.material=origin.clone();
    m.customProgramCacheKey=()=>key+'-shun-'+id;
    m.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      shader.uniforms.shunState={value:state};shader.uniforms.shunMuscle={value:muscle};
      shader.vertexShader='uniform vec4 shunMuscle;\n'+shader.vertexShader;
      shader.fragmentShader='uniform vec4 shunState;\n'+shader.fragmentShader;
      edit(shader)
    };
    m.needsUpdate=true
  }
  // 面部和眉毛用同一组毫米坐标。唇缘与原有齿列共用角色的张口权重。
  function flex(shader){
    shader.vertexShader=shader.vertexShader.replace('#include <morphtarget_vertex>',`
      #include <morphtarget_vertex>
      vec3 sp=position*1000.;
      float sf=smoothstep(63.,87.,sp.z);
      float sb=sf*(1.-smoothstep(3.2,10.4,abs(sp.y-35.)))*(1.-smoothstep(17.,41.,abs(sp.x)));
      float sl=sf*exp(-pow(abs(sp.y+58.)*.14,2.))*(1.-smoothstep(12.,24.,abs(sp.x)));
      float sc=sf*exp(-pow(abs(sp.y+46.)*.069,2.))*smoothstep(3.,21.,-sp.x)*(1.-smoothstep(26.,36.,-sp.x));
      float sn=sf*exp(-pow(abs(sp.y+23.)*.22,2.)-pow(abs(abs(sp.x)-11.)*.157,2.));
      transformed.x-=sign(sp.x)*.00256*sb*shunMuscle.x;
      transformed.y+=.00324*sb*shunMuscle.x*(1.-sign(sp.x)*.169);
      transformed.y+=.00134*sl*shunMuscle.y-.00128*sc*shunMuscle.z;
      transformed.x+=sign(sp.x)*.00056*sn*shunMuscle.w;
    `)
  }
  adapt(brow,'brow',flex);adapt(mouth,'mouth',flex);
  adapt(skin,'skin',shader=>{
    flex(shader);
    shader.fragmentShader=shader.fragmentShader
      .replace('jaw*(1.-isF)*','jaw*.035*(1.-isF)*')
      .replace('stache*(.107*','stache*.11*(.107*')
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        // 掌根在颧骨外侧留下分散淤红。以原面部表面贴合，随肌肉和原肤色变化。
        vec2 scp=fp.xy-vec2(-44.,-9.);
        scp.y+=.387*scp.x;
        float sfw=smoothstep(47.,84.,fp.z);
        float snr=n2d(vec2(fp.x*.311+fp.z*.12,fp.y*.38));
        float scb=exp(-dot(scp*vec2(.043,.073),scp*vec2(.043,.073)));
        float strk=.31+.29*sin(.612*scp.y+.79*snr)+.071*cos(scp.y*1.33+.041*scp.x);
        float flushShun=shunState.x*sfw*scb*(.518+.49*strk+.194*snr);
        float heatShun=exp(-dot((scp-vec2(-2.,5.))*vec2(.084,.152),(scp-vec2(-2.,5.))*vec2(.084,.152)));
        diffuseColor.rgb*=vec3(1.)+vec3(.133,-.356,-.284)*flushShun;
        diffuseColor.r+=.014*heatShun*flushShun;
        vec2 eyelidShun=vec2((abs(fp.x)-30.6)*.072,(fp.y-18.)*.125);
        float wetShun=exp(-dot(eyelidShun,eyelidShun))*sfw*shunState.y;
        diffuseColor.rgb*=vec3(1.)+vec3(.184,-.112,-.103)*wetShun;
        diffuseColor.rgb*=1.+.048*sfw*(1.-smoothstep(24.,46.,fp.y));
        roughnessFactor-=.074*wetShun+.065*flushShun+.018*sfw;
      `)
      .replace('#include <opaque_fragment>',`
        // 细小的泪膜高光留在眼角，不影响睫毛和眉毛的明暗。
        float sdx=abs(fp.x)-30.;
        float sdy=fp.y-12.9-.012*sdx*sdx;
        float aaShun=length(fwidth(fp.xy));
        float poolShun=exp(-pow(abs(sdx)*.105,2.))*(1.-smoothstep(.018,.23+.21*aaShun,abs(sdy)));
        outgoingLight+=vec3(.149,.14,.121)*poolShun*shunState.y*(.74+.26*sin(fp.x*1.41))*smoothstep(79.,87.,fp.z)*(1.-smoothstep(.74,1.84,aaShun));
        #include <opaque_fragment>
      `)
  });
  adapt(eyes,'eyes',shader=>{
    watch=shader.uniforms.watch?.value;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float lampShun=1.-smoothstep(.199,.774+.248*edgeF,length(p-vec2(-1.46*sign(gaze.z),-.382)));
      float bounceShun=1.-smoothstep(.056,.387+.21*edgeF,length(p-vec2(1.04*sign(gaze.z),-1.002)));
      float irisShun=(1.-seal)*(1.-smoothstep(.47,1.24,edgeF));
      outgoingLight+=vec3(1.,.93,.819)*(1.286*lampShun+.491*bounceShun)*irisShun;
      outgoingLight+=vec3(.19,.173,.153)*sheen*shunState.y;
      #include <opaque_fragment>
    `)
  });
  // 眼球先注视再短促移焦。呼吸、吞咽、闪躲与眨眼各有自己的节奏。
  function animate(time=0,beat=0,look=0){
    const t=time,h=clamp(beat),l=min(1,max(-1,look)),down=max(0,-l),up=max(0,l);
    const phase=t*2.22+.28*sin(t*1.72)+.24*h;
    const inhale=.5+.5*sin(phase-.233*sin(phase)),quiver=.71*sin(t*29.7)+.29*sin(t*19.74+.39);
    const pause=sin(t*.951+.49),swallow=Math.pow(max(0,cos(2.29*t+.87)),24);
    const nervous=.284+.381*h+.257*up+.068*pause;
    const saccade=t*1.048+.396,step=floor(saccade),snap=smooth(saccade-step,.02,.114);
    const drift=(1-snap)*sin(step*1.77)+snap*sin((step+1)*1.77);
    function blinkAt(center){
      const f=t-center;return smooth(f,-.053,.007)*(1-smooth(f,.039,.147))
    }
    const n=floor((t+1.47)/3.461);
    const blink=max(blinkAt(n*3.461+.88+.387*sin(n*2.244)),blinkAt(n*3.461-.892+.221*cos(n*1.87))*.58*h);
    const wince=h*(1-h)*4;
    const tense=(.263+.312*up+.329*h+.187*wince+.06*pause);
    const lid=max(blink,wince*.843,.055+.355*down+.124*h-.06*up+.034*sin(3.43*t));
    const part=max(.0,(.045+.134*inhale+.215*up+.068*h+.084*h*quiver)*(1-.884*swallow)-.142*wince);
    const smile=-.187-.358*h-.131*down+.068*sin(4.97*t)+.062*up-.156*wince;
    const arch=.043+.792*up+.212*down+.26*inhale-.153*h+.196*pause;
    state.set(h,.34+.467*h+.146*up,0,0);
    muscle.set(tense,quiver*(.09+.31*h+.14*up)+.16*swallow,h*(.72+.17*pause),inhale);
    data.say?.(part,.071+.047*h,t,nervous,.051);
    skin.morphTargetInfluences[3]=smile;skin.morphTargetInfluences[4]=arch;
    if(mouth)mouth.morphTargetInfluences[2]=smile;
    if(brow)brow.morphTargetInfluences[1]=arch;
    data.cheekRaise=.031*h;
    data.blink?.(clamp(lid));
    data.glance?.(t,true,-.038+.021*drift);
    if(watch){
      watch.x=-.26+.48*drift+.09*sin(t*16.72)+.262*h;
      watch.y=-.39+l*1.917+.098*sin(t*4.08)+.167*drift;
      watch.z=.108+.099*up
    }
  }
  data.shunPortrait=animate;return animate
}
