(() => {
 'use strict';
 const win = window;
 win.LingfoActs ||= [];
 const ex = (key,to,label,need,blocked) => ({key,to,label,...(need?{need,blocked}:{})});
 const op = (id,label) => ({id,label});
 const read = (id,label,text,extra = {}) => ({id,label,kind:'read',text,...extra});
 const use = (id,label,text,extra = {}) => ({id,label,kind:'use',text,...extra});
 const talk = (id,label,portrait,text,choices,extra = {}) => ({id,label,kind:'talk',portrait,text,choices,...extra});
 const choice = (label,text,effect,once,need) => ({label,text,effect,...(once?{once}:{}),...(need?{need}:{})});
 const solve = (id,label,text,options,answer,effect,extra = {}) => ({id,label,kind:'puzzle',text,once:true,effect,...extra,puzzle:{mode:extra.mode||'sequence',options,answer,fail:extra.fail||'机关轻颤，重新归位。答案藏在已见过的旧物里，你仍可离开核对。'}});
 const memory = (id,label,text,art) => read('memory_'+id,label,text,{art,once:true,effect:{memory:{id,title:label,text},notice:'已记入《灵佛烟火志》。'}});
 const flat = (id,title,desc,art,exits,actions) => ({id,title,desc,art,flat:true,exits,actions});
 const ART='close-early.webp', BENCH='close-cabinet.webp', MIRROR='lin-mirror.webp', ALTAR='lin-altar.webp', CABINET='shop-cabinet-lid.webp';
 const shopDepth=['act:2','item:item_cracked_tablet'];
 const shopDoor='门闩认林家祖龛的旧印。先找到巷里的名册，再沿河往林宅查牌位。';
 const ITEMS={
  item_oil_lamp:'老式黄铜油灯',item_copper:'民国铜钱',item_paper_money:'往生冥纸',item_tea:'陈年粗茶',
  item_lamp_oil:'松脂灯油', item_healing_powder:'止血散',item_herbal_soup:'安神驱邪汤',
  item_needle:'朱砂穿线针',item_watch_pass:'巡夜放行牌',item_wish_ledger_page:'镇民许愿名册残页',
  item_cracked_tablet:'裂纹牌位',item_rusty_iron_key:'生锈铁钥匙',item_cinnabar_talisman:'朱砂黄符',
  item_bronze_ruler:'残缺青铜法尺',item_cat_bell:'黑猫引灵铃',item_boat_letter:'未寄出的家书',
  item_ferry_stub:'旧船票',item_red_thread:'未断的红线',
  item_music_box:'檐雨八音盒',item_post_key:'梅花铜钥'
 };
 const nodes=[
  {id:'gate',title:'入镇牌坊',desc:'末班车没有开走的声音。手机定格在 00:00，回头只剩雾。',art:'gate.webp',exits:[
   ex('w','street','提灯入镇',['!flag:gate_tied'],'红线绷在横闩上，正中吊着一张迎亲帖。'),ex('d','alley','绕看牌坊旁的夹巷',['!flag:gate_tied'],'同一根红线绕过石柱，连夹巷也封住了。')
  ],actions:[
   {id:'gate_latch',kind:'search',label:'横闩上的迎亲帖',arrival:'latch',need:['flag:gate_tied'],u:.5,v:.545},
   {id:'gate_stop',kind:'search',label:'候车凳',arrival:'stop',need:['flag:gate_tied'],u:.433,v:.61},
   {id:'gate_path',kind:'search',label:'石径',arrival:'path',need:['flag:gate_tied'],u:.57,v:.65},
   {id:'gate_keeper',kind:'search',label:'守票的程婶',arrival:'keeper',need:[['flag:gate_tied','flag:gate_unbound']],u:.563,v:.478},
   talk('prologue','回想末班车','lin','失业那天，林小盏把工牌反扣在桌上。今晚短视频里的古镇却像认得她：镜头里偏偏缺了一个提灯的人。玄猫尾巴骤然绷直，爪尖扣进她的外套。',[
    choice('把玄猫抱紧，先查清来路','“不是非求谁给我一条路。” 玄猫在她腕上蹭了一下。',{trust:1,give:['item_oil_lamp'],flags:['vow_help'],notice:'黄铜油灯已在行囊。'},'prologue_choice'),
    choice('记住视频里的许愿话','她没有照念，只把那句“从此不用愁”记进手记。心底竟有一瞬觉得轻松。',{yang:4,give:['item_oil_lamp'],flags:['vow_price'],notice:'黄铜油灯已在行囊。'},'prologue_choice')
   ]),
   read('rain_music','拾起檐下的八音盒','雨水一滴一滴敲在木盒上。盒底刻着一枚梅花，与十字路口的寄存柜锁眼一样。\n打开行囊（6），向下翻到任务物件，查看檐雨八音盒。',{once:true,effect:{give:['item_music_box'],flags:['rain_music_found'],notice:'收好八音盒。按 6，向下翻到任务物件破解。'}}),
   read('ticket','翻开手机与末班车票','零点。没有信号，也没有未接来电。车票背面夹着一枚旧铜钱，比刚才找回来的硬币多一层霉绿。',{art:ART,once:true,effect:{give:['item_copper'],notice:'拾到民国铜钱。'}}),
   read('sign','掀开失灵的打卡牌','灯箱熄了，玻璃仍亮着一句广告。玄猫盯着的却是背后的朱字：“入此坊者，只记生辰，不计归期。”',{art:ART,need:['vision'],hint:'让玄猫看看灯箱背后。'}),
   memory('01','民国廿一年修路功德残碑','二十七户终于凑齐修路钱。最末一笔只有三文，挑夫赵二。刻字的人没有把他挤进角落。碑脚还剩半句：“愿往来旅人夜行不迷。”'),
   read('gate_fog','看看来时的山路','湿泥上只有一人一猫的脚印，朝镇里来。你站在原地想了片刻，才发现末班车从未留下轮印。雾里没有可走的路。'),
   read('gate_cats_shadow','细看檐下玄猫的影子','抬头时，牌坊梁上的猫影比脚边那只先收了爪。油灯一晃，子时两字从猫影背后褪了色。',{need:['vision'],hint:'玄猫在望梁上。开灵视便知它在看什么。'})
  ]},
  {id:'street',title:'十字路口',desc:'面汤不冒热气；锣响过，大街上的雨仍停在同一拍。',art:'street.webp',exits:[
   ex('w','street_north','直走：大街北口'),ex('a','shop_gate','向左：纸扎铺门外'),ex('d','bridge','向右：东石拱桥'),ex('s','gate','掉头：入镇牌坊')
  ],actions:[
   read('rain_locker','查看梅花寄存柜','铜钥在锁里转了半圈。一封信从柜缝里滑到脚边。\n“小盏，我替你留了回程的车钱。灯灭了也别慌，记着家门前那三声雨。”\n信纸下压着一份止血散。',{need:[['item:item_post_key','flag:rain_music_open']],hint:'锁孔是梅花形的。回入镇牌坊找檐下的八音盒，在行囊里破解。',once:true,effect:{give:['item_healing_powder'],flags:['rain_locker_open'],notice:'寄存柜已打开。取出止血散，信的内容记入手记。'}}),
   talk('zhao','与赵师傅交谈','zhao','他替她把长凳拖出来，凳面早已被第二个人坐热。“年轻人总该吃碗热的。先吃，账以后再说。”他抬头却问门口：“小梁，今天还去看电灯吗？”',[
    choice('替他擦净赊账板，不留下学生姓名','赵师傅忽然不笑了，用围裙擦过眼睛，只把下一碗面的铜钱压进她手里。“别叫他回来还。雾起前，他是有地方可去的。”',{give:['item_tea'],trust:2,flags:['vow_help','zhao_debt_erased'],notice:'得到粗茶；记下赵师傅不愿声张的恩情。'},'zhao_choice'),
    choice('替他照价记账，换一壶灯油','他把她的名字写进账本，手抖了一下。“有了价，总比欠着强。”灯油里浮着一行她没有写过的名字。',{give:['item_lamp_oil'],yang:-7,flags:['vow_price','zhao_debt_recorded'],notice:'得到灯油，但赊账板记下了你的名字。'},'zhao_choice')
   ]),
   talk('geng','拦住巡夜老耿','geng','老人敲过铜锣，另一头无人接更。他没有看她，先把四下街口数了一遍：“夜里湿，砖上的字得斜提灯。直照只会把字照没。”',[
    choice('帮他报一遍更，让他放下锣','他让开一步，把放行牌倒扣塞给她。“老师信这个，不信陌生人说的一口好话。”',{give:['item_watch_pass'],trust:1,flags:['vow_help','geng_rest'],notice:'巡夜放行牌可用来和学校守门人交涉。'},'geng_choice'),
    choice('要一点松脂灯油，自己找路','“拿去。遇见提灯的人，千万别跟他借后半夜。”',{give:['item_lamp_oil'],notice:'得到一小壶灯油，未承诺替他接更。'},'geng_choice')
   ]),
   memory('02','赵师傅的赊账粉笔板','赊账栏六碗阳春面都划掉了，粉笔下有一道年久的深印：“娃还长身体。考上省城再说。”'),
   read('postbox','拨开民国邮筒的投口','绿色的漆只剩半边。邮差收件日留在民国廿四年冬，没有写他是否回来过。投口缠了一条未断的红线。',{art:ART,once:true,effect:{give:['item_red_thread']}}),
   read('vending','看看不亮的自动贩卖机','玻璃里的街道人声鼎沸，外面的街却空着。最底一格摆着一张旧冥纸，折过三折，像有人特地留在出货口。',{art:ART,once:true,effect:{give:['item_paper_money']}}),
   talk('street_trade','到杂货小摊换补给','zhao','摊上不开价，只放着两个圆碟：一个压铜钱，一个压旧冥纸。木牌写着“钱不问来路，人多问一声”。',[
    choice('付铜钱换粗茶','老摊主往纸袋里多捏了一点茶叶。',{take:['item_copper'],give:['item_tea'],notice:'买到粗茶。'},'buy_tea',['item:item_copper']),
    choice('付冥纸换灯油','油嘴落下最后一滴，像锣声落尽。',{take:['item_paper_money'],give:['item_lamp_oil'],notice:'买到灯油。'},'buy_oil',['item:item_paper_money'])
   ]),
   read('apothecary_tip','百草堂门上的小牌','赠药从后窗递进去，铜钱在前柜收。两道门都朝着街，没有锁。')
  ]},
  {id:'street_north',title:'大街北口',desc:'沿青石继续向北，山门檐角从雨幕上方露出来。左边青石墙是学堂，靠右的夹巷没点灯。',art:'street-north.webp',exits:[
   ex('w','temple','继续上山：古寺山门'),ex('a','school','沿左侧砖墙：古镇学校'),ex('d','alley','沿右侧夹道：暗墙小巷'),ex('s','street','转身回十字路口')
  ],actions:[
   read('north_tablets','擦过布告栏的湿告示','最下那张只剩“放学不收香钱”几个字。纸的另一面印着游人拍照用的红色脚印；竟和旧字同一张纸。'),
   read('north_bell','倾听北坡的钟','声音是从山下往上走的。前半声像雨，后半声才像有人在齐声叫你进门。')
  ]},
  {id:'alley',title:'暗墙小巷',desc:'窄巷只有一块砖是干的，灯离得太正反而照不清。',art:'alley.webp',exits:[
   ex('w','street_north','回大街北口'),ex('s','gate','绕回入镇牌坊'),ex('d','doctor','到百草堂后窗'),ex('a','street','横穿巷口回十字路口')
  ],actions:[
   read('alley_smoke','看墙上的旧灯烟','最左一块砖有陈灰，正中只有湿痕，右侧快被青苔盖住。玄猫蹭了蹭左边的墙根，又盯着右边那片青苔。',{art:'steps-wall.webp'}),
   solve('alley_lamp','拖动黄铜油灯照墙','墙上嵌着半张纸，边角印着熟悉的月牙。从左往右拖灯，看看是哪家的印。',[op('left','左侧烟痕'),op('center','墙心湿砖'),op('right','右边青苔')],['left','center','right'],{give:['item_wish_ledger_page'],act:2,flags:['ledger_read'],notice:'「代受」……原来林家一整列都刻在这下面。右边青苔里还夹着一张残页。'},{mode:'lamp',art:'steps-wall.webp',fail:'没能照出完整的三枚阴刻；先从左侧烟痕，平稳移到右边。'}),
   read('alley_ledger','翻看名册残页','五个旧印从纸角绕了一圈：“乾（天）→ 离（火）→ 震（雷）→ 坎（水）→ 坤（地）”。「代受」下面，一行一行，都是林氏。最新一行只缺生辰。纸角沾了香灰，背面压着四个反字——林家祖龛。',{need:['item:item_wish_ledger_page'],art:ART})
  ]},
  flat('doctor','百草堂 · 后窗药柜','窗外的雷光照亮一排磨得发亮的铜环。','close-early.webp',[
   ex('a','alley','回夹巷'),ex('s','street','回主要大街')
  ],[
   talk('doctor_talk','与孙大夫交谈','doctor','他把旧药单朝里折，不让人看见盖在姓名上的“未收诊金”。“别叫我去庙里求药，当年的药是给人吃的，不是替人许愿的。”',[
    choice('请他教一方，自己称药','他把秤砣放回你手心：“生姜暖里，甘草调和，茯苓安神。先暖后和再定魂。”',{flags:['herbal_lesson','vow_help'],trust:1,notice:'孙大夫教了赠药旧方。'},'doctor_choice'),
    choice('领应急止血散，先不打听','“拿着。人夜里不舒服，就先坐会儿，别忙着求什么一辈子。”',{give:['item_healing_powder'],flags:['doctor_aid'],notice:'得到止血散。仍可在旧药方上自行辨方。'},'doctor_choice')
   ]),
   memory('03','孙大夫的赠药旧方笺','“西巷寡妇风寒，附姜糖二两，莫提钱字。”药方右脚另一行小楷：“先暖里用姜，次调和以草，末安神取苓。”'),
   solve('herbs','拉开药屉配伍称药','按旧方给三味药分先后。方旁写着“先暖里、次调和、末安神”，还有两个看似相近的药名。',[op('ginseng','人参'),op('poria','茯苓'),op('ginger','生姜'),op('licorice','甘草'),op('lotus','莲心')],['ginger','licorice','poria'],{give:['item_herbal_soup','item_bronze_ruler'],flags:['herbal_done'],notice:'获得安神驱邪汤、残缺青铜法尺。法尺可为旧铁门或镇雾提供备用手段。'},{art:ART})
  ]),
  {id:'lin',title:'林家老宅 · 门廊',desc:'一对石狮叼着褪色的红纸。门口的铜铃先响，玄猫才碰到它。',art:'lin.webp',exits:[
   ex('a','shop_gate','沿河回纸扎街'),ex('d','pier','沿河到渡口'),ex('w','lin_hall','推开林家大门',['act:2',['!flag:gate_unbound','flag:ledger_read','item:item_wish_ledger_page','act:3']],'宅门扣着一枚没有生辰的木牌；先去夹巷确认镇民名册。')
  ],actions:[
   memory('04','未缝完的红布虎头鞋','鞋底还穿着针，压着一张米纸：“不求大富大贵，只求阿宝今年冬天不咳了。”路过的人把鞋放在门外，像怕它被愿簿认领。'),
   read('stone_lions','摸一摸石狮缺口','林小盏记得小时候躲在狮座后面数灯笼。可这对狮子嘴里衔的石珠，怎么会同时照出她的影子？',{art:ART})
  ]},
  flat('lin_hall','林家 · 红白喜堂','喜幛还没揭，孝布已盖住半扇门。','close-early.webp',[
   ex('s','lin','退出院门'),ex('a','lin_bedroom','看旧卧房'),ex('w','lin_altar','到祖先供桌')
  ],[
   read('lin_floor','掀开喜堂供席','供席下一张木牌样稿，写着“雨先湿瓦，灯方可点，友归之后方安”。下方原有四个生辰，已经被同一种笔迹划去。',{art:ART,once:true,effect:{flags:['lin_order_seen']}}),
   read('lin_chair','看两把空椅','一把椅正对门，另一把正对镜。喜堂旧规矩是等新郎先坐，这场喜事却好像在等镜子里的人先出声。',{art:ART})
  ]),
  flat('lin_bedroom','林家 · 铜镜卧房','衣柜半开，镜中那扇窗却从没贴过喜字。',MIRROR,[
   ex('d','lin_hall','回到喜堂'),ex('w','lin_altar','沿屏风到供桌')
  ],[
   read('lin_mirror','拨正旧铜镜','铜镜上映出四只香碗，雨居最早，灯的底座贴着第二道白蜡。余下两碗一刻“友”，一刻“安”；安的一只已经熄透。',{art:MIRROR,once:true,effect:{flags:['lin_mirror_seen']}}),
   read('lin_ribbon','打开柜屉里的红帕','红帕绣着“阿宝”。玄猫卧在红帕边，没有像平时一样去抓它。很久以前，也有人答应过不把孩子留在这里。',{art:MIRROR}),
   read('lin_bed_hidden','走近旧床，看看绣枕','枕下有一包止血散，床板背面留着另半段祖龛旧规。',{physical:'bed',once:true,u:.67,v:.60,effect:{give:['item_healing_powder'],notice:'止血散入手。'},physicalNote:{id:'lin_bed_words',title:'床板背面的字',text:'雨先湿瓦，灯方可点。字迹和喜堂供席下的木牌出自同一只手。'}})
  ]),
  flat('lin_altar','林家 · 祖先牌位供桌','四块枣木牌位有新挪动过的印子。',ALTAR,[
   ex('s','lin_hall','返回喜堂'),ex('a','lin_bedroom','返回旧卧房')
  ],[
   solve('lin_tablet','按祖龛旧规排四块牌位','灵视下每块底座都有一只小香碗。喜堂与铜镜各留了半条旧规，按碗依次归座。',[op('peace','安'),op('friend','友'),op('lamp','灯'),op('rain','雨')],['rain','lamp','friend','peace'],{give:['item_cracked_tablet'],flags:['lin_tablet_done'],notice:'得到裂纹牌位；背面有极浅的名字。'},{art:ALTAR,need:['vision'],hint:'开黑猫灵视，才能看见牌位底座的朱印。'}),
   read('lin_rub','从裂纹里拓出名字','玄猫拨开布灰，裂缝下面渐渐显出“林小盏”三个字。笔锋像她小时候见过的字，却不是家里任何人的手。',{art:ALTAR,need:['item:item_cracked_tablet','vision'],once:true,effect:{flags:['lin_name_seen']}})
  ]),
  {id:'shop_gate',title:'纸扎铺门外',desc:'门里灯光照住一只纸手，另一只搭在门槛上。沿墙可以绕行去林宅，不必进铺。',art:'shop-gate.webp',exits:[
   ex('w','shop','跨过门槛进纸扎铺'),ex('a','lin','沿水到林家老宅'),ex('d','bridge','绕回东石拱桥'),ex('s','street','回十字路口')
  ],actions:[
   read('shop_threshold','查看门槛上的纸脚印','一串脚印朝里，另一串朝外。朝外那串在青砖上走了三步才渐渐变真，雨打上去竟也不洇。'),
   read('shop_white_lantern','抬头看檐下的旧纸灯','灯里的红线已经断了。黄烟没有往外散，反倒一寸寸往店里退，和檐下的风正好反着。'),
   read('shop_peep','隔门缝看站在灯下的纸人','你换了个角度，原先露出的右脸却不见了。像有人趁你迈开半步，把它转向另一个方向。',{need:['vision'],hint:'灵视里或许看得见门槛上的另一半。'})
  ]},
  {id:'shop',title:'陰德紙扎鋪 · 前堂',desc:'门缝里一股新糨糊味。纸扎脸排排朝门，最深处那尊朝着柜台。',art:'shop.webp',exits:[
   ex('a','shop_counter','靠近左边矮柜'),ex('d','shop_aisle','沿右侧纸架走'),ex('w','shop_work','拨门帘进后堂',shopDepth,shopDoor),ex('s','shop_gate','退回店外门槛')
  ],actions:[
   talk('paper_master','向孙掌柜打听迎亲','shop','他手里那页账本刚好挡住喉结。“一身纸替，替你还愿，也替你受苦。你要是拿不准该替哪一笔，问问阁楼里那位。记住，有呼吸的不一定是真身。”',[
    choice('替无主纸人割断红线，不把账写进林家名下','孙掌柜沉默半晌，把最细的朱砂针放到她掌心。“纸人听见名字才会转头。放心，这根针可以替你断它的结，别人不需要再付一次。”',{give:['item_needle'],trust:2,flags:['vow_help','paper_owner_help'],notice:'得到朱砂穿线针，可走断红线的备用解法。'},'paper_choice'),
    choice('以自己的名字作押，换开柜暗记','“我只收你的一划。”孙掌柜递来纸角。林小盏拎灯一照，纸上自己的名字已经写全。',{yang:-9,flags:['vow_price','paper_debt','paper_owner_price'],notice:'得到掌柜口诀：先压乾，再循火、雷、水、地；纸契留下名字。'},'paper_choice')
   ]),
   memory('05','孙掌柜的义扎账本','“零文、零文、仍是零文。”几件纸棉衣写着无名收件人。最后那匹引路纸马没有缰绳，他在纸边写了一句：“黄泉路冷，别冻着。”'),
   read('shop_slots','听柜台后的檐水','檐水一连落下三滴，第四滴响在屋里。孙掌柜往纸人脖子上搭了一件薄衣，领口随呼吸一张一翕。',{art:BENCH})
  ]},
  flat('shop_counter','紙扎鋪 · 前柜抽屉','朝外侧的小柜是给客人递东西的；抽屉只开到手掌宽。','close-early.webp',[
   ex('d','shop','回前堂中央'),ex('w','shop_work','沿柜后绕到工作台',shopDepth,shopDoor)
  ],[
   read('shop_counter_drawer','轻拉柜台零钱抽屉','一只已经擦亮的铜钱压着空白收条。谁在上面写名字，纸人就会到谁家门口。你把收条留在抽屉里。',{art:CABINET,ritual:'cabinet',physical:'counter',once:true,physicalNote:{id:'counter_receipt',title:'空白收条',text:'抬头没有名字，末尾写着：谁填名，纸人便送谁家。'},effect:{give:['item_copper'],notice:'从柜中找到一枚可换补给的旧铜钱。'}}),
   read('shop_counter_tools','查看卸下来的木衣架','木衣架腰侧打了红结，正中压着一颗只印了半个“替”字的纸纽。内侧的折痕常被人摸，外面却还干净。',{art:ART})
  ]),
  flat('shop_aisle','紙扎鋪 · 走纸隔间','架上每件纸衣背后都有一根黑竹撑，只有红衣下面留着一个空钩。','close-cabinet.webp',[
   ex('a','shop','绕回前堂中央'),ex('w','shop_loft','沿里侧木梯上阁楼',shopDepth,shopDoor),ex('d','shop_work','沿架侧到扎纸台',shopDepth,shopDoor)
  ],[
   read('shop_aisle_fold','翻开红衣尺样','两条袖子标着一样的数，肩线却向同一侧错开。照这样扎出来，只有朝店门一个方向看才像活人。',{art:BENCH}),
   read('shop_aisle_foot','辨认架下的脚印','黑蜡脚印溶到一半，鞋尖整整齐齐朝楼梯；每一个脚印旁，又多了一枚纸脚底留下的空灰。',{need:['vision'],art:BENCH})
  ]),
  flat('shop_work','紙扎鋪 · 红线工作台','五孔缠着新旧两种线，剪错会一起绞紧。','close-cabinet.webp',[
   ex('s','shop','退回门帘外'),ex('a','shop_loft','从左边木梯登阁楼'),ex('w','shop_shrine','穿前方隔板到神龛'),ex('d','shop_aisle','沿架侧回走纸隔间')
  ],[
   read('shop_note','比对名册上的五个旧印','名册纸角由内向外绕着乾、离、震、坎、坤。工作台的孔旁还刻着两个假印，若误牵，整根线要重新起。',{art:BENCH,need:['item:item_wish_ledger_page']}),
   solve('paper_thread','牵引五处红线并盖朱砂印','先在阁楼辨出那尊真正在呼吸的纸人，再依名册的符印走线。最后一个印落下时，柜后的纸契就会松开。',[op('earth','坤 · 地'),op('mount','艮 · 山'),op('water','坎 · 水'),op('sky','乾 · 天'),op('lake','兑 · 泽'),op('thunder','震 · 雷'),op('fire','离 · 火')],['sky','fire','thunder','water','earth'],{flags:['paper_lock_open','paper_ritual'],notice:'红线松开。去神龛下打开暗屉。'},{art:BENCH,need:['flag:paper_truth','item:item_wish_ledger_page'],hint:'先到阁楼开灵视辨伪，再读小巷名册上的红线阵序。'})
  ]),
  flat('shop_loft','紙扎鋪 · 等身纸人阁楼','最冷的那尊纸人，嘴边却先起了水气。','close-cabinet.webp',[
   ex('s','shop_work','下木梯回工作台'),ex('a','shop_aisle','从侧梯回走纸隔间'),ex('d','shop_shrine','沿右侧里梯去神龛')
  ],[
   solve('shop_identify','在三尊纸人中辨出活息','玄猫避开中央红衣纸人的脚。积尘显示两旁纸人的胸口没有抬起过；中间纸人虽不在地上留下影子，领口却随气息微动。',[op('left','左 · 白衣抱灯'),op('center','中 · 红衣领口'),op('right','右 · 童子托盘')],['center'],{flags:['paper_truth'],notice:'识破纸替：掌柜只是一层纸，阁楼红衣却在吐息。'},{mode:'select',art:BENCH,need:['vision'],hint:'关掉表面的灯色，开灵视观察纸衣有没有呼吸。'}),
   use('paper_needle','用朱砂针挑断名契','你没有刺进那尊纸人的身子，只把它颈边缠住“代受”二字的死结挑开。楼下神龛传来抽屉滑响。',{art:BENCH,need:['item:item_needle','flag:paper_truth'],hint:'此法要认出活纸人，也需要掌柜给你的穿线针。',once:true,effect:{flags:['paper_lock_open','paper_mercy'],notice:'断名契代替了五印阵，暗屉已松。'}})
  ]),
  flat('shop_shrine','紙扎鋪 · 无面神龛','黑木柜最细一道缝，夹着一条没有剪断的牵线。',CABINET,[
   ex('s','shop_work','回工作台'),ex('a','shop_loft','回阁楼')
  ],[
   use('shop_drawer','拉开神龛下的木暗屉','铁钥碰在雕花木沿上，发出从学堂传来的铃声。朱砂黄符底下还有一张薄纸，写着“放学后，后铁门见”。',{art:CABINET,ritual:'cabinet',physical:'shrine',physicalNote:{id:'shrine_drawer_words',title:'抽屉后壁的字',text:'放学后，后铁门见。红褐笔画渗进木头，旁边另画着一枚缺口铁钥。'},need:['flag:paper_lock_open'],hint:'用五印阵开暗屉，或找掌柜借到朱砂针并割断名契。',once:true,effect:{give:['item_rusty_iron_key','item_cinnabar_talisman'],act:3,flags:['shop_done'],notice:'铁钥、黄符入手。第三幕：校园残响。'}}),
   read('shrine_incense','看神龛上熄了的香','无面像下面的第一柱香没有点过。谁把愿写在上面，谁的名字就会最先见到火。',{art:CABINET})
  ]),
  {id:'pier',title:'青雾渡口',desc:'乌篷船绳打了三个结。船夫抬头，不问你要去哪，只问你等谁。',art:'pier.webp',exits:[
   ex('a','lin','沿水回林宅'),ex('s','shop_gate','沿水回纸扎街'),ex('w','pier_booth','查看旧售票亭')
  ],actions:[
   talk('boatman','与老蒋交谈','jiang','老蒋把竹篙下到水里，回手时篙梢还是干的。“你别问出路。雾没退之前，没人能靠岸。”他把一个留了很久的空位朝对岸挪了挪。',[
    choice('答应把家书送到该去的地方','他把半张盖坏的船票递来。“日期不是走错了，是我一直没敢去。”',{give:['item_ferry_stub'],flags:['vow_help','jiang_trust'],trust:2,notice:'得到旧船票，可用它加快对日期的查证。'},'jiang_choice'),
    choice('问能不能拿渡钱，买一条不回头的路','“我年轻的时候也这么想。后来才晓得，不想回头和不能回头差得远。”他给出一张冥纸，但没给她船票。',{give:['item_paper_money'],yang:-4,flags:['vow_price','jiang_fare'],notice:'得到往生冥纸；仍可查阅售票亭留存底联。'},'jiang_choice')
   ]),
   memory('08','船夫老蒋未寄出的家书','民国廿四年冬，写给柳溪对岸的阿翠：“再攒两趟船钱就娶你进门。咱俩既然早就许了平平安安，这回上岸先见一次面，再去还愿。”'),
   use('pier_letter_item','收起石凳下的家书','旧字发潮还能读出“廿四年冬”。纸背画着一盏荷花灯，灯角向对岸翘。',{art:ART,once:true,effect:{give:['item_boat_letter']}})
  ]},
  flat('pier_booth','青雾渡口 · 旧售票亭','玻璃蒙尘，倒影中有人一直站在对岸。','close-early.webp',[
   ex('s','pier','回乌篷船边')
  ],[
   read('pier_ticket_copy','翻售票底联','册上记着废票两张，其中一张写“民国廿四年冬，柳溪”，背面有荷花形槽。老蒋一直把这一张压在最上面。',{art:ART,once:true,effect:{give:['item_ferry_stub']}}),
   solve('pier_lantern','补票、折家书、放河灯','看过家书再按实际日期补戳。铃铛会在最后一盏灯漂出船影之后响；先放空灯，只会把收不到的声音留在水上。',[op('wrong','戳 · 民国廿六年夏'),op('lotus','把家书折入荷花灯'),op('stamp','戳 · 民国廿四年冬'),op('water','将荷花灯推向对岸'),op('ash','焚烧家书')],['stamp','lotus','water'],{give:['item_cat_bell'],flags:['pier_letter_sent'],trust:1,notice:'河灯终于过岸。获得黑猫引灵铃。'},{art:ART,need:['item:item_boat_letter','item:item_ferry_stub'],hint:'家书在石凳下。若没从老蒋手里接到船票，可以翻这里的旧票底联。'})
  ])
 ];
 // Normalize pins against the shot itself, rather than placing every pin in
 // the middle of the viewport. Yaw is a full azimuth on panorama scenes.
 const room=id=>nodes.find(n=>n.id===id);
 const place=(id,exits,actions)=>{
  const n=room(id);
  for(const e of n.exits){const p=exits[e.key];if(p)Object.assign(e,{u:p[0],v:p[1]});}
  for(const a of n.actions){const p=actions[a.id];if(p)Object.assign(a,{u:p[0],v:p[1]});}
 };
 place('gate',{w:[.5,.563],d:[.76,.615]},{
  rain_music:[.486,.468],prologue:[.45,.555],ticket:[.552,.548],sign:[.727,.64],memory_01:[.308,.64],
  gate_fog:[.035,.62],gate_cats_shadow:[.58,.335]
 });
 place('street',{w:[.509,.56],a:[.292,.59],d:[.898,.588],s:[.005,.59]},{
  rain_locker:[.471,.487],zhao:[.197,.56],geng:[.623,.58],memory_02:[.227,.455],postbox:[.891,.72],
  vending:[.77,.52],street_trade:[.129,.65],apothecary_tip:[.728,.44]
 });
 place('street_north',{w:[.447,.54],a:[.087,.628],d:[.715,.613],s:[.006,.615]},{
  north_tablets:[.75,.54],north_bell:[.56,.345]
 });
 place('alley',{w:[.625,.573],s:[.01,.607],d:[.46,.57],a:[.233,.661]},{
  alley_smoke:[.788,.488],alley_lamp:[.813,.596],alley_ledger:[.904,.655]
 });
 place('doctor',{a:[.174,.56],s:[.724,.58]},{
  doctor_talk:[.362,.495],memory_03:[.447,.62],herbs:[.638,.69]
 });
 place('lin',{w:[.516,.545],a:[.263,.586],d:[.789,.58]},{
  memory_04:[.673,.648],stone_lions:[.35,.69]
 });
 place('lin_hall',{s:[.165,.715],a:[.315,.55],w:[.72,.49]},{
  lin_floor:[.49,.745],lin_chair:[.58,.58]
 });
 place('lin_bedroom',{d:[.847,.58],w:[.68,.52]},{
  lin_mirror:[.61,.37],lin_ribbon:[.78,.695]
 });
 place('lin_altar',{s:[.16,.68],a:[.854,.67]},{
  lin_tablet:[.491,.568],lin_rub:[.751,.513]
 });
 place('shop_gate',{w:[.503,.565],a:[.104,.576],d:[.921,.514],s:[.853,.574]},{
  shop_threshold:[.545,.574],shop_white_lantern:[.268,.307],shop_peep:[.514,.484]
 });
 place('shop',{w:[.505,.475],a:[.289,.592],d:[.827,.548],s:[.003,.60]},{
  paper_master:[.52,.575],memory_05:[.605,.631],shop_slots:[.745,.46]
 });
 place('shop_counter',{d:[.892,.606],w:[.835,.465]},{
  shop_counter_drawer:[.543,.68],shop_counter_tools:[.375,.436]
 });
 place('shop_aisle',{a:[.18,.61],w:[.583,.455],d:[.832,.588]},{
  shop_aisle_fold:[.626,.626],shop_aisle_foot:[.51,.726]
 });
 place('shop_work',{s:[.156,.61],a:[.285,.45],w:[.652,.49],d:[.836,.57]},{
  shop_note:[.472,.688],paper_thread:[.603,.634]
 });
 place('shop_loft',{s:[.157,.611],a:[.293,.49],d:[.838,.55]},{
  shop_identify:[.53,.566],paper_needle:[.604,.655]
 });
 place('shop_shrine',{s:[.128,.613],a:[.248,.565]},{
  shop_drawer:[.505,.444],shrine_incense:[.27,.545]
 });
 place('pier',{w:[.77,.54],a:[.35,.653],s:[.06,.603]},{
  boatman:[.22,.58],memory_08:[.713,.661],pier_letter_item:[.782,.686]
 });
 place('pier_booth',{s:[.22,.62]},{
  pier_ticket_copy:[.46,.646],pier_lantern:[.68,.684]
 });
 // From the arch, let the smoke and lamp just enter the narrow frame.
 room('alley').fromYaw={gate:232};
 room('street').fromYaw={gate:180,street_north:1,shop_gate:323,bridge:105};
 room('street_north').fromYaw={street:180,temple:170,school:113,alley:219};
 room('shop_gate').fromYaw={street:180,shop:317,bridge:38,lin:315,pier:180};
 Object.assign(room('shop_gate').actions.find(a=>a.id==='shop_threshold'),{detailU:.508,detailV:.716});
 room('shop').indoor=true;
 room('shop').fromYaw={shop_gate:180,shop_counter:285,shop_aisle:104,shop_work:1};
 room('shop_gate').apparition={points:[{u:.473,v:.575,scale:.154},{u:.553,v:.565,scale:.143},{u:.108,v:.537,scale:.146}],first:1};
 room('shop').apparition={points:[{u:.775,v:.555,scale:.162},{u:.435,v:.53,scale:.142},{u:.622,v:.52,scale:.155}],first:1};
 win.LingfoActs.push({nodes,items:ITEMS});
})();
