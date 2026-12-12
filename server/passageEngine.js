// 六级微短文双引擎生成器：
// 1. builtin（默认免 Key 内置引擎）：基于 60 词原创学术子句库与主题篇章框架，毫秒级编织连贯的六级阅读微短文与精准中译
// 2. custom_llm（可选标准大模型兼容接口）：通过本地配置的兼容接口地址与密钥实时定制主题短文

export const PASSAGE_THEMES = [
  { key: 'auto', label: '自动匹配六级主题' },
  { key: '校园与学术成长', label: '校园与学术成长' },
  { key: '科技与理性创新', label: '科技与理性创新' },
  { key: '生态与可持续发展', label: '生态与可持续发展' },
  { key: '经济与社会治理', label: '经济与社会治理' },
];

const THEME_FRAMES = {
  校园与学术成长: {
    introEn:
      'In contemporary higher education, cultivating independent thinking requires more than memorizing isolated facts before final exams.',
    introZh:
      '在当代高等教育中，培养独立思考能力绝非期末考前死记硬背孤立知识点所能企及。',
    outroEn:
      'Taken together, these campus practices show how purposeful habits transform short-term study pressure into lasting intellectual growth.',
    outroZh:
      '归根结底，这些校园实践表明：有目标的学习习惯能够将短期备考压力转化为持久的智识成长。',
  },
  科技与理性创新: {
    introEn:
      'As digital tools reshape everyday problem solving, universities and engineers are rethinking how technology serves human judgment.',
    introZh:
      '随着数字化工具重塑日常问题解决方式，高校与工程界正在重新审视技术应当如何服务于人的判断。',
    outroEn:
      'Ultimately, responsible innovation succeeds only when technical speed is balanced with clear evidence and human oversight.',
    outroZh:
      '归根结底，唯有在技术迭代速度与确凿证据、人类监督之间取得平衡，负责任的创新才能真正行稳致远。',
  },
  生态与可持续发展: {
    introEn:
      'Across rapidly growing cities and coastal regions, balancing modern lifestyles with ecological limits has become a defining challenge of our era.',
    introZh:
      '在快速扩张的城市与沿海地区，如何在现代生活方式与生态承载边界之间取得平衡，已成为当今时代的标志性课题。',
    outroEn:
      'In the long run, protecting shared natural foundations demands steady cooperation across campuses, industries, and local communities.',
    outroZh:
      '从长远来看，守护人类共同的自然根基，需要高校、产业界与地方社区之间持之以恒的协同行动。',
  },
  经济与社会治理: {
    introEn:
      'When global markets shift at an accelerated pace, policymakers and young professionals alike must look beyond short-term headlines.',
    introZh:
      '当全球市场以更快节奏演进时，政策制定者与青年从业者都必须跳出短期表象去审视深层趋势。',
    outroEn:
      'Viewed from this broader perspective, sound governance and lifelong learning remain the surest foundations for shared development.',
    outroZh:
      '站在更宏阔的视角审视，稳健的社会治理与终身学习依然是迈向共同发展最坚实的基石。',
  },
};

// 60 个六级核心词对应的原创学术论述独立子句（确保每个单词词形精准命中、及物/不及物语法与语篇衔接零瑕疵）
const WORD_CLAUSES = {
  // 心理与生活
  alleviate: {
    en: 'well-structured study routines help alleviate cognitive overload during intensive exam weeks',
    zh: '结构清晰的作息安排有助于缓解高强度备考周里的认知超载',
  },
  resilient: {
    en: 'learners become far more resilient when they encounter unfamiliar concepts across authentic reading contexts',
    zh: '当学习者在真实阅读语境中反复接触陌生概念时，其记忆与心理都会变得更具韧性',
  },
  empathy: {
    en: 'thoughtful design begins with genuine empathy for everyday users rather than superficial visual tricks',
    zh: '用心的设计始于对日常使用者的真诚共情，而非浮于表面的视觉噱头',
  },
  complacent: {
    en: 'neither educators nor developers can afford to grow complacent after early signs of progress',
    zh: '无论是教育者还是开发者，都不能在取得初步进展后便沾沾自喜、掉以轻心',
  },
  fatigue: {
    en: 'cluttered interfaces packed with constant distractions inevitably accelerate mental fatigue',
    zh: '堆满频繁干扰项的杂乱界面不可避免地会加剧大脑疲劳',
  },
  impulsive: {
    en: 'pausing to reflect on long-term priorities prevents students from making impulsive choices under stress',
    zh: '停下来审视长期优先级，能够防止学生在压力之下做出冲动决定',
  },
  nostalgia: {
    en: 'quiet library afternoons often awaken a warm sense of nostalgia for focused reading without pop-up noise',
    zh: '静谧的图书馆午后常常唤起人们对无弹窗干扰、纯粹沉浸阅读的温润怀旧感',
  },
  procrastinate: {
    en: 'people tend to procrastinate when a large task lacks concrete daily milestones',
    zh: '当一项庞大任务缺乏具体的每日里程碑时，人们往往容易一拖再拖',
  },
  stigma: {
    en: 'treating mistakes as diagnostic feedback removes the unnecessary stigma around temporary setbacks',
    zh: '把错误视为诊断性反馈，能够消解围绕暂时受挫的不必要负面标签',
  },
  tranquil: {
    en: 'a tranquil workspace allows readers to connect subtle arguments across long academic paragraphs',
    zh: '宁静专注的学习空间能让读者串联起学术长段落间微妙的论证脉络',
  },

  // 校园与规划
  feasible: {
    en: 'breaking an ambitious goal into ten-minute daily sessions makes sustained improvement highly feasible',
    zh: '将宏大目标拆解为每天十分钟的微练习，能让持续进步变得高度可行',
  },
  pragmatic: {
    en: 'faculty mentors encourage a pragmatic mindset that tests ideas against real learner pain points',
    zh: '指导教师鼓励秉持务实心态，用真实学习痛点去检验方案成色',
  },
  curriculum: {
    en: 'an updated university curriculum increasingly integrates data literacy with critical reading seminars',
    zh: '焕新升级的高校课程体系正日益将数据素养与批判性阅读研讨结合起来',
  },
  dissertation: {
    en: 'completing a senior dissertation trains undergraduates to synthesize scattered findings into a coherent thesis',
    zh: '完成本科毕业论文能够训练学生将零散发现整合为逻辑严密的学术论点',
  },
  eligible: {
    en: 'students who complete foundational lab modules become eligible for cross-disciplinary research grants',
    zh: '完成基础实验模块的学生将获得申请跨学科科研资助的资格',
  },
  proficiency: {
    en: 'true reading proficiency emerges when vocabulary is recalled actively without relying on picture hints',
    zh: '当词汇无需依赖图片提示就能被主动提取时，真正的阅读精通度便开始显现',
  },
  rigorous: {
    en: 'every promising idea still requires rigorous verification under realistic constraints',
    zh: '每一个颇具前景的构想仍需在真实约束条件下接受严谨验证',
  },
  tuition: {
    en: 'public scholarships and open digital textbooks help ease the pressure of annual tuition for families',
    zh: '公共奖学金与开放数字教材有助于减轻家庭每年的学费负担',
  },
  versatile: {
    en: 'graduating seniors who cultivate versatile analytical skills adapt smoothly to evolving career roles',
    zh: '培养出复合型多面分析能力的应届毕业生，能够从容适应不断演进的职业角色',
  },
  perseverance: {
    en: 'quiet perseverance over weeks consistently outperforms frantic cramming on the eve of a test',
    zh: '数周如一日的沉静毅力，总是胜过考前前夜的仓促突击',
  },

  // 科技与创新
  compatible: {
    en: 'lightweight web tools remain compatible with both desktop monitors and small mobile screens',
    zh: '轻量级网页工具能够同时兼容桌面显示器与小尺寸手机屏幕',
  },
  inevitable: {
    en: 'occasional forgetting is an inevitable stage of memory consolidation rather than a sign of failure',
    zh: '偶尔遗忘是记忆巩固过程中不可避免的阶段，而非失败的信号',
  },
  ubiquitous: {
    en: 'mobile connectivity has become ubiquitous across lecture halls, dormitories, and commuter trains',
    zh: '移动网络连接在阶梯教室、宿舍与通勤列车上已变得无处不在',
  },
  algorithm: {
    en: 'a transparent spaced-repetition algorithm schedules each review right before memory begins to fade',
    zh: '透明的间隔重复算法会在记忆即将消退前精准安排每一次复习',
  },
  autonomous: {
    en: 'modern software empowers autonomous learners to pace their own practice without constant supervision',
    zh: '现代软件赋予自主学习者在无需时刻督促的情况下把控自身练习节奏的能力',
  },
  obsolete: {
    en: 'passive rote copying is rapidly becoming obsolete as contextual practice proves far more effective',
    zh: '随着语境化实战被证实高效得多，被动机械抄写正迅速过时淘汰',
  },
  prototype: {
    en: 'building a working prototype early reveals practical usability flaws that slides alone never expose',
    zh: '尽早做出可运行的原型样机，能暴露出纯演示文稿永远无法发现的实用性缺陷',
  },
  simulate: {
    en: 'image-free cloze drills closely simulate the cognitive demands of authentic standardized reading sections',
    zh: '脱图语境填空能够高度模拟标准化考试真实阅读部分的认知要求',
  },
  breakthrough: {
    en: 'even a modest methodological breakthrough can unlock clearer comprehension for thousands of readers',
    zh: '即便是一次方法论上的温和突破，也能为成千上万名读者打开更清晰的阅读理解之门',
  },
  deploy: {
    en: 'research teams carefully deploy local pilot tools before scaling them across wider campus communities',
    zh: '研发团队会在向更广泛校园社群推广之前，审慎部署本地试点工具',
  },

  // 学术与社会
  ambiguous: {
    en: 'clear contextual examples resolve ambiguous word meanings that dictionary glosses often leave vague',
    zh: '清晰的语境例句能够厘清词典简短释义往往语焉不详的模棱两可词义',
  },
  empirical: {
    en: 'cognitive scientists rely on empirical classroom data to evaluate which study strategies truly last',
    zh: '认知科学家依托课堂实证数据来评估哪些学习策略真正持久有效',
  },
  controversy: {
    en: 'the rapid spread of automated writing assistants has sparked constructive controversy regarding academic integrity',
    zh: '自动化写作辅助工具的迅速普及，围绕学术诚信引发了富有建设性的公开讨论与争议',
  },
  correlate: {
    en: 'regular self-testing habits strongly correlate with higher comprehension scores in longitudinal studies',
    zh: '在追踪研究中，规律的自测习惯与更高的阅读理解得分高度相关',
  },
  hypothesis: {
    en: 'each controlled trial begins with a falsifiable hypothesis rather than an unexamined assumption',
    zh: '每一项对照试验都始于可证伪的科学假设，而非未经审视的主观臆断',
  },
  plausible: {
    en: 'critical readers learn to question claims that sound plausible on the surface yet lack supporting data',
    zh: '批判性读者懂得审视那些表面看似合理、实则缺乏数据支撑的论断',
  },
  prevalent: {
    en: 'shallow picture-dependency remains prevalent whenever learners memorize cards without reading full sentences',
    zh: '每当学习者只背卡片而不读完整句子时，浅层的图形依赖现象便依然普遍存在',
  },
  scrutinize: {
    en: 'independent reviewers scrutinize both methodology and sample quality before endorsing a report',
    zh: '独立审稿人在认可一份研究报告之前，会仔细审查其研究方法与样本质量',
  },
  consensus: {
    en: 'educators have reached a broad consensus that active retrieval strengthens neural pathways far better than rereading',
    zh: '教育界已达成广泛共识：主动提取对神经通路的强化效果远胜于反复重读',
  },
  paradigm: {
    en: 'combining visual memory hooks with image-free testing establishes a balanced paradigm for language mastery',
    zh: '将视觉助记锚点与脱图实战检验相结合，为语言掌握确立了一种均衡的新范式',
  },

  // 环境与生态
  deteriorate: {
    en: 'without timely maintenance, both fragile habitats and unreviewed vocabulary skills gradually deteriorate',
    zh: '若缺乏及时维护，脆弱的生态栖息地与久不复习的词汇技能都会逐渐退化恶化',
  },
  mitigate: {
    en: 'proactive planning and early warnings can significantly mitigate the impact of extreme seasonal weather',
    zh: '前瞻规划与早期预警能够显著减轻极端季节性天气带来的冲击',
  },
  sustainable: {
    en: 'a sustainable routine respects human energy limits while delivering steady progress week after week',
    zh: '可持续的实践节奏在尊重人的精力边界的同时，能够周复一周地带来稳健进步',
  },
  deplete: {
    en: 'unchecked industrial extraction can quickly deplete regional groundwater and rare mineral reserves',
    zh: '无节制的工业开采会迅速耗尽区域地下水与稀有矿产储备',
  },
  contaminate: {
    en: 'strict filtration standards prevent industrial runoff from continuing to contaminate nearby river basins',
    zh: '严格的过滤标准防止了工业径流继续污染周边河流水系',
  },
  biodiversity: {
    en: 'restoring urban wetlands protects local biodiversity while offering citizens greener public spaces',
    zh: '修复城市湿地在守护本土生物多样性的同时，也为市民提供了更葱郁的公共空间',
  },
  emission: {
    en: 'upgrading campus heating networks cuts annual carbon emission levels without sacrificing winter comfort',
    zh: '升级校园供暖管网在不牺牲冬季舒适度的前提下降低了年度碳排放水平',
  },
  conserve: {
    en: 'smart sensor networks help public buildings conserve electricity and freshwater throughout peak seasons',
    zh: '智能传感网络帮助公共建筑在用电用水高峰季有效节约电力与淡水',
  },
  fragile: {
    en: 'alpine meadows and coral reefs remain fragile ecosystems that recover slowly once disturbed',
    zh: '高山草甸与珊瑚礁依然是脆弱的生态系统，一旦遭受扰动便恢复缓慢',
  },
  renewable: {
    en: 'expanding solar and wind capacity makes renewable energy an increasingly reliable pillar of regional grids',
    zh: '扩大太阳能与风能装机容量，使可再生能源日益成为区域电网的可靠支柱',
  },

  // 经济与管理
  incentive: {
    en: 'visible progress milestones provide a clear intrinsic incentive for learners to complete daily reviews',
    zh: '清晰可见的进度里程碑为学习者完成每日复习提供了明确的内在激励',
  },
  allocate: {
    en: 'effective planners allocate extra review time to error-prone concepts instead of repeating easy items',
    zh: '高效的规划者会将额外复习时间分配给易错概念，而非重复早已烂熟的内容',
  },
  fluctuate: {
    en: 'even when daily schedules fluctuate during busy midterms, brief focused sessions preserve momentum',
    zh: '即便日常作息在繁忙的期中周有所波动，简短专注的练习依然能延续学习势头',
  },
  deficit: {
    en: 'ignoring foundational review creates an attention deficit that compounds across subsequent chapters',
    zh: '忽视基础复习会造成注意力与理解上的赤字缺口，并在后续章节中不断叠加',
  },
  lucrative: {
    en: 'emerging green-technology services are opening lucrative career paths for interdisciplinary graduates',
    zh: '新兴绿色技术服务正在为跨学科毕业生开辟回报丰厚的职业路径',
  },
  monopoly: {
    en: 'open educational resources challenge the old monopoly over high-quality academic training materials',
    zh: '开放教育资源打破了以往对高质量学术训练资料的单一垄断',
  },
  recession: {
    en: 'during an economic recession, communities and small businesses rely heavily on adaptable skills and mutual trust',
    zh: '在经济衰退时期，社区与小型企业高度依赖灵活应变的能力与彼此信任',
  },
  subsidy: {
    en: 'targeted public subsidy programs help rural clinics and green startups cross early financial hurdles',
    zh: '精准的公共补贴计划帮助乡村诊所与绿色初创团队跨过早期资金门槛',
  },
  tariff: {
    en: 'adjusting import tariff rates on scientific instruments directly affects university laboratory budgets',
    zh: '调整科研仪器的进口关税税率，会直接影响高校实验室的采购预算',
  },
  prosperity: {
    en: 'long-term regional prosperity rests on continuous investment in public education, ecological health, and open inquiry',
    zh: '区域的长期繁荣昌盛，植根于对公共教育、生态健康与开放探索的持续投入',
  },
};

const CONNECTORS = [
  { en: 'Specifically, ', zh: '具体而言，' },
  { en: 'Meanwhile, ', zh: '与此同时，' },
  { en: 'In practice, ', zh: '在实践中，' },
  { en: 'Moreover, ', zh: '此外，' },
  { en: 'At the same time, ', zh: '与此同时，' },
  { en: 'From a broader perspective, ', zh: '从更广阔的视角来看，' },
  { en: 'Consequently, ', zh: '因此，' },
  { en: 'Notably, ', zh: '值得注意的是，' },
];

function inferThemeFromWords(words, requestedTheme) {
  if (requestedTheme && requestedTheme !== 'auto' && THEME_FRAMES[requestedTheme]) {
    return requestedTheme;
  }

  const bucketCounts = {
    校园与学术成长: 0,
    科技与理性创新: 0,
    生态与可持续发展: 0,
    经济与社会治理: 0,
  };

  for (const w of words) {
    if (w.topic === '校园与规划' || w.topic === '心理与生活') {
      bucketCounts['校园与学术成长'] += 1;
    } else if (w.topic === '科技与创新' || w.topic === '学术与社会') {
      bucketCounts['科技与理性创新'] += 1;
    } else if (w.topic === '环境与生态') {
      bucketCounts['生态与可持续发展'] += 1;
    } else if (w.topic === '经济与管理') {
      bucketCounts['经济与社会治理'] += 1;
    }
  }

  let bestTheme = '校园与学术成长';
  let bestScore = -1;
  for (const [theme, count] of Object.entries(bucketCounts)) {
    if (count > bestScore) {
      bestScore = count;
      bestTheme = theme;
    }
  }
  return bestTheme;
}

function capitalizeFirst(text) {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * 内置免 Key 六级微短文编织引擎
 */
export function buildBuiltinPassage(words, requestedTheme = 'auto') {
  const resolvedTheme = inferThemeFromWords(words, requestedTheme);
  const frame = THEME_FRAMES[resolvedTheme] || THEME_FRAMES['校园与学术成长'];

  const clauses = words.map((item) => {
    const key = String(item.word || '').toLowerCase();
    if (WORD_CLAUSES[key]) {
      return WORD_CLAUSES[key];
    }
    // 兜底：若未来扩展新词，自动复用词条自带例句
    const fallbackEn = String(item.example_en || item.exampleEn || '').replace(/[.!?]+$/, '');
    const fallbackZh = String(item.example_zh || item.exampleZh || '').replace(/[。！？]+$/, '');
    return {
      en: fallbackEn ? fallbackEn.charAt(0).toLowerCase() + fallbackEn.slice(1) : `learners apply ${item.word} in academic reading`,
      zh: fallbackZh || `学习者在学术阅读中运用「${item.word}」`,
    };
  });

  const bodyEnSentences = [];
  const bodyZhSentences = [];

  // 将目标词子句按双句并列与单句推进交替编织，形成地道六级议论文节奏
  let idx = 0;
  let step = 0;
  while (idx < clauses.length) {
    const conn = CONNECTORS[step % CONNECTORS.length];
    if (idx + 1 < clauses.length && step % 2 === 0) {
      const c1 = clauses[idx];
      const c2 = clauses[idx + 1];
      bodyEnSentences.push(`${conn.en}${c1.en}, while ${c2.en}.`);
      bodyZhSentences.push(`${conn.zh}${c1.zh}；而${c2.zh}。`);
      idx += 2;
    } else {
      const c1 = clauses[idx];
      const normalizedEn = c1.en.replace(/^[A-Z](?=[a-z])/, (m) => m.toLowerCase());
      bodyEnSentences.push(`${conn.en}${normalizedEn}.`);
      bodyZhSentences.push(`${conn.zh}${c1.zh}。`);
      idx += 1;
    }
    step += 1;
  }

  const mid = Math.ceil(bodyEnSentences.length / 2);
  const para1En = [frame.introEn, ...bodyEnSentences.slice(0, mid)].join(' ');
  const para2En = [...bodyEnSentences.slice(mid), frame.outroEn].join(' ');

  const para1Zh = [frame.introZh, ...bodyZhSentences.slice(0, mid)].join('');
  const para2Zh = [...bodyZhSentences.slice(mid), frame.outroZh].join('');

  return {
    topic: resolvedTheme,
    passageEn: `${para1En}\n\n${para2En}`,
    passageZh: `${para1Zh}\n\n${para2Zh}`,
    aiSource: 'builtin',
  };
}

function normalizeCompletionsEndpoint(baseUrl) {
  const trimmed = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed.endsWith('/chat/completions')) return trimmed;
  return `${trimmed}/chat/completions`;
}

function parseJsonFromModelContent(rawContent) {
  const text = String(rawContent || '').trim();
  const stripped = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(stripped);
  } catch {
    const start = stripped.indexOf('{');
    const end = stripped.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(stripped.slice(start, end + 1));
    }
    throw new Error('模型返回内容未能解析为有效 JSON');
  }
}

/**
 * 可选标准大模型兼容接口串词生成器
 */
export async function callCustomLlmPassage({ words, requestedTheme, settings }) {
  const endpoint = normalizeCompletionsEndpoint(settings?.llm_base_url);
  const model = String(settings?.llm_model || '').trim();
  const apiKey = String(settings?.llm_api_key || '').trim();

  if (!endpoint || !model || !apiKey) {
    const err = new Error(
      '尚未完成标准大模型兼容接口配置（需填写接口地址、模型名称与密钥），请先配置或切换回内置免 Key 引擎'
    );
    err.code = 'LLM_CONFIG_INCOMPLETE';
    err.status = 400;
    throw err;
  }

  const resolvedTheme =
    requestedTheme && requestedTheme !== 'auto'
      ? requestedTheme
      : inferThemeFromWords(words, 'auto');

  const wordSpec = words
    .map((w) => `${w.word} (${w.pos} ${w.meaning_zh || w.meaningZh})`)
    .join('; ');

  const systemPrompt =
    '你是一位大学英语六级（CET-6）阅读命题与教学专家。请将给定英语单词自然融入一篇两段式六级阅读风格英文微短文（120-170 词），并附上准确流畅的中文分段译文。必须确保每个目标单词都在英文正文中出现。仅输出严格 JSON：{"passageEn":"第一段...\\n\\n第二段...","passageZh":"第一段译文...\\n\\n第二段译文..."}。';

  const userPrompt = `短文主题：${resolvedTheme}\n必须包含的六级核心词：${wordSpec}`;

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.5,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(18000),
    });
  } catch (networkErr) {
    const err = new Error(
      `连接自定义大模型兼容接口超时或失败（${networkErr.message || '网络异常'}），可切换为内置免 Key 引擎继续使用`
    );
    err.code = 'LLM_REQUEST_FAILED';
    err.status = 502;
    throw err;
  }

  if (!response.ok) {
    const err = new Error(
      `自定义大模型兼容接口返回 HTTP ${response.status}，请检查接口地址、模型名或密钥是否正确`
    );
    err.code = 'LLM_HTTP_ERROR';
    err.status = 502;
    throw err;
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  if (!content) {
    const err = new Error('自定义大模型兼容接口未返回有效文本内容');
    err.code = 'LLM_EMPTY_RESPONSE';
    err.status = 502;
    throw err;
  }

  const parsed = parseJsonFromModelContent(content);
  const passageEn = String(parsed?.passageEn || '').trim();
  const passageZh = String(parsed?.passageZh || '').trim();
  if (!passageEn || !passageZh) {
    const err = new Error('自定义大模型返回字段不完整，缺少英文正文或中文译文');
    err.code = 'LLM_INVALID_JSON';
    err.status = 502;
    throw err;
  }

  return {
    topic: resolvedTheme,
    passageEn,
    passageZh,
    aiSource: 'llm',
  };
}

export async function generateMicroPassage({ words, theme = 'auto', engine, settings }) {
  const targetEngine = engine || settings?.ai_mode || 'builtin';
  if (targetEngine === 'custom_llm') {
    return callCustomLlmPassage({ words, requestedTheme: theme, settings });
  }
  return buildBuiltinPassage(words, theme);
}
