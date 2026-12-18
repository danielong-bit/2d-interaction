(function(root){
 'use strict';
 const NS='http://www.w3.org/2000/svg';
 // All grip art is local, layered vector geometry. No external SVG <use> or
 // asynchronous image load: the physical view works in the offline HTML too.
 function palette(p){return `<defs>
 <linearGradient id="${p}skin" x1=".08" x2=".88" y1=".1" y2=".94" gradientUnits="objectBoundingBox"><stop stop-color="#b79778"/><stop offset=".38" stop-color="#997657"/><stop offset=".72" stop-color="#6d4c3b"/><stop offset="1" stop-color="#31272a"/></linearGradient>
 <linearGradient id="${p}top" x2="0" y2="1"><stop stop-color="#d1ad85"/><stop offset=".61" stop-color="#967258"/><stop offset="1" stop-color="#684c41"/></linearGradient>
 <linearGradient id="${p}cloth" x1=".37" x2=".9" y2=".92"><stop stop-color="#3e484a"/><stop offset=".30" stop-color="#283134"/><stop offset=".73" stop-color="#1b2328"/><stop offset="1" stop-color="#101719"/></linearGradient>
 <linearGradient id="${p}metal" x1="0" y1=".3" x2="1" y2=".7"><stop stop-color="#34291f"/><stop offset=".25" stop-color="#92754e"/><stop offset=".48" stop-color="#62543d"/><stop offset=".7" stop-color="#786344"/><stop offset="1" stop-color="#342f2b"/></linearGradient>
 <radialGradient id="${p}glass"><stop stop-color="#342819" stop-opacity=".02"/><stop offset=".70" stop-color="#a89873" stop-opacity=".14"/><stop offset="1" stop-color="#8b8e80" stop-opacity=".52"/></radialGradient>
 <radialGradient id="${p}heat"><stop stop-color="#edbd86" stop-opacity=".41"/><stop offset=".40" stop-color="#b87545" stop-opacity=".17"/><stop offset="1" stop-color="#623d2c" stop-opacity="0"/></radialGradient>
 <linearGradient id="${p}paper" x2="0" y2="1"><stop stop-color="#dbc5a1"/><stop offset="1" stop-color="#817055"/></linearGradient>
 <linearGradient id="${p}red" x1=".1" x2=".92" y2=".37"><stop stop-color="#572728"/><stop offset=".55" stop-color="#8b4540"/><stop offset="1" stop-color="#44252c"/></linearGradient>
 </defs>`}
 function paperHand(p){
  // The paper edge crosses the hand at x=126. The ridges to its left are
  // curled behind the sheet, leaving only the thumb on the front.
  return `<g stroke-linejoin="round" stroke-linecap="round">
   <path fill="url(#${p}cloth)" stroke="#16191a" stroke-width="2.2" d="M53 95Q94 107 133 149L121 170l-4 23-14 17Q65 288-160 1360h-510L0 164l22-28 9-24Z"/>
   <path fill="#0e1216" opacity=".62" d="M124 152L77 217l-67 183 40-188-15-25 50 2Z"/>
   <path fill="#51534d" opacity=".4" d="M25 133L2 174l8-5-66 130 97-132-2-24Z"/>
   <path fill="none" stroke="#c5b18a" stroke-opacity=".36" stroke-width="1.7" d="M21 143q27 26 48 30l39 18M8 166l16-4 19 12m45 27 17-10m-30 49-54 126"/>
   <path fill="#202122" stroke="#0f1213" stroke-width="3" d="M47 94q12-8 38 4t50 43l-9 21q-37 4-83-35l-8-13Z"/>
   <path fill="#9d8d73" stroke="#584f45" stroke-width="2" d="M67 90q36 8 61 47l-10 20c-26-3-51-21-71-41Z"/>
   <path fill="none" stroke="#4b4239" stroke-width="1.5" d="M59 115l9-15m-1 23 10-17m-3 22 8-12m1 18 7-11m0 17 6-11m3 16 6-11m5 15 5-10"/>
   <path fill="url(#${p}skin)" stroke="#3e2c25" stroke-width="1.9" d="M67 103q18-19 18-39l4-14 13-19q6-11 16-13l8 1v65l22 1q-2 20-27 32l-10 17q-27-4-44-31Z"/>
   <path fill="url(#${p}top)" stroke="#664536" stroke-width="1.1" d="M93 53q6-28 16-34 12-9 17-7v24q-9-1-16 19L96 65Z"/>
   <path fill="#412a20" opacity=".42" d="M128 61q25-30 42-29 12 1 7 16l-21 25-25 28-15-9Z"/>
   <path fill="url(#${p}top)" stroke="#50392e" stroke-width="1.6" d="M102 90c-4-17 1-32 12-41l14-10q13-6 23-15c8-7 19-7 23-1 5 9-3 20-10 25l-13 13c-6 18-11 31-28 39"/>
   <path fill="#d1af92" stroke="#946d57" stroke-width="1" d="M151 32q8-10 16-10l4 6q-4 10-14 13Z"/>
   <path fill="none" stroke="#634136" stroke-width="1.25" opacity=".86" d="M136 42q7 2 11 10m-13-5 6 6m-17 10q-9 4-12 12m-8 10-4 11m-8-41 7 3m-10 5 8 3m-8 15 7 4m15 17q9 1 15-3"/>
   <path fill="none" stroke="#e6c196" opacity=".63" stroke-width="1.4" d="M109 60q9-12 22-19m-26-14 11-9m-28 48 3-14"/>
   <path fill="none" stroke="#7d7d70" opacity=".65" stroke-dasharray="3 3" d="M39 117q42 45 85 50M5 160l-90 149"/>
  </g>`;
 }
 function grip(p){
  return `<path fill="url(#${p}cloth)" stroke="#151b1d" stroke-width="2" d="M192 78c20 18 47 35 70 54 22 20 45 37 58 41v207H213c7-36 12-63 5-87-9-37-31-83-48-111l-20-68Z"/>
  <path fill="none" stroke="#5d655e" stroke-linecap="round" stroke-width="2" opacity=".52" d="M207 105c11 17 22 34 44 55m-37-35c36 44 44 50 83 72m-91-51c14 35 21 64 21 89m19-74c26 30 51 52 69 57m-83 43c15 31 25 58 15 80"/>
  <path fill="#5d5d53" stroke="#2b2827" stroke-width="3" d="M166 65c19 3 29 8 44 25l-19 45c-9 5-19 1-25-3l-30-24Z"/>
  <path fill="none" stroke="#a3977c" opacity=".66" stroke-width="1.4" d="M162 77c14 5 22 13 32 24m-37-18c13 5 24 12 34 23m-37-18c12 5 21 12 31 23"/>
  <path fill="url(#${p}skin)" stroke="#544032" stroke-width="1.7" d="M162 62c-13-7-25-14-44-20l-17-8c-10-5-22-7-35-4l-20 6c-8 3-9 12-3 16l17 9c9 4 21 3 30 10l26 22 31 13c12-3 25-20 15-44Z"/>
  <path fill="url(#${p}top)" stroke="#684735" stroke-width="1.5" d="M51 39q-5-7-12-3c-6 3-8 14-4 20l7 5q9 3 12-4m19-18q-7-11-14-8c-8 1-13 14-10 22l6 9c5 4 13 3 15-3m21-19q-8-12-16-10c-7 2-12 11-10 21l6 11q9 6 15-1l5-13m6 18q-11 1-13-13l-1-10q1-13 13-12 11 2 20 15"/>
  <path fill="none" stroke="#e4c6a3" stroke-opacity=".61" stroke-width="1.3" d="M35 45l5-7m12 4q5-10 12-8m5 7q3-8 9-8m9 10q1-10 12-10"/>
  <path fill="none" stroke="#61463b" stroke-opacity=".75" stroke-width="1.3" d="M36 51l5-2m10 1 7-2m10 1 7-2m13 1 5-1"/>
  <path fill="url(#${p}top)" stroke="#5e4537" stroke-width="1.6" d="M125 61c-9-6-19-11-30-13-8-2-14 1-17 6l-6 9c-2 4-1 10 3 12 5 3 12 1 15-2l8-7 16 9c8 5 14 2 17-4 2-4-1-7-6-10Z"/>
  <path fill="#c3a080" opacity=".77" d="M76 63c4-4 7-7 12-6l1 5c-1 5-7 9-12 9l-2-4Z"/>
  <path fill="none" stroke="#745442" stroke-width="1.25" stroke-linecap="round" d="M77 43l4 4m20 9 5 5m-3-7 6 5m5 15c9 7 16 13 24 14m-35-12c12 12 21 16 29 16m10-31 8 6"/>
  `;
 }
 function itemArt(p,id){
  const met=`url(#${p}metal)`,red=`url(#${p}red)`,paper=`url(#${p}paper)`;
  if(id==='item_oil_lamp')return `<g class="held-lantern">
  <ellipse class="lamp-halo" cx="83" cy="166" rx="136" ry="142" fill="url(#${p}heat)"/>
  <path fill="none" stroke="#201c1b" stroke-width="7" d="M37 112C20 76 28 42 58 37c23-5 47 0 58 21 8 14 10 34 4 56"/>
  <path fill="none" stroke="#8d7757" stroke-width="1.5" opacity=".76" d="M34 89C28 63 38 43 62 39c24-3 42 4 50 21"/>
  <path fill="${met}" stroke="#35291e" stroke-width="2" d="M44 106h71l3 14-5 7H47l-8-10 5-11Zm9-14 47-2 7 13-63 3 9-14Z"/>
  <path stroke="#2c261f" stroke-width="2" fill="none" d="M50 94l-4 10m14-12-3 11m14-11-1 11m15-11 1 10m9-11 4 10"/>
  <path fill="url(#${p}glass)" stroke="#8b816b" stroke-width="1.4" d="M50 123c-1 14-13 47-9 61 3 11 12 20 13 26l49-1c1-7 10-16 12-30 3-18-9-41-10-57Z"/>
  <ellipse fill="url(#${p}heat)" cx="80" cy="180" rx="33" ry="34"/>
  <path d="M52 142Q38 192 59 199Q47 178 57 143Z" fill="#f9d8a6" opacity=".37"/><path d="M104 147q12 29 2 42" fill="none" stroke="#f9d8a6" opacity=".51" stroke-width="2"/><path class="held-flame" d="M76 197c-9-4-7-11-2-18 4-5 5-10 4-15 5 2 13 10 14 19 1 6-1 11-9 14l-7 0Z" fill="#f5c17c"/>
  <path class="held-flame-core" d="M81 197c-6-2-5-8-1-16 3-5 3-7 3-9 5 5 5 12 5 18 0 3-2 5-7 7Z" fill="#ffe4a5"/>
  <path fill="none" stroke="#221d1a" stroke-width="7" d="M43 119c-10 15-17 37-16 58l7 35m79-96c10 14 15 41 15 60l-10 35"/>
  <path fill="none" stroke="#9b8060" stroke-width="1.8" opacity=".9" d="M39 128c-6 9-14 35-11 59m92-56c4 13 8 34 7 46"/>
  <path fill="none" stroke="#644f39" stroke-opacity=".72" stroke-width="2.4" d="M28 167c36 33 63 28 94-6M33 148c30 32 56 36 92 32"/>
  <path fill="${met}" stroke="#2a211a" stroke-width="2.8" d="M52 203l53 0 3 9 16 7 4 18c-6 6-21 8-49 8-29 0-46-4-50-10l5-17 16-7Z"/>
  <path fill="none" stroke="#a89063" stroke-width="1.75" stroke-opacity=".8" d="M38 224c20 8 65 10 83-1m-91 11c19 8 74 10 97 2"/>
  <path d="M64 209c6-2 9-6 11-13h16c1 10 4 12 8 14Z" fill="#362d26"/><ellipse cx="118" cy="232" rx="8" ry="5" fill="${met}" stroke="#292019" stroke-width="1.6"/>
  </g>`;
  if(id==='item_red_umbrella')return `<path fill="none" stroke="#3a2d22" stroke-width="8" d="M90 37q11-27 28-13c7 9 3 18 4 24l22 164"/>
  <path fill="${red}" stroke="#46252a" stroke-width="2" d="M93 69c13-3 19-7 26-10l18 15c10 9 16 58 26 100l-12 39-20 22-15-12c-7-18-11-73-20-121Z"/>
  <path fill="none" stroke="#bc7961" stroke-width="1.4" opacity=".85" d="M99 74q17 74 31 144M107 70q18 84 34 143m-22-147q16 69 30 131"/>
  <path fill="none" stroke="#47382e" stroke-width="5" d="M105 124q35 7 46-9m-45 17q36 8 45-10"/>
  <path fill="${met}" d="m132 230 10-8 6 13-7 7Z"/>`;
  if(id==='item_bronze_ruler')return `<path fill="${met}" stroke="#362e27" stroke-width="2" d="M72 52l24-13 88 149-4 21-20-9-10-19Z"/>
  <path fill="none" stroke="#a99d69" stroke-width="1.7" d="m78 57 83 140m-70-148 86 145"/>
  <path fill="none" stroke="#4a372b" stroke-width="2.2" d="M101 68l-9 5m17 8-9 5m17 9-9 5m17 10-9 5m17 9-8 5m18 6-9 5m18 4-12 10m20 4-9 6m15 8-8 8m18 6-10 5"/>`;
  if(/bell/.test(id))return `<path fill="none" stroke="#775043" stroke-width="5" d="M80 46c13 8 21 27 10 42-9 14-27 10-29-1"/>
  <ellipse cx="76" cy="101" rx="13" ry="10" fill="none" stroke="#927d51" stroke-width="5"/>
  <path fill="${met}" stroke="#4b392c" stroke-width="2" d="M67 111h22l4 9c-5 31 19 43 27 57-9 18-77 19-86 1 8-18 31-24 28-55Z"/>
  <path fill="none" stroke="#a88a5c" stroke-width="2" d="M45 171c19 9 48 9 64 1m-70 8c20 12 59 12 79 0"/>
  <ellipse cx="79" cy="195" rx="5" ry="7" fill="#6f5a3e"/>`;
  if(id==='item_copper')return `<path stroke="#6f3023" stroke-width="4" fill="none" d="M79 52q-14 32 15 69M83 54q25 44 11 67"/>
    <circle cx="94" cy="125" r="36" fill="${met}" stroke="#ae9155" stroke-width="3"/>
    <circle cx="94" cy="125" r="31" fill="none" stroke="#473723" stroke-width="2"/>
    <path fill="#231e18" stroke="#ad9052" stroke-width="2" d="M86 117h16v16H86Z"/>
    <path stroke="#b7a164" stroke-width="2" d="M85 104h17m-13-5v12m9-12v12m-12 34h17m-15-5h12m-6 0v11m-24-32h8v9h-8ZM110 120h9m-9 5h9m-4-9v17"/>
    <path fill="none" stroke="#8f402e" stroke-width="3" d="M91 113l4 10 2-12"/>`;
  if(/key/.test(id))return `<path fill="none" stroke="#523c33" stroke-width="7" d="M68 70c-26-13-24 21-10 23 22 3 31-14 10-23Z"/>
  <path fill="${met}" stroke="#49352e" stroke-width="2" d="m72 89 14-6 59 102-8 14-11-6 4-12-16 4-7-12 5-10Z"/>`;
  if(/item_tea|item_lamp_oil|item_herbal_soup/.test(id))return `<path fill="#4a483e" stroke="#262421" stroke-width="2" d="M62 69q8-24 41-20l6 15-2 26c2 14 21 25 29 48l2 47c-4 16-66 17-77-1l2-37c7-28 30-40 28-56l-9-28Z"/>
  <path fill="none" stroke="#9e8762" stroke-width="3" d="M80 70q15 9 26 3m-21 6q14 8 22 5"/>
  <path fill="${paper}" stroke="#514337" stroke-width="1.7" d="M72 145q33-10 58 1l4 32q-35 16-65-1Z"/>
  <path fill="none" stroke="#785751" stroke-width="2" d="m83 152 28 1m-26 8 23 1m-19 6 22 2"/>`;
  return `<path fill="${paper}" stroke="#5b4d3e" stroke-width="2" d="m65 58 70 10 7 11 6 101-9 7-10-4-10 8-19-5-10 5-20-8Z"/>
  <path fill="none" stroke="#784b43" stroke-width="2" opacity=".75" d="M88 80v82m14-74 19 4m-15 19 18 3m-21 13 20 2m-19 19 16 1m-41 13 47 9"/>
  <path d="M108 155l20 2 1 18-21-3Z" fill="#8d4d42" opacity=".69"/>`;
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
    rig.innerHTML=id?palette('lp-')+itemArt('lp-',id)+grip('lp-'):'';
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
  function attachFingers(){
   // In the dialog’s top layer, these extend from the lower edge into the lit paper.
   if(sheet.querySelector('.paper-grip'))return;
   for(const side of ['left','right']){
    const p=`map-${side}-`,hand=svg('paper-grip '+side,'0 0 180 490');hand.innerHTML=palette(p)+paperHand(p);sheet.append(hand);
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
   if(media?.matches)closeMap();else root.setTimeout(closeMap,246);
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
  return {begin,attachFingers,lower,sync,select,isMap:()=>activeMap};
 }
 root.LingfoHeld={attach};
})(typeof globalThis==='object'?globalThis:this);
