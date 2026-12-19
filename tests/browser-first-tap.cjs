// Run from the project root with Playwright and CHROMIUM_PATH. No debug jumps or externally seeded saves.
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const expected = {latch:'latch', stop:'stop', path:'path', keeper:'keeper'};

async function check(browser, width, height, webURL) {
 const touch = width < 1000;
 const p = await browser.newPage({viewport:{width,height},locale:'zh-CN',hasTouch:touch,offline:!webURL,reducedMotion:'reduce'});
 const f = webURL ? p.frameLocator('iframe') : p;
 const q = selector => f.locator(selector);
 const errors = [];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(8000);
 const hit = (x,y) => touch ? p.touchscreen.tap(x,y) : p.mouse.click(x,y);
 const getBox = async el => {const b = await el.boundingBox();assert.ok(b);return b};
 try{
  await p.goto(webURL||pathToFileURL(process.env.DIRECT||'public/ghost-bridge/index.html').href);
  await f.getByRole('button',{name:'开始游戏',exact:true}).click();
  await f.getByRole('button',{name:'跳过序章',exact:true}).click();
  await q('#game.at-bound:not(.loading-view) #sceneArt[src$="/gate.webp"]').evaluate(i=>i.decode());
  await q('[data-arrival=latch] b').waitFor();
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+width+'.jpg'});
  const results=[];
  for (const [key,kind] of Object.entries(expected)){
   const marker=q('[data-arrival='+key+']'), label=marker.locator('b');
   const b=await getBox(label);
   const x=b.x+b.width/2,y=b.y+b.height/2;
   const coverage=await label.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return [.18,.5,.82].map(k=>document.elementFromPoint(r.x+k*r.width,r.y+.5*r.height)?.closest('[data-arrival]')?.dataset.arrival||'-').join('/');
   });
   await hit(x,y);
   const opened=await q('#panel[open] .at-table').getAttribute('class',{timeout:process.env.BASELINE?160:1800}).catch(()=>null);
   results.push([key,Math.round(x),Math.round(y),coverage,opened||'-']);
   if(!process.env.BASELINE){
    assert.ok(b.x>=0&&b.x+b.width<=width&&b.y>=0&&b.y+b.height<=height,JSON.stringify(b));
    assert.equal(coverage,[key,key,key].join('/'),JSON.stringify(results));
    assert.equal(opened,'at-table at-'+kind,JSON.stringify(results));
   }
   if(opened){await q('#close').click();await q('#panel').waitFor({state:'hidden'})}
  }
  assert.deepEqual(errors,[]);
  const s=await q('#game').evaluate(()=>LingfoGame.state);
  assert.ok(s.room==='gate'&&s.act===1&&s.flags.gate_tied&&!s.flags.gate_stone&&!s.flags.gate_ticket);
  console.log(webURL?'Vite':'file',width,height,JSON.stringify(results));
 }finally{await p.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 let server;
 try{
  for(const [w,h] of [[390,844],[844,390],[320,568],[1280,800]])await check(b,w,h);
  if(!process.env.BASELINE&&!process.env.DIRECT){
   server=await (await import('vite')).preview({preview:{host:'127.0.0.1',port:4598}});
   await check(b,390,844,server.resolvedUrls.local[0]);
   await check(b,1280,800,server.resolvedUrls.local[0]);
  }
 }finally{await b.close();await server?.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
