(function(root){
 'use strict';
 const NS='http://www.w3.org/2000/svg';
 // Every view uses the same uncropped, transparent source atlas. Last two
 // numbers are the object's height and grip offset in the 320x380 hand rig.
 const regions={
  item_oil_lamp:['gear',152,0,324,618,214,44],
  item_bronze_ruler:['gear',874,5,130,612,259,6],
  item_red_umbrella:['gear',217,631,200,621,264,17],
  item_cat_bell:['gear',791,632,302,622,166,38],
  item_tea:['supplies',97,8,416,600,134,34],
  item_lamp_oil:['supplies',815,7,278,603,150,16],
  item_healing_powder:['supplies',75,637,466,602,125,37],
  item_herbal_soup:['supplies',692,643,496,602,163,40],
  item_music_box:['relics',28,26,590,572],
  item_post_key:['relics',808,0,352,603],
  cover:['relics',74,633,468,614],paper:['relics',685,627,503,620]
 };
 function sprite(id,cx,top,height){
  const [src,x,y,w,h]=regions[id],width=height*w/h;
  return `<svg data-art="${id}" x="${cx-width/2}" y="${top}" width="${width}" height="${height}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden"><image href="./art/${src}.webp" width="1254" height="1254"/></svg>`;
 }
 function full(id){
  const [,,,w,h]=regions[id];
  return `<svg aria-hidden="true" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${sprite(id,w/2,0,h)}</svg>`;
 }
 function grip(){
  return '<image class="hand-sprite" href="./art/hand-carry.webp" x="22" y="-36" width="378" height="252"/>';
 }
 function carried(id){
  const [,,,,,height,y]=regions[id],light=id==='item_oil_lamp';
  return sprite(id,82,y,height)+(light?'<defs><radialGradient id="wick"><stop stop-color="#fff1b2" stop-opacity=".36"/><stop offset="1" stop-color="#ffa352" stop-opacity="0"/></radialGradient></defs><circle class="held-flame" cx="82" cy="174" r="66" fill="url(#wick)"/>':'')+grip();
 }
 function attach({doc,eng}){
  const game=doc?.getElementById('game'),sheet=doc?.getElementById('panel'),close=doc?.getElementById('close');
  if(!game||!sheet||!doc.createElementNS)return null;
  const media=root.matchMedia?.('(prefers-reduced-motion: reduce)');
  function svg(classes,box){const n=doc.createElementNS(NS,'svg');n.setAttribute('class',classes);n.setAttribute('viewBox',box);n.setAttribute('aria-hidden','true');return n}
  const rig=svg('world-grip','0 0 320 380');rig.dataset.pose='stowed';game.append(rig);
  let activeMap=false,lowering=false,actual=null,pick=null,temporary=0,motion=0,cached=false;
  let wearing=eng.state.equipped||'item_oil_lamp',desired=wearing,dead=false;
  function show(id,again=false){
   desired=id;root.clearTimeout(motion);
   if(activeMap||dead){rig.dataset.pose='stowed';return}
   if(cached&&actual===id&&!again){rig.dataset.pose=id?'raised':'stowed';return}
   function paint(){
    actual=id;cached=true;rig.dataset.item=id||'';
    rig.innerHTML=id?carried(id):'';
    rig.dataset.pose=id?'raised':'stowed';
   }
   if(!cached||!actual||media?.matches){rig.dataset.pose='stowed';paint();return}
   if(rig.dataset.pose==='stowed'&&!motion){paint();return}
   rig.dataset.pose='stowed';motion=root.setTimeout(()=>{motion=0;paint()},175);
  }
  function select(id,reason){
   root.clearTimeout(temporary);temporary=0;pick=id;
   if(reason==='equip'){wearing=id;pick=null}
   if(reason==='consume')temporary=root.setTimeout(()=>{temporary=0;pick=null;show(wearing)},1120);
   show(id,true);
  }
  function sync(){
   const next=eng.state.equipped||'item_oil_lamp',finished=!!eng.state.ending;
   if(next!==wearing||dead!==finished||(pick&&!temporary&&!eng.state.items?.[pick])){wearing=next;dead=finished;pick=null;root.clearTimeout(temporary);show(wearing)}
   else if(!cached&&!activeMap)show(desired||wearing);
  }
  function begin(){
   if(activeMap)return false;
   activeMap=true;lowering=false;root.clearTimeout(motion);motion=0;rig.dataset.pose='stowed';
   game.classList.add('holding-map');sheet.classList.add('handmap');sheet.classList.remove('lowering-map');
   if(close){close.dataset.mapLabel=close.getAttribute('aria-label')||'';close.setAttribute('aria-label','放下舆图（M）');close.title='放下舆图（M）'}
   return true;
  }
  function thumbnail(id){
   if(!regions[id])return null;
   const visual=svg('bag-object','0 0 120 140');
   const [,,,w,h]=regions[id],height=Math.min(140,120*h/w);
   visual.innerHTML=sprite(id,60,(140-height)/2,height);return visual;
  }
  function reset(){
   root.clearTimeout(temporary);root.clearTimeout(motion);root.clearTimeout(mapTimer);
   temporary=motion=0;pick=null;cached=false;finish();wearing=eng.state.equipped;dead=!!eng.state.ending;show(wearing);
  }
  let mapTimer=0;
  function attachFingers(){
   // In the dialog’s top layer, these extend from the lower edge into the lit paper.
   if(sheet.querySelector('.paper-grip'))return;
   for(const side of ['left','right']){
    const hand=doc.createElement('img');
    hand.src='./art/hand-paper.webp';hand.alt='';hand.draggable=false;
    hand.className='paper-grip '+side;sheet.append(hand);
   }
  }
  function closeMap(){
   if(!activeMap||!sheet.open)return;
   sheet.close();
   finish();
  }
  function lower(){
   if(!activeMap||lowering)return false;
   lowering=true;sheet.classList.add('lowering-map');
   if(media?.matches)closeMap();else mapTimer=root.setTimeout(closeMap,246);
   return true;
  }
  function finish(){
   if(!activeMap)return;
   activeMap=false;lowering=false;game.classList.remove('holding-map');sheet.classList.remove('handmap','lowering-map');
   if(close){close.setAttribute('aria-label',close.dataset.mapLabel||'关闭');close.removeAttribute('title')}
   show(pick||wearing);
  }
  // HTMLDialogElement fires 'close' in a later task. An old bag close
  // can arrive after M has already reused this dialog for a map.
  sheet.addEventListener('close',()=>{if(!sheet.open)finish()});sheet.addEventListener('cancel',e=>{if(activeMap){e.preventDefault();lower()}});
  sheet.addEventListener('click',e=>{if(activeMap&&e.target===sheet){e.stopImmediatePropagation();lower()}},true);
  close?.addEventListener('click',e=>{if(activeMap){e.preventDefault();e.stopImmediatePropagation();lower()}},true);
  root.addEventListener('keydown',e=>{
   if(activeMap&&sheet.open&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.code==='KeyM'||e.code==='Escape')){
    e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)lower();
   }
  },true);
  sync();
  return {reset,thumbnail,begin,attachFingers,lower,sync,select,isMap:()=>activeMap};
 }
 root.LingfoHeld={attach,regions,cover:()=>full('cover')};
})(typeof globalThis==='object'?globalThis:this);
