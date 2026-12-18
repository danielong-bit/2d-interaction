(function(root){
 'use strict';
 const clues={
  trace_hem:['lin_hall','检查喜席垂布','喜席下的针孔','针孔沿着喜字的左角排开。','掀起喜布','cloth','喜簿上的规矩','先数针孔，再数青瓷沿上钉过的钉。喜布下是两个针孔。','貳 · 針孔',[.37,.79]],
  trace_dish:['lin_altar','翻看供桌裂盘','枣木供桌上的裂盘','盘里一粒米也没有，反而有几圈铜锈。','翻过供盘','dish','供盘背面的钉眼','青瓷盘背后嵌着五个铜钉头。其中一个摸着还是温的。','伍 · 銅釘',[.66,.41]],
  trace_pattern:['shop_work','查看纸样压匣','红线台 · 纸样压匣','木盖夹住一截还在收紧的线。','转动纸样匣的铜轮','trunk','纸样匣底的契纸','林家红喜布上的名字被刮掉了。空栏另印一行：「代跪者，照样领灯。」','押 名 之 契',[.38,.78]],
  trace_slate:['school_class','翻起末排小字板','末排课桌上的小字板','在监课先生能看见的一面，只写了家。','翻过石板','slate','木匣的排字规矩','木匣认「校铃 → 门闩 → 家书」。石板背后补了第一字：「归」。翻过来，正面的字才是「家」，不是第一字。','校 鈴　歸',[.42,.35]],
  trace_slip:['school_archive','拆开没寄出的信','档案袋 · 未投递','手在信封口停了一下；认得这不是雨弄湿的。','拆去纸封','letter','家书背写的两字','门闩记「渡」，信末记「安」。纸口印了同一个校章。','門 閂　渡　／　家 書　安',[.69,.38]],
  trace_mail:['pier_booth','查看售票窗下的铁柜','渡口 · 寄信铁柜','售票员在柜面凿出三个字槽。','排好寄信柜的活字','locker','最后一封渡口回书','船已回来三次，校铃也停了。最后一页只一句：别再把孩子的名字写上纸。','校 退 回 書',[.34,.69]],
  trace_clapper:['temple_side','摸索沉钟的内侧','罗汉偏殿 · 半截沉钟','钟响之前，底下先有什么咳了一声。','拨开钟舌','bell','钟内的送葬旧规','从有声音的一端开始。沉钟里刻着三道短痕。接着数寿衣上的结，最后数碑衣落下的钉。','鐘　叁',[.51,.34]],
  trace_shroud:['grave_mortuary','揭开侧棺的寿衣','旧义庄 · 无名侧棺','布下很平，像棺里从来没有放过人。','揭开寿布','shroud','寿衣上的束结','侧棺的旧寿衣只打一个死结。底下按着一根铆钉，头却朝里。','衣　壹',[.30,.72]],
  trace_plaque:['grave_lanterns','拂去无字碑角的灰','白丧灯背面的碑脚','四面都看过，只有碑脚这面留着新指印。','拂落潮灰','stone','碑衣下露出的钉','碑衣已经不见，只剩四枚钉，按着一块和义庄小锁同色的铁片。','碑　肆',[.62,.74]],
  trace_offering:['grave_mortuary','检查棺脚的陪葬匣','旧义庄 · 棺脚小匣','锁盘上的三字依次是钟、衣、碑。','转动棺脚小匣的锁盘','coffer','亡者掌心的药包','药没有被动过。布条上写着：「下回有人进来，把这个递给他，别问他的名字。」','遺 藥',[.72,.67]],
  trace_rubbing:['house_sutra','揭开经纸的第二层','符经暗室 · 被覆的拓本','烛火下面是金字，纸角卷起来才看得到真正的笔画。','揭开金字覆纸','rubbing','墙拓上的次序','书案的小抽匣不用数字。按水、火、土的顺序。水取「雨」，火取「燈」，土不在这张纸上。','水 雨　／　火 燈',[.31,.72]],
  trace_ink:['house_hall','移动斜椅下的砚台','荒藤中堂 · 偏斜的砚台','这方砚比看起来重，砚底拖出一条干裂的墨痕。','移开砚台','ink','砚底的第三字','砚底用朱笔写了「土取塵」。这列字旁有小盏小时候在林家画过的猫。','土　塵',[.69,.72]],
  trace_case:['house_study','查看书案侧边的小匣','智净书案 · 侧匣','三枚铜轮几乎磨平，只剩水、火、土字还真切。','转动侧匣上的铜轮','case','没有送出的告解','纸角注明：若当真替我解脱，先把他们的名字还给他们。字背浮出一只摊开的手。','還 名 於 人',[.67,.69]]
 };
 const locks={
  trace_pattern:{keys:['针孔','铜钉'],options:['一','二','三','四','五','六'],answer:['二','五'],item:'item_lamp_oil',take:'取出压匣里的松脂灯油',fail:'铜轮推不动。喜席下和供盘背面不刻同一个数。'},
  trace_mail:{keys:['校铃','门闩','家书'],options:['家','归','渡','安','空','雨'],answer:['归','渡','安'],item:'item_tea',take:'收下没有送出去的清茶',fail:'第一枚活字往里陷了一截，又弹了回来。断章读不出字序。'},
  trace_offering:{keys:['钟','衣','碑'],options:['一','二','三','四','五','六'],answer:['三','一','四'],item:'item_healing_powder',take:'取走布条包着的止血散',fail:'棺底传来三下敲击。钟、衣、碑的次序没有变。'},
  trace_case:{keys:['水','火','土'],options:['夢','雨','燈','骨','塵','金'],answer:['雨','燈','塵'],item:'item_lamp_oil',take:'取走侧匣里的灯油',fail:'死墨回流。金字不是原文。'}
 };
 const actions={};
 for(const [id,[room,label,title,hint,move,shape,noteTitle,note,mark,[u,v]]] of Object.entries(clues)){
  const lock=locks[id],physicalNote={id:id+'_entry',title:noteTitle,text:note};
  (actions[room]||=[]).push({id,label,kind:lock?'puzzle':'search',trace:true,once:true,u,v,physicalNote,
   ...(lock?{puzzle:{answer:lock.answer,fail:lock.fail}}:{})});
  clues[id]={id,room,label,title,hint,move,shape,mark,physicalNote,lock};
 }
 root.LingfoTraces={actions,clues,locks};
 if(typeof module==='object')module.exports=root.LingfoTraces;
})(typeof globalThis==='object'?globalThis:this);
