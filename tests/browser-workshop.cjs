const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800},locale:'zh-CN'});
  page.setDefaultTimeout(11000);const q=s=>page.locator(s),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  await page.goto(pathToFileURL(resolve(__dirname,'../dist/ghost-bridge/index.html')).href,{waitUntil:'domcontentloaded',timeout:40000});
  await page.getByRole('button',{name:'开始游戏',exact:true}).click();
  await page.getByRole('button',{name:'跳过序章',exact:true}).click();
  await page.waitForFunction(()=>window.LingfoBoot.active);
  const real=await page.evaluate(()=>localStorage.getItem('lingfo-full-campaign-v1'));
  await page.keyboard.press('F9');
  async function jump(id){
   await q('.debug-select').selectOption(id);await page.getByRole('button',{name:'跳转',exact:true}).click();
   await q('#game[data-room='+id+']').waitFor();
  }
  async function next(key,to){
   const sign=q('.exit.is-lit[data-target="'+to+'"]');
   if(!await sign.count()){
    await q('#sceneAccess summary').click();await q('#routeActions [data-route="'+to+'"]').click();
   }
   await sign.waitFor();await page.keyboard.press(key);await q('#game[data-room='+to+']').waitFor();
  }
  async function hit(name,ambient=false){
   const target=q('[data-target=paper_touch_'+name+']');
   try{await target.click({timeout:7500})}
   catch(error){
    console.log('Bad hit:',name,await target.evaluate(e=>{const r=e.getBoundingClientRect();return {hidden:e.getAttribute('aria-hidden'),x:r.x,y:r.y,over:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')?.outerHTML.slice(0,180)}}));throw error;
   }
   if(ambient){
    assert.ok((await target.getAttribute('class')).includes('pw-touched'),name);
    await q('#panel[open]').waitFor({state:'hidden'});
   }else await q('.pw-detail[data-object=paper_touch_'+name+']').waitFor();
  }
  await page.evaluate(()=>{LingfoGame.state.act=2;LingfoGame.state.items.item_cracked_tablet=1});
  await q('.debug-voices summary').click();
  await q('[data-talk="paper_npc_sun:before"]').click();
  assert.equal(await q('#panelTitle').textContent(),'孙掌柜 · 门后的闲话');
  assert.ok((await q('#panelBody').textContent()).includes('这间铺子在等'));
  await q('#panelBody').getByRole('button',{name:'返回 F9 清单',exact:true}).click();
  await jump('shop');await q('#game[data-paper-turn=false]').waitFor();
  for(const x of ['front_bolt','front_bell','front_cup'])await hit(x,true);
  await hit('front_tag');await q('.pw-move').click();await q('.pw-inspect').click();await q('.os-reading').waitFor();await q('.os-exit').click();
  await next('d','shop_aisle');
  assert.equal(await q('[data-target=paper_npc_echo]').count(),0);
  for(const x of ['aisle_slip','aisle_rod','aisle_hem'])await hit(x,true);
  await hit('aisle_effigy');await q('.pw-control').nth(0).click();await q('.pw-control').nth(0).click();await q('.pw-control').nth(1).click();
  await q('.pw-detail[data-clear=true]').waitFor();await q('.pw-inspect').click();await q('.os-reading').waitFor();
  if(process.env.SHOP_SHOT)await page.screenshot({path:process.env.SHOP_SHOT});
  await q('.os-exit').click();
  await q('[data-target=paper_npc_echo]').click();
  await q('.choices').getByRole('button',{name:'答她：灯就留在这里',exact:true}).click();
  await q('#close').click();
  await next('d','shop_work');
  for(const x of ['work_thread','work_paste'])await hit(x,true);
  await hit('work_rubbing');await q('.pw-move').click();await q('.pw-inspect').click();await q('.os-exit').click();
  await hit('work_lock');await q('.pw-control').first().click();await q('.pw-control').last().click();
  await q('.pw-detail[data-open=false]').waitFor();
  await q('.pw-control').first().click();await q('.pw-control').last().click();
  await q('.pw-detail[data-open=true]').waitFor();
  assert.ok(await q('.pw-grab').isVisible());await q('.pw-grab').click();await q('.pw-detail[data-taken=true]').waitFor();
  await q('.os-exit').click();
  await next('s','shop');await q('#game[data-paper-turn=true]').waitFor();
  await page.keyboard.press('j');await q('.journal-index').waitFor();
  assert.ok((await q('.journal-index').textContent()).includes('红衣纸人的投影'));
  await page.keyboard.press('Escape');
  await q('.debug-badge').click();
  await q('.debug-voices summary').click();
  await q('[data-talk="paper_npc_sun:after"]').click();
  await q('.choices').getByRole('button',{name:'告诉他：空白就留空白',exact:true}).click();
  assert.ok((await q('#panelBody').textContent()).includes('让她这回空着手走'));
  await q('#panelBody').getByRole('button',{name:'返回 F9 清单',exact:true}).click();
  await page.keyboard.press('F9');
  assert.equal(await page.evaluate(()=>localStorage.getItem('lingfo-full-campaign-v1')),real);
  assert.deepEqual(errors,[]);
  console.log('12 direct targets, 8 in-room animations, 4 inspections, real room travel, bright shadow, 1 lock and pickup, turn on return, journal and save isolation.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
