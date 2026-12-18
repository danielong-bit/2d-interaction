const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:800},reducedMotion:'reduce'});
  const q=s=>page.locator(s),button=name=>page.getByRole('button',{name,exact:true});
  const music=id=>q('audio[data-scene-score="'+id+'"]'),play=id=>page.waitForFunction(id=>{const a=document.querySelector('audio[data-scene-score="'+id+'"]');return a?.currentTime>.14&&!a.paused&&a.volume>.05},id);
  const errors=[],remote=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().startsWith('http'))remote.push(r.url())});
  page.setDefaultTimeout(10000);
  await page.goto(pathToFileURL(resolve(__dirname,'../dist/ghost-bridge/index.html')).href);
  await page.evaluate(()=>localStorage.setItem('lingfo-full-campaign-v1',JSON.stringify({room:'lin_hall',act:4,flags:{seal_1:true},shownIntro:true})));
  await page.reload();
  await button('继续游戏').click();
  assert.equal(await music('eastern-thought').count(),0);
  await q('#sound').click();await play('eastern-thought');
  await q('#sceneAccess summary').click();await button('操作说明').click();
  await button('音乐署名').click();
  assert.equal(await q('#panelBody a').count(),6);
  await page.keyboard.press('Escape');await q('#panel').waitFor({state:'hidden'});
  await page.keyboard.press('F9');await q('.debug-select').selectOption('bridge');await button('跳转').click();
  await q('#game[data-room=bridge]').waitFor();
  assert.equal(await music('bride-cue').count(),0);
  await q('#sceneAccess summary').click();await q('#hotspotActions button').filter({hasText:'与红衣新娘说话'}).click();
  await play('bride-cue');
  await page.keyboard.press('Escape');await q('#panel').waitFor({state:'hidden'});
  await page.waitForFunction(()=>document.querySelector('[data-scene-score="bride-cue"]').paused&&document.querySelector('[data-scene-score="bride-cue"]').currentTime===0);
  await q('#sceneAccess summary').click();await q('#hotspotActions button').filter({hasText:'与红衣新娘说话'}).click();
  await play('bride-cue');
  await page.keyboard.press('F9');await q('#game[data-room=lin_hall]').waitFor();await play('eastern-thought');
  await q('#sound').click();
  await page.waitForFunction(()=>[...document.querySelectorAll('audio')].every(a=>a.paused));
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  console.log('Offline scene score, music credits, one-shot bride cue, restart and mute passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
