import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { SEED_WORDS } from './seedWords.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'data');
const dbPath = process.env.CIJING_DB_PATH
  ? path.resolve(process.env.CIJING_DB_PATH)
  : path.join(dataDir, 'cijing.db');
const schemaPath = path.join(__dirname, 'schema.sql');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initDatabase() {
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);

  // 兼容旧版已有 SQLite 库：幂等补齐查词入计划扩展列
  const wordCols = db.prepare('PRAGMA table_info(words)').all().map((c) => c.name);
  if (!wordCols.includes('is_custom')) {
    db.exec('ALTER TABLE words ADD COLUMN is_custom INTEGER NOT NULL DEFAULT 0');
  }
  const progCols = db.prepare('PRAGMA table_info(word_progress)').all().map((c) => c.name);
  if (!progCols.includes('pinned_at')) {
    db.exec('ALTER TABLE word_progress ADD COLUMN pinned_at TEXT');
  }

  // 初始化单例本地设置
  db.prepare(`
    INSERT OR IGNORE INTO app_settings (id, learner_name, daily_goal, accent, ai_mode)
    VALUES (1, '六级备考同学', 10, 'us', 'builtin')
  `).run();

  // 幂等写入初始自编六级词库，并确保每条词都有进度记录
  const insertWord = db.prepare(`
    INSERT OR IGNORE INTO words (
      word, phonetic_us, phonetic_uk, pos, meaning_zh, cefr_tag,
      root_breakdown, mnemonic, example_en, example_zh, blank_sentence,
      scene_key, scene_caption, confusable_json, topic
    ) VALUES (
      @word, @phonetic_us, @phonetic_uk, @pos, @meaning_zh, @cefr_tag,
      @root_breakdown, @mnemonic, @example_en, @example_zh, @blank_sentence,
      @scene_key, @scene_caption, @confusable_json, @topic
    )
  `);

  const insertProgress = db.prepare(`
    INSERT OR IGNORE INTO word_progress (word_id, status, familiarity)
    SELECT id, 'new', 0 FROM words
  `);

  db.exec('BEGIN');
  try {
    for (const item of SEED_WORDS) {
      const { confusable, ...wordFields } = item;
      insertWord.run({
        ...wordFields,
        confusable_json: JSON.stringify(confusable || []),
      });
    }
    insertProgress.run();
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { dbPath };
}

export function getDbFilePath() {
  return dbPath;
}
