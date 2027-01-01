// Each paragraph is paired with its Persian translation.
// Vocabulary rows end with level and British IPA. Grammar rows include the
// library pattern and translation of the sentence containing the quoted phrase.
// Reusable expressions carry a function followed by a bilingual vocabulary row.
const writingPractices = [
{
  id: 'education', title: 'Will online learning replace classrooms?',
  type: 'Discuss both views', source: 'Adapted from IELTS Writing Practice Topic',
  question: 'Some people believe online learning will eventually replace traditional classrooms. Others believe face-to-face teaching will remain essential. Discuss both views and give your own opinion.',
  paragraphs: [
    ["The rapid development of digital technology has transformed the way people access education, making online learning an increasingly popular alternative to traditional classrooms. While some believe that this shift will eventually make physical educational institutions unnecessary, others maintain that face-to-face interaction remains fundamental to effective learning. Although both approaches offer distinct advantages, I believe that conventional education will continue to play an essential role.",
    'پیشرفت سریع فناوری دیجیتال شیوهٔ دسترسی مردم به آموزش را دگرگون کرده و یادگیری آنلاین را به جایگزینی روزبه‌روز محبوب‌تر برای کلاس‌های سنتی تبدیل کرده است. برخی معتقدند این تحول در نهایت نیاز به مراکز آموزشی حضوری را از بین خواهد برد، اما گروهی دیگر بر این باورند که تعامل رودررو همچنان از پایه‌های یادگیری مؤثر است. اگرچه هر دو روش مزایای خاص خود را دارند، به باور من آموزش سنتی همچنان نقشی اساسی خواهد داشت.'],
    ["On the one hand, online education offers considerable flexibility and accessibility, allowing students to study regardless of their geographical location or daily schedules. A nurse working irregular shifts, for example, can attend a lecture online without having to commute to campus. Furthermore, students can revisit recorded lectures, access a wide range of educational resources and progress at their own pace. These advantages are particularly valuable for individuals who have professional or family commitments alongside their studies.",
    'از یک سو، آموزش آنلاین انعطاف‌پذیری زیادی دارد و دسترسی به آموزش را آسان می‌کند. به این ترتیب، دانشجویان فارغ از محل زندگی یا برنامهٔ روزانه‌شان می‌توانند درس بخوانند. برای مثال، پرستاری که شیفت‌های نامنظمی دارد می‌تواند بدون رفت‌وآمد به دانشگاه در یک جلسهٔ درس آنلاین شرکت کند. افزون بر این، دانشجویان می‌توانند درس‌های ضبط‌شده را دوباره ببینند، به طیف گسترده‌ای از منابع آموزشی دسترسی داشته باشند و با سرعت مناسب خود پیش بروند. این مزایا به‌ویژه برای کسانی ارزشمند است که در کنار تحصیل، مسئولیت‌های شغلی یا خانوادگی هم دارند.'],
    ["On the other hand, traditional classroom education provides opportunities for meaningful human interaction that digital platforms cannot always replicate. Direct communication with teachers allows students to receive immediate feedback, clarify misunderstandings and engage in spontaneous discussions. Moreover, exchanging perspectives with classmates exposes learners to different ways of thinking and can stimulate creativity. Being physically present in an educational environment may also help students maintain discipline and remain focused, particularly those who struggle with distractions or lack the self-motivation required for independent study.",
    'از سوی دیگر، آموزش سنتی در کلاس فرصت‌هایی برای تعامل انسانی معنادار فراهم می‌کند که بسترهای دیجیتال همیشه نمی‌توانند آن‌ها را بازآفرینی کنند. ارتباط مستقیم با معلمان به دانش‌آموزان امکان می‌دهد بلافاصله بازخورد بگیرند، سوءتفاهم‌ها را برطرف کنند و در بحث‌هایی که خودبه‌خود شکل می‌گیرند شرکت کنند. افزون بر این، تبادل نظر با هم‌کلاسی‌ها یادگیرندگان را با شیوه‌های گوناگون تفکر آشنا می‌کند و می‌تواند خلاقیت را برانگیزد. حضور فیزیکی در محیط آموزشی ممکن است به دانش‌آموزان کمک کند نظم و تمرکز خود را حفظ کنند، به‌ویژه کسانی که با حواس‌پرتی دست‌وپنجه نرم می‌کنند یا انگیزهٔ درونی لازم برای مطالعهٔ مستقل را ندارند.'],
    ['It is therefore unlikely that classrooms will disappear. A nursing student can study anatomy online, but learning to reassure an anxious patient takes practice with other people. Rather than viewing these methods as competing alternatives, universities should decide which parts of each course benefit most from bringing students together.',
    'بنابراین بعید است کلاس‌های حضوری از میان بروند. دانشجوی پرستاری می‌تواند آناتومی را آنلاین بخواند، اما یادگیری نحوهٔ آرام کردن بیماری مضطرب به تمرین با دیگران نیاز دارد. دانشگاه‌ها به‌جای آنکه این دو روش را گزینه‌هایی رقیب بدانند، باید مشخص کنند کدام بخش‌های هر درس بیشترین بهره را از گرد هم آمدن دانشجویان می‌برند.']
  ],
  vocabulary: [
    ['distinct advantages','مزایای خاص و متمایز','Small classes have distinct advantages for language learners.','کلاس‌های کم‌جمعیت برای زبان‌آموزان مزایای خاصی دارند.',"B2", "dɪˈstɪŋkt ədˈvɑːntɪdʒɪz"],
    ['commute to campus','به دانشگاه رفت‌وآمد کردن','Many students commute to campus by train.','بسیاری از دانشجویان با قطار به دانشگاه رفت‌وآمد می‌کنند.',"B2", "kəˈmjuːt tə ˈkæmpəs"],
    ['progress at their own pace','با سرعت متناسب با توان خود پیش رفتن','Recorded lessons let beginners progress at their own pace.','درس‌های ضبط‌شده به مبتدیان اجازه می‌دهند با سرعت مناسب خود پیش بروند.',"B2", "prəˈɡres ət ðeər əʊn peɪs"],
    ['clarify misunderstandings','سوءتفاهم‌ها را برطرف کردن','A brief meeting helped clarify misunderstandings about the deadline.','جلسه‌ای کوتاه به رفع سوءتفاهم‌ها دربارهٔ مهلت تحویل کمک کرد.',"B2", "ˈklærɪfaɪ ˌmɪsʌndəˈstændɪŋz"]
  ],
  grammar: [
    ['making online learning','This participle clause gives the result of the whole preceding clause. The change in access made online learning more popular.','عبارت آغازشده با making نتیجهٔ کل جملهٔ پیش از خود را بیان می‌کند.',"Result clause with comma + -ing", "پیشرفت سریع فناوری دیجیتال شیوهٔ دسترسی مردم به آموزش را دگرگون کرده و یادگیری آنلاین را به جایگزینی روزبه‌روز محبوب‌تر برای کلاس‌های سنتی تبدیل کرده است."],
    ['Although both approaches offer distinct advantages','Although introduces a concession. Follow the comma with your main claim and omit “but”.','با although امتیازی به دیدگاه مقابل می‌دهیم. بعد از ویرگول نظر اصلی را بدون but می‌آوریم.',"Although + clause", "اگرچه هر دو روش مزایای خاص خود را دارند، به باور من آموزش سنتی همچنان نقشی اساسی خواهد داشت."],
    ['learning to reassure an anxious patient takes practice','The entire -ing phrase is the subject. It names one activity, so the verb is singular, “takes”.','کل عبارت با learning نهاد جمله است و چون یک فعالیت را بیان می‌کند، فعل مفرد می‌آید.',"Gerund phrase as subject", "دانشجوی پرستاری می‌تواند آناتومی را آنلاین بخواند، اما یادگیری نحوهٔ آرام کردن بیماری مضطرب به تمرین با دیگران نیاز دارد."]
  ],
  reuse: [['It is widely argued that…','Introduce a genuine debate',"بسیاری بر این باورند که", "It is widely argued that schools should teach financial literacy.", "بسیاری بر این باورند که مدارس باید سواد مالی آموزش دهند.", "C1", "ɪt ɪz ˈwaɪdli ˈɑːɡjuːd ðət"],['It is unlikely that…','Make a cautious prediction',"بعید است که", "It is unlikely that a single policy will solve the housing crisis.", "بعید است یک سیاست به‌تنهایی بحران مسکن را حل کند.", "B2", "ɪt ɪz ʌnˈlaɪkli ðət"],['Rather than viewing these as competing alternatives, …','Propose a way to combine two approaches',"به‌جای آنکه این‌ها را گزینه‌هایی رقیب بدانیم", "Rather than viewing these as competing alternatives, we could combine cycling and rail travel.", "به‌جای آنکه این دو را گزینه‌هایی رقیب بدانیم، می‌توانیم دوچرخه‌سواری و سفر با قطار را ترکیب کنیم.", "C1", "ˈrɑːðə ðən ˈvjuːɪŋ ðiːz əz kəmˈpiːtɪŋ ɔːlˈtɜːnətɪvz"]],
  transfer: 'Use “distinct advantages” to compare remote work with office work.',
  adapt: 'Could video consultations replace visits to a doctor? Identify one task that works online and one that requires physical presence.'
},
{
  id:'health', title:'Staying healthy in a demanding job', type:'Causes and solutions', source:'Developed from Practising IELTS Writing',
  question:'Many people struggle to maintain a healthy lifestyle while working full time. Why is this the case, and what can individuals and employers do about it?',
  paragraphs:[
    ['For many working professionals, the challenge of maintaining a healthy lifestyle lies less in understanding what it entails than in finding the time to put that knowledge into practice. Although individuals can change some of their habits, employers have considerable influence over whether those changes last.',
    'برای بسیاری از شاغلان، دشواری حفظ سبک زندگی سالم بیش از آنکه در فهمیدن الزامات آن باشد، در پیدا کردن فرصت برای به‌کارگیری این دانسته‌هاست. اگرچه افراد می‌توانند برخی عادت‌های خود را تغییر دهند، کارفرمایان تأثیر زیادی بر ماندگاری این تغییرات دارند.'],
    ['Faced with demanding schedules and mounting professional responsibilities, people often sacrifice regular exercise and balanced meals in favour of convenience. A shop assistant who learns on Friday that she will be working all weekend may have to cancel a swimming lesson and buy lunch at the station. If her shifts change every week, even a carefully planned routine is unlikely to survive. The uncertainty can be as disruptive as the hours themselves.',
    'افراد در مواجهه با برنامه‌های فشرده و مسئولیت‌های شغلی روزافزون، اغلب ورزش منظم و وعده‌های غذایی متعادل را فدای راحتی می‌کنند. فروشنده‌ای که جمعه باخبر می‌شود باید تمام آخر هفته کار کند شاید مجبور شود کلاس شنایش را لغو کند و از ایستگاه ناهار بخرد. اگر شیفت‌هایش هر هفته عوض شوند، حتی برنامه‌ای که با دقت تنظیم شده باشد بعید است دوام بیاورد. پیش‌بینی‌ناپذیری برنامه می‌تواند به اندازهٔ خود ساعات کاری اختلال ایجاد کند.'],
    ['Individuals can make healthy choices easier by reducing the effort each decision requires. Preparing nutritious meals in advance, for instance, gives someone returning home late an alternative to ordering a takeaway. A brisk walk on the way to work can also become a reliable source of exercise because it fits into a journey that already has to be made.',
    'افراد می‌توانند با کم کردن زحمتی که هر تصمیم می‌طلبد، انتخاب‌های سالم را آسان‌تر کنند. برای نمونه، آماده کردن غذاهای مغذی از قبل به کسی که دیر به خانه می‌رسد گزینه‌ای غیر از سفارش غذا می‌دهد. پیاده‌روی تند در مسیر محل کار نیز می‌تواند به راهی مطمئن برای ورزش تبدیل شود، زیرا بخشی از مسیری است که فرد در هر صورت باید طی کند.'],
    ['Employers, however, are better placed to address the underlying problem. Publishing staff rotas several weeks ahead would allow employees to book classes or arrange childcare with confidence. Managers could also ensure that someone is available to cover each lunch break. A written entitlement to a break is of little use to a receptionist who cannot leave the desk unattended.',
    'با این حال، کارفرمایان در موقعیت بهتری برای حل مشکل اساسی قرار دارند. اعلام برنامهٔ شیفت‌ها از چند هفته قبل به کارکنان امکان می‌دهد با خیال راحت در کلاس‌ها ثبت‌نام کنند یا برای مراقبت از فرزندانشان برنامه بریزند. مدیران همچنین می‌توانند مطمئن شوند که هنگام استراحت ناهار هر کارمند، کسی جای او را می‌گیرد. حق استراحتی که روی کاغذ آمده برای مسئول پذیرشی که نمی‌تواند میز را بدون متصدی بگذارد فایدهٔ چندانی ندارد.'],
    ['Ultimately, personal planning is most effective when people have some control over their time. Predictable schedules and protected breaks give workers a realistic chance to sustain the habits they have chosen over the longer term.',
    'در نهایت، برنامه‌ریزی شخصی زمانی بیشترین اثر را دارد که افراد تا حدی بر وقت خود اختیار داشته باشند. برنامه‌های قابل پیش‌بینی و زمان‌های استراحت تضمین‌شده به کارکنان فرصتی واقعی برای حفظ بلندمدت عادت‌هایی می‌دهند که خود برگزیده‌اند.']
  ],
  vocabulary:[
    ['put that knowledge into practice','آن دانش را به کار بستن','Trainees put that knowledge into practice in the workshop.','کارآموزان آن دانش را در کارگاه به کار می‌بندند.',"B2", "pʊt ðæt ˈnɒlɪdʒ ˈɪntə ˈpræktɪs"],
    ['in favour of','به نفعِ، به‌جای','The city abandoned the road project in favour of a railway.','شهر طرح جاده‌سازی را به نفع احداث راه‌آهن کنار گذاشت.',"B2", "ɪn ˈfeɪvər əv"],
    ['a brisk walk','پیاده‌روی تند','A brisk walk helps me concentrate.','پیاده‌روی تند به تمرکزم کمک می‌کند.',"B2", "ə brɪsk wɔːk"],
    ['address the underlying problem','به مشکل اصلی رسیدگی کردن','Lower fares alone cannot address the underlying problem.','کاهش کرایه به‌تنهایی نمی‌تواند مشکل اصلی را حل کند.',"C1", "əˈdres ði ˌʌndəˈlaɪɪŋ ˈprɒbləm"]
  ],
  grammar:[
    ['lies less in understanding what it entails than in finding the time','Compare two causes using parallel forms. Both occurrences of “in” take an -ing phrase.','برای مقایسهٔ دو علت، بعد از هر دو in ساختار موازی با فعل ing‌دار آمده است.',"… lies less in A than in B", "برای بسیاری از شاغلان، دشواری حفظ سبک زندگی سالم بیش از آنکه در فهمیدن الزامات آن باشد، در پیدا کردن فرصت برای به‌کارگیری این دانسته‌هاست."],
    ['Faced with demanding schedules','This reduced clause means “when people are faced with demanding schedules”. The next subject must identify who faces them.','این عبارت کوتاه‌شده شرایط افراد را بیان می‌کند. نهاد جملهٔ اصلی باید همان کسی باشد که با این شرایط روبه‌روست.',"Past participle clause · Faced with …", "افراد در مواجهه با برنامه‌های فشرده و مسئولیت‌های شغلی روزافزون، اغلب ورزش منظم و وعده‌های غذایی متعادل را فدای راحتی می‌کنند."],
    ['who cannot leave the desk unattended','This defining relative clause identifies which receptionist would gain little from the policy. No comma precedes “who”.','این جمله‌واره مشخص می‌کند منظور کدام مسئول پذیرش است و پیش از who ویرگول نمی‌آید.',"Relative clause with who", "حق استراحتی که روی کاغذ آمده برای مسئول پذیرشی که نمی‌تواند میز را بدون متصدی بگذارد فایدهٔ چندانی ندارد."]
  ],
  reuse:[['This can largely be attributed to…','Explain a main cause',"این را تا حد زیادی می‌توان به … نسبت داد", "This can largely be attributed to rising rents.", "این را تا حد زیادی می‌توان به افزایش اجاره‌بها نسبت داد.", "C1", "ðɪs kən ˈlɑːdʒli bi əˈtrɪbjuːtɪd tə"],['This is particularly evident in…','Introduce a specific example',"این موضوع به‌ویژه در … مشهود است", "This is particularly evident in cities with limited public transport.", "این موضوع به‌ویژه در شهرهایی که حمل‌ونقل عمومی محدودی دارند مشهود است.", "C1", "ðɪs ɪz pəˈtɪkjələli ˈevɪdənt ɪn"],['… are better placed to…','Explain who can act most effectively',"در موقعیت مناسب‌تری برای انجام کاری هستند", "Local councils are better placed to assess neighbourhood needs.", "شوراهای محلی برای ارزیابی نیازهای محله‌ها در موقعیت مناسب‌تری هستند.", "C1", "ɑː ˈbetə pleɪst tə"]],
  transfer:'Use “lies less in … than in …” to explain why learning a new language can be difficult.',
  adapt:'Why do many students struggle to sleep enough? Adapt the argument about unpredictable schedules to exam preparation.'
},
{
  id:'balance', title:'Long hours and career success', type:'Discuss both views', source:'From Practising IELTS Writing · Work–life balance',
  question:'Some people believe that working long hours is necessary for career success, while others believe that maintaining a healthy work-life balance is more important. Discuss both views and give your own opinion.',
  paragraphs:[
    ['When a young lawyer is offered a place on a demanding case, turning it down to protect her evenings may cost her a rare opportunity to learn. Yet the same lawyer may struggle to make sound judgements if she routinely works late. In my view, occasional periods of intensive work can advance a career, but sustained success depends on having time to recover.',
    'وقتی به وکیلی جوان پیشنهاد می‌شود در پرونده‌ای دشوار مشارکت کند، رد کردن پیشنهاد برای آزاد نگه داشتن عصرهایش ممکن است فرصت کم‌نظیری برای یادگیری را از او بگیرد. با این حال، همین وکیل اگر مرتب تا دیروقت کار کند شاید در قضاوت درست دچار مشکل شود. به نظر من، دوره‌های گاه‌به‌گاه کار فشرده می‌توانند موجب پیشرفت شغلی شوند، اما موفقیت پایدار به داشتن فرصت تجدید قوا بستگی دارد.'],
    ['A compelling argument in favour of working longer hours is that some skills can only be acquired through direct experience. An architect who stays late to help a senior colleague revise a design before a deadline sees how an experienced professional responds to criticism under pressure. Had the architect left as usual, she might have seen only the finished plans and learnt little about the decisions behind them.',
    'استدلالی قانع‌کننده در حمایت از کار طولانی‌تر این است که برخی مهارت‌ها را تنها از راه تجربهٔ مستقیم می‌توان آموخت. معماری که تا دیروقت می‌ماند تا پیش از موعد تحویل در بازنگری طرح به همکار ارشدش کمک کند، می‌بیند که فردی باتجربه زیر فشار چگونه به انتقاد پاسخ می‌دهد. اگر این معمار طبق معمول محل کار را ترک کرده بود، شاید فقط نقشه‌های نهایی را می‌دید و دربارهٔ تصمیم‌های پشت آن‌ها چیز چندانی نمی‌آموخت.'],
    ['The value of those extra hours, however, depends on how they are spent. Once overtime becomes routine, employees may spend much of it correcting mistakes made when they were tired. A software developer who overlooks a security flaw at midnight can create days of extra work for an entire team. In such circumstances, a manager who rewards the last person to leave the office risks encouraging the very behaviour that delays a project.',
    'با این حال، ارزش این ساعات اضافه بستگی به نحوهٔ استفاده از آن‌ها دارد. وقتی اضافه‌کاری به روال همیشگی تبدیل شود، کارکنان ممکن است بخش زیادی از آن را صرف اصلاح اشتباهاتی کنند که هنگام خستگی مرتکب شده‌اند. برنامه‌نویسی که نیمه‌شب متوجه یک نقص امنیتی نمی‌شود، می‌تواند چندین روز کار اضافی برای کل تیم ایجاد کند. در چنین شرایطی، مدیری که به آخرین نفری که دفتر را ترک می‌کند پاداش می‌دهد، ممکن است درست همان رفتاری را تشویق کند که پروژه را به تأخیر می‌اندازد.'],
    ['Time away from work also gives people room to reflect. A teacher who spends an evening reading for pleasure may return with a better way to explain a difficult idea than one who spends it marking yet another pile of essays.',
    'فاصله گرفتن از کار به افراد فرصت تأمل هم می‌دهد. معلمی که شبی را برای لذت خود به مطالعه می‌گذراند، ممکن است روز بعد برای توضیح مفهومی دشوار راه بهتری به ذهنش برسد تا معلمی که همان شب را صرف تصحیح یک دسته انشای دیگر می‌کند.'],
    ['I would therefore judge an opportunity to work longer by what it offers in return. Extra effort is worthwhile when it teaches a valuable skill. A career built on consistently good decisions, however, requires regular rest.',
    'بنابراین، فرصت کار بیشتر را بر اساس آنچه در ازایش به دست می‌آید می‌سنجم. تلاش اضافه زمانی ارزش دارد که مهارتی ارزشمند به ما بیاموزد. با این حال، مسیر شغلی‌ای که بر تصمیم‌گیری درست و مداوم استوار است به استراحت منظم نیاز دارد.']
  ],
  vocabulary:[
    ['make sound judgements','سنجیده و درست قضاوت کردن','Doctors need reliable evidence to make sound judgements.','پزشکان برای قضاوت سنجیده به شواهد معتبر نیاز دارند.',"C1", "meɪk saʊnd ˈdʒʌdʒmənts"],
    ['advance a career','باعث پیشرفت شغلی شدن','A well-chosen internship can advance a career in research.','انتخاب درست دورهٔ کارآموزی می‌تواند به پیشرفت شغلی در پژوهش کمک کند.',"B2", "ədˈvɑːns ə kəˈrɪə"],
    ['under pressure','تحت فشار','The pilot remained calm under pressure.','خلبان زیر فشار آرامش خود را حفظ کرد.',"B2", "ˈʌndə ˈpreʃə"],
    ['room to reflect','فرصت تأمل','A quiet afternoon gave us room to reflect on the results.','بعدازظهری آرام به ما فرصت داد دربارهٔ نتایج تأمل کنیم.',"C1", "ruːm tə rɪˈflekt"]
  ],
  grammar:[
    ['Had the architect left as usual','This is an inverted third conditional. “Had she left” means “If she had left”. “Might have seen” gives a possible consequence in an imagined past.','در این شرطی نوع سوم، had به ابتدای جمله آمده و if حذف شده است. نتیجهٔ فرضی در گذشته با might have و اسم مفعول بیان می‌شود.',"Had + subject + past participle", "اگر این معمار طبق معمول محل کار را ترک کرده بود، شاید فقط نقشه‌های نهایی را می‌دید و دربارهٔ تصمیم‌های پشت آن‌ها چیز چندانی نمی‌آموخت."],
    ['risks encouraging','When risk is followed by a verb, use the -ing form. The manager might unintentionally encourage delays.','اگر پس از risk فعل دیگری بیاید، آن فعل شکل ing می‌گیرد. مدیر ممکن است ناخواسته باعث تأخیر شود.',"Risk + -ing", "در چنین شرایطی، مدیری که به آخرین نفری که دفتر را ترک می‌کند پاداش می‌دهد، ممکن است درست همان رفتاری را تشویق کند که پروژه را به تأخیر می‌اندازد."],
    ['the last person to leave the office','After “the last person”, the infinitive identifies the person by the order of departure. It expresses sequence here, not purpose.','مصدر با to بعد از the last person ترتیب خروج را نشان می‌دهد و بیانگر هدف نیست.',"The last person + to-infinitive", "در چنین شرایطی، مدیری که به آخرین نفری که دفتر را ترک می‌کند پاداش می‌دهد، ممکن است درست همان رفتاری را تشویق کند که پروژه را به تأخیر می‌اندازد."]
  ],
  reuse:[['A compelling argument in favour of…','Introduce a strong supporting argument',"استدلالی قانع‌کننده در حمایت از", "Cleaner air is a compelling argument in favour of expanding the tram network.", "هوای پاک‌تر استدلالی قانع‌کننده در حمایت از گسترش شبکهٔ ترامواست.", "C1", "ə kəmˈpelɪŋ ˈɑːɡjəmənt ɪn ˈfeɪvər əv"],['Once … becomes routine, …','Trace a change over time',"وقتی … به روال همیشگی تبدیل شود", "Once recycling becomes routine, households produce less waste.", "وقتی بازیافت به روال همیشگی تبدیل شود، خانوارها زبالهٔ کمتری تولید می‌کنند.", "B2", "wʌns bɪˈkʌmz ruːˈtiːn"],['In such circumstances, …','Connect a consequence to the preceding example',"در چنین شرایطی", "In such circumstances, a shorter working week may improve productivity.", "در چنین شرایطی، هفتهٔ کاری کوتاه‌تر ممکن است بهره‌وری را افزایش دهد.", "B2", "ɪn sʌtʃ ˈsɜːkəmstənsɪz"]],
  transfer:'Use “a compelling argument in favour of” to defend free public transport.',
  adapt:'Should students study at weekends? Explain when extra study helps and when it becomes counterproductive.'
}
];

const writingCount = value => value.trim().split(/\s+/).filter(Boolean).length;
const writingSentences = lesson => lesson.paragraphs.flatMap(([en]) => en.split(/(?<=[.!?])\s+/));
function writingKeys(lesson) {
  return [...writingSentences(lesson).map((_,i) => 'recall-' + i), 'transfer', 'adapt', 'essay']
    .map(part => lesson.id + '-' + part);
}

// Drafts and completion marks are independent edits. Empty text and false are
// explicit changes, so clearing a field offline survives a later merge.
function mergeWriting(base = {}, local = {}, remote = {}) {
  const result = {};
  for (const key of [...new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)])].sort()) {
    if (!/^[a-z0-9]+-(?:recall-\d+|adapt|transfer|essay)(?:-done)?$/.test(key)) continue;
    const old = base[key], a = local[key] ?? old, b = remote[key] ?? old;
    const valid = x => x && typeof x.value === (key.endsWith('-done') ? 'boolean' : 'string') && Number.isFinite(x.at);
    const [winner, other] = [a,b].filter(valid).sort((x,y) =>
      y.at - x.at || (x.value === y.value ? 0 : x.value > y.value ? -1 : 1));
    if (!winner) continue;
    const row = { value: winner.value, at: winner.at };
    if (typeof row.value === 'string') {
      const copies = new Set([a,b].flatMap(x => Array.isArray(x?.copies) ? x.copies.filter(t => typeof t === 'string') : []));
      if (other?.value && other.value !== old?.value && winner.value !== old?.value &&
          typeof other.value === 'string' && !winner.value.startsWith(other.value)) copies.add(other.value);
      copies.delete(row.value);
      if (copies.size) row.copies = [...copies].sort();
    }
    result[key] = row;
  }
  return result;
}

function migrateWriting() {
  const legacy = {};
  for (const key of writingPractices.flatMap(writingKeys)) {
    const value = localStorage.getItem('folio-writing-' + key);
    if (value) legacy[key] = { value, at: 1 };
  }
  if (!Object.keys(legacy).length) return;
  db.writing = mergeWriting({}, db.writing, legacy);
  try { save(); }
  catch { toast('Older drafts still on this device. Free up space and reload to migrate them.'); return; }
  for (const key of Object.keys(legacy)) localStorage.removeItem('folio-writing-' + key);
}

function writingProgress(lesson) {
  const keys = writingKeys(lesson);
  const done = keys.filter(k => db.writing?.[k+'-done']?.value).length;
  const started = keys.filter(k => !db.writing?.[k+'-done']?.value && db.writing?.[k]?.value?.trim()).length;
  return `${done} of ${keys.length} complete · ${started} in progress`;
}

function writingCopies(key) {
  return (db.writing?.[key]?.copies || []).map(text =>
    `<details><summary>Other saved version</summary><p class="answer">${esc(text)}</p></details>`).join('');
}

function writingField(key, label, rows = 3) {
  const draft = db.writing?.[key]?.value || '';
  return `<div class="writing-task"><label class="writing-field">${esc(label)}
    <textarea rows="${rows}" lang="en" data-draft="${key}" oninput="saveWriting(this)" onblur="refreshWriting()">${esc(draft)}</textarea>
    <small class="muted">${writingCount(draft)} words · Autosaved locally</small></label>
    <label><input type="checkbox" data-complete="${key}" onchange="saveWriting(this)" ${db.writing?.[key+'-done']?.value ? 'checked' : ''}> Mark complete</label>
    <div data-copies="${key}">${writingCopies(key)}</div></div>`;
}

function saveWriting(field) {
  const key = field.dataset.draft || field.dataset.complete + '-done';
  const writing = db.writing ??= {};
  const old = writing[key];
  const value = field.dataset.draft ? field.value : field.checked;
  writing[key] = { ...old, value, at: Math.max(Date.now(), (old?.at || 0) + 1) };
  if (field.pendingVersion && field.pendingVersion !== value) {
    writing[key].copies = [...new Set([...(old?.copies || []), field.pendingVersion])];
    field.pendingVersion = null;
  }
  try { save(); }
  catch {
    toast('Unable to save. Copy your draft before leaving.');
    if (field.dataset.draft) field.nextElementSibling.textContent = 'Unable to save';
    return;
  }
  if (field.dataset.draft) field.nextElementSibling.textContent = writingCount(value) + ' words · Saved locally';
  refreshWritingProgress();
}

function refreshWritingProgress() {
  for (const lesson of writingPractices) {
    const counter = document.getElementById('progress-' + lesson.id);
    if (counter) counter.textContent = writingProgress(lesson);
  }
}

// Patch open exercises without closing disclosures or moving the caret.
function refreshWriting() {
  for (const field of document.querySelectorAll('[data-draft]')) {
    const key = field.dataset.draft;
    const text = db.writing?.[key]?.value || '';
    if (field === document.activeElement && field.value !== text) {
      field.pendingVersion = text;
      field.nextElementSibling.textContent = 'Updated elsewhere. Leave this field to load the new version.';
    } else if (field.value !== text) {
      field.pendingVersion = null;
      field.value = text;
      field.nextElementSibling.textContent = writingCount(text) + ' words · Saved locally';
    }
  }
  for (const box of document.querySelectorAll('[data-complete]')) {
    box.checked = !!db.writing?.[box.dataset.complete+'-done']?.value;
  }
  for (const el of document.querySelectorAll('[data-copies]')) {
    const html = writingCopies(el.dataset.copies);
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  refreshWritingProgress();
}
function writingEntry(lesson) {
  const {id, title, question, paragraphs, vocabulary, grammar, reuse, transfer, adapt} = lesson;
  const section = (heading, body) => `<details class="writing-section"><summary>${heading}</summary>${body}</details>`;
  const fa = t => `<p lang="fa" dir="rtl">${esc(t)}</p>`;
  const count = writingCount(paragraphs.map(p=>p[0]).join(' '));
  return `<article class="entry writing">
    <small class="muted">IELTS Task 2 · ${esc(lesson.type)} · ${count} words</small>
    <h2 class="word">${esc(title)}</h2><p>${esc(question)}</p>
    <small class="muted">${esc(lesson.source)}</small>
    <strong id="progress-${id}">${writingProgress(lesson)}</strong>
    ${section('1. Band 9 model essay', paragraphs.map(([en])=>`<p lang="en">${esc(en)}</p>`).join(''))}
    ${section('2. Persian translation', paragraphs.map(([en,t],i)=>`<div>${fa(t)}<details><summary>English paragraph ${i+1}</summary><p>${esc(en)}</p></details></div>`).join(''))}
    ${section('3. Vocabulary and collocations', vocabulary.map(([term,meaning,en,t])=>`<div><strong>${esc(term)}</strong>${fa(meaning)}<p>${esc(en)}</p>${fa(t)}</div>`).join(''))}
    ${section('4. Grammar analysis', grammar.map(([phrase,rule,t])=>`<div><strong>${esc(phrase)}</strong><p>${esc(rule)}</p>${fa(t)}</div>`).join(''))}
    ${section('5. Reusable expressions', `<table><thead><tr><th>Expression</th><th>Function</th></tr></thead><tbody>${reuse.map(([phrase,use])=>`<tr><td>${esc(phrase)}</td><td>${esc(use)}</td></tr>`).join('')}</tbody></table>`)}
    ${section('6. Gradual memorisation and practice', `
      <p>Read one paragraph, close the essay, then use each opening to recall the full sentence. Compare your wording with the model.</p>
      ${writingSentences(lesson).map((sentence,i)=>`<details><summary>${i+1}. ${esc(sentence.split(' ').slice(0,4).join(' '))}…</summary>
        ${writingField(id+'-recall-'+i,'Reconstruct the sentence',2)}
        <details><summary>Compare with model</summary><p>${esc(sentence)}</p></details></details>`).join('')}
      ${writingField(id+'-transfer','Reuse an expression · '+transfer)}
      ${writingField(id+'-adapt','Adapt the argument · '+adapt,5)}
      ${writingField(id+'-essay','Write your own essay · Answer the original question in at least 250 words. Allow 40 minutes.',14)}
      <p>Check your position in the introduction and conclusion. Identify the reason and example in each body paragraph. Revise any claim you have left unsupported.</p>`)}
  </article>`;
}
