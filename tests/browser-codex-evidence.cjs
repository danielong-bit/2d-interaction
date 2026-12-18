const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800},locale:'zh-CN',reducedMotion:'reduce'});page.setDefaultTimeout(16000);
  const q=s=>page.locator(s),role=(name)=>page.getByRole('button',{name,exact:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve(__dirname,'../dist/ghost-bridge/index.html')).href,{waitUntil:'domcontentloaded',timeout:40000});
  await role('开始游戏').click();await page.waitForFunction(()=>LingfoBoot.active);
  const real=await page.evaluate(()=>[localStorage.getItem('lingfo-full-campaign-v1'),localStorage.getItem('lingfo-full-codex-v1')]);
  await page.keyboard.press('F9');await role('解锁全部 CG 与插图（测试）').click();
  assert.equal(await q('.folio-gallery .folio-card').count(),5);
  assert.equal(await q('.folio-gallery button.folio-card').count(),4);
  assert.match(await q('.folio-gallery .locked').textContent(),/零点末班车.*尚未接入/);
  await role('角色').click();assert.equal(await q('.folio-gallery button.folio-card').count(),10);
  await q('.folio-card').filter({hasText:'林小盏'}).click();
  assert.match(await q('.catalog-person-copy').textContent(),/抱猫入镇/);
  assert.equal(await q('.folio-gallery button.folio-card').count(),3);
  await q('.folio-gallery button.folio-card').first().click();
  await q('.folio-photo.large').evaluate(e=>e.decode());
  await page.keyboard.press('F9');
  await role('图鉴').click();await role('CG 与插画').click();
  assert.equal(await q('.folio-gallery button.folio-card').count(),1);
  await page.keyboard.press('Escape');await page.keyboard.press('F9');
  async function jump(id){
   if(!await q('.debug-select').count())await q('.debug-badge').click();
   await q('.debug-select').selectOption(id);await role('跳转').click();
   await q('#game[data-room='+id+']').waitFor();
  }
  async function inspect(id){
   await q('[data-target='+id+']').click();
   await q('#panel[open]').waitFor();await q('#close').click();
  }
  async function openCase(){await page.keyboard.press('j');await q('.journal-index').getByRole('button',{name:'林家祖龛 · 四碗的先后',exact:true}).click()}
  await jump('lin_hall');await inspect('lin_floor');await openCase();
  assert.equal(await q('.proof-card').count(),1);assert.equal(await role('开始推理').count(),0);
  await q('.proof-card').click();await q('.proof-view img').evaluate(e=>e.decode());
  assert.match(await q('.proof-view').textContent(),/雨先湿瓦/);
  await page.keyboard.press('Escape');
  await jump('lin_bedroom');await inspect('lin_mirror');await openCase();
  assert.equal(await q('.proof-card').count(),2);
  await role('开始推理').click();
  for(const key of ['安','友','灯','雨'])await q('.inference-tools').getByRole('button',{name:key,exact:true}).click();
  await role('核对推论').click();assert.match(await q('.inference-result').textContent(),/没有对上/);
  await role('重排').click();
  for(const key of ['雨','灯','友','安'])await q('.inference-tools').getByRole('button',{name:key,exact:true}).click();
  await role('核对推论').click();assert.match(await q('.inference-result').textContent(),/雨 → 灯 → 友 → 安/);
  assert.equal(await page.evaluate(()=>LingfoGame.state.items.item_cracked_tablet||0),0);
  assert.equal(await page.evaluate(()=>LingfoGame.state.seen.lin_tablet||false),false);
  await page.keyboard.press('Escape');await page.keyboard.press('F9');
  assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('lingfo-full-campaign-v1'),localStorage.getItem('lingfo-full-codex-v1')]),real);
  assert.deepEqual(errors,[]);
  console.log('CG locks, 10 character profiles, isolated preview, photos, gated and correct evidence inference without opening scene mechanism.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
