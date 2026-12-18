(function(root){
 'use strict';
 const pano=root.LingfoPanorama||(typeof require==='function'?require('./panorama.js'):null);
 function bearing(exit){
  if(Number.isFinite(exit.yaw))return pano.wrap(exit.yaw);
  if(Number.isFinite(exit.u))return pano.wrap(exit.u*360);
  const key=String(exit.dir||'').toLowerCase();
  return ({ahead:180,forward:180,w:180,left:90,a:90,back:0,s:0,right:270,d:270})[key]??180;
 }
 /** Choose the traversable exit closest to the key's camera-relative direction;
  * ties use story order. Confirmation is explicitly separate from selection. */
 function directional(exits,key,yaw){
  const shift=({KeyW:0,KeyA:-90,KeyS:180,KeyD:90})[key];
  if(shift===undefined)return null;
  let best=null,score=Infinity;
  for(const ex of exits){
   if(ex.locked||ex.disabled||ex.pending)continue;
   const dist=Math.abs(pano.delta(bearing(ex),yaw+shift));
   if(dist<score){score=dist;best=ex}
  }
  return best;
 }
 function gesture(e){return e.isPrimary!==false&&(e.pointerType==='mouse'?e.button===2:e.button===0)}
 root.LingfoNav={bearing,directional,gesture};if(typeof module==='object')module.exports=root.LingfoNav;
})(typeof globalThis==='object'?globalThis:this);
