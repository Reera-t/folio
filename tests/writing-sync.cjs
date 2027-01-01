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
  const before=revision;
  await a.sync();await b.sync();assert.equal(revision,before);
  console.log('Migration, offline edits, completion, conflicts, in-flight saves, retry and convergence passed');
})().catch(e=>{console.error(e);process.exitCode=1});
