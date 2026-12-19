const {readFileSync,existsSync}=require('node:fs');
const {resolve}=require('node:path');
const {compileFunction}=require('node:vm');
const assert=require('node:assert/strict');
const test=require('node:test');
const base=resolve(__dirname,'../public/ghost-bridge');
const root={LingfoActs:[]};root.window=root;
for(const file of ['acts/early.js','acts/late.js','game-core.js']){
  const path=resolve(base,file);
  const m={exports:{}};
  compileFunction(readFileSync(path,'utf8'),['window','globalThis','module'],{filename:path})(root,root,m);
  if(file==='game-core.js')root.core=m.exports;
}
const {createSession,data,sanitize,KEY}=root.core;
const allowAllPaths=(game,from=game.state.room)=>{
  const seen=new Map([[from,[]]]),queue=[from];
  while(queue.length){const id=queue.shift();
    for(const e of data.nodes[id].exits||[]){
      if(seen.has(e.to)||!game.allow(e.need))continue;
      seen.set(e.to,[...seen.get(id),e.to]);queue.push(e.to);
    }
  }
  return seen;
};
const allActions=Object.values(data.nodes).flatMap(n=>(n.actions||[]).map(a=>({node:n.id,a})));
const allEffects=a=>[a.effect,...(a.choices||[]).map(x=>x.effect)].filter(Boolean);
function storage(raw){const cache={};if(raw!==undefined)cache[KEY]=raw;return {getItem(k){return cache[k]},setItem(k,v){cache[k]=v}}}
function openGate(g,path='ticket'){
  for(const move of [path,'turn','free','return'])assert.ok(g.arrival(move).ok,move);
}
function walk(g,id){
  const route=allowAllPaths(g).get(id);
  assert.ok(route,'Could not reach '+id+' at act '+g.state.act);
  for(const dest of route)assert.equal(g.go(dest).ok,true,'failed walk to '+dest);
}
function artNames(){
  const fn=x=>{if(typeof x!=='string'||!x)return [];return [x.includes('/')?x:'art/'+x]};
  return [...Object.values(data.nodes).flatMap(n=>[...fn(n.art),...fn(n.spiritArt)]),
    ...allActions.flatMap(({a})=>fn(a.art)),
    ...Object.values(data.endings).flatMap(x=>fn(x.art))];
}
test('all routes are valid, all named art exists, and ten civilian memories are present',()=>{
  const rooms=Object.values(data.nodes);
  assert.ok(rooms.length>=18,'not enough areas and small rooms');
  const ids=new Set();const memories=new Set();
  for(const [i,n] of Object.entries(data.nodes)){
    assert.equal(i,n.id);
    for(const e of n.exits||[])assert.ok(data.nodes[e.to],i+' has dangling route '+e.to);
    for(const a of n.actions||[]){
      assert.ok(a.id&&!ids.has(a.id),'missing or repeated action ID: '+a.id);
      ids.add(a.id);
      for(const e of allEffects(a)){
        for(const key of e.give||[])assert.ok(data.items[key],a.id+' gives undeclared item '+key);
        for(const m of Array.isArray(e.memory)?e.memory:e.memory?[e.memory]:[])memories.add(m.id);
      }
    }
  }
  for(const f of new Set(artNames()))assert.ok(existsSync(resolve(base,f)),f+' is missing');
  assert.equal(memories.size,10);
  assert.deepEqual(Object.keys(data.endings).sort(),['bad','normal','true']);
});
test('only the cord bars the public town, which opens in full without any dialogue or keys',()=>{
  const g=createSession(storage());
  assert.deepEqual([...allowAllPaths(g).keys()],['gate']);openGate(g);
  const reachable=allowAllPaths(g);
  for(const id of ['gate','street','alley','school','house','lin','shop','bridge','pier','grave','temple'])
    assert.ok(reachable.has(id),id+' is locked on the public map');
  for(const id of ['gate','street','alley','school','house','lin','shop','bridge','pier','grave','temple'])
    assert.ok(!data.nodes[id].flat,id+' must be panoramic');
  walk(g,'grave');walk(g,'shop');walk(g,'gate');
  assert.equal(g.state.act,2);
});
test('a bad save recovers safely, and routes, yaw and discoveries survive reload',()=>{
  const m=storage('{oops');const g=createSession(m);
  assert.equal(g.state.room,'gate');openGate(g);walk(g,'street');g.setYaw(-42);g.save();
  const revived=createSession(m);assert.equal(revived.state.room,'street');assert.equal(revived.state.yaw,318);
  assert.equal(revived.state.visited.gate,true);assert.equal(revived.state.visited.street,true);
  assert.equal(sanitize({room:'nonexistent',yang:500}).yang,100);
});
test('spirit use consumes Yang and the cat helps but cannot be spammed',()=>{
  const g=createSession(storage());const y=g.state.yang;
  assert.equal(g.toggleVision().ok,true);g.tick(2);
  assert.ok(g.state.yang<y);
  assert.equal(g.cat().ok,true);
  assert.equal(g.cat().ok,false);
  assert.equal(g.toggleVision().ok,true);
  assert.equal(g.state.vision,false);
});
test('moral choices produce three real ending states',()=>{
  for(const [intent,wanted] of [['break','true'],['burn','normal'],['stay','bad']]){
    const {node,a}=allActions.find(({a})=>a.choices?.some(c=>c.end===intent))||{};
    assert.ok(a,intent+' option missing');
    const g=createSession(storage(JSON.stringify({room:node,act:5,vision:true,yang:82,sanity:77,trust:8,
      flags:{seal_1:true,seal_2:true,seal_3:true,debate_1:true,debate_2:true,debate_heard:true,hall_double:true},
      items:Object.fromEntries(Object.keys(data.items).map(k=>[k,2])),
      memories:Object.fromEntries(Array.from({length:6},(_,i)=>['m'+i,{title:'手记',text:'记忆'}]))})));
    assert.equal(g.choose(a.id,a.choices.findIndex(c=>c.end===intent)).ok,true,'Final gate: '+a.id);
    assert.equal(g.state.ending,wanted);
  }
});
function doAction(g,id,{pick,correct}={}){
  const at=allActions.find(x=>x.a.id===id);
  assert.ok(at,'unrecognized action '+id);
  walk(g,at.node);
  if(at.a.need?.includes('vision')&&!g.state.vision)g.toggleVision();
  const before=g.interact(id);assert.equal(before.ok,true,id+': '+before.message);
  if(at.a.puzzle){
    const out=g.answer(id,correct||at.a.puzzle.answer);assert.equal(out.ok,true,id+': '+out.message);return out;
  }
  if(at.a.choices){
    assert.notEqual(pick,undefined,id+' needs choice');
    const out=g.choose(id,pick);assert.equal(out.ok,true,id+': '+out.message);return out;
  }
  return before;
}
function campaign(style){
  const g=createSession(storage());
  const mercy=style==='mercy';
  doAction(g,'prologue',{pick:mercy?0:1});
  doAction(g,'ticket');openGate(g,mercy?'ticket':'stone');
  doAction(g,'zhao',{pick:mercy?0:1});
  doAction(g,'geng',{pick:mercy?0:1});
  if(mercy){
    for(const id of ['01','02','03','04','05','08'])doAction(g,'memory_'+id);
    doAction(g,'herbs');
    doAction(g,'boatman',{pick:0});
    doAction(g,'pier_letter_item');
    doAction(g,'pier_lantern');
  }else{
    doAction(g,'boatman',{pick:1});
    doAction(g,'pier_letter_item');
    doAction(g,'pier_ticket_copy');
    doAction(g,'pier_lantern');
  }
  doAction(g,'alley_lamp');
  assert.equal(g.state.act,2);
  doAction(g,'lin_tablet');
  doAction(g,'paper_master',{pick:mercy?0:1});
  doAction(g,'shop_identify');
  doAction(g,mercy?'paper_needle':'paper_thread');
  doAction(g,'shop_drawer');
  assert.equal(g.state.act,3);
  doAction(g,'school_shen',{pick:mercy?0:1});
  doAction(g,mercy?'school_slip_gate':'school_key_gate');
  doAction(g,'sutra_mend');
  doAction(g,'study_unlock');
  doAction(g,mercy?'seal_one_ruler':'seal_one');
  assert.equal(g.state.act,4);
  doAction(g,'bridge_bride',{pick:mercy?0:1});
  doAction(g,mercy?'grave_thread':'grave_lantern_order');
  doAction(g,'find_bell');
  doAction(g,'monk_conversation',{pick:mercy?0:1});
  doAction(g,'censer_lit');
  doAction(g,'moon_open');
  doAction(g,mercy?'seal_two':'seal_two_knot');
  assert.equal(g.state.act,5);
  doAction(g,'hall_wake');
  doAction(g,mercy?'hall_holdfast_ruler':'hall_holdfast');
  doAction(g,mercy?'hall_double_thread':'hall_double');
  doAction(g,'debate_one',{pick:mercy?0:1});
  doAction(g,'debate_two',{pick:mercy?1:0});
  return g;
}
test('full five-act mercy playthrough: barter, tools, alternate hot spots, all seals and true ending',()=>{
  const g=campaign('mercy');
  assert.ok(g.state.items.item_watch_pass);
  assert.ok(g.state.items.item_bronze_ruler);
  assert.ok(g.state.flags.ritual_bride);
  assert.ok(Object.keys(g.state.memories).length>=6);
  doAction(g,'debate_three',{pick:0});
  assert.equal(g.state.ending,'true');
  g.restart();
  assert.equal(g.codex.endings.true,true);
  assert.ok(Object.keys(g.codex.memories).length>=6);
  assert.equal(Object.keys(g.state.memories).length,0);
});
test('full alternate five-act playthrough survives the paid dialogue path and yields non-true choices',()=>{
  const g=campaign('price');
  assert.ok(g.state.flags.paper_ritual);
  assert.ok(g.state.flags.mortuary_lantern);
  assert.ok(g.state.flags.well_compact);
  assert.equal(g.allow(allActions.find(x=>x.a.id==='debate_three').a.choices[0].need),false);
  doAction(g,'debate_three',{pick:1});
  assert.equal(g.state.ending,'normal','unearned true ending must not unlock');
  const g2=campaign('price');
  doAction(g2,'debate_three',{pick:2});
  assert.equal(g2.state.ending,'bad');
});
test('portrait and landscape panorama hotspot y matches the actual source strip at all pitches',()=>{
  const path=resolve(base,'panorama.js');const m={exports:{}};
  compileFunction(readFileSync(path,'utf8'),['globalThis','module'],{filename:path})({},m);
  const p=m.exports;
  for(const [w,h] of [[390,844],[1200,800]])for(const tilt of [-13,0,13])for(const yaw of [0,179,358]){
    const draws=[],image={naturalWidth:1774,naturalHeight:887};
    p.paint({drawImage(...args){draws.push(args)}},image,yaw,tilt,w,h);
    const target=p.point(yaw/360,.54,yaw,tilt,w,h);
    assert.ok(target);
    const row=draws.find(q=>q[5]<=target.x && q[5]+q[7]>=target.x);
    assert.ok(row);
    assert.ok(Math.abs(((.54*image.naturalHeight-row[2])/row[4])*h-target.y)<2);
  }
});

test('paper-shop re-entry counts persist without replaying the cabinet reward',()=>{
  const b=storage();
  let g=createSession(b);
  openGate(g);walk(g,'shop_gate');const first=g.state.visits.shop_gate;
  walk(g,'shop');walk(g,'shop_gate');assert.equal(g.state.visits.shop_gate,first+1);
  g=createSession(b);assert.equal(g.state.visits.shop_gate,first+1);
  walk(g,'shop_counter');const before=g.state.items.item_copper||0;
  assert.equal(g.interact('shop_counter_drawer').dialog.completed,true);
  assert.equal(g.interact('shop_counter_drawer').dialog.replay,true);
  assert.equal(g.state.items.item_copper,before+1);
});

test('six memories plus evidence can recover the true ending without prior favorable answers',()=>{
  const state=(n)=>({room:'hall',act:5,yang:72,sanity:67,flags:{debate_1:true,debate_2:true},
   items:{item_monk_sutra:1,item_monk_confession:1,item_monk_map:1},
   memories:Object.fromEntries(Array.from({length:n},(_,i)=>['memo'+i,{title:'旧事',text:'字迹'}]))});
  const short=createSession(storage(JSON.stringify(state(5))));
  assert.equal(short.interact('hall_cup_memory').ok,false);
  for(const n of [6,7]){
   const g=createSession(storage(JSON.stringify(state(n))));
   assert.equal(g.choose('debate_three',0).ok,false);
   assert.equal(g.interact('hall_cup_memory').ok,true);
   assert.equal(g.choose('debate_three',0).ok,true);
   assert.equal(g.state.ending,'true');
  }
});

test('the prologue never duplicates the brass lamp',()=>{
 for(const pick of [0,1]){
  const g=createSession(storage());doAction(g,'prologue',{pick});
  assert.equal(g.state.items.item_oil_lamp,1);
 }
});
for(const route of ['ticket','stone'])test('cord: '+route+' alone works, resume at every step, both roads open once',()=>{
 const store=storage();let g=createSession(store);g.markIntro();
 for(const step of [route,'turn','free']){
  assert.equal(g.state.act,1);assert.equal(g.go('street').ok,false);assert.equal(g.go('alley').ok,false);
  assert.equal(g.arrival('return').ok,false);assert.equal(g.arrival(step).ok,true);
  g=createSession(store);
 }
 assert.equal(g.arrival('name').ok,false);assert.equal(g.arrival('return').ok,true);
 assert.equal(g.state.act,2);assert.equal(g.arrival('return').ok,false);
 assert.equal(g.state.flags.ledger_read,undefined);
 assert.ok(!allowAllPaths(g).has('lin_hall'));
 for(const room of ['alley','street','gate'])walk(g,room);
 g=createSession(store);assert.equal(g.state.act,2);assert.ok(g.go('street').ok);
 g.restart();assert.equal(g.state.act,1);assert.ok(!g.go('alley').ok);
});
test('v1 town and later saves are never pulled behind the new cord',()=>{
 for(const save of [{room:'gate',act:2},{room:'gate',visited:{street:true},flags:{gate_tied:true}},{room:'gate',act:1,shownIntro:true}]){
  const g=createSession(storage(JSON.stringify(save)));
  assert.ok(g.go('street').ok);walk(g,'gate');assert.ok(g.go('alley').ok);
 }
});

test('the gate, paper shop and bridge respond without removing either conversation',()=>{
 const g=createSession(storage());openGate(g);
 walk(g,'shop');assert.match(g.interact('paper_master').dialog.text,/暗巷/);
 g.state.seen.paper_touch_work_lock=true;assert.match(g.interact('paper_master').dialog.text,/底单/);
 walk(g,'bridge');assert.equal(g.interact('bridge_bride').ok,false);g.state.flags.seal_1=true;
 assert.match(g.interact('bridge_bride').dialog.text,/脚步/);
 assert.ok(g.choose('bridge_bride',0).ok);assert.match(g.interact('bridge_bride').dialog.text,/名字/);
 g.state.flags.seal_2=true;assert.match(g.interact('bridge_bride').dialog.text,/自己走/);
});
