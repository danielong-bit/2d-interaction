// Fresh, isolated Playwright pages against the Vite production root.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const captures=process.env.SHOTS;
if(captures)mkdirSync(captures,{recursive:true});

async function scenario(browser,url,mode,width,height){
 const mobile=mode==='touch',reduce=mode==='lite'||mode==='broken';
 const p=await browser.newPage({locale:'zh-CN',viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:reduce?'reduce':'no-preference'});
 p.setDefaultTimeout(10000);
 const errors=[],assets=[];
 p.on('pageerror',err=>errors.push(err.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 p.on('request',r=>{if(r.url().includes('/art/'))assets.push(r.url().split('/').pop())});
 if(mode==='broken')await p.route('**/shop-tile-*.webp',r=>r.abort());
 if(mode==='lite')await p.addInitScript(()=>Object.defineProperty(navigator,'deviceMemory',{value:2}));
 const f=p.frameLocator('iframe'),q=s=>f.locator(s),kb=k=>p.keyboard.press(k);
 const wait=t=>p.waitForTimeout(t),show=s=>q(s).waitFor({state:'visible'});
 const click=s=>mobile?q(s).tap():q(s).click();
 const assertAt=async room=>show('#game[data-room="'+room+'"]:not(.loading-view)');
 const data=()=>q('#game').evaluate(()=>window.LingfoGame.state);
 const view=k=>q('#view').getAttribute('data-'+k);
 const pose=async(id,p='raised')=>show('.world-grip[data-item="'+id+'"][data-pose="'+p+'"]');
 const shot=async name=>{if(captures)await p.screenshot({path:captures+'/'+mode+width+'-'+name+'.jpg',quality:94})};
 const closed=async()=>{await q('#panel').waitFor({state:'hidden'});await show('#game:not(.holding-map)')};
 const title=()=>show('.cinema-title.cover-ready');
 const mark=id=>'.marker[data-target="'+id+'"][aria-hidden=false]';
 const go=async(key,room)=>{await kb(key);await assertAt(room);await show('#game:not(.walk-step)')};
 const close=async()=>{await click('#close');await closed()};
 const lamp='item_oil_lamp';
 try{
  await p.goto(url);await title();
  assert.ok(await f.getByRole('button',{name:'继续游戏'}).isDisabled());
  await wait(700);await shot('title');await click('.cinema-options .main');
  await assertAt('gate');await show('#panorama');await pose(lamp);
  if(mode==='desktop'){
   await show('#heroReaction.reaction-on img[src*="neutral"]');await wait(520);await shot('gate');
   await click(mark('ticket'));await show('#panel .plate img');await close();await kb('6');
   await q('.folio-item').filter({hasText:'民国铜钱'}).click();await q('.folio-key').nth(1).click();await close();
   // A real earned item, interrupt the change with the map. No inputs may move the actor.
   await kb('2');await kb('m');await show('#panel.handmap[open]');await wait(640);
   for(const key of ['w','a','s','d','v','1','6','ArrowLeft','Equal'])await kb(key);
   await q('.folio-route').first().click();await wait(420);await assertAt('gate');
   assert.equal(await view('yaw'),'180.0');assert.equal(await view('zoom'),'1.00');assert.equal((await data()).vision,false);
   await kb('m');await closed();await pose('item_copper');await wait(330);await shot('coin');
   await kb('1');await pose(lamp);await wait(300);
   // Queue a bag close and map open within a single animation frame.
   await kb('6');await show('#panel[open]');
   await q('#close').evaluate(b=>{b.click();window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM',key:'m',bubbles:true}))});
   await wait(610);await show('#panel.handmap[open]');await close();await pose(lamp);
   await kb('v');await show('#heroReaction.reaction-on img[src*="alarmed"]');await wait(420);await shot('spirit');await kb('v');
   await click('.folio-codex');await q('.folio-tab').nth(1).click();await q('button.folio-card').first().click();
   await q('.folio-lin img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));await wait(330);await shot('faces');await close();
   await kb('w');await kb('m');await show('#panel.handmap');await wait(620);await assertAt('gate');await kb('Escape');await closed();
   await click(mark('street'));await assertAt('street');await show('#game:not(.walk-step)');
  }else await go('w','street');
  await go('a','shop_gate');
  await show('#view[data-detail="'+(mode==='broken'?'original':'field')+'"]');
  await wait(380);await shot('field');await show(mark('shop'));
  const visit=await q('.wandering-effigy').getAttribute('data-visit');
  assert.equal(visit,'1');
  if(mode==='desktop'){
   const location=()=>q(mark('shop_threshold')).evaluate(el=>({x:parseFloat(el.style.left),y:parseFloat(el.style.top)}));
   const point=await location();
   await p.mouse.move(width*.55,height*.5);await p.mouse.wheel(0,-100);
   await show('#view[data-zoom="1.14"]');const next=await location();
   assert.ok(next.x>point.x&&next.y>point.y);
   await click(mark('shop_threshold'));await show('#panel canvas.detail-shot');await shot('inspect');await close();
   await click('#zoomReset');await show('#view[data-zoom="1.00"]');
   await kb('Equal');await show('#view[data-zoom="1.25"]');await kb('Minus');await show('#view[data-zoom="1.00"]');
  }
  for(let i=0;i<6;i++)await click('#zoomIn');
  await show('#view[data-zoom="2.35"]');await wait(420);await shot('zoom');
  assert.equal(await view('detail'),mode==='desktop'?'effigies':mode==='broken'?'original':'field');
  if(mode!=='desktop'&&mode!=='broken')assert.ok(!assets.includes('shop-tile-effigies.webp'));
  assert.ok(!assets.some(path=>path.includes('detail-8k')));
  await click('#zoomReset');await show('#view[data-zoom="1.00"]');
  if(mobile)await click('#map');else await kb('m');
  await show('#panel.handmap[open]');await wait(640);await shot('map');
  assert.equal(await q('.handmap .paper-grip').count(),2);
  const bounds=await q('.handmap .sheet').boundingBox();
  assert.ok(bounds.x>0&&bounds.y>0&&bounds.x+bounds.width<width&&bounds.y+bounds.height<height);
  assert.equal(await q('.handmap #panelBody button').count(),0);
  if(reduce)assert.equal(await q('.handmap').evaluate(el=>getComputedStyle(el).animationName),'none');
  if(mobile)await close();else{await kb('Escape');await closed()}
  await pose(lamp);
  if(mode==='desktop'){
   await p.mouse.move(900,340);await p.mouse.down({button:'right'});await p.mouse.move(180,340,{steps:5});await p.mouse.up({button:'right'});
   await wait(330);assert.ok(+await view('yaw')>200);await shot('seam');
   for(let i=0;i<8;i++)await kb('ArrowRight');
   await wait(360);await shot('wrap');
   await click('#sceneAccess summary');await click('#lookCenter');await click('#sceneAccess summary');
   await show('#view[data-yaw="180.0"]');
   const prior=await data();await p.reload();await title();
   await f.getByRole('button',{name:'开始游戏',exact:true}).click();
   await f.getByRole('button',{name:'保留存档',exact:true}).click();
   assert.deepEqual(await data(),prior);
   await f.getByRole('button',{name:'继续游戏',exact:true}).click();await assertAt('shop_gate');
   assert.equal((await data()).visits.shop_gate,1);
   await click(mark('shop'));await assertAt('shop');await show('#game:not(.walk-step)');await wait(300);await shot('inside');
   assert.equal(await q('.weather-depth').evaluate(el=>getComputedStyle(el).animationName),'falter');
   await go('a','shop_counter');await show('#sceneArt');await wait(360);await shot('drawer');
   await click('#zoomIn');await show('#view[data-zoom="1.25"]');
   await click(mark('shop_counter_drawer'));await show('.ritual-cabinet.unseal');await wait(670);await shot('open');await close();
   await go('d','shop');await go('s','shop_gate');
   await click('#sceneAccess summary');await click('#lookCenter');await click('#sceneAccess summary');await wait(390);
   assert.equal(await q('.wandering-effigy').getAttribute('data-visit'),'2');await shot('return');
   await p.reload();await title();await f.getByRole('button',{name:'开始游戏',exact:true}).click();
   await f.getByRole('button',{name:'确认重新入镇',exact:true}).click();await assertAt('gate');
   assert.equal((await data()).items.item_copper,undefined);
  }
  assert.deepEqual(errors,[]);
  console.log(mode,width,height,'PASS',assets.filter(a=>a.includes('shop-tile')));
 }catch(e){await shot('error');throw e}finally{await p.close()}
}
(async()=>{
 const server=await (await import('vite')).preview({preview:{host:'127.0.0.1',port:4397}});
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const cases=[['desktop',1366,768],['touch',390,844],['touch',844,390],['lite',1280,720],['broken',1280,720]];
  for(const c of cases){
   if(process.argv[2]&&c[0]!==process.argv[2])continue;
   try{await scenario(browser,server.resolvedUrls.local[0],...c)}
   catch(e){console.error(c,e);process.exitCode=1}
  }
 }finally{await browser?.close();await server.close()}
})();
