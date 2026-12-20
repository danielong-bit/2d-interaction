// Run against the extracted offline release: real controls, voice decode, and keyboard gate route.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const file=pathToFileURL(process.env.DIRECT||resolve('dist/ghost-bridge/index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1920,height:1080}});
  page.setDefaultTimeout(12500);
  const errors=[];page.on('pageerror',err=>errors.push(err.message));page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.addInitScript(()=>{
   window.audioObserved=[];
   const base=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer)window.audioObserved.push({duration:this.buffer.duration,offset:args[1]||0,fire:this.context.state});
    return base.apply(this,args)
   };
  });
  const q=s=>page.locator(s),button=name=>page.getByRole('button',{name,exact:true}),film=q('.rc-film[data-loading=false]');
  const shot=async(name)=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+name+'.png'})};
  await page.goto(file);await button('开始游戏').click();await film.waitFor();
  assert.equal(await q('.nightbus .rc-controls').count(),0);
  assert.equal(await button('下一镜').count(),0);
  assert.equal(await q('.nb-query').innerText(),'灵佛镇');
  await page.waitForFunction(()=>document.querySelector('.nb-feed-video')?.currentTime>.6);
  assert.match(await q('.nb-feed-caption').innerText(),/有求必应/);
  assert.ok(await q('.nb-phone-hand').isVisible());await shot('01-零佛镇');
  for(const id of ['lin','back','cat','front','aisle','step','welcome','gate']){
   await film.locator('[data-shot='+id+']').waitFor({timeout:22000});
   if(id==='lin')assert.ok(await q('.nb-face-light').isVisible());
   if(id==='cat'){assert.ok(await q('.nb-pet-hand').isVisible());await shot('02-摸玄猫')}
   if(id==='welcome'){await q('.rc-words').filter({hasText:'欢迎来到，灵佛镇。'}).waitFor();await shot('03-欢迎入镇')}
  }
  const voiced=await page.evaluate(()=>audioObserved.filter(({duration})=>duration>=39));
  assert.equal(voiced.length,1,JSON.stringify(voiced));
  assert.ok(voiced[0].offset<.1&&voiced[0].fire==='running',JSON.stringify(voiced));
  await q('#panel').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>LingfoGame.state.flags.gate_keeper_gone),true);
  assert.equal(await q('[data-arrival=keeper] .at-figure').count(),0);
  await page.keyboard.press('w');assert.equal(await page.evaluate(()=>LingfoGame.state.room),'gate');
  assert.match(await q('#status').innerText(),/横闩却没开/);
  if(process.env.SHOTS)await shot('04-小盏的心声');
  await require('./play-gate.cjs')(page);
  await q('.exit.is-lit[data-target=street]').waitFor();
  await page.keyboard.press('w');await q('#game[data-room=street]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('Continuous nine-shot offline film, one complete mixed soundtrack, no slide controls, and a single W after the genuine riddle.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
