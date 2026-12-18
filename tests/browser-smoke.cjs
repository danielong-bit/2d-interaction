// Fresh Playwright contexts. DIRECT=/path/to/index.html runs on the unpacked game.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const captures=process.env.SHOTS,direct=process.env.DIRECT;
if(captures)mkdirSync(captures,{recursive:true});

async function scenario(browser,url,mode,width,height){
 const mobile=mode==='touch',reduce=mode==='lite'||mode==='broken';
 const p=await browser.newPage({offline:!!direct,locale:'zh-CN',viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:reduce?'reduce':'no-preference'});
 p.setDefaultTimeout(16000);
 const errors=[],assets=[];
 p.on('pageerror',err=>errors.push(err.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 p.on('request',r=>{if(r.url().includes('/art/'))assets.push(r.url().split('/').pop())});
 if(mode==='broken')await p.route('**/shop-tile-*.webp',r=>r.abort());
 if(mode==='lite')await p.addInitScript(()=>Object.defineProperty(navigator,'deviceMemory',{value:2}));
 const f=direct?p:p.frameLocator('iframe'),q=s=>f.locator(s),kb=k=>p.keyboard.press(k);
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
 const sign=room=>mark(room)+'.is-lit';
 const face=async room=>{
  await click('#sceneAccess summary');await click('#routeActions button[data-route="'+room+'"]');
  await show(sign(room));
 };
 const go=async(key,room)=>{
  if(!await q(sign(room)).count())await face(room);
  await show(sign(room));await kb(key);await assertAt(room);await show('#game:not(.walk-step)')};
 const close=async()=>{await click('#close');await closed()};
 const lamp='item_oil_lamp';
 try{
  await p.addInitScript(()=>{
   window.arrivals=[];
   document.addEventListener('animationstart',e=>{
    if(e.animationName==='room-entry')window.arrivals.push(document.getElementById('game').dataset.room);
   });
  });
  // A slow renderer can deliver animationstart after the walk timer has fired.
  // Wait for the first notification, then still require the exact event list.
  const arrivals=(count=1)=>q('#game').evaluate(async(_,count)=>{
   const start=performance.now();
   while(window.arrivals.length<count&&performance.now()-start<4000)await new Promise(requestAnimationFrame);
   return window.arrivals;
  },count);
  const middle=(x=680,y=305)=>p.mouse.click(x,y,{button:'middle'});
  const rotate=async(x,y)=>{await p.mouse.move(x,y,{steps:4});await wait(170)};
  await p.goto(url);await title();
  assert.ok(await f.getByRole('button',{name:'继续游戏'}).isDisabled());
  await wait(700);await shot('title');await click('.cinema-options .main');
  await assertAt('gate');await show('#panorama');await pose(lamp);
  if(mode==='desktop'){
   await show('#heroReaction.reaction-on img[src*="neutral"]');await wait(520);await shot('gate');
   await show(sign('street'));await show('.look-sign');
   await q(sign('street')).evaluate(el=>{
    const r=el.getBoundingClientRect(),shield=document.createElement('div');
    shield.id='qa-shield';shield.style.cssText='position:fixed;background:black;z-index:9999;width:48px;height:48px;left:'+r.left+'px;top:'+r.top+'px';
    document.body.append(shield);window.dispatchEvent(new Event('resize'));
   });
   await q(sign('street')).waitFor({state:'detached'});await kb('w');await wait(450);await assertAt('gate');
   await q('#qa-shield').evaluate(el=>{el.remove();window.dispatchEvent(new Event('resize'))});
   await show(sign('street'));
   await middle();await show('#view.free-look');await rotate(1170,305);
   assert.equal(await q('#game').evaluate(()=>document.pointerLockElement===null),true);
   assert.ok(Math.abs(+await view('yaw')-(180+490*1.6*91/width))<.2);
   await kb('w');await wait(475);await assertAt('gate');assert.equal(await q(sign('street')).count(),0);
   await p.mouse.wheel(0,-100);await show('#view.free-look[data-zoom="1.14"]');
   await middle(1170,305);await show('#view:not(.free-look)');
   const stopped=await view('yaw');await rotate(670,305);assert.equal(await view('yaw'),stopped);
   await middle();await kb('Escape');await show('#view:not(.free-look)');
   await middle();await q('#game').evaluate(()=>window.dispatchEvent(new Event('blur')));await show('#view:not(.free-look)');
   await click('#sceneAccess summary');await click('#lookCenter');await click('#sceneAccess summary');
   await show(sign('street'));await show('#view[data-zoom="1.00"]');
   await p.mouse.move(720,281);await p.mouse.down({button:'right'});await rotate(646,281);await p.mouse.up({button:'right'});
   await show('#mouseLesson:not([hidden]) .mouse-glyph');await shot('lesson');
   await middle();await kb('m');await show('#panel.handmap[open]');await show('#view:not(.free-look)');await kb('Escape');await closed();
   await p.mouse.move(646,281);await p.mouse.down({button:'right'});await rotate(720,281);await p.mouse.up({button:'right'});
   assert.equal(await q('#mouseLesson:not([hidden])').count(),0);
   await show('#view[data-yaw="180.0"]');
   assert.deepEqual(await arrivals(),['gate']);await q('#arrival').waitFor({state:'hidden'});
   const pt=await q(mark('ticket')).boundingBox();
   await middle(pt.x+22,pt.y+22);await show('#view.free-look');
   await click(mark('ticket'));await show('#panel .plate img');await show('#view:not(.free-look)');
   await show('#heroReaction[data-mood=细察]');await close();
   await middle();await kb('6');await show('#view:not(.free-look)');await show('#panel.field-bag[open]');
   // Sample the actual CSS timeline so compositor speed cannot skew stage comparisons.
   const atTime=ms=>q('#panel').evaluate((d,ms)=>{
    for(const a of d.getAnimations({subtree:true})){
     if(!a.animationName.match(/^(bag-|zip-|pocket-)/))continue;
     a.pause();a.currentTime=ms;
    }
    const part=s=>d.querySelector(s);
    return [d.getBoundingClientRect().y,part('.zip-head').getBoundingClientRect().x,part('.bag-front').getBoundingClientRect().y,getComputedStyle(part('.sheet-body')).visibility];
   },ms);
   const rise=await atTime(40),shut=await atTime(404);await shot('bag-closed');
   const midway=await atTime(655);await shot('zip');
   const unzipped=await atTime(917),open=await atTime(1550);await shot('bag-open');
   assert.ok(rise[0]>shut[0]+120&&midway[1]>shut[1]+90&&unzipped[1]>midway[1]+90&&open[2]>unzipped[2]+90,JSON.stringify([rise,shut,midway,unzipped,open]));
   assert.equal(midway[3],'hidden');assert.equal(open[3],'visible');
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
   await show(sign('street'));
   await click('#sceneAccess summary');await kb('w');await wait(400);await assertAt('gate');
   await click('#sceneAccess summary');await show(sign('street'));
   await click(mark('street'));await assertAt('street');await show('#game:not(.walk-step)');
   assert.deepEqual(await arrivals(2),['gate','street']);
   assert.equal(await q(sign('shop_gate')).count(),0);await kb('a');await wait(500);await assertAt('street');
   await middle(1100,290);await rotate(391,290);await show(sign('shop_gate'));await shot('visible-a');
   await kb('a');await assertAt('shop_gate');await show('#view:not(.free-look)');await show('#game:not(.walk-step)');
   assert.deepEqual(await arrivals(3),['gate','street','shop_gate']);
  }else{
   if(mobile){
    const session=await p.context().newCDPSession(p);
    for(const [type,x] of [['touchStart',width*.76],['touchMove',width*.29],['touchEnd',0]]){
     await session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:height*.48}]:[]});
    }
    await wait(260);assert.notEqual(await view('yaw'),'180.0');
    await face('street');
   }
   await go('w','street');await go('a','shop_gate');
  }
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
  if(mode==='desktop')assert.deepEqual(await arrivals(3),['gate','street','shop_gate']);
  if(mode!=='desktop'){
   await click('.folio-bag');await show('#panel.field-bag .folio-tablist');
   if(!reduce)await wait(200);await shot('bag');
   const b=await q('button.folio-item').first().boundingBox();assert.ok(b.x>=0&&b.x+b.width<=width);
   await click('button.folio-item:first-of-type');await q('.folio-key').nth(3).click();await close();
  }
  if(mode==='desktop'){
   await p.mouse.move(900,340);await p.mouse.down({button:'right'});await p.mouse.move(180,340,{steps:5});await p.mouse.up({button:'right'});
   await wait(330);assert.ok(+await view('yaw')>200);await shot('seam');
   for(let i=0;i<8;i++)await kb('ArrowRight');
   await wait(360);await shot('wrap');
   await click('#sceneAccess summary');await click('#lookCenter');await click('#sceneAccess summary');
   await show('#view[data-yaw="180.0"]');
   const prior=await data();await p.reload();await title();
   await f.getByRole('button',{name:'开始游戏',exact:true}).click();
   await f.getByRole('button',{name:'跳过序章',exact:true}).click();
   await f.getByRole('button',{name:'保留存档',exact:true}).click();
   assert.deepEqual(await data(),prior);
   await f.getByRole('button',{name:'继续游戏',exact:true}).click();await assertAt('shop_gate');
   assert.equal((await data()).visits.shop_gate,1);
   await click(mark('shop'));await assertAt('shop');await show('#game:not(.walk-step)');await wait(300);await shot('inside');
   assert.equal(await q('.weather-depth').evaluate(el=>getComputedStyle(el).animationName),'falter');
   await show('.marker.blocked[data-target=shop_work]');assert.equal(await q(sign('shop_work')).count(),0);await kb('w');await wait(420);await assertAt('shop');
   await go('a','shop_counter');await show('#sceneArt');await wait(360);await shot('drawer');
   const fixed=async()=>q('#sceneArt').evaluate(el=>[getComputedStyle(el).transform,document.getElementById('view').dataset.yaw]);
   const before=await fixed();await middle();await rotate(1000,302);await p.mouse.down({button:'right'});await rotate(240,341);await p.mouse.up({button:'right'});await kb('ArrowLeft');
   assert.deepEqual(await fixed(),before);assert.equal(await q('#view.free-look').count(),0);assert.ok(!await q('.look-sign').isVisible());
   await show(sign('shop'));await click('#zoomIn');await show('#view[data-zoom="1.25"]');
   await click(mark('shop_counter_drawer'));await show('#panel.object-scene');await click('.os-lift');if(await q('.os-take').isVisible())await click('.os-take');await show('.os-world[data-taken=true]');await shot('open');await click('.os-exit');await closed();
   await go('d','shop');await go('s','shop_gate');
   await click('#sceneAccess summary');await click('#lookCenter');await click('#sceneAccess summary');await wait(390);
   assert.equal(await q('.wandering-effigy').getAttribute('data-visit'),'2');await shot('return');
   await p.reload();await title();await f.getByRole('button',{name:'开始游戏',exact:true}).click();
   await f.getByRole('button',{name:'确认重新入镇',exact:true}).click();await f.getByRole('button',{name:'跳过序章',exact:true}).click();await assertAt('gate');
   assert.equal((await data()).items.item_copper,undefined);
  }
  assert.deepEqual(errors,[]);
  console.log(direct?'file':'Vite iframe',mode,width,height,'PASS',assets.filter(a=>a.includes('shop-tile')));
 }catch(e){await shot('error');throw e}finally{await p.close()}
}
(async()=>{
 const server=direct?null:await (await import('vite')).preview({preview:{host:'127.0.0.1',port:4397}});
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const cases=[['desktop',1366,768],['touch',390,844],['touch',844,390],['lite',1280,720],['broken',1280,720]];
  for(const c of cases){
   if(process.argv[2]&&c[0]!==process.argv[2])continue;
   try{await scenario(browser,direct?require('node:url').pathToFileURL(direct).href:server.resolvedUrls.local[0],...c)}
   catch(e){console.error(c,e);process.exitCode=1}
  }
 }finally{await browser?.close();await server?.close()}
})();
