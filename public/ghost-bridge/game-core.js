(function (root) {
  'use strict';
  const KEY='lingfo-full-campaign-v1', PROFILE='lingfo-full-codex-v1', cats=20, endingNames=['true','normal','bad'];
  const passport=['item_monk_sutra','item_monk_confession','item_monk_map'];
  const sacred=['item_bronze_ruler','item_red_umbrella','item_cat_bell','item_oil_lamp'];
  const remedies={item_tea:[0,21,0],item_lamp_oil:[23,0,0],item_healing_powder:[0,3,32],item_herbal_soup:[8,20,18]};
  const fieldItems=Object.freeze([...sacred,...Object.keys(remedies)]);
  root.LingfoFieldItems=fieldItems;
  const defaults={item_oil_lamp:'老式黄铜油灯',item_bronze_ruler:'残缺青铜法尺',item_red_umbrella:'驱邪红纸伞',item_cat_bell:'黑猫引灵铃'};
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), wrap=(x)=>((x%360)+360)%360;
  const map=(val)=>val&&typeof val==='object'&&!Array.isArray(val)?val:{};
  const owns=(x,k)=>Object.hasOwn(x,k);
  const response=(ok,message='',dialog)=>({ok,message,...(dialog?{dialog}:{})});
  const chapters=root.LingfoActs||[];
  const nodes=chapters.flatMap(c=>c.nodes||[]).map(n=>{
    const extra=[...(root.LingfoTraces?.actions[n.id]||[]),...(root.LingfoWorkshop?.actions[n.id]||[]),...(root.LingfoStoryThread?.actions[n.id]||[])];
    const camera=root.LingfoTownGuide?.mode(n.id);
    return [n.id,camera||extra.length?{...n,...(camera?{camera,flat:camera==='fixed'}:{}),actions:[...(n.actions||[]),...extra]}:n];
  });
  const data={nodes:Object.fromEntries(nodes),
    items:Object.assign({},defaults,...chapters.map(c=>c.items||{})),
    endings:Object.assign({},...chapters.map(c=>c.endings||{}))};
  function fresh(){
    return {room:'gate',act:1,yaw:data.nodes.gate?.yaw??180,vision:false,yang:86,sanity:90,hp:100,trust:0,
      items:{item_oil_lamp:1},used:{},hotbar:['item_oil_lamp',null,null,null,null],flags:{gate_tied:true},memories:{},seen:{},visited:{gate:true},visits:{gate:1},equipped:'item_oil_lamp',
      ending:null,sound:false,lastCat:0,age:0,shownIntro:false};
  }
  function sanitize(raw){
    const s=fresh();
    try {
      const p=typeof raw==='string'?JSON.parse(raw):raw;
      if(!p||typeof p!=='object')return s;
      s.room=owns(data.nodes,p.room)?p.room:s.room;
      for(const [k,lim] of Object.entries({act:[1,5],yaw:[0,360],yang:[0,100],sanity:[0,100],hp:[0,100],trust:[-30,30],lastCat:[0,2e9],age:[0,2e9]})){
        if(typeof p[k]==='number'&&Number.isFinite(p[k]))s[k]=clamp(p[k],...lim);
      }
      for(const k of ['vision','sound','shownIntro'])s[k]=p[k]===true;
      for(const k of ['flags','seen','visited']){
        s[k]=Object.fromEntries(Object.entries(map(p[k])).filter(([id,x])=>id.length<120&&x===true));
      }
      s.memories=Object.fromEntries(Object.entries(map(p.memories)).filter(([id,v])=>
        id.length<120&&typeof v?.title==='string'&&typeof v?.text==='string').slice(0,30).map(([id,v])=>[id,{title:v.title.slice(0,180),text:v.text.slice(0,1600)}]));
      s.items={item_oil_lamp:1,...Object.fromEntries(Object.entries(map(p.items)).filter(([id,v])=>
        owns(data.items,id)&&Number.isFinite(v)&&v>0).map(([id,v])=>[id,clamp(Math.floor(v),1,99)]))};
      s.used=Object.fromEntries(Object.entries(map(p.used)).filter(([id,v])=>owns(data.items,id)&&Number.isFinite(v)&&v>0).map(([id,v])=>[id,clamp(Math.floor(v),1,99)]));
      s.visits=Object.fromEntries(Object.entries(map(p.visits)).filter(([id,v])=>owns(data.nodes,id)&&Number.isFinite(v)&&v>0).map(([id,v])=>[id,clamp(Math.floor(v),1,100000)]));
      for(const id of Object.keys(s.visited))if(owns(data.nodes,id))s.visits[id] ||= 1;
      s.visits[s.room] ||= 1;
      if(Array.isArray(p.hotbar)){
        const mapped=new Set();
        s.hotbar=Array.from({length:5},(_,i)=>{const id=p.hotbar[i];if(typeof id!=='string'||!fieldItems.includes(id)||mapped.has(id))return null;mapped.add(id);return id;});
      }
      s.equipped=s.items[p.equipped]&&sacred.includes(p.equipped)?p.equipped:s.equipped;
      s.ending=endingNames.includes(p.ending)?p.ending:null;
      s.visited[s.room]=true;
      // Old v1 saves had no cord. Never send an existing town visit back to the prologue.
      if(s.act>1||s.flags.gate_unbound||Object.keys(s.visited).some(id=>id!=='gate'&&owns(data.nodes,id)))delete s.flags.gate_tied;
    }catch{}
    return s;
  }
  function createSession(storage){
    let s=fresh(),timer=null,codex={memories:{},endings:{},scenes:{},people:{},cinematics:{}};
    try{
      s=sanitize(storage?.getItem(KEY));
      const old=map(JSON.parse(storage?.getItem(PROFILE)||'{}'));
      codex={memories:map(old.memories),endings:map(old.endings),scenes:map(old.scenes),people:map(old.people),cinematics:map(old.cinematics)};
    }catch{}
    const room=()=>data.nodes[s.room]||data.nodes.gate;
    const save=()=>{
      Object.assign(codex.memories,s.memories);Object.assign(codex.scenes,s.visited);
      if(s.ending)codex.endings[s.ending]=true;
      try{storage?.setItem(KEY,JSON.stringify(s));storage?.setItem(PROFILE,JSON.stringify(codex))}catch{}
    };
    function flush(){if(timer!==null){clearTimeout(timer);timer=null;save()}}
    const lazySave=()=>{
      if(!storage||timer||typeof setTimeout!=='function')return;
      timer=setTimeout(()=>{timer=null;save()},160);
    };
    function allow(rules){
      if(!rules||!rules.length)return true;
      if(typeof rules==='string')rules=[rules];
      if(!Array.isArray(rules))return false;
      return rules.every(rule=>{
        if(Array.isArray(rule))return rule.some(x=>allow([x]));
        if(typeof rule!=='string')return false;
        if(rule[0]==='!')return !allow(rule.slice(1));
        if(rule==='vision')return s.vision;
        const [type,id,n]=rule.split(':');
        if(type==='flag')return !!s.flags[id];
        if(type==='item')return s.items[id]>=(Number(n)||1);
        if(type==='act')return s.act>=Number(id);
        if(type==='trust')return s.trust>=Number(id);
        if(type==='memories')return Object.keys(s.memories).length>=Number(id);
        if(type==='seen')return !!s.seen[id];
        return false;
      });
    }
    function adjust(yang=0,sanity=0,hp=0){
      const limit=s.room==='hall'?0:1;
      s.yang=clamp(s.yang+yang,limit,100);s.sanity=clamp(s.sanity+sanity,limit,100);s.hp=clamp(s.hp+hp,1,100);
      if(s.sanity<=1||s.yang<=1)s.vision=false;
    }
    function effect(e,token){
      if(!e||token&&s.seen[token])return '';
      for(const id of e.take||[]){if(id==='item_oil_lamp'||!s.items[id])continue;s.used[id]=clamp((s.used[id]||0)+1,1,99);if(s.items[id]>1)s.items[id]--;else delete s.items[id];}
      for(const id of e.give||[]){if(owns(data.items,id))s.items[id]=clamp((s.items[id]||0)+1,1,sacred.includes(id)?1:99)}
      for(const id of e.flags||[])s.flags[id]=true;
      if(e.act)s.act=Math.max(s.act,clamp(e.act,1,5));
      for(const m of (Array.isArray(e.memory)?e.memory:e.memory?[e.memory]:[])){
        if(m?.id)s.memories[m.id]={title:m.title,text:m.text};
      }
      s.trust=clamp(s.trust+(e.trust||0),-30,30);
      adjust(e.yang,e.sanity,e.hp);
      if(!s.items[s.equipped])s.equipped='item_oil_lamp';
      if(token)s.seen[token]=true;
      save();return e.notice||'';
    }
    // All entry points (scene, index, keys, and the optional hints) use the same exit needs.
    function finishArrivalFilm(){
      if(s.room!=='gate'||!s.flags.gate_tied||s.flags.gate_keeper_gone)return false;
      s.flags.gate_keeper_gone=true;save();return true;
    }
    function arrival(move){
      const f=s.flags;
      if(s.ending||s.room!=='gate'||!f.gate_tied)return response(false,'横闩已落。');
      switch(move){
        case 'ask':f.gate_asked=true;break;
        case 'ticket':f.gate_ticket=true;break;
        case 'stone':f.gate_stone=true;break;
        case 'turn':
          if(!f.gate_ticket&&!f.gate_stone)return response(false,'纸背粘紧了。凳上的旧票也有这样的缺口，墙根还有一小段线。');
          f.gate_back=true;break;
        case 'free':
          if(!f.gate_back)return response(false,'线结藏在纸背。');
          f.gate_free=true;break;
        case 'name':return response(false,'刚碰到名字，那根线就勒住了我的手。我赶紧缩了回来。');
        case 'return':
          if(!f.gate_free)return response(false,'线头还穿在「名」字里。轻轻挑起来试试。');
          delete f.gate_tied;
          f.gate_unbound=true;s.act=Math.max(2,s.act);
          break;
        default:return response(false,'');
      }
      save();return response(true);
    }
    function go(to){
      if(s.ending)return response(false,'本周目已结束，可以重新入镇。');
      const destination=room()?.exits?.find(x=>x.to===to&&allow(x.need));
      if(!destination){
        const x=room()?.exits?.find(e=>e.to===to);
        return response(false,x?.blocked||'这条路现在还过不去。');
      }
      if(!owns(data.nodes,to))return response(false,'此处没有相通的路。');
      const from=s.room;
      s.room=to;s.visited[to]=true;s.visits[to]=clamp((s.visits[to]||0)+1,1,100000);
      const target=room();
      s.yaw=wrap(target.fromYaw?.[from]??target.yaw??180);
      if(s.vision)adjust(s.equipped==='item_red_umbrella'?-.4:-.8,-.35);
      save();return response(true,target.arrival||'');
    }
    const action=(id)=>room()?.actions?.find(x=>x.id===id);
    function interact(id){
      if(s.ending)return response(false,'这场梦已经结束。');
      const a=action(id);
      if(!a)return response(false,'这里没有可调查的东西。');
      if(a.trace||a.workshop)return response(true,'',a);
      if(!allow(a.need))return response(false,a.hint||'线索还不够。');
      if(typeof a.portrait==='string'&&!codex.people[a.portrait]){codex.people[a.portrait]=true;save();}
      const solved=s.seen[a.id]&&(a.kind==='puzzle'||a.once);
      if(solved)return response(true,'已记录。',{...a,completed:true,replay:true,choices:undefined,puzzle:undefined});
      if(['read','use','trade'].includes(a.kind)&&!a.choices){
        const msg=effect(a.effect,a.repeat?undefined:a.id);
        if(!a.effect){s.seen[a.id]=true;save();}
        return response(true,msg,a.text||a.art?{...a,completed:!!a.effect&&!a.repeat}:undefined);
      }
      if(a.id==='geng'&&s.flags.gate_unbound){
        const text=s.flags.ledger_read?'他看见那张残页，拿锣挡住了雨。「林家门廊朝河。进喜堂前，先想想，谁在等你开口？」':
          '「喜宴？」老耿把锣翻过来给我看，里面绷着一根跟门口一样的红线。「去北口右边那条巷子。斜着提灯，直照可什么也看不见。」';
        return response(true,'',{...a,text});
      }
      if(a.id==='paper_master'){
        const text=s.seen.paper_touch_work_lock?'他把账本平放，终于露出喉头那道红印。「你找到底单了。空着的那一栏，我不敢填。你呢？」':
          s.flags.gate_unbound&&!s.flags.ledger_read?'他盯着我指上的勒痕。「迎客？谁这么告诉你的？沿牌坊右边进暗巷，灯低些，你会认出自己的姓。」':a.text;
        return response(true,'',{...a,text});
      }
      if(a.id==='bridge_bride'){
        const text=s.flags.seal_2?'她把脚从红鞋里抽出来。水上终于只剩她一个人的倒影。「这回，让我自己走吧。」':
          s.flags.bride_heard?'「还叫得出我的名字吗？」她往桥边挪了半步。这回水下的影子停住，等她先走。':
          s.flags.bride_lantern_hint?'她坐在石栏上，轻轻踢了踢鞋尖。「白灯亮过了吗？我在这儿瞧不见那头。」':a.text;
        return response(true,'',{...a,text});
      }
      return response(true,'',a.paperNpc?{...a,text:a.lines.find(l=>allow(l.need))?.text||a.text}:a);
    }
    function notePhysical(id){
      const a=action(id),note=a?.physicalNote;
      if(s.ending||!(a?.physical||a?.trace)||!note?.id||!allow(a.need)||(a.trace&&a.puzzle&&!s.seen[id]))return response(false,'还不能辨清这处字迹。');
      if(!s.seen[note.id]){s.seen[note.id]=true;save();}
      return response(true,'已将字迹记入手记。');
    }
    function paperObject(id,command,value){
      const a=action(id),p=root.LingfoWorkshop?.objects[id];
      if(!a?.workshop||!p||s.ending)return response(false,'物件不在眼前。');
      if(command==='read'){
        if(!p.note||p.key==='aisle_effigy'&&!root.LingfoWorkshop.isSilhouette(value?.lamp,value?.pose)||
           p.key==='work_lock'&&!s.seen[id])return response(false,'还看不清里面的字。');
        if(!s.seen[p.note.id]){s.seen[p.note.id]=true;save();}
        return response(true,'已记进手记。');
      }
      if(p.key!=='work_lock')return response(false,'这里没有锁。');
      if(command==='unlock'){
        if(s.seen[id])return response(true,'活字匣已经打开。');
        if(!s.seen[root.LingfoWorkshop.id('aisle_effigy')+'_note']||!s.seen[root.LingfoWorkshop.id('work_rubbing')+'_note'])
          return response(false,'掌心一滑。得先辨清隔间的灯影和案上的残拓。');
        if(!root.LingfoWorkshop.infer(value,s.seen))return response(false,'字轮回弹。对照「日」的位置，以及影里剩下的笔画。');
        effect({},id);return response(true,'字轮咔哒一响，匣门弹开。');
      }
      const token=id+'_reward';
      if(command==='take'&&s.seen[id]&&!s.seen[token]){
        effect({give:['item_lamp_oil']},token);return response(true,'收下压着底单的松脂灯油。');
      }
      return response(false,'里面没有可取的东西。');
    }
    function collectTrace(id){
      const a=action(id),lock=root.LingfoTraces?.locks[id],token=id+'_reward';
      if(s.ending||!a?.trace||!lock||!s.seen[id]||s.seen[token])return response(false,'匣里没有可拿的东西。');
      return response(true,effect({give:[lock.item],notice:'已收下 '+data.items[lock.item]+'。'},token));
    }
    function inferEvidence(id,values){
      const api=root.LingfoEvidence,c=api?.cases[id];
      if(s.ending||!c)return response(false,'今夜的手札不能再添这页。');
      const status=api.verify(c,s,data,values);
      if(status==='incomplete')return response(false,'还有没有拿到的证据，先去现场找。');
      if(status!=='correct')return response(false,'这组字没有对上，试着对照证据的位置和顺序。');
      if(!s.seen['inference_'+id]){s.seen['inference_'+id]=true;save()}
      return response(true,'手札已记下一条推论，机关仍要回现场亲手试。');
    }
    function ending(intent){
      const k=(intent==='stay'||s.yang<=0||s.sanity<=0)?'bad':intent==='break'&&
        passport.every(i=>s.items[i]>0)&&Object.keys(s.memories).length>=6&&s.flags.seal_3?'true':'normal';
      s.ending=k;s.vision=false;save();
      return response(true,'',{...data.endings[k],kind:'ending',ending:k});
    }
    function choose(id,index){
      if(s.ending)return response(false,'这场梦已经结束。');
      const a=action(id),ch=a?.choices?.[index];
      if(!ch||!allow(a.need)||!allow(ch.need))return response(false,'这个选项还不能用。');
      const token=typeof ch.once==='string'?ch.once:(ch.once===true||ch.effect&&!ch.repeat)?a.id+'#'+index:undefined;
      if(token&&s.seen[token])return response(false,'这件事已经决定。');
      const message=effect(ch.effect,token)||ch.text||'';
      if(token&&!s.seen[token]){s.seen[token]=true;save();}
      if(ch.end)return ending(ch.end);
      const dialog={...a,text:ch.text||a.text,selection:index};
      return response(true,message,dialog);
    }
    function answer(id,input){
      if(s.ending)return response(false,'这场梦已经结束。');
      const a=action(id);
      if(!a?.puzzle||!allow(a.need))return response(false,a?.hint||'机关还不能动。');
      if(s.seen[id])return response(true,'机关已打开。',{...a,completed:true,puzzle:undefined});
      const expected=a.puzzle.answer||[],values=Array.isArray(input)?input:[input];
      const correct=values.length===expected.length&&expected.every((v,j)=>String(v)===String(values[j]));
      if(!correct){
        adjust(s.act>=4?-3:-1,s.act>=3?-3:-2,s.act>=4?-2:0);save();
        return response(false,a.puzzle.fail||'纹路没有对上。再看看手记中的线索。');
      }
      const msg=effect(a.effect,id)||a.success||'机关松开了。';
      s.seen[id]=true;save();
      return response(true,msg,{...a,text:(a.success||msg)+(a.result?'\n'+a.result:''),completed:true,puzzle:undefined});
    }
    function tick(seconds){
      if(!s.vision||s.ending)return;
      const t=clamp(Number(seconds)||0,0,2);
      adjust(-t*(s.equipped==='item_red_umbrella'?.18:.4),-t*.26);
      lazySave();
    }
    function cat(){
      const now=Date.now()/1000,elapsed=now-s.lastCat;
      if(elapsed<cats)return response(false,`玄猫甩甩尾巴。再等 ${Math.ceil(cats-elapsed)} 秒。`);
      s.lastCat=now;adjust(s.equipped==='item_cat_bell'?17:11,18,5);
      const goal=s.flags.gate_tied?'玄猫没去抓晃动的红线。它在凳上扒了两下，又闻了闻墙根。':room()?.cat||[
        '猫瞳映出墙上的三处暖痕。那不是阳光。',
        '黑猫闻了闻旧纸，脚下转向一座仍留着家人气味的老宅。',
        '它在铁门前停住，听校墙后两只空茶盏碰响。',
        '桥对岸有风。它朝白灯望去，又回头看了一眼古刹。',
        '它的铃碰响佛龛边那只空茶盏。你可以先回镇上找回遗漏的故事，再回来听那一声回响。'
      ][clamp(s.act-1,0,4)];
      save();return response(true,goal);
    }
    return {get state(){return s},get codex(){return codex},data,room,allow,go,arrival,finishArrivalFilm,interact,choose,answer,
      flush,
      solveMusic(notes){
        if(s.ending||!s.items.item_music_box)return response(false,'还没有取得八音盒。');
        if(s.flags.rain_music_open||s.items.item_post_key||s.seen.music_solution)return response(false,'暗格已经空了。');
        if(!Array.isArray(notes)||notes.length!==4||!['rain','bell','cat','rain'].every((note,i)=>note===notes[i]))
          return response(false,'簧片颤了两下，又静了。再读一遍盒底的刻字。');
        effect({flags:['rain_music_open'],give:['item_post_key']},'music_solution');
        return response(true,'暗格弹开。拿到了梅花铜钥，可以去十字路口查看梅花寄存柜。');
      },
      consume(id){if(!remedies[id]||!s.items[id])return response(false,'没有可用的补给。');if(s.ending)return response(false,'这场梦已经结束。'); const [yang,sanity,hp]=remedies[id];effect({take:[id],yang,sanity,hp});return response(true,'使用：'+data.items[id]);},
      isConsumable(id){return !!remedies[id];},
      restart(){const sound=s.sound;s=fresh();s.sound=sound;save();return response(true,'零点末班车再次靠站。')},
      equip(id){if(!sacred.includes(id)||!s.items[id])return response(false,'这件物品不能装备。');s.equipped=id;save();return response(true,'已装备：'+data.items[id]);},
      toggleVision(){
        if(s.ending)return response(false,'这场梦已经结束。');
        if(!s.vision&&s.yang<3)return response(false,'灯快灭了。先摸摸玄猫，定一定神。');
        s.vision=!s.vision;if(s.vision){s.flags.spirit_seen=true;adjust(-.4,-.4);}
        save();return response(true,s.vision?'猫瞳里浮出另一座镇。':'灯焰归于暖黄。');
      },
      tick,cat,notePhysical,collectTrace,paperObject,inferEvidence,setYaw(yaw){if(Number.isFinite(yaw)){s.yaw=wrap(yaw);lazySave()}},
      setSound(on){s.sound=!!on;save()},
      markIntro(){s.shownIntro=true;save()},
      markFilm(id){if(!root.LingfoRoughCG?.films[id]||codex.cinematics[id])return false;codex.cinematics[id]=true;save();return true},
      save};
  }
  let store;try{store=root.localStorage}catch{}
  // Keep all existing UI consumers on a single facade. The rehearsal session
  // owns its state, codex and timers, and has no access to the real storage.
  const player=createSession(store);
  let sandbox=null,artPreview=false;
  const debug={
    get active(){return sandbox!==null},
    get artPreview(){return !!sandbox&&artPreview},
    unlockArt(){if(!sandbox)return false;artPreview=true;return true},
    toggle(){
      artPreview=false;
      if(sandbox){sandbox.flush();sandbox=null;return false}
      player.flush();
      const snapshot={[KEY]:JSON.stringify(player.state),[PROFILE]:JSON.stringify(player.codex)};
      sandbox=createSession({getItem:key=>snapshot[key],setItem:(key,value)=>{snapshot[key]=value}});
      return true;
    },
    jump(id){
      if(!sandbox||!owns(data.nodes,id))return false;
      const s=sandbox.state;
      if(id!=='gate')delete s.flags.gate_tied;
      s.room=id;s.ending=null;s.yaw=data.nodes[id].yaw??180;s.visited[id]=true;s.visits[id]=(s.visits[id]||0)+1;
      sandbox.save();return true;
    },
    investigations(){
      if(!sandbox)return [];
      return Object.values(data.nodes).flatMap(n=>(n.actions||[]).filter(a=>a.physical||a.trace||root.LingfoWorkshop?.objects[a.id]?.kind==='detail').map(a=>({room:n.id,place:n.title,id:a.id,label:a.label,lock:!!a.puzzle})));
    },
    openInvestigation(roomId,id){
      if(!sandbox||!owns(data.nodes,roomId))return false;
      const a=data.nodes[roomId].actions?.find(a=>a.id===id&&(a.physical||a.trace||root.LingfoWorkshop?.objects[a.id]?.kind==='detail'));
      if(!a)return false;
      // This shortcut prepares only the isolated rehearsal state.
      const s=sandbox.state;
      if(!sandbox.allow(a.need)){
        if(a.id!=='shop_drawer')return false;
        s.flags.paper_lock_open=true;
      }
      debug.jump(roomId);
      for(const key of [a.id,a.physicalNote?.id,...(a.trace||a.workshop?[id+'_reward']:[])])if(key)delete s.seen[key];
      sandbox.save();
      return true;
    },
    conversations(){
      if(!sandbox)return [];
      return Object.values(data.nodes).flatMap(n=>(n.actions||[]).filter(a=>a.kind==='talk').map(a=>({room:n.id,place:n.title,id:a.id,label:a.label,available:sandbox.allow(a.need),sample:a.paperNpc===true})));
    },
    openConversation(roomId,id,mode){
      if(!sandbox||!owns(data.nodes,roomId))return 'missing';
      const a=data.nodes[roomId].actions?.find(a=>a.id===id&&a.kind==='talk');if(!a)return 'missing';
      const s=sandbox.state,workshop=root.LingfoWorkshop;
      if(workshop&&a.paperNpc&&mode==='before'){
        for(const key of [workshop.id('front_tag')+'_note',workshop.id('aisle_effigy')+'_note',workshop.id('work_lock')])delete s.seen[key];
      }
      if(workshop&&a.paperNpc&&mode==='after'){
        s.seen[workshop.id('front_tag')+'_note']=true;
        s.seen[workshop.id('aisle_effigy')+'_note']=true;
        s.seen[workshop.id('work_lock')]=true;
        for(const f of ['paper_side_trade','paper_side_mercy','paper_echo_reassured'])delete s.flags[f];
        for(const key of Object.keys(s.seen))if(key.startsWith(id+'#'))delete s.seen[key];
      }
      debug.jump(roomId);
      return sandbox.allow(a.need)?'ready':'locked';
    },
    provision(){
      if(!sandbox)return;
      for(const id of fieldItems)sandbox.state.items[id]=sacred.includes(id)?1:3;
      sandbox.save();
    }
  };
  root.LingfoGame=new Proxy(player,{
    get(_,key){return key==='debug'?debug:(sandbox||player)[key]},
    set(_,key,value){(sandbox||player)[key]=value;return true}
  });
  if(typeof module==='object')module.exports={data,createSession,sanitize,KEY};
})(typeof globalThis==='object'?globalThis:this);
