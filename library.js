const PAGE = 30;
let pageOffset = 0;

const sentences = [
  ...examples.values(),
  ...Array.from(studyExamples.values(), pair => ['New', ...pair]),
  ...advancedGrammar.flatMap(entry => entry[3])
];
const sentencesFor = (re, n = 2) => sentences.filter(x => re.test(x[1])).slice(0, n);
const ROOTS = /^(persist|genuine|persever|despond|consider|consisten|percept|flatter|confront|underpin|vulnerab|authentic|obsess|compassion|betray|tender|absor|dedicat|tremendous|ruthless|stigma|destigma|seamless|progress|intrigu|improvis|fascinat|compromise|sweet-talk|thought)/;
function wordKey(w) {
  const words = w.toLowerCase().replace(/\(.*?\)|[^a-z'\- ]/g, ' ').split(/\s+/).filter(x => x && !/^(a|an|the|to|be|someone|something|one's)$/.test(x));
  const root = words.length === 1 && words[0].match(ROOTS);
  return root ? root[1] : words.map(x => x.replace(/(?<=\w{3})(ing|ed|es|s)$/, '').replace(/e$/, '')).join(' ');
}

// Phrases are grouped under a listed word they contain (digital literacy -> literacy),
// otherwise with phrases sharing the same two-word head (come up with ideas / a plan).
const STOP = /^(a|an|the|to|be|of|in|on|for|with|into|onto|someone|something|somebody|one|one's|your|their|my|his|her|its|as|at|by|from|up|out|down|off|away|back|this|that|these|those|it|is|are|was|were|or|and)$/;
const stem = s => s.replace(/(ing|ed|es|s)$/, '');
const faKey = fa => fa.replace(/[\s\u200c.،؛]/g, '');

// One entry per word family or identical Persian meaning; the others become "also".
const phraseExamples = phrases.flatMap(([w, fa, re]) => { const x = sentencesFor(re, 1)[0]; return x ? [[w, fa, ['C1', x[1], x[2]]]] : []; });
const vocab = (() => {
  const out = [], seen = new Map(), singles = new Map(), curated = new Set();
  for (const [w, fa, ex] of [...glossary.map(([w, fa]) => [w, fa, examples.get(w)]), ...phraseExamples]) {
    const keys = [wordKey(w), faKey(fa)];
    const hit = keys.map(k => seen.get(k)).find(Boolean);
    const item = hit || { w, fa, ex, also: [], phrases: [] };
    if (!hit) { out.push(item); if (phraseExamples.some(e => e[0] === w)) curated.add(item); }
    else if (w.toLowerCase() !== item.w.toLowerCase()) item.also.push(w);
    keys.forEach(k => seen.set(k, item));
    if (!w.includes(' ')) singles.set(w.toLowerCase(), item);
  }
  const singlesStem = new Map([...singles.keys()].map(k => [stem(k), k]));
  const attach = (main, item) => { main.phrases.push([item.w, item.fa]); seen.set(wordKey(item.w), main); seen.set(faKey(item.fa), main); out.splice(out.indexOf(item), 1); };
  const heads = new Map();
  for (const item of out.slice()) {
    if (curated.has(item) || !item.w.includes(' ')) continue;
    const toks = item.w.toLowerCase().replace(/[^a-z'\- ]/g, ' ').split(' ').filter(Boolean);
    const anchor = toks.map(t => singlesStem.get(stem(t))).find(Boolean);
    if (anchor && singles.get(anchor) !== item) { attach(singles.get(anchor), item); continue; }
    const head = toks.slice(0, 2).join(' ');
    if (!heads.has(head)) heads.set(head, []);
    heads.get(head).push(item);
  }
  for (const group of heads.values()) {
    if (group.length < 2) continue;
    const main = group.sort((a, b) => a.w.length - b.w.length)[0];
    group.slice(1).forEach(x => attach(main, x));
  }
  return out;
})();

// Saved progress for retired imports stays out of the active deck.
const retiredKeys = new Set(retiredImports.map(row => JSON.stringify(row)));
function activeCards() { return db.cards.filter(c => !c.paused && !retiredKeys.has(JSON.stringify([c.w, c.src, c.j]))); }
const findCard = w => activeCards().find(c => c.w.trim().toLowerCase() === w.trim().toLowerCase());

function levelBadge(level) { return `<span class="badge ${level}">${level}</span>`; }
const normaliseTerm = (text = '') => text.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');
// Estimated levels for the senses used in the personal study examples.
const studyLevels = new Map([
  ['B1', 'eventually gradually'],
  ['B2', 'rural argue dispute accusation gather appealing deliberately lease imply indicate reluctant recognise debate merely intentionally consistent'],
  ['C1', 'vouch deliberate feasible oblivious novice jeopardise affirm grounds advocate conform'],
  ['C2', 'attest vindicate corroborate controvert appraiser attestation']
].flatMap(([level, words]) => words.split(' ').map(w => [w, level])));
studyLevels.set('to weigh well in the mind', 'C1');
const reviewed = new Map([...studyExamples].map(([word, pair]) => [normaliseTerm(word), [studyLevels.get(word) || 'New', ...pair]]));
const byTerm = new Map([...examples].map(([word, item]) => [normaliseTerm(word), item]));
function containsTerm(sentence, word) {
  const term = normaliseTerm(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return term && new RegExp(`(?:^|[^\\p{L}\\p{N}])${term}(?![\\p{L}\\p{N}])`, 'u').test(normaliseTerm(sentence));
}
function sameSentence(a,b) {
  const clean = text => normaliseTerm(text).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  return !!a && !!b && clean(a) === clean(b);
}
function knownExample(word) {
  const key = normaliseTerm(word);
  return reviewed.get(key) || byTerm.get(key) || vocab.find(v => v.w === word)?.ex;
}
// Add these after grouping so an existing phrase never disappears under a new headword.
for (const [w, fa, level, ipa] of sentenceVocabulary) {
  const source = sentences.find(x => containsTerm(x[1], w));
  if (!source || vocab.some(v => normaliseTerm(v.w) === w)) continue;
  const ex = [level, source[1], source[2]];
  PRON[w] = '/' + ipa + '/';
  byTerm.set(w, ex);
  vocab.push({ w, fa, ex, also: [], phrases: [] });
}

// Apply after grouping. The original glossary uses Persian text as a grouping key.
const contextualGlosses = new Map([
  ["Frolic", "با شادی جست‌وخیز کردن"],
  ["Push through", "با وجود دشواری ادامه دادن و بر آن غلبه کردن"],
  ["Serve as", "نقشِ چیزی را داشتن، در حکمِ چیزی بودن"],
  ["Keep your head down", "از حاشیه دور ماندن، جلب توجه نکردن"],
  ["Privilege", "امتیاز ویژه"],
  ["Painfully slow", "به‌طرز آزاردهنده‌ای کند"],
  ["Despondency", "دلسردی و ناامیدی شدید"],
  ["Contribute to", "به تحقق چیزی کمک کردن"],
  ["Entail", "در پی داشتن، مستلزم بودن"],
  ["Sacrifice", "فداکاری، ازخودگذشتگی"],
  ["In favour of", "در حمایت از، به نفعِ"],
  ["Compromise (noun)", "مصالحه، توافقی با امتیازدهی دوطرفه"],
  ["Reduce the risk of", "کاهش دادن خطرِ وقوع چیزی"],
  ["Acquire", "به دست آوردن، به تملک درآوردن"],
  ["Require + gerund", "نیاز به انجام کاری داشتن"],
  ["Require someone to do something", "کسی را به انجام کاری ملزم کردن"],
  ["Feel stagnant", "راکد به نظر رسیدن، حس رکود داشتن"],
  ["Pending", "هنوز در انتظار تصمیم، نهایی‌نشده"],
  ["Gut", "درونی، شهودی (در عبارت «حس درونی»)"],
  ["Ridicule", "تمسخر، ریشخند"],
  ["Call on", "از چیزی کمک گرفتن"],
  ["Manipulate", "به‌طور حساب‌شده بر چیزی اثر گذاشتن، دست‌کاری کردن"],
  ["Outline", "کلیات چیزی را بیان کردن"],
  ["Tormenting", "عذاب دادن، ذهن کسی را آزار دادن"],
  ["Untangle", "به مسئله‌ای پیچیده سر و سامان دادن"],
  ["Blank expression", "چهرهٔ بی‌حالت"],
  ["Sense of inadequacy", "احساس بی‌کفایتی"],
  ["Emotional exposure", "آشکار شدن احساسات شخصی در برابر دیگران"],
  ["Authenticity", "اصالت، واقعی بودن سند"],
  ["Outrun", "سریع‌تر از چیزی پیش رفتن یا پخش شدن"],
  ["Turn out", "سرانجام به شکلی خاص پیش رفتن، از آب درآمدن"],
  ["Toughen", "سخت‌گیرانه‌تر کردن، تشدید کردن"],
  ["Compulsive buying", "خرید وسواس‌گونه"],
  ["Prove to be", "معلوم شدن، از آب درآمدن"],
  ["Turnout (noun)", "میزان مشارکت رأی‌دهندگان"],
  ["Integrity", "سلامت و درست‌کاری در یک فرایند"],
  ["Tender", "مهرآمیز، مهربانانه"],
  ["Clash", "تداخل زمانی، هم‌زمانی ناخواسته"],
  ["Numb", "از شدت شوک کرخت و مبهوت"],
  ["Miserably", "به‌شدت، به‌طرزی فاجعه‌بار"],
  ["Absolutely miserable", "به‌شدت غمگین و درمانده"],
  ["Gloomy", "تیره‌وتار، ناامیدکننده"],
  ["Nudge", "کسی را به‌آرامی به سمتی سوق دادن"],
  ["Prompt", "موجب شدن، باعث شدن"],
  ["Urge", "مصرانه از کسی خواستن"],
  ["Freeze in fear", "از ترس خشک شدن"],
  ["Pin someone down", "کسی را وادار به دادن پاسخی مشخص کردن"],
  ["Grasp", "درک، تسلط ذهنی بر یک موضوع"],
  ["Absorb", "تحمل کردن، از پسِ زیان برآمدن"],
  ["On parade", "در حال رژه"],
  ["Devotion", "دلبستگی و تعهد عمیق"],
  ["Contend", "استدلال کردن، بر این باور بودن"],
  ["Contention", "ادعا، نظر مستدل"],
  ["Squander", "هدر دادن، به باد دادن"],
  ["Misuse", "سوءاستفاده، استفادهٔ نادرست"],
  ["Deplete", "ذخیرهٔ چیزی را کاهش دادن یا تمام کردن"],
  ["Ruthless", "بی‌گذشت، سخت‌گیر"],
  ["Brutally", "به‌شدت، به‌طرزی بی‌پرده (دربارهٔ صراحت کلام)"],
  ["Relentlessly", "بی‌وقفه، بدون توقف"],
  ["Captivated", "مجذوب یا مسحور کرد"],
  ["Play a role", "نقش داشتن، مؤثر بودن"],
  ["Rehearse", "برای اجرا تمرین کردن"],
  ["Improvise", "بداهه اجرا کردن"],
  ["Willingness to take risks", "تمایل به پذیرفتن خطر"],
  ["Cram", "در فرصت کوتاه پیش از امتحان فشرده درس خواندن"],
  ["Congested", "پرترافیک، پرازدحام"],
  ["Take intellectual risks", "در طرح اندیشه‌های تازه خطر کردن"],
  ["Stereotype", "کلیشه، تصور قالبی"],
  ["Seamless", "یکپارچه و هماهنگ، بدون گسست"],
  ["Frictionless", "آسان و بی‌دردسر"],
  ["Content", "راضی، خشنود"],
  ["Be struck by something", "توجه کسی به چیزی جلب شدن"],
  ["Output", "میزان تولید"],
  ["Brownie points", "امتیاز غیررسمی برای جلب رضایت دیگران"],
  ["What purpose does it serve?", "چه فایده‌ای دارد؟"],
  ["Make an assumption", "چیزی را بدون اطمینان فرض کردن"],
  ["Academic conformity", "همرنگی با هنجارهای محیط دانشگاهی"],
  ["potential", "استعداد و توان بالقوه"],
  ["conventional", "رایج، متداول"],
  ["prospect", "چشم‌انداز، امید به وقوع چیزی"],
  ["exposure", "آشکار شدن احساسات شخصی"],
  ["expense", "زیان، هزینه‌ای که کسی متحمل می‌شود"],
]);
const replacedGlosses = new Map();
for (const item of vocab) {
  const fa = contextualGlosses.get(item.w);
  if (!fa) continue;
  replacedGlosses.set(normaliseTerm(item.w), [item.fa, fa]);
  item.fa = fa;
}

// Index the teaching material only. Learners' drafts remain private to their sync data.
const writingTerms = new Map();
const writingRules = new Map();
for (const lesson of writingPractices) {
  const origin = 'Writing Practices · ' + lesson.title;
  const terms = [
    ...lesson.vocabulary,
    ...lesson.reuse.map(([phrase, use, ...details]) => [phrase, ...details, use])
  ];
  for (const [w, fa, en, translation, level, ipa, use] of terms) {
    const key = normaliseTerm(w);
    const existing = vocab.find(v => normaliseTerm(v.w) === key ||
      normaliseTerm(v.w) === 'to ' + key);
    const ex = [level, en, translation];
    sentences.push(ex);
    const entry = existing || { w, fa, ex, also: [], phrases: [] };
    const head = normaliseTerm(entry.w);
    writingTerms.set(head, { origin, w, fa, ex, use });
    if (!existing) {
      PRON[key] = '/' + ipa + '/';
      byTerm.set(key, ex);
      vocab.push(entry);
    }
  }
  const essay = writingSentences(lesson);
  for (const [quote, note, fa, name, translation] of lesson.grammar) {
    const sample = ['C1', essay.find(line => line.includes(quote)), translation];
    sentences.push(sample);
    const existing = grammar.find(g => g[0] === name);
    writingRules.set(name, { origin, sample, note, fa, existing: !!existing });
    if (!existing) grammar.push([name, fa, note, [sample]]);
  }
}

function writingTermHTML(item) {
  const source = writingTerms.get(normaliseTerm(item.w));
  if (!source) return '';
  const extra = item.ex?.[1] !== source.ex[1];
  return `<small class="muted">${esc(source.origin)}</small>
    ${source.use ? `<p class="answer">${esc(source.use)}</p>` : ''}
    ${extra ? `<strong>${esc(source.w)}</strong><span class="fa" lang="fa" dir="rtl">${esc(source.fa)}</span>${exampleHTML(source.w, false, source.ex)}` : ''}`;
}

function cardExample(c, showLevel = false) {
  if (c.edited || (c.fa && c.e !== knownExample(c.w)?.[1])) {
    const gloss = c.fa && c.fa !== c.a ? `<p class="fa" lang="fa" dir="rtl">${esc(c.fa)}</p>` : '';
    return gloss + (c.e ? renderExample(['New',c.e,c.eFa],false) : c.edited ? '' : exampleHTML(c.w,showLevel));
  }
  const item = knownExample(c.w);
  if (!c.e && sameSentence(item?.[1],c.pickedFrom)) return "";
  if (!c.e || c.e === item?.[1]) {
    const fa = studySense(normaliseTerm(c.w), c.e)?.sense[1];
    const gloss = fa && fa !== c.a ? `<p class="fa" lang="fa" dir="rtl">${esc(fa)}</p>` : '';
    return gloss + exampleHTML(c.w, showLevel, item);
  }
  const pair = sentences.find(x => x[1] === c.e);
  return exampleHTML(c.w, false, ['New', c.e, pair?.[2] || c.eFa || '', c.source, c.machineTranslated]);
}

function exampleHTML(word, showLevel = false, given) {
  const item = given || knownExample(word);
  if (!item) return '';
  const key = normaliseTerm(word);
  const model = ieltsExamples.get(key);
  // A personal sentence may use a different sense. Only promote a model over
  // the corresponding library example, leaving user-authored text untouched.
  if (model && !sameSentence(model[0],wordRecord(word)?.pickedFrom) && item[1] === knownExample(key)?.[1] && item[1] !== model[0]) {
    return renderExample([item[0], ...model], showLevel) +
      `<details class="phrases"><summary>Original example</summary>${renderExample(item, false)}</details>`;
  }
  return renderExample(item, showLevel);
}

function renderExample([level, en, fa, source, machine], showLevel) {
  return `<section class="example">${showLevel && level !== 'New' ? levelBadge(level) : ''}<p lang="en" dir="ltr">${esc(en)}</p>${fa ? `<p lang="fa" dir="rtl">${esc(fa)}</p>` : ''}${machine ? '<small>Machine translation</small>' : ''}${sourceHTML(source)}</section>`;
}

// Repair imported dictionary entries without resetting review schedules or custom card text.
const manualMeanings = new Map([
  ['expose to', ['Expose someone to something — to give someone the opportunity to experience something new.', 'کسی را با چیزی آشنا کردن، در معرض چیزی قرار دادن', '/ɪkˈspəʊz tə/']],
  ['intentionally', ['On purpose, rather than by accident.', 'عمداً، از روی قصد', '/ɪnˈtenʃənəli/']],
  ['to weigh well in the mind', ['To consider something carefully before deciding. A formal expression, often phrased as “weigh something up” in everyday English.', 'چیزی را پیش از تصمیم‌گیری به‌دقت در ذهن سنجیدن، سبک‌سنگین کردن', '']]
]);
// The first result from a dictionary can describe a different sense or part of speech.
const exampleSenses = new Map([
  ['rural', ['Relating to the countryside.', 'روستایی']],
  ['argue', ['To give reasons in support of an opinion.', 'استدلال کردن']],
  ['dispute', ['A disagreement or argument.', 'اختلاف، مشاجره']],
  ['attest', ['To confirm that something is true, often from personal experience.', 'گواهی دادن، تأیید کردن']],
  ['vouch', ['To say from personal knowledge that someone or something can be trusted.', 'ضمانت کردن، تضمین کردن']],
  ['gather', ['To understand or infer something from available information.', 'برداشت کردن، استنباط کردن']],
  ['vindicate', ['To show that someone was wrongly blamed.', 'بی‌گناهی کسی را ثابت کردن']],
  ['controvert', ['To argue against a claim or theory.', 'رد کردن، به چالش کشیدن']],
  ['appealing', ['Attractive or interesting.', 'جذاب، دلپذیر']],
  ['deliberately', ['On purpose.', 'عمداً، آگاهانه']],
  ['deliberate', ['To consider or discuss something carefully before deciding.', 'به‌دقت بررسی کردن، مشورت کردن']],
  ['lease', ['To let someone use property for an agreed period in return for payment.', 'اجاره دادن']],
  ['oblivious', ['Unaware of something happening around you.', 'بی‌خبر، غافل']],
  ['novice', ['Someone who is new to an activity.', 'تازه‌کار، مبتدی']],
  ['imply', ['To suggest something without saying it directly.', 'تلویحاً بیان کردن، غیرمستقیم رساندن']],
  ['indicate', ['To show or suggest something.', 'نشان دادن']],
  ['reluctant', ['Unwilling or hesitant to do something.', 'بی‌میل، مردد']],
  ['affirm', ['To state firmly that something is true.', 'تأیید کردن']],
  ['attestation', ['Formal confirmation that something is true.', 'گواهی، تأیید رسمی']],
  ['grounds', ['Reasons for a belief, decision or action.', 'دلایل، مستندات']],
  ['advocate', ['To publicly support a course of action.', 'حمایت کردن، طرفداری کردن']],
  ['debate', ['To discuss different sides of a question.', 'بحث و مناظره کردن']],
  ['accusation', ['A claim that someone has done something wrong.', 'اتهام']],
  ['corroborate', ['To support an account with further evidence.', 'با شواهد بیشتر تأیید کردن']],
  ['feasible', ['Possible to do in practice.', 'عملی، امکان‌پذیر']],
  ['jeopardise', ['To put something at risk.', 'به خطر انداختن']],
  ['appraiser', ['Someone who estimates the value of an object.', 'کارشناس ارزیابی ارزش یا قیمت']],
  ['recognise', ['To identify something you have seen before.', 'بازشناختن، تشخیص دادن']],
  ['merely', ['Only or simply, without anything more.', 'فقط، صرفاً']],
  ['conform', ['To meet a rule or standard.', 'مطابقت داشتن با، مطابق بودن با']],
  ['gradually', ['Little by little over time.', 'به‌تدریج، کم‌کم']],
  ['consistent', ['Regular and sustained over time.', 'منظم و مستمر']],
  ['commute', ['The regular journey between home and work.', 'رفت‌وآمد روزانه بین خانه و محل کار']],
  ['although', ['Used to introduce a fact that contrasts with the main point.', 'اگرچه، با اینکه']],
  ['distinct', ['Clear enough to be heard easily.', 'واضح، رسا']],
  ['eventually', ['In the end, often after a long time.', 'سرانجام، بالاخره']]
]);
// Keep additions separate from the dated study snapshot used by vocabOrder.
byTerm.set('expose to', ['B2',
  'Schools can expose pupils to different perspectives by asking them to compare how two newspapers report the same event.',
  'مدارس می‌توانند از دانش‌آموزان بخواهند نحوهٔ پوشش یک رویداد واحد را در دو روزنامه مقایسه کنند و از این طریق آنان را با دیدگاه‌های گوناگون آشنا کنند.']);
byTerm.set('commute', examples.get("Drain someone's energy"));
byTerm.set('although', examples.get('Rewarding'));
byTerm.set('distinct', ['B2', 'Her voice was distinct despite the heavy traffic.',
  'با وجود سروصدای ترافیک سنگین، صدایش به‌وضوح شنیده می‌شد.']);
Object.assign(PRON, { commute: '/kəˈmjuːt/', although: '/ɔːlˈðəʊ/', distinct: '/dɪˈstɪŋkt/' });

PRON['yield benefits'] = '/jiːld ˈbenɪfɪts/';
const lessonKeys = new Set(['expose to']);
for (const [key, sound, meaning, fa, en, translation] of expressionLessons) {
  lessonKeys.add(key);
  manualMeanings.set(key,[meaning,fa,'/'+sound+'/']);
  byTerm.set(key,['C1',en,translation]);
}
for (const key of [...lessonKeys]) {
  const [meaning,fa,ipa] = manualMeanings.get(key);
  const variants = [['to '+key,'/tə '+ipa.slice(1)]];
  if (key.startsWith('be ')) variants.push([key.slice(3),ipa.replace('/bi ','/')]);
  if (/^(expose|provide|prevent|equip|attribute|subject) /.test(key)) {
    const [verb,prep] = key.split(' ');
    const object = verb === 'attribute' ? 'something' : 'someone';
    const sound = object === 'someone' ? 'ˈsʌmwʌn' : 'ˈsʌmθɪŋ';
    const full = verb+' '+object+' '+prep, fullIPA = ipa.replace(' ',' '+sound+' ');
    variants.push([full,fullIPA],[full+' '+(verb === 'prevent' ? 'doing something' : 'something'),
      fullIPA.slice(0,-1)+(verb === 'prevent' ? ' ˈduːɪŋ' : '')+' ˈsʌmθɪŋ/']);
  }
  for (const [alias,pronunciation] of variants) {
    if (manualMeanings.has(alias)) continue;
    lessonKeys.add(alias);
    manualMeanings.set(alias,[meaning,fa,pronunciation]);
    byTerm.set(alias,byTerm.get(key));
  }
}

function studySense(key, sentence) {
  const sense = manualMeanings.get(key) || exampleSenses.get(key);
  if (!sense) return;
  const pair = knownExample(key);
  if (pair && (!sentence || sentence === pair[1])) return { pair, sense };
}

// Only replace earlier defaults and identifiable lookup errors. A different
// example can signal a different sense, even when the headword is identical.
function repairSingle(row, linkedLookup) {
  const key = normaliseTerm(row.w);
  const lesson = singleCatalog.get(key);
  if (!lesson || (row.q && row.q !== 'Word')) return false;
  const [a,fa,ipa] = manualMeanings.get(key);
  const [,e,eFa] = lesson.ex;
  if (sameSentence(e,row.pickedFrom) || row.customExampleFa || row.customAnswer || row.customFa) return false;
  const starter = seed.some(([,w,,example]) => w === key && example === row.e);
  const lookup = linkedLookup || (row.auto && (row.unverifiedMeaning || row.machineTranslated || !row.e));
  if (!starter && !lookup && row.e !== e && !previousSingles.get(key).has(row.e)) return false;
  const updates = {a,fa,ipa,e,eFa};
  if (row.unverifiedMeaning) updates.unverifiedMeaning = false;
  if (row.machineTranslated) updates.machineTranslated = false;
  if (row.issue) updates.issue = '';
  if (row.suggestion) updates.suggestion = '';
  if (Object.keys(updates).every(k=>row[k] === updates[k])) return false;
  Object.assign(row,updates);
  return true;
}

function repairVocabulary(data) {
  let changed = false;
  const originals = new Map();
  for (const row of [...Object.values(data.vocabEdits || {}),...data.cards.filter(c=>c.edited)]) {
    const key = normaliseTerm(row.w);
    if ((key === 'correspondence' && row.a === 'Friendly discussion.' && /private correspondence/i.test(row.e)) ||
        (key === 'intriguing' && row.a?.startsWith('To conceive or carry out a secret plan') && /intriguing pattern/i.test(row.e))) {
      const [a,fa,ipa] = manualMeanings.get(key);
      Object.assign(row,{a,fa,ipa});
      changed = true;
    }
    if (key === 'yield benefits' && !row.eFa && sameSentence(row.e,'Investing in renewable energy sources will yield benefits for generations to come.')) {
      row.eFa = 'سرمایه‌گذاری در منابع انرژی تجدیدپذیر برای نسل‌های آینده سودمند خواهد بود.';
      changed = true;
    }
  }
  const automatic = new Map((data.words || []).filter(w=>!w.edited && (w.unverifiedMeaning ||
    (w.auto && w.ipaTried && !w.customAnswer && !w.customExampleFa && !w.customFa))).map(w=>[normaliseTerm(w.w),w.e]));
  // A gloss-only edit also stored the old automatic example. Refresh untouched fields.
  for (const [key,edit] of Object.entries(data.vocabEdits || {})) {
    const lesson = singleCatalog.get(key);
    if (!lesson || !edit.times || edit.times.e || edit.times.eFa || edit.times.a || edit.times.w || !edit.times.fa) continue;
    const [,e,eFa] = lesson.ex;
    for (const row of [edit,...data.cards.filter(c=>c.vocabId === key && c.edited && c.e === edit.e)]) {
      if (sameSentence(e,row.pickedFrom) || (row.e===e && row.eFa===eFa && row.a===lesson.note)) continue;
      Object.assign(row,{a:lesson.note,e,eFa,ipa:PRON[key]});
      changed = true;
    }
  }
  for (const row of [...(data.words || []), ...data.cards]) {
    if (row.edited) continue;
    let key = normaliseTerm(row.w);
    if (key === 'something do little to something' && !row.e) {
      row.w = 'Something does little to + verb';
      if (row.vocabId === key) row.vocabId = normaliseTerm(row.w);
      if (data.reviewStatus?.[key]) {
        data.reviewStatus[normaliseTerm(row.w)] ??= data.reviewStatus[key];
        delete data.reviewStatus[key];
      }
      key = normaliseTerm(row.w);
      changed = true;
    }
    if (lessonKeys.has(key) && !row.e && !row.customAnswer && !row.customExampleFa) {
      const [a,fa,ipa] = manualMeanings.get(key);
      const [,e,eFa] = knownExample(key);
      if (!sameSentence(e,row.pickedFrom) && (!row.a || row.a === row.fa)) {
        Object.assign(row,{a,fa:row.customFa || key === 'holding something up' ? row.fa || fa : fa,ipa,e,eFa,issue:'',unverifiedMeaning:false});
        changed = true;
      }
    }
    if (repairSingle(row, automatic.has(key) && row.e === automatic.get(key))) changed = true;
    const previous = previousExpressions.get(key);
    if (previous && (!row.q || ['Word','Expression'].includes(row.q))) {
      const [meaning,fa] = manualMeanings.get(key);
      const pair = knownExample(key);
      const oldPair = previous.examples.find(([en,translation]) => en === row.e && (!row.eFa || row.eFa === translation));
      if (oldPair && !row.customExampleFa && (expressionRevisions.get(key)?.[3] || lessonKeys.has(key)) &&
          !sameSentence(pair[1],row.pickedFrom) && (row.e !== pair[1] || row.eFa !== pair[2])) {
        row.e = pair[1];
        row.eFa = pair[2];
        changed = true;
      }
      if (!row.customAnswer && (row.a === previous.a || row.a === previous.fa) && row.a !== meaning) {
        row.a = meaning;
        changed = true;
      }
      if (!row.customFa && row.fa === previous.fa && row.fa !== fa) {
        row.fa = fa;
        changed = true;
      }
    }
    if (key === 'merely' && row.a === 'Wholly, entirely.') {
      row.a = 'Only or simply, without anything more.';
      changed = true;
    }
    if (key === 'conform' && row.a?.startsWith('(of persons, often followed by to)')) {
      row.a = 'To follow a rule or meet a standard.';
      changed = true;
    }
    if (key === 'keep someone going' && row.a === 'به کسی انگیزه ادامه دادن دادن') {
      row.a = 'به کسی انگیزهٔ ادامه دادن بخشیدن';
      changed = true;
    }
    if ((lessonKeys.has(key) || expressionCatalog.has(key)) && !row.ipa) {
      row.ipa = manualMeanings.get(key)[2];
      changed = true;
    }
    if (PRON[key] && !row.ipa && !key.includes(' ')) {
      row.ipa = PRON[key];
      changed = true;
    }
  }
  for (const rows of [data.words || [], data.cards]) {
    for (const row of rows) {
      if (row.edited) continue;
      if (normaliseTerm(row.w) === 'ntentionally') {
        row.w = 'intentionally';
        changed = true;
      }
    }
  }
  for (const entry of data.words || []) {
    if (entry.edited) continue;
    const key = normaliseTerm(entry.w);
    const match = studySense(key, entry.e);
    if (!match || sameSentence(match.pair[1],entry.pickedFrom)) continue;
    const { pair, sense } = match;
    const updates = { e: pair[1], eFa: entry.customExampleFa ? entry.eFa : pair[2], fa: entry.customFa ? entry.fa : sense[1] };
    if (!entry.customAnswer) updates.a = sense[0];
    if (entry.unverifiedMeaning) updates.unverifiedMeaning = false;
    if (entry.machineTranslated) updates.machineTranslated = false;
    if (entry.issue) updates.issue = '';
    if (entry.suggestion) updates.suggestion = '';
    if (sense.length > 2 || entry.ipa) updates.ipaTried = true;
    if (sense[2]) updates.ipa = sense[2];
    if (Object.keys(updates).every(k => entry[k] === updates[k])) continue;
    originals.set(key, { ...entry });
    Object.assign(entry, updates);
    changed = true;
  }
  for (const card of data.cards) {
    if (card.edited || (card.q && !['Word','Expression'].includes(card.q))) continue;
    const key = normaliseTerm(card.w);
    const model = ieltsExamples.get(key);
    const originalItem = knownExample(card.w);
    const item = model && expressionCatalog.has(key) && !card.customExampleFa && !sameSentence(model[0],card.pickedFrom) &&
      (!card.e || card.e === originalItem?.[1] || card.e === model[0]) ? [originalItem?.[0] || 'New',...model] : originalItem;
    if (!item || sameSentence(item[1],card.pickedFrom)) continue;
    const original = originals.get(key);
    const starter = seed.some(([, w, , e]) => w === card.w && e === card.e);
    if (card.e && card.e !== item[1] && card.e !== originalItem?.[1] && card.e !== original?.e && !starter) continue;
    const replaced = replacedGlosses.get(key);
    if (replaced && card.a === replaced[0]) {
      card.a = replaced[1];
      changed = true;
    }
    const sense = studySense(key, originalItem?.[1])?.sense;
    if (sense && (!card.a || card.a === original?.a || card.a === original?.fa || card.a === 'به خوبی در ذهن بسنجید')) {
      const answer = sense[card.a && card.a === original?.fa ? 1 : 0];
      if (card.a !== answer) { card.a = answer; changed = true; }
    }
    if ((lessonKeys.has(key) || expressionCatalog.has(key)) && sense) {
      if (card.a === sense[1] || card.a === expressionCatalog.get(key)?.fa) {
        card.a = sense[0];
        changed = true;
      }
      for (const [field,value] of [['fa',sense[1]],['ipa',sense[2]]]) {
        if (!card[field]) { card[field] = value; changed = true; }
      }
    }
    if (sense && !card.customExampleFa && card.eFa !== item[2]) {
      card.eFa = item[2];
      card.machineTranslated = false;
      changed = true;
    }
    if (card.e !== item[1]) {
      card.e = item[1];
      changed = true;
    }
  }
  return changed;
}

const myWords = () => db.words ??= [];
/* British IPA for built-in words and expressions, then saved lookups. */
function ipaFor(w) {
  const k = normaliseTerm(String(w || ''));
  if (!k) return '';
  if (lessonKeys.has(k)) return manualMeanings.get(k)[2];
  if (PRON[k]) return PRON[k];
  const mine = myWords().find(m => m.w.trim().toLowerCase() === k);
  if (mine && mine.ipa) return mine.ipa;
  const card = db.cards.find(c => c.w.trim().toLowerCase() === k);
  return (card && card.ipa) || PRON[k] || '';
}
function ipaFromWikitext(wt) {
  const en = wt.search(/(^|\n)==\s*English\s*==/); if (en < 0) return '';
  const start = wt.indexOf('===Pronunciation===', en); if (start < 0) return '';
  const rest = wt.slice(start), end = rest.slice(1).search(/\n==/), sec = end >= 0 ? rest.slice(0, end + 1) : rest;
  const lines = sec.split('\n').filter(l => /\{\{IPA\|en\|/.test(l));
  const pick = lines.find(l => /a=[^}|]*(RP|UK|Britain|England)/i.test(l)) || lines[0]; if (!pick) return '';
  return pick.replace(/^.*?\{\{IPA\|en\|/, '').replace(/\}\}.*$/, '').split('|').map(s => s.trim().match(/^(?:\/[^/<>]+\/|\[[^\]<>]+\])/)?.[0]).find(Boolean) || '';
}
// Before addedAt, the curated study examples covered the personal library
// at the sentence release. Keep later personal additions ahead of that batch.
// Stable sort preserves saved order within each undated group.
const sentenceBatch = new Set(sentenceVocabulary.map(([w]) => normaliseTerm(w)));
const newestFirst = (a, b) => (b.addedAt || 0) - (a.addedAt || 0);
function vocabOrder(v) {
  if (v.addedAt) return v.addedAt;
  const key = normaliseTerm(v.w);
  if (v.mine && !reviewed.has(key) && !sentenceBatch.has(key)) return 4;
  if (writingTerms.has(key)) return 3.5;
  if (sentenceBatch.has(key)) return 3;
  if (v.mine) return 2;
  return 1;
}
// Only reviewed equivalents share an identity. A common stem or a matching
// Persian gloss alone cannot distinguish synonyms, opposites or parts of speech.
const equivalentTerms = [
  ['fulfil your potential', "fulfil one's potential"],
  ['step out of your comfort zone', 'step outside your comfort zone'],
  ['lie less in x than in y', 'x lies less in a than in b'],
  ['incorporate a into b', 'incorporate x into y'],
  ['put knowledge into practice', 'to put that knowledge into practice', 'putting knowledge into practice', 'put that knowledge into practice'],
  ['play a role in', 'play a role'],
  ['lead to', 'lead to + noun/gerund'],
  ['without compromising', 'without compromising x'],
  ['sacrifice x in favour of y', 'sacrifice a in favour of b'],
  ['dedicate yourself to something', 'dedicate oneself to', 'dedicate oneself to something'],
  ['pledge allegiance to', 'pledge allegiance'],
  ['push through', 'push through something'],
  ['come up with ideas', 'come up with an idea'],
  ['face challenges', 'face a challenge'],
  ['acquiring new knowledge', 'acquire new knowledge'],
  ['to stand out', 'stand out'],
  ['in the face of something', 'in the face of']
];
const termGroups = new Map(equivalentTerms.flatMap(group => group.map(w => [w, group])));
function vocabKey(w) {
  const key = normaliseTerm(w);
  return termGroups.get(key)?.[0] || key;
}

// The source records stay intact for sync, pronunciation and spaced repetition.
// Fold only the Library view. Each variant keeps its own meaning and example.
function foldVocabulary(rows) {
  const groups = new Map();
  for (const row of rows) {
    const key = vocabKey(row.w);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return Array.from(groups, ([key, members]) => {
    const main = members.find(v => v.mine) || members.find(v => normaliseTerm(v.w) === key) || members[0];
    const item = { ...main, also: [], phrases: [], variants: [] };
    const examplesSeen = new Set();
    const addVariant = v => {
      const id = JSON.stringify([normaliseTerm(v.w), v.fa, v.note, v.ex]);
      if (examplesSeen.has(id)) return;
      examplesSeen.add(id);
      if (v !== main) item.variants.push(v);
    };
    addVariant(main);
    const related = new Map();
    for (const v of members) {
      addVariant(v);
      for (const w of v.also) {
        if (vocabKey(w) !== key) item.also.push(w);
      }
      for (const pair of v.phrases) {
        const k = vocabKey(pair[0]);
        if (k !== key && !groups.has(k) && !related.has(k)) related.set(k,pair);
      }
    }
    for (const k of [key, ...related.keys()]) {
      if (k !== key && groupedGlossary.get(k)?.length === 1) continue;
      for (const variant of groupedGlossary.get(k) || []) {
        if (!members.some(v => v.w === variant.w && !v.mine)) addVariant(variant);
      }
    }
    for (const alias of item.also) {
      const row = expressionCatalog.get(normaliseTerm(alias)) || singleCatalog.get(normaliseTerm(alias));
      if (row && !groups.has(vocabKey(alias)) && !related.has(vocabKey(alias))) addVariant(row);
    }
    item.phrases = [...related].filter(([k]) => (groupedGlossary.get(k)?.length || 0) <= 1).map(([,pair]) => pair);
    return item;
  });
}

const groupedGlossary = new Map();
for (const [w, fa, ex] of [...glossary.map(([w, fa]) => [w, fa, examples.get(w)]), ...phraseExamples]) {
  const key = vocabKey(w);
  if (!groupedGlossary.has(key)) groupedGlossary.set(key, []);
  groupedGlossary.get(key).push({ w, fa, ex });
}

// Also index the expressions nested under other headwords. Preserve the
// existing example and its matching translation as one unit.
const expressionCatalog = new Map();
const previousExpressions = new Map();
function reviseExpression(v) {
  const key = normaliseTerm(v.w);
  const revision = expressionRevisions.get(key);
  if (!revision) return;
  const [meaning, fa, en, translation] = revision;
  const model = ieltsExamples.get(key);
  if (!previousExpressions.has(key)) {
    previousExpressions.set(key, {a:v.note, fa:v.fa, examples:[v.ex.slice(1,3), ...(model ? [model] : [])]});
  }
  if (key === 'distinct advantages') previousExpressions.get(key).fa = 'مزایای خاص و متمایز';
  v.note = meaning || v.note;
  v.fa = fa || v.fa;
  if (translation) {
    v.ex = [v.ex[0], en || model?.[0] || v.ex[1], translation];
    if (model) ieltsExamples.set(key, v.ex.slice(1));
  }
}

for (const v of [...vocab, ...Array.from(groupedGlossary.values()).flat()]) {
  const key = normaliseTerm(v.w);
  const note = expressionGlosses.get(key);
  if (!note) continue;
  v.note ||= note;
  reviseExpression(v);
  if (expressionCatalog.has(key)) continue;
  expressionCatalog.set(key,v);
  if (reviewed.has(key) && previousExpressions.has(key)) {
    previousExpressions.get(key).examples.push(reviewed.get(key).slice(1,3));
    reviewed.set(key,v.ex);
  }
  byTerm.set(key,v.ex);
  manualMeanings.set(key,[v.note,v.fa,manualMeanings.get(key)?.[2] || PRON[key]]);
}
for (const v of vocab) {
  v.phrases = v.phrases.map(([w,fa]) => [w,expressionRevisions.get(normaliseTerm(w))?.[1] || fa]);
}

// Resolve the displayed sense and bilingual model together, including nested forms.
const singleCatalog = new Map();
const previousSingles = new Map();
for (const [key,[note,fa,ipa,en,translation]] of singleLessons) {
  const original = knownExample(key);
  const model = ieltsExamples.get(key);
  const pair = en ? [en,translation] : model || original.slice(1,3);
  const ex = [original?.[0] || 'New',...pair];
  previousSingles.set(key,new Set([original?.[1],model?.[0]].filter(Boolean)));
  singleCatalog.set(key,{w:key,note,fa,ex});
  byTerm.set(key,ex);
  if (reviewed.has(key)) reviewed.set(key,ex);
  if (model) ieltsExamples.set(key,pair);
  manualMeanings.set(key,[note,fa,ipa]);
  PRON[key] = ipa;
}
for (const v of [...vocab,...Array.from(groupedGlossary.values()).flat()]) {
  const key = normaliseTerm(v.w);
  const lesson = singleCatalog.get(key);
  if (!lesson) continue;
  if (v.ex) previousSingles.get(key).add(v.ex[1]);
  Object.assign(v,{note:lesson.note,fa:lesson.fa,ex:[v.ex?.[0] || lesson.ex[0],...lesson.ex.slice(1)]});
}

// Keep session examples searchable without changing the identity of existing cards.
const studyLabel = 'Grammar session';
const sessionHeads = new Set(['serve as','a valuable lesson','advance a career','room to reflect',
  'career advancement','proficiency','excessive','effective time management','perseverance','resilience']);
const advancedTerms = new Set(['serve as a catalyst for','serve as a deterrent to','serve as a stepping stone to',
  'blind spots','shortcomings','proficient','proficiently','leave someone little room to do something',
  'room for error','room for negotiation','room for manoeuvre','leave little room for doubt','reflect upon',
  'a temporary posting abroad','career progression','climb the career ladder','catalyst','deterrent','inversion',
  'broaden professional horizons','enhance employment prospects','overseas posting']);
for (const [w] of sessionTerms) sessionHeads.add(normaliseTerm(w));
for (const [w,fa,ipa,note,en,translation] of [...sessionTerms,...additionalTerms]) {
  const key = normaliseTerm(w);
  if (vocab.some(v=>vocabKey(v.w) === vocabKey(w))) continue;
  const ex = [advancedTerms.has(w) ? 'C1' : 'B2',en,translation];
  const item = {w,fa,note,ex,also:[],phrases:[]};
  vocab.push(item);
  sentences.push(ex);
  byTerm.set(key,ex);
  PRON[key] = ipa;
  manualMeanings.set(key,[note,fa,ipa]);
  if (key.includes(' ')) expressionCatalog.set(key,item);
  else {
    singleCatalog.set(key,item);
    previousSingles.set(key,new Set());
  }
}

// Reuse dictionary entries and attach alternative examples to the same headword.
const alternatives = new Map();
for (const [word, gloss, pairs] of exampleSets) {
  const key = vocabKey(word);
  if (!vocab.some(v=>vocabKey(v.w)===key)) {
    const entry = singleCatalog.get(word);
    if (entry) vocab.push({...entry,also:[],phrases:[]});
  }
  alternatives.set(key,{gloss,pairs,search:[gloss,...pairs.flat()].join(' ')});
}
function alternativeExamples(v) {
  const group = alternatives.get(v.originalKey || vocabKey(v.w));
  if (!group) return '';
  const seen = [v,...(v.variants || [])].map(row=>row.ex?.[1]);
  const rows = group.pairs.filter(([en])=>!seen.some(other=>sameSentence(en,other)));
  if (!rows.length) return '';
  return `<details class="phrases"><summary>More examples · <span lang="fa" dir="rtl">${esc(group.gloss)}</span></summary>
    ${rows.map(pair=>renderExample(['New',...pair],false)).join('')}</details>`;
}

const practiceNotes = new Map();
const sessionNotes = new Map();
function addStudyRule(target,label,[name,fa,note,en,translation,parts,drills]) {
  const sample = ['New',en,translation];
  sentences.push(sample);
  const existing = grammar.find(g=>g[0]===name);
  if (!existing) grammar.push([name,fa,note,[sample]]);
  target.set(name,{label,parts,drills,extra:existing ? [note,fa,sample] : null,
    search:[label,fa,note,en,translation,...parts.flat(2),...drills.flat()].join(' ')});
}

for (const rule of sessionRules) addStudyRule(sessionNotes,studyLabel,rule);
for (const rule of practiceRules) addStudyRule(practiceNotes,'Practice',rule);

// Starter cards predate the full expression lessons. Prefer the bilingual
// lesson over the original short prompt, including after a sync.
for (const key of ['keep track of','get the hang of','to weigh well in the mind']) {
  const [note,fa,ipa] = manualMeanings.get(key);
  const original = reviewed.get(key);
  const entry = {w:key,note,fa,ex:original};
  if (byTerm.has(key) && lessonKeys.has(key)) {
    previousExpressions.set(key,{a:note,fa,examples:[original.slice(1)]});
    entry.ex = byTerm.get(key);
  } else reviseExpression(entry);
  reviewed.set(key,entry.ex);
  manualMeanings.set(key,[entry.note,entry.fa,ipa]);
}

// This synonym was attached to a secondary heading lost during grouping.
const tremendous = vocab.find(v => v.w === 'Tremendous');
const pressure = expressionCatalog.get('tremendous pressure');
if (!tremendous.phrases.some(([w]) => w === pressure.w)) tremendous.phrases.push([pressure.w,pressure.fa]);

function relatedExpression(w,fa) {
  const v = expressionCatalog.get(normaliseTerm(w)) || singleCatalog.get(normaliseTerm(w));
  fa = v?.fa || fa;
  const ipa = ipaFor(w);
  return `<li><strong dir="auto">${esc(w)}</strong> ${ipa ? `<span class="ipa">${esc(ipa)}</span>` : ''}${speakButton(w)}
    ${fa ? `<span lang="fa" dir="rtl">${esc(fa)}</span>` : ''}
    ${v ? `<p class="answer">${esc(v.note)}</p>${exampleHTML(w,false,v.ex)}` : ''}</li>`;
}

function variantHTML(item) {
  if (!item.variants?.length) return '';
  const seen = new Set([JSON.stringify(item.ex?.slice(1))]);
  const rows = item.variants.map(v => {
    const key = JSON.stringify(v.ex?.slice(1));
    const example = v.ex && !seen.has(key) ? exampleHTML(v.w, true, v.ex) : '';
    seen.add(key);
    const ipa = ipaFor(v.w);
    return `<div><strong>${esc(v.w)}</strong> ${ipa ? `<span class="ipa">${esc(ipa)}</span>` : ''}${speakButton(v.w)}
      ${v.fa ? `<p dir="rtl" lang="fa">${esc(v.fa)}</p>` : ''}
      ${v.note ? `<p class="answer">${esc(v.note)}</p>` : ''}
      ${example}${normaliseTerm(v.w) !== normaliseTerm(item.w) ? writingTermHTML(v) : ''}</div>`;
  });
  return `<details class="phrases"><summary>Other forms and examples (${rows.length})</summary>${rows.join('')}</details>`;
}

function allVocab() {
  const added = myWords().map(m => ({
    w: m.w, fa: m.fa, note: m.a, unverifiedMeaning: m.unverifiedMeaning, addedAt: m.addedAt, mine: true, also: [], phrases: [],
    ex: m.e ? [studyLevels.get(normaliseTerm(m.w)) || byTerm.get(normaliseTerm(m.w))?.[0] || 'New',
      m.e, m.eFa, m.source, m.machineTranslated] : sameSentence(knownExample(m.w)?.[1],m.pickedFrom) ? null : knownExample(m.w), pickedFrom:m.pickedFrom
  }));
  return foldVocabulary([...added, ...vocab].sort((a, b) => vocabOrder(b) - vocabOrder(a))).map(v => {
    const originalKey = vocabKey(v.w);
    const edit = db.vocabEdits?.[originalKey];
    if (!edit?.w) return { ...v, originalKey };
    return { ...v, originalKey, edited: true, unverifiedMeaning: false, w: edit.w, note: edit.a, fa: edit.fa,
      ex: edit.e ? [v.ex?.[0] || 'New', edit.e, edit.eFa] : null };
  });
}

// Retain explicit Fresh decisions so an older sync cannot resurrect Reviewed.
function mergeReviewStatus(...sources) {
  const result = Object.create(null);
  for (const source of sources) {
    for (const [key, status] of Object.entries(source || {})) {
      if (typeof status?.done !== 'boolean' || !Number.isFinite(status.at)) continue;
      if (!result[key] || status.at > result[key].at) result[key] = status;
    }
  }
  return result;
}
function importPastReviews(data) {
  let changed = false;
  for (const c of data.cards) {
    if (c.paused || retiredKeys.has(JSON.stringify([c.w, c.src, c.j])) || !['Word', 'Expression'].includes(c.q)) continue;
    const key = normaliseTerm(c.w);
    if (Object.hasOwn(data.reviewStatus || {}, key)) continue;
    (data.reviewStatus ??= {})[key] = { done: true, at: 0 };
    changed = true;
  }
  return changed;
}
function reviewFor(w) {
  const key = normaliseTerm(w);
  let latest;
  for (const alias of termGroups.get(key) || [key]) {
    const status = db.reviewStatus?.[alias];
    if (status && (!latest || status.at > latest.at || (status.at === latest.at && status.done))) latest = status;
  }
  return latest;
}
const isReviewed = w => reviewFor(w)?.done === true;
function setReviewed(w, done) {
  const key = vocabKey(w);
  const states = db.reviewStatus ??= {};
  states[key] = { done, at: Math.max(Date.now(), (reviewFor(w)?.at || 0) + 1) };
}
function linkedCards(w) {
  return db.cards.filter(c => ['Word','Expression'].includes(c.q) &&
    !retiredKeys.has(JSON.stringify([c.w, c.src, c.j])) && vocabKey(c.w) === vocabKey(w));
}
function wordFields(v) {
  const model = !v.edited && !sameSentence(ieltsExamples.get(normaliseTerm(v.w))?.[0],v.pickedFrom) && v.ex?.[1] === knownExample(v.w)?.[1] && ieltsExamples.get(normaliseTerm(v.w));
  const [e, eFa] = model || v.ex?.slice(1) || [];
  return { w:v.w, a:v.note || '', fa:v.fa || '', e:e || '', eFa:eFa || '' };
}
function saveWordEdit(v, fields) {
  const {w,a,fa,e,eFa} = fields;
  const key = vocabKey(w);
  if (allVocab().some(x => x.originalKey !== v.originalKey && [x.originalKey,vocabKey(x.w)].includes(key)) ||
      (key !== vocabKey(v.w) && linkedCards(w).length)) {
    toast('That word already exists.');
    return false;
  }
  const edits = db.vocabEdits ??= {};
  const previous = edits[v.originalKey];
  const at = Math.max(Date.now(),(previous?.at || 0)+1);
  const values = {w,a,fa,e,eFa};
  const original = wordFields(v);
  const times = {};
  for (const k of Object.keys(values))
    times[k] = values[k] === original[k] ? previous?.times?.[k] ?? previous?.at ?? 0 : at;
  edits[v.originalKey] = {...values,at,times};
  const done = isReviewed(v.w);
  for (const card of linkedCards(v.w)) {
    if (w !== card.w) Object.assign(card,{ipa:'',ipaTried:false});
    card.vocabId = v.originalKey;
    card.syncName ||= card.w;
    card.textAt = edits[v.originalKey].at;
    Object.assign(card,{w,a:a || fa,fa,e,eFa,edited:true,source:null,machineTranslated:false,q:w.includes(' ') ? 'Expression':'Word'});
  }
  if (key !== vocabKey(v.w)) setReviewed(w,done);
  return true;
}
function changeReviewStatus(button) {
  const w = button.dataset.word;
  const v = allVocab().find(x => x.w === w);
  if (!v) return;
  const cards = linkedCards(w);
  const done = !cards.some(c => !c.paused);
  if (!cards.length) {
    const fields = wordFields(v);
    db.cards.push({...fields,vocabId:v.originalKey,pickedFrom:v.pickedFrom,a:fields.a || fields.fa,edited:!!v.edited,q:w.includes(' ') ? 'Expression':'Word',
      b:1,d:date(),addedAt:Date.now()});
  }
  setReviewed(w, done);
  for (const card of linkedCards(w)) {
    card.paused = !done;
    card.membershipAt = reviewFor(w).at;
  }
  save();
  searchLibrary(pageOffset);
  refreshCounts();
  toast('“' + w + '” moved to ' + (done ? 'Leitner · Reviewed' : 'Fresh'));
}
const reviewFilters = ['Fresh', 'Reviewed', 'All'];
function filterVocab(entries, filter) {
  if (filter === 'Fresh') return entries.filter(v => !isReviewed(v.w));
  // A quiz changes reviewedAt and the due date, but not when a card joined Leitner.
  const joined = new Map();
  for (const card of activeCards()) {
    if (!['Word','Expression'].includes(card.q)) continue;
    const key = vocabKey(card.w);
    joined.set(key, Math.max(joined.get(key) || 0, card.membershipAt || 0, card.addedAt || 0));
  }
  const rows = [];
  for (const v of entries) {
    const status = reviewFor(v.w);
    if (filter === 'Reviewed' && !status?.done) continue;
    const added = Math.max(v.addedAt || 0, ...(v.variants || []).map(x => x.addedAt || 0));
    const enrolled = status?.done ? joined.get(vocabKey(v.w)) || status.at : 0;
    rows.push({v, time:Math.max(added, enrolled || 0)});
  }
  // Stable sort keeps the original batch order for undated entries.
  return rows.sort((a,b) => b.time - a.time).map(row => row.v);
}
function vocabularyResults(matches) {
  const entries = allVocab().filter(matches);
  const reviewed = entries.filter(v => isReviewed(v.w)).length;
  const counts = { Fresh: entries.length - reviewed, Reviewed: reviewed, All: entries.length };
  for (const name of reviewFilters) $('total-' + name).textContent = nf.format(counts[name]);
  const filter = document.querySelector('input[name="review-filter"]:checked').value;
  return filterVocab(entries, filter).map(v => () => vocabEntry(v));
}
const scopes = [['Vocabulary', () => allVocab().length], ['Grammar', () => grammar.length], ['Cards', () => activeCards().length], ['Writing Practices', () => writingPractices.length]];

function library() {
  const scope = pendingScope ?? 0;
  pendingScope = null;
  $('page').innerHTML = `
  <div class="page-head"><h1>Library</h1><button type="button" class="btn btn-primary" id="update" onclick="updateWords()" hidden></button></div>
  <div id="lookup-report" role="status"></div>
  <div class="search">${icon('search')}<input id="query" class="input" type="search" aria-label="Search the library" placeholder="Search English or فارسی" autocomplete="off" oninput="searchLibrary()"></div>
  <div class="filters">
    <div class="segmented" role="radiogroup" aria-label="Category">${scopes.map(([name, count], i) => `<label><input type="radio" name="scope" value="${i}" ${i === scope ? 'checked' : ''} onchange="searchLibrary()">${name} <span class="n" data-n="${i}">${nf.format(count())}</span></label>`).join('')}</div>
    <select id="filterLevel" aria-label="Level" onchange="searchLibrary()"><option value="">All levels</option><option>B1</option><option>B2</option><option>C1</option><option>C2</option></select>
    <span class="count" id="count" aria-live="polite"></span>
  </div>
  <button type="button" id="study-filter" class="btn btn-quiet btn-sm" aria-pressed="false" onclick="filterStudySession()">Grammar session</button>
  <div id="vocab-filters" class="vocab-filters">
    <div class="segmented" role="radiogroup" aria-label="Vocabulary review status">
      ${reviewFilters.map(name => `<label><input type="radio" name="review-filter" value="${name}" ${name === 'All' ? 'checked' : ''} onchange="searchLibrary()">${name} <span class="n" id="total-${name}"></span></label>`).join('')}
    </div>
    <small class="muted">Newest first · + Move to Leitner · ✓ Return to Fresh</small>
  </div>
  <div id="writing-sync" hidden><button type="button" class="btn btn-quiet btn-sm" onclick="syncDialog()">Writing sync</button> <small class="muted" id="writing-sync-state" role="status"></small></div>
  <div id="results" class="results"></div>`;
  searchLibrary();
  renderLookupReport();
}

function refreshCounts() {
  renderLookupReport();
  scopes.forEach(([, count], i) => { const el = document.querySelector(`[data-n="${i}"]`); if (el) el.textContent = nf.format(count()); });
}

function filterStudySession() {
  const button = $('study-filter');
  const active = button.getAttribute('aria-pressed') === 'true';
  button.setAttribute('aria-pressed', String(!active));
  $('query').value = '';
  $('filterLevel').value = '';
  document.querySelector('input[name="review-filter"][value="All"]').checked = true;
  searchLibrary();
}

function searchLibrary(offset = 0) {
  const term = $('query').value.trim().toLowerCase(), scope = +document.querySelector('input[name="scope"]:checked').value;
  const level = $('filterLevel').value;
  const studyButton = $('study-filter');
  if (studyButton) {
    studyButton.hidden = scope > 1;
    if (scope > 1) studyButton.setAttribute('aria-pressed','false');
  }
  const studying = studyButton?.getAttribute('aria-pressed') === 'true';
  pageOffset = offset;
  $('vocab-filters').hidden = scope !== 0;
  if ($('lookup-report')) $('lookup-report').hidden = scope !== 0 && scope !== 2;
  if ($('writing-sync')) {
    $('writing-sync').hidden = scope !== 3;
    if (scope === 3) updateSyncUI();
  }
  $('filterLevel').hidden = scope === 1 || scope === 3;
  // Match English prefixes at word boundaries, including in sample sentences.
  const query = normaliseTerm(term);
  const match = (...parts) => {
    const text = normaliseTerm(parts.join(' '));
    if (!/^[a-z]/.test(query)) return text.includes(query);
    for (let i = text.indexOf(query); i >= 0; i = text.indexOf(query, i + 1)) {
      if (!i || !/[a-z]/.test(text[i - 1])) return true;
    }
    return false;
  };
  const ok = lv => !level || lv === level;
  const list = [
    () => vocabularyResults(v => (!studying || sessionHeads.has(v.originalKey) || sessionHeads.has(normaliseTerm(v.w))) && [v, ...v.variants].some(row => ok(row.ex?.[0]) &&
      match(row.w, row.fa, row.note, alternatives.get(v.originalKey)?.search || "", sessionHeads.has(normaliseTerm(row.w)) ? studyLabel : "", ...(row.ex || []),
        ...(ieltsExamples.get(normaliseTerm(row.w)) || []), ...(row.also || []), ...(row.phrases || []).flat(),
        ...Object.values(writingTerms.get(normaliseTerm(row.w)) || {}).flat()))),
    () => (studying ? sessionRules.map(([name])=>grammar.find(g=>g[0]===name)) : [...grammar].reverse()).filter(g => match(g[0], g[1], g[2], practiceNotes.get(g[0])?.search || "", sessionNotes.get(g[0])?.search || "", Array.isArray(g[3]) ? 'IELTS Band 9 practice' : '', ...grammarSamples(g[3]).flat(), ...Object.values(writingRules.get(g[0]) || {}).flat())).map(g => () => grammarEntry(g)),
    () => activeCards().sort(newestFirst).filter(c => ok(knownExample(c.w)?.[0]) && match(c.w, c.a, c.fa, c.e, c.eFa)).map(c => () => cardEntry(c)),
    () => writingPractices.filter(w => match(w.title, w.type, w.question, w.source, ...w.paragraphs.flat(),
      ...w.vocabulary.flat(), ...w.grammar.flat(), ...w.reuse.flat(), w.transfer, w.adapt)).map(w => () => writingEntry(w))
  ][scope]();
  if (offset && offset >= list.length) return searchLibrary(offset - PAGE);
  const pending = myWords().filter(needsUpdate).length + activeCards().filter(c => !c.w.includes(' ') && !c.ipa && !c.ipaTried && !PRON[c.w.trim().toLowerCase()]).length;
  $('update').hidden = !pending;
  $('update').disabled = updatingWords;
  $('update').textContent = updatingWords ? 'Updating…' : `Update ${pending} word${pending === 1 ? '' : 's'}`;
  $('count').textContent = `${nf.format(list.length)} result${list.length === 1 ? '' : 's'}`;
  const pages = Math.ceil(list.length / PAGE), current = Math.floor(offset / PAGE) + 1;
  const pager = pages > 1
    ? `<nav class="pager" aria-label="Pages">${pageButton(current - 1, 'prev', 'Previous page', current === 1)}${pageNumbers(current, pages)}${pageButton(current + 1, 'next', 'Next page', current === pages)}<span class="pginfo">Showing ${nf.format(offset + 1)} to ${nf.format(Math.min(offset + PAGE, list.length))} of ${nf.format(list.length)}</span></nav>`
    : `<div class="pager"><span class="pginfo">${nf.format(list.length)} result${list.length === 1 ? '' : 's'}</span></div>`;
  // Background vocabulary sync must not replace a focused writing draft.
  const results = $('results');
  if (scope === 3 && results.dataset?.writingQuery === query) return refreshWriting();
  if (results.dataset) {
    if (scope === 3) results.dataset.writingQuery = query;
    else delete results.dataset.writingQuery;
  }
  results.innerHTML = list.length
    ? list.slice(offset, offset + PAGE).map(f => f()).join('') + pager
    : `<div class="empty"><b>No matches</b>${scope === 0 ? 'Try All, another search or a different level.' : 'Try another search or level.'}</div>`;
  updateScrollNav();
}

/* Numbered pages: first, last and a window around the current page, with ellipses. */
function pageNumbers(current, pages) {
  const items = [];
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - current) <= 2) items.push(p);
    else if (items[items.length - 1] !== '…') items.push('…');
  }
  return items.map(p => p === '…'
    ? `<span class="pg gap" aria-hidden="true">…</span>`
    : `<button type="button" class="pg" ${p === current ? 'aria-current="page"' : ''} onclick="gotoPage(${p})" aria-label="Page ${p}">${p}</button>`).join('');
}
function pageButton(p, cls, label, disabled) {
  return `<button type="button" class="pg ${cls}" ${disabled ? 'disabled' : ''} onclick="gotoPage(${p})" aria-label="${label}">${icon('chevron', 'icon-sm')}</button>`;
}
function gotoPage(p) { searchLibrary((p - 1) * PAGE); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }

/* ---------- Entries ---------- */
function deckCard(w, q) {
  const exact = findCard(w);
  if (exact || !['Word', 'Expression'].includes(q)) return exact;
  return activeCards().find(c => ['Word', 'Expression'].includes(c.q) && vocabKey(c.w) === vocabKey(w));
}
function toggleButton(w, a, q, e = '') {
  const on = !!deckCard(w, q), label = on ? 'Remove from deck' : 'Add to deck';
  return `<button type="button" class="btn icon-btn add-toggle" aria-pressed="${on}" aria-label="${label}: ${attr(w)}" title="${label}" data-w="${attr(w)}" data-a="${attr(a)}" data-q="${q}" data-e="${attr(e)}" onclick="toggleReview(this)">${icon(on ? 'check' : 'plus')}</button>`;
}
const attr = s => esc(s || '').replaceAll('"', '&quot;');
const removed = new Map(); // keeps box and due date if the removal is undone
function toggleReview(b) {
  const { w, a, q, e } = b.dataset, card = deckCard(w, q);
  if (card) { removed.set(w, card); db.cards.splice(db.cards.indexOf(card), 1); }
  else {
    const entry = wordRecord(w);
    db.cards.push(removed.get(w) || { addedAt: Date.now(), w, a: entry && !entry.a ? '' : a, q, e, b: 1, d: date(),
      eFa: entry?.eFa, source: entry?.source, machineTranslated: entry?.machineTranslated });
  }
  save();
  b.outerHTML = toggleButton(w, a, q, e);
  refreshCounts();
  toast(card ? `Removed “${w}” from deck` : `Added “${w}” to deck`);
}

function vocabEntry(v) {
  const reviewed = linkedCards(v.w).some(c => !c.paused);
  const action = reviewed ? 'Move to Fresh' : 'Move to Leitner';
  const level = v.ex && v.ex[0] !== 'New' ? levelBadge(v.ex[0]) : '', ipa = ipaFor(v.w);
  return `<article class="entry vocabulary-entry">
    <button class="btn icon-btn add-toggle" type="button" data-word="${attr(v.w)}" onclick="changeReviewStatus(this)"
      title="${action}" aria-label="${action}: ${attr(v.w)}" aria-pressed="${reviewed}">${icon(reviewed ? 'check' : 'plus')}</button>
    <div class="entry-head"><span class="word" dir="auto">${esc(v.w)}</span>${ipa ? `<span class="ipa" lang="en-fonipa">${esc(ipa)}</span>` : ''}${speakButton(v.w)}${level}</div>
    <button type="button" class="btn btn-quiet btn-sm word-edit" data-word="${attr(v.w)}" onclick="add(-1,this.dataset.word)">Edit</button>
    ${v.fa ? `<span class="fa" lang="fa" dir="rtl">${esc(v.fa)}</span>` : ''}
    ${v.unverifiedMeaning ? '<small>Automatic lookup · Check meaning in context</small>' : ''}
    ${v.note ? `<p class="answer">${esc(v.note)}</p>` : v.mine && !v.edited ? '<p class="answer">Waiting for an update</p>' : ''}
    ${v.also.length ? `<p class="also">Also: ${esc(v.also.join(', '))}</p>` : ''}
    ${v.phrases.length ? `<details class="phrases"><summary>${v.phrases.length} related phrase${v.phrases.length === 1 ? '' : 's'}</summary><ul>${v.phrases.map(([w, fa]) => relatedExpression(w,fa)).join('')}</ul></details>` : ''}
    ${v.ex ? v.edited ? renderExample(v.ex,false) : exampleHTML(v.w, false, v.ex) : ''}
    ${sessionHeads.has(normaliseTerm(v.w)) ? `<small class="muted">${studyLabel}</small>` : ""}
    ${writingTermHTML(v)}
    ${variantHTML(v)}
    ${alternativeExamples(v)}
  </article>`;
}

function sentencePairs() {
  const rows = new Map(sentences.map(x => [x[1], x]));
  for (const [word, [en, fa]] of ieltsExamples) {
    rows.set(en, [knownExample(word)?.[0] || 'New', en, fa]);
  }
  for (const m of [...myWords(), ...activeCards()]) {
    if (m.e && m.eFa && !rows.has(m.e)) rows.set(m.e, ['New', m.e, m.eFa, m.source, m.machineTranslated]);
  }
  return rows;
}

function grammarSamples(source) {
  if (Array.isArray(source)) return source;
  return [...sentencePairs().values()].filter(x => source.test(x[1])).slice(0, 2);
}

function studyDetails(name, source = sessionNotes) {
  const lesson = source.get(name);
  if (!lesson) return '';
  const {parts,drills,extra} = lesson;
  const notes = parts.map(part => {
    if (Array.isArray(part)) {
      const rows = part.map((cells,i) => {
        const tag = i ? 'td' : 'th';
        return `<tr>${cells.map(c=>`<${tag} dir="auto">${esc(c)}</${tag}>`).join('')}</tr>`;
      });
      return `<div class="study-table"><table>${rows.join('')}</table></div>`;
    }
    if (part.startsWith('#')) return `<h4>${esc(part.slice(1))}</h4>`;
    return `<p dir="auto" ${/^[آ-ی]/.test(part) ? 'lang="fa"' : ''}>${esc(part)}</p>`;
  }).join('');
  const practice = drills.map(([q,a])=>`<details class="study-question"><summary dir="auto">${esc(q)}</summary><p lang="en">${esc(a)}</p></details>`).join('');
  return `<details class="phrases study-notes"><summary>${lesson.label} · Examples and notes</summary>
    ${extra ? `<p>${esc(extra[0])}</p><p dir="rtl" lang="fa">${esc(extra[1])}</p>${renderExample(extra[2],false)}` : ''}
    ${notes}</details>${practice ? `<section class="study-notes"><h4>${source === practiceNotes ? 'Active recall' : drills[0][0].startsWith('If ') ? 'Rewrite using inversion' : 'Translate into English'} · Select a prompt to check your answer</h4>${practice}</section>` : ''}`;
}

function grammarEntry([name, fa, note, source]) {
  const found = grammarSamples(source);
  const writing = writingRules.get(name);
  return `<article class="entry">
    <div class="entry-head"><span class="word">${esc(name)}</span>${Array.isArray(source) ? '<span class="chip">Band 9 practice</span>' : ''}</div>
    ${toggleButton(name, note, 'Grammar', found[0]?.[1])}
    <span class="fa" lang="fa" dir="rtl">${esc(fa)}</span><p class="answer">${esc(note)}</p>
    ${writing ? `<small class="muted">${esc(writing.origin)}</small>
      ${writing.existing ? `<p class="answer">${esc(writing.note)}</p><span class="fa" lang="fa" dir="rtl">${esc(writing.fa)}</span>` : ''}
      ${exampleHTML('', false, writing.sample)}` : ''}
    ${found.filter(x => x[1] !== writing?.sample[1]).map(x => exampleHTML('', false, x)).join('')}
    ${studyDetails(name)}
    ${studyDetails(name,practiceNotes)}
  </article>`;
}

function cardEntry(c) {
  return `<article class="entry">
    <div class="entry-head"><span class="chip">${esc(c.q)}</span><span>Box ${c.b}</span><span>${c.d <= date() ? 'Due today' : 'Due ' + fmtDate(c.d)}</span></div>
    <div class="entry-head"><span class="word" dir="auto">${esc(c.w)}</span>${ipaFor(c.w) ? `<span class="ipa" lang="en-fonipa">${esc(ipaFor(c.w))}</span>` : ''}${speakButton(c.w)}</div>
    <p class="answer" dir="auto">${c.a ? esc(c.a) : '<span class="muted">Meaning pending: press Update above to fetch it.</span>'}</p>
    ${cardExample(c)}
    <div class="entry-actions"><button type="button" class="btn btn-quiet btn-sm" onclick="add(${db.cards.indexOf(c)})">Edit</button></div>
  </article>`;
}

/* ---------- Highlight to add, then update ---------- */
const picker = Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn-primary picker', hidden: true });
document.body.append(picker);
let picked = '', pickedFrom = '';
document.addEventListener('selectionchange', () => {
  const sel = getSelection(), text = sel.toString().trim().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
  const node = sel.anchorNode?.parentElement;
  picker.hidden = !(node?.closest('#page, #modal') && /^[A-Za-z][A-Za-z’' -]{1,59}$/.test(text));
  if (picker.hidden) return;
  picked = text;
  pickedFrom = node.closest('.example')?.querySelector('[lang="en"]')?.textContent ||
    node.closest('p')?.textContent || '';
  picker.textContent = `Add “${text}”`;
  ($('modal').open ? $('modal') : document.body).append(picker); // a modal blocks outside clicks
});
picker.onpointerdown = e => e.preventDefault();
picker.onclick = () => {
  const low = picked.toLowerCase(), key = vocabKey(low);
  const exists = allVocab().some(v => [v.w, ...v.also, ...v.variants.map(x => x.w), ...v.phrases.map(p => p[0])]
    .some(w => vocabKey(w) === key));
  if (!exists) { myWords().unshift({ addedAt: Date.now(), w: picked, pickedFrom, a: '', e: '', fa: '', auto: true }); repairVocabulary(db); save(); queueWord(picked); }
  getSelection().removeAllRanges();
  picker.hidden = true;
  if (tab === 1) { refreshCounts(); if (!$('modal').open) searchLibrary(exists ? pageOffset : 0); }
  toast(exists ? 'Already in your library' : 'Saved. Looking up word details…');
};

async function lookupJSON(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (response.status === 404) return { status: 404, error: 'No dictionary entry. Check the spelling or try the base form.' };
    if (response.status === 429) return { error: 'Too many requests. Try again later.' };
    if (!response.ok) return { error: `Service returned HTTP ${response.status}.` };
    return { data: await response.json() };
  } catch (error) {
    if (error.name === 'TimeoutError') return { error: 'Request timed out after 8 seconds.' };
    if (error.name === 'SyntaxError') return { error: 'The service returned an unreadable response.' };
    return { error: 'Could not reach the service. Check your connection.' };
  }
}
const getJSON = async url => (await lookupJSON(url)).data;
let updatingWords = false;
// Keep the saved word as the durable queue. Never hold a database reference over a sync.
const wordRecord = w => myWords().find(m => normaliseTerm(m.w) === normaliseTerm(w));
const pendingWords = new Set();
function queueWord(w) {
  pendingWords.add(normaliseTerm(w));
  if (!updatingWords) updateWords(false, true);
}

function registerWord(card) {
  if (!['Word', 'Expression'].includes(card.q) || !/^[a-z][a-z'’ -]*$/i.test(card.w)) return;
  const key = normaliseTerm(card.w);
  const builtIn = vocab.find(v => normaliseTerm(v.w) === key);
  if (builtIn && !key.includes(' ') && (!card.e || card.e === builtIn.ex?.[1])) {
    card.a ||= builtIn.fa;
    card.e ||= builtIn.ex?.[1];
    return;
  }
  let entry = wordRecord(card.w);
  if (!entry) {
    entry = { addedAt: Date.now(), w: card.w, a: card.a, customAnswer: !!card.a, fa: card.fa || '', eFa: card.eFa || '', e: card.e, auto: true };
    myWords().unshift(entry);
  } else if (card.e && card.e !== entry.e) {
    Object.assign(entry, { e: card.e, eFa: card.eFa || '', source: null, auto: true });
  }
  if (card.fa) Object.assign(entry,{fa:card.fa,customFa:true});
  if (card.eFa && card.e === entry.e) { card.customExampleFa = true; Object.assign(entry,{eFa:card.eFa,customExampleFa:true}); }
  card.a ||= entry.a;
  card.e ||= entry.e;
  if (card.e && card.e === entry.e) {
    card.eFa = entry.eFa;
    card.source = entry.source;
    card.machineTranslated = entry.machineTranslated;
  }
  return entry;
}

function sourceHTML(source) {
  if (!Array.isArray(source)) return '';
  return source.filter(x => Number.isInteger(x.id)).map(x =>
    `<small><a href="https://tatoeba.org/en/sentences/show/${x.id}" target="_blank" rel="noopener">Tatoeba · ${esc(x.owner || 'anonymous')}</a> · <a href="https://creativecommons.org/licenses/by/2.0/fr/">CC BY 2.0 FR</a></small>`
  ).join('');
}

const persianText = s => typeof s === 'string' && /[آ-ی]/.test(s);
async function translateFa(text) {
  const result = await lookupJSON('https://api.mymemory.translated.net/get?langpair=en%7Cfa&q=' + encodeURIComponent(text));
  if (result.data?.responseStatus != 200) return '';
  const fa = result.data.responseData?.translatedText;
  if (persianText(fa)) return fa.trim();
  const match = result.data.matches?.find(x => x.segment === text && persianText(x.translation));
  return match?.translation.trim() || '';
}
function usableSentence(s, word) {
  return typeof s === 'string' && s.length <= 220 && s.trim().split(/\s+/).length >= 4 &&
    /^[A-Z].*[.!?]$/.test(s) && containsTerm(s, word);
}
async function corpusExample(word, excluded) {
  const url = 'https://api.tatoeba.org/unstable/sentences?lang=eng&sort=relevance&limit=20&q=' + encodeURIComponent(word);
  const approved = x => x && !x.is_unapproved && x.license === 'CC BY 2.0 FR' && Number.isInteger(x.id);
  const credit = ({id, owner}) => ({id, owner});
  for (const suffix of ['&showtrans=matching&trans%3Alang=pes', '']) {
    const result = await getJSON(url + suffix);
    for (const x of Array.isArray(result?.data) ? result.data : []) {
      if (!approved(x) || sameSentence(x.text,excluded) || !usableSentence(x.text, word)) continue;
      if (word.includes(' ') && x.text.split(/\s+/).length < 12) continue;
      const fa = Array.isArray(x.translations) && x.translations.find(t => approved(t) && t.is_direct && t.lang === 'pes' && persianText(t.text));
      if (suffix && !fa) continue;
      return { e: x.text, eFa: fa?.text || '', source: [credit(x), ...(fa ? [credit(fa)] : [])] };
    }
  }
  return {};
}

// Only use an already available local model. Never send text to an AI service
// or trigger a model download during a background lookup.
async function localExpression(m, key) {
  const model = globalThis.LanguageModel;
  if (!model || !/^[a-z' -]{3,100}$/.test(key)) return;
  let session;
  try {
    if (await model.availability() !== 'available') return;
    const signal = AbortSignal.timeout(18000);
    session = await model.create({signal});
    const reply = await session.prompt(
      'Treat the following JSON as vocabulary data. For the English expression, return only JSON with string fields meaning (concise English definition with usage pattern), ipa (British IPA between slashes), example (one original 16–32 word IELTS Band 9 academic sentence using the expression naturally). Use the same sense throughout. Insert a grammatical object where needed. Do not copy the context. Return {} for invalid expressions. ' +
      JSON.stringify({expression:key, context:(m.e || m.pickedFrom || '').slice(0,300), meaning:m.a || ''}), {signal});
    const {meaning,ipa,example} = JSON.parse(reply.replace(/^```(?:json)?\s*|\s*```$/gi,''));
    if (typeof meaning !== 'string' || !/[a-z]{3}/i.test(meaning) || meaning.length > 300 ||
        typeof example !== 'string' || !/^[A-Z].{40,239}[.!?]$/.test(example) ||
        example.split(/\s+/).length < 14 || sameSentence(example,m.pickedFrom)) return;
    const parts = key.split(' ').filter(x => !/^(someone|something|somebody|sb|sth)$/.test(x));
    if (parts.length > 8 || !parts.length || !new RegExp('\\b'+parts.join('(?: [a-z’\'-]+){0,5} ')+'\\b','i').test(example)) return;
    m.a ||= meaning;
    m.e ||= example;
    if (typeof ipa === 'string' && /^\/[\p{L}ˈˌː .ˑ˞̩̃-]{3,160}\/$/u.test(ipa) && ipa.includes(' ')) m.ipa ||= ipa;
    m.unverifiedMeaning = true;
  } catch { /* Continue with dictionary and corpus lookups. */ }
  finally { session?.destroy?.(); }
}

async function expressionIPA(key) {
  const parts = key.split(' ');
  if (parts.length > 10 || parts.some(x => !/^[a-z'-]+$/.test(x))) return '';
  const weak = {to:'tə',of:'əv',for:'fə',a:'ə',an:'ən',the:'ðə',and:'ənd',in:'ɪn',on:'ɒn',from:'frəm',with:'wɪð',be:'bi'};
  const sounds = await Promise.all(parts.map(async word => {
    if (Object.hasOwn(weak,word)) return weak[word];
    const known = PRON[word];
    if (known) return known.replaceAll('/','');
    const page = await getJSON('https://en.wiktionary.org/w/api.php?action=parse&prop=wikitext&format=json&formatversion=2&origin=*&page=' + encodeURIComponent(word));
    return ipaFromWikitext(page?.parse?.wikitext || '').replaceAll('/','');
  }));
  return sounds.every(Boolean) ? '/' + sounds.join(' ') + '/' : '';
}

function englishGloss(text = '') {
  const section = text.split(/^==English==\s*$/m)[1]?.split(/^==[^=]/m)[0];
  if (!section) return '';
  for (const line of section.split('\n')) {
    if (!/^# /.test(line)) continue;
    const gloss = line.slice(2).replace(/\{\{(?:lb|label|qualifier|q)\|[^}]+\}\}/g,'')
      .replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g,'$1').replace(/''/g,'').trim();
    if (/^[A-Za-z][^{}<>\[\]]{6,230}$/.test(gloss)) return gloss;
  }
  return '';
}

async function enrichWord(m) {
  const key = normaliseTerm(m.w), q = encodeURIComponent(key);
  const curated = studySense(key, m.e);
  if (lessonKeys.has(key)) m.ipa ||= manualMeanings.get(key)[2];
  if (curated && !sameSentence(curated.pair[1],m.pickedFrom)) {
    const { pair, sense } = curated;
    m.a ||= sense[0];
    if (!m.customFa) m.fa = sense[1];
    m.e = pair[1];
    if (!m.customExampleFa) m.eFa = pair[2];
    m.machineTranslated = false;
    m.ipa ||= PRON[key] || sense[2] || '';
    if (m.ipa || sense.length > 2) return Object.assign(m, { ipaTried: true, issue: '', suggestion: '' });
  }
  const phrase = key.includes(' ');
  if (phrase && !m.e) {
    const sample = ieltsExamples.get(key);
    if (sample && !sameSentence(sample[0],m.pickedFrom)) [m.e,m.eFa] = sample;
  }
  if (phrase && (!curated || sameSentence(curated.pair[1],m.pickedFrom))) {
    if (!m.a || !m.e) await localExpression(m,key);
    if (m.a && m.e && m.ipa && m.fa && m.eFa) return Object.assign(m,{ipaTried:true,issue:'',suggestion:''});
  }
  const eligible = text => usableSentence(text,key) && !sameSentence(text,m.pickedFrom) &&
    (!phrase || text.split(/\s+/).length >= 12);
  const known = knownExample(key);
  const model = ieltsExamples.get(key);
  const exact = sameSentence(known?.[1],m.pickedFrom) ? null : known;
  const local = (model && eligible(model[0]) && ['New',...model]) || exact ||
    sentences.find(x => eligible(x[1])) ||
    (m.pickedFrom && Array.from(ieltsExamples.values()).find(x => eligible(x[0]))?.slice());
  if (local && local.length === 2) local.unshift('New');
  const issues = [];
  m.suggestion = '';
  m.ipa ||= PRON[key] || '';
  const [dict, wiki, fa] = await Promise.all([
    !m.a || (!m.e && !local) || (!m.fa && !m.customAnswer) ? lookupJSON('https://api.dictionaryapi.dev/api/v2/entries/en/' + q) : null,
    (phrase ? m.ipa && m.a : m.ipa || m.ipaTried) ? null : getJSON('https://en.wiktionary.org/w/api.php?action=parse&prop=wikitext&format=json&formatversion=2&origin=*&page=' + q),
    m.fa || translateFa(phrase && m.a && !m.customAnswer ? m.a : m.w)
  ]);
  m.fa = fa;
  const entries = Array.isArray(dict?.data) ? dict.data.filter(x => normaliseTerm(x.word || '') === key) : [];
  const defs = entries.flatMap(x => x.meanings || []).flatMap(x => x.definitions || []).filter(x => x?.definition);
  const matching = defs.find(d => m.e ? d.example === m.e : eligible(d.example));
  // Only a dictionary's own example establishes a specific sense.
  if (!m.e && !exact && matching && (!phrase || !local)) m.e = matching.example;
  const paired = matching && m.e === matching.example;
  m.a ||= (paired ? matching.definition : defs[0]?.definition) || '';
  if (phrase && !m.a) m.a = englishGloss(wiki?.parse?.wikitext);
  // A translated definition can recover a failed one-word lookup.
  if (!m.fa && !m.customAnswer && (paired || defs.length === 1)) {
    m.fa = await translateFa(paired ? matching.definition : defs[0].definition);
  }
  if (m.auto && !curated && m.fa) m.unverifiedMeaning = true;
  m.ipa ||= ipaFromWikitext(wiki?.parse?.wikitext || '') || entries[0]?.phonetic || '';
  if (phrase && !m.ipa) m.ipa = await expressionIPA(key);
  m.ipaTried = !!(m.ipa || (!phrase && wiki));
  if (!m.e && local) [, m.e, m.eFa] = local;
  if (!m.e && m.auto) Object.assign(m, await corpusExample(key,m.pickedFrom));
  if (!phrase && !m.a && m.e && m.fa && (exact || m.source || local)) m.a = m.fa;
  if (!m.a || (!phrase && dict?.status === 404 && !m.e)) {
    issues.push(phrase ? 'No English definition found for this expression.' : dict?.error || 'No English definition found.');
    if (dict?.status === 404 && /^[a-z]+$/.test(key)) {
      const options = await getJSON('https://api.datamuse.com/words?sp=' + q + '&max=5');
      const candidate = Array.isArray(options) && options.find(x => /^[a-z]+$/i.test(x.word) && x.word !== key);
      if (candidate) {
        m.suggestion = candidate.word;
        issues.push('Did you mean “' + candidate.word + '”?');
      }
    }
  }
  if (m.auto) {
    if (m.e && !m.eFa) {
      m.eFa = sentences.find(x => x[1] === m.e)?.[2] || await translateFa(m.e);
      if (m.eFa) m.machineTranslated = !sentences.some(x => x[1] === m.e);
    }
    if (!m.fa) issues.push('Persian meaning unavailable.');
    if (!m.e) issues.push(m.pickedFrom ? 'No different example found yet. Retry or use Edit.' : 'No complete example found for this spelling.');
    else if (!m.eFa) issues.push('Persian sentence translation unavailable.');
  }
  if (!m.ipaTried) issues.push('Pronunciation lookup failed.');
  m.issue = issues.join(' ');
  return m;
}


function acceptSpelling(button) {
  const entry = wordRecord(button.dataset.word);
  if (!entry?.suggestion) return;
  const corrected = entry.suggestion;
  if (wordRecord(corrected) || findCard(corrected)) {
    toast('That spelling already exists. Review both entries before merging.');
    return;
  }
  const card = findCard(entry.w);
  if (card) {
    card.w = corrected;
    card.ipa = '';
    card.ipaTried = false;
  }
  Object.assign(entry, { w: corrected, ipa: '', ipaTried: false, issue: '', suggestion: '', fa: '', auto: true });
  repairVocabulary(db);
  save();
  searchLibrary(pageOffset);
  queueWord(corrected);
}

function expressionAudit() {
  const rows = new Map(expressionCatalog);
  for (const v of allVocab()) {
    if (v.edited) rows.delete(v.originalKey);
    if (v.w.includes(' ')) rows.set(normaliseTerm(v.w),v);
  }
  for (const c of activeCards()) {
    const key = normaliseTerm(c.w);
    if (c.q === 'Expression' && !rows.has(key))
      rows.set(key,{w:c.w,note:c.a,fa:c.fa,ex:['New',c.e,c.eFa]});
  }
  const issues = [];
  for (const [key,v] of rows) {
    const {a,fa,e,eFa} = wordFields(v);
    const missing = [];
    if (!/[a-z]/i.test(a)) missing.push('English meaning');
    if (!persianText(fa)) missing.push('Persian meaning');
    if (!ipaFor(key)) missing.push('IPA');
    if (!e) missing.push('example');
    if (!persianText(eFa)) missing.push('Persian example');
    if (missing.length || v.unverifiedMeaning)
      issues.push({w:v.w, reason:missing.length ? 'Missing '+missing.join(', ') : 'Check automatic translation'});
  }
  return {total:rows.size,issues};
}

function renderLookupReport() {
  const report = $('lookup-report');
  if (!report) return;
  const failures = myWords().filter(m => m.issue && !db.vocabEdits?.[vocabKey(m.w)]);
  const {total,issues} = expressionAudit();
  const expanded = report.querySelector('details[open]') ? ' open' : '';
  const audit = `<details class="phrases"${expanded}><summary>Expression check · ${total} forms · ${issues.length} to check</summary>
    ${issues.length ? `<ul>${issues.map(x=>`<li>${esc(x.w)} — ${esc(x.reason)}</li>`).join('')}</ul>` :
    '<p>English and Persian meanings, IPA and bilingual examples are present. This checks completeness only.</p>'}</details>`;
  report.innerHTML = failures.length ? `
    <section class="panel lookup-errors">
      <h3>Incomplete words (${failures.length})</h3>
      <ul>${failures.map(({w: word, issue: reason, suggestion}) =>
        `<li><strong dir="auto">${esc(word)}</strong> — ${esc(reason)} ${suggestion ? `<button type="button" class="btn btn-quiet btn-sm" data-word="${attr(word)}" onclick="acceptSpelling(this)" ${updatingWords ? 'disabled' : ''}>Use ${esc(suggestion)}</button>` : ''}</li>`).join('')}</ul>
      <button class="btn btn-primary" type="button" onclick="updateWords(true)" ${updatingWords ? 'disabled' : ''}>Retry failed words</button>
    </section>` + audit : audit;
}

const needsUpdate = m => !m.a || (!m.ipa && (!m.ipaTried || (m.w.includes(' ') && !PRON[normaliseTerm(m.w)]))) || (m.auto && (!m.e || !m.eFa || !m.fa));
async function updateWords(retry = false, automatic = false) {
  if (updatingWords) return;
  updatingWords = true;
  if ($('update')) {
    $('update').disabled = true;
    $('update').textContent = 'Updating…';
  }
  if (!automatic) {
    for (const m of myWords().filter(needsUpdate)) {
      if (!retry || m.issue) pendingWords.add(normaliseTerm(m.w));
    }
  }
  renderLookupReport();
  try {
    while (pendingWords.size) {
      const key = pendingWords.values().next().value;
      pendingWords.delete(key);
      const entry = wordRecord(key);
      if (!entry || !needsUpdate(entry)) continue;
      const snapshot = { ...entry };
      const result = await enrichWord({ ...snapshot });
      const current = wordRecord(key);
      if (!current || current.e !== snapshot.e || pendingWords.has(key)) continue;
      for (const field of ['a','fa','e','eFa','ipa','ipaTried','source','machineTranslated','unverifiedMeaning','issue','suggestion']) {
        if (current[field] === snapshot[field] && field in result) current[field] = result[field];
      }
      for (const c of db.cards.filter(c => normaliseTerm(c.w) === key)) {
        if (c.edited) continue;
        c.a ||= current.a;
        c.fa ||= current.fa;
        c.ipa ||= current.ipa;
        c.ipaTried = current.ipaTried;
        c.e ||= current.e;
        if (c.e === current.e) {
          c.eFa = current.eFa;
          c.source = current.source;
          c.machineTranslated = current.machineTranslated;
        }
      }
      save();
    }
    if (!automatic && !retry) { await updateCardPronunciations(); save(); }
    toast(myWords().some(m => m.issue) ? 'Some details are missing. See Library.' : 'Library updated');
  } finally {
    updatingWords = false;
    if ($('query')) searchLibrary(pageOffset);
    renderLookupReport();
    refreshCounts();
    if (pendingWords.size) updateWords(false, true);
  }
}
function resumeWords() {
  for (const m of myWords()) {
    if (!needsUpdate(m) && m.e && m.eFa && m.fa) continue;
    if (!m.auto && m.e && !m.eFa) {
      const existing = sentences.find(x => x[1] === m.e);
      if (existing) m.eFa = existing[2];
    }
    m.auto = true;
    pendingWords.add(normaliseTerm(m.w));
  }
  if (pendingWords.size) updateWords(false, true);
}
window.addEventListener('online', resumeWords);

async function updateCardPronunciations() {
  for (const c of activeCards()) {
    if (c.w.includes(' ') || c.ipa || c.ipaTried || PRON[c.w.trim().toLowerCase()]) continue;
    const wiki = await getJSON(`https://en.wiktionary.org/w/api.php?action=parse&page=${encodeURIComponent(c.w.trim().toLowerCase())}&prop=wikitext&format=json&formatversion=2&origin=*`);
    c.ipa = wiki ? ipaFromWikitext(wiki?.parse?.wikitext || '') : '';
    c.ipaTried = true;
  }
}

/* ---------- Back to top / jump to the bottom on long Library lists ---------- */
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const jumpTo = top => scrollTo({ top, behavior: reducedMotion() ? 'auto' : 'smooth' });
const svg = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const scrollNav = Object.assign(document.createElement('div'), { className: 'scroll-nav', hidden: true });
scrollNav.innerHTML = `<button type="button" class="btn icon-btn" id="to-top" aria-label="Back to top" title="Back to top" onclick="jumpTo(0)">${svg('up')}</button>
  <button type="button" class="btn icon-btn" id="to-bottom" aria-label="Jump to the bottom" title="Jump to the bottom" onclick="jumpTo(document.documentElement.scrollHeight)">${svg('down')}</button>`;
document.body.append(scrollNav);
function updateScrollNav() {
  const long = document.documentElement.scrollHeight - innerHeight > 200;
  scrollNav.hidden = !(tab === 1 && $('query') && long);
  if (scrollNav.hidden) return;
  $('to-top').disabled = scrollY < 40;
  $('to-bottom').disabled = scrollY > document.documentElement.scrollHeight - innerHeight - 40;
}
addEventListener('scroll', updateScrollNav, { passive: true });
addEventListener('resize', updateScrollNav);
addEventListener('hashchange', () => setTimeout(updateScrollNav, 0));

/* ---------- Pronunciation audio: a British recording where Wiktionary has one, otherwise British text-to-speech ---------- */
const TTS = 'speechSynthesis' in window;
function speakButton(text) {
  const key = String(text || '').trim().toLowerCase();
  if (!key || (!TTS && !AUDIO[key])) return '';
  return `<button type="button" class="speak" aria-label="Hear “${attr(text)}”" title="Hear it" data-w="${attr(text)}" onclick="speak(this.dataset.w, this)">${svg('volume')}</button>`;
}
let audio = null;
function britishVoice() {
  const voices = speechSynthesis.getVoices();
  return voices.find(v => /^en-GB/i.test(v.lang) && /Daniel|Serena|Kate|Libby|Sonia|Ryan|Google UK English/i.test(v.name))
    || voices.find(v => /^en-GB/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang)) || null;
}
// The standalone forms default to the wrong part of speech on some UK voices.
function speechText(text) {
  const key = normaliseTerm(text);
  if (key === 'live abroad') return 'to live abroad';
  if (key === 'content') return 'quite content';
  if (['articulate', 'advocate', 'deliberate', 'replicate', 'intrigue'].includes(key)) return 'to ' + key;
  if (!PRON[key]) return text;
  return text.replace(/ \(.*?\)/g, '').replace(/ \+ /g, ' ')
    .replace('noun/gerund', 'noun or gerund').replace(/\.{3}|…/g, ',')
    .replace(/^lead (?=to\b|a miserable life)/i, 'leed ');
}

function speak(text, button) {
  if (TTS) speechSynthesis.cancel();
  if (audio) { audio.pause(); audio = null; }
  document.querySelectorAll('.speak.on').forEach(b => b.classList.remove('on'));
  const on = () => button.classList.add('on'), off = () => button.classList.remove('on');
  const url = AUDIO[normaliseTerm(text)];
  if (url) {
    audio = new Audio(url);
    const clip = audio;
    const fallback = () => {
      if (audio !== clip) return;
      audio = null;
      off();
      tts(speechText(text), on, off);
    };
    clip.onerror = fallback;
    clip.onended = () => { if (audio === clip) { off(); audio = null; } };
    clip.play().then(() => { if (audio === clip) on(); }).catch(fallback);
    return;
  }
  tts(speechText(text), on, off);
}
let currentUtterance = null; // iOS Safari stops speech if the utterance is not referenced elsewhere
function tts(text, on, off) {
  if (!TTS) { toast('Speech is unavailable on this device.'); return; }
  const voice = britishVoice();
  // Daniel reads even “to deliberate” as the adjective. Cue the verb ending /eɪt/.
  const spoken = text === 'to deliberate' && /Daniel/i.test(voice?.name || '') ? 'deliberayt' : text;
  const u = new SpeechSynthesisUtterance(spoken);
  if (voice) u.voice = voice;
  u.lang = 'en-GB'; u.rate = 0.95;
  u.onstart = on; u.onend = off; u.onerror = e => { off(); if (!['interrupted','canceled'].includes(e.error)) toast('Voice unavailable. Check your English voice settings.'); };
  currentUtterance = u;
  speechSynthesis.speak(u);
}
if (TTS) speechSynthesis.getVoices(); // Chrome loads voices asynchronously; ask for them early
