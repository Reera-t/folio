// Run with node tests/review-status.cjs. No connection to the user's browser or Gist.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const read = f => fs.readFileSync(f, 'utf8');
const fields = Object.fromEntries(['query','filterLevel','vocab-filters','results','update','count','total-All','total-Reviewed','total-Fresh']
  .map(id=>[id,{value:''}]));
const filter = { value:'Fresh' }, scope = {value:'0'};
fields.results.dataset = {};
const ctx = vm.createContext({
  assert, fields, filter, scope, db:{cards:[],words:[],days:{}}, seed:[],
  document:{getElementById:()=>null,querySelectorAll:()=>[],querySelector:s=>s.includes('review-filter') ? filter : scope},
  $:id=>fields[id], nf:new Intl.NumberFormat('en'), updateScrollNav(){},
  date:()=>"2026-12-31",save(){}, toast(){}, icon:String, svg:String, esc:String, TTS:true,
  localStorage:{getItem:()=>null,setItem(){}}, crypto:require('node:crypto'),
  window:{addEventListener(){}}
});
const lib=read('library.js'), sync=read('sync.js');
vm.runInContext(['glossary.js','examples.js','extras.js','pron.js','writing.js','grammar-study.js','project-study.js'].map(read).join('\n') +
  lib.slice(0,lib.indexOf('/* ---------- Highlight')) +
  lib.slice(lib.indexOf('async function lookupJSON'),lib.indexOf('/* ---------- Back to top')) +
  lib.slice(lib.indexOf('function speakButton'),lib.indexOf('let audio =')) +
  sync.slice(0,sync.indexOf('function updateSyncUI')),ctx);
vm.runInContext(`
  assert.deepEqual(scopes.map(([name])=>name),['Vocabulary','Grammar','Cards','Writing Practices']);
  scope.value='2';
  searchLibrary();
  assert(!fields.filterLevel.hidden);
  scope.value='3';
  for(const q of ['online learning','پرستار']) {
    fields.query.value=q;
    searchLibrary();
    assert(fields.results.innerHTML.includes('Will online learning replace classrooms?'));
    assert.equal(fields.count.textContent,'1 result');
  }
  fields.results.innerHTML='focused draft';
  searchLibrary();
  assert.equal(fields.results.innerHTML,'focused draft');
  fields.query.value='';
  scope.value='0';
  db.words=[{w:'rural'},{w:'Commute'}];
  assert.equal(allVocab()[0].addedAt,releases.practice);
  assert.equal(allVocab().filter(v=>v.mine)[0].w,'Commute');
  assert.deepEqual(newestLessons(writingPractices).map(w=>w.id),['balance','health','education']);
  const ordered = newestGrammar();
  const times = ordered.map(([name])=>grammarAdditions.get(name).addedAt);
  assert.equal(new Set(times).size,6);
  assert.deepEqual(times,[...times].sort((a,b)=>b-a));
  assert.deepEqual(ordered.slice(0,13).map(g=>g[0]),practiceRules.map(r=>r[0]).reverse());
  assert.equal(grammarAdditions.get('Involve / involves + -ing').addedAt,releases.practice);
  assert.equal(grammarAdditions.get('By + -ing').addedAt,releases.grammar);
  assert(ordered.every(row=>grammarEntry(row).includes('Material added')));
  grammar.reverse();
  assert.deepEqual(newestGrammar(),ordered);
  grammar.reverse();
  assert.deepEqual(newestLessons([{addedAt:2},{addedAt:1}]).map(x=>x.addedAt),[2,1]);
  assert.equal(writingPractices[0].id,'education');
  db.words=[{w:'rural',addedAt:releases.writing},{w:'Commute',addedAt:releases.grammar}];
  assert.deepEqual(allVocab().filter(v=>v.mine).map(v=>v.w),['Commute','rural']);
  assert(!library.toString().includes('study-filter'));
  filter.value='All';
  fields.query.value='blind spots';
  searchLibrary();
  assert(fields.results.innerHTML.includes('blind spots'));
  assert(!fields.results.innerHTML.includes('Grammar session'));
  scope.value='1';
  fields.query.value='';
  searchLibrary();
  assert.equal(fields.count.textContent,'78 results');
  scope.value='0';
  fields.query.value='Writing Practices';
  filter.value='All';
  searchLibrary();
  assert.equal(fields.count.textContent,'21 results');
  scope.value='1';
  searchLibrary();
  assert.equal(fields.count.textContent,'10 results');
  scope.value='0';
  filter.value='Fresh';
  fields.query.value='';
  db.words.push({w:'New addition',addedAt:1800000000000});
  assert.equal(allVocab()[0].w,'New addition');
  db.words=[{w:'Earlier',addedAt:1800000000000},{w:'Later',addedAt:1900000000000}];
  db.cards=[{q:'Word',w:'Earlier',b:2}];
  assert(importPastReviews(db));
  assert(!isReviewed('Later'));
  assert(isReviewed('EARLIER'));
  assert.equal(allVocab()[0].w,'Later');
  const order = name => filterVocab(allVocab(),name).slice(0,2).map(x=>x.w);
  db.cards[0].addedAt=2000000000000;
  assert.deepEqual(order('All'),['Later','Earlier']);
  assert.equal(order('Fresh')[0],'Later');
  db.cards.push({q:'Word',w:'Later',b:1,addedAt:2100000000000});
  setReviewed('Later',true);
  db.cards[0].reviewedAt=2200000000000;
  assert.deepEqual(order('Reviewed'),['Later','Earlier']);
  db.cards[0].membershipAt=2300000000000;
  for (const name of ['All','Reviewed']) assert.deepEqual(order(name),['Later','Earlier']);
  db.cards.pop();
  delete db.reviewStatus.later;
  fields.query.value='later';
  searchLibrary();
  assert(fields.results.innerHTML.includes('Move to Leitner: Later'));
  const before=JSON.stringify(db.cards);
  changeReviewStatus({dataset:{word:'Later'}});
  assert(!fields.results.innerHTML.includes('Move to Fresh: Later'));
  assert.equal(fields['total-Fresh'].textContent,'0');
  assert.equal(fields['total-Reviewed'].textContent,'1');
  assert.equal(fields['total-All'].textContent,'1');
  filter.value='Reviewed';
  searchLibrary();
  assert(fields.results.innerHTML.includes('Move to Fresh: Later'));
  const remote=payloadFrom(db,{cards:{},words:{}},0);
  changeReviewStatus({dataset:{word:'Later'}});
  assert(!fields.results.innerHTML.includes('Move to Fresh: Later'));
  assert.equal(JSON.stringify(activeCards()),before);
  filter.value='All';
  searchLibrary();
  assert(fields.results.innerHTML.includes('Move to Leitner: Later'));
  setReviewed('Earlier',false);
  assert(!importPastReviews(db));
  const merged=mergePayload(remote,remote,db,false);
  assert.equal(merged.db.reviewStatus.later.done,false);
  changeReviewStatus({dataset:{word:'Later'}});
  const later = deckCard('Later','Word');
  assert.equal(later.b,1);
  later.b=4;
  changeReviewStatus({dataset:{word:'Later'}});
  changeReviewStatus({dataset:{word:'Later'}});
  assert.equal(deckCard('Later','Word').b,4);
  const v=allVocab().find(x=>x.w==='Later');
  assert(saveWordEdit(v,{w:'Eventually',a:'In the end',fa:'سرانجام',e:'Eventually, we agreed.',eFa:'سرانجام توافق کردیم.'}));
  assert.equal(deckCard('Eventually','Word').b,4);
  assert(isReviewed('Eventually'));
  assert(vocabEntry(allVocab().find(x=>x.w==='Eventually')).includes('سرانجام توافق کردیم.'));
  assert.equal(mergePayload(remote,remote,db,false).db.vocabEdits.later.w,'Eventually');
  for (const [word,[en,fa]] of ieltsExamples) assert(en && persianText(fa),word);
  const oldAlias = "Fulfil one’s potential";
  const canonical = 'Fulfil your potential';
  db.words.push({w:oldAlias,fa:'ترجمهٔ شخصی',e:'My own wording.',eFa:'نمونهٔ شخصی'},
    {w:'FULFIL  YOUR POTENTIAL',fa:'ترجمهٔ دوم',e:'Another sentence.',eFa:'نمونهٔ دوم'});
  db.cards.push({w:oldAlias,q:'Expression',b:5,d:'2031-02-03'});
  const raw = JSON.stringify([db.words, db.cards]);
  importPastReviews(db);
  assert(isReviewed(canonical));
  assert.equal(deckCard(canonical,'Expression').b,5);
  const matches=allVocab().filter(v=>vocabKey(v.w)===vocabKey(canonical));
  assert.equal(matches.length,1);
  const display=vocabEntry(matches[0]);
  for (const text of ['ترجمهٔ شخصی','نمونهٔ شخصی','ترجمهٔ دوم','نمونهٔ دوم','bursary','curiosity']) assert(display.includes(text),text);
  setReviewed(canonical,false);
  assert(!isReviewed(oldAlias));
  setReviewed(oldAlias,true);
  assert(isReviewed(canonical));
  assert.equal(JSON.stringify([db.words,db.cards]),raw);
  assert.notEqual(vocabKey('Struggle for something'),vocabKey('Struggle against something'));
  fields.query.value='incorporate x into y';
  searchLibrary();
  assert.equal(fields.count.textContent,'1 result');
  assert(fields.results.innerHTML.includes('Incorporate A into B'));
  assert.equal(merged.db.reviewStatus.earlier.done,false);
  assert.equal(merged.db.words[1].addedAt,1900000000000);
  assert.equal(mergeReviewStatus(db.reviewStatus,remote.db.reviewStatus).later.done,true);
`,ctx);
console.log('Review filters, order, undo, legacy cards and sync passed');
