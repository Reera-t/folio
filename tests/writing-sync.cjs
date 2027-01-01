// Run with node tests/writing-sync.cjs. Two independent clients and an in-memory Gist.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
let payload, revision = 0, onUpload, offline = false;
function client(name, legacy) {
  const store = new Map([['folio-sync-token','test'],['folio-writing-education-essay',legacy]]);
  const ctx = vm.createContext({
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    db:{cards:[],words:[],days:{},level:'B2'}, crypto:{randomUUID:()=>name},
    document:{getElementById:()=>null,querySelectorAll:()=>[]},$:id=>id==='modal'?{open:true}:null,
    mergeReviewStatus:()=>({}),importPastReviews(){},repairVocabulary(){},toast(){},
    setTimeout:()=>1,clearTimeout(){},AbortSignal,
    fetch:async(url,opt)=>{
      if(offline) throw Error('offline');
      let data;
      if(opt.body) {
        if(onUpload) {const edit=onUpload;onUpload=null;edit();}
        if(opt.method==='PATCH' && opt.headers['If-Match']!==String(revision))
          return {ok:false,status:412,text:async()=>'{}'};
        payload=JSON.parse(JSON.parse(opt.body).files['folio.json'].content);
        revision++;
        data={id:'test'};
      } else if(url.includes('?')) data=payload?[{id:'test',description:'Folio private sync'}]:[];
      else data={id:'test',public:false,files:{'folio.json':{content:JSON.stringify(payload)}}};
      return {ok:true,headers:{get:()=>String(revision)},text:async()=>JSON.stringify(data)};
    }
  });
  const run=code=>vm.runInContext(code,ctx);
  run(['writing.js','sync.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+`
    function save(){localStorage.setItem('folio1',JSON.stringify(db));queueSync();}
    migrateWriting(); migrateWriting();
  `);
  assert(!store.has('folio-writing-education-essay'));
  return {
    run, sync:async()=>{await run('syncNow()');assert.equal(run('SYNC.error'),'');},
    edit:(k,v)=>ctx.saveWriting({dataset:typeof v==='string'?{draft:k}:{complete:k},value:v,checked:v,nextElementSibling:{}}),
    read:k=>ctx.db.writing[k]?.value
  };
}
(async()=>{
  const a=client('a','first local essay'), b=client('b','second local essay');
  const k='education-essay', other='health-recall-0';
  await a.sync();await b.sync();await a.sync();
  assert.equal(a.read(k),b.read(k));
  assert.equal(payload.db.writing[k].copies.length,1);
  a.edit(k,'A new draft'); b.edit(other,'Another answer'); b.edit(k,true);
  await b.sync();await a.sync();await b.sync();
  assert.equal(b.read(k),'A new draft');
  assert.equal(a.read(other),'Another answer');
  assert.equal(a.read(k+'-done'),true);
  assert.match(a.run('writingProgress(writingPractices[0])'),/^1 of 17 complete/);
  offline=true;
  b.edit(other,'');b.edit(k,false);
  await b.run('syncNow()'); assert.equal(b.run('SYNC.error'),'offline');
  offline=false;await b.sync();await a.sync();
  assert.equal(a.read(other),'');assert.equal(a.read(k+'-done'),false);
  a.edit(k,'Draft one'); b.edit(k,'Draft two');
  await a.sync();await b.sync();await a.sync();
  assert.deepEqual([a.read(k),...payload.db.writing[k].copies].filter(x=>x.startsWith('Draft')).sort(),['Draft one','Draft two']);
  a.edit(k,'During');
  onUpload=()=>a.edit(k,'During upload');
  await a.sync();assert.equal(a.read(k),'During upload');
  await a.sync();await b.sync();assert.equal(b.read(k),'During upload');
  a.edit(other,'Retry');
  onUpload=()=>{revision++;payload.db.writing['balance-adapt']={value:'Remote edit',at:12};};
  await a.sync();assert.equal(a.read('balance-adapt'),'Remote edit');
  await b.sync();assert.equal(b.read(other),'Retry');
  a.run("db.cards=[{w:'light',q:'Word',b:1,d:'today'}];db.days.today={reviews:3}");
  await a.sync();await b.sync();
  a.run("Object.assign(db.cards[0],{syncName:'light',w:'lighting',fa:'روشنایی',textAt:12});recordReview(db.days.today)");
  b.run("Object.assign(db.cards[0],{reviewedAt:23,b:3,d:'tomorrow'});recordReview(db.days.today)");
  await a.sync();await b.sync();await a.sync();
  for(const client of [a,b]){
    assert.equal(client.run('db.cards.length'),1);
    assert.equal(client.run('db.cards[0].w'),'lighting');
    assert.equal(client.run('db.cards[0].fa'),'روشنایی');
    assert.equal(client.run('db.cards[0].b'),3);
    assert.equal(client.run('db.cards[0].d'),'tomorrow');
    assert.equal(client.run('db.days.today.reviews'),5);
  }
  a.run("db.cards[0].membershipAt=42;db.cards[0].paused=true");
  onUpload=()=>a.run("recordReview(db.days.today); Object.assign(db.cards[0],{reviewedAt:44,b:1,d:'next'})");
  await a.sync();await a.sync();await b.sync();
  assert.equal(b.run('db.days.today.reviews'),6);
  assert.equal(b.run('db.cards[0].b'),1);
  assert(b.run('db.cards[0].paused'));
  a.run("db.vocabEdits={light:{w:'lighting',fa:'نور',e:'Old',at:55,times:{fa:55,e:0}}}");
  b.run("db.vocabEdits={light:{w:'lighting',fa:'روشنایی',e:'New',at:60,times:{fa:0,e:60}}}");
  await a.sync();await b.sync();await a.sync();
  assert.equal(a.run('db.cards[0].fa'),'نور');
  assert.equal(b.run('db.cards[0].e'),'New');
  const before=revision;
  await a.sync();await b.sync();assert.equal(revision,before);
  console.log('Migration, offline edits, completion, conflicts, in-flight saves, retry and convergence passed');
})().catch(e=>{console.error(e);process.exitCode=1});
