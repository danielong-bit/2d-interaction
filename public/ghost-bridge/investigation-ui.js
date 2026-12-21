(function(root){
 'use strict';
 const path=(d,f,s='#21130f',w=6)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
 const ell=(x,y,w,h,f,s='none')=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${f}" stroke="${s}" stroke-width="5"/>`;
 const wood='url(#tr-wood)',metal='url(#tr-metal)',paper='url(#tr-paper)',weave='url(#tr-weave)';
 const g=(...s)=>s.join('');
 const tag=(s='')=>g(path('M421 288 690 279l23 18-14 131-276-4-21-27Z',paper,'#67482d'),path('M436 398 687 390m-246 18 223-6','none','#795b36',2),s);
 const knot=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})">${path('M0 0C-54-41-65-11-32 4c39 17 57-43 81-15S36 20 3 5l18 43M2 6l-23 41','none','#783d32',7)}</g>`;
 const objects={
  cloth:g(path('M248 278q66-29 156 5 141-35 297-9l145-12-28 244-83 12-90-11-48 19-92-14-122 17-73-20-99 8Z','#612e28','#9f694c'),path('M248 278q66-29 156 5 141-35 297-9l145-12-28 244-83 12-90-11-48 19-92-14-122 17-73-20-99 8Z',weave,'none'),path('M258 304q186 32 279-5t291-18m-604 180q158 41 327 14t273-12M375 333q-25 77 5 126m338-153q28 60-15 151','none','#b8794d',4),knot(523,381,1.5)),
  dish:g(ell(560,374,280,164,'#332722'),ell(560,352,278,154,'url(#tr-ceramic)','#9a896c'),ell(560,351,226,119,'none','#8d8a72'),ell(560,351,196,99,'none','#7b7863'),path('M464 232l38 59-17 37 35 50-14 57 32 51m-53-158-25 21-59 14m106 70 70-25 34 19','none','#242728',5)),
  slate:g(path('M304 196 801 231l60 223-528 31-67-38Z',wood,'#926a43',11),path('M327 231 773 255l41 166-480 32-36-18Z','#303334','#161a19'),path('M350 307q191 13 393 0m-367 46 402-12m-377 47 319-12','none','#a8b1a5',3),`<text x="555" y="386" fill="#b3bab0" font-size="105" text-anchor="middle" opacity=".68">家</text>`),
  letter:g(path('M328 267 822 242l-31 231-494-8Z',paper,'#6a4c35'),path('M328 271 539 406 820 246m-520 216 154-112m150 24 186 95','none','#745338',4),ell(541,388,39,30,'#652b26','#85382c'),`<text x="541" y="401" text-anchor="middle" fill="#b46d53" font-size="28">校</text>`),
  bell:g(path('M365 365q0-192 136-197 135-2 137 181l78 112q-194 92-411 8Z',metal,'#7e6946'),path('M390 347q103-23 228-8m-263 80q156-39 302 2m-276-121q109-31 237-11','none','#9d7f51',8),ell(510,474,199,42,'#241d19','#776347'),path('M479 441q-10 39 51 146l33-19-25-126Z','#7b613d','#241e17'),ell(552,578,35,25,'#493623','#8f6d48')),
  shroud:g(path('M219 246 876 221l73 292-702 22Z',wood,'#73533b',10),path('M270 267 843 253l63 236-635 12Z','#1b1616'),path('M321 264q82-1 121-26 102 14 184-8l156 21 34 239-111-17-77 10-117-18-152 14Z','#928273','#9e8d74'),path('M323 264q82-1 121-26 102 14 184-8l156 21 34 239-111-17-77 10-117-18-152 14Z',weave,'none'),knot(561,357,1.3)),
  stone:g(path('M365 173 776 145l95 383-579 23Z','#54514b','#81725c'),path('M395 244 738 222l47 257-432 24Z','none','#716854',4),path('M618 161l-67 94 20 43-68 111 43 124m-158-294 46 31 18 44m280 29-57 40-8 57','none','#342c28',7)),
  rubbing:g(path('M354 237 828 227l-41 246-488 14 39-75-15-38Z',paper,'#9b7347'),path('M411 298h293m-313 51h282m-301 53h229','none','#957040',4),`<text x="563" y="381" text-anchor="middle" fill="#8d692f" font-size="72" opacity=".74">回　來</text>`),
  ink:g(ell(544,398,242,148,'#363838','#716758'),ell(548,385,214,118,'#4b4b44','#737065'),ell(550,387,175,80,'#17191a','#2d3130'),path('M569 308q149 11 128 95m-297 7 57 26','none','#8b8d83',4),path('M711 390 925 231l9 13-197 172-55 20Z','#73523b','#392b21',3)),
  trunk:g(path('M218 247 849 228l81 92-58 93-619 6-57-91Z',wood,'#95734a'),path('M198 327 928 321l-43 74-644 6Z',weave,'#493526'),path('M302 252l14 161m514-176-23 173m-564-79 621-9','none','#b48b51',5),knot(551,294,1.55)),
  locker:g(path('M249 226 870 227l35 222-666 1Z',metal,'#7a7664',9),path('M302 279h510l22 109-547 2Z','none','#8d8165',5),path('M306 276v108m507-108v108m-485-90h465','none','#221d18',5),ell(772,371,24,21,'#493a25','#b2996d')),
  coffer:g(path('M274 247 801 216l98 101-66 97H286l-77-89Z',metal,'#907450',8),path('M215 325 898 317m-612 76 546-4','none','#bd9e6a',5),path('M335 264h417l51 89H309Z','none','#5a442e',5),ell(549,330,64,30,'#493826','#b59561')),
  case:g(path('M227 259 861 241l33 138-670 19-27-75Z',wood,'#926547',8),path('M262 268 830 257l19 102-588 17-12-54Z','none','#a17150',5),path('M268 359q208-97 310-46t250 17','none','#88553d',4),knot(547,326,1.35))
 };
 const defs=`<defs>
 <linearGradient id="tr-wood" x2="0.9" y2="1"><stop stop-color="#79604a"/><stop offset=".45" stop-color="#472f26"/><stop offset="1" stop-color="#1f1516"/></linearGradient>
 <linearGradient id="tr-metal" x2="0.46" y2="1"><stop stop-color="#433528"/><stop offset=".33" stop-color="#7e6e50"/><stop offset=".55" stop-color="#584a35"/><stop offset="1" stop-color="#232320"/></linearGradient>
 <linearGradient id="tr-paper" x2=".7" y2="1"><stop stop-color="#bf9b62"/><stop offset=".55" stop-color="#978050"/><stop offset="1" stop-color="#6c4935"/></linearGradient>
 <linearGradient id="tr-ceramic" x2=".8" y2=".9"><stop stop-color="#a19d82"/><stop offset=".3" stop-color="#686e5e"/><stop offset=".58" stop-color="#75755d"/><stop offset="1" stop-color="#353b37"/></linearGradient>
 <radialGradient id="tr-lamp" cx=".49" cy=".53" r=".59"><stop stop-color="#0c0808" stop-opacity="0"/><stop offset=".67" stop-color="#0c0808" stop-opacity=".18"/><stop offset="1" stop-color="#08070a" stop-opacity=".91"/></radialGradient>
 <pattern id="tr-weave" width="17" height="14" patternUnits="userSpaceOnUse"><path d="M0 0v14m8-14v14M0 2h17M0 10h17" stroke="#ecd3a1" opacity=".16"/><path d="M0 5h17M13 0v14" stroke="#1c1110" opacity=".51"/></pattern>
 <filter id="tr-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".47 .61" numOctaves="3" seed="19"/><feColorMatrix values="0 0 0 0 .09 0 0 0 0 .06 0 0 0 0 .04 0 0 0 .60 -.13"/></filter>
 </defs>`;
 const backing=path('M0 193 1120 179v521H0Z',wood,'#1c1414',7)+path('M0 292q300-16 523-3t597-1M0 474l1120 23M0 578q260-21 491 1t629 0','none','#977452',4)+path('M0 625q218-41 401-6t719 10m-900-290q111 7 177-7m304 144q125 31 329 18','none','#805841',3);
 function art(trace){
  const shape=objects[trace.shape];if(!shape)return '';
  const mark=trace.mark.replace(/[&<>"']/g,'');
  const surface=trace.shape==='stone'||trace.shape==='slate'?'#4e4b46':paper;
  const ink=trace.shape==='stone'||trace.shape==='slate'?'#d1a08a':'#49271c';
  return `<svg viewBox="0 0 1120 700" class="os-plate" aria-hidden="true" preserveAspectRatio="none">${defs}${path('M0 0h1120v700H0Z','#181418')}${backing}
  ${ell(555,458,416,107,'#171111')}
  <g class="tr-hidden">${trace.lock?g(path('M270 257h571l43 235-621 8Z','#2b201e','#7e6345',10),path('M311 288h493l49 169-552 9Z','#493429','#6c5039',5),'<g class="tr-prize">',tag(),ell(588,375,41,49,metal,'#977a52'),'</g>'):''}
  <g class="tr-inscription">${path('M363 287 749 279l21 119-414 17-21-19Z',surface,'#755c45',4)}
  <text x="553" y="365" text-anchor="middle" font-family="KaiTi,serif" font-size="${mark.length>10?26:44}" fill="${ink}">${mark}</text></g></g>
  <g class="tr-cover">${shape}</g>
  <rect width="1120" height="700" fill="url(#tr-lamp)"/><rect width="1120" height="700" opacity=".66" filter="url(#tr-grain)"/></svg>`;
 }
 function mount(parent,trace,cb){
  const doc=parent.ownerDocument;
  const node=(tag,cls,label='')=>{const n=doc.createElement(tag);n.className=cls;if(label)n.textContent=label;return n};
  const world=node('section','os-world tr-world'),stage=node('div','os-frame tr-frame');
  world.dataset.trace=trace.id;world.dataset.shape=trace.shape;
  const lock=trace.lock,values=lock?lock.keys.map(()=>-1):[];
  let open=!!cb.solved,taken=!!cb.taken,solved=open,reading=false;
  stage.innerHTML=art(trace);world.append(stage);parent.append(world);
  const status=node('p','os-status',open?'机关已经打开。':trace.hint);status.setAttribute('role','status');
  world.append(status);
  const button=(container,label,cls,fn)=>{const b=node('button',cls,label);b.type='button';b.addEventListener('click',fn);container.append(b);return b};
  const hot=(container,label,cls,fn)=>{const b=button(container,label,'os-hot '+cls,fn);b.textContent='';b.setAttribute('aria-label',label);b.append(node('span','os-ring'),node('span','os-caption',label));return b};
  const exit=button(world,'退回原处','os-exit',cb.onClose);
  const cover=hot(stage,trace.move,'tr-move',()=>{
   if(lock){wheelBox.hidden=!wheelBox.hidden;if(!wheelBox.hidden)wheelBox.querySelector('button').focus();return}
   open=!open;reading=false;status.textContent=open?'物件移开了。再细看露出来的字。':trace.hint;paint();
   if(open)read.focus();else cover.focus();
  });
  const read=hot(stage,'读露出的字','tr-read',()=>{
   if(!cb.read())return;reading=true;status.textContent='已记入手记。';paint();hide.focus();
  });
  const take=lock?hot(stage,lock.take,'tr-take',()=>{
   if(!cb.take())return;taken=true;status.textContent='已收下物品。';paint();read.focus();
  }):null;
  const note=node('aside','os-reading');note.dataset.clue=root.LingfoClueStyle?.trace(trace.id)||'sight';note.append(node('b','',trace.physicalNote.title),node('p','',trace.physicalNote.text));
  const hide=button(note,'收起','os-note-close',()=>{reading=false;paint();read.focus()});world.append(note);
  let wheelBox;
  if(lock){
   wheelBox=node('section','tr-wheels');wheelBox.hidden=true;
   lock.keys.forEach((key,i)=>{
    const wrap=node('div','tr-wheel'),name=node('span','',key);wrap.append(name);
    const set=()=>{const choice=values[i]<0?'·':lock.options[values[i]];wheel.textContent=choice;wheel.setAttribute('aria-label',key+'：'+(values[i]<0?'未选择':choice)+'，点击转动')};
    const wheel=button(wrap,'·','tr-dial',()=>{values[i]=(values[i]+1)%lock.options.length;set()});
    set();wheelBox.append(wrap);
   });
   const submit=button(wheelBox,'试锁','tr-submit',()=>{
    if(values.some(i=>i<0)){status.textContent='还没拨完所有轮。';return}
    const result=cb.solve(values.map(i=>lock.options[i]));
    if(!result?.ok){status.textContent=result?.message||'机关没打开。';return}
    solved=open=true;wheelBox.hidden=true;status.textContent='锁舌退开了。东西还在里面。';paint();take?.focus();
   });
   submit.setAttribute('aria-label','试锁');
   world.append(wheelBox);
  }
  function paint(){
   world.dataset.reveal=String(open);world.dataset.taken=String(taken);
   note.hidden=!reading;read.hidden=!open||reading;
   cover.hidden=!!lock&&solved||reading;
   if(!lock){cover.setAttribute('aria-label',open?'把物件归位':trace.move);cover.querySelector('.os-caption').textContent=open?'把物件归位':trace.move}
   if(take)take.hidden=!solved||taken||reading;
  }
  paint();return exit;
 }
 root.LingfoTraceUI={art,mount};
 if(typeof module==='object')module.exports=root.LingfoTraceUI;
})(typeof globalThis==='object'?globalThis:this);
