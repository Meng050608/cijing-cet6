# 词境 CET-6 · 六级 AI 语境背词

> 曲阜师范大学知创未来 AI 社首届“AI 创未来” Vibe Coding 大赛 · 赛道三（常用 App 功能 AI 重做）参赛作品

## 一句话说明（面向谁、解决什么问题）
面向备考大学英语六级（CET-6）的在校大学生：以往使用传统图文背词类应用时，常遇到**开屏与弹窗广告干扰多、容易“记住配图却不认单词”、查到的词只能丢进静态收藏夹、例句脱离六级真题语境、错词缺乏针对性辨析**等问题；**词境 CET-6** 以 **2,947 词完整六级大纲词库** 为底座，用零广告全屏纯沉浸交互、全量同源高清原生音频、两阶段遮义盲测、SM-2 遗忘曲线与「查词即插队入计划」重新打磨背词闭环，帮助同学在真实六级语境中高效稳固记词。

## AI 辅助说明
本项目在参赛者明确痛点、数据模型与产品边界的前提下，借助 AI 编程助手完成了 React + Express + SQLite 前后端代码、2,947 词六级大纲词库分片工程与 MCP 服务端开发，并由参赛者历经 **11 轮真机验证与产品拍板**——尤其是在邀请 **7 位同学真机实测** 及作者多轮手机端验收后，先后果断根治看板渲染循环 Bug、砍掉低效抽象配图、重构全屏无栏纯沉浸背词页、将 2,947 词单体重构为「二级 12 分片 + 内存 Blob 0ms 音频预热」架构，并将查词与词库合二为一、果断聚焦纯六级大纲体验（完整判断与迭代实录见 [`docs/iteration-log.md`](docs/iteration-log.md) 与 [`docs/user-testing-template.md`](docs/user-testing-template.md)）。

## 当前版本能力（v3.0 · 参赛终版）
- **2,947 词统一六级大纲词库与二级分片极速架构**：
  - **统一完整六级大纲**：基于开源 BSD-3-Clause 词表二次去重清洗加工，覆盖六大六级常考话题（心理与生活、校园与规划、科技与创新、学术与社会、环境与生态、经济与管理），按 A–Z 统一对齐，逐词配齐英/美音标、词性释义、词根形态拆解、完整六级语境例句、语境填空题干与形近易混词对照；
  - **二级 12 分片秒开架构**：首屏仅同步挂载 30 词引导包（~11 KB gzip，0ms 秒出首轮学习队列），2,947 词超轻目录索引（`cet6IndexData.js`）空闲预载确保点开词库毫秒级直出，语境详情拆分为 12 个 ~18 KB 微片按需精准水合；
  - **全量同源高清音频 + 内存 `Blob` 零延迟预热**：全量内置词配齐同源高清原生 MP3 音频，配合前瞻 `Blob` 内存对象池预热与 Service Worker（`public/sw.js`）本地缓存，点击发音 0ms 秒响。
- **核心功能升级 · 查词与词库合一 + 查词一键插队入计划**：
  - 传统背词应用查词往往只能存入静态收藏夹，无法把刚在真题里遇到的六级词提前到今日背词顺序中；
  - 词境 CET-6 将「查词」与「词库」收敛为清爽双栏（**`学习主页` | `查词与词库 (2947)`**），支持按 **话题分类 / 词性筛选 / 掌握状态** 三维组合筛选与中英秒搜；点击任意词条进入**独立单词详情页**（支持上下词切换、返回自动还原列表位置），一键「**插队优先学**」即可置顶排入今日背词第 1 位，无缝接入 SM-2 记忆曲线、语境填空与 AI 串词微短文。
- **核心功能 1 · 清爽学习主页 + 全屏无栏纯沉浸背词闭环（`#/learn`）**：
  - 学习主页极简呈现今日目标进度、即点即查入口与「开始今日背词」主按钮；
  - 点击「开始今日背词」即进入**全屏无栏纯沉浸模式**（自动隐藏顶栏与底部导航），完整呈现六级语境英文例句（不截断）、遮义盲测、左右横滑切词与贴底三档评分大按钮；
  - 「忘记」词自动加入本轮末尾回炉巩固，支持手滑点错后**一键「撤销重评」**精确回滚数据库状态；内置「本地学习计划设置」表单（前后端双重输入校验，无需注册登录），本轮完成后可一键携本组词进入语境实战。
- **核心功能 2 · 语境实战与双引擎 AI 串词微短文（`#/practice`）**：
  - **纯语境六级填空**：彻底摆脱配图依赖，支持「同词性干扰四选一」与「拼写盲填挑战（兼容词形屈折）」双模式；
  - **判分联动 SM-2 与错词本**：交卷在单事务中同步写入 `study_sessions` 并更新 `word_progress`；
  - **双引擎六级串词微短文**：内置**免 Key 学术子句编织引擎**与可选**标准大模型兼容接口**，支持点击文内高亮目标词划词精读、中英对照/纯英沉浸切换与全文朗读。
- **核心功能 3 · 错词本 & AI 易混词对比教练 + 学习看板（`#/mistakes`、`#/stats`）**：
  - **待攻克 / 已攻克双视图**：自动汇总背词标记模糊/忘记及测验答错词，支持按错次/熟练度/最近复习排序与六大话题筛选；
  - **AI 易混词对比教练**：展示目标词与六级高频易混词的结构化对照表（逐词朗读）与「易混词秒辨微测验」，支持一键专项重练并写入 `mistake_retry` 记录；
  - **学习数据看板与本地配置中心**：纯 CSS 轻量可视化展示六大话题掌握分布、SM-2 近期复习排期与全部学习轨迹，集中管理本地称呼、每日目标、发音偏好与只写不回显的兼容接口配置。
- **加分能力 B1 · 本地 MCP Server 跨端联动（`mcp/server.js`）**：
  - 基于官方 `@modelcontextprotocol/sdk` 实现标准 `stdio` MCP Server，与 Web 应用共享同一 WAL 模式本地 SQLite 数据库（`data/cijing.db`）；
  - 暴露 5 个受控业务工具与 2 个只读资源（绝不开放任意 SQL、绝不泄露密钥），本地全栈模式在看板底部「开发者与 MCP 协议扩展」折叠栏中提供一键复制配置 JSON 及自动化验收命令 `npm run mcp:verify`（8/8 PASS），公网手机体验版则隐藏极客配置以保持清爽。
- **三栖运行与零门槛体验架构**：
  - **本地全栈模式**：运行 `npm run dev` 或 `npm start`，直连真实 Express + SQLite（`data/cijing.db`）+ MCP Server；
  - **线上公开体验版（GitHub Pages 自动部署）**：内置 `.github/workflows/deploy-pages.yml`，推送 `main` 后自动发布永久免费 HTTPS 体验链接，按访问者浏览器 `localStorage` 独立隔离持久化（多人同时体验互不串数据）；
  - **离线单文件体验版**：运行 `npm run build:offline` 一键生成 `体验版/词境CET6-离线体验版.html`，零依赖双击即可离线体验。

## 技术栈与目录结构
- **前端**：React 18 + Vite 6 + 原生 CSS 主题变量（Hash 路由 + `React.lazy` 分包 + Service Worker 缓存，桌面/手机自适应）
- **后端**：Express 4 + Node.js 原生 `node:sqlite` 本地文件数据库（统一 `{ ok, data / error }` 响应规范）
- **扩展（B1 加分项）**：基于 `@modelcontextprotocol/sdk` 的本地 `stdio` MCP Server（与 Web 端共享同一 SQLite 数据库）

```text
src/
├─ pages/          四大业务页（学习主页与纯沉浸背词、语境实战与 AI 串词、错词教练、学习看板与设置）
├─ components/     可复用组件（查词与词库合一面板 + 独立单词详情页 WordCatalogPanel）
├─ utils/          同源原生 MP3 内存 Blob 预热播放、音节拆解、时间格式化与多词高亮工具
├─ api.js          统一前端接口请求封装（本地 SQLite / 浏览器独立体验双模路由）
├─ localEngine.js  浏览器二级分片极速引擎（复用 server/ 同源词库与 SM-2 算法，localStorage 隔离）
└─ styles.css      全局样式、暖象牙主题变量与移动端响应式布局规则
public/
├─ sw.js           Service Worker 静态资源与音频本地缓存策略
└─ audio/          全量内置词同源高清原生 MP3 音频资源
server/
├─ index.js        Express 服务入口（同时支持托管打包后的 dist 单端口运行）
├─ db.js           SQLite 连接与 2,947 词大纲幂等初始化（支持 CIJING_DB_PATH 隔离测试）
├─ schema.sql      4 张核心数据表结构与逐字段中文注释
├─ sm2.js          SM-2 遗忘曲线纯函数计算模块
├─ passageEngine.js 内置免 Key 六级微短文编织引擎 + 可选标准大模型兼容接口调用器
├─ routes/         按业务拆分的健康看板/配置、背词与词库、语境实战、错词教练接口
└─ vocab/          二级分片六级大纲词库（30 词引导包、2,947 词轻量索引、12 个按需详情微片）
mcp/
└─ server.js       本地 MCP Server（5 个受控业务工具 + 2 个只读资源，共享 data/cijing.db）
scripts/
├─ dev.mjs            一键并发启动前端与后端（后端自动开启 server/ 热重启）
├─ build-pages.mjs    跨平台构建 GitHub Pages 线上公开体验版
├─ build-offline.mjs  构建零依赖单文件离线 HTML（输出至 体验版/）
└─ verify-mcp.mjs     基于官方 MCP Client SDK 的跨进程双端自动化验收脚本（8/8）
体验版/
└─ 词境CET6-离线体验版.html  双击即可离线运行的完整单文件体验版
.github/workflows/
└─ deploy-pages.yml   推送 main 分支自动发布至 GitHub Pages
data/              本地 SQLite 数据库文件（自动生成，已纳入 .gitignore）
docs/              产品文档、架构与数据字典、AI 迭代实录、同学实测记录、答辩脚本、MCP 手册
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

### 方式四：零安装离线体验 & 线上公开体验
- **线上公网直接体验（GitHub Pages）**：https://meng050608.github.io/cijing-cet6/
- **离线单文件双击体验**：直接用 Chrome / Edge 双击打开 [`体验版/词境CET6-离线体验版.html`](体验版/词境CET6-离线体验版.html)（修改源码后运行 `npm run build:offline` 重新生成）。

## 相关文档
- 正式参赛《产品文档》（五要素全覆盖）：[`docs/product-doc.md`](docs/product-doc.md)
- 演示视频分镜与线上答辩 PPT 讲稿大纲：[`docs/defense-and-demo-script.md`](docs/defense-and-demo-script.md)
- 7 位同学真实试用反馈与优化记录（加分项 B2）：[`docs/user-testing-template.md`](docs/user-testing-template.md)
- MCP 智能体接入配置与答辩演示手册（加分项 B1）：[`docs/mcp-guide.md`](docs/mcp-guide.md)
- 需求架构、角色边界与完整数据字典：[`docs/architecture-and-schema.md`](docs/architecture-and-schema.md)
- AI 辅助分工与多轮迭代判断实录：[`docs/iteration-log.md`](docs/iteration-log.md)
