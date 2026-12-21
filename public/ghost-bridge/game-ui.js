(function(){
 'use strict';
 const eng=window.LingfoGame,pan=window.LingfoPanorama,nav=window.LingfoNav;
 const $=id=>document.getElementById(id),game=$('game'),view=$('view'),board=$('panorama'),still=$('sceneArt');
 const ctx=board.getContext('2d',{alpha:false}),dialog=$('panel'),body=$('panelBody'),rain=$('rain'),access=$('sceneAccess');
 const sceneTitle=$('placeName'),desc=$('placeDesc'),status=$('status');
 if(!eng){status.textContent='没有读到游戏资料。请重新载入完整版本。';return}
 const $state=()=>eng.state,$room=()=>eng.room();
 const fgLight=window.LingfoForegroundLight?.mount(document,game);
 const workshop=window.LingfoWorkshop,workshopView=window.LingfoWorkshopView,guide=window.LingfoTownGuide,rough=window.LingfoRoughCG,npcs=window.LingfoNpcStage;
 let filmPlayer=null,filmExit=null,brideScore=false;
 const score=window.LingfoSceneScore?.create(document);
 function updateScore(){
  score?.update({room:$state().room,enabled:$state().sound&&!rain.paused,
   quiet:!!filmPlayer||!!$state().ending||document.hidden,duck:dialog.open,bride:brideScore});
 }
 const flags=()=>$state().flags||{};
 const cn=['序','壹','贰','叁','肆','伍'];
 const portraitIds=['lin','zhao','geng','doctor','shop','shen','jiang','monk','bride'];
 const imageCache=new Map(),safeFile=/^(?:\.\/)?[a-zA-Z0-9_\-/]+\.(?:webp|avif|png|jpg|jpeg|svg)$/i;
 let markers=[],exits=[],acts=[],roomId='',drag=null,tilt=0,flatX=0,flatY=0,frame=0,currentLook=0,roomSignature='',renderingEnding=false,focusBefore=null,fallback=false,overlay=null;
 const clues=window.LingfoClueStyle;
 let clueAnchor=null;
 function placeClue(){
  if(dialog.open&&dialog.dataset.clue==='sight')clues.place(dialog,markers.find(m=>m.id===clueAnchor)?.el);
 }
 let toastTimer=0,stepTimer=0,popupRevision=0;
 let paintedPitch,paintWidth,paintHeight,arrivalTimeout;
 let zoom=1,zoomAim=1,zoomStart=1,zoomTime=0;
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 let activeArt=null,closingSound=false;
 const roomArt=(n,s)=>{
  if((s.vision||n.id==='hall'&&s.flags?.hall_wake)&&n.spiritArt)return prefix(n.spiritArt);
  return prefix(n.art);
 };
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
  if(imageCache.has(path)){
   const rec=imageCache.get(path);imageCache.delete(path);imageCache.set(path,rec);return rec;
  }
  // Retain a few recent rooms. The two small shop layers share this budget.
  if(imageCache.size>=6)imageCache.delete(imageCache.keys().next().value);
  if(!imageCache.has(path)){
   const el=new Image();el.decoding='async';const rec={el,state:'loading'};imageCache.set(path,rec);
   el.onload=()=>{rec.state='ready';if(activeArt===rec||path==='./art/pano-bridge.webp'||path.startsWith('./art/shop-tile-')&&$room()?.id==='shop_gate'||path===prefix($room()?.art))schedule()};
   el.onerror=()=>{rec.state='failed';if(activeArt===rec||path===prefix($room()?.art))schedule()};el.src=path;
  }
  return imageCache.get(path);
 }
 function post(message){
  if(!asText(message))return;
  status.classList.remove('inner-voice');game.classList.remove('at-thinking');
  status.textContent=asText(message);status.classList.add('live');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>status.classList.remove('live'),5700);
 }
 function inner(message){
  post(message);status.classList.add('inner-voice');game.classList.add('at-thinking');
 }
 const camera=()=>($room()?.camera||($room()?.flat?'fixed':'street'));
 function heading(){return guide?guide.saveYaw($room()?.id,currentLook):pan.wrap(currentLook)}
 function bandFrame(n,w,h,rec=activeArt){
  return guide.frame(n.id,w,h,rec?.el.naturalWidth||1774,rec?.el.naturalHeight||887,zoom,heading());
 }

 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()})}
 // At the river corner the two sides of the original panorama describe
 // different surfaces. Project a timber post onto the join, with a narrow
 // cross-fade on the wet pavement below. Both ends sample the *same* post.
 const corners=new WeakMap();
 function cornerLayers(im){
  if(corners.has(im))return corners.get(im);
  const sw=im.naturalWidth,sh=im.naturalHeight,half=68;
  const el=make('canvas');el.width=2*half;el.height=sh;
  const c=el.getContext('2d');if(!c)return [];
  function gradient(a,b,stops){
   const g=c.createLinearGradient(a,0,b,0);
   for(const [i,color] of stops)g.addColorStop(i,color);
   return g;
  }
  c.save();c.translate(half,0);c.scale(-1,1);
  c.drawImage(im,0,0,half,sh,0,0,half,sh);
  c.drawImage(im,sw-half,0,half,sh,-half,0,half,sh);
  c.restore();
  c.globalCompositeOperation='destination-in';
  c.fillStyle=gradient(0,2*half,[[0,'#0000'],[.5,'#0008'],[1,'#0000']]);
  c.fillRect(0,0,2*half,sh);c.globalCompositeOperation='source-over';
  // Repeat the shop's carved column at the corner, including its stone foot.
  c.fillStyle=gradient(0,136,[[0,'#05060500'],[.25,'#050605aa'],[.69,'#050605cc'],[1,'#05060500']]);
  c.fillRect(0,0,136,704);
  c.save();c.beginPath();c.moveTo(35,0);c.lineTo(99,0);c.lineTo(99,642);
  c.lineTo(110,644);c.lineTo(108,702);c.lineTo(27,704);c.lineTo(25,646);c.lineTo(35,642);c.closePath();c.clip();
  c.drawImage(im,1210,0,103,712,24,0,90,712);
  c.fillStyle=gradient(28,110,[[0,'#161414'],[.17,'#76644927'],[.48,'#12141438'],[.8,'#030302b0'],[1,'#050603']]);
  c.fillRect(0,0,136,712);c.restore();
  const layers=[0,sw].map(center=>({el,left:center-half,right:center+half,top:0,bottom:sh}));
  // Faded paper soles on the sill. The same coordinates drive the close-up.
  const marks=make('canvas');marks.width=720;marks.height=456;
  const ink=marks.getContext('2d');
  for(const [x,y,r,alpha] of [[150,43,-9,.28],[205,108,6,.43],[132,197,-8,.52],[194,315,10,.51],[470,74,174,.56],[529,150,187,.43],[449,246,171,.32],[482,387,184,.21]]){
   ink.save();ink.translate(x,y);ink.rotate(r*Math.PI/180);ink.scale(1,.55+y/800);
   ink.globalAlpha=alpha;ink.fillStyle='#d6ba86';
   ink.fill(new Path2D('M-15 -24Q-17 -43 -2 -46Q19 -44 16 -21L10 3L-10 6ZM-10 12L10 9L12 31Q0 43 -11 33Z'));
   ink.strokeStyle='#473122';ink.lineWidth=2;ink.beginPath();
   for(let i=-27;i<=28;i+=7){ink.moveTo(-10,i);ink.lineTo(10,i-4)}
   ink.stroke();ink.restore();
  }
  layers.push({el:marks,left:810,right:990,top:582,bottom:696});
  corners.set(im,layers);return layers;
 }
 function shopLayers(w,level,yaw){
  if($room()?.id!=='shop_gate'||activeArt?.state!=='ready')return [];
  const layers=camera()==='street'?cornerLayers(activeArt.el).filter(x=>x.top>0?Math.abs(pan.delta(yaw,180))<66:Math.abs(pan.delta(yaw,0))<57):[];
  if(camera()==='street'&&Math.abs(pan.delta(yaw,180))>104)return layers;
  const add=(tag,left,top,right,bottom)=>{
   const record=image('./art/shop-tile-'+tag+'.webp');
   if(record.state==='ready')layers.push({tag,el:record.el,left,top,right,bottom});
  };
  add('field',592,247,1182,641);
  if(level>=1.18&&(camera()==='band'||Math.abs(pan.delta(yaw,180))<72)&&
     pan.detailAllowed(w,matchMedia('(pointer: coarse)').matches,navigator.deviceMemory,navigator.connection?.saveData)){
   add('effigies',744,340,1050,544);
  }
  layers.sort((a,b)=>Number(!a.tag)-Number(!b.tag));
  return layers;
 }
 function paint(){
  const n=$room(),w=view.clientWidth,h=view.clientHeight;if(!n||!w||!h||!window.LingfoBoot?.active)return;
  const cam=camera(),layers=shopLayers(w,Math.max(zoomAim,zoom),heading());
  const tileBox=$('bandTiles');
  const requested=activeArt;
  if(tileBox&&cam!=='band')tileBox.replaceChildren();
  view.dataset.detail=layers.filter(l=>l.tag).at(-1)?.tag||'original';
  const base=prefix(n.art),original=requested?.state==='failed'?image(base):null;
  const rec=original?.state==='ready'?original:requested;
  // Time-based so a slow canvas never makes the controls lag for seconds.
  if(zoom!==zoomAim){
   const t=reduced()?1:Math.min(1,(performance.now()-zoomTime)/235);
   zoom=t===1?zoomAim:zoomStart+(zoomAim-zoomStart)*(1-(1-t)**3);
   if(t<1)schedule();
  }
  const zLabel=Number(zoomAim.toFixed(2))+'×';
  game.classList.toggle('examining',zoomAim>1.08);
  if(n.flat){
   const x=w*(.028+(zoom-1)*.33),y=h*(.026+(zoom-1)*.33);
   flatX=Math.max(-x,Math.min(x,flatX));flatY=Math.max(-y,Math.min(y,flatY));
   game.style.setProperty('--flat-x',flatX+'px');game.style.setProperty('--flat-y',flatY+'px');
  }
  $('zoomReset').textContent=zLabel;$('zoomOut').disabled=zoomAim<=1;$('zoomIn').disabled=zoomAim>=2.35;
  view.dataset.zoom=zoom.toFixed(2);game.style.setProperty('--zoom-flat',zoom.toFixed(4));fallback=false;game.classList.toggle('loading-view',rec?.state==='loading');
  if(cam==='band'&&rec?.state==='ready'){
   const f=bandFrame(n,w,h,rec);
   for(const [key,val] of Object.entries({left:f.x,top:f.y,width:f.width,height:f.height}))game.style.setProperty('--band-'+key,val+'px');
   if(still.getAttribute('src')!==rec.el.getAttribute('src'))still.src=rec.el.src;
   if(tileBox){
    const active=new Set();
    for(const l of layers.filter(l=>l.tag)){
     active.add(l.tag);
     let tile=tileBox.querySelector('[data-detail="'+l.tag+'"]');
     if(!tile){tile=make('img');tile.alt='';tile.dataset.detail=l.tag;tile.src=l.el.src;tileBox.append(tile);}
     const sw=rec.el.naturalWidth,sh=rec.el.naturalHeight;
     tile.style.left=(f.x+f.width*l.left/sw)+'px';tile.style.top=(f.y+f.height*l.top/sh)+'px';
     tile.style.width=(f.width*(l.right-l.left)/sw)+'px';tile.style.height=(f.height*(l.bottom-l.top)/sh)+'px';
    }
    for(const tile of tileBox.children)if(!active.has(tile.dataset.detail))tile.remove();
   }
   still.classList.remove('under');board.hidden=true;
  }else if(cam==='street'&&ctx&&rec?.state!=='loading'){
   const standard=base!==roomArt(n,$state())?image(base):null;
   const substitute=rec?.state==='ready'?rec:standard?.state==='ready'?standard:image('./art/pano-bridge.webp');
   if(substitute?.state==='ready'){
    const moving=!!drag||settling||zoom!==zoomAim;
    const maxPixels=moving?1900000:8300000;
    const scale=Math.min(devicePixelRatio||1,moving?1.35:2,Math.sqrt(maxPixels/(w*h)));
    const cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));
    if(board.width!==cw||board.height!==ch){board.width=cw;board.height=ch}
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality=moving?'low':'high';
    pan.paint(ctx,substitute.el,heading(),tilt,cw,ch,zoom,substitute===activeArt?layers:[]);board.hidden=false;still.classList.add('under');
    fallback=substitute!==rec;
   }
  }else if(n.flat&&rec?.state==='ready'){
   if(still.getAttribute('src')!==rec.el.getAttribute('src'))still.src=rec.el.src;
   still.classList.remove('under');board.hidden=true;
  }else if(cam!=='street'&&(rec?.state==='failed'||!rec)){
   const sub=image('./art/pano-bridge.webp');
   if(sub?.state==='ready'){still.src=sub.el.src;still.classList.remove('under');board.hidden=true;fallback=true}
  }
  if(fallback)game.classList.add('fallback');else game.classList.remove('fallback');
  $('turn').hidden=n.flat;$('lookCenter').textContent=cam==='band'?Math.round(heading()-90)+'°':n.flat?'视野':`${Math.round(pan.wrap(heading()-(n.yaw??180)))%360}°`;
  $('lookCenter').title=cam==='band'?'重置视角 · 180° 有限环视':'重置视角 · 360° 十字路口环视';
  view.dataset.yaw=heading().toFixed(1);
  if(rec?.state==='ready')fgLight?.sync({source:rec.el,w,h,imageFrame:cam==='band'?bandFrame(n,w,h,rec):null,flat:cam!=='street',heading:heading(),tilt,zoom,pan,flatX,flatY,n,vision:!!$state().vision});
  paintedPitch=tilt;paintWidth=w;paintHeight=h;
  position(w,h);
 }
 // Keyboard and clicks share the live, projected marker. The authored key
 // alone is never sufficient. Sample the printed letter as well as its edges.
 function readable(b){
  if(!b?.isConnected||b.getAttribute('aria-hidden')!=='false'||dialog.open||access.open||travelling||
     game.matches('.walk-step,.loading-view,.holding-map')||activeArt?.state!=='ready'||
     view.dataset.yaw!==heading().toFixed(1)||paintedPitch!==tilt||
     view.clientWidth!==paintWidth||view.clientHeight!==paintHeight)return false;
  const r=b.getBoundingClientRect();
  if(r.width<24||r.height<24||r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)return false;
  const x=r.x+r.width/2,y=r.y+r.height/2;
  if(b.checkVisibility&&!b.checkVisibility({opacityProperty:true,visibilityProperty:true}))return false;
  return [[0,0],[-9,-9],[9,9],[9,-9],[-9,9]].every(([dx,dy])=>b.contains(document.elementFromPoint(x+dx,y+dy)));
 }
 function canTravel(marker){
  return !!marker?.route&&allowed(marker.route)&&readable(marker.el);
 }
 function light(){
  for(const m of markers)if(m.route)m.el.classList.toggle('is-lit',canTravel(m));
  for(const b of $('nearbyGuide')?.querySelectorAll('[data-head]')||[]){
   const mark=markers.find(m=>m.route?._eid===b.dataset.head);
   b.dataset.lit=String(!!mark?.el.classList.contains('is-lit'));
  }

 }
 function face(e){
  stopLook();access.open=false;
  const m=markers.find(m=>m.route?._eid===e._eid);
  if(!m){if(!allowed(e))post(e.blocked);return}
  flatX=flatY=0;zoom=zoomAim=1;
  if(camera()==='band'){setHeading(180+(m.u-.5)*180,true);}
  else if(!$room().flat){
   tilt=Math.min(42,Math.max(-42,(m.v-.5)*180));
   setHeading(m.u*360,true);
  }
  schedule();view.focus({preventScroll:true});
  post(allowed(e)?'已对准「'+e.label+'」。点击字签或按 '+e._key+' 前往。':e.blocked||'这条路暂时不通。');
 }
 function position(w=view.clientWidth,h=view.clientHeight){
  const n=$room();if(!n||!w||!h)return;
  const occupied=[],actorRects=[];
  const block=h-(w<=650?126:h<=480?68:90);
  // Preserve object anchors. Place fixed-room route signs around the
  // visible investigation points before measuring occlusion.
  const local=camera()!=='street';
  const cover=local?[$('nearbyGuide'),$('turn'),$('heroReaction'),game.querySelector('.zoom-control')].filter(el=>el&&!el.hidden&&el.offsetWidth>0).map(el=>el.getBoundingClientRect()):[];
  const viewRect=local?view.getBoundingClientRect():null;
  const ordered=local?[...markers.filter(m=>!m.route&&!m.storyEcho),...markers.filter(m=>m.storyEcho),...markers.filter(m=>m.route)]:markers;
  // Project the authored attachment and NPC hit target through the same camera.
  const f=camera()==='band'?bandFrame(n,w,h):n.flat?(()=>{
   const iw=activeArt?.el.naturalWidth||1600,ih=activeArt?.el.naturalHeight||900,k=zoom*Math.max(w*1.06/iw,h*1.06/ih);
   return {x:(w-iw*k)*.5+flatX,y:(h-ih*k)*.5+flatY,width:iw*k,height:ih*k}
  })():null;
  const project=(u,v)=>f?{x:f.x+f.width*u,y:f.y+f.height*v}:pan.point(u,v,heading(),tilt,w,h,zoom);
  for(const m of ordered){
   let p=project(m.u,m.v);
   if(m.world){
    const {style,stage}=m.world,base=project(style.u??m.u,style.v??m.v);
    const height=Math.min(h*.57,Math.max(Math.min(h*.245,142),style.h*(f?.height??h*zoom))),width=height*style.w;
    const visible=!!base&&base.x+width/2>0&&base.x-width/2<w&&base.y>h*.13&&base.y-height<block&&base.y<h*1.18;
    stage.hidden=!visible;
    if(visible){
     for(const [name,value] of Object.entries({x:base.x,y:base.y,h:height,w:width}))stage.style.setProperty('--actor-'+name,value.toFixed(2)+'px');
     const onScreen=Math.min(w,base.x+width/2)-Math.max(0,base.x-width/2);
     p=onScreen>=32?{x:Math.min(w-34,Math.max(34,base.x)),y:Math.min(block-1,Math.max(h*.24+2,base.y-height*.29))}:null;
     if(local)actorRects.push({left:base.x-width*.32,right:base.x+width*.32,top:base.y-height,bottom:base.y});
    }else p=null;
   }
   const b=m.el,foot=b.offsetWidth*.5+9;
   if(local&&m.storyEcho&&p&&p.x>=foot&&p.x<=w-foot&&p.y>=h*.24&&p.y<=block){
    // Optional story objects never cover an existing puzzle, NPC, or HUD.
    const offsets=[[0,0],[0,48],[0,-48],[-54,0],[54,0],[-72,50],[72,50],[-72,-50],[72,-50],[-110,0],[110,0]];
    p=offsets.map(([dx,dy])=>({x:p.x+dx,y:p.y+dy})).find(({x,y})=>x>=foot&&x<=w-foot&&y>=h*.24&&y<=block&&
     !occupied.some(o=>Math.abs(o.x-x)<48&&Math.abs(o.y-y)<48)&&
     ![...cover.map(r=>({left:r.left-viewRect.left,right:r.right-viewRect.left,top:r.top-viewRect.top,bottom:r.bottom-viewRect.top})),...actorRects].some(r=>x+20>=r.left&&x-20<=r.right&&y+20>=r.top&&y-20<=r.bottom))||null;
   }
   // At reset magnification, a cropped fixed-room route gets a visible
   // border sign. It disappears during zoom just like other world markers.
   if(local&&m.route&&zoom===1){
    const minX=foot+1,maxX=w-minX,minY=h*.24+1,maxY=block-1;
    const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
    const original=p;
    p={x:clamp(p.x,minX,maxX),y:clamp(p.y,minY,maxY)};
    const edge=p.x!==original.x||p.y!==original.y;
    const anchor=p;
    const throughActor=actorRects.some(r=>p.x+14>=r.left&&p.x-14<=r.right&&p.y+14>=r.top&&p.y-14<=r.bottom);
    const options=throughActor?[[0,0],[-45,0],[45,0],[-90,0],[90,0],[-135,0],[135,0],[-45,-45],[45,-45],[-45,45],[45,45],[0,-90],[0,90]]:
     [[0,0],[0,-45],[0,45],[-45,0],[45,0],[-45,-45],[45,-45],[-45,45],[45,45],[0,-90],[0,90],[-90,0],[90,0]];
    for(const dx of [-135,135,-180,180,-225,225])for(const dy of [0,-45,45,-90,90])options.push([dx,dy]);
    for(const [dx,dy] of options){
     const x=p.x+dx,y=p.y+dy;
     if(x>=minX&&x<=maxX&&y>=minY&&y<=maxY&&!cover.some(b=>x>b.left-14&&x<b.right+14&&y>b.top-14&&y<b.bottom+14)&&!occupied.some(q=>Math.abs(x-q.x)<44&&Math.abs(y-q.y)<44)&&!actorRects.some(r=>x+14>=r.left&&x-14<=r.right&&y+14>=r.top&&y-14<=r.bottom)){p={x,y};break}
    }
    const distance=Math.hypot(anchor.x-p.x,anchor.y-p.y);
    b.style.setProperty('--lead',distance+'px');
    b.style.setProperty('--bearing',Math.atan2(anchor.y-p.y,anchor.x-p.x)+'rad');
    occupied.push(p);b.classList.toggle('border-sign',edge);
   }else if(m.route){b.classList.remove('border-sign');b.style.removeProperty('--lead')}
   const show=!!p&&p.x>=foot&&p.x<=w-foot&&p.y>=h*.24&&p.y<=block;
   if(local&&show&&!m.route)occupied.push(p);
   b.setAttribute('aria-hidden',String(!show));b.tabIndex=show?0:-1;
   if(show&&b.classList.contains('workshop-marker'))b.style.setProperty('--pw-size',(Math.min(1.55,zoom)*m.pwSize*(w<640?.74:1)).toFixed(1));
   if(show){
    b.classList.toggle('caption-above',p.y>block-54);b.style.left=`${p.x}px`;b.style.top=`${p.y}px`;
   }
  }
  light();placeClue();
  window.LingfoRitual?.apparition?.({node:n,state:$state(),view,pan,yaw:heading(),tilt,w,h,zoom,flatX,flatY,imageFrame:camera()==='band'?bandFrame(n,w,h):null,iw:activeArt?.el.naturalWidth,ih:activeArt?.el.naturalHeight});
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
 function marker(label,glyph,point,fire,{exit=false,id='',blocked=false,route=null}={}){
  const b=btn('',fire,`marker ${exit?'exit':'prop'}${blocked?' blocked':''}`);
  const icon=make('i','',glyph),caption=make('b','',label);icon.setAttribute('aria-hidden','true');caption.setAttribute('aria-hidden','true');
  b.append(icon,caption);b.setAttribute('aria-label',exit?`${glyph==='›'?'前往':glyph+'：'}${label}`:`调查：${label}`);
  b.setAttribute('aria-hidden','true');b.tabIndex=-1;b.dataset.target=id;if(exit&&nav.keyChar(glyph))b.setAttribute('aria-keyshortcuts',glyph);
  markers.push({el:b,id,route,u:pan.wrap(point.u,1),v:point.v});return b;
 }
 function cart(name,note,glyph,call,{action=false,key=''}={}){
  const b=btn('',call,'action'),items=make('span','action-copy');items.append(make('strong','',name),make('small','',note));
  b.append(make('span','symbol',glyph),items,make('span','verb',key||(action?'调查':'›')));return b;
 }
 function hint(a){return a.hint||({talk:'交谈',puzzle:'解谜',read:'近看物件',use:'调查',search:'搜寻'})[a.kind]||'查看';}
 function drawActions(n){
  const markersDOM=$('markers'),routes=$('routeActions'),hot=$('hotspotActions');markers=[];
  const tied=n.id==='gate'&&$state().flags.gate_tied;
  const tab=[],worldActors=[],flatSlots={W:[.50,.50],A:[.23,.53],S:[.52,.72],D:[.77,.53]};
  for(const [i,e] of exits.entries()){
   if(tied)continue;
   const [fu,fv]=flatSlots[e._key]||[.70+(i%2)*.11,.61+(i%3)*.08];
   const u=Number.isFinite(e.u)?e.u:n.flat?fu:e.yaw/360;
   tab.push(marker(e.label||nameOfNode(e.to),e._key||'›',{u,v:e.v??(n.flat?fv:.56)},()=>travel(e),{exit:true,route:e,id:e._eid,blocked:e._blocked}));
  }
  const portrayed=acts.filter(a=>!a._blocked&&a.id!=='paper_npc_sun'&&(!tied||a.arrival)).sort((a,b)=>Number(!!a.workshop)-Number(!!b.workshop)||Number(!!a.trace)-Number(!!b.trace)||Number(Number.isFinite(b.u))-Number(Number.isFinite(a.u)));
  portrayed.forEach((a,i)=>{
   const spots=[[-.15,.62],[.14,.64],[-.27,.54],[.26,.53],[-.10,.73],[.16,.72]],at=spots[i]||[(i%2?1:-1)*(.32+.04*Math.floor((i-6)/2)),.48],base=(n.yaw??180)/360;
   const u=Number.isFinite(a.u)?a.u:(n.flat?.5:base)+at[0]*(n.flat?1:.57);
   const atWater=a.arrival==='keeper'&&$state().flags.gate_keeper_gone;
   const hit=marker(a.label,'',atWater?window.LingfoThreshold.trace:{u,v:a.v??at[1]},()=>interact(a),{id:a.id});
   if(a.arrival){
    hit.dataset.arrival=a.arrival;
    if(a.arrival==='keeper'){
     if($state().flags.gate_keeper_gone){hit.classList.add('at-tracks');hit.querySelector('b').textContent='伞下湿痕';hit.setAttribute('aria-label','伞下湿痕')}
     else hit.append(make('span','at-figure'));
    }
    if(a.arrival==='latch')hit.append(make('span','at-bar'),make('span','at-card','林小盏'));
   }
   if(a.id==='alley_ledger'||a.id==='alley_lamp'&&!$state().flags.ledger_read){
    hit.classList.add('at-trace');hit.querySelector('b').textContent=a.id==='alley_ledger'?'名册残页':'斜照旧砖';
   }
   if(a.storyEcho)markers.at(-1).storyEcho=true;
   const p=workshop?.objects[a.id];
   if(a.kind==='talk'){
    hit.classList.add('paper-voice');hit.setAttribute('aria-label','交谈：'+a.label);
    const asset=npcs?.spec(a);
    if(asset){
     const world=npcs.stageWorld(a,asset,document);
     if(world){markers.at(-1).world=world;worldActors.push(world.stage);hit.dataset.npc=asset.id;hit.setAttribute('aria-label','与'+asset.name+'交谈');}
    }
   }
   if(p&&workshopView){
    markers.at(-1).pwSize={bamboo:89,sleeve:79,figure:92,lock:84,tag:61}[p.shape]||64;
    hit.classList.add('workshop-marker');hit.dataset.pw=p.shape;
    const sprite=make('span','pw-scene-piece');sprite.innerHTML=workshopView.sprite(p.shape);hit.append(sprite);
   }
   tab.push(hit);
  });
  $('worldCast').replaceChildren(...worldActors);
  markersDOM.replaceChildren(...tab);
  routes.replaceChildren(...exits.map(e=>{
   const b=cart(e.label||nameOfNode(e.to),e._blocked?(asText(e.blocked)||'暂不能通行'):'对准此处的路标',e._key||'›',()=>face(e),{key:e._blocked?'锁':'定位'});
   b.dataset.route=e._eid;return b;
  }));
  hot.replaceChildren(...acts.filter(a=>!a.arrival||!a._blocked).map(a=>cart(a.label,hint(a),a.kind==='talk'?'言':a.kind==='puzzle'?'◇':'·',()=>interact(a),{action:true})));
  position();
 }
 function setHeading(y,save=false){
  currentLook=guide?guide.saveYaw($room()?.id,y):pan.wrap(y);if(save)eng.setYaw(currentLook);schedule();
 }
 function newLocation(n){
  stopLook();clearTimeout(reactionTimer);
  const arrival=$('arrival');
  clearTimeout(arrivalTimeout);arrival.classList.remove('arriving');void arrival.offsetWidth;
  arrival.classList.add('arriving');arrivalTimeout=setTimeout(()=>arrival.classList.remove('arriving'),3400);
  status.classList.remove('live');clearTimeout(toastTimer);
  reaction($state().vision||$state().sanity<55||n.id==='shop_gate'&&$state().visits?.shop_gate>1);
  brideScore=false;roomId=n.id||$state().room;tilt=0;zoom=zoomAim=1;flatX=flatY=0;currentLook=Number.isFinite($state().yaw)?$state().yaw:n.yaw??180;
  game.style.setProperty('--flat-x','0px');game.style.setProperty('--flat-y','0px');
  activeArt=image(roomArt(n,$state()));game.dataset.room=roomId;game.dataset.camera=camera();game.classList.toggle('band-view',camera()==='band');game.classList.toggle('limited',!!n.flat);game.classList.toggle('indoor',!!n.indoor||!!n.flat);
  if(n.flat&&activeArt?.state==='ready'){still.src=activeArt.el.src;still.classList.remove('under');board.hidden=true}
  else if(!n.flat&&activeArt?.state==='ready')schedule();
  $('lookHint').textContent=n.flat?'固定镜头 · 点物件调查':camera()==='band'?'180° 左右查看 · 中键 / 右键 / 触屏拖动':'360° 十字路口环视 · 中键 / 右键';
  view.querySelector('.look-sign span').textContent=camera()==='band'?'180°':'360°';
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
  if(changed){newLocation(n);if(roomId!=='gate')game.classList.remove('opening')}else{const art=image(roomArt(n,s));if(art!==activeArt){activeArt=art;schedule()}}
  if(changed){sceneTitle.textContent=n.title||n.name||'灵佛镇';desc.textContent=n.desc||''}
  $('identitySub').textContent=s.vision?'靈視 · 子時':'靈佛鎮 · 子時';
  if(!reactionTimer)portraitState();
  if(changed)$('actName').textContent=n.chapter||`${cn[Math.max(0,Math.min(5,s.act??0))]}幕 · 夜行`;
  badges();
  game.classList.toggle('at-bound',!!s.flags.gate_tied);
  game.classList.toggle('at-wet',!!s.flags.gate_keeper_gone&&s.room==='gate');
  updateGuide(n,s);
  game.dataset.paperTurn=String(n.id==='shop'&&s.visited.shop_aisle&&(s.visits.shop||0)>1||false);
  arrange(n);
  const sig=[roomId,s.vision,s.flags.gate_keeper_gone,...exits.map(e=>`${e._eid}:${e._blocked}`),...acts.map(a=>`${a.id}:${a._blocked}`)].join('|');
  if(force||changed||roomSignature!==sig){roomSignature=sig;drawActions(n)}
  $('saveStatus').textContent=eng.debug.active?'测试中 · 不写入正式进度':'本机进度自动保存';overlay?.update?.();
  updateScore();
  if(s.ending&&!renderingEnding){const d=(eng.data.endings||{})[s.ending]||{title:s.ending};ending(d)}
  schedule();
 }
 let guideSig='',hintLevel=0,guideGoal='',guideFold=false;
 function updateGuide(n,s){
  const host=$('nearbyGuide');if(!host||!guide)return;
  host.hidden=false;
  const local=guide.local(n,eng.allow,s.visited),g=guide.goal(s);
  if(guideGoal!==g.title+'|'+g.room){guideGoal=g.title+'|'+g.room;hintLevel=0}
  const signature=JSON.stringify([n.id,local,guideGoal,hintLevel,guideFold,g.nudge]);
  if(signature===guideSig)return;guideSig=signature;host.dataset.folded=String(guideFold);
  const header=make('div','near-head');header.append(make('strong','','附近 · 一步路'));
  const fold=btn(guideFold?'展开':'收起',()=>{guideFold=!guideFold;updateGuide(n,s);host.querySelector('.near-head button')?.focus()},'');
  fold.type='button';fold.setAttribute('aria-expanded',String(!guideFold));header.append(fold);
  const compass=make('div','near-compass'),dot=make('div','near-center',guide.titles[n.id]||n.title);
  dot.prepend(make('span','','身處'));compass.append(dot);
  const slots={W:'n',A:'w',D:'e',S:'s'};
  for(const e of local){
   const b=btn('',()=>{
    const exit=exits.find(x=>x._eid===e.to);
    if(!exit)return;
    if(!allowed(exit)){post(exit.blocked||'此处有阻隔。');return}
    face(exit);
   },'near-'+slots[e.key]);
   b.dataset.head=e.to;b.dataset.open=String(e.open);
   b.title=e.open?'对准路标：'+e.label:'暂不通：'+e.label;
   b.setAttribute('aria-label',e.key+' '+e.label+(e.open?'，对准路标':'，暂不通'));
   b.append(make('kbd','',e.key),make('span','',e.label));compass.append(b);
  }
  const now=make('p','near-now',g.title);now.prepend(make('span','','眼下目标'));
  const extra=make('p','near-extra');extra.hidden=hintLevel===0;
  const step=guide.firstStep(eng.data.nodes,n.id,g.room,eng.allow);
  extra.append(document.createTextNode((hintLevel===2&&g.detail?g.detail:g.nudge)+(step?'　可先走 '+step.key.toUpperCase()+' → '+(guide.titles[step.to]||step.label)+'。':'')));
  const help=btn(hintLevel===0?'我该从哪查？':hintLevel===1&&g.detail?'再提示一点':'收起提示',()=>{
   hintLevel=hintLevel===0?1:hintLevel===1&&g.detail?2:0;updateGuide(n,s);host.querySelector('.near-help')?.focus();
  },'near-help');
  help.setAttribute('aria-expanded',String(hintLevel>0));
  if(s.flags.gate_tied)host.replaceChildren(help,extra);else host.replaceChildren(header,compass,now,help,extra);
 }
 function response(out,{show=false,action=null}={}){
  if(!out)return;
  if(out.message)post(out.message);
  render();
  if($state().ending)return;
  if(show&&out.dialog)openAction({...action,...out.dialog});
  else if(show&&!out.ok&&(out.message||action?.blocked))openMessage('此处还不能继续',out.message||action.blocked||action.hint);
 }
 let travelling=false,moveTimer=0,audio=null;
 function footfall(delay,pitch){
  if(rain.paused||!window.AudioContext)return;
  try{
   audio??=new AudioContext();if(audio.state==='suspended')void audio.resume();
   const length=Math.round(audio.sampleRate*.2),b=audio.createBuffer(1,length,audio.sampleRate),wave=b.getChannelData(0);
   for(let i=0;i<length;i++){
    const t=i/audio.sampleRate;
    wave[i]=Math.min(1,t*125)*(.19*Math.exp(-26*t)*Math.sin(2*Math.PI*pitch*t*(1-.95*t))+.09*(Math.random()-.5)*Math.exp(-20*t));
   }
   const src=audio.createBufferSource(),low=audio.createBiquadFilter();
   low.type='lowpass';low.frequency.value=1250;src.buffer=b;src.connect(low).connect(audio.destination);src.start(audio.currentTime+delay);
  }catch{/* Audio may be disabled on this device. */}
 }
 function walkCue(e){
  const a=$room(),b=eng.data.nodes[e.to];
  if(reduced()||!b||a.flat||b.flat||a.indoor||b.indoor)return false;
  game.style.setProperty('--walk-lean',e.key==='a'?'-.95%':e.key==='d'?'.95%':'0%');
  clearTimeout(stepTimer);game.classList.remove('walk-step');void game.offsetWidth;game.classList.add('walk-step');
  footfall(.12,107);footfall(.48,89);
  light();stepTimer=setTimeout(()=>{game.classList.remove('walk-step');schedule()},980);return true;
 }
 function travel(e){
  if(!e?.to||travelling||dialog.open)return;
  const m=markers.find(m=>m.route?._eid===e._eid);
  if(!m&&$state().flags.gate_tied){
   inner(e._key==='W'?'她叫我跟上，横闩却没开。那张帖子上似乎写了我的名字。':'侧巷也被同一根红线绷住了。先得看看它绑着什么。');return
  }
  if(!canTravel(m)){
   m?.el.classList.remove('is-lit');
   if(m&&!allowed(e))post(e.blocked||'此路暂时不通。');
   else if(m){face(e);post('已把视线转向路标。等字签亮起，再按 '+(e._key||'对应键')+'。');}
   return;
  }
  if(!m.el.classList.contains('is-lit'))return;
  stopLook();
  const move=()=>{
   if(dialog.open||overlay?.holdingMap?.()){travelling=false;game.classList.remove('walk-step');schedule();return}
   const out=eng.go(e.to);
   if(out?.ok){
    if(dialog.open)dialog.close();access.open=false;render(true);view.focus({preventScroll:true});

   }
   response(out,{show:!out?.ok,action:e});travelling=false;
  };
  if(walkCue(e)){travelling=true;moveTimer=setTimeout(move,566)}else move();
 }
 function interact(a){
  if(!a||travelling||pointerLook.busy())return;
  stopLook();reaction(true,a.kind==='talk'?'倾听':'细察');
  if(a.arrival){
   window.LingfoArrival.mount(a.arrival,{eng,panel,dialog,make,btn,render,paperSound,inner,center:()=>{
    zoom=zoomAim=1;setHeading(180,true);view.focus({preventScroll:true});schedule();
   }});
   return;
  }
  if(a.storyEcho&&window.LingfoStoryThread?.open(a,{eng,panel,dialog,make,btn,render,paperSound,artUrl:prefix}))return;
  if(a.roughFilm&&playRough(a.roughFilm,{record:true}))return;
  if(a.workshop&&paperClose(a))return;
  if(a.trace&&traceClose(a))return;
  if(a.physical&&allowed(a)&&physicalClose(a))return;
  const out=eng.interact(a.id);
  response(out,{show:true,action:a});
  if(out?.ok&&!out.dialog&&!$state().ending&&(a.text||a.puzzle||a.choices))openAction(a);
  if(a.id==='bridge_bride'&&out?.ok&&dialog.open){score?.rewindBride();brideScore=true;updateScore()}
 }
 function paperSound(shape){
  if(rain.paused||!window.AudioContext)return;
  try{
   audio??=new AudioContext();if(audio.state==='suspended')void audio.resume().catch(()=>{});
   const metallic=shape==='bell'||shape==='bolt',freq={bell:617,bolt:246,bamboo:390,cup:354,bowl:248,spool:161}[shape]||93;
   const dur=shape==='bell'?.46:.25,buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*dur),audio.sampleRate),samples=buffer.getChannelData(0);
   for(let i=0;i<samples.length;i++){
    const t=i/audio.sampleRate,env=Math.min(1,t*200)*Math.exp(-t*(metallic?10:21));
    samples[i]=env*(Math.sin(t*freq*6.283)*.063+(metallic?.029*Math.sin(t*freq*16.9):0)+.040*(Math.random()-.5));
   }
   const source=audio.createBufferSource();source.buffer=buffer;source.connect(audio.destination);source.start();
  }catch{}
 }
 function paperClose(a){
  const p=workshop?.objects[a.id];if(!p||!workshopView)return false;
  if(p.kind==='ambient'){
   const hit=markers.find(m=>m.id===a.id)?.el;
   if(hit){hit.classList.remove('pw-touched');void hit.offsetWidth;hit.classList.add('pw-touched')}
   paperSound(p.shape);post(p.description);return true;
  }
  let exit;const here=$state().room;
  panel('紙扎鋪 · 實物細察',p.title,parent=>{
   exit=workshopView.mount(parent,p,{close:()=>dialog.close(),sound:paperSound,solved:!!$state().seen[a.id],taken:!!$state().seen[a.id+'_reward'],
    command:(mode,value)=>{
     if($state().room!==here)return null;
     const result=eng.paperObject(a.id,mode,value);if(result?.ok)render();return result;
    }});
   dialog.classList.add('object-scene');
  });
  exit.focus({preventScroll:true});return true;
 }
 function traceClose(a){
  const ui=window.LingfoTraceUI,trace=window.LingfoTraces?.clues[a.id];
  if(!ui||!trace)return false;
  const same=$state().room;
  let mounted;
  panel('移近細察 · 左鍵調查',trace.title,parent=>{
   mounted=ui.mount(parent,trace,{onClose:()=>dialog.close(),solved:!!$state().seen[a.id],taken:!!$state().seen[a.id+'_reward'],
    read:()=>same===$state().room&&eng.notePhysical(a.id).ok,
    solve:values=>{if(same!==$state().room)return null;const out=eng.answer(a.id,values);render();return out},
    take:()=>{if(same!==$state().room)return false;const out=eng.collectTrace(a.id);response(out);return out.ok}});
   dialog.classList.add('object-scene');
  });
  mounted.focus();return true;
 }
 function physicalClose(a){
  const api=window.LingfoObjectScenes,spec=api?.scenes?.[a.physical];
  if(!spec||!window.LingfoObjectArt)return false;
  let scene=null;
  panel('移近細察 · 左鍵調查',spec.title,parent=>{
   const here=$state().room;
   scene=api.mount(parent,{action:a,already:!!$state().seen?.[a.id],reduced,doc:document,onClose:()=>dialog.close(),
    collect:()=>{
     if($state().room!==here||!allowed(a))return false;
     const out=eng.interact(a.id);if(!out?.ok)return false;
     overlay?.observe?.(out.dialog||a);response(out);return true;
    },
    onRead:()=>{if($state().room!==here)return;const result=eng.notePhysical?.(a.id);if(result?.ok)post(result.message);}});
   if(scene)dialog.classList.add('object-scene');
  });
  if(!scene){if(dialog.open)dialog.close();return false}
  scene.exit.focus({preventScroll:true});return true;
 }
 function playRough(id,{record=false,after=null}={}){
  if(!rough?.films[id])return false;
  const live=id==='intro'&&record&&$room().id==='gate';
  const finish=how=>{
   filmPlayer?.stop();filmPlayer=null;filmExit=null;
   if(record)eng.markFilm?.(id);
   if(dialog.open)dialog.close();
   if(live&&how==='complete'&&eng.finishArrivalFilm?.()){
    render(true);inner('脚步声断了。可门明明还关着……地上只剩一滩伞痕。');
   }
   if(after)after();
  };
  panel(id==='intro'?'零点 · 夜班车':'分镜试播 · 水面先行',rough.films[id].title,parent=>{
   filmPlayer=rough.mount(parent,{id,live,sound:live||$state().sound,done:finish,exitLabel:id==='intro'?'跳过序章':'返回现场',doc:document,reduced});
   filmExit=finish;
  });
  filmPlayer?.focus();return true;
 }
 function panel(kicker,title,fill,{style="",anchor=null}={}){
  filmPlayer?.stop();filmPlayer=null;filmExit=null;brideScore=false;
  stopLook();access.open=false;
  dialog.classList.toggle('at-open',kicker==='灵佛镇 · 牌坊外'||kicker==='牌坊外 · 守末班车的人');
  dialog.classList.toggle('rc-active',kicker.startsWith('分镜试播')||kicker==='零点 · 夜班车');
  dialog.classList.toggle('notebook',title==='手记');
  dialog.classList.toggle('gal-scene',kicker==='灵佛镇 · 交谈');
  game.classList.toggle('gal-active',kicker==='灵佛镇 · 交谈');
  const bag=kicker.startsWith('朱袋');
  dialog.classList.toggle('field-bag',bag);game.classList.toggle('packing',bag);
  if(!dialog.open)focusBefore=document.activeElement;
  clueAnchor=anchor;dialog.dataset.clue=style;
  ++popupRevision;dialog.classList.remove('close-look','object-scene');
  dialog.classList.toggle('cutscene',kicker==='明灯传 · 结局'||kicker==='序幕 · 零点末班车');
  $('panelKicker').textContent=kicker||'';$('panelTitle').textContent=title||'调查';body.replaceChildren();
  fill(body);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;body.scrollTop=0;light();placeClue();updateScore();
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
  const data=activeArt?.state==='ready'?activeArt:image(prefix($room()?.art));
  if(data?.state!=='ready'||a.kind==='talk'||a.kind==='ending')return;
  const n=$room(),point=markers.find(m=>m.id===a.id)||{u:a.u??heading()/360,v:a.v??.60};
  const shot=make('canvas','detail-shot'),sc=shot.getContext('2d',{alpha:false});if(!sc)return;
  shot.width=1200;shot.height=700;sc.imageSmoothingQuality='high';shot.setAttribute('role','img');shot.setAttribute('aria-label',`${title} · 近看`);
  if(camera()!=='street'){
   const im=data.el,sw=im.naturalWidth,sh=im.naturalHeight,w=Math.min(sw*.55,sh*.67*12/7),h=w*7/12;
   const sx=Math.max(0,Math.min(sw-w,sw*point.u-w*.5)),sy=Math.max(0,Math.min(sh-h,sh*point.v-h*.5));
   sc.drawImage(im,sx,sy,w,h,0,0,1200,700);
  }else{
   const yaw=(a.detailU??point.u)*360,rev=popupRevision;
   function draw(){
    if(rev!==popupRevision)return;
    pan.paint(sc,data.el,yaw,((a.detailV??point.v)-.5)*180,1200,700,1.66,shopLayers(view.clientWidth,1.66,yaw));
   }
   draw();
   // Repaint a close-up when a late high-resolution tile arrives.
   if(n.id==='shop_gate')for(const [key,rec] of imageCache)
    if(key.includes('/shop-tile-')&&rec.state==='loading')rec.el.addEventListener('load',draw,{once:true});
  }
  const panel=make('figure','plate');panel.append(shot,make('figcaption','','移近 · '+title));parent.append(panel);
 }
 let reactionTimer=0;
 function linPortrait(alarmed=$state().vision||$state().sanity<55){
  return './art/lin-portrait-'+(alarmed?'alarmed':'neutral')+'.webp';
 }
 function portraitState(alarmed=$state().vision||$state().sanity<55,word=''){
  const box=$('heroReaction'),pic=box.querySelector('img'),src=linPortrait(alarmed);
  if(pic.getAttribute('src')!==src)pic.src=src;
  box.dataset.mood=word||($state().vision?'灵视':alarmed?'惊觉':'凝望');
  box.querySelector('span').textContent=box.dataset.mood;
 }
 function reaction(alarmed=false,word=''){
  const box=$('heroReaction');
  portraitState(alarmed,word);
  box.classList.remove('reaction-on');void box.offsetWidth;box.classList.add('reaction-on');clearTimeout(reactionTimer);
  reactionTimer=setTimeout(()=>{reactionTimer=0;box.classList.remove('reaction-on');portraitState()},2900);
 }
 function portrait(key,who){
  const alias={linxiaozhan:'lin',zhijing:'monk',sun:'shop',apothecary:'doctor'};
  const id=typeof key==='number'?key:portraitIds.indexOf(alias[key]||key);
  if(id===0){
   const pic=make('img','lin-half');pic.alt=who||'林小盏';pic.src=linPortrait();return pic;
  }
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
 const castNames={zhao:'赵师傅',geng:'老耿',doctor:'孙大夫',shop:'孙掌柜',shen:'沈先生',jiang:'老蒋',monk:'智净',bride:'南枝',lin:'林小盏'};
 function castRoom(frame){
  const under=make('div','cast-room'),photo=make('img','cast-room-photo'),screen=make('canvas','cast-room-camera');
  photo.alt='';photo.src=roomArt($room(),$state());
  under.append(photo,screen);frame.prepend(under);
  const room=$state().room;
  const freeze=()=>{
   if(!frame.isConnected||$state().room!==room||board.hidden||game.classList.contains('loading-view')||board.width<4)return;
   const w=Math.min(1440,board.width);screen.width=w;screen.height=Math.round(w*board.height/board.width);
   screen.getContext('2d')?.drawImage(board,0,0,screen.width,screen.height);
   screen.dataset.ready='1';
  };
  if(!$room().flat){freeze();requestAnimationFrame(freeze)}
  let air=camera()==='street'||(!$room()?.indoor&&['gate','shop_gate','bridge','street_north','pier','temple','grave'].includes(room));
  if(air)frame.append(make('div','cast-air'));
 }
 function visualNovel(parent,a,text){
  const who=a.speaker||castNames[a.portrait]||(a.id.startsWith('debate_')?'殿中的声音':a.id==='paper_npc_echo'?'纸人':a.title||a.label);
  const asset=npcs?.castFor(a);
  if(asset){
   const stage=npcs.frame(asset,document);
   if(asset.id==='echo')stage.dataset.settled=String(!!$state().flags.paper_echo_reassured);
   parent.append(stage);castRoom(stage);
  }
  else if(a.id.startsWith('debate_')){
   const reaction=make('div','cast-frame cast-unseen');
   reaction.dataset.cast='hall-voice';reaction.setAttribute('aria-hidden','true');
   reaction.append(make('div','cast-depth'));parent.append(reaction);castRoom(reaction);
  }
  const panel=make('section','vn-window'),name=make('strong','vn-name',who),line=make('p','vn-lines',text);
  line.setAttribute('aria-live','polite');panel.append(name,line);parent.append(panel);
  return panel;
 }
 function openAction(a,extra=''){
  if(!a)return;overlay?.observe?.(a);
  if(a.ritual||a.kind==='ending'||a.kind==='puzzle')reaction(true,a.ritual?'惊觉':'辨认');
  const title=a.title||a.label||(a.kind==='talk'?'交谈':'查看近处');
  const presentation=clues.classify(a);
  if(presentation==='sight'){
   panel('原处 · 察看',title,parent=>{
    closeupFromScene(parent,a,title);
    line(parent,extra||valueText(a),'clue-copy');
    parent.append(btn('收起',()=>dialog.close(),'mini secondary'));
   },{style:presentation,anchor:a.id});
   return;
  }
  panel(a.id==='prologue'?'序幕 · 零点末班车':a.kind==='talk'?'灵佛镇 · 交谈':a.puzzle?'证物 · 查验':presentation==='paper'?'紙本 · '+($room()?.title||'灵佛镇'):$room()?.title||'灵佛镇',title,parent=>{
   const artwork=a.art||(a.id==='prologue'?'close-early.webp':'');
   const rev=popupRevision,crop=()=>{if(dialog.open&&rev===popupRevision)closeupFromScene(parent,a,title)};
   const visual=a.kind==='talk'&&a.id!=='prologue';
   const content=visual?visualNovel(parent,a,extra||valueText(a)):parent;
   if(!visual){
    if(a.id==='alley_ledger'){
     const fragment=make('div','at-ledger');
     fragment.append(make('small','','子時　　／　　許願簿'),make('strong','','代受　林氏'),make('span','','林　□□　　生辰已錄'),make('span','','林　□□　　生辰已錄'),make('span','','林 小 盏　　＿＿＿＿'));
     parent.append(fragment);
    }else if(!presentation&&(a.id!=='alley_lamp'||!a.puzzle)){
     if(artwork)plate(parent,artwork,title,crop);else closeupFromScene(parent,a,title);
    }
    if(presentation==='paper'){
     const leaf=make('div','clue-leaf');
     line(leaf,extra||valueText(a),'clue-copy');
     if(a.art&&(a.effect?.memory||a.id.startsWith('read_')))plate(leaf,a.art,title);
     parent.append(leaf);
    }else dialogue(parent,a,extra||valueText(a));
   }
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
     const token=typeof c.once==='string'?c.once:(c.once===true||c.effect&&!c.repeat)?`${a.id}#${i}`:null;
     b.disabled=!eng.allow(c.need||[])||!!(token&&$state().seen?.[token]);list.append(b);
    });content.append(list);
   }
   if(visual){
    const foot=make('div','vn-foot');foot.append(make('span','','点击选项回应 · Esc 离开'));
    const ctl=make('div');if(a._f9Voice)ctl.append(btn('返回 F9 清单',()=>inspect(true),'mini secondary'));
    if(a.id==='paper_master'){
     const topics=$room().actions.find(x=>x.id==='paper_npc_sun');if(topics)ctl.append(btn('问点别的',()=>interact(topics),'mini secondary'));
    }
    ctl.append(btn('结束交谈',()=>dialog.close(),'mini secondary'));foot.append(ctl);content.append(foot);
   }else{
    content.append(btn(a.puzzle?'暂不解谜':'收起',()=>dialog.close(),'mini secondary'));
    if(a._f9Voice)content.append(btn('返回 F9 清单',()=>inspect(true),'mini secondary'));
   }
  },{style:presentation,anchor:a.id});
  dialog.classList.toggle('close-look',!presentation&&a.kind!=='talk'&&a.kind!=='ending');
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
   selection.replaceChildren(...(values.length?values.map(o=>make('span','',a.id==='alley_lamp'?['林氏','代','受'][options.indexOf(o)]:o.label)):[make('small','',`已放入 0 / ${count}`)]));
   for(const b of buttonsRow.querySelectorAll('[data-choice]'))b.setAttribute('aria-pressed',String(selected.some(id=>String(id)===b.dataset.choice)));
   if(lampBoard)zoneEls.forEach(({el,o})=>el.setAttribute('aria-pressed',String(selected.includes(idFor(o)))));
  }
  function drawWheels(){
   buttonsRow.replaceChildren(...wheels.map((k,i)=>btn(`位置 ${i+1} · ${options[k]?.label||'—'} ↻`,()=>{
    if(!options.length)return;wheels[i]=(wheels[i]+1)%options.length;drawWheels();drawSelection();
   },'pick')));
  }
  function lamp(){
   const wall=a.id==='alley_lamp';
   lampBoard=make('div',wall?'lamp-board at-bricks':'lamp-board');lampBoard.setAttribute('aria-label','拖动油灯勘察暗处');
   const scatter=[[.22,.27],[.76,.25],[.39,.63],[.73,.73],[.15,.76],[.51,.36],[.55,.80],[.88,.55]];
   zoneEls=options.map((o,i)=>{
    const [x,y]=({left:[.22,.54],center:[.50,.48],right:[.78,.56]})[o.id]||scatter[i%scatter.length];const el=btn(wall?['林氏','代','受'][i]:o.label,()=>{
     if(!wall)return toggle(o);
     if(q.answer[selected.length]===idFor(o)){selected.push(idFor(o));drawSelection()}
    },'lamp-spot');el.setAttribute('aria-label',o.label);el.hidden=true;el.style.left=`${x*100}%`;el.style.top=`${y*100}%`;lampBoard.append(el);return {el,o,x,y};
   });
   function sweep(x,y){
    lampBoard.style.setProperty('--lx',`${x*100}%`);lampBoard.style.setProperty('--ly',`${y*100}%`);
    zoneEls.forEach(({el,o,x:sx,y:sy})=>{if(Math.hypot(x-sx,y-sy)<.21){
      const id=idFor(o);revealed.add(id);el.hidden=false;
      // Reading the carvings under the lamp replaces a second manual transcription.
      if(wall&&q.answer[selected.length]===id){selected.push(id);paperSound('paper')}
     }});drawSelection();
   }
   let pid=null;
   const aim=e=>{const r=lampBoard.getBoundingClientRect();sweep(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)))};
   lampBoard.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;pid=e.pointerId;lampBoard.setPointerCapture(pid);aim(e)});
   lampBoard.addEventListener('pointermove',e=>{if(pid===e.pointerId||e.pointerType==='mouse'&&pid===null)aim(e)});
   for(const type of ['pointerup','pointercancel','lostpointercapture'])lampBoard.addEventListener(type,()=>{pid=null});
   const scan=btn('移灯查看下一处',()=>{const next=wall?zoneEls[selected.length]:zoneEls.find(z=>!revealed.has(idFor(z.o)))||zoneEls[0];if(next)sweep(next.x,next.y)},'mini secondary');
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
  }),btn('重来',()=>{selected=[];wheels=Array.from({length:count},()=>0);feedback.textContent='';if(a.id==='alley_lamp'){revealed.clear();zoneEls.forEach(({el})=>{el.hidden=true})}if(q.mode==='rotate')drawWheels();drawSelection()},'mini secondary'));
  drawSelection();
 }
 function nameOfNode(id){const n=eng.data.nodes?.[id];return n?.title||n?.name||id||'未知地点'}
 function nameOfItem(id){const n=eng.data.items?.[id];return typeof n==='string'?n:n?.label||n?.title||n?.name||id}
 function itemDetails(id){const n=eng.data.items?.[id];return typeof n==='object'&&n?n:{}}
 let journalKey=()=>{};
 function journal(){
  const s=$state(),pages=[],evidence=window.LingfoEvidence,story=window.LingfoStoryThread;
  const add=(category,title,text)=>{if(text)pages.push({category,title,text:asText(text)})};
  if(story){
   const chapter=story.thread(s),g=guide?.goal(s);
   pages.push({category:chapter.chapter,title:chapter.question,text:chapter.start,next:g&&!s.ending?g:null});
   pages.push(...story.notes(s));
  }else if(guide){
   const g=guide.goal(s);
   add('今夜 · 调查札记','眼下目标：'+g.title,g.nudge+'\n\n这不是规定路线。可以先搜附近、找人聊，或用 I 查看行囊。');
  }
  if(s.flags.gate_ticket)add('牌坊外','程安的车票','撕开月牙口，底下是回程联。归孔旁留着红线的磨痕。');
  if(s.flags.gate_stone)add('牌坊外','石径背光处','槽里只剩半根红线，从「名」回到「归」。月牙口压着红纸。');
  if(s.flags.gate_back)add('牌坊外','迎亲帖的里层','林小盏。纸面称我上客，纸背却在我的名字上方写着「代受」。'+(s.flags.gate_unbound?'暗巷的墙上也有林氏的印。':''));
  if(evidence){
   const files=evidence.rows.filter(c=>evidence.found(c,s).length||s.visited[c.where]);
   for(const c of files)pages.push({category:'手札 · 证据案卷',title:c.name,case:c});
  }
  const current=Object.entries(s.memories);
  for(const [id,m] of current)add('今夜 · 烟火志',m.title||id,m.text||m);
  for(const n of Object.values(eng.data.nodes))for(const a of n.actions||[]){
   if(a.physicalNote&&s.seen[a.physicalNote.id])add(n.title,a.physicalNote.title,a.physicalNote.text);
   if(!s.seen[a.id]||a.kind!=='read'||a.effect?.memory||!a.text)continue;
   add(n.title,a.label||a.title||'物件线索',a.text);
  }
  if(s.flags.rain_music_open)add('行囊 · 檐雨八音盒','梅花铜钥',s.flags.rain_locker_open?'寄存柜已经打开。那封信，我会好好收着。':'暗格里藏着一把梅花铜钥。十字路口的寄存柜上也刻着梅花。');
  for(const [id,m] of Object.entries(eng.codex.memories))if(!s.memories[id])add('历次烟火志 · 旧录',m.title||id,m.text||m);
  const ends=Object.keys(eng.codex.endings).filter(k=>eng.codex.endings[k]);
  if(ends.length)add('历次烟火志','已见结局',ends.map(k=>eng.data.endings[k]?.title||k).join('、'));
  if(!pages.length)add('子时 · 初记','雨没有停','在镇上看到的信、物件与找到的记忆，都记在这里。\n\n牌坊檐下，像是传来了一小段走调的曲子。');
  add('灵佛镇 · 足迹','已走过的地点',Object.keys(s.visited).filter(k=>s.visited[k]).map(nameOfNode).join('　／　'));
  panel('林小盏 · 雨夜记事','手记',parent=>{
   let page=0,x=0,y=0;
   const book=make('div','journal-spread'),index=make('nav','journal-index'),leaf=make('section','journal-leaf'),cover=make('div','journal-cover');
   cover.innerHTML=window.LingfoHeld.cover();cover.append(make('strong','','夜 行 手 記'));
   leaf.tabIndex=0;leaf.setAttribute('aria-live','polite');index.setAttribute('aria-label','手记目录');
   const nav=make('div','journal-nav'),meter=make('span'),prev=btn('上一页',()=>turn(page-1)),next=btn('下一页',()=>turn(page+1));
   const pick=make('select');pick.setAttribute('aria-label','手记目录');
   pages.forEach((p,i)=>{pick.add(new Option(p.title,i));index.append(btn(p.title,()=>turn(i),'entry-link'))});
   pick.onchange=()=>turn(Number(pick.value));
   nav.append(prev,pick,meter,next);book.append(index,leaf,cover);parent.append(book,nav);
   function turn(i){
    if(i<0||i>=pages.length)return;
    const d=Math.sign(i-page);
    if(d&&!reduced()){
     const copy=leaf.cloneNode(true);
     copy.className+=' turn-leaf'+(d<0?' reverse':'');copy.setAttribute('aria-hidden','true');copy.inert=true;
     book.append(copy);copy.scrollTop=leaf.scrollTop;setTimeout(()=>copy.remove(),540);
    }
    page=i;const p=pages[i];pick.value=String(i);meter.textContent=(i+1)+' / '+pages.length;
    leaf.replaceChildren(make('small','',p.category),make('h3','',p.title));
    if(p.case)drawCase(p.case);else{
     leaf.append(make('p','',p.text));
     if(p.next){
      const note=make('p','story-line',p.next.nudge);note.hidden=true;
      const help=btn('我卡住了，看看下一步',()=>{note.hidden=!note.hidden;help.setAttribute('aria-expanded',String(!note.hidden))},'mini secondary');
      help.setAttribute('aria-expanded','false');leaf.append(help,note);
     }
    }
    leaf.scrollTop=0;prev.disabled=!i;next.disabled=i===pages.length-1;
    [...index.children].forEach((b,k)=>b.setAttribute('aria-current',String(k===i)));
    const entry=index.children[i];if(entry.offsetTop<index.scrollTop||entry.offsetTop+entry.offsetHeight>index.scrollTop+index.clientHeight)index.scrollTop=entry.offsetTop;
   }
   const picks=new Map(),expanded=new Set();
   function drawCase(c){
    const gathered=evidence.found(c,$state()),complete=gathered.length===c.papers.length;
    leaf.append(make('p','inference-count',`已收证据 ${gathered.length}/${c.papers.length}`));
    const cards=make('div','evidence-stack');
    for(const p of c.papers){
     if(!gathered.includes(p)){cards.append(make('p','inference-count','▧ 还没有取得这份证据'));continue;}
     const leafCard=btn('',()=>{
      details.replaceChildren();
      const photo=make('img');photo.src=prefix(p.art);photo.alt=p.title+'的场景留影';photo.decoding='async';
      details.append(photo,make('div','proof-stamp',p.stamp),make('p','',p.text));details.hidden=false;
     },'proof-card');
     const photo=make('img');photo.src=prefix(p.art);photo.alt='';photo.loading='lazy';
     leafCard.append(photo,make('strong','',p.title),make('small','',p.stamp));cards.append(leafCard);
    }
    const details=make('section','proof-view');details.hidden=true;leaf.append(cards,details);
    if(!complete){
     const places=make('ul','inference-locations');places.hidden=true;
     const help=btn('去哪找？',()=>{
      if(!places.hidden){places.hidden=true;help.textContent='去哪找？';help.setAttribute('aria-expanded','false');return}
      const state=$state();
      places.replaceChildren(...evidence.searchAreas(c,state,eng.data).map(a=>{
       const here=a.room===state.room;
       const step=a.room&&!here&&guide?.firstStep(eng.data.nodes,state.room,a.room,eng.allow);
       const link=step?' · 可先走 '+step.key.toUpperCase()+' → '+(guide.titles[step.to]||step.label):'';
       return make('li','',a.title+' · '+(here?'这间还有线索':a.room?'曾去过':'继续探索')+link);
      }));
      places.hidden=false;help.textContent='收起地点提示';help.setAttribute('aria-expanded','true');
     },'mini secondary');
     help.setAttribute('aria-expanded','false');
     leaf.append(make('p','inference-count','集齐证据后，才能在手札整理密码。'),help,places);return;
    }
    const result=make('p','inference-result'),destination=make('p','inference-count inference-destination'),area=make('div','inference-tools');
    result.setAttribute('role','status');
    const token=evidence.tokens(c,eng.data);if(!token)return;
    const choice=picks.get(c.id)||[];picks.set(c.id,choice);
    const label=id=>token.options.find(o=>String(o.id)===String(id))?.label||String(id), solved=()=>!!$state().seen['inference_'+c.id];
    const lock=evidence.device(c,eng.data);
    const paint=()=>{destination.hidden=!solved();destination.textContent='去哪里试锁：'+lock.place+' · '+lock.label;result.textContent=solved()?'推论已记：'+evidence.conclusion(c,eng.data)+'。到现场亲手试锁。':`暂排 ${choice.length}/${token.answer.length}：`+(choice.map(label).join(' → ')||'还没有选字。')};
    const open=btn(expanded.has(c.id)?'收起推理':'开始推理',()=>{
     if(expanded.delete(c.id))area.hidden=true;else{expanded.add(c.id);area.hidden=false}
     open.textContent=area.hidden?'开始推理':'收起推理';open.setAttribute('aria-expanded',String(!area.hidden));
     result.hidden=area.hidden&&!solved();
    },'mini secondary');
    area.hidden=!expanded.has(c.id);open.setAttribute('aria-expanded',String(!area.hidden));result.hidden=area.hidden&&!solved();
    for(const o of token.options)area.append(btn(o.label,()=>{if(choice.length<token.answer.length){choice.push(o.id);paint()}},''));
    area.append(btn('撤回一字',()=>{choice.pop();paint()},''),btn('重排',()=>{choice.length=0;paint()},''),btn('核对推论',()=>{
     const out=eng.inferEvidence(c.id,choice);
     paint();if(!out.ok)result.textContent=out.message+'　当前：'+choice.map(label).join(' → ');
    },''));
    paint();leaf.append(open,area,result,destination);
   }
   journalKey=e=>{
    if(e.target===pick)return;
    if(['ArrowRight','ArrowLeft','KeyJ'].includes(e.code)){
     e.preventDefault();e.stopImmediatePropagation();if(e.code==='KeyJ'){if(!e.repeat)dialog.close()}else turn(page+(e.code==='ArrowRight'?1:-1));
    }
   };
   leaf.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
   leaf.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-y)*1.4)turn(page-Math.sign(dx))},{passive:true});
   turn(0);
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
   for(const e of exits){const row=make('div','tile');row.append(make('strong','',e.label||nameOfNode(e.to)),make('small','',e._blocked?(asText(e.blocked)||'暂不可通行'):'放下舆图再步行前往'));links.append(row)}
   parent.append(links);
   const all=make('div','column-list'),seen=$state().visited||{};
   Object.entries(eng.data.nodes||{}).filter(([id])=>seen[id]).forEach(([id,item])=>{const card=make('div','tile');card.append(make('b','',item.title||item.name||id),make('small','',id===$state().room?'当前位置':'已到访'));all.append(card)});
   if(all.childNodes.length){parent.append(make('div','group-label','走过的地点'),all)}
  });
 }
 function requestReset(){
  panel('仅影响此浏览器','抹去当前进度？',p=>{line(p,'这会从灵佛镇入口重新开始，清空这版游戏进度。');p.append(btn('保留当前进度',()=>dialog.close(),'mini secondary'),btn('重新入镇',()=>{
   eng.restart();renderingEnding=false;roomId='';roomSignature='';eng.markIntro();render(true);playRough('intro',{record:true});
  }))});
 }
 function ending(a){
  renderingEnding=true;const title=a.title||a.label||a.name||'灯尽';
  panel('明灯传 · 结局',title,p=>{plate(p,a.art,title);line(p,a.text||a.desc||'雨停以前，灯还亮着。','result');p.append(btn('合上这一页',()=>dialog.close()),btn('重新入镇…',requestReset,'mini secondary'))});
 }
 function help(){
  panel('灵佛镇 · 夜行须知','怎么走、怎么看',p=>{
   line(p,'全景中按一下鼠标中键，锁住鼠标并居中环视。再按中键或 Esc 退出。也可右键拖动，或按左右方向键转头。固定画面不会旋转。W / A / S / D 只在画面上对应字签亮起时生效。左键点字签走路，点雾圈近看。');
   line(p,'6 打开行囊，滚轮向下或按 Page Down 查看任务物件，向上返回。J 打开手记，用左右方向键翻页。进入游戏后按 F9 可在隔离存档中测试，再按一次恢复正式进度。');
   line(p,'滚轮、＋／－ 可放大与缩小，点倍率立即复位。');
   line(p,'手机拖动画面转身，点字签走路，点雾圈调查。没看到想找的出口或物件？展开右下角场景索引，选择路线即可回到路标前。近看和交谈时不会误走进下一间。');
   line(p,'M 展开或放下舆图 · Esc 收起 · 1–5 换物 · 6 或 I 行囊 · J 手记 · V 灵视 · C 呼唤玄猫');
   p.append(btn('回到雨夜',()=>dialog.close()),btn('音乐署名',musicCredits,'mini secondary'),btn('摄影与许可',()=>panel('序幕 · 影像来源','摄影与许可',p=>{for(const credit of window.LingfoArrival.credits)line(p,credit,'note');p.append(btn('返回操作说明',help))}),'mini secondary'),btn('重新入镇…',requestReset,'mini secondary'));
  });
 }
 function musicCredits(){
  panel('灵佛镇 · 音乐署名','音乐与许可',p=>{
   for(const track of window.LingfoSceneScore?.credits||[]){
    const row=make('p','note'),source=make('a','',track.name+' · '+track.author),terms=make('a','','CC BY 4.0');
    for(const [a,url] of [[source,track.url],[terms,track.license]]){a.href=url;a.target='_blank';a.rel='noopener noreferrer'}
    row.append(source,' · ',terms,' · 节选、淡入淡出与音量调整');p.append(row);
   }
   p.append(btn('返回操作说明',help));
  });
 }
 async function sound(on=!$state().sound){
  if(closingSound)return;
  if(!on){rain.pause();eng.setSound(false);badges();updateScore();return}
  closingSound=true;
  const original=$state();try{await rain.play();if(original===$state())eng.setSound(true);else if(!$state().sound)rain.pause()}catch{if(original===$state()){eng.setSound(false);post('环境音暂不可播放。')}}
  closingSound=false;badges();updateScore();
 }
 game.addEventListener('pointerdown',e=>{if($state().sound&&rain.paused&&!e.target.closest('#sound'))void sound(true)},{once:true});
 const mode=()=>{const result=eng.toggleVision();if(result?.ok)reaction(!!$state().vision);return result};
 $('vision').onclick=()=>response(mode());$('sound').onclick=()=>void sound(rain.paused);$('cat').onclick=()=>response(eng.cat(),{show:true});
 overlay=window.LingfoOverlay?.mount?.({eng,open:panel,body,post,render,artUrl:prefix,document,openInventory:inventory,inDialog:()=>dialog.open,replayCG:(id,after)=>playRough(id,{after})});
 if(overlay)game.classList.add('has-overlay');
 $('map').onclick=()=>overlay?.map?overlay.map():mapView();$('inventory').onclick=()=>overlay?.inventory?overlay.inventory():inventory();
 $('journal').onclick=$('heroReaction').onclick=journal;$('help').onclick=help;access.addEventListener('toggle',()=>{if(access.open)stopLook();schedule()});
 $('close').onclick=()=>filmExit?filmExit():dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){if(filmExit)filmExit();else dialog.close()}});
 dialog.addEventListener('close',()=>{if(dialog.open)return;filmPlayer?.stop();filmPlayer=null;filmExit=null;brideScore=false;updateScore();dialog.classList.remove('field-bag','notebook','object-scene');game.classList.remove('packing','gal-active');schedule();if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});else view.focus({preventScroll:true})});
 $('lookLeft').onclick=()=>setHeading(heading()-17,true);$('lookRight').onclick=()=>setHeading(heading()+17,true);
 function changeZoom(value){
  if(dialog.open||!window.LingfoBoot?.active||overlay?.holdingMap?.())return;
  zoomStart=zoom;zoomTime=performance.now();zoomAim=pan.clampZoom(value);
  if(zoomAim===1&&$room()?.flat){flatX=0;flatY=0;game.style.setProperty('--flat-x','0px');game.style.setProperty('--flat-y','0px')}
  schedule();
 }
 $('zoomIn').onclick=()=>changeZoom(zoomAim+.25);$('zoomOut').onclick=()=>changeZoom(zoomAim-.25);
 $('zoomReset').onclick=()=>changeZoom(1);
 $('lookCenter').onclick=()=>{tilt=0;changeZoom(1);setHeading($room().yaw??180,true)};
 view.addEventListener('wheel',e=>{
  if(dialog.open||overlay?.holdingMap?.()||e.altKey||e.metaKey||e.ctrlKey||!e.deltaY)return;
  e.preventDefault();changeZoom(zoomAim*Math.exp(-Math.sign(e.deltaY)*.135));
 },{passive:false});
 window.addEventListener('resize',schedule);
 view.addEventListener('contextmenu',e=>e.preventDefault());
 let hintTimer=0,taught=false,motionTimeout=0,settling=false;
 try{taught=localStorage.getItem('lingfo.look-tip.v1')==='seen'}catch{}
 function teach(){
  if(taught||eng.debug.active)return;
  taught=true;try{localStorage.setItem('lingfo.look-tip.v1','seen')}catch{}
  $('mouseLesson').hidden=false;
  hintTimer=setTimeout(()=>{$('mouseLesson').hidden=true},4100);
 }
 function stopLook(){
  const wasDragging=!!drag, id=drag?.id;drag=null;
  if(id!=null&&view.hasPointerCapture(id))view.releasePointerCapture(id);
  view.classList.remove('dragging');
  if(wasDragging&&!$room()?.flat&&game.dataset.room===$state().room)eng.setYaw(heading());
  pointerLook.release();clearTimeout(hintTimer);$('mouseLesson').hidden=true;schedule();
 }
 const canLook=()=>window.LingfoBoot?.active&&!document.hidden&&!dialog.open&&!access.open&&!travelling&&!overlay?.holdingMap?.()&&!$room()?.flat;
 const pointerLook=window.LingfoPointerLook.create({
  view,doc:document,canStart:canLook,reduced,
  onStatus(s){
   const was=view.classList.contains('free-look');
   view.classList.toggle('free-look',s==='active');view.dataset.look=s;
   if(s==='unavailable')post('浏览器没有允许居中锁定。仍可按住右键拖动，或用方向键环视。');
   if(was&&s!=='active'&&!$room()?.flat&&game.dataset.room===$state().room)eng.setYaw(heading());
   schedule();
  },
  onMove(dx,dy){
   if(camera()==='street')tilt=pan.pitch(tilt,-dy/zoom,view.clientHeight);setHeading(heading()+dx*.135/zoom);
   settling=true;clearTimeout(motionTimeout);motionTimeout=setTimeout(()=>{settling=false;schedule()},115);
  }
 });
 window.addEventListener('pointerdown',e=>{
  if(!window.LingfoBoot?.active||e.pointerType!=='mouse')return;
  if(e.button===1&&(view.contains(e.target)||pointerLook.busy())){
   e.preventDefault();e.stopImmediatePropagation();
   if(drag)stopLook();
   if(!pointerLook.busy()&&canLook())view.focus({preventScroll:true});
   pointerLook.toggle();return;
  }
  if(pointerLook.busy()){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 for(const type of ['mousedown','auxclick','click','contextmenu']){
  window.addEventListener(type,e=>{
   if(window.LingfoBoot?.active&&(pointerLook.busy()||e.button===1&&view.contains(e.target))){
    e.preventDefault();e.stopImmediatePropagation();
   }
  },true);
 }
 window.addEventListener('mousemove',e=>pointerLook.move(e));
 window.addEventListener('blur',stopLook);
 window.addEventListener('pagehide',stopLook);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopLook();updateScore()});
 const debugButton=btn('测试存档 · 检查 / F9 退出',inspect,'debug-badge');
 debugButton.hidden=true;game.append(debugButton);
 let previousCamera=null;
 function jumpInvestigation(entry){
  if(!eng.debug.openInvestigation(entry.room,entry.id))return;
  dialog.close();renderingEnding=false;roomId='';render(true);
  const a=$room().actions.find(a=>a.id===entry.id);
  if(a.workshop?paperClose(a):a.trace?traceClose(a):physicalClose(a)){
   const back=btn('返回 F9 清单',inspect,'debug-investigation-back');
   body.querySelector('.os-world')?.append(back);
  }
 }

 function inspect(showVoices=false){
  if(!eng.debug.active)return;
  panel('隔离测试 · F9 退出并恢复正式进度','开发者模式',p=>{
   const s=$state();
   line(p,[$room().title+'  /  '+s.room,'第 '+s.act+' 幕','信任 '+s.trust,'记忆 '+Object.keys(s.memories).length,'结局 '+(s.ending||'未定')].join('　'),'note');
   const list=make('select','debug-select');list.setAttribute('aria-label','跳转场景');
   for(const [id,n] of Object.entries(eng.data.nodes))list.add(new Option(n.title+' · '+id,id,false,id===s.room));
   p.append(list,btn('跳转',()=>{
    if(!eng.debug.jump(list.value))return;
    dialog.close();renderingEnding=false;roomId='';render(true);
   }),btn('补齐八件随身物品',()=>{eng.debug.provision();render();inspect()}),btn('继续测试',()=>dialog.close(),'mini secondary'));
   p.append(btn('解锁全部 CG 与插图（测试）',()=>{if(eng.debug.unlockArt())overlay?.gallery?.('cg')}),
    btn('试播开场分镜',()=>playRough('intro',{after:()=>inspect()})),btn('试播鬼桥分镜',()=>playRough('bridge',{after:()=>inspect()})));
   const npcs=eng.debug.conversations(),voice=make('details','debug-catalog debug-voices'),voiceGrid=make('div','debug-investigation-grid');
   voice.append(make('summary','',`NPC 对话直达 · ${npcs.length} 处`),make('p','','查看对话、选择和触发条件。样板 NPC 可直接试剧情前后两种反应。'));
   const pretend=(e,mode,label)=>{
    const go=btn('',()=>{
     const out=eng.debug.openConversation(e.room,e.id,mode);
     if(out==='missing')return;
     dialog.close();renderingEnding=false;roomId='';render(true);
     const a=$room().actions.find(a=>a.id===e.id);
     if(out==='locked'){openMessage(e.label,a.hint||'按当前存档，前置条件还没有达成。');body.append(btn('返回 F9 清单',()=>inspect(true),'mini secondary'));}
     else interact({...a,_f9Voice:true});
    },'debug-investigation');
    go.dataset.talk=e.id+(mode?':'+mode:'');
    go.append(make('strong','',e.label+label),make('small','',e.place));voiceGrid.append(go);
   };
   for(const e of npcs.filter(e=>e.sample)){
    if(e.id==='paper_npc_sun')pretend(e,'before',' · 初见');
    pretend(e,'after',' · 解谜后');
   }
   for(const e of npcs.filter(e=>!e.sample))pretend(e,'',e.available?'':' · 有前置条件');
   voice.open=showVoices===true;voice.append(voiceGrid);p.append(voice);
   const entries=eng.debug.investigations(),catalog=make('section','debug-catalog');
   catalog.append(make('h3','',`全屏调查直达 · ${entries.length} 处`),make('p','','点击就传送并打开特写。每次重置该物件；不会动正式存档。'));
   const grid=make('div','debug-investigation-grid');
   for(const e of entries){
    const jump=btn('',()=>jumpInvestigation(e),'debug-investigation');
    jump.dataset.inspect=e.id;
    jump.append(make('strong','',e.label),make('small','',e.place+(e.lock?' · 机关':' · 物件')));
    grid.append(jump);
   }
   catalog.append(grid);p.append(catalog);
   for(const [label,values] of [
    ['出口',exits.map(e=>(e.key||'·').toUpperCase()+' '+nameOfNode(e.to)+(allowed(e)?'（通）':'（锁）'))],
    ['随身与任务物件',Object.keys(s.items).map(id=>nameOfItem(id)+' × '+s.items[id])],
    ['剧情标记',Object.keys(s.flags).filter(k=>s.flags[k])],
    ['已解机关与调查',Object.keys(s.seen).filter(k=>s.seen[k])],
    ['记忆',Object.values(s.memories).map(m=>m.title||m)]
   ]){p.append(make('div','group-label',label));line(p,values.join('、')||'暂无','caption')}
   p.append(btn('退出开发者模式',toggleDebug));
  });
 }
 function toggleDebug(){
  filmPlayer?.stop();filmPlayer=null;filmExit=null;
  clearTimeout(stepTimer);clearTimeout(moveTimer);travelling=false;game.classList.remove('walk-step','packing');
  stopLook();++popupRevision;access.open=false;
  if(dialog.open)dialog.close();
  if(!eng.debug.active)previousCamera={zoom:zoomAim,tilt,flatX,flatY,yaw:heading()};
  const active=eng.debug.toggle();
  debugButton.hidden=!active;renderingEnding=false;
  overlay?.reset();roomId='';roomSignature='';render(true);
  if(active){if(dialog.open)dialog.close();inspect()}
  else{
   const c=previousCamera;zoom=zoomAim=c.zoom;tilt=c.tilt;flatX=c.flatX;flatY=c.flatY;currentLook=c.yaw;
   if(!$state().sound)rain.pause();else if(rain.paused)void sound(true);updateScore();
   post('已恢复正式进度。');schedule();
  }
 }
 window.addEventListener('keydown',e=>{
  if(!window.LingfoBoot?.active)return;
  if(e.code==='Escape'&&filmExit){e.preventDefault();e.stopImmediatePropagation();filmExit();return}
  if(e.code==='F9'||e.key==='F9'){
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggleDebug();
  }else if(e.code==='Escape'&&(pointerLook.busy()||drag)){e.preventDefault();e.stopImmediatePropagation();stopLook()}
  else if(dialog.open&&dialog.classList.contains('notebook'))journalKey(e);
 },true);
 view.addEventListener('pointerdown',e=>{
  if(!window.LingfoBoot?.active||document.hidden||dialog.open||access.open||travelling||drag||!nav.gesture(e)||(e.pointerType!=='mouse'&&e.target.closest('button')))return;
  if($room()?.flat&&(zoom<=1||e.pointerType==='mouse'))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:heading(),tilt,fx:flatX,fy:flatY};
  view.classList.add('dragging');view.setPointerCapture(e.pointerId);e.preventDefault();
 });
 view.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if($room()?.flat){
   const ox=view.clientWidth*(.028+(zoom-1)*.33),oy=view.clientHeight*(.026+(zoom-1)*.33);
   flatX=Math.max(-ox,Math.min(ox,drag.fx+dx*.31));flatY=Math.max(-oy,Math.min(oy,drag.fy+dy*.25));
   game.style.setProperty('--flat-x',`${flatX}px`);game.style.setProperty('--flat-y',`${flatY}px`);position();
  }else{
   if(e.pointerType==='mouse'&&Math.hypot(dx,dy)>3)teach();
   if(camera()==='street'){
    tilt=pan.pitch(drag.tilt,dy/zoom,view.clientHeight);setHeading(pan.turn(drag.yaw,dx/zoom,view.clientWidth));
   }else setHeading(drag.yaw-dx*91/(zoom*Math.max(240,view.clientWidth)));
  }
 });
 function release(e){if(!drag||drag.id!==e.pointerId)return;drag=null;view.classList.remove('dragging');if(!$room()?.flat){eng.setYaw(heading());schedule()}}
 for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,release);
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target?.isContentEditable)return;
  if(!window.LingfoBoot?.active||dialog.open||overlay?.holdingMap?.()||e.defaultPrevented||travelling&&!["KeyM","KeyJ","Digit6","KeyI"].includes(e.code))return;
  if(e.code==='Escape'&&(pointerLook.busy()||drag)){e.preventDefault();stopLook();return}
  if(!e.repeat&&overlay?.key?.(e))return;
  if(['Equal','Minus','NumpadAdd','NumpadSubtract','Digit0'].includes(e.code)){e.preventDefault();changeZoom(e.code==='Digit0'?1:zoomAim+(['Equal','NumpadAdd'].includes(e.code)?.25:-.25));return}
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
  if(!window.LingfoBoot?.active||document.hidden||dialog.open||$state().ending)return;
  const oldVision=$state().vision,out=eng.tick(delta);if(out?.dialog||out?.message||$state().ending)response(out,{show:true});else if(oldVision!==$state().vision)render();else badges();
 },1500);
 window.LingfoBoot.onEnter(({mode})=>{
  render(true);
  if(!$state().ending&&!$state().shownIntro){game.classList.add('opening');eng.markIntro?.();reaction(false);if(mode==='new')playRough('intro',{record:true})}
  else if(!$state().flags.gate_tied&&!$state().ending)post('雨还没停。碰到雾圈可近看，右下角也能打开索引。');
  if($state().sound&&rain.paused)void sound(true);
 });
})();
