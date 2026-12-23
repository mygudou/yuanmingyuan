// Original ink panoramas. A fixed seed keeps each fibre, leaf and line
// the same across a second look. No random draw touches the world.
function paintGardenScroll(canvas,page){
 const W=1500,H=500,k=1.6;
 canvas.width=W*k;canvas.height=H*k;
 const ctx=canvas.getContext('2d');
 ctx.scale(k,k);
 ctx.lineJoin=ctx.lineCap='round';
 let state=page.code.charCodeAt(0)*912093;
 const random=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296;
 const paper=ctx.createLinearGradient(0,0,0,H);
 for(const [t,c] of [[0,'#c3a769'],[.17,'#e4c993'],[.43,'#ecdbb4'],[.68,'#e8d3a1'],[1,'#c2a364']])
   paper.addColorStop(t,c);
 ctx.fillStyle=paper;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.beginPath();ctx.rect(42,13,W-84,H-26);ctx.clip();
 paintGardenScene(ctx,page,random);
 ctx.restore();
 for(const x of [11,W-42]){
   ctx.fillStyle='#536854';ctx.fillRect(x,0,31,H);
   ctx.strokeStyle='#dbc486';ctx.lineWidth=1;
   for(const s of [1.5,4,25,28.5]){
     ctx.beginPath();ctx.moveTo(x+s,0);ctx.lineTo(x+s,H);ctx.stroke()
   }
   ctx.globalAlpha=.48;
   for(let y=0;y<H;y+=16){
     ctx.beginPath();ctx.moveTo(x+7,y);ctx.lineTo(x+15,y+8);ctx.lineTo(x+23,y);
     ctx.lineTo(x+15,y-8);ctx.closePath();ctx.stroke()
   }
   ctx.globalAlpha=1
 }
 for(const y of [11,14,486,489]){
   ctx.fillStyle='#8d603398';ctx.fillRect(42,y,1416,1)
 }
 ctx.save();ctx.globalCompositeOperation='multiply';
 for(let i=0;i<9100;i++){
   const x=random()*W,y=random()*H,w=random();
   ctx.fillStyle=w>.89?'#aa915822':'#76532514';ctx.fillRect(x,y,w*3.2,.27+random()*.55)
 }
 for(let i=0;i<W;i++){
   ctx.fillStyle=random()>.55?'#7e613009':'#9a8d720c';ctx.fillRect(i,0,random()*.6,H)
 }
 for(let i=0;i<H;i+=1.655){
   ctx.fillStyle='#87502113';ctx.fillRect(0,i,W,.31)
 }
 ctx.restore()
}
function paintGardenScene(c,page,rand){
 const {sin,cos,PI,min,max}=Math;
 const wet='#1e352f',ink='#28352c',seal='#9c3020',flame='#b44425',gold='#dab66b',paper='#ebd9a4',jade='#467064';
 const rn=(l,h)=>l+rand()*(h-l),pick=a=>a[Math.floor(a.length*rand())];
 function path(d,color,edge,w=1){
    const a=new Path2D(d);
    if(color){c.fillStyle=color;c.fill(a)}
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(a)}
 }
 function line(x,z,u,v,color=ink,w=1){
    c.strokeStyle=color;c.lineWidth=w;
    c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke()
 }
 function q(x,y,a,b,u,v,color=ink,w=1){
    c.strokeStyle=color;c.lineWidth=w;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);c.stroke()
 }
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function oval(x,y,w,h,color,angle=0,stroke){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,2*PI);c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=.68;c.stroke()}
 }
 function at(x,y,scale,draw,turn=0,flipped=false){
    c.save();c.translate(x,y);c.rotate(turn);c.scale(flipped?-scale:scale,scale);draw();c.restore()
 }
 function wash(x,y,r,h,rgb,power){
    c.save();c.translate(x,y);c.scale(r,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba('+rgb+','+power+')');g.addColorStop(1,'rgba('+rgb+',0)');
    rect(-1,-1,2,2,g);c.restore()
 }
 function sky(){
   const dusk=['C','D'].includes(page.code);
   if(dusk){
     const g=c.createLinearGradient(0,0,0,480);
     g.addColorStop(0,'#37585c');g.addColorStop(.39,'#607d79b5');g.addColorStop(.64,'#cf966070');g.addColorStop(1,'#36594cbb');
     rect(0,0,1500,500,g)
   }
   const sun=page.code==='A'?431:page.code==='B'?992:page.code==='G'?383:page.code==='H'?771:dusk?347:566;
   wash(sun,117,167,141,'239,168,96',.47);
   oval(sun,115,dusk?41:47,dusk?41:47,dusk?'#ffe69c':'#bb4b2eaf');
   for(let i=0;i<9;i++){
      const x=rn(0,1500),a=rn(99,269);
      wash(x,a,rn(115,420),rn(16,47),'244,222,170',rn(.13,.47))
   }
   // Soft washes first. Leave a pale vein between successive ridges.
   for(let k=0;k<4;k++){
     const y=154+k*32,base=244+k*10,f=rand()*PI;
     const g=c.createLinearGradient(0,y-70,0,base+10);
     const colors=['#7f9981ad','#648574ab','#55776ca8','#435e51a0'];
     g.addColorStop(0,colors[k]);g.addColorStop(1,'#b9bc9304');
     let bump=0;const samples=[];
     c.beginPath();c.moveTo(0,base);
     for(let x=0;x<=1500;x+=2.5){
       bump=bump*.91+rn(-2.65,2.65);
       const ly=y+bump+sin(x*.015+f)*18+cos(.031*x-k)*8+sin(.0037*x-f)*38+4.3*sin(.084*x+f);
       c.lineTo(x,ly);samples.push([x,ly])
     }
     c.lineTo(1500,base);c.closePath();c.fillStyle=g;c.fill();
     for(const [x,y0] of samples){
       if(rand()<.16)q(x,y0+2,x+rn(-14,-3),y0+8,x-rn(13,28),y0+rn(17,45),'#2f63552c',rn(.41,1.4));
       if(k>1&&rand()<.57)oval(x,y0-1,rn(.59,2.1),rn(.8,3.6),'#31534253')
     }
   }
   for(let i=0;i<27;i++){
     const x=rn(-29,1468),y=rn(180,273),s=rn(43,282);
     wash(x,y,s,rn(3.5,15.36),'241,227,189',rn(.13,.67));
     line(x-s*.31,y,x+s*.76,y+rn(-.8,.6),'#ffe8bd70',rn(.3,.77))
   }
   for(let i=0;i<6;i++){
     const x=sun+44+i*24,y=167-i*6+rn(-14,17),d=rn(5,12);
     q(x-d,y-4,x-2,y-6,x,y+1,ink,1.35);q(x,y+1,x+3,y-4,x+d,y-4,ink,.86)
   }
   for(let x=0;x<1500;x+=rn(2,11)){
     const h=rn(1,11)+8+9*sin(x*.023);
     if(h>1)oval(x,277-h*.5,rn(2,9),h*.6,pick(['#42675f70','#394f4588','#9478489c','#9e794e9e']))
   }
   rect(0,278,1500,1.2,'#574f3696')
 }
 function ripples(x,y,w,n){
   for(let i=0;i<n;i++){
     const r=rn(2.6,w*.33),a=x+rn(-.5,.5)*w,h=y+rn(-.19,.19)*w;
     q(a,h,a+r*.38,h+rn(-2,1.6),a+r,h+.46,pick(['#1d4d4263','#f1e5bc9a','#23493690','#d9bf7275']),rn(.26,.91))
   }
 }
 function lake(){
   const twilight=page.code==='C'||page.code==='D';
   const grad=c.createLinearGradient(0,274,0,493);
   grad.addColorStop(0,twilight?'#e0ba71aa':'#e4d49ca9');grad.addColorStop(1,twilight?'#244c4b':'#81a18a');
   rect(0,278,1500,215,grad);
   c.save();c.globalAlpha=.19;
   for(let y=280;y<481;y+=2){
     const f=y-280;
     c.drawImage(c.canvas,0,(276-f*.76)*1.6,2400,3,rn(-1,1)*(2+f*.18),y,1500,2.02)
   }
   c.restore();
   for(let i=0;i<1240;i++){
     const x=rn(0,1510),y=rn(278,491),w=rn(2,45);
     line(x,y,x+w,y+rn(-.65,.82),pick(['#314a3838','#e5e7c246','#fcf3c269','#23372c26']),rn(.21,.92))
   }
 }
 function hillside(x,y,w,h,green='#758456'){
    at(x,y,1,()=>{
      oval(0,5,w*.55,h*.23,'#3c513aa0');
      oval(0,-h*.08,w*.52,h*.48,green);
      for(let i=0;i<w*.94;i++){
        const a=rn(-.5,.5)*w,b=h*(-.12-.44*Math.sqrt(1-4*a*a/(w*w)))+rn(-5,h*.5);
        if(i%3===0)oval(a,b,rn(2,9),rn(.5,3),pick(['#354c34b0','#182b2189','#c9ac6879']));
        else line(a,b,a+rn(2,15),b-rn(0,5),'#28371c84',rn(.21,.77))
      }
    })
 }
 function rock(x,y,s){
   at(x,y,s,()=>{
     path('M-54,1L-38,-13 -29,-33 -17,-38 -14,-49 6,-59 21,-57 26,-45 38,-32 46,-13 53,-4 34,5 4,9Z','#7b8871','#394837',1.15);
     path('M-54,1L-33,-14 -25,-35 -12,-38 5,-57 13,-55 -3,-35 -8,-17 -1,-2 23,6 4,9Z','#a7a277');
     path('M20,-56L27,-43 39,-33 46,-15 52,-5 34,2 37,-15 17,-10 24,-38 16,-34Z','#3d574c');
     path('M-42,-8L-29,-17 -23,-30 -5,-35 3,-46 17,-51 M-12,-46L-20,-21 -16,-17 -25,-9 -13,4 M-4,3L6,-2 9,-17 29,-30 M18,-11L28,-18 35,-19',null,'#293c31',.95);
     for(let i=0;i<34;i++){
       const a=rn(-29,27),b=rn(-32,2);
       line(a,b,a+rn(2,10),b-rn(1,17),'#1f3f3585',rn(.18,.83))
     }
     for(let i=0;i<27;i++)oval(rn(-22,19),rn(-8,1),rn(1.6,4),rn(.6,1.7),pick(['#283c2e','#465431','#b4893e']));
   })
 }
 // Layered bark and dry tips. Branches are jointed, with a separate
 // outline for the side that catches the water's reflected light.
 function tree(x,y,k,type='pine',flip=false){
   at(x,y,k,()=>{
     const bloom=type==='apricot',willow=type==='willow';
     const green=willow?['#456047','#6d7c39','#8e953e','#ac9947']:
       ['#374b37','#27372b','#254335','#45614b','#7c783a'];
     path('M-37,4 Q-22,-1 -15,-9 C6,-39 -12,-96 -14,-133 Q-13,-173 11,-205 L17,-202 Q-1,-141 7,-119 C18,-67 3,-47 15,-15 Q19,-6 39,0 L12,-1 20,6 -6,0Z','#4a3c29','#2f3022',1.57);
     for(let j=0;j<13;j++){
       const a=rn(-12,12);
       q(a,-6,a+10,-39,a-2,-102,pick(['#b39c6299','#201807c6','#e1ce8980']),rn(.42,1.6))
     }
     function branch(u,v,t,l,w,depth){
       const ux=u+l*cos(t),vy=v+l*sin(t),cx=u+cos(t+.18)*l*.57,cy=v+sin(t+.18)*l*.57;
       q(u,v,cx,cy,ux,vy,'#393423',w);
       if(w>2)q(u-w*.22,v,cx-w*.22,cy,ux,vy,'#a78952',w*.15);
       if(depth>0){
         const count=depth>1?2:3;
         for(let i=0;i<count;i++){
           let ang=t+(i/(count-1)-.5)*rn(.63,1.49);
           if(bloom||willow)ang=ang*.86-.27;
           branch(ux,vy,ang,l*rn(.49,.78),w*.48,depth-1)
         }
         if(rand()>.54)return
       }
       if(willow){
         for(let j=0;j<7;j++){
           const a=ux+rn(-13,14),b=vy+rn(-8,9),d=rn(54,155),lean=rn(9,24);
           q(a,b,a+lean,b+d*.48,a+lean*.53,b+d,pick(green),rn(.48,1.06));
           for(let f=0;f<1;f+=rn(.035,.075)){
             const h=a+lean*f*(2-1.47*f);
             oval(h+rn(-1.5,1.5),b+d*f,rand()*1.1+.48,rn(3,7),pick(green),rn(-.53,.46))
           }
         }
       }else if(bloom){
         for(let j=0;j<29;j++){
           const a=rn(-26,26),b=rn(-17,17),s=rn(.8,3.4);
           if(Math.abs(a)>18&&Math.abs(b)>11)continue;
           oval(ux+a,vy+b,s*1.15,s,pick(['#f3dbb9','#b86447','#a44831','#fedbb8','#f8d1ba','#eed9c0']),rn(-1,1));
           if(s>2.45)oval(ux+a-.8,vy+b,s*.42,s*.41,'#a54725')
         }
       }else{
         for(let j=0;j<14;j++){
           const a=ux+rn(-39,39),b=vy+rn(-7,9)+Math.abs(a-ux)*.17;
           oval(a,b,rn(5,17),rn(3.8,9.5),pick(green),rn(-.26,.27));
           for(let m=0;m<13;m++){
             const t=rn(.24,PI-.27);
             line(a,b,a+cos(t)*rn(5,15),b-sin(t)*rn(6,16),pick(green),rn(.53,1.5))
           }
         }
       }
     }
     const n=willow?7:9;
     for(let i=0;i<n;i++){
       const v=-62-i*16,side=i%2===0;
       branch(v<-177?7:v<-90?-6:4,v,side?rn(-1.58,-.14):rn(-3.27,-1.82),
         i===n-1?52:rn(41,79),rn(4.2,9.7),willow?1:2)
     }
   },0,flip)
 }
 function roofs(x,y,k,tile,large=false){
   at(x,y,k,()=>{
     const color=tile||'#3d6252';
     path('M-142,3 Q-86,-1 -40,-57 Q0,-53 40,-57 Q82,-12 142,3 Q82,28 0,28 Q-87,28 -142,3Z',color,ink,1.5);
     for(let j=-16;j<=16;j++){
       const a=j*2.6,b=j*8.38;
       q(a,-55,(a+b)*.45,-5,b,25-(j*j*.074),j%2?'#89a18b96':'#272e22a1',1.38)
     }
     path('M-145,-1 Q-86,20 0,20 Q87,20 145,-1 L140,7 Q85,31 0,31 Q-85,31 -140,7Z','#28372d',ink);
     q(-142,1,-4,44,142,1,gold,2.82);
     q(-39,-57,0,-54,39,-57,'#393828',5);
     for(const sign of [-1,1]){
       const a=sign*39,b=sign*145;
       q(a,-56,sign*85,-6,b,0,ink,4.74);q(a,-58,sign*85,-10,b,-2,gold,1.54);
       q(b,1,b+sign*7,-2,b+sign*8,-10,'#513928',2.3);
       q(a,-57,a+sign*9,-60,a+sign*9,-68,ink,4.4);
       oval(a+sign*10,-67,4.2,3.6,gold,0,ink);
       for(let i=0;i<6;i++)oval(sign*(104+6*i),-10+(i-1)*1.2,2,2.7,'#e8c375',.23,ink)
     }
     if(!large){
       for(let i=-3;i<=3;i++)line(i*15,28-i*i*.37,i*15,32-i*i*.37,'#aa8360',2)
     }
   })
 }
 function hall(x,y,k,opts={}){
   at(x,y,k,()=>{
     const red=opts.red||'#833528';
     rect(-98,-94,196,92,opts.open?'#493f2a75':'#302f22');
     if(!opts.open){
       for(let b=-3;b<=3;b++){
         const x=b*26-11;rect(x,-69,22,46,'#ad8b53');
         for(let i=0;i<5;i++)line(x+2+i*4.8,-69,x+2+i*4.8,-24,'#402d20',1.72);
         for(let i=0;i<9;i++)line(x,-68+i*5,x+22,-68+i*5,'#533526',1.3);
         rect(x,-22,22,19,red)
       }
     }
     for(const i of [-98,-61,-32,32,61,98]){
       rect(i-5,-81,10,86,'#522919');rect(i-4,-81,6,85,red);line(i-4,-70,i-4,-1,'#d67948',1.85);
       rect(i-6,-4,12,9,'#d2b681');rect(i-5,-74,10,5,'#c5934e')
     }
     rect(-112,-92,224,21,red);
     for(let i=-10;i<=10;i++){
       rect(i*10-4,-90,8,12,'#296357');
       oval(i*10,-83,2.3,1.4,'#d8b157')
     }
     rect(-27,-86,54,18,'#c28f56');rect(-25,-84,50,14,'#223536');
     for(let j=-1;j<=1;j++)path('M'+(j*12-2)+',-80 l5,0 -4,3 3,4 -4,-2',null,gold,1.4);
     roofs(0,-113,1.04,opts.tile,true);
     if(opts.double){
       rect(-55,-164,110,18,'#4b2b1d');
       roofs(0,-178,.74,opts.tile)
     }
     rect(-118,4,236,14,'#b4a480');rect(-122,2,244,5,'#ddc691');
     for(let i=0;i<4;i++){
       line(-38-i*4,8+i*4,38+i*4,8+i*4,'#624a2d',2.48);
       line(-38-i*4,9+i*4,38+i*4,9+i*4,'#e3c99b',1.46)
     }
   })
 }
 function bridge(x,y,k){
   at(x,y,k,()=>{
     path('M-223,0 Q0,-133 223,0 L198,0 Q177,-23 158,0 L104,0 Q0,-102 -104,0 L-158,0 Q-177,-23 -198,0Z','#b1a480','#463d2d',1.52);
     q(-224,-1,0,-137,224,-1,'#f3dca1',6);
     q(-224,-5,0,-140,224,-5,'#574328',.88);
     for(let i=-7;i<=7;i++){
       const x=i*29,h=-70+x*x*.00136;
       line(x,h+1,x,h-22,'#625942',5.6);line(x-1,h,x-1,h-24,'#e5cca2',3.58);
       oval(x,h-22,4.5,4.31,'#d8bc88',0,'#634f32');
       if(i<7)line(x+2,h-15,x+28,-83+(x+29)*(x+29)*.00136,'#ead39c',3.3)
     }
     q(-104,0,0,-102,104,0,'#514634',3.6);
     q(-105,0,0,-113,105,0,'#dfc98b',1.71);
     for(let i=-9;i<=9;i++){
       const x=i*11;
       line(x,-51+x*x*.0048,x*1.07,-57+x*x*.0047,'#49371c',.89)
     }
   })
 }
 function figure(x,y,k,color,pose=0,flip=false){
   at(x,y,k,()=>{
     oval(0,1,19,3.33,'#15292155');
     for(const side of [-1,1]){
       const a=pose===1&&side===1?17:6*side;
       line(side*5,-28,a,-3,'#2f3930',7);
       path('M'+(a-4)+',-4 l6,-1 5,3 4,0 -1,3 -14,0Z',pose===1?'#ca9566':ink);
       if(pose!==1)line(a-3,-.1,a+9,-.1,paper,.69)
     }
     path('M-10,-56 Q-15,-32 -23,-14 Q-3,-7 20,-15 Q12,-34 11,-56 Q0,-65 -10,-56Z',color,ink,1.48);
     q(3,-46,4,-34,11,-13,'#48241791',1.1);
     q(-11,-17,-6,-32,-8,-47,'#402d203d',4.3);
     q(-12,-37,0,-33,13,-38,'#4a3018',3.3);
     oval(0,-37,2.87,2.87,gold,0,ink);
     const face='#c58e57';
     oval(0,-65,8.35,10.97,face,.05,ink);
     path('M-9,-64 Q-14,-76 -1,-77 Q8,-78 9,-70 L-2,-70 Q-4,-62 -8,-60Z','#12211d');
     oval(-8,-76,4.9,3.5,ink);
     q(-7,-65,-17,-56,-11,-43,ink,1.8);
     line(5,-66,6,-66,ink,1.38);line(5.7,-60,8,-60,ink,.79);
     path('M-4,-57L4,-52 11,-58 6,-48Z',paper,ink,.9);
     const holding=pose===1||pose===2;
     const a=pose===1?33:pose===2?20:17,b=pose===2?-71:pose===1?-45:-29;
     q(7,-51,15,-35,a,b,ink,11);q(7,-51,15,-35,a,b,color,8.72);
     line(a,b,a+3,b-3,face,4.65);
     const handX=holding?a-11:8,handY=holding?b+16:-40;
     q(-6,-51,-17,-23,handX,handY,ink,13.28);
     q(-6,-51,-17,-23,handX,handY,color,11);
     line(handX,handY,handX+4,handY-1,face,4.5);
     if(pose===1){
       path('M-23,-68 Q-14,-74 0,-87 L21,-72Z','#c09955',ink);
       line(-23,-68,20,-72,ink,2.8);
       line(72,-109,-21,8,'#392713',2.9);line(73,-109,-20,8,'#c39144',1.2)
     }
   },0,flip)
 }
 function boat(x,y,k,lights){
   at(x,y,k,()=>{
     ripples(-30,8,221,41);
     path('M-175,-39 Q-121,-15 -31,-18 Q91,-15 165,-38 Q137,-9 91,-1 Q6,6 -121,0Z','#584025','#232a20',2.66);
     q(-161,-31,-5,5,160,-34,'#a08554',4.43);q(-173,-37,-2,6,165,-37,'#d8bd78',1.99);
     for(let i=-5;i<=5;i++)line(i*23,-10-1.5*i,i*23+8,-4-i*i*.4,'#3c2414',.89);
     path('M-82,-20 Q-83,-91 -42,-85 L35,-83 Q63,-81 72,-23 Q0,-14 -82,-20Z','#5d5434',ink,2.3);
     for(let j=0;j<6;j++){
       q(-37+j*13,-84,-6+j*13,-83,-1+j*14,-20,j%2?'#c49a56':'#231d11',3.24)
     }
     path('M-76,-22 Q-77,-71 -44,-78 Q-12,-77 -9,-20Z','#2a3026');
     q(-76,-20,-67,-94,-41,-81,paper,2.3);
     for(let j=0;j<9;j++)line(-23+j*5,-80,-6+j*8,-20,'#d7ae666e',1.95);
     if(lights){
       line(-99,-22,-104,-133,ink,3.3);
       line(-110,-126,-62,-129,ink,2.84);
       lantern(-71,-99,1.08,true)
     }else{
       figure(96,-24,1.19,'#556b5b',1,true);
       oval(-107,-25,23,8,'#ad8541',0,ink);
       path('M-129,-28L-123,-48Q-109,-43 -90,-52L-86,-29 Q-101,-22 -129,-28Z','#947032',ink);
       oval(-107,-48,17,4,'#53422d',-.13,ink);
       q(-122,-48,-119,-73,-90,-51,'#a88142',2.5);
       for(let i=0;i<8;i++)line(-125+i*5,-42,-124+i*5,-28,'#dfab60',.84)
     }
   })
 }
 function lantern(x,y,k,lit=false){
   at(x,y,k,()=>{
     line(0,-13,0,-26,ink,1);
     if(lit)wash(0,0,58,58,'255,197,76',.73);
     oval(0,0,11.8,16.6,lit?'#f5992e':seal,.02,'#76341a');
     for(let i=-2;i<=2;i++)q(i*2.5,-14,i*7.5,-1,i*2.5,14,lit?'#af461e':'#d3822d',.76);
     if(lit)oval(0,0,5,10,'#ffe186bc');
     for(const v of [-17,14])rect(-6.8,v,13.5,3.69,'#56371b');
     line(0,17,0,26,'#872518',1);
     for(let a=-2;a<=2;a++)line(0,23,a,32,flame,.93)
   })
 }
 function lotus(x,y,k,n){
   at(x,y,k,()=>{
     for(let j=0;j<n;j++){
       const u=rn(-160,160),s=rn(.43,1.06),v=rn(-42,46),f=rand();
       at(u,v,s,()=>{
         const h=f>.8?rn(55,93):rn(16,69);
         oval(1,1,34,4.26,'#1c493d6a',.03);
         q(0,2,-1,-h*.45,4,-h,'#273f29',1.63);
         if(f>.8){
           for(let i=-3;i<=3;i++){
             at(4,-h,1,()=>path('M0,3 Q-11,-5 -3,-33 Q10,-13 0,3Z',i%2?'#d28470':'#f3d4ad','#8a4335',.96),i*.46)
           }
           oval(3,-h,7,3.4,'#cb9139',0,ink)
         }else{
           at(4,-h,1,()=>{
             const color=pick(['#25443b','#386251','#54785d','#425b3f','#8a8c50','#354f32']);
             path('M0,1 L-8,-13 Q-35,-14 -43,-2 Q-36,10 -20,9 Q11,21 40,4 Q52,-14 5,-13Z',color,'#28432e',1.25);
             for(let i=-4;i<=4;i++)q(2,2,i*7,3,i*9,i>2?4:9,'#dfd08c76',.89);
             q(-39,-6,-8,-20,-7,-10,'#e7c5819c',1.24)
           },rn(-.4,.44))
         }
       })
     }
   })
 }
 function grasses(x,y,k){
   at(x,y,k,()=>{
     for(let i=0;i<48;i++){
       const a=rn(-110,110),h=rn(12,48),dx=rn(-34,44);
       q(a,2,a+dx*.43,-h*.71,a+dx,-h,pick(['#33492d','#67642e','#486333','#866534']),rn(.56,2.1));
       if(i%5===0)oval(a+dx,-h,2.22,8.5,'#9d6c33',dx/h)
     }
   })
 }
 function sealMark(x,y,text){
   at(x,y,1,()=>{
     rect(-14,-14,28,28,'#9b3020');
     for(let j=0;j<5;j++)line(-14+j*5.9,-14,-16+j*6,13,'#b2592a',.53);
     c.textAlign='center';c.fillStyle=paper;c.font='bold 11px "Songti SC",serif';
     for(let j=0;j<text.length;j++)c.fillText(text[j],j<2?5.9:-5.9,j%2?10:-1.5);
     for(let j=0;j<56;j++)rect(rn(-15,15),rn(-15,15),rn(.2,1.32),rn(.31,1.73),'#f6da9898')
   },-.051)
 }
 function inscription(title,light=false){
   c.textAlign='center';c.fillStyle=light?'#edd29d':'#29342b';
   c.font='34px "Kaiti SC","STKaiti","Songti SC",serif';
   let y=78;
   for(const s of title){c.fillText(s,1396,y);y+=39}
   sealMark(1395,y-3,'三园小景')
 }
 // Eight different moments along the shore. Architecture frames each
 // small human gesture, including a second detail outside the centre.
 function courtyard(){
   const a=page.code;
   if(a==='A'){
      hall(299,277,.51,{tile:'#756136',double:true});
      hall(1084,259,.7,{tile:'#4a7164',open:true});
      lake();bridge(798,318,1.47);
      hillside(260,301,583,43);hillside(1320,309,538,58);
      for(let j=0;j<5;j++)tree(1096+j*54,301,rn(.24,.48),j%2?'willow':'pine');
      hillside(103,364,398,89,'#777843');rock(183,363,.69);grasses(179,357,.77);
      tree(312,292,.72,'willow');tree(106,364,1.17,'pine',true);
      rock(433,311,.8);rock(1134,314,1.27);rock(1226,333,1.6);
      figure(733,214,.6,'#af4832',0,false);
      figure(773,212,.56,'#2f5a51',0,true);
      boat(964,399,.99,false);
      ripples(621,374,179,65);
      lotus(420,401,.77,28);lotus(1254,440,.87,23);
      hillside(140,481,666,92);lotus(497,497,1.41,23);
      rock(172,460,1.35);grasses(72,471,1.29);grasses(791,488,.67);
      lotus(126,470,1.25,14);
      // A pair of cloth shoes under the leaf. The boatman is barefoot.
      for(const i of [0,1])at(269+i*46,429+i*5,1,()=>{
        path('M-24,-12 Q-17,-16 -7,-11 Q7,-15 17,-19 C25,-22 28,-5 23,0 Q0,6 -23,2Z','#21372e','#20221c',1.3);
        oval(-10,-10,11,4,'#121f18',-.14,'#edcb8b');q(-24,1,2,6,23,0,paper,3.6)
      },.12-i*.23);
      q(232,467,214,403,263,385,wet,3.7);
      oval(267,381,73,17,'#365845',-.17,ink);
      q(196,392,252,388,324,370,'#8d9154',1.83)
   }else if(a==='B'){
      hall(827,226,.91,{tile:'#61573a'});hall(603,237,.61);hall(1159,239,.57,{tile:'#5e7c6b'});
      for(let i=0;i<12;i++)tree(460+68*i,rn(244,292),rn(.32,.64),'apricot',i%2);
      lake();hillside(738,385,1549,142,'#998a58');
      path('M42,349 L1431,283 1460,379 44,493Z','#b5995d');
      path('M59,285 Q400,242 822,244 L1327,249 Q1478,248 1516,237 L1504,334 L798,311 Q368,310 40,379Z','#d3c091',ink,1.48);
      q(42,283,571,217,1494,246,'#384d3c',16);
      q(42,278,571,212,1494,241,'#b69b5f',3.43);
      for(let x=50;x<1460;x+=7){
        const t=x/1450,y=281-130*t+94*t*t;
        line(x,y-3,x-1,y+7,'#263d32',2.12);
        if(x%7===1&&Math.abs(x-757)<129)line(x,y+6,x+1,y+9,'#d4b665',1.1)
      }
      for(let i=0;i<8;i++)rock(62+i*172,345-i*4,rn(.43,.99));
      tree(1150,392,1.19,'apricot');tree(532,351,.8,'apricot');
      tree(223,426,1.43,'apricot');rock(1257,429,1.54);
      grasses(121,446,1.21);grasses(1260,429,1.12);
      figure(707,369,.96,'#a1442e',2);
      figure(809,231,1.14,'#2e574a',2,true);
      q(790,209,825,206,832,258,'#212e22',14.3);
      q(790,208,827,210,827,235,'#3c675a',9.4);
      line(826,261,837,258,'#182d21',7.9);line(829,266,838,264,paper,1.6);
      rect(807,208,16,13,'#e6ab55');
      for(let j=0;j<5;j++)line(809+j*3,211,808+j*3,215,seal,.82);
      q(695,344,774,279,863,320,'#957b47',.61);
      for(let i=0;i<151;i++)oval(rn(151,1371),rn(328,463),rn(.81,2.76),rn(.81,2.76),'#f9dcc0c6',.4);
      for(let i=0;i<11;i++){
        const x=rn(340,1039),h=rn(369,437);
        oval(x,h,7.52,6.8,'#ba7227',0,'#7a4720');
        q(x,h+4,x-4,h,x+2,h-7,'#742d21',1);
        oval(x+4,h-8,5.1,1.7,'#4a5731',-.29)
      }
   }else if(a==='C'){
      hall(906,278,.52,{double:true});hall(786,275,.3);
      lake();hillside(234,312,445,78,'#344d3b');
      tree(187,299,.79);tree(358,298,.55,'pine',true);tree(120,345,1.15);
      hillside(1385,348,417,132,'#334a3d');tree(1265,342,1.01,'willow');
      boat(680,356,1.23,true);boat(989,307,.51,true);
      figure(777,325,.94,'#9a4029',0,true);
      ripples(605,401,181,34);
      for(let i=0;i<16;i++){
        const a=i/16,x=231+1116*a,y=344+sin(a*PI*1.72)*61;
        const nx=231+1116*(i+1)/16,ny=344+sin((i+1)/16*PI*1.72)*61;
        q(x,y,nx-38,(y+ny)*.5+6,nx,ny,'#412d21',1.7);
        lantern(x,y+15,.68+sin(a*PI)*.18,true);
        for(let j=0;j<12;j++)line(x-rn(0,11),y+32+j*2.5,x+rn(7,19),y+32+j*2.6,'#ffb7319f',rn(.42,2.7))
      }
      rock(204,477,2.1);grasses(158,477,1.59);grasses(1250,487,.89)
   }else if(a==='D'){
      lake();hillside(775,393,1600,184,'#837441');
      hall(778,328,1.29,{open:true,tile:'#8f6734',double:true});
      for(const [x,k] of [[318,.88],[1193,.94]]){
         hall(x,318,k,{tile:'#6d5434'});lantern(x-63,276,.77,true);lantern(x+68,276,.77,true)
      }
      for(const x of [601,677,877,964])lantern(x,235,1.08,true);
      tree(180,398,1.26);tree(1308,378,.96,'willow');
      path('M492,492 L691,366 861,366 1104,487Z','#b3996a');
      for(let j=0;j<5;j++)line(615-j*28,402+j*21,951+j*34,402+j*21,'#514a2d80');
      figure(886,417,1.48,'#b6321e',0,true);figure(834,417,.86,'#d98435');
      q(860,353,879,362,845,365,'#c04324',16);q(865,346,841,345,809,366,'#ede0be',12);
      for(let i=0;i<2;i++)figure(685+i*27,363,.41,'#74633f',2);
      grasses(380,448,.92);grasses(1190,415,.81)
   }else if(a==='E'){
      lake();hillside(711,462,1820,278,'#a28d48');
      tree(152,299,.78);tree(1287,307,.67);
      hall(784,265,1.12,{open:true,tile:'#978442'});
      function wall(x,y,w){
        path('M'+x+','+y+' h'+w+' v39 h-'+w+'Z','#d7cf9d','#706646');
        line(x,y,x+w,y,'#76733b',5);line(x,y+2,x+w,y+2,'#f0d99e',1.92);
        for(let i=0;i<w;i+=51)rect(x+i,y,.84,39,'#655c3c5e')
      }
      for(let i=0;i<4;i++){
        wall(80+36*i,271+i*47,520-i*78);wall(895+21*i,271+i*47,481-i*33)
      }
      figure(670,397,1.05,'#455c47',0);figure(830,374,.78,'#bf552d',2);
      q(675,363,745,395,828,346,flame,4.43);line(647,332,643,394,ink,3.37);
      grasses(1265,492,1.51);rock(185,483,1.01)
   }else if(a==='F'){
      hall(531,255,.62,{tile:'#40433c'});hall(1032,286,1.25,{tile:'#263833',double:true});
      lake();bridge(417,336,1.03);hillside(1094,373,990,124,'#667454');
      hillside(264,329,350,61,'#6c784b');rock(198,329,.84);
      tree(1190,354,.92);tree(227,320,.75,'willow');
      for(let i=0;i<780;i++){
        const x=rn(20,1489),y=rn(46,470);
        line(x,y,x-6,y+rn(11,29),'#1f574835',rn(.32,.86))
      }
      rock(1159,398,1.49);hillTable();grasses(308,409,1.4);
      function hillTable(){
        figure(787,390,1.29,'#795b34',2);
        for(const x of [848,932])rect(x,349,8,42,'#543022');
        rect(835,343,120,8,'#763a27');
        path('M858,339L865,327 891,335 922,321 936,340 891,344Z',paper,ink);
        for(let i=0;i<6;i++)line(899+i*4,335-i*1.32,900+i*4,342-i*.45,ink,.65);
        line(819,346,880,234,ink,3.5);
        path('M739,268 Q875,184 993,270 Q895,292 739,268Z','#c87739','#743824',1.62);
        for(let i=-6;i<=6;i++)q(870,226,876+i*16,247,868+i*20,276-i*i*.2,'#703822',1.3);
        oval(869,227,5,6,wet)
      }
   }else if(a==='G'){
      lake();hillside(767,373,1670,206,'#747643');
      // A dry stone cascade, three arches and a small leak behind it.
      rect(474,163,556,166,'#b7a67e');
      for(let b=0;b<3;b++){
        const x=560+b*190,h=b===1?119:166;
        rect(x-89,h-7,178,345-h,'#d3c5a0');
        path('M'+(x-49)+',315 V'+(h+81)+' a49,58 0 0 1 98,0 V315Z','#504f37','#706246',3.34);
        for(const side of [-1,1]){
          const u=x+side*68;
          rect(u-11,h+9,23,301-h,'#ad9b78');rect(u-8,h+9,8,301-h,'#f1deb0');
          for(const z of [h+6,299])rect(u-15,z,32,11,'#e6d2a1')
        }
        for(let i=0;i<6;i++)line(x-85,h+i*3,x+85,h+i*3,i%2?'#806748':'#f2dfaa',2.14);
        q(x-86,h,x,h-92,x+86,h,'#876949',9);
        q(x-86,h-5,x,h-96,x+86,h-5,'#eedcb4',6)
      }
      for(let i=0;i<5;i++)rect(445-i*32,310+i*9,610+i*64,8,i%2?'#d3bf8f':'#a99975');
      for(const x of [560,750,940]){
        const h=x===750?119:166;
        for(const side of [-1,1]){
          const b=x+side*68;
          line(b+9,h+20,b+9,300,'#786146',1.16);
          for(let i=-3;i<=3;i++)line(b+i*2.1,h+24,b+i*2.1,297,i%2?'#f8e6bb':'#8f7755',.79);
          for(let j=0;j<3;j++){
            line(b-14,h+9+j*4,b+14,h+9+j*4,'#866540',1.2);
            line(b-14,300+j*4,b+14,300+j*4,'#836942',1.2)
          }
          oval(b,h-20,9,5,'#d5c7a9',.17,'#67573d');
          line(b,h-18,b,h-6,'#a28b5a',3)
        }
        for(let j=-8;j<=8;j++){
          line(x+j*10,h+2,x+j*10,h+8,'#635438',1.54);
          if(j>-5&&j<5)line(x+j*9,h+83,x+j*9,310,'#745e44',1.4)
        }
        for(let j=0;j<10;j++)line(x-46,h+85+j*9,x+46,h+85+j*9,'#685639',.92);
        for(let j=-4;j<=4;j++){
          const t=j*.309;
          line(x+50*sin(t),h+81-58*cos(t),x+59*sin(t),h+81-64*cos(t),'#937351',2.11)
        }
        oval(x,h-17,16,14,'#d8c8a3',0,'#624c37');
        for(let i=0;i<11;i++)oval(x+9*sin(i*.57),h-17+7*cos(i*.57),2,6,'#796340',-i*.57);
        oval(x,h-17,5,4,'#e5cd96');
        rect(x-8,h+18,16,14,'#987b58');
        q(x-52,307,x,319,x+52,307,'#b09366',2.84);
        for(const side of [-1,1])at(x+side*46,320,.93,()=>{
          oval(-5,-15,31,12,'#695b3e',-.11,ink);
          path('M-15,-19 Q-18,-43 -31,-32 L-32,-42 -48,-45 -51,-47 -48,-38 -56,-38 -55,-31 -47,-20 -38,-11 -37,-1 -20,-3Z','#625943',ink,1.67);
          line(-49,-32,-62,-30,wet,2.2);oval(-47,-36,1.9,1.91,paper);
          for(let j=0;j<6;j++)line(-29+j*3,-31+j*2,-39+j*2,-23+j*3,'#312b1b',1.6);
          line(8,-12,21,-2,ink,5);line(-6,-6,-13,1,ink,5)
        },0,side===1)
      }
      tree(289,367,1.19);tree(1289,363,.91);
      oval(800,425,413,53,'#789a88',0,'#d5cea5');ripples(658,407,268,42);
      figure(956,371,.89,'#bc4a25',2,true);figure(1008,396,.87,'#416e68',0,true);
      for(let j=0;j<13;j++)q(888,385,907+j*2,229,1049+j*2.2,404,j%2?'#fcf2cf9c':'#62958ba0',1.57);
      for(let i=0;i<5;i++)q(877,363,950,261-5*i,1043,377,pick(['#edbd6c70','#4b959a70','#dd794465']),4.6);
      rock(328,439,1.55);grasses(288,431,.86)
   }else{
      hall(962,310,1.15,{double:true,tile:'#b0823a'});hall(1168,288,.63,{tile:'#a26633'});
      lake();hillside(864,387,1443,126,'#837846');
      tree(1280,350,1.13);tree(273,333,1.06,'pine',true);
      hall(574,345,1.28,{open:true,tile:'#998453'});
      line(566,214,566,252,ink,4);
      path('M490,318 Q519,299 526,249 Q568,223 613,249 Q623,312 644,318 Q574,340 490,318Z','#8c733b',ink,2.4);
      for(let j=0;j<=4;j++)q(514-j*4,269+j*10,566,287+j*10,622+j*4,269+j*10,wet,2.91);
      oval(565,340,8,22,ink);rect(553,336,24,18,'#a44d38');
      rock(304,394,1.18);
      figure(784,407,1.05,'#3d6a5e',0,true);
      for(const x of [661,716])line(x,405,x,422,'#4d3925',5.6);
      q(641,422,682,434,734,419,ink,4);
      path('M642,376 Q661,337 691,378 L744,375 730,409 Q684,417 655,409Z','#9b5d33',ink,2.3);
      path('M657,379 Q682,370 704,379 L737,376 728,401 696,393 670,402Z','#c6824b',ink);
      oval(675,371,8,7,'#d59b66',.18,'#654729');
      q(694,381,704,365,702,356,'#ba7948',6.5);
      for(let i=0;i<5;i++)line(702,359,696+i*3,350+Math.abs(2-i)*1.9,'#d49a62',1.79);
      rect(695,381,14,11,'#993e2a');rect(674,382,13,9,'#658368');
      grasses(1032,449,1.23);grasses(1293,456,.66)
   }
 }
 sky();courtyard();inscription(page.title,page.code==='C'||page.code==='D');sealMark(111,437,'无名中人')
}
