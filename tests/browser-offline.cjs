const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},locale:'zh-CN'});
  const errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
  page.setDefaultTimeout(8000);
  await page.goto(pathToFileURL(process.argv[2]).href);
  await page.locator('.cinema-title.cover-ready').waitFor();
  await page.getByRole('button',{name:'开始游戏'}).click();
  await page.getByRole('button',{name:'跳过序章',exact:true}).click();
  await require('./play-gate.cjs')(page);
  const key=k=>page.keyboard.press(k);
  await page.locator('#game[data-room=gate]').waitFor();
  await page.locator('#sound').click();
  await page.locator('#sound[aria-pressed=true]').waitFor();
  await page.waitForTimeout(300);
  assert.ok(await page.locator('#rain').evaluate(e=>e.currentTime>0&&!e.paused));
  await page.locator('#sound').click();
  for(const [k,room] of [['w','street'],['a','shop_gate']]){
   if(k==='a'){
    await key('a');await page.waitForTimeout(500);
    assert.equal(await page.locator('#game').getAttribute('data-room'),'street');
    await page.locator('#sceneAccess summary').click();
    await page.locator('#routeActions button[data-route=shop_gate]').click();
   }
   await page.locator('.exit.is-lit[data-target='+room+']').waitFor();
   await key(k);await page.locator('#game[data-room='+room+']:not(.walk-step)').waitFor();
  }
  await key('Equal');await page.locator('#view[data-detail=effigies]').waitFor();
  await key('m');await page.locator('#panel.handmap[open]').waitFor();
  await page.waitForTimeout(650);await key('Escape');await page.locator('#panel').waitFor({state:'hidden'});
  await key('6');await page.locator('#panel.field-bag .folio-tab').first().waitFor();
  assert.ok(await page.locator('.bag-object').count());
  await key('Escape');
  await page.reload();await page.getByRole('button',{name:'继续游戏'}).click();
  await page.locator('#game[data-room=shop_gate]').waitFor();
  // A synthetic previous-version save, independent of any player's data.
  await page.evaluate(()=>{
   localStorage.setItem('lingfo-full-campaign-v1',JSON.stringify({
    room:'shop_counter',act:2,items:{item_oil_lamp:1,item_copper:2},used:{item_tea:1},
    hotbar:['item_oil_lamp','item_copper',null,null,null],flags:{spirit_seen:true},
    visited:{gate:true,shop_counter:true},visits:{gate:1,shop_counter:3},shownIntro:true
   }));
   localStorage.setItem('lingfo-full-codex-v1',JSON.stringify({people:{zhao:true},endings:{normal:true}}));
  });
  await page.reload();await page.getByRole('button',{name:'继续游戏'}).click();
  await page.locator('#game[data-room=shop_counter]').waitFor();
  const prior=await page.evaluate(()=>[LingfoGame.state.visits.shop_counter,LingfoGame.state.flags.spirit_seen,LingfoGame.state.hotbar[1],LingfoGame.state.items.item_copper,LingfoGame.codex.people.zhao,LingfoGame.codex.endings.normal]);
  assert.deepEqual(prior,[3,true,null,2,true,true]);
  await key('6');await page.locator('.folio-tab').nth(2).click();
  assert.match(await page.locator('.folio-item').first().innerText(),/已用 × 1/);
  console.log('v1 save, visit count, flags, inventory, hotbar, used items and codex PASS');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  console.log('Unpacked game offline, music clock, zoom detail, map, reload to shop, no HTTP(S) requests PASS');
 }finally{await browser.close()}
})();