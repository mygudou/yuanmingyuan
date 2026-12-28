'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const script=fs.readFileSync(__dirname+'/../campaign/options.js','utf8');
function load(value,deny=false){
   let data=JSON.stringify(value);
   const store={
      getItem(key){assert.equal(key,'menu');return data},
      setItem(key,v){
         assert.equal(key,'menu');
         if(deny)throw new Error('页面模式');
         data=v
      }
   };
   const context=vm.createContext({localStorage:store,window:{},document:{createElement(){
      return {children:[],dataset:{},setAttribute(){},append(node){this.children.push(node)}}
   }}});
   return ()=>vm.runInContext(script+'\nmakePreferences("menu")',context)
}
for(const start of [0,1]){
   for(const assist of [0,1])for(const mini of [0,1])for(const line of [0,1])for(const aid of [0,1]){
      const saved={difficulty:start,assist,mini,line,aid,steadyAim:2,slowAim:3,followShot:1};
      const read=load(saved);
      let p=read();
      const compare=()=>{
         for(const key in saved)assert.equal(p.values[key],saved[key],key);
      };
      compare();assert.equal(p.aimFor(start),assist);
      for(const k of [-1,3,NaN,null,'1',.5,start])assert.equal(p.chooseDifficulty(k),false);
      assert(p.chooseDifficulty(2));
      for(const key of ['assist','mini','line','aid'])assert.equal(p.values[key],0);
      p=read();assert.equal(p.values.difficulty,2);
      assert(p.chooseDifficulty(1-start));assert.equal(p.values.assist,start);
      for(const key of ['mini','line','aid','steadyAim','slowAim','followShot'])assert.equal(p.values[key],saved[key]);
      const controls={};
      p.options({append(el){Object.defineProperty(el,'append',{value:b=>{controls[el.textContent]=b}})}},()=>{});
      controls['无障碍 · 轻微吸附'].onclick();
      assert.equal(p.values.assist,1-start);
      for(let i=0;i<3&&p.values.difficulty!==start;i++)controls['交战强度'].onclick();
      compare();p=read();compare();assert.equal(p.aimFor(1-start),1-start)
   }
}
const old=load({difficulty:0})(),damaged=load({difficulty:2,comfort:{road:[1,2,3],aim:['1',1]}})();
assert.equal(old.values.assist,1);
damaged.chooseDifficulty(1);assert(!damaged.values.assist&&!damaged.values.aid);
// Only the labels after the heading are valid choices. A damaged
// preference must not make the extra actions or crosshair disappear.
for(const value of [-4,-1,null,3,4,'1',.2]){
   const from=load({handLayout:value})(),other=load({assist:-1,difficulty:-1})();
   assert.equal(from.values.handLayout,0);
   assert.equal(other.values.difficulty,1);assert.equal(other.values.assist,0)
}
for(const start of [0,1,2]){
   const read=load({handLayout:start,difficulty:2});
   const p=read(),buttons={};
   p.options({append(el){el.append=b=>{buttons[el.textContent]=b}}},()=>{});
   const button=buttons['触屏随身动作'];
   for(let step=0;step<4;step++){
      assert(!button.disabled);
      const v=(step+start)%3;
      assert.equal(p.values.handLayout,v);
      assert.equal(read().values.handLayout,v);
      assert(button.textContent.startsWith(['练枪时收起','开场收起','全部展开'][v]));
      button.onclick();buttons['交战强度'].onclick()
   }
}
assert.equal(old.values.handLayout,0);
const guest=load(null,true)();assert(guest.chooseDifficulty(0));assert(guest.values.assist);
console.log('PASS 从首页和设置切换交战强度，同步默认值，保留两档瞄准习惯和路线提示。32 种组合，含重开、旧版、损坏和仅限本页。');
