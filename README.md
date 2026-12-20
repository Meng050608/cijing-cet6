# 词境 CET-6 · 六级 AI 语境背词

> 曲阜师范大学知创未来 AI 社首届“AI 创未来” Vibe Coding 大赛 · 赛道三（常用 App 功能 AI 重做）参赛作品

## 一句话说明（面向谁、解决什么问题）
面向备考大学英语六级（CET-6）的在校大学生：以往使用传统图文背词类应用时，常遇到**开屏与弹窗广告干扰多、容易“记住配图却不认单词”、例句脱离六级真题语境、错词缺乏针对性辨析**等问题；**词境 CET-6** 用零广告一屏极简交互、60 词原生美/英音内置音频、两阶段遮义盲测与 SM-2 遗忘曲线重新打磨背词闭环，帮助同学在真实六级语境中稳固记词。

## AI 辅助说明
本项目在参赛者明确痛点、数据模型与交互取舍的前提下，借助 AI 编程助手完成了 React + Express + SQLite 前后端代码与 60 词六级词库编写，并由参赛者逐轮验证与拍板修改——尤其是在邀请 **7 位同学真机实测** 后，果断在 `v1.0` 根治看板死循环卡顿 Bug、砍掉低效抽象配图、重构手机一屏横滑体验并升级 60 词清晰原生美/英音音频（完整判断与迭代记录见 [`docs/iteration-log.md`](docs/iteration-log.md) 与 [`docs/user-testing-template.md`](docs/user-testing-template.md)）。

## 当前版本能力（v2.2）
- **统一完整六级大纲词库与二级分片极速架构（2,947 词统一大纲 + 24 词超纲学术拓展）**：
  - **2,947 词统一六级大纲**：基于开源 BSD-3-Clause 词表二次去重清洗加工，覆盖六大常考话题，逐词配齐英/美音标、词性释义、词根词缀形态拆解、完整六级风例句、脱图填空题干与形近易混词对照；
  - **二级分片秒开架构**：首屏仅同步挂载 30 词引导包（~11 KB gzip，0ms 秒出首轮学习队列），全量 2,947 词超轻目录索引（~75 KB gzip）支持点开「词库」毫秒级秒出，语境例句拆分为 12 个 ~16 KB 微片按需精准水合；
  - **全量 2,971 词同源清晰音频 + 内存 `Blob` 零延迟预热**：全量内置词均配齐同源高清原生 MP3（~5.8 KB/词），配合看词前瞻 `Blob` 内存对象池预热与 Service Worker 本地缓存，点击发音 0ms 秒响。
- **核心功能升级 · 查词并一键加入/插队学习计划（`v1.1`–`v2.0` 突破传统收藏夹局限）**：
  - 传统背词应用查词（无论纲内词还是超纲词）通常只能放入静态收藏夹，无法直接排入当日背词计划；
  - 词境 CET-6 支持**秒搜 2,947 词完整大纲一键「插队优先学」**（立即置顶排入今日背词第 1 位），同时支持**搜超纲拓展词或自建任意英文生词一键「+ 加入学习计划」**，直接并入 SM-2 记忆曲线、脱图语境填空与 AI 串词微短文闭环。
- **核心功能 1 · 清爽学习主页 + 全屏无栏纯沉浸背词闭环（`#/learn`）**：
  - 首页极简呈现今日打卡进度、即点即查搜索入口与「开始今日背词」主行动按钮；
  - 点击「开始背词」即进入**全屏纯沉浸模式**（自动隐藏顶部栏与底部任务栏），展示**100% 完整不截断的六级语境英文例句**、遮义盲测、左右横滑切词与贴底三档评分大按钮；
  - 「忘记」词自动加入本轮末尾回炉巩固，同时支持手滑点错后**一键「撤销重评」**回滚数据库状态；
  - 内置「本地学习计划设置」表单（前后端双重输入校验、防重复提交、无需注册登录），本轮完成后可一键携本组词进入脱图实战。
- **核心功能 2 · 脱图语境实战与双引擎 AI 串词微短文（`#/practice`）**：
  - **真脱图六级语境填空**：从接口层彻底剥离插画字段，支持「四选一同词性干扰选词」与「拼写盲填挑战（含词形屈折宽容识别）」双模式；
  - **判分联动 SM-2 与错词本**：交卷在单事务中同步写入 `study_sessions` 并更新 `word_progress`；
  - **双引擎六级串词微短文**：内置**免 Key 60 词学术子句编织引擎**与可选**标准大模型兼容接口**，支持点击高亮词划词精读、中英对照/纯英沉浸切换与全文朗读。
- **核心功能 3 · 错词本 & AI 易混词对比教练 + 学习看板（`#/mistakes`、`#/stats`）**：
  - **错词聚合与待攻克队列**：自动汇总背词标记模糊/忘记及测验答错词，区分「待攻克错词」与「已攻克回流」；
  - **AI 易混词对比教练**：展示目标词与六级高频易混词的结构化对照表（支持逐词朗读）与「易混词秒辨微测验」，支持一键专项重练并写入 `mistake_retry` 持久化记录；
  - **学习数据看板与本地配置中心**：纯 CSS 轻量可视化展示六大话题掌握分布、SM-2 近期复习排期、实战与重练轨迹，并集中管理称呼、每日目标、发音偏好与只写不回显的兼容接口配置。
- **加分能力 B1 · MCP 智能体协议接入（`mcp/server.js`）**：
  - 基于官方 `@modelcontextprotocol/sdk` 实现标准 `stdio` MCP Server，与 Web 应用共享同一 WAL 模式本地 SQLite 数据库；
  - 暴露 5 个受控业务工具（查待复习词、SM-2 抽考打卡、读错词易混词、生成 `ai_source=mcp` 六级微短文、读学习统计）与 2 个只读资源，看板页内置一键复制标准接入配置 JSON 及终端自动化验证命令 `npm run mcp:verify`。
- **三栖运行与零门槛体验架构（`v0.6` 新增）**：
  - **本地全栈模式**：运行 `npm run dev` 或 `npm start`，直连真实 Express + SQLite（`data/cijing.db`）+ MCP Server；
  - **线上公开体验版（GitHub Pages 自动部署）**：内置 `.github/workflows/deploy-pages.yml`，推送 `main` 后自动发布永久免费 HTTPS 体验链接；复用同一套 60 词库、SM-2 算法与微短文引擎，按访问者浏览器独立持久化（多人同时测试互不串数据）；
  - **离线单文件体验版**：运行 `npm run build:offline` 一键生成 `体验版/词境CET6-离线体验版.html`（内嵌 60 词清晰原生美音 MP3，零外部资源依赖，双击即可离线体验）。

## 技术栈与目录结构
- **前端**：React 18 + Vite 6 + 原生 CSS 主题变量（Hash 路由，桌面/手机自适应）
- **后端**：Express 4 + Node.js 原生 `node:sqlite` 本地文件数据库（统一 `{ ok, data / error }` 响应规范）
- **扩展（v0.5 已落地）**：基于 `@modelcontextprotocol/sdk` 的本地 `stdio` MCP Server（与 Web 端共享同一 SQLite 数据库）

```text
src/
├─ pages/          四大完整业务页（今日背词、脱图实战与 AI 串词、错词教练、学习看板与设置）
├─ components/     可复用组件（60 词库进度总览面板）
├─ utils/          60 词原生音频播放、音节拆解、时间格式化与多词高亮分词工具
├─ api.js          统一前端接口请求封装（本地 SQLite / 浏览器独立体验双模路由）
├─ localEngine.js  纯浏览器独立体验引擎（复用 server/ 同源词库与算法，localStorage 隔离）
└─ styles.css      全局样式、CSS 主题变量与一屏移动端响应式规则
public/
└─ audio/          60 个六级核心词预生成高清原生美音（us/）与英音（uk/）MP3 音频
server/
├─ index.js        Express 服务入口（同时支持托管打包后的 dist 单端口运行）
├─ db.js           SQLite 连接与 60 词幂等初始化（支持 CIJING_DB_PATH 隔离测试）
├─ schema.sql      4 张核心数据表结构与逐字段中文注释
├─ sm2.js          SM-2 遗忘曲线纯函数计算模块
├─ passageEngine.js 内置免 Key 六级微短文编织引擎 + 可选标准大模型兼容接口调用器
├─ routes/         按业务拆分的健康看板/配置、背词队列、脱图实战与错词教练接口
└─ vocab/          按六大六级话题拆分的 60 词原创词库分册
mcp/
└─ server.js       本地 MCP Server（5 个受控业务工具 + 2 个只读资源，共享 data/cijing.db）
scripts/
├─ dev.mjs            一键并发启动前端与后端（后端自动开启 server/ 热重启）
├─ build-pages.mjs    跨平台构建 GitHub Pages 线上公开体验版
├─ build-offline.mjs  构建零依赖单文件离线 HTML（输出至 体验版/）
└─ verify-mcp.mjs     基于官方 MCP Client SDK 的跨进程双端自动化验收脚本
体验版/
└─ 词境CET6-离线体验版.html  双击即可离线运行的完整单文件体验版
.github/workflows/
└─ deploy-pages.yml   推送 main 分支自动发布至 GitHub Pages
data/              本地 SQLite 数据库文件（自动生成，已纳入 .gitignore）
docs/              需求架构与数据字典、AI 辅助迭代实录、MCP 接入演示手册、赛程交接手册
```

## 快速启动与验证

**环境要求**：Node.js `>= 22.5`（推荐 `v22` / `v24` / `v26`，原生内置 `node:sqlite`）

### 方式一：开发联调模式（推荐日常开发）
```bash
# 1. 安装依赖
npm install

# 2. 一键同时启动前端（5173）与后端（3001，支持 server/ 热重启）
npm run dev
```
启动后在浏览器访问：`http://127.0.0.1:5173`

> **Windows PowerShell 提示**：若系统提示无法加载 `npm.ps1` 脚本，可改用 `npm.cmd install` 与 `node scripts/dev.mjs` 直接启动。

### 方式二：单端口生产预览模式（适合演示与交付验收）
```bash
npm run build
npm start
```
启动后直接访问：`http://127.0.0.1:3001`（由 Express 统一托管前端静态页面与 `/api` 接口）。

### 方式三：一键实测 MCP 智能体协议联动（加分项 B1）
```bash
npm run mcp:verify
```
（Windows PowerShell 若受策略限制，直接运行 `node scripts/verify-mcp.mjs`。）

### 方式四：零安装离线体验 & GitHub Pages 发布
- **离线单文件双击体验**：直接用 Chrome / Edge 双击打开 [`体验版/词境CET6-离线体验版.html`](体验版/词境CET6-离线体验版.html)（修改源码后运行 `npm run build:offline` 重新生成）。
- **一键发布公开体验链接**：推送到 GitHub 并在仓库 `Settings → Pages` 将 Source 设为 **GitHub Actions**，即自动构建发布永久 HTTPS 公开体验地址。

## 相关文档
- 正式参赛《产品文档》（五要素全覆盖）：[`docs/product-doc.md`](docs/product-doc.md)
- 演示视频分镜与线上答辩 PPT 讲稿大纲：[`docs/defense-and-demo-script.md`](docs/defense-and-demo-script.md)
- 7 位同学真实试用反馈与 `v1.0` 优化记录（加分项 B2）：[`docs/user-testing-template.md`](docs/user-testing-template.md)
- 公网在线体验地址（GitHub Pages）：https://meng050608.github.io/cijing-cet6/
- MCP 智能体接入配置与答辩演示手册（加分项 B1）：[`docs/mcp-guide.md`](docs/mcp-guide.md)
- 需求架构、角色边界与完整数据字典：[`docs/architecture-and-schema.md`](docs/architecture-and-schema.md)
- AI 辅助分工与多轮迭代判断实录：[`docs/iteration-log.md`](docs/iteration-log.md)
