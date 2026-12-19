(function(root){
 'use strict';
 const sheets={
  lin:{name:'林小盏',role:'抱猫入镇的夜行人',bio:'失业后，林小盏抱着玄猫坐上末班车。踏进灵佛镇时手机停在零点。她靠一盏旧灯分清雨夜里的路，也要学着分清自己的愿望。',works:[{id:'lin-neutral',name:'夜行 · 平常',file:'lin-portrait-neutral.webp'},{id:'lin-alarmed',name:'夜行 · 惊觉',file:'lin-portrait-alarmed.webp'},{id:'lin-illustration',name:'林小盏 · 人物插画',file:'lin.webp'}]},
  zhao:{name:'赵师傅',role:'十字路口的面摊主人',bio:'雨一直下，他的面还留给路过的人。摊边的赊账板上有些名字，写上容易，擦掉难。'},
  geng:{name:'老耿',role:'替镇子报更的人',bio:'锣声一响，街上的雨便像少落了一拍。他守着巡夜的规矩，也认得几个绝不该留在簿上的名字。'},
  doctor:{name:'孙大夫',role:'百草堂的坐堂大夫',bio:'他守药屉、称药，也把没收诊金的方子压在最底下。他劝人发冷先坐会儿，不要忙着求一辈子的平安。'},
  shop:{name:'孙掌柜',role:'陰德紙扎鋪的掌柜',bio:'一针一线给纸衣缝好，他却常不肯写收件人的名字。和他说话前，可以先看看他做的纸衣和铺子里的旧账。'},
  shen:{name:'沈先生',role:'古镇学校的老师',bio:'最后一次放学后，沈先生还守着点名簿。学生小梁在上面留了一点没有被擦掉的字。'},
  jiang:{name:'船夫老蒋',role:'青雾渡口的守船人',bio:'船绳打着结。他记得哪盏灯从对岸来，但不总愿意告诉来客哪条船该回去。'},
  monk:{name:'智净',role:'旧寺和尚',bio:'他把雾里的朋友当作同伴，也给镇民递过第一炷香。若要明白他为什么还在这里，去看他留下的残经和旧手记。'},
  bride:{name:'红衣新娘',role:'东石拱桥上的等候者',bio:'她的脚步在雾里一前一后，红绳始终没有解下来。有人叫她新娘，但她早先也有自己的名字。'},
  echo:{name:'纸衣里的声音',role:'纸扎铺隔间的低声',bio:'灯影落对了地方，纸衣才会开口。她认得旧时的一种亮法，也记得自己不愿被写回什么地方。',works:[{id:'echo-shadow',name:'纸衣里的声音 · 现用剪影',file:'wandering-effigy.webp'}]}
 };
 const cg=[
  {id:'title-art',name:'《明灯传·极乐之梦》标题插画',file:'cinema-title.webp',kind:'画稿',intro:'现有封面原画，不是开场动画。'},
  {id:'intro-cg',name:'零点末班车',kind:'开场短片',film:'intro',file:'last-bus.webp',intro:'末班车停在子时。林小盏在门外听见，有人喊了她的名字。'},
  {id:'bridge-cg',name:'水面先行',kind:'鬼桥分镜试播',film:'bridge',file:'pano-bridge.webp',intro:'在鬼桥检查水影收录这段试播。'},
  {id:'ending-true',ending:'true',kind:'结局插画'},
  {id:'ending-normal',ending:'normal',kind:'结局插画'},
  {id:'ending-bad',ending:'bad',kind:'结局插画'}
 ];
 function preview(eng){return eng.debug?.active===true&&eng.debug?.artPreview===true}
 function profile(id){return sheets[id]||null}
 function scenes(eng){
  const endings=eng.data.endings||{};
  return cg.map(e=>{
   const ending=e.ending?endings[e.ending]:null;
   const available=!!(e.file||e.motion||ending?.art);
   const entitled=e.film?eng.codex.cinematics?.[e.film]===true:!e.ending||!!eng.codex.endings?.[e.ending]||eng.state.ending===e.ending;
   const open=available&&(preview(eng)||entitled);
   return {...e,name:e.name|| (open?ending?.title:'尚未见到的结局')||'结局插画',file:e.file||ending?.art,open,pending:!e.file&&!e.motion&&!ending?.art};
  });
 }
 root.LingfoArtCatalog={profile,scenes,preview};
})(typeof globalThis==='object'?globalThis:this);
