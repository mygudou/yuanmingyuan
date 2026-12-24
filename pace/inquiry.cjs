'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=['patrol','inquiry','guide'].map(s=>fs.readFileSync(__dirname+'/../campaign/'+s+'.js','utf8')).join('\n');
const [make,drill]=vm.runInNewContext(code+'\n;[makeGardenInquiry,GardenPatrol]',{performance});
const {abs,hypot,min}=Math,player={x:23,z:-22},spot={x:0,z:10};
const man=(x,idx=0)=>({x,y:0,z:0,hp:100,idx,dir:0,order:'scout',side:idx?-1:1,cover:0,blocked:0,search:[spot.x,spot.z],pattern:idx*.73});
const reach=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const nav={clear:()=>true,floor:()=>0},streets={free:()=>true};
for(const hz of [15,24,30,60,90,144]){
 for(const kind of ['china','horse'])for(const wall of [0,1]){
   const lane={free:(x,z,r)=>!wall||abs(x)>2.1+r||abs(z-4)>.39+r};
   const dt=1/hz,men=[man(0),man(-4,1),man(4,2)],head=men[0],home={...head};
   const group=make(nav,lane);
   group.issue(men,kind,spot,0,null,()=>true);
   assert.equal(head.inquiry.lead,true);
   const walk=(e,x,z,v,t,arrival)=>drill.walk(e,x,z,v,t,nav,lane,men,player,arrival);
   let at=0,arrived=99,prior=head,stopped=false,returned=false;
   const pressed=new Set();
   for(let t=0;t<20*hz;t++){
     at+=dt;
     for(const e of men){
       if(!e.inquiry)continue;
       group.tick(e,at,dt,walk);
       assert(Number.isFinite(e.dir)&&lane.free(e.x,e.z,.3),'穿过木障');
       if(e!==head)assert.equal(e.z,0)
     }
     assert(reach(head,prior)<2.18*dt,'位移跳变');
     prior={x:head.x,z:head.z};
     const q=head.inquiry;
     if(!q)break;
     pressed.add(q.phase);
     if(q.phase==='inspect'){
       arrived=min(arrived,reach(head,spot));stopped||=head.move===0;
       assert.equal(q.close,kind==='china'&&reach(head,spot)<3.32)
     }
     if(q.phase==='return')returned=true;
   }
   assert(!head.inquiry&&stopped&&returned,'没有走完全程 '+[hz,kind,wall,Array.from(pressed)]);
   assert(arrived<2.3&&reach(head,home)<.18,'没有到达 '+[hz,kind,wall,arrived,reach(head,home)])
 }
}
// A cautious second look may turn a guard around. It cannot reset his
// post. A musket shot cancels the search but preserves the new report.
{
 const group=make(nav,streets),men=[man(0),man(3,1)];
 const walk=(e,x,z,v,t,arrival)=>drill.walk(e,x,z,v,t,nav,streets,men,player,arrival);
 const scout=men[0],post=men[1];
 group.issue(men,'china',spot,0,null,()=>true);
 const notes=[];
 for(let i=0;i<110;i++){
   const t=i*.04;
   for(const e of men)group.tick(e,t,.04,walk);
   notes.push(group.read(men,()=>true));
   assert.equal(group.read(men,()=>false),'','背过身仍然报告敌人的行动')
 }
 assert(notes.includes('一个出来了　·　还有人留守'));assert(scout.z>5);
 for(const e of men)e.search=[0,26];
 group.issue(men,'horse',{x:0,z:26},4.4,null,()=>true);
 assert.equal(scout.inquiry.home[1],0);
 for(let i=0;i<80;i++){
   const t=4.4+i*.04;
   for(const e of men)group.tick(e,t,.04,walk);
   assert(scout.z<13.7,'反复更换声源带走了岗哨')
 }
 scout.search=[2,1];assert.equal(group.tick(scout,7.6,.04,walk),false);
 assert(!scout.inquiry);assert.deepEqual(scout.search,[2,1]);assert(!group.gesture(scout,7.7));
 post.alarm=true;assert.equal(group.tick(post,7.6,.04,walk),false);
 assert(!post.inquiry)
}
{
 const group=make(nav,streets);
 const a=man(0),b=man(1),c=man(-2),d=man(3),e=man(4),f=man(5);
 b.alarm=true;c.reload=.42;d.hp=0;e.role='looting';f.approach='waiting';
 group.issue([a,b,c,d,e,f],'china',spot,0,a,()=>true);
 for(const o of [a,b,c,d,e,f])assert(!o.inquiry)
}
console.log('脚步与搜寻，六档帧率、墙角、马嘶和碎瓷、再次投掷、打断和留守通过');

// At night the guard with the lamp can cover a companion without ever
// stepping off his post. Hide the companion, remove the lamp or replace
// the order. In each case the light has to lose the trail immediately.
{
 let seen=0;
 for(const hz of [15,24,30,60,90,144]){
   for(const why of ['watch','occluded','day','alarm','new','horse','gone','far','gun']){
     const sign=hz%4===0?1:-1;
     const lead=man(0),stay=man(sign*(why==='far'?11:3),1),group=make(nav,streets);
     let through=true,night=true;
     const dt=1/hz,men=[lead,stay];
     const follow=m=>m===stay&&night;
     const visible=()=>through;
     group.issue(men,why==='horse'?'horse':'china',{x:0,z:6},0,null,visible,follow);
     assert(lead.inquiry.lead&&!stay.inquiry.lead);
     const walk=(e,x,z,v,t,arrival)=>drill.walk(e,x,z,v,t,nav,streets,men,player,arrival);
     if(why==='far'||why==='horse'){assert(!stay.inquiry.lamp);continue}
     let reached=0;
     for(let step=1;step<hz*2;step++){
       const time=step*dt;
       group.tick(lead,time,dt,walk);const last=stay.dir;
       group.tick(stay,time,dt,walk);
       assert.equal(stay.x,3*sign);assert.equal(stay.z,0);
       assert(abs(stay.dir-last)<=dt*4.81);
       if(stay.inquiry.lamp?.aim)reached++
     }
     assert(reached>hz*.42,'没有用灯给同伴照路 '+[why,hz]);
     seen++;
     if(why==='occluded')through=false;
     if(why==='day')night=false;
     if(why==='gone')lead.hp=0;
     if(why==='alarm')lead.alarm=true;
     if(why==='new')group.issue([lead],'china',{x:-1,z:1},2,null,visible,follow);
     if(why==='gun')stay.search=[21,-4];
     group.tick(stay,2,dt,walk);
     if(why==='watch'){
       assert(stay.inquiry.lamp.aim);
       for(let step=2*hz+1;step<10*hz;step++){
         group.tick(lead,step*dt,dt,walk);
         group.tick(stay,step*dt,dt,walk);
         if(lead.inquiry?.phase==='return')assert(!stay.inquiry?.lamp)
       }
       assert(!stay.inquiry);assert(!lead.inquiry)
     }else assert(!stay.inquiry?.lamp,why)
   }
 }
 console.log('月夜照路',seen,'组，留步、换令、遮挡、枪声、回岗和天亮通过')
}
