(function(root){
 'use strict';
 const chars=Object.freeze(['召','照','昭','炤','暝','明']);
 const rows=[
  ['shop','front_bolt','拨一拨内门铜闩','bolt',.462,.477,'门闩回弹，像有人从另一侧松了手。'],
  ['shop','front_bell','轻推柜上的小铜铃','bell',.414,.498,'铃响一声。柜下跟着响了一声。'],
  ['shop','front_cup','转一转空茶盏','cup',.541,.521,'盏里没有茶，盏口却留着半圈湿痕。'],
  ['shop','front_tag','掀起柜沿的送扎牌','tag',.572,.588,'挂签背面的朱砂只有一行。','纸扎铺 · 送扎挂牌','送扎挂牌背面的朱砂','影要正，灯移到左；红衣要朝窗。不然它自己会转头。','燈居左　衣向窗'],
  ['shop_aisle','aisle_slip','拨开垂下的剪纸','fringe',.344,.312,'纸角沙沙擦过去，后方没有人。'],
  ['shop_aisle','aisle_rod','轻叩架上的旧竹骨','bamboo',.706,.462,'这根竹是空的，下头的影子却很实。'],
  ['shop_aisle','aisle_hem','翻一下纸衣的袖口','sleeve',.660,.700,'袖口里面有指纹，像刚从里面往外按过。'],
  ['shop_aisle','aisle_effigy','移灯查看红衣纸人的影子','figure',.515,.389,'红衣纸人同你一般高，旁边的灯能移到三个位置。','走纸隔间 · 红衣纸人','红衣纸人的投影','影纸缺了日旁。留下的是右上的「召」与下面的四点，原样抄回工作台。','召　灬'],
  ['shop_work','work_thread','松一松绷紧的线轴','spool',.701,.406,'红线只收回半寸，又被桌下的什么拉住。'],
  ['shop_work','work_paste','轻晃盛糨糊的瓷碗','bowl',.342,.414,'糨糊先向你这边晃，碗才动了一下。'],
  ['shop_work','work_rubbing','揭起压在案角的拓纸','rubbing',.438,.693,'桌上拓纸只留下一个偏旁，缺的地方是人为剜掉的。','工作台 · 半张拓纸','被挖去一半的字样','拓纸只剩左上的「日」；右上、下方皆缺，要拿隔间红衣的灯影补齐。','日　□　四點佚'],
  ['shop_work','work_lock','检查台脚的活字匣','lock',.667,.745,'锁舌磨到发白。台面刻着「补旧字，依原位」。','工作台 · 活字匣','活字匣中的旧底单','底单没给纸人写名字，只写了「送回后巷空屋，不许替人许愿」。','送回空屋　勿替許願']
 ];
 const objects={},actions={};
 for(const [room,key,label,shape,u,v,description,title,noteTitle,note,mark] of rows){
  const id='paper_touch_'+key,noteId=id+'_note',kind=title?'detail':'ambient';
  const physicalNote=title?{id:noteId,title:noteTitle,text:note}:undefined;
  objects[id]={id,room,key,label,shape,u,v,description,title,note:physicalNote,mark,kind};
  (actions[room]||=[]).push({id,label,u,v,kind:'search',workshop:true,physicalNote});
 }
 const id=key=>'paper_touch_'+key;
 const flag=name=>'seen:'+id(name);
 const known=name=>'seen:'+id(name)+'_note';
 const choice=(label,text,need,effect)=>({label,text,need,...(effect?{effect}:{})});
 actions.shop.push({id:'paper_npc_sun',label:'跟孙掌柜聊两句',title:'孙掌柜 · 门后的闲话',kind:'talk',portrait:'shop',paperNpc:true,u:.521,v:.415,
  text:'孙掌柜把针尖从纸手里抽出来，又给它纳了一针。你问他是在等谁，他说：「我没等。是这间铺子在等。」',
  lines:[
   {need:[flag('work_lock')],text:'孙掌柜看了一眼你手里的底单，给它让了个地方。「这单没写名字。你打算在那儿写谁？」'},
   {need:[known('aisle_effigy')],text:'你提起纸人怎么会转头，他捏住针，停了老半天。「它没回头。它只是又站回以前等车的地方。」'},
   {need:[known('front_tag')],text:'他看见你把旧挂牌翻了回来，不再用袖子挡住喉结。「靠窗那盏灯最好。人走了，光还给它留着。」'}
  ],
  choices:[
   choice('问他灯影为什么不完整','「我怕字刻全了，会有人当成许愿的路。」他朝隔间看过去，「你先看挂牌，再自己去照。别让我替你认字。」'),
   choice('问他以前把纸衣送给谁','他想起一些人，先把嘴张开，又一个名字也没说。「给没来得及领的人。后来是有人领了，我却没见他们穿。」'),
   choice('告诉他：空白就留空白','他拿剪刀剪掉底单上最后一根红线。「也好。让她这回空着手走。」',[flag('work_lock'),'!flag:paper_side_trade','!flag:paper_side_mercy'],{flags:['paper_side_mercy'],trust:1}),
   choice('问他能不能拿空白底单换一杯茶','他把茶放到你手边，底单却没有收。「茶归你，名字不抵。」',[flag('work_lock'),'!flag:paper_side_trade','!flag:paper_side_mercy'],{give:['item_tea'],flags:['paper_side_trade']})
  ]});
 actions.shop_aisle.push({id:'paper_npc_echo',label:'听纸衣里的人说话',title:'纸衣后的低声',kind:'talk',paperNpc:true,u:.414,v:.454,
  need:[known('aisle_effigy')],hint:'隔间没有声音。也许光照到它以前站过的位置，才会有人开口。',
  text:'纸不知道该怎么喘气，鼓了一下，再鼓一下。「你能不能把灯留在那里？我娘认得这个亮法。」',
  lines:[{need:[flag('work_lock')],text:'「你没在那张纸上填我。」红袖垂了下来，「那我还能等一下。」'}],
  choices:[
   choice('答她：灯就留在这里','那声音不再央求你。衣架轻响，一根竹条不再敲着墙。',[],{flags:['paper_echo_reassured'],sanity:4}),
   choice('问她还记不记得自己的名字','「记得。」纸后静了一阵，「但我不是让你写回去的。」')
  ]});
 const isSilhouette=(lamp,pose)=>lamp==='left'&&pose==='window';
 const infer=(char,seen)=>seen[id('aisle_effigy')+'_note']&&seen[id('work_rubbing')+'_note']&&char==='照';
 function probe(key){return objects[id(key)]}
 root.LingfoWorkshop={actions,objects,probe,id,chars,isSilhouette,infer};
 if(typeof module==='object')module.exports=root.LingfoWorkshop;
})(typeof globalThis==='object'?globalThis:this);
