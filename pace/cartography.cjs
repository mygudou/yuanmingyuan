'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=function audit({nav,plan}){
 const code=['guide','survey','cartography'].map(key=>fs.readFileSync(path.resolve(__dirname,'../campaign/'+key+'.js'),'utf8')).join('\n');
 const make=new Function(code+'\nreturn makeGardenCartography')();
 const atlas=make(nav,{free:()=>true},plan);
 const solve=(...args)=>{
   const job=atlas.planPath(...args);
   let step;
   do{step=job.next()}while(!step.done);
   return step.value
 };
 const p={x:669,z:1238,y:nav.floor(669,1238)};
 if(process.env.FROM_SITE){
   const origin=atlas.sites.find(q=>q.name===process.env.FROM_SITE);
   assert(origin);const start=solve(p,origin.px,origin.py);
   p.x=start.x;p.z=start.z;p.y=nav.floor(p.x,p.z);
 }
 const landings=[];
 let bad=[],elapsed=[],count=0,sections=0,distance=0,noPath=[];
 assert.equal(solve(p,Infinity,0),null);assert.equal(solve(p,-10,1600),null);
 const start=performance.now();
 const sites=atlas.sites.slice().sort((a,b)=>a.px-b.px);
 for(const dest of sites){
   const t=performance.now(),r=solve(p,dest.px,dest.py);
   elapsed.push(performance.now()-t);
   if(elapsed.at(-1)>200)console.log('long',dest.name,Math.round(elapsed.at(-1)),'ms');
   if(!r){noPath.push(dest.name);continue}
   count++;distance+=r.distance;
   landings.push([dest.name,r.x,r.z,Math.round(r.gap),Math.round(r.distance),dest.px,dest.py]);
   let height=p.y;
   for(let i=1;i<r.path.length;i++){
     sections++;
     const a=r.path[i-1],b=r.path[i],d=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(d/(.047+((i*7+count)%11)*.005));
     for(let j=1;j<=n;j++){
       const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;
       if(!nav.clear(x,z,height,.4)){
         bad.push([dest.name,i,a,b,+x.toFixed(2),+z.toFixed(2),height,nav.floor(x,z,height)]);height=nav.floor(...b);break
       }
       height=nav.floor(x,z,height)
     }
   }
   if(/大宫门|海岳开襟|万方安和|蓬岛瑶台|福海$|正大光明|九洲清晏|狮子林|绮春园宫门|远瀛观/.test(dest.name))
     console.log('实测',dest.name,r.x,r.z,'路长',Math.round(r.distance),'段',r.path.length-1,'距选点',Math.round(r.gap),'求路',elapsed.at(-1).toFixed(1),'ms')
 }
 if(process.env.LANDINGS)fs.writeFileSync(process.env.LANDINGS,JSON.stringify(landings));
 if(process.env.SURVEY_ERRORS)fs.writeFileSync(process.env.SURVEY_ERRORS,JSON.stringify(bad));
 elapsed.sort((a,b)=>a-b);
 console.log('测',count+'/'+sites.length,'处',Math.round(distance/1000),'km',sections,'段，未通',noPath,'不可走',bad.length,JSON.stringify(bad.slice(0,7)));
 console.log('用时',Math.round(performance.now()-start),'毫秒，计算中位',Math.round(elapsed[elapsed.length>>1]),'最长',Math.round(elapsed.at(-1)));
 assert.equal(noPath.length,0);assert.equal(bad.length,0)
}
