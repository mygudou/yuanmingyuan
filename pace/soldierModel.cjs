'use strict';
// Load the same library and the same two uniforms without building the
// palaces or allocating a browser window.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,".."),file=k=>fs.readFileSync(path.join(root,k),'utf8');
const src=file('pace/offline.cjs');
const api=new Function('require','__dirname',src.slice(0,src.indexOf('const html=fs.readFileSync(target,'))+'\nreturn api')(require,root+'/pace');
const get=api.document.getElementById;
api.document.getElementById=id=>{
 const el=get(id);
 if(!el.read&&/^rider-[\w.-]+$/.test(id)){
    const f=path.join(root,'garden','assets',id.slice(6));
    if(fs.existsSync(f)){
       el.read=true;el.textContent=fs.readFileSync(f).toString('base64')
    }
 }
 return el
};
const html=file('garden/garden.html.in'),a=html.indexOf('<script>(()=>{')+8,b=html.indexOf('@@CAMPAIGN@@',a);
if(a<9||b<0)throw Error('入口');
let seed=537;
api.Math=Object.create(Math);
api.Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

const T=new Function(...Object.keys(api),'return '+html.slice(a,b)+'return d1;})()')(...Object.values(api));
const source=['footwork','infantry','actors','patrol','streets','lookout'].map(k=>file('campaign/'+k+'.js')).join('\n');
const {makeStoryActors,makeStreets,GardenPatrol:patrol}=new Function(...Object.keys(api),source+'\nreturn {makeStoryActors,makeStreets,GardenPatrol}')(...Object.values(api));
const raw=fs.readFileSync(root+'/campaign/infantry.glb');
module.exports={T,makeStoryActors,makeStreets,patrol,raw,file};
