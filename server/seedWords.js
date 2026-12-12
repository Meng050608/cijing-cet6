// v0.1 初始自编六级高频核心词库（后续 v0.2 扩充至 60+ 词）
export const SEED_WORDS = [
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
    word: 'ambiguous',
    phonetic_us: '/æmˈbɪɡjuəs/',
    phonetic_uk: '/æmˈbɪɡjuəs/',
    pos: 'adj.',
    meaning_zh: '模棱两可的，含糊不清的',
    cefr_tag: '六级核心',
    root_breakdown: 'ambi-(两边/双) + ig(走/驱动) + -uous(…的) → 两边摇摆不定 → 模棱两可的',
    mnemonic: 'ambi 表示“双/两”，站在两条岔路中间含糊不定。',
    example_en: 'The wording of the campus survey was too ambiguous to yield reliable conclusions.',
    example_zh: '这份校园问卷的措辞过于模棱两可，难以得出可靠结论。',
    blank_sentence: 'Readers often struggle with ____ instructions that can be interpreted in two opposite ways.',
    scene_key: 'crossroads',
    scene_caption: '迷雾中的双岔路标，指向两个截然不同的方向。',
    topic: '学术与社会',
    confusable: [
      { word: 'ambitious', meaning: 'adj. 有抱负的，野心勃勃的', tip: '同前缀 ambi-，但后半截是 -tious，表示“到处奔走追求目标”。' },
      { word: 'obscure', meaning: 'adj. 晦涩的，鲜为人知的', tip: 'obscure 侧重“隐晦难懂、不知名”，ambiguous 侧重“一词多义、有歧义”。' }
    ]
  },
  {
    word: 'compatible',
    phonetic_us: '/kəmˈpætəbl/',
    phonetic_uk: '/kəmˈpætəbl/',
    pos: 'adj.',
    meaning_zh: '兼容的；和谐共处的，合得来的',
    cefr_tag: '六级高频',
    root_breakdown: 'com-(共同) + pat(承受/感受) + -ible(可…的) → 能共同相容的 → 兼容的',
    mnemonic: '两个接口严丝合缝插在一起，互不冲突就是 compatible。',
    example_en: 'Economic growth should remain compatible with long-term ecological protection.',
    example_zh: '经济增长应当与长期生态保护保持兼容协调。',
    blank_sentence: 'Make sure the newly downloaded learning tool is ____ with both desktop and mobile browsers.',
    scene_key: 'puzzle_fit',
    scene_caption: '两枚严丝合缝的几何拼块顺利咬合发光。',
    topic: '科技与创新',
    confusable: [
      { word: 'comparable', meaning: 'adj. 可比较的，相当的', tip: '来自 compare（比较），别和 compatible（兼容）看混。' },
      { word: 'competitive', meaning: 'adj. 有竞争力的', tip: '来自 compete（竞争），重音和拼写中都有 pet。' }
    ]
  },
  {
    word: 'deteriorate',
    phonetic_us: '/dɪˈtɪriəreɪt/',
    phonetic_uk: '/dɪˈtɪəriəreɪt/',
    pos: 'v.',
    meaning_zh: '恶化，退化，每况愈下',
    cefr_tag: '六级核心',
    root_breakdown: 'deterior(更差的) + -ate(动词后缀) → 变得更差 → 恶化',
    mnemonic: '曲线一路往下跌（de- 向下），状态持续恶化。',
    example_en: 'Without timely maintenance, coastal wetlands may deteriorate within a decade.',
    example_zh: '若缺乏及时维护，滨海湿地可能在十年内退化恶化。',
    blank_sentence: 'Prolonged sleep deprivation can cause memory and concentration to ____ rapidly.',
    scene_key: 'downward_trend',
    scene_caption: '原本平稳的折线持续下坠并泛起警示琥珀色。',
    topic: '环境与生态',
    confusable: [
      { word: 'degenerate', meaning: 'v. 退化，堕落', tip: '常指生物机能或道德品质“退化”；deteriorate 泛指环境、健康、关系“恶化”。' },
      { word: 'decorate', meaning: 'v. 装饰', tip: '拼写短很多，注意中间是 cor 而非 terior。' }
    ]
  },
  {
    word: 'empirical',
    phonetic_us: '/ɪmˈpɪrɪkl/',
    phonetic_uk: '/ɪmˈpɪrɪkl/',
    pos: 'adj.',
    meaning_zh: '实证的，以实验或经验为依据的',
    cefr_tag: '六级学术',
    root_breakdown: 'em-(在…内) + pir(尝试/经验，同 experiment) + -ical(…的) → 基于实验经验的',
    mnemonic: '看到 pir 联想到 experiment（实验），用真实数据说话就是 empirical。',
    example_en: 'The research team backed their hypothesis with empirical evidence from three universities.',
    example_zh: '研究团队用来自三所高校的实证数据支撑了他们的假设。',
    blank_sentence: 'Rather than relying on pure speculation, scientists demand ____ data to verify a theory.',
    scene_key: 'lab_data',
    scene_caption: '实验烧杯旁浮现出精准的统计柱状图与放大镜。',
    topic: '学术与社会',
    confusable: [
      { word: 'imperial', meaning: 'adj. 帝国的，皇家的', tip: '长得极像！imperial 与 empire（帝国）同源，中间是 per 而非 pir。' },
      { word: 'theoretical', meaning: 'adj. 理论上的', tip: '六级阅读高频反义搭配：empirical evidence（实证）vs. theoretical model（理论）。' }
    ]
  },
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
    word: 'incentive',
    phonetic_us: '/ɪnˈsentɪv/',
    phonetic_uk: '/ɪnˈsentɪv/',
    pos: 'n.',
    meaning_zh: '激励，动机，刺激因素',
    cefr_tag: '六级核心',
    root_breakdown: 'in-(进入) + cent(唱/号角，同 chant) + -ive(名词后缀) → 吹响进军号角 → 激励机制',
    mnemonic: '经济与教育类阅读常客：给学生或企业一点正向“激励（incentive）”。',
    example_en: 'Instant feedback after reading a short passage provides a strong incentive to keep learning.',
    example_zh: '读完微短文后获得即时反馈，能为持续学习提供强烈动力。',
    blank_sentence: 'Tax rebates serve as a financial ____ for factories to adopt cleaner energy.',
    scene_key: 'spark_flag',
    scene_caption: '前方点亮的金色旗帜与推进光束，驱动脚步向前。',
    topic: '经济与管理',
    confusable: [
      { word: 'intensive', meaning: 'adj. 密集的，高强度的', tip: '中间是 tens（拉紧），如 intensive reading（精读）；incentive 是 cent。' },
      { word: 'initiative', meaning: 'n. 倡议，主动性', tip: '来自 initial（最初的），强调“率先发起的举措”。' }
    ]
  },
  {
    word: 'inevitable',
    phonetic_us: '/ɪnˈevɪtəbl/',
    phonetic_uk: '/ɪnˈevɪtəbl/',
    pos: 'adj.',
    meaning_zh: '不可避免的，必然发生的',
    cefr_tag: '六级高频',
    root_breakdown: 'in-(不) + e-(出) + vit(避开) + -able(能…的) → 无法躲避的 → 必然的',
    mnemonic: 'in(不) + evitable(可避免的) → 怎么躲都躲不掉的大势所趋。',
    example_en: 'As AI tools mature, rethinking traditional study workflows becomes an inevitable trend.',
    example_zh: '随着 AI 工具成熟，重塑传统学习流程成为不可避免的趋势。',
    blank_sentence: 'Minor setbacks are ____ when mastering a foreign language, so consistency matters most.',
    scene_key: 'rising_sun',
    scene_caption: '地平线上必然升起的晨光，时间齿轮稳步转动。',
    topic: '科技与创新',
    confusable: [
      { word: 'invariable', meaning: 'adj. 不变的，恒定的', tip: 'in + vary(变化) + able，强调“始终如一不变”。' },
      { word: 'indispensable', meaning: 'adj. 不可或缺的', tip: '强调“极重要、少不了”，而不是“必然发生”。' }
    ]
  },
  {
    word: 'mitigate',
    phonetic_us: '/ˈmɪtɪɡeɪt/',
    phonetic_uk: '/ˈmɪtɪɡeɪt/',
    pos: 'v.',
    meaning_zh: '减轻，缓和（风险、灾害、负面影响）',
    cefr_tag: '六级学术',
    root_breakdown: 'mit(温和/柔软) + -igate(做/驱使) → 使变得温和 → 缓和风险',
    mnemonic: '环保与政策类六级真题高频词：mitigate climate risk（减缓气候风险）。',
    example_en: 'Reviewing words inside real passages helps mitigate the habit of relying solely on pictures.',
    example_zh: '在真实短文中复习词汇，有助于减轻单纯依赖配图记忆的习惯。',
    blank_sentence: 'Early warning systems were upgraded to ____ the damage caused by seasonal floods.',
    scene_key: 'shield_wave',
    scene_caption: '柔和弧形护盾挡下汹涌浪头，水面趋于平静。',
    topic: '环境与生态',
    confusable: [
      { word: 'migrate', meaning: 'v. 迁移，迁徙', tip: '只差一个字母！migrate 少了 ti，表示候鸟或人口“迁徙”。' },
      { word: 'imitate', meaning: 'v. 模仿', tip: '以 im- 开头，意为“模仿”。' }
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
    word: 'ubiquitous',
    phonetic_us: '/juːˈbɪkwɪtəs/',
    phonetic_uk: '/juːˈbɪkwɪtəs/',
    pos: 'adj.',
    meaning_zh: '无处不在的，随处可见的',
    cefr_tag: '六级高频',
    root_breakdown: 'ubique(拉丁语“到处”) + -ous(…的) → 到处都是的 → 无处不在的',
    mnemonic: '科技类六级阅读最爱词：智能手机和二维码在校园里 ubiquitous（无处不在）。',
    example_en: 'Short-form videos have become ubiquitous on campus, fragmenting students’ reading focus.',
    example_zh: '短视频在校园里无处不在，使学生的阅读专注力变得碎片化。',
    blank_sentence: 'Once a luxury, wireless payment terminals are now ____ in almost every neighborhood shop.',
    scene_key: 'constellation',
    scene_caption: '星点节点在全图均匀亮起，彼此相连无处不在。',
    topic: '科技与创新',
    confusable: [
      { word: 'unanimous', meaning: 'adj. 全体一致的', tip: 'un(一) + anim(心) → 一致同意的；ubiquitous 强调空间上“到处都是”。' },
      { word: 'ambiguous', meaning: 'adj. 模棱两可的', tip: '都以 -uous 结尾，但前缀完全不同：ambi-(两边) vs ubiq-(到处)。' }
    ]
  }
];
