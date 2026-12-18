const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const base=path.join(__dirname,'../public/ghost-bridge'),load=(...files)=>{
 const x={};x.window=x;vm.createContext(x);
 for(const file of files)vm.runInContext(fs.readFileSync(path.join(base,file),'utf8'),x);
 return x;
};
test('fullscreen interactions require lift, explicit collection, and cannot give out twice',()=>{
 const x=load('object-scenes.js'),s=x.LingfoObjectScenes.createState();
 let n=0;const give=()=>{n++;return true};
 assert.equal(s.pickup(give),false);s.lift();assert.equal(n,0);
 s.peek();assert.equal(s.pickup(give),false);s.peek();
 assert.equal(s.pickup(give),true);assert.equal(s.pickup(give),false);
 s.restore();assert.equal(s.state.shown,false);s.lift();assert.equal(s.pickup(give),false);assert.equal(n,1);
 const replay=x.LingfoObjectScenes.createState(true);replay.lift();assert.equal(replay.pickup(give),false);
});
test('three native fullscreen plates expose distinct image geometry, with no panorama image crop',()=>{
 const x=load('object-scenes-art.js','object-scenes.js');
 const plates=['cushion','drawer','bed'].map(id=>x.LingfoObjectArt.draw(id));
 assert.equal(new Set(plates).size,3);
 for(const s of plates){assert.match(s,/viewBox="0 0 1120 700"/);assert.doesNotMatch(s,/<image|\.webp/)}
 for(const id of Object.keys(x.LingfoObjectScenes.scenes))assert.ok(x.LingfoObjectArt.draw(x.LingfoObjectScenes.scenes[id].kind));
});
test('bed/cushion notes save separately without advancing a chapter, counts or granting items',()=>{
 const x=load('game-boot.js','acts/early.js','acts/late.js','game-core.js'),live=x.LingfoGame;
 assert.equal(live.notePhysical('lin_bed_hidden').ok,false);
 const before=JSON.stringify(live.state);live.debug.toggle();live.debug.jump('lin_bedroom');
 const count=live.state.items.item_healing_powder||0,act=live.state.act;
 assert.equal(live.notePhysical('lin_bed_hidden').ok,true);assert.ok(live.state.seen.lin_bed_words);
 assert.equal(live.state.items.item_healing_powder||0,count);assert.equal(live.state.act,act);
 live.interact('lin_bed_hidden');live.interact('lin_bed_hidden');assert.equal(live.state.items.item_healing_powder,count+1);
 live.debug.jump('hall');const memories=Object.keys(live.state.memories).length;
 assert.equal(live.notePhysical('hall_cushion_hidden').ok,true);
 assert.equal(Object.keys(live.state.memories).length,memories);
 assert.equal(live.state.flags.seal_3,undefined);live.debug.toggle();assert.equal(JSON.stringify(live.state),before);
});
