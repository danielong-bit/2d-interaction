const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const base=path.resolve(__dirname,'../public/ghost-bridge');
const run=f=>fs.readFileSync(path.join(base,f),'utf8');
const sky=vm.createContext({});
vm.runInContext(run('nightbus-timeline.js')+run('nightbus.js'),sky);
test('nine uninterrupted shots follow the player-directed sequence with a single authored soundtrack',()=>{
 const film=sky.LingfoNightBus.film;
 assert.equal(film.shots.map(s=>s.id).join(' '),'phone lin back cat front aisle step welcome gate');
 assert.equal(Math.round(film.duration*100),3940);
 let end=0;
 for(const s of film.shots){
  assert.equal(s.start,end);
  assert.ok(fs.existsSync(path.join(base,'art',s.art)),s.art);end=s.end;
  let prev=0;
  for(const [a,b,person] of s.lines){assert.ok(a>=prev&&b>a&&b<=s.seconds);assert.match(person,/^(林小盏|程婶)$/);prev=b}
 }
 assert.match(sky.LingfoNightBusPromo[0][2],/^百求百灵/);
 assert.match(film.shots[1].lines[0][3],/真有那么灵/);
 assert.match(film.shots[3].lines[0][3],/要到了/);
 assert.ok(fs.existsSync(path.join(base,'art','boarding-promo.mp4')));
 assert.match(film.shots[7].lines.at(-1)[3],/^欢迎来到灵佛镇/);
 assert.equal(film.shots.flatMap(s=>s.lines).length,4);
 const track=run('nightbus-mix.js').match(/LingfoNightBusMix="([A-Za-z0-9+/=]+)"/);
 assert.ok(track);assert.ok(Buffer.from(track[1],'base64').length>270000);
});
