const {test}=require('node:test'),assert=require('node:assert/strict');
require('../public/ghost-bridge/story-thread.js');
const {thread,notes,actions}=globalThis.LingfoStoryThread;
test('the five mainline questions unlock on evidence, not fabricated chapter answers',()=>{
 const flags={gate_tied:true}, s={flags,visited:{gate:true},act:1};
 assert.equal(thread(s).id,'arrival');assert.equal(notes(s).length,0);
 delete flags.gate_tied;flags.gate_unbound=true;s.act=2;
 assert.equal(thread(s).id,'names');assert.equal(notes(s).length,1);
 flags.shop_done=true;assert.equal(thread(s).id,'words');
 flags.seal_1=true;assert.equal(thread(s).id,'return');
 flags.seal_2=true;assert.equal(thread(s).id,'answer');
 assert.equal(notes(s).length,4);
 s.ending='normal';assert.equal(notes(s).length,5);
});
test('legacy town visits are recognized, without inventing evidence',()=>{
 const s={flags:{},act:1,visited:{gate:true,north:true}};
 assert.equal(thread(s).id,'names');assert.deepEqual(notes(s),[]);
});
test('optional contextual objects never grant a reward or replace a route',()=>{
 assert.deepEqual(Object.keys(actions),['shop_work','house_study','bridge','temple_well','hall']);
 assert.ok(Object.values(actions).flat().every(a=>a.storyEcho&&a.kind==='read'&&a.need?.[0].startsWith('flag:')&&!a.effect&&!a.puzzle&&a.u>0&&a.u<1&&a.v>0&&a.v<1));
});
