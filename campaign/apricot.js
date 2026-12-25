// 杏花春馆。田叔认得那个缺口。The print, the note and the
// horse's answer all belong to one physical whistle.
const GardenApricot=(()=>{
 const post=Object.freeze({px:503.46,py:707.52,pit:true,name:'杏花春馆 · 墙根',garden:'杏花春馆',
   aliases:['脚窝','杏核','杏哨','杏核哨','小哨','裂口杏','补丁']});
 function site(kit){
   return !kit?.apricot&&(kit?.album?.toUpperCase().includes('B')||kit?.ink?.includes('B'))?[post]:[]
 }
 const title={title:'蓝布底下有颗杏核',order:'拾杏哨'};
 function note(kit){
   if(!kit?.apricot)return;
   const mark=kit.willow==='call'?'隔着前湖，田叔还嫌我的口哨漏风。原来这两瓣壳他都给粘过了。':
      kit.album?.toUpperCase().includes('B')?'画里我裤子后头少了半块蓝布。另一半，包着这颗杏核。':
      '我拿半块补丁包了它，压在墙根。长了这么大的个子，趴下去还是一伸手就够着。';
   const answer=kit.apricot==='home'?'叫了它一声。过了好一会儿，肩头热乎乎的。':
      kit.apricot==='echo'?'隔那么远，枣红竟也答了。跟小时候一样，先听它叫，再见着它。':
      '枣红小时候就认这声哨。隔远些，也许还听得见。';
   return {place:'杏花春馆',company:'缺口的杏核哨',words:mark+answer,carried:true}
 }
 // X still calls for a real approach, with its normal search for a
 // bridge. Only the hesitation before the first step changes.
 function wait(kit,delay){
   return !kit?.apricot||!delay?delay:delay<0?.62:Math.min(.39,delay)
 }
 function hears(kit,range){return range<(kit?.apricot?64:32)}
 return {post,site,title,note,wait,hears}
})();

// The north sill faces the pond. The worn stone stays in the scene
// even after the child’s scrap of cloth and the whistle are gone.
function makeGardenApricot(T,layer,nav){
 const {sin,cos,hypot,PI,min,max,abs}=Math;
 const X=503.412,Z=708.386;
 let root,pouch,heldHint=false;
 function build(){
    root=new T.Group();root.name='杏花春馆 · 墙根的脚窝';
    root.position.set(X,nav.floor(X,Z),Z);layer.add(root);
    const colors=[],pts=[];
    let shade=new T.Color();
    function tri(a,b,c,tint=1){
       for(const p of [a,b,c]){
          pts.push(...p);
          colors.push(shade.r*tint,shade.g*tint,shade.b*tint)
       }
    }
    function quad(a,b,c,d,tint){tri(a,b,c,tint);tri(a,c,d,tint)}
    function finish(name){
       const geo=new T.BufferGeometry();
       geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
       geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
       const skin=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x080506});
       const mesh=new T.Mesh(geo,skin);
       mesh.name=name;mesh.receiveShadow=true;mesh.frustumCulled=true;
       root.add(mesh);colors.length=pts.length=0;
       return mesh
    }
    function oval(cx,y,cz,rx,ry,rz,angle,color,steps=12){
       const ring=(i,j)=>{
          const a=2*PI*i/steps,b=PI*(j/6-.5);
          const x=rx*cos(a)*cos(b),z=rz*sin(a)*cos(b);
          return [cx+cos(angle)*x-sin(angle)*z,y+ry*sin(b),cz+sin(angle)*x+cos(angle)*z]
       };
       shade.setHex(color);
       for(let i=0;i<steps;i++)for(let j=0;j<6;j++)
          quad(ring(i,j),ring(i,j+1),ring(i+1,j+1),ring(i+1,j),.72+.053*j)
    }
    function cord(path,r,color){
       const n=6;
       shade.setHex(color);
       function vertex(i,j){
          const [x,y,z]=path[i],a=path[max(0,i-1)],b=path[min(path.length-1,i+1)];
          const u=b[0]-a[0],v=b[2]-a[2],d=max(.0001,hypot(u,v));
          const w=r*cos(PI*2*j/n);
          return [x+w*v/d,y+r*sin(PI*2*j/n),z-w*u/d]
       }
       for(let i=1;i<path.length;i++)for(let k=0;k<n;k++)
          quad(vertex(i-1,k),vertex(i,k),vertex(i,k+1),vertex(i-1,k+1))
    }
    // Irregular hollows in the sill. A polished edge and a shadow,
    // with a narrower heel and one toe worn right through the lip.
    for(const hand of [-1,1]){
       const x=-.271+hand*.107,z=hand*.033-.044,angle=hand*.116;
       function edge(k,i){
          const a=2*i*PI/26;
          const toe=cos(a),dz=.143*toe,dx=.064*sin(a)*(.88+.14*toe+.079*cos(3*a));
          const w=1+.054*sin(17*a+hand)-k*.063;
          return [x+(dx*cos(angle)+dz*sin(angle))*w,.003+.001*k,z+(dz*cos(angle)-dx*sin(angle))*w]
       }
       for(let i=0;i<26;i++){
         const sun=sin(2*PI*i/26+.32)>0;
         for(let k=0;k<3;k++){
            shade.setHex((sun?[0xbda48a,0x6e6254,0x524738]:[0x524c41,0x312b21,0x382d22])[k]);
            quad(edge(k,i),edge(k+1,i),edge(k+1,i+1),edge(k,i+1))
         }
         shade.setHex(0x524438);tri([x,.006,z],edge(3,i),edge(3,i+1),.92+.09*sin(i))
       }
    }
    for(const [x,z,a,l] of [[-.52,-.1,.44,1],[-.433,.057,1.84,.72],[.246,.116,.82,.94],[.318,-.064,-.51,1.03],[.398,.03,1.31,.85]]){
       const v=(u,r,h)=>[x+l*(u*cos(a)-r*sin(a)),h,z+l*(u*sin(a)+r*cos(a))];
       shade.setHex(0xc38636);
       const toe=v(.081,.004,.015),end=v(-.069,-.014,.004),stem=v(-.01,0,.013);
       for(const dir of [1,-1]){
          const rim=v(.002,dir*.039,.006);tri(toe,rim,stem,dir>0?.84:1.16);tri(stem,rim,end,dir>0?.84:.98)
       }
       cord([v(-.096,-.011,.005),end,stem,toe],.00188,0x855528)
    }
    finish('两处旧脚窝 · 落叶');
    // A crooked seam along two edges of the patch.
    function fabric(u,v,dy=0){
        return [u+.154*v,.012+.011*(1+sin(38*u-5*v))+.005*cos(31*v)+dy,v-.112*u]
    }
    const n=11;
    for(let i=0;i<n;i++)for(let j=0;j<7;j++){
       const x=i*.031-.126,z=j*.031-.12;
       shade.setHex(i%2?0x3c7182:0x416f79);
       quad(fabric(x,z),fabric(x,z+.031),fabric(x+.031,z+.031),fabric(x+.031,z),.96+.037*sin(i+j))
    }
    for(let i=0;i<11;i++){
       const u=i*.028-.106;
       cord([fabric(u,-.11,.003),fabric(u+.015,-.107,.003)],.0022,0xffdc98);
       if(i<7){
          const v=i*.028-.104;
          cord([fabric(-.115,v,.003),fabric(-.113,v+.017,.003)],.0023,0xf6d296)
       }
    }
    oval(.045,.054,-.014,.060,.025,.037,-.31,0xeaa150,18);
    oval(.043,.077,-.017,.014,.0032,.009,0,0x422919);
    cord([[-.011,.047,.005],[.032,.048,.027],[.077,.05,.011],[.101,.053,-.027]],.0023,0x875231);
    cord([[.081,.059,-.032],[.148,.044,-.018],[.205,.03,-.094],[.318,.023,-.15],
      [.355,.015,-.241],[.334,.014,-.328],[.282,.011,-.361],[.252,-.082,-.379],[.258,-.184,-.382]],.0063,0xbe3721);
    for(let i=0;i<4;i++)cord([[.258,-.184,-.382],[.249+i*.008,-.223-.014*sin(i),-.384+i*.003]],.003,0xb13c25);
    oval(.258,-.177,-.379,.015,.022,.016,0,0xf0be6e);
    pouch=finish('蓝布包着的杏核哨');
 }
 function tick(p,taken,show){
    const d=hypot(p.x-X,p.z-Z);
    if(d>8.4)heldHint=false;
    if(!show||d>29){
       if(root)root.visible=false;
       return
    }
    if(!root)build();
    root.visible=true;pouch.visible=!taken
 }
 function near(p,d){
    // The south side is separated from the sill by a brick wall.
    if(!pouch?.visible||!root.visible||p.z>708.59||abs(p.y-root.position.y)>.87||hypot(p.x-X,p.z-Z)>d)return false;
    const [x,z]=p.y>.47?[X,Z]:[X,707.612];
    return nav.line(p.x,p.z,x,z,.076,p.y)
 }
 function hint(p,kit){
    if(heldHint||kit.apricot||!near(p,5.24))return;
    heldHint=true;
    return kit.album?.toUpperCase().includes('B')?'墙根那两只脚窝，跟画的一样。':'石沿底下垂着一截红线。'
 }
 return {tick,near,hint,reset(){heldHint=false;if(root)root.visible=false}}
}

// Only fixed paths are drawn. Turning it over reveals the splice in
// the shell and the piece of homespun used to hold the two halves.
function gardenPitPrint(back){
 const band=back?
    '<path d="M115 83l14 6 31-29-3-14-5 1-36 23z" fill="#3a5762" stroke="#37352d" stroke-width="1.7"/>'+
    '<path d="M119 78l4 4m1-10 5 4m2-10 4 4m2-10 4 4m2-10 4 5m2-10 4 4" stroke="#f4dc98" stroke-width="2.3"/>':
    '<path d="M89 64q20-1 34-12t44-3q-29-6-41 7T89 64Z" fill="#a15b2a"/>'+
    '<ellipse cx="116" cy="43" rx="11.4" ry="7.4" fill="#efbb71" transform="rotate(-19 116 43)"/>'+
    '<ellipse cx="116" cy="44" rx="9.1" ry="6.3" fill="#492d21" transform="rotate(-19 116 44)"/>'+
    '<path d="M109 45q6-7 14-4" fill="none" stroke="#211c14" stroke-width="2.8"/>';
 return '<svg viewBox="0 0 266 119" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+
   '<g fill="none" stroke-linecap="round" stroke-linejoin="round">'+
   '<path d="M45 30l150-15 14 69-130 28-17-11-7-1Z" fill="#365968" stroke="#3a4040" stroke-width="1.4"/>'+
   '<path d="M52 35l136-14 13 60-120 25-19-10Z" stroke="#b59a65" stroke-width="1.6" stroke-dasharray="6 4"/>'+
   '<path d="M51 39l111-12M59 55l122-19M76 97l122-22M85 100l102-19M64 64l17 31M70 58l17 35M178 26l13 40" stroke="#c9d6c8" opacity=".24"/>'+
   '<path d="M86 78C59 89 13 81 19 50S65 14 99 29 187 20 224 29 239 83 242 98" stroke="#772d23" stroke-width="4.8"/>'+
   '<path d="M86 77C59 88 14 80 20 50S65 15 99 30 187 21 224 30 238 84 242 97" stroke="#ce6441" stroke-width="1.2"/>'+
   '<path d="M241 94l8 11m-8-10 2 14m-2-16-5 12" stroke="#8c3e30" stroke-width="2.4"/>'+
   '<path d="M80 79C93 27 193 3 182 65Q162 97 96 91Z" fill="#161e1d" opacity=".5"/>'+
   '<g transform="rotate(-14 129 59)">'+
   '<path d="M77 60Q101 20 150 25C176 27 191 48 178 66S124 98 78 74l4-5-6-4Z" fill="#b6723a" stroke="#452e21" stroke-width="2.7"/>'+
   '<path d="M81 60Q116 16 161 32Q180 40 177 50Q159 32 142 43Q96 44 81 60Z" fill="#edb864"/>'+
   '<path d="M85 70Q119 97 164 74L176 63Q132 84 85 70Z" fill="#773d25"/>'+
   '<path d="M84 59Q107 45 115 34M98 54l-5 1M132 35l12-4M131 44l14-5 6 2M155 33l10 4M89 72l20 6M141 76l12-6M110 71l19-9M132 68l7-7M102 68l-7 1" stroke="#79502f" stroke-width="1.6"/>'+
   band+
   '<path d="M76 64L81 62 90 63 83 72 79 74" fill="#4a2f1e" stroke="#533023" stroke-width="1.6"/>'+
   '<ellipse cx="168" cy="53" rx="5" ry="4.8" fill="#4f3020"/>'+
   '<path d="M169 54Q195 70 208 65" stroke="#74271f" stroke-width="5"/>'+
   '<path d="M169 52Q195 68 208 64" stroke="#d8684b" stroke-width="1.5"/>'+
   '<path d="M189 57l-3 10m7-9-2 11m6-10-1 9" stroke="#45312a" stroke-width="3.1"/>'+
   '</g></g></svg>'
}
