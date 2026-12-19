// Real Chromium. Cold Vite iframe, disconnected file entry, real pointer/touch and save UI.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const disk=pathToFileURL(process.env.DIRECT||'dist/ghost-bridge/index.html').href;
const dir=process.env.SHOTS;if(dir)fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const server=await (await import('vite')).preview({preview:{host:'127.0.0.1',port:4591}});
 const errors=[];
 console.log('Chromium',b.version());
 async function setup(width,height,web=false,normal=false){
  const page=await b.newPage({viewport:{width,height},hasTouch:true,offline:!web,reducedMotion:normal?'no-preference':'reduce',locale:'zh-CN'});
  page.setDefaultTimeout(11500);page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(!web&&/^http/.test(r.url()))errors.push(r.url())});
  const f=web?page.frameLocator('iframe'):page,q=s=>f.locator(s),key=k=>page.keyboard.press(k);
  const ev=fn=>q('#game').evaluate(fn),read=()=>ev(()=>LingfoGame.state),press=name=>f.getByRole('button',{name,exact:true}).tap();
  const save=()=>ev(()=>['lingfo-full-campaign-v1','lingfo-full-codex-v1'].map(k=>localStorage.getItem(k)));
  const shot=async name=>{if(dir)await page.screenshot({path:dir+'/'+name+'.jpg',quality:89})};
  const start=async()=>{await page.goto(web?server.resolvedUrls.local[0]:disk);await press('开始游戏')};
  const door=async cmd=>q('[data-cord="'+cmd+'"]').tap();
  return {page,f,q,key,read,save,press,shot,start,door,ev};
 }
 async function phone(){
  const {page,q,key,press,save,read,shot,start,door,ev}=await setup(390,844);
  try{
   await start();await press('跳过序章');await q('#sceneArt').evaluate(e=>e.decode());
   await q('[data-arrival=keeper]').waitFor();await shot('01-gate');
   await key('w');await key('d');assert.equal((await read()).room,'gate');assert.equal(await q('.exit.is-lit').count(),0);
   await q('#sceneAccess summary').tap();await q('[data-route=alley]').tap();assert.equal((await read()).room,'gate');
   if(await q('#sceneAccess[open]').count())await q('#sceneAccess summary').tap();
   await q('.near-help').tap();await q('.near-help').tap();assert.match(await q('.near-extra').innerText(),/月牙|缺口/);await q('.near-help').tap();
   await q('[data-arrival=keeper] .at-figure').tap();await door('wait');await shot('02-keeper');await door('back');
   await q('[data-arrival=latch]').tap();await door('push');await door('turn');assert.equal((await read()).flags.gate_back,undefined);await door('back');
   await q('[data-arrival=path]').tap();await door('stone');await shot('03-path');await door('latch');await door('turn');await shot('04-cord');await door('return');assert.equal((await read()).act,1);await door('free');
   await page.reload();await press('继续游戏');await q('#game.at-bound').waitFor();assert.equal(await q('.rc-film').count(),0);
   assert.ok((await read()).flags.gate_free);await q('[data-arrival=keeper]').tap();assert.match(await q('.at-line').innerText(),/没敢翻/);await door('back');
   const before=await save();await key('F9');await q('.debug-select').waitFor();await press('试播开场分镜');await q('.rc-film').waitFor();await key('Escape');await q('.debug-select').waitFor();
   await key('Escape');await q('[data-arrival=latch]').tap();await door('return');assert.equal((await read()).act,2);
   await key('F9');await q('#game.at-bound').waitFor();assert.deepEqual(await save(),before);assert.equal((await read()).act,1);
   await q('[data-arrival=latch]').tap();await door('name');await door('return');await shot('05-released');await door('walk');
   assert.equal((await read()).act,2);assert.equal((await read()).flags.gate_ticket,undefined);
   await q('#nearbyGuide [data-head=alley]').tap();await q('.exit.is-lit[data-target=alley]').tap();await q('#game[data-room=alley]').waitFor();
   console.log('390×844 no bypass, keeper, hint, stone route, reload, debug rehearsal and solve isolated, unlocked');
   const turn=async id=>{
    const hit=q('[data-target='+id+'][aria-hidden=false]');
    for(let n=0;n<18&&!await hit.count();n++){
     const box=await q('#view').boundingBox();
     await page.mouse.move(343,box.height*.53);await page.mouse.down({button:'right'});await page.mouse.move(236,box.height*.53,{steps:5});await page.mouse.up({button:'right'});await page.waitForTimeout(110);
    }
    await hit.tap();
   };
   await q('#game[data-room=alley]:not(.loading-view)').waitFor();
   await turn('alley_lamp');await q('.lamp-board').waitFor();
   for(let i=0;i<3;i++)await press('移灯查看下一处');
   assert.equal(await q('.lamp-spot[aria-pressed=true]').count(),3);
   await shot('06-lamp');await press('核对');await q('.lamp-board').waitFor({state:'hidden'});
   assert.ok((await read()).flags.ledger_read);await key('Escape');await turn('alley_ledger');await q('#panel[open]').waitFor();await shot('07-ledger');
   assert.match(await q('#panelBody').innerText(),/林家祖龛/);assert.ok((await read()).seen.alley_ledger);
   await key('Escape');await page.reload();await press('继续游戏');assert.equal((await read()).room,'alley');assert.equal((await read()).act,2);
   console.log('390×844 playable route through right-hand lane, lamp and ledger, reload OK');
   await page.setViewportSize({width:844,height:390});
   const normal=await save();
   await key('F9');await q('.debug-select').waitFor();
   await ev(()=>{LingfoGame.state.items.item_cracked_tablet=1});
   await q('.debug-select').selectOption('shop');await press('跳转');await q('#sceneArt[src$="/shop.webp"]').evaluate(e=>e.decode());await q('#game[data-room=shop]:not(.loading-view)').waitFor();await page.waitForTimeout(430);await shot('08-shop');
   await q('[data-npc=shop] .npc-stage').tap();assert.equal(await q('.vn-name').innerText(),'孙掌柜');await shot('09-sun');await press('结束交谈');
   await q('.exit.is-lit[data-target=shop_work]').tap();await q('#game[data-room=shop_work]').waitFor();await key('F9');assert.deepEqual(await save(),normal);
   console.log('844×390 Sun and workshop exit tapped independently in F9');
  }catch(e){await shot('error-phone');throw e}finally{await page.close()}
 }
 async function timing(){
  const {page,q,press,shot,start,ev}=await setup(1280,800,true,true);
  try{
   await page.route('**/last-bus.webp',async r=>{await new Promise(res=>setTimeout(res,950));await r.continue().catch(()=>{})});
   await start();await q('.nightbus[data-loading=true]').waitFor();
   await q('.nightbus[data-shot=phone]').waitFor();
   assert.equal(await q('.rc-controls').count(),0);
   assert.equal(await q('.nb-query').innerText(),'灵佛镇');
   await page.keyboard.press('Space');
   await q('.nightbus[data-paused=true]').waitFor();
   await page.waitForTimeout(1000);await shot('10-phone-paused');
   assert.equal(await q('.nightbus').getAttribute('data-shot'),'phone');
   await page.keyboard.press('Space');
   await q('.nightbus[data-paused=false]').waitFor();
   await q('.nightbus[data-shot=lin]').waitFor();
   assert.ok(await q('.nb-face-light').isVisible());await shot('11-window-light');
   await press('跳过序章');
   await q('#panel').waitFor({state:'hidden'});
   assert.equal(await ev(()=>LingfoGame.state.flags.gate_keeper_gone),undefined);
   console.log('Vite film cold-start, no slide controls, Space pause/resume and skip proved.');
  }catch(e){await shot('error-time');throw e}finally{await page.close()}
 }
 async function skip(){
  const {page,q,read,press,shot,start}=await setup(1920,1080,true,true);
  try{
   let release;const block=new Promise(res=>{release=res});
   await page.route('**/last-bus.webp',async r=>{await block;await r.continue().catch(()=>{})});
   await start();await q('.rc-film[data-loading=true]').waitFor();await press('跳过序章');release();
   await q('#game.at-bound').waitFor();await q('#panel').waitFor({state:'hidden'});await q('#sceneArt[src$="/gate.webp"]').evaluate(i=>i.decode());await page.waitForTimeout(700);await shot('15-wide');
   assert.equal(await q('.rc-film').count(),0);assert.equal(await q('#panel[open]').count(),0);assert.equal((await read()).act,1);assert.equal((await read()).flags.gate_keeper_gone,undefined);
   await page.reload();await press('继续游戏');await q('[data-arrival=stop]').waitFor();assert.equal(await q('.rc-film').count(),0);
   await q('[data-arrival=stop]').tap();await shot('16-ticket');
   console.log('1920×1080 skip blocked request, late completion ignored, continue does not replay');
  }finally{await page.close()}
 }
 try{
  const jobs={phone,timing,skip};
  const names=process.argv.slice(2);const results=[];for(const n of names.length?names:Object.keys(jobs))results.push(...await Promise.allSettled([jobs[n]()]));
  results.forEach(r=>{if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}});
  assert.deepEqual(errors,[]);
 }finally{await b.close();await server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
