/**
 * 跨平台构建线上公开体验版（GitHub Pages / 静态托管专用）
 * 自动注入 VITE_RUNTIME_MODE=browser，无需依赖后端服务器，访问者进度各自隔离存储于本地浏览器。
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

process.env.VITE_RUNTIME_MODE = 'browser';

await build({
  root: rootDir,
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});

console.log('[词境 CET-6] 线上公开体验版（GitHub Pages 模式）已构建至 dist/');
