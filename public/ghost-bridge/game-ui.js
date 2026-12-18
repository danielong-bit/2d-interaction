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
  status.textContent=asText(message);status.classList.add('live');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>status.classList.remove('live'),5700);
 }
 function heading(){return pan.wrap(currentLook)}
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
  const layers=cornerLayers(activeArt.el).filter(x=>x.top>0?Math.abs(pan.delta(yaw,180))<66:Math.abs(pan.delta(yaw,0))<57);
  if(Math.abs(pan.delta(yaw,180))>104)return layers;
  const add=(tag,left,top,right,bottom)=>{
   const record=image('./art/shop-tile-'+tag+'.webp');
   if(record.state==='ready')layers.push({tag,el:record.el,left,top,right,bottom});
  };
  add('field',592,247,1182,641);
  if(level>=1.18&&Math.abs(pan.delta(yaw,180))<72&&
     pan.detailAllowed(w,matchMedia('(pointer: coarse)').matches,navigator.deviceMemory,navigator.connection?.saveData)){
   add('effigies',744,340,1050,544);
  }
  layers.sort((a,b)=>Number(!a.tag)-Number(!b.tag));
  return layers;
 }
 function paint(){
  const n=$room(),w=view.clientWidth,h=view.clientHeight;if(!n||!w||!h||!window.LingfoBoot?.active)return;
  const layers=shopLayers(w,Math.max(zoomAim,zoom),heading());
  const requested=activeArt;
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
  if(!n.flat&&ctx&&rec?.state!=='loading'){
   const standard=base!==roomArt(n,$state())?image(base):null;
   const substitute=rec?.state==='ready'?rec:standard?.state==='ready'?standard:image('./art/pano-bridge.webp');
   if(substitute?.state==='ready'){
    const moving=!!drag||settling||!!free?.edge||zoom!==zoomAim;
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
  }else if(n.flat&&(rec?.state==='failed'||!rec)){
   const sub=image('./art/pano-bridge.webp');
   if(sub?.state==='ready'){still.src=sub.el.src;still.classList.remove('under');board.hidden=true;fallback=true}
  }
  if(fallback)game.classList.add('fallback');else game.classList.remove('fallback');
  $('turn').hidden=!!n.flat;$('lookCenter').textContent=n.flat?'视野':`${Math.round(pan.wrap(heading()-(n.yaw??180)))%360}°`;
  $('lookCenter').title='重置视角 · 当前可水平旋转一整周';
  view.dataset.yaw=heading().toFixed(1);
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
 }
 function face(e){
  stopLook();access.open=false;
  const m=markers.find(m=>m.route?._eid===e._eid);
  if(!m)return;
  flatX=flatY=0;zoom=zoomAim=1;
  if(!$room().flat){
   tilt=Math.min(42,Math.max(-42,(m.v-.5)*180));
   setHeading(m.u*360,true);
  }
  schedule();view.focus({preventScroll:true});
  post(allowed(e)?'已对准「'+e.label+'」。点击字签或按 '+e._key+' 前往。':e.blocked||'这条路暂时不通。');
 }
 function position(w=view.clientWidth,h=view.clientHeight){
  const n=$room();if(!n||!w||!h)return;
  const occupied=[];
  const block=h-(w<=650?126:h<=480?68:90);
  // Preserve object anchors. Place fixed-room route signs around the
  // visible investigation points before measuring occlusion.
  const ordered=n.flat?[...markers.filter(m=>!m.route),...markers.filter(m=>m.route)]:markers;
  for(const m of ordered){
   let p;if(n.flat){
    const iw=activeArt?.el.naturalWidth||1600,ih=activeArt?.el.naturalHeight||900,k=zoom*Math.max(w*1.06/iw,h*1.06/ih);
    p={x:(w-iw*k)*.5+iw*k*m.u+flatX,y:(h-ih*k)*.5+ih*k*m.v+flatY};
   }else p=pan.point(m.u,m.v,heading(),tilt,w,h,zoom);
   const b=m.el,foot=b.offsetWidth*.5+9;
   // At reset magnification, a cropped fixed-room route gets a visible
   // border sign. It disappears during zoom just like other world markers.
   if(n.flat&&m.route&&zoom===1){
    const minX=foot+1,maxX=w-minX,minY=h*.24+1,maxY=block-1;
    const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
    const original=p;
    p={x:clamp(p.x,minX,maxX),y:clamp(p.y,minY,maxY)};
    const edge=p.x!==original.x||p.y!==original.y;
    const anchor=p;
    for(const [dx,dy] of [[0,0],[0,-45],[0,45],[-45,0],[45,0],[-45,-45],[45,-45],[-45,45],[45,45],[0,-90],[0,90],[-90,0],[90,0]]){
     const x=p.x+dx,y=p.y+dy;
     if(x>=minX&&x<=maxX&&y>=minY&&y<=maxY&&!occupied.some(q=>Math.abs(x-q.x)<44&&Math.abs(y-q.y)<44)){p={x,y};break}
    }
    const distance=Math.hypot(anchor.x-p.x,anchor.y-p.y);
    b.style.setProperty('--lead',distance+'px');
    b.style.setProperty('--bearing',Math.atan2(anchor.y-p.y,anchor.x-p.x)+'rad');
    occupied.push(p);b.classList.toggle('border-sign',edge);
   }else if(m.route){b.classList.remove('border-sign');b.style.removeProperty('--lead')}
   const show=!!p&&p.x>=foot&&p.x<=w-foot&&p.y>=h*.24&&p.y<=block;
   if(n.flat&&show&&!m.route)occupied.push(p);
   b.setAttribute('aria-hidden',String(!show));b.tabIndex=show?0:-1;
   if(show){b.classList.toggle('caption-above',p.y>block-54);b.style.left=`${p.x}px`;b.style.top=`${p.y}px`}
  }
  light();
  window.LingfoRitual?.apparition?.({node:n,state:$state(),view,pan,yaw:heading(),tilt,w,h,zoom,flatX,flatY,iw:activeArt?.el.naturalWidth,ih:activeArt?.el.naturalHeight});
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
  const tab=[],flatSlots={W:[.50,.50],A:[.23,.53],S:[.52,.72],D:[.77,.53]};
  for(const [i,e] of exits.entries()){
   const [fu,fv]=flatSlots[e._key]||[.70+(i%2)*.11,.61+(i%3)*.08];
   const u=Number.isFinite(e.u)?e.u:n.flat?fu:e.yaw/360;
   tab.push(marker(e.label||nameOfNode(e.to),e._key||'›',{u,v:e.v??(n.flat?fv:.56)},()=>travel(e),{exit:true,route:e,id:e._eid,blocked:e._blocked}));
  }
  const portrayed=acts.filter(a=>!a._blocked).sort((a,b)=>Number(Number.isFinite(b.u))-Number(Number.isFinite(a.u)));
  portrayed.forEach((a,i)=>{
   const spots=[[-.15,.62],[.14,.64],[-.27,.54],[.26,.53],[-.10,.73],[.16,.72]],at=spots[i]||[(i%2?1:-1)*(.32+.04*Math.floor((i-6)/2)),.48],base=(n.yaw??180)/360;
   const u=Number.isFinite(a.u)?a.u:(n.flat?.5:base)+at[0]*(n.flat?1:.57);
   tab.push(marker(a.label,'',{u,v:a.v??at[1]},()=>interact(a),{id:a.id}));
  });
  markersDOM.replaceChildren(...tab);
  routes.replaceChildren(...exits.map(e=>{
   const b=cart(e.label||nameOfNode(e.to),e._blocked?(asText(e.blocked)||'暂不能通行'):'对准此处的路标',e._key||'›',()=>face(e),{key:e._blocked?'锁':'定位'});
   b.dataset.route=e._eid;return b;
  }));
  hot.replaceChildren(...acts.map(a=>cart(a.label,hint(a),a.kind==='talk'?'言':a.kind==='puzzle'?'◇':'·',()=>interact(a),{action:true})));
  position();
 }
 function setHeading(y,save=false){
  currentLook=pan.wrap(y);if(save)eng.setYaw(currentLook);schedule();
 }
 function newLocation(n){
  stopLook();clearTimeout(reactionTimer);
  const arrival=$('arrival');
  clearTimeout(arrivalTimeout);arrival.classList.remove('arriving');void arrival.offsetWidth;
  arrival.classList.add('arriving');arrivalTimeout=setTimeout(()=>arrival.classList.remove('arriving'),3400);
  status.classList.remove('live');clearTimeout(toastTimer);
  reaction($state().vision||$state().sanity<55||n.id==='shop_gate'&&$state().visits?.shop_gate>1);
  roomId=n.id||$state().room;tilt=0;zoom=zoomAim=1;flatX=flatY=0;currentLook=Number.isFinite($state().yaw)?$state().yaw:n.yaw??180;
  game.style.setProperty('--flat-x','0px');game.style.setProperty('--flat-y','0px');
  activeArt=image(roomArt(n,$state()));game.dataset.room=roomId;game.classList.toggle('limited',!!n.flat);game.classList.toggle('indoor',!!n.indoor||!!n.flat);
  if(n.flat&&activeArt?.state==='ready'){still.src=activeArt.el.src;still.classList.remove('under');board.hidden=true}
  else if(!n.flat&&activeArt?.state==='ready')schedule();
  $('lookHint').textContent=n.flat?'点物件调查 · 选择路线':'中键切换环视 · 右键 / 触屏拖动';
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
  light();stepTimer=setTimeout(()=>{game.classList.remove('walk-step');schedule()},775);return true;
 }
 function travel(e){
  if(!e?.to||travelling||dialog.open)return;
  const m=markers.find(m=>m.route?._eid===e._eid);
  if(!canTravel(m)){
   m?.el.classList.remove('is-lit');
   if(m&&!allowed(e)&&readable(m.el))post(e.blocked||'此路暂时不通。');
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
  if(walkCue(e.key)){travelling=true;setTimeout(move,300)}else move();
 }
 function interact(a){
  if(!a)return;
  stopLook();reaction(true,a.kind==='talk'?'倾听':'细察');
  const out=eng.interact(a.id);
  response(out,{show:true,action:a});
  if(out?.ok&&!out.dialog&&!$state().ending&&(a.text||a.puzzle||a.choices))openAction(a);
 }
 function panel(kicker,title,fill){
  stopLook();access.open=false;
  const bag=kicker.startsWith('朱袋');
  dialog.classList.toggle('field-bag',bag);game.classList.toggle('packing',bag);
  if(!dialog.open)focusBefore=document.activeElement;
  ++popupRevision;dialog.classList.remove('close-look');
  dialog.classList.toggle('cutscene',kicker==='明灯传 · 结局'||kicker==='序幕 · 零点末班车');
  $('panelKicker').textContent=kicker||'';$('panelTitle').textContent=title||'调查';body.replaceChildren();
  fill(body);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;body.scrollTop=0;light();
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
  if(n.flat){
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
 function openAction(a,extra=''){
  if(!a)return;overlay?.observe?.(a);
  if(a.ritual||a.kind==='ending'||a.kind==='puzzle')reaction(true,a.ritual?'惊觉':'辨认');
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
     const token=typeof c.once==='string'?c.once:(c.once===true||c.effect&&!c.repeat)?`${a.id}#${i}`:null;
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
   for(const e of exits){const row=make('div','tile');row.append(make('strong','',e.label||nameOfNode(e.to)),make('small','',e._blocked?(asText(e.blocked)||'暂不可通行'):'放下舆图再步行前往'));links.append(row)}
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
   line(p,'全景中按一下鼠标中键，移动鼠标即可环视。再按中键或 Esc 退出。也可右键拖动，或按左右方向键转头。固定画面不会旋转。W / A / S / D 只在画面上对应字签亮起时生效。左键点字签走路，点雾圈近看。');
   line(p,'滚轮、＋／－ 可放大与缩小，点倍率立即复位。');
   line(p,'手机拖动画面转身，点字签走路，点雾圈调查。没看到想找的出口或物件？展开右下角场景索引，选择路线即可回到路标前。近看和交谈时不会误走进下一间。');
   line(p,'M 展开或放下舆图 · Esc 收起 · 1–5 换物 · 6 或 I 行囊 · J 手记 · V 灵视 · C 呼唤玄猫');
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
 const mode=()=>{const result=eng.toggleVision();if(result?.ok)reaction(!!$state().vision);return result};
 $('vision').onclick=()=>response(mode());$('sound').onclick=()=>void sound(rain.paused);$('cat').onclick=()=>response(eng.cat(),{show:true});
 overlay=window.LingfoOverlay?.mount?.({eng,open:panel,body,post,render,artUrl:prefix,document,openInventory:inventory,inDialog:()=>dialog.open});
 if(overlay)game.classList.add('has-overlay');
 $('map').onclick=()=>overlay?.map?overlay.map():mapView();$('inventory').onclick=()=>overlay?.inventory?overlay.inventory():inventory();
 $('journal').onclick=$('heroReaction').onclick=journal;$('help').onclick=help;access.addEventListener('toggle',()=>{if(access.open)stopLook();schedule()});
 $('close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{if(dialog.open)return;dialog.classList.remove('field-bag');game.classList.remove('packing');schedule();if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});else view.focus({preventScroll:true})});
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
 let free=null,edgeFrame=0,hintTimer=0,taught=false,motionTimeout=0,settling=false;
 try{taught=localStorage.getItem('lingfo.look-tip.v1')==='seen'}catch{}
 function teach(){
  if(taught)return;
  taught=true;try{localStorage.setItem('lingfo.look-tip.v1','seen')}catch{}
  $('mouseLesson').hidden=false;
  hintTimer=setTimeout(()=>{$('mouseLesson').hidden=true},4100);
 }
 function stopLook(){
  if(free||drag){
   const id=drag?.id;
   if(!$room()?.flat&&game.dataset.room===$state().room)eng.setYaw(heading());
   drag=free=null;
   if(id!=null&&view.hasPointerCapture(id))view.releasePointerCapture(id);
   view.classList.remove('dragging','free-look');cancelAnimationFrame(edgeFrame);edgeFrame=0;
   schedule();
  }
  clearTimeout(hintTimer);$('mouseLesson').hidden=true;
 }
 function drift(t){
  edgeFrame=0;if(!free||!free.edge)return;
  const delta=Math.min(45,t-free.time);free.time=t;
  setHeading(heading()+free.edge*delta*.095/zoom);
  edgeFrame=requestAnimationFrame(drift);
 }
 const canLook=()=>window.LingfoBoot?.active&&!document.hidden&&!dialog.open&&!access.open&&!travelling&&!overlay?.holdingMap?.()&&!$room()?.flat;
 window.addEventListener('mousedown',e=>{if(e.button===1&&window.LingfoBoot?.active)e.preventDefault()},true);
 window.addEventListener('auxclick',e=>{if(e.button===1&&window.LingfoBoot?.active)e.preventDefault()});
 window.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||!window.LingfoBoot?.active)return;
  if(e.button!==1){
   if(free&&(e.button===2||e.target.closest('button,summary')))stopLook();
   return;
  }
  e.preventDefault();const on=!!free;stopLook();
  if(on||!canLook()||!view.contains(e.target))return;
  view.focus({preventScroll:true});free={x:e.clientX,y:e.clientY,edge:0};
  view.classList.add('free-look');
 },true);
 window.addEventListener('pointermove',e=>{
  if(!free||e.pointerType!=='mouse')return;
  if(!canLook()){stopLook();return}
  const dx=e.clientX-free.x,dy=e.clientY-free.y;
  if(!dx&&!dy)return;
  free.x=e.clientX;free.y=e.clientY;
  const w=view.clientWidth;
  // Pan like a camera, with continuous horizontal turning at either screen edge.
  tilt=pan.pitch(tilt,-dy/zoom,view.clientHeight);setHeading(pan.turn(heading(),-dx*1.6/zoom,w));
  settling=true;clearTimeout(motionTimeout);motionTimeout=setTimeout(()=>{settling=false;schedule()},130);
  free.edge=e.clientX<10?-1:e.clientX>w-10?1:0;
  if(free.edge&&!edgeFrame){free.time=performance.now();edgeFrame=requestAnimationFrame(drift)}
 });
 window.addEventListener('blur',stopLook);
 window.addEventListener('pagehide',stopLook);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopLook()});
 document.addEventListener('pointerleave',()=>{if(free)stopLook()});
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
   tilt=pan.pitch(drag.tilt,dy/zoom,view.clientHeight);setHeading(pan.turn(drag.yaw,dx/zoom,view.clientWidth));
  }
 });
 function release(e){if(!drag||drag.id!==e.pointerId)return;drag=null;view.classList.remove('dragging');if(!$room()?.flat){eng.setYaw(heading());schedule()}}
 for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,release);
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target?.isContentEditable)return;
  if(!window.LingfoBoot?.active||dialog.open||overlay?.holdingMap?.()||e.defaultPrevented)return;
  if(e.code==='Escape'&&(free||drag)){e.preventDefault();stopLook();return}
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
  if(!$state().ending&&!$state().shownIntro){game.classList.add('opening');post('雨夜入镇。点雾圈调查，按亮起的字签走。');eng.markIntro?.();reaction(false)}
  else if(!$state().ending)post('雨还没停。碰到雾圈可近看，右下角也能打开索引。');
  if($state().sound&&rain.paused)void sound(true);
 });
})();
