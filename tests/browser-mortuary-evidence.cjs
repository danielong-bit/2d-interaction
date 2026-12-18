const assert=require('node:assert/strict'),{chromium}=require('playwright'),{resolve}=require('node:path'),{pathToFileURL}=require('node:url');
const saveKey='lingfo-full-campaign-v1';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800},locale:'zh-CN',reducedMotion:'reduce'}),q=s=>page.locator(s);
  page.setDefaultTimeout(16000);
  const role=s=>page.getByRole('button',{name:s,exact:true});
  const url=pathToFileURL(resolve(__dirname,'../dist/ghost-bridge/index.html')).href;
  await page.goto(url);
  // Begin from a reproducible act four save, no clues or inference seeded.
  await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
   room:'temple_side',act:4,yang:90,sanity:90,yaw:180,items:{item_bride_thread:1},
   flags:{seal_1:true,shop_done:true,house_gate_open:true},visited:{gate:true,temple_side:true},shownIntro:true
  })),saveKey);
  await page.reload();await role('继续游戏').click();
  await q('#game[data-room=temple_side]').waitFor();
  const s=()=>page.evaluate(()=>LingfoGame.state);
  async function hit(id){
   const marker=q('[data-target="'+id+'"]');
   if(await marker.getAttribute('aria-hidden')==='false')await marker.click();
   else{
    const label=await marker.getAttribute('aria-label');
    await q('#sceneAccess summary').click();
    await q('#hotspotActions button').filter({hasText:label.replace(/^调查：/,'')}).click();
   }
   await q('#panel[open]').waitFor();
  }
  async function clue(id,key){
   await hit(id);const screen=q('.tr-world');
   assert.equal(await screen.getAttribute('data-reveal'),'false');
   assert.equal(await screen.locator('.tr-read').isVisible(),false);
   assert.equal((await s()).seen[key],undefined);
   await screen.locator('.tr-move').click();await screen.locator('.tr-read').click();
   await screen.locator('.os-reading').waitFor();
   assert.equal((await s()).seen[key],true);await screen.locator('.os-exit').click();
  }
  async function go(next){
   const n=await page.evaluate(to=>LingfoGame.room().exits.find(x=>x.to===to),next);
   assert.ok(n,next);
   const sign=q('.exit.is-lit[data-target="'+next+'"]');
   if(!await sign.count()){
    await q('#sceneAccess summary').click();await q('#routeActions [data-route="'+next+'"]').click();
   }
   await sign.waitFor();await page.keyboard.press(n.key);await q('#game[data-room="'+next+'"]').waitFor();
  }
  async function journal(count){
   await page.keyboard.press('j');await q('.journal-index').getByRole('button',{name:'义庄小匣 · 钟、衣、碑',exact:true}).click();
   assert.equal(await q('.proof-card').count(),count);
  }
  await clue('trace_clapper','trace_clapper_entry');
  await journal(1);
  await role('去哪找？').click();
  assert.match(await q('.inference-locations').textContent(),/东岸一带/);
  assert.doesNotMatch(await q('.inference-locations').textContent(),/无名碑林|旧义庄|肆|壹/);
  assert.equal(await role('开始推理').count(),0);await page.keyboard.press('Escape');
  for(const room of ['temple','street_north','street','bridge','grave','grave_lanterns'])await go(room);
  await clue('trace_plaque','trace_plaque_entry');
  await journal(2);
  await role('去哪找？').click();assert.match(await q('.inference-locations').textContent(),/东岸一带/);
  assert.equal(await q('.inference-locations li').count(),1);await page.keyboard.press('Escape');
  await go('grave');await hit('grave_thread');await q('#close').click();
  assert.equal((await s()).flags.mortuary_open,true);
  await go('grave_mortuary');
  await journal(2);await role('去哪找？').click();assert.match(await q('.inference-locations').textContent(),/旧义庄.*这间还有线索/);
  await page.keyboard.press('Escape');
  await clue('trace_shroud','trace_shroud_entry');
  await page.reload();await role('继续游戏').click();await q('#game[data-room=grave_mortuary]').waitFor();
  await journal(3);await role('开始推理').click();
  for(const x of ['三','一','四'])await q('.inference-tools').getByRole('button',{name:x,exact:true}).click();
  await role('核对推论').click();assert.match(await q('.inference-result').textContent(),/三 → 一 → 四/);
  assert.match(await q('.inference-destination').textContent(),/旧义庄.*陪葬匣/);
  assert.equal((await s()).seen.trace_offering,undefined);
  await page.keyboard.press('Escape');
  await hit('trace_offering');
  await q('.tr-move').click();
  for(const [i,n] of [3,1,4].entries())for(let j=0;j<n;j++)await q('.tr-dial').nth(i).click();
  await q('.tr-submit').click();assert.equal(await q('.tr-world').getAttribute('data-taken'),'false');
  await q('.tr-take').click();
  assert.equal((await s()).seen.trace_offering_reward,true);
  console.log('Mortuary clue photographs withheld until props moved and read; 8 real room moves, discovery-sensitive hints, reload, inference, and separate lock succeeded.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
