const t=require('node:test'),a=require('node:assert/strict');
const {runInNewContext}=require('node:vm'),{readFileSync}=require('node:fs'),c={};
runInNewContext(readFileSync(require('node:path').join(__dirname,'../public/ghost-bridge/town-guide.js'),'utf8'),c);const p=c.LingfoTownGuide;
t('only the crossroads wraps; bounded scenery slides across native image without sampling a 360 panorama',()=>{
 a.equal(p.mode('street'),'street');a.equal(p.mode('alley'),'band');a.equal(p.mode('street_north'),'band');
 a.deepEqual(Object.keys(p.titles).filter(id=>p.mode(id)==='street'),['street']);
 a.equal(p.mode('shop_gate'),'band');a.equal(p.mode('bridge'),'band');a.equal(p.mode('hall'),'fixed');
 a.equal(p.saveYaw('shop_gate',720),270);a.equal(p.saveYaw('shop_gate',0),90);
 a.equal(p.saveYaw('street',375),15);a.equal(p.saveYaw('hall',270),180);
 const l=p.frame('shop_gate',1280,800,1774,887,1,90),middle=p.frame('shop_gate',1280,800,1774,887,1,180),r=p.frame('shop_gate',1280,800,1774,887,1,270);
 a.equal(l.x,0);a.equal(r.x+r.width,1280);a.ok(r.x<middle.x&&middle.x<l.x);
 a.equal(l.height,800);a.ok(r.width>=1280);
});
t('nearby map is immediate authored exits; route finding avoids locked rooms',()=>{
 const nodes={entry:{exits:[{key:'w',to:'hall',need:'closed'},{key:'d',to:'lane'}]},lane:{exits:[{key:'a',to:'hall'}]},hall:{exits:[]}};
 const allow=x=>x!=='closed';
 const list=p.local(nodes.entry,allow,{lane:true});
 a.deepEqual(Array.from(list,x=>[x.to,x.open,x.known]),[['hall',false,false],['lane',true,true]]);
 a.equal(p.firstStep(nodes,'entry','hall',allow).to,'lane');
});
t('journey prompt follows inventory and progress without supplying a riddle solution',()=>{
 const s={room:'gate',visited:{gate:true},items:{},flags:{},seen:{}};
 a.equal(p.goal(s).room,'street');s.visited.street=true;
 a.equal(p.goal(s).room,'alley');s.flags.ledger_read=true;
 a.equal(p.goal(s).room,'lin_hall');s.seen.lin_floor=true;
 a.equal(p.goal(s).room,'lin_bedroom');s.items.item_cracked_tablet=1;
 a.equal(p.goal(s).room,'shop_loft');s.flags.paper_lock_open=true;
 a.equal(p.goal(s).room,'shop_shrine');s.flags.shop_done=true;
 a.equal(p.goal(s).room,'school');s.flags.house_gate_open=true;
 a.equal(p.goal(s).room,'house_sutra');s.flags.sutra_mended=true;
 a.equal(p.goal(s).room,'house_study');s.flags.seal_1=true;s.flags.study_open=true;
 a.equal(p.goal(s).room,'bridge');s.items.item_soul_bell=1;
 a.equal(p.goal(s).room,'temple_censer');s.flags.moon_open=true;
 a.equal(p.goal(s).room,'temple_well');s.flags.seal_2=true;
 a.equal(p.goal(s).room,'hall');
});
