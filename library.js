const PAGE = 30;
let pageOffset = 0;

const sentences = [...examples.values()];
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
const normaliseTerm = text => text.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');
const reviewed = new Map([...studyExamples].map(([word, pair]) => [normaliseTerm(word), ['New', ...pair]]));
const byTerm = new Map([...examples].map(([word, item]) => [normaliseTerm(word), item]));
function containsTerm(sentence, word) {
  const term = normaliseTerm(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return term && new RegExp(`(?:^|[^\\p{L}\\p{N}])${term}(?![\\p{L}\\p{N}])`, 'u').test(normaliseTerm(sentence));
}
function knownExample(word) {
  const key = normaliseTerm(word);
  return reviewed.get(key) || byTerm.get(key) || vocab.find(v => v.w === word)?.ex;
}
function cardExample(c, showLevel = false) {
  const item = knownExample(c.w);
  if (!c.e || c.e === item?.[1]) return exampleHTML(c.w, showLevel, item);
  const pair = sentences.find(x => x[1] === c.e);
  return exampleHTML(c.w, false, ['New', c.e, pair?.[2] || c.eFa || '']);
}

function exampleHTML(word, showLevel = false, given) {
  const item = given || knownExample(word);
  if (!item) return '';
  const [level, en, fa] = item;
  return `<section class="example">${showLevel && level !== 'New' ? levelBadge(level) : ''}<p lang="en" dir="ltr">${esc(en)}</p>${fa ? `<p lang="fa" dir="rtl">${esc(fa)}</p>` : ''}</section>`;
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
    if (!pair || entry.eFa === pair[2]) continue;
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
    if (!item) continue;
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
/* British IPA: bundled for the dictionary's single words (pron.js), fetched live for words you add later. */
function ipaFor(w) {
  const k = String(w || '').trim().toLowerCase();
  if (!k) return '';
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
const allVocab = () => [...myWords().map(m => ({ w: m.w, fa: m.fa, note: m.a, ex: knownExample(m.w) || (m.e ? ['New', m.e, m.eFa] : null), also: [], phrases: [], mine: true })), ...vocab];
const scopes = [['Vocabulary', () => allVocab().length], ['Grammar', () => grammar.length], ['Lessons', () => exchanges.length], ['Cards', () => activeCards().length]];

function library() {
  const scope = pendingScope ?? 0;
  pendingScope = null;
  $('page').innerHTML = `
  <div class="page-head"><h1>Library</h1><button type="button" class="btn btn-primary" id="update" onclick="updateWords()" hidden></button></div>
  <div id="lookup-report" role="status"></div>
  <div class="search">${icon('search')}<input id="query" class="input" type="search" aria-label="Search the library" placeholder="Search English or فارسی" autocomplete="off" oninput="searchLibrary()"></div>
  <div class="filters">
    <div class="segmented" role="radiogroup" aria-label="Category">${scopes.map(([name, count], i) => `<label><input type="radio" name="scope" value="${i}" ${i === scope ? 'checked' : ''} onchange="searchLibrary()">${name} <span class="n" data-n="${i}">${nf.format(count())}</span></label>`).join('')}</div>
    <select id="filterLevel" aria-label="Level" onchange="searchLibrary()"><option value="">All levels</option><option>B2</option><option>C1</option><option>C2</option></select>
    <span class="count" id="count" aria-live="polite"></span>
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
  $('filterLevel').hidden = scope === 1 || scope === 2;
  const match = (...p) => p.join(' ').toLowerCase().includes(term);
  const ok = lv => !level || lv === level;
  const list = [
    () => allVocab().filter(v => ok(v.ex?.[0]) && match(v.w, v.fa, v.note, ...v.also, ...v.phrases.flat(), ...(v.ex || []))).map(v => () => vocabEntry(v)),
    () => grammar.filter(g => match(g[0], g[1], g[2])).map(g => () => grammarEntry(g)),
    () => exchanges.filter(([q, a]) => match(q, a)).map(x => () => lessonEntry(x)),
    () => activeCards().filter(c => ok(examples.get(c.w)?.[0]) && match(c.w, c.a, c.e)).map(c => () => cardEntry(c))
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
    : `<div class="empty"><b>No matches</b>Try another word or level.</div>`;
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
  const on = !!findCard(w), label = on ? 'Remove from review' : 'Add to review';
  return `<button type="button" class="btn icon-btn add-toggle" aria-pressed="${on}" aria-label="${label}: ${attr(w)}" title="${label}" data-w="${attr(w)}" data-a="${attr(a)}" data-q="${q}" data-e="${attr(e)}" onclick="toggleReview(this)">${icon(on ? 'check' : 'plus')}</button>`;
}
const attr = s => esc(s || '').replaceAll('"', '&quot;');
const removed = new Map(); // keeps box and due date if the removal is undone
function toggleReview(b) {
  const { w, a, q, e } = b.dataset, card = findCard(w);
  if (card) { removed.set(w, card); db.cards.splice(db.cards.indexOf(card), 1); }
  else db.cards.push(removed.get(w) || { w, a, q, e, b: 1, d: date() });
  save();
  b.outerHTML = toggleButton(w, a, q, e);
  refreshCounts();
  toast(card ? `Removed “${w}” from review` : `Added “${w}” to review`);
}

function vocabEntry(v) {
  const level = v.ex && v.ex[0] !== 'New' ? levelBadge(v.ex[0]) : '', ipa = ipaFor(v.w);
  return `<article class="entry">
    <div class="entry-head"><span class="word" dir="auto">${esc(v.w)}</span>${ipa ? `<span class="ipa" lang="en-fonipa">${esc(ipa)}</span>` : ''}${speakButton(v.w)}${level}</div>
    ${toggleButton(v.w, v.fa || v.note || 'Add a meaning', v.w.includes(' ') ? 'Expression' : 'Word', v.ex?.[1])}
    ${v.fa ? `<span class="fa" lang="fa" dir="rtl">${esc(v.fa)}</span>` : ''}
    ${v.note ? `<p class="answer">${esc(v.note)}</p>` : v.mine ? '<p class="answer">Waiting for an update</p>' : ''}
    ${v.also.length ? `<p class="also">Also: ${esc(v.also.join(', '))}</p>` : ''}
    ${v.phrases.length ? `<details class="phrases"><summary>${v.phrases.length} related phrase${v.phrases.length === 1 ? '' : 's'}</summary><ul>${v.phrases.map(([w, fa]) => `<li><span dir="auto">${esc(w)}</span>${fa ? `<span lang="fa" dir="rtl">${esc(fa)}</span>` : ''}</li>`).join('')}</ul></details>` : ''}
    ${v.ex ? exampleHTML(v.w, false, v.ex) : ''}
  </article>`;
}

function grammarEntry([name, fa, note, re]) {
  const found = sentencesFor(re);
  return `<article class="entry">
    <div class="entry-head"><span class="word">${esc(name)}</span></div>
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
    <div class="entry-head"><span class="word" dir="auto">${esc(c.w)}</span>${ipaFor(c.w) ? `<span class="ipa" lang="en-fonipa">${esc(ipaFor(c.w))}</span>` : ''}${speakButton(c.w)}</div>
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
  if (!exists) { myWords().unshift({ w: picked, a: '', e: '', fa: '' }); save(); }
  getSelection().removeAllRanges();
  picker.hidden = true;
  if (tab === 1) { refreshCounts(); if (!$('modal').open) searchLibrary(pageOffset); }
  toast(exists ? 'Already in your library' : 'Saved. Open Library and press Update.');
};

async function lookupJSON(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (response.status === 404) return { error: 'No dictionary entry. Check the spelling or try the base form.' };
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
let definitionFailures = new Map();

function renderLookupReport() {
  const report = $('lookup-report');
  if (!report) return;
  report.innerHTML = definitionFailures.size ? `
    <section class="panel lookup-errors">
      <h3>Missing English definitions (${definitionFailures.size})</h3>
      <ul>${Array.from(definitionFailures, ([word, reason]) =>
        `<li><strong dir="auto">${esc(word)}</strong> — ${esc(reason)}</li>`).join('')}</ul>
      <button class="btn btn-primary" type="button" onclick="updateWords(true)" ${updatingWords ? 'disabled' : ''}>Retry failed words</button>
    </section>` : '';
}

// A word needs updating until it has a meaning and a pronunciation has been looked up once.
const needsUpdate = m => !m.a || (!m.ipa && !m.ipaTried);
async function updateWords(retry = false) {
  if (updatingWords) return;
  updatingWords = true;
  $('update').disabled = true;
  $('update').textContent = 'Updating…';
  renderLookupReport();
  try {
    await runWordLookups(retry);
  } finally {
    updatingWords = false;
    if ($('query')) searchLibrary(pageOffset);
    renderLookupReport();
    refreshCounts();
  }
}

async function runWordLookups(retry) {
  const failures = new Map();
  let filled = 0;
  for (const m of myWords().filter(needsUpdate)) {
    if (retry && (m.a || !definitionFailures.has(m.w))) continue;
    const q = encodeURIComponent(m.w.trim().toLowerCase());
    const [dict, tr, wiki] = await Promise.all([
      m.a ? null : lookupJSON('https://api.dictionaryapi.dev/api/v2/entries/en/' + q),
      retry || (m.a && m.fa) ? null : getJSON(`https://api.mymemory.translated.net/get?q=${q}&langpair=en|fa`),
      retry || m.ipa ? null : getJSON(`https://en.wiktionary.org/w/api.php?action=parse&page=${q}&prop=wikitext&format=json&formatversion=2&origin=*`)
    ]);
    const meanings = dict?.data?.[0]?.meanings;
    const defs = Array.isArray(meanings) ? meanings.flatMap(x => x?.definitions || [])
      .filter(d => typeof d?.definition === 'string' && d.definition.trim()) : [];
    const local = knownExample(m.w) || sentences.find(x => containsTerm(x[1], m.w));
    m.a = m.a || defs[0]?.definition || '';
    m.fa = m.fa || (tr?.responseStatus == 200 ? tr.responseData.translatedText : '');
    if (!m.e) {
      m.e = local?.[1] || defs.find(d => d.example && containsTerm(d.example, m.w))?.example || '';
      m.eFa = local?.[2] || '';
    }
    if (wiki) { m.ipa = ipaFromWikitext(wiki?.parse?.wikitext || ''); m.ipaTried = true; }
    if (!m.a) failures.set(m.w, dict?.error || 'The dictionary returned no English definition.');
    // Fill in review cards that were saved without a meaning
    for (const c of db.cards) if (c.w.trim().toLowerCase() === m.w.trim().toLowerCase() && !c.a && m.a) { c.a = m.a; if (!c.e) { c.e = m.e; c.eFa = m.eFa; } filled++; }
  }
  if (!retry) await updateCardPronunciations();
  definitionFailures = failures;
  save();
  if (!failures.size) toast(`Library updated${filled ? `, ${filled} card${filled === 1 ? '' : 's'} filled in` : ''}`);
}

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
function speak(text, button) {
  speechSynthesis.cancel();
  if (audio) { audio.pause(); audio = null; }
  document.querySelectorAll('.speak.on').forEach(b => b.classList.remove('on'));
  const on = () => button.classList.add('on'), off = () => button.classList.remove('on');
  const url = AUDIO[text.trim().toLowerCase()];
  if (url) {
    audio = new Audio(url);
    audio.play().then(on).catch(() => tts(text, on, off));
    audio.onended = () => { off(); audio = null; };
    return;
  }
  tts(text, on, off);
}
let currentUtterance = null; // iOS Safari stops speech if the utterance is not referenced elsewhere
function tts(text, on, off) {
  if (!TTS) return;
  const u = new SpeechSynthesisUtterance(text), voice = britishVoice();
  if (voice) u.voice = voice;
  u.lang = 'en-GB'; u.rate = 0.95;
  u.onstart = on; u.onend = off; u.onerror = off;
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
