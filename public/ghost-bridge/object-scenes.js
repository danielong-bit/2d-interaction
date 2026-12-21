(function(root){
 'use strict';
 const scenes={
  cushion:{kind:'cushion',title:'佛像下 · 空蒲团',cover:'掀开蒲团',at:[50,59],takeAt:[52,64],take:'拾起油纸包',hint:'蒲草边缘有新折痕。',empty:'下方只剩蒲草留下的湿印。',sound:'蒲草擦过石板。',found:'已拾取油纸包。你把蒲团轻轻放回原处。',readTitle:'油纸包上的朱批',note:'湿门槛、柱根、空蒲团。朱砂沿着三处压痕一路向里渗。先挡门槛，再按住柱根，最后封蒲团。'},
  counter:{kind:'drawer',title:'前柜 · 零钱抽屉',cover:'拉开抽屉',at:[50,60],takeAt:[45,68],take:'拿起旧铜钱',hint:'铜环冰凉，柜沿有抓过的痕迹。',empty:'收条仍留在抽屉里。',sound:'木轨在下面摩擦。',found:'旧铜钱已放进行囊。',readTitle:'空白收条',note:'抬头一栏没有名字，末尾写着「谁填名，纸人便送谁家」。'},
  shrine:{kind:'drawer',title:'纸扎神龛 · 雕花暗屉',cover:'拉开雕花暗屉',at:[50,60],takeAt:[47,68],take:'拾取铁钥匙与黄符',underAt:[76,46],under:'查看抽屉后壁',readTitle:'划在抽屉后壁的字',note:'放学后，后铁门见。红褐笔画渗进了木头，旁边另画着一枚缺口铁钥。',hint:'雕花暗屉松开了，铜柄还在轻颤。',empty:'钉眼底还黏着一抹朱砂。',sound:'一声空响，像放学铃。',found:'铁钥匙与黄符已收下。'},
  bed:{kind:'bed',title:'林家旧卧房 · 绣枕与床沿',cover:'掀起旧绣枕',at:[50,39],takeAt:[48,45],take:'拾起枕下的止血散',underAt:[61,83],under:'俯身看床底',readTitle:'床板背面的字',note:'雨先湿瓦，灯方可点。字迹只有前半句，和喜堂供席下的木牌同一个笔锋。',hint:'枕面旧得起毛，床幔却动了一下。',empty:'枕头底下只剩一圈压痕。',sound:'旧棉布轻响，像有人在另一侧翻身。',found:'止血散已收下，枕头落回原位。'}
 };
 function createState(wasTaken=false){
  let shown=false,taken=!!wasTaken,extra=false,reading=false;
  return {
   lift(){shown=!shown;extra=false;reading=false;return shown},
   pickup(collect){
    if(!shown||taken||extra)return false;
    if(!collect?.())return false;
    taken=true;return true;
   },
   restore(){shown=false;extra=false;reading=false},
   peek(){extra=!extra;reading=false;return extra},
   read(){reading=!reading;return reading},
   get state(){return {shown,taken,extra,reading}}
  };
 }
 function mount(parent,{action,already,collect,onClose,onRead=()=>{},reduced=()=>false,doc=root.document}){
  const spec=scenes[action.physical],art=root.LingfoObjectArt?.draw(spec?.kind);
  if(!spec||!art)return false;
  const el=(tag,name,text)=>{const e=doc.createElement(tag);if(name)e.className=name;if(text)e.textContent=text;return e};
  const state=createState(already),wrapper=el('section','os-world');wrapper.dataset.kind=spec.kind;wrapper.dataset.variant=action.physical;
  const plate=el('div','os-frame');plate.innerHTML=art;wrapper.append(plate);
  const help=el('p','os-status',spec.hint);help.setAttribute('role','status');help.setAttribute('aria-live','polite');
  const btn=(cls,label,call,at)=>{
   const b=el('button',cls,at?'':label);b.type='button';b.setAttribute('aria-label',label);
   if(at){b.style.left=at[0]+'%';b.style.top=at[1]+'%';b.append(el('span','os-ring'),el('span','os-caption',label));}
   b.addEventListener('click',call);(at?plate:wrapper).append(b);return b;
  };
  const note=el('aside','os-reading');note.dataset.clue=spec.kind==='cushion'||action.physical==='counter'?'paper':'sight';note.hidden=true;note.append(el('b','',spec.readTitle),el('p','',spec.note));
  const stopRead=el('button','os-note-close','收起');stopRead.type='button';stopRead.onclick=()=>{state.read();paint();read.focus()};note.append(stopRead);
  wrapper.append(note,help);
  const exit=btn('os-exit','退回原处',onClose);
  const lift=btn('os-hot os-lift',spec.cover,()=>{
   state.lift();const {shown,taken}=state.state;help.textContent=shown?(taken?spec.empty:spec.sound):spec.hint;paint();
  },spec.at);
  const take=btn('os-hot os-take',spec.take,()=>{
   if(!state.pickup(collect))return;
   help.textContent=spec.found;paint();lift.focus({preventScroll:true});
   if(spec.kind==='cushion'){
    const finish=()=>{if(!wrapper.isConnected)return;state.restore();paint();};
    if(reduced())finish();else root.setTimeout(finish,620);
   }
  },spec.takeAt);
  const peek=spec.under?btn('os-hot os-extra',spec.under,()=>{
   state.peek();help.textContent=state.state.extra?(spec.kind==='bed'?'床板下有几道擦不掉的笔画。':'木板上压着干涸的字。'):spec.hint;paint();
  },spec.underAt):null;
  const read=btn('os-hot os-read',spec.readTitle,()=>{state.read();paint();if(!note.hidden){onRead();stopRead.focus()}},spec.kind==='bed'?[49,76]:spec.kind==='drawer'?[66,69]:[60,70]);
  function paint(){
   const r=state.state;wrapper.dataset.reveal=String(r.shown);wrapper.dataset.taken=String(r.taken);wrapper.dataset.extra=String(r.extra);
   lift.hidden=r.extra;take.hidden=!r.shown||r.taken||r.extra;
   if(peek){peek.hidden=spec.kind==='drawer'&&!r.shown;peek.setAttribute('aria-label',r.extra?'退回物件前':spec.under);
    const label=peek.querySelector('.os-caption');if(label)label.textContent=r.extra?'退回物件前':spec.under;}
   note.hidden=!r.reading;
   read.hidden=!((spec.kind==='bed'&&r.extra)||(action.physical==='shrine'&&r.extra)||(action.physical==='counter'&&r.shown)||(spec.kind==='cushion'&&r.shown));
   lift.setAttribute('aria-label',r.shown?'把物件归位':spec.cover);
   const label=lift.querySelector('.os-caption');if(label)label.textContent=r.shown?'把物件归位':spec.cover;
  }
  paint();parent.append(wrapper);return {exit,state};
 }
 root.LingfoObjectScenes={scenes,createState,mount};
 if(typeof module==='object')module.exports=root.LingfoObjectScenes;
})(typeof globalThis==='object'?globalThis:this);
