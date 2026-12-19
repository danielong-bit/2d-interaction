const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const target=pathToFileURL(process.env.DIRECT||'public/ghost-bridge/index.html').href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const [width,height] of [[390,844],[844,390],[320,568]]){
   const p=await b.newPage({offline:true,hasTouch:true,viewport:{width,height},reducedMotion:'reduce'});
   p.setDefaultTimeout(10000);const q=s=>p.locator(s);
   await p.goto(target);await p.getByRole('button',{name:'开始游戏',exact:true}).tap();
   for(const id of ['badge','bus','lin','gate']){
    await q('.rc-film[data-loading=false] [data-shot='+id+']').waitFor();
    const c=await q('.rc-caption').boundingBox(),r=await q('.rc-controls').boundingBox();
    assert.ok(c.y+c.height<=r.y+1&&r.y+r.height<=height&&r.x>=0&&r.x+r.width<=width+1,JSON.stringify({id,c,r}));
    if(id==='badge'){const msg=await q('.rc-glass p').boundingBox();assert.ok(msg.y+msg.height<c.y,JSON.stringify(msg))}
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/fit-'+width+'-'+id+'.jpg'});
    await q('.rc-next').tap();
   }
   assert.ok(await q('#game.at-bound').count());
   await q('[data-arrival=stop]').tap();
   for(const cmd of ['ticket','latch','turn','free','return','walk'])await q('[data-cord='+cmd+']').tap();
   await q('.exit.is-lit[data-target=street]').waitFor();
   console.log(width,height,'offline intro, captions, reduced motion, touch ticket route OK');await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
