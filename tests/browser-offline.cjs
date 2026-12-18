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
  const key=k=>page.keyboard.press(k);
  await page.locator('#game[data-room=gate]').waitFor();
  await page.locator('#sound').click();
  await page.locator('#sound[aria-pressed=true]').waitFor();
  await page.waitForTimeout(300);
  assert.ok(await page.locator('#rain').evaluate(e=>e.currentTime>0&&!e.paused));
  await page.locator('#sound').click();
  for(const [k,room] of [['w','street'],['a','shop_gate']]){
   await key(k);await page.locator('#game[data-room='+room+']:not(.walk-step)').waitFor();
  }
  await key('Equal');await page.locator('#view[data-detail=effigies]').waitFor();
  await key('m');await page.locator('#panel.handmap[open]').waitFor();
  await page.waitForTimeout(650);await key('Escape');await page.locator('#panel').waitFor({state:'hidden'});
  await page.reload();await page.getByRole('button',{name:'继续游戏'}).click();
  await page.locator('#game[data-room=shop_gate]').waitFor();
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  console.log('Unpacked game offline, music clock, zoom detail, map, reload to shop, no HTTP(S) requests PASS');
 }finally{await browser.close()}
})();