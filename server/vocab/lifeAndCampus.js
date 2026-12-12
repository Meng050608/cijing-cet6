// 六级核心词库分册 C：心理与生活（10 词）+ 校园与规划（10 词）
export const LIFE_AND_CAMPUS_WORDS = [
  // ===== 心理与生活（10 词）=====
  {
    word: 'alleviate',
    phonetic_us: '/əˈliːvieɪt/',
    phonetic_uk: '/əˈliːvieɪt/',
    pos: 'v.',
    meaning_zh: '缓解，减轻（痛苦、压力、贫困等）',
    cefr_tag: '六级高频',
    root_breakdown: 'al-(加强) + levi(轻，同 lever 杠杆) + -ate(动词后缀) → 使变轻 → 缓解',
    mnemonic: '把沉重的负担变“轻（levi）”，就是缓解压力。',
    example_en: 'Community green spaces can significantly alleviate urban heat and student anxiety.',
    example_zh: '社区绿地能显著缓解城市热岛效应与学生的焦虑情绪。',
    blank_sentence: 'Flexible study schedules were introduced to ____ exam pressure among seniors.',
    scene_key: 'calm_breeze',
    scene_caption: '微风吹散肩头重压，让紧绷的曲线重新平缓。',
    topic: '心理与生活',
    confusable: [
      { word: 'aggravate', meaning: 'v. 加重，使恶化', tip: 'ag-(加强) + grav(重，同 gravity 重力)，与 alleviate 恰好是一对反义词。' },
      { word: 'elevate', meaning: 'v. 提升，抬高', tip: 'e-(向外向上) + lev(轻/举起)，强调“抬升高度或地位”。' }
    ]
  },
  {
    word: 'resilient',
    phonetic_us: '/rɪˈzɪliənt/',
    phonetic_uk: '/rɪˈzɪliənt/',
    pos: 'adj.',
    meaning_zh: '有韧性的，能迅速恢复的',
    cefr_tag: '六级核心',
    root_breakdown: 're-(回) + sil(跳，同 salient) + -ient(…的) → 受压后能弹回来的 → 有韧性的',
    mnemonic: '像竹子或弹簧一样被压弯后又能迅速回弹（re-sil）。',
    example_en: 'A resilient memory forms when a word is encountered across multiple sentences and contexts.',
    example_zh: '当一个单词在多种句子和语境中反复出现时，便会形成有韧性的记忆。',
    blank_sentence: 'Local ecosystems proved surprisingly ____ after the wildfire, regrowing within two springs.',
    scene_key: 'bamboo_spring',
    scene_caption: '迎风微弯却迅速弹回挺立的翠绿修竹。',
    topic: '心理与生活',
    confusable: [
      { word: 'reluctant', meaning: 'adj. 不情愿的，勉强的', tip: 'reluctant 是“不情愿”，resilient 是“有弹性、恢复力强”。' },
      { word: 'resistant', meaning: 'adj. 有抵抗力的，抵制的', tip: 'resistant 强调“抵挡不受影响”，resilient 强调“受损后迅速恢复”。' }
    ]
  },
  {
    word: 'empathy',
    phonetic_us: '/ˈempəθi/',
    phonetic_uk: '/ˈempəθi/',
    pos: 'n.',
    meaning_zh: '共情，同理心，感同身受',
    cefr_tag: '六级高频',
    root_breakdown: 'em-(进入内部) + path(感受/痛苦) + -y → 走进他人内心去感受 → 共情',
    mnemonic: 'em(进入) + path(情感) → 站在对方角度换位体会，就是 empathy。',
    example_en: 'Good product design starts with empathy for real users rather than flashy technical tricks.',
    example_zh: '优秀的产品设计始于对真实用户的共情，而非炫目的技术噱头。',
    blank_sentence: 'Reading literary fiction regularly can strengthen teenagers’ ____ toward unfamiliar cultures.',
    scene_key: 'dual_hearts',
    scene_caption: '两道温润声波相互共鸣，彼此听见心底感受。',
    topic: '心理与生活',
    confusable: [
      { word: 'sympathy', meaning: 'n. 同情，怜悯，赞同', tip: 'sympathy 侧重“同情惋惜”，empathy 更强调“代入对方处境感同身受”。' },
      { word: 'apathy', meaning: 'n. 冷漠，无动于衷', tip: 'a-(无) + pathy(情感) → 毫无感情波动的冷漠，与 empathy 正好相反。' }
    ]
  },
  {
    word: 'complacent',
    phonetic_us: '/kəmˈpleɪsnt/',
    phonetic_uk: '/kəmˈpleɪsnt/',
    pos: 'adj.',
    meaning_zh: '自满的，洋洋得意的，掉以轻心的',
    cefr_tag: '六级核心',
    root_breakdown: 'com-(完全) + plac(取悦/满意，同 please) + -ent → 过度自我满足 → 自满的',
    mnemonic: '刷完一次高分模拟卷就觉得稳了、停止复习，就是 complacent（自满）。',
    example_en: 'Passing a single mock exam should never make candidates complacent before test day.',
    example_zh: '通过一次模拟考试绝不应让考生在正式开考前掉以轻心。',
    blank_sentence: 'Established companies risk losing users when they grow ____ about service quality.',
    scene_key: 'armchair_cloud',
    scene_caption: '靠在松软云端摇椅上打盹，忽略了渐近的时钟指针。',
    topic: '心理与生活',
    confusable: [
      { word: 'compliant', meaning: 'adj. 顺从的，合规的', tip: '来自 comply（遵守），指遵守规则的“合规/顺从”，注意没有 ac。' },
      { word: 'compliment', meaning: 'n./v. 赞美，恭维', tip: 'i 结尾音节的是“赞美”，complacent 是“自我满足的”。' }
    ]
  },
  {
    word: 'fatigue',
    phonetic_us: '/fəˈtiːɡ/',
    phonetic_uk: '/fəˈtiːɡ/',
    pos: 'n.',
    meaning_zh: '疲劳，劳累，厌倦',
    cefr_tag: '六级高频',
    root_breakdown: 'fatig(使疲倦/撑到极限) + -ue → 精力耗尽后的倦怠状态 → 疲劳',
    mnemonic: '连续刷几百道机械选词题最容易引发 decision fatigue（决策疲劳）。',
    example_en: 'Taking a five-minute walk outdoors helps clear mental fatigue after long reading blocks.',
    example_zh: '长时间阅读后到户外散步五分钟，有助于消除精神疲劳。',
    blank_sentence: 'Visual ____ often occurs when learners stare at cluttered screens packed with pop-up ads.',
    scene_key: 'low_battery',
    scene_caption: '电量格滑落至琥珀警戒线，呼唤片刻休整充能。',
    topic: '心理与生活',
    confusable: [
      { word: 'figure', meaning: 'n./v. 数字；人物；认为', tip: '字母组合接近，但 fatigue 尾音读 /tiːɡ/，专指身心疲惫。' },
      { word: 'vague', meaning: 'adj. 模糊的，不明确的', tip: '都以 -gue 结尾，vague 是“含糊不清”，fatigue 是“劳累”。' }
    ]
  },
  {
    word: 'impulsive',
    phonetic_us: '/ɪmˈpʌlsɪv/',
    phonetic_uk: '/ɪmˈpʌlsɪv/',
    pos: 'adj.',
    meaning_zh: '冲动的，凭一时念头行事的',
    cefr_tag: '六级高频',
    root_breakdown: 'im-(向内/推) + puls(推/脉搏，同 pulse) + -ive(…的) → 被一股冲力推着走 → 冲动的',
    mnemonic: '直播间秒杀时没想清楚就下单，就是 impulsive buying（冲动消费）。',
    example_en: 'Pausing for twenty-four hours before checkout prevents most impulsive online purchases.',
    example_zh: '结账前先冷静二十四小时，能避免大多数冲动网购。',
    blank_sentence: 'Psychologists noted that tired shoppers are far more likely to make ____ decisions.',
    scene_key: 'spark_bolt',
    scene_caption: '一道急促跃动的电火花瞬间迸发，抢在思考之前。',
    topic: '心理与生活',
    confusable: [
      { word: 'compulsive', meaning: 'adj. 强迫性的，难以自控的', tip: 'impulsive 指“一时兴起冲动”，compulsive 指反复克制不住的“强迫习惯”。' },
      { word: 'impressive', meaning: 'adj. 令人印象深刻的', tip: 'im + press(压) → 留下深刻印记，与 puls(推) 词根完全不同。' }
    ]
  },
  {
    word: 'nostalgia',
    phonetic_us: '/nɑːˈstældʒə/',
    phonetic_uk: '/nɒˈstældʒə/',
    pos: 'n.',
    meaning_zh: '怀旧，恋旧，思乡之情',
    cefr_tag: '六级核心',
    root_breakdown: 'nost(回家) + alg(痛，同 neuralgia) + -ia → 渴望回到过去而微微酸楚 → 怀旧',
    mnemonic: '听见毕业季老歌或翻开旧笔记本，心头泛起暖暖的 nostalgia（怀旧）。',
    example_en: 'Classic film screenings on the lawn filled graduating seniors with warm nostalgia.',
    example_zh: '草坪上的经典电影放映让即将毕业的大四学生满怀温暖的怀旧之情。',
    blank_sentence: 'Retro stationery designs tap into young adults’ ____ for carefree school afternoons.',
    scene_key: 'sunset_window',
    scene_caption: '暖橙夕阳斜照旧窗格，定格温柔的校园剪影。',
    topic: '心理与生活',
    confusable: [
      { word: 'melancholy', meaning: 'n./adj. 忧郁，伤感', tip: 'melancholy 偏深沉的“忧郁”，nostalgia 特指对往日美好时光的“怀念”。' },
      { word: 'neuralgia', meaning: 'n. 神经痛', tip: '共享词根 -algia（疼痛），帮你记住 nostalgia 原意是“思乡之痛”。' }
    ]
  },
  {
    word: 'procrastinate',
    phonetic_us: '/prəˈkræstɪneɪt/',
    phonetic_uk: '/prəˈkræstɪneɪt/',
    pos: 'v.',
    meaning_zh: '拖延，耽搁，一拖再拖',
    cefr_tag: '六级高频',
    root_breakdown: 'pro-(向前推) + crastin(明天，拉丁语 cras) + -ate → 把今天的事推到明天 → 拖延',
    mnemonic: '当代大学生最懂的词：pro(推向) + cras(明天) → “明日复明日”就是 procrastinate！',
    example_en: 'Breaking a daunting word list into ten-card rounds reduces the urge to procrastinate.',
    example_zh: '把令人生畏的词表拆成十词一轮，能减少拖延的冲动。',
    blank_sentence: 'Students often ____ not because they are lazy, but because an assignment feels overwhelming.',
    scene_key: 'clock_snooze',
    scene_caption: '时钟指针不断被推向下一格，提醒别把今天留给明天。',
    topic: '心理与生活',
    confusable: [
      { word: 'postpone', meaning: 'v. 延期，推迟（正式安排）', tip: 'postpone 是客观有计划地“改期延期”，procrastinate 带有主观“磨蹭拖延”贬义。' },
      { word: 'prolong', meaning: 'v. 延长，拉长', tip: 'pro + long → 把时间或寿命拉长，不表示拖着不做。' }
    ]
  },
  {
    word: 'stigma',
    phonetic_us: '/ˈstɪɡmə/',
    phonetic_uk: '/ˈstɪɡmə/',
    pos: 'n.',
    meaning_zh: '污名，耻辱，负面刻板标签',
    cefr_tag: '六级学术',
    root_breakdown: '源自希腊语 stigma（烙印/刺痕）→ 社会强加的负面标签 → 污名',
    mnemonic: '心理健康与社会类六级常考：remove the stigma（消除偏见与污名化）。',
    example_en: 'Campus counseling talks aim to remove the stigma around asking for mental health support.',
    example_zh: '校园心理讲座旨在消除寻求心理健康支持所伴随的偏见污名。',
    blank_sentence: 'Open conversations about failure help dissolve the ____ attached to making mistakes while learning.',
    scene_key: 'label_peel',
    scene_caption: '旧标签一角轻轻揭去，露出下方清澈真实的底色。',
    topic: '心理与生活',
    confusable: [
      { word: 'dilemma', meaning: 'n. 进退两难的困境', tip: '都以 -ma 结尾，dilemma 是“两难抉择”，stigma 是“社会污名/偏见标签”。' },
      { word: 'signal', meaning: 'n. 信号，标志', tip: 'signal 是中性“信号”，stigma 特指带羞耻感的“负面烙印”。' }
    ]
  },
  {
    word: 'tranquil',
    phonetic_us: '/ˈtræŋkwɪl/',
    phonetic_uk: '/ˈtræŋkwɪl/',
    pos: 'adj.',
    meaning_zh: '宁静的，平静的，安宁的',
    cefr_tag: '六级核心',
    root_breakdown: 'tran-(穿过/彻底) + quil(静止/安宁，同 quiet) → 彻底静下来 → 宁静的',
    mnemonic: '把喧嚣的弹窗广告关掉，回到像湖面一样 tranquil（安宁）的自习空间。',
    example_en: 'Early morning is the most tranquil hour in the library for memorizing difficult passages.',
    example_zh: '清晨是图书馆最宁静的时刻，最适合背诵较难的段落。',
    blank_sentence: 'A distraction-free interface creates a ____ space where learners can focus on meaning.',
    scene_key: 'calm_breeze',
    scene_caption: '微风拂过澄静水面，只留下一片舒缓平和的涟漪。',
    topic: '心理与生活',
    confusable: [
      { word: 'turbulent', meaning: 'adj. 动荡的，湍急的', tip: '恰好是一组反义词！turbulent 是波涛汹涌/局势动荡，tranquil 是风平浪静。' },
      { word: 'trivial', meaning: 'adj. 琐碎的，微不足道的', tip: '长得有点像，但 trivial 指“鸡毛蒜皮的小事”，tranquil 指“安宁平静”。' }
    ]
  },

  // ===== 校园与规划（10 词）=====
  {
    word: 'feasible',
    phonetic_us: '/ˈfiːzəbl/',
    phonetic_uk: '/ˈfiːzəbl/',
    pos: 'adj.',
    meaning_zh: '可行的，行得通的',
    cefr_tag: '六级高频',
    root_breakdown: 'feas(做，来自法语 faire) + -ible(可以…的) → 可以做成的 → 可行的',
    mnemonic: '不仅纸上谈兵，而是真的能落地执行（feasible plan）。',
    example_en: 'Splitting daily vocabulary targets into ten-minute sessions is a feasible habit for busy students.',
    example_zh: '把每日背词目标拆成十分钟片段，对忙碌的学生来说是可行习惯。',
    blank_sentence: 'After checking the budget, the committee concluded that the solar roof proposal was completely ____.',
    scene_key: 'bridge_path',
    scene_caption: '一座稳固的拱桥跨过沟壑，直通对岸标靶。',
    topic: '校园与规划',
    confusable: [
      { word: 'flexible', meaning: 'adj. 灵活的，易弯曲的', tip: 'flex 是“弯曲”，侧重弹性可变；feasible 侧重方案“行得通”。' },
      { word: 'plausible', meaning: 'adj. 看似合理的，貌似有理的', tip: 'plausible 常指说法听起来像真的，但未必被证实可行。' }
    ]
  },
  {
    word: 'pragmatic',
    phonetic_us: '/præɡˈmætɪk/',
    phonetic_uk: '/præɡˈmætɪk/',
    pos: 'adj.',
    meaning_zh: '务实的，讲究实效的',
    cefr_tag: '六级高频',
    root_breakdown: 'pragm(行为/实事，同 practice) + -atic(…的) → 从实际出发的 → 务实的',
    mnemonic: '不空谈宏大理论，注重解决眼前真问题，就是 pragmatic。',
    example_en: 'Choosing lightweight SVG graphics was a pragmatic decision that kept the app fast and free.',
    example_zh: '选择轻量 SVG 矢量图是一个务实的决定，让应用保持流畅且零费用。',
    blank_sentence: 'Instead of chasing flashy features, the student took a ____ approach to solving one daily pain point.',
    scene_key: 'compass_ruler',
    scene_caption: '直尺、圆规与清单整齐排布，务实落地每一步。',
    topic: '校园与规划',
    confusable: [
      { word: 'dramatic', meaning: 'adj. 戏剧性的，急剧的', tip: '注意词首是 dra-（戏剧 drama），而 pragmatic 是 prag-（实践）。' },
      { word: 'dogmatic', meaning: 'adj. 教条的，武断的', tip: '恰好相反！dogmatic 是“死守教条”，pragmatic 是“灵活务实”。' }
    ]
  },
  {
    word: 'curriculum',
    phonetic_us: '/kəˈrɪkjələm/',
    phonetic_uk: '/kəˈrɪkjələm/',
    pos: 'n.',
    meaning_zh: '课程体系，全部课程',
    cefr_tag: '六级高频',
    root_breakdown: 'curr(跑/进程，同 current) + -iculum(跑道) → 学生一学期要跑完的学习赛道 → 课程体系',
    mnemonic: '源自拉丁语“赛道”，高校一整个专业的培养课程表就是 curriculum（复数 curricula）。',
    example_en: 'Many colleges have added data literacy and AI ethics to the general education curriculum.',
    example_zh: '许多高校已将数据素养与人工智能伦理纳入通识教育课程体系。',
    blank_sentence: 'Extracurricular competitions complement the formal ____ by giving students hands-on engineering practice.',
    scene_key: 'book_stairs',
    scene_caption: '阶梯式书册拾级而上，串联起完整学习路径。',
    topic: '校园与规划',
    confusable: [
      { word: 'syllabus', meaning: 'n. 教学大纲（单门课程）', tip: 'syllabus 指某一门课的“教学大纲”，curriculum 指学校或专业的“整套课程体系”。' },
      { word: 'current', meaning: 'adj./n. 当前的；水流', tip: '共享词根 curr（奔流/行进），可联想课程如流水般有序推进。' }
    ]
  },
  {
    word: 'dissertation',
    phonetic_us: '/ˌdɪsərˈteɪʃn/',
    phonetic_uk: '/ˌdɪsəˈteɪʃn/',
    pos: 'n.',
    meaning_zh: '学位论文，专题学术论文',
    cefr_tag: '六级学术',
    root_breakdown: 'dis-(详尽展开) + sert(连接/论述，同 assert) + -ation → 系统详尽地展开论述 → 学位论文',
    mnemonic: '毕业答辩前反复修改的那本厚重专题长文，就是 dissertation。',
    example_en: 'She spent six months collecting interview transcripts for her undergraduate dissertation.',
    example_zh: '她花了六个月收集访谈逐字稿，用于撰写本科毕业论文。',
    blank_sentence: 'Advisors recommend narrowing a ____ topic early so that the literature review stays manageable.',
    scene_key: 'scroll_quill',
    scene_caption: '展开的学术书卷旁静置羽毛笔，字句严谨成章。',
    topic: '校园与规划',
    confusable: [
      { word: 'desertion', meaning: 'n. 抛弃，开小差', tip: '少了一个 s 和 a！desertion 来自 desert（抛弃），dissertation 才是“专题论文”。' },
      { word: 'discussion', meaning: 'n. 讨论', tip: '口头交流讨论是 discussion，长篇系统书面学位论文是 dissertation。' }
    ]
  },
  {
    word: 'eligible',
    phonetic_us: '/ˈelɪdʒəbl/',
    phonetic_uk: '/ˈelɪdʒəbl/',
    pos: 'adj.',
    meaning_zh: '符合条件的，有资格的，合格的',
    cefr_tag: '六级高频',
    root_breakdown: 'e-(挑出来) + lig(选择，同 elect 选举) + -ible(可…的) → 可被挑选出来的 → 有资格的',
    mnemonic: '奖学金与交换生申请高频搭配：be eligible for（具备申请…的资格）。',
    example_en: 'Full-time undergraduates who maintain a strong GPA are eligible for the exchange scholarship.',
    example_zh: '保持优异绩点的全日制本科生有资格申请交换生奖学金。',
    blank_sentence: 'Students who complete all weekly labs become ____ to book the studio equipment independently.',
    scene_key: 'ticket_check',
    scene_caption: '资格通行证盖上清晰黛绿核验印章，顺利达标。',
    topic: '校园与规划',
    confusable: [
      { word: 'illegible', meaning: 'adj. 字迹模糊难以辨认的', tip: 'il-(不) + leg(读) + ible → 读不出来！别与 eligible（有资格的）混淆。' },
      { word: 'negligible', meaning: 'adj. 微不足道的，可忽略的', tip: '来自 neglect（忽视），指误差或数值小到可以忽略。' }
    ]
  },
  {
    word: 'proficiency',
    phonetic_us: '/prəˈfɪʃnsi/',
    phonetic_uk: '/prəˈfɪʃnsi/',
    pos: 'n.',
    meaning_zh: '熟练，精通，高水平掌握',
    cefr_tag: '六级高频',
    root_breakdown: 'pro-(向前) + fic(做，同 efficient) + -ency → 做得非常向前纯熟 → 精通',
    mnemonic: '六级证书对应的就是 English proficiency（英语熟练度/水平）。',
    example_en: 'True language proficiency shows when you can grasp a new article without pausing at every line.',
    example_zh: '真正的语言熟练度体现在读新文章时无需每行停顿查词。',
    blank_sentence: 'Regular listening practice builds steady ____ in catching academic lectures at natural speed.',
    scene_key: 'prism_burst',
    scene_caption: '光束经反复打磨折射出耀眼光芒，象征技艺精熟。',
    topic: '校园与规划',
    confusable: [
      { word: 'efficiency', meaning: 'n. 效率，效能', tip: 'efficiency 侧重单位时间产出的“效率”，proficiency 侧重语言或技能的“精通程度”。' },
      { word: 'deficiency', meaning: 'n. 缺乏，不足', tip: 'de-(向下/缺少) + ficiency → 营养或能力上的“匮乏”，与 proficiency 形成对照。' }
    ]
  },
  {
    word: 'rigorous',
    phonetic_us: '/ˈrɪɡərəs/',
    phonetic_uk: '/ˈrɪɡərəs/',
    pos: 'adj.',
    meaning_zh: '严谨的，严格的，缜密的',
    cefr_tag: '六级核心',
    root_breakdown: 'rig(僵直/严厉，同 rigid) + -or + -ous → 毫不松懈、一丝不苟的 → 严谨的',
    mnemonic: '科研实验和六级长难句分析都需要 rigorous（严谨缜密）的态度。',
    example_en: 'Peer testing provides rigorous validation that an app solves actual student problems.',
    example_zh: '同学真实试用能提供严谨的验证，证明应用确实解决了学生痛点。',
    blank_sentence: 'Before releasing the study report, the lab carried out a ____ review of every data point.',
    scene_key: 'compass_ruler',
    scene_caption: '精细刻度尺与三角形校标对齐，体现严密标准。',
    topic: '校园与规划',
    confusable: [
      { word: 'vigorous', meaning: 'adj. 精力充沛的，充满活力的', tip: '只差首字母！v 开头 vigorous 是“活力充沛”，r 开头 rigorous 是“严谨严密”！' },
      { word: 'rigid', meaning: 'adj. 僵硬的，死板的', tip: '同词根 rig，但 rigid 常带贬义指“刻板不变通”，rigorous 多为褒义“严谨”。' }
    ]
  },
  {
    word: 'tuition',
    phonetic_us: '/tuˈɪʃn/',
    phonetic_uk: '/tjuːˈɪʃn/',
    pos: 'n.',
    meaning_zh: '学费；教学，专门指导',
    cefr_tag: '六级熟词僻义',
    root_breakdown: 'tuit(看护/教导，同 tutor 导师) + -ion → 导师辅导的费用或教学本身 → 学费/指导',
    mnemonic: '除了常见义“学费（tuition fees）”，在英式与六级阅读里还常考“私教/指导”！',
    example_en: 'Open-access online courses reduce the financial burden of extra tuition for college learners.',
    example_zh: '开放获取的在线课程减轻了大学生额外辅导学费的经济负担。',
    blank_sentence: 'State grants helped first-generation students cover both housing and annual ____.',
    scene_key: 'book_stairs',
    scene_caption: '阶梯书本与导师批注标识相伴，承载求学与指导。',
    topic: '校园与规划',
    confusable: [
      { word: 'intuition', meaning: 'n. 直觉，第六感', tip: '多了前缀 in-！in-(向内看) + tuition → 内在直觉；tuition 是“学费/教学”。' },
      { word: 'institution', meaning: 'n. 机构，高校，制度', tip: 'in + stitut(建立) + ion → 设立的机构或制度，拼写更长。' }
    ]
  },
  {
    word: 'versatile',
    phonetic_us: '/ˈvɜːrsətl/',
    phonetic_uk: '/ˈvɜːsətaɪl/',
    pos: 'adj.',
    meaning_zh: '多才多艺的，多功能的，用途广泛的',
    cefr_tag: '六级核心',
    root_breakdown: 'vers(转，同 reverse) + -atile(容易…的) → 能灵活转向多种角色的 → 多才多艺/多功能的',
    mnemonic: '既能写代码又能画图做答辩的“六边形战士”，就是 versatile！',
    example_en: 'SQLite is a remarkably versatile database that powers both mobile apps and local AI tools.',
    example_zh: 'SQLite 是一款用途极其广泛的数据库，同时驱动着手机应用和本地 AI 工具。',
    blank_sentence: 'Employers appreciate ____ graduates who combine domain knowledge with practical digital skills.',
    scene_key: 'multi_tool',
    scene_caption: '一把展开多翼的精致几何多用刃，一器胜任多场景。',
    topic: '校园与规划',
    confusable: [
      { word: 'volatile', meaning: 'adj. 易挥发的，多变不稳定的', tip: '结尾都是 -tile，volatile 偏贬义指局势/价格“动荡易变”，versatile 是褒义“多能”。' },
      { word: 'vertical', meaning: 'adj. 垂直的，纵向的', tip: 'vert(转/顶点) + ical → 垂直方向，别看成 versatile。' }
    ]
  },
  {
    word: 'perseverance',
    phonetic_us: '/ˌpɜːrsəˈvɪrəns/',
    phonetic_uk: '/ˌpɜːsɪˈvɪərəns/',
    pos: 'n.',
    meaning_zh: '毅力，坚持不懈，锲而不舍',
    cefr_tag: '六级高频',
    root_breakdown: 'per-(始终贯穿) + sever(严格/坚持，同 severe) + -ance → 始终如一地严格坚持 → 毅力',
    mnemonic: '六级作文励志压轴词：每天坚持背 10 个词，靠的正是 quiet perseverance！',
    example_en: 'Quiet daily perseverance turned a daunting CET-6 word list into an achievable milestone.',
    example_zh: '日复一日的沉静坚持，把令人望而生畏的六级词表变成了可实现的里程碑。',
    blank_sentence: 'Success in long-term research relies as much on ____ as on sudden sparks of talent.',
    scene_key: 'mountain_path',
    scene_caption: '蜿蜒山径一步步盘旋向上，通向云端日出峰顶。',
    topic: '校园与规划',
    confusable: [
      { word: 'preservation', meaning: 'n. 保存，保护，维护', tip: '长相极易看花！pre-serve 是“保存文物/生态”，per-severe 是“坚持不懈的毅力”。' },
      { word: 'persistence', meaning: 'n. 执着，持续存在', tip: '近义词！persistence 偏“持续不断/固执坚持”，perseverance 偏“克服困难的坚韧毅力”。' }
    ]
  }
];
