window.drawCloseness = (ctx, width, height, progress, time, mode, pointer, showLabels = true) => {
 const p = progress * progress * (3 - 2 * progress);
 const yellow = '#ffe338';
 const white = '#f6faff';
 const blue = '#c8e9ff';
 const cy = height * .48;
 const radius = Math.min(width * .125, height * .27);
 const separation = width * (.27 - p * .205);
 const centers = [width / 2 - separation, width / 2 + separation];
 const contact = Math.max(0, (p - .55) / .45);
 function dot(x, y, size, color, alpha = 1) {
  ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
 }
 function stroke(color, alpha, thickness = 1) {
  ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = thickness; ctx.stroke();
 }
 if (mode === 'a') {
  // Opposed sound sources emit arcs toward each other along the horizontal axis.
  centers.forEach((x, side) => {
   const sign = side ? -1 : 1;
   const color = side ? blue : white;
   ctx.beginPath(); ctx.moveTo(x, cy - radius * .65); ctx.lineTo(x, cy + radius * .65); stroke(color,.8,2);
   for (let index = 0; index < 7; index++) {
    const phase = (index / 7 + time * .00008) % 1;
    const r = radius * (.35 + phase * 1.6);
    ctx.beginPath();
    ctx.ellipse(x, cy, r * .66, r, 0, side ? Math.PI * .63 : -Math.PI * .37, side ? Math.PI * 1.37 : Math.PI * .37);
    stroke(color,(1 - phase) * .65,1.2);
   }
   dot(x, cy, 4, color);
   dot(x + sign * radius * .2, cy, 2, color,.6);
  });
  if (contact) {
   for (let index = 0; index < 15; index++) {
    const x = width / 2 + (index - 7) * radius * .055;
    const size = (Math.sin(index * .8 + time * .004) + 1.5) * radius * .09 * contact;
    ctx.beginPath();ctx.moveTo(x,cy-size);ctx.lineTo(x,cy+size);stroke(yellow,contact,2);
   }
  }
 } else if (mode === 'b') {
  centers.forEach((x, side) => {
   const sign = side ? -1 : 1;
   const proximity = pointer ? Math.max(0,1 - Math.hypot(pointer.x-x,pointer.y-cy)/(radius*3)) : 0;
   const vibration = Math.sin(time * .008 + side * (1-p) * 2) * (2 + proximity * 5);
   const tip = x + sign * radius * .85;
   ctx.beginPath();
   ctx.moveTo(x-sign*radius*.7, cy);
   ctx.lineTo(x-sign*radius*.2, cy);
   stroke(side?blue:white,.85,3);
   ctx.beginPath();
   ctx.moveTo(tip,cy-radius*.44+vibration);
   ctx.lineTo(x,cy-radius*.44);
   ctx.quadraticCurveTo(x-sign*radius*.36,cy-radius*.44,x-sign*radius*.36,cy);
   ctx.quadraticCurveTo(x-sign*radius*.36,cy+radius*.44,x,cy+radius*.44);
   ctx.lineTo(tip,cy+radius*.44-vibration);
   stroke(side?blue:white,1,3);
   for(let index=0;index<22;index++) {
    const t=index/21;
    dot(tip+sign*t*radius*.4,cy+Math.sin(t*8+time*.004+side*(1-p))*radius*.11,1.3,contact?yellow:white,.35);
   }
  });
  if(contact) {
   dot(width/2,cy,4,yellow,contact);
   ctx.beginPath();ctx.arc(width/2,cy,radius*.7,0,Math.PI*2);stroke(yellow,contact*.22);
  }
 } else if (mode === 'c') {
  for(let side=0;side<2;side++) {
   const x=centers[side];
   for(let index=0;index<420;index++) {
    const theta=index*2.399963+time*.00005*(side?-1:1);
    const r=Math.sqrt((index+.5)/420)*radius;
    let px=x+Math.cos(theta)*r;
    let py=cy+Math.sin(theta)*r*.85;
    if(pointer){
     const dx=px-pointer.x,dy=py-pointer.y,d=Math.hypot(dx,dy);
     const force=Math.max(0,1-d/65)*15;
     px+=dx/Math.max(d,1)*force;py+=dy/Math.max(d,1)*force;
    }
    const shared=Math.abs(px-width/2)<radius*.32 && contact>0;
    dot(px,py,index%13===0?2:1,shared?yellow:(side?blue:white),.3+(index%7)/10);
   }
  }
 } else {
  centers.forEach((x,side)=>{
   for(let ring=0;ring<6;ring++){
    ctx.beginPath();
    ctx.ellipse(x,cy,radius*(.35+ring*.13),radius*(.35+ring*.13),0,0,Math.PI*2);
    stroke(side?blue:white,ring===5?.8:.2,ring===5?1.6:1);
   }
   const theta=time*.0007+side*(1-p)*Math.PI;
   const r=radius*.75;
   dot(x+Math.cos(theta)*r,cy+Math.sin(theta)*r,4,contact?yellow:white);
   dot(x,cy,3,side?blue:white);
  });
  if(contact){
   ctx.beginPath();ctx.ellipse(width/2,cy,radius*.35,radius*.72,0,0,Math.PI*2);stroke(yellow,contact*.85,1.5);
  }
 }
 ctx.globalAlpha = 1;
 if (!showLabels) return;
 ctx.font = Math.max(12, Math.min(16,width*.018)) + 'px Rany, sans-serif';
 ctx.textAlign = 'center';ctx.fillStyle=white;
 const labelY = cy + radius * 1.7;
 ctx.fillText('INFJ 我',width*.23,labelY);
 ctx.fillText('ISFP 你',width*.77,labelY);
};
