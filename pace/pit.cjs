'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=['raiders','memory','shoe','checkpoints','bridle','apricot'].map(k=>
   fs.readFileSync(__dirname+'/../campaign/'+k+'.js','utf8')).join('\n');
const {A,B,valid,kit,draw}=vm.runInNewContext(code+'\n({A:GardenApricot,B:GardenBridle,valid:validGardenRecord,kit:gardenRecord,draw:gardenPitPrint})');
let calls=0,turns=0;
for(const difficulty of [0,1,2]){
 const plain=kit(difficulty);
 assert(valid(plain));assert(!A.note(plain));assert(!A.site(plain).length);
 for(const data of [null,false,1,[],{},'','carry','Pit','echo ','home\n','<button>','pit/home','p','木哨']){
   assert(!valid({...plain,apricot:data}))
 }
 for(const ink of ['', 'B1'])for(const album of ['','B','b']){
   if(!ink&&album==='b')continue;
   const found={...plain,...(ink?{ink}:{}),...(album?{album}:{})};
   assert(valid(found));assert.equal(A.site(found).length,+(!!(album||ink)));
   for(const apricot of ['pit','home','echo']){
      const picked={...found,apricot};
      assert(valid(picked));assert.equal(A.site(picked).length,0);assert(valid(JSON.parse(JSON.stringify(picked))));
      assert.match(A.note(picked).company,/杏核/);turns++;
      for(const distance of [0,8,15.01,23,31.9,32,52,63.9,64,72]){
         assert.equal(A.hears(picked,distance),distance<64);
         assert.equal(A.hears(found,distance),distance<32);
         for(const trust of [.12,.42,.63,1])for(const fire of [true,false])for(const urgent of [true,false]){
            const pause=B.call({distance,fire,urgent,trust,panic:.81});
            const altered=A.wait(picked,pause);
            assert.equal(A.wait(found,pause),pause);
            assert(altered>=0&&altered<=.62);
            if(pause<0)assert(altered>0);
            if(!pause||urgent)assert.equal(altered,0);
            if(pause>0)assert(altered<=pause);
            calls++
         }
      }
   }
 }
}
assert.match(A.note({apricot:'pit',willow:'call'}).words,/田叔/);
assert.match(A.note({apricot:'pit',album:'b'}).words,/补丁|蓝布/);
assert.match(A.note({apricot:'home'}).words,/肩头/);
assert.match(A.note({apricot:'echo'}).words,/先听/);
assert.notEqual(draw(true),draw(false));
for(const face of [draw(true),draw(false)]){
 assert.match(face,/^<svg .*<\/svg>$/s);
 assert(!/foreignObject|href=|onload=|script/.test(face));
}
console.log('杏核哨',turns,'种发现次序与旧进度，唤马距离、惊吓、信任与急唤',calls,'组通过');
