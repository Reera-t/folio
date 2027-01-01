// Run with node tests/vocabulary.cjs. Use --live for external requests with sample words.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const read = name => fs.readFileSync(name, 'utf8');
const library = read('library.js');
const html = read('index.html');
const live = process.argv.includes('--live');
let offline = false;

async function mock(url) {

  if (offline) throw new TypeError('offline');
  let data = {}, status = 200;
  if (url.includes('dictionaryapi')) {
    const word = decodeURIComponent(url.split('/').pop());
    if (word === 'resiliant') status = 404;
    else data = [{word, meanings:[{definitions:[{definition:'Test definition', example:'We need a resilient system.'}]}]}];
  } else if (url.includes('datamuse')) data = [{word:'resilient'}];
  else if (url.includes('mymemory')) data = {responseStatus:200,responseData:{translatedText:url.endsWith('q=resilient') ? '' : 'نمونهٔ فارسی'}};
  else if (url.includes('tatoeba') && url.includes('lampstand')) {
    const base = {license:'CC BY 2.0 FR', owner:'Test'};
    data = {data:[{...base,id:1,text:'The lampstand was made of wood.',translations:[
      {...base,id:2,is_direct:true,lang:'pes',text:'پایهٔ چراغ از چوب ساخته شده بود.'}
    ]}]};
  }
  return {status,ok:status===200,json:async()=>data};
}
const context = vm.createContext({
  fetch:live ? fetch : mock, console, assert, live, AbortSignal, setTimeout, clearTimeout,
  setOffline:value=>{offline=value}, window:{addEventListener(){},speechSynthesis:{}},
  speechSynthesis:{getVoices:()=>[],cancel(){},speak(u){this.last=u}},
  SpeechSynthesisUtterance:class {constructor(text){this.text=text}},
  svg:String,icon:String, $:()=>null,
  document:{querySelector:()=>null,querySelectorAll:()=>[]}, esc:String, save(){}, toast(){}, starterRows:vm.runInNewContext(html.match(/const seed = (\[[\s\S]*?\n\]);/)[1]),seed:[], db:{cards:[],words:[]}
});
const scripts = ['glossary.js','examples.js','extras.js','pron.js','writing.js','grammar-study.js','project-study.js'].map(read).join('\n') +
  '\n' + library.slice(0,library.indexOf('/* ---------- Highlight')) +
  '\n' + library.slice(library.indexOf('async function lookupJSON'),library.indexOf('/* ---------- Back to top')) +
  '\n' + library.slice(library.indexOf('const TTS ='));
new vm.Script(html.split('<script>').pop().split('</script>')[0]);
vm.runInContext(scripts,context);
vm.runInContext(`(async()=>{
  speak('lighthouse', {});
  assert.equal(speechSynthesis.last.lang,'en-GB');
  assert.equal(speechSynthesis.last.text,'lighthouse');
  assert.equal(exampleHTML(undefined), '');
  assert(!containsTerm('I simply forgot.', 'imply'));
  assert(containsTerm('What does that imply?', 'imply'));
  assert(vocab.every(v=>v.ex?.[1] && persianText(v.ex[2])));
  const make = w=>({q:'Word',w,a:'',e:'',auto:true,fa:''});
  assert.equal(singleCatalog.size,475);
  setOffline(true);
  for (const [key,lesson] of singleCatalog) {
    const row = await enrichWord(make(key));
    assert(row.a === lesson.note && persianText(row.fa) && row.e && persianText(row.eFa),key);
    assert(row.ipa === ipaFor(key) && /^[/][^/<>]+[/]$/.test(row.ipa),key);
    assert(!row.issue,key);
  }
  setOffline(false);
  const sample = {...make('motorist'),pickedFrom:'A motorist stopped.',unverifiedMeaning:true};
  const singleSaved = {words:[sample],cards:[{...sample,b:4,d:23100}]};
  assert(repairVocabulary(singleSaved));
  assert(!repairVocabulary(singleSaved));
  assert(sample.e && sample.e !== sample.pickedFrom && sample.eFa && singleSaved.cards[0].b===4 && singleSaved.cards[0].d===23100);
  assert.equal(ipaFromWikitext('==English==\\n===Pronunciation===\\n{{IPA|en|/test/<a:RP><q:verb>}}'),'/test/');
  for (const v of vocab) {
    assert(v.w && persianText(v.fa) && v.ex[1] && persianText(v.ex[2]), v.w);
    assert(/^[/][^/<>]+[/]$/.test(ipaFor(v.w)), v.w);
  }
  assert.equal(new Set(vocab.map(v => normaliseTerm(v.w))).size, vocab.length);
  for (const [word] of sentenceVocabulary) {
    assert(containsTerm(knownExample(word)[1], word), word);
  }
  for (const [name, , , pattern] of grammar) {
    const found = grammarSamples(pattern);
    assert(found.length && found.every(x => persianText(x[2])), name);
  }
  for (const lesson of advancedGrammar) {
    const rendered = grammarEntry(lesson);
    assert(rendered.includes('Band 9 practice'));
    assert.equal(grammarSamples(lesson[3]).length, 2);
    for (const [, en, fa] of lesson[3]) {
      assert(rendered.includes(en) && rendered.includes(fa));
      assert(!/involves? to /i.test(en));
    }
  }
  assert.equal(writingTerms.size,21);
  assert.equal(writingRules.size,9);
  assert.equal(grammar.length,78);
  assert.equal(sessionNotes.size,28);
  assert.equal(sessionTerms.length,102);
  assert.equal(sessionRules.flatMap(row=>row[6]).length,19);
  for (const [name,fa,note,en,tr,parts,drills] of sessionRules) {
    const rows = grammar.filter(g=>g[0]===name);
    assert.equal(rows.length,1,name);
    const rendered = grammarEntry(rows[0]);
    for (const field of [en,tr,fa,note,...drills.flat()]) assert(field && rendered.includes(field),name);
    assert(parts.length && rendered.includes('Examples and notes'),name);
  }
  for (const [key,fa,ipa,note,en,tr] of sessionTerms) {
    const matches = allVocab().filter(v=>normaliseTerm(v.w)===key);
    assert.equal(matches.length,1,key);
    const rendered = vocabEntry(matches[0]);
    for (const field of [fa,ipa,note,en,tr,studyLabel]) assert(rendered.includes(field),key);
  }
  for (const [key, source] of writingTerms) {
    const matches = vocab.filter(v => normaliseTerm(v.w) === key);
    assert.equal(matches.length,1,key);
    const html = vocabEntry(matches[0]);
    for (const text of [source.origin,source.fa,...source.ex.slice(1)]) assert(html.includes(text),text);
  }
  for (const [name, row] of writingRules) {
    const matches = grammar.filter(g => g[0] === name);
    assert.equal(matches.length,1,name);
    const html = grammarEntry(matches[0]);
    for (const text of [row.origin,row.fa,row.note,...row.sample.slice(1)]) assert(text && html.includes(text),name);
  }
  const folded = allVocab();
  assert.equal(folded.length,939);
  assert.equal(alternatives.size,30);
  assert.equal(practiceNotes.size,13);
  assert.equal(new Set(grammar.map(g=>g[0])).size,grammar.length);
  for (const [word,gloss,pairs] of exampleSets) {
    const matches = folded.filter(v=>v.originalKey===vocabKey(word));
    assert.equal(matches.length,1,word);
    const html = vocabEntry(matches[0]);
    assert(html.includes(gloss),word);
    assert.equal(new Set(pairs.map(([en])=>en)).size,pairs.length);
    for (const [en,fa] of pairs) {
      assert(persianText(fa) && html.includes(en),word+' '+en);
      assert.equal(html.split(en).length,2,en);
    }
  }
  for (const [name,,,,,,drills] of practiceRules) {
    const html = grammarEntry(grammar.find(g=>g[0]===name));
    assert(html.includes('Practice · Examples and notes'),name);
    for (const [q,a] of drills) assert(html.includes(q) && html.includes(a),q);
  }
  assert.equal(new Set(folded.map(v=>vocabKey(v.w))).size,folded.length);
  for (const source of vocab) {
    const entry = folded.find(x=>vocabKey(x.w)===vocabKey(source.w));
    const rendered = vocabEntry(entry);
    for (const value of [source.w,source.fa,...source.ex.slice(1,3)]) assert(rendered.includes(value),source.w);
    for (const [phrase,fa] of source.phrases) assert(rendered.includes(phrase) && rendered.includes(fa),phrase);
    for (const name of source.also) assert(rendered.includes(name),name);
  }
  for (const [,source] of writingTerms) {
    const entry = folded.find(v=>vocabKey(v.w)===vocabKey(source.w));
    assert(vocabEntry(entry).includes(source.ex[2]), source.w);
  }
  const audit = expressionAudit();
  assert.equal(audit.total,913);
  assert.deepEqual(audit.issues,[]);
  const htmlAll = allVocab().map(vocabEntry).join(' ');
  const oldDeck = {words:[],cards:[]};
  for (const [key,row] of expressionCatalog) {
    const f = wordFields(row);
    assert(f.a && f.e && persianText(f.fa) && persianText(f.eFa),key);
    assert(/^[/][^/<>]+[/]$/.test(ipaFor(key)),key);
    assert(speechText(row.w),key);
    oldDeck.cards.push({w:row.w,q:'Expression',a:row.fa,b:4,d:'2030-01-01'});
    for (const value of [f.a,ipaFor(key),f.e,f.eFa]) assert(htmlAll.includes(value),key+' '+value);
  }
  repairVocabulary(oldDeck);
  assert(!repairVocabulary(oldDeck));
  for(const card of oldDeck.cards) assert(card.b===4 && card.d==='2030-01-01' && card.ipa && card.fa && card.eFa && /[a-z]/i.test(card.a),card.w);
  seed.push(...starterRows);
  db.cards = seed.map(([q,w,a,e])=>({q,w,a,e,b:2,d:'2031-01-01'}));
  assert.equal(expressionAudit().issues.length,2);
  assert(repairVocabulary(db));
  assert.deepEqual(expressionAudit().issues,[]);
  assert(!repairVocabulary(db));
  assert(db.cards.every(c=>c.b===2 && c.d==='2031-01-01'));
  db.cards=[];
  const expressions = [...expressionCatalog.values()].map(wordFields);
  for (const w of ['expose to','get the hang of','keep track of','to weigh well in the mind']) {
    const [a,fa] = manualMeanings.get(w);
    expressions.push(wordFields({w,note:a,fa,ex:knownExample(w)}));
  }
  assert.equal(expressions.length,917);
  assert.equal(new Set(expressions.map(item => item.e)).size,917);
  const legacyCards = {words:[],cards:[]};
  for (const {w,a,fa,e,eFa} of expressions) {
    assert(a && persianText(fa) && e && persianText(eFa) && ipaFor(w),w);
    const key = normaliseTerm(w), prior = previousExpressions.get(key);
    if (!prior) continue;
    for (const [en,translation] of prior.examples) {
      legacyCards.cards.push({w,q:'Expression',a:prior.a,fa:prior.fa,e:en,eFa:translation,b:3,d:'2031-04-02'});
    }
  }
  assert(repairVocabulary(legacyCards));
  assert(!repairVocabulary(legacyCards));
  for (const c of legacyCards.cards) {
    const expected = expressions.find(f=>normaliseTerm(f.w)===normaliseTerm(c.w));
    for (const key of ['a','fa','e','eFa']) assert.equal(c[key],expected[key],c.w+' '+key);
    assert.equal(c.b,3);
    assert.equal(c.d,'2031-04-02');
  }
  const customExpression = {w:'Peek at something',q:'Expression',edited:true,a:'My own wording',e:'My own example.'};
  assert(!repairVocabulary({words:[],cards:[customExpression]}));
  console.log('917 distinct bilingual expression examples, existing card upgrades and edit preservation passed');
  const originalWords = db.words;
  db.words = [...reviewed].slice(0, 33).map(([w, [,e,eFa]]) => ({w,e,eFa}));
  for (const item of allVocab()) {
    const rendered = vocabEntry(item);
    assert(rendered.includes('lang="fa"') && rendered.includes('lang="en"'), item.w);
    assert(!rendered.includes('aria-label="Spell ') && rendered.includes('aria-label="Hear '), item.w);
    const ipa = ipaFor(item.w);
    assert(/^[/][^/<>]+[/]$/.test(ipa) && rendered.includes(ipa), item.w);
    assert.equal(ipaFor(item.w.toUpperCase().replaceAll("'", "’")), ipa);
    const spoken = speechText(item.w);
    assert(spoken && !/[()+/]/.test(spoken), item.w);
    if (!AUDIO[normaliseTerm(item.w)]) {
      speak(item.w, {});
      assert.equal(speechSynthesis.last.text, spoken);
    }
  }
  assert.equal(allVocab().filter(v => v.w.includes(' ')).length, 541);
  assert.equal(speechText('Lead to + noun/gerund'), 'leed to noun or gerund');
  assert.equal(speechText('Articulate'), 'to articulate');
  speechSynthesis.getVoices = () => [{lang:'en-GB',name:'Daniel'}];
  speak('deliberate', {});
  assert.equal(speechSynthesis.last.text, 'deliberayt');
  assert.equal(ipaFor('deliberate'), '/dɪˈlɪbəreɪt/');
  assert.equal(speechText('Slug (verb, informal)'), 'Slug');
  assert.equal(ipaFor('live up to expectations'), '/lɪv ʌp tuː ˌekspekˈteɪʃənz/');
  console.log(allVocab().length, 'rendered entries passed');
  const personal = [...reviewed.keys()].slice(0,33).concat(['commute','although','distinct']);
  db.words = personal.map(w => ({ w, auto:true, a:'old definition', fa:'تبدیل کردن',
    e:knownExample(w)[1], eFa:knownExample(w)[2], issue:'Persian meaning unavailable.' }));
  db.cards = db.words.map(m => ({...m,b:3,d:'2030-01-01'}));
  assert(repairVocabulary(db));
  assert(!repairVocabulary(db));
  assert.equal(allVocab().length,947);
  assert.equal(contextualGlosses.size,replacedGlosses.size);
  assert.equal(vocab.find(v=>v.w==='Gut').fa.includes('شهودی'),true);
  for (const entry of db.words) {
    assert(entry.a !== 'old definition' && persianText(entry.fa) && entry.fa !== 'تبدیل کردن' && !entry.issue,entry.w);
    const card = db.cards.find(c=>c.w===entry.w);
    assert.equal(card.a,entry.a);
    assert(card.b===3 && card.d==='2030-01-01' && cardExample(card).includes(entry.fa));
  }
  assert(wordRecord('commute').fa.includes('رفت‌وآمد'));
  assert(wordRecord('distinct').fa.includes('واضح'));
  const other = {w:'commute',e:'The judge may commute the sentence.',a:'Reduce a penalty.',auto:true};
  const custom = {words:[{...other}],cards:[]};
  repairVocabulary(custom);
  assert.equal(custom.words[0].a,other.a);
  assert.equal(custom.words[0].e,other.e);
  setOffline(true);
  for (const w of ['distinct','although','commute']) {
    const lookup=await enrichWord(make(w));
    assert(lookup.fa===wordRecord(w).fa && lookup.eFa && lookup.ipa && !lookup.issue);
  }
  setOffline(false);
  console.log('947 entries including 36 personal meanings passed');
  db.cards = [];
  db.words = originalWords;
  const failed = {...make('expose to'),issue:'No dictionary entry.',ipaTried:true};
  const saved = {words:[failed],cards:[]};
  assert(repairVocabulary(saved));
  assert(!failed.issue && !needsUpdate(failed) && failed.ipa && failed.e.includes('expose pupils to'));
  assert(persianText(failed.fa) && persianText(failed.eFa));
  assert(!repairVocabulary(saved));
  setOffline(true);
  for (const key of lessonKeys) {
    const entry = await enrichWord(make(key));
    assert(entry.a && persianText(entry.fa) && entry.e && persianText(entry.eFa) &&
      /^[/][^/]+[/]$/.test(entry.ipa) && !entry.issue && !needsUpdate(entry),key);
  }
  assert.equal((await enrichWord(make('Expose someone to something'))).e,failed.e);
  const phraseCard = {...make('provide with'),q:'Expression',b:3,d:'tomorrow'};
  db.cards.push(phraseCard);
  const phraseEntry = registerWord(phraseCard);
  repairVocabulary(db);
  assert(phraseCard.ipa && phraseCard.fa && phraseCard.eFa && phraseCard.a && !needsUpdate(phraseEntry));
  assert.equal(phraseCard.b,3);
  const own = {...make('adapt to'),customAnswer:true,a:'My gloss',fa:'ترجمهٔ من',e:'People adapt to change.',eFa:'مردم با تغییر سازگار می‌شوند.'};
  const ownResult = await enrichWord({...own});
  assert.equal(ownResult.a,own.a);
  assert.equal(ownResult.eFa,own.eFa);
  assert(ownResult.ipa);
  const missing = await enrichWord(make('unknown phrase'));
  assert(missing.issue && needsUpdate(missing));
  assert.equal(englishGloss('==English==\\n===Verb===\\n# To [[reduce]] a burden.\\n==French==\\n# Other.'),'To reduce a burden.');
  setOffline(false);
  globalThis.LanguageModel = {
    availability:async()=> 'available',
    create:async()=>({prompt:async()=>JSON.stringify({meaning:'To reduce the effects of something.',
      ipa:'/ˈkaʊntə ði ɪˈfekts ɒv/',example:'To counter the effects of rising rents, local authorities could reserve public land for affordable housing.'}),destroy(){}})
  };
  const generated = await enrichWord(make('counter the effects of'));
  assert(generated.e.includes('counter the effects of') && generated.ipa && generated.fa && generated.eFa && !generated.issue);
  const rejected = await enrichWord(make('set aside'));
  assert(!rejected.e?.includes('counter the effects of'));
  delete globalThis.LanguageModel;
  console.log(lessonKeys.size,'offline expression forms, custom text, missing details and local generation passed');
  const legacy = {words:[{w:'merely',a:'Wholly, entirely.'}],cards:[]};
  assert(repairVocabulary(legacy));
  assert(legacy.words[0].a.startsWith('Only'));
  assert(!repairVocabulary(legacy));
  console.log(vocab.length, 'headwords,', grammar.length, 'grammar patterns,');
  if (live) {
    for (const w of ['resilient','lighthouse','ntentionally']) {
      const m=await enrichWord(make(w));
      console.log(w, m.a, m.e, m.eFa, m.ipa, m.issue);
      if(w==='ntentionally') assert.equal(m.suggestion,'intentionally');
      else assert(m.a && containsTerm(m.e,w) && persianText(m.eFa));
    }
    return;
  }
  const excluded = await enrichWord({...make('lampstand'),pickedFrom:'The lampstand was made of wood!'});
  assert(!excluded.e && excluded.issue.includes('different example'));
  const duplicate = await enrichWord({...make('resilient'),pickedFrom:'We need a resilient system.'});
  assert(!sameSentence(duplicate.e,duplicate.pickedFrom));
  const fresh = await enrichWord({...make('commute'),pickedFrom:knownExample('commute')[1]});
  assert(fresh.e && fresh.eFa && !sameSentence(fresh.e,fresh.pickedFrom));
  const card = make('resilient');
  db.cards.push(card);
  registerWord(card);
  queueWord(card.w);
  queueWord(registerWord(make('lampstand')).w);
  while(updatingWords) await new Promise(resolve=>setTimeout(resolve,5));
  assert(card.a && card.e && card.eFa);
  assert.equal(wordRecord('resilient').fa,'نمونهٔ فارسی');
  assert.equal(card.e,'We need a resilient system.');
  assert(cardExample(card).includes('lang="fa"'));
  assert.equal(wordRecord('lampstand').source.length,2);
  const typo=await enrichWord(make('resiliant'));
  assert.equal(typo.suggestion,'resilient');
  assert(typo.issue && !typo.e);
  const mine={...make('blossom'),a:'my meaning',e:'The trees blossom in spring.'};
  registerWord(mine);
  setOffline(true);
  await updateWords();
  assert(wordRecord('blossom').issue);
  setOffline(false);
  await updateWords(true);
  assert.equal(wordRecord('blossom').a,'my meaning');
  assert.equal(wordRecord('blossom').e,mine.e);
  assert(wordRecord('blossom').eFa && !wordRecord('blossom').issue);
  console.log('Vocabulary checks passed');
})()`,context).catch(e=>{console.error(e);process.exitCode=1});
