const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800},locale:'zh-CN',reducedMotion:'reduce'});
  const q=s=>page.locator(s),errors=[];page.setDefaultTimeout(16000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve(__dirname,'../dist/ghost-bridge/index.html')).href,{waitUntil:'domcontentloaded',timeout:40000});
  await page.getByRole('button',{name:'开始游戏',exact:true}).click();
  await page.getByRole('button',{name:'跳过序章',exact:true}).click();
  await page.waitForFunction(()=>LingfoBoot.active);
  const real=await page.evaluate(()=>localStorage.getItem('lingfo-full-campaign-v1'));
  await page.keyboard.press('F9');
  await q('.debug-voices summary').click();
  await q('[data-talk="paper_npc_sun:after"]').click();
  await q('#panel.gal-scene[open] .vn-name').waitFor();
  assert.equal(await q('.vn-name').textContent(),'孙掌柜');
  assert.equal(await q('.vn-person').count(),2);
  assert.ok((await q('.vn-person.speaking .portrait').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('portraits.webp'));
  await q('.vn-window').getByRole('button',{name:'告诉他：空白就留空白',exact:true}).click();
  assert.match(await q('.vn-lines').textContent(),/让她这回空着手走/);
  assert.ok(await q('.vn-window').getByRole('button',{name:'问他能不能拿空白底单换一杯茶',exact:true}).isDisabled());
  await page.waitForFunction(()=>document.getElementById('sceneArt').complete&&document.getElementById('sceneArt').getAttribute('src')?.endsWith('/shop.webp'));
  if(process.env.GAL_DESKTOP)await page.screenshot({path:process.env.GAL_DESKTOP});
  await q('.vn-foot').getByRole('button',{name:'返回 F9 清单',exact:true}).click();
  await q('[data-talk="paper_npc_echo:after"]').click();
  await q('#panel.gal-scene[open] .vn-shade').evaluate(el=>el.decode());
  await page.setViewportSize({width:390,height:844});
  const w=await q('.vn-window').boundingBox(),choice=await q('.vn-window .choices button').first().boundingBox();
  assert.ok(w.x>=0&&w.x+w.width<=390&&w.y+w.height<=844&&choice.y>=w.y);
  if(process.env.GAL_MOBILE)await page.screenshot({path:process.env.GAL_MOBILE});
  await page.keyboard.press('Escape');await q('#panel[open]').waitFor({state:'hidden'});
  await page.keyboard.press('F9');
  assert.equal(await page.evaluate(()=>localStorage.getItem('lingfo-full-campaign-v1')),real);
  assert.deepEqual(errors,[]);
  console.log('Visual novel style, character portraits, conditional choice, gallery-free F9 flow and mobile conversation verified.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
