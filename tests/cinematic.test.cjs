const test=require('node:test'),assert=require('node:assert/strict');
const {wrap,clampZoom,lens,point,paint,pitch,layerStrip,detailAllowed}=require('node:vm').runInNewContext(
 require('fs').readFileSync(require('path').join(__dirname,'../public/ghost-bridge/panorama.js'),'utf8')+'; LingfoPanorama;');
test('center stays fixed, zoom projects scene markers at the same magnification',()=>{
 const w=1280,h=720;
 assert.equal(clampZoom(0),1);assert.equal(clampZoom(3),2.35);assert.equal(clampZoom(NaN),1);
 assert.equal(lens(w,h,2),lens(w,h)*2);
 assert.equal(point(.5,.5,180,0,w,h,2).x,w/2);
 const p=point(.53,.54,180,0,w,h),q=point(.53,.54,180,0,w,h,2);
 assert.ok(Math.abs((p.x-w/2)*2-(q.x-w/2))<=1e-7);assert.ok(q.y>p.y);
 assert.equal(point(.60,.5,180,0,w,h,2.35),null);
});
test('equirectangular zoom samples narrower texture while keeping the wrap continuous',()=>{
 const image={naturalWidth:8192,naturalHeight:4096};
 const draw=(zoom)=>{
  const calls=[];assert.equal(paint({drawImage(...xs){calls.push(xs)}},image,wrap(360),0,1920,1080,zoom),true);
  for(const [,sx,sy,sw,sh] of calls){assert.ok(sx>=0&&sx+sw<=image.naturalWidth+.001);assert.ok(sy>=0&&sy+sh<=image.naturalHeight+.001)}
  assert.ok(calls.some(([,sx])=>sx<10));assert.ok(calls.some(([,sx])=>sx>8182));
  return calls.reduce((n,x)=>n+x[3],0);
 };
 assert.ok(draw(2)<draw(1)*.65);
});

test('a clipped plate keeps the source and display crops aligned',()=>{
 const calls=[],ctx={drawImage(...a){calls.push(a)}},el={naturalWidth:200,naturalHeight:100};
 const plate={el,left:10,right:110,top:5,bottom:55};
 layerStrip(ctx,plate,0,0,40,20,2,80,60);
 assert.deepEqual(calls[0],[el,0,0,60,30,22,15,60,45]);
 layerStrip(ctx,plate,100,35,20,40,2,60,80);
 assert.deepEqual(calls[1],[el,180,60,20,40,2,0,30,40]);
 layerStrip(ctx,plate,180,180,20,40,2,60,80);
 assert.equal(calls.length,2);
});
test('the two half-posts match across the longitude seam even at maximum zoom',()=>{
 const base={naturalWidth:1774,naturalHeight:887},post={width:136,height:887};
 const layers=[0,1774].map(x=>({el:post,left:x-68,right:x+68,top:0,bottom:887}));
 for(const angle of [-1,0,1,359]){
  const calls=[];
  paint({drawImage(img,...a){if(img===post)calls.push(a)}},base,angle,0,1366,768,2.35,layers);
  assert.ok(calls.length>10);
  for(const [sx,sy,sw,sh] of calls){
   assert.ok(sx>=0&&sx+sw<=136.001&&sy>=0&&sy+sh<=887.001);
  }
  for(let i=1;i<calls.length;i++)assert.ok(Math.abs(calls[i][0]-calls[i-1][0]-calls[i-1][2])<.001);
 }
});
test('the highest detail requires a sufficiently wide fine pointer device and normal data mode',()=>{
 assert.ok(detailAllowed(1366,false,8,false));
 assert.ok(detailAllowed(1024,false,undefined,undefined));
 for(const args of [[819,false,8,false],[844,true,8,false],[1920,false,2,false],[1280,false,8,true]])assert.equal(detailAllowed(...args),false);
});
test('vertical motion reaches both ceiling and sill without crossing the poles',()=>{
 assert.equal(pitch(0,-1000,720),42);assert.equal(pitch(0,1000,720),-42);
 for(const v of [.307,.716]){
  const p=point(.50,v,180,(v-.5)*180,1366,768,2.35);
  assert.ok(Math.abs(p.y-384)<.01);
 }
});