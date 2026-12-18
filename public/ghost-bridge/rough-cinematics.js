(function(root){
 'use strict';
 // Timing, captions and art slots are independent. The rough-cut composite
 // can be replaced shot by shot without touching a quest or an ending.
 const films={
  intro:{
   title:'零点末班车',poster:'gate.webp',
   shots:[
    {id:'badge',seconds:5,art:'close-early.webp',caption:'失业那天，林小盏把工牌反扣在桌上。'},
    {id:'bus',seconds:7,art:'gate.webp',caption:'末班车停住。手机上是零点，窗外的雨却往上爬。'},
    {id:'lin',seconds:6,art:'shop-gate.webp',caption:'她隔着外套摸到玄猫的爪。猫没有叫，只盯着她背后的车窗。'},
    {id:'gate',seconds:6,art:'gate.webp',caption:'车门在她背后合上。再回头，雾里只剩一座写着「靈佛鎮」的牌坊。'}
   ]},
  bridge:{
   title:'水面先行',poster:'pano-bridge.webp',
   shots:[
    {id:'bridge',seconds:5,art:'pano-bridge.webp',caption:'风停了，栏下那道红影还是向前走。'},
    {id:'water',seconds:6,art:'pano-bridge.webp',caption:'林小盏还没踏上去，水面上的她已经到了桥心。'}
   ]}
 };
 const marks={intro:'cg_opening_draft',bridge:'cg_bridge_draft'};
 function mount(parent,{id,done,exitLabel='返回',doc=root.document,reduced=()=>false}){
  const f=films[id];if(!f)return null;
  const h=(tag,cls,t='')=>{const n=doc.createElement(tag);n.className=cls;if(t)n.textContent=t;return n};
  const rootEl=h('section','rc-film');rootEl.dataset.film=id;
  const scene=h('div','rc-scene'),caption=h('p','rc-caption'),bar=h('div','rc-controls'),counter=h('span','rc-count');let index=0,paused=false,timer=0,ended=false;
  caption.setAttribute('aria-live','polite');
  rootEl.append(scene,caption,bar);parent.append(rootEl);
  const btn=(name,cl,fn)=>{const b=h('button',cl,name);b.type='button';b.onclick=fn;bar.append(b);return b};
  const finish=how=>{if(ended)return;ended=true;root.clearTimeout(timer);done(how)};
  const prev=btn('上一镜','rc-prev',()=>show(index-1));
  const toggle=btn('暂停','rc-toggle',()=>{
   paused=!paused;rootEl.dataset.paused=String(paused);toggle.textContent=paused?'继续播放':'暂停';restart();
  });
  const next=btn('下一镜','rc-next',()=>index+1>=f.shots.length?finish('complete'):show(index+1));
  const out=btn(exitLabel,'intro-skip',()=>finish('skip'));
  bar.prepend(counter);
  function restart(){
   root.clearTimeout(timer);
   if(!paused&&!reduced())timer=root.setTimeout(()=>{if(!rootEl.isConnected)return;if(index+1>=f.shots.length)finish('complete');else show(index+1)},f.shots[index].seconds*1000);
  }
  function show(i){
   if(i<0||i>=f.shots.length)return;index=i;
   const s=f.shots[i],shot=h('div','rc-shot');shot.dataset.shot=s.id;
   const pic=h('img','rc-shot-art');pic.src='./art/'+s.art;pic.alt='';pic.decoding='async';shot.append(pic);
   shot.append(h('div','rc-weather'),h('div','rc-shade'));
   if(s.id==='badge'){
    const badge=h('div','rc-badge');badge.append(h('b','','林小盏'),h('span','','工作证　／　已失效'));shot.append(badge);
   }
   if(s.id==='bus'){
    shot.append(h('div','rc-window'),h('div','rc-phone','00:00　無訊號'));
   }
   if(s.id==='lin'){
    const portrait=h('img','rc-lin');portrait.src='./art/lin-portrait-alarmed.webp';portrait.alt='';shot.append(portrait);
   }
   if(s.id==='water'){
    const reflection=h('img','rc-reflection');reflection.src='./art/wandering-effigy.webp';reflection.alt='';shot.append(reflection);
   }
   if(s.id==='gate')shot.append(h('strong','rc-gate-title','靈 佛 鎮'));
   scene.replaceChildren(shot);
   caption.textContent=s.caption;counter.textContent=`分镜试播 · ${index+1} / ${f.shots.length}`;
   prev.disabled=!index;next.textContent=index+1===f.shots.length?'看完了':'下一镜';
   restart();
  }
  toggle.hidden=reduced();
  rootEl.tabIndex=-1;rootEl.addEventListener('keydown',e=>{
   if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    e.preventDefault();e.stopPropagation();
    if(e.code==='ArrowLeft')show(index-1);else if(index+1>=f.shots.length)finish('complete');else show(index+1);
   }
  });
  show(0);return {stop(){ended=true;root.clearTimeout(timer)},focus(){out.focus({preventScroll:true})}};
 }
 root.LingfoRoughCG={films,marks,mount};
})(typeof globalThis==='object'?globalThis:this);
