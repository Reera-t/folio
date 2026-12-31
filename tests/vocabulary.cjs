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
  else if (url.includes('mymemory')) data = {responseStatus:200,responseData:{translatedText:'نمونهٔ فارسی'}};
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
  document:{querySelector:()=>null,querySelectorAll:()=>[]}, esc:String, save(){}, toast(){}, seed:[], db:{cards:[],words:[]}
});
const scripts = ['lessons.js','examples.js','extras.js','pron.js'].map(read).join('\n') +
  '\n' + library.slice(0,library.indexOf('/* ---------- Highlight')) +
  '\n' + library.slice(library.indexOf('async function lookupJSON'),library.indexOf('/* ---------- Back to top')) +
  '\n' + library.slice(library.indexOf('const TTS ='),library.indexOf('/* ---------- Lesson reader'));
new vm.Script(html.split('<script>').pop().split('</script>')[0]);
vm.runInContext(scripts,context);
vm.runInContext(`(async()=>{
  assert(spellButton('lighthouse').includes('Spell lighthouse aloud'));
  speak('lighthouse', {});
  assert.equal(speechSynthesis.last.lang,'en-GB');
  assert.equal(speechSynthesis.last.text,'lighthouse');
  assert.equal(exampleHTML(undefined), '');
  assert(!containsTerm('I simply forgot.', 'imply'));
  assert(containsTerm('What does that imply?', 'imply'));
  assert(vocab.every(v=>v.ex?.[1] && persianText(v.ex[2])));
  const make = w=>({q:'Word',w,a:'',e:'',auto:true,fa:''});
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
  const index = sentenceIndex();
  assert(index.length > 3000);
  assert(index.find(x=>x.w==='imply').samples.every(x=>containsTerm(x[1],'imply')));
  const originalWords = db.words;
  db.words = [...reviewed].slice(0, 33).map(([w, [,e,eFa]]) => ({w,e,eFa}));
  for (const item of allVocab()) {
    const rendered = vocabEntry(item);
    assert(rendered.includes('lang="fa"') && rendered.includes('lang="en"'), item.w);
    assert(rendered.includes('aria-label="Spell ') && rendered.includes('aria-label="Hear '), item.w);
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
  assert.equal(allVocab().filter(v => v.w.includes(' ')).length, 398);
  assert.equal(speechText('Lead to + noun/gerund'), 'leed to noun or gerund');
  assert.equal(speechText('Articulate'), 'to articulate');
  speechSynthesis.getVoices = () => [{lang:'en-GB',name:'Daniel'}];
  speak('deliberate', {});
  assert.equal(speechSynthesis.last.text, 'deliberayt');
  assert.equal(ipaFor('deliberate'), '/dɪˈlɪbəreɪt/');
  assert.equal(speechText('Slug (verb, informal)'), 'Slug');
  assert.equal(ipaFor('live up to expectations'), '/lɪv ʌp tuː ˌekspekˈteɪʃənz/');
  console.log(allVocab().length, 'rendered entries passed');
  db.words = originalWords;
  const legacy = {words:[{w:'merely',a:'Wholly, entirely.'}],cards:[]};
  assert(repairVocabulary(legacy));
  assert(legacy.words[0].a.startsWith('Only'));
  assert(!repairVocabulary(legacy));
  console.log(vocab.length, 'headwords,', grammar.length, 'grammar patterns,', index.length, 'sentence words');
  if (live) {
    for (const w of ['resilient','lighthouse','ntentionally']) {
      const m=await enrichWord(make(w));
      console.log(w, m.a, m.e, m.eFa, m.ipa, m.issue);
      if(w==='ntentionally') assert.equal(m.suggestion,'intentionally');
      else assert(m.a && containsTerm(m.e,w) && persianText(m.eFa));
    }
    return;
  }
  const card = make('resilient');
  db.cards.push(card);
  registerWord(card);
  queueWord(card.w);
  queueWord(registerWord(make('lampstand')).w);
  while(updatingWords) await new Promise(resolve=>setTimeout(resolve,5));
  assert(card.a && card.e && card.eFa);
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
