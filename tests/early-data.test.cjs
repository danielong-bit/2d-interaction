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
test('after the entrance cord the surface admits unrestricted movement and hides only depth branches',()=>{
 const unlocked=new Set(['gate']);let n=0;
 while(n!==unlocked.size){n=unlocked.size;
  for(const id of unlocked)for(const e of byId[id]?.exits||[]){
   if((!e.need||e.need.every(rule=>rule==='!flag:gate_tied'))&&byId[e.to])unlocked.add(e.to);
  }
 }
 for(const b of ['gate','street','street_north','alley','doctor','shop_gate','shop','shop_counter','shop_aisle','lin','pier','pier_booth'])assert.ok(unlocked.has(b),b);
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

test('the main street maps WASD to four physical destinations and reaches paper shop through its gate',()=>{
 const exits=room=>Object.fromEntries(byId[room].exits.map(e=>[e.key,e.to]));
 assert.deepEqual(exits('street'),{w:'street_north',a:'shop_gate',d:'bridge',s:'gate'});
 assert.equal(exits('shop_gate').w,'shop');
 assert.equal(exits('shop').s,'shop_gate');
 assert.equal(exits('shop').w,'shop_work');
 assert.equal(exits('shop').a,'shop_counter');
 assert.equal(exits('shop').d,'shop_aisle');
 assert.equal(exits('shop_work').a,'shop_loft');
 assert.equal(exits('shop_work').w,'shop_shrine');
 assert.equal(exits('street_north').a,'school');
 assert.equal(exits('street_north').w,'temple');
 assert.equal(byId.shop_gate.flat,undefined);
 assert.equal(byId.street_north.flat,undefined);
 for(const id of ['street','street_north','shop_gate','shop','shop_counter','shop_aisle','shop_work','shop_loft','shop_shrine']){
  for(const pin of byId[id].exits.concat(byId[id].actions)){
   assert.ok(Number.isFinite(pin.u)&&pin.u>=0&&pin.u<1,id+' horizontal anchor');
   assert.ok(Number.isFinite(pin.v)&&pin.v>=0&&pin.v<=1,id+' vertical anchor');
  }
 }
});
test('touching the shrine cabinet does not change the scene and retains the same item awards',()=>{
 assert.equal(actions.shop_drawer.kind,'use');
 assert.equal(actions.shop_drawer.ritual,'cabinet');
 assert.ok(actions.shop_drawer.effect.give.includes('item_rusty_iron_key'));
 assert.ok(actions.shop_drawer.effect.give.includes('item_cinnabar_talisman'));
 assert.ok(!actions.shop_drawer.to);
 assert.equal(byId.shop_gate.apparition.points.length,3);
 assert.ok(byId.shop.apparition.points.length>=2);
});
