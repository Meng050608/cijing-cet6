import { Router } from 'express';
import { db } from '../db.js';
import { computeSm2Review, formatLocalDateTime } from '../sm2.js';
import { PASSAGE_THEMES, generateMicroPassage } from '../passageEngine.js';
import { getActiveWordBook, getStatsSummary } from './health.js';

const router = Router();

function deterministicShuffle(items, seedNum = 1) {
  const arr = [...items];
  let seed = (Number(seedNum) || 1) * 2654435761;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildSpellingHint(word, pos) {
  const text = String(word || '');
  if (text.length <= 2) return `${text[0] || '_'} _ (${text.length} 字母 · ${pos})`;
  return `${text[0]} ${'_ '.repeat(text.length - 2).trim()} ${text[text.length - 1]}（共 ${text.length} 个字母 · ${pos}）`;
}

function buildChoiceOptions(targetRow, allWords, seedOffset = 0) {
  const samePos = allWords.filter(
    (w) => w.id !== targetRow.id && w.pos === targetRow.pos
  );
  const otherWords = allWords.filter(
    (w) => w.id !== targetRow.id && w.pos !== targetRow.pos
  );

  // 优先抽取同词性干扰项，防止学生仅靠词性语法蒙对，逼迫真正理解语境语义
  const shuffledSamePos = deterministicShuffle(samePos, targetRow.id + seedOffset);
  const distractors = shuffledSamePos.slice(0, 3);
  if (distractors.length < 3) {
    const extras = deterministicShuffle(otherWords, targetRow.id + seedOffset + 17);
    distractors.push(...extras.slice(0, 3 - distractors.length));
  }

  const options = [
    {
      word: targetRow.word,
      pos: targetRow.pos,
      meaningZh: targetRow.meaning_zh,
    },
    ...distractors.map((d) => ({
      word: d.word,
      pos: d.pos,
      meaningZh: d.meaning_zh,
    })),
  ];

  return deterministicShuffle(options, targetRow.id * 31 + seedOffset);
}

function isSpellingMatch(targetWord, rawUserAnswer, pos = '') {
  const cleanTarget = String(targetWord || '').trim().toLowerCase();
  const cleanInput = String(rawUserAnswer || '').trim().toLowerCase();
  if (!cleanInput) return { isCorrect: false, matchedInflection: false };
  if (cleanInput === cleanTarget) {
    return { isCorrect: true, matchedInflection: false };
  }

  // 拼写模式下对常见名词单复数或动词规则词尾给予合理宽容，同时展示标准词形
  const acceptedVariants = new Set([`${cleanTarget}s`, `${cleanTarget}es`]);
  if (cleanTarget.endsWith('y') && cleanTarget.length > 3) {
    acceptedVariants.add(`${cleanTarget.slice(0, -1)}ies`);
  }
  if (pos.startsWith('v')) {
    acceptedVariants.add(cleanTarget.endsWith('e') ? `${cleanTarget}d` : `${cleanTarget}ed`);
  }

  if (acceptedVariants.has(cleanInput)) {
    return { isCorrect: true, matchedInflection: true };
  }
  return { isCorrect: false, matchedInflection: false };
}

function hydrateSessionRow(row, wordMap) {
  let wordIds = [];
  try {
    const parsed = JSON.parse(row.word_ids_json || '[]');
    if (Array.isArray(parsed)) {
      wordIds = parsed.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0);
    }
  } catch {
    wordIds = [];
  }

  const words = wordIds
    .map((id) => wordMap.get(id))
    .filter(Boolean)
    .map((w) => ({
      id: w.id,
      word: w.word,
      phoneticUs: w.phonetic_us,
      phoneticUk: w.phonetic_uk,
      pos: w.pos,
      meaningZh: w.meaning_zh,
      topic: w.topic,
      rootBreakdown: w.root_breakdown,
      mnemonic: w.mnemonic,
      status: w.status || 'new',
      familiarity: Number(w.familiarity || 0),
      mistakeCount: Number(w.mistake_count || 0),
    }));

  return {
    id: row.id,
    sessionType: row.session_type,
    wordIds,
    words,
    topic: row.topic,
    passageEn: row.passage_en || null,
    passageZh: row.passage_zh || null,
    score: Number(row.score || 0),
    total: Number(row.total || 0),
    aiSource: row.ai_source || 'builtin',
    createdAt: row.created_at,
  };
}

function loadAllWordsWithProgress() {
  return db.prepare(`
    SELECT
      w.*,
      COALESCE(p.status, 'new') AS status,
      COALESCE(p.familiarity, 0) AS familiarity,
      COALESCE(p.review_count, 0) AS review_count,
      COALESCE(p.mistake_count, 0) AS mistake_count,
      COALESCE(p.interval_days, 0) AS interval_days,
      COALESCE(p.ease_factor, 2.5) AS ease_factor,
      p.last_reviewed_at,
      p.next_review_at,
      p.pinned_at
    FROM words w
    LEFT JOIN word_progress p ON p.word_id = w.id
    ORDER BY p.pinned_at DESC, w.is_custom DESC, w.id ASC
  `).all();
}

// 获取脱图实战候选题目与串词候选词池（故意不返回任何插画 sceneKey，从接口层贯彻“脱图检验”）
router.get('/practice/candidates', (req, res) => {
  const rawCount = req.query.count !== undefined ? Number(req.query.count) : 5;
  const count = Number.isFinite(rawCount)
    ? Math.max(3, Math.min(15, Math.round(rawCount)))
    : 5;

  const rawSource = String(req.query.source || 'studied').trim();
  const source = ['studied', 'mistakes', 'all'].includes(rawSource) ? rawSource : 'studied';
  const topic = String(req.query.topic || '').trim();
  const hasTopic = Boolean(topic && topic !== '全部');

  const allWords = loadAllWordsWithProgress();
  const activeBook = getActiveWordBook();
  const bookWords =
    activeBook === 'core'
      ? allWords.filter((w) => Boolean(w.is_core) || Boolean(w.is_custom) || Boolean(w.pinned_at))
      : allWords;
  const scopedWords = hasTopic ? bookWords.filter((w) => w.topic === topic) : bookWords;

  const seedOffset = Date.now() % 997;

  let primaryPool = [];
  if (source === 'studied') {
    primaryPool = scopedWords
      .filter((w) => w.status !== 'new' || Boolean(w.pinned_at) || Boolean(w.is_custom))
      .sort((a, b) => {
        const pinDiff = Number(Boolean(b.pinned_at)) - Number(Boolean(a.pinned_at));
        if (pinDiff !== 0) return pinDiff;
        const customDiff = Number(Boolean(b.is_custom)) - Number(Boolean(a.is_custom));
        if (customDiff !== 0) return customDiff;
        if (b.mistake_count !== a.mistake_count) return b.mistake_count - a.mistake_count;
        if (a.familiarity !== b.familiarity) return a.familiarity - b.familiarity;
        return a.id - b.id;
      });
  } else if (source === 'mistakes') {
    primaryPool = scopedWords
      .filter((w) => w.mistake_count > 0 || w.status === 'fuzzy')
      .sort((a, b) => b.mistake_count - a.mistake_count || a.familiarity - b.familiarity);
  } else {
    primaryPool = deterministicShuffle(scopedWords, seedOffset);
  }

  const picked = primaryPool.slice(0, count);
  let filledWithNewCount = 0;

  // 若用户已学词或错词不足目标题数，自动从同范围词库补齐并透明提示
  if (picked.length < count) {
    const pickedIds = new Set(picked.map((w) => w.id));
    const fallbackCandidates = deterministicShuffle(
      scopedWords.filter((w) => !pickedIds.has(w.id)),
      seedOffset + 13
    );
    const extras = fallbackCandidates.slice(0, count - picked.length);
    filledWithNewCount = extras.length;
    picked.push(...extras);
  }

  const questions = deterministicShuffle(picked, seedOffset + 29).map((row, idx) => ({
    index: idx + 1,
    wordId: row.id,
    pos: row.pos,
    topic: row.topic,
    cefrTag: row.cefr_tag,
    status: row.status,
    blankSentence: row.blank_sentence,
    spellingHint: buildSpellingHint(row.word, row.pos),
    options: buildChoiceOptions(row, allWords, seedOffset + idx),
  }));

  // 精选前端串词选词池（优先已置顶、自选、已学、错词与 60 词高频精讲核心包，避免渲染 2,900+ 芯片卡顿）
  const prioritizedPool = [...bookWords]
    .sort((a, b) => {
      const aPri =
        a.pinned_at ? 0 : a.is_custom ? 1 : a.mistake_count > 0 || a.status === 'fuzzy' ? 2 : a.status !== 'new' ? 3 : a.is_core ? 4 : 5;
      const bPri =
        b.pinned_at ? 0 : b.is_custom ? 1 : b.mistake_count > 0 || b.status === 'fuzzy' ? 2 : b.status !== 'new' ? 3 : b.is_core ? 4 : 5;
      if (aPri !== bPri) return aPri - bPri;
      return a.id - b.id;
    })
    .slice(0, 90);

  const wordPool = prioritizedPool.map((w) => ({
    id: w.id,
    word: w.word,
    pos: w.pos,
    meaningZh: w.meaning_zh,
    topic: w.topic,
    status: w.status,
    isCore: Boolean(w.is_core),
    isCustom: Boolean(w.is_custom),
    isPinned: Boolean(w.pinned_at),
    familiarity: Number(w.familiarity || 0),
    mistakeCount: Number(w.mistake_count || 0),
  }));

  return res.json({
    ok: true,
    data: {
      source,
      topic: hasTopic ? topic : '全部',
      requestedCount: count,
      totalMatchedPrimary: primaryPool.length,
      filledWithNewCount,
      questions,
      wordPool,
      themes: PASSAGE_THEMES,
    },
  });
});

// 提交脱图语境填空答卷：判分 + 联动更新 SM-2 记忆曲线与错词本 + 写入 study_sessions
router.post('/practice/quiz', (req, res) => {
  const body = req.body || {};
  const mode = body.mode === 'spell' ? 'spell' : 'choice';
  const rawAnswers = body.answers;

  if (!Array.isArray(rawAnswers) || rawAnswers.length === 0 || rawAnswers.length > 20) {
    return res.status(400).json({
      ok: false,
      error: {
        code: 'INVALID_QUIZ_ANSWERS',
        message: '提交的答卷题目数量需在 1 到 20 题之间',
      },
    });
  }

  const allWords = loadAllWordsWithProgress();
  const wordMap = new Map(allWords.map((w) => [w.id, w]));

  const normalizedItems = [];
  const seenIds = new Set();
  for (const item of rawAnswers) {
    const wordId = Number(item?.wordId);
    if (!Number.isInteger(wordId) || wordId <= 0 || !wordMap.has(wordId)) {
      return res.status(400).json({
        ok: false,
        error: { code: 'WORD_NOT_FOUND', message: '答卷中包含不存在的单词 ID' },
      });
    }
    if (seenIds.has(wordId)) continue;
    seenIds.add(wordId);
    normalizedItems.push({
      wordId,
      userAnswer: String(item?.answer ?? '').trim(),
    });
  }

  const now = new Date();
  const nowStr = formatLocalDateTime(now);
  const topicLabel =
    String(body.topic || '').trim() && body.topic !== '全部'
      ? `${body.topic} · ${mode === 'spell' ? '脱图拼写盲填' : '脱图选词填空'}`
      : mode === 'spell'
        ? '六级脱图拼写盲填'
        : '六级脱图选词填空';

  const gradedResults = [];
  let correctCount = 0;
  let sessionId = null;

  const ensureProgressStmt = db.prepare(`
    INSERT OR IGNORE INTO word_progress (word_id) VALUES (@word_id)
  `);
  const updateProgressStmt = db.prepare(`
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
  `);
  const insertSessionStmt = db.prepare(`
    INSERT INTO study_sessions (
      session_type, word_ids_json, topic, passage_en, passage_zh, score, total, ai_source, created_at
    ) VALUES (
      @session_type, @word_ids_json, @topic, @passage_en, @passage_zh, @score, @total, @ai_source, @created_at
    )
  `);

  db.exec('BEGIN');
  try {
    for (const entry of normalizedItems) {
      const row = wordMap.get(entry.wordId);
      const matchInfo =
        mode === 'spell'
          ? isSpellingMatch(row.word, entry.userAnswer, row.pos)
          : {
              isCorrect: entry.userAnswer.toLowerCase() === row.word.toLowerCase(),
              matchedInflection: false,
            };

      if (matchInfo.isCorrect) {
        correctCount += 1;
      }

      // 答对按 know 推进记忆间隔；答错按 forget 自动计入错词次数并安排 10 分钟内回炉复习
      const rating = matchInfo.isCorrect ? 'know' : 'forget';
      const computed = computeSm2Review(row, rating, now);

      ensureProgressStmt.run({ word_id: row.id });
      updateProgressStmt.run({
        word_id: row.id,
        status: computed.status,
        familiarity: computed.familiarity,
        review_count: computed.review_count,
        mistake_count: computed.mistake_count,
        interval_days: computed.interval_days,
        ease_factor: computed.ease_factor,
        last_reviewed_at: computed.last_reviewed_at,
        next_review_at: computed.next_review_at,
      });

      let confusable = [];
      try {
        confusable = JSON.parse(row.confusable_json || '[]');
      } catch {
        confusable = [];
      }

      gradedResults.push({
        wordId: row.id,
        word: row.word,
        phoneticUs: row.phonetic_us,
        phoneticUk: row.phonetic_uk,
        pos: row.pos,
        meaningZh: row.meaning_zh,
        topic: row.topic,
        blankSentence: row.blank_sentence,
        filledSentence: row.blank_sentence.replace('____', row.word),
        userAnswer: entry.userAnswer,
        isCorrect: matchInfo.isCorrect,
        matchedInflection: matchInfo.matchedInflection,
        rootBreakdown: row.root_breakdown,
        mnemonic: row.mnemonic,
        exampleEn: row.example_en,
        exampleZh: row.example_zh,
        confusable,
        prevStatus: row.status || 'new',
        nextStatus: computed.status,
        familiarity: computed.familiarity,
        mistakeCount: computed.mistake_count,
        nextReviewLabel: computed.meta.nextIntervalLabel,
      });
    }

    const insertResult = insertSessionStmt.run({
      session_type: 'quiz',
      word_ids_json: JSON.stringify(normalizedItems.map((i) => i.wordId)),
      topic: topicLabel,
      passage_en: null,
      passage_zh: null,
      score: correctCount,
      total: normalizedItems.length,
      ai_source: 'builtin',
      created_at: nowStr,
    });
    sessionId = Number(insertResult.lastInsertRowid);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const total = normalizedItems.length;
  const wrongCount = total - correctCount;

  return res.json({
    ok: true,
    data: {
      sessionId,
      mode,
      topic: topicLabel,
      score: correctCount,
      total,
      wrongCount,
      accuracy: Math.round((correctCount / total) * 100),
      createdAt: nowStr,
      results: gradedResults,
      summary: getStatsSummary(),
    },
  });
});

// 生成 AI 六级串词微短文并持久化至 study_sessions
router.post('/practice/passage', async (req, res, next) => {
  try {
    const body = req.body || {};
    const rawIds = Array.isArray(body.wordIds) ? body.wordIds : [];
    const uniqueIds = [
      ...new Set(
        rawIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0)
      ),
    ];

    if (uniqueIds.length < 3 || uniqueIds.length > 8) {
      return res.status(400).json({
        ok: false,
        error: {
          code: 'INVALID_PASSAGE_WORD_COUNT',
          message: '请选择 3 到 8 个六级单词来生成串词微短文',
        },
      });
    }

    const allWords = loadAllWordsWithProgress();
    const wordMap = new Map(allWords.map((w) => [w.id, w]));
    const selectedWords = uniqueIds.map((id) => wordMap.get(id)).filter(Boolean);

    if (selectedWords.length !== uniqueIds.length) {
      return res.status(400).json({
        ok: false,
        error: { code: 'WORD_NOT_FOUND', message: '所选单词中包含无效的词条 ID' },
      });
    }

    const requestedEngine =
      body.engine === 'custom_llm'
        ? 'custom_llm'
        : body.engine === 'builtin'
          ? 'builtin'
          : undefined;
    const requestedTheme = String(body.theme || 'auto').trim();

    const settings = db.prepare('SELECT * FROM app_settings WHERE id = 1').get();

    let generated;
    try {
      generated = await generateMicroPassage({
        words: selectedWords,
        theme: requestedTheme,
        engine: requestedEngine,
        settings,
      });
    } catch (genErr) {
      if (genErr.status) {
        return res.status(genErr.status).json({
          ok: false,
          error: {
            code: genErr.code || 'PASSAGE_GENERATION_FAILED',
            message: genErr.message,
          },
        });
      }
      throw genErr;
    }

    const nowStr = formatLocalDateTime(new Date());
    const insertResult = db.prepare(`
      INSERT INTO study_sessions (
        session_type, word_ids_json, topic, passage_en, passage_zh, score, total, ai_source, created_at
      ) VALUES (
        @session_type, @word_ids_json, @topic, @passage_en, @passage_zh, @score, @total, @ai_source, @created_at
      )
    `).run({
      session_type: 'passage',
      word_ids_json: JSON.stringify(uniqueIds),
      topic: generated.topic,
      passage_en: generated.passageEn,
      passage_zh: generated.passageZh,
      score: uniqueIds.length,
      total: uniqueIds.length,
      ai_source: generated.aiSource,
      created_at: nowStr,
    });

    const sessionId = Number(insertResult.lastInsertRowid);
    const savedRow = db.prepare('SELECT * FROM study_sessions WHERE id = ?').get(sessionId);

    return res.json({
      ok: true,
      data: {
        session: hydrateSessionRow(savedRow, wordMap),
        summary: getStatsSummary(),
      },
    });
  } catch (err) {
    return next(err);
  }
});

function handleListSessions(req, res) {
  const rawType = String(req.query.type || 'all').trim();
  const type = ['all', 'quiz', 'passage', 'mistake_retry'].includes(rawType)
    ? rawType
    : 'all';

  const rawLimit = req.query.limit !== undefined ? Number(req.query.limit) : 20;
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(50, Math.round(rawLimit)))
    : 20;

  const allWords = loadAllWordsWithProgress();
  const wordMap = new Map(allWords.map((w) => [w.id, w]));

  const whereSql = type !== 'all' ? 'WHERE session_type = ?' : '';
  const whereParams = type !== 'all' ? [type] : [];

  const totalCount = Number(
    db.prepare(`SELECT COUNT(*) AS count FROM study_sessions ${whereSql}`).get(...whereParams)
      ?.count || 0
  );

  const rows = db
    .prepare(`
      SELECT *
      FROM study_sessions
      ${whereSql}
      ORDER BY id DESC
      LIMIT ?
    `)
    .all(...whereParams, limit);

  return res.json({
    ok: true,
    data: {
      type,
      totalCount,
      items: rows.map((row) => hydrateSessionRow(row, wordMap)),
    },
  });
}

router.get('/sessions', handleListSessions);
router.get('/practice/sessions', handleListSessions);

export default router;
