/**
 * 词境 CET-6 · 离线单文件体验版构建脚本
 * 输出：体验版/词境CET6-离线体验版.html（内联全部 CSS 与 IIFE JS，支持零网络双击直接打开）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { build } from 'vite';
import { CORE_SEED_WORDS } from '../server/coreSeedWords.js';
import { EXTENDED_DICT_WORDS } from '../server/vocab/extendedDict.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const tempOutDir = path.join(rootDir, '.tmp-offline-dist');
const releaseDir = path.join(rootDir, '体验版');
const outHtmlPath = path.join(releaseDir, '词境CET6-离线体验版.html');

process.env.VITE_RUNTIME_MODE = 'browser';

try {
  await build({
    root: rootDir,
    configFile: false,
    publicDir: false,
    base: './',
    plugins: [react()],
    define: {
      'import.meta.env.VITE_RUNTIME_MODE': JSON.stringify('browser'),
    },
    build: {
      outDir: tempOutDir,
      emptyOutDir: true,
      cssCodeSplit: false,
      assetsInlineLimit: 100_000_000,
      rollupOptions: {
        output: {
          format: 'iife',
          inlineDynamicImports: true,
          entryFileNames: 'bundle.js',
          assetFileNames: 'bundle.[ext]',
        },
      },
    },
  });

  const files = fs.readdirSync(tempOutDir);
  const jsFile = files.find((f) => f.endsWith('.js'));
  const cssFile = files.find((f) => f.endsWith('.css'));

  if (!jsFile) {
    throw new Error('离线构建未找到生成的 JS 产物');
  }

  const jsCode = fs
    .readFileSync(path.join(tempOutDir, jsFile), 'utf8')
    .replace(/<\/script/gi, '<\\/script');
  const cssCode = cssFile
    ? fs.readFileSync(path.join(tempOutDir, cssFile), 'utf8').replace(/<\/style/gi, '<\\/style')
    : '';

  // 仅内嵌 84 词核心+超纲清晰美音 MP3（Base64），让单文件离线版体积稳控在 ~2.4 MB
  const embeddedSlugs = new Set([
    ...CORE_SEED_WORDS.map((w) => w.word.toLowerCase()),
    ...EXTENDED_DICT_WORDS.map((w) => w.word.toLowerCase()),
  ]);
  const audioDir = path.join(rootDir, 'public', 'audio', 'us');
  const offlineAudioMap = {};
  if (fs.existsSync(audioDir)) {
    for (const fileName of fs.readdirSync(audioDir)) {
      if (!fileName.endsWith('.mp3')) continue;
      const slug = fileName.slice(0, -4).toLowerCase();
      if (!embeddedSlugs.has(slug)) continue;
      offlineAudioMap[slug] = fs.readFileSync(path.join(audioDir, fileName)).toString('base64');
    }
  }
  const offlineAudioScript = `window.__CIJING_OFFLINE_AUDIO__=${JSON.stringify(offlineAudioMap)};`;

  const singleHtml = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>词境 CET-6 · 六级 AI 语境背词（离线体验版）</title>
    <style>${cssCode}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${offlineAudioScript}</script>
    <script>${jsCode}</script>
  </body>
</html>
`;

  fs.mkdirSync(releaseDir, { recursive: true });
  fs.writeFileSync(outHtmlPath, singleHtml, 'utf8');

  const sizeKb = (Buffer.byteLength(singleHtml, 'utf8') / 1024).toFixed(1);
  console.log(`[词境 CET-6] 离线单文件体验版已生成：体验版/词境CET6-离线体验版.html（${sizeKb} KB）`);
} finally {
  fs.rmSync(tempOutDir, { recursive: true, force: true });
}
