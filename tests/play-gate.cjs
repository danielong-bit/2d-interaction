// Exercise a real object route before the existing town regressions.
module.exports=async function enter(frame){
 const q=s=>frame.locator(s);
 await q('[data-arrival=stop]').click();
 for(const cmd of ['ticket','latch','turn','free','return','walk'])await q('[data-cord='+cmd+']').click();
 await q('#game:not(.at-bound) .exit[data-target=street]').waitFor();
};
