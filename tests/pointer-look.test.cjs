const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(require('node:path').join(__dirname,'../public/ghost-bridge/pointer-look.js'),'utf8');
const create=vm.runInNewContext(src+'; LingfoPointerLook.create', {requestAnimationFrame(){},cancelAnimationFrame(){},setTimeout,clearTimeout});
function setup({reject=false,reduced=false}={}){
 const doc=new EventTarget(),status=[],motion=[],frames=new Map(),timers=new Map();let uid=0,can=true,request=0;
 doc.pointerLockElement=null;
 const emit=name=>doc.dispatchEvent(new Event(name));
 const view={clientWidth:1300,clientHeight:780,requestPointerLock(){request++;if(reject)throw new Error('sandbox')}};
 doc.exitPointerLock=()=>{doc.pointerLockElement=null;emit('pointerlockchange')};
 const camera=create({doc,view,canStart:()=>can,onStatus:s=>status.push(s),onMove:(x,y)=>motion.push([x,y]),reduced:()=>reduced,
  frame:f=>{frames.set(++uid,f);return uid},cancel:id=>frames.delete(id),later:f=>{timers.set(++uid,f);return uid},clear:id=>timers.delete(id)});
 return {doc,view,camera,status,motion,setCan:v=>{can=v},request:()=>request,
  grant:()=>{doc.pointerLockElement=view;emit('pointerlockchange')},escape:()=>doc.exitPointerLock(),tick:(t=16)=>{for(const [id,f] of [...frames]){frames.delete(id);f(t)}},
  fail:()=>emit('pointerlockerror')};
}
test('native acquisition gates the true centered state; middle toggle restores the pointer',()=>{
 const q=setup();q.camera.toggle();assert.deepEqual(q.status,['pending']);assert.equal(q.camera.active(),false);
 q.grant();assert.equal(q.camera.active(),true);assert.deepEqual(q.status,['pending','active']);
 q.camera.toggle();assert.equal(q.doc.pointerLockElement,null);assert.equal(q.camera.busy(),false);
 assert.deepEqual(q.status,['pending','active','off']);assert.equal(q.request(),1);
});
test('use smoothed relative movement; discard an acquisition warp, and never drift after release',()=>{
 const q=setup();q.camera.toggle();q.grant();q.camera.move({movementX:750,movementY:0});q.tick();
 assert.deepEqual(q.motion,[]);
 q.camera.move({movementX:105,movementY:-24});q.tick(32);assert.ok(q.motion[0][0]>0&&q.motion[0][0]<105);
 for(let i=4;i<50;i++)q.tick(i*16);assert.ok(Math.abs(q.motion.reduce((acc,m)=>acc+m[0],0)-105)<.01);
 q.camera.move({movementX:80,movementY:0});q.escape();const c=q.motion.length;q.tick(850);
 assert.equal(q.motion.length,c);assert.equal(q.camera.busy(),false);
});
test('denied iframe and fixed view fail safely rather than indicating a fake lock',()=>{
 const denied=setup({reject:true});denied.camera.toggle();
 assert.deepEqual(denied.status,['pending','off','unavailable']);assert.equal(denied.camera.busy(),false);
 const flat=setup();flat.setCan(false);assert.equal(flat.camera.toggle(),false);assert.equal(flat.request(),0);
 const late=setup();late.camera.toggle();late.camera.release();late.grant();
 assert.equal(late.doc.pointerLockElement,null);assert.equal(late.camera.active(),false);
});
test('reduced motion applies the input immediately; opening a panel cancels a pending acquisition',()=>{
 const q=setup({reduced:true});q.camera.toggle();q.grant();q.camera.move({movementX:60,movementY:10});q.tick(16);
 assert.deepEqual(q.motion,[[60,10]]);q.camera.release();q.camera.toggle();q.setCan(false);q.grant();
 assert.equal(q.camera.active(),false);assert.equal(q.doc.pointerLockElement,null);
});
test('held pose anchors are inside each item crop; hanging items stay vertical',()=>{
 const held=vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../public/ghost-bridge/held-view.js'),'utf8')+'; LingfoHeld');
 const ids=['item_oil_lamp','item_bronze_ruler','item_red_umbrella','item_cat_bell','item_tea','item_lamp_oil','item_healing_powder','item_herbal_soup'];
 for(const id of ids){
  const p=held.pose(id);assert.ok(p.x>0&&p.x<p.width&&p.y>0&&p.y<p.height,id);
 }
 assert.equal(held.pose('item_oil_lamp').angle,0);assert.equal(held.pose('item_cat_bell').angle,0);
 assert.ok(held.pose('item_red_umbrella').angle>0);assert.equal(held.pose('item_music_box'),null);
});
test('four distinct references map to real prop contacts rather than recoloring one hand',()=>{
 const held=vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../public/ghost-bridge/held-view.js'),'utf8')+'; LingfoHeld');
 const get=id=>held.handProfiles[held.pose(id).profile];
 assert.notEqual(get('item_oil_lamp').source,get('item_red_umbrella').source);
 assert.equal(get('item_oil_lamp').mirror,false);assert.ok(get('item_red_umbrella').mirror);
 const key=['item_lamp_oil','item_cat_bell','item_oil_lamp','item_red_umbrella'];
 assert.deepEqual(key.map(id=>get(id).source),key.map((_,i)=>'lin-grip-'+(i+1)+'.webp'));
 const art=require('node:path').join(__dirname,'../public/ghost-bridge/art');
 for(const id of key)assert.ok(fs.statSync(require('node:path').join(art,get(id).source)).size>10000);
 assert.notEqual(held.pose('item_cat_bell').profile,held.pose('item_lamp_oil').profile);
 for(const p of Object.values(held.handProfiles))assert.ok(p.contact[0]<p.w&&p.contact[1]<p.h);
});
