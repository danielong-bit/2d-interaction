(function(root){
 'use strict';
 // Decorative geometry only; route membership/visit state stay with the controller.
 const river={
  banks:[
   'M624 5 C564 40 541 65 510 96 Q463 139 452 166 C437 204 452 239 479 266 Q505 293 544 317 Q584 346 640 365',
   'M639 20 C584 50 552 78 526 106 Q484 147 471 175 C458 204 480 238 500 259 Q527 287 562 307 Q600 336 642 342'
  ],
  ripples:[
   'M600 37q-16 7-31 22m39-16q-8 4-17 11m-30 15q-19 13-33 26m22-10-10 9',
   'M519 112q-19 17-29 34m17-13-9 12m-13 13q-11 13-16 28m12-9-6 12',
   'M461 191q-3 19 4 34m2-19 3 13m-2 13q6 15 19 27m-1-10 6 6',
   'M494 262q14 15 31 26m-13-6 7 6m15 5q17 14 34 22m-17-3 11 7',
   'M572 316q15 11 34 17m-17-1 8 5m18-1 18 6'
  ]
 };
 const ridges=[
 [30,117,1.04,.88,-11],[85,117,.75,.66,9],[158,65,1.04,.8,-9],[207,59,.68,.60,12],
 [330,70,1.05,.83,13],[375,75,.7,.6,20],[487,73,.74,.72,13],
 [21,285,1.12,.86,-15],[76,283,.68,.68,9],[123,258,.59,.58,11],[520,180,.56,.46,16]
 ];
 const warnings=[
  {area:'bridge',x:433,y:205,angle:-7,word:'鬼橋·莫回頭',old:'清水橋'},
  {area:'grave',x:544,y:117,angle:8,word:'亂葬崗',old:'義塚'},
  {area:'temple',x:360,y:51,angle:-12,word:'假佛'},
  {area:'temple',x:338,y:86,angle:6,word:'勿許願'},
  {area:null,x:383,y:329,angle:-9,word:'出不去了'}
 ];
 function arrow(mark){
  const a={'↑':-90,'↗':-45,'→':0,'↘':45,'↓':90,'↙':135,'←':180,'↖':225};
  return a[mark]??0;
 }
 function spiritInk(known){
  return warnings.filter(w=>w.area===null||known.has(w.area));
 }
 function statusLine(key,dir,blocked,seen){
  const dirs={'身后':'回首','画面左侧':'左行','画面右侧':'右行','画面前方':'前行','前方':'前行','右前':'右前','右侧':'右行','右后':'右後','左后':'左後','左侧':'左行','左前':'左前'};
  return (key?'〔'+key+'〕':'')+(blocked?'前路受阻':(dirs[dir]||dir)+'·'+(seen?'已至':'未至'));
 }
 function decorate(graph,svg){
  const add=(tag,attrs,parent=graph)=>{const e=svg(tag,attrs);parent.append(e);return e;};
  const path=(d,cls,parent)=>add('path',{d,class:cls},parent);
  const txt=(word,x,y,cls,parent)=>{const e=add('text',{x,y,class:cls},parent);e.textContent=word;return e;};
  for(const [x,y,sx,sy,rot] of ridges){
   const g=add('g',{class:'litho-range',transform:`translate(${x} ${y}) rotate(${rot}) scale(${sx} ${sy})`});
   path('M-22 18C-9 8-7 12 7-7Q17-20 25-20C35-19 38-7 43-4q9-6 17 1C68 10 76 11 88 14L96 20Q46 29-22 18Z','litho-mass',g);
   path('M-21 18C-8 10 0 5 7-7Q18-23 26-20C36-18 38-7 44-4Q54-9 61-2C74 15 89 12 95 20','litho-ridge',g);
   path('M2 8c10-5 12-15 19-19m-9 22C17 5 18 0 23-6m-2 18q7-7 7-14m2-13q6 15 14 19m-11-4 7 13m-5-18q10 8 16 11m-4 4 9-8m-3 12 7-5m2-7q3 10 12 12m-1-7 11 8M3 17l5-5m32 4 4-2','litho-chun',g);
   path('M-12 22Q1 23 14 21m33 1q17 4 32-1M57 11l4-5m-36 8 2-7m38 10 5 3','litho-dry',g);
  }
  river.banks.forEach(d=>path(d,'litho-bank'));
  river.ripples.forEach(d=>path(d,'litho-wave'));
  path('M10 9H630V361H10ZM15 14H625V356H15Z','litho-border');
  txt('公所石印　校字第柒號',249,348,'map-colophon');
  path('M28 338h68m-68-4v8m17-8v7m17-7v7m17-7v7m17-7v8','litho-border');
  txt('里程略記',33,330,'map-colophon');txt('循河而繪　遠近弗一',35,351,'map-colophon');
  const compass=add('g',{class:'litho-compass',transform:'translate(584 53)'});
  for(const r of [22,17,11])add('circle',{r,fill:'none'},compass);
  path('M0-30 5-7 23 0 5 5 0 24-5 5-23 0-5-7Z M0-24V23M-22 0H22M-11-11l22 22m0-22-22 22','litho-needle',compass);
  for(const [word,x,y] of [['子',0,-31],['午',0,38],['卯',31,4],['酉',-31,4]])txt(word,x,y,'litho-bearing',compass);
 }
 function annotate(graph,svg,known){
  const layer=svg('g',{class:'litho-occult','aria-hidden':'true'});graph.append(layer);
  const mark=svg('path',{d:'M286 45q19 18 30 44t-17 47m-29-58 46-13 21 34-49 34-24-32ZM499 267l40 19-30 41-15-56m3 14 31 11m-27 2 18 10',class:'litho-sealback'});layer.append(mark);
  for(const w of spiritInk(known)){
   const g=svg('g',{transform:`translate(${w.x} ${w.y}) rotate(${w.angle})`,class:'litho-warning'});
   if(w.old){const orig=svg('text',{x:-26,y:-12,class:'litho-cancelled'});orig.textContent=w.old;g.append(orig,svg('path',{d:'M-29-18q16 5 35 1m-35 1q17-6 36-5'}));}
   const note=svg('text');note.textContent=w.word;g.append(note,svg('path',{d:'M2 3q16 3 33 0'}));layer.append(g);
  }
 }
 root.LingfoLitho={arrow,statusLine,spiritInk,decorate,annotate};
 if(typeof module==='object')module.exports=root.LingfoLitho;
})(typeof globalThis==='object'?globalThis:this);
