# 词境 CET-6 · 比赛交接与全程作战手册

> 供新对话快速无缝接续使用：包含完整官方赛事规则、评分权重、赛道三红线、当前开发进度与后续迭代路线。

## 1. 比赛与选手信息
- **赛事**：曲阜师范大学知创未来 AI 社首届“AI 创未来” Vibe Coding 大赛
- **服务网站**：`https://vibecoding.qfnuai.club/`
- **参赛形式**：个人参赛（已在网站完成 GitHub 注册填报及 1 人创队）
- **所选赛道**：**赛道三：常用 App 功能 AI 重做**（六级图文背词类应用重做）
- **项目名称**：`词境 CET-6`
- **项目路径**：`C:\Users\asus\Desktop\文档\活动\AI创未来大赛\cijing-cet6`

## 2. 关键时间节点
- **开发与提交截止**：`2026 年 12 月 28 日 23:59`（提交入口与报名表同链接的“作品提交”处）
- **材料初审**：`2026 年 12 月 29 日—12 月 31 日`
- **线上答辩**：`暂定 2027 年 1 月 9 日—10 日`
- **结果公示**：答辩后 3 天内

## 3. 赛道三硬性红线（100% 遵守）
1. 必须使用功能类型说法（“传统图文背词类应用”），**严禁出现任何真实竞品品牌名、商标、Logo、原版界面截图或原版配图**。
2. 自起品牌名、自设界面、使用自编词库与纯代码原创 SVG 矢量情景插画（**零生图 API 额度消耗**）。
3. **不得接入真实支付与账号登录体系，不得上线商用**（使用本地 SQLite 个人学习空间，零登录门槛）。
4. 聚焦 3 个以内核心功能，形成真实前后端 + 数据库闭环。

## 4. 评分标准与 110 分冲奖策略
### 基础 100 分
- **问题与场景（25 分）**：痛点真实、场景聚焦（解决传统图文背词“广告多、记图不记词、脱离六级真题、错词无辨析”痛点）。
- **AI 辅助与你的判断（25 分）**：重点体现选手本人的试用、判断、取舍与迭代（例如：主动放弃高成本 AI 生图改用 0 额度原创 SVG 情景卡；每轮里程碑由选手亲测并记录反馈）。
- **作品完成度（20 分）**：前后端与本地 SQLite 数据库真实读写贯通；加载中/空状态/出错提示三态齐全；桌面与手机窄屏响应式完好。
- **文档与迭代说明（15 分）**：产品文档须覆盖 5 大项（背景与需求分析、目标用户、功能说明、AI 辅助说明、迭代计划）并体现多轮迭代痕迹。
- **演示与答辩（15 分）**：3–5 分钟演示视频 + 线上答辩讲稿/PPT。

### 加分项（最高 +10 分，只加不扣——计划全拿）
- **B1（最高 +5 分）**：用 **MCP** 把作品接入智能体并真实调用演示（在后端新增 `mcp/server.js`，连接同一份 `data/cijing.db`，暴露查待复习词、记录学习、获取错词、生成串词短文、查看学习统计等工具）。
- **B2（最高 +3 分）**：收集 3–5 位同学/室友的脱敏真实试用反馈与数据，并基于反馈做一轮真实优化迭代。
- **B3（最高 +2 分）**：用 **GitHub** 记录从 v0.1 到 v1.0 的多轮真实 commit 修改过程。

## 5. 最终提交材料清单（12 月 28 日 23:59 前）
- [x] 可本地一键运行的完整作品（`v0.5` 全四页闭环 + `npm run mcp:verify`）
- [x] 产品文档五要素完整版（[`docs/product-doc.md`](product-doc.md)）
- [x] 3–5 分钟演示视频分镜脚本与 10 页答辩 PPT 讲稿大纲（[`docs/defense-and-demo-script.md`](defense-and-demo-script.md)）
- [x] MCP 智能体接入配置与实操手册（[`docs/mcp-guide.md`](mcp-guide.md)）
- [ ] 录制 3–5 分钟核心流程演示视频与核心页面截图
- [ ] 收集 3–5 位同学脱敏试用反馈并完成一轮 `v1.0` 优化（模板已备好：[`docs/user-testing-template.md`](user-testing-template.md)）
- [ ] 将本地多轮迭代提交推送至 GitHub 仓库并核对链接

## 6. 本机环境备忘
- **操作系统**：Windows（PowerShell 5.1，禁止 `&&` 链式命令；因系统 ExecutionPolicy 限制，运行 npm 命令请用 `npm.cmd` 而非 `npm`）
- **Node.js**：`v26.13.1`，原生支持 `node:sqlite`（`DatabaseSync`，注意命名参数对象不能包含 SQL 未绑定的多余字段）
- **Git**：已安装（`Git 2.56.1`，已在 `cijing-cet6` 初始化 `main` 分支，已提交 `v0.1` 至 `v0.5` 全部开发里程碑，待绑定用户 GitHub 远程地址后推送）
- **一键开发启动**：`node scripts/dev.mjs`（前端 `http://127.0.0.1:5173`，后端 `http://127.0.0.1:3001`，后端已开启 `--watch-path=server` 自动热重启）

## 7. 当前进度与下一步计划
### 已完成：v0.1 工程骨架与 SQLite 联调
- 目录规范对齐官方新手指南：`src/`、`server/`、`data/`、`docs/`、`scripts/`
- 已建 4 张 SQLite 表（`words`、`word_progress`、`study_sessions`、`app_settings`），详见 `server/schema.sql` 与 `docs/architecture-and-schema.md`
- 已跑通 `GET /api/health`、`GET /api/stats/summary`、`GET /api/words`（含检索与话题筛选）及桌面/手机双端自适应骨架

### 已完成：v0.2 60 词库 + 今日背词与遗忘曲线闭环
- 扩充至 **60 个自编六级高频核心词**（按六大六级高频话题模块化组织，每话题 10 词，含词根、助记、例句、脱图题干、2 组易混词辨析）
- 扩充原创零额度 SVG 矢量情景插画库至 **46 套独立场景**，并支持背词页「遮图自测」开关
- 抽离纯函数 SM-2 遗忘曲线模块（`server/sm2.js`），打通 `GET /api/words/queue`（到期优先 + 新词补齐 + 提前巩固）、`POST /api/words/:id/review`（三档评分真实落库）及 `GET/PUT /api/settings`（每日目标与美/英音偏好持久化）
- 完成 `LearnPage` 今日背词两阶段主动回忆交互、三档 SM-2 间隔预估、忘记回炉机制、**误触一键撤销重评（`POST /api/words/:id/restore`）**、**本地学习计划表单双重校验**、本轮结算明细、键盘快捷键、60 词库总览与掌握状态筛选、三态提示与 `360px` 极窄屏响应式适配
- 新增 `docs/iteration-log.md` 沉淀每轮“AI 辅助 + 选手判断与取舍”真实记录，对齐评分标准中的 40 分核心权重

### 已完成：v0.3 脱图语境实战与双引擎 AI 串词微短文（核心功能 2）
- 新增 `server/routes/practice.js` 与 `server/passageEngine.js`，打通 `GET /api/practice/candidates`（无图抽题 + 同词性四选一干扰项生成）、`POST /api/practice/quiz`（判分 + 单事务联动更新 `word_progress` SM-2 状态与错词本 + 写入 `study_sessions`）、`POST /api/practice/passage`（3–8 词双引擎六级微短文生成并持久化）及 `GET /api/sessions`（历史测验与短文回读）
- 内置**免 Key 60 词六级学术子句编织引擎**（离线毫秒级输出两段式六级议论短文与精准中译），同时扩展 `PUT /api/settings` 支持本地保存可选**标准大模型兼容接口**配置（密钥绝不明文回传前端）
- 完成 `src/pages/PracticePage.jsx` 三子视图（脱图语境填空 / AI 串词微短文划词精读器 / 实战与短文历史记录），并与 `LearnPage` 本轮结算页实现跨页词组一键带入联动

### 已完成：v0.4 错词本 & AI 易混词对比教练 + 学习数据看板（核心功能 3）
- 新增 `server/routes/mistakes.js`，实现 `GET /api/mistakes`（区分 `active` 待攻克与 `all` 全部历史错词，支持话题/关键词检索与三维度排序）、`POST /api/mistakes/:id/coach`（双引擎 AI 易混词对照表 + 秒辨微测验）与 `POST /api/mistakes/retry`（单题攻克或批量错词专项重练，同步更新 SM-2 状态并落库 `study_sessions` 的 `mistake_retry` 类型）
- 在 `server/routes/health.js` 新增 `GET /api/stats/dashboard`，聚合六大六级话题掌握分布、脱图平均正确率、近期 SM-2 复习排期、最近实战重练轨迹与 `v0.5` MCP 工具准备清单
- 完成 `src/pages/MistakesPage.jsx` 与 `src/pages/StatsPage.jsx` 并在 `src/App.jsx` 正式替换全部占位页，四大主导航闭环全部贯通且完整适配桌面与手机窄屏

### 已完成：v0.5 本地 MCP Server 与智能体跨端联动（加分项 B1 +5 分）
- 安装官方 `@modelcontextprotocol/sdk`，编写标准 `stdio` 协议服务端 `mcp/server.js`，与 Web 端并发共享 WAL 模式 `data/cijing.db`，严格遵循最小权限边界暴露 5 个受控业务工具（`get_due_words`、`record_word_review`、`get_mistake_words`、`generate_cet6_passage`、`get_learning_stats`）与 2 个只读资源（`cijing://stats/summary`、`cijing://words/catalog`）
- 升级 `GET /api/stats/dashboard` 与 `StatsPage.jsx` 提供实时 MCP 状态、写入统计与标准客户端 JSON 一键复制；升级 `PracticePage.jsx` 区分展示 **`MCP 智能体生成`** 徽标
- 编写跨进程真实 MCP 客户端实测脚本 `scripts/verify-mcp.mjs`（`npm run mcp:verify`）并输出完整接入演示手册 `docs/mcp-guide.md`，8 项协议与双端数据同步验收全部通过

### 已完成：v0.6 三栖运行架构（本地 SQLite + GitHub Pages 公开体验 + 离线单文件 HTML）
- 实现 `src/localEngine.js`，直接复用 `server/seedWords.js`、`server/sm2.js` 与 `server/passageEngine.js`（零数据与算法重复），在公开链接或双击离线 HTML 时自动启用浏览器 `localStorage` 独立存储（每位试用同学与评委进度完全隔离），顶栏如实区分展示 `SQLite` / `在线体验版` / `离线体验版`
- 配置 `.github/workflows/deploy-pages.yml` 与跨平台脚本 `scripts/build-pages.mjs`（推送 `main` 后自动发布 GitHub Pages 公开 HTTPS 链接），并新增 `scripts/build-offline.mjs` 生成约 `419 KB` 零依赖双击离线单文件 `体验版/词境CET6-离线体验版.html`

### 后续迭代里程碑
1. **v1.0（B2 加分 +3 + 最终交付打包）**：收集 3–5 位同学真实试用反馈并完成一轮优化迭代，撰写五要素完整产品文档、线上答辩 PPT 讲稿大纲与 3–5 分钟演示录屏脚本，全部推送 GitHub 并核验提交清单
