// Chromium, fresh browser contexts only. Pass DIRECT=.../index.html to enforce offline file mode.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const direct=process.env.DIRECT,shots=process.env.SHOTS;
if(shots)require('node:fs').mkdirSync(shots,{recursive:true});
(async()=>{
 const server=direct?null:await (await import('vite')).preview({preview:{host:'127.0.0.1',port:4394}});
 const browser=await chromium.launch({args:["--disable-gpu"],executablePath:process.env.CHROMIUM_PATH||undefined});
 const page=await browser.newPage({viewport:{width:1366,height:800},offline:!!direct,locale:'zh-CN',hasTouch:true});
 page.setDefaultTimeout(25000);
 const errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
 const f=direct?page:page.frameLocator('iframe'),q=s=>f.locator(s),key=k=>page.keyboard.press(k),wait=ms=>page.waitForTimeout(ms);
 const click=s=>q(s).click(),vis=s=>q(s).first().waitFor(),closed=()=>q('#panel').waitFor({state:'hidden'}),close=async()=>{await click('#close');await closed()};
 const shot=async id=>{if(shots)await page.screenshot({path:shots+'/'+id+'.jpg',quality:93})};
 const evaluate=fn=>q('#game').evaluate(fn),state=()=>evaluate(()=>LingfoGame.state);
 const disk=()=>evaluate(()=>['lingfo-full-campaign-v1','lingfo-full-codex-v1'].map(k=>localStorage.getItem(k)));
 const inspect=async()=>{await key('F9');await vis('.debug-select')};
 const jump=async room=>{await q('.debug-select').selectOption(room);await f.getByRole('button',{name:'跳转'}).click();await vis('#game[data-room='+room+']:not(.loading-view)')};
 const room=id=>vis('#game[data-room='+id+']:not(.loading-view):not(.walk-step)');
 const sign=id=>'.is-lit[data-target='+id+']';
 const use=async id=>{await click('#sceneAccess summary');await q('#hotspotActions button').filter({hasText:id}).first().click();await vis('#panel[open]')};
 try{
  console.log(browser.version(),direct?'file offline':'Vite iframe');
  await page.goto(direct?pathToFileURL(direct).href:server.resolvedUrls.local[0]);
  await click('.cinema-options .main');await f.getByRole('button',{name:'跳过序章',exact:true}).click();await room('gate');await require('./play-gate.cjs')(f);await vis(sign('street'));
  await wait(390);await shot('start');
  const player=await state(),before=await disk();
  await inspect();await shot('developer');
  await f.getByRole('button',{name:'补齐八件随身物品'}).click();await jump('shop');
  assert.equal(await evaluate(()=>LingfoGame.debug.active),true);
  await evaluate(()=>{window.walkLog=[];document.addEventListener('animationstart',e=>{if(e.animationName==='wet-stone')window.walkLog.push(e.animationName)})});
  await click('#sceneAccess summary');await click('[data-route=shop_counter]');await vis(sign('shop_counter'));await key('a');await room('shop_counter');
  await use('轻拉柜台零钱抽屉');await vis('#panel.object-scene');await click('.os-lift');if(await q('.os-take').isVisible())await click('.os-take');await click('.os-exit');await closed();assert.deepEqual(await evaluate(()=>window.walkLog),[]);
  console.log('Cabinet route and drawer investigation without walking PASS');
  await key('6');await vis('.loose');await wait(210);await shot('provision');
  assert.equal(await q('.loose').count(),8);
  const ids=await evaluate(()=>[...LingfoFieldItems]);
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const [i,id] of ids.entries()){
   if(i){await key('6');await vis('.loose-gear')}
   const item=q('.loose[data-id='+id+']');
   assert.equal(await item.locator('[data-art]').getAttribute('data-art'),id);
   await item.click();await q('.folio-key').nth(4).click();await close();
   assert.equal(await q('.folio-hot').nth(4).locator('.bag-object [data-art]').getAttribute('data-art'),id);
   await key('5');await vis('.world-grip[data-item='+id+'] [data-art='+id+']');await wait(70);if(shots)await q('.world-grip').screenshot({path:shots+'/'+id+'.jpg'});
  }
  await evaluate(()=>{LingfoGame.state.ending='bad';LingfoGame.save()});
  assert.equal(await evaluate(()=>LingfoGame.codex.endings.bad),true);
  assert.deepEqual(await disk(),before);await key('F9');await room('gate');
  assert.deepEqual(await state(),player);assert.deepEqual(await disk(),before);assert.equal(await evaluate(()=>LingfoGame.codex.endings.bad),undefined);
  console.log('All eight gear IDs in bag, slots and hand / F9 player, autosave and ending isolation PASS');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await use('拾起檐下的八音盒');await close();assert.equal((await state()).items.item_music_box,1);
  await key('6');await vis('.loose');await wait(230);await page.mouse.move(640,401);await page.mouse.wheel(0,450);await vis('.quest-card');await shot('quest');
  await wait(370);await page.mouse.wheel(0,-360);await vis('.loose');await key('PageDown');await vis('.quest-card');await key('PageUp');await vis('.loose');
  await q('.layer-hint').tap();await q('[data-id=item_music_box]').tap();assert.equal(await q('.folio-key').count(),0);await click('.crack');await shot('tune');
  for(const i of [0,0,0,0])await q('.reed').nth(i).click();
  assert.ok(!(await state()).items.item_post_key);
  for(const i of [0,1,2,0])await q('.reed').nth(i).click();
  await vis('.tune-row [data-art=item_post_key]');await shot('key');await close();
  await page.reload();await f.getByRole('button',{name:'继续游戏'}).click();await room('gate');
  const saved=await state();assert.equal(saved.items.item_post_key,1);assert.equal(saved.flags.rain_music_open,true);assert.equal(saved.equipped,'item_oil_lamp');
  await key('6');await vis('.loose');await key('PageDown');await click('[data-id=item_music_box]');assert.equal(await q('.crack').count(),0);await close();
  await vis(sign('street'));await key('w');await vis('#game.walk-step');
  const anim=await q('#panorama').evaluate(el=>getComputedStyle(el).animationName);
  assert.equal(anim,'wet-stone');await room('street');
  await use('查看梅花寄存柜');await close();await use('查看梅花寄存柜');await close();
  const s=await state();assert.equal(s.flags.rain_locker_open,true);assert.equal(s.items.item_healing_powder,1);assert.equal(s.items.item_post_key,1);
  console.log('Wheel, Page keys, tap / melody failure, reward, reload and repeat locker / street walking PASS');
  await key('j');await vis('.notebook[open]');
  assert.equal(await q('.journal-cover').evaluate(el=>getComputedStyle(el).animationName),'open-diary');await wait(1200);await shot('journal');
  const heading=()=>q('.journal-leaf h3').first().innerText();
  const t=await heading();await key('ArrowRight');await vis('.turn-leaf');await shot('turn');await wait(560);assert.notEqual(await heading(),t);
  await key('ArrowLeft');await wait(560);assert.equal(await heading(),t);await close();
  await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:390,height:844});
  await inspect();await evaluate(()=>{LingfoGame.state.memories.ex={title:'长页',text:'走过纸扎街。'.repeat(240)};LingfoGame.codex.memories.past={title:'旧档',text:'旧日已记'}});
  await close();await key('j');await vis('.notebook[open]');
  await q('.journal-nav select').selectOption({label:'长页'});assert.equal(await heading(),'长页');
  assert.ok(await q('.journal-leaf').evaluate(el=>el.scrollHeight>el.clientHeight));assert.ok((await q('.journal-index').innerText()).includes('旧档'));
  assert.equal(await q('.journal-cover').isVisible(),false);await shot('phone-journal');await q('.journal-nav button').last().tap();assert.notEqual(await heading(),'长页');
  await close();await key('6');await vis('.loose');await shot('phone-bag');await q('.layer-hint').tap();await vis('.quest-card');await shot('phone-quests');await key('F9');await closed();
  assert.equal(await evaluate(()=>LingfoGame.debug.active),false);assert.equal((await state()).memories.ex,undefined);
  assert.deepEqual(errors,[]);if(direct)assert.deepEqual(external,[]);
  console.log('Journal cover, forward/back, long & archived records, phone taps, reduced-motion PASS');
 }catch(e){console.error(e,errors);await shot('error');process.exitCode=1}
 finally{await browser.close();await server?.close()}
})();
