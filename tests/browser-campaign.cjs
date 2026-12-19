// Browser acceptance, run after npm run build. Each route uses a new ephemeral context.
// Inspect authored actions to derive a walkthrough. Only keyboard and pointer input
// advances the game. No existing browser profile, storage state or save is imported.
const {chromium}=require('playwright');
if(process.env.SHOTS)require('node:fs').mkdirSync(process.env.SHOTS,{recursive:true});
const assert=require('node:assert/strict');
async function play(browser,url,kind){
 const ending=kind.startsWith('true')?'true':kind;
 const seven=kind==='true7',collect=kind==='true10';
 const p=await browser.newPage({viewport:{width:1280,height:800},locale:'zh-CN',reducedMotion:'reduce'});
 p.setDefaultTimeout(16000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 try{
  await p.goto(url);
  const f=p.frameLocator('iframe'),q=s=>f.locator(s),key=k=>p.keyboard.press(k);
  const state=()=>q('#game').evaluate(()=>window.LingfoGame.state);
  await f.getByRole('button',{name:'开始游戏',exact:true}).click();
  await f.getByRole('button',{name:'跳过序章',exact:true}).click();
  await q('#game[data-room=gate]').waitFor();
  await require('./play-gate.cjs')(f);
  let moves=0,actions=0,puzzles=0;
  async function action(id,pick){
   const step=await q('#game').evaluate((_,id)=>{
    const g=window.LingfoGame,nodes=g.data.nodes;
    const dest=Object.values(nodes).find(n=>n.actions?.some(a=>a.id===id));
    if(!dest)throw Error(id);
    const paths=new Map([[g.state.room,[]]]),queue=[g.state.room];
    for(const room of queue)for(const e of nodes[room].exits){
     if(!paths.has(e.to)&&g.allow(e.need)){
      paths.set(e.to,[...paths.get(room),e]);queue.push(e.to);
     }
    }
    const a=dest.actions.find(x=>x.id===id);
    return {route:paths.get(dest.id),a,vision:a.need?.includes('vision')&&!g.state.vision};
   },id);
   assert.ok(step.route,id+' unreachable');
   for(const e of step.route){
    const sign=q('.exit.is-lit[data-target="'+e.to+'"]');
    if(!await sign.count()){
     await q('#sceneAccess summary').click();
     await q('#routeActions button[data-route="'+e.to+'"]').click();
    }
    await sign.waitFor({state:'visible'});
    await key(e.key);moves++;
    assert.equal((await state()).room,e.to,'walk to '+e.to+' for '+id);
   }
   if(step.vision)await key('v');
   if(!await q('#sceneAccess[open]').count())await q('#sceneAccess summary').click();
   const {a}=step;
   await q('#hotspotActions button').filter({hasText:a.label}).first().click();
   await q('#panel[open]').waitFor();
   if(a.physical){
    const inspect=q('#panel.object-scene');
    await inspect.waitFor({state:'visible'});
    await inspect.locator('.os-lift').click();
    const claim=inspect.locator('.os-take');
    if(await claim.isVisible())await claim.click();
    await inspect.locator('.os-exit').click();await q('#panel[open]').waitFor({state:'hidden'});
    actions++;return;
   }
   const puzzle=a.puzzle;
   if(puzzle){
    puzzles++;
    const {mode,options,answer}=puzzle;
    if(mode==='lamp'){
     const board=q('.lamp-board');
     await board.scrollIntoViewIfNeeded();
     const box=await board.boundingBox();
     await p.mouse.move(box.x+box.width*.04,box.y+box.height*.5);await p.mouse.down();
     await p.mouse.move(box.x+box.width*.95,box.y+box.height*.5,{steps:16});await p.mouse.up();
    }
    for(const [i,token] of answer.entries()){
     const index=options.findIndex(o=>o.id===token);assert.ok(index>=0);
     if(mode==='rotate'){
      for(let n=0;n<index;n++)await q('.answers .pick').nth(i).click();
     }else if(mode==='lamp')assert.equal(await q('.lamp-spot').nth(index).getAttribute('aria-pressed'),'true','carving recorded as lamp passes');
     else await q('.answers .pick').nth(index).click();
    }
    await f.getByRole('button',{name:'核对',exact:true}).click();
    assert.equal((await state()).seen[id],true,'puzzle '+id);
   }else if(pick!==undefined){
    await q('.choices button').nth(pick).click();
   }
   actions++;
   if(!(await state()).ending){
    await q('#close').click();
    if(await q('#sceneAccess[open]').count())await q('#sceneAccess summary').click();
   }
  }
  const mercy=ending==='true',pick=mercy?0:1;
  const early=mercy?['memory_01','memory_02','memory_03','memory_04','memory_05','memory_08','herbs']:[];
  const steps=[['prologue',pick],'ticket',['zhao',pick],['geng',pick],...early,['boatman',pick],'pier_letter_item',...(!mercy?['pier_ticket_copy']:[]),'pier_lantern',
   'alley_lamp','lin_tablet',['paper_master',pick],'shop_identify',mercy?'paper_needle':'paper_thread','shop_drawer',
   ['school_shen',pick],...(seven||collect?['read_school','chalk_desks','umbrella_blackboard']:[]),...(collect?['read_study','read_grave','read_mountain']:[]),mercy?'school_slip_gate':'school_key_gate','sutra_mend','study_unlock',mercy?'seal_one_ruler':'seal_one',
   ['bridge_bride',pick],mercy?'grave_thread':'grave_lantern_order','find_bell',['monk_conversation',pick],'censer_lit','moon_open',mercy?'seal_two':'seal_two_knot',
   'hall_wake',mercy?'hall_holdfast_ruler':'hall_holdfast',mercy?'hall_double_thread':'hall_double',['debate_one',seven?1:pick],['debate_two',seven?0:1-pick],...(seven?['hall_cup_memory']:[]),['debate_three',mercy?0:ending==='normal'?1:2]];
  async function testHeldItems(){
   // Use the items earned in this playthrough. This also covers normal
   // animation timing, independent of the faster reduced-motion walkthrough.
   const bar=['item_oil_lamp','item_bronze_ruler','item_red_umbrella','item_cat_bell','item_tea'];
   for(const [i,id] of bar.entries()){
    if(!i)continue;
    await key('6');
    const name=await q('#game').evaluate((_,id)=>window.LingfoGame.data.items[id],id);
    await q('.folio-item').filter({hasText:name}).click();await q('.folio-key').nth(i).click();await q('#close').click();
   }
   assert.deepEqual((await state()).hotbar,bar);
   await p.emulateMedia({reducedMotion:'no-preference'});
   const rig=q('.world-grip');
   await rig.evaluate(el=>{
    window.poseLog=[];
    new MutationObserver(()=>window.poseLog.push([el.dataset.item,el.dataset.pose])).observe(el,{attributes:true,attributeFilter:['data-pose']});
   });
   for(const i of [1,2,3,0,4]){
    await key(String(i+1));
    await q('.world-grip[data-item="'+bar[i]+'"][data-pose=raised]').waitFor();
    await p.waitForTimeout(300);
    const events=await rig.evaluate(()=>window.poseLog.splice(0));
    assert.ok(events.some((e,n)=>e[1]==='stowed'&&events[n+1]?.[1]==='raised'),JSON.stringify(events));
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+bar[i]+'.jpg'});
    if(i===2){
     await key('m');await p.waitForTimeout(620);
     await key('Escape');await q('#panel').waitFor({state:'hidden'});
     await q('.world-grip[data-item=item_red_umbrella][data-pose=raised]').waitFor();
     await p.waitForTimeout(320);
    }
   }
   await q('.world-grip[data-item=item_oil_lamp][data-pose=raised]').waitFor();
   assert.equal((await state()).used.item_tea,1);
   await p.emulateMedia({reducedMotion:'reduce'});
   console.log('All five slots, lower/raise, map restore, consumable restore PASS');
  }
  for(const step of steps){
   if(collect&&step==='school_slip_gate')await testHeldItems();
   try{await action(...(Array.isArray(step)?step:[step]))}
   catch(err){console.error('At',step,await q('#status').textContent(),errors);throw err}
  }
  const s=await state();
  assert.equal(s.ending,ending);
  assert.equal(s.act,5);
  assert.ok(s.flags.seal_1&&s.flags.seal_2);
  assert.ok(ending==='bad'?s.flags.final_stay&&!s.flags.seal_3:s.flags.seal_3);
  if(mercy)assert.equal(Object.keys(s.memories).length,collect?10:seven?7:6);
  const title=await q('#panelTitle').textContent();
  await q('#panelBody img').evaluate(el=>el.decode());
  await p.reload();
  await f.getByRole('button',{name:'查看结局',exact:true}).click();
  assert.equal(await q('#panelTitle').textContent(),title);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({ending,title,moves,actions,puzzles,memories:Object.keys(s.memories).length,roomsVisited:Object.keys(s.visited).length,reload:true}));
 }finally{await p.close()}
}
(async()=>{
 const server=await (await import('vite')).preview({preview:{host:'127.0.0.1',port:4393}});
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  console.log('Chromium',browser.version());
  const cases=process.argv.length>2?process.argv.slice(2):['true10','bad','true','normal','true7'];
  const result=[];
  for(let i=0;i<cases.length;i+=2)result.push(...await Promise.allSettled(cases.slice(i,i+2).map(k=>play(browser,server.resolvedUrls.local[0],k))));
  for(const x of result)if(x.status==='rejected'){console.error(x.reason);process.exitCode=1}
 }finally{await browser?.close();await server.close()}
})();
