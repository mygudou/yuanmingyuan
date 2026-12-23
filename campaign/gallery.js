// A pause in the atlas. The original handscroll is drawn only when a
// player opens it. Drag and keyboard browsing share a fractional position along
// the paper; rotating a phone never discards the spot being examined.
function makeGardenGallery(el,put,mark){
 const sheet=el('Gallery'),windowBox=el('RollWindow'),strip=el('RollFilm'),canvas=el('HandPaint');
 const fit=el('RollFit'),close=el('RollClose'),pin=el('RollPin');
 const prev=el('RollPrev'),next=el('RollNext'),desk=el('Desk'),pane=el('MapPane');
 let pages=[],current=0,opener=null,pointer=null,origin,anchor,middle=.5;
 let width=0,shown=0,expanded=false;
 const clamp=(n,l,h)=>Math.min(h,Math.max(l,n));
 function position(){
   const u=clamp(width*middle-shown*.5,0,Math.max(0,width-shown));
   const x=width<=shown?(shown-width)*.5:-u;
   strip.style.transform='translate3d('+x.toFixed(2)+'px,-50%,0)';
   const ratio=width>0?Math.min(1,shown/width):1;
   middle=ratio===1?.5:(u+shown*.5)/width;
   const thumb=el('RollThumb');
   thumb.style.width=(ratio*100)+'%';thumb.style.left=(width?u/width*100:0)+'%'
 }
 function size(){
   if(sheet.hidden)return;
   shown=windowBox.clientWidth;
   const max=(windowBox.clientHeight-14)*3;
   const ordinary=Math.max(1,Math.min(shown,max));
   width=expanded?Math.max(ordinary,Math.min(max,shown*3.4)):ordinary;
   strip.style.width=width+'px';strip.style.height=width/3+'px';
   fit.hidden=max<ordinary+3;
   fit.textContent=expanded?'全卷':'细看';
   fit.setAttribute('aria-pressed',String(expanded));
   windowBox.dataset.wide=width>shown?'1':'0';position()
 }
 function shift(direction){
   if(!pages.length)return;
   current=(current+pages.length+direction)%pages.length;
   const page=pages[current];
   el('RollName').textContent=page.title;
   el('RollSource').textContent=page.from+'　·　'+(current+1)+' / '+pages.length;
   el('RollWhere').textContent=page.seen?(page.place+(page.before?'　·　先见其地':'　·　画中景')):'顺子　·　画角小记';
   el('RollWords').textContent=page.words;
   pin.textContent=page.seen?'再去看看':'找画中景';
   canvas.setAttribute('aria-label',page.title+'。'+page.hint);
   paintGardenScroll(canvas,page);
   pointer=null;middle=.5;size()
 }
 function hide(focus=true){
   if(sheet.hidden)return false;
   pointer=null;sheet.hidden=true;desk.inert=pane.inert=false;
   if(focus)opener?.focus({preventScroll:true});
   if(canvas.width>1)canvas.width=1;
   pages=[];opener=null;
   return true
 }
 function show(book,go,source){
   pages=book;opener=source;current=0;
   expanded=window.innerWidth<800&&window.innerHeight>window.innerWidth;
   desk.inert=pane.inert=true;sheet.hidden=false;
   prev.hidden=next.hidden=pages.length===1;pin.hidden=!go;
   shift(0);close.focus({preventScroll:true})
 }
 function shelf(parent,kit,go){
   const book=GardenAlbum.book(kit);
   if(!book.length)return;
   const bar=put(parent,'div','');bar.id='stShelf';
   const label=put(bar,'div','');
   put(label,'small','寻回的画　·　'+book.length+' 卷');
   put(label,'strong',book[0].title);
   const button=put(bar,'button','展卷');button.type='button';
   button.onclick=()=>show(book,go,button)
 }
 fit.onclick=()=>{expanded=!expanded;size()};
 close.onclick=()=>hide();
 prev.onclick=()=>shift(-1);next.onclick=()=>shift(1);
 pin.onclick=()=>{
   const target=GardenAlbum.target(pages[current]);
   hide(false);mark(target)
 };
 windowBox.onpointerdown=e=>{
   if(pointer!==null||e.button!==0)return;
   pointer=e.pointerId;origin=e.clientX;anchor=middle;
   windowBox.setPointerCapture(pointer);e.preventDefault()
 };
 windowBox.onpointermove=e=>{
   if(pointer!==e.pointerId)return;
   middle=anchor+(origin-e.clientX)/width;position();e.preventDefault()
 };
 windowBox.onpointerup=windowBox.onpointercancel=windowBox.onlostpointercapture=e=>{
   if(pointer===e.pointerId)pointer=null
 };
 windowBox.addEventListener('wheel',e=>{
   if(e.ctrlKey||width<=shown)return;
   const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
   middle+=d*(e.deltaMode===1?14:1)/width;position();e.preventDefault()
 },{passive:false});
 sheet.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.code)){
     const d=e.code==='ArrowLeft'?-1:1;
     if(width>shown){middle+=d*.23*shown/width;position()}else shift(d);
     e.preventDefault()
   }
 };
 window.addEventListener('resize',size);
 if(typeof ResizeObserver==='function')new ResizeObserver(size).observe(windowBox);
 return {hide,shelf}
}
