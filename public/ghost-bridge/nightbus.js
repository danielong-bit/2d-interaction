(function(root){
 'use strict';
 const cut=root.LingfoNightBusCut||[],promo=root.LingfoNightBusPromo||[];
 let duration=0;
 const shots=cut.map(s=>{const start=duration;duration+=s.seconds;return {...s,start,end:duration}});
 const film={title:'零点末班车',poster:'last-bus.webp',shots,duration};
 function mount(parent,{done,doc=root.document,live=false,sound=true,exitLabel='跳过序章'}){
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
    phoneCopy=h('figcaption','nb-feed-caption','百求百灵，就来灵佛镇。');
    screenshot.append(phoneVideo,h('div','nb-feed-account','靈佛鎮文旅'),phoneCopy,h('i','nb-feed-tick'));
    display.append(h('div','nb-phone-status','00:00      ·      无服务'),h('div','nb-query','灵佛镇'),
      screenshot,h('p','nb-feed-sub','为你推荐　｜　旧镇拾影'),h('i','nb-home'));
    holder.append(display);
    pic(p,'lin-grip-2.webp','nb-phone-hand');
    p.append(holder,h('div','nb-phone-edge'));
   }
   if(s.id==='lin'){
    const rider=h('div','nb-hero');
    pic(rider,'lin-portrait-neutral.webp','rc-seated-lin');
    // A second use of the exact alpha plate limits the blue screen light to her face and collar.
    pic(rider,'lin-portrait-neutral.webp','rc-seated-lin nb-face-light');
    p.append(rider,h('div','rc-seat-back'),h('div','nb-face-phone'));
   }
   if(s.id==='back'){
    pic(p,'boarding-back.svg','nb-back');
    p.append(h('div','nb-window-bands'),h('div','nb-back-seat'));
   }
   if(s.id==='cat'){
    pic(p,'lin-grip-1.webp','nb-pet-hand');
    p.append(h('div','nb-cat-shadow'));
   }
   if(s.id==='front'){
    pic(p,'boarding-dashboard.svg','nb-dashboard');
    p.append(h('div','nb-glass-rain'),h('div','nb-front-light'));
   }
   if(s.id==='aisle'){
    p.append(h('div','rc-aisle-rail'),h('div','rc-aisle-near'));pic(p,'hand-carry.webp','rc-rail-hand');
   }
   if(s.id==='step')p.append(h('div','rc-step-frame'),h('div','rc-step-riser'));
   if(['step','welcome','gate'].includes(s.id))pic(p,'boarding-keeper.svg','rc-keeper');
   if(s.id==='welcome'){
    pic(p,'boarding-keeper-grin.svg','rc-keeper rc-grin');p.append(h('div','rc-welcome-haze'));
   }
   return p;
  });
  let ctx,buffer,track,waitAudio=null,elapsed=0,from=0,request=0,running=false,ready=false,paused=false,dead=false,muted=!sound;
  let current=-1,lastLine=null;
  const clock=()=>root.performance.now();
  const timeline=()=>elapsed+(running?(clock()-from)/1000:0);
  function primeSound(){
   if(waitAudio)return waitAudio;
   try{
    const encoded=root.LingfoNightBusMix;
    if(!encoded||!(root.AudioContext||root.webkitAudioContext))return Promise.resolve();
    ctx=new (root.AudioContext||root.webkitAudioContext)();
    ctx.resume().catch(()=>{});
    const bytes=Uint8Array.from(root.atob(encoded),c=>c.charCodeAt(0));
    waitAudio=ctx.decodeAudioData(bytes.buffer).then(b=>{buffer=b;if(running&&!muted&&!dead)soundNow()}).catch(()=>{});
    return waitAudio;
   }catch{return Promise.resolve()}
  }
  function quiet(){
   if(track){try{track.stop()}catch{}track.disconnect();track=null}
  }
  function soundNow(){
   quiet();
   const offset=timeline();
   if(muted||!ctx||!buffer||offset>=buffer.duration||!running)return;
   const n=ctx.createBufferSource();n.buffer=buffer;n.connect(ctx.destination);n.start(0,offset);track=n;
  }
  function show(t){
   const i=shots.findIndex(s=>t<s.end);
   if(i<0){finish('complete');return}
   const s=shots[i];
   if(current!==i){
    current=i;sc.replaceChildren(plates[i]);el.dataset.shot=s.id;
    if(s.id==='phone'&&running)phoneVideo?.play().catch(()=>{});else phoneVideo?.pause();
    const handoff=live&&s.id==='gate';
    el.classList.toggle('is-handoff',handoff);
    doc.getElementById('game')?.classList.toggle('at-take',handoff);
   }
   if(s.id==='phone'){
    const cue=promo.find(([a,b])=>t>=a&&t<b)||null;
    if(cue!==lastPromo){lastPromo=cue;if(phoneCopy)phoneCopy.textContent=cue?.[2]||'靈佛鎮 · 旧镇拾影'}
   }
   const line=s.lines.find(v=>t>=s.start+v[0]&&t<s.start+v[1])||null;
   if(line!==lastLine){
    lastLine=line;who.textContent=line?.[2]||'';words.textContent=line?.[3]||'';cap.hidden=!line;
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
    running=true;from=clock();soundNow();if(shots[current]?.id==='phone')phoneVideo?.play().catch(()=>{});frame();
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
  el.append(sc,cap,controls,message);parent.append(el);
  if(!muted)assets.push(primeSound());
  el.addEventListener('keydown',e=>{
   if(e.code==='Space'&&e.target===el){
    e.preventDefault();paused=!paused;message.textContent=paused?'已暂停 · 空格继续':'';message.hidden=!paused;update();
   }
  });
  doc.addEventListener('visibilitychange',update);
  // Film has one clock. Shipped local assets are decoded before the first shot, not between cuts.
  const timeout=root.setTimeout(start,3900);
  Promise.all(assets).then(()=>{root.clearTimeout(timeout);start()});
  function start(){
   if(ready||dead)return;ready=true;message.hidden=true;el.dataset.loading='false';update();
  }
  return {stop,focus(){el.focus({preventScroll:true})}};
 }
 root.LingfoNightBus={film,mount};
})(globalThis);
