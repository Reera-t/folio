/* Library: search across vocabulary, lessons and review cards.
   Depends on lessons.js (lessons, glossary, retiredImports), examples.js (examples)
   and the helpers in index.html (db, $, esc, date, nf, icon, pop, add, fmtDate). */

const PAGE = 30;
let pageOffset = 0;

function levelBadge(level) {
  return `<span class="badge ${level}">${level}</span>`;
}

function exampleHTML(word, showLevel = false) {
  const item = examples.get(word);
  if (!item) return '';
  const [level, en, fa] = item;
  return `<section class="example">${showLevel ? levelBadge(level) + ' ' : ''}<small>Band 9 example</small><p lang="en" dir="ltr">${esc(en)}</p><p lang="fa" dir="rtl">${esc(fa)}</p></section>`;
}

const levelOptions = ['B2', 'C1', 'C2'].map(level => {
  const count = glossary.filter(([w]) => examples.get(w)?.[0] === level).length;
  return `<option value="${level}">${level} (${count})</option>`;
}).join('');

// Retired imports keep their saved progress out of the active deck without deleting them.
const retiredKeys = new Set(retiredImports.map(row => JSON.stringify(row)));
function activeCards() {
  return db.cards.filter(c => !retiredKeys.has(JSON.stringify([c.w, c.src, c.j])));
}

const exchanges = lessons.flatMap(({ rows }, i) => rows.map(([q, ...rest], j) => [q, rest.join('\n\n'), i, j]));

const scopes = [
  ['All', null],
  ['Vocabulary', () => glossary.length],
  ['Lessons', () => exchanges.length],
  ['Cards', () => activeCards().length]
];

function library() {
  const scope = pendingScope ?? 1;
  pendingScope = null;
  $('page').innerHTML = `
  <div class="page-head">
    <div><h1>Library</h1><p class="subtitle">${nf.format(glossary.length)} entries with Persian translations and estimated CEFR levels</p></div>
  </div>
  <div class="search">${icon('search')}<input id="query" class="input" type="search" aria-label="Search the library" placeholder="Search English or فارسی" autocomplete="off" oninput="searchLibrary()"><kbd aria-hidden="true">/</kbd></div>
  <div class="filters">
    <div class="field"><span id="scope-label">Show</span>
      <div class="segmented" role="radiogroup" aria-labelledby="scope-label">${scopes.map(([name, count], i) => `<label><input type="radio" name="scope" value="${i}" ${i === scope ? 'checked' : ''} onchange="searchLibrary()">${name}${count ? ` <span class="n" ${i === 3 ? 'id="n-cards"' : ''}>${nf.format(count())}</span>` : ''}</label>`).join('')}</div>
    </div>
    <div class="field-row">
      <div class="field"><label for="filterLevel">Level</label><select id="filterLevel" onchange="searchLibrary()"><option value="">All levels</option>${levelOptions}</select></div>
      <div class="field"><label for="source">Source</label><select id="source" onchange="searchLibrary()"><option value="-1">All sources</option>${lessons.map((d, i) => `<option value="${i}">${esc(d.title)}</option>`).join('')}</select></div>
    </div>
    <span class="spacer"></span><span class="count" id="count" aria-live="polite"></span>
  </div>
  <div id="results" class="results"></div>`;
  searchLibrary();
}

const scopeValue = () => +document.querySelector('input[name="scope"]:checked').value;

function searchLibrary(offset = 0) {
  const term = $('query').value.trim().toLowerCase(), scope = scopeValue(), src = +$('source').value, level = $('filterLevel').value;
  $('filterLevel').disabled = scope === 2;
  pageOffset = offset;
  const accepts = w => !level || examples.get(w)?.[0] === level;
  const match = (...parts) => parts.join(' ').toLowerCase().includes(term);
  const results = [];

  if (scope === 0 || scope === 3) activeCards().forEach(c => {
    if (accepts(c.w) && (src < 0 || c.src === src) && match(c.w, c.a, c.e, c.q, ...(examples.get(c.w) || []))) results.push(() => cardEntry(c));
  });

  function collect(rows, type) {
    if ((scope && scope !== type) || (!scope && level && type === 2)) return;
    rows.forEach(([w, a, i, j], k) => {
      const example = type === 1 ? examples.get(w) : null;
      if (type === 1 && !accepts(w)) return;
      if ((src >= 0 && src !== i) || !match(w, a, lessons[i].title, ...(example || []))) return;
      results.push(() => type === 1 ? vocabEntry(w, a, i, k) : lessonEntry(w, a, i, j));
    });
  }
  collect(glossary, 1);
  collect(exchanges, 2);

  if (offset && offset >= results.length) return searchLibrary(offset - PAGE);
  const from = results.length ? offset + 1 : 0, to = Math.min(offset + PAGE, results.length);
  $('count').textContent = `${nf.format(results.length)} result${results.length === 1 ? '' : 's'}`;
  let html = results.slice(offset, offset + PAGE).map(f => f()).join('');
  if (!html) html = `<div class="empty" style="grid-column:1/-1"><b>No matches${term ? ` for “${esc(term)}”` : ''}</b>Try another keyword, level or source.<div><button type="button" class="btn btn-quiet" onclick="clearFilters()">Clear filters</button></div></div>`;
  else html += `<div class="pager" style="grid-column:1/-1"><span>Showing ${nf.format(from)} to ${nf.format(to)} of ${nf.format(results.length)}</span><div class="btns">${offset ? `<button type="button" class="btn btn-quiet btn-sm" onclick="searchLibrary(${offset - PAGE});scrollTo(0,0)">Previous</button>` : ''}${to < results.length ? `<button type="button" class="btn btn-quiet btn-sm" onclick="searchLibrary(${offset + PAGE});scrollTo(0,0)">Next</button>` : ''}</div></div>`;
  $('results').innerHTML = html;
}

function clearFilters() {
  $('query').value = '';
  $('source').value = '-1';
  $('filterLevel').value = '';
  document.querySelector('input[name="scope"][value="0"]').checked = true;
  searchLibrary();
}

/* ---------- Result types ---------- */
function vocabEntry(w, a, i, k) {
  const example = examples.get(w);
  return `<article class="entry">
    <div class="entry-head">${example ? levelBadge(example[0]) : ''}<span class="source">${esc(lessons[i].title)}</span></div>
    <div><span class="word" dir="auto">${esc(w)}</span><br><span class="fa" lang="fa" dir="rtl">${esc(a)}</span></div>
    ${example ? exampleHTML(w) : ''}
    <div class="entry-actions"><button type="button" class="btn btn-quiet btn-sm" onclick="readLesson(${i},${glossary[k][3]})">Read lesson</button>${deckButton(k)}</div>
  </article>`;
}

function lessonEntry(w, a, i, j) {
  return `<article class="entry">
    <div class="entry-head"><span class="source">${esc(lessons[i].title)}</span></div>
    <div><span class="word" dir="auto">${esc((w || a).slice(0, 145))}</span></div>
    <div class="entry-actions"><button type="button" class="btn btn-quiet btn-sm" onclick="readLesson(${i},${j})">Read lesson</button></div>
  </article>`;
}

function cardEntry(c) {
  return `<article class="entry">
    <div class="entry-head"><span class="chip">${esc(c.q)}</span><span>Box ${c.b}</span><span>${c.d <= date() ? 'Due today' : 'Due ' + fmtDate(c.d)}</span></div>
    <div><span class="word" dir="auto">${esc(c.w)}</span></div>
    <p class="answer" dir="auto">${esc(c.a)}</p>
    ${c.e ? `<p class="own" dir="auto">${esc(c.e)}</p>` : ''}
    ${exampleHTML(c.w, true)}
    <div class="entry-actions"><button type="button" class="btn btn-quiet btn-sm" onclick="add(${db.cards.indexOf(c)})">View or edit</button></div>
  </article>`;
}

const inReviewHTML = () => `<span class="in-review">${icon('check', 'icon-sm')}In review</span>`;

function deckButton(k) {
  const [w] = glossary[k];
  return activeCards().some(c => c.w.trim().toLowerCase() === w.toLowerCase()) ? inReviewHTML() : `<button type="button" class="btn btn-quiet btn-sm" onclick="enrol(${k},this)">Add to review</button>`;
}

function enrol(k, button) {
  const [w, a, src, j] = glossary[k];
  if (!activeCards().some(c => c.w.trim().toLowerCase() === w.toLowerCase())) {
    db.cards.push({ w, a, src, j, q: w.includes(' ') ? 'Expression' : 'Word', e: '', b: 1, d: date() });
    save();
  }
  button.outerHTML = inReviewHTML();
  const n = $('n-cards');
  if (n) n.textContent = nf.format(activeCards().length);
  toast(`Added “${w}” to your review cards`);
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
  const { title, rows } = lessons[i], [q, ...rest] = rows[j];
  pop(`Lesson ${j + 1}`, `<div class="dialog-body reader">
    <small>${esc(title)}</small>
    <p dir="auto" class="question"><b>${esc(q)}</b></p>
    ${formatLesson(rest.join('\n\n'))}
    <div class="actions" style="margin-top:24px">
      ${j ? `<button type="button" class="btn btn-quiet" onclick="readLesson(${i},${j - 1})">Previous</button>` : ''}
      ${j + 1 < rows.length ? `<button type="button" class="btn btn-primary" onclick="readLesson(${i},${j + 1})">Next</button>` : ''}
    </div>
  </div>`);
}
