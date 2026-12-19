import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { CORE_SEED_WORDS, SEED_WORDS } from './seedWords.js';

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

  // 兼容旧版已有 SQLite 库：幂等补齐查词入计划与双层词书扩展列
  const wordCols = db.prepare('PRAGMA table_info(words)').all().map((c) => c.name);
  if (!wordCols.includes('is_core')) {
    db.exec('ALTER TABLE words ADD COLUMN is_core INTEGER NOT NULL DEFAULT 0');
  }
  if (!wordCols.includes('is_custom')) {
    db.exec('ALTER TABLE words ADD COLUMN is_custom INTEGER NOT NULL DEFAULT 0');
  }
  const progCols = db.prepare('PRAGMA table_info(word_progress)').all().map((c) => c.name);
  if (!progCols.includes('pinned_at')) {
    db.exec('ALTER TABLE word_progress ADD COLUMN pinned_at TEXT');
  }
  const settingCols = db.prepare('PRAGMA table_info(app_settings)').all().map((c) => c.name);
  if (!settingCols.includes('word_book')) {
    db.exec("ALTER TABLE app_settings ADD COLUMN word_book TEXT NOT NULL DEFAULT 'full'");
  }

  // 初始化单例本地设置
  db.prepare(`
    INSERT OR IGNORE INTO app_settings (id, learner_name, daily_goal, accent, word_book, ai_mode)
    VALUES (1, '六级备考同学', 10, 'us', 'full', 'builtin')
  `).run();

  // 检查词库是否已完成全量初始化（避免每次重启重复跑 2,900+ 次 INSERT）
  const existingBuiltinCount = Number(
    db.prepare('SELECT COUNT(*) AS count FROM words WHERE is_custom = 0').get()?.count || 0
  );
  const existingCoreCount = Number(
    db.prepare('SELECT COUNT(*) AS count FROM words WHERE is_core = 1').get()?.count || 0
  );

  if (existingBuiltinCount < SEED_WORDS.length || existingCoreCount < CORE_SEED_WORDS.length) {
    const insertWord = db.prepare(`
      INSERT OR IGNORE INTO words (
        word, phonetic_us, phonetic_uk, pos, meaning_zh, cefr_tag,
        root_breakdown, mnemonic, example_en, example_zh, blank_sentence,
        scene_key, scene_caption, confusable_json, topic, is_core
      ) VALUES (
        @word, @phonetic_us, @phonetic_uk, @pos, @meaning_zh, @cefr_tag,
        @root_breakdown, @mnemonic, @example_en, @example_zh, @blank_sentence,
        @scene_key, @scene_caption, @confusable_json, @topic, @is_core
      )
    `);

    const markCore = db.prepare('UPDATE words SET is_core = 1 WHERE lower(word) = ?');

    const insertProgress = db.prepare(`
      INSERT OR IGNORE INTO word_progress (word_id, status, familiarity)
      SELECT id, 'new', 0 FROM words
    `);

    db.exec('BEGIN');
    try {
      for (const item of SEED_WORDS) {
        const { confusable, is_core, ...wordFields } = item;
        insertWord.run({
          ...wordFields,
          is_core: is_core ? 1 : 0,
          confusable_json: JSON.stringify(confusable || []),
        });
      }
      for (const coreItem of CORE_SEED_WORDS) {
        markCore.run(coreItem.word.toLowerCase());
      }
      insertProgress.run();
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  return { dbPath };
}

export function getDbFilePath() {
  return dbPath;
}
