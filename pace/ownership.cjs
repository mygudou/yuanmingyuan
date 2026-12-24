'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=['knocker','memory','checkpoints'].map(name=>fs.readFileSync(__dirname+'/../campaign/'+name+'.js','utf8')).join('\n');
const {marks,read,pack}=vm.runInNewContext(src+
  '\n;({marks:GardenKnocker,read:validGardenRecord,pack:gardenRecord})');
const base=pack(),paper=marks.stockPage;
let cases=0,paths=0,old=0;
const wrong=[null,undefined,NaN,'0','4',true,{},1,3,-2,6,128,256,2.71,[]];
assert(read(base)&&!paper(base));
for(const id of [0,2,4]){
 const cut=marks.signs[id/2],name=marks.given(id),other=(id+2)%6;
 const wood=marks.plate(id,false),print=marks.plate(id,true);
 assert.equal(marks.plate(id,true),print);
 assert(!print.includes('NaN')&&print.includes('pencil')&&wood!==print);
 for(const [x,y,a,b] of cut){
    const mark='M'+x+' '+y+'L'+a+' '+b;
    for(const drawing of [wood,print]){
       assert.equal(drawing.split(mark).length-1,drawing===print?2:4);
       paths++
    }
 }
 for(const disarmed of [true,false]){
    const prior={...base,salvaged:4,reserve:15,improved:true,
       ...disarmed?{disarmed:[id]}:{fallen:[id],witness:[null]}};
    assert(read(prior)&&!paper(prior));old++;
    for(const stockOwner of [...wrong,other]){
       assert(!read({...prior,stockOwner}));
       cases++
    }
    const current={...prior,stockOwner:id};
    assert(read(current));assert(read(JSON.parse(JSON.stringify(current))));
    assert(!read({...current,improved:false})&&!read({...current,salvaged:3}));
    const slip=paper(current);
    assert(slip&&slip.owner===id&&slip.mark===cut&&!slip.place.includes(name)&&!slip.words.includes(name));
    const spare={...current,disarmed:disarmed?[id,other]:[other],salvaged:9,watchman:'hands',salute:disarmed?id:other};
    assert(read(spare));assert.equal(paper(spare).owner,id);
    assert.equal(paper(spare).words.includes(name),disarmed);
    for(const n of [0,2,4]){
       const met={...base,disarmed:[n],watchman:'road',salute:n,improved:true,salvaged:6,stockOwner:id};
       assert.equal(read(met),id===n);
       if(n!==id){
          const different={...met,disarmed:[n,id],salvaged:8};
          assert(read(different));assert(!paper(different).markName)
       }
    }
 }
}
assert(!marks.plate(6,true)&&!marks.plate('4',false));
console.log('初见、交枪、拾枪、重见、补给，三个人的刻痕，旧档',old,'组，拒绝伪造',cases,'次，枪托、铁盖和拓片核对',paths,'笔');
