(function(root){
 'use strict';
 // These threads never advance a chapter or grant an item. State is derived
 // from discoveries and actual gates, not from the numeric chapter alone.
 const phases=[
  {id:'arrival',chapter:'序幕 · 子时',question:'谁在迎亲帖上写了我的名字？',start:'候车凳和石径都在牌坊外。守票人也许愿意说几句。',payoff:'纸面是请帖，纸背却把我写作代受的人。那不是一次邀约。',when:s=>!s.flags?.gate_tied&&!!(s.flags?.gate_unbound||s.act>1||Object.entries(s.visited||{}).some(([room,seen])=>room!=='gate'&&seen))},
  {id:'names',chapter:'贰 · 写下来的名字',question:'古镇为什么挑中林家？',start:'牌坊的印指向暗墙。街上的老人认得镇里的记号，也可以先自己照砖。',payoff:'纸人的契用活人的名字，店里藏的钥匙却通向学堂。知道它怎么做，还不知道谁先做。',when:s=>!!s.flags?.shop_done},
  {id:'words',chapter:'叁 · 改过的那一句',question:'是谁把「接回来」变成了「不许走」？',start:'钥匙和巡夜人的话都指向学校北墙。往里走，查原话是怎么被改掉的。',payoff:'智净曾想护住人，镇上的东西却把「不再受苦」听成了「不许走」。',when:s=>!!s.flags?.seal_1},
  {id:'return',chapter:'肆 · 走回自己那一岸',question:'桥上等的人，想要谁替她走？',start:'可以先听桥上的人，也可以沿碑林找灯。两条路都通向同一件事。',payoff:'井水停下后浮出镇心佛钥。那些被封住的声音，有些是人自己想说的。',when:s=>!!s.flags?.seal_2},
  {id:'answer',chapter:'伍 · 不替任何人答应',question:'如果真能免去痛苦，谁有权替别人答应？',start:'正殿里的回声未必说真话。把见过的凭证和人留下的话带进去。',payoff:'这一次作答的人是我，不是帖上的名字。',when:s=>!!s.ending}
 ];
 const echoes={
  shop_work:{id:'echo_shop_stub',label:'工作台边发白的线头',u:.55,v:.68,need:['flag:shop_done'],art:'close-cabinet.webp',shape:'spool',front:'应客 · 入席',back:'代受 · 留名',step:'挑开棉线',apparent:'它和牌坊上的线一个结，桌上却只有一排名字，没有座次。',text:'棉线拆开，纸条背后印着「代受」。所谓席位只是收走名字的办法。铁钥匙齿缝嵌的是学堂绿漆，不是这间铺子的红漆。'},
  house_study:{id:'echo_study_ticket',label:'书案一侧的旧车票',u:.82,v:.43,need:['flag:seal_1'],art:'close-late.webp',shape:'bamboo',front:'准入 · 末班',back:'归程 · 未准',step:'从灯下翻票',apparent:'黑纸已经裂开。灰落到一张窄票上，却只绕开右半格。',text:'背面起初也写着「准归」。后来有只手以同样的笔把它划掉。封纸烧尽后，窗外第一次有人离开时没回头。'},
  bridge:{id:'echo_bridge_knot',label:'雨停那一刻的桥绳',u:.395,v:.68,need:['flag:bride_release'],art:'pano-bridge.webp',shape:'spool',front:'渡 · 待一人',back:'南枝 · 自渡',step:'轻抬绳头',apparent:'她没在原处。红绳松了一扣，水面多出半步湿脚印。',text:'湿脚印越过桥心后只有一对。南枝没有等到那个人，也不再让后来的人替他走。'},
  temple_well:{id:'echo_well_reflection',label:'井沿停止转动的水纹',u:.67,v:.49,need:['flag:seal_2'],art:'close-well.webp',shape:'bell',front:'镇心 · 锁住',back:'镇心 · 归还',step:'把油灯移近井口',apparent:'铃已经静了。井中的光贴着石壁，井外的手却还没有动。',text:'灯移近时，井里的手慢半拍才跟上来。被夺走的那一拍还给了我。井上那条潮印一直通到正殿的方向。'},
  hall:{id:'echo_hall_blank',label:'纸替掌心下的一张空签',u:.56,v:.73,need:['flag:hall_double'],art:'hall.webp',shape:'cup',front:'请替我写',back:'＿＿＿＿',step:'抽出来看背面',apparent:'它掌心护着一张纸，像是不肯让人看见谁替它签了。',text:'纸背本来就没写字。空白不是落笔的请托；没人答应的事，不该有人替它答应。'}
 };
 const actions=Object.fromEntries(Object.entries(echoes).map(([room,a])=>[room,[{...a,kind:'read',storyEcho:true,hint:'亲手察看'}]]));
 function thread(s){
  if(s.ending)return {index:4,chapter:'伍 · 归路',question:'这一夜结束了',start:'可以翻看真正发现过的线索。'};
  const completed=phases.findIndex(p=>!p.when(s)),index=completed<0?4:completed;
  return {index,...phases[index]};
 }
 function notes(s){
  return phases.filter(p=>p.when(s)&&!(p.id==='arrival'&&!s.flags?.gate_unbound)).map(p=>({category:'主线 · 已证实',title:p.question,text:p.payoff}));
 }
 function open(a,{eng,panel,dialog,make,btn,render,paperSound,artUrl}){
  if(!eng.allow(a.need))return false;
  const text=a.text;
  panel('亲手调查 · 今夜留下的物证',a.label,p=>{
   const scene=make('div','story-table'),plate=make('img','story-plate'),object=make('button','story-object'),line=make('p','story-line');
   plate.src=artUrl(a.art);plate.alt='';object.type='button';object.setAttribute('aria-label',a.step);
   const face=make('span','story-face',a.front),reverse=make('span','story-reverse',a.back);
   line.setAttribute('aria-live','polite');object.append(face,reverse);scene.append(plate,object);p.append(scene,line);
   let revealed=!!eng.state.seen[a.id];
   function show(){scene.classList.toggle('revealed',revealed);line.textContent=revealed?text:a.apparent;object.disabled=revealed;openButton.disabled=revealed;openButton.hidden=revealed;}
   function turn(){
    if(revealed||!eng.interact(a.id)?.ok)return;
    revealed=true;paperSound(a.shape);show();render();close.focus();
   }
   object.onclick=turn;
   const openButton=btn(a.step,turn,'mini'),close=btn('回到现场',()=>dialog.close(),'mini secondary');
   p.append(openButton,close);show();
  },{style:root.LingfoClueStyle.echo(a.id),anchor:a.id});
  return true;
 }
 root.LingfoStoryThread={phases,actions,thread,notes,open};
})(globalThis);
