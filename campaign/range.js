// Reuses the campaign camera, throw lever, trigger, sights, ammo and collision.
// Static arrays give each practice round identical sight lines to compare scores.
function makeRiderRange(T,layer,nav){
 const root=new T.Group();root.visible=false;layer.add(root);root.name='大宫门 · 演武场';
 const {cos,sin,max,min,hypot,PI}=Math;
 const mats={},block=new T.BoxGeometry(1,1,1),round=new T.CylinderGeometry(1,1,1,44);
 function item(g,geo,col,x,y,z,w,h,d,turn=0){
   const m=mats[col]??=new T.MeshStandardMaterial({color:col,metalness:col===0xd29741?.49:.1,roughness:.64});
   let q=new T.Mesh(geo,m);q.position.set(x,y,z);q.rotation.x=turn;q.scale.set(w,h,d);
   q.castShadow=q.receiveShadow=true;g.add(q);return q
 }
 const shapes=[];
 function build(){
   for(let j=0;j<3;j++){
     const g=new T.Group();root.add(g);
     item(g,block,0x4d2920,0,.067,0,.905,.134,.55);
     item(g,block,0x976344,0,.594,0,.115,1.12,.112);
     for(const side of [-1,1]){
       item(g,block,0x66301c,side*.18,.33,0,.057,.62,.065).rotation.z=side*.59;
       item(g,block,0xd29741,side*.287,.142,0,.06,.016,.554)
     }
     const joint=new T.Group();joint.position.y=1.057;g.add(joint);
     item(joint,block,0x532d23,0,.252,0,.12,.56,.11);
     const plate=new T.Group();joint.add(plate);plate.position.y=.517;
     for(const [r,z,h,col] of [[.521,0,.102,0x44261c],[.503,.054,.014,0xd29741],[.476,.063,.009,0x791e15],[.422,.069,.008,0xf6dab0],[.342,.076,.008,0x292621],[.279,.082,.008,0xf6e7c7],[.217,.089,.012,0xa7371b],[.125,.1,.01,0xe4b054],[.085,.107,.008,0xb02f16]]){
       item(plate,round,col,0,0,z,r,h,r,PI*.5)
     }
     for(let i=0;i<10;i++)item(plate,round,0xd29741,.451*sin(i*PI/5),.451*cos(i*PI/5),.079,.014,.018,.014,PI/2);
     item(joint,round,0xd29741,0,0,0,.077,.29,.077).rotation.z=PI/2;
     shapes.push({g,joint,plate,object:true,practice:true,device:'disc',hp:0,h:.51,w:.51,clear:true,dist:100,phase:0,strafe:0});
   }
 }
 const turns=[
    ['初试 · 近靶',[[-3.3,12],[0,15],[3.3,12]]],
    ['左右开弓 · 摆靶',[[-3.6,15,.71],[0,16,1.35],[3.6,15,.71]]],
    ['门洞 · 远靶',[[-1.70,44],[0,48],[1.70,44]]],
    ['追风 · 横移靶',[[-4.1,15,1.49],[0,14,1.78],[4.1,15,1.49]]],
    ['最后三声 · 错距靶',[[-3.68,16,1.10],[0,43,.81],[3.68,12,1.3]]]
 ];
 const key='threeGardens.rider.practice.1';
 let last=null,live=false,stage=0,delay=0,t=0,score=0,red=0,total=0,shots=0,record=0,start=0,used=false,running=false;
 function layout(){
   for(const [i,e] of shapes.entries()){
     const [dx,z,move=0]=turns[stage][1][i];
     e.x0=e.x=669+dx;e.z=1238-z;e.swing=move;
     e.y=nav.floor(e.x,e.z)+1.574;e.m=0;e.hp=1;e.clear=true;e.g.visible=true;
     e.joint.rotation.x=0;e.g.position.set(e.x,e.y-1.574,e.z);
     e.g.rotation.y=Math.atan2(-dx,z)
   }
 }
 function begin(){
   if(!shapes.length)build();
   last=null;live=root.visible=true;t=stage=delay=score=total=red=shots=start=0;used=running=false;
   try{record=Number(localStorage.getItem(key))||0}catch{}
   layout()
 }
 // Print each shot on the face of the target as it stood when the
 // ball got there. The rack continues swinging after we let go.
 function stamp(e,x,y,z,mark){
   const yaw=e.g.rotation.y,dx=x-e.x,dz=z-e.z;
   const across=dx*cos(yaw)-dz*sin(yaw),up=y-e.y,gap=hypot(across,up);
   const place=gap<.125&&mark===10?'靶心':Math.abs(up)>Math.abs(across)?
       (up>0?'偏高':'偏低'):(across>0?'偏右':'偏左');
   // Preserve the true offset inside the face and point to the
   // correct edge of the card for a wide miss.
   const scale=.63/max(.63,gap);
   last={x:across*scale,y:up*scale,gap,mark,place,when:t};
   return place
 }
 function miss(from,to){
   // A target behind the first timber strike has no print. Empty sky
   // and the gravel between distant racks should stay blank too.
   let nearest=1.56,final=null;
   const vx=to.x-from.x,vy=to.y-from.y,vz=to.z-from.z;
   for(const e of shapes){
      if(!e.hp)continue;
      const yaw=e.g.rotation.y,s=sin(yaw),c=cos(yaw),forward=vx*s+vz*c;
      if(forward>=-.01)continue;
      const a=((e.x-from.x)*s+(e.z-from.z)*c)/forward;
      if(a<0||a>1)continue;
      const x=from.x+vx*a,y=from.y+vy*a,z=from.z+vz*a;
      const gap=hypot(x-e.x,y-e.y,z-e.z);
      if(gap<nearest){nearest=gap;final={e,x,y,z}}
   }
   last=null;
   if(!final)return '';
   const {e,x,y,z}=final;
   return stamp(e,x,y,z,0)
 }
 function hit(e,point){
   if(!live||e.hp!==1)return '';
   const error=hypot(point.x-e.x,point.y-e.y,point.z-e.z),mark=error<=.125?10:error<=.218?9:error<=.343?7:5;
   stamp(e,point.x,point.y,point.z,mark);
   e.hp=0;e.m=.001;score+=mark;red+=+(mark===10);total++;
   if(shapes.every(d=>!d.hp))delay=.81;
   return mark===10?'正中靶心':'中靶 · '+mark+' 环'
 }
 function tick(dt,p){
   t+=dt;
   for(const [i,e] of shapes.entries()){
     if(!e.hp){
       e.m=min(1,e.m+dt*2.62);e.joint.rotation.x=-1.47*(e.m*e.m*(3-2*e.m))-.084*sin(e.m*PI*4)*e.m;
       continue
     }
     e.x=e.x0+e.swing*sin(t*(stage===3?1.9:1.25)+i*3.61);
     e.y=nav.floor(e.x,e.z)+1.574;
     e.g.position.set(e.x,e.y-1.574,e.z);e.dist=hypot(p.x-e.x,p.z-e.z)
   }
   if(delay>0){
     delay=max(0,delay-dt);
     if(!delay){
       if(stage===turns.length-1){
          if(score>record&&!used){record=score;try{localStorage.setItem(key,String(score))}catch{}}
          return true
       }
       stage++;layout()
     }
   }
   return false
 }
 function shot(assist){if(!running){start=t;running=true}shots++;if(assist)used=true}
 function result(){
    return {score,record,shots,total,red,used,stage,paper:last&&t-last.when<3.15?last:null,time:running?max(0,t-start-delay):0,caption:turns[stage][0]}
 }
 function stop(){root.visible=live=false}
 return {begin,stop,tick,shot,hit,miss,result,get active(){return live},get targets(){return live?shapes:[]},get wait(){return delay>0}}
}
