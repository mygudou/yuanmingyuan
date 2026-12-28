'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict');
// Pin heights to the previous two-field implementation, including the water mask.
const root=__dirname+'/../garden/';
const html=fs.readFileSync(root+'garden.html.in','utf8');
function slice(a,b){
 const start=html.indexOf(a),end=html.indexOf(b,start+a.length);
 assert(start>0&&end>start);return html.slice(start,end)
}
const {DtA,GfA,BfA}=new Function(slice("function DtA(","function Kg(")+slice("function BfA(","var mr=")+"\nreturn {DtA,GfA,BfA}")();
const raw=zlib.inflateSync(fs.readFileSync(root+'assets/083.zlib'));
const source=new Uint8Array(raw);
const w=2688,h=1856;
assert.equal(source.length,2*w*h);
DtA(source);GfA(source,w,h);
const hash=()=>require('node:crypto').createHash('sha256');
const small=hash();
let seed=241227,count=0;
for(let n=0;n<180;n++){
 const x=2+n%39,y=2+n%31,m=new Uint8Array(2*x*y);
 for(let j=0;j<m.length;j++)m[j]=((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24)*(j%2?1:.25);
 const before=m.slice();
 const changed=BfA(m,x,y,(n%21-10)/7);
 let found=0;
 for(let k=0;k<x*y;k++){
   const c=k%x,r=Math.floor(k/x);
   assert.equal(m[2*k+1],before[2*k+1]);
   if(m[2*k]!==before[2*k]){
      assert(r>=2&&r<y-2&&c>=2&&c<x-2);
      found++
   }
 }
 assert.equal(found,changed);
 count+=found;small.update(m)
}
assert.equal(count,36274);
assert.equal(small.digest('hex'),'618c87f48ecd917a1cf021d01eaa6b9456041a1e7ba8b88f5ceea96e843702f6');
assert.equal(BfA(source,w,h,-.85),402286);
assert.equal(hash().update(source).digest('hex'),'ea1f8280c249b03b431292816c36cc72a2f6777379eede3bcb43ac57e56f87a7');
console.log('岸线 180 组边界与三园全图',w*h,'点，402286 处起伏、水线与材质逐字节相同');
