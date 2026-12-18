const test=require('node:test'),assert=require('node:assert/strict'),{readFileSync}=require('node:fs'),{resolve}=require('node:path'),{runInNewContext}=require('node:vm');
function boot(){
 const c={};c.window=c;
 for(const f of ['acts/early.js','acts/late.js','investigation-data.js','paper-workshop.js','town-guide.js','evidence-book.js','rough-cinematics.js','npc-stage.js','game-core.js','art-catalog.js','overlay.js'])runInNewContext(readFileSync(resolve(__dirname,'../public/ghost-bridge/',f),'utf8'),c);
 return c;
}
test('F9 artwork preview opens registered content but does not mark the rough intro as seen or modify official unlocks',()=>{
 const {LingfoGame:g,LingfoArtCatalog:c,LingfoOverlay:o}=boot(),before=JSON.stringify([g.state,g.codex]);
 assert.equal(g.debug.unlockArt(),false);assert.equal(c.scenes(g).filter(x=>x.open).length,1);
 g.debug.toggle();assert.equal(g.debug.unlockArt(),true);
 assert.equal(o.galleryData(g).people.filter(x=>x.open).length,10);
 assert.equal(c.scenes(g).filter(x=>x.open).length,6);
 assert.equal(c.scenes(g).find(x=>x.id==='intro-cg').film,'intro');
 assert.ok(!g.codex.cinematics.intro);
 assert.ok(g.markFilm('bridge'));
 assert.equal(c.profile('lin').works.length,3);
 g.debug.toggle();assert.equal(JSON.stringify([g.state,g.codex]),before);
});
test('each registered inference checks all clues, allows wrong retries and only records a journal conclusion',()=>{
 const {LingfoGame:g,LingfoEvidence:b}=boot(),before=JSON.stringify(g.state);
 g.debug.toggle();
 for(const c of b.rows){
  const expected=b.tokens(c,g.data).answer;
  assert.ok(expected.length,c.id);assert.equal(g.inferEvidence(c.id,expected).ok,false);
  for(const p of c.papers)g.state.seen[p.id]=true;
  assert.equal(g.inferEvidence(c.id,['not-a-token']).ok,false);
  assert.equal(g.inferEvidence(c.id,expected).ok,true);
  assert.equal(g.state.seen['inference_'+c.id],true);
  assert.equal(g.state.seen[c.action||c.physical],undefined);
 }
 assert.equal(g.state.act,1);
 assert.deepEqual(Object.keys(g.state.items),['item_oil_lamp']);
 g.debug.toggle();assert.equal(JSON.stringify(g.state),before);
});
test('missing proof hints group undiscovered areas, expose visited rooms, and never expose the evidence itself',()=>{
 const {LingfoGame:g,LingfoEvidence:b}=boot(),c=b.cases.coffin;
 const initial=b.searchAreas(c,g.state,g.data);
 assert.equal(initial.length,2);
 assert.ok(initial.some(x=>x.title==='东岸一带'&&x.count===2&&x.room===null));
 assert.ok(!JSON.stringify(initial).includes('碑林'));
 g.state.visited.grave_lanterns=true;g.state.seen.trace_clapper_entry=true;
 const next=b.searchAreas(c,g.state,g.data);
 assert.ok(next.some(x=>x.title.includes('无名碑林')&&x.room==='grave_lanterns'));
 assert.ok(!JSON.stringify(next).includes('碑　肆'));
 assert.equal(b.device(c,g.data).room,'grave_mortuary');
});
test('the rough cast points at nine authored conversations without bypassing their visibility requirements',()=>{
 const {LingfoGame:g,LingfoNpcStage:n}=boot();
 const actions=Object.values(g.data.nodes).flatMap(room=>(room.actions||[]).filter(a=>a.kind==='talk'));
 const keys=actions.map(n.spec).filter(Boolean).map(x=>x.id);
 assert.equal(new Set(keys).size,9);
 const dub=actions.find(a=>a.id==='paper_npc_sun');
 assert.equal(n.spec(dub),null,'the same shopkeeper should never be duplicated in the room');
 const ghost=actions.find(a=>a.id==='bridge_bride');
 assert.equal(g.allow(ghost.need),false);
 g.state.flags.seal_1=true;assert.equal(g.allow(ghost.need),true);
});
