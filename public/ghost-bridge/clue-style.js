// A: portable paper. C: evidence observed where it was found.
// Classification is independent of the engine's state, unlocks and rewards.
(function(root){
 'use strict';
 const papers=new Set(['ticket','rain_locker','north_tablets','alley_ledger','shop_aisle_fold','shop_note','pier_ticket_copy','archive_clue','take_archive_route','house_cups_note','sutra_margin','study_confession','study_map','bridge_invite','side_map']);
 const tracePaper=new Set(['trace_pattern','trace_slip','trace_mail','trace_case']);
 const echoTrace=new Set(['echo_bridge_knot','echo_well_reflection']);
 function classify(a){
  if(a.kind!=='read'||a.puzzle||a.choices?.length||a.physical||a.trace||a.workshop||a.storyEcho||a.roughFilm||a.ritual)return '';
  return papers.has(a.id)||a.effect?.memory||a.id.startsWith('read_')?'paper':'sight';
 }
 function place(dialog,marker){
  const width=document.documentElement.clientWidth,height=window.innerHeight;
  const r=marker?.getAttribute('aria-hidden')==='false'?marker.getBoundingClientRect():null;
  if(width<=680||!r||!r.width||r.x<0||r.right>width){
   dialog.style.removeProperty('--clue-left');dialog.style.removeProperty('--clue-top');
   dialog.style.removeProperty('--clue-mobile-top');
   // Keep an observable mark visible on narrow screens. When it is low
   // in the frame, move the card above it rather than burying the hotspot.
   if(width<=680&&r?.width){
    const h=dialog.offsetHeight,gap=14;
    if(r.bottom>height-h-16&&r.top>h+gap+12){
     dialog.style.setProperty('--clue-mobile-top',Math.round(r.top-h-gap)+'px');
    }
   }
   return;
  }
  dialog.style.removeProperty('--clue-mobile-top');
  const w=dialog.offsetWidth,h=dialog.offsetHeight, gap=18;
  const side=r.right+gap+w<=width-18 ? r.right+gap : r.left-gap-w>=18 ? r.left-gap-w : null;
  const x=side??Math.min(width-w-18,Math.max(18,r.left+r.width/2-w/2));
  const y=side!==null?r.top+r.height*.5-h*.45:r.top-h-gap;
  dialog.style.setProperty('--clue-left',Math.round(x)+'px');
  dialog.style.setProperty('--clue-top',Math.round(Math.max(12,Math.min(height-h-12,y)))+'px');
 }
 root.LingfoClueStyle={classify,place,trace:type=>tracePaper.has(type)?'paper':'sight',echo:type=>echoTrace.has(type)?'sight':'paper'};
})(globalThis);
