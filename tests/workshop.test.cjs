const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const files=path.resolve(__dirname,'../public/ghost-bridge');
function boot(){
 const c={};c.window=c;vm.createContext(c);
 for(const f of ['acts/early.js','acts/late.js','investigation-data.js','paper-workshop.js','game-core.js'])vm.runInContext(fs.readFileSync(path.join(files,f),'utf8'),c);
 return c;
}
test('paper workshop adds twelve positioned props and four isolated F9 close-ups without rewards or plot skips on click',()=>{
 const {LingfoGame:g,LingfoWorkshop:p}=boot(),before=JSON.stringify(g.state);
 assert.equal(Object.keys(p.objects).length,12);assert.equal(Object.values(p.objects).filter(x=>x.kind==='ambient').length,8);
 g.debug.toggle();assert.equal(g.debug.investigations().length,21);
 for(const obj of Object.values(p.objects)){
  g.debug.jump(obj.room);
  assert.ok(g.room().actions.some(a=>a.id===obj.id));assert.ok(g.interact(obj.id).ok);
  assert.equal(g.state.seen[obj.id],undefined);assert.equal(g.state.act,1);
 }
 g.debug.toggle();assert.equal(JSON.stringify(g.state),before);
});
test('light position, paper figure, two proofs and final character are all required; reward is explicit and single-use',()=>{
 const {LingfoGame:g,LingfoWorkshop:p}=boot();g.debug.toggle();
 const figure=p.id('aisle_effigy'),rubbing=p.id('work_rubbing'),lock=p.id('work_lock');
 g.debug.jump('shop_work');assert.equal(g.paperObject(figure,'read',{lamp:'left',pose:'window'}).ok,false);
 assert.equal(g.paperObject(lock,'unlock','照').ok,false);assert.equal(g.paperObject(lock,'take').ok,false);
 g.debug.jump('shop_aisle');assert.equal(g.paperObject(figure,'read',{lamp:'right',pose:'window'}).ok,false);
 assert.equal(g.paperObject(figure,'read',{lamp:'left',pose:'door'}).ok,false);
 assert.ok(g.paperObject(figure,'read',{lamp:'left',pose:'window'}).ok);
 g.debug.jump('shop_work');assert.equal(g.paperObject(lock,'unlock','照').ok,false);
 assert.ok(g.paperObject(rubbing,'read').ok);assert.equal(g.paperObject(lock,'unlock','昭').ok,false);
 assert.ok(g.paperObject(lock,'unlock','照').ok);assert.equal(g.state.items.item_lamp_oil,undefined);
 assert.ok(g.paperObject(lock,'take').ok);assert.equal(g.paperObject(lock,'take').ok,false);
 assert.equal(g.state.items.item_lamp_oil,1);assert.equal(g.state.flags.paper_lock_open,undefined);
 assert.equal(Object.keys(g.state.memories).length,0);
});
test('Sun reacts to investigation, the echo requires a real trigger, and conversation presets remain in F9 only',()=>{
 const {LingfoGame:g,LingfoWorkshop:p}=boot(),before=JSON.stringify(g.state);
 assert.equal(g.debug.conversations().length,0);
 g.debug.toggle();assert.ok(g.debug.conversations().length>2);
 assert.equal(g.debug.openConversation('shop','paper_npc_sun','before'),'ready');
 assert.match(g.interact('paper_npc_sun').dialog.text,/在等/);
 assert.ok(!g.choose('paper_npc_sun',2).ok);
 assert.equal(g.debug.openConversation('shop_aisle','paper_npc_echo'),'locked');
 assert.equal(g.debug.openConversation('shop_aisle','paper_npc_echo','after'),'ready');
 assert.match(g.interact('paper_npc_echo').dialog.text,/紅袖|红袖/);
 assert.ok(g.choose('paper_npc_echo',0).ok);
 assert.ok(g.state.flags.paper_echo_reassured);
 assert.equal(g.debug.openConversation('shop','paper_npc_sun','after'),'ready');
 assert.match(g.interact('paper_npc_sun').dialog.text,/底单/);
 assert.ok(g.choose('paper_npc_sun',2).ok);assert.ok(!g.choose('paper_npc_sun',3).ok);
 assert.ok(g.state.flags.paper_side_mercy);assert.ok(g.state.seen[p.id('work_lock')]);
 g.debug.toggle();assert.equal(JSON.stringify(g.state),before);
});
