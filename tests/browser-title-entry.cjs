// Title splash and both real entry routes from the offline package.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const file=pathToFileURL(process.env.DIRECT||resolve('dist/ghost-bridge/index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const errors=[];
 async function open({width,height,reduce=false,saved=false,touch=false}){
  const p=await browser.newPage({offline:true,viewport:{width,height},hasTouch:touch,reducedMotion:reduce?'reduce':'no-preference'});
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  if(saved)await p.addInitScript(()=>{
   if(localStorage.getItem('lingfo-full-campaign-v1'))return;
   localStorage.setItem('lingfo-full-campaign-v1',JSON.stringify({room:'street',act:2,shownIntro:true,visited:{street:true,gate:true},flags:{gate_unbound:true},items:{item_oil_lamp:1}}));
  });
  await p.goto(file);return p;
 }
 const button=(p,name)=>p.getByRole('button',{name,exact:true});
 const shot=async(p,n)=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+n+'.png'})};
 try{
  const p=await open({width:1280,height:800});
  await p.locator('.cinema-ignition').waitFor();
  assert.ok(await p.locator('.cinema-title').evaluate(x=>x.classList.contains('is-opening')));
  assert.equal(await p.locator('.cinema-content').evaluate(x=>x.inert),true);
  await shot(p,'01-子时灯起');
  await button(p,'开始游戏').waitFor();
  const start=button(p,'开始游戏');
  const opacity=()=>start.evaluate(el=>Number(getComputedStyle(el,'::before').opacity));
  assert.ok(await opacity()<.42);
  await start.hover();await p.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.cinema-option.main'),'::before').opacity)>.74);
  await shot(p,'02-血渍浸纸');
  await start.click();
  await p.locator('.cinema-title.departing').waitFor();
  await p.locator('html[data-entry-veil=reveal] .nightbus').waitFor();
  const blurry=await p.locator('.nightbus .rc-scene').evaluate(el=>getComputedStyle(el).filter);
  assert.match(blurry,/blur/);
  await p.locator('html[data-entry-veil]').waitFor({state:'detached'});
  assert.equal(await p.locator('.nightbus .rc-controls').count(),0);
  await button(p,'跳过序章').click();
  await p.locator('#game[data-room=gate]').waitFor();
  assert.equal(await p.evaluate(()=>LingfoGame.state.act),1);
  await p.close();

  const saved=await open({width:390,height:844,saved:true,touch:true});
  await button(saved,'跳过开场亮相，显示主菜单').tap();
  await button(saved,'开始游戏').tap();
  await saved.locator('.cinema-confirm[open]').waitFor();
  assert.equal(await saved.evaluate(()=>LingfoBoot.active),false);
  await button(saved,'保留存档').tap();
  assert.equal(await saved.evaluate(()=>LingfoBoot.saved().room),'street');
  await button(saved,'继续游戏').tap();
  await saved.locator('html[data-entry-veil=reveal] #game[data-room=street]').waitFor();
  assert.equal(await saved.locator('.nightbus').count(),0);
  await saved.locator('html[data-entry-veil]').waitFor({state:'detached'});
  await shot(saved,'03-续档进入原场景');
  assert.equal(await saved.evaluate(()=>LingfoGame.state.act),2);
  await saved.close();

  const calm=await open({width:844,height:390,reduce:true,saved:true});
  assert.equal(await calm.locator('.cinema-ignition').count(),0);
  await button(calm,'继续游戏').click();
  await calm.locator('#game[data-room=street]').waitFor();
  assert.equal(await calm.locator('html[data-entry-veil]').count(),0);
  assert.equal(await calm.locator('.nightbus').count(),0);
  assert.deepEqual(errors,[]);
  console.log('Offline title: lantern, hover stain, ink reveal on New and Continue, save cancel, and reduced motion.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
