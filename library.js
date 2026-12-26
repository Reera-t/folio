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

// One entry per word family or identical Persian meaning; the others become "also".
const vocab = (() => {
  const out = [], seen = new Map();
  const extra = phrases.flatMap(([w, fa, re]) => { const x = sentencesFor(re, 1)[0]; return x ? [[w, fa, ['C1', x[1], x[2]]]] : []; });
  for (const [w, fa, ex] of [...glossary.map(([w, fa]) => [w, fa, examples.get(w)]), ...extra]) {
    const keys = [wordKey(w), fa.replace(/[\s\u200c.،؛]/g, '')];
    const hit = keys.map(k => seen.get(k)).find(Boolean);
    const item = hit || { w, fa, ex, also: [] };
    if (!hit) out.push(item); else if (w.toLowerCase() !== item.w.toLowerCase()) item.also.push(w);
    keys.forEach(k => seen.set(k, item));
  }
  return out;
})();

// Saved progress for retired imports stays out of the active deck.
const retiredKeys = new Set(retiredImports.map(row => JSON.stringify(row)));
function activeCards() { return db.cards.filter(c => !retiredKeys.has(JSON.stringify([c.w, c.src, c.j]))); }
const findCard = w => activeCards().find(c => c.w.trim().toLowerCase() === w.trim().toLowerCase());

function levelBadge(level) { return `<span class="badge ${level}">${level}</span>`; }
function exampleHTML(word, showLevel = false, given) {
  const item = given || examples.get(word) || vocab.find(v => v.w === word)?.ex;
  if (!item) return '';
  const [level, en, fa] = item;
  return `<section class="example">${showLevel ? levelBadge(level) : ''}<p lang="en" dir="ltr">${esc(en)}</p>${fa ? `<p lang="fa" dir="rtl">${esc(fa)}</p>` : ''}</section>`;
}

const exchanges = lessons.flatMap(({ rows }, i) => rows.map(([q, ...rest], j) => [q, rest.join(' '), i, j]));
const myWords = () => db.words ??= [];
const allVocab = () => [...myWords().map(m => ({ w: m.w, fa: m.fa, note: m.a, ex: m.e ? ['New', m.e, ''] : null, also: [], mine: true })), ...vocab];
const scopes = [['Vocabulary', () => allVocab().length], ['Grammar', () => grammar.length], ['Lessons', () => exchanges.length], ['Cards', () => activeCards().length]];

function library() {
  const scope = pendingScope ?? 0;
  pendingScope = null;
  $('page').innerHTML = `
  <div class="page-head"><h1>Library</h1><button type="button" class="btn btn-primary" id="update" onclick="updateWords(this)" hidden></button></div>
  <div class="search">${icon('search')}<input id="query" class="input" type="search" aria-label="Search the library" placeholder="Search English or فارسی" autocomplete="off" oninput="searchLibrary()"></div>
  <div class="filters">
    <div class="segmented" role="radiogroup" aria-label="Category">${scopes.map(([name, count], i) => `<label><input type="radio" name="scope" value="${i}" ${i === scope ? 'checked' : ''} onchange="searchLibrary()">${name} <span class="n" data-n="${i}">${nf.format(count())}</span></label>`).join('')}</div>
    <select id="filterLevel" aria-label="Level" onchange="searchLibrary()"><option value="">All levels</option><option>B2</option><option>C1</option><option>C2</option></select>
    <span class="count" id="count" aria-live="polite"></span>
  </div>
  <div id="results" class="results"></div>`;
  searchLibrary();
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
    () => allVocab().filter(v => ok(v.ex?.[0]) && match(v.w, v.fa, v.note, ...v.also, ...(v.ex || []))).map(v => () => vocabEntry(v)),
    () => grammar.filter(g => match(g[0], g[1], g[2])).map(g => () => grammarEntry(g)),
    () => exchanges.filter(([q, a]) => match(q, a)).map(x => () => lessonEntry(x)),
    () => activeCards().filter(c => ok(examples.get(c.w)?.[0]) && match(c.w, c.a, c.e)).map(c => () => cardEntry(c))
  ][scope]();
  if (offset && offset >= list.length) return searchLibrary(offset - PAGE);
  const pending = myWords().filter(m => !m.a).length;
  $('update').hidden = !pending;
  $('update').textContent = `Update ${pending} new word${pending === 1 ? '' : 's'}`;
  $('count').textContent = `${nf.format(list.length)} result${list.length === 1 ? '' : 's'}`;
  const page = (to, label) => `<button type="button" class="btn btn-quiet btn-sm" onclick="searchLibrary(${to});scrollTo(0,0)">${label}</button>`;
  $('results').innerHTML = list.length
    ? list.slice(offset, offset + PAGE).map(f => f()).join('') + `<div class="pager">${offset ? page(offset - PAGE, 'Previous') : '<span></span>'}${offset + PAGE < list.length ? page(offset + PAGE, 'Next') : ''}</div>`
    : `<div class="empty"><b>No matches</b>Try another word or level.</div>`;
}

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
  const level = v.ex && v.ex[0] !== 'New' ? levelBadge(v.ex[0]) : '';
  return `<article class="entry">
    <div class="entry-head"><span class="word" dir="auto">${esc(v.w)}</span>${level}</div>
    ${toggleButton(v.w, v.fa || v.note || 'Add a meaning', v.w.includes(' ') ? 'Expression' : 'Word', v.ex?.[1])}
    ${v.fa ? `<span class="fa" lang="fa" dir="rtl">${esc(v.fa)}</span>` : ''}
    ${v.note ? `<p class="answer">${esc(v.note)}</p>` : v.mine ? '<p class="answer">Waiting for an update</p>' : ''}
    ${v.also.length ? `<p class="also">Also: ${esc(v.also.join(', '))}</p>` : ''}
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
  return `<button type="button" class="entry entry-link" onclick="readLesson(${i},${j})"><span class="word" dir="auto">${esc((q || a).slice(0, 145))}</span></button>`;
}

function cardEntry(c) {
  return `<article class="entry">
    <div class="entry-head"><span class="chip">${esc(c.q)}</span><span>Box ${c.b}</span><span>${c.d <= date() ? 'Due today' : 'Due ' + fmtDate(c.d)}</span></div>
    <span class="word" dir="auto">${esc(c.w)}</span>
    <p class="answer" dir="auto">${esc(c.a)}</p>
    ${c.e ? `<p class="own" dir="auto">${esc(c.e)}</p>` : exampleHTML(c.w)}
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
  const low = picked.toLowerCase(), exists = allVocab().some(v => [v.w, ...v.also].some(w => w.toLowerCase() === low));
  if (!exists) { myWords().unshift({ w: picked, a: '', e: '', fa: '' }); save(); }
  getSelection().removeAllRanges();
  picker.hidden = true;
  if (tab === 1) { refreshCounts(); if (!$('modal').open) searchLibrary(pageOffset); }
  toast(exists ? 'Already in your library' : 'Saved. Open Library and press Update.');
};

const getJSON = async url => { try { const r = await fetch(url, { signal: AbortSignal.timeout(8000) }); return r.ok ? await r.json() : null; } catch { return null; } };
async function updateWords(button) {
  button.disabled = true;
  button.textContent = 'Updating…';
  let failed = 0;
  for (const m of myWords().filter(m => !m.a)) {
    const q = encodeURIComponent(m.w.toLowerCase());
    const [dict, tr] = await Promise.all([getJSON('https://api.dictionaryapi.dev/api/v2/entries/en/' + q), getJSON(`https://api.mymemory.translated.net/get?q=${q}&langpair=en|fa`)]);
    const defs = dict?.[0]?.meanings?.flatMap(x => x.definitions) || [];
    const local = sentences.find(x => x[1].toLowerCase().includes(m.w.toLowerCase()));
    m.a = defs[0]?.definition || '';
    m.fa = tr?.responseStatus == 200 ? tr.responseData.translatedText : '';
    m.e = local?.[1] || defs.find(d => d.example)?.example || '';
    if (!m.a) failed++;
  }
  save();
  button.disabled = false;
  if ($('query')) searchLibrary();
  toast(failed ? `${failed} not found. Check the connection or spelling, then try again.` : 'Library updated');
}

/* ---------- Lesson reader ---------- */
function formatLesson(s) {
  const inline = t => esc(t.replace(/^#+ /, ''))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/https?:\/\/[\w./?%&=+#~-]+/g, url => `<a href="${url}" target="_blank" rel="noreferrer noopener">${url}</a>`);
  const lang = t => /[\u0600-\u06FF]/.test(t) ? 'fa' : 'en';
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
  const { rows } = lessons[i], [q, ...rest] = rows[j];
  pop(`Lesson ${j + 1}`, `<div class="dialog-body reader">
    <p dir="auto" class="question"><b>${esc(q)}</b></p>
    ${formatLesson(rest.join('\n\n'))}
    <div class="actions" style="margin-top:24px">
      ${j ? `<button type="button" class="btn btn-quiet" onclick="readLesson(${i},${j - 1})">Previous</button>` : ''}
      ${j + 1 < rows.length ? `<button type="button" class="btn btn-primary" onclick="readLesson(${i},${j + 1})">Next</button>` : ''}
    </div>
  </div>`);
}
