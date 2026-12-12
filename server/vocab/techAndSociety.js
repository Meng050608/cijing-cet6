// 六级核心词库分册 A：科技与创新（10 词）+ 学术与社会（10 词）
export const TECH_AND_SOCIETY_WORDS = [
  // ===== 科技与创新（10 词）=====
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
  },
  {
    word: 'algorithm',
    phonetic_us: '/ˈælɡərɪðəm/',
    phonetic_uk: '/ˈælɡərɪðəm/',
    pos: 'n.',
    meaning_zh: '算法，计算规则',
    cefr_tag: '六级核心',
    root_breakdown: '源自中世纪数学家花剌子米（al-Khwarizmi）之名 + -rhythm(节律类比) → 按步骤求解的规则',
    mnemonic: '把复杂问题拆成一步步有节奏（rhythm）的指令流，就是 algorithm。',
    example_en: 'A spaced-repetition algorithm schedules each review right before a memory begins to fade.',
    example_zh: '间隔重复算法会在记忆即将消退之前安排每一次复习。',
    blank_sentence: 'Social platforms rely on a recommendation ____ to decide which posts appear on your feed.',
    scene_key: 'circuit_flow',
    scene_caption: '清晰分支的逻辑回路依次点亮节点，推导出最终结果。',
    topic: '科技与创新',
    confusable: [
      { word: 'logarithm', meaning: 'n. 对数', tip: 'log-(比例/运算) + arithm(数)，数学中的“对数”，别与 algorithm（算法）混淆。' },
      { word: 'rhythm', meaning: 'n. 节奏，韵律', tip: '拼写后缀读音相近，但 rhythm 指音乐或生活的“节律”。' }
    ]
  },
  {
    word: 'autonomous',
    phonetic_us: '/ɔːˈtɑːnəməs/',
    phonetic_uk: '/ɔːˈtɒnəməs/',
    pos: 'adj.',
    meaning_zh: '自主的，自治的，自动控制的',
    cefr_tag: '六级高频',
    root_breakdown: 'auto-(自己) + nom(法则/管理，同 economy) + -ous(…的) → 自己制定法则管理自己 → 自主的',
    mnemonic: 'auto(自己) + nom(管理) → 无人车（autonomous vehicle）能自己做决策行驶。',
    example_en: 'Autonomous learners set realistic review plans instead of waiting for exam deadlines.',
    example_zh: '自主学习者会制定切实可行的复习计划，而不是等到考前才突击。',
    blank_sentence: 'Engineers tested ____ delivery robots across rainy campus pathways throughout the semester.',
    scene_key: 'orbit_core',
    scene_caption: '独立核心按既定轨道自主运转，无需外力牵引。',
    topic: '科技与创新',
    confusable: [
      { word: 'anonymous', meaning: 'adj. 匿名的，无名的', tip: 'an-(无) + onym(名字) → 匿名；autonomous 是 auto-(自己) + nom(管理)。' },
      { word: 'automatic', meaning: 'adj. 自动的，机械的', tip: 'automatic 偏机械按预设触发，autonomous 强调具备“独立判断与自治能力”。' }
    ]
  },
  {
    word: 'obsolete',
    phonetic_us: '/ˌɑːbsəˈliːt/',
    phonetic_uk: '/ˌɒbsəˈliːt/',
    pos: 'adj.',
    meaning_zh: '过时的，淘汰的，废弃的',
    cefr_tag: '六级核心',
    root_breakdown: 'ob-(远离) + sol(习惯/生长) + -ete → 逐渐不再被使用和生长 → 过时的',
    mnemonic: '技术迭代太快，旧款软盘和笨重辞典机早已变得 obsolete（淘汰）。',
    example_en: 'Rapid software updates can make yesterday’s hardware seem obsolete within a few years.',
    example_zh: '快速的软件更新会让几年前的硬件迅速显得过时淘汰。',
    blank_sentence: 'Digital archives have rendered bulky paper card catalogs largely ____ in university libraries.',
    scene_key: 'hourglass_fade',
    scene_caption: '沙漏底部细沙落尽，旧刻度逐渐淡入时光背景。',
    topic: '科技与创新',
    confusable: [
      { word: 'absolute', meaning: 'adj. 绝对的，完全的', tip: '仅差几个字母！absolute 是 ab + solute（完全解开/不受限制），obsolete 是“过时”。' },
      { word: 'obstacle', meaning: 'n. 障碍，阻力', tip: '词性不同，obstacle 是名词“绊脚石”，obsolete 是形容词“过时的”。' }
    ]
  },
  {
    word: 'prototype',
    phonetic_us: '/ˈproʊtətaɪp/',
    phonetic_uk: '/ˈprəʊtətaɪp/',
    pos: 'n.',
    meaning_zh: '原型，雏形，样机',
    cefr_tag: '六级高频',
    root_breakdown: 'proto-(第一/原始) + type(模型/样式) → 第一版模型 → 原型',
    mnemonic: '产品大赛第一步：先做出能跑通核心流程的 prototype（原型机）。',
    example_en: 'The student built a working prototype in two days to test whether peers liked the card layout.',
    example_zh: '这名学生用两天搭出可运行的原型，验证同学们是否喜欢卡片布局。',
    blank_sentence: 'Before mass production begins, designers refine the ____ based on feedback from early testers.',
    scene_key: 'blueprint_cube',
    scene_caption: '草图网格中立起一座线框立方体，勾勒出产品雏形。',
    topic: '科技与创新',
    confusable: [
      { word: 'stereotype', meaning: 'n. 刻板印象，陈规', tip: 'stereo-(固定立体) + type → 固化的印象；prototype 是 proto-(最初的)原型。' },
      { word: 'archetype', meaning: 'n. 典型，文化原型', tip: 'archetype 多用于文学/心理学中的经典母题，prototype 多用于工程产品样机。' }
    ]
  },
  {
    word: 'simulate',
    phonetic_us: '/ˈsɪmjuleɪt/',
    phonetic_uk: '/ˈsɪmjuleɪt/',
    pos: 'v.',
    meaning_zh: '模拟，仿真，假装',
    cefr_tag: '六级高频',
    root_breakdown: 'simul(相同/相似，同 similar) + -ate(动词后缀) → 做得跟真的一样 → 模拟',
    mnemonic: '看到 simul 就想到 similar（相似），高度还原考试场景就是 simulate。',
    example_en: 'Timed cloze drills simulate the pressure of reading passages in the real CET-6 exam.',
    example_zh: '限时语境填空练习可以模拟真实六级考试中的阅读压力。',
    blank_sentence: 'Flight schools use immersive cockpits to ____ extreme weather conditions safely on the ground.',
    scene_key: 'wave_grid',
    scene_caption: '数字网格上精准复现起伏波纹，呈现仿真试验曲线。',
    topic: '科技与创新',
    confusable: [
      { word: 'stimulate', meaning: 'v. 刺激，激发，促进', tip: '多了一个 t！stimulate 是“激发动力”，simulate 是“仿真模拟”，六级超级高频易混对！' },
      { word: 'accumulate', meaning: 'v. 积累，积聚', tip: 'ac + cumul(堆积) + ate，指词汇量或财富一点点“累积”。' }
    ]
  },
  {
    word: 'breakthrough',
    phonetic_us: '/ˈbreɪkθruː/',
    phonetic_uk: '/ˈbreɪkθruː/',
    pos: 'n.',
    meaning_zh: '重大突破，突破性进展',
    cefr_tag: '六级核心',
    root_breakdown: 'break(打破) + through(穿过) → 冲破瓶颈屏障 → 重大突破',
    mnemonic: '冲破（break）厚墙穿过去（through），迎来豁然开朗的科研突破。',
    example_en: 'A major breakthrough in battery chemistry could double the range of electric buses.',
    example_zh: '电池化学领域的一项重大突破有望让电动公交的续航翻倍。',
    blank_sentence: 'Researchers hailed the clean-water membrane as a historic ____ for arid coastal regions.',
    scene_key: 'prism_burst',
    scene_caption: '一道凝聚光束穿透屏障棱镜，绽放出明朗射线。',
    topic: '科技与创新',
    confusable: [
      { word: 'breakdown', meaning: 'n. 故障；崩溃；分类细目', tip: 'down 向下指“崩坏/拆解细目”，through 穿过指“突破进展”。' },
      { word: 'outbreak', meaning: 'n. 爆发（疾病、冲突等）', tip: 'out + break 多用于负面事件突发，如疫情或争端爆发。' }
    ]
  },
  {
    word: 'deploy',
    phonetic_us: '/dɪˈplɔɪ/',
    phonetic_uk: '/dɪˈplɔɪ/',
    pos: 'v.',
    meaning_zh: '部署，有效调配，展开使用',
    cefr_tag: '六级学术',
    root_breakdown: 'de-(展开) + ploy(折叠，同 display) → 把折叠好的力量展开到位 → 部署',
    mnemonic: '把写好的代码或智能工具真正“展开上线”，就是 deploy。',
    example_en: 'Universities increasingly deploy AI assistants to help students check grammar and structure.',
    example_zh: '高校越来越多地部署 AI 助手，帮助学生检查语法与文章结构。',
    blank_sentence: 'The city plans to ____ smart air-quality sensors across fifty busy intersections next spring.',
    scene_key: 'constellation',
    scene_caption: '多个服务节点依序部署就位，构成协同网络。',
    topic: '科技与创新',
    confusable: [
      { word: 'employ', meaning: 'v. 雇用；使用，采用', tip: 'em-(进入) + ploy，指雇用人员或采用方法；deploy 侧重“布阵/上线部署”。' },
      { word: 'exploit', meaning: 'v. 开发利用；剥削', tip: '注意中间有 x，褒义指“充分开发资源”，贬义指“压榨利用”。' }
    ]
  },

  // ===== 学术与社会（10 词）=====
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
    scene_caption: '实验柱状图旁浮现出精准放大镜与校验对勾。',
    topic: '学术与社会',
    confusable: [
      { word: 'imperial', meaning: 'adj. 帝国的，皇家的', tip: '长得极像！imperial 与 empire（帝国）同源，中间是 per 而非 pir。' },
      { word: 'theoretical', meaning: 'adj. 理论上的', tip: '六级阅读高频反义搭配：empirical evidence（实证）vs. theoretical model（理论）。' }
    ]
  },
  {
    word: 'controversy',
    phonetic_us: '/ˈkɑːntrəvɜːrsi/',
    phonetic_uk: '/ˈkɒntrəvɜːsi/',
    pos: 'n.',
    meaning_zh: '争议，公开争论',
    cefr_tag: '六级高频',
    root_breakdown: 'contro-(相反) + vers(转，同 reverse) + -y(名词后缀) → 观点转向相反方向 → 争议',
    mnemonic: 'contro(相反) + vers(转向) → 双方各执一词、公开交锋就是 controversy。',
    example_en: 'The proposal to ban smartphones in lecture halls sparked heated controversy among students.',
    example_zh: '在阶梯教室禁用智能手机的提议在学生中引发了激烈争议。',
    blank_sentence: 'Grading essays with automated tools remains a subject of intense ____ in higher education.',
    scene_key: 'balance_scale',
    scene_caption: '天平两端观点分量交错起伏，处于激烈辩论之中。',
    topic: '学术与社会',
    confusable: [
      { word: 'contradiction', meaning: 'n. 矛盾，抵触', tip: 'contra(相反) + dict(说) → 自相矛盾的说法；controversy 侧重“社会公众争议”。' },
      { word: 'conversation', meaning: 'n. 交谈，会话', tip: 'con-(一起) + vers(转)，友好交流是 conversation，针锋相对是 controversy。' }
    ]
  },
  {
    word: 'correlate',
    phonetic_us: '/ˈkɔːrəleɪt/',
    phonetic_uk: '/ˈkɒrəleɪt/',
    pos: 'v.',
    meaning_zh: '使相互关联；与…密切相关',
    cefr_tag: '六级学术',
    root_breakdown: 'cor-(共同) + relate(联系) → 共同建立起对应关系 → 相互关联',
    mnemonic: '六级科研类文章金句：correlate with（与…相关，但相关不等于因果）。',
    example_en: 'Consistent sleep patterns strongly correlate with higher vocabulary retention rates.',
    example_zh: '规律的睡眠作息与更高的词汇记忆留存率高度相关。',
    blank_sentence: 'Sociologists found that access to public libraries tends to ____ closely with youth literacy.',
    scene_key: 'linked_rings',
    scene_caption: '两枚几何圆环紧密相扣，呈现清晰联动关系。',
    topic: '学术与社会',
    confusable: [
      { word: 'collaborate', meaning: 'v. 合作，协作', tip: 'col-(共同) + labor(劳动) → 共同干活合作；correlate 是共同“关联”。' },
      { word: 'cooperate', meaning: 'v. 配合，合作', tip: 'co-(共同) + operate(操作)，侧重人与人配合行动。' }
    ]
  },
  {
    word: 'hypothesis',
    phonetic_us: '/haɪˈpɑːθəsɪs/',
    phonetic_uk: '/haɪˈpɒθəsɪs/',
    pos: 'n.',
    meaning_zh: '假设，假说，待验证的前提',
    cefr_tag: '六级学术',
    root_breakdown: 'hypo-(在下面) + thesis(论点/放置) → 放在论点底下作前提的设想 → 假说',
    mnemonic: '写论文（thesis）之前先垫在下面（hypo-）的科学猜想，就是 hypothesis。',
    example_en: 'Early trials supported the hypothesis that reading words in context beats isolated memorization.',
    example_zh: '初步试验证实了这一假设：在语境中读词胜过孤立死记硬背。',
    blank_sentence: 'Scientists designed a controlled experiment to test their ____ about deep-sea ecosystems.',
    scene_key: 'lightbulb_lens',
    scene_caption: '灵感灯泡与观测透镜交汇，勾勒出待验假说。',
    topic: '学术与社会',
    confusable: [
      { word: 'synthesis', meaning: 'n. 综合，合成', tip: 'syn-(共同) + thesis(放置) → 综合整合；hypo- 则是“假设前提”。' },
      { word: 'thesis', meaning: 'n. 论点，学位论文', tip: '去掉前缀 hypo- 就是 thesis，表示已经确立并展开论证的“论题/论文”。' }
    ]
  },
  {
    word: 'plausible',
    phonetic_us: '/ˈplɔːzəbl/',
    phonetic_uk: '/ˈplɔːzəbl/',
    pos: 'adj.',
    meaning_zh: '看似合理的，貌似有理的，可信的',
    cefr_tag: '六级高频',
    root_breakdown: 'plaus(鼓掌，同 applaud) + -ible(可以…的) → 听起来值得鼓掌的 → 貌似有理的',
    mnemonic: '听上去像那么回事、让人想鼓掌（applaud），但仍需进一步核实真伪。',
    example_en: 'His excuse for missing the seminar sounded plausible, yet the records told another story.',
    example_zh: '他缺席研讨会的借口听起来合情合理，但记录却说明了另一回事。',
    blank_sentence: 'AI models sometimes generate ____ explanations that still contain subtle factual errors.',
    scene_key: 'mirror_frame',
    scene_caption: '镜框内外虚实相映，提醒读者分辨表象与实证。',
    topic: '学术与社会',
    confusable: [
      { word: 'feasible', meaning: 'adj. 可行的，行得通的', tip: 'feasible 强调实践上“做得成”，plausible 强调逻辑上“说得通、像真的”。' },
      { word: 'applause', meaning: 'n. 掌声，喝彩', tip: '同源词 root plaus（拍手），帮助记忆 plausible 的字根来源。' }
    ]
  },
  {
    word: 'prevalent',
    phonetic_us: '/ˈprevələnt/',
    phonetic_uk: '/ˈprevələnt/',
    pos: 'adj.',
    meaning_zh: '普遍的，流行的，盛行的',
    cefr_tag: '六级高频',
    root_breakdown: 'pre-(在前) + val(强壮/有力量，同 value) + -ent(…的) → 占优势力量而广泛流传 → 普遍的',
    mnemonic: '社会热点话题必背词：某种现象在当下非常 prevalent（普遍盛行）。',
    example_en: 'Digital fatigue has become increasingly prevalent among undergraduates preparing for finals.',
    example_zh: '数字疲劳在备战期末考的本科生中变得愈发普遍。',
    blank_sentence: 'Misconceptions about memory curves remain ____ despite decades of cognitive research.',
    scene_key: 'ripple_spread',
    scene_caption: '同心涟漪从中心不断向外扩散，覆盖大片区域。',
    topic: '学术与社会',
    confusable: [
      { word: 'relevant', meaning: 'adj. 相关的，切题的', tip: '长相极易混！relevant 开头没有 p，意为“与主题相关”；prevalent 是“普遍流行”。' },
      { word: 'prevent', meaning: 'v. 阻止，预防', tip: '少了一个 al，prevent 是动词“阻止”，别看成 prevalent。' }
    ]
  },
  {
    word: 'scrutinize',
    phonetic_us: '/ˈskruːtənaɪz/',
    phonetic_uk: '/ˈskruːtənaɪz/',
    pos: 'v.',
    meaning_zh: '仔细审查，细看，详查',
    cefr_tag: '六级核心',
    root_breakdown: 'scrut(细查/搜寻) + -in + -ize(动词后缀) → 像拿放大镜逐字检验 → 仔细审查',
    mnemonic: '评委逐项核查（scrutinize）作品文档与真实运行日志，马虎不得。',
    example_en: 'Editors scrutinize every citation carefully before accepting a manuscript for publication.',
    example_zh: '编辑在录用稿件发表前，会仔细审查每一条文献引用。',
    blank_sentence: 'Consumers are learning to ____ privacy policies before granting apps access to personal data.',
    scene_key: 'lab_data',
    scene_caption: '放大镜逐行聚焦关键指标，严谨核验每处细节。',
    topic: '学术与社会',
    confusable: [
      { word: 'criticize', meaning: 'v. 批评，指责', tip: 'criticize 带有负面评判色彩；scrutinize 强调中立而极细致的“审查核查”。' },
      { word: 'summarize', meaning: 'v. 总结，概括', tip: 'summarize 是宏观提炼要点，scrutinize 是微观放大镜详查。' }
    ]
  },
  {
    word: 'consensus',
    phonetic_us: '/kənˈsensəs/',
    phonetic_uk: '/kənˈsensəs/',
    pos: 'n.',
    meaning_zh: '共识，一致意见',
    cefr_tag: '六级核心',
    root_breakdown: 'con-(共同) + sens(感觉/想法，同 sense) + -us → 大家的想法达成一致 → 共识',
    mnemonic: 'con(共同) + sens(感受) → 经过讨论，大家达成共识（reach a consensus）。',
    example_en: 'There is growing consensus among educators that active recall outperforms passive rereading.',
    example_zh: '教育界正日益形成共识：主动回忆的效果优于被动重读。',
    blank_sentence: 'After three rounds of discussion, the student union reached a ____ on library opening hours.',
    scene_key: 'linked_rings',
    scene_caption: '多方圆环交汇于同一中心点，凝聚出一致共识。',
    topic: '学术与社会',
    confusable: [
      { word: 'census', meaning: 'n. 人口普查', tip: '少了前缀 con-！census 是“人口普查”，consensus 才是“共同意见/共识”。' },
      { word: 'consent', meaning: 'n./v. 同意，准许', tip: 'consent 常指个人或单方的“许可同意”，consensus 指群体的“广泛共识”。' }
    ]
  },
  {
    word: 'paradigm',
    phonetic_us: '/ˈpærədaɪm/',
    phonetic_uk: '/ˈpærədaɪm/',
    pos: 'n.',
    meaning_zh: '范式，典范，思维模式',
    cefr_tag: '六级学术',
    root_breakdown: 'para-(在旁边) + digm(展示) → 摆在旁边供对照效仿的标准模型 → 范式',
    mnemonic: '六级科技与社科阅读高级词：paradigm shift（范式转移/思维颠覆）。',
    example_en: 'Contextual micro-passages represent a new paradigm for university vocabulary training.',
    example_zh: '语境微短文代表了高校词汇训练的一种新范式。',
    blank_sentence: 'Generative tools have triggered a ____ shift in how young designers iterate on ideas.',
    scene_key: 'blueprint_cube',
    scene_caption: '规整的坐标蓝图构筑起新一代思维框架模型。',
    topic: '学术与社会',
    confusable: [
      { word: 'paradox', meaning: 'n. 悖论，自相矛盾的话', tip: 'para + dox(观点) → 看似矛盾却暗含真理的“悖论”，注意末尾是 dox 而非 digm。' },
      { word: 'diagram', meaning: 'n. 图表，示意图', tip: 'dia(穿过) + gram(写画) → 图解示意图，发音和拼写别和 paradigm 混淆。' }
    ]
  }
];
