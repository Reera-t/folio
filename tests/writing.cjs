const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const storage = new Map();
const ctx = vm.createContext({assert,console,esc:String,db:{},save(){},document:{getElementById:()=>null},localStorage:{
  removeItem:k=>storage.delete(k),getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)
}});
vm.runInContext(fs.readFileSync('writing.js','utf8')+`
assert.equal(new Set(writingPractices.map(w=>w.id)).size,3);
for (const lesson of writingPractices) {
  const essay = lesson.paragraphs.map(([en])=>en).join(' ');
  const words = writingCount(essay);
  assert(words >= 270 && words <= 300);
  const html = writingEntry(lesson);
  assert.equal(html.match(/class="writing-section"/g).length,6);
  assert.equal(writingSentences(lesson).join(' '),essay);
  for (const [en,fa] of lesson.paragraphs) assert(/[آ-ی]/.test(fa) && html.includes(en) && html.includes(fa));
  for (const [term,fa,example,t] of lesson.vocabulary) {
    assert(essay.toLowerCase().includes(term.toLowerCase()),term);
    assert(example.toLowerCase().includes(term.toLowerCase()),term);
    assert(/[آ-ی]/.test(fa) && /[آ-ی]/.test(t));
  }
  for (const [quote] of lesson.grammar) assert(essay.includes(quote),quote);
  const field={dataset:{draft:lesson.id+'-essay'},value:'My draft '+lesson.id,nextElementSibling:{}};
  saveWriting(field);
  assert(writingEntry(lesson).includes(field.value));
  assert(field.nextElementSibling.textContent.startsWith('3 words'));
  console.log(lesson.id, words, writingSentences(lesson).length);
}`,ctx);
