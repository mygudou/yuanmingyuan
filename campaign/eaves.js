// 一碧万顷。A brass arm on the lake-side post pivots around a collar.
// Eight umbrellas share the rail under the eaves. The ninth can be left
// on either side. No key, permission, quest or prior knock is needed.
function makeGardenEaves(T,scene,nav,sound){
 const {min,max,sin,cos,PI,hypot,exp}=Math;
 const site={name:'一碧万顷 · 借伞处',garden:'石堤柳渡',kind:'檐下的油纸伞',
   px:1318.23,py:834.04,umbrella:true,aliases:['一碧万顷','避雨','伞','收伞','柳七','柳大娘','石堤柳渡']};
 const X=1319.145,Z=835.695;
 let group,arm,free,warm,wick,returning=false,tried=false;
 let elapsed=0,swap=null,touched=-12,recent=false;
 // Stand on the approach from the jetty. The pillar should be
 // between the two ends of the swing, never in front of the paper.
 const side=n=>n===1?1.19:-1.94;
 const ringX=-.229,ringZ=-.246;
 function view(){
    return {x:X,z:Z,y:group.position.y+1.332}
 }
 const inRange=p=>hypot(p.x-X,p.z-Z);
 function build(){
   group=new T.Group();scene.add(group);group.name='一碧万顷 · 雨过';
   const base=nav.floor(1322,838.56);
   group.position.set(X,base,Z);
   const box=new T.BoxGeometry(1,1,1),pole=new T.CylinderGeometry(1,1,1,16);
   const mat=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
   const bamboo=mat(0xb48147),cedar=mat(0x763825),steel=mat(0x39312b),bronze=mat(0xc8944b);
   function add(g,geo,m,x,y,z,a=1,b=1,c=1){
     const o=new T.Mesh(geo,m);
     o.position.set(x,y,z);o.scale.set(a,b,c);o.receiveShadow=true;
     g.add(o);return o
   }
   function post(g,m,x,y,z,r,h){return add(g,pole,m,x,y,z,r,h,r)}
   // Eight reed ribs press the waxed paper into alternating folds.
   const rows=[[.015,-.936],[.047,-.887],[.083,-.697],[.062,-.61],[.095,-.419],[.123,-.295]];
   const pts=[],tri=[],light=[],n=32;
   for(let j=0;j<rows.length;j++){
      const [r,y]=rows[j];
      for(let i=0;i<n;i++){
         const t=i*2*PI/n,f=i%2===0?1:.67;
         const a=j*n+i,b=j*n+(i+1)%n;
         pts.push(f*r*sin(t),y+(j===rows.length-1?sin(7*t)*.021:0),f*r*cos(t));
         const k=i%4?.91:1.05;
         light.push(k,k,k);
         if(j)tri.push(a-n,b,a,a-n,b-n,b)
      }
   }
   const paper=new T.BufferGeometry();
   paper.setAttribute('position',new T.Float32BufferAttribute(pts,3));
   paper.setAttribute('color',new T.Float32BufferAttribute(light,3));
   paper.setIndex(tri);paper.computeVertexNormals();
   const tassel=new T.TorusGeometry(.053,.014,6,16);
   const colors=[0xb26e37,0xae3622,0x347071,0x7b5541,0xac432e,0xe0b26d,0x566076,0x466260,0xe54f28];
   const band=new T.CylinderGeometry(.075,.074,1,24);
   function umbrella(g,i,x,y,z){
     const base=new T.Group();g.add(base);
     base.name=i===8?'第九把 · 绛色纸伞':'伞 · '+(i+1);base.position.set(x,y,z);
     const m=mat(colors[i]);m.vertexColors=true;
     add(base,paper,m,0,0,0);
     post(base,bamboo,0,-.521,0,.02,.99);
     add(base,tassel,cedar,0,-.012,0);
     add(base,band,bronze,0,-.617,0,1,.046,1);
     post(base,steel,0,-.982,0,.031,.073);
     if(i===8){
       post(base,bronze,0,-.176,0,.032,.112);
       add(base,band,steel,0,-.573,0,.98,.013,.98);
       const tie=add(base,box,cedar,.082,-.679,.024,.028,.2,.024);
       tie.rotation.z=.23
     }
     return base
   }
   const rail=new T.Group();group.add(rail);
   rail.name='檐下的八把伞';rail.position.set(5.23,0,2.86);
   for(const s of [-1,1]){
     post(rail,cedar,0,.86,s*1.37,.045,1.72);
     add(rail,box,steel,0,.071,s*1.37,.55,.14,.138);
     post(rail,bronze,0,1.743,s*1.37,.058,.097)
   }
   add(rail,box,bamboo,0,1.61,0,.055,.059,3.1);
   for(let i=0;i<8;i++){
      const obj=umbrella(rail,i,0,1.642,(i-3.5)*.346);
      obj.rotation.y=PI/2;obj.rotation.z=.014*sin(24*i);
      obj.scale.y=.91+.083*cos(12*i)
   }
   // The brass arm stays tied around a real column. Let the paper lag
   // behind as the bracket swings, then settle under its own weight.
   for(const h of [1.647,1.88])post(group,steel,0,h,0,.245,.062);
   add(group,new T.TorusGeometry(.086,.019,6,18),bronze,ringX,1.608,ringZ).rotation.y=.75;
   add(group,box,bronze,-.183,1.71,-.196,.052,.044,.16).rotation.y=.75;
   arm=new T.Group();group.add(arm);
   arm.name='借伞的铜钩';arm.position.y=1.81;
   add(arm,box,cedar,0,0,.453,.074,.088,.731);
   post(arm,bronze,0,.019,.771,.054,.142);
   add(arm,box,bronze,0,-.05,.341,.033,.042,.362).rotation.x=-.37;
   free=umbrella(arm,8,0,.058,.697);
   // A hooded night light stays on the inner bracket.
   add(group,box,steel,.381,2.37,.165,.483,.049,.04);
   post(group,steel,.53,2.221,.165,.009,.297);
   for(const s of [-1,1])post(group,cedar,.53,1.931+s*.172,.165,.167,.047);
   wick=new T.MeshBasicMaterial({color:0xffcc79,toneMapped:false});
   post(group,wick,.53,1.931,.165,.135,.311);
   for(let i=0;i<6;i++)post(group,steel,.53+.137*cos(i*PI/3),1.931,.165+.137*sin(i*PI/3),.01,.318);
   warm=new T.PointLight(0xffaf56,2.71,4.64,1.73);warm.position.set(.49,1.92,.078);group.add(warm)
 }
 function close(){
   if(group)group.visible=false;
   elapsed=0;swap=null;touched=-12;returning=tried=recent=false
 }
 function offer(p,roll){
   if(!group?.visible||swap||elapsed-touched<.88||inRange(p)>2.69)return null;
   const a=side(roll.rain),x=X+.697*sin(a),z=Z+.697*cos(a);
   // From the water the pull ring stays on the exposed side of the
   // collar, even when the paper has swung under the roof behind it.
   const ring=hypot(p.x-X-ringX,p.z-Z-ringZ)<2.29&&nav.line(p.x,p.z,X+ringX,Z+ringZ,.052,p.y);
   if(!ring&&(hypot(p.x-x,p.z-z)>2.36||!nav.line(p.x,p.z,x,z,.078,p.y)))return null;
   return roll.rain===1?{order:'放出去',title:'留给赶路的人'}:{order:'收进来',title:'檐外那把伞'}
 }
 function begin(p,roll){
    if(!offer(p,roll))return false;
    swap={age:0,from:roll.rain,to:roll.rain===1?2:1};
    sound.play('rustle');return true
 }
 function tick(p,t,dt,roll,quiet,hear){
   elapsed+=dt;
   const d=inRange(p);
   if(d>61){
      if(group)group.visible=false;
      swap=null;recent=false;return
   }
   if(!group)build();
   group.visible=true;
   let a=side(roll.rain),motion=0,event='';
   if(swap){
     if(!quiet&&swap.age<.28)returning=true;
     swap.age+=dt*(returning?-1:1);
     const f=max(0,min(1,swap.age/.97));
     a+=(side(swap.to)-a)*(.5-.5*cos(f*PI));
     motion=sin(f*PI*2)*.114*(swap.to===1?1:-1);
     if(swap.age<=0){returning=false;swap=null}
     else if(swap.age>=.97){
        roll.rain=swap.to;swap=null;touched=elapsed;
        sound.play('woodReply',.22,{beat:1});
        event=roll.rain===1?'顺子|进来吧。檐下站九个人，挤一挤也站得下。':
          '顺子|留在外头。下一个人赶上雨，不用冒雨找门。'
     }
   }
   arm.rotation.y=a;
   free.rotation.z=motion+.014*sin(2.93*t);
   free.rotation.x=.012*cos(1.81*t)+.073*sin(12*(elapsed-touched))*exp(-3.14*(elapsed-touched));
   warm.visible=d<18;warm.intensity=2.76+.07*sin(t*6.3);
   if(!event&&quiet&&hear&&!recent&&d<5.4){
     recent=true;
     if(!tried||roll.shelter){
       tried=true;
       event=roll.rain===1?'顺子|一二三……九。今儿都在檐底下。':
        roll.shelter?'顺子|八把在里头，一把在外头。跟她说的一样。':
        '顺子|好端端一把伞，怎么单挂在雨里？'
     }
   }
   return event
 }
 function status(){return {shown:!!group?.visible,moving:!!swap,angle:arm?.rotation.y}}
 return {site,tick,offer,begin,close,status,view,get moving(){return !!swap},
   get working(){return !!swap||elapsed-touched<.88}}
}
