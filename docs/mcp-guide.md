# 词境 CET-6 · MCP 智能体协议接入与演示手册（加分项 B1）

> 本项目已实现符合 Model Context Protocol（标准 stdio 传输）的本地 MCP Server（[`mcp/server.js`](../mcp/server.js)），与 Web 应用共享同一份 SQLite 本地数据库（`data/cijing.db`，已开启 `PRAGMA journal_mode = WAL` 并发读写安全）。

---

## 1. 暴露的受控能力清单与安全边界

### 1.1 五个受控业务工具（Tools）
| 工具名 | 参数 | 核心作用 | 数据库写入效果 |
| :--- | :--- | :--- | :--- |
| `get_due_words` | `limit?` (1-20), `mode?` (`mixed`/`due`/`new`/`ahead`), `topic?` | 查询今日待复习与新词首学队列 | 只读 |
| `record_word_review` | `word` 或 `wordId`, `rating` (`know`/`fuzzy`/`forget`) | 按 SM-2 算法写入一次智能体抽考打卡 | 事务更新 `word_progress` |
| `get_mistake_words` | `scope?` (`active`/`all`), `limit?`, `topic?` | 读取待攻克错词与六级易混词辨析明细 | 只读 |
| `generate_cet6_passage` | `words?` (3-8 词，省略则自动挑错词/重点词), `theme?` | 编织两段式六级阅读微短文与分段中译 | 写入 `study_sessions`（标记 `ai_source='mcp'`） |
| `get_learning_stats` | 无 | 读取掌握分布、今日进度与 MCP 调用统计 | 只读（绝不返回 `llm_api_key`） |

### 1.2 两个只读资源（Resources）
- `cijing://stats/summary`：当前本地 SQLite 学习统计与六大话题掌握分布 JSON。
- `cijing://words/catalog`：完整 2,947 词六级大纲词库及其当前掌握状态与熟练度索引 JSON。

### 1.3 安全与合规边界
- **最小权限原则**：仅暴露上述受控六级背词业务工具，绝不开放任意 SQL 执行入口，不支持删除底层六级大纲词库。
- **密钥隔离**：即使学生在本地设置了自定义大模型兼容接口密钥，`mcp/server.js` 所有工具和资源均绝不读取、绝不回显 `llm_api_key`。
- **stdio 纯净传输**：服务端不向 `stdout` 输出任何调试日志，保障任意兼容 MCP 协议的客户端稳定握手。

---

## 2. 任意 MCP 客户端快速接入配置

在支持标准 MCP `stdio` 配置的智能体客户端中，在本地全栈模式下打开 Web 端 **「看板（`#/stats`）」** 最底部的 **「开发者与 MCP 协议扩展」** 点击 **「复制配置 JSON」**，或按以下模板填入本地路径：

```json
{
  "mcpServers": {
    "cijing-cet6": {
      "command": "node",
      "args": ["<你的项目绝对路径>/cijing-cet6/mcp/server.js"]
    }
  }
}
```

---

## 3. 一键端到端自动化验证（适合评委复核）

在项目根目录执行（Windows PowerShell 可用 `node scripts/verify-mcp.mjs`）：

```bash
npm run mcp:verify
```

脚本会自动以标准 MCP Client SDK 启动 `mcp/server.js` 与并发 Express Web 服务，完整验证：
1. MCP `stdio` 握手与 5 工具 + 2 资源注册；
2. 智能体抽考打卡（`record_word_review`）实时落库；
3. 错词聚合（`get_mistake_words`）与微短文生成（`generate_cet6_passage`，`ai_source='mcp'`）；
4. 非法参数安全拦截；
5. **跨进程实时同步**：Express Web 接口在同一 SQLite 库上即时读到 MCP 写入的打卡与微短文。

---

## 4. MCP 60 秒跨端联动实操参考

1. **展示 Web 看板（5s）**：打开 `http://127.0.0.1:5173/#/stats`，指向「MCP Server 已就绪 · 共享 `data/cijing.db`」卡片与当前已学词数。
2. **智能体对话抽考（25s）**：在接入了 `cijing-cet6` MCP Server 的智能体中发送：
   > “帮我调用词境 CET-6 读取今天要复习的 3 个六级词抽考我；如果我回答错了，请帮我打卡记入错词本，再用这几个词生成一篇六级阅读微短文存进词境。”
3. **跨端实时联动见证（20s）**：回到浏览器点击「同步智能体写入数据」，现场展示今日打卡数、待攻克错词实时 +1，并切到「语境实战 → 实战与短文记录」打开带有 **`MCP 智能体生成`** 徽标的六级微短文，现场点击文内高亮词发音精读！
4. **总结技术亮点（10s）**：说明 Web 端与 MCP 智能体共享 WAL 模式本地 SQLite，真正做到“对话即背词、网页可精读、数据全在本地可控”。
