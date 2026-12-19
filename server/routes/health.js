import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { db, getDbFilePath } from '../db.js';
import { formatLocalDate, formatLocalDateTime } from '../sm2.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mcpEntryAbsPath = path.resolve(__dirname, '../../mcp/server.js');
const router = Router();

export function getActiveWordBook() {
  const row = db.prepare('SELECT word_book FROM app_settings WHERE id = 1').get();
  return row?.word_book === 'core' ? 'core' : 'full';
}

export function getBookScopeClause(wordBook, alias = 'w') {
  if (wordBook === 'core') {
    return `(${alias}.is_core = 1 OR ${alias}.is_custom = 1)`;
  }
  return '1 = 1';
}

export function getStatsSummary() {
  const now = new Date();
  const nowStr = formatLocalDateTime(now);
  const todayStr = formatLocalDate(now);

  const settings = db.prepare(`
    SELECT learner_name, daily_goal, accent, word_book, ai_mode, llm_base_url, llm_model, llm_api_key
    FROM app_settings
    WHERE id = 1
  `).get();

  const wordBook = settings?.word_book === 'core' ? 'core' : 'full';
  const bookWhere = getBookScopeClause(wordBook, 'w');

  const statusRows = db.prepare(`
    SELECT p.status, COUNT(*) AS count
    FROM word_progress p
    JOIN words w ON w.id = p.word_id
    WHERE ${bookWhere}
    GROUP BY p.status
  `).all();

  const counts = { new: 0, learning: 0, fuzzy: 0, mastered: 0 };
  for (const row of statusRows) {
    if (row.status in counts) {
      counts[row.status] = Number(row.count);
    }
  }

  const totalWords = counts.new + counts.learning + counts.fuzzy + counts.mastered;
  const studiedWords = counts.learning + counts.fuzzy + counts.mastered;

  const coreWordsCount = Number(
    db.prepare('SELECT COUNT(*) AS count FROM words WHERE is_core = 1').get()?.count || 0
  );
  const fullSyllabusCount = Number(
    db.prepare('SELECT COUNT(*) AS count FROM words').get()?.count || 0
  );

  const mistakeCount = Number(
    db.prepare(`
      SELECT COUNT(*) AS count
      FROM word_progress p
      JOIN words w ON w.id = p.word_id
      WHERE ${bookWhere} AND (p.mistake_count > 0 OR p.status = ?)
    `).get('fuzzy')?.count || 0
  );
  const sessionsCount = Number(
    db.prepare('SELECT COUNT(*) AS count FROM study_sessions').get()?.count || 0
  );
  const reviewedToday = Number(
    db.prepare(`
      SELECT COUNT(*) AS count
      FROM word_progress
      WHERE last_reviewed_at IS NOT NULL AND substr(last_reviewed_at, 1, 10) = ?
    `).get(todayStr)?.count || 0
  );
  const dueCount = Number(
    db.prepare(`
      SELECT COUNT(*) AS count
      FROM word_progress p
      JOIN words w ON w.id = p.word_id
      WHERE ${bookWhere} AND p.status != 'new' AND p.next_review_at IS NOT NULL AND p.next_review_at <= ?
    `).get(nowStr)?.count || 0
  );
  const avgRow = db.prepare(`
    SELECT AVG(p.familiarity) AS avg_fam
    FROM word_progress p
    JOIN words w ON w.id = p.word_id
    WHERE ${bookWhere} AND p.status != 'new'
  `).get();
  const avgFamiliarity = studiedWords > 0 ? Math.round(Number(avgRow?.avg_fam || 0)) : 0;

  const customWordsCount = Number(
    db.prepare('SELECT COUNT(*) AS count FROM words WHERE is_custom = 1').get()?.count || 0
  );
  const pinnedPlanCount = Number(
    db.prepare('SELECT COUNT(*) AS count FROM word_progress WHERE pinned_at IS NOT NULL').get()?.count || 0
  );

  const dailyGoal = Number(settings?.daily_goal || 10);

  return {
    totalWords,
    coreWordsCount,
    fullSyllabusCount,
    wordBook,
    studiedWords,
    ...counts,
    mistakeCount,
    sessionsCount,
    reviewedToday,
    dueCount,
    remainingDailyGoal: Math.max(0, dailyGoal - reviewedToday),
    avgFamiliarity,
    customWordsCount,
    pinnedPlanCount,
    learnerName: settings?.learner_name || '六级备考同学',
    dailyGoal,
    accent: settings?.accent || 'us',
    aiMode: settings?.ai_mode || 'builtin',
    hasApiKey: Boolean(settings?.llm_api_key && settings.llm_api_key.trim()),
  };
}

router.get('/health', (_req, res) => {
  const summary = getStatsSummary();

  res.json({
    ok: true,
    data: {
      service: 'cijing-cet6-api',
      version: '2.1.0',
      runtimeMode: 'sqlite_server',
      nodeVersion: process.version,
      sqliteReady: true,
      dbFile: getDbFilePath().split(/[\\/]/).slice(-2).join('/'),
      totalWords: summary.totalWords,
      coreWordsCount: summary.coreWordsCount,
      fullSyllabusCount: summary.fullSyllabusCount,
      wordBook: summary.wordBook,
      dueCount: summary.dueCount,
      reviewedToday: summary.reviewedToday,
      learnerName: summary.learnerName,
      dailyGoal: summary.dailyGoal,
      accent: summary.accent,
      aiMode: summary.aiMode,
      timestamp: new Date().toISOString(),
    },
  });
});

router.get('/stats/summary', (_req, res) => {
  res.json({
    ok: true,
    data: getStatsSummary(),
  });
});

router.get('/stats/dashboard', (_req, res) => {
  const now = new Date();
  const nowStr = formatLocalDateTime(now);
  const summary = getStatsSummary();

  // 六大六级常考话题掌握分布（按当前词书统计）
  const bookWhere = getBookScopeClause(summary.wordBook, 'w');
  const topicRows = db.prepare(`
    SELECT
      w.topic,
      COUNT(*) AS total,
      SUM(CASE WHEN p.status = 'new' THEN 1 ELSE 0 END) AS new_count,
      SUM(CASE WHEN p.status = 'learning' THEN 1 ELSE 0 END) AS learning_count,
      SUM(CASE WHEN p.status = 'fuzzy' THEN 1 ELSE 0 END) AS fuzzy_count,
      SUM(CASE WHEN p.status = 'mastered' THEN 1 ELSE 0 END) AS mastered_count,
      SUM(CASE WHEN (p.mistake_count > 0 OR p.status = 'fuzzy') AND p.status != 'mastered' THEN 1 ELSE 0 END) AS active_mistakes,
      AVG(CASE WHEN p.status != 'new' THEN p.familiarity ELSE NULL END) AS avg_fam
    FROM words w
    JOIN word_progress p ON p.word_id = w.id
    WHERE ${bookWhere}
    GROUP BY w.topic
    ORDER BY MIN(w.id) ASC
  `).all();

  const topicBreakdown = topicRows.map((row) => {
    const total = Number(row.total || 0);
    const mastered = Number(row.mastered_count || 0);
    const learning = Number(row.learning_count || 0);
    const fuzzy = Number(row.fuzzy_count || 0);
    const newCount = Number(row.new_count || 0);
    const studied = mastered + learning + fuzzy;
    return {
      topic: row.topic,
      total,
      new: newCount,
      learning,
      fuzzy,
      mastered,
      studied,
      activeMistakes: Number(row.active_mistakes || 0),
      avgFamiliarity: studied > 0 ? Math.round(Number(row.avg_fam || 0)) : 0,
    };
  });

  // 实战与串词汇总统计
  const sessionAggRows = db.prepare(`
    SELECT
      session_type,
      COUNT(*) AS count,
      SUM(score) AS sum_score,
      SUM(total) AS sum_total
    FROM study_sessions
    GROUP BY session_type
  `).all();

  const sessionStats = {
    totalQuizzes: 0,
    totalPassages: 0,
    totalMistakeRetries: 0,
    avgQuizAccuracy: 0,
  };
  for (const row of sessionAggRows) {
    if (row.session_type === 'quiz') {
      sessionStats.totalQuizzes = Number(row.count || 0);
      const sumTotal = Number(row.sum_total || 0);
      sessionStats.avgQuizAccuracy =
        sumTotal > 0 ? Math.round((Number(row.sum_score || 0) / sumTotal) * 100) : 0;
    } else if (row.session_type === 'passage') {
      sessionStats.totalPassages = Number(row.count || 0);
    } else if (row.session_type === 'mistake_retry') {
      sessionStats.totalMistakeRetries = Number(row.count || 0);
    }
  }

  // 即将到期或已到期的复习排期（最多 6 条）
  const upcomingRows = db.prepare(`
    SELECT
      w.id, w.word, w.pos, w.meaning_zh, w.topic,
      p.status, p.familiarity, p.next_review_at, p.mistake_count
    FROM words w
    JOIN word_progress p ON p.word_id = w.id
    WHERE p.status != 'new' AND p.next_review_at IS NOT NULL
    ORDER BY p.next_review_at ASC
    LIMIT 6
  `).all();

  const upcomingReviews = upcomingRows.map((row) => ({
    id: row.id,
    word: row.word,
    pos: row.pos,
    meaningZh: row.meaning_zh,
    topic: row.topic,
    status: row.status,
    familiarity: Number(row.familiarity || 0),
    mistakeCount: Number(row.mistake_count || 0),
    nextReviewAt: row.next_review_at,
    isDue: Boolean(row.next_review_at && row.next_review_at <= nowStr),
  }));

  // 最近 8 条学习轨迹
  const wordNameRows = db.prepare('SELECT id, word FROM words').all();
  const wordNameMap = new Map(wordNameRows.map((w) => [w.id, w.word]));
  const recentRows = db.prepare(`
    SELECT id, session_type, word_ids_json, topic, score, total, ai_source, created_at
    FROM study_sessions
    ORDER BY id DESC
    LIMIT 8
  `).all();

  const recentSessions = recentRows.map((row) => {
    let words = [];
    try {
      const ids = JSON.parse(row.word_ids_json || '[]');
      if (Array.isArray(ids)) {
        words = ids.map((id) => wordNameMap.get(Number(id))).filter(Boolean);
      }
    } catch {
      words = [];
    }
    return {
      id: row.id,
      sessionType: row.session_type,
      topic: row.topic,
      score: Number(row.score || 0),
      total: Number(row.total || 0),
      aiSource: row.ai_source || 'builtin',
      words,
      createdAt: row.created_at,
    };
  });

  const activeMistakeCount = Number(
    db.prepare(`
      SELECT COUNT(*) AS count
      FROM word_progress
      WHERE (mistake_count > 0 OR status = 'fuzzy') AND status != 'mastered'
    `).get()?.count || 0
  );

  const mcpSessionsCount = Number(
    db.prepare("SELECT COUNT(*) AS count FROM study_sessions WHERE ai_source = 'mcp'").get()
      ?.count || 0
  );
  const mcpReady = fs.existsSync(mcpEntryAbsPath);
  const normalizedMcpPath = mcpEntryAbsPath.replace(/\\/g, '/');
  const clientConfigJson = JSON.stringify(
    {
      mcpServers: {
        'cijing-cet6': {
          command: 'node',
          args: [normalizedMcpPath],
        },
      },
    },
    null,
    2
  );

  return res.json({
    ok: true,
    data: {
      summary: {
        ...summary,
        activeMistakeCount,
      },
      topicBreakdown,
      sessionStats,
      upcomingReviews,
      recentSessions,
      mcpStatus: {
        enabled: mcpReady,
        serverName: 'cijing-cet6-mcp',
        version: '2.1.0',
        entryFile: 'mcp/server.js',
        dbFile: getDbFilePath().split(/[\\/]/).slice(-2).join('/'),
        mcpSessionsCount,
        verifyCommand: 'npm run mcp:verify',
        clientConfigJson,
        readyTools: [
          'get_due_words（查询今日待复习与新词首学队列）',
          'record_word_review（按 SM-2 写入智能体抽考打卡结果）',
          'get_mistake_words（读取待攻克错词与易混词对照信息）',
          'generate_cet6_passage（生成六级串词微短文并标记 ai_source=mcp 入库）',
          'get_learning_stats（读取掌握分布与实时学习统计，绝不暴露密钥）',
        ],
        resources: [
          'cijing://stats/summary（本地 SQLite 学习统计摘要 JSON）',
          'cijing://words/catalog（完整六级大纲词库与掌握状态索引 JSON）',
        ],
      },
    },
  });
});

router.get('/settings', (_req, res) => {
  const row = db.prepare(`
    SELECT learner_name, daily_goal, accent, word_book, ai_mode, llm_base_url, llm_model, llm_api_key, updated_at
    FROM app_settings
    WHERE id = 1
  `).get();

  res.json({
    ok: true,
    data: {
      learnerName: row?.learner_name || '六级备考同学',
      dailyGoal: Number(row?.daily_goal || 10),
      accent: row?.accent || 'us',
      wordBook: row?.word_book === 'core' ? 'core' : 'full',
      aiMode: row?.ai_mode || 'builtin',
      llmBaseUrl: row?.llm_base_url || '',
      llmModel: row?.llm_model || '',
      hasApiKey: Boolean(row?.llm_api_key && row.llm_api_key.trim()),
      updatedAt: row?.updated_at || null,
    },
  });
});

router.put('/settings', (req, res) => {
  const body = req.body || {};
  const current = db.prepare('SELECT * FROM app_settings WHERE id = 1').get();

  const nextDailyGoal =
    body.dailyGoal !== undefined ? Number(body.dailyGoal) : Number(current?.daily_goal || 10);
  if (!Number.isInteger(nextDailyGoal) || nextDailyGoal < 5 || nextDailyGoal > 30) {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_DAILY_GOAL', message: '每日背词目标需为 5 到 30 之间的整数' },
    });
  }

  const nextAccent = body.accent !== undefined ? String(body.accent) : current?.accent || 'us';
  if (!['us', 'uk'].includes(nextAccent)) {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_ACCENT', message: '发音偏好仅支持美音（us）或英音（uk）' },
    });
  }

  const nextWordBook =
    body.wordBook !== undefined
      ? String(body.wordBook).trim()
      : current?.word_book === 'core'
        ? 'core'
        : 'full';
  if (!['full', 'core'].includes(nextWordBook)) {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_WORD_BOOK', message: '词书仅支持 full（完整六级大纲）或 core（高频精讲核心包）' },
    });
  }

  let nextLearnerName = current?.learner_name || '六级备考同学';
  if (body.learnerName !== undefined) {
    const trimmed = String(body.learnerName).trim();
    if (!trimmed) {
      return res.status(400).json({
        ok: false,
        error: { code: 'EMPTY_LEARNER_NAME', message: '学习称呼不能为空，请输入 1–20 个字符' },
      });
    }
    if (trimmed.length > 20) {
      return res.status(400).json({
        ok: false,
        error: { code: 'LEARNER_NAME_TOO_LONG', message: '学习称呼长度请控制在 20 个字符以内' },
      });
    }
    nextLearnerName = trimmed;
  }

  const nextAiMode =
    body.aiMode !== undefined ? String(body.aiMode).trim() : current?.ai_mode || 'builtin';
  if (!['builtin', 'custom_llm'].includes(nextAiMode)) {
    return res.status(400).json({
      ok: false,
      error: { code: 'INVALID_AI_MODE', message: 'AI 串词引擎模式仅支持 builtin 或 custom_llm' },
    });
  }

  let nextBaseUrl = current?.llm_base_url || '';
  if (body.llmBaseUrl !== undefined) {
    const trimmedUrl = String(body.llmBaseUrl).trim();
    if (trimmedUrl && !/^https?:\/\/.+/i.test(trimmedUrl)) {
      return res.status(400).json({
        ok: false,
        error: { code: 'INVALID_LLM_URL', message: '接口地址需以 http:// 或 https:// 开头' },
      });
    }
    if (trimmedUrl.length > 200) {
      return res.status(400).json({
        ok: false,
        error: { code: 'LLM_URL_TOO_LONG', message: '接口地址长度请控制在 200 个字符以内' },
      });
    }
    nextBaseUrl = trimmedUrl;
  }

  let nextModel = current?.llm_model || '';
  if (body.llmModel !== undefined) {
    const trimmedModel = String(body.llmModel).trim();
    if (trimmedModel.length > 80) {
      return res.status(400).json({
        ok: false,
        error: { code: 'LLM_MODEL_TOO_LONG', message: '模型名称长度请控制在 80 个字符以内' },
      });
    }
    nextModel = trimmedModel;
  }

  let nextApiKey = current?.llm_api_key || '';
  if (body.clearApiKey === true) {
    nextApiKey = '';
  } else if (typeof body.llmApiKey === 'string' && body.llmApiKey.trim()) {
    nextApiKey = body.llmApiKey.trim();
  }

  const nowStr = formatLocalDateTime(new Date());

  db.prepare(`
    UPDATE app_settings
    SET learner_name = @learner_name,
        daily_goal = @daily_goal,
        accent = @accent,
        word_book = @word_book,
        ai_mode = @ai_mode,
        llm_base_url = @llm_base_url,
        llm_model = @llm_model,
        llm_api_key = @llm_api_key,
        updated_at = @updated_at
    WHERE id = 1
  `).run({
    learner_name: nextLearnerName,
    daily_goal: nextDailyGoal,
    accent: nextAccent,
    word_book: nextWordBook,
    ai_mode: nextAiMode,
    llm_base_url: nextBaseUrl,
    llm_model: nextModel,
    llm_api_key: nextApiKey,
    updated_at: nowStr,
  });

  return res.json({
    ok: true,
    data: {
      learnerName: nextLearnerName,
      dailyGoal: nextDailyGoal,
      accent: nextAccent,
      wordBook: nextWordBook,
      aiMode: nextAiMode,
      llmBaseUrl: nextBaseUrl,
      llmModel: nextModel,
      hasApiKey: Boolean(nextApiKey),
      updatedAt: nowStr,
      summary: getStatsSummary(),
    },
  });
});

export default router;
