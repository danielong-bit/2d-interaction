/* Act III–V. Character decisions leave evidence, not locked routes. */
(function () {
  'use strict';
  const F = id => 'flag:' + id;
  const I = id => 'item:' + id;
  const A = chapter => 'act:' + chapter;
  const x = (key, to, label, need, blocked) => ({key, to, label, need, blocked});
  const opt = (id,label) => ({id,label});
  const option = (label,text,effect,need,once,end) => ({label,text,effect,need,once,end});
  const read = (id,label,text,effect,need,art) => ({id,label,kind:'read',text,effect,need,art});
  const memory = (id,title,text) => read('read_'+id,title,text,{memory:{id,title,text}});
  const talk = (id,label,portrait,text,choices,need,art) => ({id,label,kind:'talk',portrait,text,choices,need,art});
  const solve = (id,label,text,mode,options,answer,effect,need,fail,art='close-late.webp') =>
    ({id,label,kind:'puzzle',text,puzzle:{mode,options,answer,fail},effect,need,art,once:true});
  const use = (id,label,text,effect,need,art='close-late.webp') =>
    ({id,label,kind:'use',text,effect,need,art,once:true});
  const flat = (id,title,desc,art,exits,actions) => ({id,title,desc,art,flat:true,exits,actions});

  const items = {
    item_chalk:'短白粉笔', item_red_umbrella:'驱邪红纸伞', item_shen_pass:'沈先生的值夜签',
    item_monk_sutra:'带批注的残破佛经', item_monk_confession:'智净忏悔手记',
    item_monk_map:'古寺破封图', item_incense:'智净的残香',
    item_bride_thread:'新娘解下的红绳', item_soul_bell:'镇魂铜铃',
    item_buddha_key:'镇心佛钥', item_monk_name_strip:'记着「阿雾」的描红纸', item_monk_knot:'智净解下的僧结'
  };
  const schoolMem = memory('school','小梁的旧作文本与玻璃弹珠',
    '「明年开春，我要坐老蒋叔的船，去看那种不用点油也会亮一整夜的灯。」纸上一个圈涂了七遍。弹珠在掌心转过去时，圈里亮了一下。');
  const studyMem = memory('study','识字描红本与两只茶盏',
    '雨、灯、友、安。只有「友」字总多出一横。智净批了一句：「它说，两个人才叫友，所以不能只剩我这一横。」两只杯里都没水，右边那只仍烫。');
  const graveMem = memory('grave','智净手削的无名木牌',
    '没有一个名字写在牌上。老僧只记了他们活着时的样子：挑夫总分半盏灯油，卖糖阿伯唱戏走调，阿婆给野猫留鱼骨，放学的小孩等过一艘船。');
  const mountainMem = memory('mountain','香灰下的朴素旧愿',
    '一张愿今年谷子不生虫，一张愿阿娘腿脚不疼。写字的人把两个铜板藏在木牌底下，大约怕许不起这样小的愿。');

  const nodes = [
    {id:'school',title:'西街 · 古镇学校',art:'school.webp',
      desc:'旗绳在铁杆上敲一下便停。砖廊一直亮着，只有尽头的北门不照人影。',
      exits:[x('s','street_north','回北街'),x('d','school_class','去旧教室'),x('a','school_archive','值夜档案房'),
        x('w','house','沿北墙去老宅外')],
      actions:[
        read('school_bell','听生锈的铃','铃舌已经不在了。响的是走廊里有人敲空课桌；每敲一次，排队的影子就少一个。'),
        talk('school_shen','问沈先生为什么还不放学','shen',
          '沈先生合上空白点名簿。窗上先倒映出他身前那张桌子，然后才有他的脸。「每逢子时，总有一个孩子让我别把名字划掉。」',[
            option('替小梁把名字留在名簿上','「只点到，不必答到。」他把门旁的值夜签推给你：北门本来就能让回家的孩子走。',{give:['item_shen_pass'],flags:['shen_pass','shen_kind'],trust:1},undefined,'shen_response'),
            option('请他代你照看火，自己从北门找人','他把粉笔与火柴盒都递来。「北门钥匙要找能开真正铁锁的，不是挂在佛前的。」',{give:['item_chalk'],yang:12,flags:['shen_practical']},undefined,'shen_response'),
            option('翻开空白那页，问是谁不肯放他们走','他没说话。桌洞内一只手把钥匙形状的灰扫进凹槽；北门看守绝不是这些孩子。',{flags:['shen_seen'],sanity:-3},undefined,'shen_evidence')
          ]),
        use('school_key_gate','用生锈铁钥匙打开北墙内门','锈落下来时，锁很轻。锁孔里面刻着「接回家」三个字。门闩不向学校开，反倒向老宅开。',{flags:['house_gate_open']},[A(3),I('item_rusty_iron_key')]),
        use('school_slip_gate','按沈先生的值夜签开内门','把过门人的名字和日期分开写。不必承认今天是哪一年，门就不再认你作缺席的学生。',{flags:['house_gate_open'],sanity:3},[A(3),F('shen_pass')])
      ]},
    flat('school_class','旧教室 · 最后一排','每张课桌都面朝黑板，最后一张椅子却斜对着窗，像等人从河上经过。','school.webp',
      [x('s','school','回学校走廊'),x('a','school_archive','过侧门去档案房')],[
        schoolMem,
        read('chalk_desks','拉开讲台侧抽屉','失落的粉笔还有一截。抽屉底刻着「靠窗那排」；冰冷摸到笔杆时，有个孩子在你背后轻轻数到三。',{give:['item_chalk']}),
        read('chalk_clue','照亮擦不干净的黑板','灵视下，能看清小梁原先写着「不会烧油」。老师朱批：「写它叫什么、想去哪看、它能亮多久。不许为了工整，把自己的愿望擦掉。」',{},['vision']),
        solve('umbrella_blackboard','用粉笔补全黑板的愿望','依老师批注补回三个词。取道渡口的作文可以作证。',
          'sequence',[opt('electric','电灯'),opt('city','省城'),opt('allnight','一整夜'),opt('oil','祖传油灯'),opt('wishes','进寺许愿')],['electric','city','allnight'],
          {give:['item_red_umbrella'],flags:['side_umbrella'],sanity:8,notice:'小梁把墙上的红纸伞往你这侧推了一寸。'},[I('item_chalk'),'vision'],
          '粉笔灰往空着的座位落下。名词不是愿望本身：先读批注，再看作文。')
      ]),
    flat('school_archive','校长档案室','被雨打坏的出入单摊着。最后一张写着：此镇每天放学，却从没有家长来接。','close-late.webp',
      [x('s','school','回砖廊'),x('d','school_class','去旧教室')],[
        read('archive_clue','翻北门出入簿','北墙铁门只收一种钥匙：孙家做纸扎用的老式铁片。沈先生的值夜签曾被除名；若他仍愿署名，另一道门栓也能松动。'),
        read('take_archive_route','翻封锁条背面','封锁条把西桥完全封死，却只封住荒雾老宅的内门；贴墙还能绕到外院。翻到内面时，上面墨湿得像是今天写的。',{flags:['saw_west_route']})
      ]),

    {id:'house',title:'荒雾锁宅 · 外院',art:'house.webp',desc:'二层空窗围着老树。你已走到学校后墙的另一边；风里夹着很浅的纸上墨香。',
      exits:[x('s','school','沿墙回学校'),x('w','house_hall','推内门进荒藤中堂',[F('house_gate_open')],'铁门栓未解；可去学校找铁钥匙或问沈先生。')],
      actions:[
        studyMem,
        read('house_below_eaves','查看檐下路标','半块石碑刻「三封锁旧恶，莫靠下一愿」。脚印从同一层窗台进出，竟从来不走门。'),
        use('house_outer_key','从老宅侧使用铁钥匙','北门和宅里用的是同一把老锁。一旦听见地上那截铁簧落下，就不必再冒雨折返。',{flags:['house_gate_open']},[A(3),I('item_rusty_iron_key')]),
        use('house_outer_pass','把沈先生的值夜签插进簧缝','符脚的名字被雨打湿，落款还能看清。旧门像在下课时那样退入墙后。',{flags:['house_gate_open'],sanity:3},[A(3),F('shen_pass')])
      ]},
    flat('house_hall','荒藤中堂','主人给两张椅子各缝了一个垫子。除下一边的防尘布，另一边的藤蔓就拽紧了。','house.webp',
      [x('s','house','回老宅外院'),x('w','house_sutra','循香灰上楼'),x('d','house_study','进入智净书案')],[
        read('house_cups_note','捡起杯底四枚纸印','「初雨」记在茶凉前；屋里冷便添「灯」。等它肯把自己的盏让过来，先生才写「友」；最后写「安」，不是为了让人留在这里，而是祝人能去别处。',{flags:['sutra_note']}),
        read('house_chairs','看看并排的两张椅子','身形马虎的两张旧椅，朝向同一片雨帘。坐塌的是矮椅，掉漆最厉害的却是和尚那只扶手。')
      ]),
    flat('house_sutra','符经暗室','每张经纸都有两层字。和尚写的黑字像雨，后来覆上的金字只有一个方向：回来。','close-late.webp',
      [x('s','house_hall','下楼'),x('d','house_study','去智净书案')],[
        read('sutra_edges','看四张残片的接边','板上依次嵌着雨、灯、友、安。每张露白的缺口都曾搭着邻物：雨滴从缺口坠到下面的瓦；灯上煤烟擦着缺口向梁上走；并排的茶两盏中，缺口碰到左手杯沿；画右墙门闩的安字，缺口正对门闩。'),
        solve('sutra_mend','旋转拼接四块残经','四块纸已按雨、灯、友、安摆在槽内。转动每一块，让缺口与板上旧痕相合。','rotate',
          [opt(0,'缺口朝上 ↑'),opt(1,'缺口朝右 →'),opt(2,'缺口朝下 ↓'),opt(3,'缺口朝左 ←')],[2,0,3,1],
          {flags:['sutra_mended'],notice:'整段朱批浮现：「极乐在心，非困人在雾。它把去处听成住处了。」'},[], '先找每张纸对应的水渍、煤灰、并盏与门闩。不用交换四块纸。'),
        read('sutra_margin','重读朱批','「极乐在心，非困人在雾；我不敢再把它叫作佛。我当时只想有人陪着听雨。」看旁边暗格时记住正好四个字的开头。',{},[F('sutra_mended')])
      ]),
    flat('house_study','智净书案 · 暗格','匣子四枚铜轮失了光，最旧的一枚还残一点朱漆。案下有纸封，隐隐往外呼吸。','close-late.webp',
      [x('s','house_hall','回荒藤中堂'),x('a','house_sutra','查看残经')],[
        solve('study_unlock','拨开四字铜轮','匣盖说「用师父改过的那句」。依次转动四枚铜轮；每枚都有五个字。','rotate',
          [opt('heart','心'),opt('fog','雾'),opt('joy','乐'),opt('here','在'),opt('end','极')],['end','joy','here','heart'],
          {give:['item_monk_sutra','item_monk_confession','item_monk_map','item_incense'],flags:['study_open'],
           notice:'匣底只剩一撮残香。经卷、忏悔手记和古寺破封图已收入行囊。'},[F('sutra_mended')],'匣子认的是批注开首四字，不是后来添上去的金字。'),
        read('study_confession','读智净的忏悔手记','智净先把水雾里的朋友扶上供案，想庇护它，也想让饿得发抖的人有个盼头。它听懂了「不要再苦」，却把活人的来去一同收走。镇里静下来时，和尚才明白，给自己的孤单找了借口的是谁。',{},[I('item_monk_confession')]),
        read('study_map','展开藏进匣底的破封图','第一封：照见原心，但不占有。第二封：香引至月门，井口封声，先符后铃。第三封：活人说得出想回哪儿，门才开。',{},[I('item_monk_map')]),
        solve('seal_one','破第一道血封','纸封背面写「先让字重见光，而后归还坐的人；门不可拴死」。摆对书案上的行动。','sequence',
          [opt('lock','扣死门闩'),opt('read','以油灯照字'),opt('give','归还右边茶盏'),opt('open','松开屋门')],['read','give','open'],
          {flags:['seal_1'],act:4,notice:'一道黑纸自燃为灰，雨里第一次落下了灰。'},[F('study_open')],'破封不是把困在这里的东西关得更牢。'),
        use('seal_one_ruler','用青铜法尺断掉第一道封线','你压住黑纸下那条倒走的线，按《破封图》把屋门支开。尺上轻敲三声，得到的回应像有人把茶盏慢慢放下。',{flags:['seal_1','seal_1_ruler'],act:4},[F('study_open'),I('item_bronze_ruler')])
      ]),

    {id:'bridge',title:'东石拱桥 · 鬼桥',art:'pano-bridge.webp',desc:'左是回镇的灯，右是沿河纸铺，向前是义庄。桥身的木缝往下望，河水与脚步各流向一边。',
      exits:[x('w','grave','走到东岸乱葬岗'),x('a','street','向近岸回十字路口'),x('d','shop_gate','沿水走到纸扎铺门口')],
      actions:[
        {...read('bridge_rain_shadow','看看先过去的水影','栏下的倒影和桥上的步子并不同步。'),roughFilm:'bridge',u:.43,v:.59},
        read('bridge_invite','捡起桥栏迎亲帖','夹巷有一张没写完的名册，林家有一块不肯换主人的牌位。两处印泥都湿。纸面写着「替我往前走」，落款被一缕红绳勒住了。'),
        talk('bridge_bride','与红衣新娘说话','bride',
          '雾里脚步一前一后。她走近以后只剩一双湿鞋，脚尖向北。「他都没跨过桥。你觉得我再等两年，会认成谁？」',[
            option('问她自己的名字，帮她解下绳结','「南枝。没下船时，我还是南枝。」她把系脚鞋的红绳放到你掌内，「义庄认这结。你不用替我去，回哪边都行。」',{give:['item_bride_thread'],flags:['bride_heard'],trust:1,sanity:4},undefined,'bride_first'),
            option('留响声给她指路，自己先过桥','她把脚步错开一拍给你让道。「那把钥匙没送到我这儿。去找无名木牌，从最早那块挑夫的看起。」',{flags:['bride_lantern_hint'],yang:8},undefined,'bride_first'),
            option('说错等在这里的人不是她的错','红布拂过栏杆，没有抖。雾给她腾出一小块站着的地方，她没有跟上来。',{flags:['bride_release'],trust:1},[F('bride_heard')],'bride_release')
          ],[F('seal_1')])
      ]},
    {id:'grave',title:'荒山乱葬岗 · 外坡',art:'grave.webp',desc:'木牌从低处往山上斜。再往里是一座没有檐铃的白墙屋，三盏灯从门缝亮，第四盏照着自己。',
      exits:[x('s','bridge','沿来路回鬼桥'),x('w','grave_lanterns','进无名碑林'),x('d','grave_mortuary','走到义庄寿棺前',[F('mortuary_open')],'灯序未对，或可用新娘留下的绳结验身份。')],
      actions:[
        graveMem,
        read('grave_door','查看旧义庄门板','门缝只吐出湿气。不认讨来的新名字，它只认该回去的脚步——或某个等不回来的人的旧结。'),
        use('grave_thread','用新娘红绳开义庄门','把绳结挂在内侧门环。第四盏白灯熄下去时，门终于与外面分开。你听见有人说「南枝」，没有替她回答。',{flags:['mortuary_open','mortuary_thread'],trust:1},[F('seal_1'),I('item_bride_thread')])
      ]},
    flat('grave_lanterns','无名碑林 · 白丧灯','四盏灯都挂在碑后，有一面不对光就看不见刻记。脚边的扫帚只扫出了四条去路。','grave.webp',
      [x('s','grave','回碑林外坡'),x('d','grave_mortuary','入义庄',[F('mortuary_open')],'点灯后门才松开。')],[
        read('grave_marker_years','用灵视读木牌侧面的年月','挑夫的缺口刻民国廿一年；卖糖摊子收于民国廿二；喂猫阿婆的最后一枚鱼骨画着廿三；校童的船票填着廿四。白灯架刻：「先到先照，不点自己的灯。」',{},['vision']),
        solve('grave_lantern_order','依旧年份点亮四盏白灯','碑顶有记号，侧面有年月；灯和人得一一对应。','sequence',
          [opt('cat','鱼骨灯'),opt('kid','小船灯'),opt('porter','肩担灯'),opt('sugar','糖勺灯')],['porter','sugar','cat','kid'],
          {flags:['mortuary_open','mortuary_lantern'],notice:'白灯白了四次。门开时谁也没有叫你的名。'},[F('seal_1'),'vision'],'灯按人们最后到这里的年份来点，不能按灯的亮度。')
      ]),
    flat('grave_mortuary','旧义庄 · 三口寿棺','棺木在豆油灯下泛一点绿。中间那口棺微开，露出来的红袖干得像刚从纸堆裁下。','close-coffin.webp',
      [x('s','grave','退回外坡'),x('a','grave_lanterns','回无名碑林')],[
        read('mortuary_rim','看三棺边的铁片','正中的铁片描「替」；向门的铁片是「客」；最里侧轻轻一推便有一声不该有的清响，灰里还有「安」。旧字写在反面：「声落空处。」'),
        solve('find_bell','从合适的寿棺暗格取铃','不是要开所有的棺。看看哪一口回响不像有人呼吸。','select',
          [opt('guest','向门的「客」棺'),opt('empty','最里侧的「安」棺'),opt('substitute','露红袖的「替」棺')],['empty'],
          {give:['item_soul_bell'],flags:['bell_taken'],notice:'薄棺底没有人，只有一枚裹在旧袈裟里的铜铃。'},[F('mortuary_open')],'只有最干净的空响像金属回音。先查三棺边的铁片。','close-coffin.webp')
      ]),

    {id:'temple',title:'北坡 · 密宗古刹山门',art:'temple.webp',
      desc:'石阶顺山背盘上来，雨把山门漆沁成黑红。规整的香炉立在院里，风吹开门，只露半座高坛。',
      exits:[x('s','street_north','下山回北街'),x('w','temple_censer','进香炉内院',[F('seal_1')],'第一道封未破，院门里面只有雾。'),
        x('d','temple_side','沿廊到偏殿'),x('a','hall','去大雄宝殿',[I('item_buddha_key')],'正殿锁住了，需后院的佛钥。')],
      actions:[mountainMem,
        read('gilded_stage0','隔着山门看古佛','金佛的影在门隙里合十。你偏过头，它还是正对着你；柱脚灰白，没留下任何跪过的人。'),
        read('temple_lintel','抬头看山门横木','求愿的人让门向自己开，真正送客的人让它向外。只这一笔被人补刻了两次。')
      ]},
    flat('temple_side','罗汉偏殿 · 沉钟','罗汉睁眼看半截钟。钟绳还系着，一个结都没留下；露天的石地只有雨，没有蒲团。','temple.webp',
      [x('s','temple','回山门'),x('w','temple_censer','回香炉内院',[F('seal_1')])],[
        read('side_rain','看雨穿过空钟','钟没有底。雨声在里面先抬高，再落低，像一句嘱托说到中间忘了词。'),
        read('side_map','对照破封图角上的小字','灰是「归」，灯藏「照」，结松才可「放」。井口不可先响铃，否则制止不住附和它的回声。',{flags:['read_side_map']},[I('item_monk_map')])
      ]),
    {id:'temple_censer',title:'古刹内院 · 青铜香炉',desc:'炉腹一圈雨打纹。香灰避着落雨向内缩，院里看不见一个来礼佛的人。',art:'temple.webp',yaw:270,
      exits:[x('s','temple','回山门'),x('d','temple_side','去罗汉偏殿'),x('w','temple_well','穿月洞门去后院',[F('moon_open')],'要先点残香并读完烟纹。')],actions:[
        talk('monk_conversation','与智净法师告一声','monk',
          '僧袍里响着一阵很轻的书页声。他认出残香，先问你：「它还记得我是教它写字的人，还是只觉得我来赶它走？」',[
            option('请你留下来，和它说说当年的雨','他把一只茶盏举到胸口。「若它不肯听佛理，就叫它阿雾。它住在雾里以前，我是这么唤它的。」',{give:['item_monk_name_strip'],flags:['monk_name','monk_trust'],trust:1},undefined,'monk_first'),
            option('叫他承认借佛家的门，害了镇里的人','「我认。」他让出香炉，衣袖上的结自己松了一扣。「你可拿断线压住井边，不用替我说好话。」',{give:['item_monk_knot'],flags:['monk_responsibility','monk_knot'],yang:7},undefined,'monk_first')
          ],[F('seal_1')]),
        use('censer_lit','点燃智净的残香','残香一入炉，烟就绕开你。普通的烟往天上走；这缕烟在地上画了三道纹。',{flags:['censer_lit']},[I('item_incense'),F('seal_1')]),
        read('censer_marks','开启灵视，辨认残烟暗纹','第一道烟回向屋檐，像「归」；第二道照在炉脚，写「照」；最后一缕不打结，从洞门穿过去，露出「放」。',{},[F('censer_lit'),'vision']),
        solve('moon_open','转动石框上的三枚古篆','按烟纹第一次落地到最后消失的顺序拨正。','sequence',
          [opt('release','放'),opt('return','归'),opt('light','照'),opt('lock','禁')],['return','light','release'],
          {flags:['moon_open'],notice:'月洞门一下少了一寸厚，能听见后院井绳擦石。'},[F('censer_lit'),'vision'],'先辨烟纹。光拐过香炉后才穿过月洞门。')
      ]},
    flat('temple_well','古刹后院 · 血符封井','井壁往里落雨，井底却往上淌水。有人从下边往上说话，用的声音和你一模一样。','close-well.webp',
      [x('s','temple_censer','回香炉内院'),x('d','temple','绕廊回山门')],[
        read('well_rules','核对井石朱印','图说声要封在井底：先让符闭嘴，再让铃把回音倒过来。起行时，把井绳放下，不要缠在自己腕上。',{},[I('item_monk_map')]),
        solve('seal_two','照图破第二道血封','井沿尝试回声的顺序：先符，再铃，最后放下井绳。','sequence',
          [opt('rope','松开井绳'),opt('listen','回应底下的人'),opt('talisman','贴朱砂黄符'),opt('bell','摇镇魂铜铃')],['talisman','bell','rope'],
          {give:['item_buddha_key'],flags:['seal_2'],act:5,notice:'水声止住，镇心佛钥从井沿浮出来。'},[I('item_cinnabar_talisman'),I('item_soul_bell'),F('moon_open')],'先压住井口的声，再让铃向里响。最后才松绳。','close-well.webp'),
        use('seal_two_knot','用智净的断线压住井侧，再摇铃','旧僧结松开井上的另一条路。把线搁在湿石上，不必扯紧；你只摇一声，它往井里归。',{give:['item_buddha_key'],flags:['seal_2','well_compact'],act:5,yang:-5},[I('item_monk_knot'),I('item_soul_bell'),F('moon_open')],'close-well.webp')
      ]),

    {id:'hall',title:'大雄宝殿 · 柱影中',art:'hall.webp',spiritArt:'hall-veil.webp',indoor:true,
      desc:'碎金壳后错排出许多淡白手影，像整座大殿在求你留下。膝前的布面空无一人，鞋却成排摆向内。',
      exits:[x('s','temple','退出大殿，回山门')],
      actions:[
        use('hall_wake','亮出裂纹牌位，照进佛龛','牌位背面自己的名字松脱，落地没有声。金箔皱裂，无数合掌的影子一起伸长。帘后一声极轻：「是你来接我，还是我终于接到你？」',{flags:['hall_wake'],sanity:-4},[I('item_buddha_key'),I('item_cracked_tablet'),'vision'],'hall.webp'),
        {...read('hall_cushion_hidden','俯身查看佛像下的空蒲团','油纸包里裹着一瓶可补阳火的灯油。蒲团失了重量，像从来没有人跪过。',{give:['item_lamp_oil'],notice:'已收下一小瓶松脂灯油。'}),physical:'cushion',once:true,u:.48,v:.607,physicalNote:{id:'hall_cushion_note',title:'油纸包上的朱批',text:'先挡湿门槛，再按住柱根，最后封蒲团。朱砂沿三处压痕一路向里渗。'}},
        read('hall_anchor_clue','观察三处被缝住的投影','柱根拖着灰，门槛淌着水，空蒲团边一片不肯落地的金。三个影都朝佛龛倒爬。符先拦进门的，再拦立柱，最后封正在跪的。',{},[F('hall_wake'),'vision'],'hall.webp'),
        solve('hall_holdfast','第一仪 · 止回声三锚','贴封时从门口开始；柱影稳定才可封最后一只座位。','sequence',
          [opt('post','立柱根'),opt('seat','空蒲团影'),opt('sill','湿门槛')],['sill','post','seat'],{flags:['hall_threads'],notice:'堆叠的影子贴地退去，露出三尊纸替。'},[F('hall_wake'),I('item_cinnabar_talisman'),'vision'],'门槛带来回声，立柱承住它，座位最后才坐满。','hall.webp'),
        use('hall_holdfast_ruler','第一仪 · 按图以青铜法尺压三角','法尺错开的两个缺角刚好露出各锚真正的影。依湿门槛、柱根、蒲团压住，再用黄符把余声收进缝里。',{flags:['hall_threads','ritual_ruler'],yang:-5},[F('hall_wake'),I('item_bronze_ruler'),I('item_cinnabar_talisman'),'vision'],'hall.webp'),
        read('hall_double_clue','用油灯斜照三个纸替','左边那尊脸朝你动，水纹不动。中间那尊没有影，红线用的是印泥。右侧的脚底沾水，地上倒影和自己的不一样；侧面沿裙口爬上一根真的红缝线。',{},[F('hall_threads')],'hall.webp'),
        solve('hall_double','第二仪 · 以牌位断真正纸替','辨认哪个影子是纸替寄来的真影。','select',
          [opt('left','左 · 会转脸的纸替'),opt('right','右 · 沾雨水的纸替'),opt('middle','中 · 红印泥纸替')],['right'],
          {flags:['hall_double'],notice:'红缝线绕了三圈，从影里脱出来。'},[F('hall_threads'),I('item_cracked_tablet')],'活的在湿地上留真实倒影，纸上的红线是另外一回事。','hall.webp'),
        use('hall_double_thread','第二仪 · 以新娘真绳引出纸替契约','绳落到右侧纸替的足边。你的牌位像门闩，把同一个名字从两处影里各松开一次。',{flags:['hall_double','ritual_bride']},[F('hall_threads'),I('item_cracked_tablet'),I('item_bride_thread')],'hall.webp'),
        talk('debate_one','第三仪 · 问一：没有欲望，何来争夺？',undefined,
          '帘后说：「把愿都收走，人人无争。为什么非得痛着活？」智净没有代你答。他把《残破佛经》摊在雨水够不到的地方。',[
            option('引用朱批：无争不是不能离开','「可我把门开了，他们也会走。」它第一次把这句话说成了一个问题。',{flags:['debate_1','debate_heard'],trust:1},[I('item_monk_sutra')],'debate_first'),
            option('说镇民的痛苦由它而起，不愿再讲佛理','「我不过是照他教的做。」千层回声叠上一句，窗外的雨又开始向上淌。',{flags:['debate_1','debate_blunt'],sanity:-7},undefined,'debate_first')
          ],[F('hall_double')],'hall.webp'),
        talk('debate_two','第三仪 · 问二：你不想明天醒来就没有苦吗？',undefined,
          '它说出你的租房门口那道掉漆的编号。随后拿着小孩一样轻的声问：「若没人等你回去，留在这儿也没什么不对。对不对？」',[
            option('不许愿。工作可以丢，明天不能由它替我签收','帘下的雨水起了一个真涟漪。你拿稳油灯，没有让它替你回答。',{flags:['debate_2'],yang:3},undefined,'debate_second'),
            option('告诉它智净还记得「阿雾」','你没有把它叫作佛。许多声音同时停了一拍，一个小孩子的声音说：「他还是肯叫我的？」',{flags:['debate_2','debate_name'],trust:1,sanity:10},[F('monk_name')],'debate_second'),
            option('引用你在镇里曾答应过人家的那句话','它听你一一说完那些未完的事，把门推开一指宽。「原来他们想回来，不是想我把他们留下。」',{flags:['debate_2','debate_promise'],trust:1,yang:9},['trust:3'],'debate_second'),
            {...option('许愿：我不想再承受现实的痛苦','门外立刻亮成白昼。你手上的灯不用再点了。',{flags:['final_stay']},undefined,undefined,'stay')}
          ],[F('debate_1')],'hall.webp'),
        read('hall_cup_memory','靠近佛龛，轻叩空茶盏','你把杯子转向灯。智净的批注里没有这道裂线；它是两只杯口碰出来的。你摊开手记，忽然能从那道多写的一横认出「友」。你试着叫它一声，不用替它答应什么。',{flags:['debate_cup_memory'],notice:'回响没有退去。现在可以继续谈。'},[F('debate_2'),'memories:6',I('item_monk_sutra'),I('item_monk_confession'),I('item_monk_map')],'close-late.webp'),
        {id:'debate_three',label:'第三仪 · 问三：谁能证明人间值得？',kind:'ending',
          text:'佛龛底忽然空了。一只茶盏晃晃悠悠被推出来。「他说要度众生。我为什么不能选一种大家都不疼的活法？」',
          art:'hall.webp',need:[F('debate_2')],
          choices:[
            option('用经义与人间烟火破执，还它本名','你摊开收进手记的凭证，没有替任何人作主，只叫它一件件认回去。',{flags:['seal_3','final_break']},[[F('debate_heard'),F('debate_name'),F('debate_promise'),F('debate_cup_memory'),'memories:8']],undefined,'break'),
            option('点灯焚毁佛腹核心，趁旧门敞开逃生','你知道火能烧掉借来的金壳。但那句话，可能会有下一个人替你说完。',{flags:['seal_3','final_burn']},undefined,undefined,'burn'),
            option('放下油灯，在这里许一个愿','你给自己找了一个不用回到明天的归处。黑猫往后退了一步，灯却还是灭了。',{flags:['final_stay']},undefined,undefined,'stay')
          ]}
      ]}
  ];
  const endings = {
    true:{title:'真结局 · 明灯破梦',art:'end-true.webp',text:'你把六则旧日故事摊在案上：「赊账的那碗面，不是为了点香。没绣完的虎头鞋，也不是一场失败的许愿。」最后一张纸，把「友」字旁多出来的一横留着。阿雾认出这是它写的，终于放开智净的手。古镇里活过的人没有等谁来赦免，他们各自走向记得的天亮。林小盏抱玄猫出牌坊，手机流走了一分钟。她还不知道下一份工作在哪里。她能自己选路了。'},
    normal:{title:'普通结局 · 燃尽旧梦',art:'end-normal.webp',text:'灯油顺金壳流下，正殿终于开门。林小盏抱着玄猫穿过倒落的牌坊，醒在出租屋。那些人是否已经回家，她没有看到。屏幕推来另一条短片：深夜前方有个有求必应的古镇。她按灭屏幕，手机黑下去以后，角落那盏灯还亮了半秒。'},
    bad:{title:'坏结局 · 长留极乐',art:'end-bad.webp',text:'雾收起时，巷子里全是刚晒过的暖红。不会再有失业的电话，不会在雨里等一辆没来的车，也不会有人问她认不认识镜里那张笑脸。玄猫从牌坊下跑出去，铃声响了两次。一个拖行李的游客停下来问，这里真的灵吗？身着嫁衣的人替他擦去袖上的雨，说：「先进来吧，从此再也不用愁了。」'}
  };
  const locations = {
    school:{exits:{school_class:[.72,.51],school_archive:[.23,.49],house:[.50,.50]},actions:{school_bell:[.60,.41],school_shen:[.61,.62],school_key_gate:[.48,.58],school_slip_gate:[.52,.58]}},
    house:{exits:{house_hall:[.50,.49]},actions:{read_study:[.18,.43],house_outer_key:[.46,.56],house_outer_pass:[.54,.56]}},
    bridge:{exits:{grave:[.50,.53],street:[0,.55],shop_gate:[.75,.53]},actions:{bridge_invite:[.72,.63],bridge_bride:[.52,.61]}},
    grave:{exits:{grave_lanterns:[.52,.55],grave_mortuary:[.15,.48]},actions:{read_grave:[.56,.61],grave_door:[.16,.55],grave_thread:[.21,.58]}},
    temple:{exits:{temple_censer:[.50,.59],temple_side:[.19,.47],hall:[.51,.40]},actions:{read_mountain:[.45,.65],gilded_stage0:[.53,.43],temple_lintel:[.46,.44]}},
    temple_censer:{exits:{temple_well:[.84,.48],temple_side:[.19,.47],temple:[.04,.54]},actions:{censer_lit:[.50,.59],censer_marks:[.54,.63],moon_open:[.83,.54],monk_conversation:[.69,.60]}},
    hall:{exits:{temple:[.90,.55]},actions:{hall_wake:[.50,.48],hall_anchor_clue:[.40,.60],hall_holdfast:[.46,.64],hall_holdfast_ruler:[.56,.64],hall_double_clue:[.30,.59],hall_double:[.70,.59],hall_double_thread:[.75,.60],debate_one:[.49,.56],debate_two:[.55,.57],debate_three:[.61,.57]}}
  };
  for(const n of nodes){
    for(const [list,key,lookup] of [[n.exits,'to',locations[n.id]?.exits],[n.actions,'id',locations[n.id]?.actions]]){
      for(const entry of list){
        const point=lookup?.[entry[key]];
        if(point)[entry.u,entry.v]=point;
      }
    }
  }
  window.LingfoActs.push({nodes,items,endings});
})();
