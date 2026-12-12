import { Router } from 'express';
import { db } from '../db.js';
import {
  VALID_RATINGS,
  computeSm2Review,
  formatLocalDateTime,
  previewSm2Options,
} from '../sm2.js';
import { getStatsSummary } from './health.js';

const router = Router();

function mapWordDto(row, { now = new Date(), queueReason = null } = {}) {
  let confusable = [];
  try {
    confusable = JSON.parse(row.confusable_json || '[]');
  } catch {
    confusable = [];
  }

  const nowStr = formatLocalDateTime(now);
  const status = row.status || 'new';
  const nextReviewAt = row.next_review_at || null;
  const isDue = status !== 'new' && Boolean(nextReviewAt && nextReviewAt <= nowStr);

  return {
    id: row.id,
    word: row.word,
    phoneticUs: row.phonetic_us,
    phoneticUk: row.phonetic_uk,
    pos: row.pos,
    meaningZh: row.meaning_zh,
    cefrTag: row.cefr_tag,
    rootBreakdown: row.root_breakdown,
    mnemonic: row.mnemonic,
    exampleEn: row.example_en,
    exampleZh: row.example_zh,
    blankSentence: row.blank_sentence,
    sceneKey: row.scene_key,
    sceneCaption: row.scene_caption,
    topic: row.topic,
    confusable,
    ...(queueReason ? { queueReason } : {}),
    progress: {
      status,
      familiarity: Number(row.familiarity || 0),
      reviewCount: Number(row.review_count || 0),
      mistakeCount: Number(row.mistake_count || 0),
      intervalDays: Number(row.interval_days || 0),
      easeFactor: Number(row.ease_factor || 2.5),
      lastReviewedAt: row.last_reviewed_at || null,
      nextReviewAt,
      isDue,
    },
    reviewPreview: previewSm2Options(row, now),
  };
}

// 获取今日背词队列：优先安排到期复习词，不足部分以未学新词补齐
router.get('/queue', (req, res) => {
  const now = new Date();
  const nowStr = formatLocalDateTime(now);
  const summary = getStatsSummary();

  const rawLimit = req.query.limit !== undefined ? Number(req.query.limit) : summary.dailyGoal;
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(30, Math.round(rawLimit)))
    : summary.dailyGoal;

  const topic = String(req.query.topic || '').trim();
  const hasTopic = Boolean(topic && topic !== '全部');

  const rawMode = String(req.query.mode || 'mixed').trim();
  const mode = ['mixed', 'due', 'new', 'ahead'].includes(rawMode) ? rawMode : 'mixed';

  const topicSql = hasTopic ? 'AND w.topic = ?' : '';
  const topicParams = hasTopic ? [topic] : [];

  const totalDue = Number(
    db.prepare(`
      SELECT COUNT(*) AS count
      FROM words w
      JOIN word_progress p ON p.word_id = w.id
      WHERE p.status != 'new' AND p.next_review_at IS NOT NULL AND p.next_review_at <= ?
      ${topicSql}
    `).get(nowStr, ...topicParams)?.count || 0
  );

  const totalNew = Number(
    db.prepare(`
      SELECT COUNT(*) AS count
      FROM words w
      JOIN word_progress p ON p.word_id = w.id
      WHERE p.status = 'new'
      ${topicSql}
    `).get(...topicParams)?.count || 0
  );

  const dueRows =
    mode === 'mixed' || mode === 'due'
      ? db.prepare(`
          SELECT
            w.*,
            p.status, p.familiarity, p.review_count, p.mistake_count,
            p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
          FROM words w
          JOIN word_progress p ON p.word_id = w.id
          WHERE p.status != 'new' AND p.next_review_at IS NOT NULL AND p.next_review_at <= ?
          ${topicSql}
          ORDER BY p.next_review_at ASC, p.familiarity ASC, w.id ASC
          LIMIT ?
        `).all(nowStr, ...topicParams, limit)
      : [];

  const remainingForNew = mode === 'new' ? limit : Math.max(0, limit - dueRows.length);
  const newRows =
    (mode === 'mixed' || mode === 'new') && remainingForNew > 0
      ? db.prepare(`
          SELECT
            w.*,
            p.status, p.familiarity, p.review_count, p.mistake_count,
            p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
          FROM words w
          JOIN word_progress p ON p.word_id = w.id
          WHERE p.status = 'new'
          ${topicSql}
          ORDER BY w.id ASC
          LIMIT ?
        `).all(...topicParams, remainingForNew)
      : [];

  const aheadRows =
    mode === 'ahead'
      ? db.prepare(`
          SELECT
            w.*,
            p.status, p.familiarity, p.review_count, p.mistake_count,
            p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
          FROM words w
          JOIN word_progress p ON p.word_id = w.id
          WHERE p.status != 'new'
          ${topicSql}
          ORDER BY p.familiarity ASC, p.next_review_at ASC, w.id ASC
          LIMIT ?
        `).all(...topicParams, limit)
      : [];

  const items = [
    ...dueRows.map((row) => mapWordDto(row, { now, queueReason: 'due' })),
    ...newRows.map((row) => mapWordDto(row, { now, queueReason: 'new' })),
    ...aheadRows.map((row) => mapWordDto(row, { now, queueReason: 'ahead' })),
  ];

  const upcomingRow = db.prepare(`
    SELECT MIN(p.next_review_at) AS next_time
    FROM words w
    JOIN word_progress p ON p.word_id = w.id
    WHERE p.status != 'new' AND p.next_review_at IS NOT NULL AND p.next_review_at > ?
    ${topicSql}
  `).get(nowStr, ...topicParams);

  const topics = db.prepare('SELECT DISTINCT topic FROM words ORDER BY topic ASC').all().map((r) => r.topic);

  res.json({
    ok: true,
    data: {
      items,
      topics,
      meta: {
        limit,
        mode,
        topic: hasTopic ? topic : '全部',
        dailyGoal: summary.dailyGoal,
        reviewedToday: summary.reviewedToday,
        remainingDailyGoal: summary.remainingDailyGoal,
        dueInQueue: dueRows.length,
        newInQueue: newRows.length,
        aheadInQueue: aheadRows.length,
        totalDue,
        totalNew,
        nextUpcomingReviewAt: upcomingRow?.next_time || null,
      },
    },
  });
});

// 提交单词自评并执行 SM-2 遗忘曲线算法落库
router.post('/:id/review', (req, res) => {
  const wordId = Number(req.params.id);
  if (!Number.isInteger(wordId) || wordId <= 0) {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_WORD_ID', message: '单词 ID 格式不正确' },
    });
  }

  const rating = String(req.body?.rating || '').trim();
  if (!VALID_RATINGS.includes(rating)) {
    return res.status(400).json({
      ok: false,
      error: {
        code: 'INVALID_RATING',
        message: '评分参数无效，仅支持 know（认识）/ fuzzy（模糊）/ forget（忘记）',
      },
    });
  }

  const existing = db.prepare(`
    SELECT
      w.*,
      p.status, p.familiarity, p.review_count, p.mistake_count,
      p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
    FROM words w
    LEFT JOIN word_progress p ON p.word_id = w.id
    WHERE w.id = ?
  `).get(wordId);

  if (!existing) {
    return res.status(404).json({
      ok: false,
      error: { code: 'WORD_NOT_FOUND', message: '未找到对应单词记录' },
    });
  }

  const previousSnapshot = {
    status: existing.status || 'new',
    familiarity: Number(existing.familiarity || 0),
    reviewCount: Number(existing.review_count || 0),
    mistakeCount: Number(existing.mistake_count || 0),
    intervalDays: Number(existing.interval_days || 0),
    easeFactor: Number(existing.ease_factor || 2.5),
    lastReviewedAt: existing.last_reviewed_at || null,
    nextReviewAt: existing.next_review_at || null,
  };

  const now = new Date();
  const computed = computeSm2Review(existing, rating, now);

  db.exec('BEGIN');
  try {
    db.prepare(`
      INSERT OR IGNORE INTO word_progress (word_id) VALUES (@word_id)
    `).run({ word_id: wordId });

    db.prepare(`
      UPDATE word_progress
      SET status = @status,
          familiarity = @familiarity,
          review_count = @review_count,
          mistake_count = @mistake_count,
          interval_days = @interval_days,
          ease_factor = @ease_factor,
          last_reviewed_at = @last_reviewed_at,
          next_review_at = @next_review_at
      WHERE word_id = @word_id
    `).run({
      word_id: wordId,
      status: computed.status,
      familiarity: computed.familiarity,
      review_count: computed.review_count,
      mistake_count: computed.mistake_count,
      interval_days: computed.interval_days,
      ease_factor: computed.ease_factor,
      last_reviewed_at: computed.last_reviewed_at,
      next_review_at: computed.next_review_at,
    });

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const updatedRow = db.prepare(`
    SELECT
      w.*,
      p.status, p.familiarity, p.review_count, p.mistake_count,
      p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
    FROM words w
    JOIN word_progress p ON p.word_id = w.id
    WHERE w.id = ?
  `).get(wordId);

  return res.json({
    ok: true,
    data: {
      word: mapWordDto(updatedRow, { now }),
      sm2: computed.meta,
      previousSnapshot,
      summary: getStatsSummary(),
    },
  });
});

// 撤销误触评分：将指定单词的记忆进度回滚到评分前快照
router.post('/:id/restore', (req, res) => {
  const wordId = Number(req.params.id);
  if (!Number.isInteger(wordId) || wordId <= 0) {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_WORD_ID', message: '单词 ID 格式不正确' },
    });
  }

  const snap = req.body?.snapshot;
  if (!snap || typeof snap !== 'object') {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_SNAPSHOT', message: '缺少有效的进度回滚快照' },
    });
  }

  const status = String(snap.status || 'new');
  if (!['new', 'learning', 'fuzzy', 'mastered'].includes(status)) {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_STATUS', message: '快照状态值不合法' },
    });
  }

  const familiarity = Math.max(0, Math.min(100, Math.round(Number(snap.familiarity || 0))));
  const reviewCount = Math.max(0, Math.round(Number(snap.reviewCount || 0)));
  const mistakeCount = Math.max(0, Math.round(Number(snap.mistakeCount || 0)));
  const intervalDays = Math.max(0, Number(snap.intervalDays || 0));
  const easeFactor = Math.max(1.3, Math.min(3.0, Number(snap.easeFactor || 2.5)));
  const lastReviewedAt = snap.lastReviewedAt ? String(snap.lastReviewedAt) : null;
  const nextReviewAt = snap.nextReviewAt ? String(snap.nextReviewAt) : null;

  const wordExists = db.prepare('SELECT id FROM words WHERE id = ?').get(wordId);
  if (!wordExists) {
    return res.status(404).json({
      ok: false,
      error: { code: 'WORD_NOT_FOUND', message: '未找到对应单词记录' },
    });
  }

  db.prepare(`
    UPDATE word_progress
    SET status = @status,
        familiarity = @familiarity,
        review_count = @review_count,
        mistake_count = @mistake_count,
        interval_days = @interval_days,
        ease_factor = @ease_factor,
        last_reviewed_at = @last_reviewed_at,
        next_review_at = @next_review_at
    WHERE word_id = @word_id
  `).run({
    word_id: wordId,
    status,
    familiarity,
    review_count: reviewCount,
    mistake_count: mistakeCount,
    interval_days: intervalDays,
    ease_factor: easeFactor,
    last_reviewed_at: lastReviewedAt,
    next_review_at: nextReviewAt,
  });

  const restoredRow = db.prepare(`
    SELECT
      w.*,
      p.status, p.familiarity, p.review_count, p.mistake_count,
      p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
    FROM words w
    JOIN word_progress p ON p.word_id = w.id
    WHERE w.id = ?
  `).get(wordId);

  return res.json({
    ok: true,
    data: {
      word: mapWordDto(restoredRow, { now: new Date() }),
      summary: getStatsSummary(),
    },
  });
});

// 词库总览检索接口（支持关键词、话题与掌握状态筛选，并对 LIKE 通配符安全转义）
router.get('/', (req, res) => {
  const now = new Date();
  const nowStr = formatLocalDateTime(now);
  const rawSearch = String(req.query.search || '').trim();
  if (rawSearch.length > 50) {
    return res.status(400).json({
      ok: false,
      error: { code: 'SEARCH_TOO_LONG', message: '搜索关键词长度请控制在 50 个字符以内' },
    });
  }
  const escapedSearch = rawSearch.replace(/[\\%_]/g, '\\$&');
  const topic = String(req.query.topic || '').trim();
  const statusFilter = String(req.query.status || '').trim();

  const clauses = [];
  const params = [];

  if (escapedSearch) {
    clauses.push("(w.word LIKE ? ESCAPE '\\' OR w.meaning_zh LIKE ? ESCAPE '\\')");
    params.push(`%${escapedSearch}%`, `%${escapedSearch}%`);
  }
  if (topic && topic !== '全部') {
    clauses.push('w.topic = ?');
    params.push(topic);
  }
  if (statusFilter === 'due') {
    clauses.push("p.status != 'new' AND p.next_review_at IS NOT NULL AND p.next_review_at <= ?");
    params.push(nowStr);
  } else if (['new', 'learning', 'fuzzy', 'mastered'].includes(statusFilter)) {
    clauses.push('p.status = ?');
    params.push(statusFilter);
  }

  const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db.prepare(`
    SELECT
      w.*,
      p.status, p.familiarity, p.review_count, p.mistake_count,
      p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at
    FROM words w
    LEFT JOIN word_progress p ON p.word_id = w.id
    ${whereSql}
    ORDER BY w.id ASC
  `).all(...params);

  const topics = db.prepare('SELECT DISTINCT topic FROM words ORDER BY topic ASC').all().map((r) => r.topic);

  res.json({
    ok: true,
    data: {
      items: rows.map((row) => mapWordDto(row, { now })),
      topics,
      total: rows.length,
    },
  });
});

export default router;
