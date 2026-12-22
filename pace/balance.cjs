'use strict';
// node pace/balance.cjs <low> <standard> <hard>
// Each directory contains the three complete, independently played campaigns.
// Use after report.cjs to compare like for like without folding retries or
// unprotected challenge runs into the ordinary routes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dirs=process.argv.slice(2);
assert.equal(dirs.length,3,'请依次给出低、标准、险境三组通关记录目录');
const rows=[],hashes=new Set(),inputs=new Set();
for(const [level,dir] of dirs.entries()){
  for(const [i,mode] of ['tactical','stealth','escort'].entries()){
    const run=JSON.parse(fs.readFileSync(path.join(dir,mode+'.json'),'utf8'));
    const {hash,end,settings,costs,events}=run;
    assert.equal(settings.mode,mode);
    assert.equal(settings.difficulty??1,level);
    assert.equal(settings.exposed,undefined);
    assert.equal(end.mode,'won');
    assert.ok(end.pass&&!run.warnings.length&&costs);
    assert.equal(end.chapter,24);
    assert.equal(end.deaths,run.deaths.length);
    assert.equal(end.stops,run.returns.length);
    assert.equal(end.totalRounds,60+end.refill+end.salvaged);
    assert.ok(end.cloth>=0&&end.cloth<=6&&end.lowHP>=0&&end.lowHP<=100);
    assert.equal(events[0].cloth,[5,3,2][level]);
    hashes.add(hash);
    inputs.add(JSON.stringify([settings.dt,settings.random,settings.runtime]));
    const shots=end.totalRounds-end.shots;
    assert.ok(shots>=0&&Number.isInteger(shots));
    rows.push({难度:['低','标准','险境'][level],路线:['战术','潜行','护驾'][i],
      段:end.events,死亡:end.deaths,回标:end.stops,最低生命:+end.lowHP.toFixed(2),
      余布:end.cloth,余弹:shots,击倒:end.kills,士兵:end.appeared,包扎:costs.dressings+costs.passenger,
      警戒秒:+costs.noisy.toFixed(2),低血量秒:+costs.hurt.toFixed(2)})
  }
}
assert.equal(hashes.size,1,'构建不一致');
assert.equal(inputs.size,1,'步长、随机种子或运行环境不一致');
console.log([...hashes][0]);
console.table(rows);
