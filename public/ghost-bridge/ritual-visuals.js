(function(root){
 'use strict';
 const doc=root.document, prefers=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const forms={shop_drawer:'cabinet',study_unlock:'lock',lin_tablet:'tablets',paper_thread:'thread',paper_needle:'thread',
   sutra_mend:'lock',find_bell:'cabinet',moon_open:'lock',seal_two:'thread'};
 const kind=a=>a?.ritual||forms[a?.id]||(a?.puzzle?.mode==='rotate'?'lock':'');
 const el=(tag,cls)=>{const e=doc.createElement(tag);if(cls)e.className=cls;return e};
 function decorate(parent,a){
   const form=kind(a);if(!parent||!form)return;
   const plate=parent.querySelector('.plate');
   const target=plate||parent;
   const label={cabinet:'开箱',lock:'铜轮',tablets:'归位',thread:'名契'}[form]||'机关';
   const deco=el('div','ritual-stage ritual-'+form);deco.setAttribute('aria-hidden','true');
   deco.dataset.caption=label;deco.append(el('i','ritual-a'),el('i','ritual-b'),el('i','ritual-mechanism'),el('i','ritual-light'));
   if(target===parent)parent.prepend(deco);
   else {plate.classList.add('has-ritual-plate');plate.append(deco);}
   const isOpen=!!a.completed||(a.id==='shop_drawer'&&!!root.LingfoGame?.state?.seen?.shop_drawer);
   if(isOpen)deco.classList.add(a.settled||a.replay?'settled':'unseal');
   parent.classList.toggle('tactile-wheels',a?.puzzle?.mode==='rotate');
 }
 function finish(parent,a,next){
   const form=kind(a);if(!form||prefers()||!parent){next();return;}
   if(parent.dataset.ritualBusy==='1')return;
   parent.dataset.ritualBusy='1';
   const stage=parent.querySelector('.ritual-stage');
   if(!stage){delete parent.dataset.ritualBusy;next();return;}
   const panel=parent.closest('dialog');
   const started=performance.now();
   stage.classList.add('unseal');parent.querySelectorAll('button:not([aria-label="关闭"])').forEach(b=>b.disabled=true);
   root.setTimeout(()=>{
    delete parent.dataset.ritualBusy;
    // Leave deliberate dismissal untouched, even if it comes during the animation.
    if(parent.contains(stage)&&panel?.open&&performance.now()-started<2000)next();
   },form==='cabinet'?630:570);
 }
 const dolls=new WeakMap();
 function apparition({node,state,view,pan,yaw,tilt,w,h,zoom=1,flatX=0,flatY=0,imageFrame,iw=1600,ih=900}){
  if(!view)return;
  let doll=dolls.get(view);
  const cfg=node?.apparition,count=state?.visits?.[node?.id]||1,points=cfg?.points;
  if(!points?.length||count<(cfg?.first??1)){if(doll)doll.hidden=true;return;}
  if(!doll){
    doll=el('img','wandering-effigy');doll.src='./art/wandering-effigy.webp';doll.alt='';doll.draggable=false;
    doll.setAttribute('aria-hidden','true');doll.hidden=true;view.append(doll);dolls.set(view,doll);
    doll.addEventListener('error',()=>{doll.hidden=true;doll.dataset.unavailable='true'});
  }
  if(doll.dataset.unavailable)return;
  doll.dataset.visit=String(count);
  // Persistent deterministic repositioning on actual arrivals, never while the player is watching.
  const c=points[(count-1)%points.length],v=c.v??.60;
  const k=zoom*Math.max(w*1.06/(iw||1600),h*1.06/(ih||900)), fw=k*(iw||1600),fh=k*(ih||900);
  const p=imageFrame?{x:imageFrame.x+imageFrame.width*c.u,y:imageFrame.y+imageFrame.height*v}:node.flat?{x:(w-fw)/2+fw*c.u+flatX,y:(h-fh)/2+fh*v+flatY}:pan?.point(c.u,v,yaw,tilt,w,h,zoom);
  if(!p||p.x<-w*.1||p.x>w*1.1||p.y<h*.16||p.y>h*.88){doll.hidden=true;return;}
  doll.hidden=false;doll.style.left=p.x+'px';doll.style.top=p.y+'px';
  doll.style.height=Math.max(52,Math.round(h*(c.scale||.17)*zoom))+'px';
  doll.style.opacity=String(c.opacity??(count===1?.68:.49));
  doll.style.transform='translate(-50%,-50%) scaleX('+((c.flip||count%3===0)?-1:1)+')';
 }
 root.LingfoRitual={decorate,finish,apparition};
})(window);
