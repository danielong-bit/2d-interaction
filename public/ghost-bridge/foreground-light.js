(function(root){
 'use strict';
 const NS='http://www.w3.org/2000/svg';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const lum=([r,g,b])=>.2126*r+.7152*g+.0722*b;
 const taps=[[.77,.66,2.1],[.85,.69,2],[.92,.64,1.5],[.77,.80,1.15],[.90,.81,1.05],[.61,.56,.85],[.64,.43,.65]];
 function sampleRGB(swatches){
  if(!swatches?.length)return [48,47,45];
  const order=swatches.slice().sort((a,b)=>lum(a)-lum(b));
  const ceiling=Math.max(64,Math.min(178,lum(order[Math.max(0,order.length-2)])*1.41));
  let total=0,rgb=[0,0,0];
  for(const [r,g,b,weight] of swatches){
   const k=Math.min(1,ceiling/Math.max(1,lum([r,g,b]))),w=weight||1;
   rgb[0]+=r*k*w;rgb[1]+=g*k*w;rgb[2]+=b*k*w;total+=w;
  }
  return rgb.map(x=>x/total);
 }
 function grade(rgb,{indoor=false,vision=false}={}){
  const l=lum(rgb),level=clamp(Math.sqrt(l/185),.11,1);
  const contrast=clamp((rgb[0]-rgb[2])/Math.max(44,l),-.40,.46);
  const exp=clamp(.365+level*.47+(indoor?-.035:.021),.43,.92)*(vision?.85:1);
  const warm=vision?-.21:contrast;
  const white=[1+warm*.12,1- Math.max(0,warm)*.065,1-warm*.15];
  return {exp,white,luma:l,warm,sat:vision?.63:.76+level*.13};
 }
 function uv(x,y,f){
  const {w,h,flat,zoom=1,yaw,tilt,pan,imageFrame,iw,ih,flatX=0,flatY=0}=f;
  if(imageFrame)return [clamp((x*w-imageFrame.x)/imageFrame.width,.025,.975),clamp((y*h-imageFrame.y)/imageFrame.height,.025,.975)];
  if(flat){
   const scale=Math.max(w*1.06/iw,h*1.06/ih)*zoom,dx=iw*scale,dy=ih*scale;
   return [clamp((x*w-(w-dx)*.5-flatX)/dx,.025,.975),clamp((y*h-(h-dy)*.5-flatY)/dy,.025,.975)];
  }
  const focal=pan.lens(w,h,zoom),offset=(x-.5)*w;
  const vsize=2*Math.atan2(h*.5,Math.hypot(focal,offset))/Math.PI;
  const top=clamp(.5+tilt/180-vsize*.5,0,1-vsize);
  return [pan.wrap((yaw+Math.atan(offset/focal)*180/Math.PI)/360,1),clamp(top+y*vsize,.025,.975)];
 }
 // Matrix acts on the sprite only; no scene or gameplay state is modified.
 function matrix(exp,sat,white){
  const coeff=[.2126,.7152,.0722],rows=[];
  for(let i=0;i<3;i++){
   for(let j=0;j<3;j++)rows.push(exp*white[i]*((i===j?sat:0)+(1-sat)*coeff[j]));
   rows.push(0,0);
  }
  return rows.concat([0,0,0,1,0]).map(x=>x.toFixed(3)).join(' ');
 }
 function mount(doc,game){
  if(!doc?.createElementNS||!game)return null;
  const tiny=doc.createElement('canvas');tiny.width=taps.length*3;tiny.height=3;
  const ctx=tiny.getContext('2d',{willReadFrequently:true,alpha:false});
  const elt=(tag,attrs={})=>{const e=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
  const svg=elt('svg',{class:'foreground-filters',width:0,height:0,'aria-hidden':true}),defs=elt('defs');svg.append(defs);
  function filter(id){
   const f=elt('filter',{id,x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'});
   const m=elt('feColorMatrix',{type:'matrix'});f.append(m);defs.append(f);return m;
  }
  const hand=filter('fg-hand-shade'),prop=filter('fg-prop-shade'),warm=filter('fg-lamp-rim'),paper=filter('fg-map-hand');
  doc.body.append(svg);
  warm.setAttribute('values',matrix(.82,.93,[1.13,.83,.58]));
  const set=(m,v,s,white)=>m.setAttribute('values',matrix(v,s,white));
  function apply(x){
   set(hand,x.exp,x.sat,x.white);set(prop,Math.min(1,x.exp+.11),x.sat+.05,x.white);
   set(paper,Math.min(.96,x.exp+.19),x.sat,x.white);
   game.dataset.foregroundLight=x.exp.toFixed(2);
  }
  let active=grade([48,47,45]),signature='',previous=0,raf=0,target=active,lastStep=0,queued=null,retry=0;
  let inaccessible=new WeakSet();
  apply(active);
  function blend(now){
   raf=0;
   const f=1-Math.exp(-clamp(now-lastStep,12,80)/85);lastStep=now;
   const soft=(x,y)=>x+(y-x)*f;
   active={exp:soft(active.exp,target.exp),sat:soft(active.sat,target.sat),white:active.white.map((x,i)=>soft(x,target.white[i]))};
   if(Math.abs(active.exp-target.exp)+Math.abs(active.sat-target.sat)+active.white.reduce((s,x,i)=>s+Math.abs(x-target.white[i]),0)<.014){active=target;apply(active);return;}
   apply(active);raf=root.requestAnimationFrame(blend);
  }
  function sync(frame){
   const {source,w,h,flat,heading,tilt,zoom,pan,imageFrame,flatX,flatY,n,vision}=frame;
   if(!source?.naturalWidth||!source.naturalHeight||!w||!h)return;
   const now=root.performance.now(),key=[source.src,n?.id,vision,Math.round(heading/4),Math.round(tilt/3),Math.round(zoom*12),Math.round(flatX/36),Math.round(flatY/36),Math.round(w/h*5)].join('|');
   if(key===signature){root.clearTimeout(retry);retry=0;queued=null;return;}
   if(now-previous<115&&signature.startsWith(source.src+'|')){
    queued=frame;
    if(!retry)retry=root.setTimeout(()=>{const last=queued;retry=0;queued=null;if(last)sync(last);},121-(now-previous));
    return;
   }
   root.clearTimeout(retry);retry=0;queued=null;signature=key;previous=now;
   const iw=source.naturalWidth,ih=source.naturalHeight;
   let mean=n?.indoor||flat?[49,43,36]:[55,58,63];
   if(ctx&&!inaccessible.has(source))try{
    for(const [i,[x,y]] of taps.entries()){
     const [u,v]=uv(x,y,{w,h,flat,yaw:heading,tilt,zoom,pan,imageFrame,iw,ih,flatX,flatY});
     const sw=Math.max(5,Math.round(iw*(flat?.045:.022)/zoom)),sh=Math.max(5,Math.round(ih*.047/zoom));
     ctx.drawImage(source,clamp(u*iw-sw/2,0,iw-sw),clamp(v*ih-sh/2,0,ih-sh),sw,sh,i*3,0,3,3);
    }
    const pixels=ctx.getImageData(0,0,tiny.width,3).data;
    const samples=taps.map((t,i)=>{
     const c=[0,0,0,t[2]];
     for(let y=0;y<3;y++)for(let x=0;x<3;x++){const o=(y*tiny.width+i*3+x)*4;for(let ch=0;ch<3;ch++)c[ch]+=pixels[o+ch]/9;}
     return c;
    });mean=sampleRGB(samples);
   }catch{inaccessible.add(source);tiny.width=taps.length*3;}
   target=grade(mean,{indoor:n?.indoor||flat,vision});
   if(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches){active=target;apply(active);return;}
   if(!raf){lastStep=now-16;raf=root.requestAnimationFrame(blend);}
  }
  return {sync};
 }
 root.LingfoForegroundLight={mount,grade,sampleRGB,matrix,uv};
 if(typeof module==='object')module.exports=root.LingfoForegroundLight;
})(typeof globalThis==='object'?globalThis:this);
