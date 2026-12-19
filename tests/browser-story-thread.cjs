const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
 try{
  const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:844,height:390},reducedMotion:'reduce'});
  const q=s=>p.locator(s),key=k=>p.keyboard.press(k),button=name=>p.getByRole('button',{name,exact:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(process.env.DIRECT||'dist/ghost-bridge/index.html').href);
  await p.evaluate(()=>localStorage.setItem('lingfo-full-campaign-v1',JSON.stringify({room:'shop_work',act:3,items:{item_oil_lamp:1},flags:{gate_unbound:true,shop_done:true},visited:{shop_work:true},shownIntro:true})));
  await p.reload();await button('继续游戏').tap();
  await q('#game[data-room=shop_work]:not(.loading-view)').waitFor();
  await key('j');assert.match(await q('.journal-leaf h3').innerText(),/不许走/);
  await button('我卡住了，看看下一步').tap();
  assert.ok(await q('.journal-leaf .story-line').isVisible());
  await key('Escape');
  const raw=await p.evaluate(()=>JSON.stringify(LingfoGame.state.items));
  const clue=q('[data-target=echo_shop_stub][aria-hidden=false]');await clue.tap();
  await q('.story-table').waitFor();assert.equal(await p.evaluate(()=>!!LingfoGame.state.seen.echo_shop_stub),false);
  await button('挑开棉线').last().tap();assert.ok(await q('.story-table.revealed').isVisible());
  assert.match(await q('.story-line').innerText(),/代受/);
  assert.equal(await p.evaluate(()=>JSON.stringify(LingfoGame.state.items)),raw);
  await button('回到现场').tap();await p.reload();await button('继续游戏').tap();
  await key('j');assert.match(await q('.journal-index').innerText(),/工作台边发白的线头/);
  assert.equal(await p.evaluate(()=>LingfoGame.state.act),3);assert.deepEqual(errors,[]);
  console.log('Mainline question, optional hint and world prop (touch, discovery, journal, reload, no reward) verified.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
