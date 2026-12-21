// The station and the footpath are object views of the same side of the arch.
// All irreversible steps go through the current session, never localStorage.
(function(root){
 'use strict';
 const titles={stop:'候车凳上的半张票',path:'绕回来的石径',keeper:'程婶',latch:'横闩上的迎亲帖'};
 function mount(place,{eng,panel,dialog,make,btn,render,paperSound,inner,center}){
  const f=eng.state.flags;
  if(eng.state.room!=='gate'||(!f.gate_tied&&place!=='keeper'))return;
  const goto=next=>mount(next,{eng,panel,dialog,make,btn,render,paperSound,inner,center});
  const leave=()=>{dialog.close();center()};
  const gone=!!f.gate_keeper_gone;
  const thoughts={
   stop:'镇口连个人影都没有。这张凳子上，却还留着上一位乘客的票。',
   path:'墙根有道新擦痕。那是程婶走过的路吗？',
   latch:'我没告诉过她我叫什么。',
   keeper:'程婶的脚印只到门槛。门里那串是谁的？'
  };
  const seen=f.gate_ticket||f.gate_stone;
  if(place==='keeper'&&f.gate_tied&&!gone)eng.arrival('ask');
  panel(place==='keeper'?'牌坊外 · 守末班车的人':'灵佛镇 · 牌坊外',(place==='keeper'&&gone?'伞下湿痕':titles[place]),parent=>{
   const stage=make('div','at-table at-'+place),line=make('p','at-line'),row=make('div','at-choices');
   parent.append(stage,line,row);line.setAttribute('aria-live','polite');
   if(gone||place!=='keeper'){
    line.dataset.inner='true';
    line.setAttribute('aria-label','林小盏的心声');
   }
   if(gone&&place==='keeper'){stage.classList.add('tracks');window.LingfoThreshold?.detail(stage)}
   if(thoughts[place]&&(gone||place!=='keeper')){
    const whisper=make('p','at-whisper',thoughts[place]);
    stage.append(whisper);
   }
   const button=(inside,text,fn,cmd,c='')=>{
    const b=btn(text,fn,'at-btn '+c);b.dataset.cord=cmd;inside.append(b);return b;
   };
   const go=(text,next)=>button(row,text,()=>goto(next),next);
   const back=()=>button(row,'回到牌坊',leave,'back','quiet');
   const offer=()=>{go('查看候车凳','stop');go('沿石径走','path')};
   function take(move){
    const out=eng.arrival(move);
    if(!out.ok){line.textContent=out.message;paperSound('spool');return}
    paperSound(move==='return'?'bolt':'bamboo');
    render();
    if(move==='return'){
     stage.classList.add('released');
     stage.replaceChildren(make('span','at-freed','林 小 盏'));
     line.textContent=gone?'横闩滑进石柱。风把迎亲帖卷去右边，砖缝里也刻着那枚「林氏」印。前面那盏灯，是程婶留下的吗？':'横闩滑进石柱。程婶把一张写着「程安」的旧票压回凳底。风把我的帖翻到背面——「代受 · 林氏」。右手暗巷的砖上，也有这枚印。';
     row.replaceChildren();
     button(row,'抬头看路',()=>{leave();inner?.('横闩开了。按 W 从牌坊进镇，或者向右走进暗巷。')},'walk').focus();
     return;
    }
    goto(place);
    dialog.querySelector('[data-cord="free"],[data-cord="return"],[data-cord="latch"]')?.focus({preventScroll:true});
   }
   if(place==='keeper'){
    if(gone){
     line.textContent='脚步到这儿就断了。门没开过，雨还在下。积水只留着一道缺了角的月牙。她是沿石柱绕过去的吗？';
     if(f.gate_tied)offer();back();return;
    }
    if(root.LingfoNpcStage?.keeperPhoto){
     const plate=make('img','at-keeper-photo');plate.src=root.LingfoNpcStage.keeperPhoto;plate.alt='程婶在牌坊雨下撑伞';
     stage.append(plate);stage.classList.add('keeper-photo-ready');
    }else stage.append(make('span','at-figure'));
    const told=f.gate_unbound?'「别替我叫他了。进了镇，可千万别替谁答应一声。」':
     f.gate_back?'「来客……」她改口了。「我儿那张也是这么写的。我没敢翻。」':
     seen?'「我只叫你交帖，没叫你把名字也留下。」她的指头却一直压着线。':
     '「末班车只下来你一个？唉，我还得等我儿子程安。你去赴喜宴吧，把帖往里送，门就开了。」';
    line.textContent=told;
    button(row,'您在这儿等了多久？',()=>{line.textContent='「才一趟车。」她又把凳角的水揩了一遍。凳底一沓湿票，每张都剪过一个月牙。'},'wait');
    if(f.gate_tied){
     button(row,'这条小路也能进镇？',()=>{line.textContent='「绕到墙根你就知道了。夜里别踩着人家的线。」她收起伞尖，给我让了半步。'},'where');
     go('看看迎亲帖','latch');
    }
    back();return;
   }
   if(place==='stop'||place==='path'){
    const ticket=place==='stop',found=ticket?f.gate_ticket:f.gate_stone;
    stage.classList.toggle('found',!!found);
    if(ticket){
     const stub=make('div','at-ticket');
     stub.append(make('small','','末 班　　00 : 00　　单程'),make('strong','','程 安　　→　　靈 佛 鎮'),make('span','',found?'退票联　／　揭角 · 线归空孔':'迎 客 联　／　凭 名 入 席'));
     stage.append(stub);
     line.textContent=found?'湿票背面透出一个空孔。「归」字边全是红线擦痕，月牙缺口下还有一层纸。':'候车凳上压着程安的车票，去程和回程被雨粘在了一起。右边缺了半个月牙。';
     if(!found)button(stage,'捻开湿票',()=>take('ticket'),'ticket','on-object');
    }else{
     stage.append(make('strong','at-wall',found?'名　　↝　　歸':''));
     line.textContent=found?'灯一斜，墙上多出两只孔。线从「名」穿回「归」。月牙里翘着一角红纸，像极了横闩上的帖。':'小径绕回同一根石柱。红线在墙根磨出一道槽，两头埋进青苔里。';
     if(!found)button(stage,'贴墙提灯',()=>take('stone'),'stone','on-object');
    }
    go('看看迎亲帖','latch');go(ticket?'去石径':'回候车凳',ticket?'path':'stop');back();return;
   }
   const paper=make('section','at-invite');paper.classList.toggle('reverse',!!f.gate_back);
   paper.append(make('small','',f.gate_back?'林 氏　／　代 受':'迎 親　／　上 客'),make('strong','','林 小 盏'));
   stage.append(paper);
   if(!f.gate_back){
    button(paper,'送帖入门',()=>{paper.classList.add('caught');line.textContent='才推半寸，线就狠狠勒进名字里。玄猫咬住我的袖口，把我往后拽。';paperSound('spool')},'push');
    line.textContent=seen?'票上也有个月牙。指甲探进去，果然摸到了第二层纸。':'帖上怎么会有我的名字？红线穿过「盏」字，把两条路的横闩绞在了一起。';
    button(row,seen?'从月牙口揭开':'摸一摸纸背',()=>take('turn'),'turn');
   }else{
    paper.classList.toggle('loose',!!f.gate_free);
    const holes=make('div','at-holes');paper.append(holes);
    button(holes,f.gate_free?'名 · 穿回':'名 · 挑线',()=>take(f.gate_free?'name':'free'),f.gate_free?'name':'free');
    button(holes,'归 · 穿线',()=>take('return'),'return');
    line.textContent=f.gate_free?'线圈松了。要是再穿过名字，我就成了帖上的「代受」。':'背面写的竟是「代受」。红线一头套着我的名字，另一头该穿去哪儿？';
   }
   offer();back();
  },{style:place==='stop'?'paper':place==='keeper'&&gone?'sight':'',anchor:'gate_keeper'});
 }
 root.LingfoArrival={mount,credits:[
   '雨夜空车 · Furkan　／　猫眼 · Tetyana Kovyrina　／　石径 · Andy Lee。均依 Pexels License 与本作道具、倒影等画面合成，并转为 WebP。',
   '西递牌坊 · 江上清风1961，《安徽黟县西递村，2016-11-15 01》。取石梁局部，调色、叠化、转为 WebP。Wikimedia Commons，CC BY 3.0，https://creativecommons.org/licenses/by/3.0/ 。',
   '逐张来源和许可链接见游戏目录内的 PHOTO-CREDITS.txt。'
  ]};
})(globalThis);
