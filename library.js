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
const vocab = (() => {
  const out = [], seen = new Map(), singles = new Map(), curated = new Set();
  const extra = phrases.flatMap(([w, fa, re]) => { const x = sentencesFor(re, 1)[0]; return x ? [[w, fa, ['C1', x[1], x[2]]]] : []; });
  for (const [w, fa, ex] of [...glossary.map(([w, fa]) => [w, fa, examples.get(w)]), ...extra]) {
    const keys = [wordKey(w), faKey(fa)];
    const hit = keys.map(k => seen.get(k)).find(Boolean);
    const item = hit || { w, fa, ex, also: [], phrases: [] };
    if (!hit) { out.push(item); if (extra.some(e => e[0] === w)) curated.add(item); }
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
function activeCards() { return db.cards.filter(c => !retiredKeys.has(JSON.stringify([c.w, c.src, c.j]))); }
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

function cardExample(c, showLevel = false) {
  const item = knownExample(c.w);
  if (!c.e || c.e === item?.[1]) return exampleHTML(c.w, showLevel, item);
  const pair = sentences.find(x => x[1] === c.e);
  return exampleHTML(c.w, false, ['New', c.e, pair?.[2] || c.eFa || '', c.source, c.machineTranslated]);
}

function exampleHTML(word, showLevel = false, given) {
  const item = given || knownExample(word);
  if (!item) return '';
  const [level, en, fa, source, machine] = item;
  return `<section class="example">${showLevel && level !== 'New' ? levelBadge(level) : ''}<p lang="en" dir="ltr">${esc(en)}</p>${fa ? `<p lang="fa" dir="rtl">${esc(fa)}</p>` : ''}${machine ? '<small>Machine translation</small>' : ''}${sourceHTML(source)}</section>`;
}

/* ---------- Lessons: titles, and the speaking transcript shown as one conversation ---------- */
const TRANSCRIPT = lessons.findIndex(l => l.title === 'IELTS Speaking Exercise Introduction');
const exchanges = lessons.flatMap(({ rows }, i) => i === TRANSCRIPT
  ? [['Speaking practice conversation', '', i, -1]]
  : rows.map(([q, ...rest], j) => [q, rest.join(' '), i, j]));

// A short title: the answer's own heading if it has one, otherwise the learner's question cleaned up.
function lessonTitle(i, j) {
  const [q, ...rest] = lessons[i].rows[j], a = rest.join('\n');
  const heading = a.match(/^## (.+?)(?: —| \/)/m);
  if (heading) return heading[1].replace(/\*\*/g, '').trim();
  const mean = q.match(/^what(?:'s| is) the meaning of ["“']?(.+?)["”']?(?: in \w+)?\??$/i) || q.match(/^what (?:does|do) ["“']?(.+?)["”']? mean(?: in \w+)?\??$/i);
  if (mean) return mean[1].trim();
  const meta = /^(what does this mean\??|what'?s the meaning of|meaning of|meaning\??|explain the grammar( which is used here)?|provide a sample sentence( please)?|(please )?correct (this|these|the) (sentence|paragraph|sentences)s?:?|please (correct|explain)[^:]*:?|could you (explain|correct)[^:]*:?)\s*/i;
  const lines = q.split('\n').map(s => s.trim()).filter(s => s && !/^[⭐🎧📝✅❌]/.test(s) && !meta.test(s));
  let t = (lines[0] || q || '').replace(meta, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim().replace(/^["“]|["”]$/g, '').split(' — ')[0].trim();
  if (t.length > 60) t = t.slice(0, 57).replace(/[,;:.]\s*$/, '') + '…';
  return t || `Lesson ${j + 1}`;
}
// Repair imported dictionary entries without resetting review schedules or custom card text.
const manualMeanings = new Map([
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
  ['eventually', ['In the end, often after a long time.', 'سرانجام، بالاخره']]
]);
function repairVocabulary(data) {
  let changed = false;
  const originals = new Map();
  for (const row of [...(data.words || []), ...data.cards]) {
    const key = normaliseTerm(row.w);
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
    if (PRON[key] && !row.ipa && !key.includes(' ')) {
      row.ipa = PRON[key];
      changed = true;
    }
  }
  for (const rows of [data.words || [], data.cards]) {
    for (const row of rows) {
      if (normaliseTerm(row.w) === 'ntentionally') {
        row.w = 'intentionally';
        changed = true;
      }
    }
  }
  for (const entry of data.words || []) {
    const key = normaliseTerm(entry.w);
    const pair = reviewed.get(key);
    if (!pair || entry.eFa === pair[2] || (entry.auto && entry.e && entry.e !== pair[1])) continue;
    originals.set(key, { ...entry });
    entry.e = pair[1];
    entry.eFa = pair[2];
    const meaning = manualMeanings.get(key);
    if (exampleSenses.has(key)) [entry.a, entry.fa] = exampleSenses.get(key);
    if (meaning) {
      [entry.a, entry.fa, entry.ipa] = meaning;
      entry.ipaTried = true;
    }
    changed = true;
  }
  for (const card of data.cards) {
    const key = normaliseTerm(card.w);
    const item = knownExample(card.w);
    if (!item || (card.eFa && !originals.has(key))) continue;
    const meaning = manualMeanings.get(key);
    const original = originals.get(key);
    const sense = meaning || exampleSenses.get(key);
    if (sense && original && (card.a === original.a || card.a === original.fa)) {
      card.a = sense[card.a && card.a === original.fa ? 1 : 0];
      changed = true;
    } else if (meaning && (!card.a || card.a === 'به خوبی در ذهن بسنجید')) {
      card.a = meaning[0];
      changed = true;
    }
    const starter = seed.some(([, w, , e]) => w === card.w && e === card.e);
    if (!card.e || card.e === original?.e || starter) {
      if (card.e !== item[1]) {
        card.e = item[1];
        changed = true;
      }
    }
  }
  return changed;
}

const myWords = () => db.words ??= [];
/* British IPA for built-in words and expressions, then saved lookups. */
function ipaFor(w) {
  const k = normaliseTerm(String(w || ''));
  if (!k) return '';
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
  return pick.replace(/^.*?\{\{IPA\|en\|/, '').replace(/\}\}.*$/, '').split('|').map(s => s.trim()).find(s => /^[\/\[]/.test(s)) || '';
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
  if (sentenceBatch.has(key)) return 3;
  if (v.mine) return 2;
  return 1;
}
function allVocab() {
  const personal = new Set(myWords().map(m => normaliseTerm(m.w)));
  const added = myWords().map(m => ({
    w: m.w, fa: m.fa, note: m.a, addedAt: m.addedAt, mine: true, also: [], phrases: [],
    ex: m.e ? [studyLevels.get(normaliseTerm(m.w)) || byTerm.get(normaliseTerm(m.w))?.[0] || 'New',
      m.e, m.eFa, m.source, m.machineTranslated] : knownExample(m.w)
  }));
  return [...added, ...vocab.filter(v => !personal.has(normaliseTerm(v.w)))]
    .sort((a, b) => vocabOrder(b) - vocabOrder(a));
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
    if (!(c.b > 1) || !['Word', 'Expression'].includes(c.q)) continue;
    const key = normaliseTerm(c.w);
    if (Object.hasOwn(data.reviewStatus || {}, key)) continue;
    (data.reviewStatus ??= {})[key] = { done: true, at: 0 };
    changed = true;
  }
  return changed;
}
const isReviewed = w => db.reviewStatus?.[normaliseTerm(w)]?.done === true;
function setReviewed(w, done) {
  const key = normaliseTerm(w);
  const states = db.reviewStatus ??= {};
  states[key] = { done, at: Math.max(Date.now(), (states[key]?.at || 0) + 1) };
}
function changeReviewStatus(button) {
  const w = button.dataset.word;
  const done = !isReviewed(w);
  setReviewed(w, done);
  save();
  searchLibrary(pageOffset);
  toast('“' + w + '” moved to ' + (done ? 'Reviewed' : 'Fresh'));
}
const reviewFilters = ['Fresh', 'Reviewed', 'All'];
function filterVocab(entries, filter) {
  return filter === 'All' ? entries : entries.filter(v => isReviewed(v.w) === (filter === 'Reviewed'));
}
function vocabularyResults(matches) {
  const entries = allVocab().filter(matches);
  const reviewed = entries.filter(v => isReviewed(v.w)).length;
  const counts = { Fresh: entries.length - reviewed, Reviewed: reviewed, All: entries.length };
  for (const name of reviewFilters) $('total-' + name).textContent = nf.format(counts[name]);
  const filter = document.querySelector('input[name="review-filter"]:checked').value;
  return filterVocab(entries, filter).map(v => () => vocabEntry(v));
}
const scopes = [['Vocabulary', () => allVocab().length], ['Grammar', () => grammar.length], ['Lessons', () => exchanges.length], ['Cards', () => activeCards().length], ['Sentence words', () => sentenceIndex().length]];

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
  <div id="vocab-filters" class="vocab-filters">
    <div class="segmented" role="radiogroup" aria-label="Vocabulary review status">
      ${reviewFilters.map(name => `<label><input type="radio" name="review-filter" value="${name}" ${name === 'All' ? 'checked' : ''} onchange="searchLibrary()">${name} <span class="n" id="total-${name}"></span></label>`).join('')}
    </div>
    <small class="muted">Newest first</small>
  </div>
  <div id="results" class="results"></div>`;
  searchLibrary();
  renderLookupReport();
}

function refreshCounts() {
  scopes.forEach(([, count], i) => { const el = document.querySelector(`[data-n="${i}"]`); if (el) el.textContent = nf.format(count()); });
}

function searchLibrary(offset = 0) {
  const term = $('query').value.trim().toLowerCase(), scope = +document.querySelector('input[name="scope"]:checked').value;
  const level = $('filterLevel').value;
  pageOffset = offset;
  $('vocab-filters').hidden = scope !== 0;
  $('filterLevel').hidden = scope === 1 || scope === 2 || scope === 4;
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
    () => vocabularyResults(v => ok(v.ex?.[0]) && match(v.w, v.fa, v.note, ...v.also, ...v.phrases.flat(), ...(v.ex || []))),
    () => [...grammar].reverse().filter(g => match(g[0], g[1], g[2], Array.isArray(g[3]) ? 'IELTS Band 9 practice' : '', ...grammarSamples(g[3]).flat())).map(g => () => grammarEntry(g)),
    () => [...exchanges].sort((a, b) => b[2] - a[2]).filter(([q, a]) => match(q, a)).map(x => () => lessonEntry(x)),
    () => activeCards().sort(newestFirst).filter(c => ok(knownExample(c.w)?.[0]) && match(c.w, c.a, c.e)).map(c => () => cardEntry(c)),
    () => sentenceIndex().filter(x => x.w.startsWith(query)).map(x => () => sentenceEntry(x))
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
  $('results').innerHTML = list.length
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
function toggleButton(w, a, q, e = '') {
  const on = !!findCard(w), label = on ? 'Remove from deck' : 'Add to deck';
  return `<button type="button" class="btn icon-btn add-toggle" aria-pressed="${on}" aria-label="${label}: ${attr(w)}" title="${label}" data-w="${attr(w)}" data-a="${attr(a)}" data-q="${q}" data-e="${attr(e)}" onclick="toggleReview(this)">${icon(on ? 'check' : 'plus')}</button>`;
}
const attr = s => esc(s || '').replaceAll('"', '&quot;');
const removed = new Map(); // keeps box and due date if the removal is undone
function toggleReview(b) {
  const { w, a, q, e } = b.dataset, card = findCard(w);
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
  const reviewed = isReviewed(v.w);
  const level = v.ex && v.ex[0] !== 'New' ? levelBadge(v.ex[0]) : '', ipa = ipaFor(v.w);
  return `<article class="entry">
    <div class="entry-head"><span class="word" dir="auto">${esc(v.w)}</span>${ipa ? `<span class="ipa" lang="en-fonipa">${esc(ipa)}</span>` : ''}${speakButton(v.w)}${spellButton(v.w)}${level}</div>
    ${toggleButton(v.w, v.fa || v.note || 'Add a meaning', v.w.includes(' ') ? 'Expression' : 'Word', v.ex?.[1])}
    ${v.fa ? `<span class="fa" lang="fa" dir="rtl">${esc(v.fa)}</span>` : ''}
    ${v.note ? `<p class="answer">${esc(v.note)}</p>` : v.mine ? '<p class="answer">Waiting for an update</p>' : ''}
    ${v.also.length ? `<p class="also">Also: ${esc(v.also.join(', '))}</p>` : ''}
    ${v.phrases.length ? `<details class="phrases"><summary>${v.phrases.length} related phrase${v.phrases.length === 1 ? '' : 's'}</summary><ul>${v.phrases.map(([w, fa]) => `<li><span dir="auto">${esc(w)}</span>${fa ? `<span lang="fa" dir="rtl">${esc(fa)}</span>` : ''}</li>`).join('')}</ul></details>` : ''}
    ${v.ex ? exampleHTML(v.w, false, v.ex) : ''}
    <div class="review-status">
      <button class="btn btn-quiet btn-sm" type="button" data-word="${attr(v.w)}" onclick="changeReviewStatus(this)"
        aria-label="${reviewed ? 'Move to Fresh' : 'Mark as reviewed'}: ${attr(v.w)}">${reviewed ? '✓ Reviewed · Move to Fresh' : 'Mark as reviewed'}</button>
    </div>
  </article>`;
}

function sentencePairs() {
  const rows = new Map(sentences.map(x => [x[1], x]));
  for (const m of [...myWords(), ...activeCards()]) {
    if (m.e && m.eFa && !rows.has(m.e)) rows.set(m.e, ['New', m.e, m.eFa, m.source, m.machineTranslated]);
  }
  return rows;
}

let cachedIndex;
function sentenceIndex() {
  const signature = JSON.stringify([...myWords(), ...activeCards()].map(m => [m.e, m.eFa, m.source, m.machineTranslated]));
  if (signature === cachedIndex?.signature) return cachedIndex.rows;
  const index = new Map();
  for (const sample of sentencePairs().values()) {
    const words = normaliseTerm(sample[1]).match(/[\p{Script=Latin}]+(?:['-][\p{Script=Latin}]+)*/gu) || [];
    for (const w of new Set(words)) {
      if (!index.has(w)) index.set(w, { w, samples: [] });
      index.get(w).samples.push(sample);
    }
  }
  const rows = [...index.values()].sort((a, b) => a.w.localeCompare(b.w, 'en'));
  cachedIndex = { signature, rows };
  return rows;
}

function sentenceEntry({w, samples}) {
  const entry = wordRecord(w) || vocab.find(v => normaliseTerm(v.w) === w);
  const ipa = ipaFor(w);
  return `<article class="entry">
    <div class="entry-head"><span class="word">${esc(w)}</span>${ipa ? `<span class="ipa">${esc(ipa)}</span>` : ''}${speakButton(w)}${spellButton(w)}</div>
    ${entry ? toggleButton(entry.w, entry.fa || entry.a || '', 'Word', entry.e || entry.ex?.[1]) :
      `<button class="btn btn-quiet btn-sm" type="button" data-word="${attr(w)}" onclick="saveSentenceWord(this)">Add to vocabulary</button>`}
    ${entry?.fa ? `<span class="fa" lang="fa" dir="rtl">${esc(entry.fa)}</span>` : ''}
    ${exampleHTML(w, false, samples[0])}
    ${samples.length > 1 ? `<details><summary>${samples.length - 1} more examples</summary>${samples.slice(1).map(x => exampleHTML(w, false, x)).join('')}</details>` : ''}
  </article>`;
}

function saveSentenceWord(button) {
  const word = button.dataset.word;
  const sample = sentenceIndex().find(x => x.w === word)?.samples[0];
  if (!sample || wordRecord(word)) return;
  const [, e, eFa, source, machineTranslated] = sample;
  myWords().unshift({ addedAt: Date.now(), w: word, a: '', fa: '', e, eFa, source, machineTranslated, auto: true });
  save();
  refreshCounts();
  searchLibrary(pageOffset);
  queueWord(word);
}

function grammarSamples(source) {
  if (Array.isArray(source)) return source;
  return [...sentencePairs().values()].filter(x => source.test(x[1])).slice(0, 2);
}

function grammarEntry([name, fa, note, source]) {
  const found = grammarSamples(source);
  return `<article class="entry">
    <div class="entry-head"><span class="word">${esc(name)}</span>${Array.isArray(source) ? '<span class="chip">Band 9 practice</span>' : ''}</div>
    ${toggleButton(name, note, 'Grammar', found[0]?.[1])}
    <span class="fa" lang="fa" dir="rtl">${esc(fa)}</span><p class="answer">${esc(note)}</p>
    ${found.map(x => exampleHTML('', false, x)).join('')}
  </article>`;
}

function lessonEntry([q, a, i, j]) {
  if (j < 0) return `<button type="button" class="entry entry-link" onclick="readLesson(${i},${j})"><span class="word">${esc(q)}</span><small class="muted">A ${lessons[i].rows.length}-turn speaking practice session, shown as a conversation</small></button>`;
  const title = lessonTitle(i, j), first = q.split('\n')[0].trim();
  const teaser = first.length > title.length + 15 ? `<small class="muted" dir="auto">${esc(first.slice(0, 90))}</small>` : '';
  return `<button type="button" class="entry entry-link" onclick="readLesson(${i},${j})"><span class="word" dir="auto">${esc(title)}</span>${teaser}</button>`;
}

function cardEntry(c) {
  return `<article class="entry">
    <div class="entry-head"><span class="chip">${esc(c.q)}</span><span>Box ${c.b}</span><span>${c.d <= date() ? 'Due today' : 'Due ' + fmtDate(c.d)}</span></div>
    <div class="entry-head"><span class="word" dir="auto">${esc(c.w)}</span>${ipaFor(c.w) ? `<span class="ipa" lang="en-fonipa">${esc(ipaFor(c.w))}</span>` : ''}${speakButton(c.w)}${spellButton(c.w)}</div>
    <p class="answer" dir="auto">${c.a ? esc(c.a) : '<span class="muted">Meaning pending: press Update above to fetch it.</span>'}</p>
    ${cardExample(c)}
    <div class="entry-actions"><button type="button" class="btn btn-quiet btn-sm" onclick="add(${db.cards.indexOf(c)})">Edit</button></div>
  </article>`;
}

/* ---------- Highlight to add, then update ---------- */
const picker = Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn-primary picker', hidden: true });
document.body.append(picker);
let picked = '';
document.addEventListener('selectionchange', () => {
  const sel = getSelection(), text = sel.toString().trim().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
  const node = sel.anchorNode?.parentElement;
  picker.hidden = !(node?.closest('#page, #modal') && /^[A-Za-z][A-Za-z’' -]{1,59}$/.test(text));
  if (picker.hidden) return;
  picked = text;
  picker.textContent = `Add “${text}”`;
  ($('modal').open ? $('modal') : document.body).append(picker); // a modal blocks outside clicks
});
picker.onpointerdown = e => e.preventDefault();
picker.onclick = () => {
  const low = picked.toLowerCase(), exists = allVocab().some(v => [v.w, ...v.also, ...v.phrases.map(p => p[0])].some(w => w.toLowerCase() === low));
  if (!exists) { myWords().unshift({ addedAt: Date.now(), w: picked, a: '', e: '', fa: '', auto: true }); repairVocabulary(db); save(); queueWord(picked); }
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
  if (builtIn && (!card.e || card.e === builtIn.ex?.[1])) {
    card.a ||= builtIn.fa;
    card.e ||= builtIn.ex?.[1];
    return;
  }
  let entry = wordRecord(card.w);
  if (!entry) {
    entry = { addedAt: Date.now(), w: card.w, a: card.a, fa: '', e: card.e, auto: true };
    myWords().unshift(entry);
  } else if (card.e && card.e !== entry.e) {
    Object.assign(entry, { e: card.e, eFa: '', source: null, auto: true });
  }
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
  const fa = result.data?.responseData?.translatedText;
  return result.data?.responseStatus == 200 && persianText(fa) ? fa.trim() : '';
}
function usableSentence(s, word) {
  return typeof s === 'string' && s.length <= 220 && s.trim().split(/\s+/).length >= 4 &&
    /^[A-Z].*[.!?]$/.test(s) && containsTerm(s, word);
}
async function corpusExample(word) {
  const url = 'https://api.tatoeba.org/unstable/sentences?lang=eng&sort=relevance&limit=20&q=' + encodeURIComponent(word);
  const approved = x => x && !x.is_unapproved && x.license === 'CC BY 2.0 FR' && Number.isInteger(x.id);
  const credit = ({id, owner}) => ({id, owner});
  for (const suffix of ['&showtrans=matching&trans%3Alang=pes', '']) {
    const result = await getJSON(url + suffix);
    for (const x of Array.isArray(result?.data) ? result.data : []) {
      if (!approved(x) || !usableSentence(x.text, word)) continue;
      const fa = Array.isArray(x.translations) && x.translations.find(t => approved(t) && t.is_direct && t.lang === 'pes' && persianText(t.text));
      if (suffix && !fa) continue;
      return { e: x.text, eFa: fa?.text || '', source: [credit(x), ...(fa ? [credit(fa)] : [])] };
    }
  }
  return {};
}

async function enrichWord(m) {
  const key = normaliseTerm(m.w), q = encodeURIComponent(key);
  const exact = knownExample(key);
  const local = exact || sentences.find(x => usableSentence(x[1], key));
  const issues = [];
  m.suggestion = '';
  m.ipa ||= PRON[key] || '';
  const [dict, wiki, fa] = await Promise.all([
    !m.a || (!m.e && !local) ? lookupJSON('https://api.dictionaryapi.dev/api/v2/entries/en/' + q) : null,
    m.ipa || m.ipaTried ? null : getJSON('https://en.wiktionary.org/w/api.php?action=parse&prop=wikitext&format=json&formatversion=2&origin=*&page=' + q),
    m.fa || translateFa(m.w)
  ]);
  m.fa = fa;
  const entries = Array.isArray(dict?.data) ? dict.data.filter(x => normaliseTerm(x.word || '') === key) : [];
  const defs = entries.flatMap(x => x.meanings || []).flatMap(x => x.definitions || []).filter(x => x?.definition);
  const matching = defs.find(d => usableSentence(d.example, key));
  // Only a dictionary's own example establishes a specific sense.
  const senses = [...new Set(defs.map(d => d.definition))].slice(0, 3);
  m.a ||= !m.e && !local && matching ? matching.definition :
    senses.length > 1 ? senses.map((d, i) => (i + 1) + '. ' + d).join('\n') : senses[0] || '';
  m.ipa ||= ipaFromWikitext(wiki?.parse?.wikitext || '') || entries[0]?.phonetic || '';
  m.ipaTried = !!(wiki || m.ipa);
  if (!m.e && local) [, m.e, m.eFa] = local;
  if (!m.e && matching) m.e = matching.example;
  if (!m.e && m.auto) Object.assign(m, await corpusExample(key));
  if (!m.a && m.e && m.fa && (exact || m.source || local || key.includes(' ') && containsTerm(m.e, key))) m.a = m.fa;
  if (!m.a || (dict?.status === 404 && !m.e)) {
    issues.push(dict?.error || 'No English definition found.');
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
    if (!m.e) issues.push('No complete example found for this spelling.');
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

function renderLookupReport() {
  const report = $('lookup-report');
  if (!report) return;
  const failures = myWords().filter(m => m.issue);
  report.innerHTML = failures.length ? `
    <section class="panel lookup-errors">
      <h3>Incomplete words (${failures.length})</h3>
      <ul>${failures.map(({w: word, issue: reason, suggestion}) =>
        `<li><strong dir="auto">${esc(word)}</strong> — ${esc(reason)} ${suggestion ? `<button type="button" class="btn btn-quiet btn-sm" data-word="${attr(word)}" onclick="acceptSpelling(this)" ${updatingWords ? 'disabled' : ''}>Use ${esc(suggestion)}</button>` : ''}</li>`).join('')}</ul>
      <button class="btn btn-primary" type="button" onclick="updateWords(true)" ${updatingWords ? 'disabled' : ''}>Retry failed words</button>
    </section>` : '';
}

const needsUpdate = m => !m.a || (!m.ipa && !m.ipaTried) || (m.auto && (!m.e || !m.eFa || !m.fa));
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
      for (const field of ['a','fa','e','eFa','ipa','ipaTried','source','machineTranslated','issue','suggestion']) {
        if (current[field] === snapshot[field] && field in result) current[field] = result[field];
      }
      for (const c of db.cards.filter(c => normaliseTerm(c.w) === key)) {
        c.a ||= current.a;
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
function spellButton(text) {
  if (!TTS || !/[a-z]/i.test(text)) return '';
  return `<button type="button" class="btn btn-quiet btn-sm" data-w="${attr(text)}" onclick="speak(this.dataset.w.toUpperCase().replace(/[^A-Z ]/g, '').split('').join(', '), this)" aria-label="Spell ${attr(text)} aloud">Spell</button>`;
}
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
  if (['articulate', 'advocate', 'deliberate'].includes(key)) return 'to ' + key;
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

/* ---------- Lesson reader ---------- */
const inline = t => esc(t.replace(/^#+ /, ''))
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/https?:\/\/[\w./?%&=+#~-]+/g, url => `<a href="${url}" target="_blank" rel="noreferrer noopener">${url}</a>`);
const lang = t => /[\u0600-\u06FF]/.test(t) ? 'fa' : 'en';
function formatLesson(s) {
  const out = [];
  let rows = [];
  const flushTable = () => {
    if (!rows.length) return;
    const cells = rows.map(line => line.split('|').slice(1, -1).map(c => c.trim()))
      .filter(cells => cells.length && !cells.every(c => /^:?-+:?$/.test(c)));
    if (cells.length) {
      const [head, ...body] = cells;
      out.push(`<table class="tbl"><thead><tr>${head.map(c => `<th dir="auto" lang="${lang(c)}">${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td dir="auto" lang="${lang(c)}">${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
    }
    rows = [];
  };
  for (const line of s.split('\n')) {
    if (line.startsWith('|')) { rows.push(line); continue; }
    flushTable();
    out.push(`<div dir="auto" lang="${lang(line)}" class="${line.startsWith('#') ? 'heading' : ''}">${inline(line) || '<br>'}</div>`);
  }
  flushTable();
  return out.join('');
}

function readLesson(i, j) {
  if (j < 0) return readTranscript(i);
  const { rows } = lessons[i], [q, ...rest] = rows[j];
  pop(lessonTitle(i, j), `<div class="dialog-body reader">
    <p class="muted" style="margin:0 0 12px">Lesson ${j + 1} of ${rows.length}</p>
    <p dir="auto" class="question"><b>${esc(q)}</b></p>
    ${formatLesson(rest.join('\n\n'))}
    <div class="actions" style="margin-top:24px">
      ${j ? `<button type="button" class="btn btn-quiet" onclick="readLesson(${i},${j - 1})">Previous</button>` : ''}
      ${j + 1 < rows.length ? `<button type="button" class="btn btn-primary" onclick="readLesson(${i},${j + 1})">Next</button>` : ''}
    </div>
  </div>`);
}

// The speaking-practice rows are dialogue turns: the learner's line, then the coach's reply.
function readTranscript(i) {
  const rows = lessons[i].rows.filter(([q]) => q && q.trim());
  pop(`Speaking practice, ${rows.length} turns`, `<div class="dialog-body dialogue">${rows.map(([q, ...rest]) => `
    <div class="turn me" dir="auto"><span class="who">You</span><p>${esc(q.trim())}</p></div>
    <div class="turn coach"><span class="who">Coach</span><p dir="auto" lang="${lang(rest.join(' '))}">${inline(rest.join(' '))}</p></div>`).join('')}</div>`);
}
