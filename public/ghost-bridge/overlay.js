(function(root){
 'use strict';
 const NS='http://www.w3.org/2000/svg',hotbarSize=5,starts=['item_oil_lamp',null,null,null,null];
 const field=id=>root.LingfoFieldItems.includes(id);
 const short={item_oil_lamp:'油灯',item_bronze_ruler:'法尺',item_red_umbrella:'红伞',item_cat_bell:'引灵铃',item_tea:'粗茶',item_lamp_oil:'灯油',item_healing_powder:'止血散',item_herbal_soup:'安神汤'};
 const equipment=new Set(['item_oil_lamp','item_bronze_ruler','item_red_umbrella','item_cat_bell']);
 const people=['lin','zhao','geng','doctor','shop','shen','jiang','monk','bride'];
 const peopleNames=['林小盏与玄猫','赵师傅','老耿','孙大夫','孙掌柜','沈先生与小梁','船夫老蒋','智净法师','无面新娘'];
 const portraits={linxiaozhan:'lin',zhijing:'monk',sun:'shop',apothecary:'doctor'};
 const ends=['true','normal','bad'],catalog=root.LingfoArtCatalog;
 const marks={
  gate:[45,86,'牌坊'],street:[45,53,'十字路口'],street_north:[45,33,'大街北口'],alley:[26,72,'夾巷'],doctor:[12,61,'百草堂'],
  school:[15,43,'學校'],house:[16,19,'老宅外院'],temple:[50,15,'古寺山門'],
  bridge:[69,47,'鬼橋'],grave:[87,24,'亂葬崗'],shop:[83,61,'紙紮街'],lin:[64,75,'林家'],pier:[91,82,'渡口']
 };
 const own=(obj,key)=>!!obj&&Object.hasOwn(obj,key);
 function slotsOf(state,known){
  const a=Array.isArray(state?.hotbar)?state.hotbar:starts;
  return Array.from({length:hotbarSize},(_,i)=>typeof a[i]==='string'&&field(a[i])&&own(known,a[i])?a[i]:null);
 }
 function assignSlot(state,known,index,id){
  if(!Number.isInteger(index)||index<0||index>=hotbarSize||id!==null&&(!field(id)||!own(known,id)||!(state.items?.[id]>0)))return false;
  const bar=slotsOf(state,known);
  if(id)for(let i=0;i<bar.length;i++)if(bar[i]===id)bar[i]=null;
  bar[index]=id;state.hotbar=bar;return true;
 }
 function presentItems(state,known){
  const active=Object.keys(state.items||{}).filter(id=>own(known,id)&&state.items[id]>0);
  const used=Object.keys(state.used||{}).filter(id=>own(known,id)&&state.used[id]>0);
  return {active,used};
 }
 function district(id){
  if(own(marks,id))return id;
  if(id==='hall')return 'temple';
  return Object.keys(marks).find(key=>typeof id==='string'&&id.startsWith(key+'_'))||null;
 }
 function exitDirection(exit,index,room,yaw){
  const base=room?.yaw??180,k=String(exit.key||'').toLowerCase().replace(/^key/,'');
  if(room?.flat){
   if(k==='s')return ['↓','身后'];
   if(Number.isFinite(exit.u))return exit.u<.39?['←','画面左侧']:exit.u>.61?['→','画面右侧']:['↑','画面前方'];
  }
  const fallback={w:0,a:-90,s:180,d:90}[k]??(index===0?0:index%2===1?-67:67);
  const angle=Number.isFinite(exit.u)?exit.u*360:Number.isFinite(exit.yaw)?exit.yaw:base+fallback;
  const rel=((angle-(Number.isFinite(yaw)&&!room?.flat?yaw:base))%360+360)%360;
  return [['↑','前方'],['↗','右前'],['→','右侧'],['↘','右后'],['↓','身后'],['↙','左后'],['←','左侧'],['↖','左前']][Math.round(rel/45)%8];
 }
 function galleryData(eng){
  const c=eng.codex||{},s=eng.state||{},data=eng.data||{};
  return {
   places:Object.values(data.nodes||{}).filter(n=>n.art&&(s.visited?.[n.id]===true||c.scenes?.[n.id]===true)),
   people:[...people,...(catalog?['echo']:[])].map((id,i)=>({id,i,name:catalog?.profile(id)?.name||peopleNames[i],open:id==='lin'||catalog?.preview(eng)||c.people?.[id]===true})),
   cg:catalog?.scenes(eng)||[],
   endings:ends.map(id=>({id,entry:c.endings?.[id]===true||s.ending===id?data.endings?.[id]||null:null}))
  };
 }
 const paths={
  coin:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM9 9h6v6H9Z',empty:'M12 4 20 12 12 20 4 12 12 4Z M9 12h6', bag:'M8 3h8l-2 5h-4L8 3Z M10 8C6 10 4 14 5 18s13 4 14 0-1-8-5-10M8 11h8M10 12l-1 4m5-4 1 4',
  book:'M3 5c4-.9 6-.7 9 2 3-2.7 5-2.9 9-2v14c-4-.8-6-.4-9 2-3-2.4-5-2.8-9-2V5Zm9 2v14M5.5 8.5c1.5 0 3 .4 4 1.1m5 .6c1.3-1 2.5-1.4 4.1-1.4',
  lock:'M7 11h10v8H7v-8Zm2 0V8a3 3 0 0 1 6 0v3m-3 4v2',
  lamp:'M8 8V5a4 4 0 0 1 8 0v3m-8 3 1-3h6l1 3 1 7H7l1-7Zm-2 7h12v3H6v-3Zm6-5c2 1 1 3 0 4-1-1-2-3 0-4Z',
  bell:'M6 16c2-2 1-5 3-8l1-2h4l1 2c2 3 1 6 3 8H6Zm3 2c.8 2.5 5.2 2.5 6 0M11 4h2',
  ruler:'m4 16 12-12 4 4L8 20l-4-4Zm8-8 2 2m-5 1 2 2m-5 1 2 2',
  umbrella:'M3 11a9 9 0 0 1 18 0c-3-1.6-5-1.3-9 0-4-1.3-6-1.6-9 0Zm9 0v7c0 3 5 3 5 0M12 2v1',
  tea:'M5 10h12v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4v-5Zm12 1h3c2 0 1 5-3 5M9 4c-1 2 1 2 0 4m4-4c-1 2 1 2 0 4',
  flask:'M9 3h6v3h-1v4c0 1 4 2 4 4v5c-2 2-10 2-12 0v-5c0-2 4-3 4-4V6H9V3Zm-2 12h10',
  paper:'M6 3h9l3 4v14H6V3Zm9 0v5h3m-9 4h6m-6 4h5',
  key:'M11 9a4 4 0 1 1-1-3c1 1 1 2 1 3Zm-1 3 8 8 2-2-2-2 1-1-2-2-1 1-3-3'
 };
 function itemGlyph(id){
  if(!id)return 'empty';
  return ({item_oil_lamp:'lamp',item_copper:'coin',item_red_umbrella:'umbrella',item_bronze_ruler:'ruler',item_tea:'tea'})[id]||
   (/bell/.test(id)?'bell':/key/.test(id)?'key':/oil|powder|soup/.test(id)?'flask':'paper');
 }
 function mount({eng,open,body,post,render,artUrl,document:doc=root.document,inDialog=()=>false,replayCG}){
  const host=doc?.getElementById('immersiveHud');if(!host||!eng||typeof open!=='function')return null;
  const slotsPainted=[],refs=[],bagTab={value:'active'},bookTab={value:'places'},held=root.LingfoHeld?.attach({doc,eng});
  const h=(tag,cls,word)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(word!==undefined)el.textContent=word;return el};
  const btn=(word,fn,cls='folio-button')=>{const b=h('button',cls,word);b.type='button';b.addEventListener('click',fn);return b};
  const svg=(tag,attrs={})=>{const el=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el};
  const icon=(name)=>{const el=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true',class:'folio-icon'});el.append(svg('path',{d:paths[name]||paths.paper}));return el};
  const name=id=>{const item=eng.data.items?.[id];return typeof item==='string'?item:item?.label||item?.title||id};
  const routeName=id=>eng.data.nodes?.[id]?.title||eng.data.nodes?.[id]?.name||'未识地点';
  function pane(kind,title,fill){
   open(kind,title,parent=>{const surface=h('section','folio-panel');fill(surface);(parent||body).append(surface)});
  }
  function apply(id){
   const n=eng.state.items?.[id]||0;
   if(!id)return post('这是个空快捷位。可在行囊里放入物件。');
   if(!n)return post('「'+name(id)+'」已用尽；补到同一物件就能继续使用。');
   const out=eng.isConsumable?.(id)?eng.consume(id):equipment.has(id)?eng.equip(id):null;
   if(!out)return;
   if(out.ok)held?.select(id,eng.isConsumable?.(id)?'consume':'equip');
   if(out.message)post(out.message);render?.();update();return out;
  }
  function swap(i,id){
   if(assignSlot(eng.state,eng.data.items,i,id)){eng.save?.();update();return true}
   return false;
  }
  function tablist(el,tab,list,refresh){
   const tabs=h('div','folio-tablist');
   for(const [id,title] of list){const b=btn(title,()=>{tab.value=id;refresh()},'folio-tab');b.setAttribute('aria-pressed',String(tab.value===id));tabs.append(b)}
   el.append(tabs);
  }
  let layer='',lastSwitch=-Infinity;
  const details={
   copper:'民国年号只剩半圈，钱孔里还沾着湿泥。',paper_money:'一摞给亡者的纸钱。',needle:'针尖蘸朱砂，细线从针眼穿过。',watch_pass:'巡夜人留下的通行凭据。',wish_ledger_page:'许愿人的名字挤在残破的纸页上。',cracked_tablet:'从牌面裂到木座的一道缝。',rusty_iron_key:'锈斑掩住了钥匙齿间的凹口。',cinnabar_talisman:'黄纸上残留着朱砂的气味。',boat_letter:'信已写好，始终没能寄出去。',ferry_stub:'纸边浸了水，依稀可辨渡口的印章。',red_thread:'细看之下，线仍连着。',chalk:'粉笔只剩一小截，白灰落在掌心。',shen_pass:'沈先生签下名字的值夜凭据。',monk_sutra:'破损的经页间写满了批注。',monk_confession:'智净藏在手记里的忏悔。',monk_map:'图上记着古寺封印的位置。',incense:'还没烧完的半支香。',bride_thread:'红绳末端有刚解开的结痕。',soul_bell:'沉甸甸的镇魂铃，铃身刻着旧纹。',buddha_key:'钥身刻着佛纹，触手冰凉。',monk_name_strip:'纸上反复描着同一个名字，阿雾。',monk_knot:'僧结上的绳股已经磨得发亮。',post_key:'钥首镂着一朵梅花。带着它去十字路口，调查梅花寄存柜。',music_box:'雕花底板上有四枚簧片的印迹，暗格里似乎藏着什么。'
  };
  const solved=()=>eng.state.flags.rain_music_open||eng.state.items.item_post_key||eng.state.seen.music_solution;
  function music(){
   layer='';
   pane('朱袋 · 盒底刻字','檐雨八音盒',el=>{
    const answer=[],notes={rain:'雨滴',bell:'铜铃',cat:'猫叫'};
    el.append(h('p','tune-hint','「雨滴先到，铜铃应了一声。猫叫过后，雨又落了。」'));
    const status=h('p','tune-result','照着刻字，依次按动四次簧片。');status.setAttribute('aria-live','polite');
    const row=h('div','tune-row'),buttons=h('div','tune-notes');
    row.append(held.thumbnail('item_music_box'),buttons);
    const reset=()=>{answer.length=0;status.textContent='再听一次。'};
    for(const [id,label] of Object.entries(notes))buttons.append(btn(label,()=>{
     if(answer.length===4)reset();
     answer.push(id);status.textContent=answer.map(k=>notes[k]).join(' · ');
     if(answer.length<4)return;
     const out=eng.solveMusic(answer);
     status.textContent=out.message;
     if(out.ok){buttons.replaceChildren(held.thumbnail('item_post_key'));render();update()}
    },'folio-button reed'));
    el.append(row,status,btn('返回任务物件',inventory,'folio-button folio-back'));
    buttons.append(btn('重来',reset,'folio-button'));
   });
  }
  function itemDetails(id){
   if(!eng.state.items?.[id])return inventory();
   layer='';
   const kind=eng.isConsumable?.(id)?'补给':equipment.has(id)?'装备':'任务物件';
   pane('朱袋 · '+kind,name(id),el=>{
    const visual=h('div','folio-relic');visual.append(held?.thumbnail?.(id)||icon(itemGlyph(id)),h('span','',name(id)+' × '+eng.state.items[id]));el.append(visual);
    if(!field(id)){
     const opened=id==='item_music_box'&&solved();
     el.append(h('p','quest-info',opened?'暗格已空。梅花铜钥能打开十字路口的寄存柜。':details[id.slice(5)]));
     if(id==='item_music_box'&&!opened)el.append(btn('破解八音盒',music,'folio-button crack'));
     else el.append(h('p','folio-muted','调查对应场景时自动识别。'));
    }else{
     el.append(btn(kind==='装备'?'装备此物':'使用一件',()=>{const res=apply(id);if(res?.ok)doc.getElementById('panel').close()}));
     el.append(h('h3','folio-h3','分配快捷键 · 再点原位可移除'));
     const keys=h('div','folio-assign');slotsOf(eng.state,eng.data.items).forEach((other,i)=>{
      const b=btn('',()=>{if(swap(i,other===id?null:id))itemDetails(id)},'folio-key');b.append(h('strong','',String(i+1)),h('span','',other?name(other):'空位'));b.setAttribute('aria-pressed',String(other===id));keys.append(b);
     });el.append(keys);
    }
    el.append(btn('回到行囊',inventory,'folio-button folio-back'));
   });
  }
  function inventory(){
   const {active,used}=presentItems(eng.state,eng.data.items),gear=active.filter(field),tasks=active.filter(id=>!field(id));
   layer=bagTab.value;
   pane('朱袋 · 心上行囊','行囊',el=>{
    tablist(el,bagTab,[['active','随身 '+gear.length],['quests','任务物件 '+tasks.length],['used','已用 '+used.length]],inventory);
    if(layer==='used'){
     if(!used.length)el.append(h('p','folio-muted','还没有消耗或交出的物件。'));
     for(const id of used){const row=h('div','folio-item');row.append(held?.thumbnail?.(id)||icon(itemGlyph(id)),h('span','',name(id)),h('small','',`已用 × ${eng.state.used[id]}`));el.append(row)}
     return;
    }
    const upper=layer==='active';
    const hint=btn(upper?'滚轮向下 ↓  任务物件':'滚轮向上 ↑  随身物品',()=>flip(upper),'layer-hint');
    hint.title=upper?'Page Down · 展开任务物件':'Page Up · 返回随身物品';el.append(hint);
    const contents=h('div',upper?'loose-gear':'quest-grid');el.append(contents);
    if(!upper&&!tasks.length)contents.append(h('p','folio-muted','还没有收起的任务物件。牌坊檐下似乎有只木盒。'));
    for(const id of upper?gear:tasks){
     const b=btn('',()=>itemDetails(id),upper?'folio-item loose':'quest-card');
     b.setAttribute('data-id',id);
     b.append(held?.thumbnail?.(id)||icon(itemGlyph(id)),h('strong','',name(id)),h('small','',upper?(eng.state.equipped===id?'手持中':`× ${eng.state.items[id]}`):id==='item_music_box'?(solved()?'已破解 · 查看':'查看 · 可破解'):'查看 × '+eng.state.items[id]));
     contents.append(b);
    }
    if(upper)el.append(h('p','folio-muted','轻触实物取用或分配快捷键。'));
   });
  }
  const sheet=doc.getElementById('panel');
  const browsing=()=>sheet?.open&&sheet.classList.contains('field-bag')&&['active','quests'].includes(layer);
  function flip(down){
   if(!browsing()||down!==(layer==='active'))return;
   bagTab.value=down?'quests':'active';inventory();
   body.querySelector('.folio-tab[aria-pressed=true]')?.focus({preventScroll:true});
  }
  sheet?.addEventListener('wheel',e=>{
   if(!browsing()||e.ctrlKey||!e.deltaY)return;
   const down=e.deltaY>0;
   if(performance.now()-lastSwitch<320){e.preventDefault();return}
   if((down&&layer==='active'&&body.scrollTop+body.clientHeight>=body.scrollHeight-3)||(!down&&layer==='quests'&&body.scrollTop<2)){
    e.preventDefault();lastSwitch=performance.now();flip(down);
   }
  },{passive:false});
  root.addEventListener?.('keydown',e=>{
   if(!sheet?.open||!sheet.classList.contains('field-bag')||e.ctrlKey||e.altKey||e.metaKey)return;
   if(['Digit6','Numpad6','KeyI'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)sheet.close()}
   else if(browsing()&&['PageDown','PageUp'].includes(e.code)){e.preventDefault();flip(e.code==='PageDown')}
  },true);
  function photo(parent,art,label,full=false){
   const url=artUrl?.(art);if(!url){parent.append(h('div','folio-locked','未有影像'));return}
   if(typeof art==='object'&&Number.isFinite(art.cell)){
    const n=h('div',full?'folio-photo large':'folio-photo');const x=art.cols||art.columns||3,y=art.rows||3;
    n.style.backgroundImage=`url("${url}")`;n.style.backgroundSize=`${x*100}% ${y*100}%`;
    n.style.backgroundPosition=`${(art.cell%x)*100/Math.max(1,x-1)}% ${Math.floor(art.cell/x)*100/Math.max(1,y-1)}%`;n.setAttribute('role','img');n.setAttribute('aria-label',label);parent.append(n);return;
   }
   const im=h('img',full?'folio-photo large':'folio-photo');im.alt=label;im.loading=full?'eager':'lazy';im.decoding='async';im.src=url;parent.append(im);
  }
  function portrait(parent,p,full=false){
   if(p.id==='echo'){photo(parent,'wandering-effigy.webp',p.name,full);return}

   if(p.id==='lin'&&full){
    const row=h('div','folio-lin pair');
    for(const pose of ['neutral','alarmed']){
     const pic=h('img','');pic.alt=pose==='neutral'?'林小盏 · 夜行':'林小盏 · 灵视';
     pic.src=artUrl('lin-portrait-'+pose+'.webp');row.append(pic);
    }
    parent.append(row);return;
   }
   const im=h('span','folio-portrait'+(full?' large':''));im.style.backgroundPosition=`${(p.i%3)*50}% ${Math.floor(p.i/3)*50}%`;im.setAttribute('role','img');im.setAttribute('aria-label',p.name);parent.append(im);
  }
  function plate(title,fill,note){
   pane('图鉴 · 已收录',title,el=>{fill(el);if(note)el.append(h('p','folio-muted',note));el.append(btn('返回图鉴',gallery,'folio-button folio-back'))});
  }
  function gallery(to){
   if(typeof to==='string')bookTab.value=to;
   const data=galleryData(eng);
   pane('雨夜剪影 · 过目存痕','图鉴',el=>{
    tablist(el,bookTab,[['places','地方'],['people','角色'],...(catalog?[['cg','CG 与插画']]:[]),['endings','结局剪影']],gallery);
    if(catalog?.preview(eng))el.append(h('p','folio-muted catalog-preview','F9 预览：只在本次开发者模式显示全部已接入素材。'));
    const grid=h('div','folio-gallery');
    function card(title,shown,listener){
     const box=btn('',listener,'folio-card');shown(box);box.append(h('strong','',title));grid.append(box);
    }
    function lock(label){const box=h('div','folio-card locked');const top=h('div','folio-locked');top.append(icon('lock'));box.append(top,h('strong','',label));grid.append(box)}
    if(bookTab.value==='places'){
     for(const n of data.places)card(n.title,p=>photo(p,n.art,n.title),()=>plate(n.title,p=>photo(p,n.art,n.title,true),n.desc));
     if(data.places.length<Object.keys(eng.data.nodes).length)lock('其余地点尚未到访');
    }else if(bookTab.value==='people')for(const p of data.people){
     if(p.open)card(p.name,d=>portrait(d,p),()=>character(p));else lock('尚未相遇');
    }else if(bookTab.value==='cg'){
     for(const e of data.cg){
      if(!e.open){lock(e.pending?e.name+' · 尚未接入':e.name);continue}
      card(e.name,p=>photo(p,e.file||e.poster,e.name),()=>pane('图鉴 · '+e.kind,e.name,g=>{
       if(e.film&&replayCG){
        photo(g,e.file,e.name,true);g.append(btn('播放分镜',()=>replayCG(e.film,()=>gallery('cg'))));
       }else if(e.motion){
        const player=h('video','catalog-media');player.src='./art/'+e.motion;player.controls=true;player.playsInline=true;g.append(player);
       }else photo(g,e.file,e.name,true);
       if(e.intro)g.append(h('p','folio-muted',e.intro));
       g.append(btn('返回 CG 与插画',()=>gallery('cg'),'folio-button folio-back'));
      }));
     }
    }else for(const {entry} of data.endings){
     if(entry)card(entry.title,p=>photo(p,entry.art,entry.title),()=>plate(entry.title,p=>photo(p,entry.art,entry.title,true),entry.text));else lock('尚未见到的结局');
    }
    el.append(grid);
   });
  }
  function character(p){
   const data=catalog?.profile(p.id);
   if(!data){plate(p.name,g=>portrait(g,p,true),'你已与此人相遇。');return}
   const works=data.works||[{id:'base',name:p.name+' · 现有肖像'}];
   pane('图鉴 · 角色档案',data.name,el=>{
    const profile=h('section','catalog-person');
    const face=h('div','catalog-person-face');portrait(face,p);
    const copy=h('div','catalog-person-copy');copy.append(h('h3','folio-h3',data.role),h('p','',data.bio));
    profile.append(face,copy);el.append(profile,h('h3','folio-h3','人物图库'));
    const imgs=h('div','folio-gallery');
    for(const work of works){
     const b=btn('',()=>pane('图鉴 · '+p.name,work.name,g=>{
      if(work.file)photo(g,work.file,work.name,true);else portrait(g,p,true);
      g.append(btn('返回 '+p.name+' 的图库',()=>character(p),'folio-button folio-back'));
     }),'folio-card');
     if(work.file)photo(b,work.file,work.name);else portrait(b,p);
     b.append(h('strong','',work.name));imgs.append(b);
    }
    el.append(imgs,btn('返回角色一览',()=>gallery('people'),'folio-button folio-back'));
   });
  }
  function map(){
   if(held?.isMap()){held.lower();return}
   held?.begin();
   const s=eng.state,here=eng.room()||{},near=here.exits||[],current=district(s.room),vis=s.visited||{};
   const districts=new Set(Object.keys(vis).filter(k=>vis[k]===true).map(district).filter(Boolean));
   const connected=new Set(near.map(e=>district(e.to)).filter(Boolean)),known=new Set([...districts,...connected,current].filter(Boolean));
   const graph=svg('svg',{class:'folio-map',viewBox:'0 0 640 372',role:'img','aria-label':'民國廿三年秋 · 靈佛鎮全境輿圖。朱印標示身處，墨點標示到訪。','data-spirit':String(!!s.vision)});
   const point=k=>[marks[k][0]*6.4,marks[k][1]*3.72];
   // Ink landscape remains visible when few districts have been discovered.
   const ink=(cls,d)=>graph.append(svg('path',{class:cls,d}));
   const litho=root.LingfoLitho;litho?.decorate(graph,svg);
   ink('map-lane','M149 95Q182 147 242 164T351 228L338 286 289 325M99 161Q195 198 278 193T396 191M172 270q4-50 28-78t33-83M325 53l-32 77-6 65-18 43 20 84M398 288q18-25 25-66t-14-106');
   function hamlet(x,y,scale){
    const cottages=svg('g',{transform:'translate('+x+' '+y+') scale('+scale+')',class:'map-houses'});
    cottages.append(svg('path',{d:'M0 8l12-8h16l7 8H15l-3-8m-9 7v10h29V9M15 8v9m-9 0v-6h4v6m9-6h9m-9 3h9M37 4l9-8h14l6 8H49l-3-8m-6 6v13h23V4m-14 0v11m-7-7h4v7m8-8h5m-5 4h5M22 26l10-6h14l8 7-21-1-1-6m-8 6v10h26V26m-17 0v10m-6-6h3v6m6-6h11m-11 3h11'}));
    graph.append(cottages);
   }
   for(const [x,y,k] of [[172,105,.82],[203,209,.74],[320,143,.74],[363,105,.62],[502,106,.7],[337,204,.8],[224,291,.7],[109,188,.66],[531,168,.64],[359,308,.54],[195,71,.6],[91,306,.57]])hamlet(x,y,k);
   for(const [x,y] of [[53,177],[60,184],[67,177],[250,103],[262,111],[454,51],[440,60],[600,144],[587,152],[135,244],[126,235],[322,305],[336,311],[347,305],[221,266],[211,263],[46,308],[56,302],[390,234]]){
    ink('map-ridge','M'+x+' '+y+'v-17l-5 7 4-1-7 8 8-4 7 4-6-8 3 1-4-7');
   }
   graph.append(svg('path',{class:'map-contour',d:'M20 95Q66 31 155 23T291 29m-251 95q70-40 113-42t135-15M397 28q93 12 136-2M73 312q72-32 132-28t168 45'}));
   litho?.annotate(graph,svg,known);
   const links=new Set();
   for(const n of Object.values(eng.data.nodes)){
    const a=district(n.id);if(!known.has(a)||!districts.has(a)&&a!==current)continue;
    for(const e of n.exits||[]){
     const b=district(e.to);if(!known.has(b)||a===b||n.id!==s.room&&(!districts.has(a)||!districts.has(b)))continue;
     const edge=[a,b].sort().join('/');if(links.has(edge))continue;
     links.add(edge);const [x,y]=point(a),[X,Y]=point(b);
     graph.append(svg('path',{class:'map-link'+(districts.has(b)?'':' unknown'),d:`M${x} ${y}Q${(x+X)*.5+9} ${(y+Y)*.5-6} ${X} ${Y}`}));
    }
   }
   for(const k of known){
    const [x,y]=point(k),at=k===current,visited=districts.has(k);
    if(at){
     const stamp=svg('g',{class:'map-current-seal',transform:`translate(${x} ${y}) rotate(-8)`});
     stamp.append(svg('rect',{x:-11,y:-9,width:22,height:18,rx:.5}));
     const mark=svg('text',{x:0,y:2});mark.textContent='身處';stamp.append(mark);graph.append(stamp);
    }else graph.append(svg('circle',{cx:x,cy:y,r:visited?4.4:3.6,class:visited?'map-dot':'map-unknown'}));
    const t=svg('text',{x,y:y-16,class:'map-label'+(at?' here':'')});t.textContent=marks[k][2];graph.append(t);
   }
   pane('靈佛鎮公所 · 石印本','民國廿三年秋 · 靈佛鎮全境輿圖',el=>{
    el.classList.add('litho-content');
    const stamp=h('div','litho-office-seal');stamp.setAttribute('aria-label','靈佛鎮公所印');
    for(const word of ['公','靈','所','佛','印','鎮']){const cell=h('span','',word);cell.setAttribute('aria-hidden','true');stamp.append(cell)}
    el.append(stamp);
    const lead=h('div','folio-where');lead.append(h('b','','身處'),h('strong','',routeName(s.room)),h('small','',`至此 ${s.visits?.[s.room]||1} 回`));
    const paper=h('div','folio-paper');paper.append(graph);el.append(lead,paper,h('p','folio-muted','朱印誌所處，墨點誌舊遊，虛線誌未至。'));
    const routes=h('div','folio-route-list');
    near.forEach((e,i)=>{
     const [arrow,dir]=exitDirection(e,i,here,s.yaw),key=String(e.key||'').toUpperCase(),blocked=e.disabled||e.locked||!eng.allow(e.need||[]);
     const row=h('div','folio-route'+(blocked?' blocked':''));
     const needle=svg('svg',{viewBox:'0 0 24 24',class:'litho-ink-arrow','aria-hidden':'true'});
     const stroke=svg('g',{transform:`rotate(${litho?.arrow(arrow)??0} 12 12)`});
     stroke.append(svg('path',{d:'M2 12q8-3 16 0l-4-5 1-1 8 6-8 6-1-1 4-4q-9-1-16 0Z'}));needle.append(stroke);
     const seen=!!vis[e.to], ink=litho?.statusLine(key,dir,blocked,seen)??`${key} ${dir} ${blocked?'前路受阻':seen?'已至':'未至'}`;
     row.append(needle,h('strong','',e.label||routeName(e.to)),h('small','',ink));routes.append(row);
    });el.append(h('h3','folio-h3','行旅小誌'),routes);
    const visited=h('details','folio-visited');visited.append(h('summary','','舊遊錄'));
    for(const id of Object.keys(vis).filter(k=>vis[k]&&own(eng.data.nodes,k))){
     const row=h('div');row.append(h('span','',routeName(id)),h('small','',id===s.room?'身處':`至此 ${s.visits?.[id]||1} 回`));visited.append(row);
    }
    el.append(visited);
   });
   held?.attachFingers();
  }
  const book=btn('',gallery,'folio-slot folio-codex');book.append(icon('book'),h('span','','图鉴'));host.append(book);
  for(let i=0;i<hotbarSize;i++){const b=btn('',()=>apply(slotsOf(eng.state,eng.data.items)[i]),'folio-slot folio-hot');refs.push(b);host.append(b)}
  const bag=btn('',()=>{bagTab.value='active';inventory()},'folio-slot folio-bag');bag.append(h('kbd','','6'),icon('bag'),h('span','','行囊'));host.append(bag);
  function update(){
   held?.sync();
   const s=eng.state,bar=slotsOf(s,eng.data.items);
   bar.forEach((id,i)=>{const b=refs[i],n=id?s.items?.[id]||0:0;
    const signature=[id,n,!!id&&s.equipped===id].join(':');
    if(slotsPainted[i]===signature)return;
    slotsPainted[i]=signature;b.replaceChildren(h('kbd','',String(i+1)));
    b.append(h('i','slot-paper'));
    if(id){
     const img=held?.thumbnail?.(id);if(img)b.append(img);
     if(n!==1||eng.isConsumable(id))b.append(h('small','folio-count',String(n)));
    }
    b.append(h('span','slot-label',id?short[id]:'空位'));
    b.classList.toggle('is-empty',!id||n===0);b.classList.toggle('is-equipped',!!id&&s.equipped===id);
    b.title=`${i+1} · ${id?name(id)+(n?` ×${n}`:'（已用尽）'):'空位'}`;b.setAttribute('aria-label',b.title);
   });
  }
  function key(e){
   if(e.repeat||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,select,textarea,[contenteditable="true"]')||inDialog())return false;
   const num=Number(e.code?.match(/^(?:Digit|Numpad)([1-6])$/)?.[1]);
   if(num>=1&&num<=6){e.preventDefault();if(num===6){bagTab.value='active';inventory()}else apply(slotsOf(eng.state,eng.data.items)[num-1]);return true}
   if(e.code==='KeyM'||e.code==='KeyI'){e.preventDefault();if(e.code==='KeyM')map();else{bagTab.value='active';inventory()}return true}
   return false;
  }
  function observe(a){
   const id=a?.id==='paper_npc_echo'?'echo':typeof a?.portrait==='number'?people[a.portrait]:portraits[a?.portrait]||a?.portrait;
   if(a?.kind!=='talk'||!(people.includes(id)||catalog?.profile(id))||id==='lin'||!eng.codex?.people||eng.codex.people[id])return;
   eng.codex.people[id]=true;eng.save?.();
  }
  function anchor(){
   const deck=doc.querySelector('.deck'),game=doc.getElementById('game');if(!deck||!game)return;
   host.style.setProperty('--folio-offset',Math.max(0,game.getBoundingClientRect().bottom-deck.getBoundingClientRect().top)+'px');
  }
  if(root.ResizeObserver){const watch=new root.ResizeObserver(anchor);const deck=doc.querySelector('.deck');if(deck)watch.observe(deck)}
  root.addEventListener?.('resize',anchor);anchor();update();
  return {key,update,reset:()=>held?.reset(),inventory:()=>{bagTab.value='active';inventory()},map,gallery,observe,holdingMap:()=>!!held?.isMap()};
 }
 root.LingfoOverlay={mount,slotsOf,assignSlot,district,exitDirection,galleryData,presentItems};
 if(typeof module==='object')module.exports=root.LingfoOverlay;
})(typeof globalThis==='object'?globalThis:this);
