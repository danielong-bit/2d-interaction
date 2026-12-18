(function(){
 'use strict';
 const eng=window.LingfoGame,pan=window.LingfoPanorama,nav=window.LingfoNav;
 const $=id=>document.getElementById(id),game=$('game'),view=$('view'),board=$('panorama'),still=$('sceneArt');
 const ctx=board.getContext('2d',{alpha:false}),dialog=$('panel'),body=$('panelBody'),rain=$('rain'),access=$('sceneAccess');
 const sceneTitle=$('placeName'),desc=$('placeDesc'),status=$('status');
 if(!eng){status.textContent='没有读到游戏资料。请重新载入完整版本。';return}
 const $state=()=>eng.state,$room=()=>eng.room();
 const flags=()=>$state().flags||{};
 const cn=['序','壹','贰','叁','肆','伍'];
 const portraitIds=['lin','zhao','geng','doctor','shop','shen','jiang','monk','bride'];
 const imageCache=new Map(),safeFile=/^(?:\.\/)?[a-zA-Z0-9_\-/]+\.(?:webp|avif|png|jpg|jpeg|svg)$/i;
 let markers=[],exits=[],acts=[],roomId='',drag=null,tilt=0,flatX=0,flatY=0,frame=0,currentLook=0,roomSignature='',renderingEnding=false,focusBefore=null,fallback=false,overlay=null;
 let toastTimer=0,stepTimer=0,popupRevision=0;
 let activeArt=null,closingSound=false;
 const roomArt=(n,s)=>prefix((s.vision||n.id==='hall'&&s.flags?.hall_wake)&&n.spiritArt?n.spiritArt:n.art);
 const asText=v=>typeof v==='string'?v:(Array.isArray(v)?v.filter(x=>typeof x==='string').join('\n'):'');
 const keyOf=e=>String(e.to||e.id||e.label), allowed=o=>!o.disabled&&!o.locked&&eng.allow(o.need||[]);
 function prefix(path){
  if(typeof path==='object'&&path)return prefix(path.src||path.file||path.url);
  if(typeof path!=='string'||!path||path.includes('..'))return '';
  let p=path.replace(/^\.\//,'');if(!p.includes('/'))p='art/'+p;
  if(!/\.[A-Za-z0-9]+$/.test(p))p+='.webp';return safeFile.test(p)?'./'+p:'';
 }
 function image(path){
  if(!path)return null;
  if(!imageCache.has(path)){
   const el=new Image();el.decoding='async';const rec={el,state:'loading'};imageCache.set(path,rec);
   el.onload=()=>{rec.state='ready';if(activeArt===rec||path==='./art/pano-bridge.webp'||path===prefix($room()?.art))schedule()};
   el.onerror=()=>{rec.state='failed';if(activeArt===rec)schedule()};el.src=path;
  }
  return imageCache.get(path);
 }
 function post(message){
  if(!asText(message))return;
  status.textContent=asText(message);status.classList.add('live');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>status.classList.remove('live'),5700);
 }
 function heading(){return pan.wrap(currentLook)}
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()})}
 function paint(){
  const n=$room(),w=view.clientWidth,h=view.clientHeight;if(!n||!w||!h)return;
  const requested=activeArt;
  const base=prefix(n.art),original=requested?.state==='failed'?image(base):null;
  const rec=original?.state==='ready'?original:requested;fallback=false;game.classList.toggle('loading-view',rec?.state==='loading');
  if(!n.flat&&ctx&&(rec?.state==='ready'||rec?.state==='failed'||!rec)){
   const substitute=rec?.state==='ready'?rec:image('./art/pano-bridge.webp');
   if(substitute?.state==='ready'){
    const maxPixels=drag?1700000:2900000;
    const scale=Math.min(devicePixelRatio||1,drag?1.35:2,Math.sqrt(maxPixels/(w*h)));
    const cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));
    if(board.width!==cw||board.height!==ch){board.width=cw;board.height=ch}
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality=drag?'low':'high';
    pan.paint(ctx,substitute.el,heading(),tilt,cw,ch);board.hidden=false;still.classList.add('under');
    fallback=substitute!==rec;
   }
  }else if(n.flat&&rec?.state==='ready'){
   if(still.getAttribute('src')!==rec.el.getAttribute('src'))still.src=rec.el.src;
   still.classList.remove('under');board.hidden=true;
  }else if(n.flat&&(rec?.state==='failed'||!rec)){
   const sub=image('./art/pano-bridge.webp');
   if(sub?.state==='ready'){still.src=sub.el.src;still.classList.remove('under');board.hidden=true;fallback=true}
  }
  if(fallback)game.classList.add('fallback');else game.classList.remove('fallback');
  $('turn').hidden=!!n.flat;$('lookCenter').textContent=n.flat?'视野':`${Math.round(pan.wrap(heading()-(n.yaw??180)))%360}°`;
  $('lookCenter').title='重置视角 · 当前可水平旋转一整周';
  view.dataset.yaw=heading().toFixed(1);
  position(w,h);
 }
 function position(w=view.clientWidth,h=view.clientHeight){
  const n=$room();if(!n||!w||!h)return;
  const block=h-(access.open?Math.min(h*.35,access.offsetHeight):54);
  for(const m of markers){
   let p;if(n.flat){
    const iw=activeArt?.el.naturalWidth||1600,ih=activeArt?.el.naturalHeight||900,k=Math.max(w*1.06/iw,h*1.06/ih);
    p={x:(w-iw*k)*.5+iw*k*m.u+flatX,y:(h-ih*k)*.5+ih*k*m.v+flatY};
   }else p=pan.point(m.u,m.v,heading(),tilt,w,h);
   const b=m.el,foot=b.offsetWidth*.5+9;
   const show=!!p&&p.x>=foot&&p.x<=w-foot&&p.y>=h*.24&&p.y<=block;
   b.setAttribute('aria-hidden',String(!show));b.tabIndex=show?0:-1;
   if(show){b.style.left=`${p.x}px`;b.style.top=`${p.y}px`}
  }
  window.LingfoRitual?.apparition?.({node:n,state:$state(),view,pan,yaw:heading(),tilt,w,h});
 }
 function make(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n}
 function btn(text,fire,cls='mini'){const b=make('button',cls,text);b.type='button';b.onclick=fire;return b}
 function line(parent,text,cls=''){const t=asText(text);if(t)parent.append(make('p',cls,t))}
 function arrange(n){
  const base=n.yaw??180,offset={W:0,A:-90,S:180,D:90};
  exits=(n.exits||[]).map((e,i)=>({
   ...e,_eid:keyOf(e),_key:nav.keyChar(e.key),yaw:Number.isFinite(e.u)?e.u*360:pan.wrap(base+(offset[nav.keyChar(e.key)]??(i===0?0:i%2===1?-67:67))),_blocked:!allowed(e)
  }));
  acts=(n.actions||[]).filter(a=>!(typeof a.once==='string'&&$state().flags?.[a.once]&&a.kind!=='read')).map(a=>({...a,_blocked:!allowed(a)}));
 }
 function marker(label,glyph,point,fire,{exit=false,id='',blocked=false}={}){
  const b=btn('',fire,`marker ${exit?'exit':'prop'}${blocked?' blocked':''}`);
  const icon=make('i','',glyph),caption=make('b','',label);icon.setAttribute('aria-hidden','true');caption.setAttribute('aria-hidden','true');
  b.append(icon,caption);b.setAttribute('aria-label',exit?`${glyph==='›'?'前往':glyph+'：'}${label}`:`调查：${label}`);
  b.setAttribute('aria-hidden','true');b.tabIndex=-1;b.dataset.target=id;if(exit&&nav.keyChar(glyph))b.setAttribute('aria-keyshortcuts',glyph);
  markers.push({el:b,id,u:pan.wrap(point.u,1),v:point.v});return b;
 }
 function cart(name,note,glyph,call,{action=false,key=''}={}){
  const b=btn('',call,'action'),items=make('span','action-copy');items.append(make('strong','',name),make('small','',note));
  b.append(make('span','symbol',glyph),items,make('span','verb',key||(action?'调查':'›')));return b;
 }
 function hint(a){return a.hint||({talk:'交谈',puzzle:'解谜',read:'近看物件',use:'调查',search:'搜寻'})[a.kind]||'查看';}
 function drawActions(n){
  const markersDOM=$('markers'),routes=$('routeActions'),hot=$('hotspotActions');markers=[];
  const tab=[],flatSlots={W:[.50,.50],A:[.23,.53],S:[.52,.72],D:[.77,.53]};
  for(const [i,e] of exits.entries()){
   const [fu,fv]=flatSlots[e._key]||[.70+(i%2)*.11,.61+(i%3)*.08];
   const u=Number.isFinite(e.u)?e.u:n.flat?fu:e.yaw/360;
   tab.push(marker(e.label||nameOfNode(e.to),e._key||'›',{u,v:e.v??(n.flat?fv:.56)},()=>travel(e),{exit:true,id:e._eid,blocked:e._blocked}));
  }
  const portrayed=acts.filter(a=>!a._blocked).sort((a,b)=>Number(Number.isFinite(b.u))-Number(Number.isFinite(a.u)));
  portrayed.slice(0,6).forEach((a,i)=>{
   const spots=[[-.15,.62],[.14,.64],[-.27,.54],[.26,.53],[-.10,.73],[.16,.72]],at=spots[i],base=(n.yaw??180)/360;
   const u=Number.isFinite(a.u)?a.u:(n.flat?.5:base)+at[0]*(n.flat?1:.57);
   tab.push(marker(a.label,'',{u,v:a.v??at[1]},()=>interact(a),{id:a.id}));
  });
  markersDOM.replaceChildren(...tab);
  routes.replaceChildren(...exits.map(e=>cart(e.label||nameOfNode(e.to),e._blocked?(asText(e.blocked)||'暂不能通行'):'走过去',e._key||(e._blocked?'鎖':'›'),()=>travel(e),{key:''})));
  hot.replaceChildren(...acts.map(a=>cart(a.label,hint(a),a.kind==='talk'?'言':a.kind==='puzzle'?'◇':'·',()=>interact(a),{action:true})));
  position();
 }
 function setHeading(y,save=false){
  currentLook=pan.wrap(y);if(save)eng.setYaw(currentLook);schedule();
 }
 function newLocation(n){
  roomId=n.id||$state().room;tilt=0;flatX=flatY=0;currentLook=Number.isFinite($state().yaw)?$state().yaw:n.yaw??180;
  game.style.setProperty('--flat-x','0px');game.style.setProperty('--flat-y','0px');
  activeArt=image(roomArt(n,$state()));game.dataset.room=roomId;game.classList.toggle('limited',!!n.flat);game.classList.toggle('indoor',!!n.indoor||!!n.flat);
  if(n.flat&&activeArt?.state==='ready'){still.src=activeArt.el.src;still.classList.remove('under');board.hidden=true}
  else if(!n.flat&&activeArt?.state==='ready')schedule();
  $('lookHint').textContent=n.flat?'点物件调查 · 选择路线':'鼠标右键 / 触屏拖动 · 左右键环视';
  $('turn').hidden=!!n.flat;
  rain.volume=(n.indoor||n.flat)? .27 : .54;
 }
 function badges(){
  const s=$state();game.dataset.seal=s.flags?.seal_3?'3':s.flags?.seal_2?'2':s.flags?.seal_1?'1':'0';
  $('vision').setAttribute('aria-pressed',String(s.vision));game.classList.toggle('spirit',!!s.vision);
  const itemCount=Object.keys(s.items||{}).filter(k=>s.items[k]>0).length;
  $('itemsBadge').textContent=String(itemCount);$('itemsBadge').hidden=!itemCount;
  const bits=[['阳火',s.yang],['心神',s.sanity],['体力',s.hp]].filter(a=>Number.isFinite(a[1]));
  const seals=[1,2,3].filter(i=>flags()[`seal_${i}`]).length;
  $('stats').replaceChildren(...bits.map(([name,val])=>make('span',val<25?'low':'',`${name} ${Math.round(val)}`)),make('span','seals',`封印 ${seals}/3`));
  $('sound').setAttribute('aria-pressed',String(!rain.paused));$('sound').setAttribute('aria-label',rain.paused?'打开环境音':'关闭环境音');
 }
 function render(force=false){
  const n=$room(),s=$state();if(!n){post('此处未读到地图资料。可重开游戏。');return}
  const changed=roomId!==(n.id||s.room);
  if(changed)newLocation(n);else{const art=image(roomArt(n,s));if(art!==activeArt){activeArt=art;schedule()}}
  sceneTitle.textContent=n.title||n.name||'灵佛镇';desc.textContent=n.desc||'';
  $('identitySub').textContent=s.vision?'靈視 · 子時':'靈佛鎮 · 子時';
  $('actName').textContent=n.chapter||`${cn[Math.max(0,Math.min(5,s.act??0))]}幕 · 夜行`;badges();
  arrange(n);
  const sig=[roomId,s.vision,...exits.map(e=>`${e._eid}:${e._blocked}`),...acts.map(a=>`${a.id}:${a._blocked}`)].join('|');
  if(force||changed||roomSignature!==sig){roomSignature=sig;drawActions(n)}
  $('saveStatus').textContent='本机进度自动保存';overlay?.update?.();
  if(s.ending&&!renderingEnding){const d=(eng.data.endings||{})[s.ending]||{title:s.ending};ending(d)}
  schedule();
 }
 function response(out,{show=false,action=null}={}){
  if(!out)return;
  if(out.message)post(out.message);
  render();
  if($state().ending)return;
  if(show&&out.dialog)openAction({...action,...out.dialog});
  else if(show&&!out.ok&&(out.message||action?.blocked))openMessage('此处还不能继续',out.message||action.blocked||action.hint);
 }
 let travelling=false;
 function walkCue(key){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
  const tone=(Math.random()*.20+.30).toFixed(2), lean=key==='a'?'-.55%':key==='d'?'.55%':'0%';
  game.style.setProperty('--walk-tatters',tone);game.style.setProperty('--walk-lean',lean);
  clearTimeout(stepTimer);game.classList.remove('walk-step');void game.offsetWidth;game.classList.add('walk-step');
  stepTimer=setTimeout(()=>game.classList.remove('walk-step'),455);return true;
 }
 function travel(e){
  if(!e?.to||travelling)return;
  if(e._blocked){response(eng.go(e.to),{show:true,action:e});return}
  const move=()=>{
   const out=eng.go(e.to);
   if(out?.ok){
    if(dialog.open)dialog.close();access.open=false;render(true);view.focus({preventScroll:true});
    if(!out.message)post('已到「'+($room()?.title||'下一处')+'」。');
   }
   response(out,{show:!out?.ok,action:e});travelling=false;
  };
  if(walkCue(e.key)){travelling=true;setTimeout(move,142)}else move();
 }
 function interact(a){
  if(!a)return;
  const out=eng.interact(a.id);
  response(out,{show:true,action:a});
  if(out?.ok&&!out.dialog&&!$state().ending&&(a.text||a.puzzle||a.choices))openAction(a);
 }
 function panel(kicker,title,fill){
  if(!dialog.open)focusBefore=document.activeElement;
  ++popupRevision;dialog.classList.remove('close-look');
  dialog.classList.toggle('cutscene',kicker==='明灯传 · 结局'||kicker==='序幕 · 零点末班车');
  $('panelKicker').textContent=kicker||'';$('panelTitle').textContent=title||'调查';body.replaceChildren();
  fill(body);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 }
 function openMessage(title,text){panel($room()?.title||'灵佛镇',title,parent=>{line(parent,text,'note');parent.append(btn('继续探索',()=>dialog.close()))})}
 function plate(parent,art,caption,onError){
  const url=prefix(art);if(!url)return;
  if(art&&typeof art==='object'&&Number.isFinite(art.cell)){
   const cols=art.cols||art.columns||3,rows=art.rows||3,i=Math.max(0,Math.floor(art.cell));
   const figure=make('figure','plate plate-atlas');const img=make('div','atlas-cell');img.style.backgroundImage=`url("${url}")`;img.style.backgroundSize=`${cols*100}% ${rows*100}%`;
   img.style.backgroundPosition=`${(i%cols)*100/Math.max(1,cols-1)}% ${Math.floor(i/cols)*100/Math.max(1,rows-1)}%`;
   figure.append(img);if(caption)figure.append(make('figcaption','',caption));parent.append(figure);return;
  }
  const img=make('img');img.alt=caption||'';img.loading='eager';img.decoding='async';
  const figure=make('figure','plate');figure.append(img);if(caption)figure.append(make('figcaption','',caption));
  img.addEventListener('error',()=>{figure.remove();if(parent.contains(body.firstElementChild)||dialog.open)onError?.()},{once:true});img.src=url;parent.append(figure);
 }
 function closeupFromScene(parent,a,title){
  const data=activeArt?.state==='ready'?activeArt:null;
  if(!data||a.kind==='talk'||a.kind==='ending')return;
  const n=$room(),point=markers.find(m=>m.id===a.id)||{u:a.u??heading()/360,v:a.v??.60};
  const shot=make('canvas','detail-shot'),sc=shot.getContext('2d',{alpha:false});if(!sc)return;
  shot.width=720;shot.height=420;shot.setAttribute('role','img');shot.setAttribute('aria-label',`${title} · 近看`);
  if(n.flat){
   const im=data.el,sw=im.naturalWidth,sh=im.naturalHeight,w=Math.min(sw*.55,sh*.67*12/7),h=w*7/12;
   const sx=Math.max(0,Math.min(sw-w,sw*point.u-w*.5)),sy=Math.max(0,Math.min(sh-h,sh*point.v-h*.5));
   sc.drawImage(im,sx,sy,w,h,0,0,720,420);
  }else{
   const viewShot=make('canvas');viewShot.width=1080;viewShot.height=630;
   if(!pan.paint(viewShot.getContext('2d',{alpha:false}),data.el,point.u*360,(point.v-.5)*163,1080,630))return;
   sc.drawImage(viewShot,180,105,720,420,0,0,720,420);
  }
  const panel=make('figure','plate');panel.append(shot,make('figcaption','','移近 · '+title));parent.append(panel);
 }
 function portrait(key,who){
  const alias={linxiaozhan:'lin',zhijing:'monk',sun:'shop',apothecary:'doctor'};
  const id=typeof key==='number'?key:portraitIds.indexOf(alias[key]||key);
  if(id<0||id>8)return make('div','portrait empty',(who||'灵')[0]);
  const p=make('div','portrait');p.setAttribute('aria-hidden','true');if(id!==0&&$state().vision)p.classList.add($state().flags?.seal_2?'deep-echo':'spirit-echo');p.style.backgroundPosition=`${(id%3)*50}% ${Math.floor(id/3)*50}%`;return p;
 }
 function valueText(obj){return asText($state().vision?(obj?.spirit||obj?.visionText||obj?.text):obj?.text)||asText(obj?.desc);}
 function dialogue(parent,a,text){
  const who=a.speaker||a.title||a.label;
  if(a.portrait===undefined){line(parent,text);return}
  const row=make('div','dialogue'),copy=make('div');copy.append(make('div','speaker',who));line(copy,text);
  if(a.portrait==='lin')row.append(portrait(a.portrait,who),copy);
  else {
   const images=make('div','conversation-cast');
   const lead=portrait('lin','林小盏'),npc=portrait(a.portrait,who);
   lead.classList.add('listening');npc.classList.add('speaking');
   images.append(lead,npc);row.classList.add('double-cast');row.append(images,copy);
  }
  parent.append(row);
 }
 function openAction(a,extra=''){
  if(!a)return;overlay?.observe?.(a);
  const title=a.title||a.label||(a.kind==='talk'?'交谈':'查看近处');
  panel(a.id==='prologue'?'序幕 · 零点末班车':a.kind==='talk'?'灵佛镇 · 交谈':a.puzzle?'证物 · 查验':$room()?.title||'灵佛镇',title,parent=>{
   const artwork=a.art||(a.id==='prologue'?'close-early.webp':'');
   const rev=popupRevision,crop=()=>{if(dialog.open&&rev===popupRevision)closeupFromScene(parent,a,title)};
   if(artwork)plate(parent,artwork,title,crop);else closeupFromScene(parent,a,title);
   dialogue(parent,a,extra||valueText(a));
   window.LingfoRitual?.decorate?.(parent,a);
   if(a.puzzle)puzzle(parent,a);
   if(a.choices?.length){
    const list=make('div','choices');
    a.choices.forEach((c,i)=>{
     const b=btn(c.label||`选项 ${i+1}`,()=>{
      const out=eng.choose(a.id,i);if(out?.message)post(out.message);render();if($state().ending)return;
      if(!out?.ok){post(out?.message||'这件事还不能问。');return}
      if(out.dialog?.puzzle||out.dialog?.choices)openAction({...a,...out.dialog});
      else openAction({...a,choices:a.choices},asText(out.dialog?.text)||asText(c.text)||asText(out.message));
     },'answer');
     const token=c.once===true?`${a.id}#${i}`:typeof c.once==='string'?c.once:null;
     b.disabled=!eng.allow(c.need||[])||!!(token&&$state().seen?.[token]);list.append(b);
    });parent.append(list);
   }
   parent.append(btn(a.puzzle?'暂不解谜':'收起',()=>dialog.close(),'mini secondary'));
  });
  dialog.classList.toggle('close-look',a.kind!=='talk'&&a.kind!=='ending');
 }
 function puzzle(parent,a){
  const q=a.puzzle,options=(q.options||[]).map(o=>typeof o==='string'?{id:o,label:o}:o),count=Math.max(1,Math.min(16,q.slots||q.count||(Array.isArray(q.answer)?q.answer.length:1)||1));
  const text=make('div','group-label',{sequence:'依次排列',select:count===1?'选择一项':'选择对应项目',lamp:'用灯查找痕迹',rotate:'调整各个位置'}[q.mode]||'核对线索');
  const feedback=make('p','puzzle-error');feedback.setAttribute('role','status');
  const buttonsRow=make('div','answers'),selection=make('div','puzzle-seq');
  let selected=[],wheels=Array.from({length:count},()=>0),revealed=new Set(),lampBoard=null,zoneEls=[];
  const idFor=o=>typeof o.id==='number'||typeof o.id==='string'?o.id:String(o.label);
  function toggle(o){
   const id=idFor(o),i=selected.findIndex(i=>i===id);
   if(q.mode==='sequence'){
    if(selected.length>=count)return;
    selected=[...selected,id];
   }else if(i>=0)selected=selected.filter(x=>x!==id);
   else if(count===1)selected=[id];
   else if(selected.length<count)selected=[...selected,id];
   drawSelection();
  }
  function drawSelection(){
   const values=q.mode==='rotate'?wheels.map(i=>options[i]).filter(Boolean):selected.map(id=>options.find(o=>idFor(o)===id)).filter(Boolean);
   selection.replaceChildren(...(values.length?values.map(o=>make('span','',o.label)):[make('small','',`已放入 0 / ${count}`)]));
   for(const b of buttonsRow.querySelectorAll('[data-choice]'))b.setAttribute('aria-pressed',String(selected.some(id=>String(id)===b.dataset.choice)));
   if(lampBoard)zoneEls.forEach(({el,o})=>el.setAttribute('aria-pressed',String(selected.includes(idFor(o)))));
  }
  function drawWheels(){
   buttonsRow.replaceChildren(...wheels.map((k,i)=>btn(`位置 ${i+1} · ${options[k]?.label||'—'} ↻`,()=>{
    if(!options.length)return;wheels[i]=(wheels[i]+1)%options.length;drawWheels();drawSelection();
   },'pick')));
  }
  function lamp(){
   lampBoard=make('div','lamp-board');lampBoard.setAttribute('aria-label','拖动油灯勘察暗处');
   const scatter=[[.22,.27],[.76,.25],[.39,.63],[.73,.73],[.15,.76],[.51,.36],[.55,.80],[.88,.55]];
   zoneEls=options.map((o,i)=>{
    const [x,y]=({left:[.22,.54],center:[.50,.48],right:[.78,.56]})[o.id]||scatter[i%scatter.length];const el=btn(o.label,()=>toggle(o),'lamp-spot');el.hidden=true;el.style.left=`${x*100}%`;el.style.top=`${y*100}%`;lampBoard.append(el);return {el,o,x,y};
   });
   function sweep(x,y){
    lampBoard.style.setProperty('--lx',`${x*100}%`);lampBoard.style.setProperty('--ly',`${y*100}%`);
    zoneEls.forEach(({el,o,x:sx,y:sy})=>{if(Math.hypot(x-sx,y-sy)<.21){revealed.add(idFor(o));el.hidden=false}});drawSelection();
   }
   let pid=null;
   const aim=e=>{const r=lampBoard.getBoundingClientRect();sweep(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)))};
   lampBoard.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;pid=e.pointerId;lampBoard.setPointerCapture(pid);aim(e)});
   lampBoard.addEventListener('pointermove',e=>{if(pid===e.pointerId||e.pointerType==='mouse'&&pid===null)aim(e)});
   for(const type of ['pointerup','pointercancel','lostpointercapture'])lampBoard.addEventListener(type,()=>{pid=null});
   const scan=btn('移灯查看下一处',()=>{const next=zoneEls.find(z=>!revealed.has(idFor(z.o)))||zoneEls[0];if(next)sweep(next.x,next.y)},'mini secondary');
   buttonsRow.append(scan);parent.append(lampBoard);
  }
  parent.append(text);
  if(options.length===0){line(parent,'这里的图样尚未读到。你可以返回探索。','caption');return}
  if(q.mode==='rotate')drawWheels();
  else if(q.mode==='lamp')lamp();
  else options.forEach(o=>{const b=btn(o.label,()=>toggle(o),'pick');b.dataset.choice=String(idFor(o));buttonsRow.append(b)});
  parent.append(buttonsRow,selection,feedback);
  parent.append(btn('核对',()=>{
   const guess=q.mode==='rotate'?wheels.map(i=>idFor(options[i])):selected.slice();
   if(guess.length!==count){feedback.textContent=`还没放齐：需要 ${count} 项。`;return}
   const out=eng.answer(a.id,guess);if(out?.message)post(out.message);render();
   if($state().ending)return;
   if(out?.ok){
    const rev=popupRevision;
    const done=()=>{if(!dialog.open||rev!==popupRevision)return;if(out.dialog)openAction({...out.dialog,settled:true});else openMessage('查验完成',out.message||valueText(out.dialog)||'手记里添了一行。')};
    if(window.LingfoRitual?.finish)window.LingfoRitual.finish(parent,a,done);else done();
   }else feedback.textContent=out?.message||'这些痕迹还对不上。再看看手记。';
  }),btn('重来',()=>{selected=[];wheels=Array.from({length:count},()=>0);feedback.textContent='';if(q.mode==='rotate')drawWheels();drawSelection()},'mini secondary'));
  drawSelection();
 }
 function nameOfNode(id){const n=eng.data.nodes?.[id];return n?.title||n?.name||id||'未知地点'}
 function nameOfItem(id){const n=eng.data.items?.[id];return typeof n==='string'?n:n?.label||n?.title||n?.name||id}
 function itemDetails(id){const n=eng.data.items?.[id];return typeof n==='object'&&n?n:{}}
 function journal(){
  panel('林小盏 · 雨夜记事','手记',parent=>{
   const memories=Object.entries($state().memories||{});
   if(!memories.length)line(parent,'纸页暂时空着。到各处调查，留下的线索会记在这里。');
   const list=make('div','entries');
   for(const [id,m] of memories){const title=m?.title||m?.label||id,b=btn(title,()=>panel('手记 · 一页记事',title,p=>{plate(p,m?.art,title);line(p,typeof m==='string'?m:m?.text,'note');p.append(btn('返回手记',journal,'mini secondary'))}),'row-button');list.append(b)}
   parent.append(list);
   const visited=Object.keys($state().visited||{}).filter(k=>$state().visited[k]);
   if(visited.length)line(parent,`已走过：${visited.map(nameOfNode).join('、')}`,'caption');
   const old=Object.entries(eng.codex?.memories||{}).filter(([id])=>!$state().memories?.[id]);
   const endings=Object.keys(eng.codex?.endings||{}).filter(k=>eng.codex.endings[k]);
   if(old.length||endings.length){
    parent.append(make('div','group-label','历次烟火志'));
    if(old.length)line(parent,`过去收录 ${old.length} 条，不计入本周目的条件。`,'caption');
    for(const [id,m] of old){const title=m?.title||id;parent.append(btn(title,()=>panel('历次烟火志',title,p=>{line(p,m?.text,'note');p.append(btn('返回手记',journal,'mini secondary'))}),'row-button'))}
    if(endings.length)line(parent,`已见结局：${endings.map(k=>eng.data.endings?.[k]?.title||k).join('、')}`,'caption');
   }
  });
 }
 function inventory(){
  panel('林小盏 · 随身之物','行囊',parent=>{
   const s=$state(),items=Object.entries(s.items||{}).filter(([,n])=>n>0);
   if(!items.length)line(parent,'行囊里没什么。镇上可能留着能用的东西。');
   if(s.equipped)line(parent,`手上：${nameOfItem(s.equipped)}`,'caption');
   const stack=make('div','entries');
   for(const [id,count] of items){
    const b=btn('',()=>{const it=itemDetails(id);panel('行囊 · 物件',nameOfItem(id),p=>{
     plate(p,it.art,nameOfItem(id));line(p,it.desc||it.text||'可以在对应场所尝试使用。','note');
     if(eng.isConsumable?.(id))p.append(btn('使用补给',()=>{const res=eng.consume(id);response(res);if(res?.ok)inventory();else line(p,res?.message||'现在无法使用。','caption')}));
     else if(['item_oil_lamp','item_bronze_ruler','item_red_umbrella','item_cat_bell'].includes(id))p.append(btn('装备',()=>{const res=eng.equip(id);response(res);if(res?.ok)inventory();else line(p,res?.message||'现在无法装备。','caption')}));
     p.append(btn('返回行囊',inventory,'mini secondary'));
    })},'row-button');b.append(make('strong','',`${nameOfItem(id)}${count>1?` × ${count}`:''}`));if(s.equipped===id)b.append(make('small','','已装备'));stack.append(b);
   }
   parent.append(stack);
  });
 }
 function mapView(){
  const n=$room();panel(`${n?.title||'灵佛镇'} · 相邻可达处`,'城镇舆图',parent=>{
   line(parent,'舆图只标方向，不会把你瞬移过去。沿路转身、走动，才能看见下一个场景。','caption');
   const links=make('div','entries');
   for(const e of exits){const b=btn('',()=>travel(e),'row-button');b.append(make('strong','',e.label||nameOfNode(e.to)),make('small','',e._blocked?(asText(e.blocked)||'暂不可通行'):'从这里步行前往'));links.append(b)}
   parent.append(links);
   const all=make('div','column-list'),seen=$state().visited||{};
   Object.entries(eng.data.nodes||{}).filter(([id])=>seen[id]).forEach(([id,item])=>{const card=make('div','tile');card.append(make('b','',item.title||item.name||id),make('small','',id===$state().room?'当前位置':'已到访'));all.append(card)});
   if(all.childNodes.length){parent.append(make('div','group-label','走过的地点'),all)}
  });
 }
 function requestReset(){
  panel('仅影响此浏览器','抹去当前进度？',p=>{line(p,'这会从灵佛镇入口重新开始，清空这版游戏进度。');p.append(btn('保留当前进度',()=>dialog.close(),'mini secondary'),btn('重新入镇',()=>{
   eng.restart();renderingEnding=false;roomId='';roomSignature='';if(dialog.open)dialog.close();render(true);post('又下雨了。你可以先选一条路走。');
  }))});
 }
 function ending(a){
  renderingEnding=true;const title=a.title||a.label||a.name||'灯尽';
  panel('明灯传 · 结局',title,p=>{plate(p,a.art,title);line(p,a.text||a.desc||'雨停以前，灯还亮着。','result');p.append(btn('合上这一页',()=>dialog.close()),btn('重新入镇…',requestReset,'mini secondary'))});
 }
 function help(){
  panel('灵佛镇 · 夜行须知','怎么走、怎么看',p=>{
   line(p,'电脑按住鼠标右键拖动查看，左右键也可转头。按一次 W / A / S / D，便踏向场景里同一字签的出口；看向别处不会改变出路。左键点击字签走路，点击雾圈近看。');
   line(p,'手机拖动画面转身，点字签走路，点雾圈调查。没看到想找的出口或物件？展开右下角场景索引。近看和交谈时不会误走进下一间。');
   line(p,'M 舆图 · I 行囊 · J 手记 · V 灵视 · C 呼唤玄猫');
   p.append(btn('回到雨夜',()=>dialog.close()),btn('重新入镇…',requestReset,'mini secondary'));
  });
 }
 async function sound(on=!$state().sound){
  if(closingSound)return;
  if(!on){rain.pause();eng.setSound(false);badges();return}
  closingSound=true;
  try{await rain.play();eng.setSound(true)}catch{eng.setSound(false);post('环境音暂不可播放。')}
  closingSound=false;badges();
 }
 game.addEventListener('pointerdown',e=>{if($state().sound&&rain.paused&&!e.target.closest('#sound'))void sound(true)},{once:true});
 const mode=()=>eng.toggleVision();
 $('vision').onclick=()=>response(mode());$('sound').onclick=()=>void sound(rain.paused);$('cat').onclick=()=>response(eng.cat(),{show:true});
 overlay=window.LingfoOverlay?.mount?.({eng,open:panel,body,post,render,artUrl:prefix,document,openInventory:inventory,inDialog:()=>dialog.open});
 if(overlay)game.classList.add('has-overlay');
 $('map').onclick=()=>overlay?.map?overlay.map():mapView();$('inventory').onclick=()=>overlay?.inventory?overlay.inventory():inventory();
 $('journal').onclick=journal;$('help').onclick=help;access.addEventListener('toggle',schedule);
 $('close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});else view.focus({preventScroll:true})});
 $('lookLeft').onclick=()=>setHeading(heading()-17,true);$('lookRight').onclick=()=>setHeading(heading()+17,true);
 $('lookCenter').onclick=()=>{tilt=0;setHeading($room().yaw??180,true)};
 window.addEventListener('resize',schedule);
 view.addEventListener('contextmenu',e=>e.preventDefault());
 view.addEventListener('pointerdown',e=>{
  if(document.hidden||dialog.open||drag||!nav.gesture(e)||(e.pointerType!=='mouse'&&e.target.closest('button')))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:heading(),tilt,fx:flatX,fy:flatY};
  view.classList.add('dragging');view.setPointerCapture(e.pointerId);e.preventDefault();
 });
 view.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if($room()?.flat){
   const ox=view.clientWidth*.028,oy=view.clientHeight*.026;
   flatX=Math.max(-ox,Math.min(ox,drag.fx+dx*.31));flatY=Math.max(-oy,Math.min(oy,drag.fy+dy*.25));
   game.style.setProperty('--flat-x',`${flatX}px`);game.style.setProperty('--flat-y',`${flatY}px`);position();
  }else{
   tilt=pan.pitch(drag.tilt,dy,view.clientHeight);setHeading(pan.turn(drag.yaw,dx,view.clientWidth));
  }
 });
 function release(e){if(!drag||drag.id!==e.pointerId)return;drag=null;view.classList.remove('dragging');if(!$room()?.flat){eng.setYaw(heading());schedule()}}
 for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,release);
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target?.isContentEditable)return;
  if(dialog.open)return;
  if(!e.repeat&&overlay?.key?.(e))return;
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
   if(!$room()?.flat){e.preventDefault();setHeading(heading()+(e.code==='ArrowLeft'?-17:17),true)}return;
  }
  if(e.repeat)return;
  if(nav.keyChar(e.code)){
   e.preventDefault();const key=nav.keyChar(e.key)||nav.keyChar(e.code),exit=nav.routeForKey(exits,key);
   if(exit)travel(exit);else post(`这里没有 ${key} 对应的出口。`);
  }else if(e.code==='KeyV')response(mode());else if(e.code==='KeyJ')journal();else if(e.code==='KeyI')inventory();
  else if(e.code==='KeyM')mapView();else if(e.code==='KeyC')response(eng.cat(),{show:true});
  else if(e.code==='Escape'&&access.open)access.open=false;
 });
 let lastTick=performance.now();
 setInterval(()=>{
  const now=performance.now(),delta=Math.min(2.5,(now-lastTick)/1000);lastTick=now;
  if(document.hidden||dialog.open||$state().ending)return;
  const oldVision=$state().vision,out=eng.tick(delta);if(out?.dialog||out?.message||$state().ending)response(out,{show:true});else if(oldVision!==$state().vision)render();else badges();
 },1500);
 render(true);
 if(!$state().ending&&!$state().shownIntro){game.classList.add('opening');post('雨夜入镇。点字签前往，或直接按标记对应的方向键。');eng.markIntro?.()}
 else if(!$state().ending)post('雨还没停。碰到雾圈可近看，右下角也能打开索引。');
})();
