'use strict';
const assert=require('node:assert/strict');
// Keep the campaign slot occupied throughout each ride.
module.exports=(engine,api)=>{
 const {story}=engine,{localStorage}=api;
 const pilot=require('./roam.cjs').pilot(engine,api);
 const {play,tap,reset,state,find,start}=pilot;
 const button=k=>find('st'+k).onclick();
 const book='threeGardens.rider.1860.solo';
 const previous=()=>{
   start();play(.4);story.actions.quit();
   const text=localStorage.getItem(book);assert(text);return text
 };
 const last=previous();
 const check=()=>assert.equal(localStorage.getItem(book),last);
 function leave(){
   reset();tap('Escape');assert.equal(state().mode,'pause');button('Quit');
   assert.equal(state().mode,'intro');check()
 }
 function begin(k){
   reset();button('Ramble');button(k?'From'+k:'ReturnTo');
   const q=play(.7);assert(q.ramble.active);assert.equal(q.mode,'play');assert(!q.moment&&!q.chart&&!q.fork&&!q.ready);
   assert.equal(q.route.length,0);check();return q
 }
 return {...pilot,leave,begin,record:()=>JSON.parse(localStorage.getItem(book+'.ramble'))}
}
