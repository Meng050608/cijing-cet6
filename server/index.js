import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDatabase } from './db.js';
import healthRouter from './routes/health.js';
import wordsRouter from './routes/words.js';
import practiceRouter from './routes/practice.js';
import mistakesRouter from './routes/mistakes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

initDatabase();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(express.json({ limit: '1mb' }));

// 业务路由
app.use('/api', healthRouter);
app.use('/api/words', wordsRouter);
app.use('/api/mistakes', mistakesRouter);
app.use('/api', practiceRouter);

// API 404 统一错误格式
app.use('/api', (_req, res) => {
  res.status(404).json({
    ok: false,
    error: { code: 'NOT_FOUND', message: '请求的接口不存在' },
  });
});

// 若已打包 dist，支持单端口直接运行体验
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// 全局错误处理中间件
app.use((err, _req, res, _next) => {
  console.error('[server error]', err);
  res.status(500).json({
    ok: false,
    error: { code: 'INTERNAL_ERROR', message: '服务器处理请求时出错，请稍后重试' },
  });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`[词境 CET-6 后端] 已启动：http://127.0.0.1:${PORT}/api/health`);
});
