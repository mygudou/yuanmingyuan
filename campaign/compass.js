// The chart is calibrated to world metres. Rotate the ground, never the player icon.
function makeRouteDial(canvas,image){
 const c=canvas.getContext('2d'),{cos,sin,hypot,min,max}=Math;
 let last=-Infinity,lastYaw=Infinity,old;
 function paint(d) {
   const nav=d.road,now=d.sightTime;
   if(!nav)return;
   if(now>=last&&now-last<.082&&Math.abs(lastYaw-d.yaw)<.048&&old===d.goal)return;
   last=now;lastYaw=d.yaw;old=d.goal;
   const r=56,zoom=1.27+.91*min(1,max(0,(30-nav.distance)/16));
   const arc=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2)};
   const stroke=(color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke()};
   const fill=color=>{c.fillStyle=color;c.fill()};
   const poly=arr=>{c.beginPath();for(let i=0;i<arr.length;i+=2)i?c.lineTo(arr[i],arr[i+1]):c.moveTo(arr[i],arr[i+1]);c.closePath()};
   c.setTransform(2,0,0,2,126,126);c.clearRect(-64,-64,128,128);
   c.lineJoin=c.lineCap='round';
   arc(0,0,61);fill('#101e1ef0');stroke('#ccac6c',1);
   c.save();arc(0,0,r);c.clip();
   c.save();c.rotate(-d.yaw);c.scale(zoom,zoom);
   if(image.naturalWidth)c.drawImage(image,-d.x,-d.z,2620,1770);
   c.restore();c.fillStyle='#061d1d75';c.fillRect(-60,-60,120,120);
   poly([0,0,-45,-60,45,-60]);fill('#ffedc726');
   c.save();c.rotate(-d.yaw);
   const pt=q=>[(q[0]-d.x)*zoom,(q[1]-d.z)*zoom];
   if(d.line&&!nav.waiting&&!d.use){
     c.beginPath();c.moveTo(0,0);for(const v of nav.trail)c.lineTo(...pt(v));
     stroke('#271d11dc',5.5);stroke('#ffcf59',2.9);
   }
   const q=nav.trail.at(-1);
   if(q&&(!nav.waiting||d.use)){
     let [x,y]=pt(q),m=hypot(x,y),edge=m>42;
     // A gate or bridge can lie outside the dial even when the endpoint is
     // just across the wall. Indicate the first exit on the walkable path.
     if(!d.use){
        let u=0,v=0;
        for(const node of nav.trail){
          const [a,b]=pt(node);
          if(hypot(a,b)>42){
            edge=true;
            let lo=0,hi=1;
            for(let k=0;k<10;k++){let t=(lo+hi)/2;if(hypot(u+(a-u)*t,v+(b-v)*t)<42)lo=t;else hi=t}
            x=u+(a-u)*lo;y=v+(b-v)*lo;break;
          }
          u=a;v=b
        }
     }
     c.save();c.translate(x,y);
     if(edge){c.rotate(Math.atan2(x,-y));poly([0,-6,5.5,4,0,2,-5.5,4])}
     else poly([0,-6,6,0,0,6,-6,0]);
     fill('#ffc441');stroke('#3b240d',1.9);stroke('#fff5c5',.9);c.restore()
   }
   if(nav.horse){
     // Readable even at foot distance: pin the shoe outside the player arrow.
     const [hx,hz]=pt(nav.horse),gap=hypot(hx,hz);
     if(gap>.12){
       const s=min(49,max(17,gap))/gap;
       c.save();c.translate(hx*s,hz*s);c.rotate(d.yaw);
       arc(0,0,7.1);fill('#102623');stroke('#92ddc5',1.1);
       c.beginPath();c.moveTo(-3.7,3.6);c.lineTo(-3.7,-.55);
       c.arc(0,-.55,3.7,Math.PI,2*Math.PI);c.lineTo(3.7,3.6);stroke('#c8ffdb',2.25);
       c.restore()
     }
   }
   for(const v of nav.contacts){arc(...pt(v),3.3);fill('#ff583d');stroke('#401f17',1.2)}
   c.restore();c.restore();
   arc(0,0,r);stroke('#e6c793a6',.8);
   for(let i=0;i<32;i++){
     const a=i*Math.PI/16-d.yaw,f=i%8?58:55;
     c.beginPath();c.moveTo(sin(a)*f,-cos(a)*f);c.lineTo(sin(a)*60,-cos(a)*60);stroke('#f7ead7c0',i%8?.6:1.5)
   }
   const x=-sin(d.yaw)*53,y=-cos(d.yaw)*53;
   arc(x,y,7.5);fill('#1f312f');
   c.font='bold 10px sans-serif';c.fillStyle='#fff8d7';c.textAlign='center';c.textBaseline='middle';c.fillText('北',x,y+.3);
   poly([0,-9,6.7,6,0,3.5,-6.7,6]);stroke('#072421',3.4);fill('#aefffb');stroke('#ffffff',.8)
 }
 return {paint}
}
