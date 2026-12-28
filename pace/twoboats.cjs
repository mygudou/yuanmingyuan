'use strict';
// The slip is still water. Use the two real boat controllers, even
// when the player gives up the invitation to row off in mid-pass.
const fs=require('node:fs'),assert=require('node:assert/strict');
const get=n=>fs.readFileSync(__dirname+'/../campaign/'+n+'.js','utf8');
const [lake,oars,crew]=new Function(get('waters')+'\n'+get('answerboat')+'\nreturn [GardenWaters,GardenOars,makeAnswerBoat]')();
let crossings=0,returns=0,coast=0;
function launch(book,dt,i=0){
  const pos={},water={pos,clear:()=>true,place(x,z,a,speed=0){Object.assign(pos,{x,z,a,speed,rate:0,lean:0})},
     input(v){this.speed=v[0]*5.5},
     step(dt){pos.speed=this.speed||0;pos.x+=pos.speed*dt*Math.sin(pos.a);pos.z+=pos.speed*dt*Math.cos(pos.a)}};
  const sail=lake.crossing(water,{floor:()=>0,clear:()=>true},{free:()=>true});
  const pier=lake.piers[i];
  sail.place(pier);
  const other=crew(book,sail,water,pier,{play(){}});
  const lines=[];
  function wait(t,go=0){
     for(let n=0;n*dt<t;n++){
        other.move(dt,1,go,0,false);other.tick(dt,false,false,false);
        assert(oars.valid(book));
        if(other.words&&other.words!==lines.at(-1))lines.push(other.words)
     }
     return other.status()
  }
  const hand=()=>{
     const keys=[];other.prompt(keys,true,false,!!sail.berth(),false,true);
     assert.equal(new Set(keys.map(a=>a[0])).size,keys.length);
     return keys.find(k=>k[0]==='KeyY')?.[1]||''
  };
  const press=key=>other.press('Key'+key);
  return {other,wait,hand,lines,press}
}
for(const dt of [.016,.033,.04,.064,.097,.125,.21]){
  for(const line of [0,141,142,240]){
     for(const i of [0,1,2]){
        const old=oars.blank(),{hand,wait,press}=launch(old,dt,i);
        assert.equal(hand(),'');assert(!press('Y'));wait(5.7);assert(!old.kite);
        const stored={...oars.blank(),kite:{line,knot:1,seen:0}};
        const trip=launch(stored,dt,i);
        assert.equal(trip.hand(),i?'':'送线头');
        if(i)assert(!trip.press('Y'));
        trip.wait(3.1);
        assert.equal(stored.kite.knot,1);
        assert(trip.press('F'));trip.wait(18.1);
        assert.equal(stored.kite.knot,1);
        assert.equal(stored.kite.seen,line>=142&&!i?1:0);
        assert(!trip.hand());coast++
     }
     for(const ahead of [.31,.97,1.77,2.19]){
        const book={...oars.blank(),kite:{line,knot:1,seen:0}};
        const {other,wait,hand,press}=launch(book,dt);
        assert(press('Y'));wait(ahead);
        assert.equal(hand(),'收回来');
        assert(press('Y'));assert(!hand());assert(other.thread.back);
        wait(2.11);assert.equal(hand(),'送线头');
        assert.equal(book.kite.knot,1);returns++
     }
     for(const method of ['still','together','resume','go']){
        let book={...oars.blank(),kite:{line,knot:1,seen:0}};
        let path=launch(book,dt);
        assert(path.press('Y'));
        if(method==='together'){path.wait(.58);assert(path.press('F'))}
        if(method==='go'){
           path.wait(4.06,1);assert.equal(book.kite.knot,1);
           assert(!path.other.thread.cord&&!path.hand());
           continue
        }
        path.wait(2.7);
        assert.equal(book.kite.knot,2);
        if(method==='resume'){
           book=JSON.parse(JSON.stringify(book));
           path=launch(book,dt)
        }
        path.wait(14.21);
        const {other,hand,lines,press,wait}=path;
        assert(!hand()&&!press('Y'));
        assert.match(lines.join('/'),/我打了两回。\/柳七.*小时候.*\/柳大娘.*该松手了/);
        assert(book.kite.seen&2);
        if(!other.joining)assert(press('F'));
        wait(12.28);assert.equal(book.kite.seen,line>=142?3:2);
        assert.equal(lines.filter(v=>v.includes('燕子飞过')).length,line>=142?1:0);
        const again=launch(book,dt);again.wait(18);
        assert(!again.hand()&&!again.press('Y')&&!again.lines.some(l=>l.includes('我打了两回')));
        crossings++
     }
  }
}
console.log('PASS 南岸牵缆',returns,'次收回，',crossings,'次认结，',coast,'次留在身边')
