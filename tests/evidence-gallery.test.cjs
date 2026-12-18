const test=require('node:test'),assert=require('node:assert/strict'),{readFileSync}=require('node:fs'),{resolve}=require('node:path'),{runInNewContext}=require('node:vm');
function boot(){
 const c={};c.window=c;
 for(const f of ['acts/early.js','acts/late.js','investigation-data.js','paper-workshop.js','town-guide.js','evidence-book.js','game-core.js','art-catalog.js','overlay.js'])runInNewContext(readFileSync(resolve(__dirname,'../public/ghost-bridge/',f),'utf8'),c);
 return c;
}
test('F9 artwork preview opens registered content but does not fabricate a missing intro or modify official unlocks',()=>{
 const {LingfoGame:g,LingfoArtCatalog:c,LingfoOverlay:o}=boot(),before=JSON.stringify([g.state,g.codex]);
 assert.equal(g.debug.unlockArt(),false);assert.equal(c.scenes(g).filter(x=>x.open).length,1);
 g.debug.toggle();assert.equal(g.debug.unlockArt(),true);
 assert.equal(o.galleryData(g).people.filter(x=>x.open).length,10);
 assert.equal(c.scenes(g).filter(x=>x.open).length,4);
 assert.ok(c.scenes(g).find(x=>x.id==='intro-cg').pending);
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
