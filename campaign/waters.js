// Free sailing and the photographed crossing share the garden's bathymetry.
// A waypoint on land can never move the player, even when ashore on an island.
const GardenWaters=(()=>{
 const {PI,min,max,hypot,sin,cos,abs,atan2}=Math;
 const norm=a=>atan2(sin(a),cos(a));
 const delta=(p,q)=>hypot(p.x-q.x,p.z-q.z);
 const island=(x,z)=>x>=1375&&x<=1502&&z>=510&&z<=606;
 const piers=[
 ['南岸灯渡',1443,831,1443,825,PI,'船 渡口 码头 灯船 福海南岸 蓬岛瑶台 湖心岛 福海 夜航 水上灯'],
 ['蓬岛南阶',1443,601,1443,608,0,'船 渡口 码头 灯船 蓬岛瑶台 湖心岛 福海 南岸 灯路'],
 ['石堤柳渡',1316,830,1316,822,PI,'船 渡口 码头 灯船 福海 西南 石堤 柳岸'],
 ['东汀松渡',1688,616,1680,616,-PI/2,'船 渡口 码头 灯船 福海 东岸 松径'],
 ['北水门渡',1540,312,1540,318,0,'船 渡口 码头 灯船 福海 北岸'],
 ['西湾芦渡',1134,562,1140,562,PI/2,'船 渡口 码头 灯船 福海 西岸']
].map(([name,x,z,u,v,a,alias],i)=>({
   name,x,z,u,v,a,i,px:x,py:z,kind:i===1?'岛上渡口':'渡口',garden:'福海',aliases:alias.split(' ')
 }));
 const drop=v=>({x:v.x,z:v.z,a:v.a});
 // A wake contains the actual, already cleared poses of the entire hull.
 // On a bend the stern follows them back, including any turns in place.
 // Only keep one trip. A stop on an island leaves that trip attached to
 // the moored boat, so walking around cannot take the way home away.
 function crossing(flow,nav,streets){
   const {pos:v}=flow;
   let from,previous=null,trace=[],back=false,lit=null,other=1;
   let seat=null,stop=null,travel=0,slow=0,strain=0;
   function remember(all=false){
     const q=trace[trace.length-1];
     if(q){
       const move=delta(q,v),arc=abs(norm(q.a-v.a));
       if(move<1e-6&&arc<1e-6)return;
       if(!all&&move<.142&&arc<.024)return
     }
     trace.push(drop(v))
   }
   function place(p){
     flow.place(p.u,p.v,p.a);
     lit=null;back=false;travel=strain=slow=0;
     other=p.i===1||abs(v.z-608)<abs(v.z-825)?0:1;
     previous=p===seat&&stop?{from,trace}:null;
     from=seat=p;trace=[drop(v)];stop=null;
     return v
   }
   function clear(x,z){
     const y=nav.floor(x,z);
     return y>=-.34&&y<=1.23&&streets.free(x,z,.39)&&nav.clear(x,z,null,.39)
   }
   function berth(){
     const name=piers.find(p=>hypot(v.x-p.u,v.z-p.v)<3.05&&delta(p,v)<=8.84);
     if(name&&clear(name.x,name.z))return name;
     if(delta(from,v)<9.01&&hypot(from.u-v.x,from.v-v.z)<.74&&clear(from.x,from.z))return from;
     const q=flow.atShore;
     if(!q||abs(v.speed)>2.21)return null;
     const d=hypot(q.u-v.x,q.v-v.z);
     if(d<1.41||d>8.8)return null;
     const dx=(q.u-v.x)/d,dz=(q.v-v.z)/d;
     for(const i of [0,.33,.66,.99]){
       const x=q.u+dx*i,z=q.v+dz*i;
       if(d+i>8.81||!clear(x,z)||!nav.line(x,z,x+dx*.56,z+dz*.56,.27))continue;
       return {x,z,i:-1,u:v.x,v:v.z,a:v.a,px:x,py:z,garden:'福海',name:island(x,z)?'蓬岛石岸':'系舟处',
         kind:'刚停的小船',aliases:['船','福海','渡口','返航','灯船']}
     }
     return null
   }
   function land(){
     const p=berth();
     if(!p)return null;
     lit=null;back=false;seat={...p,u:v.x,v:v.z,a:v.a};
     remember(true);
     if(previous&&travel<.48){trace=previous.trace;from=previous.from}
     previous=null;
     v.speed=v.rate=v.lean=0;
     stop=trace.length>1&&delta(trace[0],v)>1.5;
     return seat
   }
   function heading(){
     const p=piers[other];
     return abs(v.x-p.u)<5.32&&v.z>=606&&v.z<=827&&abs(v.z-p.v)>3?p:null
   }
   function lights(){
     if(lit){lit=null;return false}
     lit=heading();back=false;slow=0;
     return !!lit
   }
   function canReturn(){
     return !!previous||travel>1.75||trace.length>1&&abs(norm(trace[0].a-v.a))>.47
   }
   function reverse(){
     if(back){back=false;v.speed=0;return false}
     if(!canReturn())return false;
     if(previous&&travel<.48){
       remember(true);
       trace=previous.trace.concat(trace.slice(1));from=previous.from;previous=null
     }
     remember(true);lit=null;v.speed=v.rate=0;
     return back=true
   }
   // Remember the exact fork in our wake when we let the other
   // oarswoman wait. The older portion still belongs to X, even if
   // the player changes their mind several times on the way back.
   function notch(){
     remember(true);
     return {count:trace.length,travel,other}
   }
   function retrace(dt,mark){
     if(mark&&!mark.moving){
       remember(true);mark.moving=true;
       v.speed=v.rate=0
     }
     const floor=mark?mark.count:1;
     const x=v.x,z=v.z;
     let budget=dt;
     while(trace.length>floor&&budget>0){
       const w=trace[trace.length-2];
       const move=delta(w,v),arc=norm(w.a-v.a);
       const cost=max(move/7.25,abs(arc)/1.43);
       const part=cost<1e-7?1:min(1,budget/cost);
       if(part===1){trace.pop();Object.assign(v,w)}
       else{
         const a=v.a+arc*part,u=v.x+(w.x-v.x)*part,t=v.z+(w.z-v.z)*part;
         // A sharp turn brushing the bank may not admit even a tiny
         // chord. In that case use the previous safe sample itself.
         if(flow.clear(u,t,a)){
           v.x=u;v.z=t;v.a=a;
           Object.assign(trace[trace.length-1],drop(v))
         }else{trace.pop();Object.assign(v,w)}
       }
       budget-=cost
     }
     v.speed=((v.x-x)*sin(v.a)+(v.z-z)*cos(v.a))/max(.001,dt);v.rate=0;v.lean*=.85;
     if(trace.length>floor)return '';
     back=false;travel=mark?mark.travel:0;
     if(mark)other=mark.other;
     flow.place(v.x,v.z,v.a);flow.step(.001);
     return mark?'caught':'return'
   }
   // A second crew can show you a channel. It still has to hold water
   // under this particular keel, and leave a complete path for X.
   function alongside(next,arrived){
     if(back||lit||!flow.clear(next.x,next.z,next.a))return false;
     travel+=delta(v,next);
     if(travel>.48)previous=null;
     flow.place(next.x,next.z,next.a,arrived?0:next.speed);
     if(!arrived){v.rate=next.rate;v.lean=next.lean}
     else flow.step(.001);
     if(abs(v.x-1443)<4.4&&v.z<610)other=0;
     else if(abs(v.x-1443)<4.4&&v.z>823)other=1;
     remember(arrived);return true
   }
   function row(dt,thrust,helm,fast,yieldTo){
     if(back){
       if(!thrust&&!helm)return retrace(dt);
       back=false;flow.place(v.x,v.z,v.a)
     }
     if(thrust||helm)lit=null;
     if(lit){
       const dx=lit.u-v.x,dz=lit.v-v.z;
       const d=hypot(dx,dz);
       if(d<1.17||d<2.16&&abs(v.speed)<.62){
         other=1-lit.i;lit=null;
         flow.place(v.x,v.z,v.a);flow.step(.001);remember(true);return 'arrived'
       }
       const angle=norm(atan2(dx,dz)-v.a-v.rate*.18);
       helm=max(-1,min(1,-angle*3.65));
       thrust=abs(angle)<.31&&d>max(1.19,v.speed*.94)?1:0;fast=d>9
     }
     const x=v.x,z=v.z,a=v.a;
     flow.input([thrust,helm],fast);flow.step(dt);
     if(yieldTo&&yieldTo({x,z,a},v)){
       flow.place(x,z,a);lit=null;remember(true);return 'neighbour'
     }
     const move=hypot(x-v.x,z-v.z);
     travel+=move;
     if(travel>.48)previous=null;
     remember();
     if(!lit&&abs(v.x-1443)<4.4&&v.z<610)other=0;
     else if(!lit&&abs(v.x-1443)<4.4&&v.z>823)other=1;
     strain=thrust&&move<.002*dt||abs(helm)>.34&&abs(v.rate)<.003?strain+dt:0;
     slow=max(0,slow-dt);
     if(strain>.41&&!slow){
       strain=0;slow=3.7;
       if(lit){lit=null;return 'shallow'}
       if(!berth())return 'shallow'
     }
     return ''
   }
   return {place,canReturn,reverse,lights,alongside,row,berth,land,heading,notch,rewind:retrace,
     get to(){return back?from:lit||piers[other]},get pos(){return v},
     get lit(){return lit},get back(){return back},get travel(){return travel}}
 }
 return {piers,island,crossing}
})();
