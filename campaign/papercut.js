// 《纸马过河》. Cut leather against a dyed cloth. Shapes are in puppet
// coordinates, with pivots at the withers, hip, knee and fetlock. The
// travelling cloth, rods, river, ferry and two figures share one draw.
function makeGardenPapercut(T){
 const {PI,cos,sin,min,max,abs}=Math,arc=PI*2;
 const W=1024,H=512;
 function fabric(){
   const c=document.createElement('canvas');c.width=W;c.height=H;
   return c.getContext('2d')
 }
 const panel=fabric(),g=fabric(),templates=new Map();
 const tex=new T.CanvasTexture(g.canvas);
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const black='#32151d',gold='#ffcf6d',red='#ab271e',blue='#18403b',chalk='#ffe7a2';
 function stencil(c,shape,inside,edge='',width=1.9){
   let path=templates.get(shape);
   if(!path){path=new Path2D(shape);templates.set(shape,path)}
   if(inside){c.fillStyle=inside;c.fill(path,'evenodd')}
   if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(path)}
 }
 function dot(c,x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,arc);c.fill()}
 function petal(c,x,y,r,fill,core){
   for(let i=0;i<5;i++)dot(c,x+.62*r*cos(arc*i/5),y+.62*r*sin(arc*i/5),.44*r,fill);
   dot(c,x,y,r*.32,core)
 }
 function line(c,x,y,X,Y,w,color){
   c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 function dye(c){
   const glow=c.createRadialGradient(520,282,39,513,276,571);
   for(const [stop,col] of [[0,'#fff5bd'],[.47,'#ffdf87'],[.72,'#f4b451'],[.87,'#dc7731'],[1,'#77281b']])
     glow.addColorStop(stop,col);
   c.fillStyle=glow;c.fillRect(0,0,W,H);
   // Fixed weft and foxing. Never sample the game's encounter RNG.
   let state=117;
   const f=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
   for(let x=0;x<W;x+=2+f()*2)line(c,x,0,x+1,H,.68+f()*.36,'#6425091c');
   for(let y=0;y<H;y+=3.4)line(c,0,y,W,y,.7,'#fff5bc33');
   for(let i=0;i<16800;i++){
     c.fillStyle=f()<.6?'#b4501516':'#fffcd323';
     c.fillRect(f()*W,f()*H,.55+2*f(),.65+f())
   }
   dot(c,609,137,67,'#b23121bc');dot(c,609,137,63,'#e65724');
   dot(c,609,137,61,'#d7401a');
   for(let i=0;i<2;i++){
     c.save();c.translate(i?W:0,0);c.scale(i?-1:1,1);
     stencil(c,'M0 234L63 218 94 174 130 156 167 188 181 175 211 193 265 132 275 136 321 74 332 86 342 80 377 125 396 143 412 141 435 169 449 152 476 183 541 211 567 251 0 280Z','#9f452126');
     stencil(c,'M0 209L167 185 243 235 266 225 282 235 340 187 358 192 368 176 411 212 473 255 551 290 0 334Z','#8b301d35');
     stencil(c,'M28 150Q45 139 74 143T126 140C98 122 148 120 170 134C183 119 230 122 215 138L282 141 186 147 115 145Z M360 167Q409 163 429 156C435 145 477 141 469 152C491 141 519 148 508 159L573 161 462 167Z','#fff4b985');
     c.restore()
   }
   // A bough and blooms in front of the lamp.
   stencil(c,'M0 279Q75 205 101 127L70 68 79 64 113 111Q141 74 175 58L227 0 242 0 190 60 254 42Q336 49 381 27Q329 55 278 50L319 71 285 61 248 50Q197 64 167 89L210 91 261 81 243 91 255 105 237 94 195 101 150 98Q116 125 95 217L101 178 64 252 50 322 45 279 0 368Z',black);
   for(const [x,y,r] of [[319,67,8],[101,85,9],[270,48,12],[231,93,14],[303,46,8],[168,83,10],[250,110,7],[107,149,8],[61,210,12],[286,65,5],[206,57,6],[343,40,7]]){
     petal(c,x,y,r+2,black,gold);petal(c,x,y,r,red,gold)
   }
   // Silhouette of a waterside pavilion.
   c.save();c.translate(920,138);c.scale(1.18,1.18);
   stencil(c,'M-94 0Q-38 12 -3 -46L0 -63 3 -46Q38 12 94 0L76 14 -76 14Z M-71 15H71V21H-71Z M-59 18H-50V88H-59Z M52 18H61V88H52Z M-35 18H-31V88H-35Z M34 18H38V88H34Z M-98 88L-82 80H75L86 85H128V94H-98Z M-130 91H110V106H-151Z','#552224be');
   for(let i=-2;i<3;i++){line(c,i*27,5,i*8,-27,1.55,'#ed9a4e');dot(c,i*27,11,1.63,gold)}
   line(c,-73,14,-73,54,1.53,black);petal(c,-73,34,12,red,black);
   c.restore();
   stencil(c,'M0 296Q124 276 307 294Q346 301 388 293Q429 290 427 320Q401 330 376 330L367 364Q206 399 0 458Z M1024 292Q908 277 744 300L622 310 629 338 670 345 706 375 1024 445Z','#722a22');
   stencil(c,'M0 304Q164 288 304 306L417 302 423 316 297 327 299 338 155 347 154 375 0 404Z M1024 304Q878 297 629 321L634 331 739 345 713 351 892 378 1024 399Z',black);
   for(let i=0;i<2;i++){
     c.save();c.translate(i?W:0,H);c.scale(i?-1:1,-1);
     stencil(c,'M0 187Q111 154 201 155Q281 148 330 142L219 127 273 114Q129 102 327 82L255 70 461 0H0Z',black);
     for(let j=0;j<30;j++){
       const u=f()*256,v=130-u*.19,b=f()*23;
       line(c,u,v,u-b,v+40*f()+8,1.9,black);dot(c,u-b,v+b+11,2.8+f()*1.2,red)
     }
     c.restore()
   }
   for(let k=0;k<2;k++){
     c.save();if(k){c.translate(W,H);c.rotate(PI)}
     c.fillStyle=black;c.fillRect(0,0,W,24);c.fillRect(0,0,18,H);
     for(let x=20;x<W-10;x+=41){
       c.save();c.translate(x,0);
       stencil(c,'M-19 3H18V21H-19Z M-16 6V18H15V9H-9V13H12V16H-13V8H15V6Z',red);
       dot(c,0,13,2.2,gold);c.restore()
     }
     for(let y=32;y<H-24;y+=34)petal(c,9,y,6.7,red,gold);
     line(c,13,25,W-13,25,2.25,black);line(c,19,24,19,H-24,1.63,black);
     c.restore()
   }
 }
 function joint(x,y,r=4.1){
   dot(g,x,y,r+1,black);dot(g,x,y,r,gold);dot(g,x,y,r*.45,black)
 }
 function figure(x,y,size,phase,speed,tuck,bow,tilt,dark=false){
   // y is the withers. Paper rivets pivot in opposite pairs during
   // the trot. The knees bend forward, the hocks behind the animal.
   const main=dark?blue:red,other=dark?red:blue;
   const cut=(shape,fill,edge=black,w=2.4)=>stencil(g,shape,fill,edge,w);
   g.save();g.translate(x,y);g.scale(size,abs(size));g.rotate(tilt);
   line(g,-18,-4,-91,426,4.5,'#432022c9');
   line(g,49,-28,149,401,3.4,'#432022a6');
   g.save();g.translate(-54,-3);g.rotate(.24*speed*sin(phase+.58)+.42*tuck+.042*sin(phase*.32));
   cut('M0 4C-24 -21 -42 2 -61 -3Q-71 -6 -76 -16C-81 1 -64 9 -51 8C-73 18 -79 14 -86 7Q-79 27 -55 22C-79 31 -82 35 -94 31Q-79 49 -47 29L-65 46C-34 42 -25 11 -2 12Z',black);
   cut('M-6 4Q-24 -2 -39 15Q-54 29 -69 31Q-48 20 -42 11Q-25 -3 -6 4Z',main,'');
   cut('M-6 7Q-34 9 -46 30Q-27 15 -6 11Z',gold,'');
   joint(-6,7,3.6);g.restore();
   function leg(front,far){
     const f=front?1:-1;
     const a=phase+(far?PI:0)+(front?PI:0);
     const kick=sin(a),bend=max(0,-cos(a));
     g.save();g.translate(f*(far?39:45),12);
     g.rotate(f*(.08+far*.15)-kick*speed*.63-f*tuck*.95);
     cut(front?'M-11 -4Q-1 -15 11 -4L7 17 3 44 -5 45 -9 13Z':'M-11 -9Q-21 7 -9 21L-6 44 5 44 11 12 12 -6Z',far?black:main);
     cut('M-4 10L4 11 0 31Z',gold,'');
     g.translate(0,42);
     g.rotate(f*(.17+bend*speed*.86+tuck*1.43));
     cut('M-5 -4Q0 -11 5 -3L3 19 7 29 4 35 -5 34 -7 27 -3 17Z',far?black:main);
     cut('M-6 32L6 30 15 40 13 43H-8Z',black);
     line(g,-6,28,5,26,2.9,gold);joint(0,0,3.3);
     g.restore()
   }
   leg(0,1);leg(1,1);
   cut('M-17 -18Q-58 -35 -68 0Q-70 23 -49 27Q-29 26 -21 21Q-4 29 25 24Q59 30 60 3Q59 -14 37 -22Q14 -15 -17 -18Z',main,black,3.4);
   for(const x of [-50,42]){petal(g,x,0,11,black,gold);petal(g,x,0,7.4,chalk,main)}
   leg(0,0);leg(1,0);joint(-45,12);joint(45,12);
   // The jaw and forelock move along with the head, not the saddle.
   g.save();g.translate(36,0);g.rotate(bow);
   cut('M-16 -18Q1 -92 57 -66L69 -64 56 -59Q28 -55 31 -14L17 11 4 9Z',main);
   cut('M-22 -14Q-5 -78 41 -71L22 -77Q51 -80 61 -61C24 -63 14 -39 -4 -18Z',black);
   for(let j=0;j<6;j++)line(g,-14+5*j,-24-6.4*j,1+4*j,-29-6.2*j,2.3,j%2?gold:main);
   cut('M-1 -40L34 -30 33 -24 -4 -33Z',other);
   for(let j=0;j<4;j++)dot(g,2+j*9,-35+j*2.42,1.9,gold);
   cut('M41 -57Q38 -67 28 -75L37 -76 47 -70Q53 -80 61 -81L56 -66 68 -65Q82 -60 89 -40Q94 -32 85 -28L77 -27 58 -40Q35 -27 34 -54Z',main);
   cut('M50 -54Q65 -64 72 -51Q66 -39 50 -54Z',chalk,black,1.8);
   dot(g,64,-52,4.6,black);dot(g,66,-53,1.4,chalk);
   cut('M76 -49L67 -36 71 -33 80 -45Z',gold,black,1.8);
   cut('M78 -28Q74 -23 66 -30Q47 -20 45 -3Q27 -17 47 -43Z',other);
   joint(48,-39);
   cut('M70 -63Q84 -62 81 -52Q80 -58 68 -56Z M80 -39L85 -39 85 -35Z',black,'');
   dot(g,39,-15,5,gold);dot(g,39,-15,2,black);
   line(g,40,-10,38,1,3,main);line(g,43,-11,44,2,2,main);
   joint(6,1);g.restore();
   cut('M-34 -23Q-7 -16 22 -25L31 18 -2 35 -34 19Z',other,black,3.1);
   cut('M-29 -19L-23 14 -2 25 23 13 17 -18Z',other,gold,2);
   petal(g,0,3,15,gold,main);petal(g,0,3,10,main,gold);
   cut('M-34 -17L-42 -33Q-30 -35 -27 -25Q-6 -20 15 -26Q17 -36 27 -35L25 -19Q-4 -8 -34 -17Z',black);
   for(let j=0;j<7;j++){const x=-30+9*j;dot(g,x,-17-abs(x+6)*.11,1.8,gold)}
   for(let j=0;j<5;j++)dot(g,-25+12*j,31-abs(j-2)*5.3,2.2,gold);
   g.restore()
 }
 function boat(x,y){
   g.save();g.translate(x,y);
   stencil(g,'M-147 -10L-107 -4H98L146 -17Q132 7 96 22L-111 15Q-127 12 -147 -10Z',black,black);
   stencil(g,'M-125 -1L-96 3H98L129 -5 114 4 94 9 -109 8Z',red);
   for(let j=0;j<7;j++)dot(g,30*j-89,12,1.6,gold);
   petal(g,110,3,6.6,gold,red);
   g.restore()
 }
 function water(t){
   for(let row=0;row<6;row++){
     const y=367+row*20,z=2*row;
     g.save();g.translate(0,y);
     for(let j=0;j<3;j++){
       g.beginPath();g.moveTo(0,0);
       for(let x=0;x<=W;x+=4){
         const v=(3+row)*sin(x*.034+z+t*2.2)+(2+row)*cos(x*.066+z-t*1.16);
         g.lineTo(x,v+4*j)
       }
       if(j){
         g.strokeStyle=j===1?'#ffd17a':'#a33a1e';g.lineWidth=j;g.stroke()
       }else{
         g.lineTo(W,192);g.lineTo(0,192);g.fillStyle=row<3?'#793423':black;g.fill()
       }
     }
     g.restore()
   }
 }
 function banks(t){
   for(let i=0;i<2;i++){
     g.save();g.translate(i?W:0,0);g.scale(i?-1:1,1);
     stencil(g,'M0 304Q80 381 119 382L91 397Q154 420 202 397L188 417Q237 443 313 440L298 475H0Z',black);
     for(let j=0;j<8;j++){
       g.save();g.translate(j*27+23,426);g.rotate(.18+.068*j+.076*sin(t*2+j));
       const dy=30+42*sin(.63*j+.31)**2;
       line(g,0,0,3,-dy,2.8,black);line(g,3,-dy,7,-dy-13,6,red);
       g.restore()
     }
     g.restore()
   }
 }
 function frame(t,pos){
   const {x,raise,gait,phase,fold,tilt,bow,ferry,meet}=pos;
   g.lineJoin='round';g.lineCap='round';
   g.drawImage(panel.canvas,0,0);
   g.save();g.beginPath();g.rect(20,26,W-40,H-52);g.clip();
   // Very slow wind through the valley.
   for(let j=0;j<3;j++){
     const u=358+((t*5+72*j)%398),v=63+17*j+5*sin(t+j),b=sin(3*t+j);
     g.save();g.translate(u,v);g.scale(1-j*.13,1-j*.13);
     g.beginPath();g.moveTo(-18,-8*b-3);g.quadraticCurveTo(-4,-4,0,4);
     g.quadraticCurveTo(4,-3,15,-8*b-2);
     g.strokeStyle=black;g.lineWidth=2.6;g.stroke();g.restore()
   }
   const f=1.43*sin(t*3.6),lift=3+6*meet;
   figure(862-lift,208+1.4*sin(t*3.21),-.99,.42*t,0,0,.07+.34*meet+.06*sin(t*3.4),0,true);
   if(ferry>=0)boat(ferry,345+f);
   figure(x,226-raise,.805,phase,gait,fold,bow,tilt);
   water(t);banks(t);
   g.restore();tex.needsUpdate=true
 }
 dye(panel);
 return {tex,frame}
}
