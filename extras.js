/* Grammar patterns and expressions found in the library's sample sentences.
   [name, Persian, English note, regex that finds sample sentences] */
const grammar = [
  ['It’s just a matter of time before …', 'دیر یا زود …', 'Something is certain to happen. Use the present tense after “before”.', /matter of time/i],
  ['… lies less in A than in B', 'بیشتر در B است تا A', 'B matters more than A.', /lies (less|more) in/i],
  ['Rather than + noun / -ing', 'به جای …', 'Prefers one thing over another.', /rather than/i],
  ['So … that …', 'آن‌قدر … که …', 'Shows a result.', /\bso \w+ that\b/i],
  ['No matter how / what …', 'هر چقدر هم …', 'The result stays the same.', /no matter (how|what)/i],
  ['Unless + clause', 'مگر اینکه …', 'Means “if … not”.', /\bunless\b/i],
  ['Despite + noun / -ing', 'با وجود …', 'Contrast without a full clause.', /\b(despite|in spite of)\b/i],
  ['What … is …', 'آنچه … است', 'Cleft sentence that adds emphasis.', /(^|\. )what [^.?]+ (is|was) /i],
  ['Whether … or …', 'چه … چه …', 'Covers two possibilities.', /whether [^.]+ or /i],
  ['It is … that …', 'این … است که …', 'Emphasises one part of the sentence.', /\bit (is|was) [^.,]{3,40} that\b/i]
];
const phrases = [
  ['take notice', 'توجه کردن', /tak(e|es|ing) notice|took notice/i], ['in the long run', 'در بلندمدت', /in the long run/i],
  ['come to terms with', 'کنار آمدن با', /com(e|es|ing) to terms with/i], ['take for granted', 'بدیهی دانستن', /tak\w+ [\w ]{0,20}for granted/i],
  ['at the expense of', 'به بهای', /at the expense of/i], ['shed light on', 'روشن کردن', /shed(s|ding)? light on/i],
  ['pave the way for', 'راه را هموار کردن', /pav\w+ the way/i], ['in the face of', 'در برابر', /in the face of/i],
  ['go a long way', 'بسیار مؤثر بودن', /go(es)? a long way/i], ['keep up with', 'همگام بودن با', /keep(s|ing)? up with/i],
  ['rely on', 'تکیه کردن بر', /\breli?(y|es|ed)(ing)? on/i], ['end up', 'سر از … درآوردن', /\bend(s|ed|ing)? up\b/i],
  ['give rise to', 'باعث شدن', /giv\w+ rise to/i], ['on the verge of', 'در آستانه', /on the verge of/i],
  ['play a role in', 'نقش داشتن در', /play\w* (a|an) [\w ]{0,15}role/i], ['be prone to', 'مستعد بودن', /prone to/i],
  ['lead to', 'منجر شدن به', /\bleads? to\b|leading to/i], ['cope with', 'از پس … برآمدن', /\bcop(e|es|ing) with/i],
  ['stem from', 'ناشی شدن از', /stem(s|med|ming)? from/i], ['in pursuit of', 'در پی', /in pursuit of/i]
];
