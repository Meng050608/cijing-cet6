import { Router } from 'express';
import { db } from '../db.js';
import {
  VALID_RATINGS,
  computeSm2Review,
  formatLocalDateTime,
  previewSm2Options,
} from '../sm2.js';
import { EXTENDED_DICT_WORDS } from '../vocab/extendedDict.js';
import { getBookScopeClause, getStatsSummary } from './health.js';

const router = Router();

const ALLOWED_TOPICS = [
  '心理与生活',
  '校园与规划',
  '科技与创新',
  '学术与社会',
  '环境与生态',
  '经济与管理',
];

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
    isCore: Boolean(row.is_core),
    isCustom: Boolean(row.is_custom),
    detailLoaded: true,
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
      pinnedAt: row.pinned_at || null,
      isPinned: Boolean(row.pinned_at),
      isDue,
    },
    reviewPreview: previewSm2Options(row, now),
  };
}

function mapExtendedPreviewDto(item) {
  return {
    word: item.word,
    phoneticUs: item.phonetic_us,
    phoneticUk: item.phonetic_uk,
    pos: item.pos,
    meaningZh: item.meaning_zh,
    cefrTag: item.cefr_tag || '超纲高频',
    rootBreakdown: item.root_breakdown,
    mnemonic: item.mnemonic,
    exampleEn: item.example_en,
    exampleZh: item.example_zh,
    topic: item.topic || '学术与社会',
    confusable: item.confusable || [],
    source: 'extended_dict',
  };
}

function buildBlankSentenceFromExample(exampleEn, targetWord) {
  const escaped = targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`\\b${escaped}(?:s|es|ed|d|ing)?\\b`, 'i');
  if (regex.test(exampleEn)) {
    return exampleEn.replace(regex, '____');
  }
  return `In advanced academic reading, mastering the concept of ____ helps clarify the author's core argument.`;
}

// 获取今日背词队列：优先编排用户查词主动置顶的「计划优先词」，其次到期复习词，不足部分以未学新词补齐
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
  const mode = ['mixed', 'plan', 'due', 'new', 'ahead'].includes(rawMode) ? rawMode : 'mixed';

  const bookWhere = getBookScopeClause(summary.wordBook, 'w');
  const topicSql = hasTopic ? 'AND w.topic = ?' : '';
  const topicParams = hasTopic ? [topic] : [];

  const totalPinned = Number(
    db.prepare(`
      SELECT COUNT(*) AS count
      FROM words w
      JOIN word_progress p ON p.word_id = w.id
      WHERE p.pinned_at IS NOT NULL
      ${topicSql}
    `).get(...topicParams)?.count || 0
  );

  const totalDue = Number(
    db.prepare(`
      SELECT COUNT(*) AS count
      FROM words w
      JOIN word_progress p ON p.word_id = w.id
      WHERE ${bookWhere} AND p.status != 'new' AND p.next_review_at IS NOT NULL AND p.next_review_at <= ?
      ${topicSql}
    `).get(nowStr, ...topicParams)?.count || 0
  );

  const totalNew = Number(
    db.prepare(`
      SELECT COUNT(*) AS count
      FROM words w
      JOIN word_progress p ON p.word_id = w.id
      WHERE ${bookWhere} AND p.status = 'new'
      ${topicSql}
    `).get(...topicParams)?.count || 0
  );

  const pinnedRows =
    mode === 'mixed' || mode === 'plan'
      ? db.prepare(`
          SELECT
            w.*,
            p.status, p.familiarity, p.review_count, p.mistake_count,
            p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
          FROM words w
          JOIN word_progress p ON p.word_id = w.id
          WHERE p.pinned_at IS NOT NULL
          ${topicSql}
          ORDER BY p.pinned_at DESC, w.id DESC
          LIMIT ?
        `).all(...topicParams, limit)
      : [];

  const usedIds = new Set(pinnedRows.map((r) => r.id));

  const remainingForDue = mode === 'due' ? limit : Math.max(0, limit - pinnedRows.length);
  const rawDueRows =
    (mode === 'mixed' || mode === 'due') && remainingForDue > 0
      ? db.prepare(`
          SELECT
            w.*,
            p.status, p.familiarity, p.review_count, p.mistake_count,
            p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
          FROM words w
          JOIN word_progress p ON p.word_id = w.id
          WHERE ${bookWhere} AND p.status != 'new' AND p.next_review_at IS NOT NULL AND p.next_review_at <= ?
          ${topicSql}
          ORDER BY p.next_review_at ASC, p.familiarity ASC, w.id ASC
          LIMIT ?
        `).all(nowStr, ...topicParams, limit)
      : [];
  const dueRows = rawDueRows.filter((r) => !usedIds.has(r.id)).slice(0, remainingForDue);
  for (const r of dueRows) usedIds.add(r.id);

  const remainingForNew =
    mode === 'new' ? limit : Math.max(0, limit - pinnedRows.length - dueRows.length);
  const rawNewRows =
    (mode === 'mixed' || mode === 'new') && remainingForNew > 0
      ? db.prepare(`
          SELECT
            w.*,
            p.status, p.familiarity, p.review_count, p.mistake_count,
            p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
          FROM words w
          JOIN word_progress p ON p.word_id = w.id
          WHERE ${bookWhere} AND p.status = 'new'
          ${topicSql}
          ORDER BY w.is_custom DESC, w.is_core DESC, w.id ASC
          LIMIT ?
        `).all(...topicParams, limit)
      : [];
  const newRows = rawNewRows.filter((r) => !usedIds.has(r.id)).slice(0, remainingForNew);

  const aheadRows =
    mode === 'ahead'
      ? db.prepare(`
          SELECT
            w.*,
            p.status, p.familiarity, p.review_count, p.mistake_count,
            p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
          FROM words w
          JOIN word_progress p ON p.word_id = w.id
          WHERE ${bookWhere} AND p.status != 'new'
          ${topicSql}
          ORDER BY p.familiarity ASC, p.next_review_at ASC, w.id ASC
          LIMIT ?
        `).all(...topicParams, limit)
      : [];

  const items = [
    ...pinnedRows.map((row) => mapWordDto(row, { now, queueReason: 'plan' })),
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
        wordBook: summary.wordBook,
        topic: hasTopic ? topic : '全部',
        dailyGoal: summary.dailyGoal,
        reviewedToday: summary.reviewedToday,
        remainingDailyGoal: summary.remainingDailyGoal,
        pinnedInQueue: pinnedRows.length,
        dueInQueue: dueRows.length,
        newInQueue: newRows.length,
        aheadInQueue: aheadRows.length,
        totalPinned,
        totalDue,
        totalNew,
        nextUpcomingReviewAt: upcomingRow?.next_time || null,
      },
    },
  });
});

// 查词与学习计划检索接口：同时检索全量六级大纲词库（支持插队优先学）与高频超纲拓展词典（支持一键并入计划）
router.get('/lookup', (req, res) => {
  const now = new Date();
  const rawQuery = String(req.query.q || '').trim();
  if (rawQuery.length > 50) {
    return res.status(400).json({
      ok: false,
      error: { code: 'QUERY_TOO_LONG', message: '查词输入请控制在 50 个字符以内' },
    });
  }

  const planRows = db.prepare(`
    SELECT
      w.*,
      p.status, p.familiarity, p.review_count, p.mistake_count,
      p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
    FROM words w
    LEFT JOIN word_progress p ON p.word_id = w.id
    WHERE p.pinned_at IS NOT NULL OR w.is_custom = 1
    ORDER BY p.pinned_at DESC, w.is_custom DESC, w.id DESC
    LIMIT 40
  `).all();
  const myPlanWords = planRows.map((r) => mapWordDto(r, { now }));

  const customWordRows = db.prepare('SELECT lower(word) AS w FROM words WHERE is_custom = 1').all();
  const customWordSet = new Set(customWordRows.map((r) => r.w));

  const kw = rawQuery.toLowerCase();
  if (!kw) {
    const featuredExtended = EXTENDED_DICT_WORDS.filter(
      (item) => !customWordSet.has(item.word.toLowerCase())
    )
      .slice(0, 8)
      .map(mapExtendedPreviewDto);

    return res.json({
      ok: true,
      data: {
        query: '',
        inLibrary: [],
        extendedMatches: featuredExtended,
        myPlanWords,
        canCreateCustom: false,
        normalizedWord: '',
      },
    });
  }

  const escaped = kw.replace(/[\\%_]/g, '\\$&');
  const matchedRows = db.prepare(`
    SELECT
      w.*,
      p.status, p.familiarity, p.review_count, p.mistake_count,
      p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
    FROM words w
    LEFT JOIN word_progress p ON p.word_id = w.id
    WHERE lower(w.word) LIKE ? ESCAPE '\\' OR lower(w.meaning_zh) LIKE ? ESCAPE '\\'
    ORDER BY
      CASE
        WHEN lower(w.word) = ? THEN 0
        WHEN lower(w.word) LIKE ? ESCAPE '\\' THEN 1
        ELSE 2
      END,
      w.is_core DESC,
      w.id ASC
    LIMIT 15
  `).all(`%${escaped}%`, `%${escaped}%`, kw, `${escaped}%`);

  const inLibrary = matchedRows.map((r) => mapWordDto(r, { now }));
  const exactInLibrary = Boolean(
    db.prepare('SELECT 1 FROM words WHERE lower(word) = ? LIMIT 1').get(kw)
  );

  const extendedMatches = EXTENDED_DICT_WORDS.filter(
    (item) =>
      !customWordSet.has(item.word.toLowerCase()) &&
      (item.word.toLowerCase().includes(kw) || item.meaning_zh.toLowerCase().includes(kw))
  )
    .sort((a, b) => {
      const aExact = a.word.toLowerCase() === kw ? 0 : a.word.toLowerCase().startsWith(kw) ? 1 : 2;
      const bExact = b.word.toLowerCase() === kw ? 0 : b.word.toLowerCase().startsWith(kw) ? 1 : 2;
      return aExact - bExact;
    })
    .slice(0, 10)
    .map(mapExtendedPreviewDto);

  const isCleanEnglish = /^[a-zA-Z][a-zA-Z-]{1,30}$/.test(rawQuery);
  const exactExists =
    exactInLibrary || EXTENDED_DICT_WORDS.some((item) => item.word.toLowerCase() === kw);

  return res.json({
    ok: true,
    data: {
      query: rawQuery,
      inLibrary,
      extendedMatches,
      myPlanWords,
      canCreateCustom: isCleanEnglish && !exactExists,
      normalizedWord: isCleanEnglish ? kw : '',
    },
  });
});

// 将查到的词加入/插队到今日学习计划：
// 1. 纲内已有词（传 wordId 或已存在 word）：直接置顶（pinned_at = now），立即排在今日背词首位；
// 2. 超纲拓展词或用户自建词：写入 words + word_progress 并置顶，打通 SM-2、脱图填空与 AI 串词闭环。
router.post('/plan', (req, res) => {
  const now = new Date();
  const nowStr = formatLocalDateTime(now);
  const rawWordId = req.body?.wordId !== undefined ? Number(req.body.wordId) : null;
  const rawWord = String(req.body?.word || '').trim().toLowerCase();

  let existing = null;
  if (Number.isInteger(rawWordId) && rawWordId > 0) {
    existing = db.prepare('SELECT * FROM words WHERE id = ?').get(rawWordId);
  } else if (rawWord) {
    existing = db.prepare('SELECT * FROM words WHERE lower(word) = ?').get(rawWord);
  }

  if (existing) {
    db.prepare('INSERT OR IGNORE INTO word_progress (word_id) VALUES (?)').run(existing.id);
    db.prepare('UPDATE word_progress SET pinned_at = ? WHERE word_id = ?').run(nowStr, existing.id);

    const updatedRow = db.prepare(`
      SELECT
        w.*,
        p.status, p.familiarity, p.review_count, p.mistake_count,
        p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
      FROM words w
      JOIN word_progress p ON p.word_id = w.id
      WHERE w.id = ?
    `).get(existing.id);

    return res.json({
      ok: true,
      data: {
        word: mapWordDto(updatedRow, { now, queueReason: 'plan' }),
        addedNew: false,
        pinnedPriority: true,
        summary: getStatsSummary(),
      },
    });
  }

  if (!rawWord || !/^[a-zA-Z][a-zA-Z-]{1,30}$/.test(rawWord)) {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_WORD', message: '请输入 2–31 位有效的英文单词' },
    });
  }

  const preset = EXTENDED_DICT_WORDS.find((item) => item.word.toLowerCase() === rawWord);
  let recordToInsert = null;

  if (preset) {
    recordToInsert = {
      word: preset.word,
      phonetic_us: preset.phonetic_us,
      phonetic_uk: preset.phonetic_uk,
      pos: preset.pos,
      meaning_zh: preset.meaning_zh,
      cefr_tag: preset.cefr_tag || '超纲高频',
      root_breakdown: preset.root_breakdown,
      mnemonic: preset.mnemonic,
      example_en: preset.example_en,
      example_zh: preset.example_zh,
      blank_sentence: preset.blank_sentence,
      scene_key: 'academic',
      scene_caption: `${preset.word}：${preset.meaning_zh}`,
      confusable_json: JSON.stringify(preset.confusable || []),
      topic: preset.topic || '学术与社会',
      is_custom: 1,
    };
  } else {
    const meaningZh = String(req.body?.meaningZh || '').trim();
    if (!meaningZh || meaningZh.length > 80) {
      return res.status(400).json({
        ok: false,
        error: { code: 'INVALID_MEANING', message: '自建超纲词请填写 1–80 字的中文释义' },
      });
    }
    const pos = String(req.body?.pos || 'n./v.').trim().slice(0, 16) || 'n./v.';
    const phonetic = String(req.body?.phonetic || `/${rawWord}/`).trim().slice(0, 40);
    const topic = ALLOWED_TOPICS.includes(req.body?.topic) ? req.body.topic : '学术与社会';
    const userExampleEn = String(req.body?.exampleEn || '').trim();
    const userExampleZh = String(req.body?.exampleZh || '').trim();
    const exampleEn =
      userExampleEn ||
      `Careful readers pay special attention to how "${rawWord}" shapes the argument in academic articles.`;
    const exampleZh =
      userExampleZh || `细心的读者在阅读学术文章时会格外留意“${rawWord}（${meaningZh}）”在论证中的关键用法。`;
    const rootBreakdown =
      String(req.body?.rootBreakdown || '').trim() ||
      `自选重点词汇：${rawWord}（${pos} ${meaningZh}），已并入六级 SM-2 记忆曲线`;
    const mnemonic =
      String(req.body?.mnemonic || '').trim() ||
      `阅读真题遇见的自选重点词：结合语境例句主动回忆「${meaningZh}」。`;

    recordToInsert = {
      word: rawWord,
      phonetic_us: phonetic,
      phonetic_uk: phonetic,
      pos,
      meaning_zh: meaningZh,
      cefr_tag: '超纲自选',
      root_breakdown: rootBreakdown,
      mnemonic,
      example_en: exampleEn,
      example_zh: exampleZh,
      blank_sentence: buildBlankSentenceFromExample(exampleEn, rawWord),
      scene_key: 'academic',
      scene_caption: `${rawWord}：${meaningZh}`,
      confusable_json: '[]',
      topic,
      is_custom: 1,
    };
  }

  let newWordId = null;
  db.exec('BEGIN');
  try {
    const info = db.prepare(`
      INSERT INTO words (
        word, phonetic_us, phonetic_uk, pos, meaning_zh, cefr_tag,
        root_breakdown, mnemonic, example_en, example_zh, blank_sentence,
        scene_key, scene_caption, confusable_json, topic, is_custom
      ) VALUES (
        @word, @phonetic_us, @phonetic_uk, @pos, @meaning_zh, @cefr_tag,
        @root_breakdown, @mnemonic, @example_en, @example_zh, @blank_sentence,
        @scene_key, @scene_caption, @confusable_json, @topic, @is_custom
      )
    `).run(recordToInsert);

    newWordId = Number(info.lastInsertRowid);
    db.prepare(`
      INSERT INTO word_progress (word_id, status, familiarity, pinned_at)
      VALUES (?, 'new', 0, ?)
    `).run(newWordId, nowStr);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const createdRow = db.prepare(`
    SELECT
      w.*,
      p.status, p.familiarity, p.review_count, p.mistake_count,
      p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
    FROM words w
    JOIN word_progress p ON p.word_id = w.id
    WHERE w.id = ?
  `).get(newWordId);

  return res.status(201).json({
    ok: true,
    data: {
      word: mapWordDto(createdRow, { now, queueReason: 'plan' }),
      addedNew: true,
      pinnedPriority: true,
      summary: getStatsSummary(),
    },
  });
});

// 取消今日优先插队，或将自选扩充的超纲词移出学习计划
router.delete('/:id/plan', (req, res) => {
  const wordId = Number(req.params.id);
  if (!Number.isInteger(wordId) || wordId <= 0) {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_WORD_ID', message: '单词 ID 格式不正确' },
    });
  }

  const existing = db.prepare('SELECT id, word, is_custom FROM words WHERE id = ?').get(wordId);
  if (!existing) {
    return res.status(404).json({
      ok: false,
      error: { code: 'WORD_NOT_FOUND', message: '未找到对应单词记录' },
    });
  }

  const removeCustom = req.query.removeCustom !== 'false' && Boolean(existing.is_custom);
  if (removeCustom) {
    db.prepare('DELETE FROM words WHERE id = ? AND is_custom = 1').run(wordId);
  } else {
    db.prepare('UPDATE word_progress SET pinned_at = NULL WHERE word_id = ?').run(wordId);
  }

  return res.json({
    ok: true,
    data: {
      removedWordId: wordId,
      word: existing.word,
      deletedCustom: removeCustom,
      summary: getStatsSummary(),
    },
  });
});

// 提交单词自评并执行 SM-2 遗忘曲线算法落库（背过一次后自动解除临时置顶，转入标准 SM-2 排期）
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
      p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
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
    pinnedAt: existing.pinned_at || null,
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
          next_review_at = @next_review_at,
          pinned_at = NULL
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
      p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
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
  const pinnedAt = snap.pinnedAt ? String(snap.pinnedAt) : null;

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
        next_review_at = @next_review_at,
        pinned_at = @pinned_at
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
    pinned_at: pinnedAt,
  });

  const restoredRow = db.prepare(`
    SELECT
      w.*,
      p.status, p.familiarity, p.review_count, p.mistake_count,
      p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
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

// 单条单词详情水合接口
router.get('/:id(\\d+)', (req, res) => {
  const wordId = Number(req.params.id);
  const row = db
    .prepare(`
      SELECT
        w.*,
        p.status, p.familiarity, p.review_count, p.mistake_count,
        p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
      FROM words w
      LEFT JOIN word_progress p ON p.word_id = w.id
      WHERE w.id = ?
    `)
    .get(wordId);

  if (!row) {
    return res.status(404).json({
      ok: false,
      error: { code: 'WORD_NOT_FOUND', message: '未找到对应的单词详情' },
    });
  }

  res.json({
    ok: true,
    data: {
      word: mapWordDto(row, { now: new Date() }),
    },
  });
});

// 词库总览检索接口（统一完整六级大纲，支持分页懒加载、关键词、话题与掌握状态筛选）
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
  const posFilter = String(req.query.pos || '').trim().toLowerCase();
  const cefrFilter = String(req.query.cefr || '').trim();
  const activeBook = 'full';

  const rawLimit = req.query.limit !== undefined ? Number(req.query.limit) : 60;
  const limit = Number.isFinite(rawLimit) ? Math.max(10, Math.min(200, Math.round(rawLimit))) : 60;
  const rawOffset = req.query.offset !== undefined ? Number(req.query.offset) : 0;
  const offset = Number.isFinite(rawOffset) ? Math.max(0, Math.round(rawOffset)) : 0;

  const clauses = [];
  const params = [];

  if (escapedSearch) {
    clauses.push("(lower(w.word) LIKE ? ESCAPE '\\' OR lower(w.meaning_zh) LIKE ? ESCAPE '\\')");
    const kw = escapedSearch.toLowerCase();
    params.push(`%${kw}%`, `%${kw}%`);
  }
  if (topic && topic !== '全部') {
    clauses.push('w.topic = ?');
    params.push(topic);
  }
  if (posFilter && posFilter !== 'all') {
    clauses.push("(lower(w.pos) = ? OR lower(w.pos) LIKE ? OR lower(w.pos) LIKE ?)");
    params.push(posFilter, `${posFilter}/%`, `%/${posFilter}%`);
  }
  if (cefrFilter && cefrFilter !== 'all') {
    if (cefrFilter === '超纲自选') {
      clauses.push('w.is_custom = 1');
    } else if (cefrFilter === '六级高频') {
      clauses.push("(w.cefr_tag = '六级高频' OR w.cefr_tag = '六级核心')");
    } else {
      clauses.push('w.cefr_tag = ?');
      params.push(cefrFilter);
    }
  }
  if (statusFilter === 'due') {
    clauses.push("p.status != 'new' AND p.next_review_at IS NOT NULL AND p.next_review_at <= ?");
    params.push(nowStr);
  } else if (statusFilter === 'plan') {
    clauses.push('(p.pinned_at IS NOT NULL OR w.is_custom = 1)');
  } else if (['new', 'learning', 'fuzzy', 'mastered'].includes(statusFilter)) {
    clauses.push('p.status = ?');
    params.push(statusFilter);
  }

  const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const totalFiltered = Number(
    db.prepare(`
      SELECT COUNT(*) AS count
      FROM words w
      LEFT JOIN word_progress p ON p.word_id = w.id
      ${whereSql}
    `).get(...params)?.count || 0
  );

  const rows = db.prepare(`
    SELECT
      w.*,
      p.status, p.familiarity, p.review_count, p.mistake_count,
      p.interval_days, p.ease_factor, p.last_reviewed_at, p.next_review_at, p.pinned_at
    FROM words w
    LEFT JOIN word_progress p ON p.word_id = w.id
    ${whereSql}
    ORDER BY p.pinned_at DESC, w.is_custom DESC, lower(w.word) ASC, w.id ASC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  const topics = db.prepare('SELECT DISTINCT topic FROM words ORDER BY topic ASC').all().map((r) => r.topic);

  res.json({
    ok: true,
    data: {
      items: rows.map((row) => mapWordDto(row, { now })),
      topics,
      total: totalFiltered,
      totalFiltered,
      offset,
      limit,
      hasMore: offset + rows.length < totalFiltered,
      activeBook,
    },
  });
});

export default router;
