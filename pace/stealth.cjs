'use strict';
const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {stats,steps}=require('./route.cjs').summarize();
assert(stats.ceiling<=250,'出场上限 '+stats.ceiling);
assert(stats.peak<=8);
assert(steps.filter(s=>s.foes===0).length>50);
const source=['musket','stealth'].map(name=>readFileSync(path.join(__dirname,'../campaign/'+name+'.js'),'utf8')).join('\n');
const sense=vm.runInNewContext(source+'\nGardenVigil');
{
 const p={x:0,z:8},at={x:0,z:0,dir:0,hp:100,clear:true};
 const near={...at,z:2},other={...at,x:3};
 assert.equal(sense.witness([other,at,near],p,1),near);
 assert.equal(sense.witness([near,{...at,z:4,inquiry:{}}],p,1),near);
 for(const guard of [{clear:false},{onBeat:true,beatYaw:Math.PI},{dir:3.13},
                     {drawnTo:2},{hp:0},{retired:true},{disarmed:true},{departure:0},
                     {warning:.3},{stun:.6},{gateSign:{}},{z:-5},{alarm:true}]){
   assert.equal(sense.witness([{...at,...guard}],p,1),null)
 }
 const next={...near,dir:Math.PI,z:6};
 assert.equal(sense.witness([next],p,1),next);
 assert(!sense.witness([{...next,clear:false}],p,1))
}
assert(sense.hears('step',1.9,1.54)&&!sense.hears('step',2.1,1.54));
assert(sense.hears('step',1,.4)&&!sense.hears('step',1.9,.4));
assert(sense.hears('step',5.6,4.1)&&!sense.hears('step',6.1,4.1));
assert(sense.hears('step',6)&&sense.hears('step',6,null));
assert(sense.hears('gun',98,.4)&&sense.hears('china',21,.4));
// The same cloud hides a crossing line from both ends. Running clear
// exposes the player again even while smoke still hangs over the bridge.
{
 const cloud=vm.runInNewContext(readFileSync(path.join(__dirname,'../campaign/combatfx.js'),'utf8')+'\nmakeGardenSmoke()');
 const base={x:0,z:3},shore={x:0,z:22},player={x:0,z:0},past={x:0,z:8};
 // The icon tracks the actual drifting footprint, even when the
 // player turns or crosses the shrinking edge at a very low frame rate.
 for(const dt of [.008,.026,.04,.064,.078]){
    cloud.cast(base);
    assert.equal(cloud.read(player,0),'起烟');
    let inside=0,rim=0,fade=0;
    for(let i=1;i*dt<=9.4;i++){
       cloud.tick(dt);
       for(const d of [0,1.4,2.97,3.45,3.8,5.64,8.24]){
          const p={x:cloud.x+d,z:cloud.z};
          const label=cloud.read(p,0);
          assert.equal(['烟中','烟边','将散'].includes(label),cloud.inside(p));
          if(label==='烟中')inside++;
          if(label==='烟边')rim++;
          if(label==='将散')fade++;
          if(d>8&&i*dt>.41)assert.equal(label,'')
       }
       if(cloud.age>1&&cloud.age<8.5){
          const west={x:cloud.x-5,z:cloud.z};
          assert.equal(cloud.read(west,0),'烟在右');
          assert.equal(cloud.read(west,Math.PI),'烟在左');
          assert.equal(cloud.read(west,Math.PI/2),'烟在前');
          assert.equal(cloud.read(west,-Math.PI/2),'烟在后')
       }
    }
    assert(inside&&rim&&fade);assert.equal(cloud.read(base,0),'');
    cloud.clear();assert.equal(cloud.read(base,0),'')
 }
 cloud.cast(base);
 assert(!cloud.blocked(player,shore));cloud.tick(.34);
 assert(cloud.blocked(player,shore));
 assert(cloud.inside(base));assert(!cloud.inside(past));
 cloud.tick(.52);assert(cloud.inside(player));
 assert(cloud.blocked(shore,player));
 assert(!cloud.blocked(past,shore));assert(!cloud.blocked({x:5,z:1},{x:5,z:17}));
 cloud.tick(6);
 // The western edge blows into a new line while the eastern edge clears.
 assert(cloud.inside({x:-4.6,z:3}));assert(!cloud.inside({x:3,z:3}));
 assert(!cloud.blocked({x:3,z:-4},{x:3,z:23}));
 cloud.tick(2.14);assert(!cloud.blocked(player,shore));assert(!cloud.inside(base));
 cloud.cast(base);cloud.tick(.8);cloud.clear();assert(!cloud.blocked(player,shore));
 for(const mobile of [true,false])for(const far of [true,false])for(const active of [true,false]){
   const opts={mobile,far,active,bridge:true};
   assert.equal(/放烟|点烟/.test(sense.rush(opts)),active||!far);
   assert(!/放烟|点烟/.test(sense.rush({...opts,wait:.03})));
   assert.match(sense.rush({...opts,wait:25,inside:true}),/趁烟/);
   assert.match(sense.rush({...opts,wait:26,casting:true}),/趁烟/);
   if(mobile)assert(!/Shift|G/.test(sense.rush(opts)))
 }
 console.log('烟散、偏移、跑出烟圈、对穿视线与烟药未备时的键鼠和触屏提示通过')
}
const watch={role:'patrol',d:12,angle:.35,clear:true,light:.25,exposed:true,noise:false,difficulty:1};
assert(sense.sees(watch));
for(const weapon of ['rifle','pistol']){
   assert.ok(sense.shot(0,weapon,0)<sense.shot(0,weapon,1));
   assert.ok(sense.shot(0,weapon,2)>sense.shot(0,weapon,1));
   assert.equal(sense.shot(99,weapon,2),100)
}
assert.ok(sense.shot(0,'rifle',2)>=55);
assert.ok(sense.shot(0,'rifle',1)<55);
assert.ok(sense.pressure(60,5,2,false,1.54,true)<sense.pressure(60,5,2,false,2.34,false));
assert.ok(sense.pressure(60,5,2,true,1.54,true)>sense.pressure(60,5,2,false,1.54,true));
assert(!sense.sees({...watch,angle:2.3}));
assert(!sense.sees({...watch,clear:false}));
assert(!sense.sees({...watch,role:'looting',d:22,angle:.6}));
assert(!sense.sees({...watch,d:30,light:0}));
assert(sense.sees({...watch,d:30,light:1}));
assert(!sense.sees({...watch,exposed:false,d:9}));
for(const [kind,r] of [['gun',120],['step',6],['china',24],['horse',38],['timber',26]]){
 assert(sense.hears(kind,r));assert(!sense.hears(kind,r+.1));
}
{
 // An open bank and the three sorts of masonry that can mask low land.
 const bank={x:0,y:0,z:0};
 const bare=(x,z)=>z>.81?-1.5:0;
 const bed={land:bare},nav={floor:bare,blocked:()=>false};
 const edge=sense.waterEdge(bed,nav,-.85);
 const here=edge(bank);
 assert(here&&here.z>.8&&here.d<=1.85);
 assert.equal(edge(bank),here);
 assert.equal(edge({...bank,y:2}),null);
 assert.equal(sense.waterEdge(bed,{...nav,floor:()=>.21},-.85)(bank),null);
 assert.equal(sense.waterEdge({land:()=>-1.6},nav,-.85)(bank),null);
 for(const rail of [.64,1.36]){
    const wall=(x,z,y,r)=>Math.abs(z-rail)<r+.1;
    assert.equal(sense.waterEdge(bed,{...nav,blocked:wall},-.85)(bank),null)
 }
}
assert.equal(sense.conceal({ride:false,water:true,fallen:true}),'water');
assert.equal(sense.conceal({ride:false,fallen:true}),'fallen');
assert.equal(sense.conceal({ride:false}),'bow');
assert.equal(sense.conceal({ride:true}),'');
const veil=sense.veil();
veil.start('water');for(let i=0;i<150;i++)veil.tick(.04,false,false);
assert(veil.hidden);for(let i=0;i<120;i++)veil.tick(.04,false,false);
assert(!veil.hidden);assert(veil.wind>0);
veil.start('fallen');veil.tick(.04,true,false);assert(!veil.hidden);
veil.start('bow');veil.tick(.04,false,true);assert(!veil.hidden);
console.log('守兵感知、声音边界、潜水换气、装死与交涉中断通过，常驻',stats.planned,'含增援上限',stats.ceiling,'同场上限',stats.peak);

const witness={hp:100,dist:11,clear:true,angle:1,armed:false};
for(const changed of [{hp:0},{clear:false},{dist:14.01},{angle:1.43},{armed:true}])
 assert.equal(sense.mayYield({...witness,...changed}),false);
assert.equal(sense.mayYield(witness),true);
for(const dt of [.016,.04,.078]){
 const a=sense.veil();
 function run(t,k=true){
   let completed=0;
   for(let i=0;i<t;i+=dt)completed+=Number(!!a.tick(dt,false,false,k));
   return completed
 }
 for(const pose of ['water','fallen']){
   a.start(pose);assert.equal(run(3),0);assert.equal(a.dip,0);a.stop()
 }
 a.start('bow');assert.equal(run(.72),0);assert.equal(a.knee,1);assert(a.dip<.3);
 run(1,false);assert.equal(a.knee,0);
 assert.equal(run(6),1);assert.equal(a.dip,1);
 a.respond('闪开');assert.equal(run(3),0);
 a.stop();assert.equal(a.dip,0);a.start('bow');
 run(.88);a.tick(dt,true,false,true);assert.equal(a.pose,'');
 a.start('bow');run(.94);a.tick(dt,false,true,true);assert.equal(a.pose,'');
}
console.log('近处让路与拒绝条件、跪、叩、松手、走动、举枪和不重复触发通过');

// Bearings are relative to the listener at the time of emission. Never
// update an old caption because a concealed actor moved afterwards.
{
 const calls=[],cfg={captions:1};
 const ear=vm.runInNewContext(source+'\nmakeGardenEar')({play:(...args)=>calls.push(args)},cfg);
 const p={x:4,z:3},e={hp:100,x:4,z:-1,dir:0};
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   const side=['前头','右前','右边','右后','身后','左后','左边','左前'][i];
   ear.clear();ear.play('boot',e,p,-a,1);
   assert.equal(ear.read(1.1),side+'　靴声');
   const [name,x,{distance,back}]=calls.at(-1);
   assert.equal(name,'boot');assert.equal(distance,4);
   assert.ok(Math.abs(x-.88*Math.sin(a))<1e-8&&Math.abs(back+Math.cos(a))<1e-8)
   ear.clear();ear.play('slats',e,p,-a,1);
   assert.equal(ear.read(1.1),side+'　木板砸落');
   ear.play('enemy',e,p,-a,1.19);assert.equal(ear.read(1.2),side+'　枪响');
   ear.play('slats',e,p,0,1.24);assert.equal(ear.read(1.32),side+'　枪响')
 }
 ear.clear();ear.play('slats',{x:p.x,z:p.z+26.01},p,0,1);assert.equal(ear.read(1.12),'');
 ear.play('slats',{x:p.x,z:p.z+26},p,0,1.5);assert.equal(ear.read(1.62),'身后　木板砸落');
 ear.clear();const previous=calls.length;
 ear.play('rammer',{x:p.x+17,z:p.z},p,0,2);assert.equal(calls.length,previous);
 ear.play('rammer',{x:p.x+10,z:p.z},p,0,2.1);
 assert.equal(ear.read(2.2),'右边　装填声');
 ear.play('cock',e,p,0,2.25);ear.play('rammer',{x:p.x+7,z:p.z},p,0,2.31);
 assert.equal(ear.read(2.35),'前头　枪机一响');
 ear.play('fallIn',{x:p.x+9,z:p.z},p,0,2.36);
 assert.equal(ear.read(2.37),'前头　枪机一响');
 ear.play('fallIn',{x:p.x+9,z:p.z},p,0,3.2);
 assert.equal(ear.read(3.3),'右边　收队号');
 ear.clear();ear.notice(e,'china',4);const n=calls.length;
 ear.moved(e,p,0,4.08);assert.equal(calls.length,n);
 e.dir=.64;ear.moved(e,p,0,4.21);
 assert.equal(ear.read(4.27),'前头　靴底一转');
 e.x+=14;ear.moved(e,p,0,4.32);
 assert.equal(calls.length,n+1);assert.equal(ear.read(4.38),'前头　靴底一转');
 ear.play('cock',e,p,0,4.4);ear.play('clasp',e,p,0,4.45);
 assert.equal(ear.read(4.6),'右边　枪机一响');
 ear.play('enemy',e,p,0,4.84);assert.equal(ear.read(4.96),'右边　枪响');
 assert.equal(ear.read(6),'');
 for(const [kind,range] of [['boot',11],['scrape',17],['cock',24],['halt',34],['rammer',16.3],['fallIn',54]]){
   ear.clear();const before=calls.length;
   ear.play(kind,{x:p.x,z:p.z+range+.01},p,1,8);assert.equal(calls.length,before);
   ear.play(kind,{x:p.x,z:p.z+range},p,1,9);assert.equal(calls.length,before+1)
 }
 ear.clear();ear.play('stone',{x:p.x-8,z:p.z},p,0,.2);
 assert.equal(ear.read(.22),'左边　碎瓷落地');
 assert.equal(calls.at(-1)[1],-1);
 ear.play('scrape',{x:p.x+6,z:p.z},p,0,.33);
 assert.equal(ear.read(.35),'左边　瓷响　·　右边 靴底一转');
 ear.clear();ear.play('neigh',{x:p.x+38,z:p.z},p,0,1);
 assert.equal(ear.read(1.01),'右边　马嘶');
 ear.clear();ear.play('neigh',{x:p.x+38.01,z:p.z},p,0,2);
 assert.equal(ear.read(2.01),'');
 ear.play('bronze',p,p,0,3);ear.play('neigh',p,p,0,3.1);
 assert.equal(calls.at(-1)[0],'neigh');
 assert.equal(ear.read(3.11),'近处　钟声');
 ear.play('scrape',p,p,0,3.14);
 assert.equal(ear.read(3.15),'近处　靴底一转');
 ear.play('neigh',p,p,0,5);
 assert.equal(ear.read(5.1),'近处　马嘶');
 console.log('马嘶 38 米、钟声与转身靴响同时出现、响后再鸣通过');
 for(const which of ['dead','spotted','late','gun']){
   ear.clear();const f={x:3,z:6,dir:0,hp:100};
   ear.notice(f,'horse',2);f.dir=1.3;
   if(which==='dead')f.hp=0;
   if(which==='spotted')f.alarm=true;
   if(which==='gun')ear.notice(f,'gun',2.1);
   ear.moved(f,p,0,which==='late'?4:2.3);
   assert.equal(ear.read(which==='late'?4.01:2.34),'')
 }
 for(const where of ['左侧','右侧','头顶','身边']){
   ear.clear();ear.play('enemy',{x:4,z:-11},p,0,7);
   ear.graze(where,7.14);
   assert.equal(ear.read(7.24),'前头　枪响　·　'+where+' 掠过');
   assert.equal(ear.read(8.21),'');
   ear.clear();ear.graze(where,8.41);
   assert.equal(ear.read(8.8),where+'　掠过')
 }
 cfg.captions=0;ear.play('enemy',p,p,0,9);ear.graze('身边',9.13);
 assert.equal(ear.read(9.1),'');assert.equal(calls.at(-1)[0],'enemy');
 console.log('声音字幕八向、听距、枪响优先、隐藏、逾时和无动作不响通过')
}

// Gate the actual action on a turn or a crop of cloth covering his eyes.
// No silver, memory or hidden state needed to get through.
const makePost=vm.runInNewContext(source+'\nmakeGardenPost');
const reader=vm.runInNewContext(readFileSync(__dirname+'/../campaign/raiders.js','utf8')+'\nGardenPlunder');
function inspection(id,task={}) {
 const e={x:0,z:0,idx:0,hp:100,dir:0,clear:true,dist:6,alarm:false};
 const input={p:{x:0,z:6},clock:10,foes:[e],d:2,near:true,ride:false,armed:false,bow:false,busy:false};
 const post=makePost({id,...task});
 return {post,input,e,advance:(t=.04)=>{input.clock+=t;return post.tick(t,input)}}
}
for(const id of [31,43]){
 for(const dt of [.016,.04,.078]){
   const {post,input,e,advance}=inspection(id);
   const work=reader.create(reader.job(id,false));
   input.work={idx:0};
   const states=new Set();
   for(let t=0;t<15;t+=dt){
     work.advance(dt,true);Object.assign(input.work,work.state);
     assert.equal(advance(dt),undefined);
     assert.equal(post.open,work.state.swing>.75);
     states.add(post.open)
   }
   assert.equal(states.size,2);
   input.work.working=false;e.drawnTo=input.clock+6;
   advance();assert.equal(post.open,false,'shard has not turned his head yet');
   e.dir=Math.PI;advance();assert(post.open);
   e.alarm=true;advance();assert.equal(post.open,false);
   e.alarm=false;e.drawnTo=0;e.blocked=3;advance();assert(post.open,'stranded away from his work');
   input.ride=true;advance();assert(!post.reach);
   input.ride=false;input.near=false;advance();assert(!post.reach)
 }
}
for(const [action,cost,remembered] of [[1,1,false],[2,0,true],[3,0,false]]){
 const {post,input,advance}=inspection(43,{wonTrial:remembered});
 input.work={idx:0,working:true,swing:.42};
 input.bow=true;advance();assert(post.parley&&!post.reach);
 const bag={silver:0};
 assert.match(post.offer(1,bag),/没有银子/);assert(!post.choice);
 if(!remembered){assert.match(post.offer(2,bag),/摇/);assert(!post.choice)}
 bag.silver=2;
 assert(post.offer(action,bag));
 assert.equal(post.choice,action);
 post.offer(action,bag);post.offer(1,bag);assert.equal(bag.silver,2-cost);
 input.bow=false;
 for(let t=0;t<20;t++)assert(!advance(.078));
 let done;
 for(let t=0;t<9&&!done;t++)done=advance(.078);
 assert.equal(done,'accord');assert.equal(bag.silver,2-cost)
}
console.log('画卷与棉鞋三档步长，转身、断路、空囊、认灯、重复输入与松手通过')

for(const dt of [.016,.04,.078]){
 const {post,e,input,advance}=inspection(60);
 advance();assert.equal(post.open,false);
 e.dir=Math.PI*.57;advance(dt);assert(!post.open,'not yet showing both straps');
 e.dir=Math.PI;advance(dt);assert(post.open);
 e.dist=1.91;advance(dt);assert(!post.open);
 input.bow=true;advance(dt);
 let bag={silver:2};assert.match(post.offer(2,bag,false),/马不在/);
 post.offer(3,bag,true);assert(!post.choice);
 post.offer(2,bag,true);assert(post.choice===2&&bag.silver===2);
}
for(const dt of [.016,.04,.078]){
 const {post,input,advance}=inspection(134);
 let replies=0;input.call=()=>replies++;input.hidden=true;
 for(let i=0;i<Math.floor(5/dt);i++){
   advance(dt);assert(!post.open)
 }
 post.whinny();advance(dt);assert(post.open);
 for(let t=0;t<2.3;t+=dt)advance(dt);
 assert(!post.open);
 for(let t=0;t<6;t+=dt)advance(dt);
 assert.equal(replies,1);assert(post.open)
}
for(const dt of [.016,.04,.078]){
 const {post,e,input,advance}=inspection(169);
 advance();assert(post.parley&&!post.open);
 for(let t=0;t<2.68;t+=dt)advance(dt);
 assert(post.open&&post.still&&post.wrap>.85);
 e.alarm=true;advance();assert(!post.open&&!post.still&&!post.parley);
 e.alarm=false;input.bow=true;advance();
 const kit={silver:2,cloth:0};
 assert.match(post.offer(2,kit),/摇头/);assert.equal(e.remembered,'money');
 assert.match(post.offer(1,kit),/没有/);
 assert(!post.choice);
 kit.cloth=2;post.offer(1,kit);post.offer(1,kit);post.offer(2,kit);
 assert(post.choice===1&&kit.cloth===1&&kit.silver===2)
}
for(const dt of [.016,.04,.078]){
 const {post,e,advance}=inspection(169);
 e.dist=1.18;e.alarm=true;advance(dt);
 const quiet={safe:true,bow:false,still:true};
 // In a real run a patrol came within 1.18 m and never tended his hand.
 for(let i=0;i<.63/dt;i++)assert(!post.listens(e,dt,quiet));
 assert(!post.listens(e,dt,{...quiet,safe:false}));
 assert(!post.listens(e,dt,{...quiet,still:false}));
 assert(!post.listens({...e,reserveMan:true},dt,quiet));
 for(let t=0;t<3.9;t+=dt){
   if(post.listens(e,dt,quiet))e.alarm=false;
   advance(dt)
 }
 assert(post.open&&post.parley&&post.still);
 assert(!post.listens(e,dt,{...quiet,safe:false}));
 e.alarm=true;advance(dt);assert(!post.open);
 console.log('南花坛近身放下武器后能裹手、交涉，重新举枪会中断',dt)
}
for(const id of [31,43,60,134,169]){
 const {post,e,input,advance}=inspection(id);
 input.foes.push({...e,reserveMan:true,idx:1});advance();
 assert(!post.pursuitOnly);
 e.hp=0;advance();assert(post.pursuitOnly);
 assert(!post.reach&&!post.open&&!post.parley&&!post.still);
 input.foes[1].hp=0;advance();assert(!post.pursuitOnly)
}
console.log('五处失去原守兵的岗哨不让增援顶替交涉，恢复常规脱身');
console.log('背带角度与听距、近处与水边马嘶的时差、卷袖、拒钱与交布通过')

// His index stays on the chip. The free fingers must make two separate
// pulses even if the finger animation starts between rendered frames.
{
 const reply=vm.runInNewContext(source+'\nmakeStoneReply(null)');
 let checks=0;
 for(const dt of [1/144,1/90,1/60,1/36,.04,.064,1/12,.10,.125]){
   for(let phase=0;phase<20;phase++){
     const hand={};let prior=false;
     const starts=[],widths=[];
     for(let age=-dt*phase/20;age<2.6;age+=dt){
       reply.sign(hand,age);
       assert([hand.open,hand.reply].every(q=>q>=0&&q<=1));
       const clear=hand.open>.61&&hand.reply>.88;
       if(clear&&!prior){starts.push(age);widths.push(0)}
       if(clear)widths[widths.length-1]+=dt;
       prior=clear
     }
     assert.equal(starts.length,2);
     assert(starts[1]-starts[0]>.64&&starts[1]-starts[0]<.956);
     assert(widths.every(v=>v>=.10));
     assert.equal(hand.open+hand.reply,0);
     for(const age of [null,undefined,-1,2.28,3.2]){
       reply.sign(hand,1.25);assert(hand.open>.91&&hand.reply>.99);
       reply.sign(hand,age);assert.equal(hand.open+hand.reply,0)
     }
     checks++
   }
 }
 console.log('杨九给哥哥的两次手势，含中断和不同帧率',checks)
}
