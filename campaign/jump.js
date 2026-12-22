// Feet follow a swept ballistic trajectory. Keep the real floor separate from
// the actor's altitude: the garden has stacked walks and bridges above water.
function createGardenJump(nav,streets,sound){
  const {abs,min,max,exp,sin,cos,hypot,ceil}=Math;
  const gravity=14.5,footRadius=.4,coverRadius=.38;
  let air=false,raised=false,launch=false,base=0,vy=0,vx=0,vz=0,start=0;
  let age=0,fold=0,landAge=1,weight=0,stepOff=0;
  function reset(){
    air=raised=launch=false;
    base=vy=vx=vz=start=age=fold=weight=stepOff=0;landAge=1;
  }
  function takeoff(p,ride){
    if(air&&!stepOff||landAge<.104)return false;
    if(!raised&&!air)base=p.y;
    start=p.y;
    stepOff=0;age=0;fold=0;landAge=1;
    vy=ride?6.14:5.87;air=launch=true;
    if(ride)sound.hoof(.78);else sound.play('dodge',0);
    return true
  }
  // nav.blocked starts its solid test 29.8 cm above the supplied height,
  // allowing stairs while walking. Sweep from the sole for overhead checks.
  function blocked(x,z,h,ride){
    return nav.blocked(x,z,h-.285,footRadius,ride?2.71:2.01)
  }
  // Lowest standable surface on this level. A high wall, low roof, deep drop
  // or water remains impassable. Test the actual oriented boxes of street cover.
  function support(x,z,y,ride){
    const ground=nav.floor(x,z,base);
    if(!Number.isFinite(ground)||ground<-.61||start-ground>2.6||ground>y+.018)return;
    let top=ground;
    if(!nav.clear(x,z,ground,footRadius)){
      if(!nav.blocked(x,z,ground,footRadius,1.67))return;
      const cap=ground+1.31;
      if(blocked(x,z,cap,ride))return;
      let lo=ground,hi=cap;
      for(let i=0;i<8;i++){
        const h=(lo+hi)*.5;
        if(blocked(x,z,h,ride))lo=h;else hi=h;
      }
      top=hi+.013;
    }
    if(!streets.free(x,z,coverRadius)){
      for(const frame of streets.frames)for(const b of frame.parts){
        const a=x-b.x,c=z-b.z;
        if(abs(a)>2||abs(c)>2)continue;
        const u=max(0,abs(a*b.c-c*b.s)-b.w),v=max(0,abs(a*b.s+c*b.c)-b.d);
        if(u*u+v*v<coverRadius*coverRadius)top=max(top,b.y+b.h)
      }
    }
    if(top>y+.018||top-ground>1.325)return;
    return {ground,top}
  }
  function tick(dt){
    landAge=min(1,landAge+dt);
    stepOff=max(0,stepOff-dt);
  }
  function step(p,dt,dir,speed,ride,boundary,free){
    if(dt<=0)return;
    const x0=p.x,z0=p.z;
    const stride=air&&speed>.1?max(speed,ride?5.1:3.66):speed;
    const dx=sin(dir)*stride,dz=-cos(dir)*stride;
    if(launch||!air){
      vx=dx;vz=dz;launch=false
    }else{
      // Let go mid-air to coast, steer to change the landing point.
      const pull=1-exp(-dt*(speed>.1?5.9:2.4));
      vx+=(dx-vx)*pull;vz+=(dz-vz)*pull
    }
    const n=max(1,ceil(dt*108)),h=dt/n;
    for(let i=0;i<n;i++){
      const was=air;
      let next=p.y;
      if(air){
        age+=h;
        next+=h*(vy-.5*gravity*h);vy-=h*gravity;
        if(vy>0&&blocked(p.x,p.z,next,ride)&&!blocked(p.x,p.z,p.y,ride)){
          vy=0;next=p.y;
        }
      }else start=p.y;
      const x=p.x+h*vx,z=p.z+h*vz;
      // Re-test each component separately for sliding along posts and walls.
      function attempt(X,Z){
        if(Z<boundary||free&&!free(X,Z,next,ride,false))return false;
        const s=support(X,Z,max(next,p.y),ride);
        if(!s)return false;
        const Y=max(next,s.top);
        if(blocked(X,Z,Y,ride)&&!blocked(X,Z,s.ground,ride))return false;
        p.x=X;p.z=Z;base=s.ground;
        if(next>s.top+.001){
          if(!air){air=true;vy=0;age=0;stepOff=.096}
          p.y=next;
        }else{
          p.y=s.top;
          if(air&&vy<=0){
            weight=min(1,max(.12,-vy/5.86));
            if(weight>.28){if(ride)sound.hoof(.7+.3*weight);else sound.play('step',0)}
            landAge=0;air=false;vy=stepOff=0;
          }
        }
        raised=s.top>s.ground+.001;
        return true
      }
      if(!attempt(x,z)&&!(x!==p.x&&attempt(x,p.z))&&!(z!==p.z&&attempt(p.x,z))){
        // A collision may stop the horizontal component, never the fall.
        if(!attempt(p.x,p.z)){
          const floor=nav.floor(p.x,p.z,base);
          if(Number.isFinite(floor)&&floor>=-.61&&floor<=p.y+.02){
            p.y=max(next,floor);base=floor;
            if(p.y<=floor)reset()
          }else {p.y=base;reset()}
        }
      }
      if(was&&!air)break;
    }
    if(air){
      const t=min(1,age/.16,max(0,(vy+5.5)/3.7));
      fold=t*t*(3-2*t)
    }else fold=0;
    p.speed=min(ride?7.5:4.86,hypot(p.x-x0,p.z-z0)/dt)
  }
  return {reset,takeoff,step,tick,
    get active(){return air||raised},get air(){return air},
    get fold(){return fold},get tilt(){return fold*max(-1,min(1,vy*.265))},
    get bend(){return landAge>=.26?0:weight*sin(Math.PI*landAge/.26)*(1-landAge/.26)*1.62}
  }
}
