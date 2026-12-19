(function(root){
 'use strict';
 const full=new Set(['street']);
 const band=new Set(['gate','street_north','alley','shop_gate','shop','bridge','pier','grave']);
 const titles={gate:'入镇牌坊',street:'十字路口',street_north:'大街北口',alley:'暗墙小巷',doctor:'百草堂',lin:'林家门廊',lin_hall:'喜堂',lin_bedroom:'旧卧房',lin_altar:'林家祖龛',shop_gate:'纸扎铺外',shop:'纸扎铺前堂',shop_counter:'前柜',shop_aisle:'走纸隔间',shop_work:'工作台',shop_loft:'纸人阁楼',shop_shrine:'无面神龛',pier:'渡口',pier_booth:'售票亭',school:'古镇学校',school_class:'旧教室',school_archive:'档案房',house:'荒藤老宅',house_hall:'荒藤中堂',house_sutra:'符经暗室',house_study:'智净书案',bridge:'东石拱桥',grave:'乱葬岗',grave_lanterns:'无名碑林',grave_mortuary:'旧义庄',temple:'北坡山门',temple_censer:'香炉内院',temple_side:'罗汉偏殿',temple_well:'后院古井',hall:'大雄宝殿'};
 const mode=id=>full.has(id)?'street':band.has(id)?'band':'fixed';
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const wrap=(value)=>((value%360)+360)%360;
 const saveYaw=(id,value)=>mode(id)==='street'?wrap(value):mode(id)==='band'?clamp(value,90,270):180;
 // Direct image framing. Keep projection and painted background in the exact
 // same coordinate system; no longitude strip sampling outside the crossroads.
 function frame(id,w,h,iw,ih,zoom,yaw){
  const banded=mode(id)==='band';
  // Fit the artwork at native proportions. Ultra-wide screens still need a
  // small horizontal gutter to make the bounded look meaningful.
  // The 4K paper-shop interior retains its authored close framing so
  // the workbench exit and the foreground latch never compete for a click.
  const interior=id==='shop',xPad=interior?1.29:banded?1.14:1.06,yPad=interior?1.29:banded?1:1.06;
  const factor=zoom*Math.max(w*xPad/iw,h*yPad/ih),width=iw*factor,height=ih*factor;
  const x=(w-width)*.5-(banded?(saveYaw(id,yaw)-180)/90:0)*Math.max(0,(width-w)*.5);
  return {x,y:(h-height)*.5,width,height};
 }
 function local(room,allow,visited){
  return (room?.exits||[]).slice(0,4).map(e=>({to:e.to,key:String(e.key).toUpperCase(),label:titles[e.to]||e.to,open:!!allow(e.need),known:!!visited[e.to]}));
 }
 function firstStep(nodes,start,target,allow){
  if(start===target)return null;
  const seen=new Set([start]),q=[[start,null]];
  for(const [id,first] of q){
   for(const e of nodes[id]?.exits||[]){
    if(seen.has(e.to)||!allow(e.need))continue;
    const step=first||e;if(e.to===target)return step;
    seen.add(e.to);q.push([e.to,step]);
   }
  }
  return null;
 }
 const g=(title,room,nudge,detail)=>({title,room,nudge,detail});
 function goal(s){
  const f=s.flags||{},i=s.items||{},seen=s.seen||{};
  if(s.ending)return g('今夜的路已经走完',s.room,'可以从标题继续查看结局。','');
  if(f.gate_tied)return g('谁把我的名字系在门上？','gate',
   f.gate_back?'名孔磨得发亮，归孔却一次都没人用过。':'候车凳和石径都在红线外。旧车票、墙根各留了一条痕迹。',
   f.gate_back?'先从名孔挑起线圈，再把它穿回归孔。':'翻开凳上的湿票或提灯照墙。回到迎亲帖，从缺口揭开纸背。');
  if(!s.visited?.street&&s.room==='gate'&&!f.ledger_read)return g('进镇，找一处有人声的地方','street','先走过牌坊，去十字路口。','看场景里亮起的字签。按 W，或直接点它。');
  if(!f.ledger_read&&!i.item_wish_ledger_page)return g('弄清纸人要替谁还愿','alley','沿大街找那条有烟痕的暗巷。','在小巷拿油灯照旧砖。先看墙面，不必猜机关顺序。');
  if(!i.item_cracked_tablet){
   if(!seen.lin_floor)return g('查林家祖龛的旧规','lin_hall','去林家喜堂，看看供席下压着什么。','喜堂和铜镜卧房各留了一部分记号。');
   if(!seen.lin_mirror)return g('查林家祖龛的旧规','lin_bedroom','喜堂的话还没说完，去看看铜镜。','把两处记号记进手记，再去祖龛核对。');
   return g('让祖龛的牌位归位','lin_altar','去祖龛对照先前找到的记号。','按 V 开灵视，才看得见底座的暗记；按 J 翻找到的线索。');
  }
  if(!f.shop_done){
   if(f.paper_lock_open)return g('打开纸扎铺的神龛暗屉','shop_shrine','暗屉已松，可以亲手拉开。','打开只是第一步，还要点里面的东西收取。');
   if(!f.paper_truth)return g('找出纸扎铺里有呼吸的纸人','shop_loft','从隔间或工作台上纸人阁楼。','开灵视留意纸衣；如果想找另一条解法，跟掌柜谈谈。');
   return i.item_needle?g('解开纸人的名契','shop_loft','朱砂针能挑断纸人的名契。','也可以退回工作台，用夹巷名册核对红线。'):g('解开纸人的名契','shop_work','回红线工作台，比对你在暗巷找到的名册。','手记里能重看名册；在铺中仍可回去找孙掌柜。');
  }
  if(!f.house_gate_open)return g('从学校后门进入老宅','school','拿铁钥去学校北墙。','若不走铁钥路线，也可以和沈先生谈值夜签。');
  if(!f.sutra_mended)return g('查清老宅留下的残经','house_sutra','从荒藤中堂进符经暗室。','先观察纸片旁的破口旧痕。');
  if(!f.study_open)return g('打开智净书案的四字匣','house_study','刚修好的残经能帮你认出匣子要的字。','原文和后来覆写的金字不是一回事。');
  if(!f.seal_1)return g('解除第一道血封','house_study','书案下还有一道纸封。','查看破封图再动手；法尺也可派上用场。');
  if(!i.item_soul_bell&&!f.seal_2){
   if(!f.mortuary_open&&!s.visited?.bridge)return g('找到义庄的进路','bridge','去东石拱桥，过桥前可以先听听红衣新娘。','也能在乱葬岗查无名碑林的白灯；两条途径都通向义庄。');
   if(!f.mortuary_open&&i.item_bride_thread)return g('把红衣新娘的线索带到义庄','grave','过桥去乱葬岗，试试新娘给你的红绳。','也可以查碑林白灯，不必用掉这条线索。');
   if(!f.mortuary_open)return g('找到义庄的进路','grave_lanterns','过桥去找无名碑林的白灯。','也可以回东石拱桥问红衣新娘，看看有没有别的进路。');
   return g('在旧义庄找到镇魂铜铃','grave_mortuary','去义庄细听三口棺里的回音。','留意棺边能够对照的铁片，不用盲猜。');
  }
  if(!f.moon_open)return g('打开古刹通往后院的月洞门','temple_censer','带着残香找内院香炉。','火点起后，按 V 看烟经过什么地方。');
  if(!f.seal_2)return g('解除后院古井的血封','temple_well','穿月洞门到井边，带上黄符与镇魂铃。','可重看破封图和井沿刻记。');
  if(!f.hall_threads)return g('查清正殿里的第一重回声','hall','从山门持佛钥进正殿。','灵视下，先以牌位照佛龛，再查三处影子。');
  if(!f.hall_double)return g('从纸替身上解下红线','hall','回到正殿的纸替面前。','注意地面是真倒影还是纸上的红线。');
  if(!f.debate_2)return g('听清佛龛里的人想留下谁','hall','回到佛龛前，继续与它交谈。','你可以先离开，看看还有没有遗漏的人和故事。');
  return g('决定要怎样走出这场梦','hall','准备好再回佛龛，作最后的选择。','可先翻手记，或回镇上补查你仍在意的事。');
 }
 root.LingfoTownGuide={titles,mode,frame,saveYaw,local,firstStep,goal};
 if(typeof module==='object')module.exports=root.LingfoTownGuide;
})(typeof globalThis==='object'?globalThis:this);
