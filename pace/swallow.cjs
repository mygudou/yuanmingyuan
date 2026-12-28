'use strict';
// The save remembers a stop on the reel. Keep the continuous part
// (wind, tugs, turn of the handle) out of the file.
const assert=require('node:assert/strict'),fs=require('node:fs');
const source=n=>fs.readFileSync(__dirname+'/../campaign/'+n+'.js','utf8');
const [paper,oars]=new Function(source('swallow')+'\n'+source('answerboat')+'\nreturn [GardenSwallow,GardenOars]')();
const {abs,min,max,hypot}=Math;
let frames=0,lifts=0,top=0,low=Infinity,tilt=0,knots=0;
for(const hz of [8,13,16,24,30,60,72,120])for(const at of [0,41,193,889]){
  const reel=paper.make(),book=oars.blank();
  const tick=t=>{
     let last={...reel.pose()};
     for(let i=0;i<Math.ceil(t*hz);i++){
        const k=reel.tick(1/hz);
        assert(k.line>=0&&k.line<=paper.limit&&k.open>=0&&k.open<=1);
        assert(abs(hypot(k.x,k.z,k.y-paper.top)-k.span)<1e-9);
        assert(abs((k.span-3.28)-.116*k.line)<1e-9);
        assert(k.z<-1.7&&k.y>1.15&&k.y<32.5);
        assert(abs(k.lean)<1.25&&abs(k.roll)<57.01);
        assert(abs(k.line-last.line)<=57.001/hz);
        if(!k.turn)assert(Number.isInteger(k.line));
        top=max(top,k.y);low=min(low,k.y);tilt=max(tilt,abs(k.lean));
        last={...k};frames++
     }
     return last
  };
  const cmd=(key,verb)=>{
      assert.equal(reel.handle(book,key),verb);
      assert(oars.valid(book))
  };
  const up=()=>cmd('KeyU','放高'),down=()=>cmd('KeyY','收线');
  assert.equal(reel.reset(book,at).line,58);
  cmd('KeyF','');assert.equal(book.kite,undefined);
  tick(1.43);up();tick(.93);
  cmd('KeyU','系住');
  const first=tick(.93);
  assert(first.line>90&&first.line<125&&first.line===book.kite.line);
  const paused=JSON.parse(JSON.stringify(book));
  assert.equal(reel.reset(paused,at+15.53).line,first.line);
  down();tick(.51);cmd('KeyY','系住');
  assert(book.kite.line>40&&book.kite.line<first.line);
  // Reverse a turning reel in both directions, then let go.
  up();tick(.75);down();const returned=tick(3.5);
  assert(!reel.active()&&!returned.line&&!returned.open);
  cmd('KeyY','取线头');assert.equal(book.kite.knot,1);
  cmd('KeyY','放回线头');assert.equal(book.kite.knot,0);
  cmd('KeyY','取线头');up();tick(1.1);down();tick(.6);up();
  assert.equal(tick(7.6).line,240);
  assert.equal(book.kite.knot,1);
  for(let j=0;j<3;j++){
     cmd('KeyU','牵一下');cmd('KeyU','');
     assert(tick(1.02).pull>.91);
     assert.equal(tick(1.2).pull,0);
     assert.equal(book.kite.line,240);
     lifts++
  }
  book.kite.knot=2;book.kite.seen=2;
  down();tick(6);cmd('KeyY','');
  assert.equal(book.kite.knot,2);
  assert.deepEqual(reel.command(book),['放高','']);
  // A quick double tap on the first frame can legitimately tie
  // at either end. The second key must never give a second knot.
  for(const line of [0,1,2,58,239,240]){
     const note={...book,kite:{line,knot:1,seen:1}};
     const k=reel.reset(note,at);
     assert.equal(k.line,line);
     const key=line===240?'KeyY':'KeyU';
     reel.handle(note,key);reel.handle(note,key);tick(.31);
     assert.equal(note.kite.line,line);
     assert.equal(note.kite.knot,1);knots++
  }
}
assert(top>22&&tilt>.19);
console.log('PASS 纸燕',frames,'帧，牵线',lifts,'系住',knots,'高度',low.toFixed(2),top.toFixed(2),'最大侧倾',tilt.toFixed(2))
