'use strict';
// Two files, one call. A late wall, smoke or an interrupted signal cannot
// report the traveller, even if the listener has heard the whistle.
const fs=require('node:fs'),assert=require('node:assert/strict');
const get=name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8');
const [drill,build]=new Function(get('patrol')+'\n'+get('streets')+
 '\nreturn [GardenPatrol,makeStreets]')();
const {sin,cos,abs,max,atan2,PI}=Math;
const angle=a=>atan2(sin(a),cos(a));
let plays=0,ready=0,heard=0,hips=0,snap=0;
for(const dt of [.016,.033,.04,.064,.078,.091,.113])
for(const spin of [0,.65,-1.7,3.13])
for(const x of [-1.914,1.92,0,-4.41,4.41])
for(const trial of ['hold','smoke','blind','blocked','hurried','stun','down','turned','elsewhere']){
 const spot=(a,b)=>({x:669+a*cos(spin)+b*sin(spin),z:1185+b*cos(spin)-a*sin(spin),y:0});
 const who={...spot(x,-4.922),hp:100,idx:2,dir:spin,dist:34.7,alarm:true,clear:true,cover:0};
 const p={...spot(0,29.7),speed:2.33};
 const where=[p.x,p.z];
 const team=[-1,1].map((side,i)=>{
   const pos=spot(side*4.41,0),gap=spot(side*3.55,0);
   const q={side,s:sin(spin),c:cos(spin),hide:pos,px:gap.x,pz:gap.z,
       parts:[],kind:i?1:3};
   return {...pos,idx:i,dir:spin,hp:100,number:i*2,alertUntil:0,dist:30,
     cover:1,move:0,pattern:1.75*i,alarm:false,street:{q,shots:0,opened:false,range:22,wait:.08+i*.37}}
 });
 const world=build({Group:class{}},{add(){}},{floor:()=>0},[],{});
 const group=team.concat(who);
 const visible=()=>trial!=='blind';
 const ok=drill.point(who,group,p,14,visible);
 assert.equal(ok,trial!=='blind');
 const begin=[0,0],left=[0,0],last=[0,0],prior=[0,0],events=[];
 for(let f=0;f*dt<1.04;f++){
    const now=14+dt*f,t=now-14;
    p.z+=dt;
    if(t>.24){
       if(trial==='stun')who.stun=.6;
       if(trial==='down')who.hp=0;
       if(trial==='elsewhere')team.forEach(e=>e.drawnTo=20);
       if(trial==='hurried')team.forEach(e=>e.passing=true)
    }
    const see=()=>trial!=='blind'&&(t<=.23||trial!=='smoke'&&trial!=='blocked');
    drill.relay(group,now,see);
    for(const e of team){
       const j=e.idx,q=e.street.q;
       const attend=trial!=='turned'&&drill.attend(e,now,dt);
       if(!attend){
          world.update(e,dt,p,group,now,()=>{if(!left[j])left[j]=now;return false},null,see)
       }
       const job=drill.look(e,null,now),head=job?.yaw||0;
       const body=angle(e.dir-spin),velocity=angle(body-last[j])/dt;
       snap=max(snap,abs(head-prior[j])/dt);
       if(abs(head)>.002&&!begin[j])begin[j]=now;
       if(attend){
          assert(abs(body)<=1.461&&abs(velocity)<4.381);
          if(abs(body)>.003)assert(begin[j]&&begin[j]<=now);
          hips=max(hips,abs(body))
       }
       if(e.alertUntil>now){
          assert(trial==='hold'&&t>=.49);
          if(!events.includes(e)){
             const view=angle(atan2(who.x-e.x,who.z-e.z)-spin-last[j]-prior[j]);
             assert(abs(view)<1.121,[dt,x,view].join('/'));
             assert(e.answerAt>now);
             assert.deepEqual(Array.from(e.search),where);
             events.push(e);heard++
          }
          if(!left[j])assert(body*q.side<0,[trial,j,dt,x,spin,t,body].join('/'));
          if(last[j]*body>0&&abs(last[j])>1.16&&!left[j])assert(abs(body)+.0001>=abs(last[j]))
       }
       // With no other job his head should settle within two degrees
       // of the road by the end of the first second.
       if(t>.98&&!left[j])assert(abs(head)<PI/90,[trial,j,dt,x,head].join('/'));
       last[j]=body;prior[j]=head;
       assert.equal(e.x,q.hide.x);assert.equal(e.z,q.hide.z);
       assert(!e.warning&&!e.fire);
    }
 }
 if(trial==='hold'){
    assert.equal(events.length,2,[dt,x,spin].join('/'));
    if(dt<=.04&&x!==-4.41&&x!==4.41)assert(begin[0]<begin[1],'头先动，另一人保持原来方向');
    ready++
 }else assert(!team.some(e=>e.search));
 plays++
}
assert(snap<=5.42);
console.log('警哨后回望',plays,'组，转身看清手势',ready,'组',heard,'人，腰以下最大转角',(hips*180/PI).toFixed(1),'度，头部最高',snap.toFixed(2),'弧度/秒');

// A vertical plank can hide just the hand. Never reuse a palm from an
// earlier call, from below the belt, or from a barely started gesture.
let readings=0;
for(const dt of [.016,.04,.064,.078,.113])for(const trouble of
 ['clear','forearm','smoke','tooLow','stale','future','dropped','glove','silent']){
 const joint=(x,y,z)=>({x,y,z,copy(p){this.x=p.x;this.y=p.y;this.z=p.z;return this},
   clone(){return joint(this.x,this.y,this.z)}});
 const caller={x:0,y:2,z:0,hp:100,clear:true,alarm:true,idx:2,cover:0,dist:29,
   unit:{worldContact(h){h.y+=2;return h}},dir:0};
 const post={x:-2,y:2,z:5,hp:100,idx:0,dir:0,cover:1,street:{q:{side:-1}}};
 const people=[caller,post],point={x:4,z:31};
 let checks=0;
 assert(drill.point(caller,people,point,10,()=>true));
 const open=(a,b)=>{
    checks++;
    assert(a.x===post.x&&a.z===post.z&&abs(a.y-3.44)<.001);
    assert(abs(b.x-.41)<.001&&abs(b.y-3.64)<.001&&abs(b.z-.55)<.001);
    return trouble!=='forearm'&&trouble!=='smoke'
 };
 const first=caller.signal;
 for(let i=0;i<1.1/dt;i++){
    const now=10+i*dt;
    if(trouble==='dropped'&&i*dt>.34)caller.stun=1;
    drill.relay(people,now,()=>true,open);
    drill.attend(post,now,dt);
    const arm=drill.gesture(caller,now);
    if(!arm?.contact||trouble==='silent'||trouble==='stale'&&i*dt>.296)continue;
    const palm=joint(.41,trouble==='tooLow'?.84:1.64,.55);
    arm.contact(trouble==='glove'?-1:1,joint(.83,1.5,.07),palm);
    if(trouble==='future')first.shown=13.28;
    palm.x=71; // the skinning code reuses its vectors on the other arm
 }
 assert.equal(checks,['clear','forearm','smoke'].includes(trouble)?1:0,trouble);
 assert.equal(!!post.search,trouble==='clear',trouble);
 if(post.search)assert.deepEqual(Array.from(post.search),[4,31]);
 readings++
}
console.log('看见帽子，再看掌心',readings,'组，隔墙、迟到、烟雾、收手和受伤都不能传位置');
