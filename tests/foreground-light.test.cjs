const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const base=path.join(__dirname,'../public/ghost-bridge');
const mod=f=>vm.runInNewContext(fs.readFileSync(path.join(base,f),'utf8')+';'+(f==='panorama.js'?'LingfoPanorama':'LingfoForegroundLight'));
const l=mod('foreground-light.js'),pan=mod('panorama.js');
test('change exposure with the real background, preserve a minimum, and follow scene temperature',()=>{
 const dark=l.grade([12,15,23],{indoor:true}),day=l.grade([195,171,140]),ghost=l.grade([70,62,44],{vision:true});
 assert.ok(dark.exp>=.43&&dark.exp<day.exp);
 assert.ok(dark.white[2]>dark.white[0]&&day.white[0]>day.white[2]);
 assert.ok(ghost.sat<day.sat&&ghost.white[2]>ghost.white[0]);
 assert.equal(l.matrix(dark.exp,dark.sat,dark.white).split(' ').length,20);
});
test('bright fixture is retained as a warm cue without lifting exposure to white',()=>{
 const c=l.sampleRGB([[30,35,45,2],[35,36,47,2],[252,206,122,1],[26,28,38,2]]);
 assert.ok(c.every(x=>x<67));
 assert.equal(l.sampleRGB([]).length,3);
});
test('screen probe uses original panorama projection and tracks flat-plate crop',()=>{
 const f={w:1366,h:768,zoom:1.2,yaw:340,tilt:12,pan};
 const [u,v]=l.uv(.84,.66,f),dot=pan.point(u,v,f.yaw,f.tilt,f.w,f.h,f.zoom);
 assert.ok(dot&&Math.abs(dot.x-.84*f.w)<1e-5&&Math.abs(dot.y-.66*f.h)<1e-5);
 const a=l.uv(.85,.7,{...f,flat:true,iw:1536,ih:1024,flatX:0,flatY:0});
 const b=l.uv(.85,.7,{...f,flat:true,iw:1536,ih:1024,flatX:25,flatY:0});
 assert.ok(b[0]<a[0]&&a[1]===b[1]);
});
