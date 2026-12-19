// Standalone geometry check, intentionally isolated from campaign and user saves.
// Force all routes and props to be present together in this disposable page.
// Normal unlock conditions, input and story progression are tested separately.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const errors=[];
  for(const [width,height] of [[390,844],[844,390],[1366,768],[320,568]]){
   const p=await browser.newPage({offline:true,hasTouch:width<1000,viewport:{width,height},reducedMotion:'reduce'});
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL('public/ghost-bridge/index.html').href);
   await p.getByRole('button',{name:'开始游戏',exact:true}).click();
  await p.getByRole('button',{name:'跳过序章',exact:true}).click();
   await require('./play-gate.cjs')(p);
   const result=await p.evaluate(async()=>{
    const g=window.LingfoGame, $=id=>document.getElementById(id);
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const failed=[];let fixed=0,panorama=0;
    g.allow=()=>true;
    for(const n of Object.values(g.data.nodes)){
     g.state.room=n.id;g.state.yaw=n.yaw??180;g.state.vision=true;g.state.yang=100;
     $('vision').click();await frame();
     for(let i=0;i<120&&$('game').classList.contains('loading-view');i++)await frame();
     if(n.flat&&getComputedStyle(document.querySelector('.look-sign')).display!=='none')throw Error(n.id+' fixed');
     for(const e of n.exits){
      if(!n.flat){
       $('sceneAccess').open=true;
       $('routeActions').querySelector('[data-route="'+e.to+'"]').click();
       await frame();panorama++;
      }else fixed++;
      const b=$('markers').querySelector('.exit[data-target="'+e.to+'"]'),r=b.getBoundingClientRect();
      if(!b.classList.contains('is-lit')){
       const hit=document.elementFromPoint(r.x+22,r.y+22);
       const nearby=[...document.querySelectorAll('.marker[aria-hidden=false]')].filter(o=>o!==b&&Math.hypot(o.offsetLeft-b.offsetLeft,o.offsetTop-b.offsetTop)<50).map(x=>x.dataset.target);
       failed.push([n.id,e.to,b.getAttribute('aria-hidden'),b.offsetLeft,b.offsetTop,hit?.closest('button')?.dataset.target,nearby]);
      }
     }
    }
    return {fixed,panorama,failed};
   });
   await p.close();
   console.log(width,height,JSON.stringify(result));if(result.failed.length)process.exitCode=1;
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})();
