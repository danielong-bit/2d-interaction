(function(root){
 'use strict';
 const order=['phone','lin','back','cat','front','aisle','step','welcome','gate'];
 const clamp=(n)=>Math.max(0,Math.min(1,n)), smooth=(a,b,t)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)};
 function create(doc,stage,assets,reduced,phone){
  const canvas=doc.createElement('canvas');canvas.className='nb-redplate';canvas.setAttribute('aria-hidden','true');stage.append(canvas);
  const c=canvas.getContext('2d');if(!c)return null;
  const load=name=>{const img=new Image();img.src=name==='gate'?'./art/gate.webp':'./art/nightbus-red/'+name+'.webp';assets.push(img.decode().catch(()=>{}));return img};
  const bus=load('bus'),cross=load('crossing'),keeper=load('keeper'),gate=load('gate');
  const qr=i=>[i%2*.5,i>=2?.5:0,.5,.5];
  const spots=Array.from({length:86},(_,i)=>[(i*.618033989)%1,(i*.348923)%1,(i*.47337)%1]);
  let W=0,H=0;
  function plate(img,[u,v,a,b],scale=1,dx=0,dy=0,opacity=1,subject=.5){
   const nw=img.naturalWidth,nh=img.naturalHeight;if(!nw||!nh)return;
   const sw=nw*a-2,sh=nh*b-2;
   const fit=Math.max(W/sw,H/sh)*scale,w=sw*fit,h=sh*fit;
   const x=(W-w)*subject+dx,y=(H-h)*.5+dy;
   c.globalAlpha=clamp(opacity);c.drawImage(img,nw*u+1,nh*v+1,sw,sh,x,y,w,h);c.globalAlpha=1;return [x,y,w,h];
  }
  function glow(x,y,r,rgba,alpha=1){
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba);g.addColorStop(1,'transparent');c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(0,0,W,H);c.globalAlpha=1;
  }
  function rain(t,amp,low=0){
   if(!amp)return;
   for(const [x,y,z] of spots){const fy=(y+t*(.55+z*.7))%1;if(fy<low)continue;const xx=((x-.05*fy+1)%1)*W;
    c.beginPath();c.strokeStyle='rgba(173,183,190,'+((.035+z*.14)*amp)+')';c.lineWidth=.5+z*.8;
    c.moveTo(xx,fy*H);c.lineTo(xx-H*.007,(fy+.009+.023*z)*H);c.stroke();
   }
  }
  function paint(s,t,live){
   const id=order.indexOf(s.id), still=!!reduced(), time=still?s.start+s.seconds*.47:t,u=clamp((time-s.start)/s.seconds);
   const r=stage.getBoundingClientRect(), d=Math.min(1.35,1440/Math.max(r.width,r.height),devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);
   if(!w||!h)return false;
   const required=id<4?bus:id===7?keeper:id===8?cross:cross;if(!required.naturalWidth)return false;
   if(W!==w||H!==h){canvas.width=W=w;canvas.height=H=h}
   canvas.style.opacity=String(live&&id===8?1-smooth(37.25,39.11,t):1);
   c.fillStyle='#090d0f';c.fillRect(0,0,W,H);
   const j=still?0:Math.sin(time*8.1)*H*.0022+Math.cos(time*15)*H*.0009;
   if(id<4){
    const pos=plate(bus,qr(id),1.018+(still?0:u*(id===3?.036:.021)),0,j,id===0?1:1,[.53,.59,.49,.65][id]);
    if(id===0&&pos){
     const [x,y,w,h]=pos;
     if(phone?.readyState>=2){
      c.save();c.beginPath();c.moveTo(x+w*.471,y+h*.153);c.lineTo(x+w*.625,y+h*.166);c.lineTo(x+w*.61,y+h*.81);c.lineTo(x+w*.45,y+h*.795);c.closePath();c.clip();
      c.globalAlpha=.83;c.drawImage(phone,x+w*.45,y+h*.152,w*.176,h*.66);c.restore();
     }
     c.fillStyle='#120f13bf';c.fillRect(x+w*.477,y+h*.153,w*.144,h*.038);c.fillStyle='#f2e8e0';c.font='600 '+Math.max(8,H*.022)+'px sans-serif';c.fillText('00:00  ·  无服务',x+w*.479,y+h*.181,w*.14);
    }
    if(id===1)glow(W*.61,H*.73,H*.57,'rgba(107,165,193,.16)',.72+.18*Math.sin(time*4));
    if(id===2)glow(W*.10,H*.35,H*.86,'rgba(109,152,157,.17)',u);
    if(id<=2)rain(time,.20);
   }else if(id===4){
    plate(cross,qr(0),1.022+.14*smooth(0,.94,u),0,j,1,.49);
    if(!still){
     const blade=(time-s.start)*1.47, angle=-.99+1.8*(.5-.5*Math.cos(blade*Math.PI));
     const x=W*.53,y=H*.835,L=H*.77;
     c.beginPath();c.lineCap='round';c.moveTo(x,y);c.lineTo(x+Math.sin(angle)*L,y-Math.cos(angle)*L);c.strokeStyle='#14191e';c.lineWidth=Math.max(2,H*.0072);c.stroke();
    }
    rain(time,(still?.15:.23+.14*Math.sin(time*5)));
   }else if(id===5||id===6){
    const drift=still?0:Math.sin(u*Math.PI*(id===5?5:4))*H*.010;
    plate(cross,qr(id===5?1:2),1.045+.13*smooth(0,.95,u),0,drift,1,id===5?.59:.55);
    if(id===6){rain(time,.62);const splash=t-27.64;if(splash>0&&splash<.26&&!still){for(let i=0;i<15;i++){const a=i*2.39;c.fillStyle='rgba(178,195,204,'+(.64*(1-splash/.26))+')';c.fillRect(W*.47+Math.cos(a)*splash*W*.44,H*.71+Math.sin(a)*splash*H*.3-splash*H*.15,1.6,1.6)}}}
   }else if(id===7){
    plate(keeper,[0,2/3,1,1/3],1.018+.026*u,0,j*.18,1,.57);
    rain(time,.68);glow(W*.90,H*.38,H*.56,'rgba(153,40,26,.14)',.66+.28*Math.sin(time*8));
   }else{
    if(gate.naturalWidth)plate(gate,[0,0,1,1],1,0,0,1,.5);
    plate(cross,qr(3),1.014,0,j*.17,1-smooth(.29,.69,u),.52);
    glow(W*.53,H*.66,H*.83,'rgba(154,164,169,.37)',Math.sin(Math.PI*u)*.87);
    rain(time,.75);
   }
   return true;
  }
  return {canvas,paint};
 }
 root.LingfoRedCut={create};
})(globalThis);
