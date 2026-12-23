// A little still life on the incoming page, the local loading screen and
// the first chapter sheet. It never writes to a save or reserves an item.
(() => {
  const choices=[
    [1,'纸药包','多带六发','田叔说，怕也没事。先让手稳下来。'],
    [2,'护心镜','抵一枪','背带磨得起了毛，铜面上还刻着个「安」字。'],
    [4,'炒黄豆','枣红更亲你','豆子在袖里一响，枣红就知道是谁来了。']
  ];
  let first=[1,2,4].includes(window.RiderParcel?.choice)?window.RiderParcel.choice:0;
  let serial=0;
  const views=[];
  function drawing(which){
    const name='ride-art-'+(++serial)+'-';
    const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
    const brass='<linearGradient id="@g" x1="0" x2=".74" y1="0" y2="1"><stop stop-color="#81522e"/><stop offset=".2" stop-color="#fcdf91"/><stop offset=".43" stop-color="#c08343"/><stop offset=".62" stop-color="#634126"/><stop offset=".78" stop-color="#d8a55b"/><stop offset="1" stop-color="#73411f"/></linearGradient>';
    const soft='<radialGradient id="@s" cx=".35" cy=".2" r=".85"><stop stop-color="#c58756"/><stop offset=".52" stop-color="#8e3c2d"/><stop offset="1" stop-color="#371e1b"/></radialGradient>';
    const paper='<linearGradient id="@p"><stop stop-color="#856046"/><stop offset=".3" stop-color="#fadca0"/><stop offset=".65" stop-color="#d9ab70"/><stop offset=".92" stop-color="#896248"/><stop offset="1" stop-color="#523a28"/></linearGradient>';
    let shapes;
    if(which===1){
      shapes=`<g transform="translate(10 7) rotate(-18 60 48)" stroke="#3e281b" stroke-width="1.2">
        <path fill="url(#@s)" d="M23 42Q14 1 43 12L96 22L112 65L89 80L26 63Z"/>
        ${repeat(6,i=>`<g transform="translate(${17+13*i} ${14+(i*29%9)}) rotate(${i*2-6},7,29)"><path fill="url(#@p)" d="M1 3L5 -3L11 0L14 6L13 55L10 61L2 59Z"/><ellipse fill="#dbc596" cx="7" cy="4" rx="6.7" ry="2.8"/><path fill="none" d="M3 4L7 3L10 4M2 11L12 8M3 13L9 12M10 16L12 25M1 27L6 24" stroke="#855d37" stroke-width=".9"/></g>`)}
        <path fill="url(#@s)" d="M13 34Q54 46 98 39L96 76Q54 82 16 69Z"/>
        <path fill="none" d="M16 38Q56 50 96 43M18 66Q63 78 93 73" stroke="#e1945a" stroke-width="1.6" stroke-dasharray="3 2"/>
        <path fill="none" stroke-width="3" stroke="#d2a058" d="M14 45Q61 58 98 47M15 49Q61 62 97 51M56 39L53 76M61 41L58 76"/>
        <path fill="#c59a55" d="M58 55Q29 31 29 44Q27 56 58 55Q80 83 89 66Q93 56 58 55L59 60Q82 65 84 66Q82 74 58 55L53 54Q32 52 35 46Q40 43 58 55Z"/>
        <path fill="none" stroke-width="2.8" stroke="#e4bd76" d="M54 54Q24 64 37 85M54 56Q76 71 72 88"/>
        <rect x="51" y="51" width="11" height="9" rx="3" fill="#c49b53"/>
      </g>`;
    }else if(which===2){
      shapes=`<g transform="rotate(12 72 53)">
        <path fill="#682c20" stroke="#b3663c" stroke-width="2" d="M23 84L4 78Q34 68 42 38L20 6L38 4L68 30L92 23Q107 -2 133 12Q118 18 110 37L109 58L131 81L119 95L88 70L52 71L49 90L22 98Z"/>
        <path fill="none" stroke="#d89759" stroke-width="1.6" stroke-dasharray="3 3" d="M11 78L48 53L28 6M46 74L30 94M95 36L124 11M95 59L126 87"/>
        <circle cx="72" cy="54" r="44" fill="#47281b" stroke="#281c15" stroke-width="2"/>
        <circle cx="72" cy="50" r="43" fill="url(#@g)" stroke="#f3c377" stroke-width="1.8"/>
        <circle cx="72" cy="50" r="37" fill="#6e482c" stroke="#402a18" stroke-width="1.25"/>
        ${repeat(24,i=>`<circle cx="72" cy="16.5" r="2.1" fill="url(#@g)" transform="rotate(${i*15} 72 50)"/>`)}
        <circle cx="72" cy="50" r="28.5" fill="url(#@g)" stroke="#efc37c" stroke-width="1.5"/>
        <path d="M52 38Q60 23 78 26M60 72L56 69M89 34L94 39" fill="none" stroke="#fff0b5" stroke-width="2" opacity=".72"/>
        <g transform="translate(72 48)" fill="none" stroke="#472914" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.1">
          <path d="M-2 -13L1 -10M-11 -6L-10 -9L11 -9L9 -5M-14 -1H14M-1 -6L-7 4Q3 6 10 12M7 0Q4 10 -11 12"/>
        </g></g>`;
    }else{
      const seed=(x,y,angle)=>`<g transform="translate(${x} ${y}) rotate(${angle})"><ellipse fill="url(#@p)" stroke="#482819" cx="0" cy="0" rx="6.7" ry="5.3"/><path fill="none" d="M-3 1Q0 3 2 1M-4 -2L-1 -3" stroke="#7e431e" stroke-width="1.25" stroke-linecap="round"/></g>`;
      shapes=`<g transform="rotate(-10 62 57)">
        <path fill="#66412c" stroke="#341f17" stroke-width="2" d="M28 17L45 4L72 12L92 10Q85 18 89 37Q71 58 35 51Z"/>
        ${repeat(13,i=>seed(37+i*21%46,15+i*13%22,i*45))}
        <path fill="url(#@s)" stroke="#432319" stroke-width="1.8" d="M25 15Q44 31 65 27L90 15Q97 29 88 39Q116 68 94 84Q64 100 26 83Q6 68 34 40Z"/>
        <path fill="none" stroke="#f0a264" stroke-width="2" d="M29 21Q47 39 91 21M30 82Q55 94 86 84" stroke-dasharray="3 3"/>
        <path fill="none" stroke="#552418" stroke-width="3" d="M40 43L34 65M48 43Q39 66 46 81M72 42Q90 55 83 77M81 41L92 56"/>
        <path fill="none" stroke="#f7d287" stroke-width="3" d="M30 36Q55 49 91 32M32 40Q67 53 90 37M64 43Q94 39 112 65L119 57"/>
        <path fill="none" stroke="#d9a550" stroke-width="2.2" d="M61 43Q95 31 104 36Q119 45 74 44M85 43Q115 54 103 72"/>
        <path fill="#efcb89" d="M57 53L69 64L57 76L46 64Z"/>
        <path d="M52 61H62M53 64L57 68L61 64" stroke="#893b28" stroke-width="2" fill="none"/>
      </g>${seed(94,88,-20)}${seed(103,78,39)}${seed(111,91,24)}${seed(127,84,-45)}`;
    }
    return ('<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 106" fill="none"><defs>'+brass+soft+paper+'</defs><ellipse cx="72" cy="91" rx="48" ry="6" fill="#050c0a" opacity=".46"/>'+shapes+'</svg>').replaceAll('@',name)
  }
  const css=`
  .ride-bag{--sand:#efca85;--ivory:#fff4df;--rust:#9e432e;--ink:#101f1e;width:clamp(326px,32vw,470px);font:400 clamp(15px,1.15vw,19px)/1.6 var(--f,song),"Songti SC",serif;letter-spacing:.045em;box-sizing:border-box;text-align:left;color:var(--ivory);text-shadow:0 2px 5px #0b1919;pointer-events:auto;isolation:isolate;position:relative}
  .ride-bag::before{content:"";position:absolute;inset:-28px -32px -28px;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,#071918cc 20%,#0d1e1e85 58%,transparent 77%);z-index:-1}
  .ride-bag .bag-top{display:flex;gap:.7em;align-items:center;margin-bottom:9px;color:var(--sand)}
  .ride-bag .bag-top::after{content:"";flex:1;height:1px;background:linear-gradient(90deg,#f3d59392,transparent)}
  .ride-bag .bag-top b{font-size:1.22em;font-weight:600;letter-spacing:.14em}
  .ride-bag .bag-top span{color:var(--ivory);font-size:.92em}
  .ride-bag .bag-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
  .ride-bag .bag-list>button{position:relative;display:flex;align-items:center;flex-direction:column;justify-content:center;text-align:center;gap:2px;background:linear-gradient(165deg,#33413bec,#0a1918f5);color:var(--ivory);text-shadow:0 1px 2px #000;border:1px solid #eccd884f;border-radius:2px;cursor:pointer;font:inherit;letter-spacing:.035em;padding:10px 1px 11px;margin:0;min-width:0;width:100%;height:auto;box-shadow:inset 0 0 0 3px #0511134a;touch-action:manipulation;transition:border-color .16s,background .15s;white-space:nowrap}
  .ride-bag .bag-list>button::after{content:"";position:absolute;inset:3px;border:1px solid #efca8519;pointer-events:none}
  .ride-bag .bag-list>button:hover,.ride-bag .bag-list>button:focus-visible{border-color:#efcf8c;outline-offset:2px}
  .ride-bag .bag-list>button:focus-visible{outline:2px solid #ffedbf}
  .ride-bag .bag-list>button[aria-pressed=true]{background:linear-gradient(155deg,#8e412d,#57251c 75%);border-color:#f8cc86}
  .ride-bag .bag-list>button[aria-pressed=true]::after{border-color:#eec9827a}
  .ride-bag .bag-list>button[aria-pressed=true]::before{content:"✓";position:absolute;right:6px;top:1px;color:#ffdf9c;font:700 17px/1.5 sans-serif}
  .ride-bag .bag-list>button svg{display:block;pointer-events:none;width:98%;max-width:145px;aspect-ratio:144/106;height:auto;filter:drop-shadow(0 4px 2px #130f0a82)}
  .ride-bag .bag-list>button b{font-weight:600;color:#fff5d8;font-size:1.06em;letter-spacing:.095em}
  .ride-bag .bag-list>button span{font-size:max(12px,.88em);color:#f5d296;letter-spacing:0}
  .ride-bag .bag-line{margin-top:11px;font-family:var(--kai,inherit);line-height:1.62;min-height:3.25em;text-wrap:pretty;color:#fff4de}
  .ride-bag .bag-line strong{color:var(--sand);font-weight:600}
  .ride-bag[data-screen=site],.ride-bag[data-screen=boot]{position:absolute;right:max(7vw,28px);top:50%;transform:translateY(-44%)}
  #boot[data-bag] .photo-note{display:none}
  #boot[data-bag]::before,main[data-bag]::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(270deg,#0a171799,transparent 68%);z-index:-1}
  #boot[data-bag]{isolation:isolate}
  main[data-bag] #message{max-width:41vw}
  main[data-bag] #meter{width:min(41vw,410px)}
  @media(min-width:761px){
   #storyUI[data-mode=brief] #stPaper.has-bag{width:min(86vw,1100px);display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,42%);column-gap:7vw;align-items:start}
   #storyUI #stPaper.has-bag>*{grid-column:1}
   #storyUI #stPaper.has-bag>.ride-bag{grid-row:1/12;grid-column:2;width:100%;align-self:center}
  }
  @media(max-width:930px){
    #boot[data-bag] .arrival{width:min(39vw,340px);margin-left:5vw}
    .ride-bag{font-size:14px;letter-spacing:0}
    .ride-bag[data-screen=site],.ride-bag[data-screen=boot]{right:5vw;width:41vw}
    #boot[data-bag] .controls{font-size:12px;grid-template-columns:repeat(2,auto)}
  }
  @media(max-width:760px){
    #storyUI[data-mode=brief] #stPaper.has-bag{width:min(88vw,420px)}
    .ride-bag::before{inset:-14px -3vw}
    .ride-bag{width:100%;max-width:426px;margin:14px auto 8px}
    .ride-bag .bag-top{margin-bottom:6px}
    .ride-bag .bag-top b{font-size:1.08em}
    .ride-bag .bag-list>button{padding:7px 0;gap:0;font-size:14px}
    .ride-bag .bag-list>button svg{width:clamp(51px,9.6vh,95px)}
    .ride-bag .bag-line{font-size:13px;margin-top:7px}
    main[data-bag] #message{font-size:12px}
    main[data-bag] header{font-size:12px}
  }
  @media(max-width:760px) and (orientation:portrait),(max-width:495px){
    main[data-bag]{padding:3vh 6vw}
    main[data-bag] section{margin:0;padding:2vh 0}
    main[data-bag] .verse{font-size:15px;margin:.5em 0}
    main[data-bag] #message,main[data-bag] #meter{max-width:none;width:100%;margin:2px 0}
    main[data-bag] #meter{padding:.43rem 0}
    main[data-bag] h1{font-size:clamp(42px,7vh,80px)}
    main[data-bag] .folio,main[data-bag] footer>span{display:none}
    .ride-bag[data-screen=site],.ride-bag[data-screen=boot]{position:relative;top:auto;right:auto;transform:none;width:100%;margin-top:2vh}
    #boot[data-bag]{display:flex;flex-flow:column wrap;flex-wrap:nowrap;align-items:stretch;justify-content:center;justify-content:safe center;padding:5vh 6vw;overflow-y:auto}
    #boot[data-bag] .arrival{width:100%;max-width:426px;margin:0 auto}
    #boot[data-bag] h2{font-size:clamp(45px,8vh,74px)}
    #boot[data-bag] .controls,#boot[data-bag] .arrival>p:first-of-type{display:none}
    #boot[data-bag] small{font-size:13px;letter-spacing:.095em}
  }
  @media(max-height:445px) and (min-width:496px) and (max-width:760px){
    #storyUI[data-mode=brief] #stPaper.has-bag{width:91vw;display:grid;grid-template-columns:minmax(0,1fr) minmax(210px,42%);gap:0 4vw}
    #storyUI #stPaper.has-bag>*{grid-column:1}
    #storyUI #stPaper.has-bag>.ride-bag{grid-row:1/12;grid-column:2;width:100%;align-self:center}
    #storyUI #stPaper.has-bag .bag-list>button{font-size:12px}
    #storyUI #stPaper.has-bag .bag-list>button span,.ride-bag .bag-list>button span{font-size:11px}
    #boot[data-bag] .arrival{margin-bottom:8vh}
    #boot[data-bag] .controls,#boot[data-bag] .arrival>p:first-of-type{display:none}
    #boot[data-bag] small{font-size:12px;letter-spacing:.05em}
    #boot[data-bag] h2{font-size:38px}
    main[data-bag] section{padding:.5em 0;margin:0}
    main[data-bag] :is(.folio,.verse){display:none}
    main[data-bag] h1{font-size:45px}
    .ride-bag .bag-list{gap:3px}
    .ride-bag .bag-list>button{font-size:13px}
    .ride-bag .bag-top span{font-size:12px}
    .ride-bag::before{inset:-12px}
  }
  @media(max-height:670px) and (orientation:portrait){
    .ride-bag .bag-list>button svg{width:44px}
    .ride-bag .bag-list>button{font-size:13px;padding-block:4px}
    .ride-bag .bag-line{font-size:12px;line-height:1.42;min-height:2.84em}
    .ride-bag[data-screen=brief]{margin-block:6px}
  }
  `;
  function refresh(){
    for(const box of views){
      const current=choices.find(row=>row[0]===first);
      for(const btn of box.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(+btn.dataset.take===first));
      const line=box.querySelector('.bag-line');
      line.textContent='';
      const b=document.createElement('strong');line.appendChild(b);
      b.textContent=current?'已带'+current[1]+'　':'田叔　';
      line.appendChild(document.createTextNode(current?current[3]:'先挑一样揣上。没带的，我给你搁在路边了。'))
    }
  }
  function show(parent,screen){
    if(!parent)return;
    const old=views.find(el=>el.parentElement===parent);
    if(old){old.hidden=false;parent.classList.add('has-bag');parent.setAttribute('data-bag','');refresh();return old}
    if(!document.getElementById('parcel-style')){
      const style=document.createElement('style');
      style.id='parcel-style';style.textContent=css;document.head.appendChild(style)
    }
    const box=document.createElement('aside');
    box.setAttribute('aria-label','临行捎带一件。只在新战役出发时领取。');
    box.dataset.screen=screen;box.className='ride-bag';box.setAttribute('data-story-control','');
    box.innerHTML='<div class="bag-top"><b>临行一物</b><span>新战役 · 随意挑一件</span></div><div class="bag-list"></div><div class="bag-line" aria-live="polite"></div>';
    for(const [bit,title,detail] of choices){
      const button=document.createElement('button');
      button.type='button';button.dataset.take=String(bit);
      button.innerHTML=drawing(bit)+'<b>'+title+'</b><span>'+detail+'</span>';
      button.setAttribute('aria-label',title+'，'+detail);
      button.addEventListener('click',e=>{
        e.stopPropagation();
        first=first===bit?0:bit;
        refresh()
      });
      button.addEventListener('keydown',e=>{
        if(['Space','Enter'].includes(e.code))e.stopPropagation()
      });
      box.querySelector('.bag-list').appendChild(button)
    }
    parent.classList.add('has-bag');parent.setAttribute('data-bag','');
    if(screen==='site')parent.querySelector('section').after(box);
    else if(screen==='brief')parent.querySelector('#stOrder').after(box);
    else parent.appendChild(box);
    views.push(box);refresh();return box
  }
  function hide(parent){
    const el=views.find(entry=>entry.parentElement===parent);
    if(el){el.hidden=true;parent.classList.remove('has-bag');parent.removeAttribute('data-bag')}
  }
  window.RiderParcel={show,hide,get choice(){return first},clear(){first=0;refresh()}};
})();
