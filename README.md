# 词境 CET-6 · 六级 AI 语境背词

> 曲阜师范大学知创未来 AI 社首届“AI 创未来” Vibe Coding 大赛 · 赛道三（常用 App 功能 AI 重做）参赛作品

## 解决什么问题
针对传统图文背词类应用广告弹窗繁杂、容易“记住配图却不认单词”、脱离六级真题语境、错词缺乏辨析等痛点，打造一款**零广告、轻量原创 SVG 情景助记 + 脱图真题实战 + AI 串词微短文**的六级背词工具。

## 技术栈
- **前端**：React 18 + Vite + 原生 CSS 主题变量（桌面/手机双端自适应）
- **后端**：Express 4 + Node.js 原生 `node:sqlite` 本地数据库
- **扩展（规划中）**：MCP Server 智能体工具接入

## 目录结构
```text
src/            前端页面、组件与样式
server/         Express 接口、SQLite 数据库初始化与建表 schema.sql
scripts/        一键同时启动前后端的本地脚本
data/           本地 SQLite 数据库文件（自动生成）
docs/           架构说明、数据字典与迭代记录
```

## 快速启动
环境要求：Node.js >= 22.5（支持原生 `node:sqlite`）

```bash
# 1. 安装依赖
npm install

# 2. 一键启动前端（5173）与后端（3001）
npm run dev
```

启动后在浏览器访问：`http://127.0.0.1:5173`
