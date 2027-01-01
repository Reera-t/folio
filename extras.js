/* Grammar patterns and expressions found in the library's sample sentences.
   [name, Persian, English note, regex that finds sample sentences] */
const grammar = [
  ['It’s just a matter of time before …', 'دیر یا زود …', 'Something is certain to happen. Use the present tense after “before”.', /matter of time/i],
  ['… lies less in A than in B', 'بیشتر در B است تا A', 'B matters more than A.', /lies (less|more) in/i],
  ['Rather than + alternative', 'به جای …', 'Contrast alternatives. Rather than can introduce a noun, a prepositional phrase or a verb.', /rather than/i],
  ['So … that …', 'آن‌قدر … که …', 'Shows a result.', /\bso \w+ that\b/i],
  ['No matter how / what …', 'هر چقدر هم …', 'The result stays the same.', /no matter (how|what)/i],
  ['Unless + clause', 'مگر اینکه …', 'Means “if … not”.', /\bunless\b/i],
  ['Despite + noun / -ing', 'با وجود …', 'Contrast without a full clause.', /\b(despite|in spite of)\b/i],
  ['What … is …', 'آنچه … است', 'Cleft sentence that adds emphasis.', /(^|\. )what [^.?]+ (is|was) /i],
  ['Whether … or …', 'چه … چه …', 'Covers two possibilities.', /whether [^.]+ or /i],
  ['It is my contention that …', 'نظر من این است که …', 'Introduce a formal argument with that followed by a complete clause.', /\bit is my contention that\b/i]
];
const originalGrammar = grammar.slice();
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

// Each headword reuses a bilingual sentence containing the complete word.
// Levels are study estimates for the sense used in that sentence.
const sentenceVocabulary = [
  ['potential','توان بالقوه','B2','pəˈtenʃəl'], ['pressure','فشار','B2','ˈpreʃə'],
  ['transition','گذار، تغییر از حالتی به حالت دیگر','B2','trænˈzɪʃən'], ['emphasis','تأکید','B2','ˈemfəsɪs'],
  ['intellectual','فکری، ذهنی','B2','ˌɪntəˈlektʃuəl'], ['rehearsal','تمرین پیش از اجرا','B2','rɪˈhɜːsəl'],
  ['criticism','انتقاد','B2','ˈkrɪtɪsɪzəm'], ['archive','بایگانی، آرشیو','C1','ˈɑːkaɪv'],
  ['conventional','متداول، سنتی','B2','kənˈvenʃənəl'], ['scarcely','به‌سختی، به‌زحمت','C1','ˈskeəsli'],
  ['closure','تعطیلی، بسته شدن','B2','ˈkləʊʒə'], ['independent','مستقل','B2','ˌɪndɪˈpendənt'],
  ['emotional','عاطفی، احساسی','B2','ɪˈməʊʃənəl'], ['failure','شکست، ناکامی','B2','ˈfeɪljə'],
  ['creativity','خلاقیت','B2','ˌkriːeɪˈtɪvəti'], ['financial','مالی','B2','faɪˈnænʃəl'],
  ['evidence','شواهد، مدارک','B2','ˈevɪdəns'], ['unfamiliar','ناآشنا','B2','ˌʌnfəˈmɪliə'],
  ['struggle','تقلا کردن، مشکل داشتن','B2','ˈstrʌɡəl'], ['alongside','در کنار','B2','əˌlɒŋˈsaɪd'],
  ['council','شورای محلی','B2','ˈkaʊnsəl'], ['prospect','چشم‌انداز، احتمال وقوع','B2','ˈprɒspekt'],
  ['funding','تأمین مالی، بودجه','B2','ˈfʌndɪŋ'], ['consequences','پیامدها','B2','ˈkɒnsɪkwənsɪz'],
  ['proposal','پیشنهاد، طرح پیشنهادی','B2','prəˈpəʊzəl'], ['approach','به مسئله‌ای پرداختن','B2','əˈprəʊtʃ'],
  ['widespread','گسترده، فراگیر','B2','ˈwaɪdspred'], ['exposure','در معرض دید قرار گرفتن','C1','ɪkˈspəʊʒə'],
  ['circumstances','شرایط، اوضاع','B2','ˈsɜːkəmstænsɪz'], ['resources','منابع، امکانات','B2','rɪˈzɔːsɪz'],
  ['initially','در ابتدا','B2','ɪˈnɪʃəli'], ['accurate','دقیق، درست','B2','ˈækjərət'],
  ['expectations','انتظارات','B2','ˌekspekˈteɪʃənz'], ['obstacles','موانع','B2','ˈɒbstəkəlz'],
  ['achievement','دستاورد','B2','əˈtʃiːvmənt'], ['impact','تأثیر','B2','ˈɪmpækt'],
  ['reliable','قابل اعتماد','B2','rɪˈlaɪəbəl'], ['reputation','اعتبار، شهرت','B2','ˌrepjəˈteɪʃən'],
  ['emerge','آشکار شدن','B2','ɪˈmɜːdʒ'], ['preserve','حفظ کردن','B2','prɪˈzɜːv'],
  ['affordable','مقرون‌به‌صرفه','B2','əˈfɔːdəbəl'], ['surroundings','محیط اطراف','B2','səˈraʊndɪŋz'],
  ['lasting','ماندگار، پایدار','B2','ˈlɑːstɪŋ'], ['investment','سرمایه‌گذاری','B2','ɪnˈvestmənt'],
  ['witness','شاهد','B2','ˈwɪtnəs'], ['assumptions','فرض‌ها، پیش‌فرض‌ها','C1','əˈsʌmpʃənz'],
  ['tension','تنش، فشار عصبی','B2','ˈtenʃən'], ['findings','یافته‌های پژوهش','B2','ˈfaɪndɪŋz'],
  ['estimates','برآوردها','B2','ˈestɪməts'], ['expense','هزینه، زیان','B2','ɪkˈspens']
];

grammar.push(
  ['Although + clause','با اینکه، اگرچه','Follow although with a subject and a verb. The main clause gives the contrast.',/^Although /i],
  ['Whereas + clause','در حالی که، در مقابل','Contrast two facts or situations in separate clauses.',/\bwhereas\b/i],
  ['Without + -ing','بدون اینکه …','After the preposition without, use the -ing form to describe an action that does not happen.',/\bwithout (?:\w+ )?\w+ing\b/i],
  ['By + -ing','با انجام دادنِ …','Use by and an -ing form to explain how someone achieves a result.',/\bby (sharing|selling|exposing|observing|teaching|asking|working|removing)\b/i],
  ['Instead of + -ing','به‌جای انجام دادنِ …','Use an -ing form after instead of to name the action replaced by another.',/\binstead of \w+ing\b/i],
  ['Before + -ing','پیش از انجام دادنِ …','Use before with an -ing form when the subject of both actions is understood.',/\bbefore (accepting|reaching|making|taking|leaving|deciding|signing|giving|applying)\b/i],
  ['Enable + object + to-infinitive','کسی را قادر به انجام کاری کردن','Put the person who gains the ability between enable and the to-infinitive.',/\benable[ds]? .{1,30} to \w+/i],
  ['Be likely / unlikely to + verb','احتمال داشتن یا بعید بودن','Use a to-infinitive to describe the event whose probability you are assessing.',/\b(?:un)?likely to \w+/i],
  ['Be expected to + verb','انتظار می‌رود که …','This passive form reports a prediction or expectation without naming its source.',/\b(?:is|are|was|were) expected to /i],
  ['Persist in + -ing','به انجام کاری ادامه دادن','Use in before the activity that continues despite difficulties.',/\bpersist(?:ed|s)? in \w+ing\b/i],
  ['Prevent + object + from + -ing','مانع انجام کاری شدن','The object identifies who or what cannot carry out the action.',/\bprevent(?:s|ed)? .{1,35} from \w+ing\b/i],
  ['So (that) + clause','برای اینکه …','Use so or so that with a modal verb to express purpose.',/\bso (?:that )?(?:the others|you|they|we|he|she|I) (?:could|can|would)\b/i],
  ['Present perfect continuous + since','از زمانی در گذشته تا اکنون','Use since to mark the starting point of a situation continuing into the present.',/\b(?:have|has|’ve|’s) been \w+ing since\b/i],
  ['Past perfect','گذشتهٔ کامل','Had plus a past participle places one event before another point in the past.',/\bhad (?:been|made|lost|seen|taken|betrayed|copied|left|spent|failed)\b/i],
  ['Relative clause with who','جملهٔ موصولی با who','Who introduces a clause describing a person or group of people.',/\b(?:people|those|colleagues|graduates|students|children|individuals) who\b/i],
  ['It takes + noun + to-infinitive','انجام کاری به چیزی نیاز دارد','Name what an activity requires, such as time or courage, then introduce the activity with to.',/\bit (?:took|takes) .{1,32} to \w+/i],
  ['May / might + base verb','ممکن است …','Use the base form after may or might to express possibility.',/\b(?:may|might) [a-z]+\b/i],
  ['Indirect question with whether','پرسش غیرمستقیم با whether','Use statement word order after whether in an embedded yes-or-no question.',/\b(?:know|decide|determine|asked|wonder|debate|question) whether\b/i]
);

// IELTS Band 9 practice. Each lesson keeps its own examples in teaching order.
const advancedGrammar = [
  ['Involve / involves + -ing', 'مستلزم انجام کاری بودن',
    'Use a noun or an -ing form after involve. Write “involves analysing”, never “involves to analyse”. With require, you can name the person who must act and use a to-infinitive.',
    [
      ['C1', 'The research involves analysing interviews with local residents.', 'این پژوهش مستلزم تحلیل مصاحبه‌ها با ساکنان محلی است.'],
      ['C1', 'The research requires us to analyse interviews with local residents.', 'این پژوهش ما را ملزم می‌کند که مصاحبه‌ها با ساکنان محلی را تحلیل کنیم.']
    ]],
  ['Only when + clause + inversion', 'فقط زمانی که …',
    'When “only when” opens the sentence, keep normal word order in the time clause. Put the auxiliary before the subject in the main clause. After did, use the base verb.',
    [
      ['C1', 'Only when the last bus was cancelled did I realise how much I relied on it.', 'فقط وقتی آخرین سرویس اتوبوس لغو شد، فهمیدم چقدر به آن وابسته بودم.'],
      ['C1', 'Only when rents fall will more families be able to live near their workplaces.', 'فقط وقتی اجاره‌بها کاهش یابد، خانواده‌های بیشتری خواهند توانست نزدیک محل کارشان زندگی کنند.']
    ]],
  ['Had + subject + past participle', 'اگر در گذشته چنین شده بود …',
    'In formal writing, “Had the council acted” means “If the council had acted”. Use would, could or might + have + past participle for an imagined past result.',
    [
      ['C1', 'Had the council acted sooner, it could have saved the local library.', 'اگر شورای شهر زودتر اقدام کرده بود، می‌توانست کتابخانهٔ محلی را نجات دهد.'],
      ['C1', 'Had I known how long the journey would take, I would have left earlier.', 'اگر می‌دانستم سفر چقدر طول می‌کشد، زودتر راه می‌افتادم.']
    ]],
  ['Mixed conditional · past cause, present result', 'شرطی ترکیبی با علت در گذشته و نتیجه در زمان حال',
    'Use if + past perfect for an unreal past event and would + base verb for its imagined effect now. A time marker such as today makes the contrast clear.',
    [
      ['C1', 'If the city had preserved its tram network, fewer commuters would need cars today.', 'اگر شهر شبکهٔ تراموای خود را حفظ کرده بود، امروز افراد کمتری برای رفت‌وآمد به خودرو نیاز داشتند.'],
      ['C1', 'If I had turned down that internship, I would still be unsure about my career plans.', 'اگر آن پیشنهاد کارآموزی را رد کرده بودم، هنوز دربارهٔ برنامه‌های شغلی‌ام تردید داشتم.']
    ]],
  ['Having + past participle', 'پس از انجام کاری …',
    'Use a perfect participle clause for an earlier action. The subject of the main clause must also be the person or thing that completed that action.',
    [
      ['C1', 'Having compared the two surveys, the researchers revised their estimates.', 'پژوهشگران پس از مقایسهٔ دو نظرسنجی، برآوردهایشان را بازنگری کردند.'],
      ['C1', 'Having lived in both cities, I can see why students prefer the smaller one.', 'چون در هر دو شهر زندگی کرده‌ام، می‌فهمم چرا دانشجویان شهر کوچک‌تر را ترجیح می‌دهند.']
    ]],
  ['A whole clause + comma + which', 'اشاره به کل جملهٔ قبل با «که»',
    'Use a comma followed by which to comment on the whole preceding idea. Check that the reader can tell what which refers to.',
    [
      ['C1', 'The price of electricity doubled, which forced several workshops to close.', 'قیمت برق دو برابر شد و همین امر چند کارگاه را مجبور به تعطیلی کرد.'],
      ['C1', 'The interviews took place online, which meant that rural residents could participate.', 'مصاحبه‌ها آنلاین برگزار شد و در نتیجه ساکنان مناطق روستایی توانستند شرکت کنند.']
    ]],
  ['The more …, the more / less …', 'هرچه …، بیشتر یا کمتر …',
    'Use two comparative clauses to show how changes are linked. Keep statement word order in both clauses. You can also use shorter comparatives such as fewer or longer.',
    [
      ['B2', 'The more frequently buses run, the less time passengers spend waiting.', 'هرچه اتوبوس‌ها با فاصلهٔ زمانی کمتری حرکت کنند، مسافران زمان کمتری در انتظار می‌مانند.'],
      ['C1', 'The longer the delay lasts, the fewer options we have.', 'هرچه تأخیر طولانی‌تر شود، گزینه‌های کمتری خواهیم داشت.']
    ]],
  ['Be thought to have + past participle', 'گمان می‌رود که در گذشته …',
    'Use this reporting passive to describe an earlier event cautiously. Use “is thought to be” for a current state and “is thought to have been” for a past state.',
    [
      ['C1', 'The building is thought to have been a school before it became a hospital.', 'گمان می‌رود این ساختمان پیش از تبدیل شدن به بیمارستان، مدرسه بوده باشد.'],
      ['C1', 'The new timetable is thought to have reduced overcrowding on morning trains.', 'گمان می‌رود برنامهٔ زمانی جدید ازدحام قطارهای صبحگاهی را کاهش داده باشد.']
    ]]
];
grammar.push(...advancedGrammar);
