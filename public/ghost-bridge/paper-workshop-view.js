(function(root){
 'use strict';
 // Reusable articulated pieces. The original room paintings remain the background.
 const p=(d,fill,stroke='#281916',w=2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const e=(x,y,rx,ry,fill,stroke='none')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>`;
 const g=(...a)=>a.join('');
 const colors={lip:'#a08156',red:'#722e28',brass:'#8c724b',pale:'#ab8b62',shadow:'#231917'};
 const mat=g(p('M24 20l102-6 9 70-16 10-95-2-7-23Z','#ad8e67','#593b2c'),p('M26 34l94-4m-90 13 42-2m-42 12 74-2m-72 12 37-3M81 24l-4 61','none','#65422e',1.7));
 const figure='<image class="pw-paper-photo" x="58" y="20" width="144" height="211" href="./art/wandering-effigy.webp" preserveAspectRatio="xMidYMax meet"/>';
 const parts={
  bolt:g(p('M23 50h103l7 20H18Z','#473828','#ac8751'),p('M47 59h67l15-6 11 5-8 10H46Z','#9c8162','#4f3f30'),e(34,60,7,7,'#7d6345','#caa779')),
  bell:g(p('M74 40v-8m-8 2 15-2','none',colors.brass,4),p('M66 41q-11 6-11 20L41 81q31 18 68-1L95 60q-2-18-18-20Z',colors.brass,'#c19b5e'),e(75,82,33,9,'#362b23','#a28250'),e(79,86,6,8,'#98724b')),
  cup:g(p('M43 45q-2 37 17 43h35q17-10 19-43Z','#6e6a58','#ae9872'),e(79,45,37,10,'#292727','#a39876'),e(79,47,24,3,'#855a3e'),p('M57 61q21 11 45 0m-44 9 38 1','none','#a19b7d',2)),
  tag:mat,
  fringe:g(p('M40 15h74l-4 50-9-8-8 38-12-27-9 22-11-31-12 14Z','#702d29','#a66641'),p('M52 28l49 2-17 16-13-7-12 12m4 0 33 5','none','#b16f48',2.7)),
  bamboo:g(p('M32 84 117 34m-77 53 86-47','none','#ad8e5d',5),p('M48 72l4 5m22-20 3 4m15-15 3 5m15-16 3 4','none','#574631',2)),
  sleeve:g(p('M49 25 103 21l25 70-45 10-11-30-36-3Z','#76332d','#b26b4c'),p('M46 57l27 5 20-30m-3 62 29-7','none','#b06d57',3),p('M104 81q10-11 10 1m-17 2q9-17 11-1m-15 1q6-13 9-1','none','#3f231f',2)),
  figure:`<g transform="translate(9,-14) scale(.49)">${figure}</g>`,
  spool:g(p('M48 35h49l9 54-56 3Z','#744637','#ab8659'),e(74,31,31,9,'#684736','#a47c50'),e(74,31,7,4,'#291e1a'),p('M50 40l51 7-50 5 50 8-50 3 50 9-50 4m46-1q23-11 44 3','none','#ab4a3b',3)),
  bowl:g(p('M43 54q6 40 34 40t32-39Z','#806b54','#ab8764'),e(76,53,35,13,'#66553d','#a0855c'),e(76,54,24,7,'#bab195'),p('M55 57q22-14 43-1m-36 20 28 1','none','#a69170',2)),
  rubbing:mat,
  lock:g(p('M28 33 120 31l17 30-12 34H31L16 63Z','#4e3529','#a37a51'),p('M19 63h116m-101 23h87','none','#7a5943',2),e(75,67,16,10,'#3b2d20','#a48857'),p('M75 62v9','none','#be9e65',2))
 };
 function sprite(which){
  const art=parts[which]||'';return `<svg viewBox="0 0 150 110" aria-hidden="true"><ellipse cx="76" cy="93" rx="53" ry="11" fill="#100b0a" opacity=".52"/><g class="pw-piece">${art}</g></svg>`;
 }
 const pane=(type,mark)=>{
  if(type==='figure')return `<svg viewBox="0 0 800 480" aria-hidden="true"><defs><radialGradient id="pw-halo"><stop stop-color="#d99e61" stop-opacity=".5"/><stop offset="1" stop-color="#b0662b" stop-opacity="0"/></radialGradient>
  <radialGradient id="pw-rice" cx=".42" cy=".69" r=".8"><stop stop-color="#ac9265"/><stop offset=".58" stop-color="#817056"/><stop offset="1" stop-color="#4e493a"/></radialGradient>
  <filter id="pw-pulp" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".45 .83" numOctaves="3" seed="11"/><feColorMatrix values="0 0 0 0 .19 0 0 0 0 .13 0 0 0 0 .07 0 0 0 .70 -.17"/><feComposite in2="SourceGraphic" operator="in"/><feBlend in2="SourceGraphic" mode="multiply"/></filter></defs>
  ${p('M157 106 707 82l-16 252-540 18Z','#655446','#36241c',10)}<path d="M177 124 675 103l-10 219-487 8Z" fill="url(#pw-rice)" stroke="#5d4936" stroke-width="3" filter="url(#pw-pulp)"/>
  ${p('M209 153q94 5 139-7t174-5m-286 162q104-12 200-16m114 18 77-6m-367-115q17 34 1 47m344-66q17 37 9 58','none','#624936',1.9)}
  ${p('M185 141l57-7 60 2m307 177 45-6m-459 3L192 272l4-43','none','#a58c63',1.8)}
  ${p('M184 145l460-14M184 309l467-14m-458-163-6 179m430-192-9 189','none','#c3a175',2)}
  <g class="pw-beam"><ellipse cx="405" cy="215" rx="267" ry="146" fill="url(#pw-halo)"/></g>
  <g class="pw-projection">${p('M240 180l22-25 35 17 9 32 67 26 38 58-57 10-53-29 2 44-92 3-5-77-46 60-17-14 48-78 29-7Z','#281c18','none')}</g>
  <g class="pw-shadow-ink"><text x="519" y="222" fill="#322018" font-size="62" font-family="KaiTi,serif" opacity=".90" transform="rotate(-4 519 222)">召</text><text x="457" y="280" fill="#322018" font-size="72" font-family="KaiTi,serif" opacity=".84" transform="rotate(-2 457 280)">灬</text></g>
  <g class="pw-lamp-group"><ellipse cx="413" cy="385" rx="66" ry="49" fill="url(#pw-halo)"/>${p('M391 389q4-14 15-16h19l16 17-7 12-38 1Z','#aa7950','#6a4129',3)}${p('M414 376q-15-11 4-34 16 23-4 34Z','#f7c27c','#a3512e',3)}</g>
  <g transform="translate(107 109) scale(1.32)"><g class="pw-effigy">${figure}
  <image class="pw-dyed-robe" x="58" y="20" width="144" height="211" href="./art/wandering-effigy.webp" preserveAspectRatio="xMidYMax meet"/></g></g>
  </svg>`;
  const body=type==='lock'?g(p('M171 199 628 189l63 174-573 15Z','#432d26','#715239',12),p('M187 246 600 235l42 108-473 11Z','#1d1616','#795c43',4),'<g class="pw-loot">',e(534,307,21,32,'#846244','#bc9563'),p('M523 269v18h23l-1-18Z','#ad8657','#64432c'),'</g>'):g(p('M162 199 634 181l52 168-561 21Z','#35261f','#715238',10),p('M183 235 601 213l41 122-487 12Z','#74583c','#937350',3));
  return `<svg viewBox="0 0 800 480" aria-hidden="true">${body}
  <g class="pw-inscription">${p('M282 245 502 226l30 85-290 16Z','#b89b6f','#7a5734',3)}
  <path d="M277 300l218-17m-173-44-5 77" stroke="#856442" opacity=".5"/>
  <text x="383" y="277" text-anchor="middle" fill="#4b251e" font-size="23" font-family="KaiTi,serif">${mark}</text></g>
  <g class="pw-lid">${type==='lock'?p('M174 197 632 176l59 150-561 24Z','#583b2e','#9b6c48',7)+p('M202 213l406-18 44 104-475 24Z','none','#9b6c48',3)+e(387,257,40,28,'#71492d','#bb925d'):`<g transform="translate(190 120) scale(2.95 2.45)">${mat}</g>`}</g></svg>`;
 };
 function mount(parent,o,cb){
  const doc=parent.ownerDocument;
  const el=(tag,cls,text)=>{const n=doc.createElement(tag);n.className=cls;if(text)n.textContent=text;return n};
  const world=el('section','os-world pw-detail'),stage=el('div','os-frame pw-stage');world.dataset.object=o.id;world.dataset.shape=o.shape;
  stage.innerHTML=pane(o.shape,o.mark);world.append(stage);parent.append(world);
  let open=cb.solved,read=false,taken=cb.taken,lamp='center',pose='door',index=-1;
  const status=el('p','os-status',o.description);status.setAttribute('role','status');world.append(status);
  const button=(target,label,cls,fn)=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);target.append(b);return b};
  const exit=button(world,'退回原处','os-exit',cb.close);
  const inspect=button(stage,o.shape==='figure'?'辨看清晰影字':'细看露出的字','pw-inspect',()=>{
   const result=cb.command('read',{lamp,pose});if(!result?.ok){status.textContent=result?.message||'还看不清。';return}
   read=true;status.textContent=result.message;paint();dismiss.focus();
  });
  const note=el('aside','os-reading');note.dataset.clue='paper';note.append(el('b','',o.note.title),el('p','',o.note.text));
  const dismiss=button(note,'收起','os-note-close',()=>{read=false;paint();inspect.focus()});world.append(note);
  const controls=el('div','pw-controls');world.append(controls);
  let grab,sweep,cycle,move,lever,unlock;
  if(o.shape==='figure'){
   const state=()=>{cb.sound('fringe');status.textContent=root.LingfoWorkshop.isSilhouette(lamp,pose)?'灯影稳住了。缺字的笔画落在影纸右侧。':'纸影在动，笔画还没有落在影纸上。';paint()};
   const lamps=['center','right','left'],poses=['door','window','desk'];
   const words={left:'左边',center:'中央',right:'右边',door:'门',window:'窗',desk:'案'};
   sweep=button(controls,'移油灯','pw-control',()=>{lamp=lamps[(lamps.indexOf(lamp)+1)%lamps.length];state()});
   cycle=button(controls,'转纸人','pw-control',()=>{pose=poses[(poses.indexOf(pose)+1)%poses.length];state()});
   sweep.dataset.words=JSON.stringify(words);cycle.dataset.words=sweep.dataset.words;
  }else if(o.shape==='lock'){
   const chars=root.LingfoWorkshop.chars;
   lever=button(controls,'字轮：·','pw-control',()=>{index=(index+1)%chars.length;lever.textContent='字轮：'+chars[index];cb.sound('bolt')});
   unlock=button(controls,'压下锁舌','pw-control',()=>{
    const result=cb.command('unlock',chars[index]);status.textContent=result?.message||'';cb.sound(result?.ok?'bolt':'bamboo');
    if(result?.ok){open=true;paint();inspect.focus()}
   });
   grab=button(stage,'取走松脂灯油','pw-grab',()=>{
    const result=cb.command('take');status.textContent=result?.message||'';if(result?.ok){taken=true;paint();inspect.focus()}
   });
  }else{
   move=button(stage,o.shape==='tag'?'翻过挂牌':'揭起拓纸','pw-move',()=>{
    open=!open;read=false;status.textContent=open?'背下的笔迹没有磨干净。':o.description;cb.sound('fringe');paint();(open?inspect:move).focus();
   });
  }
  function paint(){
   const clear=root.LingfoWorkshop.isSilhouette(lamp,pose);
   world.dataset.open=String(open);world.dataset.taken=String(taken);world.dataset.clear=String(clear);world.dataset.lamp=lamp;world.dataset.pose=pose;
   note.hidden=!read;
   inspect.hidden=read||!(o.shape==='figure'?clear:open);
   if(sweep){const w=JSON.parse(sweep.dataset.words);sweep.textContent='移油灯 · '+w[lamp];cycle.textContent='转纸人 · 朝'+w[pose]}
   if(move){move.hidden=read;move.textContent=open?(o.shape==='tag'?'放回挂牌':'盖回拓纸'):(o.shape==='tag'?'翻过挂牌':'揭起拓纸')}
   if(grab){grab.hidden=!open||taken||read;lever.hidden=open;unlock.hidden=open}
  }
  paint();return exit;
 }
 root.LingfoWorkshopView={sprite,mount};
})(typeof globalThis==='object'?globalThis:this);
