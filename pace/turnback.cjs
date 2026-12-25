'use strict';
// No waiting file can infer what a scout behind a wall has done.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=['patrol','inquiry','guide'].map(s=>fs.readFileSync(__dirname+'/../campaign/'+s+'.js','utf8')).join('\n');
const [make,drill]=vm.runInNewContext(code+'\n;[makeGardenInquiry,GardenPatrol]',{performance});
const {sin,cos,atan2,abs,hypot,min,max}=Math;
let runs=0,late=0,first=0,turn=0,back=0;
for(const hz of [15,30,60,90])for(const side of [-1,1])for(const narrow of [true,false])
for(const cut of ['none','new','wide','blind','muted','gun','sight','signal','break']){
 const dx=cut==='wide'?13:2.27,nav={clear:()=>true,floor:()=>0},p={x:30,z:24};
 const man=(i,x,z)=>({x,z,hp:100,y:0,dir:0,idx:i,order:'scout',side:i?-1:1,pattern:i*.7,
    move:0,search:[0,14],cover:0,blocked:0,drawnTo:8,whinny:{x:0,z:13.8,at:cut==='new'?-25:-11}});
 const lane={free:(x,z)=>!narrow||abs(x)<dx+.18};
 const men=[man(0,0,.33),man(1,side*dx,0)], [scout,post]=men;
 let canSee=cut!=='blind';
 const inquiry=make(nav,lane),walk=(e,x,z,v,dt,a)=>drill.walk(e,x,z,v,dt,nav,lane,men,p,a);
 if(cut==='muted')post.whinny=null;
 if(cut==='signal')post.signal={};
 inquiry.issue(men,'horse',{x:.1,z:14},0,null,()=>canSee);
 const expected=!['wide','blind','new','muted','signal'].includes(cut);
 assert.equal(!!post.inquiry?.rear,expected);
 let departed=false,returning=false,last={...post},faced=false;
 for(let i=0;i<21*hz;i++){
    const t=(i+1)/hz;
    if(t>4.1&&!departed){
       if(cut==='gun')scout.alarm=true;
       if(cut==='sight')canSee=false;
       if(cut==='break')post.search=[7,8];
       departed=true
    }
    for(const e of men)if(e.inquiry)inquiry.tick(e,t,1/hz,walk);
    const step=hypot(last.x-post.x,last.z-post.z);
    assert(step<1.84/hz+.001,'一步位移过长 '+step);
    assert(lane.free(post.x,post.z)&&Number.isFinite(post.dir));
    if(step>.0002){
       const a=atan2(post.x-last.x,post.z-last.z)-post.dir;
       const degrees=abs(atan2(sin(a),cos(a)))*180/Math.PI;
       if(post.inquiry?.rear)turn=max(turn,degrees)
    }
    last={...post};
    const paying=inquiry.returning(post,t);
    if(!expected||cut!=='none'&&departed)assert(!paying,cut);
    if(paying){
       assert(scout.inquiry?.lead&&cos(post.dir)<-.46);
       // A close sentry recognises approaching boots only if he
       // was looking the other way when the man first approached.
       const before=post.dist;
       post.dist=1.56;assert(!inquiry.behind(post,t,.21,true));
       assert(inquiry.behind(post,t,2.63,true));
       post.dist=.75;assert(inquiry.behind(post,t,.81,true));
       post.dist=.734;assert(!inquiry.behind(post,t,2.21,true));
       post.dist=.95;assert(!inquiry.behind(post,t,2.27,false));
       assert(!inquiry.behind(post,t,.43,true));
       assert(inquiry.behind(post,t,2.33,true));
       const nose={x:post.x,z:post.z-.91,y:0};
       const grazing={x:post.x+.71,z:post.z-.548,y:0};
       // A direct push, another wall and all frame rates. A curved
       // footstep can never travel farther than the one it replaced.
       const move=(x,z)=>{
          const length=hypot(x-grazing.x,z-grazing.z);
          assert(abs(length-.081)<1e-7);
          assert(hypot(x-post.x,z-post.z)>.8619);
          return true
       };
       assert(!inquiry.edge(nose,nose.x,nose.z+.08,[post],t,()=>true));
       assert(!inquiry.edge(grazing,grazing.x,grazing.z+.081,[post],t,()=>false));
       assert(inquiry.edge(grazing,grazing.x,grazing.z+.081,[post],t,move));
       assert(!inquiry.behind(post,t,1,false));
       post.dist=before;returning=true;late++
    }
    if((post.inquiry?.rear?.bearing!=null)&&cos(post.dir)<-.68)faced=true;
    if(!post.inquiry&&!scout.inquiry)break
 }
 if(!expected||narrow){assert.equal(post.x,side*dx);assert.equal(post.z,0)}
 if(cut==='none'){
    assert(faced&&returning,'应该看另一边 '+[hz,side,narrow,cut]);
    assert(!post.inquiry&&hypot(post.x-side*dx,post.z)<.25);
    back++
 }
 first+=+!expected;
 runs++
}
assert(turn<15,'守路时横移');
console.log('PASS 分头照看',runs,'回到原岗',back,'不能协同',first,'回身中',late,'步向最大偏角',turn.toFixed(2))
