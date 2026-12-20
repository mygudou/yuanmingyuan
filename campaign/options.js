function makePreferences(key){
 const defaults={difficulty:1,narration:0,sensitivity:1,bob:1,aid:1,fx:1,sound:1,pace:1,vis:1};
 let values={...defaults};
 const cfg={
   difficulty:['交战强度','低','标准','险境'],sensitivity:['转向灵敏度','低','标准','高'],bob:['行进晃动','关','开'],aid:['敌军标记','关','开'],
   narration:['本机朗读对白','关','开'],sound:['环境与战斗音','关','开'],vis:['画面精度','流畅','自动','精细'],fx:['开火镜头后坐','低','标准']
 };
 try{const data=JSON.parse(localStorage.getItem(key));if(data)for(let k in defaults)if(Number.isInteger(data[k])&&cfg[k]?.[data[k]+1])values[k]=data[k]}catch{}
 const vm=window.speechSynthesis;
 const list=()=>vm?.getVoices?.().filter(x=>x.localService&&/^(zh[-_]CN|cmn)/i.test(x.lang))||[];
 function read(text){
   if(!values.narration||!text||document.hidden||!window.SpeechSynthesisUtterance)return;
   const [name,words]=text.split('|');
   if(!words||name==='咸丰')return;
   const choices=list();if(!choices.length)return;
   const v=new SpeechSynthesisUtterance(words);
   const older=['梁守义','周砚白','安师父','老魏','孙师傅','沈槐','罗平'].includes(name);
   const voice=choices.find(x=>new RegExp(older?'Grandpa|爷爷|Reed|Li-mu':'Rocko|Eddy|Tingting','i').test(x.name))||choices[0];
   v.voice=voice;v.lang=voice.lang;v.rate=older?.91:1;v.pitch=older?.87:name==='小石头'?1.14:.99;v.volume=.84;
   if(vm.speaking||vm.pending)vm.cancel();vm.speak(v)
 }
 function stop(){if(values.narration&&vm&&(vm.speaking||vm.pending))vm.cancel()}
 function options(parent,onChange){
   const note=(text,cls='')=>{const el=document.createElement('p');el.textContent=text;el.className=cls;parent.append(el);return el};
   for(const [k,[label,...states]] of Object.entries(cfg)){
     if(k==='narration'&&!list().length)continue;
     const p=note(label,'riderOpt');const b=document.createElement('button');p.append(b);b.type='button';
     b.setAttribute('data-story-control','');b.textContent=states[values[k]]+'  ›';
     b.onclick=()=>{const n=values[k]=(values[k]+1)%states.length;b.textContent=states[n]+'  ›';onChange(k,n);
       try{localStorage.setItem(key,JSON.stringify(values))}catch{}
       if(k==='narration'&&n)read('顺子|我叫陈长生。')
     }
   }
   note('险境中敌军枪法更准，体力恢复更慢。按住 F 仍可辅助瞄准。','source');
   if(!list().length)note('未检测到设备自带的普通话语音，人物对白以字幕呈现。','source')
 }
 list();
 return {values,read,stop,options}
}
