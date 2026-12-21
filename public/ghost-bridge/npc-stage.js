(function(root){
 'use strict';
 // Authored portraits from the current cast sheet. Roles keep a distinct face,
 // costume and lighting direction, rather than inheriting the gatekeeper's face.
 const roles={
  zhao:['赵师傅','zhao','warm',118,.70,'settle'],
  geng:['老耿','geng','rain',126,.24,'listen'],
  doctor:['孙大夫','doctor','warm',111,.21,'still'],
  shop:['孙掌柜','shop','red',138,.77,'settle'],
  shen:['沈先生','shen','cold',130,.32,'listen'],
  jiang:['老蒋','jiang','rain',130,.77,'drift'],
  monk:['智净','monk','warm',134,.22,'still'],
  bride:['南枝','bride','red',138,.78,'still'],
  echo:['纸人','echo-paper-person','red',120,.22,'paper']
 };
 const characters=Object.fromEntries(Object.entries(roles).map(([id,[name,asset,tint,height,light,beat]])=>[id,{id,name,src:'./art/cast/'+asset+'.webp',tint,height,light,beat}]));
 const table={zhao:'zhao',geng:'geng',doctor_talk:'doctor',paper_master:'shop',school_shen:'shen',boatman:'jiang',monk_conversation:'monk',bridge_bride:'bride',paper_npc_echo:'echo'};
 const spec=a=>characters[table[a?.id]]||null;
 const castFor=a=>spec(a)||characters[a?.portrait]||null;
 function make(doc,tag,cls){const el=doc.createElement(tag);el.className=cls;return el}
 function actor(asset,doc){
  const shot=make(doc,'span','actor-shot');
  shot.dataset.cast=asset.id;shot.dataset.tint=asset.tint;shot.dataset.beat=asset.beat;
  shot.style.setProperty('--actor-key',asset.light*100+'%');
  shot.style.setProperty('--actor-source','url("'+asset.src+'")');
  const image=make(doc,'img','actor-image');image.alt='';image.decoding='async';image.src=asset.src;
  const key=make(doc,'span','actor-key');const bounce=make(doc,'span','actor-bounce');
  shot.append(image,key,bounce);return shot;
 }
 function frame(asset,doc){
  const screen=make(doc,'div','cast-frame');screen.dataset.cast=asset.id;screen.dataset.tint=asset.tint;
  screen.setAttribute('aria-hidden','true');
  const depth=make(doc,'div','cast-depth');const glint=make(doc,'div','cast-glint');
  screen.append(depth,actor(asset,doc),glint);
  return screen;
 }
 function mount(button,asset,doc=button.ownerDocument){
  const stage=make(doc,'span','npc-stage');stage.dataset.cast=asset.id;stage.dataset.tint=asset.tint;stage.setAttribute('aria-hidden','true');
  button.classList.add('has-embodied');button.dataset.npc=asset.id;
  button.setAttribute('aria-label','与'+asset.name+'交谈');
  stage.style.setProperty('--npc-base',asset.height);
  const tag=make(doc,'span','npc-tag');tag.textContent=asset.name+' · 交谈';
  stage.append(actor(asset,doc),tag);button.append(stage);
  return stage;
 }
 const placement={
  paper_master:{u:.507,v:.525,h:.267,w:1.05,light:.67,place:'desk'},
  paper_npc_echo:{u:.492,v:.602,h:.365,w:.51,light:.71,place:'floor'},
  doctor_talk:{u:.365,v:.535,h:.265,w:1.02,light:.68,place:'desk'},
  zhao:{h:.195,w:1.07,light:.72,place:'desk'},
  geng:{h:.193,w:1.04,light:.72,place:'fog'},
  school_shen:{u:.593,v:.675,h:.29,w:1.02,light:.69,place:'desk'},
  boatman:{u:.165,v:.648,h:.255,w:1.1,light:.64,place:'rail'},
  bridge_bride:{h:.277,w:1.09,light:.69,place:'rail'},
  monk_conversation:{u:.55,v:.705,h:.28,w:1.04,light:.70,place:'rail'}
 };
 function stageWorld(a,asset,doc){
  const style=placement[a.id];if(!style)return null;
  const stage=make(doc,'div','world-actor');
  stage.dataset.cast=asset.id;stage.dataset.tint=asset.tint;stage.dataset.place=style.place;stage.hidden=true;
  stage.style.setProperty('--actor-exposure',style.light);
  stage.append(actor(asset,doc));return {style,stage};
 }
 const keeperPhoto='./art/cast/keeper.webp';
 root.LingfoNpcStage={spec,castFor,mount,frame,characters,keeperPhoto,stageWorld};
})(globalThis);
