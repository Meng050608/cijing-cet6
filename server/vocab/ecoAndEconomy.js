// 六级核心词库分册 B：环境与生态（10 词）+ 经济与管理（10 词）
export const ECO_AND_ECONOMY_WORDS = [
  // ===== 环境与生态（10 词）=====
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
    word: 'sustainable',
    phonetic_us: '/səˈsteɪnəbl/',
    phonetic_uk: '/səˈsteɪnəbl/',
    pos: 'adj.',
    meaning_zh: '可持续的，能长期维持的',
    cefr_tag: '六级高频',
    root_breakdown: 'sus-(在下面) + tain(拿住/支撑) + -able(能…的) → 能一直稳稳托住的 → 可持续的',
    mnemonic: '既满足当代需求又不透支未来资源，就是环保写作高频词 sustainable。',
    example_en: 'Building a sustainable study rhythm matters far more than cramming overnight.',
    example_zh: '建立可持续的学习节奏远比考前通宵突击重要得多。',
    blank_sentence: 'Campus dining halls adopted reusable trays as part of a ____ zero-waste campaign.',
    scene_key: 'leaf_cycle',
    scene_caption: '翠绿叶片沿柔和圆环生生不息，象征循环永续。',
    topic: '环境与生态',
    confusable: [
      { word: 'substantial', meaning: 'adj. 大量的，实质性的', tip: 'sub + stant(站立) → 扎实可观的；sustainable 含 tain(保持)，强调“长期可持续”。' },
      { word: 'attainable', meaning: 'adj. 可达到的，可实现的', tip: 'at + tain(拿到) + able → 够得着的目标。' }
    ]
  },
  {
    word: 'deplete',
    phonetic_us: '/dɪˈpliːt/',
    phonetic_uk: '/dɪˈpliːt/',
    pos: 'v.',
    meaning_zh: '耗尽，大量消耗，使枯竭',
    cefr_tag: '六级核心',
    root_breakdown: 'de-(去除/向下) + plete(填满，同 complete) → 把满的倒空 → 耗尽',
    mnemonic: 'complete 是“填满完成”，deplete 是反向“抽空耗尽”！',
    example_en: 'Excessive groundwater pumping can deplete local aquifers faster than rainfall restores them.',
    example_zh: '过度抽取地下水会使当地含水层耗竭的速度快于降雨补给。',
    blank_sentence: 'Unchecked industrial mining will eventually ____ rare mineral reserves if recycling lags behind.',
    scene_key: 'hourglass_fade',
    scene_caption: '容器中的储量沙粒持续滑落，提醒资源渐近枯竭。',
    topic: '环境与生态',
    confusable: [
      { word: 'delete', meaning: 'v. 删除', tip: '少了一个 p！delete 是删除文字，deplete 是耗尽资源或精力。' },
      { word: 'complete', meaning: 'v./adj. 完成；完整的', tip: 'com-(完全) + plete(满) 是满，de-(去掉) + plete 是空，一对绝佳反义助记词。' }
    ]
  },
  {
    word: 'contaminate',
    phonetic_us: '/kənˈtæmɪneɪt/',
    phonetic_uk: '/kənˈtæmɪneɪt/',
    pos: 'v.',
    meaning_zh: '污染，弄脏，玷污',
    cefr_tag: '六级高频',
    root_breakdown: 'con-(共同) + tamin(接触，同 tangent) + -ate → 接触到不洁之物 → 污染',
    mnemonic: '环保与食品安全高频词：化学废液渗入水源就会 contaminate（污染）河流。',
    example_en: 'Improperly discarded batteries can leak heavy metals and contaminate surrounding soil.',
    example_zh: '随意丢弃的废电池可能渗漏重金属，污染周边土壤。',
    blank_sentence: 'Strict filtration standards ensure microplastics do not ____ the municipal drinking supply.',
    scene_key: 'droplet_filter',
    scene_caption: '清澈水滴旁飘来杂质微粒，滤网迅速拦截防护。',
    topic: '环境与生态',
    confusable: [
      { word: 'contain', meaning: 'v. 包含，控制，遏制', tip: 'contain 是“容纳/控制蔓延”，contaminate 是“污染”，别只看前四个字母！' },
      { word: 'dominate', meaning: 'v. 支配，占主导地位', tip: '结尾都是 -inate，但 dom-(主人) 意为“主导支配”。' }
    ]
  },
  {
    word: 'biodiversity',
    phonetic_us: '/ˌbaɪoʊdaɪˈvɜːrsəti/',
    phonetic_uk: '/ˌbaɪəʊdaɪˈvɜːsəti/',
    pos: 'n.',
    meaning_zh: '生物多样性',
    cefr_tag: '六级高频',
    root_breakdown: 'bio-(生命/生物) + diversity(多样性) → 生命形态的多样性 → 生物多样性',
    mnemonic: 'bio(生物) + diversity(多样) → 森林里鸟兽草木共荣就是 biodiversity。',
    example_en: 'Restoring urban parks with native plants helps safeguard regional biodiversity.',
    example_zh: '用乡土植物修复城市公园，有助于保护区域生物多样性。',
    blank_sentence: 'Marine reserves play an irreplaceable role in preserving coral reef ____.',
    scene_key: 'forest_canopy',
    scene_caption: '错落树冠、飞鸟与嫩芽共生，构成丰饶生态圈。',
    topic: '环境与生态',
    confusable: [
      { word: 'adversity', meaning: 'n. 逆境，困境', tip: 'ad-(相对) + vers(转) → 逆境；diversity 是 di-(分开/不同) + vers → 多样性。' },
      { word: 'university', meaning: 'n. 大学', tip: 'uni-(合一) + versity，和 diversity（多）正好前缀一多一少。' }
    ]
  },
  {
    word: 'emission',
    phonetic_us: '/ɪˈmɪʃn/',
    phonetic_uk: '/ɪˈmɪʃn/',
    pos: 'n.',
    meaning_zh: '排放，散发（气体、热量、光线等）',
    cefr_tag: '六级高频',
    root_breakdown: 'e-(向外) + miss(送/发，同 emit) + -ion(名词后缀) → 向外送出 → 排放物',
    mnemonic: '六级翻译与阅读超高频搭配：carbon emission（碳排放）、zero-emission（零排放）。',
    example_en: 'Electrifying public transit is one of the fastest ways to cut urban carbon emissions.',
    example_zh: '公共交通电动化是降低城市碳排放最快的途径之一。',
    blank_sentence: 'New factories must install scrubbers to curb greenhouse gas ____ before opening.',
    scene_key: 'cloud_vent',
    scene_caption: '向上逸散的气流在监测刻度旁被绿色过滤网收束。',
    topic: '环境与生态',
    confusable: [
      { word: 'omission', meaning: 'n. 省略，遗漏', tip: '只差首字母！o- 开头是 omission（遗漏，来自 omit），e- 开头是 emission（排放，来自 emit）。' },
      { word: 'commission', meaning: 'n. 委员会；佣金；委托', tip: 'com-(共同) + miss → 委派共同办理的委员会或佣金。' }
    ]
  },
  {
    word: 'conserve',
    phonetic_us: '/kənˈsɜːrv/',
    phonetic_uk: '/kənˈsɜːv/',
    pos: 'v.',
    meaning_zh: '保护，节约，保存（能源、生态等）',
    cefr_tag: '六级高频',
    root_breakdown: 'con-(全部/共同) + serv(保持/看守) → 好好看守保存下来 → 节约/保护',
    mnemonic: 'con(共同) + serve(守护) → 随手关灯节水，共同 conserve energy。',
    example_en: 'Smart thermostats automatically dim hallway lights at night to conserve electricity.',
    example_zh: '智能温控系统会在夜间自动调暗走廊灯光以节约用电。',
    blank_sentence: 'Dry-region farmers use drip irrigation to ____ precious freshwater during summer.',
    scene_key: 'leaf_cycle',
    scene_caption: '绿叶环绕水滴与光源，温柔守住每一份生态能源。',
    topic: '环境与生态',
    confusable: [
      { word: 'preserve', meaning: 'v. 保护，保存（使免遭破坏或腐败）', tip: 'preserve 偏“维护原状不损坏/防腐”，conserve 偏“合理节约不浪费资源”。' },
      { word: 'reserve', meaning: 'v./n. 预订；保留；自然保护区', tip: 're-(向后) + serve → 留着以后用，如预订座位或自然保护区。' }
    ]
  },
  {
    word: 'fragile',
    phonetic_us: '/ˈfrædʒl/',
    phonetic_uk: '/ˈfrædʒaɪl/',
    pos: 'adj.',
    meaning_zh: '脆弱的，易碎的，经不起冲击的',
    cefr_tag: '六级核心',
    root_breakdown: 'frag(打破，同 fragment 碎片) + -ile(容易…的) → 一碰就碎的 → 脆弱的',
    mnemonic: '看到 frag 就想到 fragment（碎片）——高原生态和玻璃器皿都很 fragile。',
    example_en: 'Alpine meadows are remarkably fragile; even a single off-trail footprint takes years to heal.',
    example_zh: '高山草甸极其脆弱，哪怕偏离步道踩出一个脚印也需要数年才能恢复。',
    blank_sentence: 'Coral bleaching reminds travelers how ____ marine habitats are under rising ocean temperatures.',
    scene_key: 'glass_crack',
    scene_caption: '透明几何晶体边缘浮现细微裂纹，需轻柔呵护。',
    topic: '环境与生态',
    confusable: [
      { word: 'agile', meaning: 'adj. 敏捷的，灵活的', tip: '少了 fr！agile 形容动作或思维“敏捷”，fragile 形容质地或生态“脆弱”。' },
      { word: 'fertile', meaning: 'adj. 肥沃的，富饶的', tip: 'fer(产出) + tile → 土地肥沃多产，常与 fragile 共同出现在生态阅读中。' }
    ]
  },
  {
    word: 'renewable',
    phonetic_us: '/rɪˈnuːəbl/',
    phonetic_uk: '/rɪˈnjuːəbl/',
    pos: 'adj.',
    meaning_zh: '可再生的，可更新的，可续期的',
    cefr_tag: '六级高频',
    root_breakdown: 're-(再次) + new(新) + -able(可以…的) → 可以重新焕新的 → 可再生的',
    mnemonic: '风能、太阳能取之不尽，用完又能 re-new（焕新），即 renewable energy。',
    example_en: 'Coastal provinces have expanded offshore wind farms to boost renewable power generation.',
    example_zh: '沿海省份扩建了海上风电场，以提升可再生能源发电比例。',
    blank_sentence: 'Transitioning from coal to ____ energy sources is central to modern climate policy.',
    scene_key: 'wind_turbine',
    scene_caption: '修长风电叶片迎风舒展转动，化清风为洁净动能。',
    topic: '环境与生态',
    confusable: [
      { word: 'reusable', meaning: 'adj. 可重复使用的', tip: 'reusable 指杯子、环保袋等实物“可反复使用”；renewable 指能源“自然可再生”。' },
      { word: 'retrievable', meaning: 'adj. 可找回的，可检索的', tip: '来自 retrieve（取回/检索），多用于信息或丢失物品。' }
    ]
  },

  // ===== 经济与管理（10 词）=====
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
    word: 'allocate',
    phonetic_us: '/ˈæləkeɪt/',
    phonetic_uk: '/ˈæləkeɪt/',
    pos: 'v.',
    meaning_zh: '分配，划拨（预算、时间、资源等）',
    cefr_tag: '六级高频',
    root_breakdown: 'al-(去/向) + loc(地方，同 location) + -ate → 把资源放到指定位置 → 分配划拨',
    mnemonic: 'al + locate（定位）→ 把预算和时间精准“定位分配”到每一项任务。',
    example_en: 'Smart test-takers allocate at least fifteen minutes every morning to reviewing yesterday’s mistakes.',
    example_zh: '聪明的考生每天早晨都会划出至少十五分钟复习昨天的错词。',
    blank_sentence: 'The university decided to ____ extra funding to undergraduate innovation labs this year.',
    scene_key: 'pie_blocks',
    scene_caption: '资源模块被清晰切分并有序落入不同比例分区。',
    topic: '经济与管理',
    confusable: [
      { word: 'advocate', meaning: 'v./n. 提倡，拥护；倡导者', tip: 'ad + voc(声音) → 发声提倡；allocate 含 loc(位置)，指划拨分配资源。' },
      { word: 'locate', meaning: 'v. 定位，找出…的位置', tip: '去掉前缀 al- 就是 locate，指“找到所在位置”。' }
    ]
  },
  {
    word: 'fluctuate',
    phonetic_us: '/ˈflʌktʃueɪt/',
    phonetic_uk: '/ˈflʌktʃueɪt/',
    pos: 'v.',
    meaning_zh: '波动，起伏不定，涨落',
    cefr_tag: '六级高频',
    root_breakdown: 'fluctu(波浪，同 fluent 流动) + -ate(动词后缀) → 像波浪一样上下起伏 → 波动',
    mnemonic: '经济图表作文必背动词：价格、温度、汇率上下波动就用 fluctuate！',
    example_en: 'Seasonal fruit prices often fluctuate sharply after unexpected spring frosts.',
    example_zh: '遭遇突如其来的倒春寒后，应季水果价格常常剧烈波动。',
    blank_sentence: 'Although daily motivation may ____, a fixed ten-word habit keeps progress steady.',
    scene_key: 'wave_grid',
    scene_caption: '坐标网格上的曲线随潮汐起伏波动，呈现动态涨落。',
    topic: '经济与管理',
    confusable: [
      { word: 'evaluate', meaning: 'v. 评估，评价', tip: 'e + valu(价值) + ate → 衡量价值；fluctuate 含 flu(波动)。' },
      { word: 'frustrate', meaning: 'v. 使沮丧，挫败', tip: '首尾字母相似，但 frustrate 是“受挫”，fluctuate 是“起伏波动”。' }
    ]
  },
  {
    word: 'deficit',
    phonetic_us: '/ˈdefɪsɪt/',
    phonetic_uk: '/ˈdefɪsɪt/',
    pos: 'n.',
    meaning_zh: '赤字，逆差，不足额，亏空',
    cefr_tag: '六级核心',
    root_breakdown: 'de-(缺少) + fic(做，同 sufficient) + -it → 做得不够缺了一块 → 赤字/亏空',
    mnemonic: '不仅用于预算赤字（budget deficit），六级阅读也常考“睡眠不足”（sleep deficit）。',
    example_en: 'Accumulating a weekly sleep deficit weakens both reading speed and working memory.',
    example_zh: '一周累积下来的睡眠赤字会同时削弱阅读速度与工作记忆。',
    blank_sentence: 'Export growth helped narrow the country’s trade ____ during the second quarter.',
    scene_key: 'downward_trend',
    scene_caption: '指标跌破零轴基准线，露出醒目的赤字缺口。',
    topic: '经济与管理',
    confusable: [
      { word: 'defect', meaning: 'n. 缺陷，瑕疵', tip: 'defect 指产品或性格的“毛病缺陷”，deficit 指数量或账面上的“赤字缺口”。' },
      { word: 'default', meaning: 'n./v. 默认；违约', tip: '经济语境中 default 指“拖欠违约”，软件语境中指“默认设置”。' }
    ]
  },
  {
    word: 'lucrative',
    phonetic_us: '/ˈluːkrətɪv/',
    phonetic_uk: '/ˈluːkrətɪv/',
    pos: 'adj.',
    meaning_zh: '获利丰厚的，赚钱的，有利可图的',
    cefr_tag: '六级高频',
    root_breakdown: 'lucr(利润/获利) + -ative(…的) → 能带来丰厚利润的 → 赚钱的',
    mnemonic: '六级商业文章常客：a lucrative market（利润丰厚的市场）。',
    example_en: 'Green energy maintenance has grown into a lucrative career path for engineering graduates.',
    example_zh: '绿色能源运维已成长为工科毕业生回报丰厚的职业方向。',
    blank_sentence: 'Early entrants captured a ____ share of the portable battery market before rivals arrived.',
    scene_key: 'coin_sprout',
    scene_caption: '温润金芽从圆币基座破土抽枝，象征丰厚回报。',
    topic: '经济与管理',
    confusable: [
      { word: 'luxury', meaning: 'n. 奢侈品，奢华', tip: 'luxury 强调昂贵享乐的“奢侈”，lucrative 强调生意“盈利丰厚”。' },
      { word: 'ludicrous', meaning: 'adj. 荒谬可笑的', tip: '前两个字母同为 lu-，但 ludicrous 来自 lud(玩闹)，意为“滑稽荒唐”。' }
    ]
  },
  {
    word: 'monopoly',
    phonetic_us: '/məˈnɑːpəli/',
    phonetic_uk: '/məˈnɒpəli/',
    pos: 'n.',
    meaning_zh: '垄断，独占，专卖权',
    cefr_tag: '六级核心',
    root_breakdown: 'mono-(单一) + poly(卖) → 只有一家在卖 → 垄断',
    mnemonic: 'mono 表示“一”，一家独大通吃市场（也正是经典桌游“大富翁”英文名）。',
    example_en: 'Regulators intervened to prevent a single tech giant from forming a monopoly over cloud storage.',
    example_zh: '监管机构介入，防止单一科技巨头在云存储领域形成垄断。',
    blank_sentence: 'Open-source ecosystems challenge the ____ of proprietary software in academic labs.',
    scene_key: 'single_tower',
    scene_caption: '一座独大高塔占据中心视野，周边小块难以并立。',
    topic: '经济与管理',
    confusable: [
      { word: 'monotonous', meaning: 'adj. 单调乏味的', tip: 'mono-(单一) + ton(音调) → 只有一个音调所以“单调乏味”。' },
      { word: 'policy', meaning: 'n. 政策，方针', tip: '注意 poly(卖/多) 与 policy(政策) 拼写差异。' }
    ]
  },
  {
    word: 'recession',
    phonetic_us: '/rɪˈseʃn/',
    phonetic_uk: '/rɪˈseʃn/',
    pos: 'n.',
    meaning_zh: '经济衰退，不景气，后退',
    cefr_tag: '六级高频',
    root_breakdown: 're-(向后) + cess(走，同 proceed) + -ion → 经济活动向后退缩 → 衰退',
    mnemonic: 're(往回) + cess(走) → 经济像退潮一样往回缩，即 economic recession。',
    example_en: 'During an economic recession, households usually cut discretionary travel and luxury spending.',
    example_zh: '在经济衰退期间，家庭通常会削减非必需旅行和奢侈品开支。',
    blank_sentence: 'Small bookstores survived the ____ by hosting community reading clubs and coffee corners.',
    scene_key: 'tide_retreat',
    scene_caption: '原本丰沛的浪潮缓缓后退，露出低平的岸线刻度。',
    topic: '经济与管理',
    confusable: [
      { word: 'session', meaning: 'n. 一段时间，会议，学习场次', tip: '去掉前缀 re- 就是 session，指一场会议或一次专注学习。' },
      { word: 'succession', meaning: 'n. 连续，继承', tip: 'suc-(在后紧跟) + cess → 接连不断或王位/职位继承。' }
    ]
  },
  {
    word: 'subsidy',
    phonetic_us: '/ˈsʌbsədi/',
    phonetic_uk: '/ˈsʌbsədi/',
    pos: 'n.',
    meaning_zh: '补贴，津贴，财政补助金',
    cefr_tag: '六级核心',
    root_breakdown: 'sub-(在下面) + sid(坐/支撑，同 reside) + -y → 在背后托底支持的资金 → 补贴',
    mnemonic: '政府在背后托底（sub-sid）发钱支持新能源或农业，就是 subsidy。',
    example_en: 'Purchase subsidies encouraged many young families to consider electric commuters.',
    example_zh: '购车补贴鼓励了许多年轻家庭考虑电动通勤车。',
    blank_sentence: 'Rural clinics receive an annual government ____ to keep basic medicine affordable.',
    scene_key: 'bridge_path',
    scene_caption: '稳固托举的桥梁横跨资金缺口，助力项目落地前行。',
    topic: '经济与管理',
    confusable: [
      { word: 'subsidiary', meaning: 'n./adj. 子公司；附属的', tip: '同源词，加了 -iary 后指“附属机构/子公司”，subsidy 指“补贴金”。' },
      { word: 'subside', meaning: 'v. 平息，消退，下沉', tip: '动词，指洪水、风浪或怒火慢慢平息退去。' }
    ]
  },
  {
    word: 'tariff',
    phonetic_us: '/ˈtærɪf/',
    phonetic_uk: '/ˈtærɪf/',
    pos: 'n.',
    meaning_zh: '关税；收费价目表',
    cefr_tag: '六级高频',
    root_breakdown: '源自阿拉伯语 ta‘rif（通告/清单）→ 进出口港口通告的征税清单 → 关税',
    mnemonic: '国际贸易六级阅读超高频词：impose/lower tariffs（征收/降低关税）。',
    example_en: 'Lowering tariffs on educational hardware helped schools upgrade laboratory instruments.',
    example_zh: '降低教育硬件关税帮助学校升级了实验室仪器设备。',
    blank_sentence: 'Economists debated whether a higher import ____ would protect domestic steelmakers.',
    scene_key: 'port_gate',
    scene_caption: '港口关口立起计费闸门，过境货箱依次核算通行。',
    topic: '经济与管理',
    confusable: [
      { word: 'traffic', meaning: 'n. 交通，流量', tip: '长得有点像！traffic 有两个 f 和 c（交通），tariff 只有一个 r 两个 f（关税）。' },
      { word: 'terrific', meaning: 'adj. 极好的，了不起的', tip: 'terrific 是形容词“棒极了”，拼写和含义都与 tariff 完全不同。' }
    ]
  },
  {
    word: 'prosperity',
    phonetic_us: '/prɑːˈsperəti/',
    phonetic_uk: '/prɒˈsperəti/',
    pos: 'n.',
    meaning_zh: '繁荣，兴旺，昌盛',
    cefr_tag: '六级高频',
    root_breakdown: 'pro-(向前) + sper(希望，同 despair 绝望) + -ity(名词后缀) → 朝着希望欣欣向荣 → 繁荣',
    mnemonic: '六级翻译常考词：“共同繁荣”（common prosperity）、“经济兴旺”（economic prosperity）。',
    example_en: 'Long-term economic prosperity depends heavily on investment in education and basic science.',
    example_zh: '长期的经济繁荣在很大程度上取决于对教育和基础科学的投入。',
    blank_sentence: 'High-speed rail links brought fresh tourism and lasting ____ to remote mountain towns.',
    scene_key: 'coin_sprout',
    scene_caption: '欣欣向荣的枝叶伴随暖阳舒展，映照丰收景象。',
    topic: '经济与管理',
    confusable: [
      { word: 'property', meaning: 'n. 财产，房产，特性', tip: '只差中间一个 s！property 是“财产/属性”，prosperity 是“繁荣昌盛”，极易拼错！' },
      { word: 'priority', meaning: 'n. 优先事项，优先权', tip: '来自 prior（在先的），意为“重中之重/优先级”。' }
    ]
  }
];
