// Run with DIRECT pointing at the extracted offline game's index.html.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,ignoreDefaultArgs:['--mute-audio']});
 try{
  for(const viewport of [{width:1280,height:720},{width:390,height:844}]){
   const phone=viewport.width<500;
   const p=await b.newPage({offline:true,viewport,hasTouch:phone});
   const errors=[];p.setDefaultTimeout(8500);p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{
    window.cues=[];
    for(const k of ['start','stop']){
     const origin=AudioBufferSourceNode.prototype[k];
     AudioBufferSourceNode.prototype[k]=function(...a){
      if(this.buffer?.duration>38)window.cues.push([k,a[1]||0,this.context.state]);
      return origin.apply(this,a);
     };
    }
   });
   const hit=x=>x[phone?'tap':'click'](),q=x=>p.locator(x),press=name=>hit(p.getByRole('button',{name,exact:true}));
   await p.goto(pathToFileURL(process.env.DIRECT||resolve('dist/ghost-bridge/index.html')).href);
   await press('开始游戏');await q('.nightbus[data-loading=false]').waitFor();
   await p.waitForFunction(()=>window.cues.length>0);
   await hit(q('.nb-mute'));assert.equal(await q('.nb-mute').getAttribute('aria-pressed'),'true');
   await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>window.cues.length),2);
   await hit(q('.nb-mute'));await p.waitForFunction(()=>window.cues.length>=3);
   await hit(q('.intro-skip'));await q('#panel').waitFor({state:'hidden'});
   const cues=await p.evaluate(()=>window.cues);
   assert.deepEqual(cues.map(a=>a[0]),['start','stop','start','stop']);
   assert.ok(cues[2][1]>cues[0][1]+.4&&cues[2][2]==='running');
   await hit(q('[data-arrival=keeper]'));await q('#panel').waitFor();
   assert.match(await q('#panel').innerText(),/程婶/);assert.equal(await q('.tracks').count(),0);
   await p.reload();await press('继续游戏');await q('#game.at-bound').waitFor();assert.equal(await q('.nightbus').count(),0);
   assert.deepEqual(await p.evaluate(()=>window.cues),[]);assert.deepEqual(errors,[]);
   console.log(viewport,'mute / resume / skip / keeper / continue OK',cues);
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
