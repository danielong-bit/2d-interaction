(function(root){
 'use strict';
 const base='https://incompetech.com/music/royalty-free/index.html?isrc=';
 const license='https://creativecommons.org/licenses/by/4.0/';
 const credits=[
  {name:'Ripples',author:'Kevin MacLeod',url:base+'USUAN1100691',license},
  {name:'Eastern Thought',author:'Kevin MacLeod',url:base+'USUAN1100682',license},
  {name:'The House of Leaves',author:'Kevin MacLeod',url:base+'USUAN1100710',license}
 ];
 const cues={pier:'ripples',pier_booth:'ripples',lin_hall:'eastern-thought',grave_mortuary:'house-of-leaves'};
 const levels={'ripples':.35,'eastern-thought':.37,'house-of-leaves':.33,'bride-cue':.40};
 function desired({room,enabled,quiet=false,duck=false,bride=false}){
  if(!enabled||quiet)return {};
  const track=bride&&room==='bridge'?'bride-cue':cues[room];
  return track?{[track]:levels[track]*(duck&&track!=='bride-cue'?.20:1)}:{};
 }
 function create(doc,clock=root){
  const tracks=new Map();let frame=0,targets={},prev=0;
  function step(now){
   frame=0;const dt=prev?Math.min(.08,(now-prev)/1000):.016;prev=now;
   for(const [id,{el}] of tracks){
    const to=targets[id]||0,volume=el.volume;
    if(Math.abs(volume-to)<=.006){
     el.volume=to;if(!to){if(!el.paused)el.pause();if(el.currentTime)el.currentTime=0}
    }else{
     el.volume=Math.max(0,Math.min(1,volume+(to-volume)*Math.min(1,dt*(to>volume?4.3:6))));
     if(!frame)frame=clock.requestAnimationFrame(step);
    }
   }
   if(!frame)prev=0;
  }
  function update(state){
   targets=desired(state);
   if(!state.enabled||state.quiet){
    for(const {el} of tracks.values()){el.pause();el.volume=0;el.currentTime=0}
    if(frame)clock.cancelAnimationFrame(frame);frame=prev=0;return;
   }
   for(const id of Object.keys(targets)){
    let t=tracks.get(id);
    if(!t){
     const el=doc.createElement('audio');el.preload='none';el.loop=id!=='bride-cue';el.volume=0;
     el.src='./audio/'+id+'.ogg';el.hidden=true;el.dataset.sceneScore=id;doc.body.append(el);
     t={el,pending:false};tracks.set(id,t);
    }
    if(t.el.paused&&!t.el.ended&&!t.pending){
     t.pending=true;void t.el.play().catch(()=>{}).finally(()=>{t.pending=false;if(!targets[id])t.el.pause()});
    }
   }
   if(!frame)frame=clock.requestAnimationFrame(step);
  }
  return {update,rewindBride(){const t=tracks.get('bride-cue');if(t)t.el.currentTime=0}};
 }
 root.LingfoSceneScore={create,desired,credits};
 if(typeof module==='object')module.exports=root.LingfoSceneScore;
})(typeof globalThis==='object'?globalThis:this);
