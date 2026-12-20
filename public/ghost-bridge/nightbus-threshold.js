// The latch and wet arc share image coordinates with the actual playable gate.
(function(root){
 'use strict';
 const trace={u:.476,v:.765};
 function surface(doc,id){
  const board=doc.createElement('canvas');board.width=2000;board.height=1000;
  board.className=id;board.setAttribute('aria-hidden','true');
  return board;
 }
 function paintDoor(doc){
  const board=surface(doc,'nb-doors'),c=board.getContext('2d');
  let seed=7651;
  const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function panel(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function ring(x,y,r,color,width){
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  c.save();c.clip(new Path2D('M831 355L910 328H1091L1168 354L1162 676L1151 688H838L833 675Z'));
  panel(820,320,360,380,'#110f10');
  for(let i=0;i<10;i++){
   const x=833+i*33.4;
   panel(x,333,32.3,350,['#281e1e','#281f1e','#251e1e','#252121'][i%4]);
   for(let j=0;j<155;j++){
    panel(x+next()*31,336+next()*339,.4+next()*1.6,next()*78,next()>.6?'#96735919':'#070b1033');
   }
   panel(x,333,1.6,350,'#89635348');
  }
  for(const y of [350,396,617,653]){
   panel(823,y,349,18,'#141517');panel(823,y+2,353,11,'#2b2321');panel(825,y,357,2,'#4c3f35');
   for(let x=854;x<1162;x+=26.45){
    ring(x,y+7,2.8,'#0c0e11',3.1);ring(x,y+6,2.4,'#574939',1.4);
   }
  }
  for(const x of [972,1028]){
   ring(x,478,15,'#121417',10);ring(x,477,12,'#65523b',2);
   ring(x,489,9,'#101011',6);ring(x,488,9,'#867356',2);
  }
  panel(997,330,6,355,'#07090c');panel(1003,330,1,355,'#604236');
  const glow=c.createRadialGradient(1065,495,3,1020,542,209);
  ['#af866613','#1c202740','#070e17a8'].forEach((color,i)=>glow.addColorStop(i/2,color));
  panel(823,318,357,372,glow);
  panel(837,677,325,12,'#191b1d');panel(838,676,323,2,'#686563');
  c.restore();
  for(const x of [805,1191]){
   const red=x<900;
   panel(x-1,307,2,85,'#261e18');
   const light=c.createRadialGradient(x,396,0,x,396,62);
   light.addColorStop(0,red?'#e8602869':'#feefbe48');light.addColorStop(1,'#e7795100');
   panel(x-62,334,124,124,light);
   c.fillStyle=red?'#813527':'#a9a18b';c.beginPath();c.ellipse(x,397,15,24,0,0,Math.PI*2);c.fill();
   for(let j=-2;j<=2;j++)panel(x+5*j,377,1,39,'#20090044');
   panel(x-9,371,18,5,'#231d19');panel(x-9,418,18,4,'#261a13');panel(x-2,422,4,13,'#511e15');
  }
  return board;
 }
 function wet(doc){
  const board=surface(doc,'nb-wet'),c=board.getContext('2d');
  c.translate(2000*trace.u,1000*trace.v);c.rotate(-.05);
  c.scale(1,.285);
  const stain=c.createRadialGradient(0,0,8,0,0,96);
  ['#04070a0a','#080d10ac','#060a107c','#03070800'].forEach((color,i)=>stain.addColorStop(i/3,color));
  c.fillStyle=stain;c.fillRect(-100,-100,200,200);
  for(let i=0;i<97;i++){
   if(i>=30&&i<46)continue;
   const a=i*.064,r=80+2*Math.sin(12*a)+1.6*Math.cos(i*37);
   c.lineWidth=i%3+2.3;c.strokeStyle=i%7?'#d2cbafc9':'#818784b6';
   c.beginPath();c.arc(0,0,r,a,a+.064);c.stroke();
  }
  c.lineWidth=2;c.strokeStyle='#c7d1cc8a';
  for(let j=0;j<4;j++){
   c.beginPath();c.arc(5*j,4*j,6+14*j,.15+j*.4,4.6+j*.6);c.stroke();
  }
  return board;
 }
 const door=paintDoor(root.document),puddle=wet(root.document);
 root.document.getElementById('bandTiles').after(door,puddle);
 function detail(stage){
  const close=document.createElement('canvas'),plate=document.getElementById('sceneArt');
  close.width=960;close.height=550;close.setAttribute('aria-hidden','true');
  const c=close.getContext('2d');
  function focus(){
   if(!plate.naturalWidth||!stage.isConnected)return;
   for(const image of [plate,door,puddle]){
    const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
    c.drawImage(image,w*(trace.u-.158),h*.57,w*.316,h*.36,0,0,960,550);
   }
  }
  stage.prepend(close);if(plate.complete)focus();else plate.addEventListener('load',focus,{once:true});
 }
 root.LingfoThreshold={door,puddle,trace,detail};
})(globalThis);
