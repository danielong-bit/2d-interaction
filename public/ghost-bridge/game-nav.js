(function(root){
 'use strict';
 function keyChar(name){
  const key=String(name||'').trim().replace(/^key/i,'').toUpperCase();
  return /^[WASD]$/.test(key)?key:'';
 }
 /** Each room owns the key. Turning the camera never changes where it leads.
  * Return the authored exit even if blocked, so the engine can explain why. */
 function routeForKey(exits,key){
  const char=keyChar(key);
  return char?(exits||[]).find(e=>keyChar(e.key)===char)||null:null;
 }
 function gesture(e){return e.isPrimary!==false&&(e.pointerType==='mouse'?e.button===2:e.button===0)}
 root.LingfoNav={keyChar,routeForKey,gesture};if(typeof module==='object')module.exports=root.LingfoNav;
})(typeof globalThis==='object'?globalThis:this);
