# 词境 CET-6 · 需求架构、角色边界与数据字典（v0.5）

## 1. 一句话产品定位
面向备考大学英语六级（CET-6）的在校大学生，针对传统图文背词类应用“弹窗广告多、容易记图不记词、脱离六级真题语境、错词缺乏辨析”四大痛点，重做一套**零广告、原创轻量 SVG 情景助记 + 两阶段主动回忆与遗忘曲线 + 脱图语境实战**的本地化智能背词工具。

## 2. 赛道三合规边界与角色权限设计

### 2.1 赛道三硬性合规约束
- **功能类型描述**：全程使用“传统图文背词类应用”等通用功能类型表述，不出现任何真实竞品品牌名、商标、Logo、原版截图或商业配图；
- **100% 原创自编数据**：60 条六级核心词汇数据（例句、词根、助记、脱图题干、易混词）与 46 套纯代码 SVG 矢量情景插画全部原创自编；
- **零账号与零支付**：不接入真实账号注册登录与支付体系，不收集任何真实个人隐私数据，所有学习进度保存在本地 SQLite 数据库 `data/cijing.db`。

### 2.2 本地双角色与操作权限边界
在不引入真实账号体系的前提下，系统按调用入口划分两个清晰的访问角色（对齐《新手开发指南》角色与边界规范）：

| 角色名称 | 使用入口 | 允许的操作 | 禁止 / 拦截的边界 |
| :--- | :--- | :--- | :--- |
| **备考学生（本地主角色）** | 浏览器前端（桌面端 / 手机端） | 浏览与多维检索 60 词库；拉取今日背词队列；执行“认识/模糊/忘记”评分与撤销重评；修改本地学习称呼、每日目标（5–30 词）与美/英音偏好；执行脱图测验与查看学习看板 | 非法参数（空称呼、目标 `<5` 或 `>30`、超长检索词、非法评分枚举）均由前后端双重拦截并给出中文提示；不可通过接口删除底层核心词库 |
| **AI 智能体（MCP 工具角色，v0.5 已落地）** | 本地 `mcp/server.js`（stdio MCP 协议） | 受控调用 5 个业务 Tool（查待复习队列、按 SM-2 写入抽考打卡、读错词易混词、生成 `ai_source=mcp` 六级微短文、查学习统计）与 2 个只读 Resource | 仅暴露受控业务 Tool，不暴露任意 SQL 执行权限，禁止删除词表或读取明文 `llm_api_key` |

## 3. 页面与接口映射（Hash 路由，共 4 个核心页面）

| 页面 | Hash 路径 | 核心目标 | 涉及后端接口 | 当前状态 |
| :--- | :--- | :--- | :--- | :--- |
| 今日背词 | `#/learn`（默认首页） | 原创 SVG 情景助记 + 遮图自测 + 两阶段主动回忆 + SM-2 评分/撤销落库 + 本地计划设置 + 60 词库总览 | `GET /api/words/queue`, `POST /api/words/:id/review`, `POST /api/words/:id/restore`, `GET /api/words`, `GET/PUT /api/settings` | **v0.2 已完成** |
| 脱图实战与 AI 串词 | `#/practice` | 隐藏配图做六级语境选词/拼写填空（联动 SM-2 与错词本）+ 双引擎将 3–8 个词编织为可划词精读的六级微短文 + 历史回看 | `GET /api/practice/candidates`, `POST /api/practice/quiz`, `POST /api/practice/passage`, `GET /api/sessions` | **v0.3 已完成** |
| 错词本 & AI 教练 | `#/mistakes` | 汇总待攻克错词/模糊词 + 双引擎 AI 易混词对比辨析表 + 秒辨微测验 + 错词专项重练攻克 | `GET /api/mistakes`, `POST /api/mistakes/:id/coach`, `POST /api/mistakes/retry` | **v0.4 已完成** |
| 学习看板与设置 | `#/stats` | 六大话题掌握分布可视化、SM-2 复习排期、实战重练轨迹、本地偏好与兼容接口配置、MCP 状态与一键复制接入配置 | `GET /api/stats/dashboard`, `GET /api/stats/summary`, `GET /api/health`, `GET/PUT /api/settings` | **v0.5 已完成** |

## 4. SM-2 单词记忆状态流转规则

```mermaid
stateDiagram-v2
    [*] --> new: 词库初始化入库
    new --> learning: 首次评为"认识"(间隔1天) 或 "忘记"(10分钟回炉)
    new --> fuzzy: 首次评为"模糊"(间隔12小时)
    learning --> mastered: 再次评为"认识"且熟练度>=80 或 间隔>=6天
    learning --> fuzzy: 评为"模糊"(缩短间隔至0.5~0.6倍)
    learning --> learning: 评为"忘记"(重置间隔为0并加入本轮回炉)
    fuzzy --> learning: 评为"认识"(间隔恢复至1天)
    fuzzy --> mastered: 连续巩固后熟练度>=80
    fuzzy --> learning: 评为"忘记"(10分钟回炉，错词次数+1)
    mastered --> mastered: 到期复习评为"认识"(间隔按 EF 系数倍增，上限180天)
    mastered --> fuzzy: 到期复习评为"模糊"(熟练度下调，缩短复习间隔)
    mastered --> learning: 到期复习评为"忘记"(重置间隔并重新回炉巩固)
```

> **误触容错机制**：每次调用 `POST /api/words/:id/review` 时，后端在事务更新前生成 `previousSnapshot`；若用户手滑点错，点击反馈条「撤销重评」即可调用 `POST /api/words/:id/restore` 精确回滚 SQLite 记录。

## 5. 数据库表结构与字段级数据字典（`data/cijing.db`）

完整建表 SQL 见 [`server/schema.sql`](../server/schema.sql)，共 4 张表：

### 5.1 `words`（六级核心词库表，v0.2 共 60 条原创词条）

| 字段名 | 类型与约束 | 默认值 | 用途说明 |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY AUTOINCREMENT` | 自增 | 单词唯一主键 ID |
| `word` | `TEXT NOT NULL UNIQUE` | 无 | 英文单词（唯一索引，支持幂等初始化） |
| `phonetic_us` | `TEXT NOT NULL` | 无 | 美式音标 |
| `phonetic_uk` | `TEXT NOT NULL` | 无 | 英式音标 |
| `pos` | `TEXT NOT NULL` | 无 | 词性缩写（`v.` / `n.` / `adj.` 等） |
| `meaning_zh` | `TEXT NOT NULL` | 无 | 中文核心释义 |
| `cefr_tag` | `TEXT NOT NULL` | `'六级高频'` | 考频标签（六级核心 / 六级高频 / 六级学术 / 六级熟词僻义） |
| `root_breakdown` | `TEXT NOT NULL` | 无 | 词根词缀拆解说明 |
| `mnemonic` | `TEXT NOT NULL` | 无 | 情景与联想助记口诀 |
| `example_en` | `TEXT NOT NULL` | 无 | 原创六级真题语境英文例句 |
| `example_zh` | `TEXT NOT NULL` | 无 | 例句中文译文 |
| `blank_sentence` | `TEXT NOT NULL` | 无 | 脱图实战填空题干（含 `____` 占位符，供 v0.3 使用） |
| `scene_key` | `TEXT NOT NULL` | 无 | 关联 `SceneArt.jsx` 中 46 套原创 SVG 场景插画键名 |
| `scene_caption` | `TEXT NOT NULL` | 无 | 情景插画一句话视觉提示文案 |
| `confusable_json` | `TEXT NOT NULL` | `'[]'` | 易混词辨析 JSON 数组（含 `word` / `meaning` / `tip`） |
| `topic` | `TEXT NOT NULL` | `'学术与社会'` | 所属六级六大常考话题 |
| `created_at` | `TEXT NOT NULL` | 本地当前时间 | 记录入库时间 |

### 5.2 `word_progress`（单词记忆进度与 SM-2 参数表）

| 字段名 | 类型与约束 | 默认值 | 用途说明 |
| :--- | :--- | :--- | :--- |
| `word_id` | `INTEGER PRIMARY KEY REFERENCES words(id)` | 无 | 关联 `words.id`（级联删除） |
| `status` | `TEXT NOT NULL` | `'new'` | 掌握状态：`new`(未学) / `learning`(学习中) / `fuzzy`(模糊) / `mastered`(已掌握) |
| `familiarity` | `INTEGER NOT NULL` | `0` | 熟练度分值（`0–100`） |
| `review_count` | `INTEGER NOT NULL` | `0` | 累计学习与复习总次数 |
| `mistake_count` | `INTEGER NOT NULL` | `0` | 累计标记“忘记/模糊”或测验答错次数（用于聚合错词本） |
| `interval_days` | `REAL NOT NULL` | `0` | 当前间隔重复天数（如 `0`、`0.5`、`1`、`6`、`17`） |
| `ease_factor` | `REAL NOT NULL` | `2.5` | SM-2 难度系数 EF（范围限制在 `1.30–3.00`） |
| `last_reviewed_at` | `TEXT` | `NULL` | 最近一次复习时间（本地 `YYYY-MM-DD HH:MM:SS`） |
| `next_review_at` | `TEXT` | `NULL` | 下次到期复习时间（`<= 当前本地时间` 即进入到期复习队列） |

### 5.3 `study_sessions`（脱图实战与 AI 串词历史记录表）

| 字段名 | 类型与约束 | 默认值 | 用途说明 |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY AUTOINCREMENT` | 自增 | 练习或串词记录主键 |
| `session_type` | `TEXT NOT NULL` | 无 | 类型：`quiz`(脱图填空) / `passage`(AI串词短文) / `mistake_retry`(错词重练) |
| `word_ids_json` | `TEXT NOT NULL` | 无 | 本次涉及单词 ID 数组 JSON |
| `topic` | `TEXT NOT NULL` | `'六级阅读'` | 短文或练习主题标签 |
| `passage_en` | `TEXT` | `NULL` | 生成的六级风格英文微短文 |
| `passage_zh` | `TEXT` | `NULL` | 微短文对应中文译文 |
| `score` | `INTEGER NOT NULL` | `0` | 测验答对题数 |
| `total` | `INTEGER NOT NULL` | `0` | 测验总题数 |
| `ai_source` | `TEXT NOT NULL` | `'builtin'` | 生成来源：`builtin`(内置免Key引擎) / `llm`(自定义模型) / `mcp`(智能体调用) |
| `created_at` | `TEXT NOT NULL` | 本地当前时间 | 创建时间 |

### 5.4 `app_settings`（本地学习偏好单例配置表）

| 字段名 | 类型与约束 | 默认值 | 用途说明 |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY CHECK (id = 1)` | `1` | 固定为 `1` 的单例配置行 |
| `learner_name` | `TEXT NOT NULL` | `'六级备考同学'` | 本地个性化称呼（`1–20` 字符，非账号体系） |
| `daily_goal` | `INTEGER NOT NULL` | `10` | 每日背词目标数（`5–30` 整数） |
| `accent` | `TEXT NOT NULL` | `'us'` | 默认朗读偏好：`us`(美音) / `uk`(英音) |
| `ai_mode` | `TEXT NOT NULL` | `'builtin'` | AI 串词引擎模式：`builtin` / `custom_llm` |
| `llm_base_url` | `TEXT NOT NULL` | `''` | 可选标准大模型兼容接口地址 |
| `llm_model` | `TEXT NOT NULL` | `''` | 可选自定义模型名称 |
| `llm_api_key` | `TEXT NOT NULL` | `''` | 可选本地密钥（接口响应仅返回 `hasApiKey` 布尔值，绝不明文回传前端） |
| `updated_at` | `TEXT NOT NULL` | 本地当前时间 | 最后修改时间 |
