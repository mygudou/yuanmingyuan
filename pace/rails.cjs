'use strict';
// Cross the last bridge to Wan Fang An He with a slightly biased aim.
// The stick and W stay down. There is no reset or alternate route.
const assert=require('node:assert/strict');
module.exports=async function rails(engine,api){
 const {story}=engine;
 const {play,press,tap,look,step,reset,dt,pad}=require('./roam.cjs').pilot(engine,api);
 const {events}=require('./route.cjs').journey(),picker=require('./migration.cjs').filePicker(story,api);
 const {max,min,abs,hypot,sin,cos,atan2}=Math;
 const id=50,index=events.findIndex(e=>e.id===id),{arc}=events[index];
 const slot={index,leg:0,found:1,elapsed:272,chapterTime:25,kills:0,saved:0,loot:0,safe:81,marks:0,ride:false,weapon:'rifle',streak:0,completed:false};
 const n=x=>Math.round(x*1000)/1000;
 const offsets=[.54,.71,.82,.4,.35,.92,.29,.2,.04,-.49,-.69,-.83,-.94,-1.012,-1.198,-1.27,-1.45,1.08,1.25,1.37];
 let crossed=0,most=0;
 for(const offset of offsets){
   reset();story.actions.quit();
   assert(await picker.select({game:'圆明三园·最后一骑',version:4,chapter:arc+1,best:arc,slot}));picker.op('ApplySave');
   story.actions.continue();story.actions.next();
   let q=play(35,v=>v.mode==='play'&&!v.transit&&!v.moment);
   assert(q.id===id&&!q.ride);
   const reserve=q.stock;
   tap('KeyC');
   let leg=0,stuck=0,near=0,slow=0,first;
   const marks=[[419.1,681.965],[419.225,682.957],[431.74,683+offset],[431.46,684.565],[429.655,685.916],[429.8,689.86]];
   for(let t=0;t<27&&q.mode==='play';t+=dt){
     const {x,z}=q.p;
     if(!leg&&x>=418.935)leg++;
     if(leg===1&&z>=682.81)leg++;
     if(leg===2&&x>=431.245)leg++;
     if(leg===3&&z>=684.428)leg++;
     if(leg===4&&z>=685.762)leg++;
     if(leg===5&&z>688.3)break;
     if(leg===2&&x>422){
       stuck=max(stuck,q.navBlock);
       if(q.p.speed<.49)slow+=dt;
       if(x>429)first??=t;
       if(first!=null)near=t-first
     }
     const [X,Z]=marks[leg];
     const h=atan2(X-x,z-Z)-q.yaw,d=atan2(sin(h),cos(h));
     if(abs(d)>.003)look(max(-113,min(113,d/.00255)),0);
     press('KeyW',abs(d)<(leg===1||leg===3?.132:.298));
     q=step()
   }
   reset();
   const done=q.p.z>688.28;
   if(done)crossed++;
   assert.equal(q.p.hp,100);
   assert.equal(q.stock,reserve);
   assert.equal(q.shotCount,0);
   most=max(most,stuck);
   console.log(pad?'屏':'鼠',reserve,offset,'到',leg,n(q.p.x),n(q.p.z),done?'过':'停','挡',n(stuck),'慢',n(slow),'用',n(near),'余血',q.p.hp);
 }
 console.log('过桥',crossed,offsets.length,n(most));
 assert.equal(crossed,offsets.length);
 assert(most<.42)
}
