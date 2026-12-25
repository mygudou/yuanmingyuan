'use strict';
// The check is deliberately independent of the gate orientation. Rooms
// and people stay in the same places relative to a gun as the view turns.
const assert=require('node:assert/strict');
const E=new Function(require('node:fs').readFileSync(__dirname+'/../campaign/evasion.js','utf8')+';return GardenEvasion')();
const {sin,cos,hypot,PI,abs}=Math;
let steps=0,lost=0;
for(let i=0;i<24;i++){
   const a=i*PI/12,c=cos(a),s=sin(a);
   const p=Object.freeze({x:669,z:1200,y:.03});
   const local=(x,z)=>[(x-p.x)*c+(z-p.z)*s,(z-p.z)*c-(x-p.x)*s];
   const at=(x,z)=>({x:p.x+c*x-s*z,z:p.z+s*x+c*z});
   const gun=Object.freeze({...at(0,-15),hp:100,warning:1.28});
   for(const yaw of [a,a-PI/3,a+PI/2,a+PI]){
     function go(free=()=>p.y,hidden=()=>false,team=[]){
       let passes=0;
       const mark=E.step(p,yaw,gun,[gun,...team],(x,z,h)=>{passes++;return free(...local(x,z),h)},(x,z,h)=>hidden(...local(x,z),h));
       assert(passes>0&&passes<=156);
       steps++;
       if(mark){
          const {dir,reach}=mark;
          assert(reach>=1.62&&reach<2.61);
          const [x,z]=local(p.x+reach*sin(dir),p.z-reach*cos(dir));
          assert(Math.abs(x)>=1.62);
          assert.equal(mark.cover,hidden(x,z,p.y));
          for(let t=.1;t<reach+.0001;t+=.1)assert(Number.isFinite(free(x*t/reach,z*t/reach,p.y)));
          return {...mark,x,z}
       }
       return null
     }
     const plain=go();assert(plain.x< -2.54&&abs(plain.z)<.001);
     // Cover and bodies decide who gets the open lane. A dead man
     // doesn't reserve it. Don't step off a low wall to save a few cm.
     assert(go(undefined,(x,z)=>x>2).x>2);
     for(const side of [-1,1]){
        const e=Object.freeze({hp:100,...at(1.43*side,0)});
        assert(go(undefined,undefined,[e]).x*side< -2.5);
        assert(go(undefined,undefined,[{...e,hp:0}]).x< -2.5);
        assert(go((x,z)=>x*side>1?.44:p.y).x*side< -2.5);
        assert(go((x,z)=>x*side>1?NaN:p.y).x*side< -2.5);
        const between=go((x,z)=>abs(x)>1.24&&z*side<.54?NaN:p.y);
        assert(between&&abs(between.x)>2&&between.z*side>1.18)
     }
     assert(!go((x,z)=>abs(x)>1.37?NaN:p.y));
     assert(!go((x,z)=>hypot(x,z)>.7?p.y-.31:p.y));
     assert(!go((x,z)=>p.y+hypot(x,z)*.39));
     assert(!E.step(p,yaw,at(0,-1.9),[],()=>p.y,()=>false));
   }
   const mark=E.crossing(gun,p,3);
   assert(!E.crossing({...gun,warning:.5},p,3));
   assert(!E.crossing({...gun,...at(0,-2.98)},p,3));
   for(const hz of [15,20,30,48,60,90,120,144,165,240]){
      for(const sign of [1,-1]){
         let saw=0;
         for(let j=1;j<=hz;j++){
            const t=j/hz,x=sign*Math.min(2.52,t*7.3),u=at(x,0);
            if(E.escaped(mark,u,3+t,1.28-t)){assert(t>=.199&&t<=.521);saw++}
            assert(!E.escaped(mark,at(0,x),3+t,1.28-t));
            assert(!E.escaped(mark,at(x*.39,0),3+t,1.28-t));
            assert(!E.escaped(mark,u,3+t,.50));
            assert(!E.escaped(null,u,3+t,1.28-t));
         }
         assert(saw>0);lost++
      }
   }
}
console.log('PASS 宫门侧闪选路',steps,'次，跨过照门',lost,'组')
