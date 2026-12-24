// No timer on the invitation. One whistle asks a question. The two
// replies belong to Tian, not to a key sequence the player must pass.
function makeShoreCall(T,layer,nav,streets,person,sound,remember){
 const {sin,cos,atan2,hypot,exp,max,min,PI,abs}=Math;
 const man={x:704.23,z:997.48},horse={x:703.94,z:1000.15};
 const hand=new T.Vector3(),root=new T.Group();
 root.name='前湖 · 码头东柳';layer.add(root);root.visible=false;
 const dist=p=>hypot(p.x-man.x,p.z-man.z);
 let groom,runner,bow,active=false,listen=false,kept='',greeted=false;
 let beat=0,when=0,last=-20,wave=-20,mouth=0,wrist=0,flinch=0,hi=0;
 const ease=(a,b,t)=>a+(b-a)*(1-exp(-t));
 function prepare(){
    groom=person(1843,{role:'gardener',level:1,age:52,job:'empty'});
    groom.g.name='马夫 · 田叔';root.add(groom.g);
    runner=X8A(1);runner.g.name='驮马 · 墨子';root.add(runner.g);
    bow=makeHitchRibbon(T,runner.head);
    bow.name='闸销上的红绦';bow.scale.setScalar(.79);
    bow.position.set(-.146,-.22,.274);bow.rotation.set(.07,-.21,.03);
    groom.g.position.set(man.x,nav.floor(man.x,man.z),man.z);
    runner.g.position.set(horse.x,nav.floor(horse.x,horse.z),horse.z);
    runner.g.rotation.set(0,-PI/2,0);
    groom.g.userData.storyHold=(side,arm)=>{
       const w=arm.wrist,h=arm.shoulder.y;
       if(mouth>0)w.lerp(hand.set(.072*side,h+.098,.233),mouth);
       if(side<0&&wrist>0)w.lerp(hand.set(-.285+hi*.17,h+.389-hi*.058,.236),wrist);
       if(flinch>0)w.lerp(hand.set(side*.166,h+.145,.191),flinch)
    }
 }
 function place(){
    if(!active)return;
    // The two stand on the apron to the lake side of the path.
    // Keep the walk and the ticket clear, including on horseback.
    for(const [o,w,d] of [[man,.212,.157],[horse,1.04,.37]]){
       streets.place({x:o.x,z:o.z,y:nav.floor(o.x,o.z)+.76,w,d,h:.76,s:0,c:1,walkOnly:true})
    }
 }
 function reset(id,pack,fresh){
    active=!!(pack.north&&pack.firstRide?.helped&&(id===19||id===20));
    listen=active&&id===19;
    if(!active||fresh||listen){
       root.visible=false;beat=when=mouth=wrist=flinch=0;last=wave=-20;
       greeted=pack.willow==='near'||!listen;kept=pack.willow||''
    }
    if(!listen)beat=0
 }
 function invite(p,t){
    return listen&&!kept&&!beat&&t-last>2.3&&dist(p)<86
 }
 function call(p,t){
    if(!invite(p,t))return false;
    sound.play('whistle',0,{rider:true});
    beat=1;last=t;when=t+.875+dist(p)/184;
    return true
 }
 function pan(p,yaw){return atan2(man.x-p.x,p.z-man.z)-yaw}
 function keep(code){
    if(kept)return;
    kept=code;remember({willow:code})
 }
 function pose(p,d,dt,t,duck){
    if(d>99){root.visible=false;return}
    if(!groom)prepare();
    const y=atan2(p.x-man.x,p.z-man.z);
    const from=groom.g.rotation.y;
    groom.g.rotation.y=root.visible?from+atan2(sin(y-from),cos(y-from))*(1-exp(-dt*4.6)):y;
    root.visible=true;
    flinch=ease(flinch,duck?1:0,dt*(duck?11:3.4));
    mouth=ease(mouth,(beat===2||beat===1&&t>when-.43||kept==='call'&&!greeted&&t-wave<.278)?1:0,dt*14);
    wrist=ease(wrist,!beat&&t-wave<2.1?1:0,dt*6.8);
    hi=sin((t-wave)*8.4);
    groom.pose({time:t,dt,speed:0,phase:t,look:-.073*mouth,lower:flinch*.43});
    if(d<29)bow.userData.wave(t);
    const h=runner.g.position;
    runner.pose(dt,0,t,{ride:false,rest:true,
       floor:(u,v)=>max(-.15,min(.15,nav.floor(h.x-v,h.z+u,h.y)-h.y))
    })
 }
 function tick(dt,p,yaw,t,flags,say,note){
    if(!active)return;
    const d=dist(p);
    pose(p,d,dt,t,flags.shot);
    if(!listen)return;
    if(flags.shot||flags.danger||flags.done){
       if(beat){beat=0;last=t}
       return
    }
    if(beat&&t>=when){
       const a=pan(p,yaw);
       sound.play('whistle',sin(a)*.834,{distance:d,back:-cos(a),bank:beat});
       if(beat===1){
          beat=2;when=t+.67
       }else{
          beat=0;wave=t;keep('call');
          note('东柳|水那边，回了两声短哨。')
       }
    }
    if(!beat&&!greeted&&d<13.46&&abs(p.y-groom.g.position.y)<1.5&&
       t-wave>.77&&!flags.busy&&!flags.talking&&nav.line(p.x,p.z,man.x,man.z,.168,p.y)){
       const a=pan(p,yaw);
       sound.play('snort',sin(a)*.71,{back:-cos(a)});
       say(kept?'田叔|还漏风。一听就是你。':
         '田叔|墨子，你倒比我先认出他。',2.71);
       if(!kept)keep('near');
       greeted=true;wave=t
    }
 }
 function order(t){
    if(!listen)return '';
    if(beat)return beat===1?'顺子吹了一声口哨……':'水那边应了一声……';
    return kept==='call'&&t-wave<2.87&&!greeted?'东柳又响了一声　·　是田叔！':''
 }
 return {invite,call,order,place,reset,tick,near:p=>active&&root.visible&&dist(p)<13.91,status:p=>active?{
   x:man.x,z:man.z,d:dist(p),kept,beat,listen,greeted,visible:root.visible,mouth,wrist,flinch
 }:null}
}
