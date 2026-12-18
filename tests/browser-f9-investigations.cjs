// npm run build first. Exercises the exact F9 menu and each unblocked shortcut.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800},locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(16000);const q=s=>page.locator(s),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve(__dirname,'../dist/ghost-bridge/index.html')).href,{waitUntil:'domcontentloaded',timeout:40000});
  await page.getByRole('button',{name:'开始游戏',exact:true}).click();
  await page.getByRole('button',{name:'跳过序章',exact:true}).click();
  const real=await page.evaluate(()=>localStorage.getItem('lingfo-full-campaign-v1'));
  await page.keyboard.press('F9');
  const entries=await page.evaluate(()=>LingfoGame.debug.investigations());
  assert.equal(entries.length,21);
  assert.equal(await q('[data-inspect]').count(),21);
  for(const e of entries){
   const select=q('[data-inspect="'+e.id+'"]');
   await select.click();
   await q('#game[data-room="'+e.room+'"]').waitFor();
   await q('#panel.object-scene[open]').waitFor();
   if(e.id==='shop_drawer'){
    await q('.os-lift').click();await q('.os-take').click();
    assert.equal(await q('.os-world').getAttribute('data-taken'),'true');
    await q('.debug-investigation-back').click();await select.click();
    assert.equal(await q('.os-world').getAttribute('data-taken'),'false');
   }
   await q('.debug-investigation-back').click();
  }
  await page.keyboard.press('F9');
  await q('#game[data-room=gate]').waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('lingfo-full-campaign-v1')),real);
  assert.deepEqual(errors,[]);
  console.log('All 21 single-click shortcuts tested; locked drawer repeatable and live save unchanged.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
