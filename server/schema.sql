-- 词境 CET-6 本地 SQLite 数据库表结构定义
-- 遵循赛道三合规规范：仅存本地学习数据，不涉及真实账号体系与支付信息

-- 1. 六级核心词库表：存储自编六级核心词汇、词根助记、例句、脱图题干与情景插画标识
CREATE TABLE IF NOT EXISTS words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,              -- 单词主键 ID
  word TEXT NOT NULL UNIQUE,                         -- 英文单词（唯一）
  phonetic_us TEXT NOT NULL,                         -- 美式音标
  phonetic_uk TEXT NOT NULL,                         -- 英式音标
  pos TEXT NOT NULL,                                 -- 词性缩写（v. / n. / adj. 等）
  meaning_zh TEXT NOT NULL,                          -- 中文核心释义
  cefr_tag TEXT NOT NULL DEFAULT '六级高频',          -- 考频标签（六级核心 / 六级高频 / 熟词僻义）
  root_breakdown TEXT NOT NULL,                      -- 词根词缀拆解说明
  mnemonic TEXT NOT NULL,                            -- 趣味助记口诀
  example_en TEXT NOT NULL,                          -- 六级风格英文例句
  example_zh TEXT NOT NULL,                          -- 例句中文译文
  blank_sentence TEXT NOT NULL,                      -- 脱图实战填空题干（用 ____ 表示待填词）
  scene_key TEXT NOT NULL,                           -- 原创 SVG 情景插画主题标识
  scene_caption TEXT NOT NULL,                       -- 情景画面一句话说明
  confusable_json TEXT NOT NULL DEFAULT '[]',        -- 易混词对比数组 JSON（word / meaning / tip）
  topic TEXT NOT NULL DEFAULT '学术与社会',           -- 所属六级常考话题（科技/校园/社会/环保/经济/心理）
  is_core INTEGER NOT NULL DEFAULT 0,                -- 是否为高频精讲核心包词条（1=60词高频精讲核心包, 0=完整大纲词条/自选词）
  is_custom INTEGER NOT NULL DEFAULT 0,              -- 是否为用户查词后主动扩充入计划的超纲/自定义词（0=词库内置, 1=自选扩充）
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')) -- 入库时间
);

-- 2. 单词记忆进度表：记录每个单词的熟练度、错误次数与遗忘曲线复习计划
CREATE TABLE IF NOT EXISTS word_progress (
  word_id INTEGER PRIMARY KEY REFERENCES words(id) ON DELETE CASCADE, -- 关联 words.id
  status TEXT NOT NULL DEFAULT 'new',                -- 状态：new(未学) / learning(学习中) / fuzzy(模糊) / mastered(已掌握)
  familiarity INTEGER NOT NULL DEFAULT 0,            -- 熟练度分值（0-100）
  review_count INTEGER NOT NULL DEFAULT 0,           -- 累计学习/复习次数
  mistake_count INTEGER NOT NULL DEFAULT 0,          -- 累计答错或标记“忘记/模糊”次数
  interval_days REAL NOT NULL DEFAULT 0,             -- 当前间隔重复天数
  ease_factor REAL NOT NULL DEFAULT 2.5,             -- SM-2 遗忘曲线难度系数
  last_reviewed_at TEXT,                             -- 最近一次学习/复习时间
  next_review_at TEXT,                               -- 下次建议复习时间
  pinned_at TEXT                                     -- 用户主动查词“加入/插队今日学习计划”的时间戳（优先排入队列首位）
);

-- 3. 脱图实战与 AI 串词记录表：沉淀每次脱图测验得分与生成的六级微短文
CREATE TABLE IF NOT EXISTS study_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,              -- 记录主键 ID
  session_type TEXT NOT NULL,                        -- 类型：quiz(脱图填空) / passage(AI串词短文) / mistake_retry(错词重练)
  word_ids_json TEXT NOT NULL,                       -- 本次涉及单词 ID 数组 JSON
  topic TEXT NOT NULL DEFAULT '六级阅读',             -- 短文主题标签
  passage_en TEXT,                                   -- 生成的英文微短文
  passage_zh TEXT,                                   -- 对应中文译文
  score INTEGER NOT NULL DEFAULT 0,                  -- 答对题数
  total INTEGER NOT NULL DEFAULT 0,                  -- 总题数
  ai_source TEXT NOT NULL DEFAULT 'builtin',         -- 引擎来源：builtin(内置免Key引擎) / llm(外部大模型) / mcp(智能体调用)
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')) -- 创建时间
);

-- 4. 本地学习偏好配置表：单例表（id 固定为 1），保存每日目标、发音与可选 AI 接口设置
CREATE TABLE IF NOT EXISTS app_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),             -- 固定为 1 的单例配置行
  learner_name TEXT NOT NULL DEFAULT '六级备考同学',  -- 本地展示称呼（非账号体系）
  daily_goal INTEGER NOT NULL DEFAULT 10,            -- 每日背词目标数
  accent TEXT NOT NULL DEFAULT 'us',                 -- 发音偏好：us(美音) / uk(英音)
  word_book TEXT NOT NULL DEFAULT 'full',            -- 当前词书：full(完整六级大纲) / core(高频精讲60词)
  ai_mode TEXT NOT NULL DEFAULT 'builtin',           -- AI 引擎模式：builtin / custom_llm
  llm_base_url TEXT NOT NULL DEFAULT '',             -- 可选标准大模型兼容接口地址
  llm_model TEXT NOT NULL DEFAULT '',                -- 可选自定义模型名称
  llm_api_key TEXT NOT NULL DEFAULT '',              -- 可选 API Key（仅本地保存，不向前端明文回传）
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')) -- 最后更新时间
);

CREATE INDEX IF NOT EXISTS idx_word_progress_status ON word_progress(status);
CREATE INDEX IF NOT EXISTS idx_word_progress_next_review ON word_progress(next_review_at);
CREATE INDEX IF NOT EXISTS idx_study_sessions_type ON study_sessions(session_type, created_at);
