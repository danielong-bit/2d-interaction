const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const {compileFunction}=require('node:vm');const {resolve}=require('node:path');
const filename=resolve(__dirname,'../public/ghost-bridge/game-boot.js'),moduleRecord={exports:{}};
compileFunction(fs.readFileSync(filename,'utf8'),['globalThis','module'],{filename})({},moduleRecord);
const {createBoot,readSave,SAVE_KEY}=moduleRecord.exports;
function simulated(raw){
 let restarts=0,writes=0;const codex={flags:['keep-reading']};
 const storage={getItem(k){assert.equal(k,SAVE_KEY);return raw},setItem(){writes++}};
 let state={room:'bridge',act:3,flags:{shoe_seen:true}};
 const engine={get state(){return state},data:{nodes:{gate:{title:'入镇牌坊'},bridge:{title:'鬼桥'}} ,endings:{true:{title:'破梦'}}},codex,
  restart(){restarts++;state={room:'gate',act:1};storage.setItem();return {ok:true}}};
 return {engine,storage,counts:()=>[restarts,writes]};
}
test('title can inspect the original autosave without mutating current progress',()=>{
 const f=simulated('{"room":"bridge","act":3,"ending":"true"}'),boot=createBoot({storage:f.storage,wait:true});let started=0;
 boot.onEnter(()=>started++);
 const save=boot.showTitle(f.engine);assert.equal(save.place,'鬼桥');assert.equal(save.ending,'true');assert.equal(save.act,3);
 assert.deepEqual(f.counts(),[0,0]);assert.equal(started,0);assert.equal(boot.active,false);
});
test('continuing restores the existing room and does not call restart; activation fires exactly once',()=>{
 const f=simulated('{"room":"bridge","act":3}'),boot=createBoot({storage:f.storage,wait:true}),events=[];
 boot.showTitle(f.engine);boot.onEnter(e=>events.push(e.mode));
 assert.equal(boot.enter('continue').status,'started');assert.equal(f.engine.state.room,'bridge');assert.equal(f.engine.state.flags.shoe_seen,true);
 assert.equal(boot.enter('new',{confirmed:true}).status,'closed');assert.deepEqual(f.counts(),[0,0]);assert.deepEqual(events,['continue']);
});
test('new game requires real confirmation before touching the active save, then preserves codex',()=>{
 const f=simulated('{"room":"bridge","act":3}'),boot=createBoot({storage:f.storage,wait:true});
 boot.showTitle(f.engine);assert.equal(boot.enter('new').status,'confirm');assert.equal(boot.active,false);assert.equal(f.engine.state.room,'bridge');assert.deepEqual(f.counts(),[0,0]);
 assert.equal(boot.enter('new',{confirmed:true}).status,'started');assert.equal(f.engine.state.room,'gate');assert.deepEqual(f.engine.codex.flags,['keep-reading']);assert.deepEqual(f.counts(),[1,1]);
});
test('malformed and absent saves allow a fresh start without a second write; a skipped title can open the game',()=>{
 const f=simulated('{bad');assert.equal(readSave(f.storage,f.engine),null);
 const boot=createBoot({storage:f.storage,wait:true});boot.showTitle(f.engine);assert.equal(boot.enter('continue').status,'missing');assert.equal(boot.enter('new').status,'started');assert.deepEqual(f.counts(),[0,0]);
 const unmounted=createBoot({wait:true});let seen='';unmounted.onEnter(e=>seen=e.mode);unmounted.recover();assert.equal(seen,'direct');
});

test('an old scene ID can resume from the engine-sanitized room without losing its flags',()=>{
 const f=simulated('{"room":"removed_room","act":3}'),boot=createBoot({storage:f.storage,wait:true});
 assert.equal(boot.showTitle(f.engine).room,'bridge');assert.equal(boot.enter('continue').status,'started');
 assert.equal(f.engine.state.flags.shoe_seen,true);assert.deepEqual(f.counts(),[0,0]);
});
