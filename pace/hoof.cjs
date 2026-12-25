'use strict';
// Two files hear a second whinny. The scout can check the verge
// while his partner keeps watch. Only trust movement actually made.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=['patrol','guide','inquiry','inspection'].map(n=>fs.readFileSync(__dirname+'/../campaign/'+n+'.js','utf8')).join('\n');
const [make,walk,inspect]=vm.runInNewContext(source+'\n;[makeGardenInquiry,GardenPatrol.walk,GardenInspection]',{performance});
const {hypot,sin,cos,PI,atan2,abs}=Math;
let groups=0,knees=0,hints=0,maxAngle=0;
for(const hz of [15,16,25,30,60,90])for(const angle of [.873,-2.437,0,PI/2])
for(const scenario of ['together','across','railing','outside','single','wide','wall','side','cover','shot','blocked']){
  const same=scenario==='together'||scenario==='cover';
  const along=scenario==='wide'?11.65:same?-7.1:scenario==='railing'?12.23:scenario==='outside'?14:9.8;
  const point=(t,s=0)=>({x:49+sin(angle)*t+cos(angle)*s,z:42+cos(angle)*t-sin(angle)*s});
  const bank=point(0),edge=scenario==='side'?[2.43,13.12]:[along,scenario==='cover'?.84:0];
  const terrain={clear:()=>scenario!=='blocked',floor:()=>0},gates={free:()=>true};
  const man=(i,where)=>({...where,idx:i,order:'scout',dir:angle,y:0,hp:100,cover:0,blocked:0,move:0,alarm:false,pattern:.7*i,
    side:i?1:-1,drawnTo:8,whinny:{...bank,at:-11},search:[bank.x,bank.z]});
  const a=man(0,point(scenario==='wide'?-10.65:-3.7,.22)),b=man(1,point(...edge)),men=[a,b];
  if(scenario==='single')b.whinny=null;
  const inquiry=make(terrain,gates);
  const advance=(e,x,z,v,dt,floor)=>walk(e,x,z,v,dt,terrain,gates,men,{x:9,z:1},floor);
  const sees=()=>scenario!=='wall';
  const works=!['wall','wide','single','side','outside'].includes(scenario);
  inquiry.issue(men,'horse',bank,0,null,sees);
  assert.equal(!!b.inquiry?.rear,works,scenario);
  const prev={...a},original={...a};let stooped=0,spoke=false,tracking=false;
  for(let frame=1;frame<=hz*24;frame++){
    const t=frame/hz;
    if(t>5.1&&scenario==='shot')a.alarm=true;
    for(const e of men)if(e.inquiry)inquiry.tick(e,t,1/hz,advance);
    const length=hypot(prev.x-a.x,prev.z-a.z);
    assert(length<2.18/hz,scenario+' footstep '+length);
    if(length>.0002){
       const heading=atan2(a.x-prev.x,a.z-prev.z)-a.dir;
       maxAngle=Math.max(maxAngle,abs(atan2(sin(heading),cos(heading))))
    }
    Object.assign(prev,a);
    a.dist=1.88;a.clear=true;
    const p={x:a.x-1.88*sin(a.dir),z:a.z-1.88*cos(a.dir)};
    if(a.inquiry?.trail){
       assert(works);
       tracking=true;
       if(a.stoop>.61&&a.inquiry.phase==='inspect'){
          stooped++;
          const hint=inspect.onRising(men,p,t,0,true);
          if(/蹄印/.test(hint)){hints++;spoke=true}
          assert(!inquiry.atWork(a,t,.19));
          assert(!inquiry.atWork(a,t,-.77));
          assert(!inquiry.atWork({...a,alarm:true},t,2.81));
          assert(!inquiry.atWork({...a,stun:1},t,2.81));
          assert(!inquiry.atWork({...a,exam:{}},t,2.81));
          assert.equal(inspect.onRising([{...a,clear:false}],p,t,0,true),'');
          assert.equal(inspect.onRising(men,p,t,.49,true),'');
          if(t-a.inquiry.time>a.inquiry.trail-1.26){
             assert.match(hint,/回头/);continue
          }
          assert.match(inspect.onRising(men,p,t,0,false),/蹲低/);
          if(a.inquiry.border){
             assert(inquiry.atWork(a,t,2.83));
             const face={x:2*a.x-p.x,z:2*a.z-p.z};
             assert.match(inspect.onRising(men,face,t,0,true),/面朝/);
             knees++
          }
       }
    }
    if(!a.inquiry&&!b.inquiry)break
  }
  if(['together','across','cover','railing'].includes(scenario)){
     assert(tracking&&spoke&&stooped>hz*4,scenario+' '+hz);
     assert(hypot(a.x-original.x,a.z-original.z)<.29);
  }
  assert(!a.inquiry&&!b.inquiry);
  groups++
}
assert(maxAngle<.26);
console.log('PASS 查蹄印',groups,'低头',knees,'提示',hints,'最大走向偏差',(maxAngle*180/Math.PI).toFixed(1))
