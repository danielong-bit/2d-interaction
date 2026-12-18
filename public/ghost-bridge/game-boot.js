(function(root){
 'use strict';
 const SAVE_KEY='lingfo-full-campaign-v1';
 root.LingfoActs=[];
 function readSave(storage,engine){
  try{
   const raw=JSON.parse(storage?.getItem(SAVE_KEY)||'null');
   if(!raw||typeof raw.room!=='string'||!raw.room)return null;
   const nodes=engine?.data?.nodes||{};
   const room=Object.hasOwn(nodes,raw.room)?raw.room:engine?.state?.room;
   if(typeof room!=='string'||!Object.hasOwn(nodes,room))return null;
   const node=nodes[room];
   const code=typeof raw.ending==='string'&&Object.hasOwn(engine.data.endings||{},raw.ending)?raw.ending:null;
   return {room,place:node.title||node.name||'灵佛镇',act:Number.isFinite(raw.act)?Math.max(1,Math.min(5,Math.floor(raw.act))):1,ending:code};
  }catch{return null}
 }
 function createBoot({document=null,storage=null,wait=false}={}){
  let active=!wait,attached=false,engine=null,detail=active?{mode:'direct'}:null;
  const listeners=[];
  const html=document?.documentElement;
  function shield(on){
   html?.classList.toggle('lingfo-title-gate',on);
   const stage=document?.getElementById('game');
   if(stage){stage.inert=on;if(on)stage.setAttribute('aria-hidden','true');else stage.removeAttribute('aria-hidden')}
  }
  function activate(mode){
   if(active)return false;
   active=true;detail={mode};shield(false);
   for(const listener of listeners.splice(0))listener(detail);
   return true;
  }
  function saved(){return readSave(storage,engine)}
  if(wait)shield(true);
  return {
   get active(){return active},
   onEnter(fn){if(typeof fn!=='function')return;if(active)fn(detail);else listeners.push(fn)},
   showTitle(eng){engine=eng;attached=true;return saved()},
   saved,
   enter(mode,{confirmed=false}={}){
    if(active||!engine)return {status:'closed'};
    const old=saved();
    if(mode==='continue'&&!old)return {status:'missing'};
    if(mode==='new'&&old&&!confirmed)return {status:'confirm',save:old};
    if(mode!=='continue'&&mode!=='new')return {status:'invalid'};
    if(mode==='new'&&old){
     const reset=engine.restart();if(reset?.ok===false)return {status:'error'};
    }
    activate(mode);
    return {status:'started',mode};
   },
   recover(){if(!attached)activate('direct')}
  };
 }
 let storage=null;try{storage=root.localStorage}catch{}
 const document=root.document;
 const wait=!!document?.querySelector('script[src$="title-screen.js"]');
 const boot=createBoot({document,storage,wait});root.LingfoBoot=boot;
 // If the optional title script itself failed to load, fall back to the game.
 if(wait)document?.addEventListener('DOMContentLoaded',()=>boot.recover(),{once:true});
 if(typeof module==='object')module.exports={createBoot,readSave,SAVE_KEY};
})(typeof globalThis==='object'?globalThis:this);
