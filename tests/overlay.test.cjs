const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const test=require('node:test');
const base=resolve(__dirname,'../public/ghost-bridge');
function load(){
 const root={LingfoActs:[]};root.window=root;
 for(const file of ['acts/early.js','acts/late.js','game-core.js','lithography.js','overlay.js']){
  const m={exports:{}},path=resolve(base,file);
  vm.compileFunction(readFileSync(path,'utf8'),['window','globalThis','module'],{filename:path})(root,root,m);
  if(file==='game-core.js')root.core=m.exports;
 }
 return root;
}
test('five slots can be reassigned and cleared; empty items stay bound until restocked',()=>{
 const {core,LingfoOverlay:o}=load(),disk=new Map(),storage={getItem:k=>disk.get(k),setItem:(k,v)=>disk.set(k,v)};
 let game=core.createSession(storage),s=game.state;
 assert.deepEqual(o.slotsOf(s,game.data.items),['item_oil_lamp',null,null,null,null]);
 assert.equal(o.assignSlot(s,game.data.items,5,'item_oil_lamp'),false);
 assert.equal(o.assignSlot(s,game.data.items,4,'item_cat_bell'),false);
 s.items.item_lamp_oil=1;
 assert.equal(o.assignSlot(s,game.data.items,0,'item_lamp_oil'),true);
 assert.equal(o.assignSlot(s,game.data.items,3,'item_lamp_oil'),true);
 assert.deepEqual(s.hotbar,[null,null,null,'item_lamp_oil',null]);
 assert.equal(game.consume('item_lamp_oil').ok,true);game.save();
 game=core.createSession(storage);s=game.state;
 assert.equal(s.items.item_lamp_oil,undefined);assert.equal(s.used.item_lamp_oil,1);
 assert.equal(o.slotsOf(s,game.data.items)[3],'item_lamp_oil');
 assert.deepEqual(o.presentItems(s,game.data.items),{active:['item_oil_lamp'],used:['item_lamp_oil']});
 assert.equal(o.assignSlot(s,game.data.items,3,null),true);
 assert.deepEqual(s.hotbar,[null,null,null,null,null]);
 game.restart();assert.deepEqual(game.state.hotbar,['item_oil_lamp',null,null,null,null]);
 assert.deepEqual(Object.keys(game.state.used),[]);
});
test('only visited places, met people, and seen endings reveal entries',()=>{
 const {core,LingfoOverlay:o}=load(),game=core.createSession();
 let data=o.galleryData(game);assert.deepEqual(data.places.map(n=>n.id),['gate']);
 assert.deepEqual(data.people.filter(x=>x.open).map(x=>x.id),['lin']);
 assert.ok(data.endings.every(x=>x.entry===null));
 for(const op of ['stone','turn','free','return'])assert.ok(game.arrival(op).ok);
 game.go('street');game.interact('zhao');data=o.galleryData(game);
 assert.deepEqual(data.places.map(n=>n.id),['gate','street']);
 assert.deepEqual(data.people.filter(x=>x.open).map(x=>x.id),['lin','zhao']);
 game.restart();assert.equal(o.galleryData(game).people.find(x=>x.id==='zhao').open,true);
});
test('map districts recognize subrooms and route bearings follow the actual facing',()=>{
 const {core,LingfoOverlay:o}=load(),room=core.data.nodes.street,west=room.exits.find(e=>e.key==='a');
 assert.equal(o.district('lin_altar'),'lin');assert.equal(o.district('hall'),'temple');assert.equal(o.district('anything_else'),null);
 assert.ok(Object.values(core.data.nodes).every(n=>o.district(n.id)));
 const bearing=Number.isFinite(west.u)?west.u*360:(room.yaw??180)-90;
 assert.deepEqual(o.exitDirection(west,1,room,bearing+90),['←','左侧']);
 assert.deepEqual(o.exitDirection(west,1,room,bearing),['↑','前方']);
 assert.deepEqual(o.exitDirection({key:'w',u:.22},1,{flat:true},280),['←','画面左侧']);
});
test('mounted hotbar opens bag and unfolded map from keys without changing rooms',()=>{
 const {core,LingfoOverlay:o}=load(),game=core.createSession();
 const before=JSON.stringify(game.state);
 class Node {
  constructor(tag){this.tag=tag;this.children=[];this.handlers={};this.attributes={};this.style={setProperty(){}};this.classList={toggle(){},add(){}}}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  setAttribute(k,v){this.attributes[k]=v}
  addEventListener(k,v){this.handlers[k]=v}
 }
 const host=new Node('div'),parent=new Node('div'),post=[];
 const doc={getElementById:id=>id==='immersiveHud'?host:null,querySelector:()=>null,createElement:k=>new Node(k),createElementNS:(_,k)=>new Node(k)};
 let opened=null,dialog=false;
 const a=o.mount({eng:game,document:doc,artUrl:x=>x,open:(_,title,fill)=>{opened=title;parent.replaceChildren();fill(parent)},post:msg=>post.push(msg),render(){},inDialog:()=>dialog});
 const press=code=>{let used=false;const handled=a.key({code,preventDefault:()=>{used=true}});assert.equal(used,handled);return handled};
 assert.equal(host.children.length,7);
 assert.equal(press('Digit1'),true);assert.match(post.at(-1),/已装备/);
 assert.equal(press('Digit6'),true);assert.equal(opened,'行囊');
 assert.equal(press('KeyM'),true);assert.equal(opened,'民國廿三年秋 · 靈佛鎮全境輿圖');assert.equal(game.state.room,'gate');assert.equal(JSON.stringify(game.state),before);
 const nodes=n=>[n,...n.children.flatMap(nodes)];
 assert.equal(nodes(parent).filter(n=>n.tag==='button').length,0);
 assert.ok(nodes(parent).some(n=>n.attributes.class==='map-current-seal'));
 assert.ok(nodes(parent).some(n=>n.attributes.class==='litho-compass'));
 assert.equal(nodes(parent).filter(n=>(n.className||'').split(' ').includes('folio-route')).length,game.room().exits.length);
 game.state.vision=true;a.map();assert.ok(nodes(parent).some(n=>n.attributes['data-spirit']==='true'));
 dialog=true;assert.equal(press('Digit1'),false);
});

test('the field catalogue exactly covers four equipment sprites and four remedies, with no mission slots',()=>{
 const root=load(),g=root.LingfoGame;
 vm.compileFunction(readFileSync(resolve(base,'held-view.js'),'utf8'),['globalThis'])(root);
 const ids=Object.keys(g.data.items);assert.equal(ids.length,32);
 g.debug.toggle();g.debug.provision();
 for(const id of ids){
  g.state.items[id]||=1;
  const field=g.isConsumable(id)||g.equip(id).ok;
  assert.equal(root.LingfoFieldItems.includes(id),field);
  assert.equal(root.LingfoOverlay.assignSlot(g.state,g.data.items,2,id),field);
  if(field)assert.ok(root.LingfoHeld.regions[id]);
 }
 assert.equal(new Set(root.LingfoFieldItems.map(id=>root.LingfoHeld.regions[id].slice(0,3).join())).size,8);
});
test('a v1 quest slot is cleared, kept as an item and never equipped',()=>{
 const root=load(),s=root.core.sanitize({items:{item_copper:2},equipped:'item_copper',hotbar:['item_copper','item_oil_lamp']});
 assert.deepEqual(s.hotbar,[null,'item_oil_lamp',null,null,null]);assert.equal(s.items.item_copper,2);assert.equal(s.equipped,'item_oil_lamp');
});
test('the optional music box survives reload and yields its key and locker reward once',()=>{
 const {core}=load(),saved=new Map(),disk={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
 const notes=['rain','bell','cat','rain'];
 let g=core.createSession(disk);assert.ok(!g.solveMusic(notes).ok);
 for(const op of ['ticket','turn','free','return'])assert.ok(g.arrival(op).ok);
 assert.ok(g.go('street').ok);assert.ok(!g.interact('rain_locker').ok);assert.ok(g.go('gate').ok);
 g.interact('rain_music');g.interact('rain_music');assert.equal(g.state.items.item_music_box,1);
 assert.ok(!g.solveMusic(notes.slice(1)).ok);assert.ok(!g.state.items.item_post_key);
 assert.ok(g.solveMusic(notes).ok);g=core.createSession(disk);assert.ok(!g.solveMusic(notes).ok);
 assert.equal(g.state.items.item_post_key,1);assert.equal(g.state.equipped,'item_oil_lamp');
 assert.ok(g.go('street').ok);assert.ok(g.interact('rain_locker').ok);
 g=core.createSession(disk);g.interact('rain_locker');assert.equal(g.state.items.item_healing_powder,1);
 assert.equal(Object.keys(g.state.memories).length,0);assert.ok(g.state.flags.rain_locker_open);
});
test('sandbox restores state, collected endings and visited rooms even after restart',()=>{
 const {LingfoGame:g}=load();g.interact('ticket');const saved=JSON.stringify([g.state,g.codex]);
 assert.equal(g.debug.jump('hall'),false);g.debug.toggle();g.debug.provision();assert.ok(g.debug.jump('hall'));
 g.state.ending='true';g.save();g.restart();assert.equal(g.codex.endings.true,true);
 g.debug.toggle();assert.equal(JSON.stringify([g.state,g.codex]),saved);
});

 test('lithograph labels keep actual direction and status, and hidden districts do not gain warnings',()=>{
 const l=load().LingfoLitho;
 assert.equal(l.statusLine('S','画面左侧',false,true),'〔S〕左行·已至');
 assert.equal(l.statusLine('W','前方',true,false),'〔W〕前路受阻');
 assert.equal(l.statusLine('A','左侧',false,false),'〔A〕左行·未至');
 assert.equal(l.arrow('←'),180);
 assert.deepEqual(l.spiritInk(new Set(['gate'])).map(x=>x.word),['出不去了']);
 assert.ok(l.spiritInk(new Set(['bridge'])).some(x=>x.word==='鬼橋·莫回頭'));
 });
