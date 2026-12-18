// Build first. Verifies real hotspot hits and a complete multi-room investigation loop.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800},locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(16000);
  const q=s=>page.locator(s),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.GAME_URL||pathToFileURL(resolve(__dirname,'../dist/ghost-bridge/index.html')).href,{waitUntil:"domcontentloaded",timeout:40000});
  await page.getByRole('button',{name:'开始游戏',exact:true}).click();
  await page.getByRole('button',{name:'跳过序章',exact:true}).click();
  await page.keyboard.press('F9');
  const real=await page.evaluate(()=>localStorage.getItem('lingfo-full-campaign-v1'));
  const authored=await page.evaluate(()=>Object.values(LingfoTraces.clues));
  const noDirect=[];
  for(const c of authored){
   console.log("Checking",c.id);
   await q('.debug-select').selectOption(c.room);
   await page.getByRole('button',{name:'跳转',exact:true}).click();
   await q('#game[data-room="'+c.room+'"]').waitFor();
   const marker=q('.marker.prop[data-target="'+c.id+'"]');
   const native=await marker.click({trial:true,timeout:850}).then(()=>true,()=>false);
   if(!native){
    noDirect.push(c.id);
    await q('#sceneAccess summary').click();
    await q('#hotspotActions button').filter({hasText:c.label}).click();
   }else await marker.click();
   const trace=q('.tr-world[data-trace="'+c.id+'"]');
   await trace.waitFor();
   if(c.lock){
    await trace.locator('.tr-move').click();
    if(c.id==='trace_pattern'){
     for(const d of await trace.locator('.tr-dial').all())await d.click();
     await trace.locator('.tr-submit').click();
     assert.equal(await trace.getAttribute('data-reveal'),'false');
    }
    for(const [i,token] of c.lock.answer.entries()){
     const n=(c.lock.options.indexOf(token)+1-(c.id==='trace_pattern'?1:0)+c.lock.options.length)%c.lock.options.length;
     for(let j=0;j<n;j++)await trace.locator('.tr-dial').nth(i).click();
    }
    await trace.locator('.tr-submit').click();
    assert.equal(await trace.getAttribute('data-reveal'),'true',c.id);
    assert.equal(await trace.getAttribute('data-taken'),'false');
    await trace.locator('.tr-take').click();
    assert.equal(await trace.getAttribute('data-taken'),'true');
   }else{
    assert.equal(await trace.getAttribute('data-reveal'),'false');
    await trace.locator('.tr-move').click();
   }
   await trace.locator('.tr-read').click();
   assert.equal(await trace.locator('.os-reading b').textContent(),c.physicalNote.title);
   await trace.locator('.os-exit').click();
   assert.ok(await page.evaluate(id=>LingfoGame.state.seen[id],c.physicalNote.id));
   await q('.debug-badge').click();
  }
  await page.getByRole('button',{name:'继续测试',exact:true}).click();
  await page.keyboard.press('j');await q('.journal-index').waitFor();
  assert.ok((await q('.journal-index').textContent()).includes('喜簿上的规矩'));
  await page.keyboard.press('Escape');await page.keyboard.press('F9');
  assert.equal(await page.evaluate(()=>localStorage.getItem('lingfo-full-campaign-v1')),real);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({objects:authored.length,locks:authored.filter(o=>o.lock).length,noDirect}));
  assert.deepEqual(noDirect,[],'All direct scene hotspots must be clickable');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
