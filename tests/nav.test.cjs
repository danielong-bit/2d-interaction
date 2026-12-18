const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs'),vm=require('node:vm'),base=require('node:path').join(__dirname,'../public/ghost-bridge');const root={};const load=(name)=>{const f=base+'/'+name,m={exports:{}};vm.compileFunction(fs.readFileSync(f,'utf8'),['module','globalThis'],{filename:f})(m,root);return m.exports};load('panorama.js');const nav=load('game-nav.js');
const cross=[{key:'w',to:'north',u:.3,v:.5},{key:'a',to:'shop',u:.75,v:.6},{key:'s',to:'south'},{key:'d',to:'east',u:.11,v:.71}];
test('one authored WASD key identifies the same room independent of panoramic position',()=>{
 for(const y of [0,37,180,356])for(const [key,target] of [['KeyW','north'],['KeyA','shop'],['KeyS','south'],['KeyD','east']])assert.equal(nav.routeForKey(cross,key,y).to,target);
 assert.equal(nav.routeForKey(cross,'a').to,'shop');assert.equal(nav.routeForKey(cross,'KEYA').u,.75);
});
test('the authored locked route is kept for the engine hint, and missing keys never pick another room',()=>{
 const locked={key:'w',to:'secret',locked:true};assert.strictEqual(nav.routeForKey([locked,...cross.slice(1)],'KeyW'),locked);
 assert.equal(nav.routeForKey(cross.slice(1),'KeyW'),null);assert.equal(nav.routeForKey(cross,'KeyE'),null);assert.equal(nav.routeForKey([{to:'shortway'}],'KeyS'),null);
});
test('mouse only begins view turns with the right button; primary finger and pen remain usable',()=>{
 assert.equal(nav.gesture({pointerType:'mouse',button:0,isPrimary:true}),false);
 assert.equal(nav.gesture({pointerType:'mouse',button:2,isPrimary:true}),true);
 assert.equal(nav.gesture({pointerType:'touch',button:0,isPrimary:true}),true);
 assert.equal(nav.gesture({pointerType:'touch',button:0,isPrimary:false}),false);
 assert.equal(nav.gesture({pointerType:'pen',button:0}),true);
});
