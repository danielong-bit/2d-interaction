(function(root){
 'use strict';
 const characters={
  zhao:{x:50,y:0,name:'赵师傅',tint:'warm',height:116},
  geng:{x:100,y:0,name:'老耿',tint:'cold',height:124},
  doctor:{x:0,y:50,name:'孙大夫',tint:'warm',height:108},
  shop:{x:50,y:50,name:'孙掌柜',tint:'warm',height:136},
  shen:{x:100,y:50,name:'沈先生',tint:'cold',height:131},
  jiang:{x:0,y:100,name:'老蒋',tint:'cold',height:126},
  monk:{x:50,y:100,name:'智净',tint:'warm',height:132},
  bride:{x:100,y:100,name:'红衣新娘',tint:'cold',height:124},
  echo:{file:'wandering-effigy.webp',name:'纸衣里的声音',tint:'cold',height:117}
 };
 const table={zhao:'zhao',geng:'geng',doctor_talk:'doctor',paper_master:'shop',school_shen:'shen',boatman:'jiang',monk_conversation:'monk',bridge_bride:'bride',paper_npc_echo:'echo'};
 function spec(action){
  const id=table[action?.id];
  return id?{id,...characters[id]}:null;
 }
 function mount(button,asset,doc=button.ownerDocument){
  const stage=doc.createElement('span');stage.className='npc-stage';
  stage.dataset.cast=asset.id;stage.dataset.tint=asset.tint;stage.setAttribute('aria-hidden','true');
  button.classList.add('has-embodied');button.dataset.npc=asset.id;
  button.setAttribute('aria-label','与'+asset.name+'交谈');
  stage.style.setProperty('--npc-base',asset.height);
  if(asset.file){const img=doc.createElement('img');img.alt='';img.src='./art/'+asset.file;img.className='npc-cutout';stage.append(img)}
  else {
   const deck=doc.createElement('i');deck.className='npc-atlas';
   deck.style.backgroundPosition=asset.x+'% '+asset.y+'%';
   stage.append(deck);
  }
  const tag=doc.createElement('span');tag.className='npc-tag';tag.textContent=asset.name+' · 交谈';
  stage.append(tag);button.append(stage);
  return stage;
 }
 root.LingfoNpcStage={spec,mount,characters};
})(typeof globalThis==='object'?globalThis:this);
