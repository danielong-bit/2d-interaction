(function(root){
 'use strict';
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 function create({view,doc,canStart,onStatus=()=>{},onMove=()=>{},reduced=()=>false,
   frame=root.requestAnimationFrame.bind(root),cancel=root.cancelAnimationFrame.bind(root),
   later=root.setTimeout.bind(root),clear=root.clearTimeout.bind(root)}) {
  let state='off',sample=false,dx=0,dy=0,raf=0,tick=0,timer=0,generation=0;
  const locked=()=>doc.pointerLockElement===view;
  function status(next){if(state===next)return;state=next;onStatus(next)}
  function clearMotion(){cancel(raf);raf=0;tick=0;dx=dy=0;sample=false}
  function release(){
   ++generation;clear(timer);timer=0;clearMotion();status('off');
   if(locked())try{doc.exitPointerLock?.()}catch{}
  }
  function fail(ticket){
   if(ticket!==generation||state!=='pending')return;
   release();onStatus('unavailable');
  }
  function toggle(){
   if(state!=='off'||locked()){release();return false}
   if(!canStart())return false;
   if(typeof view.requestPointerLock!=='function'){onStatus('unavailable');return false}
   const ticket=++generation;status('pending');timer=later(()=>fail(ticket),1500);
   try{const pending=view.requestPointerLock();pending?.catch?.(()=>fail(ticket))}
   catch{fail(ticket)}
   return true;
  }
  doc.addEventListener('pointerlockchange',()=>{
   if(!locked()){if(state==='active')release();return}
   if(state==='pending'&&canStart()){clear(timer);timer=0;clearMotion();status('active')}
   else if(state!=='active'||!canStart())release();
  });
  doc.addEventListener('pointerlockerror',()=>fail(generation));
  function advance(now){
   raf=0;if(state!=='active'||!locked()||!canStart()){release();return}
   const dt=tick?clamp(now-tick,6,44):16;
   tick=now;
   const rest=Math.abs(dx)+Math.abs(dy)<.44;
   const ratio=rest||reduced()?1:1-Math.exp(-dt/26);
   const x=dx*ratio,y=dy*ratio;dx-=x;dy-=y;onMove(x,y);
   if(!rest&&ratio<1)raf=frame(advance);else tick=0;
  }
  function move(e){
   if(state!=='active'||!locked())return;
   if(!canStart()){release();return}
   const x=Number(e.movementX)||0,y=Number(e.movementY)||0;
   if(!x&&!y)return;
   // Compositors can report one synthetic warp when the middle-button press acquires the lock.
   if(!sample&&(Math.abs(x)>Math.max(100,view.clientWidth*.19)||Math.abs(y)>Math.max(85,view.clientHeight*.2)))return;
   sample=true;
   dx=clamp(dx+x,-720,720);dy=clamp(dy+y,-440,440);
   if(!raf)raf=frame(advance);
  }
  return {toggle,release,move,locked,busy:()=>state!=='off'||locked(),active:()=>state==='active'&&locked()};
 }
 const api={create};root.LingfoPointerLook=api;if(typeof module==='object')module.exports=api;
})(typeof globalThis==='object'?globalThis:this);
