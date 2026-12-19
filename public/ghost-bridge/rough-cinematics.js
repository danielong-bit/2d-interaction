(function(root){
 'use strict';
 // The bridge keeps its original gallery controls. The arrival is a separate continuous film.
 const films={
  intro:root.LingfoNightBus?.film,
  bridge:{title:'水面先行',poster:'pano-bridge.webp',shots:[
    {id:'bridge',seconds:5,art:'pano-bridge.webp',caption:'风停了，栏下那道红影还是向前走。'},
    {id:'water',seconds:6,art:'pano-bridge.webp',caption:'林小盏还没踏上去，水面上的她已经到了桥心。'}
  ]}
 };
 const marks={intro:'cg_opening_draft',bridge:'cg_bridge_draft'};
 function mount(parent,{id,done,exitLabel='返回',doc=root.document,live=false,sound=false,reduced=()=>false}){
  if(id==='intro')return root.LingfoNightBus?.mount(parent,{done,exitLabel,doc,live,sound});
  const f=films[id];if(!f)return null;
  const h=(tag,cls,t='')=>{const n=doc.createElement(tag);n.className=cls;if(t)n.textContent=t;return n};
  const film=h('section','rc-film');film.dataset.film=id;
  const scene=h('div','rc-scene'),caption=h('p','rc-caption'),bar=h('div','rc-controls'),counter=h('span','rc-count');
  let index=0,paused=false,timer=0,started=0,remaining=0,revision=0,ended=false,ready=false;
  caption.setAttribute('aria-live','polite');
  film.append(scene,caption,bar);parent.append(film);
  const btn=(name,cls,fn)=>{const b=h('button',cls,name);b.type='button';b.onclick=fn;bar.append(b);return b};
  function freeze(){if(timer){remaining=Math.max(0,remaining-(root.performance.now()-started));root.clearTimeout(timer);timer=0}}
  function stop(){
   if(ended)return;ended=true;revision++;freeze();doc.removeEventListener('visibilitychange',sync);film.remove();
  }
  function finish(how){if(!ended){stop();done(how)}}
  const prev=btn('上一镜','rc-prev',()=>show(index-1));
  const toggle=btn('暂停','rc-toggle',()=>{paused=!paused;toggle.textContent=paused?'继续播放':'暂停';sync()});
  const advance=()=>index+1>=f.shots.length?finish('complete'):show(index+1);
  const next=btn('下一镜','rc-next',advance);
  const sub=btn('字幕开','rc-subs',()=>{caption.hidden=!caption.hidden;sub.textContent=caption.hidden?'字幕关':'字幕开';sub.setAttribute('aria-pressed',String(!caption.hidden))});
  sub.setAttribute('aria-pressed','true');
  const out=btn(exitLabel,'intro-skip',()=>finish('skip'));
  bar.prepend(counter);
  function sync(){
   freeze();const hold=paused||doc.hidden||!ready;film.dataset.paused=String(hold);
   if(ended||hold||reduced())return;
   started=root.performance.now();timer=root.setTimeout(()=>{timer=0;if(!ended&&film.isConnected)advance()},remaining);
  }
  doc.addEventListener('visibilitychange',sync);
  function show(i){
   if(ended||i<0||i>=f.shots.length)return;
   freeze();index=i;ready=false;const token=++revision;
   const s=f.shots[i],shot=h('div','rc-shot');shot.dataset.shot=s.id;film.dataset.loading='true';film.dataset.paused='true';
   const assets=[];
   const pic=(name,cls)=>{
    const img=h('img',cls);img.alt='';img.decoding='async';img.src='./art/'+name;shot.append(img);
    assets.push(img.decode().catch(()=>{img.remove();if(token===revision&&!ended)shot.classList.add('rc-fallback')}));
   };
   pic(s.art,'rc-shot-art');shot.append(h('div','rc-weather'),h('div','rc-shade'));
   if(s.id==='water')pic('wandering-effigy.webp','rc-reflection');
   scene.replaceChildren(shot);caption.textContent=s.caption;counter.textContent=index+1+' / '+f.shots.length;
   prev.disabled=!index;next.textContent=index+1===f.shots.length?'看完了':'下一镜';
   remaining=s.seconds*1000;
   Promise.all(assets).then(()=>{if(!ended&&token===revision){ready=true;film.dataset.loading='false';sync()}});
  }
  toggle.hidden=reduced();
  film.tabIndex=-1;film.addEventListener('keydown',e=>{
   if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();e.stopPropagation();if(e.code==='ArrowLeft')show(index-1);else advance()}
  });
  show(0);return {stop,focus(){out.focus({preventScroll:true})}};
 }
 root.LingfoRoughCG={films,marks,mount};
})(globalThis);
