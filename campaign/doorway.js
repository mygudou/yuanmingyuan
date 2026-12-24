// The great gate has three openings in a row. Its centre stays open.
// Push a specific leaf from either side. There is no key or chapter flag.
function makeGardenLeaves(nav,palace){
  const leaves=nav.mainLeaves||[],motion=new Map();
  const hall=palace.active?.find(m=>m.row[5]==='大宫门');
  const {abs,cos,sin,min,max,hypot}=Math,wide=1.643;
  let building,joints=[],hand;
  function paint(q){
    const joint=joints[q.id];if(!joint)return;
    joint.rotation.y=q.angle;joint.updateMatrix()
  }
  function bind(){
    if(hall?.visual===building)return;
    building=hall?.visual;joints=[];
    if(!building)return;
    building.traverse(o=>{
      if(o.userData.leafId!=null)joints[o.userData.leafId]=o
    });
    for(const q of leaves)paint(q)
  }
  function pose(q,r){
    q.angle=r;q.c=cos(r);q.s=sin(r);
    q.x=q.hinge-q.side*q.w*q.c;
    q.z=q.origin+q.side*q.w*q.s;
    paint(q)
  }
  function restore(word){
    motion.clear();hand=null;bind();
    for(const q of leaves){
      const mark=word?.[q.id];
      pose(q,(mark==='n'?-1:mark==='s'?1:0)*q.side*wide)
    }
  }
  function near(p,yaw){
    if(abs(p.x-669)>6.4||abs(p.z-1212)>2.38||abs(p.y-.64)>.54)return;
    const face=cos(yaw);
    let best=2.11,choice;
    for(const q of leaves){
      if(q.angle||motion.has(q))continue;
      const dz=p.z-q.origin;
      if(dz*face<.28||abs(face)<.4)continue;
      const at=p.x+sin(yaw)*dz/face;
      // A little latitude for a thumb at the two adjacent bronze rings.
      const gap=abs(at-q.x);
      if(gap>q.w+.33||hypot(p.x-q.x,dz)>1.92)continue;
      const rank=gap+.18*abs(p.x-q.x);
      if(rank<best){best=rank;choice=q}
    }
    return choice
  }
  function push(q,p,quiet,word){
    const dir=p.z>q.origin?-1:1;
    const old=(word||'----').split('');
    old[q.id]=dir<0?'n':'s';
    motion.set(q,{end:wide*dir*q.side,span:quiet?1.61:.79,age:quiet?-.184:-.113});
    hand={q,dir,quiet,age:0,span:quiet?1.04:.583,job:'gate'};
    return old.join('')
  }
  // Actors keep their own footing. A leaf stops against a person or
  // a horse and clears the rest of its arc only when there is room.
  function crossing(q,p,r,angle){
    if(!p||abs(p.x-q.hinge)>2.4||abs(p.z-q.origin)>2.4)return false;
    const dx=p.x-q.hinge,dz=p.z-q.origin,c=cos(angle),s=sin(angle);
    return abs(dx*c-dz*s+q.side*q.w)<q.w+r&&abs(dx*s+dz*c)<q.d+r
  }
  function tick(dt,p,horse,men){
    bind();
    if(hand&&(hand.age+=dt)>=hand.span)hand=null;
    if(!motion.size)return;
    for(const [q,m] of motion){
      let remaining=dt;
      while(remaining>0){
        const step=min(remaining,.024),t=max(0,min(1,(m.age+step)/m.span));
        const a=m.end*t*t*(3-2*t);
        if(crossing(q,p,.33,a)||crossing(q,horse,.61,a)||
            men.some(e=>e.hp&&crossing(q,e,.38,a)))break;
        pose(q,a);
        m.age+=step;remaining-=step;
        if(t===1){motion.delete(q);break}
      }
    }
  }
  // At the end of the sweep the player is often leaning against the
  // hinge. Slide a shoulder along the jamb only if a forward step
  // actually failed. Never steer someone into a door they didn't open.
  function slide(p,heading,len,move){
    if(abs(p.z-1212)>2.26||abs(p.x-669)>6||abs(cos(heading))<.87)return false;
    for(const q of leaves){
      if(abs(q.angle)<1.54)continue;
      const offset=q.hinge-q.side*q.w-p.x;
      if(abs(offset)>1.02||abs(offset)<.2)continue;
      const dx=offset>0?len:-len;
      if(move(p.x+.8*dx,p.z-(cos(heading)>0?.6:-.6)*len)||move(p.x+dx,p.z))return true
    }
    return false
  }
  function reach(p,cam){
    if(!hand)return null;
    const {q,dir,quiet,age,span}=hand,t=age/span;
    const a=-q.side*(2*q.w-.236),b=-dir*(quiet?.291:.224);
    hand.grip??=cam.position.clone();
    hand.grip.set(q.hinge+q.c*a+q.s*b,quiet?1.999:2.135,q.origin-q.s*a+q.c*b);
    if(hypot(p.x-hand.grip.x,p.z-hand.grip.z)>2.3){hand=null;return null}
    const fade=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
    hand.weight=fade(t/.27)*(1-fade((t-.57)/.43));
    hand.open=quiet?.35+.65*fade((t-.41)/.29):1;
    hand.camera=cam;
    return hand
  }
  return {near,restore,push,tick,slide,reach,get pushing(){return !!hand}}
}
