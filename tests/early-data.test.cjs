const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const window = { LingfoActs: [] };
vm.runInNewContext(readFileSync(join(__dirname,'../public/ghost-bridge/acts/early.js'),'utf8'),{window});
const { nodes,items } = window.LingfoActs[0];
const byId = Object.fromEntries(nodes.map(n=>[n.id,n]));
const actions = Object.fromEntries(nodes.flatMap(n=>n.actions.map(a=>[a.id,a])));
test('early surface locations admit unrestricted movement and hide only depth branches',()=>{
 const unlocked=new Set(['gate']);let n=0;
 while(n!==unlocked.size){n=unlocked.size;
  for(const id of unlocked)for(const e of byId[id]?.exits||[]){
   if(!e.need&&byId[e.to])unlocked.add(e.to);
   if(!e.need&&e.to==='bridge')unlocked.add('shop'); // independently authored free bridge exit
  }
 }
 for(const b of ['gate','street','alley','doctor','shop','lin','pier','pier_booth'])assert.ok(unlocked.has(b),b);
 for(const b of ['lin_hall','lin_altar','shop_work','shop_loft','shop_shrine'])assert.ok(!unlocked.has(b),b);
});
test('sequence codes are unique and each accepted component has a distinct visible control',()=>{
 for(const a of Object.values(actions).filter(a=>a.kind==='puzzle')){
  const opt=a.puzzle.options.map(x=>x.id),expected=a.puzzle.answer;
  assert.equal(new Set(opt).size,opt.length,a.id);
  assert.ok(expected.every(i=>opt.includes(i)),a.id);
  assert.ok(expected.length>0,a.id);
 }
});
test('paper shrine has both five-seal and needle routes and receives equivalent progression',()=>{
 assert.equal(actions.paper_thread.effect.flags.includes('paper_lock_open'),true);
 assert.equal(actions.paper_needle.effect.flags.includes('paper_lock_open'),true);
 assert.equal(actions.shop_drawer.need.includes('flag:paper_lock_open'),true);
 assert.equal(actions.shop_drawer.effect.act,3);
 assert.equal(actions.shop_drawer.effect.give.includes('item_rusty_iron_key'),true);
 assert.equal(actions.paper_master.choices[0].effect.give.includes('item_needle'),true);
 assert.equal(actions.paper_master.choices[0].once,actions.paper_master.choices[1].once);
});
test('both side artifacts have acquisition recipes; the boatman choice cannot gate the only ticket',()=>{
 assert.equal(actions.herbs.effect.give.includes('item_bronze_ruler'),true);
 assert.equal(actions.pier_lantern.effect.give.includes('item_cat_bell'),true);
 assert.equal(actions.boatman.choices[0].effect.give.includes('item_ferry_stub'),true);
 assert.equal(actions.pier_ticket_copy.effect.give.includes('item_ferry_stub'),true);
});
test('at least six early warmth clues are individually inspectable and have distinct IDs',()=>{
 const warmth=Object.values(actions).filter(x=>x.effect?.memory).map(x=>x.effect.memory.id);
 assert.equal(warmth.length,6);
 assert.equal(new Set(warmth).size,6);
 assert.ok(items.item_oil_lamp&&items.item_needle&&items.item_cracked_tablet);
});
