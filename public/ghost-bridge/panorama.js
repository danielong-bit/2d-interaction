(function(root){
 'use strict';
 const RAD=Math.PI/180, WEST=0,EAST=180;
 const wrap=(n,period=360)=>(((Number.isFinite(n)?n:0)%period)+period)%period;
 const delta=(to,from)=>wrap(to-from+180)-180;
 const turn=(origin,dx,width)=>wrap(origin-(dx*91)/Math.max(240,width||0));
 const pitch=(origin,dy,height)=>Math.max(-42,Math.min(42,origin-dy*48/Math.max(250,height||0)));
 const clampZoom=n=>Math.max(1,Math.min(2.35,Number.isFinite(n)?n:1));
 function lens(width,height,zoom=1){
  // Stable horizontal 78° in landscape; cap portrait vertical FOV so the
  // picture doesn't stretch and falsely suggest independent 3D motion.
  return clampZoom(zoom)*Math.max(width*.5/Math.tan(39*RAD),height*.5/Math.tan(47*RAD));
 }
 function point(u,v,yaw,tilt,width,height,zoom=1){
  const f=lens(width,height,zoom),a=delta(360*u,yaw)*RAD;
  if(Math.abs(a)>=Math.PI*.5)return null;
  const x=width*.5+f*Math.tan(a),len=Math.hypot(f,x-width*.5);
  const [top,size]=vertical(len,tilt,height),y=(v-top)*height/size;
  return x>=0&&x<=width&&y>=0&&y<=height?{x,y}:null;
 }
 function vertical(distance,tilt,height){
  const size=2*Math.atan2(height*.5,distance)/Math.PI;
  return [Math.max(0,Math.min(1-size,.5+tilt/180-size*.5)),size];
 }
 function span(u0,u1,width){
  const length=(u1-u0)*width;if(!(length>0))return [];
  const start=wrap(u0,1)*width,first=Math.min(length,width-start);
  return first<length-1e-7?[[start,first],[0,length-first]]:[[start,length]];
 }
 // Draw only the intersection of this projected strip and a transparent
 // detail plate. Bounds are expressed in pixels of the ORIGINAL panorama.
 function layerStrip(ctx,plate,x,y,w,h,dx,dw,dh){
  const {el,left,top,right,bottom}=plate;
  const a=Math.max(x,left),b=Math.min(x+w,right),c=Math.max(y,top),d=Math.min(y+h,bottom);
  const iw=el?.naturalWidth||el?.width,ih=el?.naturalHeight||el?.height;
  if(!(b>a&&d>c&&iw&&ih))return;
  const kx=iw/(right-left),ky=ih/(bottom-top);
  ctx.drawImage(el,(a-left)*kx,(c-top)*ky,(b-a)*kx,(d-c)*ky,
   dx+(a-x)*dw/w,(c-y)*dh/h,(b-a)*dw/w,(d-c)*dh/h);
 }
 function detailAllowed(width,coarse,memory,saveData){
  return width>=820&&!coarse&&(!memory||memory>=4)&&!saveData;
 }
 function paint(ctx,image,yaw,tilt,width,height,zoom=1,layers=[]){
  if(!ctx||!(image?.naturalWidth>0)||!width||!height)return false;
  const sw=image.naturalWidth,sh=image.naturalHeight,f=lens(width,height,zoom);
  // Canvas2D strip reprojection. Longitude wraps, so a frame that straddles
  // zero still samples both edges of the same panorama.
  const tile=Math.max(2,Math.ceil(width/480));
  for(let x=0;x<width;x+=tile){
   const next=Math.min(width,x+tile),mid=(x+next)*.5-width*.5;
   const u0=(yaw+Math.atan((x-width*.5)/f)/RAD)/360;
   const u1=(yaw+Math.atan((next-width*.5)/f)/RAD)/360;
   const [top,ratio]=vertical(Math.hypot(mid,f),tilt,height),sy=top*sh,size=ratio*sh;
   const portions=span(u0,u1,sw);let dx=x;
   for(const [sx,count] of portions){
    const dw=(next-x)*count/((u1-u0)*sw);
    if(count>0)ctx.drawImage(image,Math.max(0,Math.min(sw-1e-6,sx)),sy,Math.min(count,sw-sx),size,dx,0,dw+.025,height);
    for(const layer of layers)layerStrip(ctx,layer,sx,sy,count,size,dx,dw+.025,height);
    dx+=dw;
   }
  }
  return true;
 }
 root.LingfoPanorama={WEST,EAST,wrap,delta,turn,pitch,clampZoom,lens,point,span,paint,layerStrip,detailAllowed};if(typeof module==='object')module.exports=root.LingfoPanorama;
})(typeof globalThis==='object'?globalThis:this);
