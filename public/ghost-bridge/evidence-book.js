(function(root){
 'use strict';
 const e=(id,title,room,art,stamp,text)=>({id,title,room,art,stamp,text});
 const rows=[
  {id:'altar',name:'林家祖龛 · 四碗的先后',where:'lin_altar',action:'lin_tablet',papers:[
   e('lin_floor','喜堂供席下的木牌','lin_hall','close-early.webp','雨先濕瓦','木牌写着：“雨先湿瓦，灯方可点，友归之后方安。”'),
   e('lin_mirror','铜镜里的四只香碗','lin_bedroom','lin-mirror.webp','燈貼白蠟','雨居最早，灯贴第二道白蜡，友和安排在后。安的香碗已经熄透。')
  ]},
  {id:'red-thread',name:'纸扎神龛 · 找出五个真印',where:'shop_work',action:'paper_thread',papers:[
   e('alley_ledger','夹巷暗墙上的名册','alley','alley.webp','五枚舊印','名册上记着五个印：乾、离、震、坎、坤。'),
   e('shop_note','工作台的五印孔','shop_work','close-cabinet.webp','由內向外','五孔要由内向外照名册核对；孔边还刻着两个假印。')
  ]},
  {id:'study',name:'智净书案 · 铜轮四字',where:'house_study',action:'study_unlock',papers:[
   e('sutra_mend','修补后的四张残片','house_sutra','close-late.webp','殘經朱批','残经讲的是不要把人困在雾里。匣中要认的是改过的那句。'),
   e('sutra_margin','经角上的朱批','house_sutra','close-late.webp','首句四字','朱批：“极乐在心，非困人在雾。”暗格要的是开头四个字。')
  ]},
  {id:'moon',name:'古刹月洞门 · 烟纹的次序',where:'temple_censer',action:'moon_open',papers:[
   e('side_map','偏殿里的破封图角','temple_side','temple.webp','灰　燈　結','图角写着：灰是归，灯藏照，结松才可放。'),
   e('censer_marks','香炉残烟的走向','temple_censer','temple.webp','煙往何方','第一道烟回向屋檐，第二道照着炉脚，最后一缕穿过洞门，不打结。')
  ]},
  {id:'first-seal',name:'智净书案 · 第一道血封',where:'house_study',action:'seal_one',papers:[
   e('study_confession','智净的忏悔手记','house_study','close-late.webp','收走來去','智净写下它将活人的来去一同收走。封法不能让人继续留在这里。'),
   e('study_map','书案里的破封图','house_study','close-late.webp','照見　不據','要先照见原心，不占有，归还原先坐在那里的人，不把退路封死。')
  ]},
  {id:'well-seal',name:'后院古井 · 第二道血封',where:'temple_well',action:'seal_two',papers:[
   e('study_map','书案里的破封图','house_study','close-late.webp','先符　後鈴','图上圈住两字：符在铃前，把回声送往井底。'),
   e('well_rules','古井井沿的朱印','temple_well','close-well.webp','井繩勿纏腕','灯下看见井绳在最后放下；不要缠在自己腕上。')
  ]},
  {id:'hall-anchor',name:'大雄宝殿 · 三处回声',where:'hall',action:'hall_holdfast',papers:[
   e('hall_cushion_note','蒲团下油纸包的朱批','hall','hall.webp','符入於門','油纸包的墨沿门槛、柱根、蒲团三处压痕往里渗。'),
   e('hall_anchor_clue','三道被缝住的投影','hall','hall-veil.webp','灰　水　金','门槛是进来的影，柱根撑住影，没落地的金色还跪在空蒲团上。')
  ]},
  {id:'shadow',name:'纸扎铺 · 灯影补字',where:'shop_work',physical:'paper_touch_work_lock',answer:['照'],options:['照','昭','召','炤','暗','明'],papers:[
   e('paper_touch_aisle_effigy_note','红衣纸人的投影','shop_aisle','close-cabinet.webp','召　灬','影纸上是右上方的「召」和下面的四点；左上是缺的。'),
   e('paper_touch_work_rubbing_note','案角的残拓','shop_work','close-cabinet.webp','日　□','拓纸左上的「日」还在，其余已经被人挖掉。')
  ]},
  {id:'press',name:'纸样压匣 · 针孔与铜钉',where:'shop_work',physical:'trace_pattern',answer:['二','五'],options:['一','二','三','四','五','六'],papers:[
   e('trace_hem_entry','喜布内侧的针孔','lin_hall','close-early.webp','貳　針孔','先数喜布针孔，再数供盘铜钉。喜布内是两个针孔。'),
   e('trace_dish_entry','裂盘背后的铜钉','lin_altar','lin-altar.webp','伍　銅釘','盘底嵌着五个钉头，其中一个摸着很温。')
  ]},
  {id:'mail',name:'渡口铁柜 · 三处活字',where:'pier_booth',physical:'trace_mail',answer:['归','渡','安'],options:['家','归','渡','安','空','雨'],papers:[
   e('trace_slate_entry','校铃小字板的背面','school_class','school.webp','校鈴　歸','照校铃、门闩、家书的次序。校铃是归，正面的家字不算。'),
   e('trace_slip_entry','未送出的家书','school_archive','close-late.webp','門閂　渡　家書　安','门闩记渡，家书末尾记安。')
  ]},
  {id:'coffin',name:'义庄小匣 · 钟、衣、碑',where:'grave_mortuary',physical:'trace_offering',answer:['三','一','四'],options:['一','二','三','四','五','六'],papers:[
   e('trace_clapper_entry','沉钟下的短痕','temple_side','temple.webp','鐘　叁','先数钟里的短痕，再数寿衣的结，最后数碑脚的钉。钟下三道。'),
   e('trace_shroud_entry','寿衣束结','grave_mortuary','close-coffin.webp','衣　壹','侧棺的寿衣只打了一个死结。'),
   e('trace_plaque_entry','石碑脚的旧钉','grave_lanterns','grave.webp','碑　肆','碑衣不见，留下四枚钉。')
  ]},
  {id:'sidecase',name:'书案侧匣 · 水火土',where:'house_study',physical:'trace_case',answer:['雨','燈','塵'],options:['夢','雨','燈','骨','塵','金'],papers:[
   e('trace_rubbing_entry','金字下面的旧墙拓','house_sutra','close-late.webp','水 雨　火 燈','按水、火、土的顺序。水取雨，火取燈。'),
   e('trace_ink_entry','砚台下的朱字','house_hall','house.webp','土　塵','砚底写着土取塵。')
  ]}
 ];
 const cases=Object.fromEntries(rows.map(c=>[c.id,c]));
 function tokens(c,data){
  if(!c)return null;
  if(c.answer)return {answer:c.answer,options:c.options.map(x=>({id:x,label:x}))};
  const a=data.nodes[c.where]?.actions?.find(a=>a.id===c.action);
  const p=a?.puzzle;return p&&{answer:p.answer,options:p.options.map(o=>typeof o==='string'?{id:o,label:o}:o)};
 }
 function found(c,s){return c.papers.filter(p=>s.seen[p.id])}
 function verify(c,s,data,values){
  if(!c||found(c,s).length<c.papers.length)return 'incomplete';
  const t=tokens(c,data);if(!t?.answer||!Array.isArray(values)||values.length!==t.answer.length||!t.answer.every((x,i)=>String(x)===String(values[i])))return 'incorrect';
  return 'correct';
 }
 function conclusion(c,data){const t=tokens(c,data);return t.answer.map(x=>t.options.find(o=>String(o.id)===String(x))?.label||x).join(' → ')}
 const districts={lin:'林家老宅一带',shop:'纸扎街一带',school:'学堂一带',house:'镇北旧宅一带',temple:'北坡古刹一带',hall:'北坡古刹一带',grave:'东岸一带',pier:'沿河渡口一带',alley:'镇里的小巷'};
 function searchAreas(c,s,data){
  const areas=new Map();
  for(const p of c.papers){
   if(s.seen[p.id])continue;
   const seen=!!s.visited?.[p.room]||p.room===s.room;
   const region=districts[p.room.split('_')[0]]||'尚未走到的地方';
   const title=seen?(data.nodes[p.room]?.title||region):region;
   const key=seen?p.room:region;
   if(!areas.has(key))areas.set(key,{title,room:seen?p.room:null,count:0});
   areas.get(key).count+=1;
  }
  // This is a list of places, never the order in which the puzzle uses them.
  return [...areas.values()].sort((a,b)=>a.title.localeCompare(b.title,'zh-CN'));
 }
 function device(c,data){
  const room=data.nodes[c.where],a=room?.actions?.find(a=>a.id===(c.action||c.physical));
  return {room:c.where,place:room?.title||'现场',label:a?.label||'机关'};
 }
 root.LingfoEvidence={rows,cases,tokens,found,verify,conclusion,searchAreas,device};
})(typeof globalThis==='object'?globalThis:this);
