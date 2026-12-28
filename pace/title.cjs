'use strict';
// Exercise the same title scheduler and sRGB transfers as the garden.
// The check reads only the template. No game or second renderer is opened.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../garden/garden.html.in'),'utf8');
function load(begin,end,value){
 const a=source.indexOf(begin),b=source.indexOf(end,a+begin.length);
 assert(a>0&&b>a,begin);
 return new Function(source.slice(a,b)+'\nreturn '+value)()
}
const picture=load('function gardenMenuPicture(){','const gardenMenuDue=','gardenMenuPicture');
for(const fps of [15,20,24,30,48,50,60,72,75,90,100,120,144,165,240]){
 const due=picture(),frames=[0,0],step=1000/fps;
 for(let i=0;i<36*fps;i++){
   const now=i*step;
   if(due(now,i===0,false))frames[+(i>=12*fps)]++
 }
 assert(Math.abs(frames[0]-12*Math.min(30,fps))<=2,JSON.stringify({fps,frames}));
 assert(Math.abs(frames[1]-24*15)<=2,JSON.stringify({fps,frames}));
 assert(due(36000,false,true),'window switched out');
 assert(!due(36000+step,false,true));
 assert(due(39000,true,true),'resize');
 assert(!due(60000,false,true),'keep still');
 assert(due(60010,false,false),'focus');
 assert(due(60011,true,false),'new title');
 assert(!due(60012,false,false),'same frame');
 assert(due(60275,false,false),'slow frame');
 assert(!due(60276,false,false),'never play catch-up')
}
assert.match(source,/if\(!document\.hidden&&episode\.mode==="intro"\)\{\s*const still=/);
const convert=load('function gardenLinearChannel(e)','function Gj(e)','Xu');
const ref=x=>x<.04045?x*.0773993808:Math.pow(x*.9478672986+.0521327014,2.4);
let n=0;
function compare(x){assert.equal(convert(x),ref(x),String(x));n++}
for(const x of [Infinity,-Infinity,NaN,-0,0,.04045,1.2,10000])compare(x);
for(let i=0;i<256;i++){
 const x=i/255;
 compare(x);compare(x+Number.EPSILON);compare(x-Number.EPSILON)
}
for(let i=-1801;i<65710;i++)compare(i/65535);
console.log('标题绘制节奏 15 种刷新率，切窗、缩放、慢帧，逐值校验',n,'个颜色分量')
