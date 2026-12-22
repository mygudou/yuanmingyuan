function makeEscortFX(T,root,nav,options={}) {
  // Stone-inlaid markers follow the actual path under the horse, including bridges and stairs.
  const arrow=new T.Shape();
  arrow.moveTo(-.38,.19);arrow.lineTo(0,-.14);arrow.lineTo(.38,.19);arrow.lineTo(.38,.03);arrow.lineTo(0,-.33);arrow.lineTo(-.38,.03);arrow.closePath();
  const geometry=new T.ShapeGeometry(arrow);geometry.rotateX(Math.PI/2);
  const trail=Array.from({length:15},()=>{
    const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0xffdc88,transparent:true,opacity:.62,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false}));
    root.add(m);return m;
  });
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d'),gr=ctx.createRadialGradient(128,128,1,128,128,120);
  gr.addColorStop(0,'#fff9');gr.addColorStop(.38,'#fff5');gr.addColorStop(.79,'#fff1');gr.addColorStop(1,'#fff0');ctx.fillStyle=gr;ctx.fillRect(0,0,256,256);
  const tex=new T.CanvasTexture(c),plumes=[];
  let sites=[[699,1211],[617,1155],[719,1149],[583,1038],[673,1014],[650,1070]];
  for(let i=0;i<50;i++){
    const m=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false,color:0x372f2c,opacity:.38,transparent:true}));
    m.material.rotation=i*4;root.add(m);plumes.push(m)
  }
  function update(p,step,path,time,dt,show,danger) {
    let n=0,remain=1.6+(time*.88)%2.45,x=p.x,z=p.z;
    if(show) for(let k=step;k<path.length&&n<trail.length;k++){
      const [X,Z]=path[k],d=Math.hypot(X-x,Z-z);
      if(d<.001)continue;
      while(remain<d&&n<trail.length){
        const f=remain/d,v=trail[n],tx=x+f*(X-x),tz=z+f*(Z-z);
        const ax=(X-x)/d,az=(Z-z)/d;
        const h=nav.floor(tx,tz),delta=nav.floor(tx+ax*.39,tz+az*.39,h)-nav.floor(tx-ax*.39,tz-az*.39,h);
        v.position.set(tx,h+.13,tz);
        v.rotation.set(Math.atan2(delta,.78),-Math.atan2(X-x,z-Z),0,'YXZ');
        v.scale.setScalar(.93+n*.032);
        v.material.opacity=(n===0?Math.max(0,(remain-1.6)/2.45):1)*(.96-.048*n)*(danger?.38:1);
        v.visible=true;n++;remain+=2.45;
      }
      remain-=d;x=X;z=Z;
    }
    for(;n<trail.length;n++)trail[n].visible=false;
    const limit=options.vis===0?18:plumes.length;
    for(let i=limit;i<plumes.length;i++)plumes[i].visible=false;
    for(let i=0;i<limit;i++){
      const m=plumes[i],[X,Z]=sites[i%sites.length],phase=(time*.053+(i*.618033))%1;
      const d=(X-p.x)**2+(Z-p.z)**2;
      if(!(m.visible=d<280*280&&d>8*8))continue;
      let h=5+phase*37;
      m.position.set(X-10*phase*phase+Math.sin(i*13+time*.31)*phase*4,h,Z+4*phase*Math.cos(i));
      m.scale.setScalar(12+phase*18);m.material.opacity=.59*Math.sin(phase*Math.PI);m.material.rotation+=dt*.052;
    }
  }
  return {update,setSites(sl){if(sl.length)sites=sl},reset(){for(const m of [...trail,...plumes])m.visible=false}}
}
