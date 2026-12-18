const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const test=require('node:test');
const base=resolve(__dirname,'../public/ghost-bridge');
function load(){
 const root={LingfoActs:[]};root.window=root;
 for(const file of ['acts/early.js','acts/late.js','game-core.js','overlay.js']){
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
 class Node {
  constructor(tag){this.tag=tag;this.children=[];this.handlers={};this.attributes={};this.style={setProperty(){}};this.classList={toggle(){}}}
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
 assert.equal(press('KeyM'),true);assert.equal(opened,'城镇舆图');assert.equal(game.state.room,'gate');
 const nodes=n=>[n,...n.children.flatMap(nodes)];
 assert.equal(nodes(parent).filter(n=>n.tag==='button').length,0);
 assert.ok(nodes(parent).some(n=>n.attributes.class==='map-here'));
 dialog=true;assert.equal(press('Digit1'),false);
});
