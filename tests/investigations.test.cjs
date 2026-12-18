const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../public/ghost-bridge');
function boot(resources){
 const c={};c.window=c;vm.createContext(c);
 for(const f of ['acts/early.js','acts/late.js',...(resources?['investigation-data.js','investigation-ui.js']:[]),'game-core.js'])vm.runInContext(fs.readFileSync(path.join(base,f),'utf8'),c);
 return c;
}
test('13 investigations use independent full-frame plates across 12 rooms without modifying original actions',()=>{
 const x=boot(true),base=boot(false),objects=Object.values(x.LingfoTraces.clues);
 assert.equal(objects.length,13);assert.equal(new Set(objects.map(c=>c.room)).size,12);
 assert.equal(new Set(objects.map(c=>x.LingfoTraceUI.art(c))).size,13);
 for(const c of objects){
  assert.ok(x.LingfoGame.data.nodes[c.room].actions.some(a=>a.id===c.id));
  assert.match(x.LingfoTraceUI.art(c),/1120 700/);
  assert.doesNotMatch(x.LingfoTraceUI.art(c),/<image|\.webp/);
 }
 for(const [id,n] of Object.entries(x.LingfoGame.data.nodes)){
  const original=base.LingfoGame.data.nodes[id];
  assert.equal(JSON.stringify(n.exits),JSON.stringify(original.exits));
  assert.equal(JSON.stringify(n.actions?.filter(a=>!a.trace)),JSON.stringify(original.actions));
 }
});
test('trace notes are collected independently and every lock requires a correct answer, then single pickup',()=>{
 const {LingfoGame:g,LingfoTraces:t}=boot(true),before=JSON.stringify(g.state);
 g.debug.toggle();
 for(const c of Object.values(t.clues)){
  g.debug.jump(c.room);
  const reserve=g.state.act,mem=Object.keys(g.state.memories).length;
  assert.ok(g.interact(c.id).ok);assert.equal(g.state.seen[c.physicalNote.id],undefined);
  if(c.lock){
   const id=c.lock.item,num=g.state.items[id]||0;
   assert.equal(g.collectTrace(c.id).ok,false);assert.equal(g.notePhysical(c.id).ok,false);
   assert.equal(g.answer(c.id,c.lock.keys.map(()=>'?')).ok,false);
   assert.equal(g.answer(c.id,c.lock.answer).ok,true);
   assert.equal(g.state.items[id]||0,num);
   assert.equal(g.collectTrace(c.id).ok,true);assert.equal(g.collectTrace(c.id).ok,false);
   assert.equal(g.state.items[id],num+1);
  }
  assert.equal(g.notePhysical(c.id).ok,true);assert.ok(g.state.seen[c.physicalNote.id]);
  assert.equal(g.state.act,reserve);assert.equal(Object.keys(g.state.memories).length,mem);
 }
 g.debug.toggle();assert.equal(JSON.stringify(g.state),before);
});
test('F9 lists all 17 inspections and prepares a locked drawer without touching the live run',()=>{
 const {LingfoGame:g}=boot(true),original=JSON.stringify(g.state);
 assert.equal(g.debug.investigations().length,0);
 assert.equal(g.debug.openInvestigation('shop_shrine','shop_drawer'),false);
 g.debug.toggle();
 assert.equal(g.debug.investigations().length,17);
 assert.equal(g.debug.openInvestigation('gate','shop_drawer'),false);
 assert.equal(g.debug.openInvestigation('shop_shrine','shop_drawer'),true);
 assert.equal(g.state.room,'shop_shrine');assert.equal(g.state.flags.paper_lock_open,true);
 assert.equal(g.interact('shop_drawer').ok,true);assert.equal(g.state.seen.shop_drawer,true);
 assert.equal(g.debug.openInvestigation('shop_shrine','shop_drawer'),true);
 assert.equal(g.state.seen.shop_drawer,undefined);
 assert.equal(g.interact('shop_drawer').dialog.replay,undefined);
 g.debug.toggle();assert.equal(JSON.stringify(g.state),original);
});
