const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs'),vm=require('node:vm'),base=require('node:path').join(__dirname,'../public/ghost-bridge');const root={};const load=(name)=>{const f=base+'/'+name,m={exports:{}};vm.compileFunction(fs.readFileSync(f,'utf8'),['module','globalThis'],{filename:f})(m,root);return m.exports};load('panorama.js');const nav=load('game-nav.js');
const cross=[{to:'north',yaw:180},{to:'west',yaw:90},{to:'south',yaw:0},{to:'east',yaw:270}];
test('WASD chooses a relative exit and follows 360° yaw',()=>{
 for(const [key,target] of [['KeyW','north'],['KeyA','west'],['KeyS','south'],['KeyD','east']])assert.equal(nav.directional(cross,key,180).to,target);
 assert.equal(nav.directional(cross,'KeyW',359).to,'south');
 assert.equal(nav.directional(cross,'KeyD',270).to,'south');
});
test('hidden or gated exits are skipped when selecting; UI actions can still describe them',()=>{
 assert.notEqual(nav.directional([{to:'secret',yaw:180,locked:true},...cross.slice(1)],'KeyW',180).to,'secret');
 assert.equal(nav.directional([{to:'secret',yaw:180,disabled:true}],'KeyW',180),null);
 assert.equal(nav.directional(cross,'KeyE',180),null);
});
test('mouse only begins view turns with the right button; primary finger and pen remain usable',()=>{
 assert.equal(nav.gesture({pointerType:'mouse',button:0,isPrimary:true}),false);
 assert.equal(nav.gesture({pointerType:'mouse',button:2,isPrimary:true}),true);
 assert.equal(nav.gesture({pointerType:'touch',button:0,isPrimary:true}),true);
 assert.equal(nav.gesture({pointerType:'touch',button:0,isPrimary:false}),false);
 assert.equal(nav.gesture({pointerType:'pen',button:0}),true);
});
