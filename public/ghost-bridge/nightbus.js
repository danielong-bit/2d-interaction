(function(root){
 'use strict';
 const cut=root.LingfoNightBusCut||[],promo=root.LingfoNightBusPromo||[];
 let duration=0;
 const shots=cut.map(s=>{const start=duration;duration+=s.seconds;return {...s,start,end:duration}});
 // Safari can suspend a context created after the title transition. Prime it
 // synchronously inside the original start gesture and retire abandoned contexts.
 let primed=null;
 function warm(){
  if(primed)return;
  try{
   const audio=primed=new (root.AudioContext||root.webkitAudioContext)();
   audio.resume().catch(()=>{});
   root.setTimeout(()=>{if(primed===audio){primed=null;audio.close().catch(()=>{})}},6000);
  }catch{primed=null}
 }
 // Listen inside the start gesture without changing the title or its transition.
 root.document?.addEventListener('click',event=>{
  const button=event.target.closest?.('.cinema-confirm .caution,.cinema-title .cinema-option.main');
  if(button&&(button.classList.contains('caution')||!root.LingfoBoot?.saved?.()))warm();
 },true);
 const film={title:'零点末班车',poster:'last-bus.webp',shots,duration};
 function mount(parent,{done,doc=root.document,live=false,sound=true,reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches,exitLabel='跳过序章'}){
  if(!shots.length)return null;
  const h=(tag,cls,text)=>{const n=doc.createElement(tag);n.className=cls||'';if(text)n.textContent=text;return n};
  const el=h('section','rc-film nightbus');el.dataset.film='intro';el.dataset.loading='true';el.dataset.paused='true';
  const sc=h('div','rc-scene'),cap=h('p','rc-caption nb-caption'),who=h('span','rc-said'),words=h('span','rc-words');
  cap.append(who,words);cap.hidden=true;cap.ariaLive='polite';
  const controls=h('div','nb-corner'),message=h('span','nb-status','载入短片…');
  const assets=[];
  const pic=(stage,name,cls)=>{
   const image=h('img',cls);image.alt='';image.decoding='async';image.src='./art/'+name;stage.append(image);
   assets.push(image.decode().catch(()=>{image.remove();if(cls==='rc-shot-art')stage.classList.add('rc-fallback')}));
   return image;
  };
  const adLabel=h('p','nb-ad-mark');
  adLabel.hidden=true;
  let phoneVideo=null, phoneCopy=null, lastPromo=null;
  const plates=shots.map(s=>{
   const p=h('div','rc-shot');p.dataset.shot=s.id;p.style.setProperty('--shot-time',s.seconds+'s');
   pic(p,s.art,'rc-shot-art');
   p.append(h('div','rc-weather'),h('div','rc-shade'));
   if(s.id==='phone'){
    const holder=h('div','nb-phone');const display=h('div','nb-screen');
    const screenshot=h('figure','nb-feed');
    phoneVideo=h('video','nb-feed-video');
    phoneVideo.poster='./art/gate.webp';
    for(const [ext,type] of [['webm','video/webm'],['mp4','video/mp4']]){
     const source=h('source');source.src='./art/boarding-promo.'+ext;source.type=type;phoneVideo.append(source);
    }
    phoneVideo.muted=true;phoneVideo.defaultMuted=true;phoneVideo.playsInline=true;phoneVideo.loop=true;phoneVideo.preload='auto';
    phoneVideo.setAttribute('aria-hidden','true');
    phoneCopy=h('figcaption','nb-feed-caption','');
    screenshot.append(phoneVideo,h('div','nb-feed-account','靈佛鎮文旅'),phoneCopy,h('i','nb-feed-tick'));
    display.append(h('div','nb-phone-status','00:00 ｜ 无服务'),h('div','nb-query','灵佛镇'),
      screenshot,h('p','nb-feed-sub','为你推荐　｜　旧镇拾影'),h('i','nb-home'));
    holder.append(display);
    const wrist=h('div','nb-phone-wrist');
    pic(wrist,'lin-grip-4.webp','nb-phone-hand');p.append(wrist);
    p.append(holder,h('div','nb-phone-edge'));
   }
   if(s.id==='lin'){
    const rider=h('div','nb-hero');
    pic(rider,'lin-portrait-neutral.webp','rc-seated-lin');
    // A second use of the exact alpha plate limits the blue screen light to her face and collar.
    pic(rider,'lin-portrait-neutral.webp','rc-seated-lin nb-face-light');
    const device=h('div','nb-face-hand');
    pic(device,'lin-grip-4.webp','nb-small-hand');device.append(h('div','nb-face-phone'));
    pic(rider,'lin-portrait-neutral.webp','rc-seated-lin nb-last-light');
    p.append(rider,h('div','rc-seat-back'),device);
   }
   if(s.id==='back'){
    pic(p,'boarding-back.svg','nb-back');
    p.append(h('div','nb-trees'),h('div','nb-window-bands'),h('div','nb-back-seat'));
   }
   if(s.id==='cat'){
    const lap=h('div','nb-lap');
    lap.append(p.querySelector('.rc-shot-art'),h('div','nb-cat-shadow'));
    pic(lap,s.art,'nb-eyes');
    pic(lap,'lin-grip-3.webp','nb-pet-hand');
    pic(lap,s.art,'nb-near-ear');p.append(lap);
   }
   if(s.id==='front'){
    const near=root.LingfoThreshold?.door;
    if(near){
     const closed=near.cloneNode();closed.className='rc-shot-art nb-front-door';
     closed.getContext('2d').drawImage(near,0,0);p.append(closed);
    }
    p.append(h('div','nb-condensation'),h('i','nb-blade'));
    pic(p,'boarding-dashboard.svg','nb-dashboard');
    p.append(h('div','nb-glass-rain'),h('div','nb-front-light'));
   }
   return p;
  });
  const red=root.LingfoRedCut?.create(doc,sc,assets,reduced,phoneVideo);
  if(red)red.canvas.hidden=true;
  const journey=root.LingfoBusStage?.create(doc,sc,plates,pic,reduced);
  let ctx,buffer,track,waitAudio=null,elapsed=0,from=0,request=0,running=false,ready=false,paused=false,dead=false,muted=!sound;
  let current=-1,lastLine=null;
  const clock=()=>root.performance.now();
  // While sound is running, follow samples consumed rather than dropping the
  // end of a line if a device renders slowly. A blocked or muted device uses
  // wall time. Re-anchor on transitions so that mute/visibility never seek.
  let atSample=0,lastSample=0,lastTick=0;
  function timeline(){
   if(!running)return elapsed;
   const now=clock();
   if(track){
    const sample=ctx.currentTime;
    if(sample!==lastSample){lastTick=now;lastSample=sample}
    if(ctx.state==='running'&&now-lastTick<1200){
     elapsed=Math.max(elapsed,sample-atSample);from=now;
     return elapsed;
    }
    detach();
   }
   return elapsed+(now-from)/1000;
  }
  function primeSound(){
   if(waitAudio)return waitAudio;
   try{
    const encoded=root.LingfoNightBusMix;
    if(!encoded||!(root.AudioContext||root.webkitAudioContext))return Promise.resolve();
    ctx=primed||new (root.AudioContext||root.webkitAudioContext)();primed=null;
    ctx.onstatechange=()=>{
     if(ctx.state==='running'&&running&&!muted&&!track&&buffer&&!dead)soundNow();
    };
    ctx.resume().catch(()=>{});
    const bytes=Uint8Array.from(root.atob(encoded),c=>c.charCodeAt(0));
    waitAudio=ctx.decodeAudioData(bytes.buffer).then(b=>{buffer=b;if(running&&!muted&&!dead)soundNow()}).catch(()=>{});
    return waitAudio;
   }catch{return Promise.resolve()}
  }
  function detach(){
   if(track){try{track.stop()}catch{}track.disconnect();track=null}
  }
  function quiet(){
   if(track&&running){elapsed=timeline();from=clock()}
   detach();
  }
  function soundNow(){
   quiet();
   const offset=timeline();
   if(muted||!ctx||ctx.state!=='running'||!buffer||offset>=buffer.duration||!running)return;
   lastTick=from=clock();lastSample=ctx.currentTime;atSample=lastSample-offset;elapsed=offset;
   const n=ctx.createBufferSource();n.buffer=buffer;n.connect(ctx.destination);n.start(0,offset);track=n;
  }
  function show(t){
   const i=shots.findIndex(s=>t<s.end);
   if(i<0){finish('complete');return}
   const s=shots[i];
   if(current!==i){
    if(current<0)sc.append(plates[i]);else plates[current].replaceWith(plates[i]);
    current=i;el.dataset.shot=s.id;
    if(s.id==='phone'&&running&&!reduced())phoneVideo?.play().catch(()=>{});else phoneVideo?.pause();
    const handoff=live&&s.id==='gate';
    el.classList.toggle('is-handoff',handoff);

   }
   {
    const cue=promo.find(([a,b])=>t>=a&&t<b)||null;
    if(cue!==lastPromo){
     lastPromo=cue;
     if(phoneCopy)phoneCopy.textContent=cue?.[2]||'靈佛鎮 · 旧镇拾影';
     adLabel.textContent=cue?'文旅短片　'+cue[2]:'';
    }
    adLabel.hidden=!cue||i===0;
   }
   if(live&&s.id==='gate'&&(t>=37.18||reduced())){
    doc.getElementById('game')?.classList.add('at-take');
   }
   const enhanced=!!red?.paint(s,t,live);
   if(red)red.canvas.hidden=!enhanced;
   sc.classList.toggle('red-running',enhanced);
   if(!enhanced&&i>=5&&journey){
    const still=[0,0,0,0,0,23.47,26.39,30.63,36.72][i];
    journey.paint(reduced()?still:t,live);
   }
   const line=s.lines.find(v=>t>=s.start+v[0]&&t<s.start+v[1])||null;
   const split={LIN_02:[14.46,5],LIN_03:[18.56,4],AUNT_01:[31.39,9]}[line?.[4]];
   let text=line?.[3]||'';
   if(split)text=t<split[0]?text.slice(0,split[1]):text.slice(split[1]);
   if(text!==lastLine){
    lastLine=text;who.textContent=line?.[2]||'';words.textContent=text;cap.hidden=!line;
   }
  }
  function frame(){
   request=0;if(!running||dead)return;
   show(timeline());
   if(!dead&&running)request=root.requestAnimationFrame(frame);
  }
  function update(){
   const go=ready&&!paused&&!doc.hidden&&!dead;
   el.dataset.paused=String(!go);
   if(go===running)return;
   if(go){
    running=true;from=clock();soundNow();if(shots[current]?.id==='phone'&&!reduced())phoneVideo?.play().catch(()=>{});frame();
   }else{
    elapsed=timeline();running=false;phoneVideo?.pause();quiet();root.cancelAnimationFrame(request);request=0;
   }
  }
  function stop(){
   if(dead)return;
   dead=true;update();phoneVideo?.pause();quiet();ctx?.close().catch(()=>{});
   doc.removeEventListener('visibilitychange',update);
   doc.getElementById('game')?.classList.remove('at-take');
   el.remove();
  }
  function finish(how){if(!dead){stop();done(how)}}
  const exit=h('button','intro-skip','跳过');exit.type='button';exit.setAttribute('aria-label',exitLabel);
  exit.onclick=()=>finish('skip');
  const audio=h('button','nb-mute',muted?'开声音':'静音');audio.type='button';audio.setAttribute('aria-pressed',String(muted));
  audio.onclick=()=>{
   muted=!muted;audio.textContent=muted?'开声音':'静音';audio.setAttribute('aria-pressed',String(muted));
   if(!muted){void primeSound();ctx?.resume().catch(()=>{});soundNow()}else quiet();
  };
  controls.append(audio,exit);
  el.tabIndex=-1;
  el.append(sc,cap,adLabel,controls,message);parent.append(el);
  if(!muted)assets.push(primeSound());
  el.addEventListener('keydown',e=>{
   if(e.code==='Space'&&(e.target===el||e.target===sc)){
    e.preventDefault();paused=!paused;message.textContent=paused?'已暂停 · 空格继续':'';message.hidden=!paused;update();
   }
  });
  doc.addEventListener('visibilitychange',update);
  // Film has one clock. Shipped local assets are decoded before the first shot, not between cuts.
  if(phoneVideo&&!reduced()){
   assets.push(new Promise(resolve=>{
    if(phoneVideo.readyState>=2)return resolve();
    phoneVideo.addEventListener('loadeddata',resolve,{once:true});
    phoneVideo.addEventListener('error',resolve,{once:true});
    root.setTimeout(resolve,680);
   }));
  }
  const timeout=root.setTimeout(start,3900);
  Promise.all(assets).then(()=>{root.clearTimeout(timeout);start()});
  function start(){
   if(ready||dead)return;ready=true;message.hidden=true;el.dataset.loading='false';update();
  }
  return {stop,focus(){el.focus({preventScroll:true})}};
 }
 root.LingfoNightBus={film,mount};
})(globalThis);
