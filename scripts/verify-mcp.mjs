/**
 * 词境 CET-6 · MCP Server 真实协议客户端端到端实测脚本（加分项 B1 验收）
 * 运行方式：npm run mcp:verify（Windows PowerShell 可用 node scripts/verify-mcp.mjs）
 *
 * 验证目标：
 * 1. 通过标准 stdio MCP 协议握手连接 mcp/server.js；
 * 2. 验证 5 个受控业务工具与 2 个只读资源全部按规范注册与响应；
 * 3. 验证 MCP 智能体写入的背词打卡、错词记录与串词微短文（ai_source=mcp）
 *    能够实时同步被同一 SQLite 数据库上的 Web 后端 Express 接口读取。
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const tempDbPath = path.join(rootDir, 'data', '.mcp-verify-temp.db');
const TEST_PORT = 3097;

function cleanupTempDb() {
  for (const ext of ['', '-wal', '-shm']) {
    try {
      fs.unlinkSync(`${tempDbPath}${ext}`);
    } catch {}
  }
}

cleanupTempDb();

async function waitForWebApi(maxWaitMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${TEST_PORT}/api/health`);
      const json = await res.json();
      if (res.status === 200 && json?.ok) return json.data;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Web API on ${TEST_PORT} failed to start`);
}

const webProc = spawn(process.execPath, ['server/index.js'], {
  cwd: rootDir,
  env: {
    ...process.env,
    PORT: String(TEST_PORT),
    CIJING_DB_PATH: tempDbPath,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [path.join(rootDir, 'mcp', 'server.js')],
  cwd: rootDir,
  env: {
    ...process.env,
    CIJING_DB_PATH: tempDbPath,
  },
});

const client = new Client(
  { name: 'cijing-mcp-verifier', version: '0.5.0' },
  { capabilities: {} }
);

try {
  // 1. 启动并发 Web 端 & 连接 MCP Server
  const health = await waitForWebApi();
  assert.equal(health.version, pkg.version);
  await client.connect(transport);
  console.log(`[PASS 1] MCP stdio 协议握手成功，且并发 Web 服务已就绪（v${pkg.version}）`);

  // 2. 校验 5 个受控工具与 2 个只读资源
  const { tools } = await client.listTools();
  const toolNames = tools.map((t) => t.name);
  for (const expected of [
    'get_due_words',
    'record_word_review',
    'get_mistake_words',
    'generate_cet6_passage',
    'get_learning_stats',
  ]) {
    assert.ok(toolNames.includes(expected), `Missing tool: ${expected}`);
  }
  assert.equal(tools.length, 5, 'Should expose strictly 5 controlled business tools');

  const { resources } = await client.listResources();
  assert.equal(resources.length, 2, 'Should expose 2 read-only resources');
  const catalogRes = await client.readResource({ uri: 'cijing://words/catalog' });
  const catalogJson = JSON.parse(catalogRes.contents[0].text);
  assert.ok(catalogJson.length >= 2900, `Catalog resource should contain full CET-6 syllabus (got ${catalogJson.length})`);
  console.log(`[PASS 2] 已校验 5 个受控工具与 2 个只读资源（${catalogJson.length} 词完整六级大纲索引读取成功）`);

  // 3. 调用 get_due_words
  const dueRes = await client.callTool({
    name: 'get_due_words',
    arguments: { limit: 4, mode: 'mixed' },
  });
  assert.notEqual(dueRes.isError, true);
  const dueData = JSON.parse(dueRes.content[0].text);
  assert.equal(dueData.words.length, 4);
  console.log('[PASS 3] get_due_words 成功拉取 4 个待学习六级核心词');

  // 4. 调用 record_word_review（模拟智能体抽考：alleviate 认识、resilient 忘记）
  const knowRes = await client.callTool({
    name: 'record_word_review',
    arguments: { word: 'alleviate', rating: 'know' },
  });
  const knowData = JSON.parse(knowRes.content[0].text);
  assert.equal(knowData.nextStatus, 'learning');

  const forgetRes = await client.callTool({
    name: 'record_word_review',
    arguments: { word: 'resilient', rating: 'forget' },
  });
  const forgetData = JSON.parse(forgetRes.content[0].text);
  assert.equal(forgetData.mistakeCount, 1);
  console.log('[PASS 4] record_word_review 按 SM-2 实时落库（alleviate 认识，resilient 记入错词）');

  // 5. 调用 get_mistake_words 验证错词即时可见
  const mistakesRes = await client.callTool({
    name: 'get_mistake_words',
    arguments: { scope: 'active', limit: 10 },
  });
  const mistakesData = JSON.parse(mistakesRes.content[0].text);
  assert.equal(mistakesData.count, 1);
  assert.equal(mistakesData.items[0].word, 'resilient');
  assert.ok(mistakesData.items[0].confusable.length >= 2);
  console.log('[PASS 5] get_mistake_words 成功聚合 resilient 及其易混词辨析明细');

  // 6. 调用 generate_cet6_passage 生成并落库 ai_source=mcp 短文
  const passageRes = await client.callTool({
    name: 'generate_cet6_passage',
    arguments: {
      words: ['alleviate', 'resilient', 'empirical', 'consensus'],
      theme: '科技与理性创新',
    },
  });
  assert.notEqual(passageRes.isError, true);
  const passageData = JSON.parse(passageRes.content[0].text);
  assert.equal(passageData.aiSource, 'mcp');
  for (const w of ['alleviate', 'resilient', 'empirical', 'consensus']) {
    assert.ok(new RegExp(`\\b${w}\\b`, 'i').test(passageData.passageEn), `Missing ${w} in passage`);
  }
  console.log('[PASS 6] generate_cet6_passage 成功生成四词六级微短文并标记 ai_source=mcp 落库');

  // 7. 调用 get_learning_stats & 校验非法参数拦截安全边界
  const statsRes = await client.callTool({ name: 'get_learning_stats', arguments: {} });
  const statsData = JSON.parse(statsRes.content[0].text);
  assert.equal(statsData.studiedWords, 2);
  assert.equal(statsData.activeMistakeCount, 1);
  assert.equal(statsData.mcpSessionsCount, 1);
  assert.equal('llm_api_key' in statsData, false, 'Must NEVER expose llm_api_key');

  const badCall = await client.callTool({
    name: 'record_word_review',
    arguments: { word: 'alleviate', rating: 'invalid_rating' },
  });
  assert.equal(badCall.isError, true, 'Invalid rating must be safely rejected');
  console.log('[PASS 7] get_learning_stats 与非法参数拦截边界验证通过');

  // 8. 跨进程验证：Web 后端立即读到同一 SQLite 中由 MCP 写入的全部变更！
  const webDashRes = await fetch(`http://127.0.0.1:${TEST_PORT}/api/stats/dashboard`);
  const webDash = (await webDashRes.json()).data;
  assert.equal(webDash.summary.studiedWords, 2);
  assert.equal(webDash.summary.reviewedToday, 2);
  assert.equal(webDash.summary.activeMistakeCount, 1);
  assert.equal(webDash.mcpStatus.enabled, true);
  assert.equal(webDash.mcpStatus.mcpSessionsCount, 1);

  const webSessRes = await fetch(`http://127.0.0.1:${TEST_PORT}/api/sessions?type=passage`);
  const webSess = (await webSessRes.json()).data;
  assert.equal(webSess.totalCount, 1);
  assert.equal(webSess.items[0].aiSource, 'mcp');
  console.log('[PASS 8] 跨进程双端实测通过：Web 端即时读取到 MCP 智能体写入的打卡与微短文！');
} finally {
  try {
    await client.close();
  } catch {}
  webProc.kill();
  await new Promise((r) => setTimeout(r, 300));
  cleanupTempDb();
}
