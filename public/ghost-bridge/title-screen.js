(function(){
 'use strict';
 const boot=window.LingfoBoot,eng=window.LingfoGame,html=document.documentElement;
 const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!boot||!eng||boot.active)return;
 const initial=boot.showTitle(eng);
 const make=(tag,cl,text)=>{const el=document.createElement(tag);if(cl)el.className=cl;if(text)el.textContent=text;return el};
 const button=(label,cl,fn)=>{
  const el=make('button',cl);el.type='button';el.append(make('span','cinema-word',label));el.onclick=fn;return el;
 };
 const title=make('section','cinema-title');title.setAttribute('aria-labelledby','cinemaTitle');
 const art=make('img','cinema-art');art.alt='';art.decoding='sync';art.fetchPriority='high';art.src='./art/gate.webp';
 const newArt=new Image();newArt.decoding='async';
 newArt.onload=()=>{art.src=newArt.src;art.decode().then(()=>title.classList.add('cover-ready'),()=>{})};newArt.src='./art/cinema-title.webp';
 const resumeArt=eng.data.nodes?.[initial?.room]?.art;
 if(typeof resumeArt==='string'&&/^[a-z0-9_-]+\.webp$/i.test(resumeArt)&&resumeArt!=='gate.webp'){const next=new Image();next.fetchPriority='low';next.src=`./art/${resumeArt}`}
 const rain=make('div','cinema-rain');rain.setAttribute('aria-hidden','true');
 const shade=make('div','cinema-shade');shade.setAttribute('aria-hidden','true');
 const mask=make('div','cinema-fade');mask.setAttribute('aria-hidden','true');
 const content=make('div','cinema-content');
 const imprint=make('div','cinema-imprint','子　時　·　靈 佛 鎮');
 const headings=make('header','cinema-brand');const words=make('h1','cinema-main','明灯传');words.id='cinemaTitle';
 const sigil=make('span','cinema-seal','靈佛');sigil.setAttribute('aria-hidden','true');
 headings.append(words,sigil,make('p','cinema-sub','极乐之梦'));
 const line=make('p','cinema-line','末班车停在零点。雨还没停。');
 const options=make('div','cinema-options');options.setAttribute('aria-label','游戏开始选项');
 const note=make('p','cinema-save');note.setAttribute('role','status');
 const choice=make('dialog','cinema-confirm');choice.setAttribute('aria-labelledby','cinemaConfirmTitle');
 const confirmHeading=make('h2','','从头入镇？');confirmHeading.id='cinemaConfirmTitle';
 const confirmText=make('p','','重新开始会覆盖当前周目。已收录的图鉴与结局会保留。');
 const confirmActions=make('div','cinema-confirm-actions');
 let locked=false,timeout=0;
 function caption(save){
  if(!save)return '当前没有本机存档';
  if(save.ending)return `已见结局：${eng.data.endings?.[save.ending]?.title||'本周目已完成'}`;
  return `本机存档 · 第 ${save.act} 幕 · ${save.place}`;
 }
 function refresh(){
  const save=boot.saved();resume.disabled=!save;note.textContent=caption(save);
  resume.firstElementChild.textContent=save?.ending?'查看结局':'继续游戏';
  start.classList.toggle('main',!save);resume.classList.toggle('main',!!save);
  options.replaceChildren(...(save?[resume,start]:[start,resume]));
 }
 function dismiss(){if(choice.open)choice.close()}
 function destinationReveal(mode){
  const start=performance.now();
  const MAX_HOLD=mode==='new'?2700:1100;
  let frames=0;
  function check(){
   const film=document.querySelector('#panel .nightbus'),scene=document.getElementById('game');
   const usable=mode==='new'?(film?.dataset.loading==='false'||(!film&&frames>4)):(frames>=2&&!scene?.classList.contains('loading-view'));
   if(usable||performance.now()-start>MAX_HOLD||reduced()){
    html.dataset.entryVeil='reveal';
    window.setTimeout(()=>{delete html.dataset.entryVeil},990);
   }else{frames++;window.requestAnimationFrame(check)}
  }
  window.requestAnimationFrame(check);
 }
 function leave(mode,confirmed=false){
  if(locked)return;
  if(mode==='new'&&boot.saved()&&!confirmed){
   confirmText.textContent=`目前存档：${caption(boot.saved()).replace(/^本机存档 · /,'')}。重新开始会覆盖当前周目。已收录的图鉴与结局会保留。`;
   if(!choice.open)choice.showModal();cancel.focus({preventScroll:true});return;
  }
  dismiss();locked=true;
  const animate=!reduced();
  const picked=mode==='new'?start:resume;
  picked.classList.add('is-picked');title.classList.add('departing');resume.disabled=start.disabled=true;
  const commit=()=>{
   if(animate)html.dataset.entryVeil='hold';
   const out=boot.enter(mode,{confirmed});
   if(out?.status==='started'){
    clearTimeout(timeout);title.remove();choice.remove();
    if(animate)destinationReveal(mode);
    if(!document.querySelector('dialog[open]'))document.getElementById('view')?.focus({preventScroll:true});
    return;
   }
   delete html.dataset.entryVeil;
   locked=false;picked.classList.remove('is-picked');title.classList.remove('departing');refresh();
   if(out?.status==='confirm'){choice.showModal();cancel.focus({preventScroll:true})}
   else note.textContent=out?.status==='missing'?'没有读到本机存档。你可以重新入镇。':'暂时不能进入游戏，请重试。';
  };
  if(!animate)commit();else timeout=setTimeout(commit,418);
 }
 const resume=button('继续游戏','cinema-option',()=>leave('continue'));
 const start=button('开始游戏','cinema-option',()=>leave('new'));
 const cancel=button('保留存档','cinema-option main',dismiss);
 const replace=button('确认重新入镇','cinema-option caution',()=>leave('new',true));
 confirmActions.append(cancel,replace);choice.append(confirmHeading,confirmText,confirmActions);
 choice.addEventListener('click',e=>{if(e.target===choice)dismiss()});
 choice.addEventListener('close',()=>{if(!locked)start.focus({preventScroll:true})});
 options.append(resume,start);
 content.append(imprint,headings,line,options,note);
 const imprintBottom=make('div','cinema-bottom','第一人称民俗恐怖　/　五幕篇章');
 title.append(art,rain,shade,content,imprintBottom,mask);document.body.append(title,choice);
 refresh();
 const focusMenu=()=>{content.tabIndex=-1;content.focus({preventScroll:true})};
 if(reduced()){focusMenu();return}
 const ignition=make('button','cinema-ignition');
 ignition.type='button';ignition.setAttribute('aria-label','跳过开场亮相，显示主菜单');
 const core=make('span','cinema-ignition-core'),ring=make('span','cinema-ignition-ring'),lamp=make('img');
 lamp.src='./art/lantern.svg';lamp.alt='';ring.append(lamp);
 core.append(ring,make('span','cinema-ignition-word','子時燈起'));ignition.append(core);
 title.classList.add('is-opening');content.inert=true;title.append(ignition);
 let ignited=false;
 const splashTimer=window.setTimeout(openMenu,1370);
 function openMenu(){
  if(ignited)return;ignited=true;window.clearTimeout(splashTimer);
  ignition.classList.add('is-dissolving');ignition.disabled=true;
  title.classList.remove('is-opening');title.classList.add('menu-arriving');content.inert=false;
  focusMenu();
  window.setTimeout(()=>ignition.remove(),330);
  window.setTimeout(()=>title.classList.remove('menu-arriving'),1130);
 }
 ignition.onclick=openMenu;ignition.focus({preventScroll:true});
})();
